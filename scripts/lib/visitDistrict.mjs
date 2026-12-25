export const norm = value => value.replace(/\s+/g,'').normalize('NFC');
export function districtNames(r,spots){
  const names=new Map();
  const city=norm(r.lDongSignguNm||'');
  function add(name,id){
    if(name)names.set(name,names.has(name)?null:id);
  }
  for(const s of spots){
    if(s.type!=='12'||!s.addr||!s.title)continue;
    const [area,a,b]=s.addr.trim().split(/\s+/);
    if(area!==r.lDongRegnNm)continue;
    if(area!=='세종특별자치시'&&(!city||!(a===city||(a||'')+(b||'')===city)))continue;
    add(norm(s.title),s.id);
    // Only this reviewed address may use the provider's longer park name.
    if(r.lDongRegnCd+r.lDongSignguCd==='11470' && String(s.id)==='1116925'
      && s.title==='갈산공원' && s.addr==='서울특별시 양천구 신정동 162-56')add('갈산근린공원',s.id);
  }
  return names;
}
