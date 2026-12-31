/* Public field-photo observations plus the private atlas approve/reject page.
   Pending records live under observations/pending/ and are never reachable by
   the public /data/ route. Approved photos and the public catalog live under
   public/data/observations/. */

import { sendNotifyEmail } from "./email.js";
import { translateObservation, LANGS } from "./translate.js";
import { invalidateObservationsCache } from "./seo.js";
import { handleUsersApi, logDownload } from "./users.js";
import { buildDownloads } from "./downloads.js";

const OBS_TYPES = new Set(["outcrop", "pit", "ore", "waste", "fault", "contact", "fold", "core", "other"]);
const OBS_COLORS = {
  outcrop: "#0072B2",
  pit: "#E69F00",
  ore: "#D55E00",
  waste: "#6E6E6E",
  fault: "#CC79A7",
  contact: "#009E73",
  fold: "#56B4E9",
  core: "#332288",
  other: "#1A1A1A",
};

const OBS_MAX_BYTES = 99 * 1024 * 1024; // whole request cap
const OBS_PHOTO_MAX = 5 * 1024 * 1024; // per photo
const OBS_MAX_VIDEOS = 2;
const OBS_VIDEO_MAX = 80 * 1024 * 1024; // per video
const PUBLIC_CATALOG = "public/data/observations.json";
const PENDING_PREFIX = "observations/pending/";
const PUBLIC_PHOTO_PREFIX = "public/data/observations/";

const NOINDEX = { "X-Robots-Tag": "noindex, nofollow, noarchive" };
const SECURITY = { "X-Frame-Options": "DENY", "X-Content-Type-Options": "nosniff" };

function detectImageExt(bytes) {
  if (!bytes) return null;
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) return "webp";
  return null;
}

function photoType(name) {
  return /\.webp$/i.test(name || "") ? "image/webp" : "image/jpeg";
}

function videoExt(name) {
  const m = /\.([a-z0-9]+)$/i.exec(name || "");
  return m ? m[1].toLowerCase() : "";
}

function videoContentType(ext) {
  if (ext === "webm") return "video/webm";
  // Serve QuickTime H.264 as video/mp4 so Chrome and Firefox play it.
  return "video/mp4";
}

function safeCompare(a, b) {
  a = String(a == null ? "" : a);
  b = String(b == null ? "" : b);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a.charCodeAt(i % a.length) || 0) ^ (b.charCodeAt(i % b.length) || 0);
  }
  return diff === 0;
}

function parseRange(header, size) {
  if (!header) return null;
  const h = String(header).trim();
  let m = /^bytes=(\d+)-(\d*)$/.exec(h);
  if (m) {
    const start = Number(m[1]);
    if (!Number.isFinite(start) || start < 0 || start >= size) return null;
    const end = m[2] !== "" ? Math.min(Number(m[2]), size - 1) : size - 1;
    if (end < start) return null;
    return { offset: start, length: end - start + 1, start, end };
  }
  m = /^bytes=-(\d+)$/.exec(h);
  if (m) {
    const suffix = Number(m[1]);
    if (!Number.isFinite(suffix) || suffix <= 0) return null;
    const length = Math.min(suffix, size);
    const start = size - length;
    return { offset: start, length, start, end: size - 1 };
  }
  return null;
}

function sniffVideo(bytes) {
  if (!bytes || bytes.length < 12) return null;
  const tag4 = (i) => String.fromCharCode(bytes[i]) + String.fromCharCode(bytes[i + 1]) + String.fromCharCode(bytes[i + 2]) + String.fromCharCode(bytes[i + 3]);
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return "webm";
  const b47 = tag4(4);
  if (b47 === "ftyp") return tag4(8) === "qt  " ? "mov" : "mp4";
  if (b47 === "moov" || b47 === "mdat" || b47 === "wide" || b47 === "free" || b47 === "skip") return "mov";
  return null;
}

function detectHevc(bytes) {
  if (!bytes) return false;
  for (let i = 0; i + 4 <= bytes.length; i++) {
    if (bytes[i] === 0x68 && bytes[i + 1] === 0x76 && bytes[i + 2] === 0x63 && bytes[i + 3] === 0x31) return true;
    if (bytes[i] === 0x68 && bytes[i + 1] === 0x65 && bytes[i + 2] === 0x76 && bytes[i + 3] === 0x31) return true;
  }
  return false;
}

function concatChunks(chunks) {
  let n = 0;
  for (const c of chunks) n += c.byteLength;
  const out = new Uint8Array(n);
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.byteLength; }
  return out;
}

export function sanitizeCaption(value) {
  return String(value == null ? "" : value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/\r\n|\r|\n/g, " ")
    .trim()
    .slice(0, 200);
}

export function parsePhotoCaptions(form, n) {
  let fromJson = null;
  try {
    const raw = String(form.get("captions") || "");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) fromJson = parsed;
    }
  } catch (e) {}
  const out = [];
  for (let i = 0; i < n; i++) {
    const key = "caption_" + i;
    const hasField = typeof form.has === "function" ? form.has(key) : form.get(key) != null;
    const raw = hasField ? form.get(key) : (fromJson && fromJson[i] != null ? fromJson[i] : "");
    out.push(sanitizeCaption(raw));
  }
  return out;
}

export function cleanI18n(o, max) {
  if (!o || typeof o !== "object") return null;
  const out = {};
  for (const l of LANGS) {
    const v = String(o[l] == null ? "" : o[l])
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
      .trim()
      .slice(0, max);
    if (!v) return null;
    out[l] = v;
  }
  return out;
}

/* Translation payload for a pending place: { src, name_i18n, obs_i18n, interp_i18n, cap_i18n[] }. */
export async function translatePlace(env, place) {
  const videoCaps = (place.videos || []).slice().sort((a, b) => Number(a.n) - Number(b.n)).map((v) => sanitizeCaption(v.cap));
  return translateObservation(env, {
    name: place.name,
    obs: place.observations,
    interp: place.interpretation || "",
    caps: (place.photos || []).filter((p) => p && p.name).map((p) => sanitizeCaption(p.cap)).concat(videoCaps),
  });
}

export function cleanTranslation(tr) {
  if (!tr || typeof tr !== "object") return null;
  return {
    src: tr.src && typeof tr.src === "object" ? tr.src : null,
    name_i18n: cleanI18n(tr.name_i18n, 200),
    obs_i18n: cleanI18n(tr.obs_i18n, 6000),
    interp_i18n: cleanI18n(tr.interp_i18n, 6000),
    cap_i18n: Array.isArray(tr.cap_i18n) ? tr.cap_i18n.map((c) => cleanI18n(c, 200)) : [],
  };
}

async function listPrefix(env, prefix) {
  const keys = [];
  let cursor;
  do {
    const page = await env.TILES.list({ prefix, cursor });
    for (const obj of page.objects || []) keys.push(obj.key);
    cursor = page.truncated ? page.cursor : null;
  } while (cursor);
  return keys;
}

async function deletePrefix(env, prefix) {
  let cursor;
  do {
    const page = await env.TILES.list({ prefix, cursor });
    for (const obj of page.objects || []) await env.TILES.delete(obj.key);
    cursor = page.truncated ? page.cursor : null;
  } while (cursor);
}

async function readPlace(env, id) {
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(String(id || ""))) return null;
  try {
    const obj = await env.TILES.get(PENDING_PREFIX + id + "/place.json");
    if (!obj) return null;
    return JSON.parse(await obj.text());
  } catch (e) {
    return null;
  }
}

async function upload(request, env, opts) {
  const { ctx, isAtlas, session, headersOut, rateLimit, verifyTurnstile, refererAllowed, jsonRes, cleanField } = opts;
  if (isAtlas && !session) return jsonRes(401, { ok: false, error: "Unauthorized" }, headersOut);
  if (!refererAllowed(request, env)) return jsonRes(403, { ok: false, error: "Forbidden" }, headersOut);
  const cl = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(cl) && cl > OBS_MAX_BYTES + 256 * 1024) {
    return jsonRes(413, { ok: false, error: "The submission is too large." }, headersOut);
  }
  if (!(await rateLimit(request, env, "obs", 6, 3600))) {
    return jsonRes(429, { ok: false, error: "Too many submissions. Please try again later." }, headersOut);
  }
  let form;
  try {
    form = await request.formData();
  } catch (e) {
    return jsonRes(400, { ok: false, error: "Could not read the form." }, headersOut);
  }
  const name = cleanField(form.get("name"), 120);
  const typ = String(form.get("typ") || "").trim().toLowerCase();
  const observations = cleanField(form.get("observations"), 4000);
  const interpretation = cleanField(form.get("interpretation"), 4000);
  const person = cleanField(form.get("person"), 80);
  const contact = cleanField(form.get("contact"), 200);
  const rights = String(form.get("rights") || "").toLowerCase();
  const token = String(form.get("cf-turnstile-response") || "");
  const lat = Number(String(form.get("lat") || "").trim());
  const lon = Number(String(form.get("lon") || "").trim());

  if (!name) return jsonRes(400, { ok: false, error: "Please enter a place name." }, headersOut);
  if (!OBS_TYPES.has(typ)) return jsonRes(400, { ok: false, error: "Please choose a valid type." }, headersOut);
  if (!observations) return jsonRes(400, { ok: false, error: "Please describe what you see." }, headersOut);
  if (!person) return jsonRes(400, { ok: false, error: "Please enter your name." }, headersOut);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return jsonRes(400, { ok: false, error: "Please set a valid location." }, headersOut);
  }
  if (rights !== "1" && rights !== "true" && rights !== "on" && rights !== "yes") {
    return jsonRes(400, { ok: false, error: "Please confirm that you may share this." }, headersOut);
  }
  const ip = request.headers.get("cf-connecting-ip") || "";
  if (!(await verifyTurnstile(token, env, ip))) {
    return jsonRes(400, { ok: false, error: "Please complete the verification check." }, headersOut);
  }

  let photos = form.getAll("photos").concat(form.getAll("photos[]"));
  photos = photos.filter((f) => f && typeof f === "object" && f.name != null && f.size != null);
  if (photos.length < 1) return jsonRes(400, { ok: false, error: "Please add at least one photo." }, headersOut);
  if (photos.length > 20) return jsonRes(400, { ok: false, error: "Please add no more than 20 photos." }, headersOut);

  const videosRaw = String(form.get("videos") || "").trim();
  let vexp = 0;
  if (videosRaw) {
    const vn = parseInt(videosRaw, 10);
    if (!Number.isFinite(vn) || vn < 0) vexp = 0;
    else if (vn > OBS_MAX_VIDEOS) return jsonRes(400, { ok: false, error: "Please add no more than 2 videos." }, headersOut);
    else vexp = vn;
  }
  let vcaps = [];
  try {
    const parsed = JSON.parse(String(form.get("vcaps") || "") || "[]");
    if (Array.isArray(parsed)) vcaps = parsed;
  } catch (e) {}
  vcaps = vcaps.map((c) => sanitizeCaption(c)).slice(0, vexp);
  while (vcaps.length < vexp) vcaps.push("");

  let dims = [];
  try {
    const parsed = JSON.parse(String(form.get("dims") || "") || "[]");
    if (Array.isArray(parsed)) dims = parsed;
  } catch (e) {}

  const stored = [];
  for (let i = 0; i < photos.length; i++) {
    const f = photos[i];
    if (f.size > OBS_PHOTO_MAX) {
      return jsonRes(413, { ok: false, error: "Each photo must be 5 MB or smaller." }, headersOut);
    }
    let bytes;
    try {
      bytes = new Uint8Array(await f.arrayBuffer());
    } catch (e) {
      return jsonRes(400, { ok: false, error: "Could not read a photo." }, headersOut);
    }
    const ext = detectImageExt(bytes);
    if (!ext) return jsonRes(415, { ok: false, error: "Photos must be JPEG or WebP." }, headersOut);
    const d = Array.isArray(dims[i]) ? dims[i] : null;
    const w = d && Number.isFinite(Number(d[0])) ? Number(d[0]) : null;
    const h = d && Number.isFinite(Number(d[1])) ? Number(d[1]) : null;
    stored.push({ ext, bytes, w, h });
  }

  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 16);
  const at = new Date().toISOString();
  const captions = parsePhotoCaptions(form, stored.length);
  const photoMeta = [];
  let vt = null;
  if (vexp > 0) {
    const buf = new Uint8Array(16);
    crypto.getRandomValues(buf);
    vt = Array.from(buf).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  let place;
  try {
    for (let i = 0; i < stored.length; i++) {
      const s = stored[i];
      const name = i + "." + s.ext;
      const key = PENDING_PREFIX + id + "/" + name;
      await env.TILES.put(key, s.bytes, { httpMetadata: { contentType: photoType(name) } });
      const meta = { n: i, name, w: s.w, h: s.h };
      const cap = captions[i];
      if (cap) meta.cap = cap;
      photoMeta.push(meta);
    }
    let hasThumb = false;
    const thumbFile = form.get("thumb");
    if (thumbFile && typeof thumbFile === "object" && thumbFile.size != null && thumbFile.size > 0 && thumbFile.size <= 100 * 1024) {
      let tb = null;
      try { tb = new Uint8Array(await thumbFile.slice(0, 4).arrayBuffer()); } catch (e) {}
      if (tb && tb.length >= 3 && tb[0] === 0xff && tb[1] === 0xd8 && tb[2] === 0xff) {
        try {
          await env.TILES.put(PENDING_PREFIX + id + "/th.jpg", thumbFile.stream(), {
            httpMetadata: { contentType: "image/jpeg" },
          });
          hasThumb = true;
        } catch (e) {}
      }
    }
    place = { id, name, typ, lat, lon, observations, interpretation, person, contact, at, photos: photoMeta, vexp, vcaps, videos: [] };
    if (hasThumb) place.th = true;
    if (vt) place.vt = vt;
    await env.TILES.put(PENDING_PREFIX + id + "/place.json", JSON.stringify(place, null, 2), {
      httpMetadata: { contentType: "application/json" },
    });
  } catch (e) {
    return jsonRes(500, { ok: false, error: "Could not store the submission. Please try again." }, headersOut);
  }

  const body = [
    "A new field observation was submitted.",
    "",
    "Place name: " + place.name,
    "Type: " + place.typ,
    "Submitted by: " + place.person,
    "Contact: " + (place.contact || "(none)"),
    "Coordinates: " + place.lat + ", " + place.lon,
    "Photos: " + String(place.photos.length),
  ];
  if (place.vexp > 0) body.push("Videos: " + String(place.vexp));
  place.photos.forEach((p, i) => {
    if (p && p.cap) body.push("  " + (i + 1) + ". " + p.cap);
  });
  if (place.vexp > 0) {
    (place.vcaps || []).forEach((c, i) => {
      if (c) body.push("  Video " + (i + 1) + ". " + c);
    });
  }
  body.push(
    "",
    "Observations:",
    place.observations,
  );
  if (place.interpretation) {
    body.push("", "Interpretation:", place.interpretation);
  }
  body.push(
    "",
    "Submitted: " + place.at,
    "",
    "Review and approve: https://atlas.kzgeology.com/account",
  );

  try {
    const send = sendNotifyEmail(env, {
      from: "observations@kzgeology.com",
      subject: "New field observation: " + place.name,
      body: body.join("\n"),
    });
    if (ctx && typeof ctx.waitUntil === "function") {
      ctx.waitUntil(send.catch(() => {}));
    } else {
      await send;
    }
  } catch (e) {}

  const resp = { ok: true, id };
  if (vt) resp.vt = vt;
  return jsonRes(200, resp, headersOut);
}

async function listPending(env) {
  const keys = await listPrefix(env, PENDING_PREFIX);
  const places = [];
  for (const key of keys) {
    if (!key.endsWith("/place.json")) continue;
    try {
      const obj = await env.TILES.get(key);
      const j = JSON.parse(await obj.text());
      j.photos = (j.photos || []).map((p) => {
        const out = {
          n: p.n,
          url: "/__obs/pending-photo?id=" + encodeURIComponent(j.id) + "&n=" + encodeURIComponent(String(p.n)),
        };
        if (p.cap) out.cap = p.cap;
        return out;
      });
      j.videos = (j.videos || []).map((v) => {
        const out = {
          n: v.n,
          url: "/__obs/pending-video?id=" + encodeURIComponent(j.id) + "&n=" + encodeURIComponent(String(v.n)),
        };
        if (v.cap) out.cap = v.cap;
        if (v.hevc) out.hevc = true;
        return out;
      });
      delete j.vt;
      places.push(j);
    } catch (e) {}
  }
  places.sort((a, b) => String(a.at || "").localeCompare(String(b.at || "")));
  return places;
}

