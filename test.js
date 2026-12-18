// 규칙 점검: node test.js
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const sb = vm.createContext({ Math, JSON, Date, String, isFinite });
vm.runInContext(fs.readFileSync(path.join(__dirname, 'rules.js'), 'utf8'), sb);
const html = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
const MAPS = new Function(html.slice(html.indexOf('// MAPS-BEGIN'), html.indexOf('// MAPS-END')) + '; return MAPS;')();
const src = html.slice(html.indexOf('// MAPS-BEGIN'), html.indexOf('// MAPS-END'));
assert(src.includes('v * 13 / 10')); const MAPS1 = new Function(src.replace('v * 13 / 10', 'v') + '; return MAPS;')(); // 키우기 전 크기의 맵
// 규칙 점검의 좌표는 키우기 전 크기로 적혀 있어서 그 맵으로 돌리고(규칙은 크기와 상관없다), 맵 점검과 봇 경기는 실제 크기로 돌린다
const real = Object.fromEntries(Object.keys(MAPS).map(id => [id, { atk: sb.MAPS[id].atk.slice(0, 2), def: sb.MAPS[id].def.slice(0, 2) }]));
const use = geo => { sb.GEO = geo; for (const k in sb.NAV) delete sb.NAV[k]; for (const id in geo) for (const side of ['atk', 'def']) { const v = geo === MAPS ? real[id][side] : geo[id][side]; sb.MAPS[id][side][0] = v[0]; sb.MAPS[id][side][1] = v[1]; } };
use(MAPS1);

