// Fixed public sites only. No visitor, account or report data is read.
import {writeFile} from 'node:fs/promises'
import {pilot,version} from '../marine/history.mjs'
import {forecastRows} from '../marine/optics.mjs'
import {planning} from '../public/weather4.mjs'
import samples from '../public/sampling.json' with {type:'json'}

const sites={}
for(const id of pilot){
 const plan=await planning(samples[id])
 const rows=await forecastRows(id,plan)
 console.log(id,rows.length,'hourly forecasts')
 if(rows.length)sites[id]=rows
}
if(!Object.keys(sites).length)throw Error('No fresh outlooks available')
const generated=Date.now()
const source='KelpDive · Generated using E.U. Copernicus Marine Service Information and Open-Meteo (https://open-meteo.com/). Method and credits: https://github.com/Drjackxiaoyuchen/KelpDive/blob/main/SOURCES.md'
await writeFile(process.argv[2],JSON.stringify({version,generated,source,sites})+'\n')
