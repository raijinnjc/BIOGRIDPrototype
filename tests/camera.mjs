// Real Three.js geometry, ray casting and camera matrices. No WebGL renderer.
import * as T from '../web/vendor/three.mjs'
import {plant,applyScenario,centers} from '../web/model.mjs'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const data=JSON.parse(execFileSync('python3',['-B','-c',
  'from scenarios import *; print(json.dumps([simulate({**DEFAULT,**x}) for _,_,x in PRESETS]))']))
let root,cam,frames=0,closed=false,resize,now=0,nextFrame=0
const pending=new Map(),delays=new Map()
const events=new Map()
const page={hidden:false,querySelector:()=>null,
  addEventListener:(key,fn)=>events.set(key,fn),removeEventListener:key=>events.delete(key)}
const motion={matches:true,addEventListener:(key,fn)=>events.set(key,fn),removeEventListener:key=>events.delete(key)}
let setVisible
class Visibility{
  constructor(fn){setVisible=v=>fn([{isIntersecting:v}])}
  observe(){} disconnect(){}
}
function schedule(fn,ms){delays.set(++nextFrame,{fn,time:now+ms});return nextFrame}
function tick(time){
  now=time
  for(const [id,{fn,time:due}] of [...delays]){
    if(now>=due){delays.delete(id);fn()}
  }
  for(const [id,callback] of [...pending]){
    pending.delete(id)
    callback(now)
  }
}
class Renderer{
  shadowMap={}
  setPixelRatio(){}
  setSize(){}
  render(scene,camera){
    camera.updateMatrixWorld()
    scene.updateMatrixWorld()
    root=scene.children[0];cam=camera;frames++
  }
  dispose(){closed=true}
}
class Studio{fromScene(){return {dispose(){}}}dispose(){}}
const src=readFileSync('web/view.mjs','utf8').replace(/^import .*$/gm,'').replace('export function','function')
const viewport=Function('T','plant','applyScenario','centers','matchMedia','devicePixelRatio','ResizeObserver','cancelAnimationFrame','requestAnimationFrame','performance','IntersectionObserver','setTimeout','clearTimeout',src+'; return viewport')(
  {...T,WebGLRenderer:Renderer,PMREMGenerator:Studio},plant,applyScenario,centers,()=>motion,1,
  class {constructor(fn){resize=fn} observe(){} disconnect(){}},id=>pending.delete(id),cb=>{pending.set(++nextFrame,cb);return nextFrame},{now:()=>now},Visibility,schedule,id=>delays.delete(id))
const canvas={ownerDocument:page,clientWidth:800,clientHeight:500,getBoundingClientRect(){return {left:0,top:0,width:this.clientWidth,height:this.clientHeight}},
 addEventListener(){},removeEventListener(){},setPointerCapture(){}}
let picked,anchor
const view=viewport(canvas,id=>{picked=id;view.focus(id)},()=>assert.fail(),(x,y)=>{anchor=[x,y]})
view.update(data[0])
const batch=root.children.map(o=>o.uuid)
for(const [w,h] of [[292,220],[674,400],[520,410],[860,510]]){
  canvas.clientWidth=w;canvas.clientHeight=h;resize()
  const bounds=new T.Box3()
  for(const o of root.children){
    const a=o.geometry.attributes.position
    for(let i=0;i<a.count;i++)bounds.expandByPoint(new T.Vector3().fromBufferAttribute(a,i).project(cam))
  }
  console.log(w,h,bounds.min.toArray().slice(0,2),bounds.max.toArray().slice(0,2))
  for(const k of ['x','y'])assert(bounds.min[k]>-1&&bounds.max[k]<1)
  const p=new T.Vector3(...centers.digester).project(cam)
  const e={clientX:(p.x+1)*w/2,clientY:(1-p.y)*h/2,isPrimary:true,button:0}
  canvas.onpointerdown(e);canvas.onpointerup(e)
  assert.equal(picked,'digester')
  assert(anchor.every(n=>Number.isFinite(n)&&Math.abs(n-.5)<.001))
  view.focus(picked,true)
  assert(root.children.find(o=>o.userData.part==='lid').position.y>1)
  const before=cam.position.clone()
  view.adjust('left');assert(cam.position.distanceTo(before)>1)
  const width=cam.right;view.adjust('in');assert(cam.right<width)
  view.adjust('home')
}
for(let i=0;i<500;i++){
  const d=data[i%data.length]
  view.update(d)
  assert.equal(root.children.find(o=>o.userData.part==='power').userData.flow,d.results.D.sale_kwh>0)
  assert.equal(root.children.find(o=>o.userData.part==='feed').userData.flow,d.results.D.purchase_m3>0)
}
assert.deepEqual(batch,root.children.map(o=>o.uuid))
motion.matches=false
const home=cam.position.clone()
view.focus('digester')
assert(cam.position.equals(home))
tick(80)
const tone=id=>root.children.find(o=>o.userData.stage===id).userData.gray.value
assert.equal(tone('digester'),0)
assert(tone('grid')>0&&tone('grid')<1)
const early=cam.position.distanceTo(home)
tick(340)
assert(cam.position.distanceTo(home)>early)
assert(pending.size===1)
const interrupted=cam.position.clone()
const currentTone=tone('grid')
view.focus('grid')
assert.equal(tone('grid'),currentTone)
assert(cam.position.equals(interrupted))
assert.equal(pending.size,1)
tick(1020)
assert.equal(tone('grid'),0)
assert.equal(tone('digester'),1)
view.update(data[3])
assert.equal(tone('digester'),1)
assert.equal(pending.size,1)
tick(1390)
assert.equal(pending.size,0)
view.focus('digester',true)
tick(1990)
const lid=root.children.find(o=>o.userData.part==='lid')
assert(lid.position.y>0&&lid.position.y<1.58)
view.adjust('in')
tick(2380)
assert(lid.position.y>1&&lid.position.y<1.58)
tick(2590)
assert.equal(lid.position.y,1.58)
canvas.onkeydown({key:'ArrowRight',preventDefault(){}})
assert.equal(pending.size,0)
assert.equal(delays.size,0)
view.focus('',false,true)
const stationary=cam.position.clone()
assert.equal(delays.size,0)
assert.equal(pending.size,1)
assert(root.children.every(o=>o.userData.gray.value===0))
tick(2630)
assert(!cam.position.equals(stationary))
assert(cam.position.distanceTo(stationary)<.05)
const hold={isPrimary:true,button:0,clientX:100,clientY:100,pointerId:1}
canvas.onpointerdown(hold)
const paused=cam.position.clone()
tick(3000)
assert(cam.position.equals(paused))
canvas.onpointercancel()
tick(3040)
assert(!cam.position.equals(paused))
view.syncOrbit();view.syncOrbit()
assert.equal(pending.size,1)
view.focus('grid')
tick(27590);tick(34000)
assert.equal(pending.size+delays.size,0)
view.focus('',false,true)
setVisible(false);tick(40000)
assert.equal(pending.size+delays.size,0)
setVisible(true)
assert.equal(pending.size,1)
motion.matches=true;events.get('change')()
tick(50000)
assert.equal(pending.size+delays.size,0)
motion.matches=false;events.get('change')()
tick(54500)
assert.equal(pending.size,1)
page.hidden=true;events.get('visibilitychange')()
assert.equal(pending.size+delays.size,0)
page.hidden=false;events.get('visibilitychange')()
view.dispose();assert(closed)
assert.equal(events.size+pending.size+delays.size,0)
console.log('camera and selection checks passed',frames,'draw requests')
