// ---- 맵 그림: 맵을 열 때 한 번만 그려 두고, 경기 중에는 그림 한 장을 붙이는 비용만 든다 ----
const stamp = (x, n, px, py, w, h, tint, k = 1) => { // 그림 모음(7번 그림)의 한 칸을 찍고 색을 입힌다
  if (!atlas) { x.fillStyle = tint || '#999'; x.fillRect(px, py, w, h); return; }
  const r = atlas.image.width / 2; x.drawImage(atlas.image, r * (n % 2) + 4, r * (n >> 1) + 4, r - 8, r - 8, px, py, w, h);
  if (tint) { x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = k; x.fillStyle = tint; x.fillRect(px, py, w, h); x.restore(); }
};
const grad = (x, x0, y0, x1, y1, ...stops) => { const g = x.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
function paintCanvas(w, h, uw, uh, draw) { // uw×uh 단위로 그리는 반복 무늬
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.scale(w / uw, h / uh); draw(x);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function paintWindow(x, wx, wy, w, h, { frame = '#efe9dc', shut, arch, bars = 2, sill = '#d9d2c4', glow } = {}) {
  const shape = p => { x.beginPath(); if (arch) { x.moveTo(wx - p, wy + h + p); x.lineTo(wx - p, wy + w / 2); x.arc(wx + w / 2, wy + w / 2, w / 2 + p, Math.PI, 0); x.lineTo(wx + w + p, wy + h + p); x.closePath(); } else x.rect(wx - p, wy - p, w + p * 2, h + p * 2); };
  x.fillStyle = 'rgba(20,16,24,.28)'; x.fillRect(wx - 1, wy + h + 1.5, w + 4, 3.5);
  if (shut) for (const s of [-1, 1]) { const sw = w * .42, sx = s < 0 ? wx - sw - 1.6 : wx + w + 1.6, top = arch ? wy + w * .3 : wy - 1;
    x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(sx + .7, top + .9, sw, wy + h - top + 1); x.fillStyle = shut; x.fillRect(sx, top, sw, wy + h - top + 1);
    for (let y = top + 1.6; y < wy + h - 1; y += 1.7) { x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(sx + 1, y, sw - 2, .6); x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(sx + 1, y + .6, sw - 2, .3); } }
  x.fillStyle = 'rgba(0,0,0,.35)'; shape(1.9); x.fill(); x.fillStyle = frame; shape(1.4); x.fill();
  x.save(); shape(0); x.clip();
  x.fillStyle = glow ? grad(x, wx, wy, wx, wy + h, '#ffe9b0', '#e0a050') : grad(x, wx, wy, wx + w * .4, wy + h, '#17324a', '#3f7396', '#a8d3e4'); x.fillRect(wx, wy, w, h);
  x.fillStyle = 'rgba(255,255,255,.22)'; for (const o of [.1, .62]) { x.beginPath(); x.moveTo(wx + w * o, wy + h); x.lineTo(wx + w * (o + .3), wy); x.lineTo(wx + w * (o + .46), wy); x.lineTo(wx + w * (o + .16), wy + h); x.fill(); }
  x.fillStyle = grad(x, wx, wy, wx, wy + 5, 'rgba(0,0,0,.6)', 'rgba(0,0,0,0)'); x.fillRect(wx, wy, w, 5);
  x.fillStyle = frame; for (let i = 1; i < bars; i++) x.fillRect(wx + w * i / bars - .5, wy, 1, h); x.fillRect(wx, wy + h * .4, w, .9); x.restore();
  if (sill) { x.fillStyle = sill; x.fillRect(wx - 3, wy + h + 1, w + 6, 2.1); x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(wx - 3, wy + h + 1, w + 6, .5); }
}
const bricks = (x, w, h, k = 1) => { x.fillStyle = '#6b4032'; x.fillRect(0, 0, w, h); const n = Math.round(w / 9.1), bw = w / n; // 붉은 벽돌 (좌우로 이어진다)
  for (let r = 0; r * 4.17 < h; r++) for (let i = -1; i < n; i++) { const a = Math.sin(r * 12.9 + ((i + n) % n) * 78.2) * 43758.5, v = a - Math.floor(a); x.fillStyle = `rgb(${(148 + v * 44) * k | 0},${(84 + v * 30) * k | 0},${(62 + v * 24) * k | 0})`; for (const o of [0, w]) { x.fillRect(i * bw + (r % 2) * bw / 2 + o, r * 4.17, bw - .7, 3.5); } x.fillStyle = 'rgba(255,225,195,.16)'; x.fillRect(i * bw + (r % 2) * bw / 2, r * 4.17, bw - .7, .6); } };
// 건물 앞면: 가로 164(두 칸) × 세로 100(방직소는 150). 처마 밑 그늘과 땅에 닿는 때까지 함께 그린다
const FACADE = {
  depot(x) { // 창고: 도장 철판, 띠창, 환기구, 배관
    for (let i = 0; i < 3; i++) stamp(x, 1, i * 54.7, 0, 54.7, 100, i % 2 ? '#d5dbe6' : '#e4e2dc', .7);
    x.fillStyle = '#3a4656'; x.fillRect(0, 0, 164, 7); x.fillStyle = '#e07b2a'; x.fillRect(0, 7, 164, 1.6);
    paintWindow(x, 12, 17, 58, 17, { frame: '#2d3744', bars: 5, sill: '#55606e' }); paintWindow(x, 98, 17, 26, 17, { frame: '#2d3744', bars: 2, sill: '#55606e', glow: 1 });
    x.fillStyle = '#2b333f'; x.fillRect(132, 15, 22, 21); for (let y = 17; y < 35; y += 2.6) { x.fillStyle = '#77828f'; x.fillRect(133.5, y, 19, 1.3); }
    for (const [py, r, c] of [[43, 1.6, '#c8703a'], [47.5, 1.1, '#8d99a6']]) { x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(0, py + r, 164, 1.8); x.fillStyle = grad(x, 0, py - r, 0, py + r, '#ffffff', c, '#2a2420'); x.fillRect(0, py - r, 164, r * 2); for (let i = 10; i < 164; i += 41) { x.fillStyle = '#39424d'; x.fillRect(i, py - r - .6, 3, r * 2 + 1.2); } }
    x.fillStyle = 'rgba(38,48,62,.85)'; x.font = '800 27px "Pretendard Variable", "Noto Sans KR", sans-serif'; x.fillText('07', 98, 80); x.fillStyle = '#e07b2a'; x.fillRect(98, 84, 31, 1.8);
    x.fillStyle = '#4b5665'; x.fillRect(22, 57, 32, 27); x.fillStyle = '#2b333f'; x.fillRect(24, 59, 28, 23); for (let y = 61; y < 81; y += 3.4) { x.fillStyle = '#8b96a3'; x.fillRect(25, y, 26, 1.9); }
    for (let i = -8; i < 164; i += 8) { x.fillStyle = '#e8b02c'; x.beginPath(); x.moveTo(i, 100); x.lineTo(i + 4, 94); x.lineTo(i + 8, 94); x.lineTo(i + 4, 100); x.fill(); } },
  cross(x) { // 옛 거리: 아래층은 벽돌, 위층은 회벽, 차양과 꽃 상자
    for (let i = 0; i < 3; i++) stamp(x, 0, i * 54.7, 0, 54.7, 52, '#f0d8b4', .75);
    x.fillStyle = '#6b3a2c'; x.fillRect(0, 52, 164, 48);
    for (let r = 0; r < 12; r++) for (let i = -1; i < 21; i++) { const v = Math.abs(Math.sin(r * 12.9 + i * 78.2)) ; x.fillStyle = `rgb(${150 + v * 45 | 0},${78 + v * 28 | 0},${58 + v * 20 | 0})`; x.fillRect(i * 8.2 + (r % 2) * 4.1, 52.4 + r * 4, 7.6, 3.4); x.fillStyle = 'rgba(255,220,190,.18)'; x.fillRect(i * 8.2 + (r % 2) * 4.1, 52.4 + r * 4, 7.6, .6); }
    x.fillStyle = '#efe3cc'; x.fillRect(0, 48.5, 164, 4.4); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(0, 52.9, 164, 1.6); x.fillStyle = '#efe3cc'; x.fillRect(0, 0, 164, 4);
    for (const wx of [28, 111]) paintWindow(x, wx, 12, 24, 26, { shut: wx < 80 ? '#2f6f72' : '#3b5f8a', bars: 2 });
    for (let i = 0; i < 26; i++) { x.fillStyle = ['#3f7a3a', '#e0567a', '#ffd257', '#5c9a48'][i % 4]; x.beginPath(); x.arc(26 + (i * 7.3) % 28, 40 + (i * 3.1) % 4, 1.5, 0, 7); x.fill(); } x.fillStyle = '#7a4a2c'; x.fillRect(25, 43, 30, 3);
    paintWindow(x, 18, 66, 46, 25, { frame: '#24443f', bars: 4, sill: '#24443f', glow: 1 }); paintWindow(x, 112, 65, 22, 24, { frame: '#efe3cc', bars: 2 });
    for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#f4ead6' : '#b8402f'; x.fillRect(14 + i * 6, 57, 6, 9); x.beginPath(); x.arc(17 + i * 6, 66, 3, 0, Math.PI); x.fill(); } x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(14, 68.6, 54, 2.5); },
  range(x) { // 연습장: 밝은 판넬, 청록 띠, 큰 숫자
    for (let i = 0; i < 3; i++) stamp(x, 1, i * 54.7, 0, 54.7, 100, '#f3f7f8', .8); x.fillStyle = 'rgba(240,247,249,.4)'; x.fillRect(0, 0, 164, 100);
    x.fillStyle = '#21424d'; x.fillRect(0, 0, 164, 6); x.fillStyle = '#2fb3a6'; x.fillRect(0, 6, 164, 2.4);
    for (const px of [0, 82]) { x.fillStyle = 'rgba(30,60,72,.35)'; x.fillRect(px, 8, .9, 92); x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(px + .9, 8, .7, 92); }
    paintWindow(x, 14, 18, 54, 18, { frame: '#21424d', bars: 4, sill: '#7c97a1' }); paintWindow(x, 96, 18, 54, 18, { frame: '#21424d', bars: 4, sill: '#7c97a1', glow: 1 });
    x.fillStyle = '#2fb3a6'; x.fillRect(0, 50, 164, 7); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 57, 164, 1.2); x.fillStyle = '#f0a43a'; for (let i = 0; i < 164; i += 20.5) { x.beginPath(); x.moveTo(i, 51.5); x.lineTo(i + 5, 53.5); x.lineTo(i, 55.5); x.fill(); }
    x.fillStyle = 'rgba(33,66,77,.88)'; x.font = '900 25px "Pretendard Variable", "Noto Sans KR", sans-serif'; x.fillText('CORE', 10, 85, 62); x.font = '800 9px "Pretendard Variable", "Noto Sans KR", sans-serif'; x.fillText('TRAINING', 98, 75); x.fillStyle = '#2fb3a6'; x.fillRect(98, 79, 47, 1.6);
    x.fillStyle = '#21424d'; x.fillRect(0, 94, 164, 6); },
  garden(x) { // 정원 저택: 크림색 회벽, 아치 창, 담쟁이
    for (let i = 0; i < 3; i++) stamp(x, 0, i * 54.7, 0, 54.7, 100, '#fff0d2', .55); x.fillStyle = 'rgba(255,246,224,.35)'; x.fillRect(0, 0, 164, 100);
    x.fillStyle = '#fbf4e4'; x.fillRect(0, 0, 164, 4.5); x.fillRect(0, 48, 164, 3); x.fillStyle = 'rgba(80,60,40,.3)'; x.fillRect(0, 51, 164, 1.3); x.fillStyle = '#fbf4e4'; for (const p of [0, 80]) { x.fillRect(p, 0, 4, 100); x.fillStyle = 'rgba(80,60,40,.22)'; x.fillRect(p + 4, 4, 1, 96); x.fillStyle = '#fbf4e4'; }
    for (const wx of [31, 113]) { paintWindow(x, wx, 11, 23, 30, { arch: 1, shut: '#5d8f86', bars: 2 }); paintWindow(x, wx, 60, 23, 28, { arch: 1, shut: '#5d8f86', bars: 2, glow: wx > 80 }); }
    x.fillStyle = '#b9ac96'; x.fillRect(0, 93, 164, 7); for (let i = 0; i < 164; i += 13.7) { x.fillStyle = 'rgba(60,50,40,.35)'; x.fillRect(i, 93, .7, 7); }
    for (let i = 0; i < 900; i++) { const a = Math.sin(i * 12.98) * 43758.5, u = a - Math.floor(a), b = Math.sin(i * 78.23) * 12543.1, v = b - Math.floor(b), h = 88 * v * v, px = 72 + (u - .5) * (30 - h * .22) + Math.sin(h * .13) * 5; x.fillStyle = ['#2f6a34', '#4b8f3f', '#7ab552', '#3a7a3a'][i % 4]; x.beginPath(); x.ellipse(px, 99 - h, 1.7, 1.2, i, 0, 7); x.fill(); } },
  summit(x) { // 설산 관측소: 아래는 돌, 위는 짙은 통나무, 눈 덮인 처마와 불 켜진 창
    x.fillStyle = '#5d4433'; x.fillRect(0, 0, 164, 58);
    for (let r = 0; r < 10; r++) { x.fillStyle = grad(x, 0, r * 5.8, 0, r * 5.8 + 5.8, '#9a7454', '#7a5a42', '#3f2d22'); x.fillRect(0, r * 5.8, 164, 5.8); for (let i = 0; i < 7; i++) { x.fillStyle = 'rgba(40,26,18,.35)'; x.fillRect((i * 29 + r * 47) % 164, r * 5.8 + 2 + i % 3, 12, .5); } }
    x.fillStyle = '#4a525e'; x.fillRect(0, 58, 164, 42);
    for (let r = 0; r < 6; r++) for (let i = -1; i < 13; i++) { const v = Math.abs(Math.sin(r * 23.7 + i * 51.3)); x.fillStyle = `rgb(${112 + v * 40 | 0},${122 + v * 40 | 0},${136 + v * 40 | 0})`; x.fillRect(i * 13.7 + r % 2 * 6.8, 58.6 + r * 7, 12.8, 6.2); x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(i * 13.7 + r % 2 * 6.8, 58.6 + r * 7, 12.8, .8); }
    for (const px of [0, 82]) { x.fillStyle = '#3f2d22'; x.fillRect(px, 0, 5, 100); x.fillStyle = 'rgba(255,220,180,.18)'; x.fillRect(px, 0, 1.2, 100); }
    for (const [wx, gl] of [[27, 1], [111, 0]]) { paintWindow(x, wx, 16, 28, 24, { shut: '#a8402f', bars: 2, glow: gl }); x.fillStyle = '#f2f7fc'; x.fillRect(wx - 3, 41, 34, 2.8); }
    x.fillStyle = '#c8502f'; x.fillRect(0, 56, 164, 2.6);
    x.fillStyle = '#eef4fa'; x.fillRect(0, 0, 164, 5); for (let i = 0; i < 24; i++) { x.beginPath(); x.ellipse(i * 7, 5, 4.4, 1.5 + (i * 37 % 10) * .3, 0, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(238,245,252,.9)'; for (let i = 0; i < 20; i++) { x.beginPath(); x.ellipse(i * 8.7, 100, 7, 2.5 + (i * 53 % 7) * .5, 0, 0, 7); x.fill(); } },
  mill(x) { // 방직소(세로 150): 붉은 벽돌, 층 사이 나무 띠, 큰 아치 창, 염색한 천
    bricks(x, 164, 150); x.fillStyle = '#5a4a44'; x.fillRect(0, 140, 164, 10); for (let i = 0; i < 164; i += 11.7) { x.fillStyle = 'rgba(255,240,220,.14)'; x.fillRect(i, 140.6, 10.6, 1); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(i + 10.6, 140, 1.1, 10); }
    for (const px of [0, 82]) { x.fillStyle = '#b98f70'; x.fillRect(px, 6, 7, 134); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(px + 7, 6, 1.6, 134); x.fillStyle = 'rgba(255,240,215,.3)'; x.fillRect(px, 6, .9, 134); }
    x.fillStyle = '#54382a'; x.fillRect(0, 73, 164, 7); x.fillStyle = 'rgba(255,220,180,.22)'; x.fillRect(0, 73, 164, .9); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 80, 164, 2); for (let i = 5; i < 164; i += 13.7) { x.fillStyle = '#d9b25c'; x.beginPath(); x.arc(i, 76.5, 1.1, 0, 7); x.fill(); }
    x.fillStyle = '#e6d2b4'; x.fillRect(0, 0, 164, 6); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 6, 164, 1.6);
    for (const [wx, g] of [[19, 1], [101, 0]]) { paintWindow(x, wx, 17, 50, 43, { arch: 0, frame: '#2f4a48', bars: 5, sill: '#e6d2b4', glow: g }); for (const r of [.7]) { x.fillStyle = '#2f4a48'; x.fillRect(wx, 17 + 43 * r, 50, .9); } }
    paintWindow(x, 112, 92, 27, 32, { frame: '#2f4a48', bars: 3, sill: '#e6d2b4', glow: 1 });
    x.fillStyle = '#3f5f5c'; x.fillRect(24, 90, 40, 50); x.fillStyle = '#55807b'; x.fillRect(26, 92, 17.4, 48); x.fillRect(44.6, 92, 17.4, 48); x.fillStyle = 'rgba(0,0,0,.35)'; for (const a of [26, 44.6]) for (const b of [95, 118]) { x.fillRect(a + 2.4, b, 12.6, 1); x.fillRect(a + 2.4, b, 1, 18); } x.fillStyle = '#e2b24e'; x.fillRect(41, 116, 1.6, 5); x.fillRect(45.6, 116, 1.6, 5); },
  harbor(x) { // 항구: 두 단으로 쌓은 색색의 컨테이너
    [['#a8452f', 'CORE 07'], ['#2f6f86', 'HARBOR'], ['#c08a2e', 'LOCK 21'], ['#4d6b58', 'CORE 32']].forEach(([c, name], i) => { const px = i % 2 * 82, py = (i >> 1) * 50;
      x.fillStyle = c; x.fillRect(px, py, 82, 50);
      for (let r = 4; r < 78; r += 4.1) { x.fillStyle = grad(x, px + r, 0, px + r + 4.1, 0, 'rgba(255,255,255,.22)', 'rgba(255,255,255,.04)', 'rgba(0,0,0,.36)', 'rgba(0,0,0,.1)'); x.fillRect(px + r, py + 4, 4.1, 41); }
      x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(px, py, 82, 1); x.fillRect(px, py + 45, 82, 5); x.fillRect(px, py, 1.2, 50); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(px + 1.2, py + 1, 80, 1.1); x.fillRect(px + 1.2, py + 1, 1, 48);
      x.fillStyle = '#20262c'; for (const [a, b] of [[1.5, 1.5], [75.5, 1.5], [1.5, 44], [75.5, 44]]) x.fillRect(px + a, py + b, 5, 4.5);
      x.fillStyle = 'rgba(255,248,232,.85)'; x.font = '800 11px "Pretendard Variable", "Noto Sans KR", sans-serif'; x.fillText(name, px + 13, py + 21, 48); x.font = '600 4px "Pretendard Variable", "Noto Sans KR", sans-serif'; x.fillText('MAX 30,480 KG', px + 13, py + 27); 
      for (let k = 0; k < 9; k++) { const rx = px + 5 + (k * 37 + i * 13) % 72; x.fillStyle = grad(x, 0, py + 2, 0, py + 14 + k * 3, 'rgba(90,40,15,.5)', 'rgba(90,40,15,0)'); x.fillRect(rx, py + 2, 1.1 + k % 3 * .5, 12 + k * 3); } }); },
};
FACADE.park = x => PARK.facade(x); FACADE.tower = x => TOWER.facade(x); FACADE.market = x => MARKET.facade(x); FACADE.isle = x => ISLE.facade(x); FACADE.well = x => WELL.facade(x); FACADE.yard = x => YARD.facade(x); FACADE.arena = x => ARENA_LOOK.facade(x); const OWN = id => id === 'park' ? PARK : id === 'tower' ? TOWER : id === 'market' ? MARKET : id === 'isle' ? ISLE : id === 'well' ? WELL : id === 'yard' ? YARD : id === 'arena' ? ARENA_LOOK : null; // 벽과 상자 무늬를 제 파일에 둔 맵
const ownTex = (id, w, h, uw, uh, draw) => { const t = paintCanvas(w, h, uw, uh, draw), O = OWN(id); return O?.late ? O.late(t, draw) : t; }; // late: 무늬 그림이 늦게 오면 다시 그린다
const facadeTex = id => ownTex(id, 1024, WALLH * 6.4, 164, WALLH, x => { FACADE[id](x); x.fillStyle = grad(x, 0, 0, 0, 13, 'rgba(18,16,34,.5)', 'rgba(18,16,34,0)'); x.fillRect(0, 0, 164, 13); x.fillStyle = grad(x, 0, WALLH, 0, WALLH - 20, 'rgba(22,18,28,.55)', 'rgba(22,18,28,0)'); x.fillRect(0, WALLH - 20, 164, 20); });
// 담, 방 벽, 계단: 가로 80 × 세로 100
const plankTex = () => paintCanvas(512, 512, 80, 80, x => { for (let r = 0; r < 8; r++) { const v = [.94, 1.06, .88, 1, 1.1, .92, 1.03, .86][r]; x.fillStyle = `rgb(${186 * v | 0},${140 * v | 0},${96 * v | 0})`; x.fillRect(0, r * 10, 80, 10); // 2층 마루와 난간
  for (let i = 0; i < 26; i++) { x.fillStyle = i % 2 ? 'rgba(70,40,20,.16)' : 'rgba(255,225,180,.13)'; x.fillRect((i * 37 + r * 13) % 70, r * 10 + 1 + (i * 2.9) % 8, 10 + i % 5 * 6, .45); }
  x.fillStyle = 'rgba(40,22,12,.75)'; x.fillRect(0, r * 10, 80, .8); x.fillRect((r * 31) % 80, r * 10, .8, 10); x.fillStyle = 'rgba(255,235,200,.3)'; x.fillRect(0, r * 10 + .8, 80, .5); x.fillStyle = 'rgba(40,22,12,.6)'; for (const o of [2, 77]) { x.fillRect(((r * 31) % 80 + o) % 80, r * 10 + 2.5, .9, .9); x.fillRect(((r * 31) % 80 + o) % 80, r * 10 + 7, .9, .9); } } });
const plainTex = id => OWN(id) ? ownTex(id, 512, 6.4 * (MAPS[id].wallH || 100), 80, MAPS[id].wallH || 100, x => { const h = MAPS[id].wallH || 100; OWN(id).wall(x); x.fillStyle = grad(x, 0, h, 0, h - 22, 'rgba(22,18,28,.55)', 'rgba(22,18,28,0)'); x.fillRect(0, h - 22, 80, 22); }) : id === 'mill' ? paintCanvas(512, 960, 80, 150, x => { bricks(x, 80, 150); x.fillStyle = 'rgba(240,214,180,.2)'; x.fillRect(0, 0, 80, 74); // 안쪽 벽: 위층은 회칠한 벽돌, 층 사이에 나무 띠
  x.fillStyle = '#54382a'; x.fillRect(0, 73, 80, 7); x.fillStyle = 'rgba(255,220,180,.22)'; x.fillRect(0, 73, 80, .9); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(0, 80, 80, 3); x.fillStyle = '#e6d2b4'; x.fillRect(0, 0, 80, 3);
  x.fillStyle = grad(x, 0, 150, 0, 122, 'rgba(22,18,28,.55)', 'rgba(22,18,28,0)'); x.fillRect(0, 122, 80, 28); }) : paintCanvas(512, 640, 80, 100, x => { stamp(x, id === 'depot' || id === 'harbor' || id === 'range' ? 1 : 0, 0, 0, 80, 100, { range: '#eef4f6', depot: '#dfe3ec', harbor: '#c9dbe0', summit: '#c2cede', cross: '#ead2b0', garden: '#f3e6cc' }[id], .5);
  x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(0, 0, 80, 1.2); x.fillRect(0, 0, .8, 100); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(0, 1.2, 80, .8); x.fillStyle = grad(x, 0, 100, 0, 78, 'rgba(22,18,28,.55)', 'rgba(22,18,28,0)'); x.fillRect(0, 78, 80, 22); });
const clothTex = () => paintCanvas(128, 128, 80, 80, x => { x.fillStyle = '#fff'; x.fillRect(0, 0, 80, 80); for (let i = 0; i < 40; i++) { x.fillStyle = i % 2 ? 'rgba(0,0,0,.05)' : 'rgba(0,0,0,.02)'; x.fillRect(i * 2, 0, 1, 80); x.fillRect(0, i * 2, 80, 1); } });
const crateTex = id => OWN(id) ? ownTex(id, 512, 512, 50, 50, x => OWN(id).crate(x)) : id === 'mill' ? paintCanvas(512, 512, 50, 50, x => { // 나무 틀에 넣은 천 두루마리
    x.fillStyle = '#3a271c'; x.fillRect(0, 0, 50, 50);
    [['#c8413a', '#e2a02f', '#2f6f9f'], ['#e6d6ba', '#2f8f7a', '#d9682f'], ['#2f6f9f', '#c8413a', '#e6d6ba']].forEach((row, r) => row.forEach((c, i) => { const cx = 11.5 + i * 13.5, cy = 11.5 + r * 13.5; x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.arc(cx + .6, cy + .9, 6.7, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(cx, cy, 6.5, 0, 7); x.fill();
      x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = .5; x.beginPath(); for (let a = 0; a < 25; a += .3) x.lineTo(cx + Math.cos(a) * a * .25, cy + Math.sin(a) * a * .25); x.stroke(); x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.arc(cx - 1.6, cy - 2, 3.4, 0, 7); x.fill(); x.fillStyle = '#7a5238'; x.beginPath(); x.arc(cx, cy, 1.3, 0, 7); x.fill(); }));
    x.fillStyle = 'rgba(74,48,32,.34)'; x.fillRect(0, 0, 50, 50); // 사람이 묻히지 않게 색을 가라앉힌다
    for (const [a, b, c, d] of [[0, 0, 50, 5], [0, 45, 50, 5], [0, 0, 5, 50], [45, 0, 5, 50]]) { x.fillStyle = '#a8764a'; x.fillRect(a, b, c, d); x.fillStyle = 'rgba(255,225,180,.35)'; x.fillRect(a, b, c > d ? 50 : .7, c > d ? .7 : 50); x.fillStyle = 'rgba(40,22,12,.45)'; x.fillRect(a + (c > d ? 0 : 4.4), b + (c > d ? 4.4 : 0), c > d ? 50 : .6, c > d ? .6 : 50); }
    for (const a of [2.5, 47.5]) for (const b of [2.5, 47.5]) { x.fillStyle = '#3f4a50'; x.fillRect(a - 2, b - 2, 4, 4); x.fillStyle = '#d9b25c'; x.beginPath(); x.arc(a, b, .8, 0, 7); x.fill(); }
    x.fillStyle = grad(x, 0, 50, 0, 34, 'rgba(10,8,14,.4)', 'rgba(10,8,14,0)'); x.fillRect(0, 34, 50, 16); }) : paintCanvas(512, 512, 50, 50, x => { stamp(x, 3, 0, 0, 50, 50, { cross: '#ffd9a8', garden: '#d8f0b8', summit: '#dbe6f4', mill: '#f0d0a4' }[id], .6); x.fillStyle = grad(x, 0, 50, 0, 36, 'rgba(10,12,24,.45)', 'rgba(10,12,24,0)'); x.fillRect(0, 36, 50, 14); });
const FLOOR = { depot: ['#c3c8d2', .7], cross: ['#e6cfae', .8], harbor: ['#cfcabc', .8], mill: ['#d9bd98', .85], park: ['#d8c2b4', .8], tower: ['#cbb0b2', .8], market: ['#b9a9c4', .82], range: ['#d3dfe4', .75] };
const floorTex = id => OWN(id)?.floor ? ownTex(id, 1024, 1024, 128, 128, OWN(id).floor) : id === 'summit' ? paintCanvas(512, 512, 128, 128, x => { x.fillStyle = '#b4c2d2'; x.fillRect(0, 0, 128, 128); // 다져진 눈: 눈부시지 않게 푸른 회색으로
    for (let i = 0; i < 700; i++) { const r = 2 + Math.random() * 7; x.fillStyle = ['rgba(214,226,238,.16)', 'rgba(134,152,176,.13)', 'rgba(236,243,250,.14)'][i % 3]; x.beginPath(); x.ellipse(r + Math.random() * (128 - 2 * r), r + Math.random() * (128 - 2 * r), r, r * .5, Math.random() * 3, 0, 7); x.fill(); }
    for (let i = 0; i < 1500; i++) { x.fillStyle = i % 2 ? 'rgba(250,253,255,.55)' : 'rgba(104,122,148,.3)'; x.fillRect(Math.random() * 128, Math.random() * 128, .5, .5); } }) : id === 'garden' ? paintCanvas(512, 512, 128, 128, x => { x.fillStyle = '#6fa352'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 9000; i++) { const gx = Math.random() * 128, gy = Math.random() * 128; x.strokeStyle = ['rgba(38,92,34,.5)', 'rgba(168,214,112,.45)', 'rgba(82,140,58,.5)', 'rgba(222,224,130,.25)'][i % 4]; x.lineWidth = .5; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + Math.random() * 2 - 1, gy - 1.2 - Math.random() * 2.4); x.stroke(); }
    for (let i = 0; i < 26; i++) { x.fillStyle = ['#ffffff', '#ffd95a', '#ff9db4'][i % 3]; x.beginPath(); x.arc(Math.random() * 128, Math.random() * 128, .7, 0, 7); x.fill(); } })
  : paintCanvas(512, 512, 128, 128, x => { stamp(x, 2, 0, 0, 128, 128, ...FLOOR[id]); x.save(); x.globalCompositeOperation = 'soft-light'; x.fillStyle = FLOOR[id][0]; x.fillRect(0, 0, 128, 128); x.restore(); });
// 바닥 빛 그림: 건물 그림자, 벽 밑 그늘, 넓은 얼룩을 미리 계산해 한 장에 담는다 (실시간 그림자는 쓰지 않는다)
const lampsOf = () => (M.rooms || []).flatMap(([x, y, w, h]) => [.25, .75].flatMap(a => [.28, .72].map(b => [x + w * a, y + h * b]))); // 층이 있는 맵의 1층 등불 자리
function groundLight(id) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * H / W); const x = c.getContext('2d'), k = 1024 / W, [sx, sy, sz] = THEME[id].sun;
  const halls = (M.rooms || []).map(r => [...r, WALLH]), solid = M.walls.filter(w => !M.brk.includes(w)).map(r => [...r, WALLH]).concat(M.plats.filter(p => !p[5] || M.boxes), (M.boxes || []).filter(b => !b[4]).map(b => [...b.slice(0, 4), b[5]])), rects = solid.concat(halls, (M.boxes || []).filter(b => b[6] === 'deck').map(b => [...b.slice(0, 4), 6]));
  const layer = (blur, alpha, col, draw) => { const l = document.createElement('canvas'); l.width = c.width; l.height = c.height; const y = l.getContext('2d'); y.scale(k, k); y.fillStyle = col; draw(y); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = alpha; x.filter = `blur(${blur}px)`; x.drawImage(l, 0, 0); x.restore(); };
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  layer(26, .5, '#8b7f8f', y => { for (let i = 0; i < 90; i++) { const a = Math.sin(i * 91.7) * 9871.3, b = Math.sin(i * 47.1) * 6513.7; y.beginPath(); y.ellipse((a - Math.floor(a)) * W, (b - Math.floor(b)) * H, 60 + i % 5 * 26, 34 + i % 4 * 18, i, 0, 7); y.fill(); } });
  layer(1.1, .62, '#2b2f58', y => { for (const [rx, ry, rw, rh, h] of rects) { const dx = -sx / sy * h, dz = -sz / sy * h; for (let i = 0; i <= 24; i++) y.fillRect(rx + dx * i / 24, ry + dz * i / 24, rw, rh); } });
  layer(5, .75, '#1c1a30', y => { for (const [rx, ry, rw, rh] of M.boxes ? solid : rects) y.fillRect(rx - 5, ry - 5, rw + 10, rh + 10); });
  if (M.boxes) { x.save(); x.scale(k, k); x.globalCompositeOperation = 'lighter'; for (const [lx, ly] of lampsOf()) { const g = x.createRadialGradient(lx, ly, 8, lx, ly, 190); g.addColorStop(0, 'rgba(255,196,120,.62)'); g.addColorStop(.4, 'rgba(255,176,96,.3)'); g.addColorStop(1, 'rgba(255,170,90,0)'); x.fillStyle = g; x.fillRect(lx - 190, ly - 190, 380, 380); } x.restore(); } // 1층 천장 등불이 바닥에 드리운 빛
  OWN(id)?.ground?.(x, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.channel = 1; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
const siteTex = n => paintCanvas(256, 256, 128, 128, x => { x.fillStyle = 'rgba(255,190,70,.14)'; x.fillRect(0, 0, 128, 128); x.strokeStyle = 'rgba(255,205,96,.95)'; x.lineWidth = 2.4; x.strokeRect(3, 3, 122, 122); x.lineWidth = 7; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { x.beginPath(); x.moveTo(a ? 124 : 4, b ? 96 : 32); x.lineTo(a ? 124 : 4, b ? 124 : 4); x.lineTo(a ? 96 : 32, b ? 124 : 4); x.stroke(); } x.lineWidth = 2; x.beginPath(); x.arc(64, 64, 32, 0, 7); x.stroke(); x.fillStyle = 'rgba(255,214,120,.9)'; x.font = '900 42px "Pretendard Variable", "Noto Sans KR", sans-serif'; x.textAlign = 'center'; x.fillText(n, 64, 79); });
