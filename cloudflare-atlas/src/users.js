// Per-person logins and roles for the atlas. Storage: R2 (env.TILES) under users/.
const enc = new TextEncoder();
export const ROLES = ["admin", "moderator", "downloader"];
export const COOKIE = "atlas_session";
export const MAX_AGE = 60 * 60 * 24 * 30;
const STORE_KEY = "users/store.json";
const DL_PREFIX = "users/dl/";
const PBKDF2_ITER = 100000; // Workers max
const CACHE_MS = 5000;
const KINDS = new Set(["tif", "pmtiles", "geojson", "json", "other"]);

class UserError extends Error {
  constructor(status, msg) {
    super(msg);
    this.status = status;
  }
}

function b64u(buf) {
  const u = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function unb64u(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
function randB64u(n) {
  return b64u(crypto.getRandomValues(new Uint8Array(n)));
}
function randHex(n) {
  return [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a.charCodeAt(i % (a.length || 1)) || 0) ^ (b.charCodeAt(i % (b.length || 1)) || 0);
  }
  return diff === 0;
}
function getCookie(req, name) {
  const h = req.headers.get("cookie") || "";
  for (const part of h.split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i) === name) return part.slice(i + 1);
  }
  return null;
}

// ---- passwords -------------------------------------------------------------
async function derive(pw, salt, iter) {
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, key, 256);
}
function cleanPw(pw) {
  return String(pw == null ? "" : pw).normalize("NFC").trim();
}
export async function hashPassword(pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const bits = await derive(cleanPw(pw), salt, PBKDF2_ITER);
  return "pbkdf2$" + PBKDF2_ITER + "$" + b64u(salt) + "$" + b64u(bits);
}
export async function verifyHash(pw, stored) {
  const [alg, iter, salt, hash] = String(stored || "").trim().split("$");
  if (alg !== "pbkdf2" || !iter || !salt || !hash) return false;
  const bits = await derive(cleanPw(pw), unb64u(salt), Number(iter));
  return safeEqual(b64u(bits), hash);
}
export async function dummyVerify() {
  await derive("dummy-password", new Uint8Array(16), PBKDF2_ITER);
}

// ---- names, status ---------------------------------------------------------
export function normName(name) {
  return String(name == null ? "" : name).normalize("NFC").trim().toLowerCase();
}
function isExpired(u) {
  if (!u.expires) return false;
  const t = Date.parse(u.expires + "T00:00:00Z");
  return Number.isFinite(t) && Date.now() >= t + 86400000;
}
export function userStatus(u) {
  if (u.disabled) return "disabled";
  if (isExpired(u)) return "expired";
  return "active";
}
// ---- reversible copy for the admin reveal (AES-GCM, key = USERS_ENC_KEY) ----
async function encKey(env) {
  const k = String(env.USERS_ENC_KEY || "").trim();
  if (!k) return null;
  const raw = await crypto.subtle.digest("SHA-256", enc.encode(k));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}
const PW_AAD = enc.encode("atlas-user-pw-v1");
async function encryptPw(env, pw) {
  try {
    const key = await encKey(env);
    if (!key) return null;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: PW_AAD }, key, enc.encode(cleanPw(pw)));
    return { v: 1, iv: b64u(iv), ct: b64u(ct) };
  } catch (e) {
    return null;
  }
}
async function decryptPw(env, e2) {
  const key = await encKey(env);
  if (!key) throw new UserError(503, "Password reveal is not configured");
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64u(e2.iv), additionalData: PW_AAD }, key, unb64u(e2.ct));
  return new TextDecoder().decode(pt);
}

export function publicUser(u) {

  return {
    id: u.id,
    name: u.name,
    role: u.role,
    created: u.created,
    lastLogin: u.lastLogin || null,
    expires: u.expires || null,
    disabled: !!u.disabled,
    status: userStatus(u),
    hasPw: !!(u.enc && u.enc.iv && u.enc.ct),
  };
}
export function activeAdminCount(store, excludeId) {
  return store.users.filter((u) => u.role === "admin" && u.id !== excludeId && userStatus(u) === "active").length;
}

