import { badaIntro } from "./badamaeul";

export const imageBase = "/food/badamaeul/";
export const crabPhoto = imageBase + "crab.webp";
export const badaTitle = "정동진 바다마을횟집 메뉴·가격 | 정동진 전지역 무료픽업";
export const badaDescription = "강릉 정동진 바다마을횟집은 정동진 전지역 무료픽업이 가능합니다. 전화 010-4236-5747 · 대게·회 가격표와 영업시간을 확인하세요.";

// 메뉴판 표기 금액은 인당이 아닌 세트 전체 가격. 비어 있는 조합은 임의 계산하지 않는다.
export const sets = [
  {size: "C", kg: 1, people: 2, crab: 150000, withFish: 200000},
  {size: "C", kg: 1, people: 3, crab: 170000, withFish: 230000},
  {size: "C", kg: 1, people: 4, crab: null,   withFish: 250000},
  {size: "B", kg: 2, people: 2, crab: 240000, withFish: 280000},
  {size: "B", kg: 2, people: 3, crab: 260000, withFish: 300000},
  {size: "B", kg: 2, people: 4, crab: 280000, withFish: 320000},
  {size: "A", kg: 3, people: 4, crab: 380000, withFish: 420000},
  {size: "A", kg: 3, people: 5, crab: 400000, withFish: 450000},
  {size: "A", kg: 3, people: 6, crab: 430000, withFish: 470000},
];
export const mealGroups: {name: string; note?: string; items: [string, number][]}[] = [
  {name: "물회", note: "소면과 공깃밥이 포함됩니다.", items: [
    ["광어 물회", 18000], ["전복 물회", 18000], ["광어 + 전복 물회", 21000],
  ]},
  {name: "회덮밥", note: "공깃밥이 포함됩니다.", items: [
    ["광어 회덮밥", 17000], ["전복 회덮밥", 17000], ["광어 + 전복 회덮밥", 20000],
  ]},
  {name: "국물·면·죽", items: [
    ["섭해장국", 13000], ["섭장칼국수", 10000], ["장칼국수", 8000],
    ["꽃게라면", 10000], ["전복죽", 15000], ["공깃밥", 1000],
  ]},
  {name: "우럭매운탕", items: [
    ["우럭매운탕 소", 60000], ["우럭매운탕 중", 80000], ["우럭매운탕 대", 100000],
  ]},
  {name: "2인 이상 식사", items: [["식사 상차림 · 1인당", 20000]], note: "초밥, 물회, 전복회, 간장게장, 열기, 조개탕, 새우튀김, 야채튀김, 샐러드, 옥수수콘, 미역국과 반찬이 한 세트로 나옵니다. 공깃밥도 포함됩니다."},
];
function item(name: string, price: number) {
  return { "@type": "MenuItem", name, offers: { "@type": "Offer", price, priceCurrency: "KRW" } };
}
export function badaMenu(url: string) {
  return {
    "@type": "Menu", name: "정동진 바다마을횟집 메뉴", url: url + "#menu",
    description: badaIntro.treatmenu,
    hasMenuSection: [
      ...(["crab", "withFish"] as const).map(key => {
        const name = key === "crab" ? "대게세트" : "대게회세트";
        return { "@type": "MenuSection", name, hasMenuItem: sets.flatMap(row => {
          const price = row[key];
          return price === null ? [] : [item(name + " " + row.size + " " + row.kg + "kg " + row.people + "인", price)];
        }) };
      }),
      ...mealGroups.map(group => ({ "@type": "MenuSection", name: group.name, hasMenuItem: group.items.map(([name, price]) => item(name, price)) })),
    ],
  };
}
