import {localChoices} from '@/lib/localChoices';
import ChoiceTabs from './ChoiceTabs';

export default function LocalChoices({origin,exclude}:{origin:{area?:string;mapx?:string;mapy?:string};exclude:string}){
 const choices=localChoices(origin,exclude);
 if(!choices.length)return null;
 const params=new URLSearchParams({x:String(origin.mapx),y:String(origin.mapy),exclude});
 return <aside className="my-6 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4" aria-label="주변 추천">
   <div className="mb-3 flex items-center justify-between gap-2">
     <h2 className="text-[17px] font-extrabold text-slate-900">주변에서 함께 갈 곳</h2>
     <span className="text-xs font-semibold text-teal-800">반경 3km</span>
   </div>
   <ChoiceTabs key={params.toString()} groups={choices} query={params.toString()} />
 </aside>;
}
