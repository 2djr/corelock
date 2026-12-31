function signIn(r) { if (!r.fresh) gaveBack = 0; acct = { id: r.id, tok: r.tok, up: 0 }; store('acct', acct); setBag(r.bag); $('name').value = r.id; sendName(); acctUI(); const say = $('mineP').textContent = r.kept ? '새 아이디를 만들었습니다. 로그인 없이 모은 코어와 스킨은 너무 많아 옮기지 못했고, 이 브라우저에 그대로 있습니다. 선생님이나 관리자에게 알려 주세요.' : r.fresh ? '처음 쓰는 아이디라 새로 만들었습니다. 원래 쓰던 아이디가 있다면 로그아웃하고 아이디를 다시 확인하세요.' : '다시 오셨네요.'; openView(lobbyPanel.dataset.view === 'flag' ? 'flag' : 'home');
  if (r.fresh) { call1(say, socBtn('닫기', () => { callEnd = 0; callUI(); })); callEnd = Infinity; } // 아이디를 잘못 적어 새로 생긴 것일 수 있으니 닫을 때까지 첫 화면 위에 둔다
  flagNew(); social('', { name: '' }).then(r => { if (r && r.named) { $('name').value = r.nm; sendName(); } }); } // 전에 정한 이름을 다시 쓴다
function signOut(msg) { gaveBack = 0; store(bagKey(), null); acct = soc = socN = found = null; callEnd = 0; callUI(); store('acct', null); setBag(); acctUI(); $('lid').value = ''; $('name').value = '플레이어' + Math.floor(Math.random() * 900 + 100); sendName(); flagNew(); // 같이 쓰는 기기에 앞사람 이름을 남기지 않는다
  if (lobbyPanel.dataset.view === 'mine') openView('home'); if (lobbyOpen) openLogin(msg); else note(msg); }
