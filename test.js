// 규칙 점검: node test.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const sb = vm.createContext({ Math, JSON, Date, String, isFinite });
vm.runInContext(fs.readFileSync(path.join(__dirname, 'rules.js'), 'utf8'), sb);
{ // rules.js의 맨 바깥 var는 이름이 겹치면 뒤의 값이 앞의 것을 몰래 덮는다 (반타의 유리가 놀이공원 거울을 한 발짜리로 만들었다)
  const seen = {}; for (const [, line] of fs.readFileSync(path.join(__dirname, 'rules.js'), 'utf8').matchAll(/^var (.*)/gm)) for (const [, k] of line.replace(/\/\/ .*/, '').matchAll(/(?:^|, )([A-Z][A-Z0-9_]*) = /g)) { assert(!seen[k], '겹친 이름 ' + k); seen[k] = 1; }
}
const html = require('./page')();
{ const src = fs.readdirSync(path.join(__dirname, 'src')).sort(), used = [...fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8').matchAll(/^(?:\/\/|\/\*)@ (\S+)/gm)].map(m => m[1]).sort(); // 나눈 파일: 빠지거나 두 번 들어가면 안 된다
  assert.deepStrictEqual(used, src, 'src의 파일과 index.html의 //@ 줄이 서로 다르다'); }
assert(!/\bunder\(\w*(myId|\.id)\b/.test(html), 'under는 총 쥐는 손을 만드는 함수라 늘 참이다. 땅굴 속인지는 burrowed로 본다(2026-12-29 점프가 막혔던 까닭)');
assert(/if \(!S\) \{ if \(lobbyOpen\) armoryFrame\(\); return; \}/.test(html), '서버의 답이 오기 전에도 무기고의 총이 보여야 한다(2026-12-31)');
{
  const S = { rd:1, map:'test', my:{t:0, c:'sona'} }, q = {}, data = new Map();
  const ctx = vm.createContext({ S, myId:'me', acct:{id:'one'}, tut:null, SAGA:false, LAB:false, ADMIN:false, TV:false,
    mixN:(a,b,f)=>a+(b-a)*f, store:(k,v)=>v === undefined ? data.get(k) : data.set(k,v) });
  vm.runInContext(html.slice(html.indexOf('function watchSample('), html.indexOf('function watchCam(')),ctx);
  const sample = (x,t,a) => ctx.watchSample(q,{x,y:0,z:x/2,pi:x,cz:x>0,a},t);
  sample(0,0,3.1); sample(20,100,-3.1);
  ctx.watchPose(q,50+q.views.delay);
  assert(Math.abs(q.va-Math.PI)<.001 && q.x===10 && q.z===5 && q.eyeCrouch===.5 && q.pi===.2);
  ctx.watchPose(q,900); assert.equal(q.x,20);
  sample(40,1000,1); assert.equal(q.views.count,1);
  sample(400,1050,2); assert.equal(q.views.count,1);
  for (let i=1;i<=12;i++) sample(400+i,1050+i*50,2);
  ctx.watchPose(q,1625+q.views.delay); assert.equal(q.x,411.5);
  { // 남의 걸음: 초당 200으로 걷는 사람이 받은 자리보다 0.12초 안쪽으로만 늦고, 멈추면 그 자리에 선다
    const q = {x:0,y:0}; let t = 0, x = 0, far = 0; for (let n = 0; n < 240; n++, t += 1000/60) { if (n % 4 === 0) ctx.watchSample(q, {x: x = Math.min(t, 2000) * .2, y:0, z:0, a:0}, t); ctx.walkOn(q, t, 1/60); if (t > 500 && t < 2000) far = Math.max(far, t * .2 - q.x); }
    assert(far > 5 && far < 28, '남이 늦게 보임 ' + far); assert(Math.abs(q.x - 400) < .01); }
  S.rd++; sample(410,1700,0); assert.equal(q.views.count,1);
  vm.runInContext(html.slice(html.indexOf('const profileKey ='),html.indexOf('function drawMoments(')),ctx);
  ctx.saveMoments([{t:'best',v:['other',3,300]}]); assert.equal(data.size,0);
  for (let i=1;i<=24;i++) ctx.saveMoments([{t:'spree',v:['me',i,'']}]);
  const rows=ctx.recentMoments(); assert.equal(rows.length,20); assert.equal(rows[0].title,'24연속 킬');
  ctx.acct.id='two'; assert.equal(ctx.recentMoments().length,0);
  ctx.LAB=true; ctx.saveMoments([{t:'feat',v:['me',1,5]}]); assert.equal(ctx.recentMoments().length,0);
  ctx.LAB=false; ctx.saveMoments([{t:'feat',v:['me',2,3,3]},{t:'last',v:['me','other']}]);
  assert.equal(ctx.recentMoments()[0].title,'클러치 · 1 대 3 · 결승 처치');
  console.log('관전 보간과 계정별 하이라이트 점검 통과');
}

const MAPS = new Function(html.slice(html.indexOf('// MAPS-BEGIN'), html.indexOf('// MAPS-END')) + '; return MAPS;')();
for (const m of Object.values(MAPS)) m.from = 0; // 시즌 맵도 열린 것으로 보고 점검한다
const src = html.slice(html.indexOf('// MAPS-BEGIN'), html.indexOf('// MAPS-END'));
assert(src.includes('v * 13 / 10')); const MAPS1 = new Function(src.replace('v * 13 / 10', 'v') + '; return MAPS;')(); // 키우기 전 크기의 맵
// 규칙 점검의 좌표는 키우기 전 크기로 적혀 있어서 그 맵으로 돌리고(규칙은 크기와 상관없다), 맵 점검과 봇 경기는 실제 크기로 돌린다
const real = Object.fromEntries(Object.keys(MAPS).map(id => [id, { atk: sb.MAPS[id].atk.slice(0, 2), def: sb.MAPS[id].def.slice(0, 2) }]));
const use = geo => { sb.GEO = geo; for (const k in sb.NAV) delete sb.NAV[k]; for (const id in geo) for (const side of ['atk', 'def']) { const v = geo === MAPS ? real[id][side] : geo[id][side]; sb.MAPS[id][side][0] = v[0]; sb.MAPS[id][side][1] = v[1]; } };
{ const make = sb.newRoom; sb.newRoom = () => Object.assign(make(), { calm: 1 }); sb.liveRoom = make; } // 무작위로 바뀌는 맵은 아래 "살아 있는 맵"에서 따로 본다
use(MAPS1);
{ // 빠른 모드: 난전과 총 릴레이 (규칙, 다시 태어나기, 승패, 다른 방에는 안 켜짐)
  const { step, newRoom, QK, RELAY } = sb, K = { key: '1234' }, warm = k => { // 학생 방: 사람 둘이 양 팀에, 방장이 모드를 고른다
    const s = newRoom(); s.free = true; let t = 1e6; const h = step(s, '', {}, [{ t: 'join', name: '방장' }, { t: 'acct', dev: 'd1' }], t).id, g = step(s, '', {}, [{ t: 'join', name: '손님' }, { t: 'acct', dev: 'd2' }], t).id;
    step(s, h, {}, [{ t: 'pick', team: 0, char: 'bolt' }], t); step(s, g, {}, [{ t: 'pick', team: 1, char: 'arc' }, { t: 'ok', on: 1 }, { t: 'mode', k }], t); assert(!s.md, '방장만 모드를 고른다');
    step(s, h, {}, [{ t: 'mode', k }, { t: 'start', map: 'depot' }], t); const r = { s, h, g, H: s.pl[h], G: s.pl[g], get t() { return t; }, go: (ms, a = [], b = []) => { let o; for (const end = t + ms; t < end;) { t = Math.min(end, t + 500); step(s, g, {}, b, t); o = step(s, h, {}, a, t); a = b = []; } return o; }, kill: (by, q, src = by.w) => { q.safe = 0; q.hp = 1; q.ar = 0; sb.hurt(s, by, q, 50, src, 'body', t); assert(!q.al); } };
    assert(s.qk?.k === k && s.ph === 'prep' && !s.H); return r; };
  { const r = warm('dm'), { s, H, G } = r; assert.deepStrictEqual([H.w, H.o[0], H.ar, H.dv, String(H.sk)], ['rifle', 'pistol', 50, 0, '1,1,1']);
    r.go(500, [{ t: 'buy', w: 'sniper' }, { t: 'buy', w: 'magnum' }, { t: 'buy', w: 'vest2' }]); assert.deepStrictEqual([H.w, H.o[0], H.cr], ['sniper', 'magnum', sb.START_CR], '총은 무료');
    r.go(sb.LINE + QK.PREP); assert.strictEqual(s.ph, 'live'); assert(s.end - r.t > QK.MS - 1000);
    r.go(500, [{ t: 'buy', w: 'smg' }, { t: 'drop' }, { t: 'ff' }]); assert.strictEqual(H.w, 'sniper', '싸우는 중에는 안 바뀐다'); assert(!s.dr.length && !H.ff);
    r.kill(H, G); assert.deepStrictEqual([String(s.sc), s.ph, G.rsp, s.dr.length], ['1,0', 'live', 0, 0]); const rs = G.rs || 0, far = () => Math.hypot(G.x - H.x, G.y - H.y);
    r.go(QK.WAIT + 1000); assert(G.al && G.rs === rs + 1 && G.hp === 100 && G.ar === 50 && G.w === 'rifle'); assert(far() > 400, '적 바로 옆에서 태어남 ' + far()); assert(!sb.inWall(s, G.x, G.y, 14, G.z));
    G.safe = r.t + 1000; sb.hurt(s, H, G, 50, 'rifle', 'body', r.t); assert.strictEqual(G.hp + G.ar, 150, '보호'); step(s, r.g, {}, [{ t: 'shot', x1: G.x, y1: G.y, x2: H.x, y2: H.y }], r.t); assert.strictEqual(G.safe, 0, '쏘면 보호가 풀린다');
    r.kill(G, H); r.go(QK.WAIT + 1000); assert.strictEqual(H.w, 'smg', '다음에 태어날 때 고른 총'); sb.hurt(s, null, H, 500, 'burn', 'body', H.safe + 1); assert.strictEqual(String(s.sc), '1,1', '혼자 쓰러지면 점수 없음');
    // 도중에 온 사람도 바로 태어난다
    const n = step(s, '', {}, [{ t: 'pick', team: 0, char: 'haze' }], r.t).id; for (let i = 0; i < 8; i++) step(s, n, {}, [], r.t + i), r.go(500); assert(s.pl[n].al && s.pl[n].w === 'rifle');
    s.end = r.t; r.go(500); assert(s.qk.ot && s.ph === 'live', '비기면 연장'); H.sn = G.sn = 9; r.kill(G, H.al ? H : s.pl[n]); r.go(500); assert.deepStrictEqual([s.ph, s.qk.w], ['end', 1]); r.go(4000); assert(s.ph === 'over', s.ph);
    assert.deepStrictEqual([s.win, G.rc[0], sb.tally(s).length, G.cnt.w, G.cnt.fb], [1, sb.WIN_CORE / 2, 0, 1, undefined], '코어 절반, 전적에는 안 넣음'); r.go(14000); assert.strictEqual(s.ph, 'lobby');
    step(s, r.h, {}, [{ t: 'mode', k: '' }, { t: 'ok', on: 1 }], r.t); step(s, r.g, {}, [{ t: 'ok', on: 1 }], r.t); step(s, n, {}, [{ t: 'ok', on: 1 }], r.t); step(s, r.h, {}, [{ t: 'start', map: 'depot' }], r.t); assert(s.ph === 'prep' && s.qk === null && Object.values(s.pl).some(p => p.dv) && H.w === 'pistol' && H.ar === 0, '다음 경기는 원래대로'); }
  { const r = warm('gg'), { s, H, G } = r; r.go(sb.LINE + QK.PREP + 500); assert.deepStrictEqual([H.w, H.ar, H.u, String(H.sk), s.orb.length], ['rifle', 0, 0, '0,0,0', 0]);
    for (let i = 0; i < RELAY.length - 1; i++) { assert.strictEqual(H.w, RELAY[i]); r.kill(H, G); assert.strictEqual(H.u, 0); r.go(QK.WAIT + 1000); assert(G.al); } assert.strictEqual(String(s.sc), '9,0');
    G.safe = 0; Object.assign(G, { x: H.x + 40, y: H.y, hp: 50 }); H.a = 0; r.go(1, [{ t: 'hit', target: r.g, part: 'head' }]); assert(G.al, '칼 차례에는 총이 안 나간다'); const o = r.go(500, [{ t: 'hit', target: r.g, melee: 1 }]); assert.deepStrictEqual([G.al, s.ph, s.qk.w, String(s.sc)], [false, 'end', 0, '10,0']); assert(/완주/.test(s.msg)); assert.strictEqual(o.qk.st[r.h], 10); }
  { const r = warm('gg'), { s } = r; r.go(sb.LINE + QK.PREP + 500); s.end = r.t; r.go(500); assert(s.qk.ot); r.go(QK.OT + 500); assert.deepStrictEqual([s.ph, s.qk.w], ['end', -1]); r.go(3000); assert.deepStrictEqual([s.ph, s.win, s.msg], ['over', -1, '무승부!']); assert.strictEqual(String(step(s, r.h, {}, [], r.t).rw.slice(1)), '0,0'); }
  { const r = warm('dm'), { s } = r; r.go(sb.LINE + QK.PREP + 500); r.go(500, [], [{ t: 'bye' }]); r.go(1000); assert.deepStrictEqual([s.ph, s.qk.w], ['end', 0], '상대가 모두 나가면 끝난다'); } // 끝없이 이어지지 않는다
  { // 거인 술래잡기: 편 바꾸기, 거인의 공격과 약점, 이기는 조건, 끝나고 원래대로
    const { GT } = sb, r = warm('gt'), { s, H, G } = r, all = () => Object.values(s.pl);
    assert(all().length === GT.MIN && all().every(p => p.t === 0 && p.al && p.w !== 'pistol' && p.ar === 0), '모두 사람으로 시작'); assert(new Set(all().map(p => p.x + ',' + p.y)).size === GT.MIN);
    r.go(sb.LINE + QK.PREP + 500); assert(s.ph === 'live' && s.qk.big == null); let o = r.go(1000); assert(o.qk.on > 0 && !Object.keys(o.qk.mn).length, '누가 거인인지는 나올 때까지 비밀');
    s.qk.was = Object.fromEntries(Object.keys(s.pl).filter(k => k !== r.h).map(k => [k, 1])); for (const k in s.pl) s.pl[k].bot = 0, s.pl[k].seen = 1e12; r.go(GT.HIDE); o = r.go(1);
    assert.deepStrictEqual([s.qk.big, H.mon, H.t, H.hp, o.qk.mn[r.h], o.qk.hp[1]], [r.h, 1, 1, s.qk.mx, 1, GT.HP[0] + 5 * GT.HP[1]]); assert(all().filter(p => p !== H).every(p => p.t === 0));
    const calm = () => { s.dl = []; H.kt = 0; H.kitCD = []; H.safe = G.safe = 0; }, move = (p, q, d, a) => Object.assign(p, { x: q.x + d, y: q.y, z: q.z, gz: q.gz, a, mb: null });
    calm(); move(G, H, 60, 0); H.a = 0; r.go(200, [{ t: 'claw' }]); assert(G.al, '거인은 팔을 들고 0.3초 뒤에 친다'); r.go(600); assert(!G.al && G.t === 0 && G.d === 1 && H.k === 2, '한 방에 잡는다');
    r.go(GT.TURN + 1000); assert(G.al && G.t === 1 && G.mon === 2 && G.hp === 100, '잡힌 사람은 작은 괴물이 된다'); const B = all().find(p => p.t === 0 && p !== G);
    r.go(1, [], [{ t: 'shot', x1: 0, y1: 0, x2: 9, y2: 9 }, { t: 'ult' }, { t: 'buy', w: 'sniper' }, { t: 'zone', x: G.x, y: G.y, kind: 'burn', r: 90, d: 5 }]); assert(!s.zn.length && G.w === 'pistol', '괴물은 총과 원래 스킬을 못 쓴다');
    const sn = G.sn; move(G, B, -40, 0); G.safe = B.safe = 0; G.kt = 0; G.a = 0; r.go(1, [], [{ t: 'claw' }, { t: 'claw' }]); r.go(300); assert.deepStrictEqual([B.hp, G.sn], [50, sn + 1], '작은 괴물은 50씩, 연달아 못 친다'); assert.strictEqual(G.hp, 100);
    calm(); move(B, H, 100, 0); B.hp = 100; H.a = Math.PI; r.go(1, [{ t: 'claw' }]); r.go(700); assert.strictEqual(B.hp, 100, '등 뒤는 안 맞는다'); calm(); move(B, H, 150, 0); r.go(1, [{ t: 'use', k: 1 }]); r.go(1000); assert(B.hp === 70 && B.tar > r.t, '땅 울리기'); H.kitCD = [0, r.t + 999]; r.go(1, [{ t: 'use', k: 1 }]); r.go(1000); assert.strictEqual(B.hp, 70, '재사용 시간');
    H.a = Math.PI; assert.strictEqual(sb.gtPart(H, B), 'head', '등의 핵'); H.a = 0; assert.strictEqual(sb.gtPart(H, B), 'body'); { const k = B.k; H.safe = 0; sb.hurt(s, B, H, 650, 'rifle', 'body', r.t); assert(B.k === k + 2 && H.hp === s.qk.mx - 650, '거인에게 준 피해 점수'); }
    const late = step(s, '', {}, [{ t: 'pick', team: 1, char: 'haze' }], r.t).id; s.pl[late].seen = 1e12; r.go(GT.BACK + 1500); assert(s.pl[late].mon === 2 && s.pl[late].al, '늦게 온 사람은 작은 괴물로');
    { const k = B.k; H.safe = 0; H.hp = 1; sb.hurt(s, B, H, 50, 'rifle', 'body', r.t); r.go(1); assert(s.ph === 'end' && /^사람 승리/.test(s.msg) && B.k === k + 6, s.msg); } r.go(GT.END + 500); assert(s.ph === 'prep' && s.qk.n === 2 && all().every(p => p.t === 0 && !p.mon && p.hp === 100) && G.w === 'rifle', '다음 판은 모두 사람');
    r.go(QK.PREP + GT.HIDE + 1500); assert(s.qk.big && s.qk.big !== r.h, '거인은 돌아가며'); for (const p of all()) if (!p.mon) { p.safe = 0; sb.hurt(s, s.pl[s.qk.big], p, 500, 'claw', 'body', r.t); } r.go(1); assert(/^괴물 승리/.test(s.msg));
    r.go(GT.END + 500 + QK.PREP + GT.HIDE + 1500); s.end = r.t; r.go(1); assert(/끝까지 버텼/.test(s.msg)); H.k = 99; H.sn = G.sn = 9; r.go(GT.END + 500); assert(s.ph === 'over' && H.t === 0 && s.win === 0 && all().filter(p => p.t === 0).length === 3 && /^1등 방장 \(99점\)/.test(s.msg), s.msg); assert.strictEqual(H.rc[0], sb.WIN_CORE / 2);
    r.go(14000); assert(s.ph === 'lobby' && H.t === 0 && G.t === 1 && s.pl[late].t === 1 && all().length === 3 && s.qk === null, '끝나면 고른 팀으로 돌아가고 채운 AI는 나간다'); }
  { // 물건 숨바꼭질: 변신, 눈을 가린 술래, 빗나간 총알의 값, 놀리기, 들키면 술래, 끝까지 숨기
    const { PR, GT } = sb, r = warm('pr'), { s, H, G } = r, all = () => Object.values(s.pl); let o = r.go(1);
    assert(all().length === GT.MIN && s.sc + '' === '5,1' && all().every(p => p.al && p.w === 'pistol' && !p.o && (p.t ? !p.mon : p.mon === 4 && p.pp < PR.N)), '한 명만 술래, 나머지는 물건'); assert(o.qk.n === 1 && Object.keys(o.qk.pp).length === 5);
    assert(s.qk.dc.length > 20 && s.qk.dc.every(d => !sb.inWall(s, d[0], d[1], 14, d[2])), '진짜 물건 ' + s.qk.dc.length); assert.strictEqual(step(s, r.h, { q: s.seq }, [], r.t).dc, undefined); assert.strictEqual(step(s, r.h, {}, [], r.t).dc.length, s.qk.dc.length, '막 들어온 화면에는 물건을 보낸다');
    for (const k in s.pl) s.pl[k].bot = 0, s.pl[k].seen = 1e12, Object.assign(s.pl[k], { t: 0, mon: 4, pp: 1, pa: 0 }); Object.assign(H, { t: 1, mon: 0, pp: null }); s.qk.was = { [r.h]: 1 };
    r.go(sb.LINE + QK.PREP + 500); o = r.go(1); assert(s.ph === 'live' && o.qk.on > 0); const shot = { t: 'shot', x1: 0, y1: 0, x2: 9, y2: 9 }, near = () => { Object.assign(G, { x: H.x + 60, y: H.y, z: H.z, gz: H.gz, safe: 0 }); H.a = 0; };
    r.go(1, [shot]); assert.strictEqual(H.hp, 100, '눈을 가린 동안에는 못 쏜다'); const k0 = G.k; r.go(1, [], [{ t: 'use', k: 1 }, { t: 'use', k: 0, n: 7 }]); assert(G.pp === 7 && G.k === k0, '고른 물건이 된다'); r.go(1, [], [{ t: 'use', k: 0, n: 3 }]); assert.strictEqual(G.pp, 7, '재사용 시간');
    r.go(PR.CHG); r.go(1, [], [{ t: 'use', k: 0, n: 1e9 }]); assert(G.pp !== 7 && G.pp >= 0 && G.pp < PR.N && G.pp % 1 === 0, '이상한 번호는 아무 물건'); r.go(PR.HIDE); r.go(1, [], [{ t: 'use', k: 1 }, { t: 'use', k: 1 }]); assert.strictEqual(G.k, k0 + 1, '놀리기 1점, 연달아 못 한다');
    r.go(1, [], [shot, { t: 'hit', target: r.h }, { t: 'ult' }]); assert(H.hp === 100 && !(G.sn > 0), '물건은 못 쏜다'); r.go(300, [shot, { t: 'zone', x: G.x, y: G.y, kind: 'burn', r: 90, d: 5 }]); assert(H.hp === 100 - PR.MISS && !s.zn.length, '빗나가면 깎인다 ' + H.hp);
    near(); r.go(300, [shot, { t: 'hit', target: r.g, part: 'head' }]); assert.deepStrictEqual([H.hp, G.hp], [100 - PR.MISS, 100 - sb.WEAPONS.pistol.dmg], '맞히면 안 깎이고 머리도 없다'); near(); G.hp = 1; H.hp = 50; r.go(1, [shot, { t: 'hit', target: r.g }]); assert.deepStrictEqual([G.al, H.hp, H.k], [false, 50 + PR.FIND, 3], '찾으면 3점');
    r.go(PR.TURN + 1000); assert(G.al && G.t === 1 && !G.mon && s.sc + '' === '4,2', '들키면 술래'); H.hp = 3; r.go(300, [shot]); r.go(500); assert(!H.al, '체력이 다하면 쉰다'); r.go(PR.OUT + 500); assert(H.al && H.hp === 100 && H.t === 1);
    const M = all().find(p => p.mon), late = step(s, '', {}, [{ t: 'pick', team: 0, char: 'haze' }], r.t).id; s.pl[late].seen = 1e12; r.go(PR.TURN + 1500); assert(s.pl[late].al && s.pl[late].t === 1 && !s.pl[late].mon, '늦게 온 사람은 술래로');
    s.qk.rvT = r.t; const k1 = M.k; o = r.go(1); assert(M.k === k1 + 1 && s.ev.some(e => e.t === 'gtx' && e.v[0] === 'honk'), '모두 소리를 낸다'); s.end = r.t; r.go(1); assert(s.ph === 'end' && /^숨는 편 승리/.test(s.msg) && M.k === k1 + 6, s.msg);
    r.go(GT.END + 500); assert(s.ph === 'prep' && s.qk.n === 2 && H.mon === 4 && all().filter(p => p.t === 1).length === 1 && all().every(p => p.hp === 100), '술래는 돌아가며');
    step(s, r.h, {}, [{ t: 'stop' }], r.t); r.go(1); assert(s.ph === 'lobby' && H.t === 0 && G.t === 1 && !H.mon && all().length === 3, '끝나면 고른 팀으로'); }
  assert.strictEqual([.../const PROPS = \[([\s\S]*?)\n\];/.exec(html)[1].matchAll(/^  \['/gm)].length, sb.PR.N, '화면의 물건 수와 서버의 PR.N이 다르다');
  { const c = vm.createContext({ PROPS: [['', 10, 20]], me: { x: 0, y: 0 }, eye: () => 30 }); vm.runInContext(/^function rayCircle[\s\S]*?^}/m.exec(html)[0] + '\n' + /^function prRay.*/m.exec(html)[0], c); const hit = (slope, y = 0) => Math.round(c.prRay(1, 0, slope, 100, y, 0, 0)); assert.deepStrictEqual([hit(0), hit(-.2), hit(-.2, 15), hit(-.13, 0)], [1e9, 90, 1e9, 90], '물건의 둘레와 높이만큼만 총알에 맞는다'); }
  for (const [n, k] of [['GSPEED', 'V'], ['GREACH', 'REACH']]) assert.deepStrictEqual(JSON.parse(new RegExp(n + ' = (\\[[^\\]]*\\])').exec(html)[1]), [...sb.GT[k]], '화면의 ' + n + '와 서버의 GT.' + k + '가 다르다');
  { const r = warm('gt'), { s, h, H, G } = r; r.go(sb.LINE + QK.PREP + 500); step(s, h, {}, [{ t: 'nobot' }], r.t); assert.strictEqual(Object.keys(s.pl).length, 6); step(s, h, {}, [{ t: 'stop' }], r.t); assert(s.ph === 'lobby' && H.t === 0 && G.t === 1 && Object.keys(s.pl).length === 2, '중지해도 원래 팀으로'); }
  for (const f of ['cup', 'mm', 'war']) { const s = newRoom(); s.md = 'dm'; s[f] = f === 'cup' ? sb.newCup(1) : f === 'mm' ? { men: [], st: 1 } : { no: [1, 2], n: ['가', '나'] }; s.pl = { a: { n: 'a', t: 0, c: 'bolt', k: 0 }, b: { n: 'b', t: 1, c: 'arc', k: 0 } }; sb.begin(s, 'depot', 1000); assert.strictEqual(s.qk, null, f + ' 방에서는 빠른 모드가 안 켜진다'); }
  { // 세상이 바뀌는 판: 규칙은 장치 설치전 그대로, 라운드마다 세상만 바뀐다. 셋이 다 나온 뒤에 다시 섞고 같은 세상이 이어지지 않는다
    const s = newRoom(); s.free = true; let t = 1e6; const h = step(s, '', {}, [{ t: 'join', name: '방장' }], t).id; step(s, '', K, [0, 1, 1].map(team => ({ t: 'bot', team })), t);
    step(s, h, {}, [{ t: 'pick', team: 0, char: 'bolt' }], t); assert.strictEqual(step(s, h, {}, [{ t: 'mode', k: 'wd' }], t).wd, undefined, '대기방은 원래 모습'); step(s, h, {}, [{ t: 'start', map: 'depot' }], t);
    assert.deepStrictEqual([s.md, s.qk, s.ph, s.pl[h].w, s.pl[h].cr], ['wd', null, 'prep', 'pistol', sb.START_CR]); const seen = [s.wd]; assert.strictEqual(step(s, h, {}, [], t).wd, s.wd);
    for (let i = 0; i < 29; i++) { sb.startRound(s, t); seen.push(s.wd); } for (let i = 0; i < 30; i += 3) assert.strictEqual(seen.slice(i, i + 3).sort().join(''), '123', seen.join('')); seen.forEach((w, i) => assert(w !== seen[i - 1], seen.join('')));
    for (const f of ['cup', 'mm', 'war', 'raid']) { const r = Object.assign(newRoom(), { md: 'wd', wd: 2, [f]: {} }); sb.nextWorld(r); assert.strictEqual(r.wd, 0, f); } const r = newRoom(); sb.nextWorld(r); assert.strictEqual(r.wd, 0, '보통 방'); }
  use(MAPS); QK.MS = 1e5; // 봇끼리: 모든 맵에서 두 모드가 끝까지 간다 (난전은 줄여서)
  for (const map of Object.keys(MAPS)) for (const k of ['dm', 'gg', 'gt', 'pr']) {
    const s = sb.liveRoom(); let t = 1000, max = 0, n = 0, near = 0, born = 0, seenBy = 0; step(s, '', K, [0, 0, 0, 1, 1, 1].map(team => ({ t: 'bot', team })).concat({ t: 'mode', k }, { t: 'start', map }), t); const was = {};
    while (s.ph !== 'over' && n++ < 6000) { const a = Date.now(); step(s, '', K, [], t += 100); max = Math.max(max, Date.now() - a);
      for (const i in s.pl) { const p = s.pl[i]; if ((p.rs || 0) !== (was[i] || 0) && p.al) { was[i] = p.rs; born++; assert(!sb.inWall(s, p.x, p.y, 12, p.z), map + ' 벽 속에서 태어남 ' + [p.x, p.y]); const f = sb.foes(s, p.t); if (f.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 400)) near++; if (f.some(q => sb.clear(s, q.x, q.y, p.x, p.y, (q.z || 0) + 30, (p.z || 0) + 30))) seenBy++; } } }
    assert.strictEqual(s.ph, 'over', map + ' ' + k); assert(born > 3 || k === 'pr', map + ' ' + k + ' 처치가 너무 적음 ' + born); assert(near <= Math.max(2, born * 0.05), map + ' 적 옆에서 태어남 ' + near + '/' + born);
    console.log('빠른 모드 봇 경기(' + map + ', ' + k + '):', String(s.sc), '이긴 팀', s.win, '걸린 시간(초)', Math.round((t - 1000) / 1000), '태어남', born, '가까이', near, '적에게 보이는 자리', seenBy, '자리', sb.qkSpots(s).length, '가장 오래 걸린 한 번', max + 'ms'); }
  use(MAPS1); QK.MS = 3e5; console.log('빠른 모드 점검 통과');
}
{ // 클랜 보스전: 혼자서는 시작도 못 하고, 등을 쏘고 발판을 함께 밟고 서로 구해야 깬다
  const { BS, newRoom, step } = sb, map0 = sb.GEO; use(MAPS); const A = MAPS.arena; for (const [x, y] of sb.BS_PADS) assert(!sb.inWall({ map: 'arena', br: [] }, A.W / 2 + x, A.H / 2 + y, 30, 0), '발판이 벽 속에 있다 ' + [x, y]);
  const open = (n, same) => { const s = newRoom(); s.free = true; s.raid = { no: 7, n: '가나다' }; let t = 1e6; const ids = []; for (let i = 0; i < n; i++) { const id = step(s, '', {}, [{ t: 'join', name: 'P' + i }, { t: 'acct', dev: same ? 'd' : 'd' + i }], t).id; ids.push(id); s.pl[id].cl = 7; s.pl[id].acct = same ? 'a' : 'a' + i; step(s, id, {}, [{ t: 'pick', team: 0, char: ['bolt', 'arc', 'haze', 'iron', 'sona'][i % 5] }, { t: 'ok', on: 1 }], t); }
    const r = { s, ids, P: ids.map(i => s.pl[i]), get t() { return t; }, go(ms, evs = [], who = 0) { let o; for (const end = t + ms; t < end;) { t += 100; for (const i of ids) if (s.pl[i]) { const v = step(s, i, {}, evs.length && i === ids[who] ? evs : [], t); if (i === ids[0]) o = v; } evs = []; } return o; } }; r.go(100, [{ t: 'start' }]); return r; };
  assert.strictEqual(open(1).s.ph, 'lobby', '혼자서는 시작할 수 없다'); assert.strictEqual(open(2, 1).s.ph, 'lobby', '한 사람이 창 둘로 채울 수 없다');
  { const r = open(2), x = step(r.s, '', {}, [{ t: 'join', name: '남' }, { t: 'pick', team: 0, char: 'bolt' }], r.t).id; assert(r.s.ph === 'prep' && !(r.s.pl[x].t === 0 && r.s.pl[x].al), '다른 클랜 사람은 못 낀다'); }
  const start = n => { const r = open(n), { s } = r; assert.strictEqual(s.ph, 'prep'); let i = 0; while (s.ph !== 'live' && i++ < 600) r.go(100); assert.strictEqual(s.ph, 'live'); const Q = s.qk, b = s.pl[Q.id]; r.Q = Q; r.b = b; Q.busy = 1e15; for (const k in Q.cd) Q.cd[k] = 1e15; for (const p of r.P) p.seen = 1e15;
    r.put = (p, x, y) => Object.assign(p, { x, y, z: 0, gz: 0, mb: null }); r.far = () => r.P.forEach((p, i) => r.put(p, b.x + (i - 1) * 60, b.y - 300)); r.far(); return r; };
  const r = start(3), { s, Q, b, P, ids } = r; assert.deepStrictEqual([Object.values(s.pl).filter(p => p.t === 1).length, b.mon, Q.n, b.hp], [1, 3, 3, Q.mx]);
  { const h = b.hp; sb.hurt(s, P[0], b, 100, 'rifle', 'body', r.t); assert.strictEqual(h - b.hp, 35, '앞은 단단하다'); sb.hurt(s, P[0], b, 100, 'rifle', 'head', r.t); assert.strictEqual(h - b.hp, 135, '등은 그대로 다 받는다'); assert.strictEqual(Q.dm[ids[0]], 135); }
  sb.hurt(s, P[0], b, 1e6, 'rifle', 'head', r.t); assert.strictEqual(b.hp, Math.ceil(Q.mx * BS.CUT[0]), '보호막이 켜지는 체력 밑으로 한 번에 못 내린다');
  let o = r.go(200); assert(Q.sh && o.qk.pd[0].length === 3, '세 명이면 발판 셋'); { const h = b.hp; sb.hurt(s, P[0], b, 500, 'rifle', 'head', r.t); assert.strictEqual(b.hp, h, '보호막 중에는 안 아프다'); }
  const calm = () => { for (const k in s.pl) if (s.pl[k].mon === 2) s.pl[k].al = false; }, pads = n => P.forEach((p, i) => i < n && r.put(p, ...Q.sh.ps[i]));
  pads(2); r.put(P[2], b.x, b.y - 200); calm(); r.go(3500); assert(Q.sh && !Q.sh.p, '한 발판이라도 비면 안 풀린다'); pads(3); P[1].sk = [0, 0, 0]; r.go(BS.HOLD + 300); assert(!Q.sh && Q.st === 2 && Q.free > r.t && P[1].sk.every(Boolean), '함께 밟으면 깨지고 스킬이 찬다');
  { const h = b.hp; sb.hurt(s, P[0], b, 100, 'rifle', 'body', r.t); assert.strictEqual(h - b.hp, 100, '힘이 빠지면 앞도 아프다'); } r.go(BS.STUN); Q.busy = 1e15; for (const k in Q.cd) Q.cd[k] = 1e15; r.far();
  P.forEach(p => { p.hp = 100; p.ar = 0; p.safe = 0; }); Q.mk = { id: ids[0], at: r.t + 100 }; r.go(200); { const all = Math.round((70 + 75) / 3); assert.deepStrictEqual(P.map(p => p.hp), [100 - all, 100 - all, 100 - all], '함께 막으면 나눠 맞는다'); }
  P.forEach(p => p.hp = 100); r.put(P[0], b.x + 400, b.y); Q.mk = { id: ids[0], at: r.t + 100 }; r.go(200); assert(!P[0].al && P[0].down, '혼자 막으면 쓰러진다'); assert.strictEqual(P[1].hp, 100);
  r.put(P[1], P[0].x + 40, P[0].y); o = r.go(1000); assert(!P[0].al && o.qk.dn[0][3] > 0); r.go(BS.RISE); assert(P[0].al && P[0].hp >= 60 && P[0].rs, '동료가 옆에 있으면 일어난다');
  r.far(); Q.gr = { id: ids[1], at: r.t + BS.GRAB_MS, hp: 200, mx: 200 }; r.go(200); assert(P[1].root > r.t && P[1].jammed > r.t, '붙잡히면 움직이지도 쏘지도 못한다'); sb.hurt(s, P[1], b, 300, 'rifle', 'head', r.t); assert.strictEqual(Q.gr.hp, 200, '스스로는 못 푼다'); sb.hurt(s, P[0], b, 300, 'rifle', 'head', r.t); r.go(200); assert(!Q.gr && P[1].al, '동료가 구한다');
  b.hp = Math.ceil(Q.mx * BS.CUT[1]); r.go(200); assert(Q.sh); Q.sh.at = r.t + 100; P.forEach(p => { p.hp = 100; p.ar = p.safe = 0; }); r.go(200); assert(P.every(p => p.hp === 50) && Q.sh, '발판을 못 밟으면 모두 다친다'); calm(); pads(3); r.go(BS.HOLD + 300); assert.strictEqual(Q.st, 3); assert.strictEqual(sb.raidOf(s), null);
  P.forEach((p, i) => sb.hurt(s, p, b, i < 2 ? 100 : 1e6, 'rifle', 'head', r.t)); r.go(200); assert(s.ph === 'end' && !Q.w); { let i = 0; while (s.ph === 'end' && i++ < 300) r.go(100); } assert(s.ph === 'over' && s.win === 0 && /가나다 클랜/.test(s.msg)); { const w = sb.raidOf(s); assert(w.no === 7 && w.n === 3 && w.ms > 0 && w.ids.length === 3); }
  r.go(16000); assert(s.ph === 'lobby' && s.qk === null && Object.keys(s.pl).length === 3 && s.raid, '끝나면 거신이 사라지고 같은 방에서 다시 도전한다');
  for (const how of ['down', 'time', 'left']) { const r = start(2); if (how === 'down') r.P.forEach(p => { p.safe = p.ar = 0; sb.hurt(r.s, r.b, p, 500, 'claw', 'body', r.t); }); if (how === 'time') r.s.end = r.t; if (how === 'left') { step(r.s, r.ids[1], {}, [{ t: 'bye' }], r.t); delete r.s.pl[r.ids[1]]; } r.go(200); assert(r.s.ph === 'end' && r.Q.w === 1, how); r.go(9000); assert(r.s.msg === '도전 실패' && !sb.raidOf(r.s), how + ' ' + r.s.msg); }
  for (const [n, v] of [['BSHARE', BS.SHARE], ['BPAD', BS.PAD]]) assert.strictEqual(+new RegExp(n + ' = (\\d+)').exec(html)[1], v, '화면의 ' + n + '가 규칙과 다르다'); assert(html.includes(`BSN = '${sb.BS_NAME}'`)); use(map0); console.log('클랜 보스전 점검 통과');
}
{ // 화면 코드가 통째로 읽히는가: 같은 이름을 두 번 선언하면 게임이 아예 안 켜진다
  const m = html.indexOf('<script type="module">') + 22, r = require('child_process').spawnSync(process.execPath, ['--input-type=module', '--check', '-'], { input: html.slice(m, html.indexOf('</script>', m)), encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stderr.slice(-400));
}
{
  const saved = sb.GEO;
  sb.GEO = { depot: { walls: [], arrowRun: () => ({ x: 600, y: 500, z: 0, ms: 900 }) } };
  const fixture = c => {
    const room=sb.newRoom();
    const player=(t,x)=>({x,y:500,t,al:true,hp:100,a:0,c});
    room.pl={a:player(0,500),b:player(1,650)};
    return room;
  };
  for(const c of sb.NEW_KITS.filter(c=>c!=='ieum')) for(let i=0;i<4;i++){ // 이음의 문은 진짜 맵의 벽이 있어야 해서 아래 '이음' 시험에서 본다
    const room=fixture(c);
    sb.kitCast(room,'a',room.pl.a,i,10000,100);
    sb.kitTick(room,10500);
    assert(Number.isFinite(room.pl.a.x) && Number.isFinite(room.pl.b.hp));
    sb.kitTick(room,31000);
    assert(!room.tools?.length);
  }
  const room=fixture('moth'), enemy=room.pl.b;
  sb.kitCast(room,'a',room.pl.a,3,10000,100);
  sb.kitTick(room,10500);
  assert(enemy.mkT>10500 && !enemy.dazzle);
  enemy.a=Math.PI;
  sb.kitTick(room,11500);
  assert(enemy.dazzle>11500 && enemy.mkT<11500);
  const lens=fixture('nacre'); lens.pl.c={x:650,y:520,t:0,al:true,hp:100,a:Math.PI,c:'bolt'};
  sb.kitCast(lens,'a',lens.pl.a,2,10000,60); // 렌즈는 560에 뜬다
  sb.kitTick(lens,10500);
  assert(!lens.pl.b.warp, '렌즈를 등지면 걸리지 않는다');
  lens.pl.b.a=Math.PI;
  sb.kitTick(lens,11000);
  assert(lens.pl.b.warp>11500 && !lens.pl.b.prism && !lens.pl.c.warp, '렌즈를 보는 적만 화면이 일그러진다');
  // 미스트: 장막은 우리 팀이 맞는 총알만, 가로지를 때만 약하게 한다. 폭우는 먼 총알만
  const wet=fixture('mist'), {a:mi,b:en}=wet.pl; mi.pg=0;
  const shot=(by,q)=>{q.hp=100;sb.hurt(wet,by,q,30,'rifle','body',10100);return 100-q.hp;};
  assert.deepStrictEqual([shot(en,mi),shot(mi,en)],[30,30]);
  sb.kitCast(wet,'a',mi,0,10000,60);
  assert.deepStrictEqual([shot(en,mi),shot(mi,en)],[23,30],'장막은 적의 총알만 약하게');
  mi.x=600; assert.strictEqual(shot(en,mi),30,'장막을 지나지 않은 총알'); mi.x=500; mi.y=en.y=900; assert.strictEqual(shot(en,mi),30,'장막 옆으로 지난 총알'); mi.y=en.y=500;
  wet.tools=[]; sb.kitCast(wet,'a',mi,3,10000); assert.strictEqual(shot(en,mi),30,'가까우면 그대로'); en.x=1100; assert.deepStrictEqual([shot(en,mi),shot(mi,en)],[15,30],'먼 적의 총알만 절반'); en.x=650;
  sb.kitCast(wet,'a',mi,1,10000,200); mi.x=650; en.x=600; sb.kitTick(wet,10500); assert(mi.flow>10500 && !en.flow,'물길은 아군만'); mi.x=500; mi.y=600; mi.flow=0; sb.kitTick(wet,11000); assert(!mi.flow,'물길 밖'); mi.y=500;
  wet.sm=[{x:650,y:500,r:90},{x:1000,y:500,r:90},{x:610,y:500,r:38,f:0,team:0},{x:620,y:500,r:38,f:0,team:1}]; wet.zn=[0,1].map(team=>({kind:'burn',team,x:600,y:500,r:100})).concat({kind:'ice',team:1,x:600,y:500,r:100});
  sb.kitCast(wet,'a',mi,2,10000,100); assert.strictEqual(wet.sm.map(o=>o.x).join(),'1000,610','연막과 적의 불장벽만 지운다'); assert.strictEqual(wet.zn.map(z=>z.kind+z.team).join(),'burn0,ice1','적의 불만 끈다');
  const bell=fixture('chime');
  sb.kitCast(bell,'a',bell.pl.a,0,10000,100);
  sb.kitTick(bell,10500);
  assert(!bell.pl.b.mkT);
  bell.pl.b.report=10700;
  sb.kitTick(bell,11000);
  assert(bell.pl.b.mkT>11000);
  sb.GEO=saved;
  console.log('서버가 처리하는 52개 스킬과 미스트·등불·반향 조건 점검 통과');
}

{ // 제로: 멈춘 연막, 밀린 3초, 자리 맞바꾸기, 모두 열림
  use(MAPS); const T0 = 1e6, wide = Object.keys(MAPS).map(id => ({ id, m: MAPS[id] }));
  const room = (map = 'depot') => { const r = sb.newRoom(); Object.assign(r, { map, ph: 'live', end: T0 + 9e4, sp: 1, zt: T0 }); let n = 0;
    r.add = (t, x, y, a = 0, c = 'zero') => { const id = 'z' + ++n; r.pl[id] = { n: id, t, c, x, y, z: 0, gz: 0, a, hp: 100, al: true, k: 0, d: 0, cr: 0, w: 'rifle', sk: [1, 1, 1], u: 4, seen: 1e12, rs: 0 }; return id; }; return r; };
  const go = (r, id, now, evs = []) => sb.step(r, id, {}, evs, now), at = (x, y) => ({ x, y }), clearAt = MAPS.depot, spot = (() => { const r = room(); for (let y = 300; y < clearAt.H - 300; y += 30) for (let x = 300; x < clearAt.W - 900; x += 30) if ([-60, 0, 60].every(o => sb.clear(r, x, y + o, x + 600, y + o)) && !sb.inWall(r, x + 600, y, 30) && !sb.inWall(r, x, y, 30) && clearAt.ground(x, y) === 0 && clearAt.ground(x + 600, y) === 0 && clearAt.ground(x + 300, y) === 0) return at(x, y); })();
  { // Q: 연막에 닿은 총알은 멈췄다가 3초가 되면 날아가 맞힌다. 연막 앞의 적은 그대로 맞고, 벽 뒤는 안 맞고, 한 사람에게 70까지만
    const r = room(), A = r.add(0, spot.x, spot.y), B = r.add(1, spot.x + 600, spot.y, Math.PI), P = r.pl[A], Q = r.pl[B], shot = (n, now, i = 0) => go(r, A, now, [{ t: 'shot', x1: P.x, y1: P.y, x2: Q.x - 8, y2: Q.y, z1: 24, z2: 24, i }, { t: 'hit', target: B, part: 'body' }]);
    sb.kitCast(r, A, P, 0, T0, 300); assert.strictEqual(r.sm.length, 1); const o = r.sm[0]; shot(0, T0 + 200);
    assert.strictEqual(Q.hp, 100, '멈춘 연막에 걸린 총알은 바로 맞지 않는다'); assert.strictEqual(o.hung.length, 1); const v = go(r, B, T0 + 210).sm[0]; assert(v[6] > 2700 && v[6] < 2800, '남은 시간');
    const ev = r.ev.filter(e => e.t === 'shot').pop().v; assert(Math.abs(Math.hypot(ev[2] - o.x, ev[3] - o.y) - Math.sqrt(o.r ** 2 - 14 ** 2)) < 3, '남의 화면에서도 연막 겉면에서 멈춘다');
    for (let i = 1; i < 5; i++) shot(i, T0 + 200 + i * 200); assert.strictEqual(o.hung.length, 5); Q.y += 300; go(r, A, T0 + 2990); assert.strictEqual(o.hung.length, 5);
    Q.y -= 300; go(r, A, T0 + 3010); assert.strictEqual(o.hung.length, 0); assert.strictEqual(Q.hp, 30, '한 번에 70까지만'); shot(0, T0 + 3600); assert(!Q.al, '풀린 뒤에는 총알이 지나가는 보통 연막');
    const k = room(), a = k.add(0, spot.x, spot.y), b = k.add(1, spot.x + 600, spot.y, Math.PI), near2 = k.add(1, spot.x + 60, spot.y, Math.PI); sb.kitCast(k, a, k.pl[a], 0, T0, 300);
    go(k, a, T0 + 200, [{ t: 'shot', x1: spot.x, y1: spot.y, x2: spot.x + 52, y2: spot.y, z1: 24, z2: 24, i: 0 }, { t: 'hit', target: near2, part: 'body' }]); assert.strictEqual(k.pl[near2].hp, 66, '연막 앞의 적은 그대로 맞는다'); assert.strictEqual(k.sm[0].hung.length, 0);
    k.pl[near2].al = false; go(k, a, T0 + 500, [{ t: 'shot', x1: spot.x, y1: spot.y, x2: spot.x + 592, y2: spot.y, z1: 24, z2: 24, i: 0 }, { t: 'hit', target: b, part: 'body' }]); k.br.push({ id: 1, team: 0, hp: 250, r: [spot.x + 480, spot.y - 60, 18, 120], z: 0, end: T0 + 9e4 }); go(k, a, T0 + 3010); assert.strictEqual(k.pl[b].hp, 100, '벽에 막히면 안 맞는다');
  }
  { // E: 3초 동안 체력이 그대로이고, 끝나면 한 번에 들어온다. 그 사이 쓰러진 적의 피해는 사라진다
    const r = room(), A = r.add(0, spot.x, spot.y), B = r.add(1, spot.x + 200, spot.y), C = r.add(1, spot.x + 220, spot.y), P = r.pl[A]; r.add(1, spot.x, spot.y + 60);
    sb.kitCast(r, A, P, 1, T0); sb.hurt(r, r.pl[B], P, 34, 'rifle', 'body', T0 + 100); sb.hurt(r, r.pl[C], P, 40, 'rifle', 'body', T0 + 200); assert.strictEqual(P.hp, 100); assert.strictEqual(go(r, A, T0 + 300).kit.owe, 74);
    sb.hurt(r, P, r.pl[C], 200, 'rifle', 'body', T0 + 400); assert.strictEqual(go(r, A, T0 + 500).kit.owe, 34, '쓰러뜨린 적의 피해는 뺀다'); assert(go(r, A, T0 + 600).kit.buffs.includes('debt')); go(r, A, T0 + 2990); assert.strictEqual(P.hp, 100); go(r, A, T0 + 3010); assert.strictEqual(P.hp, 66); assert(!P.owe && r.ev.some(e => e.t === 'owe' && e.v[2] === 34));
    sb.kitCast(r, A, P, 1, T0 + 4000); sb.hurt(r, r.pl[B], P, 90, 'rifle', 'head', T0 + 4100); assert(P.al); go(r, A, T0 + 7100); assert(!P.al && r.pl[B].k === 1, '못 갚으면 쓰러지고 쏜 사람의 처치가 된다');
  }
  { // C: 겨눈 적과 1초 뒤 자리를 맞바꾼다. 벽에 가리거나 쓰러지면 끊기고, 겨눈 적이 없으면 아무 일도 없다
    const make = (a = 0) => { const r = room(), A = r.add(0, spot.x, spot.y, a), B = r.add(1, spot.x + 580, spot.y, Math.PI); r.add(0, spot.x + 200, spot.y); r.add(1, spot.x + 500, spot.y + 50); go(r, A, T0, [{ t: 'use', k: 2 }]); return { r, A, B, P: r.pl[A], Q: r.pl[B], news: () => r.ev.filter(e => e.t === 'swp').map(e => e.v[0]).join() }; };
    { const { r, A, B, P, Q, news } = make(); assert.strictEqual(r.swp[0].b, B, '우리 편과 옆의 적이 아니라 겨눈 적'); go(r, A, T0 + 900); assert.strictEqual(P.x, spot.x); go(r, A, T0 + 1010); assert(P.x === spot.x + 580 && Q.x === spot.x && !r.swp.length); assert.strictEqual(news(), '0,1'); assert.strictEqual(P.fx + '|' + Q.fx, `${spot.x + 580},${spot.y},0|${spot.x},${spot.y},0`, '두 화면에 새 자리를 알린다'); }
    { const { r, A, P, news } = make(); r.br.push({ id: 1, team: 1, hp: 250, r: [spot.x + 300, spot.y - 60, 18, 120], z: 0, end: T0 + 9e4 }); go(r, A, T0 + 500); go(r, A, T0 + 1010); assert(P.x === spot.x && news() === '0,2', '가리면 끊긴다'); }
    { const { r, A, P, Q, news } = make(); Q.al = false; go(r, A, T0 + 1010); assert(P.x === spot.x && news() === '0,2'); }
    { const { r, A, P, news } = make(Math.PI); go(r, A, T0 + 1010); assert(P.x === spot.x && news() === '', '등 뒤의 적은 안 된다'); }
  }
  for (const { id, m } of wide) { // X: 노크 1초 뒤 3초 동안 둘레의 벽이 사라졌다가 돌아온다. 벽 속에 있던 사람과 물건은 걸을 수 있는 자리로 나온다
    const r = room(id), w = m.walls.slice(4).find(q => Math.min(q[2], q[3]) >= 60 && Math.min(q[2], q[3]) < 300) || m.walls[5], mid = at(w[0] + Math.min(w[2] / 2, 150), w[1] + Math.min(w[3] / 2, 150)), A = r.add(0, mid.x, mid.y), B = r.add(1, mid.x + 20, mid.y), P = r.pl[A], x0 = mid.x - 220;
    sb.kitCast(r, A, P, 3, T0); const all = sb.walls(r).length; assert(go(r, A, T0 + 900).open[4] === 0 && sb.inWall(r, mid.x, mid.y, 5), id + ' 노크하는 동안은 막혀 있다'); go(r, A, T0 + 1010); assert(!sb.inWall(r, mid.x, mid.y, 12) && r.open.on, id + ' 열림');
    for (const q of sb.walls(r)) if (m.walls.indexOf(q) < 0 || m.walls.indexOf(q) > 3) assert(q[0] >= mid.x + 219 || q[0] + q[2] <= x0 + 1 || q[1] >= mid.y + 219 || q[1] + q[3] <= mid.y - 219, id + ' 네모 안에 벽이 남음'); assert(m.walls.slice(0, 4).every(q => sb.walls(r).includes(q)), id + ' 맵 둘레는 남는다');
    r.dr = [{ x: mid.x, y: mid.y, z: 0, w: 'rifle', t: T0 }]; r.dd = { x: mid.x + 5, y: mid.y, z: 0 }; go(r, A, T0 + 3990); assert(r.open); const back = go(r, A, T0 + 4010); assert(!r.open && !back.open && sb.walls(r).length === all, id + ' 닫힘'); for (const o of [P, r.pl[B], r.dr[0], r.dd]) if (o) assert(!sb.inWall(r, o.x, o.y, 11), id + ' 벽 속에 남음'); assert(P.fx || back.fix, id + ' 새 자리를 알린다');
  }
  { const r = room(), A = r.add(0, 500, 500); r.pl[A].c = 'bolt'; r.ph = 'lobby'; go(r, A, T0, [{ t: 'pick', char: 'zero' }]); assert.strictEqual(r.pl[A].c, 'bolt', '시즌 2 전에는 고를 수 없다'); for (let n = 0; n < 300; n++) { const b = { t: 0 }; sb.botChar(r, b); assert(b.c !== 'zero'); }
    sb.ZERO_AT = 0; go(r, A, T0 + 50, [{ t: 'pick', char: 'zero' }]); assert.strictEqual(r.pl[A].c, 'zero', '시즌 2에는 고를 수 있다'); sb.ZERO_AT = Infinity; }
  use(MAPS1); console.log('제로의 스킬 네 가지 점검 통과');
}
{ // 하루: 신발 끈, 똑똑똑, 바늘 붙잡기, 무궁화 꽃이 피었습니다
  use(MAPS); const T0 = 1e6, K = { key: sb.ADMIN_KEY }, go = (r, id, now, evs = [], me = {}) => sb.step(r, id, me, evs, now), g = MAPS.depot;
  const room = (map = 'depot') => { const r = sb.newRoom(); Object.assign(r, { map, ph: 'live', end: T0 + 9e4, sp: 1, zt: T0 }); let n = 0;
    r.add = (t, x, y, a = 0, c = 'haru') => { const id = 'h' + ++n; r.pl[id] = { n: id, t, c, x, y, z: 0, gz: 0, a, hp: 100, al: true, k: 0, d: 0, cr: 0, w: 'rifle', sk: [1, 1, 1], u: 4, seen: 1e12, rs: 0 }; return id; }; return r; };
  const spot = (() => { const r = room(); for (let y = 300; y < g.H - 300; y += 30) for (let x = 300; x < g.W - 900; x += 30) if ([-60, 0, 60].every(o => sb.clear(r, x, y + o, x + 600, y + o)) && !sb.inWall(r, x + 600, y, 30) && !sb.inWall(r, x, y, 30) && [0, 300, 600].every(o => g.ground(x + o, y) === 0)) return { x, y }; })(), says = (r, t) => r.ev.filter(e => e.t === t).map(e => e.v[0]).join();
  { // Q: 첫 적은 그 자리에 묶이고, 둘째가 밟으면 둘이 5초 동안 160 넘게 못 떨어진다. 우리 편은 안 걸리고, 뛰어넘거나 쏘면 피한다
    const make = () => { const r = room(), A = r.add(0, spot.x, spot.y), B = r.add(1, spot.x + 300, spot.y), C = r.add(1, spot.x + 330, spot.y + 20), M = r.add(0, spot.x + 250, spot.y); sb.kitCast(r, A, r.pl[A], 0, T0, 200); go(r, A, T0 + 50); return { r, A, B, C, M, o: r.tools[0], lay: r.pl }; };
    { const { r, A, B, C, M, o, lay } = make(); assert(o.key === 'haru0' && o.r >= 40, '끈이 놓인다'); lay[M].x = o.x; go(r, A, T0 + 100); assert(!lay[M].root && !o.who, '우리 편은 안 걸린다');
      lay[B].x = o.x; go(r, A, T0 + 200); assert(lay[B].root === T0 + 1400 && o.who === B && says(r, 'lace') === '0'); lay[C].x = o.x + 60; lay[C].y = o.y; go(r, A, T0 + 300); lay[C].x = o.x - 60; go(r, A, T0 + 400); assert.strictEqual(says(r, 'lace'), '0,1', '끈을 지나쳐도 걸린다'); assert.deepStrictEqual([...go(r, C, T0 + 410).tie[0]].slice(0, 2), [B, C]);
      lay[B].x = lay[C].x + 220; lay[B].y = lay[C].y; lay[B].moving = T0 + 1500; go(r, A, T0 + 500); assert(Math.hypot(lay[B].x - lay[C].x, lay[B].y - lay[C].y) <= 165 && lay[B].fx, '멀어진 쪽을 당긴다'); const x = lay[C].x; assert(Math.abs(x - (o.x - 60)) < 1, '가만히 있던 쪽은 그대로'); go(r, A, T0 + 5500); assert(!r.tie.length && !go(r, A, T0 + 5600).tie, '5초 뒤 풀린다'); }
    { const { r, A, B, o, lay } = make(); lay[B].x = o.x; lay[B].z = 30; go(r, A, T0 + 100); assert(!lay[B].root, '뛰어넘으면 안 걸린다'); lay[B].x = o.x + 200; lay[B].z = 0; go(r, A, T0 + 200); lay[B].a = Math.PI; go(r, B, T0 + 300, [{ t: 'shot', x1: lay[B].x, y1: lay[B].y, x2: o.x - 200, y2: o.y, z1: 30, z2: 30, i: 0 }]); assert(r.tools.length && says(r, 'lace') === '', '머리 높이로 지나가는 총알은 안 끊는다');
      go(r, B, T0 + 600, [{ t: 'shot', x1: lay[B].x, y1: lay[B].y, x2: o.x + 3, y2: o.y, z1: 30, z2: 1, i: 0 }]); assert.strictEqual(says(r, 'lace'), '2', '쏘면 끊긴다'); lay[B].x = o.x; go(r, A, T0 + 700); assert(!lay[B].root); }
    { const { r, A, B, C, o, lay } = make(); lay[B].x = o.x; go(r, A, T0 + 100); lay[C].x = o.x; go(r, A, T0 + 150); assert(r.tie.length); lay[B].al = false; go(r, A, T0 + 250); assert(!r.tie.length, '쓰러지면 풀린다'); }
  }
  { // E: 어느 맵에서나 나올 자리는 설 수 있는 곳이고, 바깥 담과 두꺼운 벽은 안 된다
    const seen = {};
    for (const [id, m] of Object.entries(MAPS)) { const r = room(id), walk = sb.field(r, Math.floor(m.atk[0] / sb.CELL), Math.floor(m.atk[1] / sb.CELL), 0); let ok = 0, no = 0;
      for (let y = 45; y < m.H; y += 60) for (let x = 45; x < m.W; x += 60) { const c = sb.cellAt(walk, [x, y, 0]); if (!(walk.open[c] && walk.d[c] < 1e6) || sb.inWall(r, x, y, 16, 0)) continue; const z = m.floor(x, y, 0);
        for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const o = m.knockAt(m, sb.walls(r), sb.boxes(r, m), x, y, z, a); if (!o) continue; if (!o.to) { no++; assert(o.why, id); continue; } ok++; const [tx, ty, tz] = o.to, at = id + ' ' + [x, y, a.toFixed(1), tx, ty, tz];
          assert(!sb.inWall(r, tx, ty, 13, tz), '벽 속으로 나옴 ' + at); assert(Math.abs(tz - z) <= 12 && o.th <= 100 && (tx - o.x) * Math.cos(a) + (ty - o.y) * Math.sin(a) >= o.th, at); assert([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => { for (let q = 0; q < 400; q += 10) { const X = tx + i * q, Y = ty + j * q; if (sb.inWall(r, X, Y, 13, tz)) return false; if (walk.d[sb.cellAt(walk, [X, Y, tz])] < 1e6) return true; } }), '갇힌 자리로 나옴 ' + at); } }
      seen[id] = ok; assert(ok > 0 && no > 0, id + ' 두드릴 벽 ' + ok + '/' + no); for (let y = 90; y < m.H; y += 30) if (!sb.inWall(r, 98, y, 16, 0)) assert.strictEqual(m.knockAt(m, m.walls, null, 98, y, 0, Math.PI), null, id + ' 바깥 담'); }
    const r = room(); let at; for (let y = 100; y < g.H && !at; y += 20) for (let x = 100; x < g.W && !at; x += 20) if (!sb.inWall(r, x, y, 16, 0) && g.ground(x, y) === 0) { const o = g.knockAt(g, sb.walls(r), null, x, y, 0, 0); if (o && o.to) at = { x, y, o }; }
    const A = r.add(0, at.x, at.y), P = r.pl[A]; r.add(1, spot.x, spot.y); P.kitCD = [0, 0, 0]; go(r, A, T0, [{ t: 'use', k: 1 }]); assert(r.knk.length === 1 && says(r, 'knock') === '0'); go(r, A, T0 + 900); assert(P.x === at.x); go(r, A, T0 + 1010); assert(P.x === at.o.to[0] && P.y === at.o.to[1] && P.fx && says(r, 'knock') === '0,1', '1초 뒤 반대편');
    Object.assign(P, { x: at.x, y: at.y, kitCD: [0, 0, 0], sk: [1, 1, 1] }); go(r, A, T0 + 3000, [{ t: 'use', k: 1 }]); P.y += 80; P.x -= 20; go(r, A, T0 + 4010); assert(says(r, 'knock').endsWith('0,2'), '벽에서 떨어지면 안 나간다'); Object.assign(P, { x: spot.x + 300, y: spot.y, kitCD: [0, 0, 0], sk: [1, 1, 1] }); go(r, A, T0 + 6000, [{ t: 'use', k: 1 }]); assert(!r.knk.length && P.sk[1] === 1, '벽이 없으면 스킬이 닳지 않는다');
  }
  { // C: 시계가 3초 멈추고, 라운드에 한 번. 그동안 못 쏘고, 쓰러지면 남은 만큼 돌려놓는다
    const r = room(), A = r.add(0, spot.x, spot.y), B = r.add(1, spot.x + 300, spot.y), P = r.pl[A]; r.add(0, spot.x, spot.y + 40); go(r, A, T0, [{ t: 'use', k: 2 }]); const left = go(r, B, T0 + 100).left; assert.strictEqual(go(r, B, T0 + 2900).left, left, '시계가 멈춘다'); assert.strictEqual(r.end, T0 + 93000); assert(P.jammed >= T0 + 3000); go(r, A, T0 + 3100); assert(!r.hold && go(r, B, T0 + 4000).left < left);
    P.kitCD = [0, 0, 0]; P.sk = [1, 1, 1]; go(r, A, T0 + 5000, [{ t: 'use', k: 2 }]); assert.strictEqual(r.end, T0 + 93000, '한 라운드에 한 번'); P.ndl = 0; go(r, A, T0 + 6000, [{ t: 'use', k: 2 }]); go(r, A, T0 + 7000); P.al = false; go(r, B, T0 + 7050); assert(r.end === T0 + 94050 && !r.hold, '쓰러지면 바늘이 다시 간다');
  }
  { // X: 3초 뒤 2초 동안 움직이거나 쏜 적만 1.5초 멈추고 드러난다. 한 번씩만. 노래하는 동안 쓰러뜨리면 끊긴다
    const make = () => { const r = room(), A = r.add(0, spot.x, spot.y), B = r.add(1, spot.x + 300, spot.y), C = r.add(1, spot.x + 330, spot.y), D = r.add(1, spot.x + 360, spot.y); r.add(0, spot.x, spot.y + 40); go(r, A, T0, [{ t: 'ult' }]); return { r, A, B, C, D, p: r.pl }; };
    { const { r, A, B, C, D, p } = make(); assert(r.song && p[A].u === 0); assert(go(r, D, T0 + 100).song[2] === 2900, '모두가 노래를 안다'); p[B].moving = T0 + 2900 + 550; go(r, A, T0 + 2900); go(r, A, T0 + 3100); assert(!p[B].root, '노래하는 동안 움직인 것은 괜찮다'); p[B].moving = T0 + 3200 + 550; go(r, A, T0 + 3250); assert(!p[B].root, '0.3초는 봐준다');
      p[B].moving = T0 + 3500 + 550; p[C].report = T0 + 3600; go(r, A, T0 + 3600); assert(p[B].root === T0 + 5100 && p[C].root === T0 + 5100 && p[B].mkT && !p[D].root, '움직이거나 쏜 적만'); p[B].moving = T0 + 4400 + 550; go(r, A, T0 + 4500); assert.strictEqual(p[B].root, T0 + 5100, '한 번만'); assert.strictEqual(says(r, 'seen').split(',').length, 2); go(r, A, T0 + 5010); assert(!r.song); }
    { const { r, A, B, p } = make(); p[A].al = false; go(r, B, T0 + 1050); assert(!r.song); p[B].moving = T0 + 3700 + 550; go(r, B, T0 + 3700); assert(!p[B].root, '끊긴 노래'); }
  }
  { const { r } = { r: room() }, A = r.add(0, spot.x, spot.y); r.ph = 'lobby'; r.pl[A].c = 'bolt'; go(r, A, T0, [{ t: 'pick', char: 'haru' }]); assert.strictEqual(r.pl[A].c, 'bolt', '시즌 3 전에는 고를 수 없다'); for (let n = 0; n < 300; n++) { const b = { t: 0 }; sb.botChar(r, b); assert(b.c !== 'haru'); } sb.HARU_AT = 0; go(r, A, T0 + 50, [{ t: 'pick', char: 'haru' }]); assert.strictEqual(r.pl[A].c, 'haru'); sb.HARU_AT = Infinity; }
  use(MAPS1); console.log('하루의 스킬 네 가지 점검 통과');
}
{ // 숨비: 테왁, 잠수, 깊은 수압, 만조
  use(MAPS); const T0 = 1e6, K = { key: sb.ADMIN_KEY }, go = (r, id, now, evs = [], me = {}) => sb.step(r, id, me, evs, now), g = MAPS.depot;
  const room = () => { const r = sb.newRoom(); Object.assign(r, { map: 'depot', ph: 'live', end: T0 + 9e4, sp: 1, zt: T0 }); let n = 0; r.add = (t, x, y, a = 0, c = 'sumbi') => { const id = 's' + ++n; r.pl[id] = { n: id, t, c, x, y, z: 0, gz: 0, a, hp: 100, al: true, k: 0, d: 0, cr: 0, w: 'rifle', sk: [1, 1, 1], u: 4, seen: 1e12, rs: 0 }; return id; }; return r; };
  const spot = (() => { const r = room(); for (let y = 300; y < g.H - 300; y += 30) for (let x = 300; x < g.W - 900; x += 30) if ([-60, 0, 60].every(o => sb.clear(r, x, y + o, x + 600, y + o)) && !sb.inWall(r, x + 600, y, 30) && !sb.inWall(r, x, y, 30) && [0, 300, 600].every(o => g.ground(x + o, y) === 0)) return { x, y }; })(), ev = (r, t) => r.ev.filter(e => e.t === t);
  const shot = (p, x2, y2, z1, z2) => ({ t: 'shot', x1: p.x, y1: p.y, x2, y2, z1, z2, i: 0 }), pair = d => { const r = room(), A = r.add(0, spot.x, spot.y), B = r.add(1, spot.x + d, spot.y, Math.PI), M = r.add(1, spot.x + d, spot.y + 40, Math.PI); return { r, A, B, M, p: r.pl }; };
  { // Q: 겨눈 적의 머리 위에 부표가 뜬다. 적이 없으면 안 닳고, 걸린 쪽 편의 총알만 터뜨린다
    const { r, A, B, M, p } = pair(300); go(r, A, T0, [{ t: 'use', k: 0 }]); assert(r.flo.length === 1 && r.flo[0].a === B && p[A].sk[0] === 0); assert.deepStrictEqual([...go(r, M, T0 + 100).flo[0]].slice(0, 2), [B, 0], '모두가 부표를 본다');
    go(r, A, T0 + 200, [shot(p[A], p[B].x + 50, p[B].y, 40, sb.BUOY_H + 9)]); go(r, A, T0 + 300); assert(r.flo.length === 1, '쏜 편의 총알에는 안 터진다'); const q = p[M]; q.x = spot.x + 200; go(r, M, T0 + 400, [shot(q, p[B].x, p[B].y, 40, sb.BUOY_H)]); go(r, A, T0 + 500); assert(!r.flo.length && ev(r, 'float').some(e => e.v[0] === 1), '걸린 편이 쏘면 터진다');
    p[A].sk = [1, 1, 1]; p[A].kitCD = [0, 0, 0]; p[A].a = Math.PI; go(r, A, T0 + 2000, [{ t: 'use', k: 0 }]); assert(!r.flo.length && p[A].sk[0] === 1, '겨눈 적이 없으면 스킬이 닳지 않는다');
    p[A].a = 0; go(r, A, T0 + 3000, [{ t: 'use', k: 0 }]); assert(r.flo.length); go(r, A, T0 + 3000 + sb.BUOY_MS + 50); assert(!r.flo.length, '5초 뒤 사라진다'); }
  { // E: 2초 동안 맞지도 쏘지도 않고, 장치도 못 만진다
    const { r, A, B, p } = pair(300); go(r, A, T0, [{ t: 'use', k: 1 }]); assert(p[A].dive === T0 + sb.DIVE_MS); sb.hurt(r, p[B], p[A], 50, 'rifle', 'body', T0 + 500); assert.strictEqual(p[A].hp, 100); go(r, B, T0 + 500, [{ t: 'use', k: 0 }]); assert(!r.flo.length, '잠수한 사람은 겨눌 수 없다'); const n = ev(r, 'shot').length; go(r, A, T0 + 600, [shot(p[A], p[B].x, p[B].y, 40, 40)]); assert.strictEqual(ev(r, 'shot').length, n, '잠수하면 못 쏜다'); assert(!sb.canWork(r, p[A]));
    go(r, A, T0 + sb.DIVE_MS + 100); sb.hurt(r, p[B], p[A], 50, 'rifle', 'body', T0 + sb.DIVE_MS + 100); assert.strictEqual(p[A].hp, 50, '올라오면 다시 맞는다'); }
  { // C: 안에 있으면 누구나 눌린다
    const { r, A, B, p } = pair(300); sb.kitCast(r, A, p[A], 2, T0, 300); const o = r.tools.find(t => t.key === 'sumbi2'); assert(o); p[B].x = o.x; p[B].y = o.y; const F = r.add(0, o.x + 20, o.y); go(r, A, T0 + 900); assert(p[B].press > T0 + 900 && p[F].press > T0 + 900, '우리 편도 눌린다'); p[B].x = o.x + 300; go(r, A, T0 + 2000); assert(!(p[B].press > T0 + 2000), '벗어나면 풀린다'); }
  { // X: 1초 뒤 물이 차고, 적의 총알은 물속을 200까지만 간다. 우리 편의 총알은 그대로고, 물 위로 지나가면 안 멈춘다
    const { r, A, B, p } = pair(500); p[A].x = spot.x + 200; go(r, A, T0, [{ t: 'ult' }]); assert(r.tide && p[A].u === 0); const fire = (who, to, now, z = 40) => { p[who].x = who === B ? spot.x + 600 : p[who].x; go(r, who, now, [shot(p[who], to, spot.y, z, z)]); const e = ev(r, 'shot').at(-1); return Math.abs(e.v[2] - p[who].x); };
    assert(fire(B, spot.x, T0 + 500) > 550, '물이 차기 전'); const len = fire(B, spot.x, T0 + 2000); assert(len < 480 && len >= sb.TIDE_FAR, '적의 총알이 물속에서 멈춘다 ' + len); assert(fire(B, spot.x, T0 + 3000, 180) > 550, '물 위로'); assert(fire(A, spot.x + 600, T0 + 4000) > 390, '내 총알은 그대로'); p[A].u = 4; go(r, A, T0 + 5000, [{ t: 'ult' }]); assert.strictEqual(p[A].u, 4, '차 있는 동안 또 쓰지 않는다'); go(r, A, T0 + 7100); assert(!r.tide, '7초 뒤 빠진다'); }
  { const r = room(), A = r.add(0, spot.x, spot.y); r.ph = 'lobby'; r.pl[A].c = 'bolt'; go(r, A, T0, [{ t: 'pick', char: 'sumbi' }]); assert.strictEqual(r.pl[A].c, 'bolt', '시즌 4 전에는 고를 수 없다'); for (let n = 0; n < 300; n++) { const b = { t: 0 }; sb.botChar(r, b); assert(b.c !== 'sumbi'); } sb.SUMBI_AT = 0; go(r, A, T0 + 50, [{ t: 'pick', char: 'sumbi' }]); assert.strictEqual(r.pl[A].c, 'sumbi'); sb.SUMBI_AT = Infinity; }
  use(MAPS1); console.log('숨비의 스킬 네 가지 점검 통과');
}
{ // 단과 그믐
  use(MAPS); const T0 = 1e6, go = (r, id, now, evs = [], me = {}) => sb.step(r, id, me, evs, now), g = MAPS.depot, ev = (r, t) => r.ev.filter(e => e.t === t);
  const room = () => { const r = sb.newRoom(); Object.assign(r, { map: 'depot', ph: 'live', end: T0 + 9e4, sp: 1, zt: T0 }); let n = 0; r.add = (t, x, y, a = 0, c = 'bolt') => { const id = 'd' + ++n; r.pl[id] = { n: id, t, c, x, y, z: 0, gz: 0, a, hp: 100, al: true, k: 0, d: 0, cr: 0, w: 'rifle', sk: [1, 1, 1], u: 4, seen: 1e12, rs: 0 }; return id; }; return r; };
  const { x: X, y: Y } = (() => { const r = room(); for (let y = 300; y < g.H - 300; y += 10) for (let x = 300; x < g.W - 700; x += 10) if ([-60, -30, 0, 30, 60].every(o => sb.clear(r, x, y + o, x + 580, y + o)) && [0, 100, 200, 300, 400, 560].every(o => !sb.inWall(r, x + o, y, 50) && g.top(x + o, y) <= 0)) return { x, y }; })();
  { // 단 Q: 앞에서 온 총알만 벤다. 옆과 뒤, 스킬, 칼은 못 막고, 그동안 못 쏜다
    const r = room(), A = r.add(0, X + 200, Y, 0, 'dan'), B = r.add(1, X + 400, Y, Math.PI), p = r.pl, hit = (x, y, src, ms = 100) => { Object.assign(p[B], { x, y }); p[A].hp = 100; sb.hurt(r, p[B], p[A], 30, src, 'body', T0 + ms); return p[A].hp; };
    go(r, A, T0, [{ t: 'use', k: 0 }]); assert(p[A].jammed === T0 + sb.PARRY_MS && ev(r, 'kit').length === 1); assert.deepStrictEqual([hit(X + 400, Y, 'rifle'), hit(X, Y, 'rifle'), hit(X + 200, Y + 50, 'rifle'), hit(X + 400, Y, 'boom'), hit(X + 240, Y, 'knife')], [100, 70, 70, 70, 70]); assert.strictEqual(ev(r, 'parry').length, 1);
    const q = ev(r, 'shot').length; go(r, A, T0 + 200, [{ t: 'shot', x1: X, y1: Y, x2: X + 9, y2: Y }]); assert.strictEqual(ev(r, 'shot').length, q); assert.strictEqual(hit(X + 400, Y, 'rifle', sb.PARRY_MS + 1), 70, '1.5초 뒤에는 맞는다'); }
  { // 단 E, C: 칼자국은 지나간 누구나 한 번만 베고, 단은 안 베인다. 타고 가면 사라지고, 없으면 닳지 않는다
    const r = room(), A = r.add(0, X, Y, 0, 'dan'), B = r.add(1, X + 200, Y, Math.PI), M = r.add(0, X + 20, Y + 20), p = r.pl, walk = (id, x, ms) => { p[id].x = x; go(r, A, T0 + ms); };
    go(r, A, T0 - 5000, [{ t: 'use', k: 2 }]); assert.strictEqual(p[A].sk[2], 1); go(r, A, T0, [{ t: 'use', k: 1 }]); const z = r.tools[0]; assert.deepStrictEqual([z.x, z.y, z.r], [X + 60, Y, 50]); walk(B, X + 60, 200); assert.strictEqual(p[B].hp, 100, '0.4초 뒤부터 벤다'); walk(B, X + 90, 450); assert.strictEqual(p[B].hp, 100);
    walk(B, X + 30, 550); assert.strictEqual(p[B].hp, 100 - sb.SLIT_DMG, '빨리 지나가도 베인다'); walk(B, X + 90, 650); assert.strictEqual(p[B].hp, 40, '한 번만'); walk(M, X + 40, 700); walk(M, X + 80, 800); assert.strictEqual(p[M].hp, 40, '우리 편도'); walk(A, X + 90, 900); walk(A, X - 40, 1000); assert.strictEqual(p[A].hp, 100);
    p[A].kitCD = []; go(r, A, T0 + 1200, [{ t: 'use', k: 2 }]); assert.deepStrictEqual([p[A].x, p[A].y, r.tools.length], [X + 60, Y, 0]); assert.strictEqual(ev(r, 'dash').length, 1); }
  { // 단 X: 1.2초 뒤 긋고 1.7초에 꽂는다. 꽂기 전에 쓰러뜨리면 아무도 안 베이고, 선을 벗어나도 안 베인다
    const set = () => { const r = room(); return { r, p: r.pl, A: r.add(0, X, Y, 0, 'dan'), B: r.add(1, X + 300, Y + 20), M: r.add(0, X + 200, Y), F: r.add(1, X + 300, Y + 40) }; };
    let { r, p, A, B, M, F } = set(); go(r, A, T0, [{ t: 'ult' }]); const L = r.tools[0].r; assert(L >= 1150 && L <= 1200 && p[A].u === 0 && p[A].x === X, L); go(r, A, T0 + 1100); assert.strictEqual(p[A].x, X); go(r, A, T0 + 1210); assert(p[A].x === X + L && p[B].hp === 100); p[B].ar = 50; p[B].arm = T0 + 9e4; go(r, A, T0 + 1710); assert.deepStrictEqual([A, B, M, F].map(k => p[k].al), [true, false, false, true], '방탄복에 피해 절반이어도 한 번에 쓰러진다'); assert.deepStrictEqual([...ev(r, 'sheath')[0].v.slice(5)], [B, M]);
    ({ r, p, A, B, M, F } = set()); go(r, A, T0, [{ t: 'ult' }]); go(r, A, T0 + 1210); sb.hurt(r, p[F], p[A], 200, 'rifle', 'body', T0 + 1400); go(r, B, T0 + 1710); assert.strictEqual(p[B].hp, 100);
    ({ r, p, A, B, M, F } = set()); r.br.push({ id: 1, team: 1, hp: 99, r: [X + 30, Y - 50, 18, 100], end: T0 + 9e4 }); go(r, A, T0, [{ t: 'ult' }]); assert.strictEqual(p[A].u, 4, '바로 앞이 막혔으면 닳지 않는다'); }
  { // 그믐 Q: 1초 뒤 겨눈 우리 편의 등 뒤로. 우리 편이 쓰러지면 끊긴다
    const r = room(), A = r.add(0, X, Y, 0, 'geumeum'), M = r.add(0, X + 400, Y), N = r.add(0, X + 10, Y + 300), p = r.pl; go(r, A, T0, [{ t: 'use', k: 0 }]); assert.strictEqual(r.tools[0].to[0], M); go(r, A, T0 + 900); assert.strictEqual(p[A].x, X); go(r, A, T0 + 1010); assert.deepStrictEqual([p[A].x, p[A].y], [X + 370, Y]); assert(ev(r, 'shade').some(e => e.v[0] === 1));
    const q = room(), C = q.add(0, X, Y, 0, 'geumeum'), D = q.add(0, X + 400, Y), E = q.add(1, X + 500, Y); go(q, C, T0, [{ t: 'use', k: 0 }]); sb.hurt(q, q.pl[E], q.pl[D], 200, 'rifle', 'body', T0 + 500); go(q, C, T0 + 1010); assert.strictEqual(q.pl[C].x, X); const o = room(), S = o.add(0, X, Y, 0, 'geumeum'); go(o, S, T0, [{ t: 'use', k: 0 }]); assert.strictEqual(o.pl[S].sk[0], 1, '우리 편이 없으면 닳지 않는다'); }
  { // 그믐 E: 0.5초 뒤부터 0.9초마다 8. 한 대 맞으면 사라진다. 우리 편은 못 지운다
    const r = room(), A = r.add(0, X, Y, 0, 'geumeum'), B = r.add(1, X + 300, Y), M = r.add(0, X, Y + 40), p = r.pl; go(r, A, T0, [{ t: 'use', k: 1 }]); for (let ms = 100; ms <= 1600; ms += 100) go(r, A, T0 + ms); assert.strictEqual(p[B].hp, 100 - 2 * sb.SHADE_DMG); const id = r.tools[0].to[0]; go(r, M, T0 + 1610, [{ t: 'khit', id }]); assert.strictEqual(r.tools.length, 1); go(r, B, T0 + 1620, [{ t: 'khit', id }]); assert(!r.tools.length); }
  { // 그믐 C: 쓰러진 적이 있어야 하고, 봇이 속고, 쏘거나 맞으면 풀린다
    const r = room(), A = r.add(0, X, Y, 0, 'geumeum'), B = r.add(1, X + 300, Y), D = r.add(1, X + 500, Y), p = r.pl; go(r, A, T0, [{ t: 'use', k: 2 }]); assert.strictEqual(p[A].sk[2], 1); sb.hurt(r, p[A], p[D], 200, 'rifle', 'body', T0); go(r, A, T0 + 100, [{ t: 'use', k: 2 }]); assert.deepStrictEqual([...r.tools[0].to], [D]); assert(go(r, B, T0 + 110).tools.some(z => z[3] === 'geumeum2' && z[6][0] === D && z[10] === A), '화면이 가짜 모습을 안다');
    go(r, A, T0 + 200, [{ t: 'shot', x1: X, y1: Y, x2: X + 9, y2: Y }]); assert(!r.tools.length && ev(r, 'unmask').length === 1); p[A].sk = [1, 1, 1]; p[A].kitCD = []; go(r, A, T0 + 300, [{ t: 'use', k: 2 }]); assert.strictEqual(r.tools.length, 1); sb.hurt(r, p[B], p[A], 5, 'rifle', 'body', T0 + 400); assert(!r.tools.length); }
  { // 그믐 X: 쓰러진 사람만큼, 많아도 셋. 걸어가 베고, 총으로 부술 수 있고, 그믐이 쓰러지면 흩어진다
    const r = room(), A = r.add(0, X, Y, 0, 'geumeum'), B = r.add(1, X + 300, Y), dead = [0, 1, 1, 0].map((t, i) => r.add(t, X + 60 * i, Y)), p = r.pl; go(r, A, T0, [{ t: 'ult' }]); assert.strictEqual(p[A].u, 4, '쓰러진 사람이 없으면 닳지 않는다'); for (const k of dead) sb.wound(r, null, p[k], 200, 'boom', 'body', T0); p[A].u = 4; go(r, A, T0 + 10, [{ t: 'ult' }]); const K = () => r.tools.filter(z => z.key === 'geumeum3'); assert.strictEqual(K().length, 3); assert.strictEqual(new Set(K().map(z => z.x + ',' + z.y)).size, 3);
    for (let ms = 100; ms < 3600 && p[B].hp === 100; ms += 100) go(r, A, T0 + ms); assert.strictEqual(p[B].hp, 100 - sb.ARMY_DMG, '걸어가서 벤다'); const id = K()[0].to[0]; let n = 0; while (K().some(z => z.to[0] === id) && n < 9) { go(r, B, T0 + 3600 + n, [{ t: 'khit', id }]); n++; } assert(n > 1 && n < 9 && K().length === 2); sb.wound(r, p[B], p[A], 200, 'rifle', 'body', T0 + 3700); go(r, B, T0 + 3710); assert(!K().length); }
  console.log('단과 그믐 점검 통과');
}
{ // 카엘과 유스티아
  use(MAPS); const T0 = 1e6, go = (r, id, now, evs = [], me = {}) => sb.step(r, id, me, evs, now), g = MAPS.depot, ev = (r, t) => r.ev.filter(e => e.t === t);
  const room = () => { const r = sb.newRoom(); Object.assign(r, { map: 'depot', ph: 'live', end: T0 + 9e4, sp: 1, zt: T0 }); let n = 0; r.add = (t, x, y, a = 0, c = 'bolt') => { const id = 'k' + ++n; r.pl[id] = { n: id, t, c, x, y, z: 0, gz: 0, a, hp: 100, al: true, k: 0, d: 0, cr: 0, w: 'rifle', sk: [1, 1, 1], u: 4, seen: 1e12, rs: 0 }; return id; }; return r; };
  const { x: X, y: Y } = (() => { const r = room(); for (let y = 300; y < g.H - 300; y += 10) for (let x = 300; x < g.W - 700; x += 10) if ([-60, -30, 0, 30, 60].every(o => sb.clear(r, x, y + o, x + 580, y + o)) && [0, 100, 200, 300, 400, 560].every(o => !sb.inWall(r, x + o, y, 50) && g.top(x + o, y) <= 0)) return { x, y }; })();
  const wall = (r, x) => r.br.push({ id: 1, team: 1, hp: 99, r: [X + x, Y - 90, 18, 180], end: T0 + 9e4 }), at = (p, x, y = Y) => Object.assign(p, { x, y });
  { // 카엘 Q: 달이 있는 쪽에서 온 총알만 막고, 다섯 발이면 부서진다. 산탄은 한 발로 센다
    const r = room(), A = r.add(0, X + 200, Y, 0, 'kael'), B = r.add(1, X + 400, Y), p = r.pl, hit = (x, ms, src = 'rifle') => { at(p[B], x); p[A].hp = 100; sb.hurt(r, p[B], p[A], 30, src, 'body', T0 + ms); return p[A].hp; };
    go(r, A, T0, [{ t: 'use', k: 0 }]); assert.deepStrictEqual([hit(X + 400, 10), hit(X, 20), hit(X + 400, 30, 'boom')], [100, 70, 70]); assert.deepStrictEqual([hit(X + 400, sb.MOON_LAP / 2), hit(X, sb.MOON_LAP / 2)], [70, 100], '반 바퀴 뒤에는 뒤쪽을 막는다'); assert.strictEqual(hit(X, sb.MOON_LAP / 2), 100, '같은 산탄'); assert.strictEqual(r.tools[0].to[0], 3); assert.deepStrictEqual([0, 1, 2].map(k => hit(X + 400, sb.MOON_LAP + k)), [100, 100, 100]); assert.strictEqual(hit(X + 400, sb.MOON_LAP + 3), 70, '부서졌다'); assert.strictEqual(ev(r, 'moon').map(e => e.v[3]).join(), '4,3,2,1,0'); }
  { // 카엘 E: 여섯 발은 나가지 않고 돌다가, 날리면 처음 닿는 적 한 사람에게 모두. 벽 뒤는 안 맞는다
    const r = room(), A = r.add(0, X, Y, 0, 'kael'), B = r.add(1, X + 300, Y), C = r.add(1, X + 400, Y), p = r.pl, shot = { t: 'shot', x1: X, y1: Y, x2: X + 300, y2: Y }, sling = { t: 'sling', x: X + 500, y: Y, h: 24 };
    go(r, A, T0, [{ t: 'use', k: 1 }, sling]); assert.strictEqual(r.tools.length, 1, '빈 채로는 안 날아간다'); for (let i = 0; i < 6; i++) go(r, A, T0 + 100 + i * 100, [shot, { t: 'hit', target: B, part: 'body' }]); assert.deepStrictEqual([p[B].hp, ev(r, 'shot').length, r.tools[0].to[0]], [100, 0, 6]); go(r, A, T0 + 800, [shot, { t: 'hit', target: B, part: 'body' }]); assert(p[B].hp < 100 && ev(r, 'shot').length === 1, '일곱째 발은 보통처럼'); p[B].hp = 100;
    go(r, A, T0 + 900, [sling]); assert.deepStrictEqual([p[B].hp, p[C].hp, r.tools.length], [10, 100, 0]); const w = room(), D = w.add(0, X, Y, 0, 'kael'), E = w.add(1, X + 300, Y); go(w, D, T0, [{ t: 'use', k: 1 }]); go(w, D, T0 + 100, [shot]); wall(w, 100); go(w, D, T0 + 200, [sling]); assert.strictEqual(w.pl[E].hp, 100); }
  { // 카엘 C: 묶인 적은 거리를 못 바꾸고 둘레로는 걷는다. 카엘이 움직여도 끌려오지 않고, 가려지면 끊긴다
    const r = room(), A = r.add(0, X, Y, 0, 'kael'), B = r.add(1, X + 300, Y), p = r.pl, say = (x, y, ms) => go(r, B, T0 + ms, [], { x, y, z: 0, a: 0, sp: sb.tok(r, p[B]), fn: p[B].fn || 0 }); go(r, A, T0, [{ t: 'use', k: 2 }]); assert.strictEqual(r.tools[0].to[0], B);
    say(X + 300, Y, 100); say(X + 270, Y, 400); assert.strictEqual(p[B].x, X + 270, '조금은 봐준다'); say(X + 220, Y, 800); assert.strictEqual(p[B].x, X + 270, '더는 못 다가온다'); at(p[A], X + 60); go(r, A, T0 + 900); assert.strictEqual(p[B].x, X + 270); say(X + 268, Y + 30, 1200); assert.strictEqual(p[B].y, Y + 30, '둘레로는 걷는다'); wall(r, 150); go(r, A, T0 + 1300); assert(!sb.ringOf(r, B, T0 + 1300)); say(X + 230, Y + 30, 1800); assert.strictEqual(p[B].x, X + 230);
    const o = room(), S = o.add(0, X, Y, 0, 'kael'); go(o, S, T0, [{ t: 'use', k: 2 }]); assert.strictEqual(o.pl[S].sk[2], 1, '적이 없으면 닳지 않는다'); }
  { // 카엘 X: 지나가는 그림자 속의 우리 편만 안 보이고, 쏘면 드러난다
    const r = room(), A = r.add(0, X, Y, 0, 'kael'), M = r.add(0, X + 300, Y), B = r.add(1, X + 20, Y), p = r.pl, seen = (id, ms) => { go(r, A, T0 + ms); return !(p[id].inv > T0 + ms); }; go(r, A, T0, [{ t: 'ult' }]); assert.deepStrictEqual([seen(A, 700), seen(M, 700), seen(B, 700)], [false, true, true]);
    assert.deepStrictEqual([seen(A, 2500), seen(M, 2500)], [true, false], '그림자는 앞으로 간다'); go(r, M, T0 + 2600, [{ t: 'shot', x1: 0, y1: 0, x2: 1, y2: 1 }]); assert(seen(M, 2700)); }
  { // 유스티아 Q: 1초 뒤 체력이 똑같아진다. 가려지면 끊기고, 내 체력이 많으면 내가 손해다
    const set = (a, b) => { const r = room(), A = r.add(0, X, Y, 0, 'justia'), B = r.add(1, X + 300, Y); r.pl[A].hp = a; r.pl[B].hp = b; go(r, A, T0, [{ t: 'use', k: 0 }]); return { r, A, end: () => { go(r, A, T0 + 1010); return [r.pl[A].hp, r.pl[B].hp]; } }; }; let o = set(20, 100); go(o.r, o.A, T0 + 900); assert.strictEqual(o.r.pl[o.A].hp, 20); assert.deepStrictEqual(o.end(), [60, 60]); assert.deepStrictEqual(set(90, 30).end(), [60, 60]); o = set(20, 100); wall(o.r, 100); assert.deepStrictEqual(o.end(), [20, 100]); }
  { // 유스티아 E: 금지한 행동만, 어길 때마다 20, 한 사람에게 최대 60. 우리 편과 자신도 걸리고 밖은 괜찮다
    const run = (pick, act, mate) => { const r = room(), A = r.add(0, X, Y, 0, 'justia'), B = r.add(mate ? 0 : 1, X + 200, Y), p = r.pl; go(r, A, T0, [{ t: 'use', k: 1, range: 200, pick }]); assert.strictEqual(r.tools[0].to[0], pick); for (let ms = 100; ms < 5600; ms += 100) { act(p[B], ms); go(r, A, T0 + ms); } return 100 - p[B].hp; }; const pace = v => (q, ms) => { q.x = X + 200 + (Math.floor(ms / 1000) % 2 ? 1000 - ms % 1000 : ms % 1000) / 1000 * v; }, jump = (q, ms) => { q.z = ms % 1000 < 400 ? 20 : 0; }, load = (q, ms) => { q.hs = ms % 1000 < 500 ? 2 : 0; };
    assert.deepStrictEqual([run(0, pace(130)), run(0, pace(65)), run(0, jump), run(1, jump), run(1, pace(130)), run(2, load), run(2, jump), run(0, pace(130), 1)], [60, 0, 0, 60, 0, 60, 0, 60]); assert.strictEqual(run(1, (q, ms) => { jump(q, ms); q.x = X + 400; }), 0); assert.strictEqual(run(1, (q, ms) => jump(q, ms < 700 ? ms : 500)), 0, '0.7초 전에는 봐준다'); }
  { // 유스티아 C: 총으로 맞힌 적만 절반을 되받는다. 쓰러져도 남은 체력까지만 센다
    const r = room(), A = r.add(0, X, Y, 0, 'justia'), B = r.add(1, X + 300, Y), p = r.pl; go(r, A, T0, [{ t: 'use', k: 2 }]); sb.hurt(r, p[B], p[A], 40, 'rifle', 'body', T0 + 10); assert.deepStrictEqual([p[A].hp, p[B].hp], [60, 80]); sb.hurt(r, p[B], p[A], 20, 'boom', 'body', T0 + 20); assert.strictEqual(p[B].hp, 80); sb.hurt(r, p[B], p[A], 300, 'sniper', 'head', T0 + 30); assert.deepStrictEqual([p[A].al, p[B].hp], [false, 60]); const q = room(), C = q.add(0, X, Y, 0, 'justia'), D = q.add(1, X + 300, Y); go(q, C, T0, [{ t: 'use', k: 2 }]); sb.hurt(q, q.pl[D], q.pl[C], 40, 'rifle', 'body', T0 + 3100); assert.strictEqual(q.pl[D].hp, 100, '3초 뒤에는 그대로'); }
  { // 유스티아 X: 1초 뒤 맵 밖의 둘만의 법정. 밖과는 서로 못 다치게 하고, 못 나간다. 이기면 체력을 채우고, 끝까지 가면 덜 맞힌 쪽이 40. 끝나면 있던 자리로
    const set = (d = 380) => { const r = room(), A = r.add(0, X, Y, 0, 'justia'), B = r.add(1, X + d, Y, Math.PI), M = r.add(0, X + 20, Y + 30), F = r.add(1, X + 340, Y + 30); go(r, A, T0, [{ t: 'ult' }]); return { r, A, B, M, F, p: r.pl, xy: k => [r.pl[k].x, r.pl[k].y], hit: (a, b, n, ms) => { sb.hurt(r, r.pl[a], r.pl[b], n, 'rifle', 'body', T0 + ms); return r.pl[b].hp; } }; };
    let o = set(); assert.strictEqual(o.p[o.A].u, 0); assert.strictEqual(o.hit(o.M, o.B, 10, 500), 90, '예고 동안은 그대로'); go(o.r, o.A, T0 + 1010); const z = o.r.tools[0], C = g.court; assert.deepStrictEqual([o.xy(o.A), o.xy(o.B)], [[z.x - C.GATE, z.y], [z.x + C.GATE, z.y]], '양쪽 문에서 시작'); assert(z.x < -3000 && sb.sees(o.r, o.p[o.A], o.p[o.B]) && [o.A, o.B].every(k => !sb.inWall(o.r, ...o.xy(k), 14, 0)));
    assert.strictEqual(o.hit(o.A, o.B, 30, 1500), 90, '준비 1초 동안은 안 다친다'); go(o.r, o.A, T0 + 2010); assert.deepStrictEqual([o.hit(o.M, o.B, 10, 2100), o.hit(o.B, o.M, 10, 2100), o.hit(o.F, o.A, 10, 2100), o.hit(o.M, o.F, 10, 2100)], [90, 100, 100, 90]);
    const was = o.xy(o.B); at(o.p[o.B], X + 560); go(o.r, o.A, T0 + 2300); assert.deepStrictEqual(o.xy(o.B), was, '순간이동으로도 못 나간다'); assert.strictEqual(o.hit(o.A, o.B, 30, 2400), 60); o.hit(o.B, o.A, 20, 2500); go(o.r, o.A, T0 + 11900); assert.strictEqual(o.p[o.B].hp, 60); go(o.r, o.A, T0 + 12010); assert.deepStrictEqual([o.p[o.A].hp, o.p[o.B].hp, ev(o.r, 'verdict').at(-1).v[0], o.r.end], [100, 20, 2, T0 + 9e4], '덜 맞힌 쪽이 40, 다른 사람이 있으면 시계는 그대로'); assert.strictEqual(o.hit(o.B, o.A, 9, 12100), 100, '판결 뒤에는 안 다친다');
    go(o.r, o.A, T0 + 13250); assert.deepStrictEqual([o.xy(o.A), o.xy(o.B), sb.walls(o.r).length], [[X, Y], [X + 380, Y], g.walls.length], '있던 자리로'); assert.strictEqual(o.hit(o.M, o.B, 5, 13300), 15, '끝나면 풀린다');
    o = set(); o.p[o.A].dv = 1; go(o.r, o.A, T0 + 1010); go(o.r, o.A, T0 + 2010); o.hit(o.B, o.A, 200, 2100); assert.deepStrictEqual([o.r.dd.x, o.r.dr[0].x], [X, X], '장치와 총은 들어가기 전 자리에'); o.p[o.B].hp = 10; wall(o.r, 370); go(o.r, o.B, T0 + 2300); assert.deepStrictEqual([o.p[o.A].al, o.p[o.B].hp], [false, 100], '지목된 적이 이길 수도 있다'); go(o.r, o.B, T0 + 3600); assert(!o.r.br.some(b => sb.inRect(...o.xy(o.B), 13, b.r)) && Math.hypot(o.p[o.B].x - X - 380, o.p[o.B].y - Y) < 90, '자리가 막혔으면 바로 옆으로');
    o = set(); wall(o.r, 150); go(o.r, o.A, T0 + 900); go(o.r, o.A, T0 + 1010); assert(ev(o.r, 'verdict')[0].v[0] === 0 && !ev(o.r, 'court').length, '숨으면 피한다'); o = set(200); go(o.r, o.A, T0 + 1010); go(o.r, o.A, T0 + 12010); go(o.r, o.A, T0 + 13300); assert.deepStrictEqual([o.p[o.A].hp, o.p[o.B].hp, o.p[o.B].x], [100, 100, X + 200], '비기면 아무 일도 없다');
    o = set(); go(o.r, o.A, T0 + 1010); delete o.p[o.A]; go(o.r, o.B, T0 + 1500); assert.strictEqual(o.p[o.B].x, X + 380, '상대가 나가면 돌아온다'); o = set(); delete o.p[o.M]; delete o.p[o.F]; for (let t = 1010; t < 12000; t += 500) go(o.r, o.A, T0 + t); assert(o.r.end - T0 - 9e4 > 9900 && o.r.end - T0 - 9e4 < 11001, '둘만 남았으면 시계가 멈춘다');
    o = set(); o.p[o.B].bot = 1; go(o.r, o.A, T0 + 1010); go(o.r, o.A, T0 + 2010); const c = [z.x - C.P, z.y - C.P * .7 - 60]; Object.assign(o.p[o.A], { x: c[0], y: c[1], ox: c[0], oy: c[1] }); Object.assign(o.p[o.B], { x: c[0], y: z.y }); const b = o.p[o.B], rt = o.r.tools[0]; assert(!sb.sees(o.r, b, o.p[o.A])); for (let i = 0; i < 60 && !sb.sees(o.r, b, o.p[o.A]); i++) { sb.courtHunt(o.r, b, rt, 100, T0 + 2100); assert(!sb.inWall(o.r, b.x, b.y, 13, 0)); } assert(sb.sees(o.r, b, o.p[o.A]), '봇은 기둥을 돌아 상대를 찾는다');
    o = set(); go(o.r, o.A, T0 + 1010); go(o.r, o.A, T0 + 2010); o.p[o.A].ar = 10; const sh = () => o.r.tools[0].to[6]; assert.deepStrictEqual([o.hit(o.B, o.A, 20, 2100), sh(), o.p[o.A].ar], [100, 5, 10], '유스티아의 방어막이 먼저 받는다'); assert.deepStrictEqual([o.hit(o.B, o.A, 20, 2200), sh(), o.p[o.A].ar], [95, 0, 0], '그다음 방탄복, 체력'); assert.strictEqual(o.hit(o.A, o.B, 10, 2300), 90, '상대는 방어막이 없다');
    o = set(); go(o.r, o.A, T0 + 1010); go(o.r, o.A, T0 + 2010); o.hit(o.B, o.A, 5, 2100); go(o.r, o.A, T0 + 12010); assert.strictEqual(o.p[o.A].hp, 60, '판결의 피해는 방어막으로 못 막는다'); go(o.r, o.A, T0 + 13250); assert.strictEqual(o.hit(o.F, o.A, 10, 13300), 50, '끝나면 방어막도 없다');
    o = set(460); assert.strictEqual(o.p[o.A].u, 4, '20m보다 멀면 닳지 않는다'); }
  { // 봇: 금지된 곳에서는 천천히 걷고, 궤도에 묶이면 거리를 지킨다
    const r = room(), A = r.add(0, X, Y, 0, 'kael'), B = r.add(1, X + 300, Y), b = r.pl[B]; Object.assign(b, { law: T0 + 100 }); assert.strictEqual(sb.botStep(b, 100, T0) * 2, sb.botStep(Object.assign({}, b, { law: 0 }), 100, T0)); go(r, A, T0, [{ t: 'use', k: 2 }]); at(b, X + 250, Y + 20); sb.botBound(r, B, b, X + 300, Y, T0 + 100); assert(Math.abs(Math.hypot(b.x - X, b.y - Y) - 300) < .01); }
  console.log('카엘과 유스티아 점검 통과');
}
{ // 템포
  use(MAPS); const T0 = 1e6, go = (r, id, now, evs = [], me = {}) => sb.step(r, id, me, evs, now), g = MAPS.depot, ev = (r, t) => r.ev.filter(e => e.t === t);
  const room = () => { const r = sb.newRoom(); Object.assign(r, { map: 'depot', ph: 'live', end: T0 + 9e4, sp: 1, zt: T0 }); let n = 0; r.add = (t, x, y, a = 0, c = 'bolt') => { const id = 't' + ++n; r.pl[id] = { n: id, t, c, x, y, z: 0, gz: 0, a, hp: 100, al: true, k: 0, d: 0, cr: 0, w: 'rifle', sk: [1, 1, 1], u: 4, seen: 1e12, rs: 0 }; return id; }; return r; };
  const { x: X, y: Y } = (() => { const r = room(); for (let y = 300; y < g.H - 300; y += 10) for (let x = 300; x < g.W - 700; x += 10) if ([-60, -30, 0, 30, 60].every(o => sb.clear(r, x, y + o, x + 400, y + o)) && [0, 100, 200, 300, 400].every(o => !sb.inWall(r, x + o, y, 50) && g.top(x + o, y) <= 0)) return { x, y }; })();
  const wall = (r, x) => r.br.push({ id: 1, team: 1, hp: 99, r: [X + x, Y - 90, 18, 180], end: T0 + 9e4 });
  { // Q: 세 걸음까지, 너무 빨리 누르면 무시
    const r = room(), A = r.add(0, X, Y, 0, 'tempo'), B = r.add(1, X + 300, Y); go(r, A, T0, [{ t: 'use', k: 0 }]); go(r, A, T0 + 100, [{ t: 'beat' }]); assert.strictEqual(r.tools[0].to[0], 1); for (const t of [500, 1000, 1500]) go(r, A, T0 + t, [{ t: 'beat' }]); assert.strictEqual(r.tools[0].to[0], 3); assert.strictEqual(ev(r, 'beat').length, 2, '세 번까지'); go(r, B, T0 + 1600, [{ t: 'beat' }]); assert.strictEqual(ev(r, 'beat').length, 2, '다른 캐릭터는 못 씀'); }
  { // E: 보이는 적에게만 걸리고, 가려지면 끊긴다
    const r = room(), A = r.add(0, X, Y, 0, 'tempo'), B = r.add(1, X + 300, Y, Math.PI); go(r, A, T0, [{ t: 'use', k: 1 }]); assert.strictEqual(r.tools.map(o => o.key + o.to[0]).join(), 'tempo1' + B); wall(r, 150); go(r, A, T0 + 300); assert(!r.tools.some(o => o.key === 'tempo1' && o.end > T0 + 300), '벽'); const q = room(), C = q.add(0, X, Y, 0, 'tempo'); q.add(1, X + 300, Y); wall(q, 150); go(q, C, T0, [{ t: 'use', k: 1 }]); assert(!(q.tools || []).length); assert.strictEqual(q.pl[C].sk[1], 1, '적이 없으면 닳지 않는다'); }
  { // C: 8초
    const r = room(), A = r.add(0, X, Y, 0, 'tempo'); go(r, A, T0, [{ t: 'use', k: 2 }]); go(r, A, T0 + 7900); assert.strictEqual(r.tools.length, 1); go(r, A, T0 + 8100); assert(!r.tools.some(o => o.end > T0 + 8100)); }
  const show = (act = () => {}, d = 200, w = 0) => { const r = room(), A = r.add(0, X, Y, 0, 'tempo'), B = r.add(1, X + d, Y), M = r.add(0, X + 100, Y + 20), p = r.pl; if (w) wall(r, w); go(r, A, T0, [{ t: 'ult' }]); for (let t = 50; t < 4600; t += 50) { act(t, p[B], p[A], d); go(r, A, T0 + t); } return [p[B].hp, p[M].hp, r]; };
  { const [foe, mate, r] = show(); assert(foe <= 0 && mate === 100, '가만히 서 있으면 35씩 세 번, 우리 편은 안 맞는다'); assert.strictEqual(ev(r, 'sweep').length, 3);
    const beatAt = (t, i, d) => Math.abs(t - (1000 + i * 1000 + d / .5)) < 200;
    assert.strictEqual(show((t, b, a, d) => { b.z = beatAt(t, 0, d) || beatAt(t, 2, d) ? 20 : 0; b.cz = beatAt(t, 1, d) ? 1 : 0; })[0], 100, '뛰고, 앉고, 뛰면 안 맞는다'); assert.strictEqual(show((t, b) => { b.cz = 1; })[0], 30, '앉아만 있으면 두 번 맞는다');
    assert.strictEqual(show(() => {}, 260)[0], 100, '12m 밖'); assert.strictEqual(show(() => {}, 200, 150)[0], 100, '벽 뒤'); assert(show((t, b, a) => { if (t > 1700) a.al = false; })[0] > 0, '쓰러뜨리면 멈춘다'); }
  console.log('템포 점검 통과');
}
{ // 이음
  use(MAPS); const T0 = 1e6, go = (r, id, now, evs = [], me = {}) => sb.step(r, id, me, evs, now), ev = (r, t) => r.ev.filter(e => e.t === t), D = 180 / Math.PI;
  const room = (map = 'depot') => { const r = sb.newRoom(); Object.assign(r, { map, ph: 'live', end: T0 + 9e4, sp: 1, zt: T0 }); let n = 0; r.add = (t, x, y, a = 0, c = 'bolt') => { const id = 'i' + ++n; r.pl[id] = { n: id, t, c, x, y, z: 0, gz: 0, a, hp: 100, al: true, k: 0, d: 0, cr: 0, w: 'rifle', sk: [1, 1, 1], u: 4, seen: 1e12, rs: 0, mt: T0 }; return id; }; return r; };
  const seed = (() => { let v = 7; return () => (v = v * 16807 % 2147483647) / 2147483647; })();
  for (const id in MAPS) { const g = MAPS[id], r = room(id); let got = 0, big = 0; // 어느 맵이든 문은 벽 앞의, 설 수 있고 걸어서 닿는 자리에만 선다
    for (let i = 0; i < 60; i++) { const x = 100 + seed() * (g.W - 200), y = 100 + seed() * (g.H - 200); if (sb.inWall(r, x, y, 16, 0)) continue; for (const [k, far] of [['ieum0', 400], ['ieum3', 600]]) { const o = g.gateNear(g, sb.walls(r), sb.boxes(r, g), k, x, y, 0, far); if (!o) continue; k === 'ieum0' ? got++ : big++; const c = Math.cos(o[2]), s = Math.sin(o[2]); assert(!sb.inWall(r, o[0] + c * 4, o[1] + s * 4, 14, o[3]) && sb.inWall(r, o[0] - c * 20, o[1] - s * 20, 1, o[3]), id + ' ' + o); } }
    assert(got > 12 && big > 12, id + ' ' + got + ' ' + big); }
  const g = MAPS.depot, spot = (r, key, n) => { for (let i = 0, a = []; i < 900; i++) { const x = 200 + seed() * (g.W - 400), y = 200 + seed() * (g.H - 400), o = g.gateNear(g, g.walls, null, key, x, y, 0, 300); if (!o || !sb.gateFree(r, o) || a.some(q => Math.hypot(q[0] - o[0], q[1] - o[1]) < 700)) continue; const f = d => [o[0] + Math.cos(o[2]) * d, o[1] + Math.sin(o[2]) * d]; if (![40, 90, 140, 200].every(d => !sb.inWall(r, ...f(d), 18, 0)) || !sb.clear(r, ...f(3), ...f(200)) || g.top(...f(120)) > 0) continue; o.f = f; a.push(o); if (a.length === n) return a; } throw Error('자리 없음'); };
  const face = (r, id, o, d) => Object.assign(r.pl[id], { x: o.f(d)[0], y: o.f(d)[1], ox: o.f(d)[0], oy: o.f(d)[1], a: o[2] + Math.PI });
  const link = (c = 'ieum') => { const r = room(), A = r.add(0, 0, 0, 0, c), [P, Q] = spot(r, 'ieum0', 2); face(r, A, P, 150); go(r, A, T0, [{ t: 'use', k: 0 }]); face(r, A, Q, 150); go(r, A, T0 + 500, [{ t: 'link2' }]); return { r, A, z: r.tools[0], P, Q }; };
  { // 코빈이 훔친 잇는 문: E로 첫 문, 이어 누르면 짝이 놓인다
    const r = room(), A = r.add(0, 0, 0, 0, 'corvin'), [P, Q] = spot(r, 'ieum0', 2), p = r.pl[A]; p.loot = ['ieum', 0]; p.sk = [1, 1, 1]; face(r, A, P, 150); go(r, A, T0, [{ t: 'use', k: 1 }]); face(r, A, Q, 150); go(r, A, T0 + 500, [{ t: 'link2' }]);
    assert(r.tools[0].to[1]); assert.strictEqual([p.c, p.sk[1]].join(), 'corvin,0');
    const [B, C] = spot(r, 'ieum3', 2); r.tools = []; p.loot = ['ieum', 3]; p.sk[1] = 1; face(r, A, B, 100); go(r, A, T0 + 900, [{ t: 'use', k: 1, at: C.f(60) }]); assert.strictEqual(r.tools.filter(z => z.key === 'ieum3').length, 1, '훔친 큰 문'); }
  { const { r, A, z, P, Q } = link(); assert(z.to[0] && z.to[1] && ev(r, 'gate')[0].v[0] === 0); assert(Math.hypot(z.to[0][0] - P[0], z.to[0][1] - P[1]) < 60 && z.to[0][2] === P[2]); assert.strictEqual(r.pl[A].sk[0], 0);
    z.to[0].f = P.f; z.to[1].f = Q.f; const at = (o, d) => [o[0] + Math.cos(o[2]) * d, o[1] + Math.sin(o[2]) * d], B = r.add(1, ...at(z.to[0], 10)), b = r.pl[B], say = (p, ms) => { go(r, B, T0 + ms, [], { x: Math.round(p[0]), y: Math.round(p[1]), z: 0, a: 0, sp: sb.tok(r, b), fn: b.fn || 0 }); return Math.hypot(b.x - p[0], b.y - p[1]) < 2; };
    assert(!say(at(z.to[1], 12), 900), '열리기 전에는 못 지나간다'); assert(say(at(z.to[1], 12), 1600), '적도 지나간다'); assert.strictEqual(ev(r, 'gate').at(-1).v[0], 1); assert(say(at(z.to[0], 12), 1800), '되돌아올 수도 있다'); assert(!say(at(z.to[1], 330), 1900), '문에서 먼 자리로는 못 간다'); go(r, A, T0 + 13600); say(at(z.to[0], 12), 14000); assert(!say(at(z.to[1], 12), 14600), '닫힌 뒤'); }
  { // 문으로 쏘기: 문틀 안에 보이는 적만 맞는다. 벽 옆에 선 적은 안 맞는다
    const shot = (side, ms = 1700, turn = 0) => { const { r, A, z } = link(), [P, Q] = z.to, p = r.pl[A], B = r.add(1, Q[0] + Math.cos(Q[2]) * 120 - Math.sin(Q[2]) * side, Q[1] + Math.sin(Q[2]) * 120 + Math.cos(Q[2]) * side); Object.assign(p, { x: P[0] + Math.cos(P[2]) * 100, y: P[1] + Math.sin(P[2]) * 100, a: P[2] + Math.PI + turn }); p.ox = p.x; p.oy = p.y; go(r, A, T0 + ms, [{ t: 'shot', x1: 0, y1: 0, x2: P[0], y2: P[1] }, { t: 'hit', target: B, part: 'body' }]); return r.pl[B].hp; };
    assert(shot(0) < 100); assert.deepStrictEqual([shot(140), shot(0, 1200), shot(0, 14000), shot(0, 1700, 2)], [100, 100, 100, 100], '문틀 밖, 열리기 전, 닫힌 뒤, 등 돌린 채'); }
  { // 엿보는 창: 쏠 수는 있어도 지나갈 수는 없다
    const r = room(), A = r.add(0, 0, 0, 0, 'ieum'), p = r.pl[A]; let z; for (let i = 0; i < 400 && !z; i++) { const o = spot(r, 'ieum1', 1)[0]; face(r, A, o, 60); if (sb.gateAt(r, p, 'ieum1')) { go(r, A, T0, [{ t: 'use', k: 1 }]); z = r.tools[0]; } } const [P, Q] = z.to; assert(Math.abs(Math.cos(P[2]) + Math.cos(Q[2])) < 1e-6, '같은 벽의 반대쪽');
    const B = r.add(1, Q[0] + Math.cos(Q[2]) * 14, Q[1] + Math.sin(Q[2]) * 14); r.ph = 'live'; assert(sb.gateView(r, p, r.pl[B], T0 + 1500) && !sb.gateView(r, p, r.pl[B], T0 + 7600)); go(r, A, T0 + 2000, [], { x: r.pl[B].x, y: r.pl[B].y, z: 0, a: 0, sp: sb.tok(r, p), fn: 0 }); assert(!ev(r, 'gate').some(e => e.v[0] === 1), '창은 지나가는 문이 아니다'); }
  { // 끝없는 낙하: 0.8초 뒤에 남아 있는 사람은 누구나 2초 동안 묶인다. 다치지 않는다
    const r = room(), [o] = spot(r, 'ieum0', 1), A = r.add(0, 0, 0, 0, 'ieum'); face(r, A, o, 20); r.pl[A].a = o[2]; const at = d => o.f(20 + d), B = r.add(1, ...at(150)), M = r.add(0, ...at(130)), F = r.add(1, ...at(20)); go(r, A, T0, [{ t: 'use', k: 2, range: 150 }]); go(r, A, T0 + 700); assert.strictEqual(r.tools[0].to.length, 0); go(r, A, T0 + 850); assert.strictEqual(r.tools[0].to.join(), B + ',' + M); assert(r.pl[B].root > T0 + 2700 && !(r.pl[F].root > 0) && r.pl[B].hp === 100); r.pl[B].root = 0; go(r, A, T0 + 1000); assert.strictEqual(r.tools[0].to.join(), M, '풀려나면 떨어지지 않는다'); }
  { // 큰 문: 지도에서 고른 자리의 벽. 이상한 값은 무시하고 점수도 안 닳는다
    const r = room(), [P, Q] = spot(r, 'ieum3', 2), A = r.add(0, 0, 0, 0, 'ieum'); face(r, A, P, 100); for (const at of [undefined, 'x', [NaN, 1], [1e9, 1e9]]) go(r, A, T0, [{ t: 'ult', at }]); assert.strictEqual(r.pl[A].u, 4); go(r, A, T0 + 10, [{ t: 'ult', at: Q.f(60) }]); assert.strictEqual(r.pl[A].u, 0); assert(Math.hypot(r.tools[0].to[1][0] - Q[0], r.tools[0].to[1][1] - Q[1]) < 160); }
  console.log('이음 점검 통과');
}
{ // 볼토
  use(MAPS); const T0 = 1e6, go = (r, id, now, evs = [], me = {}) => sb.step(r, id, me, evs, now), g = MAPS.depot, ev = (r, t) => r.ev.filter(e => e.t === t);
  const room = () => { const r = sb.newRoom(); Object.assign(r, { map: 'depot', ph: 'live', end: T0 + 9e4, sp: 1, zt: T0 }); let n = 0; r.add = (t, x, y, a = 0, c = 'bolt') => { const id = 't' + ++n; r.pl[id] = { n: id, t, c, x, y, z: 0, gz: 0, a, hp: 100, ar: 25, al: true, k: 0, d: 0, cr: 0, w: 'rifle', sk: [1, 1, 1], u: 4, seen: 1e12, rs: 0 }; return id; }; return r; };
  const { x: X, y: Y } = (() => { const r = room(); for (let y = 300; y < g.H - 300; y += 10) for (let x = 300; x < g.W - 700; x += 10) if ([-60, -30, 0, 30, 60].every(o => sb.clear(r, x, y + o, x + 400, y + o)) && [0, 100, 200, 300, 400].every(o => !sb.inWall(r, x + o, y, 50) && g.top(x + o, y) <= 0)) return { x, y }; })();
  const set = (link = true, d = 300) => { const r = room(), A = r.add(0, X, Y, 0, 'volto'), B = r.add(1, X + 60, Y + 40), p = r.pl; go(r, A, T0, [{ t: 'use', k: 0, range: d }]); if (link) go(r, A, T0 + 100, [{ t: 'eye' }]); return { r, A, B, p, z: r.tools.find(o => o.key === 'volto0'), how: () => ev(r, 'doll').map(e => e.v[0]).join() }; };
  const shoot = (o, now, id) => go(o.r, o.B, now, [{ t: 'khit', id }]);
  { const o = set(), z = o.z; o.r.tools.push({ key: 'shard', by: o.B, t: 1, x: z.x, y: z.y, z: 0, a: 0, r: 90, start: T0 + 200, end: T0 + 9000, to: [], hit: {} }); for (let i = 0; i < 40; i++) go(o.r, o.A, T0 + 200 + i * 50); assert(o.how(), '결정 파편이 인형을 맞혀도 경기가 안 멈춘다'); }
  { // Q: 세우고, 옮기고, 돌아온다
    let o = set(false); assert.deepStrictEqual([o.z.x, o.z.to[1], o.z.to[2], o.p[o.A].x, o.p[o.A].sk[0]], [X + 300, 0, 60, X, 0]); go(o.r, o.A, T0 + 100, [{ t: 'eye' }]); assert.deepStrictEqual([o.p[o.A].x, o.p[o.A].hp, o.p[o.A].ar, o.z.x, o.z.to[1], o.how()], [X + 300, 60, 0, X, 1, '1']);
    o.p[o.A].x += 40; go(o.r, o.A, T0 + 5000, [{ t: 'eye' }]); assert.deepStrictEqual([o.p[o.A].x, o.p[o.A].hp, o.p[o.A].ar, o.how(), o.r.tools.length], [X, 100, 25, '1,2', 0], '다시 누르면 몸으로');
    o = set(); go(o.r, o.A, T0 + 10000); assert.strictEqual(o.p[o.A].x, X + 300); go(o.r, o.A, T0 + 10200); assert.strictEqual(o.p[o.A].x, X, '10초'); o = set(false); go(o.r, o.A, T0 + 20100); go(o.r, o.A, T0 + 21000, [{ t: 'eye' }]); assert.strictEqual(o.p[o.A].x, X, '서 있는 인형은 20초'); }
  { // 인형이 부서지면 몸으로 돌아올 뿐이고, 몸을 맞으면 깨어나며 그대로 다친다
    let o = set(); sb.hurt(o.r, o.p[o.B], o.p[o.A], 200, 'rifle', 'head', T0 + 500); assert.deepStrictEqual([o.p[o.A].al, o.p[o.A].hp, o.p[o.A].x, o.p[o.B].k, o.how()], [true, 75, X, 0, '1,2'], '부서지면 몸도 25 다친다'); o = set(); o.z.body.hp = 9; sb.hurt(o.r, o.p[o.B], o.p[o.A], 200, 'rifle', 'head', T0 + 500); assert(o.p[o.A].al && o.p[o.A].hp === 1);
    o = set(); shoot(o, T0 + 500, o.z.to[0]); assert(o.p[o.A].x === X && o.how() === '1,4' && o.p[o.A].hp < 100 && o.p[o.A].hp + o.p[o.A].ar === 125 - sb.WEAPONS.rifle.dmg, '몸에 맞은 만큼');
    o = set(); o.p[o.B].w = 'shotgun'; go(o.r, o.B, T0 + 500, [0, 1, 2].map(() => ({ t: 'khit', id: o.z.to[0] }))); assert.strictEqual(o.p[o.A].hp + o.p[o.A].ar, 125 - 3 * sb.WEAPONS.shotgun.dmg, '산탄은 맞은 알 수만큼');
    o = set(); o.z.body.hp = 5; o.z.body.ar = 0; o.z.body.dv = 1; assert.strictEqual(o.p[o.A].dv, 0); shoot(o, T0 + 500, o.z.to[0]); assert(!o.p[o.A].al && o.p[o.B].k === 1 && o.r.dd && Math.abs(o.r.dd.x - X) < 40, '몸이 쓰러지면 처치이고 장치도 몸 자리에 떨어진다');
    o = set(false); o.p[o.B].x = X + 250; shoot(o, T0 + 500, o.z.to[0]); shoot(o, T0 + 700, o.z.to[0]); assert(!o.r.tools.length && o.how() === '5' && o.p[o.A].hp === 100, '서 있는 인형은 부서진다');
    o = set(); sb.explode(o.r, X, Y, 60, 50, o.p[o.B], 1, T0 + 500, 0); assert(o.how() === '1,4' && o.p[o.A].hp + o.p[o.A].ar === 75, '폭발도 몸에 닿는다'); }
  { // 인형은 장치를 못 만지고, 라운드가 끝나거나 나가면 몸으로 돌아온다
    let o = set(); o.r.ph = 'planted'; o.r.sd = 0; o.r.dev = { x: X + 300, y: Y, z: 0 }; o.p[o.A].t = 1 - sb.atkTeam(o.r); assert(!sb.canWork(o.r, o.p[o.A])); o = set(); o.z.body.dv = 1; sb.quit(o.r, o.p[o.A], T0 + 200); assert(o.r.dd && Math.abs(o.r.dd.x - X) < 40);
    o = set(); sb.endRound(o.r, 0, '시험', T0 + 300); assert.deepStrictEqual([o.p[o.A].hp, o.p[o.A].x], [100, X]); }
  { // E: 서 있는 인형과 맞바꾸고, 조종 중이면 몸을 부른다. 인형이 없으면 안 닳는다
    let o = set(false); go(o.r, o.A, T0 + 200, [{ t: 'use', k: 1 }]); assert.deepStrictEqual([o.p[o.A].x, o.z.x, o.p[o.A].hp, o.how()], [X + 300, X, 100, '6']);
    o = set(); go(o.r, o.A, T0 + 300, [{ t: 'use', k: 1 }]); assert.deepStrictEqual([o.p[o.A].x, o.p[o.A].hp, o.p[o.A].ar, o.z.x, o.z.to[1], o.how()], [X + 300, 100, 25, X, 0, '1,7']); go(o.r, o.A, T0 + 600, [{ t: 'eye' }]); assert.strictEqual(o.p[o.A].x, X, '두고 온 인형으로 다시');
    const r = room(), A = r.add(0, X, Y, 0, 'volto'); go(r, A, T0, [{ t: 'use', k: 1 }]); assert.strictEqual(r.pl[A].sk[1], 1); }
  { // C: 몸 둘레의 방울. 적만, 4초에 한 번
    const o = set(); go(o.r, o.A, T0 + 300, [{ t: 'use', k: 2 }]); go(o.r, o.A, T0 + 400); const bells = o.r.tools.find(q => q.key === 'volto2'); assert(bells.x === X && ev(o.r, 'bell').length === 1 && ev(o.r, 'bell')[0].v[3] === o.B && o.p[o.B].mkT > T0 + 2000); go(o.r, o.A, T0 + 3000); assert.strictEqual(ev(o.r, 'bell').length, 1); go(o.r, o.A, T0 + 4600); assert.strictEqual(ev(o.r, 'bell').length, 2); }
  { // X: 인형 셋을 차례로
    const r = room(), A = r.add(0, X, Y, 0, 'volto'), p = r.pl[A], how = () => ev(r, 'doll').map(e => e.v[0]).join(); go(r, A, T0, [{ t: 'ult' }]); assert(p.x > X + 100 && p.hp === 60 && r.tools.length === 3 && p.u === 0); go(r, A, T0 + 100, [{ t: 'eye' }]); sb.hurt(r, null, p, 99, 'boom', 'body', T0 + 200); assert(p.hp === 60 && how() === '1,3,3' && r.tools.length === 1); sb.hurt(r, null, p, 99, 'boom', 'body', T0 + 300); assert.deepStrictEqual([p.x, p.hp, how()], [X, 50, '1,3,3,2']);
    p.u = 4; go(r, A, T0 + 3000, [{ t: 'ult' }]); go(r, A, T0 + 16900); assert(p.x > X + 100); go(r, A, T0 + 17100); assert(p.x === X && !r.tools.length, '14초 뒤 모두 끝난다'); }
  console.log('볼토 점검 통과');
}
{ // 피오니, 툰드라, 루멘, 민트, 베가
  use(MAPS); const T0 = 1e6, go = (r, id, now, evs = [], me = {}) => sb.step(r, id, me, evs, now), g = MAPS.depot, ev = (r, t) => r.ev.filter(e => e.t === t), use1 = k => [k === 3 ? { t: 'ult' } : { t: 'use', k }];
  const room = () => { const r = sb.newRoom(); Object.assign(r, { map: 'depot', ph: 'live', end: T0 + 9e4, sp: 1, zt: T0 }); let n = 0; r.add = (t, x, y, a = 0, c = 'bolt') => { const id = 'n' + ++n; r.pl[id] = { n: id, t, c, x, y, z: 0, gz: 0, a, hp: 100, ar: 0, al: true, k: 0, d: 0, cr: 0, w: 'rifle', sk: [1, 1, 1], u: 4, seen: 1e12, rs: 0 }; return id; }; return r; };
  const { x: X, y: Y } = (() => { const r = room(); for (let y = 300; y < g.H - 300; y += 10) for (let x = 300; x < g.W - 700; x += 10) if ([-60, -30, 0, 30, 60].every(o => sb.clear(r, x, y + o, x + 400, y + o)) && [0, 100, 200, 300, 400].every(o => !sb.inWall(r, x + o, y, 50) && g.top(x + o, y) <= 0)) return { x, y }; })();
  const wall = (r, x) => r.br.push({ id: 1, team: 1, hp: 99, r: [X + x, Y - 90, 18, 180], end: T0 + 9e4 }), run = (r, id, a, b, act = () => {}) => { for (let t = a; t <= b; t += 50) { act(t); go(r, id, T0 + t); } }, start = (c, ...foes) => { const r = room(), A = r.add(0, X, Y, 0, c); return [r, A, ...foes.map(([t, d, w = 0, a = Math.PI, ch]) => r.add(t, X + d, Y + w, a, ch))]; }, shoot = (r, by, q, now, dmg = 30) => sb.hurt(r, r.pl[by], r.pl[q], dmg, 'rifle', 'body', T0 + now);
  const gun = (r, by, q, t) => { const a = r.pl[by], b = r.pl[q]; go(r, by, T0 + t, [{ t: 'shot', x1: a.x, y1: a.y, x2: b.x, y2: b.y, z1: 30, z2: 28 }, { t: 'hit', target: q }]); };
  const F = fs.readFileSync(path.join(__dirname, 'src', 'chars.js'), 'utf8').match(/const TRY_OUT = (\[.*?\])/); assert.strictEqual(sb.TRY_OUT.join(), eval(F[1]).join(), '화면과 규칙의 시험 캐릭터가 다르다'); for (const c of sb.TRY_OUT) assert(!sb.charOk(c, {}) && sb.charOk(c, { ch: { [c]: 1 } }) && Object.keys(sb.CD_OK).includes(c), c);
  { // 피오니 Q: 35 아래로 떨어지면 한 번 30을 채운다
    const [r, A, M] = start('peony', [0, 100]); go(r, A, T0, use1(0)); assert.strictEqual(r.tools[0].to[0], M); r.pl[M].hp = 36; go(r, A, T0 + 100); assert.strictEqual(r.pl[M].hp, 36); r.pl[M].hp = 20; go(r, A, T0 + 200); assert.strictEqual(r.pl[M].hp, 50); r.pl[M].hp = 20; go(r, A, T0 + 300); assert.strictEqual(r.pl[M].hp, 20, '한 번만'); }
  { // E: 6초 뒤 45. 가까이 온 다른 적에게 옮겨 붙고, 준 사람에게는 바로 안 돌아온다
    const [r, A, B, C] = start('peony', [1, 200], [1, 330]); go(r, A, T0, use1(1)); assert.strictEqual(r.tools[0].to[0], B); go(r, A, T0 + 1200); assert.strictEqual(r.tools[0].to[0], B); r.pl[C].x = X + 230; go(r, A, T0 + 1300); assert.strictEqual(r.tools[0].to[0], C); run(r, A, 1350, 6050); assert.deepStrictEqual([r.pl[B].hp, r.pl[C].hp], [100, 55]); const [q, D] = start('peony'); go(q, D, T0, use1(1)); assert.strictEqual(q.pl[D].sk[1], 1, '적이 없으면 안 닳는다'); const [w, F] = start('peony', [1, 620]); go(w, F, T0, use1(1)); assert(!w.tools?.length, '30m 밖'); w.pl[F].x += 40; go(w, F, T0 + 100, use1(1)); assert.strictEqual(w.tools.length, 1, '30m 안'); }
  { // C: 옆에서 온 총알은 비껴간다
    const [r, A, B] = start('peony', [1, 0, 200]); go(r, A, T0, use1(2)); shoot(r, B, A, 100); assert.strictEqual(r.pl[A].hp, 100); r.pl[A].a = Math.PI / 2; shoot(r, B, A, 200); assert.strictEqual(r.pl[A].hp, 70); r.pl[A].a = 0; shoot(r, B, A, 3100); assert.strictEqual(r.pl[A].hp, 40, '3초 뒤'); }
  { // X: 종이 병풍은 총알 구멍으로만 보인다
    const [r, A, B] = start('peony', [1, 300]); go(r, A, T0, [{ t: 'ult', range: 150 }]); const z = r.tools[0]; assert(z.key === 'peony3' && z.r > 60 && z.r <= 120); assert(sb.craned(r, r.pl[A], r.pl[B], T0 + 100)); sb.craneShot(r, X, Y, 30, X + 300, Y, 30); assert.strictEqual(z.to.length, 2); assert(!sb.craned(r, r.pl[A], r.pl[B], T0 + 100)); for (let i = 0; i < 200; i++) sb.craneShot(r, X, Y - 200 + i * 2, 5 + i % 3 * 20, X + 300, Y - 200 + i * 2, 5 + i % 3 * 20); assert(z.to.length <= sb.FLOCK_MAX * 2); assert(!sb.craned(r, r.pl[A], r.pl[B], T0 + 10100)); }
  { // 툰드라 Q: 맞은 우리 편에게 날아가 다음 총알부터 네 발. 등 뒤는 못 막는다
    const [r, A, M, B] = start('tundra', [0, 100, 0, 0], [1, 300]); go(r, A, T0, use1(0)); shoot(r, B, M, 100); assert.deepStrictEqual([r.pl[M].hp, r.tools[0].to[0]], [70, M]); for (let i = 0; i < 4; i++) shoot(r, B, M, 200 + i * 100); assert.strictEqual(r.pl[M].hp, 70); go(r, A, T0 + 700); shoot(r, B, M, 750); assert.strictEqual(r.pl[M].hp, 40, '깨졌다'); const [q, C, N, D] = start('tundra', [0, 100, 0, Math.PI], [1, 300]); go(q, C, T0, use1(0)); shoot(q, D, N, 100); shoot(q, D, N, 200); assert.strictEqual(q.pl[N].hp, 40, '등 뒤'); }
  { // E: 처음 맞힌 적만 3초간 방아쇠가 언다
    const [r, A, B, C] = start('tundra', [1, 200], [1, 300]); go(r, A, T0, use1(1)); shoot(r, A, B, 1000); shoot(r, A, C, 1100); assert(sb.chilled(r, B, T0 + 3900) && !sb.chilled(r, C, T0 + 1200) && !sb.chilled(r, B, T0 + 4100)); }
  { // C: 멀리 굴러갈수록 아프다. 우리 편도
    const hit = (t, d) => { const [r, A, B] = start('tundra', [t, d]); go(r, A, T0, use1(2)); run(r, A, 50, 2600); return 100 - r.pl[B].hp; }; const near = hit(1, 80), far = hit(1, 380); assert(near >= 10 && near < 25 && far > near + 15 && far <= 60, near + ' ' + far); assert.strictEqual(hit(0, 380), far); const [r, A, B] = start('tundra', [1, 300]); wall(r, 150); go(r, A, T0, use1(2)); run(r, A, 50, 2600); assert.strictEqual(r.pl[B].hp, 100, '벽'); }
  { // X: 멈춰 선 적만 언다
    const [r, A, B, M, W] = start('tundra', [1, 200], [0, 100], [1, 150]); go(r, A, T0, use1(3)); run(r, A, 50, 1900, t => { r.pl[W].moving = T0 + t + 600; }); assert(!(r.pl[B].root > 0)); run(r, A, 1950, 2200, t => { r.pl[W].moving = T0 + t + 600; }); assert(r.pl[B].root > T0 + 3000 && !(r.pl[M].root > 0) && !(r.pl[W].root > 0) && r.pl[B].hp === 100); }
  { // 루멘 Q: 프리즘에 맞은 내 총알은 가장 가까운 적에게. 여섯 번이면 깨진다
    const [r, A, B] = start('lumen', [1, 250, 40]); go(r, A, T0, [{ t: 'use', k: 0, range: 120 }]); const z = r.tools[0], p = r.pl[A], cut = (dy, t) => sb.prismCut(r, A, p, X, Y + dy, 34, X + 400, Y + dy, 34, T0 + t); assert(z.key === 'lumen0'); assert(!cut(30, 100), '빗나가면 그대로'); const dmg = Math.round(sb.WEAPONS.rifle.dmg * sb.PRISM_K); assert(cut(0, 200)); assert.strictEqual(r.pl[B].hp, 100 - dmg); r.pl[B].hp = 1e4; for (let i = 1; i < 8; i++) cut(0, 200 + i * 100); assert.strictEqual(r.pl[B].hp, 1e4 - dmg * (sb.PRISM_N - 1)); assert.strictEqual(dmg * sb.PRISM_N, 90, '소총으로 다 쏘면 10이 남는다'); const [w, I, J] = start('lumen', [1, 250, 40]); go(w, I, T0, [{ t: 'use', k: 0, range: 120 }]); w.pl[I].w = 'sniper'; for (let i = 0; i < 9; i++) sb.prismCut(w, I, w.pl[I], X, Y, 34, X + 400, Y, 34, T0 + 200 + i * 100); assert.strictEqual(w.pl[J].hp, 10, '저격총으로 다 쏴도 10이 남는다'); assert(!cut(0, 5000)); }
  { // E: 내가 쏘면 풀린다. C: 막을 지난 총알은 갈라진다
    const [r, A] = start('lumen'); go(r, A, T0, use1(1)); assert(r.tools.some(z => z.key === 'lumen1')); go(r, A, T0 + 500, [{ t: 'shot', x1: X, y1: Y, x2: X + 300, y2: Y, z1: 30, z2: 30 }]); assert(!r.tools.some(z => z.key === 'lumen1' && z.end > T0 + 500));
    const [q, C, B, D, E] = start('lumen', [1, 300], [1, 340, 40], [1, 330, 55]); go(q, C, T0, [{ t: 'use', k: 2, range: 150 }]); shoot(q, C, B, 100, 40); assert.deepStrictEqual([B, D, E].map(i => q.pl[i].hp).sort((a, b) => a - b), [60, 80, 100]); shoot(q, C, B, 5200, 40); assert.deepStrictEqual([B, D, E].map(i => q.pl[i].hp).sort((a, b) => a - b), [20, 80, 100], '5초 뒤'); }
  { // X: 1.2초 뒤 한 번. 길 위의 적만, 루멘이 쓰러지면 안 나간다
    const [r, A, B, W, M] = start('lumen', [1, 250], [1, 250, 55], [0, 150]); go(r, A, T0, use1(3)); const z = r.tools[0]; assert(z.to.length >= 4 && z.to.every(Number.isFinite)); go(r, A, T0 + 1100); assert.strictEqual(r.pl[B].hp, 100); go(r, A, T0 + 1250); assert.deepStrictEqual([r.pl[B].hp, r.pl[M].hp], [15, 100]); go(r, A, T0 + 1300); assert.strictEqual(r.pl[B].hp, 15); assert.strictEqual(ev(r, 'ray').length, 1); const [q, C, D] = start('lumen', [1, 250]); go(q, C, T0, use1(3)); q.pl[C].al = false; run(q, D, 100, 1500); assert.strictEqual(q.pl[D].hp, 100); }
  { // 민트 E: 누구나 한 번. X: 고리를 닫으면 안에 있던 적만
    const [r, A, B] = start('mint', [1, 300]); go(r, A, T0, [{ t: 'use', k: 1, range: 100 }]); const z = r.tools[0]; r.pl[B].hp = 50; go(r, A, T0 + 100); assert.strictEqual(r.pl[B].hp, 50); r.pl[B].x = z.x; r.pl[B].y = z.y; go(r, A, T0 + 200); assert.strictEqual(r.pl[B].hp, 80); assert.strictEqual(ev(r, 'parcel').length, 1); r.pl[B].hp = 50; go(r, A, T0 + 300); assert.strictEqual(r.pl[B].hp, 50, '한 번만');
    const lap = n => { const [q, C, D, N, O] = start('mint', [1, 100], [0, 110, 20], [1, 320]), c = q.pl[C]; go(q, C, T0, use1(3)); for (let i = 0; i <= n; i++) { const a = i / 20 * Math.PI * 2 + Math.PI; c.x = X + 100 + Math.cos(a) * 100; c.y = Y + Math.sin(a) * 100; go(q, C, T0 + 100 + i * 150); } return [D, N, O].map(i => q.pl[i].hp); }; assert.deepStrictEqual(lap(22), [40, 100, 100]); assert.deepStrictEqual(lap(15), [100, 100, 100], '안 닫힌 고리'); }
  { // 베가 Q: 갈 때 30, 1초 떠 있다가 주인에게 돌아오며 30. 빗나간 별을 받으면 한 번 더. E: 스킬을 쓰면 40
    const [r, A, B, C2] = start('vega', [1, 200], [1, 250, 27]); go(r, A, T0, use1(0)); run(r, A, 50, 1000); assert.deepStrictEqual([r.pl[B].hp, r.pl[C2].hp], [70, 100]); r.pl[A].y = Y + 55; run(r, A, 1050, 4000); assert(r.pl[B].hp === 70 && r.pl[C2].hp === 70, '움직이면 돌아오는 길이 바뀐다'); assert.strictEqual(r.tools.length, 0); assert.deepStrictEqual([ev(r, 'star')[0].v[2], ev(r, 'star')[0].v[4], r.pl[A].sk[0]], [2, 0, 0], '맞힌 별은 돌려받지 못한다');
    const [w, E2, F2] = start('vega', [1, 200]); go(w, E2, T0, use1(0)); run(w, E2, 50, 4000); assert.strictEqual(w.pl[F2].hp, 40, '둘 다 맞아도 40'); const [m, G2] = start('vega'); go(m, G2, T0, use1(0)); assert.strictEqual(m.pl[G2].sk[0], 0); run(m, G2, 50, 4000); assert.strictEqual(m.pl[G2].sk[0], 1, '빗나간 별을 받으면 한 번 더');
    const [q, C, D] = start('vega', [1, 200]); go(q, C, T0, use1(1)); assert.strictEqual(q.tools[0].to[0], D); go(q, D, T0 + 1000, use1(0)); assert.strictEqual(q.pl[D].hp, 60); q.pl[D].sk = [1, 1, 1]; go(q, D, T0 + 1100, use1(0)); assert.strictEqual(q.pl[D].hp, 60, '한 번만'); }
  { // C: 세모 안에서는 방탄복이 듣지 않는다. 0.8초 뒤부터
    const [r, A, B] = start('vega', [1, 200]); r.pl[B].ar = 50; go(r, A, T0, [{ t: 'use', k: 2, range: 200 }]); shoot(r, A, B, 500); assert.deepStrictEqual([r.pl[B].hp, r.pl[B].ar], [100, 20]); shoot(r, A, B, 1000); assert.deepStrictEqual([r.pl[B].hp, r.pl[B].ar], [70, 20]); shoot(r, A, B, 7000); assert.strictEqual(r.pl[B].ar, 0); }
  { // X: 별 셋이 서로 다른 적을 쫓는다. 벽에 부딪히면 부서진다
    const [r, A, B, C] = start('vega', [1, 250], [1, 250, 50]); go(r, A, T0, use1(3)); assert.strictEqual(r.tools.length, 3); run(r, A, 50, 950); assert(r.tools.every(z => !z.to.length)); run(r, A, 1000, 1100); assert.strictEqual(new Set(r.tools.map(z => z.to[0]).filter(Boolean)).size, 2); run(r, A, 1150, 7900); assert.deepStrictEqual([r.pl[B].hp, r.pl[C].hp].sort((a, b) => a - b), [10, 55]); const [q, D, E] = start('vega', [1, 300]); go(q, D, T0, use1(3)); run(q, D, 50, 1100); wall(q, 150); run(q, D, 1150, 8000); assert.strictEqual(q.pl[E].hp, 100, '벽'); }
  { // 리벳 Q: 0.25초 뒤 앞사람을 5m 날린다. 벽에 부딪히면 40
    const [r, A, B] = start('rivet', [1, 60]); go(r, A, T0, use1(0)); assert.strictEqual(r.pl[B].x, X + 60); go(r, A, T0 + 300); assert.deepStrictEqual([r.pl[B].x, r.pl[B].hp], [X + 160, 100]); const [q, C, D] = start('rivet', [0, 60]); wall(q, 110); go(q, C, T0, use1(0)); go(q, C, T0 + 300); assert(q.pl[D].x < X + 110 && q.pl[D].hp === 60, '우리 편도'); }
  { // E: 우리 편을 당긴다. 앉으면 거절. 우리 편이 없으면 안 닳는다
    const pull = cz => { const [r, A, M] = start('rivet', [0, 300]); r.pl[M].cz = cz; go(r, A, T0, use1(1)); go(r, A, T0 + 500); assert.strictEqual(r.pl[M].x, X + 300); go(r, A, T0 + 750); return r.pl[M].x - X; }; assert(pull(0) < 50); assert.strictEqual(pull(1), 300); const [q, C] = start('rivet', [1, 300]); go(q, C, T0, use1(1)); assert.strictEqual(q.pl[C].sk[1], 1); }
  { // C: 다친 우리 편 셋까지 한 번씩 체력 25
    const [r, A, M, N, O, B] = start('rivet', [0, 100], [0, 100, 10], [0, 100, -10], [1, 100, 20]); r.pl[A].y += 300; r.pl[A].x = X + 400; [M, N, O, B].forEach((i, n) => { r.pl[i].hp = [50, 90, 60, 50][n]; }); go(r, A, T0, [{ t: 'use', k: 2, range: 30 }]); Object.assign(r.tools[0], { x: X + 100, y: Y, z: 0 }); r.pl[A].x = X; run(r, A, 50, 400); assert.deepStrictEqual([M, N, O, B].map(i => r.pl[i].hp), [75, 100, 85, 50]); assert(r.tools.every(z => z.end <= T0 + 400), '셋이 받으면 사라진다'); }
  { // X: 감싼 우리 편은 3초간 안 다치고 다 낫는다. 총, 스킬, 장치는 못 쓰고 상대에게 보인다. 겨눈 우리 편이 없으면 안 닳는다
    const [r, A, M, B] = start('rivet', [0, 100], [1, 300]); r.pl[M].hp = 20; go(r, A, T0, use1(3)); shoot(r, B, M, 100); sb.hurt(r, r.pl[B], r.pl[M], 90, 'burn', 'body', T0 + 100, 1); assert(r.pl[M].hp >= 20); run(r, A, 150, 1500); assert(r.pl[M].hp > 50 && r.pl[M].hp < 80, String(r.pl[M].hp)); assert(r.pl[M].root > T0 + 1500 && r.pl[M].jammed > T0 + 1500 && r.pl[M].sil > T0 + 1500 && r.pl[M].mkT > T0 + 1500); gun(r, M, B, 1550); assert.strictEqual(r.pl[B].hp, 100); run(r, A, 1600, 3400); assert.strictEqual(r.pl[M].hp, 100); shoot(r, B, M, 3500); assert(r.pl[M].hp < 100, '풀리면 다시 맞는다'); const [q, C] = start('rivet', [1, 200]); go(q, C, T0, use1(3)); assert(!q.tools?.length); assert.strictEqual(q.pl[C].u, start('rivet')[0].pl[C].u); }
  { // 모로 Q: 우산 아래 우리 편은 스킬 피해만 안 받는다
    const [r, A, M, B, F2] = start('morrow', [0, 50], [1, 200], [0, 150]), burn = q => sb.hurt(r, r.pl[B], r.pl[q], 30, 'burn', 'body', T0 + 100, 1); go(r, A, T0, use1(0)); burn(M); burn(F2); assert.deepStrictEqual([r.pl[M].hp, r.pl[F2].hp], [100, 70]); shoot(r, B, M, 200); assert.strictEqual(r.pl[M].hp, 70); sb.hurt(r, r.pl[B], r.pl[M], 30, 'burn', 'body', T0 + 5100, 1); assert.strictEqual(r.pl[M].hp, 40); }
  { // E: 4초 뒤 적어 둔 체력으로. 50까지만, 쓰러지면 소용없다
    const jot = hp => { const [r, A, M] = start('morrow', [0, 100]); r.pl[M].hp = 80; go(r, A, T0, use1(1)); r.pl[M].hp = hp; if (!hp) r.pl[M].al = false; run(r, A, 100, 4200); return r.pl[M].hp; }; assert.deepStrictEqual([50, 10, 90, 0].map(jot), [80, 70, 90, 0]); }
  { // C: 돌던 시간은 5초 늘고, 바로 쓸 수 있던 스킬과 필살기도 5초 동안 못 쓴다. 옛 캐릭터도
    const [r, A, B] = start('morrow', [1, 200]); r.pl[B].c = 'vega'; r.pl[B].u = 9; r.pl[B].kitCD = [T0 + 3000]; go(r, A, T0, use1(2)); assert.deepStrictEqual([...r.pl[B].kitCD], [T0 + 8000, T0 + 5000, T0 + 5000]); go(r, B, T0 + 4000, use1(2).concat(use1(3))); assert.strictEqual(r.pl[B].sk[2], 1); assert.strictEqual(r.pl[B].u, 9); go(r, B, T0 + 5100, use1(2)); assert.strictEqual(r.pl[B].sk[2], 0); go(r, B, T0 + 5200, use1(3)); assert.strictEqual(r.pl[B].u, 0);
    const [q, C, D] = start('morrow', [1, 200]); q.pl[D].c = 'veil'; q.pl[D].cdS = [T0 + 1000]; go(q, C, T0, use1(2)); assert.deepStrictEqual([...q.pl[D].cdS], [T0 + 6000, T0 + 5000, T0 + 5000]); const say2 = at => { const e = [{ t: 'use', k: 1 }]; sb.grant(q.pl[D], e, T0 + at); return e[0].ok; }; assert.deepStrictEqual([say2(1000), say2(4900), say2(5100)], [0, 0, 1]); }
  { // X: 1초 뒤 4초간 안에서는 아무도 안 다치고 적은 못 싸운다. 적의 총알은 경계에서 멈춘다. 우리 편은 먼저 싸우면 그 사람만 보호가 풀린다
    const [r, A, B, M, W] = start('morrow', [1, 200], [0, 230], [1, 500]); go(r, A, T0, [{ t: 'use', k: 3 }, { t: 'ult', range: 200 }]); shoot(r, A, B, 500); const hp = r.pl[B].hp; assert(hp < 100, '예고 동안은 맞는다'); run(r, A, 1000, 1200); shoot(r, A, B, 1300); shoot(r, W, M, 1350); shoot(r, W, A, 1360); shoot(r, B, A, 1400); sb.hurt(r, r.pl[A], r.pl[B], 50, 'burn', 'body', T0 + 1400, 1); assert.deepStrictEqual([r.pl[B].hp, r.pl[M].hp, r.pl[A].hp], [hp, 100, 100]); assert(r.pl[B].sil > T0 + 1200 && !(r.pl[M].jammed > T0 + 1200) && !(r.pl[M].sil > T0 + 1200) && !(r.pl[W].sil > T0 + 1200)); const z = r.tools[0]; go(r, M, T0 + 1410, [{ t: 'shot', x1: r.pl[M].x, y1: Y, x2: X + 500, y2: Y, z1: 30, z2: 30 }]); assert.deepStrictEqual([...z.to], [M]); shoot(r, M, W, 1420); shoot(r, W, M, 1430); shoot(r, B, M, 1435); assert(r.pl[W].hp < 100 && r.pl[M].hp === 70, '먼저 쏜 우리 편은 맞는다. 안의 적은 여전히 못 쏜다'); sb.hurt(r, null, r.pl[B], 5, 'fall', 'body', T0 + 1400); assert.strictEqual(r.pl[B].hp, hp - 5); run(r, A, 1450, 5100); shoot(r, A, B, 5500); assert(r.pl[B].hp < hp - 5, '끝나면 다시 맞는다'); }
  { // 에코 Q: 0.8초 뒤 같은 길로 40%. 비킨 사람은 안 맞는다
    const fly = move => { const [r, A, B] = start('echo', [1, 300]); go(r, A, T0, use1(0)); go(r, A, T0 + 100, [{ t: 'shot', x1: X, y1: Y, x2: X + 300, y2: Y, z1: 30, z2: 28 }]); go(r, A, T0 + 800); assert.strictEqual(r.pl[B].hp, 100); if (move) r.pl[B].y += 60; go(r, A, T0 + 950); go(r, A, T0 + 1100); assert.strictEqual(ev(r, 'again').length, 1); return r.pl[B].hp; }; assert.deepStrictEqual([fly(0), fly(1)], [100 - Math.round(sb.WEAPONS.rifle.dmg * .4), 100]); }
  { // E: 우리 편이 방금 쓴 스킬을 돌려준다. 쓴 적이 없으면 안 닳는다
    const [r, A, M] = start('echo', [0, 100]); go(r, A, T0, use1(1)); assert.strictEqual(r.pl[A].sk[1], 1); r.pl[M].c = 'lumen'; go(r, M, T0 + 100, use1(1)); assert.strictEqual(r.pl[M].sk[1], 0); go(r, A, T0 + 200, use1(1)); assert.deepStrictEqual([r.pl[M].sk[1], r.pl[A].sk[1]], [1, 0]); go(r, M, T0 + 300, use1(1)); assert.strictEqual(r.pl[M].sk[1], 0, '바로 다시 쓴다'); }
  { // C: 25m 안의 적 수. X: 지난 5초 동안 준 피해의 절반, 60까지
    const [r, A, B, C2] = start('echo', [1, 300], [1, 380], [0, 100]); r.pl[C2].x = X + 600; go(r, A, T0, use1(2)); assert.strictEqual(ev(r, 'heads')[0].v[1], 1); go(r, A, T0 + 10, use1(3)); assert.strictEqual(r.pl[A].u, 4, '준 피해가 없으면 안 닳는다'); r.pl[B].hp = 300; r.pl[C2].hp = 200; shoot(r, A, C2, 100, 40); shoot(r, A, B, 3000, 150); go(r, A, T0 + 5500, use1(3)); run(r, A, 5600, 7000); assert.deepStrictEqual([r.pl[B].hp, r.pl[C2].hp], [120, 160]); assert.strictEqual(ev(r, 'encore')[0].v[1], 30); }
  { // 팔레트 Q: 고른 색이 밟은 우리 편에게만. 분홍은 한 발만 +15
    const [r, A, M, B] = start('palette', [0, 100], [1, 300]); go(r, A, T0, [{ t: 'use', k: 0, range: 100, pick: 0 }]); go(r, A, T0 + 100); assert.deepStrictEqual([...r.tools[0].to], [0, M]); shoot(r, M, B, 200); shoot(r, M, B, 250); assert.strictEqual(r.pl[B].hp, 25); const [q, C, N] = start('palette', [0, 100]); go(q, C, T0, [{ t: 'use', k: 0, range: 100, pick: 2 }]); go(q, C, T0 + 100); assert(q.pl[N].quick > T0 + 5000 && !(q.pl[N].pink > 0)); }
  { // C: 벽에 맞은 내 총알이 튄다. 사람을 맞히면 안 튄다
    const [r, A, B, M] = start('palette', [1, 180, 20], [0, 180, -20]); wall(r, 200); go(r, A, T0, use1(2)); const s1 = (t, x2, y = 0) => go(r, A, T0 + t, [{ t: 'shot', x1: X, y1: Y, x2: X + x2, y2: Y + y, z1: 30, z2: 30 }]); s1(100, 199); assert.deepStrictEqual([r.pl[B].hp, r.pl[M].hp], [90, 90]); s1(200, 199); assert.strictEqual(r.pl[B].hp, 90, '0.2초에 한 번'); s1(400, 100); assert.strictEqual(r.pl[B].hp, 90, '허공'); s1(500, 180, 20); assert.strictEqual(r.pl[M].hp, 90, '사람을 맞힌 총알'); s1(5200, 199); assert.strictEqual(r.pl[B].hp, 90, '5초 뒤'); }
  { // 리프트 Q: 손이 내 총알이 닿은 자리를 함께 쏜다(40%). 손과 적 사이에 벽이 있으면 안 맞는다
    const both = w => { const [r, A, B] = start('rift', [1, 300]); go(r, A, T0, [{ t: 'use', k: 0 }]); const z = r.tools[0]; assert(Math.hypot(z.x - X, z.y - Y) < 50 && z.x > X, '손은 내 바로 앞에'); z.y = Y + 50; if (w) r.br.push({ id: 9, team: null, hp: 1e9, r: [X + 240, Y + 5, 4, 75], end: 1e18 }); go(r, A, T0 + 100, [{ t: 'shot', x1: X, y1: Y, x2: X + 300, y2: Y, z1: 30, z2: 28 }]); return r.pl[B].hp; }; assert.deepStrictEqual([both(0), both(1)], [100 - Math.round(sb.WEAPONS.rifle.dmg * .4), 100]); }
  { // E: 머리만 맞는다. 쏘면 끝난다. 스킬 피해는 그대로
    const [r, A, B] = start('rift', [1, 200]), hit = (t, part, src = 'rifle') => sb.hurt(r, r.pl[B], r.pl[A], 10, src, part, T0 + t); go(r, A, T0, use1(1)); hit(50, 'body'); hit(60, 'legs'); assert.strictEqual(r.pl[A].hp, 100); hit(70, 'head'); hit(80, 'body', 'burn'); assert.strictEqual(r.pl[A].hp, 80); go(r, A, T0 + 200, [{ t: 'shot', x1: X, y1: Y, x2: X + 90, y2: Y, z1: 30, z2: 28 }]); hit(210, 'body'); assert.strictEqual(r.pl[A].hp, 70); }
  { // C: 머리를 띄운 동안의 총알은 안 맞는다. X: 10m 안의 우리 편도 3초간 머리만, 쏜 사람만 끝난다
    const [r, A, B] = start('rift', [1, 200]); go(r, A, T0, use1(2)); gun(r, A, B, 100); assert.strictEqual(r.pl[B].hp, 100); gun(r, A, B, 300); assert(r.pl[B].hp < 100); const [q, C, M, N, D] = start('rift', [0, 100], [0, 260], [1, 150]); go(q, C, T0, use1(3)); for (const i of [C, M, N]) sb.hurt(q, q.pl[D], q.pl[i], 10, 'rifle', 'body', T0 + 100); assert.deepStrictEqual([C, M, N].map(i => q.pl[i].hp), [100, 100, 90]); gun(q, C, D, 300); for (const i of [C, M]) sb.hurt(q, q.pl[D], q.pl[i], 10, 'rifle', 'body', T0 + 400); assert.deepStrictEqual([C, M].map(i => q.pl[i].hp), [90, 100], '쏜 사람만 끝난다'); sb.hurt(q, q.pl[D], q.pl[M], 10, 'rifle', 'body', T0 + 3100); assert.strictEqual(q.pl[M].hp, 90); }
  { // 솔렌 Q: 15m 안의 적 쪽을 본다. 적이 쏘면 진다. X: 3초 끊기지 않고 겨누면 즉사, 쏘면 끝
    const [r, A, B] = start('solene', [1, 300]); go(r, A, T0, [{ t: 'use', k: 0, range: 100 }]); go(r, A, T0 + 100); assert.strictEqual(r.tools[0].to[0], 0); r.pl[B].x = X + 100 + 320; go(r, A, T0 + 200); assert.strictEqual(r.tools[0].to[0], -9); go(r, B, T0 + 300, [{ t: 'shot', x1: r.pl[B].x, y1: Y, x2: X, y2: Y, z1: 30, z2: 28 }]); assert(r.tools[0].end <= T0 + 300); const beam = (f, far = 300) => { const [r, A, B] = start('solene', [1, far]); go(r, A, T0, use1(3)); run(r, A, 50, 2900); assert.strictEqual(r.pl[B].hp, 100, '3초가 되기 전'); f(r, A, B); run(r, A, 2950, 3300); return r.pl[B].al; }; assert.strictEqual(beam(() => 0), false); assert.deepStrictEqual([beam(() => 0, 880), beam(() => 0, 920)], [false, true], '45m까지'); assert.strictEqual(beam((r, A) => go(r, A, T0 + 2910, [{ t: 'shot', x1: X, y1: Y, x2: X, y2: Y + 50, z1: 30, z2: 28 }])), true);
    { const [r, A, B] = start('solene', [1, 300]); go(r, A, T0, use1(3)); run(r, A, 50, 2500); r.pl[B].y += 300; run(r, A, 2550, 2900); r.pl[B].y -= 300; run(r, A, 2950, 5700); assert(r.pl[B].al, '벗어나면 처음부터'); run(r, A, 5750, 6000); assert(!r.pl[B].al); }
    { const [r, A, B] = start('solene', [1, 900]); go(r, A, T0, use1(3)); r.pl[B].y += 300; run(r, A, 50, 3500); r.pl[B].y -= 300; run(r, A, 3550, 7000); assert(r.pl[B].al, '6초가 지나면 끝'); }
    { const [r, A, B] = start('solene', [1, 300]); r.pl[B].mon = 1; r.pl[B].hp = 900; go(r, A, T0, use1(3)); run(r, A, 50, 3300); assert.strictEqual(r.pl[B].hp, 750, '거인은 한 번에 안 쓰러진다'); } }
  { // C: 볕 안에서 0.7초 넘게 이어 쏜 적의 총이 잠긴다. E: 1초 뒤부터 우리 편도 아프고 겨눈 쪽으로 따라온다
    const rat = (gap, n, ally) => { const [r, A, B, M] = start('solene', [1, 200], [0, 200, 30]), id = ally ? M : B; go(r, A, T0, [{ t: 'use', k: 2, range: 200 }]); for (let i = 0; i < n; i++) go(r, id, T0 + 100 + i * gap, [{ t: 'shot', x1: r.pl[id].x, y1: r.pl[id].y, x2: X + 200, y2: Y + 400, z1: 30, z2: 28 }]); return [r.pl[id].jammed > T0 + 100 + (n - 1) * gap, ev(r, 'heat').length]; }; assert.deepStrictEqual([rat(100, 7), rat(100, 8), rat(400, 10), rat(100, 8, 1)], [[false, 0], [true, 1], [false, 0], [false, 0]], '이어 쏜 적의 총만 잠긴다');
    const [q, C, D, N] = start('solene', [1, 200], [0, 220]); go(q, C, T0, [{ t: 'use', k: 1, range: 200 }]); run(q, C, 50, 950); assert.strictEqual(q.pl[D].hp, 100); run(q, C, 1000, 1700); assert.deepStrictEqual([q.pl[D].hp, q.pl[N].hp], [88, 88]); q.pl[C].a = Math.PI / 2; run(q, C, 1750, 3500); assert(q.tools[0].y > Y + 60); }
  { // 닉스 Q: 2.5초간 빈 탄창을 못 채우고 총을 못 바꾼다. E: 벽 옆에서만
    const [r, A, B] = start('nix', [1, 200]); r.pl[B].clip = { b: 4000, t: T0, g: { rifle: { n: 0, t: T0 - 100, k: '' } } }; go(r, A, T0, use1(0)); assert(r.pl[B].numb === T0 + 2500); const c = r.pl[B].clip.g[r.pl[B].w] = { n: 0, t: T0 - 100 }; c.k = [r.pl[B].supply || 0, sb.tok(r, r.pl[B])].join(); assert(!sb.fire(r, r.pl[B], {}, T0 + 2000)); assert(sb.fire(r, r.pl[B], {}, T0 + 9000)); const [q, C] = start('nix'); go(q, C, T0, use1(1)); assert.strictEqual(q.pl[C].sk[1], q.br.length ? 0 : 1); }
  { // C: 이어진 적이 40%를 나눠 받는다. 8m 넘게 떨어지면 아니다
    const [r, A, B, D] = start('nix', [1, 200], [1, 200, 50]); go(r, A, T0, [{ t: 'use', k: 2, range: 200 }]); sb.hurt(r, r.pl[A], r.pl[B], 50, 'rifle', 'body', T0 + 100); assert.deepStrictEqual([r.pl[B].hp, r.pl[D].hp], [50, 87]); r.pl[D].y += 120; sb.hurt(r, r.pl[A], r.pl[B], 10, 'rifle', 'body', T0 + 200); assert.strictEqual(r.pl[D].hp, 87); }
  { // X: 스친 해파리는 적에게 12를 주고 사라진다. 우리 편은 지나간다. 쏘면 터진다
    const [r, A, B, M] = start('nix', [1, 60, 0], [0, 400]); r.pl[B].x = X + 40; go(r, A, T0, use1(3)); const z = r.tools[0], at = i => sb.jellyAt(z, i, T0 + 2600); [r.pl[B].x, r.pl[B].y] = at(0); [r.pl[M].x, r.pl[M].y] = at(11); go(r, A, T0 + 2600); assert(r.pl[B].hp < 100 && r.pl[M].hp === 100 && z.to[0] >> 11 & 1); const n = z.to[0], [x, y] = sb.jellyAt(z, 6, T0 + 3000); go(r, A, T0 + 3000, [{ t: 'shot', x1: X, y1: Y, x2: x, y2: y, z1: 24, z2: 24 }]); assert(!(z.to[0] >> 6 & 1) && z.to[0] < n); }
  { // 반타 Q: 적에게만 안 비치고, 세 발이면 깨진다. X: 적만 4m 너머가 안 보인다
    const [r, A, B, M] = start('vanta', [1, 300], [0, -50]); go(r, A, T0, [{ t: 'use', k: 0, range: 150 }]); const hid = (p, q, t) => sb.vantaHid(r, r.pl[p], r.pl[q], T0 + t); assert.deepStrictEqual([hid(B, A, 10), hid(A, B, 10), hid(M, B, 10)], [true, false, false]); gun(r, B, A, 100); gun(r, B, A, 300); assert(hid(B, A, 310)); gun(r, B, A, 500); assert(!hid(B, A, 600)); const [q, C, D, N] = start('vanta', [1, 260], [0, 10]); go(q, C, T0, use1(3)); const see = (a, b) => !sb.vantaHid(q, q.pl[a], q.pl[b], T0 + 10); assert.deepStrictEqual([see(C, D), see(N, D), see(D, C)], [true, true, false]); }
  { // C: 8m 안의 적 총구 불빛은 3, 섬광은 15. 다 합쳐 30까지
    const [r, A, B, M] = start('vanta', [1, 100], [0, 60]); go(r, A, T0, use1(2)); gun(r, M, B, 50); assert.strictEqual(r.pl[A].ar, 0); gun(r, B, M, 100); assert.strictEqual(r.pl[A].ar, 2); for (const t of [200, 300, 400]) go(r, B, T0 + t, [{ t: 'flash', x: X + 50, y: Y }]); assert(r.pl[A].ar === 2 || r.pl[A].ar === 20, '섬광은 허락받은 사람만'); sb.thiefEat(r, r.pl[A], null, 15, T0 + 500); sb.thiefEat(r, r.pl[A], null, 15, T0 + 500); assert.strictEqual(r.pl[A].ar, 20); }
  { // 시엘 Q: 매가 닿으면 snatch, 날아오는 동안 쏘면 떨어진다. 적이 없으면 안 닳는다. X: 2초간 못 움직인다
    for (const k of [0, 3]) { const act = k ? { t: 'ult' } : { t: 'use', k }, [r, A, B] = start('ciel', [1, 300]); go(r, A, T0, use1(k)); const z = r.tools[0]; assert(z && z.to[0] === B, 'ciel' + k); run(r, A, 50, z.to[1] + 100); if (k) assert(r.pl[B].root > T0 + z.to[1] + 1200 && r.pl[B].root < T0 + z.to[1] + 1500 && r.pl[B].hp === 100); else assert.deepStrictEqual([ev(r, 'snatch').length, ev(r, 'snatch')[0].v[0]], [1, B]);
      const [q, C, D] = start('ciel', [1, 300]); go(q, C, T0, use1(k)); const y = q.tools[0], at = sb.birdAt(q, y, T0 + 500); go(q, D, T0 + 500, [{ t: 'shot', x1: q.pl[D].x, y1: q.pl[D].y, x2: at[0], y2: at[1], z1: 30, z2: at[2] }]); run(q, C, 550, y.to[1] + 200); assert(!ev(q, 'snatch').length && !(q.pl[D].root > 0), '떨어진 매 ' + k); } const [e, F2] = start('ciel'); go(e, F2, T0, use1(0)); assert.strictEqual(e.pl[F2].sk[0], 1); }
  { // E: 등 뒤의 적만. C: 적이 밟으면 깨진다
    const [r, A, B] = start('ciel', [1, 100]); go(r, A, T0, use1(1)); go(r, A, T0 + 50); assert.strictEqual(r.tools[0].to.length, 0); r.pl[A].a = Math.PI; go(r, A, T0 + 100); assert.strictEqual(r.tools[0].to.length, 1); const [q, C, D, M] = start('ciel', [1, 400], [0, 150]); go(q, C, T0, [{ t: 'use', k: 2, range: 150 }]); go(q, C, T0 + 50); assert.strictEqual(q.tools.length, 1); q.pl[D].x = X + 150; go(q, C, T0 + 100); assert(q.tools[0].end <= T0 + 100); }
  { // 앵커 Q: 두 번째 누름에 0.45초 뒤 넘어져 앞사람이 40. 우리 편도. 안 누르면 그대로 서 있다. 뒤는 안전
    const [r, A, B, M, W] = start('anchor', [1, 110], [0, 110, 30], [1, 220]); go(r, A, T0, [{ t: 'use', k: 0, range: 60 }]); assert(r.br.length === 1 && r.tools[0].key === 'anchor0'); run(r, A, 50, 1000); assert.strictEqual(r.pl[B].hp, 100); go(r, A, T0 + 1050, [{ t: 'link2' }]); run(r, A, 1100, 1450); assert.strictEqual(r.pl[B].hp, 100); run(r, A, 1500, 1700); assert.deepStrictEqual([B, M, W, A].map(i => r.pl[i].hp), [60, 60, 100, 100]); assert.strictEqual(r.br.length, 0); }
  { // E: 붙어 있으면 뒤에서 온 총알이 절반. C: 처치하면 둘 다 회복. X: 적의 총알만 막고 적만 민다
    const [r, A, M, B, D] = start('anchor', [0, 40], [1, -300, 0, 0], [1, 300]); go(r, A, T0, use1(1)); shoot(r, B, A, 50); shoot(r, D, A, 60); assert.strictEqual(r.pl[A].hp, 55); r.pl[M].x = X + 90; shoot(r, B, A, 70, 10); assert.strictEqual(r.pl[A].hp, 45); const [q, C, N, E2] = start('anchor', [0, 100], [1, 300]); go(q, C, T0, use1(2)); q.pl[C].hp = q.pl[N].hp = 30; shoot(q, N, E2, 100, 300); assert.deepStrictEqual([q.pl[C].hp, q.pl[N].hp], [70, 70]);
    const [w, G, H, K] = start('anchor', [1, 300], [0, 90]); go(w, G, T0, use1(3)); const z = w.tools[0]; assert(z.x < X + 60, '내 앞에서 시작한다'); gun(w, H, G, 100); gun(w, G, H, 100); assert(w.pl[G].hp === 100 && z.to[0] < 500); assert.strictEqual(w.pl[H].hp, 100 - Math.round(sb.WEAPONS.rifle.dmg * .2), '벽을 뚫은 우리 총알은 20%'); { const left = z.to[0]; z.x -= 200; gun(w, G, H, 300); z.x += 200; assert(w.pl[H].hp === 100 - Math.round(sb.WEAPONS.rifle.dmg * .2) - sb.WEAPONS.rifle.dmg && z.to[0] === left, '벽을 안 지나면 그대로'); } run(w, G, 150, 4000); assert(w.pl[K].x === X + 90 && z.x > X + 140); w.pl[H].x = z.x + 10; w.pl[H].y = z.y; run(w, G, 4050, 5000); assert(w.pl[H].x > X + 150 && w.pl[H].x > z.x, '적은 밀려난다'); }
  { // 헤이븐 Q: 5씩, 더 다친 우리 편에게 넘어간다. C: 4초 동안 받은 피해의 절반을 4초에 걸쳐
    const [r, A, M, N] = start('haven', [0, 100], [0, 300]); r.pl[M].hp = 50; r.pl[N].hp = 20; go(r, A, T0, use1(0)); assert.strictEqual(r.tools[0].to[0], M); run(r, A, 50, 1550); assert.strictEqual(r.pl[M].hp, 60); r.pl[N].x = X + 130; run(r, A, 1600, 1650); assert.strictEqual(r.tools[0].to[0], N); const [q, C, B] = start('haven', [1, 300]); go(q, C, T0, use1(2)); shoot(q, B, C, 100, 60); run(q, C, 150, 3950); assert.strictEqual(q.pl[C].hp, 40); run(q, C, 4000, 8050); assert.strictEqual(q.pl[C].hp, 70); }
  { // X: 쓰러질 피해에도 기어다니고, 곁에 2초 있으면 30으로 일어난다. 혼자면 쓰러진다. 다시 맞으면 쓰러진다
    const fall = near2 => { const [r, A, M, B] = start('haven', [0, 200], [1, 350]); go(r, A, T0, use1(3)); shoot(r, B, M, 100, 300); assert(r.pl[M].al && r.pl[M].hp === 1); if (near2) r.pl[A].x = X + 180; run(r, A, 150, 2400); const mid = [r.pl[M].al, r.pl[M].hp]; run(r, A, 2450, 5300); return [...mid, r.pl[M].al]; }; assert.deepStrictEqual(fall(1), [true, 50, true]); assert.deepStrictEqual(fall(0), [true, 1, false]); const [q, C, N, D] = start('haven', [0, 200], [1, 350]); go(q, C, T0, use1(3)); shoot(q, D, N, 100, 300); shoot(q, D, N, 700, 30); assert(!q.pl[N].al); const [e, F2, G] = start('haven', [1, 300]); go(e, F2, T0, use1(3)); shoot(e, G, F2, 100, 300); assert(!e.pl[F2].al, '일으킬 사람이 없다'); }
  { // 한울 남매 E: 횟수를 안 쓰고 바뀐다. Q와 C가 달라지고 횟수는 함께 쓴다. 바람 타기는 아무도 안 건드린다
    const [r, A, B, M] = start('hanul', [1, 100], [0, 100, 20]); r.pl[A].sk = [2, 0, 1]; go(r, A, T0, use1(1)); assert(r.pl[A].tw === 1 && r.pl[A].sk[1] === 0 && r.tools.some(z => z.key === 'hanul1')); go(r, A, T0 + 300, use1(1)); assert.strictEqual(r.pl[A].tw, 1, '0.9초'); go(r, A, T0 + 350, use1(0)); assert(r.pl[A].sk[0] === 1 && !r.tools.some(z => z.key === 'hanul0')); assert(r.pl[B].x === X + 100 && r.pl[M].x === X + 100); go(r, A, T0 + 1000, use1(1)); assert.strictEqual(r.pl[A].tw, 0); }
  { // 우는 화살: 맞으면 50. 꽂히면 5초 남고, 그동안 바꾸면 울이 그 자리로. 날아가는 중이거나 부러지면 제자리
    const bow = (r, A, t, p = 0) => { go(r, A, T0 + t, [{ t: 'use', k: 0, at: { p } }]); return r.tools.find(z => z.key === 'hanul0'); };
    { const [r, A, B] = start('hanul', [1, 120]); const z = bow(r, A, 0); run(r, A, 50, 600); assert.strictEqual(r.pl[B].hp, 60); assert(!r.tools.includes(z)); go(r, A, T0 + 700, use1(1)); assert.strictEqual(r.pl[A].x, X); }
    { const [r, A] = start('hanul'); const z = bow(r, A, 0); assert(z.fly > 300 && z.fly < 700 && z.x > X + 150 && z.x < X + 240); go(r, A, T0 + 100, use1(1)); assert(r.pl[A].tw === 1 && r.pl[A].x === X, '아직 안 꽂혔다'); run(r, A, 150, 1000); go(r, A, T0 + 1050, use1(1)); assert.strictEqual(r.pl[A].x, X, '한으로 돌아올 때는 안 옮긴다'); go(r, A, T0 + 2000, use1(1)); assert(r.pl[A].x === z.x && r.pl[A].jammed > T0 + 2400 && r.pl[A].jammed < T0 + 2600); go(r, A, T0 + 2050); assert(!r.tools.includes(z)); }
    { const [r, A, B] = start('hanul', [1, 200, 200]); const z = bow(r, A, 0); run(r, A, 50, 800); go(r, B, T0 + 850, [{ t: 'shot', x1: r.pl[B].x, y1: r.pl[B].y, x2: z.x, y2: z.y, z1: 30, z2: 28 }]); go(r, A, T0 + 900, use1(1)); assert.strictEqual(r.pl[A].x, X, '부러졌다'); }
    { const [r, A] = start('hanul'); const z = bow(r, A, 0); run(r, A, 50, z.fly + 4900); assert(r.tools.includes(z)); run(r, A, z.fly + 4950, z.fly + 5200); assert(!r.tools.includes(z)); } }
  { // 짝화살: 25, 1초 뒤 같은 자리에 35. 비키면 안 맞고, 빗나가면 둘째도 없다. 태극은 우리 편만 돕는다
    const pair = f => { const [r, A, B] = start('hanul', [1, 300]); f(r, B, 0); go(r, A, T0, [{ t: 'use', k: 2, at: { p: -.05 } }]); f(r, B, 1); run(r, A, 50, 1300); return r.pl[B].hp; }; assert.strictEqual(pair(() => 0), 55); assert.strictEqual(pair((r, B, k) => { if (k) r.pl[B].y += 60; }), 80); assert.strictEqual(pair((r, B, k) => { if (!k) r.pl[B].y += 40; }), 100);
    const [q, C, B, D] = start('hanul', [0, 0, 100], [0, 0, -100]); const E = q.add(1, X + 100, Y), G = q.add(1, X + 400, Y); go(q, C, T0, use1(3)); const P = i => q.pl[i], f = (a, b) => +sb.spinOf(q, P(a), P(b), T0).toFixed(2); assert.deepStrictEqual([f(G, B), f(G, D)].sort(), [.8, 1]); assert.deepStrictEqual([f(B, G), f(D, G)].sort(), [1, 1.2]); assert.deepStrictEqual([f(G, C), f(C, G), f(E, G), f(G, E)], [.8, 1.2, 1, 1]); }
  { // 까치 표식: 맞은 적에게 4초 앉고(피해 없음), 겨눔이 빗나간 화살도 그 적에게 휘어 든다. 한 발에 끝나고, 벽이 가리거나 뒤를 보고 쏘면 안 맞는다
    const mag = (f = () => 0, a = .7, wait = 1000) => { const [r, A, B] = start('hanul', [1, 300]); go(r, A, T0, use1(1)); go(r, A, T0 + 50, [{ t: 'use', k: 2, at: { p: 0 } }]); run(r, A, 100, wait); const z = r.tools.find(z => z.key === 'hanul5'), hp = r.pl[B].hp; go(r, A, T0 + wait + 50, use1(1)); r.pl[A].a = a; f(r, B, A); go(r, A, T0 + wait + 100, [{ t: 'use', k: 0, at: { p: .1 } }]); const ar = r.tools.find(z => z.key === 'hanul0'); run(r, A, wait + 150, wait + 1500); return [r.pl[B].hp, hp, z?.to[0] === B, ar, r]; };
    { const [hp, was, on, ar] = mag(); assert(on && was === 100 && hp === 60 && ar.to[6], [hp, was, on].join()); } assert.strictEqual(mag((r, B) => { r.pl[B].y += 40; })[0], 60, '비켜도 따라간다'); assert.strictEqual(mag(undefined, 2.5)[0], 100, '뒤로 쏘면 안 휜다'); assert.strictEqual(mag(undefined, .7, 5200)[0], 100, '4초가 지나면 날아간다');
    { const [hp, , , ar] = mag(r => r.br.push({ r: [X + 200, Y - 90, 16, 220], hp: 500, id: 'w', t: 1, end: T0 + 9e4, z: 0 })); assert(hp === 100 && ar.hit && !ar.to[6] && ar.x < X + 205, '벽에 꽂힌다'); }
    { const [r, A] = start('hanul', [1, 300, 200]); go(r, A, T0, use1(1)); go(r, A, T0 + 50, use1(2)); const z = r.tools.find(z => z.key === 'hanul5'); assert(z && !z.to[0]); run(r, A, 100, 1200); assert(!r.tools.includes(z)); } }
  { // 활의 길: 낮게 쏘면 담에 막히고 높게 쏘면 넘어간다. 맵 둘레와 지붕은 못 뚫는다
    const top = 100, m = { walls: [[-1000, -1000, 2000, 10], [-1000, 990, 2000, 10], [-1000, -1000, 10, 2000], [990, -1000, 10, 2000], [150, -200, 20, 400]], rooms: [], floor: () => 0, over: () => true }, shot = (p, x = 0, o = {}, brs = []) => { const g = Object.assign({}, m, o); return MAPS.depot.arrowRun(g, g.walls, null, brs, x, 0, 0, 0, p); };
    assert(shot(0).x < 148 && shot(0).x > 130); assert(shot(.9).x > 180 && shot(.9).x < 450); assert(shot(.9, 700).x < 990); assert(shot(.9, 0, { rooms: [[-50, -200, 200, 400]] }).x < 148, '천장'); assert(shot(.9, 0, { rooms: [[250, -200, 300, 400]] }).x < 251, '지붕 위에는 안 꽂힌다'); assert(shot(0, 0, {}, [[60, -50, 18, 100, 0]]).x < 60, '세운 벽'); assert(shot(-1.3).x < 40);
    for (const id in MAPS) { const g = MAPS[id]; let far = 0; for (let n = 0; n < 400; n++) { const x = Math.random() * g.W, y = Math.random() * g.H; if (g.walls.some(r => sb.inRect(x, y, 14, r))) continue; const e = g.arrowRun(g, g.walls, g.boxes, [], x, y, g.floor(x, y, 0), Math.random() * 7, Math.random() * 2.4 - 1); assert(!g.walls.some(r => sb.inRect(e.x, e.y, 2, r)) && isFinite(e.z) && e.pts.length > 1, id + ' 화살이 벽 속에'); far = Math.max(far, Math.hypot(e.x - x, e.y - y)); } assert(far < 620 && far > 300, id + far); } }
  { // 시위를 당긴 힘 k만큼 멀리. 이상한 값은 0~1로 자른다
    const far = k => { const [r, A] = start('hanul'); go(r, A, T0, [{ t: 'use', k: 0, at: { p: 0, k } }]); const z = r.tools.find(z => z.key === 'hanul0'); return z.to[7]; }; assert.deepStrictEqual([0, .5, 1, 9, 'x'].map(far), [420, 500, 580, 580, 420]);
    const m = { walls: [[-1000, -1000, 5000, 10], [-1000, 990, 5000, 10], [-1000, -1000, 10, 2000], [3990, -1000, 10, 2000]], rooms: [], floor: () => 0, over: () => true }, X40 = [0, 1].map(k => MAPS.depot.arrowRun(m, m.walls, null, [], 0, 0, 0, 0, .75, k).x); assert(X40[0] > 400 && X40[0] < 480 && X40[1] > 780 && X40[1] < 880, X40.join()); }
  console.log('피오니, 툰드라, 루멘, 민트, 베가, 리벳, 모로, 에코, 팔레트, 리프트, 솔렌, 닉스, 반타, 시엘, 앵커, 헤이븐, 한울 남매 점검 통과');
}
{ // 코빈
  use(MAPS); const T0 = 1e6, go = (r, id, now, evs = [], me = {}) => sb.step(r, id, me, evs, now), g = MAPS.depot, ev = (r, t) => r.ev.filter(e => e.t === t), J = v => JSON.stringify(v);
  const room = () => { const r = sb.newRoom(); Object.assign(r, { map: 'depot', ph: 'live', end: T0 + 9e4, sp: 1, zt: T0, dl: [], ob: [], rv: [], zn: [], sm: [], br: [] }); let n = 0; r.add = (t, x, y, a = 0, c = 'bolt') => { const id = 't' + ++n; r.pl[id] = { n: id, t, c, x, y, z: 0, gz: 0, a, hp: 100, ar: 0, al: true, k: 0, d: 0, cr: 0, w: 'rifle', sk: [1, c === 'corvin' ? 0 : 1, 1], u: 4, seen: 1e12, rs: 0 }; return id; }; r.kill = (a, b, now) => sb.hurt(r, r.pl[a], r.pl[b], 500, 'rifle', 'body', now); return r; };
  const { x: X, y: Y } = (() => { const r = room(); for (let y = 300; y < g.H - 300; y += 10) for (let x = 300; x < g.W - 700; x += 10) if ([-60, -30, 0, 30, 60].every(o => sb.clear(r, x, y + o, x + 400, y + o)) && [0, 100, 200, 300, 400].every(o => !sb.inWall(r, x + o, y, 50) && g.top(x + o, y) <= 0)) return { x, y }; })();
  const wall = (r, x) => r.br.push({ id: 1, team: 1, hp: 99, r: [X + x, Y - 90, 18, 180], end: T0 + 9e4 });
  { // E: 쓰러뜨린 적이 마지막에 쓴 스킬(안 썼으면 Q)을 한 번. 새로 쓰러뜨리면 바뀌고, 쓰러지면 사라진다
    const r = room(), A = r.add(0, X, Y, 0, 'corvin'), M = r.add(0, X, Y + 40), B = r.add(1, X + 300, Y, Math.PI, 'ink'), C = r.add(1, X + 300, Y + 30, Math.PI, 'keel'), D = r.add(1, X + 340, Y, Math.PI, 'mirror'); r.add(1, X + 380, Y); const p = r.pl[A];
    go(r, A, T0, [{ t: 'use', k: 1, range: 200 }]); assert(!(r.tools || []).length && p.sk[1] === 0, '훔치기 전에는 아무 일도 없다'); go(r, B, T0 + 100, [{ t: 'use', k: 1, range: 100 }]); r.tools = [];
    r.kill(M, C, T0 + 200); assert(!p.loot, '우리 편이 쓰러뜨린 적에게서는 못 훔친다'); r.kill(A, B, T0 + 300); assert.strictEqual(J([p.loot, p.sk]), '[["ink",1],[1,1,1]]'); assert.strictEqual(J(go(r, A, T0 + 350).loot), '["ink",1]'); assert(!go(r, D, T0 + 360).loot, '남에게는 안 보낸다');
    go(r, A, T0 + 400, [{ t: 'use', k: 1, range: 200 }]); assert.strictEqual(r.tools.map(z => z.key + z.t).join(), 'ink10'); assert.strictEqual(ev(r, 'kit').pop().c, 'ink'); assert.strictEqual(J([p.c, p.sk[1]]), '["corvin",0]'); go(r, A, T0 + 900, [{ t: 'use', k: 1, range: 200 }]); assert.strictEqual(r.tools.length, 1, '한 번만');
    r.pl[D].lsk = 1; r.kill(A, D, T0 + 1000); assert.strictEqual(J(p.loot), '["mirror",0]', '혼자 못 쓰는 자리 바꾸기 대신 분신'); r.kill('t6', A, T0 + 1100); assert.strictEqual(J([p.loot, p.sk[1]]), '[null,0]'); }
  { // 라운드를 넘겨도 남고, E는 못 산다
    const r = room(), A = r.add(0, X, Y, 0, 'corvin'), p = r.pl[A]; p.loot = ['ink', 0]; p.sk = [0, 1, 0]; sb.standUp(p); assert.strictEqual(J([p.loot, p.sk]), '[["ink",0],[1,1,1]]'); p.loot = null; p.sk = [0, 1, 0]; sb.standUp(p); assert.strictEqual(J(p.sk), '[1,0,1]');
    r.ph = 'prep'; p.cr = 900; go(r, A, T0 + 50, [{ t: 'buy', w: 'skE' }, { t: 'buy', w: 'skQ' }]); assert.strictEqual(J([p.sk, p.cr]), '[[2,0,1],700]'); }
  { // Q: 0.5초 뒤 적의 크레딧 200을 빼앗고 내 탄창이 찬다. 벽 뒤로 숨으면 끊긴다
    const cut = w => { const r = room(), A = r.add(0, X, Y, 0, 'corvin'), B = r.add(1, X + 300, Y, Math.PI); r.pl[A].cr = 100; r.pl[B].cr = 900; go(r, A, T0, [{ t: 'use', k: 0 }]); go(r, A, T0 + 300); assert(!r.pl[A].supply); if (w) wall(r, 150); go(r, A, T0 + 600); return [r.pl[A].supply || 0, ev(r, 'clip').length, ev(r, 'slip').length, r.pl[A].cr, r.pl[B].cr]; }; assert.strictEqual(J([cut(), cut(1)]), '[[1,1,0,300,700],[0,0,1,100,900]]'); }
  { // C: 놓고 0.6초 뒤부터 적에게만 한 번
    const r = room(), A = r.add(0, X, Y, 0, 'corvin'), M = r.add(0, X + 200, Y), B = r.add(1, X + 390, Y, Math.PI), p = r.pl; p[B].ar = 40; go(r, A, T0, [{ t: 'use', k: 2, range: 200 }]); go(r, A, T0 + 1000); assert(!r.tools[0].bit, '우리 편은 안 걸린다'); assert.strictEqual(J(r.tools[0].to), '["rifle",0]'); p[B].x = X + 215; go(r, A, T0 + 1100); assert.strictEqual(J([p[B].ar, p[A].ar, p[B].mkT > T0 + 4000, p[B].hp]), '[15,25,true,100]'); go(r, A, T0 + 1200); assert.strictEqual(p[B].ar, 15); go(r, A, T0 + 1300); assert(!r.tools.some(z => z.end > T0 + 1300)); }
  { // C: 미끼는 든 총과 스킨 그대로, 칼이면 주무기, 없으면 권총. 진짜 총은 그대로 남는다
    const bait = (o, kn) => { const r = room(), A = r.add(0, X, Y, 0, 'corvin'), p = Object.assign(r.pl[A], { eq: { sniper: 3, magnum: 4 } }, o), was = J([p.w, p.wk, p.o]); go(r, A, T0, [{ t: 'use', k: 2, range: 200, kn }]); assert.strictEqual(J([p.w, p.wk, p.o]), was); return r.tools[0].to.join(); };
    assert.strictEqual(J([bait({ w: 'sniper' }), bait({ w: 'smg', wk: ['smg', 7] }), bait({ w: 'magnum', o: ['sniper', null] }), bait({ w: 'magnum', o: ['sniper', null] }, true), bait({ w: 'magnum', o: null }, true), bait({ w: 'pistol' })]), '["sniper,3","smg,7","magnum,4","sniper,3","magnum,4","pistol,0"]'); }
  { // X: 1초 뒤 적의 필살기 점수는 0이 되고 나는 그 필살기를 한 번 쓴다
    const r = room(), A = r.add(0, X, Y, 0, 'corvin'), B = r.add(1, X + 300, Y, Math.PI, 'ink'), p = r.pl[A]; go(r, A, T0, [{ t: 'ult' }]); assert.strictEqual(p.u, 0); go(r, A, T0 + 900); assert.strictEqual(r.pl[B].u, 4); go(r, A, T0 + 1050); assert.strictEqual(J([r.pl[B].u, p.loot, p.sk[1]]), '[0,["ink",3],1]'); go(r, A, T0 + 1200, [{ t: 'use', k: 1, range: 200 }]); assert(r.tools.some(z => z.key === 'ink3' && z.t === 0)); assert.strictEqual(p.u, 0);
    const q = room(), C = q.add(0, X, Y, 0, 'corvin'), D = q.add(1, X + 300, Y, Math.PI, 'ink'); go(q, C, T0, [{ t: 'ult' }]); wall(q, 150); go(q, C, T0 + 1050); assert.strictEqual(J([q.pl[D].u, q.pl[C].loot || null]), '[4,null]', '벽 뒤로 숨으면 끊긴다'); }
  let n = 0; for (const c of Object.keys(sb.CD_OK)) if (c !== 'corvin') for (const k of [0, 1, 2, 3]) if (!sb.NO_LOOT[c + k]) { // 모든 캐릭터의 모든 스킬을 훔쳐 써도 멈추지 않고, 쓴 뒤에는 도로 코빈이다
    const r = room(), A = r.add(0, X, Y, 0, 'corvin'), M = r.add(0, X + 60, Y + 30), dead = r.add(0, X, Y + 60), B = r.add(1, X + 250, Y, Math.PI), p = r.pl[A]; r.pl[dead].al = false; r.pl[dead].did0 = 1; p.loot = [c, k]; p.sk[1] = 1; p.hp = 50; r.br.push({ id: 1, team: 0, hp: 99, r: [X + 90, Y - 90, 18, 60], end: T0 + 9e4 });
    go(r, A, T0, [{ t: 'use', k: 1, range: 200, pick: 0 }]); assert.strictEqual(p.c, 'corvin', c + k); if (p.sk[1] === 0) n++; else assert(['haru1', 'simji3', 'geumeum2', 'ieum0', 'ieum1', 'ieum3', 'morrow3', 'echo1', 'echo3', 'nix1'].includes(c + k), '안 써지는 스킬 ' + c + k); for (let t = 100; t < 14000; t += 100) go(r, t % 200 ? A : B, T0 + t); assert.strictEqual(p.c, 'corvin'); }
  console.log(`코빈 점검 통과 (훔친 스킬 ${n}가지)`);
}
{ // 심지: 땅굴, 손 내밀기, 한 명 모자람, 땅 꺼짐
  use(MAPS); const T0 = 1e6, go = (r, id, now, evs = [], me = {}) => sb.step(r, id, me, evs, now), g = MAPS.depot, D = sb.HOLE_D;
  const room = (map = 'depot') => { const r = sb.newRoom(); Object.assign(r, { map, ph: 'live', end: T0 + 9e4, sp: 1, zt: T0 }); let n = 0; r.add = (t, x, y, a = 0, c = 'simji') => { const id = 'j' + ++n; r.pl[id] = { n: id, t, c, x, y, z: 0, gz: 0, a, hp: 100, al: true, k: 0, d: 0, cr: 0, w: 'rifle', sk: [1, 1, 1], u: 4, seen: 1e12, rs: 0 }; return id; }; return r; };
  const spot = (() => { const r = room(); for (let y = 300; y < g.H - 300; y += 10) for (let x = 300; x < g.W - 600; x += 10) if ([-20, 0, 20].every(o => sb.clear(r, x, y + o, x + 440, y + o)) && !sb.inWall(r, x + 440, y, 30) && !sb.inWall(r, x, y, 30) && String(sb.holeSpot(r, x + 220, y)) === [x + 220, y, 115].join()) return { x, y }; })(), ev = (r, t) => r.ev.filter(e => e.t === t), at = (p, o = {}) => ({ sp: 100, x: p.x, y: p.y, a: p.a, z: p.z, ...o });
  { // Q: 두 입구 사이를 앉아서 오간다. 적도 탄다. 땅속에서는 안 맞고, 나와서 한 번 일어서야 다시 탄다
    const r = room(), A = r.add(0, spot.x, spot.y), B = r.add(1, spot.x + 300, spot.y + 8, Math.PI), p = r.pl; go(r, A, T0, [{ t: 'use', k: 0, range: 300 }]); const o = r.tools[0]; assert.deepStrictEqual([o.x, o.y, ...o.to], [spot.x, spot.y, spot.x + 300, spot.y]);
    go(r, B, T0 + 100, [], at(p[B])); assert(!r.tun.length, '서서는 안 들어간다'); go(r, B, T0 + 200, [], at(p[B], { c: 1 })); assert(r.tun.length === 1 && p[B].dive > T0 + 900); assert.deepStrictEqual([...go(r, A, T0 + 300).tun], [B]); sb.hurt(r, p[A], p[B], 50, 'rifle', 'body', T0 + 400); assert.strictEqual(p[B].hp, 100);
    go(r, A, T0 + 1050); assert(Math.hypot(p[B].x - spot.x, p[B].y - spot.y) < 2, '반대쪽으로 나온다'); p[B].cz = 1; go(r, A, T0 + 2500); assert(!r.tun.length, '앉은 채로는 다시 안 탄다'); p[B].cz = 0; go(r, A, T0 + 2600); p[B].cz = 1; go(r, A, T0 + 2700); assert(r.tun.length === 1); go(r, A, T0 + 2700 + 900); go(r, A, T0 + sb.TUN_LIFE + 100); assert(!r.tools.length);
    const q = room(), C = q.add(0, spot.x, spot.y); q.br.push({ id: 1, team: 0, hp: 9e9, r: [spot.x + 30, spot.y - 100, 18, 200], end: T0 + 9e4 }); go(q, C, T0, [{ t: 'use', k: 0, range: 300 }]); assert.strictEqual(q.pl[C].sk[0], 1, '바로 앞이 막혀 있으면 닳지 않는다'); }
  { // E: 8m 안의 우리 편만 풀어 주고, 2초 동안 다시 걸리지 않는다
    const r = room(), A = r.add(0, spot.x, spot.y), M = r.add(0, spot.x + 100, spot.y), F = r.add(0, spot.x + 400, spot.y), B = r.add(1, spot.x + 60, spot.y), p = r.pl; for (const k of [M, F, B]) p[k].root = p[k].sil = p[k].fgt = T0 + 5000; go(r, A, T0, [{ t: 'use', k: 1 }]);
    assert(!p[M].root && !p[M].sil && !p[M].fgt && p[F].root && p[B].root); assert.deepStrictEqual([...ev(r, 'kit')[0].v].slice(6), [A, M]); p[M].root = T0 + 5000; go(r, A, T0 + 500); assert(!p[M].root); go(r, A, T0 + sb.GRAB_MS + 100); p[M].root = T0 + 5000; go(r, A, T0 + sb.GRAB_MS + 200); assert(p[M].root, '2초가 지나면 다시 걸린다'); p[A].dive = p[A].jammed = T0 + 9000; p[A].grab = T0 + 9000; go(r, A, T0 + sb.GRAB_MS + 300); assert(p[A].jammed, '잠수가 막은 총은 그대로'); }
  { // C: 10초 안에 우리 편을 쓰러뜨린 적이 4초 동안 드러난다
    const r = room(), A = r.add(0, spot.x, spot.y), M = r.add(0, spot.x + 100, spot.y), N = r.add(0, spot.x + 140, spot.y), B = r.add(1, spot.x + 300, spot.y), p = r.pl; go(r, A, T0, [{ t: 'use', k: 2 }]); assert(go(r, M, T0 + 50).roll > 9000 && go(r, B, T0 + 50).roll === undefined, '우리 편만 안다'); sb.hurt(r, p[B], p[M], 200, 'rifle', 'body', T0 + 1000); assert(p[B].mkT === T0 + 1000 + sb.ROLL_SEEN && p[B].mkTeam === 0 && ev(r, 'roll').length === 1);
    p[B].mkT = 0; go(r, A, T0 + sb.ROLL_MS + 100); sb.hurt(r, p[B], p[N], 200, 'rifle', 'body', T0 + sb.ROLL_MS + 200); assert(!p[B].mkT, '10초가 지나면 끝'); }
  { // X: 1.2초 뒤 땅이 꺼진다. 안에 있으면 못 걸어 나오고, 멀리서는 서로 안 보이고, 가장자리에서는 보인다. 끝나면 밀어 올려 준다
    const r = room(), A = r.add(0, spot.x, spot.y), B = r.add(1, spot.x + 220, spot.y), p = r.pl; go(r, A, T0, [{ t: 'ult', range: 220 }]); const o = r.hole; assert(o && o.r === 115 && p[A].u === 0 && g.floor(o.x, o.y) === 0, '예고하는 동안에는 그대로'); const O = T0 + sb.HOLE_WARN;
    go(r, A, O + 50); assert.strictEqual(g.floor(o.x, o.y), -D); assert.deepStrictEqual([...go(r, B, O + 60).hole].slice(0, 3), [o.x, o.y, 115]); assert(sb.moveOk(r, p[B], p[B].x + 10, p[B].y, O + 100, 0) && p[B].gz === 0, '아직 떨어지지 않았다'); for (const ms of [700, 1700]) go(r, B, O + ms, [], at(p[B], { z: -D })); assert.deepStrictEqual([p[B].z, p[B].gz], [-D, -D]);
    assert(!sb.sees(r, p[A], p[B]) && !sb.sees(r, p[B], p[A]), '멀리서는 안 보인다'); const e = { x: o.x - 118, y: o.y, z: 0 }, near = { x: o.x - 40, y: o.y, z: -D }; assert(sb.sees(r, e, near), '가장자리에서는 내려다보인다'); assert(!sb.moveOk(r, p[B], o.x + 130, o.y, O + 1900, -D), '걸어 나오지 못한다'); const bx = p[B].x; sb.shove(r, p[B], 0, 300); assert(p[B].x > bx && Math.hypot(p[B].x - o.x, p[B].y - o.y) < o.r, '밀려도 구덩이 안');
    r.dev = { x: o.x, y: o.y, z: -D, t: T0 }; r.hole.end -= 0; go(r, A, r.hole.end - 500); assert(p[B].gz > -D && p[B].gz < 0, '땅과 함께 올라온다'); go(r, A, r.hole.end + 50); assert(!r.hole && p[B].gz === 0 && p[B].z === 0 && r.dev.z === 0 && g.floor(o.x, o.y) === 0); assert(sb.moveOk(r, p[B], p[B].x + 10, p[B].y, O + 9000, 0)); p[A].u = 4; go(r, A, O + 9100, [{ t: 'ult', range: 220 }]); assert(!r.hole || Math.hypot(r.hole.x - o.x, r.hole.y - o.y) > 115, '장치 밑은 꺼지지 않는다'); r.hole = null; sb.holeSet(r, O + 9200); }
  for (const [id, m] of Object.entries(MAPS)) { let ok = 0, n = 0; const r = room(id); r.brN = 0; for (let y = 60; y < m.H; y += 90) for (let x = 60; x < m.W; x += 90) if (!sb.inWall(r, x, y, 20, 0) && !m.floor(x, y, 0)) { n++; const h = sb.holeSpot(r, x, y); if (h) { ok++; for (let i = 0; i < 24; i++) for (const k of [1, .5]) { const a = h[0] + Math.cos(i) * h[2] * k, b = h[1] + Math.sin(i) * h[2] * k; assert(!sb.inWall(r, a, b, 2, 0) && m.floor(a, b, 200) === 0, id + ' ' + h); } } } assert(ok / n > .5, id + ' 꺼질 수 있는 땅 ' + (ok / n).toFixed(2)); if (process.env.HOLES) console.log(id, (ok / n).toFixed(2)); }
  { // 봇: 꺼진 땅으로 걸어 들어가거나 나오지 않고, 길 찾기는 구덩이를 모른다
    const r = room(), A = r.add(0, spot.x, spot.y), p = r.pl[A]; p.bot = 1; r.hole = { x: spot.x + 160, y: spot.y, r: 115, t: 0, at: 0, end: T0 + 9e5 }; sb.holeSet(r, T0); for (let i = 0; i < 60; i++) sb.botMove(r, p, spot.x + 600, spot.y, 12, T0 + i, 0); assert(Math.hypot(p.x - spot.x - 160, p.y - spot.y) >= 114, '들어가지 않는다'); p.x = spot.x + 160; p.y = spot.y; p.z = -D; for (let i = 0; i < 60; i++) sb.botMove(r, p, spot.x + 600, spot.y, 12, T0 + i, 0); assert(Math.hypot(p.x - spot.x - 160, p.y - spot.y) <= 115, '나오지 않는다'); r.hole = null; sb.holeSet(r, T0); }
  { const r = room(), A = r.add(0, spot.x, spot.y); r.ph = 'lobby'; r.pl[A].c = 'bolt'; go(r, A, T0, [{ t: 'pick', char: 'simji' }]); assert.strictEqual(r.pl[A].c, 'bolt', '시즌 5 전에는 고를 수 없다'); for (let n = 0; n < 300; n++) { const b = { t: 0 }; sb.botChar(r, b); assert(b.c !== 'simji'); } r.pl[A].ch = { simji: 1 }; go(r, A, T0 + 10, [{ t: 'pick', char: 'haru' }]); assert.strictEqual(r.pl[A].c, 'bolt'); go(r, A, T0 + 20, [{ t: 'pick', char: 'simji' }]); assert.strictEqual(r.pl[A].c, 'simji', '미리 받은 계정은 시즌 전에도 고른다'); r.pl[A].c = 'bolt'; r.pl[A].ch = null; sb.SIMJI_AT = 0; go(r, A, T0 + 50, [{ t: 'pick', char: 'simji' }]); assert.strictEqual(r.pl[A].c, 'simji'); sb.SIMJI_AT = Infinity; }
  use(MAPS1); console.log('심지의 스킬 네 가지 점검 통과');
}

{ // 페로: 휘는 총열, 돌아오는 고철, 철판 딛기, 맞물리는 철벽
  use(MAPS); const T0 = 1e6; let n = 0, map = 'depot';
  const room = () => { const r = sb.newRoom(); Object.assign(r, { map, ph: 'live', end: T0 + 9e4, sp: 1, zt: T0 }); r.add = (t, x, y, a = 0) => { const id = 'f' + ++n; r.pl[id] = { n: id, t, c: 'ferro', x, y, z: 0, gz: 0, a, hp: 100, al: true, k: 0, d: 0, cr: 0, w: 'rifle', sk: [1, 1, 1], u: 4, seen: 1e12, rs: 0 }; return id; }; return r; };
  const go = (r, id, now, me = {}, evs = []) => sb.step(r, id, me, evs, now), O = (() => { for (map in MAPS) { const m = MAPS[map], r = room(); for (let y = 300; y < m.H - 300; y += 30) for (let x = 300; x < m.W - 900; x += 30) if ([-150, -90, -30, 30, 90, 150].every(o => sb.clear(r, x, y + o, x + 600, y + o)) && [0, 150, 300, 450, 600].every(o => [-120, 0, 120].every(v => (!m.ground || m.ground(x + o, y + v) === 0) && !sb.inWall(r, x + o, y + v, 30)))) return { x, y }; } })();
  { const r = room(), A = r.add(0, O.x, O.y), B = r.add(1, O.x + 500, O.y), C = r.add(1, O.x + 300, O.y + 90), F = r.add(0, O.x + 200, O.y); go(r, A, T0, {}, [{ t: 'use', k: 0 }]); // Q: 겨눈 적 하나만 3초
    assert(go(r, B, T0 + 100).kit.coil && !go(r, C, T0 + 100).kit.coil && !go(r, F, T0 + 100).kit.coil); assert(!go(r, B, T0 + 3010).kit.coil, '3초면 풀린다'); }
  { const r = room(), A = r.add(0, O.x, O.y), hit = r.add(1, O.x + 200, O.y + 20), off = r.add(1, O.x + 200, O.y + 60), mate = r.add(0, O.x + 100, O.y), past = r.add(1, O.x + 440, O.y); sb.kitCast(r, A, r.pl[A], 1, T0, 380); // E: 고철에서 지금 내 자리까지의 줄 위에 있으면 누구나, 한 번
    go(r, A, T0 + 1450); assert.strictEqual(r.pl[hit].hp, 100, '돌아오기 전에는 안 다친다'); go(r, A, T0 + 1510); go(r, A, T0 + 1600); assert.deepStrictEqual([hit, off, mate, past].map(i => r.pl[i].hp), [60, 100, 60, 100], '사이에 선 우리 편도 맞는다'); assert.strictEqual(r.pl[A].hp, 100); assert(!r.tools.some(z => z.end > T0 + 1600) && r.ev.some(e => e.t === 'yank'));
    const w = room(), a = w.add(0, O.x, O.y), b = w.add(1, O.x + 100, O.y); sb.kitCast(w, a, w.pl[a], 1, T0, 380); w.br.push({ id: 1, team: 1, hp: 250, r: [O.x + 200, O.y - 60, 18, 120], z: 0, end: T0 + 9e4 }); go(w, a, T0 + 1510); assert.strictEqual(w.pl[b].hp, 100, '벽을 만나면 멈춘다');
    const d = room(), p = d.add(0, O.x, O.y), q = d.add(1, O.x + 200, O.y); d.add(0, O.x, O.y + 90); sb.kitCast(d, p, d.pl[p], 1, T0, 380); d.pl[p].al = false; go(d, p, T0 + 1510); assert.strictEqual(d.pl[q].hp, 100, '내가 쓰러지면 안 돌아온다'); }
  { const r = room(), A = r.add(0, O.x, O.y), P = r.pl[A], pos = z => ({ sp: sb.tok(r, P), x: O.x, y: O.y, z, a: 0 }); r.add(1, O.x + 600, O.y); go(r, A, T0, pos(0)); sb.kitCast(r, A, P, 2, T0); for (let t = 50; t <= 1000; t += 50) go(r, A, T0 + t, pos(Math.min(50, t / 6))); // C: 4초 동안만 50까지 떠 있을 수 있다
    assert.strictEqual(P.z, 50); assert(go(r, A, T0 + 1000, pos(50)).kit.plate === 3000); for (let t = 1050; t <= 5200; t += 50) go(r, A, T0 + t, pos(50)); assert(P.z <= 40, '끝나면 더 못 떠 있는다'); assert.strictEqual(go(r, A, T0 + 5300, pos(0)).kit.plate, 0); }
  for (const a of [0, Math.PI / 2]) { const at = (u, v) => a ? [O.x + 300 + v, O.y + u] : [O.x + 300 + u, O.y + v], r = room(), A = r.add(0, ...(a ? [O.x + 300, O.y - 100] : [O.x, O.y]), a), base = a ? 100 : 300, S = r.add(1, ...at(0, 60)), M = r.add(0, ...at(20, -5)), out = r.add(1, ...at(a ? 260 : 220, 0)); // X: 1.2초 뒤에만 문다. 우리 편도 물리고, 닫힌 자리에 벽이 남는다
    sb.kitCast(r, A, r.pl[A], 3, T0, base); go(r, A, T0 + 1150); assert(r.pl[S].hp === 100 && !r.br.length); go(r, A, T0 + 1210); assert.deepStrictEqual([S, M, out].map(i => r.pl[i].hp), [20, 20, 100]); assert.strictEqual(r.br.length, 1);
    const w = r.br[0].r; assert((w[2] > w[3]) === !a, '바라보는 쪽으로 길다'); assert(![S, M].some(i => sb.inWall(r, r.pl[i].x, r.pl[i].y, 12)), '벽 속에 끼지 않는다'); go(r, A, T0 + 6300); assert(!r.br.length); }
  { const r = room(), A = r.add(0, O.x, O.y), E = r.add(0, O.x + 145, O.y - 15); sb.kitCast(r, A, r.pl[A], 3, T0, 300); go(r, A, T0 + 1210); assert(r.br.length === 1 && Math.abs(r.pl[E].y - O.y) > 22 && r.pl[E].hp === 100, '벽 끝에 걸친 사람은 비켜 서고 벽은 남는다'); }
  use(MAPS1); console.log('페로의 스킬 네 가지 점검 통과');
}

{ // 오르도: 굴복, 불가침, 기억 지우기, 가짜 최후
  sb.GEO = { depot: { walls: [] } }; const T0 = 1e6;
  const room = () => { const r = sb.newRoom(); Object.assign(r, { map: 'depot', ph: 'live', end: T0 + 9e4, sp: 1, zt: T0 }); let n = 0; r.add = (t, x, y, a = 0, c = 'ordo') => { const id = 'o' + ++n; return r.pl[id] = { id, n: id, t, c, x, y, z: 0, gz: 0, a, hp: 100, al: true, k: 0, d: 0, cr: 0, w: 'rifle', sk: [1, 1, 1], u: 4, seen: 1e12, rs: 0 }; }; return r; };
  const go = (r, p, now, evs = []) => sb.step(r, p.id, {}, evs, now), hit = (r, by, q, now, dmg = 30, src = 'rifle') => { const h = q.hp; sb.hurt(r, by, q, dmg, src, 'body', now); return h - q.hp; };
  { // Q: 0.8초 뒤 안에 서 있으면 우리 편도. 앉거나 벗어나면 괜찮다
    const r = room(), P = r.add(0, 500, 500), up = r.add(1, 700, 500), low = r.add(1, 720, 500), out = r.add(1, 740, 500), pal = r.add(0, 690, 500); low.cz = 1;
    sb.kitCast(r, P.id, P, 0, T0, 200); go(r, P, T0 + 700); assert(!up.knl); out.x = 900; go(r, P, T0 + 810); assert(up.knl > T0 + 2800 && !low.knl && !out.knl && pal.knl, '서 있던 사람만 무릎을 꿇는다');
    sb.step(r, up.id, { sp: sb.tok(r, up), x: up.x, y: up.y, a: 0, c: 0 }, [], T0 + 900); assert.strictEqual(up.cz, 1, '일어나려 해도 못 일어난다'); sb.step(r, up.id, { sp: sb.tok(r, up), x: up.x, y: up.y, a: 0, c: 0 }, [], T0 + 2900); assert.strictEqual(up.cz, 0);
    const think = sb.botThink; sb.botThink = () => {}; up.bot = 1; up.knl = T0 + 5000; r.bk = 0; go(r, P, T0 + 3100); assert.strictEqual(up.cz, 1, '봇도 무릎을 꿇는다'); r.bk = 0; go(r, P, T0 + 5100); assert.strictEqual(up.cz, 0); sb.botThink = think;
  }
  { // E: 막 밖에서 쏜 총알만 막고, 안의 우리 편도 지킨다. 총을 쏘면 꺼진다
    const r = room(), P = r.add(0, 500, 500), pal = r.add(0, 560, 500), far = r.add(1, 800, 500), near = r.add(1, 580, 500);
    sb.kitCast(r, P.id, P, 1, T0); assert.deepStrictEqual([hit(r, far, P, T0 + 10), hit(r, far, pal, T0 + 20), hit(r, near, P, T0 + 30), hit(r, far, P, T0 + 40, 8, 'burn'), hit(r, P, far, T0 + 50)], [0, 0, 30, 8, 30]);
    const back = r.add(0, 300, 500); assert.strictEqual(hit(r, far, back, T0 + 55), 0, '막 뒤에 선 우리 편도 지킨다'); back.y = 900; assert.strictEqual(hit(r, far, back, T0 + 56), 30, '막을 지나지 않는 총알은 맞는다');
    P.x = 1200; assert.strictEqual(hit(r, far, pal, T0 + 60), 30, '막은 오르도를 따라간다'); P.x = 500; assert.strictEqual(hit(r, far, P, T0 + 70), 0);
    go(r, P, T0 + 80, [{ t: 'shot', x1: 500, y1: 500, x2: 800, y2: 500 }]); assert.strictEqual(hit(r, far, P, T0 + 90), 30, '쏘면 꺼진다'); sb.kitCast(r, P.id, P, 1, T0 + 100); assert.strictEqual(hit(r, far, P, T0 + 3110, 5), 5, '3초');
  }
  { // C: 0.4초 뒤 앞쪽 부채꼴 안의 모두, 쓴 사람만 빼고
    const r = room(), P = r.add(0, 500, 500), front = r.add(1, 800, 520), side = r.add(1, 520, 800), far = r.add(1, 1000, 500), pal = r.add(0, 700, 500);
    sb.kitCast(r, P.id, P, 2, T0); go(r, P, T0 + 300); assert(!front.fgt); const v = go(r, P, T0 + 410); assert(front.fgt > T0 + 4400 && !side.fgt && !far.fgt && pal.fgt && !P.fgt); assert(sb.flags(front, T0 + 500) !== 0 && v);
  }
  { // X: 한 사람만 왕좌에서 다시 일어난다. 처치가 되지 않고, 왕좌를 부수거나 멀면 그냥 쓰러진다
    const make = () => { const r = room(), P = r.add(0, 500, 500), pal = r.add(0, 700, 500), foe = r.add(1, 900, 500); r.add(1, 950, 500); sb.kitCast(r, P.id, P, 3, T0, 60); return { r, P, pal, foe, o: r.ob[0] }; };
    { const { r, P, pal, foe, o } = make(); assert.strictEqual([o.x, o.y].join(), '560,500'); hit(r, foe, pal, T0 + 10, 200); assert(pal.al && pal.hp === 50 && pal.x === 560 && pal.fx && !foe.k && !pal.d && !r.ob.length); assert.strictEqual(r.ev.filter(e => e.t === 'wake').length, 1); hit(r, foe, P, T0 + 20, 200); assert(!P.al && foe.k === 1, '한 번만'); }
    { const { r, pal, foe } = make(); pal.x = 900; hit(r, foe, pal, T0 + 10, 200); assert(!pal.al, '멀면 안 된다'); }
    { const { r, pal, foe } = make(); hit(r, foe, pal, T0 + 8010, 200); assert(!pal.al, '8초'); }
    { const { r, P, pal, foe, o } = make(), n = Math.ceil(150 / sb.WEAPONS.rifle.dmg); for (let i = 0; i < n; i++) { assert.strictEqual(r.ob.length, 1); go(r, foe, T0 + 100 + i, [{ t: 'ohit', id: o.id }]); } assert(!r.ob.length && r.ev.some(e => e.t === 'crumble')); hit(r, foe, pal, T0 + 200, 200); assert(!pal.al, '부수면 안 된다'); }
    { const { r, P, foe, o } = make(); go(r, P, T0 + 50, [{ t: 'ohit', id: o.id }]); assert.strictEqual(o.hp, 150, '우리 편은 못 부순다'); hit(r, foe, P, T0 + 60, 200); assert(P.al && P.hp === 50, '자신도 된다'); }
  }
  sb.GEO = MAPS1; console.log('오르도의 스킬 네 가지 점검 통과');
}

// 규칙 점검
sb.LINE = 0; // 첫 라운드의 카드 소개 시간은 '프로필 카드 점검'에서만 본다
const s = sb.newRoom(); let t = 1000, a, b;
const sp = id => sb.tok(s, s.pl[id]);
const put = (id, x, y) => { s.pl[id].x = x; s.pl[id].y = y; }; // 점검용: 원하는 자리에 세워 둔다
const wait = ms => { for (const end = t + ms; t < end;) { t += 500; sb.step(s, a, {}, [], t); sb.step(s, b, {}, [], t); } }; // 둘 다 계속 접속 중
a = sb.step(s, '', {}, [{ t: 'join', name: 'a' }, { t: 'pick', team: 0, char: 'bolt' }], t).id;
b = sb.step(s, '', {}, [{ t: 'pick', team: 1, char: 'lumi' }, { t: 'start' }], t).id;
assert.strictEqual(s.ph, 'lobby', '학생은 시작할 수 없음');
assert(sb.step(s, '', { key: 'wrong' }, [{ t: 'start' }], t).err);
sb.step(s, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map: 'depot' }], t);
sb.step(s, b, {}, [{ t: 'pick', char: 'ember' }], t); assert.strictEqual(s.pl[b].c, 'lumi', '경기 중에는 캐릭터를 못 바꿈');
assert.strictEqual(s.ph, 'prep');
sb.step(s, a, {}, [{ t: 'buy', w: 'rifle' }], t);
assert.strictEqual(s.pl[a].w, 'pistol', '돈이 모자라면 못 삼');
wait(12500); assert.strictEqual(s.ph, 'live');
sb.step(s, a, {}, [{ t: 'buy', w: 'pistol' }], t);
sb.step(s, a, { sp: 0, x: 2080, y: 540, a: 0 }, [], t);       // 예전 라운드 번호의 위치는 무시
assert.strictEqual(s.pl[a].x, 240);
put(a, 2080, 540); sb.step(s, a, { sp: sp(a), x: 2080, y: 540, a: 0 }, [{ t: 'hit', target: b }, { t: 'hit', target: b }, { t: 'shot', x1: 1, y1: 1, x2: 2, y2: 2 }], t);
assert.strictEqual(s.pl[a].x, 2080);
assert.strictEqual(s.pl[b].hp, 48);
put(a, 2080, 540); sb.step(s, a, { sp: sp(a), x: 2080, y: 540, a: 3.1 }, [{ t: 'hit', target: b }], t); assert.strictEqual(s.pl[b].hp, 48, '등 뒤로는 못 맞힘');
put(a, 240, 540); sb.step(s, a, { sp: sp(a), x: 240, y: 540, a: 0 }, [{ t: 'hit', target: b }], t); assert.strictEqual(s.pl[b].hp, 48, '사거리 밖은 못 맞힘');
s.pl[b].hp = 100;
put(a, 2080, 540); sb.step(s, a, { sp: sp(a), x: 2080, y: 540, a: 0 }, [1, 2, 3, 4, 5, 6, 7, 8].map(() => ({ t: 'hit', target: b })), t); assert.strictEqual(s.pl[b].hp, 100 - 26 * 3, '권총으로 한순간에 8발은 못 맞힘 (허용량이 3발 남아 있었음)');
s.pl[a].hb = 7; s.pl[b].hp = 48; s.pl[b].log = s.pl[b].log.slice(0, 2);
put(b, 2160, 540); const rb = sb.step(s, b, { sp: sp(b), x: 2160, y: 540, a: 0, q: 0 }, [{ t: 'heal' }], t += 100);
assert.strictEqual(rb.ev.filter(e => e.t === 'shot').length, 1, '상대의 총알 궤적을 받아야 함');
assert.strictEqual(s.pl[b].hp, 98);
put(a, 2080, 540); let r = sb.step(s, a, { sp: sp(a), x: 2080, y: 540, a: 0 }, [1, 2, 3, 4].map(() => ({ t: 'hit', target: b })), t);
assert.strictEqual(r.ph, 'end'); assert.strictEqual(sb.step(s, b, {}, [], t).log.length, 6, '죽은 사람은 피해 기록을 받음'); assert.strictEqual(String(s.sc), '1,0'); assert.strictEqual(s.pl[a].k, 1);
assert.strictEqual(s.pl[a].cr, 800 + 200 + 3000); assert.strictEqual(s.pl[b].cr, 800 + 1900);
wait(4500); assert.strictEqual(s.ph, 'prep');
sb.step(s, a, {}, [{ t: 'buy', w: 'rifle' }], t); sb.step(s, b, {}, [{ t: 'buy', w: 'sniper' }, { t: 'buy', w: 'vest1' }], t);
assert.strictEqual(s.pl[a].w, 'rifle'); assert.strictEqual(s.pl[a].cr, 1100); assert.strictEqual(s.pl[b].ar, 25); assert.strictEqual(s.pl[b].w, 'pistol');
wait(12500); assert.strictEqual(s.ph, 'live');
put(b, 1510, 450);
put(a, 1500, 450); sb.step(s, a, { sp: sp(a), x: 1500, y: 450, a: 0 }, [{ t: 'hit', target: b, part: 'head' }, { t: 'plant' }], t);
assert.strictEqual(s.pl[b].hp, 40, '소총 머리 피해 85 중 25는 방탄복이 받음'); assert.strictEqual(s.pl[b].ar, 0);
s.pl[b].hp = 15;
// 방벽은 누적 피해 250에서 깨진다 (소총 34 x 8발)
put(b, 1510, 450); sb.step(s, b, { sp: sp(b), x: 1510, y: 450, a: 0 }, [{ t: 'wall', r: [1300, 100, 18, 130], d: 6 }], t);
const wid = s.br[0].id;
sb.step(s, a, {}, [1, 2, 3, 4, 5, 6, 7].map(() => ({ t: 'bhit', id: wid })), t); assert.strictEqual(s.br.length, 1);
sb.step(s, a, {}, [{ t: 'bhit', id: wid }], t); assert.strictEqual(s.br.length, 0);
assert.strictEqual(String(s.pl[b].log[0]), 'a,rifle,head,85');
assert.strictEqual(s.ph, 'planted');
// 스킬: 불 장판은 그 위의 모두에게 계속 피해, 철갑은 피해 절반, 필살기 점수는 라운드마다 +1
assert.strictEqual(s.pl[a].u, 3, '라운드 2번 + 처치 1번');
put(b, 1510, 450); sb.step(s, b, { sp: sp(b), x: 1510, y: 450, a: 0 }, [{ t: 'zone', kind: 'burn', x: 1400, y: 450, r: 100, d: 5 }, { t: 'armor' }], t);
put(a, 1400, 450); const hpA = s.pl[a].hp; wait(1000);
assert(s.pl[a].hp < hpA && s.pl[b].hp === 15, '불 위에 있는 사람만 다침');
put(a, 1500, 450); sb.step(s, a, { sp: sp(a), x: 1500, y: 450, a: 0 }, [{ t: 'hit', target: b, part: 'legs' }], t);
assert.strictEqual(s.pl[b].hp, 15 - 13, '철갑: 다리 피해 26 → 절반 13');
put(b, 1510, 450); sb.step(s, b, { sp: sp(b), x: 1510, y: 450, a: 0 }, [{ t: 'defuse' }], t += 500);
assert.strictEqual(String(s.sc), '1,1');
sb.step(s, b, {}, [], t += 16000);
assert(!s.pl[a], '응답 없는 사람은 방에서 빠져야 함');

// 같은 팀에서 캐릭터 중복 금지
const s2 = sb.newRoom();
const c1 = sb.step(s2, '', {}, [{ t: 'pick', team: 0, char: 'haze' }], 1).id, c2 = sb.step(s2, '', {}, [{ t: 'pick', team: 0, char: 'haze' }], 1).id;
assert.strictEqual(s2.pl[c1].c, 'haze'); assert.notStrictEqual(s2.pl[c2].c, 'haze');
sb.step(s2, c2, {}, [{ t: 'pick', team: 0, char: 'haze' }], 2); assert.notStrictEqual(s2.pl[c2].c, 'haze');

use(MAPS);
{ // 시즌 맵: from 전에는 고를 수도, 랜덤으로 나올 수도 없다
  const M = { ...MAPS, park: { ...MAPS.park, from: Date.now() + 1e6 } }, r = sb.newRoom(); use(M); for (let i = 0; i < 60; i++) { sb.begin(r, i % 2 ? 'park' : '', 1); assert.notStrictEqual(r.map, 'park', '아직 열리지 않은 맵'); }
  M.park.from = Date.now() - 1; sb.begin(r, 'park', 1); assert.strictEqual(r.map, 'park', '열린 맵'); use(MAPS);
}
// 맵 점검: 시작 위치가 벽에 안 걸리고, 공격 진영에서 수비 진영과 두 거점까지 걸어갈 수 있어야 함
const hit = (x, y, [rx, ry, w, h]) => { const px = Math.max(rx, Math.min(x, rx + w)), py = Math.max(ry, Math.min(y, ry + h)); return (x - px) ** 2 + (y - py) ** 2 < 14 * 14; };
for (const [id, m] of Object.entries(MAPS)) {
  const free = (x, y) => !m.walls.concat(m.at(0)).some(r => hit(x, y, r)) && m.top(x, y) === 0; // 땅으로만 다녀도 다 갈 수 있어야 함
  for (const side of ['atk', 'def']) {
    assert.strictEqual(String(sb.MAPS[id][side].slice(0, 2)), String(m[side]), id + ' 시작 위치가 rules.js와 다름');
    for (let i = 0; i < 5; i++) assert(free(m[side][0], m[side][1] + i * 50), `${id} ${side} ${i}번 시작 위치가 벽 안`);
  }
  const seen = new Set(), key = (x, y) => Math.round(x / 10) + ',' + Math.round(y / 10), todo = [m.atk];
  seen.add(key(...m.atk));
  while (todo.length) { const [x, y] = todo.pop(); for (const [dx, dy] of [[10, 0], [-10, 0], [0, 10], [0, -10]]) { const k = key(x + dx, y + dy); if (!seen.has(k) && free(x + dx, y + dy)) { seen.add(k); todo.push([x + dx, y + dy]); } } }
  assert(seen.has(key(...m.def)), id + ': 수비 진영까지 길이 막힘');
  for (const st of m.sites) assert(seen.has(key(st.x + 30, st.y + 30)), `${id}: 거점 ${st.n}까지 길이 막힘`);
}
assert.strictEqual(String(Object.keys(MAPS)), String(Object.keys(sb.MAPS)));
for (const [id, m] of Object.entries(MAPS)) for (const st of m.sites) { // 봇(몸이 조금 더 큼)도 양 진영에서 두 거점까지 갈 수 있어야 함
  const f = sb.field({ map: id }, Math.floor((st.x + 45) / 30), Math.floor((st.y + 45) / 30));
  for (const side of ['atk', 'def']) assert(f.d[Math.floor(m[side][0] / 30) + Math.floor(m[side][1] / 30) * f.W] < 1e9, `${id}: 봇이 ${side}에서 거점 ${st.n}까지 못 감`);
}

// 서버 판정, 일시정지, 연패 보너스, 총 버리기, 봇
use(MAPS1);
{
  const s = sb.newRoom(), K = { key: sb.ADMIN_KEY }; let t = 1000;
  const a = sb.step(s, '', {}, [{ t: 'pick', team: 0, char: 'bolt' }], t).id, b = sb.step(s, '', {}, [{ t: 'pick', team: 1, char: 'lumi' }], t).id;
  const tick = ms => { for (const end = t + ms; t < end;) { t += 100; sb.step(s, a, {}, [], t); sb.step(s, b, {}, [], t); } };
  const sp = id => sb.tok(s, s.pl[id]), at = id => ({ sp: sp(id), x: s.pl[id].x, y: s.pl[id].y, a: s.pl[id].a });
  sb.step(s, '', K, [{ t: 'start', map: 'depot' }], t); tick(13000); assert.strictEqual(s.ph, 'live');
  // 이동 검사: 순간 이동과 벽 속은 거부되고 원래 자리로 돌려보낸다
  let r = sb.step(s, a, { sp: sp(a), x: 1500, y: 525, a: 0 }, [], t += 50);
  assert.strictEqual(s.pl[a].x, 240); assert.strictEqual(String(r.fix), '240,540');
  r = sb.step(s, a, { sp: sp(a), x: 250, y: 540, a: 0 }, [], t += 50); assert.strictEqual(s.pl[a].x, 250); assert.strictEqual(r.fix, null);
  { const P = s.pl[a], n = r.fn; P.x = P.ox = 300; P.fx = [300, 540]; r = sb.step(s, a, { sp: sp(a), x: 252, y: 540, a: 0, fn: n }, [], t += 50); assert.strictEqual(String(r.fix), '300,540'); assert.strictEqual(r.fn, n + 1); // 밀려난 뒤
    r = sb.step(s, a, { sp: sp(a), x: 255, y: 540, a: 0, fn: n }, [], t += 50); assert.strictEqual(P.x, 300, '아직 못 본 화면의 옛 자리는 안 받는다'); assert.strictEqual(r.fix, null); r = sb.step(s, a, { sp: sp(a), x: 303, y: 540, a: 0, fn: n + 1 }, [], t += 50); assert.strictEqual(P.x, 303); P.x = P.ox = 250; P.mb = null; }
  s.pl[a].x = 400; s.pl[a].y = 500;
  sb.step(s, a, { sp: sp(a), x: 415, y: 500, a: 0 }, [], t += 50); assert.strictEqual(s.pl[a].x, 400, '벽 속으로는 못 들어감');
  // 사격 검사: 벽 뒤는 못 맞힘 (수비 진영 앞 벽 x 1860~1980)
  s.pl[a].x = 1800; s.pl[a].y = 500; s.pl[a].a = 0; s.pl[b].x = 2100; s.pl[b].y = 500; s.pl[b].ox = null;
  sb.step(s, a, at(a), [{ t: 'hit', target: b }], t += 50); assert.strictEqual(s.pl[b].hp, 100, '벽 뒤는 못 맞힘');
  s.pl[a].x = 2050; sb.step(s, a, at(a), [{ t: 'hit', target: b }], t += 50); assert.strictEqual(s.pl[b].hp, 74);
  // 일시정지: 시간이 멈추고 아무것도 못 한다
  sb.step(s, '', K, [{ t: 'pause' }], t); const left = sb.step(s, a, at(a), [{ t: 'hit', target: b }], t += 5000).left;
  assert.strictEqual(s.pl[b].hp, 74); tick(3000); assert.strictEqual(sb.step(s, a, {}, [], t).left, left);
  sb.step(s, '', K, [{ t: 'pause' }], t); assert(!s.pz); assert(sb.step(s, a, {}, [], t += 100).left < left);
  // 총 버리기와 줍기
  s.pl[a].w = 'rifle'; sb.step(s, a, at(a), [{ t: 'drop' }], t += 50); assert.strictEqual(s.pl[a].w, 'pistol'); assert.strictEqual(s.dr.length, 1);
  sb.step(s, a, at(a), [], t += 50); assert.strictEqual(s.pl[a].w, 'pistol', '버린 직후에는 다시 줍지 않음');
  sb.step(s, a, at(a), [], t += 2000); assert.strictEqual(s.pl[a].w, 'rifle'); assert.strictEqual(s.dr.length, 0);
  { // 총 바꾸기(F): 바닥 총을 들고 내 총은 그 자리에. 남은 탄과 스킨이 따라가고, 멀거나 벽 너머거나 이미 없으면 안 된다
    const P = s.pl[a], [px, py] = [P.x, P.y], g = { x: px + 40, y: py, w: 'smg', k: 19, t }, take = (o, m) => sb.step(s, a, at(a), [{ t: 'take', x: o.x, y: o.y, w: o.w, m }], t += 50);
    s.dr = [g]; let r = take(g, 7); assert.strictEqual(P.w, 'smg'); assert.strictEqual(sb.skinOf(P), 19); assert.strictEqual(r.gn[1], null, '남은 탄을 모르는 총은 가득');
    assert.strictEqual(s.dr.length, 1); assert.deepStrictEqual([s.dr[0].w, s.dr[0].x, s.dr[0].m], ['rifle', g.x, 7]);
    const n = r.gn[0]; take(g, 7); assert.strictEqual(P.w, 'smg', '이미 없는 총'); r = take(s.dr[0], 30); assert.strictEqual(P.w, 'rifle'); assert.deepStrictEqual([...r.gn], [n + 1, 7, 'rifle', 1], '탄이 채워지지 않는다');
    s.dr[0].x = px + 200; take(s.dr[0], 7); assert.strictEqual(P.w, 'rifle', '멀면 안 됨');
    s.dr[0].x = px + 40; s.br.push({ id: 999, r: [px + 15, py - 30, 10, 60], hp: 250, end: t + 9999 }); take(s.dr[0], 7); assert.strictEqual(P.w, 'rifle', '막혀 있으면 안 됨'); s.br.pop();
    P.w = 'pistol'; take(s.dr[0], 7); assert.strictEqual(P.w, 'smg'); assert.strictEqual(s.dr.length, 0, '권총은 놓지 않는다'); P.w = 'rifle';
  }
  // 장치: 공격팀 한 명만 들고, 죽으면 떨어지고, 공격팀만 줍는다
  assert.strictEqual(s.pl[a].dv, 1); assert.strictEqual(sb.step(s, a, {}, [], t).car, a); assert.strictEqual(sb.step(s, b, {}, [], t).car, null, '수비팀은 누가 들었는지 모름');
  s.pl[a].hp = 1; s.pl[b].a = Math.PI; s.pl[b].hb = 7; sb.step(s, b, at(b), [{ t: 'hit', target: a }], t += 50);
  assert(!s.pl[a].al); assert.strictEqual(String([s.dd.x, s.dd.y]), '2050,500'); assert.strictEqual(s.pl[a].dv, 0);
  s.ph = 'live'; s.pl[a].al = true; s.pl[a].hp = 100; // (혼자뿐인 공격팀이 죽어 라운드가 끝났으므로 점검을 위해 되돌림)
  s.pl[b].x = 2050; sb.step(s, b, at(b), [], t += 50); assert(s.dd, '수비팀은 못 주움');
  sb.step(s, b, at(b), [{ t: 'plant' }], t += 50); assert.strictEqual(s.ph, 'live', '장치가 없으면 설치할 수 없음');
  sb.step(s, a, at(a), [], t += 50); assert.strictEqual(s.pl[a].dv, 1, '공격팀이 밟으면 주움'); assert.strictEqual(s.dd, null);
  // 연패 보너스: 블루가 연달아 지면 1900, 2400, 2900
  const cr = []; for (let i = 0; i < 3; i++) { const c0 = s.pl[b].cr; s.ph = 'live'; s.pl[b].al = false; sb.endRound(s, 0, '점검', t); cr.push(s.pl[b].cr - c0); s.pl[b].cr = 0; }
  assert.strictEqual(String(cr), '1900,2400,2900');
  // 발로란트 방식 돈: 살아서 지면 1000, 설치하면 공격팀 모두 +300, 공수 교대와 연장전에는 처음으로
  const M = { a: { t: 0 }, a2: { t: 0 }, b: { t: 1 } }, R = sb.newRoom(), T = 1e6, end = (ph, win, dead) => { for (const k in M) R.pl[k] = Object.assign(R.pl[k] || {}, { n: k, t: M[k].t, c: 'bolt', al: !dead.includes(k), hp: 100, cr: 0, x: 0, y: 0, w: 'pistol' }); R.ls = [0, 0]; R.ph = ph; sb.endRound(R, win, '점검', T); return ['a', 'a2', 'b'].map(k => R.pl[k].cr).join(); };
  R.map = 'depot'; R.rd = 0; assert.strictEqual(end('live', 1, ['a']), '1900,1000,3000', '설치 못 하고 살아서 진 공격');
  R.rd = 5; assert.strictEqual(end('live', 1, ['a']), '3000,3000,3000', '후반 권총전은 져도 3000');
  R.rd = 0; assert.strictEqual(end('planted', 1, ['a']), '1900,1900,3000', '설치하고 해체당하면 살아도 온전히');
  R.rd = 0; assert.strictEqual(end('planted', 0, []), '3000,3000,1000', '폭발을 못 막고 살아남은 수비');
  { // 현상금: 안 쓰러지고 3명째부터 걸리고, 쓰러뜨린 상대가 더 받는다. 우리 편이나 자기 손에 쓰러지면 아무도 못 받는다
    const r = sb.liveRoom(), kill = (by, q) => { r.pl[q].al = true; r.pl[q].hp = 1; r.pl[q].ar = 0; const c = r.pl[by].cr = 0; sb.hurt(r, r.pl[by], r.pl[q], 50, 'rifle', 'body', T); assert(!r.pl[q].al); return r.pl[by].cr - c; }, on = () => sb.step(r, 'a', {}, [], T).bt.map(b => b.join(':')).join();
    r.map = 'depot'; r.ph = 'live'; r.end = T + 1e6; r.sp = 1; for (const k of ['a', 'a2', 'b', 'b2', 'b3']) r.pl[k] = { n: k, t: k[0] === 'a' ? 0 : 1, c: 'bolt', al: true, hp: 100, cr: 0, k: 0, d: 0, x: 100, y: 100, a: 0, w: 'pistol', seen: T };
    assert.strictEqual([kill('a', 'b'), kill('a', 'b')].join(), '200,200'); assert.strictEqual(on(), ''); kill('a', 'b'); assert.strictEqual(on(), 'a:300'); assert(r.feed.some(f => f.s === 'a 님에게 현상금 300'));
    kill('a', 'b'); assert.strictEqual(on(), 'a:400'); assert.strictEqual(kill('b2', 'a'), 600); assert.strictEqual(on(), ''); assert.deepStrictEqual([...r.ev.filter(e => e.t === 'bounty').pop().v], ['b2', 400]); assert.strictEqual(kill('b2', 'a'), 200, '한 번만 받는다');
    r.pl.a.run = 20; r.pl.a.al = true; assert.strictEqual(on(), 'a:800', '800까지'); assert.strictEqual(kill('a2', 'a'), 0, '우리 편은 못 받는다'); assert.strictEqual(on(), '');
    r.pl.a.run = 4; r.pl.a.al = false; r.calm = 1; assert.strictEqual(on(), '', '튜토리얼과 스토리 모드'); r.rd = 1; sb.startRound(r, T); r.calm = 0; assert.strictEqual(on(), 'a:400', '라운드가 바뀌어도 이어진다'); sb.fresh(r); assert.strictEqual(on(), '', '크레딧이 처음으로 돌아가면 함께'); }
  R.rd = 0; R.ph = 'live'; R.pl.a.cr = 8900; R.pl.b.cr = 0; sb.plant(R, R.pl.a, T); assert.strictEqual(['a', 'a2', 'b'].map(k => R.pl[k].cr).join(), '9000,3300,0');
  const next = rd => { R.rd = rd; R.sc = [rd >> 1, rd - (rd >> 1)]; R.ph = 'end'; R.end = 0; R.ls = [0, 2]; Object.assign(R.pl.a, { cr: 7000, w: 'rifle', wk: ['rifle', 0], o: ['magnum', 0], ar: 50, sk: [3, 1, 1], seen: T }); R.pl.a2.seen = R.pl.b.seen = T; const o = sb.step(R, 'a', {}, [], T), p = R.pl.a; assert.strictEqual(R.ph, 'prep'); return [p.cr, p.w, p.o && p.o[0], p.ar, p.sk[0], R.ls[1], o.nx].join(); };
  assert.strictEqual(next(3), '7000,rifle,magnum,50,3,2,1900', '살아남으면 총과 돈이 그대로'); assert.strictEqual(next(4), '7000,rifle,magnum,50,3,2,0', '전반 마지막 라운드');
  assert.strictEqual(next(5), '800,pistol,,0,1,0,3000', '공수 교대'); assert.strictEqual(next(10), '5000,pistol,,0,1,0,0', '연장전');
}
use(MAPS);
for (const bm of ['cross', 'harbor', 'summit', 'mill', 'park', 'tower', 'market', 'isle', 'well', 'yard']) for (let tries = 0, ok = false; !ok; tries++) { // 거점 2개 맵과 3개 맵(항구). 무작위 싸움이라 설치 없이 끝나는 경기가 가끔 있어 세 번까지 다시 해 본다
  // 봇끼리 한 경기: 길을 찾아 움직이고, 싸우거나 장치를 설치해 라운드가 끝나야 한다
  const s = sb.newRoom(), K = { key: sb.ADMIN_KEY }; let t = 1000, planted = 0, n = 0;
  sb.step(s, '', K, [{ t: 'bot', team: 0 }, { t: 'bot', team: 0 }, { t: 'bot', team: 1 }, { t: 'bot', team: 1 }, { t: 'start', map: bm }], t);
  assert.strictEqual(Object.keys(s.pl).length, 4);
  while (s.ph !== 'over' && n++ < 40000) { sb.step(s, '', K, [], t += 100); if (s.ph === 'planted') planted++; for (const k in s.pl) assert(!s.pl[k].al || s.pl[k].rp || s.pl[k].fly || !sb.inWall(s, s.pl[k].x, s.pl[k].y, 10, s.pl[k].z), '봇이 벽 속에 있음'); }
  const kills = Object.values(s.pl).reduce((v, p) => v + p.k, 0);
  console.log('봇 경기(' + bm + '):', s.ph, '점수', String(s.sc), '처치', kills, '설치된 시간(틱)', planted, '경기 시간(분)', Math.round((t - 1000) / 60000));
  assert.strictEqual(s.ph, 'over'); assert(kills > 0); ok = planted > 0; assert(ok || tries < 2, '봇이 장치를 한 번은 설치해야 함');
}
{ // 살아 있는 맵: 벽 하나가 뚫리고 다리 하나가 무너진 모든 경우에, 갈 수 있는 땅은 모두 이어져 있어야 한다
  assert.deepStrictEqual(new Function('return ' + html.match(/LIVESEE = (\{[^}]*\})/)[1])(), { ...sb.LIVE_SEE });
  for (const [id, g] of Object.entries(MAPS)) {
    assert(g.brk.length > 1 && g.fall.length > 2); const cut = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
    for (const r of [...g.brk, ...g.fall, ...(g.hang || []).flat()]) for (const o of [...g.doors, ...g.plats, ...g.sites.map(o => [o.x, o.y, o.w, o.h]), ...[...g.tp, ...g.jp].map(([x, y]) => [x - 45, y - 45, 90, 90])]) assert(!cut(r, o), id + ' 겹침 ' + r + ' / ' + o);
    for (const r of [...g.fall, ...(g.hang || []).flat()]) assert(!g.walls.some(w => cut(r, w)), id + ' 다리가 벽과 겹침');
    for (let op = 0; op < g.brk.length; op++) for (let i = -1; i < g.fall.length; i++) for (const hg of g.hang ? [{ k: 0 }, { k: 1 }] : [null]) {
      const s = { map: id, hg, lv: { op, k: i < 0 ? 'dark' : 'fall', i: Math.max(0, i), ph: 2 } }, f = sb.field(s, Math.floor(g.atk[0] / 30), Math.floor(g.atk[1] / 30));
      for (const st of g.sites) assert(f.d[Math.floor((st.x + 45) / 30) + Math.floor((st.y + 45) / 30) * f.W] < 1e9, `${id} 거점 ${st.n} 막힘 (${op}, ${i})`);
      assert(f.d[Math.floor(g.def[0] / 30) + Math.floor(g.def[1] / 30) * f.W] < 1e9, id + ' 수비 진영 막힘');
      const base = sb.field({ map: id }, Math.floor(g.atk[0] / 30), Math.floor(g.atk[1] / 30)), lost = base.d.findIndex((d, n) => d < 1e9 && f.open[n] && f.d[n] >= 1e9); assert(lost < 0, `${id} 갇히는 땅 (${op}, ${i}) ${lost % f.W * 30}, ${Math.floor(lost / f.W) * 30}`);
      const b = g.brk[op]; assert(!sb.inWall(s, b[0] + b[2] / 2, b[1] + b[3] / 2, 15) && sb.inWall({ map: id }, b[0] + b[2] / 2, b[1] + b[3] / 2, 15));
    }
  }
  const s = sb.liveRoom(), K = { key: sb.ADMIN_KEY }; let t = 1000; const a = sb.step(s, '', {}, [{ t: 'pick', team: 0, char: 'bolt' }], t).id; sb.step(s, '', {}, [{ t: 'pick', team: 1, char: 'gard' }], t);
  sb.step(s, '', K, [{ t: 'start', map: 'depot' }], t); const p = s.pl[a], tick = ms => { for (const i in s.pl) s.pl[i].seen = t + ms; return sb.step(s, '', K, [], t += ms); };
  assert(s.lv && s.lv.ph === 0); assert.strictEqual(tick(100).lv.length, 1, '일어날 일은 예고 전에 새지 않는다');
  Object.assign(s.lv, { op: 0, k: 'fall', i: 0 }); const r = MAPS.depot.fall[0]; s.ph = 'live'; s.end = 1e9; tick(100); const at0 = s.lv.at; assert(at0 > t + 13000);
  sb.step(s, '', K, [{ t: 'pause' }], t); sb.step(s, '', K, [{ t: 'pause' }], t += 5000); assert.strictEqual(s.lv.at, at0 + 5000, '일시정지하면 사건도 미뤄진다');
  s.lv.at = t; const w = tick(100); assert.deepStrictEqual([...w.lv], [0, 'fall', 0, 1]); assert(!sb.inWall(s, r[0] + 30, r[1] + 60, 5), '예고 동안에는 지나갈 수 있다');
  Object.assign(p, { x: r[0] + 30, y: r[1] + 60, hp: 25 }); s.dd = { x: r[0] + 40, y: r[1] + 60, z: 0 }; tick(4100);
  assert.strictEqual(s.lv.ph, 2); assert(p.al && p.hp === 1, '다리에 깔려도 쓰러지지는 않는다'); assert(!sb.inWall(s, p.x, p.y, 15) && !sb.inWall(s, s.dd.x, s.dd.y, 15), '밀려난 자리는 빈 땅'); assert(p.fx);
  assert(!sb.clear(s, r[0] - 40, r[1] + 60, r[0] + r[2] + 40, r[1] + 60), '잔해는 총알을 막는다'); s.rd = 1; s.lvWas = { k: 'fall', op: 0, f: 0 }; sb.startRound(s, t); assert(!sb.inWall(s, r[0] + 30, r[1] + 60, 5), '다음 라운드에는 다시 열린다'); assert(s.lv.k !== 'fall' && s.lv.op !== 0, '지난 라운드와 다르다');
  for (const o of [{ cup: 1 }, { calm: 1 }]) { const q = Object.assign(sb.liveRoom(), o); q.lv = 1; sb.liveStart(q); assert.strictEqual(q.lv, null, '대회와 튜토리얼에서는 맵이 그대로다'); }
  for (const map of Object.keys(MAPS)) { // 바뀌는 맵에서 봇끼리 한 경기
    const s = sb.liveRoom(); let t = 1000, n = 0, max = 0; const seen = {}; sb.step(s, '', K, [0, 0, 1, 1].map(team => ({ t: 'bot', team })).concat({ t: 'start', map }), t);
    while (s.ph !== 'over' && n++ < 40000) { const t0 = Date.now(); sb.step(s, '', K, [], t += 100); max = Math.max(max, Date.now() - t0); if (s.lv && s.lv.ph === 2) seen[s.lv.k] = 1; for (const k in s.pl) assert(!s.pl[k].al || s.pl[k].rp || s.pl[k].fly || !sb.inWall(s, s.pl[k].x, s.pl[k].y, 10, s.pl[k].z), map + ' 봇이 벽 속에 있음'); }
    assert.strictEqual(s.ph, 'over'); console.log('살아 있는 맵 봇 경기(' + map + '):', String(s.sc), Object.keys(seen).join(), '가장 오래 걸린 한 번', max + 'ms');
  }
  console.log('살아 있는 맵 점검 통과');
}
{ // 10명(5 대 5)이 들어와 팀마다 서로 다른 캐릭터로 바로 시작
  const r = sb.newRoom(), ids = [];
  for (let i = 0; i < 11; i++) ids.push(sb.step(r, '', {}, [{ t: 'pick', team: i % 2, char: 'bolt' }], 1).id);
  for (const tm of [0, 1]) { const cs = ids.map(i => r.pl[i]).filter(p => p.t === tm).map(p => p.c); assert.strictEqual(cs.length, 5); assert.strictEqual(new Set(cs).size, 5); }
  assert.strictEqual(r.pl[ids[10]].t, null, '11번째는 팀이 꽉 차서 못 들어감');
  assert.strictEqual(Object.keys(sb.CD_OK).length, 61);
  sb.step(r, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map: 'depot' }], 2); assert.strictEqual(r.ph, 'prep');
}
use(MAPS1);
{ // 높낮이: 2층은 계단으로만 올라가고, 건물은 땅에서 시야를 가린다
  const r = sb.newRoom(); let tt = 1000;
  const u = sb.step(r, '', {}, [{ t: 'pick', team: 0, char: 'bolt' }], tt).id, v = sb.step(r, '', {}, [{ t: 'pick', team: 1, char: 'lumi' }], tt).id;
  sb.step(r, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map: 'cross' }], tt);
  const P = r.pl[u], Q = r.pl[v], go = (x, y, z) => sb.step(r, u, { x, y, a: 0, z, sp: sb.tok(r, P) }, [], tt += 100);
  while (r.ph !== 'live') { tt += 500; sb.step(r, u, {}, [], tt); sb.step(r, v, {}, [], tt); }
  const g = MAPS1.cross; assert.strictEqual(g.floor(1200, 750), 48); assert.strictEqual(g.floor(1000, 540), 24); assert.strictEqual(g.floor(800, 500), 0);
  P.x = 1100; P.y = 500; P.gz = 0; P.mb = P.bb = 330; tt += 2000;
  assert(go(1100, 605, 0).fix, '땅에서 건물 위로는 못 올라감');
  P.x = 1000; P.y = 495; for (let y = 505; y <= 600; y += 15) assert(!go(1000, y, g.floor(1000, y)).fix, '계단은 올라갈 수 있음');
  assert(!go(1000, 615, 48).fix && !go(1000, 640, 48).fix, '계단 끝에서 옥상으로'); assert.strictEqual(P.z, 48);
  Q.x = 1050; Q.y = 900; Q.z = 0; P.x = 1050; P.y = 500; P.z = 0; assert(!sb.sees(r, P, Q), '건물 너머는 안 보임');
  P.y = 770; P.z = 48; assert(sb.sees(r, P, Q), '옥상 끝에서는 아래가 보임');
  assert(!go(1050, 700, 80).fix); assert(P.z <= 48 + 40, '높이를 속일 수 없음');
}
{ // 팀 연습방: 암호 없이 학생이 봇을 넣고 시작한다. 일시정지는 안 됨
  const r = sb.newRoom(); r.free = true;
  const u = sb.step(r, '', {}, [{ t: 'start' }], 1).id; assert.strictEqual(r.ph, 'lobby', '팀을 고르기 전에는 못 시작');
  const o = sb.step(r, u, {}, [{ t: 'pick', team: 0, char: 'bolt' }, { t: 'bot', team: 0 }, { t: 'bot', team: 1 }, { t: 'start', map: 'depot' }, { t: 'pause' }], 2);
  assert.strictEqual(r.ph, 'prep'); assert.strictEqual(Object.keys(r.pl).length, 3); assert(!r.pz); assert.strictEqual(o.free, 1);
  sb.step(r, u, {}, [{ t: 'stop' }], 3); assert.strictEqual(r.ph, 'lobby');
}
{ // 대기방: 방장만 맵, 봇, 시작. 모두 선택 완료여야 시작하고, 방장이 나가면 다음 사람이 방장
  const r = sb.newRoom(); r.free = true; const go = (id, evs, t = 1) => sb.step(r, id, {}, evs, t);
  const a = go('', [{ t: 'pick', team: 0, char: 'bolt' }]).id, b = go('', [{ t: 'pick', team: 1, char: 'lumi' }]).id;
  let o = go(b, [{ t: 'map', map: 'mill' }, { t: 'bot', team: 0 }, { t: 'out', id: a }, { t: 'start' }]); assert.deepStrictEqual([o.host, o.pick, o.pl.length, r.pl[a].t, r.ph], [a, '', 2, 0, 'lobby']);
  go(a, [{ t: 'start' }]); assert.strictEqual(r.ph, 'lobby', '아직 고르는 사람이 있음');
  go(b, [{ t: 'ok', on: 1 }, { t: 'pick', team: 1, char: 'sona' }]); go(a, [{ t: 'start' }]); assert.strictEqual(r.ph, 'lobby', '다시 고르면 완료가 풀림');
  go(b, [{ t: 'ok', on: 1 }]); o = go(a, [{ t: 'map', map: 'constructor' }]); assert.strictEqual(o.pick, ''); go(a, [{ t: 'map', map: 'mill' }, { t: 'start' }]);
  assert.deepStrictEqual([r.ph, r.map, r.pl[b].ok], ['prep', 'mill', 0]); go(a, [{ t: 'stop' }]);
  go(a, [{ t: 'out', id: b }, { t: 'out', id: 'toString' }, { t: 'out', id: a }, { t: 'map', map: '' }, { t: 'start' }]); assert.deepStrictEqual([r.pl[b].t, r.pl[a].t, r.ph, r.pick], [null, 0, 'prep', ''], '뺀 사람은 기다리지 않음');
  go(a, [{ t: 'stop' }]); assert.strictEqual(go(b, [], 9000).host, b);
  const m = sb.newRoom(); assert.strictEqual(sb.step(m, '', {}, [{ t: 'pick', team: 0 }, { t: 'start' }], 1).host, ''); assert.strictEqual(m.ph, 'lobby', '선생님 방에는 방장이 없음');
}
{ // 근접 무기: 코앞에서만, 0.4초에 한 번, 피해 50
  const r = sb.newRoom(); let tt = 1000;
  const u = sb.step(r, '', {}, [{ t: 'pick', team: 0, char: 'bolt' }], tt).id, v = sb.step(r, '', {}, [{ t: 'pick', team: 1, char: 'lumi' }], tt).id;
  sb.step(r, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map: 'depot' }], tt);
  while (r.ph !== 'live') { tt += 500; sb.step(r, u, {}, [], tt); sb.step(r, v, {}, [], tt); }
  const P = r.pl[u], Q = r.pl[v], stab = () => sb.step(r, u, { x: P.x, y: P.y, a: 0, sp: sb.tok(r, P) }, [{ t: 'hit', target: v, melee: 1 }], tt += 100);
  Q.x = P.x + 300; Q.y = P.y; stab(); assert.strictEqual(Q.hp, 100, '멀리서는 안 맞음');
  Q.x = P.x + 50; stab(); assert.strictEqual(Q.hp, 50); stab(); assert.strictEqual(Q.hp, 50, '연달아 휘두를 수 없음');
  tt += 500; stab(); assert(!Q.al, '두 번 맞으면 쓰러짐');
}
for (const map of Object.keys(MAPS)) { // 필살기 구슬: 맵마다 빈 땅에 2개, 밟으면 +1이고 사라진다
  use(MAPS);
  const r = sb.newRoom(); let tt = 1000;
  const u = sb.step(r, '', {}, [{ t: 'pick', team: 0, char: 'arc' }], tt).id; sb.step(r, '', {}, [{ t: 'pick', team: 1, char: 'mist' }], tt);
  sb.step(r, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map }], tt);
  assert.strictEqual(r.orb.length, 2, map + ' 구슬 2개');
  for (const [x, y] of r.orb) assert(!MAPS[map].walls.some(w => x > w[0] - 20 && x < w[0] + w[2] + 20 && y > w[1] - 20 && y < w[1] + w[3] + 20) && MAPS[map].top(x, y) === 0, map + ' 구슬이 벽 안');
  while (r.ph !== 'live') { tt += 500; sb.step(r, u, {}, [], tt); }
  const P = r.pl[u], u0 = P.u, [ox, oy] = r.orb[0]; P.x = ox; P.y = oy; P.mb = null;
  const out = sb.step(r, u, { x: ox, y: oy, a: 0, sp: sb.tok(r, P) }, [], tt += 100);
  assert.strictEqual(P.u, u0 + 1, '구슬을 먹으면 +1'); assert.strictEqual(out.orb.length, 1);
  use(MAPS1);
}
{ // 위치 핑: 같은 팀과 관리자만 받고, 1.5초에 한 번
  const r = sb.newRoom(); let tt = 1000;
  const pk = (team, char) => sb.step(r, '', {}, [{ t: 'pick', team, char }], tt).id, u = pk(0, 'bolt'), w = pk(0, 'haze'), v = pk(1, 'lumi');
  sb.step(r, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map: 'depot' }], tt);
  while (r.ph !== 'live') { tt += 500; for (const i of [u, w, v]) sb.step(r, i, {}, [], tt); }
  const P = r.pl[u], q0 = r.seq, me = { x: P.x, y: P.y, a: 0, sp: sb.tok(r, P) }, got = (i, m) => sb.step(r, i, Object.assign({ q: q0 }, m), [], tt).ev.filter(e => e.t === 'mark');
  sb.step(r, u, me, [{ t: 'mark', x: 500, y: 600 }, { t: 'mark', x: 1, y: 1 }], tt += 100);
  assert.strictEqual(JSON.stringify(got(w).map(e => e.v)), '[[500,600]]', '팀원은 한 번만 받음');
  assert.strictEqual(got(v).length, 0, '상대 팀은 못 받음'); assert.strictEqual(got(u).length, 0, '보낸 사람에게는 되돌아오지 않음');
  assert.strictEqual(got('', { key: sb.ADMIN_KEY }).length, 1, '관리자는 받음');
  sb.step(r, u, me, [{ t: 'mark', x: 'a', y: 2 }], tt += 2000); assert.strictEqual(got(w).length, 1, '숫자가 아니면 무시');
}
{ // 팀 작전 그리기: 준비 시간에만, 우리 팀에게만, 바뀌었을 때만 보낸다
  const r = sb.newRoom(); let tt = 1000;
  const pk = (team, char) => sb.step(r, '', {}, [{ t: 'pick', team, char }], tt).id, u = pk(0, 'bolt'), w = pk(0, 'haze'), v = pk(1, 'lumi');
  const go = (i, evs, q) => sb.step(r, i, q == null ? {} : { q }, evs || [], tt += 50), seen = (i, q) => JSON.stringify(go(i, [], q).pln);
  go(u, [{ t: 'plan', p: [1, 2, 3, 4] }]); assert(!r.pln?.length, '대기실에서는 안 된다');
  sb.step(r, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map: 'depot' }], tt); assert.strictEqual(r.ph, 'prep');
  const q0 = r.seq; assert.strictEqual(seen(w, q0), undefined, '바뀐 것이 없으면 안 보낸다'); assert.strictEqual(seen(w), '[]', '막 들어온 화면에는 보낸다');
  go(u, [{ t: 'plan', p: [100.4, 200, 1e9, -5] }], q0); const want = JSON.stringify([[u, 100, 200, sb.GEO.depot.W, 0]]);
  assert.strictEqual(seen(w, q0), want, '팀원이 받고, 맵 밖은 가장자리로'); assert.strictEqual(seen(u, q0), want); assert.strictEqual(seen(w), want, '새로고침해도 받는다');
  assert.strictEqual(seen(v, q0), '[]', '상대 팀은 못 본다'); assert.strictEqual(seen('', q0), undefined); assert.strictEqual(sb.step(r, '', { key: sb.ADMIN_KEY }, [], tt).pln, undefined, '관전자도 못 본다');
  for (const p of [[1, 2], [1, 2, 3], [1, 2, 'a', 4], Array(50).fill(1), 'abcd', {}, 5]) go(u, [{ t: 'plan', p }]); assert.strictEqual(r.pln.length, 1, '이상한 값은 무시');
  go(w, [{ t: 'plan' }]); assert.strictEqual(r.pln.length, 1, '남의 선은 못 지운다'); go(u, [{ t: 'plan' }]); assert.strictEqual(r.pln.length, 0, '내 마지막 선 지우기');
  for (let i = 0; i < 9; i++) go(w, [{ t: 'plan', p: [i, 0, 9, 9] }]); assert.strictEqual(r.pln.map(o => o.p[0]).join(''), '345678', '한 사람에 여섯 줄, 오래된 것부터 지운다');
  for (let i = 0; i < 50; i++) go(w, [{ t: 'plan', p: [100 + i, 0, 9, 9] }]); assert.strictEqual(r.pln[5].p[0], 120, '한 라운드에 30번까지');
  while (r.ph !== 'live') { tt += 500; for (const i of [u, w, v]) go(i); }
  go(u, [{ t: 'plan', p: [1, 2, 3, 4] }]); assert.strictEqual(r.pln.length, 6, '경기 중에는 못 그리고, 그린 것은 남는다');
}
{ // 도움: 쓰러지기 전 10초 안에 피해를 준 다른 팀원에게 1. 처치한 사람과 오래전에 때린 사람은 제외
  const r = sb.newRoom(), mk = (t, n) => { const id = sb.step(r, '', {}, [{ t: 'join', name: n }, { t: 'pick', team: t, char: 'bolt' }], 0).id; return r.pl[id]; };
  const A = mk(0, '가'), B = mk(0, '나'), C = mk(0, '다'), Q = mk(1, '라'); Q.hp = 100; Q.al = true; Q.w = 'pistol';
  sb.hurt(r, C, Q, 10, 'pistol', 'body', 1000); sb.hurt(r, A, Q, 30, 'pistol', 'body', 20000); sb.hurt(r, B, Q, 80, 'rifle', 'body', 21000);
  assert.strictEqual([A.as || 0, B.as || 0, C.as || 0, B.k].join(), '1,0,0,1'); assert(/나 \+ 가 ▸ 라/.test(r.feed[r.feed.length - 1].s));
  for (const q of [A, B, C, Q]) q.seen = 21000;
  const me = sb.step(r, '', { key: sb.ADMIN_KEY }, [], 21000).pl.find(q => q[1] === '가'); assert.strictEqual(me[18], 1);
}
{ // 대회 기능: 스킬 구매, 총 사 주기, 빠른 말, 해체 절반, 순간이동, 항복, 연장전
  use(MAPS);
  const r = sb.newRoom(); let tt = 1000;
  const pk = (team, char) => sb.step(r, '', {}, [{ t: 'pick', team, char }], tt).id, u = pk(0, 'bolt'), w = pk(0, 'haze'), v = pk(1, 'lumi');
  const adm = evs => sb.step(r, '', { key: sb.ADMIN_KEY }, evs, tt), all = () => { for (const i of [u, w, v]) sb.step(r, i, {}, [], tt); };
  const at = (i, x, y, evs) => { const P = r.pl[i]; if (x != null) { P.x = x; P.y = y; P.mb = null; } return sb.step(r, i, { x: P.x, y: P.y, a: 0, sp: sb.tok(r, P), q: 0 }, evs || [], tt += 100); };
  adm([{ t: 'start', map: 'depot' }]);
  const U = r.pl[u], W = r.pl[w], V = r.pl[v];
  // 스킬: 라운드마다 1번씩 무료, 200에 하나 더, 3번까지
  assert.strictEqual(JSON.stringify(U.sk), '[1,1,1]'); U.cr = 5000;
  at(u, null, null, [{ t: 'buy', w: 'skQ' }, { t: 'buy', w: 'skQ' }, { t: 'buy', w: 'skQ' }]);
  assert.strictEqual(U.sk[0], 3, '3번까지만'); assert.strictEqual(U.cr, 4600);
  // 되팔기: 이번에 산 총만 낸 값 그대로, 사기 전에 들고 있던 총(스킨까지)으로 돌아간다
  { const sell = { t: 'sell' }, buy = w => ({ t: 'buy', w }); U.cr = 5000; U.w = 'smg'; U.wk = ['smg', 3];
    assert.strictEqual(at(u, null, null, [sell]).sl, null); assert.strictEqual(U.cr, 5000, '들고 온 총은 못 판다'); assert.strictEqual(U.w, 'smg');
    assert.strictEqual(String(at(u, null, null, [buy('rifle')]).sl), 'rifle,2900,smg'); assert.strictEqual(at(w).sl, null, '남이 산 총은 안 보인다');
    at(u, null, null, [buy('burst'), sell, sell, sell]); assert.strictEqual(U.cr, 5000, '여러 번 눌러도 낸 만큼만'); assert.strictEqual(U.w, 'smg'); assert.strictEqual(String(U.wk), 'smg,3');
    at(u, null, null, [buy('rifle')]); r.dr.push({ x: U.x, y: U.y, z: 0, w: 'magnum', t: 0 }); at(u); assert.strictEqual(U.w, 'rifle'); assert.strictEqual(U.o[0], 'magnum', '권총 칸이 기본 권총이면 밟아서 줍는다'); U.w = 'smg'; U.o = null; at(u, null, null, [sell]); assert.strictEqual(U.w, 'smg', '주운 뒤에는 못 판다'); assert.strictEqual(U.cr, 2100);
    U.w = 'pistol'; U.wk = null; U.cr = 4600; r.dr = []; }
  // 총 사 주기: 내 총은 그대로, 바닥에 놓이고 팀원이 줍는다
  at(u, null, null, [{ t: 'buy', w: 'rifle', gift: 1 }]);
  assert.strictEqual(U.w, 'pistol'); assert.strictEqual(U.cr, 1700); assert.strictEqual(r.dr.length, 1);
  at(u); assert.strictEqual(U.w, 'pistol', '산 사람은 바로 못 줍는다');
  at(w, r.dr[0].x, r.dr[0].y); assert.strictEqual(W.w, 'rifle', '팀원이 주움');
  // 총 요청: 우리 팀만 보고, 팀원이 자기 크레딧으로 사 주면 바로 손에 들어온다
  { const ask = w => ({ t: 'ask', w }), give = w => ({ t: 'askbuy', to: u, w }); U.cr = 100; W.cr = 3000; V.cr = 9000; U.w = 'pistol'; U.wk = null; U.bl = []; r.dr = [];
    at(u, null, null, [ask('pistol')]); assert(!U.ask, '무료 총은 요청 못 한다'); at(u, null, null, [ask('constructor')]); assert(!U.ask);
    at(u, null, null, [ask('rifle')]); assert.strictEqual(JSON.stringify(at(w).ask), JSON.stringify([[u, 'rifle']])); assert.strictEqual(at(v).ask.length, 0, '상대는 못 본다');
    at(v, null, null, [give('rifle')]); assert.strictEqual(V.cr, 9000, '상대는 못 사 준다'); at(u, null, null, [give('rifle')]); assert.strictEqual(U.w, 'pistol');
    at(w, null, null, [give('smg')]); assert.strictEqual(W.cr, 3000, '본 것과 다른 총은 안 산다'); W.cr = 2899; at(w, null, null, [give('rifle')]); assert.strictEqual(U.w, 'pistol', '모자라면 못 산다'); W.cr = 3000;
    const seen = at(w, null, null, [give('rifle'), give('rifle')]); assert.strictEqual(W.cr, 100, '두 번 눌러도 한 번만'); assert.strictEqual(U.w, 'rifle'); assert.strictEqual(seen.ask.length, 0); assert.strictEqual(U.cr, 100);
    assert.strictEqual(at(u).ev.filter(e => e.t === 'gave').length, 1);
    at(u, null, null, [{ t: 'sell' }]); assert.strictEqual(U.cr, 100, '받은 총은 돈이 안 된다'); assert.strictEqual(U.w, 'pistol');
    at(u, null, null, [ask('smg'), ask()]); assert.strictEqual(U.ask, null, '취소'); U.cr = 5000; at(u, null, null, [ask('smg'), { t: 'buy', w: 'burst' }]); assert.strictEqual(U.ask, 'smg', '권총을 사도 주무기 요청은 남는다'); at(u, null, null, [{ t: 'buy', w: 'shotgun' }]); assert.strictEqual(U.ask, null, '직접 사면 요청이 사라진다'); U.w = 'pistol'; U.o = null; }
  // 빠른 말: 팀원만 받는다
  at(u, null, null, [{ t: 'say', i: 1 }]);
  assert.strictEqual(at(w).ev.filter(e => e.t === 'say').length, 1); assert.strictEqual(at(v).ev.filter(e => e.t === 'say').length, 0);
  U.cr = 5000; at(u, null, null, [{ t: 'buy', w: 'smg' }]); while (r.ph !== 'live') { tt += 500; all(); }
  at(u, null, null, [{ t: 'sell' }]); assert.strictEqual(U.w, 'smg', '경기가 시작되면 못 판다'); assert.strictEqual(U.cr, 3400); U.w = 'pistol';
  at(u, null, null, [{ t: 'use', k: 0 }]); assert.strictEqual(U.sk[0], 2, '쓰면 줄어든다');
  // 순간이동 통로: 밟으면 반대쪽으로, 6초 동안은 다시 안 탄다
  const tp = at(u).tp; assert.strictEqual(tp.length, 2);
  for (const m of Object.keys(MAPS)) { const q = sb.newRoom(); q.map = m; const t = sb.pads(q); if (!MAPS[m].tp.length) { assert.strictEqual(t, null); continue; } assert(t && t.every(([x, y]) => MAPS[m].top(x, y) === 0 && !MAPS[m].walls.some(k => x > k[0] - 20 && x < k[0] + k[2] + 20 && y > k[1] - 20 && y < k[1] + k[3] + 20)), m + ' 통로 자리'); }
  let o = at(u, tp[0][0], tp[0][1]); assert.strictEqual(JSON.stringify(o.fix), JSON.stringify(tp[1]), '반대쪽으로 이동'); assert.strictEqual(U.x, tp[1][0]);
  o = at(u); assert.strictEqual(o.fix, null, '바로 되돌아가지 않음');
  // 해체 절반 저장
  U.dv = 1; V.dv = 0; for (const i in r.pl) r.pl[i].dv = +(i === u);
  const site = MAPS.depot.sites[0]; at(u, site.x + 60, site.y + 60, [{ t: 'plant' }]); assert.strictEqual(r.ph, 'planted');
  at(v, r.dev.x + 500, r.dev.y, [{ t: 'dhalf' }]); assert(!r.dev.half, '멀리서는 안 됨');
  const works = () => at(u).ev.filter(e => e.t === 'work' && e.by === v).map(e => e.v[2] + ',' + e.v[3]).join(' '); // 해체를 시작하고 멈춘 것이 상대에게 들린다
  at(v, r.dev.x + 500, r.dev.y, [{ t: 'work', on: 1 }]); assert.strictEqual(works(), '', '멀리서는 소리 없음'); at(v, r.dev.x + 10, r.dev.y, [{ t: 'work', on: 1 }, { t: 'work', on: 1 }]); assert.strictEqual(works(), '1,1'); at(v, null, null, [{ t: 'work', on: 0 }]); assert.strictEqual(works(), '1,1 1,0');
  at(v, r.dev.x + 10, r.dev.y, [{ t: 'dhalf' }]); assert.strictEqual(at(v).dev.half, 1);
  // 항복: 4라운드부터, 지고 있는 팀의 사람 모두가 찬성해야
  at(u, null, null, [{ t: 'ff' }]); assert(!U.ff, '초반에는 안 됨');
  r.rd = 4; r.sc = [1, 3];
  at(v, null, null, [{ t: 'ff' }]); assert(!V.ff, '이기는 팀은 못 함');
  at(u, null, null, [{ t: 'ff' }]); assert.strictEqual(r.ph, 'planted'); assert.strictEqual(at(w).ff.join(), '1,2,0');
  at(w, null, null, [{ t: 'ff' }]); assert.strictEqual(r.ph, 'over'); assert(/블루 팀 최종 승리/.test(r.msg));
  // 승리 포즈: 끝나고 5초는 이긴 팀의 포즈, 그 뒤 8초는 점수판
  { const a = at(w), o = r.end - sb.BOARD_MS; assert.strictEqual(a.win[0], 1); assert(a.win[1] > 0 && a.win[1] <= sb.POSE_MS); assert.strictEqual(sb.step(r, '', {}, [], o + 1).win[1], 0); assert.strictEqual(r.ph, 'over'); assert.strictEqual(sb.step(r, '', {}, [], r.end).win, undefined); assert.strictEqual(r.ph, 'lobby'); }
  // 연장전: 6대5로는 안 끝나고 2점 차가 나야 끝난다. 공수는 라운드마다 바뀐다
  const fin = (a, b, rd) => { const q = sb.newRoom(); sb.step(q, '', {}, [{ t: 'pick', team: 0, char: 'bolt' }], 0); q.map = 'depot'; q.sc = [a, b]; q.rd = rd; q.ph = 'end'; q.end = 0; sb.step(q, '', { key: sb.ADMIN_KEY }, [], 10); return q.ph; };
  assert.strictEqual(fin(6, 4, 10), 'over'); assert.strictEqual(fin(6, 5, 11), 'prep'); assert.strictEqual(fin(7, 5, 12), 'over'); assert.strictEqual(fin(6, 6, 12), 'prep'); assert.strictEqual(fin(9, 8, 17), 'over');
  assert.strictEqual([9, 10, 11, 12].map(rd => sb.atkTeam({ rd })).join(), '1,0,1,0');
  use(MAPS1);
}
console.log('규칙 점검 통과');


// 서버 이동 검사가 화면보다 엄격하면 안 된다 (엄격하면 걷다가 뒤로 끌려간다): 화면이 허락하는 자리(벽에서 원 반지름 14 밖, 좌표 반올림)는 서버도 받아야 한다
{ use(MAPS); const rs = sb.newRoom(); let n = 0;
  for (const id in MAPS) { rs.map = id; const g = MAPS[id];
    for (const [wx, wy, ww, wh] of g.walls) for (let k = 0; k < 40; k++) { // 벽 모서리와 변 둘레를 따라 돈다
      const ang = k / 40 * Math.PI * 2, cx = wx + (Math.cos(ang) > 0 ? ww : 0), cy = wy + (Math.sin(ang) > 0 ? wh : 0), x = Math.round(cx + Math.cos(ang) * 14.6), y = Math.round(cy + Math.sin(ang) * 14.6);
      if (g.walls.concat(g.at(0)).some(r => Math.hypot(x - Math.max(r[0], Math.min(x, r[0] + r[2])), y - Math.max(r[1], Math.min(y, r[1] + r[3]))) < 13.5) || g.floor(x, y) > 0) continue;
      const q = { x, y, mb: 330, bb: 330, mt: 1 }; assert(sb.moveOk(rs, q, x, y, 2), `서버가 정상 위치를 거부: ${id} ${x},${y}`); n++; } }
  // 걷거나 돌진하다 뒤로 끌려가던 경우들
  rs.map = 'depot'; let q = { x: 2081, y: 234, mt: 1 }; assert(sb.moveOk(rs, q, 2266, 234, 200), '계단을 돌진으로 오르기');
  rs.map = 'harbor'; q = { x: 1378, y: 700, mt: 1 }; assert(!sb.moveOk(rs, q, 1400, 760, 200), '계단 없이 2층으로는 못 오름');
  rs.map = 'cross'; q = { x: 1180, y: 850, gz: 48, gzT: 1000, mt: 1000 }; assert(sb.moveOk(rs, q, 1160, 850, 1300) && (q.x = 1160) && sb.moveOk(rs, q, 1180, 850, 1700), '옥상 끝에서 뛰었다가 돌아오기');
  q = { x: 1180, y: 850, gz: 48, gzT: 1000, mt: 1000 }; sb.moveOk(rs, q, 1160, 850, 1300); q.x = 1160; sb.moveOk(rs, q, 1160, 850, 2300); assert(!sb.moveOk(rs, q, 1180, 850, 2400), '땅에 내려온 뒤에는 옥상으로 못 오름');
  for (const id in MAPS) for (const [x, y, w, h, top, dir] of MAPS[id].plats) if (!dir) for (const [ex, ey] of [[x + w, y + h / 2], [x, y + h / 2], [x + w / 2, y], [x + w / 2, y + h]]) { // 단 옆면에 붙어 걸으면 반올림 때문에 좌표가 단의 경계선에 놓인다
    rs.map = id; const X = Math.round(ex), Y = Math.round(ey); if (MAPS[id].walls.some(r => sb.inRect(X, Y, 15, r)) || Math.min(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => MAPS[id].floor(X + a, Y + b))) > 0) continue;
    q = { x: X, y: Y, gz: 0, mt: 1 }; assert(sb.moveOk(rs, q, X, Y, 100), `단 옆에 붙어 걷기: ${id} ${X},${Y}`); }
  rs.map = 'harbor'; q = { x: 300, y: 1014, mt: 1000 }; assert(sb.moveOk(rs, q, 300 + 243 * 4, 1014, 5000), '4초 끊긴 동안 달린 거리'); q.x = 1272; assert(!sb.moveOk(rs, q, 300, 1014, 5050), '끊기지 않았으면 그 거리는 못 감');
  assert(n > 1000); use(MAPS1); console.log('이동 검사 통과 (모서리 ' + n + '곳)'); }

{ // 순간이동 통로: 도착한 자리에 가만히 있으면 되돌아가지 않고, 한 번 내려왔다가 다시 밟으면 탄다
  use(MAPS); const r = sb.newRoom(); let tt = 1000; const a = sb.step(r, '', {}, [{ t: 'pick', team: 0, char: 'bolt' }], tt).id; sb.step(r, '', {}, [{ t: 'pick', team: 1, char: 'bolt' }], tt);
  sb.step(r, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map: 'depot' }], tt); for (const i in r.pl) r.pl[i].seen = 1e9;
  while (r.ph !== 'live') { tt += 500; sb.step(r, a, {}, [], tt); }
  const [A, B] = MAPS.depot.tp, P = r.pl[a], at = (x, y, ms) => { tt += ms; return sb.step(r, a, { sp: sb.tok(r, P), x, y, a: 0 }, [], tt).fix; };
  P.x = A[0] - 40; P.y = A[1]; P.mb = null; assert.deepStrictEqual([...at(A[0], A[1], 50)], B, '통로를 탄다');
  for (let i = 0; i < 80; i++) assert(!at(B[0], B[1], 100), '도착해서 가만히 있으면 되돌아가지 않는다');
  assert(!at(B[0] + 40, B[1], 300)); assert.deepStrictEqual([...at(B[0], B[1], 300)], A, '내려왔다가 다시 밟으면 탄다'); use(MAPS1); console.log('순간이동 통로 점검 통과'); }

// 들어갈 수 있는 집: 맵마다 방이 있고, 공격팀 시작 자리에서 걸어서(점프 없이) 방 한가운데까지 갈 수 있어야 한다
{ for (const id in MAPS) { const g = MAPS[id]; assert(g.rooms && g.rooms.length >= 2, id + ' 맵에 방이 없음');
    const ok = (x, y) => x > 0 && y > 0 && x < g.W && y < g.H && g.top(x, y) <= 0 && !g.walls.concat(g.at(0)).some(r => Math.hypot(x - Math.max(r[0], Math.min(x, r[0] + r[2])), y - Math.max(r[1], Math.min(y, r[1] + r[3]))) < 14);
    const S = 8, seen = new Set(), [sx, sy] = real[id].atk, q = [[Math.round(sx / S), Math.round(sy / S)]]; seen.add(q[0].join());
    while (q.length) { const [a, b] = q.pop(); for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (a + da) + ',' + (b + db); if (!seen.has(k) && ok((a + da) * S, (b + db) * S)) { seen.add(k); q.push([a + da, b + db]); } } }
    for (const [x, y, w, h] of g.rooms) assert(seen.has(Math.round((x + w / 2) / S) + ',' + Math.round((y + h / 2) / S)), `${id} 방 (${x},${y})에 걸어서 못 들어감`); }
  console.log('집 출입 점검 통과'); }

{ // 새 캐릭터 3명: 하우저의 대포(피해 55, 다른 캐릭터는 45), 미러의 분신(미러만, 3초에 4개), 호크의 전용 저격총
  use(MAPS1); const r = sb.newRoom(); let tt = 1000;
  const h = sb.step(r, '', {}, [{ t: 'pick', team: 0, char: 'howser' }], tt).id, m = sb.step(r, '', {}, [{ t: 'pick', team: 0, char: 'mirror' }], tt).id, k = sb.step(r, '', {}, [{ t: 'pick', team: 0, char: 'hawk' }], tt).id, v = sb.step(r, '', {}, [{ t: 'pick', team: 1, char: 'bolt' }], tt).id;
  assert.deepStrictEqual([r.pl[h].c, r.pl[m].c, r.pl[k].c], ['howser', 'mirror', 'hawk']);
  sb.step(r, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map: 'depot' }], tt);
  while (r.ph !== 'live') { tt += 500; for (const i of [h, m, k, v]) sb.step(r, i, {}, [], tt); }
  const V = r.pl[v]; V.x = 1000; V.y = 700;
  sb.step(r, m, {}, [{ t: 'boom', x: 1000, y: 700, c: 1 }], tt); assert.strictEqual(V.hp, 55, '다른 캐릭터의 폭발은 45');
  V.hp = 100; V.x = 1140; sb.step(r, h, {}, [{ t: 'boom', x: 1000, y: 700, c: 1 }], tt); assert.strictEqual(V.hp, 45, '하우저의 대포는 55, 범위 150');
  const M0 = r.pl[m], seen = () => sb.step(r, v, { q: 0 }, [], tt).ev.filter(e => e.t === 'decoy').length, n0 = seen();
  sb.step(r, h, {}, [{ t: 'decoy', x: r.pl[h].x, y: r.pl[h].y, a: 0 }], tt); assert.strictEqual(seen(), n0, '미러가 아니면 분신을 못 만듦');
  for (let i = 0; i < 8; i++) sb.step(r, m, {}, [{ t: 'decoy', x: M0.x, y: M0.y, a: 0 }], tt); assert.strictEqual(seen(), n0 + 4, '분신은 3초에 4개까지');
  { // 분신은 한 대만 맞아도 사라진다: 적만, 폭발도, 자리를 바꾼 뒤에도
    const pops = () => sb.step(r, v, { q: 0 }, [], tt).ev.filter(e => e.t === 'dpop').length, one = n => { tt += 3100; r.dc = []; sb.step(r, m, {}, [{ t: 'decoy', n, x: M0.x, y: M0.y, a: 0 }], tt); return m + '-' + n; };
    let id = one(1); assert.strictEqual(r.dc[0].id, id); sb.step(r, h, {}, [{ t: 'dhit', id }], tt); assert.strictEqual(r.dc.length, 1, '우리 편은 못 없앰');
    const p0 = pops(); sb.step(r, v, {}, [{ t: 'dhit', id }, { t: 'dhit', id }], tt); assert.strictEqual(r.dc.length, 0); assert.strictEqual(sb.step(r, h, { q: 0 }, [], tt).ev.filter(e => e.t === 'dpop').length, p0 + 1, '한 대에 한 번만 사라짐');
    one(2); const [x, y] = [M0.x, M0.y], B9 = q => { q.hp = 1000; }; [M0, r.pl[h], r.pl[k]].forEach(B9); sb.step(r, v, {}, [{ t: 'boom', x: x + 600, y }], tt); assert.strictEqual(r.dc.length, 1, '먼 폭발'); sb.step(r, h, {}, [{ t: 'boom', x, y }], tt); assert.strictEqual(r.dc.length, 1, '우리 편 폭발'); sb.step(r, v, {}, [{ t: 'boom', x, y }], tt); assert.strictEqual(r.dc.length, 0, '폭발에 사라짐');
    id = one(3); sb.step(r, m, {}, [{ t: 'swap', id, x: x + 40, y }], tt); assert.deepStrictEqual([r.dc[0].x, r.dc[0].y], [x, y], '바꾼 자리에서 달림'); assert(sb.step(r, v, { q: 0 }, [], tt).ev.some(e => e.t === 'dmove' && e.v[0] === id)); }
  const K = r.pl[k]; K.w = 'rifle'; K.u = sb.ULT - 1; sb.step(r, k, {}, [{ t: 'ult' }], tt); assert.strictEqual(K.w, 'rifle', '점수가 모자라면 못 받음');
  K.u = sb.ULT; sb.step(r, k, {}, [{ t: 'ult' }], tt); assert.strictEqual(K.w, 'sniper'); assert.strictEqual(K.u, 0); assert(r.dr.some(d => d.w === 'rifle'), '들고 있던 총은 떨어짐');
  console.log('새 캐릭터 점검 통과');
}

// 2026-12-20 새 캐릭터 셋: 그래비(중력), 블링크(시간), 스카우트(드론)
{ use(MAPS1); const r = sb.newRoom(); let tt = 1000; const ids = {};
  const team = { grav: 0, blink: 0, scout: 0, bolt: 1, gard: 1, sona: 1 };
  for (const c in team) ids[c] = sb.step(r, '', {}, [{ t: 'pick', team: team[c], char: c }], tt).id;
  assert.deepStrictEqual(['grav', 'blink', 'scout'].map(c => r.pl[ids[c]].c), ['grav', 'blink', 'scout']);
  sb.step(r, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map: 'depot' }], tt);
  const all = Object.values(ids), tick = (ms = 500) => { for (let left = ms; left > 0; left -= 500) { tt += Math.min(500, left); for (const i of all) sb.step(r, i, {}, [], tt); } };
  while (r.ph !== 'live') tick();
  const P = c => r.pl[ids[c]], at = (c, x, y, a = 0) => { const q = P(c); q.x = q.ox = x; q.y = q.oy = y; q.a = a; q.mb = null; q.hp = 100; q.ar = 0; q.gz = 0; }, ev = (c, ...e) => sb.step(r, ids[c], {}, e, tt);
  const fl = c => sb.step(r, ids[c], {}, [], tt).pl.find(v => v[0] === ids[c])[19];
  const park = () => { let n = 0; for (const c in team) at(c, 500 + 60 * n++, 1320); };
  // 중력 우물: 둘레의 모두가 가운데로 끌려온다
  park(); at('grav', 800, 700); at('bolt', 1150, 700); at('blink', 1100, 760); ev('grav', { t: 'aoe', k: 'pull', x: 1000, y: 700 });
  assert(Math.abs(P('bolt').x - 1000) < 40, '적이 가운데로 끌려옴 ' + P('bolt').x); assert(Math.hypot(P('blink').x - 1000, P('blink').y - 700) < 60, '우리 편도 끌려옴');
  // 무게 추: 느려짐 + 점프 불가 상태(256)
  park(); at('grav', 800, 700); at('bolt', 1000, 700); ev('grav', { t: 'aoe', k: 'hvy', x: 1000, y: 700 }); assert(fl('bolt') & 256, '무게 추'); tick(3500); assert(!(fl('bolt') & 256), '3초 뒤 풀림');
  ev('bolt', { t: 'aoe', k: 'hvy', x: 800, y: 700 }); assert(!(fl('grav') & 256), '다른 캐릭터는 못 씀');
  // 무중력 구역은 장판으로 남는다
  ev('grav', { t: 'zone', x: 900, y: 900, kind: 'grav', r: 160, d: 7 }); assert(r.zn.some(z => z.kind === 'grav'));
  { const b = { x: 900, y: 900, z: 0, gz: 0 }, go = (ms, t = tt) => { for (; ms > 0; ms -= 100) sb.botFloat(r, b, 100, t); return b.z = b.gz + b.up; }; // 봇도 저절로 떠오르고, 무게 추에 맞거나 벗어나면 내려온다
    assert.strictEqual(go(1000), 50, '봇이 떠오름'); b.hvy = tt + 1; assert.strictEqual(go(1000), 0); b.hvy = 0; assert.strictEqual(go(1000), 50); b.x = 1200; assert.strictEqual(go(1000), 0); }
  // 중력 붕괴: 필살기 점수가 있어야 하고, 끌어모은 뒤 1.5초 뒤에 피해 60
  park(); at('grav', 700, 700); at('bolt', 1150, 700); ev('grav', { t: 'aoe', k: 'crush', x: 1000, y: 700 }); assert.strictEqual(P('bolt').x, 1150, '필살기 점수 없으면 안 됨');
  P('grav').u = sb.ULT; ev('grav', { t: 'aoe', k: 'crush', x: 1000, y: 700 }, { t: 'ult' }); assert(Math.abs(P('bolt').x - 1000) < 50, '끌려옴 ' + P('bolt').x + ' u' + P('grav').u + ' ' + JSON.stringify(r.ev.slice(-3))); assert.strictEqual(P('bolt').hp, 100); tick(1000); tick(1000); assert.strictEqual(P('bolt').hp, 40, '1.5초 뒤 피해 60');
  // 블링크: 되감기는 3초 전 자리로, 순간 도약은 양쪽에 빛, 시간 정지는 2초간 멈춤(16 + 512)
  park(); at('blink', 1000, 700); P('blink').tr = [[tt - 3600, 600, 650], [tt - 3000, 650, 700], [tt - 200, 980, 700]]; const rw = ev('blink', { t: 'rewind' }); assert.strictEqual(String(rw.fix), '650,700,0'); assert.strictEqual(P('blink').x, 650);
  ev('bolt', { t: 'rewind' }); assert.notStrictEqual(P('bolt').x, 650, '다른 캐릭터는 못 씀');
  const s0 = r.seq; ev('blink', { t: 'step', x1: 650, y1: 700, x2: 850, y2: 700 }); assert(r.ev.some(e => e.q > s0 && e.t === 'tp'), '도약 빛');
  park(); at('blink', 1000, 700); at('bolt', 1150, 700); at('gard', 1500, 700); P('blink').u = sb.ULT; ev('blink', { t: 'aoe', k: 'stop', x: 1000, y: 700 }, { t: 'ult' });
  assert(!(fl('bolt') & 16) && r.ev.some(e => e.t === 'warn' && e.v[4] === 'stop'), '경고가 먼저'); tick(700); assert((fl('bolt') & 528) === 528, '시간 정지'); assert(!(fl('gard') & 16), '멀면 안 걸림'); tick(2500); assert(!(fl('bolt') & 16), '2초 뒤 풀림');
  // 스카우트: 감지 말뚝(설치물 sensor), 드론의 훑기는 탐지 + 드론 표시
  park(); at('scout', 1000, 700); ev('scout', { t: 'put', k: 'sensor', x: 1300, y: 700 }); assert(r.ob.some(o => o.k === 'sensor' && o.by === ids.scout), '감지 말뚝');
  for (const [x, seen] of [[1300 - 330, true], [1300 - 370, false]]) { const foe = Object.values(r.pl).find(q => q.t === 1); Object.assign(foe, { x, y: 700, al: true }); r.rv = []; tick(600); assert.strictEqual(r.rv.some(v => v.team === 0 && v.x === foe.x), seen, '감지 말뚝 거리 ' + x); park(); }
  const s1 = r.seq; ev('scout', { t: 'rv', x: 1200, y: 700, r: 300, d: 1.5, dr: 1 }); const pe = r.ev.find(e => e.q > s1 && e.t === 'ping'); assert(pe && pe.v[3] === 1, '드론 표시'); assert(r.rv.some(v => v.team === 0 && v.x === 1200));
  console.log('새 캐릭터 셋(그래비, 블링크, 스카우트) 점검 통과');
}
// 2026-12-22 신규 요원 10명: 스킬을 쓴 순간과 걸린 상태가 상대 화면에도 가는지
{ use(MAPS1); const client = eval(html.match(/const KIT_ST = (\[[^\]]+\])/)[1]); assert.deepStrictEqual([...sb.KIT_ST], client, '상태 순서가 화면과 서버에서 같아야 함');
  const r = sb.newRoom(); let tt = 1000; const join = (team, char) => sb.step(r, '', {}, [{ t: 'pick', team, char }], tt).id, me = join(0, 'pleat'), mate = join(0, 'lumi'), foe = join(1, 'bolt'), all = [me, mate, foe], K = { key: sb.ADMIN_KEY };
  sb.step(r, '', K, [{ t: 'start', map: 'depot' }], tt);
  const tick = ms => { for (const end = tt + ms; tt < end;) { tt += 100; for (const i of all) sb.step(r, i, {}, [], tt); } }, look = id => sb.step(r, id, {}, [], tt);
  while (r.ph !== 'live') tick(500);
  const P = r.pl[me], E = r.pl[foe], put = (q, x, y, a = 0) => { q.x = q.ox = x; q.y = q.oy = y; q.a = a; q.mb = null; q.hp = 100; }, seen = new Set(), used = [];
  for (const c of sb.NEW_KITS) for (let k = 0; k < 4; k++) {
    r.tools = []; r.br = r.br.filter(w => !w.fold); for (const i of all) for (const v of client) r.pl[i][v] = 0; P.c = c; P.kc = {}; put(P, 900, 700); put(E, 1030, 700, 3.14); put(r.pl[mate], 900, 760); r.dr = c === 'tally' ? [{ x: 1000, y: 700, w: 'rifle', m: 5, end: tt + 9e4 }] : []; const q0 = r.seq;
    if (c === 'ieum') find: for (let x = 200; x < 2000; x += 40) for (let y = 200; y < 1700; y += 40) { put(P, x, y); if (!sb.inWall(r, x, y, 16) && sb.ieumOk(r, P, k, tt, [1000, 1500])) break find; } // 문과 창은 벽 앞에서만 된다
    sb.kitCast(r, me, P, k, tt, 60, c === 'ieum' ? [1000, 1500] : undefined);
    const o = sb.step(r, foe, { q: q0 }, [], tt), e = o.ev.filter(v => v.t === 'kit'); assert.strictEqual(e.length, 1, c + k + ': 상대가 시전을 한 번 들어야 함'); assert.strictEqual(e[0].v[0], me); assert.strictEqual(e[0].v[1], k); assert(e[0].v.slice(2, 6).every(Number.isFinite), c + k);
    for (const z of o.tools) seen.add(z[3]); for (const w of o.br) if (w[7]) seen.add(w[7]); for (const i of all) client.forEach((v, n) => { if (o.pl.find(q => q[0] === i)[19] & 1024 << n) used.push(v); });
    if (o.tools.length + o.br.filter(w => w[7]).length === 0 && !['tally0', 'tally1', 'spindle0', 'spindle1', 'kiln1', 'zero0', 'zero2', 'zero3', 'haru1', 'haru2', 'haru3', 'ferro0', 'ferro2', 'ordo3', 'sumbi0', 'sumbi1', 'sumbi3', 'simji1', 'simji2', 'simji3', 'dan2', 'geumeum2', 'geumeum3', 'volto1', 'morrow2', 'morrow3', 'echo1', 'echo2', 'echo3', 'hanul1', 'corvin1'].includes(c + k)) assert(r.tools.length || all.some(i => client.some(v => r.pl[i][v] > tt)), c + k + ': 남는 것이 없음');
  }
  const src = n => html.slice(html.indexOf(`const ${n} = `), html.indexOf('\n}', html.indexOf(`const ${n} = `))), draw = src('KITDRAW') + src('NEW4'), walls = html.match(/const WALK = .*/)[0];
  for (const k of seen) assert(new RegExp(`\\b${k}[(:]`).test(draw + walls), k + ': 화면에 그리는 그림이 없음');
  assert(used.includes('reflect') && used.includes('hull') && used.includes('jammed') && used.includes('chorus'), '상태가 상대에게 보여야 함 ' + used);
  // 톱니 덫: 적에게는 가까이 가야 보인다
  r.tools = []; P.c = 'ratchet'; put(P, 900, 700); sb.kitCast(r, me, P, 1, tt, 110); const trap = r.tools[0], has = id => look(id).tools.some(z => z[3] === 'ratchet1');
  put(E, trap.x + trap.r + 200, trap.y); assert(!has(foe), '멀면 안 보임'); assert(has(mate), '같은 팀은 보임'); put(E, trap.x + trap.r + 40, trap.y); assert(has(foe), '가까우면 보임');
  // 일시정지: 장판과 상태의 남은 시간이 그대로
  r.tools = []; put(E, 1600, 1300); P.c = 'keel'; sb.kitCast(r, me, P, 0, tt, 110); sb.kitCast(r, me, P, 2, tt, 110); const left = r.tools[0].end - tt, hull = P.hull - tt; assert(hull > 0);
  sb.step(r, '', K, [{ t: 'pause' }], tt); tt += 20000; look(me); sb.step(r, '', K, [{ t: 'pause' }], tt); assert.strictEqual(r.tools[0].end - tt, left, '장판'); assert.strictEqual(P.hull - tt, hull, '상태');
  console.log('신규 요원 스킬이 상대에게 보이는지 점검 통과', seen.size + '가지');
}
// 2026-12-22 기존 요원 20명: 스킬을 쓰면 남에게 한 번 알리고(쓴 사람에게는 아님), 화면의 표가 실제 스킬과 맞는지
{ use(MAPS1); const r = sb.newRoom(); let tt = 1000; const join = (team, char) => sb.step(r, '', {}, [{ t: 'pick', team, char }], tt).id, me = join(0, 'bolt'), foe = join(1, 'bolt');
  sb.step(r, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map: 'depot' }], tt); while (r.ph !== 'live') { tt += 500; for (const i of [me, foe]) sb.step(r, i, {}, [], tt); }
  const P = r.pl[me], old = Object.keys(sb.CD_OK).filter(c => !sb.NEW_KITS.includes(c)); assert.strictEqual(old.length, 19);
  for (const c of old) for (let k = 0; k < 4; k++) { P.c = c; P.sk = [2, 2, 2]; P.u = 99; const q0 = r.seq, heard = i => sb.step(r, i, { q: q0 }, [], tt).ev.filter(v => v.t === 'kit');
    sb.step(r, me, {}, [k < 3 ? { t: 'use', k } : { t: 'ult' }], tt); const h = heard(foe); assert.strictEqual(h.length, 1, c + k); assert.deepStrictEqual([h[0].v[0], h[0].v[1]], [me, k]); assert(h[0].v.every(v => v != null)); assert.strictEqual(heard(me).length, 0, c + k + ': 내게 되돌아오지 않음'); }
  P.sk = [0, 0, 0]; P.u = 0; const q0 = r.seq; sb.step(r, me, {}, [{ t: 'use', k: 0 }, { t: 'ult' }], tt); assert(!sb.step(r, foe, { q: q0 }, [], tt).ev.some(v => v.t === 'kit'), '못 쓰면 알리지 않음');
  const cut = n => { const i = html.indexOf(`const ${n} = `); return html.slice(i, html.indexOf('\n', i)); }, keys = [...cut('SNEAK').matchAll(/'(\w+)'/g)].map(m => m[1]).concat([...html.slice(html.indexOf('const BUFFX = {'), html.indexOf('function kitSeen')).matchAll(/^  (\w+): \[/gm)].map(m => m[1])); assert(keys.length > 20);
  for (const k of keys) assert(Object.keys(sb.CD_OK).includes(k.slice(0, -1)) && '012345'.includes(k.at(-1)), k);
  const models = html.slice(html.indexOf('const KITMODEL'), html.indexOf('const kitGeos')); for (const m of cut('KITUSE').matchAll(/'(\w+)'/g)) assert(new RegExp(`\\b${m[1]}: a =>`).test(models), m[1] + ': 모형이 없음');
  console.log('기존 요원 스킬이 상대에게 들리는지 점검 통과');
}

// 2026-12 스킬 개편: 서버가 계산하는 새 스킬들
{ use(MAPS1); const r = sb.newRoom(); let tt = 1000; const ids = {};
  const team = { spark: 0, iron: 0, warden: 0, lumi: 0, fuse: 0, mirror: 1, gard: 1, frost: 1, ember: 1, hawk: 1 };
  for (const c in team) ids[c] = sb.step(r, '', {}, [{ t: 'pick', team: team[c], char: c }], tt).id;
  sb.step(r, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map: 'depot' }], tt);
  const all = Object.values(ids), tick = (ms = 500) => { for (let left = ms; left > 0; left -= 500) { tt += Math.min(500, left); for (const i of all) sb.step(r, i, {}, [], tt); } }; // 오래 소식이 없으면 나간 것으로 치므로 0.5초씩 나눠 흘린다
  while (r.ph !== 'live') tick();
  const P = c => r.pl[ids[c]], at = (c, x, y, a = 0) => { const q = P(c); q.x = q.ox = x; q.y = q.oy = y; q.a = a; q.mb = null; q.hp = 100; q.ar = 0; }, ev = (c, ...e) => sb.step(r, ids[c], {}, e, tt);
  const park = () => { let n = 0; for (const c in team) at(c, 500 + 60 * n++, 1320); }; // 모두 서로 멀리, 시험할 사람만 옮긴다
  // 불굴: 필살기를 쓰면 5초간 체력이 1 밑으로 안 내려간다
  park(); at('iron', 1000, 700); at('ember', 1000, 760); P('iron').u = sb.ULT; ev('iron', { t: 'ult' });
  sb.hurt(r, P('ember'), P('iron'), 500, 'rifle', 'body', tt); assert.strictEqual(P('iron').hp, 1); assert(P('iron').al, '불굴 중에는 안 쓰러짐');
  // 방패: 앞에서 온 총알은 막고 뒤에서 온 것은 맞는다
  at('iron', 1000, 700, 0); at('ember', 1100, 700, Math.PI); P('ember').w = 'rifle'; ev('iron', { t: 'st', k: 'shield' });
  ev('ember', { t: 'hit', target: ids.iron, part: 'body' }); assert.strictEqual(P('iron').hp, 100, '방패가 앞 총알을 막음');
  tick(1000); at('ember', 900, 700, 0); ev('ember', { t: 'hit', target: ids.iron, part: 'body' }); assert(P('iron').hp < 100, '뒤에서는 맞음');
  ev('ember', { t: 'st', k: 'shield' }); assert(!(P('ember').shd > tt), '다른 캐릭터는 방패를 못 듦');
  // 불타는 탄환과 표식 사격
  tick(6000); at('iron', 1000, 700, 0); at('ember', 900, 700, 0); const h0 = P('iron').hp; ev('ember', { t: 'hit', target: ids.iron, part: 'body', fb: 1 }); const h1 = P('iron').hp; tick(); tick(); assert(P('iron').hp < h1 && h1 < h0, '불이 붙어 계속 피해');
  park(); at('spark', 1000, 700); at('hawk', 900, 700, 0); P('hawk').w = 'rifle'; tick(1000); ev('hawk', { t: 'hit', target: ids.spark, part: 'body', mk: 1 }); tick();
  assert(r.rv.some(v => v.team === 1 && Math.hypot(v.x - 1000, v.y - 700) < 5), '표식 찍힌 적은 드러남');
  // 수호 고리: 피해 절반을 워든이 대신 받는다
  park(); at('warden', 1000, 700); at('lumi', 1050, 700); ev('warden', { t: 'link', id: ids.lumi }); sb.hurt(r, P('ember'), P('lumi'), 40, 'rifle', 'body', tt);
  assert.strictEqual(P('lumi').hp, 80); assert.strictEqual(P('warden').hp, 80);
  // 성역: 그 안의 아군은 피해 절반
  tick(7000); at('warden', 1000, 700); at('lumi', 1050, 700); ev('warden', { t: 'zone', x: 1000, y: 700, kind: 'ward', r: 150, d: 6 }); sb.hurt(r, P('ember'), P('lumi'), 40, 'rifle', 'body', tt); assert.strictEqual(P('lumi').hp, 80);
  // 치유 광선과 생명 나눔
  tick(9000); at('lumi', 1000, 700); at('warden', 1050, 700); P('warden').hp = 40; ev('lumi', { t: 'give', id: ids.warden }); assert.strictEqual(P('warden').hp, 85); assert.strictEqual(P('lumi').hp, 70);
  P('warden').hp = 40; ev('lumi', { t: 'beam', id: ids.warden }); tick(); tick(); assert(P('warden').hp >= 48, '광선으로 회복');
  // 응급 주사
  at('iron', 300, 300); P('iron').hp = 30; ev('iron', { t: 'regen' }); for (let i = 0; i < 8; i++) tick(); assert.strictEqual(P('iron').hp, 70, '3초에 걸쳐 40');
  // 연쇄 번개: 40, 30
  park(); at('spark', 900, 700); at('gard', 1100, 700); at('frost', 1250, 700); ev('spark', { t: 'chain', x: 1100, y: 700 }); assert.strictEqual(P('gard').hp, 65); assert.strictEqual(P('frost').hp, 75);
  // 방해 전파와 얼리기: 상태가 화면으로 전달된다 (20번째 값)
  const fl = c => sb.step(r, ids[c], {}, [], tt).pl.find(v => v[0] === ids[c])[19];
  ev('spark', { t: 'aoe', k: 'sil', x: 1100, y: 700 }); assert(fl('gard') & 8, '스킬 봉인');
  at('spark', 1100, 760); ev('frost', { t: 'aoe', k: 'root', x: 1100, y: 760 }); assert(fl('spark') & 16, '얼어붙음'); assert(fl('gard') & 16, '우리 편도 얼어붙음');
  // 낙뢰: 3초 뒤에 떨어진다
  park(); at('spark', 900, 700); at('gard', 1300, 700); P('spark').u = sb.ULT; ev('spark', { t: 'strike', x: 1300, y: 700 }); assert.strictEqual(P('gard').hp, 100); tick(2000); assert.strictEqual(P('gard').hp, 100); tick(1500); assert.strictEqual(P('gard').hp, 1, '3초 뒤 피해 99, 체력 1이 남음');
  // 하우저의 집중 포격: 멀어도 되고, 표시가 뜬 뒤 3초부터 0.5초마다 한 발. 벽 속에 걸리는 발은 빠지고, 점수가 없으면 안 나간다
  { const s = sb.newRoom(), [h, v] = [0, 1].map(() => sb.step(s, '', {}, [], 0).id), [p, q] = [s.pl[h], s.pl[v]], was = sb.GEO, go = (t, ...e) => { p.seen = q.seen = t; sb.step(s, h, {}, e, t); };
    sb.GEO = { depot: { ...MAPS1.depot, walls: [[1880, 480, 40, 40]] } }; Object.assign(s, { ph: 'live', end: 1e9, bk: Infinity, map: 'depot' }); Object.assign(p, { t: 0, al: true, hp: 100, c: 'howser', x: 100, y: 500, u: 0 }); Object.assign(q, { t: 1, al: true, hp: 100, c: 'bolt', x: 1700, y: 500 });
    go(1000, { t: 'strike', x: 1700, y: 500 }); assert.strictEqual(s.dl.length, 0); p.u = sb.ULT; go(1000, { t: 'strike', x: 1700, y: 500 }, { t: 'ult' });
    assert.deepStrictEqual([s.dl.length, p.u, String(s.ev.filter(e => e.t === 'warn').map(e => e.v[3]))], [4, 0, '3,3.5,4,4.5']); go(3900); assert.strictEqual(q.hp, 100); go(4000); assert.strictEqual(q.hp, 30); go(6000); assert.strictEqual(s.dl.length, 0); assert.strictEqual(q.hp, 30); sb.GEO = was; }
  { const at = f => String(eval(f.match(/SHELLS = (\[\[.*?\]\]);/)[1])); assert.strictEqual(at(html), at(fs.readFileSync(path.join(__dirname, 'rules.js'), 'utf8')), '지도에 보이는 자리와 떨어지는 자리'); }
  // 귀환 표식
  at('spark', 900, 700); ev('spark', { t: 'anchor' }); at('spark', 1300, 700); const rr = ev('spark', { t: 'recall' }); assert.strictEqual(String(rr.fix), '900,700,0'); assert.strictEqual(P('spark').x, 900);
  // 밀쳐내기: 앞의 적이 밀리고, 밀린 사람 화면에 새 자리가 간다
  park(); at('gard', 300, 700, 0); at('spark', 380, 700); ev('gard', { t: 'aoe', k: 'push', x: 300, y: 700 }); assert(P('spark').x > 550, '밀려남'); assert(sb.step(r, ids.spark, { x: 380, y: 700, a: 0, sp: rr.sp }, [], tt).fix, '밀린 자리를 알려 줌');
  // 들이받기
  at('gard', 400, 700); at('iron', 350, 700, 0); tick(1500); ev('iron', { t: 'ram', id: ids.gard }); assert.strictEqual(P('gard').hp, 80); assert(P('gard').x > 500);
  // 설치물: 지뢰(1초 뒤부터), 원격 폭탄, 경보선, 감지기 부수기
  park(); at('fuse', 1000, 700); ev('fuse', { t: 'put', k: 'mine', x: 1000, y: 700 }); at('fuse', 600, 300); at('gard', 1000, 700); tick(200); assert.strictEqual(P('gard').hp, 100, '아직 안 터짐'); tick(1000); assert.strictEqual(P('gard').hp, 40, '지뢰 60');
  at('fuse', 900, 700); at('gard', 1100, 700); ev('fuse', { t: 'put', k: 'bomb', x: 1100, y: 700 }); assert.strictEqual(r.ob.length, 1); ev('fuse', { t: 'det' }); assert.strictEqual(P('gard').hp, 55); assert.strictEqual(r.ob.length, 0);
  ev('fuse', { t: 'put', k: 'bomb', x: 1100, y: 700 }); ev('gard', { t: 'ohit', id: r.ob[0].id }); assert.strictEqual(r.ob.length, 0, '적이 쏴서 부숨');
  park(); at('warden', 1000, 700); ev('warden', { t: 'put', k: 'wire', x: 1000, y: 600, x2: 1000, y2: 800 }); at('warden', 600, 300); tick(1200); at('gard', 1005, 700); tick(100);
  assert.strictEqual(r.ob.length, 0, '경보선이 끊김'); assert(r.rv.some(v => v.team === 0 && v.r === 150), '지나간 적이 드러남');
  // 가짜 벽은 시야를 막지 않고, 미러만 세울 수 있다
  ev('mirror', { t: 'wall', r: [1000, 600, 18, 150], d: 8, fake: 1 }); assert.strictEqual(r.br[r.br.length - 1].fake, 1); assert(sb.clear(r, 900, 700, 1100, 700), '가짜 벽은 안 막음');
  ev('gard', { t: 'wall', r: [1200, 600, 18, 150], d: 6, fake: 1 }); assert.strictEqual(r.br[r.br.length - 1].fake, 0);
  // 자리 바꾸기와 걷어내기 권한
  at('mirror', 900, 700); const sw = ev('mirror', { t: 'swap', x: 1150, y: 700 }); assert.strictEqual(String(sw.fix), '1150,700,0');
  at('gard', 900, 700); assert(!ev('gard', { t: 'swap', x: 1300, y: 700 }).fix, '미러가 아니면 못 바꿈');
  { // 베일: 투명화는 필살기 점수가 차야 하고, 암전(Q)은 주변 적에게만 걸린다
    const enemy = ['gard', 'frost'], mate = 'iron'; ids.veil = ids.lumi; P('veil').c = 'veil';
    park(); at('veil', 1000, 700); P('veil').inv = 0; P('veil').u = sb.ULT - 1; ev('veil', { t: 'st', k: 'cloak' }, { t: 'ult' }); assert(!(P('veil').inv > tt), '점수가 모자라면 투명해지지 않음');
    P('veil').u = sb.ULT; ev('veil', { t: 'st', k: 'cloak' }, { t: 'ult' }); assert.strictEqual(P('veil').inv, tt + 4000); assert.strictEqual(P('veil').u, 0); assert(!r.ev.some(e => e.t === 'dark'), '필살기는 이제 암전이 아님');
    at(enemy[0], 1300, 700); at(enemy[1], 1600, 700); at(mate, 1100, 700); P('veil').sk = [1, 0, 0]; ev('veil', { t: 'use', k: 0 }); assert(!r.ev.some(e => e.t === 'dark') && r.ev.some(e => e.t === 'warn' && e.v[4] === 'dark'), '경고가 먼저'); tick(500);
    assert.strictEqual(r.ev.filter(e => e.t === 'dark').map(e => e.v.join()).join('|'), ids[enemy[0]], '450 안의 적만');
    // 꼭두각시(C): 앞으로 800, 좌우 70 안의 모두(쓴 사람만 빼고). 다른 캐릭터나 남은 횟수가 없으면 안 걸린다
    const flips = () => r.ev.filter(e => e.t === 'flip'), flp = c => P(c).flp > tt; at('veil', 1000, 700, 0); at(enemy[0], 1700, 750); at(enemy[1], 1300, 800); at(mate, 1200, 700); P('veil').sk = [0, 0, 1]; ev('veil', { t: 'use', k: 2 });
    assert.strictEqual(flips().length, 1); assert.strictEqual(String(flips()[0].v), [1000, 700, 0, ids.veil, ids[mate], ids[enemy[0]]].join()); assert(flp(enemy[0]) && !flp(enemy[1]) && flp(mate) && !flp('veil'), '줄기 안의 사람만 거꾸로 걸음');
    ev('veil', { t: 'use', k: 2 }); assert.strictEqual(flips().length, 1, '횟수가 없으면 못 씀'); P('iron').sk = [1, 1, 1]; ev('iron', { t: 'use', k: 2 }); assert.strictEqual(flips().length, 1);
    { const b = P(enemy[0]), [sx, sy] = sb.GEO.depot.atk, go = () => { at(enemy[0], sx, sy); const d = sb.GEO.depot.sites[0]; sb.botMove(r, b, d.x + d.w / 2, d.y + d.h / 2, 10, tt); return [b.x - sx, b.y - sy]; }, bad = go(); b.flp = 0; const ok = go(); assert(Math.hypot(...ok) > 5 && Math.hypot(ok[0] + bad[0], ok[1] + bad[1]) < .01, '봇도 거꾸로 걸음 ' + bad + ' / ' + ok); }
    P('veil').inv = 0; P('veil').c = 'lumi'; delete ids.veil; }
  { // 봇은 투명한 적을 못 본다 (코앞 150 안에서만)
    const q = sb.newRoom(); q.map = 'depot'; q.ev = q.ev || [];
    const bot = { bot: 1, t: 0, x: 300, y: 700, a: 0, al: true, w: 'pistol', g: 0 }, foe = { t: 1, x: 600, y: 700, al: true, inv: 5000 }; q.pl = { b: bot, f: foe };
    const sees = () => { const x = bot.x, y = bot.y; bot.rt = 0; sb.botThink(q, 'b', bot, 1, 1000); bot.x = x; bot.y = y; return bot.rt > 0; };
    assert(!sees(), '봇이 투명한 적을 봄'); foe.x = 400; assert(sees(), '코앞의 투명한 적은 보여야 함'); foe.x = 600; foe.inv = 0; assert(sees(), '투명이 아니면 보여야 함'); }
  console.log('스킬 개편 점검 통과'); }

// 총 15종: 화면과 서버의 가격·피해가 같고, 거리별 피해와 방벽 피해가 총마다 다르다
{ const W = new Function(html.slice(html.indexOf('const WEAPONS = {'), html.indexOf('// 방탄복:')) + '; return WEAPONS;')();
  const visuals = new Function(html.slice(html.indexOf('const GUNX = {'),html.indexOf('function gunModel('))+';return {series,GUNX}')();
  assert.strictEqual(Object.keys(sb.WEAPONS).length, 15); for (const id in sb.WEAPONS) { assert(W[id], id + ' 총이 화면에 없음'); assert.strictEqual(W[id].price, sb.WEAPONS[id].price, id + ' 가격'); assert.strictEqual(W[id].dmg, sb.WEAPONS[id].dmg, id + ' 피해'); assert(visuals.series[id]?.length===3 && visuals.series[id][2]>0 && visuals.GUNX[id]?.[0]<0, id + ' 총 모델 설정이 없음'); }
  use(MAPS1); const r = sb.newRoom(); let tt = 1000; const a = sb.step(r, '', {}, [{ t: 'pick', team: 0, char: 'bolt' }], tt).id, b = sb.step(r, '', {}, [{ t: 'pick', team: 1, char: 'gard' }], tt).id;
  sb.step(r, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map: 'depot' }], tt); sb.step(r, a, {}, [{ t: 'buy', w: 'burst' }], tt); assert.strictEqual(r.pl[a].w, 'burst'); assert.strictEqual(r.pl[a].cr, 300);
  while (r.ph !== 'live') { tt += 500; sb.step(r, a, {}, [], tt); sb.step(r, b, {}, [], tt); }
  const A = r.pl[a], B = r.pl[b], hit = (w, d, part = 'body') => { tt += 2000; sb.step(r, b, {}, [], tt); A.w = w; A.x = 100; A.y = 700; A.a = 0; B.x = 100 + d; B.y = 700; B.ox = null; B.hp = 300; B.ar = 0; sb.step(r, a, {}, [{ t: 'hit', target: b, part }], tt); return 300 - B.hp; };
  assert.strictEqual(hit('carbine', 300), 27); assert.strictEqual(hit('carbine', 700), 19, '경소총은 멀면 피해가 줄어듦'); assert.strictEqual(hit('rifle', 700), 34, '소총은 그대로');
  assert.strictEqual(hit('magnum', 300, 'head'), 138, '대구경 권총 머리 한 방'); assert.strictEqual(hit('dmr', 700), 60); assert.strictEqual(hit('burst', 300), 16);
  assert(hit('shotgun', 80) * W.shotgun.n >= 150, '산탄총: 코앞에서 다 맞으면 강화 방탄복도 한 방'); assert.strictEqual(hit('shotgun', 200), 13, '산탄총은 7.5m보다 멀면 약해진다');
  sb.step(r, b, {}, [{ t: 'wall', r: [400, 600, 18, 150], d: 9 }], tt); const w0 = r.br[0].hp; A.w = 'lmg'; sb.step(r, a, {}, [{ t: 'bhit', id: r.br[0].id }], tt); assert.strictEqual(w0 - r.br[0].hp, 60, '기관총은 방벽 피해 두 배');
  // 같은 종류의 두 번째 총: 탄알 수, 스킨 함께 쓰기, 같은 스킨은 한 총에만
  for (const id in sb.WEAPONS) assert.strictEqual(sb.WEAPONS[id].n || 1, W[id].n, id + ' 탄알 수'); assert.deepStrictEqual(Object.keys({ ...sb.TWIN }).map(w => [w, sb.WEAPONS[sb.TWIN[w]] && w === sb.TWIN[w] + 'b']), Object.keys({ ...sb.TWIN }).map(w => [w, true]));
  r.br = []; assert.strictEqual(hit('rifleb', 300), 29); assert.strictEqual(hit('rifleb', 700), 20, '소음 소총은 멀면 약해진다'); assert.strictEqual(hit('sniperb', 700, 'head'), 200); assert.strictEqual(hit('sniperb', 700), 80, '몸은 두 발');
  sb.step(r, a, {}, [{ t: 'skin', eq: { rifle: 33, rifleb: 33, smg: 33, smgb: 34 } }], tt); assert.deepStrictEqual([A.eq.rifle, A.eq.rifleb, A.eq.smg, A.eq.smgb], [33, 0, 33, 34], '두 총에 같은 스킨은 못 끼운다');
  A.own = { '33rifle': 1, '34rifle': 1 }; A.eq = { rifle: 33, rifleb: 34, smgb: 34 }; assert.deepStrictEqual([sb.wears(A, 'rifle'), sb.wears(A, 'rifleb'), sb.wears(A, 'smgb')], [33, 34, 0], '짝이 되는 총의 스킨을 함께 쓴다');
  { const { TWIN, twinOf, putOn, kin } = new Function(html.slice(html.indexOf('// SKINS-BEGIN'), html.indexOf('// SKINS-END')) + '; return { TWIN, twinOf, putOn, kin };')(), bag = { eq: { rifle: 33 } }; assert.deepStrictEqual(TWIN, { ...sb.TWIN }); putOn(bag, 'rifleb', 34); assert.deepStrictEqual(bag.eq, { rifle: 33, rifleb: 34 }); putOn(bag, 'rifleb', 33); assert.deepStrictEqual(bag.eq, { rifleb: 33 }, '옮겨 끼우기'); putOn(bag, 'pistol', 33); assert.deepStrictEqual([bag.eq.rifleb, twinOf('pistol'), twinOf('smg'), kin('smgb')], [33, '', 'smgb', 'smg']);
    const c = require('./accounts').cleanBag; assert.deepStrictEqual(c({ own: { '33rifle': 1, '34rifle': 1 }, eq: { rifle: 33, rifleb: 33, smgb: 33 } }).eq, { rifle: 33 }); }
  console.log('총 15종 점검 통과'); }

{ // 놀이공원의 놀이기구: 회전목마 문, 꼬마 열차, 인간 대포, 요술 거울
  use(MAPS); const g = MAPS.park, K = { key: sb.ADMIN_KEY }, s = sb.newRoom(); let t = 1000, a = sb.step(s, '', {}, [{ t: 'pick', team: 0, char: 'bolt' }], t).id, b = sb.step(s, '', {}, [{ t: 'pick', team: 1, char: 'sona' }], t).id;
  sb.step(s, '', K, [{ t: 'start', map: 'park' }], t); s.ph = 'live'; s.end = 1e12; const p = s.pl[a], q = s.pl[b];
  const put = (o, x, y) => { Object.assign(o, { x, y, ox: x, oy: y, z: 0, gz: 0, fx: null, mb: null, tr: null }); }, go = (evs = [], ms = 50, at = {}) => { sb.step(s, b, { x: q.x, y: q.y, z: q.z }, [], t += ms); return sb.step(s, a, { x: p.x, y: p.y, z: p.z, ...at }, evs, t); };
  put(p, ...g.atk); put(q, ...g.def); s.tn.at = 1e12;
  // 회전목마: 두 문이 열리고 두 문이 닫혀 있다가 함께 바뀐다. 닫힐 문에 누가 서 있거나 너무 빠르면 안 돈다
  const mid = d => [g.doors[d][0] + g.doors[d][2] / 2, g.doors[d][1] + g.doors[d][3] / 2], dw0 = String(s.dw.slice(0, 4)); assert(['0,0,1,1', '1,1,0,0'].includes(dw0), dw0);
  const open = s.dw[0] ? 2 : 0, [ox, oy] = mid(open), off = open ? [0, -60] : [-60, 0]; put(p, ox + off[0], oy + off[1]); put(q, ...mid(open + 1)); go([{ t: 'door', i: open }]); assert.strictEqual(String(s.dw.slice(0, 4)), dw0, '사람이 선 문이 닫힘');
  put(q, ...g.def); go([{ t: 'door', i: open }]); const dw1 = String(s.dw.slice(0, 4)); assert(dw1 !== dw0 && ['0,0,1,1', '1,1,0,0'].includes(dw1), dw1); go([{ t: 'door', i: open }]); assert.strictEqual(String(s.dw.slice(0, 4)), dw1, '바로 다시 돎');
  // 꼬마 열차: 예고 3초 동안은 안전하고, 치이면 한 번만 35를 잃고 철길 밖으로 밀려난다. 체력이 적어도 쓰러지지 않는다
  const T = g.train, y = Math.round((T.y + T.end) / 2); s.tn = { at: t, hit: {}, r: null }; put(p, T.x + 5, y); put(q, T.x - 5, y); q.hp = 20; for (let i = 0; i < 55; i++) go(); assert.deepStrictEqual([p.hp, q.hp], [100, 20], '예고 때 다침');
  for (let i = 0; i < 60; i++) go(); assert.deepStrictEqual([p.hp, q.hp, !!q.al], [65, 1, true]); assert(Math.abs(p.x - T.x) > T.w / 2 + 14 && Math.abs(q.x - T.x) > T.w / 2 + 14 && !sb.inWall(s, p.x, p.y, 14), '철길에 남음');
  s.tn = { at: 1e12, hit: {}, r: null };
  // 인간 대포: 가까이에서만, 준비됐을 때만. 나는 동안 화면이 보낸 자리와 총은 무시되고, 정해진 곳에 내린다
  const G = g.guns[0]; put(q, ...g.def); put(p, G[0] + 300, G[1]); go([{ t: 'gun', i: 0 }]); assert(!p.fly, '멀리서 탐'); put(p, G[0] + 40, G[1]); go([{ t: 'gun', i: 0 }]); assert(p.fly && s.ev.some(e => e.t === 'gun' && e.v[1] === a), '대포가 쏘지 않음');
  vm.runInContext('STRICT = 1', sb); let top = 0; for (let i = 0; i < 45; i++) { go([], 50, i < 20 ? { x: 100, y: 100 } : {}); top = Math.max(top, p.z); } vm.runInContext('STRICT = 0', sb); assert(top > 150 && !p.fly && p.z === 0, '나는 높이 ' + top); assert(Math.hypot(p.x - G[2], p.y - G[3]) < 5, '다른 곳에 내림 ' + [p.x, p.y]);
  put(p, G[0] + 40, G[1]); go([{ t: 'gun', i: 0 }]); assert(!p.fly, '준비 안 된 대포가 쏨'); t += g.GUN_CD; go([{ t: 'gun', i: 0 }]); assert(p.fly, '다시 준비되지 않음'); for (let i = 0; i < 45; i++) go();
  // 요술 거울: 온전할 때는 막고, 총으로 깨면 길이 된다. 다음 라운드에는 다시 선다
  const [gx, gy, gw, gh] = g.glass[0], see = () => sb.clear(s, gx - 30, gy + gh / 2, gx + gw + 30, gy + gh / 2); assert(!see(), '거울이 안 막음'); put(p, gx + gw + 40, gy + gh / 2); p.a = Math.PI;
  const m = s.br.find(o => o.mir === 1); for (let i = 0; i < 12 && s.br.includes(m); i++) go([{ t: 'shot', a: Math.PI }, { t: 'bhit', id: m.id }], 500); assert(!s.br.includes(m) && see(), '거울이 안 깨짐');
  // 일시정지: 열차 시계가 멈춘다
  s.tn = { at: t - 1000, hit: {}, r: null }; const ms = go().tn; sb.step(s, '', K, [{ t: 'pause' }], t); go([], 4000); sb.step(s, '', K, [{ t: 'pause' }], t); assert(Math.abs(go().tn - ms) < 200, '멈춘 동안 열차가 감');
  console.log('놀이공원 점검 통과');
}
{ // 종탑: 매달린 건물 두 묶음이 번갈아 내려온다
  use(MAPS); const g = MAPS.tower, K = { key: sb.ADMIN_KEY }, s = sb.newRoom(); let t = 1000; const a = sb.step(s, '', {}, [{ t: 'pick', team: 0, char: 'bolt' }], t).id, b = sb.step(s, '', {}, [{ t: 'pick', team: 1, char: 'sona' }], t).id;
  sb.step(s, '', K, [{ t: 'start', map: 'tower' }], t); const p = s.pl[a], q = s.pl[b], go = (ms = 50) => { sb.step(s, b, {}, [], t += ms); return sb.step(s, a, {}, [], t); }, mid = r => [r[0] + r[2] / 2, r[1] + r[3] / 2], put = (o, x, y) => Object.assign(o, { x, y, ox: x, oy: y, z: 0, gz: 0, fx: null, mb: null, fly: null });
  const [A, B] = g.hang; for (const r of [...A, ...B]) for (const o of s.orb) assert(!(o[0] > r[0] - 30 && o[0] < r[0] + r[2] + 30 && o[1] > r[1] - 30 && o[1] < r[1] + r[3] + 30), '구슬이 건물 자리에 있음');
  assert.deepStrictEqual([...go().hg], [0]); s.ph = 'live'; s.end = 1e12; for (const r of A) assert(sb.inWall(s, ...mid(r), 10)); for (const r of B) assert(!sb.inWall(s, ...mid(r), 10));
  s.hg.at = t + 2000; put(p, ...mid(B[0])); put(q, ...mid(B[1])); q.hp = 10; p.fly = { at: t + 1e6, a: [p.x, p.y, 0, 0] }; const left = go().hg[1]; assert(left > 1500 && left < 2000, '예고 ' + left);
  sb.step(s, '', K, [{ t: 'pause' }], t); go(4000); sb.step(s, '', K, [{ t: 'pause' }], t); assert(Math.abs(go().hg[1] - left) < 200, '멈춘 동안 종이 울림');
  p.fly.at = t; go(1000); assert(p.fly); go(1000); assert.strictEqual(s.hg.k, 1); assert.strictEqual(p.hp, 100, '하늘에 있으면 안 다친다'); assert.deepStrictEqual([q.hp, q.al], [1, true], '쓰러지지는 않는다'); assert(!sb.inWall(s, q.x, q.y, 14), '건물 속에 남음');
  for (const r of A) assert(!sb.inWall(s, ...mid(r), 10)); for (const r of B) assert(sb.inWall(s, ...mid(r), 10)); s.rd = 1; sb.startRound(s, t); assert.strictEqual(s.hg.k, 1, '라운드마다 다른 묶음');
  const n = (from, st, hg) => { const f = sb.field({ map: 'tower', hg }, Math.floor(from[0] / 30), Math.floor(from[1] / 30)); return f.d[Math.floor((st.x + 45) / 30) + Math.floor((st.y + 45) / 30) * f.W]; };
  for (const k of [0, 1]) { const w = g.sites.map(st => [n(g.atk, st, { k }), n(g.def, st, { k })]); console.log('종탑 거리(칸) 묶음', k, JSON.stringify(w)); for (const [x, y] of w) assert(y < x && x < y * 2.2, '한쪽이 너무 가깝다 ' + w); }
  sb.begin(s, 'depot', t); assert.strictEqual(s.hg, null); console.log('종탑 점검 통과');
}
{ // 저녁 시장의 시계: 큰 바늘, 태엽 열쇠, 3초 문
  use(MAPS); const g = MAPS.market, K = { key: sb.ADMIN_KEY }, s = sb.newRoom(); let t = 1000, a = sb.step(s, '', {}, [{ t: 'pick', team: 0, char: 'bolt' }], t).id, b = sb.step(s, '', {}, [{ t: 'pick', team: 1, char: 'sona' }], t).id;
  assert.deepStrictEqual([sb.HAND_WARN, sb.HAND_CD], html.match(/HANDW = (\d+), HANDCD = (\d+)/).slice(1).map(Number)); sb.step(s, '', K, [{ t: 'start', map: 'market' }], t); s.ph = 'live'; s.end = 1e12; const p = s.pl[a], q = s.pl[b];
  const put = (o, x, y, z = 0) => { Object.assign(o, { x, y, ox: x, oy: y, z, gz: z, fx: null, mb: null, tr: null }); }, go = (evs = [], ms = 50, at = {}) => { sb.step(s, b, { x: q.x, y: q.y, z: q.z }, [], t += ms); return sb.step(s, a, { x: p.x, y: p.y, z: p.z, ...at }, evs, t); }, mid = ([x, y, w, h]) => [x + w / 2, y + h / 2];
  put(p, ...g.atk); put(q, ...g.def);
  // 바늘: 늘 네 길 가운데 하나만 막고, 시간이 되면 다음 길로 옮긴다. 그 자리에 있던 사람은 다치지 않고 밀려난다
  const shut = () => g.hand.map(r => +sb.inWall(s, ...mid(r), 5)).join(''); assert.strictEqual(shut(), '1000'); s.hd.at = t + 1000; put(p, ...mid(g.hand[1])); assert.deepStrictEqual([go().hd[0], shut()], [0, '1000']);
  go([], 1000); assert.strictEqual(shut(), '0100'); assert(p.hp === 100 && !sb.inWall(s, p.x, p.y, 14), '바늘 밑에 낌'); const [hx, hy] = mid(g.hand[1]); assert(!sb.clear(s, hx, hy - 60, hx, hy + 60), '바늘은 총알을 막는다');
  put(p, hx, hy - 40); p.mt = t; assert(!sb.moveOk(s, p, hx, hy + 40, t + 400), '바늘을 뛰어넘음');
  // 태엽: 2층의 열쇠 곁에서만, 옮긴 지 8초 뒤부터. 감으면 3초 뒤에 옮긴다
  put(p, g.key[0], g.key[1] + 60, 0); go([{ t: 'wind' }], 9000); assert(s.hd.at - t > 3000, '1층에서 감음'); put(p, g.key[0], g.key[1] + 60, 76); go([{ t: 'wind' }]); assert.strictEqual(s.hd.at - t, 3000); const at = s.hd.at; go([{ t: 'wind' }]); assert.strictEqual(s.hd.at, at, '두 번 감음');
  go([], 3000); assert.strictEqual(shut(), '0010'); go([{ t: 'wind' }], 1000); assert(s.hd.at - t > 3000, '바로 다시 감음');
  // 3초 문: 닫힌 채로 시작하고, 열면 3초 뒤에 저절로 닫힌다. 문턱에 누가 서 있으면 기다린다
  const [dx, dy] = mid(g.doors[0]); assert.strictEqual(String(s.dw), '1,1,0,0'); put(p, dx, dy + 60); go([{ t: 'door', i: 0 }]); assert.strictEqual(s.dw[0], 0); go([{ t: 'door', i: 0 }], 1500); assert.strictEqual(s.dw[0], 0, '손으로는 못 닫음');
  put(p, dx, dy); go([], 2000); assert.strictEqual(s.dw[0], 0, '사람이 낀 채 닫힘'); put(p, dx, dy + 60); go(); assert.strictEqual(s.dw[0], 1, '저절로 안 닫힘');
  const left = go().hd[1]; sb.step(s, '', K, [{ t: 'pause' }], t); go([], 4000); sb.step(s, '', K, [{ t: 'pause' }], t); assert(Math.abs(go().hd[1] - left) < 200, '멈춘 동안 바늘이 감');
  // 바늘이 어디에 있든 양 진영에서 두 거점, 시계방 2층, 두 난간까지 갈 수 있다(봇도)
  for (let i = 0; i < 4; i++) for (const o of [...g.sites.map(o => [o.x + 45, o.y + 45]), ...g.hold, ...g.via]) { const f = sb.field({ map: 'market', hd: { i } }, Math.floor(o[0] / 30), Math.floor(o[1] / 30), o[2] ? 1 : 0); for (const side of ['atk', 'def']) assert(f.d[Math.floor(g[side][0] / 30) + Math.floor(g[side][1] / 30) * f.W] < 1e9, `바늘 ${i}: ${side}에서 ${o}까지 못 감`); }
  console.log('저녁 시장 점검 통과');
}
{ // 스킬에 밀려 난간 옆처럼 길이 아닌 칸에 선 봇: 난간과 벽을 뚫지 않고 두 거점까지 걸어간다
  use(MAPS); let n = 0;
  for (const map of ['harbor', 'mill', 'tower', 'market', 'well', 'yard']) for (const site of MAPS[map].sites) for (const lv of MAPS[map].boxes ? [0, sb.UP] : [0]) {
    const g = MAPS[map], s = { map, br: [], zn: [], sm: [], pl: {}, ev: [] }, tx = site.x + 45, ty = site.y + 45, f = sb.field(s, Math.floor(tx / 30), Math.floor(ty / 30), 0);
    for (let y = 20; y < g.H; y += 30) for (let x = 20; x < g.W; x += 30) {
      const z = g.floor(x, y, lv), c = sb.cellAt(f, [x, y, z]); if (lv && z !== lv || f.open[c] && Math.abs(f.hs[c] - z) < 38 || sb.inWall(s, x, y, 15, z)) continue; // 밀쳐내기(shove)가 세울 수 있는 자리만
      const p = { x, y, z, gz: z, t: 0 }; let i = 0; n++;
      for (; i < 900 && !(near(p.x, p.y, tx, ty) && p.z < 38); i++) {
        if (p.rp) { const r = g.ropes[p.rp.i]; [p.x, p.y, p.z] = g.ropeAt(r, p.rp.dir > 0 ? r.len : 0); p.gz = p.z; p.rp = null; continue; }
        sb.botMove(s, p, tx, ty, 12.5, 1e6, 0); if (p.rp) continue; p.z = p.gz = sb.flAt(s, p.x, p.y, p.z); assert(!sb.inWall(s, p.x, p.y, 10, p.z), `${map} ${[x, y, z]}에서 ${site.n}로 가던 봇이 벽 속에 있음 ${[p.x, p.y, p.z]}`); }
      assert(i < 900, `${map} ${[x, y, z]}에 밀려난 봇이 ${site.n}로 못 감 ${[p.x, p.y, p.z]}`);
    }
  }
  function near(x, y, a, b) { return Math.hypot(x - a, y - b) < 40; } assert(n > 100); console.log('밀려난 봇 점검 통과', n);
}
{ // 고래섬: 고래의 숨에 맞춘 밀물, 거꾸로 흐르는 물살, 물속에서 멈추는 총알, 숨구멍, 바다유리
  use(MAPS); const g = MAPS.isle, K = { key: sb.ADMIN_KEY }, s = sb.newRoom(); let t = 1000, a = sb.step(s, '', {}, [{ t: 'pick', team: 0, char: 'bolt' }], t).id, b = sb.step(s, '', {}, [{ t: 'pick', team: 1, char: 'sona' }], t).id;
  sb.step(s, '', K, [{ t: 'start', map: 'isle' }], t); s.ph = 'live'; s.end = 1e12; const p = s.pl[a], q = s.pl[b], [cx, cy, R] = g.sea;
  const put = (o, x, y) => { Object.assign(o, { x, y, ox: x, oy: y, z: 0, gz: 0, fx: null, mb: null, tr: null }); }, go = (evs = [], ms = 50) => { sb.step(s, b, { x: q.x, y: q.y, z: q.z }, [], t += ms); return sb.step(s, a, { x: p.x, y: p.y, z: p.z }, evs, t); };
  put(p, ...g.atk); put(q, ...g.def); assert(s.sea.at > t, '첫 밀물이 예약되지 않음'); s.sea.at = t + 1000; assert(Math.abs(go().sea - 950) < 5, '화면에 남은 시간을 안 보냄');
  const cut = (z = 40) => sb.tideCut(s, p, cx - R - 200, cy + 120, z, cx + R + 200, cy + 120, z, t); assert(!cut(), '썰물에 총알이 멈춤'); t = s.sea.at; go(); assert(sb.seaHigh(s, t)); const c = cut(); assert(c && cut(40) && !cut(200), '밀물에 총알이 안 멈추거나 물 위에서 멈춤');
  const [bx, by, bw, bh, ba] = g.belts[0], drift = () => { put(p, bx + bw / 2, by + bh / 2); const x0 = p.x; sb.beltPush(s, p, 200, t); return (p.x - x0) * Math.cos(ba); }; const back = drift(); s.sea.at = t + 1e6; const fwd = drift(); assert(back < -5 && fwd > 5, '물살이 안 뒤집힘 ' + [back, fwd]);
  s.sea.at = t - 14000 - 1; go(); assert(s.sea.at > t + 20000, '다음 밀물이 없음');
  for (const [i, G] of g.guns.entries()) { put(p, G[0] + 40, G[1]); go([{ t: 'gun', i }]); assert(p.fly, '숨구멍이 안 뿜음'); for (let k = 0; k < 45; k++) go(); assert(Math.hypot(p.x - G[2], p.y - G[3]) < 5 && !sb.inWall(s, p.x, p.y, 14), '다른 곳에 내림'); }
  const ms = go().sea; sb.step(s, '', K, [{ t: 'pause' }], t); go([], 4000); sb.step(s, '', K, [{ t: 'pause' }], t); assert(Math.abs(go().sea - ms) < 200, '멈춘 동안 물이 참');
  assert(s.br.some(o => o.mir === 1), '바다유리가 없음'); console.log('고래섬 점검 통과');
}
{ // 등불 우물: 두드리면 펴지는 손, 못 건너는 우물, 쏘아 끄는 골목 등불, 등불 열기구
  use(MAPS); const g = MAPS.well, K = { key: sb.ADMIN_KEY }, s = sb.newRoom(); let t = 1e6, a = sb.step(s, '', {}, [{ t: 'pick', team: 0, char: 'bolt' }], t).id, b = sb.step(s, '', {}, [{ t: 'pick', team: 1, char: 'sona' }], t).id;
  sb.step(s, '', K, [{ t: 'start', map: 'well' }], t); s.ph = 'live'; s.end = 1e12; const p = s.pl[a], q = s.pl[b], [px, py, pw, ph] = g.palm, cx = px + pw / 2, cy = py + ph / 2, [K0, K1] = g.knock;
  const put = (o, x, y) => { Object.assign(o, { x, y, ox: x, oy: y, z: 0, gz: 0, fx: null, mb: null, tr: null, hp: 100, al: true }); }, go = (evs = [], ms = 50) => { sb.step(s, b, { x: q.x, y: q.y, z: q.z }, [], t += ms); return sb.step(s, a, { x: p.x, y: p.y, z: p.z }, evs, t); };
  put(p, ...g.atk); put(q, ...g.def); assert.strictEqual(go().pm.join(), '0,0,0');
  // 우물: 사람은 못 지나가고 총알과 시야는 지나간다. 쥔 주먹은 총알도 막는다. 팔각이라 모서리도 막혀야 한다
  for (const [x, y] of [[cx, cy - 100], [cx - 170, cy], [cx + 170, cy], [cx + 150, cy + 150]]) assert(sb.inWall(s, x, y, 14), '우물을 디딤 ' + [x, y]); assert(sb.clear(s, cx - 330, cy - 60, cx + 330, cy - 60, 40, 40), '우물 위로 시야가 막힘'); assert(!sb.clear(s, cx - 330, cy + 40, cx + 330, cy + 40, 40, 40), '주먹 너머가 보임');
  go([{ t: 'palm' }]); assert.strictEqual(s.pm.at, 0, '멀리서 두드림'); put(p, ...K0); let r = go([{ t: 'palm' }]); assert(s.pm.at === t + 1500 && !s.pm.on && r.pm[1] === 1500, '두드렸는데 안 움직임'); go([{ t: 'palm' }]); assert(s.pm.at < t + 1500, '두 번 두드려 늦춰짐');
  go([], 1500); assert(s.pm.on && sb.clear(s, cx - 330, cy + 40, cx + 330, cy + 40, 40, 40) && !sb.inWall(s, cx, cy, 14) && !sb.inWall(s, cx, cy - 200, 14), '펴진 손을 못 건넘'); assert(sb.inWall(s, cx - 170, cy, 14), '손 옆의 우물을 디딤');
  for (let y = K0[1]; y < K1[1]; y += 14) { p.y = y; go(); assert(!p.fx && Math.abs(p.y - y) < 1, '다리 위에서 되돌려짐 ' + y); }
  const ms = go().pm[1]; sb.step(s, '', K, [{ t: 'pause' }], t); go([], 4000); sb.step(s, '', K, [{ t: 'pause' }], t); assert(Math.abs(go().pm[1] - ms) < 200, '멈춘 동안 손이 접힘');
  put(p, cx, cy + 30); put(q, cx, cy - 30); go([], s.pm.at - t); go(); assert(!s.pm.on && p.y > py + ph && q.y < py && p.hp === 100 && q.hp === 100 && !sb.inWall(s, p.x, p.y, 14) && !sb.inWall(s, q.x, q.y, 14), '접힐 때 끼거나 다침 ' + [p.y, q.y]);
  put(p, ...K0); go([{ t: 'palm' }]); assert.strictEqual(s.pm.at, 0, '바로 다시 두드림'); go([], 8100); go([{ t: 'palm' }]); assert(s.pm.at, '다시 못 두드림'); s.pm = { on: 0, at: 0, ok: 0 };
  // 골목 등불: 쏘면 꺼지고, 꺼진 골목은 두 팀 모두 멀리서 안 보이고, 밑에서 F로 다시 켠다
  const L = g.lamps[0], lx = L[0] + L[2] / 2, ly = L[1] + L[3] / 2, A = { x: L[0] + 40, y: ly }, B = { x: L[0] + L[2] - 40, y: ly }; assert(!sb.lampDark(s, A, B)); sb.lampShot(s, A.x, A.y, 40, B.x, B.y, 40); assert.strictEqual(s.lm[0], 0, '빗나간 총알에 꺼짐');
  sb.lampShot(s, A.x, A.y, 40, lx, ly, 78); assert(s.lm[0] === 1 && sb.lampDark(s, A, B) && sb.lampDark(s, B, A), '쏘아도 안 꺼짐'); assert.strictEqual(go().lm[0], 1); put(p, lx, ly); go([{ t: 'lamp' }]); assert(s.lm[0] === 0 && !sb.lampDark(s, A, B), '다시 안 켜짐');
  for (const [i, G] of g.guns.entries()) { put(p, G[0] + (i ? 40 : -40), G[1]); go([{ t: 'gun', i }]); assert(p.fly, '열기구를 못 탐'); for (let k = 0; k < 45; k++) go(); assert(Math.hypot(p.x - G[2], p.y - G[3]) < 5 && !sb.inWall(s, p.x, p.y, 14), '다른 곳에 내림'); }
  for (const c of ['LAMP_SEE', 'LAMP_H']) assert.strictEqual(+html.match(new RegExp(c + ' = (\\d+)'))[1], sb[c], '서버와 화면의 값이 다름: ' + c); console.log('등불 우물 점검 통과');
}
{ // 운동장: 왼쪽과 오른쪽이 똑같고, 큰 공은 민 사람 반대쪽으로 굴러가 막고, 박은 세 발에 터져 두 팀을 똑같이 가린다
  use(MAPS); const g = MAPS.yard, K = { key: sb.ADMIN_KEY }, s = sb.newRoom(); let t = 1e6, a = sb.step(s, '', {}, [{ t: 'pick', team: 0, char: 'bolt' }], t).id, b = sb.step(s, '', {}, [{ t: 'pick', team: 1, char: 'sona' }], t).id;
  const flip = ([x, y, w, h, ...o]) => [g.W - x - w, y, w, h, ...o.map(v => v === 'e' ? 'w' : v === 'w' ? 'e' : v)], close = (p, q) => p.length === q.length && p.every((v, i) => v === q[i] || Math.abs(v - q[i]) <= 2), same = (L, n) => { for (const r of L) assert(L.some(q => close(q, flip(r))), `운동장의 ${n}이 좌우가 다름 ${r}`); };
  const hit = (x, y) => g.walls.some(r => x > r[0] && x < r[0] + r[2] && y > r[1] && y < r[1] + r[3]); for (let y = 7; y < g.H; y += 13) for (let x = 7; x < g.W / 2; x += 13) if (hit(x, y) !== hit(g.W - x, y)) assert(hit(x + 2, y) !== hit(x - 2, y) || hit(g.W - x + 2, y) !== hit(g.W - x - 2, y) || hit(x, y + 2) !== hit(x, y - 2), '운동장의 벽이 좌우가 다름 ' + [x, y]);
  same(g.plats, '단'); same(g.doors, '셔터'); same(g.brk, '뚫리는 벽'); same(g.fall, '무너지는 다리'); same(g.sites.map(o => [o.x, o.y, o.w, o.h]), '거점'); for (const L of [g.ball, g.gourd, g.hold, [g.atk], [g.def]]) same(L.map(([x, y]) => [x, y, 0, 0]), '자리');
  sb.step(s, '', K, [{ t: 'start', map: 'yard' }], t); s.map = 'yard'; sb.yardStart(s, g); s.ph = 'live'; s.end = 1e12; s.lv = null; const p = s.pl[a], q = s.pl[b], [L0, L1, L2] = g.ball;
  const put = (o, x, y) => { Object.assign(o, { x, y, ox: x, oy: y, z: 0, gz: 0, fx: null, mb: null, tr: null, hp: 100, al: true }); }, go = (evs = [], ms = 50) => { sb.step(s, b, { x: q.x, y: q.y, z: q.z }, [], t += ms); return sb.step(s, a, { x: p.x, y: p.y, z: p.z }, evs, t); };
  put(p, ...g.atk); put(q, ...g.def); assert.strictEqual(go().bl.join(), '1,1,0,0'); assert(sb.inWall(s, L1[0], L1[1], 14) && !sb.clear(s, L1[0] - 90, L1[1], L1[0] + 90, L1[1], 40, 40), '공이 안 막음');
  go([{ t: 'ball' }]); assert(!s.bl.at, '멀리서 밀림'); put(p, L1[0] - 80, L1[1]); put(q, L2[0], L2[1] + 5); let r = go([{ t: 'ball' }]); assert(s.bl.to === 2 && r.bl[2] === 900, '안 밀림'); assert(!sb.inWall(s, L1[0], L1[1], 14), '구르는 동안에도 막음'); for (let i = 0; i < 19; i++) go();
  assert(s.bl.i === 2 && !s.bl.at && sb.inWall(s, L2[0], L2[1], 14) && !sb.inWall(s, L1[0], L1[1], 14), '공이 안 옮겨짐'); assert(!sb.inWall(s, q.x, q.y, 14) && q.hp === 100, '공에 끼거나 다침 ' + [q.x, q.y, q.hp]);
  put(p, L2[0] - 80, L2[1]); go([{ t: 'ball' }], 3000); assert(!s.bl.at, '끝을 넘어 밀림'); put(p, L2[0] + 80, L2[1]); go([{ t: 'ball' }]); assert.strictEqual(s.bl.to, 1); const ms = go().bl[2]; sb.step(s, '', K, [{ t: 'pause' }], t); go([], 4000); sb.step(s, '', K, [{ t: 'pause' }], t); assert(Math.abs(go().bl[2] - ms) < 200, '멈춘 동안 공이 굴러감'); for (let i = 0; i < 20; i++) go(); go([{ t: 'ball' }]); assert(!s.bl.at, '바로 다시 밀림');
  for (const i of [0, 1, 2]) for (const st of g.sites) for (const side of ['atk', 'def']) { const f = sb.field({ map: 'yard', bl: { i, at: 0 } }, Math.floor((st.x + 20) / 30), Math.floor((st.y + 20) / 30)); assert(f.d[Math.floor(g[side][0] / 30) + Math.floor(g[side][1] / 30) * f.W] < 1e9, `공 ${i}: ${side}에서 ${st.n}까지 못 감`); }
  const [gx, gy] = g.gourd[0], shoot = (z2 = 84) => sb.gourdShot(s, gx + 200, gy, 40, gx, gy, z2, t); shoot(30); assert.strictEqual(s.gd[0], 3, '빗나간 총알에 금이 감'); shoot(); shoot(); assert(s.gd[0] === 1 && !s.sm.length); shoot(); shoot(); assert(s.gd[0] === 0 && s.sm.length === 1 && s.sm[0].team === null, '박이 한 번만 터져야 함'); assert.strictEqual(go().gd.join(), '0,3,3'); go([], 7100); assert(!s.sm.length, '색종이가 안 걷힘');
  { // 중력 역전: 담 넷과 공이 떠올라 길이 열리고, 내려올 때 밑에 있던 사람은 다치지 않고 비켜난다
    assert(!s.gv, '튜토리얼에서는 없다'); s.calm = 0; sb.yardStart(s, g); s.calm = 1; const mid = b => [b[0] + b[2] / 2, b[1] + b[3] / 2], shut = () => g.brk.filter(b => sb.inWall(s, ...mid(b), 14)).length; const till = () => { const end = s.gv.at; while (t < end) go([], Math.min(500, end - t)); }; go(); assert(!s.gv.on && s.gv.at === t + sb.GV_FIRST && shut() === 4);
    put(q, ...g.def); till(); assert(s.gv.on && shut() === 0 && !sb.inWall(s, L1[0], L1[1], 14), '담과 공이 안 떠오름'); put(p, L1[0] - 80, L1[1]); go([{ t: 'ball' }]); assert(!s.bl.at, '떠오른 공이 밀림');
    { const b = g.brk[1], y = mid(b)[1]; put(p, b[0] - 40, y); for (let x = p.x; x < b[0] + b[2] + 40; x += 10) { const r = sb.step(s, a, { x, y, z: 66, a: 0, sp: sb.tok(s, p) }, [], t += 50); assert(!r.fix && p.x === x && (p.z === 66 || x === b[0] - 40), '떠오른 담 밑을 못 지나감 ' + x); } } put(p, ...mid(g.brk[0])); put(q, ...L1); till(); assert(!s.gv.on && shut() === 4 && p.hp === 100 && q.hp === 100); assert(!sb.inWall(s, p.x, p.y, 14) && !sb.inWall(s, q.x, q.y, 14), '내려온 담이나 공에 낌'); assert.strictEqual(s.gv.at - t, sb.GV_GAP - sb.GV_ON);
    for (const b of g.brk) for (const [dx, dy] of [[0, 0], [-1, -1], [1, 1], [1, -1]]) { put(p, b[0] + b[2] / 2 * (1 + dx * .98), b[1] + b[3] / 2 * (1 + dy * .98)); s.gv.on = 1; s.gv.at = t; go(); assert(!sb.inWall(s, p.x, p.y, 13), '담에 낌 ' + [p.x, p.y]); } s.gv = null; }
  for (const c of ['BALL_MS', 'GOURD_H']) assert.strictEqual(+html.match(new RegExp(c + ' = (\\d+)'))[1], sb[c], '서버와 화면의 값이 다름: ' + c); console.log('운동장 점검 통과');
}
{ // 설산의 헤븐: 수비 봇이 계단으로 올라가 지키고, 거점을 내려다보며, 난간은 넘어 뛰어내릴 수만 있다
  use(MAPS); const g = MAPS.summit, K = { key: sb.ADMIN_KEY }, s = sb.newRoom(); let t = 1000;
  for (const side of ['atk', 'def']) for (const [x, y] of g.hold) { const f = sb.field({ map: 'summit' }, Math.floor(x / 30), Math.floor(y / 30)); assert(f.d[Math.floor(g[side][0] / 30) + Math.floor(g[side][1] / 30) * f.W] < 1e9, side + '에서 헤븐까지 길이 없음'); }
  sb.step(s, '', K, [{ t: 'bot', team: 0 }, ...Array(5).fill({ t: 'bot', team: 1 }), { t: 'start', map: 'summit' }], t);
  const atk = Object.values(s.pl).find(p => p.t === 0), up = new Set(), last = new Map();
  const swap = Object.values(s.pl).some(p => p.c === 'zero' || p.c === 'spindle' || p.c === 'ieum'); // 제로의 C는 두 사람의 자리를 바꾸고 이음의 문은 바로 건너편으로 보내고 스핀들의 짚라인은 한 번에 끌어다 줘서, 층도 한 번에 바뀐다
  for (let n = 0; n < 600; n++) { sb.step(s, '', K, [], t += 100); if (s.ph !== 'live') continue; atk.root = 1e9;
    for (const p of Object.values(s.pl)) { if (p.t !== 1) continue; if (last.has(p)) assert((p.z || 0) - last.get(p) <= 12 || swap, '봇이 2층 벽을 뚫고 오름 ' + [p.x, p.y, p.z, last.get(p)]); last.set(p, p.z || 0); if (g.hold.some(h => Math.hypot(h[0] - p.x, h[1] - p.y) < 45) && p.z === 48) up.add(p); } }
  assert.strictEqual(up.size, 2, '헤븐마다 봇이 한 명씩 올라가야 함: ' + up.size);
  g.sites.forEach((st, i) => { const [hx, hy] = g.hold[i]; let see = 0, all = 0; // 헤븐에서 거점 바닥이 넓게 보인다 (엄폐물 뒤는 안 보임)
    for (let x = st.x + 15; x < st.x + st.w; x += 20) for (let y = st.y + 15; y < st.y + st.h; y += 20) { if (sb.inWall(s, x, y, 14)) continue; all++; if ([-120, -60, 0, 60, 120].some(o => { const px = i ? hx : hx + o, py = i ? hy + o : hy; return sb.clear(s, px, py, x, y, 78, 30); })) see++; }
    assert(see / all > 0.7, `헤븐에서 거점 ${st.n}가 ${see}/${all}만 보임`); });
  const v = t => ({ mt: t }), rail = g.plats.find(p => p[4] === 62), cx = rail[0] + 300, top = rail[1] - 16, mid = rail[1] + rail[3] / 2, low = rail[1] + rail[3] + 16;
  let q = { x: cx, y: top, gz: 48, gzT: 1000, ...v(1000) }; assert(sb.moveOk(s, q, cx, mid, 1200) && (q.y = mid) && sb.moveOk(s, q, cx, low, 1400), '난간을 넘어 뛰어내리기');
  q = { x: cx, y: low, ...v(1000) }; assert(!sb.moveOk(s, q, cx, top, 1300), '거점에서 헤븐으로 바로는 못 오름');
  console.log('헤븐 점검 통과');
}

{ // 방직소: 진짜 2층(밑으로 지나다니는 바닥)과 로프
  use(MAPS); const g = MAPS.mill, K = { key: sb.ADMIN_KEY }, s = sb.newRoom(); let t = 1000; s.map = 'mill';
  const [dx, dy] = [1100 * 1.3, 385 * 1.3]; // 직조동 한가운데: 1층과 2층이 겹친 자리
  assert.deepStrictEqual([g.floor(dx, dy, 0), g.floor(dx, dy, 76), g.floor(dx, dy, 90)], [0, 76, 76], '같은 자리에 바닥이 둘');
  assert(!sb.clear(s, dx, dy, dx + 60, dy, 30, 106) && sb.clear(s, dx, dy, dx + 60, dy, 106, 106) && sb.clear(s, dx, dy, dx + 60, dy, 30, 30), '2층 바닥은 총알과 시야를 막음');
  assert(!sb.moveOk(s, { x: dx, y: dy, z: 76, gz: 76, gzT: t, mt: t }, dx + 5, dy, t + 100, 40), '2층 바닥을 뚫고 떨어질 수 없음');
  assert(!sb.moveOk(s, { x: dx, y: dy, z: 0, gz: 0, gzT: t, mt: t }, dx + 5, dy, t + 100, 76) || g.floor(dx + 5, dy, 24) === 0, '1층에서 2층으로 솟을 수 없음');
  for (const [i, r] of g.ropes.entries()) { if (r.drop) continue;
    for (let k = 0; k <= r.len; k += 4) { const [x, y, z] = g.ropeAt(r, k); assert(!g.walls.some(w => hit(x, y, w)), `로프 ${i}가 벽을 지나감`); if (r.zip && z > 95) assert(!g.at(z).some(b => hit(x, y, b)), `로프 ${i}가 난간에 걸림`); }
    for (const dir of [1, -1]) { const [x, y, z] = g.ropeAt(r, dir > 0 ? 0 : r.len), p = { x, y, z, gz: z, gzT: t, mt: t }; for (let k = 0; k <= r.len + 8; k += r.v * .05) { const q = g.ropeAt(r, dir > 0 ? k : r.len - k).map(Math.round); assert(sb.moveOk(s, p, q[0], q[1], t += 50, q[2]), `로프 ${i}를 타다가 되돌려짐 ` + q); [p.x, p.y, p.z] = q; } assert(Math.abs(p.gz - g.ropeAt(r, dir > 0 ? r.len : 0)[2]) < 12, '로프 끝의 높이'); } }
  const A = { t: 0, x: dx, y: dy, al: true, hp: 100 }; s.pl = { a: { ...A, t: 1 }, b: { ...A, z: 76, hp: 100 }, c: { ...A, z: 0, hp: 100 } }; sb.explode(s, dx, dy, 100, 50, s.pl.a, 1, t, 0); assert.deepStrictEqual([s.pl.b.hp, s.pl.c.hp], [100, 50], '1층의 폭발은 2층에 닿지 않음');
  const r = sb.newRoom(), up = new Set(); let rode = 0; sb.step(r, '', K, [...Array(5).fill({ t: 'bot', team: 0 }), ...Array(5).fill({ t: 'bot', team: 1 }), { t: 'start', map: 'mill' }], t = 1000);
  for (let n = 0; n < 9000 && !(up.size === 2 && rode); n++) { sb.step(r, '', K, [], t += 100); if (r.ph === 'live') for (const p of Object.values(r.pl)) if (p.al) { if (p.rp && !g.ropes[p.rp.i].drop) rode++; g.hold.forEach((h, i) => { if (Math.hypot(h[0] - p.x, h[1] - p.y) < 60 && p.z === 76) up.add(i); }); } }
  assert(up.size === 2 && rode, '봇이 헤븐에 오르고 로프를 타야 함');
  console.log('2층과 로프 점검 통과');
}

{ // 항구의 셔터 문과 점프 패드
  use(MAPS); const r = sb.newRoom(); let tt = 1000; const g = MAPS.harbor;
  const pk = (team, char) => sb.step(r, '', {}, [{ t: 'pick', team, char }], tt).id, u = pk(0, 'bolt'), v = pk(1, 'lumi');
  const at = (i, x, y, evs) => { const P = r.pl[i]; if (x != null) { P.x = x; P.y = y; P.mb = null; } return sb.step(r, i, { x: P.x, y: P.y, a: 0, sp: sb.tok(r, P), q: 0 }, evs || [], tt += 100); };
  sb.step(r, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map: 'harbor' }], tt);
  while (r.ph !== 'live') { tt += 500; at(u); at(v); }
  const U = r.pl[u], d = g.doors[1], cx = d[0] + d[2] / 2, cy = d[1] + d[3] / 2;
  assert.strictEqual(String(at(u).dw), '0,0,0', '라운드 시작엔 다 열림');
  at(u, cx, cy, [{ t: 'door', i: 1 }]); assert.strictEqual(r.dw[1], 0, '문 안에 서 있으면 안 닫힘');
  at(u, cx - 60, cy); tt += 1300; at(u, null, null, [{ t: 'door', i: 1 }]); assert.strictEqual(r.dw[1], 1, '닫힘');
  assert(sb.inWall(r, cx, cy, 5) && !sb.clear(r, cx - 60, cy, cx + 60, cy), '닫힌 문은 사람과 총알을 막음');
  const before = U.x; at(u, null, null, []); const o = sb.step(r, u, { x: cx + 40, y: cy, a: 0, sp: sb.tok(r, U), q: 0 }, [], tt += 100); assert(o.fix && U.x === before, '닫힌 문을 못 지나감');
  at(u, cx - 600, cy, [{ t: 'door', i: 1 }]); assert.strictEqual(r.dw[1], 1, '멀리서는 못 엶');
  const B = { x: cx - 40, y: cy, t: 1, al: true }; for (let k = 0; k < 20 && r.dw[1]; k++) sb.botMove(r, B, cx + 200, cy, 20, tt += 1500); assert.strictEqual(r.dw[1], 0, '봇은 닫힌 문을 열고 지나감');
  const [jx, jy, ja] = g.jp[0]; at(u, jx, jy); assert(U.hop > tt, '점프 패드는 높이 검사를 잠깐 풂'); U.hop = 0; U.jpT = 0; at(u, jx - 110, jy); assert(U.hop > tt, '두 보고 사이에 패드를 밟아도 풂');
  const lx = jx + Math.cos(ja) * 231, ly = jy + Math.sin(ja) * 231; assert(g.floor(lx, ly) === 48, '패드로 날아간 곳은 컨테이너 더미 위');
  for (const [id, m] of Object.entries(MAPS)) { // 맵마다: 문은 빈 길 위에, 패드는 빈 땅에, 패드로 날아간 곳은 2층 위
    assert(m.doors && m.doors.length >= 2 && m.jp && m.jp.length, id + ' 장치 없음');
    for (const d of m.doors) assert(!m.walls.some(w => d[0] < w[0] + w[2] && d[0] + d[2] > w[0] && d[1] < w[1] + w[3] && d[1] + d[3] > w[1]) && m.top(d[0] + d[2] / 2, d[1] + d[3] / 2) === 0, id + ' 문이 벽과 겹침');
    for (const [x, y, a] of m.jp) { assert(!m.walls.some(w => x > w[0] - 40 && x < w[0] + w[2] + 40 && y > w[1] - 40 && y < w[1] + w[3] + 40) && m.top(x, y) === 0, id + ' 패드가 벽 옆'); assert.strictEqual(m.floor(x + Math.cos(a) * 231, y + Math.sin(a) * 231), 48, id + ' 패드 착지'); }
  }
  console.log('셔터 문, 점프 패드 점검 통과');
}

// 브라우저의 실제 발사 함수로 연사, 점사, 산탄의 방향을 확인한다.
{ // 총알 빛줄기의 시작점: 내 총과 관전하는 사람의 총은 손에 든 총구, 남은 모형의 총구, 안 보이는 사람은 서버가 준 자리
  const flash = { getWorldPosition: () => ({ x: 12, y: 27, z: 3, toArray: () => [12, 27, 3] }) }, ctx = vm.createContext({ Math, eyeId: null, MUZ: 0, heldMuzzle: () => ({ toArray: () => ['held'] }), models: new Map([['b', { visible: true, userData: { flash } }], ['c', { visible: false, userData: { flash } }]]) });
  vm.runInContext(html.slice(html.indexOf('function muzzleAt('), html.indexOf('function drawShot(')), ctx);
  const from = (f, key = 'rifle') => [...ctx.muzzleAt({ v: ['shot', 0, 0, 100, 0], ...f }, 24, key)];
  assert.deepStrictEqual(from({ own: 1 }), ['held']); assert.deepStrictEqual(from({ by: 'b' }), [12, 27, 3]); assert.deepStrictEqual(from({ by: 'c' }), [0, 24, 0]); assert.deepStrictEqual(from({ own: 1 }, null), [0, 24, 0]);
  assert.deepStrictEqual(from({ by: 'b', v: ['shot', 900, 0, 0, 0] }), [900, 24, 0]); ctx.eyeId = 'b'; assert.deepStrictEqual(from({ by: 'b' }), ['held']); console.log('총알 시작점 점검 통과');
}
{
  const shots = [], noop = () => {};
  const ctx = vm.createContext({
    performance, gunSound: noop, send: noop, steady: () => false, aiming: () => false,
    inZone: () => false, orbOpen: () => false, gateRay: () => null, prismAt: () => 1e9, prStop: () => 1e9, iceHeld: () => false, edgeOn: () => false, midair: () => false, hanging: () => false, aloft: () => false, pushCut: () => Infinity, truceStop: () => Infinity, truceSafe: () => false, idle2: () => false, wrapOn: () => false, bowing: () => false, floatUp: () => false, scatOn: () => false, barriers: () => [], WALLS: [], BOXES: null, iceAt: () => Infinity, domeCut: () => Infinity, others: [], models: new Map(), S: {}, fx: [], shotN: 0, insT: 0,
    M: { floor: () => 0, plats: [] }, mapHit: () => Infinity, eye: () => 30,
    me: { x: 0, y: 0, pvx: 0, pvy: 0, still: 32, gnd: true, heat: 8, burst: 4 },
    targets: () => ctx.others, hitDecoy: id => id === 'dx-1' && ctx.send({ t: 'dhit' }) !== 0, LAB: false, yaw: 0.31, pitch: 0.12, Math: Object.assign(Object.create(Math), {
      random: () => 0.9, tan: angle => { shots.push(angle); return Math.tan(angle); }
    })
  });
  vm.runInContext(html.match(/^function soilEnd[\s\S]*?^}/m)[0], ctx); // 꺼진 땅에서 총알이 멈추는 거리
  { ctx.M.hole = [300, 0, 100, 80]; const f = (z, s, x = 0) => { ctx.eye = () => z; ctx.me.x = x; return Math.round(ctx.soilEnd(1, 0, s)); }; assert.deepEqual([f(30, -.1), f(30, -.3), f(30, -.05), f(-50, 0, 300), f(-50, .6, 300)], [400, 100, 600, 100, 1e9], '구덩이 위, 앞, 너머, 안, 안에서 위로'); ctx.M.hole = null; ctx.eye = () => 30; ctx.me.x = 0; }
  const drift = {}; // 총마다 12발 뒤의 [좌우, 위]
  const weapons = vm.runInContext(html.slice(html.indexOf('const WEAPONS ='), html.indexOf('// 방탄복:')) + 'WEAPONS', ctx);
  vm.runInContext(html.slice(html.indexOf('const RECOIL ='), html.indexOf('function armor()')), ctx);
  for (const [key, wp] of Object.entries(weapons)) {
    ctx.me.w = key;
    shots.length = ctx.fx.length = 0;
    for (const still of [true, false]) { // still: 거치처럼 반동이 없는 스킬을 쓰는 중
      ctx.steady = () => still;
      Object.assign(ctx, { yaw: 0.31, pitch: 0.12 }); ctx.me.burst = 0;
      for (let i = 0; i < 12; i++) {
        const { yaw, pitch } = ctx;
        shots.length = ctx.fx.length = 0; ctx.shoot();
        assert.equal(shots.length, wp.n);
        if (wp.n > 1) { // 산탄총은 멈춰도 원 안에서 퍼진다. 알마다 자리가 다르다
          const off = ctx.fx.map(({ v }, j) => Math.hypot(Math.atan2(v[4], v[3]) - yaw, shots[j] - pitch));
          assert(off.every(o => o < wp.spread + 0.003) && Math.max(...off) > wp.spread * 0.8 && new Set(shots).size === wp.n, key + ' 산탄 퍼짐'); continue;
        }
        assert(shots.every(angle => angle === pitch)); // 탄은 지금 조준점으로 정확히 간다
        for (const { v } of ctx.fx) {
          assert.equal(v[3], Math.round(wp.range * Math.cos(yaw)));
          assert.equal(v[4], Math.round(wp.range * Math.sin(yaw)));
          assert.equal(v[6], +(30 + wp.range * Math.tan(pitch)).toFixed(1)); // 탄흔과 궤적의 높이도 조준한 그대로
        }
      }
      if (still) assert.deepEqual([ctx.yaw, ctx.pitch], [0.31, 0.12]);
      else assert(ctx.pitch > 0.2, key + ' 반동'); // 모든 총이 쏠수록 위로 튄다
    }
    drift[key] = [ctx.yaw, ctx.pitch].map(v => v.toFixed(4)).join();
  }
  for (const w of ['smg', 'shotgun', 'rifle', 'lmg', 'sniper']) assert.notEqual(drift[w], drift[w + 'b'], w + ' 짝끼리 반동이 달라야 한다');
  ctx.me.w = 'pistol'; ctx.pitch = 0.12;
  for (const [gnd, pvx] of [[true, 80], [false, 0]]) {
    Object.assign(ctx.me, { gnd, pvx, mov: !!pvx });
    const { pitch } = ctx;
    ctx.shoot();
    assert.notEqual(shots.at(-1), pitch);
  }
  for (const key of Object.keys(weapons)) for (const [run, gnd] of [[true, true], [false, true], [true, false]]) { // 스핀들 프리러닝: 땅에서 달릴 때만 정확하다
    Object.assign(ctx.me, { w: key, gnd, pvx: 195, mov: true, run: true }); ctx.S.kit = { run, buffs: [] }; ctx.pitch = 0.12;
    shots.length = 0; ctx.shoot();
    if (weapons[key].n > 1) assert.equal(Math.max(...shots) - 0.12 <= weapons[key].spread, run && gnd, key + ' 움직이면 더 퍼진다'); else assert.equal(shots.every(angle => angle === 0.12), run && gnd, `${key} 프리러닝 ${run}, 땅 ${gnd}`);
  }
  delete ctx.S.kit; ctx.me.run = false;
  // 위에서 내려다보거나 아래에서 올려다봐도 조준점이 놓인 부위에 맞는다 (높이를 둘레에서 재면 머리가 빗나간다)
  for (const f of ['function rayCircle(', 'function rayPlat(']) vm.runInContext(html.slice(html.indexOf(f), html.indexOf('\n}', html.indexOf(f)) + 2), ctx);
  const sent = [];
  Object.assign(ctx, { yaw: 0, steady: () => true, hitSound: noop, send: e => sent.push(e), S: { my: { t: 0 } } });
  Object.assign(ctx.me, { w: 'rifle', gnd: true, pvx: 0, mov: false });
  ctx.eye = () => 130; // 아래층 사람까지 내려다볼 수 있게 땅에서 100 높이에 서서 쏜다
  for (const z of [-76, -40, 0, 40, 76]) for (const x of [80, 200, 400]) for (const cz of [0, 1]) for (const [h, part] of [[4, 'legs'], [16, 'body'], [cz ? 25 : 30, 'body'], [cz ? 32 : 36, 'head'], [cz ? 35 : 39, 'head'], [45, undefined]]) {
    ctx.others = [['e', { t: 1, x, y: 0, z: z + 100, cz }]];
    ctx.pitch = Math.atan2(z + h - 30, x);
    sent.length = 0; ctx.shoot();
    assert.equal(sent.find(e => e.t === 'hit')?.part, part, `높이 차 ${z}, 거리 ${x}, 앉음 ${cz}, 조준 ${h}`);
  }
  ctx.eye = () => 30;
  // 머리 옆 빈 곳은 빗나가고, 어깨는 몸통이다. 보이는 모형이 있으면 머리 판정은 그 머리를 따라간다
  const aim = (side, h) => { ctx.yaw = Math.atan2(side, 200); ctx.pitch = Math.atan2(h - 30, Math.hypot(200, side)); sent.length = 0; ctx.shoot(); return sent.find(e => e.t === 'hit')?.part; };
  ctx.others = [['e', { t: 1, x: 200, y: 0, z: 0, cz: 0 }]];
  assert.equal(aim(0, 36), 'head'); assert.equal(aim(3, 36), 'head'); assert.equal(aim(6, 36), undefined); assert.equal(aim(6, 28), 'body'); assert.equal(aim(11, 20), undefined, '몸 옆을 스친 탄은 맞지 않는다');
  ctx.models.set('e', { visible: true, userData: { ub: { matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 200, 12, 5, 1] } } } }); // 상체가 12로 내려앉고 옆으로 5 옮긴 모형: 머리는 29
  assert.equal(aim(5, 29), 'head'); assert.equal(aim(0, 36), undefined); ctx.models.clear();
  // 구조물과 설치물은 탄을 막는다
  const wallOff = (key, v) => { const o = ctx.M[key]; ctx.M[key] = v; const out = aim(0, 20); ctx.M[key] = o; return out; };
  assert.equal(aim(0, 20), 'body'); assert.equal(wallOff('plats', [[100, -40, 60, 80, 48]]), undefined, '단'); assert.equal(wallOff('plats', [[100, -40, 60, 80, 48, 'w']]), undefined, '계단');
  assert.equal(wallOff('plats', [[100, -40, 3, 80, 48]]), undefined, '얇은 단'); assert.equal(wallOff('plats', [[100, -40, 60, 80, 10]]), 'body', '낮은 단 위로는 지나간다');
  ctx.mapHit = () => 120; assert.equal(aim(0, 20), undefined, '보이는 구조물'); ctx.mapHit = () => Infinity;
  ctx.S.ob = [['o', 'sensor', 100, 0, 1, 0, 0, '', 0]]; assert.equal(aim(0, 20), undefined, '적의 설치물이 막는다'); assert(sent.some(e => e.t === 'ohit')); assert.equal(aim(0, 36), 'head', '설치물 위로 넘어간 탄'); assert(!sent.some(e => e.t === 'ohit'));
  ctx.S.ob[0][4] = 0; assert.equal(aim(0, 20), 'body', '우리 편 설치물은 지나간다'); delete ctx.S.ob;
  ctx.others = [['dx-1', { t: 1, x: 200, y: 0, z: 0 }], ['e', { t: 1, x: 300, y: 0, z: 0, cz: 0 }]]; assert.equal(aim(0, 20), undefined, '분신이 탄을 막고'); assert(sent.some(e => e.t === 'dhit'), '사라진다');
  console.log('높낮이가 다른 곳에서 조준한 부위 점검 통과');
  { // 멈추기: 키를 놓으면 잠깐 밀리고, 반대 키로 브레이크를 걸면 더 빨리 정확해진다. 느린 기기(0.05초)에서도 정확한 순간을 건너뛰지 않는다
    const i = html.indexOf('const walkVel'), walkVel = vm.runInNewContext(html.slice(i + 16, html.indexOf(';\n', i)));
    const until = (tx, dt) => { let v = [130, 0], t = 0; while (Math.hypot(...v) >= 32) { v = walkVel(...v, tx, 0, dt); t += dt; assert(t < 0.5, '정확해지는 순간이 없음'); } return t; };
    for (const dt of [1 / 144, 1 / 60, 1 / 30, 0.05]) { const off = until(0, dt), brake = until(-130, dt); assert(off > 0.1 && off < 0.21 && brake < off * 0.7, `멈추는 시간 ${dt}: ${off}, ${brake}`); }
    assert.deepEqual([...walkVel(0, 0, 130, 0, 0.2)], [130, 0]); assert(walkVel(130, 0, 52, 0, 0.05)[0] > 90, '뛰다가 앉아도 바로 서지 않는다');
  }
  console.log('정지 사격 및 이동·공중 탄 퍼짐 점검 통과');
}

{
  const sizes = [];
  const ctx = vm.createContext({
    innerWidth: 1366, innerHeight: 768, devicePixelRatio: 2,
    camera: { updateProjectionMatrix() {} }, hud: {},
    renderer: { domElement: { parentNode: { id: '' } }, setDrawingBufferSize: (...args) => sizes.push(args) }
  });
  assert(!html.includes('ogfx'));
  assert(!html.includes('adaptResolution('));
  const start = html.indexOf('function resize()');
  vm.runInContext(html.match(/const STAND = \{[^}]*\}/)[0] + ';' + html.match(/function fitView\(\).*/)[0], ctx);
  vm.runInContext(html.slice(start, html.indexOf("addEventListener('resize'",start)), ctx);
  for (const [w,h] of [[1366,768],[1600,900],[800,600]]) {
    ctx.innerWidth = w; ctx.innerHeight = h;
    ctx.resize();
    assert.deepEqual(sizes.at(-1), [w,h,1]);
    assert.deepEqual([ctx.hud.width,ctx.hud.height], [w,h]);
    assert.equal(ctx.camera.aspect,w/h);
  }
  ctx.renderer.domElement.parentNode.id = 'gunView'; ctx.resize(); // 무기고에서는 총 그림 크기로만 그린다
  assert.deepEqual(sizes.at(-1), [960,420,1]); assert.equal(ctx.camera.aspect, 800/600);
  assert(html.includes('look.k, STAND, matchMedia'), '무기고의 큰 총은 2D 캔버스로 옮기지 않고 바로 그린다');
  console.log('그래픽 메뉴 제거 및 3D 화면·HUD 해상도 유지 점검 통과');
}
{ // 매 장면 만드는 효과가 재질을 새로 만들거나 버리면 셰이더를 다시 컴파일해서 프레임이 크게 떨어진다
  const vm2 = require('vm'), ctx = vm2.createContext({ THREE: { MeshBasicMaterial: class { constructor(o) { Object.assign(this, o); this.color = { set: c => (this.c = c) }; } }, Mesh: class { constructor() { this.position = this.rotation = this.scale = { set() {} }; this.children = []; } }, DoubleSide: 2 } });
  const s0 = html.indexOf('const POOL = {}'); vm2.runInContext(html.slice(s0, html.indexOf('\n', html.indexOf('const addM', s0))).replace(/const /g, 'var '), ctx);
  const a = vm2.runInContext('[addM(1, null, "#fff", .5), addM(1, null, "#f00", .2)]', ctx); vm2.runInContext('for (const k in poolN) poolN[k] = 0', ctx);
  const b = vm2.runInContext('addM(1, null, "#0f0", .3)', ctx);
  assert(b.material === a[0].material && a[0].material !== a[1].material && b.material.opacity === 0.3);
  assert(b === a[0], '물체도 돌려 쓴다');
  const f0 = html.indexOf('function frame()'), fr = html.slice(f0, html.indexOf('renderer.render(scene, camera)', f0));
  assert(!/material\.dispose\(\)|Mat\.clone\(\)\)[^)]|new THREE\.Mesh\w*Material/.test(fr.replace(/pooled\([^;]*?\)\)/g, "")), 'frame()가 매 장면 재질을 만들거나 버림');
  console.log('효과 재질 돌려 쓰기 점검 통과');
}
{ // 스킬 효과 표: 캐릭터마다 빛깔과 입자 모양이 있고, 코드가 부르는 모양과 바닥 무늬가 모두 있어야 한다
  const pick = (from, to) => html.slice(html.indexOf(from), html.indexOf(to, html.indexOf(from)));
  const shapes = [...pick('const VXK = {', '\n};').matchAll(/^  (\w+): \(/gm)].map(m => m[1]), hue = eval('(' + pick('const HUE = ', ';\n').slice(12) + ')'), zone = eval('(' + pick('const ZONEHUE = ', ';\n').slice(16) + ')'), floor = eval('(' + pick('const FLRK = ', ';\n').slice(13) + ')');
  assert.equal(shapes.length, 16);
  const chars = [...pick('const CHARS = {', '\n};').matchAll(/^  (\w+): \{ name/gm)].map(m => m[1]); assert.equal(chars.length, 61);
  for (const c of chars) assert(hue[c] && hue[c].length === 4 && shapes.includes(hue[c][3]), c + ' 빛깔');
  for (const m of html.matchAll(/\bemit\('(\w+)'/g)) assert(shapes.includes(m[1]), '없는 입자 모양 ' + m[1]);
  for (const m of html.matchAll(/\bdisc\('(\w+)'/g)) assert(m[1] in floor, '없는 바닥 무늬 ' + m[1]);
  for (const k of ['burn', 'heal', 'slow', 'ice', 'ward', 'grav']) assert(k in zone && k in floor, '장판 ' + k);
  assert(!/classic\(\)/.test(pick('function emit(', '\n}')), '입자는 어떤 그래픽 설정에서도 나와야 한다');
  const free = JSON.parse(pick('const FREE_CHARS = ', ', CHAR_COST').slice(19).replace(/'/g, '"')); assert.equal(free.length, 10);
  assert.deepEqual(free, Object.keys(sb.CD_OK).slice(0, 10), '겹칠 때 서버가 주는 캐릭터는 모두 기본 캐릭터여야 한다(한 팀 5명)');
  console.log('스킬 효과 표 점검 통과');
}

// 실제 서버가 보내는 방벽 목록으로 시야가 닫히고 열리는 시점을 검사한다.
{
  const view = vm.createContext({ M: {} });
  vm.runInContext(html.slice(html.indexOf('function rayRect('),html.indexOf('function rayCircle(')),view);
  const from={x:240,y:600}, to={x:360,y:600};
  const wall=[291,535,18,130];
  assert(view.behindBarrier(to,from,[wall]));
  assert(!view.behindBarrier(from,{x:280,y:600},[wall]));
  assert(!view.behindBarrier(from,{x:360,y:800},[wall]));
  assert(view.behindBarrier({x:300,y:500},{x:300,y:700},[wall]));
  for (const seconds of [5,6,8]) {
    const room=sb.newRoom();
    const id=sb.step(room,'',{},[{t:'pick',team:0,char:'gard'}],1000).id;
    const other=sb.step(room,'',{},[{t:'pick',team:1,char:'bolt'}],1000).id;
    sb.step(room,'',{key:sb.ADMIN_KEY},[{t:'start',map:'depot'}],1000);
    function update(now,events=[]) {
      sb.step(room,other,{},[],now);
      return sb.step(room,id,{},events,now).br;
    }
    for(let now=1500;now<14000;now+=500) update(now);
    const end=14000+seconds*1000;
    assert(view.behindBarrier(from,to,update(14000,[{t:'wall',r:wall,d:seconds}])));
    for(let now=14500;now<end;now+=500) update(now);
    assert(view.behindBarrier(from,to,update(end-1)));
    assert(!view.behindBarrier(from,to,update(end)));
  }
  console.log('방벽 시야 차단 및 5·6·8초 만료 점검 통과');
}

{
  const ctx = vm.createContext({ chromebook: false });
  vm.runInContext(html.slice(html.indexOf('let leanEffects'),html.indexOf('let fpsStart')),ctx);
  const sample = fps => vm.runInContext('trackFrameBudget('+fps+');leanEffects',ctx);
  assert.equal(sample(27),false);
  assert.equal(sample(26),true);
  for(let n=0;n<9;n++) assert.equal(sample(52),true);
  assert.equal(sample(52),false);
  console.log('30 FPS 목표 장식 효과 조절 점검 통과');
}

{ // 던지는 스킬은 벽을 뚫지 않는다: 맵마다 아무 데서나 아무 쪽으로 던져 본다
  const cut = (a, b) => html.slice(html.indexOf(a), html.indexOf(b));
  const make = new Function('M', 'WALLS', 'me', 'solids', 'dist', 'BOXES', cut('function rayRect(', 'function behindBarrier(') + cut('function land(', 'function toss(') + '; return { land, spread };');
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), inside = (p, r) => p.x > r[0] && p.x < r[0] + r[2] && p.y > r[1] && p.y < r[1] + r[3];
  let stopped = 0, flew = 0;
  for (const M of Object.values(MAPS)) {
    const me = { x: 0, y: 0 }, walls = M.walls.concat(M.doors), { land, spread } = make(M, walls, me, () => walls, dist, M.boxes);
    for (let n = 0; n < 3000; n++) {
      me.x = Math.random() * M.W; me.y = Math.random() * M.H;
      if (walls.some(r => sb.inRect(me.x, me.y, 14, r))) continue;
      const a = Math.random() * 7, at = d => ({ x: me.x + Math.cos(a) * d, y: me.y + Math.sin(a) * d }), p = land(at(700));
      assert(!walls.some(r => inside(p, r) || sb.segRect(me.x, me.y, p.x, p.y, [r[0] + 1, r[1] + 1, r[2] - 2, r[3] - 2])), '던진 것이 벽을 지나감');
      if (dist(me, p) < 650) stopped++; else flew++;
      const set = spread([200, 400, 600].map(at)); assert(set.length && set.every((q, i) => set.every((o, j) => i === j || dist(q, o) >= 120)), '막힌 폭발이 한자리에 겹침');
    }
  }
  assert(stopped > 1000 && flew > 100, '막힌 것도, 끝까지 날아간 것도 있어야 함');
  for (const [, body] of html.matchAll(/toss\(p, (.*)/g)) assert(body.startsWith('p =>') || body.startsWith('fn)'), '떨어진 자리(p)를 받아 써야 함: ' + body.slice(0, 60));
  console.log('던지는 스킬 벽 점검 통과');
}

{ // 멀리 있는 캐릭터는 가벼운 모형, 조준경으로 당겨 보거나 가까우면 자세한 모형을 쓴다
  const ctx = vm.createContext({ slowWindows: 0, camera: { fov: 75, position: null } });
  vm.runInContext(html.match(/const detailFor = .*/)[0].replace('const', 'var'), ctx);
  const seen = d => { let r; ctx.detailFor({ position: { distanceTo: () => d }, userData: { lod: v => (r = v) } }); return r; };
  assert.equal(seen(100), 100);
  ctx.camera.fov = 15; assert.equal(seen(500), 100);
  ctx.camera.fov = 75; ctx.slowWindows = 2; assert.equal(seen(100), 200);
  const f0 = html.indexOf('function frame()'), fr = html.slice(f0, html.indexOf('renderer.render(scene, camera)', f0));
  assert(!/bakeParts|bakedModel\(|gunModel\((?!GUNX)/.test(fr) && /if \(!playing\(\) \|\| S\.qk\?\.k === 'dm' && S\.my && !S\.my\.al\) warmModels\(\)/.test(fr), '교전 중에는 모형을 새로 굽지 않는다(난전에서 쓰러져 있는 동안은 굽는다)');
  console.log('캐릭터 모형 거리 조절 점검 통과');
}

{ // 뛰는 사람에게는 어느 팀이든 우리 편이 파랑(1), 상대가 빨강(0). 관전자에게는 팀 색 그대로
  const ctx = vm.createContext({ S: null, inTag: () => false, TEAMN: ['레드', '블루'], cupAt: () => [2, 0] });
  vm.runInContext(html.match(/^const hue = .*/m)[0].replace('const', 'var') + '\n' + html.match(/^const teamCall = .*/m)[0].replace('const', 'var') + '\n' + html.match(/^const sideName = .*/m)[0].replace('const', 'var'), ctx);
  const see = t => [0, 1].map(q => (ctx.S = { my: { t } }, ctx.hue(q) + ctx.sideName(q))).join();
  assert.equal(see(0), '1우리 팀,0상대 팀'); assert.equal(see(1), '0상대 팀,1우리 팀'); assert.equal(see(null), '0레드 팀,1블루 팀');
  ctx.S = { my: { t: 0 }, cup: { now: 1, teams: ['1팀', '2팀', '3팀'] } }; assert.equal(ctx.teamCall(0) + ctx.teamCall(1), '3팀1팀'); // 대회에서는 뛰는 사람에게도 알림 글의 이름
  console.log('편 색 점검 통과');
}

{ // 캐릭터 모두 체형·옷 표에 있어야 모형이 만들어진다
  const table = n => { const a = html.indexOf(`const ${n} = {`); assert(a >= 0, n); return vm.runInNewContext(`(${html.slice(html.indexOf('{', a), html.indexOf('\n};', a) + 2)})`); };
  const ids = Object.keys(table('SUIT')).sort();
  assert.equal(ids.length, 61);
  for (const n of ['SCULPT', 'COSTUME']) assert.deepEqual(Object.keys(table(n)).sort(), ids, n);
  const sheets = vm.runInNewContext(html.match(/^const artSheets = (.*);/m)[1]), order = Object.keys(sb.CD_OK).length, file = /art\\\/\(\[1-9\]\|1\[0-9\]\|2\[0-9\]\|3\[0-9\]\|4\[01\]\)/; // 얼굴 그림: 마지막 캐릭터의 장까지 있고, 서버도 내준다
  assert.equal(sheets.length, order - 23, '얼굴 그림 목록이 모자람'); for (const f of sheets) assert(fs.existsSync(path.join(__dirname, 'public', f)), f); assert(file.test(fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8')), '서버가 얼굴 그림을 안 줌');
  console.log('캐릭터 체형·옷 표 점검 통과');
}

{ // 봇은 캐릭터를 하나씩 맡아 그 캐릭터의 스킬과 필살기를 쓴다
  const K = { key: sb.ADMIN_KEY }, cast = {}, all = Object.keys(sb.CD_OK); let t = 1000;
  assert.deepEqual(Object.keys(sb.BOTSK).sort(), all.slice().sort());
  for (let i = 0; i < all.length; i += 5) { // 5명씩 나눠 모두 한 번씩 경기한다
    const s = sb.newRoom(), bot = team => ({ t: 'bot', team });
    sb.step(s, '', K, [0, 0, 0, 0, 0, 1, 1, 1, 1, 1].map(bot), t);
    for (const team of [0, 1]) assert.strictEqual(new Set(Object.values(s.pl).filter(p => p.t === team).map(p => p.c)).size, 5, '팀 안에서 캐릭터가 겹침');
    Object.values(s.pl).forEach((p, k) => { p.c = all[(i + k) % all.length]; });
    sb.step(s, '', K, [{ t: 'start', map: ['depot', 'cross', 'garden', 'harbor'][i / 5 % 4] }], t);
    for (let n = 0; n < 9000 && s.ph !== 'over'; n++) {
      const u = Object.values(s.pl).map(p => [p, p.u, String(p.sk)]);
      sb.step(s, '', K, [], t += 100);
      for (const [p, u0, sk] of u) if (s.ph === 'live' || s.ph === 'planted') { const c = cast[p.c] = cast[p.c] || [0, 0]; if (String(p.sk) < sk) c[0]++; if (p.u < u0) c[1]++; assert(!p.al || !sb.inWall(s, p.x, p.y, 10), '봇이 벽 속에 있음'); }
    }
  }
  for (const c of all) assert(cast[c] && cast[c][0] + cast[c][1] > 0, c + ' 봇이 스킬을 한 번도 안 씀');
  if (process.env.V) console.log(cast);
  const r = sb.newRoom(); sb.step(r, '', K, [0, 0, 0, 0].map(team => ({ t: 'bot', team })), t); // 사람이 고르면 봇이 비켜 준다
  const want = Object.values(r.pl)[0].c, id = sb.step(r, '', {}, [{ t: 'pick', team: 0, char: want }], t).id;
  assert.strictEqual(r.pl[id].c, want); assert.strictEqual(new Set(Object.values(r.pl).map(p => p.c)).size, 5);
  const q = sb.newRoom(); q.map = 'depot'; q.ph = 'live'; const b = { bot: 1, t: 0, x: 300, y: 700, a: 0, al: true, hp: 100, w: 'pistol', g: 0 };
  q.pl = { b, f: { t: 1, x: 600, y: 700, al: true, hp: 100 } }; q.sm = [{ x: 450, y: 700, r: 90 }];
  sb.botThink(q, 'b', b, 1, 1000); assert(!b.rt, '봇이 연막 너머를 봄');
  console.log('봇 캐릭터와 스킬 점검 통과');
}

{ // 봇이 던지는 스킬도 벽을 뚫지 않는다
  const s = sb.newRoom(); s.ph = 'live'; let n = 0;
  for (const map of Object.keys(MAPS)) for (const c of Object.keys(sb.CD_OK)) for (let i = 0; i < 40; i++) {
    s.map = map; const M = MAPS[map], p = { bot: 1, t: 0, c, x: Math.round(Math.random() * M.W), y: Math.round(Math.random() * M.H), a: Math.random() * 6.3, al: true, hp: 50, w: 'pistol', cq: [] };
    if (sb.inWall(s, p.x, p.y, 14) || M.floor(p.x, p.y) > 0) continue;
    const foe = { t: 1, x: Math.round(p.x + Math.cos(p.a) * 200), y: Math.round(p.y + Math.sin(p.a) * 200), al: true, hp: 100 }, see = sb.clear(s, p.x, p.y, foe.x, foe.y); s.pl = { b: p };
    for (const when of see ? ['foe', 'site'] : ['go', 'site']) for (let k = 0; k < 4; k++) { p.cd = 0; p.sk = [k === 0 ? 9 : 0, k === 1 ? 9 : 0, k === 2 ? 9 : 0]; p.u = k === 3 ? 9 : 0; sb.botCast(s, 'b', p, see ? foe : null, 200, when, 1000); }
    for (const { e } of p.cq) if (e.x != null && !['strike', 'put', 'decoy'].includes(e.t)) { n++; assert(sb.clear(s, p.x, p.y, e.x, e.y), c + ' 봇의 ' + e.t + ' 스킬이 벽을 지나감'); }
  }
  assert(n > 500); console.log('봇 스킬 벽 점검 통과', n);
}

{ // 총 스킨: 뽑기 확률과 중복, 규칙(번호 나르기, 주운 총, 처치 효과, 이긴 경기 보상)
  const g = vm.createContext({ Math }); vm.runInContext(html.slice(html.indexOf('// SKINS-BEGIN'), html.indexOf('// SKINS-END')) + ';Object.assign(globalThis, { TIERS, SKINS, SKIN_GUNS, drawSkin, giftOf, giftSoon, skinTotal, skinLive, takeBack })', g);
  const { TIERS, SKINS, SKIN_GUNS, drawSkin, giftOf, skinTotal } = g, total = skinTotal({}), xm = SKINS.findIndex(s => s.gift) + 1;
  assert.strictEqual(total, SKINS.filter(s => !s.gift && !s.cup && s.t >= 0).reduce((n, s) => n + (s.guns || SKIN_GUNS).length, 0)); assert.strictEqual(skinTotal({ [xm + 'rifle']: 1 }), total + 1);
  { const end = Date.parse(SKINS[xm - 1].gift + 'T23:59:59+09:00'); assert.strictEqual(giftOf(end), xm, '마지막 날 밤까지 받을 수 있다'); assert.notStrictEqual(giftOf(end + 1000), xm, '기간이 지나면 받을 수 없다'); }
  { const k = SKINS.findIndex(s => s.pick) + 1, at = d => Date.parse(d + '+09:00'); assert.strictEqual(giftOf(at('2026-12-26T00:00:00')), k, '붉은 양은 26일 0시부터'); assert(g.giftSoon(SKINS[k - 1], at('2026-12-25T23:59:59')) && !g.giftSoon(SKINS[k - 1], at('2026-12-26T00:00:00')) && !g.giftSoon(SKINS[xm - 1], 0), '시작 전에만 예고'); assert.strictEqual(giftOf(at('2027-01-01T23:59:59')), k); assert.strictEqual(giftOf(at('2027-01-02T00:00:00')), 0);
    const left = vm.runInContext('((bag, giftOf) => { ' + html.match(/^const giftDone = .*?\};/m)[0] + ' return giftLeft(); })', g); assert.strictEqual(left({ own: {} }, () => k), k); assert.strictEqual(left({ own: { [k + 'knife']: 1 } }, () => k), 0, '하나를 받으면 더 받을 수 없다'); assert.strictEqual(left({ own: { [xm + 'knife']: 1 } }, () => xm), xm, '크리스마스는 11종을 다 받을 때까지'); }
  assert.strictEqual(TIERS.reduce((a, t) => a + t.p, 0), 100); assert(TIERS.every((_, t) => SKINS.some(s => s.t === t))); assert.strictEqual(new Set(SKINS.map(s => s.n)).size, SKINS.length);
  const casts = vm.runInContext('{ ' + html.match(/const CAST_ART = \{.*?\};\nCAST_ART\.paradox.*/)[0] + ' CAST_ART }', g), read = f => fs.readFileSync(__dirname + '/public/' + f, 'utf8'), relief = vm.runInContext(read('relief.js') + read('relief16.js') + read('relief8.js') + read('apex.js') + read('paradox.js').match(/^RELIEF\.paradox = .*$/m)[0] + ['graduation', 'zero', 'inverse', 'dusk', 'trident', 'ordohand'].map(n => read(n + '.js').match(RegExp(`^RELIEF\\.${n} = .*$`, 'm'))[0]).join('\n') + ';RELIEF', vm.createContext({})), worlds = read('apexfin.js'), acts = read('finacts.js') + read('acts16.js') + read('acts88.js') + read('acts100.js');
  assert(/mover\?\.\(o, t, st\); o\.scale\.set\(1, 1, 1\)/.test(read('hero8.js')), '유리창(pane)은 둘러볼 때 커지면 안 된다: 창틀 밖으로 눈과 물방울이 넘친다');
  for (const s of SKINS) if (casts[s.deco]) { assert(relief[s.deco], s.n + ' 사진 총 자료 없음'); for (const f of casts[s.deco]) assert(fs.existsSync(__dirname + '/public/' + f), f); assert(s.t > 4 ? relief[s.deco].apex : relief[s.deco].mods ? read('hero8.js').includes(`\n    ${s.deco}(`) && 'core well foreL foreS stock mag pframe pslide mframe cyl knife'.split(' ').every(n => relief[s.deco].hi.some(p => p.n === n)) : new RegExp(`[ \\n]${s.deco}: \\{[^\\n]*?wrap:`).test(html.slice(html.indexOf('const CAST = {'))) || new RegExp(`^    ${s.deco}: \\{ a: \\[`, 'm').test(read('skins88.js')), s.n + ' CAST 없음'); }
    else if (s.t >= 0) { assert(html.includes(`${s.n}: ()`) || html.includes(`'${s.n}': ()`), s.n + ' 무늬 없음'); assert(!s.deco || html.includes(`\n  ${s.deco}(q)`) || (s.t > 4 || s.guns) && html.includes(`${s.deco}: window.${s.deco}(THREE, KITH)`), s.n + ' 모양 없음'); }
  for (const f of [...worlds.matchAll(/art\/fin-[a-z]+\.webp/g)].map(m => m[0]).concat([...acts.matchAll(/\(art\('([a-z]+)'\)|form: '([a-z]+)'/g)].map(m => html.match(new RegExp(`art/form-${m[1] || m[2]}\\.webp`))[0]))) assert(fs.existsSync(__dirname + '/public/' + f), f);
  { const i = html.indexOf('function patternTex('), pat = html.slice(i, html.indexOf('SKINS[k - 1].n]();', i)); for (const m of html.slice(html.indexOf('const FINS = {'), html.indexOf('\n};', html.indexOf('const FINS = {'))).matchAll(/^  '?([^'(\n]+?)'?\(q\) \{/gm)) assert(new RegExp(`^ +'?${m[1]}'?: `, 'm').test(pat), m[1] + ' 무늬 없음(마무리 재질)'); }
  const FIN_LIFE = JSON.parse(/FIN_LIFE = (\[[^\]]+\])/.exec(html)[1]); const names = (from, re) => { const i = html.indexOf(from); assert(i > 0, from); return [...html.slice(i, html.indexOf('\n};', i)).matchAll(re)].map(m => m[1]); }, scenes = [...names('const FINS = {', /^  '?([^'(\n]+?)'?\(q\) \{/gm), ...[...acts.matchAll(/^ {2}(?: {2}|PUPS\.|PUPS\[')([가-힣][가-힣 ]*)(?:'\] =|'?:| =) \{ (?:form: '[a-z]+', )?(?:pull: \d+, )?F: /gm)].map(m => m[1])], dust = Object.keys(vm.runInContext('(' + html.match(/const FIN_DUST = (\{.*?\});/)[1] + ')', g));
  for (const s of SKINS) { assert.strictEqual(scenes.includes(s.n), s.t > 1 && s.t < 5, s.n + ' 막킬 연출은 영웅부터'); assert(s.t < 5 || s.t === 6 && read(s.deco + 'fin.js').includes(`window.${s.deco}Fin = `) || new RegExp(`make = \\{[^}]*\\b${s.deco}\\b`).test(worlds), s.n + ' 마무리의 새 세계 없음'); assert(s.t < 1 || dust.includes(s.n), s.n + ' 입자 없음'); assert(s.t !== 4 || html.slice(html.indexOf('const SKY = {'), html.indexOf('const skyTex')).includes(`\n  ${s.deco}: [`), s.n + ' 무기고 하늘 없음'); }
  for (const f of ['requiem', 'moonfall', 'solar', 'champion']) for (const [, q] of fs.readFileSync(__dirname + `/public/${f}.js`, 'utf8').matchAll(/\.replace\('((?:[^'\\]|\\.)*)'/g)) assert(q.startsWith('#include') || html.includes(q), f + '가 바꾸려는 셰이더 글이 index.html에 없음: ' + q);
  assert.strictEqual(JSON.stringify(sb.FIN_SEC), JSON.stringify(Object.fromEntries(SKINS.flatMap((s, i) => s.t > 1 ? [[i + 1, FIN_LIFE[s.t]]] : []))), 'rules.js의 FIN_SEC이 SKINS, FIN_LIFE와 다름');
  { // 마무리: 전설의 느린 구간은 끝까지 앞으로만 흐르고 처음과 끝이 맞는다. 카메라와 장면 사이에 상자가 끼지 않는 자리를 고른다
    const cut = (from, to) => html.slice(html.indexOf(from), html.indexOf(to, html.indexOf(from))), c = vm.createContext({ Math, TAU: Math.PI * 2, M: { floor: () => 0 }, walls: [] });
    vm.runInContext(cut('const FIN_S = ', ', pop = ') + ';' + cut('function circRect(', '\n}') + '\n}' + '; const hard = () => walls;' + cut('const openWay = ', '\n') + '\n' + cut('function finStage(', '\nconst lowRoof') + '\n' + cut('const pupTime = ', '\nfunction pupFrame') + '; Object.assign(globalThis, { pupTime, finStage, openWay })', c);
    const slow = [...acts.matchAll(/slow: \[([^\]]+)\]/g)].map(m => m[1].split(',').map(Number)); assert.strictEqual(slow.length, SKINS.filter(s => s.t === 3).length);
    for (const w of slow) { let was = 0; for (let T = .05; T < 4; T += .05) { const t = c.pupTime({ slow: w }, T, 4); assert(t > was, '장면이 멈춤'); was = t; } assert(Math.abs(c.pupTime({ slow: w }, .5, 4) - .5) < .01 && Math.abs(c.pupTime({ slow: w }, 4, 4) - 3) < .01, '처음과 끝이 어긋남'); }
    c.walls.push([110, 60, 60, 60]); const g = c.finStage(0, 0, { x: 300, y: 0 }, 330, 235, [-2, 2]), X = g.x + Math.cos(g.view) * 215 * g.u, Y = g.y + Math.sin(g.view) * 215 * g.u;
    for (let k = -4; k <= 4; k++) { const x = g.x - Math.sin(g.view) * k * 40 * g.u, y = g.y + Math.cos(g.view) * k * 40 * g.u, d = Math.hypot(x - X, y - Y); assert(c.openWay(X, Y, Math.atan2(y - Y, x - X), d) >= d - 14, '상자가 마무리를 가림'); } }
  { const gone = SKINS.flatMap((s, i) => s.t < 0 ? i + 1 : []); assert.strictEqual(String(sb.SKIN_GONE), String(gone)); for (const k of gone) assert.strictEqual(sb.skinNo({ rifle: k }, 'rifle'), 0, '없앤 스킨은 기본 총'); assert(!gone.some(k => g.skinLive(k)) && g.skinLive('19rifle')); assert.deepStrictEqual([0, 1].map(t => SKINS.filter(s => s.t === t).length), [15, 7]);
    const bag = { c: 5, own: { '2rifle': 1, '2knife': 1, '7smg': 1, '1rifle': 1, '19rifle': 1 }, eq: { rifle: 2, knife: 19, smg: 7 } }, after = { c: 305, own: { '1rifle': 1, '19rifle': 1 }, eq: { knife: 19 } };
    assert.strictEqual(g.takeBack(bag), 3); assert.deepStrictEqual(bag, after, '없앤 스킨은 하나에 코어 100'); assert.strictEqual(g.takeBack(bag), 0); assert.deepStrictEqual(bag, after, '두 번은 안 된다'); }
  let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, hit = TIERS.map(() => 0), N = 40000;
  for (let i = 0; i < N; i++) hit[SKINS[drawSkin({}, rnd).k - 1].t]++;
  TIERS.forEach((t, i) => assert(Math.abs(hit[i] / N * 100 - t.p) < 1, `${t.n} 확률 ${hit[i] / N * 100}`));
  { // 기간 한정은 뽑기로 못 얻는다: 붉은 양과 화이트 크리스마스, 그리고 앞으로 gift를 적을 어떤 스킨도(구미호에 잠깐 적어 본다)
    for (const n of ['붉은 양', '화이트 크리스마스']) assert(SKINS.find(s => s.n === n).gift, n); assert(SKINS.every(s => s.gift || s.cup || !s.from && !s.pick), '기간 한정이면 gift를 적는다'); const Z = require('./prize'), { S2, S3, S4 } = require('./pass'), next = s => s.till && new Date(Date.parse(s.till) + 864e5).toISOString().slice(0, 10); assert(SKINS.every(s => !s.cup || [s.win, s.from, next(s)].join() === (s.deco === 'zero' ? [Z.WINS, , Z.END] : s.deco === 'inverse' ? [S2.R.length, S2.from, S2.end] : s.deco === 'dusk' ? [S3.R.length, S3.from, S3.end] : s.deco === 'trident' ? [S4.R.length, S4.from, S4.end] : s.deco === 'ordohand' ? [6, '2027-01-20', '2027-01-27'] /* 시즌 5 패스 표가 생기면 S5와 견준다 */ : s.role ? [, Z.CLASS_OPEN, ,] : s.ask ? [, , ,] : [, Z.OPEN, ,]).join()), '대회 상품이 열리는 날, 시즌 보상의 승리 수와 기한은 서버와 화면이 같다');
    const fox = SKINS.find(s => s.n === '구미호'), all = {}; fox.gift = '2099-01-01'; for (let d; d = drawSkin(all, rnd);) { assert(!SKINS[d.k - 1].gift, SKINS[d.k - 1].n + '이(가) 뽑기에서 나옴'); all[d.k + d.w] = 1; } delete fox.gift; assert.strictEqual(Object.keys(all).length, total - SKIN_GUNS.length); }
  const own = {}; for (let i = 0; i < total; i++) { const d = drawSkin(own, rnd); assert(d && !own[d.k + d.w], '가진 스킨이 또 나옴'); assert(!SKINS[d.k - 1].gift && !SKINS[d.k - 1].cup, '선물과 대회 스킨은 뽑기에서 나오지 않는다'); own[d.k + d.w] = 1; } assert.strictEqual(drawSkin(own, rnd), null);

  const K = { key: sb.ADMIN_KEY };
  const enter = (s, evs, t = 0) => sb.step(s, '', {}, evs, t).id;
  const s = sb.newRoom(), a = enter(s, [{ t: 'pick', team: 0, char: 'bolt' }, { t: 'skin', eq: { rifle: 19, knife: 4, sniper: 'x', pistol: 1e9 } }]), b = enter(s, [{ t: 'pick', team: 1, char: 'bolt' }]);
  assert.strictEqual(s.pl[a].eq.rifle, 19); assert.strictEqual(s.pl[a].eq.sniper, 0); assert.strictEqual(s.pl[a].eq.pistol, 0); // 엉뚱한 값은 기본 모양
  sb.step(s, '', K, [{ t: 'start', map: 'depot' }], 1000); assert(s.vs, '두 팀 모두 사람인 경기');
  s.ph = 'live'; s.end = 1e6; s.pl[a].w = 'rifle'; assert.strictEqual(sb.skinOf(s.pl[a]), 19);
  const row = () => sb.step(s, b, {}, [], 2000).pl.find(r => r[0] === a); assert.strictEqual(row()[20], 19);
  sb.step(s, a, {}, [{ t: 'drop' }], 2000); assert.strictEqual(s.dr[0].k, 19); assert.strictEqual(sb.skinOf(s.pl[a]), 0);
  Object.assign(s.pl[b], { x: s.dr[0].x, y: s.dr[0].y, w: 'pistol' }); sb.step(s, b, { sp: sb.tok(s, s.pl[b]), x: s.dr[0].x, y: s.dr[0].y, a: 0 }, [], 2100); assert.strictEqual(s.pl[b].w, 'rifle'); assert.strictEqual(sb.skinOf(s.pl[b]), 19, '주운 총은 원래 주인의 스킨');
  { // 처치 효과와 막킬. 마지막 한 명일 때만 fin이고, 장치를 설치한 뒤 공격팀이 전멸한 것은 라운드가 끝난 게 아니라 fin이 아니다
    const a2 = enter(s, [{ t: 'pick', team: 0, char: 'iron' }]), P = s.pl, kill = (by, q, src) => { const n = s.ev.length; P[q].al = true; P[q].hp = 100; P[q].und = 0; sb.hurt(s, by && P[by], P[q], 500, src, 0, 2200); return s.ev.slice(n).filter(e => e.t === 'kfx' || e.t === 'fin').map(e => [e.t, e.v[2], e.v[3]].join()).join(' '); };
    { const e0 = P[a].eq, ph = s.ph; P[a].eq = { knife: 60 }; s.ph = 'prep'; assert.deepStrictEqual([...sb.step(s, b, {}, [], 2200).kn], [60], '준비 시간에 마무리 있는 칼을 알린다'); s.ph = ph; assert.strictEqual(sb.step(s, b, {}, [], 2200).kn, undefined); P[a].eq = e0; }
    P[a].al = P[a2].al = true; P[a2].hp = 100; assert.strictEqual(kill(b, a, 'rifle'), 'kfx,19,', '한 명 남았으면 보통 처치 효과'); assert.strictEqual(sb.skinOf(P[b]), 19);
    assert.strictEqual(kill(b, a2, 'rifle'), 'fin,19,' + b, '마지막 한 명은 막킬'); assert.strictEqual(kill(b, a2, 'boom'), '', '스킬 막킬은 연출이 없다'); assert.strictEqual(kill(a, a2, 'rifle'), '', '같은 팀은 아님');
    s.ph = 'planted'; const rd = s.rd; s.rd = 0; assert.strictEqual(kill(b, a2, 'rifle'), 'kfx,19,'); s.rd = 99; assert.strictEqual(kill(b, a2, 'rifle'), 'fin,19,' + b); s.rd = rd; s.ph = 'live';
    const len = at => { const q = { ...s, sc: [0, 0], pl: {} }; sb.endRound(q, 1, '', at); return q.end - at; }; assert(len(2300) >= 5500, '막킬 연출이 끝난 뒤에 다음 라운드로 넘어간다'); assert.strictEqual(len(60000), 4000, '막킬 없이 끝나면 그대로');
    s.fin = 0; const wk = P[b].wk; P[b].wk = ['rifle', 6]; assert.strictEqual(kill(b, a2, 'rifle'), 'kfx,6,', '막킬 연출은 영웅부터'); assert(!s.fin, '연출이 없으면 라운드를 더 기다리지 않는다'); 
    { const n = P[b].rq || 0; P[b].wk = ['rifle', 63]; s.fin = 0; kill(b, a2, 'rifle'); assert.strictEqual(P[b].rq, n + 1, '레퀴엠으로 마지막 한 명을 쓰러뜨려도 한 번만 센다'); assert.strictEqual(sb.step(s, a, {}, [], 2200).pl.find(r => r[0] === b)[26], n + 1, '남도 누적 킬수를 본다'); kill(b, a2, 'boom'); kill(a, a2, 'rifle'); P[b].wk = ['rifle', 19]; kill(b, a2, 'rifle'); assert.strictEqual(P[b].rq, n + 1, '스킬, 같은 팀, 다른 스킨으로 쓰러뜨린 것은 세지 않는다'); }
    P[b].wk = wk; delete P[a2];
  }
  { // 제로: 이 총으로 확정한 처치만 센다. 5에서 멈추고, 새 경기에 0으로 돌아가고, 마무리와 처치 효과가 단계를 함께 보낸다
    const a2 = enter(s, [{ t: 'pick', team: 0, char: 'iron' }]), P = s.pl, Z = sb.GROW[0], row = who => sb.step(s, a, {}, [], 2200).pl.find(r => r[0] === who)[26], kill = (by, q, src) => { const n = s.ev.length; P[q].al = true; P[q].hp = 100; P[q].und = 0; sb.hurt(s, by && P[by], P[q], 500, src, 0, 2200); return s.ev.slice(n).filter(e => e.t === 'kfx' || e.t === 'fin').map(e => [e.t, ...e.v.slice(2)].join()).join(' '); };
    const old = [P[b].wk, P[b].w, P[b].zk]; P[a].al = P[a2].al = true; P[b].zk = {}; P[b].w = 'sniper'; P[b].wk = ['sniper', Z]; assert.strictEqual(sb.skinOf(P[b]), Z);
    kill(b, a2, 'boom'); kill(b, b, 'sniper'); kill(null, a2, 'fall'); P[b].al = true; P[b].hp = 100; P[b].w = 'sniper'; P[b].wk = ['sniper', Z]; assert.strictEqual(row(b), 0, '스킬, 자신, 낙하는 세지 않는다'); kill(b, a2, 'knife'); assert.strictEqual(row(b), 0, '칼로 쓰러뜨린 것도 세지 않는다');
    { const t = P[a2].t; P[a2].t = P[b].t; kill(b, a2, 'sniper'); P[a2].t = t; assert.strictEqual(row(b), 0, '우리 편은 세지 않는다'); }
    for (let i = 1; i < 7; i++) { P[a].al = true; assert.strictEqual(kill(b, a2, 'sniper'), `kfx,${Z},${i > 5 ? 1 : 0}`); assert.strictEqual(row(b), Math.min(5, i), '한 번에 한 단계, 5에서 멈춘다'); }
    P[a].al = P[a2].al = false; P[b].zk = { [Z]: 2 }; s.fin = 0; s.ph = 'live'; s.end = 1e6; assert.strictEqual(kill(b, a2, 'sniper'), `fin,${Z},${b},3`, '마지막 처치로 오른 단계를 먼저 적용한다'); assert.strictEqual(s.fsec, sb.FIN_SEC[Z]);
    P[a].zk = { [Z]: 1 }; P[a].t = 0; P[a].al = true; P[a].w = 'sniper'; P[a].wk = ['sniper', Z]; { const t = P[b].t, c = [P[b].w, P[b].wk]; kill(a, b, 'sniper'); assert.deepStrictEqual([P[a].zk[Z], P[b].zk[Z]], [2, 3], '주운 총으로 쓰러뜨리면 주운 사람의 수가 는다'); P[b].t = t; [P[b].w, P[b].wk] = c; P[b].al = true; P[b].hp = 100; }
    { const t = P[b].t, I = sb.GROW[1]; P[a2].al = P[a].al = true; P[b].zk = 3; P[b].w = 'shotgun'; P[b].wk = ['shotgun', I]; assert.strictEqual(row(b), 0, '옛 서버가 넘긴 수는 버린다'); kill(b, a2, 'shotgun'); assert.strictEqual(row(b), 1); P[b].w = 'sniper'; P[b].wk = ['sniper', Z]; assert.strictEqual(row(b), 0, '인버스로 한 킬은 제로의 단계에 들어가지 않는다'); kill(b, a2, 'sniper'); assert.deepStrictEqual({ ...P[b].zk }, { [I]: 1, [Z]: 1 }, '총마다 따로 센다'); P[b].t = t; }
    { const n = JSON.parse(JSON.stringify(s)); sb.begin(n, 'depot', 9e6); assert(Object.values(n.pl).every(p => !Object.keys(p.zk).length), '새 경기에 0단계'); }
    assert(!/zk/.test(String(sb.shotDmg || '')), '단계는 피해에 쓰지 않는다'); [P[b].wk, P[b].w, P[b].zk] = old; P[a].zk = {}; P[a].w = 'rifle'; P[a].wk = null; s.fin = 0; delete P[a2]; }
  s.pl[a].sn = s.pl[b].sn = 9; sb.finish(s, 1, '', 3000); assert.strictEqual(String(sb.step(s, b, {}, [], 3000).rw), s.gid + ',100,0'); assert.strictEqual(String(sb.step(s, a, {}, [], 3000).rw), s.gid + ',0,0');
  s.ph = 'end'; assert.strictEqual(sb.step(s, b, {}, [], 3000).rw, null, '라운드를 이긴 것으로는 코어를 주지 않는다');
  const v = sb.newRoom(), me = enter(v, [{ t: 'pick', team: 0, char: 'bolt' }]); sb.step(v, '', K, [{ t: 'bot', team: 1 }, { t: 'start', map: 'depot' }], 1000); sb.finish(v, 0, '', 2000); assert.strictEqual(sb.step(v, me, {}, [], 2000).rw[1], 20, '봇하고만 한 경기');
  console.log('총 스킨과 뽑기 점검 통과');
}

{ // 창이나 계정 두 개로 코어 불리기: 같은 브라우저, 같은 계정, 가만히 져 주는 상대, 같은 상대를 되풀이해 이기기
  const K = { key: sb.ADMIN_KEY }, H = 3600000; let now = 40 * 24 * H;
  let end = null; const play = (men, quit, ff) => { // men: [팀, 브라우저, 계정, 쏜 횟수]. 0팀이 6라운드를 이긴다. 0팀 첫 사람이 받는 [코어, 까닭]과 전적을 센 경기인지
    const s = sb.newRoom(), ids = men.map(([team, dev]) => sb.step(s, '', {}, [{ t: 'pick', team, char: 'bolt' }, { t: 'acct', dev }], now).id); men.forEach((m, i) => { s.pl[ids[i]].acct = m[2]; });
    sb.step(s, '', K, [{ t: 'start', map: 'depot' }], now += 1000); men.forEach((m, i) => { s.pl[ids[i]].sn = m[3]; });
    for (let r = 1; r < 6; r++) { sb.startRound(s, now); if (quit && r === 2) delete s.pl[ids[1]]; }
    if (ff) { s.rd = 4; s.sc = [3, 1]; now += 1000; men.forEach((m, i) => m[0] && sb.step(s, ids[i], {}, [{ t: 'ff' }], now)); assert.strictEqual(s.ph, 'over'); } else sb.finish(s, 0, '', now += 1000); end = s; const late = sb.step(s, '', {}, [{ t: 'pick', team: 0, char: 'iron' }], now); assert(!late.rw || !late.rw[1], '끝난 뒤에 들어온 사람은 받지 않는다');
    return [...sb.step(s, ids[0], {}, [], now).rw].slice(1).concat(s.vs).join();
  };
  const A = [0, 'd1', 'kim', 30];
  { const out = play([A, [1, 'd2', 'ff1', 30], [1, 'd3', 'ff2', 30]], 0, 1), row = sb.tally(end).find(r => r.id === 'kim'); // 상대가 항복한 경기
    assert.strictEqual(out, '0,0,1,1', '항복으로 이기면 코어가 없다'); assert.strictEqual(JSON.stringify(sb.payout(end)), '{"kim":0}'); assert.deepStrictEqual([row.w, row.pw], [1, 1], '전적과 시즌 패스 승리는 센다'); }
  assert.strictEqual(play([A, [1, 'd1', 'lee', 30]]), '20,2,0', '같은 브라우저의 두 창'); assert.strictEqual(play([A, [1, 'd2', 'kim', 30]]), '20,2,0', '같은 계정');
  assert.strictEqual(play([A, [1, 'd2', 'lee', 1]]), '20,2,0', '가만히 서서 져 주는 계정');
  assert.strictEqual(play([A, [1, 'd1', 'lee', 30], [1, 'd3', 'park', 30]]), '100,0,1', '진짜 상대가 함께 있으면 그대로'); assert.strictEqual(play([A, [1, 'd2', 'quit', 30]], true), '100,0,1', '지다가 나간 상대');
  for (let i = 0; i < 3; i++) assert.strictEqual(play([A, [1, 'd2', 'lee', 30]]), '100,0,1'); assert.strictEqual(play([A, [1, 'd9', 'lee', 30]]), '20,1,1', '같은 상대는 하루 3번까지, 전적은 그대로');
  assert.strictEqual(play([A, [1, 'd5', 'choi', 30]]), '100,0,1', '다른 상대는 따로 센다');
  for (let i = 0; i < 6; i++) assert.strictEqual(play([A, [1, 'd2', 'lee', 30], [1, 'd3', 'park', 30]]), '100,0,1', '여럿이 겨루면 횟수를 세지 않는다');
  now += 24 * H; assert.strictEqual(play([A, [1, 'd2', 'lee', 30]]), '100,0,1', '다음 날');
  console.log('계정 두 개로 코어 불리기 점검 통과');
}

{ // 프로필 카드: 번호와 그림이 맞는지, 얻는 조건, 서버가 번호와 쓰러뜨린 사람을 알려 주는지
  const ids = [...html.match(/const SUIT = \{([\s\S]*?)\n\};/)[1].matchAll(/^  (\w+):/gm)].map(m => m[1]), w = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'public', 'cards.js'), 'utf8'))(w);
  assert.strictEqual(ids.slice(0, 30).join(' '), 'bolt spark iron blink sona arc veil scout haze mist frost grav gard warden hawk lumi ember fuse howser mirror pleat tally nacre spindle kiln ratchet chime ink keel moth', '캐릭터 카드 번호가 밀리면 저장된 카드가 바뀐다: 새 캐릭터는 맨 뒤에');
  const list = re => [...html.match(re)[1].matchAll(/'(\w+)'/g)].map(m => m[1]), GUNS = list(/CHARS\[id\]\.name, \[([^\]]+)\]\.map/), MAPK = list(/WEAPONS\[w\]\.name\]\), \[([^\]]+)\]\.map/);
  assert.strictEqual(GUNS.slice(0, 10).join(' ') + ' / ' + MAPK.slice(0, 6).join(' '), 'pistol burst magnum smg shotgun carbine rifle dmr lmg sniper / depot cross garden harbor summit mill', '총과 맵 칭호의 번호가 밀리면 저장된 칭호가 바뀐다: 새 것은 맨 뒤에');
  assert.deepStrictEqual([[...GUNS].sort().join(), [...MAPK].sort().join()], [Object.keys(sb.WEAPONS).sort().join(), Object.keys(sb.MAPS).sort().join()], '새 총이나 새 맵이 칭호 목록에 없다');
  const { CARDS, TITLES, pic, has } = w.cardBook(ids, id => id, GUNS.map(g => [g, g + ' 총']), MAPK.map(m => [m, m])), there = n => assert(fs.existsSync(path.join(__dirname, 'public', pic(n))), '없는 카드 그림: ' + n);
  for (const c of Object.values(CARDS)) { there(c.a); if (c.b) there(c.a + '-b'); if (c.p) there('p-' + c.p); }
  for (const id of ids) assert.strictEqual(Object.values(TITLES).filter(o => o.key === 'wc_' + id).length, 5, '다른 칭호와 번호가 겹쳐 사라진 칭호: ' + id); for (const id of sb.TRY_OUT) for (const o of [...Object.values(CARDS), ...Object.values(TITLES)]) if (o.a === id || o.key === 'wc_' + id || o.n === id + ' 장인') assert(Date.parse(o.from) > Date.now() && !o.cost, '아직 안 연 캐릭터의 배너나 칭호가 보인다: ' + o.n);
  { const { GIFT } = require('./shop'); assert.deepStrictEqual(Object.keys(GIFT).filter(k => GIFT[k] > 90), [...sb.TRY_OUT], '아직 안 연 캐릭터를 살 수 있다'); }
  const none = { pt: () => 0, w: 0, k: 0, a: 0, g: 0, d: 0, sn: 0, hn: 0, wins: 0, chars: 6, skins: 0, apex: 0, xmas: 0, cards: 1 }, got = (o, x, st, cs = {}) => Object.keys(o).filter(k => has(o[k], x + k, { ...none, ...st }, cs)).join();
  assert.strictEqual(got(CARDS, 'c', {}), '1'); assert.strictEqual(got(TITLES, 't', {}), '1'); assert.strictEqual(got(CARDS, 'c', { pt: id => id === 'spark' ? 300 : 0 }, { c5: 1 }), '1,5,102');
  assert.strictEqual(got(TITLES, 't', { w: 10, g: 12, sn: 100, hn: 31 }, { t2: 1 }), '1,2,14,15,25,271,276'); assert.strictEqual(got(TITLES, 't', { g: 9, sn: 10, hn: 10, k: 40 }), '1,201,276');
  assert.strictEqual(got(TITLES, 't', { w: 3, k: 5, n: { w: 5, k: 60, k_rifle: 10, wm_depot: 1, wc_spark: 1 } }), '1,14,19,201,271,531,601,706', '전적과 경기에서 센 것 중 큰 쪽을 쓴다');
  { const want = JSON.parse(fs.readFileSync(path.join(__dirname, 'docs/game-art/manifest.json'), 'utf8')).titles, B = w.cardBook(ids, id => id, GUNS.map(g => [g, g]), MAPK.map(m => [m, m])).BADGES;
    assert.deepStrictEqual(fs.readdirSync(path.join(__dirname, 'public/art/badges')).map(f => f.slice(0, -4)).sort(), B, '배지 차례가 다르다: tools/badges.py를 다시 돌리고 BADGES를 고칠 것');
    for (const k in want) assert.strictEqual(B[TITLES[k].bd], want[k].badge, '배지가 연결 목록과 다름: ' + k); for (const k in TITLES) assert.strictEqual(TITLES[k].bd >= 0, !!TITLES[k].goal, '배지 없는 도전 과제: ' + k); }
  { const T = Object.values(TITLES), names = T.map(o => o.n); assert.strictEqual(new Set(names).size, names.length, '이름이 같은 칭호: ' + names.filter((n, i) => names.indexOf(n) !== i)); assert(T.every(o => o.gr && !/#/.test(o.how || '')));
    const rules = fs.readFileSync(path.join(__dirname, 'rules.js'), 'utf8'); for (const o of T) if (o.key) assert(/^(k|wm|wc)_/.test(o.key) || rules.includes(`'${o.key}'`) || html.includes(`addCount('${o.key}'`) || /^m[2-5]$/.test(o.key), '아무도 세지 않는 과제: ' + o.key); }
  assert.strictEqual(got(CARDS, 'c', { w: 50, n: { hs: 200, dy: 19 } }), '1,321,322', '도전 과제로 얻는 배너'); { const n = Object.fromEntries(GUNS.map(g => ['k_' + g, 10])); n.k_knife = 500; const t = got(TITLES, 't', { n }).split(','); assert(t.includes('51') && t.includes('52') && !t.includes('53')); }
  assert.strictEqual(got(CARDS, 'c', { clan: 5 }), '1,201,202'); assert.strictEqual(got(TITLES, 't', { clan: 4, cw: 1 }), '1,901,902,906');
  { const f = vm.runInNewContext(((f) => fs.readFileSync(__dirname + '/public/' + f, 'utf8'))('graduation.js').match(/const DAY = .*?;(?= \/\/)/)[0] + ' dday', { Date, Math }), at = t => f(Date.parse(t + '+09:00')); assert.deepStrictEqual(['2026-12-25T00:00:00', '2026-12-25T23:59:59', '2027-01-05T23:59:59', '2027-01-06T00:00:00', '2027-01-06T23:59:59', '2027-01-07T00:00:00'].map(at), [12, 12, 1, 0, 0, -1], '졸업식 디데이는 한국 날짜로 센다'); }
  { const P = require('./prize'), own = ks => ({ won: Object.fromEntries(ks.map(k => [k, 1])) }), of = (L, x) => Object.keys(L).filter(k => L[k].prize).map(k => [x + k, L[k].prize]), all = [...of(CARDS, 'c'), ...of(TITLES, 't')];
    assert.deepStrictEqual([[], ['66knife'], ['65pistol', '66knife']].map(ks => got(CARDS, 'c', own(ks)) + ' ' + got(TITLES, 't', own(ks))), ['1 1', '1,302 1,911', '1,301,302 1,911,912'], '대회 배너와 칭호는 상품을 받은 사람만'); assert(all.every(([k]) => !(k[0] === 'c' ? CARDS : TITLES)[k.slice(1)].cost));
    assert.strictEqual(JSON.stringify(sb.CUP_PAPER), JSON.stringify(Object.fromEntries(all)), '서버의 CUP_PAPER가 cards.js와 다르다');
    for (const [k, z] of all) { const f = k[0] === 'c' ? 'cd' : 'tt', n = +k.slice(1), q = { [f]: n }, see = () => sb.paper(q, f, k[0]), bag = won => P.withPrizes({ own: {}, eq: {}, [f]: n }, won)[f], no = P.KEYS.filter(x => x !== z);
      assert.deepStrictEqual([bag([z]), bag(no)], [n, 1], '상품을 거두면 함께 빠진다: ' + k); assert.strictEqual(see(), n, '혼자 하는 연습'); sb.LOCK_PRIZE = 1; assert.strictEqual(see(), 1); q.won = no; assert.strictEqual(see(), 1, '서버는 안 받은 사람의 것을 보여 주지 않는다: ' + k); q.won = [z]; assert.strictEqual(see(), n); sb.LOCK_PRIZE = 0; } }
  assert.strictEqual(CARDS[23].a + ' ' + CARDS[58].a, 'vista-porcelain vista-portal', '배너 번호가 밀리면 저장된 배너가 바뀐다: 새 것은 맨 뒤에');
  { const { ODDS, draw } = w.cardBook(ids, id => id), hit = [0, 0, 0, 0, 0, 0], N = 40000; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; assert.strictEqual(ODDS.reduce((a, b) => a + b), 100);
    for (let i = 0; i < N; i++) hit[CARDS[draw(none, {}, rnd)].t]++; ODDS.forEach((p, t) => assert(Math.abs(hit[t] / N * 100 - p) < 1, '배너 뽑기 확률 ' + t));
    const cs = {}, all = Object.values(CARDS).filter(c => c.cost).length; for (let i = 0; i < all; i++) { const k = draw(none, cs, rnd); assert(k && !cs['c' + k] && CARDS[k].cost, '가진 배너가 또 나옴'); cs['c' + k] = 1; } assert.strictEqual(draw(none, cs, rnd), 0);
    assert(![...Array(500)].some(() => draw({ ...none, pt: () => 300 }, {}, rnd) > 100), '숙련도로 이미 얻은 캐릭터 배너는 나오지 않는다'); }
  const s = sb.newRoom(), K = { key: sb.ADMIN_KEY }, a = sb.step(s, '', {}, [{ t: 'pick', team: 0, char: 'bolt' }, { t: 'skin', eq: {}, cd: 17, tt: 'x' }], 0).id; sb.LINE = 5000; sb.step(s, '', K, [{ t: 'bot', team: 1 }, { t: 'start', map: 'depot' }], 0);
  assert.strictEqual(s.end, 17000); s.rd = 1; sb.startRound(s, 0); assert.strictEqual(s.end, 9000); sb.LINE = 0;
  const out = sb.step(s, a, {}, [], 1), me = out.pl.find(q => q[0] === a), bot = out.pl.find(q => q[0] !== a); assert.deepStrictEqual([me[21], me[22], bot[21], out.kb], [17, 1, -1, null].map(v => v));
  s.ph = 'live'; s.end = 1e6; sb.hurt(s, s.pl[bot[0]], s.pl[a], 500, 'rifle', 'body', 2); assert.strictEqual(sb.step(s, a, {}, [], 2).kb, bot[0]); sb.startRound(s, 3); assert.strictEqual(sb.step(s, a, {}, [], 3).kb, null);
  console.log('프로필 카드 점검 통과');
}

{ // 도전 과제: 한 일이 그 사람에게만 세어지고, 새 경기에서는 처음부터 센다
  const K = { key: sb.ADMIN_KEY }, s = sb.newRoom(), join = (team, char) => sb.step(s, '', {}, [{ t: 'pick', team, char }], 0).id, a = join(0, 'bolt'), a2 = join(0, 'iron'), b = join(1, 'lumi'), b2 = join(1, 'sona'), P = s.pl, ct = (id, now) => JSON.parse(JSON.stringify(sb.step(s, id, {}, [], now).ct));
  sb.step(s, '', K, [{ t: 'start', map: 'depot' }], 1000); assert.strictEqual(ct(a, 1000), null); const live = () => { s.ph = 'live'; s.end = 1e9; for (const i in P) Object.assign(P[i], { al: true, hp: 100, ar: 0, und: 0 }); }, id = s.gid;
  live(); P[a].x = 0; P[b].x = 1000; P[b].y = P[a].y; sb.hurt(s, P[a2], P[b], 30, 'pistol', 'body', 1100); sb.hurt(s, P[a], P[b], 500, 'rifle', 'head', 1100); sb.hurt(s, P[a], P[a2], 500, 'boom', 'body', 1100); P[a].hp = 9; sb.hurt(s, P[a], P[b2], 500, 'boom', 'body', 1100);
  assert.deepStrictEqual(ct(a, 1200), { id, dm: 170, k: 2, k_rifle: 1, hs: 1, far: 1, fb: 1, ks: 1, low: 1, m2: 1, r: 1, sv: 1, cl: 1 }, '혼자 남아 두 명을 잡고 이긴 라운드'); assert.deepStrictEqual(ct(a2, 1200), { id, dm: 30, a: 1, d: 1, r: 1 }, '같은 팀에게 쓰러진 것은 상대의 킬이 아님');
  assert.strictEqual(ct(a, 4000), null, '바뀐 것이 없으면 보내지 않는다');
  for (let i = 0; i < 5; i++) { live(); sb.endRound(s, i < 3 ? 1 : 0, '', 5000); } assert.strictEqual(ct(a, 5000).pf, 2); s.sc = [6, 0]; sb.finish(s, 0, '', 6000);
  const w = ct(a, 6000); assert.deepStrictEqual([w.g, w.w, w.wm_depot, w.wc_bolt, w.nd, w.pw, w.cb, w.mv], [1, 1, 1, 1, 1, 1, undefined, 1]); assert.deepStrictEqual([ct(b, 6000).g, ct(b, 6000).w], [1, undefined]);
  { const s = sb.newRoom(), join = (team, char) => sb.step(s, '', {}, [{ t: 'pick', team, char }], 0).id, a = join(0, 'bolt'), a2 = join(0, 'iron'), b = join(1, 'lumi'), b2 = join(1, 'sona'), P = s.pl, up = () => { for (const i in P) Object.assign(P[i], { al: true, hp: 100, ar: 0, und: 0, x: 500, y: 500 }); };
    sb.step(s, '', K, [{ t: 'start', map: 'depot' }], 1000); s.ph = 'live'; s.end = 1e9; up(); const c = i => P[i].cnt || {};
    sb.hurt(s, P[b], P[a], 500, 'rifle', 'body', 2000); assert.deepStrictEqual([c(b).nr, c(b).rg, c(b).tr], [1, undefined, undefined]);
    sb.hurt(s, P[a2], P[b], 500, 'rifle', 'body', 4900); assert.deepStrictEqual([c(a2).tr, c(a2).rg], [1, undefined], '3초 안에 갚기');
    up(); s.ph = 'planted'; P[b].x = 700; sb.hurt(s, P[a], P[b], 500, 'rifle', 'body', 9000); assert.deepStrictEqual([c(a).rg, c(a).pk, c(a).nr, c(a).tr], [1, 1, undefined, undefined], '되갚기는 한 번, 늦으면 팀원의 것은 아니다');
    up(); sb.hurt(s, P[a], P[b], 500, 'rifle', 'body', 9500); assert.strictEqual(c(a).rg, 1); up(); s.end = 20000; sb.defuse(s, P[a2], 14000); assert.strictEqual(c(a2).dl, undefined); assert.deepStrictEqual([c(a).fh, c(a2).fh], [1, 1]);
    s.end = 20000; P[a].hp = 99; sb.defuse(s, P[a2], 15000); assert.deepStrictEqual([c(a2).dl, c(a).fh, c(a2).fh], [1, 1, 2], '터지기 5초 전'); P[a].k = 15; P[a2].k = 14; sb.finish(s, 0, '', 16000); assert.deepStrictEqual([c(a).bk, c(a2).bk], [1, undefined]); }
  s.ph = 'lobby'; sb.step(s, '', K, [{ t: 'start', map: 'depot' }], 9000); assert.strictEqual(ct(a, 9000), null); sb.hurt(s, P[a], P[b], 500, 'knife', 'body', 9100); const n = ct(a, 9100); assert.deepStrictEqual([n.id, n.k, n.k_knife, n.g], [9000, 1, 1, undefined]);
  console.log('도전 과제 점검 통과');
}

{ // 맵 밸런스 기록: 공수가 바뀌어도 이긴 쪽이 맞고, 두 팀 모두 사람일 때만, 화면에는 안 보낸다
  const K = { key: sb.ADMIN_KEY }, go = men => { const s = sb.newRoom(); for (const [team, dev] of men) sb.step(s, '', {}, [{ t: 'pick', team, char: 'bolt' }, { t: 'acct', dev }], 0); sb.step(s, '', K, [{ t: 'start', map: 'mill' }], 1000); return s; };
  const won = (s, rd, team) => { s.rd = rd; s.ph = 'live'; sb.endRound(s, team, '', 2000); return s.side && [s.side.map, s.side.atk, s.side.bot].join(); };
  const s = go([[0, 'd1'], [1, 'd2']]); assert.deepStrictEqual([[0, 0], [4, 1], [5, 0], [5, 1], [10, 0], [11, 0]].map(a => won(s, ...a)), ['mill,true,false', 'mill,false,false', 'mill,false,false', 'mill,true,false', 'mill,true,false', 'mill,false,false']);
  assert(!('side' in sb.step(s, Object.keys(s.pl)[0], {}, [], 2000)), '학생 화면에 보내지 않는다'); sb.addBot(s, 0); assert.strictEqual(won(s, 0, 0), 'mill,true,true', 'AI가 섞인 라운드');
  assert.strictEqual(won(go([[0, 'd1'], [1, 'd1']]), 0, 0), null, '한 사람이 양 팀에'); const b = go([[0, 'd1']]); sb.addBot(b, 1); assert.strictEqual(won(b, 0, 0), null, '상대가 AI뿐');
  console.log('맵 밸런스 기록 점검 통과');
}

{ // 라이벌: 지난 경기까지 다섯 번 넘게 졌고 아직 못 갚은 상대 한 명. 이번 경기의 것을 더해 보여 주고, 아이디는 보내지 않는다
  const K = { key: sb.ADMIN_KEY }, s = sb.newRoom(), join = (team, char, acct) => { const id = sb.step(s, '', {}, [{ t: 'pick', team, char }], 0).id; Object.assign(s.pl[id], { acct, dev: 'dev' + id }); return id; };
  const a = join(0, 'bolt', 'kim01'), a2 = join(0, 'iron', 'lee02'), b = join(1, 'lumi', 'park03'), b2 = join(1, 'sona', 'choi04'), P = s.pl, riv = id => { const r = sb.step(s, id, {}, [], 1100).riv; return r && [...r]; };
  sb.step(s, '', K, [{ t: 'start', map: 'depot' }], 1000); const kill = (x, y) => { s.ph = 'live'; s.end = 1e9; for (const i in P) Object.assign(P[i], { al: true, hp: 100, ar: 0, und: 0 }); sb.hurt(s, P[x], P[y], 500, 'rifle', 'body', 1100); };
  assert.strictEqual(riv(a), undefined, '지난 전적을 아직 못 읽음'); s.past = { 'park03>kim01': 5, 'choi04>kim01': 4, 'lee02>kim01': 50, 'kim01>choi04': 9, 'park03>lee02': 7, 'lee02>park03': 7 };
  assert.deepStrictEqual(riv(a), [b, 0, 5]); assert.deepStrictEqual(riv(b2), [a, 4, 9]); for (const i of [a2, b]) assert.strictEqual(riv(i), undefined, '다 갚은 상대와 같은 팀은 라이벌이 아니다');
  kill(a, b); kill(a, b); kill(b, a); kill(a, a2); assert.deepStrictEqual(riv(a), [b, 2, 6]); s.past['choi04>kim01'] = 12; assert.deepStrictEqual(riv(a), [b2, 9, 12], '가장 많이 진 한 명만');
  assert(!/kim01|park03|choi04/.test(JSON.stringify(sb.step(s, a, {}, [], 1100))), '아이디가 새어 나감');
  P[b2].dev = P[a].dev; kill(a, b2); P[b].acct = null; kill(a, b); assert.deepStrictEqual(JSON.parse(JSON.stringify(sb.duels(s))), [['kim01', 'park03', 2], ['park03', 'kim01', 1]], '한 기기의 두 창, 로그인 안 한 사람, 우리 편은 세지 않는다');
  s.ph = 'lobby'; assert.strictEqual(riv(a), undefined); sb.begin(s, 'depot', 5000); assert.deepStrictEqual([sb.duels(s).length, s.past], [0, null], '새 경기는 처음부터');
  console.log('라이벌 점검 통과');
}

(async () => { // 맵 승률은 관리자만 본다
  const got = [], ids = { b: 'boss1', k: 'kim01' }, crypto = require('crypto'), sha = t => crypto.createHash('sha256').update(t).digest('hex');
  const pg = process.env.TEST_DATABASE_URL && require('./accounts').pgStore(process.env.TEST_DATABASE_URL), mem = { addSide: async (...a) => { got.push(a); }, sides: async from => [{ map: 'mill', atk: got.filter(g => g[1] >= from && !g[2] && g[3]).length, def: got.filter(g => g[1] >= from && !g[2] && g[4]).length }] };
  const api = require('./accounts').accounts({ ...(pg || mem), byTok: async h => { const k = Object.keys(ids).find(k => sha(k) === h); return k && { id: ids[k] }; }, stats: async () => [], rankOf: async () => null }, { boss: 'boss1', each() {}, all: () => new Map() });
  if (pg) await (async () => { const p = new (require('pg').Pool)({ connectionString: process.env.TEST_DATABASE_URL }); await p.query('DROP TABLE IF EXISTS sides'); await p.end(); })();
  for (const atk of [true, true, false]) await api.addSide({ map: 'mill', atk, bot: false }); await api.addSide({ map: 'mill', atk: true, bot: true }); // AI가 섞인 라운드는 안 보인다
  assert.deepStrictEqual((await api.sides({ tok: 'b' })).rows, [{ map: 'mill', atk: 2, def: 1 }]); assert(!((await api.sides({ tok: 'b', from: '2099-01-01' })).rows[0]?.atk));
  for (const tok of ['k', 'x', undefined]) await assert.rejects(api.sides({ tok }), e => e.code === (tok === 'k' ? 403 : 401)); assert.strictEqual((await api.stats({ tok: 'b' })).boss, true); assert(!JSON.stringify(await api.stats({ tok: 'k' })).includes('boss'));
  if (pg) { // 라이벌: 상대 전적이 쌓이고, 물어본 사람들끼리의 것만 준다
    const p = new (require('pg').Pool)({ connectionString: process.env.TEST_DATABASE_URL }); await p.query('DELETE FROM duels'); await p.end(); await api.addDuels([]);
    await api.addDuels([['kim01', 'park03', 2], ['park03', 'kim01', 1]]); await api.addDuels([['park03', 'kim01', 4], ['park03', 'lee02', 3]]); assert.deepStrictEqual(await api.past(['kim01', 'park03']), { 'kim01>park03': 2, 'park03>kim01': 5 });
  }
  console.log('맵 승률 보기 점검 통과 (' + (pg ? 'Postgres' : '메모리') + ')');
})().catch(e => { console.error(e); process.exit(1); });

{ // 숙련도와 전적: 이긴 사람의 캐릭터만 점수가 오르고, 전적은 두 팀 모두 사람일 때만, 로그인한 사람 것만 센다
  const K = { key: sb.ADMIN_KEY }, enter = (s, evs) => sb.step(s, '', {}, evs, 0).id;
  const s = sb.newRoom(), a = enter(s, [{ t: 'pick', team: 0, char: 'bolt' }]), b = enter(s, [{ t: 'pick', team: 1, char: 'lumi' }]), P = s.pl;
  sb.step(s, '', K, [{ t: 'start', map: 'depot' }], 1000); P[a].acct = 'kim'; s.ph = 'live'; s.end = 1e6;
  Object.assign(P[a], { x: 700, y: 700, a: 0, w: 'shotgun' }); Object.assign(P[b], { x: 760, y: 700, a: Math.PI }); const fair = sb.fair; sb.fair = () => true;
  const v = { x1: 700, y1: 700, x2: 760, y2: 700 }, hit = { t: 'hit', target: b, part: 'legs' };
  sb.step(s, a, {}, [{ t: 'shot', ...v, i: 0 }, hit, { t: 'shot', ...v, i: 1 }, hit, { t: 'shot', ...v, i: 0 }], 2000); sb.fair = fair;
  assert.strictEqual(P[a].sn, 2, '산탄총도 방아쇠 한 번이 한 발'); assert.strictEqual(P[a].hn, 1);
  sb.hurt(s, P[a], P[b], 500, 'rifle', 'body', 2000); assert.strictEqual(sb.step(s, a, {}, [], 2000).mp, 0, '경기가 끝나야 오른다');
  P[b].sn = 1; sb.finish(s, 0, '', 3000); assert.strictEqual(sb.step(s, a, {}, [], 3000).mp, 100); assert.strictEqual(sb.step(s, b, {}, [], 3000).mp, 0);
  const row = o => JSON.parse(JSON.stringify(o)); assert.deepStrictEqual(row(sb.tally(s)), [{ id: 'kim', nm: P[a].n, ch: 'bolt', pt: 100, g: 1, w: 1, pw: 1, k: 1, d: 0, a: 0, sn: 2, hn: 1, ak: 0 }]);
  { const rc = P[a].rc; P[a].rc = [20, 1]; assert.deepStrictEqual(row(sb.tally(s)).map(r => [r.w, r.pw]), [[1, 0]], '같은 상대만 되풀이한 승리는 순위표에만'); P[a].rc = rc; }
  assert(!JSON.stringify(sb.step(s, b, {}, [], 3000)).includes('kim'), '아이디는 다른 사람 화면에 보내지 않는다');
  { const t = sb.newRoom(), e = (n, c) => enter(t, [{ t: 'pick', team: n, char: c }]), x = e(0, 'bolt'), y = e(0, 'haze'), z = e(1, 'lumi'), Q = t.pl; sb.addBot(t, 1); sb.addBot(t, 1); // 빈자리를 채운 AI와의 킬, 데스, 도움은 전적에서만 뺀다
    sb.step(t, '', K, [{ t: 'start', map: 'depot' }], 1000); Q[x].acct = 'kim'; Q[y].acct = 'lee'; t.ph = 'live'; t.end = 1e6; t.vs = 1; const bots = Object.values(Q).filter(p => p.bot && p.t === 1); assert(bots.length > 1);
    sb.hurt(t, Q[y], bots[0], 1, 'rifle', 'body', 2000); sb.hurt(t, Q[x], bots[0], 500, 'rifle', 'body', 2000); sb.hurt(t, Q[y], Q[z], 1, 'rifle', 'body', 2000); sb.hurt(t, Q[x], Q[z], 500, 'rifle', 'body', 2000);
    sb.hurt(t, bots[1], Q[x], 500, 'rifle', 'body', 2000); sb.hurt(t, null, Q[y], 500, 'fall', 'body', 2000);
    assert.deepStrictEqual([Q[x].k, Q[x].d, Q[y].as], [2, 1, 2], '경기 화면의 숫자는 그대로'); Q[x].sn = Q[z].sn = 1; sb.finish(t, 0, '', 3000);
    assert.deepStrictEqual(row(sb.tally(t)).map(r => [r.id, r.k, r.d, r.a, r.ak]), [['kim', 1, 0, 0, 1], ['lee', 0, 1, 1, 0]]); }
  s.vs = 0; assert.deepStrictEqual(row(sb.tally(s)).map(r => [r.pt, r.g, r.k, r.sn]), [[30, 0, 0, 0]], '봇하고만 한 경기'); { const sc = s.sc, r = () => row(sb.tally(s)).map(r => [r.w, r.pw]); s.sc = [2, 1]; assert.deepStrictEqual(r(), [[0, 1]], 'AI를 이긴 것은 시즌 승리로만 센다'); s.sc = [6, 0]; assert.deepStrictEqual(r(), [[0, 0]], '라운드마다 한 발도 안 쏘면 안 센다'); s.sc = [2, 1]; const rc = P[a].rc; P[a].rc = [20, 2]; assert.deepStrictEqual(r(), [[0, 0]], '한 사람이 양 팀에 들어간 경기'); P[a].rc = rc; s.sc = sc; } s.vs = 1;
  s.ph = 'live'; P[b].acct = 'lee'; P[b].seen = -7000; sb.step(s, a, {}, [], 9000); assert(!P[b]); sb.finish(s, 0, '', 9000);
  assert.deepStrictEqual(row(sb.tally(s)).filter(r => r.id === 'lee').map(r => [r.pt, r.g, r.d]), [[0, 1, 1]], '지다가 나가도 전적에 남는다');
  s.gone.push({ ...row(sb.tally(s)).find(r => r.id === 'kim'), pt: 0, w: 0, k: 2 }); assert.deepStrictEqual(row(sb.tally(s)).filter(r => r.id === 'kim').map(r => [r.pt, r.g, r.w, r.k]), [[100, 1, 1, 3]], '나갔다 다시 온 사람은 한 경기로 합친다');
  s.ph = 'live'; s.pz = 1; const c = sb.step(s, '', {}, [], 9000).id; P[c].t = 1; P[c].acct = 'park'; P[c].dv = 1; sb.step(s, c, {}, [{ t: 'bye' }], 9000); s.pz = 0; sb.step(s, a, {}, [], 9040);
  assert(!P[c] && s.dd && s.gone.some(r => r.id === 'park'), '나가기를 누르면 8초를 기다리지 않고 바로 빠지고, 장치는 떨어지고, 전적에 남는다');
  console.log('숙련도와 전적 점검 통과');
}

{ // 총 움직임: 꺼내기, 살펴보기, 장전, 발사가 끝나면 어느 총이든 제자리로 돌아온다
  const m = vm.createContext({ Math, TAU: Math.PI * 2, P2: Math.PI / 2, mixN: (a, b, t) => a + (b - a) * t }), cut = (a, b) => html.slice(html.indexOf(a), html.indexOf(b, html.indexOf(a)));
  vm.runInContext((cut('const GUNX =', '\n') + '\n' + cut('const TWIN =', '\n') + '\n' + cut('const REST =', '\n') + '\n' + cut('const FIN_S =', '\n') + '\n' + cut('const eo =', '\n') + '\n' + cut('const SKINS =', '\n];') + '\n];\n' + cut('const EQ =', '\nconst tmpV =')).replace(/^const /gm, 'var '), m);
  for (const w of Object.keys(m.GUNX)) for (let k = 0; k <= m.SKINS.length; k++) { const T = k ? m.SKINS[k - 1].t : 0; if (T < 0 || T > 5) continue; /* 시즌 총은 zero.js가 움직이고 three.js가 있어야 돈다 */ const at = o => m.gunMotion(w, T, { k, ...o }), rest = at({}), id = k ? m.SKINS[k - 1].n : '기본', near = (o, why) => { const q = at(o); ['pose', 'body', 'right', ...m.GUNX[w][1] ? ['left'] : []].forEach(k => q[k].forEach((v, i) => assert(Math.abs(k === 'body' && i < 3 ? Math.sin((v - rest[k][i]) / 2) : v - rest[k][i]) < .12, `${w} ${id} ${why} ${k}[${i}] ${v}`))); };
    near({ eq: .9999 }, '꺼내기 끝'); near({ ins: .0001 }, '살펴보기 처음'); near({ ins: .9999 }, '살펴보기 끝'); near({ rl: .0001 }, '장전 처음'); near({ rl: .9999 }, '장전 끝'); near({ since: 3 }, '발사 뒤');
    for (let i = 1; i < 20; i++) for (const o of [{ eq: i / 20 }, { ins: i / 20 }, { rl: i / 20 }, { since: i / 20, kick: .5, shots: 3 }]) assert(at(o).pose.every(Number.isFinite), w + ' 움직임 값'); }
  console.log('총 움직임 점검 통과');
}

{ // 걸음: 디딘 발은 땅에서 미끄러지거나 파고들지 않고, 몸은 크게 출렁이지 않는다
  const ctx = vm.createContext({ Math }), a = html.indexOf('const LEG1 =');
  vm.runInContext(html.slice(a, html.indexOf('function animModel(', a)).replace(/^const /gm, 'var '), ctx);
  for (const run of [0, 0.5, 1]) {
    let prev = null, planted = 0, lo = 1e9, hi = 0; const n = 200;
    for (let k = 0; k <= n; k++) {
      const p = k / n % 1, G = ctx.gait(p, run), h = G.hip[0], q = h + G.knee[0]; assert(Number.isFinite(h + q));
      const x = ctx.LEG1 * Math.sin(h) + ctx.LEG2 * Math.sin(q), y = ctx.LEG1 + ctx.LEG2 - G.down - ctx.LEG1 * Math.cos(h) - ctx.LEG2 * Math.cos(q);
      assert(y > -0.05, '발이 땅을 파고듦'); lo = Math.min(lo, G.down); hi = Math.max(hi, G.down);
      if (y < 0.02 && prev != null) { planted++; assert(Math.abs(prev - x - ctx.STRIDE(run) / n) < 0.1, '디딘 발이 미끄러짐'); }
      prev = y < 0.02 ? x : null;
    }
    assert(planted > n * 0.2 && hi - lo < 1);
  }
  console.log('걸음 점검 통과');
}

(async () => { // 대회 상품: 대회 날부터, 관리자가 눌러야 나가고, 우승팀은 둘, 참가자는 검, 나중에 로그인한 사람도 받고, 되돌릴 수 있다
  const P = require('./prize'); let t = Date.parse('2026-12-27T23:59:59.999+09:00'); const db = [], ids = ['w1', 'w2', 'l1', 'x'], pl = {}, c = { id: 7, paid: null, men: [{ acct: 'w1', tm: 0 }, { acct: '', tm: 0 }, { acct: 'l1', tm: 1 }, { acct: 'x', tm: -1 }] }, q = { c, champ: null };
  const store = { prizesOf: async id => db.filter(r => r.id === id).map(r => r.k).sort(), prizes: async () => db.map(r => ({ ...r })), addPrize: async (id, k, cup) => { if (!db.some(r => r.id === id && r.k === k)) db.push({ id, k, cup }); }, dropPrize: async (id, k) => { const i = db.findIndex(r => r.id === id && r.k === k); if (i >= 0) db.splice(i, 1); }, byId: async id => ids.includes(id) && { id } };
  let gradOn = true; const api = P.prizes(store, async t => t, { boss: 'boss', grad: () => gradOn, cup: () => q, won: (id, ks) => pl[id] = ks }, (code, msg) => Object.assign(new Error(msg), { code, msg }), () => t), no = (d, code) => assert.rejects(api.prize(d), e => e.code === code), B = { tok: 'boss' };
  q.champ = c.paid = 0; await no({ ...B, op: 'pay' }, 400); await no({ ...B, op: 'give', id: 'x', k: P.KEYS[1] }, 400); await api.settle(); assert.strictEqual(db.length, 0, '대회 날 전에는 아무도 못 받는다'); q.champ = c.paid = null; t++;
  await no({ tok: 'w1', op: 'give', id: 'w1', k: P.KEYS[0] }, 403); await no({ op: 'list' }, 403); await no({ ...B, op: 'pay' }, 400); q.champ = 0; await api.settle(); assert.strictEqual(db.length, 0, '누르기 전에는 나가지 않는다');
  await api.prize({ ...B, op: 'pay' }); assert.deepStrictEqual(pl, { w1: ['65pistol', '66knife'], l1: ['66knife'] }); c.men[1].acct = 'w2'; await api.settle(); assert.strictEqual(pl.w2.length, 2, '뒤늦게 로그인한 우승자');
  q.champ = 1; await api.settle(); assert.strictEqual(pl.l1.length, 1); await api.prize({ ...B, op: 'pay' }); assert.deepStrictEqual([pl.w1.length, pl.w2.length, pl.l1.length], [1, 1, 2], '결과를 고쳐 다시 주면 앞의 우승팀 권총은 거둔다');
  await no({ ...B, op: 'give', id: 'nobody', k: P.KEYS[0] }, 400); await no({ ...B, op: 'give', id: 'x', k: '63rifle' }, 400); await api.prize({ ...B, op: 'give', id: ' X ', k: P.KEYS[0] }); assert.deepStrictEqual(pl.x, ['65pistol']);
  { const was = t, give = k => api.prize({ ...B, op: 'give', id: 'x', k }); t = Date.parse(P.CLASS_OPEN + 'T00:00:00+09:00') - 1; for (const k of P.CLASS) await no({ ...B, op: 'give', id: 'x', k }, 400); t++; for (const k of P.CLASS) await give(k); assert.strictEqual(pl.x.length, 4, '반 대항전 상품은 그날부터 준다'); for (const k of P.CLASS) await api.prize({ ...B, op: 'take', id: 'x', k }); assert.deepStrictEqual(pl.x, ['65pistol']); t = was; }
  { const nm = r => ({ id: r.id, k: r.k, nm: null }), g = async (tok, op, id) => (await api.prize({ tok, op, id })), was = db.length; store.grads = async id => db.filter(r => /93$/.test(r.k) && (!id || r.id === id)).map(nm); // 졸업: 요청하고 관리자가 허락한다
    gradOn = false; for (const [tok, op] of [['w1', 'ask'], ['boss', 'ok']]) await no({ tok, op, id: 'w1' }, 403); assert.strictEqual(db.length, was, '열기 전에는 요청을 받지 않는다'); gradOn = true;
    await no({ tok: null, op: 'ask' }, 401); assert.deepStrictEqual(await g('w1', 'my'), { st: '' }); await g('w1', 'ask'); await g('w1', 'ask'); assert.deepStrictEqual(await g('w1', 'my'), { st: 'ask' }, '목록은 관리자만 본다'); assert.strictEqual(db.length, was + 1, '두 번 눌러도 한 번');
    for (const op of ['ok', 'no', 'back']) await no({ tok: 'w1', op, id: 'w1' }, 403); await no({ ...B, op: 'ok', id: 'l1' }, 400); await no({ ...B, op: 'back', id: 'w1' }, 400); // 스스로 허락하거나, 요청하지 않은 사람에게 줄 수 없다
    assert.deepStrictEqual((await g('boss', 'ok', 'w1')).list, [{ id: 'w1', k: '93', nm: null }]); assert(pl.w1.includes('93')); await g('w1', 'ask'); assert.deepStrictEqual(await g('w1', 'my'), { st: 'ok' }); await g('l1', 'ask'); await g('boss', 'no', 'l1'); assert.deepStrictEqual(await g('l1', 'my'), { st: '' }); await g('boss', 'back', 'w1'); assert.strictEqual(db.length, was);
    assert.deepStrictEqual(P.withPrizes({ own: {}, eq: { dmr: 93 } }, []), { own: {}, eq: {} }, '허락받지 않은 졸업은 뺀다'); }
  await api.prize({ ...B, op: 'undo', cup: 7 }); await api.settle(); assert.strictEqual(db.length, 1, '되돌려도 직접 준 것은 남는다'); await api.prize({ ...B, op: 'take', id: 'x', k: P.KEYS[0] }); assert.strictEqual(db.length, 0);
  const bag = P.withPrizes({ own: {}, eq: { pistol: 65, knife: 66 } }, ['66knife']); assert.deepStrictEqual(bag, { own: { '66knife': 1 }, eq: { knife: 66 } }, '안 받은 상품은 못 끼운다');
  sb.LOCK_PRIZE = 1; const me = { w: 'pistol', eq: { pistol: 65, knife: 66 } }; assert.strictEqual(sb.skinOf(me), 0, '서버도 안 받은 사람의 상품은 보여 주지 않는다'); me.won = ['65pistol']; assert.strictEqual(sb.skinOf(me), 65); assert.strictEqual(sb.wears(me, 'knife'), 0); sb.LOCK_PRIZE = 0; assert.strictEqual(sb.skinOf({ ...me, won: null }), 65, '혼자 하는 연습');
  { const q = { w: 'rifle', eq: { rifle: 20 }, cd: 21, tt: 2 }; assert.strictEqual(sb.skinOf(q), 20); q.own = {}; q.no = { c21: 1 }; assert.deepStrictEqual([sb.skinOf(q), sb.paper(q, 'cd', 'c'), sb.paper(q, 'tt', 't')], [0, 1, 2], '없는 스킨과 배너는 남에게 보이지 않는다'); q.own['20rifle'] = 1; assert.strictEqual(sb.skinOf(q), 20);
    assert.strictEqual(JSON.stringify(sb.payout({ win: 0, pl: { 1: { acct: 'a', t: 0, rc: [20] }, 2: { acct: 'a', t: 0, rc: [100] }, 3: { acct: 'b', t: 1 }, 4: { t: 0, rc: [100] } } })), '{"a":100}'); }
  console.log('대회 상품 점검 통과');
})().catch(e => { console.error(e); process.exit(1); });

(async () => { // 계정: 저장소를 메모리로 바꿔 들어가기, 저장, 막는 것들을 본다
  const rows = new Map(), find = tok => [...rows.values()].find(r => tok && r.tok === tok);
  const api = require('./accounts').accounts({
    add: async (id, pw, tok, bag) => !rows.has(id) && !!rows.set(id, { id, pw, tok, bag }),
    byId: async id => rows.get(id), byTok: async tok => find(tok),
    setTok: async (id, tok) => { rows.get(id).tok = tok; },
    swapBag: async (id, was, bag) => { await null; const r = rows.get(id), ok = JSON.stringify(r.bag) === JSON.stringify(was); if (ok) r.bag = structuredClone(bag); return ok; }, prizesOf: async () => ['65pistol'], stats: async () => [{ ch: 'spark', pt: 300 }],
  });
  const no = (p, code) => assert.rejects(p, e => e.code === code && !!e.msg);
  const bag = { c: 300, own: { '19rifle': 1, '<b>': 1 }, ch: { iron: 1, '<b>': 1 }, eq: { rifle: 19, knife: 4 }, cs: { c2: 1, '<b>': 1 }, n: { k: 7.5, k_rifle: 3, sw: 0, k_x9: 1, w: '<b>', '<b>': 1 }, cd: 2, tt: 1e9, last: 'g1' };
  const a = await api.enter({ id: ' Hong1 ', pw: 'secret1', bag });
  assert.strictEqual(a.id, 'hong1'); assert.deepStrictEqual(a.bag, { c: 300, own: { '19rifle': 1 }, ch: { iron: 1 }, eq: { rifle: 19 }, cs: { c2: 1 }, n: { k: 7, k_rifle: 3 }, cd: 2, tt: 1, last: 0, v: 1, so: [0, 0, 0], fu: 0, tk: 0, dr: 0, pk: 0, tg: {}, sp: {}, nw: [], wn: [], ds: [], my: [] });
  assert(!JSON.stringify([...rows]).includes('secret1') && !JSON.stringify([...rows]).includes(a.tok), '비밀번호와 열쇠를 그대로 저장하면 안 됨');
  assert(a.fresh); await no(api.enter({ id: '<b>', pw: 'secret1' }), 400); await no(api.enter({ id: 'kim', pw: '123' }), 400);
  await no(api.enter({ id: 'hong1', pw: 'wrong-pw' }), 401);
  const b = await api.enter({ id: 'hong1', pw: 'secret1' }); assert.strictEqual(b.bag.c, 300); assert(!b.fresh); assert(b.bag.own['65pistol'], '받은 대회 상품은 어디서 들어와도 있다');
  await no(api.me({ tok: a.tok }), 401); await no(api.save({ tok: a.tok, bag: {} }), 401); // 다른 기기에서 로그인하면 앞의 열쇠는 못 쓴다
  // 코어와 가진 것은 서버만 바꾼다: 화면이 고쳐서 보내도 끼운 것과 과제만 받는다
  await api.save({ tok: b.tok, bag: { ...bag, c: 9e6, own: { '19rifle': 1, '59rifle': 1 }, ch: { grav: 1 }, cs: { c21: 1 }, eq: { rifle: 59, knife: 4 }, n: { k: 9 }, v: 0, so: [0, -99, 0], fu: -90, dr: 500, tg: { 4: 9 }, sp: {} } });
  { const m = (await api.me({ tok: b.tok, bag: { c: 2000, own: { '19rifle': 1 }, ch: { iron: 1 }, cs: { c2: 1 } } })).bag; assert.deepStrictEqual([m.c, m.own['59rifle'], m.ch, m.cs, m.eq, m.n], [300, undefined, { iron: 1 }, { c2: 1 }, {}, { k: 9 }]); }
  // 본 업데이트 소식은 계정에 남고, 그것을 모르는 옛 화면이 저장해도 지워지지 않는다
  await api.save({ tok: b.tok, bag: { n: { k: 9 }, nw: ['2026-12-25', '가', 7] } }); await api.save({ tok: b.tok, bag: { n: { k: 9 } } });
  assert.deepStrictEqual((await api.me({ tok: b.tok })).bag.nw, ['2026-12-25', '가']);
  for (const g of require('./prize').HELD) { const eq = { [g.replace(/^\d+/, '')]: parseInt(g) }; assert.deepStrictEqual(require('./accounts').cleanBag({ eq }).eq, eq, g + ': 저장해도 장착이 안 풀린다'); }
  // 획득 화면을 본 상품도 계정에 남고, 모르는 기기가 저장해도 줄지 않는다
  for (const wn of [['83sniper', '<b>', 7], ['66knife', '83sniper'], [], undefined]) await api.save({ tok: b.tok, bag: { n: { k: 9 }, wn } });
  assert.deepStrictEqual((await api.me({ tok: b.tok })).bag.wn, ['83sniper', '66knife']);
  { // 상점: 값이 맞게 빠지고, 못 사는 것은 그대로다. 한꺼번에 눌러도 가진 코어만큼만
    const buy = d => api.shop({ tok: b.tok, ...d }), row = rows.get('hong1'); await no(api.shop({ op: 'draw' }), 401);
    for (const d of [{}, { op: '__proto__' }, { op: 'draw', n: 10 }, { op: 'char', id: 'bolt' }, { op: 'char', id: 'iron' }, { op: 'char', id: 'toString' }, { op: 'card', tab: 'c', k: 2 }, { op: 'card', tab: 'c', k: 201 }, { op: 'card', tab: 'c', k: 'constructor' }, { op: 'card', tab: 't', k: 201 }, { op: 'card', tab: 'c', k: 102 }]) await no(buy(d), 400);
    row.bag.c = 299; await no(buy({ op: 'char', id: 'grav' }), 400); assert(!row.bag.ch.grav); row.bag.c = 300; // 캐릭터는 300코어
    assert.strictEqual(row.bag.c, 300); const many = await Promise.allSettled(Array.from({ length: 6 }, () => buy({ op: 'draw', n: 1 }))); assert.strictEqual(many.filter(r => r.value).length, 3); assert.deepStrictEqual([row.bag.c, Object.keys(row.bag.own).length], [0, 4]);
    row.bag = { ...row.bag, c: 2400 }; assert.strictEqual((await buy({ op: 'draw', n: 10 })).got.length, 10); assert.strictEqual((await buy({ op: 'cards', n: 10 })).bag.c, 600); await buy({ op: 'char', id: 'grav' }); const last = await buy({ op: 'card', tab: 't', k: 2 }); assert(last.bag.c === 200 && last.bag.ch.grav && last.bag.cs.t2 && last.bag.own['65pistol']);
    { // 오늘의 상점: 사람과 날마다 다른 네 개. 사도 그날은 자리가 그대로이고, 보인 값과 다르면 안 팔린다
      const { dealsOf, SKINS, skinCost, gunsOf, trade } = new Function(html.slice(html.indexOf('// SKINS-BEGIN'), html.indexOf('// SKINS-END')) + '; return { dealsOf, SKINS, skinCost, gunsOf, trade };')(), T0 = Date.parse('2026-12-27T00:00:00+09:00'), key = L => L.map(o => o.k + o.w).join(), none = { own: {} };
      for (let i = 0; i < 300; i++) { const L = dealsOf(none, 'u' + i, T0 + i * 864e5); assert.deepStrictEqual(L.map(o => SKINS[o.k - 1].t), [3, 2, 1, 0]); for (const o of L) assert(o.off >= 20 && o.off <= 50 && Number.isInteger(o.cost) && o.was === skinCost(o.k, o.w) && o.cost < o.was); }
      assert.strictEqual(new Set(Array.from({ length: 50 }, (_, i) => key(dealsOf(none, 'u' + i, T0)))).size, 50, '사람마다 다르다'); assert.strictEqual(key(dealsOf(none, 'a', T0)), key(dealsOf(none, 'a', T0 + 864e5 - 1)), '하루 동안 같다'); assert.notStrictEqual(key(dealsOf(none, 'a', T0)), key(dealsOf(none, 'a', T0 - 1)), '0시에 바뀐다');
      const g = { c: 1e6, own: {} }, L = dealsOf(g, 'a', T0), sell = (o, at = T0) => trade(g, { op: 'skin', k: o.k, w: o.w, c: o.cost }, null, null, [], 'a', Math.random, at);
      assert.strictEqual(sell({ ...L[0], cost: L[0].cost - 1 }), null); assert.strictEqual(sell(L[0], T0 + 864e5), null, '어제 값으로는 못 산다'); assert.strictEqual(g.c, 1e6);
      for (const o of L) { assert(sell(o)); assert.strictEqual(sell(o), null, '한 번만'); } assert.strictEqual(g.c, 1e6 - L.reduce((n, o) => n + o.cost, 0)); assert.strictEqual(key(dealsOf(g, 'a', T0)), key(L), '다 사도 새 할인이 나오지 않는다'); assert(!dealsOf(g, 'a', T0 + 864e5).some(o => g.own[o.k + o.w]), '다음 날에는 가진 것이 안 나온다');
      const every = {}; SKINS.forEach((s, i) => { for (const w of gunsOf(s)) every[i + 1 + w] = 1; }); assert.deepStrictEqual(dealsOf({ own: every }, 'a', T0), []); delete every['1rifle']; delete every['1knife']; delete every['15smg']; assert.strictEqual(dealsOf({ own: every }, 'a', T0).length, 3, '남은 것이 모자라면 있는 만큼');
      const keep = row.bag; row.bag = { ...keep, own: {}, c: 1e6 }; const [o] = dealsOf(row.bag, 'hong1'), r = await buy({ op: 'skin', k: o.k, w: o.w, c: o.cost }); assert(r.bag.c === 1e6 - o.cost && r.bag.ds[1] === o.k + o.w && row.bag.ds[1] === o.k + o.w, '서버도 같은 값에 판다'); await api.save({ tok: b.tok, bag: { ds: [] } }); assert.strictEqual(row.bag.ds.length, 2, '화면이 산 기록을 지우지 못한다'); row.bag = keep;
    }
    { // 나만의 상점: 이틀에 한 번 하루. 자물쇠를 연 것만 할인값으로 팔고, 연 뒤에는 무엇을 얻어도 여섯 개가 그대로다
      const { myShop, myTurn, myNext, myClean, priceOf, skinCost, gunsOf, SKINS, trade } = new Function(html.slice(html.indexOf('// SKINS-BEGIN'), html.indexOf('// SKINS-END')) + '; return { myShop, myTurn, myNext, myClean, priceOf, skinCost, gunsOf, SKINS, trade };')(), at = t => Date.parse(t + '+09:00'), T0 = at('2026-12-29T00:00:00'), key = L => L.map(o => o.k + o.w).join(), none = { own: {} };
      assert.deepStrictEqual(['2026-12-28T23:59:59', '2026-12-29T00:00:00', '2026-12-29T23:59:59', '2026-12-30T00:00:00', '2026-12-31T00:00:00', '2027-01-02T12:00:00'].map(t => myTurn(at(t))), [0, 1, 1, 0, 2, 3]);
      assert.deepStrictEqual(['2026-12-28T10:00:00', '2026-12-29T10:00:00', '2026-12-30T00:00:00', '2026-12-31T00:00:00'].map(t => myNext(at(t))), ['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01'].map(d => at(d + 'T00:00:00')));
      for (let i = 0; i < 300; i++) { const L = myShop(none, 'u' + i, T0); assert.deepStrictEqual(L.map(o => SKINS[o.k - 1].t).sort(), [1, 1, 2, 2, 3, 3]); assert.strictEqual(new Set(L.map(o => o.k)).size, 6); for (const o of L) assert(o.off >= 30 && o.off <= 60 && Number.isInteger(o.cost) && !o.open); }
      assert.strictEqual(new Set(Array.from({ length: 50 }, (_, i) => key(myShop(none, 'u' + i, T0)))).size, 50, '사람마다 다르다'); assert.notStrictEqual(key(myShop(none, 'a', T0)), key(myShop(none, 'a', at('2026-12-31T00:00:00'))), '회차마다 다르다');
      const g = { c: 1e6, own: {} }, go = (d, now = T0) => trade(g, d, null, null, [], 'a', Math.random, now), L = myShop(g, 'a', T0), [o] = L, sell = (o, now) => go({ op: 'skin', k: o.k, w: o.w, c: o.cost }, now);
      assert.strictEqual(sell(o), null, '잠긴 것은 할인값으로 못 산다'); for (const m of [0, 64, -1, 1.5, '1', undefined]) assert.strictEqual(go({ op: 'unlock', m }), null); assert.strictEqual(go({ op: 'unlock', m: 1 }, T0 - 1), null, '닫힌 날에는 못 연다'); assert.strictEqual(g.my, undefined);
      assert(go({ op: 'unlock', m: 1 })); assert(go({ op: 'unlock', m: 4 })); assert.strictEqual(g.my[1], 5); assert.deepStrictEqual(myShop(g, 'a', T0).map(o => o.open), [true, false, true, false, false, false]); assert.strictEqual(priceOf(g, 'a', o.k, o.w, T0), o.cost); assert(priceOf(g, 'a', L[1].k, L[1].w, T0) > L[1].cost);
      g.own[L[3].k + L[3].w] = 1; assert(sell(o)); assert.strictEqual(sell(o), null, '한 번만'); assert.strictEqual(g.c, 1e6 - o.cost); assert.strictEqual(key(myShop(g, 'a', T0)), key(L), '얻거나 사도 여섯 개가 그대로'); assert.strictEqual(sell(L[2], at('2026-12-30T00:00:00')), null, '닫힌 뒤에는 그 값에 못 산다');
      const every = {}; SKINS.forEach((s, i) => { for (const w of gunsOf(s)) every[i + 1 + w] = 1; }); assert.deepStrictEqual(myShop({ own: every }, 'a', T0), []); delete every['1rifle']; delete every['15smg']; assert.strictEqual(myShop({ own: every }, 'a', T0).length, 2); assert.strictEqual(trade({ c: 0, own: every }, { op: 'unlock', m: 4 }, null, null, [], 'a', Math.random, T0), null, '없는 자물쇠');
      assert.deepStrictEqual(myClean(g.my), g.my); for (const v of [null, [], [1, 1], [1, 2, '15rifle'], [1, 1, '19rifle'], [1, 1, '15toString'], [1, 1, 7], [0, 1, '15rifle']]) assert.deepStrictEqual(myClean(v), []);
      const keep = row.bag, real = Date.now; Date.now = () => T0 + 5000; try { row.bag = { ...keep, own: {}, my: [], c: 1e6 }; let r = await buy({ op: 'unlock', m: 63 }); assert(r.bag.my[1] === 63 && row.bag.my.length === 8); const [o] = myShop(row.bag, 'hong1'); r = await buy({ op: 'skin', k: o.k, w: o.w, c: priceOf(row.bag, 'hong1', o.k, o.w) }); assert(r.bag.c >= 1e6 - o.cost && r.bag.own[o.k + o.w], '서버도 같은 값에 판다'); await api.save({ tok: b.tok, bag: { my: [1, 1, '15rifle'] } }); assert.strictEqual(row.bag.my[1], 63, '화면이 고치지 못한다'); } finally { Date.now = real; row.bag = keep; }
    }
    { // 골라 사기: 전설까지만, 값만큼 한 번만. 신화, 초월, 선물, 대회 상품, 빈 번호, 엉뚱한 값은 코어가 많아도 못 산다
      const keep = row.bag, now = c => row.bag = { ...keep, own: {}, ds: [], c }, { priceOf } = new Function(html.slice(html.indexOf('// SKINS-BEGIN'), html.indexOf('// SKINS-END')) + '; return { priceOf };')(), cost = (k, w) => priceOf({ own: {} }, 'hong1', k, w); now(1e6);
      for (const [k, w] of [[19, 'rifle'], [59, 'rifle'], [22, 'rifle'], [64, 'rifle'], [65, 'pistol'], [66, 'knife'], [58, 'rifle'], [0, 'rifle'], [999, 'rifle'], ['15', 'rifle'], [1.5, 'rifle'], [15, 'toString'], [15], [undefined, 'rifle']]) await no(buy({ op: 'skin', k, w }), 400);
      assert.deepStrictEqual([row.bag.c, row.bag.own], [1e6, {}]);
      for (const [k, full] of [[1, 250], [6, 500], [11, 1000], [15, 2500]]) { const c = cost(k, 'knife'); assert(c === full || c < full && c >= full / 2); now(c - 1); await no(buy({ op: 'skin', k, w: 'knife' }), 400); now(c); const r = await buy({ op: 'skin', k, w: 'knife' }); assert.deepStrictEqual([r.got, r.bag.c, row.bag.own], [[{ k, w: 'knife' }], 0, { [k + 'knife']: 1 }]); }
      now(9000); const paid = cost(15, 'rifle'), twice = await Promise.allSettled([1, 2, 3].map(() => buy({ op: 'skin', k: 15, w: 'rifle' }))); assert.strictEqual(twice.filter(r => r.value).length, 1); assert.strictEqual(row.bag.c, 9000 - paid, '여러 번 눌러도 한 번만'); row.bag = keep;
    }
    await buy({ op: 'solo' }); await no(buy({ op: 'solo' }), 400); assert.strictEqual(row.bag.c, 220); { const keep = row.bag; row.bag = { ...keep, so: [0, 0, 0] }; assert.strictEqual((await buy({ op: 'solo', q: 1 })).bag.c, 230, '빠른 모드 연습은 절반'); row.bag = keep; } row.bag = { ...row.bag, so: [row.bag.so[0], 30, 0] }; await no(buy({ op: 'solo' }), 400);
    await api.payWins({ hong1: 100 }); assert.strictEqual(row.bag.c, 320); const g = await api.gearOf('hong1'); assert.deepStrictEqual(g.ch, row.bag.ch); assert(g.co === 320 && g.own['19rifle'] && (g.no.c21 || row.bag.cs.c21) && !g.no.t2 && !g.no.c102);
    { // 스토리 모드 보상: 여섯 화를 다 깬 계정마다 한 번. 스킨 선택권은 초월까지, 따로 주는 스킨은 못 고른다
      const keep = row.bag, st = n => Object.fromEntries([1, 2, 3, 4, 5, 6].slice(0, n).map(i => ['st' + i, 1])); row.bag = { ...keep, own: {}, n: st(5), tk: 0, tg: { 5: 1 }, pk: 1, dr: 0 }; await no(buy({ op: 'story' }), 400); await no(buy({ op: 'choose', k: 59, w: 'rifle' }), 400);
      await api.save({ tok: b.tok, bag: { n: st(6), tg: { 0: 9 }, tk: 0 } }); const r = await Promise.allSettled([1, 2, 3].map(() => buy({ op: 'story' }))); assert.strictEqual(r.filter(o => o.value).length, 1); assert.deepStrictEqual([row.bag.tg, row.bag.pk, row.bag.dr, row.bag.c, row.bag.tk], [{ 0: 2, 5: 1 }, 3, 10, keep.c, 64]);
      for (const [k, w] of [[22, 'rifle'], [64, 'rifle'], [65, 'pistol'], [66, 'knife'], [83, 'sniper'], [93, 'dmr'], [94, 'dmr'], [58, 'rifle'], [999, 'rifle'], ['59', 'rifle'], [59, 'toString'], [59, 'rifleb']]) await no(buy({ op: 'choose', k, w }), 400);
      { // 시즌 2: 시즌 1과 따로 한 번. 템포도 주고, 이미 있으면 그 값을 코어로 준다
        const mid = row.bag, both = { ...st(6), ...Object.fromEntries([7, 8, 9, 10, 11].map(i => ['st' + i, 1])) }; row.bag = { ...mid, ch: {}, n: both }; await no(buy({ op: 'story', s: 2 }), 400); assert(!row.bag.ch.tempo);
        row.bag = { ...row.bag, n: { ...both, st12: 1 } }; const two = await Promise.allSettled([1, 2, 3].map(() => buy({ op: 'story', s: 2 }))); assert.strictEqual(two.filter(o => o.value).length, 1); assert.deepStrictEqual([row.bag.ch, row.bag.tg[0], row.bag.pk, row.bag.dr, row.bag.c, row.bag.tk], [{ tempo: 1 }, 4, 5, 20, keep.c, 192]);
        row.bag = { ...mid, ch: { tempo: 1 }, tk: 0, n: { ...both, st12: 1 } }; await buy({ op: 'story', s: 2 }); assert.deepStrictEqual([row.bag.c, row.bag.tk, row.bag.ch], [keep.c + 300, 128, { tempo: 1 }]); await buy({ op: 'story' }); assert.strictEqual(row.bag.tk, 192); row.bag = mid;
      }
      assert.deepStrictEqual((await buy({ op: 'choose', k: 59, w: 'rifle' })).got, [{ k: 59, w: 'rifle' }]); await no(buy({ op: 'choose', k: 59, w: 'rifle' }), 400); await buy({ op: 'choose', k: 1, w: 'knife' }); await no(buy({ op: 'choose', k: 60, w: 'rifle' }), 400); await no(buy({ op: 'story' }), 400); assert.deepStrictEqual([row.bag.own, row.bag.tg], [{ '59rifle': 1, '1knife': 1 }, { 0: 0, 5: 1 }]); row.bag = keep;
    }
    { // 튜토리얼 보상: 계정마다 캐릭터 선택권 한 장, 한 번만. 받은 표시는 화면이 지우지 못한다
      const keep = row.bag, r = await Promise.allSettled([1, 2, 3].map(() => buy({ op: 'tut' }))); assert.strictEqual(r.filter(o => o.value).length, 1); assert.deepStrictEqual([row.bag.pk, row.bag.tk, row.bag.c], [1, 1, keep.c]);
      await api.save({ tok: b.tok, bag: { tk: 0, pk: 9 } }); await no(buy({ op: 'tut' }), 400); assert.strictEqual(row.bag.pk, 1);
      await buy({ op: 'char', id: 'moth', pick: true }); assert(row.bag.ch.moth && row.bag.pk === 0); await no(buy({ op: 'tut' }), 400); row.bag = keep;
    }
    { // 뽑기권: 계정마다 신화와 초월 하나씩. 그 등급의 없는 것만 나오고, 기간 한정과 대회 스킨은 안 나온다. 쓴 표시는 화면이 지우지 못한다
      const keep = row.bag, { SKINS, SKIN_GUNS } = new Function(html.slice(html.indexOf('// SKINS-BEGIN'), html.indexOf('// SKINS-END')) + '; return { SKINS, SKIN_GUNS };')(), of = t => SKINS.flatMap((s, i) => s.t === t && !s.gift && !s.cup ? (s.guns || SKIN_GUNS).map(w => i + 1 + w) : []);
      for (const t of [undefined, 0, 3, 6, '5', 37]) await no(buy({ op: 'ticket', t }), 400);
      for (const t of [4, 5]) { const all = of(t), last = all.at(-1); row.bag = { ...row.bag, own: Object.fromEntries(all.slice(0, -1).map(k => [k, 1])) }; const r = await Promise.allSettled([1, 2, 3].map(() => buy({ op: 'ticket', t }))), ok = r.filter(o => o.value); assert.strictEqual(ok.length, 1); assert.strictEqual(ok[0].value.got[0].k + ok[0].value.got[0].w, last); await api.save({ tok: b.tok, bag: { tk: 0 } }); await no(buy({ op: 'ticket', t }), 400); }
      assert.deepStrictEqual([row.bag.c, row.bag.tk], [keep.c, 48]); row.bag = { ...keep, own: Object.fromEntries(of(5).map(k => [k, 1])) }; await no(buy({ op: 'ticket', t: 5 }), 400); assert(!row.bag.tk, '다 모았으면 뽑기권은 남는다'); row.bag = keep;
      const n = await api.enter({ id: 'ticket1', pw: 'secret1', bag: { tk: 48 } }); assert.strictEqual(n.bag.tk, 0); assert.strictEqual((await api.shop({ tok: n.tok, op: 'ticket', t: 5 })).bag.tk, 32);
    }
    { // 무료 뽑기: 한 계정에 열 번, 코어는 그대로. 로그인 전에 쓴 것은 새 아이디로 옮겨도 다시 생기지 않는다
      row.bag = { ...row.bag, c: 1000 }; const f = n => buy({ op: 'draw', n, free: true }); await f(1); await no(f(10), 400); await no(buy({ op: 'cards', n: 1, free: true }), 400); const eight = await Promise.allSettled(Array.from({ length: 12 }, () => f(1))); assert.strictEqual(eight.filter(r => r.value).length, 9); assert.deepStrictEqual([row.bag.c, row.bag.fu], [1000, 10]);
      await api.save({ tok: b.tok, bag: { fu: 0 } }); await no(f(1), 400); assert.strictEqual((await buy({ op: 'draw', n: 1 })).bag.c, 900); row.bag = { ...row.bag, fu: 0 }; assert.strictEqual((await f(10)).bag.c, 900);
      const own = Object.fromEntries(['pistol', 'burst', 'magnum', 'smg', 'shotgun', 'carbine', 'rifle', 'dmr', 'lmg', 'sniper'].map(w => ['1' + w, 1])), g = await api.enter({ id: 'guest', pw: 'secret1', bag: { c: 2900, own, fu: 10 } }); assert(!g.kept && g.bag.c === 2900 && g.bag.fu === 10, '무료로 뽑은 것은 옮기는 한도에 세지 않는다'); await no(api.shop({ tok: g.tok, op: 'draw', n: 1, free: true }), 400);
    }
    // 업데이트 전의 계정: 가진 것은 그대로 이어지고, 못 올린 것은 한 번만 받는다. 지우거나 너무 늘린 것은 받지 않는다
    const old = { c: 9935700, own: { '20rifle': 1, '61knife': 1 }, ch: { grav: 1 }, eq: { rifle: 20 }, cs: { c5: 1 }, n: { k: 3 }, cd: 5, tt: 1, last: 'x' }, me = async (bag, from = old) => { row.bag = from; return (await api.me({ tok: b.tok, bag })).bag; }, pick = o => [o.c, o.own['20rifle'], o.own['61knife'], o.ch.grav, o.cs.c5, o.eq.rifle, o.cd, o.n.k];
    const same = pick(old); for (const up of [undefined, {}, { c: 1e7 }, { ...old, own: {}, c: 1 }]) assert.deepStrictEqual(pick(await me(up)), same);
    const poor = { ...old, c: 50 }; assert.strictEqual((await me({ ...poor, c: 150 }, poor)).c, 150, '업데이트 전에 이긴 코어'); assert.strictEqual((await api.me({ tok: b.tok, bag: { ...poor, c: 900 } })).bag.c, 150, '두 번은 안 된다'); assert.strictEqual((await me({ ...poor, c: 9000 }, poor)).c, 50);
    { // 없앤 스킨: 들어오기만 해도 계정에서 빠지고 하나에 100, 함께 여러 번 불러도 한 번. 화면이 옛것을 들고 와도 되살아나지 않는다
      const full = { ...old, c: 40, own: { '20rifle': 1, '2rifle': 1, '7knife': 1 }, eq: { rifle: 2, knife: 7 } }, was = b => [b.c, Object.keys(b.own), Object.keys(b.eq)], good = [240, ['20rifle'], []];
      for (const v of [0, 1]) { row.bag = { ...full, v }; await Promise.all([1, 2, 3].map(() => api.me({ tok: b.tok, bag: full }))); assert.deepStrictEqual(was(row.bag), good); await api.save({ tok: b.tok, bag: full }); await api.me({ tok: b.tok, bag: full }); assert.deepStrictEqual(was(row.bag), good); }
      const n = await api.enter({ id: 'newbie', pw: 'secret1', bag: { c: 10, own: { '2rifle': 1, '1rifle': 1 }, eq: { rifle: 2 } } }); assert.deepStrictEqual([n.kept, n.bag.c, Object.keys(n.bag.own), n.bag.eq], [false, 110, ['1rifle'], {}], '로그인 전에 모은 것도 돌려받고 옮긴다');
    }
    const rich = await api.enter({ id: 'rich', pw: 'secret1', bag: { c: 1e6 } }); assert(rich.kept && !rich.bag.c); assert(!a.kept);
  }
  assert.strictEqual(await api.whois(b.tok), 'hong1'); assert.strictEqual(await api.whois(a.tok), null); assert.strictEqual(await api.whois(null), null); await no(api.rank({}), 401); await no(api.stats({ tok: a.tok }), 401);
  await api.logout({ tok: b.tok }); await no(api.me({ tok: b.tok }), 401); await no(api.save({ bag: {} }), 401);
  const bad = await Promise.allSettled(Array.from({ length: 15 }, () => api.enter({ id: 'hong1', pw: 'wrong-pw' })));
  assert.strictEqual(bad.filter(x => x.reason.code === 429).length, 5); await no(api.enter({ id: 'hong1', pw: 'secret1' }), 429); // 10번 틀리면 맞는 비밀번호도 잠시 막힌다
  console.log('계정 점검 통과');
})().catch(e => { console.error(e); process.exit(1); });

(async () => { // 내 방: 가진 것만 저장되고, 친구와 같은 클랜 사람만 구경하고, 로그인 아이디가 안 나간다
  const N = require('./den'), front = fs.readFileSync(path.join(__dirname, 'public', 'den.js'), 'utf8'), W = {}; vm.runInNewContext(front, { window: W });
  assert.strictEqual(front.match(/const THEMES = \[([\s\S]*?)\n  \];/)[1].match(/\{ n: /g).length, N.THEMES, '방 분위기의 수가 화면과 서버가 다름'); assert(front.includes('SLOTS = ' + N.SLOTS));
  const ids = [...front.match(/const TROPHIES = \{([\s\S]*?)\n  \};/)[1].matchAll(/(\w+): \{ n: /g)].map(m => m[1]); assert(ids.length === 10 && ids.every(k => /^[a-z]{1,8}$/.test(k)), '서버가 받지 않는 트로피');
  const P = { kim01: { id: 'kim01', code: 'AAAAAA', nm: '철수', clan: null }, lee02: { id: 'lee02', code: 'BBBBBB', nm: '영희', clan: null }, park3: { id: 'park3', code: 'CCCCCC', nm: '민수', clan: 7 } }, saved = {}, links = [];
  const bag = { own: { '12rifle': 1, '9knife': 1, '66knife': 1 }, ch: {}, eq: { rifle: 12 }, cs: {}, n: { mv: 3 }, cd: 1, tt: 1 }, refuse = (code, msg) => Object.assign(new Error(msg), { code, msg });
  const store = { byCode: async c => Object.values(P).find(p => p.code === c), prof: async id => P[id], links: async () => links, denOf: async id => saved[id], setDen: async (id, v) => { saved[id] = v; }, stats: async () => [{ ch: 'bolt', pt: 40, g: 5, w: 4, k: 60, d: 9, a: 7, sn: 0, hn: 0 }], rankOf: async () => null };
  const go = d => N.den(store, async tok => P[tok] && tok, async () => bag, refuse).den(d), no = (d, code) => assert.rejects(go(d), e => e.code === code && !!e.msg);
  await no({ tok: 'x' }, 401); let r = await go({ tok: 'kim01' }); assert(r.new && r.mine && r.g[0] === '12rifle' && r.rec.w === 4 && r.rec.mv === 3 && r.rec.cup === 1 && r.rec.rt === 0);
  await go({ tok: 'kim01', v: { g: ['9knife', '9knife', '83sniper', 'constructor', 5, '12rifle', '66knife'], t: ['w', 'w', '<b>', 'cup'], ch: 'zero', th: N.THEMES } }); assert.deepStrictEqual(saved.kim01, { g: ['9knife', null, null, null, null, '12rifle'], t: ['w', null, null, 'cup', null, null], ch: require('./shop').FREE_CHARS[0], th: 0 });
  const see = { tok: 'lee02', code: 'aaaaaa' }; await no(see, 403); await no({ ...see, code: 'ZZZZZZ' }, 403); links.push({ id: 'kim01', st: 0 }); await no(see, 403); links[0].st = 1;
  r = await go({ ...see, v: { th: 1 } }); assert(!r.mine && r.nm === '철수' && !JSON.stringify(r).includes('kim01') && !saved.lee02 && saved.kim01.th === 0, '구경하면서 바꿀 수 없다');
  links.length = 0; await no({ tok: 'park3', code: 'AAAAAA' }, 403); P.kim01.clan = 7; assert.strictEqual((await go({ tok: 'park3', code: 'AAAAAA' })).nm, '철수'); delete bag.own['9knife']; assert.strictEqual((await go({ tok: 'kim01' })).g[0], null, '없어진 총은 진열장에서 빠진다');
  console.log('내 방 점검 통과');
})().catch(e => { console.error(e); process.exit(1); });
(async () => { // 우리 반이 그린 깃발: 관리자가 허락한 순서대로 받은 구역에만 칠하고, 물감이 떨어지면 못 칠하고, 관리자만 되돌리고 걸 수 있고, 다 그리기 전에는 다른 반이 못 보고, 로그인 아이디가 안 나간다. TEST_DATABASE_URL이 있으면 실제 Postgres로도 본다
  const F = require('./flag'), front = fs.readFileSync(path.join(__dirname, 'src', 'flag.js'), 'utf8'), refuse = (code, msg) => Object.assign(new Error(msg), { code, msg });
  assert(front.includes(`FW = ${F.W}, FH = ${F.H}`) && F.CLASSES.every(f => front.includes(`'${f}': '#`)) && front.match(/const FLAG_COL = .*/)[0].match(/'#/g).length === F.COLORS, '깃발의 크기, 반, 색의 수가 화면과 서버가 다름');
  { const all = Array.from({ length: F.W * F.H }, (_, i) => F.keyOf(i)); assert(new Set(all).size === all.length && all.every((k, i) => F.cellOf(k) === i) && F.cellOf(0) === F.W + 1 && F.cellOf(49) === 2 * F.W + 2, '깃발 칸 번호가 겹치거나 48칸 때 그림이 밀림'); }
  const memory = () => { const px = {}, men = {}, hung = new Set(); let t = 1; const row = (f, i) => ({ i, ...px[f + i] }), all = f => Object.keys(px).filter(k => k.startsWith(f)).map(k => +k.slice(3));
    return { flagHung: async () => [...hung], hangFlag: async (f, on) => { hung[on ? 'add' : 'delete'](f); }, flager: async id => men[id], setFlager: async (id, f) => { men[id] = { no: false, ...men[id], f, z: null, at: ++t }; }, setSeat: async (id, z, no) => { Object.assign(men[id], { z, no }); }, freeSeats: async f => { for (const o of Object.values(men)) if (o.f === f) o.z = null; }, flagers: async f => Object.keys(men).filter(k => men[k].f === f).sort((a, b) => men[a].at - men[b].at).map(id => ({ id, no: men[id].no, z: men[id].z, nm: null })), flagPx: async (f, at) => all(f).map(i => row(f, i)).filter(r => r.t > at),
      paintFlag: async (f, who, list) => list.map(([i, c]) => { const o = px[f + i], same = o?.who === who; px[f + i] = { c, who, pc: same ? o.pc : o?.c || 0, pw: same ? o.pw : o?.who || '', t: ++t }; return row(f, i); }),
      undoFlager: async (f, who) => all(f).filter(i => px[f + i].who === who).map(i => { const o = px[f + i]; px[f + i] = { c: o.pc, who: o.pw, pc: 0, pw: '', t: ++t }; return row(f, i); }), wipeFlag: async f => all(f).map(i => { px[f + i] = { c: 0, who: '', pc: 0, pw: '', t: ++t }; return row(f, i); }) }; };
  const run = async (store, name) => {
    const zone0 = Array.from({ length: F.W * F.H }, (_, i) => i).filter(i => F.zoneOf(i) === 0).slice(2); let now = 1e6; const mk = () => F.flag(store, async tok => tok === 'x' ? null : tok, id => id === 'boss1', refuse, () => now), A = mk(), go = d => { now += 1000; return A.flag({ w: F.W, ...d }); }, no = (d, code) => assert.rejects(go(d), e => e.code === code && !!e.msg), at = (r, i) => r.s[i];
    await no({ tok: 'x' }, 401); assert.deepStrictEqual(await go({}), { hung: {} }); assert.strictEqual((await go({ tok: 'kim01' })).me, null); assert(!(await go({ tok: 'kim01', px: [[0, 4]] })).s, '반을 고르기 전에는 못 칠한다');
    let r = await go({ tok: 'kim01', join: '6-2' }); assert(r.me === '6-2' && r.s === '0'.repeat(F.W * F.H) && r.ink === F.INK); r = await go({ tok: 'kim01', join: '5-2' }); assert.strictEqual(r.me, '5-2', '칠하기 전에는 바꿀 수 있다'); await go({ tok: 'kim01', join: '6-2' });
    r = await go({ tok: 'kim01', px: [[0, 4]] }); assert(r.k === 0 && r.z == null, '허락받기 전에는 못 칠한다'); await no({ tok: 'kim01', op: 'ok', id: 'kim01' }, 403); r = await go({ tok: 'boss1', f: '6-2', who: 1 }); assert(r.wait['6-2'] === 1 && r.wait['5-2'] === 0 && r.ppl[0].id === 'kim01'); await go({ tok: 'boss1', f: '6-2', op: 'ok', id: 'kim01' }); r = await go({ tok: 'kim01' }); assert.strictEqual(r.z, 0, '처음 허락받은 사람은 A1');
    r = await go({ tok: 'kim01', b: r.b, r: 0, px: [[0, 4], [1, 5], [0, 6], [-1, 3], [F.W * F.H, 3], [2, 16], [3, 1.5], 'a', null] }); assert(r.d.length === 2 && r.d[0][1] === 6 && r.k === 2 && r.n === 1 && r.ink === F.INK - 2, '같은 칸은 마지막 색만, 틀린 칸은 버린다'); r = await go({ tok: 'kim01', px: [[10, 3], [F.W * F.ZY, 3]] }); assert(r.k === 2 && at(r, 10) === '0' && at(r, F.W * F.ZY) === '0', '내 구역이 아닌 칸은 못 칠한다');
    await no({ tok: 'kim01', join: '5-2' }, 403); await go({ tok: 'lee02', join: '6-2' }); await go({ tok: 'boss1', f: '6-2', op: 'no', id: 'kim01' }); r = await go({ tok: 'kim01', px: [[2, 4]] }); assert(r.no && r.z == null && at(r, 2) === '0' && at(r, 0) === '6', '허락을 취소하면 못 칠하고 그림은 남는다'); await go({ tok: 'boss1', f: '6-2', op: 'okall' }); assert.strictEqual((await go({ tok: 'kim01' })).z, undefined, '모두 허락해도 취소한 사람은 빠진다'); assert.strictEqual((await go({ tok: 'lee02' })).z, 0); await go({ tok: 'park3', join: '5-2' }); await go({ tok: 'boss1', f: '5-2', op: 'okall' }); r = await go({ tok: 'park3', f: '6-2', px: [[9, 9]] }); assert(r.f === '5-2' && at(r, 0) === '0' && r.k === 1, '다 그리기 전에는 다른 반 깃발을 못 본다');
    r = await go({ tok: 'lee02', px: [[1, 9]] }); assert(at(r, 1) === '9' && at(r, 0) === '6' && at(r, 9) === '0'); assert(!JSON.stringify(r).includes('kim01'), '로그인 아이디가 새어 나감'); const r0 = r.r;
    r = await go({ tok: 'lee02', b: r.b, r: r0 }); assert(!r.s && !r.d, '안 바뀌었으면 칸을 보내지 않는다'); r = await go({ tok: 'lee02', b: '옛서버', r: r0 }); assert(r.s, '서버가 바뀌면 전체를 준다');
    r = await go({ tok: 'lee02', b: r.b, r: r.r, px: zone0.map(i => [i, 3]) }); assert(r.ink === 0 && r.s && [...r.s].filter(c => c === '3').length === F.INK, '물감만큼만 칠하고 화면을 되돌린다'); now += 10000; r = await go({ tok: 'lee02' }); assert(r.ink >= 10 && r.ink <= 13, '물감이 1초에 하나씩 찬다');
    for (const op of ['hang', 'undo', 'wipe', 'ok', 'okall', 'no']) await no({ tok: 'lee02', op, id: 'kim01' }, 403);
    r = await go({ tok: 'boss1', f: '6-2', who: 1 }); assert(r.boss && r.ppl.length === 2 && r.ppl[1].id === 'lee02' && r.ppl[1].k === F.INK + 1 && r.ppl[1].z === 0); r = await go({ tok: 'boss1', f: '6-2', op: 'undo', id: 'lee02' }); assert(at(r, 1) === '5' && at(r, 50) === '0' && at(r, 0) === '6', '되돌리면 앞사람이 칠한 색이 돌아온다');
    await go({ tok: 'boss1', f: '6-2', op: 'no', id: 'lee02' }); r = await go({ tok: 'lee02', px: [[7, 7]] }); assert(r.no && at(r, 7) === '0', '취소한 사람은 못 칠한다'); await no({ tok: 'lee02', join: '5-2' }, 403); await go({ tok: 'boss1', f: '6-2', op: 'ok', id: 'lee02' }); r = await go({ tok: 'lee02', px: [[7, 7]] }); assert.strictEqual(at(r, 7), '7');
    await go({ tok: 'boss1', f: '6-2', op: 'hang' }); r = await go({ tok: 'kim01', px: [[8, 8]] }); assert(r.done[0] === '6-2' && at(r, 8) === '0', '완성된 깃발은 못 칠한다'); assert.strictEqual((await go({})).hung['6-2'][7], '7'); assert.strictEqual((await go({ tok: 'park3', f: '6-2' })).f, '6-2', '완성되면 모두 본다');
    now += 1000; const B = mk(); assert.strictEqual((await B.flag({})).hung['6-2'][0], '6', '서버가 다시 켜져도 남는다'); await go({ tok: 'boss1', f: '6-2', op: 'open' }); assert.deepStrictEqual((await go({})).hung, {}); r = await go({ tok: 'boss1', f: '6-2', op: 'wipe' }); assert.strictEqual(r.s, '0'.repeat(F.W * F.H)); assert.strictEqual((await go({ tok: 'lee02' })).z, undefined, '모두 지우면 다시 허락받는다');
    const many = Array.from({ length: 27 }, (_, i) => 'many' + i), seat = async tok => (await go({ tok })).z; for (const tok of many) await go({ tok, join: '6-2' }); await go({ tok: 'boss1', f: '6-2', op: 'no', id: 'lee02' });
    await Promise.all([5, 3, 9].map(i => A.flag({ tok: 'boss1', f: '6-2', op: 'ok', id: 'many' + i }))); assert.deepStrictEqual([await seat('many5'), await seat('many3'), await seat('many9')], [0, 5, 10], '허락한 순서대로 A1, A2, A3');
    await go({ tok: 'boss1', f: '6-2', op: 'okall' }); assert.deepStrictEqual([await seat('many0'), await seat('many1'), await seat('many2'), await seat('many4')], [15, 20, 1, 6], '기다린 순서대로 A4, A5, B1, B2'); assert.strictEqual(new Set(await Promise.all(many.map(seat))).size, 25); assert.deepStrictEqual([await seat('many25'), await seat('many26')], [0, 5], '25곳이 차면 다시 A1부터');
    await go({ tok: 'boss1', f: '6-2', op: 'no', id: 'many4' }); await go({ tok: 'boss1', f: '6-2', op: 'ok', id: 'lee02' }); assert.strictEqual(await seat('lee02'), 6, '비운 구역이 다음 사람에게 간다');
    console.log('우리 반 깃발 점검 통과:', name);
  };
  await run(memory(), '메모리');
  if (process.env.TEST_DATABASE_URL) { const at = 'flag_test', pool = new (require('pg').Pool)({ connectionString: process.env.TEST_DATABASE_URL, options: '-c search_path=' + at }), q = (s, v) => pool.query(s, v); await q(`DROP SCHEMA IF EXISTS ${at} CASCADE`); await q(`CREATE SCHEMA ${at}`); await q('CREATE TABLE profiles (id text PRIMARY KEY, nm text); ' + F.TABLE); await run(F.flagStore(q), 'Postgres'); await pool.end(); }
})().catch(e => { console.error(e); process.exit(1); });
(async () => { // 친구와 클랜. 저장소는 메모리로 바꾸고, TEST_DATABASE_URL이 있으면 실제 Postgres로도 똑같이 본다
  const memory = () => {
    const P = new Map(), F = [], C = new Map(), W = [], R = [], K = [], G = [], B = {}; let n = 0, at = 0; const swap = (id, was, b) => JSON.stringify(B[id]) === JSON.stringify(was) && !!(B[id] = structuredClone(b)); const link = (a, b) => F.find(f => f.a === a && f.b === b || f.a === b && f.b === a), copy = p => p && { ...p };
    return {
      prof: async id => copy(P.get(id)), byCode: async c => copy([...P.values()].find(p => p.code === c)), addProf: async (id, code, nm) => { P.set(id, { id, code, nm, clan: null, ask: null, at: 0 }); },
      bagOf: async (id, b) => { B[id] = b; }, byId: async id => ({ bag: structuredClone(B[id]) }), giftsTo: async id => G.filter(g => g.b === id && !g.st).map(g => ({ ...g })), giftDay: async (a, b, day) => ({ gave: G.filter(g => g.day === day && g.a === a).length, took: G.filter(g => g.day === day && g.b === b).length }),
      sendGift: async (a, was, b, g) => swap(a, was, b) && !!G.push({ ...g, a, no: G.length + 1, st: 0 }), endGift: async (id, was, b, no) => { const g = G[no - 1]; return !g.st && swap(id, was, b) && !!(g.st = 1); },
      setProf: async (id, k, v) => { P.get(id)[k] = v; if (k === 'clan') P.get(id).at = ++at; },
      links: async id => F.filter(f => f.a === id || f.b === id).map(f => { const p = P.get(f.a === id ? f.b : f.a); return { id: p.id, code: p.code, nm: p.nm, st: f.st, mine: f.a === id }; }),
      link: async (a, b) => { if (!link(a, b)) F.push({ a, b, st: 0 }); }, setLink: async (a, b, st) => { const f = F.find(f => f.a === a && f.b === b); if (f) f.st = st; }, unlink: async (a, b) => { const f = link(a, b); if (f) F.splice(F.indexOf(f), 1); },
      clan: async no => C.has(no) ? { ...C.get(no), rank: 1 + [...C.values()].filter(o => o.w + o.l && o.rt > C.get(no).rt).length } : undefined, find: async q => [...C.values()].filter(c => (c.nm + ' ' + c.tag).toLowerCase().includes(q)).sort((a, b) => b.rt - a.rt).map(c => ({ ...c, n: [...P.values()].filter(p => p.clan === c.no).length })),
      addClan: async (nm, tag, lead) => { if ([...C.values()].some(c => c.tag === tag || c.nm.toLowerCase() === nm.toLowerCase())) return; C.set(++n, { no: n, nm, tag, lead, rt: 1000, w: 0, l: 0, xp: 0 }); return n; },
      addClanPts: async (no, rt, w, l, xp) => { const c = C.get(no); c.rt += rt; c.w += w; c.l += l; c.xp += xp; },
      addWeek: async (no, wk, id, r) => { let o = K.find(o => o.no === no && o.wk === wk && o.id === id); if (!o) K.push(o = { no, wk, id, g: 0, w: 0, k: 0, got: 0 }); for (const k of 'gwk') o[k] += r[k]; },
      week: async (no, wk, id) => { const of = K.filter(o => o.no === no && o.wk === wk), sum = k => of.reduce((a, o) => a + o[k], 0); return { w: sum('w'), k: sum('k'), mine: of.find(o => o.id === id)?.g || 0 }; },
      got: async (wk, id) => K.filter(o => o.wk === wk && o.id === id).reduce((a, o) => a | o.got, 0), take: async (no, wk, id, bit) => { K.find(o => o.no === no && o.wk === wk && o.id === id).got |= bit; },
      addRaid: async (no, n, ms, ids) => { R.push({ no, n, ms, ids }); }, raidTop: async () => [...C.values()].map(c => { const o = R.filter(r => r.no === c.no); return { ...c, w: o.length, ms: Math.min(...o.map(r => r.ms)) }; }).filter(c => c.w).sort((a, b) => b.w - a.w || a.ms - b.ms),
      raidMen: async no => [...P.values()].filter(p => p.clan === no).map(p => ({ code: p.code, nm: p.nm, w: R.filter(r => r.no === no && r.ids.includes(p.id)).length })).filter(p => p.w).sort((a, b) => b.w - a.w || (a.nm < b.nm ? -1 : 1)),
      addWar: async (a, b, win, pts) => { W.unshift({ a: a.no, b: b.no, an: a.nm, bn: b.nm, win, pts, at: new Date() }); }, warsOf: async no => W.filter(o => o.a === no || o.b === no),
      setLead: async (no, id) => { C.get(no).lead = id; }, delClan: async no => { C.delete(no); for (const p of P.values()) if (p.ask === no) p.ask = null; },
      members: async no => [...P.values()].filter(p => p.clan === no).sort((a, b) => a.at - b.at), asks: async no => [...P.values()].filter(p => p.ask === no),
    };
  };
  const { social, socialStore, TABLES } = require('./social'), refuse = (code, msg) => Object.assign(new Error(msg), { code, msg });
  const run = async (store, name) => {
    const at = new Map(), tags = new Map(), wars = new Set(), raids = new Map(), pokes = [], ids = ['kim01', 'lee02', 'park3', 'choi4'];
    const api = social(store, async tok => ids.includes(tok) ? tok : null, { all: () => at, at: (room, pid) => [...at].find(([, w]) => w.room === room && w.pid === pid)?.[0], tag: (id, c) => tags.set(id, c ? c.tag : ''), war: no => wars.has(no) ? 'p-7777' : null, open: (a, b) => { wars.add(a.no).add(b.no); return 'p-7777'; }, raid: no => raids.get(no) || null, openRaid: c => { raids.set(c.no, 'p-8888'); return 'p-8888'; }, poke: id => pokes.push(id) }, refuse, { change: async (id, f, put) => { const was = (await store.byId(id)).bag, b = structuredClone(was); if (f(b) !== false && !await put(id, was, b)) throw Error('겹침'); return b; }, full: async (id, b) => b });
    let played = 9; store.stats = async () => [{ g: 4 }, { g: played - 4 }];
    const go = (tok, act, d) => api.social({ tok, act, ...d }), no = (p, code = 400) => assert.rejects(p, e => e.code === code && !!e.msg);
    await no(go('x'), 401); await no(go('kim01', 'constructor'));
    const K = await api.social({ tok: 'kim01', name: '철수' }), L = await api.social({ tok: 'lee02', name: 'LEE02' }), P = await api.social({ tok: 'park3', name: '영희' }), H = await go('choi4');
    assert(K.named && K.nm === '철수'); assert(!L.named && /^플레이어\d{4}$/.test(L.nm), '로그인 아이디가 이름으로 나가면 안 됨');
    await no(go('kim01', 'ask', { code: K.code })); await no(go('kim01', 'ask', { code: 'ZZZ' }));
    // 요청 → 받기, 거절하면 다시 못 보내고, 거절한 쪽이 보내면 바로 친구
    await go('kim01', 'ask', { code: L.code.toLowerCase() }); await no(go('kim01', 'ask', { code: L.code })); assert(pokes.includes('lee02'));
    assert.strictEqual((await go('lee02')).asks[0].nm, '철수'); await no(go('kim01', 'yes', { code: L.code })); await go('lee02', 'no', { code: K.code });
    assert.strictEqual((await go('kim01')).sent.length, 0); await no(go('kim01', 'ask', { code: L.code })); await go('kim01', 'del', { code: L.code }); await no(go('kim01', 'ask', { code: L.code }));
    assert.strictEqual((await go('lee02', 'ask', { code: K.code })).friends.length, 1); await no(go('kim01', 'ask', { code: L.code }));
    // 어디 있는지는 친구만 방까지 본다. 같은 방 사람은 번호로 추가하고, 다른 방 사람은 안 된다
    at.set('lee02', { on: 2, room: 'p-1234', pid: '1' }); at.set('park3', { on: 2, room: 'p-1234', pid: '2' }); assert.strictEqual((await go('kim01')).friends[0].room, 'p-1234');
    await go('park3', 'ask', { code: K.code }); assert(!JSON.stringify(await go('kim01')).includes('"nm":"영희","on":2,"room"')); await go('kim01', 'no', { code: P.code });
    await no(go('kim01', 'ask', { pid: '2' })); await go('lee02', 'ask', { pid: '2' }); assert.strictEqual((await go('lee02')).sent[0].pid, '2');
    // 초대: 친구에게만, 접속해 있을 때만
    await no(go('lee02', 'invite', { code: K.code })); at.set('kim01', { on: 1, room: 'main', pid: '1' }); await go('lee02', 'invite', { code: K.code }); assert.strictEqual((await go('kim01')).inv[0].room, 'p-1234');
    await no(go('lee02', 'invite', { code: P.code })); await no(go('kim01', 'invite', { code: L.code })); assert.strictEqual((await go('kim01', 'seen')).inv.length, 0);
    // 클랜: 만들기, 신청, 받기, 클랜장만 하는 일, 나가기
    await no(go('kim01', 'make', { nm: '<b>', tag: 'AB' })); await no(go('kim01', 'make', { nm: '번개단', tag: 'A' })); await go('kim01', 'make', { nm: ' 번개단 ', tag: 'bg' }); assert.strictEqual(tags.get('kim01'), 'BG');
    await no(go('kim01', 'make', { nm: '둘째', tag: 'SEC' })); await no(go('lee02', 'make', { nm: '번개단', tag: 'ZZ' })); await no(go('lee02', 'make', { nm: '다른단', tag: 'BG' })); assert.strictEqual((await go('lee02')).clan, null);
    const { clans } = await go('lee02', 'find', { q: '번개' }); assert.deepStrictEqual(clans.map(c => [c.nm, c.tag, c.n]), [['번개단', 'BG', 1]]); assert.strictEqual((await go('lee02', 'find', { q: '%' })).clans.length, 0);
    for (const t of ['lee02', 'park3', 'choi4']) await go(t, 'join', { no: clans[0].no }); await no(go('lee02', 'take', { code: L.code })); assert.strictEqual((await go('kim01')).clan.asks.length, 3);
    await go('kim01', 'pass', { code: H.code }); await no(go('kim01', 'take', { code: H.code })); await go('kim01', 'take', { code: L.code }); await go('kim01', 'take', { code: P.code }); assert.strictEqual(tags.get('park3'), 'BG');
    const seen = await go('lee02'); assert.deepStrictEqual(seen.clan.members.map(o => o.nm), ['철수', seen.nm, '영희']); assert(!seen.clan.asks.length); for (const id of ids) assert(!JSON.stringify([seen, await go('kim01')]).includes(id), '로그인 아이디가 새어 나감');
    await no(go('lee02', 'kick', { code: P.code })); await no(go('kim01', 'kick', { code: H.code })); await go('kim01', 'kick', { code: P.code }); assert.strictEqual(tags.get('park3'), ''); assert.strictEqual(await api.clanOf('park3'), null); assert.strictEqual((await api.clanOf('lee02')).tag, 'BG');
    // 클랜전: 도전, 거절, 받기, 점수, 하루 두 번까지, 두 명부터. 주간 과제는 그 주에 겨룬 사람만 한 번 받는다
    const kim = (await go('kim01')).clan.no, row = (id, w, k) => ({ id, w, k, g: 1 }); await go('park3', 'make', { nm: '하늘단', tag: 'SKY' }); const sky = (await go('park3')).clan.no; at.set('park3', { on: 1, room: 'main', pid: '9' });
    await no(go('lee02', 'duel', { no: sky })); await no(go('kim01', 'duel', { no: kim })); await go('kim01', 'duel', { no: sky }); assert.strictEqual((await go('kim01')).clan.to[0].tag, 'SKY'); { const c = (await go('kim01')).clan; assert(Number.isInteger(c.base) && Array.isArray(c.from)); } assert.strictEqual((await go('park3')).clan.from[0].tag, 'BG'); await no(go('kim01', 'fight', { no: sky }));
    await go('park3', 'flee', { no: kim }); await no(go('park3', 'fight', { no: kim })); await go('kim01', 'duel', { no: sky }); await go('park3', 'fight', { no: kim }); const called = await go('lee02'); assert.strictEqual(called.clan.room, 'p-7777'); assert(called.inv.some(v => v.war && v.room === 'p-7777')); await no(go('kim01', 'duel', { no: sky }));
    const fight = (h, win, rows = []) => api.earn(rows, { no: [kim, sky], n: ['번개단', '하늘단'], h, win }); await fight([2, 1], 0); let c = (await go('kim01')).clan; assert.deepStrictEqual([c.rt, c.w, c.rank, c.log.length, c.lv], [1000, 0, 0, 0, 1]);
    await no(go('kim01', 'claim', { i: 1 })); await fight([2, 2], 0, [row('kim01', 1, 60), row('kim01', 1, 45), row('park3', 0, 20)]); c = (await go('kim01')).clan; assert.deepStrictEqual([c.rt, c.w, c.l, c.rank, c.lv, c.xp], [1016, 1, 0, 1, 2, 120]); assert.deepStrictEqual(c.goals.map(g => g.at), [1, 100, 1]);
    c = (await go('park3')).clan; assert.deepStrictEqual([c.rt, c.l, c.rank, c.xp, c.log[0].win], [984, 1, 2, 50, false]);
    assert.strictEqual((await go('kim01', 'claim', { i: 1 })).core, 100); await no(go('kim01', 'claim', { i: 1 })); await no(go('kim01', 'claim', { i: 0 })); await no(go('kim01', 'claim', { i: '__proto__' })); await no(go('lee02', 'claim', { i: 1 }));
    await fight([2, 2], 1); assert.strictEqual((await go('kim01')).clan.rt, 999); await fight([3, 3], 0); c = (await go('kim01')).clan; assert.deepStrictEqual([c.rt, c.log[0].pts, c.log.length], [999, 0, 3], '같은 상대와는 하루 두 번까지만 점수가 걸린다');
    // 클랜 보스전: 클랜 사람 누구나 열고, 열려 있으면 같은 방으로 간다. 순위는 깬 횟수, 같으면 빠른 시간
    await no(go('choi4', 'raid')); assert.strictEqual((await go('lee02', 'raid')).go, 'p-8888'); assert.strictEqual((await go('kim01', 'raid')).go, 'p-8888'); { const k = await go('kim01'); assert.strictEqual(k.clan.raid, 'p-8888'); assert(k.inv.some(v => v.raid && v.room === 'p-8888')); }
    await api.addRaid({ no: sky, n: 2, ms: 90000, ids: ['park3', 'choi4'] }); await api.addRaid({ no: kim, n: 2, ms: 200000, ids: ['kim01', 'lee02'] }); assert.deepStrictEqual((await go('kim01', 'raids')).raids.map(o => [o.tag, o.w, o.ms]), [['SKY', 1, 90000], ['BG', 1, 200000]], '횟수가 같으면 빠른 쪽이 위');
    await api.addRaid({ no: kim, n: 2, ms: 150000, ids: ['kim01'] }); { const r = await go('kim01', 'raids'); assert.deepStrictEqual(r.raids.map(o => [o.tag, o.w, o.ms]), [['BG', 2, 150000], ['SKY', 1, 90000]]); assert.deepStrictEqual(r.men.map(o => o.w), [2, 1]); assert(!ids.some(id => JSON.stringify(r).includes(id)), '로그인 아이디가 새어 나감'); }
    await go('park3', 'leave'); wars.clear();
    await go('kim01', 'leave'); assert((await go('lee02')).clan.lead, '클랜장이 나가면 다음 사람이 잇는다'); await go('choi4', 'join', { no: clans[0].no }); await go('lee02', 'leave');
    assert.strictEqual((await go('lee02', 'find', { q: '' })).clans.length, 0); assert.strictEqual((await go('choi4')).ask, null);
    { // 스킨 선물: 친구에게만, 하루 한 번, 코어는 한 번만 빠지고 스킨은 한 번만 생긴다. 그사이 얻은 스킨이면 보낸 사람이 돌려받는다
      const s2 = require('./social').social(store, async t => t, { all: () => new Map(), war: () => null, raid: () => null, poke() {} }, refuse, { change: async (id, f, put) => { const was = (await store.byId(id)).bag, b = structuredClone(was); if (f(b) !== false && !await put(id, was, b)) throw Error('겹침'); return b; }, full: async (id, b) => b });
      const go = (tok, act, d) => s2.social({ tok, act, ...d }), bag = async id => (await store.byId(id)).bag, make = async (id, c, own = {}) => { await store.bagOf(id, { c, own }); return (await go(id)).code; };
      const A = await make('gift1', 3000), B = await make('gift2', 0, { '1rifle': 1 }), C = await make('gift3', 100), g = { code: B, k: 6, w: 'rifle' };
      played = 10; await no(go('gift1', 'give', g)); for (const id of ['gift1', 'gift3']) { await go(id, 'ask', { code: B }); await go('gift2', 'yes', { code: id === 'gift1' ? A : C }); }
      played = 9; await no(go('gift1', 'give', g)); played = 10;
      for (const o of [{ k: 1 }, { k: 19 }, { k: 3 }, { k: 93, w: 'dmr' }, { k: '6' }, { w: 'rifleb' }, { w: '__proto__' }]) await no(go('gift1', 'give', { ...g, ...o })); await no(go('gift3', 'give', g)); assert.strictEqual((await bag('gift1')).c, 3000);
      const two = await Promise.allSettled([go('gift1', 'give', g), go('gift1', 'give', { ...g, w: 'smg' })]); assert.deepStrictEqual(two.map(r => r.status), ['fulfilled', 'rejected']); assert.strictEqual(two[0].value.bag.c, 2500); assert.strictEqual((await bag('gift1')).c, 2500);
      const [box] = (await go('gift2')).gifts; assert.deepStrictEqual([box.k, box.w, 'a' in box], [6, 'rifle', false]); await no(go('gift3', 'open', { no: box.no }));
      const open = await Promise.allSettled([go('gift2', 'open', { no: box.no }), go('gift2', 'open', { no: box.no })]); assert.deepStrictEqual(open.map(r => r.status), ['fulfilled', 'rejected']); assert.deepStrictEqual(open[0].value.got, [{ k: 6, w: 'rifle' }]); assert((await bag('gift2')).own['6rifle']); assert.strictEqual((await go('gift2')).gifts.length, 0);
      await store.bagOf('gift3', { c: 500, own: {} }); await no(go('gift3', 'give', g)); await go('gift3', 'give', { ...g, w: 'smg' }); await store.bagOf('gift2', { c: 0, own: { '6smg': 1 } }); const back = await go('gift2', 'open', { no: (await go('gift2')).gifts[0].no }); assert(!back.got && back.msg); assert.deepStrictEqual([(await bag('gift3')).c, (await bag('gift2')).c, back.gifts.length], [500, 0, 0]);
    }
    const fast = await Promise.allSettled(Array.from({ length: 45 }, () => go('choi4', 'unjoin'))); assert(fast.some(r => r.reason?.code === 429));
    console.log('친구와 클랜 점검 통과 (' + name + ')');
  };
  await run(memory(), '메모리');
  if (process.env.TEST_DATABASE_URL) { // 다른 시험과 표를 만드는 때가 겹치지 않게 따로 둔 자리(social_test)에서 본다
    const at = 'social_test', pool = new (require('pg').Pool)({ connectionString: process.env.TEST_DATABASE_URL, options: '-c search_path=' + at }), q = (s, v) => pool.query(s, v); await q(`DROP SCHEMA IF EXISTS ${at} CASCADE`); await q(`CREATE SCHEMA ${at}`); await q("CREATE TABLE accounts (id text PRIMARY KEY, bag jsonb NOT NULL DEFAULT '{}'); " + TABLES);
    await run({ ...socialStore(q), byId: async id => (await q('SELECT bag FROM accounts WHERE id = $1', [id])).rows[0], bagOf: (id, b) => q('INSERT INTO accounts (id, bag) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET bag = excluded.bag', [id, b]) }, 'Postgres'); await pool.end(); }
})().catch(e => { console.error(e); process.exit(1); });

(async () => { // 시즌 패스: 이긴 만큼만 열리고, 한꺼번에 눌러도 한 번만 받고, 받은 뽑기와 뽑기권을 쓸 수 있고, 시즌이 끝나면 승리 수가 멈춘다
  const Q = require('./pass'), P = require('./prize'), A = require('./accounts'), w = {}; new Function('window', fs.readFileSync(path.join(__dirname, 'public/cards.js'), 'utf8'))(w); const { CARDS, TITLES } = w.cardBook(['bolt'], x => x);
  assert.deepStrictEqual(Q.S1.R.map(r => [r.k, r.n || r.t || r.id, ...r.and ? [r.and.id] : []].join()), 'core,100 draw,2 title,921 core,200 pick,,311 draw,3 tick,2 core,300 title,922 pick,,83sniper core,400 draw,5 card,312 draw,20'.split(' '), '재혁 님이 정한 보상표');
  assert.strictEqual(Q.S1.R.findIndex(r => r.and?.k === 'gun') + 1, P.WINS); for (const S of [Q.S1, Q.S2, Q.S3, Q.S4, Q.S5]) S.R.forEach((c, i) => { for (const r of [c, c.and || {}]) { const o = r.k === 'card' ? CARDS[r.id] : r.k === 'title' ? TITLES[r.id] : null; if (o) assert(o.pass && !o.cost && o.how === `시즌 ${S.sn} 패스 ${i + 1}승` && (!!o.from === (S.sn > 1)), '배너와 칭호의 글이 보상표와 다르다'); } });
  assert.deepStrictEqual(Q.S2.R.map(r => [r.k, r.n || r.t || r.id, ...r.and ? [r.and.id] : []].join()), 'core,300,923 pick, char,zero tick,2,924 draw,32,313 gun,84shotgun'.split(' ')); assert.deepStrictEqual(Q.S3.R.map(r => [r.k, r.n || r.t || r.id, ...r.and ? [r.and.id] : []].join()), 'core,300,926 pick, char,haru,314 tick,2,927 draw,32,315 gun,85lmg'.split(' ')); assert.deepStrictEqual(Q.S4.R.map(r => [r.k, r.n || r.t || r.id, ...r.and ? [r.and.id] : []].join()), 'core,300,928 pick, char,sumbi,316 tick,2,929 draw,32,317 gun,86rifle'.split(' ')); assert.deepStrictEqual(Q.S5.R.map(r => [r.k, r.n || r.t || r.id, ...r.and ? [r.and.id] : []].join()), 'core,300,961 pick, char,simji,318 tick,2,962 draw,32,319 gun,94dmr'.split(' ')); if (Q.READY < 3) console.log(Q.READY < 2 ? '알림: 제로 캐릭터나 인버스가 아직 없어 시즌 2 패스는 12월 30일에 열리지 않는다' : '알림: 하루나 시즌 3 기관총이 아직 없어 시즌 3 패스는 1월 5일에 열리지 않는다');
  const run = async (mk, name) => {
    const { store, wins } = await mk(), live = { gear() {}, won() {}, poke() {}, each() {}, all: () => new Map() }, api = A.accounts(store, live, () => Date.parse(P.END + 'T00:00:00+09:00') - 36e5), no = (p, code = 400) => assert.rejects(p, e => e.code === code && !!e.msg);
    const { tok } = await api.enter({ id: 'pass1', pw: 'secret1', bag: { ch: { zero: 1, haru: 1, sumbi: 1, simji: 1 }, cs: { c311: 1, t923: 1 }, dr: 999, pk: 9, tg: { 2: 9 }, sp: { 1: 1 }, fu: 900, c: 5000 } }), go = i => api.pass({ tok, i }), bag = async () => (await store.byId('pass1')).bag; { const b = await bag(); assert.deepStrictEqual([b.c, b.dr, b.tg, b.sp, b.fu, b.ch, b.cs, b.pk], [0, 0, {}, {}, 0, {}, {}, 0], '화면이 지어낸 뽑기와 코어는 받지 않는다'); }
    let v = await go(); assert.deepStrictEqual([v.w, v.R.length, v.R.some(r => r.got)], [0, 14, false]); assert.strictEqual((await api.pass({})).w, 0); await no(api.pass({ tok: 'x' }), 401); await no(go(0));
    await wins(7); assert.strictEqual((await go()).w, 7); for (const i of [7, 14, -1, 1.5, '0', '__proto__', 99]) await no(go(i));
    const all = await Promise.allSettled([0, 1, 2, 3, 4, 5, 6, 0, 1, 3, 5, 6, 0, 0, 0].map(go)); assert.strictEqual(all.filter(r => r.value).length, 7, '한꺼번에 눌러도 칸마다 한 번'); let b = await bag(); assert.deepStrictEqual([b.c, b.dr, b.tg, b.cs, b.sp], [300, 5, { 2: 1 }, { t921: 1, c311: 1 }, { 1: 127 }]);
    await api.save({ tok, bag: { sp: {}, pk: 9, dr: 99, tg: { 4: 5 }, cs: {}, cd: 311, tt: 921 } }); b = await bag(); assert.deepStrictEqual([b.sp, b.dr, b.tg, b.cd], [{ 1: 127 }, 5, { 2: 1 }, 311], '화면이 받은 표시를 지우지 못한다'); await no(go(0));
    const g = await api.gearOf('pass1'); assert(!g.no.c311 && !g.no.t921 && g.no.c312 && g.no.t922, '안 받은 배너와 칭호는 남에게 보이지 않는다');
    const buy = d => api.shop({ tok, ...d }), { SKINS } = new Function(html.slice(html.indexOf('// SKINS-BEGIN'), html.indexOf('// SKINS-END')) + '; return { SKINS };')(); let r = await buy({ op: 'ticket', t: 2 }); assert.strictEqual(SKINS[r.got[0].k - 1].t, 2); assert.strictEqual(r.bag.tg[2], 0); await no(buy({ op: 'ticket', t: 2 })); await buy({ op: 'ticket', t: 4 }); await no(buy({ op: 'ticket', t: 4 }));
    await buy({ op: 'draw', n: 10, free: true }); for (let i = 0; i < 5; i++) r = await buy({ op: 'draw', n: 1, free: true }); assert.deepStrictEqual([r.bag.c, r.bag.fu], [300, 15]); await no(buy({ op: 'draw', n: 1, free: true }));
    { const t = Date.parse(P.END + 'T00:00:00+09:00'), ai = now => Q.win(store, { id: 'pass1', w: 0, pw: 1 }, now, 1); await ai(t - 1); await ai(t); assert.strictEqual((await go()).w, 8, 'AI를 이긴 것은 시즌 1이 끝나기 전까지 더한다'); await wins(8); assert.strictEqual((await go()).w, 9); assert(!(await store.prizesOf('pass1')).includes(P.ZERO), '9승'); await buy({ op: 'solo' }); assert.strictEqual((await go()).w, 10, '연습전에서 이긴 것도 센다'); await no(buy({ op: 'solo' })); assert.strictEqual((await go()).w, 10); assert((await store.prizesOf('pass1')).includes(P.ZERO), 'AI 승리를 더해 10승이면 제로'); }
    { const t = Date.parse('2027-01-02T00:00:00+09:00'), ai = now => Q.win(store, { id: 'pass5', w: 0, pw: 1 }, now, 2), n = sn => store.passWins('pass5', sn); for (let i = 0; i < 7; i++) await ai(t); assert.strictEqual(await n(2), 5, 'AI를 이긴 것은 하루 5승까지'); await Q.win(store, { id: 'pass5', w: 1, pw: 1 }, t, 2); assert.strictEqual(await n(2), 6, '사람을 이긴 것은 한도가 없다'); await ai(t + 864e5 - 1); assert.strictEqual(await n(2), 6); await ai(t + 864e5); assert.strictEqual(await n(2), 7, '한국 시간 0시에 새로 센다'); const u = Date.parse('2026-12-27T12:00:00+09:00'); for (let i = 0; i < 7; i++) await ai(u); assert.strictEqual(await n(1), 5, '시즌 1도 하루 5승까지'); }
    await wins(13); v = await go(); assert(v.w === 15 && v.R.length === 14 && !v.R[13].got); await no(go(14)); for (let i = 7; i < 14; i++) await go(i); b = await bag(); assert.deepStrictEqual([b.c, b.dr, b.sp, b.pk], [1020, 30, { 1: 16383 }, 2]);
    for (const id of ['zero', 'haru', 'sumbi', 'simji', 'bolt', 'nobody', 'constructor']) await no(buy({ op: 'char', id, pick: true })); { const two = await Promise.allSettled(['grav', 'grav', 'iron', 'moth'].map(id => buy({ op: 'char', id, pick: true }))); assert.strictEqual(two.filter(r => r.value).length, 2, '선택권 두 장으로 두 명만'); } b = await bag(); assert.deepStrictEqual([b.pk, b.c, Object.keys(b.ch).length], [0, 1020, 2]);
    r = await buy({ op: 'draw', n: 10, free: true }); assert.strictEqual(r.bag.c, 1020);
    { const t = Date.parse(P.END + 'T00:00:00+09:00'), W = (n, now = t, ready = 3) => Q.win(store, { id: 'pass1', w: 1, pw: n }, now, ready), s2 = (now, ready = 3) => Q.pass(store, async () => 'pass1', async (id, f) => { const { bag: was } = await store.byId(id), b = structuredClone(was); if (f(b) !== false && !await store.swapBag(id, was, b)) throw Error('겹침'); return b; }, async (id, b) => b, (code, msg) => Object.assign(new Error(msg), { code, msg }), () => now, ready).pass;
      await W(1, t - 1); let go2 = s2(t - 1), v = await go2({ tok: 'a' }); assert.deepStrictEqual([v.sn, v.w, v.over], [1, 15, false], '시즌 2가 시작하기 전에는 시즌 1'); assert(!JSON.stringify(v).includes('zero') && !JSON.stringify(v).includes(P.INVERSE)); await no(go2({ tok: 'a', i: 0, sn: 2 })); assert.strictEqual((await s2(t, 1)({ tok: 'a' })).sn, 1, '제로와 인버스가 게임에 없으면 열리지 않는다');
      go2 = s2(t); v = await go2({ tok: 'a' }); assert.deepStrictEqual([v.sn, v.w, v.over, v.old], [2, 0, false, 0], '0승부터 다시 센다'); await W(0); for (let i = 0; i < 3; i++) await W(1); v = await go2({ tok: 'a' }); assert.strictEqual(v.w, 3, '같은 상대만 되풀이한 승리는 세지 않는다'); await no(go2({ tok: 'a', i: 3 }));
      const c = (await bag()).c; v = await go2({ tok: 'a', i: 2, sn: 2 }); b = await bag(); assert.deepStrictEqual([b.ch.zero, b.sp, v.R[2].got], [1, { 1: 16383, 2: 4 }, true]); await no(go2({ tok: 'a', i: 2, sn: 2 })); await go2({ tok: 'a', i: 0, sn: 2 }); assert.strictEqual((await bag()).c, c + 300);
      v = await go2({ tok: 'a', sn: 1 }); assert.deepStrictEqual([v.sn, v.now, v.w, v.over], [1, 2, 15, true], '끝난 시즌 1도 볼 수 있다'); await no(go2({ tok: 'a', i: 0, sn: 1 }));
      for (let i = 0; i < 2; i++) await W(1); assert(!(await store.prizesOf('pass1')).includes(P.INVERSE), '5승'); await W(1); await W(1); assert((await store.prizesOf('pass1')).includes(P.INVERSE), '6승이면 인버스'); assert.strictEqual((await go2({ tok: 'a' })).w, 7); await no(go2({ tok: 'a', i: 5, sn: 2 })); b = await bag(); { const { dr, pk, tg } = b; for (const i of [3, 4]) await go2({ tok: 'a', i, sn: 2 }); b = await bag(); assert.deepStrictEqual([b.dr - dr, b.pk - pk, b.tg[2] - (tg[2] || 0), b.cs.t924, b.cs.c313], [32, 0, 1, 1, 1], '한 칸의 두 보상을 함께 준다'); } { const z = Date.parse(Q.S2.end + 'T00:00:00+09:00'), at2 = async n => { const v = await s2(n, 2)({ tok: 'a' }); return [v.sn, v.w, v.over]; }; await W(1, z - 1); assert.deepStrictEqual(await at2(z - 1), [2, 8, false]); await W(1, z, 2); assert.deepStrictEqual(await at2(z), [2, 8, true], '시즌 2가 끝난 뒤의 승리는 세지 않는다'); 
        const go3 = s2(z); v = await go3({ tok: 'a' }); assert.deepStrictEqual([v.sn, v.w, v.over, v.old, v.os], [3, 0, false, 1, 2], '시즌 3은 0승부터, 시즌 2에서 안 받은 칸이 남아 있다'); v = await go3({ tok: 'a', i: 1, sn: 2 }); assert.deepStrictEqual([v.sn, v.now, v.old], [2, 3, 0], '끝난 시즌 2의 칸도 받는다'); await no(go3({ tok: 'a', i: 0 }));
        for (let i = 0; i < 5; i++) await W(1, z); assert(!(await store.prizesOf('pass1')).includes(P.DUSK), '5승'); await W(1, z); assert((await store.prizesOf('pass1')).includes(P.DUSK), '6승이면 시즌 3 기관총'); await go3({ tok: 'a', i: 2, sn: 3 }); b = await bag(); assert.deepStrictEqual([b.cs.c314, b.ch.haru], [1, 1]); const e = Date.parse(Q.S3.end + 'T00:00:00+09:00'); await W(1, e); v = await s2(e)({ tok: 'a' }); assert.deepStrictEqual([v.sn, v.w, v.over], [3, 6, true]); await W(1, e, 4); const go4 = s2(e, 4); v = await go4({ tok: 'a' }); assert.deepStrictEqual([v.sn, v.w, v.over], [4, 1, false], '시즌 4도 0승부터'); for (let i = 0; i < 5; i++) await W(1, e, 4); assert((await store.prizesOf('pass1')).includes(P.BREATH), '6승이면 시즌 4 돌격소총'); await go4({ tok: 'a', i: 2, sn: 4 }); b = await bag(); assert.deepStrictEqual([b.cs.c316, b.ch.sumbi], [1, 1]); } assert(!(await store.prizes()).some(r => r.id === 'pass1'), '대회 상품 목록에는 안 나온다'); }
    await store.end?.(); console.log('시즌 패스 점검 통과 (' + name + ')');
  };
  await run(async () => { const won = new Set(), rows = new Map(), W = {}, C = {}, find = t => [...rows.values()].find(r => r.tok === t); return { wins: async n => { W.pass1 = n; }, store: { add: async (id, pw, tok, bag) => !rows.has(id) && !!rows.set(id, { id, pw, tok, bag }), byId: async id => rows.get(id), byTok: async t => find(t), setTok: async (id, t) => { rows.get(id).tok = t; }, stats: async () => [], prizesOf: async id => [...won].filter(k => k.startsWith(id + ' ')).map(k => k.split(' ')[1]),
    swapBag: async (id, was, bag) => { await null; const r = rows.get(id), ok = JSON.stringify(r.bag) === JSON.stringify(was); if (ok) r.bag = structuredClone(bag); return ok; }, copyPass: async id => { C[id] = (W[id] || 0) + (C[id + '0'] || 0); if (C[id] >= P.WINS) won.add(id + ' ' + P.ZERO); }, addAi: async (id, day) => { if ((C[id + -day] = (C[id + -day] || 0) + 1) > 5) return; for (const k of [id, id + '0']) C[k] = (C[k] || 0) + 1; }, addPass: async (id, s, ai) => { if (ai && (C[id + -ai] = (C[id + -ai] || 0) + 1) > 5) return; if ((C[id + s.sn] = (C[id + s.sn] || 0) + 1) >= s.R.length) won.add(id + ' ' + s.R.at(-1).id); }, passWins: async (id, sn) => C[sn > 1 ? id + sn : id] || 0, prizes: async () => [] } }; }, '메모리');
  { let t = Date.parse(P.END + 'T00:00:00+09:00') - 1000, w = 3, c = 0; const bag = { c: 0, sp: {}, cs: {}, tg: {}, dr: 0 }, api = Q.pass({ copyPass: async () => { c = w; }, passWins: async () => c, byId: async () => ({ bag }) }, async t => t, async (id, f) => (f(bag), bag), async (id, b) => b, (code, msg) => Object.assign(new Error(msg), { code, msg }), () => t, 1); // 시즌 2가 아직 열리지 않을 때
    await api.pass({ tok: 'a' }); t += 1000; w = 9; const v = await api.pass({ tok: 'a' }); assert.deepStrictEqual([v.w, v.over], [3, true], '시즌이 끝난 뒤의 승리는 세지 않는다'); await api.pass({ tok: 'a', i: 0 }); assert.strictEqual(bag.c, 100, '끝난 뒤에도 열린 칸은 받을 수 있다'); }
  for (const s of [Q.S2, Q.S3, Q.S4, Q.S5]) { // 시즌 총은 그 시즌의 마지막 순간까지만 새로 받는다. 이미 받은 사람은 계속 가진다
    const end = Date.parse(s.end + 'T00:00:00+09:00'), gun = s.R.at(-1).id, n = { a: s.R.length - 1, b: s.R.length - 1 }, won = {}, store = { addPass: async (id, x) => { if (x === s && ++n[id] >= s.R.length) won[id] = gun; } };
    assert.strictEqual(s.R.at(-1).k, 'gun'); await Q.win(store, { id: 'a', w: 1, pw: 1 }, end - 1, 5); await Q.win(store, { id: 'b', w: 1, pw: 1 }, end, 5); await Q.win(store, { id: 'b', w: 1, pw: 1 }, end + 30 * 864e5, 5); assert.deepStrictEqual([won, n.b], [{ a: gun }, s.R.length - 1], s.sn + '번째 시즌이 지나면 총을 새로 받지 못한다'); assert.strictEqual(P.withPrizes({ own: {}, eq: {} }, [won.a]).own[gun], 1); }
  assert(P.SEAL.includes(`now() < '${Q.S1.end}T00:00:00+09:00'`), '시즌 1의 제로도 시즌이 지나면 새로 적지 않는다');
  if (process.env.TEST_DATABASE_URL) await run(async () => { const store = A.pgStore(process.env.TEST_DATABASE_URL), pool = new (require('pg').Pool)({ connectionString: process.env.TEST_DATABASE_URL }); await store.byId('pass1'); await pool.query("DELETE FROM accounts WHERE id = 'pass1'; DELETE FROM stats WHERE id = 'pass1'; DELETE FROM pass WHERE id IN ('pass1', 'pass5'); DELETE FROM prizes WHERE id = 'pass1'"); store.end = () => pool.end();
    return { store, wins: async n => { await pool.query("INSERT INTO stats (id, ch, nm, w) VALUES ('pass1', 'bolt', 'p', $1) ON CONFLICT (id, ch) DO UPDATE SET w = $1", [n]); } }; }, 'Postgres');
})().catch(e => { console.error(e); process.exit(1); });

(async () => { // 오늘의 퀘스트: 무엇을 세는지, 채워야 받는지, 한 번만 받는지, 날이 바뀌면 새로 시작하는지. TEST_DATABASE_URL이 있으면 실제 Postgres로도 본다
  const { daily, dailyStore, TABLE, questsOf } = require('./daily'), H = 3600000, src = fs.readFileSync(path.join(__dirname, 'rules.js'), 'utf8');
  for (let d = 0; d < 60; d++) for (const g of questsOf(d)) for (const k of g.k) assert(src.includes(`, '${k}'`), 'rules.js가 세지 않는 퀘스트: ' + k);
  const K = { key: sb.ADMIN_KEY }, s = sb.newRoom(), id = sb.step(s, '', {}, [{ t: 'pick', team: 0, char: 'bolt' }], 1000).id; sb.step(s, '', K, [{ t: 'bot', team: 1 }, { t: 'start', map: 'depot' }], 1000);
  const p = s.pl[id], count = () => JSON.parse(JSON.stringify(sb.daily(s))); s.sc = [6, 0]; p.sn = 9; sb.finish(s, 0, '', 2000); assert.deepStrictEqual(count(), [], '로그인하지 않은 사람');
  p.acct = 'kim'; assert.deepStrictEqual(count().map(r => [r.id, r.n.g, r.n.w]), [['kim', 1, 1]], 'AI와 한 경기도 센다'); s.pl.x = { ...p, sn: 7 }; assert.strictEqual(count().length, 1, '한 계정의 창 둘'); delete s.pl.x;
  p.sn = 5; assert.deepStrictEqual(count(), [], '라운드마다 한 발도 안 쏜 사람'); p.sn = 9; s.cut = 1; assert.deepStrictEqual(count(), [], '한 사람이 양 팀에 들어간 경기'); s.cut = 0; s.gid++; assert.deepStrictEqual(count(), [], '지난 경기의 것');
  const run = async (store, name) => {
    let now = Date.UTC(2026, 11, 22, 14, 59); const pokes = [], api = daily(store, async t => t || null, { poke: i => pokes.push(i) }, (code, msg) => Object.assign(new Error(msg), { code, msg }), () => now), no = (q, code = 400) => assert.rejects(q, e => e.code === code && !!e.msg);
    const fill = (id, share) => { const n = {}; for (const g of questsOf(Math.floor((now + 9 * H) / 864e5))) for (const k of g.k) n[k] = Math.max(n[k] || 0, Math.ceil(g.to * share)); return api.addDaily([{ id, n }]); };
    await no(api.daily({}), 401); let v = await api.daily({ tok: 'kim' }); assert.deepStrictEqual(v.goals.map(g => [g.at, g.core, g.got]), [[0, 30, false], [0, 50, false], [0, 70, false], [0, 50, false]]); assert.strictEqual(v.left, 60000);
    await no(api.daily({ tok: 'kim', i: 0 })); await fill('kim', .5); assert.deepStrictEqual(pokes, ['kim']); await no(api.daily({ tok: 'kim', i: 2 })); await fill('kim', .5); await no(api.daily({ tok: 'lee', i: 0 }));
    for (const i of ['0', '__proto__', -1, 4, 1.5]) await no(api.daily({ tok: 'kim', i }));
    const all = await Promise.allSettled([0, 1, 2, 3, 0, 1, 2, 3, 0, 3].map(i => api.daily({ tok: 'kim', i }))); assert.strictEqual(all.reduce((c, r) => c + (r.value?.core || 0), 0), 200, '한꺼번에 눌러도 하루 200까지'); assert((await api.daily({ tok: 'kim' })).goals.every(g => g.got));
    now += 60000; v = await api.daily({ tok: 'kim' }); assert(v.goals.every(g => !g.at && !g.got) && v.left === 24 * H, '한국 시각 0시에 새로 시작한다'); await no(api.daily({ tok: 'kim', i: 3 }));
    console.log('오늘의 퀘스트 점검 통과 (' + name + ')');
  };
  const M = new Map(), at = (id, day) => id + day; await run({ day: async (id, d) => M.get(at(id, d)), addDay: async (id, d, n) => { const o = M.get(at(id, d)) || { a: 0, b: 0, c: 0, got: 0 }; M.set(at(id, d), o); [...'abc'].forEach((k, i) => { o[k] += n[i]; }); }, takeDay: async (id, d, bit) => { const o = M.get(at(id, d)); return !(o.got & bit) && !!(o.got |= bit); } }, '메모리');
  if (process.env.TEST_DATABASE_URL) { const pool = new (require('pg').Pool)({ connectionString: process.env.TEST_DATABASE_URL }); await pool.query('DROP TABLE IF EXISTS daily; ' + TABLE); await run(dailyStore((q, v) => pool.query(q, v)), 'Postgres'); await pool.end(); }
})().catch(e => { console.error(e); process.exit(1); });

(async () => { // 주간 신문: 사람끼리 한 경기의 장면만 싣고, 기록은 더하고 장면은 가장 극적인 것만 남기고, 월요일 0시에 새 호가 나오고, 아이디는 내보내지 않는다. TEST_DATABASE_URL이 있으면 실제 Postgres로도 본다
  const { weekly, weeklyStore, TABLE } = require('./weekly'), row = o => JSON.parse(JSON.stringify(o)), K = { key: sb.ADMIN_KEY }, s = sb.newRoom(), join = t => sb.step(s, '', { dev: 'dev' + t }, [{ t: 'pick', team: t, char: t ? 'haze' : 'bolt' }], 1000).id, a = join(0), b = join(1), P = s.pl;
  sb.step(s, '', K, [{ t: 'start', map: 'mill' }], 1000); s.vs = 1; P[a].n = '하나'; P[b].n = '두리'; P[a].dev = 'd1'; P[b].dev = 'd2'; P[a].sn = P[b].sn = 20; P[a].k = 12; s.sc = [6, 4]; s.rd = 10; s.gap = [3, 1]; s.ft = [[a, 1, 3, 0], [a, 3, 2, 2], [a, 2, 1, 1], [b, 2, 3, 3], ['gone', 1, 5, 0]]; sb.ct(s, P[a], 'k', 12); sb.ct(s, P[a], 'dm', 900.4);
  sb.finish(s, 0, '', 2000); assert.deepStrictEqual(row(sb.weekNews(s)), [], '로그인하지 않은 사람뿐'); P[a].acct = 'kimid'; P[b].acct = 'leeid';
  const rows = row(sb.weekNews(s)), of = (id, k) => rows.find(r => r.id === id && r.k === k); assert.deepStrictEqual([of('', 'n').v, of('', 'm_mill').v, of('kimid', 'k').v, of('kimid', 'dm').v, of('kimid', 'w').v, of('leeid', 'w')], [1, 1, 12, 900, 1, undefined]);
  assert.deepStrictEqual(rows.filter(r => r.x).map(r => [r.id, r.k, r.v, r.x.n, r.x.vs]), [['kimid', 'ace', 72, 2, 2], ['kimid', 'mk', 32, 12, 0], ['kimid', 'cb', 49, 3, 0], ['kimid', 'nd', 42, 12, 0], ['leeid', 'cl', 56, 0, 3]]); assert.deepStrictEqual(of('leeid', 'cl').x, { c: 'haze', m: 'mill', sc: [4, 6], n: 0, vs: 3 }, '진 쪽에서 본 점수');
  s.vs = 0; assert.deepStrictEqual(row(sb.weekNews(s)), [], 'AI와 한 경기'); s.vs = 1; s.cut = 1; assert.deepStrictEqual(row(sb.weekNews(s)), [], '한 사람이 양 팀에'); sb.begin(s, 'mill', 90000); assert.strictEqual(s.ft.length, 0, '새 경기는 빈 채로');
  const run = async (store, name) => {
    let now = Date.parse('2026-12-27T23:58:00+09:00'); const api = weekly(store, async t => t || null, (code, msg) => Object.assign(new Error(msg), { code, msg }), () => now); await assert.rejects(api.weekly({}), e => e.code === 401);
    let d = await api.weekly({ tok: 'kimid' }); assert.deepStrictEqual([d.no, d.last, d.n, d.acts, new Date(d.from).toISOString()], [1, 1, 0, [], '2026-12-20T15:00:00.000Z']); await api.addWeek([]); await api.addWeek(rows); await api.addWeek(rows.map(r => r.x ? { ...r, v: r.v - 1, x: { ...r.x, n: 99 } } : r));
    now += 61000; d = await api.weekly({ tok: 'kimid' }); assert.deepStrictEqual([d.n, d.men, d.tops.find(t => t[0] === 'k')[1], d.chs, d.maps], [2, 2, [{ nm: '하나', v: 24, me: true }], [['bolt', 2], ['haze', 2]], [['mill', 2]]]); assert.deepStrictEqual(d.acts.map(o => [o.k, o.nm, o.v]), [['ace', '하나', 72], ['cl', '두리', 56], ['cb', '하나', 49], ['nd', '하나', 42], ['mk', '하나', 32]], '극적인 것부터'); assert(d.acts.every(o => o.x.n !== 99), '덜 극적인 장면은 바꾸지 않는다'); assert(!/kimid|leeid/.test(JSON.stringify(d)), '아이디는 내보내지 않는다');
    await api.addWeek([{ k: 'ace', id: 'leeid', nm: '두리', v: 90, x: rows.find(r => r.x).x }]); now += 61000; d = await api.weekly({ tok: 'leeid' }); assert.deepStrictEqual([d.no, d.last, d.acts[0].nm], [1, 2, '두리'], '새 주에 경기가 없으면 지난 호'); assert.strictEqual((await api.weekly({ tok: 'leeid', no: 2 })).n, 0);
    await api.addWeek(rows); now += 61000; d = await api.weekly({ tok: 'kimid' }); assert.deepStrictEqual([d.no, d.n], [2, 1], '월요일 0시부터 새 호'); assert.strictEqual((await api.weekly({ tok: 'kimid', no: 1 })).n, 2); for (const no of [0, 3, -1, '1', 1.5]) assert.strictEqual((await api.weekly({ tok: 'kimid', no })).no, 2);
    const src = fs.readFileSync(path.join(__dirname, 'public/paper.js'), 'utf8'); for (const k of ['ace', 'cl', 'dl', 'mk', 'cb', 'nd', 'pw', 'ot']) assert(src.includes(`    ${k}: ({ nm, x })`) && sb.weekNews.toString().includes(`add('${k}'`), '기사 글이 없는 장면 ' + k);
    console.log('주간 신문 점검 통과 (' + name + ')');
  };
  const M = new Map(); await run({ addWeek: async (wk, L) => { for (const r of L) { const k = [wk, r.k, r.id].join(), o = M.get(k); M.set(k, o && r.x && r.v <= o.v ? o : { wk, x: null, ...r, v: r.v + (o && !r.x ? o.v : 0) }); } }, weekRows: async wk => [...M.values()].filter(r => r.wk === wk).sort((a, b) => b.v - a.v) }, '메모리');
  if (process.env.TEST_DATABASE_URL) { const pool = new (require('pg').Pool)({ connectionString: process.env.TEST_DATABASE_URL }); await pool.query('DROP TABLE IF EXISTS weekly; ' + TABLE); await run(weeklyStore((q, v) => pool.query(q, v)), 'Postgres'); await pool.end(); }
})().catch(e => { console.error(e); process.exit(1); });

{ // 에이스와 클러치: 누구에게, 1대 몇으로, 언제 나오고 다음 라운드를 얼마나 미루는가
  const K = { key: sb.ADMIN_KEY }, room = (a, b) => { const s = sb.newRoom(), T = [[], []]; [a, b].forEach((n, t) => { for (let i = 0; i < n; i++) T[t].push(sb.step(s, '', {}, [{ t: 'pick', team: t, char: ['bolt', 'iron', 'haze', 'sona', 'gard'][i] }], 1000).id); }); sb.step(s, '', K, [{ t: 'start', map: 'depot' }], 1000); s.ph = 'live'; s.end = 1e9;
    const go = (at = 2000) => { const n = s.ev.length; sb.step(s, '', {}, [], at); return s.ev.slice(n).filter(e => e.t === 'feat').map(e => e.v.join()).join(' '); }, kill = (by, q, at = 2000) => { sb.hurt(s, s.pl[by], s.pl[q], 999, 'rifle', 'body', at); return go(at); }; go(); return { s, A: T[0], B: T[1], go, kill }; };
  const bests = s => JSON.parse(JSON.stringify(s.ev.filter(e => e.t === 'best').map(e => e.v)));
  { const { s, A, B, kill } = room(3, 3); assert.strictEqual(kill(A[0], B[0]) + kill(A[0], B[1]), ''); assert.strictEqual(kill(A[0], B[2]), [A[0], 1, 3, 0].join(), '에이스'); assert.deepStrictEqual(bests(s), [], '에이스가 이미 배너를 보여 준다'); assert.strictEqual(s.end - 2000, 4700); }
  { const { s, A, B, kill } = room(3, 3); s.pl[A[0]].eq = { pistol: 19 }; kill(A[0], B[0]); kill(A[0], B[1]); assert(kill(A[0], B[2])); assert.strictEqual(s.end - 2000, 4500 + 4700, '스킨 마무리 다음에 이어서'); }
  { const { s, A, B, kill } = room(3, 3); kill(A[0], B[0]); kill(A[1], B[1]); assert.strictEqual(kill(A[0], B[2]), '', '나눠 잡으면 에이스가 아니다'); assert.strictEqual(s.end - 2000, 4000); assert.deepStrictEqual(bests(s), [[A[0], 2, 200, 0]], '라운드 최고 선수'); }
  { const { s, A, B, kill } = room(3, 3); s.pl[A[0]].eq = { pistol: 19 }; kill(A[1], B[1]); kill(A[0], B[0]); kill(A[0], B[2]); assert.strictEqual(s.end - 2000, 4500 + 4000, '스킨 마무리 다음에 최고 선수'); }
  { const { s, go } = room(2, 2); s.end = 1500; go(); assert.strictEqual(s.ph, 'end'); assert.deepStrictEqual(bests(s), [], '아무도 한 일이 없으면 없다'); }
  { const { s, A, B, go } = room(2, 2); for (const [by, q] of [[A[0], B[0]], [B[1], A[1]]]) sb.hurt(s, s.pl[by], s.pl[q], 40, 'rifle', 'body', 1500); s.end = 1500; go(); assert.deepStrictEqual(bests(s), [[s.sc[0] ? A[0] : B[1], 0, 40, 0]], '같으면 이긴 팀'); s.end = 2100; go(2200); assert.strictEqual(s.pl[A[0]].rdm + s.pl[B[1]].rdm, 0, '라운드마다 새로 센다'); }
  { const { s, A, B, kill, go } = room(2, 2), D = sb.atkTeam(s) ? A : B, T = sb.atkTeam(s) ? B : A; sb.hurt(s, s.pl[T[0]], s.pl[D[0]], 90, 'rifle', 'body', 1500); sb.plant(s, s.pl[T[1]], 1500); sb.defuse(s, s.pl[D[1]], 1600); assert.deepStrictEqual(bests(s), [[D[1], 0, 0, 2]], '해체한 사람'); }
  { const { A, B, kill } = room(3, 3); kill(B[0], A[1]); kill(A[0], B[0]); kill(B[1], A[2]); kill(A[0], B[1]); assert.strictEqual(kill(A[0], B[2]), [A[0], 3, 3, 2].join(), '에이스 클러치: 혼자 남았을 때 둘'); }
  { const { s, A, B, kill, go } = room(2, 3); kill(B[0], A[1]); s.ph = 'planted'; s.end = 5000; assert.strictEqual(go(6000), sb.atkTeam(s) === 0 ? [A[0], 2, 3, 3].join() : '', '장치로 이겨도 클러치'); }
  { const { s, A, B, kill } = room(2, 2); kill(B[0], A[1]); Object.assign(s.pl[A[1]], { al: true, hp: 40 }); kill(A[1], B[0]); assert.strictEqual(kill(A[0], B[1]), '', '되살아난 팀원이 있으면 클러치가 아니다'); }
  { const { A, B, kill } = room(1, 1); assert.strictEqual(kill(A[0], B[0]), '', '1대1 경기에는 없다'); }
  { const { s, A, B, kill } = room(2, 2); kill(A[0], B[0]); const late = sb.step(s, '', {}, [{ t: 'pick', team: 1, char: 'haze' }], 2000).id; s.pl[late].al = false; assert.strictEqual(kill(A[0], B[1]), [A[0], 1, 2, 0].join(), '도중에 들어온 사람은 빼고 센다'); }
  { const { s, A, B, kill } = room(3, 2); kill(A[0], B[0]); s.ph = 'planted'; const d = kill(A[0], B[1]); if (sb.atkTeam(s) === 0) assert.strictEqual(d, [A[0], 1, 2, 0].join()); else { assert.strictEqual(d, ''); s.end = 2500; } }
  console.log('에이스와 클러치, 라운드 최고 선수 점검 통과');
  // 첫 킬, 연속 킬, 복수
  const { s, A, B } = room(3, 3), hit = (by, q) => { const n = s.ev.length; sb.hurt(s, s.pl[by], s.pl[q], 999, 'rifle', 'body', 2000); return s.ev.slice(n).filter(e => e.t === 'spree').map(e => e.v.join()).join(' '); };
  assert.strictEqual(hit(A[0], A[1]), '', '우리 편은 세지 않는다'); assert.strictEqual(hit(A[0], B[0]), [A[0], 1, ''].join(), '첫 킬'); assert.strictEqual(hit(A[2], B[1]), '', '한 번뿐'); assert.strictEqual(hit(A[0], B[2]), [A[0], 2, ''].join(), '연속 킬');
  s.ph = 'end'; s.end = 0; sb.step(s, '', {}, [], 3000); assert.strictEqual(s.ph, 'prep'); s.ph = 'live';
  assert.strictEqual(hit(B[1], A[1]), [B[1], 1, ''].join(), '라운드마다 다시'); assert.strictEqual(hit(B[0], A[0]), [B[0], 0, A[0]].join(), '다음 라운드에 갚아도 복수'); assert.strictEqual(hit(B[1], A[2]), [B[1], 2, A[2]].join(), '연속 킬이면서 복수');
  console.log('첫 킬, 연속 킬, 복수 점검 통과');
}
{ // 결승점 느린 화면: 경기를 끝낸 처치에만, 그만큼 라운드 끝을 늘리고, 테이프가 그 순간을 찾는가
  const K = { key: sb.ADMIN_KEY }, room = (sc, rd) => { const s = sb.newRoom(), T = [0, 0, 1, 1].map((t, i) => sb.step(s, '', {}, [{ t: 'pick', team: t, char: ['bolt', 'iron', 'haze', 'sona'][i] }], 1000).id); sb.step(s, '', K, [{ t: 'start', map: 'depot' }], 1000); s.ph = 'live'; s.end = 1e9; s.sc = sc; s.rd = rd; sb.step(s, '', {}, [], 1100);
    const go = at => { const n = s.ev.length; sb.step(s, '', {}, [], at); return s.ev.slice(n).filter(e => e.t === 'last').map(e => e.v.join()).join(' '); }; return { s, T, go, kill: (by, q, at = 2000) => { sb.hurt(s, s.pl[by], s.pl[q], 999, 'rifle', 'body', at); return go(at); } }; };
  { const { s, T: [a, a2, b, b2], kill, go } = room([5, 2], 7); assert.strictEqual(kill(a, b), ''); assert.strictEqual(kill(a2, b2), [a2, b2].join()); assert.strictEqual(s.end - 2000, 900 + 3700); go(s.end); assert.strictEqual(s.ph, 'over'); assert.strictEqual(s.win, 0); }
  { const { s, T: [a, , b, b2], kill } = room([5, 2], 7); kill(a, b); assert(kill(a, b2)); assert.strictEqual(s.end - 2000, 4700 + 3700, '에이스 다음에'); }
  { const { s, T: [a, a2, b, b2], kill } = room([5, 2], 7); s.pl[a2].eq = { pistol: 19 }; kill(a, b); assert(kill(a2, b2)); assert.strictEqual(s.end - 2000, 4500 + 3700, '스킨 마무리 다음에'); }
  { const { s, T: [a, a2, b, b2], kill } = room([4, 2], 6); kill(a, b); assert.strictEqual(kill(a2, b2), '', '경기가 안 끝났다'); assert.strictEqual(s.end - 2000, 4000); }
  { const { T: [a, a2, b, b2], kill } = room([5, 5], 10); kill(a, b); assert.strictEqual(kill(a2, b2), '', '6대5는 연장'); }
  { const { s, T: [a, , b], kill, go } = room([5, 5].map((n, t) => t ? 2 : n), 7); kill(a, b); s.end = 2100; assert.strictEqual(go(2100), '', '시간이나 장치로 끝나면 없다'); }
  { const { s, T: [a, a2, b, b2], kill, go } = room([5, 2], 7); kill(a, b); sb.hurt(s, s.pl[b2], s.pl[b2], 999, 'boom', 'body', 2000); assert.strictEqual(go(2000), '', '제 스킬에 쓰러진 것은 처치가 아니다'); }
  const w = { window: {}, Math }; vm.runInNewContext(fs.readFileSync(__dirname + '/public/lastkill.js', 'utf8'), w); const L = w.window.lastKill;
  assert(Math.abs(L.clock(L.HIT)) < 1e-6 && L.clock(0) < -600 && L.clock(3.6) > 600 && L.clock(3.6) < 800); for (let T = 0; T < 5; T += .05) assert(L.clock(T + .05) > L.clock(T));
  const at = (x, y) => [x, y, 0, 0, 0, 0, 'rifle', 0]; for (let t = 1000; t <= 5000; t += 30) L.rec(t, { a: at(0, 0), ...t < 4300 && { b: at(500 + t / 10, 0) } });
  assert.strictEqual(L.look('b', 1500), null, '오래된 것은 버린다'); assert(Math.abs(L.look('b', 3615).p[0] - 861.5) < .01); assert(Math.abs(L.look('b', 3615).spd - 100) < .01);
  L.shot(4100, 'a', [0, 0, 2000, 0, 30, 26], 0); L.shot(4200, 'a', [0, 0, 0, 900, 30, 26], 0); let c = L.cut('a', 'b', 4310); assert.strictEqual(c.t, 4100, '맞힌 총알을 찾는다'); assert.strictEqual(c.ids.sort().join(), 'a,b'); assert.strictEqual(L.cut('b', 'b', 4310).hit, null); assert.strictEqual(L.cut('a', 'x', 4310), null);
  for (const [open, a, calm] of [[() => 1e3, [0, 0, 30, 1]], [() => 5, [0, 0, 30, 1]], [() => 1e3, [0, 0, 30, 0]], [() => 1e3, null], [() => 1e3, [0, 0, 30, 1], true]]) { const p = L.path(a, [600, 0, 26], 0, open, calm); for (let T = 0; T < 5; T += .1) { const { p: q, at } = p(T); assert([...q, ...at].every(Number.isFinite)); if (T > L.HIT) assert(Math.hypot(q[0] - 600, q[2]) < 170, '맞은 뒤에는 쓰러진 사람 곁'); } }
  L.clear(); assert.strictEqual(L.cut('a', 'b', 4310), null); console.log('결승점 느린 화면 점검 통과');
}
{ // 역전 불꽃: 3점 이상 뒤지다가 동점이 된 라운드에만, 한 경기에 한 번
  const run = wins => { const s = sb.newRoom(), id = [0, 1].map(t => sb.step(s, '', {}, [{ t: 'pick', team: t, char: 'bolt' }], 1000).id); sb.step(s, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map: 'depot' }], 1000);
    return [...wins].map(w => { const n = s.ev.length ? s.ev.at(-1).q : 0; sb.endRound(s, +w, '', 2000); return s.ev.filter(e => e.q > n && e.t === 'rally').map(e => e.v.join()).join(); }).join(' ').trim(); };
  assert.strictEqual(run('000111'), '1,3,3'); assert.strictEqual(run('11110000'), '0,4,4'); assert.strictEqual(run('00011'), '', '아직 뒤진다'); assert.strictEqual(run('0011'), '', '2점 차는 아니다'); assert.strictEqual(run('0001110101'), '1,3,3', '다시 동점이 되어도 한 번');
  console.log('역전 불꽃 점검 통과');
}
{ // 스킬 합체: 같은 편 두 사람의 불과 바람, 물과 번개가 만나면 새 효과가 터진다. 적에게만 걸리고, 자국은 우리 편에게만 보인다
  const src = fs.readFileSync(__dirname + '/rules.js', 'utf8'), mixes = t => JSON.stringify(eval('(' + t.match(/MIX = (\{[^}]*\});/)[1] + ')')); assert.strictEqual(mixes(html), mixes(src), '화면과 규칙의 속성 표가 같아야 함');
  for (const c in sb.MIX) { assert(sb.CD_OK[c] && /^[-0-9a-j]{4}$/.test(sb.MIX[c]), c); if (sb.NEW_KITS.includes(c)) [...sb.MIX[c]].forEach((e, k) => e === '-' || assert(sb.MIX_KIT[c === 'hanul' ? 'hanul4' : c + k], c + k + ': 닿는 자리')); }
  assert.deepStrictEqual(Object.keys(sb.MIX).sort(), Object.keys(sb.CD_OK).sort(), '모든 캐릭터에 속성이 있다'); assert.strictEqual(new Set(Object.values(sb.MIX).map(m => m.replace(/-/g, '')[0])).size, 20); assert.deepStrictEqual(eval(html.match(/MIX_K = (\[[^\]]*\])/)[1]), JSON.parse(JSON.stringify(sb.MIX_TOOL)).map(t => t[0]));
  use(MAPS1); const make = team => { const r = sb.newRoom(), id = {}; let tt = 1000; for (const c in team) id[c] = sb.step(r, '', {}, [{ t: 'pick', team: team[c], char: c }], tt).id; sb.step(r, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map: 'depot' }], tt);
    const tick = n => { while (n-- > 0) { tt += 500; for (const i of Object.values(id)) sb.step(r, i, {}, [], tt); } }; while (r.ph !== 'live') tick(1); let n = 0; for (const c in team) { const q = r.pl[id[c]]; assert.strictEqual(q.c, c); q.x = q.ox = 500 + 60 * n++; q.y = q.oy = 1320; q.sk = [2, 2, 2]; q.mb = null; }
    return { r, id, tick, P: c => r.pl[id[c]], put: (c, x, y, a = 0) => Object.assign(r.pl[id[c]], { x, y, ox: x, oy: y, a, mb: null, hp: 100, ar: 0 }), ev: (c, ...e) => sb.step(r, id[c], {}, e, tt), key: k => (r.tools || []).filter(z => z.key === k), see: c => sb.step(r, id[c], {}, [], tt).tools.map(z => z[3]), t: () => tt }; };
  const fire = { t: 'zone', kind: 'burn', x: 1000, y: 700, r: 100, d: 5 };
  { const g = make({ ember: 0, gard: 0, warden: 0, iron: 1, hawk: 1 }); g.put('ember', 800, 700); g.put('gard', 900, 700); g.put('warden', 1000, 720); g.put('iron', 1040, 700);
    g.ev('ember', fire); assert.strictEqual(g.key('el').length, 1); assert(g.see('gard').includes('el') && !g.see('iron').includes('el'), '자국은 우리 편에게만'); g.ev('ember', fire); assert.strictEqual(g.key('whirl').length, 0, '혼자서는 합체하지 않는다');
    const q0 = g.r.seq; g.ev('gard', { t: 'use', k: 1 }, { t: 'aoe', k: 'push', x: 900, y: 700 }); const w = g.key('whirl')[0]; assert(w, '불과 바람'); assert(Math.hypot(w.x - 1000, w.y - 700) < 101); assert.deepStrictEqual([...sb.step(g.r, g.id.iron, { q: q0 }, [], g.t()).ev.find(e => e.t === 'mix').v.slice(3)], [g.id.gard, g.id.ember]); assert(g.see('iron').includes('whirl'), '회오리는 모두에게 보인다');
    g.r.zn = []; g.put('warden', w.x + 20, w.y); g.put('iron', w.x + 60, w.y); g.put('gard', w.x, w.y + 60); const x0 = w.x; g.tick(3); assert(g.P('iron').hp < 100, '적은 다친다'); assert(g.P('iron').dm[g.id.ember], '함께 터뜨린 사람은 도움'); assert.deepStrictEqual([g.P('warden').hp, g.P('gard').hp], [100, 100], '우리 편은 안 다친다');
    g.put('iron', w.x + 300, w.y); g.tick(2); assert(w.x > x0 + 10 && w.x < x0 + 200, '적을 따라간다'); g.tick(9); assert.strictEqual(g.key('whirl').length, 0, '5초 뒤 사라진다'); }
  { const g = make({ ember: 0, gard: 1, iron: 0, hawk: 1 }); g.put('ember', 800, 700); g.put('gard', 900, 700); g.ev('ember', fire); g.ev('gard', { t: 'use', k: 1 }, { t: 'aoe', k: 'push', x: 900, y: 700 }); assert.strictEqual(g.key('whirl').length + g.key('el').length, 0, '상대의 스킬과는 합체하지 않고, 짝이 없는 팀에는 자국도 없다'); }
  { const g = make({ mist: 0, spark: 0, iron: 1, hawk: 1 }); g.put('spark', 800, 700); g.put('mist', 700, 700); g.put('iron', 1050, 700); g.P('mist').u = sb.ULT; g.ev('mist', { t: 'ult' }); g.ev('spark', { t: 'chain', x: 1000, y: 700 }); const w = g.key('shock')[0]; assert(w && w.x === 1000 && w.y === 700, '비가 오면 번개가 친 자리가 웅덩이'); const h = g.P('iron').hp; g.tick(1); assert(g.P('iron').hp < h && g.P('iron').root > g.t(), '감전'); assert(!(g.P('mist').root > g.t())); }
  { const g = make({ ember: 0, gard: 0, iron: 1 }), b = g.P('gard'); g.put('ember', 700, 700); g.put('gard', 900, 700); g.put('iron', 1060, 700); g.ev('ember', { ...fire, x: 1050 }); b.cq = []; b.cd = 0; assert(sb.botCast(g.r, g.id.gard, b, g.P('iron'), 160, 'foe', g.t()) && b.cq.some(c => c.e.k === 1), '봇이 우리 편의 불에 바람을 보탠다'); b.cq = []; assert(sb.botCast(g.r, g.id.gard, b, null, 0, 'go', g.t()), '사람이 부르면 적이 안 보여도'); g.P('ember').bot = 1; b.cq = []; assert(!sb.mixJoin(g.r, g.id.gard, b, null, g.t())); }
  for (let n = 0; n < 40; n++) { const r = sb.newRoom(); r.pl.a = { t: 0, c: 'ember' }; const b = { t: 0, bot: 1 }; sb.botChar(r, b); assert(sb.mixHas(b, 1) || sb.mixHas(b, 13), '사람의 불과 짝이 되는 봇 ' + b.c); }
  { const P = JSON.parse(JSON.stringify(sb.MIX_PAIR)), by = {}; assert.deepStrictEqual(eval(html.match(/MIX_PAIR = (\[\[.*?\]\])/)[1]), P); assert.strictEqual(P.length, sb.MIX_TOOL.length); for (const q of P) for (const e of q) by[e] = (by[e] || 0) + 1; assert.deepStrictEqual(Object.values(by), Array(20).fill(2), '속성마다 합체가 두 가지: 모든 캐릭터가 똑같이'); assert.strictEqual(new Set(P.map(q => q.slice().sort().join())).size, 20); }
  { // 나머지 합체 열여덟: 하는 일이 저마다 다르다. A와 B가 같은 자리에 스킬을 겹치면 k번째 합체가 (900, 700)에 터진다
    const go = (A, B, k, far = 60) => { const g = make({ ember: 0, gard: 0, warden: 0, iron: 1, hawk: 1 }); Object.assign(g.P('ember'), { c: A }); const a = g.r.pl[g.id.ember], b = g.r.pl[g.id.gard], w = g.r.pl[g.id.warden], x = g.r.pl[g.id.iron], y = g.r.pl[g.id.hawk]; a.c = A; b.c = B; w.c = 'bolt'; x.c = 'fuse'; y.c = 'ember'; g.r.map = 'depot';
      const at = (q, X, Y, d = 0) => Object.assign(q, { x: X, y: Y, ox: X, oy: Y, a: d, mb: null, hp: 100, ar: 0 }); at(a, 700, 700); at(b, 740, 700); at(w, 930, 700); at(x, 900 + far, 700, Math.PI); at(y, 300, 1320); const t = g.t(); const [e, e2] = sb.MIX_PAIR[k]; sb.mixAt(g.r, g.id.ember, e, [900, 700], [900, 700], 0, 100, t); sb.mixAt(g.r, g.id.gard, e2, [900, 700], [900, 700], 0, 100, t);
      const z = g.key(sb.MIX_TOOL[k][0])[0]; assert(z && z.x === 900 && z.y === 700, A + ' + ' + B); return { ...g, a, b, w, x, y, z, at, run(ms) { for (let i = 0; i < ms; i += 100) for (const q of [g.id.warden]) sb.step(g.r, q, {}, [], g.t() + (this.dt = (this.dt || 0) + 100)); }, n() { return g.t() + (this.dt || 0); } }; };
    { const g = go('frost', 'rivet', 2); g.run(500); assert.strictEqual(g.x.hp, 100, '깨지기 전에 피할 틈'); g.run(400); assert(g.x.hp < 72 && g.x.hp > 60, '결정 파편 ' + g.x.hp); assert.strictEqual(g.w.hp, 100, '우리 편은 안 다친다'); const h = g.x.hp; g.run(400); assert.strictEqual(g.x.hp, h, '한 번만'); }
    { const g = go('grav', 'dan', 3, 190); g.run(700); const d = Math.hypot(g.x.x - 900, g.x.y - 700); assert(d < 90, '고리 안으로 끌려온다 ' + d); assert.strictEqual(g.x.hp, 100, '안쪽은 안전'); g.x.x = g.x.ox = 1100; g.run(100); assert.strictEqual(g.x.hp, 100 - sb.BLADE_DMG, '고리를 넘으면 베인다'); g.w.x = g.w.ox = 1100; g.run(100); assert.strictEqual(g.w.hp, 100); }
    { const g = go('arc', 'veil', 4, 200), q = g.r.seq, h = g.x.hp; g.at(g.y, 900, 830, Math.PI / 2); g.run(800); const e = g.r.ev.find(e => e.q > q && e.t === 'noon'); assert.deepStrictEqual([...e.v.slice(2)], [g.id.iron], '쳐다본 적만'); assert.strictEqual(g.x.hp, h, '피해 없음'); }
    { const g = go('haze', 'sona', 5); g.run(1300); assert(g.x.mkT > g.n() && g.x.mkTeam === 0 && !(g.w.mkT > g.n()), '안개 속 적만 드러난다'); assert(g.r.sm.some(o => o.fog && o.team === 0)); }
    { const g = go('warden', 'ink', 6); g.run(500); assert(!(g.x.root > g.n())); g.run(300); assert(g.x.root > g.n() + 1000 && !(g.w.root > g.n()), '묶인다'); assert(g.x.jammed > g.n()); g.at(g.y, 930, 730); g.run(100); assert(!(g.x.root > g.n()), '동료가 다가오면 풀린다'); }
    { const g = go('blink', 'ieum', 7); g.run(200); g.x.x = g.x.ox = 1300; g.run(1000); assert.strictEqual(g.x.x, 1300); g.run(1000); assert(Math.abs(g.x.x - 960) < 3, '들어온 자리로 되돌아간다 ' + g.x.x); assert.strictEqual(g.w.x, 930); }
    { const g = go('lumi', 'ordo', 8); g.w.hp = 50; g.at(g.w, 780, 700); g.w.hp = 50; g.run(1000); assert(g.w.hp > 57 && g.w.hp < 72, '회복 ' + g.w.hp); assert.strictEqual(g.x.hp, 100); assert(g.b.ar > 0, '방어막'); g.b.x = g.b.ox = 1000; g.run(100); assert.strictEqual(g.z.x, 1000, '합친 사람을 따라다닌다'); }
    { const g = go('mirror', 'echo', 9); assert.strictEqual(g.r.dc.length, 3); sb.step(g.r, g.id.iron, {}, [{ t: 'dhit', id: g.r.dc[0].id }], g.n()); assert.strictEqual(g.r.dc.length, 2); assert(g.x.mkT > g.n() + 3000, '가짜를 맞힌 적은 드러난다'); g.y.report = g.n() + 100; g.at(g.y, 1100, 700); g.run(100); assert(g.y.mkT > g.n(), '둘레에서 쏜 적도'); }
    { const g = go('fuse', 'ink', 10); g.at(g.y, 1060, 700); g.run(1100); assert(g.x.hp < 100 && g.y.hp < 100, '곁의 적에게 번진다'); assert.strictEqual(g.w.hp, 100); g.run(3500); const h = g.x.hp; assert(h > 60, '불씨 ' + h); g.run(1000); assert.strictEqual(g.x.hp, h, '꺼진 뒤에는 다시 안 붙는다'); }
    { const g = go('spark', 'sona', 11); g.y.moving = 0; g.at(g.y, 900, 800); g.y.report = 0; g.x.moving = g.n() + 1500; g.run(1100); assert.strictEqual(g.x.hp, 100 - sb.SEEK_DMG, '움직이면 맞는다(쏴도)'); assert.strictEqual(g.y.hp, 100, '멈춰 있으면 안 맞는다'); }
    { const g = go('frost', 'ordo', 12, 200), b = g.r.br.find(o => o.fold === 'cwall'); assert(b && b.r[3] > 100, '벽'); assert(!sb.sees(g.r, g.x, g.a) && sb.sees(g.r, g.a, g.x), '우리 편만 너머를 본다'); sb.hurt(g.r, g.a, g.x, 20, 'rifle', 'body', g.n()); assert.strictEqual(g.x.hp, 100 - 20 * sb.CWALL_THRU); g.x.hp = 100; const h = b.hp; sb.step(g.r, g.id.iron, {}, [{ t: 'bhit', id: b.id }], g.n()); assert(b.hp < h && g.x.hp < 100, '쏜 적에게 돌아간다'); g.r.br = []; g.run(600); assert.strictEqual(g.key('cwall').length, 0); }
    { const g = go('rivet', 'echo', 13); g.x.bot = 0; g.run(900); assert.strictEqual(g.x.hp, 100 - sb.QUAKE_DMG, '첫 물결'); g.x.z = 20; g.run(1000); assert.strictEqual(g.x.hp, 100 - sb.QUAKE_DMG, '뛰면 넘는다'); g.x.z = 0; g.run(1000); assert.strictEqual(g.x.hp, 100 - 2 * sb.QUAKE_DMG); assert.strictEqual(g.w.hp, 100); }
    { const g = go('grav', 'blink', 14); g.run(700); assert(g.x.hvy > g.n() && g.x.tar > g.n() && !(g.w.hvy > g.n()), '느려지고 못 뛴다'); g.x.x = g.x.ox = 1300; g.run(600); assert(!(g.x.hvy > g.n()), '나가면 풀린다'); }
    { const g = go('dan', 'veil', 15), hit = () => { const h = g.x.hp; sb.hurt(g.r, g.w, g.x, 10, 'rifle', 'body', g.n()); return h - g.x.hp; }; assert.deepStrictEqual([hit(), hit(), hit()], [10 + sb.EDGE_DMG, 10 + sb.EDGE_DMG, 10], '다음 두 발만'); assert(!g.key('edge')[0].to.includes(g.id.warden)); }
    { const g = go('arc', 'lumi', 16); sb.hurt(g.r, g.x, g.w, 500, 'rifle', 'body', g.n()); assert(g.w.al && g.w.hp === sb.VIGIL_HP, '한 번 버틴다'); g.run(500); sb.hurt(g.r, g.x, g.w, 500, 'rifle', 'body', g.n()); assert(!g.w.al, '두 번은 아니다'); }
    { const g = go('haze', 'mirror', 17); g.run(100); assert(g.w.inv > g.n() && !(g.x.inv > g.n()), '우리 편만 숨는다'); g.w.report = g.n(); g.w.inv = 0; g.run(300); assert(!(g.w.inv > g.n()), '쏘면 드러난다'); }
    { const g = go('mist', 'gard', 18, 150); g.at(g.w, 960, 740); g.r.sm.push({ team: 1, x: 1050, y: 700, z: 0, r: 80, end: 9e9 }); g.run(1300); assert(g.x.x > 1150, '떠밀린다 ' + g.x.x); assert.strictEqual(g.x.hp, 100 - sb.SURGE_DMG); assert(g.w.flow > g.n() && g.w.hp === 100, '우리 편은 빨라진다'); assert.strictEqual(g.r.sm.length, 0, '적의 연막이 씻긴다'); }
    { const g = go('warden', 'ieum', 19); g.at(g.y, 900, 800); g.run(700); sb.hurt(g.r, g.w, g.x, 30, 'rifle', 'body', g.n()); assert.deepStrictEqual([g.x.hp, g.y.hp], [70, 100 - 30 * sb.BOND_K], '이어진 적이 나눠 받는다'); }
    { const g = make({ grav: 0, dan: 0, iron: 1 }); g.put('grav', 700, 700); g.put('dan', 740, 700); g.P('grav').u = sb.ULT; g.ev('grav', { t: 'aoe', k: 'crush', x: 900, y: 700, z: 0 }, { t: 'ult' }); assert.strictEqual(g.key('el').length, 1, '예전 캐릭터의 필살기도 자국을 남긴다'); }
  }
  for (const c in sb.MIX) assert.strictEqual(new Set(sb.MIX[c].replace(/-/g, '')).size, 1, c + ': 한 명에 속성은 하나'); // 재혁 2026-12-31
  console.log('스킬 합체 점검 통과');
}
// 소리: 코드가 트는 이름이 모두 있는지, 캐릭터마다 시전 소리가 넷인지, 설치·해체 소리 신호가 규칙대로 나가는지
{
  const g = vm.createContext({ Math, Float32Array, OPT: { vol: 1 }, window: {} }); vm.runInContext(fs.readFileSync(__dirname + '/public/snd16.js', 'utf8') + html.slice(html.indexOf('// SND-BEGIN'), html.indexOf('// SND-END')) + ';Object.assign(globalThis, { SND, CASTS, ROOM, sndKind })', g);
  for (const m of html.matchAll(/\b(?:play|at)\('([a-z0-9]+)'/g)) assert(g.SND[m[1]], '없는 소리: ' + m[1]);
  for (const [c, a] of Object.entries(g.CASTS)) { assert.equal(a.length, c === 'hanul' ? 6 : 4, c); assert(html.includes(`\n  ${c}: { name:`), '없는 캐릭터: ' + c); }
  for (const [, t, d] of html.matchAll(/^  \{ n: '[^']+', t: (\d), .*? deco: '(\w+)'/gm)) if (g.SND['x_' + d]) assert((g.SND[`x_${d}show`] || g.SND[`x_${d}show0`] || d === 'champion') && (+t < 2 || g.SND[`x_${d}fin`]), d + ' 둘러보기나 마무리 소리 없음');
  assert.equal(Object.keys(g.CASTS).length, [...html.matchAll(/^  \w+: \{ name: '[^']+', role: /gm)].length, '캐릭터마다 시전 소리');
  for (const [n, s] of Object.entries(g.SND)) assert(g.ROOM[s[1]] && s[0] < (n.startsWith('x_') ? 8 : 6) && (s.length === 6 || s.length === 7 && s[6].every(([a, b]) => a < b && b < s[0])), n); // x_: 초월 총의 긴 소리. 일곱째 칸은 정적
  // 소리 설정: 갈래마다 맞게 나뉘고, '장치·알림'에는 아래 것만 남는다(새 소리를 넣고 갈래를 빠뜨리면 여기서 걸린다)
  for (const [n, k] of [['g_rifle', 'gun'], ['bolt', 'gun'], ['step1', 'step'], ['c_boltX', 'skill'], ['boom', 'skill'], ['x_moonfin', 'skin']]) assert(g.SND[n] && g.sndKind(n) === k, n);
  assert.equal(Object.keys(g.SND).filter(n => g.sndKind(n) === 'info').sort().join(' '), 'ace beep beep2 bigbell bigroll blast blizzard buy calm cannon carousel clutch coins collapse creak defused defusing door final first flicker gourdhit gourdpop gravup gust handgo handtick honk inhale knock3 lose mark match mirror multi pad palmopen planted planting powerdown powerup radio rally ready revenge round shard snapdoor spout train trainbell ui well win wind worldshift');
  console.log('소리 점검 통과');
}
{ // 조준점: 어떤 값이든 80칸 그림 안에 들어가고, 십자의 틈이 가운데를 사이에 두고 똑같다. T자는 위 줄이 없다
  let rects; const x = { arc() {}, beginPath() {}, stroke() {}, fill() {} }, g = vm.createContext({ Math, document: { createElement: () => ({ getContext: () => x }) }, Path2D: class { rect(...a) { rects.push(a); } arc() {} moveTo() {} } });
  vm.runInContext(html.slice(html.indexOf('// XH-BEGIN'), html.indexOf('// XH-END')) + ';Object.assign(globalThis, { crossPic, XH0, XBARS })', g);
  const top = k => g.XBARS.find(b => b[0] === k)[3];
  for (let thick = 1; thick <= top('thick'); thick++) for (const gap of [0, 1, top('gap')]) {
    rects = []; g.crossPic({ ...g.XH0, thick, gap, size: top('size') }); const [L, R, D, U] = rects, mid = 40 + thick % 2 / 2; assert.strictEqual(rects.length, 4);
    assert(U[1] - top('line') >= 0 && D[1] + D[3] + top('line') <= 80); if (gap) assert(mid - L[0] - L[2] === R[0] - mid && mid - U[1] - U[3] === D[1] - mid);
  }
  rects = []; g.crossPic({ ...g.XH0, shape: 'tee' }); assert.strictEqual(rects.length, 3); console.log('조준점 점검 통과');
}
{ // 튜토리얼: 인형이 가만히 있고, 셋을 쓰러뜨려도 라운드가 안 끝나고, 설치와 해체가 된다. 자리는 모두 1층 빈 땅이다
  use(MAPS); const g = MAPS.mill, K = { key: sb.ADMIN_KEY }, AT = new Function('return ' + html.match(/const TUT_AT = (\{.*\});/)[1])(), s = sb.newRoom(); let t = 1000; s.map = 'mill';
  for (const [x, y] of [AT.start, AT.gate, ...AT.doll, AT.plant, AT.site, AT.defuse].map(p => p.map(v => Math.round(v * 1.3)))) assert(!sb.inWall(s, x, y, 14, 0) && g.floor(x, y, 0) === 0, '튜토리얼 자리가 막힘 ' + [x, y]);
  assert(g.ropeNear(g, AT.rope[0] * 1.3, AT.rope[1] * 1.3, 0)); { const A = g.sites[0], [x, y] = AT.site.map(v => v * 1.3); assert(x > A.x && x < A.x + A.w && y > A.y && y < A.y + A.h); }
  const id = sb.step(s, '', {}, [], t).id, p = s.pl[id]; p.t = 0;
  sb.step(s, '', K, [...AT.doll.map(() => ({ t: 'bot', team: 1 })), { t: 'start', map: 'mill' }], t); s.ph = 'live'; s.end = 1e9; s.bk = Infinity;
  const dolls = Object.values(s.pl).filter(q => q.bot), was = JSON.stringify(dolls.map(q => [q.x, q.y])), tick = evs => sb.step(s, id, { x: p.x, y: p.y, a: 0, z: 0, sp: s.sp * 100 }, evs || [], t += 100);
  for (let i = 0; i < 30; i++) tick(); assert.strictEqual(JSON.stringify(dolls.map(q => [q.x, q.y])), was);
  for (const q of dolls.slice(0, 3)) sb.hurt(s, p, q, 200, 'pistol', 'head', t); tick(); assert.strictEqual(s.ph, 'live');
  p.dv = 1; tick([{ t: 'plant' }]); assert.strictEqual(s.ph, 'planted'); s.end = 1e9; s.rd = 5; tick([{ t: 'defuse' }]); assert.strictEqual(s.ph, 'end');
}
{ // 캐릭터 연습장: 전용 맵은 경기 맵에 섞이지 않고, 서는 자리와 걸어가는 길은 모두 빈 땅이며, 과녁은 사격 자리에서 적힌 거리에 있고 가리지 않는다
  const g = new Function(src + '; return RANGE;')(), AT = new Function('return ' + html.match(/const LAB_AT = (\{.*\});/)[1])(), s = sb.newRoom(); s.map = 'range'; assert(!MAPS.range && !sb.MAPS.range); sb.GEO = { ...MAPS, range: g };
  for (const [a, b = a] of [...AT.starts.map(p => [p]), ...[...AT.pals, ...AT.foes].map(o => o.slice(1))]) for (let i = 0; i <= 10; i++) { const [x, y] = [0, 1].map(k => (a[k] + (b[k] - a[k]) * i / 10) * 1.3); assert(!sb.inWall(s, x, y, 14, 0) && g.floor(x, y, 0) === 0, '연습장 자리가 막힘 ' + [x, y]); }
  const [mx, my] = AT.starts[0].map(v => v * 1.3); for (const [x, y, m] of g.boards) { assert(Math.abs(x - mx - m * 20) < 12, '과녁 거리가 다름 ' + m); assert(!g.walls.some(w => g.rayBox(mx, my, 30, x - 2 - mx, y - my, 0, [...w, 0, 100]) < 1), '과녁이 가려짐 ' + m); }
  const score = new Function('WEAPONS', 'return ' + html.match(/const LAB_SCORE = (.*);\n/)[1])({ rifle: { auto: true } }), up = [0, 1, 2, 3, 4].map(v => [0, v]); assert.deepStrictEqual([score({ w: 'rifle', at: up, up }), score({ w: 'rifle', at: up.map(() => [0, 0]), up }), score({ w: 'rifle', at: [[0, 0]], up: [[0, 0]] })], [0, 100, null]);
  use(MAPS);
}
{ // 스킬 맞아 보기: 모든 캐릭터의 네 칸이 있고, 그 신호를 규칙에 넣으면 나에게 정말로 걸린다
  const HITS = new Function('return ' + html.match(/const LAB_HITS = (\(\(\) => \{[\s\S]*?\n\}\)\(\));/)[1])(), abs = [...html.slice(html.indexOf('const CHARS = {'), html.indexOf('\n};', html.indexOf('const CHARS = {'))).matchAll(/^  (\w+): \{ name:/gm)].map(m => m[1]);
  assert.strictEqual(Object.keys(HITS).sort().join(), abs.sort().join()); for (const c of abs) assert.strictEqual(HITS[c].length, 4, c); use(MAPS);
  const run = (c, k) => { const s = sb.newRoom(), ids = [0, 1].map(() => sb.step(s, '', {}, [], 0).id), [p, q] = ids.map(i => s.pl[i]), h = HITS[c][k], D = h.d || 220; s.ph = 'live'; s.end = 1e9; s.bk = Infinity; s.map = 'depot'; s.sm = []; s.br = []; s.rv = []; s.ob = []; s.dl = [];
    const [X, Y] = MAPS.depot.atk; sb.GEO = { depot: { ...MAPS.depot, walls: [] } }; Object.assign(p, { t: 0, al: true, hp: 100, x: X, y: Y }); Object.assign(q, { t: 1, al: true, hp: 100, c, x: X + D, y: Y, a: Math.PI, u: 4, sk: [3, 3, 3] });
    const o = { s, p, q, d: D, me: ids[0], at: (e, n = 0, ms = 0, w = 0) => ({ ...e, x: p.x + n, y: p.y + w, z: 0, in: ms }), shoot: ms => ({ t: 'pew', in: ms }) }, use = { t: k === 3 ? 'ult' : 'use', k, range: h.r === 'p' ? D - (h.off || 0) : h.r || 0 }, evs = [...h.ev ? h.ev(o) : [], use].filter(e => e.t !== 'pew'), got = {};
    if (h.go) q.x -= h.go[0] ? 0 : h.go[1];
    for (let t = 1000; t < 9000; t += 100) { sb.step(s, ids[1], {}, evs.filter(e => Math.floor((e.in || 0) / 100) * 100 === t - 1000), t); p.seen = t; for (const f of ['sil', 'root', 'hvy', 'jammed', 'prism', 'stain', 'dazzle', 'tar', 'warp', 'flp', 'fx', 'mkT']) if (f === 'fx' ? p.fx : p[f] > t) got[f] = 1; if (s.rv.some(r => r.team === 1 && sb.near(p, r.x, r.y, r.r))) got.rv = 1; }
    got.dmg = 100 - p.hp; return got; };
  for (const [key, dmg] of Object.entries({ spark0: 35, spark3: 99, iron1: 20, ember0: 80, ember1: 80, fuse0: 45, fuse1: 60, fuse3: 45, howser0: 55, howser3: 70, grav3: 60, frost0: 0 })) assert.strictEqual(run(key.slice(0, -1), +key.slice(-1)).dmg, dmg, key);
  for (const [key, f] of Object.entries({ spark2: 'sil', frost2: 'root', grav0: 'fx', grav2: 'hvy', gard1: 'fx', blink3: 'root', sona0: 'rv', sona1: 'rv', hawk0: 'rv', warden1: 'rv', veil2: 'flp', tally3: 'jammed', nacre2: 'warp', nacre3: 'prism', ink1: 'tar', ink3: 'stain', keel0: 'fx', keel3: 'fx', moth0: 'dazzle', moth3: 'dazzle', pleat1: 'mkT' })) assert(run(key.slice(0, -1), +key.slice(-1))[f], key + ' ' + f);
  assert.strictEqual(new Function('return ' + html.match(/const MIX_SAY = (\[[\s\S]*?\]);/)[1])().length, sb.MIX_PAIR.length, '합체마다 연습장 설명 한 줄');
  use(MAPS); console.log('스킬 맞아 보기 점검 통과');
  { // 우리 편도 맞는 스킬: 폭발과 불은 우리 편과 자신도 다치고, 쓰러뜨려도 보상이 없다. 골라 쏘는 스킬은 적만. 봇은 우리 편이 있는 자리에 안 쓴다
    sb.GEO = { depot: { ...MAPS.depot, walls: [] } }; const [X, Y] = MAPS.depot.atk, s = sb.newRoom(), ids = [0, 1, 2].map(() => sb.step(s, '', {}, [], 0).id), [p, m, f] = ids.map(i => s.pl[i]); s.ph = 'live'; s.end = 1e9; s.bk = Infinity; s.map = 'depot';
    const lay = c => { ids.forEach((i, n) => Object.assign(s.pl[i], { t: n === 2 ? 1 : 0, al: true, hp: 100, ar: 0, x: X + [0, 900, 960][n], y: Y, k: 0, u: 0, cr: 500, log: [] })); p.c = c; p.sk = [3, 3, 3]; s.dl = []; }, go = (t, ...e) => { for (const i of ids) s.pl[i].seen = t; sb.step(s, ids[0], {}, e, t); };
    lay('fuse'); go(1000, { t: 'boom', x: X + 900, y: Y }); go(3000); assert(m.hp < 100 && m.hp === f.hp, '우리 편도 똑같이 다친다'); assert.strictEqual(p.hp, 100);
    lay('fuse'); m.hp = 5; go(4000, { t: 'boom', x: X + 900, y: Y }); go(6000); assert(!m.al && f.al, '우리 편이 쓰러진다'); assert.deepStrictEqual([p.k, p.cr, p.u], [0, 500, 0], '우리 편을 쓰러뜨린 보상은 없다');
    s.ph = 'live'; s.end = 1e9; lay('spark'); p.x = X + 500; go(7000, { t: 'chain', x: X + 900, y: Y }); go(7500); assert(m.hp === 100 && f.hp === 65, '연쇄 번개는 적만');
    lay('fuse'); p.a = 0; const boom = [{ t: 'boom', x: X + 900, y: Y }]; assert(sb.risky(s, p, 'fuse0', boom)); m.x = X + 400; assert(!sb.risky(s, p, 'fuse0', boom)); use(MAPS); }
  { // 엠버의 불길 벽: 양옆에 불장벽이 서서 시야를 가리고, 닿으면 누구나 태우고, 벽 속에는 안 서고, 걷어내기에 안 지워진다
    const mk = a => { const s = sb.newRoom(), [i, j] = [0, 1].map(() => sb.step(s, '', {}, [], 0).id), p = s.pl[i], q = s.pl[j], [x, y] = MAPS.depot.atk; s.ph = 'live'; s.end = 1e9; s.bk = Infinity; s.map = 'depot'; Object.assign(p, { t: 0, al: true, hp: 100, c: 'ember', x, y }); Object.assign(q, { t: 1, al: true, hp: 100, c: 'mist', x: x + 5000, y }); sb.step(s, i, {}, [{ t: 'fwall', x, y, a }], 1000); return { s, i, j, p, q, x, y }; };
    sb.GEO = { depot: { ...MAPS.depot, walls: [] } }; const { s, i, j, p, q, x, y } = mk(0.6), sm = s.sm, side = o => (o.y - y) * Math.cos(0.6) - (o.x - x) * Math.sin(0.6);
    assert.strictEqual(sm.length, 18); assert.strictEqual(sm.filter(o => Math.abs(side(o) - 64) < 1.5).length, 9); assert.strictEqual(sm.filter(o => Math.abs(side(o) + 64) < 1.5).length, 9);
    const v = sb.step(s, i, {}, [{ t: 'fwall', x, y, a: 0 }], 1100); assert.strictEqual(v.sm.length, 18, '연달아 못 세움'); assert.strictEqual(v.sm[0][4], 0.6);
    const o = sm[8]; const beat = who => { Object.assign(who, { x: o.x, y: o.y, hp: 100 }); s.zt = 1200; for (const id of [i, j]) sb.step(s, id, {}, [], 1750); return who.hp; }; assert.strictEqual(beat(q), 92, '닿은 적은 한 번만 탐'); assert.strictEqual(beat(p), 92, '엠버도 탐');
    Object.assign(q, { x: x + 200 * Math.cos(0.6), y: y + 200 * Math.sin(0.6), hp: 100 }); s.zt = 1200; sb.step(s, j, {}, [], 1750); assert.strictEqual(q.hp, 100, '두 벽 사이 바닥은 안전');
    sb.step(s, j, {}, [{ t: 'clear', x: Math.round(o.x), y: Math.round(o.y) }], 1800); assert.strictEqual(s.sm.length, 18, '걷어내기는 연막만 지움'); for (const m of Object.values(s.pl)) m.seen = 6200; sb.step(s, i, {}, [], 6200); assert.strictEqual(s.sm.length, 0, '5초 뒤에 꺼짐');
    use(MAPS); for (let a = 0; a < 6.3; a += 0.3) for (const w of mk(a).s.sm) assert(!sb.inWall({ map: 'depot', dw: [] }, w.x, w.y, 5, 0), '불장벽이 벽 속에 섬');
    const M = { ...MAPS.mill }, f = [500, 500, 38, 0, 0.6], n = [-Math.sin(0.6), Math.cos(0.6)], cut = k => M.smokeCut(M, f, [500 + n[0] * 50 + k, 500 + n[1] * 50, 30], [500 - n[0] * 50 + k, 500 - n[1] * 50, 30]); assert(cut(0) && !cut(80), '층이 있는 맵의 불장벽');
    console.log('불장벽 점검 통과');
  }
}
{ // 학생 방의 밴픽: 방장만 켜고, 밴 10초와 픽 15초를 거쳐 고른 맵으로 시작하고, 경기가 끝나면 막힌 캐릭터가 풀린다
  const s = sb.newRoom(); s.free = true; let t = 1e6; const id = {}, P = k => s.pl[id[k]], go = (k, ...e) => { const r = sb.step(s, id[k] || '', {}, e, t += 10); id[k] = r.id; return r; }, wait = ms => { t += ms; for (const p of Object.values(s.pl)) p.seen = t; };
  const sit = (team, char) => ({ t: 'pick', team, char }), ok = { t: 'ok', on: 1 }, start = { t: 'start' };
  go('a', sit(0, 'bolt'), { t: 'bot', team: 1 }, { t: 'map', map: 'depot' }); go('b', sit(0, 'haze'), { t: 'bp', on: 1 }); assert(!s.bp, '방장만 켠다'); go('c', sit(1, 'lumi'));
  assert.strictEqual(go('a', { t: 'bp', on: 1 }).bp, 1); go('a', start); assert(!s.bpk, '모두 준비해야 시작'); go('b', ok); go('c', ok); const bot = Object.values(s.pl).find(p => p.bot); bot.c = 'bolt'; bot.n = '볼트 봇';
  const r = go('a', start, { t: 'mode', k: 'dm' }, { t: 'bp', on: 0 }, { t: 'bot', team: 0 }); assert(s.ph === 'lobby' && s.bpk.at === 1 && r.bpk.left === 10 && !P('b').ok && !s.md && s.bp && sb.teamOf(s, 0).length === 2, '밴부터, 그동안 방은 못 바꾼다');
  go('a', { t: 'ban', char: 'bolt' }, ok, sit(1, 'bolt')); assert(!P('a').ok && P('a').t === 0, '밴 차례에는 완료도 팀 바꾸기도 없다'); go('c', { t: 'ban', char: 'lumi' }); assert.deepStrictEqual({ ...go('b').bpk.v }, { [id.a]: 'bolt' }, '우리 팀 표만 보인다');
  wait(10000); go('a'); assert.deepStrictEqual([s.bpk.at, ...s.bpk.ban], [2, 'bolt', 'lumi']); for (const p of Object.values(s.pl)) assert(!['bolt', 'lumi'].includes(p.c)); assert.strictEqual(bot.n, sb.CD_OK[bot.c] + ' 봇', '막힌 봇은 이름도 바뀐다');
  go('a', sit(0, 'lumi'), ok); assert.notStrictEqual(P('a').c, 'lumi'); go('b', ok); assert.strictEqual(s.ph, 'lobby'); go('c', ok); go('a'); assert(s.ph === 'prep' && s.map === 'depot' && go('a').bpk === undefined, '모두 고르면 시작');
  go('d'); assert.deepStrictEqual([...go('d').bpk.ban], ['bolt', 'lumi'], '아직 팀에 없는 사람은 막힌 캐릭터를 본다'); go('d', sit(1, 'bolt')); assert.notStrictEqual(P('d').c, 'bolt', '경기 중에 들어와도 못 쓴다');
  go('a', { t: 'stop' }); assert(!s.bpk && s.bp && s.ph === 'lobby'); go('a', sit(0, 'bolt')); assert.strictEqual(P('a').c, 'bolt', '끝나면 풀린다');
  for (const k of 'bcd') go(k, ok); go('a', start); assert.strictEqual(s.bpk.at, 1); go('a', { t: 'stop' }); assert(!s.bpk && s.ph === 'lobby', '방장은 취소할 수 있다');
  go('a', start); assert(!s.bpk); for (const k of 'bcd') go(k, ok); go('a', start); wait(10000); go('a'); assert.deepStrictEqual([...s.bpk.ban], ['', ''], '앞 경기의 표는 안 남는다'); wait(15000); go('a'); assert.strictEqual(s.ph, 'prep', '시간이 다 되면 시작');
  sb.finish(s, 0, '', t); wait(60000); go('a'); go('a'); assert(s.ph === 'lobby' && !s.bpk, '경기가 끝나고 돌아와도 풀린다');
  go('a', { t: 'bp', on: 0 }); for (const k of 'bcd') go(k, ok); go('a', start); assert(s.ph === 'prep' && !s.bpk, '끄면 바로 시작');
  const F = require('./shop').FREE_CHARS; for (let i = 0; i < F.length; i++) for (let j = 0; j < i; j++) { const q = sb.newRoom(); q.bpk = { ban: [F[i], F[j]] }; for (let n = 0; n < 5; n++) q.pl[n] = { t: 0, c: sb.freeChar(q, 0, F[i]) }; const c = Object.values(q.pl).map(p => p.c); assert(new Set(c).size === 5 && c.every(x => F.includes(x) && x !== F[i] && x !== F[j]), '기본 캐릭터만 있어도 다섯 명이 고를 수 있다'); }
  const C = require('./accounts').cleanBag, was = C({ c: 50, ch: { mist: 1, chime: 1, arc: 1 } }); assert.deepStrictEqual([was.c, was.ch, C(was).c], [650, { arc: 1 }, 650], '기본이 된 캐릭터는 한 번만 돌려준다');
  console.log('학생 방 밴픽 점검 통과');
}
{ // 클랜전 방: 자기 클랜 자리에만 앉고, 두 클랜이 다 있어야 시작하고, 모자란 자리는 AI가 채운다. 방장도 남을 빼거나 경기를 멈출 수 없다
  const s = sb.newRoom(), join = cl => { const id = sb.step(s, '', {}, [], 0).id; s.pl[id].cl = cl; return id; }, ev = (id, ...e) => sb.step(s, id, {}, e, 0), pick = (id, team) => ev(id, { t: 'pick', team, char: 'bolt' });
  s.free = true; s.war = { no: [3, 7], n: ['가', '나'] }; const x = join(0), a = join(3), a2 = join(3), b = join(7); assert.strictEqual(ev(a).host, a); assert.strictEqual(ev(x).war.me, -1); assert.strictEqual(ev(b).war.me, 1);
  pick(x, 0); pick(a, 1); pick(a2, 1); assert.deepStrictEqual([s.pl[a].t, s.pl[a2].t], [0, 0]); assert(s.pl[x].t == null); ev(a2, { t: 'ok', on: 1 }); ev(a, { t: 'start' }); assert.strictEqual(s.ph, 'lobby');
  pick(b, 0); assert.strictEqual(s.pl[b].t, 1); ev(b, { t: 'ok', on: 1 }); ev(a, { t: 'out', id: b }, { t: 'bot', team: 0 }); assert.strictEqual(s.pl[b].t, 1); ev(a, { t: 'start' }); assert.strictEqual(s.ph, 'prep'); assert.deepStrictEqual([...s.war.h], [2, 1]); assert.strictEqual(sb.teamOf(s, 1).filter(m => m.bot).length, 1);
  ev(a, { t: 'stop' }); assert.strictEqual(s.ph, 'prep'); console.log('클랜전 방 점검 통과');
}
{ // 빠른 매칭: 묶는 법, 정해진 팀, 저절로 시작, 나간 사람, 랭크 점수
  const { pair } = require('./match'), T0 = 1e6, man = (k, rate, sec, o) => ({ n: k, dev: k, acct: k, rate, at: T0 - sec * 1000, ...o }), names = g => g.map(t => t.map(x => x.n).join('')).join('|');
  assert.strictEqual(pair([man('a', 1000, 99)], T0).length, 0); assert.strictEqual(pair([man('a', 1000, 29), man('b', 1000, 20)], T0).length, 0, '30초까지는 더 기다린다'); assert.strictEqual(pair([man('a', 1000, 40), man('b', 1000, 3)], T0).length, 0, '방금 온 사람이 있으면 조금 더');
  assert.strictEqual(names(pair([man('a', 1000, 31), man('b', 1010, 9)], T0)[0]), 'b|a'); assert.strictEqual(pair([man('a', 800, 31), man('b', 1700, 31)], T0).length, 0); assert.strictEqual(pair([man('a', 800, 40), man('b', 1700, 40)], T0).length, 1, '기다릴수록 넓게');
  assert.strictEqual(pair([man('a', 1000, 99), man('b', 1000, 99, { dev: 'a' })], T0).length, 0, '한 사람의 창 둘'); assert.strictEqual(pair([man('a', 1000, 99), man('b', 1000, 99, { acct: 'a' })], T0).length, 0);
  assert.strictEqual(pair([man('a', 1000, 99, { acct: null }), man('b', 1000, 99, { acct: null })], T0).length, 1, '아이디 없이도 된다');
  const [ten] = pair(Array.from({ length: 12 }, (_, i) => man('abcdefghijkl'[i], 1000 + i * 15, 1)), T0), sum = t => t.reduce((n, x) => n + x.rate, 0); assert.deepStrictEqual(ten.map(t => t.length), [5, 5], '열 명이 차면 바로'); assert(!names(ten).includes('l') && Math.abs(sum(ten[0]) - sum(ten[1])) <= 30, '두 팀이 비슷하게');
  assert.deepStrictEqual(pair([man('a', 1000, 40), man('b', 1000, 40), man('c', 1000, 40)], T0)[0].map(t => t.length).sort(), [1, 2]);
  assert.deepStrictEqual([sb.rankPt(1000, 1000, true), sb.rankPt(1000, 1000, false)], [25, -20]); assert(sb.rankPt(1000, 1300, true) > 40 && sb.rankPt(1300, 1000, true) < 10 && sb.rankPt(1000, 1300, false) > -8);
  const open = () => { let t = 1000; const s = sb.mmRoom(sb.newRoom(), [[man('a', 1000, 0), man('b', 1000, 0)], [man('c', 1000, 0)]], t), id = {}, go = (k, ...e) => { const r = sb.step(s, id[k] || '', {}, [...id[k] ? [] : [{ t: 'join', name: k }, { t: 'acct', dev: k }], ...e], t += 100); id[k] = r.id; s.pl[r.id].acct = k === 'x' ? null : k; for (const i of Object.values(id)) if (s.pl[i]) s.pl[i].seen = t; return r; }, wait = ms => { t += ms; for (const i of Object.values(id)) if (s.pl[i]) s.pl[i].seen = t; }, ban = k => { wait(31000); go(k); wait(11000); return go(k); }; return { s, id, go, wait, ban, P: k => s.pl[id[k]] }; }, sit = { t: 'pick', team: 1, char: 'bolt' }, ok = { t: 'ok', on: 1 };
  { const { s, go, P, wait, id } = open(); go('x', sit); assert(go('x', { t: 'start' }).mm.me === -1 && P('x').t == null && go('x').host === '', '뽑히지 않은 사람은 못 앉는다');
    go('a', sit, ok); go('c', sit, ok); assert.deepStrictEqual([P('a').t, P('c').t, s.ph], [0, 1, 'lobby']); assert.strictEqual(go('a').mm.rt[id.c], 1000); go('a', { t: 'ban', char: 'haze' }); assert(!P('a').bn && !P('a').ok && s.mm.at === 0, '모두 들어오기 전에는 밴도 완료도 없다');
    go('b', sit); go('a'); assert.strictEqual(s.mm.at, 1, '모두 들어오면 바로 밴'); go('a', { t: 'start' }, { t: 'stop' }, { t: 'bot', team: 1 }, { t: 'ban', char: 'constructor' }, ok); assert(!P('a').bn && !P('a').ok); go('a', { t: 'ban', char: 'haze' }); go('a', { t: 'ban', char: 'bolt' }); go('b', { t: 'ban', char: 'bolt' }); assert.deepStrictEqual({ ...go('a').mm.v }, { [id.a]: 'bolt', [id.b]: 'bolt' }); assert.deepStrictEqual({ ...go('c').mm.v }, {}, '상대 팀의 표는 안 보인다');
    assert.strictEqual(s.mm.at, 1); wait(9000); go('a'); assert.strictEqual(s.mm.at, 1); wait(1000); go('a'); assert.strictEqual(s.mm.at, 2, '밴은 10초'); assert.deepStrictEqual([...s.mm.ban], ['bolt', ''], '표가 가장 많은 한 명, 표가 없는 팀은 안 막는다'); assert(![P('a').c, P('b').c, P('c').c].includes('bolt') && P('a').c !== P('b').c); go('c', sit); assert.notStrictEqual(P('c').c, 'bolt', '두 팀 모두 못 쓴다');
    for (let i = 0; i < 300; i++) { const b = { t: 1 }; sb.botChar(s, b); assert.notStrictEqual(b.c, 'bolt', 'AI도 못 쓴다'); }
    go('a', ok); go('c', ok); assert.strictEqual(s.ph, 'lobby'); go('b', ok); assert.strictEqual(s.ph, 'prep', '모두 고르면 시작'); assert.strictEqual(sb.teamOf(s, 1).length, 2, '모자란 자리는 AI');
    const old = id.c; delete id.c; go('c', sit); assert(P('c').t === 1 && !P('c').al && s.pl[old].t == null, '새로 고친 사람이 자리를 물려받는다');
    for (const k of 'abc') P(k).sn = 9; s.sc = [6, 0]; sb.finish(s, 0, '', 9e4); assert.strictEqual(sb.ranked(s).map(r => r.id + r.d).join(), 'a25,b25,c-20');
    delete s.pl[id.b]; assert.strictEqual(sb.ranked(s).map(r => r.id + r.d).join(), 'a25,b-20,c-20', '나간 사람은 이긴 팀이어도 진 것'); P('a').rc = [20, 1]; s.pl[id.a].rc = [20, 1]; assert.strictEqual(sb.ranked(s)[0].d, 0, '같은 상대만 되풀이'); s.vs = 0; P('a').rc = null; assert.strictEqual(sb.ranked(s)[0].d, 0); }
  { const { s, go, wait } = open(); go('a', sit); go('b', sit); wait(31000); go('a'); assert(s.mm.st === 2 && s.ph === 'lobby' && !sb.ranked(s).length, '상대가 안 오면 취소, 점수 그대로'); }
  { const { s, go, wait, ban, P, id } = open(); go('a', sit); go('c', sit); ban('a'); wait(14000); go('a'); assert.strictEqual(s.ph, 'lobby'); wait(1000); go('a'); assert.strictEqual(s.ph, 'prep', '시간이 다 되면 온 사람끼리'); for (const k of 'ac') P(k).sn = 9; P('c').seen = -9e9; delete id.c; go('a'); wait(29000); go('a'); assert.notStrictEqual(s.ph, 'over'); wait(2000); go('a'); assert(s.ph === 'over' && s.win === 0); assert.strictEqual(sb.ranked(s).map(r => r.id + r.d).join(), 'a25,c-20', '안 온 사람은 세지 않는다'); wait(14000); go('a'); assert(s.ph === 'lobby' && s.mm.st === 1 && !sb.teamOf(s, 1).length); go('a', ok); go('a'); assert.strictEqual(s.ph, 'lobby', '끝난 방은 다시 시작하지 않는다'); }
  if (process.env.TEST_DATABASE_URL) (async () => { const M = require('./match'), pool = new (require('pg').Pool)({ connectionString: process.env.TEST_DATABASE_URL }), R = M.rankStore((q, v) => pool.query(q, v)); await pool.query('DROP TABLE IF EXISTS ranked; ' + M.TABLE);
    assert.strictEqual(await R.rankOf('a'), null); assert.strictEqual(await R.addRank('a', '가', 25, true), 1025); assert.strictEqual(await R.addRank('a', '가2', -20, false), 1005); assert.strictEqual(await R.addRank('b', '나', -500, false), 800); assert.deepStrictEqual(await R.rankOf('a'), { rt: 1005, g: 2, w: 1 }); assert.deepStrictEqual((await R.ranks('b')).map(r => [r.n, r.nm, r.me]), [[1, '가2', false], [2, '나', true]]); await pool.end(); console.log('랭크 저장소 점검 통과'); })().catch(e => { console.error(e); process.exit(1); });
  console.log('빠른 매칭 점검 통과');
}
{ // 대회 방: 관리자만 진행하고, 자리는 대진표가 정하고, 이긴 팀이 저절로 올라간다
  const K = { key: sb.ADMIN_KEY }, s = sb.newRoom(); s.free = true; s.cup = sb.newCup(0); let t = 1000; const id = {};
  const adm = (...e) => sb.step(s, '', K, e, t += 500), cup = (op, o) => adm({ t: 'cup', op, ...o }).cup, all = () => { for (const k in id) sb.step(s, id[k], {}, [], t); }, C = () => sb.cupView(s.cup), T = k => s.pl[id[k]].t;
  const enter = k => id[k] = sb.step(s, '', {}, [{ t: 'join', name: k }, { t: 'acct', dev: k }], t += 500).id;
  for (const k of 'abcdef') enter(k); all();
  sb.step(s, id.a, {}, [{ t: 'cup', op: 'split', size: 2 }, { t: 'pick', team: 0, char: 'bolt' }, { t: 'start' }, { t: 'map', map: 'depot' }], t += 500); assert(!C().teams.length && T('a') == null && s.ph === 'lobby' && !s.pick, '참가자는 진행할 수 없음');
  assert.strictEqual(sb.step(s, id.a, {}, [], t).host, '', '대회 방에는 방장이 없음');
  cup('split', { size: 2 }); assert.strictEqual(C().teams.length, 3); for (const i of [0, 1, 2]) assert.strictEqual(C().men.filter(m => m[3] === i).length, 2, '고르게 나눔');
  cup('teams', { list: ['가', '나', '다'] }); assert.strictEqual(JSON.stringify(C().rounds), '[[0,2,1,-1],[null,1],[null]]');
  const team = (k, tm) => sb.step(s, id[k], {}, [{ t: 'team', tm }], t += 500); team('a', 0); team('b', 0); team('c', 2); team('d', 1); team('e', 1); team('f', 9); adm();
  assert.strictEqual(C().men.map(m => m[3]).join(), '0,0,2,1,1,-1');
  cup('call', { m: '1-0' }); assert.strictEqual(C().now, null, '상대가 안 정해진 경기는 못 부름');
  adm({ t: 'start', map: 'depot' }); assert.strictEqual(s.ph, 'lobby', '부르기 전에는 시작 못 함');
  cup('call', { m: '0-0' }); all(); assert.deepStrictEqual(['a', 'b', 'c', 'd', 'f'].map(T), [0, 0, 1, null, null]);
  team('c', 0); assert.strictEqual(C().men[2][3], 2, '첫 경기를 부른 뒤로는 팀을 못 바꿈');
  adm({ t: 'start', map: 'depot' }); assert.strictEqual(s.ph, 'prep'); assert.strictEqual(sb.teamOf(s, 1).length, 2, '모자란 자리는 AI');
  const old = id.c; s.pl[old].seen = -1e9; delete id.c; adm(); assert(!s.pl[old]); enter('c'); adm(); all(); adm(); assert.strictEqual(T('c'), 1, '새로 고쳐도 자기 팀으로 돌아옴');
  sb.startRound(s, t); assert.strictEqual(sb.teamOf(s, 1).length, 2, '돌아오면 AI가 빠짐'); assert.strictEqual(sb.teamOf(s, 1).filter(m => m.bot).length, 1);
  { // 중계 카메라: 관리자와 쉬는 사람만 받고, 고른 선수는 쓰러질 때까지 두고, 쓰러지면 쓰러뜨린 선수로, 자동이면 맞붙은 선수로
    const see = () => adm().cam, at = n => { t += n - 500; for (const k in s.pl) s.pl[k].seen = 1e12; return see(); }, pl = [0, 1].map(i => Object.keys(s.pl).filter(k => s.pl[k].t === i)), [[p, p2], [q]] = pl;
    s.ph = 'live'; s.end = 1e12; for (const k of Object.keys(s.pl)) Object.assign(s.pl[k], { seen: 1e12, hp: 1e9 });
    assert(s.pl[see()[0]].al); assert.strictEqual(sb.step(s, id.a, {}, [], t).cam, undefined, '뛰는 사람은 중계를 받지 않음'); assert(sb.step(s, id.d, {}, [], t).cam);
    sb.step(s, id.d, {}, [{ t: 'cup', op: 'cam', id: p, v: 'top' }], t); assert.notStrictEqual(see()[1], 'top', '관리자만 고른다');
    assert.deepStrictEqual([...cup('cam', { id: p, v: 'eye' }) && see()], [p, 'eye', 0]); for (let i = 0; i < 30; i++) at(500); assert.strictEqual(see()[0], p, '고른 선수는 그대로');
    cup('cam', { id: 'constructor', v: 'x' }); assert.deepStrictEqual([...see()], [p, 'eye', 0]);
    cup('cam', { v: 'free', f: [1, 2, 3, .5, -1] }); assert.strictEqual(JSON.stringify(see().slice(1)), '["free",0,[1,2,3,0.5,-1]]', '자유 카메라 자리'); cup('cam', { f: [1, 'x', 3, 4, 5] }); assert.strictEqual(see()[3][1], 2); cup('cam', { v: 'eye' }); assert.strictEqual(see().length, 3);
    assert.strictEqual(adm().pl.find(o => o[0] === p)[30].length, 3, '관전자는 남은 스킬도 받는다'); assert(sb.step(s, id.a, {}, [], t).pl.every(o => o.length < 31), '뛰는 사람은 받지 않는다');
    s.pl[p].al = false; s.pl[p].kb = q; s.pl[q].al = true; at(500); assert.strictEqual(see()[0], p); at(2000); assert.strictEqual(see()[0], q, '쓰러지면 쓰러뜨린 선수로');
    Object.assign(s.pl[p], { al: true, kb: null }); cup('cam', { auto: 1 }); at(5000); Object.assign(s.pl[p2], { x: s.pl[q].x + 60, y: s.pl[q].y }); s.pl[q].al = true; at(5000); assert([p2, q].includes(see()[0]), '맞붙은 선수로');
    assert.strictEqual(adm().tv, 0); assert.strictEqual(sb.step(s, '', { ...K, tv: 1 }, [], t).tv, 1); sb.step(s, id.d, { tv: 1 }, [], t += 9000); assert.strictEqual(adm().tv, 0, '학생은 중계 창이 될 수 없음');
    for (const k of Object.keys(s.pl)) s.pl[k].seen = t; adm(); all();
  }
  s.sc = [2, 6]; sb.finish(s, 1, '', t); assert(s.msg.startsWith('다 최종 승리')); assert.strictEqual(C().win['0-0'], 1); assert.strictEqual(C().sc['0-0'].join(), '2,6'); assert.strictEqual(JSON.stringify(C().rounds[1]), '[2,1]');
  for (let i = 0; i < 30; i++) { adm(); all(); } adm(); assert(s.ph === 'lobby' && C().now === null && !sb.teamOf(s, 0).length && !sb.teamOf(s, 1).length);
  cup('win', { m: '1-0', k: 0 }); assert.strictEqual(C().rounds[2][0], 2, '우승'); assert.strictEqual(sb.cupChamp(s.cup), 2); s.cup.paid = 2; s.cup.men[0].got = 1;
  const keep = C(), s2 = sb.newRoom(); s2.free = true; s2.cup = sb.newCup(0); sb.step(s2, '', K, [{ t: 'cup', op: 'load', n: '반 대회', teams: keep.teams, seed: keep.rounds[0], win: keep.win, sc: keep.sc, fill: 1, men: [['a', 0]] }], 1);
  assert.strictEqual(JSON.stringify(sb.cupView(s2.cup).rounds), JSON.stringify(keep.rounds), '서버가 다시 켜져도 되살림'); sb.step(s2, '', {}, [{ t: 'join', name: 'a' }, { t: 'acct', dev: 'z' }], 900); sb.step(s2, '', K, [], 1800); assert.strictEqual(sb.cupView(s2.cup).men[0][3], 0);
  sb.step(s2, '', K, [{ t: 'cup', op: 'load', teams: ['x', 'y'], seed: [0, 0] }, { t: 'cup', op: 'win', m: '9-99', k: 0 }, { t: 'cup', op: 'put', no: 'x' }, { t: 'cup' }], 2400);
  cup('win', { m: '0-0', k: 0 }); assert.strictEqual(C().rounds[2][0], null, '앞 경기 결과를 바꾸면 뒤 경기는 다시'); cup('new'); assert(!C().teams.length && C().men.every(m => m[3] === -1 && !m[5]) && C().paid === null);
  console.log('대회 방 점검 통과');
}
{ // 경기 중에 새로고침: 15초 안에 같은 번호로 오면 자리와 기록이 그대로, 나가기를 누르면 바로 비운다
  use(MAPS); const s = sb.newRoom(), [a, b] = [0, 1].map(t => { const id = sb.step(s, null, {}, [], 0).id; s.pl[id].t = t; return id; }); sb.begin(s, 'depot', 0); s.pl[b].k = 3;
  const go = (id, t, e = []) => { s.pl[a].seen = t; return sb.step(s, id, {}, e, t); };
  go(a, 14000); assert.strictEqual(go(b, 14500).id, b); assert.strictEqual(s.pl[b].k, 3); go(b, 15000, [{ t: 'bye' }]); go(a, 15100); assert(!s.pl[b], '나가면 바로 빈다');
}
{ // 관전: 위아래 시선은 모두에게, 탄약과 손의 상태는 같은 편과 관전자에게만 간다
  use(MAPS); const c = sb, s = c.newRoom(), join = (n, t) => { const id = c.step(s, null, {}, [], 0).id; s.pl[id].t = t; return id; }, A = join('a', 0), B = join('b', 0), C = join('c', 1), V = join('v', null);
  c.begin(s, 'depot', 0); const see = (me, id, o = {}) => c.step(s, me, o, [], 100).pl.find(r => r[0] === id).slice(27), my = c.step(s, A, {}, [], 50), at = s.pl[A];
  c.step(s, A, { sp: my.sp, x: at.x, y: at.y, a: 0, pi: 999, hs: 12 * 16 + 5 }, [], 60);
  assert.deepStrictEqual([...see(B, A)], [65, 197, 0], '같은 편은 다 본다'); assert.strictEqual(JSON.stringify(see(V, A)), '[65,197,0,[1,1,1]]', '관전자는 남은 스킬까지 다 본다'); assert.deepStrictEqual([...see(C, A)], [65, null, 0], '적은 칼을 든 것은 보고 탄약은 못 본다');
  const cut = (t, hs) => c.step(s, A, { sp: my.sp, x: at.x, y: at.y, a: 0, pi: 999, hs }, [{ t: 'slash' }], t), cuts = () => s.ev.filter(e => e.t === 'slash').length; cut(1000, 4); cut(1100, 4); assert.strictEqual(cuts(), 1, '휘두르는 모습은 0.4초에 한 번'); cut(2000, 12 * 16); assert.strictEqual(cuts(), 1, '총을 들고는 못 벤다'); assert.deepStrictEqual([...see(C, A)], [65], '총을 들면 적에게는 아무것도 더 안 간다');
}
{ // 장치 위에 떨어진 총: 손이 닿는 거리(75) 어디서든 수비팀의 F는 해체에만 쓰이고, 공격팀은 그대로 바꿔 든다
  const c = vm.createContext({ eyeing: () => null, me: { x: 0, y: 0, z: 0 }, S: { ph: 'planted', atk: 0, my: { t: 1 }, dev: { x: 0, y: 0, z: 0 } }, onIt: (x, y, r) => Math.hypot(x - c.me.x, y - c.me.y) < r });
  vm.runInContext(['atDev', 'nearDev'].map(n => html.match(new RegExp(`^const ${n} = .*`, 'm'))[0].replace('const', 'var')).join('\n'), c);
  c.me.x = 54; assert(c.atDev() && c.nearDev()); c.me.x = 75; assert(!c.atDev() && c.nearDev()); c.S.my.t = 0; assert(!c.nearDev()); c.S.my.t = 1; c.S.ph = 'live'; assert(!c.nearDev());
  assert(/!acting && !nearDev\(\)\) \{/.test(html), 'F가 해체보다 총을 먼저 집음');
}
{ // 서버 검사(STRICT): 조작한 신호는 막고, 제대로 한 것은 늦게 몰려 와도 받아 준다
  use(MAPS); sb.STRICT = 1;
  const chars = html.slice(html.indexOf('const CHARS = {'), html.indexOf('\n};', html.indexOf('const CHARS = {'))), guns = html.slice(html.indexOf('const WEAPONS = { // 상점'));
  for (const [k, w] of Object.entries(sb.WEAPONS)) { const m = guns.match(new RegExp(`\\n  ${k}: .*?mag: (\\d+), +rl: ([\\d.]+)`)); assert.deepStrictEqual([w.mag, w.rl], [+m[1], +m[2]], k + ' 탄창'); }
  for (const c of Object.keys(sb.CD_OK)) if (!sb.NEW_KITS.includes(c)) { // 스킬을 고치고 RIGHT를 안 고치면 그 스킬이 실제 서버에서만 안 된다
    const row = chars.slice(chars.indexOf(`\n  ${c}: {`)).split('\n').slice(2, 6);
    ['Q', 'E', 'C', 'X'].forEach((k, i) => { const line = row.find(l => l.startsWith(`    ${k}: [`)), cd = +line.match(/', (\d+), '/)[1]; assert([0, cd].includes(sb.RIGHT[c][i][0]), c + k); for (const m of line.matchAll(/send\(\{ t: '(\w+)'(?:, k: '(\w+)')?/g)) if (sb.GUARD[m[1]]) assert(Object.keys(sb.RIGHT[c][i][1]).some(g => g === m[1] || g === m[1] + ':' + m[2]) || m[1] === 'recall', `${c} ${k}: ${m[0]}`); });
  }
  const game = (ca, cb = 'gard') => {
    const s = sb.newRoom(); let t = 1e6; s.free = true; const S = (id, evs = [], me) => { const p = s.pl[id]; return sb.step(s, id, me || (p ? { sp: sb.tok(s, p), x: p.x, y: p.y, a: p.a, z: p.z } : {}), JSON.parse(JSON.stringify(evs)), t); };
    const a = S('', [{ t: 'join', name: 'a' }]).id, b = S('', [{ t: 'join', name: 'b' }]).id; S(a, [{ t: 'pick', team: 0, char: ca }, { t: 'ok', on: 1 }]); S(b, [{ t: 'pick', team: 1, char: cb }, { t: 'ok', on: 1 }]); S(a, [{ t: 'map', map: 'depot' }, { t: 'start' }]);
    for (let i = 0; i < 99 && s.ph !== 'live'; i++) { t += 500; S(a); S(b); } assert.strictEqual(s.ph, 'live'); assert.strictEqual(sb.atkTeam(s), 0);
    return { s, S, p: s.pl[a], q: s.pl[b], a, b, go: (n, k = a, evs) => { for (; n > 0; n -= 100) { t += Math.min(n, 100); S(a); S(b); } if (evs) S(k, evs); } };
  };
  { const g = game('ember'), { s, S, p, q, a, b } = g, on = { t: 'work', on: 1 }, off = { t: 'work', on: 0 }, o = MAPS.depot.sites[0];
    S(a, [on, { t: 'plant' }]); g.go(4000, a, [{ t: 'plant' }]); assert.strictEqual(s.ph, 'live', '거점 밖에서는 설치할 수 없음');
    p.x = o.x + 50; p.y = o.y + 50; S(a, [{ t: 'plant' }]); g.go(3000); assert.strictEqual(s.ph, 'live', '시작도 안 하고 설치할 수 없음');
    S(a, [on]); g.go(1000, a, [off]); g.go(2500, a, [{ t: 'plant' }]); assert.strictEqual(s.ph, 'live', '중간에 멈추면 처음부터');
    S(a, [on]); g.go(2000, a, [{ t: 'plant' }, off]); assert.strictEqual(s.ph, 'live'); g.go(900); assert.strictEqual(s.ph, 'planted', '인터넷이 흔들려 일찍 온 설치는 시간이 차면 된다');
    S(b, [on, { t: 'defuse' }]); g.go(5000, b, [{ t: 'defuse' }]); assert.strictEqual(s.ph, 'planted', '멀리서는 해체할 수 없음');
    q.x = s.dev.x + 54; q.y = s.dev.y; S(b, [on, { t: 'dhalf' }]); assert(!s.dev.half, '바로 절반이 되지 않음'); g.go(2600, b, [off]); assert.strictEqual(s.dev.half, 1); S(b, [{ t: 'defuse' }]); assert.strictEqual(s.ph, 'planted');
    g.go(300, b, [on]); g.go(2400, b, [{ t: 'defuse' }, off]); assert.strictEqual(s.ph, 'end', '절반부터 이어서 해체'); }
  { const g = game('ember'), { s, S, p, q, a } = g, z = { t: 'zone', kind: 'burn', x: p.x + 200, y: p.y, r: 320, d: 9 };
    S(a, [z, z, { t: 'boom', x: q.x, y: q.y }, { t: 'rv', r: 9999 }, { t: 'use', k: 0 }, z]); assert.strictEqual(s.zn.length, 1, '한 번 쓰면 하나만'); assert.strictEqual(s.zn[0].r, 100); assert.strictEqual(s.rv.length, 0); assert.strictEqual(p.sk[0], 0);
    S(a, [{ t: 'use', k: 0 }, z]); assert.strictEqual(s.zn.length, 1, '남은 횟수가 없으면 안 됨');
    S(a, [{ t: 'use', k: 1 }]); g.go(300, a, [...Array(8)].map((_, i) => ({ ...z, x: p.x + 90 + i, r: 48 })).concat({ t: 'fwall', x: p.x, y: p.y, a: 0 })); assert.strictEqual(s.zn.length, 1, '불길 벽은 바닥에 불을 안 깐다'); assert(s.sm.length); }
  { const g = game('bolt'), { s, S, p, q, a } = g, hit = [{ t: 'shot', x1: 0, y1: 0, x2: 1, y2: 1, i: 0 }, { t: 'hit', target: g.b, part: 'legs' }], run = (n, gap) => { let k = 0; for (let i = 0; i < n; i++) { q.hp = 100; q.ar = 0; g.go(gap, a, hit); if (q.hp < 100) k++; } return k; };
    s.end = 1e12; q.x = p.x + 100; q.y = p.y; p.a = 0; S(a, [hit[1]]); assert.strictEqual(q.hp, 100, '쏘지 않고 맞힐 수 없음');
    assert.strictEqual(run(12, 350), 12); g.go(1400); assert.strictEqual(run(12, 350), 12, '장전하면 다시 12발'); const n = run(600, 350); assert(n < 510, '장전 없이 계속 쏠 수 없음: ' + n);
    p.clip = null; let k = 0; for (let i = 0; i < 10; i++) { k += run(12, 350); g.go(1300); } assert.strictEqual(k, 120, '제대로 장전하는 사람은 한 발도 안 버려진다'); }
  sb.STRICT = 0; use(MAPS1);
  console.log('서버 검사 점검 통과');
  { // 두 자루 들기와 장치 버리기 (진짜 서버의 검사를 켠 채)
    sb.STRICT = 1; use(MAPS); const g = game('hawk'), { s, S, p, q, a, b } = g, sw = w => ({ t: 'sw', w, v: p.gn[0] }), shot = { t: 'shot', x1: 0, y1: 0, x2: 1, y2: 1, i: 0 }, hit = [shot, { t: 'hit', target: b, part: 'body' }], slots = () => [p.w, p.o && p.o[0]].join();
    s.ph = 'prep'; s.end = 1e12; p.cr = 9000; const v0 = p.gn[0];
    S(a, [{ t: 'buy', w: 'magnum' }]); assert.strictEqual(slots(), 'magnum,', '권총은 권총 칸에'); S(a, [{ t: 'buy', w: 'rifle' }]); assert.strictEqual(slots(), 'rifle,magnum'); S(a, [{ t: 'buy', w: 'rifle' }, { t: 'buy', w: 'magnum' }]); assert.strictEqual(p.cr, 5200, '가진 총은 다시 안 산다');
    S(a, [{ t: 'buy', w: 'burst' }]); assert.strictEqual(slots(), 'rifle,burst', '주무기를 든 채 산 권총은 넣어 둔다'); const out = S(a); assert.deepStrictEqual(JSON.parse(JSON.stringify([out.g2, out.sl])), [['burst', 0, 0], ['burst', 500, 'magnum']]); assert(out.gs.some(x => x[0] === a && x[1] === 'burst')); assert.strictEqual(S(b).gs.length, S(a).gs.length);
    S(a, [{ t: 'sell' }]); assert.strictEqual(slots(), 'rifle,magnum'); S(a, [{ t: 'sell' }]); assert.strictEqual(slots(), 'magnum,'); S(a, [{ t: 'sell' }, { t: 'sell' }]); assert.strictEqual(slots(), 'pistol,'); assert.strictEqual(p.cr, 9000, '모두 되팔면 처음 돈');
    S(a, [{ t: 'buy', w: 'rifle' }, { t: 'sw', w: 'pistol', v: v0 }]); assert.strictEqual(p.w, 'rifle', '서버가 총을 바꾸기 전에 누른 것은 무시'); S(a, [sw('sniper'), sw('constructor')]); assert.strictEqual(p.w, 'rifle', '없는 총으로는 못 바꾼다');
    s.ph = 'live'; p.eq = { rifle: 20, pistol: 63 }; q.x = p.x + 100; q.y = p.y; p.a = 0; const hurt = evs => { q.hp = 100; q.ar = 0; g.go(500, a, evs); return 100 - q.hp; };
    assert.strictEqual(hurt(hit), 34); assert.strictEqual(hurt([sw('pistol'), ...hit]), 26, '바꾼 총의 피해'); assert.strictEqual(sb.skinOf(p), 63); assert.strictEqual(hurt([shot, sw('rifle'), hit[1]]), 0, '권총으로 쏘고 소총으로 맞힐 수 없음');
    let n = 0; for (let i = 0; i < 200; i++) { q.hp = 100; g.go(100, a, [sw('pistol'), sw('rifle'), ...hit]); if (q.hp < 100) n++; } assert(n < 170, '총을 바꿔서 탄창을 채울 수 없음: ' + n);
    const at = { sp: sb.tok(s, p), x: p.x, y: p.y, a: 0, z: 0 }; S(a, [], { ...at, w: 'pistol', gv: p.gn[0] }); assert.strictEqual(p.w, 'pistol', '신호가 사라져도 화면이 든 총에 맞춘다'); S(a, [], { ...at, w: 'rifle', gv: p.gn[0] - 1 }); assert.strictEqual(p.w, 'pistol');
    // 처치는 손에 든 총으로: 넣어 둔 총의 스킨과 킬수는 안 바뀐다
    const rq = p.rq || 0; p.k = 0; const mate = S('', [{ t: 'join', name: 'c' }]).id; Object.assign(s.pl[mate], { t: 1, al: true, hp: 100, x: 1, y: 1 }); s.pl[b].cr = 0; g.go(500); q.hp = 1; S(a, hit); assert.strictEqual(q.al, false); assert.strictEqual((p.rq || 0) - rq, 1, '레퀴엠을 든 총으로 처치하면 센다');
    Object.assign(q, { al: true, hp: 1, x: p.x + 100, y: p.y }); S(a, [sw('rifle')]); g.go(2100); q.hp = 1; q.al = true; S(a, hit); assert.strictEqual(q.al, false); assert.strictEqual((p.rq || 0) - rq, 1, '다른 총으로 처치하면 안 센다'); Object.assign(q, { al: true, hp: 100 });
    // 줍기: 같은 종류끼리만 바뀌고, 놓은 총의 남은 탄이 따라간다
    const put = (w, o) => { s.dr = [{ x: p.x + 40, y: p.y, z: 0, w, k: 0, t: 0, m: 3, ...o }]; }, take = (w, m) => S(a, [{ t: 'take', x: s.dr[0].x, y: s.dr[0].y, w, m }]);
    put('magnum'); take('magnum', 5); assert.strictEqual(slots(), 'rifle,magnum'); assert.strictEqual(s.dr.length, 0, '기본 권총은 놓지 않는다'); put('burst'); take('burst', 4); assert.strictEqual(slots(), 'rifle,burst'); assert.deepStrictEqual([s.dr[0].w, s.dr[0].m], ['magnum', 4]);
    put('smg'); S(a, [sw('burst')]); take('smg', 9); assert.strictEqual(slots(), 'smg,burst', '권총을 들고 주무기를 주우면 주무기를 든다'); assert.deepStrictEqual([s.dr[0].w, s.dr[0].m, s.dr[0].k], ['rifle', 9, 20]);
    s.dr = []; S(a, [{ t: 'drop', m: 11 }]); assert.strictEqual(slots(), 'burst,'); S(a, [{ t: 'drop', m: 2 }]); assert.strictEqual(slots(), 'pistol,'); S(a, [{ t: 'drop' }]); assert.deepStrictEqual(s.dr.map(d => d.w + d.m), ['smg11', 'burst2'], '기본 권총은 못 버린다');
    g.go(1700); assert.strictEqual(slots(), 'smg,burst', '빈 칸은 밟아서 줍는다'); assert.strictEqual(s.dr.length, 0);
    // 필살기, 쓰러짐, 다음 라운드
    p.u = sb.ULT; S(a, [sw('burst'), { t: 'ult' }]); assert.strictEqual(slots(), 'sniper,burst', '호크: 주무기만 바뀐다'); assert.deepStrictEqual(s.dr.map(d => d.w), ['smg']); s.dr = [];
    // 장치 버리기
    assert.strictEqual(p.dv, 1); q.x += 3000; S(b, [{ t: 'ddrop' }]); assert.strictEqual(s.dd, null, '수비팀은 버릴 것이 없다'); S(a, [{ t: 'ddrop' }]); assert.strictEqual(p.dv, 0); assert.strictEqual(Math.round(s.dd.x - p.x), 45); assert.strictEqual(S(a).car, null);
    const go = x => { p.mb = null; S(a, [], { sp: sb.tok(s, p), x, y: p.y, a: 0, z: 0 }); }, x0 = p.x; go(x0 + 40); assert.strictEqual(p.dv, 0, '버린 사람은 바로 다시 안 줍는다'); go(x0 - 30); go(x0 + 30); assert.strictEqual(p.dv, 1, '멀어졌다 오면 줍는다'); assert.strictEqual(s.dd, null);
    S(a, [{ t: 'ddrop' }]); const pal = S('', [{ t: 'join', name: 'd' }]).id, P2 = s.pl[pal]; Object.assign(P2, { t: 0, al: true, hp: 100, x: s.dd.x, y: s.dd.y, gz: 0, z: 0, sp: 0 }); S(pal); assert.strictEqual(P2.dv, 1, '같은 팀이 줍는다'); assert.strictEqual(s.dd, null);
    { const { pack, unpack } = require('./handoff'), h = unpack(pack(s, 2e12), 2e12 + 900), w = h.pl[a]; assert.deepStrictEqual(JSON.parse(JSON.stringify([w.w, w.o, w.gn])), JSON.parse(JSON.stringify([p.w, p.o, p.gn])), '경기를 넘겨도 두 자루가 그대로다'); }
    { const old = p.o, gn = p.gn; delete p.o; delete p.gn; p.clip = { b: 4000, t: 1, k: 'x', n: 3 }; const o = S(a, [{ t: 'sw', w: 'pistol', v: 0 }, shot]); assert.strictEqual(p.w, 'pistol', '옛 서버가 넘긴 방: 두 번째 칸이 없으면 기본 권총'); assert.strictEqual(o.g2[0], 'sniper'); S(a, [{ t: 'sw', w: 'sniper', v: 0 }]); assert.strictEqual(p.w, 'sniper'); p.o = old; p.gn = gn; }
    q.cr = 9000; Object.assign(q, { w: 'pistol', wk: null, o: ['lmg', null], hp: 1, x: p.x + 100, al: true, a: Math.PI }); s.dr = []; g.go(2100); S(a, hit); assert.strictEqual(q.al, false); assert.deepStrictEqual(s.dr.map(d => d.w), ['lmg'], '권총을 든 채 쓰러져도 주무기가 떨어진다'); assert.deepStrictEqual([q.w, q.o], ['pistol', null]);
    S(a, [sw('burst')]); s.pl[mate].al = false; for (let i = 0; i < 200 && s.ph !== 'prep'; i++) { if (s.ph === 'live') s.end = 0; g.go(500); } assert.strictEqual(s.ph, 'prep'); assert.strictEqual(slots(), 'sniper,burst', '다음 라운드는 주무기를 들고 시작');
    p.eq = { sniper: 83 }; p.wk = null; p.zk = { 83: 3 }; assert.deepStrictEqual([...S(a, [sw('burst')]).g2], ['sniper', 83, 3], '넣어 둔 제로의 단계를 화면에 알려 준다'); assert.strictEqual(S(a, [sw('sniper')]).pl.find(r => r[0] === a)[26], 3);
    sb.STRICT = 0; use(MAPS1); console.log('두 자루 들기와 장치 버리기 점검 통과'); }
}
{ // 시즌 글: 캐릭터나 맵을 더하고 시즌을 안 고치면 빈칸이 생긴다
  const w = {}; vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'public', 'season.js'), 'utf8'), { window: w, location: { search: '' } });
  { const S = w.season, end = { pad: a => a[0], heart: () => .6, pluck: () => 1, tick: () => .1, drum: () => .8, wind: a => a[0] }; let n = 0; // 로비 음악: 되풀이하는 길이 안에서 시작하고, 울림(2.4초)까지 겹치는 구간 안에서 끝난다
    S.lay(new Proxy({}, { get: (_, f) => (t, ...a) => { n++; assert(t >= 0 && t < S.LOOP && a.every(Number.isFinite) && t + end[f](a) + 2.4 <= S.LOOP + S.TAIL, `로비 음악 ${f} ${t}`); } })); assert(n > 100); }
  const S = w.season, chars = [...html.slice(html.indexOf('const CHARS = {'), html.indexOf('\n};', html.indexOf('const CHARS = {'))).matchAll(/^  (\w+): \{ name/gm)].map(m => m[1]), maps = Object.keys(S.map), pic = k => assert(fs.existsSync(path.join(__dirname, 'public/art', `season-${k}.webp`)), '시즌 그림이 없음: ' + k);
  assert.deepStrictEqual(Object.keys(S.says).sort(), chars.sort(), '한마디가 없는 캐릭터'); for (const m of maps) assert(html.includes(`  ${m}: `) || html.includes(`${m}: {`), m);
  for (const k of [...chars.filter(c => !['ordo', 'dan', 'geumeum', 'kael', 'justia', 'tempo', 'ieum', 'volto', 'peony', 'tundra', 'lumen', 'mint', 'vega', 'rivet', 'morrow', 'echo', 'palette', 'rift', 'solene', 'nix', 'vanta', 'ciel', 'anchor', 'haven', 'hanul', 'corvin'].includes(c)), ...maps, 'key', 'core', 'cliff', 'beam']) pic(k); // 오르도, 단, 그믐, 카엘, 유스티아는 시즌 이야기에 안 나와 시즌 그림이 없다
  assert.strictEqual(S.eps.length, 6); for (const [m, t, say] of S.eps) { assert(maps.includes(m), t); for (const l of say) assert(!l[0] || chars.includes(l[0]), t + ': ' + l[0]); }
  { // 시즌 2~5: season2.js~season5.js가 season.js에 끼워진다
    for (const n of [1, 2, 3, 4, 5]) { const o = {}; vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'public/news.js'), 'utf8'), { window: o, SN: n }); assert.strictEqual(['2027-01-20', '2027-01-13', '2027-01-05', '2026-12-30'].filter(d => o.news.some(x => x.d === d)).length, n - 1, '시즌 소식은 그 시즌부터'); assert(n > 1 || !/시즌 [2-9]/.test(JSON.stringify(o.news)), '시즌 1에서는 다음 시즌을 알리지 않는다'); assert(o.news.every((x, i) => !i || x.d < o.news[i - 1].d), '시즌 소식 순서'); }
    for (const N of [2, 3, 4, 5]) { const w3 = {}; for (const f of ['season' + N, 'season']) vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'public', f + '.js'), 'utf8'), { window: w3, location: { search: '' } }); { const o = { seasonNext: w3.seasonNext }; vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'public/season.js'), 'utf8'), { window: o, location: { search: '?solo=1&story=2' } }); assert.strictEqual(o.season.eps[0][1], S.eps[0][1], '스토리 모드는 언제나 시즌 1 이야기'); } const T = w3.season, has = k => /^season\d/.test(k) ? assert(fs.existsSync(path.join(__dirname, 'public/art', k + '.webp')), k) : T.pics.includes(k) ? assert(fs.existsSync(path.join(__dirname, 'public/art', `season${N}-${k}.webp`)), k) : pic(k);
    for (const c of chars) assert(T.says[c]?.trim(), `시즌 ${N} 한마디가 없는 캐릭터 ` + c); assert.deepStrictEqual(Object.keys(T.map).sort(), Object.keys(MAPS1).filter(m => !(MAPS1[m].from > Date.parse([0, 0, '2026-12-30', '2027-01-05', '2027-01-13', '2027-01-20'][N] + 'T00:00:00+09:00'))).sort(), '그 시즌에 열린 맵마다 한 줄'); assert.strictEqual(T.eps.length, 6); assert.notStrictEqual(T.name, S.name); assert(T.last && (N > 4 || fs.existsSync(path.join(__dirname, 'public/art', `season${N}-city.webp`)))); assert.strictEqual(!!T.trailer, !!w3.seasonNext.draw, '예고 영상이 없는 시즌에는 단추도 없다');
    for (const k of [...T.scenes, ...T.cast, ...T.pics]) has(k); for (const [m, t, say] of T.eps) { has(m); for (const [who, line, act, to, look = ''] of say) { assert(['', 'letter', 'diary', 'file', 'radio', 'night', 'photo'].includes(look) && (look !== 'photo' || to) && line.trim() && (!who || chars.includes(who) || T.names[who]) && (!act || ['dark', 'light', 'shake', 'knock', 'tick', 'breath'].includes(act)), t + ': ' + line); if (who) has(who); if (to) has(to); } }
    if (w3.seasonNext.cuts) { assert(fs.existsSync(path.join(__dirname, 'public', w3.seasonNext.film))); let z = 0, f = 0; for (const [a, b, at] of w3.seasonNext.cuts) { assert(a >= z && b > a && b <= T.LEN && Math.abs(at - f) < .01, '예고편 필름 자리 ' + a); z = b; f = at + b - a; } const [p, , at] = w3.seasonNext.cuts[1]; assert(T.frameAt(p + 1)[0] > at && !T.frameAt(5)[1]); }
    const end = { pad: a => a[0], pluck: () => 1, tick: () => .1, wind: a => a[0], heart: () => .6 }; let n = 0; T.lay(new Proxy({}, { get: (_, f) => (t, ...a) => { n++; assert(t >= 0 && t < T.LOOP && a.every(Number.isFinite) && t + end[f](a) + 2.4 <= T.LOOP + T.TAIL, `시즌 ${N} 로비 음악 ${f} ${t}`); } })); assert(n > 100); }
  }
  console.log('시즌 점검 통과');
  { // 스토리 모드: 자리는 모두 벽 밖이고 시작한 곳에서 걸어갈 수 있다. 사람, 총, 종류의 이름이 맞고 대사가 앞뒤로 나뉜다
    const v = { window: {}, document: {} }; vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'public', 'story.js'), 'utf8'), v); const { EPS, KIND, opened } = v.window.saga, s = sb.newRoom(), who = (l, n) => { for (const [c, t] of l || []) assert(chars.includes(c) && t, n + ' 대사'); };
    use(MAPS); s.lv = { op: -1, k: 'dark', i: 0, ph: 3, at: 0 }; const o2 = {}; vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'public', 'season2.js'), 'utf8'), { window: o2 }); const eps = [...S.eps, ...o2.season2.eps]; assert.strictEqual(EPS.length, eps.length); assert(opened({}, 0) && !opened({}, 1) && opened({ st1: 1 }, 1) && opened({}, 6) && !opened({ st6: 1 }, 7) && opened({ st7: 1 }, 7));
    EPS.forEach((E, i) => {
      if (i < 6) assert.strictEqual(E.map, S.eps[i][0]); assert(E.cut > 0 && E.cut < eps[i][2].length); for (const q of E.steps) { assert(!q.sec || q.k === 'use' || q.n && q.lost, i + 1 + '화 제한 시간의 글'); assert(!q.still || ['go', 'collect'].includes(q.k)); } s.map = E.map; for (const c of [E.hero, ...E.pals, ...E.cast, ...(E.sides || []).flatMap(d => d.c)]) assert(chars.includes(c), i + 1 + '화 캐릭터 ' + c); assert(sb.WEAPONS[E.gun]);
      const f = sb.field(s, Math.floor(E.start[0] / sb.CELL), Math.floor(E.start[1] / sb.CELL), 0), can = ([x, y], n) => { const c = sb.cellAt(f, [x, y, 0]); assert(!sb.inWall(s, x, y, 16, 0) && f.open[c] && f.d[c] < 1e6 && f.d[c] >= 0, `${i + 1}화 ${n} 자리 ${x},${y}`); };
      can(E.start, '시작'); E.steps.forEach((q, k) => { const n = k + 1 + '단계'; for (const o of [q.at, q.from, ...q.orbs || [], ...q.path || []]) if (o) can(o, n); for (const o of (q.waves || []).flat().concat((q.boss || []).flatMap(b => b.with || []))) { assert(KIND[o[0]], n); can([o[1], o[2]], n + ' 잔상'); } for (const b of q.boss || []) { can(b.at, n); assert(chars.includes(b.c)); } who(q.say, n); Object.values(q.mid || {}).forEach(l => who(l, n)); });
    });
  }
  { const Q = require('./pass'), next = d => new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10), s2 = fs.readFileSync(path.join(__dirname, 'public', 'season2.js'), 'utf8').match(/end: '([^']+)'/)[1]; assert.deepStrictEqual([next(S.end), next(s2)], [Q.S1.end, Q.S2.end], '시즌이 끝나는 날'); assert(fs.readFileSync(path.join(__dirname, 'public', 'news.js'), 'utf8').includes(`d: '${Q.S2.from}'`), '시즌 2 소식'); for (const f of ['index.html', 'cards.js']) assert(fs.readFileSync(path.join(__dirname, 'public', f), 'utf8').includes(`'${Q.S2.from}T00:00:00+09:00'`), '시즌 2가 시작하는 날: ' + f);
    const s3 = fs.readFileSync(path.join(__dirname, 'public', 'season3.js'), 'utf8').match(/end: '([^']+)'/)[1]; assert.strictEqual(next(s3), Q.S3.end); assert(fs.readFileSync(path.join(__dirname, 'public', 'news.js'), 'utf8').includes(`d: '${Q.S3.from}'`)); for (const f of ['index.html', 'cards.js']) assert(fs.readFileSync(path.join(__dirname, 'public', f), 'utf8').includes(`'${Q.S3.from}T00:00:00+09:00'`), '시즌 3이 시작하는 날: ' + f);
    const s4 = fs.readFileSync(path.join(__dirname, 'public', 'season4.js'), 'utf8').match(/end: '([^']+)'/)[1]; assert.strictEqual(next(s4), Q.S4.end); assert(fs.readFileSync(path.join(__dirname, 'public', 'news.js'), 'utf8').includes(`d: '${Q.S4.from}'`)); for (const f of ['index.html', 'cards.js']) assert(fs.readFileSync(path.join(__dirname, 'public', f), 'utf8').includes(`'${Q.S4.from}T00:00:00+09:00'`), '시즌 4가 시작하는 날: ' + f);
    const s5 = fs.readFileSync(path.join(__dirname, 'public', 'season5.js'), 'utf8').match(/end: '([^']+)'/)[1]; assert.strictEqual(next(s5), Q.S5.end); assert.strictEqual(MAPS1.well.from, Date.parse(Q.S5.from + 'T00:00:00+09:00'), '시즌 5 맵이 열리는 날'); assert(fs.readFileSync(path.join(__dirname, 'public', 'news.js'), 'utf8').includes(`d: '${Q.S5.from}'`)); for (const f of ['index.html', 'cards.js']) assert(fs.readFileSync(path.join(__dirname, 'public', f), 'utf8').includes(`'${Q.S5.from}T00:00:00+09:00'`), '시즌 5가 시작하는 날: ' + f); }
  { // 시즌 2: 12월 30일 0시(한국)에 켜지고, 그 전에는 색이 하나도 안 바뀐다. 편 색은 언제나 그대로
    const code = html.slice(html.indexOf('// 시즌 2: 한국 시각'), html.indexOf('if (SN > 1) { document')), at = (now, host = 'corelock-6yy7.onrender.com', search = '?season=2') => vm.runInNewContext(code + ';[S2, dusk("#7df4e5 #0a1c2788 #58acff #fff")]', { Date: { now: () => Date.parse(now), parse: Date.parse }, location: { hostname: host, search } });
    assert.deepStrictEqual([...at('2026-12-29T23:59:59+09:00')], [false, '#7df4e5 #0a1c2788 #58acff #fff'], '시즌 2가 일찍 켜짐');
    const [on, css] = at('2026-12-30T00:00:00+09:00'); assert(on && /^#[0-9a-f]{6} #[0-9a-f]{6}88 #58acff #fff$/.test(css) && !css.includes('7df4e5') && !css.includes('0a1c27'), '시즌 2 색 ' + css);
    assert(at('2026-12-25T00:00:00+09:00', 'localhost')[0], '시즌 2 미리 보기');
    const css3 = at('2027-01-05T00:00:00+09:00')[1]; assert.strictEqual(at('2027-01-04T23:59:59+09:00')[1], css, '시즌 3이 일찍 켜짐'); assert(/^#[0-9a-f]{6} #[0-9a-f]{6}88 #58acff #fff$/.test(css3) && css3 !== css && !css3.includes('7df4e5'), '시즌 3 색 ' + css3);
    assert.strictEqual(at('2026-12-25T00:00:00+09:00', 'localhost', '?season=3')[1], css3); const css4 = at('2027-01-13T00:00:00+09:00')[1]; assert.strictEqual(at('2027-01-12T23:59:59+09:00')[1], css3, '시즌 4가 일찍 켜짐'); assert(/^#[0-9a-f]{6} #[0-9a-f]{6}88 #58acff #fff$/.test(css4) && css4 !== css3 && !css4.includes('7df4e5'), '시즌 4 색 ' + css4); const css5 = at('2027-01-20T00:00:00+09:00')[1]; assert.strictEqual(at('2027-01-19T23:59:59+09:00')[1], css4, '시즌 5가 일찍 켜짐'); assert(/^#[0-9a-f]{6} #[0-9a-f]{6}88 #58acff #fff$/.test(css5) && css5 !== css4 && !css5.includes('7df4e5'), '시즌 5 색 ' + css5); { // 예고편 첫 공개는 28일 13시 30분부터 시즌 2가, 1월 11일 11시 30분부터 시즌 4가 열릴 때까지(시즌 3은 게임에서 첫 공개를 하지 않는다), 하늘은 시즌 2의 하루마다 한 걸음
      const say = (now, host = 'corelock-6yy7.onrender.com', search = '?premiere=2&day=7') => vm.runInNewContext(code + ';[premiereOn(Date.now()), skyDay(Date.now())].join()', { Date: { now: () => Date.parse(now), parse: Date.parse }, location: { hostname: host, search } });
      assert.deepStrictEqual(['2026-12-28T13:29:59', '2026-12-28T13:30:00', '2026-12-29T23:59:59', '2026-12-30T00:00:00', '2027-01-02T23:59:59', '2027-01-04T11:29:59', '2027-01-04T11:30:00', '2027-01-04T23:59:59', '2027-01-05T00:00:00', '2027-01-11T11:29:59', '2027-01-11T11:30:00', '2027-01-13T00:00:00'].map(t => say(t + '+09:00')), ['0,0', '2,0', '2,0', '0,0', '0,3.6', '0,6', '0,6', '0,6', '0,6', '0,6', '4,6', '0,6'], '예고편 첫 공개와 하늘의 날짜');
      assert.strictEqual(say('2026-12-25T00:00:00+09:00', 'localhost'), '2,6', '내 컴퓨터에서 미리 보기'); }
    assert(!at('2026-12-25T00:00:00+09:00', undefined, '?season=3')[0] && at('2026-12-25T00:00:00+09:00', undefined, '?season=3')[1].startsWith('#7df4e5'), '실제 게임에서는 미리 보기가 안 된다');
  }
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'public', 'news.js'), 'utf8'), { window: w }); // 업데이트 내역: 새 날짜가 위, 빈칸 없음
  w.news.forEach(({ d, in: groups }, i) => { assert(/^\d{4}-\d\d-\d\d$/.test(d) && (!i || d < w.news[i - 1].d), '업데이트 내역 날짜 ' + d); for (const row of Object.values(groups).flat()) assert(row.length === 2 && row.every(t => typeof t === 'string' && t.trim()), '업데이트 내역 ' + d + ' ' + row); });
  { const w2 = {}; vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'public', 'news.js'), 'utf8'), { window: w2, SN: 2 }); const P = w2.newsPin; if (P) { assert(/^\d{4}-\d\d-\d\d$/.test(P.until) && P.t && w2.news.some(n => Object.values(n.in).flat().some(r => r[0] === P.row)), '고정 소식과 같은 줄이 소식에 있어야 한다'); for (const r of Object.values(P.in).flat()) assert(r.length === 2 && r.every(t => t.trim()), '고정 소식 빈칸'); } }
  { // 저절로 뜨는 팝업은 안 본 소식만: 계정에 적히는 길이 안에 들고, 본 기록을 빼면 새 줄만 남는다
    for (const { d, in: g } of w.news) { const t = Object.values(g).flat().map(r => r[0]); assert(t.length < 100 && new Set(t).size === t.length && t.every(s => s.length <= 40), '업데이트 내역의 굵은 글이 길거나 겹침 ' + d); }
    const left = vm.runInNewContext(html.match(/const newsLeft = (.*);/)[1]), N = [{ d: '2026-12-25', in: { a: [['가', ''], ['나', '']], b: [['다', '']] } }, { d: '2026-12-24', in: { a: [['라', '']] } }], say = r => left(N, r).flatMap(n => Object.values(n.in).flat().map(x => x[0])).join('');
    assert.deepStrictEqual([[], ['2026-12-24', '라'], ['2026-12-25', '가', '다'], ['2026-12-25', '가', '나', '다'], ['2026-12-26']].map(say), ['가나다라', '가나다', '나', '', '']);
  }
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'public', 'bios.js'), 'utf8'), { window: w }); const { rows, ...bios } = w.bios; // 캐릭터 소개: 빠진 사람, 빈칸, 겹치는 글, 이름이 바뀐 스킬
  { const w2 = {}; vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'public', 'podium.js'), 'utf8'), { window: w2 }); const P = w2.podiumKit({ THREE: { Vector3: class {}, Matrix4: class {}, Object3D: class {} } }); assert.strictEqual(Object.keys(P.WHO).sort().join(), [...chars].sort().join(), '승리 포즈가 없는 캐릭터'); assert(Object.values(P.WHO).every(k => P.POSES[k]), '없는 승리 포즈'); }
  assert.deepStrictEqual(Object.keys(bios).sort(), chars.sort(), '소개가 없는 캐릭터'); assert.strictEqual(new Set(Object.values(bios).flatMap(b => b.slice(1))).size, chars.length * (rows.length - 1), '소개 글이 서로 겹침');
  for (const id of chars) { const at = html.indexOf(`\n  ${id}: { name: '`), skill = bios[id][4].split('.')[0]; assert(bios[id].length === rows.length && bios[id].every(t => t.trim()), id); assert(html.slice(at, html.indexOf('\n  ', html.indexOf('\n    X: [', at) + 1)).includes(`: ['${skill}', `), id + '에게 없는 스킬: ' + skill); }
  console.log('캐릭터 소개 점검 통과');
}
{ // 숨은 비밀(secrets.js): 물건마다 공격 진영에서 걸어서 닿는지, 다른 F(문, 대포, 태엽)와 거점과 무너지거나 움직이는 것에서 떨어져 있는지, 글과 칭호가 맞는지
  const w = {}; for (const f of ['secrets', 'cards']) new Function('window', fs.readFileSync(path.join(__dirname, 'public', f + '.js'), 'utf8'))(w);
  const D = w.secretsOf(), ids = Object.keys(MAPS).filter(id => D.LIST[id]), C = 13, near = (r, x, y, p) => x > r[0] - p && x < r[0] + r[2] + p && y > r[1] - p && y < r[1] + r[3] + p, { TITLES, has } = w.cardBook(['bolt'], id => id, [], D.ids.map(id => [id, D.LIST[id].name]));
  assert.deepStrictEqual(D.ids, Object.keys(MAPS), '숨은 물건이 없는 맵이 있거나 차례가 다르다'); assert.deepStrictEqual(D.ids, [...html.match(/WEAPONS\[w\]\.name\]\), \[([^\]]+)\]\.map/)[1].matchAll(/'(\w+)'/g)].map(m => m[1]), '칭호 번호는 맵 차례를 따른다');
  ids.forEach((id, k) => {
    const m = MAPS[id], L = D.LIST[id], up = z => m.boxes && z > 50 ? 1 : 0, at = v => Math.round(v / C) * C, q = [[at(sb.MAPS[id].atk[0]), at(sb.MAPS[id].atk[1]), 0]], seen = new Set();
    for (let i = 0; i < q.length; i++) for (const [a, b] of [[C, 0], [-C, 0], [0, C], [0, -C]]) { const x = q[i][0] + a, y = q[i][1] + b, z0 = q[i][2], z = m.floor(x, y, z0), s = x + ',' + y + ',' + up(z); if (seen.has(s) || z - z0 > 12.5 || x < 14 || y < 14 || x > m.W - 14 || y > m.H - 14 || m.walls.concat(m.at(z)).some(r => near(r, x, y, 14))) continue; seen.add(s); q.push([x, y, z]); }
    assert.strictEqual(L.items.length, 3); assert.strictEqual(L.name, m.name); assert.strictEqual(TITLES[k < 10 ? 931 + k : 935 + k].n, L.title); assert(['file', 'letter', 'diary', 'radio', 'night'].includes(L.page[0]));
    for (const [n, say, hint, [x, y, z = 0]] of L.items) {
      assert(n && say && hint); assert(q.some(c => Math.hypot(c[0] - x, c[1] - y) < 45 && Math.abs(c[2] - z) < 12), `걸어서 못 닿는 숨은 물건: ${id} ${n}`); assert(Math.abs(m.floor(x, y, z) - z) < 1 && !m.walls.concat(m.at(z)).some(r => near(r, x, y, 6)), `벽에 묻힌 숨은 물건: ${id} ${n}`);
      assert(!m.sites.some(s => near([s.x, s.y, s.w, s.h], x, y, 30)) && ![...m.brk, ...m.fall].some(r => near(r, x, y, 30)), `거점이나 바뀌는 자리의 숨은 물건: ${id} ${n}`);
      for (const [a, b] of [...m.doors.map(d => [d[0] + d[2] / 2, d[1] + d[3] / 2]), ...m.tp, ...m.jp, ...(m.guns || []), ...(m.key ? [m.key] : [])]) assert(Math.hypot(a - x, b - y) > 150, `문이나 장치와 겹치는 숨은 물건: ${id} ${n}`);
    } });
  const st = n => ({ n }), all = Object.fromEntries(D.OLD.map(id => [D.key(id), 7])), got = n => Object.keys(TITLES).filter(k => k > 930 && has(TITLES[k], 't' + k, st(n), {})).join(); assert.strictEqual(D.OLD.join(), Object.keys(MAPS).slice(0, 7).join());
  assert.strictEqual(got({}), ''); assert.strictEqual(got({ sc_mill: 4 }), '941'); assert.strictEqual(got({ sc_depot: 7 }), '931,941'); assert.strictEqual(got(all), '931,932,933,934,935,936,937,941,942,943'); assert.strictEqual(got({ ...all, sc_park: 3, sc_isle: 7 }), '931,932,933,934,935,936,940,941,942', '21번째 칭호와 마지막 장은 시즌 1 맵 일곱 곳'); assert.deepStrictEqual(D.bits({ sc_mill: 5 }, 'mill'), [0, 2]);
  assert.deepStrictEqual(require('./accounts.js').cleanBag({ n: all }).n, all, '찾은 것이 계정에 저장되지 않는다');
  console.log('숨은 비밀 점검 통과');
}
{ // 업데이트할 때 경기 넘기기: 5초 뒤에 이어받아도 남은 시간, 점수, 자리, 총이 그대로고 로그인 열쇠는 적지 않는다
  const { pack, unpack } = require('./handoff'), { step } = sb, s = sb.newRoom(); s.free = true; let t = Date.now(); const id = step(s, '', {}, [], t).id;
  step(s, id, {}, [{ t: 'pick', team: 0, char: 'bolt' }, { t: 'bot', team: 1 }], t); step(s, id, {}, [{ t: 'start', map: 'depot' }], t); assert.strictEqual(s.ph, 'prep'); t = s.end; step(s, id, {}, [], t); assert.strictEqual(s.ph, 'live');
  Object.assign(s.pl[id], { tok: 'secret', w: 'rifle', cr: 1234 }); s.sc = [2, 1]; s.lv = { ...s.lv, at: Infinity }; const b = pack(s, t), n = unpack(b, t + 5000);
  assert(!b.includes('secret') && s.pl[id].tok === 'secret'); assert.strictEqual(n.end - (t + 5000), s.end - t); assert.strictEqual(n.gid, s.gid); assert.strictEqual(n.lv.at, Infinity); assert.strictEqual(n.pl[id].seen, t + 5000);
  const o = step(n, id, {}, [], t + 5000), me = o.pl.find(r => r[0] === id); assert.strictEqual(o.id, id); assert.deepStrictEqual([...o.sc], [2, 1]); assert.strictEqual(o.ph, 'live'); assert.strictEqual(me[11], 'rifle'); assert.strictEqual(me[12], 1234);
  console.log('경기 넘기기 점검 통과');
}
{ // 서버가 여러 대 켜져도 한 대만 경기를 맡는지. TEST_DATABASE_URL이 있으면 실제 Postgres로 당번 표도 본다
  const { turn, handStore, TABLE } = require('./handoff');
  assert.deepStrictEqual([turn(false, undefined, { ok: true }), turn(false, undefined, { at: '1' }), turn(false, '1', { at: '1' }), turn(false, '1', { at: '2' }), turn(false, '1', {}), turn(true, undefined, { ok: true }), turn(true, undefined, { at: '1' })], ['mine', 'wait', 'wait', 'quit', 'wait', 'mine', 'quit']);
  if (process.env.TEST_DATABASE_URL) (async () => {
    const pool = new (require('pg').Pool)({ connectionString: process.env.TEST_DATABASE_URL }), S = handStore((q, v) => pool.query(q, v)), old = (f, sec) => pool.query(`UPDATE lead SET ${f} = now() - interval '${sec} seconds'`); await pool.query('DROP TABLE IF EXISTS lead; ' + TABLE);
    const me = async (id, met = false) => { const r = await S.lead(id, met); assert(r.ok || r.at); return !!r.ok; };
    assert(await me('a')); assert(!await me('b')); assert(await me('a')); // 먼저 온 쪽이 당번
    await old('at', 5); assert(!await me('b')); await old('at', 7); assert((await S.lead('b', false)).took); assert(!await me('a')); // 6초 소식이 없으면 넘어간다
    await S.sentBack(); await old('want', 25); await S.sentBack(); assert(await me('b', true)); assert(!await me('a')); // 돌려보낸 사람이 당번에게 갔다
    await S.sentBack(); await old('want', 10); assert(await me('b')); assert(!await me('a')); await old('want', 25); assert(await me('a')); assert(!await me('b')); // 20초 동안 못 갔다
    await S.unlead('b'); assert(!await me('b')); await S.unlead('a'); assert.strictEqual((await S.lead('b', false)).took, false); await pool.end(); console.log('당번 표 점검 통과');
  })().catch(e => { console.error(e); process.exit(1); });
  console.log('당번 점검 통과');
}
{ // 서버가 화면이 부르는 파일을 모두 내려 주는지: 빠진 파일은 화면(html)이 대신 나가서 실제 게임에서만 깨진다
  const { spawn } = require('child_process'), port = 20000 + process.pid % 20000, sv = spawn(process.execPath, [path.join(__dirname, 'server.js')], { env: { ...process.env, PORT: port, DATABASE_URL: '' }, stdio: ['ignore', 'pipe', 'inherit'] });
  sv.on('exit', c => { assert(!c, '서버가 켜지지 않아 파일 점검을 못 함 (npm ci를 먼저)'); });
  sv.stdout.once('data', async () => {
    try {
      const js = [...html.matchAll(/<(?:script defer src|link rel="later"[^>]* href)="([^"$]+)"/g)].map(m => m[1]).concat([2, 3].flatMap(n => [`season${n}.js`, `season${n}.css`])), ls = d => fs.readdirSync(path.join(__dirname, 'public', d), { withFileTypes: true }).filter(f => f.isFile()).map(f => d + '/' + f.name), pics = [...ls('art'), ...ls('art/intro')];
      assert(js.length >= 6);
      for (const f of [...js, ...pics]) assert(Buffer.from(await (await fetch(`http://localhost:${port}/${f}`)).arrayBuffer()).equals(fs.readFileSync(path.join(__dirname, 'public', f))), '서버가 안 내려 주는 파일: ' + f);
      for (const f of ['', 'rules.js', 'art/season-key.webp', js[0]]) { const a = await fetch(`http://localhost:${port}/${f}`), tag = a.headers.get('etag'); await a.arrayBuffer(); assert(tag && (await fetch(`http://localhost:${port}/${f}`, { headers: { 'if-none-match': 'W/' + tag } })).status === 304, '받은 파일을 또 보냄: /' + f); } // Render가 한 달에 보내 주는 양이 5GB
      const { WebSocket } = require('ws'), ask = msg => new Promise((ok, no) => { const w = new WebSocket('ws://localhost:' + port); w.on('open', () => w.send(JSON.stringify(msg))); w.on('message', d => { ok(JSON.parse(d)); w.close(); }); w.on('error', no); });
      assert((await ask(['p-602', '', { key: '1234', boss: 1, tok: 'x' }, []])).shut, '관리자 계정이 아니면 대회 방을 열 수 없음'); assert.strictEqual((await ask(['main', '', { key: '1234' }, []])).host, '', '암호로는 관리자가 될 수 없음'); assert((await ask(['main', '', { key: '1234' }, []])).id);
      const get = async f => (await fetch(`http://localhost:${port}${f}`)).text(), ver = await get('/ver'), ws = new (require('ws'))(`ws://localhost:${port}`), say = () => new Promise(ok => { ws.once('message', d => ok(JSON.parse(d))); ws.send('["main","",{},[]]'); });
      assert(/^[0-9a-f]{8}$/.test(ver) && (await get('/')).includes(`const VER = '${ver}'`)); if (ws.readyState !== 1) await new Promise(ok => ws.once('open', ok)); assert.strictEqual((await say()).v, ver); assert.strictEqual((await say()).v, undefined); ws.close(); // 화면, 주소, 연결이 같은 버전을 말해야 새로고침이 되풀이되지 않는다
      { const z = new WebSocket(`ws://localhost:${port}/?z`), inf = require('zlib').createInflate(); let s = '', raw = 0, id = ''; z.on('message', b => { raw += b.length; inf.write(b); }); await new Promise(ok => z.once('open', ok)); // 압축한 답: 이어 붙여 풀면 한 줄에 답 하나
        const line = () => new Promise(ok => { const on = b => { s += b; const i = s.indexOf('\n'); if (i >= 0) { inf.off('data', on); const r = JSON.parse(s.slice(0, i)); s = s.slice(i + 1); ok(r); } }; inf.on('data', on); z.send(JSON.stringify(['p-1234', id, {}, []])); });
        let full = 0; for (let i = 0; i < 20; i++) { const r = await line(); assert(r.id && (!id || r.id === id)); id = r.id; full += JSON.stringify(r).length; } assert(raw < full / 3, `압축이 안 됨: ${raw} / ${full}`); z.close(); }
      { const w = new WebSocket(`ws://localhost:${port}`), got = []; let id = ''; await new Promise(ok => w.once('open', ok)); const next = n => new Promise(ok => { const on = d => { got.push(JSON.parse(d)); if (!--n) { w.off('message', on); ok(got.at(-1)); } }; w.on('message', on); }); // 답을 안 기다리고 보내도 같은 일을 두 번 받지 않는다
        const put = (me, ev) => w.send(JSON.stringify(['p-4321', id, me, ev])); let n = next(1); put({}, [{ t: 'pick', team: 0, char: 'bolt' }]); const r = await n; id = r.id; n = next(6); put({ q: r.seq }, [{ t: 'start', map: 'depot' }]); for (let i = 0; i < 5; i++) put({ q: r.seq }, [{ t: 'say', k: 0 }]); await n;
        const qs = got.flatMap(r => r.ev.map(e => e.q)); assert.strictEqual(new Set(qs).size, qs.length, '같은 일이 두 번 옴'); w.close(); }
      console.log('서버 파일 점검 통과');
    } catch (e) { console.error(e); process.exitCode = 1; } finally { sv.kill(); }
  });
}
{ // 위쪽 메뉴: 단추를 더보기와 내 정보에 접어 두어도 모든 화면에 갈 수 있는지
  const bar = require('./page')().match(/<header id="bar">[\s\S]*?<\/header>/)[0], go = [...bar.matchAll(/data-go="(\w+)"/g)].map(m => m[1]).sort();
  require('assert').deepStrictEqual(go, ['armory', 'card', 'deals', 'draft', 'guide', 'home', 'options', 'paper', 'pass', 'quest', 'rank', 'room', 'social']);
  const { weekOf } = require('./social'), paperWeek = eval(html.match(/paperWeek = (.*?), paperTag/)[1]); for (const t of ['2026-12-27T14:59:59Z', '2026-12-27T15:00:00Z', '2027-01-06T03:00:00Z']) assert.strictEqual(paperWeek(Date.parse(t)), weekOf(Date.parse(t)), '새 신문 표시는 서버의 주와 같다');
}
