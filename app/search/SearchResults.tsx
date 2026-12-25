import snowGuides from '@/data/ski-guides.json';
import skiStays from '@/data/ski-stays.json';
import skiStories from '@/data/ski-stories.json';
import {getPublicWinterCourses} from '@/lib/winterCourses';
import type { Metadata } from "next";
import Link from "next/link";
import { search, relatedQueries, KIND_LABEL } from "@/lib/search";
import SearchBox from "@/components/SearchBox";
import SearchCard from "@/components/SearchCard";
import { Container } from "@/components/Band";
import {getPrepArticles} from '@/lib/weekend-prep/data';
import {findCookingGuides} from '@/lib/weekend-prep/search';

export const metadata: Metadata = {
  title: "통합 검색 — 나들이·문화행사·축제·맛집",
  description: "전국 나들이·문화행사·축제·맛집을 지역·유형·가격으로 한 번에 검색하세요.",
  robots: { index: false, follow: true },
};

const SUGGESTIONS = ["스키장", "강원도 당일치기", "인천 캠핑장", "경기 글램핑", "반려동물 캠핑장", "인천 나들이", "서울 무료 공연", "해운대 가볼만한 곳"];

function winterMatches(query:string) {
  const normalize=(s:string)=>s.toLowerCase().replace(/강원(?:특별자치)?도/g,'강원').replace(/경기도/g,'경기').replace(/전북특별자치도/g,'전북').replace(/\s+/g,'').replace(/지산포레스트리조트/g,'지산리조트');
  const tokens=query.split(/\s+/).map(normalize).filter(Boolean);
  const matches=(terms:string[])=>tokens.every(t=>normalize(terms.join(' ')).includes(t));
  if(!tokens.length)return {ski:[],trips:[],snow:[]};
  const ski=skiStays.flatMap(stay=>{
    const story=skiStories[stay.id as keyof typeof skiStories];
    const fields=[stay.region,stay.city,stay.resort,story.whyTitle,story.title,'스키장 초급 코스 스키여행 스노보드 보드장 1박2일'];
    return matches(fields)?[{title:story.title,href:'/ski-stays/'+stay.id}]:[];
  });
  const trips=getPublicWinterCourses().filter(c=>matches([c.area,c.city||'',c.title,'겨울여행',c.duration==='당일'?'당일치기':'1박2일',...c.stops.map(s=>s.name)]))
    .map(c=>({title:c.title,href:'/winter-travel/'+c.slug,gangwon:c.id.startsWith('gangwon-')}));
  const snow=snowGuides.filter(a=>matches([a.category,a.title,a.short,a.city,
    a.slug==='lift-pass-hours'?'스키장 시간권 계산기 리프트권 시간 계산 초보 강습 3시간 4시간 곤지암 렌탈':'',
    a.slug==='ski-snow-wind'?'보드타기좋은눈 스노보드설질 스노우보드 파우더 빙판 습설 정설 강수량 적설량':'',
    a.slug==='first-lesson'?'스키초보 스키장안전 초보스키 주의사항 스노보드초보':'',
    a.slug==='gangwon-weather'?'강원날씨 강원스키장날씨 예상날씨 평창날씨 홍천날씨 정선날씨 주말날씨':'',
    ...skiStays.filter(s=>a.ids.includes(s.id)).map(s=>s.region+s.city+s.resort)
  ])).map(a=>({title:a.title,href:'/ski-stays/guides/'+a.slug}));
  return {ski,trips,snow};
}

