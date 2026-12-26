const test = require('node:test'),
  assert = require('node:assert/strict')
const assess = require('./assess'),
  api = require('./api/assess'),
  { memberReader } = require('./core')
const input = {
  admission: '2027-01-01',
  discharge: '2027-01-03',
  start: '2024-01-01',
  age: 44,
  plan: 'Smart',
  insured: 500000,
  network: true,
  days: 2,
  eyes: 0,
  items: [
    { name: 'Room rent', amount: 20000 },
    { name: 'Doctor visit charges', amount: 6000 },
    { name: 'Pharmacy', amount: 2000 },
    { name: 'Gloves', amount: 250 },
  ],
  bill: 28250,
}
for (const [name, patch, paid, decision] of [
  ['cap only linked fees', {}, 15000, 'partial'],
  ['icu', { icu: true }, 28000, 'approve'],
  ['daycare waiver', { summary: 'day care', network: false }, 23800, 'partial'],
  ['initial wait', { start: '2026-12-20' }, 0, 'reject'],
  ['accident', { start: '2026-12-20', accident: true }, 15000, 'partial'],
  ['specific wait', { start: '2025-01-02', eyes: 1 }, 0, 'reject'],
  ['anniversary', { start: '2025-01-01', eyes: 1 }, 15000, 'partial'],
  ['conflicting totals', { bill: 50000 }, 15000, 'query'],
  [
    'reversed dates',
    { admission: '2026-12-31', discharge: '2026-12-30' },
    15000,
    'query',
  ],
  ['excluded treatment', { exclusion: true }, 0, 'reject'],
  ['remaining cover', { balance: 5000 }, 5000, 'partial'],
])
  test(name, () => {
    const r = assess({ ...input, ...patch })
    assert.deepEqual([r.paid, r.decision], [paid, decision])
  })
test('API returns dated type and reason', () => {
  const res = {
    setHeader() {},
    status(status) {
      assert.equal(status, 200)
      return this
    },
    json(r) {
      assert.equal(r.claim_type, 'daycare')
      assert.match(r.reason, /daycare/)
    },
  }
  api({ method: 'POST', body: { ...input, summary: 'day-care' } }, res)
})
test('SOAP reauthenticates once after expiration', async () => {
  let n = 0
  const read = memberReader(
    {
      LoginAsync: async () => [{ id: 'token' + ++n }],
      GetAsync: async ({ token }) => {
        if (token === 'token1') throw Error('Session expired')
        return [{ member: { age: 56 } }]
      },
    },
    {
      CORE_LOGIN_METHOD: 'Login',
      CORE_MEMBER_METHOD: 'Get',
      CORE_TOKEN_KEY: 'id',
      CORE_SESSION_PARAM: 'token',
      CORE_POLICY_PARAM: 'number',
      CORE_MEMBER_KEY: 'member',
    },
  )
  assert.equal((await read('TEST01')).age, 56)
  assert.equal(n, 2)
})
