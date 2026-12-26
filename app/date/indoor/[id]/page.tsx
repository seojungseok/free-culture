import Link from "next/link";
import {notFound} from "next/navigation";
import guides from "@/data/date-indoor.json";
import {SITE} from "@/lib/site";
import {withSearchMetadata} from "@/lib/searchMetadata";
import NearbyParking from "@/components/NearbyParking";

type Props={params:Promise<{id:string}>};
function lookup(id:string){
  return guides.find(s=>s.id===id) ?? notFound();
}
export async function generateMetadata({params}:Props){
  const s=lookup((await params).id),path="/date/indoor/"+s.id;
  return withSearchMetadata({title:s.title,description:s.lead,alternates:{canonical:path},
    openGraph:{type:"article",url:SITE.url+path,title:s.title,description:s.lead,images:[s.place.image].filter(Boolean)}});
}
export default async function IndoorGuide({params}:Props){
  const s=lookup((await params).id);
  const p=s.place;
  const schema={"@context":"https://schema.org","@type":"Article",headline:s.title,description:s.lead,
    mainEntityOfPage:SITE.url+"/date/indoor/"+s.id,image:[p.image].filter(Boolean),inLanguage:"ko-KR",
    author:{"@type":"Organization",name:SITE.name,url:SITE.url}};
  const others=guides.filter(g=>g.area===s.area&&g.id!==s.id);
  return <article className="mx-auto max-w-3xl break-keep px-5 py-7 text-ink">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,"\\u003c")}}/>
    <nav className="text-sm font-bold text-teal-800">
      <Link href="/date">데이트</Link> / <Link href={"/date?theme=indoor&area="+encodeURIComponent(s.area)}>{s.area} 실내 데이트</Link>
    </nav>
    <h1 className="mt-4 text-2xl font-black leading-snug sm:text-3xl">{s.title}</h1>
    <p className="my-4 text-base leading-8 text-ink-soft">{s.lead}</p>
    <div className="mb-5 rounded-2xl bg-teal-50 p-4 text-sm leading-6">
      <strong className="text-base">{p.title}</strong>
      <p>{p.addr}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link className="rounded-xl bg-teal-800 px-4 py-2.5 font-bold text-white" href={"/places/spot/"+s.id}>장소 정보</Link>
        <a className="rounded-xl bg-white px-4 py-2.5 font-bold text-teal-900" href="#parking">주차 안내 ↓</a>
        <a className="rounded-xl bg-white px-4 py-2.5 font-bold text-teal-900" href={"https://map.kakao.com/link/map/"+encodeURIComponent(p.title)+","+p.mapy+","+p.mapx}>지도 ↗</a>
      </div>
    </div>
    {p.image && <figure><img src={p.image} alt={p.title} className="aspect-[16/9] w-full rounded-2xl object-cover"/>
      <figcaption className="mt-1 text-xs text-ink-soft">{p.title} · 사진 제공 한국관광공사</figcaption></figure>}
    {s.sections.map(part=><section key={part.heading} className="mt-7">
      <h2 className="mb-2 text-xl font-extrabold">{part.heading}</h2>
      <p className="whitespace-pre-line text-base leading-8">{part.text}</p>
    </section>)}
    <section id="parking" className="my-6 scroll-mt-32 rounded-2xl bg-slate-50 p-5">
      <h2 className="mb-2 text-lg font-extrabold">주차 안내</h2>
      <p className="leading-7">{s.parking}</p>
    </section>
    <NearbyParking lon={Number(p.mapx)} lat={Number(p.mapy)} area={s.area} address={p.addr}/>
    <footer className="my-6 border-y border-line py-4 text-sm leading-6">
      <h2 className="font-bold">방문 전 확인</h2>
      <p>전시 교체일과 체험 예약, 주차 요금은 운영기관 공지를 확인하세요. 장소 정보는 한국관광공사 관광정보를 참고했습니다.</p>
      {s.sources.map(ref=><a key={ref.url} href={ref.url} className="mr-4 inline-block py-2 font-bold text-teal-800 underline underline-offset-4">{ref.label} ↗</a>)}
    </footer>
    {others.slice(0,2).map(g=><Link key={g.id} className="block py-2 font-bold" href={"/date/indoor/"+g.id}>{g.title} →</Link>)}
    <Link className="mt-5 block rounded-xl bg-teal-50 p-4 font-bold text-teal-800" href="/date?theme=indoor">전국 실내 데이트 더 보기 →</Link>
  </article>
}