async function pendingPhoto(request, env, opts) {
  const { url, deny } = opts;
  const id = url.searchParams.get("id") || "";
  const n = url.searchParams.get("n") || "";
  const place = await readPlace(env, id);
  if (!place) return deny(404, "Not found");
  const photo = (place.photos || []).find((p) => String(p.n) === String(n));
  if (!photo || !photo.name) return deny(404, "Not found");
  const obj = await env.TILES.get(PENDING_PREFIX + id + "/" + photo.name);
  if (!obj) return deny(404, "Not found");
  return new Response(obj.body, {
    headers: {
      ...SECURITY,
      ...NOINDEX,
      "Content-Type": photoType(photo.name),
      "Cache-Control": "private, no-store",
    },
  });
}

async function pendingVideo(request, env, opts) {
  const { url, deny } = opts;
  const id = url.searchParams.get("id") || "";
  const n = url.searchParams.get("n") || "";
  const place = await readPlace(env, id);
  if (!place) return deny(404, "Not found");
  const video = (place.videos || []).find((v) => String(v.n) === String(n));
  if (!video || !video.name) return deny(404, "Not found");
  const key = PENDING_PREFIX + id + "/" + video.name;
  const ct = videoContentType(videoExt(video.name));
  const head = await env.TILES.head(key);
  if (!head) return deny(404, "Not found");
  const size = head.size;
  const range = parseRange(request.headers.get("Range"), size);
  const headers = {
    ...SECURITY,
    ...NOINDEX,
    "Content-Type": ct,
    "Cache-Control": "private, no-store",
    "Accept-Ranges": "bytes",
  };
  if (request.method === "HEAD" && !range) {
    headers["Content-Length"] = String(size);
    return new Response(null, { status: 200, headers });
  }
  const bodyObj = range
    ? await env.TILES.get(key, { range: { offset: range.offset, length: range.length } })
    : await env.TILES.get(key);
  if (!bodyObj) return deny(404, "Not found");
  if (range) {
    headers["Content-Range"] = `bytes ${range.start}-${range.end}/${size}`;
    headers["Content-Length"] = String(range.length);
    return new Response(bodyObj.body, { status: 206, headers });
  }
  headers["Content-Length"] = String(size);
  return new Response(bodyObj.body, { status: 200, headers });
}

async function uploadVideo(request, env, opts) {
  const { isAtlas, session, headersOut, rateLimit, refererAllowed, jsonRes } = opts;
  if (isAtlas && !session) return jsonRes(401, { ok: false, error: "Unauthorized" }, headersOut);
  if (!refererAllowed(request, env)) return jsonRes(403, { ok: false, error: "Forbidden" }, headersOut);
  if (!(await rateLimit(request, env, "obsv", 20, 3600))) {
    return jsonRes(429, { ok: false, error: "Too many requests. Please try again later." }, headersOut);
  }
  const url = new URL(request.url);
  const id = String(url.searchParams.get("id") || "").trim();
  const n = String(url.searchParams.get("n") || "").trim();
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) return jsonRes(400, { ok: false, error: "Bad id" }, headersOut);
  if (n !== "0" && n !== "1") return jsonRes(400, { ok: false, error: "Bad n" }, headersOut);

  const place = await readPlace(env, id);
  if (!place) return jsonRes(404, { ok: false, error: "Not found" }, headersOut);
  const token = String(request.headers.get("X-Obs-Token") || "");
  if (!place.vt || !safeCompare(place.vt, token)) {
    return jsonRes(403, { ok: false, error: "Forbidden" }, headersOut);
  }
  if (Number(n) >= Number(place.vexp || 0)) {
    return jsonRes(400, { ok: false, error: "No such video slot." }, headersOut);
  }
  if ((place.videos || []).some((v) => String(v.n) === n)) {
    return jsonRes(409, { ok: false, error: "Video already stored." }, headersOut);
  }
  const atMs = Date.parse(place.at || "");
  if (!Number.isFinite(atMs) || Math.abs(Date.now() - atMs) > 6 * 3600 * 1000) {
    return jsonRes(410, { ok: false, error: "The submission has expired." }, headersOut);
  }

  const clHeader = request.headers.get("content-length");
  if (clHeader == null) return jsonRes(411, { ok: false, error: "Content-Length is required." }, headersOut);
  const contentLength = Number(clHeader);
  if (!Number.isFinite(contentLength) || contentLength <= 0) return jsonRes(411, { ok: false, error: "Content-Length is required." }, headersOut);
  if (contentLength > OBS_VIDEO_MAX) {
    return jsonRes(413, { ok: false, error: "Each video must be 80 MB or smaller." }, headersOut);
  }

  const reader = request.body.getReader();
  const prefixChunks = [];
  let ext = null;
  let hevc = false;
  try {
    let collected = 0;
    while (collected < 65536) {
      const r = await reader.read();
      if (r.done) break;
      prefixChunks.push(r.value);
      collected += r.value.byteLength;
    }
    const prefix = concatChunks(prefixChunks);
    ext = sniffVideo(prefix);
    if (!ext) {
      try { await reader.cancel(); } catch (e) {}
      return jsonRes(415, { ok: false, error: "Videos must be MP4, MOV or WebM." }, headersOut);
    }
    if (ext === "mp4" || ext === "mov") hevc = detectHevc(prefix);
  } catch (e) {
    return jsonRes(500, { ok: false, error: "Could not store the video. Please try again." }, headersOut);
  }

  const contentType = videoContentType(ext);
  const key = PENDING_PREFIX + id + "/v" + n + "." + ext;
  const { readable, writable } = new FixedLengthStream(contentLength);
  const putP = env.TILES.put(key, readable, { httpMetadata: { contentType } });
  putP.catch(() => {});
  let writer = null;
  try {
    writer = writable.getWriter();
    for (const chunk of prefixChunks) await writer.write(chunk);
    while (true) {
      const r = await reader.read();
      if (r.done) break;
      await writer.write(r.value);
    }
    await writer.close();
    await putP;
  } catch (e) {
    if (writer) { try { await writer.abort(); } catch (e2) {} }
    try { await env.TILES.delete(key); } catch (e2) {}
    return jsonRes(500, { ok: false, error: "Could not store the video. Please try again." }, headersOut);
  }

  let updated = null;
  try {
    const obj = await env.TILES.get(PENDING_PREFIX + id + "/place.json");
    if (obj) updated = JSON.parse(await obj.text());
  } catch (e) {}
  if (!updated) {
    try { await env.TILES.delete(key); } catch (e) {}
    return jsonRes(404, { ok: false, error: "Not found" }, headersOut);
  }
  const cap = sanitizeCaption((updated.vcaps && updated.vcaps[n]) || "");
  const entry = { n: Number(n), name: "v" + n + "." + ext, size: contentLength };
  if (cap) entry.cap = cap;
  if (hevc) entry.hevc = true;
  updated.videos = updated.videos || [];
  updated.videos = updated.videos.filter((v) => String(v.n) !== n);
  updated.videos.push(entry);
  updated.videos.sort((a, b) => Number(a.n) - Number(b.n));
  try {
    await env.TILES.put(PENDING_PREFIX + id + "/place.json", JSON.stringify(updated, null, 2), {
      httpMetadata: { contentType: "application/json" },
    });
  } catch (e) {
    try { await env.TILES.delete(key); } catch (e2) {}
    return jsonRes(500, { ok: false, error: "Could not store the video. Please try again." }, headersOut);
  }
  return jsonRes(200, { ok: true }, headersOut);
}

async function readBody(request) {
  const ct = request.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    try {
      const j = await request.json();
      return j && typeof j === "object" ? j : {};
    } catch (e) {
      return {};
    }
  }
  try {
    const f = await request.formData();
    return { id: String(f.get("id") || "") };
  } catch (e) {
    return {};
  }
}

async function readId(request) {
  return String((await readBody(request)).id || "");
}

async function translateEndpoint(request, env, opts) {
  const { jsonRes, headersOut } = opts;
  const id = (await readId(request)).trim();
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) return jsonRes(400, { ok: false, error: "Bad id" }, headersOut);
  const place = await readPlace(env, id);
  if (!place) return jsonRes(404, { ok: false, error: "Not found" }, headersOut);
  const tr = await translatePlace(env, place);
  if (!tr) return jsonRes(502, { ok: false, error: "Translation failed" }, headersOut);
  return jsonRes(200, { ok: true, tr }, headersOut);
}

async function approve(request, env, opts) {
  const { jsonRes, headersOut } = opts;
  const body = await readBody(request);
  const id = String(body.id || "").trim();
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) return jsonRes(400, { ok: false, error: "Bad id" }, headersOut);
  const place = await readPlace(env, id);
  if (!place) return jsonRes(404, { ok: false, error: "Not found" }, headersOut);

  // Edited translations from the review page win; otherwise try the model. Approval never fails on this.
  let tr = cleanTranslation(body.tr);
  if (!tr) {
    try {
      tr = cleanTranslation(await Promise.race([
        translatePlace(env, place),
        new Promise((r) => setTimeout(() => r(null), 50000)),
      ]));
    } catch (e) { tr = null; }
  }

  const publicPhotos = [];
  let capIdx = 0;
  for (const p of place.photos || []) {
    if (!p || !p.name) continue;
    const myCap = capIdx++;
    const obj = await env.TILES.get(PENDING_PREFIX + id + "/" + p.name);
    if (!obj) continue;
    const pubKey = PUBLIC_PHOTO_PREFIX + id + "/" + p.name;
    await env.TILES.put(pubKey, obj.body, { httpMetadata: { contentType: photoType(p.name) } });
    const pub = {
      src: "/data/observations/" + id + "/" + p.name,
      w: p.w || null,
      h: p.h || null,
    };
    const cap = sanitizeCaption(p.cap);
    if (cap) pub.cap = cap;
    const capTr = tr && tr.cap_i18n && tr.cap_i18n[myCap];
    if (cap && capTr) pub.cap_i18n = capTr;
    publicPhotos.push(pub);
  }
  const photoCount = capIdx;

  const publicVideos = [];
  let vIdx = 0;
  for (const v of (place.videos || []).slice().sort((a, b) => Number(a.n) - Number(b.n))) {
    if (!v || !v.name) continue;
    const myCap = photoCount + vIdx++;
    const obj = await env.TILES.get(PENDING_PREFIX + id + "/" + v.name);
    if (!obj) continue;
    const pubKey = PUBLIC_PHOTO_PREFIX + id + "/" + v.name;
    await env.TILES.put(pubKey, obj.body, { httpMetadata: { contentType: videoContentType(videoExt(v.name)) } });
    const pub = { src: "/data/observations/" + id + "/" + v.name };
    const cap = sanitizeCaption(v.cap);
    if (cap) pub.cap = cap;
    const capTr = tr && tr.cap_i18n && tr.cap_i18n[myCap];
    if (cap && capTr) pub.cap_i18n = capTr;
    publicVideos.push(pub);
  }

  let thPath = null;
  if (place.th) {
    try {
      const tObj = await env.TILES.get(PENDING_PREFIX + id + "/th.jpg");
      if (tObj) {
        await env.TILES.put(PUBLIC_PHOTO_PREFIX + id + "/th.jpg", tObj.body, { httpMetadata: { contentType: "image/jpeg" } });
        thPath = "/data/observations/" + id + "/th.jpg";
      }
    } catch (e) {}
  }

  const feature = {
    type: "Feature",
    geometry: { type: "Point", coordinates: [Number(place.lon), Number(place.lat)] },
    properties: {
      id: place.id,
      n: place.name,
      typ: place.typ,
      by: place.person,
      at: place.at,
      obs: place.observations,
      interp: place.interpretation || "",
      photos: publicPhotos,
      c: OBS_COLORS[place.typ] || "#1A1A1A",
    },
  };
  if (publicVideos.length) feature.properties.videos = publicVideos;
  if (thPath) feature.properties.th = thPath;
  if (place.edited) feature.properties.edited = place.edited;
  if (tr) {
    const pr = feature.properties;
    if (tr.name_i18n) pr.n_i18n = tr.name_i18n;
    if (tr.obs_i18n) pr.obs_i18n = tr.obs_i18n;
    if (tr.interp_i18n && pr.interp) pr.interp_i18n = tr.interp_i18n;
    if (tr.src) pr.src = tr.src;
  }

  let catalog = { type: "FeatureCollection", features: [] };
  try {
    const obj = await env.TILES.get(PUBLIC_CATALOG);
    if (obj) catalog = JSON.parse(await obj.text());
  } catch (e) {}
  if (!catalog || !Array.isArray(catalog.features)) catalog = { type: "FeatureCollection", features: [] };
  catalog.type = "FeatureCollection";
  catalog.features = catalog.features.filter((f) => !(f && f.properties && f.properties.id === place.id));
  catalog.features.push(feature);
  await env.TILES.put(PUBLIC_CATALOG, JSON.stringify(catalog, null, 2), {
    httpMetadata: { contentType: "application/json" },
  });

  await deletePrefix(env, PENDING_PREFIX + id + "/");
  return jsonRes(200, { ok: true }, headersOut);
}

async function reject(request, env, opts) {
  const { jsonRes, headersOut } = opts;
  const id = (await readId(request)).trim();
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) return jsonRes(400, { ok: false, error: "Bad id" }, headersOut);
  await deletePrefix(env, PENDING_PREFIX + id + "/");
  return jsonRes(200, { ok: true }, headersOut);
}

function pubMediaType(name) {
  if (/\.webp$/i.test(name)) return "image/webp";
  if (/\.(mp4|webm|mov)$/i.test(name)) return videoContentType(videoExt(name));
  return "image/jpeg";
}

async function loadCatalog(env) {
  let catalog = { type: "FeatureCollection", features: [] };
  try {
    const obj = await env.TILES.get(PUBLIC_CATALOG);
    if (obj) catalog = JSON.parse(await obj.text());
  } catch (e) {}
  if (!catalog || !Array.isArray(catalog.features)) catalog = { type: "FeatureCollection", features: [] };
  catalog.type = "FeatureCollection";
  return catalog;
}

async function listPublished(env) {
  const catalog = await loadCatalog(env);
  const feats = (catalog.features || []).map((f) => {
    const p = f && f.properties ? f.properties : {};
    const photos = Array.isArray(p.photos) ? p.photos : [];
    const videos = Array.isArray(p.videos) ? p.videos : [];
    return {
      id: p.id,
      n: p.n,
      typ: p.typ,
      by: p.by,
      at: p.at,
      photos: photos.length,
      videos: videos.length,
      first: photos.length ? photos[0].src : "",
      edited: p.edited || null,
    };
  });
  feats.sort((a, b) => String(a.at || "").localeCompare(String(b.at || "")));
  return feats;
}

function buildPendingPlace(feature) {
  const p = (feature && feature.properties) || {};
  const g = (feature && feature.geometry && feature.geometry.coordinates) || [0, 0];
  const photos = (Array.isArray(p.photos) ? p.photos : []).map((ph, i) => {
    const name = String((ph && ph.src) || "").split("/").pop();
    const out = { n: i, name, w: ph && ph.w != null ? ph.w : null, h: ph && ph.h != null ? ph.h : null };
    if (ph && ph.cap) out.cap = ph.cap;
    return out;
  }).filter((x) => x.name);
  const videos = (Array.isArray(p.videos) ? p.videos : []).map((v, i) => {
    const name = String((v && v.src) || "").split("/").pop();
    const out = { n: i, name };
    if (v && v.cap) out.cap = v.cap;
    return out;
  }).filter((x) => x.name);
  const place = {
    id: p.id,
    name: p.n || "",
    typ: p.typ || "other",
    lat: Number(g[1]),
    lon: Number(g[0]),
    observations: p.obs || "",
    interpretation: p.interp || "",
    person: p.by || "",
    contact: "",
    at: p.at || new Date().toISOString(),
    photos,
    vexp: videos.length,
    vcaps: videos.map((v) => v.cap || ""),
    videos,
  };
  if (p.th) place.th = true;
  return place;
}

async function unpublish(request, env, opts) {
  const { jsonRes, headersOut } = opts;
  const id = (await readId(request)).trim();
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) return jsonRes(400, { ok: false, error: "Bad id" }, headersOut);
  const catalog = await loadCatalog(env);
  const idx = catalog.features.findIndex((f) => f && f.properties && f.properties.id === id);
  if (idx < 0) return jsonRes(404, { ok: false, error: "Not found" }, headersOut);
  const feature = catalog.features[idx];
  const place = buildPendingPlace(feature);
  try {
    const keys = await listPrefix(env, PUBLIC_PHOTO_PREFIX + id + "/");
    for (const key of keys) {
      const name = key.slice((PUBLIC_PHOTO_PREFIX + id + "/").length);
      if (!name) continue;
      const obj = await env.TILES.get(key);
      if (!obj) continue;
      await env.TILES.put(PENDING_PREFIX + id + "/" + name, obj.body, {
        httpMetadata: { contentType: pubMediaType(name) },
      });
    }
    await env.TILES.put(PENDING_PREFIX + id + "/place.json", JSON.stringify(place, null, 2), {
      httpMetadata: { contentType: "application/json" },
    });
    catalog.features.splice(idx, 1);
    await env.TILES.put(PUBLIC_CATALOG, JSON.stringify(catalog, null, 2), {
      httpMetadata: { contentType: "application/json" },
    });
    await deletePrefix(env, PUBLIC_PHOTO_PREFIX + id + "/");
  } catch (e) {
    return jsonRes(500, { ok: false, error: "Could not unpublish. Please try again." }, headersOut);
  }
  return jsonRes(200, { ok: true }, headersOut);
}

