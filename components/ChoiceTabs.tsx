"use client";

import { useId, useState, type ReactNode } from "react";

export default function ChoiceTabs({groups}:{groups:{name:string;count:number;content:ReactNode}[]}){
 const prefix=useId();
 const [selected,setSelected]=useState("");
 const active=Math.max(0,groups.findIndex(g=>g.name===selected));
 return <>
   <div className="flex gap-1 rounded-xl bg-slate-100 p-1" role="group" aria-label="주변 장소 종류">
     {groups.map(({name,count},i)=><button key={name} type="button" aria-pressed={active===i}
       aria-controls={prefix+i} onClick={()=>setSelected(name)}
       className={"min-h-11 flex-1 rounded-lg text-[13px] font-bold sm:text-sm "+(active===i?"bg-teal-700 text-white shadow-sm":"text-slate-700 hover:bg-white")}>
       {name} <span className="text-xs tabular-nums">{count}</span>
     </button>)}
   </div>
   {groups.map(({name,content},i)=><section key={name} id={prefix+i} hidden={active!==i} aria-label={name}>{content}</section>)}
 </>;
}
