'use client';

import Script from 'next/script';
import {useEffect,useRef} from 'react';

export default function InformationAd(){
  const client=process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
  const slot=process.env.NEXT_PUBLIC_ADSENSE_INFO_SLOT;
  const active=process.env.NEXT_PUBLIC_ADSENSE_INFO_ENABLED==='true'
    && !!client && /^ca-pub-\d{16}$/.test(client) && !!slot && /^\d{10}$/.test(slot);
  const unit=useRef<HTMLModElement>(null);
  useEffect(()=>{
    const el=unit.current;
    if(!active||!el)return;
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting)||!el.offsetWidth)return;
      observer.disconnect();
      if(el.hasAttribute('data-adsbygoogle-status')||el.dataset.requested)return;
      el.dataset.requested='1';
      const w=window as Window & {adsbygoogle?:object[]};
      try{(w.adsbygoogle??=[]).push({});}catch{/* Keep the article readable if ads are blocked. */}
    });
    observer.observe(el);
    return ()=>observer.disconnect();
  },[active]);
  if(!active)return null;
  return <aside aria-label="광고" data-nosnippet="" className="my-12 min-w-0 border-y border-line py-6">
    <Script strategy="afterInteractive" crossOrigin="anonymous" src={'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+client}/>
    <div className="mb-3 text-center text-xs text-ink-soft">광고</div>
    <ins ref={unit} className="adsbygoogle" style={{display:'block'}} data-ad-client={client} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true"/>
  </aside>;
}