async function deleteObs(request, env, opts) {
  const { jsonRes, headersOut } = opts;
  const id = (await readId(request)).trim();
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) return jsonRes(400, { ok: false, error: "Bad id" }, headersOut);
  const catalog = await loadCatalog(env);
  const idx = catalog.features.findIndex((f) => f && f.properties && f.properties.id === id);
  if (idx < 0) return jsonRes(404, { ok: false, error: "Not found" }, headersOut);
  catalog.features.splice(idx, 1);
  try {
    await env.TILES.put(PUBLIC_CATALOG, JSON.stringify(catalog, null, 2), {
      httpMetadata: { contentType: "application/json" },
    });
    await deletePrefix(env, PUBLIC_PHOTO_PREFIX + id + "/");
  } catch (e) {
    return jsonRes(500, { ok: false, error: "Could not delete. Please try again." }, headersOut);
  }
  return jsonRes(200, { ok: true }, headersOut);
}


// ---- admin edit of observations (pending or published) -------------------------
async function jsonPost(request, opts) {
  const { jsonRes, headersOut } = opts;
  const origin = request.headers.get("origin");
  if (origin) {
    let oh = "";
    try {
      oh = new URL(origin).host;
    } catch (e) {}
    if (oh !== new URL(request.url).host) return { res: jsonRes(403, { ok: false, error: "Forbidden" }, headersOut) };
  }
  if (!(request.headers.get("content-type") || "").includes("application/json")) {
    return { res: jsonRes(415, { ok: false, error: "JSON only" }, headersOut) };
  }
  try {
    const text = await request.text();
    if (text.length > 200000) throw new Error("big");
    const b = JSON.parse(text);
    if (!b || typeof b !== "object" || Array.isArray(b)) throw new Error("bad");
    return { body: b };
  } catch (e) {
    return { res: jsonRes(400, { ok: false, error: "Bad request" }, headersOut) };
  }
}

function langObj(o) {
  const out = {};
  for (const l of LANGS) out[l] = o && o[l] ? String(o[l]) : "";
  return out;
}

async function getObs(request, env, opts) {
  const { jsonRes, headersOut } = opts;
  const id = String(new URL(request.url).searchParams.get("id") || "").trim();
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) return jsonRes(400, { ok: false, error: "Bad id" }, headersOut);
  const place = await readPlace(env, id);
  if (place) {
    const vids = (place.videos || []).map((v) => ({ cap: v.cap || "" }));
    return jsonRes(200, {
      ok: true,
      kind: "pending",
      types: [...OBS_TYPES],
      langs: LANGS,
      rec: {
        id, name: place.name || "", typ: place.typ || "other", person: place.person || "", contact: place.contact || "",
        lat: place.lat, lon: place.lon, observations: place.observations || "", interpretation: place.interpretation || "",
        photos: (place.photos || []).map((p) => ({ cap: p.cap || "" })), videos: vids, tr: null,
      },
    }, headersOut);
  }
  const catalog = await loadCatalog(env);
  const f = (catalog.features || []).find((x) => x && x.properties && x.properties.id === id);
  if (!f) return jsonRes(404, { ok: false, error: "Not found" }, headersOut);
  const p = f.properties;
  const pr = p;
  const g = (f.geometry && f.geometry.coordinates) || [0, 0];
  const capOf = (m) => ({ cap: m.cap || "", cap_i18n: m.cap_i18n ? langObj(m.cap_i18n) : null });
  return jsonRes(200, {
    ok: true,
    kind: "published",
    types: [...OBS_TYPES],
    langs: LANGS,
    rec: {
      id, name: p.n || "", typ: p.typ || "other", person: p.by || "", contact: null, lat: Number(g[1]), lon: Number(g[0]),
      observations: p.obs || "", interpretation: p.interp || "",
      photos: (Array.isArray(p.photos) ? p.photos : []).map(capOf),
      videos: (Array.isArray(p.videos) ? p.videos : []).map(capOf),
      media: publishedMedia(pr),
      tr: { name_i18n: langObj(p.n_i18n), obs_i18n: langObj(p.obs_i18n), interp_i18n: langObj(p.interp_i18n) },
    },
  }, headersOut);
}

async function editObs(request, env, opts) {
  const { jsonRes, headersOut, session, cleanField } = opts;
  const parsed = await jsonPost(request, opts);
  if (parsed.res) return parsed.res;
  const b = parsed.body;
  const bad = (msg) => jsonRes(400, { ok: false, error: msg }, headersOut);
  const id = String(b.id || "").trim();
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) return bad("Bad id");
  const name = cleanField(b.name, 120);
  const typ = String(b.typ || "").trim().toLowerCase();
  const observations = cleanField(b.observations, 4000);
  const interpretation = cleanField(b.interpretation, 4000);
  const person = cleanField(b.person, 80);
  const contact = cleanField(b.contact, 200);
  const lat = Number(String(b.lat == null ? "" : b.lat).trim());
  const lon = Number(String(b.lon == null ? "" : b.lon).trim());
  if (!name) return bad("Please enter a place name.");
  if (!OBS_TYPES.has(typ)) return bad("Please choose a valid type.");
  if (!observations) return bad("Please describe what you see.");
  if (!person) return bad("Please enter a name.");
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) return bad("Please set a valid location.");
  const caps = (arr, n) => {
    if (arr == null) return null;
    if (!Array.isArray(arr) || arr.length !== n) return false;
    return arr.map((c) => sanitizeCaption(c));
  };
  const stamp = { at: new Date().toISOString(), by: String(session.name || "").slice(0, 80) };

  const place = await readPlace(env, id);
  if (place) {
    const pc = caps(b.photoCaps, (place.photos || []).length);
    const vc = caps(b.videoCaps, (place.videos || []).length);
    if (pc === false || vc === false) return bad("Bad captions");
    Object.assign(place, { name, typ, observations, interpretation, person, contact, lat, lon, edited: stamp });
    if (pc) place.photos.forEach((p, i) => { if (pc[i]) p.cap = pc[i]; else delete p.cap; });
    if (vc) {
      place.videos.forEach((v, i) => { if (vc[i]) v.cap = vc[i]; else delete v.cap; });
      place.vcaps = Array.isArray(place.vcaps) ? place.vcaps : [];
      place.videos.forEach((v, i) => { place.vcaps[Number.isFinite(Number(v.n)) ? Number(v.n) : i] = vc[i] || ""; });
    }
    await env.TILES.put(PENDING_PREFIX + id + "/place.json", JSON.stringify(place, null, 2), { httpMetadata: { contentType: "application/json" } });
    return jsonRes(200, { ok: true, kind: "pending" }, headersOut);
  }

  const catalog = await loadCatalog(env);
  const f = (catalog.features || []).find((x) => x && x.properties && x.properties.id === id);
  if (!f) return jsonRes(404, { ok: false, error: "Not found" }, headersOut);
  const pr = f.properties;
  const photos = Array.isArray(pr.photos) ? pr.photos : [];
  const videos = Array.isArray(pr.videos) ? pr.videos : [];
  const pc = caps(b.photoCaps, photos.length);
  const vc = caps(b.videoCaps, videos.length);
  if (pc === false || vc === false) return bad("Bad captions");
  pr.n = name;
  pr.typ = typ;
  pr.c = OBS_COLORS[typ] || "#1A1A1A";
  pr.by = person;
  pr.obs = observations;
  pr.interp = interpretation;
  f.geometry = { type: "Point", coordinates: [lon, lat] };
  const applyCaps = (list, arr, trArr) => {
    list.forEach((m, i) => {
      if (arr) { if (arr[i]) m.cap = arr[i]; else { delete m.cap; delete m.cap_i18n; } }
      if (trArr && m.cap) {
        const t = cleanI18n(trArr[i], 200);
        if (t) m.cap_i18n = t; else delete m.cap_i18n;
      }
    });
  };
  const tr = b.tr && typeof b.tr === "object" ? b.tr : null;
  applyCaps(photos, pc, tr && Array.isArray(tr.photo_cap_i18n) && tr.photo_cap_i18n.length === photos.length ? tr.photo_cap_i18n : null);
  applyCaps(videos, vc, tr && Array.isArray(tr.video_cap_i18n) && tr.video_cap_i18n.length === videos.length ? tr.video_cap_i18n : null);
  if (tr) {
    const setI = (key, val, max, keep) => {
      const c = keep ? cleanI18n(val, max) : null;
      if (c) pr[key] = c; else delete pr[key];
    };
    setI("n_i18n", tr.name_i18n, 200, true);
    setI("obs_i18n", tr.obs_i18n, 6000, true);
    setI("interp_i18n", tr.interp_i18n, 6000, !!interpretation);
  }
  if (!interpretation) delete pr.interp_i18n;
  pr.edited = stamp;
  await env.TILES.put(PUBLIC_CATALOG, JSON.stringify(catalog, null, 2), { httpMetadata: { contentType: "application/json" } });
  return jsonRes(200, { ok: true, kind: "published" }, headersOut);
}

// ---- owner media add/delete on published observations ---------------------------
function sameOriginOk(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch (e) {
    return false;
  }
}

function publishedMedia(pr) {
  const pick = (m) => ({ src: String((m && m.src) || ""), cap: (m && m.cap) || "" });
  return {
    photos: (Array.isArray(pr.photos) ? pr.photos : []).map(pick),
    videos: (Array.isArray(pr.videos) ? pr.videos : []).map(pick),
    th: pr.th || null,
  };
}

function findPublished(catalog, id) {
  return (catalog.features || []).find((x) => x && x.properties && x.properties.id === id) || null;
}

// Returns the file name when src is exactly /data/observations/<id>/<name>, else null.
function ownedMediaName(id, src) {
  const prefix = "/data/observations/" + id + "/";
  const s = String(src || "");
  if (!s.startsWith(prefix)) return null;
  const name = s.slice(prefix.length);
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/.test(name) || name.includes("..")) return null;
  return name;
}

async function freeMediaName(env, id, pr, kind, ext) {
  const used = new Set();
  for (const key of await listPrefix(env, PUBLIC_PHOTO_PREFIX + id + "/")) used.add(key.slice((PUBLIC_PHOTO_PREFIX + id + "/").length));
  for (const m of [].concat(pr.photos || [], pr.videos || [])) {
    const n = ownedMediaName(id, m && m.src);
    if (n) used.add(n);
  }
  if (pr.th) {
    const n = ownedMediaName(id, pr.th);
    if (n) used.add(n);
  }
  for (let i = 0; i < 10000; i++) {
    const name = (kind === "video" ? "v" : "") + i + "." + ext;
    if (!used.has(name)) return name;
  }
  return null;
}

async function saveCatalog(env, catalog) {
  await env.TILES.put(PUBLIC_CATALOG, JSON.stringify(catalog, null, 2), {
    httpMetadata: { contentType: "application/json" },
  });
  invalidateObservationsCache();
}

async function addMedia(request, env, opts) {
  const { jsonRes, headersOut, session } = opts;
  if (!sameOriginOk(request)) return jsonRes(403, { ok: false, error: "Forbidden" }, headersOut);
  const url = new URL(request.url);
  const id = String(url.searchParams.get("id") || "").trim();
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) return jsonRes(400, { ok: false, error: "Bad id" }, headersOut);
  const caption = sanitizeCaption(url.searchParams.get("cap") || "");
  const ct = (request.headers.get("content-type") || "").toLowerCase();

  let kind = null;
  let ext = null;
  let bytes = null; // photo bytes
  let contentLength = 0;
  let hevc = false;
  let videoStream = null;
  let w = null;
  let h = null;

  if (ct.includes("multipart/form-data")) {
    const cl = Number(request.headers.get("content-length") || 0);
    if (Number.isFinite(cl) && cl > OBS_PHOTO_MAX + 256 * 1024) {
      return jsonRes(413, { ok: false, error: "Each photo must be 5 MB or smaller." }, headersOut);
    }
    let form;
    try {
      form = await request.formData();
    } catch (e) {
      return jsonRes(400, { ok: false, error: "Could not read the upload." }, headersOut);
    }
    const f = form.get("file");
    if (!f || typeof f !== "object" || f.size == null) return jsonRes(400, { ok: false, error: "Please choose a photo." }, headersOut);
    if (f.size > OBS_PHOTO_MAX) return jsonRes(413, { ok: false, error: "Each photo must be 5 MB or smaller." }, headersOut);
    try {
      bytes = new Uint8Array(await f.arrayBuffer());
    } catch (e) {
      return jsonRes(400, { ok: false, error: "Could not read the photo." }, headersOut);
    }
    ext = detectImageExt(bytes);
    if (!ext) return jsonRes(415, { ok: false, error: "Photos must be JPEG or WebP." }, headersOut);
    const wn = Number(form.get("w"));
    const hn = Number(form.get("h"));
    if (Number.isFinite(wn) && wn > 0 && wn < 50000) w = Math.round(wn);
    if (Number.isFinite(hn) && hn > 0 && hn < 50000) h = Math.round(hn);
    kind = "photo";
  } else {
    const clHeader = request.headers.get("content-length");
    if (clHeader == null) return jsonRes(411, { ok: false, error: "Content-Length is required." }, headersOut);
    contentLength = Number(clHeader);
    if (!Number.isFinite(contentLength) || contentLength <= 0) return jsonRes(411, { ok: false, error: "Content-Length is required." }, headersOut);
    if (contentLength > OBS_VIDEO_MAX) return jsonRes(413, { ok: false, error: "Each video must be 80 MB or smaller." }, headersOut);
    const reader = request.body.getReader();
    const prefixChunks = [];
    try {
      let collected = 0;
      while (collected < 65536) {
        const r = await reader.read();
        if (r.done) break;
        prefixChunks.push(r.value);
        collected += r.value.byteLength;
      }
      const prefix = concatChunks(prefixChunks);
      ext = sniffVideo(prefix);
      if (!ext) {
        try { await reader.cancel(); } catch (e) {}
        return jsonRes(415, { ok: false, error: "Videos must be MP4, MOV or WebM." }, headersOut);
      }
      if (ext === "mp4" || ext === "mov") hevc = detectHevc(prefix);
    } catch (e) {
      return jsonRes(500, { ok: false, error: "Could not store the video. Please try again." }, headersOut);
    }
    kind = "video";
    videoStream = { reader, prefixChunks };
  }

  let catalog = await loadCatalog(env);
  let f = findPublished(catalog, id);
  if (!f) {
    if (videoStream) { try { await videoStream.reader.cancel(); } catch (e) {} }
    return jsonRes(404, { ok: false, error: "Not found" }, headersOut);
  }
  let pr = f.properties;
  const photos = Array.isArray(pr.photos) ? pr.photos : [];
  const videos = Array.isArray(pr.videos) ? pr.videos : [];
  if (kind === "photo" && photos.length >= 20) {
    return jsonRes(400, { ok: false, error: "A place can have no more than 20 photos." }, headersOut);
  }
  if (kind === "video" && videos.length >= OBS_MAX_VIDEOS) {
    try { await videoStream.reader.cancel(); } catch (e) {}
    return jsonRes(400, { ok: false, error: "A place can have no more than 2 videos." }, headersOut);
  }

  const name = await freeMediaName(env, id, pr, kind, ext);
  if (!name) return jsonRes(500, { ok: false, error: "Could not store the file. Please try again." }, headersOut);
  const key = PUBLIC_PHOTO_PREFIX + id + "/" + name;

  if (kind === "photo") {
    try {
      await env.TILES.put(key, bytes, { httpMetadata: { contentType: photoType(name) } });
    } catch (e) {
      return jsonRes(500, { ok: false, error: "Could not store the photo. Please try again." }, headersOut);
    }
  } else {
    const { reader, prefixChunks } = videoStream;
    const { readable, writable } = new FixedLengthStream(contentLength);
    const putP = env.TILES.put(key, readable, { httpMetadata: { contentType: videoContentType(ext) } });
    putP.catch(() => {});
    let writer = null;
    try {
      writer = writable.getWriter();
      for (const chunk of prefixChunks) await writer.write(chunk);
      while (true) {
        const r = await reader.read();
        if (r.done) break;
        await writer.write(r.value);
      }
      await writer.close();
      await putP;
    } catch (e) {
      if (writer) { try { await writer.abort(); } catch (e2) {} }
      try { await env.TILES.delete(key); } catch (e2) {}
      return jsonRes(500, { ok: false, error: "Could not store the video. Please try again." }, headersOut);
    }
  }

  // Reload the catalog so edits made while the file was uploading are kept.
  catalog = await loadCatalog(env);
  f = findPublished(catalog, id);
  if (!f) {
    try { await env.TILES.delete(key); } catch (e) {}
    return jsonRes(404, { ok: false, error: "Not found" }, headersOut);
  }
  pr = f.properties;
  const src = "/data/observations/" + id + "/" + name;
  if (kind === "photo") {
    const entry = { src, w, h };
    if (caption) entry.cap = caption;
    pr.photos = Array.isArray(pr.photos) ? pr.photos : [];
    pr.photos.push(entry);
    if (!pr.th) pr.th = pr.photos[0].src;
  } else {
    const entry = { src };
    if (caption) entry.cap = caption;
    if (hevc) entry.hevc = true;
    pr.videos = Array.isArray(pr.videos) ? pr.videos : [];
    pr.videos.push(entry);
  }
  try {
    await saveCatalog(env, catalog);
  } catch (e) {
    try { await env.TILES.delete(key); } catch (e2) {}
    return jsonRes(500, { ok: false, error: "Could not update the catalog. Please try again." }, headersOut);
  }
  return jsonRes(200, { ok: true, src, kind, media: publishedMedia(pr) }, headersOut);
}