// 규칙 점검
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
sb.step(s, a, { sp: 0, x: 2220, y: 525, a: 0 }, [], t);       // 예전 라운드 번호의 위치는 무시
assert.strictEqual(s.pl[a].x, 165);
put(a, 2220, 525); sb.step(s, a, { sp: sp(a), x: 2220, y: 525, a: 0 }, [{ t: 'hit', target: b }, { t: 'hit', target: b }, { t: 'shot', x1: 1, y1: 1, x2: 2, y2: 2 }], t);
assert.strictEqual(s.pl[a].x, 2220);
assert.strictEqual(s.pl[b].hp, 48);
put(a, 2220, 525); sb.step(s, a, { sp: sp(a), x: 2220, y: 525, a: 3.1 }, [{ t: 'hit', target: b }], t); assert.strictEqual(s.pl[b].hp, 48, '등 뒤로는 못 맞힘');
put(a, 165, 525); sb.step(s, a, { sp: sp(a), x: 165, y: 525, a: 0 }, [{ t: 'hit', target: b }], t); assert.strictEqual(s.pl[b].hp, 48, '사거리 밖은 못 맞힘');
s.pl[b].hp = 100;
put(a, 2220, 525); sb.step(s, a, { sp: sp(a), x: 2220, y: 525, a: 0 }, [1, 2, 3, 4, 5, 6, 7, 8].map(() => ({ t: 'hit', target: b })), t); assert.strictEqual(s.pl[b].hp, 100 - 26 * 3, '권총으로 한순간에 8발은 못 맞힘 (허용량이 3발 남아 있었음)');
s.pl[a].hb = 7; s.pl[b].hp = 48; s.pl[b].log = s.pl[b].log.slice(0, 2);
put(b, 2295, 525); const rb = sb.step(s, b, { sp: sp(b), x: 2295, y: 525, a: 0, q: 0 }, [{ t: 'heal' }], t += 100);
assert.strictEqual(rb.ev.filter(e => e.t === 'shot').length, 1, '상대의 총알 궤적을 받아야 함');
assert.strictEqual(s.pl[b].hp, 98);
put(a, 2220, 525); let r = sb.step(s, a, { sp: sp(a), x: 2220, y: 525, a: 0 }, [1, 2, 3, 4].map(() => ({ t: 'hit', target: b })), t);
assert.strictEqual(r.ph, 'end'); assert.strictEqual(sb.step(s, b, {}, [], t).log.length, 6, '죽은 사람은 피해 기록을 받음'); assert.strictEqual(String(s.sc), '1,0'); assert.strictEqual(s.pl[a].k, 1);
assert.strictEqual(s.pl[a].cr, 800 + 200 + 3000); assert.strictEqual(s.pl[b].cr, 800 + 1900);
wait(4500); assert.strictEqual(s.ph, 'prep');
sb.step(s, a, {}, [{ t: 'buy', w: 'rifle' }], t); sb.step(s, b, {}, [{ t: 'buy', w: 'sniper' }, { t: 'buy', w: 'vest1' }], t);
assert.strictEqual(s.pl[a].w, 'rifle'); assert.strictEqual(s.pl[a].cr, 1300); assert.strictEqual(s.pl[b].ar, 25); assert.strictEqual(s.pl[b].w, 'pistol');
wait(12500); assert.strictEqual(s.ph, 'live');
put(b, 1210, 120);
put(a, 1200, 120); sb.step(s, a, { sp: sp(a), x: 1200, y: 120, a: 0 }, [{ t: 'hit', target: b, part: 'head' }, { t: 'plant' }], t);
assert.strictEqual(s.pl[b].hp, 40, '소총 머리 피해 85 중 25는 방탄복이 받음'); assert.strictEqual(s.pl[b].ar, 0);
s.pl[b].hp = 15;
// 방벽은 누적 피해 250에서 깨진다 (소총 34 x 8발)
put(b, 1210, 120); sb.step(s, b, { sp: sp(b), x: 1210, y: 120, a: 0 }, [{ t: 'wall', r: [1300, 100, 18, 130], d: 6 }], t);
const wid = s.br[0].id;
sb.step(s, a, {}, [1, 2, 3, 4, 5, 6, 7].map(() => ({ t: 'bhit', id: wid })), t); assert.strictEqual(s.br.length, 1);
sb.step(s, a, {}, [{ t: 'bhit', id: wid }], t); assert.strictEqual(s.br.length, 0);
assert.strictEqual(String(s.pl[b].log[0]), 'a,rifle,head,85');
assert.strictEqual(s.ph, 'planted');
// 스킬: 불 장판은 적에게 계속 피해, 철갑은 피해 절반, 필살기 점수는 라운드마다 +1
assert.strictEqual(s.pl[a].u, 3, '라운드 2번 + 처치 1번');
put(b, 1210, 120); sb.step(s, b, { sp: sp(b), x: 1210, y: 120, a: 0 }, [{ t: 'zone', kind: 'burn', x: 1200, y: 120, r: 100, d: 5 }, { t: 'armor' }], t);
const hpA = s.pl[a].hp; wait(1000);
assert(s.pl[a].hp < hpA && s.pl[b].hp === 15, '불은 적만 다침');
put(a, 1200, 120); sb.step(s, a, { sp: sp(a), x: 1200, y: 120, a: 0 }, [{ t: 'hit', target: b, part: 'legs' }], t);
assert.strictEqual(s.pl[b].hp, 15 - 13, '철갑: 다리 피해 26 → 절반 13');
put(b, 1210, 120); sb.step(s, b, { sp: sp(b), x: 1210, y: 120, a: 0 }, [{ t: 'defuse' }], t += 500);
assert.strictEqual(String(s.sc), '1,1');
sb.step(s, b, {}, [], t += 9000);
assert(!s.pl[a], '응답 없는 사람은 방에서 빠져야 함');

// 같은 팀에서 캐릭터 중복 금지
const s2 = sb.newRoom();
const c1 = sb.step(s2, '', {}, [{ t: 'pick', team: 0, char: 'haze' }], 1).id, c2 = sb.step(s2, '', {}, [{ t: 'pick', team: 0, char: 'haze' }], 1).id;
assert.strictEqual(s2.pl[c1].c, 'haze'); assert.notStrictEqual(s2.pl[c2].c, 'haze');
sb.step(s2, c2, {}, [{ t: 'pick', team: 0, char: 'haze' }], 2); assert.notStrictEqual(s2.pl[c2].c, 'haze');

