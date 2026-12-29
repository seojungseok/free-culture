import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { campVisit } from "./lib/campVisit.mjs";
import { campReading, planningNotes } from "../lib/campReading.ts";

const visits = JSON.parse(readFileSync(new URL("../data/camping-visits.json", import.meta.url),"utf8"));

test("모든 일반 소개는 순서와 내용을 유지하고 빈 제목을 만들지 않는다", () => {
  for (const [id,{name,story,rows}] of Object.entries(visits)) {
    const parts = campReading(id,name,story,rows);
    assert.equal(new Set(parts.map(p=>p.title)).size, parts.length, id);
    for (const part of parts) assert.ok(part.title && part.paragraphs.every(p=>p.trim()),id);
    if (!["101486","101278"].includes(id)) {
      assert.equal(parts.flatMap(p=>p.paragraphs).join("").replace(/\s/g,""),story.replace(/\s/g,""),id);
    }
  }
});

test("가평은 풀빌라 수영장과 글램핑 시설을 구분하고 다른 업체에 편집문을 적용하지 않는다", () => {
  const {name,story,rows} = visits["101486"];
  assert.match(campReading("101486",name,story,rows)[1].paragraphs[1],/전용 수영장.*풀빌라/);
  assert.equal(campReading("101486","다른 이름","새 소개",rows)[0].paragraphs[0],"새 소개");
});

test("불완전한 치수, 미운영 체험, 무관한 외부 링크는 표시하지 않는다",()=>{
  const source = {siteMg1Width:"500",siteMg1Vrticl:"6",siteMg1Co:"3",exprnProgrmAt:"N",exprnProgrm:"체험",intro:"https://example.com"};
  const visit = campVisit(source,"");
  assert.deepEqual(visit.rows,[]);
  assert.equal(visit.story,"");
  assert.deepEqual(planningNotes([]),[]);
  const ok = campVisit({...source,siteMg1Width:"5",exprnProgrmAt:"Y",intro:"&lt;카라반&gt; 안내"},"");
  assert.equal(Object.fromEntries(ok.rows)["구획 크기"],"5 × 6m");
  assert.equal(ok.story,"「카라반」 안내");
});
