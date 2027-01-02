// ---- 스킬 ----
const ahead = d => ({ x: Math.round(me.x + Math.cos(yaw) * d), y: Math.round(me.y + Math.sin(yaw) * d) });
const aimPt = max => M.boxes ? aim3(max) : ahead(pitch < -0.05 ? Math.min(max, Math.max(60, eye() / Math.tan(-pitch))) : max); // 아래를 볼수록 가까이
function aim3(max) { // 층이 있는 맵: 바라보는 선이 닿는 곳과 그 층. 위층에서 난간 너머를 보면 아래층에, 아래에서 위층 바닥은 못 겨눈다
  const dx = Math.cos(yaw), dy = Math.sin(yaw), up = Math.tan(pitch); let t = max, side = 0;
  for (const r of WALLS) { const k = rayRect(me.x, me.y, dx, dy, r); if (k < t) { t = k; side = 16; } }
  for (const b of barriers()) { const k = barCut(me.x, me.y, eye(), dx, dy, up, b); if (k < t) { t = k; side = 16; } }
  for (const b of BOXES) { const k = rayBox(me.x, me.y, eye(), dx, dy, up, b), h = eye() + up * k; if (k < t) { t = k; side = Math.abs(h - b[5]) < .01 || Math.abs(h - b[4]) < .01 ? 0 : 16; } }
  for (let d = 12; d < t; d += 12) if (M.ground(me.x + dx * d, me.y + dy * d) > eye() + up * d) { t = d; side = 0; break; }
  t = Math.max(0, t - side); const x = Math.round(me.x + dx * t), y = Math.round(me.y + dy * t);
  return { x, y, z: Math.round(M.floor(x, y, Math.max(0, eye() + up * t - 10))) };
}
// 위치 핑: 바라보는 곳(벽이나 바닥에 닿는 자리)에 4초 동안 표시를 남긴다. 우리 팀에게만 보이고 2초에 한 번
// ---- 스킬 효과 (그림 파일 없이): 입자는 모두 합쳐 그리기 한 번, 나머지는 셰이더 네 개로 그려서 크롬북에서도 가볍다 ----
function cvTex(n, draw, rep) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
const radial = (stops) => (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); for (const [k, a] of stops) g.addColorStop(k, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0, 0, n, n); };
const glowTex = cvTex(64, radial([[0, 1], [0.2, 0.75], [0.5, 0.18], [1, 0]]));
// 승리 포즈(podium.js): 경기가 끝나면 이긴 팀이 시상대에 함께 선다. 끝난 뒤에 점수판과 최우수 선수가 나온다. S.win: [이긴 팀, 점수판까지 남은 ms]
const PODIUM = window.podiumKit({ THREE, makeModel, dropModel, legPose, pm, bakeParts, mat: heldMaterial, glowTex, tex: cvTex }); let podium = null, footV = new THREE.Vector3(); // podium: null 아직, false 끝남
function podiumNow(now) {
  if (S.ph !== 'over') { if (podium) podium.show.close(); podium = null; }
  else if (podium && now > podium.end) { podium.show.close(); podium = false; }
  else if (podium === null && !finNow && !SAGA) { // 마무리 장면이 남아 있으면 끝난 뒤에
    lastTick(now); // 결승점 느린 화면이 켜 둔 띠를 치운다. 시상대가 뜨면 frame()이 거기까지 가지 않는다
    const [t, ms] = S.win || [0, 0], left = ms - (now - leftAt), rows = S.roster.filter(o => o.t === t).sort((p, q) => q.k - p.k || q.as - p.as || p.d - q.d);
    podium = left > 1500 && rows.length ? { t: now, end: now + left, team: t, best: bestOf(), show: PODIUM.open(rows, COL[hue(t)], mapArt(S.map)) } : false;
  }
  document.body.classList.toggle('posing', !!podium); return podium;
}
function podiumFrame(now) {
  const { t, end, team, best, show } = podium, T = (now - t) / 1000, CW = hud.width, CH = hud.height, z = Math.max(.6, Math.min(CH / 760, CW / 1100)), mine = S.my?.t === team, pop = 1 + .6 * Math.max(0, 1 - T / .3) ** 2;
  renderer.setViewport(0, 0, renderer.domElement.width, renderer.domElement.height); show.draw(renderer, T, CW, CH, calmEye); ctx.clearRect(0, 0, CW, CH);
  const g = ctx.createLinearGradient(0, 0, 0, CH); g.addColorStop(0, 'rgba(3,16,27,.78)'); g.addColorStop(.32, 'rgba(3,16,27,0)'); g.addColorStop(.72, 'rgba(3,16,27,0)'); g.addColorStop(1, 'rgba(3,16,27,.8)'); ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
  const y = seeing() ? CH * .18 : 92 * z; text(inTag() || inBs() ? S.msg : (S.war ? teamName(team) : sideName(team)) + ' 승리', CW / 2, y, 58 * z * pop, mine ? '#ffd166' : COL[hue(team)], 'center', CW * .9); if (!seeing()) text(inBs() ? bossEnd() : inTag() ? modeOf()[0] : `${S.sc[team]} : ${S.sc[1 - team]}`, CW / 2, y + 38 * z, 28 * z, '#fff9ed'); // 관전 중에는 위쪽 띠에 점수가 있다
  ctx.globalAlpha = Math.min(1, Math.max(0, (T - 1.3) / .4)); // 카메라가 자리 잡은 뒤에 이름을 띄운다
  show.folk.forEach(({ o, foot }) => { footV.copy(foot).project(show.cam); const x = (footV.x + 1) * CW / 2, y = (1 - footV.y) * CH / 2 + 26 * z, w = CW * .15; text(o.n, x, y, 20 * z, o.id === myId ? '#ffd166' : '#ffffff', 'center', w); text(`${CHARS[o.c].name} · ${inBs() ? '피해 ' + (S.qk.dm[o.id] || 0).toLocaleString('ko-KR') : o.k + (inTag() ? '점' : '킬')}`, x, y + 21 * z, 15 * z, '#b9d7da', 'center', w); if (o.id === best?.id) text('★ 최우수 선수', x, y + 43 * z, 17 * z, '#ffd166', 'center', w * 1.2); });
  ctx.globalAlpha = 1; const dim = Math.max(1 - T / .3, 1 - (end - now) / 300); if (dim > 0) { ctx.fillStyle = `rgba(3,16,27,${Math.min(1, dim)})`; ctx.fillRect(0, 0, CW, CH); }
}
const ringTex = cvTex(128, radial([[0, 0], [0.62, 0], [0.86, 0.35], [0.95, 1], [1, 0]])); // 충격파: 가장자리만 밝은 고리
const runeTex = cvTex(256, (x, n) => { x.strokeStyle = '#fff'; x.translate(n / 2, n / 2); x.lineWidth = 3; x.globalAlpha = 0.9; x.beginPath(); x.arc(0, 0, n * 0.46, 0, 7); x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, n * 0.38, 0, 7); x.stroke(); // 장판 위에서 도는 문양
  for (let i = 0; i < 24; i++) { x.rotate(Math.PI / 12); x.fillStyle = '#fff'; x.fillRect(n * 0.39, -1.5, i % 3 ? 10 : 18, 3); }
  for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(n * 0.2, 0); x.lineTo(n * 0.37, 6); x.lineTo(n * 0.37, -6); x.closePath(); x.globalAlpha = 0.5; x.fill(); x.globalAlpha = 0.9; } });
