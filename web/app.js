const $=id=>document.getElementById(id)
const put=(id,value)=>{$(id).textContent=value}
const make=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node}
const fmt=(n,p=2)=>n===null?'Tidak mengikat':Math.abs(n)>0&&Math.abs(n)<10**(-p)?n.toLocaleString('id-ID',{maximumSignificantDigits:4}):n.toLocaleString('id-ID',{maximumFractionDigits:p})
const priceKey='surplus_value_rp_kwh'
const fields={
  target_kwh:['Target listrik','kWh/tahun','Target historis Tabel 5','Jumlah listrik yang ingin disalurkan.'],
  base_kwh:['Listrik internal neto','kWh/tahun','Rekonstruksi Tabel 3','Produksi sendiri setelah pemakaian internal.'],
  yield_kwh_m3:['Rendemen POME','kWh/m³','Turunan Tabel 3','Listrik neto dari setiap m³ tambahan.'],
  target_value_rp_kwh:['Nilai hingga target','Rp/kWh','Proksi tarif Tabel 5','Nilai setiap kWh baru sebelum target tercapai.'],
  cost_rp_m3:['Biaya gabungan','Rp/m³','Proksi Tabel 8','Tambahan biaya pengadaan dan pengolahan per m³.'],
  donor_opportunity_rp_m3:['Biaya peluang donor','Rp/m³','Asumsi','Nilai yang dilepas di tempat asal. Kredit negatif diperbolehkan jika total biaya tidak negatif.'],
  supply_cap_m3:['Pasokan tambahan','m³/tahun','Asumsi dari volume acuan','Batas bahan eksternal yang tersedia.'],
  admissible_m3:['Kapasitas proses tambahan','m³/tahun','Belum diukur','Batas POME tambahan yang dapat diproses.'],
  machine_cap_kwh:['Kapasitas mesin','kWh/tahun','Belum diukur','Batas produksi listrik total, termasuk listrik internal.'],
  sale_cap_kwh:['Batas penyaluran','kWh/tahun','Belum diukur','Batas listrik total yang dapat diterima jaringan.'],
  [priceKey]:['Nilai surplus','Rp/kWh','Asumsi','Nilai per kWh tambahan setelah target tercapai.']
}
const stages={
  mill:['Pabrik','Pengolahan buah sawit menghasilkan limbah cair atau POME.'],
  supply:['POME','POME tambahan dapat diterima dari luar atau tetap diolah di tempat asal.'],
  digester:['Digester','Mikroba menguraikan POME tanpa oksigen di bawah kubah dan menghasilkan biogas.'],
  gas:['Biogas','Gas yang terkumpul disiapkan sebagai bahan bakar. Model memakai rendemen listrik neto.'],
  machine:['Mesin','Mesin mengubah energi biogas menjadi listrik. Batas ini berlaku juga untuk produksi internal.'],
  grid:['Penyaluran','Hanya listrik yang dapat disalurkan yang dinilai. Surplus tanpa imbalan masih bisa tersalur.']
}
const labels={supply:'pasokan',digester:'kapasitas proses',machine:'kapasitas mesin',grid:'penyaluran',yield:'rendemen nol'}
const names=['Internal','Tetap','Target','Adaptif']
const strategyNames=['Tanpa pembelian','Volume tetap','Kejar target','Adaptif']
const columns=['purchase_m3','sale_kwh','gap_kwh','increment_surplus_kwh','unused_energy_equivalent_kwh','joint_increment_cost_rp','increment_net_rp']
const headers=['Beli (m³)','Tersalur (kWh)','Defisit (kWh)','Surplus baru (kWh)','Tak terpakai (kWh)','Biaya (Rp)','Nilai bersih (Rp)','Status']
const riauHome=document.body.hasAttribute('data-riau')
const portable=window.biogridEmbeddedCases
let clearChanges=true,lastLabel,editStart,config,last,viewer,selected='',opened=false,flat=false,serial=0,timer,controller,preset=0,valid=false
const bindings=list=>list.map(id=>labels[id]).join(', ')
const limited=(id,r)=>r.active.includes(id)||(id==='digester'&&r.active.includes('yield'))
// Keep the current simulation and the same canvas through the entire visit.
const routes={story:'#kasus',lab:'#sim',analysis:'#strategi'}
const titles={story:'question',lab:'labTitle',analysis:'analysisTitle'}
function route(){
  if(location.hash==='#compare')return 'analysis'
  return Object.keys(routes).find(key=>routes[key]===location.hash)||'story'
}
let screen='story',requested=route()
const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches
let indicator,travel
function positionMarker(animate=false){
  const tab=document.querySelector('nav [aria-current="page"]')
  if(!tab?.offsetWidth)return
  const end={left:tab.offsetLeft,width:tab.offsetWidth},start=indicator
  travel?.stop()
  const draw=t=>{
    const left=end.left+(start.left-end.left)*(1-t)
    const width=end.width+(start.width-end.width)*(1-t)
    indicator={left,width}
    $('navLine').style.transform='translateX('+left+'px) scaleX('+width+')'
  }
  if(!start){
    indicator=end
    $('navLine').style.transform='translateX('+end.left+'px) scaleX('+end.width+')'
  }else if(animate===true&&window.Motion&&!reduceMotion()){
    travel=window.Motion.animate(0,1,{type:'spring',stiffness:520,damping:39,mass:.72,onUpdate:draw})
  }else draw(1)
}
const motion=new WeakMap()
function reveal(node,x=0){
  const old=motion.get(node)
  if(!window.Motion||reduceMotion()){
    old?.stop()
    node.style.removeProperty('opacity')
    node.style.removeProperty('transform')
    return
  }
  const start=old?window.getComputedStyle(node):null
  const opacity=start?Number(start.opacity):x ? .25 : .68
  const transform=start?start.transform:'translate('+x+'px,'+(x?0:4)+'px)'
  old?.stop()
  const active=window.Motion.animate(node,{opacity:[opacity,1],transform:[transform,'translate(0px,0px)']},
    {duration:x ? .28 : .18,ease:[.2,.82,.22,1]})
  motion.set(node,active)
  active.then(()=>{
    if(motion.get(node)!==active)return
    motion.delete(node)
    node.style.removeProperty('opacity')
    node.style.removeProperty('transform')
  })
}
function navigate(next,write=true,focus=true){
  if(riauHome && next!=='story'){
    location.assign('/allocation.html'+routes[next])
    return
  }
  if(tourActive)endTour()
  if(next==='analysis'&&!valid)next='lab'
  const backwards=screen==='analysis'
  const swap=next!==screen&&(next==='analysis'||screen==='analysis')
  requested=screen=next
  document.body.dataset.screen=next
  for(const id of ['story','lab'])$(id).toggleAttribute('inert',next!==id)
  $('workspace').hidden=next==='analysis'
  $('analysis').hidden=next!=='analysis'
  for(const b of document.querySelectorAll('nav [data-screen-link]')){
    if(b.dataset.screenLink===next)b.setAttribute('aria-current','page')
    else b.removeAttribute('aria-current')
  }
  if(write&&location.hash!==routes[next])location.hash=routes[next]
  positionMarker(focus)
  $('footStudy').querySelector('span').textContent=next==='lab'?'Periksa asumsi':'Sumber dan metode'
  inspectText()
  viewer?.syncOrbit()
  if(swap){
    const target=next==='analysis'?$('analysis'):$('workspace')
    reveal(target,backwards?-16:16)
  }
  if(focus){
    window.scrollTo?.(0,0)
    $(titles[next]).focus?.({preventScroll:true})
  }
}
for(const b of document.querySelectorAll('[data-screen-link]')){
  b.onclick=e=>{e.preventDefault();navigate(b.dataset.screenLink)}
}
window.addEventListener('hashchange',()=>{
  const next=route()
  if(screen!==next)navigate(next,false)
})
window.addEventListener('resize',positionMarker)
document.fonts?.ready.then(positionMarker)
function resultsReady(ready){
  valid=ready
  for(const id of ['export','analyse','compareTab','library','boundary'])$(id).disabled=!ready
}
function inspect(id,instant=false){
  selected=id;opened=false
  viewer?.focus(id,false,instant)
  inspectText()
}
function projectLabel(x,y){
  const dot=$('pin'),line=$('leader')
  const left=100*Math.max(0,Math.min(1,x))+'%',top=100*Math.max(0,Math.min(1,y))+'%'
  dot.setAttribute('cx',left);dot.setAttribute('cy',top)
  line.setAttribute('x2',left);line.setAttribute('y2',top)
}
function nextStage(){
  const order=Object.keys(stages)
  return order[order.indexOf(selected)+1]||''
}
$('sceneNext').onclick=()=>inspect(nextStage())
function inspectText(){
  const last=tourResult||latest()
  if(!last&&!riauHome)return
  $('anchor').hidden=!viewer||flat||!selected||tourActive
  if(selected){
    put('partName',stages[selected][0])
    put('nextPart',nextStage()?'Lanjut ke '+stages[nextStage()][0]+' →':'Lihat seluruh proses')
  }
  if(riauHome){
    put('inspection',selected?stages[selected][1]:'Pilih tahap untuk menjelajahi proses. Model listrik ilustratif. Lubuk Dalam memakai panas boiler.')
    $('cut').hidden=!viewer||flat||selected!=='digester'
    put('cut',opened?'Tutup kubah':'Buka kubah')
    for(const b of document.querySelectorAll('[data-stage]'))b.setAttribute('aria-pressed',String(b.dataset.stage===selected))
    return
  }
  const d=last.results.D
  const extra={
    mill:'Basis sebelum batas mesin dan jaringan '+fmt(last.inputs.base_kwh)+' kWh/tahun.',
    supply:'Pembelian '+fmt(d.purchase_m3)+' m³/tahun.',
    digester:'Batas proses '+fmt(last.inputs.admissible_m3)+(last.inputs.admissible_m3===null?'':' m³/tahun')+'.',
    gas:'Rendemen '+fmt(last.inputs.yield_kwh_m3,4)+' kWh/m³.',
    machine:'Potensi tambahan tak terpakai '+fmt(d.unused_energy_equivalent_kwh)+' kWh.',
    grid:fmt(d.sale_kwh)+' kWh tersalur, defisit '+fmt(d.gap_kwh)+' kWh.'
  }
  const sentence=selected?stages[selected][1]+' '+extra[selected]+(limited(selected,last)?' Batas aktif.':''):
    (screen==='story'?'Pilih bagian pabrik untuk melihat cara limbah menjadi listrik.':
    (d.purchase_m3?'Pasokan luar '+fmt(d.purchase_m3)+' m³/tahun. ':'Tidak ada pasokan luar. ')+
    (last.active.length?'Batas aktif pada '+bindings(last.active)+'. ':'')+'Pilih tahap untuk menelusuri proses.')
  put('inspection',opened?'Lapisan cokelat menggambarkan POME. Gas terkumpul di bawah kubah. Susunan terurai ini hanya menjelaskan proses, tanpa menunjukkan tinggi cairan aktual.':sentence)
  $('cut').hidden=!viewer||flat||selected!=='digester'
  put('cut',opened?'Tutup kubah':'Buka kubah')
  for(const b of document.querySelectorAll('[data-stage]')){
    b.setAttribute('aria-pressed',String(b.dataset.stage===selected))
    b.classList.toggle('limited',limited(b.dataset.stage,last))
  }
}
function changeView(useFlat){
  flat=useFlat
  $('readout').hidden=flat||!last
  $('flat').hidden=!flat
  $('world').hidden=flat
  $('tools').hidden=flat||!viewer
  $('toggle').hidden=!viewer
  viewer?.syncOrbit()
  put('mode',flat?'Skema konseptual':'Model konseptual')
  put('toggle',flat?'Model 3D':'Skema 2D')
  inspectText()
}
async function setupViewer(){
  for(const [id,[name]] of Object.entries(stages)){
    const button=make('button',name)
    button.dataset.stage=id
    button.onclick=()=>inspect(selected===id?'':id)
    $('steps').append(button)
  }
  function fallback(){viewer?.dispose();viewer=null;changeView(true)}
  try{
    if(location.search.includes('flat=1'))return fallback()
    const mod=await import('./view.mjs')
    viewer=mod.viewport($('world'),inspect,fallback,projectLabel)
    if(tourResult||last)viewer.update(tourResult||last)
    changeView(false)
    if(selected)viewer.focus(selected)
  }catch(e){console.warn('3D tidak tersedia',e);fallback()}
}
$('toggle').onclick=()=>changeView(!flat)
$('cut').onclick=()=>{opened=!opened;viewer.focus(selected,opened);inspectText()}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>viewer?.adjust(b.dataset.view)

