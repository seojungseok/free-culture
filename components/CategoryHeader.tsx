import type { ReactNode } from "react";
import { Container } from "./Band";

const categories = {
  "events": ["🎭", "문화행사", "#edf4ff"],
  "free": ["🎟️", "무료행사", "#edf4ff"],
  "experiences": ["🔬", "체험·교육", "#edf4ff"],
  "places": ["🌿", "나들이", "#edf4ff"],
  "course": ["🗺️", "여행코스", "#e7f7f3"],
  "city-tour": ["🚌", "시티투어", "#e7f7f3"],
  "winter-travel": ["❄️", "겨울여행", "#e7f7f3"],
  "ski-stays": ["🎿", "스키장", "#e7f7f3"],
  "kids": ["👨‍👩‍👧", "아이와 함께", "#fff2e6"],
  "playgrounds": ["🛝", "놀이터", "#fff2e6"],
  "pet-travel": ["🐾", "반려동물 여행", "#fff2e6"],
  "date": ["💛", "데이트", "#fff2e6"],
  "camping": ["⛺", "캠핑", "#f3efff"],
  "weekend-prep": ["🧺", "캠핑요리", "#f3efff"],
  "food": ["🍽️", "맛집탐방", "#f3efff"],
  "game": ["🎮", "미니게임", "#f3efff"],
} as const;

export default function CategoryHeader({category, description, action}: {
  category: keyof typeof categories;
  description?: ReactNode;
  action?: ReactNode;
}) {
  const [icon, name, backgroundColor] = categories[category];
  return (
    <header className="border-b border-line bg-white text-ink">
      <Container className="flex flex-wrap items-center justify-between gap-2 py-4 sm:py-5">
        <div className="grid min-w-0 grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1 sm:gap-x-4">
          <span aria-hidden="true" className={`grid size-10 place-items-center rounded-2xl text-xl sm:size-14 sm:text-[27px] ${description ? "sm:row-span-2" : ""}`} style={{ backgroundColor }}>{icon}</span>
          <h1 className="text-[23px] font-black leading-tight tracking-tight sm:text-[28px]">{name === "데이트" ? "데이트 코스" : name}</h1>
          {description && <p className="col-span-2 break-keep text-sm leading-6 text-ink-soft sm:col-span-1 sm:col-start-2">{description}</p>}
        </div>
        {action}
      </Container>
    </header>
  );
}
