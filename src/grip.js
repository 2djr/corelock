// ---- 무기마다 쥐는 법 ---- p 손목의 자리, f 손가락이 뻗는 쪽, n 손등 쪽, e 손목에서 팔꿈치까지, c 손가락(HANDS.full의 값, 닿을 때까지 굽는 손가락은 fit이 정한다). 오른손의 x는 거울이라 HOLD가 뒤집는다
const G_THUMB = [0, 0, 0, 0, 0], TRIGGER = [.62, .8, .5], fingers = (idx, thumb) => [...idx, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...thumb];
const RIGHT = { p: [.02, -1.1, .95], f: [.5, -.2, -.86], n: [.86, 0, .5], e: [2, -2.7, 3.4], c: fingers(TRIGGER, G_THUMB), keep: 1, wrap: 1, press: .2 };
const under = (f, n, z, thumb, e = [-2.1, -2.9, 4.2]) => ({ p: [-.05 - f[0] * .77, -1, z - f[2] * .77], f, n, e, c: fingers([0, 0, 0], thumb), wrap: 1, lift: [-1.6, .9] });
const GRASP = {
  pistol: [RIGHT, { p: [-.85, -1.1, .2], f: [.45, -.05, -.89], n: [-.87, -.25, -.43], e: [-2, -3, 3.2], c: fingers([0, 0, 0], [-.35, -.1, 0, .1, .1]) }],
  knife: [{ p: [.42, .6, .5], f: [0, -.77, -.64], n: [1, 0, 0], e: [1.5, -3.8, 2.4], c: fingers([0, 0, 0], G_THUMB), wrap: 1 }],
  smg: [RIGHT, under([.62, .16, -.77], [-.42, -.9, 0], 0, [-.5, -.3, 0, -.2, .2])],
  carbine: [RIGHT, under([.6, .16, -.78], [-.45, -.89, 0], 0, [-.5, -.3, 0, -.2, .2])],
  rifle: [RIGHT, under([.66, .12, -.74], [-.36, -.93, 0], 0, [-.5, -.3, 0, -.2, .2])],
  shotgun: [RIGHT, under([.8, .12, -.58], [-.3, -.95, 0], 0, [-.7, -.2, 0, -.3, .2])],
  dmr: [RIGHT, under([.74, .08, -.66], [-.2, -.98, 0], 0, [-.5, -.3, 0, -.2, .2])],
  sniper: [RIGHT, under([.8, .06, -.6], [-.12, -.99, 0], 0, [-.5, -.3, 0, -.2, .2])],
  lmg: [RIGHT, under([.78, .1, -.62], [-.22, -.97, 0], 0, [-.5, -.3, 0, -.2, .2])],
}; GRASP.burst = GRASP.magnum = GRASP.pistol; for (const w in TWIN) GRASP[w] = GRASP[TWIN[w]];
const HAND = 1.28, PALM = new THREE.Vector3(0, -.3, -.62).multiplyScalar(HAND); // 총을 쥐는 손의 크기, 손목에서 손바닥 가운데까지
const FIRM = Object.values(PARTS), gunTris = (gun, p, r = 3.4) => { const o = []; for (const m of [gun, ...gun.children]) { const g = m.geometry, a = g?.attributes.position, I = g?.index?.array; if (!m.isMesh || !I || !a || m.userData.fx || !g.attributes.normal || m !== gun && !FIRM.includes(m.userData.anim)) continue; const b = m === gun ? [0, 0, 0] : m.userData.base.toArray(), A = a.array; for (let i = 0; i < I.length; i += 3) { const x = I[i] * 3; if (g.attributes.pv && (g.attributes.fe.getX(I[i]) > 4 || g.attributes.gloss.getX(I[i]) < 0)) continue; /* 5단계의 칼날과 빛줄은 쥐는 자리가 아니다 */ if (Math.abs(A[x] + b[0] - p.x) > r || Math.abs(A[x + 1] + b[1] - p.y) > r || Math.abs(A[x + 2] + b[2] - p.z) > r) continue; for (let j = 0; j < 3; j++) { const q = I[i + j] * 3; o.push(A[q] + b[0], A[q + 1] + b[1], A[q + 2] + b[2]); } } } return o; };
// 이 총을 쥔 두 손 [오른손, 왼손]. hand.hold: 쥔 자세, hand.now: 지금 자세(초월 둘러보기의 손이 여기서 이어받는다)
function gripGun(held, key, colors, k) { // kit.grasp: 이 총만의 왼손 자리, kit.grip: 손잡이 자리가 다른 총이 오른손을 옮기는 만큼
  const gun = held.userData.gun, V = a => new THREE.Vector3(...a), sides = [];
  GRASP[key].forEach((g, i) => { const own = i && k && kitOf(k)?.grasp; if (own) g = { ...g, ...own }; const m = i ? 1 : -1, flip = a => [a[0] * m, a[1], a[2]], hand = HANDS(colors, HAND), p = V(g.p); if (i && !own && GUNX[key][1]) p.z += GUNX[key][1]; if (!i && k && kitOf(k)?.grip) p.add(V(kitOf(k).grip));
    let tris = gunTris(gun, p); if (i && !GUNX[key][1]) tris = tris.concat(HANDS.shell(sides[0])); if (m < 0) for (let j = 0; j < tris.length; j += 3) tris[j] *= -1; p.x *= m;
    hand.root.scale.x = m; const h = hand.hold = HANDS.fit(tris, { p, q: KITH.fx.face(V(flip(g.f)), V(flip(g.n))), elbow: p.clone().add(V(flip(g.e))), curl: g.c, size: HAND, press: g.press, lift: g.lift, keep: g.keep, wrap: g.wrap }); h.f = V(flip(g.f)); hand.pose(h); hand.now = { p: h.p, q: h.q, e: h.elbow, c: h.curl }; sides.push(hand); });
  return sides;
}
window.classGun = deco => { const k = SKINS.findIndex(s => s.deco === deco) + 1, w = (SKINS[k - 1].guns || ['rifle'])[0], held = bakeGun(w, k), st = gunMotion(w, 5, { k, sk: deco }); return { obj: held, mag: PARTS.mag, step: (t, o) => { Object.assign(st.st, o); moveGun(held, k, t, w, st); } }; }; // 마무리(classfin.js)에서 크게 키워 쓰는 게임 속 총 그대로
window.paradox.model = () => { const k = SKINS.findIndex(s => s.deco === 'paradox') + 1, held = bakeGun('rifle', k), rest = gunMotion('rifle', 5, { k, sk: 'paradox' }), at = window.paradox.last.p, far = m => m.userData.base && !m.userData.fx ? Math.hypot(...['x', 'y', 'z'].map((c, i) => m.userData.base[c] - at[i])) : 99, box = held.userData.gun.children.reduce((a, b) => far(b) < far(a) ? b : a); box.userData.anim = o => { o.scale.setScalar(.0001); }; return { obj: held, at: box.userData.base.toArray(), step: t => moveGun(held, k, t, 'rifle', rest) }; }; // 마무리(paradoxfin.js)에 나오는 총. 마지막 계단 칸은 그쪽이 도시가 든 상자로 바꾼다
function makeHeldModel(key, colors, k) {
  const held = bakeGun(key, k), sides = held.userData.grips = gripGun(held, key, kitOf(k)?.sleeve || colors, k); held.userData.hands = sides.map(h => h.root); held.add(...held.userData.hands); held.traverse(m => { m.renderOrder = -3; }); return held; // 가까운 것부터 그려 가려질 곳을 두 번 칠하지 않는다: 손 → 사람 → 건물 → 담 → 먼 풍경 → 바닥 → 하늘
}
// 칼은 날을 세워 든다: [자리 셋, 돌림 셋]
const KNIFE_UP = [.35, -.1, .1, 1.15, .55, 0];
// 칼로 베기: [때, 손의 자리 셋, 날이 향하는 쪽 셋]. 팔 전체로 화면을 가로지르고, 날은 손보다 조금 늦게 따라온다. 오른쪽 위에서 왼쪽 아래로, 이어 베면 왼쪽에서 되받아 오른쪽 위로
const CUTS = [[[.05, 1.5, 1.1, .5, .35, .9, .25], [.1, -.4, .9, -1.6, .1, .85, -.5], [.15, -3.2, -.2, -1.7, -.5, .5, -.7], [.2, -4.5, -1, -.7, -.85, .1, -.5], [.29, -4.6, -1.7, .1, -.9, .1, -.2], [.42, -2.2, -1.7, .4, -.75, .6, -.1]],
  [[.06, -4.2, -.9, -.2, -.95, .2, .1], [.11, -2.4, -.2, -1.6, -.7, .5, -.5], [.16, .1, .6, -1.7, -.1, .75, -.65], [.21, 1.9, 1.1, -.9, .45, .85, -.3], [.3, 2.2, .8, -.1, .45, .9, 0], [.42, 1.2, .2, .1, 0, .95, 0]]], SLASH = .58, KD = new THREE.Vector3(), KE = new THREE.Vector3(), KQ = new THREE.Quaternion(), KZ = new THREE.Vector3(0, 0, 1);
