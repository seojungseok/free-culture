import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {homeProductAds,selectHomeProductAds,unitPriceFor} from '../../lib/home-product-ads.mjs';
import {normalizeAffiliateEvent} from '../../lib/affiliate-events.mjs';
import {selectSeasonalProducts} from '../../lib/seasonal-shopping.mjs';
import {freshnessMs} from '../../lib/sharelink-policy.mjs';
const require=createRequire(import.meta.url),ts=require('typescript'),React=require('react');
const {renderToStaticMarkup}=require('react-dom/server'),{load}=require('cheerio');
const catalogue=require('../../data/seasonal-shopping.json');
const now=Date.parse('2026-12-09T12:00:00Z');
const products=homeProductAds.map(p=>({id:p.id,name:p.name,price:12900,image:'https://example.com/photo.jpg',links:{home:'https://toss.shopping/example-'+p.id}}));
const feed={checkedAt:new Date(now).toISOString(),products};
const source=fs.readFileSync(new URL('../../components/TossWinterHero.tsx',import.meta.url),'utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
const seasonal=catalogue.reviewedProducts.filter(p=>[429518365,524308317,432494761,166148191].includes(p.id));
const mixedFeed={...feed,seasonalCampaignVersion:3,products:[...products,...seasonal]};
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
  if(specifier==='@/lib/home-product-ads.mjs')return {selectHomeProductAds,homeProductAds,unitPriceFor};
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
test('five current products have original sponsored links, live prices, real headings and mobile photography',()=>{
 assert.equal(new Set(homeProductAds.map(p=>p.id)).size,5);
 for(const [index,ad] of homeProductAds.entries()){
  const $=render(index);
  assert.equal($('a.bannerLink').attr('href'),products[index].links.home);
  assert.match($('a.bannerLink').attr('rel'),/sponsored/);
  assert.equal($('a.bannerLink').attr('target'),undefined);assert.match($('.cta').text(),/추천 중 최저가 확인하기/);
  assert.equal($('h2').text(),ad.imageCopy);assert.ok($('.product').text().includes(ad.option));assert.match($('.offer').text(),/12,900원/);
  for(const src of [$('.scene').attr('src'),$('picture source').attr('srcset')])assert.ok(fs.existsSync(new URL('../../public'+src,import.meta.url)));
  assert.equal($('button[aria-label="다음 상품"]').length,1);assert.match($('.disclosure').text(),/수수료/);
  assert.ok(normalizeAffiliateEvent({event:'affiliate_click',placement:'home_product_hero',page:'/',provider:'toss',productId:ad.id}));
 }
});
test('ended, stale, sold-out or renamed products and replaced destinations never become payable ads',()=>{

 for(const clock of [0,now+freshnessMs]){
  const $=render(0,clock);
  assert.equal($('a.bannerLink').attr('href'),homeProductAds[0].reviewedHref);
  assert.equal($('.offer strong').length,0);
  assert.equal($('.cta').text(),'토스 가격 확인하기 →');
 }
 for(const patch of [{price:0},{isSoldOut:true},{name:'구성 변경'},{links:{home:'https://example.com/wrong'}},{endAt:new Date(now).toISOString()}])
  assert.equal(selectHomeProductAds({...feed,products:[{...products[0],...patch}]},now).length,0);
});

test('prices sort the five food ads and unit amounts use the reviewed pack only',()=>{
 const priced=products.map((p,i)=>({...p,price:[14900,8900,21900,12900,15900][i]}));
 const ads=selectHomeProductAds({...feed,products:priced},now);
 assert.deepEqual(ads.map(p=>p.price),[8900,12900,14900,15900,21900]);
 assert.equal(unitPriceFor(ads[0]),'100g당 약 989원');
 assert.equal(unitPriceFor(ads[1]),'1봉당 4,300원');
 assert.equal(unitPriceFor({...ads[2],name:'다른 구성'}),'');
 assert.equal(unitPriceFor({name:'동원샘물 생수, 라벨랜덤, 2L, 6개',price:3480}),'2L 1개당 580원');
 assert.equal(unitPriceFor({...ads[2],price:null}),'');
});

const themes=[['winter-warmers',900001],['winter-snacks',900002],['winter-drinks',900003],['kimjang',900004]];
test('direct choices keep their original destinations between the three responsive collection creatives',()=>{
 for(const [i,position] of [0,2,4,6,7].entries()){
  const $=render(position,now,mixedFeed);
  assert.equal($('.bannerLink').attr('href'),products[i].links.home);
  assert.match($('.bannerLink').attr('rel'),/sponsored/);
  assert.equal($('.themeCta').length,0);
  assert.equal($('.controls span').text(),(position+1)+' / 8');
 }
 for(const [i,[slug,id]] of themes.entries()){
  const $=render(i*2+1,now,mixedFeed);
  assert.equal($('nav a[data-theme-id="'+id+'"]').attr('href'),'/shopping/'+slug+'?src=nav');
  if(slug==='kimjang')continue;
  const collection=catalogue.collections.find(c=>c.slug===slug),art=catalogue.campaigns.find(a=>a.key===collection.banner);
  assert.equal($('.bannerLink').attr('href'),'/shopping/'+slug+'?src=hero');
  assert.equal($('.bannerLink').attr('rel'),undefined);
  assert.equal($('.themeCta').text(),'1개 모아보기 →');
  assert.equal($('.themeImage').attr('src'),art.art);
  assert.equal($('source').attr('srcset'),art.artMobile);
  assert.match($('.disclosure').text(),/제휴 링크/);
  for(const filename of [art.art,art.artMobile])assert.ok(fs.existsSync(new URL('../../public'+filename,import.meta.url)));
 }
});
test('empty, expired and sold-out collections are removed from both placements',()=>{
 for(const [clock,list] of [[0,mixedFeed],[now+freshnessMs,mixedFeed],[now,{...mixedFeed,products:[...products,...seasonal.map(p=>({...p,isSoldOut:true}))]}]]){
  const $=render(1,clock,list);
  assert.equal($('nav a,.themeMedia').length,0);
  assert.match($('.controls').text(),/2 \/ 5/);
 }
 const onlyDrinks=render(1,now,{...mixedFeed,products:[...products,...seasonal.filter(p=>p.collection==='winter-drinks')]});
 assert.equal(onlyDrinks('nav a').length,1);
 assert.equal(onlyDrinks('.bannerLink').attr('href'),'/shopping/winter-drinks?src=hero');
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
  react:{...React,useRef:initial=>({current:initial}),useEffect:fn=>effects.push(fn),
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
 section.props.onKeyDown({...event,key:'End'});assert.equal(index,7);
 section.props.onKeyDown({...event,key:'Home'});assert.equal(index,0);
 link.onClick({...event,detail:0});kimjang.props.onClick(event);
 assert.deepEqual(logged,[
  ['collection_impression','toss','home_theme_hero','/',900001],
  ['collection_impression','toss','home_theme_nav','/',900004],
  ['collection_click','toss','home_theme_hero','/',900001],
  ['collection_click','toss','home_theme_nav','/',900004],
 ]);
 for(const [event,provider,placement,page,productId] of logged)assert.ok(normalizeAffiliateEvent({event,provider,placement,page,productId}));
 clock=now+freshnessMs;link.onClick(event);kimjang.props.onClick(event);
 assert.equal(prevented,5);assert.equal(logged.length,4);
 for(const cleanup of cleanups)cleanup?.();
});
