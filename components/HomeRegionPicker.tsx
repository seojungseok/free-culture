"use client";

import Link from "next/link";

const mobileOrder: Record<string, string> = { 서울: "order-1", 경기: "order-2", 인천: "order-3" };

export default function HomeRegionPicker({ regions, open, setOpen }: { open: boolean; setOpen: (value: boolean) => void; regions: {name: string; href: string}[] }) {
  return <nav aria-labelledby="home-region-title" className="mx-auto w-full max-w-[1120px] px-5 py-4 sm:px-6 sm:py-8 lg:px-8">
    <h2 id="home-region-title" className="scroll-mt-24 border-t border-slate-200 text-lg font-bold tracking-tight text-ink sm:mb-4 sm:pt-6">
      <span className="hidden sm:inline">전국 지역별 나들이</span>
      <button type="button" aria-expanded={open} aria-controls="home-regions" onClick={() => setOpen(!open)}
        className="flex min-h-14 w-full items-center justify-between gap-2 text-left sm:hidden">
        전국 지역별 나들이
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-brandblue">
          {open ? "접기" : "펼치기"}
          <svg aria-hidden="true" viewBox="0 0 20 20" width="18" height="18" className={open ? "rotate-180" : ""}>
            <path d="m5 8 5 5 5-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
    </h2>
    <div id="home-regions" data-region-primary className="grid grid-cols-3 gap-2 sm:grid-cols-6">
      {[{name:"전체",href:"/places"}, ...regions].map(({name,href}) =>
        <Link key={name} href={href} prefetch={false} className={`${open ? "inline-flex" : mobileOrder[name] ? "inline-flex " + mobileOrder[name] : "hidden"} sm:inline-flex sm:order-none min-h-11 items-center justify-center rounded-xl bg-slate-50 text-sm font-semibold text-slate-700 transition-colors first:bg-blue-50 first:text-brandblue hover:bg-blue-100 hover:text-brandblue focus-visible:outline-2 focus-visible:outline-blue-600`}>{name}</Link>)}
    </div>
  </nav>;
}
