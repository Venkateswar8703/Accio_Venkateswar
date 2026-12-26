const $ = (id) => document.getElementById(id)
const form = $('form'),
  fields = form.elements
const money = (n) => '₹' + n.toLocaleString('en-IN')
const element = (tag, text, cls = '') => {
  const node = document.createElement(tag)
  node.className = cls
  node.textContent = text
  return node
}
const notify = (message) => ($('notice').textContent = message)
const base = {
  age: 61,
  plan: 'Smart',
  insured: 500000,
  start: '2023-01-01',
  admission: '2027-01-01',
  discharge: '2027-01-01',
  hospital: 'Hillcrest',
  network: false,
  days: 1,
  eyes: 1,
  summary: 'Day-care cataract surgery',
  diagnosis: 'Cataract',
  items: [
    { name: 'Surgeon fees', amount: 32000 },
    { name: 'Implants', amount: 20000 },
    { name: 'Gloves', amount: 3000 },
  ],
  bill: 55000,
}
const queue = [
  { id: 'DEMO-01', label: 'Cataract surgery', data: base },
  {
    id: 'DEMO-02',
    label: 'Senior stay',
    data: {
      ...base,
      age: 69,
      plan: 'Senior',
      eyes: 0,
      discharge: '2027-01-04',
      days: 3,
      items: [
        { name: 'Room rent', amount: 15000 },
        { name: 'Pharmacy', amount: 35000 },
        { name: 'Documentation charges', amount: 3000 },
      ],
      summary: 'Inpatient treatment',
      diagnosis: 'Pneumonia',
      bill: 53000,
    },
  },
  {
    id: 'DEMO-03',
    label: 'Invoice mismatch',
    data: {
      ...base,
      admission: '2026-12-30',
      hospital: 'Lakeview',
      network: true,
      summary: 'Admitted for dialysis',
      diagnosis: 'Kidney disease',
      days: 2,
      eyes: 0,
      bill: 58000,
      items: [
        { name: 'Room rent', amount: 15000 },
        { name: 'Nursing charges', amount: 5000 },
        { name: 'Diagnostics', amount: 35000 },
      ],
    },
  },
]
queue.push(
  {
    id: 'DEMO-04',
    label: 'Waiting period',
    data: { ...base, start: '2026-06-01' },
  },
  {
    id: 'DEMO-05',
    label: 'Full coverage',
    data: {
      ...base,
      age: 39,
      eyes: 0,
      summary: 'Day care for dialysis',
      diagnosis: 'Dialysis',
      hospital: 'Lakeview',
      network: true,
      items: [
        { name: 'Diagnostics', amount: 6000 },
        { name: 'Pharmacy', amount: 4000 },
      ],
      bill: 10000,
    },
  },
)
const originals = new Map(queue.map((c) => [c.id, structuredClone(c.data)]))
let current, result, previewURL
const logKey = 'starr-reviews-v1'
let audit = JSON.parse(localStorage.getItem(logKey) || '[]')
function historyView() {
  const events = audit.filter((e) => e.id === current.id)
  $('history').textContent = 'Review history (' + events.length + ')'
  $('events').replaceChildren(
    ...events.map((e) =>
      element(
        'p',
        new Date(e.time).toLocaleString() +
          ' · ' +
          e.officerDecision +
          ' · ' +
          e.note,
      ),
    ),
  )
}
function list() {
  const scroll = $('list').scrollTop
  const left = $('list').scrollLeft
  const query = $('search').value.toLowerCase()
  $('count').textContent = queue.length + ' claims'
  $('list').replaceChildren()
  for (const c of queue.filter((c) =>
    (c.label + ' ' + c.id).toLowerCase().includes(query),
  )) {
    const b = element('button', c.label, c === current ? 'active' : '')
    b.append(element('small', c.id + ' · ' + (c.status || 'Sample')))
    if (!c.busy && c.data.items?.length) {
      try {
        const estimate = assess(c.data)
        const badge = element(
          'span',
          estimate.decision + ' · ' + money(estimate.paid),
          'state ' + estimate.decision,
        )
        b.append(badge)
      } catch {
        b.append(element('span', 'Check fields', 'state query'))
      }
    }
    b.onclick = () => select(c)
    $('list').append(b)
  }
  $('list').scrollTop = scroll
  $('list').scrollLeft = left
}
function line(item) {
  const row = element('div', '', 'row')
  for (const [name, type, value] of [
    ['Line description', 'text', item.name],
    ['Amount', 'number', item.amount],
  ]) {
    const input = document.createElement('input')
    input.type = type
    input.value = value ?? ''
    input.required = true
    input.setAttribute('aria-label', name)
    row.append(input)
  }
  const remove = element('button', '×', 'secondary')
  remove.type = 'button'
  remove.setAttribute('aria-label', 'Remove line')
  remove.onclick = () => {
    row.remove()
    render()
  }
  row.append(remove)
  $('lines').append(row)
}
function preview() {
  if (previewURL) URL.revokeObjectURL(previewURL)
  $('preview').replaceChildren()
  $('text').textContent =
    current.sources?.[$('file').selectedIndex] || 'No text extracted yet.'
  const file = current.docs?.[$('file').selectedIndex]
  if (!file) return
  const v = document.createElement(/\.pdf$/i.test(file.name) ? 'iframe' : 'img')
  v.src = previewURL = URL.createObjectURL(file)
  v.title = file.name
  $('preview').append(v)
}
function select(c) {
  current = c
  $('restore').hidden = !originals.has(c.id)
  if (!running) notify('')
  $('core').hidden = !c.policy
  $('key').value = ''
  form.inert = !!c.busy
  $('lookup').disabled = !!c.busy
  $('ref').textContent =
    c.id + '  /  ' + (c.docs ? c.docs.length + ' documents' : 'Training case')
  $('title').textContent = c.label
  $('evidence').hidden = !c.docs
  $('file').replaceChildren(...(c.docs || []).map((f) => new Option(f.name)))

  $('scan').disabled = !!c.busy
  preview()
  form.reset()
  for (const f of fields)
    if (f.name) {
      if (f.type === 'checkbox') f.checked = !!c.data[f.name]
      else f.value = c.data[f.name] ?? ''
    }
  $('lines').replaceChildren()
  for (const item of c.data.items || []) line(item)
  $('note').value = c.note || ''
  $('choice').value = c.choice || 'Accept assessment'
  render()
  historyView()
}
function render() {
  $('explanation').textContent = ''

  const c = { repeat: current.data.repeat }
  for (const f of fields)
    if (f.name)
      c[f.name] =
        f.type === 'checkbox'
          ? f.checked
          : f.type === 'number' || f.name === 'eyes'
            ? f.value === ''
              ? undefined
              : Number(f.value)
            : f.value
  c.network = c.network === '' ? null : c.network === 'true'
  c.items = Array.from($('lines').children, (row) => ({
    name: row.children[0].value,
    amount: row.children[1].valueAsNumber,
  }))
  current.data = c
  list()
  $('print').disabled = true
  const out = $('result')
  out.replaceChildren()
  result = null
  $('type').textContent = 'Review'
  try {
    if (!form.checkValidity())
      throw Error('Check the required fields and all bill lines.')
    const r = (result = assess(c))
    $('type').textContent = r.claim_type + ' · ' + r.version
    out.append(
      element('div', r.decision, r.flags.length ? 'pill warn' : 'pill'),
      element('strong', money(r.paid)),
      element(
        'p',
        r.flags.length
          ? 'Estimate on hold · verify evidence'
          : 'Estimated payable',
      ),
    )
    for (const msg of [...r.flags, ...r.warnings])
      out.append(element('div', msg, 'warn'))
    if (r.decision === 'approve' && r.paid < r.total)
      out.append(element('p', 'Provisional label · at least 98% payable.'))
    out.append(breakdown(c, r), decisionBasis(r))
    $('print').disabled = false
  } catch (err) {
    out.append(element('h2', 'Check claim'), element('p', err.message, 'warn'))
  }
}
const networkFor = (name) =>
  name === 'Hillcrest' ? false : name === 'Lakeview' ? true : null
