"use client";

import Link from "next/link";
import { useState, useEffect, useMemo, type ReactNode } from "react";

export interface DatePick {
  route?: { first: string; second: string; detail: string };
  title:string; href:string; area:string; image:string; category:string; subtitle:string; district:string;
}
const filters = [
  ["all","전체"],["indoor","실내 데이트"],["전시","전시·미술"],["체험","체험"],["문화","역사·문화"],
  ["water","물가 산책"],["garden","정원과 숲"],["cafe","카페·산책"],
];
const regions = ["전국","서울","인천","경기","부산","대구","광주","대전","울산","세종","강원","충북","충남","전북","전남","경북","경남","제주"];
const indoor = (p:DatePick)=>["전시","체험","문화"].includes(p.category);
const matches = (p:DatePick,t:string)=>t==="all" || (t==="indoor" ? indoor(p) : t===p.category);
const chip = (on:boolean)=>"min-h-10 rounded-xl border px-1 text-[12px] min-[390px]:text-[13px] sm:rounded-full sm:px-3.5 sm:text-sm font-bold transition "+(on?"border-teal-800 bg-teal-800 text-white":"border-line bg-white text-ink-soft hover:border-teal-600");

export default function DatePicker({picks,cafes}:{picks:DatePick[];cafes:ReactNode}){
  const [theme,setTheme]=useState("all");
  const [area,setArea]=useState("전국");
  const [limit,setLimit]=useState(12);
  const [query,setQuery]=useState("");
  useEffect(()=>{
    const restore=()=>{
      const params=new URLSearchParams(location.search);
      setTheme(filters.find(([id])=>id===params.get("theme"))?.[0] || "all");
      setArea(regions.find(a=>a===params.get("area")) || "전국");
      setLimit(Math.min(600,Math.max(12, Number(params.get("show")) || 12)));
      setQuery(params.get("q") || "");
    };
    restore();
    window.addEventListener("popstate",restore);
    return ()=>window.removeEventListener("popstate",restore);
  },[]);
  function choose(t:string,a:string,q=query,show=12){
    setTheme(t);setArea(a);setLimit(show);setQuery(q);
    const params=new URLSearchParams();
    if(t!=="all") params.set("theme",t);
    if(a!=="전국") params.set("area",a);
    if(q) params.set("q",q);
    if(show>12) params.set("show",String(show));
    window.history.replaceState(null,"",params.size?"/date?"+params:"/date");
  }
  // Count all matches before applying the selected region or display limit.
  const byArea = useMemo(() => {
    const term = query.replace(/\s/g, "");
    const groups = new Map<string, DatePick[]>(regions.map(name => [name, []]));
    for (const pick of picks) {
      if (!matches(pick, theme)) continue;
      if (term && !(pick.title + pick.area + pick.district + pick.subtitle).replace(/\s/g, "").includes(term)) continue;
      groups.get("전국")!.push(pick);
      groups.get(pick.area)?.push(pick);
    }
    return groups;
  }, [picks, theme, query]);
  const results = byArea.get(area) ?? [];
  const heading=filters.find(([id])=>id===theme)?.[1];
  return <>
    <div className="mb-4 space-y-3 rounded-2xl border border-line bg-white p-3 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold">어떤 데이트를 할까요?</h2>
        <input className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base sm:w-72" type="search" value={query} placeholder="동네나 장소 검색" aria-label="데이트 코스 검색" onChange={e=>{choose(theme,area,e.target.value)}} />
      </div>
      <div role="group" aria-label="데이트 종류" className="grid grid-cols-4 gap-1 sm:flex sm:flex-wrap sm:gap-1.5">
        {filters.map(([id,label])=><button className={chip(theme===id)+" whitespace-nowrap"} key={id} aria-label={label} aria-pressed={theme===id} onClick={()=>choose(id,area)}><span className="min-[390px]:hidden">{({indoor:"실내",water:"물가",garden:"정원",cafe:"카페",전시:"전시",문화:"문화"} as Record<string,string>)[id]||label}</span><span className="hidden min-[390px]:inline">{id==="indoor"?"실내":label}</span></button>)}
      </div>
      <div
        role="group"
        aria-label="데이트 지역"
        className="grid grid-cols-3 gap-1.5 border-t border-line pt-3 min-[350px]:grid-cols-4 min-[540px]:grid-cols-6 lg:grid-cols-9"
      >
        {regions.map(name => {
          const selected = area === name;
          const count = byArea.get(name)?.length ?? 0;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={selected}
              aria-label={name + " " + count + "개"}
              onClick={() => choose(theme, name)}
              className={chip(selected) + " inline-flex items-center justify-center gap-1 whitespace-nowrap tabular-nums"}
            >
              {name}
              <span className={selected ? "text-white/90" : "text-slate-500"}>{count}</span>
            </button>
          );
        })}
      </div>
    </div>
    {theme==="cafe" && !query && area==="전국" && <div className="mb-5">{cafes}</div>}
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-lg font-extrabold" aria-live="polite">{area} · {heading} <span className="text-teal-800">{results.length}개</span></h2>
      {(area!=="전국"||theme!=="all"||query) && <button className="py-2 text-sm font-bold text-teal-800" onClick={()=>{choose("all","전국","")}}>조건 초기화</button>}
    </div>
    {!results.length && <div className="rounded-2xl border border-line bg-white p-6 text-center">
      <p>선택한 조건에 맞는 데이트 코스가 없어요.</p>
      <button className="mt-3 rounded-xl bg-teal-800 px-4 py-3 text-sm font-bold text-white" onClick={()=>{choose("all",area,"")}}>{area} 코스 모두 보기</button>
    </div>}
    <div className="grid gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {results.slice(0,limit).map((p,index)=><Link prefetch={false} key={p.href} href={p.href} className="group flex min-w-0 overflow-hidden rounded-2xl border border-line bg-white hover:border-teal-600 sm:block">
        <div className="relative w-[30%] shrink-0 overflow-hidden bg-teal-50 sm:aspect-[16/9] sm:w-full">
          {p.image ? <img className="absolute inset-0 size-full object-cover transition-transform group-hover:scale-105" alt="" loading={index<3?"eager":"lazy"} src={p.image}/> : <span aria-hidden className="absolute inset-0 grid place-items-center text-3xl">☕</span>}
        </div>
        <div className="min-w-0 p-3 sm:p-4">
          <span className="text-xs font-bold text-teal-800">{p.area} · {indoor(p)?"실내 "+p.category:filters.find(([id])=>p.category===id)?.[1]}</span>
          <h3 className="mt-1 line-clamp-3 break-keep text-base font-extrabold leading-snug text-ink">{p.title}</h3>
          {p.route ? <div className="mt-2 border-t border-line pt-2 text-sm leading-5">
            <ol className="space-y-1">
              {[p.route.first,p.route.second].map((name,i)=><li className="flex gap-1.5 break-keep text-ink-soft" key={name}>
                <span className="shrink-0 font-bold text-teal-800">{i+1}.</span>{name}
              </li>)}
            </ol>
            <p className="mt-1 text-xs font-bold text-teal-800">{p.route.detail}</p>
          </div> : <p className="mt-1.5 line-clamp-1 sm:line-clamp-2 text-sm leading-5 text-ink-soft">{p.subtitle}</p>}
        </div>
      </Link>)}
    </div>
    {results.length>limit && <button className="mx-auto mt-5 block rounded-full border border-line bg-white px-6 py-3 font-bold text-teal-800" onClick={()=>choose(theme,area,query,limit+12)}>코스 {Math.min(12,results.length-limit)}개 더 보기 ↓</button>}
    <nav className="mt-6 flex flex-wrap gap-4 text-sm font-bold text-teal-800">
      <Link href="/date/theme/water">물가 산책 10선 →</Link><Link href="/date/theme/garden">정원과 숲 10선 →</Link>
    </nav>
  </>;
}
