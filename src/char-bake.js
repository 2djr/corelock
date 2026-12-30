function dropModel(g) {
  scene.remove(g); g.userData.skel?.dispose();
  g.userData.tag.material.map.dispose();
  g.userData.tag.material.dispose();
  for (const geo of g.userData.geos || []) geo.dispose();
}
const sigOf = o => (classic() ? "classic" : GFX) + o.n + hue(o.t) + o.c + (o.w || '') + (o.sk || '') + (o.mon ? 'gt' + o.mon : '');
const mixC = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const classicGlow = shadeMat('#000', 0, { color: '#ffe14d', vertexColors: false, transparent: true, opacity: .8, depthTest: false, depthWrite: false }, true);
const bodyMat = COL.map(c => shadeMat(c, .5)), ghostBody = shadeMat('#46e6ff', 1.6, { color: '#7cc4dc' }), paleMat = COL.map(c => shadeMat(c, .5)), pale = { zero: 1, justia: 1, tempo: 1, peony: .11, tundra: .11, lumen: .08, mint: .14, vega: .11, rivet: .06, morrow: .11, echo: .1, palette: .05, rift: .1, solene: .06, nix: .12, vanta: .14, ciel: .08, anchor: .14, haven: .1, hanul: .1, hanulb: .06 }; // ghostBody: 스토리 모드의 잔상. pale: 거의 흰 옷은 편 색이 옷 색을 덮어 버려서 물들임과 가장자리 빛을 줄인다. 편은 완장으로 알아본다
// 편을 알리는 색감: 옷과 장비를 밝기는 그대로 두고 편 색 쪽으로 물들인다. 살과 머리카락은 그대로. 원래 색이 반대편 색일수록 더 물들인다(파란 옷 상대, 빨간 옷 우리 편). 구울 때 정점 색에 한 번만 섞는다
const DYE = .27, PALE = .2, /* pale이 1보다 작으면 그만큼만 물들인다 */ dyes = ['#ff3a30', '#2a86ff'].map(c => { const k = new THREE.Color(c), l = k.r * .3 + k.g * .6 + k.b * .1; return [k.r / l, k.g / l, k.b / l]; });
const dyed = (g, t, dye = DYE) => { const c = g.attributes.color, b = g.attributes.bare; for (let i = 0; i < c.count; i++) if (!b.getX(i)) { const v = [c.getX(i), c.getY(i), c.getZ(i)], l = v[0] * .3 + v[1] * .6 + v[2] * .1, w = (v[0] - v[2]) / Math.max(...v, .001) * (t ? 1 : -1), k = dye * (1 + .5 * Math.max(0, w)); c.setXYZ(i, ...v.map((x, n) => mixN(x, Math.min(1, dyes[t][n] * l), k))); } g.deleteAttribute('bare'); return g; };
const bakedModels = {};
// 캐릭터와 팀마다 한 번만 만들어 굽고, 같은 캐릭터는 도형을 나눠 쓴다. 뼈대가 움직여도 몸 전체를 한 번에 그린다.
function bakedModel(c, t) {
  const key = c + t; if (bakedModels[key]) return bakedModels[key];
  return bakedModels[key] = bakeRig((fine, far) => richModel({ c, t }, fine, far), t, pale[c] ? Math.min(PALE, pale[c]) : DYE);
}
const foldTex = () => foldTex.t ||= (() => { // 원화의 각진 옷 주름: 붓으로 찍은 밝고 어두운 조각. 모서리는 무늬 없는 자리의 색
  const n = 512, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = n; x.fillStyle = '#e2e0e2'; x.fillRect(0, 0, n, n); let q = 11; const r = (a, b) => a + (b - a) * ((q = q * 16807 % 2147483647) / 2147483647);
  for (const [col, k, L, W] of [['#d0cdd1', 14, 250, 60], ['#f6f4f6', 12, 220, 40], ['#bcb7be', 12, 210, 34], ['#a49eaa', 7, 150, 16], ['#ffffff', 6, 120, 12]]) for (let i = 0; i < k; i++) { const X = r(0, n), Y = r(0, n), a = r(-.5, .5) + (i % 3 ? .55 : -.75), l = r(.5, 1) * L / 2, w = r(.5, 1) * W, b = r(-.6, .6), v = [[-l, 0], [l * b, -w * .55], [l, r(-.2, .2) * w], [l * b * .3, w * .45]]; x.fillStyle = col; for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { x.beginPath(); for (const [e, f] of v) x.lineTo(X + dx + e * Math.cos(a) - f * Math.sin(a), Y + dy + e * Math.sin(a) + f * Math.cos(a)); x.fill(); } }
  x.fillStyle = '#e2e0e2'; x.fillRect(0, n - 40, 40, 40); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
const foldMat = COL.map(() => null), clothMat = side => foldMat[side] ||= shadeMat(COL[side], .5, { map: foldTex() });
function foldUv(g) { // 옷에 주름 그림을 입힐 자리: 면마다 향한 쪽에서 곧게 비춘다. 쇠와 빛나는 조각은 밝은 한 점만 쓴다
  const A = g.attributes, I = g.index.array, P = A.position.array, N = A.normal.array, seen = new Map(), from = [], uv = [], idx = [], S = 1 / 11;
  for (let i = 0; i < I.length; i += 3) { const n = [0, 1, 2].map(k => Math.abs(N[I[i] * 3 + k] + N[I[i + 1] * 3 + k] + N[I[i + 2] * 3 + k])), ax = n[0] > n[1] && n[0] > n[2] ? 0 : n[2] > n[1] ? 2 : 1; for (let k = 0; k < 3; k++) { const v = I[i + k], cloth = A.gloss.array[v] >= 0 && A.gloss.array[v] < .42 && !A.bare.array[v], key = v * 4 + (cloth ? ax : 3); let j = seen.get(key); if (j === undefined) { seen.set(key, j = from.length); from.push(v); const b = A.skinIndex.array[v * 4] * .37, [X, Y, Z] = P.slice(v * 3, v * 3 + 3); uv.push(...cloth ? ax === 0 ? [Z * S + b, Y * S] : ax === 2 ? [X * S + b, Y * S] : [X * S + b, Z * S] : [.04, .04]); } idx.push(j); } }
  const o = new THREE.BufferGeometry(); o.setIndex(idx); for (const k in A) { const a = A[k], s = a.itemSize, d = new a.array.constructor(from.length * s); from.forEach((v, j) => { for (let e = 0; e < s; e++) d[j * s + e] = a.array[v * s + e]; }); o.setAttribute(k, new THREE.BufferAttribute(d, s)); } o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return o;
}
function bakeRig(rig, t, dye) {
  const make = (fine, min) => { const g = rig(fine, min > 2), u = g.userData, bones = [u.body, u.ub, ...u.legs.flatMap(l => [l, l.userData.kn]), ...u.arms.flatMap(a => [a, a.userData.el])]; if (u.head) { const [he, id] = u.head; headMat(id); /* 그림을 미리 받는다 */ g.updateMatrixWorld(true); u.headGeo = headPart(id, true, !fine).clone().applyMatrix4(u.ub.matrixWorld.clone().invert().multiply(he.matrixWorld)); } return { g, bones, geo: dyed((u.head ? foldUv : g => g)(bakeParts(u.body, bones, u.gun, min, u.bare)), t, dye) }; };
  const near = make(true, 0), mid = make(false, 1.1), far = make(false, 2.1); // 가까이 / 중간 / 멀리: 작게 보일수록 작은 조각을 뺀다
  return { head: near.g.userData.headGeo, headMid: mid.g.userData.headGeo, near: near.geo, mid: mid.geo, far: far.geo, scale: near.g.scale.x, rig: near.bones.map(b => ({ up: near.bones.indexOf(b.parent), p: b.position.clone(), r: b.rotation.clone() })), gunScale: near.g.userData.gun.scale.x, pose: near.g.userData.pose };
}
function makeModel(o) {
  const w = GUNX[o.w] ? o.w : 'pistol', sk = SKINS[o.sk - 1] ? o.sk : 0, tipZ = endOf(w, sk), side = hue(o.t) ? 1 : 0, kit = o.mon ? golemKit(o.mon, side) : bakedModel(SUIT[o.c] ? o.c : 'bolt', side), g = new THREE.Group(), u = g.userData;
  const bones = kit.rig.map(({ p, r }) => { const b = new THREE.Group(); b.position.copy(p); b.rotation.copy(r); return b; });
  kit.rig.forEach(({ up }, i) => (up < 0 ? g : bones[up]).add(bones[i])); g.scale.setScalar(kit.scale);
  const skel = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), still = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(0, 21, 0), 34);
  const skinned = mat => { const m = new THREE.SkinnedMesh(kit.near, mat); m.bind(skel, still); m.boundingSphere = ball; g.add(m); return m; }; // 눈에 보이는 범위를 미리 적어 두어 정점을 하나씩 훑지 않는다
  const skinMesh = skinned(saga?.ghost(o.id) ? ghostBody : kit.head ? clothMat(side) : (pale[o.c] ? paleMat : bodyMat)[side]), sil = skinned(classicGlow); skinMesh.renderOrder = -2; sil.geometry = kit.far; sil.visible = false; sil.renderOrder = 10;
  const [body, ub, l0, k0, l1, k1, a0, e0, a1, e1] = bones; l0.userData.kn = k0; l1.userData.kn = k1; a0.userData.el = e0; a1.userData.el = e1;
  const gunM = grows(sk) ? castMat(sk, 'of' + o.id) : gunMat(sk), gun = new THREE.Mesh(gunGeo(w, true, sk), gunM); /* 시즌 총은 사람마다 단계가 달라 재질도 따로 */ gun.scale.setScalar(kit.gunScale); ub.add(gun); const rq = SKINS[sk - 1]?.deco === 'requiem' && RQ.badge(w); if (rq) gun.add(rq);
  const flash = new THREE.Mesh(flashGeo, gmat(sk ? SKINS[sk - 1].c[3] : '#ffd27a')); flash.position.set(7.4 - tipZ * kit.gunScale, 6.8, 0); flash.visible = false; ub.add(flash);
  if (o.c === 'dan' && !o.mon) danWear(u, ub); if (kit.head) { u.head = new THREE.Mesh(kit.head, saga?.ghost(o.id) ? ghostBody : headMat(o.c)); u.head.renderOrder = -2; ub.add(u.head); }
  const tag = label(o.n, COL[side]); tag.position.y = 52; if (o.mon) { tag.position.y = 46; tag.scale.divideScalar(kit.scale); gun.visible = false; } g.add(tag);
  Object.assign(u, { pose: kit.pose, body, ub, legs: [l0, l1], arms: [a0, a1], gun, flash, muz: -tipZ * kit.gunScale, tag, sil, skel, sig: sigOf(o), lod: d => { const box = world === 1 && !o.mon && voxKit(kit), bg = box && voxGun(w, sk); if (u.head) { if (!headMat(o.c).map.image) d = Math.max(d, 300); /* 얼굴 그림을 받는 동안은 멀리서 쓰는 머리 */ u.head.visible = !box && d < 300; u.head.geometry = d < 125 ? kit.head : kit.headMid; } skinMesh.geometry = box ? d < 260 ? box.near : box.far : d < 125 ? kit.near : d < 300 ? kit.mid : kit.far; gun.geometry = bg || gunGeo(w, d > 125, sk); gun.material = bg ? heldMaterial : gunM; if (rq && (rq.visible = d < 420)) rq.set(others.get(o.id)?.rq); } });
  scene.add(g); return g;
}
const flashGeo = new THREE.SphereGeometry(1.6, 8, 6);
// 라운드 준비 시간에 캐릭터를 장면마다 하나씩 미리 구워, 교전 중 처음 마주칠 때 끊기지 않게 한다
// 화면에서 작게 보이면 가벼운 모형을 쓴다. 조준경으로 당겨 보면 그만큼 가깝게 친다
const detailFor = g => g.userData.lod?.(g.position.distanceTo(camera.position) * camera.fov / 75 * (slowWindows > 1 ? 2 : 1)); // 프레임이 떨어지면 해상도 대신 이 거리를 줄인다
let compiled = false, primeAt = 0; const primes = [];
const prime = (...os) => { if (world) for (const o of os) dressAll(o, world); for (const o of os) renderer.compile(o, camera, scene); primes.push(os); primeAt = performance.now() + 400; };
function drawPrimes() { // 그래픽 카드는 처음 그릴 때 한 번 더 준비하므로 구석 두 칸에 미리 그려 본다. 곧바로 게임 화면이 덮는다
  const g = new THREE.Group(); camera.getWorldDirection(g.position).multiplyScalar(150).add(camera.position); g.add(...primes.shift().filter(o => !o.parent)); scene.add(g);
  renderer.setScissor(0, 0, 2, 2); renderer.setScissorTest(true); renderer.render(scene, camera); renderer.setScissorTest(false); scene.remove(g); g.clear();
}
// ---- 네이커의 일그러진 렌즈: 다 그린 화면을 한 번 베껴서 휘어진 채로 다시 그린다. 걸렸을 때만 돈다 ----
let warpK = 0, warpTex = null, warpScene, warpMat;
function drawWarp(k, t) {
  const { width: w, height: h } = renderer.domElement;
  if (!warpMat) {
    warpMat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { map: { value: null }, k: { value: 0 }, T: { value: 0 }, asp: { value: 1 } }, vertexShader: `varying vec2 u, e; uniform float k, T, asp;
void main() { // 휘는 계산은 촘촘한 그물의 꼭짓점에서만 한다. 화소마다 하면 크롬북에서 느리다
  vec2 q = position.xy * .5 + .5, p = ( q - .5 ) * vec2( asp, 1. ); float r = length( p ), a = k * ( .62 * sin( T * 1.3 ) * exp( -r * r * 5. ) + .13 * sin( r * 13. - T * 4. ) );
  p = mat2( cos( a ), sin( a ), -sin( a ), cos( a ) ) * p; p *= 1. + k * .15 * sin( r * 9. - T * 3. );
  p += k * .042 * vec2( sin( p.y * 11. + T * 2.7 ), cos( p.x * 9. - T * 2.2 ) );
  u = p / vec2( asp, 1. ) + .5; e = ( u - q ) * .08; gl_Position = vec4( position.xy, 0., 1. );
}`, fragmentShader: 'varying vec2 u, e; uniform sampler2D map; void main() { gl_FragColor = vec4( texture2D( map, u + e ).r, texture2D( map, u ).g, texture2D( map, u - e ).b, 1. ); }' });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2, 72, 40), warpMat); m.frustumCulled = false; warpScene = new THREE.Scene(); warpScene.add(m);
  }
  if (!warpTex || warpTex.image.width !== w || warpTex.image.height !== h) { warpTex?.dispose(); warpTex = new THREE.FramebufferTexture(w, h); warpTex.minFilter = warpTex.magFilter = THREE.LinearFilter; warpTex.wrapS = warpTex.wrapT = THREE.MirroredRepeatWrapping; warpTex.generateMipmaps = false; warpMat.uniforms.map.value = warpTex; }
  renderer.copyFramebufferToTexture(warpTex); const u = warpMat.uniforms; u.k.value = k; u.T.value = t; u.asp.value = w / h; renderer.render(warpScene, camera);
}
let gunAt = 0;
function warmGuns() { // 느린 기기는 총 하나를 처음 굽는 데 0.1초 넘게 걸린다. 경기 중에 처음 보거나 관전을 바꿀 때 멈칫하지 않게 준비 시간에 한 자루씩 구워 둔다
  const pickQ = S.qk?.k === 'dm' && S.ph === 'live' && !S.my?.al; if (S.ph !== 'prep' && !pickQ || performance.now() < gunAt) return false;
  gunAt = performance.now() + 100; // 모두 준비된 뒤에도 매 프레임 목록을 다시 만들지 않는다
  const my = S.my, k0 = o => SKINS[o.sk - 1] ? o.sk : 0;
  const all = S.roster.concat((S.gs || []).map(([id, w, sk]) => ({ ...S.roster.find(o => o.id === id), w, sk }))).concat(my && S.qk?.lo ? S.qk.lo.map(w => ({ ...my, w, sk: bag.eq[w] || 0 })) : []); // 손에 든 총과 넣어 둔 총, 난전에서 고른 총
  for (const o of all) if (o.t != null && GUNX[o.w]) for (const far of [true, false]) if (!gunGeos[o.w + far + k0(o)]) { prime(new THREE.Mesh(gunGeo(o.w, far, k0(o)), gunMat(k0(o)))); gunAt = performance.now() + 120; return true; }
  if (S.left > 7000 && !S.qk || my?.t == null) return false; // 총을 다 고를 때쯤부터: 내 칼과 우리 편이 든 총(쓰러지면 그 사람의 눈으로 본다)
  for (const [w, k, c] of [['knife', bag.eq.knife || 0, my.c], ...all.filter(o => (S.qk?.k === 'gg' ? o.id === myId : o.t === my.t) && GUNX[o.w]).flatMap(o => [[o.w, k0(o), o.c], ...o.c === 'hanul' ? [[o.w, k0(o), 'hanulb']] : []])]) if (!heldCache.has(c + w + k)) { prime(heldGun(w, k, c)); gunAt = performance.now() + 120; return true; }
  return false;
}
let nextWarmScan = 0, warmRest = 0;
const finWarm = new WeakSet(); // 셰이더까지 준비한 마무리. 모양은 대기방에서 먼저 만들고 셰이더는 맵이 선 준비 시간에 만든다
function warmModels() { // 하나를 만들고 그 네 배를 쉰다. 몰아서 하면 느린 기기는 첫 상점 내내 끊긴다. 손댈 것이 없는 경기 시작 소개 화면(lineEnd까지)에서는 쉬지 않는다
  const t = performance.now(); if (t < warmRest && t > lineEnd && !playing()) return;
  warmNext(); const ms = performance.now() - t; if (ms > 4) warmRest = t + Math.min(1500, ms * 5);
}
function warmRoom() { // 팀을 고르고 기다리는 동안: 내가 살 수 있는 총과, 방에 있는 사람들이 낀 스킨의 마무리 모양을 하나씩 만들어 둔다. 첫 상점에서 할 일이 그만큼 준다
  const my = S.my; if (my?.t == null || !SUIT[my.c]) return false;
  const w = ['knife', ...Object.keys(WEAPONS)].find(w => (w === 'knife' || GUNX[w]) && !heldCache.has(my.c + w + (bag.eq[w] || 0))); if (w) { heldGun(w, bag.eq[w] || 0, my.c); return true; }
  const k = [...Object.values(bag.eq), ...S.roster.filter(o => o.t != null).map(o => o.sk)].find(k => SKINS[k - 1]?.t > 1 && SKINS[k - 1].t < 5 && !grows(k) && !finCache.has(k)); if (k && finCache.size < FINS_KEPT) { finModel(k); return true; }
  return false;
}
function warmNext() {
  const now = performance.now(); if (S.ph === 'prep' && (gtWarm() || warmWorld())) return;
  if (primes.length && now > primeAt && (now > primeAt + 3000 || renderer.info.programs.every(p => p.isReady()))) return drawPrimes(); // 셰이더가 다 만들어지기 전에 그리면 그동안 화면이 멈춘다
  if (now < nextWarmScan && !kitTodo.length && S.ph === 'lobby') return;
  if (!warpTex && S.roster.some(o => o.c === 'nacre')) drawWarp(0, 0); warmKit(); if (S.ph === 'prep') { FEAT.warm(renderer.domElement.width, renderer.domElement.height); if (!RALLY.hot) { RALLY.hot = 1; RALLY.draw(0, 0, 1, 1); } } if (warmGuns()) return;
  const fks = [...[...others.values(), S.my || {}].map(q => q.sk), ...S.kn || []].filter(k => SKINS[k - 1]?.t > 1), zf = fks.find(k => grows(k) && !zeroSky(k).warm), ap = fks.find(k => SKINS[k - 1].t === 5 && !APEX.warm(SKINS[k - 1].deco, scene, camera)), low = fks.filter(k => SKINS[k - 1].t < 5), fk = low.find(k => !finWarm.has(finCache.get(k))); for (const k of low) { const p = PUPS[SKINS[k - 1].n]; if (p?.form && S.ph !== 'lobby') formTex(p.form); const x = 'x_' + SKINS[k - 1].deco; if (SND[x] && !(x in SB)) bakeApex(SKINS[k - 1].deco, 0); } if (S.ph !== 'lobby' && zf) { const z = zeroSky(zf); z.warm = 1; bakeApex(SKINS[zf - 1].deco); return warmHour(zf); } if (S.ph !== 'lobby' && ap) { bakeApex(SKINS[ap - 1].deco); return; } if (S.ph !== 'lobby' && fk && low.filter(k => finWarm.has(finCache.get(k))).length < FINS_KEPT) { flareGeo(fk); finWarm.add(finModel(fk)); return prime(finModel(fk).root, ...finModel(fk).q?.warm || [], killDust(fk, 0), ...PET[SKINS[fk - 1].deco] ? [spiritOf(fk)] : []); } const sk = [bag.eq.knife, S.my?.sk].find(k => SHOWS[SKINS[k - 1]?.n] && !shows.has(k)); if (S.ph !== 'lobby' && sk) return prime(showOf(sk).root, ...showOf(sk).q.warm || []); const o = S.roster && S.roster.flatMap(o => o.c === 'hanul' ? [o, { ...o, c: 'hanulb' }] : [o]).find(o => o.t != null && SUIT[o.c] && !bakedModels[o.c + hue(o.t)]); if (o) bakedModel(o.c, hue(o.t)); else if (!compiled && models.size) { compiled = true; fxWarm(); renderer.render(scene, camera); }
  else if (S.ph === 'lobby' && !warmRoom()) nextWarmScan = now + 300;
} // 셰이더도 미리 준비한다
