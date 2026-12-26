const fs = require('node:fs'),
  extract = require('./extract'),
  assess = require('./assess')
const [pack, folder] = process.argv.slice(2)
const load = (name) => JSON.parse(fs.readFileSync(pack + '/' + name + '.json'))
const files = fs.readdirSync(folder)
const predictions = new Map()
for (const { claim_id: id, policy_number, files: docs } of load(
  'claims_index',
)) {
  const pages = docs.map((doc) => {
    const f = files.find((name) => name.endsWith(id + '_' + doc))
    if (!f) throw Error('Missing OCR page ' + id + ' ' + doc)
    return fs
      .readFileSync(folder + '/' + f, 'utf8')
      .trim()
      .split('\n')
      .map((x) => x.slice(12))
      .join('\n')
  })
  const c = extract(pages, policy_number)
  try {
    predictions.set(id, assess(c))
  } catch (e) {
    console.log(id, e.message)
    predictions.set(id, {})
  }
}
let decision = 0,
  payout = 0,
  both = 0
const gold = load('gold_set_20')
for (const g of gold) {
  const p = predictions.get(g.claim_id)
  const d = p.decision === g.decision,
    a = p.paid === g.payable_amount
  decision += d
  payout += a
  both += d && a
  if (!a || !d)
    console.log(
      g.claim_id,
      p.decision,
      p.paid,
      'expected',
      g.decision,
      g.payable_amount,
      p.flags,
    )
}
console.log({
  claims: predictions.size,
  scored: gold.length,
  decision,
  payout,
  both,
})
