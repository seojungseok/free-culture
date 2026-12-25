import Link from "next/link";
import TripSave from "./TripSave";
import TripStopPhoto from "./TripStopPhoto";
import {straightKm} from "@/lib/planner";
import {distanceLabel} from "@/lib/nearby";
import { nearbyStops } from "@/lib/plannerData";
import type { TripStop } from "@/lib/planner";
import {stopFacts} from '@/lib/plannerFacts';
import {SIDO_SLUG} from '@/lib/classify';
export default function NextStop({anchor:input,camping=false}: {anchor:TripStop;camping?:boolean}) {
  const anchor=stopFacts(input);
  const regionSlug=(SIDO_SLUG as Record<string,string>)[anchor.area];
  const candidates=nearbyStops(anchor).filter(s=>s.kind==="place").slice(0,2);
  return <section className="my-6 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:p-4" aria-label="일정 만들기">
    <h2 className="text-[17px] font-extrabold text-slate-900">{camping ? "캠핑 전후, 가까운 한 곳" : "여기까지 왔는데 한 곳 더"}</h2>
    <div className="flex flex-wrap items-center justify-between gap-x-2 text-sm">
      <Link href={anchor.href} prefetch={false} className="min-w-0 flex-1 break-words text-slate-700"><span className="mr-2 text-xs font-bold text-teal-800">출발</span>{anchor.title}</Link>
      <TripSave label="이곳 저장" className="max-w-full" trip={{id:anchor.id,title:anchor.title,stops:[anchor]}}/>
    </div>
    {candidates.length ? <div className="grid gap-3 sm:grid-cols-2">
      {candidates.map(s=><article key={s.id} className="flex min-w-0 flex-col rounded-xl border border-slate-200 bg-white px-3 pt-3">
        <Link href={s.href} prefetch={false} className="group flex flex-1 items-start gap-3">
          <TripStopPhoto src={s.image} title={s.title}/>
          <span className="min-w-0">
            <span className="block text-xs font-bold text-teal-800">직선 {distanceLabel(straightKm(anchor,s))}</span>
            <span className="mt-1 block break-words text-sm font-bold leading-5 text-slate-900 group-hover:underline">{s.title}</span>
            {s.summary && <span className="mt-1 line-clamp-2 break-words text-xs leading-5 text-slate-600">{s.summary}</span>}
          </span>
        </Link>
        <div className="relative mt-2 border-t border-slate-100">
          <details className="break-words text-xs leading-5 text-slate-600">
            <summary className="mr-24 min-h-11 cursor-pointer py-3 font-semibold text-slate-700">방문 정보</summary>
            <div className="space-y-1 pb-3">
              {s.address&&<p>주소 · {s.address}</p>}
              <p>{s.free?"공개 자료상 무료 입장":"이용요금 확인 필요"}</p>
              {s.hoursText&&<p>운영시간 · {s.hoursText}</p>}
              {s.restText&&<p>휴무 · {s.restText}</p>}
              {s.parkingText&&<p>주차 · {s.parkingText}</p>}
              {s.accessText&&<p>이동 편의 · {s.accessText}</p>}
              <Link className="inline-flex min-h-11 items-center font-bold text-teal-800" href={s.href} prefetch={false}>상세 보기 →</Link>
            </div>
          </details>
          <TripSave label="두 곳 저장" className="text-right [&>button]:absolute [&>button]:right-0 [&>button]:top-0 [&>span]:pb-2" trip={{id:"around:"+anchor.id+":"+s.id,title:s.title+" 함께 보기",stops:[anchor,s]}}/>
        </div>
      </article>)}
    </div> : <p className="my-2 text-sm text-slate-600">직선 3km 안에 등록된 추천 장소가 없어요.</p>}
    {!!candidates.length && <p className="mt-3 text-xs leading-5 text-slate-600">직선 3km 이내 · 실제 이동 경로와 {camping?"입퇴실 시간, ":""}운영시간을 확인하세요.</p>}
    <div className="flex flex-wrap justify-between text-xs sm:justify-start sm:gap-x-4 sm:text-[13px] font-bold text-teal-800">
      {regionSlug&&<Link href={'/region/'+regionSlug} prefetch={false} className="inline-flex min-h-11 items-center">{anchor.area} 나들이</Link>}
      <Link href="/plan" className="inline-flex min-h-11 items-center">조건별 추천</Link>
      <Link href="/saved" className="inline-flex min-h-11 items-center">보관함</Link>
    </div>
  </section>;
}
