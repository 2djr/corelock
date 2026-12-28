// 나만의 상점: 할인 총 여섯 자루가 든 금고. 내 총으로 자물쇠를 쏴서 연다. 고리를 도는 코어를 맞히면 한 발, 다른 곳은 세 발이다. 무엇이 나올지와 값은 index.html의 myShop이 정하고, 쏘는 솜씨는 값을 바꾸지 않는다
// 내 방(den.js)처럼 게임 화면의 그리기 도구를 빌려 #martView 안에 그린다. 칸마다 #martL의 단추가 겹쳐 있어 글쇠로도 쏠 수 있다
window.vault = (THREE, K) => {
  const { $, pm, bake, sky, tag, TIERS, SKINS } = K, N = 6, CW = 6.9, CH = 4.25, TAU = Math.PI * 2, RING = 1.1, NEED = 3, ORB = .36;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 200), wall = new THREE.Group(), ray = new THREE.Raycaster(), V = new THREE.Vector3(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S3 = new THREE.Vector3(), C = new THREE.Color();
  scene.background = new THREE.Color('#061219'); scene.add(wall);
  const rnd = i => { const v = Math.sin(i * 127.1 + 9.7) * 43758.5453; return v - Math.floor(v); }, ease = t => 1 - (1 - Math.min(1, t)) ** 3, rr = (a, b) => a + Math.random() * (b - a);

  // ---- 한 번만 만드는 모형과 그림 ----
  const pile = () => { const g = new THREE.Group(), put = (geo, c, x, y, z, o, r = .55, m = .3) => { const q = new THREE.Mesh(geo, pm(c, r, m)); q.position.set(x, y, z); if (o) q.rotation.set(...o); g.add(q); return q; };
    return { put, box: (c, x, y, z, w, h, d, o, r, m) => put(new THREE.BoxGeometry(w, h, d), c, x, y, z, o, r, m), done: () => { const b = bake(g); g.traverse(o => o.geometry?.dispose()); return b; } }; };
  const slab = (w, h, d, cut, bev = .05) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + cut, -b); s.lineTo(a - cut, -b); s.lineTo(a, -b + cut); s.lineTo(a, b - cut); s.lineTo(a - cut, b); s.lineTo(-a + cut, b); s.lineTo(-a, b - cut); s.lineTo(-a, -b + cut); s.closePath(); return [s, { depth: d, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 20 }]; };
  const OW = 6.1, OH = 3.55; let kit = null;
  function make() {
    const T = {}, f = pile(), [plate, po] = slab(CW, CH, .3, .01, .02), [hole] = slab(OW, OH, .1, .34); plate.holes.push(new THREE.Path(hole.getPoints().reverse()));
    f.put(new THREE.ExtrudeGeometry(plate, po), '#2b4655', 0, 0, -.3, null, .5, .35); // 벽: 칸마다 구멍 난 철판 하나
    const [rim, ro] = slab(OW + .3, OH + .3, .16, .42, .04); rim.holes.push(new THREE.Path(hole.getPoints().reverse())); f.put(new THREE.ExtrudeGeometry(rim, ro), '#8aa4b0', 0, 0, .02, null, .3, .7);
    for (const x of [-1, 1]) for (const y of [-1, 1]) f.put(new THREE.CylinderGeometry(.1, .12, .1, 6), '#c4d3da', x * (OW / 2 + .22), y * (OH / 2 + .16), .08, [Math.PI / 2, 0, 0], .25, .8);
    f.box('#142631', 0, OH / 2 + .02, -1.05, OW, .1, 1.6); f.box('#1d3644', 0, -OH / 2 - .02, -1.05, OW, .1, 1.6); for (const x of [-1, 1]) f.box('#172d3a', x * (OW / 2 + .02), 0, -1.05, .1, OH, 1.6); f.box('#0d1b24', 0, 0, -1.9, OW, OH, .1);
    T.frame = f.done();
    const d = pile(), W2 = OW / 2; // 왼쪽 문. 오른쪽은 반 바퀴 돌려 쓴다. 가운데 이음매는 x = 0
    { const s = new THREE.Shape(), a = -W2 + .06, h = OH / 2 - .05; s.moveTo(-.02, -h); s.lineTo(-.02, h); s.lineTo(a + .34, h); s.lineTo(a, h - .34); s.lineTo(a, -h + .34); s.lineTo(a + .34, -h); s.closePath(); d.put(new THREE.ExtrudeGeometry(s, { depth: .26, bevelThickness: .04, bevelSize: .03, bevelSegments: 2 }), '#48636f', 0, 0, -.42, null, .4, .6); }
    for (const y of [-1.26, -.42, .42, 1.26]) { d.box('#3a5564', -2.05, y, -.13, 1.5, .5, .1, null, .5, .4); d.box('#92abb7', -2.05, y + .17, -.07, 1.36, .07, .05, null, .3, .7); }
    for (const y of [-1.2, 1.2]) for (let i = 0; i < 3; i++) d.box(i % 2 ? '#1a2229' : '#f0b83a', -.9 - i * .17 + (y > 0 ? 0 : .04), y, -.12, .17, .5, .06, null, .6, .1); // 위아래 노랑 검정 줄
    d.put(new THREE.RingGeometry(1.42, 1.62, 28, 1, Math.PI / 2, Math.PI), '#22333d', 0, 0, -.105); for (let i = 0; i < 4; i++) { const a = Math.PI / 2 + (i + .5) * Math.PI / 4; d.put(new THREE.CylinderGeometry(.075, .09, .1, 6), '#c4d3da', Math.cos(a) * 1.52, Math.sin(a) * 1.52, -.08, [Math.PI / 2, 0, 0], .25, .8); }
    T.door = d.done();
    const l = pile(); // 자물쇠 몸통: 코어가 도는 홈과 가운데 손잡이
    l.put(new THREE.CylinderGeometry(1.36, 1.44, .2, 40), '#2a3e49', 0, 0, .02, [Math.PI / 2, 0, 0], .4, .6); l.put(new THREE.TorusGeometry(1.36, .1, 10, 44), '#a9bfc9', 0, 0, .12, null, .25, .8); l.put(new THREE.TorusGeometry(.86, .08, 10, 36), '#a9bfc9', 0, 0, .12, null, .25, .8);
    l.put(new THREE.CylinderGeometry(.6, .72, .3, 6), '#6d8996', 0, 0, .22, [Math.PI / 2, 0, 0], .3, .7); l.put(new THREE.CylinderGeometry(.36, .36, .1, 24), '#16242c', 0, 0, .4, [Math.PI / 2, 0, 0]); l.box('#dbe7ec', 0, -.06, .47, .1, .26, .04, null, .2, .8); l.put(new THREE.CylinderGeometry(.1, .1, .05, 16), '#dbe7ec', 0, .1, .47, [Math.PI / 2, 0, 0], .2, .8);
    T.lock = l.done();
    const b = pile(); b.box('#d2dfe5', 0, 0, .16, .46, .8, .3, null, .22, .85); b.box('#52707e', 0, .24, .34, .3, .16, .06, null, .3, .6); b.box('#ff5f4d', 0, -.14, .34, .2, .3, .06, null, .5, .1); T.bolt = b.done(); // 걸쇠: 가운데가 (0, 0), 길이가 위아래
    const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    T.soft = cv(128, 128, (x, w) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
    T.hole = cv(64, 64, x => { const g = x.createRadialGradient(32, 32, 3, 32, 32, 30); g.addColorStop(0, '#04080a'); g.addColorStop(.3, '#0a1014'); g.addColorStop(.42, 'rgba(190,205,212,.85)'); g.addColorStop(.6, 'rgba(20,28,32,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
    T.metal = sky(); T.quad = new THREE.PlaneGeometry(1, 1); T.ball = new THREE.SphereGeometry(.2, 20, 14); return T;
  }
  const add = (map, color, w, h, a = 1) => { const m = new THREE.Mesh(kit.quad, new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: a, blending: THREE.AdditiveBlending, depthWrite: false })); m.scale.set(w, h, 1); return m; };

  // ---- 튀는 조각, 총알 자국 ----
  const BITS = 160, bits = []; let chips, holes, holeN = 0;
  const burst = (n, p, color, v, size, life = .7) => { for (let i = 0; i < n; i++) { if (bits.length >= BITS) bits.shift(); const a = Math.random() * TAU, s = v * rr(.3, 1); bits.push({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * s, vy: Math.sin(a) * s + v * .35, vz: rr(.1, .8) * v, t: 0, life: life * rr(.6, 1), size: size * rr(.5, 1.2), r: rr(-9, 9), c: color }); } };
  function moveBits(dt) { let n = 0; for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t > b.life) { bits.splice(i, 1); continue; } b.vy -= 16 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const k = b.size * (1 - b.t / b.life); Q.setFromAxisAngle(V.set(.4, .7, .6).normalize(), b.r * b.t); chips.setMatrixAt(n, M4.compose(V.set(b.x, b.y, b.z), Q, S3.set(k, k, k * 1.8))); chips.setColorAt(n++, C.set(b.c)); } chips.count = n; chips.instanceMatrix.needsUpdate = true; if (chips.instanceColor) chips.instanceColor.needsUpdate = true; }

  // ---- 칸 ----
  let cells = [], L = [], want = 0, sending = false, live = false, jobs = [], last = 0, kick = 0, mine = null, mineKey = '', shotAt = 0, flash, line, aimX = 0, aimY = 0, k = 1, wide = 1, tall = 1;
  function cell(i) {
    const g = new THREE.Group(), o = { i, g, hit: 0, open: 0, wait: false, turn: rnd(i + 3) * TAU, dir: i % 2 ? -1 : 1, bolts: [], doors: [], fall: [] }, G = TIERS[SKINS[L[i].k - 1].t].c;
    g.add(new THREE.Mesh(kit.frame, kit.metal)); o.glow = add(kit.soft, G, 8, 5, 0); o.glow.position.set(0, .35, -1.8); o.beam = add(kit.soft, G, .9, OH * 1.25, 0); o.beam.position.set(0, 0, -.06); g.add(o.glow, o.beam);
    o.lid = new THREE.Group(); for (const s of [0, 1]) { const m = new THREE.Mesh(kit.door, kit.metal), h = new THREE.Group(); m.rotation.z = s * Math.PI; h.add(m); o.doors.push(h); o.lid.add(h); }
    o.lock = new THREE.Mesh(kit.lock, kit.metal); o.lid.add(o.lock); for (let j = 0; j < NEED; j++) { const m = new THREE.Mesh(kit.bolt, kit.metal), a = Math.PI / 2 + j * TAU / NEED; m.position.set(Math.cos(a) * 1.34, Math.sin(a) * 1.34, 0); m.rotation.z = a - Math.PI / 2; m.userData.at = m.position.clone(); o.bolts.push(m); o.lid.add(m); }
    o.core = new THREE.Mesh(kit.ball, new THREE.MeshBasicMaterial({ color: '#eaffff' })); o.halo = add(kit.soft, '#48f2ff', 1.35, 1.35, .95); o.lid.add(o.core, o.halo); g.add(o.lid); o.gun = new THREE.Group(); o.gun.position.set(0, .72, -.95); g.add(o.gun); if (L[i].open) { o.open = -9; o.lid.visible = false; } return o;
  }
  function setGun(i) { const { k, w } = L[i], m = K.gun(w, k), b = new THREE.Box3().setFromBufferAttribute(m.geometry.attributes.position), s = Math.min(5.1 / (b.max.z - b.min.z), 1.75 / (b.max.y - b.min.y)), c = b.getCenter(new THREE.Vector3()); m.position.copy(c).negate(); m.position.x = 0; const t = new THREE.Group(); t.add(m); t.scale.setScalar(s); cells[i].gun.add(t); }
  const drop = g => g.traverse(o => { if (!o.isSprite && o.geometry && !Object.values(kit).includes(o.geometry)) o.geometry.dispose(); });
  function hold() { // 화면 아래에 드는 내 총
    const [w, sk] = K.mine(), key = w + sk; if (key === mineKey) return; if (mine) { scene.remove(mine); drop(mine); } mineKey = key; const m = K.gun(w, sk), b = new THREE.Box3().setFromBufferAttribute(m.geometry.attributes.position), len = b.max.z - b.min.z; m.position.set(0, -(b.max.y + b.min.y) / 2, -b.max.z); mine = new THREE.Group(); mine.add(m); mine.userData.len = len; mine.scale.setScalar(4.6 / len); scene.add(mine);
  }
  function fit(W, H) { // 칸이 화면의 바둑판 칸(#martL)과 꼭 겹치게 놓는다
    const cols = W < H * 1.15 ? 2 : 3, rows = N / cols; cam.aspect = W / H; cam.updateProjectionMatrix(); $('martL').style.setProperty('--n', cols); tall = CH * rows; wide = tall * cam.aspect; if (wide < CW * cols) { wide = CW * cols; tall = wide / cam.aspect; }
    cam.userData.d = tall / 2 / Math.tan(cam.fov * Math.PI / 360); cells.forEach((o, i) => o.g.position.set(((i % cols + .5) / cols - .5) * wide, (.5 - (Math.floor(i / cols) + .5) / rows) * tall, 0)); const sx = wide / cols / CW, sy = tall / rows / CH, s = Math.min(sx, sy); cells.forEach(o => { o.g.scale.setScalar(s); }); k = s;
    side.scale.set(wide * 1.3, tall * 1.3, 1);
  }
  const side = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#0f222d' })); side.position.z = -2.2; scene.add(side);

  // ---- 쏘기 ----
  function hitAt(px, py) { ray.setFromCamera(V.set(px, py, 0), cam); const t = -(ray.ray.origin.z) / ray.ray.direction.z; return ray.ray.at(t, new THREE.Vector3()); }
  function shoot(p) { // p: 벽 위의 자리
    const now = performance.now(); if (now - shotAt < 110) return; shotAt = now; kick = 1; K.shot(); const from = muzzle(); if (from && line) { line.visible = flash.visible = true; flash.position.copy(from); const d = p.clone().sub(from); line.position.copy(from).addScaledVector(d, .5); line.scale.set(.05 * k, .05 * k, d.length()); line.lookAt(p); }
    const o = cells.find(o => Math.abs(p.x - o.g.position.x) < CW * k / 2 && Math.abs(p.y - o.g.position.y) < CH * k / 2), x = o && (p.x - o.g.position.x) / k, y = o && (p.y - o.g.position.y) / k, inside = o && Math.abs(x) < OW / 2 && Math.abs(y) < OH / 2;
    if (inside && !o.open && !o.wait) return strike(o, p, Math.hypot(x - Math.cos(o.turn) * RING, y - Math.sin(o.turn) * RING) < ORB);
    if (inside) return; burst(6, p, '#ffd27a', 5, .09, .4); K.play('rico', .5); const m = holes[holeN++ % holes.length]; m.visible = true; m.position.set(p.x, p.y, .05 + holeN % holes.length * .001); m.rotation.z = Math.random() * TAU; m.scale.setScalar(.5 * k);
  }
  function strike(o, p, bull) {
    burst(bull ? 26 : 10, p, bull ? '#7df4ff' : '#ffd27a', bull ? 8 : 5.5, .11); o.shake = 1; const n = bull ? NEED : o.hit + 1; K.play(bull ? 'head' : 'metal' + (1 + o.hit % 2), 1); if (!bull) K.play('hit', .5);
    while (o.hit < n) { const m = o.bolts[o.hit++]; o.fall.push({ m, vx: Math.cos(m.rotation.z + Math.PI / 2) * 3.5 + rr(-1, 1), vy: rr(3, 6), vz: rr(3, 6), r: rr(-9, 9) }); }
    if (o.hit >= NEED) { o.wait = true; o.bull = bull; want |= 1 << o.i; if (bull) say('코어 적중! 한 발에 열었습니다.'); send(); } ui();
  }
  async function send() { // 열었다는 것은 서버가 적은 뒤에 보여 준다. 안 되면 자물쇠가 다시 잠긴다
    if (sending) return; sending = true; while (want) { const m = want; want = 0; const ok = await K.unlock(m); for (const o of cells) if (m >> o.i & 1 && o.wait) { o.wait = false; if (ok) burstOpen(o); else { o.hit = 0; o.fall = []; o.bolts.forEach(b => { b.position.copy(b.userData.at); b.rotation.set(0, 0, Math.atan2(b.position.y, b.position.x) - Math.PI / 2); b.visible = true; }); } } } sending = false; L = K.list().length === L.length ? K.list() : L; ui();
  }
  function burstOpen(o) {
    o.open = performance.now(); const t = SKINS[L[o.i].k - 1].t, G = TIERS[t].c, p = o.g.position.clone(); p.z = .5; burst(40, p, G, 10, .15, 1); burst(14, p, '#c4d3da', 7, .22, 1); K.play('hdoor', .9); K.play('collapse', .28, 0, { rate: 1.7 }); K.play(t > 2 ? 'reveal' : 'chime', t > 2 ? .9 : .7, 0, { at: .15 });
    o.fly = o.doors.map((_, s) => ({ vx: (s ? 1 : -1) * rr(1.6, 2.6), vy: rr(1, 2.2), vz: rr(5, 7), rx: rr(-2.4, -1), rz: (s ? -1 : 1) * rr(.8, 1.8) })); if (K.calm()) o.lid.visible = false;
  }
  const muzzle = () => mine?.visible && V.set(0, 0, -mine.userData.len).applyMatrix4(mine.matrixWorld).clone();
  let allIn = 0; async function all() { if (allIn) return; const n = ++allIn; for (const o of cells) { if (!live || n !== allIn) break; if (o.open || o.wait) continue; const p = o.g.position.clone(); p.x += Math.cos(o.turn) * RING * k; p.y += Math.sin(o.turn) * RING * k; shotAt = 0; aimX = p.x / wide * 2; aimY = p.y / tall * 2; shoot(p); await new Promise(ok => setTimeout(ok, K.calm() ? 60 : 420)); } if (n === allIn) allIn = 0; }

  // ---- 매 장면 ----
  function frame(now, W, H) {
    const dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; if (!live || !cells.length || !W || !H) return K.render(scene, cam); fit(W, H); if (jobs.length) setGun(jobs.shift());
    kick *= Math.exp(-dt * 11); const calm = K.calm(); cam.position.set(0, calm ? 0 : kick * .1, cam.userData.d - (calm ? 0 : kick * .16)); cam.rotation.set(0, 0, 0);
    for (const o of cells) {
      if (!o.open) { o.turn += dt * o.dir * (o.wait ? 0 : .95 + o.i * .07) * (calm ? .4 : 1); o.lock.rotation.z = -o.turn * .35; const x = Math.cos(o.turn) * RING, y = Math.sin(o.turn) * RING; o.core.position.set(x, y, .4); o.halo.position.set(x, y, .5); const b = 1.2 + Math.sin(now / 160 + o.i) * .14; o.halo.scale.set(b, b, 1); }
      o.shake = Math.max(0, (o.shake || 0) - dt * 6); o.lid.position.x = calm ? 0 : Math.sin(now / 9) * .05 * o.shake; const at = o.open ? (now - o.open) / 1000 : 0; o.beam.material.opacity = o.open ? Math.max(0, 1 - at * 2.2) : o.hit / NEED * (.8 + Math.sin(now / 90) * .12); o.beam.scale.x = .5 + o.hit * .45 + (o.open ? Math.min(9, at * 26) : 0); o.beam.position.z = o.open ? .5 : -.06; o.glow.material.opacity = o.open ? .55 + Math.max(0, .8 - at) : 0;
      for (const f of o.fall) { if (!f.m.visible) continue; f.vy -= 20 * dt; f.m.position.x += f.vx * dt; f.m.position.y += f.vy * dt; f.m.position.z += f.vz * dt; f.m.rotation.x += f.r * dt; if (f.m.position.y < -14) f.m.visible = false; }
      if (o.fly && o.lid.visible) { o.core.visible = o.halo.visible = false; o.lock.position.y -= at * 22 * dt; o.lock.position.z += 7 * dt; o.lock.rotation.x += 4 * dt; o.fly.forEach((f, s) => { const d = o.doors[s]; f.vy -= 24 * dt; d.position.x += f.vx * dt; d.position.y += f.vy * dt; d.position.z += f.vz * dt; d.rotation.x += f.rx * dt; d.rotation.z += f.rz * dt; }); if (at > 1.5) { o.lid.visible = false; o.fly = null; } }
      const up = o.open ? ease((at - .1) / .7) : 0; o.gun.position.z = -1.05 + up * .75; o.gun.scale.setScalar(.86 + up * .14); o.gun.rotation.y = Math.PI / 2 + (calm ? .25 : Math.sin(now / 1500 + o.i) * .38 + (o.fly || at < 1.2 && o.open > 0 ? (1 - up) * 2.4 : 0));
    }
    if (mine) { mine.visible = cells.some(o => !o.open) || kick > .2; const s = 6.4 / mine.userData.len * k; mine.scale.setScalar(s); mine.position.set(aimX * wide * .1 + wide * .2, -tall * .5 - .5 * k - kick * .1, 6.5 * k); V.set(aimX * wide / 2, aimY * tall / 2, 0); mine.lookAt(V.multiplyScalar(-1).add(S3.copy(mine.position).multiplyScalar(2))); mine.rotateX(kick * .13); mine.updateMatrixWorld(); }
    if (now - shotAt > 55) line.visible = flash.visible = false; moveBits(dt); K.time(now / 1000); K.render(scene, cam);
  }

  // ---- 화면 ----
  let note = '', noteT = 0; const say = t => { note = t; clearTimeout(noteT); noteT = setTimeout(() => { note = ''; ui(); }, 2600); };
  function ui() {
    if (!live) return; const box = $('martL'), at = document.activeElement, had = at?.closest?.('#martL article')?.dataset.i, cta = at?.matches?.('.cta') ? '.cta' : 'button'; L = K.list().length === L.length ? K.list() : L; const left = cells.filter(o => !o.open).length;
    $('martP').textContent = note || (!L.length ? '살 수 있는 스킨을 모두 모았습니다.' : left ? '자물쇠를 쏘면 열립니다. 고리를 도는 푸른 코어를 맞히면 한 발, 다른 곳은 세 발입니다.' : '마음에 드는 총을 고르세요. 닫힐 때까지 이 값에 살 수 있습니다.'); $('martAll').hidden = left < 1; $('martView').classList.toggle('aim', left > 0);
    box.replaceChildren(...cells.map((o, i) => { const a = tag('article'); a.dataset.i = i; const it = L[i];
      if (!o.open) { const b = tag('button', 'lk'); b.setAttribute('aria-label', `${i + 1}번 자물쇠 쏘기. ${NEED - o.hit}번 더 쏘면 열립니다`); b.onclick = e => { if (e.detail) return; const p = o.g.position.clone(); p.y += .3; shoot(p); }; a.append(b); return a; } // 마우스로 누른 것은 아래의 pointerdown이 받는다
      a.style.setProperty('--c', TIERS[SKINS[it.k - 1].t].c); a.append(tag('em', '', `${it.off}% 할인`), K.card(it)); a.classList.toggle('new', o.open > 0 && performance.now() - o.open < 900); return a; })); if (had != null) box.children[had]?.querySelector(cta)?.focus({ preventScroll: true });
  }
  function open() {
    close(); L = K.list(); live = true; kit ||= make(); if (!chips) { chips = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), BITS); chips.frustumCulled = false; chips.count = 0; holes = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(kit.quad, new THREE.MeshBasicMaterial({ map: kit.hole, transparent: true, depthWrite: false })); m.visible = false; scene.add(m); return m; }); flash = add(kit.soft, '#ffc86b', 2.4, 2.4); line = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#fff1c4' })); scene.add(chips, flash, line); } line.visible = flash.visible = false;
    cells = L.map((_, i) => cell(i)); cells.forEach(o => wall.add(o.g)); jobs = cells.map(o => o.i); if (cells.some(o => !o.open)) hold(); say(''); note = ''; cross(); ui();
  }
  const cross = () => { $('martView').style.setProperty('--x', `url(${K.cross()}) 40 40, crosshair`); };
  function close() { live = false; allIn = 0; want = 0; for (const o of cells) { wall.remove(o.g); drop(o.g); o.g.traverse(m => { if (m.material?.blending === THREE.AdditiveBlending || m === o.core) m.material.dispose(); }); } cells = []; jobs = []; bits.length = 0; if (holes) for (const m of holes) m.visible = false; if (mine) { scene.remove(mine); drop(mine); mine = null; mineKey = ''; } }
  const view = $('martView'), aim = e => { const r = view.getBoundingClientRect(); aimX = (e.clientX - r.left) / r.width * 2 - 1; aimY = 1 - (e.clientY - r.top) / r.height * 2; };
  view.addEventListener('pointermove', aim); view.addEventListener('pointerdown', e => { if (e.button || !live || e.target.closest('button:not(.lk),.it') || !cells.some(o => !o.open)) return; aim(e); shoot(hitAt(aimX, aimY)); });
  $('martAll').onclick = all;
  return { open, close, frame, ui, core: i => { const o = cells[i], p = o.core.getWorldPosition(new THREE.Vector3()).project(cam); return [(p.x + 1) / 2, (1 - p.y) / 2]; } }; // core: 시험과 영상에서 코어의 자리를 찾을 때
};
