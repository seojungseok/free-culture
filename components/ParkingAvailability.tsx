'use client';
import {useEffect,useState} from 'react';
type Result={state:'available';available:number;total:number;checkedAt:string}|{state:'unavailable'};
export default function ParkingAvailability({id,spaces}:{id:string;spaces?:number}){
 const [result,setResult]=useState<Result|null>(null),[loading,setLoading]=useState(false);
 useEffect(()=>{
   if(!result)return;
   const remaining=result.state==='available'?Date.parse(result.checkedAt)+900000-Date.now():30000;
   const timer=setTimeout(()=>setResult(null),Math.max(0,remaining));
   return ()=>clearTimeout(timer);
 },[result]);
 async function check(){if(loading||result)return;setLoading(true);try{const res=await fetch('/api/parking/realtime?id='+encodeURIComponent(id),{signal:AbortSignal.timeout(9000)});if(!res.ok)throw Error();setResult(await res.json());}catch{setResult({state:'unavailable'});}finally{setLoading(false);}}
 return <div className="my-2">
   {!result && <button type="button" onClick={check} disabled={loading} className="min-h-11 rounded-lg border border-slate-200 px-3 text-xs font-bold text-brandblue">{loading?'조회 중…':'빈자리 조회'}</button>}
   <div role="status" aria-live="polite">
     {result?.state==='available' && <>
       <strong className={result.available?'text-teal-800':'text-red-700'}>{result.available ? `현재 빈자리 ${result.available}대` : '현재 만차'}</strong>
       <p>{new Date(result.checkedAt).toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit',hour12:false})} 조회 · {result.total}대 기준{spaces && spaces!==result.total ? ` (등록 규모 ${spaces}대와 다름)` : ''}</p>
       <p>운영시간 외에는 빈자리가 있어도 입차가 어려워요. 정보 반영이 늦을 수 있습니다.</p>
     </>}
     {result?.state==='unavailable' && '지금은 빈자리를 확인할 수 없어요. 잠시 후 다시 조회해 주세요.'}
   </div>
 </div>;
}
