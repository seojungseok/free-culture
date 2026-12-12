// 2-2. detailInfo2 수집 — 볼거리(부대시설·세부 항목·전시실별 안내 등)
//  → data/place-info.json 에 [{name,text}] 배열로 점진 캐시.
//  전 유형(12·14·28) 대상. 일 1,000회 한도 → INFO_DAILY(기본 800)만큼만.
//
// 실행:
//   node scripts/collectInfo.mjs           # 우선순위 상위 800곳(미수집)
//   node scripts/collectInfo.mjs 2763856   # 특정 id만(쉼표 구분)

import {
  readCache, writeCache, createBudget, QuotaError,
  detailInfoRaw, normalizeInfo, sleep, hasKey,
} from "./lib/tourClient.mjs";
import { pickQueue } from "./lib/articleGen.mjs";
import { refreshQueue } from "./lib/refreshQueue.mjs";

if (!hasKey()) { console.error("❌ TOUR_API_KEY / DATA_GO_KR_KEY 없음"); process.exit(1); }

const DAILY = Number(process.env.INFO_DAILY || 800);
const OUT = "place-info.json";

// 글 발행 큐(pickQueue)와 **같은 순서**로 채운다.
//  예전엔 places.json 원본 순서로 모으다 보니, 캐시를 수천 곳 쌓아놔도
//  정작 오늘 글 쓸 상위 300곳에는 6%만 걸렸다(= 그 빈자리를 유료 웹검색이 메우고 있었다).
function orderTargets(spots, done, checks = {}) {
  const remaining = refreshQueue(spots, done, checks);
  const ordered = pickQueue(remaining, new Set(), remaining.length);
  const kid = [], rest = [];
  for (const s of ordered) (s.isKid ? kid : rest).push(s);
  return refreshQueue([...kid, ...rest], done, checks);
}

async function main() {
  const places = readCache("places.json", { spots: [] }).spots;
  const store = readCache(OUT, { generatedAt: null, info: {} });
  store.info ||= {};

  const arg = (process.argv[2] || "").trim();
  let batch;
  if (arg) {
    const ids = arg.split(",").map((s) => s.trim()).filter(Boolean);
    const byId = new Map(places.map((p) => [p.id, p]));
    batch = ids.map((id) => byId.get(id)).filter(Boolean);
  } else {
    batch = orderTargets(places, store.info, { ...store.checkedAt, ...store.successfulChecks }).slice(0, DAILY);
  }

  const targetsTotal = orderTargets(places, store.info, { ...store.checkedAt, ...store.successfulChecks }).length;
  console.log(`\n🖼️  볼거리(detailInfo2) 수집 — 미수집·재확인 ${targetsTotal} · 이번 실행 ${batch.length} (상한 ${DAILY})`);

  const budget = createBudget(DAILY);
  let ok = 0, empty = 0, fail = 0, retrieved = 0;
  for (const p of batch) {
    try {
      const items = await detailInfoRaw(p.id, p.type, budget);
      retrieved++;
      store.successfulChecks ||= {};
      store.successfulChecks[p.id] = new Date().toISOString();
      const norm = normalizeInfo(items);
      if (!norm.length && store.info[p.id]?.length) { empty++; await sleep(220); continue; }
      store.checkedAt ||= {};
      store.checkedAt[p.id] = new Date().toISOString();
      store.info[p.id] = norm; // 빈 배열도 저장(재조회 방지)
      if (norm.length) ok++; else empty++;
    } catch (e) {
      if (e instanceof QuotaError) { console.log(`\n⛔ ${e.message} — 진행분 저장 후 중단`); break; }
      fail++;
      if (fail <= 5) console.log(`  · ${p.title} 실패: ${e.message}`);
    }
    await sleep(220);
  }

  if (batch.length && !retrieved) { console.error("시설정보 조회 실패 — 기존 자료 유지"); process.exitCode = 1; return; }
  if (!batch.length) return;
  store.generatedAt = new Date().toISOString();
  store.incompleteRefresh = fail>0 || retrieved<batch.length;
  store.refresh = {checkedAt:store.generatedAt,complete:!store.incompleteRefresh,calls:budget.used,failures:fail,checkedRecords:retrieved};
  const mb = writeCache(OUT, store);
  const total = Object.keys(store.info).length;
  const withData = Object.values(store.info).filter((v) => Array.isArray(v) && v.length > 0).length;
  console.log(`\n💾 저장: data/${OUT} (${mb}MB)`);
  console.log(`   이번: 항목있음 ${ok} · 빈응답 ${empty} · 실패 ${fail} · API콜 ${budget.used}`);
  console.log(`   누적: ${total}곳 (항목 있음 ${withData} = ${((withData / total) * 100 || 0).toFixed(1)}%) · 남은 대상 ${Math.max(0, targetsTotal - budget.used)}\n`);
}

main().catch((e) => { console.error("❌ 실패:", e.message); process.exit(1); });
