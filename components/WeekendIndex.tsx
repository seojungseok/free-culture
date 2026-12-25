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
  return <div className="mt-1 text-[13px] leading-5 text-slate-600">
    <p><strong className="text-teal-800">주말 방문 집중도 예측</strong>{" "}
      <span className="inline-block">{!sunday && typeof a==="number" && <>{date(dates[0])} 토 {Math.round(a)} · </>}{date(dates[1])} 일 {Math.round(b)}</span>
    </p>
    <p className="text-xs leading-5">이곳의 최고 혼잡 시기 100 기준 · <a className="underline" href="https://www.data.go.kr/data/15128555/openapi.do" target="_blank" rel="noopener noreferrer">한국관광공사</a> {date(asOf)} 조회</p>
  </div>;
}
