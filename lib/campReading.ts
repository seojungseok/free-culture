type Part = { title: string; paragraphs: string[] };

// Keep sentence order. A heading describes the passage, not a facility guarantee.
const topics: [RegExp, string][] = [
  [/예약|입실|퇴실|이용료|이용시간/, "예약과 이용 안내"],
  [/사이트|데크|파쇄석|텐트|구획/, "캠핑 자리와 배치"],
  [/글램핑|카라반|풀빌라|객실/, "숙소와 객실"],
  [/주변 관광|인근 관광|여행지|둘러볼/, "주변 나들이"],
  [/체험|물놀이|수영장|산책|놀이시설/, "즐길 거리"],
  [/매점|샤워|화장실|취사|개수대|부대시설|편의시설/, "편의시설"],
  [/차량|진입|도로|찾아가|접근성/, "가는 길"],
  [/계곡|숲|바다|해변|산속|풍경|경치|전망/, "주변 풍경"],
];

function splitStory(story: string) {
  const sections: Part[] = [];
  const chunks = story.trim().split(/(?<=[.!?。])\s+|(?<=다\.)(?=[가-힣])|(?<=니다|세요|해요|어요|예요)\s+|\s+(?=※|•|- )|\n+/u);
  // Some descriptions are long lists without punctuation. Break only at separators.
  const sentences = chunks.flatMap(text => text.length > 235
    ? text.split(/(?<=,|며|고|로서)\s+|\s+(?=\/ |[①-⑳])/u)
    : [text]);
  for (const chunk of sentences) {
    if (!chunk) continue;
    let section = sections[sections.length - 1];
    const topic = sections.length === 0 ? "캠핑장 소개"
      : topics.find(([pattern, title]) => pattern.test(chunk) && !sections.some(s => s.title === title))?.[1];
    if (!section || (topic && topic !== section.title && section.paragraphs.join(" ").length >= 110 && chunk.length >= 15)) {
      section = { title: topic || "캠핑장 소개", paragraphs: [] };
      sections.push(section);
    }
    const paragraphs = section.paragraphs;
    const i = paragraphs.length - 1;
    if (i >= 0 && paragraphs[i].length + chunk.length < 148) paragraphs[i] += " " + chunk;
    else paragraphs.push(chunk);
  }

  return sections;
}

export function campReading(id: string, name: string, story: string, rows: string[][]): Part[] {
  const facts: Record<string,string> = Object.fromEntries(rows);
  const parts: Part[] = [];
  const add = (title: string, ...paragraphs: string[]) => parts.push({ title, paragraphs });
  if (id === "101486" && name === "더아리웃집 모롱공간" && story.includes("전용 수영장") && story.includes("전자레인지")) {
    add("가평 계곡 옆에서 보내는 하루", "더아리웃집 모롱공간은 숲과 개울이 맞닿은 곳에 있어요. 여름에는 숙소 앞 계곡에서 물놀이를 즐길 수 있고, 객실마다 개별 바비큐장이 마련돼 있어요.");
    add("글램핑과 풀빌라, 어떤 차이가 있나요?",
      "글램핑에는 침구와 냉난방기, 주방과 전자레인지가 마련돼 있어요. 숙소에서 식사를 준비할 계획이라면 필요한 조리도구를 미리 확인해 보세요.",
      "객실 안에 전용 수영장이 있는 곳은 풀빌라예요. 실내에서 물놀이를 하려면 예약할 객실이 풀빌라인지, 수영장 이용료가 따로 있는지 확인하세요.");
    if (facts["체험 프로그램"]?.includes("보이차")) add("보이차 체험", "고캠핑에는 보이차 체험도 소개돼 있어요. 참여하고 싶다면 숙소를 예약할 때 체험 날짜와 신청 방법을 함께 물어보세요.");
  } else if (id === "101278" && name.includes("조이풀") && facts["글램핑 내부"]?.includes("내부샤워실") && facts["부대시설"]?.includes("물놀이장")) {
    add("글램핑 객실 안에는", "포천 조이풀은 객실 안에 화장실과 샤워실이 있는 글램핑장이에요. 물놀이 후 객실로 돌아와 바로 씻을 수 있어요.");
    add("아이와 함께라면", "캠핑장 안에 놀이터와 물놀이장이 있어요. 캠핑장 운영 기간과 물놀이장 개장 기간은 다를 수 있으니 물놀이가 목적이라면 개장일을 먼저 확인하세요.");
  } else {
    parts.push(...splitStory(story));
  }
  return parts;
}

export function planningNotes(rows: string[][]) {
  const facts: Record<string,string> = Object.fromEntries(rows);
  const tips: string[] = [];
  if (facts["구획 크기"] && /일반 |자동차 /.test(facts["사이트 구성"] || "")) {
    tips.push("구획 크기는 " + facts["구획 크기"] + "로 등록돼 있어요. 텐트 본체에 앞쪽 그늘막과 고정줄을 펼친 길이까지 더해 예약할 자리와 비교해 보세요.");
  }
  if (facts["글램핑 내부"] && facts["카라반 내부"]) {
    const items = (type: string) => facts[type + " 내부"].split(" · ");
    const glamp = items("글램핑"), caravan = items("카라반");
    const diff = glamp.filter(x => !caravan.includes(x));
    const other = caravan.filter(x => !glamp.includes(x));
    if (diff.length || other.length) {
      const detail = [diff.length && "글램핑에만 " + diff.join("·"), other.length && "카라반에만 " + other.join("·")].filter(Boolean).join(", ");
      tips.push("고캠핑의 객실별 목록에는 " + detail + " 항목이 있어요. 목록에서 빠진 시설도 있을 수 있으니 꼭 필요한 물품은 객실별로 확인하세요.");
    }
  }
  if (!tips.length && facts["대여 장비"]) tips.push("대여 목록에 " + facts["대여 장비"] + " 항목이 있어요. 짐에서 빼기 전에 방문 날짜에 빌릴 수 있는지, 따로 예약해야 하는지 확인하세요.");
  if (!tips.length && facts["체험 프로그램"]) tips.push("체험을 계획한다면 ‘" + facts["체험 프로그램"] + "’ 운영일과 사전 신청 여부를 캠핑장에 문의하세요.");
  return tips;
}
