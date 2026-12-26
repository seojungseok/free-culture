import CategoryHeader from "@/components/CategoryHeader";
import { withSearchMetadata } from '@/lib/searchMetadata';
import type { Metadata } from "next";
import { Suspense } from "react";
import { getPlaceCount, getPlacesSample, getTourAreaCounts, getTypeCounts, slimTours, tourTypeLabel } from "@/lib/tour";
import PlacesBrowser from "@/components/PlacesBrowser";
import InitialIndexPreview from "@/components/InitialIndexPreview";

// 목록은 하루 1회 재생성 → 새 데이터 하루 내 반영
export const revalidate = 86400;

export const metadata: Metadata = withSearchMetadata({
  title: "나들이·가볼만한 곳 — 전국 관광지·문화시설·체험 명소",
  keywords: ["나들이", "가볼만한 곳", "주말 나들이", "전국 관광지", "문화시설", "체험 명소"],
  description:
    "전국의 관광지·박물관·과학관·수목원·체험 명소를 지역·유형별로 모았어요. 장소 소개와 지도·홈페이지 링크 제공.",
  alternates: { canonical: "/places" },
});

export default function PlacesPage() {
  const total = getPlaceCount();
  const spots = slimTours(getPlacesSample(600));
  const areas = getTourAreaCounts();
  const preview = spots.slice(0, 18).map((spot) => ({
    href: `/places/spot/${spot.id}`, title: spot.title,
    meta: `${spot.area} · ${tourTypeLabel(spot.type)}${spot.addr ? ` · ${spot.addr}` : ""}`,
  }));

  return (
    <>
      <CategoryHeader category="places" description={<>관광지와 문화시설 {total.toLocaleString()}곳에서 가고 싶은 지역과 장소를 골라보세요.</>} />

      <Suspense fallback={<InitialIndexPreview title="나들이 장소 미리보기" items={preview} />}>
        <PlacesBrowser spots={spots} areas={areas} total={total} typeTotals={getTypeCounts()} />
      </Suspense>
    </>
  );
}