function displayScene(r){
  const d=r.results.D
  const cap=r.inputs.supply_cap_m3
  put('allocation','POME luar   '+fmt(d.purchase_m3)+' / '+fmt(cap)+' m³')
  $('portion').style.width=(cap?100*d.purchase_m3/cap:0)+'%'
  $('readout').hidden=flat||!viewer
  $('flat').replaceChildren()
  const stats=['Sumber internal',fmt(d.purchase_m3)+' m³ eksternal','Tanpa oksigen',fmt(r.inputs.yield_kwh_m3)+' kWh/m³','Pembangkit',fmt(d.sale_kwh)+' kWh']
  Object.entries(stages).forEach(([id,[name]],i)=>{
    const b=make('button',name)
    b.dataset.stage=id
    b.append(make('small',stats[i]))
    b.onclick=()=>inspect(id)
    $('flat').append(b)
  })
  try{viewer?.update(r)}catch(e){
    console.warn('Skema 2D aktif',e)
    viewer?.dispose();viewer=null;changeView(true)
  }
  inspectText()
}
function controls(){
  Object.entries(fields).forEach(([key,[title,unit,source,description]],i)=>{
    if(key===priceKey)return
    const label=make('label',title+' ('+unit+')')
    label.htmlFor=key
    const input=document.createElement('input')
    input.type='number';input.id=key;input.step='any'
    input.min=key==='donor_opportunity_rp_m3'?-config.bounds[key]:0
    input.max=config.bounds[key]
    input.required=config.defaults[key]!==null
    if(!input.required)input.placeholder='Tanpa batas'
    const help=make('small',description+' '+source+'.')
    help.id='help-'+key;input.setAttribute('aria-describedby',help.id)
    const item=document.createElement('div')
    item.append(label,input,help)
    $(i<4?'basic':'technical').append(item)
    input.oninput=()=>calculate(130)
  })
  config.presets.forEach(([name],i)=>{
    const o=make('option',name);o.value=i;$('preset').append(o)
  })
  $(priceKey).max=portable?2000:config.bounds[priceKey]
  $(priceKey).required=true
  $(priceKey).step=portable?'1':'any'
  if(portable){$('library').hidden=true;$('edit').hidden=true;$('portable').hidden=false}
}
function setPreset(i,reset=false){
  clearChanges=reset
  editStart=null
  preset=i
  $('preset').value=i
  const [,note,values]=config.presets[i]
  put('note',note)
  for(const [key,value] of Object.entries({...config.defaults,...values}))$(key).value=value??''
  calculate()
}
function message(text){
  put('feedback',text)
  put('validation',text)
}
function validInput(k){
  const el=$(k)
  return el.validity.valid&&(el.value===''||Math.abs(Number(el.value))>=1e-8||Number(el.value)===0)
}
function calculate(delay=0){
  const ticket=++serial
  clearTimeout(timer);controller?.abort()
  resultsReady(false);$('retry').hidden=true
  $('feedback').classList.remove('problem')
  const inputs={}
  let error=''
  for(const k of Object.keys(fields)){
    const el=$(k),ok=validInput(k)
    el.setAttribute('aria-invalid',String(!ok))
    if(!ok&&!error)error=fields[k][0]+' harus '+(portable&&k===priceKey?'bilangan bulat ':'')+'antara '+fmt(Number(el.min))+' dan '+fmt(Number(el.max))+'.'
    inputs[k]=el.value===''?null:Number(el.value)
  }
  if(inputs.cost_rp_m3+inputs.donor_opportunity_rp_m3<0)error='Jumlah biaya dan biaya peluang harus minimal nol.'
  if(error){$('feedback').classList.add('problem');message(error+' Hasil sebelumnya tetap ditampilkan.');return}
  const assumed={...config.defaults,...config.presets[preset][2]}
  const changed=Object.keys(inputs).filter(k=>inputs[k]!==assumed[k])
  const adjusted=changed.filter(k=>k!==priceKey)
  put('note',adjusted.length?'Diubah dari acuan skenario. '+adjusted.map(k=>fields[k][0]).join(', ')+'.':
    changed.length&&[1,2].includes(preset)?'Nilai listrik surplus diubah untuk uji skenario.':config.presets[preset][1])
  if(inputs[priceKey]>Number($('price').max))$('price').max=Math.ceil(inputs[priceKey])
  $('price').step=Number.isInteger(inputs[priceKey])?'1':'any'
  $('price').value=inputs[priceKey]
  // Keep the thumb and the fill together even during a slow calculation.
  $('price').style.setProperty('--filled',100*inputs[priceKey]/Number($('price').max)+'%')
  for(const id of ['zero','below','above','try']){
    const b=$(id)
    b.setAttribute('aria-pressed',String(Number(b.dataset.price)===inputs[priceKey]))
  }
  const label=config.presets[preset][0]+(changed.length?' (diubah)':'')
  const base=editStart||{result:last,label:lastLabel}
  message(last?'Menghitung… Hasil sebelumnya tetap terlihat.':'Menghitung…')
  timer=setTimeout(async()=>{
    controller=new AbortController()
    const timeout=setTimeout(()=>{if(ticket===serial)controller.abort()},8000)
    try{
      const r=await evaluate(inputs,preset,controller.signal)
      if(ticket!==serial)return
      last=r
      lastLabel=label
      render(r)
      compareChange(base,r,label)
      clearChanges=false
      put('analysisContext',label+' / Nilai surplus Rp'+fmt(inputs[priceKey])+'/kWh')
      put('analysisDecision',$('decision').textContent+' / '+fmt(r.results.D.purchase_m3)+' m³/tahun')
      put('analysisWhy',$('why').textContent+' '+$('limits').textContent)
      resultsReady(true)
      if(requested==='analysis'&&screen!=='analysis')navigate('analysis',false,false)
      message((r.source_mode==='preset_snapshot'?'Hasil preset tersimpan. ':'')+label+' / '+fmt(r.results.D.purchase_m3)+' m³ per tahun. '+(r.results.D.status==='target_met'?'Target tercapai.':'Defisit '+fmt(r.results.D.gap_kwh)+' kWh.'))
      put('validation','D membeli '+fmt(r.results.D.purchase_m3)+' m³/tahun. Defisit '+fmt(r.results.D.gap_kwh)+' kWh/tahun.')
    }catch(e){
      if(ticket!==serial)return
      $('feedback').classList.add('problem')
      if(!last)navigate('lab',false,false)
      message((e.message==='Periksa nilai parameter.'?e.message:'Layanan hitung belum tersedia. Coba lagi atau pilih preset untuk memakai hasil tersimpan.')+(last?' Hasil sebelumnya tetap ditampilkan.':''))
      $('retry').hidden=false
      console.error(e)
    }finally{clearTimeout(timeout)}
  },delay)
}
function strategyStatus(r,row){
  if(row.status==='infeasible_material')return 'Tidak layak ('+bindings(r.fixed_blocks)+')'
  return row.status==='target_met'?'Tercapai':'Defisit'
}
// On small screens keep the four alternatives in view and choose the measured quantity.
const metricNames=['Pembelian POME (m³)','Listrik tersalur (kWh)','Defisit (kWh)','Surplus baru (kWh)','Energi tak terpakai (kWh)','Biaya tambahan (Rp)','Nilai bersih tambahan (Rp)']
for(const [index,title] of metricNames.entries()){
  const option=make('option',title)
  option.value=index
  $('metric').append(option)
}
$('metric').value='0'
function chooseMetric(){
  const index=Number($('metric').value)
  for(const row of $('rows').children){
    for(let j=0;j<columns.length;j++)row.children[j+1].classList.toggle('chosen',index===j)
  }
}
function chartRow(name,value,status,part,start=0){
  const row=make('div',''),title=make('div',''),track=make('div','')
  row.className='chartRow'
  title.className='row'
  title.append(make('strong',name),make('span',value))
  row.append(title)
  if(part!==null){
    track.className='rail'
    const fill=make('i','')
    fill.style.left=start+'%'
    fill.style.width=part+'%'
    track.append(fill)
    track.setAttribute('aria-hidden','true')
    row.append(track)
  }
  row.append(make('small',status))
  return row
}
function rank(r){
  const j=Number($('metric').value),key=columns[j]
  const data=Object.values(r.results).map(row=>row[key]).filter(n=>n!==null)
  const lo=Math.min(0,...data),span=Math.max(0,...data)-lo||1
  $('ranking').replaceChildren(...Object.entries(r.results).map(([id,row],i)=>{
    const n=row[key],status=strategyStatus(r,row)
    const bar=chartRow(id+' · '+strategyNames[i],n===null?'Tidak layak':fmt(n,j>4?0:2),
      n===null?'Terbatas oleh '+bindings(r.fixed_blocks):status==='Defisit'?'Kurang '+fmt(row.gap_kwh)+' kWh':'Target tercapai',
      n===null?null:Math.abs(n)/span*100,(Math.min(n,0)-lo)/span*100)
    if(n<0)bar.classList.add('negative')
    return bar
  }))
}
$('metric').onchange=()=>{chooseMetric();rank(last);reveal($('ranking'))}
function table(r){
  $('rows').replaceChildren()
  Object.entries(r.results).forEach(([key,row],i)=>{
    const tr=make('tr','')
    tr.append(make('th',key+'  '+names[i]))
    const vals=columns.map(k=>row[k]===null?'N/A':fmt(row[k],k.endsWith('_rp')?0:2))
    vals.push(strategyStatus(r,row))
    vals.forEach((v,j)=>{
      const td=make('td',v);td.dataset.label=headers[j]
      tr.append(td)
    })
    $('rows').append(tr)
  })
  chooseMetric()
  rank(r)
  const diff=r.fixed_minus_adaptive
  put('difference',!diff?'Volume tetap B melebihi batas '+bindings(r.fixed_blocks)+'. Angka B tidak tersedia.':
    !diff.less_m3?'B dan D membeli volume yang sama.':
    'D membeli '+fmt(Math.abs(diff.fraction)*100)+'% lebih '+(diff.less_m3>0?'sedikit':'banyak')+' dari B. Selisih biaya model (B dikurangi D) Rp'+fmt(diff.cost_rp,0)+' per tahun. Ini perbandingan simulasi.')
}
// Explain the engine's selected row. No optimization or threshold math here.
function explainZero({inputs:x,results:{A,C},threshold,useful_cap,active}){
  if(x.machine_cap_kwh===0)return 'Kapasitas mesin nol. POME tambahan tidak bisa diubah menjadi listrik.'
  if(x.sale_cap_kwh===0)return 'Batas penyaluran nol. Tidak ada listrik yang dapat diterima jaringan.'
  if(!x.yield_kwh_m3)return 'Rendemen nol. Setiap m³ POME tambahan menghasilkan 0 kWh.'
  if(!x.supply_cap_m3)return 'Tidak ada pasokan luar yang tersedia untuk dibeli.'
  if(x.admissible_m3===0)return 'Kapasitas proses tambahan nol. Pembangkit tidak bisa menerima POME lagi.'
  if(!useful_cap)return 'Listrik internal sudah mencapai batas '+bindings(active)+'. Pembelian tidak menambah listrik tersalur.'
  if(A.status==='target_met')return 'Listrik internal sudah memenuhi target. Nilai surplus tidak cukup untuk membuat pembelian tambahan lebih menguntungkan.'
  if(C.increment_net_rp<0){
    const cost=x.donor_opportunity_rp_m3>0?'Dengan biaya peluang donor, biaya':'Biaya'
    return cost+' per kWh mencapai Rp'+fmt(threshold)+', melebihi nilai listrik hingga target Rp'+
      fmt(x.target_value_rp_kwh)+'. Strategi C akan mengurangi nilai bersih sebesar Rp'+fmt(-C.increment_net_rp,0)+'/tahun dibandingkan A.'
  }
  return 'Tidak ada kenaikan nilai bersih yang berarti. Untuk hasil setara, model memilih pembelian terkecil.'
}
function pairRow(name,before,after,unit,places=2){
  const display=n=>n===null?'Tidak mengikat':fmt(n,places)+' '+unit
  const row=make('div','')
  const values=make('dd','')
  const prior=make('span',display(before)),current=make('strong',display(after))
  if(before===after){
    values.append(current,make('span','(tetap)'))
  }else{
    values.append(prior,make('span','menjadi'),current)
  }
  row.append(make('dt',name),values)
  return row
}

