import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {isPublicWinterCourse} from '../lib/winter-course-validation.mjs';
import {normalizeAffiliateEvent} from '../lib/affiliate-events.mjs';
const read=name=>JSON.parse(readFileSync('data/'+name+'.json','utf8'));
const stays=read('winter-stay-affiliates').stays;
const notes=read('winter-stay-decisions');
const courses=['winter-overnight-courses','winter-metropolitan-overnights'].flatMap(k=>read(k).courses).filter(c=>isPublicWinterCourse(c));
const guides=read('stay-guides');
test('Stay decisions match the published itinerary and a unique registered lodging link',()=>{
 assert.equal(courses.length,30);
 assert.deepEqual(Object.keys(notes).sort(),courses.map(c=>c.slug).sort());
 assert.equal(new Set(Object.values(notes).map(n=>n.body)).size,courses.length);
 const destinations=new Set();
 for(const c of courses){
  const matches=stays.filter(s=>s.slug===c.slug);
  assert.equal(matches.length,1);
  assert.ok(notes[c.slug].title&&notes[c.slug].body);
  assert.equal(new URL(matches[0].affiliateUrl).hostname,'3ha.in');
  destinations.add(matches[0].affiliateUrl);
  assert.ok(c.stops.some((stop,i)=>stop.day===1&&c.stops[i+1]?.day===2));
 }
 assert.equal(destinations.size,courses.length);
});
test('Each stay guide uses an existing course image, destination and accepted reporting path',()=>{
 assert.equal(new Set(guides.map(g=>g.slug)).size,guides.length);
 for(const g of guides){
  const c=courses.find(c=>c.slug===g.course);
  assert.ok(c?.image?.credit&&existsSync('public'+c.image.src));
  assert.ok(g.sections.every(s=>s.length>=2&&s.every(Boolean)));
  for(const event of ['affiliate_impression','affiliate_click']){
   const page='/stay-guide/'+g.slug;
   assert.equal(normalizeAffiliateEvent({event,provider:'stay',placement:'article_plan',page})?.page,page);
  }
 }
});
