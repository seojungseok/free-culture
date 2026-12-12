import Link from 'next/link';
import guides from '@/data/ski-guides.json';
import css from './guides.module.css';

const alts='해 질 무렵 슬로프를 보는 가족|아이와 함께 천천히 내려오는 강사|리프트로 이동하는 두 사람|저녁에 스키장 식당가를 걷는 일행|아침 햇살을 받은 정설 구간|눈을 가르며 도는 스노보더|스키를 들고 이동하는 여행객|눈꽃이 핀 능선과 굽이진 슬로프|숙소 사이로 걸어가는 가족|산 위를 오가는 곤돌라|눈 덮인 산을 바라보는 가족|고글과 턱끈을 점검하는 보호자|트렁크에서 짐을 꺼내는 가족|멈추는 자세를 배우는 어린이들|눈 내리는 밤 조명 아래 스키어|숙소 거실에 모인 가족|눈 위에 앉아 놀고 있는 가족|고글과 방한 장갑, 비니|기차 창문 너머 설경과 배낭|눈발에 흐려진 산과 슬로프 조명|렌털 매장에서 부츠를 신는 모습|숙소 입구에 걸어 둔 스키복과 헬멧|해가 진 뒤 조명을 켠 슬로프|빨간 썰매를 끌고 가는 아이와 어른|여행 경비를 계산할 계산기와 카드|눈 덮인 산을 바라보며 차린 아침상|곤돌라 아래 알록달록한 썰매 튜브|튜브를 들고 올라가는 가족|안전망 밖에서 바라본 두 줄의 썰매 코스|눈오리를 만드는 아이|파란 튜브로 눈 언덕을 내려오는 어린이|눈밭에 놓인 분홍 튜브와 빨간 튜브|아이의 헬멧을 살펴보는 보호자|썰매장이 보이는 창가의 코코아와 장갑|강변에 조성된 눈썰매장 예시|소나무 아래 놓인 썰매와 눈사람'.split('|');
export const photo=(n:number)=>'/ski-photos/'+String(n).padStart(2,'0');
export const base='/ski-stays/guides';
export function Scene({n,lead=false}:{n:number;lead?:boolean}){
 const src=photo(n);
 return <figure className={css.scene}><img src={src+'.webp'} srcSet={src+'-w640.webp 640w, '+src+'.webp 1200w'} sizes="(max-width: 820px) 94vw, 780px" width="1200" height="800" loading={lead?'eager':'lazy'} alt={alts[n-1]+' · AI 연출'}/><figcaption>{alts[n-1]} · AI 연출{lead?' 이미지로 실제 시설과 다릅니다.':''}</figcaption></figure>;
}
export function Cards({items}:{items:typeof guides}){
 return <div className={css.grid}>{items.map(a=><Link prefetch={false} href={base+'/'+a.slug} key={a.slug}><img src={photo(a.image)+'-w640.webp'} loading="lazy" width="640" height="427" alt=""/><h3>{a.title}</h3></Link>)}</div>
}
