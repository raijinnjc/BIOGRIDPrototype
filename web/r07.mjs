import {roll} from './roll.mjs'
import {chapters,showEssay} from './essay.mjs'
const $=id=>document.getElementById(id)
const number=n=>n==null?'Belum diketahui':n.toLocaleString('id-ID',{maximumFractionDigits:3})
function add(parent,tag,text,cls){
  const el=document.createElement(tag)
  if(text!=null)el.textContent=text
  if(cls)el.className=cls
  parent.append(el)
  return el
}
function link(parent,text,url){
  const a=add(parent,'a',text)
  a.href=url
  return a
}
function details(parent,label){
  const section=add(parent,'details')
  add(section,'summary',label)
  return section
}
function table(parent,rows){
  const grid=add(add(parent,'div',null,'scrolltable'),'table')
  rows.forEach((cells,i)=>{
    const tr=add(grid,'tr')
    for(const cell of cells)add(tr,i?'td':'th',cell)
  })
}
function bars(parent,items){
  const list=add(parent,'dl')
  const max=Math.max(1,...items.map(x=>Math.abs(x[1])))
  for(const [label,value,unit] of items){
    add(list,'dt',label)
    const dd=add(list,'dd',number(value)+' '+unit+' ')
    const bar=add(dd,'progress')
    bar.max=max
    bar.value=Math.abs(value)
    bar.setAttribute('aria-label',label+' · besaran absolut')
  }
}
let registry,model,state,result,serial=0,rows=[]
const output=$('output')
const breakdown=$('breakdown')
function research(){
  const ref=(parent,key)=>link(parent,' '+key,registry.sources[key][1])
  for(const [key,[title,url]] of Object.entries(registry.sources)){
    const ref=add($('refs'),'p',title+' ')
    link(ref,'Buka '+key+' ↗',url)
  }
  for(const s of registry.network.sites){
    const p=add($('profiles'),'p',s.name+' · '+s.area+' · '+(s.capacity||'Kapasitas belum diketahui')+'. '+s.note)
    for(const id of [...s.sources,s.historySource].filter(Boolean))ref(p,id)
  }
  const obs=registry.observations
  $('record').textContent='Pada 2022, gangguan pengendali pembakar membuat sebagian gas dibakar di suar. Periksa kondisi alat sebelum menambah umpan.'
  $('cite').textContent='Laporan LCAM · hlm. 16–17 ↗'
  $('cite').title='Pemantauan 19 November 2021 hingga 18 November 2024. Terbit 27 Desember 2024.'
  $('cite').setAttribute('aria-label',$('cite').textContent+' '+$('cite').title)
  $('cite').href=registry.sources.R02[1]
  const {feeding,referenceM3,rsiMonths}=registry.iec
  const feed=add($('history'),'div')
  add(feed,'h3','Umpan POME di Lubuk Dalam')
  for(const year of feeding.filter(y=>!y.through)){
    const row=add(feed,'div',null,'reading')
    add(row,'span',year.year+' · '+number(year.m3)+' m³')
    const share=100*year.m3/referenceM3
    add(row,'strong',number(Math.round(share*100)/100)+'%')
    add(add(row,'div',null,'rail'),'i').style.width=share+'%'
  }
  add(feed,'p','Acuan '+number(referenceM3)+' m³/tahun. Selisih '+number(referenceM3-feeding[1].m3)+' m³ pada 2023 belum menunjukkan kebutuhan pembelian. Data 2024 hanya sampai 18 November.')
  link(feed,'LCAM · Tabel L1 esai ↗',registry.sources.R02[1])
  const rsi=add($('history'),'div')
  add(rsi,'h3','Listrik neto di Rohul Sawit Industri')
  const peak=Math.max(...rsiMonths.map(m=>m[3]))
  for(const i of [3,9,10]){
    const [label,,,value]=rsiMonths[i]
    const month=label.slice(0,3)+(i<8?' 2023':' 2024')
    const row=add(rsi,'div',null,'reading')
    add(row,'span',month)
    add(row,'strong',number(value)+' MWh')
    add(add(row,'div',null,'rail'),'i').style.width=100*value/peak+'%'
  }
  add(rsi,'p','Dari Februari ke Maret, umpan turun 926 m³ tetapi listrik neto naik 81,50 MWh. Volume saja belum menjelaskan hasil energi.')
  link(rsi,'Bandingkan umpan dan listrik','#esai')
  for(const [heading,indices,labels,unit,note] of [
    ['Buah sawit yang diolah',[0,1],['Rancangan','Hingga 2022'],' ton/tahun','Pada awal operasi, volume POME yang diproses kurang dari '+number(obs[2].value)+'% kapasitas desain.'],
    ['Tingkat pengembalian investasi (IRR)',[3,4],['Estimasi awal','Estimasi revisi'],'%','Kedua estimasi historis ini belum memasukkan pendapatan karbon. IRR saat ini belum diketahui.']
  ]){
    const block=add($('history'),'div')
    add(block,'h3',heading)
    indices.forEach((index,i)=>{
      const row=add(block,'div',null,'reading')
      add(row,'span',labels[i])
      add(row,'strong',(index===1?'< ':index===0?'≈ ':'')+number(obs[index].value)+unit)
      add(add(row,'div',null,'rail'),'i').style.width=100*obs[index].value/obs[indices[0]].value+'%'
    })
    add(block,'p',note)
    link(block,'DRAM · hlm. 7–8 ↗',registry.sources.R01[1])
  }
  function pathway(transfer){
    $('mill').textContent=transfer?'PKS lain':'Pabrik'
    $('localPath').setAttribute('aria-pressed',!transfer)
    $('transferPath').setAttribute('aria-pressed',transfer)
    $('study').classList.toggle('external',transfer)
    $('path').textContent=transfer?'Garis putus-putus menunjukkan usulan pengiriman. Mutu dan izin perlu diperiksa.':'Biogas memanaskan boiler. Cairan sisa tetap diolah.'
  }
  $('localPath').onclick=()=>pathway(false)
  $('transferPath').onclick=()=>pathway(true)
  $('realCase').onclick=e=>{e.preventDefault();openCase('research')}
  $('tryCase').onclick=()=>openCase('simulation')
  $('experiment').onclick=()=>{location.hash='panas'}
  function openCase(mode){
    $('case').value='SB-LD'
    $('period').value='day'
    $('basis').value=mode
    preset()
    if(location.hash==='#sim')route()
    else location.hash='sim'
  }
  pathway(false)
}
function select(parent,label,values,current,change){
  const el=add(add(parent,'label',label),'select')
  for(const value of values)el.add(new Option(value,value))
  el.value=current
  el.onchange=()=>{change(el.value);compute()}
}
function edit(validated){
  const sim=state.mode==='simulation'
  $('case').value=state.case
  $('period').value=state.period
  $('basis').value=state.mode
  $('mode').textContent=sim?'Simulasi · aktual TUNDA':'Bukti fasilitas'
  $('caseName').textContent=$('case').selectedOptions[0].text+' · '+(state.technology==='heat'?'Panas boiler':'Listrik')
  $('periodNote').textContent='Ganti periode untuk memulai ulang. Volume dan biaya tetap dihitung per periode.'
  const fields=$('fields')
  fields.replaceChildren()
  $('advanced').open=false
  $('advanced').hidden=!sim
  $('quick').replaceChildren()
  $('reset').hidden=!sim
  $('switch').textContent=sim?'Kembali ke bukti':'Coba simulasi'
  $('switch').classList.toggle('action-button',!sim)
  $('run').classList.toggle('action-button',sim)
  $('run').hidden=!sim
  $('period').closest('label').hidden=!sim
  if(sim){
    const quick=$('quick')
    add(quick,'h3','Ongkos pulang pergi')
    const buttons=add(quick,'div',null,'actions')
    for(const price of (state.technology==='heat'?[350000,500000]:[600000,750000])){
      const btn=add(buttons,'button',money(price))
      btn.type='button'
      btn.onclick=()=>{
        $('field-trip').value=price
        state.inputs.trip=price
        compute()
      }
    }
  }
  if(sim){
    const options=add(fields,'div',null,'controls')
    const name=add(add(options,'label','Nama skenario'),'input')
    name.value=state.name
    name.maxLength=100
    name.onchange=()=>{state.name=name.value;compute()}
    select(options,'Acuan donor',model.baselines,state.baseline,value=>state.baseline=value)
    select(options,'Pembagian nilai',['Dua pihak','Internal grup'],state.internalGroup?'Internal grup':'Dua pihak',v=>state.internalGroup=v==='Internal grup')
    for(const [title,entries] of Object.entries(model.groups)){
      if(!(entries[0][0] in state.inputs))continue
      const section=details(fields,title)
      const group=add(section,'div',null,'parameters')
      for(const [key,label,unit] of entries){
        const quick={trip:'Ongkos lain (Rp/rit)'}
        const holder=add(quick[key]?$('quick'):group,'label',quick[key]||label+(unit==='0/1'?'':' ('+unit+')'))
        if(unit==='0/1'){
          const flag=add(holder,'select')
          flag.add(new Option('Belum diketahui',''))
          flag.add(new Option('Ya','1'))
          flag.add(new Option('Tidak','0'))
          flag.value=state.inputs[key]??''
          flag.onchange=()=>{state.inputs[key]=flag.value===''?null:+flag.value;invalidate()}
          continue
        }
        const el=add(holder,'input')
        el.id='field-'+key
        el.type='number'
        el.min='0'
        el.step='any'
        if(unit==='0/1'||unit==='%')el.max=unit==='%'?100:1
        el.value=state.inputs[key]??''
        el.placeholder='Belum diketahui'
        el.oninput=()=>{
          state.inputs[key]=el.value===''?null:el.valueAsNumber
          invalidate()
        }
      }
    }
    add(fields,'p','Isi emisi proyek tanpa komponen residu, simpan, bocor dan angkut yang dihitung terpisah.')
  }
  compute(validated)
}
function invalidate(pending=false){
  serial++
  result=null
  rows=[]
  // Keep the previous geometry until a complete response replaces it.
  breakdown.hidden=true
  output.inert=true
  output.setAttribute('aria-busy',String(pending))
  for(const key of ['json','csv','print','save'])$(key).disabled=true
  $('status').textContent='Hasil sebelumnya. Hitung ulang untuk menerapkan perubahan.'
}
async function calculate(inputs){
  const response=await fetch('/allocate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(inputs),signal:AbortSignal.timeout(12000)})
  const data=await response.json()
  if(!response.ok)throw Error(data.error)
  return data
}
async function compute(validated){
  invalidate(true)
  const ticket=serial
  for(const b of $('quick').querySelectorAll('button'))b.setAttribute('aria-pressed',b.textContent===money(state.inputs.trip))
  $('status').textContent=''
  const waiting=setTimeout(()=>{
    if(ticket===serial)$('status').textContent=output.children.length?'Menghitung ulang. Hasil sebelumnya masih terlihat.':'Memeriksa data…'
  },160)
  try{
    const data=validated??await calculate(state)
    if(ticket!==serial)return
    result=data
    $('status').textContent=''
    render()
    if($('form').contains(document.activeElement)&&document.activeElement.id==='run'&&matchMedia('(max-width:860px)').matches){
      $('editToggle').setAttribute('aria-expanded','false')
      $('editToggle').focus()
    }
    try{
      sessionStorage.setItem('r07',JSON.stringify(state))
      if(state.mode==='simulation')sessionStorage.setItem('r07.'+state.case,JSON.stringify(state))
    }catch{$('status').textContent='Penyimpanan tab tidak tersedia. Ekspor JSON untuk menyimpan.'}
    for(const key of ['json','csv','print','save'])$(key).disabled=false
  }catch(e){
    if(ticket===serial){
      $('run').hidden=false
      output.setAttribute('aria-busy','false')
      $('editToggle').setAttribute('aria-expanded','true')
      $('status').textContent='Periksa skenario atau coba lagi. '+e.message
    }
  }finally{clearTimeout(waiting)}
}
function curve(parent,points){
  if(points.length<2){
    add(parent,'p','Tidak ada volume positif untuk dibandingkan dalam kondisi ini.')
    return
  }
  const panel=add(parent,'div',null,'experiment')
  add(panel,'h3','Kapan perlu rit tambahan?')
  const jump=points.findIndex(([q,v,n],i)=>i>1&&points[i-1][2]+1===n&&q-points[i-1][0]<=1)
  add(panel,'p','Satu rit = satu perjalanan pulang pergi.')
  const buttons=add(panel,'div',null,'actions')
  const plot=add(panel,'div',null,'plot')
  const min=Math.min(0,...points.map(p=>p[1]))
  const max=Math.max(0,...points.map(p=>p[1]))
  const right=points.at(-1)[0]||1
  const y=n=>100*(max-n)/(max-min||1)
  const x=q=>100*q/right
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 100 100')
  svg.setAttribute('preserveAspectRatio','none')
  svg.setAttribute('aria-hidden','true')
  plot.append(svg)
  points.forEach(([q,v,n],i)=>{
    if(!i)return
    const [last,prev,trips]=points[i-1]
    const line=document.createElementNS(svg.namespaceURI,'path')
    line.setAttribute('d','M'+x(last)+' '+y(prev)+'L'+x(q)+' '+y(v))
    line.setAttribute('stroke',n!==trips?'var(--amber)':'var(--color-accent)')
    if(n!==trips)line.setAttribute('stroke-dasharray','3 4')
    line.setAttribute('vector-effect','non-scaling-stroke')
    svg.append(line)
  })
  add(plot,'i',null,'zero').style.top=y(0)+'%'
  add(plot,'span','Rp0','tick').style.top=y(0)+'%'
  const active=add(plot,'i',null,'dot')
  const axis=add(panel,'div',null,'axis')
  add(axis,'span','0 m³')
  add(axis,'span',number(right)+' m³')
  const slider=add(panel,'input')
  slider.setAttribute('aria-label','Volume POME yang diuji')
  slider.type='range'
  slider.max=points.length-1
  const readout=add(panel,'div',null,'reading')
  readout.setAttribute('aria-live','polite')
  const selected=add(readout,'span')
  const net=add(readout,'strong')
  buttons.after(readout)
  const explanation=add(panel,'p')
  readout.after(explanation)
  add(panel,'small','Manfaat gabungan sebelum uji kedua pihak dan emisi.')
  const picks=new Map()
  function show(i,instant=false){
    const was=net.textContent
    const [q,v,n]=points[i]
    active.style.left=x(q)+'%'
    active.style.top=y(v)+'%'
    slider.value=i
    explanation.textContent=jump>0 && i===jump
      ? 'Dari '+number(points[i-1][0])+' ke '+number(q)+' m³, kebutuhan naik dari '+points[i-1][2]+' ke '+n+' rit. Ongkos bertambah '+money((n-points[i-1][2])*state.inputs.trip)+'.'
      : 'Garis putus-putus menandai rit baru. Di bawah nol berarti rugi.'
    selected.textContent=number(q)+' m³ · '+n+' rit'
    net.textContent=money(v)
    roll(net,was,instant)
    net.style.color=v<0?'var(--amber)':'var(--color-accent)'
    slider.setAttribute('aria-valuetext',selected.textContent+' · '+net.textContent)
    for(const [index,btn] of picks)btn.setAttribute('aria-pressed',index===i)
  }
  if(jump>0)for(const i of [jump-1,jump]){
    const btn=add(buttons,'button',number(points[i][0])+' m³')
    btn.onclick=()=>show(i)
    picks.set(i,btn)
  }
  slider.oninput=()=>show(+slider.value,true)
  show(jump>0?jump-1:points.length-1)
}
const strategyOptions=[
  ['Tanpa kirim','Pabrik asal mengolah sendiri limbahnya. Tidak ada ongkos kirim.'],
  ['Volume tetap','Kirim jumlah yang ditetapkan di pengaturan lanjutan, lalu periksa hasilnya.'],
  ['Penuhi target','Kirim sebanyak yang dibutuhkan penerima, selama batas fisik memungkinkan.'],
  ['Adaptif','Pilih volume dengan manfaat gabungan tertinggi yang lolos pemeriksaan. Jika pengolahan lokal sama baiknya atau lebih baik, jangan kirim.']
]
function describeStrategies(parent){
  const list=add(parent,'dl',null,'methods')
  strategyOptions.forEach(([name,text],index)=>{
    add(list,'dt','ABCD'[index]+' · '+name)
    add(list,'dd',text)
  })
}
function compare(parent,strategies){
  const [,b,c,d]=strategies
  const header=add(parent,'div',null,'compare-head')
  add(header,'h3','Perbandingan strategi')
  const metric=add(header,'select')
  metric.setAttribute('aria-label','Ukuran perbandingan')
  const choices=[
    ['Manfaat gabungan','Rp','joint'],['Bagian asal','Rp','donor'],['Bagian penerima','Rp','receiver'],
    ['Emisi dihindari','kg CO₂e','avoided'],['Energi berguna',state.technology==='heat'?'MJ':'kWh','useful']
  ]
  for(const [label] of choices)metric.add(new Option(label))
  const chart=add(parent,'div',null,'comparison')
  metric.onchange=()=>{
    const former=Array.from(chart.querySelectorAll('.strategy strong'),el=>el.textContent)
    chart.replaceChildren()
    const [,unit,key]=choices[metric.selectedIndex]
    const values=strategies.map(x=>key==='useful'?x.flow?.useful:x[key])
    const lo=Math.min(0,...values.filter(Number.isFinite)),hi=Math.max(0,...values.filter(Number.isFinite))
    const span=hi-lo||1
    strategies.forEach((x,i)=>{
      const row=add(chart,'div',null,'strategy')
      const label=add(row,'div','ABCD'[i]+' · '+strategyOptions[i][0])
      add(label,'small',x.reason?'Ditolak · '+x.reason:(x.volume?number(x.volume)+' m³ · '+x.trips+' rit':'Pengolahan lokal'))
      const rail=add(row,'div',null,'rail')
      const value=values[i]
      if(value!=null){
        const bar=add(rail,'i')
        bar.style.marginLeft=100*(Math.min(value,0)-lo)/span+'%'
        bar.style.width=100*Math.abs(value)/span+'%'
        if(value<0)bar.style.background='var(--amber)'
        if(lo<0&&hi>0)add(rail,'b').style.left=100*-lo/span+'%'
      }
      const total=add(row,'strong',value==null?x.status:unit==='Rp'?money(value):number(value)+' '+unit)
      if(unit==='Rp'&&former[i]?.includes('Rp'))roll(total,former[i])
    })
  }
  metric.onchange()
  describeStrategies(details(parent,'Bagaimana tiap strategi memilih volume?'))
  if(c.volume===d.volume&&d.volume>0)add(parent,'p','C dan D sama. Memenuhi target juga memberi manfaat tertinggi.')
  if(b.reason&&b.joint<0)add(parent,'p','Pada volume tetap '+number(b.volume)+' m³, biaya tambahan melampaui nilai energi yang bisa dimanfaatkan.')
}
const money=v=>(v<0?'−':'')+'Rp'+number(Math.abs(v))
function render(){
  breakdown.replaceChildren()
  breakdown.hidden=false
  output.inert=false
  output.setAttribute('aria-busy','false')
  const lastNet=output.querySelector('.jointResult')?.textContent
  const lastVolume=output.querySelector('.balance>div:last-child strong')?.textContent
  output.replaceChildren()
  const r=result
  const p=state.inputs
  const unit=state.technology==='heat'?'MJ':'kWh'
  const strategy=location.hash==='#strategi'
  const intro=add(output,'section',null,'verdict')
  intro.setAttribute('aria-live','polite')
  add(intro,'small',state.mode==='simulation'?'Hasil simulasi · '+$('period').selectedOptions[0].text:'Keputusan berdasarkan bukti')
  add(intro,'h2',r.preferred==null?r.status:r.preferred?'Kirim '+number(r.preferred)+' m³':r.status==='TOLAK'?'Usulan ditolak':'Tanpa pengiriman')
  if(r.missing.length){
    add(intro,'p',state.mode==='research'
      ?'Pasokan dan kebutuhan pada waktu yang sama belum terverifikasi.'
      :'Lengkapi asumsi di bagian Data yang diperlukan.')

  }
  else{
    const best=r.strategies[3]
    const verdict=add(intro,'p',r.preferred?best.trips+' rit · manfaat gabungan ':r.reason+'. '+r.action)
    if(r.preferred){
      const total=add(verdict,'strong',money(best.joint),'jointResult')
      roll(total,lastNet)
      if(best.deficit)verdict.append(' · Sisa kebutuhan '+number(best.deficit)+' m³')
    }
    add(intro,'small',r.status+' · '+r.binding)
  }
  const road=registry.network.roads[state.case]
  if(road&&state.mode==='research')add(intro,'small','Estimasi jalan pergi '+number(road.outKm)+' km. Akses truk dan waktu tiba belum terverifikasi.')
  if(state.case==='SB-LD'&&state.mode==='research'){
    add(intro,'p',strategy?'Bandingkan pengolahan lokal dengan satu rit 20 m³. Dalam esai, tiga penawaran cangkang menghasilkan margin positif hanya pada potensi teoretis.':'Cortex perlu catatan umpan dan pemakaian uap pada hari yang sama. Connect perlu bukti sisa POME di Sei Buatan.')
  }
  if(state.case==='SB-LD'&&state.mode==='simulation')add(intro,'small','Latihan alokasi terpisah. Uji esai memakai satu rit 20 m³ dengan biaya dan hasil panas berbeda.')
  const actions=add(intro,'div',null,'actions')
  if(state.donor==='SB'&&state.receiver==='LD'){
    link(actions,'Uji panas 20 m³','#panas')
  }else if(state.receiver==='SP')link(actions,'Uji mutu','#mutu')
  else link(actions,'Cek jarak','#jejaring')
  link(actions,'Peta','/connect?case='+state.case+'&basis='+state.mode+(registry.network.cases[state.case]?'&focus=1':''))
  link(actions,strategy?'Cortex':'Bandingkan',strategy?'#sim':'#strategi')
  if(r.missing.length){
    if(strategy){
      add(output,'h3','Apa yang dibandingkan?')
      add(output,'p','Angka perbandingan baru tersedia setelah semua asumsi diisi.')
      describeStrategies(output)
    }
    const evidence=details(breakdown,'Apa yang sudah diketahui?')
    add(evidence,'p','Dampak emisi bersih belum dapat ditentukan.')
    for(const site of (registry.network.cases[state.case]?registry.network:registry).sites.filter(s=>s.id===state.donor||s.id===state.receiver)){
      const note=add(evidence,'p',site.name+' · '+site.note)
      for(const key of [...site.sources,site.historySource].filter(Boolean))link(note,' '+key,registry.sources[key][1])
    }
    const reasons=['Menentukan kekurangan umpan efektif.','Membatasi volume yang bisa dilepas dan diterima.','Menentukan kecocokan jendela dan jumlah rit.','Menguji apakah kedua pihak memperoleh manfaat.','Membatasi nilai energi yang dapat direalisasikan.','Menguji mitigasi terhadap kondisi tanpa transfer.']
    const gaps=details(breakdown,'Data yang diperlukan')
    add(gaps,'p',(r.total-r.missing.length)+' dari '+r.total+' isian tersedia.')
    for(const [title,items] of Object.entries(r.gaps)){
      const index=Object.keys(model.groups).filter(name=>model.groups[name][0][0] in p).indexOf(title)
      add(gaps,'h3',title)
      add(gaps,'p',reasons[index]+' '+items.join(', ')+'.')
    }
    if(!state.baseline)add(gaps,'p','Jalur pengolahan asal menentukan kondisi acuan emisi.')
    return
  }
  const best=r.strategies[3]
  const flow=best.flow
  const names=['A · Internal','B · Lot tetap','C · Target','D · Adaptif']
  rows=[['Strategi','Kirim m³','Sisa defisit m³','Rit','Berguna '+unit,'Sisa '+unit,'Nilai energi Rp','Donor Rp','Penerima Rp','Gabungan Rp','Dihindari kg CO₂e','Status']]
  r.strategies.forEach((x,i)=>rows.push([names[i],x.volume,x.deficit,x.trips,x.flow?.useful,x.flow?.unused,x.flow?.value,x.donor,x.receiver,x.joint,x.avoided,x.status+(x.reason?' · '+x.reason:'')]))
  if(!strategy){
    const balance=add(output,'div',null,'balance')
    for(const [label,v] of [['Tersedia di asal',r.supply],['Kebutuhan efektif',r.demand],['Alokasi pilihan',r.preferred]]){
      const line=add(balance,'div')
      add(line,'span',label)
      const amount=add(line,'strong',number(v)+' m³')
      if(label==='Alokasi pilihan')roll(amount,lastVolume)
      add(add(line,'div',null,'rail'),'i').style.width=100*v/Math.max(r.supply,r.demand,r.preferred,1)+'%'
    }
  }
  if(strategy)compare(output,r.strategies)
  else curve(output,r.curve)
  const calculation=details(breakdown,'Rincian perhitungan')
  const columns=add(calculation,'div',null,'analysisColumns')
  const section=add(columns,'div')
  add(section,'h3','Kebutuhan dan batas pengiriman')
  add(section,'p',(r.total-r.missing.length)+' dari '+r.total+' isian tersedia berdasarkan asumsi.')
  add(section,'p','Kebutuhan efektif '+number(r.demand)+' m³ · Sisa asal '+number(r.supply)+' m³ · Batas kirim '+number(r.capacity)+' m³')
  add(section,'p','Diagnosis penerima · '+r.diagnosis+'. Nilai awal Rp'+number(r.unitValue)+'/m³ diterima.')
  add(section,'p','Potensi pada batas kirim '+number(r.potential.useful)+' '+unit+' · nilai Rp'+number(r.potential.value))
  add(section,'p','Alternatif lokal terbaik '+money(p.local)+'.')
  const process=add(columns,'div')
  add(process,'h3','Jadwal pengiriman dan energi')
  add(process,'p','Berangkat jam '+p.dispatch+' → tiba '+number(r.arrival)+' → proses '+number(r.processing)+' · jendela '+p.start+'–'+p.end+' jam')
  const timeline=add(process,'div',null,'energy-flow')
  for(const [title,time] of [['Kirim',p.dispatch],['Tiba',r.arrival],['Buka',p.start],['Proses',r.processing],['Tutup',p.end]].sort((a,b)=>a[1]-b[1])){
    add(add(timeline,'div',title),'small','Jam '+number(time))
  }
  add(process,'p','Rit paralel dalam satu jendela. Waktu tunggu memerlukan penyimpanan.')
  const stages=state.technology==='heat'?[['Gas (Nm³)',flow.gas],['Panas (MJ)',flow.useful],['Cangkang (kg)',flow.shell]]:
    [['Bruto',flow.gross],['Neto',flow.net],['Internal',flow.onsite],['Ekspor',flow.export],['Diterima',flow.accepted],['Tertagih',flow.billable]]
  const energy=add(process,'div',null,'energy-flow')
  for(const [title,v] of [['POME diterima (m³)',best.received],...stages]){
    const cell=add(energy,'div',number(v))
    add(cell,'small',title+(unit==='kWh'&&!title.includes('POME')?' (kWh)':''))
  }
  add(process,'p','Energi tidak terpakai '+number(flow.unused)+' '+unit+'. Biaya penerima sebelum pembayaran POME Rp'+number(best.cost)+'.')
  add(section,'h3','Emisi · strategi D')
  add(section,'p','Emisi bersih yang dihindari '+number(best.avoided)+' kg CO₂e.')
  bars(section,[['Acuan',best.baseline,'kg CO₂e'],['Proyek',best.project,'kg CO₂e']])
  const full=details(breakdown,'Tabel lengkap strategi A–D')
  table(full,rows.map(row=>row.map(v=>typeof v==='number'?number(v):v??'—')))
  const finances=details(breakdown,'Harga, pembagian manfaat dan sensitivitas')
  const split=add(finances,'div',null,'analysisColumns')
  const finance=add(split,'div')
  add(finance,'h3',state.internalGroup?'Alokasi internal grup':'Pembagian manfaat')
  for(const [i,row] of r.strategies.entries()){
    const valid=row.minimum!=null&&row.minimum<=row.maximum
    add(finance,'p',names[i]+' · '+(row.minimum==null?'Rentang harga tidak terdefinisi':valid?'Rp'+number(row.minimum)+' hingga Rp'+number(row.maximum)+'/m³':'Rentang kosong. Minimum '+number(row.minimum)+' melebihi maksimum '+number(row.maximum)))
  }
  const pricing=add(split,'div')
  if(r.priceTest){
    add(pricing,'h3','Bagaimana harga mengubah bagian tiap pihak?')
    add(pricing,'p','Harga lot B · tiap kenaikan harga menambah bagian donor dan mengurangi bagian penerima dengan nilai yang sama.')
    table(pricing,[['Harga Rp/m³','Donor Rp','Penerima Rp','Gabungan Rp'],...r.priceTest.map(row=>row.map(v=>number(v)))])
  }
  if(r.sensitivity){
    add(pricing,'h3','Sensitivitas pada lot tetap B')
    table(pricing,[['Biaya rit Rp','Nilai '+(unit==='MJ'?'Rp/kg':'Rp/kWh'),'Gabungan Rp'],...r.sensitivity.map(row=>row.map(v=>number(v)))])
  }
}
function preset(){
  if($('case').value==='bangka')return location.assign('/bangka.html#sim')
  state=structuredClone(model.templates[$('case').value][$('basis').value])
  state.period=$('period').value
  edit()
}
// Small group entrances follow Lajur pageMotion, with a longer settling time.
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)')
let entering=[],keyboard=false
document.addEventListener('pointerdown',()=>{keyboard=false},true)
document.addEventListener('keydown',()=>{keyboard=true},true)
function stopEntering(){
  entering.forEach(a=>a.cancel())
  entering=[]
}
motionPreference.addEventListener('change',stopEntering)
document.addEventListener('keydown',stopEntering)
function enter(groups,direction=1){
  stopEntering()
  if(motionPreference.matches||keyboard)return
  const axis=matchMedia('(max-width:860px)').matches?'X':'Y'
  entering=groups.filter(el=>el&&!el.hidden).map((el,i)=>el.animate({
    transform:['translate'+axis+'('+direction*(i?12:8)+'px)','none'],opacity:[.5,1]
  },{duration:i?540:460,delay:Math.min(1,i)*52,fill:'backwards',easing:'cubic-bezier(.22,.78,.24,1)'}))
}
let lessonStep=0,lessonTicket=0
const lessons=[
  ['Bukti','Apakah pabrik perlu pasokan tambahan?','Di Lubuk Dalam, kekurangan umpan pernah tercatat pada 2021 hingga 2024. Kita belum tahu apakah kekurangan itu masih terjadi. Periksa kebutuhan dan pasokan pada hari yang sama.','Uji satu rit'],
  ['Muatan','Berapa nilai satu truk penuh?','Bayangkan pabrik bisa memakai tambahan biogas untuk mengganti cangkang di boiler. Satu truk memuat 20 m³. Periksa manfaat setelah semua biaya tambahan dibayar.','Tambah 1 m³'],
  ['Biaya','Mengapa satu meter kubik mengubah hasil?','Truk pertama sudah penuh. Satu meter kubik lagi membutuhkan perjalanan kedua, dengan ongkos pulang pergi yang sama.','Penuhi kedua truk'],
  ['Alokasi','Bagaimana jika keduanya penuh?','Penerima hanya membutuhkan 40 m³ tambahan. Dua truk penuh mencukupi kebutuhan itu. Sisa pasokan tetap di pabrik asal.','Naikkan ongkos ke Rp500.000'],
  ['Keputusan','Kapan sebaiknya tidak mengirim?','Kebutuhan tetap sama. Hanya ongkos per rit yang naik dari Rp350.000 ke Rp500.000. Bandingkan hasil dua truk dengan pilihan tanpa pengiriman.','Selesai']
]
function truck(parent,load,payload){
  const truck=add(parent,'div',null,'truck')
  const tank=add(truck,'div')
  add(tank,'i').style.width=100*load/payload+'%'
  add(tank,'strong',number(load)+' m³')
  add(truck,'span')
}
async function lesson(i){
  const direction=i<lessonStep?-1:1
  const ticket=++lessonTicket
  lessonStep=i
  const [,title,description,next]=lessons[i]
  const panel=$('illustration')
  if(!$('stepsGuide').childElementCount)lessons.forEach(([name],j)=>{
    const step=add($('stepsGuide'),'button',name)
    step.setAttribute('aria-label','Langkah '+(j+1)+' · '+name)
    step.onclick=()=>lesson(j)
  })
  for(const [j,button] of [...$('stepsGuide').children].entries()){
    if(j===i)button.setAttribute('aria-current','step')
    else button.removeAttribute('aria-current')
  }
  // The new prompt and the engine's answer must become visible together.
  function commitPrompt(){
    $('stageCount').textContent='Langkah '+(i+1)+' dari 5 · '+(i?'Simulasi harian':'Bukti historis')
    $('lessonHeading').textContent=title
    $('lessonText').textContent=description
    $('forward').textContent=next
  }
  $('previous').disabled=!i
  $('forward').setAttribute('aria-disabled','true')
  panel.removeAttribute('aria-busy')
  if(!i){
    commitPrompt()
    panel.replaceChildren()
    const diagram=$('study').querySelector('figure svg').cloneNode(true)
    diagram.querySelector('#mill').textContent='Pabrik'
    diagram.querySelector('#mill').removeAttribute('id')
    diagram.querySelector('defs').remove()
    diagram.querySelector('[fill^="url"]').setAttribute('fill','var(--soft)')
    panel.append(diagram)
    add(panel,'h2','Keputusan aktual · TUNDA')
    add(panel,'p','Belum ada bukti pasokan yang cocok dan kebutuhan yang terjadi bersamaan.')
    link(panel,'Pelajari studi kasus','#riset')
  }else{
    const input=structuredClone(model.templates.A.simulation)
    input.inputs.lot=[0,20,21,40,40][i]
    if(i===4)input.inputs.trip=500000
    panel.setAttribute('aria-busy','true')
    const loading=setTimeout(()=>{
      if(ticket===lessonTicket)$('forward').textContent='Menghitung contoh…'
    },160)
    try{
      const res=await fetch('/allocate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)})
      if(!res.ok)throw Error()
      const data=await res.json()
      if(ticket!==lessonTicket)return
      commitPrompt()
      const row=data.strategies[1]
      const was=panel.querySelector('dd:last-child')?.textContent
      panel.replaceChildren()
      const cargo=add(panel,'div',null,'cargo')
      for(let n=0;n<row.trips;n++)truck(cargo,Math.min(input.inputs.payload,row.volume-n*input.inputs.payload),input.inputs.payload)
      add(panel,'small',row.trips+' rit × '+money(input.inputs.trip)+' untuk angkutan')
      const list=add(panel,'dl')
      for(const [name,amount] of [['Nilai cangkang yang diganti',row.flow.value],['Seluruh biaya tambahan',row.flow.value-row.joint],['Manfaat gabungan',row.joint]]){
        add(list,'dt',name)
        add(list,'dd',money(amount))
      }
      roll(list.lastChild,was)
      list.lastChild.style.color=row.joint<0?'var(--amber)':'var(--color-accent)'
      if(i===4)add(panel,'h2',data.preferred===0?'Tanpa pengiriman':number(data.preferred)+' m³')
      add(panel,'p',i===4?'Tidak mengirim memberi Rp0 dan menghindari kerugian pada contoh ini.':'Hasil untuk volume yang diuji. Keputusan aktual tetap TUNDA.')
    }catch{
      if(ticket!==lessonTicket)return
      commitPrompt()
      panel.textContent='Contoh belum dapat dihitung. '
      add(panel,'button','Coba lagi').onclick=()=>lesson(i)
      return
    }finally{
      clearTimeout(loading)
      if(ticket===lessonTicket)panel.removeAttribute('aria-busy')
    }
  }
  $('forward').removeAttribute('aria-disabled')
  if(i||previousPage)enter([$('lessonCopy'),panel],direction)
}
function guide(){
  $('previous').onclick=()=>{if(lessonStep>0)lesson(lessonStep-1)}
  $('forward').onclick=()=>{
    if($('forward').hasAttribute('aria-disabled'))return
    if(lessonStep===4)location.hash='sim'
    else lesson(lessonStep+1)
  }
  document.addEventListener('keydown',event=>{
    if($('demo').hidden||event.metaKey||event.altKey||event.ctrlKey)return
    if(event.key==='Escape')location.hash='sim'
    if(event.key==='ArrowRight')$('forward').click()
    if(event.key==='ArrowLeft')$('previous').click()
  })
}

// Preserve the indicator's current position, even if a click interrupts its travel.
let previousPage=0
function moveCursor(animate=false){
  const cursor=$('railCursor')
  const tab=document.querySelector('.mast nav [aria-current]')
  cursor.hidden=!tab
  if(!tab)return
  cursor.style.transition=animate&&!keyboard&&!motionPreference.matches?'transform 440ms cubic-bezier(.22,.78,.24,1)':'none'
  cursor.style.transform='translateX('+tab.offsetLeft+'px) scaleX('+tab.offsetWidth+')'
}
window.addEventListener('resize',()=>moveCursor())
document.fonts.ready.then(()=>moveCursor())
function syncNavigation(){
  for(const a of document.querySelectorAll('.mast a')){
    if(a.hash===(chapters.includes(location.hash)?'#esai':location.hash||'#sim'))a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  moveCursor(Boolean(previousPage))
}
function route(){
  const chapter=chapters.indexOf(location.hash)
  $('essay').hidden=chapter<0
  const demo=location.hash==='#demo'
  $('demo').hidden=!demo
  lessonTicket++
  if(demo)lesson(0)

  const study=location.hash==='#riset'
  $('study').hidden=!study
  $('boot').hidden=true
  $('simulator').hidden=study||demo||chapter>=0
  if(chapter>=0){
    syncNavigation()
    document.title='Demo esai · BIOGRID'
    showEssay(chapter,registry,enter)
    previousPage=5
    scrollTo(0,0)
    return
  }
  const strategy=location.hash==='#strategi'
  $('heading').textContent=strategy?'Strategi POME':'Cortex'
  $('simulator').classList.toggle('comparing',strategy)
  document.title=(study?'Studi Lubuk Dalam':demo?'Demo terpandu':$('heading').textContent)+' · BIOGRID'
  syncNavigation()
  if(result&&!study&&!demo)render()
  else if(state&&location.hash==='#strategi')compute()
  const page=demo?4:study?3:location.hash==='#strategi'?2:1
  if(!demo&&previousPage&&page!==previousPage){
    const shared=page<=2&&previousPage<=2
    const groups=shared?[$('heading'),$('explain'),...output.querySelectorAll(':scope > :not(.verdict)')]:
      study?[$('study').firstElementChild,$('evidence'),$('study').querySelector('.next')]:
        [document.querySelector('.intro'),$('workspace')]
    enter(groups,page<previousPage?-1:1)
  }
  previousPage=page
  scrollTo(0,0)
}
function download(text,type){
  const a=document.createElement('a')
  a.download='BIOGRID-R07.'+type
  a.href=URL.createObjectURL(new Blob([text],{type:type==='csv'?'text/csv':'application/json'}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
async function restore(raw){
  const previous=serial
  try{
    const data=JSON.parse(raw)
    const next=data.scenario??data
    // Reuse only the freshly computed server response, never an imported result.
    const validated=await calculate(next)
    if(previous!==serial)return
    state=next
    edit(validated)
  }catch{
    if(previous!==serial)return
    if(!state)preset()
    $('status').textContent='Skenario R07 tidak valid. Periksa versi dan satuan.'
  }
}
async function init(){
  syncNavigation()
  $('status').textContent='Memuat register…'
  ;[registry,model]=await Promise.all(['riau','r07-fields'].map(async name=>(await fetch('/'+name+'.json')).json()))
  const group=add($('case'),'optgroup')
  $('case').prepend(group)
  group.label='Jejaring esai · 30 kombinasi'
  for(const [id,[src,dst]] of Object.entries(registry.network.cases)){
    const name=key=>registry.network.sites.find(s=>s.id===key).name
    group.append(new Option(name(src)+' → '+name(dst),id))
  }
  research()
  guide()
  window.onhashchange=route
  route()
  $('editToggle').onclick=()=>{
    const button=$('editToggle')
    button.setAttribute('aria-expanded',button.getAttribute('aria-expanded')==='false')
  }
  // A tall editor may scroll past the heading, keeping its bottom controls beside the graph.
  const form=$('form')
  new ResizeObserver(()=>{
    form.style.setProperty('--editor-height',form.offsetHeight+'px')
  }).observe(form)
  $('form').onsubmit=e=>{e.preventDefault();compute()}
  for(const id of ['case','period','basis'])$(id).onchange=preset
  $('switch').onclick=()=>{$('editToggle').setAttribute('aria-expanded','false');$('basis').value=state.mode==='research'?'simulation':'research';preset()}
  $('reset').onclick=preset
  $('print').onclick=()=>window.print()
  $('save').onclick=()=>{localStorage.setItem('r07.saved',JSON.stringify(state));$('status').textContent='Skenario disimpan di perangkat ini.'}
  $('restore').onclick=()=>restore(localStorage.getItem('r07.saved'))
  $('json').onclick=()=>download(JSON.stringify({scenario:state,result,limitations:'Pemeriksaan awal, data aktual belum terverifikasi.'},null,2),'json')
  $('csv').onclick=()=>{
    const records=[
      [state.version,state.case,state.mode,state.period,state.technology,result.status],
      ['Asal',state.donor,'Penerima',state.receiver,'Acuan',state.baseline],
      ['Bukti',state.evidence,...Object.values(state.sources).flat()],
      ['Putusan aktual',result.actual,result.reason,result.action],
      ...rows,...result.missing.map(x=>['Belum diketahui',x]),
      ...Object.entries(state.inputs).map(([key,value])=>[key,value??'Belum diketahui',state.units[key]])
    ]
    download(records.map(row=>row.join(';')).join('\r\n'),'csv')
  }
  $('import').onchange=async e=>{
    const file=e.target.files[0]
    if(file&&file.size<500000)await restore(await file.text())
    else $('status').textContent='Pilih JSON di bawah 500 kB.'
    e.target.value=''
  }
  const key=new URLSearchParams(location.search).get('case')
  let saved
  try{saved=sessionStorage.getItem(key?'r07.'+key:'r07')}catch{}
  const basis=new URLSearchParams(location.search).get('basis')
  if(saved&&basis!=='research')await restore(saved)
  else{
    $('case').value=Object.hasOwn(model.templates,key)?key:'SB-LD'
    preset()
  }
}
init().catch(()=>{$('boot').hidden=false;$('boot').textContent='Gagal memuat register. Muat ulang halaman.'})
