#!/usr/bin/env node
// Read-only rendered-page audit. Never follows affiliate destinations or calls product APIs.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {load} from 'cheerio';
import ts from 'typescript';

const source = fs.readFileSync(new URL('../../lib/prep-affiliate.ts', import.meta.url), 'utf8');
const {outputText} = ts.transpileModule(source, {compilerOptions: {module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022}});
const {prepGuideItems, reviewedPrepAffiliate, prepPackLabel} = await import('data:text/javascript;base64,' + Buffer.from(outputText).toString('base64'));

const base = new URL(process.argv[2] || 'http://localhost:3186');
assert(['localhost', '127.0.0.1', 'mwohaji.kr', 'www.mwohaji.kr'].includes(base.hostname));
const store = JSON.parse(fs.readFileSync('data/weekend-prep.json', 'utf8'));
const notes=JSON.parse(fs.readFileSync('data/camping-kitchen-notes.json','utf8'));
let pages = 0, destinations = 0, imageChecks = 0;
for (const article of store.articles.filter(a => a.status === 'published')) {
  const route = '/weekend-prep/' + article.slug;
  const response = await fetch(new URL(route, base));
  assert.equal(response.status, 200, 'Guide must render: ' + article.slug);
  const html = await response.text(), $ = load(html);
  assert.equal($('h1').length, 1, 'Exactly one main heading');
  assert.equal($('h1').text(), article.title, 'Heading preserves original title');
  const isCooking=/요리|재료/.test(article.category);
  assert.equal($('[data-cooking-food-rail]').length,Number(isCooking),'One lower food rail per cooking guide only: '+article.slug);
  if(isCooking)assert(html.indexOf('data-cooking-food-rail')>html.indexOf('id="prep-cooking"'),'Food recommendations follow cooking instructions');
  assert.equal($('meta[name=description]').attr('content'), article.description);
  const canonical = 'https://mwohaji.kr' + route;
  assert.equal($('link[rel=canonical]').attr('href'), canonical);
  const schemas = $('script[type="application/ld+json"]').toArray().flatMap(node => JSON.parse($(node).text()));
  const schema = schemas.find(value => value['@type'] === 'Article');
  if(article.recipe){
    const recipe=schemas.find(value=>value['@type']==='Recipe');
    assert(recipe,'Recipe data is required for '+article.slug);
    assert.deepEqual(recipe.recipeIngredient,article.recipe.ingredients);
    assert.deepEqual(recipe.recipeInstructions.map(step=>step.text),article.recipe.steps.map(step=>step.text));
  }
  const breadcrumb = schemas.find(value => value['@type'] === 'BreadcrumbList');
  assert(schema && breadcrumb, 'Article and breadcrumb must be present');
  assert.equal(schema.headline, article.title);
  assert.equal(schema.mainEntityOfPage['@id'], canonical);
  assert(Number.isFinite(Date.parse(schema.datePublished)) && Number.isFinite(Date.parse(schema.dateModified)));
  assert.equal(breadcrumb.itemListElement.at(-1).item, canonical);
  assert.equal(breadcrumb.itemListElement.at(-1).name, article.title);
  assert.equal($('meta[name="google-adsense-account"],script[src*="adsbygoogle"]').length, 0);
  const links = $('a[data-affiliate-provider=coupang]').toArray();
  assert.equal($('.prep-article a[data-affiliate-provider=coupang]').toArray().filter(n=>/쿠팡/.test($(n).text()+' '+($(n).attr('aria-label')||''))).length,0,'Keep brand in disclosure outside the action');
  const items=prepGuideItems(article,store.articles);
  assert(items.length > 0,'Every published guide must expose its actual materials or products');
  assert(!$('.prep-link-pending').length,'No visible preparation item may remain unlinked');
  assert(!html.includes('이 활동에 어울리는 준비물')&&!html.includes('직접 준비할 재료')&&!html.includes('완성 요리 장면'),'Awkward stock copy must be removed');
  assert(!$('meta[name=robots]').attr('content')?.includes('noindex'));
  for (const item of items) {
    if (!reviewedPrepAffiliate(item)) continue;
    const matching = links.filter(node => $(node).attr('href') === item.affiliate.url);
    assert(matching.length > 0, 'Reviewed original destination must render without rewriting');
    assert(matching.every(node => /sponsored/.test($(node).attr('rel')) && $(node).attr('target') === '_blank'));
    destinations++;
  }
  if (notes[article.slug]) {
    const note=notes[article.slug], featured=items.find(item=>item.label===note.ingredient);
    assert.equal($('.prep-cover-caption').length,0);
    assert.equal($('.prep-cover>img').length,1);
    assert.equal($('.cook-start').length,1);
    assert.match($('.cook-price').text(),/가격·옵션 확인하기/);
    assert.match($('.prep-affiliate-disclosure').text(),/쿠팡 파트너스/);
    assert.equal($('.cook-pick').attr('href'),reviewedPrepAffiliate(featured).url);
    assert.equal($('.cook-pick img').attr('src'),featured.affiliate.image);
    assert(fs.existsSync('public'+featured.affiliate.image));
    assert.equal($('.cook-amount').text(),note.amount);
    assert($('.cook-brief').text().includes(note.tip));
    imageChecks++;
  }
  if (items.length) {
    const rows=$('.prep-simple-items>li').toArray();
    assert.equal(rows.length,items.length,'Every ingredient has one compact purchase row');
    assert.equal($('.prep-photo-tags,.prep-product-pop,.prep-affiliate-product,#prep-checklist img,#prep-checklist small').length,0,'Keep compact ingredient rows without product images or options');
    assert.equal($('#prep-checklist input[type=checkbox]').length,items.length,'Every ingredient can be marked as already at home');
    rows.forEach((row,index)=>{assert.equal($(row).find('.prep-have strong').text(),items[index].label);const product=reviewedPrepAffiliate(items[index]);const link=$(row).find('a.prep-order');const nameLink=$(row).find('.prep-ingredient-link');assert.equal(nameLink.attr('href'),product?.url);assert.equal(link.length,Number(Boolean(product)));if(product){assert(link.attr('href') === product.url, 'Original reviewed URL is preserved');assert.match(link.text(),/가격 보기/);const pack=prepPackLabel(product.productName);assert.equal($(row).find('.prep-buy-option>span').text(),pack?'판매 포장 · '+pack:'');}});
    assert($('a[href="#prep-checklist"]').length > 0, 'Ingredient shortcut must exist');
    assert(html.indexOf('id="prep-checklist"') < html.indexOf('id="prep-cooking"'), 'Ingredients precede cooking');
  }
  if (article.slug === 'autumn-flower-crab-soup-ingredient-checklist') {
    assert($('.prep-simple-items>li').first().find('.prep-have strong').text().includes('꽃게'),'Crab remains the first ingredient');
    assert($('.prep-simple-items>li').first().find('a.prep-order[data-affiliate-placement=prep_checklist]').length===1,'Crab has a reviewed purchase route');
  }
  pages++;
}
for (const file of fs.readdirSync('public/prep-products').filter(name => name.endsWith('.webp'))) {
  const response = await fetch(new URL('/prep-products/' + file, base));
  assert.equal(response.status, 200);
  assert(response.headers.get('content-type')?.includes('image/webp'));
  imageChecks++;
}
const ads = await fetch(new URL('/ads.txt', base));
assert.equal(ads.status, 200);
assert(!/google\.com,|pub-\d/.test(await ads.text()));
const sitemap = await fetch(new URL('/sitemap.xml', base));
assert.equal(sitemap.status, 200);
const sitemapBody = await sitemap.text();
assert(/weekend-prep/.test(sitemapBody), 'Preparation sitemap must remain discoverable');
for(const article of store.articles.filter(a=>a.status==='published'))assert(sitemapBody.includes('https://mwohaji.kr/weekend-prep/'+article.slug),'Every original guide remains in the sitemap');
console.log(JSON.stringify({passed: true, pages, reviewedDestinations: destinations, productImages: imageChecks, articleAndBreadcrumb: true, adsenseRemoved: true, affiliateDestinationsFollowed: 0}));
