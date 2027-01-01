import {waterForOC} from './ocWater.mjs'
// Public reports only. Never forward the visitor’s headers, cookies or location.
const SOURCES=[
  ['viz','Beach Cities Scuba','OC','Shaw’s Cove','https://beachcitiesscuba.com/pages/current-conditions',viz,900,null],
  ['catch','Dana Wharf','OC','Dana Point','https://danawharf.com/fish-counts/',dana,1800,null],
  ['catch','Davey’s Locker','OC','Newport Beach','https://daveyslocker.com/fish-count/',dave,1800,null],
  ['catch','Marina del Rey Sportfishing','LA','Marina del Rey','https://mdrsf.com/fish-report_2',marina,1800,null],
  ['catch','Fisherman’s Landing','SD','San Diego','https://www.fishermanslanding.com/fishcounts.php',sd,1800,null],
  ['alert','NWS','CA','南加州海岸','https://api.weather.gov/alerts/active?zone=CAZ552,CAZ043,CAZ362,CAZ366',alerts,180,'https://www.weather.gov/alerts/'],
  ['alert','OC Beachinfo','OC','Orange County','https://ocbeachinfo.com/',oc,180,null],
  ['story','South Coast Divers','OC','Laguna Beach','https://southcoastdivers.com/blog/',scd,1800,null],
  ['story','SURFER','CA','南加州','https://www.surfer.com/feed',rss,3600,'https://www.surfer.com/'],
  ['story','DAN','CA','潜水安全','https://dan.org/feed/',rss,3600,'https://dan.org/about-dan/news-media/'],
  ['story','California Diver','CA','潜水阅读','https://californiadiver.com/feed/',rss,3600,'https://californiadiver.com/']
]


const zones={'CAZ552':['OC','Orange County Coastal'],'CAZ043':['SD','San Diego Coast'],
        'CAZ362':['LA','Malibu Coast'],'CAZ366':['LA','Los Angeles County Beaches']}
const translations={'High Surf Advisory':'大浪提示','High Surf Warning':'大浪警报','Coastal Flood Advisory':'沿岸淹水提示',
     'Coastal Flood Warning':'沿岸淹水警报','Flood Watch':'洪水监视','Flood Warning':'洪水警报',
     'Rip Current Statement':'离岸流通报','Wind Advisory':'强风提示','Beach Hazards Statement':'海滩风险通报',
     'Tsunami Warning':'海啸警报','Tsunami Advisory':'海啸提示'}


const DAY=86400000
const ptFormat=new Intl.DateTimeFormat('en-US',{
  timeZone:'America/Los_Angeles',hourCycle:'h23',year:'numeric',month:'2-digit',
  day:'2-digit',hour:'2-digit',minute:'2-digit'
})
function pt(ms) {
  const {year,month,day,hour,minute}=Object.fromEntries(ptFormat.formatToParts(ms).map(p=>[p.type,p.value]))
  return year+'-'+month+'-'+day+'T'+hour+':'+minute
}
function ptLabel(ms) { return pt(ms).slice(5).replace('-','/').replace('T',' ')+' PT' }
const iso=ms=>new Date(ms).toISOString().replace(/\.\d{3}Z$/,'Z')
const pad=n=>String(n).padStart(2,'0')
function check(value) { if(!value) throw Error('Invalid feed'); return value }
function ymd(y,m,d) {
  const date=y+'-'+pad(m)+'-'+pad(d)
  check(/^\d{4}-\d\d-\d\d$/.test(date) && iso(Date.parse(date)).startsWith(date))
  return date
}
function month(name) {
  return 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(name.toLowerCase().slice(0,3))+1
}
function dateUS(value) {
  const [m,d,y]=value.split('/')
  return ymd(y.length===2 ? (+y<69?2000:1900)+Number(y) : y,m,d)
}
const chars={amp:'&',lt:'<',gt:'>',nbsp:' ',apos:"'",quot:'"',deg:'°',ndash:'–',mdash:'—',rsquo:'’',
  lsquo:'‘',rdquo:'”',ldquo:'“',hellip:'…',plusmn:'±',bull:'•',middot:'·',eacute:'é',ntilde:'ñ'}
