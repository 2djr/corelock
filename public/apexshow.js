// 레퀴엠 둘러보기(Y)에서 총 둘레의 불빛과 깃. 문폴과 태양 불사조는 moonfall.js와 solar.js의 stage가 모두 그리고, 전설과 신화는 finacts.js의 SHOWS
// 좌표와 make, pose의 약속은 SHOWS와 같다: 총의 가운데가 (0, 0), x 오른쪽, y 위, z 카메라 쪽, T는 초(7.4초)
window.apexShow = (THREE, F3) => {
  const { mold, glows, flakes, sparks, ribbons, quill, V } = F3, TAU = Math.PI * 2, M4 = () => new THREE.Matrix4(), Q = () => new THREE.Quaternion();
  const lerp = (a, b, t) => a + (b - a) * t, cl = u => Math.max(0, Math.min(1, u)), sm = (T, a, b) => { const u = cl((T - a) / (b - a)); return u * u * (3 - 2 * u); }, hump = (T, a, b, c, d) => sm(T, a, b) * (1 - sm(T, c, d)), hop = (T, a, d) => { const u = (T - a) / d; return u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0; };
  const eo = (T, a, b, p = 3) => 1 - (1 - cl((T - a) / (b - a))) ** p, ei = (T, a, b, p = 3) => cl((T - a) / (b - a)) ** p, mul = s => (a, b) => (s = s * 16807 % 2147483647, a + (b - a) * s / 2147483647), after = (T, a, k) => T > a ? Math.exp(-(T - a) * k) : 0;
  const mat = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sy = s, sz = s) => M4().compose(V(x, y, z), Q().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(s, sy, sz));

  // 총 뒤의 맵을 어둡게 하는 막. set(통째로, 총 둘레만, 물들일 빛깔)
  const shade = () => { const u = { T: { value: 0 }, k: { value: new THREE.Vector2() }, c: { value: V() } }, m = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1000).translate(0, 0, -132), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 q; void main() { q = position.xy / 420.; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', fragmentShader: 'varying vec2 q; uniform vec2 k; uniform vec3 c; void main() { float f = max( 0., 1. - dot( q, q ) ); gl_FragColor = vec4( c, k.x + k.y * f * f * f ); }' })); m.frustumCulled = false; m.renderOrder = 27; return { m, u, set(k, near, c) { m.visible = k + near > .004; u.k.value.set(k, near * (1 - k)); u.c.value.set(...c); } }; };

  const SHOWS = {};
  // ---- 레퀴엠 "금지된 기록": 까마귀와 손은 requiem.js가 움직이고, 여기서는 떠오른 모래시계 둘레를 도는 영혼의 불빛과 흩날리는 깃, 숫자판의 기운만 그린다 ----
  SHOWS['레퀴엠'] = {
    make() { const M = mold(); M.part('none'); const b0 = M.bone([0, 0, -400]); M.add(new THREE.BoxGeometry(1, 1, 1), mat(0, 0, -400), [0, 0, 0], { k: [b0] }); const q = M.done(F3.pic('white', 8, 8, (x, W) => { x.fillStyle = '#fff'; x.fillRect(0, 0, W, W); }), { glow: '#9a5cff', key: [-.4, .7, .6], keyC: [.6, .56, .78], sky: [.42, .38, .64], gnd: [.16, .1, .3], rim: [.5, .34, .95], pool: '#0a0618' }, { air: true }), glow = glows(22, true), rib = ribbons(9, 40, { air: true }), dark = shade(), rnd = mul(47), L = [], E = [], S = [];
      const col = () => { const k = rnd(0, 1); return [lerp(.1, .3, k), lerp(.07, .14, k), lerp(.2, .56, k)]; };
      for (let i = 0; i < 44; i++) { const back = i % 2, t = (back ? 6.55 : 2.15) + rnd(-.05, .45); L.push({ p: [rnd(-40, 90), rnd(10, 60), rnd(-20, 20)], v: [rnd(-46, 46), rnd(-6, 52), rnd(-26, 40)], b: t, l: rnd(1, 1.9), s: rnd(8, 18), turn: rnd(.4, 1.1), col: col() }); }
      for (let i = 0; i < 90; i++) { const a = rnd(0, TAU), v = rnd(20, 120), t = i % 3 ? rnd(3.4, 5.9) : 6.42 + rnd(-.03, .1); E.push(i % 3 ? { p: [rnd(-30, 30), rnd(20, 90), rnd(-16, 16)], v: [rnd(-12, 12), rnd(16, 58), rnd(-6, 10)], b: t, l: rnd(.9, 1.7), s: rnd(1.2, 2.6), col: [rnd(.6, .85), rnd(.3, .5), 1] } : { p: [0, 10, 6], v: [Math.cos(a) * v, Math.sin(a) * v, rnd(-20, 60)], b: t, l: rnd(.5, 1.1), s: rnd(1.6, 4), col: [rnd(.55, .9), rnd(.3, .6), 1], star: i % 2 === 0 }); }
      for (let i = 0; i < 9; i++) S.push({ a: i / 9 * TAU + rnd(-.3, .3), r: rnd(38, 78), h: rnd(-34, 40), w: rnd(1.5, 2.4) * (i % 3 ? -1 : 1), k: rnd(.12, .5), s: rnd(7, 13), t: 3.25 + i * .09 });
      return { q, b0, S, glow, rib, dark, x: [dark, glow, rib, sparks(E, { drag: 1.3, air: true }), flakes(quill({ wide: .26, curve: .3, sweep: .1 }), L, { g: -44, drag: 1.7, sway: 18, air: true })] }; },
    pose({ q, S, glow, rib, dark }, T, G) { q.n.none.a = 0; const show = hump(T, .2, 1.1, 6.5, 7.2), up = hump(T, 3.15, 3.7, 6, 6.5), hub = V(...G.pt(...G.eye)), top = V(...G.pt(G.eye[0], G.eye[1] + G.lift, G.eye[2])), C = top, join = after(T, 6.42, 3), see = hump(T, 4.68, 5, 5.6, 5.9), rgb = [.52, .26, 1];
      dark.set(.24 * up + .1 * see, .5 * show, [.02, .012, .05]);
      // 기록된 영혼: 거꾸로 도는 작은 불빛. 끝나면 모래시계 안으로 빨려 든다
      const at = (o, t) => { const a = o.a + (t - 3.2) * o.w * 1.7, in_ = ei(t, 5.85, 6.4, 2), out = eo(t, o.t, o.t + .8), r = o.r * out * (1 - in_), h = (o.h + 5 * Math.sin(t * 2.1 + o.a * 3)) * out * (1 - in_); return [C.x + Math.cos(a) * r, C.y + h + Math.sin(a) * r * o.k, C.z + Math.sin(a) * r * .9]; };
      S.forEach((o, i) => { const v = hump(T, o.t, o.t + .3, 6.2, 6.42), p = at(o, T); glow.set(i, p, o.s * (1 + .2 * Math.sin(T * 7 + i)), [.9, .74, 1], v, 0, i % 3 === 0 ? 1 : 0); glow.set(9 + i, p, o.s * 3.2, rgb, .4 * v); rib.set(i, w => at(o, Math.max(o.t, T - w * .5)), w => o.s * .42 * (1 - w) + .3, -.1, 1.05, [.6, .36, 1], .7 * v); });
      glow.set(18, C, 110, [.4, .18, .95], .5 * up); glow.set(19, hub, 60 + 120 * (1 - join), [.7, .46, 1], .9 * join * (T > 6.42 ? 1 : 0), 0, 1); const P = G.pt(...G.face); glow.set(20, P, 90, [.45, .2, 1], .42 * see); glow.set(21, G.pt(...G.face.map((v, i) => v + (i === 2 ? -.6 * G.big : 0))), 46 * hop(T, 4.7, .35), [.85, .65, 1], .9 * hop(T, 4.7, .35), 0, 1); } };

  return SHOWS;
};
