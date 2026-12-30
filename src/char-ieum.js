// ---- 이음 ---- 규칙은 rules.js의 이음, 문의 모양과 셈은 src/maps.js의 GATE. 문 하나 = [x, y, 보는 쪽, 바닥 높이]
const JADE = '#4fe0a0', PLUM = '#a25d92', FALL_AT = .8, FALL_S = 2, FALL_LOOP = .5; // rules.js의 FALL_WARN, FALL_MS와 같다
const gateAge = o => toolAge(o) * 1000 - o[6][2], gateOpen = o => !!M.GATE?.[o[3]] && !!o[6][1] && gateAge(o) >= 0 && gateAge(o) < o[6][3]; // 열린 뒤로 지난 ms
const gatesOn = () => S?.tools?.length ? S.tools.filter(gateOpen) : [];
const gateSides = f => { for (const o of gatesOn()) for (const k of [0, 1]) { const r = f(o[3], o[6][k], o[6][1 - k], o); if (r) return r; } return null; }; // 문마다 앞뒤 두 쪽
const gateFront = (A, x, y) => (x - A[0]) * Math.cos(A[2]) + (y - A[1]) * Math.sin(A[2]), gateSideways = (A, x, y) => (y - A[1]) * Math.cos(A[2]) - (x - A[0]) * Math.sin(A[2]);
const myGate = () => { const o = wield() === 'ieum' && toolBy('ieum0', myId); return o && !o[6][1] ? o : null; }; // 짝을 기다리는 내 문
const gateTight = at => (S.tools || []).some(o => M.GATE[o[3]] && [o[6][0], o[6][1]].some(d => d && d[2] === at[2] && Math.hypot(d[0] - at[0], d[1] - at[1]) <= 110));
const gateFloor = () => Math.round(M.floor(me.x, me.y, me.z));
function gateSpot(key, quiet) { // 바라보는 벽에 놓을 자리. 없으면 까닭을 알린다
  const say = s => { if (!quiet) note(s); return null; }, B = BOXES || [], z = gateFloor(), o = M.gateAim(M, WALLS, B, key, me.x, me.y, z, yaw);
  if (!o.at) return say({ far: '35m 안의 벽을 바라보고 쓰세요', wall: '여기에는 문을 달 수 없습니다. 맵의 벽을 바라보세요', room: '벽이 좁거나 앞이 막혀 문이 들어가지 않습니다' }[o.why]);
  if (key === 'ieum1' && !(o.to = M.gateBack(M, WALLS, B, key, o, z))) return say('벽 반대쪽이 막혀 있습니다'); if (gateTight(o.at) || o.to && gateTight(o.to)) return say('다른 문과 너무 가깝습니다'); return o;
}
function gateKey() { // Q: 첫 번째 문, 다시 누르면 짝이 되는 문
  const was = myGate(), o = gateSpot('ieum0'); if (!o) return false; if (!was) return true;
  send({ t: 'link2' }); me.link = performance.now(); return true;
}
function gateGrand() { // X: 내 앞의 벽과, 지도에서 고른 자리에서 가장 가까운 벽
  const B = BOXES || [], near = M.gateNear(M, WALLS, B, 'ieum3', me.x + Math.cos(yaw) * 60, me.y + Math.sin(yaw) * 60, gateFloor(), 400);
  if (!pickMap && (!near || gateTight(near))) { note('넓은 벽 앞에서 쓰세요'); return false; }
  return mapPick('X', p => { const z = p.z || 0, far = near && M.gateNear(M, WALLS, B, 'ieum3', p.x, p.y, z, 600); if (!far || gateTight(far) || far[2] === near[2] && Math.hypot(far[0] - near[0], far[1] - near[1]) <= 110) return note('그 둘레에는 큰 문을 달 벽이 없습니다'), me.ultAt = null; me.ultAt = [p.x, p.y, z]; }) === false ? false : !!me.ultAt;
}
// 걸어서 지나가기: 문 앞면을 넘어가려는 순간 짝이 되는 문 앞으로 옮긴다
function gateWalk(vx, vy, dt) {
  if (myMon() || me.fly) return; gateSides((key, A, B) => { const [hw, , , walk] = M.GATE[key], c = Math.cos(A[2]), s = Math.sin(A[2]), d = gateFront(A, me.x, me.y), v = vx * c + vy * s;
    if (!walk || v > -5 || d > 20 || d < -14 || d + v * dt > 0 || Math.abs(gateSideways(A, me.x, me.y)) > hw || Math.abs(me.z - A[3]) > 40) return false;
    const w = Math.max(-hw + 8, Math.min(hw - 8, -gateSideways(A, me.x, me.y))), at = w => [B[0] + Math.cos(B[2]) * 4 - Math.sin(B[2]) * w, B[1] + Math.sin(B[2]) * 4 + Math.cos(B[2]) * w], r = B[2] - A[2] + Math.PI, turn = (x, y) => [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];
    const from = { x: me.x, y: me.y }; me.z += B[3] - A[3]; M.ref = me.z; [me.x, me.y] = at(w); if (!free(me.x, me.y)) [me.x, me.y] = at(0);
    yaw += r; vmYaw += r; me.slideA += r; me.launchA += r; [me.wvx, me.wvy] = turn(me.wvx, me.wvy); [me.pvx, me.pvy] = turn(me.pvx, me.pvy); me.hist = null; me.rope = null; me.gateT = performance.now(); play('ipass', .9); at2(from, me); return true; });
}
const at2 = (...ps) => { for (const p of ps) emit('spark', 16, { x: p.x, y: p.y, h: 4, hr: 44, r: 16, v: 40, up: [10, 60], life: [.25, .5], s: [2.4, 1], c: [JADE, '#e2fff2'], w: .3 }); };
// 쏘기: 내 눈에서 나간 탄이 far 안에서 문에 닿는가. { d: 문까지, go(다음 걸음): 문 너머에서 이어 쏘기 }
function gateRay(dx, dy, slope, far) {
  if (!S.tools?.length) return null; const p = [me.x, me.y, eye()], q = [me.x + dx * far, me.y + dy * far, eye() + slope * far]; let best = null;
  gateSides((key, A, B) => { const t = M.gateCut(key, A, p, q); if (t >= 0 && t * far < (best?.d ?? 1e9)) best = { d: t * far, A, B }; return false; }); if (!best) return null; const { d, A, B } = best;
  return { d, go(f) { const was = [me.x, me.y, me.z], [x, y, r] = M.gateMap(A, B, me.x + dx * d, me.y + dy * d); me.x = x + Math.cos(B[2]) * .5; me.y = y + Math.sin(B[2]) * .5; me.z += slope * d + B[3] - A[3]; M.ref = B[3]; try { f(r); } finally { [me.x, me.y, me.z] = was; M.ref = me.z; } } };
}
function gateTrail([x1, y1, x2, y2, z1, z2], k, now) { // 남이 문으로 쏜 탄: 문 너머로 이어지는 길을 가까운 벽까지 그린다
  const L = Math.hypot(x2 - x1, y2 - y1); if (L < 1 || z2 == null) return; const dx = (x2 - x1) / L, dy = (y2 - y1) / L, slope = (z2 - z1 - 6) / L;
  gateSides((key, A, B) => { if (Math.abs(gateFront(A, x2, y2)) > 3 || gateFront(A, x1, y1) <= 0 || Math.abs(gateSideways(A, x2, y2)) > M.GATE[key][0] + 2 || Math.abs(z2 - A[3] - 32) > 40) return false;
    const [x, y, r] = M.gateMap(A, B, x2, y2), a = Math.atan2(dy, dx) + r, X = Math.cos(a), Y = Math.sin(a), h = z2 + B[3] - A[3], ox = x + Math.cos(B[2]) * .5, oy = y + Math.sin(B[2]) * .5; let t = 1200; for (const w of WALLS) t = Math.min(t, rayRect(ox, oy, X, Y, w)); for (const b of BOXES || []) t = Math.min(t, M.rayBox(ox, oy, h, X, Y, slope, b)); if (slope < 0) t = Math.min(t, (h - B[3]) / -slope);
    fx.push({ z: B[3], v: ['shot', x, y, x + X * t, y + Y * t, h - 6, Math.max(B[3] + 1, h + slope * t)], t: now, k, tape: 1 }); return true; });
}
// 보기: v(사람)가 문 너머로 q를 보는가. far: 두 길을 더한 거리의 한도
const gateSight = (v, q, far) => !!gateSides((key, A, B) => { if (Math.hypot(v.x - A[0], v.y - A[1]) + Math.hypot(q.x - B[0], q.y - B[1]) > far + 40) return false; const a = Math.atan2(q.y - B[1], q.x - B[0]), vz = v.z || 0;
  for (const w of [0, -1, 1]) for (const h of [30, 16]) { const o = M.gateSee(key, A, B, [v.x, v.y, vz + EYE], [q.x - Math.sin(a) * 11 * w, q.y + Math.cos(a) * 11 * w, q.z + h]); if (o && !blocked(v, { x: o.a[0], y: o.a[1], z: o.a[2] - EYE }) && !blocked({ x: o.b[0], y: o.b[1], z: o.b[2] - EYE }, { x: q.x - Math.sin(a) * 11 * w, y: q.y + Math.cos(a) * 11 * w, z: q.z + h - EYE })) return true; } return false; });
