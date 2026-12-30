// DOM integration with actual WSGI handlers. Does not assert CSS or GPU behavior.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {pathToFileURL} from 'node:url'
const {parseHTML}=await import(process.env.DOM_MODULE||'linkedom')
const isFile=process.argv.includes('--file')

const html=readFileSync(isFile?'public/index.html':'web/bangka.html','utf8')
const {document,window}=parseHTML(html)
window.portable=document.getElementById("portable")

const $=id=>document.getElementById(id)
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const store=new Map()
window.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}
const errors=[]
const requests=[]
let holdNext=false,failNext=false,apiUnavailable=false,release
function request(url,options={}){
  const body=options.body||''
  requests.push(url)
  if(apiUnavailable && url==='/simulate')return Promise.resolve({ok:false,status:503})
  if(failNext){
    failNext=false
    return Promise.resolve({ok:false,status:400})
  }
  const script=`from app import application
from io import BytesIO
import sys
body=sys.stdin.buffer.read()
env={'REQUEST_METHOD':'POST' if body else 'GET','PATH_INFO':sys.argv[1],'wsgi.input':BytesIO(body),'CONTENT_LENGTH':str(len(body)),'CONTENT_TYPE':'application/json'}
sys.stdout.buffer.write(application(env,lambda s,h:None)[0])`
  const data=execFileSync('python3',['-B','-c',script,url],{input:body})
  const response={ok:true,json:async()=>JSON.parse(data)}
  if(holdNext){
    holdNext=false
    return new Promise(resolve=>{release=()=>resolve(response)})
  }
  return Promise.resolve(response)
}
const {HTMLInputElement,HTMLSelectElement}=window
Object.defineProperty(HTMLInputElement.prototype,'validity',{get(){return {valid:this.value!==''?+this.value>=+(this.min??0)&&+this.value<=+this.max:!this.required}}})
Object.defineProperty(HTMLSelectElement.prototype,'value',{get(){return this._v},set(x){this._v=x}})
for(const d of document.querySelectorAll('dialog')){
  d.showModal=()=>d.open=true;d.close=()=>d.open=false
}
let exported
const url={createObjectURL(blob){exported=blob;return 'blob:demo'},revokeObjectURL(){}}
const context=vm.createContext({window,document,fetch:request,location:{search:'?flat=1'},AbortController,console:{...console,error:e=>errors.push(String(e))},setTimeout:(fn,t)=>t===30000?null:setTimeout(fn,t),clearTimeout,Blob,URL:url,Response,atob,DecompressionStream})
const code=isFile?html.split('<script type="module">')[1].split('</script>')[0]:readFileSync('web/app.js','utf8')
await vm.runInContext('(async()=>{'+code+'})()',context)
await sleep(200)
assert.deepEqual(errors,[])
console.log($("feedback").textContent);const purchase=()=> $('purchase').textContent
assert.equal(purchase(),'38.854,47')
assert.equal(Boolean($("edit").hidden),isFile)
assert.equal($('flat').children.length,6)
assert.equal($('rows').children.length,4)
assert.equal(document.body.dataset.screen,'story')
assert($('lab').hasAttribute('inert'))
$('begin').click()
assert.equal(document.body.dataset.screen,'lab')
assert(!$('lab').hasAttribute('inert'))
assert($('story').hasAttribute('inert'))
assert.equal($('simTab').getAttribute('aria-current'),'page')
$('footStudy').click()
assert($('evidence').open && !$('assumptions').hidden)
$('evidence').close()
assert.equal($('below').textContent,'Rp421')
assert.equal($('above').textContent,'Rp422')
$('below').click();await sleep(190)
assert.equal(purchase(),'38.854,47')
$('above').click();await sleep(190)
assert.equal(purchase(),'62.388')
assert.match($('changed').textContent,/421.*422.*naik 23.533,53/)
assert.equal($('above').getAttribute('aria-pressed'),'true')
$('below').click();await sleep(190)
assert.match($('changed').textContent,/turun/)
for(const [i,value] of ['38.854,47','38.854,47','62.388','31.194','0','62.388','0'].entries()){
  $('preset').onchange({target:{value:i}})
  await sleep(145)
  assert.equal(purchase(),value)
  if(i===3){
    assert.match($('rows').textContent,/Tidak layak/)
    assert.match($('gap').textContent,/507.828/)
    assert.match($('ranking').children[1].textContent,/Tidak layak/)
    assert.equal($('ranking').children[1].querySelector('.rail'),null)
    assert.match($('fromTo').textContent,/Surplus bernilai.*Proses terbatas/)
    assert.match($('inputChanges').textContent,/Kapasitas proses tambahan.*Tidak mengikat.*31\.194/)
    assert.match($('outputChanges').textContent,/62\.388.*31\.194.*507\.828/)
  }
  if(i===4){
    assert.match($('why').textContent,/Kapasitas mesin nol/)
    assert.doesNotMatch($('why').textContent,/biaya peluang/i)
  }
  if(i===6){
    assert.equal($('below').textContent,'Rp1.684')
    assert.equal($('above').textContent,'Rp1.685')
    assert.match($('why').textContent,/biaya peluang donor/i)
    assert.match($('why').textContent,/1\.684,82.*1\.575/)
    assert.match($('why').textContent,/282\.861\.890/)
    assert.match($('limits').textContent,/Target bisa dicapai/)
  }
  if(i===5)assert.match($('totals').textContent,/1.404.992/)
  $('price').oninput({target:{value:422}});await sleep(190)
  if(i===0)assert.equal(purchase(),'62.388')
}
$('reset').click();await sleep(160)
assert.equal(purchase(),'38.854,47')
assert.equal(Boolean($("edit").hidden),isFile)
assert($('changes').hidden)
$('price').onpointerdown()
$('price').oninput({target:{value:310}})
await sleep(200)
for(const value of [0,1575,999,421,422])$('price').oninput({target:{value}})
$('price').onpointerup()
await sleep(190)
assert.equal(purchase(),'62.388')
assert.equal($('changes').hidden,false)
assert.match($('inputChanges').textContent,/surplus0 Rp.*422 Rp/)
assert.match($('outputChanges').textContent,/38\.854,47.*62\.388/)
$('analyse').click()
assert.equal(document.body.dataset.screen,'analysis')
assert.equal($('analysis').hidden,false)
assert($('workspace').hidden)
assert.match($('analysisContext').textContent,/422/)
assert.match($('analysisDecision').textContent,/62\.388/)
for(let j=0;j<7;j++){
  $('metric').value=String(j)
  $('metric').onchange()
  assert.equal($('ranking').children.length,4)
  for(const [index,row] of Array.from($('rows').children).entries()){
    assert.equal($('ranking').children[index].querySelector('span').textContent,row.children[j+1].textContent)
    assert.equal(row.querySelectorAll('.chosen').length,1)
    assert(row.children[j+1].classList.contains('chosen'))
  }
}
$('footStudy').click()
assert($('evidence').open && !$('sources').hidden)
$('evidence').close()
$('info').click();assert($('evidence').open)
assert.equal($('history').children.length,3)
assert.match($('history').textContent,/4.971.184/)
$('readSource').click()
assert(!$('sources').hidden && $('past').hidden)
$('evidence').close()
$('basis').click()
assert(!$('assumptions').hidden)
assert.equal($('fieldChoice').children.length,11)
assert.match($('register').textContent,/422 Rp/)
$('fieldChoice').value='machine_cap_kwh'
$('fieldChoice').onchange()
assert.match($('register').textContent,/Belum diukur/)
$('evidence').close()
$('back').click()
assert.equal(document.body.dataset.screen,'lab')
assert.equal(purchase(),'62.388')
$('storyTab').click();$('simTab').click();$('compareTab').click();$('back').click()
assert.equal(purchase(),'62.388')
assert.equal($('surplus_value_rp_kwh').value,'422')
$('steps').children[2].click();assert.match($('inspection').textContent,/Mikroba/)
if(!isFile){
  // A slow response may arrive after cancellation. Do not repaint its old values.
  holdNext=true
  $('zero').click();await sleep(170)
  assert.equal(typeof release,'function')
  $('try').click();await sleep(190)
  const summary=$('inputChanges').textContent
  release();await sleep(20)
  assert.equal(purchase(),'62.388')
  assert.equal($('inputChanges').textContent,summary)
  failNext=true
  $('zero').click();await sleep(170)
  assert.match(errors.pop(),/Periksa nilai parameter/)
  assert.match($('feedback').textContent,/sebelumnya/)
  assert($('export').disabled)
  assert($('analyse').disabled&&$('compareTab').disabled)
  assert.equal($('retry').hidden,false)
  assert.equal(purchase(),'62.388')
  $('retry').click();await sleep(180)
  assert.equal(purchase(),'38.854,47')
  assert.equal($('export').disabled,false)
  assert($('retry').hidden)
  apiUnavailable=true
  $('price').oninput({target:{value:707}});await sleep(380)
  assert.equal(purchase(),'62.388')
  assert.match($('feedback').textContent,/Hasil preset tersimpan/)
  $('target_kwh').value='10000000';$('target_kwh').oninput();await sleep(320)
  assert.match(errors.pop(),/HTTP 503/)
  assert($('export').disabled)
  assert.match($('feedback').textContent,/Layanan hitung belum tersedia/)
  apiUnavailable=false
  $('reset').click();await sleep(180)
  $('edit').click();assert($('settings').open)
  for(const k of Object.keys((await (await request('/config')).json()).defaults)){
    $(k).value='0';$(k).oninput()
    await sleep(280)
    assert.equal($('export').disabled,false,k)
    const reason={yield_kwh_m3:/rendemen/i,sale_cap_kwh:/penyaluran nol/i,
      admissible_m3:/proses tambahan nol/i,machine_cap_kwh:/mesin nol/i,
      supply_cap_m3:/pasokan luar/i,target_kwh:/sudah memenuhi/i}
    if(k==='yield_kwh_m3')assert($('above').hidden&&$('below').hidden)
    if(k==='cost_rp_m3')assert($('above').hidden&&$('below').hidden)
    if(reason[k])assert.match($('why').textContent,reason[k])
    $('reset').click();await sleep(150)
  }
  $('sale_cap_kwh').value='-2';$('sale_cap_kwh').oninput()
  assert($('export').disabled)
  assert($('analyse').disabled&&$('compareTab').disabled)
  $('reset').click();await sleep(160)
}
$('json').click()
const result=JSON.parse(await exported.text())
assert.deepEqual(result.results,(await (await request('/simulate',{body:JSON.stringify(result.inputs)})).json()).results)
$('csv').click();assert.equal((await exported.text()).split('\r\n').length,5)
assert.deepEqual(errors,[])
$('launcher').click()
$('findCmd').value='demo';$('findCmd').oninput()
assert.equal($('actions').children.length,1)
$('commands').close()
const initial=purchase()
await $('startTour').onclick()
assert.match($('tourData').textContent,/2019/)
$('tourNext').click();$('tourNext').click()
assert.match($('tourData').textContent,/38.854,47/)
$('tourNext').click()
assert.match($('tourData').textContent,/62.388/)
$('tourNext').click()
assert.match($('tourData').textContent,/1.575.*31.194.*507.828/)
$('tourNext').click()
assert($('evidence').open)
$('evidence').close()
assert.equal(purchase(),initial)
$('simTab').click()
await $('boundary').onclick()
assert.match($('samples').textContent,/421.*38.854,47.*422.*62.388/)
$('economics').close()
if(!isFile){
  $('library').click();$('saveCase').click()
  assert.equal($('savedRows').children.length,1)
  const imported={...result,scenario:'Biaya uji',inputs:{...result.inputs,surplus_value_rp_kwh:1575},results:{D:{purchase_m3:99}}}
  const add=doc=>$('importCase').onchange({target:{files:[{size:4000,text:async()=>JSON.stringify(doc)}]}})
  await add({...imported,inputs:{bad:2}})
  assert.equal($('savedRows').children.length,1)
  await add(imported)
  assert.equal($('savedRows').children.length,2,$('saveStatus').textContent)
  for(const el of $('savedRows').querySelectorAll('input')){el.checked=true;el.onchange()}
  await $('compareSaved').onclick()
  assert.match($('savedCompare').textContent,/62.388/)
  await $('savedRows').children[1].querySelector('button').onclick()
  await sleep(160)
  assert.equal(purchase(),'62.388')
  $('reset').click();await sleep(160)
  assert.equal(purchase(),'38.854,47')
}
assert.deepEqual(errors,[])
console.log('Demo, command search and decision boundary passed')
console.log(isFile?'portable':'local','DOM controller passed, WSGI calls',requests.length)
