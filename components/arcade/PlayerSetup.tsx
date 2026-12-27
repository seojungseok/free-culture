"use client";
import { useEffect, useRef, useState } from "react";
import { sfx } from "@/lib/sfx";

const key = "party-players";
export function usePlayers() {
  const [names, change] = useState(["1번", "2번", "3번", "4번"]);
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) || "null");
      if (
        Array.isArray(saved) &&
        saved.length >= 2 &&
        saved.length <= 10 &&
        saved.every(
          (n) => typeof n === "string" && n.trim() && n.length <= 10,
        ) &&
        new Set(saved).size === saved.length
      )
        change(saved);
    } catch {}
  }, []);
  function remember(team: string[]) {
    change(team);
    try {
      sessionStorage.setItem(key, JSON.stringify(team));
    } catch {}
  }
  return { names, change, remember };
}

export default function PlayerSetup({
  names,
  change,
}: {
  names: string[];
  change: (names: string[]) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, edit] = useState<string[]>([]);
  const [error, warn] = useState("");
  function resize(count: number) {
    sfx.click();
    const next = names.slice(0, count);
    for (let i = names.length; i < count; i++) {
      let n = i + 1;
      while (next.includes(n + "번")) n++;
      next.push(n + "번");
    }
    change(next);
  }
  return (
    <>
      <div className="people">
        <label>
          참가 인원
          <select
            aria-label="참가 인원"
            value={names.length}
            onChange={(e) => resize(Number(e.target.value))}
          >
            {Array.from({ length: 9 }, (_, i) => (
              <option key={i} value={i + 2}>
                {i + 2}명
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          disabled={names.length >= 10}
          onClick={() => resize(names.length + 1)}
        >
          {names.length < 10 ? "참가 인원 늘리기" : "최대 10명"}
        </button>
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => {
            edit(names);
            warn("");
            dialog.current?.showModal();
          }}
        >
          이름 변경
        </button>
      </div>
      <dialog
        className="name-editor"
        ref={dialog}
        aria-label="참가자 이름 변경"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const team = draft.map((name, i) => name.trim() || i + 1 + "번");
            if (new Set(team).size !== team.length)
              return warn("같은 이름이 있어요. 서로 다른 이름을 적어 주세요.");
            change(team);
            dialog.current?.close();
          }}
        >
          <h2>참가자 이름 변경</h2>
          <div className="name-fields">
            {draft.map((n, i) => (
              <label key={i}>
                {i + 1}번 이름
                <input
                  maxLength={10}
                  value={n}
                  placeholder={i + 1 + "번"}
                  autoComplete="off"
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => {
                    warn("");
                    edit(draft.map((v, j) => (j === i ? e.target.value : v)));
                  }}
                />
              </label>
            ))}
          </div>
          {error && <p role="alert">{error}</p>}
          <footer>
            <button type="button" onClick={() => dialog.current?.close()}>
              취소
            </button>
            <button type="submit">저장</button>
          </footer>
        </form>
      </dialog>
    </>
  );
}
