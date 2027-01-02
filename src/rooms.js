// 학생 방: 선생님 없이 학생끼리 여는 정식 경기. 방 이름이 p-로 시작하면 서버가 먼저 들어온 사람을 방장으로 삼아 맵, 봇, 시작을 맡긴다
const mapThumb = id => 'art/thumb-'+id+'.webp', mapArt = id => 'art/intro/'+id+'.webp'; // 고르는 칸은 작은 그림(tools/mapthumbs.py), 경기 시작 화면은 큰 그림
const inRoom = () => S.free || S.my?.t != null;
// 빠른 매칭: 첫 화면의 연결(main)로 찾는다고 알리면(seek) 서버가 묶어서 방 이름(S.go)을 준다. 찾는 동안 다른 화면을 봐도 된다
function seek(on) { if (on && (local || gs || room !== 'main')) return; seeking = on; seekAt = performance.now(); send({ t: 'seek', on: on ? 1 : 0 }); quickUI(); }
function quickUI() {
  const s = Math.floor((performance.now() - seekAt) / 1000), n = S?.mq?.[0] || 0, set = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  $('quickB').classList.toggle('on', seeking); set($('quickB'), seeking ? '그만 찾기' : '상대 찾기');
  set($('quickP'), seeking ? `상대를 찾고 있습니다. ${n < 2 ? '아직 혼자 기다리는 중이라 한 명 더 오면 시작할 수 있습니다.' : `${n}명이 찾는 중입니다. 30초쯤 뒤에는 모인 사람끼리 시작합니다.`}` : (n ? `지금 ${n}명이 상대를 찾고 있습니다. ` : '') + '방 코드 없이 비슷한 실력끼리 만납니다. ' + (acct ? '이기면 랭크 점수가 오르고 지면 내려갑니다.' : '아이디로 들어오면 랭크 점수도 쌓입니다.'));
  const key = acct ? rk ? rk.rt + '/' + rk.g : 'new' : ''; if ($('quickR').dataset.k !== key) { $('quickR').dataset.k = key; const m = document.createElement('small'); if (rk) { const T = tierOf(rk.rt); m.textContent = `${rk.rt}점 · ${rk.g}전 ${rk.w}승` + (T.next ? ` · 다음까지 ${T.next - rk.rt}점` : ''); } else m.textContent = '첫 경기를 하면 랭크가 생깁니다'; $('quickR').replaceChildren(...!acct ? [] : rk ? [rankTag(rk.rt), m] : [m]); }
  $('seek').hidden = !seeking || lobbyPanel.dataset.view === 'play'; set($('seekT'), `상대를 찾는 중 ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} · ${Math.max(1, n)}명`);
}
function seekTick() { // 서버 답이 올 때마다
  if (!S.mq) return; if (seeking && S.go) { seeking = false; $('seek').hidden = true; play('ready'); return setTimeout(() => nav('?room=' + S.go), 700); }
  if (seeking && S.mq[1] < 0 && !outbox.some(e => e.t === 'seek')) send({ t: 'seek', on: 1 }); // 끊겼다 다시 이어졌으면 다시 줄을 선다
  quickUI();
}
$('quickB').onclick = () => seek(!seeking); $('seekX').onclick = () => seek(false); if (gs) $('quickW').style.display = 'none';
let turn = 0;
function mmTurn() { // 매칭 방과 밴픽을 하는 학생 방의 차례(들어오기, 밴, 픽)와 남은 시간. 1초마다 바뀌어 여기만 새로 쓴다
  const M = draft(), on = S.ph === 'lobby' && !M.st && M.me >= 0, set = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  set($('rstate'), mmText()); $('mmbar').hidden = !on; if (!on) return;
  if (turn !== M.at) { turn = M.at; peek = null; if (S.bpk && lobbyPanel.dataset.view !== 'room') openView('room'); markSel(); play('ready'); }
  set($('mmS'), ['들어오는 중', '밴', '픽'][M.at]); set($('mmN'), String(M.left)); $('mmbar').classList.toggle('hot', M.at > 0 && M.left <= 5);
  const key = M.at + M.ban.join(); if ($('mmB').dataset.k === key) return; $('mmB').dataset.k = key;
  $('mmB').replaceChildren(...M.at < 2 ? [] : M.ban.map((c, t) => { const d = document.createElement('div'), i = document.createElement('i'), s = document.createElement('span'); if (c) artwork(i, c); s.textContent = `${teamName(t)} 밴 · ${c ? CHARS[c].name : '없음'}`; d.append(i, s); return d; }));
}
function mmText() { // 매칭 방의 안내 한 줄
  const M = draft(), me = S.my; if (S.bpk && M.me < 0) return '들어갈 팀을 눌러 주세요.';
  const wait = !S.mm ? 0 : M.n[0] + M.n[1] - S.roster.filter(o => o.t != null && o.cd >= 0).length; if (S.ph !== 'lobby') return '경기 진행 중입니다. 다음 라운드부터 출전합니다.';
  return M.st === 1 ? (S.rr ? rrText(S.rr) + '. ' : '경기가 끝났습니다. ') + '한 판 더 하려면 다시 찾기를 누르세요.' : M.st === 2 ? '상대가 들어오지 않아 취소되었습니다. 랭크 점수는 그대로입니다.' : M.me < 0 ? '이 경기에 뽑힌 사람만 들어올 수 있습니다.'
    : !M.at ? `${wait > 0 ? wait + '명이 들어오는 중입니다. ' : ''}모두 들어오면 밴을 시작합니다.` : M.at === 1 ? '막고 싶은 캐릭터를 누르세요. 우리 팀에서 표가 가장 많은 한 명을 두 팀 모두 못 씁니다.' : me?.ok ? '모두 고르면 바로 시작합니다.' : '캐릭터를 고르고 선택 완료를 눌러 주세요.';
}
$('rbp').onclick = () => send({ t: 'bp', on: S.bp ? 0 : 1 }); $('mmX').onclick = () => send({ t: 'stop' });
$('pnew').onclick = () => nav('?room=' + newRoomNo());
$('pform').onsubmit = e => { e.preventDefault(); const c = $('pcode').value.replace(/\D/g, ''); if (c.length === 4 || 'p-' + c === CUP) nav('?room=p-' + c); else $('pcode').focus(); };
$('pmain').onclick = () => nav('?room=' + CUP);
$('rleave').onclick = () => nav('?');
$('rcopy').onclick = () => navigator.clipboard.writeText(location.href).then(() => '복사했습니다', () => '코드 ' + room.slice(2)).then(t => { $('rcopy').textContent = t; setTimeout(() => $('rcopy').textContent = '초대 주소 복사', 2000); });
$('rgo').onclick = () => { if (S.mm && (S.mm.st || S.mm.me < 0)) nav('?q=1'); else if (S.host === myId && !S.bpk) send({ t: 'start' }); else send({ t: 'ok', on: S.my.ok ? 0 : 1 }); };
for (const [id, name] of [['', '랜덤'], ...openMaps().map(([k, m]) => [k, m.name])]) {
  const b = document.createElement('button'), n = document.createElement('span');
  b.className = 'map'; b.dataset.map = id; b.style.backgroundImage = `url(${mapThumb(id || 'random')})`; n.textContent = name; b.append(n); b.onclick = () => send({ t: 'map', map: id }); $('rmaps').append(b);
}
$('rmaps').style.setProperty('--maps', $('rmaps').children.length); // 시즌마다 맵이 늘어난다
// 경기 모드: 대기방에서는 방장이, AI 연습에서는 내가 고른다. 규칙은 rules.js의 "빠른 모드"
const MODES = { '': ['장치 설치전', '장치를 설치하거나 막습니다. 6라운드를 먼저 이기면 승리합니다.'], dm: ['5분 난전', '쓰러져도 바로 살아납니다. 5분 동안 더 많이 쓰러뜨린 팀이 이깁니다. 총은 모두 무료입니다.'], gg: ['총 릴레이', '처치할 때마다 총이 바뀝니다. 총 아홉 자루를 지나 마지막 칼까지 먼저 처치한 사람의 팀이 이깁니다. 스킬은 없습니다.'], wd: ['세상이 바뀌는 판', '장치 설치전과 규칙이 같습니다. 대신 라운드마다 게임 전체가 블록 세상, 연필 그림, 네온 세상으로 통째로 바뀝니다.'], gt: ['거인 술래잡기', '한 명이 거인이 되고 나머지가 힘을 합쳐 막습니다. 잡힌 사람은 작은 괴물이 되어 편이 바뀝니다. 세 번 해서 점수가 가장 높은 사람이 1등입니다. 여섯 명이 안 되면 AI가 채웁니다.'], pr: ['물건 숨바꼭질', '상자나 화분 같은 물건으로 변신해 숨고, 술래가 권총으로 찾습니다. 들킨 사람은 술래가 됩니다. 이따금 물건에서 소리가 나니 조심하세요. 세 번 해서 점수가 가장 높은 사람이 1등입니다. 여섯 명이 안 되면 AI가 채웁니다.'] };
const modeOf = () => S.qk.k === 'bs' ? ['클랜 보스전', ''] : MODES[S.qk.k]; // 보스전은 클랜 화면에서만 열어 고르는 칸(MODES)에는 없다
let soloMode = Object.hasOwn(MODES, new URLSearchParams(location.search).get('mode')) ? new URLSearchParams(location.search).get('mode') : '';
for (const box of document.querySelectorAll('#rmode, #solobox .modes')) { for (const k in MODES) { const b = document.createElement('button'); b.dataset.mode = k; b.textContent = MODES[k][0]; b.onclick = () => { if (local) { soloMode = k; lastSig = ''; lobbyUI(); } else send({ t: 'mode', k }); }; box.append(b); } box.append(document.createElement('p')); }
function modeUI(box, now, can) { for (const b of box.querySelectorAll('button')) { const on = b.dataset.mode === now; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.disabled = !can; } box.lastChild.textContent = MODES[now][1]; }
const me0 = () => S.my?.t;
function roomUI() { // 대기방: 두 팀의 자리, 맵, 시작
  const C = S.cup, wait1 = C && me0() == null; $('room').classList.toggle('wait', !!wait1); if (wait1) cupRoom();
  const open = S.ph === 'lobby', B = open && S.bpk, bp = open && S.bp && !S.mm, host = S.free && S.host === myId && !B, me = S.my, people = S.roster.filter(o => o.t != null), el = (tag, cls, txt) => { const x = document.createElement(tag); x.className = cls; if (txt) x.textContent = txt; return x; };
  $('roomBtn').hidden = !inRoom(); $('roomT').textContent = C ? (!wait1 && C.now ? cupAt(C, C.now).map(t => C.teams[t]).join(' 대 ') : C.n || '대회방 602') : S.war ? S.war.boss ? '클랜 보스전 · ' + S.war.n[0] : S.war.n.join(' 대 ') : S.mm ? `빠른 매칭 ${S.mm.n.join(' 대 ')}` : S.free ? '대기방 ' + room.slice(2) : '공식 대기방'; $('rcopy').hidden = !S.free || !!S.mm;
  const here = S.roster.filter(o => o.lg).map(o => o.id).join(); if (here !== hereKey) { hereKey = here; social(); } // 들어온 사람이 이미 친구인지 알아야 친구 추가 단추를 감춘다
  const pals = new Set(soc ? [...soc.friends, ...soc.asks, ...soc.sent].map(o => o.pid) : []);
  const left = people.filter(o => o.cd >= 0 && !o.ok && o.id !== S.host), none = S.free && !C && !S.mm ? S.roster.filter(o => o.t == null) : [];
  for (const t of [0, 1]) {
    if (t && S.war?.boss) { bossRoom($('r1')); continue; }
    const box = $('r' + t), list = people.filter(o => o.t === t), join = !C && !S.mm && !(B && me?.t != null) && me?.t !== t && list.length < 5 && (!S.war || S.war.me === t), top = el(join ? 'button' : 'div', 'top');
    top.append(el('span', '', C && C.now ? C.teams[cupAt(C, C.now)[t]] : teamName(t)), el('span', '', join ? '들어가기' : list.length + ' / ' + (S.mm ? S.mm.n[t] : 5))); if (join) top.onclick = () => { sel.team = t; pick(); };
    box.replaceChildren(top, ...list.map(o => {
      const bot = o.cd < 0, ok = open && (bot || o.ok), s = el('div', 'seat' + (o.id === myId ? ' me' : '') + (ok ? ' ok' : '')), face = el('i', ''), d = el('div', '');
      artwork(face, o.c); const nb = el('b', '', bot ? 'AI' : ''); if (!bot) nameIn(nb, o); d.append(nb, el('small', '', CHARS[o.c].name + (bot || !open ? '' : B && B.at === 1 ? ' · 밴 고르는 중' : o.id === S.host && !B ? ' · 방장' : bp && !B ? ok ? ' · 준비 완료' : ' · 준비 중' : ok ? ' · 선택 완료' : ' · 고르는 중'))); s.append(face, d); if (S.mm && open && !bot) { const T = S.mm.rt[o.id] && tierOf(S.mm.rt[o.id]), m = d.lastChild; m.replaceChildren((o.ok ? '✓ ' : '') + CHARS[o.c].name + (T ? ' · ' : ''), ...T ? [Object.assign(document.createElement('span'), { textContent: T.n, style: 'color:' + T.c })] : []); }
      if (host && open && !S.war && o.id !== myId) { const x = el('button', 'out', '×'); x.setAttribute('aria-label', (bot ? CHARS[o.c].name + ' 봇' : o.n) + ' 빼기'); x.onclick = () => send({ t: 'out', id: o.id }); s.append(x); }
      if (soc && o.lg && o.id !== myId && !pals.has(o.id)) { const x = el('button', 'pal'); x.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 6 0 0 1 14 0v2M19 8v6M16 11h6"/></svg>'; x.title = '친구 추가'; x.setAttribute('aria-label', o.n + ' 님에게 친구 요청 보내기'); x.onclick = () => social('ask', { pid: o.id }); s.append(x); }
      return s;
    }), ...Array.from({ length: Math.max(0, (S.mm ? S.mm.st ? 0 : S.mm.n[t] : 5) - list.length) }, (_, i) => { const add = host && open && !S.war && !i, v = el(add ? 'button' : 'div', 'vacant', add ? '+ AI 넣기' : S.mm ? '들어오는 중' : '빈 자리'); if (add) v.onclick = () => send({ t: 'bot', team: t }); return v; }));
  }
  document.querySelector('.deck').style.display = open ? '' : 'none'; $('rmaps').style.visibility = S.free && !C && !S.war?.boss ? '' : 'hidden'; $('rmaps').style.display = S.mm || B ? 'none' : '';
  for (const b of $('rmaps').children) { const on = b.dataset.map === S.pick; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.disabled = !host; }
  { const on = open && S.free && !C && !S.mm && !S.war && !B; $('rmode').style.display = $('rbp').style.display = on ? '' : 'none'; $('room').classList.toggle('pick', !!on); } modeUI($('rmode'), S.md || '', host); { const b = $('rbp'); b.disabled = !host; b.classList.toggle('on', !!S.bp); b.setAttribute('aria-checked', String(!!S.bp)); b.lastChild.textContent = S.bp ? '켬' : '끔'; if (S.bp && !S.md) $('rmode').lastChild.textContent = '밴픽: 시작하면 팀마다 한 명을 막고(10초) 캐릭터를 고릅니다(15초).'; } $('mmX').hidden = !B || S.host !== myId;
  if (open && S.pick) new Image().src = mapArt(S.pick); // 시작할 때 바로 보이게 고른 맵만 미리 받는다
  const wait = !host && me?.ok; const boss = S.war?.boss, alone = boss ? people.filter(o => o.t === 0 && o.cd >= 0).length < 2 : S.war && [0, 1].some(t => !people.some(o => o.t === t && o.cd >= 0)); $('rgo').disabled = me?.t == null || host && (left.length > 0 || alone); $('rgo').classList.toggle('wait', !!wait);
  $('rgo').textContent = host ? (left.length ? `${left.length}명이 ${bp ? '준비' : '고르는'} 중` : alone ? boss ? '두 명부터 시작' : '상대를 기다리는 중' : boss ? '도전 시작' : bp ? '밴픽 시작' : '게임 시작') : wait ? (bp && !B ? '준비 완료 ✓' : '선택 완료 ✓') : bp && !B ? '준비 완료' : '캐릭터 선택 완료';
  if (S.mm || B) { const M = draft(), again = S.mm && (M.st || M.me < 0); if (again) { $('rgo').textContent = '다시 찾기'; $('rgo').disabled = false; $('rgo').classList.remove('wait'); } else if (M.at < 2) { const c = M.v?.[myId]; $('rgo').disabled = true; $('rgo').textContent = !M.at ? '기다리는 중' : c ? CHARS[c].name + '에 투표함' : '밴할 캐릭터 고르기'; } return mmTurn(); }
  $('mmbar').hidden = true; turn = 0;
  if (wait1) return $('rstate').textContent = C.rounds.at(-1)?.[0] != null ? '대회가 끝났습니다.' : !C.now ? (C.teams.length ? '관리자가 다음 경기를 부르기를 기다리는 중입니다.' : '관리자가 팀을 나누기를 기다리는 중입니다.') : cupStage(C, C.now) + (open ? ' 준비 중입니다.' : ` 진행 중 · ${S.sc[0]} 대 ${S.sc[1]}`);
  $('rstate').textContent = !open ? boss ? '보스전이 진행 중입니다. 끝나면 함께 도전할 수 있습니다.' : S.qk ? `${modeOf()[0]} 진행 중입니다. 캐릭터를 고르고 팀에 들어가면 바로 출전합니다.` : '경기 진행 중입니다. 캐릭터를 고르고 팀에 들어가면 다음 라운드부터 출전합니다.'
    : (S.war && S.war.me < 0 ? boss ? '이 클랜의 사람만 도전할 수 있습니다.' : '두 클랜의 사람만 뛸 수 있습니다.' : me?.t == null ? '들어갈 팀을 눌러 주세요.' : alone ? boss ? '혼자서는 깰 수 없습니다. 클랜 사람을 한 명 더 불러 주세요.' : '상대 클랜이 들어오기를 기다리는 중입니다.' : host ? (left.length ? bp ? '모두 준비 완료를 누르면 시작할 수 있습니다.' : '모두 캐릭터를 고르면 시작할 수 있습니다.' : boss ? '모두 준비됐습니다. 도전 시작을 누르세요.' : '모드와 맵을 정하고 게임 시작을 누르세요.') : wait ? (S.free && !C ? '방장이 시작하기를 기다리는 중입니다.' : '관리자가 시작하기를 기다리는 중입니다.') : bp ? '준비 완료를 눌러 주세요. 캐릭터는 밴이 끝난 뒤에 다시 고릅니다.' : '캐릭터를 고르고 선택 완료를 눌러 주세요.')
    + (none.length ? ' 팀을 안 고른 사람: ' + none.map(o => o.n).join(', ') : '');
}
function bossRoom(box) { // 보스전 대기방의 오른쪽: 상대 자리 대신 무엇을 함께 해야 하는지 알려 준다
  if (box.dataset.boss) return; box.dataset.boss = 1; const el = (t, c, s) => { const x = document.createElement(t); x.className = c; x.textContent = s; return x; }, top = el('div', 'top', ''); top.append(el('span', '', BSN), el('span', '', '7분'));
  box.replaceChildren(top, ...[['등을 쏘기', '앞은 단단합니다. 한 명이 끄는 동안 나머지가 등의 코어를 쏩니다.'], ['발판 함께 밟기', '보호막이 켜지면 한 명씩 나눠 밟고 3초 버팁니다.'], ['함께 막기', '초록 원에 모여 나눠 맞습니다.'], ['붙잡힌 동료 구하기', '7초 안에 거신을 쏘아 풀어 줍니다.'], ['일으키기', '쓰러진 동료 옆에 2.5초 서 있습니다.']].map(([a, b]) => { const s = el('div', 'how', ''); s.append(el('b', '', a), el('small', '', b)); return s; }));
}
$('abot0').onclick = () => send({ t: 'bot', team: 0 }); $('abot1').onclick = () => send({ t: 'bot', team: 1 }); $('anobot').onclick = () => send({ t: 'nobot' });
$('aall').onclick = () => { follow = null; lastSig = ''; };
let held = false; $('admin').onpointerdown = () => held = true; addEventListener('pointerup', () => setTimeout(() => held = false)); addEventListener('pointercancel', () => held = false); // 누르는 동안에는 다시 그리지 않는다: 단추가 바뀌면 누른 것이 사라진다
function adminUI() {
  if (held) return;
  const sig = JSON.stringify([S.roster.map(o => [o.id, o.n, o.t, o.c, o.al, o.hp, o.k, o.d, S.cup && S.ph === 'lobby' ? 0 : Math.round(o.pg / 10), o.ok]), S.ph, S.pz, S.sc, follow, cupV?.v, cupSel, S.tv]);
  if (sig === lastSig) return; lastSig = sig;
  if (S.cup) { $('admin').style.display = S.ph === 'lobby' ? 'block' : 'none'; $('tvst').textContent = S.tv ? 'TV 연결됨' : tvNote; $('tvst').className = S.tv ? 'ok' : ''; $('ccopy').nextSibling.disabled = !!S.tv; }
  $('admin').classList.toggle('board', !!S.cup && S.ph === 'lobby'); $('abots').hidden = !!S.cup; if (S.cup) cupAdmin();
  $('astate').textContent = ({ lobby: '대기실', prep: '준비 시간', live: '경기 중', planted: '장치 설치됨', end: '라운드 종료', over: '경기 종료' })[S.ph] + ` · 접속 ${S.roster.length}명 · 맵: ${MAPS[S.map].name}`;
  if (!S.cup) $('astart').disabled = S.ph !== 'lobby'; $('astop').disabled = $('apause').disabled = S.ph === 'lobby'; $('apause').textContent = S.pz ? '다시 시작' : '일시정지';
  const ul = $('alist'); ul.textContent = '';
  for (const o of S.roster.filter(o => !S.cup || o.t != null).sort((a, b) => (a.t ?? 9) - (b.t ?? 9))) {
    const b = document.createElement('button');
    b.textContent = `${o.t == null ? '대기' : TEAMN[o.t]} · ${o.n} (${CHARS[o.c].name}) ${o.al ? '체력 ' + o.hp : S.ph === 'lobby' ? '' : '사망'} · ${o.k}킬 ${o.d}데스 · 핑 ${Math.round(o.pg / 10) * 10}ms`;
    if (o.t != null) b.style.borderColor = COL[o.t];
    b.classList.toggle('on', follow === o.id);
    b.onclick = () => { follow = o.id; lastSig = ''; };
    ul.append(b);
  }
}

