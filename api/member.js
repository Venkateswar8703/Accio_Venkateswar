const { connect } = require('../core')
let reader
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).end()
  if (!process.env.CORE_WSDL || !process.env.OFFICER_KEY)
    return res
      .status(503)
      .json({
        error: 'Member service is not configured. Verify coverage manually.',
      })
  if (req.headers.authorization !== 'Bearer ' + process.env.OFFICER_KEY)
    return res.status(401).json({ error: 'Officer key required' })
  try {
    reader ??= await connect(process.env)
    const m = await reader(req.body.policy_number)
    const { plan, age, sum_insured, first_policy_start_date, network } = m
    res
      .status(200)
      .json({ plan, age, sum_insured, first_policy_start_date, network })
  } catch {
    res
      .status(502)
      .json({ error: 'Core unavailable. Verify coverage manually.' })
  }
}
