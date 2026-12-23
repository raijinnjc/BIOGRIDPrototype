import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {candidates, distance, pair} from '../web/explore.mjs'

const {sites, sources} = JSON.parse(readFileSync(new URL('../web/facilities.json', import.meta.url)))
const at = id => sites.find(site => site.id === id)

test('directory links every facility to evidence and keeps coordinates separate from commercial readiness', () => {
  assert.equal(new Set(sites.map(site => site.id)).size, sites.length)
  for (const site of sites) {
    assert.ok(site.sources.length && site.sources.every(id => sources[id]))
    assert.equal(site.availability, null)
    if (!site.coordinates) continue
    const [lon, lat] = site.coordinates
    assert.ok(lon >= 105 && lon < 107 && lat < -1 && lat > -4)
  }
})

test('WGS84 uses longitude first, symmetric distance and explicit unknown', () => {
  const mill = at('BG05').coordinates
  const complex = at('BG01').coordinates
  assert.ok(Math.abs(distance(mill, complex) - 60.55) < 0.03)
  assert.equal(distance(mill, complex), distance(complex, mill))
  assert.equal(distance(null, complex), null)
})

test('modes, search, administrative region and radius preserve unknown distances', () => {
  const complex = at('BG01')
  const suppliers = candidates(sites, complex, {mode:'mill', query:'Palmindo'})
  assert.deepEqual(suppliers.map(site => site.id), ['BG03'])
  assert.equal(candidates(sites, complex, {mode:'mill'}).some(site => site.id === complex.id), false)
  assert.deepEqual(pair(complex, suppliers[0], 'mill'), {supplier:'BG03', receiver:'BG01'})
  const receivers = candidates(sites, at('BG05'), {mode:'plant', region:'Bangka', radius:'30'})
  assert.deepEqual(receivers.map(site => [site.id, site.km]), [['BG09', null]])
  assert.deepEqual(pair(at('BG05'), receivers[0], 'plant'), {supplier:'BG05', receiver:'BG09'})
  assert.deepEqual(candidates(sites, complex, {mode:'mill', query:'tidak ditemukan'}), [])
})

test('all mapped sites share the Bangka land polygon with Tengkalat', () => {
  const land = JSON.parse(readFileSync(new URL('../web/bangka.geojson', import.meta.url)))
  function contains(ring, [x,y]) {
    let inside = false
    for(let i=1; i<ring.length; i++){
      const [ax,ay]=ring[i-1], [bx,by]=ring[i]
      if ((ay>y)!==(by>y) && x < ax+(bx-ax)*(y-ay)/(by-ay)) inside=!inside
    }
    return inside
  }
  const bangka=land.coordinates.find(([ring])=>contains(ring,at('BG01').coordinates))
  assert.ok(bangka)
  for(const s of sites) if(s.coordinates) assert.ok(contains(bangka[0],s.coordinates),s.name)
})
