import Link from "next/link";
import { notFound } from "next/navigation";
import guides from "@/data/date-indoor.json";
import { SITE } from "@/lib/site";
import { withSearchMetadata } from "@/lib/searchMetadata";
import { formatDateDistance } from "@/lib/dateDistance";
import NearbyParking from "@/components/NearbyParking";

type Props = { params: Promise<{id: string}> };
type Guide = (typeof guides)[number];
type Place = Guide["place"];

function lookup(id: string) {
  return guides.find(s => s.id === id) ?? notFound();
}

function description(g: Guide) {
  return g.place.title + " → " + g.second.title + " (" + formatDateDistance(g.second.meters) + "). " + g.lead;
}

export async function generateMetadata({params}: Props) {
  const s = lookup((await params).id);
  const path = "/date/indoor/" + s.id;
  return withSearchMetadata({
    title: s.title, description: description(s), alternates: {canonical: path},
    openGraph: {type:"article", url:SITE.url+path, title:s.title, description:description(s), images:[s.place.image].filter(Boolean)}
  });
}

function OverviewStop({place, index, kind}: {place: Place; index: 1|2; kind: string}) {
  const map = "https://map.kakao.com/link/map/" + encodeURIComponent(place.title) + "," + place.mapy + "," + place.mapx;
  return <li className="flex items-center gap-2 sm:gap-3">
    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-teal-800 text-sm font-bold text-white">{index}</span>
    <a className="min-w-0 flex-1 py-1 hover:underline" href={index===1?"#first":"#second"}>
      <span className="block text-xs font-bold text-teal-800">{kind}</span>
      <strong className="text-base leading-snug">{place.title}</strong>
    </a>
    <a className="rounded-xl border border-teal-200 bg-white px-3 py-3 text-sm font-bold text-teal-900"
      href={map} aria-label={place.title+" 지도 보기"}>지도 ↗</a>
  </li>;
}

function Photo({place, lazy}: {place: Place; lazy?: boolean}) {
  return place.image && <figure className="mt-4">
    <img src={place.image} alt={place.title} loading={lazy?"lazy":"eager"} className="aspect-[16/9] w-full rounded-2xl object-cover"/>
    <figcaption className="mt-1 text-xs text-ink-soft">{place.title} · 사진 제공 한국관광공사</figcaption>
  </figure>;
}

const button = "inline-block rounded-xl bg-teal-800 px-4 py-3 text-sm font-bold text-white";

