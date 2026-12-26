import { withSearchMetadata } from '@/lib/searchMetadata';
import type { Metadata } from "next";
import { getFree } from "@/lib/data";
import CollectionView from "@/components/CollectionView";
import { addDaysYmd, todayYmd } from "@/lib/dates";


export const revalidate = 900;
export const metadata: Metadata = withSearchMetadata({
  title: "전국 무료 문화행사: 오늘 진행 중·곧 열리는 체험·전시·공연",
  description:
    "오늘부터 30일 안에 열리는 무료 공연과 전시를 찾아보세요. 일부 무료 행사는 대상과 신청 조건을 확인하세요.",
  alternates: { canonical: "/free" },
});

export default function FreePage() {
  // 완전 무료 + 조건부 무료 포함
  const today = todayYmd();
  const free = getFree(true);
  const events = free.filter((event) => event.startDate <= today && event.endDate >= today);
  const upcoming = free.filter(event => event.startDate > today && event.startDate <= addDaysYmd(today, 30))
    .sort((a,b)=>a.startDate.localeCompare(b.startDate));
  return (
    <CollectionView
      title={
        <>
        <span className="text-free">무료</span> 문화행사
        </>
      }
      subtitle="오늘 진행 중이거나 앞으로 30일 안에 시작하는 무료·일부 무료 행사입니다."
      events={events}
      upcoming={upcoming}
    />
  );
}