use(MAPS);
// 맵 점검: 시작 위치가 벽에 안 걸리고, 공격 진영에서 수비 진영과 두 거점까지 걸어갈 수 있어야 함
const hit = (x, y, [rx, ry, w, h]) => { const px = Math.max(rx, Math.min(x, rx + w)), py = Math.max(ry, Math.min(y, ry + h)); return (x - px) ** 2 + (y - py) ** 2 < 14 * 14; };
for (const [id, m] of Object.entries(MAPS)) {
  const free = (x, y) => !m.walls.some(r => hit(x, y, r)) && m.top(x, y) === 0; // 땅으로만 다녀도 다 갈 수 있어야 함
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
  assert.strictEqual(s.pl[a].x, 165); assert.strictEqual(String(r.fix), '165,525');
  r = sb.step(s, a, { sp: sp(a), x: 175, y: 525, a: 0 }, [], t += 50); assert.strictEqual(s.pl[a].x, 175); assert.strictEqual(r.fix, null);
  s.pl[a].x = 440; s.pl[a].y = 500;
  sb.step(s, a, { sp: sp(a), x: 455, y: 500, a: 0 }, [], t += 50); assert.strictEqual(s.pl[a].x, 440, '벽 속으로는 못 들어감');
  // 사격 검사: 벽 뒤는 못 맞힘 (수비 진영 앞 벽 x 2130~2190)
  s.pl[a].x = 2000; s.pl[a].y = 600; s.pl[a].a = 0; s.pl[b].x = 2295; s.pl[b].y = 600; s.pl[b].ox = null;
  sb.step(s, a, at(a), [{ t: 'hit', target: b }], t += 50); assert.strictEqual(s.pl[b].hp, 100, '벽 뒤는 못 맞힘');
  s.pl[a].x = 2220; sb.step(s, a, at(a), [{ t: 'hit', target: b }], t += 50); assert.strictEqual(s.pl[b].hp, 74);
  // 일시정지: 시간이 멈추고 아무것도 못 한다
  sb.step(s, '', K, [{ t: 'pause' }], t); const left = sb.step(s, a, at(a), [{ t: 'hit', target: b }], t += 5000).left;
  assert.strictEqual(s.pl[b].hp, 74); tick(3000); assert.strictEqual(sb.step(s, a, {}, [], t).left, left);
  sb.step(s, '', K, [{ t: 'pause' }], t); assert(!s.pz); assert(sb.step(s, a, {}, [], t += 100).left < left);
  // 총 버리기와 줍기
  s.pl[a].w = 'rifle'; sb.step(s, a, at(a), [{ t: 'drop' }], t += 50); assert.strictEqual(s.pl[a].w, 'pistol'); assert.strictEqual(s.dr.length, 1);
  sb.step(s, a, at(a), [], t += 50); assert.strictEqual(s.pl[a].w, 'pistol', '버린 직후에는 다시 줍지 않음');
  sb.step(s, a, at(a), [], t += 2000); assert.strictEqual(s.pl[a].w, 'rifle'); assert.strictEqual(s.dr.length, 0);
  // 장치: 공격팀 한 명만 들고, 죽으면 떨어지고, 공격팀만 줍는다
  assert.strictEqual(s.pl[a].dv, 1); assert.strictEqual(sb.step(s, a, {}, [], t).car, a); assert.strictEqual(sb.step(s, b, {}, [], t).car, null, '수비팀은 누가 들었는지 모름');
  s.pl[a].hp = 1; s.pl[b].a = Math.PI; s.pl[b].hb = 7; sb.step(s, b, at(b), [{ t: 'hit', target: a }], t += 50);
  assert(!s.pl[a].al); assert.strictEqual(String([s.dd.x, s.dd.y]), '2220,600'); assert.strictEqual(s.pl[a].dv, 0);
  s.ph = 'live'; s.pl[a].al = true; s.pl[a].hp = 100; // (혼자뿐인 공격팀이 죽어 라운드가 끝났으므로 점검을 위해 되돌림)
  s.pl[b].x = 2220; sb.step(s, b, at(b), [], t += 50); assert(s.dd, '수비팀은 못 주움');
  sb.step(s, b, at(b), [{ t: 'plant' }], t += 50); assert.strictEqual(s.ph, 'live', '장치가 없으면 설치할 수 없음');
  sb.step(s, a, at(a), [], t += 50); assert.strictEqual(s.pl[a].dv, 1, '공격팀이 밟으면 주움'); assert.strictEqual(s.dd, null);
  // 연패 보너스: 블루가 연달아 지면 1900, 2400, 2900
  const cr = []; for (let i = 0; i < 3; i++) { const c0 = s.pl[b].cr; s.ph = 'live'; sb.endRound(s, 0, '점검', t); cr.push(s.pl[b].cr - c0); s.pl[b].cr = 0; }
  assert.strictEqual(String(cr), '1900,2400,2900');
}
use(MAPS);
for (let tries = 0, ok = false; !ok; tries++) { // 무작위 싸움이라 설치 없이 끝나는 경기가 가끔 있어 세 번까지 다시 해 본다
  // 봇끼리 한 경기: 길을 찾아 움직이고, 싸우거나 장치를 설치해 라운드가 끝나야 한다
  const s = sb.newRoom(), K = { key: sb.ADMIN_KEY }; let t = 1000, planted = 0, n = 0;
  sb.step(s, '', K, [{ t: 'bot', team: 0 }, { t: 'bot', team: 0 }, { t: 'bot', team: 1 }, { t: 'bot', team: 1 }, { t: 'start', map: 'cross' }], t);
  assert.strictEqual(Object.keys(s.pl).length, 4);
  while (s.ph !== 'over' && n++ < 40000) { sb.step(s, '', K, [], t += 100); if (s.ph === 'planted') planted++; for (const k in s.pl) assert(!s.pl[k].al || !sb.inWall(s, s.pl[k].x, s.pl[k].y, 10), '봇이 벽 속에 있음'); }
  const kills = Object.values(s.pl).reduce((v, p) => v + p.k, 0);
  console.log('봇 경기:', s.ph, '점수', String(s.sc), '처치', kills, '설치된 시간(틱)', planted, '경기 시간(분)', Math.round((t - 1000) / 60000));
  assert.strictEqual(s.ph, 'over'); assert(kills > 0); ok = planted > 0; assert(ok || tries < 2, '봇이 장치를 한 번은 설치해야 함');
}
{ // 10명(5 대 5)이 들어와 팀마다 서로 다른 캐릭터로 바로 시작
  const r = sb.newRoom(), ids = [];
  for (let i = 0; i < 11; i++) ids.push(sb.step(r, '', {}, [{ t: 'pick', team: i % 2, char: 'bolt' }], 1).id);
  for (const tm of [0, 1]) { const cs = ids.map(i => r.pl[i]).filter(p => p.t === tm).map(p => p.c); assert.strictEqual(cs.length, 5); assert.strictEqual(new Set(cs).size, 5); }
  assert.strictEqual(r.pl[ids[10]].t, null, '11번째는 팀이 꽉 차서 못 들어감');
  assert.strictEqual(Object.keys(sb.CD_OK).length, 17);
  sb.step(r, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map: 'depot' }], 2); assert.strictEqual(r.ph, 'prep');
}
use(MAPS1);
{ // 높낮이: 2층은 계단으로만 올라가고, 건물은 땅에서 시야를 가린다
  const r = sb.newRoom(); let tt = 1000;
  const u = sb.step(r, '', {}, [{ t: 'pick', team: 0, char: 'bolt' }], tt).id, v = sb.step(r, '', {}, [{ t: 'pick', team: 1, char: 'lumi' }], tt).id;
  sb.step(r, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map: 'cross' }], tt);
  const P = r.pl[u], Q = r.pl[v], go = (x, y, z) => sb.step(r, u, { x, y, a: 0, z, sp: sb.tok(r, P) }, [], tt += 100);
  while (r.ph !== 'live') { tt += 500; sb.step(r, u, {}, [], tt); sb.step(r, v, {}, [], tt); }
  const g = MAPS1.cross; assert.strictEqual(g.floor(1200, 750), 48); assert.strictEqual(g.floor(1080, 570), 24); assert.strictEqual(g.floor(800, 500), 0);
  P.x = 1200; P.y = 500; P.gz = 0; P.mb = P.bb = 330; tt += 2000;
  assert(go(1200, 605, 0).fix, '땅에서 건물 위로는 못 올라감');
  P.x = 990; P.y = 570; for (let x = 1000; x <= 1150; x += 15) assert(!go(x, 570, g.floor(x, 570)).fix, '계단은 올라갈 수 있음');
  assert(!go(1150, 610, 48).fix && !go(1150, 640, 48).fix, '계단 끝에서 옥상으로'); assert.strictEqual(P.z, 48);
  Q.x = 1200; Q.y = 1050; Q.z = 0; P.x = 1200; P.y = 500; P.z = 0; assert(!sb.sees(r, P, Q), '건물 너머는 안 보임');
  P.y = 880; P.z = 48; assert(sb.sees(r, P, Q), '옥상 끝에서는 아래가 보임');
  assert(!go(1150, 700, 80).fix); assert(P.z <= 48 + 40, '높이를 속일 수 없음');
}
{ // 팀 연습방: 암호 없이 학생이 봇을 넣고 시작한다. 일시정지는 안 됨
  const r = sb.newRoom(); r.free = true;
  const u = sb.step(r, '', {}, [{ t: 'start' }], 1).id; assert.strictEqual(r.ph, 'lobby', '팀을 고르기 전에는 못 시작');
  const o = sb.step(r, u, {}, [{ t: 'pick', team: 0, char: 'bolt' }, { t: 'bot', team: 0 }, { t: 'bot', team: 1 }, { t: 'start', map: 'depot' }, { t: 'pause' }], 2);
  assert.strictEqual(r.ph, 'prep'); assert.strictEqual(Object.keys(r.pl).length, 3); assert(!r.pz); assert.strictEqual(o.free, 1);
  sb.step(r, u, {}, [{ t: 'stop' }], 3); assert.strictEqual(r.ph, 'lobby');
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
for (const map of ['depot', 'cross', 'garden']) { // 필살기 구슬: 맵마다 빈 땅에 2개, 밟으면 +1이고 사라진다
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
  // 총 사 주기: 내 총은 그대로, 바닥에 놓이고 팀원이 줍는다
  at(u, null, null, [{ t: 'buy', w: 'rifle', gift: 1 }]);
  assert.strictEqual(U.w, 'pistol'); assert.strictEqual(U.cr, 1900); assert.strictEqual(r.dr.length, 1);
  at(u); assert.strictEqual(U.w, 'pistol', '산 사람은 바로 못 줍는다');
  at(w, r.dr[0].x, r.dr[0].y); assert.strictEqual(W.w, 'rifle', '팀원이 주움');
  // 빠른 말: 팀원만 받는다
  at(u, null, null, [{ t: 'say', i: 1 }]);
  assert.strictEqual(at(w).ev.filter(e => e.t === 'say').length, 1); assert.strictEqual(at(v).ev.filter(e => e.t === 'say').length, 0);
  while (r.ph !== 'live') { tt += 500; all(); }
  at(u, null, null, [{ t: 'use', k: 0 }]); assert.strictEqual(U.sk[0], 2, '쓰면 줄어든다');
  // 순간이동 통로: 밟으면 반대쪽으로, 6초 동안은 다시 안 탄다
  const tp = at(u).tp; assert.strictEqual(tp.length, 2);
  for (const m of ['depot', 'cross', 'garden']) { const q = sb.newRoom(); q.map = m; const t = sb.pads(q); assert(t && t.every(([x, y]) => MAPS[m].top(x, y) === 0 && !MAPS[m].walls.some(k => x > k[0] - 20 && x < k[0] + k[2] + 20 && y > k[1] - 20 && y < k[1] + k[3] + 20)), m + ' 통로 자리'); }
  let o = at(u, tp[0][0], tp[0][1]); assert.strictEqual(JSON.stringify(o.fix), JSON.stringify(tp[1]), '반대쪽으로 이동'); assert.strictEqual(U.x, tp[1][0]);
  o = at(u); assert.strictEqual(o.fix, null, '바로 되돌아가지 않음');
  // 해체 절반 저장
  U.dv = 1; V.dv = 0; for (const i in r.pl) r.pl[i].dv = +(i === u);
  const site = MAPS.depot.sites[0]; at(u, site.x + 60, site.y + 60, [{ t: 'plant' }]); assert.strictEqual(r.ph, 'planted');
  at(v, r.dev.x + 500, r.dev.y, [{ t: 'dhalf' }]); assert(!r.dev.half, '멀리서는 안 됨');
  at(v, r.dev.x + 10, r.dev.y, [{ t: 'dhalf' }]); assert.strictEqual(at(v).dev.half, 1);
  // 항복: 4라운드부터, 지고 있는 팀의 사람 모두가 찬성해야
  at(u, null, null, [{ t: 'ff' }]); assert(!U.ff, '초반에는 안 됨');
  r.rd = 4; r.sc = [1, 3];
  at(v, null, null, [{ t: 'ff' }]); assert(!V.ff, '이기는 팀은 못 함');
  at(u, null, null, [{ t: 'ff' }]); assert.strictEqual(r.ph, 'planted'); assert.strictEqual(at(w).ff.join(), '1,2,0');
  at(w, null, null, [{ t: 'ff' }]); assert.strictEqual(r.ph, 'over'); assert(/블루 팀 최종 승리/.test(r.msg));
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
      if (g.walls.some(r => Math.hypot(x - Math.max(r[0], Math.min(x, r[0] + r[2])), y - Math.max(r[1], Math.min(y, r[1] + r[3]))) < 13.5) || g.floor(x, y) > 0) continue;
      const q = { x, y, mb: 330, bb: 330, mt: 1 }; assert(sb.moveOk(rs, q, x, y, 2), `서버가 정상 위치를 거부: ${id} ${x},${y}`); n++; } }
  assert(n > 1000); use(MAPS1); console.log('이동 검사 통과 (모서리 ' + n + '곳)'); }

