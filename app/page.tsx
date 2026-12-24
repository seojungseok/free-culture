import { getIntro, isUsefulVisitText } from "@/lib/tourExtra";
import { getAllRestaurants } from "@/lib/food";
import { getPetTravelPlaces } from "@/lib/petTravel";
import { getCityTours } from "@/lib/cityTours";
import { withSearchMetadata } from '@/lib/searchMetadata';
import {filterExperiences} from '@/lib/experienceData';
import {getRecommendedPlaygroundGuides} from '@/lib/playgroundData';
import ExperienceHome from '@/components/ExperienceHome';
import PlaygroundHome from '@/components/PlaygroundHome';
import type { Metadata } from "next";
import HomeExplorer, { type HomeItem } from "@/components/HomeExplorer";
import { getWeekend, getFree, getUpcoming, getAllEvents } from "@/lib/data";
import { getAllPlaces } from "@/lib/tour";
import { getIndexableCourses, slimCourse } from "@/lib/courses";
import { getAllCamps } from "@/lib/camping";
import { getDateCourses } from "@/lib/dateCourses";
import { SIDO_LIST, SIDO_SLUG } from "@/lib/classify";
import { SITE } from "@/lib/site";
import { fmtRange } from "@/lib/format";
import { todayYmd, weekendRangeYmd } from "@/lib/dates";
import { eventContentsText } from "@/lib/eventContents";
import HomeWinterCourses from '@/components/HomeWinterCourses';
import { getPrepArticles, isCookingPrepArticle, cookingCategory } from "@/lib/weekend-prep/data";
import { getAllArticles } from "@/lib/articles";
import { hasSubstantivePlaceInfo, hasSubstantiveCampInfo } from "@/lib/placeQuality";

export const revalidate = 60;
export const metadata: Metadata = withSearchMetadata({
  title: { absolute: "이번 주말 어디 가지? 전국 가볼만한 곳·축제·여행코스 추천 · 주말에 뭐하지?" },
  description: "이번 주말 무료 공연과 전시, 지역 축제의 일정과 관람료를 확인하세요. 아이와 갈 놀이터와 체험, 근처 맛집과 여행코스도 찾아보세요.",
  alternates: { canonical: "/" },
});

const regionGroups: Record<string, string[]> = {
  서울: ["서울"], 경기: ["경기"], 인천: ["인천"], 강원: ["강원"],
  충청: ["충북", "충남", "대전", "세종"], 경상: ["경북", "경남", "부산", "대구", "울산"],
  전라: ["전북", "전남", "광주"], 제주: ["제주"], 전국: [],
};

function eventItem(event: ReturnType<typeof getWeekend>[number]): HomeItem {
  return { id: `event-${event.id}`, href: `/event/${event.id}`, title: eventContentsText(event.seoTitle || event.title), meta: [event.area, event.scheduleLabel || fmtRange(event.startDate, event.endDate)].filter(Boolean).join(" · "), image: event.imgUrl || "", badge: promotedEvent(event) ? "무료 행사" : event.realmName || "문화행사", area: event.area, start: event.startDate, end: event.endDate, kids:event.audiences?.includes('kids'),free:event.priceType==='free' };
}

// A confirmed, time-limited editorial selection; this is not a popularity rank.
function promotedEvent(event: ReturnType<typeof getWeekend>[number]): boolean {
  return Boolean(event.expiresAt && event.featured && event.priceType === 'free');
}
const eventPriority = (a: ReturnType<typeof getWeekend>[number], b: ReturnType<typeof getWeekend>[number]) => Number(promotedEvent(b)) - Number(promotedEvent(a));

function mixForRegion(groups: HomeItem[][], limit = 8): HomeItem[] {
  const mixed: HomeItem[] = [];
  for (let index = 0; mixed.length < limit; index++) {
    let added = false;
    for (const group of groups) {
      if (group[index]) { mixed.push(group[index]); added = true; }
      if (mixed.length === limit) break;
    }
    if (!added) break;
  }
  return Array.from(new Map(mixed.map((item) => [item.id, item])).values()).slice(0, limit);
}

