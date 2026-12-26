/** 두 장소 좌표 간 직선거리. 실제 도보 거리나 이동 시간으로 환산하지 않는다. */
export function formatDateDistance(meters: number) {
  return "직선 약 " + (meters < 1000 ? Math.round(meters / 10) * 10 + "m" : (meters / 1000).toFixed(1) + "km");
}