// ---- store -----------------------------------------------------------------
let cache = null;
function defaultStore() {
  return { v: 1, sessionKey: "", sharedDisabled: false, sharedEpoch: 0, users: [] };
}
async function readRaw(env) {
  const o = await env.TILES.get(STORE_KEY);
  if (!o) return { store: null, etag: null };
  const store = JSON.parse(await o.text());
  if (!store || !Array.isArray(store.users)) throw new Error("bad store");
  return { store, etag: o.etag };
}
export async function loadStore(env, { fresh } = {}) {
  if (!fresh && cache && Date.now() - cache.at < CACHE_MS) return cache.store;
  const { store } = await readRaw(env);
  const s = store || defaultStore();
  cache = { at: Date.now(), store: s };
  return s;
}
// fn mutates the store and returns a value; throw UserError to abort. Creates the store (and its session key) on first use.
export async function mutateStore(env, fn) {
  for (let i = 0; i < 6; i++) {
    const { store, etag } = await readRaw(env);
    const s = store || defaultStore();
    if (!s.sessionKey) s.sessionKey = randB64u(32);
    const result = await fn(s);
    const onlyIf = etag ? { etagMatches: etag } : { etagDoesNotMatch: "*" };
    const put = await env.TILES.put(STORE_KEY, JSON.stringify(s), {
      onlyIf,
      httpMetadata: { contentType: "application/json" },
    });
    if (put) {
      cache = null;
      return { result, store: s };
    }
  }
  throw new UserError(503, "Busy, try again");
}

// ---- sessions --------------------------------------------------------------
async function sign(env, store, msg) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode("atlas-session-v2:" + (env.ATLAS_PASSWORD_HASH || "") + ":" + store.sessionKey),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return b64u(await crypto.subtle.sign("HMAC", key, enc.encode(msg)));
}
export async function issueToken(env, store, { uid, role, pwv }) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const sig = await sign(env, store, "v2|" + uid + "|" + role + "|" + pwv + "|" + exp);
  return { token: "v2." + uid + "." + role + "." + pwv + "." + exp + "." + sig, exp };
}
const LEGACY = { uid: "legacy", name: "Shared password", role: "admin", legacy: true };

// Role and validity always come from the current store, never from the token.
export async function getSession(request, env, { fresh, legacyCheck } = {}) {
  const v = getCookie(request, COOKIE);
  if (!v) return null;
  const now = Math.floor(Date.now() / 1000);
  const p = v.split(".");
  try {
    if (p[0] === "v2") {
      if (p.length !== 6) return null;
      const [, uid, role, pwv, exp, sig] = p;
      if (!/^[a-z0-9]{1,32}$/.test(uid) || !/^[a-z]{1,16}$/.test(role) || !/^\d{1,9}$/.test(pwv) || !/^\d{1,12}$/.test(exp)) return null;
      if (Number(exp) < now) return null;
      const store = await loadStore(env, { fresh });
      if (!store.sessionKey) return null;
      if (!safeEqual(sig, await sign(env, store, "v2|" + uid + "|" + role + "|" + pwv + "|" + exp))) return null;
      if (uid === "legacy") {
        if (store.sharedDisabled || pwv !== String(store.sharedEpoch)) return null;
        return { ...LEGACY };
      }
      const u = store.users.find((x) => x.id === uid);
      if (!u || userStatus(u) !== "active" || String(u.pwv) !== pwv) return null;
      return { uid: u.id, name: u.name, role: u.role, legacy: false };
    }
    // old format from before roles: exp.sig, valid only while the shared password was never disabled
    if (p.length !== 2 || !legacyCheck) return null;
    const [exp, sig] = p;
    if (!/^\d{1,12}$/.test(exp) || Number(exp) < now) return null;
    if (!(await legacyCheck(exp, sig))) return null;
    const store = await loadStore(env, { fresh });
    if (store.sharedDisabled || store.sharedEpoch !== 0) return null;
    return { ...LEGACY };
  } catch (e) {
    return null;
  }
}

