import {placeArticleHeadings} from "@/lib/placeReading";
import VisitOverview from "@/components/VisitOverview";
import VisitShortcuts from "@/components/VisitShortcuts";
import LocalChoices from '@/components/LocalChoices';
import { withSearchMetadata } from '@/lib/searchMetadata';
import NextStop from "@/components/NextStop";
import VisitChecklist from "@/components/VisitChecklist";
import SourceNote from "@/components/SourceNote";
import { placeFacilityFees, visitChecks } from "@/lib/visitPlanning";
import { visitInfoDates } from "@/lib/tourExtra";
import placeData from "@/data/places.json";
import WeekendIndex from "@/components/WeekendIndex";
import visitData from "@/data/visit-index.json";
const forecastById: Record<string, Record<string,number|null>> = visitData.values;
import NearbyParking from "@/components/NearbyParking";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { getTourById, tourTypeLabel, isCampingDupe, campingDupeTarget, samePlaceTarget } from "@/lib/tour";
import { getArticle } from "@/lib/articles";
import { fetchPlaceOverview, fetchPlaceImages, fetchAdmission } from "@/lib/tourDetail";
import { getAdmission } from "@/lib/fees";
import { getIntro, introRows, getInfo, isUsefulVisitText } from "@/lib/tourExtra";
import { distanceLabel, nearbyPlaces, nearbyPlacesByDistance, nearbyRestaurants, getRestaurantById } from "@/lib/nearby";
import TourCard from "@/components/TourCard";
import CourseCard from "@/components/CourseCard";
import { coursesContaining, slimCourse } from "@/lib/courses";
import { SIDO_SLUG } from "@/lib/classify";
import { SITE } from "@/lib/site";
import { Container } from "@/components/Band";
import PlaceGallery, { type GalleryImage } from "@/components/PlaceGallery";
import ArticleBody from "@/components/ArticleBody";
import { galleryForSpot } from "@/lib/photoGallery";
import { hasSubstantivePlaceInfo } from "@/lib/placeQuality";
import AdSlot from "@/components/AdSlot";

// 상세는 방문 시점에 detailCommon2로 overview를 받아 ISR 캐시 (빌드 시 전량 프리렌더 X)
export const dynamicParams = true;
export const revalidate = 2592000; // 30일 — 상세 정보는 거의 안 바뀜(대역폭 절감). 새 글 발행 시 재배포/on-demand로 즉시 갱신

export function generateStaticParams() {
  return []; // 모든 상세는 온디맨드 생성 후 캐시
}

