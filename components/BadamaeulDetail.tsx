import Image from "next/image";
import { restaurantIntroRows } from "@/lib/tourExtra";
import TripSave from "@/components/TripSave";
import PlaceGallery, { type GalleryImage } from "@/components/PlaceGallery";
import type { Restaurant } from "@/lib/nearby";
import { badaHours, badaPhone } from "@/lib/badamaeul";
import { crabPhoto, imageBase, sets, mealGroups } from "@/lib/badamaeulMenu";

import CrabPrices from "@/components/CrabPrices";
const sectionTitle = "mb-3 text-xl font-black tracking-tight text-ink sm:text-2xl";

export default function BadamaeulDetail({ r, gallery, mapUrl }: {
  r: Restaurant; gallery: GalleryImage[]; mapUrl?: string;
}) {
  const services = restaurantIntroRows(r.id).filter(row => ["주차", "포장", "예약 안내"].includes(row.label));
  const phoneUrl = "tel:" + badaPhone.replaceAll("-", "");
  return <article className="break-keep text-[15px] leading-7 text-ink-soft">
    <header className="mb-4 flex items-center justify-between gap-2">
      <div>
        <p className="text-sm font-semibold text-brandblue">강릉시 강동면 · 대게와 회</p>
        <h1 className="mt-1 text-[clamp(1.32rem,6vw,2rem)] font-black leading-tight tracking-tight text-ink">{r.title}</h1>
      </div>
      <TripSave variant="heart" className="relative shrink-0" trip={{id:"food:"+r.id,title:r.title,stops:[{id:"food:"+r.id,title:r.title,href:"/food/spot/"+r.id,area:r.area,kind:"food",address:r.addr}]}} />
    </header>

    <div className="grid items-center gap-4 sm:grid-cols-[1.25fr_1fr] sm:gap-6">
      <PlaceGallery title={r.title + " 매장 외관"} images={gallery} />
      <div>
        <h2 className="font-extrabold text-ink">영업시간</h2>
        <dl className="mt-1 tabular-nums">{badaHours.map(h =>
          <div key={h.label} className="flex items-baseline gap-5">
            <dt className="w-12">{h.label}</dt>
            <dd className="text-lg font-bold text-ink">{h.opens}–{h.closes}</dd>
          </div>)}
        </dl>
        <p className="mb-3 mt-2 text-sm leading-6">{r.addr}</p>
        <a href={phoneUrl} className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brandblue px-2 text-base font-bold text-white hover:brightness-95">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 3H4a2 2 0 0 0-2 2c0 9 8 17 17 17a2 2 0 0 0 2-2v-3l-5-2-2 2a15 15 0 0 1-7-7l2-2-2-5Z"/></svg>
          {badaPhone}
        </a>
        <div className="mt-2 flex gap-2 text-center text-sm font-bold text-ink">
          <a href="#menu" className="flex-1 rounded-xl border border-line py-3">메뉴·가격</a>
          {mapUrl && <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-xl border border-line py-3">지도 보기 ↗</a>}
        </div>
      </div>
    </div>
    <aside className="mt-5 rounded-2xl bg-blue-50 px-5 py-4 text-sm leading-6 text-slate-700">
      <h2 className="mb-1 text-base font-extrabold text-blue-900">정동진 픽업 안내</h2>
      메뉴판에 따르면 <strong>정동진 썬크루즈호텔을 포함한 정동진 전 지역</strong>에서 무료 픽업이 가능합니다.
      출발 전에 <a href={phoneUrl} className="font-bold text-blue-800 underline underline-offset-4">매장에 전화해</a> 인원과 만날 장소, 시간을 정하세요.
    </aside>

    <section id="menu" className="mt-9 scroll-mt-24">
      <h2 className={sectionTitle}>바다마을횟집 메뉴판</h2>
      <nav className="mb-5 grid grid-cols-3 gap-2 text-center text-sm font-bold text-blue-900" aria-label="메뉴 바로가기">
        <a className="rounded-xl bg-blue-50 py-2.5" href="#sets">대게 세트</a>
        <a className="rounded-xl bg-blue-50 py-2.5" href="#meals">식사·탕</a>
        <a className="rounded-xl bg-blue-50 py-2.5" href="#original">원본 보기</a>
      </nav>
      <div className="grid items-center gap-4 sm:grid-cols-2 sm:gap-6">
        <a href={crabPhoto} target="_blank" rel="noopener noreferrer" aria-label="바다마을횟집 대게 사진 크게 보기">
          <Image unoptimized src={crabPhoto} width={993} height={708} alt="정동진 바다마을횟집에서 손질해 내놓은 대게" className="h-auto w-full rounded-2xl" />
        </a>
        <div>
          <h3 className="mb-2 text-lg font-extrabold text-ink">대게세트와 대게회세트의 차이</h3>
          <p>두 세트 모두 기본 상차림에 대게, 조개탕, 꽃게라면, 매운탕이 포함돼요. <strong className="text-blue-800">대게회세트에는 모둠회가 더해집니다.</strong></p>
          <p className="mt-2">두 분이 대게 1kg을 주문할 때 대게세트는 15만 원, 모둠회를 곁들이면 20만 원입니다.</p>
        </div>
      </div>
      <h3 id="sets" className="mt-7 scroll-mt-24 text-lg font-extrabold text-ink">인원별 대게 세트 가격</h3>
      <CrabPrices rows={sets}/>
    </section>

    <section id="meals" className="mt-9 scroll-mt-24">
      <h2 className={sectionTitle}>식사와 매운탕</h2>
      <div className="space-y-5">
        {mealGroups.map(({name, note, items}) => <section key={name} className="overflow-hidden rounded-2xl border border-slate-200">
          <h3 className="bg-slate-50 px-3.5 py-3 text-[17px] font-extrabold text-[#153854] sm:px-5">{name}</h3>
          <dl className="divide-y divide-slate-100 px-3.5 sm:px-5">
            {items.map(([title, price]) => <div key={title} className="flex items-center justify-between gap-2 py-3 leading-6">
              <dt className="font-medium text-ink">{title}</dt>
              <dd className="shrink-0 text-base font-bold tabular-nums text-ink">{price.toLocaleString("ko-KR")}원</dd>
            </div>)}
          </dl>
          {note && <p className="px-3.5 pb-4 text-sm leading-6 text-slate-600 sm:px-5">{note}</p>}
        </section>)}
      </div>
    </section>

    <section id="original" className="mt-9 scroll-mt-24">
      <h2 className={sectionTitle}>매장 메뉴판 원본</h2>
      <a className="block text-sm font-semibold text-brandblue" href={imageBase + "menu-full.webp"} target="_blank" rel="noopener noreferrer">
        <Image unoptimized src={imageBase + "menu.webp"} alt="정동진 바다마을횟집 식사 메뉴와 대게세트 가격이 적힌 매장 메뉴판" width={1100} height={714} className="mb-2 w-full rounded-2xl" />
        고화질 메뉴판 크게 보기 ↗
      </a>
      <p className="mt-2 text-sm leading-6">가격과 구성은 제공받은 메뉴판 기준입니다. 방문일의 가격과 마지막 주문 시간은 매장에 확인해 주세요.</p>
    </section>
    {services.length > 0 && <p className="mt-6 text-sm">한국관광공사 안내 기준 · {services.map(row => row.label === "예약 안내" ? row.value : row.label + " " + row.value).join(" · ")}</p>}
    <p className="mt-5 border-t border-line pt-4 text-[13px] leading-6">2026년 12월 17일 수정 · 연락처와 영업시간은 업체 정정 내용과 명함을, 메뉴와 픽업 안내는 제공받은 메뉴판을 반영했습니다. 위치 좌표와 매장 외관 사진은 한국관광공사 관광정보를 참고했습니다.</p>
  </article>;
}
