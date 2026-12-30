// ---- 친구와 클랜: 서버의 social.js와 짝. 할 일을 보내면 지금 상태 전체(soc)가 돌아와 다시 그린다. 이름은 다른 사람이 적은 글이라 textContent로만 넣는다 ----
let soc = null, socN = null, socKey = '', found = null, raids = null, hereKey = '', callEnd = 0;
const mineRoom = () => !local && /^p-\d{3,4}$/.test(room), socOpen = () => lobbyPanel.dataset.view === 'social';
async function social(act, d) { // act가 없으면 조용히 새로 받기만 한다
  const a = acct; if (!a) return null;
  try {
    const r = await api('social', { tok: a.tok, name: $('name').value, act, ...d }); if (acct !== a) return null; if (r.bag) { gotBag(r.bag); delete r.bag; }
    if (act === 'find' || act === 'raids') return r; const was = soc?.clan; soc = r; socUI(); if (was && r.clan?.no === was.no && r.clan.rt !== was.rt) call1(`${r.clan.rt > was.rt ? '클랜전 승리!' : '클랜전 패배.'} 클랜 점수 ${was.rt} → ${r.clan.rt}`); if (was && r.clan?.no === was.no && r.clan.lv > was.lv) socSay(`클랜 레벨이 ${r.clan.lv}(으)로 올랐습니다!`); if (r.msg) socSay(r.msg); return r;
  } catch (e) { if (act && acct === a) { if (e.code === 401) signOut(e.message); else socSay(e.code ? e.message : '서버에 연결하지 못했습니다. 잠시 뒤 다시 해 주세요.'); } return null; }
}
function socSay(t) { if (socOpen()) $('socP').textContent = t; else call1(t); }
function call1(t, ...kids) { $('call').replaceChildren(t, ...kids); $('call').hidden = false; callEnd = kids.length ? 0 : performance.now() + 3500; if (callEnd) setTimeout(() => { if (callEnd && performance.now() >= callEnd - 50) { $('call').hidden = true; callUI(); } }, 3500); }
const socBtn = (text, f, cls = '') => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + cls; b.textContent = text; b.onclick = () => f(b); return b; };
const doBtn = (text, act, d, cls) => socBtn(text, async b => { b.disabled = true; await social(act, d); b.disabled = false; }, cls);
const sureBtn = (text, act, d) => socBtn(text, b => { // 되돌리기 어려운 일은 두 번 눌러야 한다
  if (b.classList.contains('sure')) return social(act, d); b.classList.add('sure'); b.textContent = '정말요?'; setTimeout(() => { b.classList.remove('sure'); b.textContent = text; }, 3000); });
const palRow = (name, sub, on, ...btns) => { const d = document.createElement('div'), s = document.createElement('span'), n = document.createElement('b'), m = document.createElement('small'); d.className = 'palrow'; n.textContent = name; m.textContent = sub; if (on) m.className = 'on'; s.append(n, m); d.append(s, ...btns.filter(Boolean)); return d; };
const TAGC = ['', '#a9bcc6', '#a9bcc6', '#7df4a8', '#7df4a8', '#6fc3ff', '#6fc3ff', '#d49bff', '#d49bff', '#d49bff', '#ffd45e']; // 클랜 레벨 3, 5, 7, 10에서 표시 색이 바뀐다
const nameTag = (tag, lv) => { const e = document.createElement('span'); e.style.cssText = 'display:inline;font:inherit;color:' + (TAGC[lv] || TAGC[1]); e.textContent = `[${tag}] `; return e; };
const nameIn = (el, o) => el.replaceChildren(...o.tg ? [nameTag(o.tg, o.tl), o.n.slice(o.tg.length + 3)] : [o.n]); // 이름을 클랜 표시 색과 함께 적는다
const clanBar = v => { const e = document.createElement('div'), i = document.createElement('i'); e.className = 'clvl'; i.style.setProperty('--v', Math.max(0, Math.min(1, v))); e.append(i); return e; };
const goalRow = (g, wait, claim) => { // 과제 한 줄. wait: 다 채웠어도 아직 못 받는 까닭, claim: 서버에 보상을 달라고 하는 일
  const d = document.createElement('div'), n = document.createElement('span'), s = document.createElement('small'), b = socBtn(g.got ? '받음' : wait || `코어 ${g.core} 받기`, async b => { b.disabled = true; const r = await claim(); b.disabled = false; if (r?.core) { gotBag({ c: r.c }); play('coins'); } });
  d.className = 'goal'; s.textContent = `${g.at} / ${g.to}`; n.append(g.n, s); b.disabled = g.got || g.at < g.to || !!wait; d.append(n, b, clanBar(g.at / g.to)); return d; };