// 들어갈 수 있는 집: 맵마다 방이 있고, 공격팀 시작 자리에서 걸어서(점프 없이) 방 한가운데까지 갈 수 있어야 한다
{ for (const id in MAPS) { const g = MAPS[id]; assert(g.rooms && g.rooms.length >= 2, id + ' 맵에 방이 없음');
    const ok = (x, y) => x > 0 && y > 0 && x < g.W && y < g.H && g.top(x, y) <= 0 && !g.walls.some(r => Math.hypot(x - Math.max(r[0], Math.min(x, r[0] + r[2])), y - Math.max(r[1], Math.min(y, r[1] + r[3]))) < 14);
    const S = 8, seen = new Set(), [sx, sy] = real[id].atk, q = [[Math.round(sx / S), Math.round(sy / S)]]; seen.add(q[0].join());
    while (q.length) { const [a, b] = q.pop(); for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (a + da) + ',' + (b + db); if (!seen.has(k) && ok((a + da) * S, (b + db) * S)) { seen.add(k); q.push([a + da, b + db]); } } }
    for (const [x, y, w, h] of g.rooms) assert(seen.has(Math.round((x + w / 2) / S) + ',' + Math.round((y + h / 2) / S)), `${id} 방 (${x},${y})에 걸어서 못 들어감`); }
  console.log('집 출입 점검 통과'); }

