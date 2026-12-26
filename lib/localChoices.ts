import {getPlaygroundCandidates} from '@/lib/playgroundData';
import {getAllRestaurants} from '@/lib/food';
import {getAllEvents} from '@/lib/data';
import {distanceKm,distanceLabel,foodTypeLabel} from '@/lib/nearby';
import {todayYmd} from '@/lib/dates';


type Point={id:string;name:string;x:number;y:number;group:'음식점'|'놀이터';href?:string;menu?:string;category?:string};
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

export function localChoices(origin:{mapx?:string;mapy?:string},exclude:string,only?:string){
 const x=Number(origin.mapx),y=Number(origin.mapy);
 if(!(x>=124&&x<132&&y>=33&&y<39))return [];
 const day=todayYmd();
 const groups=new Map<string,Map<string,{name:string;km:number;href?:string;menu?:string;category?:string}>>();
 function add(group:string,id:string,name:string,px:number,py:number,href?:string,menu?:string,category?:string){
  if((only && group!==only)||id===exclude||!name||Math.abs(x-px)>.04||Math.abs(y-py)>.03)return;
  const km=distanceKm(origin,{mapx:String(px),mapy:String(py)});
  if(!(km<=3))return;
  const list=groups.get(group)??new Map();
  list.set(id,{name,km,href,menu,category});groups.set(group,list);
 }
 for(let i=cell(x)-1;i<=cell(x)+1;i++)for(let j=cell(y)-1;j<=cell(y)+1;j++){
  for(const p of grid.get(i+','+j)??[])add(p.group,p.id,p.name,p.x,p.y,p.href,p.menu,p.category);
 }
 if(!only||only==="행사") for(const e of getAllEvents()){
  if(!e.addressConflict&&e.startDate<=day&&day<=e.endDate)
   add('행사','event:'+e.id,e.title,Number(e.gpsX),Number(e.gpsY),'/event/'+e.id);
 }
 return ['음식점','놀이터','행사'].flatMap(name=>{
   const items=groups.get(name);
   if(!items)return [];
   const nearest=[...items.entries()].sort((a,b)=>a[1].km-b[1].km).slice(0,only?items.size:3)
     .map(([id,{km,...info}])=>({id,...info,distance:km<.05?'50m 이내':km>=.975&&km<1?'약 1km':distanceLabel(km)}));
   return [{name,count:items.size,nearest,day}];
 });
}
