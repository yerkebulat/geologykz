import { EmailMessage } from "cloudflare:email";
import { isPaleoPath, filterMaps } from "./catalog.js";
import { seoRoute, renderSpa, robotsBody, SPA_PATHS } from "./seo.js";
import { handleObs, adminPage } from "./observations.js";
import { extraKey } from "./downloads.js";
import { handleDemTile } from "./dem.js";
import { checkPublicPmtiles, issueTileToken, boundedRangeOk, bulkPolicyResponse } from "./pmtiles-guard.js";
import { emailRaw } from "./email.js";
import { getSession, attemptLogin, loadStore, COOKIE as SESSION_COOKIE, MAX_AGE as SESSION_MAX_AGE } from "./users.js";
import { NOTE_ORIGINS, NOTE_BUNDLED, NOTE_FILES_DIR } from "./notes-origins.js";

/* Same app for the public site and the password-gated atlas.
   Data is served from R2 (processed layers and PMTiles only). */

const COOKIE = "atlas_session";
const MAX_AGE = 60 * 60 * 24 * 30;
const enc = new TextEncoder();

const SECURITY = {
  "Referrer-Policy": "same-origin",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
};

const NOINDEX = {
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

const GAME_PAGES = new Set(["/game", "/game.html", "/strata", "/strata.html", "/driller", "/driller.html"]);

function isSitePage(path) {
  return path !== "/" && SPA_PATHS.includes(path);
}

function isIndexable(request, isAtlas) {
  if (isAtlas) return false;
  const host = new URL(request.url).hostname.toLowerCase();
  return host === "kzgeology.com" || host === "www.kzgeology.com";
}

function baseHeaders(indexable) {
  return indexable ? { ...SECURITY } : { ...SECURITY, ...NOINDEX };
}

const TILE_RE = /^(200k|usgs|geo)\/[A-Za-z0-9][A-Za-z0-9._-]*\.(pmtiles|json)$/;
/* Digitized 1:200k vector layer: atlas only, signed in, bounded ranges only. */
const DIGITIZED_RE = /^digitized\/(manifest\.json|digitized200k-[a-f0-9]{8,64}\.pmtiles)$/;
const DEM_TILE_RE = /^dem\/(\d{1,2})\/(\d{1,6})\/(\d{1,6})\.png$/;
const DATA_RE = /^data\/[A-Za-z0-9._/-]+$/;
const RAW_RE = /\.(tiff?|kmz|kml|pdf)$/i;
const NOTE_PDF_RE = /^\/data\/notes-200k\/[a-z0-9-]+\.pdf$/;
/* Public 1967 map notes only. All other PDFs and /docs/* stay 404. Not in git. */
const PUBLIC_DOCS = new Set([
  "docs/Notes_engl.pdf",
  "docs/Notes_rus.pdf",
  "docs/TITLE.pdf",
  "docs/CONTENT.pdf",
]);
const TILE_RATE_LIMIT = 1500; // /tiles/* including PMTiles Range requests, per IP per minute (heavy browsing with 3D terrain peaks around 620/min)
const DATA_RATE_LIMIT = 300;  // /maps.json and /data/*, per IP per minute
const LOGIN_FAIL_LIMIT = 10;  // failed password attempts per IP per window
const LOGIN_FAIL_WINDOW = 15 * 60; // seconds

function defaultHosts() {
  return [
    "kzgeology-public.yerkebulantazabek.workers.dev",
    "kzgeology-atlas-app.yerkebulantazabek.workers.dev",
    "kzgeology.com",
    "www.kzgeology.com",
    "atlas.kzgeology.com",
  ];
}

function allowedHosts(env) {
  const extra = String(env.ALLOWED_HOSTS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...defaultHosts(), ...extra]);
}

function hostFromUrl(value) {
  if (!value) return null;
  try {
    return new URL(value).hostname.toLowerCase();
  } catch (e) {
    return null;
  }
}

function refererAllowed(request, env) {
  const allowed = allowedHosts(env);
  const origin = hostFromUrl(request.headers.get("origin"));
  const referer = hostFromUrl(request.headers.get("referer"));
  if (origin && !allowed.has(origin)) return false;
  if (referer && !allowed.has(referer)) return false;
  return true;
}

function b64u(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function unb64u(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a.charCodeAt(i % a.length) || 0) ^ (b.charCodeAt(i % b.length) || 0);
  }
  return diff === 0;
}

async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode("atlas-session-v1:" + secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(msg));
  return b64u(sig);
}

async function checkPassword(pw, stored) {
  const [alg, iter, salt, hash] = String(stored).trim().split("$");
  if (alg !== "pbkdf2" || !iter || !salt || !hash) return false;
  pw = String(pw).normalize("NFC").trim();
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: unb64u(salt), iterations: Number(iter) },
    key,
    256
  );
  return safeEqual(b64u(bits), hash);
}

function getCookie(req, name) {
  const h = req.headers.get("cookie") || "";
  for (const part of h.split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i) === name) return part.slice(i + 1);
  }
  return null;
}

