import * as T from './vendor/three.mjs'
import {plant,applyScenario,centers} from './model.mjs'

const CAMERA_MOVE_MS=1050
const CUTAWAY_MOVE_MS=1200
const CAMERA_STEP_MS=380

const COLOR_MS=360
const ORBIT_MS=150000

export function viewport(canvas,inspect,failed,projectLabel){
  const anchor=new T.Vector3()
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-8,8,5,-5,.1,80)
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  const compact=matchMedia('(max-width: 680px)').matches
  renderer.setPixelRatio(Math.min(devicePixelRatio,compact?1.5:2))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.05
  const root=plant()
  scene.add(root,new T.HemisphereLight(0xe0ecef,0xc5baa2,1.53))
  const key=new T.DirectionalLight(0xfff0d2,2.5)
  key.position.set(-5,12,6)
  key.castShadow=true
  Object.assign(key.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.1,far:38})
  key.shadow.camera.updateProjectionMatrix()
  const size=compact?1024:2048
  key.shadow.mapSize.set(size,size)
  key.shadow.normalBias=.017
  key.shadow.bias=-.00015
  const rim=new T.DirectionalLight(0xc9eaff,1.8)
  rim.position.set(4,4,-7)
  scene.add(key,rim)
  // Studio reflection panels. No network textures.
  const studio=new T.Scene()
  studio.background=new T.Color(0x414953)
  for(const [x,y,z,w,h,power] of [[-5,3,0,4,7,4],[4,2,-3,2,7,6],[0,6,2,7,3,3]]){
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(power,power,power)}))
    panel.position.set(x,y,z);panel.lookAt(0,0,0);studio.add(panel)
  }
  const pm=new T.PMREMGenerator(renderer),env=pm.fromScene(studio,.04)
  scene.environment=env.texture
  pm.dispose()
  studio.children.forEach(o=>{o.geometry.dispose();o.material.dispose()})
  const home={az:.418,el:.55,zoom:1,x:0,y:.75,z:0,lift:0}
  let pose={...home},frame=0,drag=null,selected='',data
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const clamp=T.MathUtils.clamp
  const page=canvas.ownerDocument
  let orbitFrame=null,visible=true,moving=false,disposed=false
  function canOrbit(){
    return visible&&!disposed&&!moving&&!drag&&!selected&&!motion.matches&&
      !canvas.hidden&&!page.hidden&&!page.querySelector('dialog[open]')&&pose.zoom<=1.3
  }
  function stopOrbit(){
    if(orbitFrame!==null)cancelAnimationFrame(orbitFrame)
    orbitFrame=null
  }
  function syncOrbit(){
    if(!canOrbit())return stopOrbit()
    if(orbitFrame!==null)return
    let previous=performance.now()
    function orbit(now){
      orbitFrame=null
      if(!canOrbit())return
      const dt=now-previous
      if(dt>=1000/30-1){
        previous=now
        pose.az=(pose.az+Math.min(dt,80)*2*Math.PI/ORBIT_MS)%(2*Math.PI)
        draw()
      }
      orbitFrame=requestAnimationFrame(orbit)
    }
    orbitFrame=requestAnimationFrame(orbit)
  }
  const visibility=new IntersectionObserver(entries=>{
    visible=entries[entries.length-1].isIntersecting
    syncOrbit()
  })
  visibility.observe(canvas)
  motion.addEventListener('change',syncOrbit)
  const activity=['visibilitychange','close']
  for(const event of activity)page.addEventListener(event,syncOrbit,true)
  const stages=[...new Set(root.children.map(o=>o.userData.stage))]
  for(const stage of stages)pose['gray_'+stage]=0
  function draw(){
    const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight)
    if(!aspect)return
    const span=Math.max(8.1,5.45*aspect)/pose.zoom
    Object.assign(camera,{left:-span,right:span,top:span/aspect,bottom:-span/aspect})
    camera.updateProjectionMatrix()
    const dist=22*Math.cos(pose.el)
    camera.position.set(pose.x+dist*Math.sin(pose.az),pose.y+22*Math.sin(pose.el),pose.z+dist*Math.cos(pose.az))
    camera.lookAt(pose.x,pose.y,pose.z)
    for(const o of root.children){
      o.userData.gray.value=pose['gray_'+o.userData.stage]
      if(o.userData.part==='lid'&&o.position.y!==pose.lift){
        o.position.y=pose.lift
        renderer.shadowMap.needsUpdate=true
      }
      if(o.userData.part==='bridge'){
        o.visible=pose.lift>.3
        o.position.y=pose.lift*.23
      }
    }
    renderer.render(scene,camera)
    if(selected&&projectLabel){
      anchor.set(...centers[selected]).project(camera)
      projectLabel((1+anchor.x)/2,(1-anchor.y)/2)
    }
  }
  // One frame loop. A manual zoom can interrupt zoom without freezing the lid.
  const tracks=new Map()
  function advance(now){
    for(const [key,{from,to,start,duration}] of tracks){
      const t=motion.matches?1:clamp((now-start)/duration,0,1)
      const eased=(1-Math.cos(t*Math.PI))/2
      pose[key]=t===1?to:from+(to-from)*eased
      if(t===1)tracks.delete(key)
    }
    draw()
    moving=tracks.size>0
    if(moving)frame=requestAnimationFrame(advance)
    else syncOrbit()
  }
  function move(next,duration){
    cancelAnimationFrame(frame)
    stopOrbit()
    const start=performance.now()
    for(const [key,to] of Object.entries(next)){
      tracks.delete(key)
      if(duration&&!motion.matches&&pose[key]!==to){
        tracks.set(key,{from:pose[key],to,start,duration:key.startsWith('gray_')?COLOR_MS:duration})
      }else pose[key]=to
    }
    moving=tracks.size>0
    if(moving)frame=requestAnimationFrame(advance)
    if(!moving||!duration||motion.matches)draw()
    if(!moving)syncOrbit()
  }
  function focus(id,opened=false,instant=false){
    selected=id
    if(data)applyScenario(root,data,id,true)
    const duration=instant?0:opened||pose.lift>0?CUTAWAY_MOVE_MS:CAMERA_MOVE_MS
    const tones={}
    for(const stage of stages)tones['gray_'+stage]=id&&stage!==id?1:0
    if(!id)return move({...tones,...home,az:home.az+Math.round((pose.az-home.az)/(2*Math.PI))*2*Math.PI},duration)
    const [x,y,z]=centers[id]
    const angle={mill:-.64,supply:.28,digester:.42,gas:2.7,machine:.65,grid:1.92}[id]
    const az=angle+Math.round((pose.az-angle)/(2*Math.PI))*2*Math.PI
    move({...tones,x,y:y+(opened ? .95 : 0),z,az,zoom:opened?1.9:2.12,lift:opened?1.58:0,el:opened?.62:.5},duration)
  }
  function adjust(action,instant=false){
    if(action==='home')return inspect('',instant)
    const duration=instant?0:CAMERA_STEP_MS
    if(action==='in'||action==='out')return move({zoom:clamp(pose.zoom*(action==='in'?1.28:1/1.28),.8,3.4)},duration)
    move({az:pose.az+(action==='left'?-.46:.46)},duration)
  }
  const ray=new T.Raycaster()
  function hit(e){
    const rect=canvas.getBoundingClientRect()
    ray.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-(e.clientY-rect.top)*2/rect.height},camera)
    const id=ray.intersectObjects(root.children.filter(o=>o.visible),false)[0]?.object.userData.stage
    return centers[id]?id:''
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    stopOrbit()
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,moved:false}
  }
  canvas.onpointermove=e=>{
    if(!drag||!e.isPrimary)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved&&Math.hypot(dx,dy)<5)return
    Object.assign(drag,{x:e.clientX,y:e.clientY,moved:true})
    move({az:pose.az-dx*.006,el:clamp(pose.el+dy*.006,.18,1.27)},0)
  }
  canvas.onpointerup=e=>{
    if(!e.isPrimary||!drag)return
    const click=!drag.moved
    drag=null
    if(click)inspect(hit(e))
    syncOrbit()
  }
  canvas.onpointercancel=()=>{drag=null;syncOrbit()}
  canvas.onkeydown=e=>{
    const action={ArrowLeft:'left',ArrowRight:'right','+':'in','=':'in','-':'out',Home:'home'}[e.key]
    if(action){e.preventDefault();adjust(action,true)}
  }
  canvas.onwheel=e=>{
    if(!e.shiftKey)return
    e.preventDefault()
    move({zoom:clamp(pose.zoom*Math.exp(-(e.deltaY||e.deltaX)*.002),.8,3.4)},0)
  }
  const observer=new ResizeObserver(()=>{
    if(canvas.clientWidth){renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);draw()}
  })
  observer.observe(canvas)
  canvas.addEventListener('webglcontextlost',failed,{once:true})
  syncOrbit()
  return {adjust,focus,syncOrbit,update(next){data=next;applyScenario(root,next,selected,true);draw()},
    dispose(){
      disposed=true
      stopOrbit()
      visibility.disconnect()
      motion.removeEventListener('change',syncOrbit)
      for(const event of activity)page.removeEventListener(event,syncOrbit,true)
      cancelAnimationFrame(frame);observer.disconnect()
      canvas.removeEventListener('webglcontextlost',failed)
      root.children.forEach(o=>{o.geometry.dispose();o.material.dispose()})
      env.dispose();key.shadow.dispose();renderer.dispose()
    }}
}
