import Link from 'next/link';
import {filterExperiences} from '@/lib/experienceData';
import ExperienceCard from './ExperienceCard';
import styles from './ExperienceBrowser.module.css';

export default function ExperienceHome({items,places=[]}:{items:ReturnType<typeof filterExperiences>;places?:{title:string;href:string;image:string;area?:string}[]}) {
  return <section className={[styles.page, styles.homeSection].join(' ')} aria-labelledby="home-public-discovery">
    <div className={styles.homeHeading}>
      <h2 id="home-public-discovery">지역별 체험·교육</h2>
      <Link href="/experiences" aria-label="지역별 체험·교육 더보기">더보기 <span aria-hidden="true">›</span></Link>
    </div>
    {places.length>0 && <p className="mt-2 text-sm leading-6 text-slate-600">체험 장소의 프로그램 일정과 신청 방법은 방문 전 시설에 확인해 주세요.</p>}
    {items.length + places.length > 0 ? <div className={[styles.grid, styles.homeGrid].join(' ')} data-home-experience-cards>
      {items.map(item => <ExperienceCard home key={item.kind + item.id} item={item} heading="h3"/>)}
      {places.map(place=><article key={place.href} className={styles.card}>
        <Link href={place.href} className={styles.cardLink} prefetch={false}>
          <div className={styles.cardImage}>
            <img className="h-full w-full object-cover" src={place.image} width="360" height="225" loading="lazy" alt=""/>
            <span className={styles.cardTopic}>체험 장소</span>
          </div>
          <div className={styles.cardBody}><p className={styles.cardRegion}>{place.area}</p><h3>{place.title}</h3>
            <span className={styles.cardDetail}>체험 안내 보기 ›</span></div>
        </Link>
      </article>)}
    </div> : <p>현재 접수를 확인한 체험이 없습니다. <Link href="/weekend">이번 주말 행사 보기 →</Link></p>}
  </section>;
}
