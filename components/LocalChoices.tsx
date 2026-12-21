import {getPlaygroundCandidates} from '@/lib/playgroundData';
import {getAllRestaurants} from '@/lib/food';
import {getAllEvents} from '@/lib/data';
import {distanceKm,distanceLabel} from '@/lib/nearby';
import {todayYmd} from '@/lib/dates';
import Link from 'next/link';

type Point={id:string;name:string;x:number;y:number;group:'음식점'|'놀이터';href?:string;menu?:string};
const grid=new Map<string,Point[]>();
const cell=(n:number)=>Math.floor(n*20);
function store(p:Point){
 if(!p.x||!p.y)return;
 const key=cell(p.x)+','+cell(p.y);
 const bucket=grid.get(key)??[];
 bucket.push(p);grid.set(key,bucket);
}
for(const r of getAllRestaurants())store({group:'음식점',id:'food:'+r.id,name:r.title,x:Number(r.mapx),y:Number(r.mapy),href:'/food/spot/'+r.id,menu:r.menu});
for(const p of getPlaygroundCandidates())store({group:'놀이터',id:'play:'+p.id,name:p.name,x:Number(p.longitude),y:Number(p.latitude)});

export default function LocalChoices({origin,exclude}:{origin:{mapx?:string;mapy?:string};exclude:string}){
 const x=Number(origin.mapx),y=Number(origin.mapy);
 if(!(x>=124&&x<132&&y>=33&&y<39))return null;
 const day=todayYmd();
 const groups=new Map<string,Map<string,{name:string;km:number;href?:string;menu?:string}>>();
 function add(group:string,id:string,name:string,px:number,py:number,href?:string,menu?:string){
  if(id===exclude||!name||Math.abs(x-px)>.04||Math.abs(y-py)>.03)return;
  const km=distanceKm(origin,{mapx:String(px),mapy:String(py)});
  if(!(km<=3))return;
  const list=groups.get(group)??new Map();
  list.set(id,{name,km,href,menu});groups.set(group,list);
 }
 for(let i=cell(x)-1;i<=cell(x)+1;i++)for(let j=cell(y)-1;j<=cell(y)+1;j++){
  for(const p of grid.get(i+','+j)??[])add(p.group,p.id,p.name,p.x,p.y,p.href,p.menu);
 }
 for(const e of getAllEvents()){
  if(!e.addressConflict&&e.startDate<=day&&day<=e.endDate)
   add('행사','event:'+e.id,e.title,Number(e.gpsX),Number(e.gpsY),'/event/'+e.id);
 }
 if(!groups.size)return null;
 return <aside className="my-5 rounded-2xl border border-teal-100 bg-teal-50/60 p-4 text-sm">
  <h2 className="mb-2 text-base font-bold text-teal-950">반경 3km 안에서 함께 갈 곳</h2>
  {[...groups].map(([group,items])=>{
   const nearest=[...items.entries()].sort((a,b)=>a[1].km-b[1].km).slice(0,3);
   return <section key={group} className="border-t border-teal-100 py-2">
    <h3 className="font-bold">{group} {items.size}{group==='행사'?'건':'곳'}</h3>
    <ol>{nearest.map(([id,item])=><li key={id} className="flex min-h-11 items-center justify-between gap-3 py-1">
      <div className="min-w-0 break-words">
        {item.href?<Link prefetch={false} href={item.href} className="inline-block py-2.5 underline underline-offset-4">{item.name}</Link>:item.name}
        {item.menu&&<p className="pb-1 text-xs leading-5 text-slate-600">대표 메뉴 · {item.menu}</p>}
      </div>
      <span className="shrink-0">{item.km<.05?'50m 이내':distanceLabel(item.km)}</span>
    </li>)}</ol>
   </section>;
  })}
  <p className="mt-3 text-xs leading-5 text-slate-600">좌표가 있는 등록 자료에서 종류별로 가까운 순서대로 최대 3곳을 골랐어요. 거리는 직선거리이며 실제 이동 경로와 다를 수 있어요. {groups.has('행사')&&('행사는 '+day.slice(0,4)+'.'+day.slice(4,6)+'.'+day.slice(6)+'이 행사 기간에 포함된 일정입니다.')}</p>
 </aside>;
}
