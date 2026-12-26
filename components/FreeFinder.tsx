'use client';

import {useState, Fragment} from 'react';
import {useSearchParams} from 'next/navigation';
import type {CultureEvent} from '@/lib/types';
import PosterCard from './PosterCard';
import AdSlot from './AdSlot';

function clean(value:string){
  return value.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
}

export default function FreeFinder({current,upcoming}:{current:CultureEvent[];upcoming:CultureEvent[]}){
  const params=useSearchParams();
  const rawRegion=params.get('region')||'all';
  const region=rawRegion==='서울시'||rawRegion==='서울특별시'?'서울':rawRegion;
  const [q,setQ]=useState(params.get('q')||'');
  const regions=Array.from(new Set([...current,...upcoming].map(e=>e.area).filter(Boolean))).sort();
  const terms=q.trim().split(/\s+/).map(clean);
  function matches(e:CultureEvent){
    if(region!=='all'&&region!==e.area)return false;
    const fields=[e.title,e.area,e.sigungu,e.place,e.realmName].map(v=>clean(v||''));
    return terms.every(term=>fields.some(field=>field.includes(term)));
  }
  const now=current.filter(matches),soon=upcoming.filter(matches);
  function update(area:string,keyword:string){
    setQ(keyword);
    const url=new URL(window.location.href);
    if(area==='all')url.searchParams.delete('region');else url.searchParams.set('region',area);
    if(keyword)url.searchParams.set('q',keyword);else url.searchParams.delete('q');
    window.history.replaceState(null,'',url.pathname+url.search);
  }
  return <>
    <div className="mb-6 border-b border-slate-200 pb-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-extrabold">지역별 무료행사</h2>
        <input type="search" aria-label="행사명, 장소, 시군구 검색" placeholder="행사명, 장소, 시군구 검색"
          className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 sm:ml-auto sm:max-w-sm"
          value={q} onChange={e=>update(region,e.target.value)}/>
      </div>
      <div role="group" aria-label="행사 지역" className="my-3 grid grid-cols-6 gap-1 sm:flex sm:flex-wrap">
        {['all',...regions].map(area=><button key={area} aria-pressed={region===area}
          onClick={()=>update(area,q)} className={'min-h-11 rounded-xl px-1 text-sm sm:px-3 font-bold '+(region===area?'bg-teal-700 text-white':'bg-white text-slate-700 hover:bg-teal-50')}>
          {area==='all'?'전국':area}
        </button>)}
      </div>
      <div className="flex min-h-11 items-center justify-between gap-2 text-sm">
        <p role="status">{region==='all'?'전국':region} · {now.length ? <a className="font-bold text-teal-800 underline underline-offset-4" href="#free-now">진행 중 {now.length}건</a> : '진행 중 0건'} · {soon.length ? <a className="font-bold text-teal-800 underline underline-offset-4" href="#free-soon">예정 {soon.length}건</a> : '예정 0건'}</p>
        {(q||region!=='all')&&<button onClick={()=>update('all','')} className="min-h-11 shrink-0 font-bold text-teal-800 underline">조건 초기화</button>}
      </div>
    </div>
    {!now.length&&!soon.length&&<p className="py-8 text-center">조건에 맞는 행사가 없어요. 지역이나 검색어를 바꿔 보세요.</p>}
    <Results id="free-now" key={'now'+region+':'+q} title="오늘 진행 중인 행사" events={now} step={12}/>
    <Results id="free-soon" key={'soon'+region+':'+q} title="곧 시작하는 행사" events={soon} step={12}/>
  </>;
}

function Results({id,title,events,step}:{id:string;title:string;events:CultureEvent[];step:number}){
  const [limit,setLimit]=useState(step);
  if(!events.length)return null;
  return <section id={id} aria-label={title} className="mb-10 scroll-mt-40">
    <h2 className="mb-4 text-xl font-extrabold">{title} <span className="text-teal-700">{events.length}건</span></h2>
    <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {events.slice(0,limit).map((ev,i)=><Fragment key={ev.id}>
        <PosterCard ev={ev}/>
        {(i+1)%20===0 && <AdSlot label="인피드 광고"/>}
      </Fragment>)}
    </div>
    {limit<events.length&&<button className="mx-auto mt-5 block min-h-11 rounded-full bg-teal-50 px-5 text-sm font-bold text-teal-800" onClick={()=>setLimit(n=>n+step)}>{title} 더보기 ({events.length-limit}건 남음)</button>}
  </section>;
}
