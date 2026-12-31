// 이야기: 6-2의 세계(왼쪽, 주황)와 5-2의 세계(오른쪽, 청록)가 같은 운동장에서 부딪친다. 라운드마다 하늘의 두 세계가 다가온다. 길과 규칙은 그대로이고, 하늘과 담 밖과 빛깔만 이야기를 한다
// 운동장 맵의 모습(반 대항전): 모래 운동장과 석회 선, 굴러가는 큰 공, 매달린 박, 만국기 줄, 조회대와 응원석, 담 밖의 학교. 무늬는 모두 코드로 그린다
// 자리와 규칙은 여기 없다: 자리는 src/maps.js의 MAPS.yard, 공과 박의 시계는 rules.js의 "운동장". 두 반의 색은 언제나 같은 크기와 같은 수로 쓴다(왼쪽 주황 6-2, 오른쪽 청록 5-2)
window.yard = (THREE, { sky, paint, grad, pile, emit }) => {
  const TAU = Math.PI * 2, P2 = Math.PI / 2, OR = '#ff7a1f', TL = '#19b9cc', CREAM = '#f4ead6', BRICK = '#b5694a', WOOD = '#b98350', DARK = '#33414f', LIME = '#fbf8ee', YEL = '#f6c445', SEA = '#4f9a8d', FONT = '"Pretendard Variable", "Noto Sans KR", sans-serif';
  const rnd = i => { const v = Math.sin(i * 91.7 + 4.3) * 43758.5453; return v - Math.floor(v); };

  // ---- 무늬 ----
  const pane = (x, a, b, w, h, k) => { // 교실 창문: 옥색 창틀과 종이 장식
    x.fillStyle = 'rgba(60,40,30,.28)'; x.fillRect(a - 1, b - .4, w + 2, h + 2.6); x.fillStyle = '#eef3ee'; x.fillRect(a - 1, b - 1, w + 2, h + 2); x.fillStyle = grad(x, a, b, a + w, b + h, '#8fb9c9', '#5c8296'); x.fillRect(a, b, w, h);
    x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.moveTo(a + w * .12, b + h); x.lineTo(a + w * .42, b); x.lineTo(a + w * .58, b); x.lineTo(a + w * .28, b + h); x.fill();
    if (k % 3 === 0) for (let i = 0; i < 5; i++) { x.fillStyle = [YEL, '#ef8fa0', '#ffffff', '#8fd0a0'][(i + k) % 4]; x.beginPath(); x.arc(a + 2.4 + i * (w - 4.8) / 4, b + h - 3 - i % 2 * 2.4, 1.5, 0, 7); x.fill(); }
    if (k % 3 === 1) { x.fillStyle = 'rgba(255,248,230,.75)'; x.fillRect(a, b, w * .3, h); x.fillStyle = 'rgba(180,150,110,.35)'; for (let i = 0; i < 3; i++) x.fillRect(a + 1 + i * w * .09, b, .5, h); }
    x.fillStyle = SEA; x.fillRect(a + w / 2 - .6, b, 1.2, h); x.fillRect(a, b + h * .36, w, 1); x.fillStyle = '#cdbfa6'; x.fillRect(a - 2, b + h + 1, w + 4, 1.8);
  };
  const plaster = (x, w, h, c) => { x.fillStyle = c; x.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(120,90,60,.022)'; const r = .6 + rnd(i) * 2.4, a = r + rnd(i + 200) * (w - 2 * r), b = r + rnd(i + 400) * (h - 2 * r); x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } };
  const bricks = (x, w, y0, h, n) => { x.fillStyle = '#8c5440'; x.fillRect(0, y0, w, h); const bh = h / n, bw = w / Math.round(w / 8.2); for (let r = 0; r < n; r++) for (let c = -1; c * bw < w; c++) { const a = c * bw + r % 2 * bw / 2; x.fillStyle = ['#b86f51', '#ad6448', '#c17a59', '#a55e44'][(r * 3 + c * 5 + 20) % 4]; const l = Math.max(0, a + .35), q = Math.min(w, a + bw - .35); if (q > l) x.fillRect(l, y0 + r * bh + .35, q - l, bh - .7); } };
  function facade(x) { // 교사(164×100): 두 줄 교실 창, 아래는 붉은 벽돌
    plaster(x, 164, 100, '#ecdfc6'); x.fillStyle = '#d8c6a6'; x.fillRect(0, 0, 164, 4); x.fillStyle = '#fff'; x.fillRect(0, 4, 164, .8); x.fillStyle = '#dfcfb2'; for (const a of [0, 41, 82, 123]) x.fillRect(a, 5, 4, 72); x.fillStyle = 'rgba(110,80,50,.18)'; for (const a of [4, 45, 86, 127]) x.fillRect(a, 5, .7, 72);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) pane(x, 9 + c * 41, 11 + r * 34, 28, 20, r * 5 + c);
    bricks(x, 164, 78, 22, 5); x.fillStyle = CREAM; x.fillRect(0, 76.6, 164, 1.8); x.fillStyle = 'rgba(50,30,20,.3)'; x.fillRect(0, 78.4, 164, 1);
  }
  const wall = x => { // 담과 창고 벽(80×100): 크림색 위, 청록이 도는 회색 아래, 노란 띠
    plaster(x, 80, 100, '#e9dfcb'); x.fillStyle = '#7fa39c'; x.fillRect(0, 60, 80, 40); for (let i = 0; i < 30; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(20,50,50,.07)'; x.fillRect(rnd(i) * 70, 62 + rnd(i + 50) * 36, 10, .6); } x.fillStyle = YEL; x.fillRect(0, 58, 80, 2.4); x.fillStyle = 'rgba(40,30,20,.2)'; x.fillRect(0, 60.4, 80, .8); x.fillStyle = 'rgba(70,50,30,.22)'; x.fillRect(0, 0, .7, 100); x.fillRect(40, 0, .5, 58); x.fillStyle = '#cbbb9d'; x.fillRect(0, 0, 80, 4); x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(0, 4, 80, .7); };
  const crate = x => { // 체육 매트 더미(50×50): 접은 매트 다섯 장
    for (let r = 0; r < 5; r++) { const y = r * 10, c = ['#4f7f9e', '#5b8f73', '#4f7f9e', '#5b8f73', '#4f7f9e'][r]; x.fillStyle = c; x.fillRect(0, y, 50, 10); x.fillStyle = grad(x, 0, y, 0, y + 10, 'rgba(255,255,255,.28)', 'rgba(255,255,255,0)', 'rgba(10,20,30,.34)'); x.fillRect(0, y, 50, 10); x.fillStyle = 'rgba(240,240,225,.75)'; for (let i = 1; i < 50; i += 2.4) x.fillRect(i, y + 1.6, 1.2, .35); x.fillStyle = '#e9e1cd'; x.fillRect(r % 2 ? 32 : 10, y + 3.6, 8, 2.6); x.fillStyle = 'rgba(20,20,20,.35)'; x.fillRect(r % 2 ? 33.5 : 11.5, y + 4.5, 5, .8); x.fillStyle = 'rgba(10,16,24,.5)'; x.fillRect(0, y + 9.5, 50, .5); } x.fillStyle = 'rgba(10,16,24,.25)'; x.fillRect(0, 0, .8, 50); x.fillRect(49.2, 0, .8, 50); };
  const floor = x => { // 마사토 운동장(128×128): 고운 모래와 갈퀴 자국. 사람이 묻히지 않게 무늬는 옅게
    x.fillStyle = '#d2b48a'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 260; i++) { const r = 3 + rnd(i) * 9, a = r + rnd(i + 300) * (128 - 2 * r), b = r + rnd(i + 600) * (128 - 2 * r); x.fillStyle = ['rgba(236,212,168,.16)', 'rgba(168,130,86,.10)', 'rgba(214,176,128,.16)'][i % 3]; x.beginPath(); x.ellipse(a, b, r, r * .6, rnd(i + 900) * 3, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(150,112,72,.13)'; x.lineWidth = .5; for (let i = 0; i < 32; i++) { x.beginPath(); for (let k = 0; k <= 32; k++) x.lineTo(k * 4, i * 4 + 1.2 * Math.sin(k * TAU / 16 + (i >> 2))); x.stroke(); }
    for (let i = 0; i < 2600; i++) { x.fillStyle = i % 3 ? 'rgba(120,88,56,.32)' : 'rgba(255,240,210,.5)'; x.fillRect(rnd(i + 1000) * 127.5, rnd(i + 5000) * 127.5, .45, .45); } };
  const side = u => u < .44 ? '#ffd2ac' : u > .56 ? '#b4e6ee' : '#f1e8f4'; // 왼쪽 건물은 따뜻하게, 오른쪽은 시원하게: 어느 쪽인지 바로 안다

  function ground(x, w, h) { // 바닥의 빛: 왼쪽은 주황 세계의 노을, 오른쪽은 청록 세계의 새벽
    const g = x.createLinearGradient(0, 0, w, 0); for (const [k, c] of [[0, '#ffc79a'], [.42, '#ffdcc0'], [.5, '#ffffff'], [.58, '#c8eef2'], [1, '#a2e2ec']]) g.addColorStop(k, c); x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = g; x.fillRect(0, 0, w, h); x.restore();
  }

  // ---- 두 세계 ----
  const pic = n => { const t = new THREE.TextureLoader().load(`art/yard-${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };
  const near = rd => Math.min(1, Math.max(0, rd || 0) / 10), wide = k => (48 + 19 * k) * Math.PI / 180; // 1라운드에는 멀리, 11라운드(5 대 5)에는 머리 위에서 맞닿기 직전. 값은 하늘에서 차지하는 반지름
  function worlds(M, H, add) {
    const skyM = map => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }), on = (m, o) => { m.frustumCulled = false; m.renderOrder = o; m.raycast = () => {}; return add(m); }, m = skyM(pic('worlds'));
    const two = [-1, 1].map(o => { const g = new THREE.PlaneGeometry(2, 2), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, (u.getX(i) + (o > 0 ? 1 : 0)) / 2); const q = on(new THREE.Mesh(g, m), 1000.5); q.matrixAutoUpdate = false; return q; });
    const rift = on(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 3600).translate(0, 1700, 0), skyM(pic('rift')), 2), 1000.6);
    // 담 밖에서 땅째 떠오른 운동장 조각: 양쪽에 같은 모양, 같은 수
    const p = pile(); for (const o of [-1, 1]) { const c = o < 0 ? OR : TL, soil = o < 0 ? '#8a5638' : '#3f6b70', top = o < 0 ? '#d99a55' : '#67b79a'; for (let i = 0; i < 9; i++) {
      const far = i % 3, s = 34 + rnd(i + 3) * 46 + far * 16, X = M.W / 2 + o * (i < 5 ? M.W / 2 + 190 + far * 170 + rnd(i) * 90 : 330 + (i - 5) * 330 + rnd(i) * 80), Z = i < 5 ? H * (.06 + .22 * i) : i % 2 ? -260 - far * 90 : H + 270 + far * 90, Y = 250 + rnd(i + 20) * 190 + far * 50, t = o * (.1 + rnd(i + 9) * .16);
      const rock = p.put(new THREE.IcosahedronGeometry(s, 1), soil, X, Y - s * .2, Z, [0, i, t]); { const a = rock.geometry.attributes.position; for (let k = 0; k < a.count; k++) { const y = a.getY(k), j = .82 + .3 * rnd(Math.round(a.getX(k) * 3 + a.getZ(k) * 7 + y)); a.setXYZ(k, a.getX(k) * j, y > 0 ? y * .12 : y * 1.35 * j, a.getZ(k) * j); } rock.geometry.computeVertexNormals(); } p.put(new THREE.CylinderGeometry(s * .84, s * .92, 5, 9), top, X, Y - s * .06, Z, [0, i, t]);
      if (i % 3 === 0) { p.cyl('#6d4a30', X, Y, Z, 4, 46, 3); for (const [a, b] of [[0, 62], [17, 48], [-16, 50]]) p.put(new THREE.IcosahedronGeometry(23, 1), o < 0 ? '#d9802f' : '#3f9f8f', X + a, Y + b, Z + a * .4); }
      else if (i % 3 === 1) { p.cyl('#d9dde0', X, Y, Z, 2.4, 70, 2.4); p.box('#f4f6f5', X, Y + 62, Z, 36, 25, 3); p.box(c, X, Y + 66, Z - 2, 14, 10, 3); }
      else for (const a of [-14, 14]) { p.box('#b98350', X + a, Y + 16, Z, 22, 3, 15); for (const b of [-9, 9]) p.box('#59656f', X + a + b, Y, Z, 1.6, 16, 13); p.box(c, X + a, Y + 19, Z, 9, 2, 7); } // 교실 책상
      for (let k = 0; k < 4; k++) p.put(new THREE.OctahedronGeometry(5 + rnd(i * 4 + k) * 8), soil, X + (rnd(i * 4 + k + 60) - .5) * s * 3, Y - s * (1.1 + rnd(i * 4 + k + 90)), Z + (rnd(i * 4 + k + 30) - .5) * s * 2);
    } } const bits = add(p.done()); bits.raycast = () => {}; bits.renderOrder = 16;
    return { two, rift, bits, k: null, X: new THREE.Vector3(), Y: new THREE.Vector3(), Z: new THREE.Vector3(), o: new THREE.Object3D() };
  }
  function drift(w, M, { now, cam, rd, hide, up = 0, wait = 0 }) { // up, wait = 중력 역전이 온 정도와 다가오는 정도: 두 세계가 서로에게 훅 다가왔다가 물러난다
   
    const to = near(rd), dt = Math.min(.1, (now - (w.at || now)) / 1000); w.at = now; w.k = w.k == null || to < w.k ? to : w.k + (to - w.k) * (1 - Math.exp(-dt * 1.1)); w.g = (w.g || 0) + (up + wait * .4 - (w.g || 0)) * (1 - Math.exp(-dt * 2.4)); const a = Math.min(1.24, wide(w.k) + w.g * .15) + Math.sin(now / 5200) * .004, el = .5 - .06 * w.k, D = 1300, R = D * Math.tan(a) / .9;
    w.two.forEach((q, i) => { const o = i ? 1 : -1; q.visible = !hide; w.Z.set(-o * Math.cos(el), -Math.sin(el), 0); w.X.set(-Math.sin(el), o * Math.cos(el), 0); w.Y.crossVectors(w.Z, w.X); q.matrix.makeBasis(w.X, w.Y, w.Z).scale(w.Y.set(R, R, 1)).setPosition(cam.position.x - w.Z.x * D, cam.position.y - w.Z.y * D, cam.position.z); q.matrixWorldNeedsUpdate = true; });
    w.rift.visible = !hide; const b = 900 + 1300 * w.k + 1500 * w.g + 26 * Math.sin(now / 700); [[-3200, 0], [M.H + 3200, Math.PI]].forEach(([z, r], i) => { w.o.position.set(M.W / 2, -80, z); w.o.rotation.y = r; w.o.scale.set(r ? -b : b, 1, 1); w.o.updateMatrix(); w.rift.setMatrixAt(i, w.o.matrix); }); w.rift.instanceMatrix.needsUpdate = true; w.rift.material.opacity = .82 + .1 * Math.sin(now / 460);
    w.bits.position.y = 70 * w.k + 60 * w.g + 7 * Math.sin(now / 1900);
  }

  // ---- 큰 공, 박 ----
  const R = 50;
  const gourd = open => { // 반은 주황, 반은 청록. 터지면 두 쪽으로 벌어지고 긴 띠가 늘어진다
    const p = pile(); for (const s of [-1, 1]) { const c = s < 0 ? OR : TL, h = new THREE.SphereGeometry(20, 12, 12, s < 0 ? -P2 : P2, Math.PI), m = p.put(h, c, open ? s * 7 : 0, open ? -4 : 0, 0, open ? [0, 0, s * 1.05] : null); m.scale.y = 1.06; if (open) { const q = p.put(new THREE.SphereGeometry(19, 12, 12, s < 0 ? -P2 : P2, Math.PI), CREAM, s * 7, -4, 0, [0, 0, s * 1.05]); q.scale.set(.97, 1, .97); q.geometry.index.array.reverse(); q.geometry.attributes.normal.array.forEach((v, i, a) => { a[i] = -v; }); }
      if (open) for (let k = 0; k < 3; k++) p.box([c, LIME, YEL][k], s * (4 + k * 6), -58 + k * 7, (k - 1) * 5, 3.4, 52 - k * 7, .7, [0, k, s * .05]); }
    if (!open) { p.put(new THREE.TorusGeometry(20.3, .9, 5, 28).rotateY(P2), LIME, 0, 0, 0); p.box(YEL, 0, -32, 0, 1.4, 12, 1.4); for (let i = 0; i < 5; i++) p.box(i % 2 ? OR : TL, (i - 2) * 1.5, -40, 0, 1.2, 9, 1, [0, 0, (i - 2) * .16]); }
    p.cyl(DARK, 0, 18, 0, .7, 26, .7, 6); return p.done(); };
  const vsTex = () => paint(1024, 256, 160, 40, x => { // 점수판: 두 반을 같은 넓이로
    x.fillStyle = '#17323a'; x.fillRect(0, 0, 160, 40); x.fillStyle = OR; x.fillRect(2, 2, 62, 36); x.fillStyle = TL; x.fillRect(96, 2, 62, 36); x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(2, 2, 62, 9); x.fillRect(96, 2, 62, 9); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = `900 27px ${FONT}`; x.fillText('6-2', 33, 30); x.fillText('5-2', 127, 30); x.font = `900 17px ${FONT}`; x.fillText('vs', 80, 26); x.textAlign = 'left'; });

  function build(M, H, group, GH) {
    const add = m => { group.add(m); return m; }, quiet = m => { m.raycast = () => {}; return m; }, st = { M, seen: M.gourd.map(() => 1), at: M.gourd.map(() => -1e9) }, s = pile(), mid = M.W / 2, u = v => v * 1.3;
    // 석회 선: 타원 트랙, 공이 구르는 길과 멈추는 자리. 바닥에 붙은 납작한 판이라 길을 막지 않는다
    const ring = (x, z, a, b, sx = 1, sz = 1) => { const m = s.put(new THREE.RingGeometry(a, b, 56).rotateX(-P2), LIME, x, .7, z); m.scale.set(sx, 1, sz); }, F = { x: u(840), z: u(540), w: u(960), d: u(660) }, cz = F.z + F.d / 2;
    ring(mid, cz, 392, 396, 1.48, 1); ring(mid, cz, 340, 343, 1.52, 1); for (const o of [-1, 1]) for (let k = 0; k < 5; k++) s.box(LIME, mid + o * (548 - k * 1), .4, cz - 40 + k * 20, 56, .5, 2.4);
    const L = M.ball, y0 = L[0][1]; for (const o of [-1, 1]) for (let x = L[0][0] - 60; x < L[2][0] + 60; x += 40) s.box(LIME, x + 12, .4, y0 + o * 62, 24, .5, 3.4); for (const [x, y] of L) ring(x, y, 54, 58);
    for (const [k, c] of [[0, OR], [1, TL]]) { const t = M.sites[k]; s.box(c, t.x + t.w / 2, .3, t.y - 5, t.w, .5, 5); s.box(c, t.x + t.w / 2, .3, t.y + t.h + 5, t.w, .5, 5); }
    // 조회대: 지붕과 점수판. 지붕은 담보다 높아 시야를 막지 않는다
    const st0 = [u(1220), u(1100), u(200), u(100)], [px, pz, pw, pd] = st0; for (const a of [4, pw - 4]) for (const b of [4, pd - 4]) s.cyl('#e8e4d8', px + a, 48, pz + b, 2.2, 88, 2.2, 8); s.box('#3f6f77', px + pw / 2, 136, pz + pd / 2, pw + 34, 7, pd + 30); s.box(CREAM, px + pw / 2, 132, pz + pd / 2, pw + 38, 4, pd + 34); s.box(BRICK, px + pw / 2, 0, pz - .6, pw, 44, 1.2); s.box(CREAM, px + pw / 2, 43, pz - 1, pw + 2, 5, 2.4); for (let i = 1; i < 6; i++) s.box('#9d5a40', px + pw * i / 6, 2, pz - 1.4, 2, 40, 1);
    const sign = new THREE.PlaneGeometry(184, 46), vs = new THREE.InstancedMesh(sign, new THREE.MeshBasicMaterial({ map: vsTex(), fog: true }), 2), at = new THREE.Object3D(); [[pz - 18, Math.PI], [pz + pd + 18, 0]].forEach(([z, r], i) => { at.position.set(px + pw / 2, 166, z); at.rotation.y = r; at.updateMatrix(); vs.setMatrixAt(i, at.matrix); }); quiet(add(vs)); s.box(DARK, px + pw / 2, 142, pz + pd / 2, 190, 50, pd + 34 - 1);
    // 뜀틀: 나무 단 다섯과 흰 가죽 윗면, 앞의 구름판
    const [vx, vz, vw, vd] = [u(1260), u(560), u(120), u(100)]; for (let i = 0; i < 4; i++) { const h = 9.6, g = 1 - i * .004; s.box(i % 2 ? '#c79257' : WOOD, vx + vw / 2, i * h, vz + vd / 2, (vw + 2.4) * g, h - .9, (vd + 2.4) * g); for (const o of [-1, 1]) { s.box('#3a2a1c', vx + vw / 2 + o * vw * .28, i * h + 3.4, vz + vd / 2, 17, 2.6, vd + 3.2); } } s.box('#f3efe4', vx + vw / 2, 38.4, vz + vd / 2, vw + 4, 9.8, vd + 4); for (const o of [-1, 1]) s.box(o < 0 ? OR : TL, vx + vw / 2 + o * (vw / 2 - 9), 38.6, vz + vd / 2, 5, 9.9, vd + 4.6);
    const [jx, jy] = M.jp[0]; s.box(WOOD, jx, 1.6, jy, 44, 2.4, 34, [-.09, 0, 0]); s.box(YEL, jx, 3.2, jy, 44.6, 1.2, 5, [-.09, 0, 0]);
    // 응원석의 천막과 창고: 왼쪽 주황, 오른쪽 청록, 같은 모양
    for (const o of [-1, 1]) { const c = o < 0 ? OR : TL, X = v => mid + o * (mid - u(v)), z0 = u(840), z1 = u(1060), n = 6, d = (z1 - z0 + 20) / n; for (const a of [126, 200]) for (const b of [848, 1052]) s.cyl('#e8e4d8', X(a), 48, u(b), 1.7, 82, 1.7, 7);
      for (let i = 0; i < n; i++) { const z = z0 - 10 + d * (i + .5), k = i % 2 ? LIME : c; for (const q of [-1, 1]) { s.box(k, X(163) + q * 31, 138, z, 68, 2.6, d, [0, 0, -q * .36]); } s.box(k, X(210), 120, z, 1.6, 10, d); } s.box(DARK, X(163), 151, (z0 + z1) / 2, 4, 3, z1 - z0 + 24);
      for (let i = 0; i < 4; i++) { s.box(c, X(150), 48, z0 + 40 + i * 66, 11, 10, 40); s.box(LIME, X(150), 58, z0 + 40 + i * 66, 13, 2, 42); } // 긴 의자. 난간 안쪽이라 총알 자리와 겹치지 않는다
      s.box(c, X(500), 84, u(1115) - 1, 120, 13, 2); s.box(LIME, X(500), 88, u(1115) - 1.8, 100, 5, 1.4); }
    // 만국기 줄: 건물 지붕에서 지붕으로. 실제 나라의 깃발이 아니라 색 천이다
    const string = (x0, z0, x1, z1, y, sag, n) => { const l = Math.hypot(x1 - x0, z1 - z0) / n, r = -Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i < n; i++) { const t = (i + .5) / n, h = y - sag * 4 * t * (1 - t), slope = -sag * 4 * (1 - 2 * t) / Math.hypot(x1 - x0, z1 - z0); s.box('#e9e4d6', x0 + (x1 - x0) * t, h, z0 + (z1 - z0) * t, l + 1, .8, .8, [0, r, slope, 'YXZ']); s.box([OR, LIME, TL, YEL, '#ef8fa0', '#7cb86f'][i % 6], x0 + (x1 - x0) * t, h - 15, z0 + (z1 - z0) * t, 17, 14, .6, [.12 * Math.sin(i * 2.1), r, .08 * Math.sin(i * 1.7)]); } };
    for (const o of [-1, 1]) { string(mid + o * u(480), u(545), mid + o * 40, u(1100), 176, 34, 17); string(mid + o * u(480), u(1195), mid + o * 60, u(545), 170, 30, 17); string(mid + o * u(300), u(80), mid + o * u(300), u(355), 146, 14, 9); string(mid + o * u(1200), u(725), mid + o * u(680), u(1250), 150, 22, 19); }
    string(u(965), u(1445), u(1675), u(1445), 150, 20, 21);
    for (const [x, z] of M.gourd) { const wide = Math.abs(x - mid) < 9 ? u(480) : 0, d = wide ? 0 : u(64); if (wide) for (const o of [-1, 1]) s.box('#5b4a38', x + o * wide / 2, GH + 25 + 9, z, wide, 1.1, 1.1, [0, 0, o * .03]); else s.box('#5b4a38', x, GH + 25, z, 1.2, 1.2, d * 2); }
    add(s.done()).renderOrder = 15;
    const b = pile(); for (let i = 0; i < 12; i++) b.put(new THREE.SphereGeometry(R, 4, 18, i * TAU / 12, TAU / 12), [OR, LIME, TL, LIME][i % 4], 0, 0, 0); for (const o of [-1, 1]) { b.cyl(YEL, 0, o * (R - 1.6) - 1.3, 0, 12, 2.6, 12, 18); } st.ball = add(b.done()); st.ball.geometry.rotateX(P2); // 심이 옆(z)을 보아 구르면 줄무늬가 돈다
    st.dark = quiet(add(new THREE.Mesh(new THREE.CircleGeometry(46, 28).rotateX(-P2), new THREE.MeshBasicMaterial({ color: '#4a3320', transparent: true, opacity: .42, depthWrite: false })))); st.dark.renderOrder = 21;
    st.shut = M.gourd.map(() => add(gourd(0))); st.open = M.gourd.map(() => add(gourd(1))); M.gourd.forEach(([x, z], i) => { for (const m of [st.shut[i], st.open[i]]) { m.position.set(x, GH, z); m.userData.turn = Math.abs(x - mid) < 9 ? 0 : P2; quiet(m); } st.open[i].visible = false; }); // 통로에서는 두 색이 함께 보이게 돌려 단다
    st.worlds = worlds(M, M.H, add); return st;
  }
  function frame(st, { now, ball, gd, lean, cam, rd, hide, up, wait }) { // ball = { x, y }, gd = 박마다 남은 발
    const { M } = st; drift(st.worlds, M, { now, cam, rd, hide, up, wait });
    if (up + wait && now - (st.rise || 0) > (lean ? 90 : 45)) { st.rise = now; const a = Math.random() * TAU, r = 60 + 420 * Math.random(), x = cam.position.x + Math.cos(a) * r, y = cam.position.z + Math.sin(a) * r; emit('rock', up ? 2 : 1, { x, y, h: 3, r: 30, up: [26, 80], v: 8, life: [1.3, 2.2], s: [2.6, 2], c: [x < M.W / 2 ? '#e8a05c' : '#5fc3c9', '#cbb08a'], spin: 4, w: 1 }); } // 모래알이 하늘로 끌려 올라간다
    st.ball.position.set(ball.x, R + (ball.u ? Math.abs(Math.sin(ball.u * Math.PI * 2)) * 3 : 0) + up * (128 + 5 * Math.sin(now / 610)), ball.y); st.dark.position.set(ball.x, .9, ball.y); st.ball.rotation.z = -(ball.x - M.ball[1][0]) / R;
    if (ball.u && now - (st.dust || 0) > (lean ? 120 : 60)) { st.dust = now; emit('puff', lean ? 1 : 2, { x: ball.x, y: ball.y, h: 5, r: 26, up: [8, 26], v: 30, life: [.5, .9], s: [9, 24], c: ['#d9bd92', '#c7a678'], a: .4, dr: 2 }); }
    if (now - (st.fly || 0) > (lean ? 110 : 55)) { st.fly = now; M.gourd.forEach(([x, y], i) => { if (st.seen[i] || now - st.at[i] > 6800) return; for (const c of [OR, TL]) { const a = Math.random() * TAU, r = 100 * Math.sqrt(Math.random()); emit('shard', lean ? 1 : 2, { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, h: 40 + Math.sqrt(Math.max(0, 108 * 108 - r * r)) * .75, r: 14, up: [-26, 6], v: 26, life: [1, 1.7], s: [4.4, 3.8], c: [c, c, LIME], g: 14, spin: 7, w: 1 }); } }); } // 색종이 연막 위로 두 반의 색을 똑같이 날린다
    M.gourd.forEach((g, i) => { const n = gd[i] ?? 3; if (n !== st.seen[i]) { if (n < st.seen[i]) st.at[i] = now; st.seen[i] = n; } const t = (now - st.at[i]) / 1000, w = .05 * Math.sin(now / 900 + i * 2) + (t < 1.6 ? .5 * Math.exp(-t * 2.6) * Math.sin(t * 14) : 0); st.shut[i].visible = n > 0; st.open[i].visible = !n; for (const m of [st.shut[i], st.open[i]]) m.rotation.set(w, m.userData.turn, w * .4); });
  }
  // 담 밖: 남쪽에 시계가 달린 본관, 북쪽에 교문과 강당, 둘레에 느티나무와 농구대와 아파트
  function skyline({ i, side, x, z, s, bx, cyl, add }) {
    const south = side === 1, north = side === 0, S = south ? 1 : -1;
    if (i === 1) { const cx = 1716, cz = z > 0 ? 2340 + 420 : 2760; bx('#eadcc2', cx, cz, 1700, 300, 180); bx(BRICK, cx, cz, 1710, 46, 188); bx('#5a7f86', cx, cz, 1730, 14, 206, 300); for (let r = 0; r < 3; r++) { bx('#cfe0e4', cx, cz - 91, 1620, 44, 4, 66 + r * 78); for (let k = 0; k < 28; k++) bx(k % 4 ? SEA : '#eadcc2', cx - 798 + k * 59, cz - 93, k % 4 ? 5 : 22, 48, 5, 64 + r * 78); }
      bx('#f2e7d0', cx, cz - 20, 250, 420, 200); bx('#5a7f86', cx, cz - 20, 270, 14, 220, 420); add(new THREE.CylinderGeometry(52, 52, 8, 28).rotateX(P2), '#ffffff', cx, 350, cz - 124); add(new THREE.CylinderGeometry(58, 58, 6, 28).rotateX(P2), DARK, cx, 350, cz - 122); bx(DARK, cx, cz - 130, 6, 36, 3, 350); const m = add(new THREE.BoxGeometry(6, 28, 3), OR, cx + 11, 343, cz - 130); m.rotation.z = -2.1; return; } // 본관
    if (i === 0) { const cx = 1716, cz = -330; bx('#e6d8bd', cx - 520, cz, 520, 210, 240); add(new THREE.CylinderGeometry(150, 150, 522, 16, 1, false, 0, Math.PI).rotateZ(P2), '#6f9aa0', cx - 520, 205, cz).scale.y = .5; for (const o of [-1, 1]) { bx(BRICK, cx + o * 130, cz + 120, 46, 170, 46); bx(CREAM, cx + o * 130, cz + 120, 54, 12, 54, 170); } bx('#3f6f77', cx, cz + 120, 300, 26, 16, 190); return; }
    if ((south || north) && Math.abs(x - 1716) < (south ? 960 : 330)) return; // 본관과 교문 앞은 비운다
    if (i % 5 === 0) { bx(['#d9dcd8', '#e6dfd0', '#cfd8dc'][i % 3], x, z + S * (south || north ? 260 : 0), 150 * s, 430 * s, 90 * s); for (let k = 0; k < 7; k++) bx('#8aa3ad', x, z + S * (south || north ? 260 : 0), 152 * s, 14 * s, 92 * s, (40 + k * 54) * s); return; } // 아파트
    if (i % 5 === 1) { cyl('#7b8790', x, z, 6, 150); bx('#f4f6f5', x, z, 74, 48, 5, 130); bx(OR, x, z - 4, 26, 18, 3, 136); return; } // 농구대
    cyl('#6d4a30', x, z, 9, 96); for (const [a, b, c] of [[0, 138, 0], [36, 112, 18], [-32, 116, -20], [6, 108, -34]]) add(new THREE.IcosahedronGeometry(54 * s, 1), ['#6f9a48', '#c99a3c', '#8aa84a'][(i + Math.abs(a)) % 3], x + a, b * s + 22, z + c); // 느티나무
  }
  return { facade, wall, crate, floor, side, ground, build, frame, skyline, tint: [.56, .47, .7] };
};
