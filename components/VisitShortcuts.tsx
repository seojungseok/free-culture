import { isUsefulDisplayValue } from "@/lib/displayValue";

type Props = { underAddress?: React.ReactNode; address?: string; tel?: string; mapUrl?: string; info: boolean; hours?: string; closed?: string };

export default function VisitShortcuts({ underAddress, address, tel, mapUrl, info, hours, closed }: Props) {
  const phone = tel?.trim().replace(/[()\s-]/g, "");
  const callable = phone && /^(?:0\d{8,10}|1\d{7}|\+82\d{8,10})$/.test(phone);
  const clean = (value?:string) => value?.replace(/<br\s*\/?>/gi," · ").replace(/&nbsp;/gi," ").replace(/\s+/g," ").trim();
  hours=clean(hours);
  closed=clean(closed);
  const facts = [hours, isUsefulDisplayValue(closed) && closed ? (/무휴|휴무|휴관/.test(closed) ? closed : "휴무 " + closed) : undefined].filter(v => v && v.length <= 40 && !/<[^>]*>/.test(v) && isUsefulDisplayValue(v));
  if (!address && !info && !callable && !mapUrl && !facts.length) return null;
  const button = "flex min-h-11 items-center justify-center rounded-xl border border-teal-200 bg-white px-2 text-sm font-bold text-teal-900 active:bg-teal-100";
  return <div className="my-3 break-words text-[15px] leading-6 text-slate-700">
    {address && <><p>{address}</p>{underAddress}</>}
    {facts.length > 0 && <p className="mt-1 font-medium">{facts.join(" · ")}</p>}
    {(info || mapUrl || callable) && <nav aria-label="방문 바로가기" className="mt-3 grid auto-cols-fr grid-flow-col gap-2 sm:max-w-md">
      {info && <a className={button} href="#visit-info">이용 정보</a>}
      {mapUrl && <a className={button} href={mapUrl} target="_blank" rel="noopener noreferrer">길찾기</a>}
      {callable && <a className={button} href={"tel:" + phone}>전화</a>}
    </nav>}
  </div>;
}
