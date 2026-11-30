// =====================================================================
//  오늘의 운세 정적 사이트 생성기
//  제작자가 실행하는 도구입니다. 방문자는 이 파일을 쓰지 않습니다.
//
//  사용법
//    node tools/generate.js                   오늘 날짜(한국 시간) 기준으로 전체 생성
//    node tools/generate.js --date=2026-11-27 날짜를 직접 지정해서 생성 (테스트용)
//
//  만들어지는 파일
//    index.html            오늘의 운세 (매일 새로 만들어짐)
//    day/YYYY-MM-DD.html   날짜별 운세 (띠 12개 카드가 들어 있음)
//    calendar/YYYY.html    날짜를 고르는 달력
//  같은 날짜·같은 띠는 몇 번을 다시 만들어도 항상 같은 결과가 나옵니다.
// =====================================================================
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

// ---------- 설정 (필요하면 여기만 고치세요) ----------
const YEARS_BACK = 0;    // 올해보다 몇 년 전까지 만들지
const YEARS_AHEAD = 1;   // 올해보다 몇 년 뒤까지 만들지 (1 = 내년 12월 31일까지)
const SALT = 'v1';       // 이 값을 바꾸면 모든 날짜의 운세 조합이 새로 섞입니다

// ---------- 띠 ----------
// el: 오행 색 (mok 목 / hwa 화 / to 토 / geum 금 / su 수)
const ZODIAC = [
  { id: 'rat',     ko: '쥐',     han: '子', el: 'su' },
  { id: 'ox',      ko: '소',     han: '丑', el: 'to' },
  { id: 'tiger',   ko: '호랑이', han: '寅', el: 'mok' },
  { id: 'rabbit',  ko: '토끼',   han: '卯', el: 'mok' },
  { id: 'dragon',  ko: '용',     han: '辰', el: 'to' },
  { id: 'snake',   ko: '뱀',     han: '巳', el: 'hwa' },
  { id: 'horse',   ko: '말',     han: '午', el: 'hwa' },
  { id: 'goat',    ko: '양',     han: '未', el: 'to' },
  { id: 'monkey',  ko: '원숭이', han: '申', el: 'geum' },
  { id: 'rooster', ko: '닭',     han: '酉', el: 'geum' },
  { id: 'dog',     ko: '개',     han: '戌', el: 'to' },
  { id: 'pig',     ko: '돼지',   han: '亥', el: 'su' }
];
// 1948~2031년생 중 해당 띠인 해를 ’48 ’60 … 형태로 보여 줍니다 (1996년 = 쥐띠)
const yearsOf = z => {
  const out = [];
  for (let y = 1948; y <= 2031; y++) if ((((y - 4) % 12) + 12) % 12 === z) out.push('’' + String(y % 100).padStart(2, '0'));
  return out.join(' ');
};

