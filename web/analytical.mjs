const get = id => document.getElementById(id)
const make = (tag, text, cls) => {
  const el = document.createElement(tag)
  if (text !== undefined) el.textContent = text
  if (cls) el.className = cls
  return el
}
const display = new Intl.NumberFormat('id-ID', {maximumFractionDigits: 6})
const fmt = number => number === null || number === undefined ? 'Belum diketahui' : display.format(number)
const rp = number => number === null || number === undefined ? fmt(number) : 'Rp' + fmt(number)
const units = (number, unit) => number === null || number === undefined ? fmt(number) : fmt(number) + ' ' + unit
const draftRecord = (value, source = 'Isian pengguna pada eksperimen ini.') => ({
  status: value === null || (Array.isArray(value) && value.includes(null)) ? 'UNVERIFIED_PARAMETER' : 'HYPOTHETICAL_SCENARIO',
  source
})
const labels = {
  generated: 'POME dihasilkan (m³)', releasable: 'POME dapat dilepas (m³)', loading_limit: 'Ruang muat (m³)',
  arrival_capacity: 'Ruang terima (m³)', process_capacity: 'Ruang proses (m³)',
  generator_headroom_gross: 'Ruang pembangkitan bruto (kWh)', export_headroom: 'Ruang ekspor (kWh)',
  primary_billable_cap: 'Ruang tagih utama (kWh)', surplus_billable_cap: 'Ruang tagih surplus (kWh)',
  gross_yield: 'Rendemen bruto (kWh/m³)', own_use: 'Energi untuk pemakaian sendiri (kWh/m³)',
  quality_volume_factor: 'Fraksi lolos mutu (0–1)', transit_windows: 'Transit (jendela)',
  lag_windows: 'Jeda proses (jendela)', primary_rate: 'Nilai utama (Rp/kWh)', surplus_rate: 'Nilai surplus (Rp/kWh)',
  cash_fraction: 'Fraksi tagihan yang diterima (0–1)', own_site_value: 'Nilai pengolahan di asal (Rp/m³)',
  donor_cost: 'Biaya tambahan donor (Rp/m³)', donor_avoided: 'Biaya yang dihindari donor (Rp/m³)',
  receiver_cost: 'Biaya tambahan penerima (Rp/m³)', fixed_trip_cost: 'Biaya riil pengiriman (Rp/rit)',
  payload: 'Kapasitas kendaraan (m³/rit)', transfer_price: 'Harga transfer (Rp/m³)',
  proposed_lot: 'Lot diajukan (m³)', route_clearance: 'Izin rute'
}
const statuses = {
  POSITIVE_SAMPLE: 'Ada sampel dengan manfaat gabungan positif dan ruang negosiasi.',
  NO_POSITIVE_SAMPLE: 'Belum ada sampel positif dalam cakupan uji ini.',
  NO_PHYSICAL_OVERLAP: 'Pasokan dan ruang fisik tidak beririsan di jendela yang diperiksa.',
  BLOCKED: 'Skenario mencatat larangan rute. Evaluasi transaksi dihentikan.',
  ASSUMPTION_CONSENT_REQUIRED: 'Izin atau data belum terverifikasi. Setujui asumsi untuk menjalankan contoh hipotetis.',
  INSUFFICIENT_INPUT: 'Lengkapi input material untuk menghitung skenario.'
}
const evidenceText = {
  PUBLISHED_HISTORICAL_DATA: 'Data historis terbitan', RECONSTRUCTED_DATA: 'Data rekonstruksi',
  HYPOTHETICAL_SCENARIO: 'Asumsi hipotetis', UNVERIFIED_PARAMETER: 'Belum terverifikasi',
  VERIFIED_FOR_WINDOW: 'Dilaporkan terverifikasi untuk jendela'
}
let template, scenario, result, dispatch = 0, request, timer

