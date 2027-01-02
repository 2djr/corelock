// ---- 프로필 카드와 칭호: 목록은 cards.js. 기록으로 얻는 것은 저장하지 않고 볼 때마다 전적에서 센다 ----
const BOOK = window.cardBook(rosterIds, id => CHARS[id].name, ['pistol', 'burst', 'magnum', 'smg', 'shotgun', 'carbine', 'rifle', 'dmr', 'lmg', 'sniper', 'smgb', 'shotgunb', 'rifleb', 'lmgb', 'sniperb'].map(w => [w, WEAPONS[w].name]), ['depot', 'cross', 'garden', 'harbor', 'summit', 'mill', 'park', 'tower', 'market', 'isle', 'well', 'yard'].map(m => [m, MAPS[m].name, MAPS[m].from])), { CARDS, TITLES } = BOOK, prof = { tab: 'c', c: 1, t: 1, gr: 'near' };
const cardSum = () => { const st = { ...NOREC, n: bag.n }; for (const o of Object.values(rec || {})) for (const k in NOREC) st[k] += o[k]; return st; };
const cardStat = () => {
  const own = ownList(), rows = Object.values(rec || {}), st = cardSum();
  Object.assign(st, { pt: id => rec?.[id]?.pt || 0, wins: rows.filter(o => o.w).length, chars: rosterIds.filter(owned).length, skins: own.length, apex: own.filter(k => SKINS[parseInt(k) - 1].t > 4).length, xmas: own.some(k => SKINS[parseInt(k) - 1].deco === 'xmas') ? 1 : 0 });
  st.won = bag.own; st.clan = soc?.clan?.lv || 0; st.cw = soc?.clan?.w || 0; st.cards = Object.keys(CARDS).filter(k => BOOK.has(CARDS[k], 'c' + k, st, bag.cs)).length; return st;
};
const badge = T => { if (!(T?.bd >= 0)) return ''; const e = document.createElement('span'); e.className = 'bd'; e.style.backgroundPosition = T.bd % 8 / 7 * 100 + '% ' + Math.floor(T.bd / 8) / 5 * 100 + '%'; return e; }; // 칭호의 배지. 없으면 빈 글
function cardEl(cd, tt, name, live, tag) { // 이름은 다른 사람이 적은 글이라 textContent로만 넣는다
  const C = CARDS[cd] || CARDS[1], T = TITLES[tt], el = document.createElement('div'), add = (t, cls, src) => { const e = document.createElement(t); if (cls) e.className = cls; if (src) { e.decoding = 'async'; e.alt = ''; e.draggable = false; if (!live) e.loading = 'lazy'; e.src = src; } el.append(e); return e; };
  el.className = 'pc t' + C.t + (live ? ' live' : ''); el.style.setProperty('--c', TIERS[C.t].c); add('img', 'a', BOOK.pic(C.a));
  if (live) { if (C.b) add('img', 'b ' + C.b, BOOK.pic(C.a + '-b')); if (C.p) add('i', C.p === 'spark' || C.p === 'bubble' ? 'up' : C.p).style.setProperty('--p', `url(${BOOK.pic('p-' + C.p)})`); if (C.t) add('u'); }
  if (name != null) { const p = add('p'), s = document.createElement('span'), b = document.createElement('b'); s.append(badge(T), T ? T.n : 'AI 봇'); name.n ? nameIn(b, name) : b.textContent = name; el.style.setProperty('--tc', T ? TIERS[T.t].c : '#a9bcc6'); p.append(s, b); }
  if (tag) add('em').textContent = tag; return el;
}
const cardOf = (o, live, tag) => cardEl(o.cd < 0 ? 101 + rosterIds.indexOf(o.c) : o.cd, o.cd < 0 ? 0 : TITLES[o.tt] ? o.tt : 1, o, live, tag);
const cardLeft = st => Object.keys(CARDS).filter(k => CARDS[k].cost && !BOOK.has(CARDS[k], 'c' + k, st, bag.cs)).length; // 뽑기에서 아직 나올 배너의 수
const cardGot = (tab, k, st) => BOOK.has((tab === 'c' ? CARDS : TITLES)[k], tab + k, st, bag.cs), cardWorn = tab => tab === 'c' ? bag.cd : bag.tt;
const GROUPS = [['near', '곧 달성'], ['got', '받은 칭호'], ['fight', '전투'], ['win', '승리'], ['team', '팀플레이'], ['play', '스킬과 맵'], ['gun', '무기'], ['map', '맵'], ['char', '캐릭터'], ['have', '모으기'], ['clan', '클랜'], ['pass', '시즌'], ['cup', '대회'], ['shop', '상점']];
const cardKeys = L => Object.keys(L).map(Number).filter(k => !(Date.parse(L[k].from) > Date.now())); // 다음 시즌의 것은 그때까지 안 보인다
function profUI(open) {
  $('profileGo').hidden = !acct;
  if (open) { prof.c = CARDS[bag.cd] ? bag.cd : 1; prof.t = TITLES[bag.tt] ? bag.tt : 1; }
  const st = cardStat(), tab = prof.tab, list = tab === 'c' ? CARDS : TITLES, keys = cardKeys(list), k = prof[tab], o = list[k], got = cardGot(tab, k, st), worn = cardWorn(tab) === k;
  for (const b of $('prof').querySelectorAll('[data-tab]')) { b.classList.toggle('on', b.dataset.tab === tab); b.setAttribute('aria-pressed', String(b.dataset.tab === tab)); }
  $('coreC').textContent = '코어 ' + bag.c; $('cardN').textContent = `배너 ${st.cards} / ${cardKeys(CARDS).length} · 칭호 ${cardKeys(TITLES).filter(t => cardGot('t', t, st)).length} / ${cardKeys(TITLES).length}`;
  const left = cardLeft(st); $('drawC1').textContent = `배너 1번 뽑기 · ${DRAW_COST}`; $('drawC10').textContent = `10번 뽑기 · ${DRAW10_COST}`; $('drawC1').disabled = bag.c < DRAW_COST || left < 1; $('drawC10').disabled = bag.c < DRAW10_COST || left < 10;
  $('bigCard').replaceChildren(cardEl(prof.c, prof.t, $('name').value, true));
  $('pickN').replaceChildren(tab === 't' ? badge(o) : '', o.n); $('pickN').style.color = TIERS[o.t].c;
  const goal = o.goal ? o.how + (o.prize ? '' : ` (지금 ${Math.floor(o.now(st) * 10) / 10})`) : o.how || '';
  $('pickD').textContent = TIERS[o.t].n + (tab === 'c' ? ' 배너' : ' 칭호') + (got ? '' : (goal && ' · ' + goal) + (o.goal && !o.prize && !acct && tab === 'c' && o.how.startsWith('숙련도') ? ', 숙련도는 로그인해야 쌓입니다' : ''));
  const b = $('pickB'); b.className = worn ? 'on' : ''; b.disabled = worn || !got && !(o.cost <= bag.c); b.textContent = worn ? '장착 중' : got ? '장착' : o.cost ? '코어 ' + o.cost + '로 받기' : '아직 잠김';
  const box = $('cardGrid'), at = box.scrollTop, focus = box.contains(document.activeElement) && document.activeElement.dataset.k; box.textContent = '';
  const chips = $('titleGr'); chips.hidden = tab === 'c';
  if (tab === 't') { chips.replaceChildren(...GROUPS.map(([g, n]) => { const b = document.createElement('button'), of = keys.filter(k => list[k].gr === g); b.textContent = of.length ? n + ' ' + of.filter(k => cardGot('t', k, st)).length + '/' + of.length : n; b.className = prof.gr === g ? 'on' : ''; b.setAttribute('aria-pressed', String(prof.gr === g)); b.onclick = () => { prof.gr = g; box.scrollTop = 0; profUI(); chips.children[GROUPS.findIndex(o => o[0] === g)].focus(); }; return b; })); }
  const add = (h, c, of) => {
    if (!of.length) return; const e = document.createElement('h3'); e.textContent = h; e.style.setProperty('--c', c); box.append(e);
    for (const k of of) {
      const o = list[k], got = cardGot(tab, k, st), worn = cardWorn(tab) === k, b = document.createElement('button'), s = document.createElement('small'); b.dataset.k = k; b.style.setProperty('--c', TIERS[o.t].c);
      b.className = (got ? '' : 'lock ') + (worn ? 'worn ' : '') + (prof[tab] === k ? 'on' : ''); s.textContent = worn ? '장착 중' : got ? tab === 't' && o.how || '보유' : o.cost ? '코어 ' + o.cost : o.how;
      if (tab === 'c') { const cap = document.createElement('div'); cap.className = 'cap'; cap.append(o.n, s); b.append(cardEl(k, 0, null, false), cap); }
      else { const w = document.createElement('div'); w.className = 'word'; w.append(badge(o), o.n, s); if (o.goal && !o.prize && !got) { const i = document.createElement('i'), v = Math.min(o.now(st), o.goal); i.style.setProperty('--v', v / o.goal); i.dataset.v = (Math.floor(v * 10) / 10).toLocaleString('en') + ' / ' + o.goal.toLocaleString('en'); w.append(i); } b.append(w); }
      b.onclick = () => { prof[tab] = k; profUI(); }; box.append(b); if (focus === String(k)) b.focus({ preventScroll: true });
    }
  };
  const far = k => list[k].goal ? list[k].now(st) / list[k].goal : 0; // 얼마나 왔나
  if (tab === 'c') for (let t = TIERS.length - 1; t >= 0; t--) add(TIERS[t].n, TIERS[t].c, keys.filter(k => list[k].t === t));
  else if (prof.gr === 'near') add('거의 다 온 도전 과제', '#fff', keys.filter(k => list[k].goal && !list[k].prize && !cardGot('t', k, st)).sort((a, b) => far(b) - far(a) || list[a].t - list[b].t || a - b).slice(0, 24));
  else if (prof.gr === 'got') add('받은 칭호', '#fff', keys.filter(k => cardGot('t', k, st)).sort((a, b) => list[b].t - list[a].t || a - b));
  else { const of = keys.filter(k => list[k].gr === prof.gr); add(GROUPS.find(g => g[0] === prof.gr)[1], '#fff', of.sort((a, b) => cardGot('t', b, st) - cardGot('t', a, st) || !cardGot('t', a, st) && far(b) - far(a) || list[a].t - list[b].t || a - b)); }
  box.scrollTop = at;
}
for (const b of $('prof').querySelectorAll('[data-tab]')) b.onclick = () => { prof.tab = b.dataset.tab; $('cardGrid').scrollTop = 0; profUI(); };
$('oddsC').textContent = '배너 뽑기 확률: ' + BOOK.ODDS.map((p, t) => p && `${TIERS[t].n} ${p}%`).filter(Boolean).join(', ') + '. 이미 가진 배너는 나오지 않고, 마음에 드는 것은 바로 살 수도 있습니다.';
async function drawCards(n) {
  const cost = n === 10 ? DRAW10_COST : DRAW_COST, got = await buy({ op: 'cards', n }); if (!got) return;
  startPull(got, () => showGot(got, n === 10 ? 4 : 1, `한 번 더 · ${cost}`, bag.c < cost || cardLeft(cardStat()) < n, () => drawCards(n)));
}
$('drawC1').onclick = () => drawCards(1); $('drawC10').onclick = () => drawCards(10);
$('pickB').onclick = async () => {
  loadBag(); const tab = prof.tab, k = prof[tab];
  if (!cardGot(tab, k, cardStat())) { if (!await buy({ op: 'card', tab, k })) return profUI(); play('coins'); }
  loadBag(); bag[tab === 'c' ? 'cd' : 'tt'] = k; saveBag(); sendSkins(); recUI();
};
// 경기 중의 카드: 1라운드 시작에 두 팀, 쓰러지면 나를 잡은 상대, 경기가 끝나면 최우수 선수
const LINE_MS = 5000, KILL_MS = 5200, BEST_MS = 3200, picSeen = new Set(); let bestQ = null, cardPh = '', lineEnd = 0, killBy = null, cardOff = 0;
const bestOf = () => S.roster.filter(o => o.t != null && !(inBs() && o.t)).sort((p, q) => (inBs() ? S.qk.dm[q.id] - S.qk.dm[p.id] : 0) || q.k - p.k || q.as - p.as || p.d - q.d)[0];
function showCards(mode, life, ...kids) { const el = $('pcards'); el.className = ''; el.replaceChildren(...kids); if (!mode) return; el.style.setProperty('--life', life + 'ms'); void el.offsetWidth; el.className = mode; cardOff = life ? performance.now() + life + 300 : Infinity; }
const labeled = (label, card) => { const d = document.createElement('div'), c = document.createElement('div'); c.className = 'cap'; c.textContent = label; d.append(c, card); return d; };
const teamName = t => S.war ? S.war.n[t] : TEAMN[t] + ' 팀';
function quickHud(my) { // 빠른 모드: 점수판 바로 아래 한 줄. 릴레이는 내가 몇 번째 총인지 칸으로, 적의 선두는 빨간 선으로 보여 준다
  const Q = S.qk, wait = Math.max(0, (Q.sf || 0) - performance.now() + leftAt), nm = w => w === 'knife' ? '칼' : WEAPONS[w].name; let y = 68;
  if (Q.k === 'gg') { const n = Q.st[myId] ?? 0, L = Q.g.length, foe = Math.max(0, ...S.roster.filter(o => my?.t != null && o.t != null && o.t !== my.t).map(o => Q.st[o.id] || 0)), w = 26;
    for (let i = 0; i < L; i++) { const x = (i - L / 2) * w + 2; ctx.fillStyle = i < n ? '#7af6e3' : i === n ? '#ffd166' : '#05172099'; ctx.fillRect(x, 54, w - 4, 7); if (i === Math.min(L - 1, foe)) { ctx.fillStyle = '#ff5a4c'; ctx.fillRect(x, 63, w - 4, 3); } }
    y = 85; if (my?.al && S.ph !== 'over' && !keys.has('Tab') && n < L) text(`${n + 1} / ${L}　${nm(Q.g[n])}${n + 1 < L ? '　다음 ' + nm(Q.g[n + 1]) : '　처치하면 승리'}`, 0, y, 15, '#fff9ed'); y += 22; }
  if (Q.ot && S.ph === 'live') { text('연장전: 다음 처치로 끝납니다', 0, y, 16, '#ffb3a1'); y += 22; }
  if (wait && my?.al && S.ph === 'live') text(`보호 ${(wait / 1000).toFixed(1)}초　쏘면 풀립니다`, 0, y, 15, '#9ad0ff');
}
function lineUp(now) {
  const side = (t, cls) => { const d = document.createElement('div'), cap = document.createElement('div'); d.className = 'side ' + cls; d.style.setProperty('--c', COL[hue(t)]); cap.className = 'cap'; cap.textContent = (S.war ? teamName(t) : sideName(t)) + ' · ' + (S.qk ? modeOf()[0] : S.atk === t ? '공격' : '수비'); d.append(cap);
    S.roster.filter(o => o.t === t).slice(0, 5).forEach((o, i) => { const C = CARDS[o.cd], e = cardOf(o, o.id === myId || C?.t > 3, CHARS[o.c].name); e.style.setProperty('--i', i); if (o.id === myId) e.classList.add('me'); e.dataset.id = o.id; d.append(e); }); return d; };
  const vs = document.createElement('div'), b = document.createElement('b'), m = document.createElement('span'); vs.className = 'vs'; b.textContent = 'VS'; m.textContent = MAPS[S.map]?.name || ''; vs.append(b, m); if (SEASON.map[S.map]) { const e = document.createElement('em'); e.textContent = SEASON.map[S.map]; vs.append(e); }
  $('pcards').style.setProperty('--map', `url(${mapArt(S.map)})`); lineEnd = now + LINE_MS; showCards('line', LINE_MS, side(S.my?.t ?? 0, 'l'), side(1 - (S.my?.t ?? 0), 'r'), vs);
}
// 도전 과제: 서버가 이번 경기에서 센 것이 늘어나면 계정의 bag.n에 더하고, 목표를 넘으면 알려 준다. 저장은 싸우지 않는 때에만 한다
const GOALS = {}; for (const o of Object.values(TITLES)) if (o.key) (GOALS[o.key] ||= []).push(o);
const MIXT = Object.values(TITLES).filter(t => t.mix); // 합체 도감의 칭호: 처음 성공한 합체의 가짓수로 얻는다
const mixGot = () => { const o = MIXT.at(-1); return o.now(bag) + '/' + o.goal; };
let seenCt = store('ct') || {}, wonOff = 0, rivWas = null; const wonQ = [];
const RIVC = '#ff9440', vsText = v => `${v[1]}승 ${v[2]}패`; // 라이벌: S.riv = [번호, 내가 쓰러뜨린 횟수, 쓰러진 횟수] (rules.js rivalOf)
function addCount(key, d) { // 늘어난 만큼 더하고, 이번에 목표를 넘은 칭호를 줄 세운다
  const st = cardSum(), mix = /^mx\d/.test(key) && !bag.n[key], L = mix ? MIXT : GOALS[key], was = L?.map(o => o.now(st) >= o.goal); bag.n[key] = (bag.n[key] || 0) + d; ctDirty = true;
  if (mix) wonQ.push({ n: MIX_N[+key.slice(2)], t: 2, sec: `합체 도감 ${mixGot()}` });
  L?.forEach((o, i) => { if (!was[i] && o.now(st) >= o.goal) wonQ.push(o); });
}
function takeSecret(o) { // 숨은 물건을 찾았다: 바로 이 브라우저에 적고, 계정에는 countTick이 싸우지 않는 때에 올린다
  loadBag(); const st = () => cardSum(), T = Object.values(TITLES).filter(t => t.sc), was = T.map(t => t.now(st()) >= t.goal), k = SECRETS.key(o.id); bag.n[k] = (bag.n[k] || 0) | 1 << o.i; ctDirty = true; store(bagKey(), bag); if (acct) { acct.up = 1; store('acct', acct); }
  wonQ.push(SECRETS.news(o), ...T.filter((t, i) => !was[i] && t.now(st()) >= t.goal)); emit('spark', 14, { x: o.x, y: o.y, h: 8, r: 6, v: 50, up: [30, 90], life: [.4, .8], s: [5, 0], c: ['#fff0b0', '#ffd166'], g: 120 });
}
function countTick(r, now) {
  if (r.ct && !tut && !LAB && !SAGA) { // 튜토리얼과 연습장, 스토리 모드에서 한 일은 세지 않는다
    const id = r.ct.id + myId; if (seenCt.id !== id) seenCt = { id, n: {} };
    for (const k in r.ct) { const d = r.ct[k] - (seenCt.n[k] || 0); if (k === 'id' || !(d > 0)) continue; seenCt.n[k] = r.ct[k]; addCount(k, d);
      if (k === 'g') { // 경기가 끝났다: 연승과 날짜는 화면이 센다. sw: 지금 연승, dd: 마지막으로 경기한 날
        const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5); if (bag.n.dd !== day) { bag.n.dd = day; addCount('dy', 1); }
        bag.n.sw = r.ct.w ? (bag.n.sw || 0) + 1 : 0; if (bag.n.sw > (bag.n.ws || 0)) addCount('ws', bag.n.sw - (bag.n.ws || 0)); } }
  }
  if (ctDirty && S.ph !== 'live' && S.ph !== 'planted') { 
    loadBag(); ctDirty = false; store('ct', seenCt);
    if (S.ph === 'over' || S.ph === 'lobby') saveBag(); else { store(bagKey(), bag); if (acct) { acct.up = 1; store('acct', acct); } } // 계정에는 경기가 끝날 때 올린다. 그 전에 나가면 다음에 들어올 때 올라간다
  }
  const rv = S.my && S.riv; // 라이벌을 쓰러뜨렸다: 다른 알림보다 먼저 뜬다
  if (rv && rivWas?.[0] === rv[0] && rivWas[3] === myId && rv[1] > rivWas[1]) { const o = S.roster.find(o => o.id === rv[0]); if (o) wonQ.unshift({ rv: rv[1] > rv[2] && rivWas[1] <= rivWas[2] ? '라이벌을 넘어섰습니다!' : '라이벌 격파!', sub: `${o.n} · 상대 전적 ${vsText(rv)}` }); }
  rivWas = rv ? [...rv, myId] : null;
  if (now > wonOff && !$('reveal').classList.contains('open') && !finNow && !bestOn() && !featQ && !featNow && !lastQ && (wonQ.length || wonOff)) { const o = wonQ.shift(), el = $('won'); wonOff = o ? now + 3400 : 0; el.className = o ? o.rv ? 'on rival' : 'on' : ''; if (!o) return; if (el.children.length > 2) el.firstChild.remove();
    if (o.rv) { el.style.setProperty('--c', RIVC); el.querySelector('small').textContent = o.sub; el.lastChild.textContent = o.rv; play('ready', .8); return; }
    el.style.setProperty('--c', TIERS[o.t].c); el.querySelector('small').textContent = (o.sec || (o.prize ? '대회 칭호 획득' : '도전 과제 달성')) + (wonQ.length ? ' · ' + wonQ.length + '개 더' : ''); el.lastChild.textContent = o.sec ? o.n : '칭호 “' + o.n + '”'; el.prepend(badge(o)); play('coins'); }
}
const bestOn = () => bestQ || $('pcards').className === 'best';
function bestShow(now) { // 스킨 마무리가 돌고 있으면 끝난 뒤에 나온다
  if (S.ph !== 'end') { bestQ = null; return; }
  if (!bestQ || finNow || now - bestQ.t < 350) return;
  const [id, k, dm, did] = bestQ.v, o = S.roster.find(o => o.id === id); bestQ = null; if (!o) return;
  const d = labeled('라운드 최고 선수', cardOf(o, true, CHARS[o.c].name)), p = document.createElement('p'); p.className = 'did';
  p.textContent = [sideName(o.t), k && `${k}명 처치`, dm && `피해 ${dm}`, ['', '장치 설치', '장치 해체'][did]].filter(Boolean).join(' · '); d.append(p);
  killBy = S.kb || null; showCards('best', BEST_MS, d); play('coins', .5); // 나를 쓰러뜨린 상대 카드는 비켜 준다
}
function cardTick(now) { // 서버 답이 올 때마다
  const ph = podiumNow(now) ? 'pose' : S.ph;
  if (ADMIN && !tvOn() || SAGA) return;
  for (const o of S.roster) { const C = o.cd < 0 ? CARDS[101 + rosterIds.indexOf(o.c)] : CARDS[o.cd]; if (C && !picSeen.has(C)) { picSeen.add(C); for (const n of C.b ? [C.a, C.a + '-b'] : [C.a]) new Image().src = BOOK.pic(n); } } // 뜰 때 비어 보이지 않게 미리 받는다
  const on = seeing() || S.my && S.my.t != null;
  if (ph !== cardPh) {
    cardPh = ph; if (ph === 'prep' || ph === 'lobby' || ph === 'pose') showCards();
    if (on && S.ph === 'prep' && S.rd === 1 && S.left > (S.qk ? 9000 : 13000) && !tut && !inGt() && !inBs()) lineUp(now);
    if (on && ph === 'over') { const o = bestOf(); showCards('mvp', 0, cardOf(o, true, '최우수 선수')); }
  }
  const by = S.my?.t != null && !S.my.al && S.ph !== 'over' && S.ph !== 'prep' && !inBs() && S.kb || null;
  bestShow(now);
  if (by !== killBy && !finNow && !bestOn() && !featQ && !featNow && !lastQ) { killBy = by; const o = S.roster.find(o => o.id === by); if (o) showCards('kill', KILL_MS, labeled(S.riv?.[0] === by ? '나를 쓰러뜨린 라이벌 · 상대 전적 ' + vsText(S.riv) : '나를 쓰러뜨린 상대', cardOf(o, true, CHARS[o.c].name))); else if ($('pcards').className === 'kill') showCards(); }
  if (S.riv && $('pcards').className === 'line') { const e = $('pcards').querySelector(`[data-id="${S.riv[0]}"]:not(.rival)`); if (e) { e.classList.add('rival'); e.querySelector('em').prepend('라이벌 · '); } } // 지난 전적은 경기가 시작된 뒤에 도착한다
  if ((finNow || lastNow) && $('pcards').className === 'kill') { showCards(); killBy = null; } // 마무리 장면을 가리지 않고, 끝난 뒤에 다시 보여 준다
  if (now > cardOff) { cardOff = Infinity; showCards(); }
}
