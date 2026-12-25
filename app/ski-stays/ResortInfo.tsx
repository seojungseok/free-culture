import CourseView from './CourseView';
import Link from 'next/link';
import resorts from '@/data/ski-stays.json';
import points from '@/data/ski-points.json';
import guides from '@/data/ski-guides.json';
import stories from '@/data/ski-stories.json';
import profiles from '@/data/ski-profiles.json';
import {getTourById} from '@/lib/tour';
import CopyAddress from './CopyAddress';
import css from './resort.module.css';

export default function ResortInfo({id,compact=false}:{id:string;compact?:boolean}){
 const profile=profiles[id as keyof typeof profiles];
 const resort=resorts.find(s=>s.id===id)!;
 const route='/ski-stays/guides/'+guides.find(g=>g.category==='스키장별 안내'&&g.ids[0]===id)!.slug;
 const official=points.find(p=>p.id===id)!.links[0][1];
 const spots=stories[id as keyof typeof stories].spots;
 return <div className={css.box} data-resort={id}>
   <div className={css.top}>
    <b>{resort.resort} 주소</b>
    <div className={css.address}>{profile.address}</div>
    <div className={css.row}>
     <a className={css.map} href={'https://map.naver.com/p/search/'+encodeURIComponent(profile.address)} target="_blank" rel="noopener noreferrer">지도 보기 ↗</a>
     <CopyAddress value={profile.address}/>
     <a href={official} target="_blank" rel="noopener noreferrer">공식 안내 ↗</a>
    </div>
    <div className={css.hint}>{profile.arrival}</div>
   </div>
   {compact?<Link className={css.more} href={route+'#slopes'}>코스별 난이도와 길이 · 편의시설 보기 →</Link>:<>
    <nav aria-label="스키장 정보 바로가기" className={css.row}>
     <a href="#slopes">코스별 난이도</a><a href="#facilities">주변 시설</a><a href="#course-guide">코스 상세</a><a href="#weather">시간별 날씨</a>
    </nav>
    <div id="slopes" className={css.block}>
     <h2>코스별 난이도와 길이</h2>
     <div className={css.hint}>{profile.note} 당일 개방 여부는 현장 운영표를 확인하세요.</div>
     <CourseView courses={profile.courses} resort={resort.resort}/>
     <a className={css.more} href={profile.map} target="_blank" rel="noopener noreferrer">{profile.mapLabel} ↗</a>
    </div>
    <div id="facilities" className={css.block}>
      <h2>편의시설과 주변 명소</h2>
      <dl>{profile.facilities.map(([label,body])=><div key={label}><dt>{label}</dt><dd>{body}</dd></div>)}</dl>
      <div className={css.row}>{spots.map(([spot])=>{
       const place=getTourById(spot);
       return place?<Link key={spot} href={'/places/spot/'+spot} prefetch={false}>{place.title} →</Link>:null
      })}</div>
      <div className={css.hint}>주변 명소는 별도 이동이 필요할 수 있어요. 장소별 주소와 운영일을 확인하세요.</div>
    </div>
   </>}
 </div>
}
