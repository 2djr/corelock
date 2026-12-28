// 시즌 패스: 시즌 동안 이긴 수(AI를 이긴 것도)만큼 칸이 열리고, 열린 칸을 누르면 보상을 받는다. 보상표는 여기에만 있고 화면은 서버가 준 것을 그린다
// 시즌 1의 승리 수는 순위표(stats의 w 합)에 2026-12-26부터 AI를 이긴 수(sn 0 줄, 순위표에는 안 들어간다)를 더한 것이다. 시즌이 끝날 때까지 pass 표에 옮겨 적고, 끝난 뒤에는 그대로 멈춘다
// 시즌은 한국 시간 0시에 바뀐다. from, end(첫날, 끝난 다음 날)를 바꾸면 화면의 season.js, S2AT, S2의 SEASON, SKINS till, cards.js, news.js도 함께 바꾼다(test.js가 견준다)
// 시즌 2부터는 0승부터 경기마다 1씩 센다. 같은 사람만 되풀이해 이긴 경기(코어를 적게 받는 경기, rules.js winCore)는 빼고, 순위표에는 그대로 남는다
// 받은 칸은 계정의 bag.sp에 { 시즌 번호: 비트 }로 적어, 보상과 표시가 한꺼번에 저장된다. 두 번 받거나 표시만 남는 일이 없다
const P = require('./prize'), S = require('./shop'), D = require('./daily');
const S1 = { sn: 1, end: P.END, R: [ // k: 종류, n: 코어나 횟수, t: 뽑기권의 등급, id: 칭호·배너 번호(cards.js)
  { k: 'core', n: 100 }, { k: 'draw', n: 2 }, { k: 'title', id: 921 }, { k: 'core', n: 200 }, { k: 'pick', and: { k: 'card', id: 311 } }, // pick: 캐릭터 선택권 한 장, and: 같은 칸에서 함께 주는 것
  { k: 'draw', n: 3 }, { k: 'tick', t: 2 }, { k: 'core', n: 300 }, { k: 'title', id: 922 }, { k: 'pick' },
  { k: 'core', n: 400 }, { k: 'draw', n: 5 }, { k: 'card', id: 312 }, { k: 'draw', n: 20 }, { k: 'gun', id: P.ZERO }] }; // 총은 prize.js가 15승이 되는 순간 저절로 준다
// 시즌 2는 캐릭터 제로와 인버스가, 시즌 3은 하루와 다시 흐르는 물결이, 시즌 4는 숨비와 심해왕의 삼지창, 시즌 5는 황제의 왼손까지 게임에 들어 있을 때만 열린다. 없으면 앞 시즌이 끝난 채로 남는다. READY: 열 수 있는 마지막 시즌
const READY = !S.CHARS.includes('zero') || S.SKINS.length < parseInt(P.INVERSE) ? 1 : !S.CHARS.includes('haru') || S.SKINS.length < parseInt(P.DUSK) ? 2 : !S.CHARS.includes('sumbi') || S.SKINS.length < parseInt(P.BREATH) ? 3 : S.SKINS.length < parseInt(P.HANDGUN) ? 4 : 5;
const S2 = { sn: 2, from: P.END, end: '2027-01-06', R: [ // 열 칸
  { k: 'core', n: 100 }, { k: 'draw', n: 2 }, { k: 'title', id: 923 }, { k: 'core', n: 200 }, { k: 'char', id: 'zero' },
  { k: 'draw', n: 10 }, { k: 'tick', t: 2, and: { k: 'title', id: 924 } }, { k: 'draw', n: 20, and: { k: 'card', id: 313 } }, { k: 'pick' }, { k: 'gun', id: P.INVERSE }] };
