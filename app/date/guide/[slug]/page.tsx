import Link from "next/link";
import { notFound } from "next/navigation";
import { SITE } from "@/lib/site";
import { dateStories, themes, dateHref, themeHref } from "@/lib/dateStories";
import { withSearchMetadata } from "@/lib/searchMetadata";
type Props = {params:Promise<{slug:string}>};
function lookup(slug:string){
  return dateStories.find(s=>dateHref(s)==="/date/guide/"+slug) ?? notFound();
}
export async function generateMetadata({params}:Props){
  const s=lookup((await params).slug);
  return withSearchMetadata({title:s.title, description:s.lead,alternates:{canonical:dateHref(s)},
    openGraph:{type:"article",title:s.title,description:s.lead,url:SITE.url+dateHref(s),images:[s.park.image||s.cafe.image].filter(Boolean)}});
}
export default async function DateGuide({params}:Props){
  const s=lookup((await params).slug);
  const stops=[s.cafe,s.park,s.food];
  const cover=s.park.image?s.park:s.cafe;
  const list=dateStories.filter(x=>x.theme===s.theme);
  const next=list[(list.indexOf(s)+1)%list.length];
  const schema={"@context":"https://schema.org","@type":"Article",headline:s.title,description:s.lead,
    mainEntityOfPage:SITE.url+dateHref(s),image:[cover.image].filter(Boolean),inLanguage:"ko-KR",
    author:{"@type":"Organization",name:SITE.name,url:SITE.url}};
  return <article className="mx-auto max-w-3xl break-keep px-5 py-7 text-ink">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,"\\u003c")}}/>
    <nav className="text-sm font-bold text-teal-800"><Link href="/date">데이트</Link> / <Link href={themeHref(s.theme)}>{themes[s.theme].name}</Link></nav>
    <h1 className="mt-4 text-2xl font-black leading-snug sm:text-3xl">{s.title}</h1>
    <p className="my-4 text-base leading-8 text-ink-soft">{s.lead}</p>
    <ol className="mb-5 space-y-2 rounded-2xl bg-teal-50 p-4 text-sm">
      {stops.map((t,i)=><li key={t.id}><Link className="block py-1 hover:underline" href={t.href}>
        <b>{i+1}. {t.title} ↗</b>
        {i>0 && <span className="ml-2 inline-block text-xs text-teal-800">앞 장소에서 직선 {t.distKm < 0.01 ? "10m 미만" : t.distKm < 1 ? Math.round(t.distKm*100)*10+"m" : t.distKm.toFixed(1)+"km"}</span>}<span className="mt-1 block text-ink-soft">{t.addr}</span>
      </Link></li>)}
    </ol>
    <p className="mb-4 text-sm leading-6 text-ink-soft">거리는 두 장소 사이의 직선거리입니다. 산책 구간과 실제 이동 거리는 다를 수 있어요.</p>
    {cover.image && <figure><img className="aspect-[16/9] w-full rounded-2xl object-cover" src={cover.image} alt={cover.title}/>
      <figcaption className="mt-1 text-xs text-ink-soft">{cover.title} · 사진 제공 한국관광공사</figcaption></figure>}
    {s.sections.map(part=><section key={part.heading} className="mt-7">
      <h2 className="mb-2 text-xl font-extrabold">{part.heading}</h2>
      <p className="whitespace-pre-line text-base leading-8">{part.text}</p>
    </section>)}
    <footer className="my-7 border-y border-line py-5 text-sm">
      <h2 className="font-bold">방문 전 확인</h2>
      <p className="my-2 leading-6 text-ink-soft">주소와 사진은 한국관광공사 관광정보를 참고했습니다. 영업일과 입장 조건은 방문 전에 확인하세요.</p>
      {s.sources.map(ref=><a key={ref.url} href={ref.url} className="mr-4 inline-block py-2 font-bold text-teal-800 underline underline-offset-4">{ref.label} ↗</a>)}
    </footer>
    <Link className="block rounded-xl bg-slate-50 p-4 font-bold" href={dateHref(next)}>다음 데이트 코스 · {next.title} →</Link>
  </article>
}
