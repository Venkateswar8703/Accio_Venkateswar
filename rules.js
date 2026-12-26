function decide(c, legacy = false) {
  for (const key of ['admission', 'discharge']) {
    const d = c[key]
    if (
      !/^\d{4}-\d\d-\d\d$/.test(d) ||
      !Number.isFinite(Date.parse(d)) ||
      new Date(d).toISOString().slice(0, 10) !== d
    )
      throw Error('Enter valid dates.')
  }
  if (c.discharge < c.admission) throw Error('Discharge precedes admission.')
  if (
    !['Smart', 'Senior', 'Family Floater'].includes(c.plan) ||
    !Number.isInteger(c.age) ||
    c.age < 0 ||
    c.age > 125
  )
    throw Error('Check age and plan.')
  const current = !legacy && c.admission >= '2027-01-01'
  if (current && typeof c.network !== 'boolean')
    throw Error('Confirm hospital network status.')
  const daycare =
    current &&
    (c.admission === c.discharge || /\bday[ -]care\b/i.test(c.summary))
  const claim_type = daycare ? 'daycare' : 'inpatient'
  for (const k of ['bill', 'excluded', 'room', 'limit']) {
    if (!Number.isSafeInteger(c[k]) || c[k] < 0 || c[k] > 1e10)
      throw Error('Use non-negative whole rupee amounts up to ₹10 billion.')
  }
  const room = daycare ? 0 : c.room
  const net = c.bill - c.excluded - room
  const cap = { Smart: 40000, Senior: 30000, 'Family Floater': 35000 }[c.plan]
  const limit = c.eyes ? Math.max(0, net - cap * c.eyes) : c.limit
  const eligible = net - limit
  if (eligible < 0) throw Error('Deductions exceed the bill.')
  const base =
    c.plan === 'Senior' ? 20 : c.plan === 'Smart' && c.age >= 61 ? 10 : 0
  const extra = current && !c.network ? 15 : 0
  const rate = Math.min(30, base + extra)
  const version = current ? '2027' : 'Legacy'
  return {
    version,
    claim_type,
    room,
    limit,
    eligible,
    base,
    extra,
    rate,
    paid: (eligible * (100 - rate)) / 100,
    reason:
      version +
      ' · ' +
      claim_type +
      '. ' +
      (daycare ? 'Room cap and proportionate deduction waived. ' : '') +
      (c.eyes ? 'Cataract cap applied per eye (4.3). ' : '') +
      base +
      '% plan + ' +
      extra +
      '% network = ' +
      rate +
      '% co-pay' +
      (base + extra > 30 ? ' (capped)' : '') +
      '.',
  }
}
if (typeof module !== 'undefined') module.exports = decide
