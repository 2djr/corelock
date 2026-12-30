// 몰래 쓰는 스킬(투명화, 덫, 감지기, 정찰): 적에게는 가까이에서만 들린다. 우리 팀에는 그대로
const SNEAK = new Set(['corvin2', 'geumeum1', 'geumeum2', 'veil3', 'veil1', 'haze2', 'sona1', 'sona2', 'scout1', 'fuse1', 'warden1', 'hawk0', 'hawk1', 'arc2', 'mirror2']);
// 쓴 사람에게 한동안 남는 강화 상태: [몇 초, 그리기]. P(모양, 1초에 몇 개, 옵션)는 그 사람 자리에 뿌리고, g는 총을 든 앞쪽
const BUFFX = {
  bolt3: [6, P => { P('zap', 26, { hr: 34, r: 11, life: [.1, .2], s: [13, 8], c: ['#ffb070', '#ffffff'], w: .1 }); P('spark', 26, { hr: 30, r: 10, up: [20, 90], life: [.3, .55], s: [2.6, 1], c: ['#ff5a3c', '#ffd27a'], st: 1.6 }); }],
  mirror3: [4, P => P('star', 9, { hr: 36, r: 13, edge: 1, life: [.2, .45], s: [8, 1], c: ['#e6ccff', '#ffffff'], spin: 4 })],
  iron2: [3, P => P('plus', 9, { hr: 16, r: 10, up: [24, 46], life: [.6, .9], s: [4.4, 3], c: ['#4fe88a', '#c8ffd6'], rot: 0 })],
  sona2: [6, P => P('ring', 2.4, { r: 2, life: [.7, .9], s: [6, 26], c: ['#ffc55c', '#ff8a9a'], a: .7 })],
  arc2: [2, P => P('star', 20, { h: 36, hr: 5, r: 8, life: [.2, .35], s: [12, 3], c: ['#ff8a1e', '#ffe0a8'], spin: 3 })],
  gard2: [4, P => { P('hex', 11, { hr: 26, r: 15, edge: 1, up: [2, 10], life: [.5, .8], s: [8, 6], c: ['#ffc83a', '#fff0b8'], rot: 0, w: .2 }); P('spark', 5, { r: 13, edge: 1, up: [40, 90], life: [.3, .5], s: [1.8, .8], c: ['#ffd257'], st: 1.4 }); }],
  hawk1: [8, (P, g) => P('star', 6, { ...g, r: 2, life: [.2, .4], s: [9, 2], c: ['#6fa0ff', '#ffe08a'], spin: 3 })],
  ember2: [4, (P, g) => { P('flame', 28, { ...g, r: 4, up: [18, 40], life: [.28, .45], s: [9, 5], c: ['#ff7a1f', '#ffb52e'] }); P('spark', 6, { ...g, r: 4, up: [40, 90], life: [.3, .5], s: [1.4, .7], c: ['#ffd27a'], v: 20, st: 1 }); }],
  ferro2: [4, P => { P('spark', 16, { h: -2, hr: 2, r: 13, up: [-90, -30], life: [.25, .45], s: [2, .8], c: ['#7ab8ff', '#e6f1ff'], st: 1.2 }); P('ring', 2, { h: -3, r: 1, life: [.4, .6], s: [12, 26], c: ['#7ab8ff'], a: .5 }); }],
  simji2: [10, P => P('glow', 9, { h: 2, hr: 40, r: 17, edge: 1, up: [8, 20], life: [.6, 1], s: [2.2, 1], c: ['#fff6e4', '#ffb347'] })],
  hanul4: [3, P => P('petal', 8, { r: 16, edge: 1, up: [10, 40], life: [.5, .9], s: [4, 2], c: ['#ff6b7d', '#fff4e4'], spin: 5 })],
  howser2: [60, P => { P('ring', 1.6, { r: 1, life: [.7, .9], s: [22, 25], c: ['#ffa24a'], a: .55 }); P('hex', 3, { r: 18, edge: 1, up: [4, 12], life: [.5, .8], s: [4, 3], c: ['#ffa24a', '#c9d3dc'], rot: 0 }); }]
};
function kitSeen([id, k, x0, y0, x, y, ...ids], now, c) { // 요원이 스킬을 쓴 순간: 소리와 몸짓은 모두에게, 빛은 그 사람이 보일 때만
  const man = S.roster.find(o => o.id === id), who = man && { ...man, c: c || man.c }, mine = id === myId, q = others.get(id); if (!who || !HUE[who.c]) return; // c: 코빈이 훔쳐 쓴 스킬의 원래 주인
  if (who.c === 'simji' && k === 1 && ids.includes(myId)) { gripT = now + 2000; if (!mine) note(`${who.n} 님이 손을 내밀었습니다`); }
  if (who.c === 'dan' && k === 1) danCuts[id] = now;
  const [A, B, , shape] = HUE[who.c], key = who.c + k, ult = k === 3, near = Math.hypot(x0 - me.x, y0 - me.y) < 1600;
  if (!mine) { at('c_' + who.c + 'QECXRT'[k], { x: x0, y: y0 }, SNEAK.has(key) && who.t !== S.my?.t ? 400 : ult ? 1500 : 1000, .9); if (q) { if (BUFFX[key]) q.au = { key, end: now + BUFFX[key][0] * 1000 }; q.castT = now; if (key === 'hanul0' || key === 'hanul2') q.bowT = now; castAt(q, now); } }
  if (!near || !(mine || q && q.vis && !q.covered)) return;
  const pos = i => { if (i === myId) return me; const o = others.get(i); return o && o.vis && !o.covered ? o : null; }, F = p => [p.x, (p.z ?? fl0(p.x, p.y)) + 22, p.y], from = { x: x0, y: y0 }, got = ids.map(pos).filter(Boolean);
  emit(shape, ult ? 18 : 7, { ...from, h: 4, r: ult ? 34 : 16, edge: 1, v: 30, up: [30, 110], life: [.4, .8], s: [5, 2], c: [A, B], w: .3, er: 0, spin: 5, rot: undefined });
  if (ult) { kitWave(x0, y0, 130, who.c, now); emit('spark', 30, { ...from, h: 2, r: 30, edge: 1, up: [140, 380], life: [.35, .7], s: [2.4, 1], c: [A, B], st: 1.6, dlr: .2 }); }
  if (key === 'hanul4') gust4([id, k, x0, y0, x, y]);
  if (key === 'tally0' && ids.length) { for (let i = 0; i < 3; i++) zigzag([x, fl0(x, y) + 8, y], F(from), 2.6, '#ff6a55', .3, { n: 6, dl: i * .09 }); emit('spark', 20, { x, y, h: 6, r: 10, up: [30, 130], life: [.3, .6], s: [2.4, 1], c: ['#ff8a70', '#ffffff'], st: 1 }); }
  else if (key === 'tally1') { kitWave(x0, y0, 300, who.c, now); for (const p of got) { if (p.x !== x0 || p.y !== y0) beam(F(from), F(p), 3, '#ffd08a', .3, { w1: 1 }); emit('shard', 10, { x: p.x, y: p.y, h: 20, r: 16, edge: 1, v: -40, up: [-10, 40], life: [.35, .6], s: [2.6, 1.6], c: ['#e8b13c', '#fff0c0'], spin: 8 }); } }
  else if (key === 'tally3' || key === 'nacre3') { const m = key === 'tally3'; kitWave(x0, y0, 300, who.c, now); for (const p of got) { if (m) zigzag(F(from), F(p), 3, '#ff6a55', .35, { fork: 1 }); else for (const [i, col] of ['#8feaff', '#f3b8ff', '#fff3c4'].entries()) { const e = F(p); beam(F(from), [e[0], e[1] + i * 5 - 5, e[2]], 4, col, .45, { dl: i * .06 }); } emit('star', 6, { x: p.x, y: p.y, h: 26, r: 8, life: [.2, .4], s: [22, 4], c: m ? ['#ffb0a0'] : ['#c9f6ff', '#f3c9ff'] }); } }
  else if (key === 'kiln1') { kitWave(x0, y0, 250, who.c, now); for (const [bx, by, w, h, , , fake] of S.br) if (!fake && Math.hypot(bx + w / 2 - x0, by + h / 2 - y0) < 250) for (let i = 0; i < 16; i++) emit('spark', 1, { x: bx + Math.random() * w, y: by + Math.random() * h, h: 4, hr: 80, up: [20, 80], life: [.5, 1], s: [3, 1], c: ['#ffcc54', '#fff0b8'], st: .8, dlr: .3 }); }
  else if (key === 'kiln3' || key === 'chime3' || key === 'mist3') { for (const p of got) { if (p.x !== x0 || p.y !== y0) beam(F(from), F(p), 4, A, .5, { w1: 1 }); emit(shape, 12, { x: p.x, y: p.y, h: 6, r: 16, edge: 1, up: [40, 90], life: [.5, .8], s: [5, 2], c: [A, B], w: .3, er: 0, spin: 3 }); } }
  else if (key === 'simji1') { kitWave(x0, y0, 160, who.c, now); for (const p of got) { if (p.x !== x0 || p.y !== y0) beam(F(from), F(p), 3.4, '#ffb347', .45, { w1: 1 }); emit('spark', 22, { x: p.x, y: p.y, h: 4, hr: 34, r: 13, edge: 1, v: 70, up: [60, 170], life: [.35, .7], s: [2.6, 1], c: ['#fff1d0', '#ffb347'], st: 1.2 }); } }
  else if (key === 'simji2') { kitWave(x0, y0, 200, who.c, now); for (const p of got) emit('star', 5, { x: p.x, y: p.y, h: 44, r: 8, life: [.3, .6], s: [12, 3], c: ['#fff6e4', '#ffb347'] }); }
  else if (key === 'zero1') { kitWave(x0, y0, 70, who.c, now); emit('shard', 18, { ...from, h: 4, hr: 38, r: 34, edge: 1, v: -52, life: [.5, .6], s: [5, 2], c: [IVORY, CORAL], spin: 3 }); }
  else if (key === 'ferro0' && ids.length) { const p = pos(ids[0]), e = p ? F(p) : [x, fl0(x, y) + 22, y]; for (let i = 0; i < 3; i++) zigzag(F(from), e, 2.6, '#7ab8ff', .4, { n: 7, dl: i * .08 }); emit('ring', 5, { x: e[0], y: e[2], h: e[1] - fl0(e[0], e[2]), life: [.35, .6], s: [34, 8], c: ['#7ab8ff', '#e6f1ff'], dlr: .25 }); }
  else if (key === 'ordo3') { const f = fl0(x, y); beam([x, f, y], [x, f + 240, y], 20, GILT, .6, { w1: 3 }); kitWave(x, y, 150, 'ordo', now); }
  else if (key === 'spindle0' || key === 'spindle1' || key === 'moth2' || key === 'zero0' || key === 'ordo0') { const e = [x, fl0(x, y) + 22, y]; beam(F(from), e, key === 'moth2' ? 9 : 2.4, A, .45, { w1: .6 }); for (let i = 0; i < 12; i++) { const u = i / 12; emit(shape, 1, { x: x0 + (x - x0) * u, y: y0 + (y - y0) * u, h: 10, hr: 26, life: [.35, .7], s: [6, 12], c: [A, B], w: .3, er: 0, a: .7, dl: u * .15, spin: 4 }); } }
}
const KITCRACK = { shell: ['#ffffff', '#ffcc54'], reflect: ['#c9f6ff', '#f3c9ff'], plate: ['#c9d3dc', '#ffd54a'] };
function kitBreak(q, fl) { // 갑옷, 거울, 보강판이 사라진 순간: 조각이 튄다
  for (const k in KITCRACK) if (q.fl & FL[k] && !(fl & FL[k]) && q.vis && !q.covered) { const p = { x: q.x, y: q.y, h: q.z - fl0(q.x, q.y) + 20 }; emit('shard', 14, { ...p, hr: 10, r: 13, edge: 1, v: 110, up: [20, 130], life: [.4, .8], s: [4, 2.6], c: KITCRACK[k], g: 380, spin: 9 }); at('block', q, 800, .7, { rate: 1.35 }); }
}
const kitJobs = c => Object.keys(KITART).filter(k => k.startsWith(c)).map(k => () => renderer.initTexture(kitTex(k))).concat((KITUSE[c] || []).map(k => () => kitGeo(k)));
const KITUSE = { corvin: ['ccard'], iron: ['guard'], sona: ['sensor'], scout: ['stake'], fuse: ['bomb', 'mine'], warden: ['spool'], mist: ['sheet'], pleat: ['pad', 'plane'], tally: ['magnet'], nacre: ['scope', 'lens', 'pearls', 'mirror'], spindle: ['mast'], kiln: ['shards', 'shell'], ratchet: ['trap', 'arm', 'saw', 'cog', 'slab'], chime: ['fork', 'bell', 'ding', 'halo'], ink: ['cloud', 'goo', 'drip'], keel: ['anchor', 'wave', 'keelback'], moth: ['lure', 'lamp'], zero: ['octa'], ferro: ['scrap', 'plate', 'jaw'], ordo: ['throne', 'yoke', 'slate'], dan: ['gash'], geumeum: ['umbra'], kael: ['ksat', 'korb', 'kplanet'], justia: ['jchain', 'jscale', 'jpillar', 'jhall'], sumbi: ['buoy'], simji: ['mouth', 'slabs'], peony: ['crane'], tundra: ['hexice', 'hexbit', 'snowball'], lumen: ['cprism'], mint: ['parcel'], vega: ['vstar'], rivet: ['kitbox', 'medplate', 'hookr', 'mfinger', 'mpalm'], morrow: ['brolly', 'brollyrib', 'jclock', 'teatable'], palette: ['dabs'], rift: ['rhand', 'rhead', 'rbit'], solene: ['sunstem', 'sunface', 'suncore'], nix: ['jelly', 'carab'], vanta: ['vshard'], ciel: ['hawkb', 'hawkw', 'plume'], anchor: ['plank', 'backp', 'thumb', 'ppost'], haven: ['lamp4', 'gauze', 'heart4'], hanul: ['warrow', 'orbr', 'orbb', 'magpie', 'pwing'] };
let kitTodo = [], kitDone = new Set();
function warmKit() { // 준비 시간에 이번 경기에 나온 요원의 그림과 모형을 장면마다 하나씩 미리 만든다
  if (kitTodo.length) return void kitTodo.shift()(); const o = S.roster && S.roster.find(o => o.t != null && KITUSE[o.c] && !kitDone.has(o.c)); if (o) { kitDone.add(o.c); kitTodo = kitJobs(o.c); }
}
// 캐릭터마다 스킬 빛깔 [기본, 밝은 빛, 어두운 빛]과 시전할 때 튀는 입자 모양
const HUE = { ciel: ['#ff3b46', '#ffd0c8', '#3a3c44', 'petal'], anchor: ['#ff8a1f', '#ffe0b8', '#27365c', 'spark'], haven: ['#5fe39a', '#eafff2', '#2f5a40', 'plus'], hanul: ['#4f8cff', '#ffe0dc', '#ff4a55', 'wind'], rift: ['#ff5a4a', '#ffd9a0', '#5a1420', 'shard'], solene: ['#ffc23a', '#fff4d0', '#a8641a', 'petal'], nix: ['#6fd8ff', '#e6faff', '#28307a', 'ring'], vanta: ['#a04ae0', '#e2c8ff', '#17121f', 'shard'], rivet: ['#ffc31f', '#fff0c0', '#c23a2a', 'spark'], morrow: ['#8fe0c0', '#f4e6c0', '#2f4a3a', 'clock'], echo: ['#5aa8ff', '#e6f2ff', '#e2333f', 'ring'], palette: ['#ff4fa3', '#ffe14a', '#2f9bff', 'puff'], peony: ['#ff6b7d', '#fff4e4', '#8a2030', 'petal'], tundra: ['#9fdcff', '#ffffff', '#2b4a78', 'hex'], lumen: ['#ffd36a', '#ffffff', '#c77dff', 'shard'], mint: ['#3ff0c0', '#e9fff6', '#0f5a52', 'wind'], vega: ['#3f7dff', '#e6eeff', '#141f3e', 'star'], corvin: ['#2fe38c', '#d6ffe9', '#0c1f1a', 'petal'], dan: ['#ff4a55', '#ffe9e6', '#3a1a1e', 'shard'], geumeum: ['#a97bff', '#b896ff', '#1c1230', 'puff'], kael: ['#8ea6ff', '#ffe0a0', '#0b1026', 'ring'], justia: ['#cfd6e4', '#ffffff', '#20242f', 'plus'], tempo: ['#5fc8ff', '#eefaff', '#16324a', 'star'], ieum: ['#7fe8c4', '#e8fff7', '#1b2623', 'shard'], volto: ['#35e8cf', '#eef4f3', '#143f43', 'shard'], ferro: ['#7ab8ff', '#e6f1ff', '#2a3040', 'shard'], sumbi: ['#5fe0b8', '#e8fff6', '#0b3d36', 'ring'], simji: ['#ffb347', '#fff1d0', '#6b4a2e', 'shard'], haru: ['#ffc83a', '#fff3cf', '#5b3a86', 'ring'], ordo: ['#ffc83d', '#fffaf0', '#b8821f', 'shard'], zero: ['#ffe2b8', '#fff8ea', '#2b2622', 'shard'], moth: ['#eaf53b', '#fff5df', '#583765', 'petal'], keel: ['#ffe6be', '#fff5df', '#313961', 'hex'], ink: ['#ff2297', '#fff5df', '#382339', 'pixel'], chime: ['#ffc364', '#fff5df', '#427d6f', 'ring'], ratchet: ['#ffd54a', '#fff5df', '#f87320', 'spark'], kiln: ['#ffcc54', '#fff5df', '#333762', 'hex'], spindle: ['#6effeb', '#fff5df', '#208f84', 'wind'], nacre: ['#74ebff', '#fff5df', '#e2d7ec', 'star'], tally: ['#f74637', '#fff5df', '#e8a22a', 'spark'], pleat: ['#fff1cb', '#fff5df', '#d63536', 'shard'], bolt: ['#ffc21a', '#fff2a8', '#b86a00', 'zap'], spark: ['#4fb8ff', '#d9f3ff', '#1c4bd6', 'zap'], iron: ['#ffa62e', '#ffe9b8', '#9c4a12', 'spark'], blink: ['#35e6ff', '#dffcff', '#1277b8', 'clock'], sona: ['#3f9dff', '#cfe6ff', '#1b3fa8', 'ring'], arc: ['#ff5cb8', '#ffe0f2', '#a81a78', 'star'], veil: ['#a066ff', '#e6d6ff', '#3a1a80', 'wind'], scout: ['#8dff4a', '#e6ffd0', '#2f7a1a', 'pixel'], haze: ['#aebcd0', '#f2f6fb', '#5c6880', 'puff'], mist: ['#5fe0d0', '#e0fffa', '#1f7f86', 'wind'], frost: ['#7fd4ff', '#f0fbff', '#2a78c8', 'shard'], grav: ['#9a5cff', '#e6d2ff', '#35108a', 'ring'], gard: ['#3fe0c0', '#d6fff4', '#0f6f6a', 'hex'], warden: ['#ffd257', '#fff6d2', '#a8741a', 'hex'], hawk: ['#d8b04a', '#fff0c0', '#6f5418', 'petal'], lumi: ['#4fe88a', '#dcffe6', '#168a52', 'plus'], ember: ['#ff6a1a', '#ffe08a', '#b01e08', 'flame'], fuse: ['#ff4a2e', '#ffd08a', '#8f1408', 'spark'], howser: ['#ff8a2e', '#ffe6a0', '#8a3a0c', 'spark'], mirror: ['#e07aff', '#fbe6ff', '#6a3ae0', 'pixel'] };
const FXHUE = { heal: ['#4fe88a', '#dcffe6'], ping: ['#3f9dff', '#d6ecff'], boom: ['#ff7a1f', '#ffe08a'], flash: ['#fff2c0', '#ffffff'], slowp: ['#7fd4ff', '#f0fbff'], sil: ['#4fb8ff', '#e6f6ff'], root: ['#7fd4ff', '#f0fbff'], push: ['#3fe0c0', '#e6fff8'], warn: ['#ff3b2e', '#ffd0a0'], block: ['#ffb84a', '#fff4d6'], pull: ['#9a5cff', '#ecdcff'], hvy: ['#8a5cff', '#e0d0ff'], crush: ['#9a3dff', '#f0dcff'], stop: ['#35e6ff', '#e6fdff'], scan: ['#8dff4a', '#f0ffe0'] };
const ownHue = { kit: 1, heal: 1, ping: 1, flash: 1 }; // 여럿이 쓰는 효과는 쓴 사람의 빛깔로 물든다
const fxHue = (v, c) => (ownHue[v[0]] && HUE[c]) || FXHUE[v[0]] || ['#ffffff', '#ffffff'];
const boomKind = (r, c) => r === 200 ? 'sky' : r === 170 ? 'void' : c === 'howser' || r === 150 ? 'big' : 'fire'; // rules.js: 낙뢰는 200, 중력 붕괴는 170, 하우저의 대포는 150
function fxStart(v, c) { // 효과가 처음 나타날 때 한 번: 입자를 뿌리고 화면을 흔든다. c = 쓴 사람의 캐릭터
  const [type, x, y, r = 100] = v, f = fl0(x, y), [A, B] = fxHue(v, c), near = M ? Math.max(0, 1 - Math.hypot(x - me.x, y - me.y) / (r * 5 + 300)) : 0;
  fxSound(v, c);
  if (type === 'boom') { const K = boomKind(r, c), big = K === 'big' ? 1.35 : 1; shake = Math.max(shake, near * (r > 100 ? 1 : .6));
    if (K === 'sky') { // 낙뢰: 하늘에서 두 번 내리꽂히는 번개
      for (let i = 0; i < 2; i++) zigzag([x + (Math.random() - .5) * 160, f + 720, y + (Math.random() - .5) * 160], [x, f, y], 9, '#5fb8ff', .22 + i * .2, { n: 11, fork: 1, dl: i * .13, w1: 3 });
      for (let i = 0; i < 6; i++) { const a = i * 1.047 + Math.random(), q = r * (.5 + Math.random() * .4); zigzag([x, f + 8, y], [x + Math.cos(a) * q, f + 3, y + Math.sin(a) * q], 2.4, '#5fb8ff', .3, { n: 4, dl: .05 + i * .03 }); }
      emit('star', 2, { x, y, h: 24, life: [.18, .3], s: [r * 1.1, r * .4], c: ['#d9f3ff'] }); emit('glow', 1, { x, y, h: 30, life: [.3, .4], s: [r * 1.1, r * .7], c: ['#5fb8ff'], a: .8 });
      emit('spark', 46, { x, y, h: 6, v: r * 3.4, up: [120, 460], life: [.35, .8], s: [2.6, 1], c: ['#bfe6ff', '#ffffff', '#6fc0ff'], g: 700, st: 1 });
      emit('zap', 14, { x, y, h: 8, hr: 40, r: r * .7, life: [.12, .3], s: [16, 10], c: [ '#8fd0ff', '#ffffff'], dlr: .5, w: .1 });
      emit('puff', 12, { x, y, h: 8, r: r * .4, v: r * .8, up: [15, 60], life: [.9, 1.7], s: [r * .2, r * .5], c: ['#4a5260', '#6a7484'], a: .6, dr: 2 }); return; }
    if (K === 'void') { // 중력 붕괴의 끝: 한 점에서 터져 나오는 보랏빛 파편
      emit('star', 2, { x, y, h: 26, life: [.2, .35], s: [r * 1.3, r * .5], c: ['#f0dcff'] }); emit('glow', 1, { x, y, h: 26, life: [.35, .5], s: [r * 1.1, r * .7], c: ['#8a2dff'], a: .9 });
      emit('spark', 50, { x, y, h: 20, v: r * 5, up: [-20, 380], life: [.3, .8], s: [2.8, 1], c: ['#c79aff', '#ffffff', '#8a3dff'], st: 1, g: 260, dr: 1.2 });
      emit('rock', 22, { x, y, h: 10, v: r * 3, up: [120, 380], life: [.7, 1.2], s: [4, 3], c: ['#4a3a6a', '#2a2040'], g: 700, spin: 9 });
      emit('puff', 14, { x, y, h: 10, r: r * .4, v: r * 1.4, up: [10, 60], life: [.7, 1.4], s: [r * .25, r * .55], c: ['#3b1f66', '#5a3a8a'], a: .7, dr: 2.4 }); return; }
    emit('star', 1, { x, y, h: 22, life: [.12, .16], s: [r * 1.3 * big, r * .6], c: ['#fff2c0'] }); emit('glow', 1, { x, y, h: 22, life: [.3, .4], s: [r * 1.05, r * .7], c: ['#ff8a2e'], a: .85 });
    emit('flame', 16 * big, { x, y, h: r * .1, r: r * .3, v: r * 1.8, up: [30, r * 1.7], life: [.3, .65], s: [r * .22, r * .36], c: ['#ff7a1f', '#ffa632', '#ff4a14'], dr: 4, rot: 0, spin: 2 }); // 불덩이에서 말려 나오는 불길
    emit('spark', 34 * big, { x, y, h: 10, v: r * 4.6, up: [80, 440], life: [.4, .95], s: [2.6, 1], c: ['#ffd27a', '#ffffff', '#ff9a3c'], g: 560, dr: .5, st: 1 }); // 튀는 불똥
    emit('rock', 16 * big, { x, y, h: 6, v: r * 2.8, up: [120, 340], life: [.7, 1.2], s: [3.2, 2.6], c: ['#3a322b', '#5a4c3e'], g: 760, spin: 10 }); // 파편
    emit('puff', 9 * big, { x, y, h: 16, r: r * .3, v: r * .5, up: [50, 150], life: [.6, 1.25], s: [r * .15, r * .34], c: ['#3a3634', '#57504a', '#2a2828'], a: .6, dr: 1.6, spin: .6, dlr: .12 }); // 검은 연기
    emit('puff', 12, { x, y, h: 4, r: r * .5, edge: 1, v: r * 2, up: [4, 14], life: [.4, .75], s: [r * .08, r * .18], c: ['#a89880', '#8c7e6a'], a: .5, dr: 3.4 }); // 바닥을 훑고 퍼지는 먼지
  } else if (type === 'heal') {
    emit('plus', 26, { x, y, h: 4, r: r * .85, up: [35, 95], life: [.7, 1.3], s: [5, 3], c: [A, B, '#ffffff'], rot: 0, dlr: .25 }); emit('spark', 22, { x, y, h: 2, r, edge: 1, up: [120, 260], life: [.35, .7], s: [2.4, 1], c: [B, A], st: 1.4, dlr: .2 }); emit('glow', 1, { x, y, h: 20, life: [.4, .5], s: [r * .5, r * .9], c: [A], a: .5 });
  } else if (type === 'ping') {
    if (r < 120) { // 순간이동, 되감기, 자리 바꾸기: 사람 자리에서 빛이 위로 흩어진다
      emit(HUE[c]?.[3] || 'ring', 16, { x, y, h: 6, hr: 34, r: 14, v: 60, up: [10, 90], life: [.35, .75], s: [6, 2], c: [A, B, '#ffffff'], w: .3, er: 0, spin: 4 });
      emit('spark', 26, { x, y, h: 2, r: 18, edge: 1, up: [160, 420], life: [.2, .5], s: [2, 1], c: [B, A], st: 1.6 }); emit('star', 1, { x, y, h: 24, life: [.18, .22], s: [46, 14], c: [B] }); return; }
    emit(c === 'scout' ? 'pixel' : 'spark', Math.min(44, 14 + r / 12), { x, y, h: 3, r: r * .9, edge: 1, up: [20, 90], life: [.5, 1], s: [3, 1], c: [A, B], st: c === 'scout' ? 0 : 1, dlr: .3 });
  } else if (type === 'flash') {
    emit('star', 1, { x, y, h: 22, life: [.26, .3], s: [230, 60], c: [B] }); emit('star', 1, { x, y, h: 22, life: [.4, .45], s: [120, 170], c: [A], rot: .78 }); emit('glow', 1, { x, y, h: 22, life: [.4, .5], s: [170, 120], c: [A], a: .9 });
    emit('spark', 40, { x, y, h: 22, v: 760, up: [-160, 420], life: [.25, .55], s: [2.8, 1], c: [B, A, '#ffffff'], dr: 2.4, st: 1.2 }); if (c === 'arc') emit('star', 14, { x, y, h: 22, v: 240, up: [-30, 160], life: [.5, .9], s: [9, 2], c: [A, B], g: 220, spin: 4 });
  } else if (type === 'slowp' || type === 'root') {
    emit('shard', 30, { x, y, h: 6, r: r * .15, v: r * 2.6, up: [80, 300], life: [.45, .9], s: [5, 3], c: ['#bfe8ff', '#ffffff', '#7fc8ff'], g: 620, spin: 10 }); // 튀는 얼음 조각
    emit('puff', 14, { x, y, h: 6, r: r * .5, v: r * 1.1, up: [4, 20], life: [.8, 1.5], s: [r * .16, r * .46], c: ['#e6f7ff', '#bfe4ff'], a: .5, dr: 2 }); // 차가운 김
    emit('star', 14, { x, y, h: 8, hr: 40, r: r * .9, life: [.3, .7], s: [6, 1], c: ['#ffffff', '#bfe8ff'], dlr: .5 }); emit('glow', 1, { x, y, h: 14, life: [.25, .35], s: [r, r * .5], c: [A], a: .8 });
  } else if (type === 'sil') { // 방해 전파와 연쇄 번개: 사방으로 튀는 전기
    for (let i = 0; i < 7; i++) { const a = i * .9 + Math.random() * .5, q = r * (.6 + Math.random() * .35); zigzag([x, f + 22, y], [x + Math.cos(a) * q, f + 5 + Math.random() * 30, y + Math.sin(a) * q], 2, A, .28, { n: 5, dl: i * .035 }); }
    emit('zap', 26, { x, y, h: 6, hr: 46, r: r * .9, up: [0, 20], life: [.12, .32], s: [13, 9], c: [A, B, '#ffffff'], dlr: .5, w: .1 }); emit('star', 1, { x, y, h: 22, life: [.2, .24], s: [r * .8, r * .3], c: [B] });
  } else if (type === 'push') {
    emit('puff', 24, { x, y, h: 5, r: 24, edge: 1, v: r * 3.4, up: [5, 34], life: [.45, .85], s: [10, 34], c: ['#cbbd9c', '#e0d6bd'], a: .6, dr: 3 }); emit('wind', 14, { x, y, h: 16, hr: 16, r: 24, edge: 1, v: r * 2.6, life: [.3, .5], s: [14, 34], c: [B, A], dr: 2.6, spin: 5 }); emit('spark', 26, { x, y, h: 16, r: 20, v: r * 5, up: [-10, 60], life: [.22, .4], s: [3, 1], c: [B, A], dr: 3, st: 1 }); shake = Math.max(shake, near * .5);
  } else if (type === 'block') { emit('spark', 16, { x, y, h: 20, v: 320, up: [0, 220], life: [.2, .42], s: [2.4, 1], c: [A, B, '#ffffff'], g: 500, st: 1 }); emit('hex', 5, { x, y, h: 18, hr: 10, r: 8, life: [.18, .34], s: [6, 15], c: [A, B], rot: 0 }); }
  else if (type === 'warn' && !v[4]) emit('zap', 26, { x, y, h: 60, hr: 260, r: r * .8, life: [.15, .3], s: [26, 16], c: ['#8fd0ff', '#ffb0a0'], dlr: 2.6, w: .1 }); // 낙뢰가 모이는 하늘
  else if (type === 'pull' || type === 'crush') { const big = type === 'crush'; // 중력: 둘레의 빛과 돌이 한가운데로 빨려 든다
    emit('spark', big ? 70 : 42, { x, y, h: 6, hr: 46, r, edge: 1, v: -r * 2.1, up: [-6, 30], life: [.42, .5], s: [2.8, 1], c: [A, B, '#ffffff'], st: 1.2, dlr: big ? .9 : .25 });
    emit('rock', big ? 26 : 14, { x, y, h: 3, r: r * .9, v: -r * 1.7, up: [20, 60], life: [.5, .6], s: [5, 2], c: ['#5a4a72', '#3a3050'], spin: 8, dlr: big ? .8 : .15 }); emit('puff', 12, { x, y, h: 8, r: r * .9, edge: 1, v: -r * 1.6, up: [5, 20], life: [.55, .65], s: [r * .14, 5], c: ['#5a3a8a', '#3a2858'], a: .6, dlr: big ? .7 : .1 }); shake = Math.max(shake, near * .5);
  } else if (type === 'hvy') { // 무게 추: 쿵 떨어지며 흙먼지와 돌 조각
    emit('puff', 20, { x, y, h: 5, r: 12, edge: 1, v: r * 3, up: [5, 28], life: [.5, 1], s: [9, 28], c: ['#8c8296', '#bdb4a0'], a: .6, dr: 3, dl: .1 }); emit('rock', 16, { x, y, h: 5, v: r * 2, up: [120, 300], life: [.6, .9], s: [3.4, 3], c: ['#6a5f78', '#4a4256'], g: 800, spin: 9, dl: .1 }); emit('spark', 20, { x, y, h: 8, v: r * 3.4, up: [30, 200], life: [.25, .5], s: [2.4, 1], c: [A, B], g: 400, st: 1, dl: .1 }); shake = Math.max(shake, near * .7);
  } else if (type === 'stop') { emit('clock', 16, { x, y, h: 14, hr: 60, r: r * .9, up: [-2, 6], life: [1.2, 2], s: [5, 9], c: [A, B], spin: .6, dlr: .3 }); emit('pixel', 44, { x, y, h: 4, hr: 70, r, up: [-2, 2], life: [1.4, 2], s: [1.6, 1.2], c: [B, A], spin: .3 }); emit('star', 1, { x, y, h: 26, life: [.2, .25], s: [130, 40], c: [B] }); } // 시간 정지: 시계와 빛가루가 공중에 멈춘다
  else if (type === 'scan') { emit('spark', 40, { x, y, h: 2, r: 26, edge: 1, up: [500, 1100], life: [.5, .9], s: [2.6, 1], c: [A, B], st: 1, dlr: .4 }); emit('pixel', 16, { x, y, h: 4, hr: 30, r: 90, edge: 1, up: [30, 120], life: [.5, .9], s: [2, 1], c: [A, B] }); }
}
// 시전과 범위 표시가 공유하는 문양. 정적 텍스처만 재사용한다.
const skillSymbols = {
  bolt:'speed', spark:'arc', iron:'shield', blink:'clock', sona:'sonar', arc:'star', veil:'eclipse', scout:'sight',
  haze:'smoke', mist:'wave', frost:'ice', grav:'orbit', gard:'shield', warden:'halo', hawk:'sight', lumi:'medic',
  ember:'fire', fuse:'blast', howser:'danger', mirror:'prism',
  pleat:'prism',
  tally:'shield',
  nacre:'star',
  spindle:'speed',
  kiln:'halo',
  ratchet:'blast',
  chime:'sonar',
  ink:'smoke',
  keel:'shield',
  moth:'eclipse',
  zero:'clock',
  haru:'orbit', ferro:'magnet',
  ordo:'halo',
  sumbi:'wave',
  corvin:'eclipse', simji:'halo', dan:'speed', geumeum:'eclipse', kael:'orbit', justia:'shield', tempo:'sonar', ieum:'halo', volto:'sight',
  peony:'wave', tundra:'ice', lumen:'prism', mint:'speed', vega:'star', rivet:'medic', morrow:'clock', echo:'sonar', palette:'blast', rift:'prism', solene:'star', nix:'sonar', vanta:'prism', ciel:'sonar', anchor:'shield', haven:'star', hanul:'wave'
};
const impactSymbols = {pull:'orbit',crush:'orbit',hvy:'prism',stop:'clock',scan:'sight',heal:'medic',ping:'sonar',boom:'blast',flash:'star',slowp:'ice',sil:'eclipse',root:'ice',push:'speed',warn:'danger',block:'shield'};
const sigils = new Map();
function sigil(name) {
  if (!sigils.has(name)) sigils.set(name,cvTex(384,(c,n)=>{
    c.translate(n/2,n/2); c.strokeStyle=c.fillStyle='#fff'; c.lineJoin='round';
    const arc=(r,a,b,w)=>{c.lineWidth=w;c.beginPath();c.arc(0,0,r,a,b);c.stroke();};
    const path=(...p)=>{c.beginPath();c.moveTo(...p[0]);for(const pt of p.slice(1))c.lineTo(...pt);c.stroke();};
    const tau=2*Math.PI;
    c.shadowBlur=7;c.shadowColor='#fff';arc(185,0,tau,2);
    const count=({clock:12,ice:6,medic:4,blast:16,orbit:3,prism:3,star:8,sight:4,shield:6,danger:8,sonar:3,speed:5})[name]||6;
    for(let i=0;i<count;i++){
      c.rotate(tau/count);arc(176,.045,tau/count-.045, i%2?3:6);c.lineWidth=4;
      switch(name){
        case 'ice':path([45,0],[163,0]);path([136,-24],[110,0],[136,24]);break;
        case 'medic':c.fillRect(110,-6,46,12);c.fillRect(127,-23,12,46);break;
        case 'clock':c.fillRect(i%3?142:115,-3,i%3?20:47,6);break;
        case 'orbit':case 'smoke':c.beginPath();c.moveTo(152,0);c.bezierCurveTo(140,105,-32,145,-36,30);c.stroke();break;
        case 'sight':path([128,-48],[128,48]);path([90,0],[166,0]);break;
        case 'shield':case 'prism':path([164,0],[164*Math.cos(tau/count),164*Math.sin(tau/count)]);break;
        case 'arc':path([158,0],[110,15],[112,-4],[62,12]);break;
        case 'danger':case 'speed':path([155,-28],[128,0],[155,28]);path([130,-28],[103,0],[130,28]);break;
        case 'fire':case 'wave':c.beginPath();c.moveTo(150,-40);c.quadraticCurveTo(78,10,150,50);c.stroke();break;
        case 'sonar':case 'halo':case 'eclipse':arc(130,.1,tau/count-.08,3);arc(89,.25,tau/count-.05,2);break;
        default:path([110,-9],[164,0],[110,9],[i%2?70:36,0],[110,-9]);
      }
    }
  }));
  return sigils.get(name);
}
let castKey='', castId='';
function castPulse(t) {
  const CW = hud.width, CH = hud.height;
  if(!castId||t<0||t>=1)return;
  const tex=sigil(skillSymbols[castId]), ult=castKey==='X';
  const size=Math.min(CW,CH)*(ult ? .65 : .43)*(1+.44*t);
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(const side of [-1,1]){
    ctx.save();ctx.translate(side<0?0:CW,CH*.68);
    ctx.rotate(side*(t*1.7+'QECX'.indexOf(castKey)*.54));
    ctx.globalAlpha=Math.sin(Math.PI*Math.sqrt(t))*(ult ? .85 : .58);
    ctx.shadowColor=castCol;ctx.shadowBlur=GFX==='high'?10:0;
    ctx.drawImage(tex.image,-size/2,-size/2,size,size);ctx.restore();
  }
  ctx.restore();
}

