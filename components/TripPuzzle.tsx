'use client';
import {useEffect,useState} from 'react';
const photos=['126509','987810','2611140','264512','127078','overnight-125534'];
const names=['덕수궁','동백섬','청라언덕','차이나타운','양림동','전등사'];
const icons=['🧤','🧣','🔦','🥾','🧢','📷'];
const pick=()=>Math.floor(Math.random()*icons.length);
function shuffle(){
 const deck=photos.flatMap((_,i)=>[i,i]);
 for(let i=deck.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [deck[i],deck[j]]=[deck[j],deck[i]];
 }
 return deck;
}
export default function TripPuzzle({mode}:{mode:'slot'|'russian'}){
 const pairs=mode==='slot',key='trip-score-'+mode;
 const [best,setBest]=useState(0);
 const [phase,setPhase]=useState<'idle'|'show'|'play'|'done'>('idle');
 const [deck,setDeck]=useState<number[]>([]);
 const [open,setOpen]=useState<number[]>([]);
 const [found,setFound]=useState<number[]>([]);
 const [moves,setMoves]=useState(0);
 const [lit,setLit]=useState(-1);
 useEffect(()=>{try{setBest(Number(localStorage.getItem(key))||0);}catch{}},[key]);
 useEffect(()=>{
  if(phase!=='show')return;
  const timers:number[]=[];
  const pace=Math.max(450,850-deck.length*30);
  deck.forEach((id,i)=>{
   timers.push(window.setTimeout(()=>setLit(id),400+i*pace));
   timers.push(window.setTimeout(()=>setLit(-1),400+i*pace+pace*.72));
  });
  timers.push(window.setTimeout(()=>setPhase('play'),400+deck.length*pace));
  return ()=>timers.forEach(clearTimeout);
 },[phase,deck]);
 useEffect(()=>{
  if(!pairs||open.length!==2)return;
  const id=setTimeout(()=>setOpen([]),750);
  return ()=>clearTimeout(id);
 },[open,pairs]);
 function start(){
  setDeck(pairs?shuffle():[pick(),pick()]);setOpen([]);setFound([]);setLit(-1);setMoves(0);setPhase(pairs?'play':'show');
 }
 function record(score:number){
  if(!best||(pairs?score<best:score>best)){
   setBest(score);try{localStorage.setItem(key,String(score));}catch{}
  }
 }
 function flip(i:number){
  if(phase!=='play')return;
  if(!pairs){
   if(deck[open.length]!==i){setPhase('done');return;}
   if(open.length+1===deck.length){
    record(moves+1);setMoves(moves+1);setOpen([]);setDeck([...deck,pick()]);setPhase('show');
   }else setOpen([...open,i]);
   return;
  }
  if(open.length===2||open.includes(i)||found.includes(i))return;
  if(!open.length){setOpen([i]);return;}
  setMoves(moves+1);
  if(deck[open[0]]===deck[i]){
   setFound([...found,open[0],i]);setOpen([]);
   if(found.length+2===deck.length){record(moves+1);setPhase('done');}
  }else setOpen([...open,i]);
 }
 return <section className="mt-6">
  <div className="flex justify-between font-bold text-teal-200"><span role="status">{phase==='idle'?'준비되셨나요?':phase==='show'?'순서를 기억하세요':phase==='done'?pairs?'모두 찾았어요!':'도전 종료':pairs?'짝을 찾아보세요':'따라 누르세요'}</span><span>최고 {best||'–'}{pairs?'회':'단계'}</span></div>
  {phase!=='idle'&&<>
   <p className="my-3">{pairs?moves+'회 시도 · '+found.length/2+' / 6쌍':moves+'단계 성공 · '+open.length+' / '+deck.length+'개'}</p>
   <div className="grid grid-cols-3 gap-2">{(pairs?deck:icons.map((_,i)=>i)).map((id,i)=>{
    const face=open.includes(i)||found.includes(i);
    return <button type="button" key={i} onClick={()=>flip(i)} disabled={phase!=='play'||(pairs&&(face||open.length===2))}
      aria-label={pairs?face?names[id]:String(i+1)+'번 카드':icons[id]}
      className={'relative aspect-square overflow-hidden rounded-xl text-3xl font-black active:scale-95 '+(!pairs&&lit===i?'bg-amber-300 ring-4 ring-white':'bg-slate-700')}>
     {pairs?face?<><img className="h-full w-full object-cover" alt="" src={'/winter-photos/'+photos[id]+(id===5?'-20261107':'-20261106')+'.webp'}/><span className="absolute inset-x-0 bottom-0 bg-black/70 py-1 text-xs">{names[id]}</span></>:i+1:icons[id]}
    </button>;
   })}</div>
  </>}
  <button className="mt-5 w-full rounded-xl bg-teal-300 p-4 font-bold text-slate-950" onClick={start}>{phase==='idle'?'시작하기':'다시 하기'}</button>
  {pairs&&<small className="mt-3 block text-slate-400">사진 한국관광공사 TourAPI · 덕수궁 한국관광공사 이범수</small>}
 </section>;
}
