import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {winterOffers,selectWinterOffers} from '../../lib/winter-market.mjs';
import {normalizeAffiliateEvent} from '../../lib/affiliate-events.mjs';
import {selectSeasonalProducts} from '../../lib/seasonal-shopping.mjs';
import {freshnessMs} from '../../lib/sharelink-policy.mjs';
const require=createRequire(import.meta.url),ts=require('typescript'),React=require('react');
const {renderToStaticMarkup}=require('react-dom/server'),{load}=require('cheerio');
const catalogue=require('../../data/seasonal-shopping.json');
const now=Date.parse('2026-12-09T12:00:00Z');
// Make both sorting by feed order and sorting by price observably wrong.
const prices=[13900,8900,15900,12900,7300,24900,17900];
const products=winterOffers.map((ad,i)=>({id:ad.id,name:ad.name,price:prices[i],image:ad.image,links:{home:ad.reviewedHref}}));
const feed={checkedAt:new Date(now).toISOString(),version:1,seasonalCampaignVersion:4,products:[...products].reverse()};
const source=fs.readFileSync(new URL('../../components/TossWinterHero.tsx',import.meta.url),'utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
const seasonal=catalogue.reviewedProducts.filter(p=>[429518365,524308317,432494761,166148191].includes(p.id));
const mixedFeed={...feed,products:[...new Map([...seasonal,...feed.products].map(p=>[p.id,p])).values()]};
function getHero(index,clock,provided,mocks={},context={}){
 let hook=0;const exports={};
 vm.runInNewContext(compiled,{exports,...context,require:specifier=>{
  if(specifier in mocks)return mocks[specifier];
  if(specifier==='@/data/seasonal-shopping.json')return catalogue;
  if(specifier==='@/lib/seasonal-shopping.mjs')return {selectSeasonalProducts};
  if(specifier==='react')return {...React,useState:initial=>React.useState(hook++===1?index:initial)};
  if(specifier==='next/navigation')return {usePathname:()=>'/'};
  if(specifier==='next/link')return {__esModule:true,default:({children,prefetch,...props})=>React.createElement('a',props,children)};
  if(specifier==='./TossFeedProvider')return {useTossFeed:()=>({feed:provided,now:clock,loading:false})};
  if(specifier==='@/lib/winter-market.mjs')return {winterOffers,selectWinterOffers};
  if(specifier==='@/lib/sharelink-policy.mjs')return {freshnessMs};
  if(specifier==='@/lib/affiliate-track')return {affiliateTrack:()=>{throw Error('SSR must not emit impressions');}};
  if(specifier.endsWith('.module.css'))return {__esModule:true,default:new Proxy({},{get:(_,key)=>String(key)})};
  return require(specifier);
 }});
 return exports.default;
}
function render(index=0,clock=now,provided=feed){
 return load(renderToStaticMarkup(React.createElement(getHero(index,clock,provided),{collections:catalogue.collections})));
}
const themes=[['winter-warmers',900001],['winter-snacks',900002],['winter-drinks',900003],['kimjang',900004]];
test('all seven winter offers stay in editorial order and retain their exact sponsored destinations',()=>{
 assert.equal(winterOffers.length,7);
 assert.equal(new Set(winterOffers.map(ad=>ad.id)).size,7);
 assert.deepEqual(winterOffers.map(ad=>ad.art),['fishcake','yuja','bungeo','coffee','humidifier','hotteok','heater']);
 const selected=selectWinterOffers(feed,now);
 assert.deepEqual(selected.map(ad=>ad.id),winterOffers.map(ad=>ad.id));
 assert.deepEqual(selected.map(ad=>ad.price),prices);
 for(const [i,ad] of winterOffers.entries()){
  assert.match(ad.reviewedHref,/^https:\/\/toss\.shopping\/_m\/[\w-]+$/);
  assert.equal(selected[i].href,ad.reviewedHref);
  const $=render(i,now,mixedFeed),link=$('[data-seasonal-hero] a.bannerLink');
  assert.equal(link.length,1);
  assert.equal(link.attr('href'),ad.reviewedHref);
  assert.match(link.attr('rel'),/\bsponsored\b/);
  assert.equal(link.attr('target'),undefined);
  assert.equal(link.find('h2').text().trim(),ad.headline);
  assert.ok(link.text().includes(ad.option));
  assert.match(link.find('.cta').text(),/토스에서 보기/);
  assert.ok(link.find('.priceBlock').text().includes(prices[i].toLocaleString('ko-KR')+'원'));
  assert.doesNotMatch(link.text(),/100g당|1봉당|최저가/);
  assert.equal($('.controls span').first().text().replace(/\s/g,''),(i+1)+'/7');
  assert.equal($('button[aria-label="다음 상품"]').length,1);
  assert.match($('.disclosure').text(),/수수료/);
  assert.equal($('a[href*="src=hero"]').length,0);
 }
});
test('each slide uses both local image sizes for the matching winter scene',()=>{
 for(const [i,ad] of winterOffers.entries()){
  const $=render(i),image=$('.bannerLink img.scene');
  assert.equal(image.length,1);
  const serving=['fishcake','bungeo','hotteok'].includes(ad.art);
  assert.equal(Boolean(ad.servingScene),serving);
  assert.equal(image.attr('width'),'960');
  assert.equal(image.attr('height'),serving?'640':'960');
  assert.equal($('.disclosure').text().includes('AI 연출'),serving);
  const candidates=[image.attr('src'),image.attr('srcset'),...$('.bannerLink source').map((_,s)=>$(s).attr('srcset')).get()]
   .filter(Boolean).flatMap(value=>value.split(',').map(part=>part.trim().split(/\s+/)[0]));
  for(const size of [480,960]){
   const path='/ads/winter-market/'+ad.art+'-'+size+'.webp';
   assert.ok(candidates.includes(path),'missing responsive source '+path);
   assert.ok(fs.statSync(new URL('../../public'+path,import.meta.url)).size>0);
  }
 }
});
test('SSR, stale and empty feeds keep all seven reviewed links without displaying prices',()=>{
 for(const [clock,list] of [[0,feed],[now+freshnessMs,feed],[now,{...feed,products:[]}]]){
  for(const [i,ad] of winterOffers.entries()){
   const $=render(i,clock,list);
   assert.equal($('.bannerLink').attr('href'),ad.reviewedHref);
   assert.doesNotMatch($('.bannerLink').text(),/[\d,]+원/);
   assert.doesNotMatch($('.bannerLink').attr('aria-label')||'',/[\d,]+원/);
   assert.match($('.bannerLink .cta').text(),/토스에서 보기/);
   assert.equal($('nav a').length,0);
  }
 }
});
test('a sold-out, renamed or visually replaced product cannot borrow another offer’s photo or link',()=>{
 for(const patch of [{isSoldOut:true},{name:'구성 변경'},{image:products[1].image}]){
  const list={...feed,products:[{...products[0],...patch},...products.slice(1)]};
  const selected=selectWinterOffers(list,now);
  assert.deepEqual(selected.map(p=>p.id),products.slice(1).map(p=>p.id));
  const $=render(0,now,list);
  assert.equal($('.bannerLink').attr('href'),winterOffers[1].reviewedHref);
  assert.equal($('.controls span').first().text().replace(/\s/g,''),'1/6');
 }
});
test('ended deals, unsafe links and invalid prices cannot replace a reviewed offer',()=>{
 for(const patch of [{endAt:new Date(now).toISOString()},{links:{home:'https://example.org/bad'}},{price:0}]){
  const list={...feed,products:[{...products[0],...patch},...products.slice(1)]};
  assert.deepEqual(selectWinterOffers(list,now).map(ad=>ad.id),products.slice(1).map(ad=>ad.id));
 }
 const soldOut={...feed,products:products.map(p=>({...p,isSoldOut:true}))};
 for(const clock of [0,now,now+freshnessMs])assert.equal(render(0,clock,soldOut)('.bannerLink').length,0);
});
test('only available collections appear below the seven direct slides with navigation attribution',()=>{
 const $=render(0,now,mixedFeed);
 assert.equal($('nav a').length,4);
 for(const [slug,id] of themes)assert.equal($('nav a[data-theme-id="'+id+'"]').attr('href'),'/shopping/'+slug+'?src=nav');
 const noKimjang={...mixedFeed,products:mixedFeed.products.map(p=>p.id===166148191?{...p,isSoldOut:true}:p)};
 assert.equal(render(0,now,noKimjang)('nav a[data-theme-id="900004"]').length,0);
});
test('exposure, gestures, keyboard, expiry and clicks keep the hero and navigation distinct',()=>{
 let clock=now,hook=0,index=1,prevented=0;
 const logged=[],effects=[],observers=[],targets=themes.map(([,id])=>({dataset:{themeId:String(id)}}));
 class Observer {
  constructor(fn){this.fn=fn;observers.push(this);}
  observe(){} disconnect(){}
  send(target,ratio){this.fn([{target,isIntersecting:ratio>0,intersectionRatio:ratio}]);}
 }
 const document={hidden:false,addEventListener(){},removeEventListener(){}};
 const Hero=getHero(index,now,mixedFeed,{
  react:{...React,useMemo:fn=>fn(),useRef:initial=>({current:initial}),useEffect:fn=>effects.push(fn),
   useState:initial=>{const slot=hook++;return [slot===1?index:slot===4?true:initial,value=>{if(slot===1)index=value;}];}},
  'next/link':{__esModule:true,default:'a'},
  '@/lib/affiliate-track':{affiliateTrack:(...args)=>logged.push(args)},
 },{Date:class extends Date{static now(){return clock;}},IntersectionObserver:Observer,document,
  matchMedia:()=>({matches:true,addEventListener(){},removeEventListener(){}}),setTimeout(){},clearTimeout(){}});
 const tree=Hero({collections:catalogue.collections}),[section,footer]=tree.props.children;
 const link=section.props.children.props,nav=footer.props.children[0],kimjang=nav.props.children.find(el=>el.props['data-theme-id']===900004);
 section.props.ref.current={};nav.props.ref.current={querySelectorAll:()=>targets};
 const cleanups=effects.map(fn=>fn());
 const observer=observers.at(-1);
 observer.send(targets[3],.49);document.hidden=true;observer.send(targets[3],1);document.hidden=false;
 assert.equal(logged.length,1);observer.send(targets[3],.5);observer.send(targets[3],1);
 const event={detail:1,preventDefault(){prevented++;}};
 const pointer={pointerId:5,isPrimary:true,button:0,clientX:120,clientY:100,currentTarget:{setPointerCapture(){}}};
 link.onPointerDown(pointer);link.onPointerMove({...pointer,clientX:70});link.onPointerUp({...pointer,clientX:50});link.onClick(event);
 assert.equal(index,2);assert.equal(prevented,1);assert.equal(logged.length,2);
 section.props.onKeyDown({...event,key:'End'});assert.equal(index,6);
 section.props.onKeyDown({...event,key:'Home'});assert.equal(index,0);
 link.onClick({...event,detail:0});kimjang.props.onClick(event);
 assert.deepEqual(logged,[
  ['affiliate_impression','toss','home_product_hero','/',winterOffers[1].id],
  ['collection_impression','toss','home_theme_nav','/',900004],
  ['affiliate_click','toss','home_product_hero','/',winterOffers[1].id],
  ['collection_click','toss','home_theme_nav','/',900004],
 ]);
 for(const [event,provider,placement,page,productId] of logged)assert.ok(normalizeAffiliateEvent({event,provider,placement,page,productId}));
 clock=now+freshnessMs;link.onClick(event);kimjang.props.onClick(event);
 assert.equal(prevented,5);assert.equal(logged.length,4);
 for(const cleanup of cleanups)cleanup?.();
});
