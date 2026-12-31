// ---- 초월 총: 사진의 화소마다 두께를 정해 되살린 입체 조각(apex.js, tools/apex.py가 만든다). 좌표는 게임 단위 [가운데에서 떨어진 거리, 높이, 앞뒤] ----
const apexMats = {}, apexMat = (k, pat) => apexMats[k + '-' + pat] || (apexMats[k + '-' + pat] = Object.assign(new THREE.MeshLambertMaterial({ color: SKINS[k - 1].c[0] }), { userData: { gloss: .3, pat } }));
function apexGeo(R, name, lo, to = p => p) { // [왼쪽 면, 오른쪽 면, 옆면과 안쪽 면]
  const p = R[lo ? 'lo' : 'hi'].find(p => p.n === name); if (!p) return [];
  const v = p.V || (p.V = unpack(p.v, Int16Array)), f = p.F || (p.F = unpack(p.f, Uint16Array)), n = v.length / 5, at = (i, x) => to([x, v[i * 5 + 1] / 3000, v[i * 5 + 2] / 3000]), uv = i => [v[i * 5 + 3] / 32767, 1 - v[i * 5 + 4] / 32767], out = i => v[i * 5] / 3000;
  const make = (P, U, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); g.userData.uv = 1; return g; };
  const L = [], Q = [], U = [], A = [], B = []; for (let i = 0; i < n; i++) { L.push(...at(i, -out(i))); Q.push(...at(i, out(i))); U.push(...uv(i)); }
  let area = 0; for (let i = 0; i < f.length; i += 3) { const [a, b, c] = [f[i] * 3, f[i + 1] * 3, f[i + 2] * 3]; area += (L[b + 1] - L[a + 1]) * (L[c + 2] - L[a + 2]) - (L[b + 2] - L[a + 2]) * (L[c + 1] - L[a + 1]); }
  const edge = new Map(); for (let i = 0; i < f.length; i += 3) { const [a, b, c] = area > 0 ? [f[i], f[i + 2], f[i + 1]] : [f[i], f[i + 1], f[i + 2]]; A.push(a, b, c); B.push(a, c, b); edge.set(a * 65536 + b, c).set(b * 65536 + c, a).set(c * 65536 + a, b); }
  // 가장자리: 왼쪽 면과 오른쪽 면을 둥글게 불룩한 옆면으로 잇는다. 그림은 가장자리에서 안쪽으로 접어 넣어 늘어지지 않게 한다
  const P = [], W = [], I = [], out2 = {}, m = p.o ? 1 : lo ? 2 : 5, rim = [], push2 = (i, d, k) => { const o = out2[i] ||= [0, 0, 0, 0]; o[0] += d[0]; o[1] += d[1]; o[2] += k[0]; o[3] += k[1]; };
  for (const [e, c] of edge) { const a = Math.floor(e / 65536), b = e % 65536; if (edge.has(b * 65536 + a)) continue; rim.push([a, b]); for (const [j, W2, H2] of [[1, 1, 1], [3, R.w, R.h]]) { const g = i => [v[i * 5 + j] * W2, v[i * 5 + j + 1] * H2], [p0, p1, p2] = [g(a), g(b), g(c)], d = [p1[1] - p0[1], p0[0] - p1[0]], s = Math.sign(d[0] * (p2[0] - p0[0]) + d[1] * (p2[1] - p0[1])) || 1, l = Math.hypot(...d) || 1, q = [d[0] * s / l, d[1] * s / l]; for (const i of [a, b]) push2(i, j === 1 ? [-q[0], -q[1]] : [0, 0], j === 1 ? [0, 0] : q); } }
  const ids = {}, ring = i => { if (ids[i] !== undefined) return ids[i]; const s = P.length / 3, [oy, oz, iu, iv] = out2[i], l = Math.hypot(oy, oz) || 1, k = Math.hypot(iu, iv) || 1, h = out(i), y = v[i * 5 + 1] / 3000, z = v[i * 5 + 2] / 3000, [U0, V0] = uv(i), g = Math.min(p.g || .03, h * .8), q = Math.min(p.q || 36, h * 190); for (let j = 0; j <= m; j++) { const a = Math.PI * j / m, b = Math.sin(a) ** .7; P.push(...to([-h * Math.cos(a), y + oy / l * g * b, z + oz / l * g * b])); W.push(U0 + iu / k * q * b / R.w, V0 - iv / k * q * b / R.h); } return ids[i] = s; };
  if (!p.o) for (const [a, b] of rim) { if (Math.max(out(a), out(b)) < .012) continue; const s = ring(a), t = ring(b); for (let j = 0; j < m; j++) I.push(t + j, s + j, s + j + 1, t + j, s + j + 1, t + j + 1); }
  else for (const [a, b] of rim) if (Math.max(out(a), out(b)) > p.o + .012) for (const e of [-1, 1]) { const s = P.length / 3; for (const [i, x] of [[a, out(a)], [b, out(b)], [b, p.o], [a, p.o]]) { P.push(...at(i, x * e)); W.push(...uv(i)); } I.push(...(e < 0 ? [s + 1, s, s + 3, s + 1, s + 3, s + 2] : [s, s + 1, s + 2, s, s + 2, s + 3])); }
  if (p.o) for (const [T, x] of [[B, -p.o], [A, p.o]]) { const s = P.length / 3; for (let i = 0; i < n; i++) { P.push(...at(i, x)); W.push(...uv(i)); } for (const i of T) I.push(s + i); }
  return [make(L, U, A), make(Q, U, B), P.length ? make(P, W, I) : null];
}
// 소총에 맞춰 뜬 조각을 다른 총의 몸집으로: [너비, 높이, [[소총의 앞뒤, 이 총의 앞뒤], ...]]. 권총은 높이 .61배라 조준선 1.36이 .83이 되고, 둥근 해와 달이 찌그러지지 않게 그 자리는 앞뒤도 .61배
const APEX_FIT = {
  carbine: [.96, 1, [[-8.5, -6.8], [-6.2, -5], [-2.6, -2.5], [0, 0], [2.8, 2.6]]], smg: [.94, 1, [[-8.5, -6], [-6.2, -4.6], [-3.4, -3.1], [0, 0], [1, .9], [2.8, 2.1]]], shotgun: [1.1, 1, [[-8.5, -7.8], [-6.2, -5.5], [-3.4, -3.3], [0, 0], [2.8, 2.8]]],
  dmr: [.97, 1, [[-8.5, -9.1], [-6.2, -6.3], [-3.4, -3.4], [0, 0], [2.8, 2.9]]], sniper: [1, 1, [[-8.5, -10.6], [-6.2, -7], [-3.4, -3.5], [0, 0], [2.8, 3.1]]], lmg: [1.16, 1, [[-8.5, -9.6], [-6.2, -6.9], [-3.4, -3.5], [0, 0], [2.8, 3]]],
  pistol: [.7, .61, [[-8.5, -4.2], [-6.2, -3.2], [-3.5, -1.95], [0, .19], [1.2, .8]]], burst: [.74, .61, [[-8.5, -5.3], [-6.2, -3.95], [-3.5, -1.95], [0, .19], [1.2, .8]]], magnum: [.78, .61, [[-8.5, -6.6], [-6.2, -4.7], [-3.5, -1.95], [0, .19], [1.2, .8]]],
};
function refit(g, [sx, sy, ks]) { // raw로 적힌 것은 이미 이 총의 자리에 있다
  const Z = joined(ks), at = v => new THREE.Vector3(v.x * sx, v.y * sy, Z(v.z)), v = new THREE.Vector3();
  for (const o of [g, ...g.userData.movers]) { if (o.userData.raw) continue; const p = o === g ? new THREE.Vector3() : o.position.clone(), q = at(p); if (o !== g) o.position.copy(q);
    for (const m of o.children) { if (!m.isMesh || m.userData.raw) continue; m.updateMatrix(); const e = m.geometry = m.geometry.clone().applyMatrix4(m.matrix), P = e.attributes.position, N = e.attributes.normal; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).add(p); const d = (Z(v.z + .02) - Z(v.z - .02)) / .04, w = at(v).sub(q); P.setXYZ(i, w.x, w.y, w.z); v.set(N.getX(i) / sx, N.getY(i) / sy, N.getZ(i) / d).normalize(); N.setXYZ(i, v.x, v.y, v.z); } const f = e.attributes.fe; if (f) for (let i = 0; i < f.count; i++) f.setXY(i, f.getX(i) * sy, Z(f.getY(i))); } }
  return at;
}
function castGun(w, R, k, detail, { g, part, slab, tube, moving, end, grip, len }) {
  if (R.mods) return H8.gun(w, R, k, detail, { g, part, tube, moving, end, grip }, SKINS[k - 1].deco);
  const c = SKINS[k - 1].c, C = CAST[SKINS[k - 1].deco], lo = detail < 2, skin = castSkin(k), gold = pm(C.gold || mixC(c[0], '#8a5f22', .32), .3, .75), iron = pm('#262b33', .4, .5), lit = pulseMat(c[3]), steel = pm(mixC(c[0], '#f4f6ff', .6), .25, .7), [m, h0, h1, mag, hold, butt] = R.a, u = R.u || 83, th = 83 / u, mid = R.y, put = (n, l, to, keep, side) => part(castGeo(R, n, l, (x, v, d) => to(x, v, d * th), keep, side), skin, 0, 0, 0), has = n => R.hi.some(p => p.n === n);
  if (C.own) return S88.gun(w, R, k, detail, { g, part, slab, tube, moving, end, grip }, { deco: SKINS[k - 1].deco, skin, gold, iron, lit, steel });
  const spots = (y, z, s) => { g.userData.at = (X, Y, e) => X > 499 && X < 761 ? [e * (.62 * th * (s < 1 ? .8 : 1) + .2 * s), y(150) + (150 - Y) / u * s, z(500) + (X - 500) / u * s] : [e * (.36 * th + .08), y(Y), z(X)]; }; // 그림의 자리(픽셀)를 총 위의 자리로: 둘러보기의 빛이 쓴다
  const foot0 = (y, z, a) => { if (R.foot) slab(gold, .38, .1, R.foot[1] / u + .02, 0, y(R.h) + .02, z(R.foot[0]), .04).rotation.x = a; }; // 그림 틀에 잘린 손잡이의 밑동
  const side = ([n, px, py, splay], z, y, s, only) => { if (!has(n)) return; for (const e of only ? [only] : R.hi.find(p => p.n === n).o ? [1, -1] : [1]) put(n, lo, (x, v, d) => { const up = (py - v) / u * s; return [d * (s < 1 ? .8 : 1) + e * th * splay * Math.max(0, up), y(py) + up * (1 - splay * .25), z(px) + (x - px) / u * s]; }, null, e); };
  if (w === 'knife') { // 손잡이는 목, 날밑은 머리, 날은 머리에서 뻗는다
    const ks = C.kn || [[h0, -2.75], [h1, -.95], [mag, 1.15]], z = joined(ks), y = v => (mid - v) / u * .56 + .05; put('body', lo, (x, v, d) => [d * .72, y(v), z(x)], (x, v) => x > ks[0][0] && x < ks.at(-1)[0] && v < mid + (C.kn && (!C.jaw || x > 705) ? 22 : 62)); if (C.jaw) put('mag', lo, (x, v, d) => [d * .72, y(v), z(x)]);
    spots(y, z, .46); for (const p of C.parts) if (p[4] && p[1] < mag) side(p, z, y, .46);
    if (C.blade) { const [n, px, py, s] = C.blade; for (const e of [1, -1]) put(n, lo, (x, v, d) => [(d - e * th * R.hi.find(p => p.n === n).o) * .5 + e * .02, (py - v) / u * s * .8 + .1, -2.35 - (x - px) / u * s], null, e); }
    else { // 강철 날에 총의 무늬를 상감하고 금줄을 두른다
      const up = t => .1 + .46 * (1 - t ** 2.6) * (1 + .16 * Math.sin(t * Math.PI)), lo = t => .1 - .44 * (1 - t ** 1.7) * (1 + .34 * Math.sin(t * Math.PI * .9)) + (t > .06 && t < .16 ? .07 : 0), steel = pm(mixC(c[3], '#f2f7ff', .62), .12, .85), box = C.wrap;
      const at = (g, m) => part(g, m, 0, .04, -1.75); at(bladeGeo(R, box, 3.75, up, lo, .1), steel); at(bladeGeo(R, box, 3.75, up, lo, .1, .42), gold); at(bladeGeo(R, box, 3.75, up, lo, .1, .5), skin);
      for (const e of [1, -1]) { part(octGeo, lit, .1 * e, .14, -2.05).scale.set(.05, .11, .11); part(new THREE.TorusGeometry(.13, .025, 5, 16), gold, .1 * e, .14, -2.05).rotation.y = P2; }
    }
    for (const [r, q] of [[.3, 1.16], [.23, 1.27]]) part(new THREE.TorusGeometry(r, .07, 6, 20), gold, 0, .05, q); part(Sp(.27, 16, 10), iron, 0, .05, 1.22); part(octGeo, lit, 0, .05, 1.48).scale.set(.09, .09, .13); return;
  }
  if (grip) { // 긴 총
    const D = -2.1 - end, A = (h0 - m) / u, H = (h1 - h0) / u, B = (mag - h1) / u, f = Math.max(.35, Math.min(1.25, (D - H) / (A + B))), hs = Math.min(1, (D - f * (A + B)) / H), z1 = -2.1 - B * f, z0 = z1 - H * hs, stub = C.flush ? end : z0 - A * f, zh = Math.min(-2.1 + (hold - mag) / u, -.28), z = joined([[m, stub], [h0, z0], [h1, z1], [mag, -2.1], [hold, zh], [butt, Math.min(zh + (butt - hold) / u, 3.75)]]), y = v => (mid - v) / u + .13;
    put('body', lo, (x, v, d) => [d, y(v), z(x)]); for (const p of C.parts) if (!p[5]) side(p, z, y, 1); foot0(y, z, 0); const kit = { side, put, slab, th, u, lo, part, skin, gold, iron, lit, steel, R, detail, moving, y, z, S: 1, w }; spots(y, z, 1); C.more?.(kit);
    if (stub > end + .15) { tube(iron, .5, stub - end + .6, 0, .13, (stub + end) / 2 + .3); if (stub - end > 1.4) part(wrapped(R, C.wrap, .285, stub - end - .9, 1), skin, 0, .13, (stub + end) / 2 + .45); tube(gold, .66, .5, 0, .13, end + .25); tube(gold, .62, .14, 0, .13, end + .8); tube(iron, .4, .06, 0, .13, end); }
    const box = w === 'lmg' ? [3, .92, 1.25] : w === 'smg' ? [.9, 1, .8] : w === 'dmr' || w === 'sniper' ? [1.15, .62, 1.05] : [1, 1, 1], my = R.hi.find(p => p.n === 'mag') && y(mid + 52);
    if (w !== 'shotgun' && C.mag) moving('mag', [0, -.5, -2.1], () => C.mag(kit)); else if ((w !== 'shotgun' || C.jaw || C.hang) && has('mag')) moving('mag', [0, -.5, -2.1], () => put('mag', lo, C.jaw || C.hang ? (x, v, d) => [d, y(v), z(x)] : (x, v, d) => { const q = y(v) - my; return [d * box[0], my + (q < 0 ? q * box[1] : q), -2.1 + (x - mag) / u * box[2]]; }));
    if (w === 'shotgun') { C.mag?.(kit); moving('pump', [0, 0, grip], () => { if (C.pump) return C.pump(kit, grip); const hide = pm(mixC(c[1], '#20242c', .25), .5, .3); tube(hide, 1.14, 1.72, 0, -.1, grip); part(wrapped(R, C.wrap, .6, 1.4, 2), skin, 0, -.1, grip); for (let i = 0; i < 6; i++) tube(gold, 1.27, i % 5 ? .05 : .16, 0, -.1, grip + .75 - .3 * i); }); }
    if (!detail) return;
    const rail = y(R.rail || mid - 34);
    if (w !== 'shotgun') moving('bolt', [.4, .42, -2.7], () => { slab(gold, .34, .14, .2, .62, .42, -2.7, .05); tube(gold, .22, .2, .84, .42, -2.7).rotation.y = P2; });
    if (w === 'sniper' || w === 'dmr') { tube(iron, .98, 3.75, 0, 1.52, -1.95); for (const v of [-3.64, -.28]) { tube(iron, 1.3, .6, 0, 1.52, v); for (const e of [-.3, .3]) tube(gold, 1.36, .08, 0, 1.52, v + e); } tube(gold, 1.08, .16, 0, 1.52, -2.6); tube(gold, 1.08, .16, 0, 1.52, -1.3); for (const q of [-3.95, .05]) tube(pm('#187887', .09, .32), 1.08, .08, 0, 1.52, q); for (const [a, b] of [[-3.24, 1.1], [-1.95, 1.1], [-.92, .6]]) part(wrapped(R, C.wrap, .505, b, 2), skin, 0, 1.52, a); tube(iron, .56, .62, 0, 1.98, -1.9).rotation.x = P2; tube(gold, .62, .08, 0, 2.28, -1.9).rotation.x = P2; for (let i = 0; i < 6; i++) part(octGeo, i % 2 ? lit : gold, Math.cos(i * TAU / 6) * .5, 1.52 + Math.sin(i * TAU / 6) * .5, -.85).scale.set(.06, .06, .2); for (const v of [-2.6, -1.3]) slab(gold, .4, 1.2 - rail, .3, 0, (1.2 + rail) / 2 - .05, v, .06); slab(iron, .36, .1, 2.2, 0, rail, -1.95, .04); }
    else if (k > 67 && k < 83) S16.sight(kit, SKINS[k - 1].deco);
    else { // 고리 조준기: 위아래로 뾰족한 장식, 받침, 가늠쇠
      const torus = (r, t, a, d, q) => { part(new THREE.TorusGeometry(r, t, detail > 1 ? 8 : 4, detail > 1 ? 32 : 12), a, 0, 1.36, d).scale.z = q; }; torus(.44, .05, gold, -1.86, 1.7); torus(.44, .04, gold, -1.62, 1.4); torus(.44, .03, lit, -1.74, 1.2);
      part(octGeo, gold, 0, 1.93, -1.74).scale.set(.07, .16, .1); for (const e of [-1, 1]) { part(octGeo, gold, .53 * e, 1.36, -1.74).scale.set(.13, .07, .1); part(octGeo, lit, .3 * e, .9, -1.74).scale.set(.05, .05, .05); }
      const h = Math.max(.1, .94 - rail); slab(gold, .16, h, .34, 0, rail + h / 2 - .02, -1.74, .04); slab(gold, .5, .1, .7, 0, rail + .03, -1.74, .04); slab(iron, .36, .1, 1.3, 0, rail, -1.74, .04); slab(lit, .2, .05, .03, 0, .8, -1.5); }
  } else { // 권총: 목을 줄이고 손잡이 뒤를 자른다
    const v = R.hi[0].V || (R.hi[0].V = unpack(R.hi[0].v, Int16Array)); let top = 1; for (let i = 0; i < v.length; i += 3) if (v[i] / 16 < hold + 48) top = Math.max(top, (mid - v[i + 1] / 16) / u); const ys = Math.min(.8, .5 / top), front = hold - 40, D = -.72 - end, pw = C.pw === 1 ? [(D - (front - h0) * ys / u) / (h0 - m), ys / u, ys / u, ys / u] : C.pw || [.25, .6, .15, .4], q = [[m, h0, pw[0] || Math.max(.12, (D * u / ys - front + h0) / (h0 - m))], [h0, h1, pw[1]], [h1, mag, pw[2]], [mag, front, pw[3]]].filter(a => a[1] > a[0]), sum = q.reduce((a, [b, d, e]) => a + (d - b) * e, 0), ks = [[hold + 60, .55], [front, -.72]]; let zz = -.72; for (const [a, b, e] of q.reverse()) { zz -= (b - a) * e / sum * D; ks.push([a, zz]); }
    const z = joined(ks.reverse()), cut = v => hold + 48 + .42 * Math.max(0, v - mid - u / 2), over = (x, v) => x < cut(v) + 14, y = v => v < mid ? (mid - v) / u * ys + .13 : (mid - v) / u * .9 + .13;
    put('body', lo, (x, v, d) => [d * .94, y(v), z(Math.min(x, cut(v)))], over); foot0(y, z, -.12); const kit = { side, put, slab, th, u, lo, part, skin, gold, iron, lit, steel, R, detail, moving, y, z, S: .55, w }; spots(y, z, .5); C.more?.(kit); C.mag?.(kit); for (const p of C.parts) if (p[4] && !p[5]) side(p, z, y, .5);
    if (!detail) return;
    const crest = q => { let t = -9; for (let i = 0; i < v.length; i += 3) if (Math.abs(z(v[i] / 16) - q) < .12 && v[i] / 16 < hold + 48) t = Math.max(t, y(v[i + 1] / 16)); return t; }, post = (m, x, a, b, q, r) => { const o = part(new THREE.CylinderGeometry(r * .42, r, b - a, 8), m, x, (a + b) / 2, q); o.scale.z = 1.5; };
    const rail = () => { const a = Math.min(.74, crest(-.05)), q = .55 - len * .62, b = Math.min(.74, crest(q)); slab(iron, .44, .07, .34, 0, a, -.05, .03); for (const e of [-1, 1]) { post(gold, .17 * e, a - .02, .85, -.05, .075); part(octGeo, lit, .17 * e, .79, .02).scale.set(.028, .028, .05); } slab(iron, .16, .06, .3, 0, b, q, .03); post(gold, 0, b - .02, .82, q, .07); part(octGeo, lit, 0, .78, q + .05).scale.set(.034, .034, .05); };
    if (w === 'magnum' && !C.mag && !C.more && !C.hang && !C.jaw) { rail(); moving('drum', [0, -.05, -1.35], () => { tube(iron, 1.08, 1, 0, -.05, -1.35); part(wrapped(R, C.wrap, .575, .9, 3, 30), skin, 0, -.05, -1.35); for (const v of [-.47, .47]) { tube(gold, 1.2, .07, 0, -.05, -1.35 + v); tube(iron, 1.06, .1, 0, -.05, -1.35 + v * 1.06); } for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .5; tube(iron, .2, 1.08, Math.cos(a) * .36, -.05 + Math.sin(a) * .36, -1.35); part(new THREE.CapsuleGeometry(.055, .5, 3, 8), gold, Math.cos(a) * .59, -.05 + Math.sin(a) * .59, -1.42).rotation.x = P2; } }); } else moving('slide', [0, .3, 0], rail);
    if (C.hang || C.jaw) moving('mag', [0, -.5, -1.4], () => put('mag', lo, (x, v, d) => C.jaw ? [d * .94, y(v), z(x)] : [d * .8, (mid - v) / u * ys + .13, z(x)])); // 손잡이 앞에 매단 등불, 호랑이의 아래턱
    else if (w !== 'magnum' && has('mag')) { // 긴 총의 탄창을 줄여 손잡이 속에 넣는다. 밑동만 보인다
      const foot = (p, ok) => { const v = p.V || (p.V = unpack(p.v, Int16Array)); let low = 0, a = 0, n = 0; for (let i = 0; i < v.length; i += 3) if (ok(v[i] / 16)) low = Math.max(low, v[i + 1] / 16); for (let i = 0; i < v.length; i += 3) if (ok(v[i] / 16) && v[i + 1] / 16 > low - 16) { a += v[i] / 16; n++; } return [a / n, low]; }, [gx, gy] = foot(R.hi[0], x => Math.abs(x - hold) < 75), [mx, my] = foot(R.hi.find(p => p.n === 'mag'), () => true);
      moving('mag', [0, -1.7, -.1], () => put('mag', lo, (x, v, d) => [d * .62, y(gy + 8 + (v - my) * .56), z(gx - (x - mx) * .56)]));
    }
  }
}
const castSkins = {}, castSkin = k => castSkins[k] || (castSkins[k] = Object.assign(new THREE.MeshLambertMaterial({ color: SKINS[k - 1].c[0] }), { userData: { gloss: .3, pat: 1 } }));
function gunModel(w,n=99,k=0){ // n: 99 내 손, 50 가까이 있는 남의 총, 4 멀리 있는 총
  if(TWIN[w])return twinModel(w,n,k);
  const sk=SKINS[k-1],g=new THREE.Group(),[paint,stripe,width]=series[w], [end,grip]=GUNX[w],len=-end, long=!!grip, detail=n>50?2:n>4?1:0, shell=sk&&SHELL[sk.deco], h=shell&&shellOf(w,shell);
  const dark=pm(sk?sk.c[1]:'#16212a',.44,.42),steel=pm(sk&&sk.t>4?'#30363d':sk?sk.c[0]:'#465563',.32,.7),ceramic=sk?patMats[sk.t]:pm(paint,.39,.35),body=sk?ceramic:dark,mark=sk?.t>4?ceramic:pm(sk?sk.c[2]:stripe,.3,.25),rubber=pm(shell?mixC(sk.c[1],'#10131c',.5):'#10131c',.82,0),magM=sk&&sk.t?ceramic:steel,light=sk&&sk.t>2?pulseMat(sk.c[3]):gmat(sk?sk.c[3]:stripe),inlay=sk&&sk.t>4?steel:light,brass=pm(sk&&sk.t<5?sk.c[2]:'#c8954a',.28,.7),frame=w==='smg'||w==='carbine'||w==='dmr';
  let into=g;
  const part=(geo,m,x,y,z)=>{const a=new THREE.Mesh(geo,m);a.position.set(x,y,z);into.add(a);return a};
  const slab=(m,a,b,d,x,y,z,r=.12)=>part(rbox(a,b,d,r),m,x,y,z);
  const tube=(m,r,d,x,y,z)=>{const t=part((shell||castOf(k)?.apex)&&detail?discGeo:unitCyl,m,x,y,z);t.scale.set(r,r,d);return t};
  const moving=(name,p,fn)=>{ // 손에 들었을 때 따로 움직이는 부품 (탄창, 노리쇠, 슬라이드)
    const o=new THREE.Group(),was=into;o.position.set(...p);g.add(o);into=o;fn();into=was;
    for(const c of o.children)c.position.sub(o.position);
    o.userData.anim=PARTS[name]||name;o.userData.fit=1;g.userData.movers.push(o);
  };
  g.scale.x=castOf(k)||kitOf(k)?.own?1:width;
  g.userData.movers=[];if(castOf(k)||kitOf(k)?.own){(kitOf(k)?.gun||castGun)(w,castOf(k),k,detail,{g,part,slab,tube,moving,end,grip,len});return g;}
  const deck=()=>{if(sk)decorate(w,g,k,detail,part,h);if(shell&&w!=='knife')part(h.all(detail>1?.3:detail?.6:2,shell.seg||(detail>1?24:detail?14:7)),ceramic,0,0,0);};
  if(w==='knife'){
    if(shell){const d=new THREE.Group();d.scale.x=.42;g.add(d);into=d;part(h.all(.3,shell.flat?8:12),ceramic,0,0,0);into=g;}
    else{
      const s=new THREE.Shape();s.moveTo(0,-.35);s.lineTo(2.7,-.3);s.lineTo(4.5,.63);s.lineTo(.4,.5);s.closePath();
      const blade=part(new THREE.ExtrudeGeometry(s,{depth:.07,bevelThickness:.045,bevelSize:.065,bevelSegments:2}),ceramic,0,.12,-.8);blade.rotation.y=P2;
      slab(mark,.2,.13,3.1,0,.39,-2.59);
    }
    slab(dark,.58,.68,2,0,0,0);slab(mark,.73,1.3,.24,0,0,-.86);
    for(let i=0;i<7;i++)tube(rubber,.78,.12,0,0,-.65+i*.23);
    deck();return g;
  }
  const rear=long?3.05:.34, core=long?3:len-.75;
  if(!shell)slab(body,1.02,long?1.24:.6,core+.35,0,long?0:-.2,.175-core/2);
  else if(!long){slab(dark,.86,.62,len-1.5,0,-.22,.3-(len-1.5)/2,.2);slab(steel,.7,.3,len-2.3,0,-.42,.1-(len-2.3)/2,.12);}
  slab(shell?ceramic:rubber,.8,1.92,1.02,0,-1.21,-.25,shell?.34:.12).rotation.x=-.22;
  if(shell&&detail){for(const s of [-1,1])for(let i=0;i<4;i++)slab(rubber,.08,.16,.72,.4*s,-.72-i*.27,-.36+i*.06,.05).rotation.x=-.22;if(long)slab(mark,.72,.16,.96,0,-2.14,-.05,.08).rotation.x=-.22;}
  tube(steel,w==='shotgun'?.72:.47,len-.7,0,.13,-len/2);
  tube(dark,w==='shotgun'?.86:.66,.66,0,.13,end+.33);
  if(long){
    deck();
    const span=len-core-1.45;
    if(!shell){
      slab(ceramic,1.09,.98,span,0,.02,-core-span/2);
      if(!frame)slab(body,.77,.76,rear,0,.02,rear/2);
      if(frame){ // 속이 빈 개머리판
        tube(steel,.42,2.5,0,.34,1.7);slab(steel,.34,.24,2.6,0,-.52,1.75).rotation.x=.16;slab(ceramic,.62,.42,1,0,.66,1.9);
      }else{slab(ceramic,.9,.55,2.25,0,.32,1.74);slab(ceramic,.72,.5,1.1,0,-.42,2.35).rotation.x=-.2;}
      slab(rubber,1.04,1.43,.46,0,-.08,rear);
      if(detail){
        slab(steel,.91,1.24,.12,0,-.08,rear+.22);
        for(let j=0;j<6;j++)slab(dark,.74,.09,.06,0,-.56+j*.18,rear+.28);
        slab(mark,.38,.07,.09,0,.47,rear+.29);
      }
    }
    // 탄창: 총마다 모양이 다르다
    if(w==='rifle'||w==='carbine')moving('mag',[0,-.5,-2.1],()=>{ // 앞으로 휜 탄창
      for(let i=0,y=-.5,z=-2.1;i<4;i++){
        const q=.12+.15*i,h=i===3?.2:.68;y-=Math.cos(q)*h/2;z-=Math.sin(q)*h/2;
        slab(i===3?mark:magM,i===3?.7:.62,h+.08,1.08,0,y,z,shell?.2:.12).rotation.x=q;
        if(detail&&i<3)for(const s of [-1,1])slab(shell?inlay:dark,.05,.09,.76,.32*s,y,z).rotation.x=q;
        y-=Math.cos(q)*h/2;z-=Math.sin(q)*h/2;
      }
    });else if(w==='smg')moving('mag',[0,-.5,-2.2],()=>{slab(magM,.5,2.7,.7,0,-1.6,-2.2,shell?.2:.12);if(shell&&detail)for(let i=0;i<4;i++)slab(inlay,.54,.07,.4,0,-1.1-i*.4,-2.2,0);});
    else if(w==='shotgun'){if(detail&&!shell)for(let i=0;i<4;i++)tube(mark,.34,.86,-.66,.02,-.95-i*.42).rotation.x=P2;}
    else moving('mag',[0,-.5,-2.2],()=>{
      slab(magM,.66,w==='lmg'?1:1.5,1.3,0,-1.1,-2.22,shell?.2:.12).rotation.x=.08;
      if(shell&&detail)for(const s of [-1,1])slab(inlay,.05,.7,.12,.34*s,-1.2,-2.5,0);
      if(w==='lmg'){slab(sk&&sk.t?ceramic:dark,2.1,1.88,1.72,0,-1.58,-2.16,shell?.4:.12);if(detail)for(let i=0;i<5;i++)tube(brass,.2,.5,-.62-i*.1,-.55+Math.sin(i*.7)*.12,-2.6+i*.2).rotation.y=P2;}
    });
    if(w==='shotgun')tube(steel,.52,3,0,-.42,-5.27);
  }
  if(!detail){if(!long){deck();if(!shell)slab(ceramic,1.02,.62,core+.35,0,.3,.175-core/2);}return g;}
  const top=()=>{ // 권총은 이 부분이 통째로 슬라이드라 쏠 때마다 뒤로 밀린다
    if(!long){deck();if(!shell)slab(body,1.02,.5,core+.35,0,.25,.175-core/2);}
    if(!shell)slab(ceramic,1.08,.49,core,0,.24,.11-core/2);
    slab(steel,.76,.15,core,0,.57,.08-core/2);
    for(const sign of [-1,1]){
      if(!shell)slab(mark,.052,.125,core*.69,sign*.55,.015,-core*.56);
      if(!shell)for(let i=0;i<4;i++)slab(dark,.05,.36,.082,sign*.55,.28,-.18-i*.16).rotation.x=-.4;
      if(!shell)for(const z of [-1.03,-core+.24])tube(steel,.105,.07,.55*sign,.31,z).rotation.y=P2;
      slab(steel,.15,.3,.39,.32*sign,.73,-.18);
      slab(light,.064,.085,.03,.32*sign,.79,.023);
    }
    if(!long){
      slab(mark,.14,.22,.14,0,.66,-core+.23);
      if(!shell)slab(mark,.72,.09,.07,0,.27,.36);
      slab(steel,.69,.34,.09,0,shell?.28:.07,shell?.42:.38);slab(light,.31,.057,.038,0,shell?.28:.07,shell?.48:.43);
    }
  };
  if(!long&&w!=='magnum')moving('slide',[0,.3,0],top);else top();
  slab(dark,.23,.15,1.28,0,-1.17,-1.08);
  slab(steel,.21,.68,.2,0,-.88,-1.68).rotation.x=-.33;
  if(!long&&w!=='magnum')moving('mag',[0,-1.9,-.1],()=>{slab(magM,.62,1.5,.74,0,-1.35,-.22).rotation.x=-.22;slab(mark,.84,.2,1.06,0,-2.2,-.03).rotation.x=-.22;});
  if(w==='magnum')moving('drum',[0,-.05,-1.46],()=>{tube(steel,1.52,1.55,0,-.05,-1.46);for(let i=0;i<6;i++){const a=i*TAU/6;tube(dark,.3,1.6,Math.cos(a)*.48,-.05+Math.sin(a)*.48,-1.46);slab(mark,.1,.2,1.2,Math.cos(a+.52)*.75,-.05+Math.sin(a+.52)*.75,-1.46,0).rotation.z=a+.52;}});
  if(long){
    for(const sign of [-1,1])if(!shell){
      slab(steel,.105,.44,1.42,sign*.55,-.19,-1.87);
      slab(rubber,.11,.26,1.08,sign*.562,-.19,-1.9);
      for(let i=0;i<Math.floor((len-4.8)/.44);i++)slab(dark,.05,.225,.27,.55*sign,.16,-3.35-.44*i).rotation.x=.25;
      slab(mark,.05,.45,.28,sign*.464,.31,2.39).rotation.x=-.36;
      for(let i=0;i<4;i++)slab(steel,.06,.15,.58,sign*.415,.06,1+i*.32).rotation.x=-.65;
    }
    if(!shell)slab(mark,.72,.09,.07,0,.27,.36);
    for(let i=0;i<13;i++)slab(dark,.69,.116,.12,0,.69,-.22-i*.245);
    if(w!=='shotgun')moving('bolt',[.6,.3,-1.1],()=>{slab(dark,.1,.2,.9,.62,.3,-1.5,.04);slab(steel,.5,.16,.2,.82,.3,-1.1,.06);tube(mark,.26,.24,1.06,.3,-1.1).rotation.y=P2;});
    if(w==='shotgun')moving('pump',[0,0,grip],()=>{for(let i=0;i<4;i++)slab(rubber,1.16,1.06,.16,0,-.02,grip+.45-.3*i,.3);slab(dark,1.24,.5,1.3,0,-.36,grip,.24);});
    else if(!shell)for(let i=0;i<4;i++)slab(rubber,1.16,1.06,.16,0,.02,grip+.45-.3*i);
    tube(brass,.7,.2,0,.13,end+.68);tube(brass,.56,.1,0,.13,end+.95);
    slab(steel,.93,.29,1.54,0,.86,-1.74);
    if(w==='sniper'||w==='dmr'){
      tube(dark,.98,3.75,0,1.52,-1.95);
      for(const z of [-3.64,-.28])tube(steel,1.32,.65,0,1.52,z);
      tube(pm('#187887',.09,.32),1.08,.08,0,1.52,.05);
      tube(dark,.7,.9,0,1.99,-1.9).rotation.x=P2;
    }else if(shell){ // 고리 조준기
      const a=part(new THREE.TorusGeometry(.46,.065,detail?8:4,detail?28:12),steel,0,1.36,-1.78),b=part(new THREE.TorusGeometry(.46,.03,6,detail?28:12),light,0,1.36,-1.7);a.scale.z=2.4;
      for(const s of [-1,1])slab(mark,.1,.3,.34,.46*s,1.02,-1.78,.04).rotation.z=-.5*s;
      slab(light,.48,.051,.03,0,.89,-.95);slab(mark,.108,.34,.13,0,.71,end+1.9);
    }else{
      for(const s of [-1,1])slab(dark,.16,.85,.62,.52*s,1.33,-1.78).rotation.z=.13*s;
      slab(dark,1.095,.155,.62,0,1.74,-1.78);
      slab(light,.48,.051,.03,0,.89,-.95);
      slab(mark,.108,.34,.13,0,.71,end+1.9);
    }
    if(!shell)for(let i=0;i<3;i++)slab(steel,.98,.06,.16,0,.59,2.05+i*.23);
  }
  return g;
}
const twinGun = window.twinGuns(THREE), tipless = k => SKINS[k - 1]?.t > 5, endOf = (w, k) => SKINS[k - 1]?.tip ?? GUNX[tipless(k) ? kin(w) : w][0]; // 시즌 총은 처치할 때마다 모양이 자라므로 장치를 달지 않고 그대로 쓴다. endOf: 총구 위치(총열이 없는 스킨은 tip)
function twinModel(w, n, k) { // 두 번째 총: 기본과 일반 스킨은 새 몸, 희귀부터는 짝의 스킨 모형에 총구 장치만 단다
  const sk = SKINS[k - 1], own = !(sk?.t > 0), g = own ? new THREE.Group() : gunModel(kin(w), n, k), [paint, stripe, width] = series[w], [end, grip] = GUNX[w], detail = n > 50 ? 2 : n > 4 ? 1 : 0; let into = g; if (own) { g.scale.x = width; g.userData.movers = []; }
  const part = (geo, m, x, y, z) => { const a = new THREE.Mesh(geo, m); a.position.set(x, y, z); into.add(a); return a; }, slab = (m, a, b, d, x, y, z, r = .12) => part(rbox(a, b, d, r), m, x, y, z), tube = (m, r, d, x, y, z) => { const t = part(detail ? discGeo : unitCyl, m, x, y, z); t.scale.set(r, r, d); return t; };
  const moving = (name, p, fn) => { const o = new THREE.Group(), was = into; o.position.set(...p); g.add(o); into = o; fn(); into = was; for (const c of o.children) c.position.sub(o.position); Object.assign(o.userData, { anim: PARTS[name], fit: 1 }); g.userData.movers.push(o); };
  const m = { dark: pm(sk ? mixC(sk.c[1], '#10131c', .35) : '#1a1f28', .44, .42), steel: pm(sk ? mixC(sk.c[0], '#3a424c', .5) : '#4a5562', .32, .7), mark: pm(sk ? sk.c[2] : stripe, .3, .25), rubber: pm('#12151c', .82, 0), light: gmat(sk ? sk.c[3] : stripe), brass: pm('#c8954a', .28, .7), glass: pm('#187887', .09, .32), paint: own && (sk ? patMats[0] : pm(paint, .39, .35)) };
  if (!tipless(k)) twinGun(w, { part, slab, tube, moving, end, grip, detail, m }); return g;
}
const vm = new THREE.Group(), flashM = new THREE.Mesh(smokeGeo, tracerMat); camera.add(vm); vm.scale.setScalar(.64);
let insT=0,slashAt=-1e9,slashHit=0,slashN=0,shotAt=-1e9,shotN=0,gunPose=[0,0,0,0,0,0],held1P; const HIP = .03; // 총을 들었을 때의 돌림: 총구가 멀리 조준점에서 만난다
// 살펴보기를 시작한 때, 마지막으로 쏜 때와 쏜 수, 지금 총 자세
let eyeId=null,eyeGun=null,vmKey='',holdK=0,drawT=0,landT=0,wasGnd=true,vmYaw=0,sway=0;
const STARS_GLSL = `
        vec3 rnd3( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * vec3( 0.1031, 0.1030, 0.0973 ) ); q += dot( q, q.yxz + 33.33 ); return fract( ( q.xxy + q.yzz ) * q.zyx ); }
        float stars( vec2 p ) { vec2 c = floor( p ); vec3 h = rnd3( c ); vec2 d = p - c - 0.25 - h.xy * 0.5; float r = length( d ), a = smoothstep( 0.05 + 0.13 * h.z * h.z, 0.0, r ) + smoothstep( 0.3, 0.0, r ) * smoothstep( 0.025, 0.0, min( abs( d.x ), abs( d.y ) ) ) * step( 0.82, h.z ); return a * ( 0.55 + 0.45 * sin( skinTime * ( 1.5 + h.x * 3.0 ) + h.y * 40.0 ) ) * step( 0.35, h.y ); }`;
