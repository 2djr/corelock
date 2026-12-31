// ---- 사진 총: 기준 그림에서 뜬 입체 조각(relief.js, tools/relief.py가 만든다)을 총마다 길이에 맞춰 늘이고 줄여 붙인다. 좌표는 그림의 픽셀이고 83픽셀이 길이 1 ----
const unpack = (s, T) => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < a.length; i++) a[i] = t.charCodeAt(i); return new T(a.buffer); };
function castGeo(R, name, lo, to, keep, side = 1) { // to(px, py, 두께 쪽) = [x, y, z]. 앞면만 적혀 있으므로 뒷면과, 잘린 자리의 옆면을 여기서 만든다
  const p = R[lo ? 'lo' : 'hi'].find(p => p.n === name), v = p.V || (p.V = unpack(p.v, Int16Array)), f = p.F || (p.F = unpack(p.f, Uint16Array)), n = v.length / 3, off = p.o || 0, back = off ? .7 : 1, P = new Float32Array(n * 6), U = new Float32Array(n * 4), T = [];
  for (let i = 0; i < n; i++) { const x = v[i * 3] / 16, y = v[i * 3 + 1] / 16, h = v[i * 3 + 2] / 4096; P.set(to(x, y, side * (off + h)), i * 3); P.set(to(x, y, side * (off - h * back)), (i + n) * 3); const t = p.t || p.s && [0, 0, ...p.s], x2 = p.t ? t[0] - x : x; U[i * 2] = (x2 + (t ? t[2] : 0)) / R.w; U[(i + n) * 2] = (x + (t ? t[2] : 0)) / R.w; U[i * 2 + 1] = 1 - (y + (t ? t[3] + t[1] * (x2 - x) : 0)) / R.h; U[(i + n) * 2 + 1] = 1 - (y + (t ? t[3] : 0)) / R.h; } // t: 글씨 판. 오른쪽 면도 바로 읽히게 뒤집는다. s: 그림의 다른 자리에 옮겨 둔 색
  for (let i = 0; i < f.length; i += 3) if (!keep || keep((v[f[i] * 3] + v[f[i + 1] * 3] + v[f[i + 2] * 3]) / 48, (v[f[i] * 3 + 1] + v[f[i + 1] * 3 + 1] + v[f[i + 2] * 3 + 1]) / 48)) T.push(f[i], f[i + 1], f[i + 2]);
  let area = 0; const edge = new Set(), I = []; for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [T[i] * 3, T[i + 1] * 3, T[i + 2] * 3]; area += (P[b + 1] - P[a + 1]) * (P[c + 2] - P[a + 2]) - (P[b + 2] - P[a + 2]) * (P[c + 1] - P[a + 1]); }
  const flip = area * side < 0; for (let i = 0; i < T.length; i += 3) { const [a, b, c] = flip ? [T[i], T[i + 2], T[i + 1]] : [T[i], T[i + 1], T[i + 2]]; I.push(a, b, c, a + n, c + n, b + n); edge.add(a * 65536 + b).add(b * 65536 + c).add(c * 65536 + a); }
  for (const e of edge) { const a = Math.floor(e / 65536), b = e % 65536; if (!edge.has(b * 65536 + a) && Math.max(v[a * 3 + 2], v[b * 3 + 2]) > 8) I.push(b, a, a + n, b, a + n, b + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i < n; i++) if (v[i * 3 + 2] < 12) { const j = i + n, m = new THREE.Vector3(N.getX(i) + N.getX(j), N.getY(i) + N.getY(j), N.getZ(i) + N.getZ(j)); if (m.lengthSq() > .02) { m.normalize(); N.setXYZ(i, m.x, m.y, m.z); N.setXYZ(j, m.x, m.y, m.z); } } // 앞뒤가 만나는 윤곽은 둥글게 잇는다
  g.userData.uv = 1; return g;
}
const joined = ks => x => { let i = 1; while (i < ks.length - 1 && ks[i][0] < x) i++; const a = ks[i - 1], b = ks[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }; // [[픽셀, z], ...]를 곧게 잇는다
// 그림을 옆에서 그대로 비춘다: 가운데가 (px, py), 길이 1이 sx, sy 픽셀
const beamed = (R, g, px, py, sx, sy) => { const P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, (px + P.getZ(i) * sx) / R.w, 1 - (py - P.getY(i) * sy) / R.h); g.userData.uv = 1; return g; };
const drumOn = ({ part, skin, gold, R, detail }, X, Y, Z, r) => { // 가로로 눕힌 진짜 북: 양쪽 가죽은 그림의 구름 무늬
  const n = detail ? 32 : 14, w = r * .62; part(onWrap(R, [572, 34, 612, 82], new THREE.CylinderGeometry(r * .95, r * .95, w * 2, n, 1, true).rotateZ(P2), (u, v) => [fold(u * 16), v]), skin, X, Y, Z);
  for (const e of [-1, 1]) { part(beamed(R, new THREE.CircleGeometry(r * .93, n).rotateY(e * P2), 645, 58, 36 / r, 45 / r), skin, X + e * w * 1.02, Y, Z); for (const [q, t, a] of [[1, .1, .96], [.93, .045, 1.08]]) part(new THREE.TorusGeometry(r * q, r * t, 6, n), gold, X + e * w * a, Y, Z).rotation.y = P2; if (detail > 1) for (let i = 0; i < 12; i++) { const a = i * TAU / 12; part(Sp(r * .055, 6, 5), gold, X + e * w * .86, Y + Math.sin(a) * r * 1.04, Z + Math.cos(a) * r * 1.04); } }
};
const planetOn = ({ part, skin, gold, steel, R, detail, moving }, Y, Z, r) => { // 고리 두른 행성: 겉은 그림의 행성을 양옆에서 비춘 것. 은빛 고리와 별은 따로 돈다
  const n = detail > 1 ? 48 : detail ? 28 : 12, brass = pm('#b98a4e', .3, .7), ring = (a, t, m, q) => { const o = part(new THREE.TorusGeometry(a, t, detail ? 6 : 4, n).rotateX(P2), m, 0, Y, Z); o.scale.y = q; o.rotation.set(-.36, 0, -.16); };
  part(beamed(R, Sp(r, detail ? 28 : 12, detail ? 18 : 8), 694, 45, 40 / r, 40 / r), skin, 0, Y, Z); ring(r * 1.72, r * .16, brass, .2); ring(r * 1.98, r * .08, brass, .34); if (!detail) return;
  for (const e of [-1, 1]) moving((o, t, st) => { o.rotation.set(e * (t * .7 + st.turn), .5 * e, e * .5); }, [0, Y, Z], () => { part(new THREE.TorusGeometry(r * (1.24 + e * .07), r * .045, 6, 40), steel, 0, Y, Z).rotation.y = P2; for (const v of [0, Math.PI]) { const s = part(octGeo, steel, 0, Y + Math.sin(v) * r * (1.24 + e * .07), Z + Math.cos(v) * r * (1.24 + e * .07)); s.scale.setScalar(r * .15); } });
};
const ramOn = ({ part, side, put, z, y, S, lit, skin, R, th, u, lo, detail, moving }) => { // 양의 두 뿔과 볏은 뿌리에서 벌어지고, 뿔 가운데의 별은 떠서 천천히 돈다
  if (S === 1) put('mark', lo, (x, v, d) => [d, y(v), z(x)], null, 1); const s = S < 1 ? .5 : 1, w = S < 1 ? .8 : 1; for (const e of [1, -1]) {
    for (const [n, i, at] of [['horn', 3, [500, 150]], ['crest', 2, [450, 128]]]) moving((o, t, st) => { o.rotation.set(0, 0, 0); o.rotation.y = e * (.05 * st.wing + .012 * Math.sin(t * 1.1)); o.rotation.z = -e * (.22 * st.wing + (i < 3 ? .012 : .008) * Math.sin(t * 1.3 + i)); }, [.3 * e * w, y(at[1]), z(at[0])], () => side(CAST.ram.parts[i], z, y, s, e));
    const at = [.62 * th * w * e, y(150) + 29 / u * s, z(500) + 116 / u * s]; if (S < 1) at[0] = .5 * e * th; moving((o, t, st) => { o.rotation.set(0, e * (t * .5 + st.turn), 0); o.position.y += .035 * s * Math.sin(t * 1.9 + e); }, at, () => {
      for (const q of [1, -1]) part(castGeo(R, 'star', lo, (x, v, d) => [at[0] + d * th * q * s, at[1] + (121 - v) / u * s, at[2] + (x - 616) / u * s]), skin, 0, 0, 0); if (detail) part(new THREE.TorusGeometry(.54 * s, .016 * s, 4, detail > 1 ? 36 : 16).rotateY(P2), lit, ...at).rotation.set(.5, .5 * e, 0); });
  }
};
// 조각 [이름, 붙는 자리(픽셀), 바깥으로 벌어지는 정도, 권총에도 있나]. blade: 칼날로 쓰는 조각 [이름, 뿌리, 크기]
const CAST = { // mag: 그림에 탄창이 없는 총의 탄창 자리에 다는 것, more: 그 밖에 더 다는 것, pw: 권총에서 구간마다 줄이는 정도 // wrap: 칼날, 회전 탄창, 덮개를 감쌀 무늬가 있는 자리 [왼쪽, 위, 오른쪽, 아래]
  thunder: { gold: '#c08a36', wrap: [940, 40, 1010, 74], parts: [], kn: [[486, -2.5], [562, -1.05], [700, -1.1], [868, 1.15]], more: t => t.part(wrapped(t.R, [350, 40, 470, 66], .3 * (t.S > .9 ? 1 : .7), t.z(700) - t.z(545), 1.5), t.skin, 0, t.y(57), (t.z(700) + t.z(545)) / 2), mag: t => drumOn(t, 0, t.y(56), t.z(628), .86 * t.S) },
  deep: { gold: '#b98744', wrap: [840, 34, 896, 56], parts: [], pw: [.12, .3, .7, .7], hang: 1, kn: [[690, -2.6], [790, -.95], [886, 1.15]] },
  galaxy: { gold: '#a49fb4', wrap: [392, 24, 512, 58], parts: [], kn: [[332, -2.6], [376, -1.7], [540, 1.15]], more: t => planetOn(t, t.y(45), t.z(691), .66 * t.S) },
  tiger: { gold: '#bf8a38', wrap: [470, 24, 550, 60], parts: [], jaw: 1, pw: [0, 1, 1, 1], kn: [[556, -2.7], [700, -.8], [868, 1.15]] },
  jade: { gold: '#bf8f42', wrap: [300, 92, 480, 142], parts: [], kn: [[566, -2.6], [640, -1.2], [858, 1.15]] },
  frost: { gold: '#a9acc4', wrap: [280, 94, 460, 130], parts: [], kn: [[545, -2.6], [640, -1.1], [880, 1.15]] },
  fox: { wrap: [500, 84, 622, 124], parts: [['ear', 350, 80, .35, 1], ['tassel', 470, 146, 0], ...[1, 2, 3, 4, 5, 6].map(i => ['tail' + i, 868, 110, .12])], blade: ['tail3', 948, 125, 1.05] },
  orrery: { wrap: [242, 72, 462, 124], parts: [] }, phoenix: { wrap: [940, 78, 1090, 112], parts: [['wing', 672, 112, .3, 1], ['plume', 800, 150, .1]], blade: ['wing', 660, 100, .95] },
  xmas: { wrap: [452, 74, 716, 116], parts: [['antler', 285, 56, .55, 1], ['ear', 300, 60, .3, 1], ['bell', 398, 156, 0], ['holly', 420, 100, 0, 1], ['bow', 890, 90, .1]] },
  dragon: { wrap: [400, 92, 556, 134], parts: [['jaw', 150, 135, 0, 1], ['antler', 262, 72, .5, 1], ['mane', 345, 80, .35], ['beard', 195, 140, 0, 1], ['fin', 975, 110, .1], ['fin2', 905, 95, .1]], blade: ['fin', 960, 110, 1.15] },
  ram: { gold: '#33363e', pw: 1, wrap: [150, 162, 330, 216], kn: [[345, -2.75], [500, -1.3], [760, -.9], [960, 1.15]], parts: [['fang', 600, 186, .05, 1], ['ear', 490, 150, .25, 1], ['crest', 440, 128, .45, 1, 1], ['horn', 500, 150, .4, 1, 1]], blade: ['fang', 640, 182, -1.5], more: ramOn, pump: ({ part, slab, iron, lit, skin, R }, z) => { slab(iron, .74, .5, 2, 0, -.56, z, .12); for (const e of [-1, 1]) { slab(lit, .05, .07, 1.7, .37 * e, -.5, z, .02); for (let i = 0; i < 5; i++) slab(iron, .1, .3, .14, .38 * e, -.66, z - .72 + i * .36, .03); } } }, // 산탄총은 머리를 가리지 않게 턱 밑의 받침을 당긴다
  leviathan: { gold: '#8a6a3c', wrap: [354, 154, 518, 190], parts: [], kn: [[665, -2.6], [745, -1.1], [925, 1.15]], more: t => S16.MORE.leviathan(t) },
  madhouse: { gold: '#b9ae9c', wrap: [679, 111, 843, 140], parts: [], kn: [[655, -2.6], [735, -1.1], [915, 1.15]], more: t => S16.MORE.madhouse(t) },
  carnivora: { gold: '#7d8a3a', wrap: [456, 121, 620, 157], parts: [], kn: [[680, -2.6], [760, -1.1], [940, 1.15]], more: t => S16.MORE.carnivora(t) },
  blackbox: { gold: '#8d8880', wrap: [405, 117, 569, 153], parts: [], kn: [[690, -2.6], [770, -1.1], [950, 1.15]], more: t => S16.MORE.blackbox(t) },
  venom: { gold: '#a98a50', wrap: [525, 112, 689, 148], parts: [], kn: [[670, -2.6], [750, -1.1], [930, 1.15]], more: t => S16.MORE.venom(t) },
  organ: { gold: '#c9a55c', wrap: [525, 129, 689, 165], parts: [], kn: [[680, -2.6], [760, -1.1], [940, 1.15]], more: t => S16.MORE.organ(t) },
  relic: { gold: '#8a7448', wrap: [319, 120, 483, 156], parts: [], kn: [[680, -2.6], [760, -1.1], [940, 1.15]], more: t => S16.MORE.relic(t) },
  velvet: { gold: '#cfc4c8', wrap: [225, 129, 389, 165], parts: [], kn: [[655, -2.6], [735, -1.1], [915, 1.15]], more: t => S16.MORE.velvet(t) },
  vending: { gold: '#c4c9cf', wrap: [497, 82, 661, 118], parts: [], kn: [[680, -2.6], [760, -1.1], [940, 1.15]], more: t => S16.MORE.vending(t) },
  strike: { gold: '#c9b48a', wrap: [461, 105, 625, 141], parts: [], kn: [[675, -2.6], [755, -1.1], [935, 1.15]], more: t => S16.MORE.strike(t) },
  honey: { gold: '#b9812a', wrap: [326, 106, 490, 142], parts: [], kn: [[680, -2.6], [760, -1.1], [940, 1.15]], more: t => S16.MORE.honey(t) },
  finalcut: { gold: '#b88a4a', flush: 1, wrap: [418, 146, 582, 182], parts: [], kn: [[655, -2.6], [735, -1.1], [915, 1.15]], more: t => S16.MORE.finalcut(t) },
  claw: { gold: '#e2e2ee', wrap: [507, 91, 671, 127], parts: [], kn: [[735, -2.6], [815, -1.1], [995, 1.15]], more: t => S16.MORE.claw(t) },
  kickflip: { gold: '#c7ccd4', flush: 1, wrap: [560, 108, 724, 144], parts: [], kn: [[655, -2.6], [735, -1.1], [915, 1.15]], more: t => S16.MORE.kickflip(t) },
  medusa: { gold: '#6d5732', own: 1 },
  ironeater: { gold: '#8a7a68', own: 1 },
  pitstop: { gold: '#ff7a2a', own: 1 }, snowglobe: { gold: '#d2a35e', own: 1 }, jackpot: { gold: '#e3b25c', own: 1 },
  nightexpress: { gold: '#c69a4c', own: 1 },
  redline: { gold: '#9da1a8', own: 1 },
  stitches: { gold: '#8a6a3e', own: 1 },
  genesis: { gold: '#b9a06a', wrap: [521, 89, 685, 125], parts: [], kn: [[690, -2.6], [770, -1.1], [950, 1.15]], more: t => S16.MORE.genesis(t) },
};
// 그림의 한 자리를 원통에 감거나(wrapped) 칼날에 편다(bladeGeo). 끝에서 되접어 이음매가 없다
const onWrap = (R, [x0, y0, x1, y1], g, at) => { const U = g.attributes.uv; for (let i = 0; i < U.count; i++) { const [a, b] = at(U.getX(i), U.getY(i), i); U.setXY(i, (x0 + (x1 - x0) * a) / R.w, 1 - (y0 + (y1 - y0) * b) / R.h); } g.userData.uv = 1; return g; }, fold = v => 1 - Math.abs(((v % 2) + 2) % 2 - 1);
const wrapped = (R, box, r, l, rep, n = 24) => onWrap(R, box, new THREE.CylinderGeometry(r, r, l, n * 1, 1, true).rotateX(-P2), (u, v) => [v, fold(u * rep * 2)]);
const turnedGeo = (R, rows, box, rep = 2, n = 26) => onWrap(R, box, new THREE.LatheGeometry(rows.map(([z, r]) => new THREE.Vector2(r, z)), n).rotateX(P2), (u, v) => [v, fold(u * rep * 2)]); // 옆모습 [앞뒤, 반지름]을 돌려 깎는다
function bladeGeo(R, box, L, up, lo, thick, inset = 0) { // up(t), lo(t): 뿌리(0)에서 끝(1)까지 등과 날의 높이. inset만큼 안쪽은 도드라진 무늬 판
  const n = 18, m = 6, P = [], U = [], I = []; for (const s of [1, -1]) for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const t = i / n * (1 - inset * .3), q = j / m, a = lo(t), b = up(t), c = (a + b) / 2, h = (b - a) / 2 * (1 - inset), v = q * 2 - 1; P.push(s * (thick * (1 - Math.abs(v * (1 - inset)) ** 2.4) * (1 - t ** 5) + inset * .04 + .004), c + v * h, -L * t); U.push(i / n, 1 - q); }
  const N = (n + 1) * (m + 1); for (let s = 0; s < 2; s++) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = s * N + i * (m + 1) + j, b = a + m + 1; I.push(...(s ? [a, a + 1, b, a + 1, b + 1, b] : [a, b, a + 1, a + 1, b, b + 1])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return onWrap(R, box, g, (u, v) => [u, v]);
}
