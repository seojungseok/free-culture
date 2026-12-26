import CategoryHeader from "@/components/CategoryHeader";
import { withSearchMetadata } from '@/lib/searchMetadata';
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/Band";
import KidCoursesBrowser from "@/components/KidCoursesBrowser";
import { kidCoursesLite, kidAreaCounts } from "@/lib/kidCourses";
import { SITE } from "@/lib/site";

export const revalidate = 86400;

export function generateMetadata(): Metadata {
  const title = "아이와 가볼 만한 곳 | 지역별 장소와 테마 코스";
  const description = "서울·경기·부산·제주에서 아이와 갈 장소를 지역별로 살펴보세요. 동물·놀이·배움·자연 테마 코스는 하루 일정 후보로 비교할 수 있습니다.";
  return withSearchMetadata({
    title,
    description,
    keywords: ["아이와 갈만한 곳", "아이랑 가볼만한 곳", "아이와 함께", "실내 아이와", "비오는날 아이와", "가족 나들이", "아이 체험", "키즈 나들이", "아이 데리고 갈만한 곳"],
    alternates: { canonical: "/kids" },
    openGraph: { title, description, url: `${SITE.url}/kids`, type: "website" },
    twitter: { card: "summary", title, description },
  });
}

export default function KidsPage() {
  const courses = kidCoursesLite();
  const areas = kidAreaCounts();
  const collectionLd = {
    "@context": "https://schema.org", "@type": "CollectionPage",
    name: "아이와 함께 테마별 코스",
    description: `테마·지역별 아이와 함께 코스 ${courses.length}개`,
    url: `${SITE.url}/kids`,
    isPartOf: { "@type": "WebSite", name: SITE.name, url: SITE.url },
  };
  const breadcrumbLd = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "홈", item: SITE.url },
      { "@type": "ListItem", position: 2, name: "아이와 함께", item: `${SITE.url}/kids` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <CategoryHeader
        category="kids"
        action={
          <Link
            href="/playgrounds"
            aria-label="어린이 놀이터·물놀이터 찾기"
            className="inline-flex min-h-10 items-center gap-1 whitespace-nowrap rounded-full border border-line px-3 text-xs font-bold text-free hover:border-free sm:text-sm"
          >
            <span className="hidden sm:inline">어린이</span>놀이터·물놀이터<span className="hidden sm:inline">찾기</span> →
          </Link>
        }
      />

      <div className="bg-panel">
        <Container className="py-4 sm:py-5">
          <KidCoursesBrowser courses={courses} areas={areas} />
        </Container>
      </div>
    </>
  );
}
