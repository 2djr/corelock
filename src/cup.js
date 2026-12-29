// ---- 관리자(선생님) 화면: 시작, 중지, 학생 골라서 관전 ----
for (const [id, m] of openMaps()) $('amap').add(new Option(m.name, id));
$('ago').onclick = () => { adminKey = $('apw').value; $('aerr').textContent = ''; $('akey').hidden = true; $('actl').hidden = false; loop(); };
$('astart').onclick = () => send({ t: 'start', map: $('amap').value });
$('astop').onclick = () => send({ t: 'stop' });
$('apause').onclick = () => send({ t: 'pause' });
// ---- 대회 방 (코드 602): 팀과 대진표는 서버(rules.js의 s.cup)가 갖고 있다. 관리자 화면은 진행을, 학생 화면은 내 팀과 대진표를 보여 준다 ----
const cupDo = (op, o) => send({ t: 'cup', op, ...o }), tag = (name, cls, txt, on) => { const x = document.createElement(name); if (cls) x.className = cls; if (txt != null) x.textContent = txt; if (on) x.onclick = on; return x; };
let cupSel = null, cupWipe = false; // cupSel: 관리자가 대진표에서 누른 경기
const cupAt = (C, k) => { const [r, i] = k.split('-'), row = C.rounds[r] || []; return [row[i * 2], row[i * 2 + 1]]; };
const cupKeys = C => C.rounds.slice(0, -1).flatMap((row, r) => Array.from({ length: row.length / 2 }, (_, i) => r + '-' + i));
const cupSet = (C, k) => cupAt(C, k).every(t => t != null && t >= 0); // 두 팀이 모두 정해진 경기
const cupNext = C => cupKeys(C).find(k => cupSet(C, k) && C.win[k] == null) || null;
const cupStage = (C, k) => { const n = C.rounds[k.split('-')[0]].length; return (n === 2 ? '결승' : n === 4 ? '준결승' : n + '강') + (n === 2 ? '' : ' ' + (+k.split('-')[1] + 1) + '경기'); };
function cupTree(C, mine, pick) { // 대진표. pick이 있으면(관리자) 경기를 누를 수 있다
  const box = tag('div'), champ = C.rounds.at(-1)?.[0];
  if (champ != null) { const c = tag('div', 'champ', C.teams[champ]); c.prepend(tag('small', '', '우승')); box.append(c); }
  const tree = tag('div', 'brk'); box.append(tree);
  C.rounds.slice(0, -1).forEach((row, r) => {
    const side = tag('div'), col = tag('div', 'col'); side.append(tag('h4', '', row.length === 2 ? '결승' : row.length === 4 ? '준결승' : row.length + '강'), col); tree.append(side);
    for (let i = 0; i < row.length / 2; i++) {
      const k = r + '-' + i, two = cupAt(C, k), w = C.win[k], live = pick && cupSet(C, k), m = tag(live ? 'button' : 'div', 'bm' + (C.now === k ? ' now' : '') + (mine >= 0 && two.includes(mine) ? ' mine' : '') + (pick && cupSel === k ? ' sel' : ''), null, live && (() => pick(k)));
      two.forEach((t, j) => { const s = tag('span', w === j ? 'won' : t == null || t < 0 ? 'tbd' : w != null ? 'lose' : ''); s.append(tag('i', '', t == null ? '미정' : t < 0 ? '부전승' : C.teams[t]), tag('b', '', C.now === k && S.ph !== 'lobby' ? S.sc[j] : C.sc[k] ? C.sc[k][j] : w === j ? '승' : '')); m.append(s); });
      const cell = tag('div', 'mc'); cell.append(m); col.append(cell);
    }
  });
  return box;
}
function cupShut() { $('room').classList.add('wait'); $('roomT').textContent = '대회방 602'; $('rstate').textContent = ''; const d = tag('div', 'say', '관리자가 대회를 열면 저절로 들어갑니다. 이 화면을 켜 두세요.'); d.prepend(tag('b', '', '아직 대회가 열리지 않았습니다')); $('cup').replaceChildren(d); }
function cupRoom() { // 학생: 내 팀, 팀 고르기, 대진표
  const C = S.cup, my = C.men.find(m => m[1] === myId), mine = my ? my[3] : -1, left = tag('div'), card = tag('div', 'my'), two = C.now ? cupAt(C, C.now) : [], run = S.ph !== 'lobby', out = mine >= 0 && cupKeys(C).some(k => { const j = cupAt(C, k).indexOf(mine); return j >= 0 && C.win[k] === 1 - j; });
  card.append(tag('small', '', '내 팀'), tag('b', '', mine < 0 ? '아직 없음' : C.teams[mine]), tag('p', '', mine < 0 ? (C.teams.length && !C.lock ? '아래에서 팀을 고르세요.' : '관리자가 팀을 정해 줍니다.') : C.men.filter(m => m[3] === mine).map(m => m[2]).join(', ')));
  if (mine >= 0) card.append(tag('p', '', C.rounds.at(-1)?.[0] === mine ? '우승을 축하합니다!' : out ? '이번 대회 경기를 마쳤습니다.' : two.includes(mine) ? '우리 팀 경기입니다.' : '우리 팀 차례가 되면 캐릭터 고르는 화면이 나옵니다.'));
  left.append(card); if (!acct) { const w = tag('div', 'my warn', '들어가기를 누르고 아이디로 들어와야 대회 상품을 받을 수 있습니다.'); w.append(tag('button', 'go', '들어가기', () => openLogin())); left.append(w); }
  if (run && S.ph !== 'over') left.append(tag('button', 'see', `${two.map(t => C.teams[t]).join(' 대 ')} 관전하기`, () => { spec = true; follow = null; lobbyUI(); }));
  if (C.teams.length && !C.lock) { const list = tag('div', 'tpick'); C.teams.forEach((n, i) => { const c = C.men.filter(m => m[3] === i).length, b = tag('button', i === mine ? 'on' : '', n, () => send({ t: 'team', tm: i === mine ? -1 : i })); b.append(tag('span', '', c + ' / 5')); b.disabled = c > 4 && i !== mine; list.append(b); }); left.append(tag('h3', '', '팀 고르기'), list); }
  const right = tag('div'); right.append(C.rounds.length ? cupTree(C, mine) : tag('p', '', '팀이 정해지면 여기에 대진표가 나옵니다.')); $('cup').replaceChildren(left, right);
}
function cupAdmin() { // 관리자: 참가자, 대진표, 이번 경기
  const C = S.cup, open = S.ph === 'lobby', champ = C.rounds.at(-1)?.[0] != null;
  if (!C.teams.length) { const old = store('cup'); if (cupWipe) store('cup', null); else if (old?.teams?.length) cupDo('load', old); cupWipe = false; } // 서버가 다시 켜져 잊었으면 이 브라우저가 갖고 있던 것으로 되살린다
  else if (!cupWipe) { store('cup', { n: C.n, teams: C.teams, seed: C.rounds[0], win: C.win, sc: C.sc, fill: C.fill, id: C.id, men: C.men.filter(m => m[3] >= 0).map(m => [m[2], m[3]]) }); }
  if (document.activeElement !== $('cname')) $('cname').value = C.n;
  $('cfill').checked = !!C.fill; $('csplit').disabled = C.men.filter(m => m[1]).length < 2;
  if (document.activeElement?.parentNode?.parentNode?.parentNode !== $('cmen')) { // 고르는 중인 칸을 다시 그려 닫아 버리지 않는다
    const row = m => { const p = tag('p', m[1] ? '' : 'off'), s = tag('select'); s.setAttribute('aria-label', m[2] + ' 님의 팀'); s.add(new Option('팀 없음', -1)); C.teams.forEach((n, i) => s.add(new Option(n, i))); s.value = m[3]; s.onchange = () => { s.blur(); cupDo('put', { no: m[0], tm: +s.value }); lastSig = ''; }; s.onblur = () => lastSig = ''; p.append(tag('span', '', m[2] + (m[1] ? '' : ' (나감)')), s); return p; };
    const team = (n, i) => { const list = C.men.filter(m => m[3] === i), d = tag('div', 'cteam' + (i < 0 ? ' none' : '')), h = tag('h4', '', n); h.append(tag('span', '', list.length + '명')); d.append(h, ...list.map(row)); return i < 0 && !list.length ? '' : d; };
    $('cmen').replaceChildren(team('팀 없는 사람', -1), ...C.teams.map(team)); if (!C.men.length) $('cmen').append(tag('p', 'hint', '학생이 코드 602로 들어오면 여기에 나옵니다.'));
  }
  if (cupSel && (!C.rounds.length || !cupSet(C, cupSel))) cupSel = null;
  $('bview').replaceChildren(C.rounds.length ? cupTree(C, -1, k => { cupSel = k; lastSig = ''; }) : tag('p', 'hint', '팀을 나누면 대진표가 저절로 만들어집니다.')); $('bdraw').hidden = !C.rounds.length;
  const k = open ? cupSel || C.now || cupNext(C) : C.now, two = k ? cupAt(C, k) : [], done = k && C.win[k] != null, called = k && C.now === k;
  $('cwhat').textContent = k ? cupStage(C, k) : '이번 경기';
  $('cvs').replaceChildren(...(k ? [tag('div', 'vs')] : [tag('p', 'hint', champ ? '대회가 끝났습니다.' : '대진표를 만들면 첫 경기가 여기에 나옵니다.')]));
  if (k) two.forEach((t, j) => { const d = tag('div'), b = tag('b', '', C.teams[t]), men = C.men.filter(m => m[3] === t); b.append(tag('span', '', !open ? S.sc[j] : C.sc[k] ? C.sc[k][j] : done && C.win[k] === j ? '승' : '')); d.append(b);
    for (const m of men) { const o = S.roster.find(o => o.id === m[1]); if (open) d.append(tag('p', !o ? 'no' : called && o.ok ? 'ok' : '', m[2] + (!o ? ' · 나감' : !called ? '' : o.ok ? ` · ${CHARS[o.c].name} 선택 완료` : ' · 고르는 중'))); } if (!men.length) d.append(tag('p', 'no', '팀원이 없습니다')); $('cvs').firstChild.append(d); });
  const here = t => C.men.some(m => m[3] === t && m[1]), ready = k && two.every(here), act = [];
  if (k && done) act.push(tag('button', '', '결과 지우기', () => cupDo('win', { m: k, k: null })));
  else if (k) act.push(called ? tag('button', '', '부르기 취소', () => cupDo('call', {})) : tag('button', 'go', '두 팀 부르기', () => { cupDo('call', { m: k }); cupSel = null; lastSig = ''; }));
  $('cskip').hidden = !k || done; if (k) $('cskip').lastChild.replaceChildren(...two.map((t, j) => tag('button', '', C.teams[t] + ' 승', () => { cupDo('win', { m: k, k: j }); cupSel = null; lastSig = ''; })));
  if (cupSel && cupNext(C) && cupSel !== cupNext(C)) act.push(tag('button', '', '다음 경기 보기', () => { cupSel = null; lastSig = ''; }));
  $('ccall').replaceChildren(...act);
  prizeAdmin(C);
  $('astart').hidden = !called; $('astart').disabled = !ready; $('astart').textContent = !ready ? '팀원을 기다리는 중' : '경기 시작';
}
// 대회 상품: 우승팀은 권총과 배너와 우승 칭호, 참가자 모두는 검과 참가 배너와 칭호. 단추를 눌러야 나간다(연습 대회에서 저절로 나가지 않게)
const PZ = { '65pistol': '우승(권총, 배너, 칭호)', '66knife': '참가(검, 배너, 칭호)', '95pistol': '반 대항전 참가(권총, 배너, 칭호)', '96rifle': '반 대항전 승리(돌격소총, 배너, 칭호)', '97knife': '반 대항전 패배(칼, 배너, 칭호)' }; let pzRows = null, pzBusy = false, pzSeen = '';
async function pz(op, o) {
  if (pzBusy) return; pzBusy = true; $('pzErr').textContent = '';
  try { pzRows = (await api('prize', { tok: acct?.tok, op, ...o })).rows; } catch (e) { $('pzErr').textContent = e.code ? e.message : '서버에 연결하지 못했습니다. 다시 눌러 주세요.'; $('pzMore').open = true; }
  pzBusy = false; lastSig = ''; pzList();
}
function pzList() {
  const cups = [...new Set((pzRows || []).map(r => r.cup))]; $('pzList').replaceChildren(...cups.map(c => { const d = tag('div', 'cteam'), h = tag('h4', '', c ? new Date(c).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' 대회' : '직접 준 상품'); d.append(h);
    if (c) { const b = tag('button', '', '모두 거두기'); b.onclick = () => sure(b, () => pz('undo', { cup: c }), true, '정말 거둘까요? 한 번 더'); h.append(b); }
    for (const r of pzRows.filter(r => r.cup === c)) { const p = tag('p'), b = tag('button', '', '거두기'); b.onclick = () => sure(b, () => pz('take', { id: r.id, k: r.k }), true, '한 번 더'); p.append(tag('span', '', `${r.id} · ${PZ[r.k] || r.k}`), b); d.append(p); } return d; }));
  if (pzRows && !cups.length) $('pzList').append(tag('p', 'hint', '아직 받은 사람이 없습니다.'));
}
function prizeAdmin(C) {
  const men = C.men.filter(m => m[3] >= 0), champ = C.rounds.at(-1)?.[0], win = men.filter(m => m[3] === champ), out = men.filter(m => !m[4]), paid = champ != null && C.paid === champ, soon = giftSoon(SKINS.find(s => s.cup));
  $('pzSay').textContent = soon ? '대회 상품은 12월 28일부터 줄 수 있습니다. 그날이 되면 여기에 단추가 나옵니다.' : paid ? `상품을 주었습니다. 우승 상품 ${win.filter(m => m[5] > 1).length} / ${win.length}명, 참가 상품 ${men.filter(m => m[5]).length} / ${men.length}명` : champ != null ? `우승팀 ${C.teams[champ]}에게 권총과 배너와 우승 칭호, 참가자 모두에게 검과 참가 배너와 칭호를 줍니다. 연습 대회라면 누르지 마세요.` : '우승팀은 권총과 배너와 우승 칭호, 참가자 모두는 검과 참가 배너와 칭호를 받습니다. 우승팀이 정해지면 여기에 단추가 나옵니다.';
  $('pzNo').textContent = out.length ? `아이디로 들어오지 않은 사람 ${out.length}명: ${out.map(m => m[2]).join(', ')}. 이 방에서 로그인하면 ${paid ? '저절로 받습니다' : '받을 수 있습니다'}.` : '';
  const n = C.men.map(m => m[5]).join(); if ($('pzMore').open && pzRows && n !== pzSeen) { pzSeen = n; pz('list'); }
  $('pzPay').hidden = soon || champ == null || paid; if (!$('pzPay').dataset.t) $('pzPay').textContent = `상품 주기 (우승 ${win.length}명, 참가 ${men.length}명)`;
}
$('pzPay').onclick = () => sure($('pzPay'), () => pz('pay'), true, '진짜 대회가 맞나요? 한 번 더'); $('pzMore').ontoggle = () => { if ($('pzMore').open && !pzRows) pz('list'); };
for (const b of document.querySelectorAll('[data-pz]')) b.onclick = () => { if ($('pzId').value.trim()) pz('give', { id: $('pzId').value, k: b.dataset.pz }); else $('pzId').focus(); };
$('csplit').onclick = () => sure($('csplit'), () => cupDo('split', { size: +$('csize').value }), S.cup.lock);
$('bmake').onclick = () => { const list = $('bnames').value.split('\n').map(v => v.trim()).filter(Boolean); if (list.length > 1) sure($('bmake'), () => cupDo('teams', { list }), S.cup.lock); else $('bnames').focus(); };
$('bshuf').onclick = () => sure($('bshuf'), () => cupDo('draw'), S.cup.lock); $('cnew').onclick = () => sure($('cnew'), () => { cupWipe = true; cupDo('new'); }, S.cup.teams.length);
function sure(b, go, ask, why = '결과가 지워집니다. 한 번 더') { if (!ask || b.dataset.t) { b.textContent = b.dataset.t || b.textContent; delete b.dataset.t; return go(); } b.dataset.t = b.textContent; b.textContent = why; setTimeout(() => { if (b.dataset.t) { b.textContent = b.dataset.t; delete b.dataset.t; } }, 4000); } // 결과가 지워지는 일은 두 번 눌러야 한다
$('cname').onchange = () => cupDo('name', { n: $('cname').value }); $('cfill').onchange = () => cupDo('fill', { on: $('cfill').checked }); $('cleave').onclick = () => nav('?');
$('ccopy').onclick = () => navigator.clipboard.writeText(location.origin + location.pathname + '?room=' + CUP).then(() => '복사했습니다', () => '코드 602').then(t => { $('ccopy').textContent = t; setTimeout(() => $('ccopy').textContent = '초대 주소 복사', 2000); });
