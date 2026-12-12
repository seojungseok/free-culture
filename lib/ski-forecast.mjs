// MET Norway Locationforecast. Cache one upstream response per resort, never per page view.
const hour=3600000;
function valid(snapshot,now){
  const age=now-Date.parse(snapshot?.updated);
  return age>=-10*60000 && age<12*hour && snapshot.rows.some(r=>Date.parse(r.time)>now);
}

export function compactForecast(properties,now){
  const updated=properties?.meta?.updated_at;
  const rows=[];
  for(const item of properties?.timeseries||[]){
    const at=Date.parse(item.time);
    if(!Number.isFinite(at)||at<now-hour||at>now+96*hour)continue;
    const date=new Date(at+9*hour).toISOString(),h=Number(date.slice(11,13));
    // Keep the current hour and every available forecast slot, including overnight.
    const instant=item.data?.instant?.details;
    if(!Number.isFinite(instant?.air_temperature)||!Number.isFinite(instant.wind_speed))continue;
    const period=item.data.next_1_hours?1:6;
    const block=item.data['next_'+period+'_hours'];
    const symbol=block?.summary?.symbol_code||'';
    const sky=/thunder/.test(symbol)?'번개':/sleet/.test(symbol)?'진눈깨비':/snow/.test(symbol)?'눈':/rain/.test(symbol)?'비':/fog/.test(symbol)?'안개':/partlycloudy/.test(symbol)?'구름 많음':/fair/.test(symbol)?'구름 조금':/clearsky/.test(symbol)?'맑음':/cloudy/.test(symbol)?'흐림':'–';
    const rain=block?.details?.precipitation_amount;
    rows.push({time:item.time,day:date.slice(0,10),h,temp:instant.air_temperature,wind:instant.wind_speed,sky,period,mm:Number.isFinite(rain)?rain:null});
  }
  const snapshot={updated,rows};
  if(!valid(snapshot,now))throw Error('No current forecast');
  return snapshot;
}

export function createReader(get=fetch,clock=Date.now){
  const cache=new Map(),pending=new Map();
  let cooldown=0;
  async function refresh(point){
    const now=clock(),prior=cache.get(point.id);
    const usable=prior?.data&&valid(prior.data,now);
    if(now<cooldown||prior?.until>now)return usable?prior.data:null;
    const headers={'User-Agent':'MwohajiSki/1.0 (https://mwohaji.kr/)'};
    if(usable&&prior.modified)headers['If-Modified-Since']=prior.modified;
    let until=now+15*60000;
    try{
      const res=await get('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat='+point.lat+'&lon='+point.lon,
        {headers,signal:AbortSignal.timeout(7000),cache:'no-store',redirect:'error'});
      const retry=res.headers.get('retry-after');
      until=Math.max(until,Date.parse(res.headers.get('expires'))||0,Number(retry)>0?now+Number(retry)*1000:Date.parse(retry)||0);
      if(res.status===429||res.status===403)cooldown=Math.max(until,now+hour);
      if(res.status===304&&usable){cache.set(point.id,{...prior,until:Math.max(until,now+hour)});return prior.data;}
      if(!res.ok)throw Error('Forecast unavailable');
      const data=compactForecast((await res.json()).properties,now);
      cache.set(point.id,{data,until:Math.max(until,now+hour),modified:res.headers.get('last-modified')});
      return data;
    }catch{
      cache.set(point.id,{...prior,until});
      return usable?prior.data:null;
    }
  }
  return (point)=>{
    if(!pending.has(point.id))pending.set(point.id,refresh(point).finally(()=>pending.delete(point.id)));
    return pending.get(point.id);
  };
}
export const readForecast=createReader();
