// OC Beachinfo's "address" is a monitoring station code, not a street address.
// Only these five station/site pairs have a matching site name. An access point
// for a different reef (e.g. Emerald City) is not a station at that reef.
const exact={
  crescent:['OLB05','Laguna Beach - Crescent Bay'],
  divers:['HEISLRz','Laguna Beach - Divers Cove'],
  crystal:['ONB39','Newport Coast - Crystal Cove Beach'],
  salt:['S2','Dana Point - Salt Creek County Beach'],
  sanc:['PIERz','San Clemente - San Clemente Pier']
}

// Neighbor codes in approximate proximity order. Do not infer coverage between
// stations, across a headland, or from the name of a whole city or state park.
const nearby={
  shaws:['HEISLRz','OLB05'],
  woods:['PEARLz','BLUBRDz','DUMONDz'],
  'catalog-104':['OLB05','EMRLDz','HEISLRz'],
  divers:['OLB05','MAINBCz'],
  crescent:['EMRLDz','HEISLRz'],
  crystal:['39S','MDCD','PPCD','ELMORO'],
  salt:['SCM1z','S1'],
  thalia:['CLEOz','VICTRAz','BLUBRDz','MAINBCz'],
  doheny:['DSB5z','S-2','SJC1z','S-0','S-1','S-3','DSB4z','S-5','DSB1z'],
  sanc:['S-19','LINDALz','TRFCYNz'],
  hbpier:['15N','21N','12N'],
  hbstate:['6N','3N','9N','Station 0'],
  newportpier:['15S','9S']
}
const categories=new Map([
  ['closure','closure'],['warning','warning'],['advisory','advisory'],['rain advisory','rain'],
  ['good','clear'],['open','clear'],['meets standards','clear']
])
const severity=['clear','unknown','rain','advisory','warning','closure']
function statusOf(row){
  const statuses=row.categories.map(c=>categories.get(c.name.trim().toLowerCase())||'unknown')
  if(!statuses.length)return 'unknown'
  return severity.findLast(status=>statuses.includes(status))
}
function siteStatus(id,stations){
  const [code,title]=exact[id]||[]
  const direct=stations.get(code)
  const paired=direct?.name===title && !!direct
  if(paired&&['closure','warning','advisory'].includes(direct.status))return {...direct,match:'exact'}
  const neighbors=nearby[id].map(k=>stations.get(k)).filter(Boolean)
  if(direct&&!paired)neighbors.unshift(direct)
  const hazard=['closure','warning','advisory'].map(status=>neighbors.find(s=>s.status===status)).find(Boolean)
  if(hazard)return {status:'uncertain',notice:hazard.status,name:hazard.name,match:'nearby'}
  if(paired&&direct.status==='rain')return {...direct,match:'exact'}
  const rain=neighbors.find(s=>s.status==='rain')
  if(rain)return {...rain,match:'nearby'}
  if(paired)return {...direct,match:'exact'}
  return {status:'unknown',name:'',match:'none'}
}
export function waterForOC(places=[],checkedAt=null){
  const stations=new Map()
  for(const row of places){
    const code=row.address?.trim(),name=row.title?.replace(/\s+/g,' ').trim()
    if(!code||!name)continue
    const status=statusOf(row), prior=stations.get(code)
    if(!prior||severity.indexOf(prior.status)<severity.indexOf(status))stations.set(code,{status,name})
  }
  const spots=Object.fromEntries(Object.keys(nearby).map(id=>[id,siteStatus(id,stations)]))
  return {ok:!!checkedAt&&Object.values(spots).some(x=>x.status!=='unknown'),checkedAt,spots}
}
