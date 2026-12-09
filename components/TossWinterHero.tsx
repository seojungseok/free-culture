'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import catalogue from '@/data/seasonal-shopping.json';
import {selectSeasonalProducts} from '@/lib/seasonal-shopping.mjs';
import {usePathname} from 'next/navigation';
import {affiliateTrack} from '@/lib/affiliate-track';
import {homeProductAds,selectHomeProductAds,unitPriceFor} from '@/lib/home-product-ads.mjs';
import {freshnessMs} from '@/lib/sharelink-policy.mjs';
import {useTossFeed} from './TossFeedProvider';
import styles from './TossWinterHero.module.css';

export type SeasonalHeroData={collections:{slug:string;title:string}[]};
const won=new Intl.NumberFormat('ko-KR');
// These IDs represent internal collections only, never provider product IDs.
const themeIds:Record<string,number>={'winter-warmers':900001,'winter-snacks':900002,'winter-drinks':900003,kimjang:900004};
function useHomeAdSelection(collections:SeasonalHeroData['collections']){
 const {feed,now}=useTossFeed();
 const [expiry,setExpiry]=useState(0);
 const time=Math.max(now,expiry);
 const products=selectHomeProductAds(feed,time);
 const themes=collections.flatMap(({slug,title})=>{
  const collection=catalogue.collections.find(c=>c.slug===slug);
  const art=collection&&catalogue.campaigns.find(c=>c.key===collection.banner);
  if(!collection||!art||!themeIds[slug]||!time)return [];
  const items=selectSeasonalProducts(feed,collection,catalogue.reviewedProducts,time);
  if(!items.length)return [];
  return [{id:themeIds[slug],slug,title,collection,art,items}];
 });
 const deadline=Math.min(...products.map(p=>Math.min(Date.parse(feed.checkedAt)+freshnessMs,p.endAt?Date.parse(p.endAt):Infinity)),
  ...themes.flatMap(t=>t.items.map(p=>p.expiresAt)));
 useEffect(()=>{
  if(!Number.isFinite(deadline))return;
  const timer=setTimeout(()=>setExpiry(Date.now()),Math.max(0,deadline-Date.now()+1));return()=>clearTimeout(timer);
 },[deadline]);
 const reviewed=homeProductAds.map(ad=>({...ad,href:ad.reviewedHref,price:null}));
 function isCurrent(id:number,priced:boolean){
  if(!priced)return true;
  const checked=Date.now();
  if(selectHomeProductAds(feed,checked).some(product=>product.id===id))return true;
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
 return {products:products.length?products:reviewed,themes,isCurrent,isThemeCurrent};
}
export default function TossWinterHero({collections}:SeasonalHeroData){
 const selection=useHomeAdSelection(collections);
 const campaigns=selection.themes.filter(t=>t.slug!=='kimjang').sort((a,b)=>a.id-b.id);
 const slides:({product:typeof selection.products[number];theme?:never}|{theme:typeof campaigns[number];product?:never})[]=[];
 for(let i=0;i<Math.max(selection.products.length,campaigns.length);i++){
  if(selection.products[i])slides.push({product:selection.products[i]});
  if(campaigns[i])slides.push({theme:campaigns[i]});
 }
 const page=usePathname()||'/';
 const [index,setIndex]=useState(0),[paused,setPaused]=useState(false),[hover,setHover]=useState(false);
 const [visible,setVisible]=useState(false),[reduced,setReduced]=useState(true),[foreground,setForeground]=useState(true);
 const node=useRef<HTMLElement>(null),nav=useRef<HTMLElement>(null),seen=useRef(new Set<string>());
 const drag=useRef<{id:number;x:number;y:number}|null>(null),moved=useRef(false);
 const count=slides.length,position=count?index%count:0;
 const {product:active,theme}=slides[position];
 const currentId=active?.id??theme?.id;
 const heroPlacement=theme?'home_theme_hero':'home_product_hero';
 const navKey=selection.themes.map(t=>t.id).join(',');
 const cheapest=selection.products.length>1&&active?.price!=null&&active.price===selection.products[0]?.price;
 const action=cheapest?'추천 중 최저가 확인하기':'토스 가격 확인하기';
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
  if(count<2||paused||hover||!visible||reduced||!foreground)return;
  const timer=setInterval(()=>setIndex(i=>(i+1)%count),6500);return()=>clearInterval(timer);
 },[count,paused,hover,visible,reduced,foreground]);
 useEffect(()=>{
  if(!currentId||!visible||!foreground)return;
  const key=page+'|hero|'+currentId;
  if(seen.current.has(key))return;
  seen.current.add(key);
  affiliateTrack(heroPlacement==='home_theme_hero'?'collection_impression':'affiliate_impression','toss',heroPlacement,page,currentId);
 },[currentId,heroPlacement,visible,foreground,page]);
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
 function choose(next:number){setPaused(true);setIndex((next+count)%count);}
 return <div className={styles.wrap} data-seasonal-hero>
  {(active||theme)&&<section ref={node} className={styles.hero} data-tone={active?.tone??theme?.slug} role="region" aria-roledescription="캐러셀" aria-label="토스쇼핑 상품과 겨울 테마"
   onPointerEnter={e=>{if(e.pointerType==='mouse')setHover(true);}} onPointerLeave={()=>setHover(false)}
   onFocusCapture={()=>setPaused(true)}
   onKeyDown={e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||count<2)return;
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();choose(e.key==='Home'?0:e.key==='End'?count-1:index+(e.key==='ArrowLeft'?-1:1));
   }}>
   <Link className={styles.bannerLink} href={theme?'/shopping/'+theme.slug+'?src=hero':active.href} prefetch={false}
    rel={theme?undefined:'sponsored noreferrer'} draggable={false}
    aria-label={theme?theme.art.title+' · '+theme.title+' 상품 '+theme.items.length+'개 모아보기':active.name+(active.price!==null?' · '+won.format(active.price)+'원':'')+' · '+action}
    onPointerDown={e=>{
     if(!e.isPrimary||e.button!==0)return;
     moved.current=false;drag.current={id:e.pointerId,x:e.clientX,y:e.clientY};
     e.currentTarget.setPointerCapture(e.pointerId);
    }}
    onPointerMove={e=>{
     const start=drag.current;
     if(start?.id===e.pointerId&&Math.abs(e.clientX-start.x)>8){moved.current=true;setPaused(true);}
    }}
    onPointerCancel={()=>{drag.current=null;moved.current=true;}}
    onLostPointerCapture={()=>{drag.current=null;}}
    onPointerUp={e=>{
     const start=drag.current;if(!start||start.id!==e.pointerId)return;
     drag.current=null;
     const dx=e.clientX-start.x,dy=e.clientY-start.y;
     if(Math.abs(dx)>8||Math.abs(dy)>8)moved.current=true;
     if(count>1&&Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))choose(index+(dx<0?1:-1));
    }}
    onClick={e=>{
     if(moved.current&&e.detail!==0){moved.current=false;e.preventDefault();return;}
     if(theme){
      if(!selection.isThemeCurrent(theme)){e.preventDefault();return;}
      affiliateTrack('collection_click','toss','home_theme_hero',page,theme.id);
     }else{
      if(!selection.isCurrent(active.id,active.price!==null)){e.preventDefault();return;}
      affiliateTrack('affiliate_click','toss','home_product_hero',page,active.id);
     }
    }}>
    {theme?<div className={styles.themeMedia}>
     <picture><source media="(max-width:799px)" srcSet={theme.art.artMobile}/>
      <img className={styles.themeImage} src={theme.art.art} alt={theme.art.title} width={1760} height={320} decoding="async" draggable={false}/>
     </picture>
     <span className={styles.themeCta}>{theme.items.length}개 모아보기 →</span>
    </div>:<>
    <div className={styles.copy}><h2>{active.imageCopy}</h2><p className={styles.product}>{active.option}</p>
     <div className={styles.offer}>{active.price!==null&&<div className={styles.priceBlock}><strong>{won.format(active.price)}원</strong><small>{unitPriceFor(active)}</small></div>}<span className={styles.cta}>{action} →</span></div></div>
    <div className={styles.visual}><picture><source media="(max-width:599px)" srcSet={'/ads/home-products/'+active.id+'-plate-sm.webp'}/><img className={styles.scene} draggable={false} src={'/ads/home-products/'+active.id+'-plate.webp'} width={1200} height={480} alt={active.scene} loading="eager" fetchPriority="high" decoding="async"/></picture>
     </div>
    </>}
   </Link>
  </section>}
  <div className={styles.footer}>
   <nav ref={nav} className={styles.collectionLinks} aria-label="상품 모음 바로가기">{selection.themes.map(t=><Link key={t.slug} data-theme-id={t.id} href={'/shopping/'+t.slug+'?src=nav'} prefetch={false}
    onClick={e=>{
     if(!selection.isThemeCurrent(t)){e.preventDefault();return;}
     affiliateTrack('collection_click','toss','home_theme_nav',page,t.id);
    }}>{t.title}</Link>)}</nav>
   {count>1&&<div className={styles.controls} aria-label="상품 넘기기">
    <span aria-live={paused?'polite':'off'}>{position+1} / {count}</span>
    <button type="button" aria-label="이전 상품" onClick={()=>choose(index-1)}>‹</button><button type="button" aria-label="다음 상품" onClick={()=>choose(index+1)}>›</button>
    {!reduced&&<button type="button" data-playback-control aria-label={paused?'자동 재생 시작':'자동 재생 일시정지'} aria-pressed={paused} onClick={()=>setPaused(p=>!p)}>{paused?'▶':'Ⅱ'}</button>}
   </div>}
  </div>
  {(active||theme)&&<p className={styles.disclosure}>[광고] AI 연출 이미지 · 제휴 링크로 구매하면 수수료를 지급받습니다.</p>}
 </div>;
}
