'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';

type InstallRequest = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};
declare global {
  interface Window {
    weekendInstall?: InstallRequest;
    weekendInstalled?: boolean;
  }
}

function Instructions({ apple, desktop }: { apple: boolean; desktop: boolean }) {
  return <ol className="my-3 list-decimal space-y-2 rounded-xl bg-slate-50 py-4 pl-9 pr-3 text-sm leading-6 marker:font-bold marker:text-blue-800">
    {apple ? <>
      <li>아이폰의 <b>Safari</b>에서 {desktop ? 'mwohaji.kr을' : '이 사이트를'} 여세요.</li>
      <li>네모 위로 화살표가 나온 <b>공유</b> 버튼을 누르세요. 안 보이면 페이지 메뉴를 먼저 여세요.</li>
      <li>아래로 내려 <b>홈 화면에 추가</b>를 선택하세요. 항목이 없으면 맨 아래 <b>동작 편집</b>에서 추가하세요.</li>
      <li>‘웹 앱으로 열기’가 보이면 켜고, 이름을 확인한 뒤 <b>추가</b>를 누르세요.</li>
    </> : <>
      <li>휴대폰 <b>Chrome</b>에서 {desktop ? 'mwohaji.kr을 열고 위쪽의 바로가기를 누르세요.' : '이 사이트를 여세요.'}</li>
      <li>추가 창이 뜨면 <b>추가</b> 또는 <b>설치</b>를 누르세요.</li>
      <li>창이 안 뜨면 주소창 옆 <b>⋮</b> 메뉴에서 <b>홈 화면에 추가</b> 또는 <b>설치 및 바로가기 만들기</b>를 선택하세요.</li>
      <li><b>바로가기 만들기</b> 또는 <b>설치</b>를 선택하고 확인하세요.</li>
    </>}
  </ol>;
}

export default function HomeShortcut(){
  const pathname = usePathname();
  const help = useRef<HTMLDialogElement>(null);
  const [installed, setInstalled] = useState(false);
  const [desktop, setDesktop] = useState(false);
  const [apple, setApple] = useState(false);
  const [available, setAvailable] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => { help.current?.close(); }, [pathname]);
  useEffect(() => {
    const ios = /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setApple(ios);
    setDesktop(!ios && !/Android|Mobi/i.test(navigator.userAgent));
    const standalone = window.matchMedia('(display-mode: standalone)');
    function sync() {
      const added = standalone.matches || (navigator as Navigator & {standalone?:boolean}).standalone || window.weekendInstalled;
      if (added) help.current?.close();
      setInstalled(Boolean(added));
      setAvailable(Boolean(window.weekendInstall));
    }
    sync();
    window.addEventListener('beforeinstallprompt', sync);
    window.addEventListener('appinstalled', sync);
    standalone.addEventListener?.('change', sync);
    return () => {
      window.removeEventListener('beforeinstallprompt', sync);
      window.removeEventListener('appinstalled', sync);
      standalone.removeEventListener?.('change', sync);
    };
  }, []);

  if (installed) return null;
  function showHelp() {
    setOpen(true);
    help.current?.showModal();
  }
  async function add() {
    const event = window.weekendInstall;
    if (!event) { showHelp(); return; }
    delete window.weekendInstall;
    setAvailable(false);
    help.current?.close();
    try {
      await event.prompt();
      if ((await event.userChoice).outcome === 'accepted') setInstalled(true);
    } catch { showHelp(); }
  }

  return <>
    <button type="button" onClick={add} aria-label="바로가기 만들기" aria-haspopup="dialog"
      className="home-shortcut ml-auto flex min-h-11 shrink-0 items-center text-xs font-bold text-blue-800 [&+dialog+a]:ml-0">
      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-blue-200 bg-blue-50 px-2 py-2 hover:bg-blue-100 sm:px-3 sm:text-[13px]">
        <svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 8h10M8 3v10"/></svg>
        <span>바로가기<span className="hidden sm:inline"> 만들기</span></span>
      </span>
    </button>
    <dialog ref={help} onClose={()=>setOpen(false)} aria-labelledby="shortcut-title"
      className="m-auto w-[min(92vw,370px)] break-keep rounded-2xl bg-white p-5 text-ink backdrop:bg-slate-900/40">
      <div className="flex items-center gap-3">
        {open && <img src="/weekend-type-180.png" width="48" height="48" alt="" className="rounded-xl"/>}
        <h2 id="shortcut-title" className="text-lg font-bold">휴대폰에 바로가기 만들기</h2>
      </div>
      {open && (available ?
        <button type="button" onClick={add} className="mt-4 min-h-11 w-full rounded-xl bg-brandblue font-bold text-white">홈 화면에 추가</button>
        : <>
          {desktop && <div className="mt-4 flex gap-1" role="group" aria-label="휴대폰 종류">
            {['안드로이드','아이폰'].map((label,i)=><button type="button" key={label} aria-pressed={apple===Boolean(i)}
              className="min-h-11 flex-1 rounded-xl bg-slate-100 text-sm font-bold aria-pressed:bg-brandblue aria-pressed:text-white"
              onClick={()=>setApple(Boolean(i))}>{label}</button>)}
          </div>}
          <Instructions apple={apple} desktop={desktop}/>
          {!desktop && pathname!=='/' && <p className="text-sm leading-6">첫 화면으로 바로 열려면 <Link className="font-bold text-blue-800 underline" href="/" onClick={()=>help.current?.close()}>홈으로 이동</Link>한 뒤 추가하세요.</p>}
        </>)}
      <button type="button" onClick={()=>help.current?.close()} className="mt-3 min-h-11 w-full rounded-xl bg-blue-50 font-bold text-blue-900">닫기</button>
    </dialog>
  </>;
}
