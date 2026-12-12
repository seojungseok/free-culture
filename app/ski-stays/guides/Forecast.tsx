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
function Outlook({rows}:{rows:Row[]}){
 const day=rows.filter(r=>r.h>=9&&r.h<=15);
 const dry=day.filter(r=>['맑음','구름 조금','구름 많음','흐림'].includes(r.sky)&&r.mm===0&&r.period===1);
 const clear=dry.filter(r=>['맑음','구름 조금'].includes(r.sky));
 const pool=clear.length?clear:dry;
 const calm=pool.slice().sort((a,b)=>a.wind-b.wind)[0];
 const hours=(rs:Row[])=>rs.map(r=>r.h+'시').join('·');
 const lines:string[]=[];
 if(calm){
  const same=pool.filter(r=>r.wind===calm.wind);
  const comparison=pool.length>same.length?(clear.length?'맑거나 구름이 조금 끼는 낮 시간 중':'비나 눈 예보가 없는 낮 시간 중')+' 바람이 가장 약해요.':'비나 눈 예보가 없어요.';
  lines.push(hours(same)+' 풍속은 '+calm.wind+'m/s입니다. '+comparison);
 }
 if(!day.length&&rows[0].h>=18)lines.push('저녁 예보만 남았어요. 낮에 타려면 다음 날짜를 선택하세요.');
 const warnings=[
  ['번개','번개 예보가 있어요. 기상특보와 스키장 공지를 확인하세요.'],
  ['안개','안개로 굴곡이 잘 안 보일 수 있어요. 시야가 트일 때까지 기다리세요.'],
  ['눈','눈이 올 수 있어요. 눈발이 굵어지면 앞사람이 잘 보이지 않아요.'],
  ['진눈깨비','진눈깨비가 내릴 수 있어요. 고글에 물방울이 맺히면 시야가 좁아져요.'],
  ['비','비가 올 수 있어요. 젖은 장갑을 갈아 낄 수 있게 여벌을 준비하세요.']
 ].flatMap(([sky,message])=>{
  const times=rows.filter(r=>r.sky===sky);
  return times.length?[{h:times[0].h,line:hours(times)+'에 '+message}]:[];
 });
 lines.push(...warnings.sort((a,b)=>a.h-b.h).map(w=>w.line));
 if(day.some(r=>r.temp>0)&&rows.some(r=>r.h>=18&&r.temp<0)){
  lines.push('낮에 녹은 눈이 저녁에 다시 얼 수 있어요. 야간에는 빙판을 조심하세요.');
 }
 if(!calm&&!warnings.length){
  const lo=rows.reduce((a,b)=>a.wind<=b.wind?a:b);
  lines.push(rows.length===1?lo.h+'시 기온은 '+lo.temp+'℃, 풍속은 '+lo.wind+'m/s입니다.':
   hours(rows.filter(r=>r.wind===lo.wind))+'에 바람이 가장 약해요. 예상 풍속은 '+lo.wind+'m/s입니다.');
 }
 return <div className={styles.outlook}>{lines.map(line=><p key={line}>{line}</p>)}</div>;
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

 const day=chosen&&chosen>=kst(now).slice(0,10)?chosen:days[0];
 const selected=rows.filter(r=>r.day===day);
 return <div className={styles.panel}>
  <label>{label}<select value={id} onChange={e=>setId(e.target.value)}>{stays.map(s=><option key={s.id} value={s.id}>{s.city} · {s.resort}</option>)}</select></label>
  <p className={styles.local}>{point.area} 일대{data&&days.length>0?' · '+kst(Date.parse(data.updated)).slice(5,16).replace('T',' ').replace('-','/')+' 갱신':''}</p>
  <div aria-live="polite">
   {state?.id!==id?<p>지역 예보를 불러오고 있어요.</p>:!days.length?<p>새 예보를 확인할 수 없어요. <a href="https://www.weather.go.kr/w/index.do" target="_blank" rel="noopener noreferrer">기상청에서 {point.area} 검색 ↗</a></p>:<>
    <div className={styles.dates} role="group" aria-label={point.area+' 예보일'}>{days.map(d=><button type="button" key={d} onClick={()=>pick(d)} aria-pressed={day===d}>{dateLabel(d)}</button>)}</div>
    {selected.length?<><Outlook rows={selected}/><table><caption className="sr-only">{point.area} {day} 시간별 예보</caption><thead><tr><th>시각</th><th>하늘</th><th>기온<br/>℃</th><th>풍속<br/>m/s</th><th>강수량<br/>mm</th></tr></thead>
     <tbody>{selected.map(r=><tr key={r.time}><th scope="row">{r.h}시</th><td>{r.sky}</td><td>{r.temp}</td><td>{r.wind}</td><td>{r.mm==null?'–':<>{r.mm}<small> ({r.period}시간)</small></>}</td></tr>)}</tbody>
    </table></>:<p>선택한 날짜의 예보가 없어요. 다른 날짜를 골라 주세요.</p>}
   </>}
  </div>
 </div>
}
export default function Forecast({ids}:{ids:string[]}){
 const [chosen,pick]=useState('');
 return <section id="weather"  className={styles.weather}>
  <h2>{ids.length>1?'스키장 날씨 비교':'스키장 주변 날씨 예보'}</h2>
  <p>{ids.length>1?'스키장 두 곳을 고르고 날짜를 누르면 두 표가 함께 바뀝니다. ':''}한국 시간 기준으로 스키장 주변의 날씨를 보여 드려요. 정상의 바람과 슬로프의 눈 상태는 현장에서 확인하세요.</p>
  <div className={styles.panels}><Panel chosen={chosen} pick={pick} start={ids[0]} label="스키장 선택"/>{ids.length>1&&<Panel chosen={chosen} pick={pick} start={ids[1]} label="비교할 스키장"/>}</div>
  <p>강수량은 표시된 시각부터 1시간 또는 6시간 동안 내릴 비와 눈을 물로 환산한 양입니다. 쌓이는 눈의 깊이는 ‘예상 적설’을 확인하세요. ‘–’는 예보 자료가 없는 경우입니다.</p>
  <p>예보 제공 <a href="https://api.met.no/weatherapi/locationforecast/2.0/documentation">MET Norway</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · 한국 시간 기준</p>
  <div className={styles.external}><a href="https://www.weather.go.kr/w/forecast/overall/short-term.do" target="_blank" rel="noopener noreferrer">기상청 단기예보 ↗</a><a href="https://www.weather.go.kr/w/special-report/list.do" target="_blank" rel="noopener noreferrer">기상특보 확인 ↗</a></div>
 </section>
}
