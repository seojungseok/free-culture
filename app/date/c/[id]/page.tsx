import { dateStories, dateHref } from "@/lib/dateStories";
import { withSearchMetadata } from '@/lib/searchMetadata';
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/Band";
import { fetchPlaceOverview } from "@/lib/tourDetail";
import { getRestaurantMenu, restaurantIntroRows } from "@/lib/tourExtra";
import { getDateCourse, getDateCourses, dateCoursesByArea, distLabel, type CourseStop } from "@/lib/dateCourses";
import { SIDO_SLUG } from "@/lib/classify";
import { SITE } from "@/lib/site";

export const dynamicParams = true;
export const revalidate = 2592000; // 30일 — 좌표·구성은 거의 안 바뀜

export function generateStaticParams() {
  return []; // 온디맨드 생성 후 캐시(빌드 시간 절약)
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const c = getDateCourse(id);
  if (!c) return { title: "코스를 찾을 수 없습니다" };
  const title = `${c.cafe.title} 카페데이트 — ${c.area} ${c.city} 카페·산책·식사 코스`;
  const menu = getRestaurantMenu(c.food.id);
  const menuHead = menu ? menu.split(" / ")[0] : "";
  const description = [c.area, c.city, "데이트 코스", c.cafe.title, "→", c.park.title, "→", c.food.title, "· 두 구간 직선거리 합계", distLabel(c.totalKm), "· 주소와 메뉴, 일정 조정 팁"].join(" ");
  return withSearchMetadata({
    title,
    description,
    robots: { index: false, follow: true },
    keywords: [
      `${c.city} 카페데이트`,
      `${c.area} 카페데이트`,
      `${c.cafe.title}`,
      `${c.cafe.title} 데이트`,
      `${c.city} 카페 추천`,
      `${c.area} 데이트 코스`,
      ...(menuHead ? [`${c.city} ${menuHead}`, `${c.food.title} ${menuHead}`] : []),
    ],
    alternates: { canonical: `/date/c/${id}` },
    openGraph: { title, description, ...(c.image ? { images: [{ url: c.image }] } : {}), type: "article" },
  });
}

function visitAdvice(name: string) {
  if (/해변|해수욕장/.test(name)) return "바닷가에서는 식당 방향을 먼저 확인하세요. 차를 카페 쪽에 뒀다면 해변을 따라 걸어간 만큼 다시 돌아올 시간도 필요해요.";
  if (/수목원|정원/.test(name)) return "입장이 마감되는 시각이 폐장보다 이를 수 있어요. 오후에 만난다면 입장 시간을 먼저 확인하고, 늦을 것 같으면 산책 후에 차를 마셔 보세요.";
  if (/호수|저수지/.test(name)) return "물 건너편은 가까워 보여도 빙 돌아가야 할 수 있어요. 한 바퀴를 걷기 전에 식당으로 나가는 길과 돌아올 지점을 정해 두세요.";
  if (/전망대/.test(name)) return "전망대 입구와 실제 전망 지점은 다를 수 있어요. 일몰에 맞춰 간다면 입구에서 올라가는 시간도 따로 잡아 두세요.";
  if (/숲길|산책로|둘레길/.test(name)) return "길 이름만 보내면 서로 다른 입구에서 기다릴 수 있어요. 약속 장소는 카페로 정하고, 산책을 마칠 지점은 식당 쪽에서 찾아보세요.";
  if (/박물관|미술관/.test(name)) return "전시를 먼저 보고 싶다면 마지막 입장 시각에 맞춰 일정을 잡고, 관람 후 카페에서 쉬어 가세요.";
  return "두 곳을 잇는 길을 찾을 때는 공원 중심보다 출입구를 기준으로 보세요. 식당 쪽으로 나가면 지나온 길을 되돌아가는 수고를 줄일 수 있어요.";
}

