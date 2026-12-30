// GeoJSON order throughout the registry. Only the Leaflet boundary reverses it.
export function distance(a,b){
  if(!a||!b)return null
  const rad=Math.PI/180
  const h=Math.sin((a[1]-b[1])*rad/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin((a[0]-b[0])*rad/2)**2
  return 12742.0176*Math.asin(Math.min(1,Math.sqrt(h)))
}
export function candidates(sites,origin,{mode,query='',region='',radius='',identity='',sort='near',profile='',referenceOnly=false}){
  const match=query.toLowerCase().trim()
  return sites.filter(s=>s.id!==origin?.id&&(referenceOnly?s.reference:s.roles.includes(mode))&&
    (!identity||s.identity===identity)&&(!region||s.area===region)&&
    (!profile||(profile==='both'?s.roles.length===2:s.roles.length===1))&&
    [s.name,s.company,s.uml||'',s.area].join(' ').toLowerCase().includes(match))
    .map(s=>({...s,km:distance(origin?.coordinates,s.coordinates)}))
    .filter(s=>radius===''||s.km===null||s.km<=Number(radius))
    .sort((a,b)=>(sort==='near'?(a.km??Infinity)-(b.km??Infinity):0)||a.name.localeCompare(b.name,'id'))
}
export function pair(origin,candidate,mode){
  const [supplier,receiver]=mode==='mill'?[candidate,origin]:[origin,candidate]
  return {supplier:supplier.id,receiver:receiver.id}
}
