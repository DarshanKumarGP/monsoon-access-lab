import { createHash } from "node:crypto";

export function secureHtml(html) {
  const hashes = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attrs, body]) => !/\bsrc\s*=/i.test(attrs) && body.trim())
    .map(([, , body]) => "'sha256-" + createHash("sha256").update(body).digest("base64") + "'");
  const policy = ["default-src 'none'", "base-uri 'none'", "object-src 'none'", "form-action 'none'",
    "script-src 'self' " + hashes.join(" "), "style-src 'self' 'unsafe-inline'", "font-src 'self' data:",
    "img-src 'self' data: blob: https://tiles.openfreemap.org", "worker-src 'self' blob: data:",
    "connect-src 'self' data: blob: https://api.open-meteo.com https://tiles.openfreemap.org",
    "frame-src https://www.google.com"].join("; ");
  return html.replace(/<head>/i, '<head>\n    <meta http-equiv="Content-Security-Policy" content="' + policy + '">\n    <meta name="referrer" content="no-referrer">');
}
