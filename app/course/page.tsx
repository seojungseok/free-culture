import { withSearchMetadata } from '@/lib/searchMetadata';
import { Suspense } from "react";
import type { Metadata } from "next";
import { Band } from "@/components/Band";
import CourseBrowser from "@/components/CourseBrowser";
import InjeAutumnCourse from "@/components/InjeAutumnCourse";
import { filterCourses, getCourseAreaCounts, getCourseCount, slimCourse } from "@/lib/courses";
import { areaFestivals } from "@/lib/festivals";
import Link from "next/link";
import InitialIndexPreview from "@/components/InitialIndexPreview";

export const revalidate = 86400;

export const metadata: Metadata = withSearchMetadata({
  title: "전국 여행코스 — 당일치기·1박2일·2박3일 국내 여행 코스",
  description: "전국 여행코스를 지역·기간·테마로 골라보세요. 온천과 족욕, 가족 물놀이를 즐길 수 있는 당일 코스와 여행지별 방문 순서를 안내합니다.",
  keywords: ["국내여행 코스", "당일치기", "1박2일", "여행코스 추천", "온천 여행", "국내 온천"],
  alternates: { canonical: "/course" },
});

export default function CoursePage() {
  const total = getCourseCount();
  const publishedCourses = filterCourses();
  const courses = publishedCourses.map(slimCourse);
  const preview = publishedCourses.slice(0, 18).map((course) => ({
    href: `/course/c/${course.id}`, title: course.title,
    meta: `${course.area} · ${course.stops.slice(0, 3).map((stop) => stop.name).join(" → ")}`,
  }));
  const injeFestival = areaFestivals("강원", { withinDays: 120, limit: 20 })
    .find((festival) => /인제/.test(`${festival.title} ${festival.addr}`));

  return (
    <>
      <Band tone="tint" innerClassName="py-5">
        <h1 className="text-[24px] font-black tracking-[-0.02em] text-ink sm:text-[30px]">
          <span className="text-free">🧭 여행코스</span>
        </h1>
        <p className="mt-1 text-[14px] text-ink-soft">
          전국 여행코스 <span className="whitespace-nowrap">{total.toLocaleString()}개</span> — 기간·테마·지역으로 골라보세요
        </p>
      </Band>
      <div className="mx-auto max-w-6xl px-5 pt-4">
        <Link href="/course/theme/hot-springs" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-teal-50 px-5 py-4 text-teal-950">
          <div><h2 className="font-extrabold">하루 온천 여행 10선</h2>
          <p className="mt-1 text-sm">가볍게 즐기는 족욕부터 가족 물놀이까지, 온천과 함께 들를 곳을 골라보세요.</p></div>
          <span className="text-sm font-bold text-teal-800">온천 코스 보기 →</span>
        </Link>
      </div>
      {injeFestival && <InjeAutumnCourse festival={injeFestival} />}
      <Suspense fallback={<InitialIndexPreview title="등록된 여행코스" items={preview} />}>
        <CourseBrowser courses={courses} areas={getCourseAreaCounts()} total={total} />
      </Suspense>
    </>
  );
}