function openLogin(msg = '') { $('lpw').value = ''; $('lerr').textContent = msg; if (!$('login').open) $('login').showModal(); $('lid').focus(); }
$('lguest').onclick = () => $('login').close();
$('login').firstChild.onsubmit = async e => {
  e.preventDefault(); if ($('lgo').disabled) return;
  $('lgo').disabled = true; $('lerr').textContent = '';
  try {
    loadBag(); const r = await api('enter', { id: $('lid').value, pw: $('lpw').value, bag });
    if (r.fresh && !r.kept) store('bag', {}); // 들어오기 전에 모은 것은 새로 만든 계정으로 옮겨 간다 (여러 계정에 복사되지 않게 비운다)
    signIn(r); $('login').close(); $('lpw').value = '';
  } catch (e) { $('lerr').textContent = e.code ? e.message : '서버에 연결하지 못했습니다. 잠시 뒤 다시 해 주세요.'; }
  $('lgo').disabled = false;
};
$('acct').onclick = () => acct ? openView('mine') : openLogin();
$('mineOut').onclick = async () => {
  $('mineOut').disabled = true;
  try { await api('save', { tok: acct.tok, bag }); await api('logout', { tok: acct.tok }); signOut('로그아웃했습니다.'); }
  catch (e) { if (e.code === 401) signOut(e.message); else $('mineP').textContent = '저장하지 못해 로그아웃하지 않았습니다. 잠시 뒤 다시 눌러 주세요.'; } // 저장 못 한 채로 지우지 않는다
  $('mineOut').disabled = false;
};
let meDone; if (!gs && !new URLSearchParams(location.search).get('admin')) meDone = api('me', { tok: acct && acct.tok, bag: acct?.up ? bag : undefined }).then(r => {
  if (!r.on) return; acctUI(); if (local) social();
  if (!acct) { if (!seeking && !room.startsWith('p-m')) openLogin(); } else if (acct.up) { const { c, own, ch, cs, fu, tk, dr, tg, pk, ds, nw = [], wn = [] } = r.bag, [d = ''] = nw, [e = ''] = bag.nw; gotBag({ c, own, ch, cs, fu, tk, dr, tg, pk, ds, nw: d > e || d === e && nw.length > bag.nw.length ? nw : bag.nw, wn: [...new Set([...bag.wn, ...wn])] }); pushBag(); loadRec(); loadQuest(); loadPass(); tutClaim(); } else setBag(r.bag);
}).catch(e => { if (e.code === 401) signOut(e.message); else if (e.code === 503) { acctUI(); if (acct && acct.up) pushBag(); } }).finally(() => { newsOk = true; });
// 업데이트 내역(글은 news.js): 들어와서 로그인까지 마치면 아직 안 본 소식만 뜬다. 소식 하나는 한 사람에게 한 번만 저절로 뜬다. 본 것은 계정(bag.nw)에 적어 다른 기기에서도 다시 안 뜨고, 로그인하지 않은 사람은 브라우저에 적는다
let newsOk = gs, newsFor = null; // 로그인 확인이 끝났나, 이미 살펴본 아이디
const newsTop = NEWS[0].d, PIN = window.newsPin, pinDay = () => PIN && until(PIN.until) && new Date(Date.now() + 324e5).toISOString().slice(0, 10), newsBig = n => Object.values(n.in).flat().map(r => r[0]);
// 본 기록 [날짜, 그날 본 굵은 글...]을 뺀 나머지 소식. 그날보다 앞의 소식은 모두 본 것으로 친다
const newsLeft = (news, [day = '', ...saw]) => news.filter(n => n.d >= day).map(({ d, in: g }) => ({ d, in: d > day ? g : Object.fromEntries(Object.entries(g).map(([k, rows]) => [k, rows.filter(r => !saw.includes(r[0]))]).filter(([, rows]) => rows.length)) })).filter(n => Object.keys(n.in).length);
function openNews(news) {
  if (pinDay()) news = [PIN, ...news.map(n => ({ d: n.d, in: Object.fromEntries(Object.entries(n.in).map(([k, rows]) => [k, rows.filter(r => r[0] !== PIN.row)]).filter(([, rows]) => rows.length)) })).filter(n => Object.keys(n.in).length)]; // 고정 소식이 떠 있는 동안 같은 소식의 짧은 줄은 숨긴다
  $('newsL').replaceChildren(...news.flatMap(({ d, t, in: groups }) => { const [, m, day] = (d || '').split('-'); return [tag('h3', '', t || `${+m}월 ${+day}일`), ...Object.entries(groups).map(([name, rows]) => {
    const box = document.createElement('section'), ul = document.createElement('ul'); ul.append(...rows.map(([big, small]) => { const li = document.createElement('li'); li.append(tag('b', '', big), small); return li; })); box.append(tag('h4', '', name), ul); return box; })]; }));
  $('news').showModal(); $('newsL').scrollTop = 0; $('newsOk').focus();
}
function newsUI() { // 대기 화면에 있는 동안 계속 불린다. 방에 초대받아 온 사람, 대회 방, 튜토리얼은 가리지 않는다
  const key = 'news:' + (acct?.id || ''); if (!newsOk || newsFor === key || room !== 'main' && !local || seeking || tut || pull || !['home', 'mine'].includes(lobbyPanel.dataset.view) || document.querySelector('dialog[open]') || $('reveal').classList.contains('open')) return;
  newsFor = key; loadBag(); const old = r => typeof r === 'string' ? [r.split('/')[0], ...NEWS.flatMap(newsBig)] : r || [], was = acct ? bag.nw : old(store(key)); // 글자로 된 기록('날짜/줄 수')은 2026-12-25까지 쓰던 것
  const left = [was, ...acct ? [old(store(key)), old(store('news:'))] : []].reduce(newsLeft, NEWS), saw = [...new Set([newsTop, ...was[0] === newsTop ? was : [], ...newsBig(NEWS[0])])];
  if (acct) { store(key, null); store('news:', null); } // 로그인하기 전에 본 것은 이 사람이 본 것으로 치고, 다음 사람에게는 남기지 않는다
  if (!(was[0] > newsTop)) if (!acct) store(key, saw); else if (was[0] !== newsTop || saw.length > was.length) { bag.nw = saw; saveBag(); }
  const day = pinDay(), pin = day && store('pin:' + key) !== day; if (pin) store('pin:' + key, day); // 고정 소식은 그날까지 하루에 한 번 뜬다
  if (left.length || pin) openNews(left);
}
$('newsBtn').onclick = () => openNews(NEWS); $('newsOk').onclick = () => $('news').close();
// 내 방 (public/den.js)
const DEN = window.den(THREE, { $, pm, bake: bakeParts, sky: skyMat, glow: gmat, SKINS, TIERS, CARDS, TITLES, pic: a => BOOK.pic(a), name: sname, rank: rt => tierOf(rt).n, char: id => CHARS[id].name,
  tag: (n, cls, txt) => { const e = document.createElement(n); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; },
  guns: () => Object.keys(bag.own).filter(k => SKINS[parseInt(k) - 1]).sort((a, b) => SKINS[parseInt(b) - 1].t - SKINS[parseInt(a) - 1].t || parseInt(b) - parseInt(a) || (a < b ? -1 : 1)), chars: () => rosterIds.filter(id => inSeason(id) && owned(id)),
  gun: caseGun,
  body: (c, w, sk) => { const g = makeModel({ n: '', t: S?.my?.t ?? 1, c, w, sk }); g.userData.tag.visible = false; return g; }, pose: (g, now, dt) => animModel(g, { spd: 0 }, now, dt), drop: dropModel, time: t => { skinTime.value = t; }, render: (s, c) => renderer.render(s, c), calm: () => calmEye,
  api: o => acct ? api('den', { tok: acct.tok, ...o }) : Promise.reject(Object.assign(new Error('내 방은 아이디로 들어온 사람만 쓸 수 있습니다.'), { code: 403 })), me: () => acct?.id, out: msg => signOut(msg), pals: () => openView('social') });
const openDen = code => { openView('den'); DEN.open(code); };
$('socDen').onclick = $('mineDen').onclick = () => openDen(); new ResizeObserver(() => { if (renderer.domElement.parentNode.id === 'denView') fitView(); }).observe($('denView')); new ResizeObserver(() => { if (renderer.domElement.parentNode.id === 'martView') fitView(); }).observe($('martView'));