function nodeValue(id, value) {
  get(id).value = value ?? ''
}
function setEvidence(key, value, source) {
  scenario.evidence[key] = draftRecord(value, source)
}
function productionWindow() {
  const {transit_windows, lag_windows} = scenario.parameters
  if ([transit_windows, lag_windows].includes(null)) return null
  const position = dispatch + Number(transit_windows) + Number(lag_windows)
  return Number.isInteger(position) && position >= 0 && position < scenario.windows.length ? position : null
}
function syncCompact() {
  const position = productionWindow()
  nodeValue('lot', scenario.proposed_lot[dispatch])
  nodeValue('offer', scenario.parameters.transfer_price)
  nodeValue('billing', position === null ? null : scenario.parameters.primary_billable_cap[position])
  get('billing').disabled = position === null
}
function stageDetails() {
  const fields = get('fields')
  fields.replaceChildren()
  const group = make('fieldset')
  group.append(make('legend', 'Parameter lot, waktu dan biaya'))
  for (const [key, value] of Object.entries(scenario.parameters)) {
    const list = Array.isArray(value)
    const container = list ? make('fieldset') : group
    if (list) container.append(make('legend', labels[key]))
    for (const [index, amount] of (list ? value : [value]).entries()) {
      const label = make('label', list ? scenario.windows[index] : labels[key])
      const input = make('input')
      input.type = 'number'
      input.step = 'any'
      input.inputMode = 'decimal'
      input.min = '0'
      input.value = amount ?? ''
      input.placeholder = 'Belum diketahui'
      input.dataset.parameter = key
      input.dataset.index = index
      label.append(input)
      container.append(label)
    }
    if (list) fields.append(container)
  }
  fields.prepend(group)
}
function renderEvidence() {
  get('provenance').replaceChildren(...Object.entries(scenario.evidence).flatMap(([key, item]) => [
    make('dt', labels[key] || key), make('dd', evidenceText[item.status] + ' · ' + item.source)
  ]))
}
function install(next, selected = 0) {
  scenario = structuredClone(next)
  dispatch = selected
  const context = scenario.scenario_type === 'facility_context'
  const {donor, receiver, logistics} = scenario.profiles
  get('evidence-kind').textContent = context ? 'Konteks lokasi · parameter skenario' : 'Skenario hipotetis'
  get('context-line').textContent = context ? donor.name + ' → ' + receiver.name : 'Kasus anonim R05 · jendela ilustratif'
  get('profile-context').textContent = context ?
    'Sumber identitas: ' + (donor.observed ?? 'periode belum diketahui') + ' · ' + (receiver.observed ?? 'periode belum diketahui') +
    '. Jarak jalan: ' + units(logistics.road_km, 'km') + '. Waktu jalan: ' + units(logistics.travel_hours, 'jam') +
    '. Pemanfaatan di asal, pelepasan, mutu, operasi, izin, kontrak dan kemitraan perlu konfirmasi tersendiri.' :
    'Identitas donor dan penerima anonim. Jarak jalan dan waktu jam tidak digunakan oleh kasus acuan.'
  get('example-timing').hidden = context
  get('dispatch').replaceChildren(...scenario.proposed_lot.map((_, i) => {
    const option = make('option', scenario.windows[i])
    option.value = i
    return option
  }))
  nodeValue('dispatch', selected)
  nodeValue('clearance', scenario.route_clearance)
  get('consent').checked = scenario.assumption_consent
  get('assumptions').replaceChildren(...scenario.assumptions.map(text => make('li', text)))
  stageDetails()
  syncCompact()
  renderEvidence()
}
function clearResults(message, immediate = false) {
  request?.abort()
  request = null
  clearTimeout(timer)
  result = null
  get('export-case').disabled = true
  get('analysis').setAttribute('aria-busy', 'true')
  get('status').textContent = message
  for (const id of ['timeline', 'energy-flow', 'frontier-plot', 'frontier-table', 'negotiation']) get(id).replaceChildren()
  for (const id of ['compatible', 'frontier-alt']) get(id).textContent = ''
  if (!immediate) timer = setTimeout(compute, 320)
}
function setParameter(key, value, index) {
  const current = scenario.parameters[key]
  if (Array.isArray(current)) current[index] = value
  else scenario.parameters[key] = value
  setEvidence(key, scenario.parameters[key])
  const counterpart = get('fields').querySelector('[data-parameter="' + key + '"][data-index="' + (index ?? 0) + '"]')
  if (counterpart && counterpart !== document.activeElement) counterpart.value = value ?? ''
}
const fieldValue = el => el.value === '' ? null : el.value