function fxDraw(v, c, age, life) { // 효과가 사는 동안 매 장면: 바닥 문양, 불덩이, 돔, 빛기둥, 얼음 가시
  const [type, x, y, r = 100] = v, k = age / life, [A, B] = fxHue(v, c), out = Math.min(1, age * 10, (1 - k) * 5), ease = t => 1 - (1 - Math.min(1, t)) ** 3;
  const shock = (rad, kk = k, a = A, b = B, op = 1) => { if (kk <= 0 || kk >= 1 || op < 1 && leanEffects) return; const e = Math.max(.02, 1 - (1 - kk) ** 3), m = disc('shock', x, y, rad, a, b, op, kk, 2.4); m.geometry = waveGeo; m.scale.setScalar(rad * e); }; // 고리 모양 판이라 빈 가운데는 칠하지 않는다
  const mark = (rad, op, ang, col = A) => { const m = addM(flatGeo, sigil(impactSymbols[type]), col, op); m.scale.setScalar(rad); m.rotation.y = ang; m.position.set(x, fl0(x, y) + 2, y); m.material.blending = THREE.AdditiveBlending; m.renderOrder = 2; dyn.add(m); };
  if (type === 'kit') { shock(r); shock(r * .72, (age - .1) / .5); return; }
  if (type === 'boom') { const K = boomKind(r, c), [a, b] = K === 'sky' ? ['#4fa8ff', '#f0faff'] : K === 'void' ? ['#7a1fff', '#f0dcff'] : ['#ff5a14', '#ffe890'];
    const e = ease(age / .5); if (K !== 'sky' && age < .62) { vol('fire', x, y, r * .1, r * (.22 + .5 * e), r * (.2 + .46 * e), a, b, 1, age / .62).rotation.y = x; }
    shock(r * 1.35, age / .45, a, b); if (K !== 'fire') shock(r * 1.7, (age - .12) / .55, a, b, .7); if (K === 'sky' && age < .3) vol('col', x, y, 0, 26 * (1 - age / .3), 700, a, b, 1, 0, 4);
  } else if (type === 'heal') { disc('heal', x, y, r * ease(age * 4), A, B, out, k); vol('col', x, y, 0, r * .8 * ease(age * 4), 70, A, B, out * .55, k, 1.2); shock(r * 1.1); mark(r * .5, .8 * out, age);
  } else if (type === 'ping') {
    if (r < 120) { vol('col', x, y, 0, 15 * (1 - k * .7), 120, A, B, 1 - k, k, 2); shock(r * 1.1); mark(r * .7, (1 - k) * .9, age * 5); }
    else { disc('scan', x, y, r, A, B, 1, ease(k * 1.05), 2); const d = vol('dome', x, y, 0, r * ease(k * 1.05), r * .42 * ease(k * 1.05), A, B, (1 - k) * .8, k); d.rotation.y = age; mark(Math.min(90, r * .35), 1 - k, age * 2); }
  } else if (type === 'flash') { shock(r * .6, age / .4); if (r === 550 && age < .5) vol('col', x, y, 0, 30, 600, A, B, 1 - age / .5, 0, -2); } // 조명탄은 빛줄기까지
  else if (type === 'slowp' || type === 'root') { const n = leanEffects ? 7 : 13, g = ease(age / .16) * (k > .78 ? (1 - k) / .22 : 1), tall = type === 'root' ? 52 : 26;
    disc('ice', x, y, r * ease(age / .15), '#8fd0f4', '#ffffff', Math.min(1, (1 - k) * 4), k); shock(r * 1.25, age / .4);
    for (let i = 0; i < n; i++) { const a = i * 2.39996, d = r * (.12 + .72 * Math.sqrt(i / n)), hh = tall * (1.15 - .6 * i / n) * (.75 + (i * 5 % 4) * .15) * g; if (hh < 1) continue; const m = vol('ice', x + Math.cos(a) * d, y + Math.sin(a) * d, -2, 5 + (i * 3) % 4 * 1.4, hh, '#4aa6e8', '#f0fbff', Math.min(1, (1 - k) * 6)); m.rotation.set(Math.sin(a) * .42, i, Math.cos(a) * -.42); } // 땅에서 솟는 얼음 가시
  } else if (type === 'sil') { const d = vol('dome', x, y, 0, r * ease(k * 1.6), r * .5 * ease(k * 1.6), A, B, (1 - k) * .9, k); d.rotation.y = age * 3; shock(r); mark(r * .6, 1 - k, -age * 2); if (Math.random() < .5) { const a = Math.random() * 6.28, b = a + .9, f = fl0(x, y) + 6; zigzag([x + Math.cos(a) * r * .9, f, y + Math.sin(a) * r * .9], [x + Math.cos(b) * r * .9, f, y + Math.sin(b) * r * .9], 1.8, A, .12, { n: 5 }); }
  } else if (type === 'push') { shock(r * 1.15, age / .45); shock(r * 1.3, (age - .1) / .45, A, B, .7); const d = vol('dome', x, y, 0, r * ease(k * 1.3), r * .35 * ease(k * 1.3), A, B, 1 - k, k); d.rotation.y = -age * 2;
  } else if (type === 'block') { shock(r * 1.3); }
  else if (type === 'warn' && v[5]) { // 암전과 시간 정지의 경고: 고리가 가운데로 조여들고, 다 조이면 걸린다
    disc('warn', x, y, r, A, B, 1, k, 2); disc('warn', x, y, r * (1 - k), A, B, 1, k, 2);
  }
  else if (type === 'warn' && v[4]) { // 하우저의 집중 포격: 바닥 표시가 떠 있다가 끝에 포탄이 내려꽂힌다
    disc('warn', x, y, r, A, B, out, k, 2); mark(r * .6, out * .8, age); const left = life - age; if (left < .35) { const m = reMesh(smokeGeo, gmat('#ffb45a')); m.scale.set(6, 20, 6); m.position.set(x, fl0(x, y) + 20 + left * 2000, y); dyn.add(m); }
  }
  else if (type === 'warn') { disc('warn', x, y, r, A, B, out, k, 2); vol('col', x, y, 0, r * (.06 + .16 * k), 760, '#4fa8ff', '#e6f6ff', out * (.25 + .5 * k), 0, -1.5); if (Math.random() < .06 + k * .3) { const a = Math.random() * 6.28, q = r * .8 * Math.random(), f = fl0(x, y); zigzag([x, f + 640, y], [x + Math.cos(a) * q, f + 240 * Math.random(), y + Math.sin(a) * q], 2.6, '#6fc0ff', .14, { n: 6 }); }
  } else if (type === 'pull' || type === 'crush') { const big = type === 'crush', kk = big ? Math.min(1, k * 1.15) : k, cs = big ? 8 + 26 * ease(k * 1.4) * (k > .9 ? (1 - k) * 10 : 1) : 13 * Math.sin(Math.PI * Math.min(1, k * 1.1)), f = fl0(x, y);
    disc('grav', x, y, r * (1 - kk * .35), A, B, out, k, 1.6); shock(r, 1 - (kk * (big ? 3 : 1.6)) % 1, A, B, .8); if (big) shock(r, 1 - (kk * 3 + .5) % 1, A, B, .6); vol('col', x, y, 0, r * .16 * (1 - kk * .4), big ? 130 : 80, A, B, out * .7, 0, 2.5);
    const core = reMesh(smokeGeo, voidMat); core.scale.setScalar(Math.max(.1, cs)); core.position.set(x, f + 26, y); dyn.add(core); const h = vol('dome', x, y, 26, cs * 1.35, cs * 1.35, B, '#ffffff', out, 0); h.quaternion.copy(camera.quaternion); h.rotateX(Math.PI / 2); // 검은 구슬과 둘레의 빛
    emit('glow', 1, { x, y, h: 26, life: [.05, .06], s: [cs * 2.6, cs * 2.6], c: [A], a: .6 }); emit('spark', big ? 2 : 1, { x, y, h: 8, hr: 40, r: r * (1 - kk * .5), edge: 1, v: -r * 2.2, life: [.3, .4], s: [2.6, 1], c: [A, B], st: 1.2 });
  } else if (type === 'stop') { const s = r * ease(age / .3), fade = Math.min(1, (1 - k) * 6); disc('clock', x, y, s, A, B, fade, k, 1.8); const d = vol('dome', x, y, 0, s, s * .46, A, B, fade * .9, k); d.rotation.y = age * .15; shock(r * 1.15, age / .4); if (k > .8) shock(r, 1 - (k - .8) * 5, A, B); // 시간 정지: 시계판과 돔, 풀릴 때 고리가 되감긴다
  } else if (type === 'hvy') { const f = fl0(x, y), drop = Math.max(0, 1 - age / .11), w = reMesh(spikeGeo, weightMat); disc('crack', x, y, r, A, B, 1, k); shock(r * 1.2, (age - .1) / .4); w.scale.set(22, 20, 22); w.position.set(x, f + 14 + 90 * drop * drop - k * k * 20, y); w.rotation.x = Math.PI; dyn.add(w);
  } else if (type === 'scan') { vol('col', x, y, 0, 18, 1400, A, B, (1 - k) * .8, 0, -3); disc('scan', x, y, 2600, A, B, .4, k, 3); disc('scan', x, y, 160, A, B, .6, (k * 2) % 1, 2.2); }
}
function boltDraw(v, age) { // 연쇄 번개: 0.04초마다 모양을 새로 꺾는다
  const [, x1, y1, x2, y2] = v, s = Math.floor(age / .04); if (v.s === s || age > .3) return; v.s = s;
  zigzag([x1, fl0(x1, y1) + 26, y1], [x2, fl0(x2, y2) + 22, y2], 2.6, '#4fb8ff', .1, { fork: 1, a: 1 - age * 2 });
  emit('spark', 5, { x: x2, y: y2, h: 22, v: 220, up: [0, 200], life: [.15, .35], s: [2, 1], c: ['#d9f3ff', '#4fb8ff'], st: 1, g: 500 });
}
const rate = (n, dt) => { n *= dt; return Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); };
function fxPersist(dt, now, my) { // 계속 있는 것들의 입자: 장판, 연막, 상태가 걸린 사람, 순간이동 자리, 필살기 구슬, 설치된 장치
  for (const [x, y, r, kind, , z] of S.zn) { M.ref = z || 0; if (Math.hypot(x - me.x, y - me.y) > 1800) continue; const a = Math.min(4, r * r / 8000), P = (k, n, o) => { const m = rate(n * a, dt); if (m) emit(k, m, { x, y, r: r * .9, out: false, ...o }); };
    if (kind === 'burn') { P('flame', Math.min(20, 5200 / r), { h: r * .05 + 8, up: [26, 62], life: [.45, .85], s: [13 + r * .09, 7 + r * .05], c: ['#ff7a1f', '#ffa02e', '#ff5414'], v: 6, w: .5 }); P('spark', 8, { h: 6, up: [70, 170], life: [.6, 1.2], s: [1.5, .8], c: ['#ffd27a'], v: 34, st: .8 }); P('puff', 1.6, { h: 40, r: r * .6, up: [30, 55], life: [1.2, 1.9], s: [12, 34], c: ['#4a423c'], a: .32, v: 6 }); }
    else if (kind === 'grav') { P('spark', 9, { up: [30, 80], life: [.8, 1.5], s: [1.8, 1], c: ['#c79aff', '#ffffff', '#8a5cff'], st: 1.4 }); P('rock', 3.4, { h: 2, up: [14, 34], life: [1.6, 2.6], s: [3, 4], c: ['#6b6080', '#4d4462'], spin: 1.4 }); P('ring', 1.4, { h: 6, up: [16, 26], life: [1.2, 1.8], s: [5, 13], c: ['#b48cff'] }); }
    else if (kind === 'heal') { P('plus', 7, { h: 3, up: [22, 50], life: [.9, 1.5], s: [4.4, 3], c: ['#4fe88a', '#c8ffd6'], rot: 0 }); P('spark', 6, { h: 2, up: [60, 120], life: [.5, .9], s: [1.6, 1], c: ['#c8ffd6'], st: 1.6 }); }
    else if (kind === 'ward') { P('spark', 7, { h: 2, edge: 1, r, up: [70, 170], life: [.5, 1], s: [2.2, 1], c: ['#ffd257', '#fff6d2'], st: 1.8 }); P('hex', 2, { h: 6, up: [14, 34], life: [1, 1.6], s: [4, 7], c: ['#ffd257', '#ffe9a0'], rot: 0 }); }
    else { P('star', 5, { h: 3, hr: kind === 'slow' ? 60 : 8, up: kind === 'slow' ? [-26, -8] : [0, 6], life: [.6, 1.3], s: [kind === 'slow' ? 3.4 : 5, 1], c: ['#ffffff', '#bfe8ff'], v: 16, spin: 2 }); P('puff', 1.5, { h: 5, up: [2, 9], life: [1.4, 2.2], s: [14, 30], c: ['#d6f0ff'], a: .26, v: 10 }); }
  }
  for (const [x, y, r, z, a] of smokes()) { M.ref = z || 0; if (a != null) { if (Math.hypot(x - me.x, y - me.y) < 1500) { const at = { x, y, r: 24 }, n = rate(5, dt), s = rate(3, dt); if (n) emit('flame', n, { ...at, h: 6, hr: 50, up: [40, 90], life: [.35, .7], s: [15, 6], c: ['#ff7a1f', '#ffa02e', '#ff5414'], v: 6, w: .5 }); if (s) emit('spark', s, { ...at, h: 50, up: [60, 150], life: [.5, 1], s: [1.6, .8], c: ['#ffd27a'], v: 24, st: .8 }); } continue; } // 불장벽에서 튀는 불꽃
    const n = leanEffects ? 0 : rate(5, dt); if (n && Math.hypot(x - me.x, y - me.y) < 1500) emit('puff', n, { x, y, h: M.boxes ? 6 : 10 - fl0(x, y) + r * .1, hr: M.boxes ? 34 : r * .4, r: r * .86, edge: 1, up: [4, 12], life: [1.4, 2.2], s: [r * .2, r * .34], c: ['#c3ccd8', '#dbe2ea'], a: .5, v: 5, spin: .3 }); } // 연막 가장자리가 뭉게뭉게 풀린다
  M.ref = me.z;
  for (const q of others.values()) { if (!q.vis || q.covered) continue; const at = { x: q.x, y: q.y, h: q.z - fl0(q.x, q.y) + 3 };
    if (q.spd > 300) { const n = rate(50, dt); if (n) emit('spark', n, { ...at, hr: 34, r: 8, vx: -Math.cos(q.a) * 40, vy: -Math.sin(q.a) * 40, life: [.2, .4], s: [3, 1], c: HUE[q.c] || ['#ffffff'], st: 2 }); } // 돌진하는 사람 뒤의 빛
    const hot = ablaze(q.t); if (!q.fl && !q.au && !hot) continue; const P = (k, n, o) => { const m = rate(n, dt); if (m) emit(k, m, { ...at, out: false, ...o }); };
    if (hot) { P('flame', 30, { r: 13, edge: 1, up: [34, 78], life: [.35, .7], s: [8, 3], c: ['#ff7a1f', '#ffb02e', '#ff5414'], v: 5 }); P('spark', 9, { hr: 34, r: 12, up: [50, 120], life: [.5, .9], s: [1.5, .7], c: ['#ffd27a'], v: 16, st: 1 }); } // 역전 불꽃
    if (q.au) { if (now > q.au.end || q.au.key === 'howser2' && q.spd > 40 || q.au.key === 'hawk1' && q.shotT > q.au.end - 8000) q.au = null; else BUFFX[q.au.key][1](P, { x: q.x + Math.cos(q.a) * 20, y: q.y + Math.sin(q.a) * 20, h: at.h + 23 }); }
    if (q.fl & FL.brn) { P('flame', 26, { h: at.h + 5, hr: 24, r: 6, up: [30, 60], life: [.3, .5], s: [9, 5], c: ['#ff7a1f', '#ffa02e'] }); P('spark', 8, { hr: 30, r: 7, up: [60, 130], life: [.3, .6], s: [1.4, .8], c: ['#ffd27a'], v: 20, st: 1 }); }
    if (q.fl & FL.und) P('spark', 18, { r: 12, edge: 1, up: [60, 130], life: [.35, .7], s: [2, 1], c: ['#ffa62e', '#ffe9b8'], st: 1.8 });
    if (q.fl & FL.sil) P('zap', 14, { h: at.h + 14, hr: 26, r: 9, life: [.1, .22], s: [8, 6], c: ['#4fb8ff', '#d9f3ff'], w: .1 });
    if (q.fl & FL.root && !(q.fl & FL.tst) && !q.fell && !wrapOn(q.id)) P('puff', 5, { r: 12, up: [4, 14], life: [.6, 1], s: [6, 13], c: ['#e6f7ff'], a: .4 });
  }
  const P = (x, y, k, n, o) => { const m = rate(n, dt); if (m) emit(k, m, { x, y, ...o }); };
  for (const [x, y] of S.tp || []) P(x, y, 'spark', 14, { h: 2, r: 28, edge: 1, up: [60, 130], life: [.5, .8], s: [2, 1], c: ['#b04dff', '#e0b0ff'], st: 1.6 });
  for (const [x, y] of S.orb || []) P(x, y, 'star', 5, { h: 16, hr: 6, r: 10, up: [-6, 14], life: [.4, .8], s: [4, 1], c: ['#c77dff', '#ffffff'], out: false, v: 8 });
  if (S.dev && S.ph === 'planted') onLv(S.dev.z, () => P(S.dev.x, S.dev.y, 'spark', 12, { h: 6, r: 8, up: [50, 120], life: [.4, .8], s: [1.8, 1], c: ['#ff4444', '#ffb0a0'], st: 1.4 }));
  for (const L of links) { const E = id => id === myId ? (my && my.al ? me : null) : others.get(id), a = E(L.a), b = E(L.b); if (!a || !b) continue; const n = rate(26, dt); for (let i = 0; i < n; i++) { const t = Math.random(), x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t; emit(L.k ? 'plus' : 'hex', 1, { x, y, h: ((a.z || 0) + (b.z || 0)) / 2 + 14 - fl0(x, y), hr: 5, up: [4, 16], life: [.35, .6], s: [3.2, 1.4], c: L.k ? ['#4fe88a', '#ffffff'] : ['#ffd257', '#ffffff'], rot: 0, vx: (b.x - a.x) * .5, vy: (b.y - a.y) * .5 }); } }
  if (!my || !my.al || !HUE[my.c]) return;
  const [A, B, , shape] = HUE[my.c], h0 = me.z - fl0(me.x, me.y), fast = me.dashT > 0 || me.launchT > 0;
  if (fast || me.speedT > 0 && me.mov) { const n = rate(fast ? 130 : 22, dt); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, w = 20 + Math.random() * 26, cx = Math.cos(yaw), sy = Math.sin(yaw), s = Math.cos(a) * w, x = me.x + cx * 80 - sy * s, y = me.y + sy * 80 + cx * s, h = eye() + Math.sin(a) * w; beam([x, h, y], [x - cx * 46, h, y - sy * 46], .7, i % 2 ? A : B, .16, { a: .75, w1: .3 }); } } // 돌진과 가속: 눈앞을 스치는 속도선
  if (me.slideT > 0) P(me.x + Math.cos(yaw) * 34, me.y + Math.sin(yaw) * 34, 'puff', 24, { h: h0 + 3, r: 12, up: [5, 20], v: 30, life: [.4, .7], s: [7, 18], c: ['#bdb4a0'], a: .5 });
  if (me.overT > 0) P(me.x + Math.cos(yaw) * 40, me.y + Math.sin(yaw) * 40, 'zap', 12, { h: h0 + 8, hr: 40, r: 34, life: [.08, .18], s: [6, 4], c: [A, B], w: .1 }); // 볼트의 과부하
  if (S.kit?.run || S.kit?.buffs.length) P(me.x + Math.cos(yaw) * 44, me.y + Math.sin(yaw) * 44, 'spark', S.kit.run ? 26 : 9, { h: h0 + 4, hr: 38, r: 34, up: [6, 30], life: [.4, .8], s: [1.3, .6], c: [A, B], st: 1.2 }); // 신규 요원의 강화 상태
  if (me.invT > now) P(me.x + Math.cos(yaw) * 44, me.y + Math.sin(yaw) * 44, 'wind', 7, { h: h0 + 6, hr: 34, r: 34, up: [2, 12], life: [.5, .9], s: [5, 12], c: [A, B], a: .4, spin: 3 });
}
function scorch(x, y, r, col) { scorches.push({ x, y, r, col, t: performance.now() }); if (scorches.length > 8) scorches.shift(); }
const scorches = leveled([]); // 바닥 그을음: 빛나는 금이 식어 가며 6초 뒤 사라진다
function fxFrame(dt, now, my) { // frame()에서 매 장면 부른다
  fxTime.value = now / 1000 % 3600; if (S.ph !== 'lobby') fxPersist(dt, now, my);
  for (let i = scorches.length - 1; i >= 0; i--) { const s = scorches[i], age = (now - s.t) / 6000; if (age > 1) { scorches.splice(i, 1); continue; } M.ref = s.z; disc('crack', s.x, s.y, s.r, s.col[0], s.col[1], 1, age, .9); }
  M.ref = me.z; shake *= Math.pow(0.02, dt); fill *= Math.exp(-dt / .7);
}
const mySuit = () => SUIT[S && S.my && S.my.c] || ['', '', '#ffffff'];
let phWas = '', devWas = null;
let castT = 0, castCol = '#ffffff', ultT = 0, lowHpT = 0, ultReadyT = 0, beepT = 0, msgWas = '', msgT = 0;
const a4 = ab => ab[4] && ab[4](); // 이어지는 스킬의 두 번째 누름 차례인지
function castFx(k, before) { // 내가 스킬을 쓴 순간: 손앞에서 캐릭터 빛깔의 입자, 화면 가장자리 빛, 시전 소리. 순간이동했으면 떠난 자리와 도착한 자리에 빛가루
  [castId, castKey] = k === 'E' && thief() ? [S.loot[0], 'QECX'[S.loot[1]]] : [S.my.c, k]; const [A, B, D, shape] = HUE[castId] || HUE.bolt, h0 = me.z - fl0(me.x, me.y), ult = k === 'X';
  castT = performance.now(); castCol = A; castSound(); if (castId === 'hanul' && (castKey === 'Q' || castKey === 'C') && !(S.my.c === 'hanul' && me.tw)) bowLoose();
  const p = { x: me.x + Math.cos(yaw) * 46, y: me.y + Math.sin(yaw) * 46 }, h = eye() - 8 - fl0(p.x, p.y);
  emit(shape, ult ? 22 : 10, { ...p, h, r: 6, v: ult ? 120 : 70, up: [-20, 60], life: [.3, .6], s: [3.4, 1.4], c: [A, B], w: .3, er: 0, spin: 5, rot: shape === 'plus' ? 0 : undefined }); emit('spark', ult ? 34 : 14, { ...p, h, r: 4, v: ult ? 260 : 150, up: [-60, 110], life: [.16, .36], s: [1.2, .6], c: [B, A], st: 1 });
  if (ult) { ultT = castT; emit('spark', 46, { x: me.x, y: me.y, h: h0 + 2, r: 46, edge: 1, up: [180, 460], life: [.35, .8], s: [2, 1], c: [A, B], st: 1.6, dlr: .25 }); emit('ring', 3, { x: me.x, y: me.y, h: h0 + 4, life: [.4, .6], s: [20, 90], c: [A], dlr: .15 }); }
  if (before && Math.hypot(me.x - before.x, me.y - before.y) > 40) for (const q of [before, me]) emit('spark', 20, { x: q.x, y: q.y, h: h0 + 2, hr: 40, r: 14, up: [30, 160], v: 40, life: [.3, .7], s: [2, 1], c: [A, B], st: 1.4 });
}
function castAt(q, t) { // 다른 사람이 스킬을 쓴 순간: 그 사람 손에서 캐릭터 빛깔이 터진다 (눈에 보이는 사람만)
  if (!q.vis || q.covered || !HUE[q.c] || t - (q.castFx || 0) < 300) return; q.castFx = t; const [A, B, , shape] = HUE[q.c], p = { x: q.x + Math.cos(q.a) * 12, y: q.y + Math.sin(q.a) * 12 }, h = q.z + 26 - fl0(p.x, p.y);
  emit(shape, 9, { ...p, h, r: 4, v: 70, up: [0, 70], life: [.3, .6], s: [6, 2], c: [A, B], w: .3, er: 0, spin: 5 }); emit('spark', 14, { ...p, h, v: 160, up: [-20, 140], life: [.2, .4], s: [1.8, 1], c: [B, A], st: 1 }); emit('glow', 1, { ...p, h, life: [.25, .3], s: [26, 14], c: [A] });
}
let markAt = 0;
const showMark = (x, y) => { fx.push({ v: ['mark', x, y], t: performance.now() }); play('mark', 0.9); };
function mark() {
  const now = performance.now();
  if (!S || !S.my || S.my.t == null || !S.my.al || !M || S.ph === 'lobby' || now - markAt < 2000) return;
  markAt = now;
  const dx = Math.cos(yaw), dy = Math.sin(yaw), slope = Math.tan(pitch);
  if (M.boxes) { const p = aim3(1500); send({ t: 'mark', ...p }); return onLv(p.z, () => showMark(p.x, p.y)); }
  let t = 1500;
  for (const r of WALLS) t = Math.min(t, rayRect(me.x, me.y, dx, dy, r));
  for (const r of barriers()) t = Math.min(t, rayRect(me.x, me.y, dx, dy, r));
  for (let d = 12; d < t; d += 12) if (M.floor(me.x + dx * d, me.y + dy * d) > eye() + slope * d) { t = d; break; }
  const x = Math.round(me.x + dx * t), y = Math.round(me.y + dy * t);
  send({ t: 'mark', x, y }); showMark(x, y);
}
const ring = (type, p, r) => { fx.push({ z: p.z, v: [type, p.x, p.y, r], t: performance.now(), c: wield() }); };
function land(p) { if (p.z != null) return p; // 던진 것이 실제로 떨어지는 자리: 벽, 방벽, 닫힌 셔터, 건물 옆면은 못 뚫고 그 앞에 떨어진다
  const len = dist(me, p) || 1, dx = (p.x - me.x) / len, dy = (p.y - me.y) / len; let t = len;
  for (const r of solids()) t = Math.min(t, rayRect(me.x, me.y, dx, dy, r) - 16);
  const L = t, h1 = M.floor(me.x, me.y) + 24, h2 = M.floor(me.x + dx * L, me.y + dy * L) + 22; // 날아가는 높이는 아래 toss 그림과 같다
  for (let d = 12; d < L; d += 12) if (M.ground(me.x + dx * d, me.y + dy * d) > h1 + (h2 - h1) * d / L + Math.sin(Math.PI * d / L) * 45) { t = d - 12; break; }
  t = Math.max(0, t);
  const near = (v, from) => v > from ? Math.floor(v) : Math.ceil(v); // 내 쪽으로 반올림해야 벽 안으로 안 들어간다
  const q = { x: near(me.x + dx * t, me.x), y: near(me.y + dy * t, me.y) }; if (M.boxes) q.z = Math.round(M.floor(q.x, q.y, me.z)); return q;
}
function spread(pts, gap = 120) { // 여러 개를 던질 때: 벽에 막혀 같은 자리에 겹치는 것은 뺀다 (피해가 몇 배로 쌓이지 않게)
  const out = []; for (const p of pts.map(land)) if (out.every(q => dist(p, q) >= gap)) out.push(p); return out;
}
function toss(p, fn) { // 멀리 던지는 스킬은 0.3초 날아간 뒤에 터진다
  p = land(p); if (dist(me, p) < 40) return fn(p);
  fx.push({ z: p.z, z0: me.z, v: ['toss', me.x, me.y, p.x, p.y], t: performance.now(), c: wield() }); setTimeout(() => fn(p), 300);
}
const blindIf = (x, y, z) => { const off = Math.atan2(y - me.y, x - me.x) - yaw, half = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect); // 터지는 순간 가깝고, 안 가려지고, 화면 안에 보이면 눈이 먼다
  if (S && S.my && S.my.al && !lightless() && dist(me, { x, y }) < 500 && !blocked(me, { x, y, z }) && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < half) { me.blindT = 2; play('blind'); } };
