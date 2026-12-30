// ---- 심지 ----
const HOLE_D = 80, HOLE_UP = 1000, SOIL = ['#6b4a2e', '#8a6a48', '#3a281a'], digs = {}, runs = []; let gripT = 0, holeOn = 0; // HOLE_D, HOLE_UP은 rules.js와 같다. runs: 땅굴을 지나는 사람들 { a, b, t }
const burrowed = id => (S.tun || []).includes(id), dug = (id, fl) => digs[id] = !!(fl & FL.dive) && (burrowed(id) || !!digs[id]); // 땅굴 속(숨비의 잠수와 같은 상태를 쓴다)
const pressed = q => (S.tools || []).some(([x, y, r, key, , , , , , z]) => key === 'sumbi2' && Math.hypot(q.x - x, q.y - y) < r && M.same(q.z, z)); // 깊은 수압 안에 있는가
const nearMouth = () => !me.cr && !burrowed(myId) && (S.tools || []).some(([x, y, r, key, , , to, , , z]) => key === 'simji0' && M.same(me.z, z) && [[x, y], to].some(p => Math.hypot(me.x - p[0], me.y - p[1]) < r));
function holeSync() { if (!M) return; const o = S.hole, w = now0(); M.hole = o && o[4] <= w && w < o[5] ? [o[0], o[1], o[2], HOLE_D * Math.min(1, (o[5] - w) / HOLE_UP)] : null; } // rules.js의 holeSet과 같은 셈
function sinkOk() { if (S.hole) return void note('이미 꺼진 땅이 있습니다'); const p = aimPt(420); return !!M.holeAt(M, WALLS, p.x, p.y) || void note('이 근처에는 꺼질 만큼 넓은 땅이 없습니다'); }
function soilEnd(dx, dy, slope) { // 총알이 땅에 닿는 거리. 꺼진 땅이면 흙벽이나 그 바닥까지
  const e = eye(), g = slope < 0 && e > 0 ? -e / slope : 1e9, h = M.hole; if (!h) return g;
  const fx = me.x - h[0], fy = me.y - h[1], b = fx * dx + fy * dy, q = b * b - fx * fx - fy * fy + h[2] * h[2]; if (q <= 0) return g;
  const near = -b - Math.sqrt(q), far = Math.sqrt(q) - b; if (far <= 0 || (e > 0 ? g < near || g > far : e + slope * far > 0)) return g;
  return Math.min(far, slope < 0 ? (-h[3] - e) / slope : 1e9);
}
let pitArt; const pitTex = () => pitArt ||= [cvTex(1024, (c, n) => { // 흙벽: 층층이 다른 흙, 박힌 돌, 분필로 센 자국
  const q = (a, b = 0) => b + Math.random() * (a - b); [['#7d7468', 0, .07], ['#4a3422', .07, .1], ['#7a5636', .1, .36], ['#5e3f26', .36, .62], ['#432c1a', .62, .86], ['#2a1a0f', .86, 1]].forEach(([col, a, b]) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, b * n + 6); for (let x = 0; x <= n; x += 16) c.lineTo(x, a * n + (a ? 10 * Math.sin(x * TAU / n * 3 + a * 9) : 0)); c.lineTo(n, n); c.lineTo(0, n); c.fill(); });
  for (let i = 0; i < 900; i++) { c.fillStyle = ['#ffffff10', '#00000026', '#a5835a40'][i % 3]; c.fillRect(q(n), q(n, n * .08), q(26, 4), q(5, 2)); }
  for (let i = 0; i < 70; i++) { const x = q(n), y = q(n * .95, n * .14), r = q(20, 6); c.fillStyle = '#1a0f0880'; c.beginPath(); c.ellipse(x + 2, y + 4, r * 1.2, r * .8, q(1), 0, TAU); c.fill(); c.fillStyle = ['#8d8478', '#6f675c', '#a08a6a'][i % 3]; c.beginPath(); c.ellipse(x, y, r * 1.2, r * .75, q(1), 0, TAU); c.fill(); }
  c.strokeStyle = '#f4ead8b0'; c.lineWidth = 5; for (let k = 0; k < 7; k++) { const x = 40 + k * 146, y = n * q(.6, .44); for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x + i * 12, y); c.lineTo(x + i * 12 - 3, y + 52); c.stroke(); } c.beginPath(); c.moveTo(x - 10, y + 40); c.lineTo(x + 48, y + 12); c.stroke(); }
}, true), cvTex(512, (c, n) => { // 꺼진 바닥: 흙 위에 흩어진 포석 조각
  const q = (a, b = 0) => b + Math.random() * (a - b); c.fillStyle = '#5a3e26'; c.fillRect(0, 0, n, n); for (let i = 0; i < 700; i++) { c.fillStyle = ['#ffffff0c', '#00000024', '#a5835a36'][i % 3]; c.beginPath(); c.arc(q(n), q(n), q(16, 3), 0, TAU); c.fill(); }
  for (let i = 0; i < 34; i++) { c.save(); c.translate(q(n), q(n)); c.rotate(q(TAU)); const w = q(34, 14), h = q(26, 10); c.fillStyle = '#1a0f0888'; c.fillRect(-w + 4, -h + 6, w * 2, h * 2); c.fillStyle = ['#8d8478', '#7a7266', '#a39a8c'][i % 3]; c.beginPath(); c.moveTo(-w, -h * .7); c.lineTo(-w * .2, -h); c.lineTo(w, -h * .5); c.lineTo(w * .8, h); c.lineTo(-w * .7, h * .8); c.fill(); c.restore(); }
  const g = c.createRadialGradient(n / 2, n / 2, n * .22, n / 2, n / 2, n * .5); g.addColorStop(0, '#1a0f0800'); g.addColorStop(1, '#140b05c0'); c.fillStyle = g; c.fillRect(0, 0, n, n); })];
