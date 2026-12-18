const { send, db } = require("./_lib");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") return send(res, 405, { error: "Method not allowed" });
  try {
    const sql = db();
    const rows = await sql`
      SELECT id, slug, question, description, category, status,
             yes_price::float8 AS yes_price, no_price::float8 AS no_price,
             closes_at, resolution, created_at
      FROM public.markets
      WHERE status IN ('open','closed','resolved')
      ORDER BY CASE status WHEN 'open' THEN 0 ELSE 1 END, created_at DESC
      LIMIT 100
    `;
    return send(res, 200, { markets: rows });
  } catch (error) {
    console.error("markets_api_error", error);
    return send(res, 500, { error: "Unable to load markets" });
  }
};