function rotateItems<T>(items: T[], key: string): T[] {
  if (items.length < 2) return items;
  const offset = Array.from(key).reduce((sum, char) => sum + char.charCodeAt(0), 0) % items.length;
  return [...items.slice(offset), ...items.slice(0, offset)];
}

// These two catalogues come from bundled JSON. Reuse them until the next
// deployment, keeping dates, event expiry and rotations in the ISR render.
function buildCatalogues() {
  const places = getAllPlaces().filter((item) => item.image && hasSubstantivePlaceInfo(item.id));
  const camps = getAllCamps().filter((item) => item.image && hasSubstantiveCampInfo(item));
  const placeItems: HomeItem[] = places.map((item) => ({ id: `place-${item.id}`, href: `/places/spot/${item.id}`, title: item.title, meta: item.area, image: item.image, badge: item.isKid ? "아이와" : "나들이", area: item.area, kids:item.isKid===true }));
  const campItems: HomeItem[] = camps.map((item) => ({ id: `camp-${item.id}`, href: `/camping/${item.id}`, title: item.name, meta: [item.area, item.sigungu].filter(Boolean).join(" · "), image: item.image, badge: "캠핑", area: item.area }));
  return { placeItems, campItems };
}
let catalogues: ReturnType<typeof buildCatalogues> | undefined;

