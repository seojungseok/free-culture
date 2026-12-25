import ResortInfo from '../ResortInfo';
import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { SITE } from '@/lib/site';
import { withSearchMetadata } from '@/lib/searchMetadata';
import { getPublicWinterCourses } from '@/lib/winterCourses';
import { getTourById } from '@/lib/tour';
import guides from '@/data/ski-guides.json';
import stays from '@/data/ski-stays.json';
import stories from '@/data/ski-stories.json';
import points from '@/data/ski-points.json';
import styles from '../ski.module.css';

type Props = { params: Promise<{slug:string}> };
const scenes:Record<number,string>={
  13:'가족이 스키 여행을 준비하는 모습',14:'아침에 스키 강습을 받는 모습',
  15:'눈이 내리는 야간 슬로프',16:'스키를 마치고 숙소에서 쉬는 모습',
  17:'눈밭에서 함께 노는 가족',18:'스키장에 챙겨 갈 고글과 장갑',
};
const photo=(number:number)=>'/ski-photos/'+String(number).padStart(2,'0')+'.webp';
export const dynamicParams=false;
export function generateStaticParams(){return stays.map(s=>({slug:s.id}));}

function article(slug:string){
  const index=stays.findIndex(s=>s.id===slug);
  const story=stories[slug as keyof typeof stories];
  if(index<0||!story)notFound();
  return {story,stay:stays[index],cover:photo(index+1),url:SITE.url+'/ski-stays/'+slug};
}

export async function generateMetadata({params}:Props):Promise<Metadata>{
  const {story,url,cover}=article((await params).slug);
  return withSearchMetadata({
    title:story.title,description:story.intro,alternates:{canonical:url},
    openGraph:{type:'article',url,images:[{url:SITE.url+cover,alt:'스키 여행을 표현한 AI 연출 사진'}]},
  });
}

export default async function SkiStory({params}:Props){
  const {story,stay:s,cover,url}=article((await params).slug);
  const refs=points.find(p=>p.id===s.id)!.links;
  const crumbs=[['홈',''],['스키장','/ski-stays'],[s.resort,'/ski-stays/'+s.id]];
  const schema=[
    {'@context':'https://schema.org','@type':'Article',headline:story.title,description:story.intro,
      mainEntityOfPage:url,image:[SITE.url+cover],datePublished:'2026-12-09',dateModified:'2026-12-26',citation:refs.map(r=>r[1]),
      author:{'@type':'Organization',name:SITE.name,url:SITE.url}},
    {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:crumbs.map(([name,path],i)=>({
      '@type':'ListItem',position:i+1,name,item:SITE.url+path,
    }))},
  ];
  const localTrips=getPublicWinterCourses().filter(c=>c.area===s.region&&c.city===s.city&&c.duration==='당일').slice(0,2);
  const related=stays.filter(t=>t.id!==s.id).sort((a,b)=>
    Number(b.city===s.city)-Number(a.city===s.city)||Number(b.region===s.region)-Number(a.region===s.region));
  return <article className={styles.guide+' '+styles.story}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>
    <nav aria-label="현재 위치"><Link href="/">홈</Link> / <Link href="/ski-stays">스키장</Link> / {s.resort}</nav>
    <header className={styles.headline}>
      <span>{s.region} {s.city}　/　스키 일정</span>
      <h1>{story.title}</h1>
      <p>{story.intro}</p>
    </header>
    <ResortInfo compact id={s.id}/>
    <figure className={styles.opening}>
      <img width="1200" height="800" fetchPriority="high" src={cover} srcSet={cover.replace('.webp','-w640.webp')+' 640w, '+cover+' 1200w'} sizes="(max-width:640px) 95vw, 802px" alt="스키 여행의 겨울 풍경을 담은 AI 연출 이미지"/>
      <figcaption>AI 연출 이미지 · 실제 시설과 풍경은 다를 수 있습니다.</figcaption>
    </figure>
    <div className={styles.quick}>{guides.filter(g=>g.ids[0]===s.id&&g.category==='스키장별 안내').map(g=><Link key={g.slug} href={'/ski-stays/guides/'+g.slug}>{g.short} · 예보</Link>)}<a href="#nearby">주변 명소 ↓</a><Link href="/ski-stays#cost">경비 계산</Link></div>
    <section className={styles.prose}>
      <h2>{story.whyTitle}</h2>
      <p>{story.why}</p>
    </section>
    <section className={styles.prose}>
      <h2>{s.resort}에서 하루 보내기</h2>
      <h3>{story.before}</h3><p>{story.first}</p>
      <figure className={styles.middle}>
        <img loading="lazy" width="1200" height="800" src={photo(story.photo)} srcSet={photo(story.photo).replace('.webp','-w640.webp')+' 640w, '+photo(story.photo)+' 1200w'} sizes="(max-width:640px) 95vw, 802px" alt={scenes[story.photo]+' · AI 연출'}/>
        <figcaption>{scenes[story.photo]} · AI 연출</figcaption>
      </figure>
      <h3>{story.after}</h3><p>{story.next}</p>
      <h3>방문일에 확인할 공식 안내</h3>
      <div className={styles.sources}>{refs.map(([label,href])=><a key={href} href={href} rel="noopener noreferrer" target="_blank">{label} ↗</a>)}</div>
    </section>
    <section id="nearby" className={styles.around}>
      <h2>{s.city} 여행에 더할 주변 명소</h2>
      <div>{story.spots.map(([id,note])=>{
        const place=getTourById(id);
        if(!place)return null;
        return <Link key={id} href={'/places/spot/'+id} prefetch={false}>
          {place.image&&<Image src={place.image} alt={place.title} width={600} height={400} sizes="(max-width:600px) 94vw, 400px"/>}
          <h3>{place.title} →</h3><small>{place.addr}</small><p>{note}</p>
        </Link>;
      })}</div>
      <small>명소 사진과 장소 정보 제공 · 한국관광공사 TourAPI</small>
    </section>
    {localTrips.length>0&&<section className={styles.prose}>
      <h2>하루 더 머문다면 가볼 만한 {s.city} 여행지</h2>
      <p>지도에서 스키장과 가까운 곳을 찾고 이동 순서를 살펴보세요.</p>
      {localTrips.map(trip=><div key={trip.slug}><Link className={styles.back} href={'/winter-travel/'+trip.slug} prefetch={false}>{trip.title} →</Link></div>)}
    </section>}
    <section className={styles.prose}>
      <h2>다른 스키장과 비교하고 싶다면</h2>
      <div className={styles.related}>{related.slice(0,2).map(item=><Link key={item.id} href={'/ski-stays/'+item.id} prefetch={false}>
        <img loading="lazy" width="144" height="96" src={photo(stays.indexOf(item)+1).replace('.webp','-w640.webp')} alt=""/>
        <span><small>{item.city} · AI 연출</small>{stories[item.id as keyof typeof stories].title} →</span>
      </Link>)}</div>
      <Link className={styles.back} href="/ski-stays">전국 스키장 12곳 모두 보기 →</Link>
    </section>
  </article>;
}
