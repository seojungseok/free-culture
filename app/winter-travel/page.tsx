import CategoryHeader from "@/components/CategoryHeader";
import { withSearchMetadata } from '@/lib/searchMetadata';
import type {Metadata} from 'next';
import Link from 'next/link';
import WinterCourseBrowser from '@/components/WinterCourseBrowser';
import {getPublicWinterCourses} from '@/lib/winterCourses';
import {SITE} from '@/lib/site';

export const revalidate=3600;
export function generateMetadata():Metadata{
 const count=getPublicWinterCourses().length;
 const title='전국 겨울여행'+(count?' '+count+'코스':'')+' · 당일치기와 1박 2일';
 const description='지역별로 겨울 당일치기와 1박 2일 코스를 찾아보세요. 어디서 출발해 얼마나 걷는지, 날씨가 좋지 않을 때는 어떤 실내 여행지에 들르면 좋을지 정리했습니다.';
 return withSearchMetadata({title,description,alternates:{canonical:'/winter-travel'},robots:{index:count>0,follow:true},openGraph:{type:'website',title,description,url:'/winter-travel'}});
}
export default function WinterTravelPage(){
 const courses=getPublicWinterCourses();
 const cards=courses.map(({id,slug,title,area,city,duration,durationLabel,intro,image,stops})=>({id,slug,title,area,city,duration,durationLabel,intro,image,stops:stops.map(({name,day})=>({name,day}))}));
 const list={'@context':'https://schema.org','@type':'ItemList',name:'전국 겨울여행 · 당일치기와 1박 2일',numberOfItems:cards.length,itemListElement:cards.map((course,index)=>({'@type':'ListItem',position:index+1,name:course.title,url:SITE.url+'/winter-travel/'+course.slug}))};
 const breadcrumbs={'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'홈',item:SITE.url},{'@type':'ListItem',position:2,name:'겨울여행',item:SITE.url+'/winter-travel'}]};
 return <>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify([list,breadcrumbs]).replace(/</g,'\\u003c')}}/>
  <CategoryHeader category="winter-travel" description={<>겨울 바다부터 실내 전시까지, 겨울 여행 {courses.length}개 코스를 지역과 일정으로 골라보세요.</>} /><div className="mx-auto max-w-[1280px] px-5 pb-4 sm:px-6 lg:px-8">
   <Link href="/ski-stays/guides" className="mr-2 mt-4 inline-flex min-h-12 items-center rounded-xl bg-sky-100 px-4 py-3 text-sm font-bold text-sky-900">스키장 코스와 첫 강습 가이드 →</Link><Link href="/ski-stays" className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-sky-900 px-4 py-3 text-sm font-bold text-white">스키장 12곳 비교 · 1인당 경비 계산 →</Link>
  </div>
  <WinterCourseBrowser courses={cards}/>

 </>;
}
