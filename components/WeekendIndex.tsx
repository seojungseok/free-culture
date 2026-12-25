"use client";
import { useEffect, useState } from "react";

type Props = { asOf: string; values: Record<string, number | null>; rendered: string };
const kstDay = () => new Date(Date.now()+32400000).toISOString().slice(0,10);

export default function WeekendIndex({asOf,values,rendered}:Props) {
  const [today,setToday] = useState(rendered);
  useEffect(()=>{
    const refresh=()=>setToday(kstDay());
    refresh();
    const timer=setInterval(refresh,60000);
    return ()=>clearInterval(timer);
  },[]);
  const day=new Date(today+"T00:00:00Z");
  const age=(+day-Date.parse(asOf.slice(0,4)+"-"+asOf.slice(4,6)+"-"+asOf.slice(6)+"T00:00:00Z"))/86400000;
  if(!(age>=0 && age<=2))return null;
  const sat=+day+(6-(day.getUTCDay()||7))*86400000;
  const dates=[sat,sat+86400000].map(t=>new Date(t).toISOString().slice(0,10).replaceAll("-",""));
  const [a,b]=dates.map(d=>values[d]);
  const sunday=day.getUTCDay()===0;
  if(typeof b!=="number"||b<0||b>100)return null;
  if(!sunday && (typeof a!=="number"||a<0||a>100))return null;
  const date=(d:string)=>Number(d.slice(4,6))+"/"+Number(d.slice(6));
  const scores=[Math.round(a ?? 0),Math.round(b)];
  // Editorial comparison of this site's two dates, not official crowd categories.
  const similar=Math.abs(scores[0]-scores[1])<=5;
  const quieter=scores[0]<scores[1]?0:1;
  const days=["토요일","일요일"];
  const message=sunday ? "오늘의 예상 혼잡도" : similar
    ? "토·일 혼잡도가 비슷할 전망이에요"
    : days[quieter]+"이 덜 붐빌 전망이에요";
  return <section aria-label="주말 혼잡도 예측" className="mt-2 max-w-xl rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 sm:px-4">
    <h2 className="flex items-center gap-2 text-[15px] font-bold leading-6 tracking-tight text-slate-900 sm:text-base">
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="shrink-0 text-teal-700">
        <circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a7 5 0 0 1 14 0v1M16 5a3 3 0 0 1 0 6m2 3.5q4 1 4 5"/>
      </svg>
      {message}
    </h2>
    <div className="mt-1.5 space-y-1">
      {scores.map((score,i)=>{
        if(sunday && i===0)return null;
        const neutral=similar||sunday;
        const bar=neutral?"bg-slate-500":i===quieter?"bg-teal-600":"bg-orange-500";
        return <div key={dates[i]} className="flex items-center gap-2 text-[13px] leading-5 tabular-nums text-slate-700">
          <span className="w-24 shrink-0">{date(dates[i])} <strong>{days[i]}</strong></span>
          <div aria-hidden="true" className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
            <div className={"h-full rounded-full "+bar} style={{width:score+"%"}} />
          </div>
          <span className="w-8 text-right font-bold">{score}</span>
        </div>;
      })}
    </div>
    <details className="mt-1 text-xs leading-5 text-slate-600">
      <summary className="cursor-pointer py-0.5">숫자가 클수록 더 붐빌 것으로 예상돼요</summary>
      <p className="pt-1">이곳이 가장 붐비는 시기를 100으로 본 예측값이에요. 실시간 인원이나 방문객 비율은 아니에요. 토·일 차이가 5점 이하면 비슷하다고 안내해요.</p>
      <a className="inline-block py-1 underline" href="https://www.data.go.kr/data/15128555/openapi.do" target="_blank" rel="noopener noreferrer">한국관광공사 · {date(asOf)} 조회</a>
    </details>
  </section>;
}