// A drag is one comparison even when multiple evaluations finish mid-gesture.
function compareChange(base,r,label){
  $('delta').hidden=true
  if(clearChanges||!base.result){
    $('changes').hidden=true
    put('changed','')
    return
  }
  const before=base.result
  const keys=Object.keys(fields).filter(k=>r.inputs[k]!==before.inputs[k])
  if(!keys.length&&base.label===label){
    if(editStart===base){$('changes').hidden=true;put('changed','')}
    return
  }
  const a=before.results.D,b=r.results.D
  put('fromTo',base.label===label?'Penyuntingan pada '+label+'.':'Dari '+base.label+' ke '+label+'.')
  $('inputChanges').replaceChildren(...keys.map(k=>
    pairRow(fields[k][0],before.inputs[k],r.inputs[k],fields[k][1],8)))
  if(!keys.length)$('inputChanges').append(make('div','Kedua preset memakai parameter yang sama.'))
  $('outputChanges').replaceChildren(
    pairRow('Pembelian POME',a.purchase_m3,b.purchase_m3,'m³'),
    pairRow('Defisit',a.gap_kwh,b.gap_kwh,'kWh'),
    pairRow('Nilai bersih tambahan',a.increment_net_rp,b.increment_net_rp,'Rp',0))
  const delta=b.purchase_m3-a.purchase_m3
  $('delta').hidden=!delta
  if(delta){
    const peak=Math.max(a.purchase_m3,b.purchase_m3)
    $('delta').replaceChildren(...[a,b].map((item,i)=>{
      const row=make('div',''),bar=make('i','')
      bar.style.width=100*item.purchase_m3/peak+'%'
      row.append(make('span',i?'Sekarang':'Sebelum'),bar,make('b',fmt(item.purchase_m3)+' m³'))
      return row
    }))
  }
  const onlyPrice=keys.length===1&&keys[0]===priceKey
  const movement=delta?'Pembelian '+(delta>0?'naik':'turun')+' '+fmt(Math.abs(delta))+' m³/tahun.':'Volume pembelian tetap.'
  put('changed',onlyPrice?'Rp'+fmt(before.inputs[priceKey])+' → Rp'+fmt(r.inputs[priceKey])+'/kWh. '+movement:movement)
  $('changes').hidden=false
}
// Only suggest input values. Python determines every resulting allocation.
function offerTrials(threshold,active){
  const limit=Number($(priceKey).max)
  const canCross=threshold!==null&&threshold>0&&Math.floor(threshold)+1<=limit
  const lower=canCross?Math.ceil(threshold)-1:null
  const upper=canCross?Math.floor(threshold)+1:null
  for(const [id,value] of [['zero',0],['below',lower],['above',upper],['try',1575]]){
    const button=$(id)
    button.hidden=value===null||(id==='below'&&value===0)||(id==='try'&&[lower,upper].includes(1575))
    if(button.hidden)continue
    button.dataset.price=String(value)
    button.textContent='Rp'+fmt(value)
    button.setAttribute('aria-pressed',String(value===active))
    button.onclick=()=>price(value)
  }
  const trials=$('zero').parentNode
  const ordered=Array.from(trials.children).sort((a,b)=>Number(a.dataset.price||0)-Number(b.dataset.price||0))
  if(ordered.some((button,i)=>trials.children[i]!==button))trials.append(...ordered)
  const cost=threshold===null?'Biaya per kWh tidak terdefinisi karena rendemen nol.':
    'Biaya tambahan Rp'+fmt(threshold,4)+'/kWh.'
  put('boundary',cost+(canCross?' Coba Rp'+fmt(lower)+' lalu Rp'+fmt(upper)+'.':''))
  $('boundary').textContent+=' Lihat hitungan ↗'
  $('price').setAttribute('aria-valuetext','Rp'+fmt(active)+' per kWh')
}
function render(r){
  const {results:{A,C,D:d},inputs:x,threshold:t}=r
  const q=d.purchase_m3,deficit=d.status==='target_unmet',over=d.increment_surplus_kwh>1e-7
  const physical=C.status==='target_unmet'
  const previousDecision=$('decision').textContent
  put('decision',!q?'Tidak perlu membeli POME':over?'Beli POME melebihi kebutuhan target':deficit?'Beli sesuai kapasitas tersedia':'Beli POME hingga target tercapai')
  if(screen==='lab'&&previousDecision!==$('decision').textContent)reveal($('decision'))
  put('purchase',fmt(q))
  let why
  if(!q)why=explainZero(r)
  else if(over)why='Nilai '+fmt(d.increment_surplus_kwh)+' kWh di atas target melebihi biaya untuk menghasilkannya.'
  else if(deficit)why='Tambahan listrik bernilai, tetapi volume yang bisa dimanfaatkan belum cukup untuk memenuhi target.'
  else if(x[priceKey]<=t)why=x[priceKey]===0&&t>0?'Listrik di atas target tidak dibayar. Membeli lebih banyak POME hanya menambah biaya.':'Setelah target tercapai, listrik tambahan tidak memberi keuntungan bersih.'
  else why='Ruang tambahan terbatas atau keuntungan berikutnya berada dalam toleransi model.'
  const scale=Math.max(d.sale_kwh,r.target,1)
  put('delivered',fmt(d.sale_kwh)+' kWh tersalur')
  put('gap',deficit?'Kurang '+fmt(d.gap_kwh)+' kWh':'Target tercapai')
  $('flow').style.width=100*d.sale_kwh/scale+'%'
  $('internal').style.width=100*A.sale_kwh/scale+'%'
  put('own','Internal '+fmt(A.sale_kwh)+' kWh')
  put('extra','Tambahan '+fmt(d.sale_kwh-A.sale_kwh)+' kWh')
  $('goal').style.left=100*r.target/scale+'%'
  $('gap').classList.toggle('negative',deficit)
  put('why',why)
  put('limits','Target '+fmt(r.target)+' kWh. '+(physical?'Target tak terjangkau secara fisik. ':deficit?'Target bisa dicapai dengan C, tetapi nilai bersihnya tidak lebih tinggi. ':'')+(r.active.length?'Batas aktif pada '+bindings(r.active)+'.':''))
  const max=portable?2000:Math.min(config.bounds[priceKey],Math.max(2000,Math.ceil(x[priceKey]),Math.ceil((t||0)*1.25)))
  $('price').style.setProperty('--filled',x[priceKey]/max*100+'%')
  $('price').max=max
  $('price').value=x[priceKey]
  $('mark').hidden=t===null||t>max
  if(!$('mark').hidden)$('mark').style.left='calc(8px + (100% - 16px) * '+t/max+')'
  offerTrials(t,x[priceKey])
  const metrics=[['Listrik tersalur',d.sale_kwh,'kWh'],['Defisit',d.gap_kwh,'kWh'],
    ['Biaya tambahan',d.joint_increment_cost_rp,'Rp'],['Nilai bersih tambahan',d.increment_net_rp,'Rp']]
  $('totals').replaceChildren(...metrics.map(([label,n,u])=>{
    const div=make('div','');div.append(make('dt',label),make('dd',u==='Rp'?'Rp'+fmt(n,0):fmt(n)+' kWh'));return div
  }))
  put('values','D menambah '+fmt(d.sale_kwh-A.sale_kwh)+' kWh terhadap A. Nilai listrik tambahan Rp'+fmt(d.increment_value_rp,0)+' dikurangi biaya Rp'+fmt(d.joint_increment_cost_rp,0)+' menghasilkan Rp'+fmt(d.increment_net_rp,0)+'. Biaya per kWh berasal dari biaya gabungan termasuk peluang donor Rp'+fmt(r.joint_cost)+'/m³ dibagi rendemen '+fmt(x.yield_kwh_m3,4)+' kWh/m³.')
  put('version','BIOGRID v'+r.version)
  table(r);displayScene(r);evidence(r)
}
function register(r){
  return Object.fromEntries(Object.entries(fields).map(([k,[label,unit,source,meaning]])=>[k,{
    label,unit,meaning,default:config.defaults[k],classification:r.inputs[k]===config.defaults[k]?source:
      (k==='base_kwh'&&preset===5&&r.inputs[k]===config.presets[5][2][k]?'Penjualan 2019 sebagai asumsi':'Asumsi skenario')
  }]))
}
function evidence(r){
  const a=config.baseline,b=config.sufficient
  const goal=config.defaults.target_kwh
  put('historicalGoal','Target historis '+fmt(goal)+' kWh per tahun · Tabel 5')
  $('history').replaceChildren(...config.history.map(([year,n])=>chartRow(String(year),fmt(n)+' kWh','Kurang '+fmt(goal-n)+' kWh',100*n/goal)))
  $('researchWalk').replaceChildren(
    datum('Produksi bruto',fmt(a.gross_kwh_year)+' kWh'),
    datum('Dipakai sendiri',fmt(a.own_use_kwh_year)+' kWh'),
    datum('Listrik neto',fmt(a.net_kwh_year)+' kWh'),
    datum('Hasil per m³ POME',fmt(config.defaults.yield_kwh_m3,5)+' kWh'),
    datum('Biaya acuan per m³','Rp'+fmt(config.defaults.cost_rp_m3,4)))
  put('netBasis','Tabel 3 memberi produksi bruto tahunan '+fmt(a.gross_kwh_year)+' kWh. Setelah konsumsi sendiri '+fmt(a.own_use_kwh_year)+' kWh, tersisa '+fmt(a.net_kwh_year)+' kWh. Target Tabel 5 sebesar '+fmt(config.defaults.target_kwh)+' kWh/tahun.')
  put('costBasis','Selisih neto dari '+fmt(a.net_kwh_year)+' ke '+fmt(b.net_kwh_year)+' kWh dibagi tambahan '+fmt(r.reference)+' m³ menghasilkan rendemen acuan. Selisih biaya operasi Tabel 8 dibagi volume yang sama menjadi proksi biaya, bukan harga pasar.')
  if(!$('fieldChoice').children.length){
    for(const [key,[name]] of Object.entries(fields)){
      const opt=make('option',name)
      opt.value=key
      $('fieldChoice').append(opt)
    }
    $('fieldChoice').value=priceKey
  }
  showField(r)
  put('citation',config.source+' / BIOGRID v'+r.version+'. Ekspor JSON menyimpan input tanpa pembulatan tampilan.')
}
function showField(r){
  const k=$('fieldChoice').value,v=register(r)[k]
  const val=n=>fmt(n,5)+(n===null?'':' '+v.unit)
  const list=make('dl','')
  list.append(make('dt','Acuan model'),make('dd',val(v.default)),make('dt','Dasar nilai aktif'),make('dd',v.classification))
  $('register').replaceChildren(make('h3',val(r.inputs[k])),make('p',v.meaning),list)
}
$('fieldChoice').onchange=()=>{showField(last);reveal($('register'))}
function study(id){
  for(const b of document.querySelectorAll('[data-study]')){
    const active=b.dataset.study===id
    b.setAttribute('aria-pressed',String(active))
    $(b.dataset.study).hidden=!active
  }
  $('evidence').scrollTop=0
  reveal($(id))
}
for(const b of document.querySelectorAll('[data-study]'))b.onclick=()=>study(b.dataset.study)
$('readSource').onclick=()=>{study('sources');document.querySelector('[data-study="sources"]').focus()}
function download(type){
  if(!valid)return
  const assumed={...config.defaults,...config.presets[preset][2]}
  const scenario=config.presets[preset][0]+(Object.keys(assumed).some(k=>last.inputs[k]!==assumed[k])?' (diubah)':'')
  const doc={scenario,preset,originalConnectPlan:preset===7?connectOrigin:undefined,model:'BIOGRID',...last,evidence:register(last),
    assumptions:['Satu aliran setara per tahun','Null pada batas berarti tidak mengikat','Kapasitas dan tarif surplus hipotetis'],
    baseline:config.baseline}
  const csv=[['version','scenario','strategy',...columns,'status'],...Object.entries(last.results).map(([k,row])=>
    [last.version,scenario,k,...columns.map(c=>row[c]),row.status])].map(a=>a.join(',')).join('\r\n')
  const blob=new Blob([type==='csv'?csv:JSON.stringify(doc,null,2)],{type:type==='csv'?'text/csv':'application/json'})
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob);link.download='BIOGRID-'+last.version+'.'+type
  document.body.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function open(id){$(id).showModal();viewer?.syncOrbit()}
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close()
$('info').onclick=()=>{open('evidence');study('past')}
$('footStudy').onclick=()=>{open('evidence');study(screen==='lab'?'assumptions':'sources')}
$('toTop').onclick=()=>{
  document.querySelector('nav [aria-current="page"]')?.focus({preventScroll:true})
  window.scrollTo({top:0,behavior:reduceMotion()?'instant':'smooth'})
}
$('basis').onclick=()=>{open('evidence');study('assumptions')}
$('edit').onclick=()=>open('settings')
$('export').onclick=()=>open('downloads')
$('csv').onclick=()=>download('csv')
$('json').onclick=()=>download('json')
$('reset').onclick=$('undo').onclick=()=>setPreset(0,true)
$('preset').onchange=e=>setPreset(Number(e.target.value))
$(priceKey).oninput=()=>calculate(120)
function price(n){$(priceKey).value=n;calculate(45)}
$('price').onpointerdown=()=>{editStart={result:last,label:lastLabel}}
$('price').onpointerup=$('price').onpointercancel=$('price').onblur=()=>{editStart=null}
$('price').oninput=e=>price(e.target.value)
$('retry').onclick=()=>config?calculate():location.reload()
// A local handoff is recomputed by the same server before it becomes a preset.
let connectOrigin
async function importPair(){
  if(portable||!location.search.includes('pair=1'))return 0
  try{
    const plan=JSON.parse(sessionStorage.getItem('bg-plan'))
    const response=await fetch('/pair',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(plan)})
    if(!response.ok)throw Error()
    const {scenario}=await response.json()
    const {sites}=await (await fetch('/facilities.json')).json()
    const title=id=>sites.find(s=>s.id===id).name
    connectOrigin=plan
    config.presets.push(['Connect · '+title(plan.supplier)+' → '+title(plan.receiver),
      'Hipotesis satu pasangan. Biaya rata-rata pada volume rencana, bukan tarif terverifikasi.',scenario.inputs])
    return config.presets.length-1
  }catch{
    return -1
  }
}
// Both result paths use the canonical Python engine. Snapshots cover exact presets only.
let snapshotRequest
function loadSnapshots(){
  if(portable)return Promise.resolve(portable)
  if(!snapshotRequest)snapshotRequest=(async()=>{
    const res=await fetch('/preset-results.json',{signal:window.AbortSignal?.timeout?.(8000)})
    if(!res.ok)throw Error('Hasil preset belum tersedia.')
    const bytes=Uint8Array.from(atob(await res.json()),c=>c.charCodeAt(0))
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    return new Response(stream).json()
  })().catch(error=>{snapshotRequest=null;throw error})
  return snapshotRequest
}
async function presetResult(inputs,index){
  const price=inputs[priceKey]
  if(!Number.isInteger(price)||price<0||price>2000)return null
  const snapshots=await loadSnapshots().catch(()=>null)
  if(!snapshots||snapshots.config.version!==config.version)return null
  const [common,series]=snapshots.series[index]||[]
  const point=series?.[price]
  if(!point||Object.keys(inputs).some(key=>key!==priceKey&&inputs[key]!==common.inputs[key]))return null
  return {...common,...point,inputs,...(!portable&&{source_mode:'preset_snapshot'})}
}
async function evaluate(inputs,index,signal){
  if(portable){
    const result=await presetResult(inputs,index)
    if(!result)throw Error('Di luar rentang portabel')
    return result
  }
  const timeout=window.AbortSignal?.timeout?.(5000)
  const requestSignal=signal&&timeout&&window.AbortSignal?.any
    ? window.AbortSignal.any([signal,timeout]) : signal||timeout
  let res
  try{
    res=await fetch('/simulate',{method:'POST',body:JSON.stringify(inputs),
      headers:{'Content-Type':'application/json'},signal:requestSignal})
    if(res.ok)return await res.json()
  }catch(error){
    if(signal?.aborted)throw error
  }
  if(res?.status===400||res?.status===422)throw Error('Periksa nilai parameter.')
  const saved=await presetResult(inputs,index)
  if(saved)return saved
  throw Error('Layanan hitung belum tersedia. HTTP '+(res?.status||'tanpa respons'))
}
const latest=()=>last
const actionable=(title,handler)=>{
  const b=make('button',title)
  b.onclick=handler
  return b
}
function datum(label,value){
  const row=make('div','')
  row.className='datum'
  row.append(make('span',label),make('strong',value))
  return row
}
let tourActive=false,tourResult,tourIndex=0,tourCases,oldStage
const chapters=[
 ['Bangka belum mencapai target listrik','Limbah cair sawit (POME) dapat diolah menjadi biogas. Apakah membeli lebih banyak limbah selalu menguntungkan?','mill'],
 ['Ubah limbah menjadi listrik','Di dalam digester, mikroba menguraikan POME tanpa oksigen. Biogasnya menggerakkan mesin pembangkit.','digester'],
 ['Berhenti saat target tercapai','Jika surplus tidak dibayar, pembelian tambahan setelah target tercapai hanya menambah biaya.','supply'],
 ['Beri nilai pada surplus','Sekarang listrik di atas target juga dibayar. Ini asumsi untuk percobaan.','grid'],
 ['Apa yang membatasi produksi?','Nilai surplus tetap tinggi. Kali ini ruang pengolahan hanya separuh pasokan acuan.','digester']
]
function chapter(i){
  if(!tourActive||!tourCases)return
  const [title,copy,stage]=chapters[i]
  tourIndex=i
  tourResult=tourCases[[0,0,0,1,2][i]]
  const {inputs,results:{D},target,threshold}=tourResult
  put('tourCount','Bangka   /   '+(i+1)+' dari 5 · '+[15,15,20,25,15][i]+' detik')
  $('progress').value=i+1
  put('tourTitle',title);put('tourText',copy)
  const values=$('tourData')
  values.replaceChildren()
  if(!i){
    for(const [year,n] of config.history)values.append(datum('Penjualan '+year,fmt(n)+' kWh'))
    values.append(datum('Target per tahun',fmt(config.defaults.target_kwh)+' kWh'))
  }else if(i===1){
    values.append(datum('Listrik internal neto',fmt(inputs.base_kwh)+' kWh'),datum('Hasil per m³ POME',fmt(inputs.yield_kwh_m3,3)+' kWh'))
  }else{
    values.append(datum('Nilai surplus','Rp'+fmt(inputs[priceKey])+'/kWh'),datum('Biaya per kWh','Rp'+fmt(threshold,4)),
      datum('Pembelian per tahun',fmt(D.purchase_m3)+' m³'),datum('Listrik tersalur',fmt(D.sale_kwh)+' kWh'),
      D.gap_kwh?datum('Kekurangan',fmt(D.gap_kwh)+' kWh'):datum('Surplus baru',fmt(D.increment_surplus_kwh)+' kWh'))
  }
  if(i===4)values.append(datum('Batas pengolahan',fmt(inputs.admissible_m3)+' m³'))
  if(i===2)values.append(datum('Pembelian tetap',fmt(tourResult.results.B.purchase_m3)+' m³'))
  put('tourReason',['Penjualan historis, Tabel 5. Langkah berikutnya memakai model tahunan.','Hasil per m³ merupakan rekonstruksi dari studi Bangka.',
    'Strategi adaptif mencapai target dengan pembelian lebih sedikit daripada volume tetap.',
    'Nilai surplus melampaui biaya per kWh. Model memanfaatkan seluruh pasokan acuan.',
    'Target '+fmt(target)+' kWh tidak terjangkau. Ketersediaan dan kapasitas aktual masih perlu dikonfirmasi.'][i])
  $('tourPrev').disabled=i===0
  put('tourNext',i===4?'Lihat sumber':'Lanjut')
  displayScene(tourResult);inspect(stage)
  if(viewer&&!flat&&i===1){opened=true;viewer.focus(stage,true);inspectText()}
  reveal($('chapter'))
}
function endTour(){
  tourActive=false;tourResult=null;tourCases=null
  document.body.classList.remove('touring')
  $('tour').hidden=true
  if(last){displayScene(last);inspect(oldStage)}
  if(ownsFullscreen&&document.fullscreenElement)document.exitFullscreen?.().catch(()=>{})
  ownsFullscreen=false
  $('startTour').focus()
}
async function beginTour(){
  if(!config||tourActive)return
  if(screen!=='story')navigate('story')
  oldStage=selected
  tourActive=true
  document.body.classList.add('touring')
  $('tour').hidden=false
  $('tourNext').disabled=$('tourPrev').disabled=true
  $('tourExit').focus()
  window.scrollTo?.(0,0)
  put('tourTitle','Menyiapkan demo…')
  for(const id of ['tourCount','tourText','tourData','tourReason'])put(id,'')
  const job=++demoSerial
  ownsFullscreen=!document.fullscreenElement
  if(ownsFullscreen)document.documentElement.requestFullscreen?.().catch(()=>{})
  try{
    // Hold the surplus price constant when testing the processing limit.
    const cases=await Promise.all([0,2,3].map(async i=>{
      const inputs={...config.defaults,...config.presets[i][2]}
      if(i===3)inputs[priceKey]=config.presets[2][2][priceKey]
      return await presetResult(inputs,i)||evaluate(inputs,i)
    }))
    if(!tourActive||job!==demoSerial)return
    tourCases=cases;$('tourNext').disabled=false;chapter(0)
  }catch{if(tourActive&&job===demoSerial)put('tourTitle','Demo belum tersedia. Periksa koneksi ke Cortex.')}
}
$('replay2019').onclick=()=>{
  $('evidence').close();navigate('lab');setPreset(5)
}
$('testBoundary').onclick=()=>{
  $('evidence').close();navigate('lab');$('boundary').click()
}
let demoSerial=0,ownsFullscreen=false
$('startTour').onclick=beginTour
$('tourExit').onclick=endTour
$('tourPrev').onclick=()=>chapter(Math.max(0,tourIndex-1))
$('tourNext').onclick=()=>{
  if(tourIndex<4)chapter(tourIndex+1)
  else{endTour();$('footStudy').click()}
}

