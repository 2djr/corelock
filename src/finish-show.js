// 마무리 한 번: 자리를 벽에서 조금 떼고, 쏜 사람 쪽을 보게 세운다. FIN_CUT 뒤에는 어디에 있든, 죽었든 살았든 모두 그 둘레를 도는 화면으로 함께 본다
// 제로의 단계: 서버가 확정한 처치 수(줄의 rq, 0~5)를 사람마다 지켜보다가 오르면 진화를 시작한다. at: 진화를 시작한 때. 조준하는 동안에는 시계를 멈춰 조준을 푼 뒤에 보여 준다
const zeros = new Map(); // 시즌 총을 든 사람마다의 단계
function zeroOf(id, sk, n = 0, now, hold) { // { from, to, t } 또는 이 총이 아니면 undefined
  if (!grows(sk)) return void zeros.delete(id); n = Math.max(0, Math.min(5, n || 0)); let e = zeros.get(id); if (!e || n < e.to || sk !== e.k) zeros.set(id, e = { k: sk, from: n, to: n, at: -1e9 });
  if (n > e.to) Object.assign(e, { from: e.to, to: n, at: now, up: 1 }); if (hold && now - e.at < kitOf(sk).EVO(e.from, e.to) * 1000 + 60) e.at = Math.min(now, e.at + now - (e.seen || now)); e.seen = now; return { k: sk, from: e.from, to: e.to, t: (now - e.at) / 1000 };
}
const zeroHour = id => finNow?.sky && finNow.by === id ? { t: (performance.now() - finNow.t) / 1000 } : undefined; const zeroFx = {}, zeroSky = k => zeroFx[k] ||= ({ zero: window.zeroFin, dusk: window.duskFin, trident: window.tridentFin, ordohand: window.ordohandFin }[SKINS[k - 1].deco] || window.inverseFin)(THREE, renderer);
function hourStage(x, y, by) { // 인버스의 카메라가 설 자리(inversefin.js의 shoot). eye: 볼 눈이 없어 지도를 내려다보던 사람은 처음과 끝에 처치한 자리 앞에 서서 본다
  const g = finStage(x, y, by === myId ? me : others.get(by), 288, 144), f = M.floor(g.x, g.y), c = new THREE.PerspectiveCamera(); c.position.set(g.x, f + 52, g.y + 240); c.lookAt(g.x, f + 100, g.y);
  return { x: g.x, y: g.y, f, eye: c, view: g.view, room: Math.max(.45, Math.min(1, g.u)), calm: matchMedia('(prefers-reduced-motion: reduce)').matches };
}
function hourPart(folk, T = 0, fx) { // 맵과 하늘만, 또는 사람과 손에 든 총만 그린다. 빛은 늘 켜 둔다(끄면 셰이더를 새로 굽는다)
  const n = finNow, us = new Set(models.values()), was = scene.children.map(o => o.visible), hand = vm.visible, roofs = !folk && n?.roofs; for (const o of scene.children) if (!o.isLight && o !== camera && us.has(o) !== folk) o.visible = false; vm.visible = hand && folk; const town = mapGroup.userData.skyline, bare = !folk && fx?.bare?.(T); if (bare) town.visible = false; /* 담 밖의 풍경이 맵을 가리지 않게 */ if (roofs) roofs.visible = camera.position.y - n.at.y < n.eave * 24;
  if (folk) for (const o of us) if (o.userData.dieT ? T > (fx.gone ? .95 : fx.HIT) : T && fx.gone?.(Math.hypot(o.position.x - n.at.x, o.position.z - n.at.z) / 24, T, o.position.x - n.at.x, o.position.z - n.at.z)) o.visible = false; // 사람도 조각과 함께 사라졌다가 돌아온다. 쓰러진 사람은 돌아오지 않는다
  renderer.render(scene, camera); scene.children.forEach((o, i) => { o.visible = was[i]; }); vm.visible = hand; if (bare) town.visible = true; if (roofs) roofs.visible = true;
}
function warmHour(k) { // 준비 시간에 구석 두 칸에 미리 그려 본다: 처음 나올 때의 멈칫이 여기서 끝난다
  const n = { five: 1, at: camera.position.clone().add(new THREE.Vector3(0, -48, -200)) }; renderer.setScissor(0, 0, 2, 2); renderer.setScissorTest(true); for (const T of [.6, 2.9, 3.5, 4.8]) zeroSky(k).draw(n, T, camera, { map: () => hourPart(false), folk: () => {} }); renderer.setScissorTest(false);
}
const HOUR_IN = .3, HOUR_OUT = 6.25, hourPose = { p: new THREE.Vector3(), q: new THREE.Quaternion() }; // 「제로 아워」: 이 사이에는 모두가 함께 보는 카메라. 1인칭 총과 손은 안 보인다
function hourDraw(n, T) {
  const fx = zeroSky(n.k), land = APEX.land(), fov = camera.fov; hourPose.p.copy(camera.position); hourPose.q.copy(camera.quaternion);
  const fog = scene.fog, { near: fogA, far: fogB } = fog, thin = fx.clear?.(T) ?? 1; fog.near *= thin; fog.far *= thin; // 멀리서 보는 작은 맵이 안개에 묻히지 않게
  const dark = fx.draw(n, T, camera, { map: () => hourPart(false, T, fx), folk: () => hourPart(true, T, fx), few: slowWindows > 1 || leanEffects, fly: (w, t) => { camera.position.copy(hourPose.p); camera.quaternion.copy(hourPose.q); camera.fov = fov; return land.fly(w, n, t, camera); } }); fog.near = fogA; fog.far = fogB; if (dark) land.lid(dark, fx.cam);
}
const FIN_CUT = 850; let finNow = null, finT = -1e9, finLife = 4; const finGroup = new THREE.Group(); scene.add(finGroup);
const openWay = (x, y, a, far, walls = hard()) => { for (let d = 14; d < far; d += 14) if (walls.some(r => circRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 3, r))) return d - 14; return far; }; // 그쪽으로 벽까지의 거리
// 초월의 마무리는 맵 대신 새 세계를 그린다(apexfin.js). 걸린 초를 돌려주고, 아니면 0. 닫히는 원(5.6초부터) 너머로는 다시 내 눈이 보인다
const APEX = window.apexFin(THREE, renderer);
APEX.hero = { // 레퀴엠의 마무리에 나오는 처치한 사람의 총
  make: w => RQ.solo(bakeGun(w, 63)), size: h => { h.updateMatrixWorld(true); const b = new THREE.Box3(), g = h.userData.gun, w = h.userData.w; g.geometry.computeBoundingBox(); b.copy(g.geometry.boundingBox); const l = b.max.z - b.min.z, s = Math.min(4.3 / l, .5); return { s, mid: (b.max.z + b.min.z) / 2, lift: (b.max.y + b.min.y) / 2 + .12, eye: h.userData.eye }; },
  move(h, n, T, o) { const mo = gunMotion(n.gun, 5, { k: 63, sk: 'requiem' }), now = by => by === myId ? bag.n.rq : others.get(by)?.rq, c = Math.max(1, now(n.by) || 1); Object.assign(mo.st, { quill: o.quill, sand: o.sand, flip: 1, soul: o.light * .5 + o.drink * .6, flare: Math.max(o.drink, o.light * .4), eye: 1, skull: o.light, aura: o.light, gyre: o.drink * 4, count: c - !o.shown, hit: o.hit }); moveGun(h, 63, T + 7, n.gun, mo); } };
 Object.assign(SHOWS, window.apexShow(THREE, F3)); const apexT = now => finNow?.apex ? Math.max(.001, (now - finNow.t) / 1000) : 0;