export default async function IndoorGuide({params}: Props) {
  const s = lookup((await params).id);
  const p = s.place, q = s.second;
  const firstHref = "/places/spot/" + s.id;
  const schema = {
    "@context":"https://schema.org", "@type":"Article", headline:s.title, description:description(s),
    mainEntityOfPage:SITE.url+"/date/indoor/"+s.id, image:[p.image,q.image].filter(Boolean), inLanguage:"ko-KR",
    author:{"@type":"Organization",name:SITE.name,url:SITE.url},
    mainEntity:{"@type":"ItemList",itemListElement:[p,q].map((stop,i)=>({
      "@type":"ListItem",position:i+1,name:stop.title,url:SITE.url+(i?q.href:firstHref)
    }))}
  };
  const others = guides.filter(g=>g.area===s.area && g.id!==s.id);
  return <article className="mx-auto max-w-3xl break-keep px-5 py-7 text-ink [overflow-wrap:anywhere]">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,"\\u003c")}}/>
    <nav className="text-sm font-bold text-teal-800">
      <Link href="/date">데이트</Link> / <Link href={"/date?theme=indoor&area="+encodeURIComponent(s.area)}>{s.area} 실내 데이트</Link>
    </nav>
    <h1 className="mt-4 text-2xl font-black leading-snug sm:text-3xl">{s.title}</h1>
    <div className="my-5 rounded-2xl border border-teal-100 bg-teal-50 p-4 sm:p-5">
      <ol aria-label="데이트 순서">
        <OverviewStop place={p} index={1} kind={s.type}/>
        <li role="presentation" className="my-1 ml-3.5 border-l border-dashed border-teal-500 py-1 pl-6 text-sm text-teal-900">
          {formatDateDistance(q.meters)}{q.travel && " · "+q.travel}
        </li>
        <OverviewStop place={q} index={2} kind={q.kind}/>
      </ol>
      <p className="mt-3 border-t border-teal-100 pt-3 text-xs leading-5 text-ink-soft">
        건물 사이에는 실외 구간이 있을 수 있어요. 실제 이동 거리는 지도에서 확인하세요.
      </p>
    </div>
    <section id="first" className="scroll-mt-32">
      <h2 className="text-xl font-black">1. {p.title}</h2>
      <p className="mt-1 text-sm text-ink-soft">{p.addr}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link className={button} href={firstHref}>장소 정보</Link>
        <a className="rounded-xl border border-line px-4 py-3 text-sm font-bold text-teal-900" href="#parking">주차 안내 ↓</a>
      </div>
      <p className="mt-4 text-base leading-8">{s.lead}</p>
      <Photo place={p}/>
      {s.sections.map(part=><div key={part.heading} className="mt-6">
        <h3 className="mb-2 text-lg font-extrabold">{part.heading}</h3>
        <p className="whitespace-pre-line text-base leading-8">{part.text}</p>
      </div>)}
      <div id="parking" className="my-5 scroll-mt-32 rounded-2xl bg-slate-50 p-4">
        <h3 className="mb-1 font-extrabold">{p.title} 주차</h3>
        <p className="leading-7">{s.parking}</p>
      </div>
      <NearbyParking lon={Number(p.mapx)} lat={Number(p.mapy)} area={s.area} address={p.addr}/>
    </section>
    <section id="second" className="mt-7 scroll-mt-32 border-t border-line pt-6">
      <p className="mb-2 text-sm font-bold text-teal-800">{q.kind} · {p.title}에서 {formatDateDistance(q.meters)}</p>
      <h2 className="text-xl font-black">2. {q.title}</h2>
      <p className="mt-1 text-sm text-ink-soft">{q.addr}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link className={button} href={q.href}>장소 정보</Link>
        <a className="rounded-xl border border-line px-4 py-3 text-sm font-bold text-teal-900"
          href={"https://map.kakao.com/link/to/"+encodeURIComponent(q.title)+","+q.mapy+","+q.mapx}>길찾기 ↗</a>
      </div>
      <Photo place={q} lazy/>
      <h3 className="mb-2 mt-5 text-lg font-extrabold">{q.heading}</h3>
      <p className="leading-8">{q.tip}</p>
      <p className="mt-4 rounded-2xl bg-slate-50 p-4 leading-7"><strong className="mr-2">주차</strong>{q.parking}</p>
    </section>
    <footer className="my-6 border-y border-line py-4 text-sm leading-6">
      <h2 className="font-bold">방문 전 확인</h2>
      <p>장소와 메뉴, 운영 및 주차 정보는 한국관광공사 관광정보와 아래 자료를 참고했습니다. 휴무일과 주문 마감, 예약 가능 여부는 방문 전에 각 장소로 확인하세요.</p>
      {s.sources.map(ref=><a key={ref.url} href={ref.url} className="mr-4 inline-block py-2 font-bold text-teal-800 underline underline-offset-4">{ref.label} ↗</a>)}
    </footer>
    {others.slice(0,2).map(g=><Link key={g.id} className="block py-2 font-bold" href={"/date/indoor/"+g.id}>{g.place.title} → {g.second.title}</Link>)}
    <Link className="mt-5 block rounded-xl bg-teal-50 p-4 font-bold text-teal-800" href="/date?theme=indoor">전국 실내 데이트 더 보기 →</Link>
  </article>
}