let sampleSerial=0
$('boundary').onclick=async()=>{
  if(!valid)return
  const job=++sampleSerial,{threshold:t,inputs:x}=last
  open('economics')
  put('equation',t===null?'Rendemen nol. Biaya tiap kWh tidak dapat dihitung.':
    'Biaya termasuk peluang donor Rp'+fmt(last.joint_cost,4)+'/m³ dibagi '+fmt(x.yield_kwh_m3,5)+' kWh/m³ menghasilkan Rp'+fmt(t,4)+'/kWh.')
  put('samples','Menghitung pilihan…')
  const prices=[...new Set([0,Number(x[priceKey]),1575,...(t===null?[]:[Math.max(0,Math.ceil(t)-1),Math.floor(t)+1])])]
    .filter(n=>n<=Number($(priceKey).max)).sort((a,b)=>a-b)
  try{
    const points=await Promise.all(prices.map(n=>evaluate({...x,[priceKey]:n},preset)))
    if(job!==sampleSerial||!$('economics').open)return
    const peak=Math.max(1,...points.map(r=>r.results.D.purchase_m3))
    $('samples').replaceChildren(...points.map((r,i)=>{
      const d=r.results.D
      const b=actionable('',()=>{$('economics').close();price(prices[i])})
      b.setAttribute('aria-pressed',String(x[priceKey]===prices[i]))
      const bar=make('i','')
      bar.style.width=100*d.purchase_m3/peak+'%'
      b.append(datum('Rp'+fmt(prices[i],6)+'/kWh',fmt(d.purchase_m3)+' m³'),bar,
        make('small','Nilai bersih tambahan Rp'+fmt(d.increment_net_rp,0)+'/tahun'))
      return b
    }))
  }catch{if(job===sampleSerial)put('samples','Perhitungan gagal. Tutup lalu coba lagi.')}
}