// 사진 총의 쇠에는 둘레 풍경이 비친다. 거칠수록 흐린 층을 본다
const REAL_GLSL = `uniform sampler2D relief, mirror;
        vec3 around( vec3 d, float r ) { vec3 e = textureLod( mirror, vec2( atan( d.z, d.x ) * 0.159155 + 0.5, acos( clamp( d.y, -1.0, 1.0 ) ) * 0.31831 ), r * 5.8 ).rgb; return e * e * 8.0; }`;
// 사진 총의 겉면: 기준 그림을 옆에서 비추고, 요철 그림(빨강 초록 법선, 파랑이 .5보다 크면 금속, 작으면 스스로 빛남)으로 빛을 얹는다. 그림에 이미 명암이 있으므로 빛은 살짝만 더한다
const PHOTO_MAIN = `
          vec3 n0 = normalize( vN ), v = normalize( - vP ), dx = dFdx( vP ), dy = dFdy( vP ); if ( vPat < 1.5 && dot( n0, v ) < 0.0 ) n0 = - n0;
          vec3 base = vColor.rgb, n = n0; float metal = smoothstep( 0.3, 0.6, vGl ), lamp = vGl < 0.0 ? 1.0 : 0.0, rough = 0.62 - 0.4 * max( vGl, 0.0 );
          vec2 ux = dFdx( vMapUv ), uy = dFdy( vMapUv ); vec3 nt = texture2D( relief, vMapUv ).rgb;
          if ( vPat > 0.5 ) {
            vec3 p1 = cross( dy, n0 ), p2 = cross( n0, dx ), T = p1 * ux.x + p2 * uy.x, B = p1 * ux.y + p2 * uy.y; float im = inversesqrt( max( max( dot( T, T ), dot( B, B ) ), 1e-20 ) ); vec2 b = ( nt.rg * 2.0 - 1.0 ) * ( vPat > 1.5 ? 1.087 : paint.a );
            n = normalize( ( T * b.x + B * b.y ) * im + n0 * sqrt( max( 0.05, 1.0 - dot( b, b ) ) ) ); if ( vPat > 1.5 ) n0 = n = normalize( n + v * max( 0.0, 0.06 - dot( n, v ) ) ); base = mix( base, paint.rgb * paint.rgb, paint.a ); metal = max( 0.0, nt.b * 2.0 - 1.0 ) * paint.a; lamp = max( 0.0, 1.0 - nt.b * 2.0 ) * paint.a; rough = 0.5 - metal * 0.24; }
          float bare = vPat > 0.5 ? 0.0 : metal; vec3 tone = base; base *= 1.0 - 0.52 * bare; rough = mix( rough, 0.3, bare );
          vec3 nx = dFdx( n ), ny = dFdy( n ), s = normalize( ( viewMatrix * vec4( sunDir, 0.0 ) ).xyz ), up = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz, h = normalize( s + v ), rf = reflect( - v, n );
          float a2 = rough * rough; a2 = min( 1.0, a2 * a2 + min( ( dot( nx, nx ) + dot( ny, ny ) ) * 0.35, 0.2 ) ); rough = sqrt( sqrt( a2 ) );
          float nl = max( dot( n, s ), 0.0 ), nv = max( dot( n, v ), 0.03 ), nh = max( dot( n, h ), 0.0 ), q0 = nh * nh * ( a2 - 1.0 ) + 1.0, fr = 1.0 - max( dot( n0, v ), 0.0 ); fr *= fr * fr;
          vec3 F0 = mix( vec3( 0.04 ), tone * 0.9 + 0.06, metal ), light = mix( vec3( 0.56, 0.54, 0.58 ), vec3( 0.86, 0.92, 1.02 ), dot( n, up ) * 0.5 + 0.5 ) + vec3( 0.52, 0.47, 0.38 ) * nl;
          vec4 rr = rough * vec4( - 1.0, - 0.0275, - 0.572, 0.022 ) + vec4( 1.0, 0.0425, 1.04, - 0.04 ); vec2 ab = vec2( - 1.04, 1.04 ) * ( min( rr.x * rr.x, exp2( - 9.28 * nv ) ) * rr.x + rr.y ) + rr.zw; float ho = clamp( 1.0 + 1.3 * dot( rf, n0 ), 0.0, 1.0 );
          vec3 env = metal > 0.04 || fr > 0.12 ? around( ( vec4( rf, 0.0 ) * viewMatrix ).xyz, rough ) : vec3( 0.42, 0.45, 0.5 ), col = base * light * ( 1.0 - metal * 0.42 ) + env * ( F0 * ab.x + ab.y ) * ho * ( mix( 0.55, 0.85, metal ) + 0.75 * bare ) + min( F0 * a2 / ( q0 * q0 ) * 0.25 / ( mix( nl, 1.0, 0.1 ) * mix( nv, 1.0, 0.1 ) ) * nl, vec3( 4.0 ) );
          if ( lamp > 0.01 ) { float wave = 0.5 + 0.5 * sin( vZ * 0.9 - skinTime * 2.2 ); wave *= wave; wave *= wave; wave *= wave * wave; col = mix( col, base * 1.15, lamp * 0.6 ) + base * lamp * ( 0.3 + 0.25 * sin( skinTime * 2.6 + vZ * 1.4 ) + wave * 0.9 + hot ); } col += glowCol * fr * ( 0.1 + 0.25 * hot );
          col = max( col, 0.0 ); col = mix( col, col * 3.2 / ( 1.0 + col * 3.2 ), smoothstep( 0.55, 1.4, max( col.r, max( col.g, col.b ) ) ) ); float w = ( vZ - surge ) * 0.9; w = max( 0.0, 1.0 - w * w );
          col += glowCol * mix( vec3( 1.2 ), base * 1.6 + 0.05, soft ) * w * w + glowCol * ( 2.0 - smoothstep( 0.0, 0.55, vZ - cut ) - smoothstep( 0.0, 0.1, ash ) ) * 2.0;
          diffuseColor.rgb = sqrt( min( col, vec3( 1.0 ) ) );`;
