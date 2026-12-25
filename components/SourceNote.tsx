export default function SourceNote({ name, href, dates = [], officialUrl }: { name: string; href: string; dates?: { label: string; at?: string }[]; officialUrl?: string }) {
  const validDates = dates.filter(({ at }) => at && Number.isFinite(Date.parse(at)));
  const entries = validDates.map(({label,at}) => <li key={label} className="flex flex-wrap items-baseline justify-between gap-x-1.5">
    <span>{label}</span>
    <time className="font-medium tabular-nums text-slate-700" dateTime={at}>{new Date(at!).toLocaleDateString("sv-SE", {timeZone:"Asia/Seoul"})}</time>
  </li>);
  return <aside className="mt-5 border-t border-slate-200 py-2 text-xs leading-5 text-slate-600" aria-label="정보 출처와 수집일">
    <div className="flex flex-wrap items-center justify-between gap-x-3">
      <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center underline underline-offset-2">출처 · {name}</a>
      <span className="hidden sm:inline">운영시간·요금은 방문 전 확인하세요.</span>
      {officialUrl && <a href={officialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center font-bold text-teal-800">공식 홈페이지 ↗</a>}
    </div>
    {!!entries.length && <ul className="hidden flex-wrap gap-x-5 sm:flex">{entries}</ul>}
    <div className="mt-1 grid grid-cols-[1fr_auto] items-baseline gap-x-2 sm:hidden">
      <p>운영시간·요금은 방문 전 확인하세요.</p>
      {!!entries.length && <details className="contents sm:hidden">
        <summary className="col-start-2 min-h-9 cursor-pointer py-2 font-semibold text-slate-700">수집일</summary>
        <ul className="col-span-2 space-y-1 rounded-lg bg-slate-50 p-2">{entries}</ul>
      </details>}
    </div>
  </aside>;
}
