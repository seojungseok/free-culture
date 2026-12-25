// Read only the site's own HTML and files. Never follow third-party commercial destinations.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {load} from 'cheerio';
import {createHash} from 'node:crypto';
const base=new URL(process.argv[2]||'http://127.0.0.1:3189');
assert(['127.0.0.1','localhost','mwohaji.kr'].includes(base.hostname));
const read=name=>JSON.parse(fs.readFileSync(new URL('../data/'+name+'.json',import.meta.url),'utf8'));
const ski=read('ski-stays'),stories=read('ski-stories'),tours=read('winter-gangwon-daytrips').courses;
const lodging=new Set(['https://3ha.in/r/722026',...read('winter-stay-affiliates').stays.map(s=>s.affiliateUrl)]);
const recipes=Object.keys(JSON.parse(fs.readFileSync(new URL('../docs/camping-photo-prompts-20261209.json',import.meta.url),'utf8')));
const failures=[],pictures=new Map(),pages=new Set(),places=new Set();
async function get(path){
 const url=new URL(path,base);
 assert.equal(url.origin,base.origin);
 const r=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(75000)});
 assert.equal(r.status,200,path+' '+r.status);
 return r;
}
async function check(path,fn){
 try{await fn();}catch(e){failures.push([path,e.message.slice(0,150)]);}
}
const sitemap=await (await get('/sitemap.xml')).text();
const home=load(await (await get('/')).text());
assert.equal(home('nav[aria-label="여행 카테고리"] a[href="/ski-stays"]').length,1);
assert.equal(home('a[data-affiliate-provider="coupang"]').length,0);
assert(!home('h2').text().includes('캠핑 가기 전'));
assert.equal(home('a[href^="/ski-stays/"]').length,3);
assert(home('a[href*="collection=gangwon-20"]').length);
const directory=load(await (await get('/ski-stays')).text());
const winter=load(await (await get('/winter-travel')).text());
const list=[
 ...ski.map((s,index)=>({path:'/ski-stays/'+s.id,title:stories[s.id].title,spots:stories[s.id].spots.map(x=>x[0]),isSki:true,index})),
 ...tours.map(t=>({path:'/winter-travel/'+t.slug,title:t.title,spots:t.stops.map(s=>s.placeId),course:t})),
 ...recipes.map(slug=>({path:'/weekend-prep/'+slug,title:read('weekend-prep').articles.find(a=>a.slug===slug).title,recipe:true}))
];
assert.equal(new Set(list.map(a=>a.path)).size,38);
for(const item of list)await check(item.path,async()=>{
 const {path,title,recipe,isSki,course,spots}=item;
 const html=await (await get(path)).text(),$=load(html);
 assert.equal($('h1').length,1);
 assert.equal($('h1').text().trim(),title);
 assert.equal($('link[rel="canonical"]').attr('href'),'https://mwohaji.kr'+path);
 assert(sitemap.includes('https://mwohaji.kr'+path+'</loc>'),'not in sitemap');
 const schema=$('script[type="application/ld+json"]').map((_,n)=>$(n).text()).get().flatMap(s=>JSON.parse(s));
 assert(schema.some(x=>x['@type']==='Article'),'Article');
 assert(schema.some(x=>x['@type']==='BreadcrumbList'),'BreadcrumbList');
 if(recipe){
   assert(schema.some(x=>x['@type']==='Recipe'),'Recipe');
   assert.equal($('[data-cooking-food-rail]').length,1);
   assert($('a[rel~="sponsored"]').length>0);
 }else{
   assert((isSki?directory:winter)('a[href="'+path+'"]').length>0,'directory');
   const a=$('article a[rel~="sponsored"][href^="https://3ha.in/"]');
   if(isSki)assert(!a.length&&!/세시간전|숙소 기획전/.test($("body").text()));
   else assert(a.length&&lodging.has(a.attr('href')),'unverified lodging link');
   for(const id of spots){const href='/places/spot/'+id;assert($('a[href="'+href+'"]').length,'missing '+href);places.add(href);}
   if(isSki){assert($('img[src^="/ski-photos/"]').length>=2);assert($('article').text().includes('AI 연출'));}
   if(course)for(const s of course.stops){assert($('img[src="'+s.photo.src+'"]').length>0,'photo '+s.placeId);pictures.set(s.photo.src,s.photo.originalSha256)}
 }
 pages.add(path);
});
for(let n=1;n<=18;n++)for(const suffix of ['','-w640'])pictures.set('/ski-photos/'+String(n).padStart(2,'0')+suffix+'.webp',null);
for(const slug of recipes)for(const scene of ['cover','step','ingredients'])pictures.set('/prep-images/'+slug+'-'+scene+'-20261209.webp',null);
const queue=[...pictures];
await Promise.all([0,1,2].map(async()=>{while(queue.length){
 const [url,hash]=queue.shift();await check(url,async()=>{const r=await get(url);assert(r.headers.get('content-type').startsWith('image/'));const bytes=Buffer.from(await r.arrayBuffer());assert(bytes.length>1500);if(hash)assert.equal(createHash('sha256').update(bytes).digest('hex'),hash)});
}}));
console.log(JSON.stringify({pages:pages.size,homeSkiCards:3,internalDestinationLinks:places.size,photos:pictures.size,failed:failures.length,examples:failures.slice(0,5)}));
if(failures.length)process.exitCode=1;
