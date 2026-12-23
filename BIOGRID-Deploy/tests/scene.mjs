import {ShaderLib} from '../web/vendor/three.mjs'
import {plant,applyScenario,centers} from '../web/model.mjs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const cases=JSON.parse(execFileSync('python3',['-B','-c',
  'from scenarios import *;print(json.dumps([simulate({**DEFAULT,**x}) for _,_,x in PRESETS],allow_nan=False))']))
const model=plant()
const original=new Map(model.children.map(m=>[m,m.geometry.attributes.color.array]))
for(const mesh of model.children){
  const shader={uniforms:{},fragmentShader:ShaderLib.standard.fragmentShader}
  mesh.material.onBeforeCompile(shader)
  assert.equal(shader.uniforms.stageGray,mesh.userData.gray)
  assert(shader.fragmentShader.indexOf('float stageLuma')>shader.fragmentShader.indexOf('#include <colorspace_fragment>'))
  assert(shader.fragmentShader.includes('mix(gl_FragColor.rgb, vec3(stageLuma), stageGray)'))
}
for(const r of cases){
  applyScenario(model,r)
  assert.equal(model.children.find(o=>o.userData.part==='feed').userData.flow,r.results.D.purchase_m3>0)
  for(const id of r.active)assert(model.children.some(o=>o.userData.stage===id&&o.material.emissive.getHex()===0x783509))
  for(const selected of Object.keys(centers)){
    applyScenario(model,r,selected)
    assert(model.children.some(o=>o.userData.stage===selected&&o.material.emissive.getHex()!==0))
    for(const mesh of model.children){
      const rgb=mesh.geometry.attributes.color.array
      const base=original.get(mesh)
      assert.equal(rgb,base)
      assert.equal(mesh.userData.gray.value,mesh.userData.stage===selected?0:1)
    }
    for(const mesh of model.children.filter(o=>o.userData.stage!==selected)){
      assert.equal(mesh.material.emissive.getHex(),0)
      assert.notEqual(mesh.material.color.getHex(),0xc4f275)
    }
    for(const [part,active] of [['feed',r.results.D.purchase_m3>0],['power',r.results.D.sale_kwh>0]]){
      assert.equal(model.children.find(o=>o.userData.part===part).userData.flow,active)
    }
  }
  applyScenario(model,r,'')
  for(const m of model.children)assert.equal(m.geometry.attributes.color.array,original.get(m))
  assert(model.children.every(o=>o.userData.gray.value===0))
  const feed=model.children.find(o=>o.userData.part==='feed')
  assert.equal(feed.material.color.getHex()===0xc4f275,r.results.D.purchase_m3>0)
}
console.log(model.children.length,'batches',model.children.reduce((n,m)=>n+m.geometry.attributes.position.count/3,0),'triangles')