// 초월 총의 겉면. 법선 그림에는 두께에서 나온 진짜 모양이 들어 있어 삼각형 수와 상관없이 매끈하다 (pat 1 왼쪽 면, 2 오른쪽 면, 3 옆면). 백자는 유약처럼 맑게, 금은 둘레 풍경을 되비친다
const APEX_MAIN = `
          vec3 n0 = normalize( vN ), v = normalize( - vP ); if ( dot( n0, v ) < 0.0 ) n0 = - n0;
          vec3 base = vColor.rgb, n = n0, nt = texture2D( relief, vMapUv ).rgb; float metal = smoothstep( 0.3, 0.6, vGl ), lamp = vGl < 0.0 ? 1.0 : 0.0, rough = 0.5 - 0.26 * metal, coat = 0.0, cav = 1.0;
          if ( vPat > 0.5 ) { vec2 b = ( nt.rg * 2.0 - 1.0 ) * paint.a; vec3 g = normalize( normalMatrix * vec3( ( vPat < 1.5 ? - 1.0 : 1.0 ) * sqrt( max( 0.02, 1.0 - dot( b, b ) ) ), b ) ); if ( vPat < 2.5 && dot( g, v ) > - 0.2 ) n = normalize( g + v * max( 0.0, 0.08 - dot( g, v ) ) );
            base = mix( base, pow( paint.rgb, vec3( 2.2 ) ), paint.a ); metal = max( 0.0, nt.b * 2.0 - 1.0 ) * paint.a; lamp = max( 0.0, 1.0 - nt.b * 2.0 ) * paint.a; float lum = dot( base, vec3( 0.3, 0.6, 0.1 ) ); coat = smoothstep( 0.12, 0.4, max( lum, max( base.b * 0.9, ( base.r - base.g ) * 1.6 ) ) ) * ( 1.0 - metal ) * ( 1.0 - lamp ); rough = mix( mix( 0.46, 0.1, coat ), 0.24, metal ); }
          else base *= 1.0 - 0.45 * metal;
          vec3 nx = dFdx( n ), ny = dFdy( n ), s = normalize( ( viewMatrix * vec4( sunDir, 0.0 ) ).xyz ), up = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz, h = normalize( s + v ), rf = reflect( - v, n );
          float a2 = rough * rough; a2 = min( 1.0, a2 * a2 + min( ( dot( nx, nx ) + dot( ny, ny ) ) * 0.35, 0.2 ) ); rough = sqrt( sqrt( a2 ) );
          float nl = max( dot( n, s ), 0.0 ), nv = max( dot( n, v ), 0.03 ), nh = max( dot( n, h ), 0.0 ), q0 = nh * nh * ( a2 - 1.0 ) + 1.0, edge = 1.0 - max( dot( n, v ), 0.0 );
          vec3 F0 = mix( vec3( 0.04 + 0.025 * coat ), base * 0.9 + 0.08, metal ), light = mix( vec3( 0.6, 0.58, 0.6 ), vec3( 0.88, 0.94, 1.04 ), dot( n, up ) * 0.5 + 0.5 ) + vec3( 0.5, 0.45, 0.36 ) * nl;
          vec4 rr = rough * vec4( - 1.0, - 0.0275, - 0.572, 0.022 ) + vec4( 1.0, 0.0425, 1.04, - 0.04 ); vec2 ab = vec2( - 1.04, 1.04 ) * ( min( rr.x * rr.x, exp2( - 9.28 * nv ) ) * rr.x + rr.y ) + rr.zw;
          vec3 env = around( ( vec4( rf, 0.0 ) * viewMatrix ).xyz, rough ) * mix( vec3( 1.0 ), vec3( 1.12, 0.97, 0.72 ), metal ), col = base * light * ( 1.0 - metal * 0.38 ) + env * ( F0 * ab.x + ab.y ) * clamp( 1.0 + 1.3 * dot( rf, n0 ), 0.0, 1.0 ) * ( vPat > 0.5 ? mix( 0.6, 0.95, metal ) : 0.75 + 0.6 * metal ) + min( F0 * a2 / ( q0 * q0 ) * 0.25 / ( mix( nl, 1.0, 0.1 ) * mix( nv, 1.0, 0.1 ) ) * nl, vec3( 5.0 ) );
          float wave = pow( 0.5 + 0.5 * sin( vZ * 0.8 - skinTime * 1.7 ), 14.0 ); col += base * metal * step( 0.5, vPat ) * ( wave * 1.5 + hot * 0.8 ) + glowCol * edge * edge * edge * ( 0.07 + 0.2 * hot );
          col = mix( col, base * 1.2, lamp * 0.7 ) + base * lamp * ( 0.75 + 0.3 * sin( skinTime * 2.1 + vMapUv.x * 90.0 ) * sin( skinTime * 1.3 + vMapUv.y * 70.0 ) + hot );
          col *= mix( min( sheen, 1.0 ), 1.0, max( lamp, metal * 0.55 ) ); col = max( col, 0.0 ); col = mix( col, 1.0 - exp( - col * 1.6 ), smoothstep( 0.55, 1.4, max( col.r, max( col.g, col.b ) ) ) ); float w = ( vZ - surge ) * 1.3;
          col += mix( vec3( 0.03 ), base * 1.5, max( metal, lamp ) ) * glowCol * exp( - w * w ) * 1.6 + glowCol * ( 2.0 - smoothstep( 0.0, 0.55, vZ - cut ) - smoothstep( 0.0, 0.1, ash ) ) * 2.0;
          diffuseColor.rgb = pow( min( col, vec3( 1.0 ) ), vec3( 0.4545 ) );`;
