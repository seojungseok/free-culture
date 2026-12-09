import Link from 'next/link';
import skiStays from '@/data/ski-stays.json';
import stories from '@/data/ski-stories.json';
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
      <h2 id="home-ski-title">스키장 <span className={styles.courseCount}>숙소와 주변 여행지</span></h2>
      <Link href="/ski-stays" prefetch={false} className={styles.moreLink}>12곳 모두 보기 <span aria-hidden="true">›</span></Link>
    </div>
    <div className={styles.skiGrid}>
      {[0,7,9].map(index=>{
        const item=skiStays[index], story=stories[item.id as keyof typeof stories];
        const picture='/ski-photos/'+String(index+1).padStart(2,'0');
        return <Link className={styles.skiStory} key={item.id} href={'/ski-stays/'+item.id} prefetch={false}>
          <img src={picture+'-w640.webp'} width={640} height={427} loading="lazy" decoding="async" alt=""/>
          <div><span>{item.region} {item.city}</span><h3>{story.title}</h3></div>
        </Link>;
      })}
    </div>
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
