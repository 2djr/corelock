// ---- 단 ----
let danGeo; const danBlade = () => { // 사람 키만 한 칼. 등에 메고 있다가 스킬을 쓰면 뽑아 든다. 손잡이 가운데가 0이고 +y가 칼끝
  if (danGeo) return danGeo; const g = new THREE.Group(), st = pm('#74777e', .34, .62), edge = pm('#cfd2d7', .24, .72), dk = pm('#3d3e45', .4, .55), grip = pm('#241f22', .8, 0), red = pm('#8c1f2a', .7, 0), lit = gmat('#ff5a62');
  const add = (geo, m, x, y, z = 0, p = g) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); p.add(q); return q; }, box = (w, h, d, m, x, y, z) => add(rbox(w, h, d, .12), m, x, y, z);
  const slab = (pts, d, m, z) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), q = add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .32, bevelThickness: .3, bevelSegments: 1, curveSegments: 1 }), m, 0, 0, z - d / 2); return q; };
  slab([[-2.2, 6.2], [2.2, 6.2], [2.3, 27.4], [1.4, 28.6], [2.2, 29.4], [0, 34.6], [-2.3, 30]], .5, st, 0); slab([[-.75, 6.4], [.75, 6.4], [.7, 27], [0, 30.6], [-.7, 27]], 1, dk, 0); // 날과 가운데 홈
  for (const [x, y0, y1] of [[2.35, 7, 27], [-2.35, 7, 29.6]]) { const h = y1 - y0; box(.34, h, .42, edge, x, y0 + h / 2, 0); } // 벼린 날
  for (const s of [-1, 1]) { const p = [[-.5, 9], [.6, 12.2], [-.35, 14], [.9, 17.2], [-.5, 19.4], [.35, 22.4], [-.1, 25.4]]; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), q = add(new THREE.BoxGeometry(.44 - Math.abs(i - 3) * .08, L + .15, .1), lit, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, s * .86); q.rotation.z = Math.atan2(a[0] - b[0], b[1] - a[1]); } for (const [x, y, r, l] of [[1.3, 16.4, -1, 2], [-1.1, 13.3, 1, 1.8], [1, 20.6, -.8, 1.6]]) { const q = add(new THREE.BoxGeometry(.2, l, .1), lit, x, y, s * .62); q.rotation.z = r; } } // 빛나는 금
  slab([[-3.7, 4.6], [3.7, 4.6], [3.9, 6.2], [2.4, 6.8], [-2.4, 6.8], [-3.9, 6.2]], 1.5, dk, 0); box(1.2, 1.2, 2.5, st, 0, 5.6, 0).rotation.z = Math.PI / 4;
  add(new THREE.CylinderGeometry(.52, .56, 10.4, 8), grip, 0, -.5); for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(.62, .62, .34, 8), i > 1 && i < 4 ? red : grip, 0, -4.6 + i * 1.6).rotation.z = .16; add(new THREE.CylinderGeometry(.6, .6, 2.6, 8), red, 0, -.6);
  add(new THREE.OctahedronGeometry(1.15), st, 0, -6.6).scale.y = 1.35; danGeo = bakeParts(g); return danGeo;
};
const danStow = m => { m.position.set(-5.2, 15.5, 6.6); m.rotation.set(Math.PI + .5, 0, 0); m.scale.setScalar(1); }; // 등에 비스듬히: 손잡이는 오른 어깨 위, 칼끝은 왼 종아리 옆
function danWear(u, ub) { const m = u.blade = new THREE.Mesh(danBlade(), heldMaterial); ub.add(m); danStow(m); }
const STEEL = '#ffe9e6', GASH = '#ff4a55', toolAge = o => (o[5] + (S.pz ? 0 : performance.now() - leftAt)) / 1000, toolBy = (key, id) => (S?.tools || []).find(o => o[3] === key && o[10] === id);
const danHand = new THREE.Group(), DAN_EYE = .36, danCuts = {}, slip = { t: -1e9, x: 0, y: 0 }; danHand.visible = false; camera.add(danHand); // danCuts: 칼자국을 그은 때(짧은 베기 동작), slip: 순식간에 옮긴 자리를 눈이 따라가는 길
const ONE_AT = 1.2, ONE_END = 1.7; // 한 칼이 나가는 때와 칼을 꽂는 때(초). rules.js의 ONE_WARN, ONE_CUT과 같다
const oneCut = () => { const o = toolBy('dan3', myId); return !!o && toolAge(o) < ONE_END; }; // 한 칼을 긋는 동안은 걸을 수 없다
function cutRun() { // 벽, 방벽, 단에 닿을 때까지 곧게 달릴 수 있는 거리. rules.js의 rush와 같은 셈
  let z = M.floor(me.x, me.y, me.z), d = 0; const rs = solids(z), c = Math.cos(yaw), n = Math.sin(yaw);
  for (let k = 10; k <= 1200; k += 10) { const x = me.x + c * k, y = me.y + n * k, f = M.floor(x, y, z); if (rs.some(r => circRect(x, y, 15, r)) || PITS.some(r => circRect(x, y, 15, r)) || Math.abs(f - z) > 12 || M.top(x, y, z) > z + 12) break; z = f; d = k; }
  return d;
}
function redLine(x0, y0, x1, y1, w, op) { // 베이는 자리 그대로인 붉은 띠. 어느 편이든 다치니 늘 빨강
  const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0), c = Math.cos(a), s = Math.sin(a), n = Math.max(1, Math.ceil(L / 90));
  for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u, f = fl0(x, y), put = (m, ox, wy, h) => { m.scale.set(L / n, 1, wy); m.position.set(x - s * ox, f + h, y + c * ox); m.rotation.y = -a; dyn.add(m); return m; };
    put(addM(unitBox, null, GASH, op), 0, w * 2, 1.4).renderOrder = 1; for (const k of [-1, 1]) put(reMesh(unitBox, rimMat[1]), k * w, 1.8, 1.9).renderOrder = 2; }
}
function danSeen({ t, v, z = 0 }, now) {
  if (t === 'parry') { const [id, x, y, bx, by] = v, a = Math.atan2(by - y, bx - x), p = { x: x + Math.cos(a) * 16, y: y + Math.sin(a) * 16, h: z - fl0(x, y) + 27 }; at('dparry', p, 1300, 1, { rate: jit() });
    emit('spark', 20, { ...p, v: 210, up: [-30, 170], life: [.15, .4], s: [2.4, 1], c: [STEEL, '#ffb27a', GASH], g: 460, st: 1.1 }); emit('star', 1, { ...p, life: [.1, .14], s: [34, 12], c: [STEEL] }); emit('shard', 4, { ...p, v: 70, up: [10, 70], life: [.4, .7], s: [2.2, 1.6], c: ['#ffd27a'], g: 420, spin: 12 }); if (id === myId) shake = Math.max(shake, .18); return; }
  if (t === 'slit') { const [x, y, a, id] = v, h = z - fl0(x, y) + 24, c = -Math.sin(a), s = Math.cos(a); at('dslit', { x, y }, 1300); beam([x - c * 40, z + 10, y - s * 40], [x + c * 40, z + 42, y + s * 40], 9, GASH, .28, { w1: 1 }); emit('spark', 22, { x, y, h, v: 180, up: [-20, 160], life: [.2, .5], s: [2.4, 1], c: [GASH, STEEL], g: 380, st: 1 }); if (id === myId) shake = Math.max(shake, .6); return; }
  if (t === 'dash') { const [id, x, y, tx, ty] = v, q = others.get(id), h = z + 11; M.ref = z; const f = M.floor(tx, ty, z); at('ddash', { x: tx, y: ty }, 1600);
    if (id === myId) { Object.assign(slip, { t: now, x: x - tx, y: y - ty }); me.x = tx; me.y = ty; me.rope = null; me.wvx = me.wvy = me.vz = 0; me.z = f; } else if (q) Object.assign(q, { x: tx, y: ty, z: f, tx, ty, tz: f });
    for (const [o, w, c, l] of [[0, 15, GASH, .42], [6, 5, STEEL, .3], [-7, 4, '#ff9aa0', .36]]) if (id !== myId) beam([x, h + o, y], [tx, h + o, ty], w, c, l, { w1: 1 }); const L = Math.hypot(tx - x, ty - y); for (let i = 0; i < L / 14; i++) { const u = i * 14 / L; emit(i % 2 ? 'spark' : 'puff', 1, { x: x + (tx - x) * u, y: y + (ty - y) * u, h: i % 2 ? 24 : 4, hr: i % 2 ? 16 : 2, r: 8, v: 50, up: [6, 60], life: [.3, .6], s: i % 2 ? [2.6, 1] : [8, 20], c: i % 2 ? [GASH, STEEL] : ['#3a3034', '#6a5a5c'], a: i % 2 ? 1 : .45, dl: u * .1 }); } return; }
  const [id, x, y, tx, ty, ...hit] = v, L = Math.hypot(tx - x, ty - y) || 1, c = (tx - x) / L, s = (ty - y) / L, f = z; at('dsheath', { x: (x + tx) / 2, y: (y + ty) / 2 }, 2000, 1); shake = Math.max(shake, hit.includes(myId) ? 1 : .3); // 칼을 꽂는 순간: 그은 선이 한꺼번에 갈라진다
  for (let i = 0; i < Math.ceil(L / 34); i++) { const u = Math.min(L, i * 34 + 10), k = i % 2 ? 1 : -1, px = x + c * u, py = y + s * u, w = 25; if (Math.hypot(px - me.x, py - me.y) > 34) beam([px - s * w * k - c * 9, f + 3, py + c * w * k - s * 9], [px + s * w * k + c * 9, f + 58, py - c * w * k + s * 9], 7, i % 3 ? GASH : STEEL, .4, { w1: .6, dl: u / L * .09 }); emit('shard', 3, { x: px, y: py, h: 6, hr: 34, r: 20, v: 110, up: [40, 190], life: [.4, .8], s: [4.4, 1.4], c: ['#2a2024', GASH, STEEL], g: 460, spin: 9, dl: u / L * .09 }); }
  beam([x, f + 9, y], [tx, f + 9, ty], 13, '#ffb3b0', .3, { w1: 1 }); for (const k of hit) { const q = k === myId ? null : others.get(k); if (q && q.vis && !q.covered) emit('star', 2, { x: q.x, y: q.y, h: q.z - fl0(q.x, q.y) + 24, life: [.18, .3], s: [60, 14], c: [STEEL, GASH] }); }
}
function bladeAct(id, now) { // 지금 칼을 뽑아 든 동작 [종류, 지난 초]
  const one = toolBy('dan3', id); if (one) return ['one', toolAge(one)]; const q = toolBy('dan0', id); if (q && toolAge(q) < 1.5) return ['cut', toolAge(q)];
  const t = (now - (danCuts[id] ?? -1e9)) / 1000; return t < .4 ? ['slit', t] : null;
}
function bladePose(k, t, fp) { // [x, 높이, z, 돌림 x, y, z]. fp는 내 눈앞(카메라 기준)
  const at = (a, b, u) => { const e = sstep(0, 1, u); return a.map((v, i) => v + (b[i] - v) * e); }, s = Math.sin(t * 12.5);
  if (fp) { if (k === 'cut') return [s * 1.7, -2.7 + .5 * Math.abs(s), -8, -.35, 0, -s * 1.15]; if (k === 'slit') return at([-2.6, -3, -8, -.5, 0, .9], [2.4, -2.2, -8, -.7, 0, -1.7], t / .16); const back = [3.1, -3.1 + .04 * Math.sin(t * 60), -7.4, .25, .5, -1.15], cut = [-2.2, -2.1, -8, -.3, 0, 1.45], plant = [1.7, -.1, -9, -.12, .3, Math.PI - .12]; return t < ONE_AT ? at([2, -6, -7, 0, 0, -.2], back, t / .3) : t < ONE_END ? at(back, cut, (t - ONE_AT) / .1) : at([1.7, 2.6, -9, -.12, .3, Math.PI - .12], plant, (t - ONE_END) / .07); }
  if (k === 'cut') return [11, 6, s * 3, s * 1.55, 0, -.32]; if (k === 'slit') return at([9, 9, -4, -1.5, 0, -.5], [10, 6, 4, 1.7, 0, -1.2], t / .16);
  const back = [1, 3, 7, -.25, 0, 2 + .02 * Math.sin(t * 60)], cut = [12, 7, -4, .2, 0, -1.55]; return t < ONE_AT ? at([3, 10, 7, 0, 0, .3], back, t / .3) : t < ONE_END ? at(back, cut, (t - ONE_AT) / .1) : at([11, 26, 0, 0, 0, Math.PI], [11, 13.5, 0, 0, 0, Math.PI], (t - ONE_END) / .07);
}
const setBlade = (m, p, s = 1) => { m.position.set(p[0], p[1], p[2]); m.rotation.set(p[3], p[4], p[5]); m.scale.setScalar(s); };
function danGrip() { // 내 눈앞의 칼과 그 손잡이를 두 손으로 쥔 팔. 처음 뽑을 때 한 번 만든다
  const blade = new THREE.Mesh(danBlade(), heldMaterial), V = (...a) => new THREE.Vector3(...a), tris = new THREE.CylinderGeometry(.6 * DAN_EYE, .6 * DAN_EYE, 11 * DAN_EYE, 10).toNonIndexed().attributes.position.array, f = [.7, 0, -.7], n = [-.7, 0, -.7]; blade.scale.setScalar(DAN_EYE); danHand.add(blade);
  danHand.userData.hands = [1, -1].map(m => { const h = HANDS(SUIT.dan, HAND), y = (m > 0 ? -2.9 : 2.5) * DAN_EYE; h.root.scale.x = m; danHand.add(h.root); return Object.assign(h, { m, at: V(), turn: new THREE.Quaternion(), hold: HANDS.fit(tris, { p: V(-1, y, .3), q: KITH.fx.face(V(...f), V(...n)), elbow: V(-3, y - 3, 4), curl: fingers([0, 0, 0], G_THUMB), size: HAND, wrap: 1 }) }); }); // m: 1 왼손(손잡이 끝), -1 오른손(날 바로 아래). 오른손은 왼손을 거울에 비춘 것
  danHand.traverse(o => { o.renderOrder = -3; o.frustumCulled = false; });
}
function danEye(p) { if (!danHand.children[0]) danGrip(); setBlade(danHand, p); danHand.updateMatrix(); for (const h of danHand.userData.hands) { const e = h.elbow ||= new THREE.Vector3(); const down = Math.abs(p[5]) > 2; e.set(-h.m * (down ? 5 : 4.4) + p[0] * .3, down ? -6 : -8.5, down ? -2 : 1.5).applyMatrix4(EYE_M.copy(danHand.matrix).invert()); e.x *= h.m;
  EYE_Q.setFromAxisAngle(EYE_Y, Math.atan2(e.x, e.z) + Math.PI / 4); h.pose({ p: h.at.copy(h.hold.p).applyQuaternion(EYE_Q), q: h.turn.copy(EYE_Q).multiply(h.hold.q), elbow: e, curl: h.hold.curl }); } } // 팔꿈치는 몸에 붙어 있고, 주먹은 손잡이를 축으로 돌아 팔이 꺾이지 않는다
