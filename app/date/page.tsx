import DateThemes from "@/components/DateThemes";
import CategoryHeader from "@/components/CategoryHeader";
import { withSearchMetadata } from '@/lib/searchMetadata';
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/Band";
import DateRegionBrowser from "@/components/DateRegionBrowser";
import NearbyDateCourses from "@/components/NearbyDateCourses";
import { SITE } from "@/lib/site";
import { getDateCourses, dateAreaCounts, dateCourseGeo } from "@/lib/dateCourses";

export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  const n = getDateCourses().length;
  const title = "전국 데이트 코스 " + n + "개와 물가·정원 산책 데이트 20선";
  const description = "카페에서 산책을 거쳐 식사로 이어지는 데이트 코스를 지역별로 비교하세요. 물가와 정원에서 둘이 걷기 좋은 길도 소개합니다.";
  return withSearchMetadata({
    title,
    description,
    keywords: [
      "카페데이트", "내 주변 카페데이트", "카페데이트 코스", "전국 카페데이트",
      "카페 공원 맛집 코스", "반나절 데이트 코스", "가까운 카페데이트", "지역별 카페데이트",
    ],
    alternates: { canonical: "/date" },
    openGraph: { title, description, url: `${SITE.url}/date`, type: "website" },
    twitter: { card: "summary", title, description },
  });
}

export default function DateHubPage() {
  const all = getDateCourses();
  const areas = dateAreaCounts();
  const geo = dateCourseGeo();

  // SEO 구조화 데이터 — 카페데이트 코스 모음(CollectionPage) + 지역 목록(ItemList) + 이동경로(Breadcrumb)
  const collectionLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "전국 카페데이트 코스",
    description: `카페와 산책, 식사를 묶은 데이트 코스 ${all.length}곳`,
    url: `${SITE.url}/date`,
    isPartOf: { "@type": "WebSite", name: SITE.name, url: SITE.url },
    about: { "@type": "Thing", name: "카페데이트 코스" },
  };
  const regionsLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "지역별 카페데이트 코스",
    itemListElement: areas.map((a, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: `${a.area} 카페데이트`,
      url: `${SITE.url}/date/${a.slug}`,
    })),
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "홈", item: SITE.url },
      { "@type": "ListItem", position: 2, name: "카페데이트", item: `${SITE.url}/date` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(regionsLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <CategoryHeader category="date" description={<>카페와 산책, 식사를 묶은 전국 {all.length.toLocaleString()}개 코스</>} />


      <div className="bg-panel">
        {/* 지역 선택기 — 전국 + 시도. 기본 전국, 구간 거리별로 나눠 미리보기.
            내 위치 찾기 버튼은 지역 탭 바로 아래(잘 보이게) 배치 */}
        <Container className="py-6">
          <DateThemes />
          <DateRegionBrowser courses={geo} areas={areas} belowTabs={<NearbyDateCourses courses={geo} />} />
        </Container>

        {/* SEO — 지역별 페이지 크롤 링크 */}
        <Container className="pb-12">
          <p className="mb-2 text-[12.5px] font-bold text-ink-faint">지역별 카페데이트</p>
          <div className="flex flex-wrap gap-x-3 gap-y-1.5">
            {areas.map((a) => (
              <Link key={a.slug} href={`/date/${a.slug}`} className="text-[13px] text-ink-soft hover:text-free">
                {a.area} 카페데이트
              </Link>
            ))}
          </div>
        </Container>
      </div>
    </>
  );
}
