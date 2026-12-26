// 내 방: 얻은 총 여섯 자루와 트로피 여섯 개, 캐릭터 한 명을 진열하는 입체 방. 친구와 같은 클랜 사람이 구경 온다. 저장과 확인은 서버의 den.js
// 게임 화면(index.html)의 그리기 도구를 빌려 #denView 안에 그린다. 벽과 바닥은 한 번 그린 그림이고, 물건은 하나에 그리기 한두 번이라 경기보다 훨씬 가볍다
window.den = (THREE, K) => {
  const { $, pm, bake, sky, tag, SKINS, TIERS, CARDS, TITLES } = K, SLOTS = 6, TAU = Math.PI * 2, P2 = Math.PI / 2, FONT = '"Pretendard Variable", "Noto Sans KR", sans-serif';
  const W = 13.6, H = 11.6, BACK = -4, FRONT = 9; // 방의 반폭, 높이, 뒷벽과 앞쪽 끝. 카메라는 앞에서 뒷벽을 본다
  const gunAt = i => [(i % 2 ? 1 : -1) * 7.7, 7.75 - (i >> 1) * 1.95, BACK + .55], cupAt = i => [(i < 3 ? -1 : 1) * 7.7 + (i % 3 - 1) * 2.1, 1.62, BACK + 1.05];
  // 방 분위기. 서버의 den.js THEMES와 수가 같다. 번호가 저장되므로 맨 뒤에만 붙인다
  const THEMES = [
    { n: '요원 숙소', d: '밤의 도시가 보이는 숙소', wall: ['#1d3d4d', '#102733'], line: '#0a1b25', edge: '#3b6678', floor: ['#1a2f3a', '#16272f'], glow: '#7df4e5', cab: '#22404f', top: '#3a6172', rug: '#0f4d55' },
    { n: '노을 다락방', d: '나무 벽에 노을이 드는 방', wall: ['#a8744a', '#7d5031'], line: '#5a3620', edge: '#c9925f', floor: ['#7a4d2c', '#6b4225'], glow: '#ffc36b', cab: '#6a4128', top: '#8d5c38', rug: '#8c3b34' },
    { n: '우주 정거장', d: '창밖으로 지구가 뜬 정거장', wall: ['#cfd8de', '#a5b3bd'], line: '#7d8c97', edge: '#ffffff', floor: ['#8d9aa4', '#7f8c96'], glow: '#8fd4ff', cab: '#cfd8de', top: '#dde5ea', rug: '#35506a' },
    { n: '네온 오락실', d: '밤새 불이 켜진 오락실', wall: ['#2c1746', '#190b2c'], line: '#12071f', edge: '#ff5fc4', floor: ['#23123a', '#190c2b'], glow: '#ff6fd0', cab: '#341c55', top: '#53307f', rug: '#1d3f7d' },
  ];
  // 트로피: 기록(서버가 준 rec)이 goals를 넘을 때마다 동, 은, 금, 백금으로 바뀐다
  const METAL = [['동', '#c07a45'], ['은', '#a3b3c0'], ['금', '#f2b632'], ['백금', '#a6ecf5']];
  const TROPHIES = {
    cup: { n: '신재혁배 e스포츠 대회', how: '대회에 참가하거나 우승하면 받습니다', goals: [1, 2], metal: [1, 2], say: v => v > 1 ? '우승' : '참가' },
    w: { n: '승리의 컵', how: '사람과 겨룬 경기 이기기', goals: [10, 50, 150, 400], u: '승' }, k: { n: '사냥꾼의 과녁', how: '사람과 겨룬 경기에서 킬 하기', goals: [50, 500, 2000, 5000], u: '킬' }, a: { n: '단짝의 고리', how: '사람과 겨룬 경기에서 도움 하기', goals: [30, 150, 500, 1500], u: '도움' },
    rt: { n: '랭크 방패', how: '빠른 매칭 랭크 올리기', goals: [800, 950, 1100, 1250], say: v => v ? K.rank(v) : '아직 없음', next: v => K.rank(v) }, sn: { n: '시즌의 깃발', how: '시즌 패스 끝까지 열기', goals: [1, 2, 3, 4], u: '시즌' }, pt: { n: '장인의 별', how: '한 캐릭터의 숙련도 쌓기', goals: [300, 1000, 3000, 8000], u: '점' },
    mv: { n: '주인공의 왕관', how: '최우수 선수 되기', goals: [1, 20, 100, 300], u: '번' }, cl: { n: '벼랑 끝의 불꽃', how: '혼자 남아서 라운드 이기기', goals: [1, 10, 50, 150], u: '번' }, sk: { n: '수집가의 보석', how: '총 스킨 모으기', goals: [20, 100, 250, 400], u: '개' },
  };
  const num = v => v.toLocaleString('ko-KR'), step = id => TROPHIES[id].goals.filter(g => D.rec[id] >= g).length, metalOf = id => { const n = step(id) - 1; return (TROPHIES[id].metal || [0, 1, 2, 3])[n]; }, valueOf = (id, v = D.rec[id]) => TROPHIES[id].say ? TROPHIES[id].say(v) : num(v) + TROPHIES[id].u;

  // ---- 그림: 벽, 바닥, 창밖 ----
  const rnd = i => { const v = Math.sin(i * 127.1 + 9.7) * 43758.5453; return v - Math.floor(v); };
  const canvas = (w, h, uw, uh, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.scale(w / uw, h / uh); draw(x, uw, uh); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const lin = (x, a, b, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  const pool = (x, cx, cy, rx, ry, c, a) => { x.save(); x.translate(cx, cy); x.scale(rx, ry); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, c); g.addColorStop(1, c + '00'); x.globalAlpha = a; x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); };
  const shade = (x, cx, cy, rx, ry, a) => pool(x, cx, cy, rx, ry, '#000000', a);
  function wallArt(x, w, h, th, T) { // 벽 바탕 (단위 = 방의 길이, y는 위에서 아래로)
    x.fillStyle = lin(x, ...T.wall, h); x.fillRect(0, 0, w, h);
    if (th === 1) for (let j = 0, y = 0; y < h; j++, y += .8) { x.fillStyle = `rgba(${j % 2 ? '40,18,6' : '255,214,160'},${.05 + rnd(j) * .07})`; x.fillRect(0, y, w, .8); x.fillStyle = T.line; x.globalAlpha = .55; x.fillRect(0, y, w, .045); for (let i = 0; i < 4; i++) x.fillRect((rnd(j * 9 + i) * .25 + i * .25) * w, y, .035, .8); x.globalAlpha = .12; for (let i = 0; i < 9; i++) x.fillRect(rnd(j * 31 + i) * w, y + .12 + rnd(j * 7 + i) * .55, 1.2 + rnd(i + j) * 2, .02); x.globalAlpha = 1; }
    else if (th === 3) { x.strokeStyle = '#7b3fd0'; x.lineWidth = .025; x.globalAlpha = .5; for (let i = 0; i <= w; i += 1) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let i = 0; i <= h; i += 1) { x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } x.globalAlpha = 1; for (let i = 0; i < 26; i++) { x.fillStyle = ['#ff5fc4', '#58d8ff', '#ffd45e'][i % 3]; x.globalAlpha = .1 + rnd(i) * .16; x.fillRect(Math.floor(rnd(i * 3) * w), Math.floor(rnd(i * 5) * h), 1, 1); } x.globalAlpha = 1; }
    else { const cw = th ? 4 : 3, ch = th ? 3.2 : 2.4; for (let j = 0; j * ch < h; j++) for (let i = 0; i * cw < w; i++) { const a = i * cw, b = j * ch; x.fillStyle = `rgba(255,255,255,${rnd(i * 13 + j) * .05})`; x.fillRect(a, b, cw, ch); x.fillStyle = T.line; x.fillRect(a, b, cw, .05); x.fillRect(a, b, .05, ch); x.fillStyle = T.edge; x.globalAlpha = .4; x.fillRect(a + .05, b + .05, cw - .05, .03); x.globalAlpha = .55; for (const [p, q] of [[.22, .24], [cw - .2, .24], [.22, ch - .2], [cw - .2, ch - .2]]) { x.beginPath(); x.arc(a + p, b + q, .05, 0, 7); x.fill(); } x.globalAlpha = 1; } }
    shade(x, w / 2, 0, w * .7, 1.6, .5); shade(x, w / 2, h, w * .7, 1.7, .55); x.fillStyle = T.line; x.fillRect(0, h - .34, w, .34); x.fillStyle = T.glow; x.globalAlpha = .8; x.fillRect(0, h - .38, w, .05); x.globalAlpha = 1;
  }
  const back = (th, T) => canvas(1536, 742, W * 2, H, (x, w, h) => { wallArt(x, w, h, th, T);
    for (let i = 0; i < SLOTS; i++) { const [gx, gy] = gunAt(i); pool(x, gx + W, h - gy - .55, 4, 1.35, T.glow, .3); shade(x, gx + W, h - gy + .3, 3.3, .7, .28); } pool(x, W, h - 6, 5.5, 4, T.glow, .22); for (const s of [-7.7, 7.7]) shade(x, W + s, h - .6, 4, 1.5, .55); });
  const VIEW = [ // 창밖 (6×4.4)
    (x, w, h) => { x.fillStyle = lin(x, '#0a1330', '#40457c', h); x.fillRect(0, 0, w, h); pool(x, w * .7, h * .9, 4, 2, '#ff9d7a', .5); x.fillStyle = '#eef3ff'; for (let i = 0; i < 40; i++) x.fillRect(rnd(i) * w, rnd(i + 50) * h * .5, .02, .02); for (let l = 0; l < 3; l++) for (let i = 0; i < 12; i++) { const bw = .45 + rnd(i + l * 20) * .35, bh = (1 + rnd(i * 3 + l) * 1.8) * (1.15 - l * .2), bx = i * .55 - .2; x.fillStyle = ['#2a3160', '#1a2148', '#0c1230'][l]; x.fillRect(bx, h - bh, bw, bh); for (let k = 0; k < 14; k++) if (rnd(i * 17 + k + l * 91) > .45) { x.fillStyle = ['#ffd98a', '#7df4e5', '#ffb27a'][k % 3]; x.globalAlpha = .4 + l * .25; x.fillRect(bx + .08 + (k % 3) * .14, h - bh + .15 + (k / 3 | 0) * .24, .06, .09); x.globalAlpha = 1; } } },
    (x, w, h) => { x.fillStyle = lin(x, '#5a3f7d', '#ffb163', h); x.fillRect(0, 0, w, h); pool(x, w * .5, h * .66, 3, 2, '#fff0b8', .9); x.fillStyle = '#fff6d0'; x.beginPath(); x.arc(w * .5, h * .66, .42, 0, 7); x.fill(); for (let i = 0; i < 7; i++) pool(x, rnd(i) * w, h * (.12 + rnd(i + 9) * .35), 1.3, .16, '#ffcfae', .8); for (const [c, y, a] of [['#b4607a', 2.9, .35], ['#7b3f63', 3.3, .28], ['#43264a', 3.75, .2]]) { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= w + .1; i += .1) x.lineTo(i, y + Math.sin(i * 1.3 + y * 5) * a + Math.sin(i * 3.1 + y) * a * .3); x.lineTo(w, h); x.fill(); } },
    (x, w, h) => { x.fillStyle = '#03060f'; x.fillRect(0, 0, w, h); for (let i = 0; i < 130; i++) { x.fillStyle = i % 5 ? '#ffffff' : '#9fd0ff'; x.globalAlpha = .3 + rnd(i) * .7; const s = .015 + rnd(i * 7) * .025; x.fillRect(rnd(i * 3) * w, rnd(i * 5) * h, s, s); } x.globalAlpha = 1; pool(x, w * .55, h + 1.5, 4.6, 4.6, '#5fb4ff', .75); x.save(); x.beginPath(); x.arc(w * .55, h + 1.5, 3.4, 0, 7); x.clip(); x.fillStyle = lin(x, '#3f97e0', '#0c2f63', h); x.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { x.fillStyle = i % 3 ? '#f4fbff' : '#4f9a63'; x.globalAlpha = i % 3 ? .5 : .8; x.beginPath(); x.ellipse(rnd(i) * w, h * .62 + rnd(i + 4) * 1.6, .3 + rnd(i + 8) * .8, .1 + rnd(i + 2) * .16, -.2, 0, 7); x.fill(); } x.restore(); x.globalAlpha = 1; },
    (x, w, h) => { x.fillStyle = lin(x, '#12062a', '#53206c', h); x.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const c = ['#ff4fae', '#4fd6ff', '#ffd14f', '#8dff9a'][i % 4], a = (i % 3) * 2 + .3, b = (i / 3 | 0) * 1.4 + .3; x.shadowColor = c; x.shadowBlur = 26; x.strokeStyle = c; x.lineWidth = .06; x.strokeRect(a, b, 1.4, .95); x.beginPath(); if (i % 3 === 0) x.arc(a + .7, b + .48, .26, 0, 7); else if (i % 3 === 1) { x.moveTo(a + .7, b + .2); x.lineTo(a + 1, b + .72); x.lineTo(a + .4, b + .72); x.closePath(); } else { x.moveTo(a + .35, b + .3); x.lineTo(a + 1.05, b + .3); x.moveTo(a + .35, b + .5); x.lineTo(a + .85, b + .5); x.moveTo(a + .35, b + .7); x.lineTo(a + 1.05, b + .7); } x.stroke(); } x.shadowBlur = 0; },
  ];
  const DEEP = FRONT - BACK, side = (th, T, flip) => canvas(1024, 914, DEEP, H, (x, w, h) => { // 옆벽: 큰 창 하나. 그림의 왼쪽이 뒷벽 쪽(flip이면 거꾸로)
    if (flip) { x.translate(w, 0); x.scale(-1, 1); } wallArt(x, w, h, th, T); const vx = 1.2, vy = 1.7, vw = 6.4, vh = 4.6; x.fillStyle = T.line; x.fillRect(vx - .28, vy - .28, vw + .56, vh + .56); x.fillStyle = T.top; x.fillRect(vx - .2, vy - .2, vw + .4, vh + .4);
    x.save(); x.translate(vx, vy); x.beginPath(); x.rect(0, 0, vw, vh); x.clip(); VIEW[th](x, vw, vh); x.restore(); x.fillStyle = T.top; for (const f of [1 / 3, 2 / 3]) x.fillRect(vx + vw * f - .06, vy, .12, vh); if (th === 1) x.fillRect(vx, vy + vh / 2 - .06, vw, .12); x.fillStyle = 'rgba(255,255,255,.07)'; x.beginPath(); x.moveTo(vx + .4, vy + vh); x.lineTo(vx + 2.4, vy); x.lineTo(vx + 3.3, vy); x.lineTo(vx + 1.3, vy + vh); x.fill(); shade(x, 0, h / 2, 1.6, h * .7, .5); });
  const ground = (th, T) => canvas(1024, 556, W * 2, DEEP, (x, w, h) => {
    const s = th === 1 ? .95 : 2; for (let j = 0; j * s < h; j++) for (let i = 0; i * (th === 1 ? 4 : s) < w + 4; i++) { const pw = th === 1 ? 4 : s, a = i * pw - (th === 1 ? rnd(j) * 4 : 0), b = j * s; x.fillStyle = T.floor[th === 1 ? j + i & 1 : i + j & 1]; x.fillRect(a, b, pw, s); x.fillStyle = `rgba(255,255,255,${rnd(i * 7 + j * 3) * .05})`; x.fillRect(a, b, pw, s); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(a, b, pw, .035); x.fillRect(a, b, .035, s); }
    const cz = 1.3 - BACK; x.fillStyle = T.rug; x.beginPath(); x.ellipse(W, cz, 4.6, 3.1, 0, 0, 7); x.fill(); x.strokeStyle = T.glow; x.lineWidth = .1; x.globalAlpha = .8; x.beginPath(); x.ellipse(W, cz, 4.25, 2.8, 0, 0, 7); x.stroke(); x.globalAlpha = 1; pool(x, W, cz + .6, 5.5, 3.6, T.glow, .3); shade(x, W, cz + .15, 2.7, 2, .6);
    for (const p of [-7.7, 7.7]) { shade(x, W + p, 2, 4.8, 1.9, .75); pool(x, W + p, 4.6, 4.6, 2.3, T.glow, .14); } shade(x, W, 0, W * 1.3, 1.6, .6); for (const p of [0, w]) shade(x, p, h / 2, 2, h * .7, .45); for (const p of [1.3, w - 1.3]) shade(x, p, 2.6, 1.8, 2, .6); });

  // ---- 물건 ----
  const pile = () => { const g = new THREE.Group(), put = (geo, c, x, y, z, o, r = .7, m = .05) => { const q = new THREE.Mesh(geo, pm(c, r, m)); q.position.set(x, y, z); if (o) q.rotation.set(...o); g.add(q); return q; };
    return { put, box: (c, x, y, z, w, h, d, o, r, m) => put(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z, o, r, m), cyl: (c, x, y, z, r, h, r2 = r, n = 24, o, a, b) => put(new THREE.CylinderGeometry(r2, r, h, n), c, x, y + h / 2, z, o, a, b), ball: (c, x, y, z, r, a, b) => put(new THREE.SphereGeometry(r, 18, 12), c, x, y, z, null, a, b), done: () => { const q = new THREE.Mesh(bake(g), sky()); g.traverse(o => o.geometry?.dispose()); return q; } }; };
  function furnish(th, T) { // 진열장 둘, 받침대, 천장 등, 분위기마다 다른 물건
    const p = pile(), { box, cyl, ball, put } = p, z = BACK + 1.05;
    for (const s of [-7.7, 7.7]) { box(T.cab, s, .12, z, 6.9, 1.3, 1.7); box(T.line, s, 0, z, 6.6, .14, 1.5); box(T.top, s, 1.42, z, 7.1, .2, 1.86, null, .35, .3); for (let i = -1; i < 2; i++) { box(T.line, s + i * 2.25, .3, z + .86, 2.05, .95, .03); box(T.cab, s + i * 2.25, .36, z + .88, 1.93, .83, .04); box(T.top, s + i * 2.25, 1.02, z + .92, .6, .06, .06, null, .3, .6); } }
    cyl(T.line, 0, 0, 1.3, 2.25, .16, 2.2, 48); cyl(T.cab, 0, .16, 1.3, 2.05, .3, 2, 48); cyl(T.top, 0, .46, 1.3, 1.95, .08, 1.95, 48, null, .35, .3);
    box(T.line, 0, 5.6, BACK + .08, 7.7, 2.75, .12); for (const y of [5.62, 8.21]) box(T.top, 0, y, BACK + .16, 7.7, .13, .16, null, .3, .6); for (const s of [-3.79, 3.79]) box(T.top, s, 5.62, BACK + .16, .13, 2.72, .16, null, .3, .6); // 배너 액자
    for (let i = 0; i < SLOTS; i++) { const [x, y] = gunAt(i); box(T.line, x, y - .82, BACK + .06, 6.7, 1.64, .1); box(T.cab, x, y - .76, BACK + .09, 6.58, 1.52, .1); for (const s of [-1.5, 1.5]) box(T.top, x + s, y - .75, BACK + .3, .12, .3, .4, null, .3, .6); }
    for (const s of [-1, 1]) box(T.line, s * W, H - .2, 2.5, .3, .3, DEEP); 
    for (const s of [-1, 1]) { const x = s * 12.3, q = -2; // 진열장 바깥쪽 양옆
      if (th === 0) { box('#2d4a58', x, 0, q, 1.9, 1.1, 1.5); box('#ff8a4c', x, .5, q + .76, 1.9, .1, .02); box('#385a69', x - s * .1, 1.1, q - .1, 1.4, .8, 1.2, [0, .2, 0]); box('#7df4e5', x - s * .1, 1.44, q + .5, .5, .08, .1, [0, .2, 0]); cyl('#22363f', x, 0, q + 1.7, .34, .9, .34); cyl('#ff8a4c', x, .62, q + 1.7, .35, .1, .35); }
      if (th === 1) { cyl('#a65a3c', x, 0, q, .55, 1, .75); cyl('#3d2617', x, .96, q, .68, .06); for (let i = 0; i < 11; i++) { const a = i * 2.4, l = 1.1 + rnd(i) * .7, o = put(new THREE.SphereGeometry(1, 10, 6), ['#5f8f4a', '#4a7a3f', '#7aa858'][i % 3], x + Math.cos(a) * .5, 1.5 + rnd(i + 3) * 1.1, q + Math.sin(a) * .5, [Math.sin(a) * .7, 0, -Math.cos(a) * .7]); o.scale.set(.2, l * .6, .09); } for (let i = 0; i < 5; i++) box(['#c8553d', '#e0a848', '#3f6f7c', '#7a5aa0', '#d8c7a4'][i], x + rnd(i) * .1, i * .17, q + 1.7, 1.1, .16, .8, [0, rnd(i + 5) * .5, 0]); }
      if (th === 2) { cyl('#e9eff2', x, 0, q, .8, .7, .8); cyl('#8fd4ff', x, .7, q, .72, .06, .72); for (let i = 0; i < 9; i++) { const a = i * 2.4, o = put(new THREE.ConeGeometry(.12, 1.2 + rnd(i), 6), ['#6fbf73', '#4f9f6a'][i % 2], x + Math.cos(a) * .32, 1.3 + rnd(i) * .3, q + Math.sin(a) * .32, [Math.sin(a) * .35, 0, -Math.cos(a) * .35]); o.scale.z = .5; } cyl('#f7fafb', x, .1, q + 1.7, .36, 1.3, .36); ball('#f7fafb', x, 1.4, q + 1.7, .36); cyl('#ff8a4c', x, .9, q + 1.7, .37, .14, .37); }
      if (th === 3) { box('#3a1d63', x, 0, q, 1.9, 3.6, 1.6, [0, -s * .45, 0]); const u = (dx, y, dz, w, h, d, c, rx = 0) => { const a = -s * .45, o = box(c, x + dx * Math.cos(a) + dz * Math.sin(a), y, q - dx * Math.sin(a) + dz * Math.cos(a), w, h, d); o.rotation.set(rx, a, 0, 'YXZ'); return o; }; u(0, 3.05, .82, 1.8, .45, .06, s > 0 ? '#58d8ff' : '#ffd45e'); u(0, 1.85, .81, 1.55, 1.05, .05, '#0b0720'); for (let i = 0; i < 12; i++) u(-.6 + (i % 4) * .4, 2 + (i / 4 | 0) * .28, .85, .2, .14, .02, ['#ff5fc4', '#58d8ff', '#8dff9a', '#ffd45e'][(i * 5 + (s > 0)) % 4]); u(0, 1.35, 1, 1.8, .14, .6, '#53307f', .15); for (let i = 0; i < 3; i++) u(-.1 + i * .3, 1.5, 1.05, .16, .08, .16, ['#ff5fc4', '#ffd45e', '#58d8ff'][i]); u(-.5, 1.5, 1.05, .07, .35, .07, '#e8e4f4'); u(-.5, 1.82, 1.05, .16, .16, .16, '#ff5445'); } }
    return p.done();
  }
  function trophy(id, m) { // 트로피 하나. 밑면이 y = 0, 높이 1.7쯤
    const p = pile(), { box, cyl, ball, put } = p, c = METAL[m][1], G = [c, 0, .28, .75], ring = (R, r, x, y, z, o, n = 30, arc) => put(new THREE.TorusGeometry(R, r, 10, n, arc), c, x, y, z, o, .28, .75), turn = (pts, col = c) => put(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), 32), col, 0, 0, 0, null, .28, .75);
    const flat = (pts, d, z, col = c, k = 1) => { const s = new THREE.Shape(pts.map(q => new THREE.Vector2(q[0] * k, q[1] * k))), q = put(new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), col, 0, 0, z, null, .28, .75); return q; };
    box('#20262d', 0, 0, 0, 1.05, .22, .9, null, .4, .2); box('#343c45', 0, .22, 0, .86, .1, .74, null, .4, .2); box(c, 0, .05, .455, .5, .12, .02, null, .3, .7);
    const stem = (h = .3) => cyl(c, 0, .32, 0, .2, h, .09, 20, null, .28, .75);
    if (id === 'w') { stem(); turn([[0, .6], [.12, .6], [.3, .72], [.42, .98], [.46, 1.4], [.5, 1.44], [.44, 1.44], [.38, 1], [0, .8]]); for (const s of [-1, 1]) ring(.23, .05, s * .47, 1.14, 0, [0, 0, s > 0 ? -P2 : P2], 16, Math.PI); }
    if (id === 'cup') { stem(.18); turn([[0, .48], [.3, .5], [.36, .6], [.2, .68], [.24, .8], [.46, .92], [.42, .96], [0, .86]]); const q = put(new THREE.OctahedronGeometry(.36), m > 1 ? '#7df4ff' : '#dfe9f0', 0, 1.36, 0, [0, .4, 0], .1, .9); q.scale.y = 1.35; for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + P2; put(new THREE.ConeGeometry(.07, .7, 8), c, Math.cos(a) * .42, 1.2, Math.sin(a) * .42, [Math.sin(a) * -.25, 0, Math.cos(a) * .25], .28, .75); } }
    if (id === 'k') { stem(.2); ring(.5, .07, 0, 1.08, 0); ring(.27, .05, 0, 1.08, 0); ball('#ff5445', 0, 1.08, 0, .1, .3, .3); for (let i = 0; i < 4; i++) { const a = i * P2; box(c, Math.cos(a) * .48, 1.08 + Math.sin(a) * .48 - .14, 0, .07, .28, .08, [0, 0, a - P2], .28, .75); } }
    if (id === 'a') { stem(.2); ring(.32, .08, -.2, .95, 0, [0, .5, .3]); ring(.32, .08, .2, 1.18, 0, [0, -.5, .3]); }
    if (id === 'rt') { stem(.16); flat([[-.45, 1.6], [0, 1.72], [.45, 1.6], [.42, 1], [0, .52], [-.42, 1]], .1, -.05); flat([[-.3, 1.48], [0, 1.56], [.3, 1.48], [.28, 1.04], [0, .72], [-.28, 1.04]], .06, .06, '#20303c'); for (let i = 0; i <= m; i++) for (const s of [-1, 1]) box(c, s * .1, .92 + i * .15, .15, .24, .055, .03, [0, 0, -s * .5], .28, .75); }
    if (id === 'sn') { cyl(c, -.34, .32, 0, .045, 1.4, .035, 12, null, .28, .75); ball(c, -.34, 1.76, 0, .08, .28, .75); const g = new THREE.PlaneGeometry(.86, .62, 12, 4), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin((a.getX(i) + .43) * 6) * .09 * (a.getX(i) + .5)); g.computeVertexNormals(); for (const r of [0, Math.PI]) { const q = put(g.clone(), ['#e2574c', '#8b6fd6', '#e79a4a', '#2fa3a0'][Math.min(3, D.rec.sn - 1)], .11, 1.38, 0, null, .7, 0); if (r) { const ix = q.geometry.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; q.geometry.computeVertexNormals(); } } }
    if (id === 'pt' ) { stem(.3); flat(Array.from({ length: 10 }, (_, i) => { const a = P2 + i * Math.PI / 5, r = i % 2 ? .24 : .55; return [Math.cos(a) * r, 1.14 + Math.sin(a) * r]; }), .14, -.07); }
    if (id === 'mv') { put(new THREE.SphereGeometry(.42, 20, 8, 0, TAU, 0, P2), '#8c2f3b', 0, .32, 0, null, .85, 0).scale.y = .5; put(new THREE.CylinderGeometry(.47, .42, .34, 32, 1, true), c, 0, .78, 0, null, .28, .75); ring(.43, .05, 0, .62, 0, [P2, 0, 0], 32); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, X = Math.cos(a) * .47, Z = Math.sin(a) * .47; put(new THREE.ConeGeometry(.13, .42, 4), c, X, 1.12, Z, [Z * .3, -a, -X * .3], .28, .75); ball(i % 2 ? '#ff5f7a' : '#7df4e5', X * 1.08, 1.36, Z * 1.08, .06, .2, .5); } }
    if (id === 'cl') { cyl(c, 0, .32, 0, .16, .42, .3, 24, null, .28, .75); for (const [col, r, h, dx, dz] of [['#ff6a3a', .3, 1, 0, 0], ['#ff8f3f', .2, .7, .17, .08], ['#ff8f3f', .18, .6, -.18, .06], ['#ffd45e', .17, .55, 0, .17]]) { const q = put(new THREE.LatheGeometry([[0, 0], [.7, .12], [1, .3], [.75, .55], [.32, .8], [0, 1]].map(v => new THREE.Vector2(v[0] * r, v[1] * h)), 16), col, dx, .72, dz, [0, 0, -dx * .6], .5, 0); q.material = K.glow(col); } }
    if (id === 'sk') { stem(.14); ring(.36, .04, 0, .55, 0, [P2, 0, 0]); for (let i = 0; i < 4; i++) { const a = i * P2 + .78; box(c, Math.cos(a) * .3, .5, Math.sin(a) * .3, .06, .34, .06, [Math.sin(a) * .35, 0, -Math.cos(a) * .35], .28, .75); } const q = put(new THREE.CylinderGeometry(.27, .46, .2, 8), '#b78cff', 0, 1.4, 0, null, .08, .9), r = put(new THREE.ConeGeometry(.46, .66, 8), '#8f5cf0', 0, .97, 0, [Math.PI, 0, 0], .08, .9); r.rotation.y = q.rotation.y = .2; }
    const q = p.done(); q.scale.setScalar(.92); return q;
  }

  // ---- 장면 ----
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 80), room = new THREE.Group(), guns = new THREE.Group(), cups = new THREE.Group(), marks = new THREE.Group(), ray = new THREE.Raycaster(); scene.add(room, guns, cups, marks);
  const hits = []; // 누를 수 있는 자리: 보이지 않는 상자
  const spot = (kind, i, [x, y, z], w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.position.set(x, y, z); m.updateMatrixWorld(); m.userData = { kind, i }; hits.push(m); };
  for (let i = 0; i < SLOTS; i++) { spot('g', i, gunAt(i), 6.6, 1.7, .8); const [x, y, z] = cupAt(i); spot('t', i, [x, y + .85, z], 2, 1.8, 1.4); } spot('ch', 0, [0, 2.6, 1.3], 2.6, 4.4, 2.2); spot('card', 0, [0, 6.95, BACK + .2], 7.6, 2.7, .3);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: '#ffd166' })); edge.visible = false; scene.add(edge);
  let D = null, code = null, edit = false, tab = 'g', sel = 0, see = null, fig = null, figKey = '', shownTheme = -1, jobs = [], yaw = 0, pitch = 0, say = '', ask = 0, last = 0;
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), eye1 = new THREE.Vector3(), aim1 = new THREE.Vector3(); let snap = true;
  const wipe = g => { for (const m of [...g.children]) { g.remove(m); m.traverse(o => { if (o.isSprite) return; o.geometry?.dispose(); if (o.userData.own) { o.material.map?.dispose(); o.material.dispose(); } }); } };
  const pic = (map, w, h, o = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, ...o })); m.userData.own = 1; return m; };
  function setTheme(th) { // 방 껍데기는 분위기가 바뀔 때만 새로 만든다
    if (th === shownTheme) return; shownTheme = th; wipe(room); const T = THEMES[th]; scene.background = new THREE.Color(T.line);
    const b = pic(back(th, T), W * 2, H); b.position.set(0, H / 2, BACK); room.add(b); for (const s of [-1, 1]) { const m = pic(side(th, T, s > 0), DEEP, H); m.position.set(s * W, H / 2, (FRONT + BACK) / 2); m.rotation.y = -s * P2; room.add(m); if (s < 0) { m.material.map.repeat.x = -1; m.material.map.offset.x = 1; m.material.map.wrapS = THREE.RepeatWrapping; } }
    const f = pic(ground(th, T), W * 2, DEEP); f.rotation.x = -P2; f.position.set(0, 0, (FRONT + BACK) / 2); room.add(f, furnish(th, T));
    const lit = (w, h, d, x, y, z, a = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: T.glow, transparent: a < 1, opacity: a })); m.userData.own = 1; m.position.set(x, y, z); room.add(m); }; // 스스로 빛나는 띠
    for (const s of [-7.7, 7.7]) { lit(6.9, .05, .05, s, 1.38, BACK + 1.96); lit(6.4, .08, .12, s, H - .12, BACK + .5); } lit(7.4, .05, .05, 0, 8.4, BACK + .25);
    const c = new THREE.Mesh(new THREE.TorusGeometry(2.02, .035, 8, 64), new THREE.MeshBasicMaterial({ color: T.glow })); c.userData.own = 1; c.rotation.x = P2; c.position.set(0, .46, 1.3); room.add(c);
  }
  function setGun(i) { // 한 장면에 한 자루씩 걸어서 들어올 때 멈칫하지 않게 한다
    const key = D.g[i], old = guns.children.find(m => m.userData.i === i); if (old?.userData.key === key) return false; if (old) { guns.remove(old); old.traverse(o => o.geometry?.dispose()); } if (!key) return false;
    const k = parseInt(key), w = key.replace(/^\d+/, ''), m = K.gun(w, k), box = new THREE.Box3().setFromBufferAttribute(m.geometry.attributes.position), s = Math.min(5.7 / (box.max.z - box.min.z), 1.42 / (box.max.y - box.min.y)), at = new THREE.Group(), c = box.getCenter(new THREE.Vector3());
    m.position.copy(c).negate(); m.position.x = 0; const turn = new THREE.Group(); turn.add(m); turn.rotation.y = P2; turn.scale.setScalar(s); at.add(turn); at.position.set(...gunAt(i)); at.userData = { i, key }; guns.add(at);
    const G = TIERS[SKINS[k - 1].t].c, bar = new THREE.Mesh(new THREE.BoxGeometry(6.6, .06, .05), new THREE.MeshBasicMaterial({ color: G })); bar.position.set(0, -.8, -.33); bar.userData.own = 1; at.add(bar); return true;
  }
  function setCups() { wipe(cups); D.t.forEach((id, i) => { if (!id || !TROPHIES[id] || !step(id)) return; const m = trophy(id, metalOf(id)); m.position.set(...cupAt(i)); m.rotation.y = -Math.sign(m.position.x) * .18; cups.add(m); }); }
  let cardArt = null; const loader = new THREE.TextureLoader();
  function setCard() { // 끼운 배너와 이름, 칭호. 이름은 다른 사람이 적은 글이라 그림에 글자로만 그린다
    if (cardArt) { scene.remove(cardArt); cardArt.traverse(o => { if (!o.material) return; o.material.map?.dispose(); o.material.dispose(); o.geometry.dispose(); }); }
    cardArt = new THREE.Group(); const C = CARDS[D.cd] || CARDS[1], T = TITLES[D.tt] || TITLES[1], g = cardArt, a = pic(null, 7.45, 2.33, { color: '#24333d' }); a.position.set(0, 6.98, BACK + .18); g.add(a);
    loader.load(K.pic(C.a), t => { if (g !== cardArt) return t.dispose(); t.colorSpace = THREE.SRGBColorSpace; a.material.map = t; a.material.color.set('#ffffff'); a.material.needsUpdate = true; });
    const b = pic(canvas(768, 160, 4.8, 1, x => { x.fillStyle = '#0b161de6'; x.fillRect(0, 0, 4.8, 1); x.fillStyle = TIERS[T.t].c; x.fillRect(0, 0, .07, 1); x.textAlign = 'center'; x.font = `800 .26px ${FONT}`; x.fillText(T.n, 2.4, .34, 4.4); x.fillStyle = '#ffffff'; x.font = `900 .44px ${FONT}`; x.fillText(D.nm || '이름 없음', 2.4, .81, 4.4); }), 4.8, 1, { transparent: true }); b.position.set(0, 5.15, BACK + .14); g.add(b); scene.add(g);
  }
  function setFig() { const key = D.ch + (D.g.find(k => k && !k.endsWith('knife')) || ''); if (key === figKey) return; if (fig) { scene.remove(fig); K.drop(fig); } figKey = key; const k = key.slice(D.ch.length); fig = K.body(D.ch, k ? k.replace(/^\d+/, '') : 'rifle', parseInt(k) || 0); fig.scale.multiplyScalar(4.5 / 46); fig.rotation.y = -P2 + .3; fig.position.set(0, .54, 1.3); scene.add(fig); }
  function build() { if (!D) return; setTheme(D.th); setCups(); setCard(); setFig(); jobs = D.g.map((_, i) => i); }

  // ---- 카메라 ----
  const at = m => m.position, fit = (w, h) => { const t = Math.tan(cam.fov * Math.PI / 360); return Math.max(h / 2 / t, w / 2 / t / cam.aspect); };
  function aimAt() {
    if (see) { const h = hits.find(m => m.userData.kind === see.kind && m.userData.i === see.i), p = at(h), s = { g: [7.6, 3.6], t: [4.4, 3.2], ch: [6, 5.8], card: [9, 4.4] }[see.kind]; aim1.copy(p); if (see.kind === 'card') aim1.y -= .45; const d = fit(...s); eye1.set(p.x * (1 - d * .02) + yaw * d * .8, p.y + .25 + pitch * d * .6, p.z + d); }
    else { const d = fit(22.8, 11.2); aim1.set(0, 3.95, BACK); eye1.set(Math.sin(yaw) * d, 5.3 + pitch * 9, BACK + Math.cos(yaw) * d); }
  }
  function frame(now, W1, H1) { // 이 화면이 열려 있는 동안 매 장면
    const dt = Math.min(.1, (now - last) / 1000); last = now; if (!D || !W1 || !H1) { K.render(scene, cam); return; }
    cam.aspect = W1 / H1; cam.updateProjectionMatrix(); aimAt(); const k = snap || K.calm() ? 1 : 1 - Math.exp(-dt * 7); snap = false; eye.lerp(eye1, k); aim.lerp(aim1, k); cam.position.copy(eye); cam.lookAt(aim);
    while (jobs.length && !setGun(jobs.shift())); if (fig) K.pose(fig, now, dt); K.time(now / 1000); K.render(scene, cam);
  }

  // ---- 화면 ----
  const btn = (text, f, cls = '') => { const b = tag('button', cls, text); b.type = 'button'; b.onclick = f; return b; };
  const list = () => [...D.g.flatMap((k, i) => k ? [{ kind: 'g', i }] : []), ...D.t.flatMap((id, i) => id && TROPHIES[id] && step(id) ? [{ kind: 't', i }] : []), { kind: 'ch', i: 0 }, { kind: 'card', i: 0 }];
  function plate() { // 가까이 보는 것의 이름과 설명
    const box = $('denSay'), [n, p] = box.children; box.hidden = !see && !say; box.style.removeProperty('--c'); if (!see) { n.textContent = say; p.textContent = ''; return; }
    if (see.kind === 'g') { const key = D.g[see.i], s = SKINS[parseInt(key) - 1]; n.textContent = K.name(parseInt(key), key.replace(/^\d+/, '')); p.textContent = `${s.grade || TIERS[s.t].n} · ${s.d}`; box.style.setProperty('--c', TIERS[s.t].c); }
    if (see.kind === 't') { const id = D.t[see.i], T = TROPHIES[id], m = METAL[metalOf(id)]; n.textContent = T.n; p.textContent = `${m[0]} 트로피 · ${valueOf(id)}`; box.style.setProperty('--c', m[1]); }
    if (see.kind === 'ch') { n.textContent = K.char(D.ch); p.textContent = '이 방의 캐릭터'; } if (see.kind === 'card') { const C = CARDS[D.cd] || CARDS[1], T = TITLES[D.tt] || TITLES[1]; n.textContent = C.n; p.textContent = `배너 · 칭호 ${T.n}`; box.style.setProperty('--c', TIERS[C.t].c); }
  }
  function look(o) { see = o; plate(); ui(); }
  function hop(d) { const L = list(), i = see ? L.findIndex(o => o.kind === see.kind && o.i === see.i) : d > 0 ? -1 : 0; look(L[(i + d + L.length) % L.length]); }
  function ui() {
    $('denT').textContent = !D ? '내 방' : D.mine ? '내 방' : `${D.nm} 님의 방`; $('denP').textContent = say || (!D ? '불러오는 중입니다…' : edit ? '자리를 고르고 오른쪽에서 진열할 것을 누르세요. 바꾸면 바로 저장됩니다.' : '물건을 누르면 가까이 보입니다. 끌면 방을 둘러봅니다.');
    $('denEdit').hidden = !D?.mine; $('denEdit').textContent = edit ? '다 꾸몄어요' : '꾸미기'; $('denHome').hidden = !D || D.mine; $('denFar').hidden = !see; $('denPrev').hidden = $('denNext').hidden = !D || edit; $('denTray').hidden = !edit;
    const h = edit && (tab === 'g' || tab === 't') && hits.find(m => m.userData.kind === tab && m.userData.i === sel); edge.visible = !!h; if (h) { edge.position.copy(h.position); edge.scale.set(h.geometry.parameters.width, h.geometry.parameters.height, h.geometry.parameters.depth); }
    if (edit) tray();
  }
  function tray() {
    for (const b of $('denTabs').children) b.setAttribute('aria-pressed', String(b.dataset.tab === tab)); const slots = tab === 'g' || tab === 't', box = $('denL'), y = box.scrollTop, had = box.contains(document.activeElement) && document.activeElement.dataset.k; $('denSlots').hidden = !slots; box.replaceChildren();
    if (slots) $('denSlots').replaceChildren(...D[tab].map((k, i) => { const b = btn(String(i + 1), () => { sel = i; ui(); }, k ? 'full' : ''); b.setAttribute('aria-pressed', String(i === sel)); b.setAttribute('aria-label', `${i + 1}번 자리${k ? '' : ', 비어 있음'}`); return b; }), btn('비우기', () => { D[tab][sel] = null; changed(); }, 'clear'));
    const add = (k, name, sub, c, on, f, off) => { const b = btn('', f); b.append(tag('span', '', name), tag('small', '', sub)); b.dataset.k = k; b.style.setProperty('--c', c); b.setAttribute('aria-pressed', String(on)); b.disabled = !!off; box.append(b); };
    if (tab === 'g') { const own = K.guns(); let t = null; for (const key of own) { const s = SKINS[parseInt(key) - 1]; if (s.t !== t) { t = s.t; const h = tag('h3', '', TIERS[t].n); h.style.setProperty('--c', TIERS[t].c); box.append(h); } const i = D.g.indexOf(key); add(key, K.name(parseInt(key), key.replace(/^\d+/, '')), i < 0 ? '' : i + 1 + '번 자리', TIERS[t].c, i === sel, () => place('g', key)); } if (!own.length) box.append(tag('p', '', '아직 가진 총 스킨이 없습니다. 무기고에서 무료로 뽑을 수 있습니다.')); }
    if (tab === 't') for (const id of Object.keys(TROPHIES)) { const T = TROPHIES[id], n = step(id), i = D.t.indexOf(id), v = D.rec[id], next = T.goals[n], goal = next && (T.metal ? '' : T.next ? ` · ${METAL[n][0]}은 ${T.next(next)}부터` : ` / ${num(next)}`); add(id, (n ? METAL[metalOf(id)][0] + ' ' : '') + T.n, (n || !T.metal ? (T.next || !next ? valueOf(id) : num(v)) + (goal || '') + (next && T.u ? T.u : '') : '') + (n ? i < 0 ? '' : ` · ${i + 1}번 자리` : (T.metal ? '' : ' · ') + T.how), n ? METAL[metalOf(id)][1] : '#5b7480', i === sel, () => place('t', id), !n); }
    if (tab === 'ch') for (const id of K.chars()) add(id, K.char(id), D.ch === id ? '서 있음' : '', '#7df4e5', D.ch === id, () => { D.ch = id; changed(); });
    if (tab === 'th') THEMES.forEach((T, i) => add('th' + i, T.n, T.d, T.glow, D.th === i, () => { D.th = i; changed(); }));
    box.scrollTop = y; if (had) [...box.children].find(b => b.dataset.k === had)?.focus({ preventScroll: true });
  }
  function place(kind, key) { // 고른 자리에 놓고 다음 빈자리로 간다. 이미 다른 자리에 있으면 두 자리를 바꾸고, 그 자리에 있던 것을 또 누르면 내린다
    const L = D[kind], i = L.indexOf(key); if (i === sel) L[sel] = null; else { if (i >= 0) L[i] = L[sel]; L[sel] = key; const next = L.findIndex((v, n) => !v && n > sel), any = L.indexOf(null); if (i < 0 && any >= 0) sel = next >= 0 ? next : any; } changed();
  }
  let dirty = false, busy = false, owner = null;
  function changed() { build(); ui(); dirty = true; if (!busy) save(); }
  async function save() { // 빨리 여러 번 바꾸면 마지막 모습만 보낸다. 끊기면 이 방을 보는 동안 다시 한다
    busy = true; const me = owner; while (dirty && D?.mine && me === K.me()) { dirty = false; const v = { g: D.g, t: D.t, ch: D.ch, th: D.th }; try { await K.api({ v }); if (say) { say = ''; ui(); } } catch (e) { if (e.code === 401) break; dirty = true; say = '저장하지 못했습니다. 다시 해 보는 중입니다.'; ui(); await new Promise(ok => setTimeout(ok, 4000)); } } busy = false;
  }
  async function open(who = null) { // who: 친구 코드. 없으면 내 방
    const n = ++ask; code = who; edit = false; see = null; sel = 0; tab = 'g'; yaw = pitch = 0; say = ''; snap = true;
    while (busy && !who) await new Promise(ok => setTimeout(ok, 100)); // 방금 바꾼 것을 다 저장한 뒤에 다시 읽는다
    if (n !== ask) return; D = null; ui(); plate(); try { const r = await K.api(who ? { code: who } : {}); if (n !== ask) return; owner = K.me(); D = r; if (!D.t.some(Boolean) && D.new) { const best = Object.keys(TROPHIES).filter(step).slice(0, SLOTS); D.t = D.t.map((_, i) => best[i] || null); } build(); } catch (e) { if (n !== ask) return; say = e.code ? e.message : '서버에 연결하지 못했습니다. 잠시 뒤 다시 해 주세요.'; if (e.code === 401) K.out(say); }
    ui(); plate();
  }
  function close() { // 다른 화면으로 가면 모형을 치운다
    ask++; if (!D && shownTheme < 0) return; if (fig) { scene.remove(fig); K.drop(fig); } fig = null; figKey = ''; for (const g of [room, guns, cups]) wipe(g); shownTheme = -1; jobs = []; if (!dirty && !busy) D = null; edit = false; see = null; edge.visible = false;
  }
  const view = $('denView'); let drag = null;
  const pick = e => { const r = view.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); return ray.intersectObjects(hits)[0]?.object.userData; };
  view.addEventListener('pointerdown', e => { if (!D || e.target.closest('button')) return; drag = { x: e.clientX, y: e.clientY, yaw, pitch, far: 0 }; view.setPointerCapture(e.pointerId); });
  view.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far = Math.max(drag.far, Math.hypot(dx, dy)); if (drag.far < 6) return; yaw = Math.max(-.32, Math.min(.32, drag.yaw - dx * .0016)); pitch = Math.max(-.2, Math.min(.3, drag.pitch + dy * .0016)); });
  view.addEventListener('pointercancel', () => { drag = null; });
  view.addEventListener('pointerup', e => { const d = drag; drag = null; if (!d || d.far >= 6) return; const h = pick(e);
    if (edit) { if (h?.kind === 'g' || h?.kind === 't') { tab = h.kind; sel = h.i; } else if (h?.kind === 'ch') tab = 'ch'; return ui(); }
    const L = list(), o = h && L.find(o => o.kind === h.kind && o.i === h.i); look(o && !(see?.kind === o.kind && see.i === o.i) ? o : null); });
  $('denPrev').onclick = () => hop(-1); $('denNext').onclick = () => hop(1); $('denFar').onclick = () => look(null); $('denHome').onclick = () => open(); $('denBack').onclick = () => K.pals();
  $('denEdit').onclick = () => { edit = !edit; look(null); }; for (const [k, t] of [['g', '총'], ['t', '트로피'], ['ch', '캐릭터'], ['th', '분위기']]) { const b = btn(t, () => { tab = k; sel = 0; ui(); $('denL').scrollTop = 0; }); b.dataset.tab = k; $('denTabs').append(b); }
  return { open, close, frame, THEMES, TROPHIES };
};
