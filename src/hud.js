// ---- 그리기 ----
function paintText(ctx, s, x, y, size = 18, color = '#e8edf5', align = 'center', max = 0) { // max: 이 너비를 넘으면 글씨를 줄여서 맞춘다
  if (max) { ctx.font = `600 ${size}px "Pretendard Variable", "Noto Sans KR", sans-serif`; const w = ctx.measureText(s).width; if (w > max) size = Math.max(9, size * max / w); }
  ctx.font = `600 ${size}px "Pretendard Variable", "Noto Sans KR", sans-serif`; ctx.textAlign = align;
  ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillText(s, x + 1, y + 1);
  ctx.fillStyle = hued(color); ctx.fillText(s, x, y);
}
function text(...args) { paintText(ctx, ...args); }
function newsLine(s, y, bar, color, CW) { // 알림 줄: 화면 오른쪽 끝의 반투명 띠 위에
  ctx.font = '600 15px "Pretendard Variable", "Noto Sans KR", sans-serif'; const w = ctx.measureText(s).width + 20; ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.roundRect(CW - 14 - w, y, w, 22, 5); ctx.fill(); ctx.fillStyle = bar; ctx.fillRect(CW - 14 - w, y, 3, 22); text(s, CW - 24, y + 16, 15, color, 'right');
}
const statusStrip = document.createElement('canvas');
let lastStrip = '';
function paintStrip(o, CW, CH) { // 화면 아래의 체력, 스킬, 탄약: 뛰는 사람과, 그 사람의 화면을 보는 관전자가 같은 그림을 쓴다
    const c=CHARS[o.c], own=o.c==='corvin'&&!o.mon, held=own&&o.loot&&(o.sk[1]>0||a4(lootAb(o.loot)))&&lootAb(o.loot), ab=o.mon?GAB[o.mon]:own?{...c.ab,E:held||c.ab.E}:c.ab, hpK=100/(o.max||100), wp=WEAPONS[o.w], sy=CH-91, compact=CW<850, pad=compact?10:28, sw=Math.min(CW-(compact?16:468),520), cw=sw/4, baseline=compact?sy-12:CH-27, height=compact?220:145;
    const stripKey = [CW,CH,JSON.stringify({ ...o, cds: ['Q','E','C'].map(k=>Math.ceil(o.cds[k]*10)) }),faceImg(faceAt(o.c)[0]).naturalWidth].join('|');
    if (stripKey !== lastStrip) {
      lastStrip = stripKey;
      if (statusStrip.width !== CW || statusStrip.height !== height) {
        statusStrip.width = CW;
        statusStrip.height = height;
      }
      const ctx = statusStrip.getContext('2d');
      ctx.clearRect(0,0,CW,height);
      ctx.save();
      ctx.translate(0,height-CH);
      const grad=ctx.createLinearGradient(0,CH-(compact?220:145),0,CH);
      grad.addColorStop(0,S5?'rgba(18,12,7,0)':S4?'rgba(3,15,12,0)':S3?'rgba(11,8,23,0)':S2?'rgba(14,15,26,0)':'rgba(3,13,21,0)');grad.addColorStop(1,S5?'rgba(18,12,7,.89)':S4?'rgba(3,15,12,.89)':S3?'rgba(11,8,23,.89)':S2?'rgba(14,15,26,.89)':'rgba(3,13,21,.89)');
      ctx.fillStyle=grad;ctx.fillRect(0,CH-(compact?220:145),CW,compact?220:145);
      const hp=o.al?o.hp:0, health=hp*hpK<=30?'#ff6256':S5?'#fff3dc':S4?'#d9fff0':S3?'#efe6ff':S2?'#fff1e6':'#79ffe1', leftX=pad+(compact?0:72);
      if(!compact){
        const [file,src,size]=faceAt(o.c), face=faceImg(file);
        if(face.naturalWidth){
          ctx.save();ctx.beginPath();ctx.moveTo(pad,baseline-57);ctx.lineTo(pad+62,baseline-57);
          ctx.lineTo(pad+62,baseline-4);ctx.lineTo(pad+52,baseline+6);ctx.lineTo(pad,baseline+6);ctx.closePath();ctx.clip();
          ctx.drawImage(face,src,0,size,size,pad,baseline-57,63,63);ctx.restore();
        }
      }
      paintText(ctx, o.mon?['','거인','작은 괴물','',PROPS[o.pp]?.[0]][o.mon]:o.c.toUpperCase(),leftX,baseline-43,12,'#b4f9ec','left');
      paintText(ctx, String(hp),leftX,baseline-9,32,'#ffffff','left');
      if(!o.mon)paintText(ctx, '방탄 '+(o.ar||0),leftX+68,baseline-11,13,'#dcf2ff','left');
      for(let j=0;j<10;j++){
        ctx.fillStyle='#ffffff42';ctx.fillRect(leftX+j*12,baseline,10,5);
        ctx.fillStyle=health;ctx.fillRect(leftX+j*12,baseline,Math.min(10,Math.max(0,hp*hpK-10*j)),5);
        const owed=Math.max(0,hp-Math.max(0,(o.owe||0)-(o.ar||0)));if(owed<hp){ctx.fillStyle='#ff8f78';const a=Math.max(0,Math.min(10,owed-10*j)),b=Math.max(0,Math.min(10,hp-10*j));ctx.fillRect(leftX+j*12+a,baseline,b-a,5);} // 제로의 밀린 피해
      }
      let sx=CW-pad; for(const n of o.mon?[]:[3,2,1]){ // 가진 무기: 지금 든 것은 노랗게
        const w=n<3&&o.guns[n-1], t=n===3?'3 칼':w?n+' '+WEAPONS[w].name.split(' ')[0]:''; if(!t) continue;
        paintText(ctx, t,sx,baseline-64,13,n===o.slot?'#ffd166':'#9fb6c2','right'); sx-=ctx.measureText(t).width+14;
      }
      paintText(ctx, o.mon===4?'변신':o.mon?'할퀴기':o.knife?'근접 무기':wp.name,CW-pad,baseline-42,14,'#fff','right');
      if(!o.mon)paintText(ctx, o.knife?'1':o.rl?'재장전':o.lost?'?':String(o.ammo),CW-pad-46,baseline-10,o.rl?20:31,!o.lost&&o.ammo<4?'#ff997d':'#fff','right');
      paintText(ctx, o.mon?'클릭':o.knife?'전환':'/ '+wp.mag,CW-pad,baseline-10,16,'#b6dcdf','right');
      Object.entries(ab).forEach(([k,[name,cd]],i,list)=>{
        const ult=k==='X',total=ult?ULT:o.mon?1:3,left=ult?o.u:o.mon?1:o.sk[i],delay=ult?0:o.cds[k],ready=ult?left>=ULT:delay<=0&&(left>0||own&&k==='E'&&!!held);
        const x=CW/2+(i-(list.length-1)/2)*cw, tint=ult?'#ffd48d':S5?'#f3e2c4':S4?'#b4ffdc':S3?'#dccbff':S2?'#f3e6f2':'#7cf8db';
        ctx.fillStyle=hued(ready?'#0e2430bd':'#08101ab0');ctx.fillRect(x-cw/2+3,sy,cw-6,72);
        if(o.mix?.[i]){ctx.strokeStyle='#ffe45c';ctx.lineWidth=3;ctx.strokeRect(x-cw/2+4.5,sy+1.5,cw-9,69);} // 지금 쓰면 우리 편과 합체
        ctx.save();ctx.translate(x,sy+22);if(S2)ctx.scale(.86,1.16);ctx.rotate(Math.PI*.25);
        ctx.fillStyle=ready?tint:hued('#243441');ctx.fillRect(-12,-12,24,24);
        if(delay>0){ctx.fillStyle=hued('#86baba66');ctx.fillRect(-12,-12,24,24*Math.min(1,delay/(!o.mon&&a4(ab[k]) ? .5 : cd||1)));}
        ctx.restore();ctx.font='900 15px "Pretendard Variable", "Noto Sans KR", sans-serif';ctx.textAlign='center';ctx.fillStyle=ready?'#021720':'#fff';
        ctx.fillText(delay>0?Math.ceil(delay):k,x,sy+27);
        paintText(ctx, (delay>0?k+' ':'')+name,x,sy+55,14,ready?'#fff':'#b5c2ce','center',cw-16);
        const dx=(cw-26)/total;
        for(let j=0;j<total;j++){ctx.fillStyle=j<left?tint:'#ffffff35';ctx.fillRect(x-cw/2+14+j*dx,sy+64,dx-2,3);}
      });
      ctx.restore();
    }
}
// 30 FPS 아래로 떨어지기 전에 장식 효과를 줄이고 충분히 회복된 뒤만 복구한다.
let leanEffects = chromebook, slowWindows = 0, fastWindows = 0;
function trackFrameBudget(rate) {
  slowWindows = rate < 34 ? slowWindows+1 : 0;
  fastWindows = rate >= 48 ? fastWindows+1 : 0;
  if (slowWindows >= 2) leanEffects = true;
  if (fastWindows >= 10) leanEffects = false;
}
let fpsStart = null, fpsFrames = 0, fpsLabel = '— FPS';
document.addEventListener('visibilitychange', () => { fpsStart = null; });
function drawFps(now, y) {
  if (fpsStart === null) {
    slowWindows = fastWindows = 0;
    fpsStart = now;
    fpsFrames = 0;
    fpsLabel = '— FPS';
  } else {
    fpsFrames++;
    const elapsed = now - fpsStart;
    if (elapsed >= 500) {
      const rate = fpsFrames * 1000 / elapsed;
      trackFrameBudget(rate);
      fpsLabel = (rate < 1 ? '<1' : Math.round(rate)) + ' FPS';
      fpsStart = now;
      fpsFrames = 0;
    }
  }
  ctx.save();
  ctx.fillStyle = hued('#051720df');
  ctx.fillRect(14, y, 76, 22);
  text(fpsLabel, 52, y + 16, 14, '#78ffdb');
  ctx.restore();
}
const mini = document.createElement('canvas');
let miniWalls, miniScale;
function minimapBase(ms) {
  if (miniWalls === WALLS && miniScale === ms) return mini;
  miniWalls = WALLS; miniScale = ms;
  mini.width = Math.ceil(W*ms); mini.height = Math.ceil(H*ms);
  const ctx = mini.getContext('2d');
  ctx.scale(ms,ms);
  ctx.fillStyle = 'rgba(10,14,22,.75)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,209,102,.3)'; for (const s of SITES) ctx.fillRect(s.x, s.y, s.w, s.h);
  ctx.fillStyle = '#476476'; for (const [x, y, w, h] of WALLS) ctx.fillRect(x, y, w, h);
  if (M.train) { const T = M.train; ctx.strokeStyle = '#8a93a3'; ctx.lineWidth = 8; for (const o of [-24, 24]) { ctx.beginPath(); ctx.moveTo(T.x + o, T.y); ctx.lineTo(T.x + o, T.end); ctx.stroke(); } } // 철길
  for (const [x, y, w, h, a] of M.belts || []) { ctx.fillStyle = 'rgba(240,198,92,.25)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#f0c65c'; ctx.lineWidth = 12; const c = Math.cos(a), n = Math.sin(a), l = (Math.abs(c) > .5 ? w : h) / 2; for (const k of [-.5, 0, .5]) { const X = x + w / 2 + c * l * k, Y = y + h / 2 + n * l * k; ctx.beginPath(); ctx.moveTo(X - c * 18 - n * 28, Y - n * 18 + c * 28); ctx.lineTo(X + c * 14, Y + n * 14); ctx.lineTo(X - c * 18 + n * 28, Y - n * 18 - c * 28); ctx.stroke(); } } // 무빙워크: 화살표가 가는 쪽
  for (const [x, y, x2, y2] of M.guns || []) { ctx.strokeStyle = 'rgba(255,207,92,.55)'; ctx.lineWidth = 8; ctx.setLineDash([34, 30]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(x2, y2, 34, 0, 7); ctx.stroke(); ctx.fillStyle = '#ffcf5c'; ctx.beginPath(); ctx.arc(x, y, 34, 0, 7); ctx.fill(); } // 대포와 떨어지는 자리
  for (const [x, y, w, h, top, dir] of M.plats) { ctx.fillStyle = dir ? '#5f6f8f' : top < 40 ? '#8a6f4d' : '#4f6a9a'; ctx.fillRect(x, y, w, h); } // 계단, 낮은 상자, 2층
  for (const [x, y, w, h, z0, , kind] of BOXES || []) if (kind === 'deck' || !z0) { ctx.fillStyle = kind === 'deck' ? 'rgba(214,160,96,.34)' : kind === 'wall' ? '#476476' : '#8a6f4d'; ctx.fillRect(x, y, w, h); } // 2층 바닥은 주황빛, 1층 벽
  ctx.strokeStyle = '#ffb347'; ctx.fillStyle = '#ffb347'; ctx.lineWidth = 12; for (const r of M.ropes || []) if (!r.drop) { const a = r.p[0], b = r.p[r.p.length - 1]; if (r.zip) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } else { ctx.beginPath(); ctx.arc(a[0], a[1], 24, 0, 7); ctx.fill(); } } // 로프
  return mini;
}
function miniMap(ctx, ms, now, alive, at) { // 지도 하나: 경기 화면의 미니맵과 조종 창의 큰 지도
  ctx.drawImage(minimapBase(ms),0,0,mini.width/ms,mini.height/ms);
  for (const [x, y, r, key, , , , a] of S.tools || []) if (key === 'haru0') { ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x + Math.sin(a) * r, y - Math.cos(a) * r); ctx.lineTo(x - Math.sin(a) * r, y + Math.cos(a) * r); ctx.stroke(); } // 하루의 신발 끈
  if (M.sea) { const u = seaIn(), [x, y, q] = M.sea; ctx.fillStyle = u > 0 ? 'rgba(95,224,184,.42)' : 'rgba(95,224,184,.12)'; ctx.beginPath(); ctx.arc(x, y, q, 0, TAU); ctx.fill(); if (u < 0 && u > -4000) { ctx.strokeStyle = '#ffb36b'; ctx.lineWidth = 12; ctx.stroke(); } } // 고래섬의 밀물
  if (S.tide) { ctx.fillStyle = 'rgba(95,224,184,.38)'; ctx.beginPath(); ctx.arc(S.tide[0], S.tide[1], S.tide[2], 0, TAU); ctx.fill(); }
  if (S.hole) { ctx.fillStyle = S.hole[4] > now0() ? 'rgba(255,143,120,.5)' : 'rgba(20,12,6,.85)'; ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(S.hole[0], S.hole[1], S.hole[2], 0, TAU); ctx.fill(); ctx.stroke(); } // 심지의 꺼진 땅과 땅굴
  for (const [x, y, , key, team, , to, a] of S.tools || []) if (key === 'dan1') { ctx.strokeStyle = '#ff4a55'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(x + Math.sin(a) * 50, y - Math.cos(a) * 50); ctx.lineTo(x - Math.sin(a) * 50, y + Math.cos(a) * 50); ctx.stroke(); } else if ((key === 'geumeum1' || key === 'geumeum3') && !foeOf(team)) { ctx.fillStyle = '#a97bff'; ctx.beginPath(); ctx.arc(x, y, 18, 0, 7); ctx.fill(); } else if (key === 'kael3' && !S.pz) { const q = duskSpot(S.tools.find(o => o[3] === key && o[0] === x && o[1] === y)); ctx.fillStyle = 'rgba(6,9,24,.78)'; ctx.strokeStyle = '#ffe0a0'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(q.x, q.y, 120, 0, TAU); ctx.fill(); ctx.stroke(); } else if (key === 'justia1' || key === 'justia3') { ctx.strokeStyle = '#dfe6f4'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(x, y, 140, 0, TAU); ctx.stroke(); } else if (key === 'simji0') { ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 8; ctx.setLineDash([22, 18]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(to[0], to[1]); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#ffb347'; for (const p of [[x, y], to]) { ctx.beginPath(); ctx.arc(p[0], p[1], 26, 0, TAU); ctx.fill(); } }
  for (const o of S.tools || []) if (M.GATE[o[3]] && !foeOf(o[4])) { const [A, B] = o[6], hw = M.GATE[o[3]][0] + 14; ctx.strokeStyle = '#4fe0a0'; for (const d of [A, B]) if (d) { ctx.lineWidth = 18; ctx.beginPath(); ctx.moveTo(d[0] + Math.sin(d[2]) * hw, d[1] - Math.cos(d[2]) * hw); ctx.lineTo(d[0] - Math.sin(d[2]) * hw, d[1] + Math.cos(d[2]) * hw); ctx.stroke(); } if (B) { ctx.lineWidth = 5; ctx.setLineDash([22, 22]); ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); ctx.setLineDash([]); } } // 우리 편 이음의 문
  for (const [id, t] of S.flo || []) { const q = manOf(id); if (q && (S.my?.t == null || t === S.my.t)) { ctx.fillStyle = '#ff7a1f'; ctx.beginPath(); ctx.arc(q.x, q.y, 30, 0, TAU); ctx.fill(); } } // 숨비의 만조와 테왁
  if (S.open) { const [a, b, c, d, on] = S.open; ctx.strokeStyle = '#fff0d4'; ctx.lineWidth = 12; ctx.globalAlpha = on || Math.floor(now / 120) % 2 ? 1 : .3; ctx.strokeRect(a, b, c - a, d - b); ctx.globalAlpha = 1; } // 제로의 모두 열림
  ctx.fillStyle = '#7fd6c2'; for (const [x, y, w, h] of barriers()) ctx.fillRect(x, y, w, h);
  if (M.hang && hang.left != null && hang.left < 3000 && Math.floor(now / 200) % 2) { ctx.fillStyle = 'rgba(255,90,70,.75)'; for (const r of M.hang[1 - hang.k]) ctx.fillRect(...r); } // 곧 건물이 내려올 자리
  if (ride.box) { ctx.fillStyle = '#ff7a4a'; ctx.fillRect(...ride.box); } else if (rideMs(now) >= 0 && Math.floor(now / 200) % 2) { const T = M.train; ctx.fillStyle = 'rgba(255,90,70,.4)'; ctx.fillRect(T.x - T.w / 2, T.y, T.w, T.end - T.y); } // 꼬마 열차: 오기 전에는 철길이 깜빡인다
  if (M.pit) { ctx.fillStyle = '#0a1226'; for (const q of PITS) ctx.fillRect(...q); if (palmH.on) { ctx.fillStyle = '#e9dfc6'; ctx.fillRect(...M.palm); } ctx.strokeStyle = '#ffc46a'; ctx.lineWidth = 10; for (const [x, y] of M.knock) { ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.stroke(); } M.lamps.forEach((l, i) => { const p = lampPos(l); if (S?.lm?.[i]) { ctx.fillStyle = 'rgba(6,10,24,.72)'; ctx.fillRect(...l.slice(0, 4)); } ctx.fillStyle = S?.lm?.[i] ? '#5d6680' : '#ffc46a'; ctx.beginPath(); ctx.arc(p.x, p.y, 22, 0, 7); ctx.fill(); }); } // 등불 우물: 우물, 펴진 손, 두드리는 자리, 골목 등불
  if (M.ball) { const b = ballPos(now); ctx.fillStyle = '#f6c445'; ctx.beginPath(); ctx.arc(b.x, b.y, 50, 0, 7); ctx.fill(); ctx.strokeStyle = '#33414f'; ctx.lineWidth = 9; ctx.stroke(); M.gourd.forEach((g, i) => { if (!(S?.gd?.[i] > 0)) return; for (const s of [0, 1]) { ctx.fillStyle = s ? '#19d3e6' : '#ff7a1f'; ctx.beginPath(); ctx.arc(g[0], g[1], 24, s ? -Math.PI / 2 : Math.PI / 2, s ? Math.PI / 2 : Math.PI * 1.5); ctx.fill(); } }); } // 운동장: 큰 공과 아직 안 터진 박
  if (M.hand && bigH.i != null) { ctx.fillStyle = '#ffb52e'; ctx.fillRect(...M.hand[bigH.i]); if (bigH.at - now < HANDW && Math.floor(now / 200) % 2) { ctx.fillStyle = 'rgba(255,90,70,.7)'; ctx.fillRect(...M.hand[(bigH.i + 1) % 4]); } } // 큰 바늘: 지금 막은 길과, 3초 전부터 깜빡이는 다음 길
  ctx.fillStyle = 'rgba(200,208,220,.8)'; for (const [x, y, r, , f] of smokes()) { ctx.beginPath(); if (f == null) ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#ff7a1f'; ctx.lineWidth = 14; for (const [x, y, , , f] of smokes()) if (f != null) { const c = Math.cos(f) * 30, s = Math.sin(f) * 30; ctx.beginPath(); ctx.moveTo(x - c, y - s); ctx.lineTo(x + c, y + s); ctx.stroke(); }
  if (S.dev) { ctx.fillStyle = Math.floor(now / 250) % 2 ? '#ff4444' : '#ffd166'; ctx.fillRect(S.dev.x - 22, S.dev.y - 22, 44, 44); }
  const mark = (x, y) => { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 12; ctx.strokeRect(x - 42, y - 42, 84, 84); }; // 장치 표시: 노란 네모
  if (S.dd) mark(S.dd[0], S.dd[1]);
  (M.doors || []).forEach(([x, y, w, h], i) => { ctx.fillStyle = S.dw && S.dw[i] ? '#ff5a5a' : '#5fd38a'; ctx.fillRect(x - 6, y - 6, w + 12, h + 12); }); // 셔터: 빨강 닫힘, 초록 열림
  if (S.gv?.[0]) for (const b of M.brk) { ctx.fillStyle = '#3fe08c66'; ctx.fillRect(...b); ctx.strokeStyle = '#3fe08c'; ctx.lineWidth = 10; ctx.strokeRect(...b); } // 중력 역전: 떠오른 담
  { const b = M.brk[S.lv?.[0]], f = S.lv?.[1] === 'fall' && M.fall[S.lv[2]]; if (b) { ctx.fillStyle = '#3fe08c66'; ctx.fillRect(...b); ctx.strokeStyle = '#3fe08c'; ctx.lineWidth = 10; ctx.strokeRect(...b); } // 이번 라운드에 뚫린 벽
    if (f && (S.lv[3] === 2 || Math.floor(now / 200) % 2)) { ctx.fillStyle = '#ff5a5a'; ctx.fillRect(...f); } } // 무너질(깜빡임), 무너진 다리
  ctx.fillStyle = '#5ff0ff'; for (const [x, y] of M.jp || []) { ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); ctx.fill(); } // 점프 패드
  ctx.strokeStyle = '#b04dff'; ctx.lineWidth = 14; for (const [x, y] of S.tp || []) { ctx.beginPath(); ctx.arc(x, y, 40, 0, 7); ctx.stroke(); } // 순간이동 통로
  ctx.fillStyle = '#c77dff'; for (const [x, y] of S.orb || []) { ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fill(); } // 필살기 구슬
  ctx.fillStyle = '#ffd84a'; for (const f of fx) if (f.v[0] === 'mark') { ctx.beginPath(); ctx.arc(f.v[1], f.v[2], 30 + Math.sin(now / 150) * 12, 0, 7); ctx.fill(); } // 위치 핑
  if (S.car) { const c = S.car === myId ? me : others.get(S.car); if (c) mark(c.x, c.y); }
  drawPlan(ctx, ms);
  const dot = (x, y, a, col, r = 26) => {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 55, y + Math.sin(a) * 55); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  };
  for (const [id, q] of others) if (q.vis) { dot(q.x, q.y, q.a, COL[hue(maskLook(id, q)?.t ?? q.t)], isBig(q) ? 46 : 26); if (M.boxes && !M.same(q.z, me.z)) { const u = q.z > me.z ? -1 : 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(q.x - 34, q.y + u * 40); ctx.lineTo(q.x + 34, q.y + u * 40); ctx.lineTo(q.x, q.y + u * 88); ctx.fill(); } } // 다른 층에 있으면 위아래 화살표
  bossMap(ms); if (inPr()) prMap(ctx, now); if (!S.qk) for (const site of SITES) paintText(ctx, site.n, site.x + site.w / 2, site.y + site.h / 2 + 5 / ms, 14 / ms, '#ffe19c');
  if (others.has(at)) { const q = others.get(at); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(q.x, q.y, 52, 0, 7); ctx.stroke(); } // 지금 비추는 선수
  if(alive){
    ctx.translate(me.x,me.y);ctx.rotate(yaw);
    ctx.fillStyle='#a3ffef45';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,180,-.66,.66);ctx.fill();
    ctx.fillStyle='#78ffdb';ctx.strokeStyle='#041b25';ctx.lineWidth=1.5/ms;
    ctx.beginPath();ctx.moveTo(8/ms,0);ctx.lineTo(-5/ms,-5/ms);ctx.lineTo(-3/ms,0);ctx.lineTo(-5/ms,5/ms);ctx.closePath();ctx.fill();ctx.stroke();
  }
}
