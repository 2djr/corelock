// 시즌 5 등급 지정사수소총 "황제의 왼손". 오르도가 왕좌에서 떼어 낸 돌 왼손이 총열을 움켜쥐고 있다. 소매와 왕좌가 몸통과 개머리가 되고, 손바닥 위에 땅속 백성의 도시가 선다
// 처치할 때마다 손가락이 하나씩 펴진다: 0 꽉 쥔 주먹 / 1 엄지, 손목 위의 등불 / 2 검지, 총열을 따라 오르는 계단 / 3 중지, 총열을 넘는 다리와 집 / 4 약지, 쌍둥이 탑의 성문 / 5 다 펴진 손과 도시, 떠오르는 등불
// 모양은 ordohandmesh.js(조각은 docs/skins/ordohand의 파이썬으로 구움). 정점마다 fe = [그늘, 창가의 빛, 차례(창문이 켜지는 순서, 천은 .5), -], pv.x = 부품 번호 + 다음 부품으로 섞는 정도(손가락 마디)
// 겉면 번호: 1 흰 대리석, 2 검은 대리석, 3 청동, 4 금, 5 불빛, 6 도시의 돌, 7 지붕, 8 어두운 속
RELIEF.ordohand = { apex: 1, edge: 1, pivot: 1, w: 1, h: 1, hi: [], lo: [] };
// 총과 마무리(ordohandfin.js)가 함께 쓰는 몸: 구운 모양 풀기, 손가락 뼈
window.ordohandBody = THREE => {
  const raw = (s, T) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
  const build = lo => { const out = []; for (const [m, [n, p, o, r, w, f]] of Object.entries(window.ordohandMesh[lo ? 'lo' : 'hi'])) { const P = raw(p, Int16Array), O = raw(o, Int8Array), R = raw(r, Uint8Array), W = raw(w, Uint16Array), g = new THREE.BufferGeometry(), A = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3).fill(1), fe: new Float32Array(n * 4), pv: new Float32Array(n * 4), uv: new Float32Array(n * 2) };
    for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { A.position[i * 3 + j] = P[i * 3 + j] / 4600 - (j === 2 ? 3 : 0); A.fe[i * 4 + j] = R[i * 3 + j] / 255; } let x = O[i * 2] / 127, y = O[i * 2 + 1] / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)]; const l = Math.hypot(x, y, z); A.normal.set([x / l, y / l, z / l], i * 3); A.pv[i * 4] = W[i] / 1000; }
    for (const k in A) g.setAttribute(k, new THREE.BufferAttribute(A[k], A[k].length / n)); g.setIndex(new THREE.BufferAttribute(raw(f, Uint16Array), 1)); g.userData.uv = 1; out.push([+m, g]); } return out; };
  const V3 = (...a) => new THREE.Vector3(...a), M4 = () => new THREE.Matrix4(), mix = (a, b, t) => a + (b - a) * t, sm = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, FIST = [[1.15, 1.25, .75], [1.12, 1.25, .75], [1.12, 1.25, .75], [1.12, 1.25, .75], [.55, .75, .55]], OPEN = [[.1, 0, 0], [.1, 0, 0], [.1, 0, 0], [.1, 0, 0], [-.1, -.1, -.1]];
  const about = (p, a, t) => M4().makeTranslation(...p).multiply(M4().makeRotationAxis(V3(...a), t)).multiply(M4().makeTranslation(-p[0], -p[1], -p[2]));
  // o: 다섯 손가락(검지, 중지, 약지, 새끼, 엄지)이 펴진 정도 0~1, more(손가락, 마디): 더 굽히는 만큼, put(부품 번호, 자리)
  const bones = (o, more, put) => window.ordohandMesh.chain.forEach(({ J, A }, f) => { const b = 1 + f * 7; let m = M4(); put(b, M4()); for (let k = 0; k < 3; k++) { const a = mix(FIST[f][k], OPEN[f][k], k ? sm(o[f], 0, .85) : o[f]) + more(f, k); put(b + 1 + k * 2, m.clone().multiply(about(J[k], A, a / 2))); m = m.clone().multiply(about(J[k], A, a)); put(b + 2 + k * 2, m); } });
  return { build, bones, about };
};
window.ordohand = (THREE, H) => {
  const TAU = Math.PI * 2, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, sm = (x, a, b) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, hump = (x, a, b, c, d) => sm(x, a, b) * (1 - sm(x, c, d)), over = (x, a, b) => { const t = cl((x - a) / (b - a)) - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t; }, rnd = i => { const q = Math.sin(i * 127.1 + 11.7) * 43758.5; return q - Math.floor(q); }, V3 = (...a) => new THREE.Vector3(...a), H1 = H.fx, INS = 7.4;
  // AX 총열의 축 높이, FRONT 총구, PALM 손바닥 가운데. 부품: 0 몸, 1~35 손가락(하나에 일곱: 가만히, 첫 마디의 반, 첫 마디, ...), 그 뒤는 손바닥 위의 것들과 움직이는 부품
  const AX = .9, FRONT = -9.25, PALM = [.06, .62, -4.75], NP = 51, [LAMP, STAIR, BRIDGE, GATE, TOWN] = [36, 37, 38, 39, 40], [MAG, BOLT, TRIG] = [48, 49, 50], ORDER = [4, 0, 1, 2, 3]; // ORDER: 펴지는 차례(엄지, 검지, 중지, 약지, 새끼)
  const { build, bones, about } = window.ordohandBody(THREE);
  // ---- 모양 ----
  const mats = {}, matOf = m => mats[m] ||= Object.assign(new THREE.MeshLambertMaterial(), { userData: { gloss: m === 5 ? -1 : .4, pat: m } }), cache = {};
  const gun = (w, cast, k, detail, { part }) => { for (const [m, g] of cache[detail < 2] ||= build(detail < 2)) part(g, matOf(m), 0, 0, 0); };

  // ---- 겉면 셰이더 ----
  const FIRE = 'vec3( 1.0, 0.50, 0.13 )', GILT = 'vec3( 0.92, 0.63, 0.27 )';
  const main = `
          vec3 n = normalize( vN ), v = normalize( - vP ); if ( dot( n, v ) < 0.0 ) n = - n;
          float m = floor( vPat + 0.5 ), ao = vA.x, near = vA.y * mix( city, 1.0, step( 35.5, vW ) ), seed = vA.z; vec3 s = normalize( ( viewMatrix * vec4( sunDir, 0.0 ) ).xyz ), up = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz, col, T = vec3( 0.0 ), F = vec3( 0.045 ), glowing = vec3( 0.0 );
          float rough = 0.5, wink = 0.90 + 0.10 * sin( skinTime * 5.0 + seed * 40.0 + vC.z * 7.0 );
          if ( m == 5.0 ) { float on = smoothstep( seed * 1.8, seed * 1.8 + 0.12, lit ); if ( vW > 47.5 && vW < 48.5 ) on = mag; float core = 0.55 + 0.45 * max( dot( n, v ), 0.0 ); col = mix( vec3( 0.022, 0.018, 0.016 ), mix( ${FIRE}, vec3( 1.0, 0.72, 0.30 ), core * 0.5 ) * ( 0.55 + 0.45 * core ) * wink, on ) + ${FIRE} * flash * 0.5 * on; }
          else {
            vec3 w3 = pow( abs( normalize( vO ) ), vec3( 8.0 ) ); w3 /= w3.x + w3.y + w3.z; float sc = m == 2.0 ? 0.42 : m < 2.0 ? ( seed > 0.2 ? 0.36 : 0.23 ) : 0.55;
            vec3 dv = w3.x > max( w3.y, w3.z ) ? vC.zyx : w3.y > w3.z ? vC.zxy : vC, d1 = dFdx( vC ), d2 = dFdy( vC ), tx = texture2D( map, vC.zy * sc ).rgb * w3.x + texture2D( map, vC.zx * sc + 0.31 ).rgb * w3.y + texture2D( map, vC.xy * sc + 0.67 ).rgb * w3.z;
            vec2 g1 = ( w3.x > max( w3.y, w3.z ) ? d1.zy : w3.y > w3.z ? d1.zx : d1.xy ) * 1.3, g2 = ( w3.x > max( w3.y, w3.z ) ? d2.zy : w3.y > w3.z ? d2.zx : d2.xy ) * 1.3; vec3 fine = textureGrad( map, dv.xy * 1.3 + 0.2, g1, g2 ).rgb; // 가까이서 보이는 잔결
            float cr = 0.0, coat = 0.0, spill = 0.0, bump = 0.0, fresh = 1.0;
            if ( m <= 2.0 ) { // 대리석: 금으로 이어 붙인 금. 불빛은 소매에서 손끝으로 번진다
              float w = m == 2.0 ? 0.20 : seed > 0.2 ? 0.22 : 0.27, e = fwidth( tx.g ) + 0.004; cr = ( 1.0 - smoothstep( w - e, w + e, tx.g ) ) * ( 1.0 - smoothstep( 0.18, 0.55, e ) ); if ( seed > 0.2 ) cr *= smoothstep( 0.52, 0.60, texture2D( map, vC.zy * 0.11 + 0.4 ).b ); spill = exp( - max( tx.g - w, 0.0 ) * 9.0 ) * ( seed > 0.2 ? 0.25 : 1.0 );
              T = m == 2.0 ? mix( vec3( 0.016, 0.018, 0.022 ), vec3( 0.10, 0.105, 0.115 ), smoothstep( 0.62, 0.30, tx.r ) ) : mix( vec3( 0.060, 0.048, 0.040 ), vec3( 0.475, 0.408, 0.312 ), smoothstep( 0.10, 0.84, tx.r ) ) * mix( 0.80, 1.05, smoothstep( 0.2, 0.75, fine.r ) ); T *= 0.94 + 0.12 * tx.b; T *= 1.0 - 0.45 * ( 1.0 - smoothstep( w, w + 0.10, tx.g ) ) * ( 1.0 - cr ); /* 금 줄 옆의 가는 그늘 */ coat = 1.0 - cr; rough = m == 2.0 ? 0.16 + 0.10 * fine.b : 0.24 + 0.12 * fine.b;
              if ( m == 1.0 ) { T *= mix( vec3( 0.42, 0.32, 0.23 ), vec3( 1.0 ), smoothstep( 0.05, 0.75, ao ) ); T = mix( T, T * vec3( 1.10, 0.86, 0.68 ), 0.35 * ( 1.0 - ao ) ); } // 오래된 때는 파인 곳에 앉는다
              F = mix( vec3( 0.05 ), ${GILT}, cr ); T = mix( T, vec3( 0.10, 0.058, 0.018 ), cr ); rough = mix( rough, 0.22 + 0.14 * fine.b, cr ); bump = ( min( tx.g, 0.34 ) * 0.9 + tx.b * 0.03 ) * ( 1.0 - smoothstep( 0.03, 0.12, e ) ); rough = mix( rough, 0.55, cr * smoothstep( 0.02, 0.10, e ) );
              float run = 0.5 + 0.5 * sin( vC.z * 2.6 + vC.y * 1.7 + skinTime * 1.9 ), arm = exp( - abs( vC.z + 4.1 ) * mix( 1.5, 0.28, reach ) ), hand = vW > 0.5 && vW < 35.5 ? mix( 0.25, 1.0, vF ) : 1.0; run = run * run; float fire = glow * arm * hand * ( 0.45 + 0.75 * run ) + flash;
              glowing = ${FIRE} * ( cr * fire * 1.25 + spill * fire * ( T * 1.1 + 0.02 ) ) + vec3( 1.0, 0.82, 0.45 ) * cr * run * fire * 0.45; }
            else if ( m == 3.0 ) { float wear = smoothstep( 0.15, 0.95, 0.75 * ao + 0.25 * fine.b ); F = mix( vec3( 0.13, 0.082, 0.050 ), vec3( 0.40, 0.255, 0.145 ), wear ); T = mix( vec3( 0.012, 0.010, 0.009 ), vec3( 0.034, 0.021, 0.013 ), wear ); rough = 0.36 - 0.08 * wear + 0.10 * ( fine.b - 0.5 ); /* 손때로 닳아 매끈한 청동 */ }
            else if ( m == 4.0 ) { F = ${GILT} * ( 0.72 + 0.4 * tx.b ); T = vec3( 0.06, 0.032, 0.008 ); rough = 0.30 + 0.14 * tx.b; }
            else if ( m == 6.0 ) { vec2 q = ( abs( normalize( vO ) ).x > 0.6 ? vC.zy : vC.xy ) * vec2( 15.0, 21.0 ); q.x += 0.5 * floor( q.y ); vec2 j = abs( fract( q ) - 0.5 ); float blk = fract( sin( dot( floor( q ), vec2( 12.9, 78.2 ) ) ) * 4375.5 ), px = fwidth( q.y ), gap = smoothstep( 0.42, 0.49, max( j.x, j.y ) ) * smoothstep( 0.55, 0.15, px ) * ( 1.0 - step( 0.6, abs( normalize( vO ).y ) ) ); T = mix( vec3( 0.13, 0.108, 0.085 ), vec3( 0.36, 0.31, 0.24 ), tx.r * 0.7 + blk * 0.30 ) * ( 1.0 - 0.40 * gap ); rough = 0.62; bump = - gap * 0.10 - 1.0; }
            else if ( m == 7.0 ) { float row = fract( vC.y * 26.0 ), px = fwidth( vC.y * 26.0 ); T = mix( vec3( 0.040, 0.046, 0.060 ), vec3( 0.105, 0.115, 0.14 ), tx.b * 0.8 + 0.2 * tx.r ) * mix( 0.6 + 0.55 * row, 0.9, smoothstep( 0.2, 0.7, px ) ); rough = 0.42; }
            else { T = vec3( 0.006 ); rough = 0.7; }
            if ( bump != 0.0 ) { float hx = dFdx( bump ), hy = dFdy( bump ); vec3 px = dFdx( vP ), py = dFdy( vP ), r1 = cross( py, n ), r2 = cross( n, px ); float det = dot( px, r1 ); n = normalize( mix( normalize( abs( det ) * n - sign( det ) * ( hx * r1 + hy * r2 ) * 0.045 ), n, cr ) ); }
            vec3 fw = fwidth( n ); rough = min( 1.0, rough + min( 0.35, 0.4 * ( fw.x + fw.y + fw.z ) ) ); float nl = max( dot( n, s ), 0.0 ), nv = max( dot( n, v ), 0.03 ), hu = dot( n, up ), g = 1.0 - rough, fr = pow( 1.0 - nv, 5.0 ) * g, metal = smoothstep( 0.1, 0.25, F.r ), occ = mix( 0.20, 1.0, ao );
            vec3 wr = ( vec4( reflect( - v, n ), 0.0 ) * viewMatrix ).xyz; float hs = pow( max( dot( n, normalize( s + v ) ), 0.0 ), exp2( 1.0 + 8.0 * g ) ) * min( 0.25 + 2.4 * g * g, 1.3 );
            vec3 sky = around( wr, max( rough, 0.35 ) ), e = room( wr, rough ) * mix( 0.8, 1.5, metal ) + sky * 0.5, fres = F + ( max( vec3( g ), F ) - F ) * fr; float wrap = m < 2.0 ? 0.25 : 0.0, li = 0.27 + 0.20 * hu + 1.05 * max( ( dot( n, s ) + wrap ) / ( 1.0 + wrap ), 0.0 );
            col = T * ( li + 0.30 * sky ) * mix( vec3( 1.0 ), vec3( 1.0, 0.93, 0.84 ), 0.5 ) * occ + ( e + vec3( 1.0, 0.95, 0.86 ) * hs * step( 0.001, nl ) + 0.02 ) * fres * occ * mix( 1.0, occ, 0.6 );
            col += coat * ( 1.0 - smoothstep( 0.08, 0.45, fw.x + fw.y + fw.z ) ) * ( 0.030 + 0.22 * pow( 1.0 - nv, 5.0 ) ) * ( room( wr, 0.22 ) + vec3( 1.0, 0.96, 0.88 ) * pow( max( dot( n, normalize( s + v ) ), 0.0 ), 260.0 ) * 9.0 * step( 0.001, nl ) ) * occ; // 갈고 닦은 돌의 맑은 윤
            col += glowing + ${FIRE} * near * near * on2( seed ) * ( T * 2.4 + F * 0.4 * metal + 0.01 ) * wink; // 켜진 창문이 비춘 돌
            col += ( T * 1.6 + 0.02 ) * ${FIRE} * ember * exp( - dot( vC - vec3( 0.0, 1.0, - 5.6 ), vC - vec3( 0.0, 1.0, - 5.6 ) ) * 1.6 ) * 3.0; } // 쥔 주먹 속의 불빛
          float sw = ( vZ - surge ) * 1.2; col += ${FIRE} * exp( - sw * sw ) * ( m <= 2.0 ? 0.55 : 0.35 ) * ( 0.35 + ( m <= 2.0 ? 1.0 - smoothstep( 0.2, 0.5, texture2D( map, vC.zy * 0.3 ).g ) : 0.3 ) );
          col = max( col, 0.0 ); col = mix( col, 1.0 - exp( - col * 1.5 ), smoothstep( 0.72, 1.5, max( col.r, max( col.g, col.b ) ) ) );
          diffuseColor.rgb = pow( min( col, vec3( 1.0 ) ), vec3( 0.4545 ) );`;
  const VARY = 'varying vec3 vC, vO, vA; varying float vW, vF; ';
  const vertex = s => s.replace('attribute float gloss,', `attribute vec4 fe, pv; uniform mat4 part[ ${NP} ]; uniform float open5[ 5 ]; ${VARY} attribute float gloss,`).replace('vN = transformedNormal;', 'vN = normalMatrix * turned;').replace('vZ = position.z;', 'vZ = position.z; vC = position; vO = normal; vA = fe.xyz; vW = pv.x;').replace('#include <begin_vertex>', `#include <begin_vertex>
        int id = int( pv.x + 0.0005 ); float tw = pv.x - float( id ); mat4 PM = part[ id ]; if ( id < 36 && tw > 0.002 ) PM = PM * ( 1.0 - tw ) + part[ id + 1 ] * tw; vF = id > 0 && id < 36 ? open5[ ( id - 1 ) / 7 ] : 1.0; transformed = ( PM * vec4( transformed, 1.0 ) ).xyz; vec3 turned = mat3( PM ) * normal;`);
  const fragment = s => s.replace('uniform vec3 sunDir, glowCol;', `${VARY} uniform float glow, reach, lit, city, flash, ember, mag; uniform vec3 sunDir, glowCol;`).replace('void main() {', `vec3 room( vec3 d, float r ) { vec3 e = textureLod( relief, vec2( atan( d.z, d.x ) * 0.159155 + 0.5, acos( clamp( d.y, - 1.0, 1.0 ) ) * 0.31831 ), r * 6.0 ).rgb; return e * e * 8.0; } float on2( float q ) { return smoothstep( 0.0, 1.2, lit ); }\n void main() {`);
  // 가만히 있을 때의 값. 매 장면 여기서 시작하므로 언제 끊어도 제 모습으로 돌아온다. glow 금 간 줄의 빛, reach 그 빛이 소매에서 번진 거리, lit 창문이 켜진 정도(0~2), city 손바닥에 비친 도시의 불빛, flash 번쩍임, ember 주먹 속의 불빛, mag 등불 탄창
  const CALM = { glow: 1, reach: 1, lit: 2, city: 1, flash: 0, ember: 0, mag: 1 };
  const uniforms = () => ({ ...Object.fromEntries(Object.entries(CALM).map(([k, value]) => [k, { value }])), open5: { value: [1, 1, 1, 1, 1] }, part: { value: Array.from({ length: NP }, () => new THREE.Matrix4()) } });
  const rest = u => { for (const k in CALM) u[k].value = CALM[k]; for (const m of u.part.value) m.identity(); };
  // f킬의 모습
  const along = (L, f) => { const i = Math.min(4, Math.max(0, Math.floor(f))); return mix(L[i], L[i + 1], f - i); };
  const looks = f => ({ glow: along([.55, .65, .75, .85, 1, 1.2], f), reach: along([.35, .5, .62, .72, .88, 1], f), lit: 2, city: along([0, .5, .7, .9, 1, 1], f), flash: 0, ember: 0, mag: 1 });
  const parts = f => ({ fing: [1, 2, 3, 4, 5].map(i => sm(f, i - .95, i - .1)), up: [1, 2, 3, 4, 5].map(i => sm(f, i - .75, i) * (i > 4 ? 1 : 1 - sm(f, i, i + .45))) });
  const EVO = (from, to) => to <= from ? 0 : to > 4 ? 2.1 : Math.min(1.6, .9 + .3 * (to - from)), E0 = new THREE.Euler(), M4 = () => new THREE.Matrix4();
  const mat4 = (at, [x = 0, y = 0, z = 0, a = 0, b = 0, c = 0, k = 1]) => M4().compose(V3(at[0] + x, at[1] + y, at[2] + z), new THREE.Quaternion().setFromEuler(E0.set(a, b, c)), V3(k, k, k)).multiply(M4().makeTranslation(-at[0], -at[1], -at[2]));
  const MUZ = [0, AX, FRONT];
  function evolve(from, to, t) {
    const len = EVO(from, to), z = { u: looks(to), p: parts(to), mat: {}, n: to }; if (!(t < len)) return z; const a = cl(t / (len - .15)), f = mix(from, to, sm(a, .08, .95)); z.u = looks(f); z.p = parts(f); z.wt = t; z.lift = hump(t, .02, .25, .5, 1.05);
    z.u.flash = .55 * hump(t, .05, .28, .34, .9); z.u.ember = 1.2 * hump(t, 0, .18, .3, .8); z.u.lit = mix(.0, 2, sm(a, .55, 1)); z.p.quake = hump(t, .05, .15, .5, .95); z.dust = [t - .18, 26 + to * 8]; if (to > 4) z.sky = [t - .9, 60];
    return z;
  }
  // 부품의 자리
  function place(z, t, ads) { const P = z.p, put = (id, v) => { z.mat[id] ||= v; }, q = P.quake || 0; z.open = P.fing.map(v => v);
    const o = [0, 1, 2, 3, 4].map(f => P.fing[ORDER.indexOf(f)]); bones(o, () => 0, put); // 돌이라 움직이지 않는다(재혁). 손가락은 킬 단계가 바뀔 때만 펴진다
    // 손바닥 위의 것들은 바닥(손바닥)에서 솟고 다시 가라앉는다
    const rise = (id, r, lean = 0) => put(id, r < .004 ? M4().makeScale(0, 0, 0) : M4().makeTranslation(q * .012 * Math.sin(t * 70 + id), .5 - .25 * (1 - Math.min(1, r)), 0).multiply(M4().makeRotationZ(lean)).multiply(M4().makeTranslation(PALM[0], 0, PALM[2])).multiply(M4().makeScale(mix(.72, 1, Math.min(1, r)), r, mix(.72, 1, Math.min(1, r)))).multiply(M4().makeTranslation(-PALM[0], -.5, -PALM[2])));
    P.up.forEach((r, i) => { if (i < 4) rise(LAMP + i, r); else for (let c = 0; c < 8; c++) rise(TOWN + c, r > .999 ? 1 : over(r, c * .075, .45 + c * .075) * (r > c * .075 ? 1 : 0)); });
  }
  let last = null;
  // 돌계단의 길: 개머리에서 손바닥까지 총을 감아 오른다. k 0~1
  const wind = (k, n) => { const W = TAU * (n > 2 ? 2.5 : 1.5), b = (1 - k) * W, a = Math.PI / 2 - b, R = 1 + .04 * n, g = b => b + .8 * (1 - Math.cos(b)); return V3(-Math.cos(a) * 1.45 * R, .42 + Math.sin(a) * 1.0 * R + .25 * sm(k, .85, 1), -4.1 + 6.2 * g(b) / g(W)); };
  // 별자리: 펴진 왼손. 별 자리와 잇는 줄
  const STAR = [[-.55, 0], [.55, 0], [-.82, .9], [.86, .8], [-.62, 1.7], [-.15, 1.86], [.32, 1.76], [.76, 1.5], [-.76, 2.45], [-.86, 3.15], [-.17, 2.72], [-.18, 3.5], [.42, 2.54], [.5, 3.24], [.98, 2.08], [1.14, 2.6], [-1.28, 1.36], [-1.7, 1.92], [0, .95]], LINE = [[0, 1], [0, 2], [1, 3], [2, 4], [3, 7], [2, 16], [16, 17], [4, 5], [5, 6], [6, 7], [4, 8], [8, 9], [5, 10], [10, 11], [6, 12], [12, 13], [7, 14], [14, 15]];
  const seat = (i, n) => { const S = mix(.90, 1.38, n / 5), b = i < 19 ? STAR[i] : (([p, q], r) => [mix(STAR[p][0], STAR[q][0], r), mix(STAR[p][1], STAR[q][1], r)])(LINE[i % 18], .2 + .6 * rnd(i)); return V3(1.5, 1.95 + .12 * n + b[1] * S, -4.55 + b[0] * S); };
  const LAMPS = n => 46 + n * 42, SEATS = n => 19 + n * 7, inCity = i => V3(PALM[0] + (rnd(i) - .5) * 1.1, 1.1 + .5 * rnd(i + 50), PALM[2] + (rnd(i + 90) - .5) * 1.2);
  // 둘러보기에서 등불 하나의 자리와 크기, 별빛
  const lampAt = (i, n, T) => { const r = rnd(i + 7), r2 = rnd(i + 171), born = 3.05 + 1.05 * i / LAMPS(n) + .12 * r, a = T - born; if (a < 0) return null; const c = inCity(i), g = i * 2.4 + a * (1.5 + .8 * r), up = 1 - Math.exp(-a * 1.5), R = (.35 + 1.5 * r) * up, p = V3(c.x + Math.cos(g) * R * .8, c.y + up * (1.2 + 2.6 * r2) + .1 * a, c.z + Math.sin(g) * R * 1.25), star = i < SEATS(n), u = sm(T, 4.05 + .35 * r, 4.75 + .3 * r);
    if (star) p.lerp(seat(i, n), u); else p.lerp(V3(.8 + 5 * rnd(i + 31), 1.7 + (3 + .4 * n) * rnd(i + 13), -4.2 + (r - .5) * (7 + 2.4 * n)), u); p.y += .05 * Math.sin(T * 2 + i); const v = sm(T, 5.45 + .30 * r2, 5.98 + .16 * r); if (v > 0) { const q = V3(PALM[0], 1.05, PALM[2]), h = q.clone().sub(p); p.addScaledVector(h, v * v); p.x += Math.sin(v * Math.PI) * h.z * .25; p.z -= Math.sin(v * Math.PI) * h.x * .25; } return { p, s: sm(a, 0, .25) * (1 - sm(v, .9, 1)), u: star ? u : 0, v }; };
  // 둘러보기 7.4초: 돌 손의 금에서 빛이 샌다 → 옆으로 돌며 손바닥 위의 것이 다시 솟는다 → 돌계단이 총을 감고 등불을 든 백성이 오른다 → 등불이 떠오른다 → 왼손의 별자리 → 별이 손안으로 쏟아진다 → 앞을 본다. 킬이 많을수록 계단, 백성, 등불, 별자리, 도시가 커진다
  function rite(n, T, z, u, pose, keyAt) {
    const k0 = 1 - sm(T, .05, .32), home = sm(T, 6.35, 6.95), P = parts(n), grown = sm(T, 1.25, 2.1) * (1 - sm(T, 5.7, 6.08));
    pose.forEach((v, i) => { pose[i] += keyAt(T, [[0, 0, 0, 0, 0, 0, 0], [.45, -.2, .55, -.6, .10, .12, 0], [.7, -.3, .62, -.7, .12, .05, .02], [1.5, 2.5, .1, -.3, .02, 1.36, .16], [2.6, 2.4, -.2, -.5, .03, 1.62, .30], [3.6, 2.7, -.6, -.2, .02, 1.50, .05], [4.6, 3.6, -1.6, -1.8, .0, 1.46, .0], [5.5, 3.6, -1.65, -1.9, .0, 1.50, .02], [6.12, 2.5, -.4, -1.3, .02, 1.45, .10], [6.75, -.1, .2, -.3, .05, .06, 0], [INS, 0, 0, 0, 0, 0, 0]])[i]; });
    z.p = { fing: P.fing, up: P.up.map(v => v * Math.max(k0, sm(T, 6.5, 7.1), grown)), quake: hump(T, .35, .5, .7, .85) * .8 + hump(T, 1.2, 1.4, 1.6, 2) * .5 };
    u.ember = 1.5 * hump(T, .2, .55, .8, 1.1) * (1 + .3 * Math.sin(T * 40)) + 2.6 * hump(T, 5.8, 6.12, 6.2, 6.6); u.flash = .5 * hump(T, .8, 1.0, 1.1, 1.6) + .9 * hump(T, 6.0, 6.1, 6.14, 6.5); u.reach = Math.max(u.reach, sm(T, .7, 1.5) * (1 - home)); u.glow = Math.max(u.glow, 1.15 * hump(T, .6, 1.2, 5.9, 6.6)); u.lit = T < 1.4 ? 2 * k0 : T < 6 ? 2 * sm(T, 1.7, 3.1) : 2 * sm(T, 6.6, 7.2); u.city = Math.max(u.city * Math.max(k0, home), grown); u.mag = 1;
    z.walk = T > 1.35 && T < 6.5 && { n, T }; z.fly = T > 3 && T < 6.2 && { n, T }; z.stars = T > 4.4 && T < 6 && { n, T }; z.leak = hump(T, .2, .5, .75, .95); z.burst = [T - 6.1, 40 + n * 24]; z.show = 1; z.veil = .46 * hump(T, .5, 1.6, 5.9, 6.5);
  }
  // 총을 들고 있는 모든 순간의 자세: 꺼내기, 쏘기, 장전, 둘러보기. index.html의 gunMotion이 넘겨준다. ev = { from, to, t }: 진화
  function motion({ st, keyAt, eq, ins, rl, since, shots, ads, kill = 9, ammo = .7, ev = { from: 5, to: 5, t: 9 }, show, end }) {
    const z = evolve(ev.from, ev.to, ev.t), u = z.u, n = z.n, pose = [0, 0, 0, 0, 0, 0], body = [0, 0, 0, 0, 0, 0], left = [0, 0, 0, 0], right = [0, 0, 0], light = { surge: 99, cut: -99 }, add = (a, b) => b.forEach((v, i) => { a[i] += v; }), run = t => mix(2.8, end - .5, cl(t)); let showLeft = true;
    z.kick = Math.exp(-since * 13) * (since < 1); u.mag = .35 + .65 * cl(ammo * 1.5); z.idle = eq >= 1 && !(ins > 0) && !(rl > 0) && n > 4 && !show;
    if (z.lift && !ads) add(pose, [-.10 * z.lift, .26 * z.lift, .1 * z.lift, .05 * z.lift, .14 * z.lift, -.14 * z.lift]);
    if (eq < 1) { // 지금 모습 그대로의 돌 손이 올라와 멈추면 빛이 팔을 타고 간다
      const s = eq * .75; add(pose, keyAt(eq, [[0, .25, -1.5, .5, -.35, 0, .3], [.42, 0, .16, 0, .05, 0, -.06], [.56, 0, -.06, .12, .06, 0, .02], [.8, 0, .03, 0, -.01, 0, 0], [1, 0, 0, 0, 0, 0, 0]]));
      z.p.up = z.p.up.map(v => v * sm(eq, .68, 1)); z.p.quake = hump(eq, .54, .57, .6, .75); u.flash = .5 * hump(eq, .52, .57, .6, .9); u.ember = 1.2 * hump(eq, .5, .57, .62, .9); u.lit *= sm(eq, .7, 1); z.burst = [s - .42, 14 + n * 4]; if (eq > .56) light.surge = run((eq - .56) / .4); }
    else if (!rl && !ins && since < .5) { u.flash = .16 * z.kick; light.surge = since < .22 ? run(since / .2) : 99; z.mat[TRIG] = about([0, .3, -.3], [1, 0, 0], .25 * z.kick); z.mat[BOLT] = M4().makeTranslation(0, 0, .34 * hump(since, 0, .03, .05, .14)); if (n > 4) z.puff = [since, 5]; }
    if (rl > 0) { // 창문의 불이 꺼지고, 왼손이 다 탄 등불 탄창을 빼고 새 등불을 꽂으면 빛이 팔을 타고 올라 도시가 다시 켜진다
      const path = [[0, 0, 0, 0], [.17, 0, 0, 0], [.25, 0, -.45, .02], [.37, -1.1, -2.9, .5], [.42, -1.1, -3.1, .5], [.57, -.12, -.85, .04], [.65, 0, 0, 0], [1, 0, 0, 0]], m = keyAt(rl, path), on = sm(rl, .02, .10) * (1 - sm(rl, .74, .86)), shut = sm(rl, .0, .13) * (1 - sm(rl, .66, .70)); st.grab = 1;
      add(pose, keyAt(rl, [[0, 0, 0, 0, 0, 0, 0], [.14, -1.25, 1.35, -7.3, .10, .62, -.42], [.56, -1.25, 1.28, -7.3, .09, .66, -.46], [.655, -1.2, 1.52, -7.2, .17, .63, -.40], [.72, -1.1, 1.25, -6.8, .09, .55, -.32], [.9, -.03, .04, -.4, -.02, .02, 0], [1, 0, 0, 0, 0, 0, 0]]));
      add(left, [.30 * on + m[0], -1.32 * on + m[1], 1.0 * on + m[2], 0]); z.mat[MAG] = M4().makeTranslation(...m);
      u.lit = 2 * (1 - sm(rl, .0, .10) + sm(rl, .80, .98)); u.city *= 1 - shut; u.glow *= 1 - .85 * sm(rl, .02, .16) * (1 - sm(rl, .65, .7)); u.reach = rl < .5 ? u.reach * (1 - sm(rl, .02, .16)) : u.reach * sm(rl, .655, .78); u.mag = rl < .39 ? .35 * cl(ammo * 1.5) : 1; u.flash = .55 * hump(rl, .65, .68, .7, .82); z.p.quake = .7 * hump(rl, .65, .665, .68, .74); if (rl > .66) { light.surge = run((rl - .66) / .10); z.burst = [(rl - .69) * 2.2, 16 + n * 5]; } }
    if (ins > 0) rite(n, ins * INS, z, u, pose, keyAt);
    st.z = z; st.ads = ads; st.tip = FRONT; last = { z, n }; return { st, pose, body, left, right, light, showLeft };
  }
  // ---- 총 둘레의 것들 ----
  const LIT = 'float hs( vec3 p ) { return fract( sin( dot( floor( p ), vec3( 12.9, 78.2, 37.7 ) ) ) * 43758.5 ); } ', HEAD = `varying vec4 vS; varying vec3 vN, vP, vC; ${LIT} void main() { vec3 n = normalize( vN ), v = normalize( - vP ), up = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz; if ( dot( n, v ) < 0.0 ) n = - n; float hu = dot( n, up ); vec3 c;`, TAIL = ' gl_FragColor = vec4( pow( min( c, vec3( 1.0 ) ), vec3( 0.4545 ) ), 1.0 ); }';
  const extra = () => {
    const out = [H1.veil('#120a1c')], Q = new THREE.Quaternion(), UP = V3(0, 1, 0), yaw = a => new THREE.Quaternion().setFromAxisAngle(UP, a), lathe = (L, k) => { const g = new THREE.LatheGeometry(L.map(p => new THREE.Vector2(...p)), k); g.computeVertexNormals(); return g; };
    // 돌계단. skin = [불빛, 씨, 다가온 정도, 0]
    out.push(H1.swarm(new THREE.BoxGeometry(1, 1, 1), 150, 'steps', `${HEAD} float g = hs( vC * vec3( 7.0, 3.0, 5.0 ) + vS.y * 91.0 ), edge = smoothstep( 0.40, 0.47, max( abs( vC.x ), abs( vC.z ) ) ) * step( 0.49, vC.y ); c = mix( vec3( 0.12, 0.095, 0.07 ), vec3( 0.40, 0.335, 0.25 ), 0.45 + 0.35 * g + 0.2 * vS.y ) * ( 0.42 + 0.62 * max( hu, 0.0 ) + 0.15 * n.z ); c += vec3( 1.0, 0.50, 0.13 ) * vS.x * ( 0.25 + 0.75 * max( hu, 0.0 ) ) * 0.5 + vec3( 1.0, 0.6, 0.2 ) * edge * ( 0.10 + 0.5 * vS.x );${TAIL}`));
    // 등불을 든 백성. skin = [씨, 불빛, 0, 0]
    out.push(H1.swarm(lathe([[0, 0], [.29, 0], [.27, .30], [.23, .60], [.20, .70], [.15, .77], [.165, .86], [.13, .97], [.05, 1.06], [0, 1.08]], 9), 44, 'folk', `${HEAD} c = mix( mix( vec3( 0.050, 0.032, 0.024 ), vec3( 0.12, 0.045, 0.025 ), fract( vS.x * 3.7 ) ), vec3( 0.025, 0.045, 0.075 ), step( 0.6, fract( vS.x * 7.3 ) ) ) * ( 0.6 + 0.6 * hu ); c += vec3( 1.0, 0.52, 0.16 ) * ( 0.02 + 0.22 * pow( 1.0 - abs( dot( n, v ) ), 2.0 ) + 0.6 * smoothstep( 0.35, - 0.1, abs( vC.y - 0.48 ) ) * smoothstep( 0.0, 0.3, vC.z ) );${TAIL}`));
    // 떠오르는 등불. skin = [씨, 별이 된 정도, 밝기, 0]
    out.push(H1.swarm(lathe([[0, -.46], [.24, -.46], [.33, -.40], [.27, -.36], [.36, .16], [.46, .20], [.20, .42], [.06, .50], [.09, .57], [0, .62]], 6), 270, 'lamps', `${HEAD} float win = step( - 0.37, vC.y ) * step( vC.y, 0.17 ), a = atan( vC.z, vC.x ) * 0.9549, bar = smoothstep( 0.40, 0.46, abs( fract( a ) - 0.5 ) ), core = 0.5 + 0.5 * abs( dot( n, v ) ); vec3 fire = mix( vec3( 1.0, 0.42, 0.09 ), vec3( 1.0, 0.80, 0.40 ), core * smoothstep( 0.2, - 0.3, vC.y ) + vS.y * 0.5 ); c = mix( vec3( 0.10, 0.06, 0.035 ) * ( 0.6 + 0.8 * hu ) + fire * 0.05, fire * ( 0.75 + 0.35 * core ), win * ( 1.0 - 0.75 * bar ) ); c = mix( c, fire * 1.3, vS.y * 0.8 ) * vS.z;${TAIL}`));
    // 별을 잇는 줄. skin = [밝기, 0, 0, 0]
    out.push(H1.swarm(new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), 18, 'rays', 'varying vec4 vS; varying vec3 vN, vP, vC; void main() { float k = pow( abs( normalize( vN ).z ), 1.5 ) * vS.x; gl_FragColor = vec4( mix( vec3( 1.0, 0.55, 0.18 ), vec3( 1.0, 0.90, 0.62 ), k ) * k, k * 0.35 ); }', {}, 3, { depthWrite: false }));
    // 불티와 등불의 빛무리, 떨어지는 돌가루
    const d = H1.dots(520, '#ffd98a', '#ff8a2a'), p = V3(); d.mesh.userData = { fx: 1, base: V3(), thin: 1, anim: (o, t, st) => { const z = st.z, live = z && !st.ads; o.renderOrder = -2; /* 등불 위에 덧그린다 */ H1.ready(o, !!live); o.scale.set(1, 1, 1); if (!live) return; d.begin(); draws(z, t); 
      if (z.leak > .01) for (let i = 0; i < 60; i++) { const k = (t * (1.2 + rnd(i)) + rnd(i + 9)) % 1, a = i * 2.4, e = 1 - (1 - k) ** 2; d.put(p.set(PALM[0] + Math.cos(a) * (.35 + 1.1 * e), 1.0 + Math.sin(a) * (.3 + .9 * e) + .3 * k, -5.5 + (rnd(i + 3) - .5) * 1.2), .035 * (1 - k) + .01, z.leak * (1 - k), 1 - k * .7); }
      for (const [b, w] of [[z.burst, 1.4], [z.dust, .8], [z.puff, .7]]) if (b && b[0] > 0 && b[0] < 1.3) for (let i = 0; i < b[1]; i++) { const k = b[0] / (.7 + .6 * rnd(i + 5)); if (k > 1) continue; const a = i * 2.4, e = 1 - Math.exp(-k * 3.2), v = rnd(i + 2); d.put(p.set(PALM[0] + Math.cos(a) * (.3 + w * e * (.5 + v)), .9 + e * w * (.3 + 1.2 * rnd(i + 8)) - .9 * k * k, PALM[2] - .3 + Math.sin(a) * (.35 + w * e * (.5 + v))), .03 + .045 * v, (1 - k) ** 1.2, 1 - k); }
      if (z.fly) for (let i = 0; i < SPOT.length; i++) d.put(SPOT[i][0], SPOT[i][1], SPOT[i][2], .55); if (z.walk) for (const q of FOLK) d.put(q, .46, 1, .55); if (z.idle || z.sky) for (const [q, s] of DRIFT) d.put(q, s * 5, .6, .4); d.end(); } }; out.push(d.mesh);
    const SPOT = [], FOLK = [], DRIFT = [];
    function draws(z, t) { z.steps = z.folk = z.lamps = z.rays = null; SPOT.length = FOLK.length = DRIFT.length = 0;
      if (z.walk) { const { n, T } = z.walk, N = 72 + n * 14, gone = i => sm(T, 5.75 + .4 * rnd(i + 3), 6.35 + .1 * rnd(i)); z.steps = { draw: put => { for (let i = 0; i < N; i++) { const k = i / (N - 1), a = sm(T, 1.4 + k * 1.1, 1.85 + k * 1.1), g = gone(i); if (a < .01 || g > .99) continue; const c = wind(k, n), e = wind(k + .01, n).sub(c), y = Math.atan2(e.x, e.z), r = rnd(i + 40), f = 1 - a; c.add(V3((r - .5) * 5 * f, -3.2 * f * f - 4 * g * g, (rnd(i + 60) - .5) * 3 * f)); const q = yaw(y).multiply(Q.setFromEuler(E0.set(f * 4 * r + g * 3 * r, f * 3, f * 2 + g * 2 * (r - .5)))); const near = Math.exp(-(((k * 3 - T * .8) % 1 + 1) % 1) * 4); put(c, q, [.58, .09, .19], [cl(.25 + .5 * near) * a, r, a, 0]); } } };
        const M = 7 + n * 7; z.folk = { draw: put => { for (let i = 0; i < M; i++) { const k = (T - 2.0) * .42 - i * (.78 / M) + .10; if (k < 0 || k > 1 || T > 5.95) continue; const c = wind(k, n), e = wind(k + .01, n).sub(c), y = Math.atan2(e.x, e.z), s = .42 * sm(k, 0, .04) * (1 - sm(k, .95, 1)) * (1 - sm(T, 5.7, 5.95)); c.y += .045 + .025 * Math.abs(Math.sin(T * 9 + i)); put(c, yaw(y), s, [rnd(i), 1, 0, 0]); if (s > .05) FOLK.push(c.clone().add(V3(Math.sin(y) * .12 - .30, .27, Math.cos(y) * .15))); } } }; z.folk.draw(() => {}); const keep = z.folk.draw; z.folk.draw = put => { const l = FOLK.length; keep(put); FOLK.length = l; }; }
      if (z.fly) { const { n, T } = z.fly, L = []; for (let i = 0; i < LAMPS(n); i++) { const a = lampAt(i, n, T); if (!a || a.s < .01) continue; const big = i < 19 ? 1.3 : 1; L.push([a.p, .20 * a.s * mix(1, .62, a.u) * big * mix(1, .5, a.v), a.u, i]); SPOT.push([a.p, .40 * a.s * big * (1 + a.u * .6), .75 * a.s]); } z.lamps = { draw: put => { for (const [q, s, u, i] of L) put(q, yaw(i + T * .6), s, [rnd(i), u, 1, 0]); } };
        if (z.stars) { const D = V3(), m = sm(T, 5.45, 5.75); z.rays = { draw: put => LINE.forEach(([a, b], i) => { const u = sm(T, 4.6 + i * .025, 4.85 + i * .025); if (u < .01 || m > .98) return; const A = seat(a, n), B = seat(b, n); D.copy(B).sub(A); const l = D.length() * u; put(A.clone().addScaledVector(D, u / 2), new THREE.Quaternion().setFromUnitVectors(UP, D.clone().normalize()), [.028 + .004 * n, l, .028 + .004 * n], [(1 - m) * (.8 + .2 * Math.sin(T * 9 + i)), 0, 0, 0]); }) }; } }
      else if (z.idle || z.sky && z.sky[0] > 0) { const N = z.sky ? z.sky[1] : 9, L = []; for (let i = 0; i < N; i++) { const l = z.sky ? 1.5 + rnd(i) : 5 + 3 * rnd(i), k = z.sky ? (z.sky[0] - .5 * rnd(i + 4)) / l : (t / l + rnd(i + 20)) % 1; if (k < 0 || k > 1) continue; const c = inCity(i), g = i * 2.4 + k * 3, R = z.sky ? 2.4 * k : .5 * k; c.x += Math.cos(g) * R + .1 * Math.sin(t + i); c.y += .3 + (z.sky ? 3.4 : 1.9) * k; c.z += Math.sin(g) * R - .8 * k; const s = .10 * sm(k, 0, .12) * (1 - sm(k, .75, 1)); if (s < .005) continue; L.push([c, s, i]); DRIFT.push([c, s]); } z.lamps = { draw: put => { for (const [c, s, i] of L) put(c, yaw(i + t * .4), s, [rnd(i), 0, 1, 0]); } }; } }
    return [out.pop(), ...out]; // 불티가 먼저 이번 장면의 자리를 정하고, 나머지가 그것을 그린다
  };
  function wear(u, ev) { const z = evolve(ev.from, ev.to, ev.t); tune(u, { z, ads: 0 }); u.flash.value *= .4; }
  function tune(u, st) { rest(u); const z = st.z; if (!z) return; if (!z.placed) { z.placed = 1; place(z, H.skinTime.value, st.ads || 0); } for (const k in z.u) u[k].value = z.u[k]; u.open5.value = [1, 2, 3, 4, 0].map(i => z.open[i]); for (const k in z.mat) u.part.value[k].copy(z.mat[k]); }
  return { wear, gun, main, vertex, fragment, uniforms, rest, tune, motion, extra, evolve, EVO, all: INS, hold: [[.34, -.12, 7.4, .02, .24, -.1]], aim: .5, AX, grasp: { p: [-.45, -.2, -2.2] } };
};
