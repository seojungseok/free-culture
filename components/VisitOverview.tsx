import {placeReading} from "@/lib/placeReading";
type Section = {heading?:string; body:string};

function sections(text:string,id?:string):Section[] {
  const homes="옛 가옥을 복원해 놓은";
  const activities="남산골한옥마을에서 즐기는 다양한 체험거리";
  const first=text.indexOf(homes), second=text.indexOf(activities);
  if(id==="126747" && first>0 && second>first && text.includes("다섯 채의 한옥") && text.includes("전통정원")){
    return [
      {heading:"한옥 다섯 채와 전통정원을 걷는 남산골 나들이",body:text.slice(0,first)},
      {heading:"청학지에서 천우각을 지나 한옥으로",body:text.slice(first,second)},
      {heading:activities,body:text.slice(second+activities.length)},
    ];
  }
  return [{body:text}];
}

function paragraphs(body:string){
 const parts:string[]=[];
 for(const line of body.trim().split(/\r?\n+/)){
   let block="", count=0;
   for(const sentence of line.trim().split(/(?<=[다요죠음함됨임][.!?])\s+/u)){
     if(block && (count>=3 || (block.length>=80 && block.length+sentence.length>195))){
       parts.push(block);block="";count=0;
     }
     block+= (block?" ":"")+sentence;
     count++;
   }
   if(block)parts.push(block);
 }
 return parts;
}

export default function VisitOverview({text,placeId,title}:{text:string;placeId?:string;title?:string}){
 const groups=sections(text,placeId);
 if(title && groups.length===1){
   const reading=placeReading(text,title);
   return <div className="mt-6 break-keep text-[15px] leading-[1.8] text-slate-700 [overflow-wrap:anywhere] sm:text-base" data-visit-overview="">
     {reading.lead && <p className="mb-5 text-base font-semibold leading-7 text-slate-900 sm:text-[17px]">{reading.lead}</p>}
     {reading.groups.map((group,index)=><section key={index} className="mt-6 first:mt-0">
       <h2 className="mb-2.5 border-l-[3px] border-teal-600 pl-3 text-[17px] font-extrabold leading-snug text-slate-900 sm:text-lg">{group.heading}</h2>
       {group.paragraphs.map((paragraph,n)=><p key={n} className="mb-4 last:mb-0">{!reading.lead && !index && !n ? <strong className="font-semibold text-slate-900">{paragraph}</strong> : paragraph}</p>)}
     </section>)}
   </div>;
 }
 return <div className="mt-6 break-keep text-[15px] leading-[1.8] text-slate-700 [overflow-wrap:anywhere] sm:text-base" data-visit-overview="">
   {groups.map(({heading,body},i)=>{
     const blocks=paragraphs(body);
     const lead=!heading && body.length>230 && body.trim().match(/^(.{28,110}?[다요죠][.!?])\s+/u)?.[1];
     const content=lead?paragraphs(body.trim().slice(lead.length)):blocks;
     return <div key={i} className="mt-6 first:mt-0">
       {heading && <h2 className="mb-3 border-l-[3px] border-teal-600 pl-3 text-lg font-extrabold leading-snug text-slate-900 sm:text-xl">{heading}</h2>}
       {lead && <p className="mb-4 border-l-[3px] border-teal-600 pl-3 text-base font-bold leading-7 text-slate-900">{lead}</p>}
       {content.map((value,n)=><p key={n} className="mb-4 last:mb-0">{value}</p>)}
     </div>;
   })}
 </div>;
}
