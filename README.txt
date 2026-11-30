[오늘의 운세] HTML + CSS 전용 사이트  (방문자 쪽에는 JavaScript가 없습니다)

■ 열어보기
  index.html 을 더블클릭하세요. (인터넷 연결 불필요)
  띠를 누르면 그날의 운세 카드가 열립니다.
  화면 위쪽 "날짜가 맞지 않다면 여기를 눌러주세요."를 누르면 달력이 열리고, 다른 날짜의 운세도 볼 수 있습니다.
  (어제·내일로 넘기는 버튼은 '오늘의 운세' 취지에 맞게 두지 않았습니다.)

■ 폴더 구성
  index.html            오늘의 운세 (매일 새로 만들어지는 메인 페이지)
  day/YYYY-MM-DD.html   날짜별 운세 (그날의 띠 12개 카드가 들어 있음)
  calendar/YYYY.html    날짜를 고르는 달력 (오늘 날짜는 금색 표시)
  style.css             모든 페이지가 함께 쓰는 디자인
  tools/generate.js     위의 html 파일들을 만들어 내는 생성 스크립트 (제작자용)
  .github/workflows/daily.yml   매일 자동으로 갱신해 주는 설정 (GitHub용)

■ JS 없이 동작하는 원리
  1) 운세 문구는 tools/generate.js 가 제작할 때 미리 골라서 HTML에 글자로 적어 둡니다.
     (날짜 + 띠를 씨앗으로 고르기 때문에, 같은 날 같은 띠는 항상 같은 결과)
  2) 결과 카드는 CSS의 :target 선택자로 엽니다.
     띠 버튼의 주소(#dragon)가 카드의 id(dragon)와 같으면 그 카드만 display:block 이 됩니다.
  3) "오늘"은 HTML/CSS가 알 수 없으므로, 매일 생성 스크립트를 다시 돌려 index.html 을 새로 만듭니다.

■ 다시 만들기 (Node.js 필요)
  node tools/generate.js                    오늘 날짜(한국 시간) 기준으로 전체 생성
  node tools/generate.js --date=2026-12-25  날짜를 지정해서 생성 (테스트용)

■ "오늘" 페이지를 매일 자동으로 바꾸려면 (GitHub Pages 기준)
  1) 이 폴더 전체를 GitHub 저장소(main 브랜치)에 올립니다.
  2) 저장소 Settings > Pages 에서 Source 를 "Deploy from a branch", main / (root) 로 설정합니다.
  3) .github/workflows/daily.yml 이 매일 00:05(한국 시간)에 generate.js 를 실행하고
     바뀐 파일(index.html, 달력)을 자동으로 커밋합니다.
  4) 처음 한 번은 저장소의 Actions 탭에서 "오늘의 운세 매일 갱신"을 수동 실행(Run workflow)해 보세요.
  ※ GitHub 의 스케줄 실행은 정확히 그 시각이 아니라 몇 분 늦게 시작될 수 있습니다.
  ※ 자동 갱신을 설정하지 않으면 index.html 은 만든 날짜 그대로 멈춰 있습니다.
     (화면에 날짜가 크게 표시되고, 달력에서 다른 날짜를 고를 수 있습니다.)

■ 내용 바꾸기 (tools/generate.js 맨 위쪽)
  YEARS_BACK / YEARS_AHEAD   미리 만들어 둘 기간 (기본: 올해 1월 1일 ~ 내년 12월 31일)
  SALT                       값을 바꾸면 모든 날짜의 조합이 새로 섞임
  TOTAL, MONEY, LOVE, WORK, HEALTH   항목별 문구 [별점, 문장] — 고치거나 늘려도 됩니다
  WORDS, COLORS, DIRECTIONS  오늘의 한마디 / 행운의 색 / 행운의 방향
  문구를 바꾼 뒤 node tools/generate.js 를 다시 실행하면 전체 페이지에 반영됩니다.
  (행운의 색을 늘리면 style.css 의 .c0 ~ 도 같은 순서로 추가해야 합니다.)

■ 알아둘 점
  - 재미로 보는 운세입니다. 실제 점술 계산이 아닙니다.
  - 같은 띠는 같은 항목에서 문구 개수(20개)만큼의 날 동안 같은 문장이 나오지 않고,
    전날과 같은 문장이 나오는 일도 없습니다.
  - 띠는 출생 연도 기준입니다. 1~2월 초 출생은 음력 설에 따라 달라질 수 있습니다.
  - 폭 960px 고정 디자인입니다. (모바일 화면은 고려하지 않았습니다)
