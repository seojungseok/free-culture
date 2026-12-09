export type SiteNavItem = { href: string; label: string };

export function headerNavigation(seasonLabel: string): { primary: SiteNavItem[]; more: SiteNavItem[] } {
  // /season is the established autumn page, independent of the current season.
  void seasonLabel;
  return {
    primary: [
      { href: "/weekend", label: "이번 주말" },
      { href: "/plan", label: "맞춤 추천" },
      { href: "/saved", label: "보관함" },
      { href: "/events", label: "문화행사" },
      { href: "/places", label: "나들이" },
      { href: "/course", label: "여행코스" },
      { href: "/winter-travel", label: "겨울여행" },
      { href: "/ski-stays", label: "스키장" },
      { href: "/camping", label: "캠핑" },
      { href: "/weekend-prep", label: "캠핑요리" },
    ],
    more: [
      { href: "/experiences", label: "체험·교육" },
      { href: "/playgrounds", label: "어린이 놀이터" },
      { href: "/classes", label: "문화·취미 강좌" },
      { href: "/accessible-travel", label: "이동·영유아 편의정보" },
      { href: "/pet-travel", label: "반려동물 여행" },
      { href: "/city-tour", label: "시티투어" },
      { href: "/food", label: "맛집 탐방" },
      { href: "/kids", label: "아이와 함께" },
      { href: "/date", label: "데이트" },
    ],
  };
}
