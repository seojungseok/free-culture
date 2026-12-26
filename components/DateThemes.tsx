import Link from "next/link";
import { dateStories, themes, themeHref, type Theme } from "@/lib/dateStories";

export default function DateThemes() {
  return <nav aria-label="테마별 데이트" className="mb-5 grid grid-cols-2 gap-3">
    {(Object.keys(themes) as Theme[]).map(key => {
      const list = dateStories.filter(s=>s.theme===key);
      const cover = list.find(s=>s.park.image)?.park;
      return <Link key={key} href={themeHref(key)} className="group flex items-center justify-between overflow-hidden rounded-2xl border border-line bg-white transition hover:border-teal-600">
        <div className="px-3 py-3 sm:px-5">
          <strong className="block text-base font-extrabold text-ink sm:text-lg">{themes[key].name}</strong>
          <span className="hidden text-sm text-ink-soft md:block">{themes[key].description}</span>
          <span className="mt-1 block text-sm font-bold text-teal-800">{list.length}편 보기 →</span>
        </div>
        {cover && <img src={cover.image} alt="" width="152" height="112" className="hidden h-28 w-1/3 object-cover sm:block" />}
      </Link>
    })}
  </nav>
}
