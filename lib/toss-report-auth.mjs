import {createPublicKey,verify} from 'node:crypto';
const durationMs=75000;
export function makeTossVerifier(spki){
 const key=createPublicKey({key:Buffer.from(spki,'base64'),format:'der',type:'spki'});
 const used=new Map();
 return (proof,now=Date.now())=>{
  if(!proof||!Number.isSafeInteger(proof.at)||Math.abs(proof.at-now)>durationMs||
   typeof proof.nonce!=='string'||!/^[a-f0-9]{32}$/.test(proof.nonce)||
   typeof proof.signature!=='string'||!/^[A-Za-z0-9+/]{512}$/.test(proof.signature))return false;
  for(const [id,expiry] of used)if(expiry<now)used.delete(id);
  if(used.has(proof.nonce)||used.size>=120)return false;
  const message='mwohaji.kr/toss-summary/v1|'+proof.at+'|'+proof.nonce;
  if(!verify('RSA-SHA256',Buffer.from(message),key,Buffer.from(proof.signature,'base64')))return false;
  used.set(proof.nonce,proof.at+durationMs);
  return true;
 };
}
