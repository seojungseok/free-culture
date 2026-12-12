import { withSearchMetadata } from '@/lib/searchMetadata';
import TossTopDeals from '@/components/TossTopDeals';
import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {getCityTour,getCityTours,isIndexableCityTour,CITY_SOURCE,type CityLink} from '@/lib/cityTours';
import TripSave from '@/components/TripSave';
import CourseShare from '@/components/CourseShare';
import Image from 'next/image';
import CoursePhotoGallery from '@/components/CoursePhotoGallery';
import {cityTourPhotos,cityTourStops} from '@/lib/cityTourPhotos';
import {filterCourses} from '@/lib/courses';
import {getAllPlaces} from '@/lib/tour';
import {SIDO_SLUG} from '@/lib/classify';
const livePlaceIds=new Set(getAllPlaces().map(place=>place.id));
const INFO_LABELS:Record<string,string>={'시티투어코스명':'코스 이름','시티투어탑승장소명':'탑승 장소','시티투어코스정보':'경유 순서','시티투어운영시간':'운영일·시간','운행정보':'운행 조건','운행시작시각':'시작 시각','운행종료시각':'종료 시각','이용요금':'이용 요금','이용요금부가정보':'요금 안내','시티투어문의처':'문의처'};
export function generateStaticParams(){return getCityTours().map(a=>({id:a.id}));}
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{const {id}=await params;const a=getCityTour(id);if(!a)return {};const hero=cityTourPhotos(a)[0];return withSearchMetadata({title:a.title,description:a.description,robots:{index:isIndexableCityTour(a),follow:true},alternates:{canonical:'/city-tour/'+a.id},openGraph:{title:a.title,description:a.description,type:'article',...(hero?{images:[{url:hero.image,alt:hero.title}]}:{})}});}
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params,a=getCityTour(id);if(!a)notFound();const others=getCityTours().filter(x=>x.id!==a.id&&x.area===a.area).slice(0,3);
 const photos=cityTourPhotos(a),hero=photos[0],stops=cityTourStops(a);
 const relatedCourses=filterCourses({area:a.area}).filter(c=>c.stops.some(s=>stops.some(p=>p.placeId===s.placeId&&!!s.placeId))).slice(0,2);
 const json=[{'@context':'https://schema.org','@type':'Article',headline:a.title,description:a.description,datePublished:a.publishedAt,dateModified:a.publishedAt,mainEntityOfPage:'https://mwohaji.kr/city-tour/'+a.id,author:{'@type':'Organization',name:'주말에 뭐하지?'},...(photos.length?{image:photos.map(p=>p.image)}:{})},{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{ '@type':'ListItem',position:1,name:'홈',item:'https://mwohaji.kr'},{'@type':'ListItem',position:2,name:'시티투어',item:'https://mwohaji.kr/city-tour'},{'@type':'ListItem',position:3,name:a.title,item:'https://mwohaji.kr/city-tour/'+a.id}]}];
 return <article className="mx-auto max-w-3xl px-5 py-8 [overflow-wrap:anywhere]">
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(json).replace(/</g,'\\u003c')}}/>
 <nav className="mb-5 text-sm"><Link href="/">홈</Link> / <Link href="/city-tour">시티투어</Link> / {a.area}</nav>
 <p className="text-sm font-bold text-brandblue">{a.area} {a.city==='없음'?'':a.city}</p><h1 className="mt-2 break-keep text-2xl font-black leading-snug sm:text-3xl">{a.title}</h1>
 <div className="my-5 flex flex-wrap items-start gap-3"><TripSave className="" trip={{id:'city:'+a.id,title:a.title,stops:[{id:'city:'+a.id,title:a.title,href:'/city-tour/'+a.id,area:a.area,kind:'course',image:hero?.image}]}}/><CourseShare title={a.title} compact/></div>
 <aside className="mb-6 rounded-xl bg-amber-50 p-4 text-sm leading-7">원본 기준일: {a.raw['데이터기준일자']}. 아래 운행·요금은 해당 자료의 내용이며 현재 예약 가능 여부를 보장하지 않습니다. 한시적 일정·최소 인원·휴무 조건을 공식 운영처에 확인하세요.</aside>
 {a.operatorGuide&&<p className="mb-5 text-sm leading-6">{a.city==='양산시'?'이미 종료된 일정입니다. ':''}<a className="font-bold text-brandblue underline" href={a.operatorGuide} target="_blank" rel="noopener noreferrer">운영기관에서 이번 운행 일정 확인하기 ↗</a></p>}
 {hero&&<figure className="mb-7"><div className="relative aspect-[16/9] overflow-hidden rounded-2xl"><Image src={hero.image} alt={hero.title} fill sizes="(max-width:768px) 100vw, 768px" priority unoptimized className="object-cover"/></div><figcaption className="mt-2 text-xs text-ink-faint">경유지 {hero.title} · {a.heroPhoto?.credit||'한국관광공사 제공 사진'} (실제 투어 차량 사진이 아닙니다)</figcaption></figure>}
 <p className="mb-8 text-base leading-8">{a.intro}</p>
 <TossTopDeals contained />
 <section className="mb-8 rounded-xl bg-slate-50 p-5" aria-label="탑승 전 핵심 확인">
 <h2 className="text-lg font-bold">탑승 전 핵심 확인</h2><dl className="mt-3 space-y-3 text-sm leading-7">
 {a.raw['시티투어탑승장소명']&&<div><dt className="font-bold">어디에서 타나요?</dt><dd>{a.raw['시티투어탑승장소명']}</dd></div>}
 {stops.length>0&&<div><dt className="font-bold">어떤 경유지를 미리 살펴볼 수 있나요?</dt><dd>{stops.slice(0,4).map((p,i)=><span key={p.placeId}>{i>0?' · ':''}<Link prefetch={false} href={'/places/spot/'+p.placeId} className="text-brandblue underline">{p.name}</Link></span>)}. 실제 중간 승하차 가능 여부와 체류시간은 공식 운영 안내를 확인하세요.</dd></div>}
 </dl></section>
 <nav aria-label="글 목차" className="mb-8 rounded-xl bg-slate-50 p-5"><p className="mb-3 font-bold">이 글에서 확인할 내용</p><ol className="space-y-2 text-sm">{a.sections.map((s,i)=><li key={i}><a href={'#section-'+i} className="underline underline-offset-4">{s.heading}</a></li>)}<li><a href="#visit-info" className="underline">원본 이용 정보</a></li></ol></nav>
 {a.sections.map((s,i)=><section id={'section-'+i} key={i} className="mb-9 scroll-mt-24"><h2 className="mb-4 text-xl font-extrabold">{s.heading}</h2><div className="space-y-4 text-[15px] leading-8 text-ink-soft">{s.paragraphs.map((p,j)=><p key={j}>{p}</p>)}</div>{i===0&&<CoursePhotoGallery headingLevel={3} photos={photos.slice(1,3)} id="city-route-photos" title="사진으로 만나는 경유지"/>}{i===2&&<CoursePhotoGallery headingLevel={3} photos={photos.slice(3,5)} id="city-visit-photos" title="코스 풍경 더 살펴보기"/>}</section>)}
 <section id="visit-info" className="scroll-mt-24"><h2 className="mb-4 text-xl font-extrabold">원본 이용 정보</h2><dl className="divide-y rounded-2xl border p-5">{Object.keys(INFO_LABELS).filter(k=>a.raw[k]).map(k=><div key={k} className="py-3"><dt className="mb-1 text-sm font-bold">{INFO_LABELS[k]}</dt><dd className="whitespace-pre-line text-sm leading-7 text-ink-soft">{a.raw[k]}</dd></div>)}</dl>
 {a.officialUrl&&<a href={a.officialUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-brandblue px-5 font-bold text-white">공식 운영 안내 확인</a>}</section>
 <Connections title="코스 경유지 자세히 보기" items={a.related}/>
 {relatedCourses.length>0&&<section className="mt-8"><h2 className="mb-4 text-xl font-bold">같은 경유지가 있는 여행코스</h2><ul className="space-y-3">{relatedCourses.map(c=><li key={c.id}><Link href={'/course/c/'+c.id} prefetch={false} className="text-brandblue underline">{c.title}</Link></li>)}</ul></section>}
 <Link href={'/region/'+(SIDO_SLUG as Record<string,string>)[a.area]} className="mt-6 inline-flex min-h-11 items-center font-bold text-brandblue">{a.area}에서 할 일 더 찾아보기 →</Link>
 {a.foodLinks.length>0&&<><p className="mt-8 text-sm leading-6 text-ink-soft">아래 음식점은 기존 관광정보에서 경유지 인근 후보를 연결한 것입니다. 공식 투어 포함 식사나 예약 보장 식당은 아니며 이동 경로와 영업 여부를 확인하세요.</p><Connections title="함께 살펴볼 식사 후보" items={a.foodLinks}/></>}
 {others.length>0&&<section className="mt-8"><h2 className="mb-4 text-xl font-bold">같은 지역의 다른 시티투어</h2><ul className="space-y-3">{others.map(t=><li key={t.id}><Link href={'/city-tour/'+t.id} className="text-brandblue underline">{t.title}</Link></li>)}</ul></section>}
 <div className="mt-8 flex flex-wrap gap-4 text-sm"><Link href="/city-tour" className="underline">전체 시티투어</Link><Link href="/plan" className="underline">다른 나들이 직접 고르기</Link><Link href="/saved" className="underline">보관함 보기</Link></div>
 <footer className="mt-8 border-t pt-5 text-xs leading-6 text-ink-faint">출처: <a href={CITY_SOURCE} className="underline">전국시티투어정보표준데이터</a> · {a.raw['관리기관명']}. 원본 기준일 {a.raw['데이터기준일자']}. AI 보조 작성 후 자료 대조 검수를 거친 안내이며 실시간 운행 확인이나 직접 탑승 후기가 아닙니다.</footer>
 </article>;}
function Connections({title,items}:{title:string;items:CityLink[]}){const valid=items.filter(p=>!p.href.startsWith('/places/spot/')||livePlaceIds.has(p.id));if(!valid.length)return null;return <section className="mt-8"><h2 className="mb-4 text-xl font-bold">{title}</h2><div className="grid gap-4 sm:grid-cols-2">{valid.map(p=><Link key={p.href} href={p.href} prefetch={false} className="overflow-hidden rounded-xl border"><div className="p-4"><h3 className="font-bold">{p.title}</h3><p className="mt-2 text-sm text-ink-soft">{p.address}</p></div></Link>)}</div></section>;}
