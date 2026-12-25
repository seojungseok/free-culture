import fs from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';

const key = process.env.DATA_GO_KR_KEY || process.env.TOUR_API_KEY;
if(!key) throw Error('Missing data credential');
const file = 'data/visit-index.json';
const spots = JSON.parse(fs.readFileSync('data/places.json')).spots;
const norm = value => value.replace(/\s+/g,'').normalize('NFC');
const kst = new Date(Date.now()+9*3600000);
const ymd = offset => new Date(+kst+offset*86400000).toISOString().slice(0,10).replaceAll('-','');
const dates = new Set(Array.from({length:10},(_,i)=>ymd(i)));
let halted = false;
async function load(path,params={}) {
  const query = new URLSearchParams({serviceKey:decodeURIComponent(key),MobileOS:'ETC',MobileApp:'Mwohaji',_type:'json',numOfRows:'10000',pageNo:'1',...params});
  const res=await fetch('https://apis.data.go.kr/B551011/'+path+'?'+query,{signal:AbortSignal.timeout(18000),redirect:'error'});
  if([401,403,429].includes(res.status)) halted=true;
  if(!res.ok) throw Error('Provider unavailable');
  const {response}=await res.json();
  if(response?.header?.resultCode!=='0000') throw Error('Provider rejected query');
  const rows=response.body.items?.item || [];
  if(!Array.isArray(rows)||rows.length!==Number(response.body.totalCount))throw Error('Incomplete list');
  return rows;
}
const regions=await load('KorService2/ldongCode2',{lDongListYn:'Y'}).catch(()=>{throw Error('District list unavailable')});
const queue=[];
for(const r of regions){
  const city = r.lDongSignguNm;
  const names=new Map();
  for(const s of spots){
    if(s.type!=='12'||!s.addr||!s.title)continue;
    const [area,...parts]=s.addr.split(/\s+/);
    if(area!==r.lDongRegnNm||!(area==='세종특별자치시'||parts.slice(0,2).join('').startsWith(norm(city))))continue;
    const name=norm(s.title);
    names.set(name,names.has(name)?null:s.id);
  }
  if(names.size)queue.push({names,areaCd:r.lDongRegnCd,signguCd:r.lDongRegnCd+r.lDongSignguCd});
}
const values={};
let failed=0,done=0;
async function worker(){
  while(queue.length&&!halted){
    const {names,areaCd,signguCd}=queue.shift();
    try{
      const rows=await load('TatsCnctrRateService/tatsCnctrRatedList',{areaCd,signguCd});
      for(const row of rows){
        const day=String(row.baseYmd), rate=Number(row.cnctrRate);
        if(String(row.signguCd)!==signguCd||!dates.has(day)||!String(row.cnctrRate??'').trim()||!Number.isFinite(rate)||rate<0||rate>100)continue;
        const id=names.get(norm(row.tAtsNm||''));
        if(!id)continue;
        const series=values[id]??={};
        series[day]=day in series && series[day]!==rate?null:rate;
      }
    } catch { failed++; }
    if(++done%40===0)console.log({done,failed,matched:Object.keys(values).length});
    await delay(320);
  }
}
await Promise.all([worker(),worker(),worker()]);
const count=Object.keys(values).length;
const before=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)).count:0;
console.log({done,failed,count});
if(halted||count<Math.max(50,before*.8)||failed>done*.25)throw Error('Visit data incomplete, retaining last snapshot');
fs.writeFileSync(file+'.tmp',JSON.stringify({asOf:ymd(0),count,values})+'\n');
fs.renameSync(file+'.tmp',file);