// Returns {token, exp} or null. legacyPwOk(pw) checks the shared password.
export async function attemptLogin(env, name, pw, legacyPwOk) {
  let store;
  try {
    store = await loadStore(env, { fresh: true });
  } catch (e) {
    return null;
  }
  const key = normName(name);
  const u = key ? store.users.find((x) => x.nameKey === key) : null;
  if (u) {
    const good = await verifyHash(pw, u.hash);
    if (good && userStatus(u) === "active") {
      try {
        const { result, store: s } = await mutateStore(env, (st) => {
          const uu = st.users.find((x) => x.id === u.id);
          if (!uu || userStatus(uu) !== "active") throw new UserError(401, "no");
          uu.lastLogin = new Date().toISOString();
          return { uid: uu.id, role: uu.role, pwv: String(uu.pwv) };
        });
        return await issueToken(env, s, result);
      } catch (e) {
        return null;
      }
    }
  } else if (key) {
    await dummyVerify();
  }
  if (!store.sharedDisabled && (await legacyPwOk(pw))) {
    try {
      const { result, store: s } = await mutateStore(env, (st) => {
        if (st.sharedDisabled) throw new UserError(401, "no");
        return { uid: "legacy", role: "admin", pwv: String(st.sharedEpoch) };
      });
      return await issueToken(env, s, result);
    } catch (e) {
      return null;
    }
  }
  return null;
}

// ---- download log ----------------------------------------------------------
export async function logDownload(env, session, item, kind, items) {
  const k = KINDS.has(kind) ? kind : "other";
  const rec = { user: session.name, role: session.role, item: String(item || "").slice(0, 120), kind: k, t: new Date().toISOString() };
  if (Array.isArray(items) && items.length > 1) rec.items = items.slice(0, 1000).map((x) => String(x).slice(0, 120));
  const key = DL_PREFIX + String(9999999999999 - Date.now()).padStart(13, "0") + "-" + randHex(4) + ".json";
  await env.TILES.put(key, JSON.stringify(rec), { httpMetadata: { contentType: "application/json" } });
  if (Math.random() < 0.05) {
    const l = await env.TILES.list({ prefix: DL_PREFIX, limit: 1000 });
    const extra = l.objects.slice(300).map((o) => o.key);
    if (extra.length) await env.TILES.delete(extra);
  }
}
export async function listDownloads(env, n = 50) {
  const l = await env.TILES.list({ prefix: DL_PREFIX, limit: n });
  const rows = await Promise.all(
    l.objects.map(async (o) => {
      try {
        const g = await env.TILES.get(o.key);
        return g ? JSON.parse(await g.text()) : null;
      } catch (e) {
        return null;
      }
    })
  );
  return rows.filter(Boolean);
}

// ---- admin API -------------------------------------------------------------
function validName(raw) {
  const name = String(raw == null ? "" : raw).normalize("NFC").trim();
  if (name.length < 2 || name.length > 40 || /[\u0000-\u001f\u007f]/.test(name)) throw new UserError(400, "Name must be 2 to 40 characters");
  return name;
}
function validPw(pw) {
  const p = cleanPw(pw);
  if (p.length < 8) throw new UserError(400, "Password must be at least 8 characters");
  if (p.length > 200) throw new UserError(400, "Password too long");
  return p;
}
function validRole(r) {
  if (!ROLES.includes(r)) throw new UserError(400, "Bad role");
  return r;
}
function validDate(d) {
  if (d == null || d === "") return null;
  if (typeof d !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(d) || !Number.isFinite(Date.parse(d + "T00:00:00Z"))) throw new UserError(400, "Bad date");
  return d;
}
function guardLockout(s) {
  if (s.sharedDisabled && activeAdminCount(s) === 0) throw new UserError(409, "Keep at least one active admin");
}

