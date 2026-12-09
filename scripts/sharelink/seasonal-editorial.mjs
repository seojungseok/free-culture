// Verified through the configured Toss API. Original affiliate URLs are preserved.
import {winterOffers} from './winter-market-catalog.mjs';
export const seasonalCampaignVersion=4;
export const seasonalSelections=[
  ...winterOffers.filter(item=>item.kind==='device').map(item=>({
    id:item.id,expectedName:item.name,imageUrl:item.image,reviewedHomeLink:item.reviewedHref,
    option:item.option,headline:item.headline,topic:'winter-home',homeFeature:false,
    reason:item.lead,caution:'구매 전 모델명과 색상을 확인하세요.',imageNote:'판매처 제공 상품 사진'
  })),
  {
    "id": 429518365,
    "expectedName": "쟈니베어 군인핫팩 특대형, 180g, 30개입, 1개",
    "imageUrl": "https://shopping.toss.im/live/temp/2026-09-13/b66e237f-54ae-464b-b453-f255af6805f7.png",
    "reviewedHomeLink": "https://toss.shopping/_m/pR3YfECp",
    "imageNote": "판매처 제공 상품 사진",
    "option": "특대형 180g · 30개입 1개",
    "topic": "winter-warmers",
    "homeFeature": false,
    "headline": "핫팩 준비하기",
    "reason": "필요한 용도와 옵션, 수량을 비교해 골라보세요.",
    "caution": "사용 방법과 주의사항, 소재·사이즈는 실제 포장 및 구매 상세를 확인하세요."
  },
  {
    "id": 2664937033,
    "expectedName": "겨울 방한 기모 마스크 넥워머, 다이아2종, FREE, 2종세트, 1세트",
    "imageUrl": "https://shopping.toss.im/live/temp/2026-09-28/f19013b4-efc6-47a0-977f-51f4e4456330.jpeg",
    "reviewedHomeLink": "https://toss.shopping/_m/PzNiGlBt",
    "imageNote": "판매처 제공 상품 사진",
    "option": "겨울 방한 기모 마스크 넥워머, 다이아2종, FREE, 2종세트, 1세트",
    "topic": "winter-warmers",
    "homeFeature": false,
    "headline": "넥워머 준비하기",
    "reason": "필요한 용도와 옵션, 수량을 비교해 골라보세요.",
    "caution": "사용 방법과 주의사항, 소재·사이즈는 실제 포장 및 구매 상세를 확인하세요."
  },
  {
    "id": 2704763523,
    "expectedName": "위너스포 남녀공용 겨울 방한 기모 논슬립 터치 장갑, 블랙 + 그레이, 2쌍, 1개",
    "imageUrl": "https://shopping.toss.im/live/temp/2026-10-28/e6ddb80a-1e2d-4c18-8d17-fdf119214a65.jpeg",
    "reviewedHomeLink": "https://toss.shopping/_m/zHJZRElx",
    "imageNote": "판매처 제공 상품 사진",
    "option": "위너스포 남녀공용 겨울 방한 기모 논슬립 터치 장갑, 블랙 + 그레이, 2쌍, 1개",
    "topic": "winter-warmers",
    "homeFeature": false,
    "headline": "방한장갑 준비하기",
    "reason": "필요한 용도와 옵션, 수량을 비교해 골라보세요.",
    "caution": "사용 방법과 주의사항, 소재·사이즈는 실제 포장 및 구매 상세를 확인하세요."
  },
  {
    "id": 2654093557,
    "expectedName": "우리 멸치액젓, 900ml, 1개",
    "imageUrl": "https://shopping.toss.im/live/temp/2026-09-03/8976b717-b29e-4c6b-9b01-5d28532d7501.jpg",
    "reviewedHomeLink": "https://toss.shopping/_m/PCZhpYyC",
    "imageNote": "판매처 제공 상품 사진",
    "option": "우리 멸치액젓, 900ml, 1개",
    "topic": "kimjang",
    "homeFeature": false,
    "headline": "멸치액젓 준비하기",
    "reason": "필요한 용도와 옵션, 수량을 비교해 골라보세요.",
    "caution": "상품별 용량·원재료·보관 방법과 선택 옵션은 구매 상세를 확인하세요."
  },
  {
    "id": 2654109849,
    "expectedName": "국내산 영천 다진마늘, 500g, 1개",
    "imageUrl": "https://shopping.toss.im/live/temp/2026-09-09/07e2bdef-4810-41f6-9637-2ccbd9f70c75.jpg",
    "reviewedHomeLink": "https://toss.shopping/_m/LyK0fAI3",
    "imageNote": "판매처 제공 상품 사진",
    "option": "국내산 영천 다진마늘, 500g, 1개",
    "topic": "kimjang",
    "homeFeature": false,
    "headline": "다진마늘 준비하기",
    "reason": "필요한 용도와 옵션, 수량을 비교해 골라보세요.",
    "caution": "상품별 용량·원재료·보관 방법과 선택 옵션은 구매 상세를 확인하세요."
  },
  {
    "id": 2694382795,
    "expectedName": "간수뺀 신안 천일염, 10kg, 1개",
    "imageUrl": "https://shopping.toss.im/live/temp/2026-11-11/d16d842b-aff2-4bc7-bf9d-3796ebffc2e6.png",
    "reviewedHomeLink": "https://toss.shopping/_m/LAyvRGA8",
    "imageNote": "판매처 제공 상품 사진",
    "option": "간수뺀 신안 천일염, 10kg, 1개",
    "topic": "kimjang",
    "homeFeature": false,
    "headline": "소금 준비하기",
    "reason": "필요한 용도와 옵션, 수량을 비교해 골라보세요.",
    "caution": "상품별 용량·원재료·보관 방법과 선택 옵션은 구매 상세를 확인하세요."
  },
  {
    "id": 166148191,
    "expectedName": "청년 국산 고춧가루, 보통맛, 굵은가루, 1kg, 1개",
    "imageUrl": "https://shopping.toss.im/live/taca/ai/NWNlOGVl/QVBzSWxhZFlEdFNHU1k1V3IyL3VVcHczYmtyZjByeHFVa3FnbzF1clVVY1M.png",
    "reviewedHomeLink": "https://toss.shopping/_m/B24oDIUe",
    "imageNote": "판매처 제공 상품 사진",
    "option": "청년 국산 고춧가루, 보통맛, 굵은가루, 1kg, 1개",
    "topic": "kimjang",
    "homeFeature": false,
    "headline": "고춧가루 준비하기",
    "reason": "필요한 용도와 옵션, 수량을 비교해 골라보세요.",
    "caution": "상품별 용량·원재료·보관 방법과 선택 옵션은 구매 상세를 확인하세요."
  }
];