{ // 새 캐릭터 3명: 하우저의 대포(피해 70, 다른 캐릭터는 50), 미러의 분신(미러만, 3초에 6개), 호크의 전용 저격총
  use(MAPS1); const r = sb.newRoom(); let tt = 1000;
  const h = sb.step(r, '', {}, [{ t: 'pick', team: 0, char: 'howser' }], tt).id, m = sb.step(r, '', {}, [{ t: 'pick', team: 0, char: 'mirror' }], tt).id, k = sb.step(r, '', {}, [{ t: 'pick', team: 0, char: 'hawk' }], tt).id, v = sb.step(r, '', {}, [{ t: 'pick', team: 1, char: 'bolt' }], tt).id;
  assert.deepStrictEqual([r.pl[h].c, r.pl[m].c, r.pl[k].c], ['howser', 'mirror', 'hawk']);
  sb.step(r, '', { key: sb.ADMIN_KEY }, [{ t: 'start', map: 'depot' }], tt);
  while (r.ph !== 'live') { tt += 500; for (const i of [h, m, k, v]) sb.step(r, i, {}, [], tt); }
  const V = r.pl[v]; V.x = 1000; V.y = 700;
  sb.step(r, m, {}, [{ t: 'boom', x: 1000, y: 700, c: 1 }], tt); assert.strictEqual(V.hp, 50, '다른 캐릭터의 폭발은 50');
  V.hp = 100; V.x = 1140; sb.step(r, h, {}, [{ t: 'boom', x: 1000, y: 700, c: 1 }], tt); assert.strictEqual(V.hp, 30, '하우저의 대포는 70, 범위 150');
  const M0 = r.pl[m], seen = () => sb.step(r, v, { q: 0 }, [], tt).ev.filter(e => e.t === 'decoy').length, n0 = seen();
  sb.step(r, h, {}, [{ t: 'decoy', x: r.pl[h].x, y: r.pl[h].y, a: 0 }], tt); assert.strictEqual(seen(), n0, '미러가 아니면 분신을 못 만듦');
  for (let i = 0; i < 8; i++) sb.step(r, m, {}, [{ t: 'decoy', x: M0.x, y: M0.y, a: 0 }], tt); assert.strictEqual(seen(), n0 + 6, '분신은 3초에 6개까지');
  const K = r.pl[k]; K.w = 'rifle'; K.u = sb.ULT - 1; sb.step(r, k, {}, [{ t: 'ult' }], tt); assert.strictEqual(K.w, 'rifle', '점수가 모자라면 못 받음');
  K.u = sb.ULT; sb.step(r, k, {}, [{ t: 'ult' }], tt); assert.strictEqual(K.w, 'sniper'); assert.strictEqual(K.u, 0); assert(r.dr.some(d => d.w === 'rifle'), '들고 있던 총은 떨어짐');
  console.log('새 캐릭터 점검 통과');
}
