import {constants} from 'node:fs';
import {lstat,open} from 'node:fs/promises';
import path from 'node:path';
import {normalizeAffiliateEvent} from './affiliate-events.mjs';

const DAY=86_400_000, KST=9*3_600_000;
const MAX_GROUPS=25_000, MAX_LINE=4096;
// The public receiver stops appending after crossing 8 MiB with one final event.
const MAX_FILE=8*1024*1024+MAX_LINE;
const iso=ms=>new Date(ms).toISOString();
const day=ms=>iso(ms).slice(0,10);
const kstDay=ms=>day(ms+KST);
const utcStart=ms=>Math.floor(ms/DAY)*DAY;
const timePattern=/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;

function parseTime(value){
  if(typeof value!=='string'||!timePattern.test(value))return NaN;
  const date=value.slice(0,10), midnight=Date.parse(date+'T00:00:00Z');
  // Date.parse alone normalizes dates such as February 30.
  return Number.isFinite(midnight)&&day(midnight)===date?Date.parse(value):NaN;
}

function sorted(groups){
  const compare=(a,b)=>a<b?-1:a>b?1:0;
  return [...groups.values()].sort((a,b)=>compare(a.date,b.date)||compare(a.placement,b.placement)||
    compare(a.page,b.page)||(a.productId??0)-(b.productId??0));
}

// Keep at most one bounded partial line, including when a corrupt file has no newlines.
async function readLines(handle,size,consume){
  if(!size)return;
  const stream=handle.createReadStream({encoding:'utf8',autoClose:false,start:0,end:Math.min(size,MAX_FILE)-1});
  let tail='',skip=false,oversize=false;
  for await(const chunk of stream){
    const parts=chunk.split('\n');
    for(let i=0;i<parts.length;i++){
      if(!skip){
        if(tail.length+parts[i].length>MAX_LINE){skip=true;oversize=true;}
        else tail+=parts[i];
      }
      if(i<parts.length-1){
        if(!skip&&tail)consume(tail);
        tail='';skip=false;
      }
    }
  }
  if(!skip&&tail&&size<=MAX_FILE)consume(tail);
  return oversize||size>MAX_FILE;
}

/**
 * Read only the UTC files overlapping the last 62 Korean calendar days.
 * daysWithFiles is file coverage, not proof of uninterrupted collection.
 * Home theme navigation stays separate from outgoing product metrics.
 */
export async function tossClickSummary(dir,now=Date.now()){
  const start=utcStart(now+KST)-KST-61*DAY;
  const groups=new Map(),internal=new Map(),daysWithFiles=new Set();
  let first=Infinity,last=-Infinity,truncated=false;

  function consume(line){
    let raw;
    try{raw=JSON.parse(line);}catch{return;}
    const event=normalizeAffiliateEvent(raw);
    if(!event||event.provider!=='toss'||event.page.startsWith('//'))return;
    const {event:type,placement,page,productId}=event;
    const theme=placement==='home_theme_hero'||placement==='home_theme_nav';
    const navigation=type==='collection_impression'||type==='collection_click';
    if(navigation&&!theme&&placement!=='home_seasonal_hero')return;
    if(!navigation&&type!=='affiliate_click'&&type!=='affiliate_impression')return;
    // A theme tile always opens an internal list, even in older affiliate_* logs.
    const collection=theme||navigation;
    const at=parseTime(raw.at);
    if(!Number.isFinite(at)||at<start||at>now)return;
    const date=kstDay(at),target=collection?internal:groups;
    const key=JSON.stringify([date,placement,page,productId]);
    let row=target.get(key);
    if(!row){
      if(groups.size+internal.size>=MAX_GROUPS){truncated=true;return;}
      row={date,placement,page,...(productId!==undefined?{productId}:{}),impressions:0,clicks:0};
      target.set(key,row);
    }
    if(type==='affiliate_click'||type==='collection_click')row.clicks++;
    else row.impressions++;
    if(!collection){first=Math.min(first,at);last=Math.max(last,at);}
  }

  // Avoid unbounded directory listings. Newest files take priority if cardinality is excessive.
  for(let utc=utcStart(now);utc>=utcStart(start);utc-=DAY){
    const file=path.join(dir,day(utc)+'.jsonl');
    let handle;
    try{
      if(!(await lstat(file)).isFile())continue;
      handle=await open(file,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
    }catch(error){
      if(error.code==='ENOENT'||error.code==='ELOOP')continue;
      throw error;
    }
    try{
      const stat=await handle.stat();
      if(!stat.isFile())continue;
      daysWithFiles.add(kstDay(Math.max(start,utc)));
      daysWithFiles.add(kstDay(Math.min(now,utc+DAY-1)));
      if(await readLines(handle,stat.size,consume))truncated=true;
    }finally{await handle.close();}
  }
  return {
    generatedAt:iso(now),from:kstDay(start),to:kstDay(now),daysWithFiles:[...daysWithFiles].sort(),
    firstAt:Number.isFinite(first)?iso(first):null,lastAt:Number.isFinite(last)?iso(last):null,
    rows:sorted(groups),internalRows:sorted(internal),truncated,
  };
}
