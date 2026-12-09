'use client';

import {useEffect,useRef,type RefObject} from 'react';
import {affiliateTrack} from '@/lib/affiliate-track';

// A frame hidden by a tab switch can have stale intersection entries. Observe
// again on return, keeping the first real view per product and placement.
export function useTossCardImpressions(
 container:RefObject<HTMLElement|null>, cards:readonly {id:number}[],
 page:string, placement:string, currentPlacement?:()=>string,
){
 const seen=useRef(new Set<string>());
 const cardIds=cards.map(card=>card.id).join(',');
 useEffect(()=>{
  const node=container.current;
  if(!node||!cardIds||typeof IntersectionObserver==='undefined')return;
  let observer:IntersectionObserver|null=null;
  function disconnect(){observer?.disconnect();observer=null;}
  const refresh=()=>{
   disconnect();
   if(document.visibilityState!=='visible')return;
   const active=new IntersectionObserver(entries=>{
    if(observer!==active||document.visibilityState!=='visible')return;
    if(window.location.pathname!==page||(currentPlacement&&currentPlacement()!==placement))return;
    for(const entry of entries){
     if(!entry.isIntersecting||entry.intersectionRatio<0.5||!node.contains(entry.target))continue;
     if(entry.boundingClientRect.width<=0||entry.boundingClientRect.height<=0)continue;
     const id=Number((entry.target as HTMLElement).dataset.product);
     if(!Number.isSafeInteger(id)||id<=0)continue;
     const key=page+':'+placement+':'+id;
     if(!seen.current.has(key)){
      seen.current.add(key);
      affiliateTrack('affiliate_impression','toss',placement,page,id);
     }
     active.unobserve(entry.target);
    }
   },{threshold:0.5});
   observer=active;
   node.querySelectorAll('[data-product]').forEach(card=>active.observe(card));
  };
  refresh();
  document.addEventListener('visibilitychange',refresh);
  return()=>{document.removeEventListener('visibilitychange',refresh);disconnect();};
 },[container,cardIds,page,placement,currentPlacement]);
}
