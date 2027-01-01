import {ocWater} from './feeds4.mjs';
import {coastalOutlook} from '../public/weather4.mjs';
async function check(page){
  const url='https://www.parks.ca.gov/?page_id='+page;
  try{
    const response=await fetch(url,{signal:AbortSignal.timeout(4300)});
    if(!response.ok)return null;
    const text=(await response.text()).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ');
    const result=/The park is currently (Closed|Open)\b/i.exec(text);
    if(!result)return null;
    return {url,closed:result[1].toLowerCase()==='closed',checked:new Date().toISOString()};
  }catch{return null}
}
export async function notices(){
  const [o,leo,san,water]=await Promise.all([coastalOutlook(),check(616),check(647),ocWater()]);
  return {...o,water,parks:{'catalog-98':leo,sanonofre:san}};
}
