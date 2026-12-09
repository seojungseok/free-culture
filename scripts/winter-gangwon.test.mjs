import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isPublicWinterCourse } from '../lib/winter-course-validation.mjs';

const read = name => JSON.parse(readFileSync(new URL('../data/'+name+'.json', import.meta.url),'utf8'));
const {courses} = read('winter-gangwon-daytrips');
const now = new Date('2026-12-10T00:00:00+09:00');

test('all 20 Gangwon day trips are distinct from published winter courses and cite both stops', () => {
  const existing = ['winter-courses', 'winter-overnight-courses', 'winter-metropolitan-daytrips', 'winter-metropolitan-overnights']
    .flatMap(name => read(name).courses).filter(c => isPublicWinterCourse(c, now));
  const slugs = new Set(existing.map(c => c.slug));
  assert.equal(courses.length,20);
  assert.equal(new Set(courses.map(c => c.title)).size,20);
  assert.equal(new Set(courses.flatMap(c => c.stops.map(s => s.placeId))).size,40);
  for (const c of courses) {
    assert.equal(isPublicWinterCourse(c, now),true,c.slug);
    assert.equal(slugs.has(c.slug),false,c.slug);
    slugs.add(c.slug);
    assert.match(c.id,/^gangwon-/);
    assert.equal(c.area,'강원');
    assert.equal(c.duration,'당일');
    assert.ok(c.stayArea && c.city && c.intro.length >= 100);
    const paragraphs = c.sections.flatMap(s => s.paragraphs);
    assert.ok([c.intro,...c.stops.map(s => s.description),...paragraphs].join('').length >= 500);
    for(const s of c.stops) {
      assert.ok(s.addr.includes(c.city) && s.description.length >= 100,s.name);
      assert.match(new URL(s.officialUrl).hostname,/\.(visitkorea\.or\.kr|go\.kr)$/);
      assert.ok(c.sources.some(source => source.url === s.officialUrl));
    }
  }
});

test('40 registered place pages use unchanged, attributed TourAPI originals', () => {
  const places = new Map(read('places').spots.map(p => [p.id,p]));
  const ids = new Set(read('place-route-ids').ids);
  const unique = new Set();
  for(const {placeId,sourceTitle,photo} of courses.flatMap(c => c.stops)) {
    const place = places.get(placeId);
    assert.ok(ids.has(placeId),placeId);
    assert.equal(place.title,sourceTitle);
    assert.equal(place.image,photo.sourceUrl);
    assert.equal(photo.usage,'original-only');
    assert.match(photo.credit,/한국관광공사/);
    const file = readFileSync(new URL('../public'+photo.src, import.meta.url));
    const hash = createHash('sha256').update(file).digest('hex');
    assert.equal(hash,photo.originalSha256);
    unique.add(hash);
  }
  assert.equal(unique.size,40);
});

test('drafts and articles missing provenance cannot join the collection', () => {
  for (const mutate of [
    c => { c.status='draft'; },
    c => { c.publishedAt='2030-01-01T00:00:00Z'; },
    c => { delete c.stops[0].photo.originalSha256; },
    c => { c.stops[0].photo.usage='cropped'; },
    c => { c.stops[0].photo.sourceUrl='https://example.org/1.jpg'; },
    c => { c.stops[0].photo.reviewed=false; },
    c => { c.stops[0].photo=c.stops[1].photo; },
    c => { c.sources.pop(); },
  ]) {
    const copy=structuredClone(courses[0]);
    mutate(copy);
    assert.equal(isPublicWinterCourse(copy, now),false,mutate.toString());
  }
});
