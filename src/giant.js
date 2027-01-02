// ---- 거인 술래잡기: 괴물의 모형과 움직임, 할퀴기와 스킬, 화면 안내. 규칙은 rules.js의 "거인 술래잡기" 묶음(GT) ----
// 괴물 번호: 1 거인, 2 작은 괴물, 3 클랜 보스전의 코어 거신(boss.js), 4 숨바꼭질의 물건(props.js). 코어에 물든 바윗덩어리가 살아난 모습이고, 거인은 등에 박힌 코어가 약점이다
const GSPEED = [0, 140, 158, 118, 130], GREACH = [0, 125, 75, 150, 0], GSCALE = [1, 1.9, .86, 2.9, 1], GAB = [{}, { Q: ['돌진', 9], E: ['땅 울리기', 14] }, { Q: ['덮치기', 6] }, {}, { Q: ['다른 물건', 3], E: ['놀리기', 12] }]; // rules.js GT.V, GT.REACH와 같아야 한다 (test.js가 본다)
const inGt = () => S?.qk?.k === 'gt', monOf = id => S?.qk?.mn?.[id] || 0, myMon = () => inTag() && S.my?.al ? monOf(myId) : 0, bigMon = m => m === 1 || m === 3, isBig = q => bigMon(q === me ? myMon() : q?.mon);
const backHit = q => Math.cos(Math.atan2(me.y - q.y, me.x - q.x) - q.a) < -.25; // 거인의 등 쪽에서 맞혔는가. rules.js gtPart와 짝
const hid = (a, b) => craneHid(a, b) || vantaHid3(a, b) || floats3(a, b) && blocked(a, b, floatOf(b), floatOf(a)) || !floats3(a, b) && blocked(a, b) && (!isBig(b) || blocked(a, b, 40)) && (!isBig(a) || blocked(a, b, 0, 25)); // 키 큰 거인은 상자 위로 보이고, 상자 너머를 본다
// ---- 모형 ----
const boulders = {};
function boulderGeo(seed, det) { // 모서리가 깨진 바위 하나. 면마다 밝기가 달라 멀리서도 돌로 읽힌다
  const key = seed + '|' + det; if (boulders[key]) return boulders[key]; const g = new THREE.IcosahedronGeometry(.5, det), p = g.attributes.position, sh = [], H = (x, y, z) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 19.19) * 43758.5; return v - Math.floor(v); };
  for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)].map(a => Math.round(a * 1000) / 1000 + 0), r = .92 + .22 * H(...v); p.setXYZ(i, ...v.map(a => Math.sign(a) * Math.pow(Math.abs(a) * 2, .72) * .5 * r)); }
  g.computeVertexNormals(); for (let i = 0; i < p.count; i += 3) { const k = .8 + .36 * H(i, 3, 7) + (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) * .08; sh.push(k, k, k); } g.userData.shade = sh; return boulders[key] = g;
}
function golemParts(mon, side, fine) { // 조각을 붙이는 도구와 재질
  const m = { a: pm('#474b57', .82, .08), b: pm('#5d626f', .78, .08), d: pm('#262931', .85, .1), s: pm('#8d97a8', .35, .65), hot: gmat(side ? '#4fc3ff' : '#ff7a33'), core: gmat(side ? '#c4f0ff' : '#ffd08a') };
  const add = (geo, mat, [x, y, z], [w, h, d], parent, rot = [0, 0, 0]) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, z); q.scale.set(w, h, d); q.rotation.set(...rot); parent.add(q); return q; };
  let n = mon * 31; const rock = (mat, at, size, parent, rot) => add(boulderGeo(++n, fine ? 1 : 0), m[mat], at, size, parent, rot);
  const spike = (mat, at, r, len, parent, rot) => add(spikeGeo, m[mat], at, [r, len, r], parent, rot); // spikeGeo는 fx-core.js의 것. 끝이 +y를 본다
  return { m, add, rock, spike };
}
const gemGeo = new THREE.OctahedronGeometry(1, 0), clampGeo = new THREE.TorusGeometry(1, .16, 4, 9, 4.7);
function golemArm(K, mon, s, up, el) { // 팔은 +x로 뻗는다. up 어깨, el 팔꿈치
  const { rock, spike, add, m } = K;
  if (bigMon(mon)) {
    rock('a', [.4, .6, s * .5], [8.2, 7.4, 7.4], up); rock('b', [.2, 3.2, s * 1.2], [5.6, 3, 5.2], up, [0, .4, 0]); spike('hot', [-1, 3.6, s * 2], .9, 4, up, [s * .5, 0, .5]); spike('hot', [1.2, 3.8, s * 1.4], .6, 2.6, up, [s * .3, 0, -.2]);
    rock('hot', [4.6, 0, 0], [3.6, 2.8, 2.8], up); rock('b', [5, .5, s * .4], [3.6, 3.8, 3.6], up);
    rock('hot', [0, 0, 0], [3, 3, 3], el); rock('a', [4.4, .3, 0], [8.4, 5.8, 5.6], el); rock('b', [4, 2.4, s * .8], [6, 2.4, 4], el, [0, .2, 0]); rock('hot', [8.4, 0, 0], [2, 3.4, 3.4], el); rock('a', [10.4, 0, 0], [4.8, 5, 5.6], el);
    for (const z of [-1.9, 0, 1.9]) { rock('b', [12.4, .6, z], [2.6, 2, 1.6], el); spike('d', [13.2, .4, z], .75, 3.6, el, [0, 0, -P2 - .35]); } spike('d', [10.6, -1, -s * 2.6], .8, 3.2, el, [0, 0, -P2 - .9]);
    if (mon === 3) { for (const [x, l, r] of [[-1.6, 9, .5], [.8, 7, 0], [2.6, 5, -.4]]) add(gemGeo, m.core, [x, 4.6 + l * .3, s * 2.2], [1.1, l * .55, 1.1], up, [s * .5, 0, r]); for (const x of [2.6, 6.4]) add(clampGeo, m.s, [x, .2, 0], [3.9, 3.9, 6], el, [0, P2, x]); spike('s', [6, 3.4, s * .8], 1, 5.5, el, [0, 0, .7]); }
  } else {
    rock('a', [.2, .3, s * .3], [4.2, 3.8, 3.8], up); spike('hot', [-.4, 1.4, s * .8], .5, 2.6, up, [s * .5, 0, .5]); rock('b', [3.4, 0, 0], [5.4, 2.3, 2.3], up);
    rock('hot', [0, 0, 0], [1.9, 1.9, 1.9], el); rock('a', [3.2, .1, 0], [6.4, 2.9, 2.8], el); rock('b', [6.8, 0, 0], [2.6, 2.6, 3], el);
    for (const z of [-1.1, 0, 1.1]) spike('d', [7.6, .1, z], .5, 5.4, el, [0, z * .12, -P2 - .22]);
  }
}
function golemRig(mon, side, fine) { // richModel과 같은 뼈대(몸, 상체, 다리 둘, 팔 둘)라서 걷기와 쓰러지기를 그대로 쓴다
  const g = new THREE.Group(), u = g.userData, body = new THREE.Group(), ub = new THREE.Group(), K = golemParts(mon, side, fine), { rock, spike, add, m } = K, big = bigMon(mon); ub.position.y = 20; g.add(body); body.add(ub); u.legs = []; u.arms = [];
  if (big) {
    rock('hot', [0, 19.6, 0], [5.4, 4.6, 6.6], body); rock('d', [0, 19.2, 0], [6.6, 4.2, 5.4], body); rock('a', [.6, 18.6, 0], [6.4, 4, 3.4], body);
    rock('hot', [0, 3.6, 0], [6.4, 7.4, 7.4], ub); rock('hot', [.2, 9.6, 0], [8.4, 8, 11.4], ub);
    for (const s of [-1, 1]) { rock('b', [2.5, 1.7, s * 1.9], [3.8, 3.4, 3.7], ub); rock('a', [2.7, 5, s * 2], [3.8, 3.4, 3.9], ub); rock('b', [3.3, 10, s * 3], [5.2, 6.4, 6], ub, [0, -s * .25, 0]); rock('a', [0, 13.9, s * 3.6], [7.6, 4.4, 6.6], ub, [s * -.2, 0, 0]); rock('d', [-.4, 7.4, s * 5.4], [6, 7, 4], ub); rock('a', [-3.6, 3.4, s * 2.8], [3.6, 5.4, 4.6], ub); rock('b', [-4, 9.8, s * 5], [4, 7.6, 3.8], ub, [0, s * .4, 0]); }
    add(gemGeo, m.core, [-5.4, 10, 0], [3.4, 4.8, 3.4], ub, [0, .4, .25]); add(gemGeo, m.hot, [-5.6, 14.8, 1.5], [1.4, 3.2, 1.4], ub, [.35, 0, .6]); add(gemGeo, m.hot, [-5.6, 5.6, -1.6], [1.4, 2.8, 1.4], ub, [.4, 0, 2.4]); add(gemGeo, m.hot, [-4.8, 13.6, -2.4], [1.1, 2.4, 1.1], ub, [-.6, 0, .6]); // 등의 코어
    add(clampGeo, m.s, [-5, 10, 0], [4.7, 4.7, 4.7], ub, [0, P2, .4]); for (const s of [-1, 1]) add(unitBox, m.s, [-4.4, 10, s * 4.4], [3, 1.3, 1.1], ub); // 코어를 붙잡고 있던 부러진 쇠고리
    const hd = new THREE.Group(); hd.position.set(4.6, 15.2, 0); ub.add(hd); rock('a', [0, .4, 0], [5.6, 5, 5.8], hd); rock('b', [1.5, 1.9, 0], [3.6, 2, 5.6], hd, [0, 0, -.2]); rock('hot', [.9, -1.6, 0], [3.4, 1.4, 3.8], hd); rock('d', [1.2, -2.7, 0], [4.8, 2, 5], hd);
    for (const s of [-1, 1]) { add(unitBox, m.core, [2.7, .6, s * 1.35], [.8, .65, 1.5], hd, [s * .35, 0, 0]); spike('d', [-.6, 2.2, s * 2.1], 1.1, 5.4, hd, [s * .75, 0, .45]); for (const z of [.6, 1.6]) spike('s', [3, -2.2, s * z], .32, 1.1, hd); }
    if (mon === 3) { // 거신: 머리의 수정 관, 가슴의 쇠판, 등의 코어를 두 겹으로 감싼 고리
      for (const [a, l] of [[-.9, 5], [-.45, 7], [0, 9], [.45, 7], [.9, 5]]) add(gemGeo, m.core, [-1.4, 3 + l * .42, Math.sin(a) * 3.6], [.9, l * .55, .9], hd, [a * .7, 0, .28]);
      for (const s of [-1, 1]) { add(unitBox, m.s, [5.9, 10.4, s * 2.7], [.9, 5.4, 4.4], ub, [0, -s * .3, -.12]); add(unitBox, m.core, [6.4, 10.6, s * 2.6], [.5, .8, 3], ub, [s * .5, -s * .3, 0]); }
      add(gemGeo, m.core, [6.5, 7, 0], [1, 1.9, 1.2], ub); add(clampGeo, m.s, [-6.6, 10, 0], [6.6, 6.6, 5], ub, [0, P2, 2.6]); for (let i = 0; i < 4; i++) add(gemGeo, m.hot, [-4.4, 12 + i * 1.5, (i - 1.5) * 3.4], [.9, 3.4 - i % 2, .9], ub, [(i - 1.5) * .35, 0, .75]); }
  } else {
    rock('hot', [0, 19.6, 0], [3.4, 3, 4], body); rock('d', [0, 19.4, 0], [4.2, 2.6, 3.4], body);
    rock('hot', [.2, 4.6, 0], [3.8, 7.6, 4.2], ub); rock('b', [1.3, 2.6, 0], [2.8, 3, 3.8], ub); rock('hot', [.6, 9, 0], [5, 5, 6.4], ub);
    for (const s of [-1, 1]) { rock('a', [1.8, 9.2, s * 1.8], [3.8, 4.8, 3.9], ub, [0, -s * .25, 0]); rock('a', [-1.4, 9.6, s * 2.2], [4, 6, 3.6], ub); }
    for (let i = 0; i < 4; i++) spike(i % 2 ? 'hot' : 'd', [-2.4 + i * .3, 5.4 + i * 2.6, 0], .9, 3.6 - i * .2, ub, [0, 0, 1 - i * .15]);
    const hd = new THREE.Group(); hd.position.set(3.4, 14.4, 0); hd.rotation.z = .3; ub.add(hd); rock('a', [0, .8, 0], [5.4, 3.8, 4.8], hd); rock('hot', [.6, -.9, 0], [3.4, 1.3, 3.2], hd); rock('d', [.8, -2, 0], [5.2, 1.7, 4.2], hd, [0, 0, -.18]);
    for (const s of [-1, 1]) { add(unitBox, m.core, [2.4, 1, s * 1.1], [.7, .5, 1.1], hd, [s * .4, 0, 0]); spike('d', [-1, 2, s * 1.7], .7, 4.6, hd, [s * .5, 0, .9]); for (const z of [.4, 1.3]) { spike('s', [2.6, -1.6, s * z], .28, 1, hd); spike('s', [2.4, -.2, s * z], .28, .9, hd, [Math.PI, 0, 0]); } }
  }
  const hz = big ? 3.9 : 2.1, w = big ? 1.18 : .56;
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(), kn = new THREE.Group(); leg.position.set(0, 19, s * hz); kn.position.y = -8.6; leg.add(kn); body.add(leg); leg.userData.kn = kn; u.legs.push(leg);
    rock('a', [0, -3.6, 0], [5.8 * w, 8.2, 5.6 * w], leg); rock('hot', [0, -8, 0], [3.6 * w, 3, 3.6 * w], leg); rock('b', [1.6 * w, -.4, 0], [3.4 * w, 3.6 * w + .8, 4 * w], kn); rock('a', [0, -4.8, 0], [5.2 * w, 7.6, 5.2 * w], kn); rock('b', [1.4 * w, -9.2, 0], [7.6 * w, 2.8, 6 * w], kn);
    for (const z of [-1.7, 0, 1.7]) spike('d', [4.4 * w, -9.6, z * w], .8 * w, 2.4 * w, kn, [0, 0, -P2 - .2]);
  }
  for (const s of [-1, 1]) { const up = new THREE.Group(), el = new THREE.Group(); up.position.set(big ? 0 : .6, big ? 12 : 10.6, s * (big ? 8 : 4)); el.position.x = big ? 7 : 6.2; up.add(el); ub.add(up); up.userData.el = el; u.arms.push(up); golemArm(K, mon, s, up, el); }
  g.scale.setScalar(GSCALE[mon]); u.body = body; u.ub = ub; u.bare = []; u.gun = new THREE.Group(); u.pose = { hip: [.12, -.08], kn: [-.2, -.16], lean: 0, sway: 0 }; return g;
}
// 걷기 자세(animModel) 위에 괴물의 팔과 구부정한 등을 얹는다. q.clawT 할퀸 때, q.gsT 땅을 울리기 시작한 때, q.gdT 돌진한 때
function monAnim(u, q, now) {
  const big = bigMon(q.mon), ms = big ? 620 : 320, hitAt = big ? .48 : .32, c = win(now, q.clawT, ms), st = win(now, q.gsT, 1250), dash = win(now, q.gdT, 520), up = win(now, q.bornT, 1500), wave = Math.sin((u.ph || 0) * TAU) * Math.min(1, (q.spd || 0) / 90), odd = (q.clawN || 0) % 2;
  u.gun.visible = false; u.ub.rotation.z -= (big ? .16 : .42) + (dash < 0 ? 0 : .3 * Math.sin(Math.PI * dash));
  u.arms.forEach((a, i) => { const s = i ? 1 : -1, e = a.userData.el; let z = (big ? -1.15 : -.75) + s * wave * .5 + Math.sin(now / 700 + i) * .03, el = big ? .5 : .75, y = s * (big ? .12 : .2);
    if (c >= 0 && (big ? 1 : i === odd)) { const k = c < hitAt ? ease(c / hitAt) : 1 - ease((c - hitAt) / (1 - hitAt)); z = mixN(z, c < hitAt ? 2.1 : -.1, k); el = mixN(el, .15, k); y = mixN(y, big ? -s * .1 : -s * .35, k); } // 들었다가 내려친다
    if (st >= 0) { const k = st < .72 ? ease(Math.min(1, st / .5)) : 1 - ease((st - .72) / .28); z = mixN(z, st < .72 ? 2.5 : -.6, k); el = mixN(el, .1, k); }
    if (dash >= 0) z = mixN(z, -2.4, Math.sin(Math.PI * dash));
    if (up >= 0) { const k = Math.sin(Math.PI * up); z = mixN(z, .3, k); y = mixN(y, s * 1.1, k); }
    a.rotation.set(0, y, z); e.rotation.z = el; });
  if (q.mon === 3) bossPose(u, q, now);
}
const roofOf = (x, y, z) => M.boxes ? M.ceil(x, y, z) - z : 1e9;
function monPose(g, q, now) { // 크기: 거인은 솟아나며 커지고, 천장이 낮은 곳에서는 몸을 낮춘다
  let s = GSCALE[q.mon]; if (q.mon === 1) { s = Math.max(1, Math.min(s, (roofOf(q.x, q.y, q.z || 0) - 2) / 42)); const b = win(now, q.bornT, 900); if (b >= 0) s *= .45 + .55 * ease(b); }
  g.userData.gs = (g.userData.gs || s) + (s - (g.userData.gs || s)) * .2; g.scale.setScalar(g.userData.gs);
}
const golemKits = {}; let gtWarmN = 0;
const golemKit = (mon, side) => golemKits[mon + '' + side] ||= bakeRig(fine => golemRig(mon, side, fine), side, DYE);
function gtWarm() { if (inBs()) { if (golemKits[31] || golemKits[30]) return golemKits[20] ? false : !!golemKit(2, 0); return !!golemKit(3, hue(1)); } // 보스전은 거신과 작은 골렘만
  // 준비 시간에 네 벌(거인과 작은 괴물, 우리 편과 상대)과 내 팔을 미리 굽는다
  if (!inGt() || gtWarmN > 5) return false; const n = gtWarmN++; if (n < 4) golemKit(1 + (n >> 1), n & 1); else gtArms(n - 3); return true;
}
// ---- 내 눈에 보이는 두 팔 ----
const gtVm = new THREE.Group(), gtArm = {}; gtVm.visible = false; gtVm.scale.setScalar(.42); camera.add(gtVm);
function gtArms(mon) {
  return gtArm[mon] ||= [-1, 1].map(s => { const up = new THREE.Group(), el = new THREE.Group(), hand = new THREE.Group(); el.position.x = mon === 1 ? 7 : 6.2; up.add(el); golemArm(golemParts(mon, 1, true), mon, s, up, el); hand.add(new THREE.Mesh(bakeParts(up), heldMaterial)); hand.children[0].rotation.y = P2; return hand; });
}
function gtHands(now, mov) { // 내 팔: 거인은 두 팔을 함께, 작은 괴물은 번갈아 휘두른다
  const mon = myMon(); gtVm.visible = !!mon && mon !== 4; if (!gtVm.visible) return; const arms = gtArms(mon), big = mon === 1; if (gtVm.children[0] !== arms[0]) { gtVm.clear(); gtVm.add(...arms); }
  const c = win(now, me.clawT, big ? 620 : 320), st = win(now, me.gsT, 1250), at = big ? .48 : .32, bob = mov ? Math.sin(now / (big ? 150 : 95)) : 0;
  arms.forEach((h, i) => { const s = i ? 1 : -1; let x = s * (big ? 12.5 : 8.5), y = (big ? -11.5 : -8.5) + bob * s * .7, z = big ? -6 : -7, rx = .22, ry = s * .16;
    if (c >= 0 && (big || i === (me.clawN || 0) % 2)) { const k = c < at ? ease(c / at) : 1 - ease((c - at) / (1 - at)); if (c < at) { y = mixN(y, big ? 0 : -2, k); rx = mixN(rx, 1.25, k); } else { y = mixN(y, big ? -10 : -7, k); z = mixN(z, big ? -13 : -12, k); rx = mixN(rx, -.25, k); x = mixN(x, s * (big ? 4.5 : 2), k); ry = mixN(ry, s * .5, k); } }
    if (st >= 0) { const k = st < .72 ? ease(Math.min(1, st / .5)) : 1 - ease((st - .72) / .28); y = mixN(y, st < .72 ? 1 : -16, k); rx = mixN(rx, st < .72 ? 1.4 : -.5, k); }
    h.position.set(x, y, z); h.rotation.set(rx, ry, 0); });
}
// ---- 하는 일 ----
const clawFoe = r => { let best = null, bd = r; for (const [id, q] of targets()) { const off = Math.atan2(q.y - me.y, q.x - me.x) - yaw, d = dist(me, q); if (q.t !== S.my.t && q.vis && d < bd && Math.abs(q.z - me.z) < 40 && (d < 30 || Math.cos(off) > .5) && !blocked(me, q)) { best = id; bd = d; } } return best; };
function gtClaw(now) { // 할퀴기: 맞았는지는 서버가 정한다. 화면은 내려치는 순간에 앞에 있던 사람에게 맞은 표시를 한다
  const mon = myMon(), big = mon === 1; if (mon === 4) return prClick(); me.fire = big ? 1.1 : .5; me.clawT = now; me.clawN = (me.clawN || 0) + 1; send({ t: 'claw' }); play(big ? 'gclaw' : 'knife', .9, 0, { rate: jit() });
  setTimeout(() => { if (myMon() !== mon) return; const id = clawFoe(GREACH[mon]); if (big) shake = Math.max(shake, .35); if (!id || hitDecoy(id)) return; hitMark = { part: 'body', id, t: performance.now() }; play(big ? 'ghit' : 'stab', .95); }, big ? 320 : 120);
}
function gtCast(k) { // Q 돌진(작은 괴물은 덮치기), E 땅 울리기
  if (myMon() === 4) return prCast(k); const mon = myMon(), a = GAB[mon][k], now = performance.now(); if (!a || me.cds[k] > 0 || me.rope || myFl() & (FL.root | FL.sil)) return; me.cds[k] = a[1];
  if (k === 'E') { me.gsT = now; me.fire = 1.2; send({ t: 'use', k: 1 }); play('groar', .8, 0, { rate: 1.25 }); return; }
  send({ t: 'use', k: 0 }); play(mon === 1 ? 'groar' : 'gclaw', .7, 0, { rate: mon === 1 ? 1.5 : 1.3 });
  if (mon === 1) { me.dashT = .3; me.dashV = 850; } else { me.vz = 190; me.launchT = .45; me.launchA = yaw; }
}
let gtBan = null; const gtSay = (a, b, c) => { gtBan = { a, b, c, t: performance.now() }; };
function gtStep(q) { // 거인의 발걸음: 멀리서도 들리고, 가까우면 화면이 울린다
  const mine = q === me, d = mine ? 0 : dist(me, q); if (mine) play('gstep', .45, 0, { rate: jit() }); else { at('gstep', q, 1100, 1, { rate: jit() }); if (S.my?.al && d < 420) shake = Math.max(shake, .3 * (1 - d / 420)); }
  if (mine || q.vis) emit('puff', 5, { x: q.x, y: q.y, h: 2, r: 12, v: 60, up: [4, 24], life: [.35, .7], s: [7, 20], c: ['#8c8578', '#b5ab98'], a: .45, dr: 2 });
}
function gtSeen([what, id, x, y, a], now) { // 서버가 알린 일
  const q = id === myId ? me : others.get(id), o = S.roster.find(o => o.id === id), p = { x, y }, mine = id === myId, name = o?.n || '누군가', near = Math.max(0, 1 - dist(me, p) / 900), z = (q?.z || 0) - fl0(x, y);
  if (inPr()) return prSeen(what, id, x, y, z, now);
  if (what === 'claw') { if (q) { q.clawT = now; q.clawN = (q.clawN || 0) + 1; q.shotT = 0; } at(o && bigMon(monOf(id)) ? 'gclaw' : 'knife', p, 900, 1); if (S.my?.al && !monOf(myId)) lastShot = { x, y, t: now }; return; }
  if (what === 'stomp') { if (q) q.gsT = now; at('groar', p, 1500, .9, { rate: 1.25 }); return; }
  if (what === 'dash' || what === 'leap') { if (q) q.gdT = now; at(what === 'dash' ? 'groar' : 'gclaw', p, 1300, .9, { rate: 1.45 }); emit('puff', 12, { x, y, h: z + 4, r: 12, v: 90, up: [5, 40], life: [.35, .7], s: [8, 24], c: ['#8c8578', '#b5ab98'], a: .5, dr: 3 }); return; }
  if (inBs()) { if (q) q.bornT = now; emit('rock', 14, { x, y, h: z + 4, r: 12, v: 120, up: [90, 210], life: [.6, 1.2], s: [5, 3], c: ['#474b57', '#5d626f'], g: 460, spin: 8 }); at('groar', p, 900, .4, { rate: 1.9 }); return; }
  const big = what === 'up', C = monOf(myId) || mine ? ['#4fc3ff', '#c4f0ff'] : ['#ff7a33', '#ffd08a']; if (q) q.bornT = now;
  emit('rock', big ? 40 : 16, { x, y, h: z + 4, r: big ? 26 : 12, v: big ? 210 : 120, up: [90, big ? 330 : 210], life: [.6, 1.3], s: [big ? 9 : 5, 3], c: ['#474b57', '#5d626f', '#262931'], g: 460, spin: 8 }); emit('puff', big ? 26 : 12, { x, y, h: z + 5, r: 20, v: 150, up: [8, 70], life: [.6, 1.3], s: [14, 46], c: ['#6e6a66', '#938c82'], a: .6, dr: 3 }); emit('glow', big ? 22 : 10, { x, y, h: z + 14, r: 12, v: 120, up: [40, 200], life: [.4, .9], s: [9, 2], c: C });
  if (big) { play('groar', .35 + .65 * near); shake = Math.max(shake, mine ? .5 : near); if (mine) gtSay('거인이 되었습니다!', '사람을 모두 잡으세요. 등에 있는 코어를 맞으면 크게 다칩니다', 1); else gtSay(`${name} 님이 거인이 되었습니다`, '도망치면서 등에 있는 코어를 쏘세요', 0); }
  else { at('groar', p, 1300, .7, { rate: 1.7 }); if (mine) { shake = Math.max(shake, .4); gtSay('작은 괴물이 되었습니다', '이제 괴물 편입니다. 달려가서 할퀴세요', 1); } }
}
// 매 장면: 괴물이 된 순간과 풀린 순간, 눈높이, 발소리
let monWas = 0;
function gtFrame(dt, now) {
  const mon = myMon(); if (mon !== monWas) { monWas = mon; Object.assign(me, { rl: 0, bq: 0, clawT: 0, gsT: 0 }); if (!mon) me.knife = false; document.body.classList.toggle('mon', !!mon); document.body.classList.toggle('imp', mon === 2); document.querySelector('#touch [data-k=fire]').textContent = mon === 4 ? '변신' : mon ? '할퀴기' : '사격'; } if (mon) me.knife = true;
  const up = mon === 1 ? Math.max(0, Math.min(26, roofOf(me.x, me.y, me.z) - EYE - 8)) : mon ? -4 : 0; me.tall = (me.tall || 0) + (up - (me.tall || 0)) * Math.min(1, dt * 7);
}
const gtTall = q => q?.mon === 1 ? Math.max(0, Math.min(26, roofOf(q.x, q.y, q.z || 0) - EYE - 8)) : q?.mon ? -4 : 0; // 관전할 때 그 사람의 눈높이
// ---- 화면 안내 ----
const gtSide = t => S.ph === 'over' ? t ? '나머지' : '순위권' : inPr() ? t ? '술래 편' : '숨는 편' : t ? '괴물' : '사람';
function gtBanner(CW, CH, now) { // 막 일어난 일
  if (!gtBan) return; const z = Math.min(1, CW / 850); const T = now - gtBan.t; if (T > 3600 || S.ph !== 'live') gtBan = null; else { const a = Math.min(1, T / 200, (3600 - T) / 400), y = CH * (CH < 560 ? .62 : .33); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(5,16,24,.8)'; ctx.fillRect(CW / 2 - 300 * z, y - 42, 600 * z, 86); ctx.fillStyle = gtBan.c ? COL[1] : '#ff7a33'; ctx.fillRect(CW / 2 - 300 * z, y - 42, 600 * z, 3); text(gtBan.a, CW / 2, y, 32 * z, gtBan.c ? '#d9f1ff' : '#ffd0a8', 'center', 570 * z); text(gtBan.b, CW / 2, y + 28, 16 * z, '#e8edf5', 'center', 570 * z); ctx.globalAlpha = 1; }
}
function gtHud(my, CW, CH, now) { // 점수판 아래: 거인의 체력, 거인이 나올 때까지 남은 시간, 막 일어난 일
  const Q = S.qk, wait = Q.on == null ? 0 : Math.max(0, Q.on - (S.pz ? 0 : now - leftAt)), z = Math.min(1, CW / 850), wy = CH * (CH < 560 ? .62 : .35); // 낮은 화면은 조준점 아래로
 
  if (Q.hp && S.ph !== 'over') { const o = S.roster.find(o => monOf(o.id) === 1), w = 388 * z, x = CW / 2 - w / 2, y = 12 + 54 * z, k = Math.max(0, Q.hp[0] / Q.hp[1]); ctx.fillStyle = '#051720d9'; ctx.fillRect(x - 3, y - 3, w + 6, 24); ctx.fillStyle = my?.t === 1 ? COL[1] : '#ff7a33'; ctx.fillRect(x, y, w * k, 18); ctx.fillStyle = '#05172099'; for (let i = 1; i < 10; i++) ctx.fillRect(x + w * i / 10, y, 1.5, 18); text(`거인 ${o ? o.n : ''}　${Math.ceil(k * 100)}%`, CW / 2, y + 14.5, 14, '#ffffff'); }
  if (S.ph === 'live' && wait > 0) { ctx.fillStyle = 'rgba(5,20,30,.72)'; ctx.fillRect(CW / 2 - 230 * z, wy - 34, 460 * z, 74); text(`거인이 나타나기까지 ${Math.ceil(wait / 1000)}`, CW / 2, wy, 28 * z, wait < 4000 ? '#ff8f78' : '#ffd166'); text('누가 거인이 될지 모릅니다. 서로 떨어져서 자리를 잡으세요', CW / 2, wy + 26, 15 * z, '#e8edf5'); }
  gtBanner(CW, CH, now);
}
function gtTip(my) { const mon = myMon(); return S.ph !== 'live' || S.qk.on != null || gtBan || keys.has('Tab') ? '' : mon === 1 ? '사람을 모두 잡으면 승리　/　클릭 할퀴기　Q 돌진　E 땅 울리기' : mon ? '사람을 할퀴어 잡으세요　/　클릭 할퀴기　Q 덮치기' : '시간이 끝날 때까지 버티거나 거인을 쓰러뜨리면 승리　/　거인의 등은 피해 2.5배'; }
const gtRow = o => inPr() ? S.ph === 'over' ? '' : o.t ? '술래' : '숨음' : o.t === 1 || monOf(o.id) ? monOf(o.id) === 1 ? '거인' : monOf(o.id) ? '괴물' : '' : S.ph === 'over' ? '' : '사람';
