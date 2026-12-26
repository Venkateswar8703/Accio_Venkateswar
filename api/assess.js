const assess = require('../assess')
module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST')
    return res.status(405).json({ error: 'POST JSON only' })
  try {
    const c = req.body
    if (!c || typeof c !== 'object' || Array.isArray(c))
      throw Error('Expected JSON object')
    const r = assess({
      ...c,
      admission: c.admission ?? c.admission_date,
      discharge: c.discharge ?? c.discharge_date,
      insured: c.insured ?? c.sum_insured,
      start: c.start ?? c.first_policy_start_date,
      summary: c.summary ?? c.discharge_summary,
      bill: c.bill ?? c.total_billed,
      items: c.items ?? c.line_items,
      days: c.days ?? c.room_days,
      eyes: c.eyes ?? (/cataract/i.test(c.diagnosis) ? 1 : 0),
    })
    const { decision, payable_amount, reason, claim_type, policy_clauses } = r
    res
      .status(200)
      .json({ decision, payable_amount, reason, claim_type, policy_clauses })
  } catch (err) {
    res.status(422).json({ error: err.message })
  }
}
