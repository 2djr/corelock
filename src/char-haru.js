// ---- 하루 ----
const HGOLD = '#ffd24a', TIE_FAR = 160, knocks = []; let songT = 0, holdOn = 0; // knocks: 두드린 문 { x, y, z, to, t }. TIE_FAR는 rules.js와 같다
const knockLook = () => M.knockAt(M, solids(), BOXES, me.x, me.y, M.floor(me.x, me.y, me.z), yaw); // 벽을 재는 셈은 서버와 같은 knockAt
function knockAim() { const o = S.ph === 'prep' ? null : knockLook(); if (!o) note('바로 앞에 두드릴 벽이 없습니다'); else if (!o.to) note(o.why === 'thick' ? '너무 두꺼운 벽입니다' : '벽 뒤에 설 자리가 없습니다'); return !!(o && o.to); }
function holdAim() { if (me.ndl === S.rd) { note('바늘은 라운드에 한 번만 붙잡을 수 있습니다'); return false; } if (S.hold) { note('이미 바늘이 멈춰 있습니다'); return false; } me.ndl = S.rd; return kitAim(); }
function tieHold(nx, ny) { // 묶인 동안 짝에게서 8m 넘게 멀어지는 걸음만 막는다. 다가가거나 옆으로 도는 것은 된다
  for (const [a, b] of S.tie || []) { const q = a === myId ? others.get(b) : b === myId ? others.get(a) : null; if (!q) continue; const dx = nx - q.x, dy = ny - q.y, d = Math.hypot(dx, dy); if (d > TIE_FAR && d > Math.hypot(me.x - q.x, me.y - q.y)) { const k = Math.max(TIE_FAR, Math.hypot(me.x - q.x, me.y - q.y)) / d; nx = q.x + dx * k; ny = q.y + dy * k; me.tug = performance.now(); } }
  return [nx, ny];
}
function haruSeen({ t, v, z }, now) {
  if (t === 'lace') { const [how, x, y, a, b] = v, p = { x, y }, mine = a === myId || b === myId; at(how === 2 ? 'hsnip' : 'hlace', p, how === 1 ? 1300 : 900, .9, { rate: how === 1 ? 1.25 : 1 }); emit('spark', 16, { ...p, h: 6, r: 14, up: [30, 130], life: [.25, .5], s: [2.2, 1], c: ['#ff3b3b', '#ffd0c8'], g: 300 }); if (how < 2) emit('ring', 2, { ...p, h: 4, life: [.35, .5], s: [8, how ? 70 : 34], c: ['#ff5a4c'] }); if (mine) { play('hlace', 1); shake = Math.max(shake, .3); note(how ? '끈에 둘이 묶였습니다. 8m 넘게 떨어질 수 없습니다' : '신발 끈에 걸렸습니다'); } return; }
  if (t === 'knock') { const [how, id, x, y, tx, ty, tz] = v, A = { x, y }, B = { x: tx, y: ty };
    if (!how) { knocks.push({ id, x, y, z, to: [tx, ty, tz], t: now }); if (id === myId) play('hknock', 1); else { at('hknock', A, 1200, 1); at('hknock', B, 1200, 1); } return; } // 두드리는 소리는 벽 양쪽에서 난다
    const i = knocks.findIndex(o => o.id === id); if (i >= 0) knocks.splice(i, 1); if (how === 2) { at('hsnip', B, 700, .7); if (id === myId) note('벽에서 떨어져 나가지 못했습니다'); return; }
    const q = others.get(id); if (q) Object.assign(q, { x: tx, y: ty, z: tz, tx, ty, tz }); if (id === myId) { me.x = tx; me.y = ty; me.rope = null; if (M.boxes) { me.z = tz; me.vz = 0; } play('hdoor', 1); shake = Math.max(shake, .25); } else { at('hdoor', A, 1100, .8); at('hdoor', B, 1100, 1); }
    for (const p of [A, B]) emit('shard', 18, { ...p, h: 6, hr: 40, r: 14, edge: 1, v: 50, up: [10, 70], life: [.4, .8], s: [4, 1.6], c: [HGOLD, '#fff3cf'], spin: 6 }); return; }
  const [x, y, id] = v, p = { x, y }; at('hseen', p, 1500, 1); if (id === myId) { play('hseen', 1); shake = Math.max(shake, .5); note('움직여서 들켰습니다! 1.5초 동안 멈춥니다'); } // 들켰다
  emit('ring', 2, { ...p, h: z - fl0(x, y) + 20, life: [.4, .6], s: [10, 70], c: ['#ff4d4d', HGOLD] }); emit('star', 1, { ...p, h: z - fl0(x, y) + 46, life: [.8, 1], s: [26, 20], c: [HGOLD] });
}
function doorway(x, y, z, a, k, c) { // 벽에 비치는 문 모양: 테두리 넷(문지방은 바닥)과 옅은 문짝
  const dx = -Math.sin(a), dy = Math.cos(a), bar = (u, h, w, t, op) => { const m = op > .5 && k > .6 ? reMesh(unitBox, gmat(c)) : addM(unitBox, null, c, op * k); // 문이 열릴 때의 테두리는 밝은 벽에서도 보이게 색을 칠한다
    m.scale.set(1, t, w); m.position.set(x + dx * u, z + h, y + dy * u); m.rotation.y = -a; dyn.add(m); };
  bar(0, 24, 26, 48, .16); for (const s of [-1, 1]) bar(s * 14, 25, 2, 50, .95); bar(0, 49, 30, 2, .95); bar(0, 1, 30, 1.6, .8); bar(8, 22, 3, 3, 1);
}
