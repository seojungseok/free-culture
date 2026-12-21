"use client";
import Link from "./IntentLink";
import { FormEvent, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { SAVED_KEY, parseSaved, type TripStop } from "@/lib/planner";
import HomeRegionPicker from './HomeRegionPicker';
import HomeNearbyButton from './HomeNearbyButton';
import GamePromoBanner from './GamePromoBanner';
import { useRenderDay } from "./RenderDate";
import { formatKoreanDate, weekendRangeYmd } from "@/lib/dates";
import {homeFilters,homeCandidates} from "@/lib/home-discovery.mjs";
import styles from './HomeExplorer.module.css';

export type HomeItem = { id: string; href: string; title: string; meta: string; image: string; imageAlt?:string; badge: string; area?: string; start?: string; end?: string; kids?:boolean;free?:boolean; description?:string; route?:string[]; duration?:string; tripDuration?:'당일'|'1박2일' };
type Props = { winterFirst:boolean; experienceContent:ReactNode; regional: Record<string, HomeItem[]>; eventItems: HomeItem[]; freeItems: HomeItem[]; kidItems: HomeItem[]; dateItems: HomeItem[]; campItems: HomeItem[]; courseItems: HomeItem[]; winterContent: ReactNode; prepItems: HomeItem[]; placeItems: HomeItem[]; newItems: HomeItem[]; regions: { name: string; href: string }[]; siteName: string };
const savedKey = SAVED_KEY;
const regionalAreas: Record<string, string[]> = { 충청: ["충북", "충남", "대전", "세종"], 경상: ["경북", "경남", "부산", "대구", "울산"], 전라: ["전북", "전남", "광주"], 전국: [] };
const categories = [["🔬", "체험·교육", "/experiences"], ["🎭", "문화행사", "/events"], ["🌿", "나들이", "/places"], ["🗺️", "여행코스", "/course"], ["❄️", "겨울여행", "/winter-travel"], ["🎿", "스키장", "/ski-stays"], ["🚌", "시티투어", "/city-tour"], ["⛺", "캠핑", "/camping"], ["🍽️", "맛집탐방", "/food"], ["🐾", "반려동물 여행", "/pet-travel"], ["👨‍👩‍👧", "아이와 함께", "/kids"], ["💛", "데이트", "/date"], ["🧺", "캠핑요리", "/weekend-prep"]];

export default function HomeExplorer({ winterFirst, experienceContent, regional, eventItems, freeItems, kidItems, dateItems, campItems, courseItems, winterContent, prepItems, placeItems, newItems, regions, siteName }: Props) {
  const routes = [
    ['서울', '덕수궁에서 정동길까지', 'seoul-jeongdong-winter-daytrip', '126509-20261106.webp', '눈 덮인 덕수궁'],
    ['속초', '외옹치에서 속초해변까지', 'gangwon-sokcho-oeongchi-winter','gw-1932003-9463a4b85b.jpg','외옹치에서 바라본 속초 해안선'],
    ['강릉', '경포호 산책과 미디어아트', 'gangwon-gangneung-gyeongpo-arte','gw-2804197-dcf28568b0.jpg','강릉 아르떼뮤지엄의 달과 물결']
  ];
  const [route,setRoute]=useState(0);
  const [city,headline,slug,photo,alt]=routes[route];
  const day = useRenderDay();
  const weekend = weekendRangeYmd(day);
  const currentEventItems = eventItems.filter((item) => item.start && item.end && item.start <= weekend.end && item.end >= weekend.start);
  const currentFreeItems = freeItems.filter((item) => !item.end || item.end >= day);
  const weekendLabel = weekend.start === weekend.end ? formatKoreanDate(weekend.start) : `${formatKoreanDate(weekend.start)} ~ ${formatKoreanDate(weekend.end)}`;
  const router = useRouter(); const [intent,setIntent]=useState("all"); const [query, setQuery] = useState(""); const [region, setRegion] = useState("서울"); const [saved, setSaved] = useState<string[]>([]);
  useEffect(()=>{try{const last=localStorage.getItem('mwohaji-home-region');if(last&&Object.hasOwn(regional,last))setRegion(last);}catch{}},[regional]);
  const chooseRegion=(name:string)=>{setRegion(name);try{localStorage.setItem('mwohaji-home-region',name);}catch{}};
  const picks=homeCandidates(regional[region]||[],intent,day,weekend);
  const regionLinks = regions.filter((item) => (regionalAreas[region] || [region]).includes(item.name));
  useEffect(() => { const sync = () => { try { setSaved(parseSaved(localStorage.getItem(savedKey)).filter(t => t.stops.length === 1).map(t => t.stops[0].href)); } catch {} }; sync(); window.addEventListener("trip-saved", sync); window.addEventListener("storage", sync); return () => { window.removeEventListener("trip-saved", sync); window.removeEventListener("storage", sync); }; }, []);
  const submit = (event: FormEvent) => { event.preventDefault(); if (query.trim()) router.push(`/search?q=${encodeURIComponent(query.trim())}`); };
  const toggleSave = (item: HomeItem) => { try { const old = parseSaved(localStorage.getItem(savedKey)); const exists = old.some(t => t.stops.length === 1 && t.stops[0].href === item.href); if (!exists && old.length >= 100) { alert("보관함은 최대 100개까지 저장할 수 있어요."); return; } const kind: TripStop["kind"] = item.id.startsWith("event-") ? "event" : item.id.startsWith("camp-") ? "camp" : item.id.startsWith("course-") || item.id.startsWith("date-") ? "course" : "place"; const next = exists ? old.filter(t => !(t.stops.length === 1 && t.stops[0].href === item.href)) : [{ id: item.id, title: item.title, stops: [{ id: item.id, title: item.title, href: item.href, area: item.area || "", image: item.image, start: item.start, end: item.end, kind }] }, ...old]; localStorage.setItem(savedKey, JSON.stringify(next)); window.dispatchEvent(new Event("trip-saved")); } catch { alert("브라우저에서 저장을 허용한 뒤 다시 시도해 주세요."); } };
  return <div className={'home-explorer '+styles.home}>
    <section className={styles.cover} data-weekend-guide="" aria-label="주말 여행 추천">
      <img key={photo} className={styles.scenery} src={'/winter-photos/'+photo} alt={alt} fetchPriority="high" width="940" height="620"/>
      <div className={styles.find}>
      <Link href="/weekend" className={styles.when}>{weekendLabel} 일정 보기 ↗</Link>
      <h1 className={styles.homeTitle}>이번 주말, 어디 갈까요?</h1>
      <form action="/search" method="get" onSubmit={submit} className={styles.searchForm} role="search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>
        <input name="q" type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="지역, 축제, 캠핑요리 검색" aria-label="지역·축제·여행지·캠핑요리 검색"/>
        <button type="submit">검색</button>
      </form>
      <nav className={styles.shortcuts} aria-label="지역과 주제 바로 찾기">
        <Link href={'/search?q='+encodeURIComponent(city)}>{city} 전체 검색</Link>
        <Link href="/playgrounds">놀이터</Link>
        <Link href="/weekend-prep">캠핑요리</Link>
        <Link href="/winter-travel">겨울 코스</Link>
      </nav>
      </div>
      <div className={styles.story}>
       <div className={styles.cities}>{routes.map(([name],i)=><button key={name} type="button" aria-pressed={route===i} onClick={()=>setRoute(i)}>{name}</button>)}</div>
       <Link aria-live="polite" href={'/winter-travel/'+slug}>{headline} →</Link>
       <small>{city} · 사진 {route===0?'한국관광공사 이범수':'한국관광공사 TourAPI'}</small>
      </div>
    </section>
    <nav className={styles.categories} aria-label="여행 카테고리"><div className={styles.categoryGrid}>{categories.filter(item=>item[2]!=='/pet-travel').map(([icon,label,href],index)=><Link key={label} href={href} prefetch={index<5?undefined:false} className={styles.category+(['/winter-travel','/ski-stays'].includes(href)?' '+styles.seasonCategory:'')}><span className={styles.categoryIcon} aria-hidden="true">{icon}</span><span>{label}</span></Link>)}</div></nav>
    <nav className={styles.quickNav} aria-label="빠른 나들이 찾기"><HomeNearbyButton/><Link href="/weekend">이번 주말</Link><Link href="/plan">맞춤 추천</Link><Link href="/saved">♡ 보관함</Link></nav>
    {currentFreeItems.length>0&&<Section title="무료 공연·전시와 체험" href="/free" description="일부 무료 행사는 대상과 신청 조건을 확인하세요."><Rail items={currentFreeItems} saved={saved} toggleSave={toggleSave}/></Section>}
    {winterFirst ? winterContent : experienceContent}
    <Section title="지역별 나들이" href="/places">
      <div className={styles.filterRow} role="group" aria-label="나들이 지역">{Object.keys(regional).map(name=><button type="button" key={name} onClick={()=>chooseRegion(name)} aria-pressed={region===name} className={styles.regionChip}>{name}</button>)}</div>
      <div role="group" aria-label="나들이 조건" className={styles.intentRow}>{homeFilters.map(([value,label])=><button type="button" key={value} onClick={()=>setIntent(value)} aria-pressed={intent===value} className={styles.intentChip}>{label}</button>)}</div>
      <p className={styles.resultsLabel} aria-live="polite">{region} · {intent==='all'?'가볼 만한 곳':homeFilters.find(([value])=>value===intent)?.[1]}</p>
      <Rail items={picks} limit={4} saved={saved} toggleSave={toggleSave} emptyMessage="선택한 지역·조건의 후보가 없습니다. 아래 지역 전체 목록에서 더 찾아보세요."/>
      <nav className={styles.regionLinks} aria-label={region+' 지역 전체 둘러보기'}>{regionLinks.map(item=><Link key={item.name} href={item.href} prefetch={false}>{item.name} 전체 둘러보기 →</Link>)}{region==='전국'&&<Link href="#home-region-title">방문할 지역 고르기 ↓</Link>}</nav>
    </Section>
    {winterFirst ? experienceContent : winterContent}

    {kidItems.length>0&&<Section title="아이와 어디 가지?" href="/kids"><Rail items={kidItems} saved={saved} toggleSave={toggleSave}/></Section>}
    {dateItems.length>0&&<Section title="데이트·드라이브" href="/date" description="카페·산책·식사를 묶은 방문 후보예요. 상세에서 방문 순서와 실제 이동 경로를 확인하세요."><Rail items={dateItems} saved={saved} toggleSave={toggleSave}/></Section>}
    {currentEventItems.length>0&&<Section title="이번 주말 행사" href="/weekend" description={weekendLabel+' 일정'}><Rail items={currentEventItems} saved={saved} toggleSave={toggleSave}/></Section>}
    {courseItems.length>0&&<Section title="여행코스" href="/course"><Rail items={courseItems} saved={saved} toggleSave={toggleSave}/></Section>}
    {campItems.length>0&&<Section title="캠핑" href="/camping"><Rail items={campItems} saved={saved} toggleSave={toggleSave}/></Section>}
    {prepItems.length>0&&<Section title="캠핑요리" href="/weekend-prep"><Rail items={prepItems} saved={saved} toggleSave={toggleSave}/></Section>}
    {placeItems.length>0&&<Section title="대표 장소" href="/places"><Rail items={placeItems} saved={saved} toggleSave={toggleSave}/></Section>}
    {newItems.length>0&&<Section title="새로 둘러볼 콘텐츠" href="/places"><Rail items={newItems} saved={saved} toggleSave={toggleSave}/></Section>}
    <HomeRegionPicker regions={regions}/>
    <GamePromoBanner/>
  </div>;
}
function Section({title,href,description,children}:{title:string;href:string;description?:string;children:React.ReactNode}){
 return <section className={styles.section}><div className={styles.sectionHeading}><div><h2>{title}</h2>{description&&<p>{description}</p>}</div><Link href={href} className={styles.moreLink}>더보기 <span aria-hidden="true">›</span></Link></div>{children}</section>;
}
function Rail({items,saved,toggleSave,limit=4,emptyMessage="추천할 콘텐츠를 준비하고 있어요."}:{items:HomeItem[];saved:string[];toggleSave:(item:HomeItem)=>void;limit?:number;emptyMessage?:string}){
 if(!items.length)return <p className={styles.empty}>{emptyMessage}</p>;
 return <div className={styles.cardGrid}>{items.slice(0,limit).map((item,index)=><article key={item.id} className={styles.card}><Link href={item.href} prefetch={index===0?undefined:false} className={styles.cardLink}><div className={styles.cardImage}>{item.image?.trim()&&<img src={item.image} alt={item.imageAlt||item.title} onError={event=>{event.currentTarget.hidden=true;}} loading="lazy" decoding="async" width={360} height={225}/>}<span className={item.id.startsWith("prep-")?"camp-dish-label":styles.cardBadge}>{item.badge}</span></div><div className={styles.cardBody}><h3>{item.id.startsWith("prep-")?item.title.split(" | ")[0]:item.title}</h3><p className={styles.cardMeta}>{item.meta}</p></div></Link><button type="button" onClick={()=>toggleSave(item)} aria-label={item.title+' '+(saved.includes(item.href)?'보관 취소':'보관')} aria-pressed={saved.includes(item.href)} className={styles.saveButton}>{saved.includes(item.href)?'♥':'♡'}</button></article>)}</div>;
}
