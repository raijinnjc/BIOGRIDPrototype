import {roll} from './roll.mjs'
import {distance} from './explore.mjs'
export const chapters=['#esai','#mutu','#jejaring','#panas','#bagi']
const labels=['Umpan','Mutu','Lokasi','Panas','Manfaat']
const copy=[
 ['Cortex · Rohul Sawit Industri','Lebih banyak limbah, lebih banyak listrik?','Mei 2023–April 2024, umpan mencapai 97,69% dari acuan tahunan. Bandingkan Februari dan Maret untuk melihat mengapa volume saja belum cukup.'],
 ['Sei Pagar · pemantauan Juli–September 2025','Masih ada ruang. Perlu ditambah?','Kadar padatan tersuspensi (TSS) mencapai 35.340 ppm. Bisakah pengenceran menurunkannya ke 21.000 ppm?'],
 ['Connect · 12 PKS di Riau','Seberapa dekat lewat jalan?','Lima calon sumber dan enam pengguna biogas membentuk 30 pasangan. Sei Garo masih menunggu konfirmasi proyek.'],
 ['Sei Buatan → Lubuk Dalam · satu rit 20 m³','Apakah satu rit layak?','Bandingkan nilai cangkang yang tergantikan menurut teori dan catatan gas pembakar.'],
 ['Sei Buatan → Lubuk Dalam · satu rit 20 m³','Bisakah kedua pabrik untung?','Ubah harga POME. Uang yang dibayar penerima masuk ke pemasok, sehingga margin gabungan tetap sama.']
]
const bases=['Teoretis','Proksi 2023','Proksi 2024']
const $=id=>document.getElementById(id)
const fmt=(n,d=2)=>n.toLocaleString('id-ID',{maximumFractionDigits:d})
const rp=(n,d=0)=>(n<0?'−':'')+'Rp'+fmt(Math.abs(n),d)
const defaults={volume:2000,tss:0,basis:1,offer:1,price:6500,extra:0}
let params={...defaults}, last=-1, data, job, month=3, radius=25, exclude=false,byRoad=false
const anchors=['RSI R02','PAGAR','FR25 PT25 PT26 MAP','SB20 R02 BOIL SHELL GAS FUEL','SHELL MAP FUEL CO2']
function list(rows){
 return '<dl>'+rows.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl>'
}
function options(key,values,label){
 return '<div class="pick">'+values.map(v=>'<button data-key="'+key+'" data-n="'+v+'" aria-pressed="'+(params[key]===v)+'">'+label(v)+'</button>').join('')+'</div>'
}
function input(key,label,min,max,step=1){
 return '<label>'+label+'<input required type="number" id="ie-'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+(params[key]??'')+'"></label>'
}
function meter(label,v,max,unit,warn=false){
 return '<div class="track"><div>'+label+'<strong>'+(unit==='Rp'?rp(v):fmt(v)+' '+unit)+'</strong></div><span><i style="width:'+100*v/max+'%" class="'+(warn?'loss':'')+'"></i></span></div>'
}
function graph(i){
 const max=Math.max(...data.months.map(m=>m[i]))
 return '<div class="monthBars">'+data.months.map((m,j)=>'<button aria-pressed="'+(month===j)+'" data-month="'+j+'" aria-label="'+m[0]+' · '+fmt(m[i])+(i===1?' m³':' MWh')+'"><i style="height:'+m[i]/max*100+'%"></i></button>').join('')+'</div>'
}
function draw(index,registry){
 const d=data,t=d.trial
 const view=$('reading')
 let html
 const study=d.study
 const offer=study.offers[d.inputs.offer]
 const basis=bases[d.inputs.basis]
 const thermal='heat' in d.inputs?rp(t.heat,2)+'/kWh panas':rp(offer.rpKg)+'/kg · '+fmt(offer.kcalKg)+' kcal/kg'
 if(index===0){
  for(const button of document.querySelectorAll('[data-sample]'))button.setAttribute('aria-pressed',String(+button.dataset.sample===month))
  const m=d.months[month]
  html='<h2>'+m[0].split(' ')[0]+' · '+(month<8?'2023':'2024')+'</h2>'+list([['POME masuk',fmt(m[1])+' m³'],['Listrik neto',fmt(m[3])+' MWh'],['Konsentrasi COD',fmt(m[2])+' kg/m³']])+
   '<small>Umpan per bulan · m³</small>'+graph(1)+'<small>Listrik neto per bulan · MWh</small>'+graph(3)+
   '<div class="ticks">'+d.months.map(row=>'<span>'+row[0].slice(0,3)+'</span>').join('')+'</div><p>'+
   (month===3?'Pemeliharaan berlangsung pada Agustus. Periksa kesiapan alat sebelum mencari pasokan.':'Pada Maret, umpan turun 926 m³ dari Februari, tetapi listrik neto naik 81,50 MWh. Penyebabnya perlu diperiksa.')+'</p>'
 }else if(index===1){
  const max=Math.max(d.dilution||0,d.headroom,1)
  html='<small>Simulasi pengenceran · aliran internal tetap 53 m³/hari</small><h2>'+fmt(d.mix,1)+' ppm TSS</h2>'+
   meter('Ruang tambahan',d.headroom,max,'m³/hari')+
   (d.dilution===null?'<p>Pengenceran tidak dapat mencapai acuan pada kadar ini.</p>':meter('Tambahan yang diperlukan',d.dilution,max,'m³/hari',true))+
   '<p>Kadar masih terlalu tinggi untuk desain Sei Pagar. Periksa pengolahan awal.</p><details><summary>Bagaimana menghitung campuran?</summary><p>Ruang = volume aktif asumsi ÷ 30 hari − 53. TSS campuran = (53 × 35.340 + tambahan × TSS donor) ÷ (53 + tambahan). Angka nol adalah batas matematis. COD historis 46.725 ppm juga di bawah acuan 50.000–60.000 ppm. Kualitas aktual donor belum diketahui.</p></details>'
 }else if(index===2){
  const net=registry.network
  const site=id=>net.sites.find(s=>s.id===id)
  const all=Object.entries(net.cases).map(([id,[a,b]])=>({id,a:site(a),b:site(b),km:distance(site(a).coordinates,site(b).coordinates)}))
  const nearby=all.filter(r=>r.km<=radius&&(!exclude||r.a.id!=='SI'))
  const rows=nearby.filter(r=>!byRoad||net.roads[r.id]?.outKm<=radius)
  const missing=nearby.filter(r=>!net.roads[r.id]).length
  rows.sort((a,b)=>byRoad?net.roads[a.id].outKm-net.roads[b.id].outKm:a.km-b.km)
  html='<small>'+(byRoad?'Estimasi jalan pergi':'Garis lurus')+' ≤ '+radius+' km</small><h2>'+rows.length+' pasangan kandidat</h2>'+rows.map(r=>{
   const road=net.roads[r.id]
   return '<a class="pairRow" href="/connect?case='+r.id+'&amp;focus=1"><span>'+r.a.name+' → '+r.b.name+'<small>Lurus '+fmt(r.km,2)+' km</small></span><b>'+(road?'Jalan '+fmt(road.outKm,3)+' km':'Jalan belum ada data')+' ↗</b></a>'
  }).join('')+(missing?'<small>'+missing+' pasangan dalam radius ini belum memiliki estimasi jalan.</small>':'')+
   '<p>Estimasi kendaraan biasa. Akses truk tangki dan pasokan tetap perlu diperiksa.</p><a href="/connect?view=all">Lihat 12 PKS di peta →</a>'
 }else if(index===3){
  const caption=Math.abs(t.net)<.5?'Impas':t.net>0?'Surplus':'Defisit'
  const gap=t.freightLimit<0?'Biaya selain angkutan sudah melebihi nilai panas.':'Agar impas, ongkos angkut maksimal '+rp(t.freightLimit)+' per rit.'
  html='<small>'+caption+' gabungan per rit · '+(d.custom?'asumsi sendiri':'simulasi esai')+'</small><h2 class="'+(t.net<0?'negative':'')+'">'+rp(t.net)+'</h2>'+
   meter('Nilai panas',t.value,Math.max(t.value,t.costs),'Rp')+meter('Total biaya',t.costs,Math.max(t.value,t.costs),'Rp',true)+
   list(d.trials.map((row,i)=>[bases[i]+' · '+fmt(row.useful,0)+' kWh panas',rp(row.net)]))+
   '<p>'+gap+' '+(t.net<0?'Pengiriman ini belum menutup biaya.':'Periksa serapan panas dan manfaat tiap pihak.')+'</p>'+
   '<details><summary>Rincian biaya dan konversi</summary>'+list([['Impas per kWh panas',rp(t.threshold,2)],['Angkut pulang-pergi',rp(t.freight)],['Proses dan peluang',rp(200000)],['Biaya lain',rp(d.inputs.extra)],['Nilai panas per kWh',rp(t.heat,2)]])+
   '<p>Potensi teoretis memakai COD Sei Buatan tahun 2020 sebesar 56,177 kg/m³, penyisihan 80%, hasil 0,35 Nm³ CH₄/kg, energi 35,7 MJ/Nm³ dan efisiensi 80%.</p><p>Proksi memakai gas ke pembakar per m³ umpan Lubuk Dalam, disesuaikan dengan suhu, kadar metana dan COD sumber. Data 2024 sampai 18 November. Panas tambahan belum diukur.</p><p>Ongkos tetap Rp650.000 ditambah solar Rp22.477,50/L pada 3 km/L. Proses dan peluang masing-masing Rp5.000/m³. Harga cangkang memakai penawaran ke PLTU. Harga jual bersih pabrik belum diketahui.</p></details>'+
   '<details><summary>Sembilan margin acuan esai</summary><p>Tabel L6 · 20 m³, 26,935 km pulang-pergi, tanpa biaya lain. Tiga potensi teoretis positif, enam proksi operasi negatif.</p>'+d.benchmark.map((row,j)=>'<h3>'+rp(study.offers[j].rpKg)+'/kg · '+fmt(study.offers[j].kcalKg)+' kcal/kg</h3>'+list(row.map((n,k)=>[bases[k],rp(n)]))).join('')+'</details>'
 }else{
  const verdict=t.bilateral?(Math.min(t.donor,t.receiver)===0?'Satu pihak impas':'Keduanya untung'):t.donor<0&&t.receiver<0?'Keduanya rugi':t.donor<0?'Pemasok rugi':'Penerima rugi'
  html='<small>'+basis+' · '+thermal+' · '+fmt(t.roundKm,3)+' km pulang-pergi'+(d.custom?' · asumsi sendiri':'')+'</small><h2 class="'+(t.bilateral?'':'negative')+'">'+verdict+'</h2>'+
   list([['Pemasok',rp(t.donor)],['Penerima',rp(t.receiver)],['Gabungan',rp(t.net)],['Harga layak per m³',t.maximum<t.minimum?'Tidak ada harga layak':rp(t.minimum)+' – '+rp(t.maximum,2)]])+
   (t.net<0?'<p>Mengubah harga tidak menutup kerugian gabungan. Periksa biaya angkut dan panas yang benar-benar terpakai.</p>':'')+'<p>Pembakaran '+fmt(t.diesel)+' liter solar menghasilkan sekitar '+fmt(t.transportCO2,1)+' kg CO₂ per rit. Dampak emisi bersih belum dapat ditentukan.</p><p>Keputusan aktual tetap <strong>TUNDA</strong>. Periksa operasi, mutu, emisi, izin dan persetujuan kedua pihak.</p><a href="#riset">Lihat rancangan uji operator →</a>'
 }
 const focus=document.activeElement?.dataset.month
 const chart=document.activeElement?.closest('.monthBars')
 const chartIndex=chart?[...view.querySelectorAll('.monthBars')].indexOf(chart):0
 const opened=Array.from(view.querySelectorAll('details'),el=>el.open)
 const selector=['dd','h2','h2','h2','dd'][index]
 const before=Array.from(view.querySelectorAll(selector),el=>el.textContent)
 view.innerHTML=html
 const amounts=view.querySelectorAll(selector)
 for(let j=0;j<Math.min(amounts.length,2);j++){
  // Roll only the main output or the first two linked measurements.
  const target=amounts[j]
  if(index===2){
   const old=before[j]?.split(' ')[0]
   const count=target.textContent.split(' ')[0]
   const part=document.createElement('span')
   part.textContent=count
   target.replaceChildren(part,' pasangan kandidat')
   roll(part,old)
  }else roll(target,before[j])
 }
 view.querySelectorAll('details').forEach((el,j)=>el.open=!!opened[j])
 if(focus!==undefined)view.querySelectorAll('.monthBars')[chartIndex]?.querySelector('[data-month="'+focus+'"]')?.focus({preventScroll:true})
}
async function update(index,registry){
 job?.abort()
 $('essayFile').disabled=true
 const controller=job=new AbortController()
 const status=$('essayStatus')
 const view=$('reading')
 $('retryEssay').hidden=true
 $('nextStory').setAttribute('aria-disabled','true')
 view.setAttribute('aria-busy','true')
 const pending={}
 for(const el of $('storyCopy').querySelectorAll('input[type=number]')){
  if(el.disabled)continue
  if(!el.checkValidity()){
   view.setAttribute('aria-busy','false')
   view.textContent='Isi '+el.parentElement.firstChild.textContent+' antara '+el.min+' dan '+el.max+'.'
   status.textContent=''
   return
  }
  pending[el.id.slice(3)]=el.valueAsNumber
 }
 Object.assign(params,pending)
 for(const b of $('storyCopy').querySelectorAll('[data-key]'))b.setAttribute('aria-pressed',String(params[b.dataset.key]===+b.dataset.n))
 if($('offer'))params.offer=+$('offer').value
 if($('customHeat')&&!$('customHeat').checked)delete params.heat
 const sameInputs=data&&Object.keys(data.inputs).length===Object.keys(params).length&&Object.keys(params).every(key=>params[key]===data.inputs[key])
 const timeout=setTimeout(()=>controller.abort(),12000)
 status.textContent=sameInputs?'':'Menghitung…'
 try{
  // Reuse an exact Python result for presentation-only changes, such as month and radius.
  if(!sameInputs){
   const response=await fetch('/essay',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(params),signal:controller.signal})
   if(!response.ok)throw Error()
   const result=await response.json()
   if(job!==controller||controller.signal.aborted)return
   data=result
  }
  draw(index,registry)
  $('essayFile').disabled=false
  $('nextStory').removeAttribute('aria-disabled')
  status.textContent=''
 }catch{
  if(job!==controller)return
  view.textContent='Perhitungan belum tersedia. Periksa koneksi ke server BIOGRID.'
  status.textContent=''
  $('retryEssay').hidden=false
 }finally{
  clearTimeout(timeout)
  if(job===controller)view.setAttribute('aria-busy','false')
 }
}
export function showEssay(i,registry,enter){
 const study=registry.iec
 const resetTrial=()=>{
  params={...defaults,volume:params.volume,tss:params.tss,version:study.version,roundKm:study.roundKm}
 }
 if(!params.version)resetTrial()
 const [where,title,body]=copy[i]
 $('chapters').innerHTML=labels.map((name,j)=>'<a href="'+chapters[j]+'" '+(i===j?'aria-current="step"':'')+'>'+name+'</a>').join('')
 const panel=$('storyCopy')
 const forms=[
  '<label>Pilih bulan pengamatan<select id="month">'+Array.from({length:12},(_,j)=>'<option value="'+j+'">'+new Date(2023,4+j,1).toLocaleDateString('id-ID',{month:'long',year:'numeric'})+'</option>').join('')+'</select></label>',
  '<label>Volume reaktor yang diasumsikan</label>'+options('volume',[2000,1590],n=>fmt(n)+' m³')+input('tss','TSS donor hipotetis (ppm)',0,100000)+'<small>2.000 m³ nominal · 1.590 m³ tersirat dari 53 m³/hari × 30 hari. Volume aktif belum diukur.</small>',
  '<label>Ukuran jarak<select id="distanceType"><option value="straight">Garis lurus</option><option value="road" '+(byRoad?'selected':'')+'>Estimasi jalan pergi</option></select></label><label>Batas jarak</label><div class="pick">'+[10,25,50].map(n=>'<button data-radius="'+n+'" aria-pressed="'+(radius===n)+'">'+n+' km</button>').join('')+'</div><label class="exclude"><input type="checkbox" id="exclude" '+(exclude?'checked':'')+'> Tanpa Sei Intan</label>',
  '<label>Dasar panas per rit</label>'+options('basis',[0,1,2],n=>bases[n])+
   '<label>Penawaran cangkang<select id="offer">'+study.offers.map((v,j)=>'<option value="'+j+'" '+(j===params.offer?'selected':'')+'>'+rp(v.rpKg)+'/kg · '+fmt(v.kcalKg)+' kcal/kg</option>').join('')+'</select></label>'+
   '<small>26,935 km pulang-pergi. Data 2024 sampai 18 Nov.</small>'+
   '<details id="custom"><summary>Uji asumsi sendiri</summary>'+input('roundKm','Pulang-pergi (km)',1,300,'any')+input('extra','Biaya lain penerima (Rp/rit)',0,10000000)+
   '<label class="exclude"><input type="checkbox" id="customHeat"> Gunakan nilai panas sendiri</label>'+input('heat','Rp/kWh panas',0,2000,'any')+'<button id="restoreExample">Pulihkan acuan esai</button></details>',
  input('price','Kompensasi asumsi (Rp/m³)',0,50000,.01)+options('price',[5000,6500,7500],n=>rp(n))+'<a href="#panas">Ubah dasar panas dan biaya</a>'
 ]
 panel.innerHTML='<span class="location">'+where+'</span><h1 tabindex="-1">'+title+'</h1><p class="lead">'+body+'</p>'+forms[i]
 $('labView').innerHTML='<div id="reading" aria-live="polite"></div>'
 if(i===0){
  $('month').value=month
  panel.insertAdjacentHTML('beforeend','<div class="pick">'+[3,9,10].map((n,j)=>'<button data-sample="'+n+'" aria-pressed="'+(month===n)+'">'+['Agu 2023','Feb 2024','Mar 2024'][j]+'</button>').join('')+'</div>')
 }
 if(i===3){
  $('customHeat').checked='heat' in params
  $('ie-heat').disabled=!$('customHeat').checked
  $('offer').disabled=$('customHeat').checked
  $('ie-heat').parentElement.hidden=$('ie-heat').disabled
  $('custom').open='heat' in params||params.roundKm!==study.roundKm||params.extra!==0
 }
 const refresh=()=>update(i,registry)
 panel.oninput=e=>{
  if(e.target.id==='distanceType')byRoad=e.target.value==='road'
  if(e.target.id==='customHeat'){
   $('ie-heat').disabled=!e.target.checked
   $('ie-heat').parentElement.hidden=!e.target.checked
   $('offer').disabled=e.target.checked
   if(e.target.checked&&!$('ie-heat').value)$('ie-heat').value=data?.trial.heat??''
  }
  if(e.target.id==='month')month=+e.target.value
  if(e.target.id==='exclude')exclude=e.target.checked
  refresh()
 }
 panel.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const k=b.dataset
  if(k.key){
   if($('ie-'+k.key))$('ie-'+k.key).value=k.n
   else params[k.key]=+k.n
  }
  if(k.radius){
   radius=+k.radius
   for(const btn of panel.querySelectorAll('[data-radius]'))btn.setAttribute('aria-pressed',String(btn===b))
  }
  if(k.sample){month=+k.sample;$('month').value=month}
  if(b.id==='restoreExample'){
   resetTrial()
   showEssay(i,registry,()=>{})
   $('offer').focus({preventScroll:true})
   return
  }
  refresh()
 }
 $('labView').onclick=e=>{
  const b=e.target.closest('[data-month]')
  if(b&&i===0){month=+b.dataset.month;$('month').value=month;draw(i,registry)}
 }
 $('retryEssay').onclick=refresh
 $('essayFile').hidden=i<3
 $('essayFile').onclick=()=>{
  if(!data||$('essayStatus').textContent||!$('reading').querySelector('dl'))return
  const file=new Blob([JSON.stringify({...data,mode:'simulation',case:'SB-LD',volume_m3:20,period:'satu rit',
    units:{roundKm:'km pulang-pergi',basis:bases,offer:'indeks penawaran dari nol',heat:'Rp/kWh panas',price:'Rp/m³',extra:'Rp/rit',volume:'m³ reaktor Sei Pagar',tss:'ppm'},
    references:['RSI','PAGAR','BOIL','GAS','FUEL','CO2','SHELL','SB20','R02','MAP'].map(id=>registry.sources[id]),
    limitations:'Simulasi terpisah RSI, Sei Pagar dan SB-LD. Ketersediaan, mutu, waktu, izin, dan serapan panas belum terverifikasi. Margin dalam rupiah per rit, panas dalam kWh termal. Acuan L6 terpisah dari perubahan asumsi.'},null,2)],{type:'application/json'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(file)
  a.download='BIOGRID-IEC-panas.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 $('backStory').href=chapters[i-1]||'/'
 $('backStory').textContent='← '+(labels[i-1]||'Studi kasus')
 $('nextStory').href=chapters[i+1]||'/allocation.html?case=SB-LD&basis=research#sim'
 $('nextStory').onclick=e=>{
  if(e.currentTarget.hasAttribute('aria-disabled')){
   e.preventDefault()
   panel.querySelector(':invalid')?.reportValidity()
  }
 }
 $('nextStory').textContent=['Uji mutu','Cari kandidat','Uji biaya panas','Bagi manfaat','Periksa bukti pasangan'][i]+' →'
 const notes=['PT Gree Services Indonesia (2026), hlm. 101–102 dan 127–128. Ekspor dikurangi impor.','Sumarno dkk. (2026), Tabel 2. Simulasi dari data historis.','Daftar ketertelusuran 2025 dan status terlapor. Haversine, R = 6.371 km. Tabel L4 hanya memuat empat estimasi jalan.','Lampiran 3 · COD sumber tahun 2020, gas penerima 2023 dan 2024. Keputusan aktual TUNDA.','Lampiran 3 · asumsi pengiriman yang sama. Pembakaran solar dihitung dengan 10,18 kg CO₂ per 3,785 liter.']
 $('essaySources').innerHTML='<p>'+notes[i]+'</p>'
 for(const id of anchors[i].split(' ')){
  const [title,url]=registry.sources[id]
  const link=document.createElement('a')
  link.textContent=({R02:'LCAM Lubuk Dalam',MAP:'Mapbox · estimasi 30 Des 2026',SB20:'Kawasaki–Riau · Tabel 4.5',SHELL:'Ramadhan dkk. · Tabel 2',RSI:'Gree Services · 2026',PAGAR:'Sumarno dkk. · 2026',FR25:'First Resources',PT25:'Adha · 2025',PT26:'Adha · 2026',BOIL:'Sucofindo · hlm. 31–32, 45',FUEL:'Solar · Des 2026',GAS:'Rahayu dkk. · hlm. 51',CO2:'US EPA'})[id]+' ↗'
  link.title=title
  link.href=url;link.target='_blank';link.rel='noopener'
  $('essaySources').append(link)
 }
 if(last>=0)panel.querySelector('h1').focus({preventScroll:true})
 enter([panel,$('labView')],i<last?-1:1)
 last=i
 refresh()
}
