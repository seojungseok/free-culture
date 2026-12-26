"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { makePlans, type TripOption, type SavedTrip } from "@/lib/planner";
import TripCard from "./TripCard";
export default function Planner({options,initialDate,minDate,maxDate}: {options:TripOption[];initialDate:string;minDate:string;maxDate:string}) {
  const areas=[...new Set(options.map(o=>o.anchor.area))].sort();
  const [area,setArea]=useState(areas.includes("서울")?"서울":areas[0]||"");
  const [date,setDate]=useState(initialDate),[hours,setHours]=useState(4),[kids,setKids]=useState(false),[free,setFree]=useState(false);
  const [purpose,setPurpose]=useState('all'),[meal,setMeal]=useState(false),[parking,setParking]=useState('any'),[access,setAccess]=useState('any'),[query,setQuery]=useState('');
  const [results,setResults]=useState<SavedTrip[]|null>(null);
  const [error,setError]=useState("");
  const [ready,setReady]=useState(false);
  useEffect(()=>{setReady(true);},[]);
  useEffect(()=>{const clearExpired=()=>setResults(null);window.addEventListener('event-publication-expired',clearExpired);return()=>window.removeEventListener('event-publication-expired',clearExpired);},[]);
  // Do not allow native form submission before React attaches the submit handler.
  return <><form inert={!ready} aria-busy={!ready} onReset={e=>{
    e.preventDefault();
    setArea(areas.includes("서울")?"서울":areas[0]||"");setDate(initialDate);setHours(4);
    setKids(false);setFree(false);setMeal(false);setParking('any');setAccess('any');
    setPurpose('all');setQuery('');setError('');setResults(null);
  }} onSubmit={e=>{e.preventDefault();if(date<minDate||date>maxDate){setError("오늘부터 60일 이내의 날짜를 선택해 주세요.");return;}setError("");setResults(makePlans(options,{area,date,hours,kids,free,purpose,meal,parking,access,query}));}} className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-5">
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <label className="min-w-0 text-sm font-bold">지역<select aria-label="지역" className="mt-1 block min-h-11 w-full rounded-lg border bg-white px-1 text-[13px] font-medium sm:px-3 sm:text-sm" value={area} onChange={e=>{setArea(e.target.value);setResults(null);}}>{areas.map(a=><option key={a}>{a}</option>)}</select></label>
      <label className="min-w-0 text-sm font-bold">방문 날짜<input required type="date" value={date} min={minDate} max={maxDate} onChange={e=>{setDate(e.target.value);setResults(null);}} className="mt-1 block min-h-11 w-full min-w-0 rounded-lg border bg-white px-1 text-[13px] font-medium sm:px-3 sm:text-sm"/></label>
      <label className="min-w-0 text-sm font-bold">방문할 곳<select aria-label="방문할 곳" value={hours} onChange={e=>{setHours(Number(e.target.value));setResults(null);}} className="mt-1 block min-h-11 w-full rounded-lg border bg-white px-1 text-[13px] font-medium sm:px-3 sm:text-sm"><option value={0}>미정 · 3곳 이내</option><option value={2}>한 곳만</option><option value={4}>반나절 · 최대 2곳</option><option value={6}>최대 3곳</option><option value={8}>하루 · 4곳 이내</option></select></label>
      <label className="min-w-0 text-sm font-bold">나들이 목적<select aria-label="나들이 목적" value={purpose} onChange={e=>{setPurpose(e.target.value);setResults(null);}} className="mt-1 min-h-11 w-full rounded-lg border bg-white px-1 text-[13px] font-medium sm:px-3 sm:text-sm"><option value="all">전체</option><option value="walk">공원·정원·산책</option><option value="culture">박물관·전시</option><option value="event">문화행사</option><option value="food">맛집·식사</option></select></label>
    </div>
    <div className="mt-3 grid items-end gap-3 lg:grid-cols-2">
      <label className="min-w-0 text-sm font-bold">시·군·구 또는 장소명<input aria-label="시·군·구 또는 장소명" type="search" value={query} onChange={e=>{setQuery(e.target.value);setResults(null);}} placeholder={area==='서울'?'종로구, 서울숲 등':'선택한 지역의 시군구나 장소를 입력하세요'} className="mt-1 min-h-11 w-full min-w-0 rounded-lg border bg-white px-1 text-[13px] font-medium sm:px-3 sm:text-sm"/></label>
      <div className="flex flex-wrap gap-1.5 sm:gap-2 [&>label]:grow">
        <label className="flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-xl border border-slate-200 px-1 text-xs font-bold has-[:checked]:border-blue-500 has-[:checked]:bg-blue-50 has-[:checked]:text-blue-800 sm:px-3 sm:text-sm"><input className="accent-blue-700" type="checkbox" checked={kids} onChange={e=>{setKids(e.target.checked);setResults(null);}}/>아이와 함께</label>
        <label className="flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-xl border border-slate-200 px-1 text-xs font-bold has-[:checked]:border-blue-500 has-[:checked]:bg-blue-50 has-[:checked]:text-blue-800 sm:px-3 sm:text-sm"><input className="accent-blue-700" type="checkbox" checked={free} onChange={e=>{setFree(e.target.checked);setResults(null);}}/>무료 입장만</label>
        <label className="flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-xl border border-slate-200 px-1 text-xs font-bold has-[:checked]:border-blue-500 has-[:checked]:bg-blue-50 has-[:checked]:text-blue-800 sm:px-3 sm:text-sm"><input className="accent-blue-700" type="checkbox" checked={meal} onChange={e=>{setMeal(e.target.checked);setResults(null);}}/>근처 식당 포함</label>
      </div>
    </div>
    {meal && <p className="mt-2 text-xs text-ink-soft">한 곳만 선택해도 식당을 추가하면 두 곳을 추천할 수 있어요.</p>}
    {free && <p className="mt-2 text-xs text-ink-soft">입장료가 무료여도 식사비, 체험비, 주차비는 별도일 수 있어요.</p>}
    <details className="my-3 rounded-xl bg-slate-50 px-3 text-sm">
      <summary className="min-h-11 cursor-pointer py-3 font-bold">주차·이동 편의
        <span className="ml-2 text-xs font-medium text-blue-800">{[
          parking==='required'?'주차 필수':parking==='prefer'?'주차 우선':'',
          access==='info'?'편의시설 안내':access==='wheelchair'?'휠체어 진입':''
        ].filter(Boolean).join(' · ')||'선택 사항'}</span>
      </summary>
      <div className="grid gap-3 pb-3 sm:grid-cols-2">
        <label className="min-w-0 text-sm font-bold">주차 조건<select aria-label="주차 조건" value={parking} onChange={e=>{setParking(e.target.value);setResults(null);}} className="mt-1 min-h-11 w-full rounded-lg border bg-white px-1 text-[13px] font-medium sm:px-3 sm:text-sm"><option value="any">주차 조건 없음</option><option value="prefer">주차 가능 안내 있는 곳 우선</option><option value="required">모든 장소 주차 가능 안내 필수</option></select></label>
        <label className="min-w-0 text-sm font-bold">이동 편의 조건<select aria-label="이동 편의 조건" value={access} onChange={e=>{setAccess(e.target.value);setResults(null);}} className="mt-1 min-h-11 w-full rounded-lg border bg-white px-1 text-[13px] font-medium sm:px-3 sm:text-sm"><option value="any">이동 편의 조건 없음</option><option value="info">장애인 편의시설 안내 있는 곳</option><option value="wheelchair">휠체어 진입 가능 안내 확인된 곳</option></select></label>
      </div>
    </details>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <button type="reset" className="min-h-11 text-sm font-bold text-slate-600 underline underline-offset-4">조건 초기화</button>
    <button type="submit" disabled={!ready} className="min-h-12 flex-1 rounded-xl bg-brandblue px-2 sm:flex-none sm:px-10 py-3 font-bold text-white disabled:cursor-wait disabled:opacity-60 sm:w-auto">추천 코스 보기</button>
    </div>
    <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>
    <details className="text-xs leading-5 text-ink-soft">
      <summary className="cursor-pointer py-2 font-bold">추천 기준과 유의사항</summary>
      <p>방문할 곳의 수는 코스별 기준이에요. 실제 이동 시간과 관람 시간은 달라질 수 있어요.</p>
      <p>주차는 시설 안내를 기준으로 하며 실시간 빈자리는 알 수 없어요. 주차나 이동 편의를 필수로 선택하면 해당 정보가 없는 곳은 제외해요.</p>
      <p>휠체어 대여나 장애인 할인만 안내된 곳은 휠체어 진입이 가능한 곳으로 분류하지 않아요. 방문 전 시설에 확인해 주세요.</p>
      <Link href="/pet-travel" className="inline-block py-2 underline">반려동물 동반 조건 확인</Link>
    </details>
  </form>
  <section aria-live="polite" className="mt-7">
    {results && <><h2 className="mb-3 text-xl font-bold">{results.length ? "추천 코스 "+results.length+"개" : "조건에 맞는 코스를 찾지 못했어요"}</h2><p className="mb-4 text-sm text-ink-soft">{results.length ? "출발 전에 각 장소의 운영 시간과 실제 이동 경로를 확인하세요." : "날짜를 바꾸거나 선택한 조건을 줄여 보세요."}</p><div className="grid gap-4 lg:grid-cols-3">{results.map(t=><TripCard key={t.id} trip={t}/>)}</div></>}
  </section><Link href="/saved" className="mt-6 inline-flex min-h-11 items-center font-bold text-brandblue">보관함에서 일정 확인 →</Link></>;
}