get('form').addEventListener('input', event => {
  if (!scenario) return
  const el = event.target
  if (!el.matches('select, input:not([type=file])')) return
  if (el.validity.badInput) {
    clearResults('Periksa format angka. Gunakan nilai desimal yang valid.', true)
    get('analysis').setAttribute('aria-busy', 'false')
    return
  }
  const value = fieldValue(el)
  if (el.id === 'dispatch') {
    dispatch = Number(value)
    syncCompact()
  } else if (el.id === 'lot') {
    scenario.proposed_lot[dispatch] = value
    setEvidence('proposed_lot', scenario.proposed_lot)
  } else if (el.id === 'billing') {
    setParameter('primary_billable_cap', value, productionWindow())
  } else if (el.id === 'offer') {
    setParameter('transfer_price', value)
  } else if (el.id === 'clearance') {
    scenario.route_clearance = value
    setEvidence('route_clearance', value === 'UNKNOWN' ? null : value)
  } else if (el.id === 'consent') {
    scenario.assumption_consent = el.checked
  } else if (el.dataset.parameter) {
    setParameter(el.dataset.parameter, value, Number(el.dataset.index))
    syncCompact()
  }
  renderEvidence()
  clearResults('Menghitung ulang skenario…')
})

function renderTimeline(response) {
  const {lot, alternative} = response
  const {generated, releasable, arrival_capacity, process_capacity, export_headroom, primary_billable_cap} = scenario.parameters
  const boxes = scenario.windows.map((name, i) => {
    const panel = make('section', undefined, 'window' + (i === dispatch ? ' active' : ''))
    panel.append(make('h3', name))
    if (i < releasable.length) panel.append(make('p', 'Dihasilkan ' + units(generated[i], 'm³') + ' · dapat dilepas ' + units(releasable[i], 'm³')))
    panel.append(make('p', 'Ruang terima ' + units(arrival_capacity[i], 'm³')),
      make('p', 'Ruang proses ' + units(process_capacity[i], 'm³')),
      make('p', 'Ruang ekspor ' + units(export_headroom[i], 'kWh')),
      make('p', 'Ruang tagih utama ' + units(primary_billable_cap[i], 'kWh')))
    for (const row of lot.compatibility.filter(row => Number(row.proposed) > 0)) {
      if (row.dispatch === i) panel.append(make('strong', 'Usulan ' + units(row.proposed, 'm³') + ' →'))
      if (row.arrival === i) panel.append(make('p', 'Tiba dari ' + scenario.windows[row.dispatch] + ', beririsan ' + units(row.compatible, 'm³')))
      if (row.production === i) panel.append(make('p', 'Energi dari lot ' + scenario.windows[row.dispatch]))
    }
    return panel
  })
  get('timeline').replaceChildren(...boxes)
  let line = 'Diajukan ' + units(lot.proposed_m3, 'm³') + ' · maksimum fisik ' + units(lot.physical_max_m3, 'm³') +
    ' · lot dievaluasi ' + units(lot.evaluated_m3, 'm³') + ' · bagian tak tertampung ' + units(lot.unacceptable_m3, 'm³') + '.'
  if (alternative) line += ' Lot penuh tidak terpenuhi. Alternatif eksplisit ' + units(alternative.evaluated_m3, 'm³') +
    ' memberi nilai gabungan ' + rp(alternative.results.joint_net_rp) + '.'
  get('compatible').textContent = line
  const data = lot.results || alternative?.results
  const heading = lot.results ? 'Lot diajukan' : 'Alternatif eksplisit'
  if (!data) return
  const measures = [['Bruto', units(data.gross, 'kWh')], ['Neto', units(data.net, 'kWh')],
    ['Ekspor fisik', units(data.exported, 'kWh')], ['Energi tertagih', units(data.billed, 'kWh')],
    ['Tagihan', rp(data.bill_rp)], ['Kas', rp(data.cash_rp)]]
  get('energy-flow').replaceChildren(...measures.map(([label, amount]) => {
    const cell = make('div')
    cell.append(make('small', heading + ' · ' + label), make('strong', amount))
    return cell
  }))
}

