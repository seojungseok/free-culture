import Link from "next/link";
import { notFound } from "next/navigation";
import { dateStories, themes, dateHref, themeHref, type Theme } from "@/lib/dateStories";
import { withSearchMetadata } from "@/lib/searchMetadata";
type Props = {params:Promise<{theme:string}>};
function getTheme(key:string):Theme {
  if(key!=="water" && key!=="garden") notFound();
  return key;
}
export async function generateMetadata({params}:Props){
  const key=getTheme((await params).theme);
  return withSearchMetadata({title:themes[key].name+" 데이트 코스 10선",description:themes[key].description,alternates:{canonical:themeHref(key)}});
}
export default async function ThemeList({params}:Props){
  const key=getTheme((await params).theme);
  const other=key==="water"?"garden":"water";
  return <div className="mx-auto max-w-6xl px-5 py-6">
    <Link className="text-sm font-bold text-teal-800" href="/date">← 전체 데이트 코스</Link>
    <h1 className="mt-4 text-2xl font-black">{themes[key].name} 데이트 10선</h1>
    <p className="mt-2 text-sm text-ink-soft">{themes[key].description}</p>
    <div className="my-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {dateStories.filter(s=>s.theme===key).map(s=>
        <Link key={s.id} href={dateHref(s)} className="overflow-hidden rounded-2xl border border-line bg-white hover:border-teal-600">
          {(s.park.image || s.cafe.image) && <img className="aspect-[2/1] w-full object-cover" src={s.park.image || s.cafe.image} loading="lazy" alt={s.park.image?s.park.title:s.cafe.title}/>}
          <div className="p-4">
            <span className="text-sm font-bold text-teal-800">{s.area} · {s.city}</span>
            <h2 className="mt-1 break-keep text-lg font-extrabold">{s.title}</h2>
            <p className="mt-2 line-clamp-3 text-sm leading-6 text-ink-soft">{s.lead}</p>
          </div>
        </Link>)}
    </div>
    <Link className="font-bold text-teal-800" href={themeHref(other)}>{themes[other].name} 데이트 보기 →</Link>
  </div>
}
