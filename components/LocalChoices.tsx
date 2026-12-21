import {getPlaygroundCandidates} from '@/lib/playgroundData';
import {getAllRestaurants} from '@/lib/food';
import {getAllEvents} from '@/lib/data';
import {distanceKm,distanceLabel} from '@/lib/nearby';
import {todayYmd} from '@/lib/dates';
import Link from 'next/link';

type Point={id:string;name:string;x:number;y:number;group:'음식점'|'놀이터';href?:string};
const grid=new Map<string,Point[]>();
const cell=(n:number)=>Math.floor(n*20);
function store(p:Point){
 if(!p.x||!p.y)return;
 const key=cell(p.x)+','+cell(p.y);
 const bucket=grid.get(key)??[];
 bucket.push(p);grid.set(key,bucket);
}
for(const r of getAllRestaurants())store({group:'음식점',id:'food:'+r.id,name:r.title,x:Number(r.mapx),y:Number(r.mapy),href:'/food/spot/'+r.id});
for(const p of getPlaygroundCandidates())store({group:'놀이터',id:'play:'+p.id,name:p.name,x:Number(p.longitude),y:Number(p.latitude)});

export default function LocalChoices({origin,exclude}:{origin:{mapx?:string;mapy?:string};exclude:string}){
 const x=Number(origin.mapx),y=Number(origin.mapy);
 if(!(x>=124&&x<132&&y>=33&&y<39))return null;
 const day=todayYmd();
 const groups=new Map<string,Map<string,{name:string;km:number;href?:string}>>();
 function add(group:string,id:string,name:string,px:number,py:number,href?:string){
  if(id===exclude||!name||Math.abs(x-px)>.04||Math.abs(y-py)>.03)return;
  const km=distanceKm(origin,{mapx:String(px),mapy:String(py)});
  if(!(km<=3))return;
  const list=groups.get(group)??new Map();
  list.set(id,{name,km,href});groups.set(group,list);
 }
 for(let i=cell(x)-1;i<=cell(x)+1;i++)for(let j=cell(y)-1;j<=cell(y)+1;j++){
  for(const p of grid.get(i+','+j)??[])add(p.group,p.id,p.name,p.x,p.y,p.href);
 }
 for(const e of getAllEvents()){
  if(!e.addressConflict&&e.startDate<=day&&day<=e.endDate)
   add('행사','event:'+e.id,e.title,Number(e.gpsX),Number(e.gpsY),'/event/'+e.id);
 }
 if(!groups.size)return null;
 return <aside className="my-5 rounded-2xl border border-teal-100 bg-teal-50/60 p-4 text-sm">
  <h2 className="mb-2 text-base font-bold text-teal-950">반경 3km 안에서 함께 갈 곳</h2>
  {[...groups].map(([group,items])=>{
   const first=[...items.values()].reduce((a,b)=>a.km<=b.km?a:b);
   return <p key={group} className="flex min-h-11 flex-wrap items-center gap-x-3 leading-6"><b>{group} {items.size}{group==='행사'?'건':'곳'}</b>
    <span>{first.href?<Link prefetch={false} href={first.href} className="inline-block py-2.5 underline underline-offset-4">{first.name}</Link>:first.name} · {first.km<.05?'50m 이내':distanceLabel(first.km)}</span></p>;
  })}
  <p className="mt-3 text-xs leading-5 text-slate-600">좌표가 있는 등록 자료 중 가장 가까운 곳을 직선거리로 표시합니다. {groups.has('행사')&&('행사는 '+day.slice(0,4)+'.'+day.slice(4,6)+'.'+day.slice(6)+'이 행사 기간에 포함된 일정입니다.')}</p>
 </aside>;
}
