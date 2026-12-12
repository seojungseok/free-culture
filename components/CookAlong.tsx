'use client';

import {useEffect, useRef, useState} from 'react';

export type KitchenStep = {title:string;text:string};

export default function CookAlong({slug,name,steps,serves}:{slug:string;name:string;steps:KitchenStep[];serves:string}){
  const dialog=useRef<HTMLDialogElement>(null);
  const body=useRef<HTMLDivElement>(null);
  const [index,setIndex]=useState(0);
  const storageKey='prep-step:'+slug;
  useEffect(()=>{
    try{
      const saved=Number(sessionStorage.getItem(storageKey));
      if(Number.isInteger(saved)&&saved>0&&saved<steps.length)setIndex(saved);
    }catch{}
  },[storageKey,steps.length]);
  function show(next:number){
    setIndex(next);
    try{
      if(next)sessionStorage.setItem(storageKey,String(next));
      else sessionStorage.removeItem(storageKey);
    }catch{}
    body.current?.scrollTo(0,0);
  }
  if(!steps.length)return null;
  const last=index===steps.length-1;
  return <>
    <button className="cook-start" type="button" aria-haspopup="dialog" onClick={()=>dialog.current?.showModal()}>
      {index>0?'이어서 조리하기':'한 단계씩 따라 하기'} <span aria-hidden="true"> →</span>
    </button>
    <dialog ref={dialog} className="cook-reader" aria-label={name+' 조리 순서'}>
      <header><strong>{name} · {serves}</strong><button type="button" onClick={()=>dialog.current?.close()}>닫기</button></header>
      <progress aria-label="조리 진행 순서" value={index+1} max={steps.length}/>
      <div ref={body} aria-live="polite" aria-atomic="true" tabIndex={0}>
        <span>{index+1} / {steps.length}</span>
        <h3>{steps[index].title}</h3>
        <p>{steps[index].text}</p>
      </div>
      <footer>
        <button type="button" disabled={index===0} onClick={()=>show(index-1)}>이전</button>
        <button type="button" onClick={()=>{if(last){dialog.current?.close();show(0);}else show(index+1);}}>{last?'조리 마치기':'다음 단계'}</button>
      </footer>
    </dialog>
  </>;
}