// 그림에서 뜬 마무리의 자리: 앞(카메라)과 양옆이 가장 트인 곳을 처치 지점 가까이에서 고른다. 좁으면 장면 전체가 그대로 작아진다
function finStage(x, y, who, F, wide, arc = [-1, 1]) { // arc: 카메라가 도는 범위(15도 칸)
  let best = null; const N = 24, reach = Math.max(F * .75, wide) + 14, near = hard().filter(r => circRect(x, y, reach + 110, r)), home = Math.atan2((who?.y ?? y) - y, (who?.x ?? x + 1) - x);
  for (let c = 0; c < 17; c++) { const d = c ? c % 2 ? 45 : 95 : 0, a = (c >> 1) * TAU / 8; if (d && openWay(x, y, a, d + 14, near) < d) continue; const X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; if (d && Math.abs(M.floor(X, Y) - M.floor(x, y)) > 2) continue;
    const ray = [...Array(N).keys()].map(i => openWay(X, Y, i * TAU / N, reach, near)), at = i => ray[(i + N) % N];
    for (let i = 0; i < N; i++) { let open = 1e9; for (let j = arc[0]; j <= arc[1]; j++) open = Math.min(open, at(i + j)); const u = Math.min(1, open / (F * .72), at(i - 6) / wide, at(i + 6) / wide, (at(i + 12) + 20) / 60); let see = 1; for (const e of arc) for (let j = -6; j <= 6; j++) see = Math.min(see, at(i + e + j) * (Math.cos(j * TAU / N) / F / .72 + Math.abs(Math.sin(j * TAU / N)) / wide)); // 카메라와 장면 사이에 비스듬히 끼는 상자까지 본다
      const v = Math.min(u, see) * (1 + .08 * Math.cos(i * TAU / N - home)) - d * .0012; if (!best || v > best.v) best = { v, u, x: X, y: Y, view: i * TAU / N }; } }
  return best;
}
const lowRoof = (x, y) => { const f = M.floor(x, y); return M.boxes ? Math.min(1, Math.max(.45, (M.ceil(x, y, f) - f) / 150)) : 1; }; // 천장이 낮은 1층에서는 마무리도 작게
function startPup([x, y, k, by]) {
  const now = performance.now(), sk = SKINS[k - 1], f = finModel(k), g = finStage(x, y, by === myId ? me : others.get(by), f.p.F, f.p.wide, f.p.arc), s = Math.max(.4, g.u) * (sk.t > 3 ? 1 : 1.15) * lowRoof(g.x, g.y);
  finGroup.clear(); finGroup.add(f.root); f.root.position.set(g.x, M.floor(g.x, g.y), g.y); f.root.rotation.y = Math.atan2(Math.cos(g.view), Math.sin(g.view));
  f.q.mirror.visible = slowWindows < 2; // 정말 느린 기기에서는 바닥에 비친 모습만 뺀다
  finNow = { t: now, x: g.x, y: g.y, k, T: sk.t, f, view: g.view, s, s0: s, calm: matchMedia('(prefers-reduced-motion: reduce)').matches }; f.p.sound?.(Math.max(.35, 1 - dist(me, { x, y }) / 1800), panOf({ x, y }) * .6);
}
const finSeen = n => { const a = Math.atan2(camera.position.z - n.y, camera.position.x - n.x), d = Math.hypot(camera.position.x - n.x, camera.position.z - n.y); return openWay(n.x, n.y, a, d) >= d; }; // 벽 너머에서 보면 벽 위로 솟은 만큼만 보인다
// 전설의 장면은 3초로 짜여 있다. 남는 1초는 주인공이 보이는 가운데(slow)를 느린 화면으로 늘려 채우고, 처음과 끝은 제 빠르기 그대로다
const pupTime = (p, T, L) => { const [a, b, len] = p.slow || [0, 1, L]; let lo = 0, hi = T; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (m + (L - len) * sm(m, a, b) < T) lo = m; else hi = m; } return hi; };
function pupFrame(n, T, own, L) { // own: 아직 보던 눈 그대로
  const { f } = n, { p, q } = f, h = M.floor(n.x, n.y), t = pupTime(p, T, L), c = p.cam(n.calm ? pupTime(p, L / 2, L) : t); // calm: 카메라를 세워 둔다
  n.s = own ? Math.max(n.s0 * .3, Math.min(n.s, Math.hypot(camera.position.x - n.x, camera.position.z - n.y) / p.F * 1.15)) : n.s0; f.root.scale.setScalar(n.s);
  const shut = T > L - .4 ? lerp(p.wide * 1.25, 0, sm(T, L - .4, L - .03)) : 999, R = p.R; q.u.cut.value = shut / q.mesh.scale.x; n.pull = own ? lerp(n.pull ?? 1, finSeen(n) ? 1 : 0, .2) : 1; q.u.pull.value = (p.pull || 110) * n.pull; q.reset(); p.pose(f, t); q.pose(); q.u.time.value = f.f.u.T.value = t; q.u.fy.value = h + 1.4 * n.s; q.u.disc.value = R; for (const o of f.x) { o.u.T.value = t; o.u.cut.value = shut; }
  const o = eo(T, 0, .5); f.f.u.open.value = Math.min(shut, R * eo(T, .05, .8) * 1.1); f.f.u.ring.value = Math.min(shut, R * .8 * o); f.f.u.lit.value = (T < .5 ? 1 : .55 + .45 * sm(T, L - .5, L - .3)) * sm(T, 0, .08); f.f.u.R.value = R;
  if (!own) { const a = n.view + c.yaw, d = p.F * .6516 * n.s * c.d; camera.position.set(n.x + Math.cos(a) * d, h + c.h * n.s, n.y + Math.sin(a) * d); camera.lookAt(n.x, h + c.look * n.s, n.y); }
}
// 전장 위의 초월 마무리(apexland.js)가 보는 쪽. near: 내 눈에서 그 자리가 바로 보이면 눈에서 이어서 날아가고, 아니면 가장 트인 쪽에서 본다
const apexView = (x, y) => { // 마무리를 어느 쪽에서 비출까(f: 층이 겹친 자리에서는 맨 위층 바닥에서 벌어진다): 처치한 자리가 보이는 사람은 제 눈에서 가까운 쪽(60도 안), 아니면 어디든 가장 트인 쪽
  const X = camera.position.x - x, Z = camera.position.z - y, d = Math.hypot(X, Z), eye = Math.atan2(Z, X), f = M.floor(x, y, 1e6), roomAt = (x, y) => (M.rooms || []).findIndex(([a, b, w, h]) => x > a && y > b && x < a + w && y < b + h), room = roomAt(x, y), near = room === roomAt(camera.position.x, camera.position.z) && d > 30 && d < 1000 && openWay(x, y, eye, d) >= d && (!M.boxes || f === M.floor(x, y) && lowRoof(camera.position.x, camera.position.z) === 1); let best = -1e9, free = 0, v = eye;
  for (let i = -12; i < 12; i++) { if (near && Math.abs(i) > 4) continue; const a = eye + i * TAU / 24, o = Math.min(openWay(x, y, a - .13, 456), openWay(x, y, a, 456), openWay(x, y, a + .13, 456)), s = o - near * Math.abs(i) * 40; if (s > best) { best = s; free = o; v = a; } }
  const from = new THREE.Vector3(x, f + 48, y), ray = new THREE.Raycaster(), roofs = room < 0 ? null : mapGroup.userData.roofs; ray.camera = camera; // 처치한 자리가 건물 위로 내다보이는 가장 낮은 기울기
  const shut = s => [-.15, 0, .15].some(a => { ray.set(from, new THREE.Vector3(Math.cos(v + a), s, Math.sin(v + a)).normalize()); ray.far = 430 * Math.hypot(1, s); return ray.intersectObject(mapGroup).some(o => o.object.isMesh && (!roofs || o.object.parent !== roofs)); }), over = [.2, .32, .46, .62, .8, 1.05].find(s => !shut(s)) || 1.4;
  return { near, f, free: Math.max(free, 40) / 24, over, low: M.boxes ? 7 : 0, roofs, eave: WALLH / 24, yaw: Math.atan2(Math.cos(v), Math.sin(v)) }; };
