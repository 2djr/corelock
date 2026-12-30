// 승리 포즈: 경기가 끝나면 이긴 팀이 시상대에 함께 선다. 언제 띄울지와 글자는 index.html의 podiumNow, podiumFrame
window.podiumKit = ({ THREE, makeModel, dropModel, legPose, pm, bakeParts, mat, glowTex, tex }) => {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = u => Math.max(0, Math.min(1, u)), sm = u => { u = cl(u); return u * u * (3 - 2 * u); }, mix = (a, b, k) => a + (b - a) * k;
  const back = u => { u = cl(u) - 1; return 1 + 2.4 * u ** 3 + 1.4 * u ** 2; }; // 살짝 넘쳤다가 자리 잡는다
  // 자세: L과 R은 손이 갈 자리, l과 r은 팔꿈치가 나갈 쪽(허리에서 잰 앞, 위, 오른쪽), g는 총의 [위아래, 돌림], h는 총을 든 손, move는 자리 잡은 뒤의 움직임
  const REST = { L: [8, 6.6, -.8], R: [7.4, 6.4, .4], l: [0, -1, -.5], r: [0, -1, .5], g: [0, 0], h: 'R' }, HIP = { L: [.6, 1.2, -4.8], l: [-.5, 0, -1] };
  const POSES = {
    raise: { ...HIP, R: [1.6, 19.6, 6.4], r: [.4, 0, 1], g: [1.42, 0], h: 'R', lean: .06, move: (p, t) => { p.R[1] -= 1.6 * Math.max(0, Math.sin(t * 5)) * Math.exp(-t * .5); } },
    cheer: { L: [1.6, 18.8, -8.4], l: [.2, 0, -1], R: [1.6, 19, 8.2], r: [.2, 0, 1], g: [1.3, -.5], h: 'R', lean: .1, move: (p, t) => { const k = 1.5 * Math.abs(Math.sin(t * 4)) * Math.exp(-t * .35); p.L[1] -= k; p.R[1] -= k; } },
    port: { R: [5.2, 3.4, 3.4], r: [-.3, -.3, 1], L: [6.2, 9, -2.6], l: [0, -1, -.6], g: [.78, 1.3], h: 'R', lean: .05 },
    rest: { ...HIP, R: [5, 8.2, 5.6], r: [.2, -1, .3], g: [.62, Math.PI], h: 'R', lean: .05 },
    kneel: { knee: 1, L: [7.4, 1.4, -3.2], l: [0, .2, -1], R: [6.4, 9, 4.4], r: [0, -1, .5], g: [1.45, 0], h: 'R', lean: -.1 },
    salute: { L: [1.4, 1.2, -6.4], l: [-.6, 0, -.6], R: [2.9, 17.6, 3.6], r: [.2, .1, 1], g: [-1.2, 0], h: 'L', lean: .03 },
    wave: { L: [2, 17, -8.4], l: [0, -.6, -1], R: [2, 1.4, 6.4], r: [-.6, 0, .6], g: [-1.15, 0], h: 'R', lean: .02, move: (p, t) => { p.L[2] += 2.2 * Math.sin(t * 7) * Math.min(1, t * 2); } },
    bow: { L: [4.4, 5, .8], l: [0, 0, -1], R: [-1.6, 4.6, 9.6], r: [-1, 0, .4], g: [-1.2, -.15], h: 'R', lean: 0, move: (p, t) => { p.lean = -.52 * sm(t / .6) * (1 - sm((t - 1.5) / .8)); } },
    point: { L: [9.2, 11.6, -2.4], l: [0, -1, -.4], R: [5, 8.2, 5.6], r: [.2, -1, .3], g: [.62, Math.PI], h: 'R', lean: .08 },
  };
  // 캐릭터마다 성격(bios.js)에 맞는 자세 하나
  const WHO = { bolt: 'cheer', spark: 'point', iron: 'port', blink: 'bow', sona: 'wave', arc: 'cheer', veil: 'port', scout: 'salute', haze: 'rest', mist: 'wave', frost: 'kneel', grav: 'bow', gard: 'port', warden: 'kneel', hawk: 'rest', lumi: 'wave', ember: 'raise', fuse: 'cheer', howser: 'salute', mirror: 'bow',
    pleat: 'bow', tally: 'rest', nacre: 'wave', spindle: 'cheer', kiln: 'port', ratchet: 'raise', chime: 'bow', ink: 'point', keel: 'salute', moth: 'wave', zero: 'kneel', haru: 'cheer', ferro: 'port', ordo: 'raise', sumbi: 'rest', simji: 'raise', dan: 'port', geumeum: 'bow', kael: 'raise', justia: 'rest', tempo: 'point', ieum: 'port', volto: 'bow', peony: 'cheer', tundra: 'port', lumen: 'wave', mint: 'cheer', vega: 'point', rivet: 'raise', morrow: 'bow', echo: 'salute', palette: 'cheer', rift: 'rest', solene: 'raise', nix: 'wave', vanta: 'port', ciel: 'salute', anchor: 'raise', haven: 'wave', hanul: 'bow', corvin: 'bow' };
  const UP = 5.4, FORE = 4.85, X = V(), Y = V(), Z = V(), M4 = new THREE.Matrix4();
  function reach(arm, to, pole) { // 손이 to에 닿게 어깨와 팔꿈치를 돌리고, 정말 닿은 자리를 돌려준다
    const d = V(...to).sub(arm.position), len = Math.min(UP + FORE - .02, d.length()), n = d.normalize(), p = V(...pole).addScaledVector(n, -n.dot(V(...pole))).normalize(), c = (UP * UP + len * len - FORE * FORE) / (2 * UP * len), s = Math.sqrt(Math.max(0, 1 - c * c));
    X.copy(n).multiplyScalar(c).addScaledVector(p, s); Y.copy(n).multiplyScalar(s).addScaledVector(p, -c); Z.crossVectors(X, Y); // 아래팔은 늘 팔꿈치의 반대쪽으로 굽는다
    arm.quaternion.setFromRotationMatrix(M4.makeBasis(X, Y, Z)); arm.userData.el.rotation.set(0, 0, Math.PI - Math.acos(cl2((UP * UP + FORE * FORE - len * len) / (2 * UP * FORE)))); return n.multiplyScalar(len).add(arm.position);
  }
  const cl2 = v => Math.max(-1, Math.min(1, v));
  function strike(g, name, T) { // T: 자세를 잡기 시작한 뒤 초
    const u = g.userData, P = POSES[name] || POSES.raise, k = back(T / .55), t = Math.max(0, T - .45), p = { L: P.L.map((v, i) => mix(REST.L[i], v, k)), R: P.R.map((v, i) => mix(REST.R[i], v, k)), lean: P.lean * k }; if (t && P.move) P.move(p, t);
    const q = sm(T / .5), hip = P.knee ? [1.52, .02] : u.pose.hip, kn = P.knee ? [-1.5, -1.62] : u.pose.kn, a = u.pose;
    u.body.position.y = -legPose(u, hip.map((v, i) => mix(a.hip[i], v, q)), kn.map((v, i) => mix(a.kn[i], v, q)));
    u.ub.rotation.set(a.sway * (1 - q), 0, p.lean + Math.sin(T * 1.6) * .012); u.ub.position.y = 20 + Math.sin(T * 1.7) * .12;
    const [l, r] = [[0, 'L', 'l'], [1, 'R', 'r']].map(([i, to, pole]) => reach(u.arms[i], p[to], P[pole].map((v, j) => mix(REST[pole][j], v, cl(k)))));
    const swap = P.h === 'L' ? sm(T / .3) : 0; u.gun.position.lerpVectors(r, l, swap); u.gun.rotation.set(P.g[0] * k, -Math.PI / 2 + P.g[1] * k, 0, 'YXZ');
  }
  // ---- 시상대: 한 번만 굽는다 ----
  const SPOT = [[0, 0], [-13, 25], [-13, -25], [-27, 49], [-27, -49]], STEP = i => i ? i < 3 ? 4 : 1.8 : 7.5; // 많이 쓰러뜨린 차례: 가운데가 가장 높고 바깥으로 갈수록 낮다
  let set;
  function build() {
    const root = new THREE.Group(), dark = pm('#1c2838', .35, .5), side = pm('#2b3b50', .4, .5), gold = pm('#d9a441', .25, .7);
    const slab = (r, y0, y1, x, z) => { const g = new THREE.Group(), b = .7, m = new THREE.Mesh(new THREE.LatheGeometry([[0, y1], [r - b - 1.6, y1], [r - b - 1.5, y1 - .25], [r - b - .7, y1 - .25], [r - b - .6, y1], [r - b, y1], [r, y1 - b], [r, y0]].reverse().map(p => new THREE.Vector2(...p)), 8).toNonIndexed(), side); m.geometry.computeVertexNormals(); m.rotation.y = Math.PI / 8; m.position.set(x, 0, z); g.add(m); // 모서리를 깎은 여덟모 단
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r * .985, .32, 4, 8), gold); rim.rotation.set(Math.PI / 2, 0, Math.PI / 8); rim.position.set(x, y1 - b * .8, z); g.add(rim); const q = new THREE.Mesh(bakeParts(g), mat); root.add(q); return q; };
    const seats = SPOT.map(([x, z], i) => slab(12.2, -1, STEP(i), x, z)), g = new THREE.Group();
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(92, 96, 6, 48), dark); floor.position.set(-14, -3.2, 0); g.add(floor);
    for (const [r, w, m] of [[90, .5, gold], [78, 1.6, side], [74, .25, gold]]) { const q = new THREE.Mesh(new THREE.RingGeometry(r - w, r, 96), m); q.rotation.x = -Math.PI / 2; q.position.set(-14, -.14, 0); g.add(q); }
    root.add(new THREE.Mesh(bakeParts(g), mat));
    const soft = (color, op, add) => new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, opacity: op, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide }), flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const shade = soft('#000000', .75), glow = soft('#ffffff', .55, true), beam = new THREE.MeshBasicMaterial({ map: tex(128, (x, n) => { const im = x.createImageData(n, n); for (let i = 0; i < n * n; i++) { const u = (i % n + .5) / n * 2 - 1, v = (i / n | 0) / n, w = .22 + .78 * v; im.data.fill(255, i * 4, i * 4 + 3); im.data[i * 4 + 3] = 255 * Math.max(0, 1 - Math.abs(u) / w) ** 1.6 * (1 - v) ** .8; } x.putImageData(im, 0, 0); }), transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending });
    SPOT.forEach(([x, z], i) => { const m = new THREE.Mesh(flat, shade); m.scale.set(19, 1, 19); m.position.set(x, STEP(i) + .12, z); seats[i].add(m); });
    const pool = new THREE.Mesh(flat, glow); pool.scale.set(190, 1, 230); pool.position.set(-10, .05, 0); root.add(pool);
    for (const [z, r] of [[-62, .32], [-22, .12], [22, -.12], [62, -.32]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(46, 150), beam); m.position.set(-60, 62, z); m.rotation.set(0, Math.PI / 2, 0); m.rotateZ(-r); root.add(m); }
    const N = 90, bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 2.4), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N); bits.frustumCulled = false; root.add(bits);
    return set = { root, seats, bits, N, tint: [glow, beam] };
  }
  const O = new THREE.Object3D(), rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  function confetti(T) { // 색종이: 양옆에서 솟았다가 흔들리며 내린다. 얼굴을 가리지 않게 사람들 뒤에서만
    for (let i = 0; i < set.N; i++) { const s = i & 1 ? 1 : -1, t = Math.max(0, T - .5 - rnd(i) * .35), up = 46 + 34 * rnd(i + 200), fall = 16 + 9 * rnd(i + 300), h = up * (1 - Math.exp(-t * 2.6)) - fall * Math.max(0, t - .5);
      O.position.set(-78 + 46 * rnd(i + 400), h, s * (100 - (30 + 78 * rnd(i + 500)) * (1 - Math.exp(-t * 2))) + 3 * Math.sin(t * 2.4 + i)); O.rotation.set(t * (2 + 3 * rnd(i + 600)) + i, t * 2.2 + i * 2, i); O.scale.setScalar(t > 0 && h > -1 ? 1 : 0); O.updateMatrix(); set.bits.setMatrixAt(i, O.matrix); }
    set.bits.instanceMatrix.needsUpdate = true;
  }
  return {
    POSES, WHO, reach,
    open(rows, color, art) { // rows: 이긴 팀, 많이 쓰러뜨린 차례
      set || build(); const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 2, 900), folk = rows.slice(0, 5).map((o, i) => { const g = makeModel(o), [x, z] = SPOT[i]; scene.add(g); g.position.set(x, STEP(i), z); g.rotation.y = z * .006; g.userData.tag.visible = false; g.userData.lod(0); return { g, o, foot: V(x + 12, 0, z) }; }), mid = folk.length % 2 ? 0 : 12.5; // 짝수면 가운데가 비지 않게 카메라를 옮긴다
      set.seats.forEach((q, i) => { q.visible = i < folk.length; });
      scene.background = new THREE.Color('#0a1826'); scene.add(set.root); for (const m of set.tint) m.color.set(color); const c = new THREE.Color(); for (let i = 0; i < set.N; i++) set.bits.setColorAt(i, c.set([color, '#ffd166', '#f4f8ff'][i % 3])); set.bits.instanceColor.needsUpdate = true;
      const im = new Image(); im.onload = () => { if (folk.length) { scene.background = tex(256, (x, n) => { x.canvas.height = n * 9 / 16; x.filter = 'blur(3px) brightness(.8)'; x.drawImage(im, -8, -8, n + 16, n * 9 / 16 + 16); }); scene.background.wrapS = THREE.ClampToEdgeWrapping; } }; im.src = art; // 싸운 맵을 멀리 흐리게
      return { folk, scene, cam, draw(renderer, T, W, H, calm) {
        const k = calm ? 1 : 1 - (1 - cl(T / 1.7)) ** 3, A = W / H, d = Math.max(158, 74 / (Math.tan(Math.PI / 12) * A)) * mix(.62, 1, k) + (calm ? 0 : T * 1.2), a = calm ? 0 : mix(-.5, .05, k) - T * .012; cam.aspect = A; cam.position.set(Math.cos(a) * d - 8, mix(16, 34, k), Math.sin(a) * d + mid); cam.lookAt(-8, mix(30, 25, k), mid); cam.updateProjectionMatrix();
        folk.forEach(({ g, o }, i) => strike(g, WHO[o.c], T - .3 - i * .14)); confetti(T); renderer.render(scene, cam);
      }, close() { for (const { g } of folk.splice(0)) { scene.remove(g); dropModel(g); } scene.background.dispose?.(); scene.remove(set.root); } };
    },
  };
};
