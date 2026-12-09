import type { Metadata } from "next";
import Link from "next/link";
import { search, relatedQueries, KIND_LABEL } from "@/lib/search";
import SearchBox from "@/components/SearchBox";
import SearchCard from "@/components/SearchCard";
import { Container } from "@/components/Band";
import {getPrepArticles} from '@/lib/weekend-prep/data';
import {findCookingGuides} from '@/lib/weekend-prep/search';
import TossTopDeals from "@/components/TossTopDeals";

export const metadata: Metadata = {
  title: "통합 검색 — 나들이·문화행사·축제·맛집",
  description: "전국 나들이·문화행사·축제·맛집을 지역·유형·가격으로 한 번에 검색하세요.",
  robots: { index: false, follow: true },
};

const SUGGESTIONS = ["인천 캠핑장", "경기 글램핑", "반려동물 캠핑장", "인천 나들이", "서울 무료 공연", "해운대 가볼만한 곳"];

export default function SearchResults({q=""}:{q?:string}) {
  const query = q.trim();
  const guides = query ? findCookingGuides(getPrepArticles(), query) : [];
  const res = query ? search(query) : null;

  return (
    <Container className="pb-14">
      <h1 className="sr-only">통합 검색</h1>
      <div className="py-6">
        <div className="mx-auto max-w-xl">
          <SearchBox size="lg" defaultValue={query} placeholder="지역·유형으로 검색 (예: 인천 무료 공연)" />
        </div>
        {query&&/스키|보드장|곤지암|지산리조트|엘리시안|비발디|오크밸리|웰리힐리|휘닉스|평창|용평|하이원|알펜시아|무주|에덴밸리/.test(query.replace(/\s/g,''))&&<Link href="/ski-stays" className="mx-auto mt-4 block max-w-xl rounded-xl bg-sky-50 p-4 font-bold text-sky-900">전국 스키장 숙소 12곳 비교 · 1인당 경비 계산 →</Link>}
        <TossTopDeals contained />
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
        ) : guides.length ? null : (
          <div className="mx-auto mt-8 max-w-xl">
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-black/10 py-16 text-center">
              <div className="text-4xl">🔍</div>
              <p className="mt-3 font-semibold text-ink-soft">{/가을|단풍|억새/.test(query) ? "위의 가을나들이 모음을 확인해 보세요" : <>&ldquo;{query}&rdquo; 결과가 없어요</>}</p>
              <p className="mt-1 text-sm text-ink-faint">조건을 바꿔보세요. 지역·가격을 빼거나 다른 유형으로 검색해보세요.</p>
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
