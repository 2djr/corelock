// 뽑기 연출: 코어 결정이 등급 색을 하나씩 거치며 차오르다 깨지고, 전설부터는 하나하나(없으면 가장 좋은 것) 크게 보여 준 뒤 카드로 넘어간다. 등급이 높을수록 길고 화려하다
const PULL_UP = [.8, 1.1, 1.5, 1.9, 2.4, 3, 3], PULL_SHOW = [1.1, 1.3, 1.8, 2.5, 3.4, 5, 5]; // 등급별 차오르는 시간, 총을 보여 주는 시간(초)
let pull = null, stage = null;
function pullStage() { // 한 번만 만든다
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 200), u = { T: { value: 0 }, asp: { value: 1 }, c: { value: new THREE.Color() }, lit: { value: 0 }, hit: { value: -1 }, tier: { value: 0 }, sky: { value: 0 } };
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 v; void main() { v = uv - .5; gl_Position = vec4( position.xy, 0., 1. ); }',
    fragmentShader: `uniform float T, asp, lit, hit, tier, sky; uniform vec3 c; varying vec2 v; float H( float n ) { return fract( sin( n * 91.7 ) * 4373.5 ); }
      void main() { vec2 p = v * vec2( asp, 1. ); float r = length( p ), a = atan( p.y, p.x ), top = step( 4.5, tier ); vec3 o = vec3( 0. ), k = mix( c, .62 + .38 * cos( 6.2832 * ( a / 6.2832 + T * .12 + vec3( 0., .33, .67 ) ) ), top );
        if ( hit < 0. ) { for ( float i = 0.; i < 3.; i ++ ) { float n = 34. + i * 23., g = ( a / 6.2832 + .5 ) * n, h = H( floor( g ) + i * 77. ), q = fract( h * 7. + T * ( .35 + h * .5 ) * ( 1. + lit * 1.6 ) ), d = ( 1. - q ) * 1.15 + .1; o += k * smoothstep( .5, .0, abs( fract( g ) - .5 ) * ( 1.6 + r * 3. ) ) * smoothstep( .16 + lit * .2, 0., abs( r - d ) ) * step( h, .25 + lit * .6 ) * q; }
          o += k * ( .1 + lit * .5 ) * exp( - r * ( 6. - lit * 2. ) ); }
        else { float w = max( 0., sin( a * 7. + T * .5 ) * .5 + sin( a * 12. - T * .7 ) * .5 ) + .6 * max( 0., sin( a * 19. + T * .3 ) ); o += k * w * ( .12 + tier * .07 ) * exp( - r * 1.5 ) * smoothstep( 0., .35, hit ) * ( 1. - sky * .45 ); o += k * exp( - r * 3.2 ) * ( .3 + tier * .05 ) * ( 1. - sky * .6 );
          for ( float i = 0.; i < 1. + tier; i ++ ) { float t = hit - i * .13; if ( t > 0. ) o += mix( k, vec3( 1. ), .35 ) * smoothstep( .035 + t * .05, 0., abs( r - t * ( 1.5 - i * .1 ) ) ) * max( 0., 1. - t * 1.1 ); } }
        vec3 b = mix( vec3( .012, .035, .06 ), c * .17, .35 + .65 * lit ) * ( 1.15 - r * .8 ); gl_FragColor = vec4( max( b, 0. ) * ( 1. - sky ) + o, 1. - sky ); }` }));
  back.frustumCulled = false; back.renderOrder = -5;
  const g = { c: u.c, lit: u.lit, T: u.T }, gem = new THREE.ShaderMaterial({ uniforms: g, vertexShader: `varying vec3 P, V; void main() { P = position; vec4 m = vec4( position, 1. );
      #ifdef USE_INSTANCING
        m = instanceMatrix * m;
      #endif
      m = modelViewMatrix * m; V = m.xyz; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform vec3 c; uniform float lit, T; varying vec3 P, V; void main() { vec3 n = normalize( cross( dFdx( V ), dFdy( V ) ) ); float f = max( 0., dot( n, normalize( vec3( - .4, .8, .5 ) ) ) ), rim = 1. - abs( dot( n, normalize( V ) ) );
      vec3 q = P * 3.1; float k = abs( sin( q.x + 1.7 * sin( q.y * 1.3 + 2. ) ) + sin( q.z * 1.2 + 1.5 * sin( q.x * 1.4 ) ) ), crack = smoothstep( .05 + lit * .3, 0., k ) * smoothstep( .15, .5, lit ); gl_FragColor = vec4( c * ( .22 + .6 * f + rim * .8 ) + vec3( pow4( f ) * .6 ) + mix( c, vec3( 1. ), .7 ) * crack * ( 1. + .4 * sin( T * 30. ) ) + lit * lit * .5, 1. ); }`.replace('pow4( f )', 'f * f * f * f') });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1), gem), bits = new THREE.InstancedMesh(octGeo, gem, 90); bits.frustumCulled = false; scene.add(back, core, bits);
  return { scene, cam, u, back, core, bits, m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3(), tint: new THREE.Color(), white: new THREE.Color(1, 1, 1) };
}
function startPull(got, done) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return done();
  const up = [...got].sort((a, b) => pullTier(a) - pullTier(b)), rare = up.filter(g => pullTier(g) > 2); audio(); photoJobs.length = 0;
  pull = { list: rare.length ? rare : up.slice(-1), best: up[up.length - 1], done, i: -1, t0: performance.now(), step: -1, held: [] }; $('pullName').textContent = ''; $('reveal').classList.add('open', 'pulling'); $('pullSkip').focus();
}
function pullNext(all) { // 다음 장면으로. all이면 바로 카드로
  const P = pull; if (P.i >= 0) dropHero(P); P.i++; P.t0 = performance.now(); $('pullName').textContent = '';
  if (all || P.i >= P.list.length) { P.held.forEach(h => h && freeGun(h)); pull = null; $('reveal').classList.remove('pulling'); return P.done(); }
  const { k, w, cd } = P.list[P.i], sk = SKINS[k - 1], T = pullTier(P.list[P.i]), G = TIERS[T], a = document.createElement('small'), b = document.createElement('b'), p = document.createElement('p'), el = $('pullName'); p.append(a, b); a.textContent = cd ? G.n : gradeOf(sk); b.textContent = cd ? CARDS[cd].n : sname(k, w); el.className = 't' + T + (cd ? ' wide' : ''); el.style.setProperty('--c', G.c);
  P.name = setTimeout(() => el.replaceChildren(...cd ? [cardEl(cd, 0, null, true)] : [], p), T > 2 && !cd ? EQ[T] * 700 : 150);
  play('crash', .5 + T * .08); play('finhit', .3 + T * .12, 0, { rate: 1.3 - T * .08 }); if (T > 1) [523, 784, 1046, 1568].slice(0, T).forEach((f, i) => setTimeout(() => pull === P && chime(f, .5), 120 + i * 90)); if (T > 2) play('reveal', .4 + T * .1, 0, { rate: 1.2 - T * .06 }); if (!cd && SND['x_' + sk.deco]) { bakeApex(sk.deco); setTimeout(() => pull === P && cry(k, .6, 0), EQ[T] * 700); }
}
function dropHero(P) { clearTimeout(P.name); if (P.dust) { stage.scene.remove(P.dust); P.dust.geometry.dispose(); P.dust.material.dispose(); P.dust = null; } if (P.spin) { stage.scene.remove(P.spin); P.spin = null; } }
function pullFrame() {
  const P = pull, s = stage || (stage = pullStage()), n = P.held.length; if (n < P.list.length && P.list[n].cd) { P.held.push(null); const C = CARDS[P.list[n].cd]; for (const a of C.b ? [C.a, C.a + '-b'] : [C.a]) new Image().src = BOOK.pic(a); } else if (n < P.list.length) { const g = P.list[n], sk = SKINS[g.k - 1]; P.held.push(bakeGun(g.w, g.k)); if (sk.t > 5) { apexBack(sk.deco); bakeApex(sk.deco); } else if (sk.t > 4) { APEX.warm(sk.deco); bakeApex(sk.deco); apexLive(sk.deco, 0, renderer.domElement.width, renderer.domElement.height); } else if (sk.t > 3) skyReady(sk.deco); } // 총은 결정이 차오르는 동안 한 장면에 하나씩 굽는다
  const T = pullTier(P.best), now = performance.now(), el = renderer.domElement, cv = $('pull'), W = el.width, H = el.height, x = cv.getContext('2d'); let t = (now - P.t0) / 1000; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  if (P.i < 0 ? t > PULL_UP[T] && P.held.length === P.list.length : t > PULL_SHOW[pullTier(P.list[P.i])]) { pullNext(); if (!pull) return; t = 0; }
  const { u, cam, core, bits } = s, tan = Math.tan(.209), asp = W / H; u.T.value = now / 1000 % 1000; u.asp.value = cam.aspect = asp; let flash = 0, bars = 0, shake = 0;
  if (P.i < 0) { // 차오르기
    const e = Math.min(1, t / PULL_UP[T]), at = Math.min(T, Math.floor(e * (T + 1))), G = TIERS[at], beat = e * (T + 1) - at; if (at !== P.step) { P.step = at; P.col = G.c; play('ready', .45 + at * .08, 0, { rate: .75 * 1.12 ** at }); }
    u.c.value.setStyle(P.col, THREE.LinearSRGBColorSpace); u.lit.value = e * e * (.35 + T * .13); u.hit.value = -1; u.tier.value = at; u.sky.value = 0; s.scene.background = null; P.n = 14 + T * 15;
    const k = (.35 + .65 * sm(e, 0, .2)) * (1 + .22 * Math.max(0, 1 - beat * 4) * (at > 0)) * (1 + e * e * .12); core.visible = true; core.scale.set(k * .8, k * 1.3, k * .8); core.rotation.set(0, now / 700 + e * e * 5, .12); shake = e ** 4 * (.02 + T * .018);
    cam.position.set(-15 + e * e * 3.2, .3, 0); flash = Math.max(0, .22 - beat * .9) * (at > 0);
  } else { // 총 보여 주기
    const g = P.list[P.i], sk = SKINS[g.k - 1], t1 = pullTier(g), G = TIERS[t1], held = P.held[P.i]; u.c.value.setStyle(G.c, THREE.LinearSRGBColorSpace); u.lit.value = 1; u.hit.value = t; u.tier.value = t1; if (t1 > 4) { u.tier.value = 4; u.c.value.setStyle(sk?.deco === 'moon' ? '#8fbcff' : '#ffae4a', THREE.LinearSRGBColorSpace); } core.visible = false; P.n = 24 + t1 * 13;
    if (g.cd) { u.sky.value = 0; s.scene.background = null; cam.position.set(-15, .3, 0); } // 배너는 그림이 화면 위에 따로 뜬다
    else { u.sky.value = t1 > 3 ? 1 : 0; s.scene.background = t1 > 5 ? apexBack(sk.deco) /* 시즌 총은 apexfin.js에 세계가 없다 */ : t1 > 4 ? apexLive(sk.deco, t, W, H) : t1 > 3 ? skyReady(sk.deco) : null; s.scene.backgroundIntensity = t1 > 4 ? .8 : 1;
    moveGun(held, g.k, now / 1000, g.w, gunMotion(g.w, t1, { k: g.k, show: 1, eq: Math.min(1, t / EQ[t1]) })); if (P.spin) s.scene.remove(P.spin); const [spin, len] = onStand(held, .5 + (1 - sm(t, 0, .9)) * 2.4 + Math.sin(t * .8) * .3 - t * .06); P.spin = spin; const d = Math.max(len / 2 / (tan * asp), 3.1 / tan / 2 * 1.25) * 1.58; spin.position.y = d * tan * .2; s.scene.add(spin); cam.position.set(-d * (.5 + .5 * sm(t, 0, .7) - Math.min(.1, t * .03)), 1.1, 0);
    if (FIN_DUST[sk.n]) { if (!P.dust) { P.dust = dustOf(sk, g.k, [0, 60, 90, 140, 200, 300, 300][t1], 3); P.dust.scale.setScalar(d * tan * .24); P.dust.position.set(1.2, -d * tan * .45, 0); s.scene.add(P.dust); } P.dust.material.uniforms.T.value = t; } }
    flash = Math.max(0, 1 - t / (.22 + t1 * .05)) ** 1.5; bars = t1 > 3 ? sm(t, 0, .4) : 0; shake += Math.max(0, .5 - t) * (.1 + t1 * .1);
  }
  for (let i = 0; i < 90; i++) { // 조각: 차오를 때 결정으로 모여들고, 깨지면 흩어진다
    const h = i * .618 % 1, j = i * .377 % 1; let r, a = i * 2.4, y = (j - .5) * 2, k = i < P.n ? .05 + h * .1 : 0; if (P.i < 0) { const e = Math.min(1, t / PULL_UP[T]); r = 1.5 + (1 - e * e) * (1 + h * 3); a += t * (1.4 + e * 3) + h * .6; y *= 1.6 * (1 - e * .5); k *= sm(e, h * .5, h * .5 + .2); } else { r = 1 + (1 - Math.exp(-2.5 * t)) * (3 + h * 9); y = y * r * .7 - t * t * .4; k *= 2.4 * Math.max(0, 1 - t / (.9 + j)); }
    bits.setMatrixAt(i, s.m.compose(s.p.set(Math.cos(a) * r, y, Math.sin(a) * r), s.q.setFromEuler(s.e.set(a, i + t * 5, t * 3)), s.s.set(k, k * 2.4, k))); } bits.instanceMatrix.needsUpdate = true;
  cam.position.y += Math.sin(now / 17) * shake; cam.position.z = Math.sin(now / 13) * shake; cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
  const bg = s.scene.background, rx = bg?.repeat.x; if (bg) bg.repeat.x = 1; renderer.setViewport(0, 0, W, H); renderer.render(s.scene, cam); if (bg) bg.repeat.x = rx; if (flash > .01 || bars || P.over !== false) x.clearRect(0, 0, W, H); P.over = flash > .01 || bars > 0;
  if (flash > .01) { x.globalAlpha = Math.min(.9, flash); x.fillStyle = '#' + s.tint.copy(u.c.value).lerp(s.white, .55).getHexString(THREE.LinearSRGBColorSpace); x.fillRect(0, 0, W, H); x.globalAlpha = 1; } if (bars) { x.fillStyle = '#000'; const h = H * .085 * bars; x.fillRect(0, 0, W, h); x.fillRect(0, H - h, W, h); }
}
$('pullSkip').onclick = e => { e.stopPropagation(); if (pull) pullNext(true); }; $('reveal').addEventListener('click', () => { if (pull && performance.now() - pull.t0 > 350 && pull.held.length === pull.list.length) pullNext(); });
$('draw1').onclick = () => draw(1); $('draw10').onclick = () => draw(10);
$('revealOk').onclick = () => { $('reveal').classList.remove('open'); };