const MYTH_MAIN = `
          { float edge = 1.0 - max( dot( normalize( vN ), v ), 0.0 ), wa = pow( 0.5 + 0.5 * sin( vZ * 1.5 - skinTime * 3.2 ), 16.0 ), wb = pow( 0.5 + 0.5 * sin( vZ * 0.9 + skinTime * 1.9 + 1.0 ), 24.0 ); edge = clamp( edge, 0.0, 1.0 ); vec3 iri = 0.5 + 0.5 * cos( 6.2832 * ( edge * 0.7 + vZ * 0.05 - skinTime * 0.1 + vec3( 0.0, 0.33, 0.67 ) ) );
            col += ( glowCol * 0.8 + 0.2 ) * ( ( wa * 0.3 + wb * 0.22 ) * vPat + edge * edge * ( 0.18 + 0.5 * wa + hot * 0.5 ) * step( 0.0, vGl ) ) + iri * edge * edge * edge * 0.35 * step( 0.0, vGl ) + stars( vMapUv * 11.0 ) * ( glowCol * 0.5 + 0.5 ) * 0.7 * vPat; }`;
// 햇빛, 하늘빛, 광택, 가장자리 빛을 정점에서만 계산한다: 픽셀마다 드는 비용은 단색 재질과 같다.
const sunDir = { value: new THREE.Vector3(0.4, 0.8, 0.4) };
function shadeMat(rim = '#9fc4ff', rimK = 0.25, opt = {}, flat = false, skin = false, photo = '', myth = false) { // skin: 무늬 그림(map)을 pat = 1인 조각에만 입힌다. photo: 사진 총의 셰이더 ('photo', 초월은 'apex')
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, ...opt }), apex = photo.startsWith('apex'), kit = apex && KIT[photo.slice(5)];
  const rimU = { value: new THREE.Color(rim).multiplyScalar(rimK) };
  m.customProgramCacheKey = () => 'shade' + flat + skin + photo + myth;
  m.onBeforeCompile = sh => {
    sh.uniforms.sunDir = sunDir; sh.uniforms.rimCol = rimU;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float gloss; uniform vec3 sunDir, rimCol;')
      // 조각마다 뼈 하나만 따라간다 (뼈 네 개를 섞는 기본 방식보다 4배 가볍다)
      .replace('#include <skinbase_vertex>', 'mat4 bone = bindMatrixInverse * getBoneMatrix( skinIndex.x );')
      .replace('#include <skinnormal_vertex>', 'objectNormal = ( bone * vec4( objectNormal, 0.0 ) ).xyz;')
      .replace('#include <skinning_vertex>', '#ifdef USE_SKINNING\n transformed = ( bone * vec4( transformed, 1.0 ) ).xyz;\n#endif')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        #ifndef USE_SKINNING
          vec3 transformedNormal = normalMatrix * normal;
        #endif
        ${flat ? '' : `if ( gloss >= 0.0 ) {
          vec3 n = normalize( transformedNormal ), s = normalize( ( viewMatrix * vec4( sunDir, 0.0 ) ).xyz ), v = normalize( - mvPosition.xyz );
          float up = dot( n, ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) * 0.5 + 0.5, d = max( dot( n, s ), 0.0 );
          vec3 light = mix( vec3( 0.34, 0.31, 0.33 ), vec3( 0.62, 0.72, 0.86 ), up ) + vec3( 1.0, 0.9, 0.74 ) * d;
          float spec = pow( max( dot( n, normalize( s + v ) ), 0.0 ), 8.0 + 40.0 * gloss ) * gloss, edge = 1.0 - max( dot( n, v ), 0.0 );
          vColor.rgb = vColor.rgb * light + spec * 0.55 + rimCol * edge * edge * edge;
        }`}
        #ifdef USE_COLOR
        vColor.rgb = pow( min( vColor.rgb, vec3( 1.0 ) ), vec3( 0.4545 ) );
        #endif`); // 정점 색이 없는 재질(탐지된 적의 노란 실루엣)은 vColor가 없다
    sh.fragmentShader = sh.fragmentShader.replace('#include <colorspace_fragment>', '');
    if (skin) { // 스킨은 화면을 조금만 차지하므로 픽셀마다 빛을 계산한다: 햇빛, 하늘과 땅의 비침, 무늬의 요철, 흐르는 빛띠. 그림의 투명도 자리에는 스스로 빛나는 정도(0이면 다 빛남)가 들어 있다
      Object.assign(sh.uniforms, m.userData.u, { skinTime });
      sh.vertexShader = sh.vertexShader.replace('attribute float gloss;', 'attribute float gloss, pat; varying float vPat, vGl, vZ; varying vec3 vN, vP; ')
        .replace(/if \( gloss >= 0\.0 \) \{[\s\S]*?rimCol \* edge \* edge \* edge;\s*\}/, 'vN = transformedNormal; vP = mvPosition.xyz; vPat = pat; vGl = gloss; vZ = position.z;')
        .replace('vColor.rgb = pow( min( vColor.rgb, vec3( 1.0 ) ), vec3( 0.4545 ) );', '');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying float vPat, vGl, vZ; varying vec3 vN, vP; uniform vec3 sunDir, glowCol; uniform float skinTime, sheen, soft, surge, cut, hot, gone;${apex ? 'uniform mat3 normalMatrix; ' : ''}${photo ? REAL_GLSL : myth ? STARS_GLSL : ''}`).replace('#include <map_fragment>', '')
        .replace('#include <color_fragment>', `
          float ash = 9.0; if ( gone > - 0.5 ) ash = 0.5 + 0.25 * ( sin( vMapUv.x * 9.0 + sin( vMapUv.y * 7.0 ) * 2.0 ) + sin( vMapUv.y * 11.0 + sin( vMapUv.x * 8.0 ) * 2.0 ) ) - gone; if ( vZ < cut || ash < 0.0 ) discard;
          vec4 paint = texture2D( map, vMapUv );${apex ? kit?.main || APEX_MAIN : photo ? PHOTO_MAIN : ` vec3 base = mix( vColor.rgb, pow( paint.rgb, vec3( 2.2 ) ), vPat );
          float self = vGl < - 1.5 ? 0.78 + 0.22 * sin( skinTime * 3.0 + vZ * 1.6 ) : vGl < 0.0 ? 1.0 : ( 1.0 - paint.a ) * vPat, gl = max( vGl, 0.0 );
          vec3 n = normalize( vN ), v = normalize( - vP ), dx = dFdx( vP ), dy = dFdy( vP ); if ( dot( n, v ) < 0.0 ) n = - n;
          float lum = dot( paint.rgb, vec3( 0.3, 0.6, 0.1 ) ) * vPat; vec3 r1 = cross( dy, n ), r2 = cross( n, dx ); float det = dot( dx, r1 );
          n = normalize( abs( det ) * n - sign( det ) * ( dFdx( lum ) * r1 + dFdy( lum ) * r2 ) * 0.035 );
          vec3 s = normalize( ( viewMatrix * vec4( sunDir, 0.0 ) ).xyz ), up = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz, rf = reflect( - v, n );
          float d = max( dot( n, s ), 0.0 ), ry = dot( rf, up ), fr = pow( 1.0 - max( dot( n, v ), 0.0 ), 4.0 );
          vec3 light = mix( vec3( 0.3, 0.27, 0.29 ), vec3( 0.6, 0.7, 0.85 ), dot( n, up ) * 0.5 + 0.5 ) + vec3( 1.0, 0.9, 0.74 ) * d;
          vec3 env = mix( mix( vec3( 0.16, 0.13, 0.12 ), vec3( 1.0, 0.9, 0.78 ), smoothstep( - 0.35, 0.08, ry ) ), vec3( 0.28, 0.48, 0.85 ), smoothstep( 0.08, 0.75, ry ) );
          float spec = pow( max( dot( rf, s ), 0.0 ), 14.0 + 110.0 * gl ) * gl * 1.8, k = min( 1.0, gl * 1.1 );
          vec3 col = base * light * ( 1.0 - 0.38 * k ) + env * mix( vec3( 0.55 ), base, 0.72 ) * ( k * 0.34 + fr * ( 0.2 + k * 0.8 ) ) + spec + glowCol * fr * sheen * 0.7;
          float band = fract( skinTime * 0.16 - ( vZ + vP.y * 0.6 ) * 0.05 ) - 0.5; col += ( glowCol * 0.6 + 0.4 ) * sheen * 0.4 * exp( - band * band * 5000.0 ) * step( gone, -0.5 );${myth ? MYTH_MAIN : ''}
          col = mix( col, base * ( 1.05 + hot * 0.6 ) + fr * 0.25, self ); float w = ( vZ - surge ) * 1.3; col += glowCol * exp( - w * w ) * 1.6 + glowCol * ( 2.0 - smoothstep( 0.0, 0.55, vZ - cut ) - smoothstep( 0.0, 0.1, ash ) ) * 2.0;
          diffuseColor.rgb = pow( min( col, vec3( 1.0 ) ), vec3( 0.4545 ) );`}`);
      if (kit) { if (kit.vertex) sh.vertexShader = kit.vertex(sh.vertexShader); sh.fragmentShader = kit.fragment(sh.fragmentShader); }
    }
  };
  return m;
}
// 손과 무기는 함께 움직이므로 위치와 색을 정점에 저장해 한 번에 그린다.
const held1 = m => { const f = m.onBeforeCompile; m.customProgramCacheKey = () => 'held'; m.onBeforeCompile = sh => { f(sh); sh.uniforms.torch = torch; sh.uniforms.torchCol = torchCol; sh.vertexShader = sh.vertexShader.replace('uniform vec3 sunDir', 'uniform vec4 torch; uniform vec3 torchCol; uniform vec3 sunDir').replace('float spec = pow(', 'vec3 fire = vec3( 0.0 ); if ( torch.w > 0.0 ) { vec3 l = torch.xyz - mvPosition.xyz; float q = dot( l, l ), a = torch.w / ( 0.25 + q ); l /= sqrt( q ); light += torchCol * a * ( max( dot( n, l ), 0.0 ) + 0.06 ) * 5.0; fire = torchCol * a * pow( max( dot( n, normalize( l + v ) ), 0.0 ), 9.0 ) * 0.34 * step( 0.0, dot( n, l ) + 0.2 ); }\n          float spec = pow(').replace('spec * 0.55', 'spec * 0.55 + fire'); }; return m; }, heldMaterial = held1(shadeMat()), HANDS = window.hands(THREE, { pm: (...a) => pm(...a), rbox: (...a) => rbox(...a), bake: (g, b) => bakeParts(g, b), mat: held1(shadeMat()) }); // 손은 뼈대로 움직여서 재질을 따로 둔다(같은 재질을 번갈아 쓰면 셰이더를 매번 다시 찾는다)
const heldCache = new Map();
let heldCharacter;
// 조각들을 한 덩어리로 굽는다. bones를 주면 조각마다 가장 가까운 뼈 번호를 적는다.
const tiny = (o, min) => { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); return g.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z) < min; };
function bakeParts(root, bones, skip, minSize = 0, keep) { // minSize보다 작은 조각은 뺀다
  root.updateMatrixWorld(true);
  const positions = [], bare = [], normals = [], colors = [], gloss = [], skin = [], indices = [], uvs = [], pat = [], fe = [], pv = [], painted = root.userData.painted, own2 = painted && root.userData.cast;
  const v = new THREE.Vector3(), normal = new THREE.Matrix3(), m = new THREE.Matrix4();
  (function walk(o, bone) {
    if (o === skip) return;
    if (bones && bones.includes(o)) bone = bones.indexOf(o);
    if (o.isMesh && !(minSize && tiny(o, minSize))) {
      const {attributes:a, index} = o.geometry, start = positions.length/3, {color} = o.material;
      const shine = o.material.userData.gloss ?? (o.material.isMeshBasicMaterial ? -1 : 0.1);
      if (bones) m.copy(bones[bone].matrixWorld).invert().multiply(o.matrixWorld); else m.copy(o.matrixWorld);
      normal.getNormalMatrix(m);
      for (let i=0; i<a.position.count; i++) {
        v.fromBufferAttribute(a.position,i).applyMatrix4(m); positions.push(v.x,v.y,v.z);
        v.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal); normals.push(v.x,v.y,v.z);
        const k = (o.geometry.userData.shade ? o.geometry.userData.shade[i] : 1) * (bones && shine >= 0 ? .84 : 1), own = a.color; // 정점마다 적은 색이 있으면 재질 색 대신 쓴다
        colors.push((own ? own.getX(i) : color.r)*k,(own ? own.getY(i) : color.g)*k,(own ? own.getZ(i) : color.b)*k); gloss.push(shine);
        if (bones) skin.push(bone,0,0,0); if (keep) bare.push(+keep.includes(o.material));
        if (painted) { // 무늬 좌표: 면이 향한 쪽에서 곧게 비춘 자리 (4칸마다 되풀이)
          const e = positions.length - 3, X = positions[e], Y = positions[e+1], Z = positions[e+2], nx = Math.abs(normals[e]), ny = Math.abs(normals[e+1]), nz = Math.abs(normals[e+2]);
          if (own2 && o.geometry.userData.uv || o.geometry.userData.uv === 2) uvs.push(a.uv.getX(i), a.uv.getY(i)); else uvs.push((nz > nx && nz > ny ? X : Z)/4, (ny > nx && ny >= nz ? X : -Y)/4); pat.push(o.material.userData.pat || 0);
          if (own2 && (own2.requiem || own2.sun || own2.edge)) { const q = a.fe, z = own2.edge ? 1 : 0; fe.push(q ? q.getX(i) : z, q ? q.getY(i) : z, q ? q.getZ(i) : z, q ? q.getW(i) : z); if (own2.pivot) pv.push(a.pv.getX(i), a.pv.getY(i), a.pv.getZ(i), a.pv.getW(i)); } // 레퀴엠과 태양 불사조의 깃털이 움직이는 자리
        }
      }
      const count = index ? index.count : a.position.count, flip = m.determinant() < 0;
      for (let i=0; i<count; i++) { const j = flip ? i - i%3 + 2 - i%3 : i; indices.push(start+(index ? index.getX(j) : j)); }
    }
    for (const c of o.children) walk(c, bone);
  })(root, 0);
  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute('gloss',new THREE.Float32BufferAttribute(gloss,1));
  if (painted) { geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2)); geo.setAttribute('pat',new THREE.Float32BufferAttribute(pat,1)); if (fe.length) geo.setAttribute('fe',new THREE.Float32BufferAttribute(fe,4)); if (pv.length) geo.setAttribute('pv',new THREE.Float32BufferAttribute(pv,4)); }
  if (keep) geo.setAttribute('bare',new THREE.Float32BufferAttribute(bare,1));
  if (bones) geo.setAttribute('skinIndex',new THREE.Uint8BufferAttribute(skin,4));
  return geo;
}
const gunGeos = {}, gunGeo = (w, far, k = 0) => gunGeos[w + far + k] || (gunGeos[w + far + k] = bakeParts(roughly(() => painted(gunModel(w, far ? 4 : 50, k), k, castOf(k)))));
const painted = (g, k, cast) => { g.userData.painted = k; g.userData.cast = cast; return g; }, gunMat = k => castOf(k) ? castMat(k, '') : k ? skinMat(k) : heldMaterial;
// 손에 든 총의 부품이 상태(st)를 따라 움직이는 방법. mag [x, y, z, 돌림 셋, 크기], rack 0~1 노리쇠를 당긴 정도
const PARTS = {
  mag: (o, t, st) => { const m = st.mag; o.position.x += m[0]; o.position.y += m[1]; o.position.z += m[2]; o.rotation.set(m[3], m[4], m[5]); o.scale.multiplyScalar(Math.max(.001, m[6])); },
  slide: (o, t, st) => { o.position.z += Math.max(st.kick * .6, st.rack * .75); },
  bolt: (o, t, st) => { o.position.z += Math.max(st.kick * .5, st.rack * 1.1); o.rotation.z = (st.lift || 0) * .9; },
  pump: (o, t, st) => { o.position.z += st.rack * 1.1; },
  drum: (o, t, st) => { o.position.x += st.mag[0]; o.position.y += st.mag[1]; o.rotation.z = st.drum || 0; },
};
// 총 하나를 굽는다. 움직이는 조각은 따로 구워 자식으로 붙이고, animGun이 매 장면 움직인다. 손은 makeHeldModel이 쥐여 준다
// 초월 총을 살펴볼 때만 켜지는 코로나: 가려진 달 둘레의 흰 빛, 정오의 햇살. [자리, 크기, 켜는 값, 안쪽 반지름, 색 둘]
const CORONA = { requiem: [[0, .305, -1.636], 1.7, 'flare', .03, '#e9d8ff', '#7a3cff', .42] }, coronaMats = {};
const coronaFor = (deco, [at, size, wide]) => { const [, , key, R, a, b, o1] = CORONA[deco], out = o1 * wide, geo = new THREE.BufferGeometry(), P = [], U = []; for (const s of [-1, 1]) for (const [y, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(s * out, y * size, z * size); U.push(z, y); } geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]);
  const mat = coronaMats[deco] || (coronaMats[deco] = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { skinTime, p: { value: 0 }, R: { value: R }, a: { value: new THREE.Color(a).convertLinearToSRGB() }, b: { value: new THREE.Color(b).convertLinearToSRGB() } },
    vertexShader: 'varying vec2 q; void main() { q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
    fragmentShader: `varying vec2 q; uniform float skinTime, p, R; uniform vec3 a, b; void main() { float r = length( q ), t = atan( q.y, q.x ), d = max( r - R, 0. );
      float ray = .5 + .5 * sin( t * 5. + sin( t * 3. + skinTime * .5 ) * 1.6 ) ; ray = mix( ray, .5 + .5 * sin( t * 13. - skinTime * .7 + sin( t * 7. ) * 2. ), .45 ); float fine = .5 + .5 * sin( t * 61. + sin( t * 23. ) * 3. + skinTime );
      float g = exp( - d * 26. ) * 1.3 + exp( - d * ( 11. - 7.5 * ray ) ) * ( .34 + .3 * ray + .12 * fine ) + .1 * exp( - d * 3. ); g *= smoothstep( R - .03, R + .006, r ) * smoothstep( 1., .55, r ) * p; gl_FragColor = vec4( mix( b, a, clamp( g * 1.2, 0., 1. ) ) * g, 1. ); }` }));
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 2; m.userData = { base: new THREE.Vector3(...at), thin: 1, anim: (o, t, st) => { o.visible = st[key] > .01; o.scale.setScalar(.55 + .45 * st[key]); mat.uniforms.p.value = st[key]; } }; return m; };
// 화소가 무거운 초월 총은 늘 화면에 보이는 왼쪽 겉면의 삼각형부터 그려, 가려질 안쪽을 칠하지 않는다. back: 뒤에서 비스듬히 보는 총은 뒤쪽(+z)도 그만큼 먼저
const nearFirst = (g, back = 0) => { const I = g.index.array, p = g.attributes.position.array, n = I.length / 3, x = new Float32Array(n), out = new I.constructor(I.length); for (let i = 0; i < n * 3; i++) x[i / 3 | 0] += p[I[i] * 3] - back * p[I[i] * 3 + 2]; Uint32Array.from(x.keys()).sort((a, b) => x[a] - x[b]).forEach((t, i) => { for (let c = 0; c < 3; c++) out[i * 3 + c] = I[t * 3 + c]; }); g.setIndex(new THREE.BufferAttribute(out, 1)); return g; };
// 닫힌 조각은 면이 모두 밖을 보게 맞추고, 열린 조각(판, 천)은 뒤집은 짝을 더한다: 앞면만 그려도(FrontSide) 양면을 그린 것과 똑같이 보인다. h는 모서리를 두 번 엇갈려 지나면 0이 되는 합
const oneSide = g => { const I = g.index.array, p = g.attributes.position.array, n = p.length / 3, seen = new Map(), at = new Int32Array(n), up = new Int32Array(n), vol = new Float64Array(n), h = new Float64Array(n), out = []; let m = 0;
  for (let i = 0; i < n; i++) { const q = i * 3, key = Math.round(p[q] * 2e3 + 3e4) + 6e4 * (Math.round(p[q + 1] * 2e3 + 3e4) + 6e4 * Math.round(p[q + 2] * 2e3 + 3e4)); let v = seen.get(key); if (v === undefined) { seen.set(key, v = m++); up[v] = v; } at[i] = v; } // 같은 자리의 꼭짓점은 하나로 센다
  const top = v => { while (up[v] !== v) v = up[v] = up[up[v]]; return v; }, edge = (u, v) => (u * 7919 % 10007) * (v * 104729 % 9973) - (v * 7919 % 10007) * (u * 104729 % 9973);
  for (let i = 0; i < I.length; i += 3) { up[top(at[I[i]])] = top(at[I[i + 1]]); up[top(at[I[i + 1]])] = top(at[I[i + 2]]); }
  for (let i = 0; i < I.length; i += 3) { const a = at[I[i]], b = at[I[i + 1]], c = at[I[i + 2]], t = top(a), A = I[i] * 3, B = I[i + 1] * 3, C = I[i + 2] * 3; h[t] += edge(a, b) + edge(b, c) + edge(c, a);
    vol[t] += p[A] * (p[B + 1] * p[C + 2] - p[B + 2] * p[C + 1]) - p[A + 1] * (p[B] * p[C + 2] - p[B + 2] * p[C]) + p[A + 2] * (p[B] * p[C + 1] - p[B + 1] * p[C]); }
  for (let i = 0; i < I.length; i += 3) { const t = top(at[I[i]]), open = h[t] !== 0; if (open || vol[t] > 0) out.push(I[i], I[i + 1], I[i + 2]); if (open || vol[t] <= 0) out.push(I[i], I[i + 2], I[i + 1]); }
  g.setIndex(out); return g; };
const bakeHeld = k => { const cast = castOf(k), kit = kitOf(k); return cast?.apex ? o => nearFirst(bakeParts(o), cast.back) : kit?.own && kit.main ? o => nearFirst(kit.front ? oneSide(bakeParts(o)) : bakeParts(o), 2.5) : bakeParts; }; // 2.5: 손에 든 총을 보는 눈의 쪽
function bakeGun(w, k) {
  const g = gunModel(w, 99, k), root = painted(new THREE.Group(), k, castOf(k)), movers = g.userData.movers.map(o => { o.parent.remove(o); return o; }), held = new THREE.Group(), wide = g.scale.x, bake = bakeHeld(k), w0 = kin(w); root.add(g);
  const gun = new THREE.Mesh(bake(root), k ? handMat(k) : heldMaterial); held.add(gun); held.userData.gun = gun;
  for (const o of movers) { const u = o.userData, p = o.position.clone(); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(u.fit ? wide : 1, 1, 1); if (u.fit) p.x *= wide; const m = new THREE.Mesh(bake(painted(o, k, castOf(k))), gun.material); m.userData = { anim: u.anim, base: p, thin: u.thin || 1, pearl: u.pearl }; if (castOf(k)?.moon) m.geometry.setAttribute('bz', new THREE.Float32BufferAttribute(new Float32Array(m.geometry.attributes.position.count).fill(p.z), 1)); gun.add(m); }
  if (k && SKINS[k - 1].t > 1) gun.add(auraFor(gun, k)); for (const m of kitOf(k)?.extra?.(w0) || []) gun.add(m); if (g.userData.eye) gun.add(coronaFor(SKINS[k - 1].deco, g.userData.eye)); for (const p of g.userData.panes || []) gun.add(H8.pane(p, wide));
  held.userData.end = endOf(w, k); held.userData.eye = g.userData.eye?.[0]; if (castOf(k)?.requiem) gun.add(RQ.panel(w0), RQ.vial(w0));
  held.userData.at = g.userData.at && ((...a) => { const p = g.userData.at(...a); p[0] *= wide; return p; });
  held.userData.hands = []; held.userData.hold = (i, base) => (held.userData.grips ||= gripGun(held, w, SUIT.bolt, k))[i][base ? 'hold' : 'now']; // 무기고에는 손이 없으니 둘러볼 때 처음 센다
  return held;
}
function animGun(held, k, t, st = REST) {
  skinTime.value = t; const open = Math.max(.001, st.open);
  for (const m of held.userData.gun.children) { const u = m.userData; m.position.copy(u.base); m.scale.set(u.thin * open, open, open); if (PARTS.mag === u.anim || PARTS.slide === u.anim || PARTS.bolt === u.anim || PARTS.pump === u.anim || PARTS.drum === u.anim) m.scale.set(1, 1, 1); u.anim(m, t, st); }
  if (k && SKINS[k - 1].flow && !castOf(k)) held.userData.gun.material.map.offset.x = t * SKINS[k - 1].flow % 1;
}
