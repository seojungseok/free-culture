import { withSearchMetadata } from '@/lib/searchMetadata';
import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import catalogue from '@/data/seasonal-shopping.json';
import {SITE} from '@/lib/site';
import styles from './page.module.css';

export const dynamic='force-dynamic';
export function generateStaticParams(){return catalogue.collections.map(c=>({collection:c.slug}));}
type Props={params:Promise<{collection:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {collection:slug}=await params,c=catalogue.collections.find(c=>c.slug===slug);
 if(!c)return {};
 return withSearchMetadata({robots:{index:false,follow:true},title:c.title,description:c.description,alternates:{canonical:SITE.url+'/shopping/'+c.slug},openGraph:{title:c.title,description:c.description,images:catalogue.campaigns.filter(campaign=>campaign.key===c.banner).map(campaign=>({url:campaign.art}))}});
}
export default async function ShoppingCollectionPage({params}:Props){
 const {collection:slug}=await params,c=catalogue.collections.find(c=>c.slug===slug);
 if(!c)notFound();
 const structured={'@context':'https://schema.org','@graph':[{'@type':'CollectionPage',name:c.title,description:c.description,url:SITE.url+'/shopping/'+c.slug},{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'홈',item:SITE.url},{'@type':'ListItem',position:2,name:c.title,item:SITE.url+'/shopping/'+c.slug}]}]};
 return <article className={styles.page}>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structured).replace(/</g,'\\u003c')}}/>
  <nav className={styles.breadcrumb} aria-label="현재 위치"><Link href="/">홈</Link><span aria-hidden="true">/</span><span>{c.title}</span></nav>
  <nav className={styles.categories} aria-label="겨울 쇼핑 모음">{catalogue.collections.map(item=><Link key={item.slug} href={'/shopping/'+item.slug} aria-current={item.slug===c.slug?'page':undefined} prefetch={false}>{item.title}</Link>)}</nav>
  <header className={styles.header}><h1>{c.title}</h1><p>{c.description}</p></header>
  <div className="mx-auto max-w-2xl px-4 pb-10 leading-8">
   {guides[c.slug].map(([title,text])=><section className="my-7" key={title}><h2 className="text-xl font-bold">{title}</h2><p className="mt-2">{text}</p></section>)}
   <Link className="font-bold underline" href={slug==='winter-warmers'?'/winter-travel':'/weekend-prep'}>{slug==='winter-warmers'?'겨울 여행 코스 둘러보기':'캠핑요리와 재료 살펴보기'} →</Link>
  </div>
 </article>;
}

const guides:Record<string,string[][]>={
 'winter-warmers':[
  ['오래 걷는 날과 오래 서 있는 날','산책길에는 쉽게 벗어 가방에 넣을 수 있는 겉옷이 편합니다. 야외 공연처럼 한곳에 오래 머물 때는 앉을 자리의 찬 기운을 막을 방석과 발을 덮을 담요도 챙겨 보세요.'],
  ['장갑은 나가기 전에 써보세요','장갑을 낀 채 휴대전화의 입장권을 열고 가방 지퍼를 여닫아 보세요. 불편하다면 얇은 안장갑을 겹쳐 쓰거나 종이 입장권을 준비하는 방법도 있습니다.']],
 kimjang:[
  ['배추를 재는 기준부터 맞추기','통배추를 절이기 전의 무게와 물을 뺀 절임배추의 무게는 달라요. 레시피가 어느 쪽을 기준으로 하는지 확인하고, 같은 기준으로 양념을 계산하세요.'],
  ['두 집이 나눠 담글 때','배추와 양념을 따로 나누기 전에 각 집의 김치통에 이름을 붙여 두세요. 젓갈을 달리 쓴다면 공통 양념을 먼저 나눠 담고 섞는 도구도 분리합니다.']],
 'winter-snacks':[
  ['조리 기구가 하나뿐인 캠핑장','팬을 식사 준비에도 쓴다면 간식은 별도 조리가 필요 없는 것으로 고르세요. 데워 먹는 간식은 포장에 적힌 조리 기구가 현장에 있는지 먼저 확인합니다.'],
  ['한 봉지에 몇 개가 들었을까','총중량만으로 나눠 먹을 양을 판단하기 어렵습니다. 개수와 낱개 포장 여부를 확인하고, 개수가 적혀 있지 않다면 나누기 쉬운 종류로 골라 보세요.']],
 'winter-drinks':[
  ['보온병에 몇 잔이 들어갈까','포장지의 한 잔당 물의 양에 인원수를 곱해 보세요. 예를 들어 한 잔에 물 150mL가 필요한 차를 네 명이 마시려면 600mL가 필요해요.'],
  ['각자 농도를 다르게 마시려면','물과 차를 따로 준비하면 컵마다 농도를 바꿀 수 있습니다. 가루차는 마른 계량스푼을, 과육이 든 청은 입구가 넓은 컵을 함께 챙기세요.']]
};
