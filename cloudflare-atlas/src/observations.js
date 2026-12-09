/* Public field-photo observations plus the private atlas approve/reject page.
   Pending records live under observations/pending/ and are never reachable by
   the public /data/ route. Approved photos and the public catalog live under
   public/data/observations/. */

import { sendNotifyEmail } from "./email.js";
import { translateObservation, LANGS } from "./translate.js";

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
    place = { id, name, typ, lat, lon, observations, interpretation, person, contact, at, photos: photoMeta, vexp, vcaps, videos: [] };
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
  try {
    let collected = 0;
    while (collected < 12) {
      const r = await reader.read();
      if (r.done) break;
      prefixChunks.push(r.value);
      collected += r.value.byteLength;
    }
    ext = sniffVideo(concatChunks(prefixChunks));
    if (!ext) {
      try { await reader.cancel(); } catch (e) {}
      return jsonRes(415, { ok: false, error: "Videos must be MP4, MOV or WebM." }, headersOut);
    }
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

const ADMIN_HTML = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive">
<title>Pending observations</title>
<link rel="icon" type="image/png" sizes="48x48" href="/icon-48.png">
<link rel="icon" href="/favicon.ico" sizes="48x48">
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
</style></head><body><div class="wrap">
<h1>Pending observations</h1><p class="sub">Approve to publish on the public map, or reject to discard.</p>
<div id="list"><p class="empty">Loading...</p></div>
</div>
<div id="lb" class="lb" hidden><button class="lb-x" id="lb-x" aria-label="Close">&times;</button><button class="lb-p" id="lb-p" aria-label="Previous">&lsaquo;</button><button class="lb-n" id="lb-n" aria-label="Next">&rsaquo;</button><div class="lb-stage" id="lb-stage"><img class="lb-img" id="lb-img" alt="" draggable="false"></div></div>
<script>
(function(){
  var list=document.getElementById('list');
  var photoMap={};
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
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
          return '<div class="video"><video controls preload="metadata" playsinline src="'+esc(v.url)+'"></video>'+(v.cap?'<div class="cap">'+esc(v.cap)+'</div>':'')+'</div>';
        }).join('');
        var vexp=Number(p.vexp)||0;
        var missing=((p.videos||[]).length<vexp)?'<div class="err">Missing video</div>':'';
        return '<div class="place" data-id="'+esc(p.id)+'" data-photos="'+esc(String((p.photos||[]).length))+'">'+
          '<h2><span class="sw" style="background:#6a6864"></span>'+esc(p.n)+'</h2>'+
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
        if(res.ok&&res.j&&res.j.ok){load();return;}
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
  load();
})();
</script></body></html>`;

function adminPage() {
  return new Response(ADMIN_HTML, {
    status: 200,
    headers: { ...SECURITY, ...NOINDEX, "Cache-Control": "private, no-store", "Content-Type": "text/html; charset=utf-8" },
  });
}

export async function handleObs(request, env, ctx, opts) {
  const { isAtlas, session, headersOut, path, url } = opts;
  const method = request.method;

  if (path === "/__obs/upload") {
    if (method !== "POST") return opts.deny(404, "Not found");
    return upload(request, env, opts);
  }

  if (path === "/__obs/admin") {
    if (!isAtlas) return opts.deny(404, "Not found");
    if (method !== "GET" && method !== "HEAD") return opts.deny(405, "Method not allowed");
    if (!session) return opts.loginPage("", 401, "/__obs/admin");
    return adminPage();
  }

  if (path === "/__obs/pending") {
    if (!isAtlas) return opts.deny(404, "Not found");
    if (!session) return opts.deny(401, "Unauthorized");
    if (method !== "GET") return opts.deny(405, "Method not allowed");
    return opts.jsonRes(200, { ok: true, places: await listPending(env) }, headersOut);
  }

  if (path === "/__obs/pending-photo") {
    if (!isAtlas) return opts.deny(404, "Not found");
    if (!session) return opts.deny(401, "Unauthorized");
    if (method !== "GET") return opts.deny(405, "Method not allowed");
    return pendingPhoto(request, env, opts);
  }

  if (path === "/__obs/pending-video") {
    if (!isAtlas) return opts.deny(404, "Not found");
    if (!session) return opts.deny(401, "Unauthorized");
    if (method !== "GET" && method !== "HEAD") return opts.deny(405, "Method not allowed");
    return pendingVideo(request, env, opts);
  }

  if (path === "/__obs/upload-video") {
    if (method !== "POST") return opts.deny(404, "Not found");
    return uploadVideo(request, env, opts);
  }

  if (path === "/__obs/approve") {
    if (!isAtlas) return opts.deny(404, "Not found");
    if (!session) return opts.deny(401, "Unauthorized");
    if (method !== "POST") return opts.deny(405, "Method not allowed");
    return approve(request, env, opts);
  }

  if (path === "/__obs/translate") {
    if (!isAtlas) return opts.deny(404, "Not found");
    if (!session) return opts.deny(401, "Unauthorized");
    if (method !== "POST") return opts.deny(405, "Method not allowed");
    return translateEndpoint(request, env, opts);
  }

  if (path === "/__obs/reject") {
    if (!isAtlas) return opts.deny(404, "Not found");
    if (!session) return opts.deny(401, "Unauthorized");
    if (method !== "POST") return opts.deny(405, "Method not allowed");
    return reject(request, env, opts);
  }

  return opts.deny(404, "Not found");
}