function decode(value) {
  return value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi,(s,k)=>{
    if(k[0]!=='#') return Object.hasOwn(chars,k)?chars[k]:s
    const code=k[1].toLowerCase()==='x'?parseInt(k.slice(2),16):Number(k.slice(1))
    return code>0 && code<=0x10ffff ? String.fromCodePoint(code) : '�'
  })
}
function clean(s) { return decode(s.replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim() }
function* rows(doc) {
  for(const r of doc.matchAll(/<tr\b[^>]*>(.*?)<\/tr>/gis))
    yield Array.from(r[1].matchAll(/<t[dh]\b[^>]*>(.*?)<\/t[dh]>/gis),v=>clean(v[1]))
}

function viz(doc,now) {
  const fields=new Map()
  for(const r of rows(doc)) if(r.length===2) fields.set(r[0].toLowerCase(),r[1])
  check(/shaw.s cove/i.test(fields.get('location:')))
  const [,mo,d,y]=check(Array.from((fields.get('date:')||'').matchAll(/\b([a-z]{3,9})\.?\s+(\d{1,2}),?\s+(20\d\d)\b/gi)).at(-1))
  const get=prefix=>check([...fields].find(([k])=>k.startsWith(prefix)))[1]
  const tm=get('last report time:'), meas=get('visibility:')
  const [,h,min='00',ampm]=check(tm.match(/^(\d{1,2})(?::(\d\d))?\s*([ap])\.?m\.?/i))
  const vis=check(meas.match(/^\d{1,3}(?:\.\d+)?\s*(?:[-–—/]|to)?\s*\d{0,3}\s*(?:ft|feet|')\s*\+?/i))[0].trim()
  check(+h>=1 && +h<=12 && +min<=59)
  const date=ymd(y,month(mo),d), local=date+'T'+pad(h%12+(/p/i.test(ampm)?12:0))+':'+min
  // Check the actual Pacific clock, including the DST transition days.
  const t=check(['-07:00','-08:00'].map(offset=>Date.parse(local+offset)).find(ms=>pt(ms)===local))
  if(t>now || now-t>3*DAY) return []
  const surge=tm.match(/\b(HEAVY|LIGHT|MODERATE|STRONG|MILD|NONE|SEVERE)$/i)
  const temp=meas.match(/Water\s*(\d{2})\s*°?\s*F/i)
  const notes=['水下能见度 '+vis]
  if(surge) notes.push('涌动 '+surge[0])
  if(temp) notes.push('水温 '+temp[1]+' °F')
  return [{site:'shaws',title:'Shaw’s Cove · 潜店观测',time:iso(t),date,vis,
    summary:notes.join(' · ')+'。仅代表报告时刻，请核对最新现场情况。'}]
}

function dana(doc) {
  const [,mo,d,y,b,f]=check(doc.match(/Dana Wharf fishing report,\s*([a-z]+) (\d{1,2})(?:st|nd|rd|th)?, (\d{4})\s*<\/h3>\s*<p>(.*?)<\/p>\s*<p>(.*?)<\/p>/is))
  const boats=clean(b), fish=clean(f)
  check(/\d+ Angler/i.test(boats) && /\d+ [a-z]/i.test(fish))
  return [{title:'Dana Point · 船队渔获',date:ymd(y,month(mo),d),summary:boats+' · '+fish.slice(0,310)}]
}
function dave(doc) {
  const out=[]
  for(const r of rows(doc)) {
    if(r.length!==5 || !/^\d{1,2}\/\d{1,2}\/(?:\d\d|\d{4})$/.test(r[0])) continue
    const [d,boat,n,trip,fish]=r
    if(/^\d+$/.test(n) && /\d+ [a-z]/i.test(fish))
      out.push({title:boat.slice(0,42)+' · '+trip.slice(0,32),date:dateUS(d),summary:n+' 位钓客 · '+fish.slice(0,260)})
    if(out.length===2) break
  }
  check(out.length)
  return out
}
function marina(doc) {
  const [,date,n,list]=check(doc.match(/LATEST REPORTED DATE.{0,65}dateTime="(\d{4}-\d\d-\d\d)".*?class="fleet-total-anglers".*?class="sr-only">([\d,]+)<\/span>.*?class="fleet-catch-totals">(.*?)<\/dl>/s))
  const fish=[]
  for(const m of list.matchAll(/<dt>([^<>]+)<\/dt>\s*<dd>.*?class="sr-only">([\d,]+)<\/span>/gs)) {
    fish.push(m[2]+' '+clean(m[1]))
    if(fish.length===12) break
  }
  check(fish.length)
  return [{title:'Marina del Rey · 船队渔获',date:ymd(...date.split('-')),summary:n+' 位钓客 · '+fish.join(', ')}]
}
function sd(doc) {
  const [,day,block]=check(clean(doc).match(/\b(\d{1,2}\/\d{1,2}\/(?:20)?\d\d)\b\s+(.*?)(?=\b\d{1,2}\/\d{1,2}\/(?:20)?\d\d\b|$)/))
  const fish=[]
  for(const [,rel,n,sp] of block.slice(0,480).matchAll(/\b(?:(released)\s+)?(\d{1,4})\s+((?:legal |short )?Lobsters?|Calico Bass|Sand ?Bass|Yellowfin(?: Tuna)?|Yellowtail|Bluefin(?: Tuna)?|Skipjack|Dorado|Sculpin|Sheephead|White ?fish|Rockfish)\b/gi)) {
    fish.push(n+' '+sp+(rel||/^short/i.test(sp)?'（放回）':''))
    if(fish.length===6) break
  }
  check(fish.length)
  return [{title:'San Diego · 码头日报摘录',date:dateUS(day),summary:fish.join('、')+'。日期为报告日，航次可能始于前一晚。'}]
}
const stamp=value=>typeof value==='string' && /(?:Z|[+-]\d\d:\d\d)$/.test(value) ? Date.parse(value):NaN
function alerts(doc,now) {
  const out=new Map(), {features}=JSON.parse(doc)
  check(Array.isArray(features))
  for(const record of features) {
    const p=record?.properties, evt=p?.event
    if(p?.status!=='Actual' || !['Alert','Update'].includes(p.messageType) || /cancel/i.test(p.headline) || typeof evt!=='string' || !evt) continue
    const sent=stamp(p.sent),start=stamp(p.effective),expiry=stamp(p.expires)
    const end=p.ends?stamp(p.ends):expiry,onset=p.onset?stamp(p.onset):start
    if(!(Math.max(sent,start)<=now && now<Math.min(end,expiry) && Number.isFinite(onset))) continue
    const ugc=p.geocode?.UGC
    if(!Array.isArray(ugc)) continue
    for(const zone of ugc) {
      if(typeof zone!=='string' || !Object.hasOwn(zones,zone) || (zone==='CAZ362' && ugc.includes('CAZ366'))) continue
      let [area,place]=zones[zone]
      if(zone==='CAZ366' && ugc.includes('CAZ362')) place+=' · Malibu'
      const river=/^For the ([A-Za-z .-]{1,60}River)\b/m.exec(p.description||'')
      if(river) place=river[1]+' · '+place
      const key=JSON.stringify([area,evt,zone,onset,place])
      if(out.get(key)?.time>=iso(sent)) continue
      const text=(onset>now?'预计起始 ':'起始 ')+ptLabel(onset)+(p.ends?' · 预计至 '+ptLabel(end):'')
      out.set(key,{title:(Object.hasOwn(translations,evt)?translations[evt]+' · ':'')+evt,area,place,
        url:'https://forecast.weather.gov/MapClick.php?zoneid='+zone,time:iso(sent),
        summary:text+'。以 NWS 最新分区公告为准。',expires:iso(Math.min(end,expiry)),ends:iso(end),onset:iso(onset)})
    }
  }
  return [...out.values()]
}

// Extract only the first complete JSON object; never execute the page’s JavaScript.
function mapData(doc) {
  const start=check(/\.maps\(\s*(?=\{)/.exec(doc))
  const i=start.index+start[0].length
  let depth=0,quoted=false
  for(let j=i;j<doc.length;j++) {
    const c=doc[j]
    if(quoted && c==='\\') { j++; continue }
    if(c==='"') quoted=!quoted
    if(quoted) continue
    if(c==='{') depth++
    if(c==='}' && --depth===0) return JSON.parse(doc.slice(i,j+1))
  }
  throw Error('Missing map')
}
function oc(doc,now) {
  const groups=new Map()
  const labels={'Rain Advisory':'雨后水质提示',Advisory:'水质提示',Warning:'水质警告',Closure:'水域关闭'}
  const {places}=mapData(doc)
  check(Array.isArray(places))
  for(const row of places) {
    for(const cat of row.categories) {
      const name=(cat.name||'').trim()
      if(!Object.hasOwn(labels,name)) continue
      if(!groups.has(name)) groups.set(name,new Set())
      groups.get(name).add(clean(row.title))
    }
  }
  const rank=name=>/Crescent Bay|Divers Cove|Salt Creek County|Crystal Cove Beach/.test(name)?0:1
  const rows=Array.from(groups,([category,titles])=>{
    const names=Array.from(titles).sort((a,b)=>rank(a)-rank(b)||(a<b?-1:a>b?1:0)).slice(0,4).map(s=>s.split(' - ').at(-1))
    return {title:'橙县 · '+labels[category],summary:'县地图标记 '+titles.size+' 处，含 '+names.join('、')+'。未注明发布时间，请打开县地图查最新边界。',
      checkedAt:iso(now),expires:iso(now+300000)}
  })
  return {rows,water:waterForOC(places,iso(now))}
}
function scd(doc) {
  const [,url,y,m,d]=check(doc.match(/href="(https:\/\/southcoastdivers\.com\/php\/display_blog_list\.php\?func=view&file=(\d{4})(\d\d)(\d\d)\d{6}-[\w-]+\.txt)"/))
  return [{title:'Laguna Beach · 潜友日报',date:ymd(y,m,d),
    summary:'South Coast Divers 本地潜水社群的当日记录，含海况评论和潜友动态。请区分个人观察与官方预警。',url}]
}
const regionPattern={OC:/San Clemente|Laguna Beach|Huntington Beach|Orange County|Dana Point|Newport Beach|Trestles/i,
  SD:/La Jolla|San Diego|Oceanside|Encinitas/i,LA:/Los Angeles|Malibu|Venice Beach|Santa Monica|Redondo Beach/i}
function xmlField(item,tag) {
  const raw=item.match(new RegExp('<'+tag+'\\b[^>]*>(.*?)</'+tag+'>','is'))?.[1].trim()||''
  return raw.startsWith('<![CDATA[')&&raw.endsWith(']]>') ? raw.slice(9,-3).trim():decode(raw)
}
function rss(doc,now,sourceURL) {
  check(/<rss\b/i.test(doc) && /<\/channel>/i.test(doc))
  const out=[],domain=new URL(sourceURL).hostname.replace(/^www\./,'')
  for(const [,entry] of doc.matchAll(/<item\b[^>]*>(.*?)<\/item>/gis)) {
    const title=decode(xmlField(entry,'title')).trim()
    const pubDate=xmlField(entry,'pubDate'), pub=Date.parse(pubDate)
    if(!title || !/(?:[+-]\d{4}|GMT|UT[C]?|[ECMP][DS]T)$/i.test(pubDate) || !(pub<=now && now-pub<=120*DAY)) continue
    const raw=xmlField(entry,'link').split('?')[0]
    let u
    try { u=new URL(raw) } catch { continue }
    if(u.protocol!=='https:' || u.username || u.password || u.port || u.hostname.replace(/^www\./,'')!==domain) continue
    let area='CA',place='潜水阅读',summary
    if(domain==='surfer.com') {
      const region=Object.keys(regionPattern).find(k=>regionPattern[k].test(title))
      if(!region) continue
      area=region
      place=title.match(regionPattern[area])[0]
      summary='南加州冲浪与海岸新闻，媒体报道不替代预警。'
    } else if(domain==='dan.org') {
      if(!/safety|safer|training|diving health|injur|medical/i.test(title)) continue
      summary='DAN 发布的潜水安全与训练资讯。'
    } else {
      summary='California Diver 杂志选读，文章地点可能在加州以外。'
    }
    out.push({title:title.slice(0,160),summary,url:u.href,time:iso(pub),area,place})
    if(out.length===2) break
  }
  return out
}

// Cache only plain parsed results per Worker isolate. Request streams and
// in-flight fetch promises cannot safely be shared between Worker requests.
const cache=new Map()
const LIMIT=2500000
async function readText(url,signal) {
  let target=new URL(url)
  const domain=target.hostname.replace(/^www\./,'')
  for(let hop=0;hop<=3;hop++) {
    const res=await fetch(target.href,{
      signal, redirect:'manual', headers:{'User-Agent':'KelpDive/4.0 (California dive guide)'}
    })
    if(!res.ok) {
      await res.body?.cancel()
      const location=res.headers.get('Location')
      check([301,302,303,307,308].includes(res.status) && location)
      target=new URL(location,target)
      check(target.protocol==='https:' && !target.username && !target.password && !target.port &&
        target.hostname.replace(/^www\./,'')===domain)
      continue
    }
    const reader=res.body.getReader(), decoder=new TextDecoder()
    let n=0,doc=''
    for(;;) {
      const {done,value}=await reader.read()
      if(done) return doc+decoder.decode()
      n+=value.byteLength
      if(n>LIMIT) {
        await reader.cancel()
        throw Error('Large feed')
      }
      doc+=decoder.decode(value,{stream:true})
    }
  }
  throw Error('Redirect limit')
}
async function load([,,,,url,parse,ttl]) {
  const cached=cache.get(url)
  if(cached && Date.now()<cached.until) return cached
  const controller=new AbortController()
  let timer,item
  try {
    const timeout=new Promise((_,reject)=>{
      timer=setTimeout(()=>{controller.abort(); reject(Error('Timeout'))},5400)
    })
    const doc=await Promise.race([readText(url,controller.signal),timeout])
    const now=Date.now()
    const parsed=parse(doc,now,url)
    item={...(parse===oc?parsed:{rows:parsed}),read:now,until:now+ttl*1000}
  } catch {
    item={error:controller.signal.aborted?'读取超时':'来源暂不可用或版式变化',until:Date.now()+60000}
  } finally {
    clearTimeout(timer)
  }
  // A slower parallel request should not invalidate a successful read.
  const latest=cache.get(url)
  if(item.error && latest?.read && Date.now()<latest.until) return latest
  cache.set(url,item)
  return item
}
function eligible(row,now,day) {
  if(row.expires && !(stamp(row.expires)>now)) return false
  if(row.time && !(stamp(row.time)<=now)) return false
  if(row.kind==='viz' && (!row.time || now-stamp(row.time)>3*DAY)) return false
  if(row.kind==='story' && row.time && now-stamp(row.time)>120*DAY) return false
  if(row.date) {
    const age=(day-Date.parse(row.date))/DAY
    if(!(age>=0 && age<=(row.kind==='catch'?14:30))) return false
  }
  return true
}
export async function ocWater(){
  const result=await load(SOURCES.find(source=>source[5]===oc))
  return result.water||waterForOC()
}
export async function feeds() {
  const results=await Promise.all(SOURCES.map(load))
  const now=Date.now(),day=Date.parse(pt(now).slice(0,10)),items=[]
  const sources=SOURCES.map(([kind,name,area,place,endpoint,,,reader],index)=>{
    const url=reader||endpoint
    const src={name,kind,area,url,ok:false,count:0}
    const result=results[index]
    if(result.error) return {...src,error:result.error}
    for(const row of result.rows) {
      const item={kind,source:name,area,place,url,time:null,...row}
      if(eligible(item,now,day)) {
        items.push(item)
        src.count++
      }
    }
    return {...src,ok:true,checkedAt:iso(result.read)}
  })
  const key=r=>r.time||r.date||r.checkedAt||''
  items.sort((a,b)=>key(b)>key(a)?1:key(b)<key(a)?-1:0)
  return {time:iso(now),items,sources}
}
