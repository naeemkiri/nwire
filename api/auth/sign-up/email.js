module.exports = async function handler(req, res) {
  if (!["POST"].includes(req.method)) {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const base = process.env.NEON_AUTH_BASE_URL;
  if (!base) return res.status(500).json({ error: "Authentication is not configured" });
  const authBase = base.endsWith("/") ? base.slice(0, -1) : base;
  const url = authBase + "/sign-up/email";
  try {
    const headers = { accept: req.headers.accept || "application/json" };
    if (req.headers.cookie) headers.cookie = req.headers.cookie;
    if (req.headers["content-type"]) headers["content-type"] = req.headers["content-type"];
    const init = { method: req.method, headers, redirect: "manual" };
    if (!["GET", "HEAD"].includes(req.method)) init.body = typeof req.body === "string" ? req.body : JSON.stringify(req.body || {});
    const upstream = await fetch(url, init);
    const body = await upstream.arrayBuffer();
    const cookies = typeof upstream.headers.getSetCookie === "function" ? upstream.headers.getSetCookie() : [];
    if (cookies.length) res.setHeader("Set-Cookie", cookies);
    res.status(upstream.status);
    res.setHeader("Content-Type", upstream.headers.get("content-type") || "application/json");
    res.setHeader("Cache-Control", "no-store");
    return res.end(Buffer.from(body));
  } catch (error) {
    console.error("neon_auth_proxy_error", error);
    return res.status(502).json({ error: "Authentication service unavailable" });
  }
};
