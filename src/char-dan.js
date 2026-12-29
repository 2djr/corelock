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
