export const games = {
  finger: [
    "손가락 추격전",
    "두 명 이상 자리를 잡으세요. 마지막에 잡힌 한 명이 벌칙을 맡아요.",
    "#9be768",
  ],
  reef: [
    "상어의 이빨",
    "돌아가며 이빨을 하나씩 누르세요. 상어가 입을 닫으면 그 차례의 사람이 걸려요.",
    "#53d7ff",
  ],
  vault: [
    "비밀 번호 찾기",
    "1~99 사이 번호를 좁혀 가세요. 비밀 번호를 맞힌 사람이 걸려요.",
    "#ffc252",
  ],
  bridge: [
    "빙하 건너기",
    "한 줄에 한 칸만 안전해요. 길을 외워 건넌 거리가 가장 짧으면 걸려요.",
    "#89ecff",
  ],
  catch: [
    "뱀 잡기",
    "10초 동안 도망치는 머리를 잡으세요. 가장 적게 잡으면 걸려요.",
    "#efba51",
  ],
  roulette: [
    "탈출 돌림판",
    "돌릴 때마다 한 명씩 탈출! 마지막까지 남으면 걸려요.",
    "#ff709f",
  ],
  ladder: [
    "사다리타기",
    "서로 다른 출발선을 고르고 선을 따라가세요. 빨간 칸에 닿으면 걸려요.",
    "#4edcfa",
  ],
  pick: [
    "제비뽑기",
    "한 장씩 뒤집어 폭탄 카드를 뽑은 사람이 걸려요.",
    "#ffad60",
  ],
  dice: [
    "주사위 대결",
    "한 명씩 던져 가장 작은 눈이 나오면 걸려요.",
    "#b596ff",
  ],
  bomb: [
    "시간 폭탄 돌리기",
    "버튼을 눌러 다음 사람에게 넘기세요. 터질 때 들고 있으면 걸려요.",
    "#ff7154",
  ],
  mission: [
    "미션 돌림판",
    "한 번 돌려 미션을 맡을 한 명과 할 일을 함께 뽑아요.",
    "#ffd564",
  ],
  reaction: [
    "반응속도 대결",
    "초록불이 켜지면 누르세요. 가장 느리면 걸려요. 미리 누르면 5초로 기록돼요.",
    "#95ef74",
  ],
  slot: [
    "여행 짝 맞추기",
    "사진 네 쌍을 모두 찾으세요. 카드를 가장 많이 뒤집으면 걸려요.",
    "#58e2bb",
  ],
  balloon: [
    "풍선 터뜨리기",
    "차례로 한 번씩 바람을 넣어요. 풍선을 터뜨리면 걸려요.",
    "#ff709f",
  ],
  timer: [
    "근접 타이머",
    "숫자가 사라져도 속으로 5초를 세세요. 오차가 가장 크면 걸려요.",
    "#59d5ff",
  ],
  stop: [
    "멈춰! 바 스톱",
    "바늘이 정중앙에 왔을 때 누르세요. 중심에서 가장 멀면 걸려요.",
    "#fbb756",
  ],
  russian: [
    "배낭 기억하기",
    "여행 짐 6개를 기억하고 배낭을 채우세요. 가장 적게 맞히면 걸려요.",
    "#ff8258",
  ],
  tap: [
    "연타 대결",
    "5초 동안 최대한 많이 누르세요. 가장 적게 누르면 걸려요.",
    "#ffa549",
  ],
  voice: [
    "목소리 대결",
    "3초 동안 편하게 말하세요. 주변 소리를 뺀 최고 점수가 가장 낮으면 걸려요.",
    "#f994d4",
  ],
  number: [
    "비밀 숫자 피하기",
    "1~100 중 하나를 골라요. 숨겨진 숫자와 가장 가까우면 걸려요.",
    "#ff8b57",
  ],
  memory: [
    "기억력 순서",
    "불이 들어온 순서대로 누르세요. 가장 적게 맞히면 걸려요.",
    "#bc93ff",
  ],
} as const;
export type Game = keyof typeof games;
export const iconUrl = (id: Game) => `/arcade/${id}.webp?v=studio1`;
export type Motion = {
  phase: string;
  count?: number;
  path?: number[];
  exit?: number;
  value: number;
  pulse: number;
  points?: number[][];
  bite?: boolean;
  mild?: boolean;
  used?: number[];
  face?: number;
  started?: number;
  until?: number;
};
export const random = (n: number) => Math.floor(Math.random() * n);
export function mix<T>(array: T[]) {
  const a = array.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const toothCount = (players: number) =>
  Math.floor(10 / players) * players;
