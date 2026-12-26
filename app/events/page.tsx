import CategoryHeader from "@/components/CategoryHeader";
import { withSearchMetadata } from '@/lib/searchMetadata';
import { Suspense } from "react";
import type { Metadata } from "next";
import { getAllEvents, slimForClient } from "@/lib/data";
import DateBrowser from "@/components/DateBrowser";
import InitialIndexPreview from "@/components/InitialIndexPreview";
import { todayYmd } from "@/lib/dates";
import { fmtRange } from "@/lib/format";

// 목록은 하루 1회 재생성 → 새 행사 하루 내 반영
export const revalidate = 86400;

export const metadata: Metadata = withSearchMetadata({
  title: "전국 문화행사 — 무료·저렴 전시·공연·축제",
  description:
    "전국의 무료·저렴한 전시·공연·축제·체험을 날짜·지역·분야·가격으로 골라보세요. 매일 자동 업데이트됩니다.",
  alternates: { canonical: "/events" },
});

export default function EventsPage() {
  const events = slimForClient(getAllEvents());
  const preview = events.filter((event) => event.endDate >= todayYmd()).slice(0, 18)
    .map((event) => ({ href: `/event/${event.id}`, title: event.title, meta: `${event.area} · ${fmtRange(event.startDate, event.endDate)} · ${event.place || "장소 확인 필요"}` }));
  return (
    <>
      <CategoryHeader category="events" description={<>전시와 공연, 축제를 지역과 날짜, 관람료로 찾아보세요.</>} />
      <Suspense fallback={<InitialIndexPreview title="현재 등록된 문화행사" items={preview} />}>
        <DateBrowser events={events} openFilters />
      </Suspense>
    </>
  );
}
