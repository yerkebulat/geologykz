/* Public field-photo observations plus the private atlas approve/reject page.
   Pending records live under observations/pending/ and are never reachable by
   the public /data/ route. Approved photos and the public catalog live under
   public/data/observations/. */

import { sendNotifyEmail } from "./email.js";
import { translateObservation, LANGS } from "./translate.js";
import { handleUsersApi, logDownload } from "./users.js";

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
    "Review and approve: https://atlas.kzgeology.com/__obs/admin",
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

const ADMIN_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive">
<title>Atlas admin</title>
<link rel="icon" type="image/png" sizes="48x48" href="/icon-48.png">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<script src="/vendor/pmtiles.js?v=1"></script>
<script src="/geotiff.js?v=1"></script>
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
button{font:inherit;font-size:13px;padding:7px 14px;border-radius:9px;border:1px solid #e7e5e4;background:#fff;cursor:pointer}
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
.tab.on{border-color:#1c1917;background:#1c1917;color:#fff}
.sec{font-size:14px;margin:22px 0 10px;color:#1c1917}
.pub-row{background:#fff;border:1px solid #e7e5e4;border-radius:12px;padding:12px 14px;margin:0 0 10px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.pub-info{flex:1;min-width:180px}
.pub-name{font-size:14px;font-weight:600}.pub-meta{color:#78716c;font-size:12px;margin:2px 0 0}
.pub-thumb{width:56px;height:56px;object-fit:cover;border-radius:8px;border:1px solid #e7e5e4;background:#f5f5f4}
.who{font-size:12px;color:#78716c;margin:-10px 0 14px}.who a{color:#78716c;margin-left:8px}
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
.dl-sec{margin:0 0 24px}
.dl-tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:0 0 12px}
.dl-tools input[type=text]{flex:1;min-width:160px;padding:8px 10px;border:1px solid #e7e5e4;border-radius:9px;font:inherit}
.dl-res{margin:0 0 16px;display:flex;align-items:center;gap:8px;font-size:13px}
.dl-res select{padding:7px 10px;border:1px solid #e7e5e4;border-radius:9px;font:inherit;background:#fff}
.sheet-row{display:flex;align-items:center;gap:10px;padding:7px 10px;border:1px solid #e7e5e4;border-radius:9px;margin:0 0 6px;background:#fff}
.sheet-row input{accent-color:#1c1917}
.sheet-code{font-family:JetBrains Mono,monospace;font-size:13px;flex:1}
.sheet-btn{font:inherit;font-size:12px;padding:4px 10px;border-radius:7px;border:1px solid #e7e5e4;background:#fff;cursor:pointer}
.primary{border-color:#1c1917;background:#1c1917;color:#fff}
.layer-row{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid #e7e5e4;border-radius:9px;margin:0 0 6px;background:#fff;flex-wrap:wrap}
.layer-name{flex:1;min-width:180px;font-size:13px}
.layer-btns{display:flex;gap:6px}
.dl-progress{font-size:13px;margin:0 0 10px}
.dl-bar{height:6px;background:#e7e5e4;border-radius:3px;overflow:hidden;margin:0 0 4px}
.dl-bar-fill{height:100%;width:0;background:#1c1917;transition:width .2s}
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
<div class="dl-res"><label>Resolution <select id="dl-res"><option value="full">Full (max zoom)</option><option value="half">Half (max zoom - 1)</option></select></label></div>
<section class="dl-sec"><h2 class="sec">1:200,000 sheets</h2>
<div class="dl-tools"><input type="text" id="dl-filter" placeholder="Filter by sheet code" autocomplete="off" spellcheck="false"><button type="button" data-dl="selall">Select all</button><button type="button" data-dl="clear">Clear</button><button type="button" class="primary" data-dl="tif">Download selected as .tif</button></div>
<div class="dl-progress" id="dl-progress" hidden><div class="dl-bar"><div class="dl-bar-fill" id="dl-bar-fill"></div></div><span id="dl-progress-text"></span></div>
<div class="err" id="dl-msg" hidden></div>
<div id="dl-sheets"><p class="empty">Loading...</p></div>
</section>
<section class="dl-sec"><h2 class="sec">Map layers</h2><div id="dl-layers"><p class="empty">Loading...</p></div></section>
</div>
<div id="tab-users" hidden>
<h2 class="sec">Add user</h2>
<div class="u-form"><input type="text" id="u-name" placeholder="Name" autocomplete="off" maxlength="40"><input type="password" id="u-pw" placeholder="Password" autocomplete="new-password"><select id="u-role"><option value="downloader">downloader</option><option value="moderator">moderator</option><option value="admin">admin</option></select><label class="u-lbl">Expires (optional)<input type="date" id="u-exp"></label><button type="button" class="primary" id="u-add">Add user</button></div>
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
          '<p class="meta">'+esc(p.typ)+' &middot; '+esc(p.person)+' &middot; '+esc(p.at)+' &middot; '+Number(p.lat).toFixed(5)+', '+Number(p.lon).toFixed(5)+'</p>'+
          '<div class="field"><div class="label">Observations</div><div class="body">'+esc(p.observations)+'</div></div>'+
          (p.interpretation?'<div class="field"><div class="label">Interpretation</div><div class="body interp">'+esc(p.interpretation)+'</div></div>':'')+
          (p.contact?'<div class="field"><div class="label">Contact</div><div class="body">'+esc(p.contact)+'</div></div>':'')+
          (photos?'<div class="photos">'+photos+'</div>':'')+
          (videos?'<div class="videos">'+videos+'</div>':'')+
          missing+
          '<div class="tr" hidden></div>'+
          '<div class="actions"><button data-act="translate">Translate</button><button class="approve" data-act="approve">Approve</button><button class="reject" data-act="reject">Reject</button></div>'+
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
  function loadPub(){
    fetch('/__obs/published',{credentials:'same-origin'}).then(function(r){return r.json();}).then(function(d){
      var feats=Array.isArray(d)?d:(d&&d.features)||[];
      if(!feats.length){pub.innerHTML='<p class="empty">No published places.</p>';return;}
      pub.innerHTML=feats.map(function(p){
        var thumb=p.first?'<img class="pub-thumb" src="'+esc(p.first)+'" alt="">':'';
        return '<div class="pub-row" data-id="'+esc(p.id)+'">'+thumb+
          '<div class="pub-info"><div class="pub-name">'+esc(p.n)+'</div>'+
          '<div class="pub-meta">'+esc(p.typ)+' &middot; '+esc(p.by)+' &middot; '+esc(p.at)+' &middot; '+p.photos+' photos &middot; '+p.videos+' videos</div></div>'+
          (ROLE==='admin'?'<div class="actions"><button data-pub="unpublish">Unpublish</button><button class="reject" data-pub="delete">Delete</button></div>':'')+
          '<p class="err" hidden></p></div>';
      }).join('');
    }).catch(function(){pub.innerHTML='<p class="err">Could not load published places.</p>';});
  }
  pub.addEventListener('click',function(e){
    var b=e.target.closest('button[data-pub]');if(!b)return;
    var row=b.closest('.pub-row');var id=row.getAttribute('data-id');var errEl=row.querySelector('.err');
    var a=b.getAttribute('data-pub');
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
  var dlLoaded=false,sheets=[];
  function loadDl(){
    if(dlLoaded)return;dlLoaded=true;
    fetch('/data/geo200-pilot/sheets.json',{credentials:'same-origin'}).then(function(r){return r.json();}).then(function(j){
      sheets=(j&&Array.isArray(j.sheets)?j.sheets:[]).map(function(s){return {id:s.id,url:String(s.url||'/tiles/200k/'+s.id+'.pmtiles')};});
      renderSheets();
    }).catch(function(){document.getElementById('dl-sheets').innerHTML='<p class="err">Could not load sheets.</p>';});
    fetch('/maps.json',{credentials:'same-origin'}).then(function(r){return r.json();}).then(function(cfg){renderLayers(cfg);}).catch(function(){document.getElementById('dl-layers').innerHTML='<p class="err">Could not load layers.</p>';});
  }
  function halfRes(){return document.getElementById('dl-res').value==='half';}
  function baseName(u){u=String(u||'').split('?')[0].split('#')[0];return u.split('/').pop()||'download';}
  function setProgress(text,pct){
    var p=document.getElementById('dl-progress'),f=document.getElementById('dl-bar-fill'),t=document.getElementById('dl-progress-text');
    if(!text){p.hidden=true;f.style.width='0';t.textContent='';return;}
    p.hidden=false;f.style.width=(pct==null?0:pct)+'%';t.textContent=text;
  }
  function showMsg(text){
    var m=document.getElementById('dl-msg');
    if(!text){m.hidden=true;m.textContent='';return;}
    m.hidden=false;m.textContent=text;
  }
  function saveBlob(blob,name){
    var a=document.createElement('a');var url=URL.createObjectURL(blob);
    a.href=url;a.download=name;document.body.appendChild(a);a.click();document.body.removeChild(a);
    setTimeout(function(){URL.revokeObjectURL(url);},5000);
  }
  function gunzipBuf(buf){
    var u=new Uint8Array(buf);
    if(u.length>=2&&u[0]===0x1f&&u[1]===0x8b){
      try{return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().then(function(d){return new Blob([d]);});}catch(e){}
    }
    return Promise.resolve(new Blob([buf]));
  }
  function logDl(item,kind){try{fetch('/__obs/dl-log',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({item:item,kind:kind})}).catch(function(){});}catch(e){}}
  function kindOf(n){var m=/\\.([a-z]+)$/i.exec(String(n||''));var e=m?m[1].toLowerCase():'';return (e==='tif'||e==='pmtiles'||e==='geojson'||e==='json')?e:'other';}
  function rawDownload(url,name,gunzip){
    logDl(name,kindOf(name));
    fetch(url,{credentials:'same-origin'}).then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.arrayBuffer();})
      .then(function(buf){return gunzip?gunzipBuf(buf):new Blob([buf]);})
      .then(function(b){saveBlob(b,name);})
      .catch(function(e){showMsg('Download failed: '+name+' ('+(e&&e.message||'network')+')');});
  }
  function convertPmtiles(url,onProgress){
    return new Promise(function(resolve,reject){
      var pm;try{pm=new pmtiles.PMTiles(url);}catch(e){reject(e);return;}
      pm.getHeader().then(function(h){
        var z=halfRes()?(h.maxZoom-1):h.maxZoom;
        return window.KZGeoTIFF.pmtilesToGeoTIFF(pm,{zoom:z,onProgress:function(f){if(onProgress)onProgress(Math.round(f*100));}});
      }).then(function(res){resolve(new Blob([res.bytes],{type:'image/tiff'}));}).catch(reject);
    });
  }
  function convertOne(id,url){
    logDl(id+'.tif','tif');
    setProgress('Converting '+id+': 0%',0);
    convertPmtiles(url,function(pct){setProgress('Converting '+id+': '+pct+'%',pct);})
      .then(function(blob){saveBlob(blob,id+'.tif');setProgress('');showMsg('');})
      .catch(function(e){showMsg('Failed: '+id+' ('+(e&&e.message||'error')+')');setProgress('');});
  }
  function renderSheets(){
    var box=document.getElementById('dl-sheets');
    var q=String(document.getElementById('dl-filter').value||'').trim().toLowerCase();
    var list=sheets.filter(function(s){return !q||String(s.id||'').toLowerCase().indexOf(q)>=0;});
    if(!list.length){box.innerHTML='<p class="empty">No sheets.</p>';return;}
    box.innerHTML=list.map(function(s){
      var u=s.url&&s.url.charAt(0)==='/'?s.url:'/'+s.url;
      return '<label class="sheet-row"><input type="checkbox" class="sheet-check" value="'+esc(s.id)+'" data-url="'+esc(u)+'">'+
        '<span class="sheet-code">'+esc(s.id)+'</span>'+
        '<button type="button" class="sheet-btn" data-sheet-tif data-id="'+esc(s.id)+'" data-url="'+esc(u)+'">.tif</button>'+
        '<button type="button" class="sheet-btn" data-sheet-raw data-id="'+esc(s.id)+'" data-url="'+esc(u)+'">.pmtiles</button></label>';
    }).join('');
  }
  document.getElementById('dl-filter').addEventListener('input',renderSheets);
  function downloadSelectedTif(){
    var sel=[];
    document.querySelectorAll('.sheet-check:checked').forEach(function(c){sel.push({id:c.value,url:c.getAttribute('data-url')});});
    if(!sel.length){showMsg('Select at least one sheet.');return;}
    showMsg('');var i=0;
    function runNext(){
      if(i>=sel.length){setProgress('');return;}
      var s=sel[i];
      logDl(s.id+'.tif','tif');
      setProgress('Sheet '+(i+1)+' of '+sel.length+' ('+s.id+'): 0%',0);
      convertPmtiles(s.url,function(pct){setProgress('Sheet '+(i+1)+' of '+sel.length+' ('+s.id+'): '+pct+'%',pct);})
        .then(function(blob){saveBlob(blob,s.id+'.tif');i++;runNext();})
        .catch(function(e){showMsg('Failed: '+s.id+' ('+(e&&e.message||'error')+')');i++;runNext();});
    }
    runNext();
  }
  document.querySelector('.dl-tools').addEventListener('click',function(e){
    var b=e.target.closest('button[data-dl]');if(!b)return;
    var a=b.getAttribute('data-dl');
    if(a==='selall'){document.querySelectorAll('.sheet-check').forEach(function(c){c.checked=true;});}
    else if(a==='clear'){document.querySelectorAll('.sheet-check').forEach(function(c){c.checked=false;});}
    else if(a==='tif'){downloadSelectedTif();}
  });
  function renderLayers(cfg){
    var rows=[];
    (cfg.groups||[]).forEach(function(g){
      (g.maps||[]).forEach(function(m){
        var title=m.title||m.name||m.id||'';
        var files=Array.isArray(m.files)&&m.files.length?m.files.map(function(p){return p.file;}):[m.file];
        var btns=[];
        files.forEach(function(f){
          f=String(f||'');var u=f.charAt(0)==='/'?f:'/'+f;
          var base=baseName(u).replace(/\.gz$/,'');
          if(/\.pmtiles$/i.test(u)){
            var bid=base.replace(/\.pmtiles$/i,'');
            btns.push('<button type="button" class="sheet-btn" data-convert data-url="'+esc(u)+'" data-id="'+esc(bid)+'">.tif</button>');
            btns.push('<button type="button" class="sheet-btn" data-raw data-url="'+esc(u)+'" data-name="'+esc(base)+'">.pmtiles</button>');
          } else if(/\.(geojson|json)$/i.test(u)){
            var ext=/\.geojson$/i.test(u)?'geojson':'json';
            btns.push('<button type="button" class="sheet-btn" data-raw data-gunzip="1" data-url="'+esc(u)+'" data-name="'+esc(base+'.'+ext)+'">.'+ext+'</button>');
          }
        });
        if(!btns.length)return;
        rows.push('<div class="layer-row"><div class="layer-name">'+esc(title)+'</div><div class="layer-btns">'+btns.join('')+'</div></div>');
      });
    });
    document.getElementById('dl-layers').innerHTML=rows.length?rows.join(''):'<p class="empty">No layers.</p>';
  }
  document.addEventListener('click',function(e){
    var st=e.target.closest('[data-sheet-tif]');if(st){convertOne(st.getAttribute('data-id'),st.getAttribute('data-url'));return;}
    var sr=e.target.closest('[data-sheet-raw]');if(sr){rawDownload(sr.getAttribute('data-url'),sr.getAttribute('data-id')+'.pmtiles',false);return;}
    var cv=e.target.closest('[data-convert]');if(cv){convertOne(cv.getAttribute('data-id'),cv.getAttribute('data-url'));return;}
    var rw=e.target.closest('[data-raw]');if(rw){rawDownload(rw.getAttribute('data-url'),rw.getAttribute('data-name'),rw.getAttribute('data-gunzip')==='1');return;}
  });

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
  function fmtExp(v){if(!v)return '';var m=/^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(v);return m?(Number(m[3])+' '+MON[Number(m[2])-1]+' '+m[1]):'';}
  function fmtT(iso){if(!iso)return '-';var d=new Date(iso);if(isNaN(d.getTime()))return '-';return fmtD(d)+', '+p2(d.getHours())+':'+p2(d.getMinutes());}
  function uErr(m){var e=document.getElementById('u-err');e.hidden=!m;e.textContent=m||'';}
  function loadUsers(){
    api('/__admin/users').then(function(j){ME=j.me;renderUsers(j);}).catch(function(e){document.getElementById('u-list').innerHTML='<p class="err">'+esc(e.message)+'</p>';});
  }
  function renderUsers(j){
    var box=document.getElementById('u-list');
    if(!j.users.length){box.innerHTML='<p class="empty">No users.</p>';}
    else box.innerHTML='<div class="u-wrap"><table class="u-table"><thead><tr><th>Name</th><th>Role</th><th>Password</th><th>Last login</th><th>Expires (optional)</th><th>Status</th><th>Actions</th></tr></thead><tbody>'+j.users.map(function(u){
      var opts=['admin','moderator','downloader'].map(function(r){return '<option value="'+r+'"'+(r===u.role?' selected':'')+'>'+r+'</option>';}).join('');
      var pw=u.hasPw?'<span class="u-pw" data-pw>\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022</span><button type="button" class="u-eye" data-u="eye" aria-label="Show password" title="Show password">'+EYE_ON+'</button>':'<span class="u-na">reset to view</span>';
      return '<tr class="u-row" data-id="'+esc(u.id)+'"><td><strong>'+esc(u.name)+'</strong></td>'+
        '<td><select class="u-role">'+opts+'</select></td>'+
        '<td>'+pw+'</td>'+
        '<td>'+fmt(u.lastLogin)+'</td>'+
        '<td><input type="date" class="u-expd" value="'+esc(u.expires||'')+'" aria-label="Expires (optional)"'+(u.expires?' title="'+esc(fmtExp(u.expires))+'"':'')+'></td>'+
        '<td>'+esc(u.status)+'</td>'+
        '<td><div class="u-act"><button class="sheet-btn" data-u="pw">Reset password</button><button class="sheet-btn" data-u="dis" data-dis="'+(u.disabled?'0':'1')+'">'+(u.disabled?'Enable':'Disable')+'</button><button class="sheet-btn reject" data-u="del">Delete</button></div></td></tr>';
    }).join('')+'</tbody></table></div>';
    var dl=document.getElementById('u-dl');
    dl.innerHTML=(j.downloads&&j.downloads.length)?j.downloads.map(function(d){return '<div class="pub-row"><div class="pub-info"><div class="pub-name">'+esc(d.item)+'</div><div class="pub-meta">'+esc(d.user)+' &middot; '+fmtT(d.t)+'</div></div></div>';}).join(''):'<p class="empty">No downloads yet.</p>';
  }
  function uAct(path,body){uErr('');return api(path,body).then(function(){loadUsers();return true;}).catch(function(e){uErr(e.message);loadUsers();return false;});}
  document.getElementById('u-add').addEventListener('click',function(){
    var name=document.getElementById('u-name'),pw=document.getElementById('u-pw'),exp=document.getElementById('u-exp'),role=document.getElementById('u-role');
    var body={name:name.value,password:pw.value,role:role.value};if(exp.value)body.expires=exp.value;
    uAct('/__admin/users/create',body).then(function(ok){if(ok){name.value='';pw.value='';exp.value='';}});
  });
  var ul=document.getElementById('u-list');
  ul.addEventListener('change',function(e){
    var row=e.target.closest('.u-row');if(!row)return;var id=row.getAttribute('data-id');
    if(e.target.classList.contains('u-role'))uAct('/__admin/users/update',{id:id,role:e.target.value});
    else if(e.target.classList.contains('u-expd'))uAct('/__admin/users/update',{id:id,expires:e.target.value||null});
  });
  ul.addEventListener('click',function(e){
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
    setTab('dl');
  }else{
    load();
    loadPub();
  }
})();
</script></body></html>`;

function adminPage(session) {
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
  await logDownload(env, session, item, String((body && body.kind) || ""));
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

  if (path === "/__obs/admin" || path === "/__admin") {
    if (!isAtlas) return opts.deny(404, "Not found");
    if (method !== "GET" && method !== "HEAD") return opts.deny(405, "Method not allowed");
    if (!session) return opts.loginPage("", 401, path);
    return adminPage(session);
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
    "/__obs/unpublish": [["POST"], ["admin"], () => unpublish(request, env, opts)],
    "/__obs/delete": [["POST"], ["admin"], () => deleteObs(request, env, opts)],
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
