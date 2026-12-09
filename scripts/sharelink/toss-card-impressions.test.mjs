import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url),ts=require('typescript'),React=require('react');
const {renderToStaticMarkup}=require('react-dom/server'),{load}=require('cheerio');
const catalogue=require('../../data/seasonal-shopping.json');
const styles={__esModule:true,default:new Proxy({},{get:(_,key)=>String(key)})};
function compile(file,mocks,context={}){
 const source=fs.readFileSync(new URL('../../components/'+file,import.meta.url),'utf8');
 const compiled=ts.transpileModule(source,{fileName:file,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 const exports={};
 vm.runInNewContext(compiled,{exports,...context,require:name=>name in mocks?mocks[name]:name.endsWith('.module.css')?styles:require(name)});
 return exports;
}
test('hidden tabs, stale callbacks and partial cards never count; a visible card counts only once',()=>{
 const emitted=[],instances=[],events=new Map(),seen=new Set();
 const page='/shopping/winter-drinks', location={pathname:page,search:'?src=hero'};
 const document={visibilityState:'hidden',addEventListener:(key,fn)=>events.set(key,fn),removeEventListener:key=>events.delete(key)};
 class Observer{
  constructor(fn,options){this.fn=fn;instances.push(this);assert.equal(options.threshold,.5);}
  observe(){} unobserve(){} disconnect(){this.disconnected=true;}
  send(target,ratio=.5,width=120){this.fn([{target,isIntersecting:ratio>0,intersectionRatio:ratio,boundingClientRect:{width,height:220}}]);}
 }
 const card={dataset:{product:'12'}},another={dataset:{product:'13'}};
 const ref={current:{contains:target=>[card,another].includes(target),querySelectorAll:()=>[card,another]}};
 let cleanup;
 const {useTossCardImpressions}=compile('useTossCardImpressions.ts',{
  react:{useRef:()=>({current:seen}),useEffect:fn=>{cleanup=fn();}},
  '@/lib/affiliate-track':{affiliateTrack:(...args)=>emitted.push(args)},
 },{document,window:{location},IntersectionObserver:Observer});
 const source=()=>location.search==='?src=hero'?'seasonal_from_hero':'seasonal_from_nav';
 const start=()=>useTossCardImpressions(ref,[{id:12},{id:13}],page,source(),source);
 start();assert.equal(instances.length,0);
 document.visibilityState='visible';events.get('visibilitychange')();
 const first=instances.at(-1);
 first.send(card,.49);first.send(card,1,0);first.send({dataset:{product:'15'}});
 assert.equal(emitted.length,0);
 first.send(card);first.send(card,1);assert.equal(emitted.length,1);
 document.visibilityState='hidden';events.get('visibilitychange')();
 assert.equal(first.disconnected,true);first.send(another);
 document.visibilityState='visible';events.get('visibilitychange')();first.send(another);
 const second=instances.at(-1);second.send(card);assert.equal(emitted.length,1);
 location.pathname='/shopping/other';second.send(another);location.pathname=page;
 location.search='?src=nav';second.send(another);assert.equal(emitted.length,1);
 cleanup();start();instances.at(-1).send(another);
 cleanup();instances.at(-1).send(card);
 assert.equal(events.size,0);
 assert.deepEqual(emitted,[
  ['affiliate_impression','toss','seasonal_from_hero',page,12],
  ['affiliate_impression','toss','seasonal_from_nav',page,13],
 ]);
});

test('seasonal cards read the current source on direct clicks and preserve the original link',()=>{
 const location={search:'?src=hero'},logged=[],placements=[],now=Date.now();
 const product={id:17,label:'간식',image:'/test.jpg',name:'간식',price:3800,links:{home:'https://example.org/test'},checkedAt:new Date(now).toISOString(),expiresAt:now+60000};
 const feed={checkedAt:product.checkedAt,products:[product]};
 const {default:SeasonalShopping}=compile('SeasonalShopping.tsx',{
  react:{...React,useEffect:()=>{},useMemo:fn=>fn(),useRef:()=>({current:null}),useState:value=>[value,()=>{}]},
  'next/link':{__esModule:true,default:'a'},'next/navigation':{useSearchParams:()=>new URLSearchParams(location.search)},
  './TossFeedProvider':{useTossFeed:()=>({feed,now})},
  './useTossCardImpressions':{useTossCardImpressions:(_grid,_cards,_page,placement)=>placements.push(placement)},
  '@/data/seasonal-shopping.json':catalogue,'@/lib/seasonal-shopping.mjs':{selectSeasonalProducts:()=>[product]},
  '@/lib/affiliate-track':{affiliateTrack:(...args)=>logged.push(args)}
 },{window:{location},URLSearchParams});
 const collection=catalogue.collections[0],tree=SeasonalShopping({collection,initialFeed:feed,initialTime:now});
 const section=tree.props.children[0],views=section.props.children.find(child=>child.type===React.Suspense).props.children;
 const grid=section.props.children.find(child=>child.props.className==='grid'),card=grid.props.children[0],link=card.props.children;
 assert.match(link.props['aria-label'],/상품 자세히 보기/);
 const rendered=load(renderToStaticMarkup(link));
 assert.match(rendered('a').text(),/상품 자세히 보기/);
 assert.doesNotMatch(rendered.html(),/토스에서/);
 assert.equal(card.props['data-product'],product.id);assert.equal(link.props.href,product.links.home);
 for(const [query,placement] of [['?src=hero','seasonal_from_hero'],['?src=nav','seasonal_from_nav'],['?src=other','seasonal_product_list'],['','seasonal_product_list'],['?src=hero','seasonal_from_hero']]){
  location.search=query;views.type(views.props);link.props.onClick({});
  assert.equal(placements.at(-1),placement);
  assert.deepEqual(logged.at(-1),['affiliate_click','toss',placement,'/shopping/'+collection.slug,product.id]);
 }
 let prevented=false;product.expiresAt=now-1;link.props.onClick({preventDefault(){prevented=true;}});
 assert.ok(prevented);assert.equal(logged.length,5);
});

test('the same rail distinguishes verified deals and ordinary food on home and article pages',()=>{
 const now=Date.now(),endAt=new Date(now+60000).toISOString();
 const standard={id:11,name:'간식',href:'https://example.org/normal',image:'/normal.jpg',regularPrice:3200,deal:null};
 const deal={id:12,name:'식사',href:'https://example.org/deal',image:'/deal.jpg',regularPrice:null,deal:{price:4800,discountRate:20,endAt}};
 const stock={checkedAt:new Date(now).toISOString()},feed={...stock,products:[]},views=[];
 let path='/';
 const {default:Rail}=compile('TossTopDeals.tsx',{
  'next/navigation':{usePathname:()=>path},'./TossFeedProvider':{useTossFeed:()=>({feed,now})},
  './useTossCardImpressions':{useTossCardImpressions:(_ref,_cards,page,placement)=>views.push([page,placement])},
  '@/lib/affiliate-track':{affiliateTrack:()=>assert.fail('SSR event')},'@/lib/sharelink-policy.mjs':{freshnessMs:600000},
  '@/lib/toss-top-deals.mjs':{latestFoodStock:()=>stock,selectTopDeals:()=>[deal.deal],selectFoodCards:()=>[deal,standard],topDealGroups:[{id:'all',label:'전체'}]},
  '@/lib/article-products.mjs':{isShoppingArticle:p=>p!=='/'},'@/data/home-food-stock.json':stock,'@/data/home-food-links.json':[],
 });
 for(path of ['/','/winter-travel/example']){
  const $=load(renderToStaticMarkup(React.createElement(Rail)));
  const promo=$('[data-product="12"]'),ordinary=$('[data-product="11"]');
  assert.match(promo.text(),/20%/);assert.match(promo.text(),/마감 전 특가 확인하기/);
  assert.equal(promo.find('time').attr('datetime'),endAt);
  assert.match(promo.find('a').attr('aria-label'),/20% 할인/);
  assert.match(ordinary.text(),/상품 자세히 보기/);
  assert.match(ordinary.find('a').attr('aria-label'),/상품 자세히 보기/);
  assert.doesNotMatch(ordinary.text(),/특가|할인|마감/);
  assert.doesNotMatch($.html(),/토스에서|QR코드|할인율은 토스 표시 기준|배송비·옵션은 구매 화면 기준/);
  assert.match($.text(),/링크 구매 시 수수료/);
  assert.equal(ordinary.find('a').attr('href'),standard.href);
 }
 assert.deepEqual(views,[['/','food_deal_rail'],['/winter-travel/example','article']]);
});
