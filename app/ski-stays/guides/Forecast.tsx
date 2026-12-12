'use client';
import {useState,useEffect} from 'react';
import stations from '@/data/ski-points.json';
import stays from '@/data/ski-stays.json';
import styles from './guides.module.css';

type Row={day:string;h:number;time:string;temp:number;wind:number;mm:number|null;period:number;sky:string};
type Report={updated:string;rows:Row[]};
const hour=3600000;
const kst=(ms:number)=>new Date(ms+9*hour).toISOString();
function dateLabel(day:string){
 const d=new Date(day+'T00:00:00Z');
 return (d.getUTCMonth()+1)+'/'+d.getUTCDate()+'('+('일월화수목금토'[d.getUTCDay()])+')';
}
function useForecast(id:string|undefined,now:number){
 const [state,setState]=useState<{id:string;data:Report|null}>();
 useEffect(()=>{
  if(!id)return;
  const control=new AbortController();
  let loading=false;
  const load=async()=>{
   if(document.hidden||loading)return;
   loading=true;
   let data=null;
   try{
    const res=await fetch('/api/ski-weather/'+id,{signal:control.signal});
    if(res.ok)data=await res.json();
   }catch{}
   loading=false;
   if(!control.signal.aborted)setState({id,data});
  };
  load();
  const timer=setInterval(load,15*60000);
  document.addEventListener('visibilitychange',load);
  return ()=>{clearInterval(timer);control.abort();document.removeEventListener('visibilitychange',load)};
 },[id]);
 const data=state?.id===id?state?.data:undefined;
 const through=kst(now+48*hour).slice(0,10);
 const rows=data&&now-Date.parse(data.updated)<12*hour?data.rows.filter(r=>Date.parse(r.time)>=now&&r.day<=through):[];
 return {id,rows,updated:rows.length&&data?kst(Date.parse(data.updated)).slice(5,16).replace('T',' ').replace('-','/'):'',loading:data===undefined,
   name:stays.find(s=>s.id===id)?.resort,area:stations.find(p=>p.id===id)?.area};
}
function tip(r:Row,rows:Row[]){
 if(r.sky==='번개')return '번개 예보가 있어요. 실내에서 기상특보와 운영 공지를 확인하세요.';
 if(r.sky==='안개')return '안개로 눈 위의 턱이 잘 안 보일 수 있어요. 시야가 트일 때까지 기다리세요.';
 if(r.sky==='눈')return '눈발이 굵어지면 앞사람이 잘 보이지 않아요. 시야부터 확인하세요.';
 if(r.sky==='진눈깨비'||r.sky==='비')return '고글에 맺힌 물방울로 시야가 흐려질 수 있어요. 여벌 장갑도 챙기세요.';
 if(r.temp<0&&rows.some(t=>t.day===r.day&&t.h<r.h&&t.temp>0))return '앞서 녹은 눈이 다시 얼 수 있어요. 빙판을 조심하세요.';
 if(r.h>=9&&r.h<=15&&r.mm===0&&r.period===1&&['맑음','구름 조금'].includes(r.sky)){
  const dry=rows.filter(t=>t.h>=9&&t.h<=15&&t.mm===0&&t.period===1);
  if(dry.some(t=>t.wind>r.wind)&&dry.every(t=>t.wind>=r.wind))return '낮에 비나 눈 예보가 없는 시간 중 바람이 가장 약해요.';
 }
 return '';
}
function Resort({id,other,change,label}:{id:string;other?:string;change:(v:string)=>void;label:string}){
 return <label>{label}<select value={id} onChange={e=>change(e.target.value)}>
  {stays.map(s=><option key={s.id} value={s.id} disabled={s.id===other}>{s.city} · {s.resort}</option>)}
 </select></label>
}
function Amount({r}:{r:Row}){
 return r.mm==null?<>–</>:<>{r.mm} <small>({r.period}시간)</small></>;
}
function DayTable({name,rows,selected}:{name?:string;rows:Row[];selected: number}){
 if(!rows.length)return null;
 return <div className={styles.panel}>
 <table><caption>{name} · {dateLabel(rows[0].day)}</caption><thead><tr><th>시각</th><th>하늘</th><th>기온<br/>℃</th><th>풍속<br/>m/s</th><th>강수량<br/>mm</th></tr></thead>
 <tbody>{rows.map(r=><tr key={r.time} aria-current={r.h===selected?'time':undefined}><th scope="row">{r.h}시</th><td>{r.sky}</td><td>{r.temp}</td><td>{r.wind}</td><td><Amount r={r}/></td></tr>)}</tbody>
 </table></div>
}