const gateSpied = (q, far = 1300) => { if (!gatesOn().length) return false; if (S.my?.al && gateSight(me, q, far)) return true; for (const m of others.values()) if (m !== q && m.t === S.my?.t && gateSight(m, q, far)) return true; return false; };
// 끝없는 낙하: 0.5초에 한 번씩 천장에서 바닥으로. 서버는 바닥에 있는 것으로 안다
function fallAt(id) { const o = S?.tools?.length && S.tools.find(o => o[3] === 'ieum2' && o[6].includes(id)), t = o ? toolAge(o) - FALL_AT : -1; if (t < 0 || t > FALL_S) return 0; const H = id === myId && calmEye ? 26 : fallH(o); return Math.max(.01, H * (1 - (t / FALL_LOOP) ** 1.3 % 1)); }
const fallH = o => Math.min(90, M.ceil(o[0], o[1], o[9] || 0) - 36 - (o[9] || 0));
function ieumSeen({ v: [k, id, ax, ay, bx, by], z = 0 }, now) {
  if (!k) { at('ilink', { x: ax, y: ay }, 1100); at('ilink', { x: bx, y: by }, 1100); return; }
  if (id === myId) return; const q = others.get(id); if (q) { q.x = bx; q.y = by; q.z = z; if (q.views) q.views.count = Math.min(1, q.views.count); } at('ipass', { x: ax, y: ay }, 700); at('ipass', { x: bx, y: by }, 700); at2({ x: ax, y: ay }, { x: bx, y: by });
}
const gateHeard = new Map();
function ieumFrame(now) {
  for (const o of S.tools || []) if (M.GATE[o[3]] && o[6][1]) { const id = o[3] + o[10] + o[6][1], a = gateAge(o), st = a < 0 ? 0 : a < o[6][3] - 350 ? 1 : 2; if ((gateHeard.get(id) ?? st) < st) for (const [x, y] of [o[6][0], o[6][1]]) at(st > 1 ? 'ishut' : 'iopen', { x, y }, o[3] === 'ieum3' ? 1500 : 900, o[3] === 'ieum3' ? 1 : .8); gateHeard.set(id, st); if (gateHeard.size > 40) gateHeard.clear(); }
  if (me.link && now - me.link > 900) { if (myGate()) me.cds[myKey('Q')] = 0; me.link = 0; } // 서버가 두 번째 문을 안 받아 주었으면 다시 누를 수 있다
  const f = S.my?.al ? fallAt(myId) : 0; if (f) { if (!me.fall) play('ifall', .9); me.fall = f; me.z = M.floor(me.x, me.y, S.tools.find(o => o[3] === 'ieum2' && o[6].includes(myId))[9] || 0) + f; me.vz = 0; me.gnd = false; } else if (me.fall) { me.z -= me.fall; me.fall = 0; me.vz = 0; play('land', .8); }
  const w = myGate() && S.my.al && gateSpot('ieum0', 1); if (w) { const m = prop('gate0', w.at[0], w.at[3], w.at[1], w.at[2], 1, ghostMat); m.renderOrder = 3; } // 짝이 되는 문이 설 자리
}
function ieumText() {
  let line; for (const o of S.tools || []) if (o[3] === 'ieum2') { const t = toolAge(o); if (o[6].includes(myId) && t < FALL_AT + FALL_S) return `끝없는 낙하 ${(FALL_AT + FALL_S - t).toFixed(1)}초 · 떨어지면서도 쏠 수 있습니다`; if (t < FALL_AT && Math.hypot(me.x - o[0], me.y - o[1]) < o[2] + 20 && Math.abs(me.z - (o[9] || 0)) < 50) line = '바닥이 열립니다 · 원 밖으로 나가세요!'; }
  if (line) return line; const w = myGate(); if (w) return `두 번째 문을 달 벽을 보고 Q · ${Math.max(0, 15 - toolAge(w)).toFixed(0)}초`;
}
// ---- 문 너머 그리기: 짝이 되는 문 뒤에 둔 카메라로 문 크기만큼만 먼저 그려 베껴 두고, 문 안쪽 면에 그대로 비춘다 ----
const gateLive = [], gateBox = new THREE.BoxGeometry(1, 1, 1).translate(-.5, .5, 0), gateCam = new THREE.PerspectiveCamera(), GATE_IN = 11; let gateTick = 0; // GATE_IN: 문 안쪽 깊이
gateCam.matrixAutoUpdate = gateCam.matrixWorldAutoUpdate = false;
const gateMat = () => new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { map: { value: null }, vp: { value: new THREE.Matrix4() }, box: { value: new THREE.Vector4() }, on: { value: 0 }, T: { value: 0 } }, vertexShader: 'varying vec4 q; varying vec3 w; uniform mat4 vp; void main() { vec4 p = modelMatrix * vec4( position, 1. ); q = vp * p; w = position; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: `varying vec4 q; varying vec3 w; uniform sampler2D map; uniform vec4 box; uniform float on, T;
void main() { // on 0: 멀거나 문 속의 문이면 별이 뜬 밤빛만 보인다
  if ( on > .5 ) { gl_FragColor = vec4( texture2D( map, clamp( q.xy / q.w * .5 + .5, box.xy, box.zw ) ).rgb, 1. ); return; }
  vec2 p = vec2( w.z * 3., w.y * 3. ); float a = sin( p.x * 3. + T + 2. * sin( p.y * 2. - T * .7 ) ) * .5 + .5; vec2 c = floor( p * 9. ), f = fract( p * 9. ) - .5; float r = fract( sin( dot( c, vec2( 12.98, 78.23 ) ) ) * 43758.5 );
  vec3 col = mix( vec3( .07, .09, .2 ), vec3( .16, .42, .36 ), a * ( 1. - w.y ) ) + step( .8, r ) * smoothstep( .22, .0, length( f ) ) * ( .5 + .5 * sin( T * 3. + r * 40. ) ); gl_FragColor = vec4( col, 1. ); }` });
function gateDraw(o, no) { // KITDRAW의 ieum0, ieum1, ieum3
  const key = 'ieum' + no, [hw, top, low, walk] = M.GATE[key], [A, B, warn, life] = o.to, ms = o.t * 1000 - warn, open = B ? Math.max(0, Math.min(1, ms / 260, (life - ms) / 350)) : 0, e = open * open * (3 - 2 * open);
  for (const [D, E] of B ? [[A, B], [B, A]] : [[A]]) { const [x, y, a, z] = D, c = Math.cos(a), s = Math.sin(a), up = 1 - (1 - Math.min(1, o.t / .3)) ** 3; if (Math.hypot(x - camera.position.x, y - camera.position.z) > 2600) continue; M.ref = z;
    prop('gate' + no, x, z, y, a).scale.y = up; const bar = reMesh(unitBox, rimMat[foeOf(o.team)]); bar.scale.set(1.2, 1.6, (hw * 2 - 2) * (B ? Math.max(.02, Math.min(1, 1 - ms / life)) : 1)); bar.position.set(x + c * 2.8, z + (top + 5) * up, y + s * 2.8); bar.rotation.y = -a; dyn.add(bar); // 문 위의 띠: 우리 편 초록, 적 빨강. 닫힐 때까지 남은 만큼 짧아진다
    for (const m of [-1, 1]) { const h = m * hw, l = prop('leaf' + no, x + c * 1.4 - s * h, z, y + s * 1.4 + c * h, a + (m > 0 ? Math.PI : 0) + m * e * 2.7 * (1 + .015 * Math.sin(o.t * 3 + m))); l.scale.y = up; }
    if (!B || ms < 0) { const k = B ? 1 + ms / warn : .4 + .2 * Math.sin(o.t * 5), g = addM(unitBox, null, JADE, .35 + .5 * k); g.scale.set(.6, (top - low) * up, 1.2 + 3 * k); g.position.set(x + c * 2.2, z + (low + (top - low) / 2) * up, y + s * 2.2); g.rotation.y = -a; dyn.add(g); emit('spark', o.n(B ? 26 : 8), { x: x + c * 6, y: y + s * 6, h: low + 4, hr: top - low, r: hw * .8, life: [.3, .6], s: [2.4, .8], c: [JADE, '#e2fff2'], w: .4 }); } // 열리기 전: 두 문짝 사이로 옥빛이 샌다
    if (!e) continue; const m = reMesh(gateBox, pooled('gateIn', gateMat)); m.scale.set(GATE_IN, top - low, hw * 2); m.position.set(x, z + low, y); m.rotation.y = -a; m.material.uniforms.on.value = 0; m.material.uniforms.T.value = o.t; dyn.add(m); gateLive.push({ m, A: D, B: E, hw, top, low, id: o.by + key + x + ',' + y });
    if (walk) emit('glow', o.n(6), { x: x + c * 3, y: y + s * 3, h: 2, hr: top - 6, r: hw * .8, life: [.6, 1.1], s: [2.4, 1], c: [JADE, '#ffffff'], w: .3 });
  }
}
const gateShots = []; // 베껴 둔 그림 두 장 { tex, vp, box, id }
function gateRender() { // 마지막 그리기 바로 앞에서. 보이는 문 두 개까지(느린 기기는 하나, 장면을 걸러 가며)
  if (!gateLive.length) return; const { width: W0, height: H0 } = renderer.domElement, cam = camera, vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert()), p4 = new THREE.Vector4(), list = [];
  for (const g of gateLive) { const { A, hw, top, low } = g, d = gateFront(A, cam.position.x, cam.position.z), far = Math.hypot(cam.position.x - A[0], cam.position.z - A[1]); if (d < .05 || far > 1500) continue; let x0 = 1, y0 = 1, x1 = -1, y1 = -1;
    for (let i = 0; i < 8; i++) { const w = (i & 1 ? 1 : -1) * hw, b = i & 4 ? -GATE_IN : 0; p4.set(A[0] + Math.cos(A[2]) * b - Math.sin(A[2]) * w, A[3] + (i & 2 ? top : low), A[1] + Math.sin(A[2]) * b + Math.cos(A[2]) * w, 1).applyMatrix4(vp); if (p4.w < 1) p4.set(p4.x * 1e3, p4.y * 1e3, 1, 1); /* 눈 뒤로 넘어간 모서리는 그쪽 화면 끝까지로 본다 */ x0 = Math.min(x0, p4.x / p4.w); x1 = Math.max(x1, p4.x / p4.w); y0 = Math.min(y0, p4.y / p4.w); y1 = Math.max(y1, p4.y / p4.w); }
    x0 = Math.max(-1, x0); y0 = Math.max(-1, y0); x1 = Math.min(1, x1); y1 = Math.min(1, y1);
    const x = Math.max(0, Math.floor((x0 + 1) / 2 * W0) - 1), y = Math.max(0, Math.floor((y0 + 1) / 2 * H0) - 1), w = Math.min(W0, Math.ceil((x1 + 1) / 2 * W0) + 1) - x, h = Math.min(H0, Math.ceil((y1 + 1) / 2 * H0) + 1) - y; if (w < 4 || h < 4 || x1 <= x0 || y1 <= y0) continue;
    const from = { x: cam.position.x, y: cam.position.z, z: cam.position.y - EYE }; if (far > 60 && [0, -.8, .8].every(k => blocked(from, { x: A[0] + Math.cos(A[2]) * 3 - Math.sin(A[2]) * hw * k, y: A[1] + Math.sin(A[2]) * 3 + Math.cos(A[2]) * hw * k, z: A[3] + Math.max(0, low) + 24 - EYE }))) continue; Object.assign(g, { x, y, w, h, d }); list.push(g); }
  list.sort((a, b) => b.w * b.h - a.w * a.h).length = Math.min(list.length, leanEffects ? 1 : 2); const old = gateTick++ % 2 && slowWindows > 0, sky = cam.userData.sky, kids = cam.children.map(o => o.visible);
  for (const [i, g] of list.entries()) { let s = gateShots[i]; if (!s || s.tex.image.width !== W0 || s.tex.image.height !== H0) { s?.tex.dispose(); s = gateShots[i] = { tex: new THREE.FramebufferTexture(W0, H0), vp: new THREE.Matrix4(), box: new THREE.Vector4() }; s.tex.minFilter = s.tex.magFilter = THREE.LinearFilter; s.tex.generateMipmaps = false; }
    if (!(old && s.id === g.id)) { const { A, B, x, y, w, h, d } = g, r = B[2] - A[2] + Math.PI, C = gateCam, P = C.projectionMatrix.copy(cam.projectionMatrix); s.id = g.id; s.vp.copy(vp); s.box.set((x + 1) / W0, (y + 1) / H0, (x + w - 1) / W0, (y + h - 1) / H0);
      C.matrixWorld.makeTranslation(B[0], B[3], B[1]).multiply(new THREE.Matrix4().makeRotationY(-r)).multiply(new THREE.Matrix4().makeTranslation(-A[0], -A[3], -A[1])).multiply(cam.matrixWorld); C.matrixWorldInverse.copy(C.matrixWorld).invert(); C.position.setFromMatrixPosition(C.matrixWorld); C.near = cam.near; C.far = cam.far;
      P.premultiply(new THREE.Matrix4().set(W0 / w, 0, 0, (W0 - 2 * x - w) / w, 0, H0 / h, 0, (H0 - 2 * y - h) / h, 0, 0, 1, 0, 0, 0, 0, 1)); // 문이 보이는 네모만큼만 잘라 그린다
      if (d > 5) { const q = new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(Math.cos(B[2]), 0, Math.sin(B[2])), new THREE.Vector3(B[0], B[3], B[1])).applyMatrix4(C.matrixWorldInverse), c = new THREE.Vector4(q.normal.x, q.normal.y, q.normal.z, q.constant), e = P.elements; c.multiplyScalar(2 / c.dot(new THREE.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]))); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w; } // 짝이 되는 문 뒤의 벽은 잘라 낸다
      C.projectionMatrixInverse.copy(P).invert(); cam.children.forEach(o => { o.visible = false; }); sky.position.copy(C.position); const twin = gateLive.find(o => o.A === B)?.m; if (twin) twin.visible = false;
      renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h); renderer.setScissorTest(true); renderer.render(scene, C); renderer.setScissorTest(false); renderer.setViewport(0, 0, W0, H0); renderer.copyFramebufferToTexture(s.tex); if (twin) twin.visible = true; sky.position.copy(cam.position); }
    g.shot = s; }
  cam.children.forEach((o, i) => { o.visible = kids[i]; });
  for (const g of list) { const u = g.m.material.uniforms; u.on.value = 1; u.map.value = g.shot.tex; u.vp.value.copy(g.shot.vp); u.box.value.copy(g.shot.box); }
}
function drawIeum(CW, CH) { // 문을 지난 순간 화면 가장자리에 옥빛이 스친다
  const k = 1 - (performance.now() - (me.gateT || -1e9)) / 350; if (k <= 0) return; const g = ctx.createRadialGradient(CW / 2, CH / 2, CH * .36, CW / 2, CH / 2, CW * .62); g.addColorStop(0, 'rgba(79,224,160,0)'); g.addColorStop(1, `rgba(79,224,160,${.5 * k})`); ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
}
