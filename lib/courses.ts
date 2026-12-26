// 여행코스 데이터 접근 — data/courses.json(공식 코스 재료) + data/course-articles.json(블로그 글)
// 목록·상세는 "블로그 글이 발행된 코스"만 노출(품질 보장). 필터: 지역·기간·테마.
import coursesData from "@/data/courses.json";
import coursesAuto from "@/data/courses-auto.json";
import springTrips from "@/data/spa-courses.json";
import editions from "@/data/course-editions.json";
import courseArticles from "@/data/course-articles.json";
import { SIDO_LIST, SIDO_SLUG } from "@/lib/classify";
import { season } from "@/lib/finder";
// 관광지 선별(식당 제외 + 기간별 상한 + 동선 최적화)은 생성 스크립트와 공유하는 단일 모듈에서.
import { selectCourseStops, splitCourseDays, isCourseFoodStop } from "@/lib/courseSelect";
import { indexableCourseIds } from "@/lib/courseIndexQuality";
import { displayAddress } from "@/lib/address";
import { resolveCoursePlace } from "@/lib/coursePlanning";

export interface CourseStop {
  num: number;
  name: string;
  overview: string;
  image: string;
  mapx?: string;
  mapy?: string;
  addr?: string;
  placeId?: string;
  sourceOverview?: string;
  placeIdSource?: {provider:string;courseId:string;subnum:number;subname:string;subcontentid:string;endpoint:string;checkedAt:string};
  food?: boolean;
}
export interface CourseRaw {
  id: string;
  title: string;
  area: string;
  image: string;
  mapx: string;
  mapy: string;
  tel: string;
  overview: string;
  stops: CourseStop[];
  stopCount: number;
  duration: string; // "당일" | "1박2일" | "2박3일" | "베스트"
  themes: string[];
  source: string; // "official" | "auto"
  format?: string; // "list" = 베스트 리스트형(동선 아님)
}
export interface CourseArticle {
  status: string;
  content: string;
  title?: string; // LLM이 만든 SEO 제목(지역+기간+여행코스)
  publishedAt?: string;
  generatedAt?: string;
  length?: number;
}
export interface Course extends CourseRaw {
  content: string;
  publishedAt: string;
  themeLabels: string[];
  revisedAt?: string;
  sources?: {label:string; url:string}[];
}

// 배편이 필요한 원거리 섬과 육지 명소를 한 코스로 묶은 자료는 실제 일정으로 성립하지 않음.
// 이미 발행된 오래된 원본도 목록·검색·사이트맵에서 함께 제외한다.
const isImpossibleRoute = (course: CourseRaw) => {
  const names = (course.stops || []).map((s) => String(s.name || ""));
  const ferryIsland = /(굴업|덕적|백령|대청|연평|울릉|거문|욕지|한산|사량|청산|보길|노화|소안|흑산|추자)/;
  if (!names.some((name) => ferryIsland.test(name))) return false;
  return names.some((name) => !ferryIsland.test(name));
};

const RAW: CourseRaw[] = [
  ...((coursesData as unknown as { courses: CourseRaw[] }).courses || []),   // 공식(정부) 코스
  ...((coursesAuto as unknown as { courses: CourseRaw[] }).courses || []),   // 자동 조합 코스
].filter((course) => !isImpossibleRoute(course)).map((course) => ({
  ...course,
  stops: course.stops.map((stop) => ({ ...stop, addr: stop.addr ? displayAddress(stop.addr) : stop.addr })),
}));
const ARTS = (courseArticles as unknown as { articles?: Record<string, CourseArticle> }).articles || {};

