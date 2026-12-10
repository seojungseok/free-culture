'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import catalogue from '@/data/seasonal-shopping.json';
import {selectSeasonalProducts} from '@/lib/seasonal-shopping.mjs';
import {usePathname} from 'next/navigation';
import {affiliateTrack} from '@/lib/affiliate-track';
import {selectWinterOffers} from '@/lib/winter-market.mjs';
import {freshnessMs} from '@/lib/sharelink-policy.mjs';
import {useTossFeed} from './TossFeedProvider';
import styles from './TossWinterHero.module.css';

export type SeasonalHeroData={collections:{slug:string;title:string}[]};
const ROTATION_MS=4000;
// These IDs represent internal collections only, never provider product IDs.
const themeIds:Record<string,number>={'winter-warmers':900001,'winter-snacks':900002,'winter-drinks':900003,kimjang:900004};
function useHomeAdSelection(collections:SeasonalHeroData['collections']){
 const {feed,now}=useTossFeed();
 const [expiry,setExpiry]=useState(0);
 const time=Math.max(now,expiry);
 const products=selectWinterOffers(feed,time);
 const themes=collections.flatMap(({slug,title})=>{
  const collection=catalogue.collections.find(c=>c.slug===slug);
  if(!collection||!themeIds[slug]||!time)return [];
  const items=selectSeasonalProducts(feed,collection,catalogue.reviewedProducts,time);
  if(!items.length)return [];
  return [{id:themeIds[slug],slug,title,collection,items}];
 });
 const deadline=Math.min(...products.filter(p=>p.price!==null).map(p=>Math.min(Date.parse(feed.checkedAt)+freshnessMs,p.endAt?Date.parse(p.endAt):Infinity)),
  ...themes.flatMap(t=>t.items.map(p=>p.expiresAt)));
 useEffect(()=>{
  if(!Number.isFinite(deadline))return;
  const timer=setTimeout(()=>setExpiry(Date.now()),Math.max(0,deadline-Date.now()+1));return()=>clearTimeout(timer);
 },[deadline]);
 function isCurrent(id:number,priced:boolean){
  if(!priced)return true;
  const checked=Date.now();
  if(selectWinterOffers(feed,checked).some(product=>product.id===id&&product.price!==null))return true;
  setExpiry(checked);
  return false;
 }
 function isThemeCurrent(theme:typeof themes[number]){
  const checked=Date.now();
  const items=selectSeasonalProducts(feed,theme.collection,catalogue.reviewedProducts,checked);
  if(items.length)return true;
  setExpiry(checked);
  return false;
 }
 return {products,themes,isCurrent,isThemeCurrent};
}
const action='가격·혜택 알아보기';
function artwork(offer:ReturnType<typeof selectWinterOffers>[number],current:boolean){
 const Copy=current?'div':'span';
 return <>
  <Copy className={styles.copy}>
   <span className={styles.lead}>{offer.headline}</span>
   {current?<h2 className={styles.title}>{offer.punchline}</h2>:<span className={styles.title}>{offer.punchline}</span>}
   <span className={styles.cta}>{action}<span aria-hidden="true">›</span></span>
  </Copy>
  <span className={styles.visual}>
   <img className={styles.scene} draggable={false}
    src={'/ads/winter-pick/'+offer.art+'-480.webp'}
    srcSet={'/ads/winter-pick/'+offer.art+'-480.webp 480w, /ads/winter-pick/'+offer.art+'-960.webp 960w'}
    sizes={offer.wide?'(max-width:799px) 94vw, (max-width:1600px) 65vw, 1024px':'(max-width:799px) 58vw, (max-width:1600px) 40vw, 640px'}
    width={960} height={offer.wide?384:640} alt={current?offer.scene:''}
    loading={current?'eager':'lazy'} fetchPriority={current?'high':'low'} decoding="async"/>
  </span>
 </>;
}
export default function TossWinterHero({collections}:SeasonalHeroData){
 const selection=useHomeAdSelection(collections);
 const slides=selection.products;
 const page=usePathname()||'/';
 const [index,setIndex]=useState(0),[paused,setPaused]=useState(false),[interacting,setInteracting]=useState(false);
 const [visible,setVisible]=useState(false),[reduced,setReduced]=useState(true),[foreground,setForeground]=useState(true);
 const node=useRef<HTMLElement>(null),nav=useRef<HTMLElement>(null),seen=useRef(new Set<string>());
 const drag=useRef<{id:number;x:number;y:number}|null>(null),moved=useRef(false);
 const count=slides.length,position=count?((index%count)+count)%count:0;
 const active=slides[position],currentId=active?.id;
 const navKey=selection.themes.map(t=>t.id).join(',');
 const linkFocus=useRef(false);
 useEffect(()=>{
  if(linkFocus.current){
   node.current?.querySelector('a')?.focus({preventScroll:true});
   linkFocus.current=false;
  }
 },[index]);
 useEffect(()=>{
  const m=matchMedia('(prefers-reduced-motion: reduce)'),change=()=>setReduced(m.matches),visibility=()=>setForeground(!document.hidden);
  change();visibility();m.addEventListener('change',change);document.addEventListener('visibilitychange',visibility);
  return()=>{m.removeEventListener('change',change);document.removeEventListener('visibilitychange',visibility);};
 },[]);
 useEffect(()=>{
  if(!node.current||!count)return;
  const observer=new IntersectionObserver(entries=>setVisible(entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.5)),{threshold:.5});
  observer.observe(node.current);return()=>observer.disconnect();
 },[count]);
 useEffect(()=>{
  if(count<2||paused||interacting||!visible||reduced||!foreground)return;
  const timer=setTimeout(()=>setIndex(i=>i+1),ROTATION_MS);return()=>clearTimeout(timer);
 },[index,count,paused,interacting,visible,reduced,foreground]);
 useEffect(()=>{
  if(!currentId||!visible||!foreground)return;
  const key=page+'|hero|'+currentId;
  if(seen.current.has(key))return;
  seen.current.add(key);
  affiliateTrack('affiliate_impression','toss','home_product_hero',page,currentId);
 },[currentId,visible,foreground,page]);
 useEffect(()=>{
  if(!nav.current||!navKey||!foreground)return;
  const observer=new IntersectionObserver(entries=>{
   for(const entry of entries){
    if(document.hidden||!entry.isIntersecting||entry.intersectionRatio<.5)continue;
    const id=Number((entry.target as HTMLElement).dataset.themeId),key=page+'|nav|'+id;
    if(!id||seen.current.has(key))continue;
    seen.current.add(key);
    affiliateTrack('collection_impression','toss','home_theme_nav',page,id);
   }
  },{threshold:.5});
  nav.current.querySelectorAll('[data-theme-id]').forEach(link=>observer.observe(link));
  return()=>observer.disconnect();
 },[navKey,foreground,page]);
 return <div className={styles.wrap} data-seasonal-hero>
  {active&&<section ref={node} className={styles.hero} role="region" aria-roledescription="캐러셀" aria-label="토스쇼핑 겨울 추천 상품"
   onKeyDown={e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||count<2)return;
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    const delta=e.key==='Home'?-position:e.key==='End'?count-1-position:e.key==='ArrowLeft'?-1:1;
    e.preventDefault();
    if(!delta)return;
    linkFocus.current=(e.target as HTMLElement)?.tagName==='A';
    setIndex(index+delta);
   }}>
   <div className={styles.frame}>
    {/* Keep a spare card on either side so the first and last transitions also fill the viewport. */}
    {(count>1?[-2,-1,0,1,2]:[0]).map(offset=>{
     const offer=slides[(position+offset+count)%count];
     return <div className={styles.slide} key={index+offset} data-tone={offer.art} data-wide={offer.wide} data-offset={offset}
      inert={Math.abs(offset)>1}>
      {offset===0?<Link className={styles.bannerLink} href={active.href} prefetch={false}
       rel="sponsored noreferrer" draggable={false}
       aria-label={active.headline+' · '+active.punchline+' · '+action}
       onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))setInteracting(true);}}
       onBlur={()=>setInteracting(false)}
       onPointerDown={e=>{
        if(!e.isPrimary||e.button!==0)return;
        setInteracting(true);
        moved.current=false;drag.current={id:e.pointerId,x:e.clientX,y:e.clientY};
        e.currentTarget.setPointerCapture(e.pointerId);
       }}
       onPointerMove={e=>{
        const start=drag.current;
        if(start?.id===e.pointerId&&Math.abs(e.clientX-start.x)>8)moved.current=true;
       }}
       onPointerCancel={()=>{drag.current=null;moved.current=true;setInteracting(false);}}
       onLostPointerCapture={()=>{drag.current=null;setInteracting(false);}}
       onPointerUp={e=>{
        const start=drag.current;if(!start||start.id!==e.pointerId)return;
        drag.current=null;setInteracting(false);
        const dx=e.clientX-start.x,dy=e.clientY-start.y;
        if(Math.abs(dx)>8||Math.abs(dy)>8)moved.current=true;
        if(count>1&&Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))setIndex(index+(dx<0?1:-1));
       }}
       onClick={e=>{
        if(moved.current&&e.detail!==0){moved.current=false;e.preventDefault();return;}
        if(!selection.isCurrent(active.id,active.price!==null)){e.preventDefault();return;}
        affiliateTrack('affiliate_click','toss','home_product_hero',page,active.id);
       }}>
       {artwork(active,true)}
      </Link>:<button type="button" className={styles.preview} tabIndex={-1}
       aria-label={offer.headline+' 배너로 이동'} onClick={()=>setIndex(index+offset)}>
       {artwork(offer,false)}
      </button>}
     </div>;
    })}
    {count>1&&<>
     <button type="button" className={styles.arrow} data-prev aria-label="이전 상품" onClick={()=>setIndex(index-1)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 4-8 8 8 8"/></svg>
     </button>
     <button type="button" className={styles.arrow} data-next aria-label="다음 상품" onClick={()=>setIndex(index+1)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8"/></svg>
     </button>
     <div className={styles.controls}>
      <span aria-live={paused||reduced?'polite':'off'} aria-atomic="true"><b>{position+1}</b> / {count}</span>
      {!reduced&&<button type="button" data-playback-control aria-label={paused?'자동 재생 시작':'자동 재생 일시정지'} onClick={()=>setPaused(p=>!p)}>
       <svg viewBox="0 0 16 16" aria-hidden="true"><path d={paused?'M4 2v12l10-6z':'M3 2h3.5v12H3zM9.5 2H13v12H9.5z'}/></svg>
      </button>}
     </div>
    </>}
   </div>
  </section>}
  <div className={styles.footer}>
   <nav ref={nav} className={styles.collectionLinks} aria-label="상품 모음 바로가기">{selection.themes.map(t=><Link key={t.slug} data-theme-id={t.id} href={'/shopping/'+t.slug+'?src=nav'} prefetch={false}
    onClick={e=>{
     if(!selection.isThemeCurrent(t)){e.preventDefault();return;}
     affiliateTrack('collection_click','toss','home_theme_nav',page,t.id);
    }}>{t.title}</Link>)}</nav>
  </div>
  {active&&<p className={styles.disclosure}>[광고] 제휴 링크로 구매 시 수수료를 받습니다. · AI 연출</p>}
 </div>;
}