async function deleteMedia(request, env, opts) {
  const { jsonRes, headersOut, session } = opts;
  const parsed = await jsonPost(request, opts);
  if (parsed.res) return parsed.res;
  const b = parsed.body;
  const id = String(b.id || "").trim();
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) return jsonRes(400, { ok: false, error: "Bad id" }, headersOut);
  const src = String(b.src || "");
  const name = ownedMediaName(id, src);
  if (!name) return jsonRes(400, { ok: false, error: "Bad media path" }, headersOut);
  const catalog = await loadCatalog(env);
  const f = findPublished(catalog, id);
  if (!f) return jsonRes(404, { ok: false, error: "Not found" }, headersOut);
  const pr = f.properties;
  const photos = Array.isArray(pr.photos) ? pr.photos : [];
  const videos = Array.isArray(pr.videos) ? pr.videos : [];
  const pi = photos.findIndex((m) => m && m.src === src);
  const vi = videos.findIndex((m) => m && m.src === src);
  if (pi < 0 && vi < 0) return jsonRes(404, { ok: false, error: "Media not found" }, headersOut);

  let dropThumbFile = false;
  if (pi >= 0) {
    photos.splice(pi, 1);
    pr.photos = photos;
    const thName = pr.th ? ownedMediaName(id, pr.th) : null;
    const thumbHit = pr.th === src || (pi === 0 && thName === "th.jpg") || (pi === 0 && !pr.th);
    if (thumbHit || (pr.th && pr.th === src)) {
      if (thName === "th.jpg") dropThumbFile = true;
      if (photos.length) pr.th = photos[0].src;
      else delete pr.th;
    }
  } else {
    videos.splice(vi, 1);
    if (videos.length) pr.videos = videos;
    else delete pr.videos;
  }
  try {
    await saveCatalog(env, catalog);
  } catch (e) {
    return jsonRes(500, { ok: false, error: "Could not update the catalog. Please try again." }, headersOut);
  }
  // Only remove the object when nothing in the catalog still points at it.
  const stillUsed = (catalog.features || []).some((x) => {
    const p = (x && x.properties) || {};
    return p.th === src || [].concat(p.photos || [], p.videos || []).some((m) => m && m.src === src);
  });
  if (!stillUsed) {
    try { await env.TILES.delete(PUBLIC_PHOTO_PREFIX + id + "/" + name); } catch (e) {}
  }
  if (dropThumbFile) {
    const thSrc = "/data/observations/" + id + "/th.jpg";
    const thUsed = (catalog.features || []).some((x) => {
      const p = (x && x.properties) || {};
      return p.th === thSrc || [].concat(p.photos || [], p.videos || []).some((m) => m && m.src === thSrc);
    });
    if (!thUsed) {
      try { await env.TILES.delete(PUBLIC_PHOTO_PREFIX + id + "/th.jpg"); } catch (e) {}
    }
  }
  return jsonRes(200, { ok: true, media: publishedMedia(pr) }, headersOut);
}

