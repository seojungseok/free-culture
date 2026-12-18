export type Food={id:string;name:string;image:string;url:string;checkedAt:string;art:string};
export const disclosure='[광고] 쿠팡 파트너스 활동의 일환으로 일정액의 수수료를 제공받습니다.';
export const productImage=(id:string)=>`/api/affiliate/coupang-image/${encodeURIComponent(id)}`;
export function approved(food:Food,now:number){
 if(!food||typeof food.id!=='string'||typeof food.name!=='string')return false;
 const checked=Date.parse(food.checkedAt);
 try{const link=new URL(food.url);return Number.isFinite(checked)&&checked<=now&&now-checked<7*86400000&&link.protocol==='https:'&&['link.coupang.com','coupa.ng'].includes(link.hostname)&&/^\d{1,20}$/.test(food.id)&&food.image===productImage(food.id)&&!!food.name;}catch{return false;}
}
