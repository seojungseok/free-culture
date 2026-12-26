"use client";

import { useId, useState, useRef } from "react";

import Link from 'next/link';
import type {localChoices} from '@/lib/localChoices';

type Group=ReturnType<typeof localChoices>[number];

export default function ChoiceTabs({groups,query}:{groups:Group[];query:string}){
 const [loaded,setLoaded]=useState<Record<string,Group>>({});
 const prefix=useId();
 const [selected,setSelected]=useState("");
 const active=Math.max(0,groups.findIndex(g=>g.name===selected));
 return <>
   <div className="flex gap-1 rounded-xl bg-slate-100 p-1" role="group" aria-label="주변 장소 종류">
     {groups.map(({name,count},i)=><button key={name} type="button" aria-pressed={active===i}
       aria-controls={prefix+i} onClick={()=>setSelected(name)}
       className={"min-h-11 flex-1 rounded-lg text-[13px] font-bold sm:text-sm "+(active===i?"bg-teal-700 text-white shadow-sm":"text-slate-700 hover:bg-white")}>
       {name} <span className="text-xs tabular-nums">{loaded[name]?.count??count}</span>
     </button>)}
   </div>
   {groups.map((group,i)=><section key={group.name} id={prefix+i} hidden={active!==i} aria-label={group.name}>
     <ChoiceList key={String(active===i)} group={loaded[group.name]??group} query={query}
       save={result=>setLoaded(prev=>({...prev,[group.name]:result}))}/>
   </section>)}
 </>;
}

function ChoiceList({group,query,save}:{group:Group;query:string;save:(result:Group)=>void}){
 const {name,nearest,count,day}=group;
 const [limit,setLimit]=useState(3);
 const [status,setStatus]=useState<'idle'|'busy'|'error'>('idle');
 const list=useRef<HTMLOListElement>(null);
 async function more(){
   if(nearest.length<count){
     setStatus('busy');
     try{
       const response=await fetch('/api/local-choices?'+query+'&group='+encodeURIComponent(name));
       if(!response.ok)throw Error();
       const data:Group|null=await response.json();
       if(data && data.name!==name)throw Error();
       save(data??{...group,count:0,nearest:[]});
       setStatus('idle');
     }catch{setStatus('error');return;}
   }
   setLimit(v=>v+5);
 }
 return <>
   <ol ref={list} className="divide-y divide-slate-100 scroll-mt-48">
     {nearest.slice(0,limit).map(item=><li key={item.id}><ChoiceRow {...item}/></li>)}
   </ol>
   {!count && <p className="py-3">현재 주변에 표시할 {name} 정보가 없습니다.</p>}
   <div className="flex gap-2">
     {limit<count && <button type="button" disabled={status==='busy'} onClick={more} className="min-h-11 flex-1 rounded-lg bg-teal-50 text-sm font-bold text-teal-800 hover:bg-teal-100">
       {status==='busy'?'불러오는 중…':'주변 '+name+' 더보기 ↓'}
     </button>}
     {limit>3 && count>3 && <button type="button" onClick={()=>{setLimit(3);list.current?.scrollIntoView({block:'start'})}} className="min-h-11 rounded-lg bg-slate-100 px-4 text-sm font-bold">접기 ↑</button>}
   </div>
   {status==='error' && <p role="alert">목록을 불러오지 못했어요. 다시 눌러 주세요.</p>}
   <p className="pt-1 text-xs leading-5 text-slate-600" aria-live="polite">
     직선거리 기준 가까운 순 · {Math.min(limit,count)} / {count}{name==='행사'?'건 · '+Number(day.slice(4,6))+'/'+Number(day.slice(6))+' 기준':'곳'}
   </p>
 </>;
}

function ChoiceRow({name,distance,category,menu,href}:{name:string;distance:string;category?:string;menu?:string;href?:string}){
 const row="flex min-h-12 items-center justify-between gap-2 px-1 py-2.5";
 const detail=[category,menu && '대표 메뉴 · '+menu].filter(Boolean).join('  /  ');
 const body=<>
   <span className="min-w-0 break-words text-sm font-bold text-slate-900">
     {name}
     {detail && <span className="mt-0.5 block text-xs font-normal leading-5 text-slate-600">{detail}</span>}
   </span>
   <span className="flex shrink-0 items-center gap-2">
     <span className="rounded-full bg-teal-50 px-2 py-1 text-xs font-semibold tabular-nums text-teal-800">{distance}</span>
     {href && <span aria-hidden="true" className="text-lg text-slate-500">›</span>}
   </span>
 </>;
 return href?<Link prefetch={false} href={href} className={row+" rounded-lg hover:bg-slate-50"}>{body}</Link>:<div className={row}>{body}</div>;
}
