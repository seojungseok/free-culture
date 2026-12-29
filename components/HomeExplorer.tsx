"use client";
import Link from "./IntentLink";
import { useLinkStatus } from "next/link";
import { FormEvent, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { SAVED_KEY, parseSaved, type TripStop } from "@/lib/planner";
import HomeRegionPicker from './HomeRegionPicker';
import HomeNearbyButton from './HomeNearbyButton';
import { useRenderDay } from "./RenderDate";
import { formatKoreanDate, weekendRangeYmd } from "@/lib/dates";
import {homeFilters,homeCandidates} from "@/lib/home-discovery.mjs";
import styles from './HomeExplorer.module.css';

export type HomeItem = { id: string; href: string; title: string; meta: string; image: string; imageAlt?:string; badge: string; area?: string; start?: string; end?: string; kids?:boolean;free?:boolean; description?:string; route?:string[]; duration?:string; tripDuration?:'당일'|'1박2일' };
type Props = { extraGroups: {title:string;href:string;items:HomeItem[]}[]; performances:HomeItem[]; upcoming:HomeItem[]; experienceContent:ReactNode; regional: Record<string, HomeItem[]>; eventItems: HomeItem[]; freeItems: HomeItem[]; kidItems: HomeItem[]; dateItems: HomeItem[]; campItems: HomeItem[]; courseItems: HomeItem[]; winterContent: ReactNode; prepItems: HomeItem[]; placeItems: HomeItem[]; newItems: HomeItem[]; regions: { name: string; href: string }[]; siteName: string };
const savedKey = SAVED_KEY;
const regionalAreas: Record<string, string[]> = { 충청: ["충북", "충남", "대전", "세종"], 경상: ["경북", "경남", "부산", "대구", "울산"], 전라: ["전북", "전남", "광주"], 전국: [] };
const categories = [
  ["🎭","문화행사","/events"],["🎟️","무료행사","/free"],["🔬","체험·교육","/experiences"],["🌿","나들이","/places"],
  ["🗺️","여행코스","/course"],["🚌","시티투어","/city-tour"],["❄️","겨울여행","/winter-travel"],["🎿","스키장","/ski-stays"],
  ["👨‍👩‍👧","아이와 함께","/kids"],["🛝","놀이터","/playgrounds"],["🐾","반려동물 여행","/pet-travel"],["💛","데이트","/date"],
  ["⛺","캠핑","/camping"],["🧺","캠핑요리","/weekend-prep"],["🍽️","맛집탐방","/food"],["🎮","미니게임","/game"],
];

function CategoryIcon({ icon }: { icon: string }) {
  const { pending } = useLinkStatus();
  return <span className={styles.categoryIcon} aria-hidden="true">
    {pending ? <span className="block h-5 w-5 rounded-full border-2 border-slate-300 border-t-brandblue motion-safe:animate-spin" /> : icon}
  </span>;
}

export default function HomeExplorer({ extraGroups, performances, upcoming, experienceContent, regional, eventItems, freeItems, kidItems, dateItems, campItems, courseItems, winterContent, prepItems, placeItems, newItems, regions, siteName }: Props) {
  const [regionsOpen, setRegionsOpen] = useState(false);
  useEffect(() => {
    const reveal = () => {
      if (location.hash === "#home-region-title") setRegionsOpen(true);
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);

  const routes = [
    ['서울', '덕수궁에서 정동길까지', 'seoul-jeongdong-winter-daytrip', 'home-winter-0-v1.webp', '눈 덮인 덕수궁'],
    ['속초', '외옹치에서 속초해변까지', 'gangwon-sokcho-oeongchi-winter','home-winter-1-v1.webp','외옹치에서 바라본 속초 해안선'],
    ['강릉', '경포호 산책과 미디어아트', 'gangwon-gangneung-gyeongpo-arte','home-winter-2-v1.webp','강릉 아르떼뮤지엄의 달과 물결']
  ];
  const day = useRenderDay();
  const shows = performances.filter(item => item.start && item.end && item.start <= weekendRangeYmd(day).end && item.end >= day);
  const soon = upcoming.filter(item => item.start && item.start > day);
  const weekend = weekendRangeYmd(day);
  const currentEventItems = eventItems.filter((item) => item.start && item.end && item.start <= weekend.end && item.end >= weekend.start);
  const currentFreeItems = freeItems.filter((item) => !item.end || item.end >= day);
  const weekendLabel = weekend.start === weekend.end ? formatKoreanDate(weekend.start) : `${formatKoreanDate(weekend.start)} ~ ${formatKoreanDate(weekend.end)}`;
  const router = useRouter(); const [intent,setIntent]=useState("all"); const [region, setRegion] = useState("서울"); const [saved, setSaved] = useState<string[]>([]);
  useEffect(()=>{try{const last=localStorage.getItem('mwohaji-home-region');if(last&&Object.hasOwn(regional,last))setRegion(last);}catch{}},[regional]);
  const chooseRegion=(name:string)=>{setRegion(name);try{localStorage.setItem('mwohaji-home-region',name);}catch{}};
  const picks=homeCandidates(regional[region]||[],intent,day,weekend);
  const regionLinks = regions.filter((item) => (regionalAreas[region] || [region]).includes(item.name));
  useEffect(() => { const sync = () => { try { setSaved(parseSaved(localStorage.getItem(savedKey)).filter(t => t.stops.length === 1).map(t => t.stops[0].href)); } catch {} }; sync(); window.addEventListener("trip-saved", sync); window.addEventListener("storage", sync); return () => { window.removeEventListener("trip-saved", sync); window.removeEventListener("storage", sync); }; }, []);
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const query = new FormData(event.currentTarget).get("q")?.toString().trim(); if (query) router.push(`/search?q=${encodeURIComponent(query)}`); };
  const toggleSave = (item: HomeItem) => { try { const old = parseSaved(localStorage.getItem(savedKey)); const exists = old.some(t => t.stops.length === 1 && t.stops[0].href === item.href); if (!exists && old.length >= 100) { alert("보관함은 최대 100개까지 저장할 수 있어요."); return; } const kind: TripStop["kind"] = item.id.startsWith("food-") ? "food" : item.id.startsWith("pet-") ? "pet" : item.id.startsWith("bus-") ? "course" : item.id.startsWith("event-") ? "event" : item.id.startsWith("camp-") ? "camp" : item.id.startsWith("course-") || item.id.startsWith("date-") ? "course" : "place"; const next = exists ? old.filter(t => !(t.stops.length === 1 && t.stops[0].href === item.href)) : [{ id: item.id, title: item.title, stops: [{ id: item.id, title: item.title, href: item.href, area: item.area || "", image: item.image, start: item.start, end: item.end, kind }] }, ...old]; localStorage.setItem(savedKey, JSON.stringify(next)); window.dispatchEvent(new Event("trip-saved")); } catch { alert("브라우저에서 저장을 허용한 뒤 다시 시도해 주세요."); } };
  return <div className={'home-explorer '+styles.home}>
    <h1 className="sr-only">주말에 뭐하지?</h1>
    <WeekendBanners/>
    <div className={styles.discovery}>
      <form action="/search" method="get" onSubmit={submit} className={styles.searchForm} role="search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>
        <input name="q" type="search" placeholder="지역·공연·체험 검색" aria-label="지역·축제·여행지·캠핑요리 검색"/>
        <button type="submit">검색</button>
      </form>
    </div>
    <nav className={styles.categories} aria-label="여행 카테고리"><div className={styles.categoryGrid}>{categories.map(([icon,label,href],index)=><Link key={label} href={href} prefetch={index<5?undefined:false} className={styles.category}><CategoryIcon icon={icon}/><span>{label}</span></Link>)}</div></nav>
    <nav className={styles.quickNav} aria-label="빠른 나들이 찾기"><HomeNearbyButton/><Link href="/weekend" aria-label={weekendLabel+" 일정 보기"}>이번 주말</Link><Link href="/plan">맞춤 추천</Link><Link href="/saved">♡ 보관함</Link></nav>
    <div id="home-events">
      <Section title={shows.length ? "이번 주 문화공연" : soon.length ? "다가오는 문화행사" : "이번 주말 문화행사"} href="/events">
        <Rail items={shows.length ? shows : soon.length ? soon : currentEventItems} saved={saved} toggleSave={toggleSave} emptyMessage="새 일정은 문화행사 목록에서 확인하세요."/>
      </Section>
    </div>
    <div id="home-winter">
      <Section title="겨울 여행지" href="/winter-travel" description="오늘은 어떤 길을 걸을까요? 사진을 누르면 하루 코스와 들를 곳을 볼 수 있어요.">
        <div className={styles.winterPicks}>
          {routes.map(([name,title,slug,photo,alt],i)=><article key={slug}>
            <Link className={styles.winterPhoto} href={'/winter-travel/'+slug} prefetch={false}>
              <img src={'/'+photo} alt={alt} width="720" height="480" decoding="async" loading="lazy" fetchPriority="low"/>
              <strong>{name}</strong>
              <span>{title}</span>
            </Link>
            <p className="col-span-full px-1 pt-2 text-sm leading-6 text-slate-700">{[
              "도심에서 짧게 걷고 싶다면 덕수궁을 먼저 둘러보고, 남은 시간에 맞춰 정동길 산책을 더해 보세요.",
              "바다를 따라 걷는 날엔 외옹치 바다향기로의 개방 여부부터 확인하세요. 통제 중이면 속초해변에서 시작해요.",
              "추위를 많이 탄다면 경포호를 한 바퀴 다 돌기보다 호숫가를 잠깐 걷고 실내 전시를 길게 즐겨 보세요."
            ][i]}</p>
            <Link className={styles.citySearch} href={'/search?q='+encodeURIComponent(name)}>{name} 전체 검색 ↗</Link>
            <small>사진 · {i===0?'한국관광공사 이범수':'한국관광공사 TourAPI'}</small>
          </article>)}
        </div>
      </Section>
    </div>
    {experienceContent}
    {currentFreeItems.length>0&&<Section title="무료 공연·전시와 체험" href="/free" description="일부 무료 행사는 대상과 신청 조건을 확인하세요."><Rail items={currentFreeItems} saved={saved} toggleSave={toggleSave}/></Section>}
    {winterContent}
    <Section title="지역별 나들이" href="/places">
      <div className={styles.filterRow} role="group" aria-label="나들이 지역">{Object.keys(regional).map(name=><button type="button" key={name} onClick={()=>chooseRegion(name)} aria-pressed={region===name} className={styles.regionChip}>{name}</button>)}</div>
      <div role="group" aria-label="나들이 조건" className={styles.intentRow}>{homeFilters.map(([value,label])=><button type="button" key={value} onClick={()=>setIntent(value)} aria-pressed={intent===value} className={styles.intentChip}>{label}</button>)}</div>
      <p className={styles.resultsLabel} aria-live="polite">{region} · {intent==='all'?'가볼 만한 곳':homeFilters.find(([value])=>value===intent)?.[1]}</p>
      <Rail items={picks} limit={4} saved={saved} toggleSave={toggleSave} emptyMessage="선택한 지역·조건의 후보가 없습니다. 아래 지역 전체 목록에서 더 찾아보세요."/>
      <nav className={styles.regionLinks} aria-label={region+' 지역 전체 둘러보기'}>{regionLinks.map(item=><Link key={item.name} href={item.href} prefetch={false}>{item.name} 전체 둘러보기 →</Link>)}{region==='전국'&&<a href="#home-region-title" onClick={() => setRegionsOpen(true)}>방문할 지역 고르기 ↓</a>}</nav>
    </Section>


    {kidItems.length>0&&<Section title="아이와 어디 가지?" href="/kids"><Rail items={kidItems} saved={saved} toggleSave={toggleSave}/></Section>}
    {dateItems.length>0&&<Section title="데이트·드라이브" href="/date" description="카페·산책·식사를 묶은 방문 후보예요. 상세에서 방문 순서와 실제 이동 경로를 확인하세요."><Rail items={dateItems} saved={saved} toggleSave={toggleSave}/></Section>}
    {currentEventItems.length>0&&<Section title="이번 주말 행사" href="/weekend" description={weekendLabel+' 일정'}><Rail items={currentEventItems} saved={saved} toggleSave={toggleSave}/></Section>}
    {courseItems.length>0&&<Section title="여행코스" href="/course"><Rail items={courseItems} saved={saved} toggleSave={toggleSave}/></Section>}
    {campItems.length>0&&<Section title="캠핑" href="/camping"><Rail items={campItems} saved={saved} toggleSave={toggleSave}/></Section>}
    {prepItems.length>0&&<Section title="캠핑요리" href="/weekend-prep"><Rail items={prepItems} saved={saved} toggleSave={toggleSave}/></Section>}
    {placeItems.length>0&&<Section title="대표 장소" href="/places"><Rail items={placeItems} saved={saved} toggleSave={toggleSave}/></Section>}
    {newItems.length>0&&<Section title="새로 둘러볼 콘텐츠" href="/places"><Rail items={newItems} saved={saved} toggleSave={toggleSave}/></Section>}
    {extraGroups.map(group => group.items.length ? <Section key={group.href} title={group.title} href={group.href}>
      <Rail items={group.items} saved={saved} toggleSave={toggleSave}/>
    </Section> : null)}
    <HomeRegionPicker regions={regions} open={regionsOpen} setOpen={setRegionsOpen} />
  </div>;
}
function Section({title,href,description,children}:{title:string;href:string;description?:string;children:React.ReactNode}){
 return <section className={styles.section}><div className={styles.sectionHeading}><div><h2>{title}</h2>{description&&<p>{description}</p>}</div><Link href={href} className={styles.moreLink}>더보기 <span aria-hidden="true">›</span></Link></div>{children}</section>;
}
function Rail({items,saved,toggleSave,limit=4,emptyMessage="추천할 콘텐츠를 준비하고 있어요."}:{items:HomeItem[];saved:string[];toggleSave:(item:HomeItem)=>void;limit?:number;emptyMessage?:string}){
 const [expanded,setExpanded]=useState(false);
 if(!items.length)return <p className={styles.empty}>{emptyMessage}</p>;
 return <><div className={styles.cardGrid}>{items.slice(0,expanded ? 8 : limit).map((item,index)=><article key={item.id} className={styles.card}><Link href={item.href} prefetch={index===0?undefined:false} className={styles.cardLink}><div className={styles.cardImage}>{item.image?.trim()&&<img src={item.image} alt={item.imageAlt||item.title} onError={event=>{event.currentTarget.hidden=true;}} loading="lazy" decoding="async" width={360} height={225}/>}<span className={item.id.startsWith("prep-")?"camp-dish-label":styles.cardBadge}>{item.badge}</span></div><div className={styles.cardBody}><h3>{item.id.startsWith("prep-")?item.title.split(" | ")[0]:item.title}</h3><p className={styles.cardMeta}>{item.meta}</p></div></Link><button type="button" onClick={()=>toggleSave(item)} aria-label={item.title+' '+(saved.includes(item.href)?'보관 취소':'보관')} aria-pressed={saved.includes(item.href)} className={styles.saveButton}>{saved.includes(item.href)?'♥':'♡'}</button></article>)}</div>
 {items.length>limit && <button type="button" aria-expanded={expanded} className={styles.reveal} onClick={()=>setExpanded(!expanded)}>{expanded ? "접기 ↑" : "추천 "+(Math.min(items.length,8)-limit)+"개 더 보기 ↓"}</button>}</>;
}

const slides = [
  { image: "learn", title: "아이와 함께", line: "작은 손으로 빚는 주말", query: "체험", hint: "우리 동네에서 아이와 즐길 체험을 찾아보세요.", action: "전국 체험 찾기" },
  { image: "concert", title: "문화공연", line: "공연 보러 갈까?", query: "공연", hint: "가까운 공연장과 공연 일정을 확인하세요.", action: "전국 공연 찾기" },
  { image: "snow", title: "겨울여행", line: "눈길 따라 떠나요", query: "겨울여행", hint: "당일치기부터 1박 2일까지, 겨울 추천 코스", action: "겨울 여행지 보기" },
];

function WeekendBanners() {
  const [active,setActive] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  function goTo(index: number) {
    const el = track.current;
    if (el) el.scrollTo({left: index * el.clientWidth});
  }
  return <section className={styles.cover} data-weekend-guide="" aria-label="주말 추천" aria-roledescription="슬라이드">
    <div className={styles.track} ref={track} onScroll={event=>{
      const el=event.currentTarget;
      setActive(Math.max(0,Math.min(slides.length-1,Math.round(el.scrollLeft/el.clientWidth))));
    }}>
      {slides.map(({image,title,line,query,hint,action},index)=>
        <a key={image} href={image==="snow"?"/winter-travel":"/search?q="+encodeURIComponent(query)} className={styles.slide} data-light={image==="snow"} tabIndex={active===index?0:-1} aria-hidden={active!==index}>
          <img className={styles.scenery} src={"/weekend-"+image+"-1600.webp"}
            srcSet={"/weekend-"+image+"-800.webp 800w, /weekend-"+image+"-1600.webp 1600w"}
            sizes="(max-width:799px) 100vw, (max-width:1240px) 760px, 1088px"
            alt="" loading={index===0?"eager":"lazy"} fetchPriority={index===0?"high":"low"} width="1600" height="640"/>
          <div className={styles.copy}>
            <em>{title}</em>
            <strong>{line}</strong>
            <p>{hint}</p>
            <span>{action} <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></span>
          </div>
        </a>)}
    </div>
    <button type="button" className={styles.nextSlide} aria-label={"다음 배너 보기, "+slides[(active+1)%slides.length].title}
      onClick={()=>goTo((active+1)%slides.length)}>
      <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 5 7 7-7 7"/></svg>
    </button>
    <small>AI 연출</small>
  </section>;
}