form.oninput = (e) => {
  if (e.target.name === 'hospital')
    fields.network.value = networkFor(fields.hospital.value) ?? ''
  if (e.target.name === 'diagnosis')
    fields.eyes.value = /cataract/i.test(e.target.value) ? 1 : 0
  render()
}
form.onsubmit = (e) => e.preventDefault()
$('add').onclick = () => {
  line({})
  render()
  render()
}
$('file').onchange = preview
$('search').oninput = list
$('note').oninput = (e) => (current.note = e.target.value)
$('choice').onchange = (e) => (current.choice = e.target.value)
$('save').onclick = () => {
  const note = $('note').value.trim(),
    choice = $('choice').value
  if (!note) return notify('Enter a review note first.')
  if (current.busy) return notify('Wait for extraction to finish.')
  if (
    (!result ||
      result.flags.length ||
      result.warnings.some((w) => w.includes('waiting'))) &&
    choice !== 'Query'
  )
    return notify(
      'Resolve missing information and conflicts or record a Query.',
    )
  const officerDecision =
    choice === 'Accept assessment' ? result.decision : choice
  const entry = {
    time: new Date().toISOString(),
    id: current.id,
    officerDecision,
    note,
    assessment: result,
    inputs: {
      ...current.data,
      summary: undefined,
      diagnosis: undefined,
      hospital: undefined,
    },
  }
  try {
    localStorage.setItem(logKey, JSON.stringify([...audit, entry]))
  } catch {
    return notify('Unable to save. Check browser storage.')
  }
  audit.push(entry)
  current.status = 'Reviewed · ' + officerDecision
  historyView()
  list()
  notify('Review recorded locally · ' + current.id)
}
$('download').onclick = () => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(audit, null, 2)], { type: 'application/json' }),
  )
  a.download = 'starr-audit.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
