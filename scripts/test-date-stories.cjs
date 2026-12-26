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

const indoor = require("../data/date-indoor.json");
const destinations = new Map(require("../data/places.json").spots.map(p => [p.id, p]));
const restaurants = new Map(require("../data/restaurants.json").restaurants.map(p => [p.id, p]));
const rad = degrees => degrees * Math.PI / 180;
function distance(p, q) {
  const a = Math.sin(rad(p.mapy - q.mapy)/2)**2 +
    Math.cos(rad(p.mapy))*Math.cos(rad(q.mapy))*Math.sin(rad(p.mapx - q.mapx)/2)**2;
  return Math.round(12742000 * Math.asin(Math.sqrt(a)));
}
assert.ok(indoor.length >= 44);
unique(indoor.map(s => s.id));
unique(indoor.map(s => [s.id, s.second.id].sort().join("/")));
unique(indoor.map(s => s.second.tip));
for (const s of indoor) {
  const p = s.place, q = s.second;
  assert.notEqual(p.title, q.title);
  assert.notEqual(s.id, q.id);
  assert.ok(q.tip.length > 60 && q.heading && q.kind && q.parking, s.title);
  for (const [stop, id] of [[p, s.id], [q, q.id]]) {
    const source = destinations.get(id) || restaurants.get(id);
    assert.equal(source.area, s.area, stop.title);
    assert.equal(source.title, stop.title);
    assert.equal(source.addr, stop.addr);
    assert.ok(stop.mapx > 124 && stop.mapx < 132 && stop.mapy > 33 && stop.mapy < 39, stop.title);
    if (id === "3456754" && Number(source.mapy) < 33) {
      assert.deepEqual([stop.mapx,stop.mapy],["126.73076450122","37.5093266840179"]);
    } else {
      assert.deepEqual([stop.mapx,stop.mapy], [source.mapx,source.mapy], stop.title);
    }
  }
  assert.equal(q.href, (restaurants.has(q.id) ? "/food/spot/" : "/places/spot/") + q.id);
  assert.equal(q.meters, distance(p,q), s.title);
  assert.ok(q.meters > 0 && (q.meters < 2000 || (q.meters < 4000 && q.travel.includes("차량"))), s.title);
}
console.log(indoor.length, "two-stop indoor dates checked for correct places, links, region and distance.");
