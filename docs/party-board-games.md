# 한 기기로 하는 가족 보드게임

## 별바다 항해단

한 기기로 2명부터 10명까지 6, 10, 14라운드 중 하나를 정한다. 출항할 때 섬의 위치와 주사위 순서가 정해진다. 각자 시작을 누르고 두 항로 중 한 곳을 고른다. 돛을 쓰면 한 칸 더 간다. 햇빛이 비치는 바다와 새 도장을 노리거나 목재를 모아 이웃 항구를 잇는다. 다른 선장에게 공동 등대를 제안하면 주인이 수락할 때만 방문자가 목재를 낸다. 등대는 원래 주인의 항구에 남는다. 3라운드마다 모두 투표로 축제를 정한다. 투표 때 돛도 돌아온다.

진행 중인 항해는 같은 탭에서 이어갈 수 있다. 순위는 별, 항구 수, 도장책 수, 게임 시작 때 무작위로 정한 순서로 결정한다. 꼴찌 한 명이 가족 미션을 맡는다. 항구 주인의 응답과 모든 참가자의 투표는 [boardgame.io의 차례 안 참여 방식](https://github.com/boardgameio/boardgame.io/blob/main/docs/documentation/stages.md)을 참고해 별도 단계로 구현했다. 지도와 규칙, 입체 모형은 이 사이트용으로 제작했다.

## 짧은 퍼즐 다섯 가지

| 게임 | 한 차례에 하는 일 | 다음 사람에게 남는 것 |
| --- | --- | --- |
| 꽃밭 릴레이 | 꽃 한 송이를 심는다. 상하좌우 같은 꽃 수에 따라 보너스가 붙는다. | 꽃이 늘어난 화단 |
| 별길 탐사대 | 우주선을 세 번 옮긴다. 고리 위에서는 한 칸을 건너뛸 수 있다. | 마지막 위치와 새 별 |
| 과일 가게 | 주문에 맞게 이어진 세 칸을 고른다. 같은 과일도 각각 센다. | 남은 과일과 새로 진열한 과일 |
| 보석 발굴단 | 주변 여덟 칸에 있는 보석 수를 보고 한 곳을 판다. | 공개한 단서와 이미 찾은 보석 |
| 등대에 불을 켜라 | 거울 하나를 회전한다. 들어온 빛을 반사해 등대를 켠다. | 다음 사람이 이어갈 빛의 경로 |

모두 차례가 같도록 입력한 순서대로 3, 5, 7바퀴를 돈다. 기기를 넘겨받은 사람이 ‘1번 시작’, ‘2번 시작’처럼 자기 번호나 이름이 적힌 버튼을 누르면 그 자리에서 바로 시작한다. 진행 시간으로 차례를 빼앗지 않는다. 한 바퀴가 끝났을 때 점수가 가장 낮은 사람은 다음 바퀴에 힌트를 받을 수 있다. 게임당 한 번이고 모두 동점일 때와 결승에는 쓸 수 없다. 과일 주문은 매번 가능한 경로 하나에서 만든다. 거울은 연결된 경로에서 일부를 돌려 시작한다.

개인 점수와 함께 가족 점수를 모은다. 인원, 게임, 바퀴 수가 같을 때의 최고 합계만 해당 브라우저에 남는다. 이름은 탭의 세션에 한해 유지한다. 가장 점수가 낮은 한 명이 미션을 맡고, 가족 목표를 채우면 다 같이 돕는다. 최저점 동점자는 3초에 가깝게 멈추는 결승 기회를 한 번씩 받는다. 오차까지 같으면 해당자 중 한 사람을 뽑는다.

## 설계 근거

- [boardgame.io의 차례 순환](https://github.com/boardgameio/boardgame.io/blob/main/docs/documentation/turn-order.md)과 [단계별 동작](https://github.com/boardgameio/boardgame.io/blob/main/docs/documentation/phases.md?plain=1)을 참고했다. 게임 상태와 화면을 분리하고 준비, 플레이, 인계, 결과 순으로 입력을 제한한다.
- [Game Accessibility Guidelines](https://gameaccessibilityguidelines.com/ensure-controls-are-as-simple-as-possible-or-provide-a-simpler-alternative/)와 [W3C의 터치 영역 안내](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)를 참고했다. 드래그 없이 한 칸씩 터치할 수 있게 하고 3칸 선택은 확정 전 한 칸씩 취소할 수 있다.
- [Three.js 리소스 관리](https://threejs.org/manual/pages/cleanup.html)를 참고했다. 게임별 미리보기만 WebGL로 구동하고 말과 토큰은 같은 원본에서 미리 렌더링해 재사용한다.
- 뮤즈와 안티그래비티의 검토를 거쳐 누적 암기 대신 고정된 세 칸 주문, 지름길, 가족 합산 목표, 제한된 힌트, 한 번의 결승을 적용했다.

## 테스트

Node 24와 Chrome, Playwright를 이용한다. 포트는 로컬 운영 빌드 주소에 맞춘다.

```sh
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

공개 화면을 확인할 때 voyage-browser, turn-start, board-browser, arcade-layout, finger-layout은 포트 대신 live를 받는다. 페이지 요청은 해당 호스트로 한정한다. 테스트 결과의 화면 크기는 CSS 픽셀 단위이며 휴대폰 실측치나 실제 기기의 성능 수치가 아니다.
