module.exports = async function handler(req, res) {
  const base = process.env.NEON_AUTH_BASE_URL;
  if (!base) return res.status(500).json({ error: "Authentication is not configured" });
  const parts = Array.isArray(req.query.path) ? req.query.path : [req.query.path].filter(Boolean);
  const upstreamUrl = base.replace(/\/$/, "") + "/" + parts.map(encodeURIComponent).join("/");
  try {
    const headers = { accept: req.headers.accept || "application/json" };
    if (req.headers.cookie) headers.cookie = req.headers.cookie;
    if (req.headers["content-type"]) headers["content-type"] = req.headers["content-type"];
    const init = { method: req.method, headers, redirect: "manual" };
    if (!["GET", "HEAD"].includes(req.method)) init.body = typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});
    const upstream = await fetch(upstreamUrl, init);
    const body = await upstream.arrayBuffer();
    const setCookies = typeof upstream.headers.getSetCookie === "function" ? upstream.headers.getSetCookie() : [];
    if (setCookies.length) res.setHeader("Set-Cookie", setCookies);
    res.status(upstream.status);
    res.setHeader("Content-Type", upstream.headers.get("content-type") || "application/json");
    res.setHeader("Cache-Control", "no-store");
    return res.end(Buffer.from(body));
  } catch (error) {
    console.error("auth_proxy_error", error);
    return res.status(502).json({ error: "Authentication service unavailable" });
  }
};