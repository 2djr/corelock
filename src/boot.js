// ---- 스토리 모드(?solo=1&story=1~12): 진행과 임무는 story.js, 여기서는 화면 쪽 도구만 넘겨 준다 ----
const SAGA3D = { // 바닥의 길, 갈 곳의 빛기둥, 지킬 범위
  dot: (x, y, k) => { const m = addM(flatGeo, glowTex, '#7df4e5', .35 + .45 * Math.abs(k)); m.scale.setScalar(9); m.position.set(x, M.floor(x, y, 0) + 1.5, y); dyn.add(m); },
  beam: (x, y, c) => { const m = addM(colGeo, scanTex, c, .4); m.material.map.offset.y = -performance.now() / 1500; m.scale.set(20, 150, 20); m.position.set(x, M.floor(x, y, 0), y); dyn.add(m); const r = addM(flatGeo, ringTex, c, .8); r.scale.setScalar(34); r.position.set(x, M.floor(x, y, 0) + 1.2, y); dyn.add(r); },
  ring: (x, y, r, c) => { const m = addM(flatGeo, ringTex, c, .45); m.scale.setScalar(r); m.position.set(x, M.floor(x, y, 0) + 1.4, y); dyn.add(m); },
};
if (SAGA) saga = window.saga.play(SAGA, { s: local.s, season: SEASON, $, me, keys, mouse, touch: TOUCH, S: () => S, id: () => myId, name: id => CHARS[id].name, face: artwork, sites: () => SITES, store, play, menu: () => $('menu').open, free: freeMouse, grab: () => { audio(); grab({ target: cv }); }, out: goOut, count: () => { loadBag(); return bag.n; }, save: (k, v) => { loadBag(); bag.n[k] = v; saveBag(); }, gift: s => storyDone(bag, s) && !storyGot(bag, s) && storyGift(s, bag).map(g => g[0]).join(', ') });

// 방 이름: 웹 앱 주소 뒤에 ?room=이름, 관리자 화면: ?admin=1
function boot(q) {
  room = (q.room || 'main').slice(0, 20); if (!gs && !local && !room.startsWith('p-')) room = 'main'; // main은 첫 화면이 접속해 두는 곳일 뿐이다
  ADMIN = !!(gs && q.admin); TV = room === CUP && q.tv === '1'; if (TV) { document.title = '코어록 중계'; const fit = () => { const k = Math.max(1, innerHeight / 760); hud.width = innerWidth / k; hud.height = innerHeight / k; }; addEventListener('resize', fit); fit(); } // 중계 창은 캔버스 글자도 크게 if (gs) $('toadmin').parentNode.hidden = false;
  $('toadmin').href = '?room=' + encodeURIComponent(room) + '&admin=1'; // 같은 방의 관리자 페이지로
  $('tosolo').href = '?room=' + encodeURIComponent(room) + '&solo=1';
  if (ADMIN) { $('lobby').style.display = 'none'; $('admin').style.display = 'block'; $('akey').hidden = false; } // 암호를 넣은 뒤에 접속 시작
  else loop();
}
if (local) {
  window.GEO = MAPS; // 규칙이 벽 모양을 알아야 봇이 길을 찾는다
  $('toadmin').parentNode.style.display = $('solohint').style.display = $('fastW').style.display = 'none'; $('solobox').style.display = '';
  if (/[?&]solo=1/.test(location.search)) { $('tomain').style.display = ''; $('tomain').href = '?room=' + encodeURIComponent(new URLSearchParams(location.search).get('room') || 'main'); }
  if (/[?&]tut=1/.test(location.search)) { tut = { i: -1 }; history.replaceState(null, '', location.search.replace('&tut=1', '')); } // 새로 고치면 연습 화면
  if (soloMode) openView('draft'); // 플레이 화면의 빠른 모드 단추로 왔으면 바로 고르는 화면
  $('solo').onclick = () => {
    local.s.calm = 0; // 튜토리얼에서 꺼 둔 살아 있는 맵을 켠다
    step(local.s, myId, {}, [{ t: 'pick', team: sel.team ?? S.my.t ?? 0, char:sel.char }], Date.now());
    const mine = local.s.pl[myId].t; // 우리 팀 봇 1명, 상대 봇 2명과 연습
    step(local.s, '', { key: ADMIN_KEY }, [{ t: 'nobot' }, { t: 'bot', team: mine }, { t: 'bot', team: 1 - mine }, { t: 'bot', team: 1 - mine }, ...soloMode ? [{ t: 'bot', team: mine }, { t: 'bot', team: 1 - mine }] : [], { t: 'mode', k: soloMode }, { t: 'start' }], Date.now());
  };
}
if (gs) { $('solohint').style.display = $('fastW').style.display = 'none'; google.script.url.getLocation(l => boot(l.parameter)); } // Apps Script: 주소의 ?값은 구글이 따로 알려 준다
else boot(Object.fromEntries(new URLSearchParams(location.search)));
// ---- 업데이트되면 저절로 새로고침: 대기 화면에서 손을 멈췄을 때만. 경기, 뽑기, 글자 입력 중에는 기다린다 ----
const busy = s => () => { restT = Math.max(restT, performance.now() + s * 1000); if (asleep) { asleep = false; loop(); } };
for (const t of ['pointerdown', 'keydown', 'wheel']) addEventListener(t, busy(3), true);
addEventListener('input', busy(30), true);
if (VER[0] !== '_' && !ADMIN) {
  if (cameBack) openView(cameBack.view);
  try { if (sessionStorage.getItem('upd')) { sessionStorage.removeItem('upd'); updDone(seatBack ? '화면을 누르면 이어서 할 수 있습니다.' : '새 버전으로 바뀌었습니다.'); } } catch {}
  if (local) setInterval(() => fetch('ver', { cache: 'no-store' }).then(r => r.text()).then(v => { if (/^[0-9a-f]{8}$/.test(v)) newVer = v; }).catch(() => {}), 60000); // AI 연습은 서버와 이어져 있지 않아 따로 묻는다
  setInterval(() => {
    const turn = seasonNow() > SN; // 켜 둔 화면도 시즌이 바뀌는 0시를 지나면, 업데이트 때처럼 로비에서 쉬는 사이에 바꾼다
    if (newVer === VER && !turn || !S || !lobbyOpen || seeking || tut || performance.now() < restT || $('pick').open || $('news').open || document.querySelector('.scene, .trailer') || $('reveal').classList.contains('open')) return;
    try {
      if (!turn && JSON.parse(sessionStorage.getItem('back'))?.v === newVer) return; // 이 버전으로는 이미 해 봤다: 되풀이하지 않는다
      sessionStorage.setItem('upd', '1'); sessionStorage.setItem('back', JSON.stringify({ v: newVer, at: Date.now(), id: myId, char: sel.char, view: lobbyPanel.dataset.view }));
      location.reload();
    } catch {} // 적어 둘 수 없으면 되풀이를 막을 수 없으니 하지 않는다
  }, 1000);
}
if (acct) premiere(Promise.race([meDone, new Promise(ok => setTimeout(ok, 4000))]).then(() => acct && !bag.n[PV])); // 다른 기기에서 이미 봤거나 로그인이 끝났으면 틀지 않는다
{ const q = new URLSearchParams(location.search).get('q'); if (q && !local) { history.replaceState(null, '', '?'); if (q === '1') seek(true); else call1('끝난 매칭입니다. 다시 찾아 주세요.'); } } // ?q=1: 들어오자마자 상대 찾기, ?q=0: 없어진 매칭 방에서 돌아옴
frame(); if (!debut) bootEnd();
