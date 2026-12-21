// 캐시된 방문 팁(detailIntro2)·볼거리(detailInfo2) 접근 — 상세 페이지 서빙용.
// 수집: scripts/collectIntro.mjs → data/place-intro.json / collectInfo.mjs → data/place-info.json
// 미리 저장 → 서빙(런타임 API 호출 없음, 방문 증가와 무관).
import { badaHours, badaId, badaIntro } from "@/lib/badamaeul";
import introData from "@/data/place-intro.json";
import infoData from "@/data/place-info.json";
import restaurantIntroData from "@/data/restaurant-intro.json";
import type { Admission } from "@/lib/fees";
import { displayAddress } from "@/lib/address";
import { isUsefulDisplayValue } from "@/lib/displayValue";
import { classifyAdmission } from "@/lib/admission";

export interface PlaceIntro {
  type?: string;
  admission?: Admission;
  fee?: string;
  usetime?: string;
  restdate?: string;
  parking?: string;
  parkingfee?: string;
  infocenter?: string;
  babycarriage?: string;
  pet?: string;
  creditcard?: string;
  discountinfo?: string;
  scale?: string;
  openperiod?: string;
  reservation?: string;
  expguide?: string;
  firstmenu?: string;
  treatmenu?: string;
  packing?: string;
  kidsfacility?: string;
  seat?: string;
  smoking?: string;
  [k: string]: string | undefined;
}
export interface InfoItem { name: string; text: string }

const intro = (introData as unknown as { intro: Record<string, PlaceIntro> }).intro || {};
const info = (infoData as unknown as { info: Record<string, InfoItem[]> }).info || {};

const collected = (restaurantIntroData as unknown as { intro: Record<string, PlaceIntro> }).intro || {};
const restaurantIntro: Record<string, PlaceIntro> = {
  ...collected,
  [badaId]: { ...collected[badaId], ...badaIntro },
};

export function getIntro(id: string): PlaceIntro | undefined {
  const value = intro[id];
  return value?.fee?.trim() ? { ...value, admission: classifyAdmission(value.fee) } : value;
}

/** Successful per-place retrieval time, never the latest file-wide write time. */
export function visitInfoDates(id: string, restaurant = false) {
  const main = restaurant ? restaurantIntro[id] : intro[id];
  const infoAt = (infoData as unknown as { checkedAt?: Record<string, string> }).checkedAt?.[id];
  return [
    { label: restaurant ? "영업정보 수집일" : "방문정보 수집일", at: main?.checkedAt },
    ...(!restaurant ? [{ label: "시설정보 수집일", at: infoAt }] : []),
  ];
}
/** 음식점(39) 방문정보 — restaurant-intro.json (수집분만) */
export function getRestaurantIntro(id: string): PlaceIntro | undefined {
  const value = restaurantIntro[id];
  return value?.fee?.trim() ? { ...value, admission: classifyAdmission(value.fee) } : value;
}
export function getInfo(id: string): InfoItem[] {
  return info[id] || [];
}

export const isUsefulVisitText = isUsefulDisplayValue;

// 방문 정보 표시 순서 + 라벨 (값 있는 것만 화면에 노출)
export const INTRO_FIELDS: { key: keyof PlaceIntro; label: string }[] = [
  { key: "usetime", label: "이용시간" },
  { key: "restdate", label: "휴무일" },
  { key: "fee", label: "이용요금" },
  { key: "discountinfo", label: "할인정보" },
  { key: "parking", label: "주차" },
  { key: "parkingfee", label: "주차요금" },
  { key: "firstmenu", label: "대표메뉴" },
  { key: "treatmenu", label: "취급메뉴" },
  { key: "packing", label: "포장" },
  { key: "kidsfacility", label: "어린이 시설" },
  { key: "reservation", label: "예약" },
  { key: "expguide", label: "체험 안내" },
  { key: "scale", label: "시설 규모" },
  { key: "openperiod", label: "운영기간" },
  { key: "babycarriage", label: "유모차 대여" },
  { key: "pet", label: "반려동물" },
  { key: "creditcard", label: "신용카드" },
  { key: "seat", label: "좌석" },
  { key: "smoking", label: "흡연" },
  { key: "infocenter", label: "문의처" },
];

// 음식점(39) 방문정보 표시 순서 + 라벨 (전화는 상세 페이지에서 tel: 링크로 별도 처리)
export const FOOD_INTRO_FIELDS: { key: keyof PlaceIntro; label: string }[] = [
  { key: "usetime", label: "영업시간" },
  { key: "restdate", label: "휴무일" },
  { key: "reservation", label: "예약 안내" },
  { key: "discountinfo", label: "할인 안내" },
  { key: "fee", label: "가격정보" },
  { key: "parking", label: "주차" },
  { key: "firstmenu", label: "대표메뉴" },
  { key: "treatmenu", label: "취급메뉴" },
  { key: "packing", label: "포장" },
  { key: "kidsfacility", label: "어린이 시설" },
  { key: "creditcard", label: "카드 결제" },
  { key: "seat", label: "좌석" },
];

function rowsFrom(it: PlaceIntro | undefined, fields: typeof INTRO_FIELDS): { label: string; value: string }[] {
  if (!it) return [];
  const rows: { label: string; value: string }[] = [];
  for (const f of fields) {
    const v = f.key === "kidsfacility" && it.kidsfacility === "1" ? "있음" : it[f.key];
    if (v && isUsefulVisitText(String(v))) rows.push({ label: f.label, value: displayAddress(String(v)) });
  }
  return rows;
}

