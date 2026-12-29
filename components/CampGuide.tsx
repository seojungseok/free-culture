import { campReading, planningNotes } from "@/lib/campReading";

const heading = "mb-3 text-xl font-extrabold leading-snug tracking-tight text-ink sm:text-[22px]";
const groups = [
  ["자리와 숙박 시설", ["사이트 구성", "구획 크기", "글램핑 내부", "카라반 내부"]],
  ["편의시설과 장비", ["위생 시설", "부대시설", "화로대", "대여 장비"]],
  ["체험과 주변 활동", ["체험 프로그램", "주변 활동"]],
] as const;

export default function CampGuide({ id, name, story, rows, active }: {
  id: string; name: string; story: string; rows: string[][]; active: boolean;
}) {
  const parts = campReading(id, name, story, rows);
  const tips = active && id !== "101486" && id !== "101278" ? planningNotes(rows) : [];
  const facts = Object.fromEntries(rows);
  const edited = story && parts[0]?.title !== "캠핑장 소개";
  return <>
    {parts.length > 0 && <article className="mt-8">
      <div className="space-y-7">
        {parts.map(({title, paragraphs}, index) =>
          <section key={index}>
            <h2 className={heading}>{title}</h2>
            <div className="space-y-3 break-keep text-base leading-[1.85] text-slate-700 sm:text-[17px]">
              {paragraphs.map((p,i) => <p key={i}>{p}</p>)}
            </div>
          </section>)}
      </div>
      {edited && <details className="mt-3 text-sm leading-7 text-ink-soft">
        <summary className="cursor-pointer py-2 font-semibold text-freedark">고캠핑 소개 원문</summary>
        {story.split(/(?<=다\.)\s+/).map((p,i) => <p className="mb-2" key={i}>{p}</p>)}
      </details>}
      <p className="mt-3 text-[13px] text-ink-faint">소개 자료 제공 · 한국관광공사 고캠핑</p>
    </article>}
    {groups.map(([title, labels]) => {
      const available = labels.filter(label => facts[label]);
      if (!available.length) return null;
      return <section key={title} className="mt-8">
        <h2 className={heading}>{title}</h2>
        <dl className="divide-y divide-line rounded-2xl border border-line bg-white">
          {available.map(label => <div key={label} className="flex gap-3 px-4 py-3">
            <dt className="shrink-0 text-sm font-bold">{label}</dt>
            <dd className="min-w-0 break-keep text-ink">{facts[label]}</dd>
          </div>)}
        </dl>
      </section>;
    })}
    {tips.length > 0 && <section className="mt-6 rounded-2xl bg-emerald-50 px-5 py-4">
      <h2 className="text-lg font-bold text-freedark">예약 전에 살펴볼 점</h2>
      {tips.map(tip => <p className="mt-2 break-keep text-base leading-7 text-ink" key={tip}>{tip}</p>)}
    </section>}
  </>;
}
