// ---- 오늘의 퀘스트: 서버의 daily.js와 짝. 서버가 센 것을 받아 보여 주고, 받기를 누르면 서버가 확인한 만큼 코어를 더한다 ----
let quest = null, questEnd = 0;
async function loadQuest(i) { // i: 보상을 받을 퀘스트. 없으면 조용히 새로 받기만 한다
  const a = acct; if (!a) return questUI();
  try { const r = await api('daily', { tok: a.tok, i }); if (acct !== a) return null; quest = r.goals; questEnd = Date.now() + r.left; questUI(r.core ? `코어 ${r.core}을 받았습니다.` : ''); return r; }
  catch (e) { if (acct !== a) return null; if (e.code === 401) signOut(e.message); else if (i != null) questUI(e.code ? e.message : '서버에 연결하지 못했습니다. 잠시 뒤 다시 해 주세요.'); return null; }
}
function questUI(msg) {
  const Q = acct && quest, n = Q ? Q.filter(g => g.at >= g.to && !g.got).length : 0, h = Math.max(0, questEnd - Date.now()) / 36e5, done = Q && Q.every(g => g.got);
  paperTag(); $('questBtn').lastChild.textContent = n || ''; $('questHome').classList.toggle('free', !!n);
  $('questHome').textContent = !Q ? '오늘의 퀘스트를 하고 코어 받기' : n ? `퀘스트 보상 ${n}개를 받을 수 있습니다` : done ? '오늘의 퀘스트를 모두 끝냈습니다' : `오늘의 퀘스트 ${Q[3].at} / 3 · 받을 수 있는 코어 ${Q.reduce((c, g) => c + (g.got ? 0 : g.core), 0)}`;
  $('questP').textContent = msg || (!acct ? '오늘의 퀘스트는 아이디로 들어온 사람만 할 수 있습니다.' : !Q ? '불러오는 중입니다…' : (done ? '모두 끝냈습니다. ' : '') + (h >= 1 ? Math.floor(h) + '시간' : Math.ceil(h * 60) + '분') + ' 뒤에 새 퀘스트가 나옵니다.');
  $('questL').replaceChildren(...Q ? Q.map((g, i) => goalRow(g, '', () => loadQuest(i))) : []); $('questGo').textContent = acct ? '플레이　→' : '들어가기';
}
// ---- 시즌 패스: 서버의 pass.js와 짝. 승리 수와 받은 칸은 서버가 알고, 여기서는 보여 주고 받기만 부탁한다 ----
let passV = null, passSn; // passSn: 1이면 끝난 시즌 1의 남은 보상을 보는 중
const PASS_NAME = { 1: '깨어난 코어', 2: '거꾸로 선 도시', 3: '끝나지 않는 저녁', 4: '가라앉은 하늘', 5: '땅에서 뜨는 별' }, PASS_ART = { simji: 'simji', '83sniper': 'zero', '84shotgun': 'inverse', '85lmg': 'hands', '86rifle': 'trident', '94dmr': 'ordohand', zero: 'nobody', haru: 'haru', sumbi: 'sumbi' };
const PASS_PIC = { core: '<path d="m24 3 13 17-13 25-13-25z" fill="#45c9ff"/><path d="m24 3 13 17H24z" fill="#b8efff"/><path d="M24 20h13L24 45z" fill="#1c86c9"/>', tick: '<path d="M4 13h40v7a4 4 0 0 0 0 8v7H4v-7a4 4 0 0 0 0-8z" fill="currentColor"/><path d="M33 15v18" stroke="#04101a" stroke-width="2" stroke-dasharray="3 3"/><path d="m19 17 6 7-6 7-6-7z" fill="#04101a"/>', pick: '<path d="M4 13h40v7a4 4 0 0 0 0 8v7H4v-7a4 4 0 0 0 0-8z" fill="#ffd48d"/><circle cx="24" cy="20.5" r="3.6" fill="#04101a"/><path d="M16.5 32c0-4.5 3.4-6.8 7.5-6.8s7.5 2.3 7.5 6.8z" fill="#04101a"/>', title: '<path d="M6 14h36l-5 10 5 10H6l5-10z" fill="#d9e7ec"/><path d="M16 21h16M16 27h16" stroke="#04101a" stroke-width="2.6"/>' };
const passName = r => r.and ? (([a, b]) => [a, `${b} + ${r.and.k === 'card' ? '배너' : r.and.k === 'gun' ? passName(r.and)[0] : '칭호'}`])(passName({ ...r, and: 0 })) : r.k === 'core' ? ['코어 ' + r.n, ''] : r.k === 'draw' ? ['스킨 뽑기', r.n + '번'] : r.k === 'tick' ? [TIERS[r.t].n + ' 뽑기권', '1장'] : r.k === 'title' ? ['칭호', TITLES[r.id].n] : r.k === 'card' ? ['배너', CARDS[r.id].n] : r.k === 'pick' ? ['캐릭터 선택권', '1장'] : r.k === 'char' ? ['캐릭터', CHARS[r.id].name] : (n => [n, (n.includes(' 시즌 ') ? '' : '시즌 ') + wname(r.id.replace(/^\d+/, ''))])(SKINS[parseInt(r.id) - 1].n);
async function loadPass(i) { // i: 받을 칸. 없으면 조용히 새로 받기만 한다
  const a = acct; if ($('passBtn').hidden) return;
  try { const v = await api('pass', { tok: a?.tok, i, sn: i == null ? passSn : passV.sn }); if (acct !== a) return; passV = v; if (v.bag) gotBag(v.bag); passUI(i == null ? '' : passSay(v.R[i])); if (i != null) passGot(v.R[i]); }
  catch (e) { if (acct !== a) return; if (e.code === 401) signOut(e.message); else if (i != null || !passV) passUI(e.code ? e.message : '서버에 연결하지 못했습니다. 잠시 뒤 다시 해 주세요.'); }
}
const passSay = r => { const [a, b] = passName(r); return `${a}${b ? ' ' + (r.k === 'title' || r.k === 'card' ? `「${b}」` : b) : ''} 받음. ` + (r.k === 'draw' || r.k === 'tick' ? '무기고에서 쓸 수 있습니다.' : r.k === 'title' || r.k === 'card' ? '프로필에서 끼울 수 있습니다.' : r.k === 'pick' ? '캐릭터 화면에서 원하는 캐릭터를 고르세요.' : r.k === 'char' ? '캐릭터 화면에서 고를 수 있습니다.' : ''); };
function passGot(r) { // 배너는 뽑기처럼 펼쳐 보이고, 나머지는 소리와 글로 알린다
  if (r.k === 'card') return startPull([{ cd: r.id }], () => showGot([{ cd: r.id }], 1, '장착', false, () => { loadBag(); bag.cd = r.id; saveBag(); sendSkins(); $('reveal').classList.remove('open'); profUI(); }));
  play('coins');
}
function passUI(msg) {
  const v = passV, N = v?.R.length || 14, isGun = r => r?.k === 'gun', gi = v ? v.R.findIndex(r => isGun(r) || isGun(r.and)) : 9, gun = v && (isGun(v.R[gi]) ? v.R[gi] : v.R[gi].and), can = v ? v.R.filter((r, i) => i < v.w && !r.got).length : 0; $('passBtn').lastChild.textContent = $('passHome').lastChild.textContent = can + (v?.sn === v?.now && v?.old || 0) || ''; $('passHome').querySelector('small').textContent = !v || !acct ? '1승마다 보상' : +$('passHome').lastChild.textContent ? '받을 보상이 있어요' : v.w >= N ? N + '승 달성' : v.over ? '시즌 끝' : `${v.w} / ${N}승`;
  $('passT').textContent = PASS_NAME[v?.sn || 1]; $('passBig').style.backgroundImage = `url(art/season-${PASS_ART[gun?.id] || 'zero'}.webp)`;
  $('passOld').hidden = !v || v.now === v.sn && !v.old; $('passOld').textContent = !v ? '' : v.now === v.sn ? `시즌 ${v.os} 보상 ${v.old}개 남음` : `시즌 ${v.now} 보기`; $('passOld').onclick = () => { passSn = v.now === v.sn ? v.os : undefined; loadPass(); }; $('passGo').textContent = acct ? '플레이　→' : '들어가기'; $('passN').textContent = v ? Math.min(v.w, N) : 0; $('passN').nextSibling.textContent = `/ ${N}승`; $('passBig').querySelector('small').textContent = gi + 1 + '승 보상'; const mid = v?.sn > 1 ? 2 : 4, hero = i => i === mid || i === gi; $('passL').style.setProperty('--c', Array.from({ length: N }, (_, i) => hero(i) ? '1.45fr' : '1fr').join(' ')); $('passL').style.setProperty('--k', mid + 1);
  $('passP').textContent = [!v || v.over ? '' : (v.sn === v.now ? until(SEASON.end) : '') + ' 이길 때마다 한 칸씩 열립니다. AI를 이긴 것은 하루 5승까지 셉니다.' + (v.sn > 1 ? ' 한 사람만 되풀이해 이긴 것은 하루 3승까지 셉니다.' : ''), '열린 칸을 눌러 보상을 받으세요.'].filter(Boolean).join(' ');
  $('passS').textContent = msg || (!acct ? '아이디로 들어온 사람만 받을 수 있습니다.' : !v ? '불러오는 중입니다…' : can ? `받을 수 있는 보상 ${can}개` : v.over ? '시즌이 끝났습니다.' : v.w >= N ? '모든 칸을 열었습니다.' : `다음 보상: 1승 더 하면 ${passName(v.R[v.w]).join(' ').trim()}`);
  if (!v) return; const box = $('passL'), at = box.contains(document.activeElement) ? [...box.children].findIndex(li => li.contains(document.activeElement)) : -1; $('passBig').querySelector('b').textContent = `시즌 ${passName(gun)[1].replace('시즌 ', '')} 「${passName(gun)[0]}」`;
  box.replaceChildren(...v.R.map((r, i) => {
    const li = document.createElement('li'), open = i < v.w, can = open && !r.got, b = document.createElement('button'), p = document.createElement('p'), n = document.createElement('div'), [a, c] = passName(r), card = [r, r.and].find(o => o?.k === 'card'); li.className = [hero(i) && 'hero', open && 'done', r.got && 'got', can && 'can'].filter(Boolean).join(' ');
    b.className = 't'; b.disabled = !can; b.setAttribute('aria-label', `${i + 1}승: ${a} ${c}, ${r.got ? '받음' : can ? '받기' : '잠김'}`); p.append(a); if (c) { const s = document.createElement('small'); s.textContent = c; p.append(s); }
    const art = PASS_ART[r.id] || PASS_ART[r.and?.id]; if (art) { b.style.backgroundImage = `url(art/season-${art}.webp)`; if (r.id === 'haru' || r.id === 'simji') b.style.backgroundPosition = r.id === 'haru' ? '50% 14px' : '50% -32px'; /* 세로로 긴 전신 그림이라 가운데에 맞추면 얼굴이 잘린다 */ } else if (card) { if (li.classList.contains('hero')) b.style.backgroundImage = `url(${BOOK.pic(CARDS[card.id].a)})`; else { const d = document.createElement('div'); d.className = 'pic'; d.style.backgroundImage = `url(${BOOK.pic(CARDS[card.id].a)})`; b.append(d); } }
    else { const s = document.createElement('i'); s.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true">${PASS_PIC[r.k === 'draw' ? 'tick' : r.k]}</svg>`; s.style.color = r.k === 'tick' ? TIERS[r.t].c : '#7debd2'; b.append(s); }
    b.append(p); n.className = 'n'; n.textContent = i + 1 + '승'; if (r.got || can) { const s = document.createElement('span'); s.className = 'tag'; s.textContent = r.got ? '받음' : '받기'; b.append(s); }
    b.onclick = async () => { b.disabled = true; await loadPass(i); }; li.append(b, n); return li; }));
  if (at >= 0) ([...box.children].slice(at).concat([...box.children]).map(li => li.firstChild).find(b => !b.disabled) || $('passGo')).focus();
}
$('passGo').onclick = () => acct ? $('enter').click() : openLogin(); $('passBig').onclick = () => { const id = passV?.R.flatMap(r => [r, r.and]).find(r => r?.k === 'gun').id; if (!id) return; look.k = parseInt(id); look.w = id.replace(/^\d+/, ''); openView('armory'); look.k = parseInt(id); armoryUI(); };
$('questGo').onclick = () => acct ? $('enter').click() : openLogin();
setInterval(() => { if (acct && lobbyOpen && socOpen() && !document.hidden) social(); }, 8000); // 누가 접속했는지는 이 화면을 보는 동안에만 새로 받는다
$('mineCard').onclick = () => openView('card'); $('minePlay').onclick = () => $('enter').click(); $('mineGuns').onclick = () => openView('armory');
