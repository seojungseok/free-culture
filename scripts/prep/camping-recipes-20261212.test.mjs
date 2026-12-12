import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {publicationErrors,validateShape} from './content.mjs';

const read=k=>JSON.parse(readFileSync('data/'+k+'.json','utf8'));
const store=read('weekend-prep'),sizes=read('weekend-prep-static-images'),notes=read('camping-kitchen-notes');
const slugs=["camp-baechu-jeon","camp-butter-mushrooms","camp-garlic-toast","camp-potato-jjageuli","camp-perilla-mushroom","camp-street-toast","camp-tofu-kimchi-pot","camp-sweet-potato-glaze","camp-soy-eomuk","camp-kimchi-noodles","camp-tomato-cheese","camp-scallion-rice","camp-zucchini-doenjang","camp-potato-strips","camp-tteok-skewers","camp-mushroom-pot-rice","camp-radish-soup","camp-tofu-steaks","camp-perilla-rice-balls","camp-potato-soup"];
const batch=slugs.map(k=>store.articles.find(a=>a.slug===k));
const key=t=>JSON.stringify([t.label,t.affiliate]);
const prior=new Set(store.articles.filter(a=>a.status==='published'&&!slugs.includes(a.slug))
 .flatMap(a=>[...(a.shoppingItems||[]),...(a.checklist||[])]).filter(t=>t.affiliate?.reviewed).map(key));

test('December 12 recipes keep original affiliate destinations, quantities and a separate cooking tip',()=>{
 validateShape(store);
 assert.equal(new Set(batch.map(a=>a.title)).size,20);
 for(const a of batch){
  assert.equal(a.status,'published');
  assert.deepEqual(publicationErrors(a,store),[],a.slug);
  assert.equal(a.recipe.steps.length,5);
  assert.equal(a.sections.length,9);
  assert.deepEqual(a.recipe.ingredients,a.shoppingItems.map(t=>t.label+' '+t.quantity));
  for(const [i,step] of a.recipe.steps.entries()){
   assert.equal(step.text,a.sections[i+1].text);
   assert(a.sections[i+1].heading.endsWith(step.title));
  }
  const note=notes[a.slug];
  assert(note.tip&&!a.description.includes(note.tip),a.slug);
  assert(a.shoppingItems.find(i=>i.label===note.ingredient)?.affiliate.image.startsWith('/prep-products/'));
  assert(a.shoppingItems.filter(t=>t.affiliate).length>=3);
  for(const t of a.shoppingItems){
   assert(t.quantity&&t.role);
   if(t.affiliate)assert(prior.has(key(t)),a.slug+' '+t.label);
  }
  for(const l of a.internalLinks.filter(l=>l.href.startsWith('/weekend-prep/'))){
   assert(store.articles.some(b=>b.status==='published'&&'/weekend-prep/'+b.slug===l.href&&b.title===l.label));
  }
 }
});
test('60 distinct reviewed food images and responsive WebP variants',async()=>{
 const hashes=new Set();
 for(const a of batch){
  const images=[a.cover,...a.sections.flatMap(s=>s.image?[s.image]:[])];
  assert.equal(images.length,3);
  for(const [i,pic] of images.entries()){
   assert(pic.generated&&pic.reviewed&&pic.alt&&pic.prompt);
   assert.equal(pic.url,'/prep-images/'+a.slug+'-'+['cover','ingredients','step'][i]+'-20261212.webp');
   assert.deepEqual(sizes[pic.url],[320,640,1200]);
   for(const width of sizes[pic.url]){
    const bytes=readFileSync('public'+(width===1200?pic.url:pic.url.replace('.webp','-w'+width+'.webp')));
    const meta=await sharp(bytes).metadata();
    assert.equal(meta.width,width);assert.equal(meta.format,'webp');
    assert.equal(meta.height,Math.round(width*2/3));
    hashes.add(createHash('sha256').update(bytes).digest('hex'));
   }
  }
 }
 assert.equal(hashes.size,180);
});