function pitSync() { // 꺼진 동안만 맵 바닥에 진짜 구멍을 뚫고 흙벽과 바닥을 세운다
  const ud = mapGroup.userData, h = M.hole, g = ud.ground, key = h && h.slice(0, 3).join(); if (!g) return;
  if (ud.pit && ud.pit.key !== key) { g.geometry.dispose(); g.geometry = ud.pit.flat; for (const m of ud.pit.own) { mapGroup.remove(m); m.geometry.dispose(); m.material.dispose(); } for (const [m, i, old] of ud.pit.off) { m.setMatrixAt(i, old); m.instanceMatrix.needsUpdate = true; } for (const m of ud.pit.hid) m.visible = true; ud.isle?.ocean.material.uniforms.pit.value.set(0, 0, 0); ud.pit = null; }
  if (!h) return; const [x, y, r, d] = h;
  if (!ud.pit) { const geo = WELL.ground(M, h), [soil, base] = pitTex(); soil.repeat.x = 4; const own = [[new THREE.CylinderGeometry(r, r, HOLE_D, 48, 1, true).translate(0, -HOLE_D / 2, 0), new THREE.MeshBasicMaterial({ map: soil, side: THREE.BackSide })], [new THREE.CircleGeometry(r, 48).rotateX(-P2), new THREE.MeshBasicMaterial({ map: base })]].map(a => { const m = new THREE.Mesh(...a); m.position.set(x, 0, y); mapGroup.add(m); return m; }), off = [], hid = [], box = new THREE.Box3(), at = new THREE.Matrix4();
    mapGroup.traverse(m => { if (m.isInstancedMesh) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, at); const e = at.elements; if (e[13] < 6 && Math.hypot(e[12] - x, e[14] - y) < r + 20) { off.push([m, i, at.clone()]); m.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); m.instanceMatrix.needsUpdate = true; } } }); // 바닥에 깔린 그림이 허공에 뜨지 않게
    mapGroup.traverse(m => { if (m === g || !m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || !m.visible || own.includes(m)) return; box.setFromObject(m); if (box.max.y < 4 && box.min.y > -HOLE_D && box.max.x - box.min.x < M.W && box.max.x > x - r && box.min.x < x + r && box.max.z > y - r && box.min.z < y + r) { m.visible = false; hid.push(m); } });
    geo.setAttribute('uv1', geo.attributes.uv); ud.pit = { key, flat: g.geometry, own, off, hid }; g.geometry = geo; }
  ud.pit.own[1].position.y = -d; ud.isle?.ocean.material.uniforms.pit.value.set(x, y, r); // 구덩이가 바다보다 깊다
}
function simjiSeen({ t, v, z = 0 }, now) {
  if (t === 'roll') { const [id, team] = v, ours = S.my?.t === team, who = S.roster.find(o => o.id === id); if (id === myId) { play('mroll', 1); note('점호에 걸렸습니다. 4초간 내 위치가 보입니다'); } else if (ours) { play('mroll', .9); note(`점호: ${who?.n || '적'} 님의 위치가 드러났습니다`); } return; }
  if (t === 'hole') { const [x, y, r] = v; at('mfall', { x, y }, 2400, 1); shake = Math.max(shake, .9 * Math.max(0, 1 - Math.hypot(me.x - x, me.y - y) / 700)); M.ref = 0; const h = -fl0(x, y); // 꺼진 뒤의 바닥에서 재므로 땅 위 높이를 더한다
    emit('puff', 34, { x, y, h: h + 4, r, edge: 1, v: 60, up: [10, 60], life: [.7, 1.5], s: [18, 46], c: [SOIL[1], '#b59a78'], a: .55 }); emit('rock', 40, { x, y, h: h + 2, r: r * .9, v: 40, up: [30, 170], life: [.6, 1.1], s: [6, 4], c: ['#8d8478', SOIL[0], '#a39a8c'], g: 620, spin: 7 }); return; }
  const [out, id, x, y, tx, ty] = v, A = { x, y }, B = { x: tx, y: ty }, q = others.get(id);
  if (!out) { runs.push({ a: A, b: B, z, t: now }); at('mdig', A, 1100, 1); at('mdig', B, 1300, 1); emit('puff', 10, { ...A, h: 3, r: 12, v: 50, up: [8, 40], life: [.4, .8], s: [8, 22], c: [SOIL[1]], a: .6 }); return; }
  if (q) Object.assign(q, { x: tx, y: ty, z, tx, ty, tz: z }); if (id === myId) { me.x = tx; me.y = ty; me.rope = null; if (M.boxes) { me.z = z; me.vz = 0; } play('mup', 1); } else at('mup', B, 1400, 1);
  emit('rock', 16, { ...B, h: 3, r: 12, v: 70, up: [80, 220], life: [.4, .8], s: [4.4, 2.6], c: [SOIL[0], '#8d8478'], g: 620, spin: 8 }); emit('puff', 12, { ...B, h: 3, r: 12, v: 70, up: [10, 50], life: [.4, .9], s: [9, 26], c: [SOIL[1]], a: .6 });
}
function simjiFrame(now, dt) {
  pitSync();
  for (let i = runs.length - 1; i >= 0; i--) { const o = runs[i], k = (now - o.t) / 800; if (k >= 1) { runs.splice(i, 1); continue; } M.ref = o.z; // 지나가는 길과 나올 자리에서 흙이 들썩인다
    const p = { x: o.a.x + (o.b.x - o.a.x) * k, y: o.a.y + (o.b.y - o.a.y) * k }; emit('rock', rate(46, dt), { ...p, h: 2, r: 9, up: [40, 110], life: [.25, .5], s: [3.4, 2], c: [SOIL[0], SOIL[1]], g: 520, spin: 6 }); emit('puff', rate(26, dt), { ...p, h: 2, r: 9, up: [6, 24], life: [.4, .8], s: [6, 18], c: [SOIL[1]], a: .5 }); emit('rock', rate(60 * k, dt), { ...o.b, h: 2, r: 16, up: [50, 60 + 120 * k], life: [.3, .5], s: [3.6, 2], c: [SOIL[0], '#8d8478'], g: 560, spin: 6 }); }
  for (const [x, y, r, key, team, , to, , , z] of S.tools || []) if (key === 'simji0') { M.ref = z || 0; rim(to[0], to[1], r, team); }
  M.ref = 0; const o = S.hole; if (!o) { holeOn = 0; return; } const [x, y, r] = o, wait = Math.max(0, o[4] - now0()) / 1000, left = Math.max(0, o[5] - now0()) / 1000;
  if (wait) { if (!holeOn) { holeOn = 1; at('mcrack', { x, y }, 2000, 1); } const k = 1 - wait / 1.2; decal('simji3', x, y, r * (.35 + .65 * k), 0, .95, 1.8); disc('warn', x, y, r, '#ffb347', '#fff1d0', .85, k); emit('rock', rate(70, dt), { x, y, h: 1, r: r * .95, up: [20, 60 + 80 * k], life: [.25, .5], s: [3, 2], c: ['#8d8478', SOIL[1]], g: 420, spin: 6 }); emit('puff', rate(20, dt), { x, y, h: 2, r: r * .95, up: [6, 20], life: [.4, .8], s: [8, 20], c: [SOIL[1]], a: .4 }); }
  else if (M.hole) { holeOn = holeOn > 2 ? 3 : 2; prop('slabs', x, 0, y, 0, r / 115); if (left < 1) { if (holeOn < 3) { holeOn = 3; at('mrise', { x, y }, 2000, 1); } emit('puff', rate(40, dt), { x, y, h: 4, r: r * .95, edge: 1, up: [10, 40], life: [.4, .8], s: [10, 26], c: [SOIL[1]], a: .5 }); }
    if (!leanEffects) emit('glow', rate(9, dt), { x, y, h: 6, hr: 60, r: r * .85, up: [4, 14], life: [1, 1.8], s: [2, 1], c: ['#ffd9a0', SOIL[1]] }); }
}
function haruFrame(now, dt) {
  me.knock = 0; if (wield() === 'haru' && (!thief() || S.loot[1] === 1) && S.my.al && !SAGA && S.ph !== 'prep' && S.sk?.[1] > 0 && me.cds.E <= 0 && !knocks.some(o => o.id === myId)) { const o = knockLook(); if (o) { me.knock = o.to ? 1 : o.why; const f = M.floor(me.x, me.y, me.z); if (o.to) doorway(o.x - o.nx * .8, o.y - o.ny * .8, f, Math.atan2(o.ny, o.nx), .5 + .07 * Math.sin(now / 300), HGOLD); } } // 두드릴 수 있는 벽에만 문이 보인다. 나에게만 보인다
  for (let i = knocks.length - 1; i >= 0; i--) { const o = knocks[i], t = (now - o.t) / 1000; if (t > 1.6) { knocks.splice(i, 1); continue; } const a = Math.atan2(o.to[1] - o.y, o.to[0] - o.x), k = Math.min(1, .35 + .65 * t) * (.7 + .3 * Math.sin(now / 45)); doorway(o.x - Math.cos(a), o.y - Math.sin(a), o.z, a, k, HGOLD); doorway(o.to[0] - Math.cos(a) * 13, o.to[1] - Math.sin(a) * 13, o.to[2], a, k, HGOLD); } // 벽 양쪽에 문이 밝아진다: 나올 자리를 미리 알 수 있다
  for (const [a, b] of S.tie || []) { const p = manOf(a), q = manOf(b); if (!p || !q || (p !== me && !p.vis) || (q !== me && !q.vis)) continue; // 묶인 둘 사이의 끈. 멀어질수록 팽팽해진다
    const L = Math.hypot(q.x - p.x, q.y - p.y), sag = 12 * Math.max(0, 1 - L / TIE_FAR), za = (p.z || 0) + 6, zb = (q.z || 0) + 6, at3 = u => [p.x + (q.x - p.x) * u, za + (zb - za) * u - Math.sin(u * Math.PI) * Math.min(5, sag), p.y + (q.y - p.y) * u], n = 6;
    for (let i = 0; i < n; i++) { const A = at3(i / n), B = at3((i + 1) / n), l = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) || 1, m = addM(unitBox, null, L > TIE_FAR * .9 && Math.floor(now / 90) % 2 ? '#ffffff' : '#ff3b3b', 1); m.scale.set(l, 1.5, 1.5); m.position.set((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2); m.rotation.set(0, -Math.atan2(B[2] - A[2], B[0] - A[0]), Math.asin((B[1] - A[1]) / l), 'YXZ'); dyn.add(m); } }
  const h = S.hold; if (h && !holdOn) play('hhold', .9); if (!h && holdOn) play('htick', .9); holdOn = h ? 1 : 0; // 시계가 멈추고 다시 가는 것은 모두가 안다
  if (h) { const q = h[0] === myId ? null : manOf(h[0]); if (q?.vis) { const m = reMesh(unitBox, gmat(HGOLD)), z = q.z + 58 + (q.cz ? -8 : 0), w = Math.sin(now / 30) * .05; for (const [L, o, W] of [[26, 0, 2.2], [9, 15, 4.6]]) { const e = L === 26 ? m : reMesh(unitBox, gmat(HGOLD)); e.scale.set(1.2, L, W); e.position.set(q.x, z + o, q.y); e.rotation.set(0, Math.atan2(camera.position.x - q.x, camera.position.z - q.y) + P2, w, 'YXZ'); dyn.add(e); } } }
  const g = S.song; if (!g) { songT = 0; return; } if (!songT) { songT = 1; if (g[2] > 500) play('hsong', 1); } if (songT === 1 && g[2] <= now - leftAt) { songT = 2; play('hturn', 1); } // 노래는 맵 어디에서나 똑같이 들린다
}
