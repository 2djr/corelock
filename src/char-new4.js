// ---- 그림 속 새 요원 4차: 시엘, 앵커, 헤이븐, 한울 남매 ---- 규칙은 rules.js의 같은 이름. 값도 거기와 같다
const CRED = '#ff3b46', AORG = '#ff8a1f', HGRN = '#5fe39a', TBLU = '#4f8cff', TRED = '#ff4a55', TGOLD = '#e8c06a', BOARD12 = 12000;
const plate4 = shadeMat('#ff9a3a', .5, { transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false });
// 한울 남매: 울이 나와 있는 동안 서버에 hanul1이 남는다. 내 교체는 답을 기다리지 않고 바로 보인다
const sisOf = id => id === myId ? !!me.tw && S?.my?.c === 'hanul' : !!toolOn('hanul1', id, 1e9);
const TWINAB = { Q: [CHARS.hanul.ab.Q, ['바람 부채', 12, '앞 8m 부채꼴의 연막과 장판을 8m, 적을 5m 밀어냄. 앞의 우리 편은 밀리지 않고 3초간 빨라짐', kitAim]], C: [CHARS.hanul.ab.C, ['까치 다리', 18, '까치들이 앞으로 12m, 높이 2m의 다리를 8초간 놓음. 우리 편도 적도 올라가 낮은 담과 방벽 너머로 쏠 수 있음. 적이 여덟 발 쏘면 무너짐', kitAim]] };
function twinTo(v) { const now = performance.now(), end = me.twCd || {}, was = {}; me.tw = v; me.twAt = now; for (const k of 'QC') { was[k] = now + me.cds[k] * 1000; me.cds[k] = Math.max(0, ((end[k] || 0) - now) / 1000); } me.twCd = was; }
function twinKey() { send({ t: 'use', k: 1 }); twinTo(me.tw ? 0 : 1); return true; }
const bowing = () => me.bow && playing() && S.my?.al && wield() === 'hanul' && !(S.my.c === 'hanul' && me.tw); // Q를 누르면 활을 들고, 왼쪽 클릭으로 쏜다. Q를 다시 누르면 그만둔다
const bowKey = () => { if (me.bow !== 2) { me.bow = !me.bow; if (me.bow) mouse.down = false; return false; } me.ultAt = { p: +pitch.toFixed(2) }; return true; };
function bowGo() { me.bow = 2; cast(myKey('Q')); me.bow = false; me.ultAt = null; }
const onBridge4 = (x, y, f) => (S?.tools || []).some(o => { if (o[3] !== 'hanul5' || toolAge(o) > 8 || Math.abs(f - (o[9] || 0)) > 30) return false; const c = Math.cos(o[7]), s = Math.sin(o[7]), u = (x - o[0]) * c + (y - o[1]) * s; return u > 0 && u < o[6][1] && Math.abs((y - o[1]) * c - (x - o[0]) * s) < 24; }); // 까치 다리 위. rules.js의 onBridge와 같은 셈
const bowRun = () => M.arrowRun(M, WALLS, BOXES, barriers().map(r => [r[0], r[1], r[2], r[3], r[8] || 0]), me.x, me.y, me.z, yaw, Math.max(-1.3, Math.min(1.3, pitch)));
// ---- 한의 활 ---- 활채, 위아래 활대, 시위 두 가닥, 화살. 눈앞, 남의 손, 등에 멘 활이 모두 이 하나다. 줌통이 0, +y가 위, 화살은 -z로 난다
const BOW_TIP = [0, 12.6, 3.4], BOW_REST = 3.4, V4 = (...a) => new THREE.Vector3(...a), ease4 = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
let bowGeos; const bowGeo = () => {
  if (bowGeos) return bowGeos; const wood = pm('#4a3022', .4, .1), au = pm('#d9ae5a', .3, .55), bl = pm('#2f5fd0', .55, .04), pe = [pm('#d5ecee', .18, .35), pm('#e4d4ee', .18, .35), pm('#cfe2f6', .18, .35)], lit = gmat('#7fb0ff');
  const part = f => { const g = new THREE.Group(); f((geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; }); return bakeParts(g); }, cyl = (r, h, n = 8) => new THREE.CylinderGeometry(r, r, h, n);
  const path = new THREE.CatmullRomCurve3([[0, 1.2, 0], [0, 3.6, -.9], [0, 7, -.3], [0, 10.4, 2.1], [0, 12.6, 3.4], [0, 13.8, 2.9], [0, 14.3, 1.7]].map(p => V4(...p))), tube = new THREE.TubeGeometry(path, 18, .62, 7), P = tube.attributes.position; // 끝이 바깥으로 말린 각궁
  for (let i = 0, v = V4(); i <= 18; i++) { const c = path.getPointAt(i / 18), k = 1 - .55 * i / 18; for (let j = 0; j < 8; j++) { const n = i * 8 + j; v.fromBufferAttribute(P, n).sub(c).multiplyScalar(k).add(c); P.setXYZ(n, v.x, v.y, v.z); } }
  return bowGeos = { limb: part(a => { a(tube, wood); for (const y of [.12, .5, .8]) { const p = path.getPointAt(y), m = a(cyl(.72 - y * .3, .5), au, ...p); m.quaternion.setFromUnitVectors(V4(0, 1, 0), path.getTangentAt(y)); } for (let i = 0; i < 6; i++) { const p = path.getPointAt(.18 + i * .05); a(new THREE.SphereGeometry(.26, 6, 5), pe[i % 3], i % 2 ? .22 : -.22, p.y, p.z + .3); } }),
    grip: part(a => { a(cyl(.66, 3), bl); for (const y of [-1.5, -.5, .5, 1.5]) a(cyl(.74, .26), au, 0, y); }), string: part(a => a(cyl(1, 1, 5), pm('#f4ecd8', .6, 0))),
    arrow: part(a => { a(cyl(.3, 1, 6), pm('#a87a48', .6, 0), 0, 0, -.5).rotation.x = P2; for (let i = 0; i < 3; i++) { const m = a(new THREE.BoxGeometry(.12, 1.2, .16), i ? pm('#ffffff', .6, 0) : bl, 0, 0, -.13); m.rotation.z = i * TAU / 3; m.translateY(.65); } a(new THREE.ConeGeometry(.5, .09, 6), pm('#c9d3dc', .25, .9), 0, 0, -1.03).rotation.x = -P2; a(new THREE.SphereGeometry(.42, 7, 6).scale(1, 1, .14), lit, 0, 0, -.93); }) }; // 길이 1: 쓰는 쪽에서 늘인다
};
function bowRig(len) { // pull(당긴 만큼 0~1, 시위의 오늬 자리, 화살이 걸려 있는지)
  const g = new THREE.Group(), G = bowGeo(), put = geo => { const m = new THREE.Mesh(geo, heldMaterial); g.add(m); return m; }, limbs = [put(G.limb), put(G.limb)], strs = [put(G.string), put(G.string)], arrow = put(G.arrow), t = V4(), d = V4(), UP = V4(0, 1, 0), FWD = V4(0, 0, -1); put(G.grip);
  g.userData.pull = (k, nock, on) => { limbs.forEach((m, i) => { m.rotation.set((i ? -.17 : .17) * k, 0, i ? Math.PI : 0); t.set(...BOW_TIP).applyEuler(m.rotation); d.copy(nock).sub(t); const s = strs[i], L = d.length(); s.position.copy(t).addScaledVector(d, .5); s.quaternion.setFromUnitVectors(UP, d.divideScalar(L)); s.scale.set(.09, L, .09); });
    if (arrow.visible = !!on) { arrow.position.copy(nock); arrow.scale.set(1, 1, len); arrow.quaternion.setFromUnitVectors(FWD, d.set(.75, 2.1, 0).sub(nock).normalize()); } }; g.userData.pull(0, V4(0, 0, BOW_REST), 0); return g;
}
const bowHand = new THREE.Group(), BOW_AT = [-1.65, -1.05, -7.2], BOW_DRAW = [.3, -1.95, -4], BOW_EYE = .22, bowS = { on: 0, d: 0, off: 0, loose: 0 }; bowHand.visible = false; camera.add(bowHand); // 활을 쥔 자리, 끝까지 당긴 손의 자리. bowS: 지금 동작(on 든 때, d 당긴 만큼, loose 놓을 참, off 놓거나 거둔 때)
function bowMake() { // 내 눈앞의 활과 두 손. 처음 들 때 한 번 만든다
  const hold = new THREE.Group(), rig = bowRig(4.6 / BOW_EYE), hands = [1, -1].map(m => { // 1 활을 쥔 왼손, -1 시위를 당기는 오른손
    const h = HANDS(SUIT.hanul, HAND), g = new THREE.Group(), r = m > 0 ? .15 : .09, tris = new THREE.CylinderGeometry(r, r, 4, 10).toNonIndexed().attributes.position.array; h.root.scale.x = m; g.scale.setScalar(.86); g.add(h.root);
    const fit = HANDS.fit(tris, { p: V4(-1, 0, .3), q: KITH.fx.face(V4(.7, 0, -.7), V4(-.7, 0, -.7)), elbow: V4(-3, -3, 4), curl: fingers([0, 0, 0], G_THUMB), size: HAND, wrap: m > 0 }), e = m > 0 ? V4(-2.4, -6, 5) : V4(-4.6, -3.4, 3.6), q = new THREE.Quaternion().setFromAxisAngle(EYE_Y, Math.atan2(e.x, e.z) + Math.PI / 4), pose = { p: fit.p.clone().applyQuaternion(q), q: q.clone().multiply(fit.q), elbow: e };
    return { g, open: k => h.pose({ ...pose, curl: HANDS.mixed(fit.curl, [.35, .55, .6], k) }) }; });
  rig.scale.setScalar(BOW_EYE); hold.add(rig, hands[0].g); hold.rotation.z = -.2; hands[0].open(0); bowHand.add(hold, hands[1].g); Object.assign(bowHand.userData, { hold, rig, right: hands[1] });
  bowHand.traverse(o => { o.renderOrder = -3; o.frustumCulled = false; });
}
const bowLoose = () => { const now = performance.now(); if (!bowS.on || bowS.off) Object.assign(bowS, { on: now, d: 0, off: 0 }); bowS.loose = 1; }; // 쏜 순간(castFx): 덜 당겼으면 마저 빠르게 당겼다가 놓는다. 짝화살은 활을 휙 꺼내 쏜다
function bowEye(now) { // 드는 .2초, 당기는 .4초, 놓은 뒤 시위가 떨고 .5초 만에 내린다
  if (S?.my && wield() === 'hanul' && !bowHand.children[0]) bowMake(); if (me.bow && !bowing()) me.bow = false;
  const s = bowS, dt = Math.min(.1, (now - (s.at || now)) / 1000); s.at = now;
  if (bowing() && (!s.on || s.off)) Object.assign(s, { on: now, d: 0, off: 0, loose: 0 }); if (s.on && !s.off && !s.loose && !bowing()) s.off = now; // 거둠
  const t = s.off ? (now - s.off) / 1000 : 0; if (s.on && (!S?.my?.al || !playing() || wield() !== 'hanul' || t > .5 || t > (s.loose ? .5 : .16) || s.off && shotAt > s.off)) { s.on = s.off = s.loose = 0; vm.position.y = -5; } // 총은 아래에서 다시 올라온다
  if (!(bowHand.visible = !!s.on && !!bowHand.children[0])) return;
  const T = (now - s.on) / 1000; if (!s.off) { if (T > (s.loose ? .04 : .14)) s.d = Math.min(1, s.d + dt / (s.loose ? .1 : .4)); if (s.loose && s.d >= 1) s.off = now; }
  const { hold, rig, right } = bowHand.userData, gone = s.off && s.loose, f = gone ? ease4(t / .1) : 0, low = s.off ? ease4((t - (s.loose ? .3 : 0)) / (s.loose ? .2 : .16)) : 0, up = ease4(T / (s.loose ? .09 : .2)), d = gone ? Math.max(0, 1 - t / .035) : ease4(s.d), buzz = gone ? Math.sin(t * 120) * Math.exp(-t * 12) : 0, tense = gone ? 0 : d * Math.sin(now / 38) * .008;
  bowHand.position.set(Math.sin(now / 900) * .04 + tense, Math.sin(now / 700) * .04 - 4.5 * (1 - up) - 5 * low + tense, 0); bowHand.rotation.x = -.25 * (1 - up) - .2 * low;
  hold.position.set(BOW_AT[0] - .12 * f, BOW_AT[1] + .1 * f, BOW_AT[2] + .5 * (1 - d) * (1 - f) - .3 * f); hold.rotation.x = -.16 * f; hold.updateMatrix(); // 놓으면 활이 앞으로 살짝 튕긴다
  const nock = V4(0, 0, BOW_REST * BOW_EYE).applyMatrix4(hold.matrix).lerp(V4(...BOW_DRAW), d), hand = gone ? V4(...BOW_DRAW).add(V4(.75, .05, .5).multiplyScalar(f)) : nock; right.g.position.copy(hand); right.open(f);
  nock.applyMatrix4(EYE_M.copy(hold.matrix).invert()).divideScalar(BOW_EYE); nock.z += buzz * 1.1; rig.userData.pull(Math.max(0, d + buzz * .25), nock, !gone);
}
const bowStow = m => { m.position.set(-6.6, 7, -.6); m.rotation.set(-.62, P2, 0, 'XYZ'); m.scale.setScalar(1); m.userData.pull(0, V4(0, 0, BOW_REST), 0); }; // 등에 비스듬히, 시위가 등 쪽
function bowWear(u, ub) { ub.add(u.bow = bowRig(8.6)); bowStow(u.bow); }
function bowBody(g, t) { // 남에게 보이는 모습: 활을 등에서 내려 당겼다 놓는다. t: 쏜 뒤 초
  const u = g.userData, [L, R] = u.arms, d = t < .16 ? ease4(t / .16) : Math.max(0, 1 - (t - .16) / .04), f = ease4((t - .16) / .1), out = ease4((t - .55) / .2), up = u.gun.rotation.x + u.ub.rotation.z, c = Math.cos(up), s = Math.sin(up), at = (x, y, z) => [x * c - y * s, 10.8 + x * s + y * c, z], buzz = t > .16 ? Math.sin(t * 110) * Math.exp(-(t - .16) * 11) : 0;
  u.bow0 ||= [L, R].map(a => [a.rotation.clone(), a.userData.el.rotation.clone()]); const l = PODIUM.reach(L, at(9.4 - 3 * out, -5 * out, -1), [0, -1, -.5]), r = PODIUM.reach(R, t < .16 ? at(6.4 - 4 * d, .4, .4) : at(2.4 - 1.4 * f, .4 - 4.5 * out, 1 + 2.4 * f), [-.3, .1, 1]);
  const b = u.bow; b.position.copy(l); b.scale.setScalar(.8); b.quaternion.setFromAxisAngle(V4(0, 0, 1), up).multiply(EYE_Q.setFromAxisAngle(EYE_Y, -P2)); b.updateMatrix(); b.userData.pull(Math.max(0, d + buzz * .2), t < .16 ? r.applyMatrix4(EYE_M.copy(b.matrix).invert()) : V4(0, 0, BOW_REST + buzz), t < .16);
}
function bowFrame(now) {
  bowEye(now);
  for (const [id, g] of models) { const u = g.userData; if (!u.bow) continue; const t = (now - (others.get(id)?.bowT ?? -1e9)) / 1000, on = t < .75; if (on) { bowBody(g, t); u.gun.visible = false; } else if (u.bowOn) { bowStow(u.bow); u.gun.visible = true; u.arms.forEach((a, i) => { a.rotation.copy(u.bow0[i][0]); a.userData.el.rotation.copy(u.bow0[i][1]); }); } u.bowOn = on; }
  if (!bowing()) return; const { pts, x, y } = bowRun();
  for (let i = 5; i < pts.length; i += 3) { const m = addM(ballGeo, null, i % 2 ? '#ffffff' : TBLU, .85); m.scale.setScalar(1.3); m.position.set(pts[i][0], pts[i][2], pts[i][1]); dyn.add(m); } rim(x, y, 14, S.my.t);
}
const boardUp = () => { const o = toolOn('anchor0', myId, 8); return !!o && !o[6][0]; }, boardKey = () => { if (boardUp()) send({ t: 'link2' }); return true; };
const aloft = () => (S?.tools || []).some(o => o[3] === 'ciel3' && o[6][2] && o[6][0] === myId), downed4 = id => !!toolIn('haven4', id, 6), feathered = id => { const o = toolOn('ciel2', id, 8); return o && foeOf(o[4]) ? o : null; };
function pushCut(dx, dy, slope, far) { // 내 탄이 적의 밀고 가는 벽에 닿는 거리. rules.js의 wallPush와 같은 셈
  let best = 1e9; for (const o of S?.tools || []) { if (o[3] !== 'anchor3' || !foeOf(o[4]) || toolAge(o) > 8) continue; const c = Math.cos(o[7]), n = Math.sin(o[7]), t = ((o[0] - me.x) * c + (o[1] - me.y) * n) / (dx * c + dy * n), u = (me.y + dy * t - o[1]) * c - (me.x + dx * t - o[0]) * n, h = eye() + slope * t - (o[9] || 0); if (t > 0 && t < far && Math.abs(u) <= o[2] && h > -10 && h < 66) best = Math.min(best, t); } return best;
}
const headPos = (q, up) => (q === me ? me.z : q.z) + up + (q.cz ? -8 : 0);
function wings4(wing, x, h, y, a, s, flap) { for (const e of [-1, 1]) { const m = prop(wing, x, h, y, a, s); m.rotation.set(e * flap, -a, 0, 'YXZ'); m.scale.z = s * e; } } // 한쪽 날개를 뒤집어 양쪽에 쓴다
function bird4(o, hoist) { // 붉은 기계 매: 0.4초 떠 있다가 겨눈 적에게 곧게 난다
  const q = manOf(o.to[0]), fly = o.to[1] / 1000, u = Math.max(0, Math.min(1, (o.t - .4) / (fly - .4))); if (!q) return; if (hoist ? !o.to[2] && o.t > fly + .3 : o.t > fly) return;
  let x, y, h, a = Math.atan2(q.y - o.y, q.x - o.x); if (o.to[2]) { x = q.x; y = q.y; h = (q === me ? me.z : q.z) + 62; a = o.t * 1.4; } else { x = o.x + (q.x - o.x) * u; y = o.y + (q.y - o.y) * u; h = o.f + 62 + ((q === me ? me.z : q.z || 0) - 28 - o.f) * u + Math.sin(u * Math.PI) * 20; if (!u) { const k = o.t * 6; x += Math.cos(k) * 14; y += Math.sin(k) * 14; a = k + P2; } }
  const s = hoist ? 1.9 : 1.15; prop('hawkb', x, h, y, a, s); wings4('hawkw', x, h, y, a, s, Math.sin(o.t * (u > 0 && u < 1 ? 26 : 15)) * .7);
  emit('spark', o.n(26), { x, y, h: h - o.f, r: 5, life: [.3, .6], s: [3, .8], c: [CRED, '#ffd0c8'], w: .3 }); emit('glow', 1, { x, y, h: h - o.f, life: [.05, .06], s: [60 * s, 60 * s], c: [CRED], a: .35 });
  if (q !== me && seenMan(o.to[0]) || o.to[2]) { const m = addM(rimGeo, null, CRED, .9), z = q === me ? me.z : q.z; m.scale.setScalar(16 + 2 * Math.sin(o.t * 12)); m.position.set(q.x, z + 2, q.y); dyn.add(m); if (o.to[2]) for (const e of [-1, 1]) beam([x, h - 4, y], [q.x - Math.sin(q.a || yaw) * 7 * e, z + 30, q.y + Math.cos(q.a || yaw) * 7 * e], 1.2, CRED, .05, { w1: 1.2, a: .9 }); }
}
const AR_UP = new THREE.Vector3(0, 1, 0), AR_TO = new THREE.Vector3();
const NEW4 = {
  ciel0: o => bird4(o), ciel3: o => bird4(o, 1),
  ciel1(o) { const q = seenMan(o.by); if (!q || q === me || o.t > 10) return; const c = Math.cos(q.a), s = Math.sin(q.a), x = q.x - c * 12 - s * 8, y = q.y - s * 12 + c * 8, h = q.z + 46 + Math.sin(o.t * 3) * 2; prop('hawkb', x, h, y, q.a + Math.PI, .6); wings4('hawkw', x, h, y, q.a + Math.PI, .6, Math.sin(o.t * 14) * .5); if (o.to.length) emit('glow', 1, { x, y, h: h - o.f, life: [.05, .06], s: [34, 34], c: [CRED], a: .6 }); }, // 뒤를 보는 매
  ciel2(o) { if (o.t > 8) return; const k = o.g * Math.min(1, (8 - o.t) * 3); prop('plume', o.x, o.f + 1, o.y, o.a, 1.3 * k).rotation.z = Math.sin(o.t * 2.3) * .06; rim(o.x, o.y, 28 * k, o.team); emit('spark', o.n(6), { x: o.x, y: o.y, h: 26, hr: 10, r: 5, up: [6, 20], life: [.4, .8], s: [2.4, .6], c: [CRED, '#ffd0c8'], w: .4 }); },
  anchor0(o) { // 접이식 벽판. 넘어지기 시작하면 0.45초 뒤 바닥을 친다
    if (o.t > (o.to[0] ? .9 : 8)) return; const c = Math.cos(o.a), s = Math.sin(o.a), u = o.to[0] ? Math.min(1, o.t / .45) : 0, x = o.x - c * 5, y = o.y - s * 5, br = S.br.find(b => b[4] === o.to[1]); if (!o.to[0] && !br) return;
    prop('plank', x, o.f + 1, y, o.a, 1).rotation.set(0, -o.a, -P2 * .985 * u * u, 'YXZ'); if (u) redLine(o.x, o.y, o.x + c * 78, o.y + s * 78, 63, .22 + .3 * u); else if (o.by === myId) redLine(o.x, o.y, o.x + c * 78, o.y + s * 78, 63, .1);
    if (!u) bandBox(o.x + s * 55, o.y - c * 55, o.x - s * 55, o.y + c * 55, o.f + 1.6, 3, .8, foeOf(o.team) ? '#ff4657' : '#6de38b', .9); if (br && br[5] < 80) emit('spark', o.n(16), { x, y, h: 34, hr: 40, r: 30, up: [-20, 40], life: [.2, .4], s: [2.4, 1], c: [AORG, '#ffffff'], g: 260 }); },
  anchor1(o) { const p = manOf(o.by), q = manOf(o.to[0]); if (!p || !q || o.t > 8) return; const close = dist(p, q) < 50; for (const [m, id] of [[p, o.by], [q, o.to[0]]]) { if (m === me || !seenMan(id)) continue; const c = Math.cos(m.a), s = Math.sin(m.a), z = headPos(m, 24); if (close) prop('backp', m.x - c * 13, z, m.y - s * 13, m.a + Math.PI, 1); emit('spark', close ? o.n(8) : 0, { x: m.x - c * 14, y: m.y - s * 14, h: z - o.f, hr: 24, r: 8, life: [.2, .4], s: [2.4, .8], c: [AORG, '#ffe0b8'] }); }
    if (!foeOf(o.team) && seenMan(o.by) && seenMan(o.to[0])) bandBox(p.x, p.y, q.x, q.y, o.f + 2, close ? 5 : 1.6, .6, close ? AORG : '#8a8f9c', close ? .8 : .45); },
  anchor2(o) { if (o.t > 6) return; for (const id of [o.by, o.to[0]]) { const q = seenMan(id); if (q && q !== me) prop('thumb', q.x, headPos(q, 58) + Math.sin(o.t * 4) * 1.6, q.y, o.t * 2.2, .8 * Math.min(1, o.g * 1.1)); } },
  anchor3(o) { if (o.t > 8) return; const e = easeTo('pw' + o.by, o.x, o.y, o.f, 110), c = Math.cos(o.a), s = Math.sin(o.a), k = o.g * Math.min(1, (8 - o.t) * 4), W4 = o.r * 2, m = reMesh(unitBox, plate4); m.scale.set(2, 60 * k, W4); m.position.set(e.x, o.f + 30 * k, e.y); m.rotation.y = -o.a; m.renderOrder = 3; dyn.add(m); const at = u => [e.x - s * u, e.y + c * u];
    for (const u of [-1, -1 / 3, 1 / 3, 1]) prop('ppost', ...((p) => [p[0], o.f, p[1]])(at(u * o.r)), o.a, k); const [A, B] = [at(-o.r), at(o.r)]; for (const [h, w] of [[1.6, 4], [60 * k, 3]]) bandBox(A[0], A[1], B[0], B[1], o.f + h, w, 1.2, foeOf(o.team) ? '#ff4657' : '#6de38b', .95);
    for (let i = -3; i < 4; i++) { const u = (i + .5) * 22, v = ((o.t * .9 + i * .13) % 1) * 26 + 4, P = at(u); if (Math.abs(u) < o.r - 6) for (const e2 of [-1, 1]) bandBox(P[0] + c * (v + 6), P[1] + s * (v + 6), P[0] + c * v - s * e2 * 6, P[1] + s * v + c * e2 * 6, o.f + 1.8, 2, .6, AORG, .75); }
    const hurt4 = 1 - o.to[0] / 500, q = kitRnd(7); for (let i = 0; i < hurt4 * 26; i++) { const u = q(o.r * 1.8) - o.r * .9, h = q(54, 4), L = q(16, 5), t = q(TAU), a = at(u), b = at(u + Math.cos(t) * L); beam([a[0], o.f + h, a[1]], [b[0], o.f + Math.max(2, Math.min(58, h + Math.sin(t) * L)), b[1]], 1.1, '#fff0d8', .05, { w1: .5 }); } }, // 금이 간 만큼 곧 부서진다
  haven0(o) { const q = manOf(o.to[0]); if (!q || o.t > 8) return; const own = q === me, a = own ? yaw : q.a || 0, c = Math.cos(a), s = Math.sin(a), e = easeTo('lp' + o.by, own ? q.x + c * 30 - s * -17 : q.x - s * 15, own ? q.y + s * 30 + c * -17 : q.y + c * 15, own ? eye() - 17 : q.z + 24, own ? 20 : 90); if (own || seenMan(o.to[0])) prop('lamp4', e.x, e.z, e.y, o.t, own ? .42 : .9); vol('col', q.x, q.y, 40, 9, 90, HGRN, '#eafff2', own ? .12 : .4, 0, .8); emit('glow', own ? 0 : 1, { x: e.x, y: e.y, h: e.z - o.f, life: [.05, .06], s: [54, 54], c: [HGRN], a: .5 }); emit('plus', own ? 0 : o.n(5), { x: q.x, y: q.y, h: 10, hr: 30, r: 11, up: [16, 34], life: [.6, 1], s: [4, 2], c: [HGRN, '#ffffff'] }); }, // 빛은 벽 너머 적에게도 보인다
  haven1(o) { const q = seenMan(o.by); if (q && q !== me && o.t < 8) emit('ring', o.n(1.6), { x: q.x, y: q.y, h: q.z - o.f + 42, life: [.6, .8], s: [8, 90], c: [HGRN], a: .5, w: 0 }); },
  haven2(o) { const q = seenMan(o.to[0]); if (!q || o.t > 8) return; const give = o.t > 4, own = q === me, z = own ? me.z : q.z; if (!own) for (let i = 0; i < 3; i++) { const m = prop('gauze', q.x, z + 12 + i * 8, q.y, o.t * (give ? 3 : 1.4) + i * 2, .82 + .06 * i); m.scale.y *= .8; } emit(give ? 'plus' : 'spark', o.n(give ? 14 : 6), { x: q.x, y: q.y, h: z - o.f + 8, hr: 30, r: own ? 26 : 12, up: [20, 50], life: [.5, .9], s: give ? [5, 2] : [2.4, 1], c: give ? [HGRN, '#ffffff'] : ['#ffffff', '#ff9aa0'] }); },
  haven3(o) { if (o.t > 8) return; const k = o.g * Math.min(1, (8 - o.t) * 3); decal('haven3', o.x, o.y, o.r * k, 0, .4); rim(o.x, o.y, o.r * k, o.team); for (const id of o.to) { const q = seenMan(id); if (q && q !== me) prop('heart4', q.x, headPos(q, 54) + Math.sin(o.t * 5) * 1.4, q.y, o.t * 2, .7); } },
  haven4(o) { if (o.t > 5.4) return; const q = manOf(o.to[0]); if (!q) return; rim(q.x, q.y, 45, o.team); const u = o.to[1] / 100; for (let i = 0; i < 24 * u; i++) { const a = -P2 + i / 24 * TAU, b = a + TAU / 26; bandBox(q.x + Math.cos(a) * 40, q.y + Math.sin(a) * 40, q.x + Math.cos(b) * 40, q.y + Math.sin(b) * 40, o.f + 2.4, 5, .7, HGRN, .95); } if (q !== me && (seenMan(o.to[0]) || !foeOf(o.team))) { prop('heart4', q.x, headPos(q, 50), q.y, o.t * 3, .8 + .18 * Math.sin(o.t * 9)); vol('col', q.x, q.y, 0, 16, 80, HGRN, '#eafff2', .3, 0, 1); } },
  hanul0(o) { const [n, ms, x0, y0, z0, p] = o.to, fly = ms / 1000; if (o.t > fly + 5) return;
    if (o.t < fly) { const u = o.t / fly, h = z0 + 44 + Math.sin(p) * 420 * o.t - 210 * o.t * o.t, x = x0 + (o.x - x0) * u, y = y0 + (o.y - y0) * u, m = prop('warrow', x, Math.max(o.f, h), y, 0, 1.15); m.quaternion.setFromUnitVectors(AR_UP, AR_TO.set(Math.cos(o.a) * Math.cos(p), Math.sin(p) - o.t, Math.sin(o.a) * Math.cos(p)).normalize().negate()); emit('spark', o.n(60), { x, y, h: Math.max(4, h - fl0(x, y)), r: 3, life: [.25, .45], s: [3, .6], c: [TBLU, '#ffffff'], w: .3 }); return; }
    const t = o.t - fly, k = Math.min(1, (5 - t) * 4); prop('warrow', o.x, o.f, o.y, o.a, 1.15); rim(o.x, o.y, 15 * k, o.team); emit('spark', o.n(12), { x: o.x, y: o.y, h: 30, hr: 12, r: 6, life: [.3, .5], s: [2.4, .8], c: [TBLU, '#e6f0ff'], w: .5 }); if (o.by === myId) emit('ring', o.n(1.2), { x: o.x, y: o.y, h: 3, life: [.6, .9], s: [8, 40], c: [TRED, '#ffffff'], a: .6, w: 0 }); }, // 붉은 고리: 울이 나타날 자리
  hanul1() {}, // 교체 표시일 뿐이다: 모습은 frame.js가 울의 모형으로 바꿔 그린다
  hanul2(o) { const t = o.t; if (t > 1) return; decal('hanul2', o.x, o.y, o.r * o.g, t * 2, .85); rim(o.x, o.y, o.r * o.g, HARM); if (t > .72) { const h = (1 - t) / .28 * 170, m = prop('warrow', o.x, o.f + h, o.y, 0, 1.15); emit('spark', o.n(80), { x: o.x, y: o.y, h: h + 20, r: 4, life: [.2, .4], s: [3, .6], c: [TRED, '#fff4e4'], w: .3 }); } }, // 1초 뒤 누이의 화살이 떨어질 자리
  hanul3(o) { if (o.t > 8) return; const k = o.g * Math.min(1, (8 - o.t) * 3), a = o.a + o.t * .6; decal('hanul3', o.x, o.y, o.r * k, a, .8); rim(o.x, o.y, o.r * k, o.team); for (const [e, C] of [[1, TRED], [-1, TBLU]]) { const x = o.x + Math.cos(a) * o.r / 2 * e, y = o.y + Math.sin(a) * o.r / 2 * e; prop(e > 0 ? 'orbr' : 'orbb', x, o.f + 22 + Math.sin(o.t * 2 + e) * 3, y, -a * 2, 1.2 * k); emit('spark', o.n(16), { x, y, h: 4, r: o.r * .42, up: [20, 70], life: [.5, .9], s: [3, 1], c: [C, '#ffffff'], w: .3 }); } },
  hanul4() {}, // 부채질은 순간이라 장판이 없다
  hanul5(o) { // 까치 다리: 날개를 맞댄 까치들이 앞에서부터 차례로 자리를 잡는다. 첫 3.5m는 오르막
    const [hp, L] = o.to; if (o.t > 8) return; const c = Math.cos(o.a), s = Math.sin(o.a), n = Math.round(L / 20), out = Math.max(0, (o.t - 7.6) / .4);
    for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const u = (i + .5) * L / n, k = Math.min(1, Math.max(0, o.t * 5 - i * .12)); if (!k) continue; const x = o.x + c * u - s * e * 12, y = o.y + s * u + c * e * 12, h = o.f + 4 + 30 * Math.min(1, u / 70) - (1 - k) * 4 + out * 60 + Math.sin(o.t * 5 + i * 1.7 + e) * 1.2; prop('magpie', x, h, y, o.a + (i + (e > 0) & 1 ? Math.PI : 0), 1.25 * k); if (!(i & 1)) wings4('pwing', x, h, y, o.a, 1.15 * k, Math.sin(o.t * 16 + i) * .22); }
    for (const e of [-1, 1]) bandBox(o.x + c * 70 - s * 24 * e, o.y + s * 70 + c * 24 * e, o.x + c * L - s * 24 * e, o.y + s * L + c * 24 * e, o.f + 39, 2, .8, hp < 4 ? '#ff8a5a' : foeOf(o.team) ? '#ff4657' : '#ffffff', .8); emit('petal', o.n(8), { x: o.x + c * L / 2, y: o.y + s * L / 2, h: 34, r: L / 2, up: [-20, 0], life: [.5, .9], s: [3, 1.6], c: ['#ffffff', '#20242c'], spin: 4 }); }
};
function fan4([, , x0, y0, x, y], now) { // 울의 바람 부채: 닿는 부채꼴 그대로 바람이 분다
  const a = Math.atan2(y - y0, x - x0), z = me.z; for (let i = 0; i < 70; i++) { const t = a + (Math.random() * 2 - 1) * .92, r = 14 + Math.random() * 60; emit(i % 4 ? 'wind' : 'petal', 1, { x: x0 + Math.cos(t) * r, y: y0 + Math.sin(t) * r, h: 6, hr: 48, vx: Math.cos(t) * 260, vy: Math.sin(t) * 260, life: [.25, .4], s: i % 4 ? [9, 18] : [5, 3], c: i % 4 ? ['#ffffff', '#ffe9e2'] : ['#ff6b7d', '#fff4e4'], a: .8, spin: 6 }); }
  for (const e of [-.92, .92]) bandBox(x0, y0, x0 + Math.cos(a + e) * 160, y0 + Math.sin(a + e) * 160, fl0(x0, y0) + 2, 2, .5, '#ffffff', .7);
}
const POD4 = [['qdrop', [CRED, '#ffd0c8', '#3a1a1e']], ['qdrop', [CRED, '#ffd0c8']], ['qdrop', [TBLU, '#e6f0ff', '#5a3b22']], ['qdrop', ['#20242c', '#ffffff']]];
function new4Seen({ t, v, z = 0 }, now) {
  const f = (x, y) => z - fl0(x, y), burst = (x, y, h, c, n = 18) => emit('shard', n, { x, y, h: f(x, y) + h, r: 5, v: 90, up: [-10, 90], life: [.3, .7], s: [4, 1.8], c, g: 300, spin: 7 });
  if (t === 'pod4') { const [k, x, y] = v; at(POD4[k][0], { x, y }, 1200); burst(x, y, k ? 20 : 0, POD4[k][1], 24); }
  else if (t === 'snatch') { const [id, x, y, by] = v; at('qgrab', { x, y }, 1200); burst(x, y, 28, [CRED, '#ffc83d', '#ffffff']); if (id === myId) { const n = Math.ceil(me.ammo / 2); me.ammo -= n; shake = Math.max(shake, .4); note(`기계 매가 총알 ${n}발을 낚아채 갔습니다`); } if (by === myId) note('적의 남은 총알 절반을 낚아챘습니다'); }
  else if (t === 'hoist') { const [id, x, y] = v; at('qhoist', { x, y }, 1600); emit('wind', 22, { x, y, h: 4, r: 18, edge: 1, up: [60, 160], life: [.4, .7], s: [8, 16], c: ['#ffffff', '#ffd0c8'], a: .6 }); if (id === myId) { shake = Math.max(shake, .6); note('기계 매에게 들려 올라갑니다 · 1.3초간 못 움직이지만 쏠 수 있습니다'); } }
  else if (t === 'wail') { const [x, y, k] = v; at(k === 1 ? 'qtwin' : k ? 'qpin' : 'qwail', { x, y }, 1400); emit('ring', 2, { x, y, h: f(x, y) + 4, life: [.4, .6], s: [8, k === 3 ? 90 : 60], c: [k === 1 || k === 3 ? TRED : TBLU, '#ffffff'], w: 0 }); if (k) emit(k === 1 ? 'petal' : 'shard', 22, { x, y, h: f(x, y) + (k === 3 ? 4 : 28), hr: k === 1 ? 30 : 4, r: 8, v: 70, up: [10, 90], life: [.4, .8], s: [4, 1.6], c: [TRED, TBLU, '#fff4e4'], g: k === 1 ? 60 : 300, spin: 6 }); }
  else if (t === 'tip') at('qtip', { x: v[0], y: v[1] }, 1200);
  else if (t === 'thud') { const [x, y, a] = v, c = Math.cos(a), s = Math.sin(a); at('qthud', { x: x + c * 40, y: y + s * 40 }, 1800); for (let i = 0; i < 10; i++) { const u = (i / 9 - .5) * 110, X = x + c * 70 - s * u, Y = y + s * 70 + c * u; emit('puff', 3, { x: X, y: Y, h: 3, r: 10, v: 60, up: [6, 30], life: [.4, .9], s: [10, 26], c: ['#d8cfc4', '#b9ada0'], a: .5 }); emit('rock', 1, { x: X, y: Y, h: 4, v: 60, up: [60, 150], life: [.4, .7], s: [3, 1.6], c: ['#8a7f74'], g: 420, spin: 6 }); } shake = Math.max(shake, Math.max(0, .7 - Math.hypot(x - me.x, y - me.y) / 500)); }
  else if (t === 'clang') { const [alive, x, y] = v; at(alive ? 'qclang' : 'qbreak', { x, y }, 1300, alive ? .7 : 1, { rate: jit() }); emit('spark', alive ? 6 : 60, { x, y, h: f(x, y) + 30, hr: alive ? 8 : 50, r: alive ? 8 : 70, v: 110, up: [-20, 80], life: [.2, .5], s: [3, 1], c: [AORG, '#ffffff'], g: 260 }); }
  else if (t === 'thumb') { const [id, x, y] = v; at('qthumb', { x, y }, 900); emit('plus', 16, { x, y, h: f(x, y) + 14, r: 12, up: [30, 70], life: [.6, 1], s: [5, 3], c: [AORG, '#8dffb0'] }); if (id === myId) note('엄지척! 둘 다 체력 40 회복'); }
  else if (t === 'lamp') { const [id, x, y, X, Y] = v; at('qlamp', { x, y }, 900); beam([X, z + 26, Y], [x, z + 26, y], 4, HGRN, .35, { w1: 2 }); if (id === myId) note('등불을 건네받았습니다 · 천천히 회복합니다'); }
  else if (t === 'down') { const [id, up, x, y] = v; at(up ? 'qup' : 'qdown', { x, y }, 1500); emit(up ? 'plus' : 'ring', up ? 26 : 3, { x, y, h: f(x, y) + 10, r: up ? 16 : 0, up: up ? [40, 90] : 0, life: [.6, 1], s: up ? [6, 3] : [20, 100], c: [HGRN, '#ffffff'], w: 0 }); if (id === myId) { me.rl = 0; shake = Math.max(shake, up ? .2 : .7); note(up ? '우리 편이 일으켜 주었습니다 · 체력 30' : '쓰러졌습니다 · 5초 안에 우리 편 곁에 2초 있으면 일어납니다'); } }
  else if (t === 'twin') { const [id, tw, x, y] = v, q = manOf(id); if (id !== myId) at('qtwin', { x, y }, 800, .8); if (q && (q === me || q.vis)) emit('spark', q === me ? 0 : 26, { x, y, h: f(x, y) + 4, hr: 40, r: 13, edge: 1, up: [20, 90], life: [.3, .6], s: [3, 1], c: tw ? [TRED, '#fff4e4'] : [TBLU, '#e6f0ff'], w: .6 }); }
}
const NEW4_EV = ['pod4', 'wail', 'snatch', 'hoist', 'tip', 'thud', 'clang', 'thumb', 'lamp', 'down', 'twin'];
function new4Frame(now) {
  bowFrame(now);
  if (S?.my?.c === 'hanul') { const srv = toolOn('hanul1', myId, 1e9) ? 1 : 0; if (now - (me.twAt || 0) > 900 && srv !== (me.tw || 0)) twinTo(srv); for (const k of 'QC') if (CHARS.hanul.ab[k] !== TWINAB[k][me.tw || 0]) CHARS.hanul.ab[k] = TWINAB[k][me.tw || 0]; } else if (CHARS.hanul.ab.Q !== TWINAB.Q[0]) for (const k of 'QC') CHARS.hanul.ab[k] = TWINAB[k][0];
  if (S?.my && wield() === 'anchor') { const o = toolOn('anchor0', myId, 8); if (o && me.bd4 == null) me.bd4 = now + BOARD12 - toolAge(o) * 1000; if (!o && me.bd4 != null) { if (S.my.al) me.cds[myKey('Q')] = Math.max(me.cds[myKey('Q')], (me.bd4 - now) / 1000); me.bd4 = null; } } // 안 넘어뜨리고 사라져도 처음 쓴 때부터 12초
}
const spot4 = (x, h, y, CW, CH) => { pinV.set(x, h, y).project(camera); return pinV.z < 1 ? [(pinV.x + 1) * CW / 2, (1 - pinV.y) * CH / 2] : null; };
function drawNew4(CW, CH) {
  if (S?.my?.t == null) return; const s = CH / 900;
  for (const o of S.tools || []) { const k = o[3], t = toolAge(o); if (foeOf(o[4])) continue; let p;
    if (k === 'haven4' && t < 5 && o[6][0] !== myId) { const q = manOf(o[6][0]); if (q && (p = spot4(q.x, q.z + 62, q.y, CW, CH))) text(`일으키기 ${o[6][1]}%`, p[0], p[1], 18 * s, HGRN, 'center'); } }
  if ((S.tools || []).some(o => o[3] === 'haven1' && !foeOf(o[4]) && toolAge(o) < 8)) for (const q of others.values()) if (foeOf(q.t) && q.vis && !q.covered && !q.mon) { const p = spot4(q.x, headPos(q, 50), q.y, CW, CH); if (p) text(String(Math.max(1, Math.round(q.hp))), p[0], p[1], 20 * s, q.hp < 40 ? '#ff8a8a' : q.hp < 75 ? '#ffe08a' : '#d8ffe6', 'center'); } // 진단: 보이는 적의 남은 체력
  const e = S.my.al && toolOn('ciel1', myId, 10); if (e) for (const a of e[6]) { const r = a - yaw - P2, R = 120 * s, X = CW / 2 + Math.cos(r) * R, Y = CH / 2 + Math.sin(r) * R; ctx.save(); ctx.translate(X, Y); ctx.rotate(r); ctx.fillStyle = CRED; ctx.strokeStyle = 'rgba(30,0,4,.7)'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(16 * s, 0); ctx.lineTo(-8 * s, -13 * s); ctx.lineTo(-2 * s, 0); ctx.lineTo(-8 * s, 13 * s); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore(); } // 등 뒤의 적이 있는 쪽
  const d = toolIn('haven4', myId, 5); if (S.my.al && d) { const g = ctx.createRadialGradient(CW / 2, CH / 2, CH * .3, CW / 2, CH / 2, CW * .62); g.addColorStop(0, 'rgba(20,80,48,0)'); g.addColorStop(1, 'rgba(20,80,48,.75)'); ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH); ctx.strokeStyle = 'rgba(0,20,10,.6)'; ctx.lineWidth = 12 * s; ctx.beginPath(); ctx.arc(CW / 2, CH / 2, 46 * s, 0, TAU); ctx.stroke(); ctx.strokeStyle = HGRN; ctx.lineWidth = 8 * s; ctx.beginPath(); ctx.arc(CW / 2, CH / 2, 46 * s, -P2, -P2 + TAU * d[6][1] / 100); ctx.stroke(); }
}
function new4Text() {
  let line = bowing() ? `${TOUCH ? '사격 단추로' : '왼쪽 클릭으로'} 활을 쏩니다 · ${myKey('Q')}를 다시 누르면 취소` : undefined; for (const o of S.tools || []) { const t = toolAge(o), k = o[3], to = o[6], own = o[10] === myId, foe = !!foeOf(o[4]), c = Math.cos(o[7]), n = Math.sin(o[7]), u = (me.x - o[0]) * c + (me.y - o[1]) * n, w = Math.abs((me.y - o[1]) * c - (me.x - o[0]) * n), left = s => (s - t).toFixed(1) + '초';
    if ((k === 'ciel0' || k === 'ciel3') && to[0] === myId && !to[2] && t < to[1] / 1000) return '기계 매가 나에게 날아옵니다 · 쏘면 떨어집니다!';
    if (k === 'haven4' && to[0] === myId && t < 5) return `쓰러짐 ${left(5)} · 우리 편 곁으로 기어가세요 ${to[1]}%`;
    if (k === 'anchor0' && to[0] && t < .45 && u > -5 && u < 90 && w < 70) return '벽판이 넘어집니다 · 비키세요!';
    if (k === 'haven4' && !foe && to[0] !== myId && t < 5 && Math.hypot(me.x - o[0], me.y - o[1]) < 300) line = '쓰러진 우리 편 곁에 2초 있으면 일으킬 수 있습니다';
    if (k === 'hanul3' && !foe && t < 8 && Math.hypot(me.x - o[0], me.y - o[1]) < o[2]) { const a = o[7] + t * .6, X = (me.x - o[0]) * Math.cos(a) + (me.y - o[1]) * Math.sin(a), Y = (me.y - o[1]) * Math.cos(a) - (me.x - o[0]) * Math.sin(a), h = o[2] / 2, blue = Math.hypot(X - h, Y) < h ? false : Math.hypot(X + h, Y) < h ? true : Y > 0; line = Math.hypot(X, Y) < 20 ? '태극 한가운데 · 20% 덜 받고 20% 더 줍니다' : blue ? '태극 푸른 쪽 · 총 피해를 20% 덜 받습니다' : '태극 붉은 쪽 · 내 총 피해가 20% 늘어납니다'; }
    if (k === 'hanul2' && foe && t < 1 && Math.hypot(me.x - o[0], me.y - o[1]) < o[2] + 6) return '누이의 화살이 떨어집니다 · 비키세요!';
    if (k === 'haven0' && to[0] === myId && t < 8) line = `등불 ${left(8)} · 더 다친 우리 편을 스치면 넘어갑니다`;
    if (k === 'haven2' && to[0] === myId && t < 8) line = t < 4 ? `지혈: 돌려받을 체력 ${Math.floor(to[1])}` : `지혈: 체력이 돌아옵니다 ${to[2]}/${Math.floor(to[1])}`;
    if (k === 'anchor1' && (own || to[0] === myId) && t < 8) { const p = manOf(own ? to[0] : o[10]); line = p && dist(me, p) < 50 ? `등 맞대기 ${left(8)} · 뒤에서 온 총알 절반` : `등 맞대기 ${left(8)} · 2.5m 안으로 붙으세요`; }
    if (k === 'anchor2' && (own || to[0] === myId) && t < 6) line = `엄지척 ${left(6)} · 둘 중 누가 처치해도 둘 다 회복`;
    if (k === 'haven3' && to.includes(myId) && t < 8) line = `코드 그린 ${left(8)} · 쓰러져도 한 번 기어서 버팁니다`;
    if (k === 'hanul0' && own && t > to[1] / 1000 && t < to[1] / 1000 + 5) line = `우는 화살 ${(to[1] / 1000 + 5 - t).toFixed(1)}초 · 지금 ${myKey('E')}로 바꾸면 울이 화살 자리에 나타납니다`;
    if (!own) continue;
    if (k === 'anchor0' && !to[0] && t < 8) line = `벽판 ${left(8)} · 한 번 더 누르면 앞으로 넘어뜨립니다`; if (k === 'anchor3' && t < 8) line = `밀고 가는 벽 ${left(8)} · 튼튼함 ${Math.max(0, to[0])}`;
    if (k === 'ciel1' && t < 10) line = to.length ? `등 뒤에 적 ${to.length}명!` : `등 뒤의 눈 ${left(10)}`; if (k === 'ciel2' && t < 8) line = `붉은 깃털 ${left(8)} · 적은 깃털에서 총소리를 듣습니다`; if (k === 'haven1' && t < 8) line = `진단 ${left(8)} · 우리 팀에게 보이는 적의 체력이 보입니다`; if (k === 'hanul5' && t < 8) line = `까치 다리 ${left(8)} · 남은 힘 ${to[0]}`; }
  return line;
}
