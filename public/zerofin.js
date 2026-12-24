// 제로의 마무리 「제로 아워」: 처치한 자리의 별빛에서 몸이 흑백 큐브로 풀려 올라가고, 먼 하늘에 거대한 0이 켜졌다가 오른쪽부터 무너진다.
// 카메라는 건드리지 않는다. 큐브는 한 번에 그리는 인스턴스 한 벌이고 자리는 모두 정점 셰이더가 시각에서 바로 셈하므로, 언제 끊어도 남는 것이 없다
// frame({ T 초, K 처치한 바닥, C 고리 가운데, S 고리 반높이, W 큐브 크기, five 5단계인지, cam, few 느린 기기인지, gun 총구나 null })
window.zeroFin = THREE => {
  const V = (...a) => new THREE.Vector3(...a), TAU = Math.PI * 2, sm = (t, a, b) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); }, hump = (t, a, b, c, d) => sm(t, a, b) * (1 - sm(t, c, d)), root = new THREE.Group(), WIDE = .55;
  const PMA = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const FLAT = 'varying vec2 q; uniform vec2 size; void main() { q = position.xy * 1.7; gl_Position = projectionMatrix * modelViewMatrix * vec4( position.xy * 1.7 * size, 0., 1. ); }', H1 = 'float h1( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5 ); } ';
  const quad = (fragmentShader, u, order) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...PMA, side: THREE.DoubleSide, uniforms: { size: { value: new THREE.Vector2(1, 1) }, a: { value: 0 }, T: { value: 0 }, five: { value: 1 }, ...u }, vertexShader: FLAT, fragmentShader })); m.frustumCulled = false; m.renderOrder = order; root.add(m); return m; };
  // 고리: 가운데가 하늘보다 어두운 타원, 아래에서 양옆으로 차오르는 띠. 5단계는 두꺼운 흰 띠, 그 아래는 굵은 윤곽 두 줄
  const ring = quad(`varying vec2 q; uniform float a, T, five; ${H1}
    void main() { float ro = length( q ), ri = length( ( q - vec2( 0.045, 0.015 ) ) / vec2( 0.69, 0.875 ) ), up = abs( atan( q.x, - q.y ) ) / 3.14159, side = 0.5 + 0.5 * q.x / max( ro, 0.01 ), grow = smoothstep( 1.7, 3.0, T ) * 1.04, lit = smoothstep( 2.98, 3.06, T );
      vec2 g = q * vec2( 17.0, 31.0 ), c = floor( g ), f = abs( fract( g ) - 0.5 ); float h = h1( c ), px = fwidth( ro ) * 1.2, band = smoothstep( 1.0 + px, 1.0 - px, ro ) * smoothstep( 1.0 - px, 1.0 + px, ri );
      float line = max( smoothstep( 0.035, 0.02, abs( ro - 0.97 ) ), smoothstep( 0.045, 0.025, abs( ri - 1.04 ) ) ) * band; band = mix( max( line, band * 0.16 ), band, five );
      float edge = smoothstep( 0.03, - 0.03, up + h * 0.07 - grow ); // 차오르는 끝은 네모로 들쭉날쭉하다
      float gone = clamp( ( T - 4.4 ) / 1.2 * 2.0 - ( 1.0 - side ), 0.0, 1.0 ), nick = lit * smoothstep( 0.62, 1.0, side ) * smoothstep( 0.86, 1.0, ro ) * 0.75; band *= step( gone * 1.02 + nick, h + 0.001 ); // 오른쪽부터 무너진다. 다 켜진 뒤에도 오른쪽 바깥은 조금씩 부서져 있다
      float thin = smoothstep( 0.012, 0.004, abs( ro - 0.95 ) ) * smoothstep( 5.0, 5.7, T ) * step( ( T - 5.9 ) / 0.4, up ) * 0.9; // 마지막에 남는 가는 선은 아래부터 끊어진다
      float k = band * edge * mix( 0.42, 1.0, lit ), halo = exp( - abs( ro - 0.93 ) * 8.0 ) * 0.26 * lit * ( 1.0 - smoothstep( 4.4, 5.4, T ) ) * smoothstep( 1.68, 1.2, max( abs( q.x ), abs( q.y ) ) ) * edge, dark = 0.5 * smoothstep( 1.02, 0.94, ri ) * smoothstep( 2.7, 3.1, T ) * ( 1.0 - smoothstep( 4.6, 5.6, T ) );
      k = max( k, thin ); gl_FragColor = vec4( vec3( min( k + halo, 1.0 ) ), max( k, dark ) ) * a; }`, {}, 20);
  const star = quad('varying vec2 q; uniform float a; void main() { float r = length( q ), g = exp( - abs( q.x ) * 34.0 ) * exp( - abs( q.y ) * 2.8 ) + exp( - abs( q.y ) * 34.0 ) * exp( - abs( q.x ) * 2.8 ) + 0.8 * exp( - r * 9.0 ); gl_FragColor = vec4( vec3( 1.0, 0.985, 0.96 ) * min( g * a, 1.0 ) * smoothstep( 1.65, 1.1, r ), 0.0 ); }', {}, 22);
  // 쓰러진 사람의 윤곽: 서 있는 사람 모양의 흰 선이 네모로 끊기며 사라진다
  const body = quad(`varying vec2 q; uniform float a, T; ${H1} float cap( vec2 p, vec2 a, vec2 b, float r ) { vec2 d = b - a; return length( p - a - d * clamp( dot( p - a, d ) / dot( d, d ), 0.0, 1.0 ) ) - r; }
    void main() { vec2 p = q * vec2( 14.0, 26.0 ) + vec2( 0.0, 24.0 ); float d = min( min( length( p - vec2( 0.0, 41.5 ) ) - 4.2, cap( p, vec2( 0.0, 23.0 ), vec2( 0.0, 32.0 ), 6.0 ) ), min( min( cap( p, vec2( - 3.4, 3.0 ), vec2( - 3.0, 21.0 ), 2.8 ), cap( p, vec2( 3.4, 3.0 ), vec2( 3.0, 21.0 ), 2.8 ) ), min( cap( p, vec2( - 8.4, 19.0 ), vec2( - 6.0, 33.5 ), 2.0 ), cap( p, vec2( 8.4, 19.0 ), vec2( 6.0, 33.5 ), 2.0 ) ) ) );
      float gone = clamp( ( T - 0.75 ) / 0.8, 0.0, 1.0 ), k = ( smoothstep( 0.55, 0.2, abs( d ) ) + 0.10 * step( d, 0.0 ) ) * step( gone, 0.02 + 0.98 * h1( floor( p / 1.6 ) ) ); gl_FragColor = vec4( vec3( k ), k ) * a; }`, {}, 21);
  // 바닥과 물에 비친 빛: 세로로 늘인 빛 그림 한 장
  const glint = quad(`varying vec2 q; uniform float a, T; ${H1} void main() { float y = q.y * 26.0, r = floor( y ), n = mix( h1( vec2( r, 3.0 ) ), h1( vec2( r + 1.0, 3.0 ) ), smoothstep( 0.0, 1.0, fract( y ) ) ), w = 0.12 + 0.3 * n, k = exp( - pow( q.x / w, 2.0 ) ) * ( 0.35 + 0.65 * n ) * smoothstep( 1.65, 0.6, abs( q.y ) ); gl_FragColor = vec4( vec3( k * a ), 0.0 ); }`, {}, 3);
  const beam = quad('varying vec2 q; uniform float a; void main() { float k = exp( - q.x * q.x * 5.0 ); gl_FragColor = vec4( vec3( k * a ), 0.0 ); }', { A: { value: V() }, B: { value: V() } }, 23); // 5단계: 총구에서 고리 가운데로 이어지는 가는 빛
  beam.material.vertexShader = 'varying vec2 q; uniform vec3 A, B; void main() { q = position.xy * 1.7; vec4 a = viewMatrix * vec4( A, 1. ), b = viewMatrix * vec4( B, 1. ); if ( a.z > -1. ) a = mix( a, b, ( a.z + 1. ) / ( a.z - b.z ) ); if ( b.z > -1. ) { gl_Position = vec4( 2., 2., 2., 1. ); return; } vec4 c = projectionMatrix * a, d = projectionMatrix * b, p = position.y < 0. ? c : d; vec2 e = d.xy / d.w - c.xy / c.w, n = normalize( vec2( - e.y, e.x ) + 1e-5 ); p.xy += n * q.x * 0.0042 * p.w; gl_Position = p; }';
  // ---- 큐브 ----
  const MANY = 560, geo = new THREE.InstancedBufferGeometry(), box = new THREE.BoxGeometry(1, 1, 1); geo.index = box.index; geo.setAttribute('position', box.attributes.position); geo.setAttribute('normal', box.attributes.normal);
  { let r = 7; const R = () => (r = r * 16807 % 2147483647) / 2147483647, sd = [], bd = [], P = [[0, 38, 0, 4, 7, 4, 1], [0, 21, 0, 6, 16, 3.4, 4], [-3.2, 1, 0, 2.6, 20, 2.6, 2], [3.2, 1, 0, 2.6, 20, 2.6, 2], [-8, 18, 0, 2, 16, 2, 1.2], [8, 18, 0, 2, 16, 2, 1.2]];
    for (let i = 0; i < MANY; i++) { sd.push(R(), R(), R(), R()); let k = R() * 11.4, j = 0; while (j < 5 && (k -= P[j][6]) > 0) j++; const [x, y, z, w, h, d] = P[j]; bd.push(x + (R() * 2 - 1) * w, y + R() * h, z + (R() * 2 - 1) * d, i % 5 < 2 ? 1 : 0); }
    geo.setAttribute('sd', new THREE.InstancedBufferAttribute(new Float32Array(sd), 4)); geo.setAttribute('bd', new THREE.InstancedBufferAttribute(new Float32Array(bd), 4)); }
  const cubes = new THREE.Mesh(geo, new THREE.ShaderMaterial({ toneMapped: false, uniforms: { T: { value: 0 }, S: { value: 1 }, W: { value: 1 }, five: { value: 1 }, K: { value: V() }, C: { value: V() }, X: { value: V(1, 0, 0) }, Y: { value: V(0, 1, 0) }, X0: { value: V(1, 0, 0) } }, vertexShader: `attribute vec4 sd, bd; uniform float T, S, W, five; uniform vec3 K, C, X, Y, X0; varying float lit;
    float ss( float a, float b, float x ) { x = clamp( ( x - a ) / ( b - a ), 0.0, 1.0 ); return x * x * ( 3.0 - 2.0 * x ); }
    void main() { float a = sd.x, sgn = sd.y < 0.5 ? - 1.0 : 1.0, right = sgn * sin( a * 3.14159 ), side = 0.5 + 0.5 * right, there = 1.9 + a * 1.05; // a: 고리의 아래(0)에서 위(1). 아래 칸을 채울 큐브부터 닿는다
      vec3 out3 = X * right * ${WIDE} - Y * cos( a * 3.14159 ), P = C + out3 * S * mix( 0.8, 1.0, sd.z ); // 고리에서의 자리
      float rise = ss( 0.65 + bd.y * 0.012, 1.9, T ), go = clamp( ( T - ( there - 1.15 ) ) / 1.15, 0.0, 1.0 ), u = go * go * ( 3.0 - 2.0 * go ), ang = sd.z * 6.283 + T * 2.4 + a * 5.0; vec3 Z0 = cross( X0, vec3( 0.0, 1.0, 0.0 ) );
      vec3 from = K + ( X0 * bd.x + Z0 * bd.z + vec3( 0.0, bd.y, 0.0 ) ) * W + vec3( 0.0, rise * ( 16.0 + 26.0 * sd.w ) * W, 0.0 ) + ( X0 * cos( ang ) + Z0 * sin( ang ) ) * rise * 9.0 * W * bd.w, p = mix( from, P, u * u ); p += ( X * cos( ang ) + Y * sin( ang ) * 0.6 ) * sin( u * 3.14159 ) * S * 0.16 * u; // 나선을 그리며 오른다
      float near = 1.5 * W * ( 0.6 + 0.8 * sd.w ), far = S * ( 0.018 + 0.03 * sd.w * sd.w ), size = mix( near, far, u * u ) * ( bd.w > 0.5 ? ss( 0.62, 0.95, T + 0.2 * sd.w ) : ss( 0.0, 0.25, u ) );
      float drift = ss( 2.9, 3.7, T ) * smoothstep( 0.55, 1.0, side ); size *= mix( 1.0 - ss( there, there + 0.2, T ), 1.0, max( drift, 0.0 ) * step( 0.62, side ) ); p += ( out3 * 0.62 * sd.w * sd.w + Y * 0.12 * ( sd.z - 0.5 ) ) * S * drift * u; // 다 켜지면 오른쪽 것만 바깥에 떠 있는다
      float t = T - 4.4 - ( 1.0 - side ) * 0.75; if ( t > 0.0 ) { size = max( size, far * ss( 0.0, 0.08, t ) ) * ( 1.0 - ss( 0.35, 1.0, t ) ); p += ( out3 * ( 0.12 + 0.4 * sd.w ) + ( X * ( sd.z - 0.5 ) + Y * ( sd.w - 0.4 ) ) * 0.3 ) * S * ( 1.0 - exp( - 3.2 * t ) ); } // 떨어지지 않고 느려지며 작아진다
      if ( gl_InstanceID == 0 ) { float b = ss( 5.65, 6.2, T ); if ( b > 0.0 ) { p = mix( C - Y * S, K + vec3( 0.0, 24.0 * W, 0.0 ), 1.0 - ( 1.0 - b ) * ( 1.0 - b ) ); size = mix( S * 0.05, 2.0 * W, b ) * ( 1.0 - ss( 6.18, 6.3, T ) ); } } // 마지막 하나는 처음의 별빛으로 돌아온다
      vec3 r = vec3( T * ( 0.5 + sd.w ) + sd.z * 6.0, T * ( 0.4 + sd.z ) + sd.w * 6.0, 0.0 ) * ss( 0.8, 1.6, T ), v = position, n = normal; float c = cos( r.x ), d = sin( r.x ); v.yz = mat2( c, d, - d, c ) * v.yz; n.yz = mat2( c, d, - d, c ) * n.yz; c = cos( r.y ); d = sin( r.y ); v.xz = mat2( c, d, - d, c ) * v.xz; n.xz = mat2( c, d, - d, c ) * n.xz;
      lit = ( fract( sd.w * 7.7 ) < 0.24 ? 0.10 : 0.72 ) * ( 0.62 + 0.38 * dot( n, normalize( vec3( 0.4, 0.8, 0.3 ) ) ) ) + 0.25 * step( 0.24, fract( sd.w * 7.7 ) ) * ss( 2.9, 3.1, T ); gl_Position = size < 0.001 * W ? vec4( 2.0, 2.0, 2.0, 1.0 ) : projectionMatrix * viewMatrix * vec4( p + v * size, 1.0 ); }`, fragmentShader: 'varying float lit; void main() { gl_FragColor = vec4( vec3( min( lit, 1.0 ) ), 1.0 ); }' }));
  cubes.frustumCulled = false; cubes.renderOrder = 19; root.add(cubes);
  const right = V(), up = V(0, 1, 0), dir = V(), at = V(), M = new THREE.Matrix4();
  const put = (m, p, x, y, a, face) => { m.visible = a > .005; m.position.copy(p); m.material.uniforms.size.value.set(x, y); m.material.uniforms.a.value = a; if (face) m.quaternion.copy(face); };
  return { root, LEN: 6.5, WIDE,
    frame({ T, K, C, S, W = 1, five, cam, few, gun }) {
      root.visible = T < 6.5; const l = T => (five ? 1 : .7) * T, upright = new THREE.Quaternion(); dir.subVectors(cam.position, C); right.crossVectors(up, dir).normalize(); M.makeBasis(right, up, at.crossVectors(right, up)); upright.setFromRotationMatrix(M); // 고리는 늘 똑바로 서서 보는 사람을 향한다
      for (const m of [ring, star, body, glint, beam]) { m.material.uniforms.T.value = T; m.material.uniforms.five.value = five ? 1 : 0; }
      put(ring, C, S * WIDE, S, sm(T, 1.6, 1.8) * (1 - sm(T, 6.25, 6.45)), upright);
      dir.subVectors(cam.position, K); const side = V().crossVectors(up, dir.setY(0)).normalize(), stand = new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(side, up, at.crossVectors(side, up)));
      at.copy(K); at.y += 24 * W; const s = 15 * W * (hump(T, .02, .3, 1, 2) + .35 * hump(T, 1, 2, 5.6, 5.9) + 1.1 * hump(T, 6.02, 6.2, 6.22, 6.45)) + .01; put(star, at, s, s, sm(T, 0, .1) * (1 - sm(T, 6.35, 6.48)), cam.quaternion);
      at.copy(K); at.y += 24 * W; put(body, at, 14 * W, 26 * W, hump(T, .3, .62, 1.5, 1.6), stand);
      at.copy(K); at.y += 1.4 * W; const floor = new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(side, dir.normalize().negate(), V(0, 1, 0))); put(glint, at, 34 * W, 230 * W, l(.62) * hump(T, 2.98, 3.08, 4.4, 5.5), floor);
      beam.visible = !!(gun && five && T > 3 && T < 4.7); if (beam.visible) { beam.material.uniforms.A.value.copy(gun); beam.material.uniforms.B.value.copy(C); beam.material.uniforms.a.value = .8 * hump(T, 3, 3.12, 4.2, 4.6); }
      const u = cubes.material.uniforms; geo.instanceCount = (five ? MANY : 260) >> (few ? 1 : 0); cubes.visible = T > .6; u.T.value = T; u.S.value = S; u.W.value = W; u.K.value.copy(K); u.C.value.copy(C); u.X.value.copy(right); u.X0.value.copy(side);
    } };
};
