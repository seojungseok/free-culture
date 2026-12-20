'use client';
import {useEffect,useRef} from 'react';
import {affiliateTrack} from '@/lib/affiliate-track';
import styles from './WinterStay.module.css';
import decisions from '@/data/winter-stay-decisions.json';
import lodging from '@/data/winter-stay-affiliates.json';

// Preserve the existing operator-issued link. Never manufacture hotel deeplinks
// or infer a room price from a generic promotion.
const stayUrl='https://3ha.in/r/722026';
export default function WinterStay({slug,city,area,guideSlug}:{slug:string;city:string;area:string;guideSlug?:string}){
 const localStay=slug.startsWith('gangwon-donghae-')&&city==='동해'?'gangwon-donghae-winter-2days':slug.startsWith('gangwon-chuncheon-')&&city==='춘천'?'gangwon-chuncheon-winter-2days':undefined;
 const decision=decisions[slug as keyof typeof decisions];
 const candidate=lodging.stays.find(stay=>stay.slug===(localStay||slug));
 const node=useRef<HTMLAnchorElement>(null),seen=useRef(false),page=guideSlug?'/stay-guide/'+guideSlug:'/winter-travel/'+slug;
 useEffect(()=>{
  seen.current=false;
  if(!node.current||!('IntersectionObserver' in window))return;
  const observer=new IntersectionObserver(entries=>{if(seen.current||!entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.5))return;seen.current=true;affiliateTrack('affiliate_impression','stay','article_plan',page);observer.disconnect();},{threshold:.5});
  observer.observe(node.current);return()=>observer.disconnect();
 },[page]);
 return <aside id="winter-stay" className={styles.wrap} aria-labelledby="winter-stay-title">
  <div className={styles.heading}><span>{decision?'첫날 저녁부터 다음 날 아침까지':'하루 더 머물고 싶다면'}</span><h2 id="winter-stay-title">{guideSlug?'숙소 후보와 위치 확인하기':decision?.title||city+'에서 하루 더 묵을까요?'}</h2></div>
  <p className={styles.area}><strong>숙소를 찾아볼 권역</strong><span>{area}</span></p>
  {guideSlug?null:decision?<p className="my-4 text-[16px] leading-8 text-ink">{decision.body}</p>:<ul><li>첫날 마지막 장소에서 숙소까지의 이동</li><li>난방·주차·침구와 추가 인원 요금</li><li>예약 날짜의 총 숙박료와 취소 가능 시점</li></ul>}
  {candidate&&<p className={styles.property}><span>{localStay?city+' 시내 숙소도 살펴보세요':'위치와 조건을 비교할 숙소'}</span><strong>{candidate.name.replace('수원 숙소_','수원 ').replace('춘천 호텔 추천 ','춘천 ')}</strong></p>}
  <p className={styles.disclosure}>[광고] 세시간전 제휴 링크로 예약하면 수수료를 지급받습니다.</p>
  <a ref={node} href={candidate?.affiliateUrl||stayUrl} target="_blank" rel="sponsored noopener noreferrer" data-affiliate-provider="stay" data-affiliate-placement="article_plan" onClick={()=>affiliateTrack('affiliate_click','stay','article_plan',page)}>{candidate?'날짜별 객실과 총요금 보기':'세시간전 국내 숙소 기획전 보기'} <span aria-hidden="true">↗</span></a>
  <p className={styles.note}>{candidate?'날짜와 인원을 넣고 추가 요금과 취소 기한을 살펴보세요. 짐 보관이나 늦은 입실은 숙소에 직접 문의하세요.':'연결된 숙소 기획전에서 지역·날짜·인원을 선택하세요. 요금과 객실은 예약 화면에서 확인할 수 있습니다.'}</p>

 </aside>;
}
