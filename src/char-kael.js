// ---- 카엘 ---- 규칙은 rules.js의 카엘. 도는 달과 총알의 자리는 거기의 moonAt과 같은 셈이다
const ORBIT_BLUE = '#8ea6ff', ORBIT_GOLD = '#ffe0a0', ORBIT_DARK = '#0b1026', ORBIT_LAP = 4, KDUSK_V = 120, KDUSK_S = 8, KORB_S = 10, KORB_MAX = 6;
const kaelMoon = (o, q) => { const a = o[7] + toolAge(o) / ORBIT_LAP * TAU; return { x: q.x + Math.cos(a) * 30, y: q.y + Math.sin(a) * 30 }; };
const duskSpot = o => { const d = Math.min(KDUSK_S, toolAge(o)) * KDUSK_V; return { x: o[0] + Math.cos(o[7]) * d, y: o[1] + Math.sin(o[7]) * d }; };
const orbOpen = () => !!me.orb && me.orb.n < KORB_MAX && S.my?.c === 'kael' && performance.now() < me.orb.end; // 쏘는 총알이 둘레를 도는 중인가. 서버의 답을 기다리지 않고 센다
function orbShot() { // 나가지 않고 둘레를 도는 한 발
  const now = performance.now(), [x, y, h] = [Math.round(me.x), Math.round(me.y), Math.round(eye() - 6)]; me.orb.n++; send({ t: 'shot', x1: x, y1: y, x2: x, y2: y, z1: h, z2: h, i: 0 });
  kick = .5; shotAt = now; shotN++; insT = 0; play('kload', .9, 0, { rate: .8 + me.orb.n * .09 }); emit('spark', 8, { x: me.x + Math.cos(yaw) * 24, y: me.y + Math.sin(yaw) * 24, h: eye() - 6 - fl0(me.x, me.y), v: 60, up: [-20, 40], life: [.15, .3], s: [1.6, .8], c: [ORBIT_GOLD, ORBIT_BLUE], st: 1 });
}
function slingEnd() { // 조준점이 닿는 자리 [x, y, 높이]
  const dx = Math.cos(yaw), dy = Math.sin(yaw), up = Math.tan(pitch); let t = Math.min(1200, soilEnd(dx, dy, up));
  for (const r of WALLS) t = Math.min(t, rayRect(me.x, me.y, dx, dy, r)); for (const r of barriers()) t = Math.min(t, M.boxes ? barCut(me.x, me.y, eye(), dx, dy, up, r) : rayRect(me.x, me.y, dx, dy, r));
  for (const b of BOXES || []) t = Math.min(t, rayBox(me.x, me.y, eye(), dx, dy, up, b)); for (const p of M.plats) t = Math.min(t, rayPlat(me.x, me.y, eye(), dx, dy, up, p));
  return { x: Math.round(me.x + dx * t), y: Math.round(me.y + dy * t), h: Math.round(eye() + up * t) };
}
function orbKey() { // E: 처음에는 모으기 시작, 다시 누르면 날린다
  if (!me.orb) { me.orb = { n: 0, end: performance.now() + KORB_S * 1000 }; return true; }
  if (!me.orb.n) { note('먼저 총을 쏴서 총알을 모으세요'); return false; }
  send({ t: 'sling', ...slingEnd() }); me.orb = null; return true;
}
function boundStep(nx, ny) { // 카엘의 궤도: 나와 카엘의 거리를 못 바꾼다
  const o = (S.tools || []).find(o => o[3] === 'kael2' && o[6][0] === myId && toolAge(o) < 3), q = o && others.get(o[10]);
  if (q) { const d0 = Math.hypot(me.x - q.x, me.y - q.y), d = Math.hypot(nx - q.x, ny - q.y) || 1; nx = q.x + (nx - q.x) / d * d0; ny = q.y + (ny - q.y) / d * d0; if (!free(nx, ny)) return [me.x, me.y]; }
  return [nx, ny];
}
function kaelSeen({ t, v, z = 0 }, now) {
  if (t === 'moon') { const [id, x, y, left] = v, p = { x, y, h: z - fl0(x, y) + 26 }; at(left > 0 ? 'kmoon' : 'kbreak', p, 1300, 1, { rate: jit() }); emit('spark', 14, { ...p, v: 150, up: [-20, 130], life: [.15, .4], s: [2.2, 1], c: ['#dfe6ff', ORBIT_GOLD], g: 420, st: 1 }); emit('puff', 4, { ...p, r: 6, v: 40, life: [.3, .6], s: [5, 14], c: ['#6d7690', '#aab4d4'], a: .5 });
    if (left <= 0) { emit('rock', 16, { ...p, r: 8, v: 110, up: [30, 160], life: [.5, .9], s: [4, 2.6], c: ['#8c94ac', '#c9d0e6', '#4a5068'], g: 520, spin: 9 }); if (id === myId) note('위성이 부서졌습니다'); } return; }
  const [id, n, x0, y0, ex, ey, ez, hit] = v, own = id === myId, p = { x: x0, y: y0 }; if (id !== myId) { const q = others.get(id); if (q) q.shotT = now; } at('ksling', p, 1700, 1);
  for (let i = 0; i < n; i++) { const a = i / n * TAU, c = [x0 + Math.cos(a) * 24, z + 28 + 5 * Math.sin(a * 2), y0 + Math.sin(a) * 24], dl = i * .045; if (id !== myId) beam(c, [ex, ez, ey], 5, ORBIT_GOLD, .22, { w1: 1.4, dl }); else { const d = Math.min(34, Math.hypot(ex - x0, ey - y0) * .4), s = (i - (n - 1) / 2) * 5; c[0] = x0 + Math.cos(yaw) * d - Math.sin(yaw) * s; c[1] = z + 17 + Math.abs(s) * .3; c[2] = y0 + Math.sin(yaw) * d + Math.cos(yaw) * s; beam(c, [ex, ez, ey], 1.8, ORBIT_GOLD, .22, { w1: 1.4, dl }); } beam(c, [ex, ez, ey], own ? .7 : 1.6, '#ffffff', .14, { dl }); emit('spark', 5, { x: ex, y: ey, h: ez - fl0(ex, ey), v: 130, up: [0, 110], life: [.15, .35], s: [2.2, 1], c: [ORBIT_GOLD, ORBIT_BLUE], g: 420, st: 1, dl: dl + .08 }); }
  kitWave(x0, y0, 60, 'kael', now); if (id === myId) { shake = Math.max(shake, .25); if (hit) { hitMark = { part: 'body', id: hit, t: now }; hitSound('body'); } } if (hit === myId) { shake = Math.max(shake, .7); lastShot = { x: x0, y: y0, t: now }; }
}
const myRing = () => (S.tools || []).find(o => o[3] === 'kael2' && o[10] === myId && toolAge(o) < 3); // 내가 묶은 궤도
function kaelFrame(now, dt) {
  const ring = myRing(); if (ring) me.ring = { id: ring[6][0], end: now + (3 - toolAge(ring)) * 1000 }; else if (me.ring) { if (now < me.ring.end - 250 && S.my?.al && others.get(me.ring.id)?.hp > 0) { note('적이 가려져 궤도가 끊겼습니다'); play('kbreak', .5); } me.ring = null; }
  if (me.orb && (S.my?.c !== 'kael' || now >= me.orb.end)) { if (S.my?.c === 'kael' && S.my.al) { me.cds.E = Math.max(me.cds.E, 16 - KORB_S); if (me.orb.n) { note('돌던 총알이 흩어졌습니다'); play('kbreak', .4); } } me.orb = null; }
}
function kaelText() {
  if (orbOpen()) return `총알 공전 ${me.orb.n}/${KORB_MAX}발 · 총을 쏘면 모입니다${me.orb.n ? '. E를 다시 누르면 날아갑니다' : ''}`; if (me.orb?.n && S.my?.c === 'kael') return `${KORB_MAX}발이 찼습니다 · E를 누르면 조준점으로 날아갑니다`;
  const tools = S.tools || [], held = tools.find(o => o[3] === 'kael2' && o[6][0] === myId && toolAge(o) < 3); if (held) return `궤도에 묶임 ${(3 - toolAge(held)).toFixed(1)}초 · 다가가거나 물러날 수 없습니다 · 벽 뒤로 가면 끊깁니다`;
  const mine = myRing(); if (mine) return `궤도에 묶은 적: ${S.roster.find(r => r.id === mine[6][0])?.n || '적'} ${(3 - toolAge(mine)).toFixed(1)}초 · 다가오거나 물러나지 못합니다`;
  const moon = tools.find(o => o[3] === 'kael0' && o[10] === myId && toolAge(o) < 8), dusk = tools.find(o => o[3] === 'kael3' && o[4] === S.my?.t && toolAge(o) < KDUSK_S); if (!dusk) return moon && `위성 ${(8 - toolAge(moon)).toFixed(1)}초 · 앞으로 ${moon[6][0]}발을 더 막습니다`; const p = duskSpot(dusk), left = (KDUSK_S - toolAge(dusk)).toFixed(1); return Math.hypot(me.x - p.x, me.y - p.y) < dusk[2] ? `일식 ${left}초 · 그림자 안에서 쏘지 않으면 안 보입니다` : Math.hypot(me.x - p.x, me.y - p.y) < 500 ? `일식 ${left}초 · 그림자 안으로 들어가세요` : null;
}
