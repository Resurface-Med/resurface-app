/*
 * The featured decks, cached at Vercel's edge by version (2026-10-29).
 *
 * featured_bundle (migration 0062) is the same for everyone, so a version
 * of it only needs building once: /api/featured?v=12 is cached for a year
 * at the edge, and the version number in the URL changes whenever the
 * content does. The app asks featured_version first (a few bytes) and only
 * comes here when its own copy is out of date.
 *
 * Compressed here rather than left to the edge: the response body limit is
 * 4.5 MB and the bundle is over 3 MB of JSON.
 *
 * One piece (2026-11-22, migration 0099): /api/featured?root=<id>&h=<hash>
 * is that root's shard, cached for good when its hash is the one asked
 * for. The app fetches only the pieces whose hash it does not already have.
 */
import { brotliCompressSync, gzipSync, constants } from "node:zlib";

const SUPABASE_URL = "https://uhqpljteohitvytwfadp.supabase.co";
const ANON_KEY = "sb_publishable_0ZlQhc0Gn_bD5-AFIgPOrw_xKVHv8hJ";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function upstream(fn, args) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: ANON_KEY, authorization: `Bearer ${ANON_KEY}`, "content-type": "application/json" },
    body: JSON.stringify(args),
    /* featured_shard's own limit is 25 s (0099). Cut off sooner, the phone
       falls back to the database and the same piece is read twice. */
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw Object.assign(new Error("upstream"), { status: 502 });
  return res.text();
}

/* The piece from Vercel Blob when its copy there is the hash asked for
   (2026-12-03). Each edge miss here used to read the whole piece (up to
   ~1.8 MB) out of Supabase: about 2,000 such reads in 11 days, a large share
   of the project's egress. featured_parts is a few KB and says which pieces
   are on Blob; only a piece not mirrored yet still comes from the database. */
const BLOB_URL = /^https:\/\/[a-z0-9.-]+\.public\.blob\.vercel-storage\.com\//;

async function fromBlob(root, wantHash) {
  if (!wantHash) return null;
  try {
    const parts = JSON.parse(await upstream("featured_parts", {}));
    const part = Array.isArray(parts) ? parts.find(p => p?.root === root) : null;
    if (!part?.url || part.hash !== wantHash || !BLOB_URL.test(part.url)) return null;
    const res = await fetch(part.url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return null;
    const text = await res.text();
    return JSON.parse(text)?.hash === wantHash ? text : null;
  } catch { return null; }
}

function compressed(request, text, headers) {
  const accept = request.headers.get("accept-encoding") || "";
  let body = text;
  /* Quality 5: edge miss used to spend hundreds of ms at brotli-9 on a
     multi-MB shard for one cold region. Immutable responses are cached for a
     year after, so the CPU cost only matters on the first hit. */
  if (/\bbr\b/.test(accept)) {
    body = brotliCompressSync(Buffer.from(text), { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } });
    headers["content-encoding"] = "br";
  } else if (/\bgzip\b/.test(accept)) {
    body = gzipSync(Buffer.from(text), { level: 5 });
    headers["content-encoding"] = "gzip";
  }
  return new Response(body, { status: 200, headers });
}

const failed = e => new Response("upstream", { status: e?.status ?? 504, headers: { "cache-control": "no-store" } });

export async function GET(request) {
  const url = new URL(request.url);
  const root = url.searchParams.get("root");
  if (root != null) {
    if (!UUID.test(root)) return new Response("bad root", { status: 400, headers: { "cache-control": "no-store" } });
    const wantHash = url.searchParams.get("h");
    let text = await fromBlob(root, wantHash);
    if (text == null) {
      try { text = await upstream("featured_shard", { root }); } catch (e) { return failed(e); }
    }
    if (text === "null") return new Response("not listed", { status: 404, headers: { "cache-control": "no-store" } });
    let got = null;
    try { got = JSON.parse(text)?.hash ?? null; } catch { /* not JSON: not cached */ }
    return compressed(request, text, {
      "content-type": "application/json; charset=utf-8",
      "cache-control": wantHash && got === wantHash ? "public, max-age=31536000, immutable" : "no-store",
      "x-featured-hash": got ?? "",
      vary: "accept-encoding",
    });
  }

  const want = url.searchParams.get("v");
  let text;
  try { text = await upstream("featured_bundle", {}); } catch (e) { return failed(e); }

  /* Only cache for good when the content really is the version asked for:
     a request for a version that does not exist yet must not pin today's
     content under tomorrow's number. */
  const got = /"version":\s*(\d+)/.exec(text)?.[1];
  const exact = want != null && got === want;
  return compressed(request, text, {
    "content-type": "application/json; charset=utf-8",
    /* Not the version asked for: still kept at the edge for a minute
       (never in the browser), so copies of the app asking for an old
       version cost one database read a minute, not one each. That was
       128 full bundles a day from here (2026-11-22). */
    "cache-control": exact ? "public, max-age=31536000, immutable" : "public, max-age=0, s-maxage=60",
    "x-featured-version": got ?? "",
    vary: "accept-encoding",
  });
}
