import CategoryHeader from "@/components/CategoryHeader";
import Link from 'next/link';
import PrepCover from '@/components/PrepCover';
import {COOKING_CATEGORIES,cookingCategory,getPrepArticles,isCookingPrepArticle,isPrepReview,prepCategoryLabel} from '@/lib/weekend-prep/data';
import {PREP_CATEGORIES} from '@/lib/weekend-prep/types';
import {prepCollectionTitle,prepCollectionDescription} from '@/lib/weekend-prep/search';

export type PrepListParams={q?:string;category?:string;cooking?:string;page?:string};

export default function PrepListing({params:p={},directory}:{params?:PrepListParams;directory?:React.ReactNode}){
  const all=getPrepArticles();
  const q=String(p.q||'').trim().slice(0,100);
  const searchTerm=q.replace(/\s+/g,'').toLowerCase();
  const category=String(p.category||'');
  const cooking=COOKING_CATEGORIES.includes(p.cooking as never)?p.cooking as typeof COOKING_CATEGORIES[number]:'';
  const list=all.filter(a=>(!category||prepCategoryLabel(a.category,a)===category)&&(!cooking||isCookingPrepArticle(a)&&cookingCategory(a)===cooking)&&[a.title,a.description,...(a.recipe?.ingredients||[]),...(a.shoppingItems||a.checklist||[]).map(item=>item.label)].some(text=>text.replace(/\s+/g,'').toLowerCase().includes(searchTerm)));
  const pages=Math.max(1,Math.ceil(list.length/9));
  const page=Math.min(pages,Math.max(1,parseInt(p.page||'1')||1));
  const cookingMenus=all.filter(a=>isCookingPrepArticle(a)&&(!category||prepCategoryLabel(a.category,a)===category));
  const href=(nextCategory:string,n=1,nextCooking='')=>{const s=new URLSearchParams();if(q)s.set('q',q);if(nextCategory)s.set('category',nextCategory);if(nextCooking)s.set('cooking',nextCooking);if(n>1)s.set('page',String(n));return '/weekend-prep'+(s.size?'?'+s:'');};

  return <><CategoryHeader category="weekend-prep" description={<>재료와 조리 순서를 살펴보고 이번 캠핑에서 만들 요리를 골라보세요.</>} /><div className="prep">
    {isPrepReview&&<p className="prep-notice">로컬 검토 화면 · 비공개 초안이 포함되어 있습니다.</p>}

    <p className="mb-4 text-sm leading-6 text-slate-600">일부 레시피에는 재료나 조리도구를 살 수 있는 제휴 링크가 있습니다. 링크를 통해 구매하면 사이트 운영자가 수수료를 받을 수 있습니다.</p>
    <form action="/weekend-prep" className="prep-search"><input name="q" defaultValue={q} aria-label="요리·재료·준비물 검색" placeholder="메뉴·재료 검색 (예: 만두, 깻잎)"/>{category&&<input type="hidden" name="category" value={category}/>} {cooking&&<input type="hidden" name="cooking" value={cooking}/>}<button>검색</button></form>
    <nav className="prep-filters" aria-label="준비물 분류"><Link href={href('')} aria-current={!category?'page':undefined}>전체 보기</Link>{PREP_CATEGORIES.filter(c=>all.some(a=>prepCategoryLabel(a.category,a)===c)).map(c=><Link key={c} href={href(c)} aria-current={category===c?'page':undefined}>{c}</Link>)}</nav>
    {!!cookingMenus.length&&<nav className="prep-filters" aria-label="메뉴 종류">
      {cooking&&<Link href={href(category)}>메뉴 필터 해제</Link>}
      {COOKING_CATEGORIES.filter(c=>cookingMenus.some(a=>cookingCategory(a)===c)).map(c=><Link key={c} href={href(category,1,c)} aria-current={cooking===c?'page':undefined}>{c}</Link>)}
    </nav>}
    {!list.length?<div className="prep-empty">{all.length?'검색 결과가 없어요. 다른 단어로 찾아보세요.':'알찬 주말 준비 이야기를 준비하고 있어요.'}<p><Link href="/camping">캠핑 장소 둘러보기 →</Link></p></div>:<div className="prep-grid">{list.slice((page-1)*9,page*9).map((a,i)=><Link className="prep-card" href={`/weekend-prep/${a.slug}`} key={a.slug}>
      <div className="prep-card-media"><PrepCover eager={i<2} photo={a.cover} label={a.dishName||a.coverLabel||a.title} sizes="(max-width:539px) 100vw,(max-width:899px) 50vw,360px"/></div>
      <div className="prep-card-copy"><span className="prep-eyebrow">{prepCategoryLabel(a.category,a)}{isCookingPrepArticle(a)&&<small> · {cookingCategory(a)}</small>}</span><h2>{a.title}</h2><p>{a.description}</p></div>
    </Link>)}</div>}
    {pages>1&&<nav aria-label="페이지" className="prep-pages">{Array.from({length:pages},(_,i)=><Link key={i} aria-current={page===i+1?'page':undefined} href={href(category,i+1,cooking)}>{i+1}</Link>)}</nav>}

    {directory}
  </div></>;
}