function renderFrontier({samples}, lot) {
  const full = get('frontier-plot')
  const data = samples.map(row => [Number(row.volume), Number(row.joint_net_rp)])
  const maxQ = data.at(-1)[0] || 1
  const hi = Math.max(0, ...data.map(([, value]) => value))
  const lo = Math.min(0, ...data.map(([, value]) => value))
  const span = hi - lo || 1
  const plot = make('div', undefined, 'plot')
  plot.setAttribute('role', 'img')
  plot.setAttribute('aria-label', 'Titik grid volume dan nilai gabungan dalam rupiah. Hasil lengkap tersedia pada tabel.')
  const zero = make('span', undefined, 'zero-line')
  zero.style.top = (hi / span * 100) + '%'
  plot.append(zero)
  data.forEach(([q, value]) => {
    const point = make('span', undefined, 'point' + (value < 0 ? ' loss' : value === 0 ? ' even' : '') +
      (q === Number(scenario.proposed_lot[dispatch]) ? ' selected' : ''))
    point.style.left = (q / maxQ * 100) + '%'
    point.style.top = ((hi - value) / span * 100) + '%'
    point.title = units(q, 'm³') + ' · ' + rp(value)
    plot.append(point)
  })
  const axis = make('div', undefined, 'axis')
  axis.append(make('span', '0 m³'), make('span', units(data.at(-1)[0], 'm³')))
  const legend = make('p', '● Surplus positif · ■ Negatif · ◆ Impas. Rentang sumbu nilai ' + rp(lo) + ' hingga ' + rp(hi) +
    '. Titik terpisah adalah sampel grid, dengan tambahan titik di batas rit bila terjangkau.', 'plot-caption')
  full.replaceChildren(plot, axis, legend)
  const active = lot.results
  const chosen = Number(scenario.proposed_lot[dispatch])
  const jumps = samples.slice(1).flatMap((row, index) => row.trips > samples[index].trips &&
    samples[index].trips > 0 ? [[samples[index], row]] : [])
  jumps.sort((a,b) => Math.abs(Number(a[0].volume) - chosen) - Math.abs(Number(b[0].volume) - chosen))
  if (jumps.length) {
    const [left, right] = jumps[0]
    const pointText = row => units(row.volume, 'm³') + ' · ' + fmt(row.trips) + ' rit · ' + rp(row.joint_net_rp)
    full.append(make('p', 'Perubahan rit pada sampel sekitar lot: ' + pointText(left) + ' → ' + pointText(right) + '.',
      'plot-caption'))
  }
  if (active) get('frontier-alt').textContent = 'Lot diajukan memakai ' + fmt(active.trips) + ' rit · biaya angkut ' +
    rp(active.transport) + ' · biaya bersih donor ' + rp(active.donor_cost) + ' · nilai gabungan ' + rp(active.joint_net_rp) + '.'
  get('frontier-context').textContent = scenario.windows[dispatch] + ' · sampel lot pada satu jendela, tanpa perubahan parameter lain.'
  const table = make('table')
  const title = ['Lot (m³)', 'Rit', 'Logistik (Rp)', 'Neto (kWh)', 'Kas (Rp)', 'Biaya bersih donor (Rp)', 'Gabungan (Rp)']
  const head = table.createTHead().insertRow()
  for (const name of title) {
    const cell = make('th', name)
    cell.scope = 'col'
    head.append(cell)
  }
  const body = table.createTBody()
  for (const row of samples) {
    const tr = body.insertRow()
    for (const key of ['volume', 'trips', 'transport', 'net', 'cash_rp', 'donor_cost', 'joint_net_rp']) {
      tr.insertCell().textContent = fmt(row[key])
    }
  }
  get('frontier-table').replaceChildren(table)
}
function renderOffer({lot, alternative}) {
  const landing = get('negotiation')
  const selected = lot.results ? lot : alternative
  const offer = selected?.offer
  if (!offer || offer.status === 'NOT_APPLICABLE') {
    landing.textContent = 'Interval memerlukan volume yang dapat dievaluasi.';
    return
  }
  const copy = offer.interval ? 'Interval harga ' + rp(offer.interval[0]) + ' sampai ' + rp(offer.interval[1]) + '/m³.' :
    'Interval kosong pada lot ini. Plafon penerima lebih rendah dari batas harga yang dapat diterima bersama.'
  const status = offer.status === 'UNKNOWN' ? 'Harga tawaran belum tersedia.' :
    offer.status === 'WITHIN_INTERVAL' ? 'Tawaran berada dalam interval hipotetis.' : 'Tawaran berada di luar interval.'
  const grid = make('div', undefined, 'offer-grid')
  for (const [label, amount] of [
    ['Minimum ekonomi donor', rp(offer.min_price) + '/m³'], ['Maksimum penerima', rp(offer.max_price) + '/m³'],
    ['Donor', rp(offer.donor_net_rp)], ['Penerima', rp(offer.receiver_net_rp)], ['Gabungan', rp(selected.results.joint_net_rp)]
  ]) {
    const card = make('div')
    card.append(make('small', label), make('strong', amount))
    grid.append(card)
  }
  landing.replaceChildren(make('p', (selected === alternative ? 'Alternatif volume yang dievaluasi. ' : '') + copy + ' ' + status), grid)
}