// =====================================================================
//  운세 문구 : [별점(1~5), 문구]
//  문구를 고치거나 늘려도 됩니다. (한 항목당 3개 이상이면 동작합니다)
// =====================================================================
const TOTAL = [
  [5, '모든 일이 순풍에 돛 단 듯 흘러가는 날입니다. 망설이던 일이 있다면 오늘 시작해 보세요.'],
  [5, '사방에서 좋은 기운이 모여드는 날입니다. 평소보다 한 걸음 더 나아가도 좋습니다.'],
  [5, '노력해 온 일에 반가운 결과가 따르는 날입니다. 자신감을 갖고 당당하게 나서세요.'],
  [4, '전체적으로 운이 좋은 날입니다. 작은 행운이 곳곳에 숨어 있으니 눈여겨보세요.'],
  [4, '주변의 도움이 따르는 하루입니다. 먼저 손을 내밀면 좋은 인연으로 이어집니다.'],
  [4, '새로운 시도에 유리한 날입니다. 미뤄 둔 일을 하나만 골라 시작해 보세요.'],
  [4, '마음이 가벼워지는 소식이 들려올 수 있습니다. 기분 좋은 하루가 이어집니다.'],
  [4, '생각했던 대로 일이 풀려 가는 날입니다. 흐름을 믿고 차분히 이어 가세요.'],
  [3, '무난하게 흘러가는 평온한 날입니다. 특별한 일이 없어도 감사할 거리가 있습니다.'],
  [3, '큰 변화 없이 일상이 이어지는 날입니다. 하던 일을 꾸준히 하는 것이 좋습니다.'],
  [3, '좋은 일과 아쉬운 일이 반반 섞이는 날입니다. 마음의 균형을 잡아 보세요.'],
  [3, '서두르지 않고 제 속도로 움직이면 무리 없이 지나가는 날입니다.'],
  [3, '기대보다는 평범하지만 안정적인 하루입니다. 정리와 점검에 어울립니다.'],
  [3, '혼자만의 시간이 힘이 되는 날입니다. 잠깐의 휴식을 챙겨 보세요.'],
  [2, '작은 일에 마음이 흔들리기 쉬운 날입니다. 중요한 결정은 하루 미루는 것이 좋습니다.'],
  [2, '계획과 다르게 흘러가는 일이 생길 수 있습니다. 여유 시간을 넉넉히 잡아 두세요.'],
  [2, '피로가 쌓이기 쉬운 날입니다. 욕심을 줄이고 해야 할 일의 우선순위를 정하세요.'],
  [2, '말과 행동이 오해를 부를 수 있는 날입니다. 한 번 더 생각하고 말하세요.'],
  [1, '서두르면 실수가 따르기 쉬운 날입니다. 오늘은 새로운 일보다 마무리에 집중하세요.'],
  [1, '뜻대로 풀리지 않는 일이 겹칠 수 있습니다. 조급해하지 말고 몸과 마음을 쉬게 하세요.']
];
const MONEY = [
  [5, '뜻밖의 수입이나 기분 좋은 소식이 들어오는 날입니다. 받을 돈이 있다면 오늘 챙겨 보세요.'],
  [5, '재물운이 활짝 열리는 날입니다. 오래 준비한 일이 수익으로 이어질 수 있습니다.'],
  [5, '쓸 곳에 쓰고도 마음이 넉넉한 날입니다. 투자나 구매 계획을 점검해 보기 좋습니다.'],
  [4, '돈의 흐름이 안정적인 날입니다. 계획해 둔 소비는 후회가 적습니다.'],
  [4, '작은 이득이 따르는 날입니다. 할인이나 혜택을 챙기면 쏠쏠합니다.'],
  [4, '저축 계획을 세우기에 좋은 날입니다. 고정 지출을 한번 정리해 보세요.'],
  [4, '일한 만큼 보상이 돌아오는 날입니다. 정당한 대가를 요구해도 좋습니다.'],
  [4, '지인을 통해 좋은 정보를 얻을 수 있습니다. 귀 기울여 들어 보세요.'],
  [3, '들어오고 나가는 돈이 비슷한 날입니다. 가계부를 한 번 살펴보세요.'],
  [3, '큰 지출만 피하면 무난합니다. 필요한 것과 갖고 싶은 것을 구분해 보세요.'],
  [3, '재물운은 평범합니다. 눈에 띄는 손해도, 큰 이득도 없는 날입니다.'],
  [3, '작은 지출이 쌓이기 쉬운 날입니다. 영수증을 한 번 확인해 보세요.'],
  [3, '기다리던 돈은 조금 늦게 들어올 수 있습니다. 여유를 갖고 기다리세요.'],
  [3, '합리적인 소비를 하면 만족도가 높은 날입니다.'],
  [2, '충동구매의 유혹이 있는 날입니다. 결제 전에 한 번만 더 고민해 보세요.'],
  [2, '빌려주거나 빌리는 일은 신중하게 하세요. 가벼운 약속도 기록해 두면 좋습니다.'],
  [2, '예상 못 한 지출이 생길 수 있습니다. 비상금을 확인해 두세요.'],
  [2, '남의 말만 믿고 움직이면 손해를 볼 수 있습니다. 직접 확인하세요.'],
  [1, '큰 금액의 결정이나 투자는 오늘 피하는 것이 좋습니다. 하루만 미뤄도 달라집니다.'],
  [1, '물건을 잃어버리거나 잘못 결제하기 쉬운 날입니다. 소지품과 결제 내역을 챙기세요.']
];
const LOVE = [
  [5, '마음이 통하는 사람과 깊이 가까워지는 날입니다. 솔직한 표현이 큰 힘이 됩니다.'],
  [5, '설레는 인연이 다가올 수 있습니다. 평소 가지 않던 곳에서 좋은 만남이 생깁니다.'],
  [5, '곁에 있는 사람의 소중함을 새삼 느끼는 날입니다. 고마운 마음을 전해 보세요.'],
  [4, '대화가 즐거운 날입니다. 오랜만에 연락하면 반가운 답이 돌아옵니다.'],
  [4, '따뜻한 말 한마디가 관계를 단단하게 합니다. 먼저 안부를 건네 보세요.'],
  [4, '상대의 입장을 헤아리면 오해가 풀리는 날입니다.'],
  [4, '함께하는 시간이 활력을 주는 날입니다. 작은 선물이나 식사도 좋습니다.'],
  [4, '첫인상이 좋게 남는 날입니다. 새로운 모임에 나가 보세요.'],
  [3, '관계에 큰 변화는 없는 날입니다. 있는 그대로의 편안함을 즐기세요.'],
  [3, '기대를 조금 낮추면 마음이 편한 날입니다. 상대에게 여유를 주세요.'],
  [3, '혼자 있는 시간이 오히려 마음을 단단하게 합니다.'],
  [3, '사소한 일로 가볍게 다툴 수 있지만 금방 풀립니다.'],
  [3, '연락은 이어지지만 깊은 대화는 다음으로 미뤄도 좋습니다.'],
  [3, '가족이나 오랜 친구와 보내는 시간이 위로가 됩니다.'],
  [2, '말투 때문에 서운함이 생기기 쉬운 날입니다. 부드럽게 표현하세요.'],
  [2, '상대의 반응이 기대와 다를 수 있습니다. 섣불리 서운해하지 마세요.'],
  [2, '메시지로 오해가 생길 수 있습니다. 중요한 이야기는 직접 만나서 하세요.'],
  [2, '비교하는 마음이 생기기 쉬운 날입니다. 나만의 속도를 믿으세요.'],
  [1, '감정이 앞서 말이 거칠어지기 쉬운 날입니다. 중요한 대화는 내일로 미루세요.'],
  [1, '마음 정리가 필요한 날입니다. 급하게 결론 내리지 말고 시간을 두세요.']
];
const WORK = [
  [5, '집중력이 최고조에 이르는 날입니다. 어려운 과제도 술술 풀립니다.'],
  [5, '능력을 인정받는 날입니다. 맡은 일을 당당하게 드러내 보세요.'],
  [5, '좋은 제안이나 기회가 찾아올 수 있습니다. 준비된 모습을 보여 주세요.'],
  [4, '계획한 일이 순조롭게 진행되는 날입니다. 우선순위대로 하나씩 끝내 보세요.'],
  [4, '동료나 친구의 도움으로 막혔던 부분이 풀립니다. 혼자 끙끙대지 마세요.'],
  [4, '아이디어가 잘 떠오르는 날입니다. 떠오르는 대로 메모해 두세요.'],
  [4, '공부와 일의 능률이 오르는 날입니다. 어려운 일을 먼저 처리하세요.'],
  [4, '발표나 면담에서 좋은 인상을 남기기 쉽습니다.'],
  [3, '꾸준히 하는 것이 답인 날입니다. 속도보다 방향을 점검해 보세요.'],
  [3, '눈에 띄는 성과는 없지만 기초를 다지기에 좋은 날입니다.'],
  [3, '작은 실수가 나올 수 있으니 마무리 전에 한 번 더 검토하세요.'],
  [3, '해야 할 일의 목록을 만들면 하루가 정돈됩니다.'],
  [3, '집중이 잠깐씩 흐트러집니다. 짧은 휴식을 사이사이 넣어 보세요.'],
  [3, '평소 하던 대로 하면 무난히 지나갑니다.'],
  [2, '마감이나 일정이 빠듯하게 느껴지는 날입니다. 급한 일부터 처리하세요.'],
  [2, '의견 충돌이 생길 수 있습니다. 내 주장만 고집하지 마세요.'],
  [2, '잡념이 많아 능률이 떨어지는 날입니다. 해야 할 일을 작게 쪼개 보세요.'],
  [2, '새로운 일을 벌이기보다 하던 일을 정리하는 편이 낫습니다.'],
  [1, '서류나 숫자에서 실수하기 쉬운 날입니다. 제출 전에 꼭 다시 확인하세요.'],
  [1, '의욕이 떨어지는 날입니다. 무리하지 말고 꼭 필요한 일만 하세요.']
];
const HEALTH = [
  [5, '몸과 마음이 가벼운 날입니다. 가벼운 운동을 시작하기에 더없이 좋습니다.'],
  [5, '컨디션이 최상입니다. 평소 미뤄 둔 활동에 도전해 보세요.'],
  [5, '활력이 넘치는 날입니다. 햇볕을 쬐며 산책하면 기운이 더 올라갑니다.'],
  [4, '전반적으로 건강한 날입니다. 물을 충분히 마시면 더 좋습니다.'],
  [4, '숙면을 취하기 좋은 날입니다. 일찍 자리에 들어 보세요.'],
  [4, '스트레칭만 해도 몸이 한결 개운해집니다.'],
  [4, '식욕이 좋은 날입니다. 제철 음식으로 든든히 챙겨 드세요.'],
  [4, '기분 전환이 몸에도 좋은 영향을 줍니다. 좋아하는 음악을 들어 보세요.'],
  [3, '특별한 이상은 없지만 무리하면 피곤해질 수 있습니다.'],
  [3, '목과 어깨가 뻐근할 수 있습니다. 틈틈이 자세를 바꿔 주세요.'],
  [3, '카페인이나 야식은 조금 줄이는 것이 좋습니다.'],
  [3, '적당한 휴식이 필요한 날입니다. 잠깐 눈을 감고 쉬어 보세요.'],
  [3, '컨디션은 평범합니다. 규칙적인 식사를 지켜 보세요.'],
  [3, '가벼운 걷기가 몸과 마음 모두에 도움이 됩니다.'],
  [2, '피로가 쌓여 있는 날입니다. 일찍 쉬고 무리한 일정은 줄이세요.'],
  [2, '소화가 불편할 수 있습니다. 자극적인 음식은 피하세요.'],
  [2, '몸이 쉽게 지치는 날입니다. 따뜻한 차를 마시고 수분을 챙기세요.'],
  [2, '눈이 쉽게 피로해집니다. 화면 보는 시간을 줄여 보세요.'],
  [1, '몸이 보내는 신호에 귀 기울여야 하는 날입니다. 쉬어야 할 땐 쉬세요.'],
  [1, '활동적인 일정보다 푹 쉬는 것이 좋습니다. 무리한 운동은 피하세요.']
];
const CATS = [
  { key: 'money',  name: '금전운',      pool: MONEY },
  { key: 'love',   name: '애정운',      pool: LOVE },
  { key: 'work',   name: '직장·학업운', pool: WORK },
  { key: 'health', name: '건강운',      pool: HEALTH }
];
const WORDS = [
  '급할수록 돌아가라, 오늘의 지혜입니다.',
  '작은 친절 하나가 오늘의 운을 바꿉니다.',
  '오늘 할 일의 첫 단추부터 끼워 보세요.',
  '웃는 얼굴이 오늘의 가장 좋은 부적입니다.',
  '비교는 줄이고 감사는 늘리는 하루로 보내세요.',
  '한 번 더 확인하면 두 번 안심합니다.',
  '오늘은 먼저 안부를 묻는 사람이 복을 받습니다.',
  '잠시 멈추고 심호흡 세 번, 마음이 가벼워집니다.',
  '좋아하는 것을 하나 해 주면 하루가 달라집니다.',
  '말은 천천히, 행동은 부드럽게.',
  '정리된 책상이 정리된 마음을 만듭니다.',
  '지금 있는 곳에서 할 수 있는 만큼만 하면 충분합니다.',
  '오늘의 작은 도전이 내일의 자신감이 됩니다.',
  '물 한 잔 마시고 시작하면 하루가 맑아집니다.',
  '고마운 사람에게 짧은 메시지를 보내 보세요.',
  '걱정의 대부분은 일어나지 않습니다. 마음을 놓으세요.',
  '오늘은 하나를 끝내는 데 집중해 보세요.',
  '남의 속도 말고 내 속도로 걸으세요.',
  '예상 밖의 일은 새로운 기회의 다른 이름입니다.',
  '하늘을 한 번 올려다보세요. 마음에 여유가 생깁니다.',
  '듣는 것이 말하는 것보다 더 큰 힘이 되는 날입니다.',
  '저녁에는 오늘 잘한 일 하나를 떠올려 보세요.',
  '가진 것에 감사하면 이미 반은 행운입니다.',
  '오늘의 나에게 수고했다고 말해 주세요.'
];
// 행운의 색 : 이름 (style.css 의 .c0 ~ .c13 과 순서가 같아야 합니다)
const COLORS = ['빨강', '주황', '노랑', '연두', '초록', '하늘', '파랑', '남색', '보라', '분홍', '흰색', '검정', '갈색', '금색'];
const DIRECTIONS = ['동쪽', '서쪽', '남쪽', '북쪽', '북동쪽', '남동쪽', '북서쪽', '남서쪽'];

