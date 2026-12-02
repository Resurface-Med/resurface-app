import { supabase } from "./supabase";
import { readImage, saveImage, hasImage, deleteImage, pruneImages } from "./offlineStore";

/**
 * Images attached to questions.
 *
 * The bucket is private and ownership is the first path segment —
 * {user_id}/{uuid}.webp — which is what the storage policies check against
 * auth.uid(). Reading therefore goes through a signed URL rather than a
 * public one, so a path cannot be guessed into.
 */
const BUCKET = "question-images";

/* 1600px on the long edge, WebP at 0.82.
 *
 * Measured on a 4.8MB phone photo of a lecture slide: 48KB out, a hundredfold
 * reduction, with 11pt small print still sharp. The same picture as JPEG at
 * the same size is 146KB, so WebP is worth three times the storage on its own.
 * 1200px would halve it again but starts to soften dense handwriting, and
 * 2000px costs 60% more for detail a phone screen cannot show. */
const MAX_EDGE = 1600;
const QUALITY = 0.82;

/** Draws the file to a canvas at a sane size and re-encodes it. */
export async function downscale(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();

  const blob = await new Promise(resolve =>
    canvas.toBlob(resolve, "image/webp", QUALITY));

  /* Every browser this app supports encodes WebP, but toBlob falls back to PNG
     rather than failing if one does not — and a PNG of a photograph is larger
     than the original. JPEG is the honest second choice. */
  if (blob && blob.type === "image/webp") return blob;
  return new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", QUALITY));
}

/** Uploads one image and returns the path to store on the question. */
export async function uploadQuestionImage(userId, file) {
  const blob = await downscale(file);
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, blob, { contentType: blob.type, upsert: false });

  if (error) throw new Error(error.message || "Could not upload that image.");
  return path;
}

/* Signed URLs expire, so they are worth caching for the life of a session but
   never worth storing on the question. The question keeps the path; the URL is
   derived when something needs to draw it. */
const urlCache = new Map();

/* The device's copy of an image, as a URL the page can draw: one per image
   for the life of the page. */
const localUrls = new Map();

/*
 * Where an image comes from (2026-11-22). Every image is asked for at
 * /api/qimg first: a ready-made deck's image comes back from Vercel's edge
 * cache, which fetches it from Supabase once per region rather than once
 * per student, and the browser keeps it too. Only your own images that are
 * not in a ready-made deck are refused there, and those come through a
 * signed link, which only their owner can make. Signed links changed every
 * hour and could not be cached; with every device keeping every image,
 * Year 3's 859 took the project past its monthly egress in a day. The
 * owner of the ready-made decks owns their images too, so whose path it is
 * cannot decide this: the route can.
 */
let me;
async function myId() {
  if (me === undefined) {
    try { me = (await supabase.auth.getSession()).data.session?.user?.id ?? null; }
    catch { me = null; }
  }
  return me;
}
supabase.auth.onAuthStateChange((_e, session) => { me = session?.user?.id ?? null; });

/* Paths the edge refused this page: private, so straight to a signed link. */
const notShared = new Set();
const MAX_BYTES = 3 * 1024 * 1024;

async function imageFrom(url) {
  const res = await fetch(url);
  if (!res.ok) return { status: res.status, blob: null };
  const blob = await res.blob();
  if (!blob.type.startsWith("image/") || blob.size > MAX_BYTES) return { status: 415, blob: null };
  return { status: 200, blob };
}

/** The image itself, from wherever it is allowed to come; null if not. */
async function fetchImage(path) {
  try {
    if (path.startsWith("/")) return (await imageFrom(path)).blob;
    const mine = path.split("/")[0] === await myId();
    /* Own uploads are almost never on the featured CDN — probing /api/qimg
       first burns a cold edge + Storage 404 per image. Signed URL first;
       students' private photos never hit qimg. Featured images owned by
       someone else still go through the edge. */
    if (mine) {
      const url = await signedUrl(path);
      if (url) {
        const own = await imageFrom(url);
        if (own.blob) return own.blob;
      }
      return null;
    }
    if (!notShared.has(path)) {
      const shared = await imageFrom(`/api/qimg?p=${encodeURIComponent(path)}`);
      if (shared.blob) return shared.blob;
      if (shared.status !== 404) return null;
      notShared.add(path);
    }
    return null;
  } catch { return null; }
}

async function signedUrl(path) {
  const hit = urlCache.get(path);
  if (hit && hit.expires > Date.now()) return hit.url;
  try {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(path, 3600);
    if (error || !data?.signedUrl) return null;
    urlCache.set(path, { url: data.signedUrl, expires: Date.now() + 55 * 60 * 1000 });
    return data.signedUrl;
  } catch { return null; }
}

function localUrl(path, blob) {
  const prev = localUrls.get(path);
  if (prev) URL.revokeObjectURL(prev);
  const url = URL.createObjectURL(blob);
  localUrls.set(path, url);
  return url;
}

/** Drop in-memory blob URLs (sign-out / clear). */
export function clearLocalImageUrls() {
  for (const url of localUrls.values()) URL.revokeObjectURL(url);
  localUrls.clear();
  urlCache.clear();
  notShared.clear();
}

/*
 * Offline (2026-10-19): the device's copy when there is one — it is the same
 * image, it draws with no connection, and it costs no request. Otherwise it
 * is fetched once, kept, and drawn from what was kept: the page used to
 * point the picture at the link and fetch the link again to keep it, two
 * downloads for one image.
 */
export async function questionImageUrl(path) {
  if (!path) return null;
  /* An image shipped with the app (public/qimg/…), for questions built from
     openly licensed sources such as the chest X-rays from Wikimedia Commons
     (2026-10-28), comes the same way, from our own domain. */
  if (localUrls.has(path)) return localUrls.get(path);
  const kept = await readImage(path);
  if (kept) return localUrl(path, kept);
  const blob = await fetchImage(path);
  if (!blob) return null;
  saveImage(path, blob);
  return localUrl(path, blob);
}

/*
 * Question images onto the device, so a question not opened yet still shows
 * its image offline. In the background, a few at a time, skipping ones
 * already kept; run again after each load from the server, so it catches up
 * on whatever a previous run missed. App passes only the images of decks
 * you study (2026-11-22), not every ready-made image there is.
 */
let keeping = null;
export function keepImagesOffline(paths) {
  if (keeping) return keeping;
  const want = [...new Set(paths)].filter(Boolean);
  keeping = (async () => {
    const todo = [];
    for (const p of want) if (!(await hasImage(p))) todo.push(p);
    for (let i = 0; i < todo.length; i += 4) {
      if (typeof navigator !== "undefined" && navigator.onLine === false) return;
      await Promise.all(todo.slice(i, i + 4).map(async p => {
        const blob = await fetchImage(p);
        if (blob) await saveImage(p, blob);
      }));
    }
    await pruneImages(want);
  })().catch(() => {}).finally(() => { keeping = null; });
  return keeping;
}

export async function removeQuestionImage(path) {
  if (!path) return;
  urlCache.delete(path);
  const prev = localUrls.get(path);
  if (prev) URL.revokeObjectURL(prev);
  localUrls.delete(path);
  await deleteImage(path);
  if (path.startsWith("/")) return;   // shipped with the app, not ours to delete
  await supabase.storage.from(BUCKET).remove([path]);
}
