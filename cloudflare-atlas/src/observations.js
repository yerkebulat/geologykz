/* Public field-photo observations plus the private atlas approve/reject page.
   Pending records live under observations/pending/ and are never reachable by
   the public /data/ route. Approved photos and the public catalog live under
   public/data/observations/. */

const OBS_TYPES = new Set(["outcrop", "pit", "ore", "waste", "fault", "contact", "fold", "core", "other"]);
const OBS_COLORS = {
  outcrop: "#8a7a62",
  pit: "#6a6e56",
  ore: "#8a4a32",
  waste: "#7a6a5a",
  fault: "#4a5c70",
  contact: "#5a6e5a",
  fold: "#6a5a78",
  core: "#3d5c5a",
  other: "#6a6864",
};

const OBS_MAX_BYTES = 20 * 1024 * 1024; // whole request cap
const OBS_PHOTO_MAX = 2.5 * 1024 * 1024; // per photo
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
  const { isAtlas, session, headersOut, rateLimit, verifyTurnstile, refererAllowed, jsonRes, cleanField } = opts;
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
  if (photos.length > 12) return jsonRes(400, { ok: false, error: "Please add no more than 12 photos." }, headersOut);

  let dims = [];
  try {
    const parsed = JSON.parse(String(form.get("dims") || "") || "[]");
    if (Array.isArray(parsed)) dims = parsed;
  } catch (e) {}

  const stored = [];
  for (let i = 0; i < photos.length; i++) {
    const f = photos[i];
    if (f.size > OBS_PHOTO_MAX) {
      return jsonRes(413, { ok: false, error: "Each photo must be 2.5 MB or smaller." }, headersOut);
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
  const photoMeta = [];
  try {
    for (let i = 0; i < stored.length; i++) {
      const s = stored[i];
      const name = i + "." + s.ext;
      const key = PENDING_PREFIX + id + "/" + name;
      await env.TILES.put(key, s.bytes, { httpMetadata: { contentType: photoType(name) } });
      photoMeta.push({ n: i, name, w: s.w, h: s.h });
    }
    const place = { id, name, typ, lat, lon, observations, interpretation, person, contact, at, photos: photoMeta };
    await env.TILES.put(PENDING_PREFIX + id + "/place.json", JSON.stringify(place, null, 2), {
      httpMetadata: { contentType: "application/json" },
    });
  } catch (e) {
    return jsonRes(500, { ok: false, error: "Could not store the submission. Please try again." }, headersOut);
  }
  return jsonRes(200, { ok: true }, headersOut);
}

async function listPending(env) {
  const keys = await listPrefix(env, PENDING_PREFIX);
  const places = [];
  for (const key of keys) {
    if (!key.endsWith("/place.json")) continue;
    try {
      const obj = await env.TILES.get(key);
      const j = JSON.parse(await obj.text());
      j.photos = (j.photos || []).map((p) => ({
        n: p.n,
        url: "/__obs/pending-photo?id=" + encodeURIComponent(j.id) + "&n=" + encodeURIComponent(String(p.n)),
      }));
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

async function readId(request) {
  const ct = request.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    try {
      return String((await request.json()).id || "");
    } catch (e) {
      return "";
    }
  }
  try {
    const f = await request.formData();
    return String(f.get("id") || "");
  } catch (e) {
    return "";
  }
}

async function approve(request, env, opts) {
  const { jsonRes, headersOut } = opts;
  const id = (await readId(request)).trim();
  if (!/^[A-Za-z0-9_-]{6,40}$/.test(id)) return jsonRes(400, { ok: false, error: "Bad id" }, headersOut);
  const place = await readPlace(env, id);
  if (!place) return jsonRes(404, { ok: false, error: "Not found" }, headersOut);

  const publicPhotos = [];
  for (const p of place.photos || []) {
    if (!p || !p.name) continue;
    const obj = await env.TILES.get(PENDING_PREFIX + id + "/" + p.name);
    if (!obj) continue;
    const pubKey = PUBLIC_PHOTO_PREFIX + id + "/" + p.name;
    await env.TILES.put(pubKey, obj.body, { httpMetadata: { contentType: photoType(p.name) } });
    publicPhotos.push({
      src: "/data/observations/" + id + "/" + p.name,
      w: p.w || null,
      h: p.h || null,
    });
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
      c: OBS_COLORS[place.typ] || "#6a6864",
    },
  };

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
.photos img{width:120px;height:90px;object-fit:cover;border-radius:8px;border:1px solid #e7e5e4;background:#f5f5f4}
.actions{display:flex;gap:8px;margin-top:12px}
button{font:inherit;font-size:13px;padding:7px 14px;border-radius:9px;border:1px solid #e7e5e4;background:#fff;cursor:pointer}
.approve{border-color:#1c1917;background:#1c1917;color:#fff}
.reject{border-color:#b91c1c;color:#b91c1c}
button:disabled{opacity:.5;cursor:default}
.err{color:#b91c1c;font-size:13px;margin:8px 0 0}
.empty{color:#78716c}
</style></head><body><div class="wrap">
<h1>Pending observations</h1><p class="sub">Approve to publish on the public map, or reject to discard.</p>
<div id="list"><p class="empty">Loading...</p></div>
</div>
<script>
(function(){
  var list=document.getElementById('list');
  function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function load(){
    fetch('/__obs/pending',{credentials:'same-origin'}).then(function(r){return r.json();}).then(function(d){
      var places=d.places||[];
      if(!places.length){list.innerHTML='<p class="empty">No pending places.</p>';return;}
      list.innerHTML=places.map(function(p){
        var photos=(p.photos||[]).map(function(ph){
          return '<img src="'+esc(ph.url)+'" alt="" loading="lazy">';
        }).join('');
        return '<div class="place" data-id="'+esc(p.id)+'">'+
          '<h2><span class="sw" style="background:#6a6864"></span>'+esc(p.n)+'</h2>'+
          '<p class="meta">'+esc(p.typ)+' &middot; '+esc(p.person)+' &middot; '+esc(p.at)+' &middot; '+Number(p.lat).toFixed(5)+', '+Number(p.lon).toFixed(5)+'</p>'+
          '<div class="field"><div class="label">Observations</div><div class="body">'+esc(p.observations)+'</div></div>'+
          (p.interpretation?'<div class="field"><div class="label">Interpretation</div><div class="body interp">'+esc(p.interpretation)+'</div></div>':'')+
          (p.contact?'<div class="field"><div class="label">Contact</div><div class="body">'+esc(p.contact)+'</div></div>':'')+
          (photos?'<div class="photos">'+photos+'</div>':'')+
          '<div class="actions"><button class="approve" data-act="approve">Approve</button><button class="reject" data-act="reject">Reject</button></div>'+
          '<p class="err" hidden></p>'+
        '</div>';
      }).join('');
    }).catch(function(){list.innerHTML='<p class="err">Could not load pending places.</p>';});
  }
  function act(id,action,btn,errEl){
    btn.disabled=true;
    fetch('/__obs/'+action,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:id})})
      .then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j};});})
      .then(function(res){
        if(res.ok&&res.j&&res.j.ok){load();return;}
        errEl.hidden=false;errEl.textContent=(res.j&&res.j.error)||'Failed.';btn.disabled=false;
      }).catch(function(){errEl.hidden=false;errEl.textContent='Failed.';btn.disabled=false;});
  }
  list.addEventListener('click',function(e){
    var b=e.target.closest('button[data-act]');if(!b)return;
    var place=b.closest('.place');var errEl=place.querySelector('.err');
    act(place.getAttribute('data-id'),b.getAttribute('data-act'),b,errEl);
  });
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

  if (path === "/__obs/approve") {
    if (!isAtlas) return opts.deny(404, "Not found");
    if (!session) return opts.deny(401, "Unauthorized");
    if (method !== "POST") return opts.deny(405, "Method not allowed");
    return approve(request, env, opts);
  }

  if (path === "/__obs/reject") {
    if (!isAtlas) return opts.deny(404, "Not found");
    if (!session) return opts.deny(401, "Unauthorized");
    if (method !== "POST") return opts.deny(405, "Method not allowed");
    return reject(request, env, opts);
  }

  return opts.deny(404, "Not found");
}
