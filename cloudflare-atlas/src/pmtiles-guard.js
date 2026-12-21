/* Public-site guard for PMTiles archives.
   The map viewer (PMTiles JS) only ever asks for bounded byte ranges:
   bytes=0-16383 for the header and root directory, then single directory,
   metadata or tile reads. Across all 537 public archives the largest single
   read is about 47 KB, so a 512 KB cap leaves a wide margin.
   Full-file, open-ended and multi-range requests, and requests that do not
   come from the kzgeology.com page, are refused with the site policy.

   Some corporate proxies strip Referer, Origin and Sec-Fetch-Site. For those
   browsers the page HTML carries a short-lived HMAC-signed token (no cookie)
   that the page sends as the X-KZG-Token header on .pmtiles requests. A valid
   token stands in for the site context only; the Range rules are unchanged. */

export const PMTILES_MAX_RANGE_BYTES = 512 * 1024;

export const BULK_POLICY_MESSAGE =
  "Bulk or automated downloading of map archives is not permitted on kzgeology.com. " +
  "The source code is open and maps are free to view and print in the browser, but batch downloading of tiles or PMTiles archives violates site policy.\n";

const PUBLIC_ORIGIN = "https://kzgeology.com";

export function bulkPolicyResponse() {
  return new Response(BULK_POLICY_MESSAGE, {
    status: 403,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "noindex, noarchive",
      "Cache-Control": "no-store",
      "Referrer-Policy": "same-origin",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/* True when the request carries a browser context of the kzgeology.com page.
   Browsers send Referer (Referrer-Policy: same-origin) and Sec-Fetch-Site on
   same-origin fetch(); bare scripts usually send neither. */
export function fromPublicSite(headers) {
  const referer = headers.get("referer") || "";
  if (referer === PUBLIC_ORIGIN || referer.startsWith(PUBLIC_ORIGIN + "/")) return true;
  if ((headers.get("origin") || "") === PUBLIC_ORIGIN) return true;
  if ((headers.get("sec-fetch-site") || "").toLowerCase() === "same-origin") return true;
  return false;
}

/* True for a single bounded range bytes=start-end within the size cap. */
export function boundedRangeOk(rangeHeader, maxBytes = PMTILES_MAX_RANGE_BYTES) {
  if (!rangeHeader) return false;
  const m = /^bytes=(\d{1,16})-(\d{1,16})$/.exec(rangeHeader.trim());
  if (!m) return false;
  const start = Number(m[1]);
  const end = Number(m[2]);
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end)) return false;
  if (end < start) return false;
  return end - start + 1 <= maxBytes;
}

export const TILE_TOKEN_HEADER = "x-kzg-token";
export const TILE_TOKEN_TTL_S = 12 * 60 * 60;
const TILE_TOKEN_SKEW_S = 5 * 60;
const te = new TextEncoder();

function b64u(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a.charCodeAt(i % a.length) || 0) ^ (b.charCodeAt(i % b.length) || 0);
  }
  return diff === 0;
}

/* Signing key: an optional dedicated TILE_TOKEN_SECRET, otherwise derived from
   the Turnstile secret that is already set on the Worker. Never sent out. */
function tokenSecret(env) {
  return (env && (env.TILE_TOKEN_SECRET || env.TURNSTILE_SECRET)) || "";
}

async function sign(secret, msg) {
  const key = await crypto.subtle.importKey(
    "raw",
    te.encode("kzgeology-pmtiles-token-v1:" + secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return b64u(await crypto.subtle.sign("HMAC", key, te.encode(msg)));
}

/* Token format: <expiry unix seconds>.<signature>. Empty string when no secret. */
export async function issueTileToken(env, nowS = Math.floor(Date.now() / 1000)) {
  const secret = tokenSecret(env);
  if (!secret) return "";
  const exp = String(nowS + TILE_TOKEN_TTL_S);
  return exp + "." + (await sign(secret, "pmtiles:" + exp));
}

export async function verifyTileToken(token, env, nowS = Math.floor(Date.now() / 1000)) {
  const secret = tokenSecret(env);
  if (!secret || typeof token !== "string" || token.length > 120) return false;
  const m = /^(\d{10})\.([A-Za-z0-9_-]{43})$/.exec(token.trim());
  if (!m) return false;
  const exp = Number(m[1]);
  if (exp < nowS || exp > nowS + TILE_TOKEN_TTL_S + TILE_TOKEN_SKEW_S) return false;
  return safeEqual(m[2], await sign(secret, "pmtiles:" + m[1]));
}

/* Returns null when the public PMTiles request may be served, otherwise a 403 policy response. */
export async function checkPublicPmtiles(request, env) {
  if (request.method !== "GET") return bulkPolicyResponse();
  if (!boundedRangeOk(request.headers.get("range"))) return bulkPolicyResponse();
  if (fromPublicSite(request.headers)) return null;
  if (await verifyTileToken(request.headers.get(TILE_TOKEN_HEADER) || "", env)) return null;
  return bulkPolicyResponse();
}
