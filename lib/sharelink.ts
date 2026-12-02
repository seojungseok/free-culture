import fs from 'node:fs';
import path from 'node:path';
import initialFoodStock from '@/data/home-food-stock.json';
import {currentProducts} from './sharelink-policy.mjs';
export type TossProduct={id:number;topic:string;homeFeature?:boolean;headline:string;reason:string;caution:string;name:string;image:string;imageNote?:string;option?:string;price:number;priceLabel?:string;discountRate?:number;links:Record<string,string>;endAt?:string};
type FoodStock={checkedAt:string;prices:Record<string,number>};
export type TossFeed={foodStock?:FoodStock;version:number;checkedAt:string;winterCampaignVersion?:string;seasonalCampaignVersion?:number;products:TossProduct[]};
export function readTossFeed():TossFeed {
 let foodStock:FoodStock=initialFoodStock;
 try {
  const stockPath=process.env.TOSS_SHARELINK_PUBLIC_FILE;
  if(stockPath){
   const stock=JSON.parse(fs.readFileSync(path.join(path.dirname(stockPath),'home-food-stock.json'),'utf8'));
   if(Date.parse(stock.checkedAt)>=Date.parse(foodStock.checkedAt)&&Date.parse(stock.checkedAt)<=Date.now()&&stock.prices&&typeof stock.prices==='object'&&!Array.isArray(stock.prices))foodStock=stock;
  }
 }catch{/* The first deployment uses the reviewed catalog snapshot. */}
 try {
  const file=process.env.TOSS_SHARELINK_PUBLIC_FILE||path.join(process.cwd(),'data/sharelink-editorial.json');
  const bundledPath=path.join(process.cwd(),'data/sharelink-editorial.json');
  let feed=JSON.parse(fs.readFileSync(bundledPath,'utf8')) as TossFeed;
  if(file!==bundledPath){
   try{
    const runtime=JSON.parse(fs.readFileSync(file,'utf8')) as TossFeed;
    if(runtime.version===1&&Array.isArray(runtime.products)&&Date.parse(runtime.checkedAt)>=Date.parse(feed.checkedAt)&&Date.parse(runtime.checkedAt)<=Date.now())feed=runtime;
   }catch{/* Use the verified bundled feed until the hourly collector succeeds. */}
  }
  if(feed.version!==1||!Array.isArray(feed.products)||!Number.isFinite(Date.parse(feed.checkedAt)))throw new Error('invalid');
  return {foodStock,version:1,checkedAt:feed.checkedAt,...(typeof feed.winterCampaignVersion==='string'?{winterCampaignVersion:feed.winterCampaignVersion}:{}),...(Number.isInteger(feed.seasonalCampaignVersion)?{seasonalCampaignVersion:feed.seasonalCampaignVersion}:{}),products:currentProducts(feed).filter(p=>Number.isInteger(p.id)&&p.name&&p.image?.startsWith('https://')&&Number.isFinite(p.price)&&p.price>=0&&p.links&&Object.values(p.links).every(l=>l.startsWith('https://')))};
 }catch{return {foodStock,version:1,checkedAt:'',products:[]};}
}
