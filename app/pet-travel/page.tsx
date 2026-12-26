import CategoryHeader from "@/components/CategoryHeader";
import { withSearchMetadata } from '@/lib/searchMetadata';
import type { Metadata } from "next";
import PetTravelBrowser from "@/components/PetTravelBrowser";
import { getPetTravelPlaces, petOverview } from "@/lib/petTravel";

export const revalidate = false;
export const metadata: Metadata = withSearchMetadata({ title: "반려동물 여행지 추천 | 강아지와 가볼만한곳 전국 필터", description: "전국 반려동물 동반 여행지를 지역·관광 유형별로 찾아보세요. API 기반 주소, 사진, 운영·편의시설, 동반 안내와 개별 여행지 상세 페이지를 제공합니다.", keywords: ["반려동물 여행", "반려동물 동반 여행", "강아지와 가볼만한곳", "애견동반 관광지", "반려견 산책", "강아지 여행지 추천"], alternates: { canonical: "/pet-travel" }, openGraph: { url: "/pet-travel" } });

export default function PetTravelPage() {
  // Bounded server-rendered preview; the existing API still supplies the full filter set.
  const initial = getPetTravelPlaces().map(p => ({id:p.id,title:p.title,address:p.address || p.addr || '',area:p.area || '',image:p.image || '',type:p.type || '',summary:petOverview(p).slice(0,180)}));
  return <><CategoryHeader category="pet-travel" description={<>반려동물과 갈 수 있는 장소를 찾고, 동반 가능 구역과 크기 제한을 확인하세요.</>} /><PetTravelBrowser initial={initial} /></>;
}
