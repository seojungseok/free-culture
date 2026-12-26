const assert = require("node:assert/strict");
const stories = require("../data/date-stories.json");
const unique = values => assert.equal(new Set(values).size, values.length);
assert.equal(stories.length, 20);
for (const theme of ["water", "garden"]) {
  assert.equal(stories.filter(story => story.theme === theme).length, 10);
}
unique(stories.map(s => s.id));
unique(stories.map(s => s.park.id));
unique(stories.map(s => s.title));
unique(stories.flatMap(s => s.sections.map(p => p.text)));
for (const s of stories) {
  assert.equal(s.id, s.cafe.id);
  assert.ok(s.title && s.lead && s.sources.length, s.id);
  assert.equal(s.sections.length, 3);
  const body = s.sections.map(p => p.text).join(" ");
  for (const stop of [s.cafe, s.park, s.food]) {
    assert.ok(stop.addr && stop.title && Number.isFinite(stop.distKm), s.title);
    const prefix = stop === s.park ? "/places/spot/" : "/food/spot/";
    assert.equal(stop.href, prefix + stop.id);
    if (stop !== s.park) assert.ok(body.includes(stop.title), stop.title);
  }
  for (const ref of s.sources) {
    assert.ok(ref.label && /^https?:$/.test(new URL(ref.url).protocol), s.title);
  }
}
console.log("20 date guides, 20 distinct stops and 60 original sections verified.");
