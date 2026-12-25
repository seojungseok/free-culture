import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {normalizeAffiliateEvent} from '../lib/affiliate-events.mjs';
const read=file=>fs.readFileSync(new URL('../'+file,import.meta.url),'utf8');
const stays=JSON.parse(read('data/ski-stays.json'));
const stories=JSON.parse(read('data/ski-stories.json'));
test('each ski story has a title, a distinct itinerary, two official attraction photos and working local route IDs',()=>{
 const {spots}=JSON.parse(read('data/places.json'));
 const removed=JSON.parse(read('data/camping-dupe-ids.json')).ids;
 const byId=new Map(spots.map(s=>[s.id,s]));
 const visited=new Set();
 assert.deepEqual(Object.keys(stories).sort(),stays.map(s=>s.id).sort());
 for(const key of ['title','intro','whyTitle','why','first','next']){
  assert.equal(new Set(Object.values(stories).map(s=>s[key])).size,stays.length,key);
 }
 for(const s of stays){
  const story=stories[s.id];
  assert.ok(story.photo>=13&&story.photo<=18);
  assert.equal(story.spots.length,2,s.id);
  for(const [id,note] of story.spots){
   const place=byId.get(id);
   assert.ok(place?.addr&&place.title&&note,s.id+' '+id);
   assert.equal(new URL(place.image).hostname,'tong.visitkorea.or.kr');
   assert.ok(!Object.hasOwn(removed,id)&&!visited.has(id),id);
   visited.add(id);
  }
 }
 assert.equal(visited.size,24);
});
test('ski cover and supporting pictures have both desktop and mobile WebP assets',()=>{
 for(let i=1;i<=18;i++)for(const suffix of ['','-w640']){
  const path='../public/ski-photos/'+String(i).padStart(2,'0')+suffix+'.webp';
  const image=fs.readFileSync(new URL(path,import.meta.url));
  assert.equal(image.toString('ascii',8,12),'WEBP',path);
 }
});
test('ski guide has distinct ski plans for all four regions and no fabricated affiliate links',()=>{
 assert.equal(stays.length,12);
 assert.equal(new Set(stays.map(s=>s.id)).size,12);
 assert.deepEqual(new Set(stays.map(s=>s.region)),new Set(['경기','강원','전북','경남']));
 for(const s of stays){
  assert.ok(s.city&&s.resort&&stories[s.id].before&&stories[s.id].after);
  const refs=JSON.parse(read('data/ski-points.json')).find(p=>p.id===s.id).links;
  assert.ok(refs.length&&refs.every(r=>new URL(r[1]).protocol==='https:'));
 }
 for(const path of ['Compare.tsx','page.tsx','[slug]/page.tsx','guides/[slug]/page.tsx','guides/page.tsx'])
  assert.doesNotMatch(read('app/ski-stays/'+path),/3ha[.]in|세시간전|Booking|sponsored|숙소 기획전|affiliateTrack/);
 for(const file of ['app/sitemap.ts','app/search/SearchResults.tsx','components/HomeExplorer.tsx','app/winter-travel/page.tsx'])assert.ok(read(file).includes('/ski-stays'));
});
test('lodging and seasonal supplies use accepted placement names for impressions and clicks',()=>{
 for(const [provider,placement] of [['stay','ski_booking'],['stay','ski_property'],['toss','ski_gear'],['coupang','rail']])for(const event of ['affiliate_impression','affiliate_click']){
  for(const page of ['/ski-stays',...stays.map(s=>'/ski-stays/'+s.id)]){
   const payload={event,placement,provider,page};
   assert.deepEqual(normalizeAffiliateEvent(payload),payload);
  }
 }
});
