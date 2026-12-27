"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import GameShare from "../GameShare";
import SoundToggle from "../SoundToggle";
import { Game, games, isBoard } from "./catalog";
import { silence, volume, setVolume, sfx } from "@/lib/sfx";
import "./arcade.css";

const controls: Record<Game, string> = {
  spires:
    "홀수는 해, 짝수는 달 팀이에요. 빈 받침이나 누구의 탑이든 한 층 올리세요. 세 번째 층을 놓은 팀은 즉시 2점을 받아요. 마을 상하좌우의 블록이 더 많은 팀이 마을을 차지해요. 같으면 중립이에요.",
  floe: "한 방향으로 빙산이나 끝에 닿을 때까지 미끄러져요. 빛나는 도착점을 세 번 고른 뒤 배달하세요. 흰 편지는 1점, 금색은 2점씩 한 번만 받아요. 마지막에 깃발에 멈추면 4점 추가!",
  sleuth:
    "세 단서를 보고 빈 땅을 골라 발굴하세요. 거리는 가로와 세로로 간 칸을 더해요. 대각선 한 칸은 두 칸으로 세요. 위와 아래는 줄 전체, 왼쪽과 오른쪽은 열 전체를 비교해요.",
  yut: "도·개·걸·윷·모는 1~5칸이에요. 윷과 모는 한 번 더 던져요. 차례가 바뀌면 다음 사람의 첫 윷은 자동으로 던져요. 모아 둔 결과를 원하는 순서로 고른 뒤 새 말을 내거나 빛나는 말을 직접 누르세요.",
  gates:
    "두 편으로 번갈아 나눠요. 이동과 방벽 선택을 마치면 상대 차례로 바로 넘어가요. 해오름은 위로, 달빛은 아래로 가요. 말을 누른 다음 초록색 목적지를 고르세요. 앞 대각선 한 칸으로 가거나 그 자리에 말이 있으면 그 너머 빈 곳으로 뛰어요.",
  voyage:
    "첫 출항 후에는 다음 사람 차례에 주사위가 자동으로 굴러요. 빛나는 두 섬 중 하나를 고르세요. 돛을 쓰면 한 칸 더 가요. 투표 때 돛이 다시 생겨요.",
  bloom:
    "초록색 +를 두 번 눌러요. 한 줄에 1점, 마지막 틈을 막으면 꽃밭에 적힌 점수도 받아요. 모든 울타리가 차면 다음 차례에 새 정원이 열려요.",
  orbit:
    "판을 짚거나 끌어서 조준하고 아래에서 세기를 조절해요. 행성과 벽에 튕겨 들어가도 돼요. 모두 발사한 뒤 안쪽 원부터 7·4·2점, 별에 가장 가까우면 3점 추가! 매 라운드 행성과 과녁이 이동해요.",
  orchard:
    "다른 분은 눈을 감고 내 차례에만 화면을 봐요. 나무의 숫자는 이번 수확량이에요. 금색 나무는 햇살 보너스 3개가 포함돼요. 같은 나무는 똑같이 나누고 나머지는 버려요. 아무도 고르지 않으면 다음에 4개 더 자라요. 네 종류를 모을 때마다 8점 추가!",
  relic:
    "광차에 실린 보석은 귀환해야 점수가 돼요. 낙석을 만나면 이번 차례에 보관함으로 지킨 보석만 남아요. 보관함은 한 판에 한 번! 2층 이상에서 귀환하거나 낙석으로 끝나면 다음 사람에게 낙석 한 번을 막는 안전줄을 줘요. 5층까지 가면 5점 추가!",
  beacon:
    "주황 점선에 민트색 틈을 맞춰요. 왼쪽 버튼으로 방향을 바꾸고 렌즈를 두 번까지 돌려요. 맞춘 렌즈는 고정되고 2점! 배를 구하면 4점 추가, 직전에 렌즈를 맞춰 둔 다른 사람도 2점을 받아요.",
  finger:
    "동시 터치는 두 명부터 3초 동안 자리를 정해요. ‘한 명씩 자리 선택’에서는 각자 한 곳을 고르고 ‘추적 시작’을 누르면 바로 출발해요.",
  reef: "왼쪽부터 윗니를 직접 누르거나 아래 번호를 고르세요. 이미 고른 이빨은 다시 누를 수 없어요.",
  vault:
    "위 숫자판에서 번호를 입력한 뒤 ‘결정’을 누르세요. 높고 낮다는 힌트를 보고 다음 사람이 남은 범위에서 골라요.",
  bridge:
    "왼쪽과 오른쪽이 총 여섯 번 표시돼요. 불이 꺼지면 본 순서대로 누르세요. 첫 실수에서 차례가 끝나요.",
  catch:
    "추격자를 고른 뒤 머리 부분을 톡톡 누르세요. 10초 동안 흰 고리 안을 누를 때마다 1점이에요. 가장 적게 잡은 한 명이 정해지면 동물이 화면 앞으로 튀어나와요.",
  roulette:
    "한 번 돌릴 때마다 빠진 이름을 확인하고 다음 사람이 버튼을 누르세요.",
  ladder: "각자 출발 번호를 고르세요. 공이 가로 막대를 만나면 옆줄로 이동해요.",
  pick: "각자 남은 카드 중 한 번호를 고르세요. 폭탄은 한 장뿐이에요.",
  dice: "차례가 오면 한 번만 던져요. 멈춘 뒤 숫자를 확인하고 다음 사람에게 넘기세요.",
  bomb: "시작하면 남은 시간이 보이지 않아요. ‘넘기기’를 눌러 화면에 나온 사람에게 차례를 넘기세요.",
  mission:
    "참가자 이름을 확인하고 미션 뽑기를 한 번 누르세요. 모두 동의한 가벼운 미션만 해요.",
  reaction:
    "내 시작 버튼을 누른 뒤 빨간불에는 기다리고 초록불에 게임 화면이나 버튼을 한 번 누르세요. 5초가 지나도 종료돼요.",
  slot: "두 장을 차례로 여세요. 같은 사진은 열린 채로 남고 다른 사진은 다시 닫혀요.",
  timer:
    "시작한 지 1.5초가 지나면 숫자가 가려져요. 5초가 됐다고 생각할 때 한 번 누르세요.",
  stop: "좌우로 움직이는 표시가 가운데 노란 칸의 중심에 닿을 때 멈추세요.",
  russian:
    "5초 동안 여행 짐 6개를 기억하세요. 섞여 나온 9개 중 6개를 순서와 관계없이 고르세요. 다시 누르면 뺄 수 있어요. 짐 싸기 완료를 눌러 정답을 확인하세요.",
  tap: "한 번 누를 때마다 1점이에요. 길게 누르고 있어도 점수가 늘지 않아요.",
  voice:
    "마이크를 허용하고 준비 중에는 조용히 기다리세요. 시작 신호가 보이면 모두 같은 거리에서 말하세요. 소리는 기기 안에서만 측정하며 녹음하지 않아요.",
  number:
    "위 숫자판을 이용해 각자 숫자 한 개를 입력하고 결정하세요. 마지막 사람이 끝나면 비밀 숫자가 공개돼요.",
  memory:
    "네 칸 중 한 칸씩 여덟 번 불이 켜져요. 순서대로 누르다가 틀리면 다음 사람에게 넘기세요.",
};
export default function GameScreen({
  id,
  children,
}: {
  id: Game;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [level, change] = useState(80);
  useEffect(() => change(volume()), []);
  const [large, set] = useState(false);
  const [title, rule, color] = games[id];
  useEffect(() => {
    const sync = () =>
      set(
        !!document.fullscreenElement &&
          document.fullscreenElement === ref.current,
      );
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) set(false);
    };
    const quiet = () => {
      if (document.hidden) silence();
    };
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("keydown", escape);
    document.addEventListener("visibilitychange", quiet);
    return () => {
      silence();
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("keydown", escape);
      document.removeEventListener("visibilitychange", quiet);
    };
  }, []);
  useEffect(() => {
    if (!large) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [large]);
  async function toggle() {
    if (large) {
      if (document.fullscreenElement === ref.current)
        await document.exitFullscreen().catch(() => {});
      set(false);
      return;
    }
    ref.current?.querySelector("details")?.removeAttribute("open");
    if (ref.current) ref.current.scrollTop = 0;
    set(true);
    // iPhone browsers without element fullscreen still get the fixed viewport.
    try {
      await ref.current?.requestFullscreen?.();
    } catch {}
  }
  return (
    <div
      ref={ref}
      className={
        "party game-" +
        id +
        (large ? " expanded" : "") +
        (id === "finger" ? " chase" : "")
      }
      style={{ "--accent": color } as React.CSSProperties}
    >
      <div
        className="cabinet"
        onClickCapture={(e) => {
          if (!(e.target as Element).closest("details"))
            ref.current
              ?.querySelector(".brief details[open]")
              ?.removeAttribute("open");
        }}
      >
        <nav>
          <Link href="/game">← 미니게임</Link>
          <button
            type="button"
            aria-pressed={large}
            className="expand-btn"
            onClick={toggle}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden
            >
              <path
                d={
                  large
                    ? "M7 2v5H2m16 0h-5V2M2 13h5v5m6 0v-5h5"
                    : "M2 7V2h5m6 0h5v5M2 13v5h5m6 0h5v-5"
                }
              />
            </svg>
            {large ? "축소" : "전체 화면"}
          </button>
          <SoundToggle />
          <label className="level">
            <span className="sr-only">효과음 크기</span>
            <input
              aria-label="효과음 크기"
              type="range"
              min="5"
              max="100"
              step="5"
              value={level}
              onChange={(e) => {
                setVolume(+e.target.value);
                change(+e.target.value);
              }}
              onPointerUp={() => sfx.safe()}
            />
          </label>
          <GameShare label="공유" text={title + " · " + rule} />
        </nav>
        <div className="brief">
          <h1>{title}</h1>
          <p>{rule}</p>
          <details>
            <summary>게임 방법과 미션</summary>
            <ol>
              <li>{controls[id]}</li>
              {[
                "catch",
                "stop",
                "reaction",
                "tap",
                "voice",
                "timer",
                "memory",
                "russian",
                "bridge",
                "bomb",
              ].includes(id) && (
                <li>
                  다른 앱으로 이동하면 진행 중인 도전은 취소돼요. 돌아와 같은
                  차례부터 다시 시작하세요.
                </li>
              )}
              <li>
                {id === "spires"
                  ? "각 팀이 4번씩 놓을 때마다 마을당 1점, 별 마을은 2점을 받아요. 마지막 정산은 두 배! 팀 안에서도 돌아가며 둬요. 동점은 공동 우승이에요."
                  : id === "sleuth"
                    ? "정답은 4점, 첫 두 단서로 후보를 좁혀 주는 힌트를 쓰면 2점이에요. 다음 사람은 새 문제를 풀어요. 점수가 같으면 공동 우승이에요."
                    : id === "floe"
                      ? "한 차례에 한 번만 마지막 이동을 되돌릴 수 있어요. 모두 같은 횟수만큼 새 항로에 도전해요. 동점이면 공동 우승이에요."
                      : id === "gates"
                        ? "이동 뒤 주황색 표시를 누르면 상대의 다음 한 수 동안 그 자리에 방벽을 세워요. 방벽은 편마다 두 번, 뛰어넘을 수 없어요. 아낄 수도 있어요. 반대편 끝줄은 상대 말이 서 있어도 들어가면 즉시 돌파예요. 먼저 두 말을 내보내거나 상대가 전진할 수 없으면 이겨요. 진 쪽의 한 명이 미션을 맡아요. 다시 두면 선공이 바뀌어요."
                        : id === "yut"
                          ? "오른쪽 아래에서 위로 출발해요. 오른쪽 위나 왼쪽 위 모서리, 한가운데에 정확히 멈추면 다음에 자동으로 지름길로 가요. 마지막 출발점을 지나야 완주예요."
                          : id === "voyage"
                            ? "목재 2개로 빈 섬에 항구를 짓거나 내 항구에 등대를 세워요. 이웃에 내 항구가 있으면 건설 보너스 2점! 다른 선장이 방문하면 항구 주인도 1점, 등대 주인은 2점을 받아요."
                            : isBoard(id)
                              ? "첫 사람만 시작을 누르면 이후에는 자동으로 차례가 넘어가요. 모두 같은 횟수만큼 진행해요. 최고점이 우승하고 최저점 한 명이 가족 미션을 맡아요. 동점은 시작할 때 무작위로 뽑아 둔 순서로 정해요."
                              : id === "finger"
                                ? "한 명이 정해지면 초기화하고 모두 새로 자리를 잡으세요."
                                : id === "bomb"
                                  ? "첫 사람이 시작을 누르는 순간 시간이 흐르고, 기기를 넘기는 동안에도 멈추지 않아요."
                                  : id === "mission"
                                    ? "이름은 입력한 순서로 표시돼요. 돌림판이 멈추면 결과가 확정돼요."
                                    : [
                                          "pick",
                                          "ladder",
                                          "reef",
                                          "vault",
                                          "roulette",
                                          "number",
                                          "dice",
                                          "slot",
                                        ].includes(id)
                                      ? "자동으로 차례가 넘어가요. 화면에 표시된 사람이 바로 이어 가세요."
                                      : "이름을 적은 순서대로 도전해요. 기기를 넘겨받고 내 이름의 시작 버튼을 누르면 바로 시작해요. 동점이면 해당자끼리 한 명을 뽑아요."}
              </li>
              {["sleuth", "spires", "floe"].includes(id) && (
                <li>
                  첫 사람만 시작을 눌러요. 선택을 확정하면 다음 차례로 바로
                  넘어가요. 최저점 중 한 명이 미션을 맡고, 모두 동점이면 다 함께
                  해요.
                </li>
              )}
              {id === "yut" && (
                <>
                  <li>
                    같은 편 말을 만나면 업고 함께 움직여요. 상대 말을 잡으면
                    출발 전으로 돌려보내고 다시 던져요. 윷·모로 잡은 경우에는
                    추가 던지기가 겹치지 않아요. 빽도와 낙은 없어요.
                  </li>
                  <li>
                    팀전은 참가 순서대로 번갈아 편을 나눠요. 팀마다 한 차례씩,
                    같은 팀 안에서도 돌아가며 던져요. 말이 모두 나면 승리하고,
                    다른 팀에서 완주 수가 가장 적은 팀의 한 명이 가족 미션을
                    맡아요. 동률은 추첨해요.
                  </li>
                </>
              )}
              {id === "voyage" && (
                <>
                  <li>
                    다른 선장의 항구에서 목재 2개를 내고 함께 등대를 지을 수
                    있어요. 주인이 거절하면 일반 방문으로 바뀌고 목재는
                    그대로예요.
                  </li>
                  <li>
                    별 표시가 붙은 바다는 2점 추가! 새로운 바다 도장은 1점,
                    4종을 다 모으면 5점 더 받고 새 도장책을 시작해요.
                  </li>
                  <li>
                    3라운드마다 모두 한 표씩 행사해요. 다음 투표까지 다수결로
                    고른 축제가 열리고, 동수면 둘 다 열려요.
                  </li>
                  <li>
                    모두 같은 횟수만큼 항해한 뒤 별이 가장 많으면 우승, 마지막
                    한 명은 가벼운 미션을 맡아요. 동점은 항구 수, 완성한 도장책
                    수, 출항 때 정한 추첨 순서로 나눠요.
                  </li>
                </>
              )}
            </ol>
          </details>
        </div>
        {children}
      </div>
    </div>
  );
}
