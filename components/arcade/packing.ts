// Each trip has nine plausible choices. Pack the six actually shown.
export const trips = [
  {
    title: "숲속 캠핑",
    items: [
      "⛺ 텐트",
      "🔦 손전등",
      "🧭 나침반",
      "🪵 장작",
      "🥾 등산화",
      "🧤 장갑",
      "🧴 기피제",
      "🫖 주전자",
      "🧻 휴지",
    ],
  },
  {
    title: "바닷가 물놀이",
    items: [
      "🥽 물안경",
      "🛟 튜브",
      "🩴 슬리퍼",
      "🧴 선크림",
      "🧢 모자",
      "🩱 수영복",
      "🕶️ 선글라스",
      "🏖️ 파라솔",
      "🪣 모래통",
    ],
  },
  {
    title: "한강 피크닉",
    items: [
      "🥪 샌드위치",
      "🍎 사과",
      "🧃 주스",
      "🏸 라켓",
      "📷 카메라",
      "⚽ 축구공",
      "🧺 바구니",
      "🃏 카드",
      "📖 책",
    ],
  },
  {
    title: "겨울 눈썰매",
    items: [
      "🛷 썰매",
      "🧣 목도리",
      "🧤 장갑",
      "🥽 고글",
      "🧥 외투",
      "🧦 양말",
      "🥾 방한화",
      "🍫 초콜릿",
      "☕ 코코아",
    ],
  },
  {
    title: "기차 여행",
    items: [
      "🎫 승차권",
      "🔌 충전기",
      "📖 책",
      "🎧 헤드폰",
      "🍙 주먹밥",
      "🧃 음료",
      "🎮 게임기",
      "📷 카메라",
      "☂️ 우산",
    ],
  },
];
export function packRound(previous: number) {
  const trip =
    (previous +
      1 +
      Math.floor(Math.random() * (trips.length - (previous >= 0 ? 1 : 0)))) %
    trips.length;
  const choices = trips[trip].items.map((_, i) => i);
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [choices[i], choices[j]] = [choices[j], choices[i]];
  }
  return { trip, seq: choices.slice(0, 6) };
}
export function checkPack(trip: number, seq: number[], picked: number[]) {
  const missing = seq.filter((i) => !picked.includes(i));
  return {
    hits: seq.length - missing.length,
    note: missing.length
      ? "빠진 짐 · " +
        missing.map((i) => trips[trip].items[i].split(" ")[1]).join(", ")
      : "모두 챙겼어요!",
  };
}
