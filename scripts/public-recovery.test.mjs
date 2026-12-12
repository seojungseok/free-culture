import test from 'node:test';
import assert from 'node:assert/strict';
import {DATA_SOURCES} from '../lib/data-freshness.mjs';
import {dailyApiBudget} from './daily-api-budget.mjs';
import {planRecovery,lagging} from './public-recovery.mjs';
import {publicRead} from './lib/publicRead.mjs';

test('지연 자료만 선별하고 주차 권한 및 월요일 공동 예산을 침범하지 않는다',()=>{
 const sources=DATA_SOURCES.map(s=>({...s,status:'stale'}));
 for(let d=7;d<=13;d++){
  const now=new Date(Date.UTC(2026,11,d)),plan=planRecovery(sources,now);
  assert(plan.every(p=>p.id!=='parking'));
  assert(dailyApiBudget(now).total+plan.reduce((n,p)=>n+p.cost,0)<=1000);
  assert.equal(plan.length,d===7?10:17);
 }
 assert.deepEqual(planRecovery([{id:'events',status:'fresh'},{id:'places',status:'partial'}]),[]);
 assert.deepEqual(planRecovery([{id:'youth-experiences',status:'missing'}])[0].args,['youth']);
});
test('2시간 배포 유예 후 확인일을 비교한다',()=>{
 const expected=[{id:'events',checkedAt:'2026-12-10T00:00Z'}],live={sources:[{id:'events',checkedAt:'2026-12-09T00:00Z'}]};
 assert.deepEqual(lagging(expected,live,new Date('2026-12-10T01:55Z')),[]);
 assert.deepEqual(lagging(expected,live,new Date('2026-12-10T02:05Z')),['events']);
 assert.deepEqual(lagging(expected,{sources:expected},new Date('2026-12-11T00:00Z')),[]);
});
test('연결 실패와 503 재시도도 횟수에 포함한다',async()=>{
 let n=0;const delays=[];
 const result=await publicRead('test',{charge(){n++},pause:ms=>delays.push(ms),fetchImpl:async()=>{
  if(n===1)throw Error('offline');
  return new Response('',{status:n===2?503:200});
 }});
 assert.equal(result.status,200);assert.equal(n,3);assert.deepEqual(delays,[1000,2000]);
});
test('인증·한도 응답과 긴 대기 지시는 재시도하지 않는다',async()=>{
 for(const status of [400,401,403,429,503]){
  let n=0;
  await publicRead('test',{fetchImpl:async()=>{n++;return new Response('',{status,headers:{'retry-after':'120'}})}});
  assert.equal(n,1);
 }
});
