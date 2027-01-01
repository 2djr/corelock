// ---- 캐릭터 연습장(?solo=1&lab=1): 서버 없이 연습장 전용 맵(RANGE)에서 혼자 캐릭터와 총을 바꿔 가며 반동을 잡고 스킬을 써 본다. 규칙은 진짜 경기와 같고, 라운드가 끝나지 않으며 스킬이 끝없이 찬다 ----
// 자리는 맵처럼 원래 크기로 적는다 (test.js가 벽 속이 아닌지 확인). foes: [캐릭터, 서는 자리, 걸어갔다 오는 자리]. 앞의 둘은 사격장, 뒤의 셋은 스킬 마당(마지막은 벽 뒤). pals: 첫째는 다친 우리 편, 둘째는 쓰러진 우리 편(부활 연습용)
const LAB_AT = { starts: [[200, 300], [200, 930]], pals: [['bolt', [300, 810]], ['haze', [200, 1040]]], foes: [['gard', [470, 460]], ['ember', [740, 495], [740, 565]], ['frost', [480, 900], [480, 1010]], ['hawk', [570, 940]], ['iron', [930, 800], [930, 1000]]] };
for (const a of document.querySelectorAll('[data-lab]')) a.hidden = gs || local && !/[?&]solo=1/.test(location.search); // 규칙(rules.js)을 따로 받을 수 있을 때만
// 반동 점수: 그냥 두었을 때 벗어나는 거리에 견주어 얼마나 붙잡았나 (0~100). 연사는 5발, 한 발씩 쏘는 총은 3발부터
const LAB_SCORE = b => { const far = a => a.reduce((s, v) => s + Math.hypot(...v), 0); return !b || b.at.length < (WEAPONS[b.w].auto ? 5 : 3) || !far(b.up) ? null : Math.max(0, Math.round(100 - far(b.at) / far(b.up) * 100)); };
// 스킬 맞아 보기: 상대가 그 스킬을 나에게 쓰는 방법. 캐릭터마다 [Q, E, C, X], 칸마다 { d 상대와의 거리, ev(o) 보낼 신호, r 신입 요원이 겨누는 거리, go 상대가 움직이는 [방향, 거리, 초, 높이], mate 상대 편이 하나 더 필요함, pre 미리 놓아 둘 것, tip 내가 할 일 }
// 신호는 봇과 사람이 보내는 것과 같고 판정도 rules.js가 한다. in은 몇 ms 뒤인지. o: s 상태, q 상대, p 나, m 상대의 우리 편, at(신호, 나에게서 상대 쪽으로 얼마, ms, 옆으로 얼마), shoot(ms, 붙일 값)
const LAB_HITS = (() => {
  const ahead = o => { const v = o.at({}, o.d - 150, 0, 45); o.m.x = o.m.ox = v.x; o.m.y = o.m.oy = v.y; }, SHOOT = '상대를 쏴 보세요', MOVE = '움직여야 걸립니다. 걸어 보세요', at = (e, k = 0, ms = 0) => o => [o.at(e, k, ms)], me = e => o => [o.at(e, o.d)], ev = (...e) => () => e, shoot = ms => o => [o.shoot(ms)], kit = (r, x) => ({ r, ...x });
  const row = (e, ks, gap = 0, side) => o => ks.map((k, i) => o.at(e, k, i * gap, side ? side[i] : 0)), walls = (len, d, fake) => o => { const x = (o.p.x + o.q.x) / 2, y = (o.p.y + o.q.y) / 2, v = Math.abs(Math.cos(o.q.a)) > Math.abs(Math.sin(o.q.a)), w = v ? 18 : len, h = v ? len : 18; return [{ t: 'wall', r: [Math.round(x - w / 2), Math.round(y - h / 2), w, h], d, fake }]; };
  const run = (a, n, sec, z) => ({ go: [a, n, sec, z] }), SM = { t: 'smoke', r: 90, d: 7 };
  const wallBy = (p, key) => M.gateNear(M, WALLS, BOXES || [], key, p.x, p.y, 0, 900), doors = (o, key, A, B) => { const now = Date.now(); if (A && B && (A[2] !== B[2] || Math.hypot(A[0] - B[0], A[1] - B[1]) > 110)) o.s.tools.push({ key, by: Object.keys(o.s.pl).find(i => o.s.pl[i] === o.q), t: 1, x: A[0], y: A[1], z: 0, a: 0, r: 0, start: now, end: now + 11000, to: [A, B, 1000, 10000], hit: {}, at: {} }); }; // 이음의 문은 벽이 있어야 해서 미리 달아 둔다
  return {
    bolt: [run(0, 150, .15), run(0, 150, .7), run(0, 90, .9, 55), run(Math.PI / 2, 260, 1.4)],
    spark: [{ ev: at({ t: 'chain' }, 0, 300) }, { ...run(Math.PI / 2, 180, 1), ev: ev({ t: 'anchor' }, { t: 'recall', in: 2000 }) }, { ev: at({ t: 'aoe', k: 'sil' }, 0, 300), tip: '스킬을 써 보세요. 4초 동안 안 나갑니다' }, { ev: at({ t: 'strike' }), tip: '가만히 있으면 3초 뒤에 맞습니다' }],
    iron: [{ ev: ev({ t: 'st', k: 'shield' }), tip: SHOOT + '. 앞에서 오는 총알은 막습니다' }, { d: 200, ...run(0, 140, .15), ev: o => [{ t: 'ram', id: o.me, in: 200 }] }, { pre: o => { o.q.hp = 50; }, ev: ev({ t: 'regen' }) }, { tip: SHOOT + '. 5초 동안 쓰러지지 않습니다' }],
    sona: [{ ev: at({ t: 'rv', r: 450, d: 6 }, 0, 300) }, { ev: me({ t: 'put', k: 'sensor' }), tip: '감지기를 쏘면 부술 수 있습니다' }, {}, { ev: ev({ t: 'rv', r: 9999, d: 8 }) }],
    arc: [{ ev: o => { const e = o.at({ t: 'flash' }, 120), c = o.at({}, 200, 0, 110); return [{ ...e, cx: c.x, cy: c.y }]; }, tip: '1초 안에 뒤로 돌면 눈이 멀지 않습니다' }, { ev: at({ t: 'flash' }, 120), tip: '1초 안에 뒤로 돌면 눈이 멀지 않습니다' }, {}, { ev: row({ t: 'flash' }, [180, 60, 120], 0, [0, 0, 90]), tip: '1초 안에 뒤로 돌면 눈이 멀지 않습니다' }],
    veil: [{}, { ev: at({ t: 'fstep' }, -150), tip: '뒤에서 나는 발소리는 가짜입니다' }, { tip: '걸어 보세요. 앞뒤와 좌우가 거꾸로 됩니다' }, { ev: ev({ t: 'st', k: 'cloak' }), ...run(Math.PI / 2, 120, 1.5), tip: '가까이 가면 보입니다' }],
    haze: [{ ev: at(SM, 0, 300) }, { ev: o => [{ ...o.at({ t: 'smoke', r: 100, d: 9 }, o.d - 70), vx: Math.round(Math.cos(o.q.a) * 60), vy: Math.round(Math.sin(o.q.a) * 60) }] }, { ev: o => [o.at(SM, o.d), { t: 'st', k: 'hush' }] }, { ev: row({ t: 'smoke', r: 150, d: 9 }, [0, 0, 130], 0, [0, 250, -250]) }],
    mist: [kit(110, { tip: SHOOT + '. 장막 너머로 쏜 피해가 줄어듭니다' }), kit(200, run(0, 170, 1)), kit('p', { pre: o => { o.s.sm.push({ ...o.at({}, 0), r: 90, end: Date.now() + 9000, vx: 0, vy: 0 }); }, tip: '내 둘레의 연막이 씻겨 사라집니다' }), kit(100, { d: 560, tip: SHOOT + '. 먼 거리에서는 피해가 절반입니다' })],
    frost: [{ ev: walls(180, 5) }, { ev: at({ t: 'zone', kind: 'ice', r: 150, d: 7 }, 0, 300), tip: '걷다가 멈춰 보세요. 미끄러집니다' }, { ev: at({ t: 'aoe', k: 'root' }, 0, 300), tip: '움직여 보세요. 1.2초 동안 못 움직입니다' }, { ev: o => [o.at({ t: 'zone', kind: 'slow', r: 300, d: 8 }), o.at({ t: 'smoke', r: 150, d: 8 })], tip: '걸어 보세요. 느려집니다' }],
    gard: [{ ev: walls(130, 6) }, { d: 110, ev: me({ t: 'aoe', k: 'push' }) }, { ev: ev({ t: 'armor' }), tip: SHOOT + '. 피해가 절반입니다' }, { ev: o => [[-70, -70, 140, 16], [-70, 54, 140, 16], [-70, -70, 16, 140], [54, -70, 16, 140]].map(([x, y, w, h]) => ({ t: 'wall', r: [Math.round(o.q.x) + x, Math.round(o.q.y) + y, w, h], d: 7 })) }],
    warden: [{ mate: 1, ev: o => [{ t: 'link', id: o.mid }], tip: '이어진 상대 편을 쏴 보세요. 피해를 나눠 받습니다' }, { ev: o => { const b = o.at({}, 0, 0, -120); return [o.at({ t: 'put', k: 'wire', x2: b.x, y2: b.y }, 0, 0, 120)]; }, tip: '줄을 밟고 있으면 1초 뒤에 걸립니다' }, { pre: o => { o.q.hp = 60; }, ev: me({ t: 'zone', kind: 'heal', r: 90, d: 4 }) }, { ev: me({ t: 'zone', kind: 'ward', r: 150, d: 6 }), tip: SHOOT + '. 피해가 절반입니다' }],
    hawk: [{ ev: o => [o.at({ t: 'zone', kind: 'slow', r: 120, d: 8 }), o.at({ t: 'rv', r: 120, d: 8 })], tip: '걸어 보세요. 덫 안에서는 느려집니다' }, { ev: o => [o.shoot(400, { mk: 1 })] }, run(Math.PI, 150, .15), { ev: shoot(900) }],
    ember: [{ ev: at({ t: 'zone', kind: 'burn', r: 100, d: 5 }, 0, 300), tip: '불에서 나오면 피해가 멈춥니다' }, { ev: o => [{ ...o.at({ t: 'fwall' }, o.d, 300, 64), a: o.q.a }], tip: '불장벽 한 줄 위에 섰습니다. 옆으로 비키면 피해가 멈춥니다' }, { ev: o => [o.shoot(400, { fb: 1 })] }, { ev: at({ t: 'zone', kind: 'burn', r: 220, d: 6 }, 0, 300), tip: '불에서 나오면 피해가 멈춥니다' }],
    fuse: [{ ev: o => [o.at({ t: 'put', k: 'bomb' }, 0, 300), { t: 'det', in: 2000 }], tip: '2초 뒤에 터집니다. 그 전에 쏘면 부서집니다' }, { ev: at({ t: 'put', k: 'mine' }), tip: '밟고 있으면 1초 뒤에 터집니다' }, { d: 420, ...run(0, 370, .92, 53), ev: ev({ t: 'blast' }) }, { ev: row({ t: 'boom' }, [130, 0, -130], 300) }],
    howser: [{ ev: at({ t: 'boom', c: 1 }, 0, 500) }, { ev: at({ t: 'rv', r: 550, d: 4 }, 0, 300) }, {}, { ev: at({ t: 'strike' }), tip: '바닥에 표시가 뜨고 3초 뒤에 떨어집니다. 피해 보세요' }],
    lumi: [{ mate: 1, ev: o => [{ t: 'beam', id: o.mid }] }, { mate: 1, ev: o => [{ t: 'give', id: o.mid }] }, { ev: ev({ t: 'heal', amt: 15, over: true }) }, { mate: 1, pre: o => { o.m.al = false; }, ev: ev({ t: 'revive', in: 900 }) }],
    mirror: [{ ev: o => [{ ...o.at({ t: 'decoy' }, o.d), a: o.q.a + .12 }], tip: '달려오는 것은 분신입니다. 피해가 없고, 한 대 맞히면 사라집니다' }, { ev: o => [{ ...o.at({ t: 'decoy' }, o.d), a: o.q.a + 1.2 }, o.at({ t: 'swap' }, o.d - 40, 1400, -110)] }, { ev: walls(150, 8, 1), tip: '벽으로 걸어 보세요. 그냥 지나갑니다' }, { ev: o => [-.35, 0, .35].map(a => ({ ...o.at({ t: 'decoy' }, o.d), a: o.q.a + a })), tip: '달려오는 것은 모두 분신입니다' }],
    grav: [{ ev: at({ t: 'aoe', k: 'pull' }, 150, 300) }, { ev: at({ t: 'zone', kind: 'grav', r: 160, d: 7 }, 0, 300), tip: '가만히 있어도 떠오릅니다. 조준이 흔들립니다' }, { ev: at({ t: 'aoe', k: 'hvy' }, 0, 300), tip: '걷고 뛰어 보세요. 느리고 못 뜁니다' }, { ev: at({ t: 'aoe', k: 'crush' }, 140), tip: '끌려간 뒤 1.5초 안에 못 나오면 터집니다' }],
    blink: [{ pre: o => { const b = o.at({}, o.d, 0, 150); o.q.tr = [[0, b.x, b.y, 0]]; }, ev: ev({ t: 'rewind', in: 900 }) }, { ...run(0, 120, .02), ev: o => { const b = o.at({}, o.d - 120); return [{ t: 'step', x1: o.q.x, y1: o.q.y, x2: b.x, y2: b.y }]; } }, { ...run(0, 200, .2), ev: row({ t: 'zone', kind: 'slow', r: 45, d: 2 }, [180, 130, 80, 30, 0], 40), tip: '걸어 보세요. 잔상 위에서는 느려집니다' }, { d: 200, ev: me({ t: 'aoe', k: 'stop' }), tip: '움직이거나 쏴 보세요. 2초 동안 멈춥니다' }],
    scout: [{ ev: row({ t: 'rv', r: 300, d: 1.5, dr: 1 }, [160, 60, -40], 700) }, { ev: at({ t: 'put', k: 'sensor' }, 60, 300), tip: '감지 말뚝을 쏘면 부술 수 있습니다' }, { ev: at({ t: 'flash' }, 120), tip: '1초 안에 뒤로 돌면 눈이 멀지 않습니다' }, { ev: ev(...[0, 3000, 6000].map(ms => ({ t: 'rv', r: 9999, d: 2.5, in: ms }))) }],
    pleat: [kit(30, { ...run(0, 60, 1.2, 55) }), kit(100, { d: 200 }), kit(90), kit(90)],
    tally: [kit(100, { pre: o => o.s.dr.push({ ...o.at({}, o.d, 0, 130), z: 0, w: 'smg', k: 0, t: 0 }) }), kit(100, { mate: 1 }), kit(100, { pre: o => o.s.ob.push({ id: ++o.s.seq, k: 'sensor', ...o.at({}, o.d - 70, 0, 60), z: 0, x2: 0, y2: 0, team: 0, by: o.me, at: 0 }), tip: '내 편이 놓은 감지기가 사라집니다' }), kit(100, { tip: '총을 쏴 보세요. 2.7초 동안 안 나갑니다' })],
    nacre: [kit('p', { tip: '렌즈를 바라보면 드러나지 않습니다' }), kit(100, { tip: SHOOT + '. 맞힌 쪽의 눈이 부십니다' }), kit('p', { off: 60, tip: '렌즈에서 고개를 돌리면 풀립니다' }), kit(100)],
    spindle: [kit(170, { ev: ev() }), kit(150), kit(180, { mate: 1 }), kit(100, { ...run(Math.PI / 2, 260, 1.4), tip: SHOOT + '. 달리면서 쏴도 정확하고 피해가 줄어듭니다' })],
    kiln: [kit('p', { tip: MOVE }), kit(100, { pre: o => { o.s.br.push({ id: ++o.s.seq, hp: 40, r: [Math.round(o.at({}, o.d - 60, 0, 90).x), Math.round(o.at({}, o.d - 60, 0, 90).y), 16, 70], z: 0, end: Date.now() + 8000, fake: 0 }); } }), kit(100, { tip: SHOOT + '. 첫 발은 피해 8로 줄어듭니다' }), kit(100, { mate: 1, tip: SHOOT + '. 첫 발은 피해 8로 줄어듭니다' })],
    ratchet: [kit(100, { ev: o => [o.shoot(500), o.shoot(1100), o.shoot(1700)], tip: '세 번째 발이 더 아픕니다' }), kit('p', { tip: MOVE }), kit(100, { tip: SHOOT + '. 첫 발이 방탄복으로 바뀝니다' }), kit('p', { tip: '톱날에서 나오면 피해가 멈춥니다' })],
    chime: [kit('p', { tip: '총을 쏘면 위치가 드러납니다' }), kit(80, { mate: 1 }), kit(100, { ev: shoot(700), tip: '총을 쏴 보세요. 1.3초 동안 안 나갑니다' }), kit(100, { mate: 1, ev: o => [o.shoot(700), o.shoot(1300)] })],
    ink: [kit('p', { tip: MOVE }), kit('p', { tip: '걸어 보세요. 나온 뒤에도 잠시 느립니다' }), kit(100, { ev: shoot(700), tip: '걸어 보세요. 지나간 길이 드러납니다' }), kit('p', { tip: '걸어 보세요. 지나간 길이 드러납니다' })],
    keel: [kit('p', { off: 110 }), kit(110), kit(100, { back: 1, tip: SHOOT + '. 등에 맞으면 피해가 줄어듭니다' }), kit(100, { d: 200 })],
    moth: [kit('p', { off: 100, tip: '빛에서 고개를 돌리면 피합니다' }), kit(30, { mate: 1, tip: SHOOT }), kit(100, { d: 65, ev: ev(), tip: '잔상에서 고개를 돌리면 피합니다' }), kit('p', { off: 120, tip: '빛을 보면 눈부시고, 외면하면 드러납니다' })],
    simji: [kit(200, { d: 300, cz: [.5, 1.6], ev: ev(), tip: '흙이 솟는 입구를 겨누고 기다리세요. 0.8초 뒤 거기로 나옵니다' }), kit(0, { d: 300, ev: ev(), tip: '우리 편에게 건 상태 이상을 풀고 3초간 막아 줍니다' }), kit(0, { d: 300, mate: 1, ev: ev(), tip: '점호 중에 상대 편을 쓰러뜨리면 6초간 내 위치가 보입니다' }), kit('p', { d: 300, tip: '금이 번지면 1.2초 안에 고리 밖으로 뛰세요. 빠져도 6초 뒤 올라옵니다' })],
    sumbi: [kit(0, { d: 300, ev: ev(), tip: '머리 위 주황 부표를 쏘면 터집니다' }), kit(0, { d: 300, ev: ev(), tip: '물거품을 따라가세요. 숨소리가 나면 올라옵니다' }), kit(100, { tip: MOVE }), kit(0, { d: 300, ev: ev(), tip: '물속에서는 총알이 13m까지만 날아갑니다. 가까이 붙거나 물 밖으로 나오세요' })],
    haru: [kit(100, { ev: ev(), tip: '빨간 끈을 뛰어넘거나 쏘아 끊어 보세요' }), kit(0, { d: 300, ev: ev(), tip: '똑똑똑 소리가 나고 노란 문이 보이면 1초 뒤 그쪽에서 나옵니다' }), kit(0, { d: 300, ev: ev(), tip: '쓰러뜨리면 멈춘 시간이 바로 풀립니다' }), kit(0, { d: 300, ev: ev(), tip: '노래가 끝나면 2초 동안 움직이거나 쏘지 마세요' })],
    zero: [kit(150, { d: 330, ev: o => [400, 700, 1000, 1300].map(ms => o.shoot(ms)), tip: '멈춘 총알은 연막의 고리가 다 사라지면 날아옵니다. 그 전에 옆으로 비키세요' }), kit(0, { ev: ev(), tip: '3초 동안은 쏴도 멀쩡해 보입니다. 끝나면 한꺼번에 들어갑니다' }), kit(0, { d: 300, ev: ev(), tip: '1초 안에 벽 뒤로 숨으면 끊깁니다. 바뀌면 둘 다 등을 보이니 먼저 돌아서세요' }), kit(0, { ev: ev(), tip: '노란 테두리 안의 벽이 사라집니다. 벽이 돌아오기 전에 몸을 숨기세요' })],
    ferro: [kit(0, { d: 300, ev: ev(), tip: SHOOT + '. 총알이 오른쪽으로 비끼니 왼쪽으로 겨누세요' }), { r: 330, d: 220, tip: '고철과 상대 사이의 줄에서 옆으로 비키면 안 맞습니다' }, kit(0, { tip: SHOOT + '. 떠 있는 동안은 숨을 곳이 없습니다' }), kit(200, { d: 200, tip: '1.2초 안에 네모 밖으로 나가세요' })],
    dan: [kit(0, { d: 300, ev: ev(), tip: '앞에서 쏘면 베입니다. 옆이나 뒤로 돌아가서 쏘세요' }), kit(100, { tip: '붉은 금을 지나가면 베입니다. 옆으로 돌아가세요' }), kit(100, { d: 330, pre: o => { const by = Object.keys(o.s.pl).find(i => o.s.pl[i] === o.q), now = Date.now(); o.s.tools.push({ ...o.at({}, 120, 0, 70), key: 'dan1', by, t: 1, a: o.q.a, r: 50, start: now, end: now + 15000, hit: {}, at: {} }); }, tip: '남겨 둔 칼자국 자리로 순식간에 옵니다. 칼자국 옆을 겨누고 기다리세요' }), kit(200, { d: 260, tip: '붉은 선이 보이면 1.5초 안에 옆으로 비키거나 먼저 쓰러뜨리세요' })],
    geumeum: [kit(0, { d: 300, mate: 1, ev: ev(), tip: '우리 편 등 뒤에서 그림자가 일렁이면 1초 뒤 거기로 나옵니다' }), kit(200, { d: 300, tip: '한 대만 맞히면 흩어집니다' }), kit(0, { d: 260, pre: o => { for (const i in o.s.pl) { const q = o.s.pl[i]; if (!q.al) q.did0 = o.s.sp; } }, tip: '10m 안에서는 발밑에 보랏빛 연기가 보입니다. 쏘면 바로 풀립니다' }), kit(200, { d: 260, mate: 1, pre: o => { o.m.al = false; o.m.did0 = o.s.sp; }, tip: '기사는 칼을 든 뒤 내려칩니다. 물러서며 쏘거나 그믐을 먼저 쓰러뜨리세요' })],
    kael: [kit(0, { d: 300, ev: ev(), tip: '달이 이쪽에 있으면 총알이 막힙니다. 다섯 발 맞혀 부수거나 뒤로 갔을 때 쏘세요' }), kit(90, { d: 300, ev: o => [0, 200, 400, 600, 800, 1000].map(t => ({ ...o.shoot(400 + t), i: 0 })).concat(o.at({ t: 'sling', h: 22 }, o.d, 3000)), tip: '총알을 모으는 동안은 못 쏩니다. 지금 쏘거나 벽 뒤로 가세요' }), kit(0, { d: 300, tip: '앞뒤로는 못 움직입니다. 옆으로 돌아 벽 뒤로 들어가면 끊깁니다' }), kit(0, { d: 420, ev: ev(), tip: '그림자 안에 숨어서 옵니다. 7.5m 안으로 다가가거나 그림자가 지나가기를 기다리세요' })],
    tempo: [kit(0, { d: 300, ev: o => [{ t: 'beat', in: 900 }, { t: 'beat', in: 1400 }], ...run(Math.PI / 2, 300, 1.4), tip: SHOOT + '. 박자마다 자리가 바뀝니다' }), kit(0, { d: 300, ev: ev(), tip: '시선이 상대에게 끌려갑니다. 마우스를 반대로 밀어 버티세요' }), kit(0, { d: 300, ev: shoot(700), tip: '안에서 쏜 총소리가 안 들립니다. 원 안으로 들어가면 들립니다' }), kit(0, { d: 140, ev: ev(), tip: '파란 고리는 뛰어넘고, 가운데 분홍 고리는 앉아서 피하세요' })],
    ieum: [kit(0, { d: 300, pre: o => doors(o, 'ieum0', wallBy(o.q, 'ieum0'), wallBy(o.p, 'ieum0')), tip: '열린 문으로 걸어가 보세요. 이어진 벽으로 나옵니다. 문 너머로 쏠 수도 있습니다' }),
      kit(0, { d: 260, pre: o => { const g = M.gateAim(M, WALLS, BOXES || [], 'ieum1', 950, 1180, 0, 0), B = g.at && M.gateBack(M, WALLS, BOXES || [], 'ieum1', g, 0); if (!B) return; doors(o, 'ieum1', g.at, B); me.x = o.p.x = g.at[0] - 130; me.y = o.p.y = g.at[1]; me.z = 0; yaw = 0; o.q.x = B[0] + 130; o.q.y = B[1]; }, ev: shoot(1500), tip: '벽에 난 창으로 상대가 쏩니다. 창 옆으로 비키거나 창으로 맞쏘세요' }),
      kit('p', { d: 260, tip: '0.8초 안에 둥근 바닥 밖으로 나가세요. 떨어지는 동안에도 쏠 수 있습니다' }), kit(0, { d: 300, pre: o => doors(o, 'ieum3', wallBy(o.q, 'ieum3'), wallBy(o.p, 'ieum3')), tip: '큰 문은 여럿이 한꺼번에 지나옵니다. 문 앞을 지키거나 거꾸로 들어가 보세요' })],
    volto: [kit(60, { d: 340, ev: ev(), tip: '하얀 인형을 쏘면 몸으로 돌아갑니다. 뒤에 가만히 서 있는 진짜 몸을 쏘면 그대로 다칩니다' }), kit(100, { d: 300, pre: o => { const by = Object.keys(o.s.pl).find(i => o.s.pl[i] === o.q), now = Date.now(); o.s.tools.push({ ...o.at({}, 120, 0, 70), z: 0, key: 'volto0', by, t: 1, a: o.q.a, r: 16, start: now, end: now + 20000, to: [++o.s.seq, 0, 60, 20000] }); }, tip: '청록 실이 솟는 두 자리가 서로 바뀝니다' }), kit(0, { d: 150, ev: ev(), tip: '실 안으로 들어가면 방울이 울리고 내 위치가 보입니다' }), kit(0, { d: 320, ev: ev(), tip: '인형 셋을 모두 부수거나 뒤에 서 있는 몸을 바로 쏘세요' })],
    peony: [kit(0, { d: 260, ev: ev(), tip: '체력이 35 아래로 떨어지면 학이 펴지며 30을 채웁니다. 머리를 맞혀 단번에 쓰러뜨리세요' }), kit(0, { d: 260, tip: '쪽지는 6초 뒤에 터집니다. 우리 편 곁에 있으면 옮겨 붙으니 떨어지거나, 상대에게 바짝 다가가 떠넘기세요' }), kit(0, { ev: ev(), tip: SHOOT + '. 납작한 옆면은 총알이 스치니 앞이나 뒤로 돌아가세요' }), kit(120, { d: 300, tip: '병풍을 쏘면 총알이 지나간 자리의 종이가 젖혀져 열립니다. 상대도 못 봅니다' })],
    tundra: [kit(0, { d: 260, mate: 1, ev: ev(), tip: SHOOT + '. 얼음 방패가 날아가 네 발을 막습니다. 다섯 번째부터 맞습니다' }), kit(0, { ev: shoot(700), tip: '총을 쏴 보세요. 3초 동안 쏘는 간격이 길어집니다' }), kit(0, { d: 340, tip: '멀리서 굴러올수록 크고 아픕니다. 옆으로 비키세요' }), kit(0, { d: 160, tip: '1초 뒤부터 가만히 서 있으면 발이 업니다. 계속 움직이세요' })],
    lumen: [kit(120, { d: 260, ev: o => [o.shoot(900), o.shoot(1500)], tip: '프리즘에서 꺾인 빛이 날아옵니다. 프리즘에서 안 보이는 벽 뒤로 숨으세요' }), kit(0, { d: 260, ev: ev(), tip: '또렷한 모습은 가짜입니다. 희미하게 아른거리는 쪽을 쏘세요' }), kit(110, { d: 260, mate: 1, ev: shoot(900), tip: '막 너머에서는 우리 편과 떨어져 서세요. 5m 안의 다른 사람도 절반을 맞습니다' }), kit(0, { d: 300, tip: '빛의 길이 보이면 1.2초 안에 비키거나 상대를 먼저 쓰러뜨리세요' })],
    mint: [kit(0, { ...run(Math.PI / 2, 260, 1.4), tip: '벽을 타는 동안에는 벽 위쪽도 살피세요' }), kit(110, { tip: '상대가 놓은 상자도 먼저 밟으면 내 체력이 찹니다' }), kit(0, { ...run(Math.PI / 2, 200, 1.2, 55), ev: shoot(500), tip: '뛰어오른 채로도 정확하게 쏩니다. 내려앉을 때를 노리세요' }), kit(0, { d: 200, ...run(Math.PI / 2, 260, 1.4), tip: '빛의 줄이 나를 둘러싸기 전에 줄 밖으로 나가세요' })],
    rift: [kit(60, { d: 280, ev: o => [o.shoot(700), o.shoot(1300)], tip: '떨어진 손도 함께 쏩니다. 손과 상대 둘 다에게서 숨으세요' }), kit(0, { d: 260, ev: ev(), tip: SHOOT + '. 몸은 총알이 지나갑니다. 떠 있는 투구를 겨누세요' }), kit(0, { d: 260, ev: ev(), tip: '머리가 4m 위에 떠 있습니다. 올려다보고 쏘면 머리를 맞힌 피해가 들어갑니다' }), kit(0, { d: 260, mate: 1, ev: ev(), tip: SHOOT + '. 5초 동안 머리만 맞습니다' })],
    solene: [kit(60, { d: 280, tip: '꽃이 나를 봅니다. 쏘면 집니다' }), kit(0, { d: 260, tip: '1초 뒤 기둥이 내려오고 상대가 보는 쪽으로 천천히 따라옵니다. 밖으로 나가세요' }), kit(0, { d: 260, tip: '볕 안에서 이어 쏘면 총이 잠깁니다. 두세 발씩 끊어 쏘거나 밖으로 나가세요' }), kit(0, { d: 300, ev: ev(), tip: '화면 가장자리가 노랗게 짙어지면 3초가 차기 전에 벽 뒤로 숨으세요' })],
    nix: [kit(0, { d: 300, tip: '장전하거나 총을 바꿔 보세요. 2.5초 동안 안 됩니다. 남은 총알은 쏠 수 있습니다' }), kit(0, { d: 300, ...run(0, 0, 6, 56), ev: ev(), tip: '높이 매달려 있습니다. 못 움직이니 올려다보고 쏘세요' }), kit(0, { d: 260, mate: 1, pre: ahead, ev: shoot(900), tip: '이어진 우리 편이 맞으면 나도 다칩니다. 8m 넘게 떨어지세요' }), kit(0, { d: 260, tip: '해파리를 쏘아 터뜨리거나 사이로 비키세요' })],
    vanta: [kit(110, { d: 260, tip: '검은 유리를 세 발 쏘면 깨집니다. 상대는 유리 너머로 나를 봅니다' }), kit(0, { d: 260, ev: o => [o.shoot(500), o.shoot(1000), o.shoot(1500)], tip: '총소리도 빛줄기도 없이 피해만 들어옵니다. 상대의 눈앞에서 벗어나세요' }), kit(0, { d: 220, ev: at({ t: 'flash' }, 120), tip: SHOOT + '. 가까이서 쏠 때마다 상대의 방탄복이 늘어납니다' }), kit(0, { d: 160, tip: '4m까지만 보입니다. 검은 반구 밖으로 나가세요' })],
    ciel: [kit(0, { d: 300, tip: '날아오는 매를 쏘면 떨어집니다. 닿으면 남은 총알 절반을 빼앗깁니다' }), kit(0, { d: 260, tip: '상대의 등 뒤로 돌아가면 상대 화면에 내 방향이 나옵니다' }), kit(120, { d: 280, ev: o => [o.shoot(700), o.shoot(1300)], tip: '총소리와 맞은 방향이 깃털 쪽에서 나옵니다. 깃털을 쏘거나 밟으면 깨집니다' }), kit(0, { d: 300, tip: '날아오는 매를 쏘면 떨어집니다. 들려 있는 동안에도 쏠 수 있습니다' })],
    anchor: [kit(60, { d: 110, ev: at({ t: 'link2' }, 900), tip: '벽판이 넘어지는 붉은 자리에서 비키세요. 쏘아서 부술 수도 있습니다' }), kit(0, { d: 260, mate: 1, tip: '붙어 있는 두 사람은 뒤에서 쏘면 피해가 절반입니다. 앞에서 쏘세요' }), kit(0, { d: 260, mate: 1, tip: '6초 안에 한 명을 쓰러뜨려도 다른 한 명까지 회복합니다. 잠깐 피하세요' }), kit(90, { d: 240, tip: '벽에 밀려납니다. 옆으로 돌아가거나 500만큼 쏘아 부수세요' })],
    haven: [kit(0, { d: 260, mate: 1, tip: '등불 빛이 벽 너머로도 보입니다. 들고 있는 사람이 천천히 회복합니다' }), kit(0, { d: 260, tip: '상대 팀에게 내 남은 체력이 숫자로 보입니다' }), kit(0, { d: 260, ev: ev(), tip: SHOOT + '. 4초 뒤부터 받은 피해의 절반을 돌려받습니다' }), kit(0, { d: 240, mate: 1, tip: '쓰러뜨리면 5초간 기어다닙니다. 한 번 더 쏘거나, 일으키러 오는 사람을 막으세요' })],
    hanul: [kit(0, { d: 300, tip: '활로 쏜 화살이 날아옵니다. 맞으면 피해 40, 꽂히면 쏘아서 부러뜨리세요' }), kit(0, { d: 240, tip: '누이 울로 바뀝니다. 꽂힌 화살이 있으면 울이 그 자리에 나타납니다' }), kit(0, { d: 260, tip: '한 발 맞은 뒤 바로 비키세요. 1초 뒤 같은 자리에 둘째 화살이 떨어집니다' }), kit(0, { d: 160, ev: ev(), tip: SHOOT + '. 태극은 상대 팀만 돕습니다. 안으로 들어가 싸우지 마세요' })],
    rivet: [kit(0, { d: 80, tip: '팔을 당기는 0.25초 안에 옆으로 비키세요. 벽을 등지고 있으면 더 아픕니다' }), kit(0, { d: 300, mate: 1, pre: ahead, tip: '밧줄에 걸린 우리 편은 0.7초 뒤 앞으로 끌려옵니다. 앉아 있으면 거절합니다' }), kit(0, { d: 200, mate: 1, tip: '공구함 둘레의 십자가 남은 개수입니다. 상대는 못 씁니다' }), kit(0, { d: 260, mate: 1, pre: ahead, tip: '손 안의 우리 편은 3초 동안 다치지 않습니다. 손이 풀리는 순간을 노리세요' })],
    morrow: [kit(0, { d: 240, mate: 1, ev: ev(), tip: SHOOT + '. 우산은 스킬만 막고 총알은 못 막습니다' }), kit(0, { d: 260, mate: 1, pre: ahead, ev: ev(), tip: '시계가 한 바퀴 돌기 전에 쓰러뜨리면 되찾지 못합니다' }), kit(0, { d: 300, tip: '5초 동안 스킬과 필살기를 못 씁니다. 총으로 싸우세요' }), kit(260, { d: 260, ev: ev(), tip: SHOOT + '. 휴전 안에서는 서로 다치지 않고, 밖에서 쏜 총알도 경계에서 멈춥니다' })],
    echo: [kit(0, { d: 260, ev: o => [o.shoot(500), o.shoot(1500)], tip: '총알이 지나간 길로 0.8초 뒤 한 번 더 옵니다. 쏘인 자리에서 비켜 서세요' }), kit(0, { d: 260, mate: 1, pre: o => { ahead(o); o.m.sk = [0, 3, 3]; o.m.lastK = [0, Date.now()]; }, tip: '방금 쓴 스킬을 우리 편이 바로 다시 쓸 수 있습니다' }), kit(0, { d: 300, tip: '몇 명인지만 알려 주고 자리는 안 보입니다' }), kit(0, { d: 300, pre: o => { const now = Date.now(); (o.s.enc ||= []).push([now, o.me, o.q.t, 50]); }, tip: '방금 맞은 피해의 절반이 0.8초 뒤 다시 울립니다. 체력을 먼저 채우세요' })],
    palette: [kit(0, { d: 260, mate: 1, tip: '웅덩이를 밟은 상대는 5초간 강해집니다. 밟기 전에 쫓아내세요' }), kit(0, { d: 260, tip: '조준점만 가려집니다. 가장자리로 상대를 보고 물러나세요' }), kit(0, { d: 260, ev: shoot(700), tip: '벽이나 바닥에서 떨어져 서면 물감이 덜 튑니다' }), kit(0, { d: 300, tip: '내 화면이 흑백이 됩니다. 연기와 불의 모양을 보고 움직이세요' })],
    vega: [kit(0, { d: 300, tip: '별은 끝에서 1초 떠 있다가 던진 사람에게 곧게 돌아옵니다. 둘 사이에 서지 마세요' }), kit(0, { d: 260, tip: '별이 붙은 6초 동안 스킬을 쓰면 터집니다. 총으로 싸우세요' }), kit('p', { d: 260, tip: '세모 안에서는 방탄복이 듣지 않습니다. 밖으로 나가세요' }), kit(0, { d: 320, tip: '별은 걷는 것보다 느립니다. 벽 뒤로 돌면 부딪혀 부서집니다' })],
    corvin: [kit(0, { d: 300, tip: '0.5초 안에 벽 뒤로 숨으면 끊깁니다. 걸리면 크레딧 200을 잃습니다' }), kit(0, { pre: o => { o.q.loot = ['howser', 0]; }, ev: at({ t: 'boom', c: 1 }, 0, 500), tip: '쓰러뜨린 적의 스킬을 한 번 씁니다. 여기서는 하우저의 대포를 훔쳐 왔습니다' }), kit('p', { pre: o => { o.p.ar = 50; }, tip: '떨어진 총처럼 보이지만 2초마다 초록빛이 스칩니다. 쏴도 안 없어지니 돌아가세요' }), kit(0, { d: 300, pre: o => { o.p.u = 4; }, tip: '1초 안에 벽 뒤로 숨으세요. 걸리면 필살기 점수가 0이 됩니다' })],
    justia: [kit(0, { d: 260, pre: o => { o.q.hp = 40; }, tip: '1초 안에 벽 뒤로 숨으면 끊깁니다. 두 사람의 체력이 똑같아집니다' }), kit(0, { d: 300, ev: ev(), tip: '바닥에 뛰기 금지라고 나옵니다. 걸어서 나가면 안 다칩니다' }), kit(0, { d: 300, ev: ev(), tip: '머리 위에 저울이 떠 있는 3초 동안은 쏘지 마세요' }), kit(0, { d: 200, tip: '1초 안에 벽 뒤로 숨거나, 법정에서 기둥 뒤에 숨으며 더 많이 맞히세요' })],
    ordo: [kit('p', { tip: '문양이 다 조여들기 전에 앉거나 벗어나세요' }), kit(0, { tip: SHOOT + '. 막 안으로 들어가야 맞습니다' }), kit(0, { d: 200, tip: '앞쪽 부채꼴 밖이나 벽 뒤로 피하면 걸리지 않습니다' }), kit(60, { d: 260, tip: '왕좌를 먼저 부수고 상대를 쏴 보세요. 왕좌가 있으면 다시 일어납니다' })]
  };
})();
// 연습장에서 합체가 무엇을 하는지 알려 주는 한 줄. 순서는 src/combo.js의 MIX_N
const MIX_SAY = ['가까운 적을 쫓아가며 태웁니다', '밟은 적이 감전되어 굳습니다', '잠깐 뒤 한 번에 터집니다', '적을 끌어당기고, 고리를 넘는 적을 벱니다', '그쪽을 보던 적의 눈을 가립니다', '우리 편만 안개 너머를 봅니다', '적을 묶습니다. 안 걸린 동료가 가면 풀립니다', '들어온 적을 2초 전 자리로 되돌립니다', '나를 따라다니며 우리 편을 치료합니다', '분신을 쏜 적의 위치가 드러납니다',
  '불붙은 적 곁의 적에게 옮겨붙습니다', '1초마다 움직이거나 쏜 적을 칩니다', '우리 편만 너머로 쏘고, 벽을 쏜 적은 되맞습니다', '물결이 세 번 퍼집니다. 뛰면 피합니다', '안에 든 적은 느리게 걷고, 못 뛰고, 느리게 쏩니다', '둘레에 있던 우리 편의 다음 두 발이 더 아픕니다', '안에 있는 우리 편은 쓰러질 피해를 한 번 버팁니다', '안에 있는 우리 편은 쏘기 전까지 안 보입니다', '적을 밀어내고 우리 편은 빨라집니다', '이어진 적 하나를 쏘면 나머지도 다칩니다'];
