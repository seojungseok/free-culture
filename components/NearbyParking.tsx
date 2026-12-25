import styles from "./NearbyParking.module.css";
import { parkingFor, parkingSnapshot, PARKING_SOURCE } from "@/lib/parking";
import ParkingAvailability from "./ParkingAvailability";

const DAYS: [string, string][] = [
  ["Monday", "월요일"], ["Tuesday", "화요일"], ["Wednesday", "수요일"],
  ["Thursday", "목요일"], ["Friday", "금요일"], ["Saturday", "토요일"],
  ["Sunday", "일요일"], ["Holiday", "공휴일"],
];

export default function NearbyParking({
  lon, lat, area, address, title = "근처 주차장",
}: {
  lon: number; lat: number; area: string; address?: string; title?: string;
}) {
  const lots = parkingFor({ lon, lat, area, address });
  if (!lots.length) return null;
  const fresh = Date.now()-Date.parse(parkingSnapshot.collectedAt) <= 216*3600000;

  return (
    <section className={styles.panel} aria-label={title}>
      <div className={styles.head}>
        <h2>{title} <span>{lots.length}</span></h2>
        <span>직선거리 700m 이내</span>
      </div>
      {lots.map(lot => {
        const conflict = lot.feeType === "무료" && (!!lot.basicWon || !!lot.extraWon);
        const fee = !fresh || conflict ? "요금 현장 확인"
          : lot.basicMinutes && lot.basicWon ? `${lot.basicMinutes}분 ${lot.basicWon.toLocaleString("ko-KR")}원`
          : lot.feeType === "혼합" ? "조건별 요금" : lot.feeType || "요금 미확인";
        const hours = DAYS.filter(([key]) => lot.hours?.[key]);
        const sameHours = hours.length === DAYS.length && hours.every(([key]) => lot.hours?.[key] === lot.hours?.Monday);
        const live = fresh && !!lot.realtimePage;
        return (
          <article key={lot.id} className={styles.row}>
            <details name="nearby-parking">
              <summary>
                <span className={styles.cells}>
                  <strong>{lot.name}</strong>
                  <span>{Math.max(1, Math.round(lot.distanceKm * 100)) * 10}m</span>
                  <b>{fee}</b>
                  <span>{fresh && lot.spaces ? `총 ${lot.spaces}대` : "규모 미확인"}</span>
                  <span className={live ? styles.live : undefined}>{live ? "빈자리 조회" : "빈자리 정보 없음"}</span>
                </span>
              </summary>
              <div className={styles.info}>
                <p>{lot.address}</p>
                {fresh && !conflict && !!lot.freeMinutes && <p>기본 무료 시간 {lot.freeMinutes}분</p>}
                {fresh && !conflict && !!lot.basicWon && !!lot.extraMinutes && !!lot.extraWon &&
                  <p>추가 {lot.extraMinutes}분당 {lot.extraWon.toLocaleString("ko-KR")}원</p>}
                {fresh && hours.length > 0 && (sameHours ? <p>매일 {lot.hours?.Monday}</p> :
                  <ul>{hours.map(([key,label]) => <li key={key}>{label} · {lot.hours?.[key]}</li>)}</ul>)}
                {live ? <ParkingAvailability id={lot.id} spaces={lot.spaces}/> : <p>빈자리 정보 없음</p>}
                <p>실제 이동 거리와 입차 조건은 다를 수 있어요. 방문지 전용 주차장이 아닐 수 있습니다.</p>
              </div>
            </details>
            <a className={styles.map} href={`https://map.naver.com/p/search/${encodeURIComponent(lot.address + " " + lot.name)}`} aria-label={`${lot.name} 지도 보기 (새 창)`} target="_blank" rel="noopener noreferrer">지도 ↗</a>
          </article>
        );
      })}
      <div className={styles.note}>
        <p>{fresh ? "이름을 누르면 운영시간과 빈자리 정보가 펼쳐져요." : "요금과 운영시간은 주차장에 확인해 주세요."}</p>
        <a href={PARKING_SOURCE} target="_blank" rel="noopener noreferrer" className="underline">한국교통안전공단 주차정보</a>
        {" · "}{new Date(Date.parse(parkingSnapshot.collectedAt)+32400000).toISOString().slice(0,10)} 수집
      </div>
    </section>
  );
}
