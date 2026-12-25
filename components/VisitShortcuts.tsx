import { isUsefulDisplayValue } from "@/lib/displayValue";

type Props = { address?: string; tel?: string; mapUrl?: string; info: boolean; hours?: string; closed?: string; days?: boolean };

export default function VisitShortcuts({ address, tel, mapUrl, info, hours, closed, days }: Props) {
  const phone = tel?.trim().replace(/[()\s-]/g, "");
  const callable = phone && /^(?:0\d{8,10}|1\d{7}|\+82\d{8,10})$/.test(phone);
  const clean = (value?:string) => value?.replace(/<br\s*\/?>/gi," · ").replace(/&nbsp;/gi," ").replace(/\s+/g," ").trim();
  hours=clean(hours);
  closed=clean(closed);
  const visible = (v?: string) => v && v.length <= 40 && !/<[^>]*>/.test(v) && isUsefulDisplayValue(v);
  const facts = [
    {label:"주소", value:address},
    {label:days ? "운영일" : "운영시간", value:visible(hours) && hours},
    {label:"휴무일", value:visible(closed) && closed},
  ].filter(row=>row.value);
  if (!info && !callable && !mapUrl && !facts.length) return null;
  const button = "flex min-h-11 items-center justify-center whitespace-nowrap gap-1 rounded-lg text-xs min-[360px]:gap-1.5 min-[360px]:text-[13px] font-bold sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 ";
  const secondary = button+"border border-slate-200 text-slate-700 hover:bg-slate-50";
  return <div className="my-3 max-w-xl rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
    {facts.length > 0 && <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-sm leading-[22px] text-slate-800">
      {facts.map(({label,value})=><div className="contents" key={label}>
        <dt className="text-[13px] font-semibold text-slate-500">{label}</dt>
        <dd className="break-keep [overflow-wrap:anywhere]">{value}</dd>
      </div>)}
    </dl>}
    {(info || mapUrl || callable) && <nav aria-label="방문 바로가기" className={"grid auto-cols-fr grid-flow-col gap-2"+(facts.length?" mt-3":"")}>
      {info && <a className={secondary} href="#visit-info"><VisitIcon path="M12 11v5m0-9v.3M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Z"/>이용 정보</a>}
      {callable && <a className={secondary} href={"tel:" + phone}><VisitIcon path="M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4q0 2-2 2C11 21 3 13 3 5q0-2 2-2Z"/>전화</a>}
      {mapUrl && <a className={button+"bg-teal-700 text-white hover:bg-teal-800"} href={mapUrl} target="_blank" rel="noopener noreferrer"><VisitIcon path="M21 3 3 11l8 2 2 8Z"/>길찾기</a>}
    </nav>}
  </div>;
}

function VisitIcon({path}:{path:string}){
  return <svg aria-hidden="true" className="max-[359px]:hidden" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d={path}/></svg>;
}