const pending = []
let running = false
async function enqueue(c) {
  if (c.busy) return
  c.busy = true
  c.status = 'Queued'
  pending.push(c)
  list()
  if (c === current) {
    $('scan').disabled = true
    form.inert = true
    $('lookup').disabled = true
  }
  if (running) return
  running = true
  while (pending.length) {
    const job = pending.shift()
    try {
      job.status = 'Scanning'
      list()
      notify('Loading local OCR · ' + job.id)
      const scan = await scanFiles(job.docs, (msg) =>
        notify(job.id + ' · ' + msg),
      )
      job.pages = scan.results
      job.sources = scan.sources
      const data = extract(job.pages, job.policy)
      data.network = networkFor(data.hospital)
      job.data = data
      job.status = 'Verify OCR'
      notify(
        job.id +
          ' · Compare extracted fields to the originals before recording a review.',
      )
    } catch (err) {
      job.status = 'Retry scan'
      notify('OCR failed · ' + err.message)
    }
    job.busy = false
    if (current === job) select(job)
    else list()
  }
  running = false
}
$('scan').onclick = () => {
  if (!current.pages || confirm('Replace edited fields with a fresh scan?'))
    enqueue(current)
}
function addClaims(incoming) {
  if (incoming.some((c) => queue.some((old) => old.id === c.id)))
    return notify('That pack is already in this queue.')
  for (const c of incoming) {
    c.data = { days: 1, eyes: 0, items: [] }
    c.label =
      c.policy || (c.id === 'OCR-01' ? 'Sample scans' : 'Uploaded claim')
    c.status = 'Ready to scan'
  }
  queue.unshift(...incoming)
  $('search').value = ''
  select(incoming[0])
  enqueue(incoming[0])
}
$('folder').onchange = async (e) => {
  try {
    const files = new Map(
      Array.from(e.target.files, (f) => [
        f.webkitRelativePath.split('/').slice(1).join('/'),
        f,
      ]),
    )
    const index = files.get('claims_index.json')
    if (!index)
      throw Error('Choose the extracted folder containing claims_index.json.')
    addClaims(readIndex(JSON.parse(await index.text()), files))
  } catch (err) {
    notify(err.message)
  }
}
$('upload').onchange = (e) => {
  const docs = Array.from(e.target.files)
  if (docs.length)
    addClaims([{ id: 'NEW-' + crypto.randomUUID().slice(0, 8), docs }])
}
$('demo').onclick = async () => {
  const existing = queue.find((c) => c.id === 'OCR-01')
  if (existing) {
    select(existing)
    return
  }
  $('demo').disabled = true
  try {
    addClaims([{ id: 'OCR-01', docs: await sampleFiles() }])
  } finally {
    $('demo').disabled = false
  }
}
$('restore').onclick = () => {
  const data = originals.get(current.id)
  if (data) {
    current.data = structuredClone(data)
    current.note = ''
    current.choice = ''
    current.status = 'Sample'
    select(current)
  }
}
$('expand').onclick = () => {
  const source = $('preview').firstElementChild
  if (!source) return
  $('large').replaceChildren(source.cloneNode())
  $('zoom').showModal()
}
$('zoom').onclose = () => $('large').replaceChildren()
$('print').onclick = () => window.print()
select(queue[0])

