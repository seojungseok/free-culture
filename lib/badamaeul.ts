// 2026-12-17 업체 정정 요청·명함 기준. 공공데이터 재수집 때도 우선한다.
export const badaId = "2870121";
export const badaPhone = "010-4236-5747";
export const badaAddress = "강원특별자치도 강릉시 강동면 정동등명길 23";
export const badaHours = [
  { label: "월~목", days: ["Monday", "Tuesday", "Wednesday", "Thursday"], opens: "10:00", closes: "22:30" },
  { label: "금~일", days: ["Friday", "Saturday", "Sunday"], opens: "10:00", closes: "23:00" },
];
export const badaIntro = {
  usetime: badaHours.map(h => h.label + " " + h.opens + "~" + h.closes).join(" / "),
  restdate: undefined,
  infocenter: badaPhone,
  firstmenu: "대게회세트",
  treatmenu: "대게세트, 모둠회, 물회, 회덮밥, 꽃게라면, 전복죽, 우럭매운탕",
  contentUpdatedAt: "2026-12-17T20:47:00+09:00",
};

export function correctedRestaurant<T extends {id: string}>(row: T): T {
  return row.id === badaId ? { ...row, addr: badaAddress, tel: badaPhone } : row;
}
