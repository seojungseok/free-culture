"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import GameShare from "../GameShare";
import SoundToggle from "../SoundToggle";
import { Game, games } from "./catalog";
import { silence, volume, setVolume, sfx } from "@/lib/sfx";
import "./arcade.css";

const controls: Record<Game, string> = {
  finger:
    "동시 터치는 두 명부터 3초 동안 자리를 정해요. 마우스는 ‘한 명씩 자리 선택’에서 각자 한 곳을 누른 뒤 추적을 시작하세요.",
  reef: "왼쪽부터 윗니를 직접 누르거나 아래 번호를 고르세요. 이미 고른 이빨은 다시 누를 수 없어요.",
  vault:
    "위 숫자판에서 번호를 입력한 뒤 ‘결정’을 누르세요. 높고 낮다는 힌트를 보고 다음 사람이 남은 범위에서 골라요.",
  bridge:
    "왼쪽과 오른쪽이 총 여섯 번 표시돼요. 불이 꺼지면 본 순서대로 누르세요. 첫 실수에서 차례가 끝나요.",
  catch:
    "추격자를 고른 뒤 머리 부분을 톡톡 누르세요. 머리를 따라가는 흰 고리 안을 누르면 한 마리로 세요.",
  roulette:
    "한 번 돌릴 때마다 빠진 이름을 확인하고 다음 사람이 버튼을 누르세요.",
  ladder: "각자 출발 번호를 고르세요. 공이 가로 막대를 만나면 옆줄로 이동해요.",
  pick: "각자 남은 카드 중 한 번호를 고르세요. 폭탄은 한 장뿐이에요.",
  dice: "차례가 오면 한 번만 던져요. 멈춘 뒤 숫자를 확인하고 다음 사람에게 넘기세요.",
  bomb: "시작하면 남은 시간이 보이지 않아요. ‘넘기기’를 눌러 화면에 나온 사람에게 차례를 넘기세요.",
  mission:
    "참가자 이름을 확인하고 미션 뽑기를 한 번 누르세요. 모두 동의한 가벼운 미션만 해요.",
  reaction:
    "도전 시작을 누른 뒤 빨간불에는 기다리고 초록불에 게임 화면이나 버튼을 한 번 누르세요. 5초가 지나도 종료돼요.",
  slot: "두 장을 차례로 여세요. 같은 사진은 열린 채로 남고 다른 사진은 다시 닫혀요.",
  balloon: "한 명당 한 번씩 펌프를 누르세요. 터지는 크기는 매 판 달라요.",
  timer:
    "시작한 지 1.5초가 지나면 숫자가 가려져요. 5초가 됐다고 생각할 때 한 번 누르세요.",
  stop: "좌우로 움직이는 표시가 가운데 노란 칸의 중심에 닿을 때 멈추세요.",
  russian:
    "준비물 여덟 개가 차례로 빛나요. 마지막 불이 꺼지면 처음부터 순서대로 고르세요.",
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
      <div className="cabinet">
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
            {large ? "축소" : "큰 화면"}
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
            <summary>게임 방법과 벌칙 규칙</summary>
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
                {id === "finger"
                  ? "같은 자리로 계속하면 세 명부터 직전 담당자의 자리는 한 판 쉬어요."
                  : "같은 멤버로 계속하면 세 명부터 직전 담당자는 한 판 쉬어요. 순서는 다시 섞고, 점수가 같으면 해당자끼리 뽑아요."}
              </li>
              <li>
                두 명은 둘 다 계속 참여해요. 결과를 바꾸려면 한 번만 다른
                참가자를 무작위로 뽑을 수 있어요. 벌칙은 그대로예요.
              </li>
            </ol>
          </details>
        </div>
        {children}
      </div>
    </div>
  );
}