// ── 기간·테마 라벨/슬러그 (URL·SEO용) ──
export const DURATIONS: { key: string; slug: string; label: string }[] = [
  { key: "당일", slug: "day", label: "당일치기" },
  { key: "1박2일", slug: "1n2d", label: "1박2일" },
  { key: "2박3일", slug: "2n3d", label: "2박3일" },
];
export const THEMES: { key: string; slug: string; label: string; emoji: string }[] = [
  { key: "온천", slug: "hot-springs", label: "온천", emoji: "♨️" },
  { key: "바다피서", slug: "beach", label: "바다·피서", emoji: "🌊" },
  { key: "문화유적", slug: "heritage", label: "문화유적", emoji: "🏛" },
  { key: "자연힐링", slug: "nature", label: "자연·힐링", emoji: "🌿" },
  { key: "가족체험", slug: "family", label: "가족·체험", emoji: "👨‍👩‍👧" },
  { key: "맛집", slug: "food", label: "맛집·먹거리", emoji: "🍴" },
];
export const durationFromSlug = (s?: string) => DURATIONS.find((d) => d.slug === s);
export const durationSlug = (key: string) => DURATIONS.find((d) => d.key === key)?.slug || "day";
export const durationLabel = (key: string) => DURATIONS.find((d) => d.key === key)?.label || key;
// ── 계절 자동 적용 — 현재 계절에 맞는 테마·문구를 반환(여름=바다, 가을=단풍…) ──
const SEASON_MAP: Record<string, { theme: string; phrase: string }> = {
  spring: { theme: "자연힐링", phrase: "봄꽃·나들이" },
  summer: { theme: "바다피서", phrase: "여름 바다·피서" },
  autumn: { theme: "자연힐링", phrase: "가을 단풍·힐링" },
  winter: { theme: "가족체험", phrase: "겨울 실내·체험" },
};
export function courseSeason() {
  const s = season();
  const m = SEASON_MAP[s.key] || SEASON_MAP.summer;
  const t = THEMES.find((x) => x.key === m.theme);
  return { key: s.key, label: s.label, emoji: s.emoji, theme: m.theme, themeSlug: t?.slug || "nature", phrase: m.phrase };
}

export const themeFromSlug = (s?: string) => THEMES.find((t) => t.slug === s);
export const themeLabel = (key: string) => THEMES.find((t) => t.key === key)?.label || key;
export const themeEmoji = (key: string) => THEMES.find((t) => t.key === key)?.emoji || "📍";
export const areaSlug = (area: string) => (SIDO_SLUG as Record<string, string>)[area] || "";
export { sidoFromSlug } from "@/lib/classify";

// ── 발행된 코스(블로그 글 있는 것)만 병합 ──
const originalCourses: Course[] = RAW.filter((c) => ARTS[c.id]?.status === "published").map((c) => {
  const a = ARTS[c.id]!;
  return {
    ...c,
    title: a.title || c.title, // SEO 제목 우선(발행글) → 없으면 원 코스명
    content: a.content,
    publishedAt: a.publishedAt || a.generatedAt || "",
    themeLabels: (c.themes || []).map(themeLabel),
  };
}).sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""));

// Preserve the original selection and duplicate checks when shortening copy.
const INDEXABLE_IDS = indexableCourseIds(originalCourses);
const revisedAt = '2026-12-26T16:00:00+09:00';
const edited = originalCourses.map(course=>{
  const content=(editions as Record<string,string>)[course.id];
  return content && Date.parse(ARTS[course.id]?.generatedAt || course.publishedAt)<=Date.parse(revisedAt)
    ? {...course,content,revisedAt,
       title:course.id==='jeju-beaches'?'제주 해수욕장 9곳과 탑동해변공연장, 해안 나들이 10선':course.title} : course;
});
const spa: Course[] = springTrips.map(trip=>{
  const stops: CourseStop[]=trip.stops.map((s,num)=>({image:'',...s,num,food:false}));
  return {...trip,stops,stopCount:stops.length,image:stops.find(s=>s.image)?.image||'',
    mapx:'',mapy:'',tel:'',overview:trip.content.split('\n')[0].replaceAll('**',''),
    source:'editorial',duration:'당일',themes:['온천'],themeLabels:['온천'],publishedAt:revisedAt};
});
for(const trip of spa){
  if(trip.sources && trip.sources.length>=2 && trip.content.length>=750 && trip.image &&
    trip.stops.length>=2 && trip.stops.every(stop=>stop.name && stop.addr && stop.overview) &&
    new Set(trip.stops.map(stop=>stop.name)).size===trip.stops.length)INDEXABLE_IDS.add(trip.id);
}
const PUBLISHED:Course[]=[...spa,...edited];
const INDEXABLE = PUBLISHED.filter((course) => INDEXABLE_IDS.has(course.id));
export function isIndexableCourse(id: string): boolean { return INDEXABLE_IDS.has(id); }