function loginPage(msg, status = 401, next = "", rateSeconds = 0) {
  const safeNext = next === "/account" ? next : "";
  const rate = rateSeconds > 0;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Atlas</title>
<link rel="icon" type="image/png" sizes="48x48" href="/icon-48.png">
<link rel="icon" type="image/png" sizes="96x96" href="/icon-96.png">
<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fafaf9;color:#1c1917;font:15px/1.5 Inter,system-ui,sans-serif;padding:24px;box-sizing:border-box}
.c{position:relative;width:min(380px,100%);background:#fff;border:1px solid #e7e5e4;border-radius:14px;padding:40px 28px 32px;box-shadow:0 1px 2px rgba(0,0,0,.04),0 4px 16px rgba(0,0,0,.04);text-align:center}
h1{margin:0 0 6px;font-size:26px;letter-spacing:-.02em;text-transform:uppercase}p{margin:0 0 18px;color:#78716c;font-size:14px}
form{display:flex;flex-direction:column;gap:8px}input{width:100%;box-sizing:border-box;min-width:0;padding:11px 14px;border:1px solid #e7e5e4;border-radius:10px;font:inherit}button{padding:11px 16px;border:0;border-radius:10px;background:#1c1917;color:#fff;font:inherit;font-weight:600;cursor:pointer}
.e{color:#b91c1c;margin:12px 0 0;font-size:13px}
.lang{position:absolute;top:12px;right:14px;display:flex;align-items:baseline;gap:5px}
.lang button{margin:0;padding:0;border:0;background:none;color:#a8a29e;font:inherit;font-size:12px;letter-spacing:.04em;cursor:pointer;font-weight:400}
.lang button:hover{color:#1c1917}
.lang button[aria-pressed="true"]{color:#1c1917;font-weight:600;cursor:default}
.lang span{color:#a8a29e;font-size:12px;user-select:none}</style></head><body><div class="c">
<div class="lang" role="group" aria-label="Language">
<button type="button" data-lang="en" aria-pressed="true">EN</button><span>·</span>
<button type="button" data-lang="kk" aria-pressed="false">ҚАЗ</button><span>·</span>
<button type="button" data-lang="ru" aria-pressed="false">РУ</button>
</div>
<h1>Atlas</h1><p id="lead">Private. Sign in to continue.</p>
<form method="post" action="/__auth/login"><input type="text" name="name" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Name" autofocus><input type="password" name="password" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Password" required>${safeNext ? `<input type="hidden" name="next" value="${safeNext}">` : ""}<button type="submit">Enter</button></form>${rate ? `<p class="e" id="rate">Too many attempts. Try again later.</p>` : msg ? `<p class="e" id="err">Wrong name or password.</p>` : ""}</div>
<script>(function(){
var STR={en:{lead:"Private. Sign in to continue.",name:"Name",password:"Password",enter:"Enter",wrong:"Wrong name or password.",tooMany:"Too many attempts. Try again later.",lang:"Language"},kk:{lead:"Жабық бөлім. Жалғастыру үшін кіріңіз.",name:"Аты",password:"Құпиясөз",enter:"Кіру",wrong:"Аты немесе құпиясөз қате.",tooMany:"Тым көп әрекет. Кейінірек қайталап көріңіз.",lang:"Тіл"},ru:{lead:"Закрытый раздел. Войдите, чтобы продолжить.",name:"Имя",password:"Пароль",enter:"Войти",wrong:"Неверное имя или пароль.",tooMany:"Слишком много попыток. Попробуйте позже.",lang:"Язык"}};
var KEY="kzgeology-lang";
function norm(s){s=String(s||"").toLowerCase();if(s==="kz")return"kk";if(s.indexOf("kk")===0)return"kk";if(s.indexOf("ru")===0)return"ru";if(s==="en"||s.indexOf("en")===0)return"en";return""}
function detect(){
  try{var q=new URLSearchParams(location.search).get("lang");var n=norm(q);if(n)return{lang:n,persist:true,url:true}}catch(e){}
  try{var s=localStorage.getItem(KEY);var n=norm(s);if(n)return{lang:n,persist:false,url:false}}catch(e){}
  var nav=(navigator.language||"").toLowerCase();
  if(nav.indexOf("ru")===0)return{lang:"ru",persist:true,url:true};
  if(nav.indexOf("kk")===0)return{lang:"kk",persist:true,url:true};
  return{lang:"en",persist:false,url:false};
}
function apply(lang){
  var d=STR[lang]||STR.en;
  document.documentElement.lang=lang;
  var lead=document.getElementById("lead"); if(lead) lead.textContent=d.lead;
  var inp=document.querySelector('input[name="password"]'); if(inp) inp.placeholder=d.password;
  var nm=document.querySelector('input[name="name"]'); if(nm) nm.placeholder=d.name;
  var btn=document.querySelector('button[type="submit"]'); if(btn) btn.textContent=d.enter;
  var err=document.getElementById("err"); if(err) err.textContent=d.wrong;
  var rate=document.getElementById("rate"); if(rate) rate.textContent=d.tooMany;
  var g=document.querySelector(".lang"); if(g) g.setAttribute("aria-label", d.lang);
  document.querySelectorAll(".lang button").forEach(function(b){b.setAttribute("aria-pressed", String(b.getAttribute("data-lang")===lang));});
}
function setLang(lang){
  try{localStorage.setItem(KEY,lang)}catch(e){}
  try{var u=new URL(location.href);u.searchParams.set("lang",lang);history.replaceState(null,"",u.pathname+u.search+u.hash)}catch(e){}
  apply(lang);
}
var det=detect();
if(det.persist){try{localStorage.setItem(KEY,det.lang)}catch(e){}}
if(det.url){try{var u=new URL(location.href);u.searchParams.set("lang",det.lang);history.replaceState(null,"",u.pathname+u.search+u.hash)}catch(e){}}
apply(det.lang);
document.querySelectorAll(".lang button").forEach(function(b){b.addEventListener("click",function(){setLang(b.getAttribute("data-lang"));});});
})();</script></body></html>`;
  const headers = { ...SECURITY, ...NOINDEX, "Cache-Control": "private, no-store", "Content-Type": "text/html; charset=utf-8" };
  if (rate) headers["Retry-After"] = String(rateSeconds);
  return new Response(html, { status, headers });
}

function deny(status, msg) {
  return new Response(msg, {
    status,
    headers: { ...SECURITY, ...NOINDEX, "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" },
  });
}

function notFoundHtml() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive">
<title>Page not found</title>
<link rel="icon" type="image/png" sizes="48x48" href="/icon-48.png">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fafaf9;color:#1c1917;font:15px/1.5 Inter,system-ui,sans-serif;padding:24px;box-sizing:border-box;text-align:center}
.c{width:min(420px,100%)}h1{font-size:20px;margin:0 0 20px;letter-spacing:-.02em;font-weight:600}
a{display:inline-block;padding:10px 18px;border-radius:10px;background:#1c1917;color:#fff;text-decoration:none;font-weight:600}
a:hover{background:#292524}</style></head><body><div class="c"><h1>Page not found</h1><a href="/">Back to the map</a></div></body></html>`;
}

function r2MapsKey(isAtlas) {
  return isAtlas ? "atlas/maps.json" : "public/maps.json";
}

function r2DataKey(key) {
  return isPaleoPath(key) ? "paleo/" + key : "public/" + key;
}

function contentType(key) {
  const name = String(key || "").split("?")[0].toLowerCase();
  const base = name.replace(/\/+$/, "");
  const file = base.split("/").pop() || "";
  if (name.endsWith(".html") || file === "" || file === "index" || file === "driller" || file === "game" || file === "strata") {
    return "text/html; charset=utf-8";
  }
  if (name.endsWith(".css")) return "text/css; charset=utf-8";
  if (name.endsWith(".js") || name.endsWith(".mjs")) return "text/javascript; charset=utf-8";
  if (name.endsWith(".json.gz")) return "application/json";
  if (name.endsWith(".json") || name.endsWith(".geojson")) return "application/json; charset=utf-8";
  if (name.endsWith(".pmtiles")) return "application/vnd.pmtiles";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".mp4")) return "video/mp4";
  if (name.endsWith(".webm")) return "video/webm";
  if (name.endsWith(".mov")) return "video/mp4";
  if (name.endsWith(".ico")) return "image/x-icon";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  if (name.endsWith(".svg")) return "image/svg+xml";
  if (name.endsWith(".woff2")) return "font/woff2";
  if (name.endsWith(".woff")) return "font/woff";
  if (name.endsWith(".ttf")) return "font/ttf";
  if (name.endsWith(".pdf")) return "application/pdf";
  if (name.endsWith(".txt")) return "text/plain; charset=utf-8";
  return null;
}

function resolvedType(key, fallback) {
  return contentType(key) || (fallback && fallback !== "application/octet-stream" ? fallback : "application/octet-stream");
}

function cacheFor(key) {
  if (/^data\/observations\/[^/]+\/[^/]+\.(jpg|jpeg|webp|png)$/i.test(key)) {
    return "public, max-age=31536000, immutable";
  }
  if (key === "digitized/manifest.json") return "private, no-cache";
  if (key.endsWith(".pmtiles") || /\/[^/]+\.(webp)$/.test(key) || /^data\/observations\/[^/]+\/[^/]+\.(mp4|webm|mov)$/i.test(key)) {
    return "private, max-age=31536000, immutable";
  }
  if (key === "maps.json") return "private, max-age=300";
  if (key.endsWith("observations.json")) return "private, max-age=60, must-revalidate";
  if (PUBLIC_DOCS.has(key.replace(/^\/+/, ""))) return "public, max-age=86400";
  return "private, max-age=86400";
}

function parseRange(header, size) {
  if (!header) return null;
  const h = header.trim();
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

async function rateLimit(request, env, bucket, limit = 180, windowSec = 60) {
  const ip = request.headers.get("cf-connecting-ip") || "0";
  const slot = Math.floor(Date.now() / 1000 / windowSec);
  const key = new Request(`https://atlas-rl.invalid/${bucket}/${ip}/${slot}`);
  try {
    const cache = caches.default;
    const hit = await cache.match(key);
    let n = 1;
    if (hit) n = Number(await hit.text()) + 1;
    const rec = new Response(String(n), {
      headers: { "Cache-Control": `max-age=${windowSec + 5}`, "Content-Type": "text/plain" },
    });
    await cache.put(key, rec);
    if (n > limit) return false;
  } catch (e) {
    return true;
  }
  return true;
}

async function loginFailCount(request, env) {
  const ip = request.headers.get("cf-connecting-ip") || "0";
  const slot = Math.floor(Date.now() / 1000 / LOGIN_FAIL_WINDOW);
  const key = new Request(`https://atlas-rl.invalid/loginfail/${ip}/${slot}`);
  try {
    const hit = await caches.default.match(key);
    return hit ? Number(await hit.text()) : 0;
  } catch (e) {
    return 0;
  }
}

const OFM_ORIGIN = "https://tiles.openfreemap.org";
const BASEMAP_RATE_LIMIT = 2000;

function basemapPathAllowed(rel) {
  const p = String(rel || "").replace(/^\/+/, "");
  if (!p || p.includes("..") || p.includes("\\") || p.includes("://")) return false;
  return /^(styles\/|planet(?:\/|$)|fonts\/|sprites\/|natural_earth\/)/.test(p);
}

function encodePathSegments(rel) {
  return String(rel || "")
    .split("/")
    .map((seg) => {
      try { seg = decodeURIComponent(seg); } catch (e) {}
      return encodeURIComponent(seg);
    })
    .join("/");
}

function rewriteOfmUrls(text, origin) {
  let out = String(text).replace(/https:\/\/tiles\.openfreemap\.org/g, origin + "/basemap");
  // Query busts font 404s that the first proxy deploy may have cached.
  return out.replace(/(\/basemap\/fonts\/\{fontstack\}\/\{range\}\.pbf)/g, "$1?v=2");
}

async function handleBasemap(request, env, headersOut) {
  if (request.method !== "GET" && request.method !== "HEAD") return deny(405, "Method not allowed");
  if (!refererAllowed(request, env)) return deny(403, "Forbidden");
  if (!(await rateLimit(request, env, "basemap", BASEMAP_RATE_LIMIT))) return deny(429, "Too many requests");
  const url = new URL(request.url);
  const relPath = url.pathname.slice("/basemap/".length);
  if (!basemapPathAllowed(relPath)) return deny(404, "Not found");
  const upstream = OFM_ORIGIN + "/" + encodePathSegments(relPath) + url.search;
  const ttl = relPath === "planet" || relPath.startsWith("styles/") ? 3600 : 604800;
  let res;
  try {
    res = await fetch(upstream, {
      method: "GET",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; kzgeology/1.0; +https://kzgeology.com)",
        Accept: request.headers.get("Accept") || "*/*",
      },
      cf: {
        cacheEverything: true,
        cacheTtlByStatus: { "200-299": ttl, "300-399": 0, "400-599": 0 },
      },
    });
  } catch (e) {
    return deny(502, "Basemap upstream error");
  }
  const ct = res.headers.get("content-type") || "";
  const isJson = ct.includes("json") || relPath === "planet" || relPath.startsWith("styles/");
  const h = new Headers(headersOut);
  h.set("Cache-Control", res.ok ? (isJson ? "public, max-age=3600" : "public, max-age=604800") : "no-store");
  if (ct) h.set("Content-Type", ct);
  const copy = ["etag", "last-modified"];
  for (const k of copy) {
    const v = res.headers.get(k);
    if (v) h.set(k, v);
  }
  if (isJson && res.ok) {
    const body = rewriteOfmUrls(await res.text(), url.origin);
    h.delete("Content-Length");
    return new Response(request.method === "HEAD" ? null : body, { status: res.status, headers: h });
  }
  if (request.method === "HEAD") {
    return new Response(null, { status: res.status, headers: h });
  }
  return new Response(res.body, { status: res.status, headers: h });
}


// 1:200,000 explanatory notes. Served as whole PDFs only:
// 1. from R2 when already stored,
// 2. from the bundled asset for notes that are not byte-identical GeoKniga PDFs,
// 3. otherwise fetched once from the verified GeoKniga PDF and stored in R2 for next time.
function noteHeaders(indexable, slug, length) {
  const h = {
    ...baseHeaders(indexable),
    "Content-Type": "application/pdf",
    "Content-Disposition": 'inline; filename="' + slug + '"',
    "Cache-Control": "public, max-age=86400",
    "Accept-Ranges": "bytes",
  };
  if (length != null) h["Content-Length"] = String(length);
  return h;
}

async function serveBundledNote(env, request, slug, indexable) {
  const assetUrl = new URL(request.url);
  assetUrl.pathname = NOTE_FILES_DIR + slug;
  assetUrl.search = "";
  const headers = new Headers();
  const range = request.headers.get("Range");
  if (range) headers.set("Range", range);
  const res = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: "GET", headers }));
  if (res.status !== 200 && res.status !== 206) return deny(404, "Not found");
  const h = new Headers(noteHeaders(indexable, slug));
  for (const k of ["content-length", "content-range"]) {
    const v = res.headers.get(k);
    if (v) h.set(k, v);
  }
  if (request.method === "HEAD") return new Response(null, { status: res.status, headers: h });
  return new Response(res.body, { status: res.status, headers: h });
}

async function serveNotePdf(env, ctx, key, request, indexable) {
  const slug = key.split("/").pop();
  const whole = await env.TILES.head(key);
  if (whole) {
    const res = await serveR2(env, key, request, indexable, slug);
    const h = new Headers(res.headers);
    if (res.ok || res.status === 206) {
      h.set("Content-Type", "application/pdf");
      h.set("Content-Disposition", 'inline; filename="' + slug + '"');
      h.set("Cache-Control", "public, max-age=86400");
    }
    return new Response(res.body, { status: res.status, headers: h });
  }
  if (NOTE_BUNDLED.has(slug)) return serveBundledNote(env, request, slug, indexable);
  const origin = NOTE_ORIGINS[slug];
  if (!origin) return deny(404, "Not found");
  let upstream;
  try {
    upstream = await fetch(origin, { headers: { "User-Agent": "Mozilla/5.0" }, redirect: "follow" });
  } catch (e) {
    return deny(502, "Note unavailable");
  }
  if (!upstream.ok) return deny(502, "Note unavailable");
  const buf = await upstream.arrayBuffer();
  const b = new Uint8Array(buf);
  if (b.length < 5 || b[0] !== 0x25 || b[1] !== 0x50 || b[2] !== 0x44 || b[3] !== 0x46) return deny(502, "Note unavailable");
  if (ctx && ctx.waitUntil) {
    ctx.waitUntil(env.TILES.put(key, buf, { httpMetadata: { contentType: "application/pdf" } }).catch(() => {}));
  }
  const size = b.length;
  const range = parseRange(request.headers.get("Range"), size);
  if (range) {
    const h = noteHeaders(indexable, slug, range.length);
    h["Content-Range"] = "bytes " + range.start + "-" + range.end + "/" + size;
    if (request.method === "HEAD") return new Response(null, { status: 206, headers: h });
    return new Response(b.slice(range.offset, range.offset + range.length), { status: 206, headers: h });
  }
  const h = noteHeaders(indexable, slug, size);
  if (request.method === "HEAD") return new Response(null, { status: 200, headers: h });
  return new Response(buf, { status: 200, headers: h });
}

async function serveR2(env, key, request, indexable, typeKey = key) {
  const k = String(key || "").replace(/^\/+/, "");
  const tk = String(typeKey || "").replace(/^\/+/, "");
  if (k.startsWith("inbox/") || tk.startsWith("inbox/")) return deny(404, "Not found");
  if (k.startsWith("observations/") || tk.startsWith("observations/") || k.includes("observations/pending") || tk.includes("observations/pending")) return deny(404, "Not found");
  const obj = await env.TILES.head(key);
  if (!obj) return deny(404, "Not found");
  const size = obj.size;
  const range = parseRange(request.headers.get("Range"), size);
  const headers = {
    ...baseHeaders(indexable),
    "Content-Type": resolvedType(typeKey),
    "Cache-Control": cacheFor(typeKey),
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

const DONATE_MAX = 95 * 1024 * 1024;
const DONATE_EXTS = new Set(["pdf", "jpg", "jpeg", "png", "tif", "tiff", "kmz", "kml", "geojson", "zip"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function jsonRes(status, obj, headersOut) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      ...headersOut,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function cleanField(value, max) {
  return String(value || "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/\r\n|\r|\n/g, " ")
    .trim()
    .slice(0, max);
}

function fileExt(name) {
  const m = /\.([a-z0-9]+)$/i.exec(name || "");
  return m ? m[1].toLowerCase() : "";
}

function safeFileName(name, ext) {
  let base = String(name || "file").split(/[/\\]/).pop() || "file";
  base = base.replace(/[^A-Za-z0-9._-]+/g, "_").slice(0, 120) || "file";
  if (ext && !base.toLowerCase().endsWith("." + ext)) base += "." + ext;
  return base;
}

function magicOk(ext, bytes) {
  const at = (i) => bytes[i] || 0;
  const starts = (arr) => arr.every((v, i) => at(i) === v);
  const text = new TextDecoder("utf-8", { fatal: false })
    .decode(bytes.subarray(0, Math.min(bytes.length, 256)))
    .replace(/^\uFEFF/, "")
    .trimStart();
  if (ext === "pdf") return starts([0x25, 0x50, 0x44, 0x46]);
  if (ext === "jpg" || ext === "jpeg") return starts([0xff, 0xd8, 0xff]);
  if (ext === "png") return starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (ext === "tif" || ext === "tiff") {
    return starts([0x49, 0x49, 0x2a, 0x00]) || starts([0x4d, 0x4d, 0x00, 0x2a]);
  }
  if (ext === "zip" || ext === "kmz") {
    return starts([0x50, 0x4b, 0x03, 0x04]) || starts([0x50, 0x4b, 0x05, 0x06]) || starts([0x50, 0x4b, 0x07, 0x08]);
  }
  if (ext === "kml") return text.startsWith("<") && /kml/i.test(text.slice(0, 256));
  if (ext === "geojson") {
    return text.startsWith("{") && /Feature|FeatureCollection|GeometryCollection|"type"/i.test(text.slice(0, 1024));
  }
  return false;
}

async function verifyTurnstile(token, env, ip) {
  const secret = env.TURNSTILE_SECRET;
  if (!secret || !token) return false;
  try {
    const body = new URLSearchParams();
    body.set("secret", secret);
    body.set("response", token);
    if (ip) body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
    });
    const data = await res.json();
    return !!(data && data.success);
  } catch (e) {
    return false;
  }
}

async function notifyDonate(env, meta) {
  const to = cleanField(env.DONATE_NOTIFY || "yerkebulantazabek@gmail.com", 200);
  const from = "donate@kzgeology.com";
  if (!env.SEND_EMAIL) return;
  const lines = [
    "A map donation was received.",
    "",
    "Title: " + meta.title,
    "Name: " + meta.name,
    "Email: " + meta.email,
    "Source or year: " + (meta.source || "(none)"),
    "Note: " + (meta.note || "(none)"),
    "Rights confirmed: yes",
    "File: " + meta.file.name + " (" + meta.file.size + " bytes, " + meta.file.ext + ")",
    "Site: " + meta.site,
    "Received: " + meta.receivedAt,
    "Inbox prefix: " + meta.prefix,
    "",
    "The file is not public. Open the R2 bucket kzgeology-atlas-tiles and look under " + meta.prefix + ".",
  ];
  const raw = emailRaw(from, to, "Map donation: " + meta.title, lines.join("\n"));
  await env.SEND_EMAIL.send(new EmailMessage(from, to, raw));
}

async function handleDonate(request, env, isAtlas, headersOut) {
  if (!refererAllowed(request, env)) return jsonRes(403, { ok: false, error: "Forbidden" }, headersOut);
  const cl = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(cl) && cl > DONATE_MAX + 256 * 1024) {
    return jsonRes(413, { ok: false, error: "The file is larger than 95 MB." }, headersOut);
  }
  if (!(await rateLimit(request, env, "donate", 4, 3600))) {
    return jsonRes(429, { ok: false, error: "Too many submissions. Please try again later." }, headersOut);
  }
  let form;
  try {
    form = await request.formData();
  } catch (e) {
    return jsonRes(400, { ok: false, error: "Could not read the form." }, headersOut);
  }
  const name = cleanField(form.get("name"), 120);
  const email = cleanField(form.get("email"), 200);
  const title = cleanField(form.get("title"), 200);
  const source = cleanField(form.get("source"), 200);
  const note = cleanField(form.get("note"), 2000);
  const rights = String(form.get("rights") || "").toLowerCase();
  const token = String(form.get("cf-turnstile-response") || "");
  const file = form.get("file");
  if (!name || !email || !title) {
    return jsonRes(400, { ok: false, error: "Please fill in your name, email, and the map title." }, headersOut);
  }
  if (!EMAIL_RE.test(email)) {
    return jsonRes(400, { ok: false, error: "Please enter a valid email address." }, headersOut);
  }
  if (rights !== "1" && rights !== "true" && rights !== "on" && rights !== "yes") {
    return jsonRes(400, { ok: false, error: "Please confirm that you have the right to share this map." }, headersOut);
  }
  const ip = request.headers.get("cf-connecting-ip") || "";
  if (!(await verifyTurnstile(token, env, ip))) {
    return jsonRes(400, { ok: false, error: "Please complete the verification check." }, headersOut);
  }
  if (!file || typeof file === "string" || !file.size) {
    return jsonRes(400, { ok: false, error: "Please choose a file." }, headersOut);
  }
  if (file.size > DONATE_MAX) {
    return jsonRes(413, { ok: false, error: "The file is larger than 95 MB." }, headersOut);
  }
  const ext = fileExt(file.name);
  if (!DONATE_EXTS.has(ext)) {
    return jsonRes(415, { ok: false, error: "That file type is not accepted." }, headersOut);
  }
  let peek;
  try {
    peek = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
  } catch (e) {
    return jsonRes(400, { ok: false, error: "Could not read the file." }, headersOut);
  }
  if (!magicOk(ext, peek)) {
    return jsonRes(415, { ok: false, error: "That file type is not accepted." }, headersOut);
  }
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  const prefix = "inbox/" + day + "-" + id + "/";
  const fname = safeFileName(file.name, ext);
  const fileKey = prefix + fname;
  const metaKey = prefix + "metadata.json";
  const meta = {
    id,
    receivedAt: now.toISOString(),
    site: isAtlas ? "atlas" : "public",
    name,
    email,
    title,
    source: source || "",
    note: note || "",
    rightsConfirmed: true,
    file: { name: fname, originalName: cleanField(file.name, 200), size: file.size, type: file.type || "", ext },
    country: request.headers.get("cf-ipcountry") || "",
    prefix,
  };
  try {
    await env.TILES.put(fileKey, file.stream(), {
      httpMetadata: { contentType: file.type || "application/octet-stream" },
    });
    await env.TILES.put(metaKey, JSON.stringify(meta, null, 2), {
      httpMetadata: { contentType: "application/json" },
    });
  } catch (e) {
    return jsonRes(500, { ok: false, error: "Could not store the file. Please try again." }, headersOut);
  }
  try {
    await notifyDonate(env, meta);
  } catch (e) {}
  return jsonRes(200, { ok: true }, headersOut);
}


/* Active licenses relay (kzgeology-eqazyna Worker) on kzgeology.com/eqazyna/*,
   so corporate networks that block workers.dev still load the default layer.
   Uses the EQAZYNA service binding when present, otherwise the relay URL. */
const EQAZYNA_FALLBACK = "https://kzgeology-eqazyna.yerkebulantazabek.workers.dev";

async function handleEqazyna(request, env, url, headersOut) {
  if (request.method !== "GET" && request.method !== "HEAD") return deny(405, "Method not allowed");
  let sub = url.pathname.slice("/eqazyna".length) || "/";
  if (!/^\/(layers|click)?$/.test(sub)) return deny(404, "Not found");
  const target = new URL(sub + url.search, EQAZYNA_FALLBACK);
  const fwd = new Headers();
  for (const k of ["accept", "accept-language", "if-none-match"]) {
    const v = request.headers.get(k);
    if (v) fwd.set(k, v);
  }
  fwd.set("origin", "https://kzgeology.com");
  const upstream = new Request(target.toString(), { method: request.method, headers: fwd });
  let res;
  try {
    res = env.EQAZYNA ? await env.EQAZYNA.fetch(upstream) : await fetch(upstream);
  } catch (e) {
    return deny(502, "Relay unavailable");
  }
  const h = new Headers(res.headers);
  for (const k of ["access-control-allow-origin", "access-control-allow-methods", "access-control-allow-headers", "vary", "set-cookie"]) h.delete(k);
  for (const [k, v] of Object.entries(headersOut)) if (!h.has(k)) h.set(k, v);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

/* Short-lived signed tile token in the page HTML (meta tag + fetch wrapper),
   so .pmtiles range requests still work when a proxy strips Referer,
   Origin and Sec-Fetch-Site. No cookie is set. */
async function withTileToken(response, env) {
  const ct = response.headers.get("content-type") || "";
  if (!response.body || !ct.includes("text/html")) return response;
  let token = "";
  try {
    token = await issueTileToken(env);
  } catch (e) {}
  if (!token) return response;
  const snippet =
    '<meta name="kzg-tile-token" content="' + token + '">' +
    "<script>(function(){try{var m=document.querySelector('meta[name=\"kzg-tile-token\"]');var t=m&&m.getAttribute('content');" +
    "if(!t||typeof window.fetch!=='function')return;var f=window.fetch;" +
    "window.fetch=function(input,init){try{var raw=typeof input==='string'?input:(input&&input.url)||String(input);" +
    "var u=new URL(raw,location.href);if(u.origin===location.origin&&/\\.pmtiles$/i.test(u.pathname)){" +
    "var base=(init&&init.headers)||(typeof Request!=='undefined'&&input instanceof Request?input.headers:undefined);" +
    "var h=new Headers(base||undefined);h.set('X-KZG-Token',t);init=Object.assign({},init||{});init.headers=h;}}" +
    "catch(e){}return f.call(this,input,init);};}catch(e){}})();</script>";
  const out = new HTMLRewriter()
    .on("head", { element(el) { el.append(snippet, { html: true }); } })
    .transform(response);
  const h = new Headers(out.headers);
  h.delete("Content-Length");
  h.delete("ETag");
  return new Response(out.body, { status: out.status, statusText: out.statusText, headers: h });
}

const app = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    const mode = env.SITE_MODE === "atlas" ? "atlas" : "public";
    const isAtlas = mode === "atlas";
    const secret = env.ATLAS_PASSWORD_HASH;
    const freshAuth = path.startsWith("/__admin") || path.startsWith("/__obs") || path.startsWith("/__auth") || path === "/account" || path === "/login";
    const session = isAtlas
      ? await getSession(request, env, {
          fresh: freshAuth,
          legacyCheck: async (exp, sig) => !!secret && safeEqual(sig, await hmac(secret, exp)),
        })
      : null;
    const indexable = isIndexable(request, isAtlas);
    const headersOut = baseHeaders(indexable);

    if (!isAtlas && url.hostname.toLowerCase() === "www.kzgeology.com" && (request.method === "GET" || request.method === "HEAD")) {
      return new Response(null, {
        status: 301,
        headers: { ...SECURITY, Location: "https://kzgeology.com" + path + url.search, "Cache-Control": "public, max-age=3600" },
      });
    }

    if (path === "/robots.txt") {
      const body = robotsBody(indexable);
      return new Response(body, {
        headers: { ...headersOut, "Cache-Control": "public, max-age=3600", "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    if (path === "/config.js") {
      const body = `window.ATLAS_SITE=${JSON.stringify({
        mode,
        turnstileSiteKey: env.TURNSTILE_SITE_KEY || "",
      })};`;
      return new Response(body, {
        headers: { ...headersOut, "Cache-Control": "private, max-age=300", "Content-Type": "text/javascript; charset=utf-8" },
      });
    }

    if (isAtlas && path === "/__auth/login" && request.method === "POST") {
      if (!secret) {
        let n = 0;
        try {
          n = (await loadStore(env, { fresh: true })).users.length;
        } catch (e) {}
        if (!n) return deny(503, "Atlas is not configured.");
      }
      if ((await loginFailCount(request, env)) >= LOGIN_FAIL_LIMIT) {
        const slotMs = LOGIN_FAIL_WINDOW * 1000;
        const nowMs = Date.now();
        const retryAfter = Math.max(1, Math.ceil((Math.floor(nowMs / slotMs) + 1) * slotMs / 1000) - Math.floor(nowMs / 1000));
        return loginPage("", 429, "", retryAfter);
      }
      let pw = "";
      let name = "";
      let next = "";
      try {
        const ct = request.headers.get("content-type") || "";
        if (ct.includes("application/x-www-form-urlencoded")) {
          const q = new URLSearchParams(await request.text());
          pw = q.get("password") || "";
          name = q.get("name") || "";
          next = q.get("next") || "";
        } else {
          const f = await request.formData();
          pw = String(f.get("password") || "");
          name = String(f.get("name") || "");
          next = String(f.get("next") || "");
        }
      } catch (e) {}
      const res = pw && pw.length <= 500 ? await attemptLogin(env, name, pw, async (p) => !!secret && (await checkPassword(p, secret))) : null;
      if (!res) {
        await rateLimit(request, env, "loginfail", LOGIN_FAIL_LIMIT, LOGIN_FAIL_WINDOW);
        await new Promise((r) => setTimeout(r, 800));
        return loginPage("Wrong name or password.", 401, next);
      }
      return new Response(null, {
        status: 303,
        headers: {
          ...SECURITY,
          ...NOINDEX,
          Location: (next && /^\/(?!\/)[^\s\r\n\0]*$/.test(next)) ? next : "/account",
          "Cache-Control": "no-store",
          "Set-Cookie": `${SESSION_COOKIE}=${res.token}; Path=/; Max-Age=${SESSION_MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
        },
      });
    }

    if (isAtlas && path === "/__auth/me") {
      if (!session) return jsonRes(401, { ok: false }, headersOut);
      return jsonRes(200, { ok: true, name: session.name, role: session.role }, { ...headersOut, "Cache-Control": "no-store" });
    }

    if (isAtlas && path === "/__auth/logout") {
      return new Response(null, {
        status: 303,
        headers: {
          ...SECURITY,
          ...NOINDEX,
          Location: "/login",
          "Cache-Control": "no-store",
          "Set-Cookie": `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`,
        },
      });
    }

    // Old panel page paths move to /account (page only; the /__admin/users API stays).
    if (path === "/__admin" || path === "/__admin/" || path === "/__obs/admin") {
      if (!isAtlas) return deny(404, "Not found");
      if (request.method !== "GET" && request.method !== "HEAD") return deny(405, "Method not allowed");
      return new Response(null, { status: 301, headers: { ...SECURITY, ...NOINDEX, Location: "/account" + url.search, "Cache-Control": "no-store" } });
    }

    if (path === "/login") {
      if (!isAtlas) return deny(404, "Not found");
      if (request.method !== "GET" && request.method !== "HEAD") return deny(405, "Method not allowed");
      if (session) return new Response(null, { status: 303, headers: { ...SECURITY, ...NOINDEX, Location: "/account", "Cache-Control": "no-store" } });
      const r = loginPage("");
      return new Response(r.body, { status: 200, headers: r.headers });
    }

    if (path === "/account") {
      if (!isAtlas) return deny(404, "Not found");
      if (request.method !== "GET" && request.method !== "HEAD") return deny(405, "Method not allowed");
      if (!session) return new Response(null, { status: 303, headers: { ...SECURITY, ...NOINDEX, Location: "/login", "Cache-Control": "no-store" } });
      return adminPage(session);
    }

    if (path === "/inbox" || path.startsWith("/inbox/")) {
      return deny(404, "Not found");
    }

    if (path === "/__donate") {
      if (request.method !== "POST") return deny(404, "Not found");
      if (isAtlas && !session) return deny(401, "Unauthorized");
      return handleDonate(request, env, isAtlas, headersOut);
    }

    if (path === "/__obs" || path.startsWith("/__obs/") || path === "/__admin" || path.startsWith("/__admin/")) {
      return handleObs(request, env, ctx, {
        ctx,
        isAtlas,
        session,
        headersOut,
        path,
        url,
        rateLimit,
        verifyTurnstile,
        refererAllowed,
        jsonRes,
        deny,
        cleanField,
        loginPage,
        publicDocs: PUBLIC_DOCS,
      });
    }

    if (path.startsWith("/files/")) {
      if (!isAtlas) return deny(404, "Not found");
      if (!session) return deny(401, "Unauthorized");
      if (request.method !== "GET" && request.method !== "HEAD") return deny(405, "Method not allowed");
      if (!refererAllowed(request, env)) return deny(403, "Forbidden");
      if (!(await rateLimit(request, env, "tiles", TILE_RATE_LIMIT))) return deny(429, "Too many requests");
      const key = extraKey(path);
      if (!key) return deny(404, "Not found");
      return serveR2(env, key, request, false);
    }

    // 1:200,000 explanatory notes, open to view and print. Only this folder is exempt from the PDF block.
    if (NOTE_PDF_RE.test(path)) {
      if (request.method !== "GET" && request.method !== "HEAD") return deny(405, "Method not allowed");
      if (!(await rateLimit(request, env, "data", DATA_RATE_LIMIT))) return deny(429, "Too many requests");
      if (!refererAllowed(request, env)) return deny(403, "Forbidden");
      if (isAtlas && !session) return deny(401, "Unauthorized");
      const noteKey = "public" + path;
      return serveNotePdf(env, ctx, noteKey, request, indexable);
    }

    const docKey = path.replace(/^\/+/, "");
    if (PUBLIC_DOCS.has(docKey)) {
      if (request.method !== "GET" && request.method !== "HEAD") return deny(405, "Method not allowed");
      return serveR2(env, docKey, request, indexable);
    }

    if (RAW_RE.test(path) || path.startsWith("/docs/")) {
      return deny(404, "Not found");
    }

    if (path === "/eqazyna" || path.startsWith("/eqazyna/")) {
      return handleEqazyna(request, env, url, headersOut);
    }

    if (path === "/basemap" || path.startsWith("/basemap/")) {
      return handleBasemap(request, env, headersOut);
    }

    const wantsData =
      path === "/maps.json" || path.startsWith("/data/") || path.startsWith("/tiles/");

    if (wantsData) {
      const limit = path.startsWith("/tiles/") ? TILE_RATE_LIMIT : DATA_RATE_LIMIT;
      const bucket = path.startsWith("/tiles/") ? "tiles" : "data";
      if (!(await rateLimit(request, env, bucket, limit))) return deny(429, "Too many requests");
      if (!refererAllowed(request, env)) return deny(403, "Forbidden");

      if (path.startsWith("/tiles/")) {
        if (isAtlas && !session) return deny(401, "Unauthorized");
        const key = path.slice("/tiles/".length).replace(/^\/+/, "");
        if (key.startsWith("digitized/")) {
          if (!isAtlas || !session) return deny(404, "Not found");
          if (request.method !== "GET" && request.method !== "HEAD") return deny(405, "Method not allowed");
          if (!DIGITIZED_RE.test(key)) return deny(404, "Not found");
          if (key.endsWith(".pmtiles") && request.method !== "HEAD" && !boundedRangeOk(request.headers.get("range"))) return bulkPolicyResponse();
          return serveR2(env, key, request, false);
        }
        const demMatch = DEM_TILE_RE.exec(key);
        if (demMatch) {
          return handleDemTile(request, env, Number(demMatch[1]), Number(demMatch[2]), Number(demMatch[3]), headersOut, ctx);
        }
        if (!TILE_RE.test(key)) return deny(404, "Not found");
        if (!isAtlas && key.endsWith(".pmtiles")) {
          const blocked = await checkPublicPmtiles(request, env);
          if (blocked) return blocked;
        }
        return serveR2(env, key, request, indexable);
      }

      if (path === "/maps.json") {
        if (isAtlas && !session) return deny(401, "Unauthorized");
        const obj = await env.TILES.get(r2MapsKey(isAtlas));
        if (!obj) return deny(404, "Not found");
        const raw = await obj.text();
        let data;
        try {
          data = JSON.parse(raw);
        } catch (e) {
          return deny(500, "Catalog error");
        }
        if (!isAtlas || !session) data = filterMaps(data);
        return new Response(JSON.stringify(data), {
          headers: {
            ...headersOut,
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": cacheFor("maps.json"),
          },
        });
      }

      // 1:200,000 sheet catalog with explanatory note links, shipped with the Worker assets.
      if (path === "/data/geo200-pilot/sheets.json") {
        if (request.method !== "GET" && request.method !== "HEAD") return deny(405, "Method not allowed");
        if (!(await rateLimit(request, env, "data", DATA_RATE_LIMIT))) return deny(429, "Too many requests");
        if (!refererAllowed(request, env)) return deny(403, "Forbidden");
        if (isAtlas && !session) return deny(401, "Unauthorized");
        const assetUrl = new URL(request.url);
        assetUrl.pathname = NOTE_FILES_DIR + "geo200-sheets.json";
        assetUrl.search = "";
        const res = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: request.method }));
        if (res.ok) {
          const h = new Headers(res.headers);
          for (const [k, v] of Object.entries(headersOut)) if (!h.has(k)) h.set(k, v);
          h.delete("set-cookie");
          h.delete("etag");
          h.set("Content-Type", "application/json; charset=utf-8");
          h.set("Cache-Control", "private, max-age=86400");
          return new Response(request.method === "HEAD" ? null : res.body, { status: 200, headers: h });
        }
      }

      // Blocks opened for exploration license applications on 22 Dec 2026, shipped with the Worker assets.
      if (path === "/data/process/dec-clusters.json" || path === "/data/process/dec-cells.json") {
        if (request.method !== "GET" && request.method !== "HEAD") return deny(405, "Method not allowed");
        if (!(await rateLimit(request, env, "data", DATA_RATE_LIMIT))) return deny(429, "Too many requests");
        if (!refererAllowed(request, env)) return deny(403, "Forbidden");
        if (isAtlas && !session) return deny(401, "Unauthorized");
        const assetUrl = new URL(request.url);
        assetUrl.pathname = "/docs/process-dec/" + path.slice("/data/process/".length);
        assetUrl.search = "";
        const res = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: request.method }));
        if (res.ok) {
          const h = new Headers(res.headers);
          for (const [k, v] of Object.entries(headersOut)) if (!h.has(k)) h.set(k, v);
          h.delete("set-cookie");
          h.delete("etag");
          h.set("Content-Type", "application/json; charset=utf-8");
          h.set("Cache-Control", "private, max-age=86400");
          return new Response(request.method === "HEAD" ? null : res.body, { status: 200, headers: h });
        }
        return deny(404, "Not found");
      }

      if (path.startsWith("/data/")) {
        const key = path.replace(/^\/+/, "");
        if (!DATA_RE.test(key) || key.includes("..")) return deny(404, "Not found");
        if (isPaleoPath(key)) {
          if (!isAtlas || !session) return deny(403, "Forbidden");
        } else if (isAtlas && !session) {
          return deny(401, "Unauthorized");
        }
        return serveR2(env, r2DataKey(key), request, indexable, key);
      }
    }

    if (!isAtlas) {
      const seo = await seoRoute(request, env, ctx, path);
      if (seo) {
        const h = new Headers(seo.headers);
        for (const [k, v] of Object.entries(headersOut)) if (!h.has(k)) h.set(k, v);
        if (indexable) h.delete("X-Robots-Tag");
        return new Response(seo.body, { status: seo.status, headers: h });
      }
    }

    const isPublicIcon =
      path === "/favicon.ico" ||
      path === "/favicon-32.png" ||
      path === "/icon-48.png" ||
      path === "/icon-96.png" ||
      path === "/icon-192.png" ||
      path === "/icon-512.png" ||
      path === "/apple-touch-icon.png";

    if (isAtlas && !session && !isPublicIcon) {
      if (request.method === "GET" || request.method === "HEAD") {
        const accept0 = request.headers.get("accept") || "";
        if (accept0.includes("text/html") || path === "/" || path.endsWith(".html")) {
          return new Response(null, { status: 303, headers: { ...SECURITY, ...NOINDEX, Location: "/login", "Cache-Control": "no-store" } });
        }
      }
      return deny(401, "Unauthorized");
    }

    if (request.method !== "GET" && request.method !== "HEAD") return deny(405, "Method not allowed");
    if (!isAtlas && request.method === "GET" && (path === "/" || isSitePage(path))) {
      const res = await renderSpa(env, request, path, "en");
      const h = new Headers(res.headers);
      for (const [k, v] of Object.entries(headersOut)) h.set(k, v);
      if (indexable) h.delete("X-Robots-Tag");
      h.delete("Content-Length");
      h.delete("ETag");
      h.set("Content-Type", "text/html; charset=utf-8");
      h.set("Cache-Control", "public, max-age=0, must-revalidate");
      return new Response(res.body, { status: res.status, headers: h });
    }
    const assetReq = isSitePage(path)
      ? new Request(new URL("/", request.url), request)
      : request;
    const asset = await env.ASSETS.fetch(assetReq);
    if (asset.status === 404) {
      const accept = request.headers.get("accept") || "";
      const seg = path.split("/").pop() || "";
      const noExt = !/\.[A-Za-z0-9]+$/.test(seg);
      if (accept.includes("text/html") || noExt) {
        return new Response(request.method === "HEAD" ? null : notFoundHtml(), {
          status: 404,
          headers: { ...SECURITY, ...NOINDEX, "Cache-Control": "no-store", "Content-Type": "text/html; charset=utf-8" },
        });
      }
    }
    const headers = new Headers(asset.headers);
    for (const [k, v] of Object.entries(headersOut)) headers.set(k, v);
    if (indexable) headers.delete("X-Robots-Tag");
    if (indexable && GAME_PAGES.has(path)) headers.set("X-Robots-Tag", "noindex, follow");
    const typeKey = path === "/" || isSitePage(path) ? "index.html" : path;
    const mapped = contentType(typeKey);
    if (mapped) headers.set("Content-Type", mapped);
    if (path === "/" || path.endsWith(".html") || path === "/driller" || path === "/game" || path === "/strata" || isSitePage(path)) {
      headers.set("Cache-Control", "private, max-age=0, must-revalidate");
    } else if (url.searchParams.has("v") && /\.(js|css|png|webp|svg|json|woff2)$/i.test(path)) {
      headers.set("Cache-Control", "public, max-age=31536000, immutable");
    }
    const status = isSitePage(path) ? 200 : asset.status;
    return new Response(asset.body, { status, headers });
  },
};

export default {
  async fetch(request, env, ctx) {
    const res = await app.fetch(request, env, ctx);
    if (request.method !== "GET") return res;
    return withTileToken(res, env);
  },
};
