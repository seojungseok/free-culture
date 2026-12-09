import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {tossClickSummary} from '../lib/toss-click-summary.mjs';

const now=Date.parse('2026-12-09T08:00:00Z');
const at='2026-12-09T01:02:03Z';
const event={at,event:'affiliate_click',provider:'toss',placement:'home_product_hero',page:'/',productId:25};
const line=(patch={})=>JSON.stringify({...event,...patch});
async function fixture(t){
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'toss-summary-'));
  t.after(async()=>{
    assert.equal(path.dirname(dir),path.resolve(os.tmpdir()));
    assert.ok(path.basename(dir).startsWith('toss-summary-'));
    await fs.rm(dir,{recursive:true,force:true});
  });
  const write=(date,lines)=>fs.writeFile(path.join(dir,date+'.jsonl'),lines.join('\n'));
  return {dir,write};
}

test('empty or absent event directory has no claimed coverage and never gets created',async t=>{
  const {dir}=await fixture(t);
  const absent=path.join(dir,'absent');
  for(const location of [dir,absent])assert.deepEqual(await tossClickSummary(location,now),{
    generatedAt:'2026-12-09T08:00:00.000Z',from:'2026-10-09',to:'2026-12-09',daysWithFiles:[],
    firstAt:null,lastAt:null,rows:[],internalRows:[],truncated:false,
  });
  await assert.rejects(fs.stat(absent),{code:'ENOENT'});
});

test('KST boundaries include the previous UTC partition but exclude future events and unrelated files',async t=>{
  const {dir,write}=await fixture(t);
  await write('2026-10-07',[line()]);
  await write('2026-10-08',[line({at:'2026-10-08T14:59:59.999Z'}),line({at:'2026-10-08T15:00:00Z'})]);
  await write('2026-12-08',[line({at:'2026-12-08T14:59:59.999Z'}),line({at:'2026-12-09T00:00:00+09:00',event:'affiliate_impression'})]);
  await write('2026-12-09',[line({at:'2026-12-09T08:00:00Z'}),line({at:'2026-12-09T08:00:00.001Z'})]);
  await write('2026-12-10',[line()]);
  await write('2026-12-08-copy',[line()]);
  await fs.mkdir(path.join(dir,'2026-12-03.jsonl'));
  const summary=await tossClickSummary(dir,now);
  assert.deepEqual(summary.daysWithFiles,['2026-10-09','2026-12-08','2026-12-09']);
  assert.equal(summary.firstAt,'2026-10-08T15:00:00.000Z');
  assert.equal(summary.lastAt,'2026-12-09T08:00:00.000Z');
  assert.deepEqual(summary.rows.map(r=>[r.date,r.impressions,r.clicks]),[
    ['2026-10-09',0,1],['2026-12-08',0,1],['2026-12-09',1,1],
  ]);
  const late=await tossClickSummary(dir,Date.parse('2026-12-08T15:01:00Z'));
  assert.equal(late.to,'2026-12-09');
  assert.equal(late.lastAt,'2026-12-08T15:00:00.000Z');
});

test('only approved anonymous Toss dimensions survive parsing and repeated clicks remain events',async t=>{
  const {dir,write}=await fixture(t);
  const valid=line({email:'discard-me',ip:'discard-me',userAgent:'discard-me',session:'discard-me'});
  const lines=[valid,line(),line({event:'affiliate_impression'}),'','null','{}','{incomplete',
    ...[{provider:'stay'},{provider:'coupang'},{provider:'waug'},{event:'affiliate_save'},{event:'purchase'},
      {placement:'not-a-placement'},{page:'/?q=discard-me'},{page:'//example'},{productId:-2},
      {at:'2026-11-31T00:00:00Z'},{at:'2026-12-09T01:00:00'},{at:0},{at:'invalid'}].map(line)];
  await write('2026-12-09',lines);
  const summary=await tossClickSummary(dir,now);
  assert.deepEqual(summary.rows,[{date:'2026-12-09',placement:'home_product_hero',page:'/',productId:25,impressions:1,clicks:2}]);
  assert.ok(!JSON.stringify(summary).includes('discard-me'));
  assert.equal(summary.truncated,false);
  assert.equal(await fs.readFile(path.join(dir,'2026-12-09.jsonl'),'utf8'),lines.join('\n'));
});

test('legacy collection navigation never changes outbound totals or their time ranges',async t=>{
  const {dir,write}=await fixture(t);
  const internal={placement:'home_seasonal_hero',productId:undefined};
  const navigation=[line({...internal,event:'collection_click'}),line({...internal,event:'collection_impression'}),line({event:'collection_click'})];
  await write('2026-12-09',navigation);
  const summary=await tossClickSummary(dir,now);
  assert.deepEqual(summary.rows,[]);
  assert.deepEqual(summary.internalRows,[{date:'2026-12-09',placement:internal.placement,page:'/',impressions:1,clicks:1}]);
  assert.equal(summary.firstAt,null);
  assert.equal(summary.lastAt,null);
  await write('2026-12-09',[...navigation,line(internal)]);
  const mixed=await tossClickSummary(dir,now);
  assert.equal(mixed.rows[0].clicks,1);
  assert.equal(mixed.rows[0].impressions,0);
  assert.deepEqual(mixed.internalRows,summary.internalRows);
});

