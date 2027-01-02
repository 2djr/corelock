// ---- 전적과 순위: 서버가 센 값을 받아 보여 주기만 한다 ----
// 랭크: 빠른 매칭에서만 오르내린다(match.js, rules.js의 ranked). 1000점에서 시작하고 800점 아래로는 안 내려간다. 50점마다 한 칸, 마스터는 칸이 없다
const RANKS = [['브론즈', '#d79a6a'], ['실버', '#c3d2dc'], ['골드', '#ffd166'], ['플래티넘', '#5fe3d0'], ['다이아', '#93a9ff'], ['마스터', '#ff7f9c']], TIER0 = 800, TIER1 = 50;
const tierOf = rt => { const i = Math.max(0, Math.floor((rt - TIER0) / TIER1)), t = Math.min(RANKS.length - 1, Math.floor(i / 3)), sub = t === RANKS.length - 1 ? 0 : 3 - i % 3; return { i: t === RANKS.length - 1 ? 15 : i, n: RANKS[t][0] + (sub ? ' ' + sub : ''), c: RANKS[t][1], sub, next: sub ? TIER0 + (i + 1) * TIER1 : 0 }; };
const rankTag = rt => { const T = tierOf(rt), e = document.createElement('span'), i = document.createElement('i'); e.className = 'rk'; e.style.setProperty('--c', T.c); i.textContent = T.sub || '★'; e.append(i, T.n); return e; };
const rrText = ([d, rt]) => { const T = tierOf(rt), W = tierOf(rt - d); return `랭크 점수 ${d < 0 ? '−' + -d : '+' + d} · ${T.i > W.i ? T.n + ' 승급!' : T.i < W.i ? T.n + '(으)로 내려감' : T.n} (${rt}점)`; };
let seeking = false, seekAt = 0; // 빠른 매칭을 찾는 중인가, 언제부터
let rk = null; // 내 랭크 { rt, g, w }. 매칭 경기를 한 적이 없으면 null
let rec = null, recGid = 0, rankBy = 'rr', rankN = 0; // rec: 캐릭터마다 내 전적. 아직 못 받았으면 null
const NOREC = { pt: 0, g: 0, w: 0, k: 0, d: 0, a: 0, sn: 0, hn: 0 }, recOf = id => rec[id] || NOREC;
const kdOf = o => (o.k / Math.max(1, o.d)).toFixed(2), accOf = o => o.sn ? Math.round(o.hn / o.sn * 100) + '%' : '-';
function recUI() {
  $('draftBtn').lastChild.textContent = bag.pk || ''; // 안 쓴 캐릭터 선택권
  quickUI(); tutBtns();
  for (const b of $('chars').children) { const id = b.dataset.char, has = owned(id); b.classList.toggle('lock', !has); b.lastChild.textContent = !has ? GIFT[id] ? '3승' : bag.pk ? '선택권 가능' : '코어 ' + CHAR_COST : acct && rec && recOf(id).pt || ''; }
  $('roles').querySelector('.on')?.onclick(); // 가진 것이 바뀌면 보이는 캐릭터도 바뀐다
  $('bio').dataset.id = ''; markSel(); if (lobbyPanel.dataset.view === 'mine') mineUI(); if (lobbyPanel.dataset.view === 'card') profUI();
}
function bondSeed() { // 친밀도가 생기기 전에 함께한 경기를 계정마다 한 번만 옮겨 온다(fr0). 전적과 캐릭터 승리 수 중 큰 쪽
  if (bag.n.fr0) return; loadBag(); for (const id of rosterIds) { const n = Math.max(frOf(id), recOf(id).g, bag.n['wc_' + id] || 0); if (n) bag.n['fr_' + id] = n; } bag.n.fr0 = 1; saveBag();
}
async function loadRec() {
  const a = acct; if (!a) return;
  try { const r = await api('stats', { tok: a.tok }); if (acct !== a) return; rk = r.rk || null; if (r.boss && !$('rankS').querySelector('[data-by=map]')) rankTab('map', '맵 승률'); rec = Object.fromEntries(r.rows.map(o => [o.ch, o])); bondSeed(); recUI(); } catch {} // 못 받으면 있던 값을 그대로 둔다
}
function board(head, rows) { // [이름, 값 만드는 함수, 칸 모양]으로 표 하나를 그린다. 이름은 다른 사람이 적은 글이라 textContent로만 넣는다
  const t = document.createElement('table'), row = (tag, vals, me) => { const r = t.insertRow(); if (me) r.className = 'me'; vals.forEach((v, i) => { const c = document.createElement(tag); c.textContent = v; c.className = head[i][2] || ''; r.append(c); }); };
  row('th', head.map(h => h[0])); for (const o of rows) row('td', head.map(h => h[1](o)), o.me); return t;
}
const COLS = [['숙련도', o => o.pt, 's'], ['승 / 경기', o => o.w + ' / ' + o.g], ['킬 / 데스 / 도움', o => `${o.k} / ${o.d} / ${o.a}`], ['킬뎃', kdOf], ['명중률', accOf]];
function mapBoard(rows) { // 맵마다 공격과 수비의 라운드 승률. 서버가 관리자에게만 준다
  const all = o => o.atk + o.def, pct = o => all(o) ? Math.round(o.atk / all(o) * 100) + '%' : '-';
  const list = rows.map(o => ({ ...o, n: MAPS[o.map]?.name || o.map })).sort((a, b) => all(b) - all(a)); list.push({ n: '모든 맵', atk: rows.reduce((s, o) => s + o.atk, 0), def: rows.reduce((s, o) => s + o.def, 0), me: true });
  const word = o => all(o) < 100 ? '더 모아야 함' : o.atk / all(o) >= .6 ? '공격 유리' : o.atk / all(o) <= .4 ? '수비 유리' : '비슷함';
  $('rankP').textContent = '관리자에게만 보입니다. 사람끼리 한 라운드만 세고, AI가 섞인 라운드는 뺍니다. 100라운드가 넘은 맵부터 판단이 나옵니다.';
  $('rankT').replaceChildren(board([['맵', o => o.n, 'l'], ['라운드', all], ['공격 승', o => o.atk], ['수비 승', o => o.def], ['공격 승률', pct, 's'], ['판단', word]], list));
}
async function rankUI() {
  const n = ++rankN; for (const b of $('rankS').children) { b.classList.toggle('on', b.dataset.by === rankBy); b.setAttribute('aria-pressed', String(b.dataset.by === rankBy)); }
  const say = t => { $('rankT').textContent = ''; $('rankP').textContent = t; }; if (!acct) return say('들어가기를 누르고 아이디로 들어오면 순위를 볼 수 있습니다.');
  $('rankP').textContent = '불러오는 중…'; $('rankC').hidden = rankBy === 'rr' || rankBy === 'map'; $('rankD').hidden = rankBy !== 'map';
  try {
    if (rankBy === 'map') { const { rows } = await api('sides', { tok: acct.tok, from: $('rankD').lastElementChild.value }); if (n === rankN) mapBoard(rows); return; }
    if (rankBy === 'rr') { const { rows } = await api('rank', { tok: acct.tok, by: 'rr' }); if (n !== rankN) return; const my = rows.find(o => o.me); if (!rows.length) return say('아직 랭크가 있는 사람이 없습니다. 빠른 매칭으로 첫 경기를 해 보세요.');
      $('rankP').textContent = (my ? `내 순위 ${my.n}등. ` : '빠른 매칭을 한 판 하면 순위에 나옵니다. ') + '빠른 매칭에서 이기면 오르고 지면 내려갑니다. 점수가 높은 상대를 이기면 더 많이 오릅니다.';
      const t = board([['순위', o => o.n], ['이름', o => o.nm + (o.me ? ' (나)' : ''), 'l'], ['랭크', () => '', 'l'], ['점수', o => o.rt, 's'], ['승 / 경기', o => o.w + ' / ' + o.g], ['승률', o => Math.round(o.w / Math.max(1, o.g) * 100) + '%']], rows); rows.forEach((o, i) => t.rows[i + 1].cells[2].append(rankTag(o.rt))); return $('rankT').replaceChildren(t); }
    const { rows } = await api('rank', { tok: acct.tok, ch: $('rankC').value, by: rankBy }); if (n !== rankN) return;
    if (!rows.length) return say(rankBy === 'kd' || rankBy === 'acc' ? '3경기 이상 한 사람이 아직 없습니다.' : '아직 기록이 없습니다. 첫 경기를 이겨 보세요.');
    const my = rows.find(o => o.me); $('rankP').textContent = (my ? `내 순위 ${my.n}등. ` : '') + '이기면 그 캐릭터의 숙련도가 100 오릅니다(AI 상대는 30). 전적은 두 팀 모두 사람이 있는 경기만 세고, AI를 잡거나 AI에게 쓰러진 것은 뺍니다.' + (rankBy === 'kd' || rankBy === 'acc' ? ' 이 순위는 3경기부터 나옵니다.' : '');
    $('rankT').replaceChildren(board([['순위', o => o.n], ['이름', o => o.nm + (o.me ? ' (나)' : ''), 'l'], ...COLS], rows));
  } catch (e) { if (n === rankN) say(e.code ? e.message : '서버에 연결하지 못했습니다. 잠시 뒤 다시 해 주세요.'); }
}
function rankTab(by, t) { const b = document.createElement('button'); b.textContent = t; b.dataset.by = by; b.onclick = () => { rankBy = by; rankUI(); }; $('rankS').append(b); }
for (const [by, t] of [['rr', '랭크'], ['pt', '숙련도'], ['w', '승리'], ['kd', '킬뎃'], ['acc', '명중률']]) rankTab(by, t); $('rankD').lastElementChild.onchange = rankUI;
for (const id of rosterIds.filter(inSeason)) $('rankC').add(new Option(CHARS[id].name, id)); $('rankC').onchange = rankUI;
// 주간 신문: 싣는 것은 서버(weekly.js), 글과 지면은 paper.js
const paperWeek = (t = Date.now()) => Math.floor(((t + 324e5) / 864e5 + 3) / 7), paperTag = () => { $('paperBtn').lastChild.textContent = acct && (bag.n.pp || 0) < paperWeek() ? '새 호' : ''; }; // 월요일 0시(한국)마다 새 호. 본 주는 bag.n.pp (weekOf와 같은 셈)
let paperNo = 0, paperN = 0, paperOf = null;
async function paperUI(no) { // no: 몇 호. 없으면 가장 새것
  const n = ++paperN, say = t => { $('paperP').textContent = t; }; $('paperL').disabled = $('paperR').disabled = true;
  if (!acct) { $('paperS').hidden = true; return say('들어가기를 누르고 아이디로 들어오면 신문을 볼 수 있습니다.'); }
  say('불러오는 중…');
  try {
    const d = await api('weekly', { tok: acct.tok, no }); if (n !== paperN) return;
    paperOf ??= window.paperKit({ char: id => CHARS[id]?.name || id, map: id => MAPS[id]?.name || id, full: fullArt, view: mapArt });
    paperNo = d.no; $('paperL').disabled = d.no <= 1; $('paperR').disabled = d.no >= d.last; $('paperS').replaceChildren(...paperOf(d)); $('paperS').hidden = false; say(''); if (!no) { loadBag(); bag.n.pp = paperWeek(); saveBag(); paperTag(); }
  } catch (e) { if (n === paperN) { $('paperS').hidden = true; say(e.code ? e.message : '서버에 연결하지 못했습니다. 잠시 뒤 다시 해 주세요.'); } }
}
$('paperL').onclick = () => paperUI(paperNo - 1); $('paperR').onclick = () => paperUI(paperNo + 1);
function acctUI() { $('rankBtn').hidden = $('paperBtn').hidden = $('socialBtn').hidden = $('questBtn').hidden = $('questHome').hidden = $('passBtn').hidden = $('passHome').hidden = false; questUI(); $('rcall').hidden = !acct || !mineRoom(); socUI(); $('acct').hidden = false; $('acct').textContent = acct ? '내 페이지' : '들어가기'; if (acct) $('meBox').append($('acct')); else $('bar').querySelector('nav').after($('acct')); }
// 계정 전적과 분리된 기기 기록. 서버가 확정한 내 이벤트만 한 응답에 한 번 저장한다.
const profileKey = part => 'corelock:' + part + ':' + acct.id;
function recentMoments() {
  const rows = store(profileKey('moments'));
  return Array.isArray(rows) ? rows.filter(r => r && Number.isFinite(r.at) && typeof r.title === 'string').slice(0, 20) : [];
}
function saveMoments(events) {
  if (!acct || S.my?.t == null || tut || SAGA || LAB || ADMIN || TV) return;
  const titles = [];
  for (const e of events) {
    if (!Array.isArray(e.v) || e.v[0] !== myId) continue;
    const [, n, count, vs] = e.v;
    if (e.t === 'feat') titles.push(['', '에이스 · ' + count + '킬', '클러치 · 1 대 ' + vs, '에이스 클러치 · 1 대 ' + vs][n]);
    if (e.t === 'best') titles.push('라운드 MVP · ' + n + '킬 ' + count + ' 피해');
    if (e.t === 'last') titles.push('결승 처치');
    if (e.t === 'spree') {
      if (n) titles.push(n === 1 ? '첫 킬' : n + '연속 킬');
      if (count) titles.push('복수 성공');
    }
  }
  if (!titles.length) return;
  const row = { at: Date.now(), title: titles.join(' · '), ch: S.my.c, map: S.map, rd: S.rd };
  store(profileKey('moments'), [row, ...recentMoments().slice(0, 19)]);
}
function drawMoments() {
  const rows = recentMoments(), list = $('moments');
  $('clearMoments').hidden = !rows.length;
  list.replaceChildren();
  if (!rows.length) list.append(tag('li', '', '첫 킬, 연속 킬, MVP, 에이스와 클러치가 여기에 기록돼요.'));
  for (const r of rows) {
    const li = tag('li'), time = new Date(r.at).toLocaleString('ko-KR', { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });
    li.append(tag('b', '', r.title), tag('span', '', [CHARS[r.ch]?.name, MAPS[r.map]?.name, 'R' + r.rd].filter(Boolean).join(' · ')), tag('small', '', time));
    list.append(li);
  }
}
$('clearMoments').onclick = () => {
  if (!acct || !confirm('이 계정의 하이라이트를 이 브라우저에서 모두 지울까요?')) return;
  store(profileKey('moments'), []); drawMoments();
};
$('profileEdit').onsubmit = e => {
  e.preventDefault(); if (!acct) return;
  const value = $('myMotto').value.trim(), key = profileKey('motto');
  store(key, value); $('mottoResult').textContent = store(key) === value ? '저장했어요' : '브라우저 저장 공간을 확인해 주세요';
};
function profileSummary(all, sum) {
  if ($('myMotto').dataset.owner !== acct.id || document.activeElement !== $('myMotto')) {
    $('myMotto').dataset.owner = acct.id;
    $('myMotto').value = store(profileKey('motto')) || ''; $('mottoResult').textContent = '';
  }
  const top = all.filter(o => o.g > 0).sort((a,b) => b.g - a.g).slice(0,3);
  const tile = (title, info) => { const el = tag('div'); el.append(tag('b','',title),tag('small','',info)); return el; };
  $('profileTop').replaceChildren(tile(sum.g ? Math.round(sum.w * 100 / sum.g) + '% 승률' : '첫 경기 대기 중', sum.g + '경기 · ' + sum.w + '승'),
    ...top.map((o,i) => tile((i ? '#' + (i+1) : '주력') + ' · ' + (CHARS[o.ch]?.name || o.ch), o.g + '경기 · ' + o.w + '승 · ' + o.k + '킬')));
  drawMoments();
}
function mineUI() { // 개인 페이지: 내 코어, 등급별로 모은 스킨, 끼운 스킨
  if (!acct) return openView('home');
  const cell = (k, v, c) => { const d = document.createElement('div'), t = document.createElement('dt'), n = document.createElement('dd'); t.textContent = k; n.textContent = v; if (c) d.style.borderColor = c; d.append(t, n); return d; };
  const own = ownList(), worn = Object.entries(bag.eq);
  $('mineT').textContent = acct.id; $('mineCard').replaceChildren(cardEl(bag.cd, bag.tt, $('name').value, true));
  $('mineN').replaceChildren(cell('코어', bag.c), cell('캐릭터', rosterIds.filter(owned).length + ' / ' + rosterIds.filter(inSeason).length), cell('모은 스킨', own.length + ' / ' + skinTotal(bag.own)), ...TIERS.map((T, t) => cell(T.n, own.filter(k => SKINS[parseInt(k) - 1] && SKINS[parseInt(k) - 1].t === t && !SKINS[parseInt(k) - 1].grade).length, T.c)).reverse(), ...[...new Set(SKINS.map(s => s.grade))].flatMap(g => { const mine = g ? own.filter(k => SKINS[parseInt(k) - 1]?.grade === g) : []; return mine.length ? [cell(g, mine.length, TIERS[SKINS[parseInt(mine[0]) - 1].t].c)] : []; }));
  const all = Object.entries(rec || {}).map(([ch, o]) => ({ ch, ...o })).sort((a, b) => b.pt - a.pt || b.g - a.g), sum = all.reduce((s, o) => { for (const k in NOREC) s[k] += o[k]; return s; }, { ...NOREC });
  profileSummary(all, sum);
  $('mineR').replaceChildren(cell('랭크', rk ? `${tierOf(rk.rt).n} (${rk.rt}점)` : '아직 없음', rk && tierOf(rk.rt).c), ...COLS.map(([t, f]) => cell(t, f(sum)))); $('mineC').replaceChildren(...all.length ? [board([['캐릭터', o => CHARS[o.ch]?.name || o.ch, 'l'], ...COLS], all)] : []);
  $('mineW').replaceChildren(...worn.map(([w, k]) => cell(wname(w), SKINS[k - 1].n, TIERS[SKINS[k - 1].t].c))); if (!worn.length) $('mineW').textContent = '아직 없습니다. 무기고에서 뽑아 끼워 보세요.';
}
