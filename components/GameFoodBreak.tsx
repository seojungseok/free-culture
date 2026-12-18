"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import feed from "@/data/coupang-winter-food.json";
import { approved, disclosure, type Food } from "@/lib/winter-food";
import { affiliateTrack } from "@/lib/affiliate-track";
import styles from "./GameFoodBreak.module.css";

type ShowFood = (resume?: () => void) => void;
const GameBreak = createContext<ShowFood>(resume => resume?.());
export const useGameBreak = () => useContext(GameBreak);

// Use the daily snapshot immediately. A slow network must never interrupt a round.
export default function GameFoodBreak({ children }: { children: ReactNode }) {
  const page = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const resume = useRef<(() => void) | undefined>(undefined);
  const last = useRef<string | null>(null);
  const seen = useRef(new Set<string>());
  const [items, setItems] = useState<Food[]>([]);
  const [index, setIndex] = useState(0);
  const food = items[index];

  function showFood(afterClose?: () => void) {
    const now = Date.now();
    const list = feed.products.filter(p => approved(p, now));
    if (!list.length || !dialog.current?.showModal) {
      afterClose?.();
      return;
    }
    resume.current = afterClose;
    seen.current.clear();
    const prev = list.findIndex(p => p.id === last.current);
    setIndex(prev < 0 ? Math.floor(Math.random() * list.length) : (prev + 1) % list.length);
    setItems(list);
  }

  function dismiss() {
    dialog.current?.close();
    setItems([]);
    const next = resume.current;
    resume.current = undefined;
    next?.();
  }

  useEffect(() => { showFood(); }, []);
  useEffect(() => {
    if (!food) return;
    last.current = food.id;
    dialog.current?.showModal();
    const expires = Date.parse(food.checkedAt) + 7 * 86400000;
    const timeout = setTimeout(dismiss, Math.max(0, expires - Date.now()));
    return () => clearTimeout(timeout);
  }, [food]);

  function skipBrokenImage() {
    if (items.length <= 1) return dismiss();
    setItems(items.filter(p => p.id !== food.id));
    setIndex(index % (items.length - 1));
  }

  return (
    <GameBreak.Provider value={showFood}>
      {children}
      <dialog ref={dialog} className={styles.dialog} aria-labelledby="food-title"
        onCancel={e => { e.preventDefault(); dismiss(); }}
        onClick={e => { if (e.target === e.currentTarget) dismiss(); }}>
        {food && <div className={styles.panel}>
          <header className={styles.header}>
            <h2 id="food-title">겨울 먹거리</h2>
            <button type="button" onClick={dismiss} aria-label="닫기">×</button>
          </header>
          <div className={styles.body}>
            <div className={styles.photo}>
              {items.length > 1 && <button type="button" aria-label="이전 먹거리"
                onClick={() => setIndex((index + items.length - 1) % items.length)}>‹</button>}
              <img key={food.id} src={food.image} width={200} height={200} alt=""
                onError={skipBrokenImage} onLoad={() => {
                  if (!dialog.current?.open || seen.current.has(food.id)) return;
                  seen.current.add(food.id);
                  affiliateTrack("affiliate_impression", "coupang", "popup", page, Number(food.id));
                }}/>
              {items.length > 1 && <button type="button" aria-label="다음 먹거리"
                onClick={() => setIndex((index + 1) % items.length)}>›</button>}
            </div>
            <div aria-live="polite" aria-atomic="true">
              {items.length > 1 && <span className={styles.count}>{index + 1} / {items.length}</span>}
              <p className={styles.name}>{food.name}</p>
            </div>
            <p className={styles.notice}>{disclosure}</p>
          </div>
          <div className={styles.actions}>
            <button type="button" onClick={dismiss}>게임 계속하기</button>
            <a href={food.url} target="_blank" rel="sponsored nofollow noopener noreferrer"
              data-affiliate-provider="coupang" aria-label={food.name + " 쿠팡에서 보기 (새 창)"}
              onClick={e => {
                if (!approved(food, Date.now())) e.preventDefault();
                else affiliateTrack("affiliate_click", "coupang", "popup", page, Number(food.id));
                dismiss();
              }}>쿠팡에서 보기 ↗</a>
          </div>
        </div>}
      </dialog>
    </GameBreak.Provider>
  );
}