/** 화면에 뿌릴 {label,value} 목록 (값 있는 것만) */
export function introRows(id: string): { label: string; value: string }[] {
  return rowsFrom(intro[id], INTRO_FIELDS);
}

/** 음식점 영업정보 rows (값 있는 것만). 전화(infocenter)는 제외 — 상세에서 tel: 링크로 표시 */
export function restaurantIntroRows(id: string): { label: string; value: string }[] {
  return rowsFrom(restaurantIntro[id], FOOD_INTRO_FIELDS);
}

/** 음식점 문의 전화 (infocenter) — 없으면 undefined */
export function getRestaurantPhone(id: string): string | undefined {
  const v = restaurantIntro[id]?.infocenter;
  return isUsefulVisitText(v) ? String(v).trim() : undefined;
}

/** 대표/취급 메뉴 문자열 (JSON-LD·본문용) — 없으면 undefined */
export function getRestaurantMenu(id: string): string | undefined {
  const it = restaurantIntro[id];
  if (!it) return undefined;
  const v = [it.firstmenu, it.treatmenu].filter(isUsefulVisitText).join(" / ");
  return v || undefined;
}

/**
 * 음식점 영업정보를 한 줄 자연어로 요약(메타 설명·본문 리드용). 값 있는 항목만.
 * 예: "영업 11:30~22:30 · 매주 토요일 휴무 · 대표메뉴 유니짜장면 · 주차 불가"
 * clip: 긴 취급메뉴 등은 잘라 메타 설명 길이 방어.
 */
export function restaurantSummary(id: string): string {
  const it = restaurantIntro[id];
  if (!it) return "";
  const clip = (s: unknown, n = 40) => {
    const v = String(s || "").trim();
    return v.length > n ? v.slice(0, n).trim() + "…" : v;
  };
  const parts: string[] = [];
  if (isUsefulVisitText(it.usetime)) parts.push(`영업 ${clip(it.usetime, 30)}`);
  if (isUsefulVisitText(it.restdate)) parts.push(`휴무 안내: ${clip(it.restdate, 30)}`);
  if (isUsefulVisitText(it.firstmenu)) parts.push(`대표메뉴 ${clip(it.firstmenu, 24)}`);
  else if (isUsefulVisitText(it.treatmenu)) parts.push(`메뉴 ${clip(it.treatmenu, 30)}`);
  if (isUsefulVisitText(it.parking)) parts.push(`주차 ${clip(it.parking, 10)}`);
  return parts.join(" · ");
}

const DAY_KO: Record<string, string> = {
  월: "Monday", 화: "Tuesday", 수: "Wednesday", 목: "Thursday",
  금: "Friday", 토: "Saturday", 일: "Sunday",
};
const ALL_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/**
 * schema.org openingHoursSpecification 배열 — usetime에서 HH:MM~HH:MM 추출,
 * restdate에서 정기 휴무 요일 제외. 시간 패턴이 확실할 때만 반환(불명확하면 undefined).
 */
export function restaurantOpeningSpec(id: string):
  | { "@type": "OpeningHoursSpecification"; dayOfWeek: string[]; opens: string; closes: string }[]
  | undefined {
  const it = restaurantIntro[id];
  if (id === badaId) return badaHours.map(({ days, opens, closes }) => ({
    "@type": "OpeningHoursSpecification", dayOfWeek: days, opens, closes,
  }));
  if (!it?.usetime) return undefined;
  const m = it.usetime.trim().match(/^(?:매일\s*)?([01]?\d|2[0-3]):([0-5]\d)\s*[~\-–]\s*([01]?\d|2[0-3]):([0-5]\d)$/);
  if (!m) return undefined;
  const pad = (h: string, mm: string) => `${String(Number(h)).padStart(2, "0")}:${mm}`;
  const opens = pad(m[1], m[2]);
  const closes = pad(m[3], m[4]);

  // 휴무 요일 파싱 — "매주 토요일", "토,일요일" 등. 24시간/연중무휴면 전체 유지.
  // 주의: "토요일"의 "요일"에 든 "일"을 일요일로 오인하면 안 됨 → 요일 글자 바로 앞/구분자 앞만 인정.
  const rest = String(it.restdate || "").trim();
  const closed = new Set<string>();
  if (!/^(?:연중\s*무휴|무휴|휴무일?\s*없음|없음)$/.test(rest)) {
    const weekly = rest.match(/^(?:매주\s*)?([월화수목금토일](?:요일)?(?:\s*[,·/]\s*[월화수목금토일](?:요일)?)*)(?:\s*(?:정기\s*)?휴무)?$/);
    if (!weekly) return undefined;
    for (const day of weekly[1].split(/\s*[,·/]\s*/)) closed.add(DAY_KO[day[0]]);
  }
  const dayOfWeek = ALL_DAYS.filter((d) => !closed.has(d));
  if (!dayOfWeek.length) return undefined;
  return [{ "@type": "OpeningHoursSpecification", dayOfWeek, opens, closes }];
}

// ── 리포트용 통계 ───────────────────────────────────────────────
export function introStats() {
  const ids = Object.keys(intro);
  const withData = ids.filter(
    (id) => Object.entries(intro[id]).some(([key, value]) => key !== "type" && key !== "checkedAt" && isUsefulVisitText(value))
  ).length;
  return { collected: ids.length, withData };
}
export function infoStats() {
  const ids = Object.keys(info);
  const withData = ids.filter((id) => (info[id] || []).length > 0).length;
  return { collected: ids.length, withData };
}
