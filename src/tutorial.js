// ---- 튜토리얼: 서버 없이 혼자(local) 방직소에서 하나씩 해 본다. 봇은 움직이지 않는 훈련 인형이고, 규칙은 진짜 경기와 같은 것을 쓴다 ----
// 자리는 맵처럼 원래 크기로 적는다 (test.js가 벽 속이 아닌지 확인)
const TUT_AT = { start: [180, 740], gate: [560, 840], doll: [[860, 800], [900, 845], [870, 885], [2460, 740]], rope: [1200, 638], plant: [1500, 420], site: [1680, 250], defuse: [1700, 430] };
let tut = null; // { i: 지금 단계(-1은 시작 전), on: 단계를 시작했나, end: 다 끝났나, n: 해낸 것들 }
const tutMe = () => local.s.pl[myId];
function tutPut([x, y], a) { const p = tutMe(); Object.assign(p, { x: big(x), y: big(y), a, z: 0, gz: 0, mb: null, rs: (p.rs || 0) + 1 }); } // rs가 바뀌면 내 화면도 그 자리에서 다시 시작한다
const tutKey = (key, touch) => TOUCH ? touch : key;
// 단계: 제목, 할 일(HTML), at = 노란 표시 자리, on = 시작할 때, ok = 다 했는가 또는 [한 개수, 할 개수]
const TUT = [
  { t: '둘러보기', p: () => tutKey('화면을 한 번 <b>클릭</b>하고 <b>마우스</b>를 움직여 주위를 둘러보세요. 마우스를 다시 꺼낼 때는 <b>Esc</b>를 누릅니다.', '빈 화면을 <b>손가락으로 밀어</b> 주위를 둘러보세요.'),
    on: () => { tut.yaw = yaw; tut.n = 0; }, ok: () => { tut.n += Math.abs(yaw - tut.yaw); tut.yaw = yaw; return tut.n > 2; } },
  { t: '이동하기', p: () => tutKey('<b>W A S D</b>로 노란 표시까지 걸어가세요.', '왼쪽 아래 <b>동그라미</b>를 밀어 노란 표시까지 걸어가세요.'),
    at: TUT_AT.gate, ok: () => dist(me, { x: big(TUT_AT.gate[0]), y: big(TUT_AT.gate[1]) }) < 90 },
  { t: '점프와 앉기', p: () => tutKey('<b>Space</b>로 뛰고 <b>Ctrl</b>로 앉아 보세요. 앉아서 쏘면 더 정확하고, <b>Shift</b>를 누르고 걸으면 발소리가 나지 않습니다.', '<b>점프</b>와 <b>앉기</b> 버튼을 한 번씩 눌러 보세요. 앉아서 쏘면 더 정확합니다.'),
    on: () => { tut.n = {}; }, ok: () => { if (me.vz > 60) tut.n.j = 1; if (me.cr) tut.n.c = 1; return [Object.keys(tut.n).length, 2]; } },
  { t: '사격하기', p: () => tutKey('<b>왼쪽 클릭</b>으로 쏘고, 멀면 <b>오른쪽 클릭</b>으로 조준하세요. 달리다가는 <b>반대쪽 이동 키</b>를 톡 눌러 서면 더 빨리 정확해집니다. 멈춰 서서 <b>머리</b>를 맞히면 훨씬 아픕니다. 총알이 떨어지면 <b>R</b>로 장전합니다.', '<b>사격</b> 버튼으로 쏘고, 멀면 <b>조준</b>을 누르세요. 멈춰 서서 <b>머리</b>를 맞히면 훨씬 아픕니다. 총알이 떨어지면 <b>장전</b>을 누릅니다.'),
    on: () => {
      const p = tutMe(), gate = TUT_AT.gate; if (Math.hypot(p.x - big(gate[0]), p.y - big(gate[1])) > 200) tutPut(gate, 0);
      tut.dolls = Object.values(local.s.pl).filter(q => q.bot); // 마지막 하나는 멀리 숨겨 둔다: 상대가 모두 쓰러지면 라운드가 끝나 버린다
      tut.dolls.forEach((q, i) => { const [x, y] = TUT_AT.doll[i]; Object.assign(q, { x: big(x), y: big(y), ox: big(x), oy: big(y), a: Math.PI, hp: 100, al: true }); });
    }, ok: () => [tut.dolls.slice(0, 3).filter(q => !q.al).length, 3] },
  { t: '스킬 쓰기', p: () => '캐릭터마다 스킬이 다릅니다. 지금은 볼트예요. <b>Q</b> 돌진, <b>E</b> 슬라이딩, <b>C</b> 도약을 한 번씩 써 보세요.',
    on: () => { tutMe().sk = [3, 3, 3]; me.cds = { Q: 0, E: 0, C: 0 }; tut.n = {}; }, ok: () => { for (const k of 'QEC') if (me.cds[k] > 0) tut.n[k] = 1; return [Object.keys(tut.n).length, 3]; } },
  { t: '필살기 쓰기', p: () => '필살기는 라운드가 지나거나, 상대를 쓰러뜨리거나, 보라색 구슬을 먹으면 찹니다. 지금 다 채워 드렸으니 <b>X</b>를 눌러 보세요.',
    on: () => { tutMe().u = ULT; }, ok: () => me.overT > 0 },
  { t: '로프 타기', p: () => tutKey('노란 표시의 로프 앞에서 <b>F</b>로 잡고 <b>W</b>로 끝까지 올라가세요. 내려올 때는 <b>S</b>입니다.', '노란 표시의 로프 앞에서 <b>설치 해체</b> 버튼으로 잡고, 동그라미를 <b>위로</b> 밀어 끝까지 올라가세요.'),
    at: TUT_AT.rope, ok: () => me.z > 70 && me.gnd && !me.rope },
  { t: '장치 설치하기', p: () => tutKey('공격팀은 거점에 장치를 설치하면 유리합니다. 노란 표시로 가서 <b>F</b>를 <b>3초 동안 누르고</b> 계세요.', '공격팀은 거점에 장치를 설치하면 유리합니다. 노란 표시로 가서 <b>설치 해체</b> 버튼을 <b>3초 동안 누르고</b> 계세요.'),
    at: TUT_AT.site, on: () => { tutPut(TUT_AT.plant, -.7); tutMe().dv = 1; }, ok: () => local.s.ph === 'planted' },
  { t: '장치 해체하기', p: () => tutKey('이번에는 수비팀입니다. 장치 옆에서 <b>F</b>를 <b>5초 동안 누르고</b> 계세요. 실제 경기에서는 설치된 지 35초가 지나면 터집니다.', '이번에는 수비팀입니다. 장치 옆에서 <b>설치 해체</b> 버튼을 <b>5초 동안 누르고</b> 계세요. 실제 경기에서는 설치된 지 35초가 지나면 터집니다.'),
    at: TUT_AT.site, on: () => {
      const s = local.s, [x, y] = TUT_AT.site; tutMe().dv = 0; s.dev = s.dev || { x: big(x), y: big(y), z: 0 }; s.ph = 'planted'; s.rd = 5; // 6라운드부터 공수가 바뀐다
      tutPut(TUT_AT.defuse, Math.atan2(s.dev.y - big(TUT_AT.defuse[1]), s.dev.x - big(TUT_AT.defuse[0])));
    }, ok: () => local.s.ph === 'end' },
];
function tutStart() {
  const s = local.s; s.calm = 1; const run = evs => step(s, '', { key: ADMIN_KEY }, evs, Date.now()), p = tutMe();
  run([{ t: 'stop' }, { t: 'nobot' }]); p.t = 0; p.c = 'bolt';
  run([...TUT_AT.doll.map(() => ({ t: 'bot', team: 1 })), { t: 'start', map: 'mill' }]);
  s.ph = 'live'; s.orb = []; p.dv = 0; s.bk = Infinity; // 봇이 생각할 차례가 오지 않는다
  Object.values(s.pl).filter(q => q.bot).forEach((q, i) => { q.n = '훈련 인형 ' + (i + 1); q.x = big(TUT_AT.doll[3][0]); });
  tut.i = 0;
}
function tutTick() { // 규칙을 돌리기 직전마다
  if (!S || !tutMe()) return; if (tut.i < 0) return tutStart(); // 새 맵을 받은 다음 번부터 단계를 센다
  if (curMap !== 'mill' || me.sp !== local.s.sp * 100 + (tutMe().rs || 0)) return;
  local.s.end = Date.now() + (local.s.ph === 'planted' ? 35000 : local.s.ph === 'end' ? 4000 : 90000); // 시간에 쫓기지 않게 멈춰 둔다
  if (tut.end) return;
  const o = TUT[tut.i];
  if (!tut.on) { tut.on = true; o.on?.(); $('tut').hidden = false; $('tut').className = ''; $('tutI').textContent = `튜토리얼 ${tut.i + 1} / ${TUT.length}`; $('tutT').textContent = o.t; $('tutP').innerHTML = o.p(); $('tutN').textContent = ''; $('tutSkip').textContent = tutKey('건너뛰기 (Enter)', '건너뛰기') + (tutDone() ? '' : ' · 선택권 없음'); $('tutQuit').textContent = '그만하기'; return; }
  const r = o.ok(), n = Array.isArray(r) ? `${r[0]} / ${r[1]}` : ''; if ($('tutN').textContent !== n) $('tutN').textContent = n;
  if (n ? r[0] >= r[1] : r) { play('ready'); tutGo(); }
}
function tutGo() { // 다음 단계로
  if (!tut.on) return;
  tut.on = false; if (++tut.i < TUT.length) return;
  tut.end = true; mouse.down = mouse.right = false; keys.clear(); if (document.pointerLockElement) document.exitPointerLock();
  if (!tut.skip && !tutDone()) { store('tutWin', acct?.id || ''); tutBtns(); tutClaim(); } // 다 해냈다: 받을 것을 적어 두고 받는다
  tutEnd();
}
function tutEnd() { // 끝난 카드. 로그인하거나 선택권을 받으면 다시 그린다
  if (!tut?.end) return; const due = tutDue(), skip = tut.skip && !tutDone();
  tut.next = due && !acct ? 'login' : skip ? 'again' : 'draft';
  $('tut').className = 'end'; $('tutI').textContent = '튜토리얼 끝'; $('tutN').textContent = '';
  $('tutT').textContent = tut.got ? '캐릭터 선택권 1장을 받았습니다' : due && !acct ? '로그인하면 캐릭터 선택권 1장을 드립니다' : skip ? '건너뛴 단계가 있습니다' : '이제 경기할 준비가 됐습니다';
  $('tutP').innerHTML = tut.got ? '캐릭터 화면에서 갖고 싶은 캐릭터를 고르고 <b>선택권으로 받기</b>를 누르세요. 나중에 골라도 됩니다.'
    : due ? acct ? '캐릭터 선택권을 받는 중입니다. 연결이 끊겼다면 첫 화면으로 돌아갈 때 다시 받습니다.' : '튜토리얼을 모두 깼습니다. 지금 로그인하거나 새 아이디를 만들면 바로 들어옵니다.'
    : skip ? '아홉 단계를 건너뛰지 않고 모두 깨면 <b>캐릭터 선택권 1장</b>을 받습니다.'
    : tutKey('경기는 라운드마다 <b>준비 시간</b>으로 시작합니다. 그때 열리는 무기고에서 <b>숫자 키</b>로 총을 사세요. 조작이 헷갈리면 첫 화면의 플레이 가이드를 보면 됩니다.', '경기는 라운드마다 <b>준비 시간</b>으로 시작합니다. 그때 열리는 무기고에서 총을 눌러 사세요. 조작이 헷갈리면 첫 화면의 플레이 가이드를 보면 됩니다.');
  $('tutSkip').textContent = tut.next === 'login' ? '로그인하고 받기' : tut.next === 'again' ? '처음부터 다시 하기' : tut.got ? '캐릭터 고르기' : 'AI와 연습하기'; $('tutQuit').textContent = '첫 화면으로';
}
// 다 깬 보상: 'tutWin'에 깬 계정의 아이디(로그인 전이면 '')를 적어 두고 서버에서 받으면 지운다. 연결이 끊기거나 로그인 전에 깨도 잃지 않는다
function tutDue() { const w = store('tutWin'); return w != null && (w === '' || w === acct?.id) && !(acct && bag.tk & 1); }
function tutDone() { return !!(acct && bag.tk & 1) || tutDue(); }
async function tutClaim() {
  if (acct && bag.tk & 1 && store('tutWin') != null) store('tutWin', null); // 이미 받은 계정이면 지운다: 같은 기기를 쓰는 다음 사람에게 넘어가지 않게
  if (!acct || !tutDue() || !await buy({ op: 'tut' })) return;
  store('tutWin', null); play('coins'); if (tut?.end) { tut.got = true; tutEnd(); } else call1('튜토리얼 보상으로 캐릭터 선택권 1장을 받았습니다.');
}
function tutBtns() { for (const b of document.querySelectorAll('[data-tut]')) b.hidden = gs; $('tutW').hidden = gs; $('tutHome').hidden = gs || tutDone(); $('tutGift').textContent = tutDone() ? '' : ' 모두 깨면 캐릭터 선택권 1장을 받습니다.'; } // 첫 화면의 단추는 깨기 전까지만, 플레이 화면과 플레이 가이드의 단추는 언제나
function tutStop(view) {
  tut = null; $('tut').hidden = true; local.s.bk = 0; step(local.s, '', { key: ADMIN_KEY }, [{ t: 'stop' }, { t: 'nobot' }], Date.now()); openView(view);
}
function tutMark() { // 가야 할 자리: 벽 너머로도 보이는 노란 표시. 화면 밖이면 가장자리에
  if (tut.i < 3) warmModels(); // 준비 시간이 없으니 인형이 나오기 전에 만들어 둔다
  const o = !tut.end && tut.on && TUT[tut.i]; if (!o?.at) return;
  const dev = o.at === TUT_AT.site && S.dev; goalMark(dev ? dev.x : big(o.at[0]), dev ? dev.y : big(o.at[1]), '#ffd166', 'tut');
}
function goalMark(x, y, col, card = 'saga') { // 벽 너머로도 보이는 마름모와 거리. 튜토리얼과 스토리 모드가 함께 쓴다
  const v = new THREE.Vector3(x, 30, y).project(camera), CW = hud.width, CH = hud.height;
  const k = v.z > 1 ? -1 : 1, away = k < 0 || Math.abs(v.x) > .9 || Math.abs(v.y) > .7, m = away ? Math.max(Math.abs(v.x) / .9, Math.abs(v.y) / .7) || 1 : 1, X = CW / 2 * (1 + k * v.x / m), y0 = CH / 2 * (1 - k * v.y / m), c = $(card).getBoundingClientRect(), Y = X < c.right + 12 && y0 > c.top - 45 && y0 < c.bottom + 16 ? c.bottom + 16 : y0; // 카드에 가려지지 않게
  ctx.save(); ctx.translate(X, Y); ctx.rotate(Math.PI / 4); ctx.fillStyle = col; ctx.strokeStyle = '#041621'; ctx.lineWidth = 3; ctx.fillRect(-9, -9, 18, 18); ctx.strokeRect(-9, -9, 18, 18); ctx.restore();
  text(Math.round(dist(me, { x, y }) / 20) + 'm', X, Y + 32, 15, col);
}
tutBtns();
for (const b of document.querySelectorAll('[data-tut]')) b.onclick = () => { if (local) tut = { i: -1 }; else location.href = (room === 'main' ? '?' : '?room=' + encodeURIComponent(room) + '&') + 'solo=1&tut=1'; };
$('tutSkip').onclick = () => { $('tutSkip').blur(); if (!tut.end) { if (tut.on) tut.skip = true; tutGo(); } else if (tut.next === 'login') openLogin(); else if (tut.next === 'again') { tutStop('home'); tut = { i: -1 }; } else tutStop('draft'); };
$('tutQuit').onclick = goOut;

