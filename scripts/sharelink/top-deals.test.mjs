import test from 'node:test';
import assert from 'node:assert/strict';
import {articleDealSelection,latestFoodStock,selectFoodCards,selectTopDeals,topDealGroup,topDealOption,topDealPreparation} from '../../lib/toss-top-deals.mjs';
import {readFileSync} from 'node:fs';
import {winterCampaignVersion} from '../../data/toss-winter-reviewed.mjs';
import {homeDealGroup} from './home-deals.mjs';

const now=Date.parse('2026-11-05T03:00:00Z');
const deal={id:1,name:'어묵 확인된 하루특가',image:'https://example.com/image',price:1000,discountRate:15,links:{home:'https://toss.shopping/example'},endAt:new Date(now+1000).toISOString()};
const feed={version:1,checkedAt:new Date(now).toISOString(),products:[deal]};

test('confirmed daily deal disappears at its expiry boundary',()=>{
 assert.equal(selectTopDeals(feed,now).length,1);
 assert.equal(selectTopDeals(feed,now+1000).length,0);
});
test('ordinary items and items without an original link are excluded',()=>{
 assert.equal(selectTopDeals({...feed,products:[{...deal,endAt:undefined},{...deal,links:{}},{...deal,links:{home:'https://toss.shopping.example.com/link'}}]},now).length,0);
});
test('discount and food identity are required',()=>{
 assert.equal(selectTopDeals({...feed,products:[{...deal,discountRate:0},{...deal,discountRate:undefined},{...deal,name:'피크닉매트'},{...deal,name:'김치냉장고'},{...deal,name:'커피잔 세트'},{...deal,name:'호빵 찜기'}]},now).length,0);
});
test('겨울 완제품은 허용하되 붕어빵 조리도구와 재료는 제외한다',()=>{
 const products=['단팥 호빵','냉동 붕어빵','붕어빵 기계','붕어빵 팥앙금'].map((name,index)=>({...deal,id:index+1,name}));
 assert.deepEqual(selectTopDeals({...feed,products},now).map(p=>p.name),['단팥 호빵','냉동 붕어빵']);
});

test('라면 용기와 과일 도구는 음식 단어가 있어도 특가에서 제외한다',()=>{
 const products=['맥스 앤 맥스 전자레인지 라면 용기, 1L, 2개','키위 과일칼, 1개','냉동 붕어빵, 1kg, 1개'].map((name,index)=>({...deal,id:index+1,name}));
 assert.deepEqual(selectTopDeals({...feed,products},now).map(p=>p.id),[3]);
});
test('먹거리 특가에는 라면포트와 전기포트를 넣지 않고 실제 라면은 유지한다',()=>{
 const names=['키친플라워 쿠킨 돌핀 멀티 라면포트, 1.8L, 1개','무선 전기포트, 1.5L, 1개','라면 멀티포트, 1개','농심 신라면, 120g, 20개'];
 const products=names.map((name,index)=>({...deal,id:index+1,name}));
 assert.deepEqual(selectTopDeals({...feed,products},now).map(p=>p.id),[4]);
 for(const name of names.slice(0,3))assert.equal(homeDealGroup(name),null);
 assert.equal(homeDealGroup(names[3]),'camp');
});

test('조리가 필요한 음식은 음료 단어가 섞여도 간식·음료로 분류하지 않는다',()=>{
 for(const name of ['우유 떡볶이','냉동 붕어빵','삼겹살','묵은지삼겹살 볶음밥'])assert.equal(topDealGroup({...deal,name}),'meal');
 const kiwi={...deal,name:'제스프리 썬골드키위, 점보, 20과, 3.1kg, 1박스'};
 assert.equal(selectTopDeals({...feed,products:[kiwi]},now).length,1);
 assert.equal(topDealGroup(kiwi),'snack');
 assert.match(topDealPreparation(kiwi),/손질/);
 assert.match(topDealPreparation({...deal,name:'냉동 붕어빵'}),/냉동/);
});

