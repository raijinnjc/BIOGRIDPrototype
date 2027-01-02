import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {distance} from '../web/explore.mjs'
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8')
const {network}=JSON.parse(read('../web/riau.json'))
const rows=read('fixtures/iec/03_Matriks_Jarak_Riau.csv').trim().split(/\r?\n/).slice(1)
test('L3–L4 straight lines, vehicle estimates, missing roads and thresholds',()=>{
  const tested=new Set()
  let nearby=0, roadPass=0
  for(const line of rows){
    const [a,b,straight,road,label]=line.split(',')
    const [src,dst]=[a,b].map(name=>network.sites.find(s=>s.name===name))
    const key=src.id+'-'+dst.id
    tested.add(key)
    const km=distance(src.coordinates,dst.coordinates)
    assert.equal(Number(km.toFixed(4)),Number(straight),key)
    assert.equal(network.roads[key]?.outKm,road?Number(road):undefined)
    if(km<=25)nearby++
    if(network.roads[key]?.outKm<=25)roadPass++
    assert.equal(km>25?'Di luar radius':network.roads[key]?.outKm<=25?'Termasuk jalan pergi':'Hanya garis lurus',label)
  }
  assert.deepEqual(tested,new Set(Object.keys(network.cases)))
  assert.deepEqual([tested.size,nearby,roadPass,Object.keys(network.roads).length],[30,4,2,4])
})