const NOTE = `<ul class="note">
  <li>재미로 보는 운세입니다. 문구는 날짜와 띠에 따라 미리 골라 둔 것이며, 실제 점술 계산이 아닙니다.</li>
  <li>같은 날 같은 띠는 누가 보아도 같은 결과가 나옵니다.</li>
  <li>띠는 출생 연도 기준으로 표시했습니다. 1~2월 초에 태어났다면 음력 설 날짜에 따라 띠가 달라질 수 있습니다.</li>
</ul>`;

// =====================================================================
//  날짜 도구
// =====================================================================
const pad = n => String(n).padStart(2, '0');
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const dayNum = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / 86400000);   // 1970-01-01 부터 며칠째인지
const fromDayNum = n => {
  const t = new Date(n * 86400000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), w: t.getUTCDay() };
};
const iso = o => `${o.y}-${pad(o.m)}-${pad(o.d)}`;

const argDate = (process.argv.find(a => a.startsWith('--date=')) || '').slice(7);
const todayIso = argDate || new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);   // 한국 시간(UTC+9)
if (!/^\d{4}-\d{2}-\d{2}$/.test(todayIso)) throw new Error('--date 는 YYYY-MM-DD 형식이어야 합니다.');
const [TY, TM, TD] = todayIso.split('-').map(Number);
const TODAY_N = dayNum(TY, TM, TD);
if (iso(fromDayNum(TODAY_N)) !== todayIso) throw new Error('존재하지 않는 날짜입니다: ' + todayIso);
const FIRST_N = dayNum(TY - YEARS_BACK, 1, 1);
const LAST_N = dayNum(TY + YEARS_AHEAD, 12, 31);