const flash = (p, c) => { if (!c) p = land(p); else if (M.boxes) p.z = Math.round(M.floor(p.x, p.y, me.z)); const t = performance.now(), who = wield(); fx.push({ z: p.z, z0: me.z, v: ['toss', me.x, me.y, p.x, p.y, c && c.x, c && c.y], t, c: who }, { z: p.z, v: ['fuse', p.x, p.y], t, c: who }); setTimeout(() => { fx.push({ z: p.z, v: ['flash', p.x, p.y, 500], t: performance.now(), c: who }); if (who !== 'arc') blindIf(p.x, p.y, p.z); }, 1000); send({ t: 'flash', ...p, cx: c && Math.round(c.x), cy: c && Math.round(c.y) }); }; // 섬광탄: 바로 알리고, 모두의 화면에서 1초 뒤에 터진다. 아크만 자기 섬광에 눈이 안 먼다
function curvePath(side) { // 휘는 섬광: 앞으로 가다가 옆(side 1 = 오른쪽)으로 휘어 떨어진다. 가는 길에 벽이 있으면 그 앞에 떨어진다
  const c = ahead(260), e = { x: c.x - Math.sin(yaw) * 240 * side, y: c.y + Math.cos(yaw) * 240 * side }, at = [];
  let p = { x: Math.round(me.x), y: Math.round(me.y) }, end = 0;
  for (let i = 1; i <= 20; i++) { const k = i / 20, x = (1 - k) * (1 - k) * me.x + 2 * k * (1 - k) * c.x + k * k * e.x, y = (1 - k) * (1 - k) * me.y + 2 * k * (1 - k) * c.y + k * k * e.y; if (!free(x, y)) break; at.push(p = { x: Math.round(x), y: Math.round(y) }); end = k; }
  return { p, at, c: { x: me.x + (c.x - me.x) * end, y: me.y + (c.y - me.y) * end } }; // 끊긴 데까지만 그리게 가운데 점도 줄인다
}
const curveFlash = side => { const { p, c } = curvePath(side); flash(p, c); };
// 휘는 섬광의 방향 고르기: Q를 누르면 두 길이 보이고, 왼쪽이나 오른쪽을 눌러 던진다. Q를 다시 누르면 그만둔다
const bending = () => me.bend && playing() && S.my && S.my.al && wield() === 'arc';
function bendGo(side) { me.side = side; cast(myKey('Q')); me.side = 0; me.bend = false; }
function drawBend(CW, CH) {
  drawNew2(CW, CH); drawNew3(CW, CH); drawNew4(CW, CH); drawLaw(CW, CH); drawBeat(CW, CH); drawVolto(CW, CH);
  const on = bending(); document.body.classList.toggle('bend', !!on); if (!on) return;
  for (const side of [-1, 1]) {
    const col = side < 0 ? '#ffd166' : '#82ebda', pts = curvePath(side).at.map((q, i) => new THREE.Vector3(q.x, me.z + 26 - i, q.y).project(camera)).filter(v => v.z < 1).map(v => [(v.x + 1) / 2 * CW, (1 - v.y) / 2 * CH]);
    ctx.fillStyle = col; pts.forEach(([x, y], i) => { ctx.beginPath(); ctx.arc(x, y, i === pts.length - 1 ? 9 : 3.5, 0, 7); ctx.fill(); });
    if (!TOUCH) text(side < 0 ? '◀ 왼쪽 클릭' : '오른쪽 클릭 ▶', CW / 2 + side * 110, CH * .62, 20, col);
  }
  text(TOUCH ? '던질 방향을 누르세요' : `${myKey('Q')}를 다시 누르면 취소`, CW / 2, CH * (TOUCH ? .4 : .66), 15, '#ffffff');
}
function smokeAt(p, r, d) { toss(p, p => { send({ t: 'smoke', ...p, r, d }); extra.push({ s: [p.x, p.y, r, p.z], until: performance.now() + 1500 }); }); }
// 지도에서 고르는 스킬(헤이즈의 연막, 하우저의 집중 포격): 한 번 누르면 큰 지도가 열리고, 지도에서 누른 자리에 쓴다. pick은 지도가 열려 있는 동안의 { 커서 자리(화면 좌표), 스킬 키, 캐릭터 }
let pickMap = null;
const SHELLS = [[0, 0], [200, 0], [-200, 0], [0, 200], [0, -200]]; // 집중 포격이 떨어지는 자리 (rules.js의 SHELLS와 같다)
const bigMs = () => Math.min(hud.width * .8 / W, hud.height * .66 / H); // 큰 지도의 배율
const pickOn = () => !!pickMap && playing() && S.my?.al && wield() === pickMap.c && !(me.darkT > 0);
const pickPt = () => { // 커서가 가리키는 맵 자리. ok는 쓸 수 있는 자리인지 (맵 안이고 벽 속이 아님)
  const ms = bigMs(), x = Math.round((pickMap.x - hud.width / 2) / ms + W / 2), y = Math.round((pickMap.y - hud.height / 2) / ms + H / 2), z = M.boxes ? Math.round(M.floor(x, y, me.z)) : undefined;
  return { x, y, z, ok: x > 0 && y > 0 && x < W && y < H && !hard(z).concat(PITS).some(r => circRect(x, y, 5, r)) };
};
function mapPick(k, fn) { // 지도를 여는 첫 번째 누름은 false라서 횟수나 필살기 점수를 쓰지 않는다
  if (!pickMap) {
    if (me.darkT > 0) { note('어두워서 지도를 볼 수 없습니다'); return false; }
    const ms = bigMs(); pickMap = { x: hud.width / 2 + (me.x - W / 2) * ms, y: hud.height / 2 + (me.y - H / 2) * ms, k, key: myKey(k), c: wield() }; mouse.down = mouse.right = false; mouse.nx = 0;
    return false;
  }
  const { ok, ...p } = pickPt(); if (!ok) { note('벽 안이나 맵 밖에는 쓸 수 없습니다'); return false; }
  pickMap = null; fn(p);
}