const podiumSpot = (x, y) => { // 시상대가 벽에 박히지 않게, 처치한 자리에서 95칸(4미터) 안의 가장 넉넉한 곳. 모두 같은 답이 나온다
  const near = hard().filter(r => circRect(x, y, 190, r)); let best = null;
  for (let c = 0; c < 25; c++) { const d = c ? [35, 65, 95][(c - 1) >> 3] : 0, a = c * TAU / 8, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; if (d && (openWay(x, y, a, d + 14, near) < d || Math.abs(M.floor(X, Y) - M.floor(x, y)) > 2)) continue;
    let v = 62; for (let i = 0; i < 12; i++) v = Math.min(v, openWay(X, Y, i * TAU / 12, 62, near)); v -= d * .3; if (!best || v > best[0]) best = [v, X, Y]; }
  return best.slice(1); };
const heroGun = by => { const o = by === myId ? me : others.get(by), w = o?.knife ? 'knife' : kin(o?.w); return SKIN_GUNS.includes(w) ? w : 'rifle'; };
function startFin([x, y, k, by, n = 0]) {
  const now = finT = performance.now(), sk = SKINS[k - 1], T = sk.t; finLife = lifeOf(k); if (grows(k)) { finT = -1e9; zeros.set(by, { k, from: n, to: n, at: -1e9 }); if (by === (S.my?.al ? myId : eyeId)) insT = 0; const v = zeroSky(k).shoot ? hourStage(x, y, by) : apexView(x, y); finGroup.clear(); finNow = { life: 6.5, t: now, x, y, k, T, by, sky: 1, five: n > 4, at: new THREE.Vector3(x, v.f, y), box: [-x / 24, -y / 24, (W - x) / 24, (H - y) / 24], ...v }; $('fin').className = ''; return apexSound(sk.deco); }
  if (PUPS[sk.n]) { startPup([x, y, k, by]); finNow.life = finLife; finShow(k, by, { x, y }); return; }
  if (T > 4) { if (sk.deco === 'champion') [x, y] = podiumSpot(x, y); finGroup.clear(); finNow = { life: finLife, t: now, x, y, k, T, apex: sk.deco, by, gun: castOf(k)?.requiem ? heroGun(by) : null, at: new THREE.Vector3(x, M.floor(x, y), y), ...apexView(x, y) }; if (sk.deco !== 'requiem') finNow.at.y = finNow.f; $('fin').className = ''; document.body.classList.add('apex'); return apexSound(sk.deco); }
  const who = by === myId ? me : others.get(by), far = FIN_S[T] * 5; let ox = 0, oy = 0; const spot = { x, y };
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12, c = 1 - openWay(x, y, a, far) / far; ox -= Math.cos(a) * c; oy -= Math.sin(a) * c; }
  const l = Math.hypot(ox, oy), go = l ? Math.min(far * .7, l * far * .3, openWay(x, y, Math.atan2(oy, ox), far) * .6) : 0; if (go) { x += ox / l * go; y += oy / l * go; }
  let view = 0, best = -1; for (let i = 0; i < 12; i++) { const a = i * TAU / 12, d = Math.min(...[-.34, 0, .34].map(e => openWay(x, y, a + e, FIN_S[T] * 17))) * (1 + .15 * Math.cos(a - Math.atan2((who?.y ?? y) - y, (who?.x ?? x + 1) - x))); if (d > best) { best = d; view = a; } }
  let room = 1; for (let i = 0; i < 6; i++) { const a = i * TAU / 12; room = Math.min(room, (openWay(x, y, a, far) + openWay(x, y, a + Math.PI, far)) / (FIN_S[T] * 8)); } const size = FIN_S[T] * Math.max(.55, room) * lowRoof(x, y); // 좁은 골목에서는 작게
  finGroup.clear(); const f = finModel(k); { f.root.scale.setScalar(size); finGroup.add(f.root); f.root.position.set(x, M.floor(x, y), y); f.root.rotation.y = Math.atan2(-Math.cos(view), -Math.sin(view)); } // 정면은 모두가 함께 보는 카메라 쪽
  finNow = { life: finLife, t: now, x, y, k, T, f, view, s: size, s0: size, dist: Math.min(best / 1.15, size * 11), calm: matchMedia('(prefers-reduced-motion: reduce)').matches };
  finShow(k, by, spot);
}
function finShow(k, by, spot) { const sk = SKINS[k - 1], T = sk.t;
  const name = S.roster.find(o => o.id === by)?.n || '', el = $('fin'); $('finName').textContent = name; $('finSkin').textContent = sk.n; el.style.setProperty('--c', sk.c[3]); el.style.setProperty('--t', TIERS[sk.t].c); el.className = ''; void el.offsetWidth; el.className = 'on t' + T + (PUPS[sk.n] ? ' pup' : ''); el.style.setProperty('--life', finLife + 's'); finSound(k, spot);
}
function finFrame(now, own) { // 고리와 빛기둥은 매 장면, 조각들은 finPose가 움직인다
  const n = finNow; if (!n) return; const T = (now - n.t) / 1000; if (T > n.life || S.ph === 'prep') { finNow = null; finT = n.apex || n.sky ? -1e9 : now - finLife * 1000; finGroup.clear(); $('fin').className = ''; document.body.classList.remove('apex'); return; }
  if (n.apex || n.sky) return void document.body.classList.toggle('apex', T < (n.sky ? HOUR_OUT : 5.7));
  M.ref = n.z ??= M.ref; onLv(n.z, () => finDraw(n, T, own));
}
function finDraw(n, T, own) {
  $('fin').classList.toggle('cine', !own); if (n.f.q) return pupFrame(n, T, own, n.life);
  if (own) { n.s = Math.max(n.s0 * .25, Math.min(n.s, Math.hypot(camera.position.x - n.x, camera.position.z - n.y) / 11)); } else n.s = n.s0; // 코앞에서 잡으면 눈앞을 덮지 않게 작게
  n.f.root.scale.setScalar(n.s);
  const sk = SKINS[n.k - 1], c = sk.c, s = n.s, f = M.floor(n.x, n.y), put = (geo, tex, col, op, x, y, z, h, r) => { if (op <= .01) return; const m = addM(geo, tex, col, op); m.scale.set(x, y, z); m.position.set(n.x, f + h, n.y); if (r) m.rotation.y = r; dyn.add(m); }, gone = 1 - sm(T, 3, 3.8);
  finPose(n.f, T);
  for (let i = 0; i <= 1 + n.T; i++) { const u = (T - i * .13) / .8; if (u > 0 && u < 1) put(flatGeo, ringTex, c[i % 2 ? 2 : 3], (1 - u) * .9, s * (1 + u * (5 + n.T)), 1, s * (1 + u * (5 + n.T)), 1.4 + i * .2); }
  { const w = 1 - sm(T, .1, 1), a = Math.atan2(camera.position.x - n.x, camera.position.z - n.y); put(beamGeo, beamTex, c[3], w, s * (.8 + w * 2.6), s * 15, 1, 0, a); put(beamGeo, beamTex, '#fffdf4', w, s * (.2 + w), s * 13, 1, 0, a); }
  { const w = n.f.state(T).beam || 0, a = Math.atan2(camera.position.x - n.x, camera.position.z - n.y); put(beamGeo, beamTex, c[3], w, s * (.5 + w * 1.6), s * 17, 1, 0, a); put(beamGeo, beamTex, '#fffdf4', w, s * w * .7, s * 16, 1, 0, a); }
  put(flatGeo, runeTex, c[3], .75 * gone * sm(T, 0, .4), s * 4.4, 1, s * 4.4, 1, T * .5); put(flatGeo, glowTex, c[3], .5 * gone * sm(T, 0, .3), s * 7, 1, s * 7, .8);
  if (!own) { const a = n.view + (n.calm ? 0 : (T - 1.9) * .16), d = Math.max(s * 5, n.dist) * (1.05 - T * .03), h = f + s * 3.6 + d * .12; camera.position.set(n.x + Math.cos(a) * d, h, n.y + Math.sin(a) * d); camera.lookAt(n.x, f + s * (2.6 + n.T * .3), n.y); }
}
// 에이스와 클러치: 라운드가 끝날 때 서버가 알린다(feat). 스킨 마무리가 돌고 있으면 featQ에서 기다렸다가 바로 이어서 나온다
const FEAT = window.featKit(THREE, renderer); let featQ = null, featNow = null;
function featShow(now) {
  if (S.ph !== 'end') { featQ = null; if (featNow) { featNow = null; $('feat').className = ''; $('feat').replaceChildren(); } return; }
  if (featNow && (now - featNow.t) / 1000 > FEAT.len(featNow.n)) { featNow = null; $('feat').className = ''; $('feat').replaceChildren(); }
  if (!featQ || finNow || now - featQ.t < 350) return;
  const [id, kind, n, vs] = featQ.v, o = S.roster.find(o => o.id === id), el = $('feat'), add = (t, s) => { const e = document.createElement(t); e.textContent = s; el.append(e); return e; }; featQ = null; if (!o) return;
  featNow = { t: now, kind, n: Math.min(5, n) }; if ($('pcards').className === 'kill') showCards(); const b = FEAT.burst(featNow.n);
  el.className = ''; el.replaceChildren(); add('h2', ['', '에이스', '클러치', '에이스 클러치'][kind]); const p = add('p', ''); nameIn(p, o); const em = document.createElement('em'); em.textContent = [kind & 1 && ` 혼자서 ${n}명 모두 처치`, kind > 1 && ` 1 대 ${vs} 승리`].filter(Boolean).join(' ·'); p.append(em); el.append(cardOf(o, true, CHARS[o.c].name));
  el.style.setProperty('--b', b + 's'); el.style.setProperty('--life', FEAT.len(featNow.n) + 's'); void el.offsetWidth; el.className = 'on k' + kind;
  for (let i = 0; i < featNow.n; i++) play('shard', .75, 0, { at: FEAT.hitAt(i), rate: 2 ** ([0, 2, 4, 7, 9][i + 5 - featNow.n] / 12) }); play(kind & 1 ? 'ace' : 'clutch', .98, 0, { at: b - .16 }); if (kind === 3) play('clutch', .45, 0, { at: b - .16 });
}
// 첫 킬, 연속 킬, 복수: 규칙은 rules.js의 spree 이벤트. 복수는 갚은 본인에게만, 남의 연속 킬은 셋부터 보인다. 내 알림이 떠 있는 동안 남의 것은 넘긴다
let spreeT = -1e9;
function spreeShow([id, n, foe], now) {
  const o = S.roster.find(o => o.id === id), mine = id === myId, el = $('spree'); if (!o || finNow || featQ || featNow || !mine && (!n || n === 2 || now - spreeT < 2000)) return;
  const make = (t, s) => { const e = document.createElement(t); e.textContent = s; return e; }, row = make('div', ''), v = mine ? .65 : .28, back = mine && S.roster.find(o => o.id === foe), word = make('em', n > 1 ? n + '연속 킬' : n ? '첫 킬' : '복수 성공');
  if (mine) { spreeT = now; const pips = () => Array.from({ length: n > 1 ? Math.min(5, n) : 1 }, () => make('i', '')); row.append(...pips(), word, ...pips()); } else { const who = make('span', ''); nameIn(who, o); who.style.color = COL[hue(o.t)]; row.append(who, word); }
  el.className = ''; el.replaceChildren(row); if (back) { const p = make('p', ''), who = make('span', ''); nameIn(who, back); who.style.color = COL[hue(back.t)]; p.append(n ? '복수 성공 · ' : '나를 쓰러뜨렸던 ', who, n ? '' : ' 처치'); el.append(p); }
  void el.offsetWidth; el.className = 'on' + (mine ? ' me' : '') + (!n ? ' rv' : n > 1 ? ' n' + Math.min(5, n) : '');
  if (n > 1) play('multi', v, 0, { rate: 2 ** ([0, 2, 4, 7][Math.min(5, n) - 2] / 12) }); else if (n) play('first', v); if (back) play('revenge', n ? .5 : v, 0, { at: n ? .3 : 0 });
}
// 결승점 느린 화면: 경기를 끝낸 처치를 테이프(lastkill.js)에서 다시 튼다. 마무리와 에이스가 있으면 그 뒤에 나오고, 경기 끝 화면이 뜰 때까지 이어진다
const LAST = window.lastKill; let lastQ = null, lastNow = null; // lastQ: { v: [처치한 사람, 쓰러진 사람], t: 들은 때 }. 이 라운드가 끝날 때까지 남는다
function lastTape(now) { // 모두의 자리를 적는다
  if (S.ph === 'prep') return LAST.clear(); if (S.pz || !(playing() || S.ph === 'end') || lastQ && now - lastQ.t > 900 || !LAST.due(now)) return;
  const men = {}; for (const [id, q] of others) { const h = held3(q); men[id] = [q.x, q.y, q.z || 0, q.va ?? q.a, q.pi || 0, q.cz ? 1 : 0, h.w, h.sk]; } if (S.my?.al && S.my.t != null) men[myId] = [me.x, me.y, me.z, yaw, pitch, me.cr ? 1 : 0, ...me.knife ? ['knife', bag.eq.knife || 0] : [S.my.w, S.my.sk]]; LAST.rec(now, men);
}
function lastOff() { for (const g of lastNow?.men.values() || []) dropModel(g); lastNow = null; $('last').className = ''; document.body.classList.remove('last'); }
function lastTick(now) { // 틀 차례인지 본다. 도는 중이면 참
  if (S.ph !== 'end') { if (lastNow) lastOff(); lastQ = null; return false; }
  if (!lastQ || lastQ.no || lastNow || finNow || featQ || featNow || now - lastQ.t < 900) return !!lastNow;
  const [by, who] = lastQ.v, c = LAST.cut(by, who, lastQ.t), of = id => S.roster.find(o => o.id === id), A = of(by), B = of(who); if (!c || !A || !B) { lastQ.no = 1; return false; }
  const men = new Map(); for (const id of c.ids) { const o = of(id), p = LAST.look(id, c.t)?.p; if (!o || !p) continue; const g = makeModel({ ...o, w: p[6], sk: p[7] }); g.userData.tag.visible = false; men.set(id, g); }
  const v = c.hit?.v, b = LAST.look(who, c.t).p, a = LAST.look(by, c.t)?.p, h = v ? Math.max(b[2] + 8, Math.min(b[2] + 40, v[5] ?? b[2] + 26)) : b[2] + 26, from = v ? [v[0], v[1], v[4] ?? (a ? a[2] : b[2]) + 24, 1] : a && [a[0], a[1], a[2] + 30, 0];
  lastNow = { t: now, c, by, who, men, from, to: [b[0], b[1], h], col: SKINS[c.hit?.k - 1]?.c[3] || '#ffd27a', cam: LAST.path(from, [b[0], b[1], h], b[2], lastRoom(b[2]), calmEye), was: LAST.clock(0) };
  const p = $('last').querySelector('p'), em = document.createElement('em'), n1 = document.createElement('span'), n2 = document.createElement('span'); nameIn(n1, A); nameIn(n2, B); em.textContent = '▸'; p.replaceChildren(n1, em, n2); $('last').className = 'on'; document.body.classList.add('last'); if ($('pcards').className === 'kill') showCards(); play('final', .95); return true;
}
const lastRoom = z => (x, y, a, far) => { const end = openWay(x, y, a, far, hard(z)); for (let d = 0; d < end; d += 14) if (M.floor(x + Math.cos(a) * d, y + Math.sin(a) * d, z) > z + 20) return d; return end; }; // 카메라 앞을 막는 것까지의 거리: 벽과 높은 단
function lastFrame(now) { // 카메라와 사람들을 그 순간의 자리에 놓고 그린다
  const n = lastNow, T = (now - n.t) / 1000, g = LAST.clock(T), at = n.c.t + g, step = Math.max(0, g - n.was) / 1000; n.was = g;
  const { p, at: eye } = n.cam(T); camera.position.set(p[0], M.boxes ? Math.min(p[1], M.ceil(p[0], p[2], n.to[2]) - 5) : Math.max(p[1], M.floor(p[0], p[2]) + 8), p[2]); camera.lookAt(eye[0], eye[1], eye[2]);
  dyn.clear(); // 지금의 연기와 장판은 그때의 것이 아니니 뺀다
  for (const [id, m] of n.men) { const dead = id === n.who && g >= 0, o = LAST.look(id, dead ? n.c.t : at); m.visible = !!o; if (!o) continue; const [x, y, z, a, pi, cz, , sk] = o.p, u = m.userData; if (id !== n.who && Math.hypot(p[0] - x, p[2] - y) < 26 && Math.abs(p[1] - z - 25) < 40) m.visible = false; // 카메라가 몸속을 지나가지 않게
    m.position.set(x, z, y); m.rotation.y = -a; m.rotation.z = 0; u.sil.visible = false; if (id === myId && grows(sk)) zeroWear(id, { sk, rq: S.my?.rq, x, y }, now); detailFor(m);
    let shotT = 0; for (const s of LAST.shots()) if (s.by === id && s.t - LAST.FLY <= at) shotT = s.t - LAST.FLY; // 총알이 날아가는 만큼 먼저 쏜다
    if (dead) { dieAnim(m, g); m.position.y += Math.min(1, g / 680) * 3; } else animModel(m, { spd: o.spd > 20 ? o.spd : 0, fwd: o.fwd, side: o.side, cz, pi, air: z - M.floor(x, y, z) > 3, shotT, slashT: id === n.by && !n.c.hit ? n.c.t - 180 : 0, hitT: 0 }, at, step); }
  const [x1, y1, h1] = n.to, k = 1 + g / LAST.FLY; if (n.from?.[3] && k > 0 && k < 1) { // 날아가는 총알과 지나온 길. 총구에서 나간다
    if (!n.muz) { const f = n.men.get(n.by)?.userData.flash; if (f) { n.men.get(n.by).updateMatrixWorld(true); f.getWorldPosition(MUZ); } n.muz = f && Math.hypot(MUZ.x - n.from[0], MUZ.z - n.from[1]) < 60 ? MUZ.toArray() : [n.from[0], n.from[2], n.from[1]]; }
    const [x0, h0, y0] = n.muz, L = Math.hypot(x1 - x0, y1 - y0), put = (m, c, len, w) => { m.position.set(x0 + (x1 - x0) * c, h0 + (h1 - h0) * c, y0 + (y1 - y0) * c); m.rotation.set(0, -Math.atan2(y1 - y0, x1 - x0), Math.atan2(h1 - h0, L)); m.scale.set(len, w, w); dyn.add(m); };
    put(addM(unitBox, null, n.col, .4), k / 2, L * k, .35); put(reMesh(tracerGeo, gmat(n.col)), k, 15, 1.7); put(reMesh(tracerGeo, gmat('#fffef4')), k, 11, 1.1); }
  if (g >= 0 && !n.hit) { n.hit = 1; onLv(n.to[2] - 20, () => emit('spark', 26, { x: x1, y: y1, h: h1 - fl0(x1, y1), v: 70, up: [-10, 70], life: [.35, .8], s: [1.6, .5], c: [n.col, '#ffffff'], g: 60, st: 1 })); }
  if (g >= 0 && T < LAST.HIT + .5) { const u = (T - LAST.HIT) / .5, m = addM(flatGeo, glowTex, n.col, .95 * (1 - u)); m.scale.setScalar(20 + 34 * u); m.position.set(x1, h1, y1); m.quaternion.copy(camera.quaternion); m.rotateX(P2); dyn.add(m); }
}
function lastDraw() { // 지금의 사람들은 감추고 그린 뒤 되돌린다(쓰러진 사람이 지워지지 않게)
  const hid = [...models.values()].filter(g => g.visible); for (const g of hid) g.visible = false; renderer.render(scene, camera); for (const g of hid) g.visible = true;
}
// 역전 불꽃: 크게 뒤지던 팀이 동점을 만들면 서버가 알린다(rally). 그 팀 모두의 발밑이 다음 라운드가 시작될 때까지 타오르고(fxPersist), 글자는 마무리와 에이스가 끝난 뒤에 나온다
const RALLY_MS = 3300; let rally = null; // { v: [팀, 뒤졌던 점수, 지금 점수], t: 알려 온 때, at: 글자가 나온 때 }
const ablaze = t => !!rally && rally.v[0] === t; // 교전 중에는 켜지지 않는다: 불빛이 자리를 들키게 하면 안 된다
function rallyShow(now) {
  if (rally && S.ph !== 'end' && S.ph !== 'prep') { rally = null; $('rally').className = ''; } if (!rally) return;
  const [t, gap, sc] = rally.v, el = $('rally');
  if (!rally.at) { if (now - rally.t < ($('spree')?.className ? 2100 : 500) || finNow || featQ || featNow) return; // 같은 자리에 뜨는 연속 킬 알림(2초)이 먼저
    rally.at = now; el.replaceChildren(tag('h2', '', '역전 불꽃'), tag('p', '', `${sideName(t)} · ${gap}점 차를 따라잡아 ${sc} : ${sc}`)); play('rally', .9); }
  const T = (now - rally.at) / 1000; if (T * 1000 > RALLY_MS) { el.className = ''; return; } el.className = S.ph === 'prep' ? 'on up' : 'on'; // 준비 시간에는 상점 창 위로 올라간다
  if (S.my?.t === t || seeing()) RALLY.draw(Math.min(1, T / .35) * Math.min(1, (RALLY_MS / 1000 - T) / .9), now / 1000, renderer.domElement.width, renderer.domElement.height); // 화면 가장자리의 불은 따라잡은 팀과 관전자에게만
}
// 신화의 무기고와 뽑기 뒤에 펼치는 하늘: [위에서 아래로 네 색, 안개, 구름빛]
const SKY = {
  dragon: [['#05041c', '#0d1147', '#1b2f7a', '#28549c'], '#070a2c', ['rgba(120,60,220,.10)', 'rgba(40,150,230,.09)', 'rgba(255,90,190,.07)', 'rgba(255,225,170,.05)']],
  fox: [['#0a0620', '#24104a', '#5a2468', '#a8476e'], '#1d0d38', ['rgba(150,70,220,.10)', 'rgba(70,200,240,.08)', 'rgba(255,110,130,.08)', 'rgba(120,60,200,.08)']],
  orrery: [['#02040f', '#081436', '#12296a', '#2b4d96'], '#060d28', ['rgba(80,120,255,.09)', 'rgba(255,215,130,.06)', 'rgba(60,90,220,.09)', 'rgba(150,190,255,.06)']],
  phoenix: [['#240404', '#6b1206', '#c8380a', '#ffa52e'], '#5a1408', ['rgba(255,120,20,.13)', 'rgba(255,60,10,.12)', 'rgba(255,200,70,.09)', 'rgba(120,10,0,.2)']],
  ram: [['#07080d', '#12151e', '#2b0f18', '#a01a2c'], '#1a0c12', ['rgba(255,40,70,.05)', 'rgba(90,100,130,.06)', 'rgba(255,60,80,.05)', 'rgba(40,44,60,.08)']],
  xmas: [['#04122c', '#0c2b54', '#1d5580', '#5f9fc0'], '#0d2744', ['rgba(120,190,255,.07)', 'rgba(60,220,170,.07)', 'rgba(200,230,255,.05)', 'rgba(90,140,230,.08)']],
  leviathan: [['#01070f', '#04202f', '#0a4650', '#8a5a1e'], '#04202b', ['rgba(30,140,150,.10)', 'rgba(255,170,60,.06)', 'rgba(10,80,110,.12)', 'rgba(120,220,210,.05)']],
  madhouse: [['#0b0414', '#260a3c', '#4c1466', '#7d2a5e'], '#1a0a2a', ['rgba(170,70,255,.10)', 'rgba(255,90,190,.07)', 'rgba(90,30,170,.12)', 'rgba(255,200,90,.05)']],
  medusa: [['#04100c', '#0d2a22', '#2a5a44', '#a8b28a'], '#0c241d', ['rgba(120,220,120,.08)', 'rgba(210,214,190,.07)', 'rgba(30,110,90,.12)', 'rgba(190,255,110,.05)']],
  ironeater: [['#0b0706', '#2a120a', '#6a2a0e', '#e0702a'], '#241009', ['rgba(255,110,30,.10)', 'rgba(120,90,80,.09)', 'rgba(60,26,14,.16)', 'rgba(255,190,90,.06)']],
  carnivora: [['#02100b', '#062a1c', '#0f5236', '#3f8a3c'], '#06281b', ['rgba(60,220,130,.09)', 'rgba(230,60,130,.07)', 'rgba(20,110,70,.12)', 'rgba(200,255,140,.05)']],
};
const skyTex = kind => { const [grad, , clouds] = SKY[kind], c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'), R = (a, b) => a + Math.random() * (b - a); let g = x.createLinearGradient(0, 0, 0, 512); [0, .55, .85, 1].forEach((p, i) => g.addColorStop(p, grad[i])); x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  const blob = (a, b, r, col) => { for (const o of [-1024, 0, 1024]) { const q = x.createRadialGradient(a + o, b, 0, a + o, b, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(a + o - r, b - r, r * 2, r * 2); } }, line = (col, w, fn) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); fn(); x.stroke(); };
  x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 150; i++) { const a = R(0, 1024); blob(a, 210 + Math.sin(a / 1024 * TAU) * 90 + R(-38, 38), R(30, 90), clouds[i % 4]); }
  const aurora = cols => { for (let k = 0; k < cols.length; k++) for (let i = 0; i < 1024; i += 2) { const y = 400 - k * 46 + Math.sin(i / 1024 * TAU * (2 + k) + k * 2) * 26 + Math.sin(i / 1024 * TAU * 7 + k) * 8, h = 90 + 40 * Math.sin(i / 1024 * TAU * 9 + k * 3); g = x.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.72, cols[k]); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(i, y - h, 2, h); } };
  if (kind === 'dragon') aurora(['rgba(60,255,210,.2)', 'rgba(120,120,255,.17)', 'rgba(255,90,200,.15)']); if (kind === 'xmas') aurora(['rgba(70,255,170,.24)', 'rgba(80,220,255,.15)']);
  if (kind === 'orrery') { const a = 512, b = 250, ring = (r, w) => line('rgba(255,220,140,.55)', w, () => x.ellipse(a, b, r * 1.2, r * .84, 0, 0, 7)), at = (e, r) => [a + Math.cos(e) * r * 1.2, b + Math.sin(e) * r * .84]; for (const r of [70, 110, 116, 170, 240]) ring(r, r === 116 ? 1 : 2); for (let i = 0; i < 48; i++) line('rgba(255,220,140,.4)', 1.2, () => { const e = i * TAU / 48; x.moveTo(...at(e, 116)); x.lineTo(...at(e, i % 4 ? 126 : 240)); });
    for (let k = 0; k < 9; k++) { let p = [70 + k * 110, 130 + (k * 97) % 230], e = k * 1.7; for (let i = 0; i < 6; i++) { blob(...p, 10, 'rgba(210,230,255,1)'); const n = [p[0] + Math.cos(e) * 42, p[1] + Math.sin(e) * 26]; if (i < 5) line('rgba(170,210,255,.8)', 1.5, () => { x.moveTo(...p); x.lineTo(...n); }); p = n; e += [.9, -1.3, .7, 1.1, -.6][(i + k) % 5]; } } } // 별자리 지도
  if (kind === 'phoenix') for (let i = 0; i < 90; i++) { const a = R(0, 1024), b = R(250, 470); blob(a, b, R(16, 60), i % 2 ? 'rgba(255,170,40,.16)' : 'rgba(255,80,10,.16)'); line('rgba(255,210,110,.3)', R(1, 3), () => { x.moveTo(a, b); x.bezierCurveTo(a + 40, b - 26, a + 70, b + 10, a + 130, b - R(10, 40)); }); } // 타오르는 구름
  if (kind === 'ram') { for (let k = 0; k < 7; k++) for (let i = 0; i < 9; i++) { const a = k * 150 - 60, b = 150 + (k * 83) % 210; for (const o of [-1024, 0, 1024]) line(`rgba(255,${40 + i * 5},${60 + i * 6},${.5 - i * .05})`, 5.5 - i * .5, () => { x.moveTo(a + o - 330 + i * 34, b + 30 + i * 1.6); x.bezierCurveTo(a + o - 60, b + 18 + i * 1.4, a + o + 190, b - 2 + i, a + o + 460 - i * 22, b - 26 + i * .5); }); } // 달리는 붉은 빛줄기
    x.globalCompositeOperation = 'source-over'; for (let i = 0; i < 32; i++) { x.fillStyle = i % 2 ? '#e9e2d8' : '#15171d'; x.fillRect(i * 32, 470, 32, 12); x.fillStyle = i % 2 ? '#15171d' : '#e9e2d8'; x.fillRect(i * 32, 482, 32, 12); } x.globalCompositeOperation = 'lighter'; } // 출발선
  if (kind === 'leviathan') for (let i = 0; i < 16; i++) { const a = i * 64 + R(-20, 20), w = R(18, 60); for (const o of [-1024, 0, 1024]) { g = x.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, `rgba(150,240,235,${R(.05, .16)})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(a + o, 0); x.lineTo(a + o + w * .5, 0); x.lineTo(a + o + w * 2 - 90, 400); x.lineTo(a + o - w - 90, 400); x.fill(); } } // 물속으로 드는 빛
  if (kind === 'madhouse') { for (let i = 0; i < 32; i++) { g = x.createLinearGradient(i * 32, 0, i * 32 + 32, 0); g.addColorStop(0, 'rgba(120,30,160,0)'); g.addColorStop(.5, 'rgba(170,50,200,.34)'); g.addColorStop(1, 'rgba(120,30,160,0)'); x.fillStyle = g; x.fillRect(i * 32, 0, 32, 512); } for (let i = 0; i < 64; i++) blob(i * 16 + 8, 86 + Math.abs(Math.sin(i / 64 * Math.PI * 8)) * 34, 9, 'rgba(255,214,130,.95)'); } // 극장의 막과 전구 줄
  if (kind === 'carnivora') { x.globalCompositeOperation = 'source-over'; for (let i = 0; i < 9; i++) line('rgba(210,240,220,.22)', 3, () => { x.moveTo(i * 128, 512); x.quadraticCurveTo(i * 128, 120, i * 128 + 64, 0); x.moveTo(i * 128, 512); x.quadraticCurveTo(i * 128, 120, i * 128 - 64, 0); }); for (let i = 0; i < 44; i++) { const a = i * 1024 / 44, h = R(60, 170), d = R(-60, 60); for (const o of [-1024, 0, 1024]) { x.fillStyle = i % 3 ? '#04170f' : '#0a3322'; x.beginPath(); x.moveTo(a + o - 16, 512); x.quadraticCurveTo(a + o - 26 + d * .3, 512 - h * .6, a + o + d, 512 - h); x.quadraticCurveTo(a + o + 26 + d * .3, 512 - h * .6, a + o + 16, 512); x.fill(); } } x.globalCompositeOperation = 'lighter'; } // 유리 온실과 잎
  if (kind === 'medusa') { x.globalCompositeOperation = 'source-over'; for (let i = 0; i < 12; i++) { const a = 30 + i * 85, w = 15 + i * 7 % 9, b = 512 - 150 - (i * 53 % 130); x.fillStyle = i % 3 ? '#16302a' : '#22443a'; x.fillRect(a - w / 2, b, w, 512 - b); if (i % 4 !== 2) { x.fillRect(a - w * .8, b - 7, w * 1.6, 8); x.fillRect(a - w * .65, b, w * 1.3, 5); } x.fillStyle = 'rgba(190,220,190,.16)'; for (let j = 0; j < 3; j++) x.fillRect(a - w * .35 + j * w * .28, b + 6, 2, 512 - b); } x.globalCompositeOperation = 'lighter'; } // 무너진 신전의 기둥
  if (kind === 'ironeater') { x.globalCompositeOperation = 'source-over'; for (let i = 0; i < 46; i++) { const a = i * 1024 / 46, h = R(40, 150), t = R(-.35, .35); for (const o of [-1024, 0, 1024]) { x.save(); x.translate(a + o, 512); x.rotate(t); x.fillStyle = i % 3 ? '#160b08' : '#2c140c'; x.fillRect(-4, -h, 8, h); x.fillRect(-17, -h - 5, 34, 6); x.fillRect(-2.5, -h - 24, 5, 20); x.restore(); } } x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 80; i++) blob(R(0, 1024), R(180, 500), R(2, 6), 'rgba(255,150,50,.6)'); } // 칼 무덤과 불티
  if (kind !== 'phoenix') for (let i = 0; i < (['ram', 'leviathan', 'madhouse', 'carnivora', 'medusa', 'ironeater'].includes(kind) ? 260 : 1300); i++) { const a = R(0, 1024), b = Math.random() ** .8 * 480, r = Math.random() ** 6 * 1.9 + .45; x.fillStyle = `rgba(${['255,255,255', '180,220,255', '255,230,190'][i % 3]},${R(.35, 1)})`; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); if (r > 1.7) blob(a, b, r * 7, 'rgba(160,200,255,.35)'); }
  else for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(255,${R(150, 240) | 0},90,${R(.3, 1)})`; x.fillRect(R(0, 1024), R(0, 470), R(1, 2.6), R(1, 2.6)); }
  if (kind === 'fox') { x.globalCompositeOperation = 'source-over'; { const a = 512; blob(a, 262, 230, 'rgba(255,190,170,.4)'); x.fillStyle = '#fff1d6'; x.beginPath(); x.ellipse(a, 262, 76, 54, 0, 0, 7); x.fill(); for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(214,160,140,.28)'; x.beginPath(); x.ellipse(a + R(-42, 42), 262 + R(-28, 28), R(8, 20), R(6, 14), 0, 0, 7); x.fill(); } } } // 붉은 보름달
  if (kind === 'neon') { x.globalCompositeOperation = 'source-over'; const W = ['해태', '24시', '야식', '불꽃', '심야', '노래', '만화', '국밥'], C = ['#ff3fb4', '#35f0ff', '#ffd84a', '#ff4d5f']; for (const [row, base, col] of [[0, 330, '#2a1046'], [1, 376, '#130a22']]) for (let i = 0; i < 16; i++) { const a = i * 64 + row * 30, w = R(44, 62), b = base - R(10, 110 - row * 30); for (const o of [0, -1024]) { x.fillStyle = col; x.fillRect(a + o, b, w, 512 - b); }
      if (a + w > 1024) continue; for (let y = b + 8; y < 512; y += 9) for (let e = 5; e < w - 6; e += 8) if (Math.random() < .42) { x.fillStyle = Math.random() < .7 ? 'rgba(255,214,130,.75)' : C[i % 4]; x.fillRect(a + e, y, 4, 5); } if (row && i % 2) { const n = W[(i >> 1) % 8], c = C[(i >> 1) % 4], e = a + w / 2; blob(e, b + 40, 60, c + '66'); x.fillStyle = '#0a0614'; x.fillRect(e - 15, b + 6, 30, n.length * 29 + 8); x.strokeStyle = c; x.lineWidth = 2.5; x.strokeRect(e - 15, b + 6, 30, n.length * 29 + 8); x.fillStyle = c; x.font = '900 25px "Pretendard Variable", "Noto Sans KR", sans-serif'; x.textAlign = 'center'; [...n].forEach((g, j) => x.fillText(g, e, b + 33 + j * 29, 26)); } } } // 잠들지 않는 도시
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = 2; return t; };
const skies = {}, skyReady = kind => skies[kind] || (skies[kind] = skyTex(kind));
const cry = (k, v, pan) => { const d = SKINS[k - 1].deco; if (d === 'dragon') play('roar', 1.6 * v, pan); else if (SB['x_' + d]) play('x_' + d, 1.6 * v, pan); }; // 스킨의 목소리: 용의 울부짖음, 달의 종, 불사조의 날갯짓
const chime = (f, v, pan = 0, at = 0) => play('chime', v, pan, { rate: Math.min(6, f / 523), at }); // 높이를 바꿔 치는 종
// 초월 마무리 동안 게임의 소리: [몇 초부터, 크기, 그보다 높은 소리는 깎는다(Hz)]. 끝이 늘 제 소리라서 도중에 끊겨도 저절로 돌아온다
const FIELD = { salt: [[0, .4, 2500], [.8, .3, 1400], [2.3, .08], [5.3, .5, 6000], [5.75, 1]], silk: [[0, .4, 2500], [.8, .3, 1400], [2.3, .08], [5.3, .5, 6000], [5.75, 1]], twinorbit: [[0, .4, 2500], [.8, .3, 1400], [2.3, .08], [5.3, .5, 6000], [5.75, 1]], daybreak: [[0, .4, 2500], [.8, .25, 1200], [2.3, .08], [5.3, .5, 6000], [5.75, 1]], zenith: [[0, .4, 2500], [.8, .3, 1400], [2.3, .08], [5.3, .5, 6000], [5.75, 1]], ordohand: [[0, .4, 1200], [.4, .15, 600], [.8, .02], [5.5, .3, 2500], [6.25, 1]], trident: [[0, .4, 1200], [.8, .2, 700], [1.9, .02], [4.75, .25, 2500], [6.2, 1]], graduation: [[0, .4, 2500], [.8, .2, 1200], [1.9, .1], [5.3, .5, 6000], [5.75, 1]], dusk: [[0, .4, 1200], [.4, .15, 600], [.8, .02], [5.5, .3, 2500], [6.25, 1]], inverse: [[0, .4, 1200], [.65, .15, 700], [5.3, .3, 2500], [6.4, 1]], zero: [[0, .4, 1200], [.5, .2, 700], [1.8, .02], [4.35, .2, 2500], [5.86, 1]], paradox: [[0, .4, 2500], [.9, .2, 1200], [2, .12], [5.3, .5, 6000], [5.75, 1]], sync: [[0, .35, 1200], [.8, .2, 900], [5.3, .3, 2500], [5.75, 1]], champion: [[0, .4, 2500], [.7, .12], [5.4, 1]], requiem: [[0, .06], [1, .25], [5.2, 1]], sun: [[0, .5], [3.5, 0], [3.88, .3], [5.5, 1]], moon: [[0, .7, 380], [.8, .3, 900], [3.9, 0], [4.22, .2, 900], [4.86, 0], [5.02, .4, 2500], [5.6, 1]] };
const apexSound = deco => { bakeApex(deco); if (field) { const t = ac.currentTime; field.gain.cancelScheduledValues(t); veil.frequency.cancelScheduledValues(t); for (const [at, v, f = 16000] of FIELD[deco]) { field.gain.setTargetAtTime(v, t + at, .03); veil.frequency.setTargetAtTime(f, t + at, .06); } } if (SB['x_' + deco + 'fin']) play('x_' + deco + 'fin', 1.6); else play('finhit', 1); }; // 6초를 통째로 구운 소리 하나
const finSound = (k, p) => { // 쿵 하는 울림 뒤에 스킨마다 다른 가락
  const sk = SKINS[k - 1], T = sk.t, v = Math.max(.35, 1 - dist(me, p) / 1800), pan = panOf(p) * .6, base = 220 * 2 ** ((k * 5 % 12) / 12), sc = [[0, 4, 7, 12, 16], [0, 3, 7, 10, 12], [0, 2, 7, 9, 14], [0, 5, 7, 12, 17]][k % 4], n = 3 + T * 2;
  if (SB['x_' + sk.deco + 'fin']) return play('x_' + sk.deco + 'fin', 1.5 * v, pan); // 통째로 구운 소리
  play('finhit', (.7 + T * .06) * v, pan, { rate: 1.15 - T * .06 });
  if (sk.song) { for (const [st, b] of sk.song) { const f = 523 * 2 ** (st / 12), t = .25 + b * .155; chime(f, .75 * v, pan, t); chime(f * 2, .3 * v, -pan, t); } return; } // 방울 소리로 부르는 노래
  for (let i = 0; i < n; i++) { const f = base * 2 ** (sc[i % 5] / 12 + Math.floor(i / 5)), t = (180 + i * (150 - T * 8)) / 1000; chime(f, .5 * v, pan, t); if (T > 2) chime(f * 1.5, .22 * v, -pan, t + .03); }
  if (T > 1) play(T > 2 ? 'reveal' : 'kill', .8 * v, pan, { at: [0, 0, 1.1, .9, 1.2, .6, .6][T] });
};


