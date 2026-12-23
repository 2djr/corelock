// 에이스(한 라운드에 상대 팀을 혼자 모두 처치)와 클러치(혼자 남아 라운드를 이김)의 문장. 그림 파일 없이 입체로 만든다
// 작은 네모(RT)에 문장만 매끄럽게 그린 뒤, 화면에는 어두운 띠와 빛살까지 한 번에 얹는다. 규칙은 rules.js의 feat(), 글자와 소리는 index.html의 featShow
window.featKit = (THREE, renderer) => {
  const TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = u => Math.max(0, Math.min(1, u)), lerp = (a, b, t) => a + (b - a) * t, sm = (T, a, b) => { const u = cl((T - a) / (b - a)); return u * u * (3 - 2 * u); };
  const out = (T, a, d, p = 3) => 1 - (1 - cl((T - a) / d)) ** p, back = (T, a, d) => { const u = cl((T - a) / d) - 1; return 1 + 2.4 * u ** 3 + 1.4 * u ** 2; }, after = (T, a, k) => T > a ? Math.exp(-(T - a) * k) : 0;
  const hitAt = i => .25 + i * .2, burst = n => hitAt(n) + .18, len = n => burst(n) + 2.35; // i번째 조각이 부딪는 때, 문장이 피는 때, 끝(초)
  // ---- 모양 ----
  const gem = (r, up, down, sides = 6) => { // 위아래가 뾰족한 보석. 허리에 띠를 둘러 깎인 면이 많다
    const p = [], ring = (y, k, o) => Array.from({ length: sides }, (_, i) => V(Math.cos((i + o) * TAU / sides) * r * k, y, Math.sin((i + o) * TAU / sides) * r * k)), A = ring(up * .42, .72, 0), B = ring(0, 1, .5), C = ring(-down * .45, .66, 0), top = V(0, up, 0), low = V(0, -down, 0);
    for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; p.push(top, A[j], A[i], A[i], A[j], B[i], B[i], A[j], B[j], B[i], B[j], C[j], C[i], B[i], C[j], low, C[i], C[j]); }
    const g = new THREE.BufferGeometry().setFromPoints(p); g.computeVertexNormals(); return g; };
  const plate = (pts, d, b) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const q of pts.slice(1)) q.length > 2 ? s.quadraticCurveTo(...q) : s.lineTo(...q); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -d / 2); };
  const G = {
    shard: gem(.27, 1.05, .5), core: gem(.5, .72, .72, 8), lone: gem(.46, 1.45, 1.05), bit: gem(.13, .22, .16, 4),
    blade: plate([[0, -.5], [.34, .1, .2, .72], [.12, 1.05], [0, 1.5], [-.12, 1.05], [-.2, .72], [-.34, .1, 0, -.5]], .1, .05), // 조각을 받치는 금빛 날
    wing: plate([[0, 0], [.7, .34, 1.75, .3], [1.3, .02], [1.5, -.12], [.98, -.2], [1.1, -.36], [.5, -.4, 0, -.24]], .1, .05), // 아래에서 옆으로 뻗는 날개
    seat: plate([[0, -.98], [.5, -.42], [.62, .1, .36, .42], [.2, .1], [0, -.06], [-.2, .1], [-.36, .42], [-.62, .1, -.5, -.42]], .16, .06), // 가운데 보석을 받치는 자리
    claw: plate([[.16, 1.72], [1.42, 1.2, 1.36, 0], [1.42, -1.2, .16, -1.72], [.98, -1, .92, -.2], [.72, 0], [.92, .2], [.98, 1, .16, 1.72]], .16, .07), // 클러치: 양쪽에서 움켜쥐는 집게
  };
  // ---- 재질: 조명 없이 비친 스튜디오를 흉내 낸다. 재질마다 프로그램은 하나를 나눠 쓴다 ----
  const vert = `uniform float bulge; varying vec3 n, v; void main() { vec4 p = vec4( position, 1. ); vec3 m = normal;
    #ifdef USE_INSTANCING
    p = instanceMatrix * p; m = mat3( instanceMatrix ) * m;
    #endif
    m.xy += position.xy * bulge * ( .35 + step( .9, m.z ) ); p = modelViewMatrix * p; n = normalMatrix * m; v = -p.xyz; gl_Position = projectionMatrix * p; }`;
  const frag = `uniform vec3 lo, mid, hi; uniform float T, glass, heat; varying vec3 n, v;
    float bar( float a, float b, float w ) { return smoothstep( w, 0., abs( a - b ) ); }
    float room( vec3 r ) { return .3 + .34 * r.y + .75 * bar( r.y + r.x * .35, .52, .2 ) + .5 * bar( r.x - r.y * .3, -.72, .16 ) + .32 * bar( r.y, -.45, .12 ); }
    void main() { vec3 N = normalize( n ), W = normalize( v ); if ( dot( N, W ) < 0. ) N = -N; float f = pow( 1. - max( dot( N, W ), 0. ), 2.5 ), a = room( reflect( -W, N ) ), b = room( refract( -W, N, .62 ) * vec3( -1., -1., 1. ) );
      float k = mix( a, a * .45 + b * .7 + .16, glass ) + f * .55, s = bar( v.x * .5 + v.y * .3 - fract( T * .42 ) * 8. + 3., 0., .5 );
      vec3 c = mix( lo, mid, smoothstep( .02, .6, k ) ); c = mix( c, hi, smoothstep( .55, 1.25, k ) ); c += hi * ( s * .3 + f * glass * .35 );
      gl_FragColor = vec4( mix( c, vec3( 1. ), clamp( heat, 0., 1. ) ), 1. ); }`;
  const mat = (lo, mid, hi, glass) => { const c = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace); return new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide, uniforms: { lo: { value: c(lo) }, mid: { value: c(mid) }, hi: { value: c(hi) }, T: { value: 0 }, glass: { value: glass }, bulge: { value: glass ? 0 : .62 }, /* 판의 넓은 앞면도 볼록한 쇠처럼 비친다 */ heat: { value: 0 } } }); };
  let kit = null;
  function build() {
    const M = { gold: mat('#3a1605', '#d08a24', '#fff0b4', 0), amber: mat('#7a1c04', '#ff9a1e', '#fff3c0', 1), ice: mat('#063a5a', '#2fd6e0', '#eaffff', 1), dark: mat('#0b0710', '#3b1d34', '#ff6a5a', 1), steel: mat('#0c1c2c', '#6d9db4', '#f2feff', 0) };
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 40), root = new THREE.Group(), mesh = (g, m) => { const o = new THREE.Mesh(g, m); root.add(o); return o; }; cam.position.z = 11; scene.add(root);
    const five = f => Array.from({ length: 5 }, (_, i) => f(i)), side = f => [-1, 1].map(f), P = {
      shards: five(() => mesh(G.shard, M.amber.clone())), blades: five(() => mesh(G.blade, M.gold)), foes: five(() => mesh(G.shard, M.dark)), wings: side(() => mesh(G.wing, M.gold)).concat(side(() => mesh(G.wing, M.gold))),
      seat: mesh(G.seat, M.gold), core: mesh(G.core, M.ice), lone: mesh(G.lone, M.ice), claws: side(() => mesh(G.claw, M.steel)), bits: new THREE.InstancedMesh(G.bit, M.dark, 60) };
    P.bits.frustumCulled = false; root.add(P.bits);
    const u = { map: { value: null }, mid: { value: new THREE.Vector2() }, size: { value: 1 }, on: { value: 0 }, ray: { value: 0 }, T: { value: 0 }, ring: { value: 9 }, glow: { value: V() }, tint: { value: V() } };
    const cover = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.7).translate(0, .15, 0), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'void main() { gl_Position = vec4( position.xy, 0., 1. ); }',
      fragmentShader: `uniform sampler2D map; uniform vec2 mid; uniform float size, on, ray, T, ring; uniform vec3 glow, tint;
        void main() { vec2 p = ( gl_FragCoord.xy - mid ) / size; float d = length( p ), a = atan( p.y, p.x ); vec4 t = vec4( 0. );
          if ( max( abs( p.x ), abs( p.y ) ) < .5 ) t = texture2D( map, p + .5 ) * smoothstep( .5, .43, max( abs( p.x ), abs( p.y ) ) );
          float dark = on * .86 * smoothstep( 1.35, .15, length( ( p + vec2( 0., .3 ) ) * vec2( .6, 1. ) ) );
          float r = pow( .5 + .5 * sin( a * 9. + T * .5 ), 5. ) + .6 * pow( .5 + .5 * sin( a * 14. - T * .7 + 1. ), 7. );
          vec3 g = tint * ( ray * r * smoothstep( .95, .12, d ) * .42 + ray * .5 * exp( -d * d * 16. ) ) + glow * exp( -d * d * 26. ) + ( tint * .6 + .4 ) * smoothstep( .035, 0., abs( d - ring ) ) * max( 0., 1. - ring );
          gl_FragColor = vec4( t.rgb + g * ( 1. - t.a ), 1. - ( 1. - dark ) * ( 1. - t.a ) ); }` })); cover.frustumCulled = false;
    const flat = new THREE.Scene(); flat.add(cover);
    const rt = new THREE.WebGLRenderTarget(64, 64, { samples: 4 }); u.map.value = rt.texture;
    const bits = Array.from({ length: 60 }, (_, i) => { const r = k => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }; return { a: r(1) * TAU, v: 1.2 + r(2) * 3.2, z: (r(3) - .3) * 3, s: .5 + r(4) * 1.1, w: (r(5) - .5) * 14 }; });
    return { M, scene, cam, root, P, u, flat, rt, bits, o: new THREE.Object3D() };
  }
  const put = (o, x, y, z, rot, s) => { o.visible = s > .002; o.position.set(x, y, z); o.rotation.set(0, 0, rot); o.scale.setScalar(Math.max(s, .002)); };
  const ACE = V(1, .74, .28), ICE = V(.3, .88, 1);
  function pose(kind, n, T) {
    const { M, P, u, root, bits, o } = kit, B = burst(n), L = len(n), ace = kind & 1, cut = kind & 2, off = sm(T, L - .34, L - .02), b = after(T, B, 5), pop = back(T, B, .42), step = n < 4 ? .8 : .68; let count = 0;
    for (const m of Object.values(M)) m.uniforms.T.value = T; M.gold.uniforms.heat.value = M.steel.uniforms.heat.value = b * 1.1; M.ice.uniforms.heat.value = b * .7; M.dark.uniforms.heat.value = 0;
    for (let i = 0; i < 5; i++) { // 부채꼴의 바깥부터 차고, 마지막 조각이 한가운데 가장 높이 선다
      const h = hitAt(i), on = i < n, k = n - 1 - i, slot = (k % 2 ? 1 : -1) * Math.ceil(k / 2) - (n % 2 ? 0 : -.5), a = slot * step, tall = 1.16 - Math.abs(slot) * .09, live = ace && on, S = P.shards[i];
      const from = cut ? h : h - .16, go = out(T, from, .16, 2), hold = 1.16 - .1 * sm(T, B - .16, B - .02) + .12 * pop * (T > B), r = lerp(cut ? .4 : 3, hold, go); // 피기 직전에 한 번 움츠린다
      put(S, Math.sin(a) * r, Math.cos(a) * r - .25, lerp(cut ? 0 : 4, .12, go), -a + (1 - go) * 2.2, live && T > from ? tall * (cut ? go : 1) : 0); S.material.uniforms.heat.value = after(T, h, 7) + b * .9; S.material.uniforms.T.value = T;
      put(P.blades[i], Math.sin(a) * (.62 + .36 * pop), Math.cos(a) * (.62 + .36 * pop) - .25, -.12, -a, live && T > B ? tall * 1.12 * cl(pop) : 0);
      const e = (i + .5) / n * TAU + .5, near = cut && on, push = near ? cl((T - h + .1) / .1) ** 2 : 0, R = lerp(2.15 + .5 * (1 - out(T, 0, .25)), .6, push); // 클러치: 둘러싼 어두운 조각이 하나씩 달려들다 부서진다
      put(P.foes[i], Math.sin(e) * R, Math.cos(e) * R, .2, -e + Math.PI, near && T < h ? .85 * out(T, 0, .22) : 0);
      if (near && T >= h && T < h + .75) for (let j = 0; j < 12; j++) { const q = bits[i * 12 + j], t = T - h, w = e + (q.a - Math.PI) * .32, d = .6 + q.v * (1 - Math.exp(-t * 3.4)) * .75; o.position.set(Math.sin(w) * d, Math.cos(w) * d - t * t * 1.4, q.z * t); o.rotation.set(q.w * t, q.w * t * .7, q.a); o.scale.setScalar(q.s * (1 - t / .75)); o.updateMatrix(); P.bits.setMatrixAt(count++, o.matrix); }
    }
    P.bits.count = count; P.bits.visible = count > 0; if (count) P.bits.instanceMatrix.needsUpdate = true;
    let jolt = 0; for (let i = 0; i < n; i++) jolt += after(T, hitAt(i), 9);
    put(P.seat, 0, -.42, .16, 0, ace && T > B ? 1.12 * pop : 0); P.wings.forEach((w, i) => { const s = i % 2 ? 1 : -1, low = i > 1; put(w, s * .3, low ? -.92 : -.55, low ? -.02 : -.1, s * (low ? -.42 : .1) * pop, ace && T > B + low * .05 ? (low ? .8 : 1.1) * back(T, B + low * .05, .4) : 0); w.scale.x *= s; });
    const beat = out(T, .02, .25) * (1 + jolt * .12 + b * .25); put(P.core, 0, -.28, .42, 0, ace ? .78 * beat : 0); P.core.rotation.y = T * .8;
    put(P.lone, 0, 0, .1, 0, kind === 2 ? beat * 1.02 : 0); P.lone.rotation.y = T * .9;
    P.claws.forEach((c, i) => { const s = i ? 1 : -1, go = back(T, B - .1, .34); put(c, s * lerp(2.2, kind === 3 ? .62 : .12, go), kind === 3 ? -.2 : 0, kind === 3 ? -.42 : 0, 0, cut && T > B - .1 ? kind === 3 ? 1.12 : 1 : 0); c.scale.x *= s; });
    root.scale.setScalar((ace ? .93 : 1) * (1 + b * .1) * (1 - off * off)); root.rotation.set(-.12 + Math.sin(T * 1.1) * .05, Math.sin((T - B) * 1.25) * .3 + off * 2.4, 0); root.position.set(Math.sin(T * 90) * jolt * .025, kind === 2 ? 0 : -.36, 0);
    u.on.value = out(T, 0, .25) * (1 - off); u.ray.value = sm(T, B - .03, B + .1) * (.75 + b) * (1 - off); u.T.value = T; u.ring.value = T > B ? .15 + out(T, B, .6) * .85 : 9; u.tint.value.copy(kind === 2 ? ICE : ACE); u.glow.value.copy(cut ? ICE : ACE).multiplyScalar((.18 + jolt * .5 + b * 1.4 + off * .8) * out(T, 0, .2) * (1 - sm(T, L - .12, L)));
  }
  function draw(kind, n, T, W, H) { // 게임 화면을 다 그린 뒤에 부른다
    kit ||= build(); const { rt, u, scene, cam, flat } = kit, size = Math.round(Math.min(H * .6, W * .5)), px = Math.min(size, 520), auto = renderer.autoClear, sort = renderer.getClearAlpha(), col = renderer.getClearColor(new THREE.Color());
    if (rt.width !== px) rt.setSize(px, px); pose(kind, n, T); u.size.value = size; u.mid.value.set(W / 2, H * .68);
    renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.setClearColor(col, sort); renderer.autoClear = false; renderer.render(flat, cam); renderer.autoClear = auto;
  }
  return { hitAt, burst, len, draw, warm(W, H) { if (!kit) draw(3, 5, 1.5, W, H); } }; // warm: 준비 시간에 한 번 그려 두면 첫 장면이 멈칫하지 않는다(곧바로 게임 화면이 덮는다)
};
