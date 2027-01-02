const LIVESEE = { dark: 380, storm: 460 }; // 정전과 날씨 속에서 적이 보이는 거리 (rules.js의 LIVE_SEE와 같다)
const lvFell = () => S?.lv && S.lv[1] === 'fall' && S.lv[3] === 2 ? S.lv[2] : -1; // 이번 라운드에 무너진 다리
const wallKey = () => courts().map(o => 'c' + o[1]).join('') + curMap + ((S && S.dw) || []).join('') + '|' + (S?.lv?.[0] ?? -1) + '|' + lvFell() + (S?.hg?.[0] ?? '') + (S?.hd ? 'h' + S.hd[0] : '') + (S?.pm ? 'p' + S.pm[0] : '') + (S?.bl ? 'b' + (S.bl[2] ? 9 : S.bl[0]) : '') + (S?.gv?.[0] ? 'g' : '') + (S?.open?.[4] ? '|' + S.open.slice(0, 4) : '');
// 화면이 본 사건: k 종류, ph 단계, at 이 단계를 본 시각(도중에 들어와 이미 일어난 뒤면 -1e9), name 이번에 뚫린 벽
const LV = { k: '', i: 0, ph: 0, at: -1e9, op: -1, live: -1e9, dark: 0, storm: 0 };
// 맵마다 다른 날씨: [이름, 안개 색, 입자 [모양, 1초에 몇 개, 색, 크기, 떨어지는 속도, 바람, 늘어남]]
const WEATHER = {
  summit: ['눈보라', [.86, .91, .97], ['glow', 420, ['#ffffff', '#f4f9ff'], 2.8, 110, 260, 0]], harbor: ['폭풍우', [.45, .53, .6], ['spark', 260, ['#d8f4ff', '#9fd8e8'], 2.6, 520, 130, 5]],
  depot: ['먼지 폭풍', [.66, .6, .53], ['puff', 34, ['#a89a86', '#c4b59c'], 17, 6, 330, 0]], cross: ['모래 폭풍', [.83, .67, .45], ['puff', 34, ['#d9b27a', '#e8c894'], 17, 6, 350, 0]],
  garden: ['꽃보라', [.93, .78, .84], ['petal', 170, ['#ffb7cf', '#ffd9e6', '#ff93b5'], 4, 60, 210, 0]], mill: ['솜먼지 바람', [.9, .82, .7], ['puff', 90, ['#fff8ea', '#ffeccb'], 4.6, 26, 170, 0]],
  park: ['색종이 바람', [.84, .74, .8], ['shard', 170, ['#e2677a', '#f0c65c', '#4fb0b0', '#fff1d6'], 3.6, 70, 230, 0]],
  tower: ['거꾸로 내리는 비', [.7, .56, .68], ['spark', 230, ['#ffe2cf', '#d9c4ff'], 2.6, -330, 90, 4]],
  market: ['불티 바람', [.6, .44, .54], ['spark', 230, ['#ffd48a', '#ffb070', '#e6b04a'], 2.8, 45, 330, 2]],
  isle: ['바다 안개', [.62, .76, .74], ['puff', 40, ['#dff3ec', '#b9dcd2'], 15, 5, 260, 0]],
  well: ['우물 안개', [.5, .56, .7], ['puff', 40, ['#c3cde4', '#e6d6b8'], 15, -14, 200, 0]],
  yard: ['흙먼지 바람', [.85, .76, .62], ['puff', 34, ['#dcc097', '#eed9b4'], 17, 6, 320, 0]]
};
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c % 28 ? a : b); }; // 받침에 맞는 조사
const liveName = () => LV.k === 'fall' ? M.fallN[LV.i] : LV.k === 'dark' ? '정전' : WEATHER[curMap]?.[0] || '';
function lvSee() { // 서버가 알린 사건의 단계가 바뀌었을 때 한 번: 소리와 글
  const [op = -1, k = '', i = 0, ph = 0] = S.lv || [], now = performance.now(), on = S.ph === 'live' || S.ph === 'planted';
  if (op !== LV.op || S.ph !== LV.sp) { if (op >= 0 && S.ph === 'prep' && (op !== LV.op || LV.sp !== 'prep')) note(`이번 ${S.qk ? "경기" : "라운드"}에는 ${M.brkN[op]} 벽이 뚫렸습니다`); if (S.ph === 'live' && LV.sp === 'prep') LV.live = now; LV.op = op; LV.sp = S.ph; }
  if (k === LV.k && ph === LV.ph && i === LV.i) return;
  const was = LV.ph; if (was === 2 && !ph && LV.k !== 'fall' && on) { play(LV.k === 'dark' ? 'powerup' : 'calm', .7); note(LV.k === 'dark' ? '불이 다시 들어왔습니다' : josa(liveName(), '이', '가') + ' 걷혔습니다'); }
  Object.assign(LV, { k: k || LV.k, i, ph, at: ph === 1 || was === 1 && ph === 2 ? now : -1e9 }); if (LV.at < 0) return;
  const f = M.fall[i], c = f && { x: f[0] + f[2] / 2, y: f[1] + f[3] / 2 };
  if (k === 'fall') { if (ph === 1) at('creak', c, 2600); else at('collapse', c, 3400); } else if (k === 'dark') play(ph === 1 ? 'flicker' : 'powerdown', .8); else play(ph === 1 ? 'gust' : 'blizzard', .8);
}
function liveHud(now, CW, CH) { // 화면 위쪽 알림: 예고는 숫자와 함께, 일어난 뒤에는 짧게. 내 연속 킬(spree)이 떠 있으면 그 아래로 비킨다(낮은 화면은 조준점 아래까지)
  const t = (now - LV.at) / 1000, y = Math.max(168, CH * .235) + (now - spreeT < 2000 ? CH < 560 ? 72 : 56 : 0), n = Math.max(1, Math.ceil(4 - t)), name = liveName();
  const bar = (msg, size, col, warn, t0 = t) => { ctx.font = `600 ${size}px "Pretendard Variable", "Noto Sans KR", sans-serif`; const w = Math.min(CW - 24, ctx.measureText(msg).width + 56), h = size + 18, x = CW / 2 - w / 2, y0 = y - size - 7; ctx.fillStyle = warn ? 'rgba(38,9,5,.86)' : 'rgba(5,17,26,.74)'; ctx.fillRect(x, y0, w, h); if (warn) { ctx.fillStyle = '#ff7a4a'; ctx.fillRect(x, y0 + h, w * Math.max(0, Math.min(1, 1 - t0 / 4)), 3); } text(msg, CW / 2, y, size, col, 'center', w - 20); };
  if (!playing()) return;
  const rm = rideMs(now), T = M.train; if (rm >= 0 && rm < 3000 + M.trainRun(M) && Math.abs(me.x - T.x) < 330 && me.y > T.y - 60 && me.y < T.end + 60 && S.my?.al) return bar(rm < M.TRAIN_WARN ? `꼬마 열차가 곧 지나갑니다! 철길에서 비키세요 ${Math.ceil((M.TRAIN_WARN - rm) / 1000)}` : '꼬마 열차 통과 중', 19, '#ffd9b0', rm < M.TRAIN_WARN);
  if (hang.left != null && hang.left < 3000 && S.my?.al) { const m = (3000 - hang.left) / 750; bar(`종이 울립니다! 매달린 건물이 내려와 길이 바뀝니다 ${Math.ceil(hang.left / 1000)}`, 19, '#ffd9b0', true, m); return; }
  const pl = palmH.at - now; if (M.palm && palmH.on && !S.pz && pl > 0 && pl < 3000 && S.my?.al && Math.hypot(me.x - W / 2, me.y - H / 2) < 700) return bar(`황제의 왼손이 곧 접힙니다! 다리에서 내려오세요 ${Math.ceil(pl / 1000)}`, 19, '#ffe2a0', true, (3000 - pl) / 750);
  const hl = bigH.at - now; if (M.hand && bigH.i != null && !S.pz && hl > 0 && hl < HANDW && S.my?.al && Math.hypot(me.x - W / 2, me.y - M.key[1]) < 900) return bar(`큰 바늘이 곧 시계방 ${M.handN[(bigH.i + 1) % 4]} 길을 막습니다! ${Math.ceil(hl / 1000)}`, 19, '#ffe2a0', false);
  const gl = gvC.at - now, gn = Math.max(1, Math.ceil(gl / 1000)); if (gvC.at && !S.pz) { // 중력 역전: 오기 3초 전, 떠 있는 동안, 내려오기 3초 전
    if (!gvC.on && gl < GVW) return bar(`두 세계가 서로를 끌어당깁니다! 곧 중력이 뒤집힙니다 ${gn}`, 21, '#ffd9b0', true, (GVW - gl) / 750);
    if (gvC.on) return gl < GVW ? bar(`담과 공이 내려옵니다! 비키세요 ${gn}`, 19, '#ffd9b0', true, (GVW - gl) / 750) : bar('중력 역전: 높이 뛸 수 있고, 떠오른 담 밑으로 지나갈 수 있습니다', 17, '#dfe9ff');
  }
  if (S.lv?.length > 3 && LV.ph) {
    if (LV.ph === 1) bar(LV.k === 'fall' ? `${name} 다리가 곧 무너집니다! ${n}` : LV.k === 'dark' ? `곧 정전이 됩니다! ${n}` : `${josa(name, '이', '가')} 몰려옵니다! ${n}`, 21, '#ffd9b0', true);
    else if (LV.k !== 'fall') bar(`${name}: 멀리 있는 적이 보이지 않습니다`, 15, '#dfe9ff');
    else if (t < 4) bar(`${name} 다리가 무너져 길이 막혔습니다`, 18, '#ffd9b0');
  } else if (S.ph === 'live' && LV.op >= 0 && now - LV.live < 5000 && !inPr()) bar(`이번 ${S.qk ? '경기' : '라운드'}에 뚫린 벽: ${M.brkN[LV.op]}`, 17, '#7dffb0');
}
function liveSky(now, dt, fp) { // 안개와 하늘을 정전이나 날씨 쪽으로 물들인다. 그림자나 조명을 새로 계산하지 않아 비용이 거의 없다
  const t = (now - LV.at) / 1000, on = playing() && S.lv?.length > 3, go = (k, v, sec) => { LV[k] += Math.sign(v - LV[k]) * Math.min(Math.abs(v - LV[k]), dt / sec); };
  const flick = on && LV.k === 'dark' && (LV.ph === 1 ? t > 2.4 && Math.sin(now / 31) + Math.sin(now / 47) > 1.1 : t < .5 && Math.sin(now / 24) > .2); // 꺼지기 직전과 직후에 깜빡인다
  go('dark', on && LV.k === 'dark' && LV.ph === 2 ? 1 : M.lamps && playing() && inDark(me) ? .8 : 0, .3); go('storm', on && LV.k === 'storm' ? LV.ph === 2 ? 1 : .35 : 0, 1.4);
  const d = Math.max(0, Math.min(1, LV.dark + (flick ? LV.ph === 1 ? .55 : -.5 : 0))), w = LV.storm, k = fp ? Math.max(d, w) : 0, W3 = WEATHER[curMap], g = $('gloom');
  if (!k && !LV.look) return; LV.look = k; const base = LV.fog.set(worldFog()), to = d >= w ? [.012, .02, .045] : W3[1], e = Math.min(1, k * 1.4);
  hazeM.material.color.setRGB(...to, THREE.SRGBColorSpace); scene.fog.color.copy(base).lerp(hazeM.material.color, e);
  if (fp) { const m = Math.sqrt(k); scene.fog.near = 900 + ((d >= w ? -160 : 20) - 900) * m; scene.fog.far = 3200 + ((d >= w ? 640 : 560) - 3200) * m; }
  hazeM.visible = k > 0; hazeM.position.copy(camera.position); hazeM.material.opacity = Math.min(1, k * 1.05);
  g.style.opacity = d >= w ? d : w * .8; g.className = d >= w ? '' : 'storm'; if (d < w) g.style.setProperty('--c', `rgb(${W3[1].map(v => v * 255 | 0)})`);
  if (w > .05 && k) { const [kind, n, c, s, down, wind, st] = W3[2]; for (let i = rate(n * w * (leanEffects ? .6 : 1), dt); i > 0; i--) { let x, y, q = 0; do { const a = yaw + (Math.random() - .5) * 2.4, r = 70 + 270 * Math.random(); x = camera.position.x + Math.cos(a) * r - wind * .3; y = camera.position.z + Math.sin(a) * r - wind * .08; } while (++q < 4 && WALLS.some(w => x > w[0] && x < w[0] + w[2] && y > w[1] && y < w[1] + w[3])); if (M.ceil && M.ceil(x, y, me.z) < 1e8) continue; emit(kind, 1, { x, y, h: st ? down < 0 ? 4 : 150 : 12, hr: st ? 0 : 130, up: [-down * 1.1, -down * .8], vx: wind, vy: wind * .25, life: st ? [.26, .32] : [.7, 1.1], s: [s, s], c, st, w: st ? 0 : kind === 'glow' ? .25 : 1, a: kind === 'puff' && s > 9 ? .34 : .9, spin: kind === 'petal' ? 6 : 1, er: 0 }); } }
}
LV.fog = new THREE.Color();
function liveMove(now) { // 뚫리는 벽과 구름다리
  const L = mapGroup.userData.live; if (!L) return; const t = (now - LV.at) / 1000, open = S.lv?.[0] ?? -1, on = S.lv?.length > 3 && LV.k === 'fall';
  const up = gvUp(now), wait = gvC.at && !gvC.on && playing() ? Math.max(0, 1 - (gvC.at - now) / GVW) : 0; // 중력 역전: 담이 떨다가 떠오른다
  L.brk.forEach(([shut, gone], i) => { shut.visible = i !== open; gone.visible = i === open; shut.position.y = up * (118 + 5 * Math.sin(now / 520 + i)) + wait * 1.6 * Math.abs(Math.sin(now / 29 + i)); shut.rotation.set(up * .05 * Math.sin(now / 760 + i * 2), 0, up * .05 * Math.cos(now / 680 + i)); });
  L.fall.forEach(([deck, heap, f, y], i) => { const ph = on && LV.i === i ? LV.ph : 0, u = ph === 2 ? Math.min(1, t / .42) : 0, x = f[0] + f[2] / 2, z = f[1] + f[3] / 2;
    deck.visible = u < 1; heap.visible = u > .55; const j = ph === 1 ? .5 + t * .45 : 0; deck.position.set(x + Math.sin(now / 17) * j, y - u * u * y * .8 - (ph === 1 ? t * .7 : 0), z + Math.cos(now / 21) * j); deck.rotation.set(u * .16 + Math.sin(now / 27) * j * .004, 0, u * -.22 + Math.sin(now / 33) * j * .006);
    heap.scale.y = u < 1 ? .3 + u * .7 : 1; if (ph && t > (L.at || 0) && t < 4) { L.at = t + (ph === 1 ? .22 : 9); const near = Math.max(0, 1 - Math.hypot(camera.position.x - x, camera.position.z - z) / 1300), r = Math.max(f[2], f[3]) * .5;
      if (ph === 1) { emit('puff', 2, { x, y: z, h: y - 14, r, up: [-60, -25], life: [.6, 1], s: [4, 12], c: ['#a89c8a'], a: .5 }); emit('rock', 2, { x, y: z, h: y - 10, r, up: [-30, 0], life: [.5, .7], s: [2.4, 2.2], c: ['#6f675c'], g: 500, spin: 6 }); }
      else { shake = Math.max(shake, near * 1.3); emit('puff', 34, { x, y: z, h: 6, hr: 60, r: r * .8, v: 170, up: [10, 60], life: [.9, 1.9], s: [22, 62], c: ['#b7aa96', '#8f8576', '#cfc4b0'], a: .62, dr: 2.2, dl: .3 }); emit('rock', 26, { x, y: z, h: 30, hr: 40, r: r * .7, v: 210, up: [60, 260], life: [.7, 1.1], s: [4.5, 3.6], c: ['#7a7064', '#4f4a44'], g: 700, spin: 9, dl: .3 }); } }
    if (!on || LV.ph === 1 && t < .2) L.at = 0; if (ph === 2 && t < .1) L.at = 0; });
}
const applyDoors = () => { const dw = (S && S.dw) || [], open = M.brk[S?.lv?.[0]], fell = M.fall[lvFell()], hole = S?.open?.[4] ? S.open : null, up = S?.gv?.[0], w = M.walls.filter(w => up ? !M.brk.includes(w) : w !== open); doorKey = wallKey(); BOXES = hole && M.boxes ? M.cutWalls(M, M.boxes, hole) : M.boxes; WALLS = (hole ? M.cutWalls(M, w, hole) : w).concat((M.doors || []).filter((d, i) => dw[i]), fell ? [fell] : [], M.hang?.[S?.hg?.[0]] || [], S?.hd && M.hand ? [M.hand[S.hd[0]]] : [], M.fist && !S?.pm?.[0] ? [M.fist] : [], S?.bl && M.ball && !S.bl[2] && !up ? M.ballWall(S.bl[0]) : [], ...courts().map(o => M.court.walls(o[0], o[1]))); PITS = M.pit ? M.pit[S?.pm?.[0] ? 1 : 0] : []; cutMap(hole); }; // 닫힌 셔터는 벽과 똑같이 막는다
