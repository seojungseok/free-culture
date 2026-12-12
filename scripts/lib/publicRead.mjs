// Retry only idempotent reads, within the original collector's request budget.
const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
export async function publicRead(url,{fetchImpl=fetch,pause=wait,timeout=30000,charge=()=>{},attempts=3}={}) {
  for(let i=1;i<=attempts;i++){
    charge();
    let response;
    try {response=await fetchImpl(url,{signal:AbortSignal.timeout(timeout)});}
    catch {if(i===attempts)throw Error('공공자료 연결 실패');}
    if(response && (![408,500,502,503,504].includes(response.status)||i===attempts))return response;
    const retry=response?.headers?.get?.('retry-after');
    const suggested=retry ? (/^\d+$/.test(retry)? Number(retry)*1000 : Date.parse(retry)-Date.now()) : 0;
    if(!Number.isFinite(suggested)||suggested>15000)return response;
    await response?.body?.cancel?.();
    await pause(Math.max(1000*2**(i-1),suggested));
  }
}
