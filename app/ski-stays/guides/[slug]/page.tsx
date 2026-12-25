import ResortInfo from '../../ResortInfo';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {SITE} from '@/lib/site';
import {withSearchMetadata} from '@/lib/searchMetadata';
import guides from '@/data/ski-guides.json';
import stays from '@/data/ski-stays.json';
import points from '@/data/ski-points.json';
import {Cost} from '../../Compare';
import {Cards,base,Scene,photo} from '../Cards';
import Forecast from '../Forecast';
import PassTime from '../PassTime';
import css from '../guides.module.css';

type Props={params:Promise<{slug:string}>};
export const dynamicParams=false;
export const generateStaticParams=()=>guides.map(({slug})=>({slug}));
async function article({params}:Props){
 const {slug}=await params;
 const a=guides.find(x=>x.slug===slug);
 if(!a)notFound();
 const url=SITE.url+base+'/'+slug;
 return {a,url,images:a.photos.map(n=>SITE.url+photo(n)+'.webp')};
}
export async function generateMetadata(props:Props){
 const {a,url,images}=await article(props);
 const title=a.title,description=a.intro;
 return withSearchMetadata({title,description,alternates:{canonical:url},openGraph:{title,description,type:'article',url,images}});
}
export default async function Guide(props:Props){
 const {a,url,images}=await article(props);
 const resorts=a.ids.flatMap(id=>stays.filter(s=>s.id===id));
 const first=resorts[0],sled=a.category==='눈썰매장',early=['gangwon-weather','ski-snow-wind'].includes(a.slug);
 const refs=[...a.sources,...(sled?[]:resorts.flatMap(r=>points.find(p=>p.id===r.id)!.links.map(([name,link])=>[r.resort+' '+name,link])))];
 if(!sled)refs.push(['국제스키연맹 스키·보드 안전수칙(영문)','https://assets.fis-ski.com/f/252177/49280306c8/fis-code-of-conduct-for-skiers-and-snowboarders-en.pdf']);
 const crumbs=[['홈','/'],['스키 여행',base],[a.short,base+'/'+a.slug]];
 const schema=[
 {'@context':'https://schema.org','@type':'Article',headline:a.title,description:a.intro,mainEntityOfPage:url,image:images,datePublished:a.slug==='lift-pass-hours'?'2026-12-26':'2026-12-12',dateModified:'2026-12-26',citation:refs.map(t=>t[1]),author:{'@type':'Organization',name:SITE.name,url:SITE.url}},
 {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:crumbs.map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:SITE.url+path}))}];
 const related=guides.filter(g=>g!==a).sort((x,y)=>{
  const score=(g:typeof a)=>Number(a.slug==='lift-pass-hours'&&['rental-check','first-lesson','ski-budget'].includes(g.slug))*10+Number(g.ids.some(id=>a.ids.includes(id)))*3+Number(g.category===a.category)*2+Number(g.category==='날씨와 비교');
  return score(y)-score(x);
 }).slice(0,3);
 const detail=a.category==='스키장별 안내';
 const pass=a.slug==="lift-pass-hours";
 const forecast=!pass&&first&&<Forecast ids={resorts.map(s=>s.id)}/>;
 return <div className={css.story}>
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>
 <nav className={css.crumb}><Link href="/">홈</Link> / <Link href={base+(sled?'#sled':'')}>{sled?'눈썰매장':'스키 여행'}</Link> / {a.short}</nav>
 <article>
 <h1>{a.title}</h1><p className={css.lead}>{a.intro}</p>
 <small>2026. 12. 26. {a.slug==='lift-pass-hours'?'작성':'수정'}</small>
 {detail?<ResortInfo id={first.id}/>:<>
 <nav className={css.jump}>{pass?<a href="#pass-time">남은 시간 계산</a>:first&&<a href="#weather">시간별 날씨</a>}<a href="#official">공식 안내</a>{a.slug==='ski-budget'&&<a href="#cost">경비 계산</a>}</nav>
 <dl className={css.facts}>{a.facts.map(([label,v])=><div key={label}><dt>{label}</dt><dd>{v}</dd></div>)}</dl></>}
 {early&&forecast}
 {early&&<nav className={css.jump}><Link href={base+(a.slug==="gangwon-weather"?"/ski-snow-wind":"/gangwon-weather")}>{a.slug==="gangwon-weather"?"보드 타기 좋은 눈은?":"스키 타기 좋은 날씨는?"}</Link></nav>}
 {pass&&<PassTime/>}
 {!detail&&<Scene n={a.image} lead/>}
 {a.sections.map(({heading,ps},i)=><section key={heading} id={detail&&i===0?"course-guide":undefined} style={{scrollMarginTop:110}}><h2>{heading}</h2>{ps.map(t=><p key={t}>{t}</p>)}
 {pass&&i===0&&<p><a href={a.sources[0][1]} target="_blank" rel="noopener noreferrer">곤지암리조트 공식 이용 안내에서 시간 계산 기준 보기 ↗</a></p>}
 {detail?<Scene n={a.photos[i]}/>:i<2&&<Scene n={a.photos[i+1]}/>}</section>)}
 {a.slug==='ski-budget'&&<Cost initialSkiers={2}/>}
 <section id="official"><h2>운영 공지와 참고 자료</h2><p>지난겨울 공지도 함께 보일 수 있어요. 방문할 날짜에 적용되는 안내를 확인하세요.</p>
 <div className={css.external}>{refs.map(([label,href])=><a key={label} href={href} target="_blank" rel="noopener noreferrer">{label} ↗</a>)}{!first&&<a href="https://www.weather.go.kr/w/index.do">기상청에서 {a.city} 날씨 찾기 ↗</a>}</div></section>
 {!early&&forecast}
 </article>
 {resorts.length>0&&<section><h2>스키장별 안내와 여행 일정</h2>
 <div className={css.external}>{!detail&&guides.filter(g=>g.category==='스키장별 안내'&&a.ids.includes(g.ids[0])).map(g=><Link key={g.slug} href={base+'/'+g.slug}>{stays.find(r=>r.id===g.ids[0])!.resort} 주소·코스 →</Link>)}{resorts.map(r=><Link href={'/ski-stays/'+r.id} key={r.id}>{r.resort} 일정 →</Link>)}</div></section>}
 <section><h2>이어서 읽기</h2><Cards items={related}/><nav className={css.jump}><Link href={base}>스키·눈썰매 글 31편</Link><Link href={base+'#sled'}>눈썰매장 10편</Link><Link href="/ski-stays">스키장 12곳 비교</Link></nav></section>
 </div>
}
