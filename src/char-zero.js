// ---- 제로 ----
const newSmz = () => { const m = newSmk(); m.uniforms.time = { value: 0 }; return m; }; // 멈춘 연막은 제 시계를 따로 가진다: 멈춘 3초 동안 겉면의 구름도 멈춘다
const zeroArc = new THREE.TorusGeometry(1, .026, 4, 3, TAU / 3 - .3).rotateX(P2), hungRing = new THREE.TorusGeometry(8, 1.1, 4, 14).rotateY(P2), hungs = []; let zeroClock = {}, zeroOpen = null; // hungs: 멈춰 있는 총알
const IVORY = '#fff0d4', CORAL = '#ff8f78';
function iceAt(dx, dy, slope) { // 내가 쏘는 탄이 멈춘 연막 겉면에 닿는 수평 거리. rules.js의 hang과 같은 셈
  const n = Math.hypot(1, slope), wait = S.pz ? 0 : performance.now() - leftAt; let best = Infinity;
  for (const [x, y, r, z = 0, , , hold] of S.sm) { if (!(hold > wait)) continue;
    const f = [me.x - x, me.y - y, eye() - 16 - z], b = (f[0] * dx + f[1] * dy + f[2] * slope) / n, c = f[0] ** 2 + f[1] ** 2 + f[2] ** 2 - r * r, t = c <= 0 ? 24 : b * b >= c ? -b - Math.sqrt(b * b - c) : -1; if (t >= 0) best = Math.min(best, t / n); }
  for (const o of [S.tide, seaPool()]) if (o && o[3] !== S.my.t && o[4] <= wait) { const fx = me.x - o[0], fy = me.y - o[1], b = fx * dx + fy * dy, d = b * b - fx * fx - fy * fy + o[2] * o[2]; if (d > 0) { const a = Math.max(0, -b - Math.sqrt(d)) + (o === S.tide ? 260 : 200), h = eye() + slope * a / 2 - o[6]; if (a < -b + Math.sqrt(d) && h < 80 && h > -10) best = Math.min(best, a); } } // 상대의 만조: 물속에서는 13m까지만(맵의 밀물은 10m). rules.js의 tideCut과 같은 셈
  return best;
}
const swaps = []; // 자리를 바꾸려고 이어진 두 사람 { a, b, t }
const manOf = id => id === myId ? S.my?.al ? me : null : others.get(id);
function swapAim(far = 600) { // rules.js의 swapMark와 같은 셈: 바라보는 쪽 앞에서 겨눈 선에 가장 가까운 적. 없으면 스킬을 아낀다
  const dx = Math.cos(yaw), dy = Math.sin(yaw), ok = [...others.values()].some(q => { const x = q.x - me.x, y = q.y - me.y; return q.t !== S.my.t && q.vis && Math.hypot(x, y) < far && x * dx + y * dy > 0 && Math.abs(y * dx - x * dy) < 60 && !blocked(me, q); });
  if (!ok) note(`${far / 20}m 안에 겨눈 적이 없습니다`); return ok;
}
function swapSeen([how, a, b, ...p], now) {
  const i = swaps.findIndex(o => o.a === a && o.b === b), A = { x: p[0], y: p[1], z: p[2] }, B = { x: p[3], y: p[4], z: p[5] }, mid = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }, mine = a === myId || b === myId, H = q => q.z - fl0(q.x, q.y);
  if (!how) { swaps.push({ a, b, t: now }); if (mine) play('zlink', 1); else at('zlink', A, 1000, .8); return; }
  if (i >= 0) swaps.splice(i, 1);
  if (how === 2) { if (mine) play('zcut', 1); else at('zcut', mid, 900, .7); if (a === myId) note('줄이 끊겨 자리를 바꾸지 못했습니다'); else if (b === myId) note('줄을 끊었습니다');
    emit('shard', 14, { ...mid, h: 14 + (H(A) + H(B)) / 2, hr: 8, r: 20, v: 120, up: [10, 90], life: [.3, .6], s: [4, 1.6], c: [IVORY, CORAL], g: 420, spin: 8 }); return; }
  for (const [id, to] of [[a, B], [b, A]]) { const q = others.get(id); if (q) Object.assign(q, { x: to.x, y: to.y, z: to.z, tx: to.x, ty: to.y, tz: to.z }); if (id === myId) { me.x = to.x; me.y = to.y; me.rope = null; if (M.boxes) { me.z = to.z; me.vz = 0; } } } // 걸어가는 것처럼 미끄러지지 않게 바로 옮긴다. 나도 서버의 자리(fix)가 오기 전에 옮겨야 상대 몸이 눈앞을 가리지 않는다
  if (mine) { play('zswap', 1); me.swapT = now; shake = Math.max(shake, .5); } else { at('zswap', A, 1300, .8); at('zswap', B, 1300, .8); }
  beam([A.x, A.z + 20, A.y], [B.x, B.z + 20, B.y], 9, IVORY, .4, { w1: .6 });
  for (const q of [A, B]) { emit('shard', 26, { x: q.x, y: q.y, h: H(q) + 2, hr: 44, r: 13, edge: 1, v: 70, up: [20, 120], life: [.45, .9], s: [6, 1.8], c: [IVORY, '#ffffff', CORAL], spin: 6, w: .6 }); emit('ring', 2, { x: q.x, y: q.y, h: H(q) + 3, life: [.35, .5], s: [10, 60], c: [IVORY] }); }
}
function swapDraw(now, dt) { // 두 사람을 잇는 줄과 발밑의 끊긴 고리. 고리가 다 오므라들면 바뀐다
  for (let i = swaps.length - 1; i >= 0; i--) { const o = swaps[i], k = (now - o.t) / 1000, a = manOf(o.a), b = manOf(o.b); if (k > 1.6 || !a || !b) { swaps.splice(i, 1); continue; }
    const u = Math.min(1, k), za = a.z || 0, zb = b.z || 0, L = Math.hypot(b.x - a.x, b.y - a.y, zb - za) || 1, cut = Math.min(.4, 70 / L), s0 = o.a === myId ? cut : 0, s1 = o.b === myId ? 1 - cut : 1, mid = (s0 + s1) / 2; // 내 눈앞에서는 줄이 화면을 가리지 않게 조금 떨어져서 시작한다
    for (const [w, c, al] of [[1.1, '#ffffff', .9], [4.5 - 2.5 * u, u > .7 ? CORAL : IVORY, .3 + .25 * Math.sin(now / 40)]]) { const m = addM(unitBox, null, c, al); m.scale.set(L * (s1 - s0), w, w); m.position.set(a.x + (b.x - a.x) * mid, za + (zb - za) * mid + 15, a.y + (b.y - a.y) * mid); m.rotation.set(0, -Math.atan2(b.y - a.y, b.x - a.x), Math.asin((zb - za) / L), 'YXZ'); dyn.add(m); }
    for (const [q, z, d] of [[a, za, 1], [b, zb, -1]]) prop('octa', q.x, z + 3, q.y, d * k * 5, 1.9 - 1.1 * u);
    for (let n = rate(34 + 40 * u, dt); n > 0; n--) { const f = Math.random(), side = Math.random() < .5; emit('shard', 1, { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, h: za + (zb - za) * f + 15 - fl0(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f), hr: 4, vx: (b.x - a.x) * (side ? .5 : -.5), vy: (b.y - a.y) * (side ? .5 : -.5), life: [.25, .4], s: [3, 1], c: [side ? IVORY : CORAL], spin: 8 }); } }
}
function zeroSeen({ t, v, z }, now) {
  if (t === 'swp') return swapSeen(v, now);
  if (t === 'hung') { const [x, y, h, a, k, team, sx, sy] = v; hungs.push({ x, y, h, a, k, team, key: sx + ',' + sy, next: 0 }); at('zhang', { x, y }, 1000, .8, { rate: .9 + Math.min(16, hungs.length) * .045 }); emit('ring', 1, { x, y, h: h - fl0(x, y), life: [.3, .35], s: [3, 17], c: [foeOf(team) ? CORAL : IVORY] }); return; }
  if (t === 'thaw') { const key = v[0] + ',' + v[1]; let n = 0;
    for (let i = hungs.length - 1; i >= 0; i--) { const b = hungs[i]; if (b.key !== key) continue; hungs.splice(i, 1); n++;
      const dx = Math.cos(b.a), dy = Math.sin(b.a); let d = b.k < 0 ? Math.min(900, -b.h / b.k) : 900; for (const r of WALLS) d = Math.min(d, rayRect(b.x, b.y, dx, dy, r)); for (const q of BOXES || []) d = Math.min(d, rayBox(b.x, b.y, b.h, dx, dy, b.k, q));
      const e = [b.x + dx * d, b.h + b.k * d, b.y + dy * d], c = foeOf(b.team) ? CORAL : IVORY; beam([b.x, b.h, b.y], e, 3.4, c, .34, { w1: 1 }); emit('star', 1, { x: b.x, y: b.y, h: b.h - fl0(b.x, b.y), life: [.12, .16], s: [26, 8], c: ['#ffffff'] }); if (d < 900) emit('spark', 4, { x: e[0], y: e[2], h: e[1] - fl0(e[0], e[2]), v: 170, up: [20, 160], life: [.15, .3], s: [1.6, .7], c: [c, '#ffffff'], g: 500, st: 1 }); }
    const p = { x: v[0], y: v[1] }; at('zthaw', p, 1500, n ? 1 : .5); emit('shard', 8 + n, { ...p, h: 12, hr: 60, r: v[2], edge: 1, v: 120, up: [10, 120], life: [.5, .9], s: [4, 2.4], c: [IVORY, '#cdb593', CORAL], g: 260, spin: 8 }); return; }
  const [x, y, sum, id] = v, mine = id === myId, h = z - fl0(x, y); if (mine) { play(sum ? 'zpay' : 'zfree', 1); if (!sum && me.oweT > now - 3200) note('밀린 피해가 사라졌습니다'); } else at(sum ? 'zpay' : 'zfree', { x, y }, 900, .8); // 밀린 3초가 끝났다
  emit(sum ? 'shard' : 'star', sum ? 16 : 10, { x, y, h: h + 8, hr: 28, r: 14, edge: 1, v: sum ? 130 : 20, up: sum ? [20, 150] : [20, 60], life: [.4, .8], s: [5, 2], c: sum ? [CORAL, '#ffd9cc', IVORY] : [IVORY, '#ffffff'], g: sum ? 380 : 0, spin: 8 });
}
function zeroSmoke(m, x, y, r, z, hold, dt, now) { // 멈춘 동안은 끊긴 고리 세 조각이 둘레에 떠 있고, 1초에 하나씩 사라진다. 다 사라지면 총알이 풀린다
  const c = zeroClock[x + ',' + y] ||= { t: 0 }, left = Math.max(0, hold - (S.pz ? 0 : now - leftAt)); if (!left) c.t += dt; m.material.uniforms.time.value = c.t; if (!left) return;
  for (let i = Math.ceil(left / 1000); i-- > 0;) { const k = left / 1000 - i, a = reMesh(zeroArc, gmat(k < .3 ? CORAL : IVORY)); a.scale.setScalar(r + 7 + (k < .3 ? (1 - k / .3) * 14 : 0)); a.position.set(x, z + 44, y); a.rotation.set(.32, i * TAU / 3 + .4, .12); dyn.add(a); }
}
const edgeGeo = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0); { const p = edgeGeo.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const k = p.getY(i) > .5 ? 0 : 1; c.push(k, k, k); } edgeGeo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); }
const openLine = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false }), openEdge = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, vertexColors: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
function zeroFrame(now, dt) {
  for (const b of hungs) b.k1 = Math.min(1, Math.max(.12, Math.hypot(b.x - camera.position.x, b.y - camera.position.z) / 170)); // 코앞에 멈춘 총알이 화면을 가리지 않게
  for (const b of hungs) for (const [geo, c, w, h] of [[unitBox, '#2a2522', 15, 4.4], [hungRing, foeOf(b.team) ? '#ff4d5e' : '#3f9bff', 1, 1]]) { const m = addM(geo, null, c, 1); const o = 9 * b.k1; m.scale.set(w, h, h).multiplyScalar(b.k1); m.position.set(b.x - Math.cos(b.a) * o, b.h - b.k * o, b.y - Math.sin(b.a) * o); m.rotation.set(0, -b.a, Math.atan(b.k), 'YXZ'); dyn.add(m); } // 밝은 연막 위에서도 보이게 짙은 총알에 편 색 고리를 두른다
  for (const b of hungs) if (now >= b.next) { // 멈춘 총알: 어디로 날아갈지 앞길이 가늘게 보인다
    b.next = now + 230; const dx = Math.cos(b.a), dy = Math.sin(b.a), at = d => [b.x + dx * d, b.h + b.k * d, b.y + dy * d], c = foeOf(b.team) ? CORAL : IVORY, d = b.k < 0 ? Math.min(420, -b.h / b.k) : 420;
    beam(at(-16 * b.k1), at(3), 6 * b.k1, c, .46, { w1: 6 * b.k1, a: .7 }); beam(at(0), at(d), 1.5 * b.k1, c, .46, { w1: 1.5, a: .75 }); }
  swapDraw(now, dt); if (hungs.length && !S.sm.some(o => o[6] > 0)) hungs.length = 0; if (!S.sm.length) zeroClock = {};
  const o = S.open, key = o && o.slice(0, 4).join(); // ---- 모두 열림 ----
  if (zeroOpen && zeroOpen.key !== key) { // 벽이 돌아왔다
    const w = zeroOpen; zeroOpen = null; scene.remove(w.lines, w.edge); w.lines.dispose(); w.edge.dispose(); const p = { x: w.x, y: w.y };
    if (w.on) { at('zshut', p, 1700); shake = Math.max(shake, Math.max(0, 1 - Math.hypot(me.x - w.x, me.y - w.y) / 700)); for (const [x, y, a, b] of w.gone) emit('puff', Math.min(7, 2 + (a + b) / 90), { x: x + a / 2, y: y + b / 2, h: 4, r: Math.max(a, b) * .6, v: 60, up: [6, 30], life: [.5, 1], s: [10, 28], c: ['#d9c9ae', '#a8977f'], a: .5, dr: 2 }); }
  }
  if (!o) return; const [x0, y0, x1, y1, on] = o, left = Math.max(0, o[5] - (S.pz ? 0 : now - leftAt)) / 1000;
  if (!zeroOpen) { // 경고: 열릴 벽의 테두리와 네모난 경계를 만들어 둔다
    const brk = M.brk[S.lv?.[0]], hole = (r, lo, hi) => { const a = Math.max(r[0], x0), b = Math.max(r[1], y0), w = Math.min(r[0] + r[2], x1) - a, h = Math.min(r[1] + r[3], y1) - b; return w > 0 && h > 0 ? [[a, b, w, h, lo, hi]] : []; };
    const gone = M.walls.slice(4).filter(w => w !== brk).flatMap(w => hole(w, 0, WALLH)).concat((M.boxes || []).filter(b => b[6] === 'wall').flatMap(b => hole(b, b[4], b[5]))), T = 1.3, bars = [];
    for (const [x, y, w, h, lo, hi] of gone) { for (const px of [x, x + w]) for (const py of [y, y + h]) bars.push([px, (lo + hi) / 2, py, T, hi - lo, T]); for (const f of [lo + .8, hi - .8]) { for (const py of [y, y + h]) bars.push([x + w / 2, f, py, w, T, T]); for (const px of [x, x + w]) bars.push([px, f, y + h / 2, T, T, h]); } }
    const lines = new THREE.InstancedMesh(unitBox, openLine, Math.max(1, bars.length)), edge = new THREE.InstancedMesh(edgeGeo, openEdge, M.boxes ? 8 : 4), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    lines.count = bars.length; bars.forEach(([x, h, y, a, b, c], i) => lines.setMatrixAt(i, m.compose(new THREE.Vector3(x, h, y), q, new THREE.Vector3(a, b, c)))); const X = (x0 + x1) / 2, Y = (y0 + y1) / 2, R = (x1 - x0) / 2;
    for (let i = 0; i < edge.count; i++) { const a = i % 4 * P2; edge.setMatrixAt(i, m.compose(new THREE.Vector3(X + Math.cos(a) * R, i > 3 ? 76 : 0, Y + Math.sin(a) * R), q.setFromAxisAngle(up, P2 - a), new THREE.Vector3(R * 2, 26, 1))); }
    lines.frustumCulled = edge.frustumCulled = false; lines.renderOrder = edge.renderOrder = 3; scene.add(lines, edge); zeroOpen = { key, lines, edge, gone, x: X, y: Y, on: 0 };
  }
  const w = zeroOpen; if (on && !w.on) { w.on = 1; for (const [x, y, a, b, lo, hi] of w.gone) for (let i = Math.min(leanEffects ? 8 : 18, 3 + (a + b) / 24); i > 0; i--) { const u = Math.random(), e = Math.random() < a / (a + b); emit('shard', 1, { x: x + (e ? u * a : Math.random() < .5 ? 0 : a), y: y + (e ? (Math.random() < .5 ? 0 : b) : u * b), h: lo - fl0(x, y), hr: hi - lo, up: [30, 110], life: [.5, 1.1], s: [6, 2], c: [IVORY, '#fff8ea', '#3a332c'], spin: 6, w: .6, er: 0 }); } } // 벽이 마름모 조각으로 흩어진다
  const last = on && left < 1; if (last && !w.last) { w.last = 1; at('zlast', { x: w.x, y: w.y }, 1500); } // 닫히기 1초 전에도 자물쇠 소리
  const beat = last ? .5 + .5 * Math.sin(now / 45) : 1; openLine.color.set(last ? CORAL : IVORY); openEdge.color.set(last ? CORAL : '#ffdfb0'); openLine.opacity = on ? .4 + .5 * beat * (last ? 1 : .7) : .25 + .65 * (1 - left) * (.6 + .4 * Math.sin(now / 60)); openEdge.opacity = on ? .2 * beat + .1 : .5 * (1 - left);
}
