import type {Metadata} from 'next';
import Link from 'next/link';
import {SITE} from '@/lib/site';
import {withSearchMetadata} from '@/lib/searchMetadata';
import stays from '@/data/ski-stays.json';
import stories from '@/data/ski-stories.json';
import WinterFoodCoupang from '@/components/WinterFoodCoupang';
import Compare from './Compare';
import styles from './ski.module.css';

const title='전국 스키장 숙소 12곳 비교 | 인원과 침대 수로 고르는 가족 여행 숙소';
const description='곤지암, 비발디파크, 용평, 휘닉스 평창, 무주 등 스키장 12곳의 객실 정원과 침대, 취사 조건을 비교하고 1인당 여행 경비를 계산해 보세요.';
const url=SITE.url+'/ski-stays';
const titles=Object.fromEntries(Object.entries(stories).map(([key,story])=>[key,story.title]));
export const metadata:Metadata=withSearchMetadata({title,description,alternates:{canonical:url},openGraph:{type:'website',title,description,url,images:[{url:SITE.url+'/ski-photos/14.webp',alt:'눈 위에서 시작하는 아침 스키 강습 · AI 연출'}]}});
export default function SkiStays(){
 const schema=[
  {'@context':'https://schema.org','@type':'CollectionPage',name:title,description,url,datePublished:'2026-12-09',author:{'@type':'Organization',name:SITE.name,url:SITE.url}},
  {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[['홈',''],['겨울여행','/winter-travel'],['스키장 숙소','/ski-stays']].map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:SITE.url+path}))},
  {'@context':'https://schema.org','@type':'ItemList',numberOfItems:stays.length,itemListElement:stays.map((s,i)=>({'@type':'ListItem',position:i+1,name:titles[s.id],url:url+'/'+s.id}))}
 ];
 return <article className={styles.guide}>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>
  <nav aria-label="현재 위치"><Link href="/">홈</Link> / <Link href="/winter-travel">겨울여행</Link> / 스키장 숙소</nav>
  <p className={styles.notice}>[광고] 세시간전 제휴 링크를 통한 예약과 토스쇼핑 쉐어링크를 통한 구매 시 수수료를 지급받습니다.</p>
  <header className={styles.album}>
    <img src="/ski-photos/14.webp" srcSet="/ski-photos/14-w640.webp 640w, /ski-photos/14.webp 1200w" sizes="(max-width:640px) 95vw, 992px" width="1200" height="800" fetchPriority="high" alt="아침 스키 강습을 담은 AI 연출 이미지"/>
    <div>
    <span>겨울 여행 가이드　/　1박 2일</span>
    <h1>전국 스키장 숙소<br/>12곳 비교</h1>
    <p>객실과 여행 경비, 주변 명소까지</p>
    </div>
    <small>AI 연출</small>
  </header>
  <div className={styles.quick}><Link href="/ski-stays/guides">스키 가이드 20편</Link><Link href="/ski-stays/guides/gangwon-weather">지역별 날씨</Link><Link href="/ski-stays/guides#sled">눈썰매장 10편</Link><a href="#resorts">지역별 여행 글 12편 ↓</a><a href="#cost">1인당 경비 계산하기 ↓</a></div>
  <Compare titles={titles}/>
  <section className={styles.lead}>
   <h2>네 식구가 잘 방, ‘스탠다드’면 충분할까요?</h2>
   <p><Link href="/ski-stays/yongpyong">용평 타워콘도</Link>는 같은 스탠다드라도 온돌은 4명, 트윈은 3명까지예요. 평창에서 아이를 먼저 재우고 거실을 쓰고 싶다면 방이 따로 있는 <Link href="/ski-stays/phoenix">휘닉스 그린동</Link>도 비교해 보세요.</p>
   <p>아침 일찍 스키를 탈 계획이라면 장비 대여점의 위치도 살펴보세요. 하이원처럼 스키하우스가 두 곳인 단지에서는 어느 건물에 묵느냐에 따라 장비를 들고 걷는 길이 달라집니다.</p>
  </section>
  <WinterFoodCoupang slot="rail"/>
  <section className={styles.lead}>
   <h2>첫날 오후부터 다음 날 아침까지</h2>
   <p><strong>도착 전</strong>　슬로프 개방 여부와 장비 대여 마감 시각을 먼저 보세요. 객실에 들어가기 전부터 스키를 탈 계획이면 짐 보관소와 탈의실 위치도 표시해 두세요.</p>
   <p><strong>스키를 마친 뒤</strong>　젖은 장갑과 고글을 마른 옷과 분리하고, 다음 날 돌려줄 장비와 반납 영수증은 한곳에 모아 두세요. 늦게 입실한다면 프런트 운영 시간도 확인하세요.</p>
   <p><strong>체크아웃 전</strong>　아침에 한 번 더 탈지, 짐을 싣고 근처를 둘러볼지 정하세요. 눈이나 바람 때문에 일정이 바뀔 수 있으니 숙박과 리프트권의 취소 기한을 따로 기록해 두면 좋습니다.</p>
   <Link href="/winter-travel">스키를 쉬는 날 가볼 만한 겨울 여행지 →</Link>
  </section>
  <p className={styles.notice}>객실 정보 확인일 2026년 12월 9일 · 각 시설과 한국관광공사 안내 기준입니다. 방문일의 슬로프 운영, 객실 판매 여부와 요금은 시설별로 확인하세요.</p>
 </article>;
}