function resolvePlace(id: string) {
  const samePlace = samePlaceTarget(id);
  if (samePlace) permanentRedirect(`/places/spot/${samePlace}`);
  if (isCampingDupe(id)) {
    const target = campingDupeTarget(id);
    permanentRedirect(target ? `/camping/${target}` : '/camping');
  }
  const spot = getTourById(id);
  if (spot) return spot;
  if (getRestaurantById(id)) permanentRedirect(`/food/spot/${id}`);
  notFound();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  // Resolve missing/moved records before metadata is sent to blocking crawlers.
  const spot = resolvePlace(id);
  const type = tourTypeLabel(spot.type);
  // 발행글 있으면 그 도입부, 없으면 TourAPI 소개글, 그것도 없으면 롱테일 템플릿
  const candidate = getArticle(id);
  const article = candidate?.qualityAudit?.priority === 'high' ? undefined : candidate;
  // 소제목(##)·목록(-) 줄은 빼고 리드+문단만 → 자연스러운 description
  const articlePlain = article
    ? article.content
        .split(/\r?\n/)
        .filter((l) => l.trim() && !/^#{1,3}\s/.test(l) && !/^\s*[-*]\s/.test(l))
        .join(" ")
        .replace(/[*>`]/g, "")
        .replace(/\s+/g, " ")
        .trim()
    : "";
  const overview = articlePlain ? "" : (await fetchPlaceOverview(id)).overview;
  const base = articlePlain || overview;
  const visitFacts = introRows(id).slice(0, 3).map(({ label, value }) => `${label} ${value.replace(/\s+/g, " ").slice(0, 42)}`);
  if (!visitFacts.length) {
    visitFacts.push(...getInfo(id).filter((item) => isUsefulVisitText(item.text)).slice(0, 2).map((item) => `${item.name} ${item.text.replace(/\s+/g, " ").slice(0, 42)}`));
  }
  const description = base
    ? base.length > 155
      ? `${base.slice(0, 155)}…`
      : base
    : visitFacts.length
      ? `${spot.title}(${spot.area}) · ${visitFacts.join(" · ")}`.slice(0, 160)
      : `${spot.title} · ${spot.area} ${type}. ${spot.addr}`.slice(0, 160);
  const title = `${spot.title} — ${spot.area} 나들이·가볼만한 곳`;
  return withSearchMetadata({
    title,
    description,
    robots: { index: hasSubstantivePlaceInfo(id), follow: true },
    keywords: (() => {
      const gu = (spot.addr.match(/[가-힣]{2,}(?:구|군)/) || [])[0];
      // 장소명에서 구체 유형어 추출(생태공원·박물관·궁궐 등) → 검색 키워드 풍부화
      const tw = (spot.title.match(
        /생태공원|수목원|자연휴양림|박물관|미술관|과학관|기념관|전시관|식물원|동물원|아쿠아리움|테마파크|놀이공원|공원|궁궐|궁|사찰|서원|향교|시장|해수욕장|해변|계곡|폭포|전망대|캠핑장|체험관|문화원|아트센터|도서관|호수|저수지/
      ) || [])[0];
      return [
        `${spot.area} ${tw || type}`,
        ...(tw ? [tw] : []),
        gu ? `${gu} 가볼만한 곳` : `${spot.area} 가볼만한 곳`,
        `${spot.area} 나들이`,
        spot.title,
      ];
    })(),
    alternates: { canonical: `/places/spot/${id}` },
    openGraph: {
      title,
      description,
      ...(spot.image ? { images: [{ url: spot.image }] } : {}),
    },
  });
}

export default async function SpotDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const spot = resolvePlace(id);

  const candidate = getArticle(id);
  const article = candidate?.qualityAudit?.priority === 'high' ? undefined : candidate; // 발행된 자체 소개글(있으면 본문으로)
  // 방문 팁·볼거리: 미리 수집한 캐시로만 서빙(런타임 API 호출 없음)
  const tipRows = introRows(id);
  const facilities = getInfo(id).filter((item) => isUsefulVisitText(item.text));
  // 주변 나들이 장소·맛집: 좌표 거리 계산(결정론적, 사실만)
  const nearPlaces = nearbyPlaces(spot, 5);
  const nearFood = nearbyRestaurants(spot, 3);
  // 이 장소가 들어간 발행 코스 — 날짜에 매이지 않아 30일 ISR 캐시에도 낡지 않는다.
  const placeCourses = coursesContaining(id, 3);
  // 본문 내부 링크 후보 — 글을 쓸 때 프롬프트에 넣었던 주변 맛집·장소·코스와 같은 풀에서 뽑는다.
  //  카드로만 있던 이름이 문장 안에서 바로 눌리게 되어, 하단까지 스크롤하지 않아도 다음 글로 이어진다.
  //  ★ 여기서 만든 것만 링크되므로 죽은 링크가 생기지 않는다(존재하는 페이지만 넘어감).
  const nearbyByDistance = nearbyPlacesByDistance(spot, 8);
  const bodyLinks = [
    ...nearbyByDistance.map((p) => ({ name: p.title, href: `/places/spot/${p.id}` })),
    ...nearbyRestaurants(spot, 10).map((r) => ({ name: r.title, href: `/food/spot/${r.id}` })),
    ...placeCourses.map((c) => ({ name: c.title, href: `/course/c/${c.id}` })),
  ].filter((l) => l.name && l.name !== spot.title);
  // 입장료: 캐시 우선(intro → fees) → 없을 때만 런타임 조회(ISR 1주 캐시)
  const cachedIntro = getIntro(id);
  const cachedAdmission = cachedIntro?.admission ?? getAdmission(id);

  const [detail, extraImages, admission] = await Promise.all([
    // 자체 본문이 있으면 외부 overview를 기다릴 필요가 없다. 메타데이터와 보조정보용이다.
    fetchPlaceOverview(id),
    fetchPlaceImages(id),
    cachedAdmission ? Promise.resolve(cachedAdmission) : fetchAdmission(id, spot.type),
  ]);
  const overview = detail.overview;
  const nextPlace = nearbyByDistance.find(p=>p.dist>=0.05 && p.dist<=3 && p.title!==spot.title && p.addr!==spot.addr);
  const highlight = ["체험 안내","예약","이용요금","이용시간","주차"]
    .map(label=>tipRows.find(r=>r.label===label && r.value.length>=5 && r.value.length<=85 && !/<|문의처|미확인|^[-–· ]+$/.test(r.value)))
    .find(Boolean);
  const location = spot.addr?.match(/^[가-힣]+[시도] [가-힣]+[시군구](?= |$)/)?.[0] || spot.area;
  const showAddress = spot.addr && (article || overview || highlight || nextPlace);
  const homepage = detail.homepage;
  const tel = detail.tel || spot.tel;
  const facilityFees = placeFacilityFees(facilities);
  const plan = visitChecks({
    kind: "place", hours: cachedIntro?.usetime, closed: cachedIntro?.restdate,
    fee: cachedIntro?.fee || facilityFees.admission,
    parking: cachedIntro?.parking, parkingFee: cachedIntro?.parkingfee || facilityFees.parking,
    reservation: cachedIntro?.reservation || facilities.find((f) => /예약/.test(f.name))?.text,
    pet: cachedIntro?.pet, stroller: cachedIntro?.babycarriage, season: cachedIntro?.openperiod,
  });

  // 갤러리 = 대표사진(firstimage) + 추가사진, URL 기준 중복 제거
  const gallery: GalleryImage[] = [];
  const seen = new Set<string>();
  if (spot.image) {
    gallery.push({ full: spot.image, thumb: spot.image });
    seen.add(spot.image);
  }
  for (const img of extraImages) {
    if (seen.has(img.full)) continue;
    seen.add(img.full);
    gallery.push(img);
  }
  // 상세사진 API가 비어도, 미리 수집한 공식 관광사진 갤러리로 보강한다(추가 API 호출 없음).
  for (const photo of galleryForSpot(spot.title, spot.addr)) {
    if (seen.has(photo.image)) continue;
    seen.add(photo.image);
    gallery.push({ full: photo.image, thumb: photo.image });
  }

  const hasMap = Boolean(spot.mapx && spot.mapy);
  const mapUrl = hasMap
    ? `https://map.kakao.com/link/map/${encodeURIComponent(spot.title)},${spot.mapy},${spot.mapx}`
    : undefined;
  const areaSlug = (SIDO_SLUG as Record<string, string>)[spot.area];
  const canonical = `${SITE.url}/places/spot/${id}`;

  // 구조화 데이터 — 관광 명소(TouristAttraction) + 빵부스러기
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristAttraction",
    name: spot.title,
    ...((article?.content || overview)
      ? { description: article ? article.content.replace(/[#*>`-]/g, " ").replace(/\s+/g, " ").trim() : overview }
      : {}),
    image: gallery.slice(0, 6).map((g) => g.full),
    address: {
      "@type": "PostalAddress",
      addressRegion: spot.area,
      streetAddress: spot.addr,
      addressCountry: "KR",
    },
    ...(hasMap
      ? { geo: { "@type": "GeoCoordinates", latitude: spot.mapy, longitude: spot.mapx } }
      : {}),
    ...(admission === "free" ? { isAccessibleForFree: true } : {}),
    url: canonical,
    ...(homepage ? { sameAs: homepage } : {}),
    ...(tel ? { telephone: tel } : {}),
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "나들이", item: `${SITE.url}/places` },
      { "@type": "ListItem", position: 2, name: spot.area, item: `${SITE.url}/places/${areaSlug}` },
      { "@type": "ListItem", position: 3, name: spot.title, item: canonical },
    ],
  };

  return (
    <Container className="visit-detail max-w-[820px] pb-16 pt-5">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <nav className="mb-3 flex flex-wrap items-center gap-1 text-[12.5px] text-ink-faint">
        <Link href="/places" className="hover:text-free">나들이</Link>
        <span>›</span>
        {areaSlug ? (
          <Link href={`/places/${areaSlug}`} className="hover:text-free">{spot.area}</Link>
        ) : (
          <span>{spot.area}</span>
        )}
      </nav>

      <div className="mb-2 flex items-center gap-2">
        <span className="rounded-md bg-tint px-2 py-0.5 text-[11px] font-bold text-freedark">
          {tourTypeLabel(spot.type)}
        </span>
        <span className="text-[12.5px] text-ink-faint">{spot.area}</span>
      </div>
      <h1 className="text-[24px] font-black tracking-[-0.02em] text-ink sm:text-[30px]">
        {spot.title}
      </h1>
      {forecastById[spot.id] && <WeekendIndex
        asOf={visitData.asOf} values={forecastById[spot.id]}
        rendered={new Date(Date.now()+32400000).toISOString().slice(0,10)} />}
      <VisitShortcuts mapUrl={mapUrl} address={spot.addr} tel={tel} info={tipRows.length > 0} hours={cachedIntro?.usetime} closed={cachedIntro?.restdate} />
      {hasSubstantivePlaceInfo(id) && <AdSlot label="본문 상단 광고" />}

      {gallery.length > 0 && (
        <div className="mt-4">
          <PlaceGallery images={gallery} title={spot.title} freeBadge={admission === "free"} />
        </div>
      )}


      {article ? (
        <>
          {/* 본문 소제목마다 사진 한 장씩 — 대표사진은 위 갤러리에 이미 크게 있으므로 2번째부터 사용 */}
          <ArticleBody content={placeArticleHeadings(article.content,spot.title)} images={gallery.slice(1).map((g) => g.full)} title={spot.title} links={bodyLinks} />
          {/* 글 작성에 참고한 공식 출처 — 신뢰도(E-E-A-T) 표기 */}
          {article.sources && article.sources.length > 0 && (
            <div className="mt-6 rounded-xl bg-panel px-4 py-3">
              <p className="text-[12px] font-bold text-ink-faint">참고 자료</p>
              <ul className="mt-1.5 space-y-1">
                {article.sources.map((s) => (
                  <li key={s} className="truncate text-[12px]">
                    <a href={s} target="_blank" rel="nofollow noopener noreferrer" className="text-ink-faint underline underline-offset-2 hover:text-free">
                      {s.replace(/^https?:\/\//, "").slice(0, 70)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      ) : overview ? (
        <VisitOverview text={overview} placeId={id} title={spot.title} />
      ) : (
        <section data-visit-brief="" className="mt-6 break-keep [overflow-wrap:anywhere]">
          <h2 className="mb-3 border-l-[3px] border-teal-600 pl-3 text-lg font-extrabold leading-snug text-slate-900">
            {highlight ? spot.title+" 방문 전 확인할 점" : nextPlace ? spot.title+" 근처 나들이" : location+" · "+spot.title+" 위치 안내"}
          </h2>
          {highlight ? <p className="text-base font-semibold leading-7 text-slate-900">{highlight.label} · {highlight.value}</p>
           : !nextPlace && <p className="text-base font-semibold leading-7 text-slate-900">{spot.addr || spot.area} · {tourTypeLabel(spot.type)}</p>}
          {nextPlace && <p className={highlight ? "mt-2 text-[15px] leading-7 text-slate-700" : "text-base font-semibold leading-7 text-slate-900"}>
            {spot.title}에서 <Link prefetch={false} className="text-teal-800 underline underline-offset-4" href={`/places/spot/${nextPlace.id}`}>{nextPlace.title}</Link>까지 직선 {distanceLabel(nextPlace.dist)}입니다.
          </p>}
        </section>
      )}

      {hasSubstantivePlaceInfo(id) && <AdSlot label="본문 중간 광고" />}
      {((admission !== "unknown" && !cachedIntro?.fee?.trim()) || showAddress || tel || homepage) && <dl className="mt-6 divide-y divide-line rounded-2xl border border-line bg-white">
        {admission !== "unknown" && !cachedIntro?.fee?.trim() && (
          <div className="flex gap-3 px-4 py-3">
            <dt className="w-14 shrink-0 text-[13px] font-bold text-ink-faint">입장료</dt>
            <dd className="min-w-0 flex-1 text-[14px]">
              {admission === "free" ? <span className="font-bold text-free">무료</span> : <span className="font-semibold text-ink">유료</span>}
            </dd>
          </div>
        )}
        {showAddress && <Row label="주소" value={spot.addr} />}
        {tel && <Row label="전화" value={tel} />}
        {homepage && (
          <div className="flex gap-3 px-4 py-3">
            <dt className="w-14 shrink-0 text-[13px] font-bold text-ink-faint">홈페이지</dt>
            <dd className="min-w-0 flex-1 break-all text-[14px]">
              <a href={homepage} target="_blank" rel="noopener noreferrer" className="text-free underline underline-offset-2 hover:text-freedark">
                {homepage}
              </a>
            </dd>
          </div>
        )}
      </dl>}
      {/* 방문 정보 (detailIntro2 캐시) — 이용시간·휴무일·주차·요금 등 */}
      {tipRows.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-[16px] font-extrabold text-ink">🧭 방문 정보</h2>
          <dl id="visit-info" className="divide-y divide-line rounded-2xl border border-line bg-white">
            {tipRows.map((r) => (
              <div key={r.label} className="flex gap-3 px-4 py-3">
                <dt className="w-16 shrink-0 text-[13px] font-bold text-ink-faint">{r.label}</dt>
                <dd className="min-w-0 flex-1 whitespace-pre-line text-[14px] text-ink">{r.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <NearbyParking lon={Number(spot.mapx)} lat={Number(spot.mapy)} area={spot.area} address={spot.addr} />
      {/* 볼거리·시설 (detailInfo2 캐시) — 부대시설·세부 안내 */}
      {facilities.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-[16px] font-extrabold text-ink">🖼️ 볼거리·시설</h2>
          <div className="space-y-2.5">
            {facilities.map((f, i) => (
              <div key={i} className="rounded-2xl border border-line bg-white px-4 py-3">
                {f.name && <div className="text-[14px] font-bold text-ink">{f.name}</div>}
                {f.text && <p className="mt-0.5 whitespace-pre-line text-[13.5px] leading-[1.7] text-ink-soft">{f.text}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      <LocalChoices foodLinks={nearFood} origin={spot} exclude={"place:"+spot.id}/>
      <VisitChecklist pageId={`place:${id}`} items={plan} />
      <NextStop anchor={{id:"place:"+spot.id,title:spot.title,href:"/places/spot/"+spot.id,area:spot.area,kind:"place",image:spot.image,address:spot.addr,x:Number(spot.mapx),y:Number(spot.mapy),free:admission==="free",kids:!!spot.isKid}}/>
      {/* 이 장소가 포함된 여행코스 — 하루 동선을 통째로 제안해 다음 페이지로 이어준다 */}
      {placeCourses.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-1 text-[16px] font-extrabold text-ink">🧭 이곳이 포함된 여행코스</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
            {placeCourses.map((c) => (
              <CourseCard key={c.id} course={slimCourse(c)} />
            ))}
          </div>
        </section>
      )}

      {/* 주변 나들이 장소 (가까운 2곳 + 읽을 글이 있는 곳 우선) */}
      {nearPlaces.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-3 text-[16px] font-extrabold text-ink">📍 주변 나들이 장소</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 md:grid-cols-5">
            {nearPlaces.map((p) => (
              <TourCard key={p.id} spot={p} />
            ))}
          </div>
        </section>
      )}

      <div className="mt-8 flex flex-wrap gap-2.5">
        {mapUrl && (
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-free px-5 py-2.5 text-sm font-bold text-white transition hover:bg-freedark"
          >
            🗺️ 카카오맵 길찾기
          </a>
        )}
        <Link
          href={areaSlug ? `/places/${areaSlug}` : "/places"}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-5 py-2.5 text-sm font-bold text-ink-soft transition hover:border-free/40 hover:text-free"
        >
          {spot.area} 다른 곳 보기 →
        </Link>
      </div>

      {hasSubstantivePlaceInfo(id) && <AdSlot label="본문 하단 광고" />}
      <SourceNote name="한국관광공사 관광정보" href="https://korean.visitkorea.or.kr/" dates={[{ label: "기본정보 수집일", at: (spot as typeof spot & { checkedAt?: string }).checkedAt }, { label: "기본 목록 갱신일", at: placeData.generatedAt }, { label: "소개정보 수집일", at: detail.overviewCheckedAt }, ...visitInfoDates(id)]} officialUrl={homepage} />
    </Container>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-3 px-4 py-3">
      <dt className="w-14 shrink-0 text-[13px] font-bold text-ink-faint">{label}</dt>
      <dd className="min-w-0 flex-1 text-[14px] text-ink">{value}</dd>
    </div>
  );
}
