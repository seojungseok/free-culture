import {generateKeyPairSync,sign} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeTossVerifier} from '../lib/toss-report-auth.mjs';
test('report accepts only a short-lived signature for this report and rejects replays',()=>{
 const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:3072});
 const auth=makeTossVerifier(publicKey.export({type:'spki',format:'der'}).toString('base64'));
 const at=Date.now(),nonce='a'.repeat(32);
 const signature=sign('RSA-SHA256',Buffer.from('mwohaji.kr/toss-summary/v1|'+at+'|'+nonce),privateKey).toString('base64');
 const proof={at,nonce,signature};
 for(const invalid of [null,{},0,{...proof,at:at-1},{...proof,nonce:'b'.repeat(32)},{...proof,signature:''},{...proof,signature:'A'.repeat(512)}])assert.equal(auth(invalid,at),false);
 assert.equal(auth(proof,at+76000),false);
 assert.equal(auth(proof,at-76000),false);
 assert.equal(auth(proof,at),true);
 assert.equal(auth(proof,at),false);
});
