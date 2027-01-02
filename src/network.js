// ---- 서버와 주고받기: WebSocket 하나로 내 상태를 보내고 방 상태를 받는다 ----
// 경기 중에는 답을 기다리지 않고 BEAT마다 보낸다: 기다리면 핑이 높은 사람은 보내는 횟수까지 줄어 더 불리해진다. 답은 보낸 순서대로 온다
const BEAT = 66, SENT_MAX = 8; let sock, synced = false, beatT = 0, quitting = false; const pend = []; // synced: 이 연결로 방 상태를 받아 봤다(me.fn이 없으면 아직 옛 서버다). quitting: 방에서 나가는 중. SENT_MAX: 답을 기다리는 신호는 이만큼까지
const loopIn = ms => { clearTimeout(beatT); beatT = setTimeout(loop, ms); };
const quick = () => synced && me.fn != null && pend.length < SENT_MAX && !ADMIN && S?.my?.t != null && S.ph !== 'lobby' && S.ph !== 'over';
// 연습판: 규칙(rules.js)이 페이지 안에 들어 있으면 서버 없이 이 브라우저에서 혼자 돌린다
const local = typeof step === 'function' && { s: newRoom() };
const LAB = local && /[?&]lab=1/.test(location.search); // 캐릭터 연습장 (파일 끝쪽의 labTick)
const SAGA = local && +(/[?&]story=([1-9]|1[0-2])\b/.exec(location.search)?.[1] || 0); let saga = null; // 스토리 모드의 화 번호와 진행기(story.js). 튜토리얼과 연습장처럼 기록과 보상에서 빠진다
// 구글 Apps Script 버전: 웹 앱 안에서 열리면 WebSocket 대신 google.script.run으로 Code.gs의 sync()를 부른다 (훨씬 느림)
const gs = typeof google !== 'undefined' && google.script, GASURL = '__GAS_URL__';
const nav = q => { if (gs) window.open(GASURL + q, '_top'); else location.search = q; }; // 주소 뒤 ?값을 바꿔 다시 열기
if (gs) addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="?"]'); if (a) { e.preventDefault(); nav(a.getAttribute('href')); } });
const call = (...args) => local ? Promise.resolve(JSON.parse(JSON.stringify(step(local.s, args[1], args[2], args[3], Date.now())))) : gs ? new Promise((ok, fail) => google.script.run.withSuccessHandler(ok).withFailureHandler(fail).sync(...args)) : new Promise((ok, fail) => {
  if (!sock || sock.readyState > 1) { // 끊겼으면 새로 연결
    const zip = self.DecompressionStream, s = sock = new WebSocket(SRV.replace(/^http/, 'ws') + (zip ? '/?z&v=' : '/?v=') + VER), got = t => { if (s === sock) pend.shift()?.ok(JSON.parse(t)); };
    if (zip) { // 서버가 압축해 보낸 답을 푼다. 답 하나가 한 줄
      const d = new DecompressionStream('deflate'), w = d.writable.getWriter(), r = d.readable.getReader(), td = new TextDecoder(); let buf = ''; s.binaryType = 'arraybuffer';
      s.onmessage = e => w.write(e.data).catch(() => s.close());
      (async () => { for (;;) { const { value, done } = await r.read(); if (done) return; buf += td.decode(value, { stream: true }); const rows = buf.split('\n'); buf = rows.pop(); rows.forEach(got); } })().catch(() => s.close());
    } else s.onmessage = e => got(e.data);
    sock.onclose = sock.onerror = cutOff;
  }
  const o = { evs: args[3], ok: r => { clearTimeout(o.slow); ok(r); } }; pend.push(o);
  const go = () => { sock.send(JSON.stringify(args)); o.slow = setTimeout(cutOff, 3000); }; // 답이 없으면 새로 잇는다: 서버가 바뀔 때 옛 연결이 10초 넘게 먹통으로 남기도 한다
  sock.readyState === 1 ? go() : sock.addEventListener('open', go, { once: true });
});
const redo = evs => outbox.unshift(...evs.filter(e => e.t !== 'shot' && e.t !== 'hit'));
function hangUp() { // 연결을 끊는다. 답을 못 받은 신호는 새 연결에서 다시 보낸다
  if (sock) { sock.onclose = sock.onerror = null; sock.close(); sock = null; } synced = false;
  const lost = pend.splice(0); lost.forEach(o => clearTimeout(o.slow)); redo(lost.flatMap(o => o.evs));
}
function missed() { if (++fails > 3) $('status').textContent = '서버 응답이 없습니다. 잠시 뒤 다시 시도합니다…'; loopIn(1000); }
function cutOff() { hangUp(); missed(); }
// 바로 보내기: 쏘거나 스킬을 쓰면 다음 박자(평균 33ms 뒤)를 기다리지 않는다. 연사 중에는 박자대로 보내 신호 수가 늘지 않게 한다. 대기방은 1초에 한 번만 묻는 대신, 누른 것은 곧바로 보낸다
const NOW = { shot: 1, use: 1, ult: 1 }, IDLE = 1000; let rushT = 0;
const idle = () => !local && !gs && S?.ph === 'lobby' && !outbox.length;
const send = o => { const slow = idle(); outbox.push(o); const now = performance.now(); if (!beatT || local || !(slow || NOW[o.t] && quick() && now - rushT > 250)) return; if (!slow) rushT = now; loopIn(0); }; // 0: 함께 생긴 일(shot과 hit)을 한 번에 보낸다
const CUP = 'p-602'; // 대회 방. 관리자 계정으로 들어온 사람에게만 서버가 boss를 준다
let fails = 0, ADMIN = false, adminKey = null, follow = null, cupV = null, spec = false, TV = false; // spec: 대회에서 다른 팀의 경기를 관전하는 중. TV: 이 창은 큰 화면용 중계 창(?tv=1)
const tvOn = () => TV && ADMIN, ctlOn = () => ADMIN && room === CUP && !TV, seeing = () => spec || ADMIN && room === CUP; // 중계 창, 조종 창(3D를 그리지 않는다), 대회 관전 화면
let ping = 0; // 서버에 보내고 답을 받기까지 걸린 시간(ms), 최근 값들의 평균
// 켜 두고 자리를 비운 창: 대기 화면에서 15분 동안 손을 안 대면 서버와 끊고 쉬다가, 손을 대면 다시 잇는다. 창 하나만 켜져 있어도 서버가 못 꺼져서 한 달 무료 시간(400시간)이 준다
let restT = 0, asleep = false; // restT: 이때까지는 손대는 중으로 본다
function loop() {
  clearTimeout(beatT); beatT = 0;
  if (!local && S?.ph === 'lobby' && room !== CUP && !seeking && performance.now() - restT > 900000) { hangUp(); asleep = true; return; }
  if (tut) tutTick(); if (LAB) labTick(); saga?.tick();
  const evs = outbox.splice(0), t0 = performance.now();
  call(room, myId, ADMIN ? { key: adminKey, q: lastSeq, tok: acct?.tok, cv: cupV?.v, tv: TV ? 1 : undefined } : { ...(room === CUP && { tok: acct?.tok, cv: cupV?.v }), x: Math.round(me.x), y: Math.round(me.y), a: +yaw.toFixed(2), z: Math.round(me.z - (me.fall || 0)), sp: me.sp, fn: me.fn, q: lastSeq, pg: Math.round(ping), c: me.cr ? 1 : 0, pi: Math.round(pitch * 50), hs: me.ammo * 16 + (aiming() ? 1 : 0) + (me.rl > 0 ? 2 : 0) + (me.knife ? 4 : 0) + (insT ? 8 : 0), w: me.w, gv: me.gn ?? 0 }, evs)
    .then(r => { const dt = performance.now() - t0; ping = ping ? ping * 0.8 + dt * 0.2 : dt; fails = 0; if (evs.some(e => e.t === 'bye')) return goOut(); if (r.gone) return nav('?q=0'); if (r.mv || r.wait) { if (r.mv) hangUp(); outbox.unshift(...evs); if (room !== 'main') updMove(); return loopIn(r.mv ? 200 : 500); } if (r.shut) { cupShut(); return loopIn(3000); } synced = !!sock; apply(r); updTick(r); if (!beatT && !quitting) loopIn(gs ? 250 : quick() ? Math.max(0, BEAT - dt) : idle() ? IDLE : 40); }) // Apps Script는 하루 사용량 제한이 있어 천천히 부른다
    .catch(() => { if (gs && ADMIN && !adminKey) return; redo(evs); missed(); });
  if (evs.some(e => e.t === 'bye')) quitting = true; else if (quick()) loopIn(BEAT);
}
// 업데이트 알림: 서버가 바뀌는 동안(updMove), 라운드가 끝나 새 화면으로 바꿀 때와 남을 기다릴 때(updTick), 다 바뀐 뒤 한 번(updDone)
let updOff = 0, moved = false;
function updSay(big, small, ms) { $('upd').replaceChildren(tag('b', '', big), tag('span', '', small)); $('upd').hidden = false; clearTimeout(updOff); if (ms) updOff = setTimeout(() => { $('upd').hidden = true; }, ms); }
function updMove() { moved = true; updSay('업데이트하는 중', '경기를 새 서버로 옮기고 있습니다. 점수와 총은 그대로입니다.'); }
const updDone = small => updSay('업데이트됐습니다', small, 6000);
function updTick(r) { // 서버 답이 올 때마다
  if (r.v && r.v !== VER && room !== 'main') moved = true; // 옛 서버의 인사 없이 끊겼다가 새 서버에 이어졌다
  if (r.up) { // 서버가 준비 시간을 멈춰 두고 옛 화면이 바뀌기를 기다린다. up: 아직 안 돌아온 사람 수
    moved = true; if (newVer !== VER && !ADMIN && !TV) try { if (sessionStorage.getItem('upv') !== newVer) { sessionStorage.setItem('upv', newVer); sessionStorage.setItem('upd', '1'); return location.reload(); } } catch {}
    return updSay('업데이트하는 중', `다른 사람 ${r.up}명이 돌아오면 라운드를 시작합니다.`);
  }
  if (moved) { moved = false; updDone(newVer === VER || r.ph === 'lobby' ? '하던 경기를 이어서 합니다.' : '이 라운드가 끝나면 새 화면으로 바뀝니다.'); }
}
let qkAt = null; // 총 릴레이에서 지금 몇 번째 총인가
function apply(r) {
  if (r.err) { adminKey = null; $('akey').hidden = false; $('actl').hidden = true; $('aerr').textContent = r.err; throw 0; } // 암호가 틀리면 다시 입력
  if (r.v) newVer = r.v;
  if (room === CUP) { if (!!r.boss !== ADMIN) { ADMIN = !!r.boss; lastSig = ''; $('admin').style.display = ctlOn() ? 'block' : 'none'; $('actl').hidden = !ADMIN; } if (r.cup && r.cup !== 1) { cupV = r.cup; lastSig = ''; } r.cup = cupV; }
  if (r.map !== curMap) buildMap(r.map);
  if ((!S || r.id !== myId) && !ADMIN) { sendSkins(); sendName(); } // 새로 들어왔거나 서버가 나를 잊었으면 이름과 끼운 스킨을 다시 알린다
  if (r.nw != null && r.nw !== socN) { socN = r.nw; social().then(callPal); loadQuest(); loadPass(); } // 친구 요청, 초대, 클랜 소식이 왔다
  if (r.won) setWon(r.won);
  if (r.co != null && acct) gotBag({ c: r.co });
  S = r; myId = r.id; me.fn = r.fn; lastSeq = r.seq; leftAt = performance.now();
  if (r.tn == null) ride.at = null; else if (ride.at == null || Math.abs(leftAt - r.tn - ride.at) > 80) ride.at = leftAt - r.tn; // 열차 시계는 서버를 따른다. 조금 어긋난 것은 두어 떨리지 않게 한다
  if (r.pm) { palmH.on = r.pm[0]; const to = r.pm[1] && leftAt + r.pm[1]; if (!to || Math.abs(to - palmH.at) > 80) palmH.at = to; palmH.ok = leftAt + r.pm[2]; }
  if (r.bl) { ballC.i = r.bl[0]; ballC.to = r.bl[1]; const to = r.bl[2] && leftAt + r.bl[2]; if (!to || Math.abs(to - ballC.at) > 80) ballC.at = to; ballC.ok = leftAt + r.bl[3]; }
  gvC.on = r.gv?.[0] || 0; const gvTo = r.gv ? leftAt + r.gv[1] : 0; if (!gvTo || Math.abs(gvTo - gvC.at) > 80) gvC.at = gvTo;
  bigH.i = r.hd?.[0] ?? null; if (r.hd) { const to = leftAt + r.hd[1]; if (Math.abs(to - bigH.at) > 80) bigH.at = to; bigH.ok = leftAt + r.hd[2]; }
  if (wallKey() !== doorKey) applyDoors(); lvSee();
  const now = performance.now();
  // 서버에 반영된 방벽의 예측 복제본을 지워 중복 렌더링과 파괴 뒤 잔상을 막는다.
  for (let i=extra.length-1; i>=0; i--) {
    const rect = extra[i].r;
    if (rect && S.br.some(b => !b[6] && rect.every((n,k)=>b[k]===n))) extra.splice(i,1);
  }
  const seen = new Set();
  S.roster = r.pl.map(([id, n, t, c, x, y, a, hp, al, k, d, w, cr, u, ar, z, pg, cz, as, fl, sk, cd, tt, ok, tg, tl, rq, pi, hs, kk, sk3]) => ({ id, n: tg ? `[${tg}] ${n}` : n, tg, tl, lg: tg !== 0, t, c, x, y, a, hp, al, k, d, w, cr, u, ar, z, pg, cz, as, fl, sk, cd, tt, ok, rq, pi, hs, kk, sk3 }));
  if (r.fix) { me.x = r.fix[0]; me.y = r.fix[1]; me.rope = null; if (M.boxes && r.fix[2] != null) { me.z = r.fix[2]; me.vz = 0; } } // 서버가 이동을 받아들이지 않음: 서버가 아는 자리로 돌아간다
  S.my = S.roster.find(o => o.id === myId); if (wonNew) showWon();
  { const owe = S.kit?.owe || 0; if (!S.kit?.buffs.includes('debt')) me.debtAt = me.owe = 0; else { me.debtAt ||= now; if (owe > me.owe) { me.oweT = now; play('zowe', .7, 0, { rate: 1 + Math.min(1, owe / 120) * .5 }); } me.owe = owe; } } // 제로의 밀린 3초
  for (const [k, ms] of [['knl', 2000], ['fgt', 4000]]) { const on = S.my?.al && S.kit?.buffs.includes(k) && !(k === 'knl' && downed4(myId)); if (!on) me[k + 'At'] = 0; else if (!me[k + 'At'] || now - me[k + 'At'] > ms + 300) { me[k + 'At'] = now; if (k === 'knl') { play('okneel', 1); shake = Math.max(shake, .5); } } } // 오르도에게 걸린 때
  if (S.my && S.my.k > (me.lastK ?? S.my.k) && !inBs() && !(inPr() && S.my.k - me.lastK < 3)) { killT = now; me.got = S.my.k - (me.lastK ?? 0); me.ks = (me.ks || 0) + 1; play('kill', 0.9, 0, { rate: 2 ** ([0, 2, 4, 7, 12][Math.min(4, me.ks - 1)] / 12) }); } // 처치 확인
  if (S.my && S.my.k > (me.lastK ?? S.my.k) && me.overT > 0 && !inTag() && !inBs()) me.freeQ++; me.lastK = S.my ? S.my.k : 0; // 볼트의 과부하: 처치하면 돌진을 얻는다
  if (S.my && !S.my.al) Object.assign(me, NEWROUND);
  M.ref = me.z;
  for (const o of S.roster) {
    { const q0 = others.get(o.id); if (q0 && hitMark && hitMark.id === o.id && now - hitMark.t < 600 && o.hp < q0.hp) { dmgNum = { v: (dmgNum && now - dmgNum.t < 500 ? dmgNum.v : 0) + q0.hp - o.hp, head: hitMark.part === 'head', t: now }; q0.hp = o.hp; } } // 내가 맞힌 적의 체력이 실제로 준 만큼 숫자로 보여 준다
    if (o.id === myId || !o.al || o.t == null) continue;
    seen.add(o.id);
    const q = others.get(o.id) || { x: o.x, y: o.y, a: o.a };
    if (q.lt && now - q.lt > 30) { const mx = o.x - q.tx, my = o.y - q.ty, md = Math.hypot(mx, my); q.spd = (q.spd || 0) * 0.5 + md / (now - q.lt) * 500; if (md > 1) q.fwd = (mx * Math.cos(o.a) + my * Math.sin(o.a)) / md, q.side = (my * Math.cos(o.a) - mx * Math.sin(o.a)) / md; } // 초당 이동 거리(뛰는지 걷는지), 앞으로 가는지 뒤로 가는지
    if (o.hp < (q.hp0 ?? o.hp)) q.hitT = now; q.hp0 = o.hp; if (q.w !== o.w) q.n2 = 0; // 맞으면 움찔, 총이 바뀌면 탄 수 처음부터
    if (q.fl >>> 0 >= 1024) kitBreak(q, o.fl || 0);
    if (o.hs & 2 && !(q.hs & 2)) { q.rlT = now; q.rlMs = WEAPONS[o.w].rl * 1000; } else if (o.hs != null && !(o.hs & 2) && q.hs & 2) q.rlT = 0; // 같은 편과 관전자는 장전을 어림하지 않고 받은 대로 본다
    if (o.id === eyeId && o.hs & 8 && !(q.hs & 8)) insT = now;
    if (Math.hypot(o.x - q.x, o.y - q.y) > 260) { q.x = o.x; q.y = o.y; } // 순간이동과 새 라운드는 미끄러지지 않고 바로 옮긴다
    if (o.sk3) { if (S.ph === 'prep') q.cd = null; else o.sk3.forEach((n, i) => { if (q.sk3 && n < q.sk3[i]) (q.cd ||= [0, 0, 0])[i] = now + CHARS[o.c].ab['QEC'[i]][1] * 1000; }); q.sk3 = o.sk3; } // 관전: 스킬을 쓴 때부터 재사용 시간을 센다
    watchSample(q, o, now);
    q.lt = now; q.k = o.k; q.kk = o.kk; q.hs = o.hs; q.knife = o.hs != null ? !!(o.hs & 4) : o.kk != null; /* 상대는 탄약(hs) 없이 칼만 온다 */ q.tpi = (o.pi || 0) / 50;
    Object.assign(q, { tx: o.x, ty: o.y, ta: o.a, z: M.boxes || M.guns ? q.z ?? o.z : o.z, tz: o.z, cz: o.cz, hp: o.hp, t: o.t, n: o.n, c: o.c, w: o.w, sk: o.sk, rq: o.rq, fl: o.fl || 0, bot: o.cd === -1, mon: monOf(o.id), id: o.id }); others.set(o.id, q);
  }
  for (const id of others.keys()) if (!seen.has(id)) others.delete(id);
  if (r.pln) planGot(r.pln); if (r.dc) prGot(r.dc);
  if (S.my && r.sp !== me.sp) { // 새 라운드: 서버가 정한 시작 위치로
    me.bag = {}; me.gn = r.gn[0];
    Object.assign(me, { x: S.my.x, y: S.my.y, sp: r.sp, w: S.my.w, ammo: WEAPONS[S.my.w].mag, rl: 0, fire: 0, cds: { Q: 0, E: 0, C: 0 }, dashT: 0, speedT: 0, rapidT: 0, aimT: 0, slowT: 0, blindT: 0, armT: 0, z: 0, vz: 0, prog: 0, done: false, knife: false });
    Object.assign(me, NEWROUND); me.ks = me.ndl = 0; shopQ = false; links.length = 0; holes.clear(); scorches.length = 0;
    yaw = S.my.a; pitch = 0;
  }
  if (r.ev?.length && !ctlOn()) saveMoments(r.ev);
  if (!ctlOn()) for (const e of r.ev) { M.ref = e.z ?? 0; // 다른 사람이 일으킨 일: 궤적, 파동, 그리고 나에게 걸리는 섬광과 둔화
    { const by = e.by != null && others.get(e.by); // 그 사람의 몸짓: 쏘면 반동(탄창을 다 쓰면 장전), 그 밖의 일은 스킬을 쓰는 손짓
      if (by && e.t === 'shot') { if (e.by === eyeId) { kick = 1; shotAt = now; shotN++; insT = 0; } if (now - (by.shotT || 0) > 40) { by.shotT = now; by.n2 = (by.n2 || 0) + 1; const wp = WEAPONS[by.w]; if (wp && by.hs == null && by.n2 >= wp.mag) { by.n2 = 0; by.rlT = now + 120; by.rlMs = wp.rl * 1000; } } }
      else if (by && e.t === 'slash') { by.slashT = now; if (e.by === eyeId) { kick = 2.5; slashAt = now; slashN++; insT = 0; } }
      else if (by && !['say', 'mark', 'door', 'tp', 'work', 'gtx'].includes(e.t)) { by.castT = now; castAt(by, now); } }
    if (e.t === 'slash') continue;
    if (e.t === 'bsx') { bossSeen(e.v, now); continue; } if (e.t === 'warn' && e.v[4] === 'rock') bsRocks.push({ x: e.v[0], y: e.v[1], end: now + e.v[3] * 1000 });
    if (e.t === 'gtx') { gtSeen(e.v, now); continue; }
    if (e.t === 'mix') { mixSeen(e.v, now); continue; } if (MIX_LATE.includes(e.t)) { mixLate(e, now); continue; } // 스킬 합체
    if (e.t === 'kit') { kitSeen(e.v, now, e.c); continue; }
    if (['hung', 'thaw', 'owe', 'swp'].includes(e.t)) { zeroSeen(e, now); continue; }
    if (['lace', 'knock', 'seen'].includes(e.t)) { haruSeen(e, now); continue; }
    if (e.t === 'yank') { yankSeen(e.v, now); continue; } if (['dome', 'wake', 'crumble'].includes(e.t)) { ordoSeen(e, now); continue; }
    if (['parry', 'slit', 'dash', 'sheath'].includes(e.t)) { danSeen(e, now); continue; } if (e.t === 'unmask' || e.t === 'shade') { geumeumSeen(e, now); continue; } if (e.t === 'moon' || e.t === 'sling') { kaelSeen(e, now); continue; } if (['weigh', 'breach', 'penal', 'court', 'verdict'].includes(e.t)) { justiaSeen(e, now); continue; } if (e.t === 'beat' || e.t === 'sweep') { tempoSeen(e, now); continue; } if (e.t === 'gate') { ieumSeen(e, now); continue; } if (e.t === 'doll' || e.t === 'bell') { voltoSeen(e, now); continue; } if (NEW1_EV.includes(e.t)) { new1Seen(e, now); continue; } if (NEW2_EV.includes(e.t)) { new2Seen(e, now); continue; } if (NEW3_EV.includes(e.t)) { new3Seen(e, now); continue; } if (NEW4_EV.includes(e.t)) { new4Seen(e, now); continue; }
    if (['loot', 'slip', 'clip', 'bait'].includes(e.t)) { corvinSeen(e, now); continue; }
    if (e.t === 'float') { buoySeen(e); continue; } if (['tun', 'hole', 'roll'].includes(e.t)) { simjiSeen(e, now); continue; }
    if (e.t === 'kfx') { const s = SKINS[e.v[2] - 1]; if (s?.t) { // 일반 등급은 무늬뿐
      fx.push({ v: ['kfx', ...e.v], t: now }); const n0 = s.snd || [520 + e.v[2] * 30, 780 + e.v[2] * 30, 'triangle'], p = { x: e.v[0], y: e.v[1] }, v = Math.max(0, 1 - dist(me, p) / 900); if (s.t === 5) cry(e.v[2], .35 * v, panOf(p)); for (let i = 0; i < 1 + Math.min(3, s.t); i++) chime(n0[0] * (1 + i * .3), (.35 + s.t * .08) * v, panOf(p), i * .07); } continue; } // 스킨 처치 효과
    if (e.t === 'fin') { startFin(e.v); continue; } // 막킬
    if (e.t === 'last') { if (!tut && !SAGA) lastQ = { v: e.v, t: now }; continue; } // 결승점
    if (e.t === 'best') { if (!tut && !SAGA) bestQ = { v: e.v, t: now }; continue; } // 라운드 최고 선수
    if (e.t === 'feat') { if (!tut && !SAGA) { featQ = { v: e.v, t: now }; $('spree').className = ''; } continue; } // 에이스, 클러치
    if (e.t === 'bounty') { if (e.v[0] === myId) { prize = { v: e.v[1], t: now }; [784, 1175].forEach((f, i) => chime(f, .7, 0, i * .09)); } continue; } // 내가 현상금을 받았다
    if (e.t === 'spree') { if (!tut && !SAGA && !LAB && !inBs() && !inPr()) spreeShow(e.v, now); continue; } // 첫 킬, 연속 킬, 복수
    if (e.t === 'rally') { if (!tut && !SAGA) rally = { v: e.v, t: now, at: 0 }; continue; } // 역전 불꽃
    if (e.t === 'work') { workSound(e.by, e.v); continue; }
    if (e.t === 'mark') { showMark(e.v[0], e.v[1]); continue; }
    if (e.t === 'decoy') { decoys.push({ x: e.v[0], y: e.v[1], a: e.v[2], team: e.v[3], c: e.v[4], t: now, id: 'd' + e.v[5] }); continue; }
    if (e.t === 'dpop') { popDecoy('d' + e.v[0]); continue; }
    if (e.t === 'dmove') { const d = decoys.find(d => d.id === 'd' + e.v[0]); if (d) { d.x = e.v[1]; d.y = e.v[2]; d.z = M.ref; d.a += Math.PI; } continue; }
    if (e.t === 'gave') { note(`${e.v[0]} 님이 ${e.v[1]} 님에게 ${WEAPONS[e.v[2]].name} 사 줌`); play('radio', 0.9); continue; }
    if (e.t === 'say') { note(e.v[0] + ': ' + SAYS[e.v[1]]); play('radio', 0.9); continue; }
    if (e.t === 'gun') { const g = M.guns?.[e.v[0]]; if (!g) continue; ride.gun[e.v[0]] = now; if (e.v[1] === myId) { me.fly = { u: 0, a: [e.v[2], e.v[3], g[2], g[3]] }; me.rope = null; me.vz = 0; kick = 2; } // 인간 대포가 사람을 쏘았다
      if (M.hang) { at('well', { x: g[0], y: g[1] }, 1300); emit('glow', 40, { x: g[0], y: g[1], h: 8, r: 34, up: [160, 420], life: [.7, 1.3], s: [9, 3], c: ['#d9ccff', '#ffffff', '#b9a2ff'], w: .3 }); continue; } // 거꾸로 샘
      if (M.pit) { at('match', { x: g[0], y: g[1] }, 1500); at('spout', { x: g[0], y: g[1] }, 900, .5); emit('glow', 26, { x: g[0], y: g[1], h: 20, r: 22, v: 60, up: [120, 300], life: [.8, 1.6], s: [4, 2], c: ['#ffd08a', '#fff0c8'] }); continue; } // 등불 열기구
      if (M.sea) { at('spout', { x: g[0], y: g[1] }, 1500); emit('puff', 26, { x: g[0], y: g[1], h: 30, hr: 60, r: 16, v: 60, up: [160, 420], life: [.7, 1.5], s: [10, 40], c: ['#f2fffa', '#b8f2e0'], a: .55 }); emit('glow', 30, { x: g[0], y: g[1], h: 40, r: 14, v: 130, up: [240, 520], life: [.8, 1.5], s: [4, 2], c: ['#d8fff0', '#a8ffe0'], g: 520 }); continue; } // 숨구멍
      at('cannon', { x: g[0], y: g[1] }, 1500); const c = Math.atan2(g[3] - g[1], g[2] - g[0]); emit('puff', 18, { x: g[0] + Math.cos(c) * 50, y: g[1] + Math.sin(c) * 50, h: 70, hr: 14, r: 14, v: 90, up: [20, 90], life: [.6, 1.3], s: [10, 34], c: ['#f4ece2', '#d9cfc8'], a: .6 }); emit('shard', 26, { x: g[0] + Math.cos(c) * 50, y: g[1] + Math.sin(c) * 50, h: 76, r: 10, v: 170, up: [80, 240], life: [.8, 1.4], s: [3.4, 2.6], c: ['#e2677a', '#f0c65c', '#4fb0b0', '#fff1d6'], g: 320, spin: 9 }); continue; }
    if (e.t === 'door' && e.v[2]) { const [x, y, w, h] = M.hub[0]; at('carousel', { x: x + w / 2, y: y + h / 2 }, 1200); continue; } // 회전목마가 돌았다
    if (e.t === 'palm') { at('knock3', { x: e.v[0], y: e.v[1] }, 2600); at('palmopen', lampPos(M.palm), 2000); note('누군가 우물을 두드렸습니다. 황제의 왼손이 펴집니다'); continue; } // 똑똑똑
    if (e.t === 'ball') { const b = M.ball[e.v[0]]; at('bigroll', { x: b[0], y: b[1] }, 1800); note(`큰 공이 거점 ${e.v[1] > e.v[0] ? 'B' : 'A'} 쪽으로 굴러갑니다`); continue; }
    if (e.t === 'gv') { if (e.v[0]) { play('gravup', .9); shake = Math.max(shake, .5); } else for (const b of M.brk) at('collapse', { x: b[0] + b[2] / 2, y: b[1] + b[3] / 2 }, 900); }
    if (e.t === 'gourd') { const g = M.gourd[e.v[0]], p = { x: g[0], y: g[1] }, end = !e.v[1]; at(end ? 'gourdpop' : 'gourdhit', p, end ? 2200 : 1100); if (end) note('박이 터졌습니다! 색종이가 시야를 가립니다'); for (const c of ['#ff7a1f', '#19d3e6']) emit('shard', end ? 40 : 4, { ...p, h: GOURD_H, r: 8, v: end ? 150 : 60, up: end ? [30, 170] : [-10, 40], life: end ? [1.4, 2.8] : [.5, .9], s: [4, 3.2], c: [c, c, '#fff6df'], g: 150, spin: 9, w: 1 }); continue; } // 두 반의 색종이를 똑같이
    if (e.t === 'lamp') { const p = lampPos(M.lamps[e.v[0]]); at(e.v[1] ? 'shard' : 'match', p, 1300); note(`${M.lamps[e.v[0]][4]} 등불이 ${e.v[1] ? '꺼졌습니다' : '켜졌습니다'}`); emit(e.v[1] ? 'shard' : 'glow', 16, { ...p, h: LAMP_H, r: 6, v: 90, up: [10, 90], life: [.4, .9], s: [3.4, 2], c: e.v[1] ? ['#ffe2a8', '#dfe9ff'] : ['#ffcf7a', '#fff0c8'], g: e.v[1] ? 480 : 0, spin: 8 }); continue; }
    if (e.t === 'wind') { at('wind', { x: e.v[0], y: e.v[1] }, 1000); continue; } // 태엽을 감았다
    if (e.t === 'door') { const d = M.doors && M.doors[e.v[0]]; if (d) { if (!e.v[1] && M.snap?.includes(e.v[0])) at('snapdoor', { x: d[0], y: d[1] }, 1000); at('door', { x: d[0], y: d[1] }, 1200, 1, { rate: e.v[1] ? 0.94 : 1.06 }); } continue; }
    if (e.t === 'tp') { for (const k of [0, 2]) { fx.push({ v: ['ping', e.v[k], e.v[k + 1], 70], t: now, c: others.get(e.by)?.c || 'veil' }); } continue; } // 통로를 쓰면 양쪽에서 소리가 난다
    if (e.t === 'dark') { if (S.my && S.my.al && e.v.includes(myId)) me.darkT = 2; continue; } // 베일의 암전
    if (e.t === 'flip') { puppet(e.v, now); continue; }
    if (e.t === 'fstep') { fakeSteps({ x: e.v[0], y: e.v[1], z: e.z }); continue; }
    if (e.t === 'ping' && e.v[3] === 1) { const d = drones.get(e.by); drones.set(e.by, { x: e.v[0], y: e.v[1], px: d && now - d.t < 900 ? d.x : e.v[0], py: d && now - d.t < 900 ? d.y : e.v[1], z: e.z, t: now }); } // 다른 사람의 정찰 드론: 훑은 자리 사이를 날아가게 그린다
    if (e.t === 'link') { links.push({ a: e.v[0], b: e.v[1], until: now + e.v[2] * 1000, k: e.v[3] }); continue; }
    if (e.t === 'chain') { fx.push({ v: ['sil', e.v[0], e.v[1], 130], t: now }); for (let k = 2; k + 1 < e.v.length; k += 2) fx.push({ v: ['bolt', e.v[k - 2], e.v[k - 1], e.v[k], e.v[k + 1]], t: now }); at('chain', { x: e.v[0], y: e.v[1] }); continue; } // 연쇄 번개: 튄 자리끼리 빛줄기로 잇는다
    if (e.t === 'flash' || e.t === 'slowp') {
      const [x, y, team] = e.v, hitMe = S.my && S.my.al && S.my.t !== team;
      if (e.t === 'flash') { // 섬광탄은 떨어진 자리에서 1초 뒤에 터진다. 그 순간 가깝고, 가려지지 않았고, 화면 안에 그 자리가 보여야 눈이 먼다 (돌아서면 피할 수 있다)
        const by = others.get(e.by), c = by?.c; fx.push({ v: ['fuse', x, y], t: now, c }); if (by) fx.push({ z0: by.z, v: ['toss', by.x, by.y, x, y, e.v[3], e.v[4]], t: now, c });
        setTimeout(() => {
          fx.push({ z: e.z, v: ['flash', x, y, 500], t: performance.now(), c });
          blindIf(x, y, e.z); // 섬광은 편을 가리지 않는다 (팀원도 맞음)
        }, 1000);
        continue;
      }
      if (e.t === 'slowp' && hitMe && onIt(x, y, 220, e.z)) me.slowT = 3;
      fx.push({ v: [e.t, x, y, 220], t: now });
      const by = others.get(e.by); if (by && dist(by, { x, y }) > 40) fx.push({ z0: by.z, v: ['toss', by.x, by.y, x, y], t: now, c: by.c });
    } else {
      if (e.t === 'shot' && traceless(e.by)) continue; // 반타의 흔적 없는 총
      fx.push({ v: [e.t, ...e.v], t: now, c: others.get(e.by)?.c, by: e.by, k: e.t === 'shot' ? others.get(e.by)?.sk : 0 }); if (e.t === 'shot') gateTrail(e.v, others.get(e.by)?.sk, now);
      if (e.t === 'shot' && now - lastGun > 40) { lastGun = now; const plm = feathered(e.by), from = plm ? { x: plm[0], y: plm[1] } : { x: e.v[0], y: e.v[1] }, o = others.get(e.by), hush = WEAPONS[o?.w]?.hush, mute = muted(from); if (!mute) gunSound(dist(me, from) * (hush ? 2.6 : 1), o && o.w, panOf(from), o && o.sk, o?.rq); if (o && S.my && o.t !== S.my.t && !hush && !mute) lastShot = { ...from, t: now }; if (plm) emit('star', 3, { ...from, h: 26, r: 4, life: [.06, .12], s: [24, 8], c: ['#ffffff', '#ff3b46'] }); else flySound(e.v, o && S.my && o.t !== S.my.t); } // 산탄은 한 번만
    }
  }
  M.ref = me.z;
  if (S.my && r.gn[0] !== (me.gn ?? 0)) { // 서버가 총을 바꿨다: 샀거나, 잃었거나, 주웠을 때. 주운 총에는 남아 있던 탄 그대로
    const [v, m, w, floor] = r.gn; me.gn = v; keepGun(); if (w) me.bag[w] = [Math.min(WEAPONS[w].mag, m ?? 99), 0];
    for (const k in me.bag) if (!haveGun(k)) delete me.bag[k];
    if (S.my.w !== me.w || w === me.w) drawGun(S.my.w); if (floor) play('pickup', 0.9);
  } else if (S.my && S.my.w !== me.w) { if (S.g2?.[0] === me.w) flipMine(); else drawGun(S.my.w); } // 바꿔 들었다는 신호가 아직 서버에 닿지 않았다
  if (lastBlade()) me.knife = true; else if (S.qk?.k === 'gg' && S.my?.al && qkAt !== S.qk.st[myId]) me.knife = false; // 총이 바뀌면 새 총을 든다
  if (S.qk?.k === 'gg' && S.my) { const n = S.qk.st[myId]; if (n > (qkAt ?? n)) play('pickup', 0.9); qkAt = n; } else qkAt = null;
  if(r.kit && S.my?.al){
    if(r.kit.lift && r.kit.lift!==me.lift)me.vz=245;
    if(r.kit.supply && r.kit.supply!==me.supply){me.ammo=WEAPONS[me.w].mag;me.rl=0;}
    me.supply=r.kit.supply;me.lift=r.kit.lift;
    if(r.kit.blind)me.blindT=Math.max(.68,me.blindT||0);
  }
  if (!ctlOn()) worldSound(now);
  document.body.classList.toggle('car', S.ph === 'live' && !!S.car && S.car === myId);
  phWas = S.ph; devWas = S.dev || devWas;
  if (r.rw) { earn(...r.rw); if (recGid !== r.rw[0]) { recGid = r.rw[0]; setTimeout(loadRec, 2000); } } // 경기가 끝나면 쌓인 전적을 다시 받는다
  cardTick(now); countTick(r, now); shopUI(); seekTick();
  if (S.my && S.my.hp < lastHp && !(inPr() && S.my.t)) { hurt = 1; play(S.my.ar < lastAr ? 'armor' : 'hurt', 0.95, 0, { rate: jit() }); if (lastShot && now - lastShot.t < 500) hitDir = { a: Math.atan2(lastShot.y - me.y, lastShot.x - me.x), t: now }; } // 맞으면 둔탁한 소리와 쏜 방향 표시
  if (S.my && S.my.al && lastHp > 0 && S.my.hp >= lastHp + 15 && playing()) healed = 1; // 치유를 받음
  lastHp = S.my ? S.my.hp : 100; lastAr = S.my ? S.my.ar : 0;
  lobbyUI();
}
const inCone = q => { const off = Math.atan2(q.y - me.y, q.x - me.x) - yaw; return dist(me, q) < 900 && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.3; }; // 아크의 벽 투시 범위
const revealed = q => S.my && q.t !== S.my.t && !hushed(q, q.fl) && (S.rv.some(([x, y, r, team]) => team === S.my.t && Math.hypot(q.x - x, q.y - y) < r) || (me.xrayT > 0 && S.my.al && inCone(q))); // 우리 팀 탐지에 걸린 적
// 적은 우리 팀 누군가의 시야에 있거나 탐지됐을 때만 보인다
function visible(q) {
  if (q.fl & FL.dive) return false; // 숨비의 잠수: 물거품만 보인다(sumbiFrame)
  if (!S.my || S.my.t == null || q.t === S.my.t) return true; if (q.mon === 4) return false; // 물건으로 숨은 사람은 지도에도 안 뜬다
  if (q.z > 100 && M.guns) return true; // 대포로 날아가는 사람은 지붕 위로 누구에게나 보인다
  if (q.covered) return false; const thru = gatesOn().length && !(q.fl & FL.inv) && gateSpied(q); if (thru) return true; // 이음의 문 너머로 보인다
  if (q.detected) return true;
  if (q.fl & FL.inv) return S.my.al && dist(me, q) < 150 && !blocked(me, q); // 투명한 베일은 코앞에서만 보인다
  const far = S.lv?.[3] === 2 && LIVESEE[S.lv[1]] || 1300; if (S.my.al && dist(me, q) < Math.min(far, farOf(me, q)) && !hid(me, q)) return true; // 정전과 날씨 속에서는 가까이만 보인다
  for (const m of others.values()) if (m.t === S.my.t && dist(m, q) < Math.min(far, farOf(m, q)) && !hid(m, q)) return true;
  return false;
}

