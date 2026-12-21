// Offline planning only. No search directives, ad calls, or merchant requests.
import fs from 'node:fs';
import {load} from 'cheerio';
const read=name=>JSON.parse(fs.readFileSync('data/'+name+'.json','utf8'));
const $=load(fs.readFileSync(process.argv[2],'utf8'),{xml:true});
const paths=new Set($('loc').toArray().map(el=>new URL($(el).text()).pathname));
if(!paths.has('/')||!paths.has('/weekend'))throw Error('Expected site sitemap');
const overviews=read('place-overviews'), articles=read('place-articles').articles;
const places=read('place-intro').intro, food=read('restaurant-intro').intro;
const usable=v=>typeof v==='string'&&!!v.trim()&&!/^(0|null|undefined|정보\s*없음|미상|확인\s*필요|미기재|미제공|해당\s*정보\s*없음|없음|-|문의|전화문의|업체문의|홈페이지 참조)[.!]?$/i.test(v.trim());
const length=v=>(v||'').replace(/<[^>]*>|&nbsp;|\s/g,'').length;
const candidates=new Map();
function add(path,reason){if(paths.has(path))candidates.set(path,reason);}
for(const r of read('restaurants').restaurants){
 const f=food[r.id]||{};
 if(usable(r.addr)&&usable(r.image)&&usable(f.usetime)&&[f.firstmenu,f.treatmenu].some(usable)&&[f.restdate,f.parking].some(usable)&&length(overviews[r.id])>=100)
  add('/food/spot/'+r.id,'food');
}
for(const s of read('places').spots){
 const a=articles[s.id],v=places[s.id]||{};
 if(!usable(s.addr)||!usable(s.image)||a?.qualityAudit?.priority==='high')continue;
 const n=[v.usetime,v.parking,v.fee,v.restdate,v.expguide,v.pet,v.babycarriage].filter(usable).length;
 const size=length(overviews[s.id]);
 if((a?.status==='published'&&a.content?.length>=300)||(n>=2&&size>=250)||(n>=3&&size>=100))
  add('/places/spot/'+s.id,'place');
}
for(const c of read('camping').camps){
 if(c.listed===false||c.operationStatus==='휴장')continue;
 if(usable(c.addr)&&usable(c.image)&&usable(c.operPd)&&c.types.length&&Object.values(c.facilities).filter(Boolean).length>=3&&[c.resve,c.homepage,c.petRaw].filter(usable).length>=2)
  add('/camping/'+c.id,'camp');
}
for(const p of Object.values(read('accessible-travel').places)){
 const facts=new Set(Object.values(p.facts||{}).filter(usable));
 if(usable(p.address)&&usable(p.image)&&facts.size>=3&&length([...facts].join(''))>=55)add('/accessible-travel/'+p.id,'access');
}
for(const path of paths){
 if(/^\/(weekend-prep|winter-travel|playgrounds|ski-stays\/guides|city-tour|course\/c)\/[^/]+$/.test(path))add(path,'guide');
 if(/^\/experiences\/(rural|family|science)\/[^/]+$/.test(path)&&!path.includes('/region'))add(path,'programme');
 if(/^\/(region|food|places|camping\/region)\/[^/]+$/.test(path)||['/','/weekend','/places','/events','/food','/camping','/experiences'].includes(path))add(path,'hub');
}
const counts={};
for(const reason of candidates.values())counts[reason]=(counts[reason]||0)+1;
console.log(JSON.stringify({uniqueURLs:paths.size,reviewOnly:candidates.size,counts}));
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(Object.fromEntries(candidates),null,2));