// 자리 p에서 날이 d를 향할 때 칼의 돌림: 주먹과 칼이 처음 쥔 각도(grip) 그대로라 손 안에서 칼이 미끄러지지 않는다
const fistAt = (h, p, q) => { KE.copy(h.elbow); KE.x *= -1; KE.sub(p).applyQuaternion(KQ.copy(q).invert()); KE.x *= -1; const t = fistTurn(h, KE); return 2 * Math.atan2(t.z, t.w); };
const bladeAt = (h, grip, v) => { const p = new THREE.Vector3(v[0], v[1], v[2]), q = new THREE.Quaternion().setFromUnitVectors(KE.set(0, 0, -1), KD.set(v[3], v[4], v[5]).normalize()); for (let i = 0; i < 3; i++) q.multiply(KQ.setFromAxisAngle(KZ, grip - fistAt(h, p, q))); return { p, q }; };
// 벤 뒤 s초. 다시 베면 지금 자리에서 이어서 움직인다. 돌려주는 at(때)는 그 순간의 { p, q }
function knifeSwing(held, s, n, home, cuts = CUTS) {
  const u = held.userData; if (!(s < SLASH)) { u.cut = null; return; } const h = u.hold(0, 1), H0 = HQ1.setFromEuler(new THREE.Euler(home[3], home[4], home[5])).clone(), base = [home[0], home[1], home[2], ...KD.set(0, 0, -1).applyQuaternion(H0).toArray()];
  if (u.cut?.n !== n) u.cut = { n, i: u.cut ? 1 - u.cut.i : 0, from: u.cut?.last || base, grip: fistAt(h, new THREE.Vector3(...home), H0) };
  const c = u.cut, keys = [[0, ...c.from], ...cuts[c.i], [SLASH, ...base]], at = t => bladeAt(h, c.grip, glide(t, keys)); c.last = glide(s, keys); const o = at(s); held.position.copy(o.p); held.quaternion.copy(o.q); return at;
}
// 손이 총을 떠나는 동안의 자세. 탄창을 쥐는 손, 산탄을 밀어 넣는 손, 총 옆면을 만지는 손
const HQ1 = new THREE.Quaternion(), HQ2 = new THREE.Quaternion(), HV1 = new THREE.Vector3(), HV2 = new THREE.Vector3(), HV3 = new THREE.Vector3(), HV4 = new THREE.Vector3(), HM1 = new THREE.Matrix4(), handTo = (f, n) => KITH.fx.face(new THREE.Vector3(...f), new THREE.Vector3(...n)), AWAY = { 1: [handTo([.3, .25, -.9], [-.95, .1, -.3]), [.55, .5, .62]], 2: [handTo([.5, .4, -.8], [-.35, -.9, -.2]), [.4, .4, .5]], 0: [handTo([.35, .35, -.87], [-.9, .35, -.2]), [.15, .16, .34]], free: [handTo([.1, .1, -1], [1, .3, 0]), [.2, .3, .45]] };
const fistTurn = (h, elbow) => { HV4.copy(PALM).applyQuaternion(h.q).add(h.p).sub(elbow); return HQ2.setFromAxisAngle(HV2.set(0, 0, 1), Math.atan2(HV4.y, HV4.x) - Math.atan2(h.f.y, h.f.x)); };
function poseHands(held, w, mo) { // 총이 제자리를 잡은 뒤에 부른다. mo.left, mo.right: 쥔 자리에서 옮긴 거리. 멀어질수록 쥔 손이 풀리고, 돌아오면 다시 감싼다
  if (!held.userData.grips || !mo) return; const [R, L] = held.userData.grips, r = mo.right, l = mo.left, knife = w === 'knife', pump = kin(w) === 'shotgun' ? mo.st.rack * 1.1 : 0, far = (x, y, z) => { const u = Math.min(1, Math.hypot(x, y, z) / 1.3); return u * u * (3 - 2 * u); }; held.updateMatrix(); HM1.copy(held.matrix).invert();
  // 팔꿈치는 몸에 붙어 있다: 총이 어디로 돌든 팔은 늘 같은 어깨 쪽에서 뻗어 온다
  const move = (hand, m, dx, dy, dz, g, [q, c], extra) => { const h = hand.hold; HV3.copy(h.elbow); HV3.x *= m; HV3.y += Math.min(0, dy) * .9; HV3.applyMatrix4(HM1); HV3.x *= m; HQ1.copy(h.q); HV1.copy(PALM).applyQuaternion(h.q).add(h.p);
    if (knife) { // 주먹은 손잡이를 축으로 돌아 팔이 뻗은 쪽을 따라간다. 날이 어디를 향해도 손목이 꺾이지 않는다
      HQ1.premultiply(fistTurn(h, HV3)); HV1.applyQuaternion(HQ2); }
    HQ1.slerp(q, g); HV1.x += dx * m; HV1.y += dy; HV1.z += dz; HV1.sub(HV2.copy(PALM).applyQuaternion(HQ1));
    const curl = g > 0 ? HANDS.mixed(h.curl, c, g) : h.curl.slice(); extra?.(curl); hand.now = { p: HV1.clone(), q: HQ1.clone(), e: HV3.clone(), c: curl }; hand.pose({ p: HV1, q: HQ1, elbow: HV3, curl }); };
  const press = Math.min(1, mo.st.kick) * .3; move(R, -1, ...r, far(...r), AWAY.free, !knife && press > .01 ? c => { c[0] += press * .5; c[1] += press; } : null);
  if (L) { L.root.visible = mo.showLeft; if (mo.showLeft) move(L, 1, l[0], l[1], l[2], mo.st.under ? 0 : far(l[0], l[1], l[2] - pump), AWAY[mo.st.grab || 0], mo.st.thumb ? c => { c[12] += .6 * mo.st.thumb; c[15] += .3 * mo.st.thumb; } : null); }
}
const headGeo = new THREE.SphereGeometry(6.3, 14, 10), coatGeo = new THREE.CylinderGeometry(4.3, 5.6, 12, 14, 1, true), blobMat = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.3, depthWrite: false });
const devMat = [new THREE.MeshBasicMaterial({ color: '#ff4444' }), new THREE.MeshBasicMaterial({ color: '#ffd166' })];
const zoneGeo = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
