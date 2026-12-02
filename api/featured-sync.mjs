/*
 * Mirror dirty featured shards to Vercel Blob (2026-12-02).
 *
 * Postgres keeps body + hash as truth. This route uploads up to three stale
 * shards per invoke and stamps cdn_url / cdn_hash via featured_shard_cdn_set.
 * Clients then dual-read: Blob URL first, /api/featured → RPC as fallback.
 *
 * Auth: admin Supabase JWT, or Authorization: Bearer $CRON_SECRET. Cron uses
 * the anon key plus sync_secret (ops_config.cdn_sync_secret) — no service
 * role on the app project.
 */
import { put, del } from "@vercel/blob";

const SUPABASE_URL = "https://uhqpljteohitvytwfadp.supabase.co";
const ANON_KEY = "sb_publishable_0ZlQhc0Gn_bD5-AFIgPOrw_xKVHv8hJ";

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

function bearer(request) {
  const h = request.headers.get("authorization") || "";
  const m = /^Bearer\s+(.+)$/i.exec(h);
  return m ? m[1].trim() : "";
}

async function rpc(token, fn, args = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: {
      apikey: ANON_KEY,
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      prefer: "return=representation",
    },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(55000),
  });
  const text = await res.text();
  if (!res.ok) {
    const err = new Error(text.slice(0, 200) || `rpc ${fn} ${res.status}`);
    err.status = res.status;
    throw err;
  }
  if (!text || text === "null") return null;
  try { return JSON.parse(text); } catch { return text; }
}

async function authorize(request) {
  const token = bearer(request);
  if (!token) return { error: json(401, { error: "unauthorized" }) };

  const cron = process.env.CRON_SECRET;
  if (cron && token === cron) {
    return { token: ANON_KEY, syncSecret: cron, via: "cron" };
  }

  let admin = false;
  try { admin = await rpc(token, "is_admin"); } catch (e) {
    return { error: json(e.status === 401 ? 401 : 502, { error: "auth failed" }) };
  }
  if (!admin) return { error: json(403, { error: "forbidden" }) };
  return { token, syncSecret: null, via: "admin" };
}

async function syncOne(auth, shard) {
  const root = shard.root;
  const hash = shard.hash;
  const payload = JSON.stringify({ root, hash, body: shard.body });
  const pathname = `featured/shards/${root}/${hash}.json`;
  const blob = await put(pathname, payload, {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json; charset=utf-8",
    cacheControlMaxAge: 31536000,
    multipart: payload.length > 4 * 1024 * 1024,
  });
  const args = { root, url: blob.url, want_hash: hash };
  if (auth.syncSecret) args.sync_secret = auth.syncSecret;
  const ok = await rpc(auth.token, "featured_shard_cdn_set", args);
  /* The old version is dead once the new one is stamped; phones still holding
     its URL fall back to /api/featured. */
  const old = shard.old_url;
  if (ok && typeof old === "string" && old !== blob.url && /^https:\/\/[a-z0-9.-]+\.blob\.vercel-storage\.com\//.test(old)) {
    try { await del(old); } catch { /* an orphan file is harmless */ }
  }
  return { root, hash, url: blob.url, stamped: Boolean(ok) };
}

async function run(request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return json(503, { error: "missing blob token" });
  }
  const auth = await authorize(request);
  if (auth.error) return auth.error;

  const pendingArgs = { lim: 3 };
  if (auth.syncSecret) pendingArgs.sync_secret = auth.syncSecret;

  let pending;
  try {
    pending = await rpc(auth.token, "featured_shards_cdn_pending", pendingArgs);
  } catch (e) {
    return json(e.status && e.status < 500 ? e.status : 502, { error: e.message || "pending failed" });
  }
  const list = Array.isArray(pending) ? pending : [];
  const uploaded = [];
  const errors = [];
  for (const shard of list) {
    if (!shard?.root || !shard?.hash || shard.body == null) continue;
    try {
      uploaded.push(await syncOne(auth, shard));
    } catch (e) {
      errors.push({ root: shard.root, error: e.message || String(e) });
    }
  }
  return json(200, {
    ok: true,
    via: auth.via,
    pending: list.length,
    uploaded: uploaded.length,
    items: uploaded,
    errors,
  });
}

export async function GET(request) {
  return run(request);
}

export async function POST(request) {
  return run(request);
}
