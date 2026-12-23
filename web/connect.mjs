import {candidates,distance,pair} from './explore.mjs'
const $=id=>document.getElementById(id)
function node(tag,text,cls){
  const item=document.createElement(tag)
  if(text!==undefined)item.textContent=text
  if(cls)item.className=cls
  return item
}
const unknown='Belum diketahui'
const num=(v,digits=2)=>v==null?'—':v.toLocaleString('id-ID',{maximumFractionDigits:digits})
const km=v=>v==null?'Jarak belum diketahui':num(v,1)+' km'
const status={directory:'Daftar industri',government:'Publikasi pemerintah',operator:'Publikasi operator'}
const roles={mill:'PKS',plant:'Biogas'}
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const mobile=()=>matchMedia('(max-width:800px)').matches
const main=document.querySelector('main')
main.classList.add('js')
const checked=new Set(),calculations=new Map()
let sites=[],sources,defaults,mode='mill',origin,current,rows=[],map,markers,edges,province,request,detailTrigger
const byId=id=>sites.find(s=>s.id===id)
const coords=s=>[s.coordinates[1],s.coordinates[0]]
const kind=s=>s.roles.map(r=>roles[r]).join(' + ')
const originType=()=>mode==='mill'?'plant':'mill'
const key=s=>{const p=pair(origin,s,mode);return p.supplier+'-'+p.receiver}
function info(items){
  const d=node('dl')
  for(const [name,value] of items){
    const row=node('div')
    row.append(node('dt',name),node('dd',value??unknown))
    d.append(row)
  }
  return d
}
function option(id,label,value){
  const o=node('option',label);o.value=value;$(id).append(o)
}
function toggle(id,target){
  const el=$(target)
  el.hidden=!el.hidden
  $(id).setAttribute('aria-expanded',String(!el.hidden))
}
// CSS transitions retarget from the current visual state, including on dismissal.
function dismiss(){
  if($('detail').open)$('detail').close()
  current=null
  request?.abort();request=null
  main.classList.remove('inspecting')
  if(map){map.stop();map.invalidateSize({pan:false})}
}
function list(show){
  main.classList.toggle('list',show)
  $('listToggle').setAttribute('aria-expanded',String(show))
  if(show){dismiss();refreshSelection()}
}
function fit(){
  if(!map)return
  const points=[origin,...rows].filter(s=>s?.coordinates).map(coords)
  map.stop()
  map.fitBounds(points.length>1?points:[[-3.25,105],[-1.42,106.97]],{
    paddingTopLeft:[48,68],paddingBottomRight:[44,mobile()?128:80],maxZoom:11,animate:false
  })
}
const pins=new Map()
const glyph={
  mill:'M3 20V10l6-4v5l6-4v5h2l1-9h2l1 17H3Zm4-5v2m4-2v2m4-2v2',
  plant:'M13 2 4 14h7l-1 8 10-13h-8l1-7Z'
}
function marker(s,start){
  const type=start?originType():mode
  const title=s.name+' · '+kind(s)+(start?' · Pilihan awal':'')
  const mark=L.marker(coords(s),{title,keyboard:true,autoPanOnFocus:false,icon:L.divIcon({
    className:'pin '+type+(start?' home':''),
    html:'<span class="siteIcon"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="'+glyph[type]+'"/></svg></span>',iconSize:[44,44]})})
  mark.on('add',()=>{
    const icon=mark.getElement()
    if(icon){icon.setAttribute('aria-label',title);icon.dataset.site=s.id;stylePin(s.id,mark)}
  })
  mark.bindTooltip(node('span',title),{direction:'top',offset:[0,-19]})
  mark.on('click',()=>openProfile(s,start))
  return mark
}
function stylePin(id,mark){
  const icon=mark.getElement()
  if(!icon)return
  const active=current?.id===id
  icon.classList.toggle('focus',active)
  icon.classList.toggle('picked',checked.has(id))
  icon.setAttribute('aria-pressed',String(active))
  mark.setZIndexOffset(active?1500:id===origin.id?800:0)
}
function paint(){
  if(!map||!origin)return
  const visible=rows.filter(s=>s.coordinates)
  const targets=origin.coordinates?[origin,...visible]:visible
  const ids=new Set(targets.map(s=>s.id))
  for(const [id,mark] of pins){
    if(!ids.has(id)||mark.isOrigin!==(origin.id===id)){
      markers.removeLayer(mark);pins.delete(id)
    }
  }
  for(const s of targets){
    if(!pins.has(s.id)){
      const mark=marker(s,s.id===origin.id)
      mark.isOrigin=s.id===origin.id
      pins.set(s.id,mark);markers.addLayer(mark)
    }
    stylePin(s.id,pins.get(s.id))
  }
  map.fire('directorychange')
  edges.clearLayers()
  if(origin.coordinates&&$('lines').checked){
    for(const s of visible.filter(s=>checked.has(s.id)||s.id===current?.id)){
      const active=current?.id===s.id
      const path=[coords(origin),coords(s)]
      L.polyline(path,{color:'#101314',weight:5,opacity:.6,interactive:false}).addTo(edges)
      L.polyline(path,{color:active?'#fffbe6':'#c9ef8c',dashArray:'5 7',weight:2.5,interactive:false}).addTo(edges)
    }
  }
  const radius=Number($('radius').value)
  const hasLink=edges.getLayers().length>0
  if(origin.coordinates&&radius>0&&radius<=300){
    L.circle(coords(origin),{radius:radius*1000,weight:1.5,color:'#d8f6ab',fillOpacity:.055,interactive:false}).addTo(edges)
  }
  $('guide').textContent=hasLink?'Garis putus-putus menunjukkan jarak lurus.':current&&!current.coordinates?'Lokasi ini belum memiliki koordinat.':'Pilih lokasi di peta atau daftar untuk menguji biaya.'
}
function focusSite(s){
  if(!map)return
  map.stop()
  map.invalidateSize({pan:false})
  if(!s.coordinates)return
  const phone=mobile(),wide=matchMedia('(min-width:1151px)').matches
  const zoom=map.getZoom()
  const pos=map.project(coords(s),zoom)
  const offset=phone?[0,12]:[wide?200:0,0]
  const center=map.unproject(pos.add(offset),zoom)
  const mark=pins.get(s.id)
  if(mark&&markers.getVisibleParent&&markers.getVisibleParent(mark)!==mark){
    const z=Math.min(12,zoom+2)
    const target=map.unproject(map.project(coords(s),z).add(offset),z)
    map.flyTo(target,z,{animate:!reduced(),duration:.46})
  }else map.panTo(center,{animate:!reduced(),duration:.38,easeLinearity:.32})
}
// Reference labels only. Geographic sources in docs/connect/ATLAS.md.
const towns=[
  ['Pangkalpinang',-2.133,106.117],['Sungailiat',-1.85575,106.117611],
  ['Mentok',-2,105.083],['Belinyu',-1.633,105.767],['Toboali',-2.99972,106.46556]
]
function setupAtlas(){
  const townLayer=L.layerGroup()
  for(const [name] of towns)option('locate',name,name)
  $('locate').onchange=()=>{
    const place=towns.find(([name])=>name===$('locate').value)
    if(!place)return
    dismiss()
    $('places').checked=true
    townLayer.addTo(map)
    $('locate').value=''
    toggle('layers','options')
    map.stop().flyTo(place.slice(1),10,{animate:!reduced(),duration:.5})
    $('layers').focus({preventScroll:true})
  }
  for(const [name,y,x] of towns){
    L.marker([y,x],{icon:L.divIcon({className:'town',html:name,iconSize:[110,18],iconAnchor:[0,9]}),
      interactive:false,keyboard:false,zIndexOffset:-3000}).addTo(townLayer)
  }
  townLayer.addTo(map)
  function layoutLabels(){
    const points=markers.getLayers().map(pin=>map.latLngToLayerPoint(pin.getLatLng()))
    const occupied=[]
    townLayer.eachLayer(place=>{
      const label=place.getElement()
      if(!label)return
      const {x,y}=map.latLngToLayerPoint(place.getLatLng())
      const blocked=points.some(p=>Math.abs(y-p.y)<31&&x-p.x<25&&x-p.x>-115)
        ||occupied.some(p=>Math.abs(y-p.y)<19&&Math.abs(x-p.x)<100)
      label.hidden=blocked
      if(!blocked)occupied.push({x,y})
    })
  }
  map.on('zoomend moveend directorychange',layoutLabels)
  layoutLabels()
  $('places').onchange=()=>{
    if($('places').checked){townLayer.addTo(map);layoutLabels()}
    else townLayer.remove()
  }
  const credit='<a href="https://maps.eox.at/">EOX::Maps</a> · <a href="https://s2maps.eu/">Sentinel-2 cloudless</a> by <a href="https://eox.at/">EOX IT Services GmbH</a> (Contains modified Copernicus Sentinel data 2024) · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>'
  let layer,timeout,notice
  const button=$('satellite')
  function imagery(enabled,failed=false){
    clearTimeout(timeout);clearTimeout(notice)
    if(layer){layer.off('load tileerror tileload');layer.remove();layer=null}
    $('map').classList.remove('satView')
    button.setAttribute('aria-pressed',String(enabled))
    button.textContent=enabled?'Memuat…':'Satelit'
    button.setAttribute('aria-label',enabled?'Kembali ke peta lokal':'Tampilkan citra satelit 2024')
    $('basemap').textContent=enabled?'Sentinel-2 · 2024':'Natural Earth · lokal'
    $('imagery').textContent=enabled?'Mosaik tahunan. Detail tapak dan jalan perlu verifikasi.':'Garis pantai dan nama kota tersedia tanpa koneksi.'
    $('status').textContent=failed?'Satelit tidak tersedia. Peta lokal aktif.':''
    if(failed)notice=setTimeout(()=>{$('status').textContent=''},4200)
    if(!enabled)return
    const tiles=L.tileLayer('https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/GoogleMapsCompatible/{z}/{y}/{x}.jpg',{
      attribution:credit,maxNativeZoom:14,maxZoom:15,noWrap:true,updateWhenIdle:true,keepBuffer:1
    })
    layer=tiles
    let loaded=0
    const fail=()=>{if(tiles===layer)imagery(false,true)}
    timeout=setTimeout(fail,9500)
    tiles.on('tileload',()=>loaded++)
    tiles.on('tileerror',()=>setTimeout(fail,0))
    tiles.on('load',()=>{
      if(layer!==tiles||!loaded)return
      clearTimeout(timeout)
      $('map').classList.add('satView')
      button.textContent='Satelit 2024'
    })
    tiles.addTo(map)
  }
  button.onclick=()=>imagery(!layer)
  imagery(navigator.onLine===true)
}
async function json(path,options={}){
  const r=await fetch(path,options)
  if(!r.ok)throw new Error('HTTP '+r.status)
  return r.json()
}
async function geography(){
  try{
    if(!window.L)throw Error()
    map=L.map('map',{zoomSnap:.25,minZoom:6,maxZoom:15,zoomAnimation:!reduced(),fadeAnimation:false,
      maxBounds:[[-5,103],[.5,109]],maxBoundsViscosity:.8}).setView([-2.18,105.98],8)
    map.attributionControl.setPrefix('<a href="https://leafletjs.com/">Leaflet</a>')
    L.control.scale({imperial:false}).addTo(map)
    edges=L.layerGroup().addTo(map)
    markers=(L.markerClusterGroup?L.markerClusterGroup({
      maxClusterRadius:41,animate:!reduced(),showCoverageOnHover:false,spiderfyOnMaxZoom:true,
      iconCreateFunction:group=>L.divIcon({html:String(group.getChildCount()),className:'cluster',iconSize:[36,36]})
    }):L.layerGroup()).addTo(map)
    new ResizeObserver(()=>map.invalidateSize({pan:false})).observe($('map'))
    paint();fit()
    setupAtlas()
    const [land,admin]=await Promise.allSettled([json('/bangka.geojson'),json('/province.geojson')])
    const attribution='<a href="https://www.naturalearthdata.com/">Natural Earth 1:10m</a>'
    if(land.status==='fulfilled'){
      L.geoJSON(land.value,{attribution,interactive:false,style:{className:'landmass',color:'#608179',weight:1.2,fillColor:'#243c36',fillOpacity:1}}).addTo(map).bringToBack()
      $('status').textContent=''
    }else $('status').textContent='Daratan gagal dimuat. Titik dan daftar tetap tersedia.'
    if(admin.status==='fulfilled'){
      province=L.geoJSON(admin.value,{attribution,interactive:false,style:{color:'#8cae9a',weight:1.5,fillColor:'#496753',fillOpacity:.04}})
      if($('prov').checked)province.addTo(map)
    }else{
      $('prov').disabled=true;$('prov').checked=false
      $('status').textContent+=' Batas provinsi tidak tersedia.'
    }
    edges.eachLayer(l=>l.bringToFront())
    map.on('click',()=>{
      if(!$('options').hidden)toggle('layers','options')
      if($('detail').open&&$('cost').hidden)dismiss()
    })
  }catch{
    map?.remove();map=null
    $('status').textContent='Peta tidak tersedia. Jelajahi fasilitas melalui daftar.'
    $('mapTools').hidden=true;$('dataGuide').hidden=true;$('legend').hidden=true
    if(mobile())list(true)
  }
}
function refreshSelection(){
  $('compare').disabled=!checked.size
  $('compare').textContent=checked.size?'Bandingkan ('+checked.size+')':'Bandingkan'
  for(const box of document.querySelectorAll('.result input')){
    box.checked=checked.has(box.value)
    box.disabled=checked.size>=3&&!box.checked
  }
  for(const item of document.querySelectorAll('.result'))item.classList.toggle('active',item.dataset.site===current?.id)
  if(current){
    $('pick').textContent=checked.has(current.id)?'Hapus pilihan':'Bandingkan'
    $('pick').disabled=checked.size>=3&&!checked.has(current.id)
  }
  paint()
}
function choose(id){
  if(checked.has(id))checked.delete(id)
  else if(checked.size<3)checked.add(id)
  refreshSelection()
}
function render(){
  if(!origin)return
  const criteria={mode,profile:$('profileType').value}
  for(const k of ['query','region','radius','identity','sort'])criteria[k]=$(k).value
  const valid=$('radius').validity.valid
  rows=valid?candidates(sites,origin,criteria):[]
  if(criteria.radius!=='')rows.sort((a,b)=>Number(a.km===null)-Number(b.km===null))
  const close=node('button','Kembali ke peta','closeList')
  close.onclick=()=>{list(false);$('listToggle').focus()}
  $('results').replaceChildren(close)
  const points=rows.filter(r=>r.coordinates).length
  $('count').textContent=valid?rows.length+' kandidat · '+points+' di peta':'Radius 0–20.000 km'
  $('listToggle').textContent='Daftar ('+rows.length+')'
  if(!origin.coordinates)$('results').append(node('p','Titik asal belum tersedia. Jarak dan radius belum bisa dihitung.'))
  if(!rows.length)$('results').append(node('p','Tidak ada kandidat yang sesuai. Coba hapus filter.'))
  let unknownGroup=false
  for(const s of rows){
    if(!unknownGroup&&s.km===null&&criteria.radius!==''){
      $('results').append(node('div','Di luar perhitungan radius · jarak belum diketahui','group'))
      unknownGroup=true
    }
    const item=node('div',undefined,'result');item.dataset.site=s.id
    const b=node('button'),line=node('span',undefined,'row')
    line.append(node('strong',s.name),node('span',s.km==null?'—':km(s.km),'km'))
    b.append(line,node('small',kind(s)+' · '+s.area+(s.coordinates?'':' · Tanpa titik')),node('small',status[s.identity]+' · '+(calculations.has(key(s))?'Sudah diuji':'Belum dikonfirmasi'),'proof'))
    b.onclick=()=>openProfile(s)
    const label=node('label'),c=node('input')
    c.type='checkbox';c.value=s.id;c.setAttribute('aria-label','Bandingkan '+s.name)
    c.onchange=()=>choose(s.id);label.append(c)
    item.append(b,label);$('results').append(item)
  }
  refreshSelection()
}
function clearFilters(){
  for(const k of ['query','region','radius','identity','profileType'])$(k).value=''
  $('sort').value='near'
  render()
}
function start(){
  dismiss()
  origin=byId($('origin').value);checked.clear();current=null
  $('radius').disabled=!origin.coordinates
  clearFilters();fit()
}
function changeMode(value){
  if(mode===value&&origin)return
  mode=value
  for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode))
  $('originLabel').textContent=mode==='mill'?'Pembangkit pilihan':'Pabrik sawit pilihan'
  $('origin').setAttribute('aria-label',$('originLabel').textContent)
  $('origin').replaceChildren()
  const choices=sites.filter(s=>s.roles.includes(originType()))
  if(mode==='plant')choices.sort((a,b)=>a.roles.length-b.roles.length)
  for(const s of choices)option('origin',s.name+(s.coordinates?'':' · tanpa titik'),s.id)
  $('origin').value=choices[0].id
  start()
}
let summaryMotion
function openProfile(s,source=false){
  if(current?.id===s.id&&$('detail').open){focusSite(s);return}
  request?.abort();request=null
  detailTrigger={element:document.activeElement,id:s.id}
  main.classList.add('inspecting')
  if(!$('options').hidden)toggle('layers','options')
  if(!$('filters').hidden)toggle('filter','filters')
  current=s;list(false);refreshSelection()
  $('evidence').open=source
  $('capacity').open=false
  $('economy').open=false
  $('company').textContent=s.company+' · '+s.area
  const [from,to]=mode==='mill'?[s,origin]:[origin,s]
  $('journey').hidden=source
  $('journey').replaceChildren(node('strong',km(distance(origin.coordinates,s.coordinates))),
    node('small',s.coordinates&&origin.coordinates?'Garis lurus · rute jalan belum diketahui':'Koordinat salah satu lokasi belum tersedia'),
    node('span',from.name+' → '+to.name))
  $('assurance').textContent=source?'Lokasi awal pencarian.':'Ketersediaan POME dan penerimaan belum dikonfirmasi.'
  focusSite(s)
  $('title').textContent=s.name
  $('panelName').textContent=source?'Fasilitas awal':'Profil kandidat'
  const content=$('profile')
  content.replaceChildren(info([
    ['Bukti identitas',status[s.identity]],['Wilayah',s.address||s.area],['ID UML dilaporkan',s.uml],
    ['Lintang, bujur',s.coordinates?[...s.coordinates].reverse().join(', '):unknown],
    ['Jarak lurus',source?'Titik awal':km(distance(origin.coordinates,s.coordinates))],
    ['Rute jalan dan waktu',unknown],['Kapasitas publik',s.capacity],['POME eksternal',unknown],
    ['Mutu dan ruang proses',unknown],['Kontak grup',s.contact],['Periode sumber',s.observed],['Dokumen diperiksa',s.checked]
  ]),node('p',s.note),node('h3','Dasar informasi'))
  for(const key of s.sources){
    const [title,url]=sources[key]
    const a=node('a',title+(key===s.coordinateSource?' · titik':'')+' ↗')
    a.href=url;a.target='_blank';a.rel='noopener noreferrer';content.append(a)
  }
  content.append(node('p','Kelayakan aktual belum dapat ditentukan. Perlu konfirmasi pemilik, biaya, mutu, izin, volume dan akses angkut.'))
  if(source)content.append(node('p','Pilih kandidat di daftar atau peta untuk menguji pasangan.'))
  $('pick').parentNode.hidden=source
  $('cost').hidden=true;$('outcome').replaceChildren();$('send').hidden=true
  if(!source&&calculations.has(key(s)))showResult(calculations.get(key(s)))
  const detail=$('detail')
  if(!detail.open)detail.show()
  else if(!reduced()&&window.Motion){
    // Keep the shell and close control still as the selected site changes.
    const summary=$('summary')
    const style=summaryMotion?getComputedStyle(summary):null
    const from=style?{opacity:Number(style.opacity),transform:style.transform}:{opacity:.72,transform:'translateY(3px)'}
    summaryMotion?.stop()
    const active=window.Motion.animate(summary,{opacity:[from.opacity,1],transform:[from.transform,'translateY(0px)']},
      {duration:.16,ease:[.2,.82,.22,1]})
    summaryMotion=active
    active.then(()=>{if(summaryMotion===active)summaryMotion=null})
  }
  detail.scrollTop=0
  detail.querySelector('[data-close]').focus({preventScroll:true})
  if(!mobile())document.querySelector('.result.active')?.scrollIntoView({block:'nearest'})
}
const optionalInputs=new Set(['trip','km_rate','base_kwh','target_kwh','target_value_rp_kwh','surplus_value_rp_kwh'])
const economyFields=new Set(['base_kwh','target_kwh','target_value_rp_kwh','surplus_value_rp_kwh'])
const inputs={
 volume:['Pasokan (m³/tahun)',20000],payload:['Muatan (m³/rit)',20],
 purchase:['Harga POME (Rp/m³)',5000],trip:['Angkut PP (Rp/rit)',250000],
 handling:['Muat + bongkar (Rp/rit)',20000],testing:['Pengujian (Rp/rit)',10000],
 processing:['Proses (Rp/m³)',3000],donor:['Peluang donor (Rp/m³)',2000],
 yield:['Hasil neto (kWh/m³)',60],process:['Batas proses tambahan (m³/tahun)',null],
 machine:['Batas mesin (kWh/tahun)',null],delivery:['Batas penyaluran (kWh/tahun)',null],
 km:['Jarak jalan asumsi, satu arah (km)',null],hours:['Waktu satu arah asumsi (jam)',null],
 km_rate:['Tarif pengangkutan (Rp/km)',null],
 base_kwh:['Listrik internal neto (kWh/tahun)',null],target_kwh:['Target listrik (kWh/tahun)',null],
 target_value_rp_kwh:['Nilai listrik hingga target (Rp/kWh)',null],
 surplus_value_rp_kwh:['Nilai listrik surplus (Rp/kWh)',null]
}
for(const [id,[title,example]] of Object.entries(inputs)){
  const label=node('label',title),input=node('input')
  input.id='p-'+id;input.type='number';input.step='any';input.inputMode='decimal'
  input.min=['volume','payload','km','hours'].includes(id)?'0.00000001':'0'
  input.max=id==='yield'?10000:1000000000
  input.required=example!==null&&!optionalInputs.has(id)
  input.placeholder=input.required?'Wajib':economyFields.has(id)?'Acuan historis Bangka':'Opsional'
  label.append(input)
  if(economyFields.has(id))$('economyFields').append(label)
  else if(['machine','delivery','process'].includes(id))$('capFields').append(label)
  else $('fields').append(label)
}
for(const [title,fields,help] of [
  ['Volume dan harga',['volume','purchase'],'Berapa banyak yang tersedia dan berapa harga per m³?'],
  ['Pengangkutan',['payload','hours','trip','km_rate','km'],'Pilih biaya pulang-pergi per rit atau tarif per km dengan jarak jalan satu arah.'],
  ['Pengolahan dan listrik',['handling','testing','processing','donor','yield'],'Biaya peluang adalah nilai yang dilepas pemasok jika POME dikirim.']
]){
  const heading=node('h4',title)
  $('fields').append(heading,node('small',help))
  for(const field of fields)$('fields').append($('p-'+field).parentNode)
}
function fill(plan){
  for(const [id,[,v]] of Object.entries(inputs))$('p-'+id).value=(plan?plan[id]:v)??''
  $('capacity').open=['machine','process','delivery'].some(id=>$('p-'+id).value!=='')
  $('consent').checked=false
}
function invalidate(){
  request?.abort();request=null
  if(current){
    calculations.delete(key(current))
    const proof=document.querySelector('.result.active .proof')
    if(proof)proof.textContent=status[current.identity]+' · Belum dikonfirmasi'
  }
  $('outcome').replaceChildren();$('send').hidden=true
}
function openPlan(){
  $('evidence').open=false
  if($('cost').hidden){
    fill(calculations.get(key(current))?.plan||{})
    $('cost').hidden=false
  }
  $('example').focus()
  $('cost').scrollIntoView({block:'start',behavior:reduced()?'instant':'smooth'})
}
const bindings={supply:'pasokan',digester:'proses',machine:'mesin',grid:'penyaluran',yield:'rendemen'}
function showResult(r){
  const d=r.scenario.results.D
  $('outcome').replaceChildren(node('h3','Hasil hipotetis · satu tahun'),info([
    ['Rit pada volume rencana',num(r.trips)],['Logistik rencana','Rp'+num(r.logistics_rp)],
    ['Angkut pulang-pergi per rit','Rp'+num(r.transport_per_trip_rp)],
    ['Rit pada volume pilihan',num(r.at_model_volume.trips)],
    ['POME sampai lokasi pada volume rencana','Rp'+num(r.delivered_rp_m3)+'/m³'],
    ['Pembelian adaptif',num(d.purchase_m3)+' m³'],['Listrik tambahan tersalur',num(r.additional_kwh)+' kWh'],
    ['Biaya penerima per kWh tambahan',r.cost_per_kwh==null?'Tidak terdefinisi':'Rp'+num(r.cost_per_kwh)],
    ['Sisa target',num(d.gap_kwh)+' kWh'],
    ['Nilai bersih gabungan setelah rit dibulatkan','Rp'+num(r.at_model_volume.joint_net_rp)],
    ['Nilai bersih penerima','Rp'+num(r.at_model_volume.receiver_net_rp)],
    ['Nilai bersih pemasok','Rp'+num(r.at_model_volume.supplier_net_rp)],
    ['Batas aktif',r.scenario.active.map(s=>bindings[s]).join(', ')||'Tidak ada']
  ]),node('p',d.purchase_m3?'Model memilih pembelian pada asumsi ini. Bandingkan dengan pengolahan di asal melalui biaya peluang donor.':'Model memilih tanpa pembelian. Periksa batas dan alternatif pengolahan di asal.'),
  node('p','Biaya per m³ dirata-ratakan dari rencana. Baris nilai bersih sudah memeriksa ulang rit utuh pada volume pilihan, tetapi pilihan volumenya tidak mengoptimalkan rit diskret. Penerima diasumsikan menanggung biaya logistik. Harga POME adalah transfer dari penerima kepada pemasok.'),
  node('p',r.at_model_volume.receiver_net_rp<0||r.at_model_volume.supplier_net_rp<0
    ?'Setidaknya satu pihak rugi pada asumsi ini. Nilai gabungan saja tidak menunjukkan pertukaran yang layak untuk kedua pihak.'
    :'Kesediaan, izin angkut, dan kapasitas aktual masih harus dikonfirmasi.'))
  $('send').hidden=false
}
$('cost').onsubmit=async e=>{
  e.preventDefault()
  invalidate()
  const plan={...pair(origin,current,mode),accepted:$('consent').checked}
  for(const id of Object.keys(inputs)){
    const v=$('p-'+id).value
    plan[id]=v===''?null:Number(v)
  }
  if ((plan.trip === null) === (plan.km_rate === null) || (plan.km_rate !== null && plan.km === null)) {
    $('outcome').textContent='Pilih satu dasar angkut. Isi biaya per rit pulang-pergi, atau isi tarif per km bersama jarak satu arah.'
    $(plan.trip !== null && plan.km_rate !== null?'p-km_rate':plan.km_rate !== null?'p-km':'p-trip').focus()
    return
  }
  const job=new AbortController();request=job
  const timer=setTimeout(()=>job.abort(),10000)
  $('outcome').textContent='Menghitung…'
  try{
    const r=await json('/pair',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(plan),signal:job.signal})
    if(request!==job)return
    calculations.set(key(current),r)
    showResult(r)
    const proof=document.querySelector('.result.active .proof')
    if(proof)proof.textContent=status[current.identity]+' · Sudah diuji'
    $('outcome').scrollIntoView({block:'start'})
  }catch{
    if(request===job)$('outcome').textContent='Gagal menghitung. Periksa nilai biaya, batas dan koneksi ke server lalu coba lagi.'
  }finally{clearTimeout(timer)}
}
$('cost').oninput=invalidate
$('example').onclick=()=>{invalidate();fill();$('p-volume').focus()}
$('send').onclick=()=>{
  try{
    sessionStorage.setItem('bg-return',JSON.stringify({mode,origin:origin.id,active:current.id,checked:[...checked],
      filters:Object.fromEntries(['query','region','radius','identity','sort','profileType'].map(id=>[id,$(id).value]))}))
    sessionStorage.setItem('bg-plan',JSON.stringify(calculations.get(key(current)).plan))
    location.assign('/?pair=1#sim')
  }catch{$('outcome').append(node('p','Aktifkan penyimpanan tab untuk membuka simulator.'))}
}
function compare(){
  $('context').textContent='Titik awal '+origin.name+'. Belum ada konfirmasi transaksi. Tanda — berarti data belum tersedia atau belum dihitung.'
  const selected=[...checked].map(id=>byId(id))
  const bases=new Set(selected.map(s=>calculations.get(key(s))?.scenario.inputs).filter(Boolean)
    .map(inputs=>JSON.stringify([...economyFields].map(field=>inputs[field]))))
  if(bases.size>1)$('context').textContent+=' Asumsi pembangkit berbeda. Bandingkan nilai ekonomi setelah menyamakan target, listrik internal, dan nilai per kWh.'
  const table=node('table'),first=node('tr')
  first.append(node('th','Kandidat'))
  for(const s of selected){
    const th=node('th'),b=node('button',s.name)
    b.onclick=()=>{$('comparison').close();openProfile(s)}
    th.append(b);first.append(th)
  }
  table.append(first)
  for(const [title,value] of [
    ['Bukti',s=>status[s.identity]],['Jarak lurus',s=>km(distance(origin.coordinates,s.coordinates))],
    ['Rute terverifikasi',()=>unknown],['POME tersedia',()=>unknown],
    ['Uji hipotetis',(_,r)=>r?'Sudah dihitung':'Perlu asumsi'],
    ['Jalan asumsi (km)',(_,r)=>num(r?.plan.km)],['Waktu asumsi (jam)',(_,r)=>num(r?.plan.hours)],
    ['POME di lokasi pada volume rencana (Rp/m³)',(_,r)=>num(r?.delivered_rp_m3)],['Rendemen (kWh/m³)',(_,r)=>num(r?.plan.yield)],
    ['Peluang donor (Rp/m³)',(_,r)=>num(r?.plan.donor)],['Batas aktif',(_,r)=>r?r.scenario.active.map(k=>bindings[k]).join(', ')||'Tidak ada':'—'],
    ['Tambahan tersalur (kWh)',(_,r)=>num(r?.additional_kwh)],['Biaya penerima (Rp/kWh)',(_,r)=>num(r?.cost_per_kwh)],
    ['Nilai bersih gabungan (Rp)',(_,r)=>num(r?.at_model_volume.joint_net_rp)],
    ['Nilai bersih penerima (Rp)',(_,r)=>num(r?.at_model_volume.receiver_net_rp)],
    ['Nilai bersih pemasok (Rp)',(_,r)=>num(r?.at_model_volume.supplier_net_rp)]
  ]){
    const tr=node('tr'),th=node('th',title);th.scope='row';tr.append(th)
    for(const s of selected)tr.append(node('td',value(s,calculations.get(key(s)))))
    table.append(tr)
  }
  $('matrix').replaceChildren(table)
  $('comparison').showModal()
}
$('probe').onclick=async()=>{
  $('probe').disabled=true
  $('service').textContent='Memeriksa metadata BIG…'
  const results=await Promise.all(['WMS','WMTS','WCS'].map(async type=>{
    const job=new AbortController(),timer=setTimeout(()=>job.abort(),8000)
    try{
      const r=await fetch('https://ows.piksel.big.go.id/'+type.toLowerCase()+'?SERVICE='+type+'&REQUEST=GetCapabilities',{signal:job.signal,cache:'no-store',credentials:'omit'})
      const doc=new DOMParser().parseFromString(await r.text(),'application/xml')
      if(!r.ok||!doc.documentElement.localName.includes('Capabilities'))throw Error()
      const names=tag=>[...doc.getElementsByTagNameNS('*',tag)]
      const layers=names(type==='WCS'?'CoverageSummary':'Layer')
      const unique=values=>[...new Set(values.map(v=>v.trim()).filter(Boolean))]
      const entries=layers.flatMap(layer=>[...layer.children]
        .filter(child=>['Name','Identifier','CoverageId'].includes(child.localName))
        .map(child=>child.textContent))
      const report=[type+' · '+layers.length+' entri metadata']
      const fields={
        Lapisan:entries,
        Format:['Format','formatSupported','SupportedFormat'].flatMap(k=>names(k).map(n=>n.textContent)),
        CRS:['CRS','SRS','SupportedCRS','crsSupported'].flatMap(k=>names(k).map(n=>n.textContent)),
        Matriks:names('TileMatrixSet').filter(n=>!n.childElementCount).map(n=>n.textContent)
      }
      for(const [label,values] of Object.entries(fields)){
        const items=unique(values)
        if(items.length)report.push(label+' · '+items.slice(0,5).join(', ')+(items.length>5?' …':''))
      }
      return report.join('\n')
    }catch{return type+' · tidak terbaca'}
    finally{clearTimeout(timer)}
  }))
  $('service').textContent=results.join('\n\n')+'. Citra PIKSEL belum diaktifkan. Cakupan dan izin masih perlu diuji.'
  $('probe').disabled=false
}
$('listToggle').onclick=()=>{
  list(!main.classList.contains('list'))
  if(main.classList.contains('list'))$('results').querySelector('button')?.focus({preventScroll:true})
}
$('filter').onclick=()=>{dismiss();list(false);toggle('filter','filters')}
$('dataGuide').onclick=()=>{
  dismiss()
  if($('options').hidden)toggle('layers','options')
  $('basemap').focus({preventScroll:true})
}
$('layers').onclick=()=>{dismiss();toggle('layers','options')}
$('fit').onclick=()=>{dismiss();fit()}
$('lines').onchange=paint
$('prov').onchange=()=>{if(province)$('prov').checked?province.addTo(map):province.remove()}
$('compare').onclick=compare
$('pick').onclick=()=>choose(current.id)
$('plan').onclick=openPlan
$('detail').onclose=()=>{
  if($('detail').open)return
  dismiss()
  refreshSelection()
  if(document.activeElement&&document.activeElement!==document.body&&!$('detail').contains(document.activeElement))return
  const {element,id}=detailTrigger||{}
  const fallback=mobile() ? $('listToggle') : document.querySelector('.result[data-site="'+id+'"] button')
  if(element?.isConnected&&element.getClientRects().length)element.focus({preventScroll:true})
  else (fallback||$('origin')).focus({preventScroll:true})
}
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close()
for(const d of document.querySelectorAll('dialog'))d.onclick=e=>{
  const r=d.getBoundingClientRect()
  if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||$('comparison').open)return
  if($('detail').open){dismiss();return}
  list(false)
  if(!$('options').hidden)toggle('layers','options')
  if(!$('filters').hidden)toggle('filter','filters')
})
$('expandMap').onclick=()=>{
  dismiss()
  const wide=main.classList.toggle('wide')
  $('expandMap').textContent=wide?'Tampilkan daftar':'Sembunyikan daftar'
  $('expandMap').setAttribute('aria-expanded',String(!wide))
  map?.invalidateSize({animate:false})
}
async function restorePair(){
  try{
    const state=JSON.parse(sessionStorage.getItem('bg-return'))
    if(!state||!['mill','plant'].includes(state.mode))return
    const plan=JSON.parse(sessionStorage.getItem('bg-plan'))
    const src=byId(state.origin),dst=byId(state.active)
    if(!src||!dst||!dst.roles.includes(state.mode)||!src.roles.includes(state.mode==='mill'?'plant':'mill'))return
    const ids=pair(src,dst,state.mode)
    if(ids.supplier!==plan.supplier||ids.receiver!==plan.receiver)return
    sessionStorage.removeItem('bg-return')
    changeMode(state.mode)
    $('origin').value=src.id;start()
    for(const id of ['query','region','radius','identity','sort','profileType'])$(id).value=state.filters[id]
    for(const id of state.checked.slice(0,3))if(id!==src.id&&byId(id)?.roles.includes(mode))checked.add(id)
    render()
    if(!rows.some(s=>s.id===dst.id))clearFilters()
    openProfile(dst)
    const result=await json('/pair',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(plan)})
    if(origin===src&&current===dst&&$('detail').open&&$('cost').hidden){
      calculations.set(key(dst),result)
      showResult(result)
    }
  }catch{ /* A fresh visit or blocked tab storage leaves the directory usable. */ }
}
async function init(){
  try{
    const registry=await json('/facilities.json')
    sites=registry.sites;sources=registry.sources
    $('registrySize').textContent=sites.length+' fasilitas · '+sites.filter(site=>site.coordinates).length+' titik'
    for(const area of new Set(sites.map(s=>s.area)))option('region',area,area)
    for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>changeMode(b.dataset.mode)
    $('origin').onchange=start
    $('inspectOrigin').onclick=()=>openProfile(origin,true)
    $('inspectOrigin').disabled=false
    $('reset').onclick=()=>{dismiss();clearFilters();fit()}
    for(const k of ['query','region','radius','identity','sort','profileType'])$(k).oninput=()=>{
      dismiss();render()
      if(mobile()&&k==='query')list(true)
    }
    changeMode(mode)
    geography()
  }catch{
    $('count').textContent='Direktori tidak dapat dimuat.'
    $('status').textContent='Muat ulang atau buka Simulasi.'
    return
  }
  try{
    defaults=(await json('/config')).defaults
    restorePair()
    $('basis').textContent='Asumsi Bangka per tahun. Target '+num(defaults.target_kwh)+' kWh, internal '+num(defaults.base_kwh)+' kWh, nilai hingga target Rp'+num(defaults.target_value_rp_kwh)+'/kWh, surplus Rp'+num(defaults.surplus_value_rp_kwh)+'/kWh. Biaya rinci menggantikan proksi. Isi biaya angkut pulang-pergi per rit, atau tarif per km dengan jarak satu arah. Waktu opsional untuk perbandingan. Acuan listrik bisa diganti pada bagian Asumsi pembangkit.'
  }catch{$('plan').disabled=true;$('plan').textContent='Server simulasi tidak tersedia'}
}
init()
