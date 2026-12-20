'use client';

import {useEffect, useId, useMemo, useRef, useState,type PointerEvent,type KeyboardEvent} from 'react';
import {usePathname} from 'next/navigation';
import {affiliateTrack} from '@/lib/affiliate-track';
import {useTossCardImpressions} from './useTossCardImpressions';
import {freshnessMs} from '@/lib/sharelink-policy.mjs';
import {latestFoodStock,selectFoodCards,selectTopDeals,topDealGroups,topDealGroup} from '@/lib/toss-top-deals.mjs';
import {useTossFeed} from './TossFeedProvider';
import styles from './TossTopDeals.module.css';
import initialFoodStock from '@/data/home-food-stock.json';
import homeFoodLinks from '@/data/home-food-links.json';
import {isShoppingArticle} from '@/lib/article-products.mjs';
// Only use approved catalogue items. For example, 생수제비 must never match 생수.
const recipeProducts=[
 ['즉석밥',135279271,'햇반 윤기가득 쌀밥'],['식빵',1923969451,'통밀식빵'],
 ['식빵',2650820761,'통밀식빵'],['고구마',2181746213,'꿀밤고구마'],
 ['생수',187425049,'동원샘물 생수'],['조리용 생수',187425049,'동원샘물 생수']
] as const;
const priceFormat=new Intl.NumberFormat('ko-KR');
const deadlineFormat=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});

