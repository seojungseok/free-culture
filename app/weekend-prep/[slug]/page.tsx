import { withSearchMetadata } from '@/lib/searchMetadata';
import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {getPrepArticles,isPrepReview,prepCategoryLabel,cookingCategory,isCookingPrepArticle} from '@/lib/weekend-prep/data';
import {SITE} from '@/lib/site';
import PrepArticle from '@/components/PrepArticle';
import WinterFoodCoupang from '@/components/WinterFoodCoupang';
import {prepGuideItems} from '@/lib/prep-affiliate';
import {companionPrepSlug} from '@/lib/weekend-prep/search';
import '../prep.css';
export const dynamicParams=true;
export function generateStaticParams(){return getPrepArticles().map(a=>({slug:a.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
  const {slug}=await params;
  const a=getPrepArticles().find(a=>a.slug===slug);
  if(!a)return {robots:{index:false}};
  const url=`${SITE.url}/weekend-prep/${a.slug}`;
  const image={url:a.cover.url,width:a.cover.width,height:a.cover.height,alt:a.cover.alt};
  return withSearchMetadata({
    robots:{index:!isPrepReview,follow:true,'max-image-preview':'large'},
    title:a.title,description:a.description,keywords:null,alternates:{canonical:url},
    openGraph:{type:'article',url,siteName:SITE.name,locale:'ko_KR',title:a.title,description:a.description,publishedTime:a.publishAt,modifiedTime:a.updatedAt,images:[image]},
    twitter:{card:'summary_large_image',title:a.title,description:a.description,images:[image]},
  });
}
export default async function Page({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;
  const articles=getPrepArticles();
  const a=articles.find(a=>a.slug===slug);
  if(!a)notFound();
  const shoppingItems=prepGuideItems(a,articles);
  const url=`${SITE.url}/weekend-prep/${a.slug}`;
  const json=[{
    '@context':'https://schema.org','@type':'Article','@id':url+'#article',headline:a.title,description:a.description,
    image:new URL(a.cover.url,SITE.url).href,datePublished:a.publishAt,dateModified:a.updatedAt,
    inLanguage:'ko-KR',articleSection:prepCategoryLabel(a.category,a),
    author:{'@type':'Organization',name:SITE.name,url:SITE.url},
    publisher:{'@type':'Organization',name:SITE.name,url:SITE.url},mainEntityOfPage:{'@type':'WebPage','@id':url},
    isPartOf:{'@type':'WebSite','@id':SITE.url+'/#website',name:SITE.name,url:SITE.url},
    ...(shoppingItems.length?{about:shoppingItems.map(item=>({'@type':'Thing',name:item.label}))}:{}),
  },{
    '@context':'https://schema.org','@type':'BreadcrumbList',
    itemListElement:[{name:'홈',item:SITE.url},{name:'캠핑요리',item:`${SITE.url}/weekend-prep`},{name:a.title,item:url}].map((x,i)=>({'@type':'ListItem',position:i+1,...x})),
  }];
  const structuredData:unknown[]=[...json];
  if(a.recipe) structuredData.push({
    '@context':'https://schema.org','@type':'Recipe','@id':url+'#recipe',
    name:a.title,description:a.description,inLanguage:'ko-KR',
    image:[a.cover,...a.sections.flatMap(section=>section.image?[section.image]:[])].map(photo=>new URL(photo.url,SITE.url).href),
    author:{'@type':'Organization',name:SITE.name,url:SITE.url},
    datePublished:a.publishAt,dateModified:a.updatedAt,
    recipeYield:a.recipe.servings,recipeCategory:a.cookingCategory,
    recipeIngredient:a.recipe.ingredients,
    recipeInstructions:a.recipe.steps.map(step=>({'@type':'HowToStep',name:step.title,text:step.text})),
    mainEntityOfPage:{'@type':'WebPage','@id':url},
  });
  const companion=companionPrepSlug(a.slug);
  const related=articles.filter(b=>b.slug!==a.slug&&(b.slug===companion||prepCategoryLabel(b.category,b)===prepCategoryLabel(a.category,a)))
    .sort((b,c)=>Number(c.slug===companion)-Number(b.slug===companion)||Number(isCookingPrepArticle(c)&&cookingCategory(c)===cookingCategory(a))-Number(isCookingPrepArticle(b)&&cookingCategory(b)===cookingCategory(a))).slice(0,3);
  return <main className="prep">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(structuredData).replace(/</g,'\\u003c')}}/>
    <PrepArticle article={a} preview={isPrepReview} shoppingItems={shoppingItems} relatedArticles={articles.map(({slug,title})=>({slug,title}))}/>
    {!isPrepReview&&isCookingPrepArticle(a)&&<div data-cooking-food-rail="" className="prep-cooking-food-rail"><WinterFoodCoupang slot="rail"/></div>}
    {related.length>0&&<nav className="prep-article prep-directory" aria-label="다른 캠핑요리">
      <h2>함께 볼 캠핑요리</h2>
      <ul>{related.map(b=><li key={b.slug}><Link href={`/weekend-prep/${b.slug}`} prefetch={false}>{b.title}</Link></li>)}</ul>
      <p><Link href="/weekend-prep">전체 캠핑요리 모아보기 →</Link></p>
    </nav>}
  </main>;
}
