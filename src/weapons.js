const SRC = { whirl: '불 회오리', shock: '감전 웅덩이', shard: '결정 파편', blade: '칼날 폭풍', spread: '번지는 불씨', seek: '추적 번개', cwall: '수정 벽', quake: '되울림 지진', surge: '밀려오는 파도', rivet: '쇠주먹', morrow: '우산', echo: '메아리', palette: '튀는 물감', solene: '볕', hanul: '남매의 화살', nix: '해파리', anchor: '벽판', peony: '벌칙 쪽지', tundra: '눈덩이', lumen: '무지개 창', mint: '한 바퀴', vega: '별', burn: '화염', boom: '폭발', knife: '칼', fall: '잔해', ferro: '고철', dan: '거대한 칼', orbs: '공전 총알', justia: '심판', tempo: '빛의 채찍', shade: '그림자', claw: '할퀴기', stomp: '땅 울리기', burst: '보호막 폭발', share: '함께 막기', crush: '붙잡기', rock: '떨어진 바위' }; // 사망 요약에 나오는 스킬 피해 이름

// 총 성능. 가격과 피해량은 rules.js의 WEAPONS와 같아야 한다 (실제 판정은 서버 값).
// gap: 발사 간격(초), auto: 누르고 있으면 연사, n: 한 번에 나가는 탄알 수, len: 화면 속 총 길이
const WEAPONS = { // 상점에 값이 싼 순서로 나온다 (숫자 키 1~9, 0). b로 끝나는 다섯은 같은 종류의 두 번째 총(TWIN)이고 짝과 한 칸, 한 키를 함께 쓴다
  // 총마다 다른 특징: b = 한 번 당기면 나가는 발수(점사), kick = 한 발마다 총구가 튀는 정도, spread = 움직일 때 퍼짐(산탄총은 멈췄을 때 퍼지는 원의 반지름), rec = 연사 반동의 [좌우, 위] 배수(음수면 좌우가 반대), mv = 움직일 때 퍼짐 배수, heavy = 들었을 때 이동 속도 배수, settle = 쏠수록 탄이 모임. 거리별 피해(fo)와 방벽 피해(wall)는 rules.js
  pistol:  { name: '스팅 권총',   price: 0,    dmg: 26,  gap: 0.35, auto: false, mag: 12, rl: 1.4, spread: 0.02,  range: 1000, n: 1, len: 0.6, kick: 0.018, desc: '기본 총. 한 발씩 끊어 쏜다' },
  burst:   { name: '스피터 점사 권총', price: 500, dmg: 16, gap: 0.45, auto: false, mag: 18, rl: 1.6, spread: 0.035, range: 800, n: 1, len: 0.7, b: 3, kick: 0.012, desc: '한 번 당기면 3발이 연달아 나간다. 싸고 빠르지만 한 발은 약하고 멀면 더 약해진다' },
  magnum:  { name: '불독 대구경 권총', price: 900, dmg: 55, gap: 0.6, auto: false, mag: 6, rl: 2.2, spread: 0.012, range: 1200, n: 1, len: 0.8, kick: 0.09, desc: '6발뿐이지만 한 발이 세다. 머리에 맞히면 한 방. 쏠 때마다 총구가 크게 튄다' },
  smg:     { name: '버즈 기관단총', price: 1600, dmg: 17,  gap: 0.08, auto: true,  mag: 30, rl: 1.8, spread: 0.09,  range: 800,  n: 1, len: 0.8, desc: '빠른 연사, 가까운 거리용' },
  shotgun: { name: '해머 산탄총',  price: 1850, dmg: 19,  gap: 0.9,  auto: false, mag: 5,  rl: 2.2, spread: 0.09,  range: 450,  n: 8, len: 1.0, kick: 0.06, desc: '탄알 8개가 퍼진다. 아주 가까우면 한 방, 멀면 약하다' },
  carbine: { name: '스카우트 경소총', price: 2050, dmg: 27, gap: 0.11, auto: true, mag: 25, rl: 1.7, spread: 0.04, range: 1000, n: 1, len: 1.0, mv: 0.45, desc: '가볍다. 움직이면서 쏴도 덜 퍼지고 장전이 빠르다. 대신 멀리서는 피해가 줄어든다' },
  rifle:   { name: '랜서 소총',   price: 2900, dmg: 34,  gap: 0.13, auto: true,  mag: 25, rl: 2.0, spread: 0.03,  range: 1200, n: 1, len: 1.1, desc: '정확한 연사. 세 발이면 처치' },
  dmr:     { name: '마크스맨 반자동 저격총', price: 3200, dmg: 60, gap: 0.4, auto: false, mag: 10, rl: 2.2, spread: 0.05, range: 1600, n: 1, len: 1.3, kick: 0.036, desc: '조준경이 달렸고 빠르게 이어 쏜다. 몸 두 발, 머리 한 발. 정지하면 조준경 없이도 정확' },
  lmg:     { name: '불워크 기관총',  price: 3600, dmg: 30, gap: 0.1, auto: true, mag: 60, rl: 3.6, spread: 0.1, range: 1200, n: 1, len: 1.4, heavy: 0.85, settle: 1, desc: '60발을 오래 퍼붓는다. 이동 사격 시 처음엔 퍼지지만 쏠수록 탄이 모이고 방벽을 두 배로 빨리 부순다. 무거워서 느리고 장전이 길다' },
  sniperb: { name: '핀치 경량 저격총', price: 950, dmg: 80, gap: 1.1, auto: false, mag: 5, rl: 2.4, spread: 0.08, range: 1500, n: 1, len: 1.3, kick: 0.05, desc: '싸고 이어 쏘기가 빠르다. 머리는 한 발, 몸은 두 발' },
  smgb:    { name: '호넷 정밀 기관단총', price: 1100, dmg: 20, gap: 0.12, auto: true, mag: 24, rl: 2, spread: 0.05, range: 1000, n: 1, len: 0.9, rec: [0.4, 1.3], desc: '느리게 쏘지만 더 멀리까지 정확하다' },
  lmgb:    { name: '테리어 경기관총', price: 1600, dmg: 21, gap: 0.1, auto: true, mag: 45, rl: 3, spread: 0.11, range: 1000, n: 1, len: 1.2, heavy: 0.93, settle: 1, rec: [1.3, 1.3], desc: '싸고 가볍다. 쏠수록 탄이 모인다. 한 발은 약하다' },
  shotgunb: { name: '래틀 연발 산탄총', price: 2200, dmg: 9, gap: 0.32, auto: true, mag: 7, rl: 2.6, spread: 0.09, range: 400, n: 6, len: 1, kick: 0.03, desc: '탄알 6개가 퍼진다. 누르고 있으면 이어서 나간다' },
  rifleb:  { name: '위스퍼 소음 소총', price: 2900, dmg: 29, gap: 0.1, auto: true, mag: 30, rl: 2.2, spread: 0.028, range: 1200, n: 1, len: 1.2, hush: 1, rec: [-1.5, 0.65], desc: '조용해서 멀면 총소리가 안 들린다. 빠르지만 멀면 약해진다' },
  sniper:  { name: '롱샷 저격총',  price: 5000, dmg: 120, gap: 2.0,  auto: false, mag: 5,  rl: 2.6, spread: 0.07,  range: 1800, n: 1, len: 1.5, kick: 0.07, desc: '한 발에 처치. 오른쪽 클릭으로 조준경 (정지하면 조준경 없이도 정확)' },
};

