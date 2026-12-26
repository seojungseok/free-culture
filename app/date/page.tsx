import { formatDateDistance } from "@/lib/dateDistance";
import indoor from "@/data/date-indoor.json";
import {dateStories,dateHref} from "@/lib/dateStories";
import DatePicker, {type DatePick} from "@/components/DatePicker";
import CategoryHeader from "@/components/CategoryHeader";
import { withSearchMetadata } from '@/lib/searchMetadata';
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/Band";

import NearbyDateCourses from "@/components/NearbyDateCourses";
import { SITE } from "@/lib/site";
import { dateAreaCounts, dateCourseGeo } from "@/lib/dateCourses";

export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  const title = "전국 데이트 코스 | 실내 전시·체험부터 산책과 카페까지";
  const description = "서울·인천·경기와 전국의 실내 데이트 코스를 찾아보세요. 겨울에 즐기기 좋은 전시와 체험, 장소별 주차 방법과 산책 코스를 소개합니다.";
  return withSearchMetadata({
    title,
    description,
    keywords: [
      "실내 데이트", "겨울 데이트", "서울 데이트", "인천 데이트", "경기 데이트",
      "카페 공원 맛집 코스", "반나절 데이트 코스", "가까운 카페데이트", "지역별 카페데이트",
    ],
    alternates: { canonical: "/date" },
    openGraph: { title, description, url: `${SITE.url}/date`, type: "website" },
    twitter: { card: "summary", title, description },
  });
}

export default function DateHubPage() {

  const areas = dateAreaCounts();
  const geo = dateCourseGeo();
  // Interleave regions so the first screen is not dominated by one city.
  const queues = Array.from(new Set(indoor.map(s=>s.area))).map(area=>indoor.filter(s=>s.area===area));
  const places = Array.from({length:Math.max(...queues.map(q=>q.length))},(_,i)=>queues.map(q=>q[i]).filter(Boolean)).flat();
  const picks:DatePick[] = [
    ...places.map(s=>({category:s.type,area:s.area,district:[s.place.addr,s.place.title,s.second.addr,s.second.title,s.second.kind].join(" "),title:s.title,
      route:{first:s.place.title,second:s.second.title,detail:[s.second.kind,formatDateDistance(s.second.meters),s.second.travel].filter(Boolean).join(" · ")},
      subtitle:s.lead,image:s.place.image,href:"/date/indoor/"+s.id})),
    ...dateStories.map(s=>({category:s.theme,area:s.area,district:s.city+" "+s.park.title+" "+s.cafe.title,title:s.title,
      subtitle:s.lead,image:s.park.image||s.cafe.image,href:dateHref(s)})),
    ...geo.map(s=>({category:"cafe",area:s.area,district:s.city,title:s.title,subtitle:s.park+" → "+s.food,image:s.image,href:"/date/c/"+s.id})),
  ];

  // SEO 구조화 데이터 — 카페데이트 코스 모음(CollectionPage) + 지역 목록(ItemList) + 이동경로(Breadcrumb)
  const collectionLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "전국 데이트 코스",
    description: "실내 전시와 체험, 물가와 정원 산책, 카페 데이트를 지역별로 소개합니다.",
    url: `${SITE.url}/date`,
    isPartOf: { "@type": "WebSite", name: SITE.name, url: SITE.url },
    about: { "@type": "Thing", name: "데이트 코스" },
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
      { "@type": "ListItem", position: 2, name: "데이트", item: `${SITE.url}/date` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(regionsLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <CategoryHeader category="date" description="전시를 보고 카페로, 산책을 마치고 식당으로. 둘이 함께 갈 코스를 골라보세요." />


      <div className="bg-panel">
        <Container className="py-5">
          <DatePicker picks={picks} cafes={<NearbyDateCourses courses={geo} />}/>
        </Container>

        <Container className="pb-6">
          <details className="rounded-xl border border-line bg-white p-4">
            <summary className="cursor-pointer font-bold">전국 실내 데이트 {places.length}편 한눈에 보기</summary>
            <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              {places.map(s=><Link prefetch={false} key={s.id} className="py-1 hover:underline" href={"/date/indoor/"+s.id}>{s.area} · {s.place.title} → {s.second.title}</Link>)}
            </div>
          </details>
        </Container>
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
