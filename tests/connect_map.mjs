// Real Leaflet/MarkerCluster + WSGI under a synthetic DOM. Not a browser/GPU test.
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import * as explore from '../web/explore.mjs'
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom')
const read=name=>readFileSync('web/'+name,'utf8')
const {document,window:dom}=parseHTML(read('connect.html'))
const $=id=>document.getElementById(id)
const {HTMLInputElement,HTMLSelectElement,HTMLElement}=dom
const window={document,HTMLElement,Element:dom.Element}
Object.defineProperty(HTMLInputElement.prototype,'validity',{get(){return {valid:true}}})
Object.defineProperty(HTMLSelectElement.prototype,'value',{get(){return this._v||''},set(x){this._v=x}})
for(const [name,value] of Object.entries({clientWidth:980,clientHeight:680,offsetWidth:980,offsetHeight:680}))Object.defineProperty(HTMLElement.prototype,name,{get:()=>value})
HTMLElement.prototype.scrollIntoView=()=>{}
HTMLElement.prototype.getClientRects=()=>[]
for(const d of document.querySelectorAll('dialog')){
  d.show=d.showModal=()=>d.open=true;d.close=()=>{d.open=false;d.onclose?.()}
}
const create=document.createElementNS.bind(document)
document.createElementNS=(ns,tag)=>{const x=create(ns,tag);if(tag==='svg')x.createSVGRect=()=>({});return x}
for(const c of document.querySelectorAll('[checked]'))c.checked=true
const storage=new Map()
const location={search:"?dataset=bangka",assign(url){this.url=url}}
const context=vm.createContext({...explore,URLSearchParams,Element:dom.Element,console,window,document,navigator:{platform:'Mac',userAgent:'Mozilla',appVersion:'5.0'},location,AbortController,
  sessionStorage:{getItem:k=>storage.get(k),removeItem:k=>storage.delete(k),setItem:(k,v)=>storage.set(k,v)},setTimeout,clearTimeout,matchMedia:q=>({matches:process.argv.includes('--mobile')&&/max-width|reduced-motion/.test(q)}),
  ResizeObserver:class{observe(){}},fetch:async(path,options={})=>{
    if(path.endsWith('json'))return {ok:true,json:async()=>JSON.parse(read(path.slice(1)))}
    const body=options.body||''
    const cmd=`from app import application
import io,sys
b=sys.stdin.buffer.read()
env=dict(PATH_INFO=sys.argv[1],REQUEST_METHOD='POST' if b else 'GET',CONTENT_TYPE='application/json',CONTENT_LENGTH=str(len(b)),**{'wsgi.input':io.BytesIO(b)})
sys.stdout.buffer.write(b''.join(application(env,lambda s,h:None)))`
    const data=execFileSync('python3',['-B','-c',cmd,path],{input:body})
    return {ok:true,json:async()=>JSON.parse(data)}
  }})
window.requestAnimationFrame=f=>setTimeout(f,15);window.cancelAnimationFrame=clearTimeout
window.addEventListener=()=>{};window.removeEventListener=()=>{}
window.screen={};dom.getComputedStyle=window.getComputedStyle=e=>e.style
if(!process.argv.includes('--offline')){
  vm.runInContext(read('vendor/leaflet.js'),context)
  context.L=window.L
  vm.runInContext(read('vendor/markercluster.js'),context)
}
const start=performance.now()
await vm.runInContext(read('connect.mjs').replace(/^import .*$/m,'').replace(/\binit\(\)\s*$/,'init()'),context)
await new Promise(r=>setTimeout(r,60))
const run=code=>vm.runInContext(code,context)
const count=()=>document.querySelectorAll('.result').length
assert(count()>=7,$('count').textContent)
if(context.L){
 assert(run('!!map'),$('status').textContent)
 $('dataGuide').click();assert(!$('options').hidden)
 $('layers').click();assert($('options').hidden)
 assert.match($('registrySize').textContent,/12 fasilitas · 10 titik/)
 assert.equal(run('markers.getLayers().length'),count()+1)
 assert.equal($('status').textContent,'')

 assert(document.querySelector('.leaflet-overlay-pane path'))
 $('prov').checked=true;$('prov').onchange()
 assert(document.querySelectorAll('.leaflet-overlay-pane path').length>=2)
 // Synthetic tile events verify layer switching without contacting EOX.
 $('satellite').click()
 const tiles=run("Object.values(map._layers).find(l=>l instanceof L.TileLayer)")
 assert.match(tiles._url,/s2cloudless-2024_3857/)
 tiles.fire('tileload');tiles.fire('load')
 assert($('map').classList.contains('satView'))
 tiles.fire('tileerror')
 await new Promise(resolve=>setTimeout(resolve,15))
 assert(!$('map').classList.contains('satView'))
 assert.equal($('satellite').getAttribute('aria-pressed'),'false')
 assert.match($('status').textContent,/lokal/)
 $('satellite').click();$('satellite').click()
 assert.equal(run("Object.values(map._layers).filter(l=>l instanceof L.TileLayer).length"),0)
 $('radius').value='50';$('radius').oninput()
 assert(run('edges.getLayers().some(item=>item instanceof L.Circle&&item.getRadius()===50000)'))
 $('radius').value='';$('radius').oninput()
 const pin=run("pins.get('BG03')")
 run("openProfile(byId('BG05'));openProfile(byId('BG03'))")
 assert.equal(pin,run("pins.get('BG03')"))
 assert.match($('journey').textContent,/Tengkalat/)
 $('detail').close()
 console.log('Leaflet projection, clusters and land paths rendered in synthetic DOM',Math.round(performance.now()-start),'ms including Python /config and test wait')
}else assert.match($('status').textContent,/tidak tersedia/)
$('query').value='Palmindo';$('query').oninput()
assert.equal(count(),1)
if(context.L){
 assert.equal(run('markers.getLayers().length'),2)
 run("markers.getLayers().find(x=>x.options.title.startsWith('Palmindo')).fire('click')")
}else document.querySelector('.result button').click()
assert.match($('title').textContent,/Palmindo/)
$('pick').click()
$('plan').click();$('example').click()
$('consent').checked=true
await $('cost').onsubmit({preventDefault(){}})
assert(!$('send').hidden,$('outcome').textContent)
$('send').click()
assert.equal(location.url,'/?pair=1#sim')
assert.equal(JSON.parse(storage.get('bg-plan')).supplier,'BG03')
$('detail').close()
$('compare').click()
assert.match($('matrix').textContent,/Palmindo/)
$('comparison').close()
$('query').value='xxxx';$('query').oninput();assert.equal(count(),0)
document.querySelector('[data-mode="plant"]').click()
assert(count()>=2)
assert.match($('results').textContent,/Sungai Terlung/)
$('identity').value='government';$('identity').oninput()
if(context.L)assert.equal(run('markers.getLayers().length'),1)
await run('restorePair()')
assert.match($('title').textContent,/Palmindo/)
assert(!$('send').hidden)
$('detail').close()
$('expandMap').click()
assert(document.querySelector('main').classList.contains('wide'))
$('expandMap').click()
console.log('Pair, handoff, comparison, empty and reverse mode passed')
if(context.L)run('map.remove()')
