# 한 기기로 하는 가족 보드게임

2~10명이 한 기기를 돌려가며 한다. 이름이 적힌 시작 버튼을 누르면 곧바로 진행한다. 참가자 이름과 진행 기록은 현재 브라우저 탭에서만 이어 쓸 수 있다. 비밀 수확은 한 명씩 화면을 보고 나머지는 눈을 감고 하는 놀이로, 기기 소유자가 저장 내용을 읽는 것까지 막지는 않는다.

## 온가족 윷놀이

도·개·걸·윷·모는 1~5칸이다. 말을 내보내거나, 업거나, 잡거나, 모서리와 중앙에서 지름길을 타는 선택이 있다. 윷·모가 연이어 나오면 던지기를 마치고 원하는 순서대로 쓴다. 같은 편 말은 도착 지점에서 업는다. 잡힌 말은 업힌 말까지 출발 전으로 돌아간다. 두 말 또는 네 말을 출발점 너머로 먼저 내면 우승이다.

[국립민속박물관 어린이박물관](https://www.nfm.go.kr/kids/user/content.do?pageId=PAGE_000000000000051)과 [한국민속대백과사전](https://folkency.nfm.go.kr/topic/detail/4702)을 참고했다. 이 사이트에서는 참가 순서대로 최대 네 편을 나눈다. 빽도와 낙을 빼고, 윷·모로 잡으면 추가 던지기를 중복 지급하지 않는다. 윷가락은 각각 앞뒤가 같은 확률인 가상 모형이다.

## 성문 돌파

모든 정보를 양쪽에서 보는 전략 게임이다. 해오름은 위로, 달빛은 아래로 전진한다. 빈 곳으로 한 칸 가거나 앞말 바로 너머로 두 칸 뛴다. 한 편에 방벽 두 개가 있어 이동 직후 상대의 다음 수 하나를 제한할 수 있다. 방벽으로 상대의 모든 길을 막을 수는 없다. 골문은 상대가 서 있어도 통과한다. 두 번 돌파하거나 상대의 전진이 불가능해지면 이긴다. 무작위 효과는 없고 재대결 때 선공이 바뀐다.

## 별바다 항해단

한 기기로 2명부터 10명까지 6, 10, 14라운드 중 하나를 정한다. 출항할 때 섬의 위치와 주사위 순서가 정해진다. 각자 시작을 누르고 두 항로 중 한 곳을 고른다. 돛을 쓰면 한 칸 더 간다. 햇빛이 비치는 바다와 새 도장을 노리거나 목재를 모아 이웃 항구를 잇는다. 다른 선장에게 공동 등대를 제안하면 주인이 수락할 때만 방문자가 목재를 낸다. 등대는 원래 주인의 항구에 남는다. 3라운드마다 모두 투표로 축제를 정한다. 투표 때 돛도 돌아온다.

진행 중인 항해는 같은 탭에서 이어갈 수 있다. 순위는 별, 항구 수, 도장책 수, 게임 시작 때 무작위로 정한 순서로 결정한다. 꼴찌 한 명이 가족 미션을 맡는다. 항구 주인의 응답과 모든 참가자의 투표는 [boardgame.io의 차례 안 참여 방식](https://github.com/boardgameio/boardgame.io/blob/main/docs/documentation/stages.md)을 참고해 별도 단계로 구현했다. 지도와 규칙, 입체 모형은 이 사이트용으로 제작했다.

## 다섯 가지 가족 대결

| 게임 | 한 차례에 하는 일 | 다음 사람과 주고받는 것 |
| --- | --- | --- |
| 꽃밭 쟁탈전 | 울타리 두 개를 놓는다. 꽃밭을 닫는 사람이 꽃 점수를 얻는다. | 두 꽃밭을 동시에 닫는 공용 울타리 |
| 우주 컬링 | 행성을 피해 과녁에 말을 밀어 넣는다. | 다른 말을 튕겨내는 충돌과 라운드 마지막 위치 |
| 비밀 수확 | 비밀리에 한 나무를 고른다. | 같은 나무를 고르면 나눠 갖고, 아무도 고르지 않은 나무는 더 자란다. |
| 광차 탐험대 | 길을 고른 뒤 보석을 싣고 더 내려갈지 귀환할지 결정한다. | 두 층 이상에서 귀환하거나 낙석으로 끝나면 다음 사람에게 안전줄을 준다. |
| 등대 구조대 | 렌즈를 두 번까지 돌려 빛을 잇는다. | 마지막 연결을 도운 다른 사람도 구조 점수를 받는다. |

4, 6, 10라운드 중 하나를 고른다. 동점이면 시작 시 뽑아 둔 순서로 정한다. 1등은 우승하고 마지막 한 명은 가벼운 가족 미션을 맡는다.

## 설계 근거

- [boardgame.io의 차례 순환](https://github.com/boardgameio/boardgame.io/blob/main/docs/documentation/turn-order.md)과 [단계별 동작](https://github.com/boardgameio/boardgame.io/blob/main/docs/documentation/phases.md?plain=1)을 참고했다. 게임 상태와 화면을 분리하고 준비, 플레이, 인계, 결과 순으로 입력을 제한한다.
- [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/ensure-controls-are-as-simple-as-possible-or-provide-a-simpler-alternative/)와 [W3C의 터치 영역 안내](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)를 참고했다. 우주 컬링에서는 끌거나 목표를 바로 짚을 수 있고, 윷놀이에서는 말판을 직접 누르거나 별도 말 선택 버튼을 쓸 수 있다.
- [Three.js 리소스 관리](https://threejs.org/manual/pages/cleanup.html)를 참고했다. 게임별 미리보기만 WebGL로 구동하고 말과 토큰은 같은 원본에서 미리 렌더링해 재사용한다.
- 초기 퍼즐에 대한 뮤즈와 안티그래비티의 검토 이후 규칙과 게임판을 모두 재설계했다.

## 테스트

Node 24와 Chrome, Playwright를 이용한다. 포트는 로컬 운영 빌드 주소에 맞춘다.

```sh
node scripts/family-rules.test.mjs
node scripts/family-browser.mjs 3000
node scripts/voyage-rules.test.mjs
node scripts/voyage-browser.mjs 3000 4 10
node scripts/table-rules.test.mjs
node scripts/party-rules.test.mjs
node scripts/turn-start.mjs 3000
node scripts/board-browser.mjs 3000
node scripts/party-browser.mjs 3000
node scripts/arcade-layout.mjs 3000 fullscreen
node scripts/arcade-layout.mjs 3000 normal
node scripts/finger-layout.mjs 3000
```

공개 화면을 확인할 때 family-browser, voyage-browser, turn-start, board-browser, arcade-layout, finger-layout은 포트 대신 live를 받는다. 페이지 요청은 해당 호스트로 한정한다. 테스트 결과의 화면 크기는 CSS 픽셀 단위이며 휴대폰 실측치나 실제 기기의 성능 수치가 아니다.
