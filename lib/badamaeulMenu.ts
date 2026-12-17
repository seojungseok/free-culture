import { badaIntro } from "./badamaeul";

export const imageBase = "/food/badamaeul/";
export const crabPhoto = imageBase + "crab.webp";
export const badaTitle = "정동진 바다마을횟집 메뉴·가격과 영업시간 | 강릉 대게·회";
export const badaDescription = "강릉 정동진 바다마을횟집의 대게세트와 대게회세트 가격을 2~6인 기준으로 비교하고, 영업시간과 정동진 픽업 연락처를 확인하세요.";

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
export const meals: [string, number][] = [
  ["물회 · 광어 또는 전복", 18000], ["물회 · 광어와 전복", 21000],
  ["회덮밥 · 광어 또는 전복", 17000], ["회덮밥 · 광어와 전복", 20000],
  ["섭해장국", 13000], ["섭칼국수", 10000], ["장칼국수", 8000],
  ["꽃게라면", 10000], ["전복죽", 15000], ["공깃밥", 1000],
  ["우럭매운탕 소", 60000], ["우럭매운탕 중", 80000], ["우럭매운탕 대", 100000],
  ["식사 상차림 · 2인 이상, 1인당", 20000],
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
      { "@type": "MenuSection", name: "식사와 탕", hasMenuItem: meals.map(([name, price]) => item(name, price)) },
    ],
  };
}