test('theme entry points stay internal and clicks inside the product list remain outbound',async t=>{
  const {dir,write}=await fixture(t);
  const entries=['home_theme_hero','home_theme_nav'];
  const products=['seasonal_from_hero','seasonal_from_nav','seasonal_product_list'];
  const navigation=entries.flatMap((placement,i)=>['collection_click','collection_impression'].map(event=>
    line({placement,event,productId:900001+i,at:'2026-12-09T00:00:00Z'})));
  const outgoing=products.flatMap(placement=>[25,3,undefined].flatMap(productId=>
    ['affiliate_click','affiliate_impression'].map(event=>line({placement,event,productId,page:'/shopping/winter-warmers'}))));
  await write('2026-12-09',[...navigation,...outgoing.reverse(),line({placement:'home_theme_nav',event:'affiliate_save'})]);
  const {rows,internalRows,firstAt}=await tossClickSummary(dir,now);
  assert.deepEqual(rows.map(r=>[r.placement,r.productId]),products.flatMap(p=>[[p,undefined],[p,3],[p,25]]));
  assert.ok(rows.every(r=>r.clicks===1&&r.impressions===1));
  assert.equal(firstAt,'2026-12-09T01:02:03.000Z');
  assert.deepEqual(internalRows,entries.map((placement,i)=>({
    date:'2026-12-09',placement,page:'/',productId:900001+i,impressions:1,clicks:1,
  })));
});

test('older affiliate labels on theme tiles cannot inflate outbound totals',async t=>{
  const {dir,write}=await fixture(t);
  await write('2026-12-09',[line({placement:'home_theme_hero'}),line({placement:'home_theme_nav',event:'affiliate_impression'})]);
  const {rows,internalRows,firstAt,lastAt}=await tossClickSummary(dir,now);
  assert.deepEqual(rows,[]);
  assert.deepEqual(internalRows.map(r=>[r.placement,r.clicks,r.impressions]),[['home_theme_hero',1,0],['home_theme_nav',0,1]]);
  assert.equal(firstAt,null);
  assert.equal(lastAt,null);
});

test('corrupt long records cannot swallow valid rows, and an empty UTC file indicates partial day coverage',async t=>{
  const {dir,write}=await fixture(t);
  await write('2026-12-04',[]);
  await write('2026-12-09',[line(),'x'.repeat(150_000),line({event:'affiliate_impression'})]);
  const summary=await tossClickSummary(dir,now);
  assert.equal(summary.truncated,true);
  assert.deepEqual(summary.daysWithFiles,['2026-12-04','2026-12-05','2026-12-09']);
  assert.equal(summary.rows[0].impressions,1);
  assert.equal(summary.rows[0].clicks,1);
});

test('date-named symlinks or Windows directory junctions are not read',async t=>{
  const {dir,write}=await fixture(t);
  await write('outside',[line()]);
  try{await fs.symlink(path.join(dir,'outside.jsonl'),path.join(dir,'2026-12-09.jsonl'),'file');}
  catch(error){
    if(process.platform!=='win32'||error.code!=='EPERM')throw error;
    const target=path.join(dir,'unrelated');
    await fs.mkdir(target);
    try{await fs.symlink(target,path.join(dir,'2026-12-09.jsonl'),'junction');}
    catch(failure){
      if(failure.code!=='EPERM')throw failure;
      return t.skip('This Windows sandbox blocks symlinks and junctions');
    }
  }
  const summary=await tossClickSummary(dir,now);
  assert.deepEqual(summary.daysWithFiles,[]);
  assert.deepEqual(summary.rows,[]);
});

test('reading a file larger than the receiver limit does not include records past the cap',async t=>{
  const {dir,write}=await fixture(t);
  await write('2026-12-09',[line(),(' '.repeat(1023)+'\n').repeat(8200),line()]);
  const summary=await tossClickSummary(dir,now);
  assert.equal(summary.truncated,true);
  assert.equal(summary.rows[0].clicks,1);
});

test('a high-cardinality log is bounded, marked incomplete, and still increments known groups',async t=>{
  const {dir,write}=await fixture(t);
  const lines=Array.from({length:65_001},(_,i)=>line({productId:i+1}));
  await write('2026-12-09',lines.slice(0,35_000));
  await write('2026-12-08',[...lines.slice(35_000).map(raw=>raw.replace(at,'2026-12-08T01:02:03Z')),line({at:'2026-12-08T01:02:03Z',productId:35001})]);
  const summary=await tossClickSummary(dir,now);
  assert.equal(summary.rows.length,65_000);
  assert.equal(summary.truncated,true);
  assert.equal(summary.rows.find(row=>row.productId===35001).clicks,2);
});
