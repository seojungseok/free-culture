import fs from 'node:fs';
import {setTimeout as delay} from 'node:timers/promises';

const key = process.env.DATA_GO_KR_KEY || process.env.TOUR_API_KEY;
if(!key) throw Error('Missing data credential');
const file = 'data/visit-index.json';
const spots = JSON.parse(fs.readFileSync('data/places.json')).spots;
import {districtNames, norm} from './lib/visitDistrict.mjs';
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
  if(['22','30','31','32'].includes(String(response?.header?.resultCode))) halted=true;
  if(response?.header?.resultCode!=='0000') throw Error('Provider rejected query');
  const rows=response.body.items?.item || [];
  if(!Array.isArray(rows)||rows.length!==Number(response.body.totalCount))throw Error('Incomplete list');
  return rows;
}
const regions=await load('KorService2/ldongCode2',{lDongListYn:'Y'}).catch(()=>{throw Error('District list unavailable')});
const queue=[];
const districtById=new Map();
const code = r => r.lDongRegnCd==='36110' ? '36110' : r.lDongRegnCd+r.lDongSignguCd;
// A city can contain districts also returned as individual rows. Use the most specific address.
const specificity=new Map();
for(const r of regions){
  const names=districtNames(r,spots);
  for(const id of names.values()){
    if(!id)continue;
    const rank=norm(r.lDongSignguNm).length;
    if(rank>(specificity.get(id)??0)){
      districtById.set(id,code(r));
      specificity.set(id,rank);
    }else if(rank===specificity.get(id)&&districtById.get(id)!==code(r))districtById.set(id,null);
  }
  if(names.size)queue.push({names,areaCd:code(r).slice(0,2),signguCd:code(r)});
}
if(queue.length>300)throw Error('Unexpected district count, retaining snapshot');
const values={};
let failed=0,done=0;
async function worker(){
  while(queue.length&&!halted){
    const {names,areaCd,signguCd}=queue.shift();
    try{
      const rows=await load('TatsCnctrRateService/tatsCnctrRatedList',{areaCd,signguCd});
      for(const row of rows){
        const day=String(row.baseYmd), rate=Number(row.cnctrRate);
        if(String(row.areaCd)!==String(areaCd)||String(row.signguCd)!==signguCd||!dates.has(day)||!String(row.cnctrRate??'').trim()||!Number.isFinite(rate)||rate<0||rate>100)continue;
        const id=names.get(norm(row.tAtsNm||''));
        if(!id||districtById.get(id)!==signguCd)continue;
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