seasonalSelections.push(...[
  {
    "id": 432494761,
    "expectedName": "꿀이구마 호두 아몬드 율무차, 18g, 100스틱, 1개",
    "imageUrl": "https://shopping.toss.im/live/temp/2025-12-15/8d6c5b6a-91b6-4187-b01b-62f4eae12997.jpeg",
    "reviewedHomeLink": "https://toss.shopping/_m/X4GE5MD",
    "imageNote": "판매처 제공 상품 사진",
    "option": "꿀이구마 호두 아몬드 율무차, 18g, 100스틱, 1개",
    "topic": "winter-drinks",
    "homeFeature": false,
    "headline": "율무차 골라보기",
    "reason": "원재료와 용량, 수량을 비교해 필요한 음료를 골라보세요.",
    "caution": "알레르기 표시와 음용 방법, 보관 방법은 구매 상세를 확인하세요."
  },
  {
    "id": 2654108107,
    "expectedName": "오아시스 저당 유자차, 530g, 2개",
    "imageUrl": "https://shopping.toss.im/live/temp/2026-09-09/933863e7-428f-416b-a48b-dc4fcbf5786c.jpg",
    "reviewedHomeLink": "https://toss.shopping/_m/blj6H3n7",
    "imageNote": "판매처 제공 상품 사진",
    "option": "오아시스 저당 유자차, 530g, 2개",
    "topic": "winter-drinks",
    "homeFeature": false,
    "headline": "유자차 골라보기",
    "reason": "원재료와 용량, 수량을 비교해 필요한 음료를 골라보세요.",
    "caution": "알레르기 표시와 음용 방법, 보관 방법은 구매 상세를 확인하세요."
  },
  {
    "id": 142628247,
    "expectedName": "100일동안 계피생강차, 1.2g, 100개입, 1팩",
    "imageUrl": "https://shopping.toss.im/live/temp/2026-01-27/09afe02c-afac-4676-92a0-40baed1a8961.jpeg",
    "reviewedHomeLink": "https://toss.shopping/_m/NR0VkHLa",
    "imageNote": "판매처 제공 상품 사진",
    "option": "100일동안 계피생강차, 1.2g, 100개입, 1팩",
    "topic": "winter-drinks",
    "homeFeature": false,
    "headline": "생강차 골라보기",
    "reason": "원재료와 용량, 수량을 비교해 필요한 음료를 골라보세요.",
    "caution": "알레르기 표시와 음용 방법, 보관 방법은 구매 상세를 확인하세요."
  }
]);
