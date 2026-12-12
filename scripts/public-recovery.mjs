import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {DATA_SOURCES,readDataFreshness} from '../lib/data-freshness.mjs';
import {dailyApiBudget} from './daily-api-budget.mjs';
import {publicRead} from './lib/publicRead.mjs';

// Only ordinary public datasets. No article generation, affiliate calls or bulk enrichment.
const jobs = {
  events:['collect',{COLLECT_DAYS:90,COLLECT_MAX:100,COLLECT_CONCURRENCY:2}],
  festivals:['collectFestivals',{FEST_DAILY:10},10],
  'pet-travel':['collectPetTravel',{PET_DAILY:30}],
  places:['collectTour',{TOUR_LIST_BUDGET:120},120],
  restaurants:['collectRestaurants',{RESTO_MAX:8000,RESTO_DAILY:100},100],
  camping:['collectCamping',{CAMPING_LIST_BUDGET:8}],
  photos:['collectPhotoGallery'],
  'restaurant-intro':['collectRestaurantIntro',{RIN_DAILY:40},40],
  'place-intro':['collectIntro',{INTRO_DAILY:40},40],
  'place-info':['collectInfo',{INFO_DAILY:40},40],
  learning:['collectLearning'],
  accessible:['collectAccessible',{ACCESSIBLE_DAILY:60},60],
  'rural-experiences':['collectExperiences',{},0,'rural'],
  'youth-experiences':['collectExperiences',{},0,'youth'],
  'science-experiences':['collectSciencePrograms'],
  playgrounds:['collectPlaygrounds'],
  'playground-operations':['checkPlaygroundOperations'],
};
export function planRecovery(sources,now=new Date()){
  let left=1000-dailyApiBudget(now).total;
  const plan=[];
  for(const source of sources){
    const job=jobs[source.id];
    // Never repeat a partial quota-limited collection on this pass.
    if(!job || !['stale','missing'].includes(source.status))continue;
    const [name,env={},cost=0,arg]=job;
    if(cost>left)continue;
    left-=cost;
    plan.push({id:source.id,script:'scripts/'+name+'.mjs',args:arg?[arg]:[],env,cost});
  }
  return plan;
}
export function lagging(expected,live,now=new Date()){
  if(!Array.isArray(live?.sources))throw Error('공개 상태 응답 형식 오류');
  return expected.filter(source=>{
    const remote=live.sources.find(x=>x.id===source.id);
    if(!remote)return true;
    const at=Date.parse(source.checkedAt),actual=Date.parse(remote.checkedAt);
    return Number.isFinite(at)&&now.getTime()-at>2*3600000&&(!Number.isFinite(actual)||actual<at);
  }).map(s=>s.id);
}
function note(text){
  console.log(text);
  if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'- '+text+'\n');
}
async function main(){
  const initial=readDataFreshness().sources;
  const plan=planRecovery(initial);
  if(!plan.length)note('추가 수집 대상 없음');
  const dry=process.argv.includes('--check-only');
  for(const job of plan){
    const label=DATA_SOURCES.find(s=>s.id===job.id).label;
    if(dry){note(label+' 복구 대상');continue;}
    const run=spawnSync(process.execPath,[job.script,...job.args],{
      env:{...process.env,...job.env},timeout:600000,stdio:'ignore'});
    const source=readDataFreshness().sources.find(s=>s.id===job.id);
    note(label+' 재수집 '+source.status+' ('+source.count+'건)');
    if(run.status!==0||source.status!=='fresh')process.exitCode=1;
  }
  // Compare the already published revision, before pushing this run's results.
  try{
    const r=await publicRead('https://mwohaji.kr/api/data-status',{timeout:18000});
    if(!r.ok)throw Error();
    const lag=lagging(initial,await r.json());
    if(lag.length){note('::error::나스 반영 지연 2시간 초과 '+lag.join(', '));process.exitCode=1;}
    else note('공개 사이트와 저장소 확인 시각 대조 완료');
  }catch{note('::error::공개 사이트 최신성 확인 실패');process.exitCode=1;}
  const current=readDataFreshness().sources;
  for(const s of current.filter(s=>s.status!=='fresh')){
    const warning=s.id==='parking'||s.status==='partial';
    note((warning?'::warning::':'::error::')+s.label+' '+s.status+' · '+(s.id==='parking'?'주간 인증 점검 대상':'다음 정기 수집에서 재확인'));
    if(!warning)process.exitCode=1;
  }
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();
