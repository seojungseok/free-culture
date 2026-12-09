import {winterOffers} from '../scripts/sharelink/winter-market-catalog.mjs';
import {currentProducts,freshnessMs} from './sharelink-policy.mjs';
export {winterOffers};

export function selectWinterOffers(feed,now){
 const checked=Date.parse(feed?.checkedAt);
 const fresh=now>0&&checked<=now&&now-checked<freshnessMs&&feed?.products?.length;
 const live=new Map(currentProducts(feed,now).map(p=>[p.id,p]));
 const offers=[];
 for(const ad of winterOffers){
  const p=live.get(ad.id);
  // Keep reviewed links during hydration and outages, but never carry over a price.
  if(!fresh){
   const previous=feed?.products?.find?.(item=>item.id===ad.id);
   if(previous&&(previous.isSoldOut||previous.name!==ad.name||previous.image!==ad.image||
      (previous.endAt&&Date.parse(previous.endAt)<=now)))continue;
   offers.push({...ad,href:ad.reviewedHref,price:null,endAt:undefined});
   continue;
  }
  if(!p||p.isSoldOut||p.name!==ad.name||p.image!==ad.image||!Number.isSafeInteger(p.price)||p.price<=0||
     !/^https:\/\/toss\.shopping\/_m\/[\w-]+$/.test(p.links?.home))continue;
  offers.push({...ad,href:p.links.home,price:p.price,endAt:p.endAt});
 }
 return offers;
}