const headed = (t, rows, none) => { const h = document.createElement('h3'), p = document.createElement('p'); h.textContent = t; p.className = 'none'; p.textContent = none || ''; return rows.length ? [h, ...rows] : none ? [h, p] : []; };
const ONS = ['접속 안 함', '접속 중', '대기방에 있음', '경기 중'], byOn = (a, b) => !!b.on - !!a.on;
const newRoomNo = () => 'p-' + (1000 + Math.floor(Math.random() * 9000));
const inviteBtn = o => o.on && !o.pid && (mineRoom() ? doBtn('초대', 'invite', { code: o.code }, 'go') : (local || room === 'main') && socBtn('초대', () => callFrom(newRoomNo(), o.code), 'go'));
function callFrom(r, code) { try { sessionStorage.setItem('pal', JSON.stringify({ r, code, at: Date.now() })); } catch {} nav('?room=' + r); } // 방 밖에서 초대: 새 방을 열고 들어가서 부른다
async function callPal() { // 서버가 이 방에 있는 나를 알아본 뒤에 부른다
  let o; try { o = JSON.parse(sessionStorage.getItem('pal')); sessionStorage.removeItem('pal'); } catch {} if (o && o.r === room && Date.now() - o.at < 60000) await social('invite', { code: o.code }); }
