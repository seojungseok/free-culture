'use client';
import {useState,useEffect} from 'react';
import stations from '@/data/ski-points.json';
import stays from '@/data/ski-stays.json';
import styles from './guides.module.css';

type Row={day:string;h:number;time:string;temp:number;wind:number;mm:number|null;period:number;sky:string};
type Report={updated:string;rows:Row[]};
const kst=(ms:number)=>new Date(ms+32400000).toISOString();
const weekday=['일','월','화','수','목','금','토'];
function dateLabel(day:string){
 const d=new Date(day+'T00:00:00Z');
 return (d.getUTCMonth()+1)+'/'+d.getUTCDate()+'('+weekday[d.getUTCDay()]+')';
}
function Panel({start,label,chosen,pick}:{start:string;label:string;chosen:string;pick:(day:string)=>void}){
 const [id,setId]=useState(start);
 const [state,setState]=useState<{id:string;data:Report|null;now:number}>();
 const point=stations.find(p=>p.id===id)!;
 useEffect(()=>{
  const control=new AbortController();
  const load=async()=>{
   if(document.hidden)return;
   let data=null;
   try{
    const res=await fetch('/api/ski-weather/'+id,{signal:control.signal});
    if(res.ok)data=await res.json();
   }catch{}
   if(!control.signal.aborted)setState({id,data,now:Date.now()});
  };
  load();
  const timer=setInterval(load,15*60000);
  document.addEventListener('visibilitychange',load);
  return ()=>{clearInterval(timer);control.abort();document.removeEventListener('visibilitychange',load)};
 },[id]);
 const now=state?.now||0;
 const data=state?.id===id?state.data:null;
 const rows=data && now-Date.parse(data.updated)<12*3600000?data.rows.filter(r=>Date.parse(r.time)>=now):[];
 const days=[...new Set(rows.map(r=>r.day))].slice(0,3);

 const day=days.includes(chosen)?chosen:days[0];
 return <div className={styles.panel}>
  <label>{label}<select value={id} onChange={e=>setId(e.target.value)}>{stays.map(s=><option key={s.id} value={s.id}>{s.city} · {s.resort}</option>)}</select></label>
  <p className={styles.local}>{point.area} 일대{data&&days.length>0?' · '+kst(Date.parse(data.updated)).slice(5,16).replace('T',' ').replace('-','/')+' 갱신':''}</p>
  <div aria-live="polite">
   {state?.id!==id?<p>지역 예보를 불러오고 있어요.</p>:!days.length?<p>새 예보를 확인할 수 없어요. <a href="https://www.weather.go.kr/w/index.do" target="_blank" rel="noopener noreferrer">기상청에서 {point.area} 검색 ↗</a></p>:<>
    <div className={styles.dates} role="group" aria-label={point.area+' 예보일'}>{days.map(d=><button type="button" key={d} onClick={()=>pick(d)} aria-pressed={day===d}>{dateLabel(d)}</button>)}</div>
    <table><caption className="sr-only">{point.area} {day} 시간별 예보</caption><thead><tr><th>시각</th><th>하늘</th><th>기온</th><th>바람</th><th>강수량</th></tr></thead>
     <tbody>{rows.filter(r=>r.day===day).map(r=><tr key={r.time}><th scope="row">{r.h}시</th><td>{r.sky}</td><td>{r.temp}°</td><td>{r.wind}</td><td>{r.mm==null?'–':r.mm+(r.period===6?'*':'')}</td></tr>)}</tbody>
    </table>
   </>}
  </div>
 </div>
}
export default function Forecast({ids}:{ids:string[]}){
 const [chosen,pick]=useState('');
 return <section id="weather"  className={styles.weather}>
  <h2>{ids.length>1?'스키장 날씨 비교':'스키장 주변 날씨 예보'}</h2>
  <p>앞으로의 예보를 한국 시간으로 표시해요. 단지 주변 예측값이라 정상의 바람이나 실제 설면 상태와 다를 수 있어요.</p>
  <div className={styles.panels}><Panel chosen={chosen} pick={pick} start={ids[0]} label="스키장 선택"/>{ids.length>1&&<Panel chosen={chosen} pick={pick} start={ids[1]} label="비교할 스키장"/>}</div>
  <p>기온 °C · 풍속 m/s · 강수량 mm. 강수량은 표시 시각부터 1시간, *는 6시간 합계예요. 눈의 깊이와는 다릅니다. –는 자료 없음입니다.</p>
  <p>예보 제공 <a href="https://api.met.no/weatherapi/locationforecast/2.0/documentation">MET Norway</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · 시각 변환 및 한글 요약</p>
  <div className={styles.external}><a href="https://www.weather.go.kr/w/forecast/overall/short-term.do" target="_blank" rel="noopener noreferrer">기상청 단기예보 ↗</a><a href="https://www.weather.go.kr/w/special-report/list.do" target="_blank" rel="noopener noreferrer">기상특보 확인 ↗</a></div>
 </section>
}
