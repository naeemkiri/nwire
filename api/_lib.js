const { neon } = require("@neondatabase/serverless");

function send(res, status, payload) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

function db() {
  if (!process.env.DATABASE_URL) throw new Error("Database is not configured");
  return neon(process.env.DATABASE_URL);
}

async function requireUser(req) {
  const cookie = req.headers.cookie || "";
  if (!cookie) return null;
  const base = process.env.NEON_AUTH_BASE_URL;
  if (!base) throw new Error("Authentication is not configured");
  const response = await fetch(base.replace(/\/$/, "") + "/get-session", {
    method: "GET",
    headers: { cookie, accept: "application/json" }
  });
  if (!response.ok) return null;
  const data = await response.json().catch(() => null);
  const user = data && (data.user || (data.session && data.session.user));
  if (!user || !user.id) return null;
  return { id: user.id, email: user.email || null, name: user.name || null };
}

module.exports = { send, db, requireUser };