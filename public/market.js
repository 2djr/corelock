// 저녁 시장 맵(시즌 3)의 모습: 벽과 바닥 무늬, 시계방 탑, 큰 바늘, 태엽 열쇠, 차양과 등불, 멈춰 있는 새와 나뭇잎, 담 밖의 지붕과 하늘로 가는 줄.
// 자리는 index.html의 MAPS.market, 규칙은 rules.js의 "저녁 시장의 시계"에 있다. 모양은 park.js와 같은 틀이다
window.market = (THREE, { pm, bake, sky, paint, grad, stamp, win, emit, sound }) => {
  const TAU = Math.PI * 2, P2 = Math.PI / 2, FONT = '"Pretendard Variable", "Noto Sans KR", sans-serif', INK = '#3a2f55', PLUM = '#6d4f78', CREAM = '#efdcc0', GOLD = '#e6b04a', RUST = '#b9583f', TEAL = '#3c7f8c', WOOD = '#6a4634', DARK = '#33263a';
  const rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); }, ease = u => u * u * (3 - 2 * u);
  const pile = () => { const g = new THREE.Group(), put = (geo, c, x, y, z, o) => { const m = new THREE.Mesh(geo, pm(c, .8, 0)); m.position.set(x, y, z); if (o) m.rotation.set(...o); g.add(m); return m; };
    return { g, put, box: (c, x, y, z, w, h, d, o) => put(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, o), cyl: (c, x, y, z, r, h, r2 = r, n = 10, o) => put(new THREE.CylinderGeometry(r2, r, h, n), c, x, y + h / 2, z, o),
      done: (mat = sky()) => { const m = new THREE.Mesh(bake(g), mat); g.traverse(o => o.geometry && o.geometry.dispose()); return m; } }; };

  // ---- 무늬 ----
  const dial = (x, cx, cy, r, face = '#fff0cf') => { x.fillStyle = GOLD; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.fillStyle = face; x.beginPath(); x.arc(cx, cy, r * .88, 0, 7); x.fill(); x.strokeStyle = INK; for (let i = 0; i < 12; i++) { const a = i * TAU / 12, k = i % 3 ? .74 : .64; x.lineWidth = r * (i % 3 ? .035 : .07); x.beginPath(); x.moveTo(cx + Math.sin(a) * r * .82, cy - Math.cos(a) * r * .82); x.lineTo(cx + Math.sin(a) * r * k, cy - Math.cos(a) * r * k); x.stroke(); } // 열두 시 3초 전에 멈춘 시계
    x.lineCap = 'round'; for (const [a, l, w, c] of [[-.03, .5, .085, INK], [-.09, .72, .055, INK], [-.31, .76, .028, '#c8443a']]) { x.strokeStyle = c; x.lineWidth = r * w; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.sin(a) * r * l, cy - Math.cos(a) * r * l); x.stroke(); } x.fillStyle = GOLD; x.beginPath(); x.arc(cx, cy, r * .08, 0, 7); x.fill(); x.lineCap = 'butt'; };
  const seam = (x, pts, w = .9) => { for (const [c, k] of [['rgba(255,190,80,.35)', 3.2], ['#f4c65c', 1], ['#fff0b8', .35]]) { x.strokeStyle = c; x.lineWidth = w * k; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); } }; // 깨진 곳을 금으로 이은 자국
  const stripes = (x, a, b, w, h, c) => { const n = Math.round(w / 6.5), s = w / n; for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? CREAM : c; x.fillRect(a + i * s, b, s, h); x.beginPath(); x.arc(a + (i + .5) * s, b + h, s / 2, 0, Math.PI); x.fill(); } x.fillStyle = 'rgba(20,10,30,.3)'; x.fillRect(a, b + h + s / 2, w, 2.4); };
  function facade(x) { // 시장 거리의 집(164×150): 아래는 불 켜진 가게, 위는 살림집
    for (let i = 0; i < 3; i++) stamp(x, 0, i * 54.7, 0, 54.7, 76, '#dcc0c0', .7); x.fillStyle = 'rgba(206,176,190,.35)'; x.fillRect(0, 0, 164, 76);
    x.fillStyle = WOOD; for (const a of [0, 40, 82, 122]) x.fillRect(a, 6, 3.6, 68); x.fillRect(0, 38, 164, 2.6); x.strokeStyle = WOOD; x.lineWidth = 2.6; for (const [a, b] of [[4, 40], [160, 126]]) { x.beginPath(); x.moveTo(a, 72); x.lineTo(b, 42); x.stroke(); } // 나무 뼈대
    x.fillStyle = CREAM; x.fillRect(0, 0, 164, 5); x.fillStyle = 'rgba(20,10,30,.35)'; x.fillRect(0, 5, 164, 1.6);
    win(x, 13, 13, 19, 21, { frame: CREAM, bars: 2, shut: PLUM, glow: 1 }); win(x, 54, 13, 19, 21, { frame: CREAM, bars: 2, shut: PLUM }); win(x, 95, 13, 19, 21, { frame: CREAM, bars: 2, shut: '#4f6a80', glow: 1 }); win(x, 136, 13, 17, 21, { frame: CREAM, bars: 2, shut: '#4f6a80' });
    win(x, 50, 47, 26, 20, { frame: WOOD, bars: 3 }); dial(x, 104, 56, 10.5);
    x.fillStyle = INK; x.fillRect(0, 74, 164, 7); x.fillStyle = GOLD; x.fillRect(0, 74, 164, .9); x.fillRect(0, 80.2, 164, .9);
    stamp(x, 0, 0, 81, 82, 69, '#a98a94', .8); stamp(x, 0, 82, 81, 82, 69, '#8f93a6', .8);
    const shop = (a, w, c, things) => { x.fillStyle = WOOD; x.fillRect(a - 3, 92, w + 6, 48); x.fillStyle = grad(x, 0, 94, 0, 138, '#ffd98c', '#e09a4e', '#8a4f38'); x.fillRect(a, 94, w, 43); x.fillStyle = 'rgba(62,34,40,.75)'; x.fillRect(a, 113, w, 1.8); things(a, w); x.fillStyle = WOOD; x.fillRect(a + w / 2 - .8, 94, 1.6, 43); x.fillStyle = '#8a5f44'; x.fillRect(a - 4, 137, w + 8, 5); x.fillStyle = 'rgba(255,230,180,.35)'; x.fillRect(a - 4, 137, w + 8, 1); stripes(x, a - 5, 85, w + 10, 9, c); };
    shop(12, 56, RUST, (a, w) => { for (let i = 0; i < 6; i++) dial(x, a + 5.5 + i * 9.1, 107, 3.6 + i % 2, '#f7e6c4'); for (let i = 0; i < 7; i++) { x.fillStyle = [INK, PLUM, '#7a3f34'][i % 3]; x.fillRect(a + 3 + i * 7.4, 137 - 7 - i * 5 % 9, 5, 7 + i * 5 % 9); } }); // 시계 가게
    shop(110, 40, TEAL, (a, w) => { for (let i = 0; i < 12; i++) { x.fillStyle = ['#d8552f', '#e6a13a', '#8fae4e', '#c23f52'][i % 4]; x.beginPath(); x.arc(a + 4 + i % 6 * 6.4, 133 - (i > 5 ? 5 : 0), 3.1, 0, 7); x.fill(); } for (let i = 0; i < 5; i++) { x.fillStyle = ['#7f5a86', '#b98b4a'][i % 2]; x.fillRect(a + 3 + i * 7.4, 103, 4.6, 10); } }); // 과일 가게
    x.fillStyle = '#54344a'; x.fillRect(82, 96, 20, 46); x.fillStyle = '#6f4a60'; x.fillRect(84, 98, 16, 18); x.fillRect(84, 119, 16, 21); x.fillStyle = '#ffd98c'; x.fillRect(86.5, 100.5, 11, 11); x.fillStyle = '#54344a'; x.fillRect(91.4, 100.5, 1.2, 11); x.fillStyle = GOLD; x.beginPath(); x.arc(97.5, 121, 1.2, 0, 7); x.fill();
    x.fillStyle = '#54495f'; x.fillRect(0, 142, 164, 8); for (let i = 0; i < 164; i += 11.7) { x.fillStyle = 'rgba(255,240,230,.13)'; x.fillRect(i, 142.6, 10.6, 1); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(i + 10.6, 142, 1.1, 8); }
    seam(x, [[78, 74], [80, 60], [77, 52], [80.5, 41]], .7); seam(x, [[162, 142], [158, 126], [161, 112], [157, 98]], .7);
  }
  function wall(x) { // 담과 방 벽(80×150): 위는 회벽, 아래는 짙은 판벽, 사이에 금색 띠
    stamp(x, 0, 0, 0, 80, 74, '#dcc6c6', .7); x.fillStyle = 'rgba(222,196,204,.3)'; x.fillRect(0, 0, 80, 74); stamp(x, 0, 0, 80, 80, 26, '#d8bcae', .7); x.fillStyle = CREAM; x.fillRect(0, 0, 80, 3);
    x.fillStyle = INK; x.fillRect(0, 73, 80, 7); x.fillStyle = GOLD; x.fillRect(0, 73, 80, .9); x.fillRect(0, 79.2, 80, .9);
    x.fillStyle = PLUM; x.fillRect(0, 106, 80, 44); for (let i = 0; i < 80; i += 20) { x.fillStyle = 'rgba(20,10,30,.26)'; x.fillRect(i + 2.5, 111, 15, 32); x.fillStyle = 'rgba(255,225,220,.16)'; x.fillRect(i + 2.5, 111, 15, .9); } x.fillStyle = GOLD; x.fillRect(0, 105, 80, 1.2);
    seam(x, [[52, 3], [55, 22], [50, 36], [54, 50], [51, 73]], .6);
  }
  function crate(x) { // 시장 상자(50×50): 나무 궤짝에 멈춘 시계
    for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#8f6550' : '#9d7058'; x.fillRect(0, i * 10, 50, 10); x.fillStyle = 'rgba(30,14,20,.45)'; x.fillRect(0, i * 10, 50, .8); x.fillStyle = 'rgba(255,220,180,.2)'; x.fillRect(0, i * 10 + .8, 50, .6); }
    for (const [a, b, c, d] of [[0, 0, 50, 5], [0, 45, 50, 5], [0, 0, 5, 50], [45, 0, 5, 50]]) { x.fillStyle = INK; x.fillRect(a, b, c, d); x.fillStyle = 'rgba(230,176,74,.7)'; x.fillRect(a, b, c > d ? 50 : .7, c > d ? .7 : 50); }
    dial(x, 25, 25, 12.5, '#e9d3ac'); seam(x, [[5, 38], [14, 34], [18, 41], [29, 38.5], [34, 45]], .7); x.fillStyle = grad(x, 0, 50, 0, 34, 'rgba(16,10,24,.4)', 'rgba(16,10,24,0)'); x.fillRect(0, 34, 50, 16);
  }
  const tint = u => u < .36 ? '#ffe3cf' : u > .62 ? '#cfe2f2' : '#ffffff'; // 거점 A 쪽은 따뜻하게, 거점 B 쪽은 차갑게

  const plaza = () => paint(1024, 1024, 400, 400, x => { // 광장 바닥에 새긴 커다란 시계판. 네 자리의 홈에 바늘이 선다
    x.translate(200, 200); for (const [r, w, c] of [[196, 5, 'rgba(230,176,74,.85)'], [186, 1.6, 'rgba(255,226,160,.7)'], [150, 1.4, 'rgba(230,176,74,.6)']]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }
    x.fillStyle = 'rgba(58,40,88,.3)'; x.beginPath(); x.arc(0, 0, 186, 0, 7); x.arc(0, 0, 150, 0, 7, true); x.fill();
    for (let i = 0; i < 60; i++) { x.save(); x.rotate(i * TAU / 60); x.fillStyle = i % 5 ? 'rgba(255,226,160,.6)' : 'rgba(255,220,140,.95)'; x.fillRect(i % 5 ? -.6 : -1.7, -184, i % 5 ? 1.2 : 3.4, i % 5 ? 6 : 12); x.restore(); }
    x.fillStyle = 'rgba(255,220,140,.95)'; x.font = `900 20px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) if (i % 3) { const a = i * TAU / 12; x.fillText(i, Math.sin(a) * 163, -Math.cos(a) * 163); }
    for (let i = 0; i < 4; i++) { x.save(); x.rotate(i * P2); x.fillStyle = 'rgba(24,14,38,.7)'; x.fillRect(-6.7, -200, 13.4, 108); x.strokeStyle = 'rgba(244,198,92,.95)'; x.lineWidth = 1.6; x.strokeRect(-6.7, -199, 13.4, 107); x.restore(); }
    for (const p of [[[-60, -186], [-78, -160], [-70, -140], [-92, -118]], [[120, 60], [138, 78], [130, 96], [150, 116]], [[-150, 70], [-128, 84], [-134, 104]]]) seam(x, p, 1.6); });
  const bed = () => paint(512, 512, 128, 128, x => { // 물이 마른 바닥: 갈라진 진흙과 물이 있던 자국
    x.fillStyle = 'rgba(74,104,132,.62)'; x.fillRect(0, 0, 128, 128); x.strokeStyle = 'rgba(30,42,66,.62)'; const p = (i, j) => { i = (i + 6) % 6; j = (j + 6) % 6; return [rnd(i * 7 + j * 31) * 14 - 7, rnd(i * 13 + j * 17 + 5) * 14 - 7]; };
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) for (const [a, b] of [[1, 0], [0, 1]]) { const [u, v] = p(i, j), [s, t] = p(i + a, j + b); x.lineWidth = .7 + rnd(i * 5 + j) * 1.1; x.beginPath(); x.moveTo(i * 21.33 + u, j * 21.33 + v); x.lineTo((i + a) * 21.33 + s, (j + b) * 21.33 + t); x.stroke(); }
    x.strokeStyle = 'rgba(190,222,236,.22)'; x.lineWidth = 1; for (let k = 0; k < 4; k++) { x.beginPath(); for (let i = 0; i <= 128; i += 4) x.lineTo(i, 16 + k * 32 + Math.sin(i / 128 * TAU) * 4); x.stroke(); } });
  const lane = () => paint(256, 256, 64, 64, x => { x.clearRect(0, 0, 64, 64); for (let r = 0; r < 8; r++) for (let i = -1; i < 5; i++) { const v = rnd(r * 9 + (i + 4) % 4); x.fillStyle = `rgba(${176 + v * 30 | 0},${98 + v * 26 | 0},${76 + v * 20 | 0},.5)`; x.fillRect(i * 16 + r % 2 * 8 + .5, r * 8 + .5, 15, 7); } }); // 거점 A 쪽 골목의 붉은 벽돌 길
  const needle = () => paint(1024, 576, 273, 150, x => { // 큰 바늘의 옆면
    x.fillStyle = grad(x, 0, 0, 0, 150, '#6d5a92', '#54457a', '#3a2f55'); x.fillRect(0, 0, 273, 150); x.strokeStyle = 'rgba(255,226,170,.16)'; x.lineWidth = .8; for (let i = -150; i < 273; i += 11) { x.beginPath(); x.moveTo(i, 150); x.lineTo(i + 150, 0); x.stroke(); }
    x.fillStyle = grad(x, 0, 40, 0, 110, '#ffe6a6', '#e6b04a', '#a8752c'); x.beginPath(); x.moveTo(0, 66); x.lineTo(88, 62); x.quadraticCurveTo(110, 26, 146, 62); x.lineTo(196, 58); x.quadraticCurveTo(220, 34, 270, 75); x.quadraticCurveTo(220, 116, 196, 92); x.lineTo(146, 88); x.quadraticCurveTo(110, 124, 88, 88); x.lineTo(0, 84); x.fill(); // 창끝 모양의 시곗바늘
    x.fillStyle = '#4a3c6c'; x.beginPath(); x.arc(115, 75, 15, 0, 7); x.fill(); x.fillStyle = GOLD; x.beginPath(); x.arc(115, 75, 6, 0, 7); x.fill(); x.strokeStyle = GOLD; x.lineWidth = 5; x.strokeRect(2.5, 2.5, 268, 145); x.strokeStyle = '#fff0b8'; x.lineWidth = .8; x.strokeRect(5.6, 5.6, 261.8, 138.8);
    seam(x, [[164, 4], [158, 34], [172, 52], [162, 74], [176, 98], [166, 122], [172, 146]], 2.4); seam(x, [[172, 52], [196, 42], [212, 14]], 1.6); seam(x, [[162, 74], [140, 104], [146, 130]], 1.6); });
  let snapM; const door = () => snapM ??= new THREE.MeshBasicMaterial({ map: paint(512, 512, 156, 150, x => { // 3초 문: 나무 문짝에 커다란 3
    for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? '#7a5142' : '#86604c'; x.fillRect(i * 13, 0, 13, 150); x.fillStyle = 'rgba(30,14,20,.4)'; x.fillRect(i * 13, 0, .9, 150); } for (const y of [0, 141]) { x.fillStyle = INK; x.fillRect(0, y, 156, 9); x.fillStyle = GOLD; x.fillRect(0, y ? y : 8, 156, 1.2); }
    x.fillStyle = GOLD; x.beginPath(); x.arc(78, 72, 45, 0, 7); x.fill(); x.fillStyle = '#fff0cf'; x.beginPath(); x.arc(78, 72, 40, 0, 7); x.fill(); x.strokeStyle = RUST; x.lineWidth = 5; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(78, 72, 34, -P2 + i * TAU / 3 + .12, -P2 + (i + 1) * TAU / 3 - .12); x.stroke(); }
    x.fillStyle = INK; x.font = `900 42px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('3', 78, 74); }) });
  const board = (t, bg) => paint(256, 64, 128, 32, x => { x.fillStyle = GOLD; x.fillRect(0, 0, 128, 32); x.fillStyle = bg; x.fillRect(1.6, 1.6, 124.8, 28.8); x.fillStyle = '#ffe9b8'; x.font = `900 20px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 64, 17, 116); });

  // ---- 세우기 ----
  function build(M, H, group) {
    const st = { M, prev: null, cur: null, t0: -1e9, flow: 0, fly: 0, beat: 9 }, add = m => { group.add(m); return m; }, quiet = m => { m.raycast = () => {}; return m; }, s = pile(), lit = pile();
    const [hx, hz, hw, hd] = M.rooms[0], cx = st.cx = hx + hw / 2, cz = st.cz = hz + hd / 2, flat = (list, map, y, uv) => { const g = pile(); for (const [x, z, w, d, ...ring] of list) g.put(ring[0] || new THREE.PlaneGeometry(w, d).rotateX(-P2), '#ffffff', x + w / 2, 0, z + d / 2); // 바닥에 얹는 그림 한 겹. 자리가 여럿이어도 한 번에 그린다
      const geo = bake(g.g), P = geo.attributes.position, U = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) U.set(uv(P.getX(i), P.getZ(i)), i * 2); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); quiet(add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })))).position.y = y; };
    const lamp = (x, y, z, k = 1) => { s.box(DARK, x, y + 13 * k, z, 9 * k, 3 * k, 9 * k); s.box(DARK, x, y - 2 * k, z, 8 * k, 2 * k, 8 * k); lit.box('#ffd48a', x, y, z, 6.4 * k, 13 * k, 6.4 * k); }; // 유리 등
    // 바닥: 시계판, 마른 물길, 벽돌 골목
    const zone = (list, map) => { map.wrapS = map.wrapT = THREE.RepeatWrapping; flat(list, map, .35, (x, z) => [x / 190, -z / 190]); }; zone(M.dry, bed()); zone(M.lane, lane()); const R = hw / 2 + M.hand[1][2]; const slot = R * 14 / 200, far = R * .73, near = R * .46;
    flat([[cx, cz, 0, 0, new THREE.RingGeometry(far, R, 48).rotateX(-P2)], ...[[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b]) => [cx + (a ? a < 0 ? -far : near : -slot / 2), cz + (b ? b < 0 ? -far : near : -slot / 2), a ? far - near : slot, b ? far - near : slot])], plaza(), .55, (x, z) => [(x - cx) / R / 2 + .5, .5 - (z - cz) / R / 2]); // 가운데는 빈 그림이라 고리와 홈 넷만 그린다
    // 시계방 탑: 어디서나 보이는 멈춘 시계. 열두 시 3초 전
    const face = paint(512, 512, 100, 100, x => dial(x, 50, 50, 49)), T = 236; s.box('#cdb0b4', cx, H + 8, cz, T, 196, T); s.box(INK, cx, H + 6, cz, T + 22, 16, T + 22); s.box(GOLD, cx, H + 20, cz, T + 26, 4, T + 26); s.box(INK, cx, H + 196, cz, T + 26, 14, T + 26); s.box(GOLD, cx, H + 208, cz, T + 32, 5, T + 32);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { s.box(WOOD, cx + a * T / 2, H + 22, cz + b * T / 2, 16, 176, 16); s.cyl(INK, cx + a * (T / 2 + 2), H + 212, cz + b * (T / 2 + 2), 11, 56, 1, 6); }
    s.put(new THREE.ConeGeometry(T * .78, 190, 4).rotateY(Math.PI / 4), '#574377', cx, H + 306, cz); s.put(new THREE.ConeGeometry(T * .3, 74, 4).rotateY(Math.PI / 4), '#6d5a92', cx, H + 372, cz); s.cyl(GOLD, cx, H + 396, cz, 5, 96, 1, 6); s.put(new THREE.OctahedronGeometry(15), GOLD, cx, H + 440, cz);
    const faceM = new THREE.MeshBasicMaterial({ map: face, transparent: true }); for (let i = 0; i < 4; i++) { const m = quiet(add(new THREE.Mesh(new THREE.CircleGeometry(82, 36), faceM))); m.position.set(cx + Math.sin(i * P2) * (T / 2 + 2), H + 110, cz + Math.cos(i * P2) * (T / 2 + 2)); m.rotation.y = i * P2; }
    // 간판
    const sign = (t, bg, list, w = 104) => { const mat = new THREE.MeshBasicMaterial({ map: board(t, bg) }); for (const [x, y, z, ry] of list) { const m = quiet(add(new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), mat))); m.position.set(x, y, z); m.rotation.y = ry; s.box(DARK, x - Math.sin(ry) * 2.2, y - w / 8 - 2, z - Math.cos(ry) * 2.2, w + 5, w / 4 + 4, 3, [0, ry, 0]); } };
    sign('시계방', INK, [[cx + 85, 80, hz - 4.5, Math.PI], [cx + 85, 80, hz + hd + 4.5, 0]]); { const [x, , w] = M.gate[0], z = M.gate[0][1]; sign('저녁 시장', RUST, [[x + w / 2, 122, z + 5, 0], [x + w / 2, 122, z - 5, Math.PI]], 124); s.box(WOOD, x + w / 2, 134, z, w, 8, 8); }
    { const [x, z, w, d] = M.gate[1]; sign('찻집', RUST, [[x + w + 5, 112, z + d / 2, P2], [x - 5, 112, z + d / 2, -P2]], 84); s.box(WOOD, x, 122, z + d / 2, 8, 7, d); } { const [x, z, w, d] = M.gate[2]; sign('나루', TEAL, [[x + 5, 112, z + d / 2, P2], [x - 5, 112, z + d / 2, -P2]], 84); s.box(WOOD, x, 122, z + d / 2, 8, 7, d); }
    // 거리: 건물마다 차양, 유리 등, 시계 간판을 머리 위 높이에 단다. 문, 다리, 줄, 계단 가까이는 비운다
    const solid = (x, z) => M.walls.some(r => x > r[0] - 1 && x < r[0] + r[2] + 1 && z > r[1] - 1 && z < r[1] + r[3] + 1), keep = [...M.doors, ...M.fall, ...M.plats.filter(p => p[5]), ...M.boxes.filter(b => b[6] === 'deck').map(b => b.slice(0, 4))]; let n = 0;
    M.walls.forEach(([x, z, w, d], i) => { if (i < 4 || Math.min(w, d) < 100 || M.brk.includes(M.walls[i])) return;
      for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const len = nx ? d : w, k = Math.max(1, Math.floor(len / 150)); for (let j = 0; j < k; j++) { const u = (j + .5) / k, px = nx ? (nx > 0 ? x + w : x) : x + w * u, pz = nx ? z + d * u : (nz > 0 ? z + d : z), side = o => [px + nx * 14 + (nx ? 0 : o), pz + nz * 14 + (nx ? o : 0)];
        if ([-52, 0, 52].some(o => solid(...side(o))) || px + nx * 14 < 80 || pz + nz * 14 < 80 || px + nx * 14 > M.W - 80 || pz + nz * 14 > M.H - 80 || keep.some(r => px > r[0] - 60 && px < r[0] + r[2] + 60 && pz > r[1] - 60 && pz < r[1] + r[3] + 60)) continue; n++;
        const c = px < M.W * .36 ? [RUST, '#c98a3a'] : px > M.W * .62 ? [TEAL, '#5a7fae'] : [PLUM, GOLD], out = (o, y) => [px + nx * o, y, pz + nz * o];
        if (n % 3) { const q = 7, L = 98, a = nx ? [0, 0, -nx * .42] : [nz * .42, 0, 0]; for (let e = 0; e < q; e++) { const o = (e - (q - 1) / 2) * L / q; s.box(e % 2 ? CREAM : c[n % 2], px + nx * 15 + (nx ? 0 : o), 71, pz + nz * 15 + (nx ? o : 0), nx ? 32 : L / q, 2.6, nx ? L / q : 32, a); } } // 차양
        else { s.box(DARK, ...out(9, 112), nx ? 18 : 3, 3, nx ? 3 : 18); lamp(...out(17, 95)); }
        if (n % 5 === 2) { s.cyl(GOLD, ...out(4, 118), 15, 4, 15, 18, nx ? [0, 0, P2] : [P2, 0, 0]).position.y = 122; s.cyl(CREAM, ...out(6, 118), 12, 3, 12, 18, nx ? [0, 0, P2] : [P2, 0, 0]).position.y = 122; s.box(INK, ...out(8, 121), nx ? 1 : 1.6, 9, nx ? 1.6 : 1); } } } });
    // 광장 위로 늘어뜨린 전구 줄: 탑에서 여덟 방향으로
    for (let i = 0; i < 8; i++) { const a = (i + .5) * TAU / 8, at = k => { const u = k / 14, r = 170 + 390 * u; return [cx + Math.cos(a) * r, H + 204 - 192 * u - Math.sin(u * Math.PI) * 26, cz + Math.sin(a) * r]; };
      for (let k = 0; k < 14; k++) { const [x, y, z] = at(k), [x2, y2, z2] = at(k + 1), m = [(x + x2) / 2, (y + y2) / 2, (z + z2) / 2]; s.box(DARK, m[0], m[1] - .45, m[2], Math.hypot(x2 - x, y2 - y, z2 - z) + .6, .9, .9, [0, -a, Math.atan2(y2 - y, 390 / 14), 'YZX']); if (k % 2) lit.box('#ffd48a', m[0], m[1] - 6, m[2], 4.6, 5.4, 4.6); } }
    // 바닥에 앉은 배: 단의 옆면에 뱃전과 뱃머리를 붙인다
    { const [x, z, w, d, h] = M.plats.find(p => p[4] === 48); for (let k = 0; k < 4; k++) { const c = ['#2f5566', TEAL, CREAM, WOOD][k]; s.box(c, x - 1.2, k * 12, z + d / 2, 2.6, 11.4, d); s.box(c, x + w / 2, k * 12, z - 1.2, w, 11.4, 2.6); s.box(c, x + w / 2, k * 12, z + d + 1.2, w, 11.4, 2.6); } s.box(GOLD, x - 1.4, 45, z + d / 2, 3.4, 3, d); s.box(GOLD, x + w / 2, 45, z + d + 1.4, w, 3, 3.4); s.box(GOLD, x + w / 2, 45, z - 1.4, w, 3, 3.4); lamp(x + w - 8, 88, z + 24); s.box(DARK, x + w - 3, 102, z + 24, 14, 3, 3); }
    // 태엽 열쇠: 상자 위에 선 큰 열쇠
    const [kx, ky, kz] = M.key, key = pile(); s.cyl(INK, kx, kz + 22, ky, 24, 5, 24, 16); s.cyl(GOLD, kx, kz + 27, ky, 15, 4, 15, 14); key.cyl(GOLD, 0, 0, 0, 4, 20, 4, 8); for (const o of [-1, 1]) key.put(new THREE.TorusGeometry(9, 3.4, 7, 16), GOLD, o * 10, 27, 0); key.box('#fff0b8', 0, 18, 0, 5, 5, 5); st.key = add(key.done()); st.key.position.set(kx, kz + 30, ky); st.key.scale.setScalar(.75); // 열쇠는 총알을 안 막으니 사람을 가리지 않게 작게 둔다
    add(s.done()); st.lit = quiet(add(new THREE.Mesh(bake(lit.g), new THREE.MeshBasicMaterial({ color: '#ffd48a' }))));
    // 큰 바늘: 가운데가 시계방, +x 쪽으로 뻗는다. 막는 자리(MAPS.market.hand)와 크기가 같다
    const L = M.hand[1][2], th = M.hand[1][3], h = pile(), arm = st.arm = add(new THREE.Group()); h.box('#54457a', hw / 2 + L / 2, 0, 0, L - 1, H - 1, th - 3); for (const y of [0, H - 7]) h.box(GOLD, hw / 2 + L / 2, y, 0, L, 7, th); for (const o of [0, L - 7]) h.box(GOLD, hw / 2 + o + 3.5, 0, 0, 7, H, th); h.put(new THREE.ConeGeometry(20, 62, 4), GOLD, hw / 2 + L - 24, H + 28, 0); h.put(new THREE.TorusGeometry(26, 7, 8, 20), GOLD, hw / 2 + 110, H + 22, 0);
    arm.add(h.done()); const pic = new THREE.MeshBasicMaterial({ map: needle() }); for (const k of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(L - 10, H - 10), pic); m.position.set(hw / 2 + L / 2, H / 2, k * (th / 2 - .9)); if (k < 0) m.rotation.y = Math.PI; arm.add(m); } arm.position.set(cx, 0, cz);
    st.next = quiet(add(new THREE.Mesh(new THREE.BoxGeometry(L, H, th), new THREE.MeshBasicMaterial({ color: '#ffcf5c', transparent: true, opacity: .3, depthWrite: false })))); st.next.visible = false; st.mid = hw / 2 + L / 2;
    // 멈춰 있는 새와 나뭇잎: 바늘이 옮겨 갈 때만 잠깐 움직인다
    const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -4, 0, 0, 7, 17, 7, 3, 0, 0, 7, 0, 0, -4, -17, 7, 3, 0, 0, 12, 2.4, 0, 2, -2.4, 0, 2], 3));
    st.birds = quiet(add(new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ color: '#2f2747', side: THREE.DoubleSide }), 14))); st.leaves = quiet(add(new THREE.InstancedMesh(new THREE.PlaneGeometry(6, 4), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), 90))); st.birds.frustumCulled = st.leaves.frustumCulled = false; const col = new THREE.Color(); for (let i = 0; i < 90; i++) st.leaves.setColorAt(i, col.set(['#e8a04a', '#c9553f', '#f0cc7a', '#8f6aa0'][i % 4])); drift(st);
    return st;
  }
  const O = new THREE.Object3D(), GAPS = i => [rnd(i + 3), rnd(i + 57), rnd(i + 91)];
  function drift(st) { const t = st.flow, M = st.M; for (let i = 0; i < 14; i++) { const a = i * .45 + rnd(i) * .3 + t * .22, r = 330 + rnd(i + 9) * 260; O.position.set(st.cx + Math.cos(a) * r, 236 + rnd(i + 5) * 120, st.cz + Math.sin(a) * r); O.rotation.set(0, -a, Math.sin(a * 3) * .2); O.scale.set(1.1, 1 + 1.7 * Math.sin(t * 9 + i * 2), 1.1); O.updateMatrix(); st.birds.setMatrixAt(i, O.matrix); }
    for (let i = 0; i < 90; i++) { const [a, b, c] = GAPS(i), y = 150 - (c * 118 + t * 15) % 118, w = Math.sin(t * 2 + i) * 10; O.position.set(st.cx + (a - .5) * 940 + w, y, st.cz + (b - .5) * 940 + w * .6); O.rotation.set(i + t * 1.7, i * 2 + t, i * 3); const inn = Math.abs(O.position.x - st.cx) < 246 && Math.abs(O.position.z - st.cz) < 246; O.scale.setScalar(inn ? 0 : 1); O.updateMatrix(); st.leaves.setMatrixAt(i, O.matrix); } st.birds.instanceMatrix.needsUpdate = st.leaves.instanceMatrix.needsUpdate = true; }

  // 매 장면: hand = { i: 지금 막은 길, at: 다음에 옮기는 때 }. i가 null이면 아직 모른다
  function frame(st, { now, dt, hand }) {
    const M = st.M, i = hand.i; if (i == null) return; if (st.cur == null) { st.cur = st.prev = i; }
    if (i !== st.cur) { st.prev = st.cur; st.cur = i; st.t0 = now; st.land = 0; sound('handgo', { x: st.cx, y: st.cz }, 2400); }
    const u = Math.min(1, (now - st.t0) / 340), step = (st.cur - st.prev + 4) % 4, left = hand.at - now, warn = left > 0 && left < 3000; let a = (st.prev - 1 + step * ease(u)) * P2;
    if (u >= 1 && !st.land) { st.land = 1; if (now - st.t0 < 900) { const r = M.hand[i], q = { x: r[0] + r[2] / 2, y: r[1] + r[3] / 2 }; for (let k = 0; k < 22; k++) { const o = { x: r[0] + Math.random() * r[2], y: r[1] + Math.random() * r[3], h: 4 }; emit('puff', 1, { ...o, v: 60, up: [10, 40], life: [.5, .9], s: [8, 24], c: ['#d8c4d0', '#b9a4b8'], a: .45 }); emit('spark', 1, { ...o, h: 10, hr: 100, v: 90, up: [40, 190], life: [.4, .8], s: [2.4, 1], c: ['#ffd86a', '#fff0b8'], g: 300, st: 1 }); } } }
    const tick = warn ? Math.exp(-((3000 - left) % 1000) / 90) : 0; // 째깍: 1초마다 한 번 움찔한다
    st.arm.rotation.y = -(a + tick * .02); st.arm.position.y = u < 1 ? Math.sin(u * Math.PI) * 120 : tick * 3;
    st.next.visible = warn; if (warn) { const b = ((i + 1) % 4 - 1) * P2; st.next.position.set(st.cx + Math.cos(b) * st.mid, st.arm.children[0] ? 75 : 0, st.cz + Math.sin(b) * st.mid); st.next.rotation.y = -b; st.next.material.opacity = .12 + .3 * tick; const n = Math.ceil(left / 1000); if (st.beat !== n) { st.beat = n; sound('handtick', { x: st.cx, y: st.cz }, 1900); } } else st.beat = 9;
    st.key.rotation.y += dt * (warn ? 5 : 0); if (now - st.t0 < 1300) { st.flow += dt * (1 - (now - st.t0) / 1300); drift(st); } // 바늘이 옮긴 뒤 잠깐만 시간이 흐른다
  }
  function skyline({ i, x, z, s, bx, cyl, add }) { // 담 밖: 불 켜진 창의 지붕들, 하늘로 올라가는 줄과 등
    if (i % 5 === 0) { bx('#4b3d6b', x, z, 3, 1900, 3, 0); for (let k = 0; k < 7; k++) bx('#ffd48a', x, z, 13, 19, 13, 210 + k * 230); bx('#6a4634', x, z, 90 * s, 60, 90 * s); }
    else { const h = (150 + i * 37 % 120) * s, w = (110 + i * 53 % 70) * s; bx(['#8d7596', '#75688f', '#a08494'][i % 3], x, z, w, h, w * .9); add(new THREE.ConeGeometry(w * .8, 80 * s, 4, 1).rotateY(Math.PI / 4), ['#4f3f6e', '#5f4470', '#40466e'][i % 3], x, h + 40 * s, z); for (const o of [-.25, .25]) { bx('#ffd48a', x + o * w, z, 14, 20, w * .92, h * .62); bx('#ffc06a', x, z + o * w * .9, w * 1.02, 20, 14, h * .62); } if (i % 7 === 3) cyl('#5a3f3a', x + w * .3, z, 9, 60, h + 30 * s); }
  }
  return { facade, wall, crate, tint, door, build, frame, skyline };
};