test('종류별 편성은 처음 여섯 상품을 다양하게 하고 나머지도 보존한다',()=>{
 const products=[
  {...deal,id:1,name:'삼겹살, 1kg, 4팩',price:33900},
  {...deal,id:2,name:'토시살, 200g, 2개',price:26900},
  {...deal,id:3,name:'삼겹살, 500g, 3개',price:16380},
  {...deal,id:4,name:'생수, 500ml, 40병',price:5900},
  {...deal,id:5,name:'키위, 20과',price:19900},
  {...deal,id:6,name:'볶음밥, 6개',price:11700},
  {...deal,id:7,name:'시래기국, 4봉',price:14180},
  {...deal,id:8,name:'김치, 4kg',price:15390}
 ];
 const selected=selectTopDeals({...feed,products},now);
 assert.deepEqual(selected.slice(0,6).map(p=>p.id),[4,5,6,7,3,8]);
 assert.equal(selected.length,products.length);
 assert.deepEqual(new Set(selected.map(p=>p.id)),new Set(products.map(p=>p.id)));
});

test('고정 히어로와 겹치는 상품은 홈에서만 제외한다',()=>{
 const hero={...deal,id:773646201,name:'맛팜 옛고을 찰순대, 400g, 1개 + 푸짐한 내장 모둠, 500g, 1개'};
 const selectedFeed={...feed,winterCampaignVersion,products:[hero,{...deal,id:2,name:'생수, 500ml, 40병'}]};
 assert.equal(selectTopDeals(selectedFeed,now).some(p=>p.id===hero.id),true);
 assert.equal(selectTopDeals(selectedFeed,now,{isHome:true}).some(p=>p.id===hero.id),false);
});

test('중복·품절은 제외하고 원본 상품명·가격·링크·묶음 수량을 보존한다',()=>{
 const water={...deal,id:2,name:'스파클 생수 무라벨, 500ml, 40병',option:'스파클 생수 무라벨, 500ml, 40병'};
 const original=structuredClone(water);
 const products=[water,water,{...deal,id:3,isSoldOut:true}];
 const selected=selectTopDeals({...feed,products},now);
 assert.equal(selected.length,1);
 assert.strictEqual(selected[0],water);
 assert.deepEqual(water,original);
 assert.equal(topDealOption(water),'500ml, 40병');
});
test('stale feeds and feeds from before the scheduled maintenance remain hidden',()=>{
 assert.equal(selectTopDeals({...feed,checkedAt:new Date(now-6*3600000).toISOString()},now).length,0);
 assert.equal(selectTopDeals({...feed,checkedAt:'2026-10-29T14:00:00Z'},now).length,0);
});

test('생활용품과 체중 관리 제품은 식품명 일부가 겹쳐도 제외한다',()=>{
 const products=['스프렉스 무타공 압축봉 홀더','쑤욱빼 다이어트 커피맛'].map((name,i)=>({...deal,id:i+1,name}));
 assert.deepEqual(selectTopDeals({...feed,products},now),[]);
});

test('상세 글은 제목과 용도에 맞는 상품부터 나머지 특가로 열 칸을 채운다',()=>{
 const products=Array.from({length:12},(_,i)=>({...deal,id:i+1,name:i<3?'두유':i===11?'삼겹살':'볶음밥'}));
 const eligible=selectTopDeals({...feed,products},now);
 const cards=articleDealSelection(eligible,'삼겹살 도시락','snack');
 assert.equal(cards[0].name,'삼겹살');
 assert.deepEqual(cards.slice(1,4).map(p=>p.name),['두유','두유','두유']);
 assert.equal(new Set(cards.map(p=>p.id)).size,10);
 assert.equal(articleDealSelection(eligible.slice(0,2),'','meal').length,2);
});

