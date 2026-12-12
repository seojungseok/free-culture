import points from '@/data/ski-points.json';
import {readForecast} from '@/lib/ski-forecast.mjs';
export const dynamic='force-dynamic';
export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const point=points.find(p=>p.id===id);
 if(!point)return Response.json({error:'Unknown resort'},{status:404});
 const data=await readForecast(point);
 return data?Response.json(data,{headers:{'Cache-Control':'public,max-age=300','X-Robots-Tag':'noindex'}})
   :Response.json({error:'Forecast unavailable'},{status:503,headers:{'Cache-Control':'no-store'}});
}