// 방탄복: 수치만큼 피해를 체력 대신 받는다. 가격과 수치는 rules.js의 ARMOR와 같아야 한다.
const ARMOR = {
  vest1: { name: '경량 방탄복', price: 400, ar: 25, desc: '피해 25를 대신 받아 줌' },
  vest2: { name: '강화 방탄복', price: 1000, ar: 50, desc: '피해 50을 대신 받아 줌' },
};
// 스킬 추가 구매: 가격과 한도는 rules.js와 같아야 한다 (200 크레딧, 스킬마다 3번까지)
const SKBUY = Object.fromEntries(['Q', 'E', 'C'].map(k => ['sk' + k, { name: k + ' 스킬 +1', price: 200, desc: '이번 경기에서 ' + k + ' 스킬을 한 번 더 쓸 수 있음 (3번까지 보유)' }]));
const SHOP = { ...WEAPONS, ...ARMOR, ...SKBUY };
const SHOPKEY = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'KeyY', 'KeyU', 'KeyJ', 'KeyK', 'KeyL']; // 상점 순서대로 누르는 키: 총은 숫자, 방탄복은 Y U, 스킬은 J K L
const SAYS = ['적 발견!', '도와줘!', '모여!', '좋아!'], chat = []; // 빠른 말과 화면 왼쪽에 잠깐 뜨는 줄
const note = s => { if (chat.at(-1)?.s === s) chat.pop(); chat.push({ s, t: performance.now() }); if (chat.length > 5) chat.shift(); };
const PARTN = { head: '머리', body: '몸통', legs: '다리' }; // 피해 배수는 rules.js의 PARTS (머리 2.5, 몸통 1, 다리 0.75)