export async function handleUsersApi(request, env, opts, session) {
  const { jsonRes, headersOut, path } = opts;
  const forbid = () => jsonRes(403, { ok: false, error: "Forbidden" }, headersOut);
  if (!session) return jsonRes(401, { ok: false, error: "Unauthorized" }, headersOut);
  if (session.role !== "admin") return forbid();
  const sub = path.replace(/^\/__admin\/users\/?/, "");

  if (sub === "") {
    if (request.method !== "GET") return jsonRes(405, { ok: false, error: "Method not allowed" }, headersOut);
    const store = await loadStore(env, { fresh: true });
    const downloads = await listDownloads(env, 50);
    return jsonRes(
      200,
      {
        ok: true,
        users: store.users.map(publicUser),
        shared: { enabled: !store.sharedDisabled },
        downloads,
        me: { id: session.uid, name: session.name, role: session.role, legacy: !!session.legacy },
      },
      headersOut
    );
  }

  if (request.method !== "POST") return jsonRes(405, { ok: false, error: "Method not allowed" }, headersOut);
  const origin = request.headers.get("origin");
  if (origin) {
    let oh = "";
    try {
      oh = new URL(origin).host;
    } catch (e) {}
    if (oh !== new URL(request.url).host) return forbid();
  }
  if (!(request.headers.get("content-type") || "").includes("application/json")) return jsonRes(415, { ok: false, error: "JSON only" }, headersOut);
  let body;
  try {
    const text = await request.text();
    if (text.length > 20000) throw new Error("big");
    body = JSON.parse(text);
  } catch (e) {
    return jsonRes(400, { ok: false, error: "Bad request" }, headersOut);
  }
  if (!body || typeof body !== "object") return jsonRes(400, { ok: false, error: "Bad request" }, headersOut);

  try {
    if (sub === "create") {
      const name = validName(body.name);
      const pw = validPw(body.password);
      const role = validRole(body.role);
      const expires = validDate(body.expires);
      const hash = await hashPassword(pw);
      const encCopy = await encryptPw(env, pw);
      const { result } = await mutateStore(env, (s) => {
        const nameKey = normName(name);
        if (s.users.some((u) => u.nameKey === nameKey)) throw new UserError(409, "Name already used");
        const u = { id: randHex(16), name, nameKey, role, hash, enc: encCopy, pwv: 1, created: new Date().toISOString(), lastLogin: null, expires, disabled: false };
        s.users.push(u);
        return publicUser(u);
      });
      return jsonRes(200, { ok: true, user: result }, headersOut);
    }
    if (sub === "update") {
      const id = String(body.id || "");
      const newHash = body.password !== undefined ? await hashPassword(validPw(body.password)) : null;
      const newEnc = newHash ? await encryptPw(env, body.password) : null;
      const role = body.role !== undefined ? validRole(body.role) : null;
      const expires = body.expires !== undefined ? validDate(body.expires) : undefined;
      if (body.disabled !== undefined && typeof body.disabled !== "boolean") throw new UserError(400, "Bad request");
      const { result } = await mutateStore(env, (s) => {
        const u = s.users.find((x) => x.id === id);
        if (!u) throw new UserError(404, "Not found");
        if (role) u.role = role;
        if (typeof body.disabled === "boolean") u.disabled = body.disabled;
        if (expires !== undefined) u.expires = expires;
        if (newHash) {
          u.hash = newHash;
          if (newEnc) u.enc = newEnc;
          else delete u.enc;
          u.pwv = Number(u.pwv || 1) + 1;
        }
        guardLockout(s);
        return publicUser(u);
      });
      return jsonRes(200, { ok: true, user: result }, headersOut);
    }
    if (sub === "delete") {
      const id = String(body.id || "");
      await mutateStore(env, (s) => {
        const i = s.users.findIndex((x) => x.id === id);
        if (i < 0) throw new UserError(404, "Not found");
        s.users.splice(i, 1);
        guardLockout(s);
      });
      return jsonRes(200, { ok: true }, headersOut);
    }
    if (sub === "reveal") {
      const id = String(body.id || "");
      const store = await loadStore(env, { fresh: true });
      const u = store.users.find((x) => x.id === id);
      if (!u) throw new UserError(404, "Not found");
      if (!u.enc || !u.enc.iv || !u.enc.ct) throw new UserError(404, "reset to view");
      let password;
      try {
        password = await decryptPw(env, u.enc);
      } catch (e) {
        if (e instanceof UserError) throw e;
        throw new UserError(500, "Could not read password");
      }
      return jsonRes(200, { ok: true, password }, { ...headersOut, "Cache-Control": "no-store" });
    }
    if (sub === "shared") {

      if (session.legacy) return forbid(); // only a named admin can change the shared password switch
      if (typeof body.disabled !== "boolean") throw new UserError(400, "Bad request");
      await mutateStore(env, (s) => {
        if (body.disabled) {
          if (activeAdminCount(s) === 0) throw new UserError(409, "Add an admin user first");
          if (!s.sharedDisabled) s.sharedEpoch = Number(s.sharedEpoch || 0) + 1;
          s.sharedDisabled = true;
        } else {
          s.sharedDisabled = false;
        }
      });
      return jsonRes(200, { ok: true, shared: { enabled: !body.disabled } }, headersOut);
    }
  } catch (e) {
    if (e instanceof UserError) return jsonRes(e.status, { ok: false, error: e.message }, headersOut);
    return jsonRes(500, { ok: false, error: "Server error" }, headersOut);
  }
  return jsonRes(404, { ok: false, error: "Not found" }, headersOut);
}