const EYE_M = new THREE.Matrix4(), EYE_Q = new THREE.Quaternion(), EYE_Y = new THREE.Vector3(0, 1, 0), swishGeo = new THREE.RingGeometry(.62, 1, 26, 1, -.2, 2.1);
function danFrame(now) {
  if (wield() === 'dan' && !danHand.children[0]) danGrip(); // 싸우는 중에 처음 만들면 끊기니 미리
  for (const [id, g] of models) { const u = g.userData; if (!u.blade) continue; const act = bladeAct(id, now); if (act) { setBlade(u.blade, bladePose(...act)); u.gun.visible = false; } else if (u.drawn) { danStow(u.blade); u.gun.visible = true; } u.drawn = !!act; }
  const eye = S.my?.al ? myId : eyeId, act = (S.my?.al ? wield() : others.get(eye)?.c) === 'dan' ? bladeAct(eye, now) : null; if (danHand.visible = !!act) danEye(bladePose(...act, 1));
  if (act?.[0] === 'one' && act[1] < ONE_AT && Math.random() < .5) shake = Math.max(shake, .1 * act[1]);
}
function danText() { // 내 눈앞의 안내 [글, 밝기]
  const id = myId, q = toolBy('dan0', id), one = toolBy('dan3', id), warn = one ? null : (S.tools || []).find(o => { if (o[3] !== 'dan3' || toolAge(o) > ONE_END || o[10] === id || Math.abs((o[9] || 0) - me.z) > 60) return false; const dx = o[6][0] - o[0], dy = o[6][1] - o[1], n = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((me.x - o[0]) * dx + (me.y - o[1]) * dy) / n)); return Math.hypot(me.x - o[0] - dx * u, me.y - o[1] - dy * u) < 26; });
  if (warn) return `붉은 선 밖으로! ${Math.max(0, ONE_END - toolAge(warn)).toFixed(1)}초`; if (q && toolAge(q) < 1.5) return `총알 베기 ${(1.5 - toolAge(q)).toFixed(1)}초 · 앞쪽 총알만 벱니다`; if (one && toolAge(one) < ONE_AT) return `한 칼 ${(ONE_AT - toolAge(one)).toFixed(1)}초`;
}
