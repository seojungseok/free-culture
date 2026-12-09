import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {withClient} from './client.mjs';
test('a requested shutdown releases its own lock only, without requesting a product',async()=>{
 const stateDir=fs.mkdtempSync(path.join(os.tmpdir(),'sharelink-shutdown-'));
 const lock=path.join(stateDir,'operation.lock'),controller=new AbortController();
 controller.abort();
 const options={stateDir,signal:controller.signal,fetchImpl:()=>assert.fail('unexpected request')};
 await assert.rejects(withClient(()=>assert.fail('unexpected request'),options),{name:'AbortError'});
 assert.equal(fs.existsSync(lock),false);
 fs.writeFileSync(lock,'another-owner');
 await assert.rejects(withClient(()=>{},options),/already running/);
 assert.equal(fs.readFileSync(lock,'utf8'),'another-owner');
 fs.unlinkSync(lock);fs.rmdirSync(stateDir);
});