export default function Forecast({ids}:{ids:string[]}){
 const [left,setLeft]=useState(ids[0]),[right,setRight]=useState(ids[1]);
 const [now,setNow]=useState(0);
 const [chosen,pick]=useState<number|null>(null);
 useEffect(()=>{
  const tick=()=>setNow(Math.floor(Date.now()/hour)*hour);
  tick();
  const timer=setInterval(tick,30000);
  document.addEventListener('visibilitychange',tick);
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',tick)};
 },[]);
 const a=useForecast(left,now),b=useForecast(right,now);
 const places=right?[a,b]:[a];
 const slots=[...new Set(places.flatMap(p=>p.rows.map(r=>Date.parse(r.time))))].sort((x,y)=>x-y);
 const days=[...new Set(slots.map(t=>kst(t).slice(0,10)))];
 const time=chosen!==null&&slots.includes(chosen)?chosen:slots[0];
 const day=time!==undefined?kst(time).slice(0,10):'';
 const h=time!==undefined?Number(kst(time).slice(11,13)):-1;
 const times=slots.filter(t=>kst(t).startsWith(day));
 const index=slots.indexOf(time);
 const changeDay=(date:string)=>{
  const list=slots.filter(t=>kst(t).startsWith(date));
  const target=Date.parse(date+'T00:00:00+09:00')+h*hour;
  pick(list.reduce((x,y)=>Math.abs(x-target)<=Math.abs(y-target)?x:y));
 };
 const values=places.map(p=>({...p,r:p.rows.find(row=>Date.parse(row.time)===time)}));
 const tips=values.map(p=>p.r?tip(p.r,p.rows):'');
 const same=tips.every(t=>t===tips[0]);
 return <section id="weather" className={styles.weather}>
  <h2>{right?'스키장 날씨 비교':'스키장 주변 날씨 예보'}</h2>
  <div className={styles.resorts}>
   <Resort label="스키장 선택" id={left} other={right} change={setLeft}/>
   {right&&<Resort label="비교 대상" id={right} other={left} change={setRight}/>}
  </div>
  {slots.length>0&&<>
   <div className={styles.dates} role="group" aria-label="예보 날짜">{days.map(d=><button type="button" key={d} onClick={()=>changeDay(d)} aria-pressed={day===d}>{dateLabel(d)}</button>)}</div>
   <div className={styles.clock}>
    <button type="button" aria-label="이전 예보" disabled={index<=0} onClick={()=>pick(slots[index-1])}>‹</button>
    <select aria-label="예보 시간" value={time} onChange={e=>pick(Number(e.target.value))}>
     {times.map(t=><option value={t} key={t}>{Number(kst(t).slice(11,13))}시{t===now?' (현재)':''}</option>)}
    </select>
    <button type="button" aria-label="다음 예보" disabled={index===slots.length-1} onClick={()=>pick(slots[index+1])}>›</button>
    <button type="button" onClick={()=>pick(null)}>지금</button>
   </div>
   <div className={styles.panel} aria-live="polite">
    <table className={styles.now}>
     <caption>{dateLabel(day)} {h}시 예보 · 한국 시간{time===slots[0]&&time>now?' (현재 자료가 없어 다음 예보 표시)':''}</caption>
     <thead><tr><th scope="col">항목</th>{values.map(v=><th key={v.id} scope="col">{v.name}</th>)}</tr></thead>
     <tbody>
      <tr><th scope="row">날씨</th>{values.map(({r,id,loading})=><td key={id}>{r?r.sky:loading?'조회 중':'자료 없음'}</td>)}</tr>
      <tr><th scope="row">기온</th>{values.map(({r,id})=><td key={id}><strong>{r?r.temp+'℃':'–'}</strong></td>)}</tr>
      <tr><th scope="row">풍속</th>{values.map(({r,id})=><td key={id}>{r?r.wind+' m/s':'–'}</td>)}</tr>
      <tr><th scope="row">강수량<br/>mm</th>{values.map(({r,id})=><td key={id}>{r?<Amount r={r}/>:'–'}</td>)}</tr>
     </tbody>
    </table>
    {tips.some(Boolean)&&<div className={styles.outlook}>{tips.map((t,i)=>t&&(!same||!i)&&<p key={values[i].id}>{!same&&<b>{values[i].name} · </b>}{t}</p>)}</div>}
    {values.map(v=><p className={styles.local} key={v.id}>{v.name} · {v.area} {v.updated?v.updated+' 갱신':v.loading?'조회 중':'예보 없음'}</p>)}
   </div>
   <details className={styles.all}>
    <summary>{dateLabel(day)} 시간별 예보 전체 보기</summary>
    <p>괄호 안은 강수량을 합산한 시간입니다. ‘–’는 자료가 없다는 뜻입니다.</p>
    <div className={styles.panels}>{values.map(p=><DayTable key={p.id} name={p.name} rows={p.rows.filter(r=>r.day===day)} selected={h}/>)}</div>
   </details>
  </>}
  {!slots.length&&<p role="status">{places.some(p=>p.loading)?'지역 예보를 불러오고 있어요.':'새 예보를 불러오지 못했어요. 아래 기상청 단기예보에서 확인하세요.'}</p>}
  <p>스키장 주변 예보입니다. 정상의 날씨와 실제 눈 상태는 다를 수 있어요.</p>
  <p className={styles.credit}>예보 제공 <a href="https://api.met.no/weatherapi/locationforecast/2.0/documentation">MET Norway</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · 한국 시간으로 변환</p>
  <div className={styles.external}><a href="https://www.weather.go.kr/w/forecast/overall/short-term.do" target="_blank" rel="noopener noreferrer">기상청 단기예보 ↗</a><a href="https://www.weather.go.kr/w/special-report/list.do" target="_blank" rel="noopener noreferrer">기상특보 확인 ↗</a></div>
 </section>
}