const S3 = { sn: 3, from: S2.end, end: '2027-01-13', R: [ // 열 칸
  { k: 'core', n: 100 }, { k: 'draw', n: 2 }, { k: 'title', id: 926 }, { k: 'core', n: 200 }, { k: 'char', id: 'haru', and: { k: 'card', id: 314 } },
  { k: 'draw', n: 10 }, { k: 'tick', t: 2, and: { k: 'title', id: 927 } }, { k: 'draw', n: 20, and: { k: 'card', id: 315 } }, { k: 'pick' }, { k: 'gun', id: P.DUSK }] };
const S4 = { sn: 4, from: S3.end, end: '2027-01-20', R: [ // 열 칸
  { k: 'core', n: 100 }, { k: 'draw', n: 2 }, { k: 'title', id: 928 }, { k: 'core', n: 200 }, { k: 'char', id: 'sumbi', and: { k: 'card', id: 316 } },
  { k: 'draw', n: 10 }, { k: 'tick', t: 2, and: { k: 'title', id: 929 } }, { k: 'draw', n: 20, and: { k: 'card', id: 317 } }, { k: 'pick' }, { k: 'gun', id: P.BREATH }] };
const S5 = { sn: 5, from: S4.end, end: '2027-01-27', R: [ // 열 칸. 새 캐릭터가 없어 5승은 캐릭터 선택권
  { k: 'core', n: 100 }, { k: 'draw', n: 2 }, { k: 'title', id: 961 }, { k: 'core', n: 200 }, { k: 'pick', and: { k: 'card', id: 318 } },
  { k: 'draw', n: 10 }, { k: 'tick', t: 2, and: { k: 'title', id: 962 } }, { k: 'draw', n: 20, and: { k: 'card', id: 319 } }, { k: 'pick' }, { k: 'gun', id: P.HANDGUN }] };
