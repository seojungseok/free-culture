'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import lodging from '@/data/winter-stay-affiliates.json';
import stays from '@/data/ski-stays.json';
import {affiliateTrack} from '@/lib/affiliate-track';
import {useTossFeed} from '@/components/TossFeedProvider';
import {currentProducts} from '@/lib/sharelink-policy.mjs';
import styles from './ski.module.css';

const won=(n:number)=>n.toLocaleString('ko-KR')+'원';
const options=['전체','경기','강원','전북','경남'];
function Offer({href,id,property,children}:{href:string;property?:boolean;id?:number;children:React.ReactNode}){
 const page=usePathname()||'/ski-stays';
 const ref=useRef<HTMLAnchorElement>(null);
 const provider=id?'toss':'stay', placement=id?'ski_gear':property?'ski_property':'ski_booking';
 useEffect(()=>{
  if(!ref.current||!('IntersectionObserver' in window))return;
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting&&entry.intersectionRatio>=.5)){
    affiliateTrack('affiliate_impression',provider,placement,page,id);
    observer.disconnect();
   }
  },{threshold:.5});
  observer.observe(ref.current);
  return ()=>observer.disconnect();
 },[provider,placement,id,page]);
 return <a ref={ref} href={href} className={styles.offer} target="_blank" rel="sponsored noopener noreferrer" data-affiliate-provider={provider} data-affiliate-placement={placement} onClick={()=>affiliateTrack('affiliate_click',provider,placement,page,id)}>{children}<span aria-hidden="true">↗</span></a>;
}
export function Gear(){
 const {feed,now}=useTossFeed();
 const items=now?currentProducts(feed,now).filter(p=>[429518365,2664937033].includes(p.id)&&p.links?.home?.startsWith('https://toss.shopping/_m/')&&p.price>0):[];
 return <section className={styles.gear}>
  <h2>스키장에 가져갈 방한용품</h2>
  <p>장갑과 넥워머를 빌릴 수 있는지 대여점에 물어보세요. 집에 있는 제품을 쓴다면 헬멧을 착용했을 때 턱끈에 걸리지 않는지 미리 살펴보세요.</p>
  {items.length>0?<><small>[광고] 토스쇼핑 쉐어링크 활동으로, 링크 구매 시 수수료를 지급받습니다.</small>
  <div>{items.map(p=><Offer key={p.id} id={p.id} href={p.links.home}><img width="70" height="70" loading="lazy" src={p.image} alt=""/><span>{p.name}<b>{won(p.price)} · 최대할인가 확인</b></span></Offer>)}</div></>:<Link href="/shopping/winter-warmers">겨울 방한용품 선택 기준 보기 →</Link>}
 </section>;
}
export function Cost({initialSkiers}:{initialSkiers?:number}={}){
 const [people,setPeople]=useState(4),[riders,setRiders]=useState<number|null>(initialSkiers??null);
 const skiers=Math.min(people,riders??people);
 const [room,setRoom]=useState(''),[travel,setTravel]=useState(''),[lift,setLift]=useState(''),[rent,setRent]=useState('');
 const shared=Number(room)+Number(travel);
 const each=Number(lift)+Number(rent);
 const total=shared+skiers*each;
 return <section className={styles.cost} id="cost">
  <h2>스키 여행비, 한 사람당 얼마일까요?</h2>
  <p>숙박비와 교통비는 일행이 똑같이 나누고, 리프트권과 장비 대여료는 스키를 타는 사람에게만 더해요.</p>
  <div className={styles.fields}>
   <label>전체 인원<select value={people} onChange={e=>{const n=Number(e.target.value);setPeople(n);if(riders!==null&&riders>=n)setRiders(null)}}>{Array.from({length:20},(_,i)=><option key={i} value={i+1}>{i+1}명</option>)}</select></label>
   <label>스키를 타는 인원<select value={skiers} onChange={e=>setRiders(Number(e.target.value)===people?null:Number(e.target.value))}>{Array.from({length:people+1},(_,i)=><option key={i} value={i}>{i}명</option>)}</select></label>
   {([['숙박비 합계',room,setRoom],['공동 교통비 합계',travel,setTravel],['리프트권 1인',lift,setLift],['장비 대여료 1인',rent,setRent]] as const).map(([label,value,update],i)=><label key={label}>{label}<input disabled={i>=2&&!skiers} type="text" inputMode="numeric" value={value?Number(value).toLocaleString('ko-KR'):''} placeholder="원" onChange={e=>update(e.target.value.replace(/[^0-9]/g,'').slice(0,9))}/></label>)}
  </div>
  <output aria-live="polite">{total?<>총 {won(total)}
    {skiers>0&&<><br/>스키를 타는 {skiers}명은 1인당 약 {won(Math.round(shared/people+each))}</>}
    {people>skiers&&<><br/>스키를 타지 않는 {people-skiers}명은 1인당 약 {won(Math.round(shared/people))}</>}
  </>:'금액을 입력하면 총액과 각자 낼 금액이 나옵니다.'}</output>
  <small>추가 인원과 침구 요금은 숙박비에 포함하세요. 숙박 상품에 포함된 리프트권이나 장비는 다시 입력하지 마세요.</small>
 </section>;
}
const cityHotels:Record<string,[string,string,string]>={
 jisan:['gyeonggi-icheon-ceramics-park-winter-2days','이천 스카이썬호텔','스키를 마치고 이천 시내에서 저녁을 먹는다면'],
 elysian:['gangwon-chuncheon-winter-2days','춘천 잭슨나인스 호텔','이튿날 춘천 시내를 둘러본다면'],
 folk:['gyeonggi-yongin-folklore-museum-winter-2days','용인 리 디자인 호텔','민속촌과 에버랜드를 하루씩 나눠 간다면'],
 everland:['gyeonggi-yongin-folklore-museum-winter-2days','용인 리 디자인 호텔','저녁 공연을 보고 용인에서 묵는다면']
};
export function Booking({city,ids=[]}:{city?:string;ids?:string[]}){
 const options=ids.flatMap(id=>stays.filter(s=>s.id===id).flatMap(s=>s.id==='high1'?[s.stay,'하이원리조트 밸리콘도']:[s.stay]));
 const local=ids.length===1?cityHotels[ids[0]]:undefined;
 const hotel=local&&lodging.stays.find(t=>t.slug===local[0]);
 const [selected,select]=useState('');
 const stay=options.includes(selected)?selected:options[0]||city;
 const [feedback,setFeedback]=useState('');
 const copyName=async()=>{
   if(!stay)return;
   try{await navigator.clipboard.writeText(stay);setFeedback('복사했어요. 예약처에서 검색할 때 붙여 넣으세요.')}
   catch{setFeedback('검색어를 길게 누르거나 드래그해 복사하세요.')}
 };
 return <>
 {hotel&&local&&<aside className={styles.booking}>
  <div><strong>{local[2]}</strong><p>{local[1]}의 객실과 위치를 확인해 보세요. 여행지에서 호텔까지 걸리는 시간도 지도에서 살펴보세요.</p>
  <small>[광고] 세시간전 제휴 링크로 예약하면 수수료를 받습니다.</small></div>
  <Offer property href={hotel.affiliateUrl}>{local[1]} 객실 보기</Offer>
 </aside>}
 <aside className={styles.booking}>
  <div>
   <strong>{city?city+' 숙소 요금 비교':'숙박 날짜와 인원으로 객실 비교하기'}</strong>
   <p>세시간전 국내 숙소 기획전에서 지역과 날짜, 인원을 직접 선택하세요. {stay?'아래 검색어를 복사해 두면 숙소를 찾기 편해요.':'예약 전 추가 요금과 취소 기한도 살펴보세요.'}</p>
   {stay&&<div className={styles.copyStay}>
    {options.length>1?<select aria-label="숙소 검색어 선택" value={stay} onChange={e=>{select(e.target.value);setFeedback('')}}>{options.map(o=><option key={o}>{o}</option>)}</select>:<span className={styles.copyText}>{stay}</span>}
    <button type="button" onClick={copyName}>검색어 복사</button>
    <span role="status">{feedback}</span>
    {options.length>1&&feedback.startsWith('검색어')&&<span className={styles.copyText}>{stay}</span>}
   </div>}
   <small>[광고] 세시간전 제휴 링크로 예약하면 수수료를 받습니다.</small>
  </div>
  <Offer href="https://3ha.in/r/722026">숙소 기획전에서 요금 보기</Offer>
 </aside>
 </>;
}
export default function Compare({titles}:{titles:Record<string,string>}){
 const [region,setRegion]=useState('전체');
 const visible=stays.filter(s=>region==='전체'||s.region===region);
 return <>
  <section className={styles.directory} id="resorts">
   <h2>어느 스키장으로 가세요?</h2>
   <div className={styles.tabs} role="group" aria-label="숙소 지역">{options.map(r=><button key={r} type="button" aria-pressed={region===r} onClick={()=>setRegion(r)}>{r}</button>)}</div>
   <nav aria-label="스키장별 숙소 바로가기">{visible.map(s=><a key={s.id} href={'#'+s.id}>{s.resort}</a>)}</nav>
  </section>
  <Booking/>
  <div className={styles.grid}>{visible.map((s,index)=><div key={s.id} className={styles.card} id={s.id}>
   <Link className={styles.feature} href={'/ski-stays/'+s.id} prefetch={false}>
    <div className={styles.cover}>
     <img src={'/ski-photos/'+String(stays.indexOf(s)+1).padStart(2,'0')+'-w640.webp'} alt="" width="640" height="427" loading="lazy"/>
     <span>AI 연출</span>
    </div>
    <span>{s.region} {s.city}　/　{s.resort}</span>
    <h3>{titles[s.id]}</h3>
    <strong>1박 2일 코스와 주변 명소 보기 →</strong>
   </Link>
   <details className={styles.facts}>
    <summary>{s.stay} 객실 정보</summary>
    <strong>{s.headline}</strong>
    <p>{s.detail}</p><p className={styles.tip}>{s.tip}</p>
    <a href={s.source} rel="noopener noreferrer" target="_blank">{s.id==='high1'?'단지 지도':s.id==='jisan'||s.id==='elysian'?'관광공사 숙소 정보':'공식 객실 안내'} 보기 ↗</a>
   </details>
   {index===1&&<a className={styles.jump} href="#cost">경비 계산 ↓</a>}
  </div>)}</div>
  <Cost/><Gear/>
 </>;
}