export default function SearchResults({q=""}:{q?:string}) {
  const query = q.trim();
  const {ski,trips,snow}=winterMatches(query);
  const guides = query ? findCookingGuides(getPrepArticles(), query) : [];
  const res = query ? search(query) : null;

  return (
    <Container className="pb-14">
      <h1 className="sr-only">통합 검색</h1>
      <div className="py-6">
        <div className="mx-auto max-w-xl">
          <SearchBox size="lg" defaultValue={query} placeholder="지역·유형으로 검색 (예: 인천 무료 공연)" />
        </div>
        {[
          {name:'스키장 날씨와 눈썰매장',items:snow,href:'/ski-stays/guides',all:'스키와 눈썰매장 가이드 전체 보기'},
          {name:'스키장과 주변 여행지',items:ski,href:'/ski-stays',all:'전국 12곳 비교와 경비 계산'},
          {name:'겨울여행 코스',items:trips,href:trips.length&&trips.every(t=>t.gangwon)?'/winter-travel?area=강원&duration=daytrip&collection=gangwon-20':'/winter-travel',all:'겨울여행 코스 더보기'}
        ].map(group=>group.items.length>0&&<section key={group.href} aria-label={group.name} className="mt-7">
          <h2 className="font-extrabold text-ink">{group.name} <span className="text-brandblue">{group.items.length}편</span></h2>
          <ul className="mt-2 grid gap-x-6 sm:grid-cols-2">{group.items.slice(0,6).map(hit=><li key={hit.href}><Link prefetch={false} className="block break-keep border-b border-slate-100 py-3 text-sm leading-6 text-blue-800 hover:underline" href={hit.href}>{hit.title}</Link></li>)}</ul>
          <Link className="inline-block py-3 text-sm font-bold" href={group.href}>{group.all} →</Link>
        </section>)}

        <nav aria-label="새 콘텐츠에서 찾기" className="mt-5 flex flex-wrap justify-center gap-3 text-sm font-bold text-blue-700"><Link href={'/classes'+(query?'?q='+encodeURIComponent(query):'')} className="inline-flex min-h-11 items-center rounded-lg border border-blue-200 px-4">문화·취미 강좌 찾기</Link><Link href={'/accessible-travel'+(query?'?q='+encodeURIComponent(query):'')} className="inline-flex min-h-11 items-center rounded-lg border border-blue-200 px-4">이동·영유아 편의정보 찾기</Link></nav>

        {query && /가을|단풍|억새/.test(query) && <aside className="mx-auto mt-6 max-w-xl rounded-2xl border border-amber-200 bg-amber-50 p-4"><Link href="/season" className="font-bold text-ink hover:underline">🍂 가을나들이 모아보기 →</Link><p className="mt-1 text-sm text-ink-soft">가을 나들이 장소와 여행코스를 지역별로 찾아보세요.</p></aside>}
        {guides.length > 0 && <section className="mt-8" aria-labelledby="cooking-search-title">
          <h2 id="cooking-search-title" className="font-extrabold text-ink">캠핑요리 · 재료 가이드</h2>
          <ul className="mt-2 grid gap-x-5 sm:grid-cols-2">{guides.map(guide=><li key={guide.slug}><Link className="block py-3 text-sm text-blue-700 hover:underline" href={`/weekend-prep/${guide.slug}`}>{guide.title}</Link></li>)}</ul>
          <Link className="inline-block py-2 text-sm font-bold" href="/weekend-prep">캠핑 메뉴 전체 보기 →</Link>
        </section>}
        {!query ? (
          <div className="mx-auto mt-8 max-w-xl text-center">
            <p className="text-sm text-ink-faint">찾고 싶은 지역·유형을 입력해보세요.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <Link key={s} href={`/search?q=${encodeURIComponent(s)}`} className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[13px] font-semibold text-ink-soft transition hover:border-free/40 hover:text-free">
                  {s}
                </Link>
              ))}
            </div>
          </div>
        ) : res && res.total > 0 ? (
          <>
            <p className="mt-6 text-sm text-ink-soft">
              <b className="text-ink">&ldquo;{query}&rdquo;</b> 장소·행사 검색 결과 <b className="text-ink">{res.total.toLocaleString()}</b>건
              <span className="ml-2 text-ink-faint">
                {res.groups.map((g) => `${g.label} ${g.count}`).join(" · ")}
              </span>
            </p>
            {res.groups.map((g) => (
              <section key={g.kind} className="mt-8">
                <h2 className="mb-3 text-[16px] font-extrabold text-ink">
                  {KIND_LABEL[g.kind]} <span className="text-free">{g.count.toLocaleString()}</span>
                  {g.count > g.items.length && (
                    <span className="ml-2 text-[12px] font-semibold text-ink-faint">상위 {g.items.length}개 표시</span>
                  )}
                </h2>
                <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {g.items.map((doc) => (
                    <SearchCard key={`${doc.kind}-${doc.id}`} doc={doc} />
                  ))}
                </div>
              </section>
            ))}
            {(() => {
              const related = relatedQueries(res.parsed);
              return related.length > 0 ? (
                <div className="mt-10 border-t border-line pt-5">
                  <span className="text-[13px] font-bold text-ink-faint">함께 찾는 검색어</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {related.map((r) => (
                      <Link key={r} href={`/search?q=${encodeURIComponent(r)}`} className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[13px] font-semibold text-ink-soft transition hover:border-free/40 hover:text-free">{r}</Link>
                    ))}
                  </div>
                </div>
              ) : null;
            })()}
          </>
        ) : guides.length || ski.length || trips.length ? null : (
          <div className="mx-auto mt-8 max-w-xl">
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-black/10 py-16 text-center">
              <div className="text-4xl">🔍</div>
              <p className="mt-3 font-semibold text-ink-soft">{/가을|단풍|억새/.test(query) ? "위의 가을나들이 모음을 확인해 보세요" : <>&ldquo;{query}&rdquo; 결과가 없어요</>}</p>
              <p className="mt-1 text-sm text-ink-faint">조건을 바꿔보세요. 지역·가격을 빼거나 다른 유형으로 검색해보세요.</p>
              <nav className="mt-5 flex flex-wrap justify-center gap-3 px-4 text-sm font-bold text-teal-800" aria-label="검색 대신 둘러볼 가이드">
                <Link href="/weekend">이번 주말 행사 →</Link>
                <Link href="/winter-travel">겨울 여행 코스 →</Link>
                <Link href="/playgrounds">지역별 놀이터 →</Link>
              </nav>
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <Link key={s} href={`/search?q=${encodeURIComponent(s)}`} className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[13px] font-semibold text-ink-soft transition hover:border-free/40 hover:text-free">
                  {s}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </Container>
  );
}