const ADMIN_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive">
<title>Atlas admin</title>
<link rel="icon" type="image/png" sizes="48x48" href="/icon-48.png">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<script src="/vendor/pmtiles.js?v=1"></script>
<script src="/geotiff.js?v=2"></script>
<script src="/zipstore.js?v=2"></script>
<style>
body{margin:0;background:#fafaf9;color:#1c1917;font:14px/1.5 Inter,system-ui,sans-serif}
.wrap{max-width:880px;margin:0 auto;padding:24px 16px 64px}
h1{font-size:20px;margin:0 0 4px}.sub{color:#78716c;font-size:13px;margin:0 0 20px}
.place{background:#fff;border:1px solid #e7e5e4;border-radius:14px;padding:16px;margin:0 0 14px;box-shadow:0 1px 2px rgba(0,0,0,.04),0 4px 16px rgba(0,0,0,.04)}
.place h2{margin:0 0 2px;font-size:16px}.meta{color:#78716c;font-size:12px;margin:0 0 10px}
.sw{display:inline-block;width:10px;height:10px;border-radius:2px;border:1px solid rgba(0,0,0,.25);vertical-align:baseline;margin-right:6px}
.field{margin:10px 0}.label{font-size:11px;color:#78716c;letter-spacing:.04em;text-transform:uppercase}
.body{white-space:pre-wrap;margin:2px 0 0}
.interp{color:#78716c;font-size:13px}
.photos{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 4px}
.photo{width:120px}
.photos img{width:120px;height:90px;object-fit:cover;border-radius:8px;border:1px solid #e7e5e4;background:#f5f5f4;cursor:pointer;display:block}
.photo .cap{font-size:11px;color:#78716c;margin:4px 0 0;line-height:1.35;overflow-wrap:anywhere}
.videos{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 4px}
.video{width:240px}
.videos video{width:240px;border-radius:8px;border:1px solid #e7e5e4;background:#000;display:block}
.video .cap{font-size:11px;color:#78716c;margin:4px 0 0;line-height:1.35;overflow-wrap:anywhere}
.actions{display:flex;gap:8px;margin-top:12px}
button{font:inherit;color:#1c1917;font-size:13px;padding:7px 14px;border-radius:9px;border:1px solid #e7e5e4;background:#fff;cursor:pointer}
.approve{border-color:#1c1917;background:#1c1917;color:#fff}
.reject{border-color:#b91c1c;color:#b91c1c}
button:disabled{opacity:.5;cursor:default}
.tr{margin:12px 0 0;border-top:1px solid #e7e5e4;padding-top:10px}
.tr .tl{display:flex;gap:6px;align-items:flex-start;margin:3px 0}
.tr .lg{width:22px;flex:none;font-size:11px;color:#78716c;text-transform:uppercase;padding-top:7px}
.tr textarea{flex:1;font:inherit;font-size:13px;padding:6px 8px;border:1px solid #e7e5e4;border-radius:8px;resize:vertical;min-height:34px}
.err{color:#b91c1c;font-size:13px;margin:8px 0 0}
.empty{color:#78716c}
.lb{position:fixed;inset:0;background:rgba(20,18,16,.82);z-index:50}
.lb[hidden]{display:none}
.lb-stage{position:absolute;inset:0;z-index:1;display:flex;align-items:center;justify-content:center;overflow:hidden;touch-action:none;padding:56px 16px}
.lb-img{max-width:100%;max-height:100%;object-fit:contain;user-select:none;-webkit-user-drag:none;transform-origin:center;transition:opacity .16s ease;cursor:grab}
.lb-img.fading{opacity:0}
.lb-x{position:absolute;top:14px;right:14px;z-index:3;width:40px;height:40px;padding:0;border:1px solid rgba(250,250,249,.3);border-radius:10px;background:rgba(28,25,23,.55);color:#fafaf9;font:inherit;font-size:24px;line-height:1;cursor:pointer}
.lb-x:hover{background:rgba(28,25,23,.8)}
.lb-p,.lb-n{position:absolute;top:50%;transform:translateY(-50%);z-index:2;width:40px;height:56px;padding:0;border:0;background:rgba(28,25,23,.45);color:#fff;font:inherit;font-size:26px;line-height:1;cursor:pointer}
.lb-p{left:0;border-radius:0 10px 10px 0}.lb-n{right:0;border-radius:10px 0 0 10px}
.lb-p:hover,.lb-n:hover{background:rgba(28,25,23,.7)}
.hevc{background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;font-size:12px;padding:4px 8px;border-radius:7px;margin:4px 0 0;line-height:1.35}
.hd{display:flex;align-items:center;justify-content:space-between;margin:0 0 14px}
.hd h1{margin:0}.hd .back{font-size:13px;color:#1c1917;text-decoration:none;border:1px solid #e7e5e4;padding:6px 12px;border-radius:9px;background:#fff}
.tabs{display:flex;gap:8px;margin:0 0 18px}
.tab{font:inherit;font-size:13px;padding:7px 14px;border-radius:9px;border:1px solid #e7e5e4;background:#fff;cursor:pointer}
.tabs{width:fit-content;max-width:100%;box-sizing:border-box;background:rgba(0,0,0,.04);padding:3px;gap:2px;border-radius:11px}.tab{background:transparent;border-color:transparent;color:rgba(0,0,0,.78)}.tab.on,.tab.on:hover,.tab.on:active{border-color:transparent;background:#fff;color:rgba(0,0,0,.92);box-shadow:0 1px 2px rgba(0,0,0,.10),0 3px 8px rgba(0,0,0,.10)}
.sec{font-size:14px;margin:22px 0 10px;color:#1c1917}
.pub-row{background:#fff;border:1px solid #e7e5e4;border-radius:12px;padding:12px 14px;margin:0 0 10px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.pub-info{flex:1;min-width:180px}
.pub-name{font-size:14px;font-weight:600}.pub-meta{color:#78716c;font-size:12px;margin:2px 0 0}.pub-meta time{white-space:nowrap}
.pub-thumb{width:56px;height:56px;object-fit:cover;border-radius:8px;border:1px solid #e7e5e4;background:#f5f5f4}
.who{font-size:12px;color:#78716c;margin:-10px 0 14px}.who a{color:#78716c;margin-left:8px}
button.u-seg{background:rgba(0,0,0,.04);border-color:transparent;color:rgba(0,0,0,.78)}button.u-seg.on,button.u-seg.on:hover,button.u-seg.on:active{background:#fff;color:rgba(0,0,0,.92);border-color:transparent;box-shadow:0 0 0 1px rgba(0,0,0,.10),0 1px 2px rgba(0,0,0,.12),0 3px 8px rgba(0,0,0,.12)}.u-exp{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.u-expin{padding:5px 8px;border:1px solid #e7e5e4;border-radius:8px;font:inherit;font-size:13px;background:#fff}
.u-form{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 18px}
.u-form input,.u-form select,.u-row select,.u-row input[type=date]{padding:7px 10px;border:1px solid #e7e5e4;border-radius:9px;font:inherit;font-size:13px;background:#fff}
.u-wrap{overflow-x:auto;background:#fff;border:1px solid #e7e5e4;border-radius:12px;margin:0 0 8px}
.u-table{width:100%;border-collapse:collapse;font-size:13px}
.u-table th{text-align:left;font-weight:600;font-size:12px;color:#78716c;padding:9px 10px;border-bottom:1px solid #e7e5e4;white-space:nowrap}
.u-table td{padding:8px 10px;border-bottom:1px solid #f5f5f4;vertical-align:middle;white-space:nowrap}
.u-table tr:last-child td{border-bottom:0}
.u-table select,.u-table input[type=date]{padding:5px 8px;border:1px solid #e7e5e4;border-radius:8px;font:inherit;font-size:13px;background:#fff}
.u-pw{font-family:JetBrains Mono,monospace;letter-spacing:.08em;margin-right:6px}
.u-eye{font:inherit;font-size:12px;padding:3px 7px;border-radius:7px;border:1px solid #e7e5e4;background:#fff;cursor:pointer;vertical-align:middle}
.u-na{color:#78716c;font-size:12px}
.u-lbl{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:#57534e}
.u-act{display:flex;gap:6px;flex-wrap:wrap}
.u-sw{display:flex;align-items:center;gap:8px;margin:0 0 18px;font-size:13px}
.dl-all{display:inline-flex;align-items:center;gap:6px;font-size:13px;white-space:nowrap;cursor:pointer}
.dl-grp{margin:0 0 10px}
.dl-gh{display:flex;align-items:center;gap:8px;padding:6px 2px}
.dl-gt{border:0;background:none;padding:2px 4px;font-size:14px;font-weight:600;color:#1c1917}
.dl-gt:before{content:"";display:inline-block;width:0;height:0;border-left:5px solid #57534e;border-top:4px solid transparent;border-bottom:4px solid transparent;margin-right:8px;vertical-align:middle;transition:transform .15s}
.dl-gt[aria-expanded=true]:before{transform:rotate(90deg)}
.dl-n{color:#78716c;font-weight:400;font-size:12px}
.dl-c{width:28px}.dl-f{font-family:JetBrains Mono,monospace;font-size:12px}.dl-s{text-align:right}
.dl-row{cursor:pointer}.dl-one{border:0;background:none;padding:0;font:inherit;font-size:13px;color:#1c1917;text-decoration:underline;text-decoration-color:#d6d3d1;text-underline-offset:3px;cursor:pointer;text-align:left}.dl-one:hover{text-decoration-color:#1c1917}.dl-row:hover td{background:#fafaf9}.dl-row.on td{background:#fff;box-shadow:inset 0 1px 0 rgba(0,0,0,.08),inset 0 -1px 0 rgba(0,0,0,.08)}
.dl-grp input[type=checkbox],.dl-all input{width:16px;height:16px;cursor:pointer;accent-color:#1c1917}
.dl-tray{position:sticky;bottom:0;background:#fff;border:1px solid #e7e5e4;border-radius:12px;padding:10px 12px;margin:16px 0 0;box-shadow:0 -4px 16px rgba(0,0,0,.05)}
.dl-tray-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dl-sp{flex:1}
.dl-tray select{padding:7px 10px;border:1px solid #e7e5e4;border-radius:9px;font:inherit;background:#fff}
.linkbtn{border:0;background:none;padding:2px 4px;text-decoration:underline;color:#57534e;font-size:13px}
.dl-chips{display:flex;flex-wrap:wrap;gap:6px;max-height:140px;overflow:auto;margin:10px 0 0}
.dl-chip{display:inline-flex;align-items:center;gap:4px;font-size:12px;background:#f5f5f4;border-radius:7px;padding:2px 4px 2px 8px}
.dl-chip button{border:0;background:none;padding:0 4px;font-size:14px;line-height:1;color:#78716c}
.dl-progress{font-size:13px;margin:10px 0 0}
.dl-bar{height:6px;background:#e7e5e4;border-radius:3px;overflow:hidden;margin:0 0 6px}
.dl-bar-fill{height:100%;width:0;background:#1c1917;transition:width .2s}
.dl-ptext{display:flex;align-items:center;gap:10px;justify-content:space-between}
.edit-form{flex:1 1 100%;margin:12px 0 0;border-top:1px solid #e7e5e4;padding-top:10px}
.ef{display:block;margin:8px 0}.ef input,.ef textarea,.ef select{width:100%;box-sizing:border-box;font:inherit;font-size:13px;padding:6px 8px;border:1px solid #e7e5e4;border-radius:8px;background:#fff}
.ef-row{display:flex;gap:8px;flex-wrap:wrap}.ef-row .ef{flex:1;min-width:120px}
.edit-form details{margin:10px 0}.edit-form summary{cursor:pointer;font-size:13px}
.em-box{margin:14px 0 4px;border:1px solid #e7e5e4;border-radius:12px;padding:12px;background:#fafaf9}
.em-title{font-size:11px;color:#78716c;letter-spacing:.04em;text-transform:uppercase;margin:0 0 8px}
.em-grid{display:flex;flex-wrap:wrap;gap:10px}
.em-card{width:112px;max-width:100%}
.em-card img,.em-card video{width:112px;height:84px;object-fit:cover;border-radius:8px;border:1px solid #d6d3d1;background:#f5f5f4;display:block}
.em-card video{background:#1c1917}
.em-kind{font-size:11px;color:#78716c;margin:4px 0 0;overflow-wrap:anywhere;line-height:1.3}
.em-del{margin-top:6px;width:100%;font-size:12px;padding:5px 8px;border-radius:8px;border:1px solid #d6d3d1;background:rgba(250,250,249,0.96);color:#1c1917}
.em-del.confirm{border-color:#b91c1c;color:#b91c1c;background:#fff}
.em-keep{margin-top:4px;width:100%;font-size:12px;padding:5px 8px;border-radius:8px}
.em-add{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px}
.em-add input[type=text]{flex:1 1 180px;min-width:0;box-sizing:border-box;font:inherit;font-size:13px;padding:6px 8px;border:1px solid #d6d3d1;border-radius:8px;background:#fff}
.em-pick{display:inline-block;font-size:13px;padding:7px 14px;border-radius:9px;border:1px solid #d6d3d1;background:rgba(250,250,249,0.96);color:#1c1917;cursor:pointer}
.em-pick input{position:absolute;width:1px;height:1px;opacity:0;overflow:hidden;clip:rect(0 0 0 0)}
.em-status{font-size:12px;color:#78716c;margin:8px 0 0}
.em-bar{height:6px;background:#e7e5e4;border-radius:3px;overflow:hidden;margin:6px 0 0}
.em-bar-fill{height:100%;width:0;background:#1c1917;transition:width .2s}
.em-empty{font-size:13px;color:#78716c;margin:0}
.dl-tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 12px}
.dl-tools input[type=text]{flex:1;min-width:160px;padding:8px 10px;border:1px solid #e7e5e4;border-radius:9px;font:inherit}
.sheet-row{display:flex;align-items:center;gap:10px;padding:7px 10px;border:1px solid #e7e5e4;border-radius:9px;margin:0 0 6px;background:#fff}
.sheet-row input{accent-color:#1c1917}
.sheet-code{font-family:JetBrains Mono,monospace;font-size:13px;flex:1}
.sheet-btn{font:inherit;font-size:12px;padding:4px 10px;border-radius:7px;border:1px solid #e7e5e4;background:#fff;cursor:pointer}
.primary{border-color:#1c1917;background:#1c1917;color:#fff}
.layer-row{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid #e7e5e4;border-radius:9px;margin:0 0 6px;background:#fff;flex-wrap:wrap}
.layer-name{flex:1;min-width:180px;font-size:13px}
.layer-btns{display:flex;gap:6px}
</style></head><body><div class="wrap">
<header class="hd"><h1>Atlas admin</h1><a class="back" href="/">Back to map</a></header>
<p class="who"><span id="who"></span><a href="/__auth/logout">Log out</a></p>
<nav class="tabs"><button type="button" class="tab on" data-tab="obs">Observations</button><button type="button" class="tab" data-tab="dl">Downloads</button><button type="button" class="tab" data-tab="users" id="tabbtn-users" hidden>Users</button></nav>
<div id="tab-obs">
<div id="list"><p class="empty">Loading...</p></div>
<h2 class="sec">Published</h2>
<div id="pub"><p class="empty">Loading...</p></div>
</div>
<div id="tab-dl" hidden>
<div class="dl-tools"><label class="dl-all"><input type="checkbox" id="dl-all"> Select all</label><input type="text" id="dl-filter" placeholder="Search, e.g. 200k, 500k, K-42, magnetic" autocomplete="off" spellcheck="false"><span class="u-na" id="dl-count"></span></div>
<div id="dl-list"><p class="empty">Loading...</p></div>
<div class="dl-tray" id="dl-tray">
<div class="dl-tray-top"><strong id="dl-sum">Nothing selected</strong><button type="button" class="linkbtn" id="dl-show" hidden>Show</button><span class="dl-sp"></span><label class="u-lbl">Rasters as <select id="dl-fmt"><option value="tif">GeoTIFF</option><option value="tif-half">GeoTIFF, half resolution</option><option value="pmtiles">PMTiles</option></select></label><button type="button" id="dl-clear">Clear</button><button type="button" class="primary" id="dl-go">Download</button></div>
<div class="dl-chips" id="dl-chips" hidden></div>
<div class="dl-progress" id="dl-progress" hidden><div class="dl-bar"><div class="dl-bar-fill" id="dl-bar-fill"></div></div><div class="dl-ptext"><span id="dl-progress-text"></span><button type="button" id="dl-cancel">Cancel</button></div></div>
<div class="err" id="dl-msg" hidden></div>
</div>
</div>
<div id="tab-users" hidden>
<h2 class="sec">Add user</h2>
<div class="u-form"><input type="text" id="u-name" placeholder="Name" autocomplete="off" maxlength="40"><input type="password" id="u-pw" placeholder="Password" autocomplete="new-password"><select id="u-role"><option value="downloader">downloader</option><option value="moderator">moderator</option><option value="admin">admin</option></select><span class="u-exp u-lbl" id="u-expbox"><span>Expires</span><button type="button" class="sheet-btn u-seg on" data-exp="none" aria-pressed="true">No expiry</button><button type="button" class="sheet-btn u-seg" data-exp="date" aria-pressed="false">On date</button><input type="date" class="u-expin" aria-label="Expires" hidden></span><button type="button" class="primary" id="u-add">Add user</button></div>
<p class="err" id="u-err" hidden></p>
<h2 class="sec">Users</h2>
<div id="u-list"><p class="empty">Loading...</p></div>
<h2 class="sec">Recent downloads</h2>
<div id="u-dl"></div>
</div>
</div>
<div id="lb" class="lb" hidden><button class="lb-x" id="lb-x" aria-label="Close">&times;</button><button class="lb-p" id="lb-p" aria-label="Previous">&lsaquo;</button><button class="lb-n" id="lb-n" aria-label="Next">&rsaquo;</button><div class="lb-stage" id="lb-stage"><img class="lb-img" id="lb-img" alt="" draggable="false"></div></div>
<script>
(function(){
  var list=document.getElementById('list');
  var photoMap={};
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  var ROLE=document.documentElement.getAttribute('data-role')||'downloader';
  document.getElementById('who').textContent=(document.documentElement.getAttribute('data-name')||'')+' ('+ROLE+')';
  function load(){
    fetch('/__obs/pending',{credentials:'same-origin'}).then(function(r){return r.json();}).then(function(d){
      var places=d.places||[];
      if(!places.length){list.innerHTML='<p class="empty">No pending places.</p>';return;}
      list.innerHTML=places.map(function(p){
        photoMap[p.id]=(p.photos||[]).map(function(ph){return ph.url;});
        var photos=(p.photos||[]).map(function(ph,i){
          return '<div class="photo"><img src="'+esc(ph.url)+'" alt="" loading="lazy" data-photo="'+i+'">'+(ph.cap?'<div class="cap">'+esc(ph.cap)+'</div>':'')+'</div>';
        }).join('');
        var videos=(p.videos||[]).map(function(v){
          return '<div class="video"><video controls preload="metadata" playsinline src="'+esc(v.url)+'"></video>'+(v.hevc?'<div class="hevc">HEVC: may not play in Chrome/Firefox, re-encode to H.264</div>':'')+(v.cap?'<div class="cap">'+esc(v.cap)+'</div>':'')+'</div>';
        }).join('');
        var vexp=Number(p.vexp)||0;
        var missing=((p.videos||[]).length<vexp)?'<div class="err">Missing video</div>':'';
        return '<div class="place" data-id="'+esc(p.id)+'" data-photos="'+esc(String((p.photos||[]).length))+'">'+
          '<h2><span class="sw" style="background:#6a6864"></span>'+esc(p.name)+'</h2>'+
          '<p class="meta">'+esc(p.typ)+' &middot; '+esc(p.person)+' &middot; '+esc(p.at)+' &middot; '+Number(p.lat).toFixed(5)+', '+Number(p.lon).toFixed(5)+editedNote(p.edited)+'</p>'+
          '<div class="field"><div class="label">Observations</div><div class="body">'+esc(p.observations)+'</div></div>'+
          (p.interpretation?'<div class="field"><div class="label">Interpretation</div><div class="body interp">'+esc(p.interpretation)+'</div></div>':'')+
          (p.contact?'<div class="field"><div class="label">Contact</div><div class="body">'+esc(p.contact)+'</div></div>':'')+
          (photos?'<div class="photos">'+photos+'</div>':'')+
          (videos?'<div class="videos">'+videos+'</div>':'')+
          missing+
          '<div class="tr" hidden></div>'+
          '<div class="actions">'+(ROLE==='admin'?'<button data-act="edit">Edit</button>':'')+'<button data-act="translate">Translate</button><button class="approve" data-act="approve">Approve</button><button class="reject" data-act="reject">Reject</button></div>'+
          '<p class="err" hidden></p>'+
        '</div>';
      }).join('');
    }).catch(function(){list.innerHTML='<p class="err">Could not load pending places.</p>';});
  }
  function act(id,action,btn,errEl,extra){
    btn.disabled=true;errEl.hidden=true;if(action==='approve'){btn.textContent=extra?'Publishing...':'Translating and publishing, up to a minute...';}
    var payload={id:id};if(extra)payload.tr=extra;
    fetch('/__obs/'+action,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
      .then(function(r){return r.json().catch(function(){return {error:'Server error'};}).then(function(j){return {ok:r.ok,status:r.status,j:j};});})
      .then(function(res){
        if(res.ok&&res.j&&res.j.ok){load();loadPub();return;}
        errEl.hidden=false;errEl.textContent=((res.j&&res.j.error)||'Failed.')+' ('+res.status+')';btn.disabled=false;if(action==='approve')btn.textContent='Approve';
      }).catch(function(e){errEl.hidden=false;errEl.textContent='Failed: '+(e&&e.message||'network');btn.disabled=false;if(action==='approve')btn.textContent='Approve';});
  }
  var LG=['en','ru','kk'];
  function trField(label,f,idx,obj){
    var h='<div class="field"><div class="label">'+esc(label)+'</div>';
    LG.forEach(function(l){
      h+='<div class="tl"><span class="lg">'+l+'</span><textarea rows="'+(String((obj&&obj[l])||'').length>140?5:1)+'" data-f="'+f+'"'+(idx==null?'':' data-i="'+idx+'"')+' data-l="'+l+'">'+esc(obj&&obj[l])+'</textarea></div>';
    });
    return h+'</div>';
  }
  function showTr(place,tr){
    var box=place.querySelector('.tr');
    box.dataset.src=JSON.stringify(tr.src||{});
    var photoCount=Number(place.getAttribute('data-photos'))||0;
    var h=trField('Name','name_i18n',null,tr.name_i18n)+trField('Observations','obs_i18n',null,tr.obs_i18n);
    if(tr.interp_i18n)h+=trField('Interpretation','interp_i18n',null,tr.interp_i18n);
    (tr.cap_i18n||[]).forEach(function(c,i){
      if(!c)return;
      var label=i<photoCount?'Caption '+(i+1):'Video caption '+(i-photoCount+1);
      h+=trField(label,'cap_i18n',i,c);
    });
    box.innerHTML=h;box.hidden=false;
  }
  function readTr(place){
    var box=place.querySelector('.tr');if(!box||box.hidden)return null;
    var tr={src:{},name_i18n:{},obs_i18n:{},interp_i18n:{},cap_i18n:[]};
    try{tr.src=JSON.parse(box.dataset.src||'{}');}catch(e){}
    box.querySelectorAll('textarea').forEach(function(t){
      var f=t.getAttribute('data-f'),l=t.getAttribute('data-l'),i=t.getAttribute('data-i');
      if(i!=null){i=Number(i);tr.cap_i18n[i]=tr.cap_i18n[i]||{};tr.cap_i18n[i][l]=t.value;}else{tr[f][l]=t.value;}
    });
    return tr;
  }
  function doTranslate(id,btn,errEl,place){
    btn.disabled=true;errEl.hidden=true;var t0=Date.now();btn.textContent='Translating... 0s';var tk=setInterval(function(){btn.textContent='Translating... '+Math.round((Date.now()-t0)/1000)+'s';},1000);
    fetch('/__obs/translate',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:id})})
      .then(function(r){return r.json().catch(function(){return {error:'Server error'};}).then(function(j){return {ok:r.ok,status:r.status,j:j};});})
      .then(function(res){
        clearInterval(tk);btn.disabled=false;btn.textContent='Translate';
        if(res.ok&&res.j&&res.j.tr){showTr(place,res.j.tr);return;}
        errEl.hidden=false;errEl.textContent=((res.j&&res.j.error)||'Failed.')+' ('+res.status+')';
      }).catch(function(e){clearInterval(tk);btn.disabled=false;btn.textContent='Translate';errEl.hidden=false;errEl.textContent='Failed: '+(e&&e.message||'network');});
  }
  list.addEventListener('click',function(e){
    var b=e.target.closest('button[data-act]');if(!b)return;
    var place=b.closest('.place');var errEl=place.querySelector('.err');
    var a=b.getAttribute('data-act'),id=place.getAttribute('data-id');
    if(a==='edit'){openEdit(id,place);return;}
    if(a==='translate'){doTranslate(id,b,errEl,place);return;}
    act(id,a,b,errEl,a==='approve'?readTr(place):null);
  });
  list.addEventListener('click',function(e){
    var img=e.target.closest('img[data-photo]');if(!img)return;
    var place=img.closest('.place');if(!place)return;
    var urls=photoMap[place.getAttribute('data-id')]||[];
    if(urls.length)lbOpen(urls,Number(img.getAttribute('data-photo')));
  });
  var lb=document.getElementById('lb'),lbImg=document.getElementById('lb-img'),lbStage=document.getElementById('lb-stage');
  var lbUrls=[],lbIdx=0,lbScale=1,lbTx=0,lbTy=0;
  var lbPointers={},lbPinch=null,lbLastTap=0;
  function lbApply(){lbImg.style.transform='translate('+lbTx+'px,'+lbTy+'px) scale('+lbScale+')';}
  function lbReset(){lbScale=1;lbTx=0;lbTy=0;lbApply();}
  function lbToggle(){if(lbScale>1){lbReset();}else{lbScale=2.5;lbTx=0;lbTy=0;lbApply();}}
  function lbPts(){var a=[];for(var k in lbPointers){a.push(lbPointers[k]);}return a;}
  function lbRender(){
    var photo=lbUrls[lbIdx];if(!photo)return;
    document.getElementById('lb-p').hidden=lbUrls.length<2;
    document.getElementById('lb-n').hidden=lbUrls.length<2;
    lbReset();
    lbImg.classList.add('fading');
    setTimeout(function(){lbImg.src=photo;lbImg.onload=function(){lbImg.classList.remove('fading');};lbImg.onerror=function(){lbImg.classList.remove('fading');};},120);
  }
  function lbOpen(urls,i){lbUrls=urls;lbIdx=Math.max(0,Math.min(urls.length-1,i||0));lb.hidden=false;lbRender();}
  function lbClose(){lb.hidden=true;lbUrls=[];lbIdx=0;lbReset();}
  function lbStep(d){lbIdx=(lbIdx+d+lbUrls.length)%lbUrls.length;lbRender();}
  lb.addEventListener('click',function(e){
    if(e.target===lb){lbClose();return;}
    if(e.target.closest('#lb-x')){lbClose();return;}
    if(e.target.closest('#lb-p')){lbStep(-1);return;}
    if(e.target.closest('#lb-n')){lbStep(1);return;}
    if(e.target.closest('#lb-img')){return;}
    if(e.target===lbStage){lbClose();return;}
  });
  lbStage.addEventListener('pointerdown',function(e){
    if(e.button!=null&&e.button!==0)return;
    lbPointers[e.pointerId]={x:e.clientX,y:e.clientY};
    if(lbStage.setPointerCapture){lbStage.setPointerCapture(e.pointerId);}
    var n=Object.keys(lbPointers).length;
    if(n===1){var now=Date.now();if(now-lbLastTap<300){lbLastTap=0;lbToggle();}else{lbLastTap=now;}}
    if(n===2){var a=lbPts();lbPinch={d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),s:lbScale};}
  });
  lbStage.addEventListener('pointermove',function(e){
    if(!lbPointers[e.pointerId])return;
    var old=lbPointers[e.pointerId];
    var a=lbPts();
    if(a.length===2){
      lbPointers[e.pointerId]={x:e.clientX,y:e.clientY};
      a=lbPts();
      var d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);
      if(lbPinch){var ns=Math.min(6,Math.max(1,lbPinch.s*d/lbPinch.d));if(ns!==lbScale){lbScale=ns;lbApply();}}
    }else if(a.length===1&&lbScale>1){
      lbTx+=e.clientX-old.x;lbTy+=e.clientY-old.y;
      lbPointers[e.pointerId]={x:e.clientX,y:e.clientY};
      lbApply();
    }
  });
  function lbUp(e){delete lbPointers[e.pointerId];lbPinch=null;if(lbScale<1){lbScale=1;lbApply();}}
  lbStage.addEventListener('pointerup',lbUp);
  lbStage.addEventListener('pointercancel',lbUp);
  lbStage.addEventListener('wheel',function(e){e.preventDefault();var f=e.deltaY<0?1.1:1/1.1;var ns=Math.min(6,Math.max(1,lbScale*f));if(ns!==lbScale){lbScale=ns;lbApply();}},{passive:false});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!lb.hidden){lbClose();}});

  // ---- admin edit ---------------------------------------------------------
  function fi(label,k,val,type,extra){return '<label class="ef"><span class="label">'+label+'</span><input type="'+(type||'text')+'" data-k="'+k+'" value="'+esc(val)+'"'+(extra||'')+'></label>';}
  function fa(label,k,val,rows){return '<label class="ef"><span class="label">'+label+'</span><textarea rows="'+rows+'" data-k="'+k+'">'+esc(val)+'</textarea></label>';}
  function openEdit(id,host){
    var ex=host.querySelector('.edit-form');
    if(ex){ex.remove();return;}
    fetch('/__obs/get?id='+encodeURIComponent(id),{credentials:'same-origin'}).then(function(r){return r.json().catch(function(){return {};}).then(function(j){if(!r.ok||!j.ok)throw new Error((j&&j.error)||('Error '+r.status));return j;});}).then(function(j){
      var rec=j.rec,pend=j.kind==='pending',h='<div class="edit-form" data-id="'+esc(id)+'" data-kind="'+j.kind+'">';
      h+=fi('Name','name',rec.name,'text',' maxlength="120"');
      h+='<div class="ef-row"><label class="ef"><span class="label">Type</span><select data-k="typ">'+j.types.map(function(t){return '<option value="'+t+'"'+(t===rec.typ?' selected':'')+'>'+t+'</option>';}).join('')+'</select></label>'+fi('Submitted by','person',rec.person,'text',' maxlength="80"')+(pend?fi('Contact','contact',rec.contact,'text',' maxlength="200"'):'')+'</div>';
      h+='<div class="ef-row">'+fi('Latitude','lat',rec.lat,'text')+fi('Longitude','lon',rec.lon,'text')+'</div>';
      h+=fa('Observations','observations',rec.observations,5)+fa('Interpretation','interpretation',rec.interpretation,3);
      rec.photos.forEach(function(p,i){h+=fi('Photo '+(i+1)+' caption','pc',p.cap,'text',' data-i="'+i+'" maxlength="200"');});
      rec.videos.forEach(function(p,i){h+=fi('Video '+(i+1)+' caption','vc',p.cap,'text',' data-i="'+i+'" maxlength="200"');});
      if(!pend&&rec.tr){
        h+='<details><summary>Translations</summary>';
        j.langs.forEach(function(l){
          h+='<div class="tr"><div class="label">'+l+'</div>'+
            '<label class="ef"><span class="label">Name</span><input type="text" data-t="name_i18n" data-l="'+l+'" value="'+esc(rec.tr.name_i18n[l])+'"></label>'+
            '<label class="ef"><span class="label">Observations</span><textarea rows="4" data-t="obs_i18n" data-l="'+l+'">'+esc(rec.tr.obs_i18n[l])+'</textarea></label>'+
            '<label class="ef"><span class="label">Interpretation</span><textarea rows="3" data-t="interp_i18n" data-l="'+l+'">'+esc(rec.tr.interp_i18n[l])+'</textarea></label>';
          rec.photos.forEach(function(p,i){if(p.cap)h+='<label class="ef"><span class="label">Photo '+(i+1)+' caption</span><input type="text" data-t="pcap" data-i="'+i+'" data-l="'+l+'" value="'+esc(p.cap_i18n&&p.cap_i18n[l])+'"></label>';});
          rec.videos.forEach(function(p,i){if(p.cap)h+='<label class="ef"><span class="label">Video '+(i+1)+' caption</span><input type="text" data-t="vcap" data-i="'+i+'" data-l="'+l+'" value="'+esc(p.cap_i18n&&p.cap_i18n[l])+'"></label>';});
          h+='</div>';
        });
        h+='</details>';
      }
      if(!pend)h+=mediaBox(id);
      h+='<div class="actions"><button type="button" class="approve" data-ef="save">Save</button><button type="button" data-ef="cancel">Cancel</button></div><p class="err" data-ef-err hidden></p></div>';
      host.insertAdjacentHTML('beforeend',h);
      if(!pend){
        var form=host.querySelector('.edit-form[data-id="'+id.replace(/"/g,'')+'"]');
        var box=form&&form.querySelector('.em-box');
        if(form)form._mediaSrcs={photos:(rec.media&&rec.media.photos||[]).map(function(m){return m.src;}),videos:(rec.media&&rec.media.videos||[]).map(function(m){return m.src;})};
        if(box)renderMedia(box,rec.media);
      }
    }).catch(function(e){var er=host.querySelector('.err');if(er){er.hidden=false;er.textContent=e.message;}});
  }
  function saveEdit(form,btn){
    var err=form.querySelector('[data-ef-err]');err.hidden=true;
    function v(k){var el=form.querySelector('[data-k="'+k+'"]');return el?el.value:'';}
    function arr(k){var o=[];form.querySelectorAll('[data-k="'+k+'"]').forEach(function(el){o[Number(el.getAttribute('data-i'))]=el.value;});return o;}
    var body={id:form.getAttribute('data-id'),name:v('name'),typ:v('typ'),person:v('person'),contact:v('contact'),lat:v('lat'),lon:v('lon'),observations:v('observations'),interpretation:v('interpretation'),photoCaps:arr('pc'),videoCaps:arr('vc')};
    if(form.getAttribute('data-kind')==='published'){
      var tr={name_i18n:{},obs_i18n:{},interp_i18n:{},photo_cap_i18n:body.photoCaps.map(function(){return {};}),video_cap_i18n:body.videoCaps.map(function(){return {};})};
      form.querySelectorAll('[data-t]').forEach(function(el){
        var t=el.getAttribute('data-t'),l=el.getAttribute('data-l'),i=el.getAttribute('data-i');
        if(t==='pcap')tr.photo_cap_i18n[Number(i)][l]=el.value;else if(t==='vcap')tr.video_cap_i18n[Number(i)][l]=el.value;else tr[t][l]=el.value;
      });
      body.tr=tr;
    }
    btn.disabled=true;
    fetch('/__obs/edit',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
      .then(function(r){return r.json().catch(function(){return {error:'Server error'};}).then(function(j){return {ok:r.ok,status:r.status,j:j};});})
      .then(function(res){
        if(res.ok&&res.j&&res.j.ok){load();loadPub();return;}
        err.hidden=false;err.textContent=(res.j&&res.j.error)||('Failed ('+res.status+')');btn.disabled=false;
      }).catch(function(e){err.hidden=false;err.textContent='Failed: '+(e&&e.message||'network');btn.disabled=false;});
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest('button[data-ef]');if(!b)return;
    var form=b.closest('.edit-form');if(!form)return;
    if(b.getAttribute('data-ef')==='cancel')form.remove();else saveEdit(form,b);
  });
  function editedNote(x){return x&&x.at?' &middot; edited '+fmt(x.at)+(x.by?' by '+esc(x.by):''):'';}

  // ---- owner media on published places ------------------------------------
  function mediaBox(id){
    return '<div class="em-box" data-em="'+esc(id)+'"><div class="em-title">Photos and videos</div><div class="em-grid" data-em-grid><p class="em-empty">Loading...</p></div>'+
      '<div class="em-add"><label class="em-pick">Add photo / video<input type="file" data-em-file accept="image/*,video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm" multiple></label>'+
      '<input type="text" data-em-cap maxlength="200" placeholder="Caption (optional)" aria-label="Caption (optional)"></div>'+
      '<div class="em-bar" data-em-bar hidden><div class="em-bar-fill"></div></div><p class="em-status" data-em-status hidden></p><p class="err" data-em-err hidden></p></div>';
  }
  function emStatus(box,msg,pct){
    var st=box.querySelector('[data-em-status]'),bar=box.querySelector('[data-em-bar]');
    if(!msg){st.hidden=true;bar.hidden=true;return;}
    st.hidden=false;st.textContent=msg;
    if(pct==null){bar.hidden=true;}else{bar.hidden=false;bar.querySelector('.em-bar-fill').style.width=Math.max(0,Math.min(100,pct))+'%';}
  }
  function emErr(box,msg){var er=box.querySelector('[data-em-err]');if(!msg){er.hidden=true;return;}er.hidden=false;er.textContent=msg;}
  function renderMedia(box,media){
    var grid=box.querySelector('[data-em-grid]');
    var photos=(media&&media.photos)||[],videos=(media&&media.videos)||[];
    box._media={photos:photos,videos:videos};
    if(!photos.length&&!videos.length){grid.innerHTML='<p class="em-empty">No photos or videos.</p>';return;}
    var h='';
    photos.forEach(function(p,i){
      h+='<div class="em-card" data-src="'+esc(p.src)+'"><img src="'+esc(p.src)+'" alt="" loading="lazy"><div class="em-kind">Photo '+(i+1)+(p.cap?': '+esc(p.cap):'')+'</div>'+
        '<button type="button" class="em-del" data-em-del>Delete</button></div>';
    });
    videos.forEach(function(v,i){
      h+='<div class="em-card" data-src="'+esc(v.src)+'"><video muted playsinline preload="metadata" src="'+esc(v.src)+'#t=0.1"></video><div class="em-kind">Video '+(i+1)+(v.cap?': '+esc(v.cap):'')+'</div>'+
        '<button type="button" class="em-del" data-em-del>Delete</button></div>';
    });
    grid.innerHTML=h;
  }
  function loadMedia(box){
    var id=box.getAttribute('data-em');
    fetch('/__obs/get?id='+encodeURIComponent(id),{credentials:'same-origin',cache:'no-store'}).then(function(r){return r.json();}).then(function(j){
      if(!j||!j.ok)throw new Error((j&&j.error)||'Could not load media');
      renderMedia(box,j.media);
    }).catch(function(e){emErr(box,e.message);});
  }
  // Rebuild caption inputs so a later Save sends captions that match the new media list.
  function syncCaptionInputs(form,media){
    var photos=(media&&media.photos)||[],videos=(media&&media.videos)||[];
    var anchor=form.querySelector('.em-box');
    var old={pc:[],vc:[],tp:{},tv:{}};
    form.querySelectorAll('[data-k="pc"]').forEach(function(el){old.pc[Number(el.getAttribute('data-i'))]=el;});
    form.querySelectorAll('[data-k="vc"]').forEach(function(el){old.vc[Number(el.getAttribute('data-i'))]=el;});
    var prev=form._mediaSrcs||{photos:[],videos:[]};
    function keep(list,olds,srcs){
      return list.map(function(m){var k=srcs.indexOf(m.src);return k>=0&&olds[k]?olds[k].value:null;});
    }
    var pcVals=keep(photos,old.pc,prev.photos),vcVals=keep(videos,old.vc,prev.videos);
    var trKeep={};
    form.querySelectorAll('[data-t="pcap"],[data-t="vcap"]').forEach(function(el){
      var t=el.getAttribute('data-t'),i=Number(el.getAttribute('data-i')),l=el.getAttribute('data-l');
      var srcs=t==='pcap'?prev.photos:prev.videos;
      trKeep[t+'|'+srcs[i]+'|'+l]=el.value;
    });
    form.querySelectorAll('[data-k="pc"],[data-k="vc"]').forEach(function(el){var lab=el.closest('label');if(lab)lab.remove();});
    form.querySelectorAll('[data-t="pcap"],[data-t="vcap"]').forEach(function(el){var lab=el.closest('label');if(lab)lab.remove();});
    var html='';
    photos.forEach(function(p,i){var v=pcVals[i]!=null?pcVals[i]:(p.cap||'');html+=fi('Photo '+(i+1)+' caption','pc',v,'text',' data-i="'+i+'" maxlength="200"');});
    videos.forEach(function(p,i){var v=vcVals[i]!=null?vcVals[i]:(p.cap||'');html+=fi('Video '+(i+1)+' caption','vc',v,'text',' data-i="'+i+'" maxlength="200"');});
    anchor.insertAdjacentHTML('afterend',html);
    form.querySelectorAll('.tr').forEach(function(tr){
      var l=(tr.querySelector('.label')||{}).textContent||'';
      var add='';
      photos.forEach(function(p,i){if(p.cap){var v=trKeep['pcap|'+p.src+'|'+l];add+='<label class="ef"><span class="label">Photo '+(i+1)+' caption</span><input type="text" data-t="pcap" data-i="'+i+'" data-l="'+esc(l)+'" value="'+esc(v||'')+'"></label>';}});
      videos.forEach(function(p,i){if(p.cap){var v=trKeep['vcap|'+p.src+'|'+l];add+='<label class="ef"><span class="label">Video '+(i+1)+' caption</span><input type="text" data-t="vcap" data-i="'+i+'" data-l="'+esc(l)+'" value="'+esc(v||'')+'"></label>';}});
      if(add)tr.insertAdjacentHTML('beforeend',add);
    });
    form._mediaSrcs={photos:photos.map(function(p){return p.src;}),videos:videos.map(function(v){return v.src;})};
  }
  function afterMediaChange(box,media){
    renderMedia(box,media);
    var form=box.closest('.edit-form');
    if(form)syncCaptionInputs(form,media);
    // Update the row summary in place; reloading the list would close the open edit form.
    var row=box.closest('.pub-row');
    var meta=row&&row.querySelector('.pub-meta');
    if(meta){
      var np=((media&&media.photos)||[]).length,nv=((media&&media.videos)||[]).length;
      meta.textContent=meta.textContent.replace(/\d+ photos/,np+' photos').replace(/\d+ videos/,nv+' videos');
    }
    var thumb=row&&row.querySelector('.pub-thumb');
    var first=media&&media.photos&&media.photos[0]&&media.photos[0].src;
    if(thumb&&first)thumb.src=first;
  }
  function resizeForUpload(file){
    return new Promise(function(resolve,reject){
      var url=URL.createObjectURL(file);
      var img=new Image();
      img.onload=function(){
        URL.revokeObjectURL(url);
        var w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
        var max=2000;
        if(Math.max(w,h)>max){var s=max/Math.max(w,h);w=Math.round(w*s);h=Math.round(h*s);}
        var canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
        canvas.getContext('2d').drawImage(img,0,0,w,h);
        var mime='image/jpeg';
        try{if(canvas.toDataURL('image/webp').indexOf('data:image/webp')===0)mime='image/webp';}catch(e){}
        var q=0.82;
        var attempt=function(){
          canvas.toBlob(function(blob){
            if(!blob){reject(new Error('Could not read this photo.'));return;}
            if(blob.size<=4.8*1024*1024){resolve({blob:blob,w:canvas.width,h:canvas.height});return;}
            if(q>0.5){q-=0.1;attempt();return;}
            if(canvas.width<600){reject(new Error('This photo is too large.'));return;}
            var c2=document.createElement('canvas');c2.width=Math.round(canvas.width*0.8);c2.height=Math.round(canvas.height*0.8);
            c2.getContext('2d').drawImage(canvas,0,0,c2.width,c2.height);canvas=c2;q=0.82;attempt();
          },mime,q);
        };
        attempt();
      };
      img.onerror=function(){URL.revokeObjectURL(url);reject(new Error('Could not read this photo. Use JPEG, PNG or WebP.'));};
      img.src=url;
    });
  }
  function sendUpload(box,url,body,isForm,label){
    return new Promise(function(resolve,reject){
      var xhr=new XMLHttpRequest();
      xhr.open('POST',url);
      xhr.withCredentials=true;
      if(!isForm)xhr.setRequestHeader('Content-Type','application/octet-stream');
      xhr.upload.onprogress=function(ev){if(ev.lengthComputable)emStatus(box,label+' '+Math.round(ev.loaded/ev.total*100)+'%',ev.loaded/ev.total*100);};
      xhr.onload=function(){
        var j=null;try{j=JSON.parse(xhr.responseText);}catch(e){}
        if(xhr.status>=200&&xhr.status<300&&j&&j.ok)resolve(j);else reject(new Error((j&&j.error)||('Upload failed ('+xhr.status+')')));
      };
      xhr.onerror=function(){reject(new Error('Upload failed: network error'));};
      xhr.send(body);
    });
  }
  function isVideoFile(file){
    var type=String(file.type||'').toLowerCase(),name=String(file.name||'').toLowerCase();
    return type.indexOf('video/')===0||/\.(mp4|mov|webm)$/.test(name);
  }
  async function uploadFiles(box,files){
    var id=box.getAttribute('data-em');
    var capEl=box.querySelector('[data-em-cap]');
    var cap=capEl.value;
    var pick=box.querySelector('[data-em-file]');
    pick.disabled=true;emErr(box,'');
    var last=null,done=0;
    try{
      for(var i=0;i<files.length;i++){
        var file=files[i];
        var label='Uploading '+(i+1)+' of '+files.length;
        emStatus(box,label+' 0%',0);
        var q='?id='+encodeURIComponent(id)+(cap?'&cap='+encodeURIComponent(cap):'');
        if(isVideoFile(file)){
          if(file.size>80*1024*1024)throw new Error('Each video must be 80 MB or smaller.');
          last=await sendUpload(box,'/__obs/media-add'+q,file,false,label);
        }else{
          if(file.size>60*1024*1024)throw new Error('This photo is too large.');
          var out=await resizeForUpload(file);
          var fd=new FormData();
          fd.append('file',out.blob,'photo.'+(out.blob.type==='image/webp'?'webp':'jpg'));
          fd.append('w',String(out.w));fd.append('h',String(out.h));
          last=await sendUpload(box,'/__obs/media-add'+q,fd,true,label);
        }
        done++;
      }
      emStatus(box,done===1?'Uploaded.':'Uploaded '+done+' files.',null);
      capEl.value='';
    }catch(e){
      emStatus(box,done?('Uploaded '+done+', then stopped.'):'',null);
      emErr(box,e&&e.message||'Upload failed');
    }
    pick.disabled=false;pick.value='';
    if(last&&last.media)afterMediaChange(box,last.media);else loadMedia(box);
  }
  document.addEventListener('change',function(e){
    var inp=e.target.closest('input[data-em-file]');if(!inp)return;
    var box=inp.closest('.em-box');
    var files=Array.prototype.slice.call(inp.files||[]);
    if(files.length)uploadFiles(box,files);
  });
  document.addEventListener('click',function(e){
    var b=e.target.closest('button[data-em-del],button[data-em-keep]');if(!b)return;
    var card=b.closest('.em-card'),box=b.closest('.em-box');
    if(b.hasAttribute('data-em-keep')){
      b.remove();var d=card.querySelector('[data-em-del]');d.classList.remove('confirm');d.textContent='Delete';return;
    }
    if(!b.classList.contains('confirm')){
      box.querySelectorAll('.em-del.confirm').forEach(function(o){o.classList.remove('confirm');o.textContent='Delete';var k=o.parentNode.querySelector('[data-em-keep]');if(k)k.remove();});
      b.classList.add('confirm');b.textContent='Confirm delete';
      b.insertAdjacentHTML('afterend','<button type="button" class="em-keep" data-em-keep>Keep</button>');
      return;
    }
    b.disabled=true;emErr(box,'');
    fetch('/__obs/media-delete',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:box.getAttribute('data-em'),src:card.getAttribute('data-src')})})
      .then(function(r){return r.json().catch(function(){return {error:'Server error'};}).then(function(j){return {ok:r.ok,status:r.status,j:j};});})
      .then(function(res){
        if(res.ok&&res.j&&res.j.ok){emStatus(box,'Deleted.',null);afterMediaChange(box,res.j.media);return;}
        emErr(box,(res.j&&res.j.error)||('Delete failed ('+res.status+')'));b.disabled=false;
      }).catch(function(err){emErr(box,'Delete failed: '+(err&&err.message||'network'));b.disabled=false;});
  });

  // ---- tabs ---------------------------------------------------------------
  var tabs=document.querySelectorAll('.tab');
  function setTab(name){
    tabs.forEach(function(tb){tb.classList.toggle('on',tb.getAttribute('data-tab')===name);});
    document.getElementById('tab-obs').hidden=name!=='obs';
    document.getElementById('tab-dl').hidden=name!=='dl';
    document.getElementById('tab-users').hidden=name!=='users';
    if(name==='dl')loadDl();
    if(name==='users')loadUsers();
  }
  tabs.forEach(function(tb){tb.addEventListener('click',function(){setTab(tb.getAttribute('data-tab'));});});

  // ---- published list -----------------------------------------------------
  var pub=document.getElementById('pub');
  function pubTime(at){
    if(!at)return '';
    var d=new Date(at);
    if(isNaN(d.getTime()))return esc(at);
    return '<time datetime="'+esc(d.toISOString())+'">'+esc(fmtT(at))+'</time>';
  }
  function loadPub(){
    fetch('/__obs/published',{credentials:'same-origin'}).then(function(r){return r.json();}).then(function(d){
      var feats=Array.isArray(d)?d:(d&&d.features)||[];
      if(!feats.length){pub.innerHTML='<p class="empty">No published places.</p>';return;}
      pub.innerHTML=feats.map(function(p){
        var thumb=p.first?'<img class="pub-thumb" src="'+esc(p.first)+'" alt="">':'';
        return '<div class="pub-row" data-id="'+esc(p.id)+'">'+thumb+
          '<div class="pub-info"><div class="pub-name">'+esc(p.n)+'</div>'+
          '<div class="pub-meta">'+esc(p.typ)+' &middot; '+esc(p.by)+' &middot; '+pubTime(p.at)+' &middot; '+p.photos+' photos &middot; '+p.videos+' videos'+editedNote(p.edited)+'</div></div>'+
          (ROLE==='admin'?'<div class="actions"><button data-pub="edit">Edit</button><button data-pub="unpublish">Unpublish</button><button class="reject" data-pub="delete">Delete</button></div>':'')+
          '<p class="err" hidden></p></div>';
      }).join('');
    }).catch(function(){pub.innerHTML='<p class="err">Could not load published places.</p>';});
  }
  pub.addEventListener('click',function(e){
    var b=e.target.closest('button[data-pub]');if(!b)return;
    var row=b.closest('.pub-row');var id=row.getAttribute('data-id');var errEl=row.querySelector('.err');
    var a=b.getAttribute('data-pub');
    if(a==='edit'){openEdit(id,row);return;}
    var label=a==='unpublish'?'Unpublish':'Delete';
    if(!confirm(label+' this place?'))return;
    b.disabled=true;errEl.hidden=true;
    fetch('/__obs/'+a,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:id})})
      .then(function(r){return r.json().catch(function(){return {error:'Server error'};}).then(function(j){return {ok:r.ok,status:r.status,j:j};});})
      .then(function(res){
        if(res.ok&&res.j&&res.j.ok){loadPub();load();return;}
        errEl.hidden=false;errEl.textContent=((res.j&&res.j.error)||'Failed.')+' ('+res.status+')';b.disabled=false;
      }).catch(function(e){errEl.hidden=false;errEl.textContent='Failed: '+(e&&e.message||'network');b.disabled=false;});
  });

  // ---- downloads ----------------------------------------------------------
  // The list comes from /__obs/files (built from R2 and maps.json). One selection, one format choice.
  var dlLoaded=false,dlGroups=[],dlSel={},dlOpen={},dlBusy=null,dlChipsOpen=false;
  var ZIP_PART=500*1024*1024, WARN_BYTES=1024*1024*1024;
  function human(n){if(n==null||n==='')return '-';n=Number(n)||0;if(n<100)return '-';if(n<1024*1024)return Math.round(n/1024)+' KB';if(n<1024*1024*1024)return (n/1048576).toFixed(1)+' MB';return (n/1073741824).toFixed(2)+' GB';}
  function fmtVal(){return document.getElementById('dl-fmt').value;}
  function stemOf(f){return String(f).replace(/[.]gz$/i,'').replace(/[.][^.]+$/,'');}
  function outFormat(it){
    if(it.type==='raster')return fmtVal()==='pmtiles'?'PMTiles':'GeoTIFF';
    if(it.type==='vector')return 'GeoJSON';
    if(it.type==='tiff')return 'GeoTIFF';
    if(it.type==='doc')return 'PDF';
    var m=/[.]([a-z0-9]+)$/i.exec(it.file);return m?m[1].toUpperCase():'File';
  }
  function outName(it){
    if(it.type==='raster')return fmtVal()==='pmtiles'?it.file:stemOf(it.file)+'.tif';
    if(it.type==='vector')return stemOf(it.file)+'.geojson';
    return it.file;
  }
  function loadDl(){
    if(dlLoaded)return;dlLoaded=true;
    fetch('/__obs/files',{credentials:'same-origin'}).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
      .then(function(j){
        dlGroups=(j.groups||[]).map(function(g,gi){g.items.forEach(function(it){it.g=gi;});return g;});
        if(dlGroups.length)dlOpen[0]=true;
        renderDl();
      })
      .catch(function(){dlLoaded=false;document.getElementById('dl-list').innerHTML='<p class="err">Could not load the file list.</p>';});
  }
  function gAlias(t){var m=/1:([0-9][0-9,]*)/.exec(t);if(!m)return t;var n=m[1].replace(/,/g,''),k=Number(n)>=1000?(Number(n)/1000)+'k':n;return t+' 1:'+n+' '+n+' '+k+' 1:'+k;}
  function matches(g,it,q){if(!q)return true;var hay=(gAlias(g.title)+' '+it.name+' '+it.file+' '+outFormat(it)).toLowerCase();return q.split(/ +/).every(function(w){return hay.indexOf(w)>=0;});}
  function query(){return String(document.getElementById('dl-filter').value||'').trim().toLowerCase();}
  function shownItems(g,q){return g.items.filter(function(it){return matches(g,it,q);});}
  function selCount(list){var n=0;list.forEach(function(it){if(dlSel[it.url])n++;});return n;}
  function renderDl(){
    var box=document.getElementById('dl-list'),q=query();
    var shown=0,total=0,shownSel=0,html='';
    dlGroups.forEach(function(g,gi){
      total+=g.items.length;
      var list=shownItems(g,q);if(!list.length)return;
      shown+=list.length;var ns=selCount(list);shownSel+=ns;
      var bytes=0;list.forEach(function(it){bytes+=Number(it.bytes)||0;});
      var open=q?true:!!dlOpen[gi];
      var rows=open?list.map(function(it){
        var on=!!dlSel[it.url];
        return '<tr class="dl-row'+(on?' on':'')+'" data-u="'+esc(it.url)+'"><td class="dl-c"><input type="checkbox" class="dl-chk"'+(on?' checked':'')+' aria-label="Select '+esc(it.name)+'"></td><td><button type="button" class="dl-one" title="Download">'+esc(it.name)+'</button></td><td class="dl-f">'+esc(outName(it))+'</td><td>'+outFormat(it)+'</td><td class="dl-s">'+human(it.bytes)+'</td></tr>';
      }).join(''):'';
      html+='<section class="dl-grp" data-g="'+gi+'"><div class="dl-gh"><input type="checkbox" class="dl-gall" data-g="'+gi+'" data-state="'+(ns===0?'none':ns===list.length?'all':'some')+'"'+(ns===list.length?' checked':'')+' aria-label="Select all in '+esc(g.title)+'">'+
        '<button type="button" class="dl-gt" data-g="'+gi+'" aria-expanded="'+(open?'true':'false')+'">'+esc(g.title)+'</button><span class="dl-n">'+list.length+(list.length===1?' file':' files')+(bytes?' &middot; '+human(bytes):'')+(ns?' &middot; '+ns+' selected':'')+'</span></div>'+
        (open?'<div class="u-wrap"><table class="u-table"><thead><tr><th></th><th>Name</th><th>File</th><th>Format</th><th class="dl-s">Size</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'')+'</section>';
    });
    box.innerHTML=html||'<p class="empty">No files.</p>';
    box.querySelectorAll('.dl-gall').forEach(function(c){c.indeterminate=c.getAttribute('data-state')==='some';});
    document.getElementById('dl-count').textContent=(q?shown+' of '+total:total)+' files';
    var all=document.getElementById('dl-all');
    all.checked=shown>0&&shownSel===shown;all.indeterminate=shownSel>0&&shownSel<shown;
    renderTray();
  }
  function selList(){var out=[];dlGroups.forEach(function(g){g.items.forEach(function(it){if(dlSel[it.url])out.push(it);});});return out;}
  function renderTray(){
    var sel=selList(),bytes=0;sel.forEach(function(it){bytes+=Number(it.bytes)||0;});
    document.getElementById('dl-sum').textContent=sel.length?(sel.length+(sel.length===1?' file':' files')+(bytes?', '+human(bytes):'')):'Nothing selected';
    var show=document.getElementById('dl-show'),chips=document.getElementById('dl-chips');
    show.hidden=!sel.length;show.textContent=dlChipsOpen?'Hide':'Show';
    chips.hidden=!sel.length||!dlChipsOpen;
    chips.innerHTML=dlChipsOpen?sel.map(function(it){return '<span class="dl-chip">'+esc(it.name)+'<button type="button" data-rm="'+esc(it.url)+'" aria-label="Remove '+esc(it.name)+'">&times;</button></span>';}).join(''):'';
    var hasRaster=sel.some(function(it){return it.type==='raster';});
    document.getElementById('dl-fmt').closest('label').hidden=sel.length>0&&!hasRaster;
    document.getElementById('dl-go').disabled=!sel.length||!!dlBusy;
    document.getElementById('dl-clear').disabled=!sel.length||!!dlBusy;
  }
  function findItem(url){for(var i=0;i<dlGroups.length;i++){for(var j=0;j<dlGroups[i].items.length;j++){if(dlGroups[i].items[j].url===url)return dlGroups[i].items[j];}}return null;}
  function setSel(list,on){list.forEach(function(it){if(on)dlSel[it.url]=it;else delete dlSel[it.url];});renderDl();}
  document.getElementById('dl-filter').addEventListener('input',renderDl);
  document.getElementById('dl-fmt').addEventListener('change',renderDl);
  document.getElementById('dl-all').addEventListener('change',function(e){
    var q=query(),list=[];dlGroups.forEach(function(g){list=list.concat(shownItems(g,q));});
    setSel(list,e.target.checked);
  });
  var dlBox=document.getElementById('dl-list');
  dlBox.addEventListener('click',function(e){
    var t=e.target.closest('.dl-gt');
    if(t){var gi=t.getAttribute('data-g');if(query())return;dlOpen[gi]=!dlOpen[gi];renderDl();return;}
    if(e.target.closest('.dl-gall'))return;
    var row=e.target.closest('.dl-row');if(!row)return;
    var it=findItem(row.getAttribute('data-u'));if(!it)return;
    if(e.target.closest('.dl-one')){runDownload([it]);return;}
    var chk=row.querySelector('.dl-chk');
    var on=e.target===chk?chk.checked:!dlSel[it.url];
    setSel([it],on);
  });
  dlBox.addEventListener('change',function(e){
    var c=e.target.closest('.dl-gall');if(!c)return;
    var g=dlGroups[Number(c.getAttribute('data-g'))];
    setSel(shownItems(g,query()),c.getAttribute('data-state')!=='all');
  });
  document.getElementById('dl-show').addEventListener('click',function(){dlChipsOpen=!dlChipsOpen;renderTray();});
  document.getElementById('dl-chips').addEventListener('click',function(e){
    var b=e.target.closest('button[data-rm]');if(!b)return;
    delete dlSel[b.getAttribute('data-rm')];renderDl();
  });
  document.getElementById('dl-clear').addEventListener('click',function(){dlSel={};renderDl();});
  function setProgress(text,frac){
    var p=document.getElementById('dl-progress'),f=document.getElementById('dl-bar-fill'),t=document.getElementById('dl-progress-text');
    if(text==null){p.hidden=true;f.style.width='0';t.textContent='';return;}
    p.hidden=false;f.style.width=Math.max(0,Math.min(100,Math.round((frac||0)*100)))+'%';t.textContent=text;
  }
  function showMsg(text){var m=document.getElementById('dl-msg');m.hidden=!text;m.textContent=text||'';}
  function saveBlob(blob,name){
    var a=document.createElement('a');var url=URL.createObjectURL(blob);
    a.href=url;a.download=name;document.body.appendChild(a);a.click();document.body.removeChild(a);
    setTimeout(function(){URL.revokeObjectURL(url);},60000);
  }
  function logDl(item,kind,items){try{fetch('/__obs/dl-log',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({item:item,kind:kind,items:items})}).catch(function(){});}catch(e){}}
  function fetchBlob(url,onp,signal){
    return fetch(url,{credentials:'same-origin',signal:signal}).then(function(r){
      if(!r.ok)throw new Error('HTTP '+r.status);
      var len=Number(r.headers.get('content-length'))||0;
      if(!r.body||!len)return r.blob();
      var rd=r.body.getReader(),parts=[],got=0;
      function pump(){return rd.read().then(function(x){if(x.done)return new Blob(parts);parts.push(x.value);got+=x.value.length;onp(got/len);return pump();});}
      return pump();
    });
  }
  function gunzipBlob(blob){
    return blob.slice(0,2).arrayBuffer().then(function(b){
      var u=new Uint8Array(b);
      if(u.length===2&&u[0]===0x1f&&u[1]===0x8b&&typeof DecompressionStream!=='undefined')return new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).blob();
      return blob;
    });
  }
  function toTiff(blob,it,half,signal,onp){
    var pm=new pmtiles.PMTiles(new pmtiles.FileSource(new File([blob],it.file)));
    return pm.getHeader().then(function(h){
      return window.KZGeoTIFF.pmtilesToGeoTIFF(pm,{zoom:half?h.maxZoom-1:h.maxZoom,signal:signal,onProgress:onp});
    }).then(function(r){return r.blob;});
  }
  // Produce one output file. stage(text,frac) reports progress within the file.
  function produce(it,fmt,signal,stage){
    return fetchBlob(it.url,function(f){stage('downloading',it.type==='raster'&&fmt!=='pmtiles'?f*0.3:f);},signal).then(function(blob){
      if(it.type==='raster'&&fmt!=='pmtiles')return toTiff(blob,it,fmt==='tif-half',signal,function(f){stage('converting',0.3+0.7*f);});
      if(it.type==='vector')return gunzipBlob(blob);
      return blob;
    });
  }
  function zipName(stamp,part,parts){return 'kzgeology-'+stamp+(parts?'-part'+part:'')+'.zip';}
  function stampNow(){var d=new Date(),p=function(x){return (x<10?'0':'')+x;};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'-'+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds());}
  function runDownload(only){
    if(dlBusy)return;
    var sel=Array.isArray(only)?only:selList();if(!sel.length){showMsg('Nothing selected.');return;}
    var fmt=fmtVal(),bytes=0;sel.forEach(function(it){bytes+=Number(it.bytes)||0;});
    var tifCount=sel.filter(function(it){return it.type==='raster'&&fmt!=='pmtiles';}).length;
    if(bytes>WARN_BYTES||(sel.length>1&&tifCount>50)){
      if(!confirm(sel.length+' files, '+human(bytes)+(tifCount?'. GeoTIFF files are larger than that and take time to build':'')+'. Continue?'))return;
    }
    showMsg('');
    var ctl=new AbortController();dlBusy=ctl;renderTray();
    var n=sel.length,i=0,failed=[],done=[],zip=null,part=0,parts=bytes>ZIP_PART*0.8||tifCount>12,stamp=stampNow(),retry=0;
    function step(text,frac){setProgress(text,(i+frac)/n);}
    function flush(last){
      if(!zip||!zip.count)return;
      part++;saveBlob(zip.finish(),zipName(stamp,part,parts||!last));zip=null;
    }
    function finish(cancelled){
      if(!cancelled){if(n===1){}else flush(true);}
      dlBusy=null;setProgress(null);renderTray();
      if(done.length&&!cancelled){var exts={};done.forEach(function(d){var m=/[.]([a-z0-9]+)$/i.exec(d);exts[m?m[1].toLowerCase():'']=1;});var ek=Object.keys(exts),kind=ek.length===1&&/^(tif|pmtiles|geojson|json)$/.test(ek[0])?ek[0]:'other';logDl(done.length===1?done[0]:done.length+' files: '+done.slice(0,3).join(', ')+(done.length>3?', ...':''),kind,done);}
      if(cancelled)showMsg('Cancelled.');
      else if(failed.length)showMsg('Failed: '+failed.join(', '));
    }
    function next(){
      if(ctl.signal.aborted){finish(true);return;}
      if(i>=n){finish(false);return;}
      var it=sel[i],name=outName(it);
      step(n>1?('File '+(i+1)+' of '+n+': '+name):name,0);
      produce(it,fmt,ctl.signal,function(what,f){step((n>1?'File '+(i+1)+' of '+n+': ':'')+name+', '+what+' '+Math.round(f*100)+'%',f);})
        .then(function(blob){
          if(n===1){saveBlob(blob,name);done.push(name);return;}
          if(zip&&zip.size()+blob.size>ZIP_PART){parts=true;flush(false);}
          if(!zip)zip=new window.KZZip.ZipWriter();
          step('File '+(i+1)+' of '+n+': '+name+', adding to zip',1);
          return zip.add(name,blob,ctl.signal).then(function(){done.push(name);});
        })
        .catch(function(e){if(e&&e.name==='AbortError')return;if(!retry){retry=1;return 'retry';}failed.push(name+' ('+(e&&e.message||'error')+')');})
        .then(function(r){if(r==='retry'){next();return;}retry=0;i++;next();});
    }
    next();
  }
  document.getElementById('dl-go').addEventListener('click',function(){runDownload();});
  document.getElementById('dl-cancel').addEventListener('click',function(){if(dlBusy)dlBusy.abort();});

  // ---- users (admin) ------------------------------------------------------
  var ME=null;
  var EYE_ON='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var EYE_OFF='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
  function api(path,body){
    return fetch(path,{method:body?'POST':'GET',credentials:'same-origin',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined})
      .then(function(r){return r.json().catch(function(){return {ok:false,error:'Server error'};}).then(function(j){if(!r.ok||!j||!j.ok)throw new Error((j&&j.error)||('Error '+r.status));return j;});});
  }
  function p2(n){return (n<10?'0':'')+n;}
  var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function fmtD(d){return d.getDate()+' '+MON[d.getMonth()]+' '+d.getFullYear();}
  function fmt(iso){if(!iso)return '-';var d=new Date(iso);if(isNaN(d.getTime()))return '-';return fmtD(d);}
  // Expiry is optional: plain text unless the admin presses Set, so no browser (Safari shows today in an empty date box) can supply a date.
  var addExp=null;
  function expCell(v){return v?'<span class="u-expv">'+esc(fmtExp(v))+'</span><button type="button" class="sheet-btn" data-exp="clear">Clear</button>':'<span class="u-expv">Never</span><button type="button" class="sheet-btn" data-exp="set">Set</button>';}
  function expEditor(){return '<input type="date" class="u-expin" aria-label="Expires"><button type="button" class="sheet-btn" data-exp="cancel">Cancel</button>';}
  function validExp(v){return /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(v||'');}
  function addChoice(date){
    var box=document.getElementById('u-expbox'),inp=box.querySelector('.u-expin');
    box.querySelector('[data-exp=none]').classList.toggle('on',!date);box.querySelector('[data-exp=none]').setAttribute('aria-pressed',String(!date));
    box.querySelector('[data-exp=date]').classList.toggle('on',!!date);box.querySelector('[data-exp=date]').setAttribute('aria-pressed',String(date));
    inp.hidden=!date;if(!date){inp.value='';addExp=null;}
  }
  function expClick(e){
    var b=e.target.closest('button[data-exp]');if(!b)return false;
    var box=b.closest('.u-exp'),a=b.getAttribute('data-exp'),row=b.closest('.u-row'),isAdd=!row;
    if(isAdd&&(a==='none'||a==='date')){if(a==='none')addChoice(false);else{addChoice(true);box.querySelector('.u-expin').focus();}return true;}
    if(a==='set'){box.innerHTML=expEditor();box.querySelector('.u-expin').focus();}
    else if(a==='cancel'){if(isAdd){addExp=null;box.innerHTML='<span>Expires</span>'+expCell(null);}else loadUsers();}
    else if(a==='clear'){if(isAdd){addExp=null;box.innerHTML='<span>Expires</span>'+expCell(null);}else uAct('/__admin/users/update',{id:row.getAttribute('data-id'),expires:null});}
    return true;
  }
  function expChange(e){
    var i=e.target;if(!i.classList||!i.classList.contains('u-expin'))return;
    var v=i.value;if(!validExp(v))return;
    var box=i.closest('.u-exp'),row=i.closest('.u-row');
    if(!row){addExp=v;return;}
    uAct('/__admin/users/update',{id:row.getAttribute('data-id'),expires:v});
  }
  function fmtExp(v){if(!v)return '';var m=/^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(v);return m?(Number(m[3])+' '+MON[Number(m[2])-1]+' '+m[1]):'';}
  function fmtT(iso){if(!iso)return '-';var d=new Date(iso);if(isNaN(d.getTime()))return '-';return fmtD(d)+', '+p2(d.getHours())+':'+p2(d.getMinutes());}
  function uErr(m){var e=document.getElementById('u-err');e.hidden=!m;e.textContent=m||'';}
  function loadUsers(){
    api('/__admin/users').then(function(j){ME=j.me;renderUsers(j);}).catch(function(e){document.getElementById('u-list').innerHTML='<p class="err">'+esc(e.message)+'</p>';});
  }
  function renderUsers(j){
    var box=document.getElementById('u-list');
    if(!j.users.length){box.innerHTML='<p class="empty">No users.</p>';}
    else box.innerHTML='<div class="u-wrap"><table class="u-table"><thead><tr><th>Name</th><th>Role</th><th>Password</th><th>Last login</th><th>Expires</th><th>Status</th><th>Actions</th></tr></thead><tbody>'+j.users.map(function(u){
      var opts=['admin','moderator','downloader'].map(function(r){return '<option value="'+r+'"'+(r===u.role?' selected':'')+'>'+r+'</option>';}).join('');
      var pw=u.hasPw?'<span class="u-pw" data-pw>\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022</span><button type="button" class="u-eye" data-u="eye" aria-label="Show password" title="Show password">'+EYE_ON+'</button>':'<span class="u-na">reset to view</span>';
      return '<tr class="u-row" data-id="'+esc(u.id)+'"><td><strong>'+esc(u.name)+'</strong></td>'+
        '<td><select class="u-role">'+opts+'</select></td>'+
        '<td>'+pw+'</td>'+
        '<td>'+fmt(u.lastLogin)+'</td>'+
        '<td><span class="u-exp">'+expCell(u.expires)+'</span></td>'+
        '<td>'+esc(u.status)+'</td>'+
        '<td><div class="u-act"><button class="sheet-btn" data-u="pw">Reset password</button><button class="sheet-btn" data-u="dis" data-dis="'+(u.disabled?'0':'1')+'">'+(u.disabled?'Enable':'Disable')+'</button><button class="sheet-btn reject" data-u="del">Delete</button></div></td></tr>';
    }).join('')+'</tbody></table></div>';
    var dl=document.getElementById('u-dl');
    dl.innerHTML=(j.downloads&&j.downloads.length)?j.downloads.map(function(d){return '<div class="pub-row"><div class="pub-info"><div class="pub-name">'+esc(d.item)+'</div><div class="pub-meta">'+esc(d.user)+' &middot; '+fmtT(d.t)+'</div>'+(d.items&&d.items.length>1?'<details class="dl-items"><summary>'+d.items.length+' files</summary><div class="dl-f">'+d.items.map(esc).join('<br>')+'</div></details>':'')+'</div></div>';}).join(''):'<p class="empty">No downloads yet.</p>';
  }
  function uAct(path,body){uErr('');return api(path,body).then(function(){loadUsers();return true;}).catch(function(e){uErr(e.message);loadUsers();return false;});}
  document.getElementById('u-add').addEventListener('click',function(){
    var name=document.getElementById('u-name'),pw=document.getElementById('u-pw'),exp=document.getElementById('u-exp'),role=document.getElementById('u-role');
    var body={name:name.value,password:pw.value,role:role.value,expires:(!document.querySelector('#u-expbox .u-expin').hidden&&validExp(addExp))?addExp:null};
    uAct('/__admin/users/create',body).then(function(ok){if(ok){name.value='';pw.value='';addChoice(false);}});
  });
  var ul=document.getElementById('u-list');
  ul.addEventListener('change',function(e){
    var row=e.target.closest('.u-row');if(!row)return;var id=row.getAttribute('data-id');
    if(e.target.classList.contains('u-role'))uAct('/__admin/users/update',{id:id,role:e.target.value});
  });
  document.getElementById('u-expbox').addEventListener('click',expClick);
  document.getElementById('u-expbox').addEventListener('change',expChange);
  ul.addEventListener('change',expChange);
  ul.addEventListener('click',function(e){
    if(expClick(e))return;
    var b=e.target.closest('button[data-u]');if(!b)return;
    var row=b.closest('.u-row');var id=row.getAttribute('data-id');var a=b.getAttribute('data-u');
    if(a==='eye'){togglePw(b,row);return;}
    if(a==='pw'){var p=prompt('New password (min 8 characters)');if(p===null)return;uAct('/__admin/users/update',{id:id,password:p});}
    else if(a==='dis'){uAct('/__admin/users/update',{id:id,disabled:b.getAttribute('data-dis')==='1'});}
    else if(a==='del'){if(confirm('Delete this user?'))uAct('/__admin/users/delete',{id:id});}
  });

  function togglePw(b,row){
    var span=row.querySelector('[data-pw]');if(!span)return;
    if(span.getAttribute('data-shown')==='1'){span.textContent='\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022';span.removeAttribute('data-shown');b.innerHTML=EYE_ON;b.setAttribute('aria-label','Show password');b.title='Show password';return;}
    b.disabled=true;
    api('/__admin/users/reveal',{id:row.getAttribute('data-id')}).then(function(j){span.textContent=String(j.password||'');span.setAttribute('data-shown','1');b.innerHTML=EYE_OFF;b.setAttribute('aria-label','Hide password');b.title='Hide password';}).catch(function(e){uErr(e.message);}).then(function(){b.disabled=false;});
  }

  if(ROLE==='admin')document.getElementById('tabbtn-users').hidden=false;
  if(ROLE==='downloader'){
    document.querySelector('.tab[data-tab="obs"]').hidden=true;
    document.getElementById('tab-obs').hidden=true;
    document.querySelector('.tabs').hidden=true;
    document.querySelector('h1').textContent='Downloads';
    document.title='Downloads';
    setTab('dl');
  }else{
    load();
    loadPub();
  }
})();
</script></body></html>`;

export function adminPage(session) {
  const role = ["admin", "moderator", "downloader"].includes(session && session.role) ? session.role : "downloader";
  const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const html = ADMIN_HTML.replace('<html lang="en">', '<html lang="en" data-role="' + role + '" data-name="' + esc(session.name) + '">');
  return new Response(html, {
    status: 200,
    headers: { ...SECURITY, ...NOINDEX, "Cache-Control": "private, no-store", "Content-Type": "text/html; charset=utf-8" },
  });
}

const MOD_ROLES = ["admin", "moderator"];

// Server-side role gate. Returns a Response to send, or null when allowed.
function gate(opts, roles) {
  const { session, headersOut, jsonRes } = opts;
  if (!session) return jsonRes(401, { ok: false, error: "Unauthorized" }, headersOut);
  if (roles && !roles.includes(session.role)) return jsonRes(403, { ok: false, error: "Forbidden" }, headersOut);
  return null;
}

async function dlLog(request, env, opts) {
  const { session, headersOut, jsonRes } = opts;
  if (!(await opts.rateLimit(request, env, "dllog", 120, 60))) return jsonRes(429, { ok: false, error: "Too many requests" }, headersOut);
  let body = {};
  try {
    body = await request.json();
  } catch (e) {}
  const item = String((body && body.item) || "").trim().slice(0, 120);
  if (!item) return jsonRes(400, { ok: false, error: "Bad request" }, headersOut);
  const items = Array.isArray(body && body.items) ? body.items.slice(0, 1000).map((x) => String(x || "").slice(0, 120)).filter(Boolean) : null;
  await logDownload(env, session, item, String((body && body.kind) || ""), items);
  return jsonRes(200, { ok: true }, headersOut);
}

export async function handleObs(request, env, ctx, opts) {
  const { isAtlas, session, headersOut, path } = opts;
  const method = request.method;
  const atlasOnly = () => (isAtlas ? null : opts.deny(404, "Not found"));

  if (path === "/__obs/upload") {
    if (method !== "POST") return opts.deny(404, "Not found");
    return upload(request, env, opts);
  }

  if (path === "/__obs/upload-video") {
    if (method !== "POST") return opts.deny(404, "Not found");
    return uploadVideo(request, env, opts);
  }

  if (path === "/__admin/users" || path.startsWith("/__admin/users/")) {
    const na = atlasOnly();
    if (na) return na;
    return handleUsersApi(request, env, opts, session);
  }

  if (path === "/__obs/dl-log") {
    const na = atlasOnly();
    if (na) return na;
    const g = gate(opts, null);
    if (g) return g;
    if (method !== "POST") return opts.deny(405, "Method not allowed");
    return dlLog(request, env, opts);
  }

  // path: [allowed methods, roles, handler]
  const routes = {
    "/__obs/published": [["GET"], MOD_ROLES, async () => opts.jsonRes(200, { ok: true, features: await listPublished(env) }, headersOut)],
    "/__obs/pending": [["GET"], MOD_ROLES, async () => opts.jsonRes(200, { ok: true, places: await listPending(env) }, headersOut)],
    "/__obs/pending-photo": [["GET"], MOD_ROLES, () => pendingPhoto(request, env, opts)],
    "/__obs/pending-video": [["GET", "HEAD"], MOD_ROLES, () => pendingVideo(request, env, opts)],
    "/__obs/approve": [["POST"], MOD_ROLES, () => approve(request, env, opts)],
    "/__obs/translate": [["POST"], MOD_ROLES, () => translateEndpoint(request, env, opts)],
    "/__obs/reject": [["POST"], MOD_ROLES, () => reject(request, env, opts)],
    "/__obs/files": [["GET"], ["admin", "moderator", "downloader"], async () => {
      const r = opts.jsonRes(200, { ok: true, ...(await buildDownloads(env, { publicDocs: opts.publicDocs })) }, headersOut);
      r.headers.set("Cache-Control", "private, max-age=60");
      return r;
    }],
    "/__obs/get": [["GET"], ["admin"], () => getObs(request, env, opts)],
    "/__obs/edit": [["POST"], ["admin"], () => editObs(request, env, opts)],
    "/__obs/unpublish": [["POST"], ["admin"], () => unpublish(request, env, opts)],
    "/__obs/delete": [["POST"], ["admin"], () => deleteObs(request, env, opts)],
    "/__obs/media-add": [["POST"], ["admin"], () => addMedia(request, env, opts)],
    "/__obs/media-delete": [["POST"], ["admin"], () => deleteMedia(request, env, opts)],
  };
  const route = Object.prototype.hasOwnProperty.call(routes, path) ? routes[path] : null;
  if (route) {
    const na = atlasOnly();
    if (na) return na;
    const g = gate(opts, route[1]);
    if (g) return g;
    if (!route[0].includes(method)) return opts.deny(405, "Method not allowed");
    return route[2]();
  }

  return opts.deny(404, "Not found");
}
