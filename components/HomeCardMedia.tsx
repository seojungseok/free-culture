'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';

// Native lazy loading can request several full-resolution rows below the fold.
// The card reserves the image area even before its original photo is requested.
export default function HomeCardMedia({defer,children}:{defer:boolean;children:ReactNode}){
 const marker=useRef<HTMLSpanElement>(null);
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  if(!defer)return;
  const frame=marker.current?.parentElement;
  if(!frame||!('IntersectionObserver' in window)){setReady(true);return;}
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting)){
    observer.disconnect();
    setReady(true);
   }
  },{rootMargin:'260px 0px'});
  observer.observe(frame);
  return ()=>observer.disconnect();
 },[defer]);
 if(!defer||ready)return <>{children}</>;
 return <><span hidden ref={marker}/><noscript>{children}</noscript></>;
}
