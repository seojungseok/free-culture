'use client';
import Image from 'next/image';
import {useEffect,useState} from 'react';
import type {PrepChecklistItem} from '@/lib/weekend-prep/types';
import {reviewedPrepAffiliate, prepPackLabel} from '@/lib/prep-affiliate';
import PrepAffiliateLink from './PrepAffiliateLink';

export default function PrepChecklist({slug,items,dishName,kind='cooking',note}:{note?:{ingredient:string;choice:string};slug:string;items:PrepChecklistItem[];dishName:string;kind?:'cooking'|'supplies'}){
 const storageKey=`prep-checklist:${slug}`;
 const [selection,setSelection]=useState<{key:string;ids:Set<string>}>({key:'',ids:new Set()});
 const [missingOnly,setMissingOnly]=useState(false);
 const checked=selection.key===storageKey?selection.ids:new Set<string>();
 useEffect(()=>{
  let ids:string[]=[];
  try{const saved=JSON.parse(localStorage.getItem(storageKey)||'[]');if(Array.isArray(saved))ids=saved.filter((id:unknown):id is string=>typeof id==='string'&&items.some(item=>item.id===id));}catch{}
  setSelection({key:storageKey,ids:new Set(ids)});setMissingOnly(false);
 },[storageKey,items]);
 useEffect(()=>{if(selection.key===storageKey)try{localStorage.setItem(storageKey,JSON.stringify([...selection.ids]));}catch{}},[selection,storageKey]);
 const toggle=(id:string)=>setSelection(current=>{const ids=new Set(current.key===storageKey?current.ids:[]);ids.has(id)?ids.delete(id):ids.add(id);return {key:storageKey,ids};});
 const remaining=items.filter(item=>!checked.has(item.id));
 const feature=note&&remaining.find(item=>item.label===note.ingredient);
 const featured=feature&&reviewedPrepAffiliate(feature);
 const picture=featured?.image;
 return <>
 {feature&&featured&&picture&&/^\/prep-products\/\d+\.webp$/.test(picture)&&
   <PrepAffiliateLink slug={slug} href={featured.url} placement="prep_product_list" className="cook-pick" label={feature.label+' 가격·옵션 확인하기 (새 창)'}>
     <Image src={picture} unoptimized width={88} height={88} alt={feature.label+' 상품 사진'}/>
     <span className="cook-pick-copy"><span>제휴 상품</span><strong>{feature.label}</strong>
     <span>{note?.choice}</span></span>
     <span className="cook-price">가격·옵션 확인하기 ↗</span>
   </PrepAffiliateLink>}
 <section id="prep-checklist"  className="prep-checklist" aria-labelledby="prep-checklist-title">
  <div className="prep-checklist-head"><h2 id="prep-checklist-title">{kind==='cooking'?`${dishName} 재료 장보기`:'본문에서 소개한 상품'}</h2></div>
  <p className="prep-checklist-intro">{kind==='cooking'?'챙긴 재료는 체크하세요. ‘없는 것만 보기’를 누르면 살 것만 남아요. 선택 재료와 대체품은 필요한 것만 고르세요.':'집에 있는 것은 체크하세요. 없는 것만 구매하면 돼요.'}</p>
  <div className="prep-checklist-toolbar"><p className="prep-checklist-count" role="status">준비 완료 {checked.size}개 · 필요한 것 {remaining.length}개</p><div><button type="button" aria-pressed={missingOnly} onClick={()=>setMissingOnly(value=>!value)}>{missingOnly?'전체 보기':'없는 것만 보기'}</button><button type="button" disabled={!checked.size} onClick={()=>setSelection({key:storageKey,ids:new Set()})}>체크 초기화</button></div></div>
  {missingOnly&&!remaining.length&&<p className="prep-checklist-complete">모두 준비했어요. 이제 요리를 시작해 보세요!</p>}
  <ul className="prep-simple-items">{(missingOnly?remaining:items).map(item=>{
   const product=reviewedPrepAffiliate(item);
   const ready=checked.has(item.id);
   const pack = product && prepPackLabel(product.productName);
   return <li key={item.id} className={ready?'is-checked':undefined}>
    <div className="prep-have">
     <input id={storageKey+item.id} aria-label={item.label+' 집에 있음'} type="checkbox" checked={ready} disabled={selection.key!==storageKey} onChange={()=>toggle(item.id)}/>
     <span className="prep-ingredient-copy">
      <strong>{product ? <PrepAffiliateLink href={product.url} slug={slug} placement="prep_checklist" className="prep-ingredient-link" label={item.label+' 가격 보기 (새 창)'}>{item.label}</PrepAffiliateLink> : <label htmlFor={storageKey+item.id}>{item.label}</label>}</strong>
      {item.quantity && <span className="prep-ingredient-quantity">{kind==='cooking'?'레시피 분량':'필요한 양'} · {item.quantity}</span>}
      {item.quantity && item.role && <span className="prep-ingredient-role">{item.role}</span>}
      <span className="sr-only"> 집에 있음</span>
     </span>
    </div>
    {ready ? <span className="prep-done">준비 완료</span> : product && <div className="prep-buy-option">
     {pack && <span>판매 포장 · {pack}</span>}
     <PrepAffiliateLink href={product.url} slug={slug} placement="prep_checklist" className="prep-order"
      label={item.label + ' 가격 보기 (새 창)'}>가격 보기 <span aria-hidden="true">↗</span></PrepAffiliateLink>
    </div>}
   </li>;
  })}</ul>
 </section></>;
}
