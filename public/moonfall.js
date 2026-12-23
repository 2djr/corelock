// 초월 총 문폴: 개기일식을 문 백자 총. 총 모양(gun), 늘 보이는 일식과 푸른 기운(extra), 겉면 셰이더(main), 둘러보기(SHOW)를 여기에 둔다
// 입체 자료는 apex.js의 RELIEF.moon(tools/side.py와 side_moon.py가 만든다), 부르는 곳은 index.html. 좌표는 게임 단위 [오른쪽, 위, 뒤]
window.moonfall = (THREE, H) => {
  const TAU = Math.PI * 2, P2 = Math.PI / 2, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (T, a, b) => { const u = cl((T - a) / (b - a)); return u * u * (3 - 2 * u); }, mix = (a, b, t) => a + (b - a) * t, V3 = (...a) => new THREE.Vector3(...a), sg = x => x < 0 ? -1 : 1;
  const ECL = [0, 0, -7.234], RAD = .405, PIECES = ['fork', 'stem', 's3', 'hood', 'tail', 's1a', 's1b', 's2a', 's2b', 'grip'], z = px => (px - 1084) / 124, y = py => (230 - py) / 124; // 일식의 자리와 반지름, 떨어져 나오는 조각들, 그림의 화소 → 자리
  const GAP = [[486, 184, .03], [520, 196, .06], [560, 208, .085], [610, 219, .075], [680, 227, .06], [740, 228, .07], [800, 226, .085], [860, 220, .09], [920, 212, .085], [980, 204.5, .075], [1040, 199.5, .06], [1100, 194.5, .05], [1160, 194.5, .035], [1230, 200, .03], [1320, 205, .06], [1400, 215, .03]]; // 껍질과 몸통 사이를 흐르는 푸른 기운 [앞뒤, 높이, 굵기]
  const middle = {}, mid = (R, n) => middle[n] || (middle[n] = (() => { const p = R.hi.find(p => p.n === n), v = p.V || (p.V = H.unpack(p.v, Int16Array)); let a = 0, b = 0, m = v.length / 5; for (let i = 0; i < v.length; i += 5) { a += v[i + 1]; b += v[i + 2]; } return [0, a / m / 3000, b / m / 3000]; })());

  function gun(w, R, k, detail, { g, part, slab, tube, moving, end, grip }) {
    const F = H.APEX_FIT[w], knife = w === 'knife', small = !grip && !knife, scoped = w === 'sniper' || w === 'dmr', lo = detail < 2, raw = m => (m.userData.raw = 1, m), own = o => { g.userData.movers.at(-1).userData.raw = 1; return o; };
    const gold = H.pm('#d9a441', .22, .9), iron = H.pm('#23262d', .4, .35), white = H.pulseMat('#f4f7ff'), blue = H.pulseMat('#2f8dff'), black = H.pm('#020204', .95, 0), mats = [1, 2, 3].map(p => H.apexMat(k, p)), put = (n, to) => H.apexGeo(R, n, lo, to).forEach((geo, i) => geo && part(geo, mats[i], 0, 0, 0));
    const drift = (p, names, fn, to) => { moving('mag', p, typeof names === 'function' ? names : () => names.forEach(n => put(n, to))); const o = g.userData.movers.at(-1); o.userData.anim = fn; if (!o.children.length) g.userData.movers.pop(); return o; };
    if (knife) return blade();
    // 조각마다 따로 움직인다. 쉬고 있을 때도 껍질은 살짝 떠 있다
    const shift = { s1a: 1, s1b: 1, s2a: 2, s2b: 2 };
    for (const n of PIECES) { const c = mid(R, n), a = shift[n] || 0; drift(c, [n], (o, t, st) => { if (a) { o.position.y += .014 * Math.sin(t * 1.1 + a * 2.1) + .03 * (st.ruffle || 0); o.rotation.x += .008 * Math.sin(t * .8 + a); } const q = st.pieces?.[n]; if (q) { o.position.x += q[0]; o.position.y += q[1]; o.position.z += q[2]; o.rotation.x += q[3]; o.rotation.y += q[4]; o.rotation.z += q[5]; } }); }
    // 탄창: 몸속에 숨은 작은 달. 장전할 때만 아래로 나온다
    const M = small ? [0, -1.25, .05] : [0, y(258), -2.3]; moving('mag', M, () => { part(new THREE.SphereGeometry(small ? .15 : .13, lo ? 10 : 20, lo ? 6 : 14), white, ...M); if (!lo) part(new THREE.TorusGeometry(small ? .2 : .17, .012, 5, 28), gold, ...M).rotation.set(1.2, .3, 0); }); if (small) own(); { const o = g.userData.movers.at(-1), fn = H.PARTS.mag; o.userData.anim = (o, t, st) => { fn(o, t, st); const out = Math.min(1, Math.hypot(...st.mag.slice(0, 3)) * 2); o.scale.multiplyScalar(.6 + 1.7 * out); }; }
    if (lo) { part(new THREE.SphereGeometry(RAD, 12, 8), black, ...ECL); part(new THREE.TorusGeometry(RAD * 1.08, .05, 4, 18), white, ...ECL).rotation.y = P2; for (let i = 1; i < 6; i++) { const [a, b, r] = GAP[i * 2]; part(H.octGeo, blue, 0, y(b), z(a)).scale.set(r, r, .42); } }
    if (F) H.refit(g, F);
    function blade() {}
  }

  // ---- 늘 보이는 빛: 까만 달, 달 둘레의 흰 빛, 달에서 몸통으로 끌려 들어가는 실, 껍질 사이의 푸른 기운 ----
  const U = { T: { value: 0 }, e: { value: 0 }, dim: { value: 1 }, hot: { value: 0 } }; // e 일식이 커지는 정도, hot 푸른 기운의 세기
  const add = (vs, fs, o = {}) => new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: vs, fragmentShader: fs, ...o });
  const NOISE = `float h1( float n ) { return fract( sin( n ) * 43758.5453 ); } float vn( float x ) { float i = floor( x ), f = x - i; return mix( h1( i ), h1( i + 1. ), f * f * ( 3. - 2. * f ) ); } float ln( float x, float p ) { float i = floor( x ), f = x - i; return mix( h1( mod( i, p ) ), h1( mod( i + 1., p ) ), f * f * ( 3. - 2. * f ) ); }`;
  const M = {}; const mats = () => M.moon ? M : (U.T = H.skinTime, Object.assign(M, {
    moon: new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 n, p; void main() { n = normalMatrix * normal; vec4 m = modelViewMatrix * vec4( position, 1. ); p = m.xyz; gl_Position = projectionMatrix * m; }', fragmentShader: 'varying vec3 n, p; uniform float e; void main() { float f = 1. - max( dot( normalize( n ), normalize( - p ) ), 0. ); f = smoothstep( .72, 1., f ); gl_FragColor = vec4( vec3( .006, .007, .012 ) + vec3( .75, .85, 1. ) * f * f * ( .5 + e * .5 ), 1. ); }' }),
    halo: add(`varying vec2 q; uniform float e; void main() { q = position.xy; vec4 m = modelViewMatrix * vec4( 0., 0., 0., 1. ); float s = length( modelMatrix[ 1 ].xyz ); m.xy += position.xy * s * ( 1. + e * .35 ); gl_Position = projectionMatrix * m; }`,
      `varying vec2 q; uniform float T, e, dim; ${NOISE} void main() { float r = length( q ) / ${RAD.toFixed(3)} * ( 1. + e * .35 ), a = atan( q.y, q.x ) / 6.28318 + .5, d = max( r - 1., 0. ); if ( r > 3.4 ) discard;
        float big = ln( a * 9. + T * .05, 9. ), mid = ln( a * 31. - T * .11, 31. ), fine = ln( a * 113. + T * .2, 113. ), hair = ln( a * 290. - T * .3, 290. ), pole = .75 + .35 * cos( a * 12.566 );
        float ray = pow( big, 1.4 ) * .55 + pow( mid, 2. ) * .5 + pow( fine, 3. ) * .4; float len = .2 + ( .85 + .4 * e ) * ray * pole;
        float g = 1.7 * exp( - d * 9. ) + 1.05 * exp( - d / len * 1.5 ) * ( .3 + .9 * mix( fine, hair, .5 ) ) + .2 * exp( - d * 1.5 ); g *= smoothstep( .93, 1., r ) * smoothstep( 3.4, 1.7, r ) * dim * ( 1. + .5 * e );
        vec3 c = mix( vec3( .38, .56, 1. ), vec3( 1., .99, .97 ), smoothstep( .12, .75, g ) ); gl_FragColor = vec4( c * g, min( .8, g * .55 ) ); }`),
    plume: add('attribute float s; varying vec2 q; varying float vs; void main() { q = uv; vs = s; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }',
      `varying vec2 q; varying float vs; uniform float T, dim, e; ${NOISE} void main() { float x = q.x, y = q.y * 2. - 1., g = 0.; for ( int i = 0; i < 4; i++ ) { float k = float( i ), c = ( vn( k * 7.3 + x * 2.2 - T * ( .5 + k * .13 ) ) - .5 ) * 1.5 * ( .35 + x ) + ( k - 1.5 ) * .3 * ( 1. - x * .6 ); float w = .035 + .05 * x; g += exp( - abs( y - c ) / w ) * ( .3 + .5 * vn( x * 5. - T * 1.7 + k * 13. ) ); } g += .13 * exp( - y * y * 5. );
        g *= smoothstep( 0., .06, x ) * smoothstep( 1., .55, x ) * smoothstep( 1., .6, abs( y ) ) * dim * ( .8 + e ); gl_FragColor = vec4( mix( vec3( .3, .45, 1. ), vec3( .95, .97, 1. ), g * .9 ) * g * .75, g * .25 ); }`),
    flow: add('varying vec2 q; varying vec3 n, p; void main() { q = uv; n = normalMatrix * normal; vec4 m = modelViewMatrix * vec4( position, 1. ); p = m.xyz; gl_Position = projectionMatrix * m; }',
      `varying vec2 q; varying vec3 n, p; uniform float T, hot, dim; ${NOISE} void main() { float f = max( dot( normalize( n ), normalize( - p ) ), 0. ), z = q.x, a = q.y, g = 0.; for ( int i = 0; i < 3; i++ ) { float k = float( i ), c = vn( z * .9 + k * 5.1 + T * ( .35 + .2 * k ) ) * .55 + vn( z * 3.1 - T * .9 + k * 9. ) * .35 + k * .21; float d = abs( fract( a - c + .5 ) - .5 ); g += ( exp( - d * 46. ) * 1.5 + exp( - d * 11. ) * .35 ) * ( .35 + 1.1 * vn( z * 2.3 - T * 2.2 + k * 17. ) ); }
        float spark = pow( vn( z * .85 + 3.7 - T * .25 ), 5. ) * 1.6 + pow( vn( z * 1.7 - T * 1.1 ), 9. ) * 2.; g = g * ( .55 + spark ) + spark * f * f * .9; vec3 c = vec3( .0, .06, .62 ) * ( .3 + .6 * f ) + vec3( .1, .5, 1. ) * g * .8 + vec3( .8, .95, 1. ) * max( 0., g - .75 ) * .9; c *= 1. + hot * 1.4; float o = smoothstep( 0., .5, f ); gl_FragColor = vec4( min( c, vec3( 1.2 ) ) * o * dim, o * .82 * dim ); }`) }));
  const geoOf = (P, Q, I, n = 'uv') => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const shapes = {}; // 무기마다 자리가 달라 한 번씩만 만든다
  const parts = w => shapes[w] || (shapes[w] = (() => {
    const F = H.APEX_FIT[w] || [1, 1, null], J = F[2] ? H.joined(F[2]) : z => z, sy = F[1], c = [0, 0, J(ECL[2])], r = RAD * Math.min(1, sy * 1.12);
    const P = [], Q = [], I = [], L = GAP.map(([a, b, r]) => V3(0, y(b) * sy, J(z(a)))), curve = new THREE.CatmullRomCurve3(L), n = 56, m = 8; for (let i = 0; i <= n; i++) { const p = curve.getPoint(i / n), e = i / n * (GAP.length - 1), j = Math.min(GAP.length - 2, Math.floor(e)), h = mix(GAP[j][2], GAP[j + 1][2], e - j) * (i % n ? 1 : .1); for (let q = 0; q <= m; q++) { const a = q / m * TAU; P.push(Math.cos(a) * (.07 + h * .9) * F[0] * (i % n ? 1 : .1), p.y + Math.sin(a) * h * sy * 1.25, p.z); Q.push(p.z, q / m); if (i && q) { const u = i * (m + 1) + q, v = u - m - 1; I.push(v - 1, v, u, v - 1, u, u - 1); } } }
    const A = [], B = [], D = [], S = [], z0 = c[2] + r * .9, z1 = J(z(448)), wide = .34 * sy; for (const e of [0, 1]) for (let i = 0; i <= 12; i++) for (const s of [-1, 1]) { const u = i / 12, h = s * wide * (1 - .35 * u); A.push(e ? h : 0, e ? 0 : h, mix(z0, z1, u)); B.push(u, s * .5 + .5); S.push(e); if (i && s > 0) { const q = e * 26 + i * 2; D.push(q - 2, q - 1, q + 1, q - 2, q + 1, q); } }
    const plume = geoOf(A, B, D); plume.setAttribute('s', new THREE.Float32BufferAttribute(S, 1)); const f = r / RAD * 1.39;
    return { c, moon: new THREE.SphereGeometry(r, 32, 20), halo: new THREE.PlaneGeometry(f * 2, f * 2), plume, flow: geoOf(P, Q, I) };
  })());
  function extra(w) {
    if (w === 'knife') return []; const G = parts(w), m = mats(), mk = (geo, mat, at, anim, order) => { const o = new THREE.Mesh(geo, mat); o.frustumCulled = false; o.renderOrder = order; o.userData = { base: V3(...at), thin: 1, anim }; return o; }, core = (o, st) => { const c = st.core || [0, 0, 0, 1]; o.position.x += c[0]; o.position.y += c[1]; o.position.z += c[2]; o.scale.setScalar(c[3] * Math.max(.001, Math.min(1, st.open))); };
    return [mk(G.moon, m.moon, G.c, (o, t, st) => core(o, st), 0), mk(G.halo, m.halo, G.c, (o, t, st) => { core(o, st); U.e.value = st.ecl || 0; U.hot.value = Math.max(st.kick || 0, st.energy || 0); }, 3), mk(G.plume, m.plume, [0, 0, 0], (o, t, st) => { o.visible = !st.core; o.scale.setScalar(1); }, 2), mk(G.flow, m.flow, [0, 0, 0], (o, t, st) => { o.scale.setScalar(1); o.visible = st.open > .7; }, 1)];
  }

  // 겉면: 유약을 바른 백자. 창에서 드는 듯한 네모난 빛 둘이 또렷하게 비치고, 금으로 이은 자리는 둘레 풍경을 되비친다. 잘린 면은 푸르게 빛난다
  const main = `
          vec3 n0 = normalize( vN ), v = normalize( - vP ); if ( dot( n0, v ) < 0.0 ) n0 = - n0;
          vec3 base = vColor.rgb, n = n0, nt = texture2D( relief, vMapUv ).rgb; float metal = smoothstep( 0.3, 0.6, vGl ), lamp = vGl < 0.0 ? 1.0 : 0.0, rough = 0.5 - 0.26 * metal, coat = 0.0;
          if ( vPat > 2.5 ) { float a = 0.5 + 0.5 * sin( vMapUv.x * 190.0 + sin( vMapUv.y * 130.0 + skinTime ) * 2.0 - skinTime * 2.0 ); base = mix( vec3( 0.01, 0.09, 0.8 ), vec3( 0.12, 0.55, 1.0 ), a * a ); lamp = 1.0; }
          else if ( vPat > 0.5 ) { vec2 b = nt.rg * 2.0 - 1.0; vec3 g = normalize( normalMatrix * vec3( ( vPat < 1.5 ? - 1.0 : 1.0 ) * sqrt( max( 0.004, 1.0 - dot( b, b ) ) ), b ) ); if ( dot( g, v ) > - 0.25 ) n = normalize( g + v * max( 0.0, 0.06 - dot( g, v ) ) );
            base = pow( paint.rgb, vec3( 2.2 ) ); metal = max( 0.0, nt.b * 2.0 - 1.0 ); lamp = max( 0.0, 1.0 - nt.b * 2.0 ); coat = ( 1.0 - metal ) * smoothstep( 0.012, 0.05, max( base.b, base.r ) ); rough = mix( mix( 0.5, 0.06, coat ), 0.2, metal ); }
          vec3 nx = dFdx( n ), ny = dFdy( n ), s = normalize( ( viewMatrix * vec4( sunDir, 0.0 ) ).xyz ), up = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz, h = normalize( s + v ), rf = reflect( - v, n ); float fuzz = min( dot( nx, nx ) + dot( ny, ny ), 1.0 );
          float a2 = rough * rough; a2 = min( 1.0, a2 * a2 + min( fuzz * 0.35, 0.2 ) ); rough = sqrt( sqrt( a2 ) );
          float nl = max( dot( n, s ), 0.0 ), nv = max( dot( n, v ), 0.03 ), nh = max( dot( n, h ), 0.0 ), q0 = nh * nh * ( a2 - 1.0 ) + 1.0, up1 = dot( n, up ) * 0.5 + 0.5, fr = pow( 1.0 - nv, 5.0 );
          vec3 F0 = mix( vec3( 0.05 ) * ( 0.4 + 0.6 * coat ), base * 0.92 + 0.06, metal ), F = F0 + ( 1.0 - F0 ) * fr * ( 0.25 + 0.55 * coat ), light = mix( vec3( 0.46, 0.49, 0.62 ), vec3( 1.0, 1.02, 1.1 ), up1 * up1 ) + vec3( 0.46, 0.42, 0.36 ) * ( nl * 0.8 + 0.2 * max( 0.0, dot( n, s ) * 0.5 + 0.5 ) );
          float e1 = 0.05 + 0.6 * sqrt( fuzz ) + rough * 0.14; vec3 q1 = vec3( dot( rf, vec3( 0.94, 0.28, 0.19 ) ), dot( rf, vec3( - 0.16, - 0.13, 0.98 ) ), dot( rf, vec3( - 0.3, 0.95, 0.076 ) ) ), q2 = vec3( dot( rf, vec3( 0.55, 0.05, 0.83 ) ), dot( rf, vec3( 0.42, 0.85, - 0.33 ) ), dot( rf, vec3( - 0.72, 0.53, 0.45 ) ) ); vec2 w1 = q1.xy / max( q1.z, 0.05 ), w2 = q2.xy / max( q2.z, 0.05 );
          float box = smoothstep( e1, - e1, abs( w1.x ) - 1.25 ) * smoothstep( e1, - e1, abs( w1.y - 0.1 ) - 0.13 ) * step( 0.05, q1.z ) + 0.8 * smoothstep( e1, - e1, abs( w2.x ) - 0.1 ) * smoothstep( e1, - e1, abs( w2.y ) - 0.42 ) * step( 0.05, q2.z );
          vec3 env = around( ( vec4( rf, 0.0 ) * viewMatrix ).xyz, rough ), col = base * light * ( 1.0 - metal * 0.45 ) + env * F * clamp( 1.0 + 1.3 * dot( rf, n0 ), 0.0, 1.0 ) * mix( 0.8, 1.1, metal ) + F * box * mix( 9.0, 1.6, metal ) * ( coat + metal ) + min( F0 * a2 / ( q0 * q0 ) * 0.25 / ( mix( nl, 1.0, 0.1 ) * mix( nv, 1.0, 0.1 ) ) * nl, vec3( 4.0 ) );
          float wave = pow( 0.5 + 0.5 * sin( vZ * 0.8 - skinTime * 1.7 ), 14.0 ), run = exp( - pow( ( vZ - vein.y ) * 1.4, 2.0 ) ); col += base * metal * step( 0.5, vPat ) * wave * 0.7 + metal * step( 0.5, vPat ) * vec3( 0.2, 0.55, 1.0 ) * ( vein.x * ( 0.6 + 0.4 * sin( vZ * 9.0 - skinTime * 7.0 ) ) + run * 2.4 + hot * 0.9 );
          col = mix( col, base * 1.25, lamp * 0.86 ) + base * lamp * ( 0.22 + 0.2 * sin( skinTime * 1.7 + vZ * 2.3 ) + hot + vein.x );
          col *= mix( sheen, 1.0, max( lamp, metal * 0.55 ) ); col = max( col, 0.0 ); col = mix( col, 1.0 - exp( - col * 1.7 ), smoothstep( 0.6, 1.3, max( col.r, max( col.g, col.b ) ) ) ); float w = ( vZ - surge ) * 1.3;
          col += mix( vec3( 0.03 ), base * 1.5, max( metal, lamp ) ) * glowCol * exp( - w * w ) * 1.6 + glowCol * ( 2.0 - smoothstep( 0.0, 0.55, vZ - cut ) - smoothstep( 0.0, 0.1, ash ) ) * 2.0;
          diffuseColor.rgb = pow( min( col, vec3( 1.0 ) ), vec3( 0.4545 ) );`;
  const uniforms = () => ({ vein: { value: new THREE.Vector2(0, 99) } }), fragment = s => s.replace('uniform vec3 sunDir, glowCol;', 'uniform vec3 sunDir, glowCol; uniform vec2 vein;');
  const tune = (u, st) => { u.vein.value.set(st.vein || 0, st.run ?? 99); u.sheen.value = 1 - .45 * (st.ecl || 0); };
  return { gun, extra, main, fragment, uniforms, tune, hold: [[.3, .1, -.3, .02, .16, 0], [.2, .12, -.2, .02, .2, 0]] };
};
