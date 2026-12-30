// ---- 볼토 ---- 규칙은 rules.js의 볼토. 조종하는 동안 me는 인형이고, 두고 온 몸은 S.tools의 volto0에 있다
const VSILK = '#35e8cf', VMASK = '#eef4f3', VDEEP = '#143f43', DOLL_WAIT = 20, DOLL_CDS = 22, dolls = new Map(); // dolls: 서 있는 인형과 두고 온 몸 { g, x, y, z, ... }
const dollMat = ['#8a7bff', '#ff4f5e'].map(c => { const m = shadeMat(c, .9), f = m.onBeforeCompile; m.customProgramCacheKey = () => 'doll'; m.onBeforeCompile = sh => { f(sh); sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = mix( vec3( .3, .35, .37 ), vec3( .93, .97, .96 ), smoothstep( .01, .3, dot( vColor.rgb, vec3( .333 ) ) ) ) * ( .62 + .38 * step( .12, fract( position.y * .22 ) ) );'); }; return m; }); // 인형: 옷 색을 지운 도자기. 가로로 난 틈이 이은 자리다
const skinOf3 = g => g.children.find(o => o.isSkinnedMesh && o !== g.userData.sil);
const dollBy = id => (S?.tools || []).find(o => o[3] === 'volto0' && o[10] === id), myDoll = () => dollBy(myId), eyeing = (id = myId) => { const o = dollBy(id); return o && o[6][1] === 1 ? o : null; };
function eyeKey() { // Q: 인형이 없으면 세우고, 있으면 눈을 옮기거나 돌아온다. 거짓을 돌려주면 횟수와 재사용 시간이 그대로다
  if (!myDoll()) return true; send({ t: 'eye' }); return false;
}
const pullKey = () => !!myDoll() || (note('먼저 Q로 인형을 세우세요'), false), callKey = () => !eyeing() || (note('몸으로 돌아온 뒤에 쓸 수 있습니다'), false);
function snapAt(x, y, h, k = 1) { emit('shard', 18 * k, { x, y, h: h + 6, hr: 34, r: 9, v: 110, up: [20, 150], life: [.5, .95], s: [6, 2.4], c: [VMASK, '#59636b', VDEEP], g: 420, spin: 9 }); emit('spark', 14 * k, { x, y, h: h + 20, hr: 24, r: 10, up: [30, 150], life: [.3, .6], s: [2.2, 1], c: [VSILK, '#ffffff'], st: 1.6 }); } // 가면 조각과 끊어진 실
function silkUp(x, y, h) { for (const [dx, dy, t] of [[-6, -5, 36], [6, 5, 36], [0, 0, 44], [-4, 6, 20], [4, -6, 20]]) beam([x + dx, h + t, y + dy], [x + dx * 1.6, h + 190, y + dy * 1.6], 1.6, VSILK, .45, { w1: .6 }); }
function voltoSeen({ t, v, z = 0 }, now) {
  if (t === 'bell') { const [by, x, y, k] = v; at('dbell', { x, y }, 1500, 1); emit('ring', 2, { x, y, h: z - fl0(x, y) + 4, life: [.4, .7], s: [8, 60], c: [VSILK, VMASK], a: .8, w: 0 }); if (k === myId) note('방울이 울렸습니다. 상대에게 위치가 보입니다'); else if (by === myId) { play('dbell', .7); note('방울이 울렸습니다. 누가 몸 가까이 있습니다'); } return; }
  const [how, id, x0, y0, x1, y1, z1, a] = v, own = id === myId, q = others.get(id), p0 = { x: x0, y: y0 }, p1 = { x: x1, y: y1 }, h0 = z - fl0(x0, y0);
  if (how !== 5 && how !== 7) { if (own) { Object.assign(me, { x: x1, y: y1, z: z1, vz: 0, wvx: 0, wvy: 0, rope: null, fly: null }); yaw = a; pitch = 0; } else if (q) Object.assign(q, { x: x1, y: y1, z: z1, tx: x1, ty: y1, tz: z1, a, ta: a }); }
  if (own) { me.eyeT = now; if (S.my) { lastHp = S.my.hp; lastAr = S.my.ar; } if (how === 4) { hurt = 1; shake = Math.max(shake, .8); play('hurt', .95); note('몸을 맞았습니다!'); } else if (how === 5) note('인형이 부서졌습니다'); } // 몸과 인형의 체력이 바뀐 것을 맞은 것으로 치지 않는다
  if (how === 1 || how === 3) { at('dlink', p1, 1200, own ? 1 : .8); silkUp(x1, y1, z1); }
  if (how === 1 || how === 6 || how === 7) silkUp(x0, y0, z);
  if (how === 2 || how === 3 || how === 4 || how === 5) { at('dbreak', p0, 1300, .9); snapAt(x0, y0, h0); }
  if (how === 2 || how === 4) at('dhome', p1, 900, own ? 1 : .6); if (how === 6 || how === 7) { at('dswap', p0, 1100, .9); at('dswap', p1, 1100, .9); silkUp(x1, y1, z1); emit('spark', 24, { x: x1, y: y1, h: 4, hr: 34, r: 12, up: [20, 120], life: [.3, .6], s: [2.4, 1], c: [VSILK, VMASK], st: 1.4 }); }
}
function voltoFrame(now, dt) {
  const mine = !!myDoll(); if (wield() === 'volto') { const k = myKey('Q'); if (mine && me.cds[k] > .6) me.cds[k] = .5; if (me.dollOn && !mine && S.my.al && !thief()) me.cds.Q = DOLL_CDS; me.dollOn = mine; }
  for (const [id, q] of others) { if (!mayC(q, 'volto')) continue; const g = models.get(id), u = g?.userData; if (!u) continue; const on = !!eyeing(id), m = skinOf3(g); u.own ??= m.material; m.material = on ? dollMat[foeOf(q.t)] : u.own; // 조종 중인 사람은 도자기 인형으로 보인다
    if (on && g.visible) for (let i = rate(26, dt); i > 0; i--) { const s = i % 2 ? 1 : -1, c = Math.cos(q.a + P2) * 8 * s, n = Math.sin(q.a + P2) * 8 * s; beam([q.x + c, q.z + 30, q.y + n], [q.x + c * 1.8, q.z + 130, q.y + n * 1.8], 1.1, VSILK, .08, { w1: .3 }); } }
  const live = new Set();
  for (const o of S.tools || []) { const [x, y, , key, team, , to, a, , z = 0, by] = o; if (key !== 'volto0' && key !== 'volto3') continue; const n = to[0], body = key === 'volto0' && to[1] === 1, t = toolAge(o); if (!body && t > DOLL_WAIT + .5) continue; live.add(n); M.ref = z;
    let s = dolls.get(n); if (s && s.body !== body) { dropModel(s.g); s = null; }
    if (!s) { const who = S.roster.find(r => r.id === by), g = makeModel({ n: '', t: team, c: 'volto', w: who?.w || 'pistol', sk: who?.sk, id: 'gs-' + n }), u = g.userData; u.tag.visible = false; if (!body) { skinOf3(g).material = dollMat[foeOf(team)]; u.gun.visible = false; } s = { g, x, y, z, t: team, a, body, vis: true, hitT: 0, hp: to[2] }; dolls.set(n, s); if (!body && t < .4) { at('dset', { x, y }, 900, .8); silkUp(x, y, z); } }
    if (to[2] < s.hp && !body) s.hitT = now; s.hp = to[2]; Object.assign(s, { x, y, z, a }); const { g } = s, u = g.userData, f = z - fl0(x, y), drop = body ? 0 : 60 * (1 - sstep(0, .3, t)); g.position.set(x, z + drop + (body ? 0 : Math.sin(now / 700 + n) * .5), y); g.rotation.y = -a; g.visible = Math.hypot(x - camera.position.x, y - camera.position.z) > 14; detailFor(g);
    animModel(g, { spd: 0, fwd: 1, shotT: 0, hitT: s.hitT }, now, dt); if (!body) { u.arms[0].rotation.z -= .9; u.arms[1].rotation.z -= .9; } // 실에 매달려 팔이 늘어진다
    decal('volto0', x, y, body ? 24 : 19, now / 2400, body ? .95 : .7, f + 1.2);
    if (body) emit('spark', rate(9, dt), { x, y, h: f + 10, hr: 24, r: 11, up: [24, 60], life: [.5, .9], s: [1.8, .8], c: [VSILK, VMASK], st: 1 });
    for (let i = rate(body ? 14 : 30, dt); i > 0; i--) { const c = Math.random() < .5 ? 1 : -1, dx = Math.cos(a + P2) * 9 * c, dy = Math.sin(a + P2) * 9 * c; beam([x + dx, z + (body ? 26 : 30), y + dy], [x + dx * 2, z + 150, y + dy * 2], 1.1, VSILK, .09, { w1: .3 }); }
  }
  M.ref = me.z; for (const [n, s] of dolls) if (!live.has(n)) { dropModel(s.g); dolls.delete(n); }
}
function voltoText() { // 기다리는 인형의 안내는 처음과 마지막 4초만: 조준점 위를 오래 가리지 않게
  const o = myDoll(); if (!o) return; const t = toolAge(o);
  if (o[6][1] !== 1) return t > 4 && o[6][3] / 1000 - t > 4 ? undefined : `인형이 기다리는 중 ${Math.max(0, Math.ceil(o[6][3] / 1000 - t))}초 · [${myKey('Q')}] 눈 옮기기${thief() ? '' : ' · [E] 자리 바꾸기'}`;
  const sec = Math.max(0, o[6][3] / 1000 - t).toFixed(1), more = (S.tools || []).filter(q => q[3] === 'volto3' && q[10] === myId).length;
  return more ? `커튼콜 ${sec}초 · 남은 인형 ${more} · [${myKey('Q')}] 다음 인형으로` : `인형 조종 ${sec}초 · [${myKey('Q')}] 몸으로 돌아가기${thief() ? '' : ' · [E] 몸 부르기'}`;
}
function drawVolto(CW, CH) { // 인형의 눈으로 보는 동안: 가장자리에 드리운 실과 청록빛 테두리. 가운데는 비워 둔다
  const now = performance.now(), k = Math.max(0, 1 - (now - (me.eyeT || -1e9)) / 350); if (k && S.my?.al) { ctx.fillStyle = `rgba(4,14,16,${.75 * k * k})`; ctx.fillRect(0, 0, CW, CH); } // 눈을 옮기는 순간은 잠깐 감았다 뜬다
  if (!S.my?.al || !eyeing()) return; const g = ctx.createRadialGradient(CW / 2, CH / 2, CH * .46, CW / 2, CH / 2, CW * .64); g.addColorStop(0, 'rgba(20,63,67,0)'); g.addColorStop(1, 'rgba(20,63,67,.42)'); ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
  ctx.strokeStyle = 'rgba(53,232,207,.6)'; ctx.lineWidth = 1.5; for (const [a, b, h] of [[.035, .06, .5], [.075, .09, .3], [.965, .94, .5], [.925, .91, .3]]) { const w = Math.sin(now / 900 + a * 40) * 5; ctx.beginPath(); ctx.moveTo(CW * a, 0); ctx.quadraticCurveTo(CW * a + w, CH * h * .5, CW * b + w, CH * h); ctx.stroke(); }
}