const beamTex = cvTex(64, (x, n) => { let g = x.createLinearGradient(0, 0, n, 0); for (const [a, o] of [[0, 0], [.22, .16], [.4, .7], [.5, 1], [.6, .7], [.78, .16], [1, 0]]) g.addColorStop(a, `rgba(255,255,255,${o})`); x.fillStyle = g; x.fillRect(0, 0, n, n); x.globalCompositeOperation = 'destination-in'; g = x.createLinearGradient(0, 0, 0, n); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.7, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.fillStyle = g; x.fillRect(0, 0, n, n); }); // 빛기둥: 가운데가 밝고 위로 사라진다
const scanTex = cvTex(64, (x, n) => { const g = x.createLinearGradient(0, 0, 0, n); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = g; x.fillRect(0, 0, n, n); x.globalCompositeOperation = 'destination-out'; for (let y = 0; y < n; y += 4) { x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, y, n, 2); } }, true); // 돔과 빛기둥: 아래가 밝고 위로 사라지는 줄무늬
const energyTex = cvTex(128, (x, n) => { x.fillStyle = '#1d5c55'; x.fillRect(0, 0, n, n); x.strokeStyle = 'rgba(160,255,235,.55)'; x.lineWidth = 2; // 방벽: 육각 무늬 에너지 판
  const s = 16, h = s * Math.sqrt(3); for (let yy = -1; yy < n / h + 1; yy++) for (let xx = -1; xx < n / (s * 3) + 1; xx++) for (const [ox, oy] of [[0, 0], [s * 1.5, h / 2]]) { const cx = xx * s * 3 + ox, cy = yy * h + oy; x.beginPath(); for (let k = 0; k <= 6; k++) x.lineTo(cx + Math.cos(k * Math.PI / 3) * s, cy + Math.sin(k * Math.PI / 3) * s); x.stroke(); }
  x.fillStyle = 'rgba(190,255,240,.9)'; x.fillRect(0, 0, n, 4); x.fillRect(0, n - 4, n, 4); }, true);

// 입자: 네모 판을 VN개까지 그리기 한 번으로 그린다. 한 번 뿌리면 움직임은 모두 그래픽 카드가 계산하므로 입자가 떠 있는 동안 CPU는 쉬고, 떠 있는 것이 없으면 아예 그리지 않는다
const VN = 1200, HEX = {}, rgb = c => HEX[c] || (HEX[c] = new THREE.Color(c).convertLinearToSRGB().toArray());
const vnoise = (() => { const g = new Float32Array(4096); let s = 7; for (let i = 0; i < 4096; i++) g[i] = (s = s * 16807 % 2147483647) / 2147483647; const e = t => t * t * (3 - 2 * t);
  return (x, y, w) => { const xi = Math.floor(x), yi = Math.floor(y), u = e(x - xi), v = e(y - yi), at = (a, b) => g[((a % w + w) % w) + ((b % w + w) % w) * 64]; return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v; }; })();
