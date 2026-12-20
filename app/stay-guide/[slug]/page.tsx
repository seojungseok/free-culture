import Link from 'next/link';
import {notFound} from 'next/navigation';
import guides from '@/data/stay-guides.json';
import {getWinterCourse} from '@/lib/winterCourses';
import {SITE} from '@/lib/site';
import {withSearchMetadata} from '@/lib/searchMetadata';
import WinterStay from '@/components/WinterStay';

type Props={params:Promise<{slug:string}>};
export const dynamicParams=false;
export const generateStaticParams=()=>guides.filter(g=>getWinterCourse(g.course)).map(({slug})=>({slug}));
async function loadGuide({params}:Props){
 const {slug}=await params;
 const guide=guides.find(g=>g.slug===slug);
 const course=guide&&getWinterCourse(guide.course);
 if(!guide||!course)notFound();
 return {guide,course,url:SITE.url+'/stay-guide/'+slug};
}
export async function generateMetadata(props:Props){
 const {guide,course,url}=await loadGuide(props);
 const title=guide.title,description=guide.intro;
 return withSearchMetadata({title,description,alternates:{canonical:url},openGraph:{title,description,type:'article',url,images:course.image?[SITE.url+course.image.src]:[]}});
}
export default async function Page(props:Props){
 const {guide,course,url}=await loadGuide(props);
 const photo=course.image;
 const crumbs=[['홈','/'],['겨울여행','/winter-travel'],[guide.title,'/stay-guide/'+guide.slug]];
 const schema=[{'@context':'https://schema.org','@type':'Article',headline:guide.title,description:guide.intro,mainEntityOfPage:url,inLanguage:'ko-KR',image:photo?[SITE.url+photo.src]:[],author:{'@type':'Organization',name:SITE.name,url:SITE.url}},
 {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:crumbs.map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:SITE.url+path}))}];
 return <main className="mx-auto max-w-3xl px-5 pb-16 pt-7 sm:px-8">
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>
 <nav className="text-sm text-ink-soft"><Link href="/">홈</Link> / <Link href="/winter-travel">겨울여행</Link> / 숙소 고르기</nav>
 <article className="break-keep text-ink">
 <h1 className="my-5 text-[28px] font-black leading-snug sm:text-4xl">{guide.title}</h1>
 <p className="text-lg leading-8">{guide.intro}</p>
 <p className="my-4 text-sm leading-6 text-ink-soft">[광고] 이 글은 일정 예시입니다. 세시간전 제휴 링크로 숙소를 예약하면 수수료를 받을 수 있습니다.</p>
 {photo&&<figure><img className="h-auto w-full rounded-2xl" src={photo.src} width={photo.width} height={photo.height} alt={photo.alt}/><figcaption className="mt-2 text-xs text-ink-soft">{photo.alt} · {photo.credit}</figcaption></figure>}
 {guide.sections.map(([title,...ps])=><section key={title} className="mt-9"><h2 className="text-xl font-bold leading-8">{title}</h2>{ps.map(p=><p key={p} className="mt-4 text-[17px] leading-8">{p}</p>)}</section>)}
 <p className="my-7 border-l-4 border-free pl-4 text-[17px] leading-8">{guide.close}</p>
 <WinterStay slug={course.slug} city={course.city||course.area} area={course.overnightArea||course.area} guideSlug={guide.slug}/>
 <Link className="mt-7 block font-bold leading-7 text-brandblue" href={'/winter-travel/'+course.slug}>여행지별 지도와 관람 안내 보기 · {course.title} →</Link>
 </article></main>;
}
