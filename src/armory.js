// ---- 무기고: 코어, 뽑기, 스킨 장착, 산 캐릭터. 로그인했으면 코어와 가진 것은 서버가 정하고 여기에는 보여 줄 사본만 둔다. 아니면 이 브라우저(localStorage)에 둔다 ----
const bag = { c: 0, own: {}, ch: {}, eq: {}, cs: {}, n: {}, cd: 1, tt: 1, last: 0, fu: 0, tk: 0, dr: 0, tg: {}, pk: 0, nw: [], wn: [], ds: [], my: [] }; // my: 나만의 상점(myShop), nw: 본 업데이트 소식(newsUI), wn: 획득 화면을 본 상품(showWon), ds: 오늘의 상점에서 산 것(dealsOf), cs: 산 카드와 칭호('c2', 't5'), cd와 tt: 끼운 카드와 칭호, n: 도전 과제에서 센 것
const owned = id => FREE_CHARS.includes(id) || !!bag.ch[id];
const taken = id => S?.my?.t != null && S.roster.some(o => o.t === S.my.t && o.id !== myId && o.c === id); // 같은 팀이 이미 고른 캐릭터
const draft = () => S?.mm || S?.bpk, banning = () => S?.ph === 'lobby' && draft()?.at === 1 && !draft().st && S.my?.t != null, banned = id => !!draft()?.ban?.includes(id); // draft: 빠른 매칭 방이거나 밴픽을 하는 학생 방. 밴 차례, 막힌 캐릭터
const gotBag = b => { loadBag(); Object.assign(bag, b); store(bagKey(), bag); recUI(); if (lobbyPanel.dataset.view === 'armory' && !pull && !$('reveal').classList.contains('open')) armoryUI(); if (lobbyPanel.dataset.view === 'deals') dealUI(); martUI(); }; // 서버가 알려 준 코어와 가진 것
let buying = false;
async function buy(d) { // 얻은 것의 목록, 못 샀으면 null
  if (buying) return null; const a = acct; if (!a) { loadBag(); const got = trade(bag, d, BOOK, cardStat(), rosterIds, whoAmI()); if (got) saveBag(); return got; }
  buying = true;
  try { const r = await api('shop', { tok: a.tok, ...d }); if (acct !== a) return null; gotBag(r.bag); return r.got; }
  catch (e) { if (e.code === 401 && acct === a) signOut(e.message); else if (d.op !== 'solo') call1(e.code ? e.message : '서버에 연결하지 못했습니다. 잠시 뒤 다시 해 주세요.'); return null; }
  finally { buying = false; }
}
async function buyChar(id, free) {
  if (!owned(id) && await buy({ op: 'char', id, pick: free })) play('coins');
  if (owned(id)) { peek = null; if (taken(id)) lastSig = ''; else { sel.char = id; pick(); } }
  recUI();
}
let acct = store('acct'); // 로그인한 계정 { id, tok, up: 아직 서버에 못 올린 변화가 있음 }
const whoAmI = () => acct ? acct.id : dev;
const bagKey = () => acct ? 'bag:' + acct.id : 'bag';
let gaveBack = 0; // 이번에 없앤 스킨을 코어로 돌려받은 수. 무기고에 알린다
let ctDirty = false; // bag.n에 아직 저장하지 않은 것이 있나
const loadBag = () => { const b = store(bagKey()); if (b && typeof b === 'object') Object.assign(bag, { c: Math.max(0, Math.floor(+b.c) || 0), own: b.own || {}, ch: b.ch || {}, eq: b.eq || {}, cs: b.cs || {}, n: ctDirty ? bag.n : b.n || {}, cd: b.cd || 1, tt: b.tt || 1, last: b.last || 0, fu: b.fu || 0, tk: b.tk || 0, dr: b.dr || 0, tg: b.tg || {}, pk: b.pk || 0, nw: b.nw || [], wn: b.wn || [], ds: b.ds || [], my: myClean(b.my) }); const n = takeBack(bag); if (n) { gaveBack = n; store(bagKey(), bag); } for (const w in bag.eq) if (!skinLive(bag.eq[w])) delete bag.eq[w]; }, ownList = () => Object.keys(bag.own).filter(skinLive), saveBag = () => { store(bagKey(), bag); pushBag(); }; // 창을 둘 열어도 어긋나지 않게 바꾸기 직전에 다시 읽는다
loadBag();
const dev = store('dev') || Math.random().toString(36).slice(2) + Date.now().toString(36); store('dev', dev); // 이 브라우저의 번호: 창 둘로 양 팀에 들어가면 서버가 한 사람으로 센다
const sendSkins = () => { send({ t: 'skin', eq: bag.eq, cd: bag.cd, tt: bag.tt, rq: bag.n.rq }); if (!local && !gs) send({ t: 'acct', tok: acct && acct.tok, dev }); }; // 로그인한 사람은 누구인지도 알려야 전적이 계정에 쌓인다
let gain = 0, gainWhy = 0; const paid = new Set(); // paid: 창 둘이 다른 방에서 함께 끝나면 bag.last가 번갈아 바뀌어 같은 경기를 또 받는 것을 막는다
async function earn(gid, core, why) { // 이긴 경기마다 한 번만 받는다. 로그인했으면 코어는 서버가 더해서 알려 주고(r.co), 서버 없이 도는 연습전만 달라고 한다
  if (paid.has(gid)) return; paid.add(gid); loadBag();
  if (acct) { if (local && core && !await buy({ op: 'solo', q: S.qk ? 1 : undefined })) return; }
  else { if (bag.last === gid) return; bag.last = gid; bag.c += core; saveBag(); recUI(); }
  gain = core; gainWhy = why; if (core) { play('coins'); }
}
const look = { k: 19, w: 'rifle', n: 5, n0: 5, up: -1e9, fin: 0 }, wname = w => w === 'knife' ? '칼' : WEAPONS[w].name.split(' ').slice(1).join(' '), sname = (k, w) => SKINS[k - 1].n + ' ' + (SKINS[k - 1].as || wname(w));
// 총 사진: 대기실에서는 쉬고 있는 경기 화면 그리기 도구를 빌려 한 장 그리고 2D 캔버스로 옮긴다
const booth = new THREE.Scene(), boothCam = new THREE.PerspectiveCamera(24, 1, .1, 100), boothBg = new THREE.Color();
function onStand(held, turn) { // 총 길이의 가운데를 축으로 세운다. [묶음, 화면에 담을 길이]
  const [end, tail] = held.userData.span || (held.userData.span = (all => [Math.min(...all.map(v => v[0])), Math.max(...all.map(v => v[1]))])([held.userData.gun, ...held.userData.gun.children].filter(m => m.geometry).map(m => { const b = m.geometry.boundingBox || (m.geometry.computeBoundingBox(), m.geometry.boundingBox), z = m === held.userData.gun ? 0 : m.position.z; return [b.min.z + z, b.max.z + z]; }))), len = tail - end + 2.1;
  held.position.set(0, .15, 0); held.position.z = -(end + tail) / 2; const spin = new THREE.Group(); spin.add(held); spin.rotation.set(.12, turn, 0); return [spin, len];
}
// 미리 구워 둔 배경 사진: 무기고에서 초월을 처음 누를 때 새 세계를 통째로 준비하느라 멈추지 않는다. 여기 없는 초월은 그 자리에서 굽는다. 마무리의 세계를 바꾸면 사진도 다시 찍는다
const APEX_STILL = { salt: 'art/fin-saltstill.webp', silk: 'art/fin-silkstill.webp', twinorbit: 'art/fin-twinorbitstill.webp', daybreak: 'art/fin-daybreakstill.webp', zenith: 'art/fin-zenithstill.webp', graduation: 'art/fin-graduationstill.webp', paradox: 'art/fin-paradoxstill.webp', sync: 'art/fin-syncstill.webp', champion: 'art/fin-championstill.webp', moon: 'art/fin-moonstill.webp', zero: 'art/fin-zerostill.webp', inverse: 'art/fin-inversestill.webp', dusk: 'art/fin-duskstill.webp', trident: 'art/fin-tridentstill.webp', ordohand: 'art/fin-ordohandstill.webp', sun: 'art/fin-sunstill.webp', requiem: 'art/fin-requiemstill.webp' };
// 초월의 배경은 마무리에 나오는 새 세계다. 무기고는 한 장을 구워 두고, 뽑기에서는 달이 가려지고 불사조가 날개를 펴는 동안을 그대로 보여 준다
const apexStills = {}, flatRT = (W, H) => new THREE.WebGLRenderTarget(W, H, { colorSpace: THREE.NoColorSpace }), apexBack = d => { if (APEX_STILL[d]) { const T = apexStills[d] || (apexStills[d] = { texture: Object.assign(new THREE.TextureLoader().load(APEX_STILL[d], t => { renderer.initTexture(t); T.ok = 1; }, undefined, () => { delete APEX_STILL[d]; delete apexStills[d]; }), { colorSpace: THREE.NoColorSpace, generateMipmaps: false, minFilter: THREE.LinearFilter }) }); return T.ok ? T.texture : null; } if (!apexStills[d]) { APEX.warm(d); APEX.shot(d, APEX.world(d).still, apexStills[d] = flatRT(1024, 512)); } return apexStills[d].texture; };
let apexRT; const apexLive = (d, t, W, H) => { const k = Math.min(1, 1280 / W), w = Math.round(W * k), h = Math.round(H * k); if (!apexRT || apexRT.width !== w || apexRT.height !== h) { apexRT?.dispose(); apexRT = flatRT(w, h); } return APEX.shot(d, d === 'moon' ? 3 + t * .22 : d === 'sun' ? 2.5 + t * .2 : d === 'sync' ? 3.5 + t * .2 : 3.1 + t * .34, apexRT); };
// 경기 화면을 무기고 칸(gunView)이나 뽑기 창(reveal)으로 옮겨 와 거기에 바로 그린다. 장면마다 2D 캔버스로 옮겨 그리면 그래픽 카드가 끝나기를 기다리느라 멈칫한다
const STAND = { width: 960, height: 420 }, seatHome = renderer.domElement.parentNode;
function seat(host = seatHome) { const el = renderer.domElement; if (el.parentNode !== host) { host.prepend(el); fitView(); } }
function fitView() { const at = renderer.domElement.parentNode; if (at.id === 'gunView') renderer.setDrawingBufferSize(STAND.width, STAND.height, 1); else if (at.id === 'denView' || at.id === 'martView') renderer.setDrawingBufferSize(at.clientWidth || 1, at.clientHeight || 1, 1); else renderer.setDrawingBufferSize(innerWidth, innerHeight, 1); }
let lookHour = null; function hourPreview(spin) { // 무기고의 "마무리 보기": 뒤의 배경이 맵 대신 조각난다. 제로의 총은 그 위에 그대로
  if (lookHour?.t !== look.fin) lookHour = { t: look.fin, five: look.n > 4, at: new THREE.Vector3(8, -2, 0).add(boothCam.position), M: 1, fov: 75, view: Math.PI, room: 1 }; const bg = booth.background, T = Math.max(.001, performance.now() / 1000 - look.fin), fx = zeroSky(look.k), p = boothCam.position.clone(), q = boothCam.quaternion.clone(), v = boothCam.fov, away = fx.shoot?.(lookHour, T, boothCam); lookHour.fov = away ? lookHour.lens : 75; // 경기처럼 카메라가 장면을 도는 동안에는 총을 숨긴다
  fx.draw(lookHour, T, boothCam, { map: () => { spin.visible = false; renderer.render(booth, boothCam); spin.visible = true; }, folk: () => { if (away) return; booth.background = null; renderer.clearDepth(); renderer.render(booth, boothCam); booth.background = bg; }, few: slowWindows > 1 || leanEffects }); boothCam.position.copy(p); boothCam.quaternion.copy(q); boothCam.fov = v; boothCam.updateProjectionMatrix();
}
function shootGun(held, w, k, cv, turn, show = 0) { // show: 둘러보기를 시작한 뒤 초
  const W = cv.width, H = cv.height, [spin, len] = onStand(held, turn);
  booth.clear(); booth.add(spin); const sk = SKINS[k - 1]; booth.backgroundIntensity = sk.t > 4 ? .7 : 1; booth.background = sk.t > 4 && apexBack(sk.deco) || (sk.t === 4 ? skyReady(sk.deco) : boothBg.set(TIERS[sk.t].c).multiplyScalar(.13).lerp(new THREE.Color('#0a1c27'), .6));
  const wide = sk.t > 4 ? sm(show, .1, .9) * (1 - sm(show, 6.2, 7.2)) : 0; // 초월은 둘러보는 동안 물러나 문과 불사조를 다 담는다
  boothCam.aspect = W / H; boothCam.position.set(-Math.max(len / 2 / (Math.tan(.209) * W / H), 3.1 / Math.tan(.209) / 2 * 1.25) * (sk.t > 4 ? 1.12 + .56 * wide : 1), 1.2, 0); boothCam.lookAt(0, -.2 + 1.2 * wide, 0); boothCam.updateProjectionMatrix(); if (show || onShow?.root.parent === held || held.userData.kit) showFrame(held, k, w, show, boothCam);
  const el = renderer.domElement, f = Math.min(1, el.width / W, el.height / H), w1 = Math.floor(W * f), h1 = Math.floor(H * f); // 창이 그림보다 작으면 줄여서 그린다
  renderer.setViewport(0, 0, w1, h1); renderer.setScissor(0, 0, w1, h1); renderer.setScissorTest(true); if (look.fin && cv === STAND) hourPreview(spin); else renderer.render(booth, boothCam);
  if (cv.getContext) cv.getContext('2d').drawImage(el, 0, el.height - h1, w1, h1, 0, 0, W, H);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, el.width, el.height);
}
const photos = {}, photoJobs = []; // 작은 사진은 한 번만 찍어 두고, 한 장면에 하나씩 찍는다
function photo(k, w, small, big) { // big: 오늘의 상점처럼 크게 보이는 곳.  small: 폭 80쯤으로 보이는 아래 줄. 가벼운 모형으로 찍어 스킨을 누를 때 멈칫하지 않는다
  const cv = document.createElement('canvas'); cv.width = big ? 560 : 240; cv.height = big ? 280 : 120; const key = k + w + (small ? '-' : big ? '+' : '');
  if (photos[key]) cv.getContext('2d').drawImage(photos[key], 0, 0); else photoJobs.push({ k, w, cv, key }); return cv;
}
function plainGun(w, k) { // 사진용: 움직이는 부품 없이 한 덩어리로 구운 총
  const held = new THREE.Group(), gun = new THREE.Mesh(bakeHeld(k)(roughly(() => painted(gunModel(w, 50, k), k, castOf(k)))), handMat(k)); if (SKINS[k - 1].t > 1) gun.add(auraFor(gun, k));
  held.add(gun); Object.assign(held.userData, { gun, hands: [] }); return held;
}
let shown = null, shownKey = '', lookT = 0, lookI = 0;
function snap(job) { // 밀린 작은 사진 한 장 찍기
  if (job && (castOf(job.k) || kitOf(job.k)?.own) && ((castOf(job.k) ? castTex(job.k).left > 0 : !kitOf(job.k).ready()) || SKINS[job.k - 1].t > 4 && !apexBack(SKINS[job.k - 1].deco))) { photoJobs.push(job); job = null; } // 그림이 아직 오지 않은 총은 뒤로 미룬다
  if (job) { const held = (job.key.endsWith('-') ? plainGun : bakeGun)(job.w, job.k); moveGun(held, job.k, 4.5, job.w, gunMotion(job.w, SKINS[job.k - 1].t, { k: job.k, show: 1 })); shootGun(held, job.w, job.k, job.cv, .35); photos[job.key] = job.cv; freeGun(held); }
}
function armoryFrame() {
  if (pull) { seat($('reveal')); return pullFrame(); }
  if (lobbyPanel.dataset.view !== 'armory' && !$('reveal').classList.contains('open')) { if (shown) { freeGun(shown); shown = null; shownKey = ''; } if (lobbyPanel.dataset.view === 'deals') snap(photoJobs.shift()); if (lobbyPanel.dataset.view === 'mart') { seat($('martView')); return MART.frame(performance.now(), renderer.domElement.width, renderer.domElement.height); } if (lobbyPanel.dataset.view !== 'den') return seat(); seat($('denView')); return DEN.frame(performance.now(), renderer.domElement.width, renderer.domElement.height); }
  const t = performance.now() / 1000; snap(look.k + look.w === shownKey || $('reveal').classList.contains('open') ? photoJobs.shift() : null); // 큰 총을 굽는 장면에는 사진을 찍지 않는다
  if ($('reveal').classList.contains('open')) return seat();
  seat($('gunView')); const key = look.k + look.w; if (key !== shownKey) { if (shown) freeGun(shown); shown = bakeGun(look.w, look.k); shownKey = key; lookT = t; lookI = 0; }
  const T = SKINS[look.k - 1].t, Z = grows(look.k), len = insOf(T), ins = lookI && t - lookI < len ? t - lookI : 0, hour = Z && look.fin && t - look.fin < 6.5 ? t - look.fin : 0, mo = gunMotion(look.w, T, { k: look.k, eq: Math.min(1, (t - lookT) / EQ[T]), ins: ins / len, sk: SKINS[look.k - 1].deco, ...Z && { show: 1, ev: { from: look.n0, to: look.n, t: t - look.up }, zh: hour ? { t: hour } : undefined } }); if (look.fin && !hour) look.fin = 0; moveGun(shown, look.k, t, look.w, mo); shootGun(shown, look.w, look.k, STAND, matchMedia('(prefers-reduced-motion:reduce)').matches ? .35 : Math.sin(t * .6) * .75, ins);
}
let takeSure = ''; // 선택권으로 받기를 한 번 누른 스킨
let skinSure = ''; // 사기를 한 번 누른 스킨: 한 번 더 눌러야 산다
const topOf = s => s.role ? Math.max(...SKINS.filter(q => q.grade === s.grade).map(q => q.t)) : s.t;
function armoryUI() {
  const T = SKINS[look.k - 1], has = bag.own[look.k + kin(look.w)], worn = bag.eq[look.w] === look.k, two = twinOf(look.w), all = skinTotal(bag.own), left = all - ownList().length;
  $('ownN').textContent = `${ownList().length} / ${all}`; $('coreN').textContent = `코어 ${bag.c}`; $('backP').hidden = !gaveBack; $('backP').textContent = `스킨 종류를 줄이면서 가지고 있던 ${gaveBack}개가 없어졌고, 하나에 ${SKIN_BACK}씩 코어 ${gaveBack * SKIN_BACK}을 돌려드렸습니다.`;
  $('draw1').textContent = freeLeft(bag) > 0 ? `무료 1번 뽑기 · ${freeLeft(bag)}번 남음` : `1번 뽑기 · ${DRAW_COST}`; $('draw10').textContent = freeLeft(bag) >= 10 ? '무료 10번 뽑기' : `10번 뽑기 · ${DRAW10_COST}`; $('draw1').disabled = !canDraw(1) || left < 1; $('draw10').disabled = !canDraw(10) || left < 10;
  for (const t of TICKETS) { const b = $('tick' + t); b.hidden = !hasTicket(bag, t) || !tierLeft(bag.own, t).length || !acct && $('acct').hidden; b.style.setProperty('--c', TIERS[t].c); b.textContent = `${TIERS[t].n} 뽑기권 ${ticketsOf(bag, t)}장`; }
  const gift = giftUI(); if (!$('gift').hidden) { const c = photo(gift, 'rifle'); c.id = 'giftPic'; $('giftPic').replaceWith(c); } $('lines').textContent = '';
  for (let t = TIERS.length - 1; t >= 0; t--) for (const own of [...new Set(SKINS.filter(s => s.grade && (GRAD_OPEN || !s.ask) && t === topOf(s)).map(s => s.grade)), undefined]) { // 높은 등급부터. 제 이름의 등급(grade)이 있는 스킨은 따로 묶는다. role이 있으면 등급이 달라도 한 묶음
    const h = document.createElement('h3'); h.textContent = (own || TIERS[t].n) + (TIERS[t].cost ? ` · 코어 ${TIERS[t].cost}` : ''); h.className = 't' + t; h.style.setProperty('--c', TIERS[t].c); $('lines').append(h);
    SKINS.forEach((s, i) => { if (topOf(s) !== t || s.grade !== own || s.t > 5 && giftSoon(s) && !gunsOf(s).some(w => bag.own[i + 1 + w]) || s.gift && gift !== i + 1 && !giftSoon(s) && !SKIN_GUNS.some(w => bag.own[i + 1 + w])) return; const b = document.createElement('button'), n = document.createElement('small'); n.textContent = giftSoon(s) ? `${+s.from.slice(8)}일부터` : `${SKIN_GUNS.filter(w => bag.own[i + 1 + w]).length}/${s.pick ? 1 : gunsOf(s).length}`; const nm = document.createElement('span'); const [nm1, sn] = s.n.split(' 시즌 '); nm.textContent = nm1; if ((s.gift || s.cup) && s.grade !== '대회') { const g = document.createElement('i'); g.textContent = s.role ? s.role : s.t > 5 ? sn ? '시즌 ' + sn : '시즌' : s.ask ? '허락' : s.cup ? '대회' : '한정'; nm.append(g); } b.append(nm, n); b.style.setProperty('--c', TIERS[s.t].c); b.classList.toggle('on', look.k === i + 1); b.onclick = () => { look.k = i + 1; look.fin = 0; look.n = look.n0 = 5; if (!gunsOf(s).includes(kin(look.w))) look.w = gunsOf(s)[0]; photoJobs.length = 0; const y = $('lines').scrollTop; armoryUI(); $('lines').scrollTop = y; }; $('lines').append(b); });
  }
  const G = TIERS[T.t]; $('gunView').style.setProperty('--c', G.c); $('gunName').textContent = sname(look.k, look.w); $('gunName').className = $('gunView').className = 't' + T.t; $('gunDesc').textContent = `${gradeOf(T)} · ${T.d}` + (T.cup ? `. 받는 방법: ${T.how}. 뽑기에서는 나오지 않습니다.` : '');
  const full = has ? 0 : skinCost(look.k, kin(look.w)), cost = full && priceOf(bag, whoAmI(), look.k, kin(look.w)), short = cost - bag.c; if (!cost || short > 0 || skinSure !== look.k + look.w) skinSure = '';
  $('wear').textContent = cost ? short > 0 ? `코어 ${cost} · ${short} 부족` : skinSure ? `한 번 더 누르면 구매 · ${cost}` : cost < full ? `${myShop(bag, whoAmI()).some(o => o.open && o.k === look.k && o.w === kin(look.w) && o.cost === cost) ? '나만의' : '오늘의'} 상점 ${100 - cost / full * 100}% 할인 · 코어 ${cost}` : `코어 ${cost}으로 사기` : !has ? giftSoon(T) ? `${+T.from.slice(5, 7)}월 ${+T.from.slice(8)}일부터 획득 가능` : T.win ? until(T.till) ? `${until(T.till)} ${T.win}승` : `시즌 ${T.from ? 2 : 1} 종료` : T.ask ? !acct ? '로그인하고 요청하기' : gradSt?.st === 'ask' ? '요청함 · 허락을 기다리는 중' : '요청하기' : T.role ? '받은 사람만' : T.cup ? '대회 상품' : T.gift ? '아직 없음' : '뽑기로만 획득' : worn ? '장착 해제' : two && bag.eq[two] === look.k ? '이 총으로 옮겨 끼우기' : '장착'; $('wear').disabled = !has && (T.ask ? !acct || gradSt?.st === 'ask' || gradBusy : !cost || short > 0); gradUI(T); $('wear').classList.toggle('on', !!worn || !!skinSure);
  $('send').hidden = !acct || !skinCost(look.k, kin(look.w));
  const key = look.k + look.w, free = !!acct && canChoose(bag, look.k, kin(look.w)); if (!free || takeSure !== key) takeSure = ''; $('take').hidden = !free; $('take').textContent = takeSure ? `한 번 더 누르면 ${T.n} 받기` : `선택권으로 받기 · ${chooseLeft(bag)}장`;
  $('gunRow').textContent = ''; $('steps').hidden = !grows(look.k); [...$('steps').children].forEach((b, i) => b.setAttribute('aria-pressed', i === look.n));
  for (const w of gunsOf(T)) { const b = document.createElement('button'); b.append(photo(look.k, w, true), T.as || wname(w)); b.title = sname(look.k, w); b.className = (bag.own[look.k + w] ? '' : 'lock ') + (w === kin(look.w) ? 'on ' : '') + (bag.eq[w] === look.k || bag.eq[twinOf(w)] === look.k ? 'worn' : ''); b.onclick = () => { look.w = w; photoJobs.length = 0; armoryUI(); }; $('gunRow').append(b); }
  $('pair').hidden = !two; $('pair').replaceChildren(...!two ? [] : [kin(look.w), twinOf(kin(look.w))].map(w => { const b = document.createElement('button'), k = bag.eq[w], s = document.createElement('small'); s.textContent = k ? SKINS[k - 1].n + ' 장착 중' : '기본 모습'; b.append(WEAPONS[w].name, s); b.setAttribute('aria-pressed', w === look.w); b.onclick = () => { look.w = w; photoJobs.length = 0; armoryUI(); }; return b; }));
}
const giftDone = k => SKIN_GUNS[SKINS[k - 1].pick ? 'some' : 'every'](w => bag.own[k + w]), giftLeft = () => { const k = giftOf(); return k && !giftDone(k) ? k : 0; }; // pick: 11종 가운데 하나만 받는 선물이라 하나라도 있으면 끝
const gradWait = () => gradSt?.list?.filter(r => r.k === 'ask93').length || 0; // 관리자가 답할 요청
function giftUI() { // 기간 안에 아직 받지 않은 선물이 있으면 무기고 위와 첫 화면에 알린다
  const k = giftLeft(), s = SKINS[k - 1], tick = acct ? TICKETS.filter(t => hasTicket(bag, t) && tierLeft(bag.own, t).length) : [], pickN = acct ? chooseLeft(bag) : 0; $('gift').hidden = !k; $('armBtn').textContent = pickN ? `스킨 선택권 ${pickN}장` : k ? s.pick ? '신년 신화 스킨 무료' : '크리스마스 신화 스킨 무료' : tick.length ? tick.map(t => TIERS[t].n).join('·') + ' 뽑기권' : freeLeft(bag) > 0 ? `무료 뽑기 ${freeLeft(bag)}번` : '총 스킨 뽑기'; $('armBtn').classList.toggle('free', !!pickN || !!k || !!tick.length || freeLeft(bag) > 0);
  if (k) { const [, m, d] = s.gift.split('-'); $('giftName').textContent = s.n; $('gift').classList.toggle('ram', !!s.pick); $('claim').textContent = s.pick ? '골라서 받기' : '무료로 받기'; $('giftDesc').textContent = `${s.pick ? '총 10종과 칼 가운데 하나를 골라 받습니다.' : '총 10종과 칼까지 모두 드립니다.'} ${+m}월 ${+d}일까지 받을 수 있고, 받은 스킨은 계속 쓸 수 있습니다.`; }
  if (gradSt?.who !== acct?.id) gradSt = null; if (GRAD_OPEN && acct && !gradSt && !gradBusy) askGrad(); if (gradWait()) $('armBtn').textContent = `졸업 요청 ${gradWait()}명`;
  return giftOf();
}
$('claim').onclick = () => {
  const k = giftLeft(); if (!k) return armoryUI(); if (SKINS[k - 1].pick) return pickGift(k); takeGift(k);
};
// 졸업: 로그인한 사람이 요청하면 관리자가 무기고에서 허락하거나 거절한다. 누가 관리자인지는 서버(prize.js)가 정하고, 관리자에게만 목록(list)을 준다
let gradSt = null, gradBusy = false;
async function askGrad(op = 'my', id) {
  if (!acct || gradBusy) return; const who = acct.id; gradBusy = true; let err = '';
  try { const r = await api('prize', { tok: acct.tok, op, id }); if (acct?.id === who) gradSt = { ...r, who }; } catch (e) { err = e.code ? e.message : '서버에 연결하지 못했습니다. 다시 눌러 주세요.'; gradSt ||= { st: '', who }; }
  gradBusy = false; if (acct?.id !== who) return; giftUI(); if (lobbyPanel.dataset.view === 'armory') { armoryUI(); if (err && op !== 'my') $('gradSay').textContent = err; }
}
function gradUI(T) {
  const L = T.ask && gradSt?.list, box = $('gradBox'); box.hidden = !T.ask; box.replaceChildren(); if (!T.ask) return;
  const say = document.createElement('p'); say.id = 'gradSay'; say.setAttribute('role', 'status'); box.append(say); if (!L) return;
  for (const [k, title, none, acts] of [['ask93', '요청한 사람', '기다리는 요청이 없습니다.', [['ok', '허락'], ['no', '거절']]], ['93', '받은 사람', '', [['back', '거두기']]]]) { const rows = L.filter(r => r.k === k); if (!rows.length && !none) continue;
    const h = document.createElement('h4'); h.textContent = `${title} ${rows.length}명`; box.append(h); if (!rows.length) { const p = document.createElement('p'); p.textContent = none; box.append(p); }
    for (const r of rows) { const p = document.createElement('p'), s = document.createElement('span'); s.textContent = r.nm && r.nm !== r.id ? `${r.nm} (${r.id})` : r.id; p.append(s); for (const [op, t] of acts) { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => op === 'ok' ? askGrad(op, r.id) : b.dataset.t ? askGrad(op, r.id) : (b.dataset.t = 1, b.textContent = '한 번 더'); p.append(b); } box.append(p); } }
}
setInterval(() => { if (gradSt?.list && lobbyOpen && !document.hidden) askGrad(); }, 60000); // 관리자의 화면만 새 요청을 1분마다 본다
// 대회 상품: 누가 받았는지는 서버만 안다. 접속할 때와 바뀔 때 알려 주면(r.won) 그대로 맞추고, 처음 보는 상품은 대기실에 있을 때 보여 준다
let wonNew = false;
function setWon(ks) {
  if (!acct) return; gradSt = null; loadBag(); SKINS.forEach((s, i) => { if (s.cup) for (const w of gunsOf(s)) { const k = i + 1 + w; if (ks.includes(k)) bag.own[k] = 1; else { delete bag.own[k]; for (const o of [w, twinOf(w)]) if (bag.eq[o] === i + 1) delete bag.eq[o]; } } });
  { const st = cardStat(); if (CARDS[bag.cd]?.prize && !cardGot('c', bag.cd, st)) bag.cd = 1; if (TITLES[bag.tt]?.prize && !cardGot('t', bag.tt, st)) bag.tt = 1; }
  store(bagKey(), bag); wonNew = true; if (lobbyPanel.dataset.view === 'armory') armoryUI(); if (lobbyPanel.dataset.view === 'card') profUI();
}
const wonList = () => Object.keys(bag.own).filter(k => SKINS[parseInt(k) - 1]?.cup);
function showWon() { // 상품 하나는 한 사람에게 한 번만 뜬다. 본 것은 계정(bag.wn)에 적어 다른 기기에서도, 브라우저 기록이 지워져도 다시 안 뜬다. 그래서 계정을 다 읽은 뒤(newsOk)에 본다
  if (!newsOk || ADMIN || pull || spec || S.my?.t != null && S.ph !== 'lobby' || $('pick').open || $('news').open || document.querySelector('.scene, .trailer') || $('reveal').classList.contains('open')) return; wonNew = false; if (!acct) return;
  loadBag(); const key = 'won:' + acct.id, seen = [...new Set([...bag.wn, ...store(key) || [], ...Object.entries(bag.eq).map(([w, k]) => k + kin(w))])], got = wonList().filter(k => !seen.includes(k) && (!SKINS[parseInt(k) - 1].ask || k.endsWith('rifle'))).flatMap(k => [{ k: parseInt(k), w: k.replace(/^\d+/, '') }, ...Object.keys(CARDS).filter(c => CARDS[c].prize === k).map(c => ({ cd: +c }))]); const saw = [...new Set([...bag.wn, ...wonList()])]; store(key, saw); if (saw.length > bag.wn.length) { bag.wn = saw; saveBag(); } if (!got.length) return; // 끼운 적이 있는 총도 본 것으로 친다
  const words = Object.keys(TITLES).filter(t => got.some(g => g.k && TITLES[t].prize === g.k + g.w)).map(Number); wonQ.push(...words.map(t => TITLES[t])); // 칭호는 상품 화면을 닫으면 알림으로 뜬다. 우승 칭호가 뒤라 모두 장착하면 그것을 낀다
  startPull(got, () => showGot(got, got.length, got.length + words.length > 1 ? '모두 장착' : '장착', false, () => { loadBag(); for (const g of got) if (g.cd) { if (cardGot('c', g.cd, cardStat()) && !(bag.cd === 301 && g.cd === 302)) bag.cd = g.cd; } else if (bag.own[g.k + g.w]) putOn(bag, g.w, g.k); for (const t of words) if (cardGot('t', t, cardStat())) bag.tt = t; saveBag(); sendSkins(); $('reveal').classList.remove('open'); photoJobs.length = 0; armoryUI(); }));
}
function pickGift(k) { // 11종 가운데 하나를 고르고, 한 번 더 확인한 뒤에 받는다
  let sel = ''; const box = $('pickGuns'), say = () => { $('pickSay').textContent = sel ? `선택: ${sname(k, sel)}. 한 번 받으면 다른 무기로 바꿀 수 없습니다.` : '11종 가운데 하나만 받을 수 있습니다. 받을 무기를 고르세요.'; $('pickOk').disabled = !sel; $('pickOk').textContent = sel ? wname(sel) + ' 받기' : '무기를 고르세요'; };
  $('pickT').textContent = SKINS[k - 1].n + ' 고르기'; box.textContent = ''; for (const w of SKIN_GUNS) { const b = document.createElement('button'); b.type = 'button'; b.append(photo(k, w), wname(w)); b.setAttribute('aria-pressed', 'false'); b.onclick = () => { sel = w; for (const o of box.children) o.setAttribute('aria-pressed', String(o === b)); say(); }; box.append(b); }
  $('pick').className = ''; $('pickNo').textContent = '다음에 받기'; $('pickOk').onclick = () => { $('pick').close(); loadBag(); if (sel && giftLeft() === k) takeGift(k, sel); else armoryUI(); }; say(); $('pick').showModal();
}
$('pickNo').onclick = () => $('pick').close();
$('send').onclick = async () => { // 보고 있는 스킨을 코어로 사서 친구에게 보낸다. 규칙은 서버(social.js의 give)가 본다
  const { k } = look, w = kin(look.w), a = acct; $('send').disabled = true; await social(); $('send').disabled = false; if (!soc || acct !== a || lobbyPanel.dataset.view !== 'armory' || $('pick').open) return;
  const cost = skinCost(k, w), short = cost - bag.c, box = $('pickGuns'); let to = null;
  const say = () => { $('pickSay').textContent = !soc.friends.length ? '아직 친구가 없습니다. 친구 화면에서 먼저 친구를 추가하세요.' : short > 0 ? `코어 ${cost}이 필요합니다. ${short} 부족합니다.` : to ? `받는 사람: ${to.nm}. 코어 ${bag.c}에서 ${bag.c - cost}이 됩니다. 보낸 선물은 되돌릴 수 없습니다.` : '받을 친구를 고르세요. 선물은 하루에 한 번 보낼 수 있습니다.'; $('pickOk').disabled = !to || short > 0; $('pickOk').textContent = `코어 ${cost}으로 보내기`; };
  $('pickT').textContent = `${sname(k, w)} 선물하기`; box.replaceChildren(...soc.friends.map(o => { const b = document.createElement('button'); b.type = 'button'; b.textContent = o.nm; b.setAttribute('aria-pressed', 'false'); b.onclick = () => { to = o; for (const x of box.children) x.setAttribute('aria-pressed', String(x === b)); say(); }; return b; }));
  $('pick').className = 'send'; $('pickNo').textContent = '닫기'; $('pickOk').onclick = async () => { $('pick').close(); if (await social('give', { code: to.code, k, w })) play('coins'); }; say(); $('pick').showModal();
};
const showOne = got => { const [g] = got; startPull(got, () => showGot(got, 1, '장착', false, () => { loadBag(); if (bag.own[g.k + g.w]) putOn(bag, g.w, g.k); saveBag(); sendSkins(); $('reveal').classList.remove('open'); photoJobs.length = 0; armoryUI(); })); }; // 스킨 하나를 연출과 함께 보여 주고 바로 끼울 수 있게 한다
async function takeGift(k, w) {
  const got = await buy({ op: 'gift', w }), one = !!w; if (!got) return armoryUI();
  startPull(one ? got : got.filter(g => g.w === 'rifle'), () => { showGot(got, one ? 1 : 6, one ? '장착' : '모두 장착', false, () => { loadBag(); for (const w of SKIN_GUNS) if (bag.own[k + w]) putOn(bag, w, k); saveBag(); sendSkins(); $('reveal').classList.remove('open'); photoJobs.length = 0; armoryUI(); }); if (!one) look.w = 'rifle'; });
}
$('odds').textContent = '한 번 뽑을 때 확률'; for (const T of TIERS) { if (!T.p) continue; const b = document.createElement('b'); b.textContent = `${T.n} ${T.p}%`; b.className = 't' + TIERS.indexOf(T); b.style.setProperty('--c', T.c); $('odds').append(b); }
$('odds').append('　이미 가진 스킨과 기간 한정 스킨은 나오지 않습니다. 전설까지는 골라서 바로 살 수도 있습니다. 성능은 모두 같습니다.');
$('gunView').onclick = () => { look.fin = 0; lookI = performance.now() / 1000; };
for (let i = 0; i < 7; i++) { const b = document.createElement('button'); b.textContent = i < 6 ? i + '단계' : '마무리 보기'; b.onclick = () => { const t = performance.now() / 1000, d = SKINS[look.k - 1].deco; lookI = 0; if (i > 5) { look.fin = t; bakeApex(d); play('x_' + d + 'fin', .8); } else { look.fin = 0; look.n0 = i === look.n + 1 ? look.n : i; look.n = i; look.up = t; if (look.n0 !== i) play('x_' + d + 'up' + i, .8); } armoryUI(); }; $('steps').append(b); }
$('wear').onclick = () => { loadBag(); if (!bag.own[look.k + kin(look.w)]) return SKINS[look.k - 1].ask ? askGrad('ask') : buySkin(look.k, look.w); if (bag.eq[look.w] === look.k) delete bag.eq[look.w]; else putOn(bag, look.w, look.k); saveBag(); sendSkins(); photoJobs.length = 0; armoryUI(); };
$('take').onclick = async () => { // 되돌릴 수 없어 두 번 누르게 한다
  const { k, w } = look; if (takeSure !== k + w) { takeSure = k + w; return armoryUI(); }
  takeSure = ''; const got = await buy({ op: 'choose', k, w: kin(w) }); if (got) showOne(got); else armoryUI();
};
async function buySkin(k, w, ui = armoryUI) { // 처음 누르면 값을 다시 보여 주고, 한 번 더 누르면 사서 바로 끼운다
  if (skinSure !== k + w) { skinSure = k + w; return ui(); }
  skinSure = ''; if (await buy({ op: 'skin', k, w: kin(w), c: priceOf(bag, whoAmI(), k, kin(w)) })) { play('coins'); loadBag(); putOn(bag, w, k); saveBag(); sendSkins(); photoJobs.length = 0; }
  ui();
}
// 진열하는 총: 움직이는 부품 없이 한 덩어리 (내 방, 나만의 상점)
const caseGun = (w, k) => { const m = new THREE.Mesh(bakeParts(roughly(() => k ? painted(gunModel(w, 50, k), k, castOf(k)) : gunModel(w, 50))), gunMat(k)); if (!k) return m; if (castOf(k)) castTex(k); if (SKINS[k - 1].t > 1) m.add(auraFor(m, k)); return m; };
// 오늘의 상점
let dealDay = 0;
function dealUI() {
  const L = dealsOf(bag, whoAmI()).map(o => { const cost = priceOf(bag, whoAmI(), o.k, o.w); return { ...o, cost, off: 100 - cost / o.was * 100 }; }); martUI(); dealDay = dayOf(Date.now()); photoJobs.length = 0; dealClock(); $('dealC').textContent = `코어 ${bag.c}`; $('dealNone').hidden = !!L.length;
  $('dealL').replaceChildren(...L.map(({ k, w, off, was, cost }) => {
    const mk = (tag, text, ...kids) => { const e = document.createElement(tag); e.append(text, ...kids); return e; }, G = TIERS[SKINS[k - 1].t], has = bag.own[k + w], short = cost - bag.c, sure = skinSure === k + w && !has && short <= 0;
    const see = mk('button', photo(k, w, false, true), mk('em', `${off}% 할인`)), go = mk('button', has ? '구매 완료' : short > 0 ? `코어 ${short} 부족` : sure ? '한 번 더 누르면 구매' : '구매'), card = mk('article', see, mk('small', G.n), mk('h3', SKINS[k - 1].n), mk('p', SKINS[k - 1].as || wname(w)), mk('div', mk('s', was), mk('b', `코어 ${cost}`)), go);
    see.className = 'see'; see.setAttribute('aria-label', sname(k, w) + ' 자세히 보기'); see.onclick = () => { look.w = w; openView('armory'); look.k = k; armoryUI(); };
    go.className = 'cta'; go.disabled = !!has || short > 0; go.classList.toggle('sure', sure); go.onclick = async () => { await buySkin(k, w, dealUI); $('dealL').children[L.findIndex(o => o.k === k && o.w === w)]?.lastChild.focus(); }; card.style.setProperty('--c', G.c); return card;
  }));
}
function dealClock() { const m = Math.ceil(((dayOf(Date.now()) + 1) * 864e5 - 324e5 - Date.now()) / 6e4); $('dealT').textContent = `새 상품까지 ${m >= 60 ? Math.floor(m / 60) + '시간 ' : ''}${m % 60}분`; }
setInterval(() => { if (lobbyPanel.dataset.view === 'deals') dayOf(Date.now()) !== dealDay ? dealUI() : dealClock(); }, 5000);
// 나만의 상점(public/vault.js): 열린 날에만 들어간다
const myWhen = ms => { const d = new Date(ms + 324e5); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${'일월화수목금토'[d.getUTCDay()]}요일`; }, leftFor = ms => { const m = Math.max(1, Math.ceil(ms / 6e4)), h = Math.floor(m / 60); return h >= 24 ? `${Math.floor(h / 24)}일 ${h % 24}시간` : h ? `${h}시간 ${m % 60}분` : `${m}분`; };
let martTurn = 0; const myGun = () => { const w = Object.keys(WEAPONS).filter(w => w !== 'knife' && bag.eq[w]).sort((a, b) => SKINS[bag.eq[b] - 1].t - SKINS[bag.eq[a] - 1].t)[0] || 'rifle'; return [w, bag.eq[w] || 0]; }; // 쏘는 총: 끼운 스킨 가운데 가장 높은 등급
function martUI() {
  const now = Date.now(), on = myTurn(now), t = myNext(now), L = myShop(bag, whoAmI(), now), shut = L.filter(o => !o.open).length; $('dealBtn').lastChild.textContent = shut || ''; $('martGo').disabled = !on; $('martGo').classList.toggle('on', !!on);
  $('martGo').children[1].textContent = on ? shut ? `내 총으로 자물쇠 ${shut}개를 쏴서 여세요. 30~60% 할인` : '금고를 모두 열었습니다. 닫힐 때까지 살 수 있습니다' : `${myWhen(t)}에 열립니다. 이틀에 한 번, 하루 동안 엽니다`; $('martGo').children[2].textContent = on ? `${leftFor(t - now)} 남음 →` : '';
  if (lobbyPanel.dataset.view !== 'mart') return; if (on !== martTurn) return openView(on ? 'mart' : 'deals'); $('martC').textContent = `코어 ${bag.c}`; $('martT').textContent = `${myWhen(t - 1)} 밤 12시까지 · ${leftFor(t - now)} 남음`; MART.ui();
}
$('martGo').onclick = () => openView('mart'); $('martBack').onclick = () => openView('deals'); setInterval(() => { const v = lobbyPanel.dataset.view; if (lobbyOpen && (v === 'deals' || myTurn() !== martTurn || v === 'mart' && !$('martL').contains(document.activeElement))) martUI(); }, 5000);
const MART = window.vault(THREE, { $, pm, bake: bakeParts, sky: skyMat, SKINS, TIERS, play, calm: () => calmEye, time: t => { skinTime.value = t; }, render: (s, c) => renderer.render(s, c), cross: () => crossPic(OPT).toDataURL(), list: () => myShop(bag, whoAmI()),
  tag: (n, cls, txt) => { const e = document.createElement(n); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }, mine: myGun, shot: () => { audio(); const [w, k] = myGun(); gunSound(0, w, 0, k); },
  gun: caseGun, unlock: async m => { while (buying) await new Promise(ok => setTimeout(ok, 80)); const ok = !!await buy({ op: 'unlock', m }); martUI(); return ok; },
  card: ({ k, w, was }) => { // 이름, 값, 사는 단추
    const mk = (t, c, ...kids) => { const e = document.createElement(t); if (c) e.className = c; e.append(...kids); return e; }, has = bag.own[k + w], cost = priceOf(bag, whoAmI(), k, w), short = cost - bag.c, sure = skinSure === k + w && !has && short <= 0, go = mk('button', 'cta' + (sure ? ' sure' : ''), has ? '구매 완료' : short > 0 ? `${short} 부족` : sure ? '한 번 더' : '구매'), see = mk('button', 'see', mk('b', '', SKINS[k - 1].n));
    see.setAttribute('aria-label', sname(k, w) + ' 무기고에서 자세히 보기'); see.onclick = () => { look.w = w; openView('armory'); look.k = k; armoryUI(); }; go.disabled = !!has || short > 0; go.setAttribute('aria-label', `${sname(k, w)} ${go.textContent}`); go.onclick = () => buySkin(k, w, martUI); return mk('div', 'it', see, mk('span', '', mk('s', '', was), `코어 ${cost}`), mk('small', '', `${TIERS[SKINS[k - 1].t].n} · ${SKINS[k - 1].as || wname(w)}`), go);
  } });
for (const t of TICKETS) $('tick' + t).onclick = async () => { // 로그인해야 쓴다: 브라우저를 바꿔 가며 계속 받지 못하게
  if (!acct) return openLogin('뽑기권은 아이디로 들어와야 쓸 수 있습니다.');
  const got = await buy({ op: 'ticket', t }); if (!got) return armoryUI(); showOne(got);
};
const canDraw = n => freeLeft(bag) >= n || bag.c >= (n === 10 ? DRAW10_COST : DRAW_COST);
async function draw(n) { // free를 밝혀 보낸다: 다른 창에서 무료를 다 썼을 때 모르고 코어를 쓰지 않게
  const got = await buy({ op: 'draw', n, free: freeLeft(bag) >= n }); if (!got) return; // 결과를 먼저 저장하고 보여 준다: 창을 닫아도 사라지지 않는다
  startPull(got, () => showGot(got, n === 10 ? 5 : 1, `한 번 더 · ${freeLeft(bag) >= n ? '무료' : n === 10 ? DRAW10_COST : DRAW_COST}`, !canDraw(n), () => draw(n)));
}
const pullTier = g => g.cd ? CARDS[g.cd].t : SKINS[g.k - 1].t; // 뽑기에서 나온 것은 스킨 { k, w } 아니면 배너 { cd }
function showGot(got, cols, label, off, again) { // 얻은 스킨을 카드로 펼친다
  photoJobs.length = 0; audio();
  $('cards').style.setProperty('--n', cols); $('cards').textContent = '';
  got.forEach((g, i) => { const t = pullTier(g), G = TIERS[t], d = document.createElement('div'), s = document.createElement('small'); s.textContent = g.k ? gradeOf(SKINS[g.k - 1]) : G.n; d.className = 't' + t; d.style.setProperty('--c', G.c); d.style.setProperty('--i', i); d.append(...g.cd ? [cardEl(g.cd, 0, null, false), s, CARDS[g.cd].n] : [photo(g.k, g.w), s, sname(g.k, g.w)]); $('cards').append(d);
    setTimeout(() => { for (let j = 0; j <= t; j++) chime(440 * 1.26 ** j, .4 + t * .06, 0, j * .06); if (t > 2) play('reveal', .5 + t * .1, 0, { rate: 1.2 - t * .06 }); }, i * 130); if (t > 4 && g.k) setTimeout(() => cry(g.k, .8, 0), 300 + i * 130); });
  const best = got.reduce((a, g) => pullTier(g) > pullTier(a) ? g : a); $('cards').classList.toggle('wide', !!best.cd); if (best.cd) { prof.tab = 'c'; prof.c = best.cd; } else Object.assign(look, best);
  $('again').textContent = label; $('again').disabled = off; $('again').onclick = again; $('reveal').classList.add('open'); $('revealOk').focus(); if (best.cd) return profUI(); armoryUI();
  photoJobs.sort((a, b) => $('cards').contains(b.cv) - $('cards').contains(a.cv));
}
