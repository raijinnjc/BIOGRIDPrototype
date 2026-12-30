import {roll} from './roll.mjs'
import {distance} from './explore.mjs'
export const chapters=['#esai','#mutu','#jejaring','#panas','#bagi']
const labels=['Umpan','Mutu','Lokasi','Panas','Manfaat']
const copy=[
 ['Rohul Sawit Industri · Mei 2023–April 2024','Mengapa umpan turun?','Umpan mencapai 97,69% dari acuan tahunan 238.000 m³. Pilih bulan untuk membandingkan umpan dan listrik neto.'],
 ['Sei Pagar · pemantauan Juli–September 2025','Masih ada ruang. Perlu ditambah?','Kadar padatan tersuspensi (TSS) mencapai 35.340 ppm. Bisakah pengenceran menurunkannya ke 21.000 ppm?'],
 ['Connect · 12 PKS di Riau','Siapa yang cukup dekat?','Uji jarak 5 calon sumber ke 6 pengguna biogas. Proyek Sei Garo masih perlu dikonfirmasi.'],
 ['Sei Buatan → Lubuk Dalam · simulasi 20 m³','Berapa nilai panas yang menutup biaya?','Anggap seluruh panas menggantikan bahan bakar boiler. Coba naikkan jarak dari 15 ke 20 km.'],
 ['Sei Buatan → Lubuk Dalam · simulasi 20 m³','Apakah keduanya untung?','Ubah kompensasi per m³. Jumlah manfaat tetap, bagian tiap pabrik berubah.']
]
const $=id=>document.getElementById(id)
const fmt=(n,d=2)=>n.toLocaleString('id-ID',{maximumFractionDigits:d})
const rp=(n,d=0)=>(n<0?'−':'')+'Rp'+fmt(Math.abs(n),d)
const defaults={volume:2000,tss:0,road:15,heat:600,price:6500,extra:0}
let params={...defaults}, last=-1, data, job, month=3, radius=25, exclude=false
const anchors=['RSI','PAGAR','FR25 PT25 PT26','BOIL GAS FUEL','BOIL FUEL CO2']
function list(rows){
 return '<dl>'+rows.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl>'
}
function options(key,values,label){
 return '<div class="pick">'+values.map(v=>'<button data-key="'+key+'" data-n="'+v+'" aria-pressed="'+(params[key]===v)+'">'+label(v)+'</button>').join('')+'</div>'
}
function input(key,label,min,max,step=1){
 return '<label>'+label+'<input required type="number" id="ie-'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+params[key]+'"></label>'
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
 if(index===0){
  const m=d.months[month]
  html='<h2>'+m[0].split(' ')[0]+' · '+(month<8?'2023':'2024')+'</h2>'+list([['POME masuk',fmt(m[1])+' m³'],['Listrik neto',fmt(m[3])+' MWh'],['Konsentrasi COD',fmt(m[2])+' kg/m³']])+
   '<small>Umpan per bulan · m³</small>'+graph(1)+'<small>Listrik neto per bulan · MWh</small>'+graph(3)+
   '<div class="ticks">'+d.months.map(row=>'<span>'+row[0].slice(0,3)+'</span>').join('')+'</div><p>'+
   (month===3?'Ada perbaikan pada Agustus. Umpan rendah belum membuktikan perlunya pasokan tambahan.':'Umpan memuncak pada Februari, listrik neto pada Maret.')+'</p>'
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
  const rows=all.filter(r=>r.km<radius&&(!exclude||r.a.id!=='SI')).sort((a,b)=>a.km-b.km)
  html='<small>Jarak garis lurus di bawah '+radius+' km</small><h2>'+rows.length+' pasangan kandidat</h2>'+rows.map(r=>'<a class="pairRow" href="/connect?case='+r.id+'&amp;focus=1"><span>'+r.a.name+' → '+r.b.name+'<small>'+r.b.technology+'</small></span><b>'+fmt(r.km,3)+' km ↗</b></a>').join('')+'<p>Rute jalan, mutu dan kesediaan kedua pihak belum diketahui.</p><a href="/connect?view=all">Lihat 12 PKS di peta →</a>'
 }else if(index===3){
  const caption=Math.abs(t.net)<.5?'Impas':t.net>0?'Surplus':'Defisit'
  html='<small>'+caption+' gabungan per rit · simulasi</small><h2 class="'+(t.net<0?'negative':'')+'">'+rp(t.net)+'</h2>'+
   meter('Nilai panas',t.value,Math.max(t.value,t.costs),'Rp')+meter('Total biaya',t.costs,Math.max(t.value,t.costs),'Rp',true)+
   list([['Impas per kWh panas',rp(t.threshold,2)],['Angkutan pulang pergi',rp(t.freight)],['Proses dan peluang pemasok',rp(200000)],...(params.extra?[['Biaya lain',rp(params.extra)]]:[]),['Panas berguna',fmt(d.useful,3)+' kWh panas']])+
   '<details><summary>Asumsi konversi dan biaya</summary><p>20 m³ × 42,1 kg COD/m³ × 80% penyisihan × 0,35 Nm³ metana/kg × 35,7 MJ/Nm³ × 80% efisiensi ÷ 3,6. COD historis penerima menjadi proksi. Kerapatan asumsi 1 ton/m³.</p><p>Satu rit 20 ton, konsumsi 3 km/liter, solar Rp22.477,50/liter dan biaya tetap Rp650.000. Proses dan peluang masing-masing Rp5.000/m³. Izin, koordinasi dan mitigasi belum terukur.</p></details>'
 }else{
  const verdict=t.bilateral?(Math.min(t.donor,t.receiver)===0?'Satu pihak impas':'Keduanya untung'):t.donor<0&&t.receiver<0?'Keduanya rugi':t.donor<0?'Pemasok rugi':'Penerima rugi'
  html='<small>'+fmt(t.road)+' km sekali jalan · '+rp(t.heat)+'/kWh panas'+(params.extra?' · biaya lain '+rp(params.extra):'')+'</small><h2 class="'+(t.bilateral?'':'negative')+'">'+verdict+'</h2>'+
   list([['Pemasok',rp(t.donor)],['Penerima',rp(t.receiver)],['Gabungan',rp(t.net)],['Kompensasi per m³',t.maximum<t.minimum?'Tidak ada irisan':rp(t.minimum)+' – '+rp(t.maximum,2)]])+
   '<p>Pembakaran '+fmt(t.diesel)+' liter solar menghasilkan sekitar '+fmt(t.transportCO2,1)+' kg CO₂ per rit. Dampak emisi bersih belum dapat ditentukan.</p><p>Keputusan aktual tetap <strong>TUNDA</strong>. Periksa operasi, mutu, emisi, izin dan persetujuan kedua pihak.</p><a href="#riset">Lihat rancangan uji operator →</a>'
 }
 const focus=document.activeElement?.dataset.month
 const chart=document.activeElement?.closest('.monthBars')
 const chartIndex=chart?[...view.querySelectorAll('.monthBars')].indexOf(chart):0
 const wasOpen=view.querySelector('details')?.open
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
 if(wasOpen&&view.querySelector('details'))view.querySelector('details').open=true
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
 for(const b of $('storyCopy').querySelectorAll('[data-road]'))b.setAttribute('aria-pressed',String(+b.dataset.road===params.road&&+b.dataset.heat===params.heat&&params.extra===0))
 const sameInputs=data&&Object.keys(params).every(key=>params[key]===data.inputs[key])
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
 const [where,title,body]=copy[i]
 $('chapters').innerHTML=labels.map((name,j)=>'<a href="'+chapters[j]+'" '+(i===j?'aria-current="step"':'')+'>'+name+'</a>').join('')
 const panel=$('storyCopy')
 const forms=[
  '<label>Pilih bulan pengamatan<select id="month">'+Array.from({length:12},(_,j)=>'<option value="'+j+'">'+new Date(2023,4+j,1).toLocaleDateString('id-ID',{month:'long',year:'numeric'})+'</option>').join('')+'</select></label>',
  '<label>Volume reaktor yang diasumsikan</label>'+options('volume',[2000,1590],n=>fmt(n)+' m³')+input('tss','TSS donor hipotetis (ppm)',0,100000)+'<small>2.000 m³ nominal · 1.590 m³ tersirat dari 53 m³/hari × 30 hari. Volume aktif belum diukur.</small>',
  '<label>Radius garis lurus</label><div class="pick">'+[10,25,50].map(n=>'<button data-radius="'+n+'" aria-pressed="'+(radius===n)+'">'+n+' km</button>').join('')+'</div><label class="exclude"><input type="checkbox" id="exclude" '+(exclude?'checked':'')+'> Tanpa Sei Intan</label>',
  '<label>Contoh jarak dan nilai panas</label><div class="pick">'+[[15,300],[15,600],[20,600]].map(([r,h])=>'<button data-road="'+r+'" data-heat="'+h+'"><span>'+r+' km</span> <span>Rp'+h+'</span></button>').join('')+'</div><div class="duo">'+input('road','Jalan satu arah (km)',1,150,.1)+input('heat','Rp/kWh panas',0,2000)+'</div>'+input('extra','Biaya lain penerima (Rp/rit)',0,10000000),
  input('price','Kompensasi (Rp/m³)',0,50000,.01)+options('price',[5000,6500,7500],n=>rp(n))+'<button id="restoreExample">Pulihkan contoh 15 km · Rp600/kWh</button>'
 ]
 panel.innerHTML='<span class="location">'+where+'</span><h1 tabindex="-1">'+title+'</h1><p class="lead">'+body+'</p>'+forms[i]
 $('labView').innerHTML='<div id="reading" aria-live="polite"></div>'
 if(i===0)$('month').value=month
 const refresh=()=>update(i,registry)
 panel.oninput=e=>{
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
  if(k.road){
   $('ie-road').value=k.road
   $('ie-heat').value=k.heat
   $('ie-extra').value=0
  }
  if(b.id==='restoreExample'){
   Object.assign(params,{road:15,heat:600,extra:0,price:6500})
   $('ie-price').value=params.price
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
    units:{road:'km satu arah',heat:'Rp/kWh panas',price:'Rp/m³',extra:'Rp/rit',volume:'m³ reaktor Sei Pagar',tss:'ppm'},
    references:['RSI','PAGAR','BOIL','GAS','FUEL','CO2'].map(id=>registry.sources[id]),
    limitations:'Simulasi terpisah RSI, Sei Pagar dan SB-LD. Ketersediaan, mutu, waktu, izin, massa jenis 1 t/m³ dan serapan panas diasumsikan. Biaya lain belum terukur.'},null,2)],{type:'application/json'})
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
 const notes=['PT Gree Services Indonesia (2026), hlm. 101–102 dan 127–128. Ekspor dikurangi impor.','Mardianto dkk. (2026), Tabel 2. Simulasi dari data historis.','Daftar ketertelusuran 2025 dan status terlapor. Garis lurus dihitung dengan Haversine.','Lampiran 3 · simulasi tim menggunakan proksi historis Lubuk Dalam.','Lampiran 3 · asumsi pengiriman yang sama. Pembakaran solar dihitung dengan 10,18 kg CO₂ per 3,785 liter.']
 $('essaySources').innerHTML='<p>'+notes[i]+'</p>'
 for(const id of anchors[i].split(' ')){
  const [title,url]=registry.sources[id]
  const link=document.createElement('a')
  link.textContent=({RSI:'Gree Services · 2026',PAGAR:'Mardianto dkk. · 2026',FR25:'First Resources',PT25:'Adha · 2025',PT26:'Adha · 2026',BOIL:'Sucofindo · hlm. 31–32, 45',FUEL:'Solar · Des 2026',GAS:'Rahayu dkk. · hlm. 51',CO2:'US EPA'})[id]+' ↗'
  link.title=title
  link.href=url;link.target='_blank';link.rel='noopener'
  $('essaySources').append(link)
 }
 if(last>=0)panel.querySelector('h1').focus({preventScroll:true})
 enter([panel,$('labView')],i<last?-1:1)
 last=i
 refresh()
}
