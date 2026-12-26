const calculate = typeof module === 'undefined' ? decide : require('./rules')
function assess(c, legacy = false) {
  const amount = (n, label) => {
    if (!Number.isSafeInteger(n) || n < 0 || n > 1e10)
      throw Error('Check ' + label)
    return n
  }
  const flags = [],
    warnings = [],
    clauses = [],
    denials = []
  const cite = (id, note) => clauses.push({ id, note })
  const flag = (text) => flags.push(text)
  const reject = (id, note) => {
    denials.push(note)
    cite(id, note)
  }
  if (!Array.isArray(c.items) || !c.items.length || c.items.length > 300)
    throw Error('Enter bill lines')
  let total = 0,
    excluded = 0,
    rent = 0,
    linked = []
  for (const item of c.items) {
    if (typeof item.name !== 'string' || !item.name.trim())
      throw Error('Check line description')
    total += amount(item.amount, item.name)
    if (
      /admission kit|toiletries|attendant|documentation|gloves|telephone|cosmetic/i.test(
        item.name,
      )
    )
      excluded += item.amount
    else if (/room rent|room charges|icu rent/i.test(item.name))
      rent += item.amount
    else if (
      /nursing|doctor visit|surgeon|anaesthetist|anesthetist|\bot charges/i.test(
        item.name,
      )
    )
      linked.push(item.amount)
  }
  if (!total) throw Error('Bill lines must have a positive total')
  if (amount(c.bill, 'invoice total') !== total)
    flag('Invoice differs from line items by ₹' + Math.abs(c.bill - total))
  if (c.duplicate) flag('Repeated invoice detected')
  if (c.mismatch) flag('Conflicting document details')
  if (c.discharge < c.admission) flag('Discharge before admission')
  if (!amount(c.insured, 'sum insured')) throw Error('Sum insured required')
  if (!amount(c.days, 'room days') || c.days > 3660)
    throw Error('Check room days')
  if (![0, 1, 2].includes(c.eyes)) throw Error('Select cataract eye count')
  const daily =
    (c.plan === 'Smart'
      ? c.insured * 0.01
      : c.plan === 'Senior'
        ? 5000
        : 6000) * (c.icu ? 2 : 1)
  const ratio = rent ? Math.min(1, (daily * c.days) / rent) : 1
  const room = [rent, ...linked].reduce(
    (sum, n) => sum + n - Math.round(n * ratio),
    0,
  )
  if (c.repeat) warnings.push('Duplicate scan counted once (7.4)')
  const r = calculate(
    {
      ...c,
      bill: total,
      excluded,
      room,
      limit: 0,
      discharge: c.discharge < c.admission ? c.admission : c.discharge,
    },
    legacy,
  )
  if (c.discharge < c.admission && c.admission >= '2027-01-01')
    throw Error('Resolve reversed dates before classifying day care')
  if (!c.start)
    warnings.push('Confirm continuous cover and waiting periods (3.1, 3.2)')
  else {
    const start = new Date(c.start)
    if (
      !Number.isFinite(+start) ||
      start.toISOString().slice(0, 10) !== c.start
    )
      throw Error('Check first policy date')
    const days = (Date.parse(c.admission) - start) / 86400000
    if (days < 0) flag('Admission predates policy')
    else if (days < 30 && !c.accident)
      reject('3.1', 'Initial 30-day illness waiting period')
    start.setUTCFullYear(start.getUTCFullYear() + 2)
    if (
      (c.eyes ||
        /cataract|inguinal hernia|knee replacement|hysterectomy|kidney stones|renal calculus/i.test(
          c.diagnosis,
        )) &&
      Date.parse(c.admission) < +start
    )
      reject('3.2', 'Specific treatment within 24 months')
  }
  if (c.exclusion) reject('5.2', 'Excluded treatment confirmed')
  if (r.claim_type === 'inpatient' && c.admission === c.discharge)
    flag('Confirm 24-hour stay or permitted exception (1.1)')
  if (flags.length) cite('7.4', flags.join(' · '))
  if (excluded) cite('5.1', 'Non-payable lines removed ₹' + excluded)
  if (r.room) {
    cite('4.1', 'Room ceiling ₹' + daily + '/day')
    cite('4.2', 'Room and linked fees reduced by ₹' + r.room)
  }
  if (r.limit) cite('4.3', 'Cataract excess ₹' + r.limit)
  if (r.base) cite('6.1', 'Plan co-pay ' + r.base + '%')
  if (r.extra || r.claim_type === 'daycare') cite('M7', r.reason)
  const balance = Math.min(
    c.insured,
    c.balance == null ? c.insured : amount(c.balance, 'remaining cover'),
  )
  const covered = Math.min(balance, r.eligible)
  if (covered < r.eligible) cite('1.3', 'Available cover ₹' + balance)
  const paid = denials.length ? 0 : Math.round((covered * (100 - r.rate)) / 100)
  const decision = flags.length
    ? 'query'
    : !paid
      ? 'reject'
      : paid < total * 0.98
        ? 'partial'
        : 'approve'
  return {
    ...r,
    paid,
    covered,
    total,
    excluded,
    flags,
    warnings,
    denials,
    clauses,
    decision,
    payable_amount: paid,
    policy_clauses: clauses.map((x) => x.id),
    reason: [
      r.reason,
      ...clauses.filter((x) => x.id !== 'M7').map((x) => x.id + ' ' + x.note),
      ...warnings,
    ].join(' '),
  }
}
if (typeof module !== 'undefined') module.exports = assess
