// 역전 불꽃: 화면 아래 가장자리에서 타오르는 불. 규칙은 rules.js의 endRound(rally), 글자와 소리와 사람 둘레의 불꽃은 index.html의 rallyShow
window.rallyKit = (THREE, renderer, noise) => {
  const u = { nz: { value: noise }, T: { value: 0 }, k: { value: 0 }, w: { value: 1 } }, scene = new THREE.Scene(), cam = new THREE.Camera(); // 화면 아래 3분의 1에만 그린다: 조준점과 가운데는 가리지 않고, 느린 기기에서도 덮는 넓이가 작다
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, .66).translate(0, -.67, 0), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 p; void main() { p = uv; gl_Position = vec4( position.xy, 0., 1. ); }',
    fragmentShader: `uniform sampler2D nz; uniform float T, k, w; varying vec2 p;
      void main() { float s = abs( p.x * 2. - 1. ), tall = k * ( .34 + .62 * s * s * s ); vec2 q = vec2( p.x * w, p.y );
        float n = texture2D( nz, vec2( q.x * .55, q.y * .3 - T * .42 ) ).r, m = texture2D( nz, vec2( q.x * 1.3 + n * .12, q.y * .5 - T * .8 ) ).g;
        float h = tall * ( .35 + n * .75 + m * .55 ) - p.y, a = smoothstep( 0., .16, h ) * min( 1., k * 1.6 ), core = smoothstep( .12, .5, h + ( m - .5 ) * .3 );
        vec3 c = mix( vec3( .86, .16, .03 ), vec3( 1., .52, .08 ), smoothstep( .02, .26, h ) ); c = mix( c, vec3( 1., .88, .5 ), core ); gl_FragColor = vec4( c * a, a * .55 ); }` })); m.frustumCulled = false; scene.add(m);
  return { draw(k, T, W, H) { u.k.value = k; u.T.value = T; u.w.value = W / H; const auto = renderer.autoClear; renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = auto; } }; // k: 0이면 안 보이고 1이면 가장 높다
};
