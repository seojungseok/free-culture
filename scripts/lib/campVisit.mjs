import { cleanText } from "./tourClient.mjs";

function list(value) {
  return cleanText(value).split(",").map(x => x.trim()).filter(x => /^[가-힣A-Za-z0-9 /().+-]+$/.test(x)).join(" · ");
}

// API includes both metres and apparent centimetre entries. Never guess conversions.
function dimensions(item) {
  const sizes = [1,2,3].flatMap(i => {
    const w = Number(item["siteMg"+i+"Width"]), h = Number(item["siteMg"+i+"Vrticl"]);
    const n = Number(item["siteMg"+i+"Co"]);
    return w >= 2 && w <= 30 && h >= 2 && h <= 30 && Number.isInteger(n) && n > 0
      ? [w+" × "+h+"m"] : [];
  });
  return [...new Set(sizes)].join(" · ");
}

function safeText(value) {
  const text = cleanText(value).replace(/<([가-힣 ]{1,24})>/g, "「$1」");
  return /https?:|www\.|쿠팡|토스쇼핑|[<>]/i.test(text) || text.length > 2500 ? "" : text;
}

export function campVisit(item, checkedAt) {
  const count = (label, n, unit = "면") => /^[1-9]\d*$/.test(String(n)) ? label + " " + n + unit : "";
  const sites = [
    count("일반", item.gnrlSiteCo), count("자동차", item.autoSiteCo),
    count("글램핑", item.glampSiteCo), count("카라반", item.caravSiteCo),
    count("개인 카라반", item.indvdlCaravSiteCo),
  ].filter(Boolean).join(" · ");
  const equipment = [count("화장실",item.toiletCo,"개"), count("샤워실",item.swrmCo,"개"), count("개수대",item.wtrplCo,"개")].filter(Boolean).join(" · ");
  const extras = list(item.sbrsCl).split(" · ").filter(x => ["놀이터","장작판매","물놀이장","산책로","운동장","운동시설","덤프스테이션","트렘폴린"].includes(x)).map(x => x==="트렘폴린" ? "트램펄린" : x).join(" · ");
  const program = item.exprnProgrmAt === "Y" ? safeText(item.exprnProgrm) : "";
  const rows = [
    ["운영 요일", ["평일+주말","평일","주말"].includes(item.operDeCl) ? item.operDeCl.replace("+"," · ") : ""],
    ["사이트 구성", sites],
    ["구획 크기", dimensions(item)],
    ["위생 시설", equipment],
    ["부대시설", extras],
    ["대여 장비", list(item.eqpmnLendCl)],
    ["화로대", list(item.brazierCl)],
    ["글램핑 내부", list(item.glampInnerFclty)],
    ["카라반 내부", list(item.caravInnerFclty)],
    ["주변 활동", list(item.posblFcltyCl)],
    ["체험 프로그램", program.length <= 120 && /[가-힣]/.test(program) && !/\d{3}[- .]?\d{3}|없음|미운영/.test(program) ? program : ""],
  ].filter(([,value]) => value);
  return { name: String(item.facltNm || "").trim(), story: safeText(item.intro), rows, checkedAt };
}