async function compute() {
  if (!scenario) return
  clearResults('Menghitung skenario…', true)
  const job = new AbortController()
  request = job
  const timeout = setTimeout(() => job.abort('timeout'), 10000)
  try {
    const response = await fetch('/evaluate-route', {
      method: 'POST', headers: {'Content-Type': 'application/json'}, signal: job.signal,
      body: JSON.stringify({scenario, dispatch})
    })
    const data = await response.json()
    if (request !== job) return
    if (!response.ok) throw new Error(response.status === 400 ? data.error : 'Layanan evaluasi tidak tersedia.')
    if (data.frontier) {
      renderTimeline(data)
      renderFrontier(data.frontier, data.lot)
      renderOffer(data)
    }
    result = data
    get('export-case').disabled = false
    get('status').textContent = statuses[data.route.status] +
      (data.evidence.missing.length ? ' Input kosong: ' + data.evidence.missing.map(key => labels[key]).join(', ') + '.' : '')
  } catch (error) {
    if (request !== job || job.signal.aborted && job.signal.reason !== 'timeout') return
    get('status').textContent = responseMessage(error) + ' Input tersimpan di formulir. Tekan Hitung untuk mencoba lagi.'
  } finally {
    clearTimeout(timeout)
    if (request === job) get('analysis').setAttribute('aria-busy', 'false')
  }
}
function responseMessage(error) {
  return error instanceof Error && !['TypeError', 'SyntaxError'].includes(error.name) ? error.message : 'Layanan evaluasi tidak tersedia.'
}
get('form').addEventListener('submit', event => {event.preventDefault(); compute()})
get('reset-case').onclick = () => loadExample(false)
get('aligned').onclick = () => loadExample(false)
get('misaligned').onclick = () => loadExample(true)
function loadExample(late) {
  if (!template) return
  const next = structuredClone(template)
  if (late) {
    next.parameters.generated = [25, 125]
    next.parameters.releasable = [0, 125]
    next.proposed_lot = [0, 100]
  }
  install(next, late ? 1 : 0)
  compute()
}
get('export-case').onclick = () => {
  if (!result) return
  const output = {scenario, frontier_dispatch: dispatch, derived_results: result}
  const url = URL.createObjectURL(new Blob([JSON.stringify(output, null, 2)], {type:'application/json'}))
  const a = make('a')
  a.href = url
  a.download = 'biogrid-skenario-analitis.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
get('import-case').onchange = async event => {
  const file = event.target.files[0]
  event.target.value = ''
  if (!file) return
  try {
    if (file.size > 500000) throw Error('Berkas melampaui batas ukuran 500 kB.')
    const record = JSON.parse(await file.text())
    const selected = record.frontier_dispatch ?? 0
    const candidate = record.scenario ?? record
    if (candidate.schema_version !== template.schema_version) throw Error('Skema analitis tidak cocok. Untuk ekspor lama, gunakan replay.py pada mode tahunan.')
    const validation = await fetch('/evaluate-route', {method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({scenario:candidate, dispatch:selected}), signal:AbortSignal.timeout(10000)})
    if (!validation.ok) throw Error((await validation.json()).error ?? 'Skenario gagal diperiksa.')
    install(candidate, selected)
    await compute()
  } catch (error) {
    get('status').textContent = 'Impor gagal. ' + responseMessage(error)
  }
}
async function init() {
  try {
    const response = await fetch('/analytical-case.json', {signal:AbortSignal.timeout(8000)})
    if (!response.ok) throw Error()
    template = await response.json()
    let next = template
    if (new URLSearchParams(location.search).has('pair')) {
      try {
        const handoff = JSON.parse(sessionStorage.getItem('bg-analytical-context'))
        if (!handoff || handoff.schema_version !== template.schema_version) throw Error()
        next = handoff
      } catch {
        get('status').textContent = 'Konteks Connect tidak tersedia di tab ini. Buka kembali Connect atau muat kasus anonim.'
        get('analysis').setAttribute('aria-busy', 'false')
        return
      }
    }
    install(next)
    await compute()
  } catch {
    get('status').textContent = 'Skenario awal belum dapat dimuat. Muat ulang halaman untuk mencoba lagi.'
    get('analysis').setAttribute('aria-busy', 'false')
  }
}
init()
