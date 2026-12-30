// ---- 그믐 ----
const VIOLET = '#a97bff', NIGHTFALL = '#1c1230', shades = new Map(); // shades: 남겨 둔 그림자와 그림자 기사 { g, x, y, z, ... }
const umbraMat = ['#8a7bff', '#ff4f8a'].map(c => { const m = shadeMat(c, 1.5), f = m.onBeforeCompile; m.customProgramCacheKey = () => 'umbra'; m.onBeforeCompile = sh => { f(sh); sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = vec3( .17, .12, .3 ) * ( .35 + .65 * dot( vColor.rgb, vec3( .333 ) ) );'); }; return m; }); // 그림자의 몸: 옷 색을 지운 어둠. 가장자리 빛이 우리 편은 보라, 적은 붉은빛
const umbraEye = new THREE.SphereGeometry(.62, 6, 5), sNum = id => typeof id === 'string' && id.startsWith('gs-') ? +id.slice(3) : 0;
const maskOf = id => { const o = toolBy('geumeum2', id); return o && toolAge(o) < 6 ? o : null; };
function maskLook(id, q) { // 빌린 모습: 상대 편 눈에만 쓰러진 자기편으로 보인다
  const o = S.my?.t != null && q.t !== S.my.t && maskOf(id), d = o && S.roster.find(r => r.id === o[6][0]); return d ? { t: S.my.t, c: d.c, n: d.n, sk: 0 } : null;
}
function makeShade(n, c, team, knight) {
  const g = makeModel({ n: '', t: team, c, w: 'rifle', id: 'gs-' + n }), u = g.userData, m = umbraMat[foeOf(team)]; for (const o of g.children) if (o.isSkinnedMesh && o !== u.sil) o.material = m; u.tag.visible = false; u.gun.clear(); u.gun.material = m; if (u.blade) u.blade.visible = false; if (u.bow) u.bow.visible = false;
  for (const s of [-1, 1]) { const e = new THREE.Mesh(umbraEye, gmat(foeOf(team) ? '#ff9ac0' : '#d9c2ff')); e.position.set(4.6, 17.2, s * 1.5); u.ub.add(e); }
  if (knight) { u.gun.visible = false; u.sword = new THREE.Mesh(kitGeo('umbra'), heldMaterial); u.ub.add(u.sword); } return g;
}
function smokeUp(x, y, h, k = 1) { emit('puff', 14 * k, { x, y, h: h + 4, hr: 30, r: 12, v: 40, up: [10, 60], life: [.5, 1], s: [10, 26], c: [NIGHTFALL, '#33205c'], a: .75, dr: 1.4 }); emit('spark', 16 * k, { x, y, h: h + 6, hr: 34, r: 12, up: [30, 130], life: [.35, .8], s: [2.4, 1], c: [VIOLET, '#e2d2ff'], st: 1 }); }
function geumeumSeen({ t, v, z = 0 }, now) {
  if (t === 'unmask') { const [id, x, y] = v; at('gmask', { x, y }, 1100); smokeUp(x, y, z - fl0(x, y)); emit('shard', 16, { x, y, h: z - fl0(x, y) + 8, hr: 34, r: 10, v: 90, up: [10, 120], life: [.4, .8], s: [5, 2], c: [NIGHTFALL, VIOLET], g: 300, spin: 8 }); if (id === myId) note('빌린 모습이 풀렸습니다'); return; }
  const [k, n, x, y, a, b, c] = v, s = shades.get(n);
  if (k === 1) { const f = M.floor(a, b, z), q = others.get(n), p = { x: a, y: b }; if (n === myId) { me.x = a; me.y = b; me.z = f; me.vz = me.wvx = me.wvy = 0; me.rope = null; me.gsT = now; } else if (q) Object.assign(q, { x: a, y: b, z: f, tx: a, ty: b, tz: f }); at('gwalk', p, 1100); smokeUp(x, y, 0); smokeUp(a, b, f - fl0(a, b), 1.4); kitWave(a, b, 60, 'geumeum', now); return; }
  if (k === 4) { if (n === myId) note('우리 편이 쓰러져 그림자가 끊겼습니다'); return; }
  if (k === 2) { at('gpop', { x, y }, 1100); smokeUp(x, y, z - fl0(x, y), a ? 2 : 1.2); if (s) { dropModel(s.g); shades.delete(n); } return; }
  if (!s) return; if (k === 3) { s.shotT = now; at('gshot', { x, y }, 1000, .8, { rate: jit() }); beam([x, z + 27, y], [a, c + 24, b], 4, VIOLET, .16, { w1: 1 }); beam([x, z + 27, y], [a, c + 24, b], 1.4, '#f0e6ff', .12); emit('spark', 6, { x: a, y: b, h: c - fl0(a, b) + 24, v: 90, up: [0, 90], life: [.15, .3], s: [2, 1], c: [VIOLET], st: 1 }); if (Math.hypot(me.x - a, me.y - b) < 30 && S.my?.al) lastShot = { x, y, t: now }; }
  else if (k === 5) { s.upT = now; at('gblade', { x, y }, 900, .8); } else { s.cutT = now; at('dslit', { x, y }, 1100, .8, { rate: .8 }); beam([s.x, s.z + 44, s.y], [x, s.z + 12, y], 8, VIOLET, .2, { w1: 1 }); }
}
function knightPose(s, now) { // 칼을 든다(0.35초) → 내려친다 → 다시 비껴 든다
  const up = (now - s.upT) / 1000, cut = (now - s.cutT) / 1000, rest = [8, 6, 3.4, .15, 0, -.45], hi = [3, 14, 3, 0, 0, .95], lo = [11, 5, 2, 0, 0, -1.95], mix = (a, b, u) => { const e = sstep(0, 1, u); return a.map((v, i) => v + (b[i] - v) * e); };
  return cut < up ? cut < .12 ? [mix(hi, lo, cut / .12), 1 - cut / .12] : [mix(lo, rest, (cut - .2) / .4), 0] : up < 1 ? [mix(rest, hi, up / .2), Math.min(1, up / .2)] : [rest, 0];
}
function geumeumFrame(now, dt) {
  const live = new Set();
  for (const o of S.tools || []) { const [x, y, , key, team, , to, a, , z = 0, by] = o; if (key !== 'geumeum1' && key !== 'geumeum3') continue; const n = to[0], kn = key === 'geumeum3', t = toolAge(o); if (t > (kn ? 10 : 12) + .5) continue; live.add(n); M.ref = z;
    let s = shades.get(n); if (!s) { s = { g: makeShade(n, to[2], team, kn), x, y, z, t: team, kn, upT: -1e9, cutT: -1e9, shotT: 0, hitT: 0, hp: to[1], a, vis: true, spd: 0 }; shades.set(n, s); if (kn) at('grise', { x, y }, 1200, .8); }
    if (to[1] < s.hp) s.hitT = now; s.hp = to[1]; const k = Math.min(1, dt * 9), px = s.x, py = s.y; s.x += (x - s.x) * k; s.y += (y - s.y) * k; s.z += (z - s.z) * k; s.a += Math.atan2(Math.sin(a - s.a), Math.cos(a - s.a)) * Math.min(1, dt * 12); s.spd += (Math.hypot(s.x - px, s.y - py) / Math.max(dt, .001) - s.spd) * Math.min(1, dt * 8);
    const up = sstep(0, kn ? .8 : .35, t), { g } = s, u = g.userData, f = fl0(s.x, s.y); g.position.set(s.x, s.z - 44 * (1 - up), s.y); g.rotation.y = -s.a; g.visible = Math.hypot(s.x - camera.position.x, s.y - camera.position.z) > 14; detailFor(g); u.gun.visible = !kn;
    animModel(g, { spd: s.spd > 15 ? s.spd : 0, fwd: 1, shotT: s.shotT, hitT: s.hitT }, now, dt); if (kn) { const [p, hi] = knightPose(s, now); setBlade(u.sword, p, 1); for (const m of u.arms) m.rotation.z += 1.5 * hi; }
    decal('geumeum0', s.x, s.y, kn ? 26 + 14 * (1 - up) : 20, now / 1400, .8, s.z - f + 1.2); emit('puff', rate(kn ? 7 : 5, dt), { x: s.x, y: s.y, h: s.z - f + 6, hr: 30, r: 9, up: [6, 26], life: [.6, 1.1], s: [6, 17], c: [NIGHTFALL, '#33205c'], a: .5 }); if (up < 1) emit('spark', rate(60, dt), { x: s.x, y: s.y, h: 2, r: 20, edge: 1, up: [60, 190], life: [.3, .6], s: [2.2, 1], c: [VIOLET, '#e2d2ff'], st: 1.2 });
    if (kn && up === 1) for (const [w, h, c] of [[1, 3, '#0b0716'], [s.hp / 100, 2, foeOf(team) ? '#ff4657' : '#6de38b']]) { const m = addM(unitBox, null, c, h > 2 ? .6 : .95); m.scale.set(22 * w + (h > 2 ? 1 : 0), h, .3); m.position.set(s.x, s.z + 53, s.y); m.quaternion.copy(camera.quaternion); m.renderOrder = h > 2 ? 4 : 5; dyn.add(m); }
  }
  M.ref = me.z; for (const [n, s] of shades) if (!live.has(n)) { smokeUp(s.x, s.y, s.z - fl0(s.x, s.y), .7); dropModel(s.g); shades.delete(n); }
}
const shadeTargets = () => [...shades, ...dolls].map(([n, s]) => ['gs-' + n, s]);
function hitShade(id, melee) { const n = sNum(id), s = shades.get(n) || dolls.get(n); if (!s) return false; send({ t: 'khit', id: n, melee: melee ? 1 : 0 }); hitMark = { part: 'body', id, t: performance.now() }; s.hitT = hitMark.t; emit('puff', 5, { x: s.x, y: s.y, h: s.z - fl0(s.x, s.y) + 24, r: 6, v: 50, life: [.3, .6], s: [6, 14], c: [NIGHTFALL, VIOLET], a: .7 }); hitSound('body'); return true; } // 얼마나 닳았는지는 서버가 정한다
function geumeumText() {
  const m = maskOf(myId), st = toolBy('geumeum0', myId); if (m) { const d = S.roster.find(r => r.id === m[6][0]); return `빌린 모습 ${(6 - toolAge(m)).toFixed(1)}초 · 상대에게는 ${d ? d.n : '자기편'} 님으로 보입니다`; }
  if (st && toolAge(st) < 1) { const d = S.roster.find(r => r.id === st[6][0]); return `${(1 - toolAge(st)).toFixed(1)}초 뒤 ${d ? d.n : '우리 편'} 님의 그림자로`; }
}
