import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {normalizeAffiliateEvent} from '../lib/affiliate-events.mjs';
const read=file=>fs.readFileSync(new URL('../'+file,import.meta.url),'utf8');
const stays=JSON.parse(read('data/ski-stays.json'));
test('ski guide has distinct sourced lodging for all four regions and no fabricated affiliate links',()=>{
 assert.equal(stays.length,12);
 assert.equal(new Set(stays.map(s=>s.id)).size,12);
 assert.deepEqual(new Set(stays.map(s=>s.region)),new Set(['경기','강원','전북','경남']));
 for(const s of stays){
  assert.ok(s.stay&&s.city&&s.resort&&s.detail&&s.tip);
  assert.equal(new URL(s.source).protocol,'https:');
  assert.doesNotMatch(s.source,/3ha\.in/);
 }
 assert.ok(read('app/ski-stays/Compare.tsx').includes('https://3ha.in/r/722026'));
 assert.ok(read('components/WinterStay.tsx').includes('https://3ha.in/r/722026'));
 for(const file of ['app/sitemap.ts','app/search/SearchResults.tsx','components/HomeExplorer.tsx','app/winter-travel/page.tsx'])assert.ok(read(file).includes('/ski-stays'));
});
test('lodging and seasonal supplies use accepted placement names for impressions and clicks',()=>{
 for(const [provider,placement] of [['stay','ski_booking'],['toss','ski_gear'],['coupang','rail']])for(const event of ['affiliate_impression','affiliate_click']){
  const payload={event,placement,provider,page:'/ski-stays'};
  assert.deepEqual(normalizeAffiliateEvent(payload),payload);
 }
});
