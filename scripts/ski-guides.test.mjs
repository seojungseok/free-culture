import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createReader,compactForecast} from '../lib/ski-forecast.mjs';

const read=k=>JSON.parse(readFileSync('data/'+k+'.json','utf8'));
test('all 31 guides have distinct images, valid sources and destinations',()=>{
 const guides=read('ski-guides'),points=read('ski-points');
 assert.equal(guides.length,31);
 assert.equal(guides.filter(g=>g.category==='눈썰매장').length,10);
 assert.deepEqual(points.map(p=>p.id).sort(),read('ski-stays').map(p=>p.id).sort());
 for(const k of ['slug','title','intro','image'])assert.equal(new Set(guides.map(a=>a[k])).size,31,k);
 for(const a of guides){
  assert.equal(a.sections.length,3);
  assert.equal(a.facts.length,3);
  assert.equal(new Set(a.photos).size,3);
  assert.equal(a.photos[0],a.image);
  for(const n of a.photos)for(const suffix of ['', '-w640'])assert(existsSync('public/ski-photos/'+String(n).padStart(2,'0')+suffix+'.webp'));
  const pt=a.ids.flatMap(id=>points.filter(p=>p.id===id));
  assert(a.city||pt.length===a.ids.length);
  const links=a.category==='눈썰매장'?a.sources:pt.flatMap(p=>p.links);
  assert(links.length>0&&links.every(l=>new URL(l[1]).protocol==='https:'));
 }
});
const hour=3600000,now=Date.parse('2026-12-12T23:00:00Z');
const sample={meta:{updated_at:new Date(now).toISOString()},timeseries:[{time:new Date(now+hour).toISOString(),data:{instant:{details:{air_temperature:-7,wind_speed:4}},next_6_hours:{summary:{symbol_code:'snowshowers_day'},details:{precipitation_amount:0.5}}}}]};
test('KST rollover, precipitation period, missing data and expiry',()=>{
 const row=compactForecast(sample,now).rows[0];
 assert.deepEqual([row.day,row.h,row.sky,row.temp,row.mm,row.period],['2026-12-13',9,'눈',-7,0.5,6]);
 assert.throws(()=>compactForecast({},now));
 assert.throws(()=>compactForecast({...sample,meta:{updated_at:new Date(now-12*hour).toISOString()}},now));
});
test('concurrent clients share cache, temporary upstream errors cannot revive expired forecasts',async()=>{
 let calls=0,time=now;
 const get=createReader(async()=>++calls===1?Response.json({properties:sample}):new Response(null,{status:429}),()=>time);
 const p={id:'test',lat:37,lon:128};
 const [one,two]=await Promise.all([get(p),get(p)]);
 assert(one&&one===two);await get(p);assert.equal(calls,1);
 time+=13*hour;assert.equal(await get(p),null);assert.equal(await get(p),null);assert.equal(calls,2);
});

test('ski safety, snow conditions and day plans match the guide topics',()=>{
 const guides=read('ski-guides'),stories=Object.values(read('ski-stories'));
 for(const texts of [guides.map(a=>a.intro),stories.map(a=>a.why),stories.map(a=>a.next)]){
  assert.ok(texts.every(t=>t?.trim()));
  assert.equal(new Set(texts).size,texts.length);
 }
 const guide=slug=>JSON.stringify(guides.find(a=>a.slug===slug));
 for(const word of ['빙판','정설','파우더','강수량'])assert.ok(guide('ski-snow-wind').includes(word));
 for(const word of ['합류','둔덕','안전요원'])assert.ok(guide('first-lesson').includes(word));
 assert.doesNotMatch(JSON.stringify([...guides,...stories]),/3ha[.]in|세시간전|bookingTitle|숙소 기획전|도시 이름을 한 단계|실질 순위|강습 접수|휘센|와이낫/);
});
test('thunder takes precedence over snow and rain in the weather summary',()=>{
 for(const code of ['snowshowersandthunder_day','rainandthunder']){
  const data=structuredClone(sample);
  data.timeseries[0].data.next_6_hours.summary.symbol_code=code;
  assert.equal(compactForecast(data,now).rows[0].sky,'번개');
 }
});

test('current KST hour is selectable between old three-hour slots, including midnight',()=>{
 const t=Date.parse('2026-12-12T23:47:00+09:00');
 const timeseries=[-2,0,1,2].map(offset=>({...sample.timeseries[0],time:new Date(Math.floor(t/hour)*hour+offset*hour).toISOString()}));
 const rows=compactForecast({meta:{updated_at:new Date(t).toISOString()},timeseries},t).rows;
 assert.deepEqual(rows.map(r=>[r.day,r.h]),[['2026-12-12',23],['2026-12-13',0],['2026-12-13',1]]);
});
test('each resort has a course guide, directions, facilities and distinct slope rows',()=>{
 const profiles=read('ski-profiles'), guides=read('ski-guides').filter(a=>a.category==='스키장별 안내');
 assert.deepEqual(Object.keys(profiles).sort(),read('ski-stays').map(s=>s.id).sort());
 for(const [id,p] of Object.entries(profiles)){
  assert.equal(guides.filter(g=>g.ids[0]===id).length,1,id);
  assert.match(p.address,/\d+$/);
  assert.ok(p.facilities.length>=2&&p.arrival&&p.note);
  assert.equal(new URL(p.map).protocol,'https:');
  assert.equal(new Set(p.courses.map(row=>row[0])).size,p.courses.length);
  assert.ok(p.courses.length>=3);
  for(const [name,grade,length] of p.courses){
   assert.ok(name&&grade);
   assert.match(length,/^(미확인|(?:약 )?[0-9,.]+k?m)$/);
  }
 }
});
