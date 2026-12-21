import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const shell=process.platform==='win32'?path.join(process.env.ProgramFiles,'Git','bin','bash.exe'):'/bin/sh';
const sha='1'.repeat(40);
const read=name=>fs.readFileSync(new URL(name,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const root='/volume1/projects/free-culture';
const dockerPath='/var/packages/ContainerManager/target/usr/bin/docker';
const stubDocker=`#!/bin/sh
case "$*" in
  run*)
    echo collector >> "$FIXTURE/trace"
    case "$*" in
      *"TOSS_SHARELINK_STATE_DIR=/state"*"/runtime/sharelink/state:/state"*"node sync.mjs") ;;
      *) exit 77 ;;
    esac
    case "$MODE" in
      maintenance) echo 'SHARELINK_SYNC_SKIPPED scheduled maintenance' ;;
      error) echo 'sensitive-untrusted-text' >&2; echo 'Sharelink cooldown active' >&2; exit 9 ;;
      *) echo 'SHARELINK_SYNC_OK products=10 verifiedTimedDeals=2' ;;
    esac ;;
  *"up -d --build"*) echo build >> "$FIXTURE/trace" ;;
  *"--ads-only"*) echo ads >> "$FIXTURE/trace"; if [ "$MODE" = adsFail ]; then exit 8; fi ;;
  *"smoke.mjs"*) echo smoke >> "$FIXTURE/trace" ;;
  *"TOUR_RUNTIME_FETCH"*) echo stored >> "$FIXTURE/trace"; echo 0 ;;
  *) exit 88 ;;
esac
`;

function run(t,mode){
  const temp=fs.realpathSync(os.tmpdir());
  const dir=fs.mkdtempSync(path.join(temp,'sharelink-nas-'));
  t.after(()=>{
    const target=fs.realpathSync(dir);
    assert.equal(path.dirname(target),temp);
    assert.match(path.basename(target),/^sharelink-nas-[a-zA-Z0-9]+$/);
    fs.rmSync(target,{recursive:true,force:true});
  });
  const write=(file,content='stub\n')=>{
    const dest=path.join(dir,file);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,content,{mode:0o755});
  };
  // Every network, privilege and container command points to a fixture.
  const sandbox=source=>source.replaceAll(root,'$FIXTURE').replaceAll(dockerPath,'$FIXTURE/bin/docker');
  const runner=sandbox(read('sync-main-and-rebuild.sh'))
    .replace(/^(CURL|TAR|DOCKER)="\$\(find_cmd .*$/gm,(_,name)=>name+'="$FIXTURE/bin/'+name.toLowerCase()+'"')
    .replace(/^chown .*$/gm,':');
  assert.doesNotMatch(runner,/\/volume1\/|find_cmd .*\/(curl|tar|docker)\b|^chown /m);
  write('run.sh',runner);
  write('app/scripts/nas/refresh-sharelink.sh',sandbox(read('refresh-sharelink.sh')));
  write('app/scripts/nas/smoke.mjs');
  write('app/scripts/sharelink/sync.mjs');
  if(mode!=='uninstalled')write('app/compose.yaml');
  write('app/runtime/sharelink/public/editorial.json','{"products":[{}]}');
  if(mode!=='missing')write('app/runtime/sharelink.env',mode==='incomplete'?'TOSS_SHARELINK_ACCESS_KEY=dummy\n':
    'TOSS_SHARELINK_ACCESS_KEY=dummy\nTOSS_SHARELINK_SECRET_KEY=sensitive-untrusted-text\nTOSS_SHARELINK_PUBLISHER_ID=fixture\n');
  write('app/data/site-release.json',JSON.stringify({commit:mode==='disabled'||mode==='deployed'||mode==='downloadFail'||mode==='releaseFail'?'0'.repeat(40):sha}));
  write('.deploy/main.commit',mode==='sameArchive'?'old':sha);
  if(mode==='locked')write('.deploy/update.lock/running');
  if(mode==='sameArchive')write('.deploy/main.tar.gz.sha256','e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  write('bin/docker',stubDocker);
  write('bin/curl',`#!/bin/sh
while [ "$#" -gt 0 ]; do
  case "$1" in
    --output) shift; out="$1" ;;
    */git/ref/heads/main)
      case "$MODE" in unavailable|uninstalled) exit 22 ;; esac
      printf '  "sha": "${sha}"\\n' > "$out" ;;
    */tar.gz/*) if [ "$MODE" = downloadFail ]; then exit 22; fi; : > "$out" ;;
    */api/site-status) echo '{"commit":"${sha}","ready":true}' ;;
  esac
  shift
done
`);
  write('bin/tar',`#!/bin/sh
base="$FIXTURE/.deploy/unpack/free-culture-${sha}"
mkdir -p "$base/scripts/nas"
for file in package.json Dockerfile.nas compose.nas.yml scripts/nas/smoke.mjs; do echo stub > "$base/$file"; done
`);
  const result=spawnSync(shell,['-c','export FIXTURE="$PWD"; exec /bin/sh ./run.sh'],{
    cwd:dir,env:{...process.env,MWOHAJI_REFRESH_TOSS:mode==='disabled'?'':'1',MODE:mode==='releaseFail'?'error':mode,NAS_SYNC_RUNNER:'0'},timeout:20000,encoding:'utf8'
  });
  assert.ifError(result.error);
  const output=result.stdout+result.stderr;
  const log=fs.readFileSync(path.join(dir,'.deploy/update.log'),'utf8');
  assert.doesNotMatch(output+log,/sensitive-untrusted-text/);
  const trace=path.join(dir,'trace');
  return {status:result.status,log,output,steps:fs.existsSync(trace)?fs.readFileSync(trace,'utf8').trim().split(/\s+/):[]};
}

test('deploy first, then refresh and recheck ads without rebuilding on a feed failure',t=>{
  for(const mode of ['deployed','releaseFail']){
    const r=run(t,mode);
    assert.equal(r.status,mode==='deployed'?0:9,r.output+r.log);
    assert.deepEqual(r.steps,['build','smoke','stored','collector','ads']);
    assert.match(r.log,/update complete:[\s\S]+sharelink refresh: trigger=deployed/);
    if(mode==='releaseFail')assert.match(r.output,/reason=cooldown/);
  }
});
test('both unchanged paths refresh once, while a concurrent run never refreshes',t=>{
  for(const mode of ['unchanged','sameArchive','locked']){
    const r=run(t,mode);
    assert.equal(r.status,0,r.output+r.log);
    assert.deepEqual(r.steps,mode==='locked'?[]:['collector','ads']);
  }
});
test('GitHub outage retains the source failure and only uses an installed app',t=>{
  for(const mode of ['unavailable','downloadFail','uninstalled']){
    const r=run(t,mode);
    assert.equal(r.status,1,r.output+r.log);
    assert.deepEqual(r.steps,mode==='uninstalled'?[]:['collector','ads']);
    assert.match(r.log,/update deferred/);
  }
});
test('missing credentials, collector failures and stale ads reach DSM without raw errors',t=>{
  for(const [mode,code,reason] of [['missing',78,'env_missing_or_empty'],['incomplete',78,'env_incomplete'],['error',9,'cooldown'],['adsFail',8,'ads=8']]){
    const r=run(t,mode);
    assert.equal(r.status,code,r.output+r.log);
    assert.ok(r.log.includes(reason)&&r.output.includes(reason),r.output+r.log);
    assert.deepEqual(r.steps,code===78?['ads']:['collector','ads']);
  }
});
test('scheduled maintenance respects the collector skip and does not demand a live feed',t=>{
  const r=run(t,'maintenance');
  assert.equal(r.status,0,r.output+r.log);
  assert.deepEqual(r.steps,['collector']);
  assert.match(r.log,/scheduled maintenance/);
});

test('disabled shopping skips the collector but still checks for public advertising',t=>{
  const r=run(t,'disabled');
  assert.equal(r.status,0,r.output+r.log);
  assert.deepEqual(r.steps,['build','smoke','stored','ads']);
  assert.match(r.log,/SHARELINK_SYNC_DISABLED/);
});