if (LAB) {
  // 합체 써 보기: 내 속성 스킬이 닿은 자리에 우리 편이 짝이 되는 속성을 보탠다. duo: -1 끔, 0과 1은 내 속성의 두 짝 가운데 하나
  let duo = -1; const myEl = () => mixEl([...MIX[cur]].find(c => c !== '-')), duos = () => MIX_PAIR.flatMap((q, k) => q.includes(myEl()) ? [[k, q[0] === myEl() ? q[1] : q[0]]] : []);
  const setPal = () => { const d = dolls[0]; if (!d) return; const e = duo < 0 ? 0 : duos()[duo][1]; d.c = duo < 0 ? LAB_AT.pals[0][0] : ids.find(c => c !== cur && c !== 'corvin' && MIX[c].includes(e.toString(36))); d.nm = duo < 0 ? '다친 우리 편' : '합체할 우리 편'; putDoll(d); };
  const duoTick = (s, now) => { if (duo < 0) return; const [k, e] = duos()[duo], o = (s.tools || []).find(o => o.key === 'el' && o.by === myId && now - o.start > 500 && mixIx(o.to[0], e) === k), by = Object.keys(s.pl).find(i => s.pl[i] === dolls[0].q); if (!o) return;
    const [, x, y] = o.to, p = mine(); for (const [a, b] of o.r > 5e3 ? [[p.x + Math.cos(p.a) * 250, p.y + Math.sin(p.a) * 250], [p.x, p.y]] : [[(o.x + x) / 2, (o.y + y) / 2], [x, y], [o.x, o.y]]) if (s.tools.includes(o)) mixAt(s, by, e, [a, b], [a, b], o.z, 120, now); s.tools = s.tools.filter(q => q.key !== 'el'); };
  const LAB_MODE = ['걸어 다님', '가만히 있음', '나를 공격함'], ids = Object.keys(CHARS).filter(inSeason), guns = Object.keys(WEAPONS).sort((a, b) => !!TWIN[a] - !!TWIN[b]); let spot = 0, X, Y, gun = 'rifle'; const goSpot = i => { spot = i; yaw = pitch = 0; [X, Y] = LAB_AT.starts[i].map(big); }; goSpot(0); // 자리 0은 사격장, 1은 스킬 마당
  MAPS.range = RANGE; window.MAPS.range = { atk: [...RANGE.atk, 0], def: [...RANGE.def, Math.PI] }; // 규칙(rules.js)에도 연습장에서만 알려 준다
  const CLEAN = ['jammed', 'reflect', 'prism', 'shell', 'glaze', 'gear', 'plate', 'echo', 'chorus', 'paint', 'hull', 'stain', 'trail', 'tar', 'dazzle', 'warp', 'flow', 'rain', 'freeRun', 'ride', 'lift', 'report', 'moving', 'reshell', 'inv', 'shd', 'und', 'sil', 'root', 'brn', 'hsh', 'mkT', 'hop', 'rg', 'hvy', 'tst', 'flp', 'arm', 'ar', 'fs', 'rt', 'tpT', 'dv', 'debt', 'hung', 'coil', 'plateT', 'knl', 'fgt', 'dive', 'press', 'grab', 'tunC', 'pink', 'hush', 'quick', 'spat', 'lastK', 'numb', 'tw', 'twT', 'airT']; // startRound가 지우는 상태들
  let cur = null, dolls = [], mode = 0, wait = false, brief = false, warmTill = 0, last = 0, gunT = 0, hp0 = 100, hpT = 0;
  const mine = () => local.s.pl[myId];
  window.endRound = window.finish = window.botMove = () => {}; // 규칙에서 라운드 끝과 봇의 걸음만 뺀다: 인형은 labWalk가 걷게 한다
  const put = (q, x, y, o) => { for (const k of CLEAN) q[k] = 0; q.lk = q.bm = q.anc = q.fx = q.tr = q.mb = q.rp = q.owe = null; q.cq = []; q.kitCD = []; Object.assign(q, { x, y, ox: x, oy: y, z: 0, gz: 0, al: true, rs: (q.rs || 0) + 1 }, o); };
  const arm = () => { const p = mine(); p.o = p.wk = null; p.w = 'pistol'; giveGun(p, gun); }; // 고른 총을 종류에 맞는 칸에 넣고 든다. giveGun은 rules.js
  const putMe = () => { put(mine(), X, Y, { c: cur, a: 0, hp: 100 }); arm(); hp0 = 100; hpT = 0; };
  const putDoll = d => { d.busy = 0; d.q.c = d.c; if (d.nm) d.q.n = d.nm; put(d.q, d.x, d.y, { a: d.foe ? Math.PI : 0, hp: d.hp, w: d.foe ? 'pistol' : 'rifle' }); d.back = 0; d.was = d.hp; };
  const begin = () => {
    const s = local.s, run = evs => step(s, '', { key: ADMIN_KEY }, evs, Date.now()), all = [...LAB_AT.pals, ...LAB_AT.foes], n = LAB_AT.pals.length;
    mine().t = 0; mine().c = cur; run([...all.map((_, i) => ({ t: 'bot', team: i < n ? 0 : 1 })), { t: 'start', map: 'range' }]);
    const bots = Object.values(s.pl).filter(q => q.bot);
    dolls = all.map(([c, [x, y], [ex, ey] = [x, y]], i) => ({ q: bots[i], x: big(x), y: big(y), ex: big(ex), ey: big(ey), foe: i >= n, dead: i === 1, hp: i < n ? 50 : 100, c }));
    dolls.forEach((d, i) => { d.q.c = all[i][0]; d.q.n = d.dead ? '쓰러진 우리 편' : d.foe ? '상대 ' + (i - n + 1) : '다친 우리 편'; d.nm = d.q.n; putDoll(d); d.q.al = !d.dead; }); s.ph = 'live';
  };
  const props = (s, p) => { // 혼자서는 써 볼 수 없는 스킬에 필요한 것을 놓아 둔다: 태울 총과 상대 장치, 무너뜨릴 벽
    if (p.c === 'corvin' && !p.loot) p.loot = ['howser', 0]; // 코빈: 아무도 안 쓰러뜨려도 훔친 기술을 써 볼 수 있게
    if (p.c === 'tally') {
      if (!s.dr.length) ['smg', 'shotgun'].forEach((w, i) => s.dr.push({ x: X + 90, y: Y - 60 + i * 120, z: 0, w, k: 0, t: 0 }));
      if (!s.ob.length) s.ob.push({ id: ++s.seq, k: 'sensor', x: X + 150, y: Y + 30, z: 0, x2: 0, y2: 0, team: 1, by: '', at: 0 });
    }
    { const lie = dolls.filter(d => d.foe)[0]; if (lie.dead = p.c === 'geumeum') { lie.q.al = false; for (const d of dolls) if (!d.q.al) d.q.did0 = s.sp; } } // 그믐: 모습을 빌리고 일으킬, 쓰러진 상대와 우리 편
    if (p.c === 'kiln' && !s.br.length) s.br.push({ id: ++s.seq, hp: 80, r: [X + 110, Y - 130, 16, 90], z: 0, end: Date.now() + 9000, fake: 0 });
  };
  const labWalk = (s, d, dt, now) => {
    const q = d.q; if (d.busy || q.root > now || q.tst > now) return;
    const far = d.go && mode === 0, dx = (far ? d.ex : d.x) - q.x, dy = (far ? d.ey : d.y) - q.y, L = Math.hypot(dx, dy);
    if (L < 6) { d.go = !d.go; d.stuck = 0; if (mode || !d.foe) q.a = Math.atan2(mine().y - q.y, mine().x - q.x); return; }
    const m = (q.flp > now ? -1 : 1) * Math.min(L, 85 * dt * (q.hvy > now || q.tar > now || s.zn.some(z => z.kind === 'slow' && (z.all || z.team !== q.t) && on(s, q, z, z.r)) ? .45 : 1)), nx = q.x + dx / L * m, ny = q.y + dy / L * m;
    if (inWall(s, nx, ny, 10, 0) || s.br.some(b => !b.fake && inRect(nx, ny, 14, b.r))) { d.go = !d.go; if ((d.stuck = (d.stuck || 0) + dt) > 4) { q.x = d.x; q.y = d.y; d.stuck = 0; } return; }
    q.x = nx; q.y = ny; q.moving = now + 550; if (mode !== 2) q.a = Math.atan2(dy, dx);
  };
  window.labTick = () => { // 규칙을 돌리기 직전마다
    const s = local.s, p = mine(); if (!cur || !p) return;
    const now = Date.now(), dt = Math.min(.25, (now - (last || now)) / 1000); last = now;
    s.ph = 'live'; s.end = now + 90000; s.rd = 0; s.dd = null; s.dr = s.dr.slice(-5);
    if (mode !== 2 || hit && now < hit.end) s.bk = Infinity; else if (s.bk === Infinity) s.bk = now; // 봇이 생각할 차례는 공격할 때만 온다
    p.sk = [3, 3, 3]; p.u = ULT; p.cr = 9000; p.dv = 0; if (!wait) { p.kitCD = []; for (const k in me.cds) me.cds[k] = Math.min(me.cds[k], .3); }
    if (!p.al && !(hit && now < hit.end)) putMe();
    if (p.c === 'hawk' && p.w === 'sniper' && gun !== 'sniper') { if (!gunT) gunT = now + 10000; else if (now > gunT) arm(); } else gunT = 0; // 명사수의 총은 10초 뒤 돌려받아 다시 써 볼 수 있게 한다
    const full = p.c === 'iron' && !(hit && now < hit.end) ? 60 : 100; // 아이언은 다친 채로 두어야 응급 주사를 쓸 수 있다
    if (p.hp !== hp0 || hit && now < hit.end) { hp0 = p.hp; hpT = now; } else if (now - hpT > 3000 && (p.hp < full || p.c === 'iron' && p.hp > full)) p.hp = hp0 = full;
    for (const d of dolls) {
      const q = d.q; q.cr = q.dv = 0;
      if (d.dead) { if (!q.al) d.back = 0; else if (!d.back) d.back = now + 6000; else if (now > d.back) q.al = false; continue; } // 되살려도 6초 뒤 다시 쓰러진다
      if (!q.al) { if (!d.back) d.back = now + 2000; else if (now > d.back) putDoll(d); continue; }
      if (q.hp !== d.was) { d.was = q.hp; d.hurtT = now; } else if (q.hp !== d.hp && now - d.hurtT > 4000) q.hp = d.was = d.hp;
      labWalk(s, d, dt, now); if (s.bk === Infinity && !d.busy) botFloat(s, q, dt * 1000, now);
    }
    hitTick(s, p, now, dt); if (!hit) { props(s, p); duoTick(s, now); } if (performance.now() < warmTill && S?.ph === 'live') warmModels();
  };
  // ---- 스킬 맞아 보기: 상대 하나가 고른 캐릭터로 바뀌어 내 앞에서 그 스킬을 쓰고, 나에게 실제로 걸린 것을 재서 적는다 ----
  let hit = null, who = null, last4 = null;
  const FX = [ // [이름, 걸려 있는가]. 시간은 걸려 있던 동안을 잰 값
    ['섬광: 화면이 하얘짐', (s, p, now) => me.blindT > 0 && !hit.res.has('눈부심') && !(p.dazzle > now)], ['눈부심', (s, p, now) => p.dazzle > now], ['암전: 화면이 깜깜해짐', () => me.darkT > 0], ['걸음이 거꾸로 됨', (s, p, now) => p.flp > now], ['시간 정지: 못 움직임', (s, p, now) => p.tst > now], ['얼어붙음: 못 움직임', (s, p, now) => p.root > now && !(p.tst > now)],
    ['느려짐', (s, p, now) => isSlowed() || p.hvy > now || p.tar > now], ['점프 못 함', (s, p, now) => p.hvy > now], ['굴복: 못 일어남', (s, p, now) => p.knl > now], ['기억 지워짐: 지도와 탄약 수가 안 보임', (s, p, now) => p.fgt > now], ['스킬 봉인', (s, p, now) => p.sil > now], ['총 잠김', (s, p, now) => p.jammed > now], ['불붙음', (s, p, now) => p.brn > now], ['시야에 잉크', (s, p, now) => p.stain > now], ['시야가 갈라짐', (s, p, now) => p.prism > now], ['화면이 일그러짐', (s, p, now) => p.warp > now], ['총열이 휨', (s, p, now) => p.coil > now],
    ['지나간 길이 드러남', (s, p, now) => p.trail > now], ['위치 드러남', (s, p, now) => p.mkT > now || s.rv.some(r => r.team === 1 && r.end > now && near(p, r.x, r.y, r.r))], ['연막 속', (s, p) => s.sm.some(o => o.f == null && near(p, o.x, o.y, o.r))], ['미끄러운 바닥', (s, p) => s.zn.some(z => z.kind === 'ice' && on(s, p, z, z.r))], ['무중력', (s, p) => s.zn.some(z => z.kind === 'grav' && on(s, p, z, z.r))]];
  const hitDone = () => { if (!hit) return; for (const d of [hit.d, hit.m]) if (d) putDoll(d); hit = null; };
  const wipe = s => { for (const k of ['tools', 'sm', 'br', 'rv', 'zn', 'dr', 'ob', 'dl', 'orb', 'dc', 'swp', 'tie', 'knk', 'tun', 'roll']) s[k] = []; s.open = s.hold = s.song = s.tide = s.hole = null; for (const i in s.pl) s.pl[i].ndl = 0; me.ndl = null; };
  const hitBy = (c, k) => {
    const s = local.s, p = mine(), h = LAB_HITS[c][k], D = h.d || 220, foesD = dolls.filter(d => d.foe), d = foesD[4], m = h.mate && foesD[3], now = Date.now(); hitDone(); last4 = [c, k]; wipe(s); if (!p.al) putMe();
    const free = a => { for (let i = 20; i <= D + 60; i += 20) if (inWall(s, me.x + Math.cos(a) * i, me.y + Math.sin(a) * i, 20, 0)) return false; return true; }, find = () => [0, .3, -.3, .6, -.6, 1, -1, 1.5, -1.5, 2.2, -2.2, Math.PI].map(a => yaw + a).find(free);
    let a = me.z < 5 ? find() : null; if (a == null) { goSpot(1); putMe(); me.x = X; me.y = Y; me.z = 0; a = find() ?? 0; } // 좁은 곳이나 위에 서 있으면 스킬 마당에서 맞는다
    if (a !== yaw) yaw = a; pitch = 0; for (const f of CLEAN) p[f] = 0; for (const f of ['slowT', 'blindT', 'darkT', 'flipT', 'shieldT']) me[f] = 0; p.owe = null; p.hp = hp0 = 100; p.ar = 0;
    const x = me.x + Math.cos(a) * D, y = me.y + Math.sin(a) * D, face = a + (h.back ? 0 : Math.PI);
    put(d.q, x, y, { c, a: face, hp: 100, w: 'pistol', u: ULT, sk: [3, 3, 3] }); d.q.n = '스킬 쓰는 상대'; d.busy = 1; d.back = 0; d.was = 100;
    if (m) { put(m.q, x - Math.sin(a) * 75, y + Math.cos(a) * 75, { a: face, hp: 50, w: 'pistol' }); m.busy = 1; m.back = 0; m.was = 50; }
    const id = q => Object.keys(s.pl).find(i => s.pl[i] === q), o = { s, p, q: d.q, m: m && m.q, me: myId, mid: m && id(m.q), d: D, // at: 나에게서 상대 쪽으로 n, 옆으로 w 떨어진 자리
      at: (e, n = 0, ms = 0, w = 0) => ({ ...e, x: Math.round(p.x + Math.cos(a) * n - Math.sin(a) * w), y: Math.round(p.y + Math.sin(a) * n + Math.cos(a) * w), z: 0, in: ms }), shoot: (ms, x) => ({ t: 'pew', in: ms, x }) };
    if (h.pre) h.pre(o);
    hit = { c, k, h, d, m, o, id: o.d && id(d.q), at: now + 900, end: now + 1e4, q: null, res: new Map(), dmg: 0, hp: 100, x, y, a: face, tip: h.tip }; warmTill = performance.now() + 2500;
    burst = null; $('labhit').hidden = false; $('labshot').hidden = true; hitDraw(now);
  };
  const hitTick = (s, p, now, dt) => {
    if (!hit) return; const { h, d, k, o, res } = hit, q = d.q;
    if (now >= hit.at && !hit.q) { // 스킬을 쓴다: 신호 뒤에 쓴 것으로 세는 use/ult를 붙인다 (botCast와 같은 순서)
      const evs = h.ev ? h.ev(o) : [], use = { t: k === 3 ? 'ult' : 'use', k, range: h.r === 'p' ? Math.hypot(p.x - q.x, p.y - q.y) - (h.off || 0) : h.r || 0 };
      hit.q = [...evs.filter(e => !e.in && e.t !== 'pew'), use, ...evs.filter(e => e.in || e.t === 'pew')].map(e => ({ at: hit.at + (e.in || 0), e }));
    }
    if (hit.q && (!q.al || !d.busy)) hit.q = []; // 쓰기 전에 쓰러뜨렸으면 거기서 끝난다
    if (hit.q && q.al && d.busy) {
      const due = hit.q.filter(e => e.at <= now).flatMap(({ e }) => { if (e.t !== 'pew') return e; q.a = Math.atan2(p.y - q.y, p.x - q.x); return [{ t: 'shot', x1: Math.round(q.x), y1: Math.round(q.y), x2: Math.round(p.x), y2: Math.round(p.y), z1: 24, z2: (p.z || 0) + 22 }, { t: 'hit', target: myId, part: 'body', ...e.x }]; });
      hit.q = hit.q.filter(e => e.at > now); if (due.length) step(s, hit.id, {}, due, now);
      if (h.cz) q.cz = now - hit.at > h.cz[0] * 1000 && now - hit.at < h.cz[1] * 1000 ? 1 : 0; // 앉아야 쓰는 스킬: [앉는 때, 일어서는 때](초)
      const g = h.go, f = g && (now - hit.at) / 1000 / g[2]; // 몸을 쓰는 스킬: 상대가 정말로 움직인다
      if (g && !hit.gone) { const t = Math.min(1, f), n = g[1] * t, x = hit.x + Math.cos(hit.a + g[0]) * n, y = hit.y + Math.sin(hit.a + g[0]) * n; if (!inWall(s, x, y, 14, 0)) { q.x = x; q.y = y; } q.z = (g[3] || 0) * 4 * t * (1 - t); q.moving = now + 200; hit.gone = f >= 1; }
    }
    if (now < hit.end) {
      if (!p.al) { hit.dmg += hit.hp; res.set('쓰러짐', ''); hit.end = now; hitDraw(now); return; } else { if (p.hp < hit.hp) hit.dmg += hit.hp - p.hp; hit.hp = p.hp; if (p.fx) res.set('밀리거나 끌려감', ''); }
      if (hit.q) for (const [n, f] of FX) if (f(s, p, now)) res.set(n, (res.get(n) || 0) + dt);
      hitDraw(now);
    } else if (!hit.over) { hit.over = 1; hitDraw(now); for (const v of [hit.d, hit.m]) if (v?.busy) putDoll(v); }
  };
  const hitDraw = now => {
    const { c, k, res, dmg, tip } = hit, ab = Object.values(CHARS[c].ab)[k], sec = Math.max(0, Math.ceil((hit.at - now) / 100) / 10), end = now >= hit.end, rows = [...dmg ? [['받은 피해', dmg]] : [], ...[...res].map(([n, t]) => [n, t === '' ? '' : t.toFixed(1) + '초'])], sig = [c, k, sec, end, rows].join();
    if (hit.sig === sig) return; hit.sig = sig;
    $('labhit').replaceChildren(el('h2', { textContent: CHARS[c].name + ' ' + 'QECX'[k] + ' · ' + ab[0] }), el('p', { textContent: ab[2] }), ...tip ? [el('p', { className: 'tip', textContent: tip })] : [],
      rows.length ? el('ul', {}, ...rows.map(([n, v]) => el('li', {}, el('span', { textContent: n }), el('span', { textContent: v })))) : el('b', { textContent: sec ? sec.toFixed(1) + '초 뒤에 씁니다' : end ? '나에게 직접 걸리는 효과는 없습니다' : '재는 중' }));
  };
  const openHit = () => { open(); $('lab').classList.add('hit'); $('labT').textContent = '맞을 스킬을 고르세요'; $('labP').textContent = '캐릭터를 누르고 스킬을 고르면, 상대가 앞에 나와 그 스킬을 나에게 씁니다. 내 화면이 어떻게 되는지 보고, 피해와 걸린 시간도 확인하세요.'; $('labSk').hidden = false; pickWho(who || cur); $('lab').scrollTop = 0; };
  const pickWho = id => { who = id; marks(); $('labSk').replaceChildren(...Object.entries(CHARS[id].ab).map(([key, a], k) => el('button', { onclick: () => { back(); hitBy(id, k); draw(); } }, el('b', { textContent: key + ' ' + a[0] }), el('small', { textContent: a[2] })))); };
  const el = (t, o, ...kids) => { const e = Object.assign(document.createElement(t), o); e.append(...kids); return e; };
  const T0 = $('labT').textContent, P0 = $('labP').textContent;
  const open = () => { $('lab').hidden = false; $('lab').classList.remove('hit'); $('labSk').hidden = true; $('labT').textContent = T0; $('labP').textContent = P0; keys.clear(); mouse.down = mouse.right = false; mouse.nx = 0; if (document.pointerLockElement) document.exitPointerLock(); marks(); };
  const marks = () => { for (const b of $('labGrid').children) b.classList.toggle('on', b.dataset.id === ($('labSk').hidden ? cur : who)); for (const b of $('labGuns').children) b.ariaPressed = b.dataset.id === gun; };
  const back = () => { $('lab').hidden = true; draw(); audio(); grab({ target: cv }); };
  const pickGun = id => { gun = id; marks(); burst = null; drawShots(); if (cur) { arm(); gunT = 0; back(); } }; // 처음에는 표시만 하고, 캐릭터를 고르면 들어간다
  const choose = id => {
    if (!S || !mine()) return; const first = !cur, s = local.s; cur = id; if (first) begin(); hitDone(); $('labhit').hidden = true;
    wipe(s); extra.length = 0; holes.clear(); burst = null; drawShots(); putMe(); setPal(); warmTill = performance.now() + 6000;
    back();
  };
  const next = d => choose(ids[(ids.indexOf(cur) + d + ids.length) % ids.length]);
  const ACT = { KeyT: open, KeyB: open, KeyU: () => next(-1), KeyO: () => next(1), KeyJ: () => { mode = (mode + 1) % 3; draw(); }, KeyK: () => { wait = !wait; draw(); }, KeyH: () => { goSpot(1 - spot); choose(cur); }, KeyM: () => { duo = duo > 0 ? -1 : duo + 1; setPal(); draw(); }, KeyL: () => { brief = !brief; draw(); }, KeyN: openHit, KeyG: () => last4 && hitBy(...last4) };
  const draw = () => {
    const c = CHARS[cur], D = duo < 0 ? null : duos()[duo], my = [...'QECX'].filter((_, k) => MIX[cur][k] !== '-').join(', '), btn = (k, t, w) => el('button', { className: w || '', textContent: (TOUCH ? '' : k.slice(3) + '　') + t, onclick: e => { e.currentTarget.blur(); ACT[k](); } });
    $('labinfo').hidden = false; $('labshot').hidden = !$('labhit').hidden; $('labinfo').classList.toggle('small', brief);
    $('labinfo').replaceChildren(el('h2', { textContent: c.name + ' · ' + c.role }), ...Object.entries(c.ab).map(([k, a]) => el('p', {}, el('b', { textContent: k + ' ' + a[0] + (k !== 'X' && wait ? ' (' + a[1] + '초)' : '') }), ' ' + a[2].replace(/(\[[^\]]+\]) 우리 편의 .*/, '$1'))), // 합체 설명은 아래 한 줄로
      ...D ? [el('p', { className: 'duo' }, el('b', { textContent: '합체 ' + MIX_N[D[0]] }), ` ${cur === 'hanul' ? 'E로 누이 울로 바꾼 뒤 Q' : my + (my.length > 1 ? ' 가운데 하나' : '')}를 쓰면 우리 편이 ${MIX_EL[D[1]]} 스킬을 보탭니다. ${MIX_SAY[D[0]]}`)] : [],
      el('div', {}, ...TOUCH ? [btn('KeyT', '고르기'), btn('KeyH', spot ? '사격장' : '스킬 마당')] : [btn('KeyT', '캐릭터와 총 고르기', 'w')], btn('KeyU', '이전'), btn('KeyO', '다음'), btn('KeyN', last4 ? '맞아 보기' : '스킬 맞아 보기', last4 ? '' : 'w'), ...last4 ? [btn('KeyG', '다시 맞기')] : [], btn('KeyM', '합체 써 보기: ' + (D ? MIX_N[D[0]] : '끔'), 'w'), btn('KeyJ', '상대: ' + LAB_MODE[mode], 'w x'), btn('KeyK', '재사용 시간: ' + (wait ? '경기처럼' : '없음'), 'w x'), ...TOUCH ? [] : [btn('KeyH', spot ? '사격장으로' : '스킬 마당으로'), btn('KeyL', brief ? '설명 펴기' : '설명 접기')]));
  };
  for (const id of ids) { const f = el('i'); artwork(f, id); const b = el('button', { onclick: () => $('labSk').hidden ? choose(id) : (pickWho(id), $('lab').scrollTo({ top: 0, behavior: 'smooth' })) }, f, el('b', { textContent: CHARS[id].name }), el('small', { textContent: CHARS[id].role })); b.dataset.id = id; $('labGrid').append(b); }
  for (const r of ['전체', ...new Set(ids.map(id => CHARS[id].role))]) $('labRoles').append(el('button', { textContent: r, ariaPressed: r === '전체', onclick: e => { for (const b of $('labRoles').children) b.ariaPressed = b === e.target; for (const b of $('labGrid').children) b.hidden = r !== '전체' && CHARS[b.dataset.id].role !== r; } }));
  guns.forEach((id, i) => { const b = el('button', { textContent: (TOUCH || i > 9 ? '' : (i + 1) % 10 + '　') + WEAPONS[id].name, onclick: () => pickGun(id) }); b.dataset.id = id; $('labGuns').append(b); });
  // 반동 기록: 이어 쏜 탄마다 그 순간의 조준점을 첫 발 자리에서 잰다. at = 실제 자리, up = 마우스를 안 움직였다면 튀었을 자리
  let burst = null, best = {};
  window.labShot = (y, p, dy, dp) => {
    const now = performance.now(), wp = WEAPONS[me.w];
    if (!burst || burst.w !== me.w || now - burst.t > wp.gap * 1000 + 450) burst = { w: me.w, y, p, at: [], up: [], sum: [0, 0] };
    burst.t = now; burst.at.push([Math.atan2(Math.sin(y - burst.y), Math.cos(y - burst.y)), p - burst.p]); burst.up.push([...burst.sum]); burst.sum[0] += dy; burst.sum[1] += dp; drawShots();
  };
  const drawShots = () => {
    if (burst && hit?.over) { hit = null; $('labhit').hidden = true; $('labshot').hidden = false; } // 다 맞은 뒤 다시 쏘면 반동 칸으로 돌아온다
    const c = $('labPic'), x = c.getContext('2d'), n = burst ? burst.at.length : 0, w = burst ? burst.w : gun, sc = LAB_SCORE(burst);
    if (sc != null) best[w] = Math.max(best[w] || 0, sc);
    const k = 150 / Math.max(.12, ...burst ? [...burst.at, ...burst.up].map(v => Math.max(Math.abs(v[0]) * 1.6, v[1], -v[1] * 4)) : []), X0 = 120, Y0 = 186, P = ([a, b]) => [X0 + a * k, Y0 - b * k];
    x.clearRect(0, 0, 240, 230); x.strokeStyle = '#ffffff26'; x.lineWidth = 1; for (const r of [25, 60, 110, 170]) { x.beginPath(); x.arc(X0, Y0, r, 0, 7); x.stroke(); } x.beginPath(); x.moveTo(X0, 0); x.lineTo(X0, 230); x.moveTo(0, Y0); x.lineTo(240, Y0); x.stroke();
    if (n) { x.strokeStyle = '#ff8a7a'; x.lineWidth = 2; x.setLineDash([5, 4]); x.beginPath(); burst.up.forEach(v => x.lineTo(...P(v))); x.stroke(); x.setLineDash([]); burst.at.forEach((v, i) => { x.fillStyle = i === n - 1 ? '#fff' : '#82ebda'; x.beginPath(); x.arc(...P(v), i === n - 1 ? 5 : 3.6, 0, 7); x.fill(); }); }
    $('labScore').textContent = sc != null ? '반동 잡기 ' + sc + '%' : n ? n + '발' : '반동 기록'; $('labBest').textContent = WEAPONS[w].name + (best[w] != null ? ' · 최고 ' + best[w] + '%' : '');
  };
  $('labOut').onclick = goOut;
  for (const t of ['mousedown', 'mousemove', 'wheel', 'pointerdown']) for (const e of [$('lab'), $('labinfo')]) e.addEventListener(t, ev => ev.stopPropagation());
  addEventListener('keydown', e => { // 게임보다 먼저 받는다
    if (!$('lab').hidden) { e.stopImmediatePropagation(); if (e.code === 'Escape' && cur) $('lab').hidden = true; const sk = { KeyQ: 0, KeyE: 1, KeyC: 2, KeyX: 3 }[e.code]; if (!$('labSk').hidden) { if (sk != null) $('labSk').children[sk].click(); return; } if (guns[(+e.key + 9) % 10] && /^Digit/.test(e.code)) pickGun(guns[(+e.key + 9) % 10]); return; }
    if (e.repeat || !cur || $('menu').open || e.ctrlKey && !keys.has('ControlLeft') || !ACT[e.code]) return; e.preventDefault(); e.stopImmediatePropagation(); ACT[e.code]();
  }, true);
  open();
}

