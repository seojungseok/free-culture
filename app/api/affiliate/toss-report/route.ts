import path from 'node:path';
import fs from 'node:fs';
import {makeTossVerifier} from '@/lib/toss-report-auth.mjs';
import {tossClickSummary} from '@/lib/toss-click-summary.mjs';
import publicKey from '@/data/toss-report-public.json';
import {readTossFeed} from '@/lib/sharelink';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const authorize=makeTossVerifier(publicKey.spki);
const headers={'Cache-Control':'private, no-store, max-age=0','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'};
const reject=()=>new Response(null,{status:403,headers});
type Row={page:string;productId?:number};
type Named={id?:string|number;slug?:string;name?:string;title?:string};
function labels(rows:Row[]){
 const pages=new Set(rows.map(r=>r.page)),ids=new Set(rows.map(r=>r.productId));
 const titles:Record<string,string>={},products:Record<string,string>={};
 function read(file:string){
  try{return JSON.parse(fs.readFileSync(path.join(process.cwd(),'data',file+'.json'),'utf8'));}catch{return null;}
 }
 function addPages(prefix:string,items:Named[]|null){
  if(!Array.isArray(items))return;
  for(const item of items){
   const page=prefix+(item.slug||item.id);
   if(pages.has(page)&&(item.title||item.name))titles[page]=String(item.title||item.name).slice(0,100);
  }
 }
 const catalogue=read('seasonal-shopping');
 const addProducts=(items:Named[])=>{for(const p of items)if(p.name&&ids.has(Number(p.id)))products[String(p.id)]=p.name.slice(0,120);};
 addProducts(read('home-food-links')||[]);
 addProducts(catalogue?.reviewedProducts||[]);
 addProducts(read('sharelink-editorial')?.products||[]);
 addProducts(readTossFeed().products);
 addPages('/shopping/',catalogue?.collections);
 if(pages.has('/'))titles['/']='홈';
 const has=(prefix:string)=>[...pages].some(page=>page.startsWith(prefix));
 if(has('/event/')){
  addPages('/event/',read('events')?.events);
  if([...pages].some(p=>p.startsWith('/event/')&&!titles[p]))addPages('/event/',read('events-archive')?.events);
 }
 if(has('/food/spot/'))addPages('/food/spot/',read('restaurants')?.restaurants);
 if(has('/camping/'))addPages('/camping/',read('camping')?.camps);
 if(has('/places/spot/'))addPages('/places/spot/',read('places')?.spots);
 if(has('/weekend-prep/'))addPages('/weekend-prep/',read('weekend-prep')?.articles?.filter((a:{status:string})=>a.status==='published'));
 if(has('/ski-stays/'))for(const [slug,value] of Object.entries(read('ski-stories')||{}))addPages('/ski-stays/',[{slug,title:(value as Named).title}]);
 if(has('/winter-travel/'))for(const name of ['winter-courses','winter-overnight-courses','winter-metropolitan-daytrips','winter-metropolitan-overnights','winter-gangwon-daytrips']){
  addPages('/winter-travel/',read(name)?.courses?.filter((c:{status?:string})=>c.status==='published'));
 }
 return {titles,products};
}
let pending:Promise<unknown>|undefined;
async function readSummary(){
 const dir=process.env.AFFILIATE_EVENTS_DIR||path.join(process.cwd(),'.cache/affiliate-events');
 const summary=await tossClickSummary(dir);
 return {...summary,...labels(summary.rows)};
}
export async function POST(req:Request){
 const length=Number(req.headers.get('content-length'));
 if(length<=0||length>1200||!Number.isInteger(length)||!req.headers.get('content-type')?.startsWith('application/json'))return reject();
 try{
  const body=await req.text();
  if(body.length>1200||!authorize(JSON.parse(body)))return reject();
 }catch{return reject();}
 try{
  pending??=readSummary().finally(()=>{pending=undefined;});
  return Response.json(await pending,{headers});
 }catch{return new Response(null,{status:503,headers});}
}
