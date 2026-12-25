'use client';
import {useState} from 'react';

const minutes=(time:string)=>{
 const [h,m]=time.split(':').map(Number);
 return h*60+m;
};
const clock=(n:number)=>{
 const h=Math.floor(n/60)%24, m=n%60;
 return (n>=1440?'다음 날 ':'')+(h<12?'오전 ':'오후 ')+(h%12||12)+'시'+(m?' '+m+'분':'');
};

export default function PassTime(){
 const [start,setStart]=useState('10:00');
 const [resume,setResume]=useState('13:00');
 const elapsed=minutes(resume)-minutes(start);
 return <section id="pass-time" className="rounded-2xl bg-sky-50 p-4 sm:p-6">
  <h2>자유 연습 시간은 얼마나 남을까요?</h2>
  <div className="grid gap-3 sm:grid-cols-2">
   <label className="text-sm font-bold">리프트권 사용 시작
    <input className="mt-1 block min-h-12 w-full min-w-0 rounded-lg border bg-white px-3 text-base" type="time" value={start} onChange={e=>setStart(e.target.value)}/>
   </label>
   <label className="text-sm font-bold">강습 후 자유 연습 시작
    <input className="mt-1 block min-h-12 w-full min-w-0 rounded-lg border bg-white px-3 text-base" type="time" value={resume} onChange={e=>setResume(e.target.value)}/>
   </label>
  </div>
  <output aria-live="polite" className="my-4 block rounded-xl bg-white p-3">
   {!start||!resume?'두 시각을 모두 입력하세요.':elapsed<0?'자유 연습 시작 시각이 리프트권 사용 시작보다 빨라요. 같은 날의 시각을 입력하세요.':
   [3,4].map(h=>{
    const left=h*60-elapsed;
    return <span key={h} className="flex flex-wrap items-baseline justify-between gap-x-2 py-1 text-sm">
     <span>{h}시간권 · {clock(minutes(start)+h*60)} 종료</span>
     <strong className={left>0?'text-teal-800':'text-slate-600'}>{left>0?left+'분 남음':'남은 시간 없음'}</strong>
    </span>
   })}
  </output>
  <small>같은 날 쉬는 시간에도 이용 시간이 계속 흐르는 경우예요. 남은 시간에는 리프트 대기와 탑승 시간도 포함돼요. 운영 종료와 장비 반납 시각은 따로 확인하세요.</small>
 </section>
}
