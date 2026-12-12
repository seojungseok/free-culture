import Link from 'next/link';
import guides from '@/data/ski-guides.json';
import {getPublicWinterCourses} from '@/lib/winterCourses';
import {winterCourseImage} from '@/lib/winterCourseImage.mjs';
import styles from './HomeExplorer.module.css';

export default function HomeWinterCourses() {
  const courses = getPublicWinterCourses();
  if (!courses.length) return null;
  const gangwon = courses.filter(c => c.id.startsWith('gangwon-') && c.duration === '당일');
  const featured = [
    gangwon[0],
    gangwon.find(c => c.city !== gangwon[0]?.city),
    courses.find(c => c.area === '경기' && c.duration === '당일'),
    courses.find(c => c.area === '서울' && c.duration === '1박2일'),
  ].filter((c): c is typeof courses[number] => !!c);
  const preview = [...featured, ...courses.filter(course => !featured.includes(course))].slice(0, 4);

  return <>
  <section className={styles.skiFeature} aria-labelledby="home-ski-title">
    <div className={styles.sectionHeading}>
      <h2 id="home-ski-title">스키와 눈썰매장</h2>
      <Link href="/ski-stays/guides" className={styles.moreLink}>30편 보기 ›</Link>
    </div>
    <div className={styles.skiGrid}>
      {['gangwon-weather','pyeongchang-three','gangwon-sled-comparison'].map(slug=>{
        const item=guides.find(g=>g.slug===slug)!;
        return <Link className={styles.snowCard} key={slug} href={'/ski-stays/guides/'+slug} prefetch={false}>
          <img src={'/ski-photos/'+item.image+'-w640.webp'} width={640} height={427} loading="lazy" decoding="async" alt=""/>
          <h3>{item.title}</h3>
        </Link>;
      })}
    </div>
    <div className={styles.snowNav}><Link href="/ski-stays">스키장 숙소 12곳 비교</Link><Link href="/ski-stays/guides#sled">눈썰매장 10편</Link><Link href="/ski-stays/guides#start">첫 스키 준비</Link></div>
    <small className={styles.skiCaption}>스키 사진은 여행 분위기를 담은 AI 연출 이미지입니다.</small>
  </section>
  <section className={styles.winterSection} aria-labelledby="home-winter-title">
    <div className={styles.sectionHeading}>
      <h2 id="home-winter-title">겨울여행 <span className={styles.courseCount}>{courses.length}코스</span></h2>
      <Link href="/winter-travel" aria-label="겨울여행 코스 더보기" className={styles.moreLink}>더보기 <span aria-hidden="true">›</span></Link>
    </div>
    {gangwon.length > 0 && <Link className={styles.gangwon} prefetch={false} href="/winter-travel?area=강원&duration=daytrip&collection=gangwon-20">강원도 당일치기 {gangwon.length}코스 모아보기 <span aria-hidden="true">→</span></Link>}
    <div className={styles.winterGrid} data-home-winter-cards>{preview.map(course => {
      const image = winterCourseImage(course);
      return <article key={course.slug} className={[styles.card, styles.winterCard].join(' ')}>
        <Link href={'/winter-travel/' + course.slug} prefetch={false} className={styles.cardLink}>
          <div className={styles.cardImage}>
            {image && <img src={image.src} style={image.usage==='original-only'?{objectFit:'contain'}:undefined} alt={image.alt || course.title} width={640} height={400} loading="lazy" decoding="async"/>}
            <span className={styles.locationBadge}>{[course.area, course.city, course.duration === '당일' ? '당일치기' : '1박 2일'].filter(Boolean).join(' · ')}</span>
          </div>
          <div className={styles.cardBody}><h3>{course.title}</h3><p className={styles.route}>{course.stops.map(stop => stop.name).join(' → ')}</p>
            {image?.usage==='original-only'&&<small className={styles.skiCaption}>{image.credit} · 자료 사진</small>}</div>
        </Link>
      </article>;
    })}</div>
  </section>
  </>;
}