export function getAllCourses(): Course[] { return PUBLISHED; }
export function getIndexableCourses(): Course[] { return INDEXABLE; }
export function getCourseCount(): number { return INDEXABLE.length; }
export function getCourse(id: string): Course | undefined { return PUBLISHED.find((c) => c.id === id); }

export function filterCourses(
  { area, duration, theme, limit }: { area?: string; duration?: string; theme?: string; limit?: number } = {}
): Course[] {
  let list = INDEXABLE;
  if (area) list = list.filter((c) => c.area === area);
  if (duration) list = list.filter((c) => c.duration === duration);
  if (theme) list = list.filter((c) => (c.themes || []).includes(theme));
  return typeof limit === "number" ? list.slice(0, limit) : list;
}

/** 발행 코스가 있는 시도 + 개수 (시도 순) */
export function getCourseAreaCounts(): { area: string; count: number }[] {
  const c: Record<string, number> = {};
  for (const x of INDEXABLE) c[x.area] = (c[x.area] || 0) + 1;
  return SIDO_LIST.filter((a) => c[a] > 0).map((area) => ({ area, count: c[area] }));
}

/** 기간별 개수 (area 주면 그 지역 안에서) */
export function getDurationCounts(area?: string): Record<string, number> {
  const list = area ? INDEXABLE.filter((c) => c.area === area) : INDEXABLE;
  const out: Record<string, number> = {};
  for (const c of list) out[c.duration] = (out[c.duration] || 0) + 1;
  return out;
}

/** 테마별 개수 (전국) */
export function getThemeCounts(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const c of INDEXABLE) for (const t of c.themes || []) out[t] = (out[t] || 0) + 1;
  return out;
}

// 한국 좌표 유효성(공식 코스는 0,0으로 비어있는 경우가 많음)
const validCoord = (x?: string, y?: string) => {
  const lon = parseFloat(x || ""), lat = parseFloat(y || "");
  return Number.isFinite(lon) && Number.isFinite(lat) && lon > 120 && lon < 132 && lat > 32 && lat < 40;
};

/**
 * 코스 중심 좌표 — 지도 링크용.
 * 공식 코스는 좌표가 (0,0)이라, 경유지 이름을 관광지 데이터와 매칭해 좌표 평균으로 복원.
 */
export function courseCentroid(c: Course): { mapx: string; mapy: string } | null {
  if (validCoord(c.mapx, c.mapy)) return { mapx: c.mapx, mapy: c.mapy };
  const pts: { x: number; y: number }[] = [];
  for (const s of courseAttractions(c)) {
    const p = validCoord(s.mapx, s.mapy) ? s : resolveCoursePlace(s, c.area);
    if (p && validCoord(p.mapx, p.mapy)) pts.push({ x: parseFloat(p.mapx!), y: parseFloat(p.mapy!) });
  }
  if (!pts.length) return null;
  return {
    mapx: String(pts.reduce((a, p) => a + p.x, 0) / pts.length),
    mapy: String(pts.reduce((a, p) => a + p.y, 0) / pts.length),
  };
}

/** 코스가 속한 대표 시/군/구 — 경유지 주소(자동) 또는 매칭한 관광지 주소(공식)에서 최빈값. 근처 맛집 필터용. */
export function courseCity(c: Course): string {
  const addrs: string[] = [];
  for (const s of c.stops || []) {
    const a = (s as { addr?: string }).addr || resolveCoursePlace(s, c.area)?.addr || "";
    if (a) addrs.push(a);
  }
  const cnt: Record<string, number> = {};
  for (const a of addrs) {
    const city = a.split(/\s+/).find((t) => /(시|군|구)$/.test(t));
    if (city) cnt[city] = (cnt[city] || 0) + 1;
  }
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  return top ? top[0] : "";
}

// 식당/카페 스팟 판별 — 코스(관광 동선)에선 빼고 '근처 맛집'으로 보냄. 판별 규칙은 lib/courseSelect.js 공유.
export const isFoodStop = (s: CourseStop) => isCourseFoodStop(s);
// 관광지 상한(당일 3 · 1박2일 6 · 2박3일 7 = 하루 최대 3곳) + 동선 최적화.
// 페이지 요약과 블로그가 "똑같은 모듈"로 고르므로 항상 일치한다.
export const courseAttractions = (c: Course): CourseStop[] => selectCourseStops(c) as CourseStop[];
export const courseFoodStops = (c: Course): CourseStop[] => (c.stops || []).filter((s) => s.food !== false && isFoodStop(s));
// 화면에 표시하는 "○곳" — 실제 노출되는 관광지 수(식당 제외·상한 적용). 원본 stopCount와 다를 수 있음.
export const courseStopCount = (c: Course): number => courseAttractions(c).length;