// Store only local inputs. Always re-evaluate, including imported files.
const storageKey='biogrid.scenarios.1'
let saved=[],selectedCases=new Set(),saveSerial=0
function checkedInputs(x){
  if(!x||typeof x!=='object'||Object.keys(x).length!==Object.keys(fields).length||
     !Object.keys(fields).every(k=>Number.isFinite(x[k])||(x[k]===null&&config.defaults[k]===null)))throw Error()
  return x
}
function commitCases(items){
  try{
    if(items.length>40){put('saveStatus','Maksimal 40 skenario. Hapus satu untuk melanjutkan.');return}
    window.localStorage.setItem(storageKey,JSON.stringify(items))
    saved=items;selectedCases.clear();listCases()
    put('saveStatus','Perubahan tersimpan di browser ini.')
  }catch{put('saveStatus','Penyimpanan browser tidak tersedia. Gunakan ekspor JSON.')}
}
function listCases(){
  saveSerial++
  $('savedCompare').replaceChildren()
  $('compareSaved').disabled=selectedCases.size!==2
  const rows=$('savedRows')
  rows.replaceChildren()
  saved.forEach(({name,inputs},i)=>{
    const item=make('div',''),label=make('label',''),box=make('input','')
    box.type='checkbox';box.checked=selectedCases.has(i)
    box.onchange=()=>{
      if(box.checked)selectedCases.add(i);else selectedCases.delete(i)
      for(const el of rows.querySelectorAll('input'))el.disabled=selectedCases.size===2&&!el.checked
      saveSerial++;$('savedCompare').replaceChildren();$('compareSaved').disabled=selectedCases.size!==2
    }
    label.append(box,make('strong',name))
    item.append(label,actionable('Buka',async()=>{
      const job=++saveSerial
      try{
        await evaluate(checkedInputs(inputs))
        if(job!==saveSerial||!$('saved').open)return
        $('saved').close()
        const index=7+(connectOrigin?1:0)
        config.presets[index]=[name,'Asumsi tersimpan di perangkat ini.',inputs]
        if(!$('personal')){
          const option=make('option','');option.id='personal';option.value=index;$('preset').append(option)
        }
        put('personal',name);setPreset(index)
      }catch{put('saveStatus','Parameter tidak dapat dihitung.')}
    }),actionable('Salin',()=>commitCases([...saved,{name:(name.slice(0,47)+' salinan'),inputs}])),
    actionable('Ubah nama',()=>{
      const next=window.prompt('Nama skenario',name)?.trim().slice(0,56)
      if(next)commitCases(saved.map((s,j)=>i===j?{...s,name:next}:s))
    }),actionable('Hapus',()=>{if(window.confirm('Hapus '+name+'?'))commitCases(saved.filter((_,j)=>j!==i))}))
    rows.append(item)
  })
}
$('library').onclick=()=>{
  if(!valid||portable)return
  open('saved')
  $('saveCase').disabled=$('importCase').disabled=false
  $('scenarioName').value=lastLabel.slice(0,56)
  selectedCases.clear()
  try{
    const items=JSON.parse(window.localStorage.getItem(storageKey)||'[]')
    if(!Array.isArray(items)||items.length>40)throw Error()
    saved=items.map(s=>({name:String(s.name).slice(0,56),inputs:checkedInputs(s.inputs)}))
    put('saveStatus',saved.length?'Centang dua skenario untuk membandingkan hasil.':'Belum ada skenario tersimpan.')
    listCases()
  }catch{put('saveStatus','Penyimpanan lokal tidak dapat dibaca.');$('saveCase').disabled=true;$('importCase').disabled=true}
}
$('saveCase').onclick=()=>{
  const name=$('scenarioName').value.trim().slice(0,56)
  if(!name){put('saveStatus','Beri nama skenario.');return}
  commitCases([...saved,{name,inputs:last.inputs}])
}
$('importCase').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value=''
  const job=++saveSerial
  try{
    if(file.size>100000)throw Error()
    const doc=JSON.parse(await file.text())
    if(doc.model!=='BIOGRID'||doc.version!==config.version||typeof doc.scenario!=='string')throw Error()
    const inputs=checkedInputs(doc.inputs)
    await evaluate(inputs)
    if(job===saveSerial&&$('saved').open)commitCases([...saved,{name:doc.scenario.slice(0,56),inputs}])
  }catch{put('saveStatus','Pilih ekspor JSON BIOGRID versi model ini, maksimal 100 KB, dengan parameter valid.')}
}
$('compareSaved').onclick=async()=>{
  const pair=[...selectedCases].map(i=>saved[i]),job=++saveSerial
  put('savedCompare','Menghitung dua skenario…')
  try{
    const [a,b]=await Promise.all(pair.map(s=>evaluate(s.inputs)))
    if(job!==saveSerial)return
    const table=make('table','')
    function add(...cells){
      const tr=make('tr','')
      tr.append(...cells.map((text,k)=>make(!k||!table.children.length?'th':'td',text)))
      table.append(tr)
    }
    add('Adaptif per tahun',...pair.map(s=>s.name))
    for(const [key,[title,unit]] of Object.entries(fields)){
      if(a.inputs[key]!==b.inputs[key])add(title+' ('+unit+')',fmt(a.inputs[key],6),fmt(b.inputs[key],6))
    }
    for(const j of [0,1,2,5,6])add(headers[j],...[a,b].map(r=>fmt(r.results.D[columns[j]],j>4?0:2)))
    $('savedCompare').replaceChildren(table)
  }catch{if(job===saveSerial)put('savedCompare','Periksa koneksi dan parameter.')}
}

