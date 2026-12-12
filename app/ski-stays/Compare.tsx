'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import stays from '@/data/ski-stays.json';
import {affiliateTrack} from '@/lib/affiliate-track';
import {useTossFeed} from '@/components/TossFeedProvider';
import {currentProducts} from '@/lib/sharelink-policy.mjs';
import styles from './ski.module.css';

const won=(n:number)=>n.toLocaleString('ko-KR')+'원';
const options=['전체','경기','강원','전북','경남'];
function Offer({href,id,children}:{href:string;id?:number;children:React.ReactNode}){
 const page=usePathname()||'/ski-stays';
 const ref=useRef<HTMLAnchorElement>(null);
 const provider=id?'toss':'stay', placement=id?'ski_gear':'ski_booking';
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
  <h2>렌털에 포함되지 않은 방한용품</h2>
  <p>장갑이나 얼굴 가리개가 대여 품목에 있는지 먼저 물어보세요. 이미 챙겨 둔 물건은 빼고, 넥워머는 헬멧 턱끈과 겹치지 않는지 확인하세요.</p>
  {items.length>0?<><small>[광고] 토스쇼핑 쉐어링크 활동으로, 링크 구매 시 수수료를 지급받습니다.</small>
  <div>{items.map(p=><Offer key={p.id} id={p.id} href={p.links.home}><img width="70" height="70" loading="lazy" src={p.image} alt=""/><span>{p.name}<b>{won(p.price)} · 최대할인가 확인</b></span></Offer>)}</div></>:<Link href="/shopping/winter-warmers">겨울 방한용품 선택 기준 보기 →</Link>}
 </section>;
}
export function Cost(){
 const [people,setPeople]=useState(4),[room,setRoom]=useState(''),[lift,setLift]=useState(''),[rent,setRent]=useState('');
 const total=Number(room)+people*(Number(lift)+Number(rent));
 return <section className={styles.cost} id="cost">
  <h2>스키 여행 1박, 한 명당 얼마일까요?</h2>
  <p>같은 날짜의 실제 견적을 넣어 보세요. 리프트권이나 렌털이 숙박에 포함됐다면 해당 칸은 비워 두세요.</p>
  <div className={styles.fields}>
   <label>여행 인원<select value={people} onChange={e=>setPeople(Number(e.target.value))}>{Array.from({length:20},(_,i)=><option key={i} value={i+1}>{i+1}명</option>)}</select></label>
   {([['총 숙박비',room,setRoom],['리프트권 1인',lift,setLift],['장비 대여 1인',rent,setRent]] as const).map(([label,value,update])=><label key={label}>{label}<input type="text" inputMode="numeric" value={value?Number(value).toLocaleString('ko-KR'):''} placeholder="원" onChange={e=>update(e.target.value.replace(/[^0-9]/g,'').slice(0,9))}/></label>)}
  </div>
  <output aria-live="polite">{total?'합계 '+won(total)+' · 1인 약 '+won(Math.round(total/people)):'금액을 입력하면 1인당 경비가 나와요.'}</output>
  <small>입력한 금액만 더합니다. 인원 추가비와 침구 비용은 총 숙박비에 포함해 주세요.</small>
 </section>;
}
export function Booking({city,stay,guide}:{city?:string;stay?:string;guide?:boolean}){
 const [feedback,setFeedback]=useState('');
 const copyName=async()=>{
   if(!stay)return;
   try{await navigator.clipboard.writeText(stay);setFeedback('숙소 이름을 복사했어요. 기획전 검색창에 붙여 넣으세요.')}
   catch{setFeedback('아래 숙소 이름을 길게 눌러 복사해 주세요.')}
 };
 return <aside className={styles.booking}>
  <div><strong>{city?city+' 숙박비 비교하기':'날짜가 정해졌다면'}</strong>
   <p>{stay?'세시간전 국내 숙소 기획전에서 지역과 날짜를 고른 뒤 ‘'+stay+'’의 판매 여부와 주변 숙소 요금을 비교하세요.':guide?'세시간전 국내 숙소 기획전에서 지역과 날짜, 인원을 고르고 판매 여부와 최종 요금을 확인하세요.':'세시간전 국내 숙소 기획전에서 지역과 인원을 선택하세요. 각 숙소의 객실 조건은 아래 공식 안내에서 확인할 수 있어요.'}</p>
   {stay&&<div className={styles.copyStay}>
    <button type="button" onClick={copyName}>숙소 이름 복사</button>
    <span role="status">{feedback}</span>
    {feedback.startsWith('아래')&&<span className={styles.copyText}>{stay}</span>}
   </div>}
   <small>[광고] 제휴 링크를 통해 예약하면 수수료를 지급받습니다.</small>
  </div>
  <Offer href="https://3ha.in/r/722026">{stay?'기획전에서 숙박비 확인':'국내 숙소 기획전 보기'}</Offer>
 </aside>;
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