const catalog=JSON.parse(readFileSync(new URL('../../data/home-food-links.json',import.meta.url)));
const bundled=JSON.parse(readFileSync(new URL('../../data/home-food-stock.json',import.meta.url)));
const outing={page:'/event/383591',article:true,title:'겨울 축제',meals:false,products:[]};
test('새 재고에 없는 상품은 과거 가격으로 복구하지 않고, 미래·이전·잘못된 재고는 무시한다',()=>{
 const now=Date.parse(bundled.checkedAt)+60000;
 const live={checkedAt:new Date(now).toISOString(),prices:{}};
 assert.equal(latestFoodStock(bundled,live,now),live);
 assert.deepEqual(selectFoodCards([],catalog,live,outing),[]);
 for(const candidate of [undefined,{...live,prices:[]},{...live,checkedAt:'bad'},{...live,checkedAt:new Date(now-61000).toISOString()},{...live,checkedAt:new Date(now+1).toISOString()}]){
  assert.equal(latestFoodStock(bundled,candidate,now),bundled);
 }
});
test('특가가 없는 상세 글은 원본 링크와 검토 가격을 유지하고 나들이·숙박·캠핑 용도에 맞게 채운다',()=>{
 const cards=selectFoodCards([],catalog,bundled,outing);
 assert.equal(cards.length,10);
 assert.equal(new Set(cards.map(p=>p.id)).size,10);
 assert.equal(topDealGroup(cards[0]),'snack');
 for(const p of cards){
  assert.equal(p.href,catalog.find(source=>source.id===p.id).href);
  assert.equal(p.regularPrice,bundled.prices[p.id]);
  assert.equal(p.deal,null);
 }
 const stay=selectFoodCards([],catalog,bundled,{...outing,page:'/winter-travel/trip',title:'1박 2일 리조트 예약'});
 assert.ok(stay.slice(0,3).every(p=>/식빵|두유|샘물|생수|과자/.test(p.name)));
 const meat=selectFoodCards([],catalog,bundled,{...outing,page:'/camping/123',title:'목살 구이',meals:true});
 assert.match(meat[0].name,/목살/);
 assert.equal(selectFoodCards([],catalog,bundled,{...outing,page:'/',article:false}).length,12);
});
test('가격 0원, 품절, 잘못된 링크와 중복을 제외하고 실제 특가의 채널 링크를 유지한다',()=>{
 const promo={...deal,id:catalog[0].id,topic:'snack',links:{home:catalog[0].href,snack:'https://toss.shopping/_m/channel'}};
 const source=[...catalog.slice(0,4),catalog[3],{...catalog[4],href:'https://toss.shopping.evil/_m/not-issued'}];
 const prices=Object.fromEntries(source.map((p,index)=>[p.id,index===1?0:5500]));
 const cards=selectFoodCards([promo],source,{...bundled,prices},{...outing,products:[{...catalog[2],isSoldOut:true}]});
 assert.deepEqual(cards.map(p=>p.id),[promo.id,catalog[3].id]);
 assert.equal(cards[0].href,promo.links.snack);
 assert.equal(cards[0].regularPrice,null);
});

test('맛집과 관광지의 첫 화면은 간식과 음료를 섞고 원래 링크와 제목 일치를 유지한다',()=>{
 const items=['삼겹살','커피','생수','과자세트'].map((name,i)=>({...deal,id:i+1,name,topic:'snack',links:{home:catalog[i].href,snack:catalog[i].href}}));
 for(const page of ['/food/spot/123','/places/spot/120']){
  const where={...outing,page,meals:page.startsWith('/food')};
  const cards=selectFoodCards(items,[],bundled,where);
  assert.deepEqual(cards.slice(0,2).map(c=>c.name),['과자세트','커피']);
  assert.equal(cards[0].href,items[3].links.snack);
  assert.equal(selectFoodCards(items,[],bundled,{...where,title:'삼겹살 정식'})[0].name,'삼겹살');
  const regular=selectFoodCards([],catalog,bundled,where);
  assert.equal(regular.length,10);
  assert.ok(regular.slice(0,2).every(c=>topDealGroup(c)==='snack'));
  assert.equal(new Set(regular.map(p=>p.id)).size,10);
 }
 assert.equal(selectFoodCards(items,[],bundled,{...outing,page:'/camping/12',meals:true})[0].name,'삼겹살');
});

test('restaurant menu match uses its issued URL and cannot replace it with a sold out item',()=>{
 const pork=catalog.find(p=>p.name.includes('목살'));
 const where={...outing,page:'/food/spot/2644315',title:'제주 목살 구이',meals:true};
 const unrelated=Array.from({length:10},(_,i)=>({...deal,id:100+i,name:'간식'+i}));
 const cards=selectFoodCards(unrelated,catalog,bundled,where);
 assert.equal(cards[0].href,pork.href);
 assert.equal(cards.length,10);
 const sold=selectFoodCards(unrelated,catalog,bundled,{...where,products:[{...pork,isSoldOut:true}]});
 assert.ok(!sold.some(p=>p.id===pork.id));
});