function commands(){
  const list=[[riauHome?'Studi kasus':'Kasus Bangka','storyTab'],['Buka Cortex','simTab'],[riauHome?'Pelajari studi kasus':'Demo 90 detik','startTour'],
    ['Bandingkan strategi','compareTab'],['Buka riset','info'],['Ekspor hasil','export'],['Skenario saya','library'],
    ['Atur ulang simulasi','reset'],['Jelajahi Connect','connectLink']]
  const query=$('findCmd').value.toLowerCase().trim()
  const items=list.filter(([name,id])=>((riauHome&&!['library','reset','export'].includes(id))||config)&&$(id)&&!$(id).disabled&&!$(id).hidden&&(name+(id==='simTab'?' simulator simulasi':'')).toLowerCase().includes(query))
  $('actions').replaceChildren(...items.map(([name,id])=>actionable(name,()=>{
    $('commands').close()
    if(['library','reset'].includes(id))navigate('lab')
    if(id==='export'&&screen==='story')navigate('lab')
    $(id).click()
  })))
  if(!items.length)put('actions','Tidak ada tindakan yang cocok.')
}
$('launcher').onclick=()=>{
  $('findCmd').value='';commands();open('commands');$('findCmd').focus()
}
$('findCmd').oninput=commands
$('findCmd').onkeydown=e=>{if(e.key==='Enter')$('actions').querySelector('button')?.click()}
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return
  if(tourActive){
    if(e.key==='Escape')endTour()
    if(!tourCases||e.target===$('world'))return
    if(e.key==='ArrowRight')$('tourNext').click()
    if(e.key==='ArrowLeft')$('tourPrev').click()
  }else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
    e.preventDefault();$('launcher').click()
  }
})

