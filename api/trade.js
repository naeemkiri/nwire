const { send, db, requireUser } = require("./_lib");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
  try {
    const user = await requireUser(req);
    if (!user) return send(res, 401, { error: "Sign in before placing a paper trade" });
    const { marketId, outcome, shares } = req.body || {};
    const quantity = Number(shares);
    if (!UUID.test(String(marketId || ""))) return send(res, 400, { error: "Choose a valid market" });
    if (!["YES", "NO"].includes(outcome)) return send(res, 400, { error: "Choose YES or NO" });
    if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 100000) return send(res, 400, { error: "Shares must be between 0 and 100,000" });
    const sql = db();
    const result = await sql`SELECT public.execute_paper_trade(${user.id}::uuid, ${marketId}::uuid, ${outcome}, ${quantity}::numeric) AS trade`;
    return send(res, 200, { trade: result[0].trade });
  } catch (error) {
    const message = String(error && error.message || "");
    if (/not accepting trades|not enough paper credits|market not found|shares must/i.test(message)) return send(res, 400, { error: message });
    console.error("trade_api_error", error);
    return send(res, 500, { error: "Paper trade could not be completed" });
  }
};