function goRoom(r) { social('seen').then(() => nav('?room=' + r)); }
let giftLater = 0; // 나중에를 누른 선물까지는 알림을 띄우지 않는다. 친구 화면에는 남아 있다
async function openGift(no) { if (pull || $('reveal').classList.contains('open')) return; const r = await social('open', { no }); if (r?.got) showOne(r.got); }
function callUI() { // 초대 알림. 싸우는 중에는 대기실이 가려져 있어 보이지 않고, 끝나면 보인다
  if (callEnd && performance.now() < callEnd - 50) return; callEnd = 0;
  const v = soc?.inv.filter(v => v.room !== room && (!v.war || soc.clan?.room === v.room) && (!v.raid || soc.clan?.raid === v.room)).pop(), g = soc?.gifts.find(g => g.no > giftLater); if (!v && !g) { $('call').hidden = true; return; }
  if (!v) return call1(`${g.nm} 님이 스킨을 선물했습니다.`, socBtn('열어 보기', () => openGift(g.no), 'go'), socBtn('나중에', () => { giftLater = soc.gifts.at(-1).no; callUI(); }));
  const go = socBtn('들어가기', () => goRoom(v.room), 'go'), no = socBtn('닫기', () => social('seen')); call1(v.war ? `클랜전이 열렸습니다: ${v.nm}` : v.raid ? `${v.nm} 님이 클랜 보스전을 열었습니다.` : `${v.nm} 님이 대기방 ${v.room.slice(2)}(으)로 불렀습니다.`, go, no);
}
function socUI() {
  $('socOut').hidden = !!acct; $('pals').style.display = acct && soc ? '' : 'none';
  $('socialBtn').lastChild.textContent = soc ? (soc.asks.length + soc.gifts.length + (soc.clan ? soc.clan.asks.length + soc.clan.from.length + soc.clan.goals.filter(g => soc.clan.mine && g.at >= g.to && !g.got).length : 0)) || '' : '';
  const key = JSON.stringify([soc, found, raids, room]); if (key === socKey) return; socKey = key; lastSig = ''; callUI(); $('socP').textContent = ''; if (!soc) return;
  const c = soc.clan, known = new Set([...soc.friends, ...soc.sent, ...soc.asks].map(o => o.code));
  $('socCode').textContent = soc.code; $('socNm').textContent = soc.nm; $('nmForm').style.display = soc.named ? 'none' : '';
  $('palList').replaceChildren(
    ...headed('받은 선물', soc.gifts.map(g => palRow(g.nm, '총 스킨을 보냈습니다', 1, socBtn('열어 보기', () => openGift(g.no), 'go')))),
    ...headed('받은 친구 요청', soc.asks.map(o => palRow(o.nm, ONS[o.on], o.on, doBtn('받기', 'yes', { code: o.code }, 'go'), doBtn('거절', 'no', { code: o.code })))),
    ...headed('친구 ' + soc.friends.length + '명', soc.friends.sort(byOn).map(o => palRow(o.nm, o.pid ? '같은 방에 있음' : ONS[o.on], o.on, o.room && o.room !== room && socBtn('같이 하기', () => goRoom(o.room), 'go'), inviteBtn(o), socBtn('방 구경', () => openDen(o.code)), sureBtn('끊기', 'del', { code: o.code }))), '아직 친구가 없습니다. 내 코드를 알려 주거나 친구의 코드를 넣어 보세요. 대기방에서 이름 옆 단추로도 추가할 수 있습니다.'),
    ...headed('보낸 요청', soc.sent.map(o => palRow(o.nm, '답을 기다리는 중', 0, doBtn('거두기', 'del', { code: o.code })))));
  $('clanNone').style.display = c ? 'none' : '';
  if (BOOK.CARDS[bag.cd]?.how?.startsWith('클랜') && !cardGot('c', bag.cd, cardStat()) || TITLES[bag.tt]?.gr === 'clan' && !cardGot('t', bag.tt, cardStat())) { if (BOOK.CARDS[bag.cd]?.how?.startsWith('클랜')) bag.cd = 1; if (TITLES[bag.tt]?.gr === 'clan') bag.tt = 1; saveBag(); sendSkins(); } // 클랜을 나가면 클랜 전용 배너와 칭호를 벗는다
  const slab = document.createElement('div'), name = document.createElement('b'), sub = document.createElement('small'); slab.className = 'slab'; slab.append(name, sub);
  if (c) {
    name.append(nameTag(c.tag, c.lv), c.nm); sub.textContent = `레벨 ${c.lv} · ${c.members.length} / ${c.max}명`; slab.append(sureBtn('클랜 나가기', 'leave'));
    const say = (t, cls) => { const e = document.createElement('small'); e.textContent = t; e.className = cls; return e; }, war = document.createElement('div'), wb = document.createElement('b'), tip = document.createElement('p'); war.className = 'slab war'; tip.className = 'none';
    slab.append(clanBar((c.xp - c.base) / ((c.next || c.xp + 1) - c.base)), say((c.rank ? `클랜 순위 ${c.rank}등 · ` : '') + `${c.rt}점 · 클랜전 ${c.w}승 ${c.l}패 · ` + (c.next ? `다음 레벨까지 ${c.next - c.xp}` : '가장 높은 레벨'), 'wide'));
    if (c.room) { wb.textContent = '클랜전이 열렸습니다'; war.append(wb, c.room === room ? socBtn('대기방으로', () => openView('room'), 'go') : socBtn('들어가기', () => goRoom(c.room), 'go')); }
    const raid = document.createElement('div'), rb = document.createElement('b'); raid.className = 'slab war'; rb.style.flex = 1; rb.textContent = c.raid ? '클랜 보스전이 열려 있습니다' : '클랜 보스전 · ' + BSN; raid.append(rb, c.raid && c.raid === room ? socBtn('대기방으로', () => openView('room'), 'go') : socBtn(c.raid ? '들어가기' : '도전하기', async b => { b.disabled = true; const r = await social('raid'); b.disabled = false; if (r?.go) goRoom(r.go); }, 'go'), socBtn('순위 보기', () => $('raidList').scrollIntoView({ behavior: 'smooth' })), say('클랜 사람 두 명부터 다섯 명까지 함께 도전합니다. 혼자서는 깰 수 없습니다.', 'wide'));
    tip.textContent = '클랜장이 아래 순위에서 도전하고 상대 클랜장이 받으면 방이 열립니다. 인원이 모자란 쪽은 AI가 채우고, 양쪽 모두 2명 이상일 때 점수가 걸립니다. 같은 클랜과는 하루 두 번까지 점수가 오갑니다.';
    $('clanBox').replaceChildren(slab, raid, ...c.room ? [war] : [],
      ...headed('받은 도전', c.from.map(o => palRow(`[${o.tag}] ${o.nm}`, '클랜전을 하자고 합니다', 1, doBtn('받기', 'fight', { no: o.no }, 'go'), doBtn('거절', 'flee', { no: o.no })))),
      ...headed('보낸 도전', c.to.map(o => palRow(`[${o.tag}] ${o.nm}`, '답을 기다리는 중', 0, doBtn('거두기', 'flee', { no: o.no })))),
      ...headed('가입 신청', c.asks.map(o => palRow(o.nm, '들어오고 싶어 합니다', 0, doBtn('받기', 'take', { code: o.code }, 'go'), doBtn('거절', 'pass', { code: o.code })))),
      ...headed('이번 주 과제 (월요일마다 새로)', c.goals.map((g, i) => goalRow(g, g.at >= g.to && !g.got && !c.mine ? '이번 주에 한 판 하면 받기' : '', () => social('claim', { i })))),
      ...headed('최근 클랜전', c.log.map(o => { const d = palRow(o.nm, new Date(o.at).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }), 0), e = document.createElement('b'); e.className = o.win ? 'win' : 'lose'; e.textContent = (o.win ? '승리 ' : '패배 ') + (o.pts ? (o.win ? '+' : '-') + o.pts : '점수 없음'); d.append(e); return d; }), '아직 클랜전을 하지 않았습니다.'), tip,
      ...headed('클랜 사람', c.members.sort(byOn).map(o => palRow(o.nm + (o.me ? ' (나)' : ''), (o.lead ? '클랜장 · ' : '') + ONS[o.on], o.on, ...o.me ? [] : [inviteBtn(o), socBtn('방 구경', () => openDen(o.code)), !known.has(o.code) && doBtn('친구 추가', 'ask', { code: o.code }), c.lead && sureBtn('클랜장 넘기기', 'lead', { code: o.code }), c.lead && sureBtn('내보내기', 'kick', { code: o.code })]))));
  } else if (soc.ask) { name.textContent = `[${soc.ask.tag}] ${soc.ask.nm}`; sub.textContent = '가입 신청을 보냈습니다'; slab.append(doBtn('거두기', 'unjoin')); $('clanBox').replaceChildren(slab); }
  else $('clanBox').textContent = '';
  if (raids) $('raidList').replaceChildren(...headed('보스전 순위', raids.raids.map((o, i) => { const n = document.createElement('em'), d = palRow('', `${o.w}번 깸 · 가장 빠른 기록 ${clockOf(o.ms)}`, 0); d.querySelector('b').append(nameTag(o.tag, o.lv), o.nm); n.textContent = i + 1; d.prepend(n); if (c?.no === o.no) d.classList.add('we'); return d; }), '아직 보스를 깬 클랜이 없습니다. 첫 번째가 되어 보세요.'),
    ...headed('우리 클랜에서 많이 깬 사람', raids.men.map((o, i) => { const n = document.createElement('em'), d = palRow(o.nm, `${o.w}번 깸`, 0); n.textContent = i + 1; d.prepend(n); if (o.code === soc.code) d.classList.add('we'); return d; })));
  if (found) $('findList').replaceChildren(...found.length ? found.map((o, i) => { const own = c?.no === o.no, n = document.createElement('em'), d = palRow('', `레벨 ${o.lv} · ${o.n}명 · ` + (o.w + o.l ? `${o.rt}점 · ${o.w}승 ${o.l}패` : '클랜전 전'), 0, !c ? doBtn('가입 신청', 'join', { no: o.no }) : c.lead && !own && !c.room && ![...c.to, ...c.from].some(x => x.no === o.no) && doBtn('클랜전 도전', 'duel', { no: o.no }, 'go'));
    d.querySelector('b').append(nameTag(o.tag, o.lv), o.nm); n.textContent = o.w + o.l ? o.rank : '-'; d.prepend(n); if (own) d.classList.add('we'); return d; }) : headed('', [], '찾는 클랜이 없습니다.').slice(1));
}
async function findClan() { const r = await social('find', { q: $('findIn').value }); if (r) { found = r.clans; socUI(); } }
async function socShow() { $('socP').textContent = ''; socUI(); await social(); findClan(); const r = await social('raids'); if (r) { raids = r; socUI(); } }
const socForm = (id, f) => { $(id).onsubmit = async e => { e.preventDefault(); const b = $(id).querySelector('button'); if (b.disabled) return; b.disabled = true; await f(); b.disabled = false; }; };
socForm('palForm', async () => { const code = $('palIn').value.trim(); if (code && await social('ask', { code })) $('palIn').value = ''; });
socForm('mkForm', async () => { if (await social('make', { nm: $('mkNm').value, tag: $('mkTag').value })) $('mkNm').value = $('mkTag').value = ''; });
socForm('findForm', findClan);
socForm('nmForm', async () => {
  const v = $('nmIn').value.trim(); if (!v) return; if (v.toLowerCase() === acct.id) return socSay('로그인 아이디와 다른 이름으로 정해 주세요.');
  $('name').value = v; sendName(); const r = await social(); socSay(r?.named ? '이제 ' + r.nm + '(으)로 보입니다.' : r ? '다른 이름으로 정해 주세요.' : '저장하지 못했습니다. 잠시 뒤 다시 해 주세요.'); });
$('name').onchange = () => { sendName(); social(); };
$('socIn').onclick = () => openLogin(); $('rcall').onclick = () => openView('social');
$('socCopy').onclick = () => navigator.clipboard.writeText(soc.code).then(() => socSay('코드를 복사했습니다. 친구에게 보내 주세요.'), () => socSay('복사하지 못했습니다. 코드를 직접 알려 주세요.'));