async function init(){
  if(riauHome){
    if(location.search.includes('pair=1'))return location.replace('/bangka.html?pair=1#sim')
    if(location.search.includes('riset=1'))return location.replace('/allocation.html#riset')
    if(requested!=='story')return location.replace('/allocation.html'+routes[requested])
    $('export').hidden=true
    $('startTour').disabled=false
    $('startTour').onclick=$('info').onclick=$('footStudy').onclick=()=>location.assign('/allocation.html#riset')
    for(const id of ['storyTab','simTab','compareTab','begin']){
      $(id).onclick=()=>navigate($(id).dataset.screenLink)
    }
    for(const [id,[name]] of Object.entries(stages)){
      const b=make('button',name)
      b.dataset.stage=id
      b.onclick=()=>inspect(id)
      $('flat').append(b)
    }
    positionMarker()
    await setupViewer()
    return
  }
  try{
    if(portable)config=portable.config
    else{
      try{
        const response=await fetch('/config',{signal:window.AbortSignal?.timeout?.(5000)})
        if(!response.ok)throw Error('Konfigurasi model belum tersedia.')
        config=await response.json()
      }catch{
        config=(await loadSnapshots()).config
      }
    }
    const initial=await importPair()
    controls()
    $('startTour').disabled=false
    if(requested!=='analysis')navigate(requested,false,false)
    setPreset(Math.max(0,initial))
    if(initial<0){
      const warning=make('p','Skenario Connect tidak tersedia di tab ini. Menampilkan acuan Bangka.')
      $('preset').before(warning)
    }
    setupViewer()
    if(location.search.includes("riset=1"))$("info").click()
  }catch(e){
    navigate('lab',false,false)
    $('feedback').classList.add('problem')
    message('Model belum dimuat. Coba muat ulang halaman.')
    $('retry').hidden=false
    console.error(e)
  }
}
init()
