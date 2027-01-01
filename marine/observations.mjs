// These coarse county reference points satisfy non-null database columns only.
// Do not plot, geocode, or match them against any specific dive site.
const areas = new Map([
  ['area-oc', {lat:33.6,lon:-117.9}],
  ['area-la', {lat:33.9,lon:-118.4}],
  ['area-sd', {lat:32.9,lon:-117.2}]
]);
export const regionPin = id => areas.get(id);

const options = {
  zone:['reef','kelp','sand','wreck','open'],
  surge:['none','light','moderate','strong'],
  clarity:['clear','particles','cloudy','green','sand','algae'],
  access:['easy','breaking','slippery','blocked'],
  entry:['shore','boat','kayak','pier']
};
// Only an explicit declaration qualifies a visibility reading as horizontal.
// Preserve legacy submissions without assigning an unobserved measurement method.
export function observationDetails(raw, visibility) {
  if(raw == null || raw === '')return '{}';
  if(typeof raw !== 'string'||raw.length>400)return null;
  let data;
  try{data=JSON.parse(raw)}catch{return null}
  if(!data||Array.isArray(data)||typeof data!=='object')return null;
  const result={};
  for(const [key,value] of Object.entries(data)){
    if(key==='depth'){
      if(!Number.isFinite(value)||value<0||value>150)return null;
    }else if(key==='horizontal'){
      if(value!==true||!Number.isFinite(visibility))return null;
    }else if(!Object.hasOwn(options,key)||!options[key].includes(value))return null;
    result[key]=value;
  }
  return JSON.stringify(result);
}
