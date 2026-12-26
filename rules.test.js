const test = require('node:test')
const assert = require('node:assert/strict')
const decide = require('./rules')
const claim = {
  plan: 'Smart',
  age: 60,
  admission: '2027-01-01',
  discharge: '2027-01-02',
  bill: 55000,
  excluded: 3000,
  limit: 2000,
  room: 0,
  network: true,
  summary: '',
}
const cases = [
  ['same date', { discharge: claim.admission, room: 5000 }, 'daycare', 50000],
  ['day-care text', { summary: 'DAY-CARE', room: 4000 }, 'daycare', 50000],
  ['non-network', { network: false }, 'inpatient', 42500],
  [
    'combined',
    { summary: 'Day care', network: false, age: 61, room: 5000 },
    'daycare',
    37500,
  ],
  ['Senior cap', { plan: 'Senior', network: false }, 'inpatient', 35000],
  [
    'prior admission',
    {
      admission: '2026-12-31',
      summary: 'day care',
      age: 61,
      network: false,
      room: 5000,
    },
    'inpatient',
    40500,
  ],
  [
    'legacy same date',
    { admission: '2026-12-31', discharge: '2026-12-31', network: false },
    'inpatient',
    50000,
  ],
]
for (const legacy of [true, false]) {
  let count = 0
  for (const [name, patch, type, paid] of cases) {
    const result = decide({ ...claim, ...patch }, legacy)
    const actual = [result.claim_type, result.paid]
    if (result.claim_type === type && result.paid === paid) count++
    if (!legacy) test(name, () => assert.deepEqual(actual, [type, paid]))
  }
  console.log(legacy ? 'Before' : 'After', count, '/', cases.length)
}
test('unknown network blocks estimate', () =>
  assert.throws(() => decide({ ...claim, network: null }), /network/))
test('invalid date', () =>
  assert.throws(() => decide({ ...claim, admission: '2027-02-29' }), /dates/))
for (const [plan, paid] of [
  ['Family Floater', 35000],
  ['Senior', 24000],
  ['Smart', 36000],
])
  test(plan + ' cataract before co-pay', () =>
    assert.equal(
      decide({ ...claim, plan, age: 65, eyes: 1, limit: 0 }).paid,
      paid,
    ),
  )
