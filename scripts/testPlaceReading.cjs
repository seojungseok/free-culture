const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
function load(path){
 const exports={};
 const output=ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}});
 new Function('exports',output.outputText)(exports);
 return exports;
}
const {placeReading,placeArticleHeadings}=load('lib/placeReading.ts');
const {AUTUMN_ARTICLE_OVERRIDES}=load('data/autumnArticleOverrides.ts');
const articles=require('../data/place-articles.json').articles;
const details=require('../data/place-details.json').details;
const overviews=require('../data/place-overviews.json');
const dupes=require('../data/camping-dupe-ids.json').ids;
const compact=s=>s.replace(/\s+/g,'');
let articlesCount=0,sections=0,ordinary=0,basic=0,custom=0;
for(const {id,title} of require('../data/places.json').spots){
 if(dupes[id]!==undefined||id==='3353336')continue;
 const article={...articles[id],...AUTUMN_ARTICLE_OVERRIDES[id]};
 if(article.status==='published'&&article.qualityAudit?.priority!=='high'){
   assert.ok(article.content.includes("##"),id);
   const edited=placeArticleHeadings(article.content,title);
   const body=source=>source.replace(/^## .+$/gm,"");
   assert.equal(body(edited),body(article.content),id);
   articlesCount++;continue;
 }
 const text=(details[id]?.overview||overviews[id]||'').replace(/<br\s*\/?>/gi,' ').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
 if(!text){basic++;continue}
 if(id==='126747'){custom++;continue}
 const {lead,groups}=placeReading(text,title);
 assert.ok(groups.length && groups.every(g=>g.heading && g.paragraphs.length && g.paragraphs.every(Boolean)),id);
 assert.equal(compact([lead,...groups.flatMap(g=>g.paragraphs)].join('')),compact(text),id);
 assert.equal(new Set(groups.map(g=>g.heading)).size,groups.length,id);
 ordinary++;sections+=groups.length;
}
console.log({articlesCount,ordinary,custom,basic,sections,total:articlesCount+ordinary+custom+basic});
