// ---- 대회 관전: 누구를 어떻게 비출지는 서버의 s.cup.cam이 정한다(자동 중계는 rules.js의 camSync). 조종 창에서 고르면 같은 컴퓨터의 중계 창에는 서버를 거치지 않고 바로 닿는다
const camLine = window.BroadcastChannel && new BroadcastChannel('corelock-cup'); let camMine = null, camAt = -1e9, camEye = { id: null, a: 0, d: 0 }, specView = 'back', tvNote = '', uiT = 0, boardSig = '';
const camOf = () => camMine && performance.now() - camMine.t < 1500 ? camMine : { id: S.cam?.[0], v: S.cam?.[1] || 'back', auto: S.cam?.[2] ?? 1 }; // 방금 고른 것은 서버의 답이 올 때까지 이 창의 것을 쓴다
if (camLine) camLine.onmessage = e => { const { f, ...c } = e.data; if (f) { freeT = f; freeAt = performance.now(); } if (c.v) camMine = { ...c, t: performance.now() }; };
// 자유 카메라 [x, y, 높이, 방향, 위아래]. 관리자 창 둘 중 어디서 움직여도 서로에게는 바로, 다른 컴퓨터와 학생에게는 서버를 거쳐 간다
let freeC = null, freeT = null, freeAt = -1e9, freeSent = 0, freeOut = null, freeV = [0, 0, 0], lookDrag = null;
const isFree = () => seeing() && S?.ph !== 'lobby' && watchView() === 'free', freeMine = () => ADMIN || !!follow;
const freeFit = f => [Math.max(-300, Math.min(W + 300, f[0])), Math.max(-300, Math.min(H + 300, f[1])), Math.max(14, Math.min(1500, f[2])), f[3], Math.max(-1.5, Math.min(1.2, f[4]))];
const freeLook = (x, y, z = 0, a = freeC?.[3] ?? -Math.PI / 2) => { const p = Math.atan((WALLH + 150) / 150); return freeFit([x - Math.cos(a) * 150, y - Math.sin(a) * 150, z + WALLH + 150, a, -p]); }; // 벽 너머 위에서 그 자리를 내려다보는 곳
function freeSet(f) { f = freeFit(f); if (f[2] < WALLH + 12 && WALLS.some(r => circRect(f[0], f[1], 8, r))) f[2] = WALLH + 12; freeC = freeT = f; /* 벽 속은 깜깜하니 벽 위로 올린다 */ freeAt = performance.now(); if (ADMIN) { freeOut = freeC; camLine?.postMessage({ f: freeC }); } }
function freeGo(x, y) { const f = freeLook(x, y); if (watchView() !== 'free') pickView('free', f); else freeSet(f); }
function freeStep(now, dt) { // 이 창에서 움직이거나, 다른 곳에서 움직인 자리로 부드럽게 따라간다
  const far = S.cam?.[3]; if (far && (!freeMine() || now - freeAt > 2000)) freeT = far; freeC ||= freeT || freeLook(W / 2, H / 2);
  const on = (...k) => k.some(k => keys.has(k)) ? 1 : 0, go = [on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'), on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), on('KeyE', 'Space') - on('KeyQ')], sp = on('ShiftLeft', 'ShiftRight') ? 1300 : 520;
  freeV = freeV.map((v, i) => { const to = freeMine() ? go[i] * sp : 0, n = v + (to - v) * Math.min(1, dt * 9); return Math.abs(n) < 2 && !to ? 0 : n; });
  const [f, r, u] = freeV, [x, y, z, a, p] = freeC, c = Math.cos(a), s = Math.sin(a);
  if (f || r || u) freeSet([x + (c * f - s * r) * dt, y + (s * f + c * r) * dt, z + u * dt, a, p]);
  else if (freeT !== freeC && freeT) { const k = Math.hypot(freeT[0] - x, freeT[1] - y) > 900 ? 1 : Math.min(1, dt * 12); freeC = freeC.map((v, i) => i === 3 ? v + Math.atan2(Math.sin(freeT[3] - v), Math.cos(freeT[3] - v)) * k : v + (freeT[i] - v) * k); }
  if (freeOut && now - freeSent > 150) { freeSent = now; cupDo('cam', { f: freeOut }); freeOut = null; }
}
addEventListener('pointerdown', e => { if (!seeing() || S?.ph === 'lobby' || e.target.closest('button, dialog, input') || e.button) return; lookDrag = { x: e.clientX, y: e.clientY, far: 0 }; });
addEventListener('pointermove', e => { if (!lookDrag) return; const dx = e.clientX - lookDrag.x, dy = e.clientY - lookDrag.y; if (!lookDrag.far && Math.hypot(dx, dy) < 6) return; lookDrag = { x: e.clientX, y: e.clientY, far: 1 }; if (isFree() && freeMine() && freeC) freeSet([freeC[0], freeC[1], freeC[2], freeC[3] - dx * .004, freeC[4] + dy * .004]); });
addEventListener('pointercancel', () => { lookDrag = null; });
addEventListener('pointerup', e => { const d = lookDrag; lookDrag = null; if (!d || d.far || !seeing() || S.ph === 'lobby') return; // 끌지 않고 눌렀다: 맵 위면 그곳으로
  const [x0, y0, m] = ctlBox, x = (e.clientX - x0) / m, y = (e.clientY - y0) / m, on = m && x >= 0 && y >= 0 && x <= W && y <= H; if (!on) { if (spec && !isFree()) nextWatch(1); return; }
  const near = [...others].map(([id, q]) => [Math.hypot(q.x - x, q.y - y), id]).sort((a, b) => a[0] - b[0])[0]; if (near && near[0] < 60) pickWatch(near[1]); else freeGo(x, y); });
function camSet(o) { camMine = { ...camOf(), ...(o.id && { auto: 0 }), ...o, t: performance.now() }; if (o.auto) camMine = null; else camLine?.postMessage(camMine); cupDo('cam', o); uiT = 0; }
const watchId = () => spec && follow ? follow : camOf().id, watchView = () => spec && follow ? specView : camOf().v;
const pickWatch = id => { if (!S.roster.some(o => o.id === id && o.al)) return; const v = watchView() === 'free' ? 'back' : null; if (spec) { if (v) specView = v; follow = id; } else camSet({ id, ...(v && { v }) }); uiT = 0; }; // 자유 카메라에서 선수를 고르면 그 선수의 등 뒤로
const pickView = (v, at) => { const o = v === 'free' ? {} : null; if (o) { const q = others.get(watchId()); freeSet(at || (q ? freeLook(q.x, q.y, q.z || 0, q.a) : freeC || freeLook(W / 2, H / 2))); o.f = freeC; } if (spec) { follow = follow || watchId() || '-'; specView = v; } else camSet({ v, ...o }); uiT = 0; };
const pickAuto = () => { if (spec) follow = null; else camSet(camOf().v === 'free' ? { auto: 1, v: 'back' } : { auto: camOf().auto ? 0 : 1 }); uiT = 0; };
const nextWatch = d => { const on = S.roster.filter(o => o.t != null && o.al).sort((p, q) => p.t - q.t).map(o => o.id); if (on.length) pickWatch(on[(on.indexOf(watchId()) + d + on.length) % on.length]); };
function watchKey(e) { // 관전할 때의 키: 1~5 왼쪽 팀, 6~0 오른쪽 팀, 스페이스 다음 선수, V 시점, A 자동. 자유 카메라에서는 WASD와 E, Q로 움직인다
  const n = /^Digit\d$/.test(e.code) ? (+e.code[5] + 9) % 10 : -1, v = ['back', 'eye', 'top', 'free'];
  if (isFree() && /^(Key[WASDEQ]|Arrow.*|Space|Shift.*)$/.test(e.code)) { keys.add(e.code); e.preventDefault(); return; }
  if (n >= 0) { const o = S.roster.filter(o => o.t === (n > 4 ? 1 : 0))[n % 5]; if (o) pickWatch(o.id); }
  else if (e.code === 'Space' || e.code === 'ArrowRight') nextWatch(1); else if (e.code === 'ArrowLeft') nextWatch(-1);
  else if (e.code === 'KeyV') pickView(v[(v.indexOf(watchView()) + 1) % 4]); else if (e.code === 'KeyA') pickAuto(); else return;
  e.preventDefault();
}
// 남의 위치 8개를 재사용한다. 관전 화면은 수신 간격에 맞춰 약 한 패킷 뒤에서 재생하고 끊기면 마지막 위치에서 멈춘다.
function watchSample(q, o, now) {
  const b = q.views ||= { slots: Array.from({length:8}, () => ({})), head:0, count:0, delay:95 };
  const prev = b.slots[(b.head + 7) % 8], gap = now - prev.time;
  if (b.count && (gap > 350 || prev.round !== S.rd || Math.hypot(o.x-prev.x, o.y-prev.y, (o.z||0)-prev.z) > 260)) {
    b.count = 0; b.delay = 95;
  }
  if (b.count && gap > 0) b.delay += (Math.min(165, Math.max(65, gap * 1.2)) - b.delay) * .15;
  const v = b.slots[b.head];
  v.time = now; v.round = S.rd; v.x = o.x; v.y = o.y; v.z = o.z || 0; v.a = o.a; v.pi = (o.pi || 0) / 50; v.c = o.cz ? 1 : 0;
  b.head = (b.head + 1) % 8; b.count = Math.min(8, b.count + 1);
}
function viewAt(b, t) { // 그때를 사이에 둔 두 위치와, 그 사이의 어디쯤인지
  let a = b.slots[(b.head+7)%8], z = a;
  for (let i=2; i<=b.count && a.time>t; i++) { z = a; a = b.slots[(b.head+8-i)%8]; }
  return [a, z, a.time === z.time ? 1 : Math.max(0, Math.min(1, (t-a.time)/(z.time-a.time)))];
}
function walkOn(q, now, dt) { // 남의 걸음: 받은 두 자리 사이를 60ms 뒤에서 따라가고 남은 떨림만 살짝 누른다. 마지막 자리로 천천히 끌어가던 방식(dt * 7)보다 50ms쯤 덜 늦다
  const [a, z, f] = viewAt(q.views, now - (q.bot ? 0 : 60)), x = mixN(a.x, z.x, f), y = mixN(a.y, z.y, f), k = Math.abs(x - q.x) > 3000 ? 1 : Math.min(1, dt * (q.bot ? 7 : 20)); // 봇은 0.1초에 한 번만 움직여서 천천히 끌어가야 안 끊긴다
  q.x += (x - q.x) * k; q.y += (y - q.y) * k;
}
function watchPose(q, now) {
  const b = q.views;
  if (!b?.count) return false;
  const [a, z, f] = viewAt(b, now - b.delay);
  q.x = mixN(a.x,z.x,f); q.y = mixN(a.y,z.y,f); q.z = mixN(a.z,z.z,f);
  q.va = q.a = a.a + Math.atan2(Math.sin(z.a-a.a),Math.cos(z.a-a.a))*f;
  q.pi = mixN(a.pi,z.pi,f); q.eyeCrouch = mixN(a.c,z.c,f);
  return true;
}
function watchCam(id, q, view, dt, walls) { // 선수의 등 뒤나 눈에 카메라를 둔다. 위치는 1초에 몇 번만 오므로 도는 것을 부드럽게 잇는다. 눈에 두었으면 true
  const c = camEye; if (c.id !== id) Object.assign(c, { id, a: q.a, d: 95 });
  c.a = q.va ?? q.a;
  const way = view === 'eye' ? 0 : openWay(q.x, q.y, c.a + Math.PI, 95, hard(q.z).concat(walls)); c.d = way < c.d ? way : c.d + (way - c.d) * Math.min(1, dt * 3);
  const d = c.d < 30 ? 0 : c.d, h = EYE - 10 * (q.eyeCrouch ?? +!!q.cz) + q.z, cx = Math.cos(c.a), cy = Math.sin(c.a); // 바로 뒤가 벽이면 눈으로 본다
  camera.position.set(q.x - cx * d, h + d * .17, q.y - cy * d); camera.lookAt(q.x + cx * 160, h + Math.tan(q.pi || 0) * 160, q.y + cy * 160);
  Object.assign(me, { x: q.x, y: q.y, z: q.z, vz: 0 }); yaw = c.a; return !d; // 소리도 그 자리에서 듣는다
}
const put = (el, v) => { if (el.textContent !== v) el.textContent = v; }, tvQ = q => $('tv').querySelector(q);
const seats = [0, 1].map(t => Array.from({ length: 5 }, (_, i) => { const b = tag('button', 'pr'), d = tag('div'), n = tag('b'), h = tag('span', 'hp'), s = tag('small'); b.style.setProperty('--c', COL[t]); n.append(tag('span'), tag('em')); h.append(tag('u')); s.append(tag('span'), tag('span')); d.append(n, h, s); b.append(tag('kbd', '', String((t * 5 + i + 1) % 10)), tag('i'), d); b.onclick = () => pickWatch(b.dataset.id); tvQ(t ? '.side.r' : '.side.l').append(b); return b; }));
const faceOn = (el, c) => { if (el.dataset.c !== c) { el.dataset.c = c; artwork(el, c); } };
function watchUI(now) { // 1초에 10번이면 넉넉하다
  if (now < uiT) return; uiT = now + 100;
  const on = seeing() && S.ph !== 'lobby', B = document.body.classList; B.toggle('tv', tvOn()); B.toggle('ctl', ctlOn() && on);
  $('tv').hidden = !on; $('tvB').hidden = !(tvOn() && !on); $('tvgo').hidden = !tvOn() || !!document.fullscreenElement; if (tvOn() && !on) tvBoard(); if (!on) return;
  const id = watchId(), view = watchView(), auto = spec ? !follow : !!camOf().auto && view !== 'free', [n0, s0, , s1, n1] = tvQ('.top').children, clk = tvQ('.clk'), left = Math.max(0, Math.ceil((S.left - (S.hold ? 0 : now - leftAt)) / 1000));
  [[n0, s0], [n1, s1]].forEach(([n, s], t) => { n.style.setProperty('--c', COL[t]); s.style.setProperty('--c', COL[t]); put(n, sideName(t)); put(s, String(S.sc[t])); });
  put(clk.children[0], S.pz ? '멈춤' : Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')); put(clk.children[1], (S.ph === 'over' ? '' : `${S.ph === 'end' ? S.rd - 1 : S.rd}라운드 · `) + ({ prep: '준비', live: sideName(S.atk) + ' 공격', planted: '장치 설치됨', end: '라운드 끝', over: '경기 끝' })[S.ph]); clk.classList.toggle('hot', S.ph === 'planted' || S.ph === 'live' && left <= 10);
  seats.forEach((row, t) => { const list = S.roster.filter(o => o.t === t); row.forEach((b, i) => { const o = list[i]; b.hidden = !o; if (!o) return;
    b.dataset.id = o.id; b.disabled = !o.al; b.classList.toggle('dead', !o.al); b.classList.toggle('on', o.id === id && view !== 'top' && view !== 'free'); faceOn(b.children[1], o.c);
    const [n, h, s] = b.lastChild.children; put(n.firstChild, o.n); put(n.lastChild, [S.car === o.id && '장치', bountyOf(o.id) && '현상금 ' + bountyOf(o.id)].filter(Boolean).join(' · ')); n.lastChild.style.cssText = 'font-style:normal;font-size:.75em'; h.firstChild.style.width = (o.al ? Math.min(100, o.hp) : 0) + '%'; put(s.firstChild, o.al ? `${o.hp} · ${WEAPONS[o.w]?.name || ''}` : '쓰러짐'); put(s.lastChild, `${o.k} / ${o.d}`); }); });
  const o = S.roster.find(o => o.id === id), card = tvQ('.card'); card.hidden = !o || view !== 'back'; B.toggle('eye', view === 'eye');
  if (o) { card.style.setProperty('--c', COL[o.t] || '#fff'); faceOn(card.children[0], o.c); const [n, s] = card.children[1].children; put(n, o.n); put(s, `${sideName(o.t)} · ${CHARS[o.c].name} · ${WEAPONS[o.w]?.name || ''}${o.u >= ULT ? ' · 필살기 준비됨' : ''}`); const em = card.lastChild, k = `${o.k} / ${o.d} / ${o.as}`; if (em.dataset.k !== k + o.hp + o.al) { em.dataset.k = k + o.hp + o.al; em.replaceChildren(o.al ? String(o.hp) : '쓰러짐', tag('small', '', '킬 / 데스 / 도움 ' + k)); } }
  $('freeT').hidden = view !== 'free' || !freeMine();
  const f = S.feed.join('\n'), fe = tvQ('.feed'); if (fe.dataset.f !== f) { fe.dataset.f = f; fe.replaceChildren(...S.feed.map(v => tag('span', '', v))); }
  for (const b of tvQ('.bar').children) { if (b.classList.contains('adm')) b.hidden = !ctlOn(); if (b.classList.contains('stu')) b.hidden = !spec; if (b.dataset.v) b.classList.toggle('on', b.dataset.v === view); }
  const a = tvQ('[data-b=auto]'); put(a, spec ? '중계 따라가기' : '자동 중계'); a.classList.toggle('on', auto); put(tvQ('[data-b=pause]'), S.pz ? '다시 시작' : '일시정지'); const to = tvQ('.tvopen'); put(to, S.tv ? 'TV 연결됨' : tvNote || 'TV 화면 열기'); to.disabled = !!S.tv; put($('ctlmsg'), S.msg || '');
}
let champRung = false;
function tvBoard() { // 경기 사이에 큰 화면에 띄우는 대진표와 다음 경기
  const C = S.cup, k = C.now || cupNext(C), sig = JSON.stringify([C, k, S.roster.map(o => [o.id, o.ok, o.c])]); if (sig === boardSig) return; boardSig = sig;
  const hd = tag('div', 'hd'), code = tag('span', 'ccode', '602'), gr = tag('div', 'gr'), tree = tag('div', 'tree'), side = tag('div'), vs = tag('div', 'vs'), done = C.rounds.at(-1)?.[0]; code.prepend(tag('small', '', '참가 코드')); hd.append(tag('h1', '', C.n || '코어록 대회'), code);
  tree.append(C.rounds.length ? cupTree(C, -1) : tag('h2', '', '코어록에서 방 참여를 누르고 602를 적으면 들어옵니다.'));
  if (k) { side.append(tag('h2', '', (C.now ? '곧 시작합니다 · ' : '다음 경기 · ') + cupStage(C, k)), vs); cupAt(C, k).forEach(t => { const d = tag('div'); d.append(tag('b', '', C.teams[t])); for (const m of C.men.filter(m => m[3] === t)) { const o = S.roster.find(o => o.id === m[1]); d.append(tag('p', o?.ok && C.now ? 'ok' : '', m[2] + (o?.ok && C.now ? ' · ' + CHARS[o.c].name : ''))); } vs.append(d); }); }
  else if (done != null) side.append(tag('h2', '', '우승을 축하합니다!'), ...C.men.filter(m => m[3] === done).map(m => tag('h1', '', m[2])));
  else side.append(tag('h2', '', `들어온 사람 ${C.men.filter(m => m[1]).length}명`));
  gr.append(tree, side); $('tvB').replaceChildren(hd, gr);
  if (k) champRung = false; else if (done != null && !champRung) { champRung = true; play('win', 1, 0, { rate: 0.94 }); } // 우승 화면이 뜰 때 한 번
}
const topV = new THREE.Vector3();
function topMarks(CW, CH) { // 위에서 볼 때: 사람이 작아서 팀 색 점과 보는 방향, 이름을 얹는다
  const at = (x, y, z) => { topV.set(x, z, y).project(camera); return [(topV.x + 1) * CW / 2, (1 - topV.y) * CH / 2]; }, put = [];
  for (const o of S.roster) { const q = others.get(o.id); if (!q || o.t == null || !o.al) continue; const [x, y] = at(q.x, q.y, q.z), [x2, y2] = at(q.x + Math.cos(q.a) * 60, q.y + Math.sin(q.a) * 60, q.z);
    ctx.lineWidth = 4; ctx.strokeStyle = COL[o.t]; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.fillStyle = COL[o.t]; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill(); ctx.stroke(); 
    const n = (o.id === S.car ? '◆ ' : '') + o.n; ctx.font = '600 15px "Pretendard Variable", "Noto Sans KR", sans-serif'; const w = ctx.measureText(n).width; let ny = y - 14;
    for (let i = 0; i < put.length; i++) if (Math.abs(put[i][0] - x) < (put[i][2] + w) / 2 + 4 && Math.abs(put[i][1] - ny) < 17) { ny = put[i][1] - 17; i = -1; } // 이름끼리 겹치면 위로 쌓는다
    put.push([x, ny, w]); text(n, x, ny, 15, '#fff'); }
}
function freeMark(c) { // 지도에 자유 카메라의 자리와 보는 쪽
  const [x, y, , a] = freeC; c.fillStyle = '#ffd16655'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 330, a - .6, a + .6); c.fill(); c.fillStyle = '#ffd166'; c.strokeStyle = '#041b25'; c.lineWidth = 8; c.beginPath(); c.arc(x, y, 34, 0, 7); c.fill(); c.stroke();
}
let ctlT = 0, ctlBox = [0, 0, 1];
function ctlFrame(now) { // 조종 창: 3D 없이 지도와 선수 목록만. 1초에 20번 그린다
  if (now - ctlT < 45) return; const dt = Math.min(.25, (now - ctlT) / 1000); ctlT = now; watchUI(now); if (S.ph === 'lobby') return; if (isFree()) freeStep(now, dt);
  for (const q of others.values()) { walkOn(q, now, dt); q.z = q.tz; q.a = q.ta; q.vis = true; } me.z = others.get(watchId())?.z || 0;
  const cv = $('ctlmap'), r = devicePixelRatio || 1, w = Math.round(innerWidth * r), h = Math.round(innerHeight * r), u = Math.min(h / 100, w * .006), c = cv.getContext('2d'); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const x0 = u * 37, y0 = u * 19, ms = Math.min((w - x0 * 2) / W, (h - y0 - u * 3) / H), ox = (w - W * ms) / 2; ctlBox = [ox / r, y0 / r, ms / r];
  c.clearRect(0, 0, w, h); c.save(); c.translate(ox, y0); c.scale(ms, ms); miniMap(c, ms, now, false, isFree() ? null : watchId()); if (isFree()) freeMark(c); c.restore();
}
for (const b of tvQ('.bar').children) if (b.dataset.v) b.onclick = () => pickView(b.dataset.v);
tvQ('[data-b=auto]').onclick = pickAuto; tvQ('[data-b=next]').onclick = () => nextWatch(1); tvQ('[data-b=pause]').onclick = () => send({ t: 'pause' }); tvQ('[data-b=out]').onclick = () => openMenu();
tvQ('[data-b=stop]').onclick = e => sure(e.target, () => send({ t: 'stop' }), true, '정말 중지할까요? 한 번 더');
for (const b of document.querySelectorAll('.tvopen')) b.onclick = () => { // noopener: 두 창이 한 프로세스를 나눠 쓰면 조종 창이 중계 창의 프레임을 깎는다. 대신 막혔는지는 이어졌는지로만 안다
  open('?room=' + CUP + '&tv=1', '_blank', 'popup,noopener,width=1280,height=720'); tvNote = 'TV 화면을 여는 중'; lastSig = '';
  setTimeout(() => { tvNote = S.tv ? '' : '새 창이 안 떴으면 주소창 오른쪽에서 허용'; lastSig = ''; }, 9000);
};
$('tvgo').onclick = () => { audio(); document.documentElement.requestFullscreen?.().catch(() => {}); };