// =====================================================================
//  결정적 "랜덤" : 같은 입력이면 항상 같은 결과
// =====================================================================
function hash(str) {                       // 문자열 → 32비트 숫자 (FNV-1a)
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry32(a) {                   // 숫자 씨앗 → 0~1 난수 생성기
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffled(n, seed) {               // 0..n-1 을 씨앗대로 섞기
  const a = [...Array(n).keys()], r = mulberry32(hash(seed));
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// 문구 n개를 n일마다 한 바퀴씩, 매번 다른 순서로 돌립니다.
// → 같은 띠가 같은 항목에서 n일 안에 같은 문구를 만나지 않고, 전날과 같은 문구가 나오는 일도 없습니다.
const permCache = new Map();
function perm(key, block, n) {
  const ck = key + '|' + block + '|' + n;
  if (permCache.has(ck)) return permCache.get(ck);
  const p = shuffled(n, `${SALT}|${key}|${block}`);
  if (block > 0) {                          // 블록 경계에서 전날과 겹치면 앞의 두 칸을 맞바꿈
    const prevLast = shuffled(n, `${SALT}|${key}|${block - 1}`)[n - 1];
    if (p[0] === prevLast) [p[0], p[1]] = [p[1], p[0]];
  }
  permCache.set(ck, p);
  return p;
}
const cycleIndex = (key, n, dn) => perm(key, Math.floor(dn / n), n)[dn % n];

// =====================================================================
//  HTML 조각
// =====================================================================
const stars = n => `<span class="st" title="5점 만점에 ${n}점"><b>${'★'.repeat(n)}</b>${'★'.repeat(5 - n)}</span>`;
const tier = n => (n >= 4 ? 'hi' : n === 3 ? 'mid' : 'lo');

function cardHtml(z, dn) {
  const Z = ZODIAC[z], D = fromDayNum(dn);
  const [totalStars, totalText] = TOTAL[cycleIndex(`${z}|total`, TOTAL.length, dn)];
  const cats = CATS.map(c => {
    const [s, t] = c.pool[cycleIndex(`${z}|${c.key}`, c.pool.length, dn)];
    return `<section class="cat ${tier(s)}"><h3>${c.name}${stars(s)}</h3><p>${t}</p></section>`;
  }).join('');
  const ci = cycleIndex(`${z}|color`, COLORS.length, dn);
  const dir = DIRECTIONS[cycleIndex(`${z}|dir`, DIRECTIONS.length, dn)];
  const others = ZODIAC.map((_, i) => i).filter(i => i !== z);
  const mate = ZODIAC[others[cycleIndex(`${z}|mate`, others.length, dn)]];
  const rnd = mulberry32(hash(`${SALT}|num|${z}|${dn}`));
  const n1 = 1 + Math.floor(rnd() * 45);
  let n2 = 1 + Math.floor(rnd() * 45);
  while (n2 === n1) n2 = 1 + Math.floor(rnd() * 45);
  const nums = [n1, n2].sort((a, b) => a - b).join(' · ');
  const word = WORDS[cycleIndex(`${z}|word`, WORDS.length, dn)];
  return `<article class="card" id="${Z.id}">` +
    `<header class="head"><div class="badge el-${Z.el}">${Z.han}</div>` +
    `<div class="who"><h2>${Z.ko}띠</h2><p>${D.y}년 ${D.m}월 ${D.d}일 (${WEEK[D.w]})</p></div>` +
    `<div class="total"><span class="lab">오늘의 총운</span><span class="big">${stars(totalStars)}</span></div></header>` +
    `<p class="sum">${totalText}</p>` +
    `<div class="grid">${cats}</div>` +
    `<ul class="lucky"><li><em>행운의 색</em><span class="sw c${ci}"></span>${COLORS[ci]}</li>` +
    `<li><em>행운의 숫자</em>${nums}</li><li><em>행운의 방향</em>${dir}</li><li><em>인연의 띠</em>${mate.ko}띠</li></ul>` +
    `<p class="word">“${word}”</p></article>`;
}

const zodiacNav = () => `<nav class="zodiac">` + ZODIAC.map((Z, i) =>
  `<a href="#${Z.id}"><b>${Z.ko}띠</b><small>${yearsOf(i)}</small></a>`).join('') + `</nav>`;

function page({ title, css, topnav, h1, dateLine, sub, body }) {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<title>${title}</title>
<link rel="stylesheet" href="${css}">
</head>
<body>
<main>
${topnav}
<h1>${h1}</h1>
${dateLine ? `<p class="date">${dateLine}</p>\n` : ''}<p class="sub">${sub}</p>
${body}
${NOTE}
</main>
</body>
</html>
`;
}

const longDate = D => `${D.y}년 ${D.m}월 ${D.d}일 ${WEEK[D.w]}요일`;
const inRange = n => n >= FIRST_N && n <= LAST_N;

// 날짜 페이지(day/…)와 메인 페이지(index.html)는 같은 구조이고 링크 경로만 다릅니다.
function dayPage(dn, isIndex) {
  const D = fromDayNum(dn);
  // '오늘의 운세' 취지에 맞게 어제·내일로 넘기는 버튼은 두지 않습니다. 날짜가 다를 때만 달력으로 가는 링크 하나를 둡니다.
  const cal = `<a href="${isIndex ? '' : '../'}calendar/${D.y}.html">날짜가 맞지 않다면 여기를 눌러주세요.</a>`;
  const cards = ZODIAC.map((_, z) => cardHtml(z, dn)).join('\n');
  const body = `<div class="stage">\n${cards}\n<p class="hint">위에서 내 띠를 선택하면 운세가 나타납니다</p>\n${zodiacNav()}\n</div>`;
  return page({
    title: isIndex ? `오늘의 운세 · ${D.y}년 ${D.m}월 ${D.d}일` : `${D.y}년 ${D.m}월 ${D.d}일 띠별 운세`,
    css: (isIndex ? '' : '../') + 'style.css',
    topnav: `<div class="topnav one">${cal}</div>`,
    h1: isIndex ? '오늘의 운세' : '띠별 운세',
    dateLine: longDate(D),
    sub: '내 띠를 선택하세요',
    body
  });
}

function calendarPage(y) {
  let months = '';
  for (let m = 1; m <= 12; m++) {
    const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const w1 = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    let cells = WEEK.map(w => `<i>${w}</i>`).join('');
    for (let d = 1; d <= dim; d++) {
      const n = dayNum(y, m, d), w = (w1 + d - 1) % 7;
      const cls = [w === 0 ? 'sun' : '', w === 6 ? 'sat' : '', n === TODAY_N ? 'today' : ''].filter(Boolean).join(' ');
      cells += `<a${cls ? ` class="${cls}"` : ''} href="../day/${y}-${pad(m)}-${pad(d)}.html">${d}</a>`;
    }
    months += `<div class="mo"><h3>${m}월</h3><div class="cal w${w1}">${cells}</div></div>\n`;
  }
  const py = y - 1, ny = y + 1;
  const prev = inRange(dayNum(py, 12, 31)) ? `<a href="${py}.html">← ${py}년</a>` : '<span></span>';
  const next = inRange(dayNum(ny, 1, 1)) ? `<a href="${ny}.html">${ny}년 →</a>` : '<span></span>';
  return page({
    title: `${y}년 달력 · 오늘의 운세`,
    css: '../style.css',
    topnav: `<div class="topnav">${prev}<a href="../index.html">오늘의 운세 보기</a>${next}</div>`,
    h1: `${y}년 달력`,
    dateLine: '',
    sub: '날짜를 누르면 그날의 띠별 운세를 볼 수 있습니다',
    body: `<div class="months">\n${months}</div>`
  });
}

// =====================================================================
//  실행
// =====================================================================
console.time('생성 시간');
fs.mkdirSync(path.join(ROOT, 'day'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'calendar'), { recursive: true });

let count = 0;
for (let n = FIRST_N; n <= LAST_N; n++) {
  fs.writeFileSync(path.join(ROOT, 'day', iso(fromDayNum(n)) + '.html'), dayPage(n, false));
  count++;
}
fs.writeFileSync(path.join(ROOT, 'index.html'), dayPage(TODAY_N, true));
const y0 = fromDayNum(FIRST_N).y, y1 = fromDayNum(LAST_N).y;
for (let y = y0; y <= y1; y++) fs.writeFileSync(path.join(ROOT, 'calendar', `${y}.html`), calendarPage(y));

console.log(`오늘(한국 시간): ${todayIso}`);
console.log(`날짜 페이지 ${count}개, 달력 ${y1 - y0 + 1}개, 메인 1개 생성 (${y0}-01-01 ~ ${y1}-12-31)`);
console.timeEnd('생성 시간');
