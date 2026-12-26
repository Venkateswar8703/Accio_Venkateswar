function extract(pages, policy = '') {
  const bills = pages.filter((t) => /particulars|final bill|room rent/i.test(t))
  const bill = bills[0] || ''
  const card =
    pages.find((t) => /sum insured|starr (smart|family|senior)/i.test(t)) || ''
  const summary =
    pages.find((t) => /discharge summary|course in hospital/i.test(t)) || ''
  const dates = (t) => t.match(/20\d\d-\d\d-\d\d/g) || []
  const [admission, discharge] =
    dates(summary).length >= 2 ? dates(summary) : dates(bill).slice(-2)
  const age = Number(
    (summary + '\n' + bill).match(/\b(\d{1,3})\s*(?:years|\/\s*[MF]\b)/i)?.[1],
  )
  const number = (s) => Number(s?.replace(/[, ]/g, ''))
  const insured = number(card.match(/(?:Rs|R\$|₹)\s*([\d, ]{6,})/i)?.[1])
  const plan = /senior/i.test(card)
    ? 'Senior'
    : /family/i.test(card)
      ? 'Family Floater'
      : /smart/i.test(card)
        ? 'Smart'
        : ''
  const lines = bill.split('\n').map((x) => x.replace(/^[^a-zA-Z]+/, '').trim())
  const labels = lines.filter((x) =>
    /^(room rent|nursing|doctor visit|surgeon|anaesthetist|ot charges|implants|pharmacy|diagnostics|consumables|admission kit|toiletries|attendant|documentation|gloves|diet charges|telephone|cosmetic)/i.test(
      x,
    ),
  )
  const values = [
    ...bill
      .replace(/;/g, ',')
      .replace(/,00$/gm, '.00')
      .matchAll(/([0-9][0-9, ]*)\. *00\b/g),
  ].map((m) => number(m[1]))
  const total = values.pop()
  const known = [
    'Room rent',
    'Nursing charges',
    'Doctor visit charges',
    'Surgeon fees',
    'Anaesthetist fees',
    'OT charges',
    'Implants',
    'Pharmacy',
    'Diagnostics',
    'Consumables',
    'Admission kit',
    'Toiletries',
    'Attendant charges',
    'Documentation charges',
    'Gloves',
    'Diet charges for attendant',
    'Telephone charges',
    'Cosmetic charges',
  ]
  const items = labels.map((s, i) => ({
    name: known.find((k) => s.toLowerCase().startsWith(k.toLowerCase())) || s,
    amount: values[i],
  }))
  const diagnosis =
    summary.match(/(?:symptoms of|diagnosis: *) *([^\n.]+)/i)?.[1] ||
    summary.match(/[^\n]+\([A-Z]\d\d[^)]*\)/)?.[0] ||
    ''
  const ids = (bill + ' ' + card).match(/STH\d{7}/gi) || []
  const mismatch =
    ids.some((x) => policy && x.toUpperCase() !== policy) ||
    values.length !== labels.length ||
    (dates(bill).length >= 3 &&
      dates(bill).slice(-2).join() !== [admission, discharge].join())
  return {
    start: card.match(/first policy date:\s*(20\d\d-\d\d-\d\d)/i)?.[1],
    admission,
    discharge,
    age,
    insured,
    plan,
    items,
    bill: total,
    summary,
    diagnosis,
    hospital: bill.split('\n')[0].trim(),
    days:
      Number(bill.match(/day\s*[×xX]\s*(\d+)/i)?.[1]) ||
      Math.max(1, (Date.parse(discharge) - Date.parse(admission)) / 86400000),
    icu: /\bICU\b/i.test(bill),
    eyes: /cataract/i.test(summary) ? 1 : 0,
    repeat: bills.length > 1,
    duplicate: new Set(bills).size > 1,
    mismatch,
  }
}
if (typeof module !== 'undefined') module.exports = extract