$('lookup').onclick = async () => {
  const job = current
  if (!job.policy) return notify('Select a pack claim with a policy number.')
  if (!$('key').value)
    return notify(
      'Core lookup requires the configured officer key. Manual review is available.',
    )
  try {
    const req = fetch('/api/member', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + $('key').value,
      },
      body: JSON.stringify({ policy_number: job.policy }),
    })
    $('key').value = ''
    const response = await req
    const m = await response.json()
    if (!response.ok) throw Error(m.error)
    if (
      !m.plan ||
      !m.first_policy_start_date ||
      !m.sum_insured ||
      !Number.isInteger(m.age)
    )
      throw Error('Incomplete member response. Check manually.')
    Object.assign(job.data, {
      plan: m.plan,
      age: m.age,
      insured: m.sum_insured,
      start: m.first_policy_start_date,
      network: m.network ?? job.data.network,
    })
    if (current === job) select(job)
    notify('Coverage imported for ' + job.id)
  } catch (e) {
    notify(e.message)
  }
}
async function explain() {
  const original = result
  if (!original) return notify('Complete the claim first.')
  const box = $('explanation')
  box.textContent = 'Checking on-device language model…'
  let session
  try {
    const model = globalThis.LanguageModel
    if (!model || (await model.availability()) !== 'available') throw Error()
    session = await model.create()
    const evidence = original.clauses
      .map((x) => '[' + x.id + '] ' + x.note)
      .join('\n')
    if (!evidence) throw Error()
    const draft = await session.prompt(
      'Explain the most important review issue to a claims officer in one short sentence. Cite a supplied bracketed clause ID. Do not add facts, numbers or advice. Evidence:\n' +
        evidence,
    )
    if (result !== original) return
    const ids = Array.from(draft.matchAll(/\[([^\]]+)\]/g), (m) => m[1])
    if (!ids.length || !ids.every((id) => original.policy_clauses.includes(id)))
      throw Error()
    box.textContent = 'On-device AI draft · verify before use. ' + draft
  } catch {
    if (result === original)
      box.textContent =
        'Rule evidence · local AI unavailable or citation check failed. ' +
        (original.clauses.map((x) => '[' + x.id + '] ' + x.note).join(' · ') ||
          original.reason)
  } finally {
    session?.destroy()
  }
}
$('explain').onclick = explain
