// ---- 페로 ----
const HOT = '#7ab8ff', yanks = [], jawBit = {}; // yanks: 돌아오는 중인 고철 { a, b, t }, jawBit: 맞물리는 소리를 낸 철벽
function yankSeen([x, y, h, x2, y2, h2, team], now) {
  yanks.push({ a: [x, h - 8, y], b: [x2, h2 - 8, y2], t: now }); at('fyank', { x: (x + x2) / 2, y: (y + y2) / 2 }, 1300, 1); beam([x, h, y], [x2, h2, y2], 16, foeOf(team) ? '#ff5a3a' : HOT, .4, { w1: 2 });
  emit('shard', 18, { x, y, h: 10, r: 12, edge: 1, v: 120, up: [20, 140], life: [.3, .7], s: [5, 2], c: ['#474e5c', '#39404e', HOT], g: 420, spin: 9 });
}
function jaws(t, [x, y, w, h, along], f, foe) { // 두 철벽. 처음 0.9초는 낮게 솟으며 어디가 물릴지 보여 주고, 마지막 0.25초에 맞물린다
  const len = along ? w : h, gap = along ? h : w, n = Math.max(1, Math.round(len / 75)), up = Math.min(1, t / .9) * .4 + sstep(.85, 1, t) * .6, k = sstep(.95, 1.2, t) ** 2, cx = x + w / 2, cy = y + h / 2, off = (gap / 2) * (1 - k) + 4 * k;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const u = (i + .5 - n / 2) * len / n, m = prop('jaw', along ? cx + u : cx + s * off, f + (t < 1.2 ? Math.sin(t * 90) * .5 : 0), along ? cy + s * off : cy + u, along ? (s > 0 ? Math.PI : 0) : (s > 0 ? P2 : -P2)); m.scale.set(len / n / 75, up, 1); }
  if (t > 1.2) return; const mat = rimMat[foe]; for (const s of [-1, 1]) for (const [px, py, a, b] of [[cx, y + (s > 0 ? h : 0), w, 2.4], [x + (s > 0 ? w : 0), cy, 2.4, h]]) { const m = reMesh(unitBox, mat); m.scale.set(a, 1.4, b); m.position.set(px, f + 1.6, py); m.renderOrder = 2; dyn.add(m); } // 물리는 자리 그대로인 네모
  for (let i = 0; i < 2; i++) { const m = addM(unitBox, null, HOT, .12 + .2 * t / 1.2); m.scale.set(along ? w : gap * (.5 - k * .5), .6, along ? gap * (.5 - k * .5) : h); m.position.set(along ? cx : x + (i ? w * .75 : w * .25), f + 1, along ? y + (i ? h * .75 : h * .25) : cy); m.renderOrder = 1; dyn.add(m); }
}
function plateAt(x, z, y, now) { prop('plate', x, z - 1.5, y, now / 900); }
function ferroFrame(now, dt) {
  for (let i = yanks.length - 1; i >= 0; i--) { const o = yanks[i], k = (now - o.t) / 260; if (k >= 1) { emit('spark', 22, { x: o.b[0], y: o.b[2], h: o.b[1] - fl0(o.b[0], o.b[2]), v: 190, up: [20, 170], life: [.2, .5], s: [2.4, 1], c: [HOT, '#e6f1ff'], g: 420, st: 1.2 }); yanks.splice(i, 1); continue; }
    const q = o.a.map((v, j) => v + (o.b[j] - v) * k * k); if (Math.hypot(q[0] - camera.position.x, q[2] - camera.position.z) > 30) prop('scrap', q[0], q[1] - 6, q[2], now / 60, .9); emit('shard', rate(130, dt), { x: q[0], y: q[2], h: q[1] - fl0(q[0], q[2]), hr: 10, r: 12, v: 40, life: [.2, .5], s: [5, 2], c: ['#474e5c', '#39404e', HOT], spin: 9 }); }
  const wait = S.pz ? 0 : now - leftAt;
  for (const [x, y, r, key, team, age, to, a, , z, by] of S.tools || []) { const t = (age + wait) / 1000, foe = foeOf(team), id = x + ',' + y + ',' + team; M.ref = z || 0; const f = z || 0;
    if (key === 'ferro3') { if (t < 1.5) jaws(Math.min(t, 1.2), to, f, foe); if (t < 1) jawBit[id] = 0; else if (t >= 1.18 && !jawBit[id]) { jawBit[id] = 1; at('fbite', { x, y }, 1700, 1); shake = Math.max(shake, Math.max(0, 1 - Math.hypot(me.x - x, me.y - y) / 500)); const L = to[4]; for (let i = 0; i < 26; i++) { const u = Math.random() - .5; emit(i % 2 ? 'spark' : 'shard', 1, { x: x + (L ? u * to[2] : 0), y: y + (L ? 0 : u * to[3]), h: 6, hr: 52, v: 150, up: [20, 160], life: [.3, .7], s: [3.4, 1.2], c: [HOT, '#e6f1ff', '#8d8a88'], g: 420, spin: 8 }); } } }
    if (key !== 'ferro1' || t > 1.5) continue; const late = t > 1, d = Math.max(0, 1 - t * 4), shk = late ? 1.6 : 0, own = manOf(by); if (late && !jawBit[id]) { jawBit[id] = 1; at('fwarn', { x, y }, 900, .9); } else if (t < 1) jawBit[id] = 0;
    prop('scrap', x + Math.sin(now / 17) * shk, f + d * 70 - 3, y + Math.cos(now / 13) * shk, x, .95); const m = reMesh(rimGeo, rimMat[foeOf(HARM)]); m.scale.setScalar(r); m.position.set(x, f + 2.2, y); m.renderOrder = 2; dyn.add(m);
    const L = own && (by === myId || own.vis && !own.covered) ? Math.hypot(own.x - x, own.y - y) : 170, dx = own && L !== 170 ? Math.atan2(own.y - y, own.x - x) : a, l = Math.max(10, L - (by === myId ? 34 : 0)), g = addM(unitBox, null, foe ? '#ff4657' : '#6de38b', late ? .3 + .25 * Math.sin(now / 45) : .2); g.scale.set(l, .6, r * 2); g.position.set(x + Math.cos(dx) * l / 2, f + 1.6, y + Math.sin(dx) * l / 2); g.rotation.y = -dx; g.renderOrder = 1; dyn.add(g); // 돌아올 길. 주인이 안 보이면 방향만
  }
  M.ref = me.z;
  for (const q of others.values()) { if (!q.vis || q.covered) continue; if (q.au?.key === 'ferro2' && q.z - M.floor(q.x, q.y, q.z) > 5) plateAt(q.x, q.z, q.y, now);
    if (q.fl & FL.coil) for (let i = 0; i < 3; i++) { const c = Math.cos(q.a), n = Math.sin(q.a), d = 12 + i * 8, side = i * i * 1.8, h = addM(hungRing, null, HOT, .85); h.scale.setScalar(.5 + .1 * Math.sin(now / 90 + i * 2)); h.position.set(q.x + c * d - n * side, q.z + 30 - (q.cz ? 8 : 0), q.y + n * d + c * side); h.rotation.set(0, -q.a - i * .4, 0, 'YXZ'); dyn.add(h); } } // 휜 총열: 총 앞의 고리가 옆으로 휘어 늘어선다
  if (plated() && S.my?.al && me.z - M.floor(me.x, me.y, me.z) > 3) { plateAt(me.x, me.z, me.y, now); emit('spark', rate(14, dt), { x: me.x, y: me.y, h: me.z - fl0(me.x, me.y) - 3, r: 13, up: [-90, -30], life: [.25, .45], s: [2, .8], c: [HOT, '#e6f1ff'], st: 1.2 }); }
}
