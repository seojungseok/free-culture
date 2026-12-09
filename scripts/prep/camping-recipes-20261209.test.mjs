import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {publicationErrors,validateShape} from './content.mjs';

const read=file=>JSON.parse(readFileSync(file,'utf8'));
const store=read('data/weekend-prep.json');
const sizes=read('data/weekend-prep-static-images.json');
const slugs=['camp-potato-pancake','camp-butter-udon','camp-tomato-eggs','camp-cabbage-soup','camp-tofu-rice','camp-honey-rice-cakes'];
const additions=slugs.map(slug=>store.articles.find(article=>article.slug===slug));
const previous=store.articles.filter(article=>article.status==='published'&&!slugs.includes(article.slug));
const linkage=item=>JSON.stringify([item.label,item.affiliate]);
const originals=new Set(previous.flatMap(a=>[...(a.shoppingItems||[]),...(a.checklist||[])])
 .filter(i=>i.affiliate?.reviewed).map(linkage));

test('camping recipes retain the original ingredient, destination and package evidence',()=>{
 validateShape(store);
 const unmatched=[];
 for(const a of additions){
  assert(a?.recipe);assert.equal(a.status,'published');assert.equal(a.category,'캠핑요리 가이드');
  assert.deepEqual(publicationErrors(a,store),[],a.slug);
  assert(a.shoppingItems.filter(item=>item.affiliate).length>=3);
  for(const item of a.shoppingItems){
   assert(item.quantity&&item.role);
   assert(a.recipe.ingredients.includes(item.label+' '+item.quantity));
   if(item.affiliate)assert(originals.has(linkage(item)),a.slug+' '+item.label);
   else unmatched.push(item.label);
  }
  assert.equal(a.recipe.steps.length,5);
  for(const step of a.recipe.steps)assert(a.sections.some(s=>s.heading.endsWith(step.title)&&s.text===step.text));
  assert.equal(a.sections.length,9);
  assert(a.sources.length>=2&&a.sources.every(s=>Number.isFinite(Date.parse(s.checkedAt))&&s.url.startsWith('https://')));
  for(const link of a.internalLinks.filter(l=>l.href.startsWith('/weekend-prep/'))){
   assert(store.articles.some(next=>next.status==='published'&&link.href==='/weekend-prep/'+next.slug&&link.label===next.title));
  }
 }
 assert.deepEqual(unmatched.sort(),['우동 사리','알배추','떡국떡'].sort());
 assert.match(additions[2].sections.map(s=>s.text).join(' '),/71℃/);
});

test('all six recipes have separate reviewed ingredient, cooking and cover images',async()=>{
 const used=new Set();
 for(const article of additions){
  const photos=[article.cover,...article.sections.flatMap(s=>s.image?[s.image]:[])];
  assert.equal(photos.length,3);
  for(const [i,p] of photos.entries()){
   assert.equal(p.url,'/prep-images/'+article.slug+'-'+['cover','ingredients','step'][i]+'-20261209.webp');
   assert(p.generated&&p.reviewed&&p.prompt&&p.alt);
   assert.deepEqual(sizes[p.url],[320,640,1200]);
   for(const width of sizes[p.url]){
    const bytes=readFileSync('public'+(width===1200?p.url:p.url.replace('.webp','-w'+width+'.webp')));
    const meta=await sharp(bytes).metadata();
    assert.equal(meta.format,'webp');assert.equal(meta.width,width);
    assert(Math.abs(meta.height-width*2/3)<=1);
    const hash=createHash('sha256').update(bytes).digest('hex');
    assert(!used.has(hash),p.url);used.add(hash);
   }
  }
 }
 assert.equal(used.size,54);
});
