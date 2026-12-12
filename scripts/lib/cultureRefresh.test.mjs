import test from 'node:test';
import assert from 'node:assert/strict';
import {detailQueue,sameListing} from './cultureRefresh.mjs';

test('new and changed events take priority, then missing and old prices rotate',()=>{
 const old={title:'가족 공연',place:'공연장',priceType:'free'};
 const recent={...old,detailCheckedAt:'2026-12-11T00:00:00Z'};
 const prior=new Map([['known',old],['missing',{...old,priceType:'unknown'}],['recent',recent],['moved',recent]]);
 const list=new Map([...prior,['moved',{...old,place:'새 극장'}],['new',old]]);
 assert.deepEqual(detailQueue(list,prior,undefined,Date.parse('2026-12-12')),['moved','new','missing','known']);
 assert.equal(sameListing({startDate:20261213},{startDate:'20261212'}),false);
});
