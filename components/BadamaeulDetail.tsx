import Image from "next/image";
import { restaurantIntroRows } from "@/lib/tourExtra";
import TripSave from "@/components/TripSave";
import PlaceGallery, { type GalleryImage } from "@/components/PlaceGallery";
import type { Restaurant } from "@/lib/nearby";
import { badaHours, badaPhone } from "@/lib/badamaeul";
import { crabPhoto, imageBase, sets, meals } from "@/lib/badamaeulMenu";

const won = (n: number | null) => n == null ? "—" : n.toLocaleString("ko-KR") + "원";
const sectionTitle = "mb-3 text-xl font-black tracking-tight text-ink sm:text-2xl";
const examples = [["hoe", "모둠회"], ["mulhoe", "물회"], ["ramyeon", "꽃게라면"]];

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

    <div className="grid items-center gap-5 sm:grid-cols-2 sm:gap-6">
      <a href={crabPhoto} aria-label="바다마을횟집 대게 사진 크게 보기">
        <Image unoptimized priority src={crabPhoto} width={993} height={708} alt="정동진 바다마을횟집에서 손질해 내놓은 대게" className="aspect-[16/10] w-full rounded-2xl object-cover sm:aspect-[5/4]" />
      </a>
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
      정동진 일대에서 픽업이 가능합니다. 메뉴판에는 정동진역과 썬크루즈호텔에서 무료 픽업을 제공한다고 적혀 있어요.
      출발 전에 <a href={phoneUrl} className="font-bold text-blue-800 underline underline-offset-4">매장에 전화해</a> 인원과 만날 장소, 시간을 정하세요.
    </aside>

    <section id="menu" className="mt-9 scroll-mt-24">
      <h2 className={sectionTitle}>대게세트와 대게회세트 가격</h2>
      <p>메뉴판에는 두 세트 모두 대게와 조개탕, 꽃게라면, 매운탕이 포함된다고 적혀 있습니다. 회도 함께 드시려면 <strong className="text-ink">모둠회가 추가되는 대게회세트</strong>를 고르세요.</p>
      <p className="mt-3">두 사람이 대게 한 마리(1kg)를 주문하면 대게세트는 15만 원, 대게회세트는 20만 원입니다. 네 명이라면 대게회세트에서 1kg, 2kg, 3kg 중 하나를 선택할 수 있어요.</p>
      <div className="mt-4 overflow-hidden rounded-2xl border border-line">
        <table className="w-full text-center text-[13px] tabular-nums sm:text-base">
          <caption className="sr-only">인원과 대게 중량별 세트 총액</caption>
          <thead className="bg-[#163752] text-white">
            <tr>{["대게", "인원", "대게세트", "대게회세트"].map(h => <th key={h} scope="col" className="py-3">{h}</th>)}</tr>
          </thead>
          <tbody>{sets.map((row, i) => <tr key={row.size+row.people} className="border-t border-line">
            {i%3 === 0 && <th scope="rowgroup" rowSpan={3} className="bg-slate-50 leading-5 text-ink">{row.size}세트<br/>{row.kg}마리<br/>({row.kg}kg)</th>}
            <th scope="row" className="py-2 font-medium">{row.people}인</th>
            <td className="font-semibold text-ink">{won(row.crab)}</td>
            <td className="font-bold text-blue-800">{won(row.withFish)}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <p className="mt-2 text-[13px] leading-5">인원별 세트 총액입니다. ‘—’는 메뉴판에 가격이 없는 구성입니다.</p>
    </section>

    <section className="mt-9">
      <h2 className={sectionTitle}>물회·회덮밥과 식사 메뉴</h2>
      <p>물회와 회덮밥은 광어와 전복 중 하나를 고르거나 두 가지를 함께 주문할 수 있어요. 물회에는 소면과 공깃밥이, 회덮밥에는 공깃밥이 포함됩니다.</p>
      <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
        {examples.map(([file, name]) => <figure key={file}>
          <a href={imageBase + file + ".webp"} target="_blank" rel="noopener noreferrer" aria-label={name + " AI 연출 이미지 확대"}>
          <Image unoptimized src={imageBase + file + ".webp"} alt={name + " 예시 · AI 연출"} width={750} height={500} className="aspect-square w-full rounded-xl object-cover sm:aspect-[3/2]" />
          </a>
          <figcaption className="mt-1 text-center text-sm font-bold text-ink">{name}</figcaption>
        </figure>)}
      </div>
      <p className="mt-2 text-[13px] leading-5">위 세 장은 메뉴 이해를 돕기 위한 AI 연출 이미지로, 실제 상차림과 다를 수 있습니다.</p>
      <dl className="mt-4 divide-y divide-line border-y border-line text-sm sm:text-base">
        {meals.map(([name, price]) => <div key={name} className="flex justify-between gap-3 py-2.5">
          <dt>{name}</dt><dd className="shrink-0 font-bold tabular-nums text-ink">{won(price)}</dd>
        </div>)}
      </dl>
    </section>

    <section className="mt-9">
      <h2 className={sectionTitle}>바다마을횟집 메뉴판</h2>
      <a className="block text-sm font-semibold text-brandblue" href={imageBase + "menu.webp"} target="_blank" rel="noopener noreferrer">
        <Image unoptimized src={imageBase + "menu.webp"} alt="정동진 바다마을횟집 식사와 대게 세트 가격이 적힌 메뉴판" width={1033} height={712} className="mb-2 w-full rounded-2xl" />
        메뉴판 크게 보기 ↗
      </a>
      <p className="mt-2 text-sm leading-6">가격과 구성은 제공받은 메뉴판 기준입니다. 방문일의 가격과 마지막 주문 시간은 매장에 확인해 주세요.</p>
    </section>
    {gallery.length > 0 && <section className="mt-9">
      <h2 className={sectionTitle}>찾아가는 길</h2>
      <p className="mb-3">{r.addr}</p>
      {services.length > 0 && <p className="mb-4 text-sm">한국관광공사 안내 기준 · {services.map(row => row.label === "예약 안내" ? row.value : row.label + " " + row.value).join(" · ")}</p>}
      <PlaceGallery title={r.title} images={gallery}/>
    </section>}
    <p className="mt-5 border-t border-line pt-4 text-[13px] leading-6">2026년 12월 17일 수정 · 연락처와 영업시간은 업체 정정 내용과 명함을, 메뉴와 픽업 안내는 제공받은 메뉴판을 반영했습니다. 위치 좌표와 매장 외관 사진은 한국관광공사 관광정보를 참고했습니다.</p>
  </article>;
}
