import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { HttpError } from "./store.mjs";

const prefix = "/api/coordination";
export function createCoordinationServer({ store, origin, staticRoot = path.resolve("dist"), loginLimit = 8, writeLimit = 60 }) {
  const trusted = new URL(origin);
  if (trusted.origin !== origin || !["http:", "https:"].includes(trusted.protocol) ||
      (trusted.protocol === "http:" && !["localhost", "127.0.0.1", "[::1]"].includes(trusted.hostname))) throw new Error("Use an exact HTTPS origin, or HTTP on loopback only.");
  const secure = trusted.protocol === "https:", cookieName = secure ? "__Host-mal-session" : "mal-session";
  const cookie = (token, age) => `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure ? "; Secure" : ""}`;
  const limits = new Map(); let hashing = 0;
  function rate(key, max, duration) {
    const now = Date.now();
    for (const [k, entry] of limits) if (entry.until <= now) limits.delete(k);
    if (!limits.has(key)) {
      if (limits.size >= 2000) throw new HttpError(429, "The server is busy. Try again later.");
      limits.set(key, { count: 0, until: now + duration });
    }
    if (++limits.get(key).count > max) throw new HttpError(429, "Too many requests. Wait before trying again.");
  }
  async function costly(operation) {
    if (hashing >= 4) throw new HttpError(429, "Sign-in service is busy. Try again shortly.");
    hashing++; try { return await operation(); } finally { hashing--; }
  }
  async function body(req) {
    if (req.headers["content-type"]?.split(";")[0] !== "application/json") throw new HttpError(415, "Send application/json.");
    let size = 0; const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 16384) throw new HttpError(413, "Request exceeds 16 KB.");
      chunks.push(chunk);
    }
    try { const value = JSON.parse(Buffer.concat(chunks).toString("utf8")); if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(); return value; }
    catch { throw new HttpError(400, "Send a JSON object."); }
  }
  const server = createServer({ requestTimeout: 15000, headersTimeout: 10000, maxHeaderSize: 8192 }, async (req, res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Content-Security-Policy", "frame-ancestors 'none'");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    if (secure) res.setHeader("Strict-Transport-Security", "max-age=31536000");
    const json = (status, value) => { res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" }); res.end(JSON.stringify(value)); };
    try {
      if (req.headers.host !== trusted.host) throw new HttpError(403, "Unrecognized server address.");
      const url = new URL(req.url, origin), route = url.pathname;
      if (!route.startsWith(prefix + "/")) {
        if (!["GET", "HEAD"].includes(req.method)) throw new HttpError(405, "Method not allowed.");
        const relative = decodeURIComponent(route).replace(/^\/+/, "") || "index.html";
        const filename = path.resolve(staticRoot, relative);
        if (!filename.startsWith(path.resolve(staticRoot) + path.sep) || relative.split(/[\\/]/).some(p => p.startsWith("."))) throw new HttpError(404, "Not found.");
        const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".mp4": "video/mp4", ".txt": "text/plain" };
        const type = types[path.extname(filename)];
        if (!type) throw new HttpError(404, "Not found.");
        let contents;
        try { if (!(await stat(filename)).isFile()) throw new Error(); contents = await readFile(filename); }
        catch { throw new HttpError(404, "Not found. Run npm run build before starting the team server."); }
        res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-cache" }); res.end(req.method === "HEAD" ? undefined : contents); return;
      }
      if (req.headers.origin && req.headers.origin !== origin) throw new HttpError(403, "Use this server's own website.");
      const token = (req.headers.cookie ?? "").split(";").map(s => s.trim()).find(s => s.startsWith(cookieName + "="))?.slice(cookieName.length + 1);
      const session = store.session(token);
      if (req.method === "GET" && route === prefix + "/session") return json(200, { service: "monsoon-coordination", version: 1, user: session?.user ?? null, csrf: session?.csrf ?? null, expires: session?.expires ?? null });
      const write = req.method === "POST";
      if (write && req.headers.origin !== origin) throw new HttpError(403, "A same-origin request is required.");
      if (write && route === prefix + "/login") {
        rate("login-ip:" + req.socket.remoteAddress, loginLimit, 15 * 60000);
        const input = await body(req);
        rate("login-user:" + String(input.username).slice(0, 32), loginLimit, 15 * 60000);
        const result = await costly(() => store.login(input.username, input.password));
        res.setHeader("Set-Cookie", cookie(result.token, 8 * 3600));
        return json(200, { user: result.user, csrf: result.csrf, expires: result.expires });
      }
      if (!session) throw new HttpError(401, "Sign in to the team server to continue.");
      if (req.method === "GET" && route === prefix + "/workspace") return json(200, store.snapshot(session.username));
      if (req.method === "GET" && route === prefix + "/audit") return json(200, { entries: store.audit(session.username, url.searchParams.has("before") ? Number(url.searchParams.get("before")) : undefined) });
      if (!write) throw new HttpError(405, "Method not allowed.");
      if (req.headers["x-csrf-token"] !== session.csrf) throw new HttpError(403, "Session check failed. Refresh and sign in again.");
      rate("write:" + session.username, writeLimit, 60000);
      const input = await body(req), actor = session.username;
      if (route === prefix + "/logout") { store.logout(token); res.setHeader("Set-Cookie", cookie("", 0)); return json(200, { ok: true }); }
      if (route === prefix + "/password") { await costly(() => store.changePassword(actor, input.currentPassword, input.password)); res.setHeader("Set-Cookie", cookie("", 0)); return json(200, { ok: true }); }
      if (route === prefix + "/reports") return json(201, store.submit(actor, input));
      if (route === prefix + "/scenario") return json(200, store.publish(actor, input));
      if (route === prefix + "/users") {
        store.authorize(actor, role => role === "admin");
        return json(201, await costly(() => store.addUser(input.username, input.role, actor)));
      }
      if (route === prefix + "/users/disable") { store.disableUser(actor, input.username); return json(200, { ok: true }); }
      const match = route.match(/^\/api\/coordination\/reports\/([a-zA-Z0-9_-]{1,80})\/(decide|apply)$/);
      if (match) return json(200, match[2] === "decide" ? store.decide(actor, match[1], input) : store.apply(actor, match[1], input));
      throw new HttpError(404, "Not found.");
    } catch (error) {
      const status = error instanceof HttpError ? error.status : error.code || error instanceof TypeError || error instanceof SyntaxError ? 500 : 400;
      if (!res.headersSent && !res.destroyed) json(status, { error: status === 500 ? "Server could not complete the request." : error.message });
    }
  });
  return server;
}
