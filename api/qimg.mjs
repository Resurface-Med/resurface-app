/*
 * A ready-made deck's question image, cached at Vercel's edge for good
 * (2026-11-22).
 *
 * Every device used to download every ready-made image straight from
 * Supabase through a signed link that changed each hour, so nothing in
 * between could cache it: when Year 3 brought 859 images, each student's
 * app fetched about 50 MB, and the project went over its 5 GB egress for
 * the month. Here each image is fetched from Supabase once per edge region
 * and then served from the cache; the path names a picture that never
 * changes (a new upload gets a new uuid), so it is cached as immutable,
 * by browsers too.
 *
 * Only ready-made images come through here: storage lets anon read a
 * question image only when it is in a featured deck (migration 0103),
 * the same images the public bundle already lists. Anyone's own images
 * stay behind signed links.
 */
import { put } from "@vercel/blob";

const SUPABASE_URL = "https://uhqpljteohitvytwfadp.supabase.co";
const ANON_KEY = "sb_publishable_0ZlQhc0Gn_bD5-AFIgPOrw_xKVHv8hJ";
const PATH = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg|jpeg|png)$/i;
const MAX_BYTES = 4 * 1024 * 1024;

const none = (status, text) => new Response(text, { status, headers: { "cache-control": "no-store" } });

/*
 * Vercel's edge cache is wiped by every deploy, and agents deploy several
 * times a day: each time, every region pulled every ready-made image from
 * Supabase again (~40 MB in an hour after one deploy, 2026-12-02). So the
 * first fetch of an image also copies it to Vercel Blob under qimg/<path>,
 * and later misses read that copy. Only images storage would hand to anon
 * (ready-made ones, 0103) ever get here, so nothing private is copied.
 */
const BLOB_BASE = "https://bqjrksvyzabzmwiv.public.blob.vercel-storage.com/qimg/";

const served = (body, type) => new Response(body, {
  status: 200,
  headers: { "content-type": type, "cache-control": "public, max-age=31536000, immutable" },
});

async function fromBlob(p) {
  try {
    const res = await fetch(BLOB_BASE + p, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") || "";
    if (!type.startsWith("image/")) return null;
    return served(await res.arrayBuffer(), type);
  } catch { return null; }
}

export async function GET(request) {
  const p = new URL(request.url).searchParams.get("p") ?? "";
  if (!PATH.test(p)) return none(400, "bad path");
  const copy = await fromBlob(p);
  if (copy) return copy;
  let res;
  try {
    res = await fetch(`${SUPABASE_URL}/storage/v1/object/authenticated/question-images/${p}`, {
      headers: { apikey: ANON_KEY, authorization: `Bearer ${ANON_KEY}` },
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    return none(504, "upstream");
  }
  /* Not a ready-made image, or not there: storage answers 400. */
  if (!res.ok) return none(res.status === 400 || res.status === 404 ? 404 : 502, "not found");
  const type = res.headers.get("content-type") || "";
  if (!type.startsWith("image/")) return none(502, "not an image");
  const body = await res.arrayBuffer();
  if (body.byteLength > MAX_BYTES) return none(502, "too large");
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      await put(`qimg/${p}`, Buffer.from(body), {
        access: "public", addRandomSuffix: false, allowOverwrite: true,
        contentType: type, cacheControlMaxAge: 31536000,
      });
    } catch { /* the copy is an optimisation; the image is still served */ }
  }
  return served(body, type);
}
