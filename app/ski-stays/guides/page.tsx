import Link from 'next/link';
import {withSearchMetadata} from '@/lib/searchMetadata';
import guides from '@/data/ski-guides.json';
import {Cards,base,photo} from './Cards';
import css from './guides.module.css';
const title='스키장 날씨와 코스, 보드와 눈썰매 가이드 | 강원도·경기 등 전국 스키 여행';
const description='전국 스키장 12곳의 시간별 예보를 비교하고 보드 타기 좋은 눈과 초보자가 조심할 구간을 알아보세요. 아이와 눈썰매를 타러 간다면 입장료와 보호자 동승 조건도 확인할 수 있어요.';
export const metadata=withSearchMetadata({title,description,alternates:{canonical:base},openGraph:{title,description,url:base,images:[photo(8)+'.webp']}});
const groups=[['compare','날씨와 비교'],['sled','눈썰매장'],['start','첫 스키 준비'],['resorts','스키장별 안내']];
export default function Guides(){
 return <div className={css.hub}>
 <Link href="/winter-travel">겨울여행으로 돌아가기</Link>
 <h1>스키장 날씨와 코스, 보드와 눈썰매 가이드</h1>
 <p>{description} 사진은 AI로 만든 예시이며 실제 시설과 다를 수 있습니다.</p>
 <nav className={css.jump}>{groups.map(([key,name])=><a key={key} href={'#'+key}>{key==="compare"?"날씨와 스키장 비교":name}</a>)}<Link href="/ski-stays">스키장 비교와 경비 계산</Link></nav>
 {groups.map(([key,name])=>{const items=guides.filter(a=>a.category===name);return <section key={key} id={key}><h2>{key==="compare"?"날씨와 스키장 비교":name} <small>{items.length}편</small></h2><Cards items={items}/></section>})}
 </div>
}