export default function HomePage() {
  const { placeItems, campItems } = catalogues ??= buildCatalogues();
  const weekendEvents = getWeekend().filter((item) => item.imgUrl).sort(eventPriority);
  const today = todayYmd();
  const {start: weekendStart, end: sunday} = weekendRangeYmd(today);
  const onWeekend = (item: ReturnType<typeof getWeekend>[number]) =>
    Number(!!item.startDate && item.startDate <= sunday && item.endDate >= weekendStart && item.startDate <= item.endDate);
  const weekendFirst = (a: ReturnType<typeof getWeekend>[number], b: ReturnType<typeof getWeekend>[number]) =>
    onWeekend(b) - onWeekend(a);
  const courses = getIndexableCourses().map(slimCourse).filter((item) => item.image);
  const dateCourses = getDateCourses().filter((item) => item.image);
  const courseItems: HomeItem[] = courses.map((item) => ({ id: `course-${item.id}`, href: `/course/c/${item.id}`, title: item.title, meta: [item.area, item.duration].filter(Boolean).join(" · "), image: item.image, badge: "여행코스", area: item.area }));
  const dateItems: HomeItem[] = dateCourses.map((item) => ({ id: `date-${item.id}`, href: `/date/c/${item.id}`, title: item.title, meta: `${item.area} ${item.city} · 도보 이동 약 ${item.walkMin}분`, image: item.image, badge: "데이트 코스", area: item.area }));
  const weekendItems = weekendEvents.map(eventItem);
  const promotedItems = weekendEvents.filter(promotedEvent).map(eventItem);
  const regional = Object.fromEntries(Object.entries(regionGroups).map(([region, areas]) => {
    const within = <T extends { area?: string }>(items: T[]) => areas.length ? items.filter((item) => item.area && areas.includes(item.area)) : items;
    const items = mixForRegion([within(weekendItems), within(placeItems), within(courseItems), within(campItems), within(dateItems)]);
    // Keep the selected region and intent filters. Put its verified free event
    // before rotation so the first row can show it while it is published.
    const choices=[...within(promotedItems),...rotateItems(items, `${today}:${region}`),...within(weekendItems).slice(0,8),...within(placeItems).filter(p=>p.kids).slice(0,8),...within(weekendItems).filter(p=>p.free).slice(0,8)];
    return [region, Array.from(new Map(choices.map(item=>[item.id,item])).values())];
  }));
  const freeItems = getFree(true).filter((item) => item.imgUrl && item.endDate >= today).sort((a,b) => weekendFirst(a,b) || eventPriority(a,b)).slice(0, 8).map((item) => ({ ...eventItem(item), badge: item.priceLabel || "무료 여부 확인" }));
  const kidItems = placeItems.filter(item => item.kids).slice(0, 6);
  const prepItems: HomeItem[] = getPrepArticles().filter(isCookingPrepArticle).slice(0, 8).map((item) => ({ id: `prep-${item.slug}`, href: `/weekend-prep/${item.slug}`, title: item.title, meta: [cookingCategory(item), item.recipe?.servings].filter(Boolean).join(" · "), image: item.cover.url, imageAlt: item.cover.alt, badge: item.dishName || item.coverLabel || "캠핑요리" }));
  const publishedPlaces = getAllArticles().filter((article) => article.status === "published" && article.publishedAt && article.content.length >= 300).sort((a, b) => Date.parse(b.publishedAt || "") - Date.parse(a.publishedAt || ""));
  const byPlaceId = new Map(placeItems.map((item) => [item.id.slice(6), item]));
  const editorialPlaces = publishedPlaces.map((article) => byPlaceId.get(article.id)).filter((item): item is HomeItem => Boolean(item));
  const representativeItems = editorialPlaces.slice(-6).reverse();
  const newItems = editorialPlaces.filter((item) => !representativeItems.some((representative) => representative.id === item.id)).slice(0, 6);
  const activities=filterExperiences(undefined).slice(0,4);
  const experiencePlaces = activities.length < 4 ? rotateItems(placeItems.filter(item => {
    const text=getIntro(item.id.slice(6))?.expguide;
    return isUsefulVisitText(text) && !/체험\s*(없음|불가)|운영\s*종료|중단/.test(text || "");
  }),today).slice(0,4-activities.length) : [];
  const playgrounds=getRecommendedPlaygroundGuides().slice(0,4);
  const performances = getAllEvents()
    .filter(item => item.imgUrl && item.startDate && item.startDate <= sunday && item.endDate >= today && item.startDate <= item.endDate
      && /음악|콘서트|연극|뮤지컬|오페라|국악|무용|발레/.test(item.realmName || ""))
    .sort((a,b) => weekendFirst(a,b) || Number(a.startDate < today) - Number(b.startDate < today) || a.startDate.localeCompare(b.startDate))
    .slice(0, 12).map(eventItem);
  const upcoming = getUpcoming(45).filter(item => item.imgUrl && item.endDate >= item.startDate).slice(0, 8).map(eventItem);
  const extraGroups = [
    {title:"맛집탐방",href:"/food",items:rotateItems(getAllRestaurants().filter(x=>x.image && x.menu),today).slice(0,8).map(x=>({
      id:"food-"+x.id,href:"/food/spot/"+x.id,title:x.title,area:x.area,meta:[x.area,x.menu].filter(Boolean).join(" · "),image:x.image,badge:"맛집"
    }))},
    {title:"시티투어",href:"/city-tour",items:rotateItems(getCityTours().filter(x=>x.image),today).slice(0,8).map(x=>({
      id:"bus-"+x.id,href:"/city-tour/"+x.id,title:x.title,area:x.area,meta:x.area || "",image:x.image || "",badge:"시티투어"
    }))},
    {title:"반려동물과 함께",href:"/pet-travel",items:rotateItems(getPetTravelPlaces().filter(x=>x.image),today).slice(0,8).map(x=>({
      id:"pet-"+x.id,href:"/pet-travel/"+x.id,title:x.title,area:x.area,meta:x.area || "",image:x.image || "",badge:"반려동물 여행"
    }))},
  ];
  return <HomeExplorer extraGroups={extraGroups} performances={performances} upcoming={upcoming}
    experienceContent={<><ExperienceHome items={activities} places={experiencePlaces}/><PlaygroundHome items={playgrounds}/></>} regional={regional} eventItems={weekendItems.slice(0, 8)} kidItems={kidItems} dateItems={dateItems.slice(0, 6)} campItems={campItems.slice(0, 6)} courseItems={courseItems.filter((_, index) => courses[index].duration === "당일").slice(0, 6)} winterContent={<HomeWinterCourses/>} prepItems={prepItems} placeItems={representativeItems} newItems={newItems} freeItems={freeItems} regions={SIDO_LIST.map((name) => ({ name, href: `/region/${(SIDO_SLUG as Record<string, string>)[name]}` }))} siteName={SITE.name} />;
}
