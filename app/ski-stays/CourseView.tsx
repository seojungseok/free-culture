'use client';
import {useState,useRef} from 'react';
import css from './resort.module.css';

function meters(value:string){
 const n=parseFloat(value.replace(/[^0-9.]/g,''));
 return value.includes('km')?Math.round(n*1000):n;
}

export default function CourseView({courses,resort}:{courses:string[][];resort:string}){
 const [selected,setSelected]=useState(0);
 const [run,setRun]=useState(0);
 const view=useRef<HTMLDivElement>(null);
 const [name,grade,length]=courses[selected];
 const longest=Math.max(...courses.map(r=>meters(r[2])||0));
 const ratio=meters(length)/longest;
 const end=46+504*ratio;
 const y=42+96*ratio;
 const color=/초급|초심/.test(grade)?'#007966':/상급/.test(grade)?'#ba432a':'#235fc2';
 const track='M46 42 L'+end+' '+y;
 const choose=(i:number)=>{
   setSelected(i);setRun(v=>v+1);
   if(view.current&&view.current.getBoundingClientRect().top<78)view.current.scrollIntoView({block:'start'});
 };
 const table=(rows:string[][],start:number)=><table aria-label={resort+' 슬로프 '+(start?'추가 목록':'주요 목록')}>
  <thead><tr><th>코스 선택</th><th>난이도</th><th>길이</th></tr></thead>
  <tbody>{rows.map(([label,level,value],i)=><tr key={label} className={selected===i+start?css.selected:undefined}>
   <th scope="row">{meters(value)?<button type="button" aria-pressed={selected===i+start} onClick={()=>choose(i+start)}>{label} <span aria-hidden="true">▸</span></button>:label}</th>
   <td><span className={/초급|초심/.test(level)?css.easy:/상급/.test(level)?css.advanced:css.mid}>{level}</span></td><td>{value}</td>
  </tr>)}</tbody>
 </table>;
 return <>
  <div ref={view} className={css.preview}>
   <div className={css.caption}>
    <output>{name} · {grade} · {length}</output>
    <button type="button" onClick={()=>setRun(v=>v+1)}>↻ 다시 보기</button>
   </div>
   <svg viewBox="0 0 600 168" aria-hidden="true" key={run}>
    <circle cx="476" cy="39" r="20" fill="#ffdfa0"/>
    <path fill="#c6e2f4" d="M0 87L130 24 196 62 282 8 388 77 429 47 498 87 580 25 600 38V168H0Z"/>
    <path fill="#fff" d="M233 39L282 8 330 39 294 29 282 38 273 27Z M100 39L130 24 158 40 128 35Z M550 48L580 25 600 38V49L581 40 568 49 568 42Z"/>
    <path fill="#8ebad1" d="M0 55Q250 130 402 79T600 69V168H0Z"/>
    <path fill="#fcfeff" d="M0 18L600 132V168H0Z"/>
    <path fill="#deeff9" d="M0 60L540 168H0Z"/>
    {[16,104,126,234,278,294,406,530,565,581].map((x,i)=><g key={x} transform={'translate('+x+' '+(i<7?84+x*.19:100+(i%3)*6)+') scale('+(i%2?.7:1)+')'}>
     <path d="M0 0V8" stroke="#476b77" strokeWidth="3"/><path d="M0-34L-10-14H-6L-14 1H14L6-14H10Z" fill="#428481"/><path d="M0-34L-7-20 0-24 7-20Z" fill="white"/>
    </g>)}
    <path d="M46 42L550 138" fill="none" stroke="#a5bace" strokeDasharray="5 6" strokeWidth="3"/>
    <path className={css.trace} d={track} pathLength="1" stroke={color} strokeWidth="5" strokeLinecap="round" fill="none"/>
    <path d={'M'+(end+17)+' '+(y+3)+'v-36h18l-5 6 5 6h-18'} stroke={color} fill={color} strokeWidth="2"/>
    <g transform={'translate('+end+' '+y+')'}>
     <g className={css.rider} style={{transformOrigin:'0px 0px',animationDuration:'1.6s',transformBox:'view-box',...{'--dx':(46-end)+'px','--dy':(42-y)+'px'}}}>
      <g transform="rotate(11)" strokeLinecap="round">
       <path d="M-17-2H13L17-5M-20-6H10" stroke="#123c58" strokeWidth="3"/>
       <path d="M-9-17L2-12 -4-5" fill="none" stroke="#153956" strokeWidth="7"/>
       <path d="M-9-18L0-28" stroke="#f16928" strokeWidth="11"/>
       <circle cx="5" cy="-34" r="7" fill="#123c58"/><path stroke="#f9c65f" strokeWidth="3" d="M6-34H12"/>
       <path d="M9-19L-26-11" stroke="#365774" strokeWidth="2"/><path d="M-3-25L3-19H10" fill="none" stroke="#aa3719" strokeWidth="4"/>
      </g>
     </g>
    </g>
   </svg>
   <div className={css.legend}>표에서 코스를 누르면 길이를 비교할 수 있어요. 그림의 전체 길이는 표에서 가장 긴 코스({longest.toLocaleString('ko-KR')}m)를 기준으로 합니다. 실제 경사와 경로는 안내도를 참고하세요.</div>
  </div>
  {table(courses.slice(0,6),0)}
  {courses.length>6&&<details><summary className={css.more} style={{cursor:'pointer'}}>나머지 {courses.length-6}개 코스 보기 ▾</summary>{table(courses.slice(6),6)}</details>}
 </>;
}
