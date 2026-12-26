// Same admission and charges, with the M7 switch disabled only for comparison.
function breakdown(c, r) {
  const box = element('div', '', 'payout')
  const denied = r.denials.length > 0
  const segments = [
    ['Payable', r.paid, '#087666'],
    ['Non-payables', r.excluded, '#efae54'],
    ['Room & linked fees', r.room, '#8068bc'],
    ['Cataract excess', r.limit, '#5987cf'],
    ['Above available cover', r.eligible - r.covered, '#a37b59'],
    [
      denied ? 'Excluded by policy' : 'Co-pay (' + r.rate + '%)',
      r.covered - r.paid,
      denied ? '#bb5360' : '#cb6a85',
    ],
  ]
  const bar = element('div', '', 'segments')
  bar.setAttribute('aria-hidden', 'true')
  box.append(bar)
  for (const [label, value, color] of segments) {
    if (!value && label !== 'Payable') continue
    const block = element('span', '')
    block.style.width = (value / r.total) * 100 + '%'
    block.style.background = color
    bar.append(block)
    const row = element('div', '', 'row')
    const name = element('span', label)
    name.style.setProperty('--swatch', color)
    row.append(name, element('b', money(value)))
    box.append(row)
  }
  const total = element('div', 'Itemised total', 'row total')
  total.append(element('b', money(r.total)))
  box.append(total)
  if (r.version === '2027') {
    const old = assess(c, true)
    const compare = element('details', '', 'compare')
    const delta = r.paid - old.paid
    compare.append(
      element(
        'summary',
        '2027 impact   ' +
          (delta > 0 ? '+' : delta < 0 ? '−' : '') +
          money(Math.abs(delta)),
      ),
    )
    compare.append(
      element(
        'p',
        'Same inputs under each version. Only the admission-date rules drive this review.',
      ),
    )
    const table = element('table', '')
    for (const [i, values] of [
      ['Rule', 'Legacy', '2027'],
      ['Type', old.claim_type, r.claim_type],
      ['Room deduction', money(old.room), money(r.room)],
      ['Co-pay', old.rate + '%', r.rate + '%'],
      ['Estimate', money(old.paid), money(r.paid)],
    ].entries()) {
      const tr = table.insertRow()
      for (const value of values) tr.append(element(i ? 'td' : 'th', value))
    }
    compare.append(table)
    if (old.flags.length)
      compare.append(
        element('p', 'Legacy review required. ' + old.flags.join(' · ')),
      )
    box.append(compare)
  }
  return box
}

function decisionBasis(r) {
  const box = element('div', '', 'basis')
  box.append(element('h3', 'Decision basis'))
  if (!r.clauses.some((x) => x.id === 'M7'))
    box.append(element('p', r.reason.split('. ').slice(0, 2).join('. ')))
  for (const { id, note } of r.clauses) {
    const row = element('div', '', 'citation')
    row.append(element('b', id), element('span', note))
    box.append(row)
  }
  return box
}

// Draw synthetic source documents locally. They follow the same OCR path as uploaded files.
async function documentImage(name, heading, lines) {
  const canvas = document.createElement('canvas')
  canvas.width = 1150
  canvas.height = 220 + lines.length * 80
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#163449'
  ctx.font = 'bold 48px Arial'
  ctx.fillText(heading, 65, 95)
  ctx.fillStyle = '#167564'
  ctx.fillRect(65, 130, 1010, 5)
  ctx.fillStyle = '#162a39'
  ctx.font = '38px Arial'
  lines.forEach((line, i) => ctx.fillText(line, 65, 215 + i * 80))
  const blob = await new Promise((resolve) => canvas.toBlob(resolve))
  return new File([blob], name + '.png', { type: 'image/png' })
}
async function sampleFiles() {
  return Promise.all([
    documentImage('01-invoice', 'Lakeview', [
      'FINAL BILL',
      'Room rent      12,000.00',
      'Nursing charges      3,000.00',
      'Pharmacy      8,000.00',
      'Gloves      500.00',
      'TOTAL      23,500.00',
    ]),
    documentImage('02-summary', 'DISCHARGE SUMMARY', [
      'Age: 48 years',
      'Admission: 2027-02-01',
      'Discharge: 2027-02-03',
      'Diagnosis: Pneumonia',
    ]),
    documentImage('03-card', 'Starr Smart Health', [
      'Sum insured: Rs 500,000',
      'First policy date: 2022-01-01',
    ]),
  ])
}
