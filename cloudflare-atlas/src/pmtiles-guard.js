/* Public-site guard for PMTiles archives.
   The map viewer (PMTiles JS) only ever asks for bounded byte ranges:
   bytes=0-16383 for the header and root directory, then single directory,
   metadata or tile reads. Across all 537 public archives the largest single
   read is about 47 KB, so a 512 KB cap leaves a wide margin.
   Full-file, open-ended and multi-range requests, and requests that do not
   come from the kzgeology.com page, are refused with the site policy. */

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

/* Returns null when the public PMTiles request may be served, otherwise a 403 policy response. */
export function checkPublicPmtiles(request) {
  if (request.method !== "GET") return bulkPolicyResponse();
  if (!fromPublicSite(request.headers)) return bulkPolicyResponse();
  if (!boundedRangeOk(request.headers.get("range"))) return bulkPolicyResponse();
  return null;
}
