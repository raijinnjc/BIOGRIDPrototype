import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import vm from 'node:vm'
import {setTimeout as wait} from 'node:timers/promises'

// Run the vendored Motion build against two rapid navigation changes.
let reduced=false,tab={offsetLeft:0,offsetWidth:95}
const line={style:{}}
const global=vm.createContext({
  console,performance,queueMicrotask,HTMLElement:class{},requestAnimationFrame:callback=>setTimeout(()=>callback(performance.now()),10),
  cancelAnimationFrame:clearTimeout,setTimeout,clearTimeout,
  document:{querySelector:()=>tab},$:()=>line,matchMedia:()=>({matches:reduced})
})
global.window=global
vm.runInContext(readFileSync('web/vendor/motion.js','utf8'),global)
const app=readFileSync('web/app.js','utf8')
vm.runInContext(app.slice(app.indexOf('const reduceMotion='),app.indexOf('const motion=new WeakMap')),global)
const move=()=>vm.runInContext('positionMarker(true)',global)
move()
assert.equal(line.style.transform,'translateX(0px) scaleX(95)')
tab={offsetLeft:120,offsetWidth:76}
move()
await wait(65)
const during=line.style.transform
assert.notEqual(during,'translateX(0px) scaleX(95)')
assert.notEqual(during,'translateX(120px) scaleX(76)')
tab={offsetLeft:226,offsetWidth:61}
move()
await wait(750)
assert.equal(line.style.transform,'translateX(226px) scaleX(61)')
reduced=true
tab={offsetLeft:0,offsetWidth:95}
move()
assert.equal(line.style.transform,'translateX(0px) scaleX(95)')
console.log('Motion spring, interruption and reduced motion passed')
