import { withSearchMetadata } from '@/lib/searchMetadata';
import type { Metadata } from "next";
import Link from "next/link";
import Planner from "@/components/Planner";
import { plannerOptions } from "@/lib/plannerData";
import { todayYmd,weekendRangeYmd,ymdToDash,addDaysYmd } from "@/lib/dates";
export const revalidate = 3600;
export const metadata:Metadata=withSearchMetadata({title:"지역·날짜별 맞춤 나들이 추천",description:"지역과 날짜, 여유 시간에 맞는 방문 후보를 고르고 이 브라우저 보관함에 저장하세요.",robots:{index:false,follow:true},alternates:{canonical:"/plan"}});
export default function Page(){const today=todayYmd();return <div className="mx-auto max-w-6xl px-3 py-4 sm:px-5 sm:py-6"><nav aria-label="경로" className="mb-2 text-xs text-ink-soft"><Link href="/">홈</Link> / 맞춤 추천</nav><h1 className="text-2xl font-black sm:text-3xl">내게 맞는 나들이 코스 찾기</h1><p className="mb-4 mt-1 text-sm leading-6 text-ink-soft">지역과 날짜를 고르면 조건에 맞는 코스를 최대 3개 추천해 드려요.</p>
      <Planner options={plannerOptions()} initialDate={ymdToDash(weekendRangeYmd().start)} minDate={ymdToDash(today)} maxDate={ymdToDash(addDaysYmd(today,60))}/></div>;}
