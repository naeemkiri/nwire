const { send, db, requireUser } = require("./_lib");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") return send(res, 405, { error: "Method not allowed" });
  try {
    const user = await requireUser(req);
    if (!user) return send(res, 401, { error: "Sign in to view your paper portfolio" });
    const sql = db();
    const wallet = await sql`SELECT public.ensure_user_wallet(${user.id}::uuid)::float8 AS balance`;
    const positions = await sql`
      SELECT p.market_id, p.outcome, p.shares::float8 AS shares,
             p.invested_credits::float8 AS invested_credits,
             m.question, m.category, m.yes_price::float8 AS yes_price,
             m.no_price::float8 AS no_price, p.updated_at
      FROM public.market_positions p
      JOIN public.markets m ON m.id = p.market_id
      WHERE p.user_id = ${user.id}::uuid AND p.shares > 0
      ORDER BY p.updated_at DESC
    `;
    const trades = await sql`
      SELECT t.id, t.outcome, t.action, t.shares::float8 AS shares,
             t.price::float8 AS price, t.cost_credits::float8 AS cost_credits,
             t.created_at, m.question
      FROM public.paper_trades t JOIN public.markets m ON m.id = t.market_id
      WHERE t.user_id = ${user.id}::uuid
      ORDER BY t.created_at DESC LIMIT 30
    `;
    return send(res, 200, { user: { name: user.name, email: user.email }, balance: wallet[0]?.balance ?? 0, positions, trades });
  } catch (error) {
    console.error("portfolio_api_error", error);
    return send(res, 500, { error: "Unable to load portfolio" });
  }
};