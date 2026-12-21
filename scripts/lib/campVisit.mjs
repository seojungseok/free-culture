import { cleanText } from "./tourClient.mjs";

function list(value) {
  return cleanText(value).split(",").map(x => x.trim()).filter(x => /^[가-힣A-Za-z /]+$/.test(x)).join(" · ");
}

export function campVisit(item, checkedAt) {
  const count = (label, n) => /^[1-9]\d*$/.test(String(n)) ? label + " " + n + "면" : "";
  const sites = [
    count("일반", item.gnrlSiteCo), count("자동차", item.autoSiteCo),
    count("글램핑", item.glampSiteCo), count("카라반", item.caravSiteCo),
    count("개인 카라반", item.indvdlCaravSiteCo),
  ].filter(Boolean).join(" · ");
  const rows = [
    ["운영 요일", ["평일+주말","평일","주말"].includes(item.operDeCl) ? item.operDeCl.replace("+"," · ") : ""],
    ["사이트 구성", sites],
    ["대여 장비", list(item.eqpmnLendCl)],
    ["화로대", list(item.brazierCl)],
    ["글램핑 내부", list(item.glampInnerFclty)],
    ["카라반 내부", list(item.caravInnerFclty)],
    ["주변 활동", list(item.posblFcltyCl)],
  ].filter(([,value]) => value);
  const text = cleanText(item.intro);
  const story = /https?:|www\.|쿠팡|토스쇼핑|[<>]/i.test(text) || text.length > 2500 ? "" : text;
  return { name: String(item.facltNm || "").trim(), story, rows, checkedAt };
}