/** 코스 스팟(관광지만)을 일차별로 균등 분할 — 하루 최대 3곳. 1박2일=2일, 2박3일=3일(7곳→3·2·2). */
export function courseDays(c: Course): CourseStop[][] {
  return splitCourseDays(courseAttractions(c), c.duration) as CourseStop[][];
}

/** 같은 지역 다른 코스 추천 */
/**
 * 특정 나들이 장소가 경유지로 들어간 "발행된" 여행코스 — 상세페이지 내부 링크용.
 *  코스는 행사와 달리 날짜에 매이지 않아(evergreen) 30일 ISR 캐시에도 낡지 않는다.
 *  발행 코스가 늘수록 커버리지가 함께 오른다(하루 10개씩 발행).
 */
const COURSES_BY_PLACE: Map<string, Course[]> = (() => {
  const m = new Map<string, Course[]>();
  for (const c of INDEXABLE) {
    for (const st of c.stops || []) {
      const k = String((st as { placeId?: string }).placeId || "");
      if (!k) continue;
      if (!m.has(k)) m.set(k, []);
      const list = m.get(k)!;
      if (!list.some((x) => x.id === c.id)) list.push(c);
    }
  }
  return m;
})();
export function coursesContaining(placeId: string, n = 3): Course[] {
  return (COURSES_BY_PLACE.get(String(placeId)) || []).slice(0, n);
}

export function relatedCourses(course: Course, n = 4): Course[] {
  return INDEXABLE.filter((c) => c.id !== course.id && c.area === course.area).slice(0, n)
    .concat(INDEXABLE.filter((c) => c.id !== course.id && c.area !== course.area))
    .slice(0, n);
}

/**
 * 홈 "인기 검색어"용 코스 키워드 — 발행된 코스에서 파생(지역·기간·테마·코스명).
 * 실제 존재하는 페이지로만 링크. 홈에서 날짜 시드로 셔플해 매일 새롭게 노출.
 */
export function getCourseKeywords(): { label: string; href: string }[] {
  const out: { label: string; href: string }[] = [];
  const seen = new Set<string>();
  const add = (label: string, href: string) => {
    const k = label.trim();
    if (k && !seen.has(k)) { seen.add(k); out.push({ label: k, href }); }
  };

  // 계절 자동 — 현재 계절 테마를 맨 앞에 (여름=바다, 가을=단풍…)
  const se = courseSeason();
  const tc = getThemeCounts();
  if (tc[se.theme]) add(`${se.phrase} 여행코스`, `/course/theme/${se.themeSlug}`);

  // 지역별 계절 여행 + 지역 + 지역×기간
  const areasWithCourses = getCourseAreaCounts();
  for (const { area } of areasWithCourses) {
    const slug = areaSlug(area);
    add(`${area} ${se.label}여행`, `/course/${slug}`); // 예: "전남 가을여행"
    add(`${area} 여행코스`, `/course/${slug}`);
    const dc = getDurationCounts(area);
    for (const d of DURATIONS) if (dc[d.key]) add(`${area} ${d.label} 코스`, `/course/${slug}/${d.slug}`);
  }

  // 나머지 테마
  for (const t of THEMES) if (tc[t.key]) add(`${t.label} 여행코스`, `/course/theme/${t.slug}`);

  // 개별 코스명(짧고 매력적인 것)
  for (const c of INDEXABLE) if (c.title.length <= 24) add(c.title, `/course/c/${c.id}`);

  return out;
}

/** 목록 카드용 요약(본문 제외) */
export function slimCourse(c: Course) {
  return {
    id: c.id, title: c.title, area: c.area, image: c.image,
    duration: c.duration, themes: c.themes, stopCount: courseStopCount(c),
  };
}
export type CourseCardData = ReturnType<typeof slimCourse>;
