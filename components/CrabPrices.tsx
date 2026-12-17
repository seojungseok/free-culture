"use client";

import { useState } from "react";
import type { sets } from "@/lib/badamaeulMenu";

export default function CrabPrices({ rows }: { rows: typeof sets }) {
  const [people, select] = useState(0);
  const counts = Array.from(new Set(rows.map(row => row.people))).sort((a,b) => a-b);
  const visible = counts.filter(n => !people || n === people);
  return <div>
    <div className="my-4 grid grid-cols-6 gap-1 rounded-2xl bg-slate-100 p-1 sm:gap-2" role="group" aria-label="함께 식사할 인원">
      {[0,...counts].map(n => <button type="button" key={n} aria-pressed={people === n}
        onClick={() => select(n)}
        className={"min-h-11 rounded-xl text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-base " +
          (people === n ? "bg-brandblue text-white shadow-sm" : "text-slate-700 hover:bg-white")}>
        {n ? n+"인" : "전체"}
      </button>)}
    </div>
    <div aria-live="polite">
      <p className="mb-2 text-sm font-medium text-slate-600">{people ? people+"인" : "인원별"} 세트 총액 · 원</p>
      <div className="overflow-hidden rounded-2xl border border-slate-200">
        <table className="w-full table-fixed text-center text-[15px] tabular-nums sm:text-lg">
          <caption className="sr-only">대게 중량별 대게세트 및 대게회세트 총액, 단위 원</caption>
          <colgroup><col className="w-[17%]"/><col className="w-[23%]"/><col className="w-[30%]"/><col className="w-[30%]"/></colgroup>
          <thead className="bg-[#153854] text-[13px] leading-5 text-white sm:text-base">
            <tr>{["인원","대게","대게세트","대게회세트"].map(h => <th key={h} scope="col" className="py-3.5">{h}</th>)}</tr>
          </thead>
          {visible.map(n => {
            const group = rows.filter(row => row.people === n);
            return <tbody key={n} className="border-t-2 border-slate-200 first-of-type:border-0">
              {group.map((row,i) => <tr key={row.size} className="border-t border-slate-100 first:border-0">
                {!i && <th scope="rowgroup" rowSpan={group.length} className="bg-slate-50 font-extrabold text-ink">{n}인</th>}
                <th scope="row" className="py-3 leading-5 text-ink">{row.kg}kg<span className="block text-[12px] font-medium text-slate-600 sm:text-sm">{row.size}세트</span></th>
                <td className="font-bold tracking-tight text-ink">{row.crab?.toLocaleString("ko-KR") ?? "—"}</td>
                <td className="bg-blue-50/50 font-extrabold tracking-tight text-blue-800">{row.withFish.toLocaleString("ko-KR")}</td>
              </tr>)}
            </tbody>;
          })}
        </table>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-600">C세트는 1마리(1kg), B세트는 2마리(2kg), A세트는 3마리(3kg)입니다.{(!people || people === 4) && " ‘—’는 메뉴판에 가격이 없는 구성입니다."}</p>
    </div>
  </div>;
}
