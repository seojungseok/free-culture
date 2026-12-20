import {publicRead} from './lib/publicRead.mjs';
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';import {load} from 'cheerio';
export function operationFingerprint(html,mode='page'){
 const $=load(html);
 // The museum wraps its notice list in a form. The top menu also uses a.a1.
 $('script,style,header,footer,nav,#evaluation,.satisfaction_box').remove();
 if(mode!=='kimhae-notices')$('form').remove();
 const museumTitles=()=>{
  const titles=$('a[href*="gcode=1435"][href*="amode=view"] strong.t1');
  if(!titles.length)throw Error('김해목재문화박물관 공지 제목 미확인');
  titles.find('.new').remove();
  return titles.map((_,el)=>$(el).text().trim()).get().join(' ');
 };
 // A busy citywide board can push the last park notice off the first page.
 // Check both the park search and citywide closure notices independently.
 const cityClosures=()=>{
  const titles=$('a[data-id] .tit').map((_,el)=>$(el).text().trim().replace(/\s+New$/i,'')).get().filter(Boolean);
  if(titles.length<5)throw Error('춘천도시공사 공지 목록 미확인');
  return '춘천도시공사 전체 시설 공지 목록 확인 · 꿈자람 개별 검색 병행 '+titles.filter(t=>/꿈자람|전\s*시설|전체\s*시설|전체\s*휴|일괄\s*휴/.test(t)).join(' ');
 };
 const text=mode==='chuncheon-city-notices'?cityClosures():mode==='chuncheon-facility'?$('.sub_container').text():mode==='hwapo-program'?$('.substance').text():mode==='chuncheon-park-notices'?$('a[data-id] .tit').map((_,el)=>$(el).text().trim().replace(/\s+New$/i,'')).get().filter(title=>/꿈자람|전시설|전체시설|전체 휴|전 시설/.test(title)).join(' '):mode==='chuncheon-notices'?$('a[data-id] .tit').text():mode==='kimhae-notices'?museumTitles():mode==='jeonbuk-notices'?$('a[href*=dataUid]').text():mode==='daejeon-notices'?$('tbody a[href*=fn_call]').text():mode==='gumi-notices'?$('tbody a[href*=B_NUM]').text():mode==='hwapo-notices'?$('a').filter((_,el)=>($(el).attr('href')||'').includes('gcode=1366')).text():$('body').text();
 const normalized=text.replace(/조회(?:수)?\s*:?\s*[\d,]+/g,'').replace(/\s+/g,' ').trim();if(normalized.length<(mode==='chuncheon-park-notices'?10:30))throw Error('공식 운영안내 본문 미확인');
 return createHash('sha256').update(normalized).digest('hex');
}
export async function checkPlaygroundOperations(input,{fetchImpl=fetch,now=new Date(),initialize=false}={}){
 const result=structuredClone(input),at=now.toISOString();
 for(const review of Object.values(result.reviews)){
  let matched=review.sources.length>0;
  for(const source of review.sources){try{const response=await publicRead(source.url,{fetchImpl,attempts:2,timeout:12000});if(!response.ok)throw Error('공식 안내 HTTP 오류');const hash=operationFingerprint(await response.text(),source.mode);if(initialize){source.reviewedHash=hash;}else if(hash!==source.reviewedHash)matched=false;source.lastCheckedAt=at;}catch{matched=false;}}
  if(initialize&&matched){review.status='verified';review.reviewedAt=at;review.checkedAt=at;}
  else if(matched&&review.status==='verified'){review.checkedAt=at;}
  else if(matched && review.status==='review-required' && review.reviewedAt && review.sources.length>0 && review.sources.every(s=>s.reviewedHash)){
   // Restore only an exact match across ALL previously reviewed sources after a transient failure.
   review.status='verified';review.checkedAt=at;
  }
  else{review.status='review-required';}
 }
 result.checkedAt=at;const complete=Object.values(result.reviews).every(r=>r.status==='verified');result.refresh={checkedAt:complete?at:input.refresh?.checkedAt||input.checkedAt,complete};return result;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const file='data/playground-operations.json';try{const result=await checkPlaygroundOperations(JSON.parse(fs.readFileSync(file,'utf8')),{initialize:process.argv.includes('--initialize-reviewed')});fs.writeFileSync(file+'.tmp',JSON.stringify(result,null,2));fs.renameSync(file+'.tmp',file);const reviews=Object.values(result.reviews);console.log(JSON.stringify({source:'playground-operations',checkedAt:result.checkedAt,verified:reviews.filter(r=>r.status==='verified').length,reviewRequired:reviews.filter(r=>r.status!=='verified').length}));if(reviews.some(r=>r.status!=='verified'))process.exitCode=1;}catch{console.error('공식 운영안내 확인 실패 — 기존 확인시각 보존');process.exitCode=1;}
}
