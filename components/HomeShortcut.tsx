'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

type InstallRequest = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome:'accepted'|'dismissed'}>;
};

export default function HomeShortcut(){
  const pathname=usePathname();
  const request=useRef<InstallRequest|null>(null);
  const help=useRef<HTMLDialogElement>(null);
  const [installed,setInstalled]=useState(false);
  const [device,setDevice]=useState<'apple'|'android'|'other'>();
  const [available,setAvailable]=useState(false);

  useEffect(()=>{
    const standalone=window.matchMedia('(display-mode: standalone)');
    if(standalone.matches || (navigator as Navigator & {standalone?:boolean}).standalone){
      setInstalled(true);
      return;
    }
    const apple=/iPad|iPhone|iPod/i.test(navigator.userAgent) ||
      (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
    const android=/Android/i.test(navigator.userAgent);
    setDevice(apple?'apple':android?'android':'other');
    if(!android)return;
    function ready(e:Event){
      e.preventDefault();
      request.current=e as InstallRequest;
      setAvailable(true);
    }
    function done(){
      help.current?.close();
      request.current=null;
      setInstalled(true);
    }
    window.addEventListener('beforeinstallprompt',ready);
    window.addEventListener('appinstalled',done);
    return ()=>{
      window.removeEventListener('beforeinstallprompt',ready);
      window.removeEventListener('appinstalled',done);
    };
  },[]);

  if(pathname!=='/'||installed||!device||device==='other')return null;
  async function add(){
    const event=request.current;
    if(!event){help.current?.showModal();return;}
    request.current=null;
    setAvailable(false);
    help.current?.close();
    try{
      await event.prompt();
      if((await event.userChoice).outcome==='accepted')setInstalled(true);
    }catch{help.current?.showModal();}
  }

  return <>
    <button type="button" onClick={add} aria-label="홈 화면에 바로가기 추가"
      className="ml-auto min-h-11 shrink-0 text-xs font-bold text-blue-800 [&+dialog+a]:ml-0">
      <span className="rounded-full bg-blue-50 px-2 py-2">바로가기</span>
    </button>
    <dialog ref={help} aria-labelledby="shortcut-title" className="m-auto w-[min(90vw,360px)] rounded-2xl bg-white p-5 text-ink backdrop:bg-slate-900/40">
      <h2 id="shortcut-title" className="text-lg font-bold">홈 화면에 바로가기 추가</h2>
      <p className="mt-2 text-sm leading-6">다음부터는 휴대폰에서 ‘주말에 뭐하지?’ 아이콘을 누르면 바로 열려요.</p>
      {!available && <ol className="my-4 list-decimal space-y-2 rounded-xl bg-slate-50 py-4 pl-9 pr-3 text-sm leading-6">
        {device==='apple'?<>
          <li>Safari에서 <b>공유</b> 버튼을 누르세요. 보이지 않으면 <b>더 보기(…)</b>를 먼저 누르세요.</li>
          <li><b>홈 화면에 추가</b>를 선택하세요.</li>
          <li>‘웹 앱으로 열기’가 보이면 켜고 <b>추가</b>를 누르세요.</li>
        </>:<>
          <li>브라우저의 <b>메뉴(⋮ 또는 ☰)</b>를 여세요.</li>
          <li><b>홈 화면에 추가</b> 또는 <b>앱 설치</b>를 선택하고 확인하세요.</li>
          <li>메뉴가 없으면 Chrome에서 이 페이지를 열어 보세요.</li>
        </>}
      </ol>}
      {available && <button type="button" onClick={add} className="mt-4 min-h-11 w-full rounded-xl bg-brandblue font-bold text-white">홈 화면에 추가</button>}
      <button type="button" onClick={()=>help.current?.close()} className="mt-2 min-h-11 w-full rounded-xl bg-blue-50 font-bold text-blue-900">닫기</button>
    </dialog>
  </>;
}
