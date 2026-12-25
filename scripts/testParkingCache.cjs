const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
function load(path,requireFn){const m={exports:{}};new Function('exports','module','require',ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(m.exports,m,requireFn);return m.exports;}
const rules=load('lib/parkingRules.ts',require),cache=new Map();let calls=0,cacheSeconds=0;
const originalFetch=global.fetch;
global.fetch=async()=>{calls++;return {ok:true,json:async()=>({resultCode:'0',PrkRealtimeInfo:[{prk_center_id:'11111-11191-00001-00-1',prk_plce_nm:'A',prk_plce_adres:'B',prk_plce_entrc_la:'37',prk_plce_entrc_lo:'127',pkfc_Available_ParkingLots_total:'3',pkfc_ParkingLots_total:'40'},{prk_center_id:'11111-11191-00002-00-1',pkfc_Available_ParkingLots_total:'0',pkfc_ParkingLots_total:'20'}]})};};
process.env.PARKING_API_KEY='test-only-placeholder';
const lot={id:'11111-11191-00001-00-1',realtimePage:1,spaces:41,name:'A',address:'B',lat:37,lon:127};
const moduleUnderTest=load('lib/parkingRealtime.ts',name=>name==='server-only'?{}:name==='./parkingRules'?rules:name==='./parking'?{parkingSnapshot:{collectedAt:new Date().toISOString(),realtimePages:[1,2],lots:[lot,{id:'11111-11191-00002-00-1',realtimePage:1},{id:'11111-11191-00003-00-1',realtimePage:2}]}}:name==='next/cache'?{unstable_cache:(fn,keys,options)=>{cacheSeconds=options.revalidate;return (...args)=>{const k=JSON.stringify(args);if(!cache.has(k))cache.set(k,fn(...args));return cache.get(k);};}}:require(name));
(async()=>{try{const a=await moduleUnderTest.getParkingRealtime('11111-11191-00001-00-1'),b=await moduleUnderTest.getParkingRealtime('11111-11191-00002-00-1');assert.equal(a.available,3);
assert.equal(a.total,40);
lot.lon=128;
assert.equal((await moduleUnderTest.getParkingRealtime(lot.id)).state,'unavailable');
lot.lon=127;
assert.equal(b.available,0);assert.equal(calls,1);assert.equal(cacheSeconds,900);assert.equal((await moduleUnderTest.getParkingRealtime('unknown')).state,'unavailable');assert.equal(calls,1);global.fetch=async()=>{calls++;throw new Error('upstream failure');};assert.equal((await moduleUnderTest.getParkingRealtime('11111-11191-00003-00-1')).state,'unavailable');await moduleUnderTest.getParkingRealtime('11111-11191-00003-00-1');assert.equal(calls,2);console.log('PASS: shared page cache, 900-second TTL, zero availability, unknown IDs consume no calls, failures cached and isolated');}finally{global.fetch=originalFetch;delete process.env.PARKING_API_KEY;}})().catch(e=>{console.error(e);process.exitCode=1;});