/** 코스 한 지점 — 사진 + 소개 + 이동 정보 */
function StopSection({
  stop, label, emoji, overview, fromTitle, intro, menu, rows,
}: {
  stop: CourseStop; label: string; emoji: string; overview: string; fromTitle?: string; intro: string;
  /** 대표메뉴 / 취급메뉴 (음식점·카페만) */
  menu?: string;
  /** 영업시간·휴무 등 (값 있는 항목만) */
  rows?: { label: string; value: string }[];
}) {
  const paragraphs = overview.trim().split(/\n+|(?<=[.!?])\s+/).filter(Boolean)
    .reduce<string[]>((out, sentence) => {
      if (out.length && out[out.length - 1].length + sentence.length <= 180) out[out.length - 1] += " " + sentence;
      else out.push(sentence);
      return out;
    }, []);
  return (
    <section className="mt-9">
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-free px-2.5 py-0.5 text-[11px] font-black text-white">{label}</span>
        {fromTitle && (
          <span className="text-[12.5px] text-ink-faint">
            {fromTitle}에서 직선 {distLabel(stop.distKm)}
          </span>
        )}
      </div>
      <h2 className="text-[19px] font-extrabold tracking-tight text-ink sm:text-[20px]">
        {emoji} {stop.title}
      </h2>

      {stop.image && (
        <div className="relative mt-3 aspect-[16/10] w-full overflow-hidden rounded-2xl bg-neutral-100 ring-1 ring-black/[0.04]">
          <Image src={stop.image} alt={`${stop.title} — ${label}`} fill sizes="(max-width:820px) 100vw, 820px" className="object-cover" loading="lazy" unoptimized />
        </div>
      )}

      <p className="mt-3 text-[15px] leading-[1.85] text-ink-soft">{intro}</p>
      {menu && (
        <p className="mt-3 rounded-xl bg-tint/50 px-4 py-3 text-[14px] leading-[1.7] text-ink-soft">
          🍴 <b className="font-bold text-ink">메뉴</b> — {Array.from(new Set(menu.split(/\s*\/\s*/).filter(Boolean))).join(" · ")}
        </p>
      )}
      {paragraphs.slice(0,1).map(text=><p key={text} className="mt-3 text-[15px] leading-[1.85] text-ink-soft">{text}</p>)}
      {paragraphs.length > 1 && <details className="mt-2 text-[15px] leading-[1.85] text-ink-soft">
        <summary className="cursor-pointer py-2 font-bold text-teal-800">장소 소개 더 보기</summary>
        {paragraphs.slice(1).map((text,i)=><p className="mb-3" key={i}>{text}</p>)}
      </details>}
      {rows && rows.length > 0 && (
        <dl className="mt-3 divide-y divide-line rounded-2xl border border-line bg-white">
          {rows.map((r) => (
            <div key={r.label} className="flex gap-3 px-4 py-2.5">
              <dt className="w-16 shrink-0 text-[12.5px] font-bold text-ink-faint">{r.label}</dt>
              <dd className="min-w-0 flex-1 whitespace-pre-line text-[13.5px] text-ink">{r.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <Link href={stop.href} className="inline-flex items-center rounded-full border border-line bg-white px-3.5 py-1.5 text-[13px] font-bold text-ink-soft transition hover:border-free/40 hover:text-free">
          {stop.title} 자세히 →
        </Link>
        {stop.mapx && stop.mapy && (
          <a href={`https://map.kakao.com/link/map/${encodeURIComponent(stop.title)},${stop.mapy},${stop.mapx}`}
            target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center rounded-full border border-line bg-white px-3.5 py-1.5 text-[13px] font-bold text-ink-soft transition hover:border-free/40 hover:text-free">
            🗺 지도
          </a>
        )}
      </div>
    </section>
  );
}

export default async function DateCoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = getDateCourse(id);
  if (!c) notFound();

  // 세 지점의 소개문 — TourAPI 캐시(ISR 30일). 실패해도 코스 정보는 그대로 나온다.
  const [cafeOv, parkOv, foodOv] = await Promise.all([
    fetchPlaceOverview(c.cafe.id),
    fetchPlaceOverview(c.park.id),
    fetchPlaceOverview(c.food.id),
  ]);
  // 메뉴·영업정보는 수집 캐시에서 (API 호출 없음)
  const cafeMenu = getRestaurantMenu(c.cafe.id);
  const foodMenu = getRestaurantMenu(c.food.id);
  const cafeRows = restaurantIntroRows(c.cafe.id).filter((r) => r.label !== "대표메뉴" && r.label !== "취급메뉴").slice(0, 3);
  const foodRows = restaurantIntroRows(c.food.id).filter((r) => r.label !== "대표메뉴" && r.label !== "취급메뉴").slice(0, 3);

  const areaSlug = (SIDO_SLUG as Record<string, string>)[c.area] || "";
  const canonical = `${SITE.url}/date/c/${id}`;
  const related = dateCoursesByArea(c.area).filter((x) => x.id !== c.id)
    .sort((a,b) => Number(b.city === c.city) - Number(a.city === c.city)).slice(0, 6);
  const total = getDateCourses().length;
  const feature = dateStories.find(story => story.id === c.id && story.park.id === c.park.id && story.food.id === c.food.id);
  const tip = Math.min(c.park.distKm,c.food.distKm) < 0.01
    ? "두 지점의 지도 표시가 겹칠 수 있어요. 건물 이름과 출입구를 먼저 확인하세요."
    : Math.abs(c.park.distKm-c.food.distKm) < 0.05
      ? "두 구간의 거리가 비슷해요. 식사 시간이 정해져 있다면 식당 쪽 출구를 먼저 찾아두세요."
      : c.park.distKm < c.food.distKm ? "산책을 길게 즐기려면 카페와 산책지 두 곳만 들러 보세요. 식당까지 가는 구간이 더 깁니다."
      : "약속 시간이 늦어졌다면 산책지에서 만나 식사로 마무리해 보세요. 카페에서 출발하는 구간을 줄일 수 있어요.";

  const itemListLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${c.cafe.title} 카페데이트 코스`,
    numberOfItems: 3,
    itemListElement: [c.cafe, c.park, c.food].map((s, i) => ({
      "@type": "ListItem", position: i + 1, name: s.title,
    })),
  };
  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: `${c.cafe.title} 카페데이트 — ${c.area} ${c.city}`,
    image: [c.cafe.image, c.park.image, c.food.image].filter(Boolean),
    articleSection: `${c.area} 카페데이트`,
    publisher: { "@type": "Organization", name: SITE.name },
    mainEntityOfPage: canonical,
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "카페데이트", item: `${SITE.url}/date` },
      { "@type": "ListItem", position: 2, name: `${c.area} 카페데이트`, item: `${SITE.url}/date/${areaSlug}` },
      { "@type": "ListItem", position: 3, name: `${c.cafe.title} 코스`, item: canonical },
    ],
  };

  return (
    <Container className="!max-w-[820px] pb-16 pt-5">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <nav className="mb-3 flex flex-wrap items-center gap-1 text-[12.5px] text-ink-faint">
        <Link href="/date" className="hover:text-free">카페데이트</Link>
        <span>›</span>
        {areaSlug ? <Link href={`/date/${areaSlug}`} className="hover:text-free">{c.area}</Link> : <span>{c.area}</span>}
      </nav>

      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-free px-2.5 py-0.5 text-[11px] font-black text-white">카페 · 산책 · 식사</span>
        <span className="rounded-full bg-tint px-2 py-0.5 text-[11px] font-bold text-freedark">{c.area} {c.city}</span>
        <span className="text-[12px] text-ink-faint">· 직선거리 합계 {distLabel(c.totalKm)}</span>
      </div>

      <h1 className="text-[24px] font-black leading-tight tracking-[-0.02em] text-ink sm:text-[30px]">
        {c.cafe.title} 카페데이트 코스
      </h1>

      <p className="mt-3 text-[15px] leading-[1.85] text-ink-soft">
        {feature?.lead ?? <>{c.cafe.title}에서 만나 {c.park.title}에 들른 뒤 {c.food.title}에서 식사하는 일정입니다. {tip}</>}
      </p>
      {feature && <Link href={dateHref(feature)} className="mt-4 block rounded-xl bg-teal-50 p-4 font-bold text-teal-900">{feature.title} →</Link>}


      {/* 코스 한눈에 */}
      <div className="mt-5 rounded-2xl bg-panel px-4 py-4 sm:px-5">
        <h2 className="mb-2 text-[15px] font-extrabold text-ink">🧭 코스 한눈에 보기</h2>
        <ol className="space-y-1.5 text-[14px]">
          <li className="flex gap-2"><span>①</span><span><b className="font-bold text-ink">☕ {c.cafe.title}</b> <span className="text-ink-faint">— 출발</span></span></li>
          <li className="flex gap-2"><span>②</span><span><b className="font-bold text-ink">🌳 {c.park.title}</b> <span className="text-ink-faint">— 카페에서 직선 {distLabel(c.park.distKm)}</span></span></li>
          <li className="flex gap-2"><span>③</span><span><b className="font-bold text-ink">🍽 {c.food.title}</b> <span className="text-ink-faint">— 산책지에서 직선 {distLabel(c.food.distKm)}</span></span></li>
        </ol>
        <p className="mt-3 text-sm leading-6 text-ink-soft">{visitAdvice(c.park.title)}</p>
        <p className="mt-2 text-sm text-ink-soft">거리는 지도 좌표 기준입니다. 실제 이동 경로와 소요 시간은 장소별 지도에서 확인하세요.</p>
      </div>

      <StopSection
        stop={c.cafe} label="1. 카페" emoji="☕" overview={cafeOv.overview} menu={cafeMenu} rows={cafeRows}
        intro={c.cafe.addr}
      />
      <StopSection
        stop={c.park} label="2. 산책" emoji="🌳" overview={parkOv.overview} fromTitle={c.cafe.title}
        intro={c.park.addr}
      />
      <StopSection
        stop={c.food} label="3. 식사" emoji="🍽" overview={foodOv.overview} fromTitle={c.park.title} menu={foodMenu} rows={foodRows}
        intro={c.food.addr}
      />


      {related.length > 0 && (
        <section className="mt-10 border-t border-line pt-6">
          <h2 className="mb-3 text-[17px] font-extrabold text-ink">{c.area} 카페데이트 다른 코스</h2>
          <ul className="space-y-2">
            {related.map((r) => (
              <li key={r.id}>
                <Link href={`/date/c/${r.id}`} className="flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2.5 text-[14px] transition hover:border-free/40">
                  <span className="min-w-0 flex-1">
                    <b className="font-bold text-ink">{r.cafe.title}</b>
                    <span className="ml-1.5 text-[12.5px] text-ink-faint">{r.city} · {r.park.title} · {r.food.title}</span>
                  </span>
                  <span className="shrink-0 text-[12.5px] font-semibold text-free">{distLabel(r.totalKm)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href={`/date/${areaSlug}`} className="mt-4 inline-flex rounded-full border border-line bg-white px-5 py-2.5 text-sm font-bold text-ink-soft transition hover:border-free/40 hover:text-free">
            {c.area} 카페데이트 전체 보기 →
          </Link>
        </section>
      )}

      <p className="mt-8 text-[12px] text-ink-faint">
        전국 카페데이트 코스 {total.toLocaleString()}곳 중 하나예요 · 코스는 좌표 거리로 자동 구성했고, 영업시간·휴무는 방문 전 확인을 권해요 · 정보 제공: 한국관광공사
      </p>
    </Container>
  );
}
