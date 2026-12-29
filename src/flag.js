// ---- 우리 반이 그린 깃발: 서버의 flag.js와 짝. 한 반이 깃발 하나를 함께 칠하고, 관리자가 완성을 누르면 모든 경기장의 양 끝에 걸린다 ----
const FW = 50, FH = 35, FZX = 10, FZY = 7, FLAG_CLASS = { '6-2': '#ff7a1f', '5-2': '#19d3e6' }, FLAG_TILL = Date.parse('2027-01-05T00:00:00+09:00'); // FZX, FZY: 굵은 줄로 나눈 25구역(A1~E5)의 크기, FLAG_TILL: 첫 화면의 알림은 대항전 날까지만
const FLAG_COL = [['흰색(지우개)', '#ffffff'], ['회색', '#9aa4ad'], ['검정', '#1b1f27'], ['갈색', '#8a5430'], ['빨강', '#e5322d'], ['주황', '#ff7a1f'], ['노랑', '#ffd42e'], ['살구', '#ffcfa3'], ['연두', '#9bdc3c'], ['초록', '#1f9a4c'], ['청록', '#19d3e6'], ['하늘', '#8fd0ff'], ['파랑', '#2f6bea'], ['남색', '#1f2f73'], ['보라', '#8b4fd6'], ['분홍', '#ff8fc0']];
let flagV = null, flagHung = {}, flagPx = [], flagT = 0, flagBusy = false, flagSay = '', flagSure = '', flagInkAt = 0, flagOther = null; // flagV: 서버의 마지막 답, flagHung: { 반: 칸 글자 }, flagPx: 서버가 아는 칸, flagOther: 보려고 고른 반
let flagCol = 5, flagAt = null; const flagPend = new Map(); // 칠했지만 서버가 아직 모르는 칸
const flagInk = () => !flagV ? 0 : flagV.boss ? 64 : Math.max(0, Math.min(64, flagV.ink + Math.floor((performance.now() - flagInkAt) / 1000)) - flagPend.size), flagDone = () => !!flagV?.done.includes(flagV.f), flagCan = () => !!flagV?.f && !flagDone() && !flagV.no && (flagV.boss || flagV.f === flagV.me && flagV.z != null);
const flagZone = i => Math.floor(i / FW / FZY) * (FW / FZX) + Math.floor(i % FW / FZX), flagZn = z => 'ABCDE'[z % 5] + (Math.floor(z / 5) + 1), flagFree = z => !flagV.zs.includes(z) || flagV.zs.length > 24, flagPick = () => !!flagV?.f && flagV.f === flagV.me && !flagV.boss && !flagV.no && !flagDone() && (flagV.z == null || !flagV.zk && !flagPend.size); // flagPick: 구역을 고르거나 바꿀 수 있나(칠하기 전까지)
const flagSeen = () => lobbyPanel.dataset.view === 'flag' && lobbyOpen;
async function flagAsk(more = {}) { // 서버와 한 번 주고받는다. 칠한 칸은 여기에 함께 실린다
  const a = acct, px = a && flagSeen() ? [...flagPend].slice(0, 300) : [], v = flagV; flagBusy = true;
  try {
    const r = await api('flag', { tok: a?.tok, f: flagOther || undefined, b: v?.b, r: v?.f === (flagOther || v?.f) ? v?.r : -1, px: px.length ? px : undefined, w: FW, who: v?.boss && flagSeen() ? 1 : undefined, ...more });
    if (acct !== a) return; if (!a) { flagV = null; flagHung = r.hung || {}; flagShowMap(); return flagUI(); }
    for (const [i, c] of px) if (flagPend.get(i) === c) flagPend.delete(i);
    if (r.f !== v?.f || r.z !== v?.z) flagPend.clear();
    if (r.s) { flagPx = [...r.s].map(c => parseInt(c, 16)); if (px.length) flagPend.clear(); } for (const [i, c] of r.d || []) flagPx[i] = c;
    const news = r.done.join() !== (v?.done.join() ?? Object.keys(flagHung).sort().join()) || r.done.some(f => !flagHung[f]); if (v && !v.done.includes(r.f) && r.done.includes(r.f)) { play('coins'); call1(`${r.f} 깃발이 완성되어 경기장에 걸렸습니다.`); }
    flagV = r; flagInkAt = performance.now(); flagSay = ''; if (news) { flagHung = (await api('flag', {})).hung; flagShowMap(); } flagUI();
  } catch (e) { if (acct !== a) return; if (e.code === 401) signOut(e.message); else if (flagSeen()) { flagSay = e.code ? e.message : '서버에 연결하지 못했습니다. 다시 잇는 중입니다.'; flagUI(); } throw e; }
  finally { flagBusy = false; }
}
function flagLoop(ms = 0) { clearTimeout(flagT); flagT = setTimeout(async () => { // 화면을 보고 있을 때만 묻는다. 손을 안 댄 지 5분이 지나면 뜸하게
  if (!flagSeen() || !acct) return; let bad = false; if (!document.hidden && !asleep && !flagBusy) await flagAsk().catch(() => { bad = true; });
  if (flagSeen() && acct) flagLoop(bad ? 4000 : flagPend.size ? 350 : performance.now() - restT > 300000 ? 10000 : 1300);
}, ms); }
function flagNew() { flagV = flagOther = null; flagPx = []; flagPend.clear(); if (flagReady) flagAsk().catch(() => {}); if (flagSeen()) flagOpen(); } // 다른 사람이 들어오거나 나갔다
function flagOpen() { flagSure = ''; flagUI(); if (!acct) return flagAsk().catch(() => {}); flagLoop(); }
async function flagDo(op, id) { while (flagBusy) await new Promise(ok => setTimeout(ok, 60)); flagSure = ''; await flagAsk({ op, id }).catch(() => {}); }
const flagBtn = (t, cls, f) => { const b = document.createElement('button'); b.textContent = t; b.className = cls; b.onclick = f; return b; };
const flagTwice = (key, t, ask, cls, f) => flagBtn(flagSure === key ? ask : t, cls + (flagSure === key ? ' sure' : ''), () => { if (flagSure === key) f(); else { flagSure = key; flagUI(); } }); // 되돌릴 수 없는 일은 한 번 더 눌러야 한다
let flagSig = '';
function flagUI() {
  const v = flagV, own = acct && v?.me, done = flagDone(), f = v?.f;
  $('flagHome').hidden = local || gs || !v && !flagReady || Date.now() >= FLAG_TILL || !!own && v.done.includes(own); $('flagHome').textContent = own ? `${own} 깃발 이어서 그리기` : '우리 반 깃발 함께 그리기';
  if (!flagSeen()) return;
  $('flagT').textContent = f ? `${f} 깃발` : '우리 반이 그린 깃발'; $('flagBox').hidden = !f; $('flagIn').hidden = !!acct; $('flagJoin').hidden = !v || !!own || !!v.boss;
  $('flagP').textContent = flagSay || (!acct ? '깃발은 아이디로 들어온 사람만 그릴 수 있습니다.' : !v ? '불러오는 중입니다…' : !f ? '어느 반인가요? 칠하기 시작하면 바꿀 수 없습니다.' : done ? '완성된 깃발입니다. 모든 경기장의 양 끝에 걸려 있습니다.' : v.no ? '선생님이 그리기를 잠시 멈췄습니다.' : v.boss ? `${v.n}명이 함께 그렸고, ${v.zs.length}구역을 맡았습니다. 완성되면 경기장에 크게 걸립니다.` : v.z == null ? '그릴 구역을 하나 눌러 고르세요. 고른 구역 안에만 칠할 수 있습니다.' : `내 구역은 ${flagZn(v.z)}입니다. ` + (flagPick() ? '칠하기 전에는 다른 빈 구역을 눌러 바꿀 수 있습니다.' : `${v.zk}칸을 칠했습니다. 완성되면 경기장에 크게 걸립니다.`));
  if (!f) return; $('flagBox').classList.toggle('done', done); $('flagBox').classList.toggle('still', !flagCan()); $('flagBox').classList.toggle('pick', flagPick()); $('flagBox').style.setProperty('--f', FLAG_CLASS[f]);
  const n = flagInk(); $('flagInk').hidden = !!v.boss || !flagCan(); $('flagInkN').textContent = n ? `물감 ${n}칸` : '물감을 다 썼습니다'; $('flagInkB').style.width = n / 64 * 100 + '%';
  for (const b of $('flagPal').children) b.setAttribute('aria-pressed', +b.dataset.c === flagCol);
  const sig = JSON.stringify([v.boss, f, v.me, v.done, v.ppl, flagSure]); if (sig !== flagSig) { flagSig = sig; // 누르려는 단추가 1초마다 새로 만들어지지 않게, 바뀌었을 때만
    const see = Object.keys(FLAG_CLASS).filter(k => v.boss || k === v.me || v.done.includes(k)); $('flagTabs').hidden = see.length < 2;
    $('flagTabs').replaceChildren(...see.map(k => { const b = flagBtn(k, '', () => { flagOther = k; flagSure = ''; flagPend.clear(); flagLoop(); }); b.setAttribute('aria-pressed', k === f); return b; }));
    $('flagBoss').hidden = !v.boss; if (v.boss) $('flagBoss').replaceChildren(Object.assign(document.createElement('h3'), { textContent: '관리자' }), done ? flagBtn('내리고 다시 그리기', '', () => flagDo('open')) : flagTwice('hang', '완성하고 경기장에 걸기', '한 번 더 누르면 걸립니다', 'go', () => flagDo('hang')), ...done ? [] : [flagTwice('wipe', '모두 지우기', '정말 모두 지우기 (되돌릴 수 없음)', '', () => flagDo('wipe'))],
      ...(v.ppl || []).map(o => { const row = document.createElement('div'), s = document.createElement('span'); s.textContent = `${o.nm} · ${o.z == null ? '구역 없음' : flagZn(o.z)} · ${o.k}칸`; s.title = o.id; row.append(s, ...o.k ? [flagTwice('u' + o.id, '되돌리기', '한 번 더', '', () => flagDo('undo', o.id))] : [], flagBtn(o.no ? '다시 허락' : '멈추기', '', () => flagDo(o.no ? 'free' : 'stop', o.id)), ...o.z == null || done ? [] : [flagTwice('z' + o.id, '구역 바꾸기', '다시 고르게 하기', '', () => flagDo('zone', o.id))]); return row; })); }
  flagDraw();
}
const flagPic = (px, cell, out = document.createElement('canvas')) => { out.width = FW * cell; out.height = FH * cell; const x = out.getContext('2d'); for (let i = 0; i < FW * FH; i++) { x.fillStyle = FLAG_COL[px[i] || 0][1]; x.fillRect(i % FW * cell, (i / FW | 0) * cell, cell, cell); } return x; };
let flagWave = 0;
function flagDraw(now = performance.now()) {
  cancelAnimationFrame(flagWave); if (!flagSeen() || !flagV?.f) return; const v = flagV, c = $('flagC'), x = flagPic(flagPx.map((p, i) => flagPend.get(i) ?? p), 20, c);
  if (flagDone()) { // 완성된 깃발은 바람에 나부낀다
    const src = document.createElement('canvas'); src.width = c.width; src.height = c.height; src.getContext('2d').drawImage(c, 0, 0);
    const wave = t => { if (!flagSeen() || !flagDone()) return; x.clearRect(0, 0, c.width, c.height); for (let i = 0; i < c.width; i += 5) { const u = i / c.width, a = u * 8 - t / 420; x.drawImage(src, i, 0, 5, c.height, i, 26 + Math.sin(a) * 24 * u, 5, c.height - 52); x.fillStyle = `rgba(0,0,20,${.13 * u * (1 + Math.cos(a))})`; x.fillRect(i, 26 + Math.sin(a) * 24 * u, 5, c.height - 52); } if (!calmEye) flagWave = requestAnimationFrame(wave); };
    return wave(now);
  }
  x.lineWidth = 1; for (let i = 1; i < FW; i++) { x.strokeStyle = i % FZX ? '#0a102024' : '#0a102090'; x.beginPath(); x.moveTo(i * 20, 0); x.lineTo(i * 20, c.height); x.stroke(); } for (let i = 1; i < FH; i++) { x.strokeStyle = i % FZY ? '#0a102024' : '#0a102090'; x.beginPath(); x.moveTo(0, i * 20); x.lineTo(c.width, i * 20); x.stroke(); }
  if (!v.boss && v.f === v.me && !v.no) for (let z = 0; z < 25; z++) { // 내 구역은 그대로, 나머지는 흐리게. 고르는 동안에는 빈 구역이 밝고 이름이 보인다
    const X = z % 5 * FZX * 20, Y = Math.floor(z / 5) * FZY * 20, w = FZX * 20, h = FZY * 20, on = z === v.z, open = v.z == null && flagFree(z);
    if (!on && !open) { x.fillStyle = '#0a102080'; x.fillRect(X, Y, w, h); }
    if (on) { x.lineWidth = 8; x.strokeStyle = '#0a1020'; x.strokeRect(X, Y, w, h); x.lineWidth = 4; x.strokeStyle = '#ffd42e'; x.strokeRect(X, Y, w, h); }
    else if (v.z == null) { x.font = '900 34px "Pretendard Variable", "Noto Sans KR", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 8; x.lineJoin = 'round'; x.strokeStyle = open ? '#fff' : '#0a1020'; x.fillStyle = open ? '#0a1020' : '#cbd9df'; const t = open ? flagZn(z) : '맡음'; x.strokeText(t, X + w / 2, Y + h / 2); x.fillText(t, X + w / 2, Y + h / 2); }
  }
  if (flagAt && v.z == null && flagPick()) { const z = flagZone(flagAt[1] * FW + flagAt[0]); x.lineWidth = 8; x.strokeStyle = flagFree(z) ? '#ffd42e' : '#e5322d'; x.strokeRect(z % 5 * FZX * 20 + 4, Math.floor(z / 5) * FZY * 20 + 4, FZX * 20 - 8, FZY * 20 - 8); }
  if (flagAt && flagCan()) { const [a, b] = flagAt; x.lineWidth = 3; x.strokeStyle = '#fff'; x.strokeRect(a * 20 - 1, b * 20 - 1, 22, 22); x.strokeStyle = '#0a1020'; x.strokeRect(a * 20 - 4, b * 20 - 4, 28, 28); }
}
async function flagTake(z) { // 구역 고르기. 이미 칠했거나 남이 맡은 구역이면 이유를 알려 준다
  if (!flagFree(z)) return call1('다른 친구가 맡은 구역입니다. 빈 구역을 골라 주세요.'); while (flagBusy) await new Promise(ok => setTimeout(ok, 60)); await flagAsk({ z }).catch(e => { if (e.code) call1(e.message); }); flagLoop();
}
const flagTap = ([a, b]) => { const z = a >= 0 && b >= 0 && a < FW && b < FH ? flagZone(b * FW + a) : -1; if (z < 0 || !flagPick() || z === flagV.z) return false; flagTake(z); return true; }; // 구역을 고르는 누름이면 칠하지 않는다
function flagDot(a, b) { // 한 칸 칠하기. 물감이 없으면 멈춘다
  const i = b * FW + a; if (!flagCan() || a < 0 || b < 0 || a >= FW || b >= FH || !flagV.boss && flagZone(i) !== flagV.z || (flagPend.get(i) ?? flagPx[i] ?? 0) === flagCol) return true;
  if (!flagPend.has(i) && flagInk() < 1) return false; flagPend.set(i, flagCol); return true;
}
{ const c = $('flagC'), cell = e => { const r = c.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * FW), Math.floor((e.clientY - r.top) / r.height * FH)]; }; let from = null;
  const go = to => { const [a, b] = from || to, n = Math.max(1, Math.abs(to[0] - a), Math.abs(to[1] - b)); for (let k = 0; k <= n; k++) if (!flagDot(Math.round(a + (to[0] - a) * k / n), Math.round(b + (to[1] - b) * k / n))) break; from = to; flagLoop(350); }; // 빨리 그어도 칸이 끊기지 않게 사이를 잇는다
  c.onpointerdown = e => { if (e.button) return; e.preventDefault(); c.focus({ preventScroll: true }); c.setPointerCapture(e.pointerId); from = null; flagAt = cell(e); if (flagTap(flagAt)) return flagUI(); go(flagAt); flagUI(); };
  c.onpointermove = e => { const to = cell(e); if (flagAt && to.join() === flagAt.join() || flagDone()) return; flagAt = to; if (from && c.hasPointerCapture(e.pointerId)) go(to); flagUI(); };
  c.onpointerup = c.onpointercancel = () => { from = null; }; c.onpointerleave = () => { if (!from && document.activeElement !== c) { flagAt = null; flagDraw(); } };
  c.onkeydown = e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d && e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); const [a, b] = flagAt || [0, 0], far = flagV?.z == null && flagPick(); flagAt = d ? [Math.min(FW - 1, Math.max(0, a + d[0] * (far ? FZX : 1))), Math.min(FH - 1, Math.max(0, b + d[1] * (far ? FZY : 1)))] : [a, b]; if (!d && !flagTap(flagAt)) { flagDot(a, b); flagLoop(350); } flagUI(); };
  $('flagPal').replaceChildren(...FLAG_COL.map(([n, col], i) => { const b = flagBtn('', '', () => { flagCol = i; flagUI(); }); b.style.background = col; b.title = n; b.setAttribute('aria-label', n); b.dataset.c = i; return b; }));
  for (const [id, names] of [['flagX', 'ABCDE'], ['flagY', '12345']]) $(id).replaceChildren(...[...names].map(t => Object.assign(document.createElement('span'), { textContent: t })));
  $('flagJoin').replaceChildren(...Object.entries(FLAG_CLASS).map(([f, col]) => { const b = flagBtn(f, '', async () => { flagOther = null; await flagAsk({ join: f }).catch(() => {}); flagLoop(); }); b.style.setProperty('--f', col); return b; }));
  $('flagIn').onclick = () => openLogin(); setInterval(() => { if (flagSeen() && flagCan() && !flagV.boss && flagInk() < 64) flagUI(); }, 1000); }
