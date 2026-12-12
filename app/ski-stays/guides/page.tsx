import Link from 'next/link';
import {withSearchMetadata} from '@/lib/searchMetadata';
import guides from '@/data/ski-guides.json';
import {Cards,base,photo} from './Cards';
import css from './guides.module.css';
const title='스키장 날씨와 눈썰매장 가이드 | 강원도·경기 등 전국 스키 여행';
const description='전국 스키장 12곳의 시간별 예보와 코스, 강습, 장비 대여를 비교하고 가족 눈썰매장 10편에서 입장과 동승 조건을 확인하세요.';
export const metadata=withSearchMetadata({title,description,alternates:{canonical:base},openGraph:{title,description,url:base,images:[photo(8)+'.webp']}});
const groups=[['compare','날씨와 비교'],['sled','눈썰매장'],['start','첫 스키 준비'],['resorts','스키장별 안내']];
export default function Guides(){
 return <div className={css.hub}>
 <Link href="/winter-travel">겨울여행으로 돌아가기</Link>
 <h1>스키장 날씨와 눈썰매장 가이드</h1>
 <p>{description} 사진은 여행을 예시로 보여주는 AI 연출 이미지입니다.</p>
 <nav className={css.jump}>{groups.map(([key,name])=><a key={key} href={'#'+key}>{name}</a>)}<Link href="/ski-stays">숙소와 경비 계산</Link></nav>
 {groups.map(([key,name])=>{const items=guides.filter(a=>a.category===name);return <section key={key} id={key}><h2>{name} <small>{items.length}편</small></h2><Cards items={items}/></section>})}
 </div>
}
