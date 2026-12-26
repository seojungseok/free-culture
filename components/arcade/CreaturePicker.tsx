import type { Bug } from "./bugs";
export type Creature = Bug | "snake";
export const animals = {
  snake: "뱀",
  roach: "바퀴벌레",
  ant: "개미",
  centipede: "돈벌레",
};
export default function CreaturePicker({
  animal,
  pick,
}: {
  animal: Creature;
  pick: (a: Creature) => void;
}) {
  return (
    <div
      className="my-3 grid grid-cols-4 gap-1"
      role="group"
      aria-label="추격자 선택"
    >
      {(Object.keys(animals) as Creature[]).map((a) => (
        <button
          key={a}
          aria-pressed={a === animal}
          className={
            "rounded-xl py-3 text-sm font-bold " +
            (animal === a ? "bg-lime-300 text-black" : "bg-white/10 text-white")
          }
          onClick={() => pick(a)}
        >
          {animals[a]}
        </button>
      ))}
    </div>
  );
}