const ALL = [S1, S2, S3, S4, S5], day = d => Date.parse(d + 'T00:00:00+09:00'), at = (now, ready = READY) => ALL.findLast(s => s === S1 || s.sn <= ready && now >= day(s.from));
const TABLE = 'CREATE TABLE IF NOT EXISTS pass (id text NOT NULL, sn integer NOT NULL, w integer NOT NULL DEFAULT 0, PRIMARY KEY (id, sn))';
const copy = who => `INSERT INTO pass (id, sn, w) SELECT id, 1, sum(w) FROM ${P.WON} WHERE ${who} AND now() < '${S1.end}T00:00:00+09:00' GROUP BY id HAVING sum(w) > 0 ON CONFLICT (id, sn) DO UPDATE SET w = excluded.w`, SEAL = copy('true'); // SEAL: 서버가 켜질 때 모두 옮겨 적는다
// AI를 이긴 것은 연습전과 방을 합쳐 하루 AI_DAY승까지(재혁 2026-12-26). 그날 센 수는 sn이 -날짜인 줄에 적고, 승리와 한 문장으로 저장해 다시 해도 어긋나지 않는다. 다 찼으면 d가 비어 아무것도 안 적힌다
const AI_DAY = 5, CLAIM = `d AS (INSERT INTO pass (id, sn, w) VALUES ($1, $2, 1) ON CONFLICT (id, sn) DO UPDATE SET w = pass.w + 1 WHERE pass.w < ${AI_DAY} RETURNING id)`;
const passStore = q => ({
  copyPass: id => q(copy('id = $1'), [id]),
  addAi: (id, day) => q(`WITH ${CLAIM} INSERT INTO pass (id, sn, w) SELECT id, sn, 1 FROM d, (VALUES (0), (1)) v(sn) ON CONFLICT (id, sn) DO UPDATE SET w = pass.w + 1`, [id, -day]), // 시즌 1에서 AI를 이긴 것
  addPass: (id, s, ai) => q(`WITH ${ai ? CLAIM : 'd AS (SELECT $1::text AS id WHERE $2::int IS NULL)'}, p AS (INSERT INTO pass (id, sn, w) SELECT id, $3::int, 1 FROM d ON CONFLICT (id, sn) DO UPDATE SET w = pass.w + 1 RETURNING id, w) INSERT INTO prizes (id, k) SELECT id, $4 FROM p WHERE w >= $5 ON CONFLICT DO NOTHING`, [id, ai ? -ai : null, s.sn, s.R.at(-1).id, s.R.length]), // 마지막 칸이 열리는 그 저장에서 시즌 총도 함께 적힌다
  passWins: async (id, sn) => (await q('SELECT w FROM pass WHERE id = $1 AND sn = $2', [id, sn])).rows[0]?.w || 0,
});
const over = (s, now) => !!s.end && now >= day(s.end);
// 이긴 경기 하나(rules.js tally의 줄). pw: 시즌 2부터 세는 승리인지, w가 0이면 AI를 이긴 것
const win = (store, r, now = Date.now(), ready) => { const s = at(now, ready), today = D.dayOf(now); return s === S1 ? r.w ? store.copyPass(r.id) : r.pw && !over(s, now) && store.addAi(r.id, today) : !over(s, now) && r.pw && store.addPass(r.id, s, r.w ? 0 : today); };
function give(bag, r) {
  if (r.k === 'core') bag.c = Math.min(1e7, bag.c + r.n);
  if (r.k === 'draw') bag.dr += r.n;
  if (r.k === 'tick') bag.tg[r.t] = (bag.tg[r.t] || 0) + 1;
  if (r.k === 'title') bag.cs['t' + r.id] = 1;
  if (r.k === 'card') bag.cs['c' + r.id] = 1;
  if (r.k === 'char') bag.ch[r.id] = 1;
  if (r.k === 'pick') bag.pk++;
  if (r.and) give(bag, r.and);
}
// change: accounts.js의 change(계정의 bag을 바꾸는 단 하나의 길), full: bag에 받은 상품을 얹어 화면에 줄 모양으로 만든다
function pass(store, whois, change, full, refuse, clock = Date.now, ready) {
  return {
    async pass(d) { // i가 있으면 그 칸(0부터)의 보상 받기. sn이 있으면 끝난 그 시즌에서 못 받은 것을 본다
      const cur = at(clock(), ready), s = ALL.find(s => s.sn === d.sn && s.sn < cur.sn) || cur, view = (w, bits, more) => ({ w, sn: s.sn, now: cur.sn, over: over(s, clock()), R: s.R.map((r, i) => ({ ...r, got: r.k === 'gun' ? w > i : !!(bits >> i & 1) })), ...more });
      if (!d.tok) return view(0, 0); const id = await whois(d.tok); if (!id) throw refuse(401, '다른 기기에서 로그인했거나 로그인이 끝났습니다.');
      if (!over(s, clock())) await store.copyPass(id); const w = await store.passWins(id, s.sn), i = d.i;
      if (d.sn != null && d.sn !== s.sn) throw refuse(400, '아직 열리지 않았습니다.');
      const old = async b => { for (const s of ALL) { if (s === cur) break; const n = await store.passWins(id, s.sn), left = s.R.filter((r, i) => i < n && r.k !== 'gun' && !((b?.sp?.[s.sn] || 0) >> i & 1)).length; if (left) return { old: left, os: s.sn }; } return { old: 0 }; }; // 끝난 시즌에서 아직 안 받은 칸의 수(가장 앞 시즌부터)
      if (i == null) { const b = (await store.byId(id)).bag; return view(w, b?.sp?.[s.sn] || 0, await old(b)); }
      if (!Number.isInteger(i) || !s.R[i] || s.R[i].k === 'gun' || i >= w) throw refuse(400, '아직 열리지 않았습니다.');
      let ok = false; const b = await change(id, b => { ok = !((b.sp[s.sn] || 0) >> i & 1); if (!ok) return false; b.sp[s.sn] = (b.sp[s.sn] || 0) | 1 << i; give(b, s.R[i]); });
      if (!ok) throw refuse(400, '이미 받았습니다.');
      return view(w, b.sp[s.sn], { ...await old(b), bag: await full(id, b) });
    },
  };
}
module.exports = { pass, passStore, TABLE, SEAL, S1, S2, S3, S4, S5, win, READY };