const fbm = (x, y, w) => (vnoise(x, y, w) * 8 + vnoise(x * 2, y * 2, w * 2) * 4 + vnoise(x * 4, y * 4, w * 4) * 2 + vnoise(x * 8, y * 8, w * 8)) / 15;
function dataTex(n, f, wrap) { const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = f(x, y), i = (y * n + x) * 4; d[i] = Math.max(0, Math.min(255, v[0] * 255)); d[i + 1] = Math.max(0, Math.min(255, v[1] * 255)); d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; }
const fxNoise = dataTex(128, (x, y) => [(fbm(x / 32, y / 32, 4) - .5) * 1.5 + .5, (fbm(x / 16 + 9, y / 16 + 5, 8) - .5) * 1.5 + .5], true); // 사방으로 이어지는 잡음 두 겹
const RALLY = window.rallyKit(THREE, renderer, fxNoise);
// 입자 모양 16칸 한 장. 칸마다 [진하기, 뜨거운 정도(가운데 흰빛이나 밝은 면)]. x, y는 -1~1
const clip = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sstep = (a, b, v) => { v = clip((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const VXK = {
  glow: (x, y, d) => { const m = clip(1 - d); return [m * m, m ** 5]; },
  puff: (x, y, d) => { const n = fbm(x * 2 + 4, y * 2 + 4, 8), m = clip((1 - d) * 1.5 + (n - .5) * 2.1) * sstep(1, .7, d); return [m, clip(.5 + y * .28 + (n - fbm(x * 2 + 3.8, y * 2 + 4.35, 8)) * 3)]; },
  flame: (x, y, d) => { const n = fbm(x * 3 + 4, y * 1.6 + 2, 8), w = Math.hypot(x * (1.25 + Math.max(0, y) * 1.5) + (n - .5) * .7 * (y + 1), y * .82 + .12), m = clip((1 - w) * 1.6 + (n - .5) * 1.1) * sstep(1, .75, d); return [m, clip((.75 - Math.hypot(x * 1.8, y + .42)) * 1.5)]; },
  spark: (x, y) => { const m = clip(1 - Math.abs(y) / (.3 * (1 - Math.abs(x)) + .02)) * (1 - Math.abs(x)); return [clip(m * 1.6), m]; },
  star: (x, y, d) => { const a = Math.abs(x), b = Math.abs(y), m = clip(.05 / (a * (.35 + b * 2) + .012) * .3) + clip(.05 / (b * (.35 + a * 2) + .012) * .3); return [clip(m) * sstep(1, .15, d) + clip(1 - d * 2.4), clip(1 - d * 2)]; },
  shard: (x, y) => { const w = .34 * (1 - Math.max(0, Math.abs(y) - .35) / .6), m = sstep(0, .05, w - Math.abs(x)); return [m, x < w * -.2 ? .95 : x < w * .4 ? .6 : .3]; },
  plus: (x, y) => { const q = (a, b) => sstep(0, .08, .82 - Math.abs(a)) * sstep(0, .08, .28 - Math.abs(b)), m = Math.max(q(x, y), q(y, x)); return [m, Math.max(sstep(.3, 0, Math.abs(x)), sstep(.3, 0, Math.abs(y))) * .7]; },
  ring: (x, y, d) => { const m = clip(1 - Math.abs(d - .84) / .13); return [m * m, m ** 6]; },
  rock: (x, y, d) => { const a = Math.atan2(y, x), r = .62 + .14 * Math.sin(a * 3 + 1) + .1 * Math.sin(a * 5); return [sstep(0, .06, r - d), clip(.45 + (y - x) * .4 + (Math.sin(a * 3) > 0 ? .18 : 0))]; },
  zap: (x, y) => { const p = [0, .3, -.25, .35, -.2, .12, 0], t = (y + 1) * 3, i = Math.min(5, Math.floor(t)), c = p[i] + (p[i + 1] - p[i]) * (t - i), m = clip(1 - Math.abs(x - c) / .2) * sstep(1, .8, Math.abs(y)); return [m, m * m]; },
  hex: (x, y) => { const h = Math.max(Math.abs(x) * .866 + Math.abs(y) * .5, Math.abs(y)), m = clip(1 - Math.abs(h - .74) / .1); return [m + (h < .74 ? .22 : 0), m * .6]; },
  wind: (x, y, d) => { const a = Math.atan2(y, x), m = clip(1 - Math.abs(d - .72 - .1 * a / 3) / .09) * sstep(0, 1.4, a + 1.2) * sstep(2.9, 1.5, a); return [m, m * .5]; },
  clock: (x, y, d) => { const a = Math.atan2(y, x), tick = Math.abs(Math.sin(a * 6)) < .22 && d > .6 && d < .78, h = (Math.abs(x) < .05 && y > -.05 && y < .55) || (Math.abs(y) < .05 && x > -.05 && x < .4); const m = Math.max(clip(1 - Math.abs(d - .87) / .07), tick ? 1 : 0, h ? 1 : 0); return [m, m * .4]; },
  beam: (x, y) => { const m = clip(1 - Math.abs(y)); return [m ** 1.6, m ** 7]; },
  pixel: (x, y) => { const q = Math.max(Math.abs(x), Math.abs(y)), m = sstep(0, .06, .7 - q); return [m, q < .4 ? .9 : .2]; },
  petal: (x, y) => { const m = sstep(0, .08, .8 - Math.hypot(x * 2.1, y)); return [m, clip(.9 - Math.abs(x) * 5)]; }
};
const VXI = Object.fromEntries(Object.keys(VXK).map((k, i) => [k, i])), VXS = 96;
const vxTex = dataTex(VXS * 4, (px, py) => { const f = Object.values(VXK)[Math.floor(px / VXS) + Math.floor(py / VXS) * 4], x = ((px % VXS + .5) / VXS * 2 - 1) * 1.06, y = ((py % VXS + .5) / VXS * 2 - 1) * 1.06, d = Math.hypot(x, y); return Math.max(Math.abs(x), Math.abs(y)) > 1 && f !== VXK.beam ? [0, 0] : f(x, y, d); });
const FXBLEND = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, forceSinglePass: true }; // 빛과 연기를 같은 섞기로 그린다: 알파가 작을수록 빛처럼 더해진다
const VX = (() => {
  const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(VN * 24), 24), g = new THREE.InstancedBufferGeometry(); buf.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = VN;
  for (let i = 0; i < 6; i++) g.setAttribute('a' + i, new THREE.InterleavedBufferAttribute(buf, 4, i * 4));
  const m = new THREE.ShaderMaterial({ ...FXBLEND, uniforms: { map: { value: vxTex }, time: { value: 0 } },
    vertexShader: `attribute vec4 a0, a1, a2, a3, a4, a5; uniform float time; varying vec4 vC; varying vec4 vF; varying vec2 vU; varying float vH;
      void main() { float age = time - a0.w, k = age / a1.w; gl_Position = vec4( 2., 2., 2., 1. ); if ( k < 0. || k >= 1. ) return;
        float D = a2.w > .01 ? ( 1. - exp( - a2.w * age ) ) / a2.w : age, e = 1. - ( 1. - k ) * ( 1. - k ), size = mix( a2.x, a2.y, e ), al = a3.a * min( 1., k * 14. ) * ( 1. - k * k ); vec2 q = position.xy, o; vec4 mv; float wy = a0.y;
        if ( a5.y < 0. ) { vec3 A = ( viewMatrix * vec4( a0.xyz, 1. ) ).xyz, B = ( viewMatrix * vec4( a0.xyz + a1.xyz, 1. ) ).xyz; if ( A.z > -3. && B.z > -3. ) return; if ( A.z > -3. ) A = mix( A, B, ( A.z + 3. ) / ( A.z - B.z ) ); if ( B.z > -3. ) B = mix( B, A, ( B.z + 3. ) / ( B.z - A.z ) );
          vec2 dir = normalize( B.xy / - B.z - A.xy / - A.z + 1e-5 ); mv = vec4( mix( A, B, q.x * .5 + .5 ), 1. ); o = vec2( - dir.y, dir.x ) * q.y * size + dir * q.x * size * .3; wy += a1.y * ( q.x * .5 + .5 ); }
        else { vec3 p = a0.xyz + a1.xyz * D; p.y -= .5 * a2.z * age * age; if ( a2.z > 0. ) p.y = max( p.y, a4.y + size * .4 ); mv = viewMatrix * vec4( p, 1. ); wy = p.y;
          if ( a5.y > 0. ) { vec3 v = a1.xyz * exp( - a2.w * age ); v.y -= a2.z * age; vec3 w = mat3( viewMatrix ) * v; vec2 dir = normalize( w.xy + mv.xy / - mv.z * w.z + 1e-4 ); o = dir * q.x * size * ( 1. + a5.y * length( w.xy ) * .01 ) + vec2( - dir.y, dir.x ) * q.y * size; }
          else { float r = a4.z + a4.w * age, c = cos( r ), s = sin( r ); o = mat2( c, s, - s, c ) * q * size; } al *= smoothstep( 4., 8. + size * 2.4, - mv.z ); }
        mv.xy += o; gl_Position = projectionMatrix * mv; vC = vec4( a3.rgb, al ); vF = vec4( a5.z * k, a5.x, min( - mv.z * .001, 1. ), 0. ); vH = a5.w > 0. ? ( wy + dot( viewMatrix[ 1 ].xy, o ) - a4.y ) / a5.w : 1.;
        vU = ( vec2( mod( a4.x, 4. ), floor( a4.x / 4. + .01 ) ) + q * .49 + .5 ) * .25; }`,
    fragmentShader: `uniform sampler2D map; varying vec4 vC; varying vec4 vF; varying vec2 vU; varying float vH;
      void main() { vec2 t = texture2D( map, vU ).rg; float a = smoothstep( vF.x, vF.x + .4, t.r ) * vC.a * clamp( vH, 0., 1. ); if ( a < .004 ) discard;
        vec3 c = mix( mix( vC.rgb, min( vC.rgb * 1.1 + .5, 1. ), smoothstep( .1, .9, t.g * ( 1. - vF.x * .7 ) ) ), vC.rgb * ( .5 + .75 * t.g ), step( .9, vF.y ) ); gl_FragColor = vec4( c * a, a * vF.y ); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.visible = false; scene.add(mesh);
  const d = buf.array, clock = () => performance.now() / 1000; let head = 0, from = 0, base = clock(), end = 0;
  return { mesh, buf,
    put(...v) { const i = head * 24; d.set(v, i); d[i + 3] += clock() - base; end = Math.max(end, d[i + 3] + d[i + 7]); head = (head + 1) % VN; if (head === from) from = (head + 1) % VN; },
    flush() { const t = clock() - base; m.uniforms.time.value = t; mesh.visible = t < end; if (!mesh.visible) { base = clock(); end = 0; d.fill(0); from = head; return; } // 다 사라졌으면 시계를 0으로 되돌린다 (오래 켜 둬도 움직임이 떨리지 않게)
      if (from === head) return; if (from < head) buf.addUpdateRange(from * 24, (head - from) * 24); else { buf.addUpdateRange(from * 24, (VN - from) * 24); if (head) buf.addUpdateRange(0, head * 24); } from = head; buf.needsUpdate = true; },
    clear() { end = 0; }, live: () => { const t = clock() - base; let n = 0; for (let i = 0; i < VN; i++) if (d[i * 24 + 7] && t < d[i * 24 + 3] + d[i * 24 + 7]) n++; return n; } };
})();
// 입자 뿌리기: k = 모양(VXK), o = { x, y, h(높이), hr(높이 흩어짐), r(퍼지는 자리 반지름), edge(테두리에만), v(옆 속도), up([최소, 최대] 위 속도), life([최소, 최대]), s([처음 크기, 끝 크기]), c(색 목록), a(불투명도),
//   g(중력), dr(공기 저항), out(false면 아무 쪽으로나), w(0 = 빛, 1 = 물질), st(날아가는 쪽으로 늘어남), er(타들어 가듯 사라짐), spin, rot, dl(늦게 시작, 초) }
const SOLID = { puff: 1, rock: 1, shard: 1, petal: 1 }, ERODE = { puff: .75, flame: .8 };
let fill = 0; // 지금 떠 있는 입자가 화면을 몇 장 분량 덮는지(어림). 넘치면 큰 입자부터 뿌리지 않으므로 스킬이 한꺼번에 터져도 그리는 양에 끝이 있다
const roomy = (x, y, s, life) => { const a = Math.min(1.5, (s / Math.max(30, Math.hypot(x - camera.position.x, y - camera.position.z))) ** 2); if (a > .002 && fill > (leanEffects ? 1.4 : 3)) return false; fill += a * life / .7; return true; };
const few = n => { n *= leanEffects ? .5 : 1; return Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); }; // 느린 기기에서는 절반만
function emit(k, n, o) {
  const cs = o.c || ['#ffffff'], f = fl0(o.x, o.y), up = o.up || [0, 0], lf = o.life || [.5, .8], s = o.s || [6, 2], R = Math.random; n = few(n);
  for (let i = 0; i < n; i++) {
    const a = R() * 6.283, rr = (o.r || 0) * (o.edge ? 1 : Math.sqrt(R())), sp = (o.v || 0) * (.35 + R() * .65), L = lf[0] + R() * (lf[1] - lf[0]), va = o.out === false ? R() * 6.283 : a, z = .7 + R() * .6, [r, g, b] = rgb(cs[i % cs.length]);
    if (!roomy(o.x, o.y, Math.max(s[0], s[1]) * z, L)) continue;
    VX.put(o.x + Math.cos(a) * rr, f + (o.h || 0) + (o.hr || 0) * R(), o.y + Math.sin(a) * rr, (o.dl || 0) + (o.dlr || 0) * R(), Math.cos(va) * sp + (o.vx || 0), up[0] + R() * (up[1] - up[0]), Math.sin(va) * sp + (o.vy || 0), L,
      s[0] * z, s[1] * z, o.g || 0, o.dr || 0, r, g, b, o.a ?? 1, VXI[k], f, o.rot ?? (k === 'flame' ? (R() - .5) * .5 : R() * 6.283), (o.spin || 0) * (R() - .5) * 2, o.w ?? (SOLID[k] ? 1 : k === 'flame' ? .55 : .3), o.st || 0, o.er ?? (ERODE[k] || 0), o.g ? 0 : Math.max(s[0], s[1]) * .3);
  }
}
function beam(p, q, w, c, life, o = {}) { const [r, g, b] = rgb(c); VX.put(p[0], p[1], p[2], o.dl || 0, q[0] - p[0], q[1] - p[1], q[2] - p[2], life, w, o.w1 ?? w * .2, 0, 0, r, g, b, o.a ?? 1, VXI[o.k || 'beam'], 0, 0, 0, o.wt ?? .3, -1, 0, 0); } // 두 점 [x, 높이, y]를 잇는 빛줄기
function zigzag(p, q, w, c, life, o = {}) { // 번개: 꺾이며 가지를 치는 빛줄기
  const n = o.n || 7, L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), j = L / n * .45; let a = p;
  for (let i = 1; i <= n; i++) { const e = i < n ? j : 0, b = p.map((v, m) => v + (q[m] - v) * i / n + (Math.random() - .5) * 2 * e); beam(a, b, w * 3.2, c, life, { ...o, a: .45 }); beam(a, b, w, '#ffffff', life, o);
    if (o.fork && i < n && Math.random() < .55 && !leanEffects) { const t = b.map((v, m) => v + ((q[m] - p[m]) / n + (Math.random() - .5) * 2.6 * j * (m === 1 ? .6 : 1.4)) * 1.1); beam(b, t, w * 1.6, c, life * .8, { ...o, a: .7 }); } a = b; }
}
const fl0 = (x, y) => M ? M.floor(x, y) : 0;
let shake = 0;
// 매 장면 쓰는 임시 재질은 버리지 않고 돌려 쓴다 (버렸다 새로 만들면 그래픽 카드가 셰이더를 매 장면 다시 컴파일해서 크게 느려진다)
const POOL = {}, poolN = {}, pooled = (key, make) => { const a = POOL[key] || (POOL[key] = []), i = poolN[key] || 0; poolN[key] = i + 1; return a[i] || (a[i] = make()); };
// 한 장면만 쓰는 모형: 재질처럼 물체도 돌려 쓴다. 매 장면 새로 만들면 크롬북에서 메모리 정리 때문에 멈칫한다
const reMesh = (geo, mat) => { const m = pooled('mesh', () => new THREE.Mesh()); m.geometry = geo; m.material = mat; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0, 'XYZ'); m.scale.set(1, 1, 1); m.renderOrder = 0; m.visible = m.frustumCulled = true; m.name = ''; if (m.children.length) m.clear(); return m; };
const addM = (geo, tex, col, op) => { const mat = pooled(tex ? 'addT' : 'add', () => new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false })); /* 두 번에 나눠 그리면 three.js가 장면마다 셰이더를 다시 고른다. 빛깔이 하나라 한 번에 그려도 같은 그림이다 */ mat.map = tex; mat.blending = THREE.NormalBlending; mat.color.set(col ?? '#ffffff'); mat.opacity = op; return reMesh(geo, mat); };
const faceGeo = new THREE.PlaneGeometry(2, 2), beamGeo = new THREE.PlaneGeometry(2, 1).translate(0, .5, 0), flatGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), domeGeo = new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), colGeo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0), spikeGeo = new THREE.ConeGeometry(1, 1, 5).translate(0, 0.5, 0);
const rockGeo = new THREE.DodecahedronGeometry(1, 0);
const voidMat = new THREE.MeshBasicMaterial({ color: '#0d0618' }), weightMat = new THREE.MeshStandardMaterial({ color: '#3a3542', roughness: 0.45, metalness: 0.8, emissive: '#3b1a7a', emissiveIntensity: 0.4 });
const shieldMaterial = new THREE.MeshLambertMaterial({ map: energyTex, emissive: '#7fe8d4', emissiveMap: energyTex, emissiveIntensity: 0.7, transparent: true, opacity: 0.92 });
// 바닥 문양(FLR), 돔·기둥·불덩이(VOL), 방벽(WAL), 연막(SMK): 셰이더 네 개로 모든 스킬을 그린다. 값만 바꾸므로 새로 컴파일하지 않는다
const fxTime = { value: 0 }, fxMat = (vertexShader, fragmentShader, opt = FXBLEND) => () => new THREE.ShaderMaterial({ ...opt, uniforms: { time: fxTime, nz: { value: fxNoise }, map: { value: energyTex }, kind: { value: 0 }, k: { value: 0 }, op: { value: 1 }, c1: { value: new THREE.Vector3() }, c2: { value: new THREE.Vector3() }, sz: { value: new THREE.Vector3() } }, vertexShader, fragmentShader });
const FLRK = { burn: 0, ice: 1, slow: 2, heal: 3, ward: 4, grav: 5, shock: 6, crack: 7, warn: 8, scan: 9, clock: 10, dark: 11 };
const FXHEAD = `uniform sampler2D nz, map; uniform float time, kind, k, op; uniform vec3 c1, c2, sz;\n`;
const newFlr = fxMat('varying vec2 q; void main() { q = vec2( uv.x, 1. - uv.y ) * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', FXHEAD + `varying vec2 q;
  float line( float v, float w ) { float f = fwidth( v ); return 1. - smoothstep( w, w + f * 1.5, abs( v ) ); }
  void main() { float d = length( q ); if ( d > 1. ) discard; vec2 w = q * sz.x * ( kind < .5 ? .017 : .012 ); float n = texture2D( nz, w * .55 + time * vec2( .03, -.02 ) ).r, m = texture2D( nz, w * .9 - time * vec2( .02, .035 ) ).g, an = atan( q.y, q.x ), a = 0., g = .3; vec3 c = c1;
    float rim = smoothstep( .9, .975, d ) * smoothstep( 1., .985, d );
    if ( kind < .5 ) { float e = smoothstep( 1., .82, d + ( n - .5 ) * .3 ), f = smoothstep( .22, .95, n * m * 2.1 ); c = mix( vec3( .1, .03, .02 ), mix( c1, c2, f ), smoothstep( .05, .5, f ) ); a = e * ( .72 + .28 * f ); g = .95 - f * .5; c += c1 * rim * .8; a = max( a, rim * .8 ); }
    else if ( kind < 1.5 ) { float r = 1. - abs( texture2D( nz, w * .8 ).r * 2. - 1. ), s = 1. - abs( texture2D( nz, w * 1.7 + .3 ).g * 2. - 1. ), v = max( smoothstep( .9, .99, r ), smoothstep( .93, .99, s ) * .6 ), gl = smoothstep( .62, .7, fract( ( q.x + q.y ) * .7 - time * .12 ) ) * smoothstep( .8, .7, fract( ( q.x + q.y ) * .7 - time * .12 ) ); c = mix( c1, c2, v + gl * .35 ); a = smoothstep( 1., .9, d + ( n - .5 ) * .14 ) * ( .52 + v * .4 + gl * .2 ) + rim * .3; g = .75; }
    else if ( kind < 2.5 ) { float s = texture2D( nz, w * .45 + vec2( cos( time * .25 ), sin( time * .2 ) ) * .25 ).r * m * 2.4; c = mix( c1, c2, s ); a = ( .22 + .5 * smoothstep( .25, .9, s ) ) * smoothstep( 1., .8, d ) + rim * .85; g = .5; }
    else if ( kind < 3.5 ) { float p = fract( d * 2.5 - time * .7 ), w2 = smoothstep( .75, 1., p ) * smoothstep( 1., .5, d ); vec2 f = fract( q * 3.5 ) - .5; f = abs( f ); float pl = step( min( f.x, f.y ), .055 ) * step( max( f.x, f.y ), .19 ); c = mix( c1, c2, w2 * .6 + pl ); a = ( .2 + .4 * w2 + pl * .55 * ( .5 + .5 * sin( time * 2. + d * 5. ) ) ) * smoothstep( 1., .93, d ) + rim * .9; }
    else if ( kind < 4.5 ) { float ray = smoothstep( .75, 1., cos( an * 12. + time * .5 ) ), r1 = line( d - .8, .006 ) + line( d - .5, .006 ), t = line( cos( an * 3. + time * .3 ) * d - .4, .008 ) * step( d, .8 ) + line( cos( an * 3. + 3.1416 + time * .3 ) * d - .4, .008 ) * step( d, .8 ); c = mix( c1, c2, r1 * .5 ); a = .17 + .3 * ray * smoothstep( .5, .95, d ) + .7 * min( 1., r1 + t * .6 ) + rim; a *= smoothstep( 1., .99, d ); }
    else if ( kind < 5.5 ) { float s = sin( an * 4. + log( d + .02 ) * 6. + time * 4. ), v = smoothstep( .3, 1., s ) * smoothstep( .05, .4, d ) * smoothstep( 1., .6, d ); c = mix( mix( vec3( .05, .02, .12 ), c1, smoothstep( 0., .5, d ) ), c2, v * .5 ); a = .4 * smoothstep( 1., .7, d ) + v * .6 + rim * .8; g = .8 - v * .5; }
    else if ( kind < 6.5 ) { float r = d - .97, v = smoothstep( -.34, 0., r ) * smoothstep( .02, 0., r ), t = smoothstep( .2, .75, texture2D( nz, vec2( cos( an ), sin( an ) ) * .9 + d * .25 ).r + v * .4 ); c = mix( c1, c2, v * v ); a = v * v * t * ( 1. - k ); }
    else if ( kind < 7.5 ) { float r = 1. - abs( texture2D( nz, w * .42 + sz.y ).r * 2. - 1. ), cr = smoothstep( .86, .99, r ) * smoothstep( 1., .3, d ), b = smoothstep( 1., .15, d + ( n - .5 ) * .5 ), heat = max( 0., 1. - k * 1.8 ); c = mix( vec3( .035, .03, .03 ), mix( c1, c2, heat ), cr * heat ); a = b * .72 * ( 1. - smoothstep( .6, 1., k ) ); a = max( a, cr * heat * .95 ); g = 1. - cr * heat * .6; }
    else if ( kind < 8.5 ) { float s = step( d, k ), x = line( q.x, .006 ) + line( q.y, .006 ), t = smoothstep( .5, .6, cos( an * 8. + time * 3. ) ) * smoothstep( .8, .82, d ) * smoothstep( .9, .88, d ), p = line( d - k, .012 ); c = mix( c1, c2, p ); a = .12 + s * .22 + rim + t * .8 + p + x * .35 * smoothstep( .12, .2, d ); a *= .75 + .25 * sin( time * ( 8. + k * 26. ) ); }
    else if ( kind < 9.5 ) { float r = d - k, v = smoothstep( -.28, 0., r ) * step( r, 0. ), gr = max( line( fract( q.x * 7. ) - .5, .015 ), line( fract( q.y * 7. ) - .5, .015 ) ); c = mix( c1, c2, v * v * v ); a = ( v * .3 + v * v * v * v * .8 + gr * v * .7 ) * ( 1. - smoothstep( .7, 1., k ) ); }
    else if ( kind < 10.5 ) { float tk = step( .93, cos( an * 12. ) ) * step( .78, d ) * step( d, .88 ) + step( .985, cos( an * 60. ) ) * step( .84, d ) * step( d, .88 ), h1 = atan( sin( an - time * .5 ), cos( an - time * .5 ) ), h2 = atan( sin( an + time * 2.5 ), cos( an + time * 2.5 ) ), hd = step( abs( h1 * d ), .007 ) * smoothstep( .1, .3, d ) * step( d, .72 ) * .7 + step( abs( h2 * d ), .01 ) * smoothstep( .1, .25, d ) * step( d, .46 ) * .7; c = mix( c1, c2, hd ); a = .16 + .1 * smoothstep( 0., -1.2, h1 ) * step( h1, 0. ) + tk * .9 + hd + rim + line( d - .92, .004 ) + line( d - .3, .004 ) * .6; }
    else { a = smoothstep( 1., 0., d ) * .85; g = 1.; }
    a = min( a, 1. ) * op; gl_FragColor = vec4( c * a, a * g ); }`);
const VOLK = { dome: 0, col: 1, fire: 2, ice: 3 };
const newVol = fxMat(`varying vec3 vN, vV, vP; varying float vD; uniform float kind, k; void main() { vec4 mv = modelViewMatrix * vec4( position, 1. ); vD = length( mv.xyz ); vN = normalize( normalMatrix * normal ); vV = normalize( - mv.xyz ); vP = position; gl_Position = projectionMatrix * mv; }`, FXHEAD + `varying vec3 vN, vV, vP; varying float vD;
  void main() { float f = 1. - abs( dot( normalize( vN ), normalize( vV ) ) ), a = 0., g = .3, an = atan( vP.z, vP.x ) / 6.2832; vec3 c = c1;
    if ( kind < .5 ) { float n = texture2D( nz, vP.xz * .7 + vec2( vP.y * .6 - time * .15, time * .05 ) ).r, h = texture2D( map, vec2( vP.x + vP.z * .3, vP.y * 1.2 + vP.z * .5 ) * 1.6 ).g, b = smoothstep( .14, 0., vP.y ); c = mix( c1, c2, b * .7 + f * f * .3 ); a = f * f * .55 + smoothstep( .3, .6, h ) * .2 * ( .3 + f ) + b * .6 + n * .14; }
    else if ( kind < 1.5 ) { float n = texture2D( nz, vec2( vP.x + vP.z, vP.y * .35 - time * sz.z ) * vec2( .8, 1. ) ).r, m = texture2D( nz, vec2( vP.x - vP.z, vP.y * .2 - time * sz.z * 1.7 ) * 1.3 ).g, h = 1. - vP.y; c = mix( c1, c2, n * m * 1.6 ); a = ( 1. - f * .8 ) * h * ( .25 + 1.3 * smoothstep( .25, .8, n * m * 2.2 ) ) + smoothstep( .08, 0., vP.y ) * .5; }
    else if ( kind < 2.5 ) { float n = texture2D( nz, vP.xy * .55 + vP.z * .35 + time * .1 ).r, m = texture2D( nz, vP.zy * .9 - time * .25 ).g, v = n * .6 + m * .55, e = k * 1.05; a = smoothstep( e, e + .12, v ); if ( a < .01 ) discard; float h = smoothstep( e + .05, e + .5, v ) * ( 1. - k * .8 ); c = mix( c1 * ( 1. - k * .55 ), c2, h ); c = mix( c, vec3( .1, .07, .06 ), smoothstep( .35, .95, k + f * .25 ) ); g = .85; }
    else { float t = vP.y; float l = .5 + .5 * dot( normalize( vN ), vec3( .3, .7, .55 ) ), v = 1. - abs( texture2D( nz, vP.xy * .6 + vP.z ).r * 2. - 1. ); c = mix( c1 * .7, c2, l * .7 + t * .35 + smoothstep( .9, 1., v ) * .3 ); a = .72 + f * .28; g = .95; }
    a = min( a, 1. ) * op * ( .12 + .88 * smoothstep( 20., 130., vD ) ); gl_FragColor = vec4( c * a, a * g ); }`); // 코앞에서는 옅어져 눈을 가리지 않는다
const SOLIDM = { side: THREE.DoubleSide };
const newWal = fxMat('varying vec3 w; varying vec3 o; uniform vec3 sz; void main() { o = position; w = position * sz; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1. ); }', FXHEAD + `varying vec3 w, o;
  void main() { vec2 p = vec2( sz.x > sz.z ? w.x : w.z, w.y ); vec2 e = vec2( .5 * max( sz.x, sz.z ) - abs( p.x ), .5 * sz.y - abs( p.y ) ); float ed = min( e.x, e.y ), n = texture2D( nz, p * .012 ).r; vec3 c;
    if ( kind > 3.5 ) { vec2 q = vec2( p.x + k, p.y ); float hy = o.y + .5, v = texture2D( nz, q * vec2( .011, .005 ) - vec2( 0., time * .5 ) ).r * .6 + texture2D( nz, q * vec2( .026, .011 ) - vec2( time * .05, time * .85 ) ).g * .5; if ( hy > .62 + v * .55 ) discard;
      float t = v + ( 1. - hy ) * .55; c = mix( vec3( .34, .04, .01 ), c1, smoothstep( .45, .8, t ) ); c = mix( c, c2, smoothstep( .8, 1.15, t ) ); gl_FragColor = vec4( c, 1. ); return; }
    if ( kind < .5 ) { float h = texture2D( map, p * .022 ).g, s = smoothstep( .85, 1., sin( p.y * .06 - time * 2.2 ) ), m = texture2D( nz, p * .008 + vec2( 0., - time * .12 ) ).g; c = mix( c1 * ( .42 + m * .35 ), c2, smoothstep( .4, .75, h ) * ( .45 + s * .55 ) ); c = mix( c, c2, smoothstep( 5., 0., ed ) ); }
    else if ( kind > 1.5 ) { vec3 nn = abs( normalize( cross( dFdx( w ), dFdy( w ) ) ) ); p = nn.y > .7 ? w.xz : vec2( nn.x > nn.z ? w.z : w.x, w.y ); vec2 hs = nn.y > .7 ? sz.xz : vec2( nn.x > nn.z ? sz.z : sz.x, sz.y ); e = .5 * hs - abs( p ); ed = min( e.x, e.y ); float lit = nn.y > .7 ? 1.06 : nn.x > nn.z ? .84 : 1.;
      if ( kind < 2.5 ) { vec2 g = ( p + .5 * hs ) / ( hs / max( vec2( 1. ), floor( hs / 25. + .5 ) ) ), ce = floor( g ), f = fract( g ); bool odd = mod( ce.x + ce.y, 2. ) > .5; float dg = odd ? f.x - f.y : f.x + f.y - 1., t = fract( sin( dot( ce + step( 0., dg ) * .37, vec2( 12.98, 78.23 ) ) ) * 437.58 ), cr = min( min( abs( dg ) * .7, min( f.x, 1. - f.x ) ), min( f.y, 1. - f.y ) ) * 25.;
        c = mix( c1, c2, .25 + t * .75 ); c *= .8 + .2 * smoothstep( 0., 1.6, cr ); c = mix( c, vec3( .84, .2, .2 ), step( ed, 4. ) ); c = mix( c, vec3( .93, .8, .5 ), step( abs( ed - 5.2 ), .8 ) );
        float s = length( p - vec2( 0., .12 * sz.y ) ); if ( nn.y < .7 && hs.x > 40. ) { c = mix( c, vec3( .84, .2, .2 ), smoothstep( 15., 14.4, s ) ); c = mix( c, c2, smoothstep( .8, .3, abs( s - 11.5 ) ) + smoothstep( 5.2, 4.6, abs( p.x ) + abs( p.y - .12 * sz.y ) ) ); } }
      else { vec2 g = vec2( p.x + mod( floor( ( p.y + 50. ) / 25. ), 2. ) * 20., p.y + 50. ) / vec2( 40., 25. ), f = fract( g ), q = min( f, 1. - f ) * vec2( 40., 25. ); float sm = smoothstep( 0., 1.4, min( q.x, q.y ) ), rv = smoothstep( 1.7, 1.1, length( vec2( q.x - 4., mod( q.y, 6.25 ) - 3.1 ) ) ), hy = o.y + .5; c = mix( c1, c1 * 1.5 + .04, n * .7 + rv ) * ( .55 + .45 * sm ); c = mix( c, c2 * ( .72 + .28 * sm ), step( .5, hy ) * step( hy, .66 ) ); c = mix( c, vec3( .87, .66, .28 ), max( step( .95, hy ), max( smoothstep( .012, .006, abs( hy - .49 ) ), smoothstep( .012, .006, abs( hy - .67 ) ) ) ) );
        float fo = texture2D( nz, vec2( p.x * .014 + time * .05, hy * 1.4 - time * .22 ) ).r * .24 + .05 * sin( p.x * .11 + time * 2.4 ); c = mix( c, vec3( .3, .66, .9 ), smoothstep( .03, -.01, hy - fo - .06 ) * .85 ); c = mix( c, vec3( 1. ), smoothstep( .035, .0, abs( hy - fo - .06 ) ) ); }
      c *= lit; }
    else { float r = 1. - abs( texture2D( nz, p * .009 ).r * 2. - 1. ), q = 1. - abs( texture2D( nz, p * vec2( .021, .013 ) + .4 ).g * 2. - 1. ), fc = texture2D( nz, floor( ( p + vec2( p.y * .35, 0. ) ) / vec2( 26., 70. ) ) * .37 ).r; float dp = texture2D( nz, p * .006 + n * .12 ).g; c = mix( c1 * ( .5 + fc * .42 + dp * .35 ), c2, clamp( smoothstep( .94, 1., r ) * .55 + smoothstep( .96, 1., q ) * .35 + smoothstep( .55, .8, dp ) * .3 + smoothstep( 0., .5, o.y + n * .2 - .1 ) * .5 + smoothstep( -.3, -.5, o.y - n * .14 ) * .7 + smoothstep( 5., 0., ed ) * .5, 0., 1. ) ); }
    if ( k > .01 ) { float r = 1. - abs( texture2D( nz, p * .015 + .21 ).g * 2. - 1. ); c = mix( c * ( 1. - k * .35 ), vec3( 1., .55, .3 ), smoothstep( 1. - k * .16, 1., r ) ); }
    gl_FragColor = vec4( c, 1. ); }`, SOLIDM);
const newSmk = fxMat(`varying vec3 vP; varying float vE; uniform float time; uniform vec3 sz; void main() { vec3 p = position; vP = p; float l = sin( p.x * 6. + time * .5 + sz.x ) * sin( p.y * 5. - time * .3 ) * sin( p.z * 6. + sz.y ) * .5 + .5; p *= 1. + l * .07; vec4 mv = modelViewMatrix * vec4( p, 1. ); vE = abs( dot( normalize( normalMatrix * position ), normalize( mv.xyz ) ) ); gl_Position = projectionMatrix * mv; }`, FXHEAD + `varying vec3 vP; varying float vE;
  void main() { vec2 s = sz.xy * .1; float a = texture2D( nz, vP.xy * .62 + s + time * vec2( .012, -.01 ) ).r, b = texture2D( nz, vP.zy * .66 - s + time * vec2( -.014, -.012 ) ).r, n = mix( a, b, smoothstep( .3, .7, abs( vP.x ) ) ), m = texture2D( nz, vP.xz * .8 + vP.y * .6 + time * .015 ).g;
    float l = .42 + vP.y * .3 + ( smoothstep( .3, .75, n ) - .5 ) * .62 + ( m - .5 ) * .55; gl_FragColor = vec4( mix( c1, c2, clamp( l, 0., 1. ) ) + ( 1. - vE ) * .06, 1. ); }`, SOLIDM);
const waveGeo = new THREE.RingGeometry(.62, 1, 48).rotateX(-Math.PI / 2), puffGeo = new THREE.SphereGeometry(1, 30, 20), puffCap = new THREE.SphereGeometry(1, 30, 20),  ballGeo = new THREE.SphereGeometry(1, 20, 14), iceGeo = new THREE.ConeGeometry(1, 1, 5).translate(0, .5, 0).toNonIndexed(); iceGeo.computeVertexNormals(); { const p = puffCap.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * .02); } // 층이 있는 맵의 연막은 아래가 납작해서 아래층 천장으로 안 나온다
function fxMesh(geo, key, make, kind, c1, c2, op, k = 0, order = 1) { const m = reMesh(geo, pooled(key, make)), u = m.material.uniforms; u.kind.value = kind; u.op.value = op; u.k.value = k; u.c1.value.fromArray(rgb(c1)); u.c2.value.fromArray(rgb(c2)); m.renderOrder = order; dyn.add(m); return m; }
const disc = (kind, x, y, r, c1, c2, op, k, h = 1.2) => { const m = fxMesh(flatGeo, 'flr', newFlr, FLRK[kind], c1, c2, op, k); m.scale.setScalar(r); m.position.set(x, fl0(x, y) + h, y); m.material.uniforms.sz.value.set(r, (x * 7 + y) % 13, 0); return m; };
const vol = (kind, x, y, h, sx, sy, c1, c2, op, k, spd = .5) => { const m = fxMesh(kind === 'dome' ? domeGeo : kind === 'col' ? colGeo : kind === 'fire' ? ballGeo : iceGeo, 'vol', newVol, VOLK[kind], c1, c2, op, k, 4); m.scale.set(sx, sy, sx); m.position.set(x, fl0(x, y) + h, y); m.material.uniforms.sz.value.set(sx, sy, spd); return m; };
const fxWarm = () => { disc('dark', 0, 0, 1, '#000000', '#000000', 0, 0); vol('fire', 0, 0, 0, 1, 1, '#000000', '#000000', 0, 0); fxMesh(unitBox, 'wal', newWal, 0, '#000000', '#000000', 1); fxMesh(puffGeo, 'smk', newSmk, 0, '#000000', '#000000', 1); dyn.add(addM(flatGeo, runeTex, '#000000', 0), addM(flatGeo, handTex, '#000000', 0), addM(unitBox, null, '#000000', 0)); prop('wave', 0, 0, 0, 0, 1e-3, seaMat); prop('sheet', 0, 0, 0, 0, 1e-3, veilMat); dyn.add(new THREE.Mesh(unitBox, shieldMaterial)); VX.mesh.visible = true; for (const m of dyn.children) m.frustumCulled = false; }; // 경기 전에 셰이더를 미리 준비해 첫 스킬에서 멈칫하지 않게