// 경기장: 공격과 수비 시작 자리 뒤쪽, 담 밖에 높이 세운다. 부딪히거나 가리는 것이 없어 승부에는 영향이 없다. 반마다 그리기 한 번, 깃대 한 번
let flagMap = null, flagReady = false; const flagTime = { value: 0 };
function flagShowMap() { if (flagMap) flagMeshes(); }
function flagMeshes() {
  const g = flagMap; for (const o of g.children.splice(0)) { o.removeFromParent(); o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); if (o.dispose) o.dispose(); }
  const list = Object.keys(FLAG_CLASS).filter(f => flagHung[f]); if (!list.length || LAB || tut) return;
  const A = M.atk, D = M.def, alongX = Math.abs(A[0] - D[0]) > Math.abs(A[1] - D[1]), L = Math.hypot(A[0] - D[0], A[1] - D[1]), h = L * .3, w = h * 524 / 402, y = WALLH + L * .24, poles = [], at = new THREE.Object3D();
  list.forEach((f, k) => {
    const x = flagPic([...flagHung[f]].map(c => parseInt(c, 16)), 10), pic = document.createElement('canvas'); pic.width = 524; pic.height = 402; const p = pic.getContext('2d'); p.fillStyle = FLAG_CLASS[f]; p.fillRect(0, 0, 524, 402); p.drawImage(x.canvas, 12, 12); p.fillStyle = '#0a1020'; p.font = '900 34px "Pretendard Variable", "Noto Sans KR", sans-serif'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText(f, 262, 383);
    const t = new THREE.CanvasTexture(pic); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, fog: false }); m.onBeforeCompile = s => { s.uniforms.flagT = flagTime; s.vertexShader = 'uniform float flagT;varying float fold;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat wv=uv.x*7.-flagT*2.4;transformed.z+=sin(wv+uv.y*.6)*${(w * .055).toFixed(1)}*uv.x;transformed.y-=uv.x*uv.x*${(w * .03).toFixed(1)};fold=cos(wv+uv.y*.6)*uv.x;`); s.fragmentShader = 'varying float fold;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb*=.88+.12*fold;'); };
    const both = new THREE.InstancedMesh(new THREE.PlaneGeometry(w, h, 20, 1).translate(w / 2, 0, 0), m, 2); both.frustumCulled = false; both.onBeforeRender = () => { flagTime.value = calmEye ? 0 : performance.now() / 1000; };
    for (const end of [0, 1]) { // 양 끝에서 안쪽을 본다. 어느 쪽에서 봐도 6-2가 왼쪽
      const slot = (k - (list.length - 1) / 2) * w * 1.12 - w / 2;
      if (alongX) { at.rotation.y = end ? -Math.PI / 2 : Math.PI / 2; at.position.set(end ? W + 160 : -160, y + h / 2, H / 2 + (end ? slot : -slot)); } else { at.rotation.y = end ? Math.PI : 0; at.position.set(W / 2 + (end ? -slot : slot), y + h / 2, end ? H + 160 : -160); }
      at.updateMatrix(); both.setMatrixAt(end, at.matrix); poles.push(at.position.clone());
    }
    g.add(both);
  });
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(w * .012, w * .017, y + h + 24, 8), new THREE.MeshBasicMaterial({ color: '#c9d2da', fog: false }), poles.length); pole.frustumCulled = false; poles.forEach((p, i) => pole.setMatrixAt(i, at.matrix.makeTranslation(p.x, (y + h + 24) / 2, p.z))); g.add(pole);
}
function flagHang() { flagMap = new THREE.Group(); mapGroup.add(flagMap); flagMeshes(); } // buildMap이 맵을 새로 지을 때마다
if (!gs) { let was = true; setInterval(() => { const on = S?.ph && S.ph !== 'lobby'; if (on && was === false && !flagBusy) api('flag', {}).then(r => { flagHung = r.hung || {}; flagShowMap(); }).catch(() => {}); if (S) was = !!on; }, 2000); // 경기가 시작될 때마다 새로 걸린 깃발을 받는다
  Promise.resolve(meDone).then(() => flagAsk()).then(() => { flagReady = true; flagUI(); }).catch(() => {}); }