export default function TossTopDeals(props:{ingredients?:string[];menu?:string;contained?:boolean;compact?:boolean}) {
 const page=usePathname()||'/';
 const article=isShoppingArticle(page);
 const {contained=false,compact=false}=props;
 const placement=article?'article':'food_deal_rail';
 const meals=/^\/(camping|weekend-prep|food)(?:\/|$)/.test(page);
 const visit=/^\/(?:food|places)\/spot\//.test(page);
 const [title,setTitle]=useState('');
 useEffect(()=>{setTitle(article?document.querySelector('h1')?.textContent||'':'');},[article,page]);
 const dealHeading=visit?'나들이 먹거리 하루특가':article?(meals?'식사 준비 하루특가':'나들이 먹거리 하루특가'):'오늘의 먹거리 특가';
 const {feed,now}=useTossFeed();
 const [expiryClock,setExpiryClock]=useState(0);
 const [group,setGroup]=useState('all');
 const railId=useId();
 const strip=useRef<HTMLDivElement>(null);
 const drag=useRef<{pointerId:number;x:number;y:number;left:number;moved:boolean}|null>(null);
 const suppressClick=useRef(false);
 const effectiveNow=Math.max(now,expiryClock);
 const eligible=useMemo(()=>effectiveNow>0?selectTopDeals(feed,effectiveNow,{isHome:page==='/'}):[],[feed,effectiveNow,page]);
 // The server has already excluded future snapshots from the initial feed.
 const stock=latestFoodStock(initialFoodStock,feed.foodStock,effectiveNow||Infinity);
 const stockAge=effectiveNow-Date.parse(stock.checkedAt);
 const priceCurrent=stockAge>=0&&stockAge<freshnessMs;
 const campMenu=/^\/camping(?:$|\/)/.test(page);
 const context=[props.menu,title].filter(Boolean).join(" ");
 const relevant=useMemo(()=>{
  const names=props.ingredients;
  const matches=(p:{id:number;name:string})=>!names||recipeProducts.some(([label,id,word])=>
    names.includes(label)&&p.id===id&&p.name.includes(word));
  const cards=selectFoodCards(eligible.filter(matches),homeFoodLinks.filter(matches),stock,{page,article,title:context,meals,products:feed.products});
  return names?cards.slice(0,3):cards;
 },[eligible,article,meals,context,page,stock,feed.products,props.ingredients]);
 const regularHeading=props.menu?'집에서 즐길 먹거리':visit?'나들이에 챙길 먹거리':campMenu?'캠핑 식사 준비':article&&/숙소|숙박|리조트|호텔|펜션|1박|스키장|콘도/.test(title)?'숙소에서 먹기 좋은 간식과 아침거리':meals?'주말 식사 준비':'주말 나들이 먹거리';
 const heading=props.ingredients?'여러 끼 준비할 때 비교할 묶음 상품':relevant.some(p=>!p.deal)?regularHeading:dealHeading;
 const groups=topDealGroups.filter(g=>g.id==='all'||relevant.some(p=>topDealGroup(p)===g.id));
 const activeGroup=(!article||visit)&&groups.some(g=>g.id===group)?group:'all';
 const matching=useMemo(()=>activeGroup==='all'?relevant:relevant.filter(p=>topDealGroup(p)===activeGroup),[relevant,activeGroup]);
 const shown=useMemo(()=>compact&&!article?matching.slice(0,4):matching,[compact,article,matching]);
 const overflow=shown.length>4?'many':shown.length>2?'medium':'few';

 useEffect(()=>{drag.current=null;suppressClick.current=false;strip.current?.removeAttribute('data-dragging');strip.current?.scrollTo({left:0,behavior:'auto'});},[activeGroup,page]);

 function startDrag(event:PointerEvent<HTMLDivElement>){
  suppressClick.current=false;
  if(event.pointerType!=='mouse'||event.button!==0||!event.isPrimary||event.currentTarget.scrollWidth<=event.currentTarget.clientWidth)return;
  drag.current={pointerId:event.pointerId,x:event.clientX,y:event.clientY,left:event.currentTarget.scrollLeft,moved:false};
 }
 function moveDrag(event:PointerEvent<HTMLDivElement>){
  const state=drag.current;if(!state||state.pointerId!==event.pointerId)return;
  if((event.buttons&1)===0){finishDrag(event);return;}
  const dx=event.clientX-state.x,dy=event.clientY-state.y;
  if(!state.moved){
   if(Math.abs(dx)<8&&Math.abs(dy)<8)return;
   if(Math.abs(dy)>Math.abs(dx)){drag.current=null;suppressClick.current=true;return;}
   state.moved=true;event.currentTarget.dataset.dragging='true';event.currentTarget.setPointerCapture(event.pointerId);
  }
  event.preventDefault();event.currentTarget.scrollLeft=state.left-dx;
 }
 function finishDrag(event:PointerEvent<HTMLDivElement>){
  const state=drag.current;if(!state||state.pointerId!==event.pointerId)return;
  drag.current=null;suppressClick.current=state.moved;event.currentTarget.removeAttribute('data-dragging');
  if(event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.releasePointerCapture(event.pointerId);
 }
 function moveWithKeyboard(event:KeyboardEvent<HTMLDivElement>){
  if(event.target!==event.currentTarget||event.altKey||event.ctrlKey||event.metaKey||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  const node=event.currentTarget,card=node.querySelector<HTMLElement>('[data-product]');if(!card)return;
  event.preventDefault();
  const step=card.getBoundingClientRect().width+parseFloat(getComputedStyle(node).columnGap||'0'),behavior=window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
  if(event.key==='Home'||event.key==='End')node.scrollTo({left:event.key==='Home'?0:node.scrollWidth,behavior});
  else node.scrollBy({left:(event.key==='ArrowRight'?1:-1)*step,behavior});
 }

 // Recheck at the exact deal or feed expiry, even between the shared clock ticks.
 useEffect(()=>{
  if(!eligible.length)return;
  const deadlines=[Date.parse(feed.checkedAt)+freshnessMs,...eligible.map(p=>Date.parse(p.endAt!))];
  const delay=Math.max(0,Math.min(...deadlines)-Date.now()+5);
  const timer=setTimeout(()=>setExpiryClock(Date.now()),Math.min(delay,2147483647));
  return()=>clearTimeout(timer);
 },[eligible,feed.checkedAt]);

 useTossCardImpressions(strip,shown,page,placement);

 if(!shown.length)return article?<span hidden data-article-deal-slot=""/>:null;
 return <section className={`${styles.wrap} ${contained?styles.contained:''} ${compact?styles.compact:''} ${page.startsWith('/game')?styles.game:''}`} data-nosnippet="" data-visit-deals={visit?"":undefined} data-article-products={article?"":undefined} aria-label={heading}>
   <div className={styles.heading}><h2>{heading}</h2><span className={styles.count} role="status" aria-live="polite">{article?'토스쇼핑':groups.find(g=>g.id===activeGroup)?.label} · {shown.length}개</span></div>
   {(!article||visit)&&!compact&&groups.length>2&&<div className={styles.filters} role="group" aria-label="먹거리 종류">{groups.map(g=><button type="button" key={g.id} aria-pressed={activeGroup===g.id} aria-controls={railId} onClick={()=>setGroup(g.id)}>{g.label}</button>)}</div>}
   <p className={styles.disclosure}>[광고] 토스쇼핑 쉐어링크 활동으로, 링크 구매 시 수수료를 지급받습니다.{props.menu&&' 음식점 메뉴와 별개로 판매되는 상품입니다.'}</p>
   <div id={railId} ref={strip} className={styles.rail} role="region" aria-label={`${groups.find(g=>g.id===activeGroup)?.label} 상품 ${shown.length}개`} aria-describedby={railId+'-hint'} tabIndex={0} data-overflow={overflow} onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={finishDrag} onPointerCancel={finishDrag} onLostPointerCapture={finishDrag} onDragStart={event=>event.preventDefault()} onKeyDown={moveWithKeyboard} onClickCapture={event=>{if(suppressClick.current){suppressClick.current=false;if(event.detail>0){event.preventDefault();event.stopPropagation();}}}}>
    {shown.map(p=><article className={styles.card} data-product={p.id} key={p.id}>
     <a href={p.href} target="_blank" rel="sponsored noopener noreferrer" draggable={false} onClick={event=>{
       const clickedAt=Date.now();
       if(p.deal&&!selectTopDeals(feed,clickedAt).some(item=>item.id===p.id)){event.preventDefault();setExpiryClock(clickedAt);return;}
       affiliateTrack('affiliate_click','toss',placement,page,p.id);
      }} aria-label={`${p.name}, ${p.deal||priceCurrent?'확인 가격':deadlineFormat.format(new Date(stock.checkedAt))+' 조회 당시 가격'} ${priceFormat.format(p.deal?.price ?? p.regularPrice ?? 0)}원, ${p.deal?p.deal.discountRate+'% 할인, '+deadlineFormat.format(new Date(p.deal.endAt!))+' 종료, 마감 전 특가 확인하기':'상품 자세히 보기'} (새 창)`}>
      <img src={p.image} alt="" width={240} height={180} loading="lazy" decoding="async" draggable={false} />
      <h3 title={p.name}>{p.name}</h3>
      {p.deal&&<><p className={styles.price}><span>{p.deal.discountRate}% </span><strong>{priceFormat.format(p.deal.price)}원</strong></p><p className={styles.end}><time dateTime={p.deal.endAt}>{deadlineFormat.format(new Date(p.deal.endAt!))}</time> 특가 종료</p></>}
      {p.regularPrice!==null&&<><p className={styles.price}><strong>{priceFormat.format(p.regularPrice)}원</strong></p><p className={styles.end}><time dateTime={stock.checkedAt}>{deadlineFormat.format(new Date(stock.checkedAt))}</time> {priceCurrent?'확인':'조회 당시 가격'}</p></>}
      <span className={styles.cta} data-deal={!!p.deal}>{p.deal?'마감 전 특가 확인하기':'상품 자세히 보기'} <span aria-hidden="true">↗</span></span>
     </a>
    </article>)}
   </div>
   <p id={railId+'-hint'} className={styles.swipeHint} data-overflow={overflow}>좌우로 밀어 더 보기 · PC에서는 마우스로 끌거나 방향키를 사용하세요.</p>
 </section>;
}
