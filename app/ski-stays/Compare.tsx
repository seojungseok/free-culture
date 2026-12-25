'use client';
import {useState} from 'react';
import Link from 'next/link';
import stays from '@/data/ski-stays.json';

import styles from './ski.module.css';

const won=(n:number)=>n.toLocaleString('ko-KR')+'원';
const options=['전체','경기','강원','전북','경남'];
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
  <small>당일치기라면 숙박비는 비워 두세요. 강습료와 식비는 따로 더하고, 이미 포함된 비용은 한 번만 입력하세요.</small>
 </section>;
}
export default function Compare({titles}:{titles:Record<string,{slug:string;title:string;address:string}>}){
 const [region,setRegion]=useState('전체');
 const visible=stays.filter(s=>region==='전체'||s.region===region);
 return <>
  <section className={styles.directory} id="resorts">
   <h2>어느 스키장으로 가세요?</h2>
   <div className={styles.tabs} role="group" aria-label="스키장 지역">{options.map(r=><button key={r} type="button" aria-pressed={region===r} onClick={()=>setRegion(r)}>{r}</button>)}</div>
   <nav aria-label="스키장 바로가기">{visible.map(s=><a key={s.id} href={'#'+s.id}>{s.resort}</a>)}</nav>
  </section>
  <div className={styles.grid}>{visible.map(s=><div key={s.id} className={styles.card} id={s.id}>
   <Link className={styles.feature} href={'/ski-stays/guides/'+titles[s.id].slug} prefetch={false}>
    <div className={styles.cover}>
     <img src={'/ski-photos/'+String(stays.indexOf(s)+1).padStart(2,'0')+'-w640.webp'} alt="" width="640" height="427" loading="lazy"/>
     <span>AI 연출</span>
    </div>
    <span>{s.region} {s.city}　/　{s.resort}</span>
    <h3>{titles[s.id].title}</h3><div>{titles[s.id].address}</div>
    <strong>코스별 난이도와 시설 보기 →</strong>
   </Link>
   <Link style={{padding:'8px 0',color:'#125e78'}} href={'/ski-stays/'+s.id} prefetch={false}>여행 일정과 주변 명소 →</Link>
  </div>)}</div>
  <Cost/>
 </>;
}
