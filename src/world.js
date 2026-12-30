// ---- 세상이 바뀌는 판: 라운드마다 게임 전체가 블록 세상, 연필 그림, 네온 세상으로 통째로 바뀐다 (S.wd 1~3, 0은 원래 모습). 보이는 모습만 바뀌고 벽, 판정, 보이는 거리는 그대로다 ----
// 재질마다 셰이더를 새로 쓰지 않고, 모든 재질이 지나가는 three.js의 안개 조각에 세상의 그림을 끼워 둔다. 재질에 WORLD 값을 적었을 때만 들어가서 다른 모드의 셰이더는 그대로다
const WORLDS = [null, { n: '블록 세상', d: '모든 것이 네모난 블록으로 바뀌었습니다', c: '#8fe36b', fog: '#a9d4ff' }, { n: '연필 그림', d: '공책 속 그림이 되었습니다', c: '#fff6df', fog: '#efe9da' }, { n: '네온 세상', d: '불이 꺼지고 선만 빛납니다', c: '#c9a6ff', fog: '#0a0820' }];
{ const C = THREE.ShaderChunk, add = (k, s, first) => { C[k] = first ? s + C[k] : C[k] + s; };
  // WK: 0 맵의 평평한 면, 1 물건, 2 캐릭터, 3 총과 손, 4 하늘(윤곽 번호만). WT: 캐릭터의 색(편), WH: 네온 색, WB: 블록 한 칸, WC: 잔 무늬 한 칸
  add('fog_pars_vertex', `
#ifdef WORLD
  varying vec3 vWp, vWn; flat varying float vWi;
#endif
`);
  add('fog_vertex', `
#ifdef WORLD
  vWp = position; vWn = normal;
  #if WK == 3
    #define WQ .9
  #else
    #define WQ 1.9
  #endif
  { vec3 q = floor( normal * WQ + .5 ); float h = dot( q, vec3( 1., 3.1, 7.3 ) );
    #if WK == 0
      h += floor( dot( normal, position ) * .25 + .5 ) * .377;
    #elif defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
      h += dot( floor( vColor.rgb * 5. ), vec3( 2.3, 5.9, 9.7 ) );
    #endif
    #if WK == 2
      h = dot( floor( vColor.rgb * 4. ), vec3( 2.3, 5.9, 9.7 ) );
    #endif
    vWi = .1 + .8 * fract( h * .618034 ); }
#endif
`);
  add('fog_pars_fragment', `
#ifdef WORLD
  varying vec3 vWp, vWn; flat varying float vWi;
  float wHash( vec3 p ) { p = fract( p * vec3( .1031, .1030, .0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
  vec2 wUV() { vec3 n = abs( vWn ); return n.y > .7 ? vWp.xz : n.x > n.z ? vWp.zy : vWp.xy; }
  float wLine( float u, float w ) { float d = abs( fract( u - .5 ) - .5 ), f = fwidth( u ); return ( 1. - smoothstep( w, w + f * 1.5, d ) ) * min( 1., .5 / max( f, 1e-4 ) ) ; }
  float wHatch( vec2 u, vec2 dir, float px ) { // 멀어져도 화면에서 줄 간격이 비슷한 빗금. 면에 붙어 있어서 고개를 돌려도 미끄러지지 않는다
    float v = dot( u, dir ), f = max( fwidth( v ), 1e-5 ) * px, l = log2( f ), k = fract( l ), s = exp2( floor( l ) ); v += sin( dot( u, dir.yx ) / s * .37 ) * s * .3;
    vec2 q = abs( fract( vec2( v / s, v / s * .5 ) ) - .5 ) * 2.; q = smoothstep( .45, .95, q ); return mix( q.x, q.y, k ); }
#endif
`);
  C.map_fragment = `
#if defined( WORLD ) && WORLD == 1 && WK == 0
  diffuseColor *= texture2D( map, wUV() / ( 16. * WB ) );
#else
${C.map_fragment}
#endif
`;
  add('fog_fragment', `
#ifdef WORLD
  { vec3 c = gl_FragColor.rgb; float L = dot( c, vec3( .3, .59, .11 ) );
  #if WK == 4
    gl_FragColor.a = .985;
  #elif WORLD == 1
    #if WK == 0
      gl_FragColor.rgb = min( c * 1.12, 1. );
    #elif WK == 1
      gl_FragColor.rgb = c * ( .88 + .24 * wHash( floor( vWp / WC + vWn * .01 ) ) ) * 1.04;
    #endif
  #elif WORLD == 2
    vec2 u = wUV(); float d = 1. - L, ink, line = smoothstep( .05, .16, fwidth( L ) );
    #if WK < 2
      ink = .1 * d + .5 * smoothstep( .3, .85, d ) * wHatch( u, vec2( .7071, .7071 ), 7. ) + .42 * smoothstep( .58, .95, d ) * wHatch( u, vec2( -.6, .8 ), 6. );
      gl_FragColor.rgb = mix( vec3( .955, .935, .885 ), vec3( .2, .2, .235 ), min( ink + .6 * line, .85 ) );
    #else
      float g = L * .8 + .2; vec3 t = clamp( mix( vec3( L ), c, 1.5 ), 0., 1. );
      #if WK == 2
        t = mix( t, WT, .62 ) * ( .72 + .5 * L );
      #endif
      ink = .3 + .5 * wHatch( u, vec2( .7071, .7071 ), 6. ) + .25 * d;
      gl_FragColor.rgb = mix( vec3( .98, .965, .93 ), t, clamp( ink + .15, 0., 1. ) );
    #endif
    gl_FragColor.a = vWi;
  #else
    vec2 u = wUV();
    #if WK == 0
      vec2 q = u / ( WB * 1.5 ), f = fwidth( q ); float g = max( wLine( q.x, .012 ), wLine( q.y, .012 ) ), up = abs( vWn.y ) > .7 ? 0. : exp( - vWp.y / 26. );
      gl_FragColor.rgb = vec3( .022, .02, .055 ) + WH * ( .05 + .1 * L * L + .3 * up + .42 * g + .75 * ( 1. - abs( vWn.y ) ) * smoothstep( .05, .18, fwidth( L ) ) );
    #elif WK == 1
      gl_FragColor.rgb = vec3( .02, .02, .05 ) + mix( WH, c, .45 ) * ( .1 + .34 * L );
    #elif WK == 2
      gl_FragColor.rgb = WT * ( .34 + .75 * L ) + c * .16;
    #else
      gl_FragColor.rgb = vec3( .03, .02, .07 ) + c * c * .8 + vec3( .1, .32, .42 ) * L * .45;
    #endif
    gl_FragColor.a = vWi;
  #endif
  }
#endif
`, true);
  add('fog_fragment', `
#if defined( WORLD ) && WORLD > 1 && defined( USE_FOG )
  gl_FragColor.a = mix( gl_FragColor.a, .99, smoothstep( .1, .8, fogFactor ) );
#endif
`); }
const W_OK = new Set(['MeshBasicMaterial', 'MeshLambertMaterial', 'MeshStandardMaterial']), W_TEAM = ['1., .23, .16', '.13, .5, 1.'], W_HUE = { floor: '.1, .75, .8', wall: '.42, .3, 1.', house: '.1, .95, .62', crate: '.75, 1., .2', roof: '.3, .3, 1.', plank: '.6, .9, .3', x: '.35, .55, 1.' };
let world = 0, worldAt = -1e9, worldScan = 0, worldKey = '', worldWas = null; // world: 지금 그리는 세상, worldAt: 바뀐 때
const wdNow = () => S && S.wd && S.ph !== 'lobby' && S.ph !== 'over' ? S.wd : 0, blockSize = () => WALLH / Math.max(1, Math.round(WALLH / 33.4));
function dressMat(m, k, kind, side) { // 재질 하나에 세상의 옷을 입힌다. 셰이더는 재질마다 세상별로 한 번만 만든다
  if (!W_OK.has(m.type) || m.transparent) return;
  const d = m.userData, tag = d.wk; if ((d.wd || 0) === k && d.wKind === kind) return; d.wKind = kind;
  if (!('defs' in d)) { d.defs = m.defines; d.map0 = m.map; } d.wd = k;
  if (tag && m.map) m.map = k === 1 ? blockTex(tag) : d.map0;
  m.defines = k ? { ...d.defs, WORLD: k, WK: kind, WB: blockSize().toFixed(3), WC: kind === 1 ? '3.' : '.2', WH: `vec3( ${W_HUE[tag] || W_HUE.x} )`, WT: `vec3( ${W_TEAM[side || 0]} )` } : d.defs; m.needsUpdate = true;
}
function dressAll(root, k) { // root 아래의 모든 재질
  root.traverse(o => { if (o.material && o !== camera.userData.sky && !o.isSprite && !o.isPoints && !o.isLine) for (const m of [].concat(o.material)) { const b = o.isSkinnedMesh ? Math.max(bodyMat.indexOf(m), paleMat.indexOf(m)) : -1; dressMat(m, k, b >= 0 ? 2 : m.userData.wk ? 0 : m === heldMaterial || o.isSkinnedMesh || m.userData.u ? 3 : 1, b); } });
}
// 맵의 면마다 블록 무늬 한 장(16칸 x 16칸, 한 칸은 16점). 그림 파일 없이 점마다 색을 정한다
const blockTexs = {};
function blockTex(tag) {
  const th = THEME[curMap], rows = Math.max(1, Math.round(WALLH / 33.4)), key = tag + (tag === 'floor' ? th.out : tag === 'wall' ? th.wall[0] : tag === 'house' ? th.house[0] : '') + rows; if (blockTexs[key]) return blockTexs[key];
  const N = 256, a = new Uint8Array(N * N * 4), h = (x, y, s = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); }, wave = (x, y) => { const f = (i, j) => h((i + 4) % 4, (j + 4) % 4, 9), X = x / 4, Y = y / 4, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j; return (f(i, j) * (1 - u) + f(i + 1, j) * u) * (1 - v) + (f(i, j + 1) * (1 - u) + f(i + 1, j + 1) * u) * v; };
  const rough = (c, k) => (x, y, r) => c.map(v => v * (1 - k + 2 * k * Math.floor(r * 4) / 3)), edge = (x, y) => x === 0 || y === 0; // x, y: 블록 안의 점(왼쪽 아래가 0)
  const plank = c => (x, y, r, X) => { const row = y >> 2, cut = (row * 5 + X * 7) % 16; return c.map(v => v * (y % 4 === 0 || x === cut ? .62 : .86 + .22 * r + (row % 2) * .05)); };
  const brick = (c, m, h2 = 4) => (x, y, r) => { const row = Math.floor(y / h2), u = (x + (row % 2) * 4) % 8; return y % h2 === 0 || u === 0 ? m : c.map(v => v * (.84 + .24 * r)); };
  const B = { grass: rough([104, 178, 72], .2), dirt: rough([146, 104, 70], .18), stone: rough([150, 152, 156], .09), sand: rough([226, 208, 152], .07), path: rough([186, 156, 100], .13), leaf: rough([70, 146, 58], .32), plank: plank([196, 152, 92]), dark: plank([126, 86, 54]), red: brick([186, 88, 68], [204, 190, 178]), sbrick: brick([160, 163, 170], [104, 106, 114], 8), pale: brick([228, 214, 188], [178, 160, 136], 8), wool: rough([184, 66, 58], .08),
    cobble: (x, y, r, X, Y) => { let m = 9, n = 9, id = 0; for (let i = 0; i < 9; i++) { const px = (i % 3 + .2 + .6 * h(i, 1, 3)) * 5.33, py = ((i / 3 | 0) + .2 + .6 * h(i, 2, 4)) * 5.33; for (const ox of [-16, 0, 16]) for (const oy of [-16, 0, 16]) { const d = Math.hypot(x - px - ox, y - py - oy); if (d < m) { n = m; m = d; id = i; } else if (d < n) n = d; } } return n - m < .9 ? [84, 86, 92] : [136, 138, 144].map(v => v * (.84 + .3 * h(id, 5) + .08 * r)); },
    flower: (x, y, r) => { const f = [[4, 11, 0], [11, 5, 1], [12, 12, 2]].find(([a, b]) => Math.abs(x - a) + Math.abs(y - b) < 2); return f ? x === f[0] && y === f[1] ? [255, 226, 90] : [[250, 240, 240], [240, 92, 82], [120, 150, 250]][f[2]] : B.grass(x, y, r); },
    log: (x, y, r) => [112, 80, 50].map(v => v * (x % 4 === 0 ? .68 : .88 + .24 * r)), glass: (x, y) => x < 1 || y < 1 || x > 14 || y > 14 ? [234, 240, 246] : x === 8 || y === 8 ? [208, 224, 236] : (x + y) % 11 < 2 ? [214, 240, 255] : [118, 186, 226],
    turf: (x, y, r, X) => y > 11 - (h(x, X, 6) * 4 | 0) + 1 ? B.grass(x, y, r) : B.dirt(x, y, r), crate: (x, y, r) => x < 2 || y < 2 || x > 13 || y > 13 ? [128, 88, 48].map(v => v * (.9 + .2 * r)) : Math.abs(x - y) < 2 || Math.abs(15 - x - y) < 2 ? [150, 106, 60].map(v => v * (.9 + .2 * r)) : B.plank(x, y, r, 1), warn: (x, y, r) => (x + y) % 8 < 4 ? [238, 190, 60].map(v => v * (.9 + .15 * r)) : [58, 60, 70] };
  const pick = { floor: (X, Y) => { const v = wave(X, Y), r = h(X, Y, 2); return th.out === 'tree' ? v < .36 ? 'path' : r < .07 ? 'flower' : 'grass' : th.out === 'water' ? v < .4 ? 'stone' : 'sand' : v < .33 ? 'grass' : v < .42 ? 'dirt' : r < .2 ? 'cobble' : 'stone'; },
    wall: (X, Y) => Y % rows === rows - 1 ? 'turf' : th.wall[0] === 'brick' ? h(X, Y) < .12 ? 'cobble' : 'red' : th.wall[0] === 'hedge' ? 'leaf' : h(X, Y) < .16 ? 'cobble' : 'sbrick',
    house: (X, Y) => { const r = Y % rows; return r === 0 ? 'cobble' : X % 4 === 0 ? 'log' : r === rows - 1 ? 'dark' : X % 4 === 2 ? 'glass' : th.house[0] === 'plaster' ? 'pale' : 'plank'; },
    crate: (X, Y) => h(X, Y) < .08 ? 'warn' : 'crate', roof: (X, Y) => 'wool', plank: () => 'plank' }[tag] || (() => 'stone');
  for (let Y = 0; Y < 16; Y++) for (let X = 0; X < 16; X++) { const f = B[pick(X, Y)], lit = .95 + .1 * h(X, Y, 8); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const c = f(x, y, h(x + X * 16, y + Y * 16, 1), X, Y), k = ((Y * 16 + y) * N + X * 16 + x) * 4, e = edge(x, y) ? .86 : 1; for (let i = 0; i < 3; i++) a[k + i] = Math.min(255, c[i] * lit * e); a[k + 3] = 255; } }
  const t = new THREE.DataTexture(a, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return blockTexs[key] = t;
}
// 모형을 작은 블록으로 쌓아 다시 만든다. 뼈마다 따로 쌓아서 걷고 뛰는 움직임이 그대로다. 겉에서 보이는 면만 남긴다
const texPix = new WeakMap(), pixOf = t => { let p = texPix.get(t.image); if (!p) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(t.image, 0, 0, 128, 128); texPix.set(t.image, p = x.getImageData(0, 0, 128, 128).data); } return p; };
function voxels(geo, cell, map) {
  const A = geo.attributes, P = A.position, C = A.color, U = map && A.uv, I = geo.index, n = I ? I.count : P.count, bones = new Map(), pix = U && pixOf(map), v = [0, 1, 2].map(() => new THREE.Vector3()), at = [0, 0, 0], R = 512, id = (x, y, z) => (x + R) * 1048576 + (y + R) * 1024 + z + R;
  for (let i = 0; i < n; i += 3) {
    const q = [0, 1, 2].map(k => { const j = I ? I.getX(i + k) : i + k; v[k].fromBufferAttribute(P, j); return j; }), bone = A.skinIndex ? A.skinIndex.getX(q[0]) : 0, e = Math.max(v[0].distanceTo(v[1]), v[1].distanceTo(v[2]), v[2].distanceTo(v[0])), m = Math.min(60, Math.max(1, Math.ceil(e / cell * 1.6)));
    let B = bones.get(bone); if (!B) bones.set(bone, B = new Map()); const g = A.gloss ? A.gloss.getX(q[0]) : 0;
    for (let a = 0; a <= m; a++) for (let b = 0; b <= m - a; b++) { const w = [a / m, b / m, 1 - (a + b) / m]; for (let k = 0; k < 3; k++) at[k] = (w[0] * v[0].getComponent(k) + w[1] * v[1].getComponent(k) + w[2] * v[2].getComponent(k)) / cell;
      const f = at.map(Math.floor), key = id(...f), d = Math.hypot(at[0] - f[0] - .5, at[1] - f[1] - .5, at[2] - f[2] - .5), was = B.get(key); if (was && was.d <= d) continue;
      const mix3 = (T, k) => w[0] * T.getComponent(q[0], k) + w[1] * T.getComponent(q[1], k) + w[2] * T.getComponent(q[2], k); let c = C ? [0, 1, 2].map(k => mix3(C, k)) : [.7, .7, .7];
      if (pix && (!A.pat || A.pat.getX(q[0]) > .5)) { const wrap = z => ((z % 1) + 1) % 1, x = wrap(mix3(U, 0) * map.repeat.x) * 127 | 0, y = (1 - wrap(mix3(U, 1) * map.repeat.y)) * 127 | 0, o = (y * 128 + x) * 4; c = [0, 1, 2].map(k => (pix[o + k] / 255) ** 2.2); }
      B.set(key, { d, f, c, g }); } }
  const pos = [], nor = [], col = [], glo = [], skin = [], idx = [];
  for (const [bone, B] of bones) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const { f } of B.values()) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], f[k] - 1); hi[k] = Math.max(hi[k], f[k] + 1); }
    const out = new Set([id(...lo)]), todo = [lo]; while (todo.length) { const f = todo.pop(); for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const g = [...f]; g[k] += s; const key = id(...g); if (g[k] < lo[k] || g[k] > hi[k] || out.has(key) || B.has(key)) continue; out.add(key); todo.push(g); } } // 바깥 빈칸을 채워 나가 속의 빈칸과 가른다
    for (const { f, c, g } of B.values()) { const j = Math.sin(f[0] * 12.9 + f[1] * 78.2 + f[2] * 37.7) * 43758.5, t = .92 + .16 * (j - Math.floor(j));
      for (let k = 0; k < 3; k++) for (const s of [0, 1]) { const o = [...f]; o[k] += s ? 1 : -1; if (!out.has(id(...o))) continue; const b = pos.length / 3, u = (k + 1) % 3, w = (k + 2) % 3;
        for (const [du, dw] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const p = [0, 0, 0]; p[k] = f[k] + s; p[u] = f[u] + du; p[w] = f[w] + dw; pos.push(p[0] * cell, p[1] * cell, p[2] * cell); nor.push(k === 0 ? s * 2 - 1 : 0, k === 1 ? s * 2 - 1 : 0, k === 2 ? s * 2 - 1 : 0); col.push(c[0] * t, c[1] * t, c[2] * t); glo.push(g < 0 ? g : Math.min(g, .25)); skin.push(bone, 0, 0, 0); }
        idx.push(...s ? [b, b + 1, b + 2, b, b + 2, b + 3] : [b, b + 2, b + 1, b, b + 3, b + 2]); } } }
  const r = new THREE.BufferGeometry(); r.setIndex(idx); for (const [k, a, z] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['gloss', glo, 1]]) r.setAttribute(k, new THREE.Float32BufferAttribute(a, z)); if (A.skinIndex) r.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(skin, 4)); if (geo.boundingSphere) r.boundingSphere = geo.boundingSphere; return r;
}
const voxKit = kit => kit.vox ||= { near: voxels(kit.head ? kit.far : kit.mid, 2.2), far: voxels(kit.far, 3.2) }, voxGuns = {}, voxGun = (w, k) => castOf(k) ? null : voxGuns[w + k] ||= voxels(gunGeo(w, true, k), .8, k ? skinMat(k).map : null);
// 손에 든 총과 손: 조각마다 블록으로 바꿔 끼우고, 세상이 바뀌면 되돌린다. 제 셰이더로 움직이는 초월과 시즌 총은 원래 모습 그대로 든다
function blockHeld(held, on) {
  if (!held || !!held.userData.vox === on || held.userData.kit) return; held.userData.vox = on;
  held.traverse(o => { if (!o.isMesh || !o.material.isMeshBasicMaterial || o.material.transparent) return; const u = o.userData, mine = o.material === heldMaterial || o.isSkinnedMesh || o.material.userData.u;
    if (!on) { if (u.was) [o.geometry, o.material] = u.was; return; } if (!mine) return;
    u.was = [o.geometry, o.material]; u.box ||= voxels(o.geometry, o.isSkinnedMesh ? .24 : .2, o.material.userData.u ? o.material.map : null); o.geometry = u.box; if (o.material.userData.u) o.material = heldMaterial; });
}
// 세상마다 다른 하늘
const worldSkies = [], cloudBoxes = new THREE.Group(); cloudBoxes.visible = false; scene.add(cloudBoxes);
function worldSky(k) {
  if (worldSkies[k]) return worldSkies[k];
  const w = 2048, H2 = 1024, c = document.createElement('canvas'); const q = k === 1 ? 1 : 1.5; c.width = w * q; c.height = H2 * q; const x = c.getContext('2d'), r = i => { const v = Math.sin(i * 91.7 + k * 13.1) * 43758.5453; return v - Math.floor(v); }, mid = H2 / 2; x.scale(q, q); const g = x.createLinearGradient(0, 0, 0, mid);
  if (k === 1) { ['#3f8fe8', '#5aa6f2', '#78bbfa', '#93cbff', '#a9d4ff'].forEach((q, i) => { x.fillStyle = q; x.fillRect(0, i * mid / 5, w, H2); }); const S1 = 104, sx = w * .62, sy = mid * .6; x.fillStyle = '#fff3a8'; x.fillRect(sx - S1 * .75, sy - S1 * .75, S1 * 1.5, S1 * 1.5); x.fillStyle = '#fffbe0'; x.fillRect(sx - S1 / 2, sy - S1 / 2, S1, S1); }
  if (k === 2) { x.fillStyle = '#efe9da'; x.fillRect(0, 0, w, H2); x.strokeStyle = 'rgba(96,140,205,.5)'; x.lineWidth = 2; for (let y = 22; y < mid + 40; y += 30) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); } // 줄 공책
    const pen = (a, l) => { x.strokeStyle = `rgba(52,52,60,${a})`; x.lineWidth = l; x.lineCap = 'round'; }; for (let i = 0; i < 9; i++) { const cx = (i + .2 + r(i) * .5) * w / 9, cy = mid * (.5 + r(i + 30) * .28), s = 30 + r(i + 60) * 20; for (let j = 0; j < 2; j++) { pen(.7 - j * .3, 2); x.beginPath(); for (let q = 0; q <= 60; q++) { const a = q / 60 * 6.283, b = 1 + .2 * Math.abs(Math.sin(a * 3.5 + i)), X = cx + Math.cos(a) * s * 1.7 * b + (r(q + j * 70) - .5) * 2.4, Y = cy + Math.sin(a) * s * .7 * b + (r(q + j * 90 + 5) - .5) * 2.4; q ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); } pen(.32, 1.2); for (let q = 0; q < 9; q++) { x.beginPath(); x.moveTo(cx - s + q * s * .22, cy + s * .5); x.lineTo(cx - s * .7 + q * s * .22, cy + s * .12); x.stroke(); } }
    const sx = w * .6, sy = mid * .58; pen(.8, 2.2); for (let j = 0; j < 3; j++) { x.beginPath(); x.ellipse(sx + r(j) * 5, sy + r(j + 4) * 5, 52, 50, r(j) * 3, 0, 6.4); x.stroke(); } for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; x.beginPath(); x.moveTo(sx + Math.cos(a) * 68, sy + Math.sin(a) * 68); x.lineTo(sx + Math.cos(a + .04) * (i % 2 ? 98 : 118), sy + Math.sin(a + .04) * (i % 2 ? 98 : 118)); x.stroke(); } x.beginPath(); x.arc(sx - 17, sy - 9, 4, 0, 7); x.arc(sx + 17, sy - 9, 4, 0, 7); x.stroke(); x.beginPath(); x.arc(sx, sy + 2, 24, .3, 2.84); x.stroke(); } // 웃는 해
  if (k === 3) { g.addColorStop(0, '#04030f'); g.addColorStop(.6, '#130b3a'); g.addColorStop(.92, '#3a1470'); g.addColorStop(1, '#0a0820'); x.fillStyle = g; x.fillRect(0, 0, w, mid); x.fillStyle = '#0a0820'; x.fillRect(0, mid, w, mid); for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(${i % 3 ? '190,230,255' : '220,190,255'},${.3 + r(i) * .7})`; const s = i % 17 ? 2 : 4; x.fillRect(r(i + 500) * w, r(i + 900) * mid * .85, s, s); }
    const sx = w * .6, sy = mid * .66, R = 150, sg = x.createLinearGradient(0, sy - R, 0, sy + R); sg.addColorStop(0, '#fff08a'); sg.addColorStop(.5, '#4ff0d0'); sg.addColorStop(1, '#3f6bff'); const gl = x.createRadialGradient(sx, sy, R * .8, sx, sy, R * 2.1); gl.addColorStop(0, 'rgba(90,220,255,.5)'); gl.addColorStop(1, 'rgba(90,120,255,0)'); x.fillStyle = gl; x.fillRect(sx - R * 2.2, sy - R * 2.2, R * 4.4, R * 4.4); x.save(); x.beginPath(); x.arc(sx, sy, R, 0, 7); x.clip(); x.fillStyle = sg; x.fillRect(sx - R, sy - R, R * 2, R * 2); x.fillStyle = '#1a0f4a'; for (let i = 0; i < 7; i++) x.fillRect(sx - R, sy + 4 + i * 22, R * 2, 3 + i * 2.2); x.restore(); }
  const t = new THREE.CanvasTexture(c); if (k === 1) t.magFilter = THREE.NearestFilter; const m = mapSurface(t, false, THREE.BackSide); m.depthWrite = false; m.fog = false; m.defines = { WORLD: k, WK: 4 };
  if (k === 1) { const n = 46, box = new THREE.InstancedMesh(unitBox, mapSurface(new THREE.CanvasTexture((() => { const q = document.createElement('canvas'); q.width = q.height = 4; const y = q.getContext('2d'); y.fillStyle = '#ffffff'; y.fillRect(0, 0, 4, 4); return q; })())), n), M4 = new THREE.Matrix4(); let i = 0; for (let j = 0; i < n; j++) { const a = r(j + 7) * 6.283, d = 1500 + r(j + 70) * 3600, X = Math.cos(a) * d, Z = Math.sin(a) * d; for (let q = 0; q < 2 + (j % 3) && i < n; q++) box.setMatrixAt(i++, M4.makeScale(300 + 300 * r(j * 5 + q), 78, 200 + 240 * r(j * 7 + q)).setPosition(X + (q ? 190 * (r(j + q * 9) - .5) * 2 : 0), 1050 + (j % 4) * 90, Z + 170 * (r(j * 3 + q) - .5))); } box.frustumCulled = false; box.material.fog = false; box.material.color.set('#f4faff'); box.renderOrder = 16; cloudBoxes.add(box); } // 네모 구름
  return worldSkies[k] = { m, was: null };
}
function flatNormals(root) { root.traverse(o => { const g = o.geometry; if (!o.isMesh || !o.material.userData?.wk || !g || g.attributes.normal || o.isInstancedMesh) return; const p = g.attributes.position, n = new Float32Array(p.count * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); // 맵의 면은 정점 셋이 한 삼각형이다
  for (let i = 0; i + 2 < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c).normalize(); for (let k = 0; k < 3; k++) n.set([b.x, b.y, b.z], (i + k) * 3); } g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); }); }
let sky0 = null, pillar0 = false;
function setWorld(k) {
  const sky = camera.userData.sky; if (!world) { sky0 = sky.material; pillar0 = pillar.visible; } world = k;
  if (k) flatNormals(mapGroup); dressAll(scene, k); for (const h of heldCache.values()) { if (k !== 1) blockHeld(h, false); if (!h.parent) dressAll(h, k); } for (const m of [...bodyMat, ...paleMat]) dressMat(m, k, 2, Math.max(bodyMat.indexOf(m), paleMat.indexOf(m)));
  sky.material = k ? worldSky(k).m : sky0; cloudBoxes.visible = k === 1; pillar.visible = k ? false : pillar0; scene.fog.color.set(k ? WORLDS[k].fog : THEME[curMap].fog); worldKey = ''; document.body.dataset.world = k || '';
}
const worldFog = () => world ? WORLDS[world].fog : THEME[curMap].fog;
function worldStep(now) { // 그리기 바로 앞에서: 세상이 바뀌는 순간이면 지금 화면을 옛 모습으로 한 번 더 그려 베껴 두고 바꾼다
  let k = wdNow(); if (k && !world && now < lineEnd) k = 0; // 경기 시작 소개가 끝난 뒤에 바뀐다
  if (k !== world) { worldWas?.t?.dispose(); worldWas = null; worldAt = -1e9; if (k) { if (slowWindows < 2) { renderer.render(scene, camera); worldPost(now, true); snapGL(worldWas = {}); } worldAt = now; play('worldshift', .8); } setWorld(k); }
  if (!world) return;
  if (now > worldScan || vmKey !== worldKey) { worldScan = now + 250; worldKey = vmKey; dressAll(scene, world); }
  blockHeld(vm.children[0], world === 1); if (world === 1) { cloudBoxes.position.set(camera.position.x * .9 + now * .012 % 900, 0, camera.position.z * .9); }
}
// 다 그린 화면을 베껴서 한 번 더 손본다: 연필은 윤곽선과 종이결, 네온은 빛나는 윤곽. 면마다 다른 번호가 투명도 자리에 들어 있어 번호가 달라지는 곳이 윤곽이다
const grabs = {}; let postScene, postMat, wipeScene, wipeMat;
function snapGL(g) { const { width: w, height: h } = renderer.domElement; if (!g.t || g.t.image.width !== w || g.t.image.height !== h) { g.t?.dispose(); g.t = new THREE.FramebufferTexture(w, h); g.t.minFilter = g.t.magFilter = THREE.NearestFilter; g.t.generateMipmaps = false; } renderer.copyFramebufferToTexture(g.t); return g.t; }
const fullQuad = m => { const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); return s; }, QUAD_V = 'varying vec2 q; void main() { q = position.xy * .5 + .5; gl_Position = vec4( position.xy, 0., 1. ); }';
function worldPost(now, still) {
  if (world > 1) {
    if (!postMat) { postMat = [2, 3].map(k => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, defines: { WORLD_POST: k }, uniforms: { map: { value: null }, T: { value: 0 }, lean: { value: false } }, vertexShader: QUAD_V, fragmentShader: `varying vec2 q; uniform sampler2D map; uniform float T; uniform bool lean;
      float h( vec2 p ) { vec3 a = fract( p.xyx * .1031 ); a += dot( a, a.yzx + 33.33 ); return fract( ( a.x + a.y ) * a.z ); }
      vec4 at( ivec2 p ) { return texelFetch( map, clamp( p, ivec2( 0 ), textureSize( map, 0 ) - 1 ), 0 ); }
      float dif( float a, float b ) { return smoothstep( .02, .07, abs( a - b ) ) * step( max( a, b ), .993 ); } // 1은 연기나 글자처럼 위에 덮인 것이라 윤곽을 긋지 않는다
      void main() { ivec2 p = ivec2( gl_FragCoord.xy );
      #if WORLD_POST == 2
        vec2 w = gl_FragCoord.xy; ivec2 o = p + ivec2( floor( 1.6 * vec2( sin( w.y * .045 + T * 2.1 ) + sin( w.y * .013 + T ), sin( w.x * .05 + T * 1.7 ) + sin( w.x * .017 - T ) ) * .8 + .5 ) ); // 손으로 그린 것처럼 선이 조금 비뚤고, 1초에 여섯 번 다시 그린 듯 떨린다
        vec4 c = at( p ), n = at( o ); float a = at( o + ivec2( 1, 0 ) ).a, b = at( o + ivec2( 0, 1 ) ).a, d = at( o + ivec2( -1, 0 ) ).a, e = at( o + ivec2( 0, -1 ) ).a;
        float l = max( max( dif( n.a, a ), dif( n.a, b ) ), .75 * max( dif( n.a, d ), dif( n.a, e ) ) ); l *= .62 + .38 * h( floor( w / 2. ) );
        float hi = max( c.r, max( c.g, c.b ) ), ch = hi - min( c.r, min( c.g, c.b ) ); vec3 k = c.rgb - ( hi - c.rgb ) * smoothstep( .8, 1., hi ) * smoothstep( .1, .25, ch ) * 1.1; // 흰 종이 위의 밝은 빛 효과는 색을 짙게 해서 보이게 한다
        k *= .965 + .05 * h( w ) - .02 * h( floor( w / 3. ) );
        gl_FragColor = vec4( mix( k, vec3( .15, .15, .18 ), l * .86 ), 1. );
      #else
        vec4 c = at( p ); float s = 0., g = 0.; vec3 m = c.rgb;
        for ( int i = 0; i < 4; i++ ) { ivec2 d = i == 0 ? ivec2( 1, 0 ) : i == 1 ? ivec2( 0, 1 ) : i == 2 ? ivec2( -1, 0 ) : ivec2( 0, -1 ); vec4 a = at( p + d ), b = lean ? a : at( p + d * 3 + d.yx * 2 ); s = max( s, dif( c.a, a.a ) ); g += dif( c.a, b.a ); m = max( m, max( a.rgb, b.rgb ) ); }
        vec3 t = m / max( .06, max( m.r, max( m.g, m.b ) ) ); t = mix( vec3( dot( t, vec3( .33 ) ) ), t, 1.35 );
        gl_FragColor = vec4( c.rgb + clamp( t, 0., 1. ) * ( s * .85 + g * .085 ), 1. );
      #endif
      }` })); postScene = postMat.map(fullQuad); }
    const m = postMat[world - 2]; m.uniforms.map.value = snapGL(grabs); m.uniforms.lean.value = slowWindows > 1; m.uniforms.T.value = Math.floor(now / 1000 * 6 % 600) * 1.7; renderer.render(postScene[world - 2], camera);
  }
  const t = (now - worldAt) / 1000; if (still || t > 1.5 || !worldWas?.t) return;
  if (!wipeMat) { wipeMat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { map: { value: null }, k: { value: 0 }, kind: { value: 1 }, asp: { value: 1 } }, vertexShader: QUAD_V, fragmentShader: `varying vec2 q; uniform sampler2D map; uniform float k, kind, asp;
    float h( vec2 p ) { vec3 a = fract( p.xyx * .1031 ); a += dot( a, a.yzx + 33.33 ); return fract( ( a.x + a.y ) * a.z ); }
    void main() { vec2 u = q; vec4 c; float a; // 1 블록이 하나씩 뒤집히고, 2 연필로 칠하듯 지워지고, 3 빛줄이 훑고 지나간다
      if ( kind < 1.5 ) { vec2 g = vec2( 16. * asp, 16. ), b = floor( u * g ), f = fract( u * g ); float w = h( b ) * .45 + length( ( b + .5 ) / g - .5 ) * .7, t = clamp( ( k * 1.35 - w ) * 5., 0., 1. ); vec2 e = abs( f - .5 ) * 2.; a = step( max( e.x, e.y ), 1. - t ); c = texture2D( map, u ); c.rgb *= 1. + .6 * step( .001, t ) * step( .82 - t, max( e.x, e.y ) ); }
      else if ( kind < 2.5 ) { float s = ( u.x * asp + u.y ) * 9., row = floor( s ), along = fract( u.y * .5 - u.x * .5 * asp + .5 ), t = k * 1.5 - row / ( 9. * ( asp + 1. ) ) * .95 + ( h( vec2( floor( along * 260. ), row ) ) - .5 ) * .12; a = 1. - smoothstep( 0., .03, t * 2.2 - ( mod( row, 2. ) < .5 ? along : 1. - along ) ); c = texture2D( map, u ); }
      else { float y = 1. - u.y, e = k * 1.25 - y; a = step( e, 0. ); c = texture2D( map, u ); float l = exp( - abs( e ) * 46. ); c.rgb = mix( c.rgb, vec3( .4, .95, 1. ), l ); a = max( a, l ); }
      gl_FragColor = vec4( c.rgb, a ); }` }); wipeScene = fullQuad(wipeMat); }
  const u = wipeMat.uniforms, auto = renderer.autoClear; u.map.value = worldWas.t; u.k.value = t / 1.5; u.kind.value = world || 1; u.asp.value = renderer.domElement.width / renderer.domElement.height; renderer.autoClear = false; renderer.render(wipeScene, camera); renderer.autoClear = auto;
}
const worldTurn = () => !!(S?.wd && S.ph === 'prep' && (performance.now() < lineEnd || performance.now() - worldAt < 1800 || !world)); // 바뀌는 동안에는 상점을 열지 않는다
function worldHud(now, CW, CH) { // 바뀐 세상의 이름
  if (!world) return; const w = WORLDS[world], t = (now - worldAt) / 1000; if (t < .35 || t > 2.6) return;
  const k = Math.min(1, (t - .35) / .22), a = Math.min(1, k, (2.6 - t) / .35), y = CH * .4, s = Math.min(76, CW * .1) * (1 + .5 * (1 - k) ** 2); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(5,14,24,.74)'; ctx.fillRect(0, y - s * 1.05, CW, s * 1.95); text('이번 판은', CW / 2, y - s * .62, 18, '#dfe9ff'); text(w.n, CW / 2, y + s * .28, Math.round(s), w.c); text(w.d, CW / 2, y + s * .68, 18, '#dfe9ff', 'center', CW - 30); ctx.restore();
}
// 준비 시간에 하나씩: 세 세상의 셰이더와 블록 모형을 미리 만든다. 할 일이 있었으면 true
const worldHot = new Set(); let worldHotMap = null;
function warmWorld() {
  if (!S.wd) return false; if (worldHotMap !== mapGroup.userData) { worldHotMap = mapGroup.userData; for (const k of [1, 2, 3]) worldHot.delete(k); }
  for (const k of [1, 2, 3]) if (!worldHot.has(k) && k !== world) { worldHot.add(k); flatNormals(mapGroup); worldSky(k); renderer.initTexture(worldSky(k).m.map); dressAll(scene, k); renderer.compile(scene, camera); dressAll(scene, world); return true; }
  for (const b of Object.values(bakedModels)) if (!b.vox) { voxKit(b); return true; }
  for (const o of S.roster) if (o.t != null && GUNX[o.w]) { const k = SKINS[o.sk - 1] ? o.sk : 0; if (!voxGuns[o.w + k] && voxGun(o.w, k)) return true; }
  return false;
}
