import CategoryHeader from "@/components/CategoryHeader";
import type {Metadata} from 'next';
import Link from 'next/link';
import {SITE} from '@/lib/site';
import {withSearchMetadata} from '@/lib/searchMetadata';
import stays from '@/data/ski-stays.json';
import guides from '@/data/ski-guides.json';
import profiles from '@/data/ski-profiles.json';
import Compare from './Compare';
import styles from './ski.module.css';

const title='전국 스키장 12곳 비교 | 초급 코스와 날씨, 스키 여행 경비';
const description='곤지암부터 무주까지 스키장별 초급 코스와 리프트, 장비 반납 동선을 살펴보세요. 지역별 예보를 비교하고 스키를 타는 인원에 맞춰 여행 경비를 계산할 수 있어요.';
const url=SITE.url+'/ski-stays';
const titles=Object.fromEntries(guides.filter(g=>g.category==='스키장별 안내').map(g=>[g.ids[0],{slug:g.slug,title:g.short,address:profiles[g.ids[0] as keyof typeof profiles].address}]));
export const metadata:Metadata=withSearchMetadata({title,description,alternates:{canonical:url},openGraph:{type:'website',title,description,url,images:[{url:SITE.url+'/ski-photos/14.webp',alt:'눈 위에서 시작하는 아침 스키 강습 · AI 연출'}]}});
export default function SkiStays(){
 const schema=[
  {'@context':'https://schema.org','@type':'CollectionPage',name:title,description,url,datePublished:'2026-12-09',author:{'@type':'Organization',name:SITE.name,url:SITE.url}},
  {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[['홈',''],['겨울여행','/winter-travel'],['스키장','/ski-stays']].map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:SITE.url+path}))},
  {'@context':'https://schema.org','@type':'ItemList',numberOfItems:stays.length,itemListElement:stays.map((s,i)=>({'@type':'ListItem',position:i+1,name:s.resort,url:url+'/guides/'+titles[s.id].slug}))}
 ];
 return <><CategoryHeader category="ski-stays" description={<>전국 스키장 12곳의 슬로프 난이도와 주변 시설, 예상 경비를 비교해 보세요.</>} /><article className={styles.guide}>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>
  <nav aria-label="현재 위치"><Link href="/">홈</Link> / <Link href="/winter-travel">겨울여행</Link> / 스키장</nav>
  <header className={styles.album}>
    <img src="/ski-photos/14.webp" srcSet="/ski-photos/14-w640.webp 640w, /ski-photos/14.webp 1200w" sizes="(max-width:640px) 95vw, 992px" width="1200" height="800" fetchPriority="high" alt="아침 스키 강습을 담은 AI 연출 이미지"/>
    <div>
    <span>겨울 여행 가이드</span>
    <strong className="block text-2xl font-black">첫 강습부터 야간 스키까지</strong>
    </div>
    <small>AI 연출</small>
  </header>
  <div className={styles.quick}><Link href="/ski-stays/guides">스키 가이드 전체 보기</Link><Link href="/ski-stays/guides/gangwon-weather">지역별 날씨</Link><Link href="/ski-stays/guides#sled">눈썰매장 10편</Link><a href="#resorts">스키장별 코스와 주소 ↓</a><a href="#cost">1인당 경비 계산하기 ↓</a></div>
  <section className={styles.lead}>
   <h2>어떤 하루를 보내고 싶으세요?</h2>
   <p>처음 배우는 날이라면 <Link href="/ski-stays/guides/rental-check">장비 대여 순서</Link>부터 살펴보세요. <Link href="/ski-stays/guides/lift-pass-hours">리프트권이 몇 시간 필요한지</Link>, 장비를 착용하고 어디로 모이는지 알면 도착 시간을 정하기 쉬워요.</p>
   <p>퇴근 후에는 <Link href="/ski-stays/guides/gyeonggi-afterwork">곤지암과 지산의 야간 코스</Link>를 비교해 보세요. 아이와 눈썰매도 탈 계획이라면 <Link href="/ski-stays/guides/gangwon-sled-comparison">홍천과 평창의 눈썰매장</Link>에서 보호자 표가 필요한지 먼저 확인하세요.</p>
  </section>
  <Compare titles={titles}/>
 </article></>;
}
