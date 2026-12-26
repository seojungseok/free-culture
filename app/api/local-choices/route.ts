import {localChoices} from '@/lib/localChoices';

export function GET(request:Request){
 const p=new URL(request.url).searchParams;
 const group=p.get('group')??'';
 const exclude=p.get('exclude')??'';
 const x=Number(p.get('x')), y=Number(p.get('y'));
 if(!['음식점','놀이터','행사'].includes(group)||exclude.length>150||!(x>=124&&x<132&&y>=33&&y<39))
   return new Response(null,{status:400});
 const [result]=localChoices({mapx:String(x),mapy:String(y)},exclude,group);
 return Response.json(result??null,{headers:{'Cache-Control':'public, max-age=60','X-Robots-Tag':'noindex'}});
}
