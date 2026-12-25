import {getPlaygroundCandidates} from '@/lib/playgroundData';
import {SIDO_SLUG} from '@/lib/classify';
import {foodAreas,getAllRestaurants,type Restaurant} from '@/lib/food';
import {getAllEvents} from '@/lib/data';
import {distanceKm,distanceLabel,foodTypeLabel} from '@/lib/nearby';
import {todayYmd} from '@/lib/dates';
import ChoiceTabs from './ChoiceTabs';
import Link from 'next/link';

type Point={id:string;name:string;x:number;y:number;group:'음식점'|'놀이터';href?:string;menu?:string;category?:string};
const areas=new Set(foodAreas());
const grid=new Map<string,Point[]>();
const cell=(n:number)=>Math.floor(n*20);
function store(p:Point){
 if(!p.x||!p.y)return;
 const key=cell(p.x)+','+cell(p.y);
 const bucket=grid.get(key)??[];
 bucket.push(p);grid.set(key,bucket);
}
for(const r of getAllRestaurants())store({group:'음식점',id:'food:'+r.id,name:r.title,x:Number(r.mapx),y:Number(r.mapy),href:'/food/spot/'+r.id,category:foodTypeLabel(r),menu:r.menu});
for(const p of getPlaygroundCandidates())store({group:'놀이터',id:'play:'+p.id,name:p.name,x:Number(p.longitude),y:Number(p.latitude)});

export default function LocalChoices({origin,exclude,foodLinks=[]}:{foodLinks?:(Restaurant & {dist:number})[];origin:{area?:string;mapx?:string;mapy?:string};exclude:string}){
 const x=Number(origin.mapx),y=Number(origin.mapy);
 if(!(x>=124&&x<132&&y>=33&&y<39))return null;
 const day=todayYmd();
 const area=origin.area;
 const slug=area && areas.has(area) && (SIDO_SLUG as Record<string,string>)[area];
 const groups=new Map<string,Map<string,{name:string;km:number;href?:string;menu?:string;category?:string}>>();
 function add(group:string,id:string,name:string,px:number,py:number,href?:string,menu?:string,category?:string){
  if(id===exclude||!name||Math.abs(x-px)>.04||Math.abs(y-py)>.03)return;
  const km=distanceKm(origin,{mapx:String(px),mapy:String(py)});
  if(!(km<=3))return;
  const list=groups.get(group)??new Map();
  list.set(id,{name,km,href,menu,category});groups.set(group,list);
 }
 for(let i=cell(x)-1;i<=cell(x)+1;i++)for(let j=cell(y)-1;j<=cell(y)+1;j++){
  for(const p of grid.get(i+','+j)??[])add(p.group,p.id,p.name,p.x,p.y,p.href,p.menu,p.category);
 }
 for(const e of getAllEvents()){
  if(!e.addressConflict&&e.startDate<=day&&day<=e.endDate)
   add('행사','event:'+e.id,e.title,Number(e.gpsX),Number(e.gpsY),'/event/'+e.id);
 }
 const choices=['음식점','놀이터','행사'].flatMap(name=>{
   const items=groups.get(name);
   if(!items)return [];
   const nearest=[...items.entries()].sort((a,b)=>a[1].km-b[1].km).slice(0,3);
   return [{name,count:items.size,nearest}];
 });
 const more=foodLinks.filter(r=>!choices.some(g=>g.nearest.some(([id])=>id==='food:'+r.id)));
 if(!choices.length && !more.length)return null;
 return <aside className="my-6 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4" aria-label="주변 추천">
   <div className="mb-3 flex items-center justify-between gap-2">
     <h2 className="text-[17px] font-extrabold text-slate-900">주변에서 함께 갈 곳</h2>
     {!!choices.length && <span className="text-xs font-semibold text-teal-800">반경 3km</span>}
   </div>
   {!!choices.length && <ChoiceTabs groups={choices.map(({name,count,nearest})=>({name,count,content:
     <ol className="divide-y divide-slate-100">{nearest.map(([id,item])=><li key={id}><ChoiceRow {...item}/></li>)}</ol>
   }))}/>}
   {!!more.length && <details className="border-t border-slate-100" open={!choices.length}>
     <summary className="cursor-pointer py-3 text-sm font-bold text-slate-700">같은 지역 음식점 더보기 ({more.length})</summary>
     {more.map(r=><ChoiceRow key={r.id} name={r.title} href={'/food/spot/'+r.id} km={r.dist} category={foodTypeLabel(r)} menu={r.menu}/>)}
   </details>}
   {slug && <Link href={'/food/'+slug} prefetch={false} className="my-1 flex min-h-11 items-center justify-between rounded-lg bg-teal-50 px-3 text-sm font-bold text-teal-800 hover:bg-teal-100">
     {area} 음식점 더보기 <span aria-hidden="true">→</span>
   </Link>}
   <p className="pt-1 text-xs leading-5 text-slate-600">
     {choices.length>0 && '가까운 순 최대 3곳 · '}직선거리 기준
     {groups.has('행사') && ' · '+Number(day.slice(4,6))+'/'+Number(day.slice(6))+' 기준 행사'}
   </p>
 </aside>;
}

function ChoiceRow({name,km,category,menu,href}:{name:string;km:number;category?:string;menu?:string;href?:string}){
 const row="flex min-h-12 items-center justify-between gap-2 px-1 py-2.5";
 const detail=[category,menu && '대표 메뉴 · '+menu].filter(Boolean).join('  /  ');
 const body=<>
   <span className="min-w-0 break-words text-sm font-bold text-slate-900">
     {name}
     {detail && <span className="mt-0.5 block text-xs font-normal leading-5 text-slate-600">{detail}</span>}
   </span>
   <span className="flex shrink-0 items-center gap-2">
     <span className="rounded-full bg-teal-50 px-2 py-1 text-xs font-semibold tabular-nums text-teal-800">{km<.05?'50m 이내':km>=.975&&km<1?'약 1km':distanceLabel(km)}</span>
     {href && <span aria-hidden="true" className="text-lg text-slate-500">›</span>}
   </span>
 </>;
 return href?<Link prefetch={false} href={href} className={row+" rounded-lg hover:bg-slate-50"}>{body}</Link>:<div className={row}>{body}</div>;
}
