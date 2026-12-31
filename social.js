// 친구와 클랜. 화면은 한 주소(/api/social)로 할 일(act)을 보내고, 늘 지금 상태 전체를 받아 다시 그린다.
// 로그인 아이디는 절대 내보내지 않는다: 서로를 부를 때는 친구 코드(code)를, 보여 줄 때는 게임 안 이름(nm)을 쓴다.
const crypto = require('crypto'), S = require('./shop'), { dayOf } = require('./daily');
const MAX_FRIENDS = 100, MAX_SENT = 30, MAX_CLAN = 30, INVITE_MS = 180000;
const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // 헷갈리는 0 O 1 I는 뺀다
const newCode = () => Array.from(crypto.randomBytes(6), b => ABC[b % 32]).join('');
// 클랜 레벨: 경험치 100, 300, 600, 1000 ... 4500에서 오르고 10이 끝. 사람과 겨룬 경기 한 판에 10, 이기면 10 더, 점수가 걸린 클랜전은 참가한 두 클랜에 이기면 100 지면 40
const MAX_LV = 10, need = lv => 50 * lv * (lv - 1), lvOf = xp => { let l = 1; while (l < MAX_LV && xp >= need(l + 1)) l++; return l; };
// 주간 과제: 월요일(한국 시각)마다 새로 센다. k: clan_week에서 더하는 칸, war는 점수가 걸린 클랜전의 수. 이번 주에 한 판이라도 한 사람만 받는다
const GOALS = [{ k: 'w', n: '사람과 겨룬 경기 이기기', to: 10, core: 100 }, { k: 'k', n: '사람과 겨룬 경기에서 킬 하기', to: 100, core: 100 }, { k: 'war', n: '점수가 걸린 클랜전 하기', to: 3, core: 200 }];
const DAY = 86400000, KST = 9 * 3600000, weekOf = t => Math.floor(((t + KST) / DAY + 3) / 7), weekAt = wk => new Date((wk * 7 - 3) * DAY - KST), dayAt = t => new Date(Math.floor((t + KST) / DAY) * DAY - KST);
const DUEL_MS = 600000, PAIR_DAY = 2, MIN_WAR = 2; // 도전은 10분 동안, 같은 두 클랜은 하루 2번까지, 양쪽 모두 2명부터 점수가 걸린다 (짜고 이기는 것을 막는다)
const elo = (a, b, win) => Math.max(1, Math.round(32 * (1 - 1 / (1 + 10 ** ((win ? b - a : a - b) / 400))))); // 이긴 쪽이 얻고 진 쪽이 잃는 점수: 센 클랜을 이기면 많고 약한 클랜을 이기면 적다
const GIVE_DAY = 1, TAKE_DAY = 3, GIVE_G = 10; // 스킨 선물: 하루에 한 번 보내고 세 번까지 받는다. 사람과 겨룬 경기를 10판은 한 계정만 보낸다(새 계정을 만들어 코어를 몰아주지 못하게)
const plain = nm => /^플레이어\s*\d*$/.test(nm); // 저절로 붙은 이름

const TABLES = `CREATE TABLE IF NOT EXISTS clans (no serial PRIMARY KEY, nm text NOT NULL, tag text NOT NULL, lead text NOT NULL, at timestamptz NOT NULL DEFAULT now());
ALTER TABLE clans ADD COLUMN IF NOT EXISTS rt integer NOT NULL DEFAULT 1000, ADD COLUMN IF NOT EXISTS w integer NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS l integer NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS xp integer NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS wars (id serial PRIMARY KEY, a integer NOT NULL, b integer NOT NULL, an text NOT NULL, bn text NOT NULL, win smallint NOT NULL, pts integer NOT NULL, at timestamptz NOT NULL DEFAULT now()); CREATE INDEX IF NOT EXISTS wars_a ON wars (a, at); CREATE INDEX IF NOT EXISTS wars_b ON wars (b, at);
CREATE TABLE IF NOT EXISTS clan_week (clan integer NOT NULL, wk integer NOT NULL, id text NOT NULL, g integer NOT NULL DEFAULT 0, w integer NOT NULL DEFAULT 0, k integer NOT NULL DEFAULT 0, got integer NOT NULL DEFAULT 0, PRIMARY KEY (wk, clan, id)); CREATE INDEX IF NOT EXISTS clan_week_id ON clan_week (wk, id);
CREATE UNIQUE INDEX IF NOT EXISTS clans_nm ON clans (lower(nm)); CREATE UNIQUE INDEX IF NOT EXISTS clans_tag ON clans (tag);
CREATE TABLE IF NOT EXISTS profiles (id text PRIMARY KEY, code text NOT NULL UNIQUE, nm text NOT NULL, clan integer REFERENCES clans ON DELETE SET NULL, ask integer REFERENCES clans ON DELETE SET NULL, at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS profiles_clan ON profiles (clan); CREATE INDEX IF NOT EXISTS profiles_ask ON profiles (ask);
CREATE TABLE IF NOT EXISTS friends (a text NOT NULL, b text NOT NULL, st smallint NOT NULL DEFAULT 0, PRIMARY KEY (a, b)); CREATE UNIQUE INDEX IF NOT EXISTS friends_pair ON friends (least(a, b), greatest(a, b)); CREATE INDEX IF NOT EXISTS friends_b ON friends (b);
CREATE TABLE IF NOT EXISTS gifts (no serial PRIMARY KEY, a text NOT NULL, b text NOT NULL, nm text NOT NULL, k integer NOT NULL, w text NOT NULL, cost integer NOT NULL, day integer NOT NULL, st smallint NOT NULL DEFAULT 0); CREATE INDEX IF NOT EXISTS gifts_a ON gifts (a, day); CREATE INDEX IF NOT EXISTS gifts_b ON gifts (b, st);
CREATE TABLE IF NOT EXISTS raids (id serial PRIMARY KEY, clan integer NOT NULL, n smallint NOT NULL, ms integer NOT NULL, ids text[] NOT NULL, at timestamptz NOT NULL DEFAULT now()); CREATE INDEX IF NOT EXISTS raids_clan ON raids (clan)`;
// friends: a가 b에게 보낸 요청 한 줄. st 0 기다림, 1 친구, -1 b가 거절함(a는 다시 못 보낸다). 두 사람 사이에는 한 줄만 있다
// raids: 클랜 보스전을 깬 한 번에 한 줄. n 사람 수, ms 걸린 시간, ids 함께 깬 사람
// gifts: a가 b에게 산 스킨(번호 k, 무기 w). nm 보낸 사람의 이름, cost 낸 코어, st 0 아직 안 열어 봄, 1 끝남
const socialStore = q => {
  const all = async (sql, v) => (await q(sql, v)).rows, one = async (sql, v) => (await q(sql, v)).rows[0];
  return {
    giftsTo: id => all('SELECT no, a, nm, k, w, cost FROM gifts WHERE b = $1 AND st = 0 ORDER BY no', [id]),
    giftDay: (a, b, day) => one('SELECT count(*) FILTER (WHERE a = $1)::int AS gave, count(*) FILTER (WHERE b = $2)::int AS took FROM gifts WHERE day = $3 AND (a = $1 OR b = $2)', [a, b, day]),
    // 코어를 내는 것과 선물 줄, 스킨을 받는 것과 끝난 표시는 한 문장으로 저장한다. bag이 그사이 바뀌었으면 둘 다 안 바뀐다
    sendGift: async (id, was, bag, g) => (await q('WITH p AS (UPDATE accounts SET bag = $3 WHERE id = $1 AND bag = $2::jsonb RETURNING id) INSERT INTO gifts (a, b, nm, k, w, cost, day) SELECT id, $4, $5, $6::int, $7, $8::int, $9::int FROM p', [id, JSON.stringify(was), bag, g.b, g.nm, g.k, g.w, g.cost, g.day])).rowCount > 0,
    endGift: async (id, was, bag, no) => (await q('WITH p AS (UPDATE accounts SET bag = $3 WHERE id = $1 AND bag = $2::jsonb AND EXISTS (SELECT 1 FROM gifts WHERE no = $4 AND st = 0) RETURNING id) UPDATE gifts SET st = 1 WHERE no = $4 AND st = 0 AND EXISTS (SELECT 1 FROM p)', [id, JSON.stringify(was), bag, no])).rowCount > 0,
    prof: id => one('SELECT id, code, nm, clan, ask FROM profiles WHERE id = $1', [id]),
    byCode: code => one('SELECT id, code, nm, clan, ask FROM profiles WHERE code = $1', [code]),
    addProf: (id, code, nm) => q('INSERT INTO profiles (id, code, nm) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [id, code, nm]),
    setProf: (id, k, v) => q(`UPDATE profiles SET ${{ nm: 'nm', clan: 'clan', ask: 'ask' }[k]} = $2${k === 'clan' ? ', at = now()' : ''} WHERE id = $1`, [id, v]), // at: 클랜에 들어온 때
    links: id => all('SELECT p.id, p.code, p.nm, f.st, f.a = $1 AS mine FROM friends f JOIN profiles p ON p.id = CASE WHEN f.a = $1 THEN f.b ELSE f.a END WHERE f.a = $1 OR f.b = $1 ORDER BY p.nm, p.code', [id]),
    link: (a, b) => q('INSERT INTO friends (a, b) VALUES ($1, $2) ON CONFLICT DO NOTHING', [a, b]),
    setLink: (a, b, st) => q('UPDATE friends SET st = $3 WHERE a = $1 AND b = $2', [a, b, st]),
    unlink: (a, b) => q('DELETE FROM friends WHERE (a = $1 AND b = $2) OR (a = $2 AND b = $1)', [a, b]),
    clan: no => one('SELECT no, nm, tag, lead, rt, w, l, xp, (SELECT count(*)::int + 1 FROM clans o WHERE o.w + o.l > 0 AND o.rt > c.rt) AS rank FROM clans c WHERE no = $1', [no]),
    find: s => all('SELECT c.no, c.nm, c.tag, c.rt, c.w, c.l, c.xp, (SELECT count(*)::int + 1 FROM clans o WHERE o.w + o.l > 0 AND o.rt > c.rt) AS rank, count(p.id)::int AS n FROM clans c LEFT JOIN profiles p ON p.clan = c.no WHERE strpos(lower(c.nm), $1) > 0 OR strpos(lower(c.tag), $1) > 0 GROUP BY c.no ORDER BY (c.w + c.l > 0) DESC, c.rt DESC, n DESC, c.no LIMIT 30', [s]),
    addClan: async (nm, tag, lead) => (await one('INSERT INTO clans (nm, tag, lead) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING no', [nm, tag, lead]))?.no,
    setLead: (no, id) => q('UPDATE clans SET lead = $2 WHERE no = $1', [no, id]),
    addClanPts: (no, rt, w, l, xp) => q('UPDATE clans SET rt = greatest(0, rt + $2), w = w + $3, l = l + $4, xp = xp + $5 WHERE no = $1', [no, rt, w, l, xp]),
    addWeek: (no, wk, id, r) => q('INSERT INTO clan_week (clan, wk, id, g, w, k) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (wk, clan, id) DO UPDATE SET g = clan_week.g + excluded.g, w = clan_week.w + excluded.w, k = clan_week.k + excluded.k', [no, wk, id, r.g, r.w, r.k]),
    week: (no, wk, id) => one('SELECT coalesce(sum(w), 0)::int AS w, coalesce(sum(k), 0)::int AS k, coalesce(sum(g) FILTER (WHERE id = $3), 0)::int AS mine FROM clan_week WHERE clan = $1 AND wk = $2', [no, wk, id]),
    got: async (wk, id) => (await one('SELECT coalesce(bit_or(got), 0)::int AS got FROM clan_week WHERE wk = $1 AND id = $2', [wk, id])).got, // 클랜을 옮겨도 같은 과제는 한 번만 받는다
    take: (no, wk, id, bit) => q('UPDATE clan_week SET got = got | $4 WHERE clan = $1 AND wk = $2 AND id = $3', [no, wk, id, bit]),
    addWar: (a, b, win, pts) => q('INSERT INTO wars (a, b, an, bn, win, pts) VALUES ($1, $2, $3, $4, $5, $6)', [a.no, b.no, a.nm, b.nm, win, pts]),
    warsOf: (no, at) => all('SELECT a, b, an, bn, win, pts, at FROM wars WHERE (a = $1 OR b = $1) AND at >= $2 ORDER BY id DESC LIMIT 200', [no, at]),
    addRaid: (no, n, ms, ids) => q('INSERT INTO raids (clan, n, ms, ids) VALUES ($1, $2, $3, $4)', [no, n, ms, ids]),
    raidTop: () => all('SELECT c.no, c.nm, c.tag, c.xp, count(*)::int AS w, min(r.ms)::int AS ms FROM raids r JOIN clans c ON c.no = r.clan GROUP BY c.no ORDER BY w DESC, ms, c.no LIMIT 100'),
    raidMen: no => all('SELECT p.code, p.nm, count(*)::int AS w FROM raids r CROSS JOIN LATERAL unnest(r.ids) AS u(id) JOIN profiles p ON p.id = u.id WHERE r.clan = $1 AND p.clan = $1 GROUP BY p.code, p.nm ORDER BY w DESC, p.nm, p.code', [no]),
    delClan: no => q('DELETE FROM clans WHERE no = $1', [no]), // 남은 신청은 표가 알아서 비운다
    members: no => all('SELECT id, code, nm FROM profiles WHERE clan = $1 ORDER BY at, id', [no]),
    asks: no => all('SELECT id, code, nm FROM profiles WHERE ask = $1 ORDER BY nm, id LIMIT 50', [no]),
  };
};

// live(server.js): all() = 접속한 사람마다 { on 1 접속 2 대기방 3 경기 중, room, pid }, at(room, pid) = 그 사람의 아이디, tag(id, 클랜) = 이름 앞 표시 바꾸기, war(클랜 번호) = 열려 있는 클랜전 방, open(클랜, 클랜) = 클랜전 방 열기, poke(id) = 새 소식이 있다고 알리기
// bags(accounts.js): change = 계정의 bag을 바꾸는 단 하나의 길, full = 화면에 줄 모양
function social(store, whois, live, refuse, bags) {
  const invites = new Map(), duels = new Map(), used = new Map(); // 초대는 3분만 살아 있어 메모리에만 둔다
  const no = msg => { throw refuse(400, msg); };
  // shortcut: 바꾸는 일은 한 번에 하나씩 한다(정원과 "한 사람 한 클랜"이 어긋나지 않게). 서버를 여러 대로 늘리면 DB 잠금으로 바꾼다
  let line = Promise.resolve(); const inTurn = f => { const r = line.then(f); line = r.catch(() => {}); return r; };
  function limit(id) { // 바꾸는 일은 한 사람이 1분에 40번까지: 코드를 마구 넣어 보거나 요청을 쏟아 내지 못하게
    const now = Date.now(); for (const [k, u] of used) if (now - u.at > 60000) used.delete(k);
    const u = used.get(id) || { n: 0, at: now }; used.set(id, u); if (++u.n > 40) throw refuse(429, '너무 빨리 눌렀습니다. 1분 뒤 다시 해 주세요.');
  }
  async function me(id, nm) {
    let p = await store.prof(id);
    for (let i = 0; !p && i < 5; i++) { await store.addProf(id, newCode(), '플레이어' + crypto.randomInt(1000, 10000)); p = await store.prof(id); }
    nm = String(nm || '').trim().slice(0, 12); // 로그인 아이디와 같은 이름은 친구에게 보여 주지 않는다
    if (nm && nm !== p.nm && !plain(nm) && nm.normalize('NFC').toLowerCase() !== id) { await store.setProf(id, 'nm', nm); p.nm = nm; }
    return p;
  }
  const fresh = id => (invites.get(id) || []).filter(v => Date.now() - v.at < INVITE_MS);
  async function view(p, msg) {
    const links = await store.links(p.id), here = live.all(), my = here.get(p.id);
    const row = (o, room) => { const w = here.get(o.id); return { code: o.code, nm: o.nm, on: w ? w.on : 0, ...(room && w && /^p-\d{3,4}$/.test(w.room) ? { room: w.room } : {}), ...(w && my && w.on > 1 && my.on > 1 && w.room === my.room ? { pid: w.pid } : {}) }; };
    const out = { code: p.code, nm: p.nm, named: !plain(p.nm), msg, clan: null, ask: null,
      friends: links.filter(o => o.st === 1).map(o => row(o, true)), asks: links.filter(o => !o.st && !o.mine).map(o => row(o)), sent: links.filter(o => !o.st && o.mine).map(o => ({ code: o.code, nm: o.nm, pid: row(o).pid })),
      gifts: (await store.giftsTo(p.id)).map(({ no, nm, k, w }) => ({ no, nm, k, w })),
      inv: fresh(p.id).map(v => ({ nm: v.nm, war: v.war, raid: v.raid, room: v.room, at: v.at })) };
    const c = p.clan && await store.clan(p.clan);
    if (c) out.clan = { no: c.no, rt: c.rt, w: c.w, l: c.l, rank: c.w + c.l ? c.rank : 0, xp: c.xp, ...level(c.xp), ...await weekly(c, p.id), room: live.war(c.no), raid: live.raid(c.no), ...await dueling(c, p.id),
      log: (await store.warsOf(c.no, new Date(Date.now() - 30 * DAY))).slice(0, 5).map(o => { const me = o.a === c.no ? 0 : 1; return { nm: me ? o.an : o.bn, win: o.win === me, pts: o.pts, at: +new Date(o.at) }; }), nm: c.nm, tag: c.tag, lead: c.lead === p.id, max: MAX_CLAN, members: (await store.members(c.no)).map(o => ({ ...row(o), lead: o.id === c.lead, me: o.id === p.id })), asks: c.lead === p.id ? (await store.asks(c.no)).map(o => ({ code: o.code, nm: o.nm })) : [] };
    else if (p.ask) { const a = await store.clan(p.ask); if (a) out.ask = { nm: a.nm, tag: a.tag }; }
    return out;
  }
  const level = xp => { const lv = lvOf(xp); return { lv, base: need(lv), next: lv < MAX_LV ? need(lv + 1) : 0 }; };
  async function weekly(c, id) {
    const wk = weekOf(Date.now()), sum = await store.week(c.no, wk, id), got = await store.got(wk, id); sum.war = (await store.warsOf(c.no, weekAt(wk))).filter(o => o.pts).length;
    return { mine: sum.mine > 0, goals: GOALS.map((g, i) => ({ n: g.n, to: g.to, core: g.core, at: Math.min(g.to, sum[g.k]), got: !!(got >> i & 1) })) };
  }
  // 도전장: "도전한 클랜>받은 클랜" -> 보낸 때. 잠깐이면 되니 메모리에만 둔다
  const duelAt = (a, b) => Date.now() - (duels.get(a + '>' + b) || 0) < DUEL_MS;
  async function dueling(c, id) {
    const from = [], to = []; if (c.lead === id) for (const k of duels.keys()) { const [a, b] = k.split('>').map(Number); if ((a === c.no || b === c.no) && duelAt(a, b)) { const o = await store.clan(a === c.no ? b : a); if (o) (a === c.no ? to : from).push({ no: o.no, nm: o.nm, tag: o.tag }); } }
    return { from, to };
  }
  async function battle(a, b) { // 두 클랜장이 뜻을 모았다: 방을 열고 접속한 두 클랜 사람을 모두 부른다
    for (const k of [...duels.keys()]) if (k.split('>').some(n => +n === a.no || +n === b.no)) duels.delete(k);
    const room = live.open(a, b); if (!room) no('지금은 방이 가득 찼습니다. 잠시 뒤 다시 해 주세요.');
    for (const c of [a, b]) for (const o of await store.members(c.no)) { invites.set(o.id, [...fresh(o.id).filter(v => !v.war), { nm: a.nm + ' 대 ' + b.nm, war: 1, room, at: Date.now() }].slice(-5)); live.poke(o.id); }
    return '클랜전 방을 열었습니다. 들어가서 준비하세요.';
  }
  const rival = async (p, d) => { const c = await lead(p), o = Number.isInteger(d.no) && await store.clan(d.no); if (!o) no('없어진 클랜입니다.'); if (o.no === c.no) no('우리 클랜입니다.'); return [c, o]; };
  const who = async d => await store.byCode(String(d.code || '').trim().toUpperCase()) || no('그 코드를 쓰는 사람이 없습니다. 코드를 다시 확인해 주세요.');
  const lead = async p => { const c = p.clan && await store.clan(p.clan); if (!c || c.lead !== p.id) no('클랜장만 할 수 있습니다.'); return c; };
  const mate = async (p, d) => { const o = await who(d); if (o.clan !== p.clan || o.id === p.id) no('우리 클랜 사람이 아닙니다.'); return o; };
  const pokeClan = async no => { for (const o of await store.members(no)) live.poke(o.id); };
  const join = async (id, c) => { await store.setProf(id, 'clan', c ? c.no : null); live.tag(id, c ? { no: c.no, tag: c.tag, lv: lvOf(c.xp || 0) } : null); };
  const ACTS = {
    async ask(p, d) { // 친구 요청: 코드로, 또는 같은 방에 있는 사람(pid)에게
      let o; if (d.pid != null) { const w = live.all().get(p.id), id = w && w.room && live.at(w.room, String(d.pid)); if (!id) no('지금은 친구로 추가할 수 없는 사람입니다.'); o = await me(id); } else o = await who(d);
      if (o.id === p.id) no('내 코드입니다. 친구의 코드를 넣어 주세요.');
      const links = await store.links(p.id), l = links.find(l => l.id === o.id);
      if (l?.st === 1) no(o.nm + ' 님과는 이미 친구입니다.');
      if (l?.mine) no(l.st ? '이 사람에게는 요청을 보낼 수 없습니다.' : o.nm + ' 님이 아직 답하지 않았습니다.');
      if (l) return accept(p, o); // 상대가 먼저 보냈으면 바로 친구가 된다
      if (links.filter(l => l.mine && !l.st).length >= MAX_SENT) no('답을 기다리는 요청이 너무 많습니다.');
      await store.link(p.id, o.id); live.poke(o.id); return (d.pid != null ? '' : o.nm + ' 님에게 ') + '친구 요청을 보냈습니다.';
    },
    async yes(p, d) { const o = await who(d); if (!(await store.links(p.id)).some(l => l.id === o.id && !l.mine && !l.st)) no('요청이 없어졌습니다.'); return accept(p, o); },
    async no(p, d) { const o = await who(d), l = (await store.links(p.id)).find(l => l.id === o.id && !l.mine && !l.st); if (l) await store.setLink(o.id, p.id, -1); live.poke(o.id); },
    async del(p, d) { const o = await who(d), l = (await store.links(p.id)).find(l => l.id === o.id); if (!l || l.st < 0) return; await store.unlink(p.id, o.id); live.poke(o.id); }, // 친구 끊기, 보낸 요청 거두기
    async make(p, d) {
      const nm = String(d.nm || '').normalize('NFC').trim().replace(/ +/g, ' '), tag = String(d.tag || '').normalize('NFC').trim().toUpperCase();
      if (p.clan) no('이미 클랜에 들어 있습니다.');
      if (!/^[가-힣A-Za-z0-9 ]{2,12}$/.test(nm)) no('클랜 이름은 한글, 영어, 숫자로 2~12자입니다.');
      if (!/^[가-힣A-Z0-9]{2,4}$/.test(tag)) no('클랜 표시는 한글, 영어, 숫자로 2~4자입니다.');
      const n = await store.addClan(nm, tag, p.id); if (!n) no('이미 있는 클랜 이름이나 표시입니다.');
      await store.setProf(p.id, 'ask', null); await join(p.id, { no: n, tag }); return nm + ' 클랜을 만들었습니다.';
    },
    async join(p, d) { // 가입 신청은 한 번에 한 곳. 다른 곳에 신청하면 옮겨 간다
      if (p.clan) no('이미 클랜에 들어 있습니다.');
      const c = Number.isInteger(d.no) && await store.clan(d.no); if (!c) no('없어진 클랜입니다.');
      if ((await store.members(c.no)).length >= MAX_CLAN) no('자리가 없는 클랜입니다.');
      await store.setProf(p.id, 'ask', c.no); live.poke(c.lead); return c.nm + ' 클랜에 가입을 신청했습니다. 클랜장이 받아 주면 들어갑니다.';
    },
    async unjoin(p) { await store.setProf(p.id, 'ask', null); },
    async take(p, d) {
      const c = await lead(p), o = await who(d); if (o.clan || o.ask !== c.no) no('신청이 없어졌습니다.');
      if ((await store.members(c.no)).length >= MAX_CLAN) no(`클랜은 ${MAX_CLAN}명까지입니다.`);
      await store.setProf(o.id, 'ask', null); await join(o.id, c); await pokeClan(c.no); return o.nm + ' 님이 클랜에 들어왔습니다.';
    },
    async pass(p, d) { const c = await lead(p), o = await who(d); if (o.ask === c.no) { await store.setProf(o.id, 'ask', null); live.poke(o.id); } },
    async kick(p, d) { const c = await lead(p), o = await mate(p, d); await join(o.id, null); live.poke(o.id); await pokeClan(c.no); return o.nm + ' 님을 내보냈습니다.'; },
    async lead(p, d) { const c = await lead(p), o = await mate(p, d); await store.setLead(c.no, o.id); await pokeClan(c.no); return o.nm + ' 님이 클랜장이 되었습니다.'; },
    async leave(p) { // 클랜장이 나가면 가장 먼저 들어온 사람이 잇고, 아무도 없으면 클랜이 없어진다
      const c = p.clan && await store.clan(p.clan); if (!c) return;
      const rest = (await store.members(c.no)).filter(o => o.id !== p.id);
      if (rest.length && c.lead === p.id) await store.setLead(c.no, rest[0].id);
      await join(p.id, null); if (rest.length) await pokeClan(c.no); else await store.delClan(c.no);
      return c.nm + ' 클랜에서 나왔습니다.';
    },
    async invite(p, d) { // 내가 있는 대기방으로 친구나 클랜 사람을 부른다
      const w = live.all().get(p.id), o = await who(d); if (!w || !/^p-\d{3,4}$/.test(w.room)) no('먼저 방을 만들거나 방에 들어가세요.');
      if (!(p.clan && o.clan === p.clan) && !(await store.links(p.id)).some(l => l.id === o.id && l.st === 1)) no('친구나 클랜 사람만 초대할 수 있습니다.');
      if (!live.all().get(o.id)) no(o.nm + ' 님은 지금 접속해 있지 않습니다.');
      const old = fresh(o.id), last = old.find(v => v.from === p.id);
      if (!last || last.room !== w.room || Date.now() - last.at > 15000) { invites.set(o.id, [...old.filter(v => v.from !== p.id), { from: p.id, nm: p.nm, room: w.room, at: Date.now() }].slice(-5)); live.poke(o.id); }
      return o.nm + ' 님을 초대했습니다.';
    },
    async duel(p, d) { // 클랜전 도전: 상대 클랜장이 접속해 있어야 보낸다. 서로 도전하면 바로 열린다
      const [c, o] = await rival(p, d); if (live.war(c.no)) no('이미 열린 클랜전이 있습니다.'); if (live.war(o.no)) no(o.nm + ' 클랜은 지금 다른 클랜전을 하고 있습니다.');
      if (duelAt(o.no, c.no)) return battle(o, c); if (!live.all().has(o.lead)) no(o.nm + ' 클랜장이 접속해 있지 않습니다.');
      duels.set(c.no + '>' + o.no, Date.now()); live.poke(o.lead); return o.nm + ' 클랜에 도전했습니다. 클랜장이 받으면 방이 열립니다.';
    },
    async fight(p, d) { const [c, o] = await rival(p, d); if (!duelAt(o.no, c.no)) no('도전이 없어졌습니다.'); if (live.war(c.no) || live.war(o.no)) no('이미 다른 클랜전이 열렸습니다.'); return battle(o, c); },
    async flee(p, d) { const [c, o] = await rival(p, d); duels.delete(o.no + '>' + c.no); duels.delete(c.no + '>' + o.no); live.poke(o.lead); }, // 거절하거나 거두기
    async raid(p) { // 클랜 보스전: 클랜 사람이면 누구나 연다. 이미 열려 있으면 그 방으로 간다
      const c = p.clan && await store.clan(p.clan); if (!c) no('클랜에 들어 있어야 합니다.'); const old = live.raid(c.no); if (old) return { go: old };
      const room = live.openRaid(c); if (!room) no('지금은 방이 가득 찼습니다. 잠시 뒤 다시 해 주세요.');
      for (const o of await store.members(c.no)) if (o.id !== p.id) { invites.set(o.id, [...fresh(o.id).filter(v => !v.raid), { nm: p.nm, raid: 1, room, at: Date.now() }].slice(-5)); live.poke(o.id); }
      return { go: room };
    },
    async claim(p, d) { // 주간 과제 보상. 코어는 accounts.js의 paid가 더한다
      const c = p.clan && await store.clan(p.clan); if (!c) no('클랜에 들어 있어야 합니다.'); const w = await weekly(c, p.id), g = Number.isInteger(d.i) && w.goals[d.i]; if (!g || g.at < g.to) no('아직 다 채우지 못했습니다.');
      if (!w.mine) no('이번 주에 사람과 겨룬 경기를 한 판은 해야 받을 수 있습니다.'); if (g.got) no('이미 받았습니다.');
      await store.take(c.no, weekOf(Date.now()), p.id, 1 << d.i); return { msg: `주간 과제 보상으로 코어 ${g.core}을 받았습니다.`, core: g.core };
    },
    async give(p, d) { // 스킨 선물: 코어를 내고 사서 보낸다. 가진 스킨을 넘기는 것은 아니다. 받는 사람이 열어 볼 때 그 사람 것이 된다
      const o = await who(d), cost = S.skinCost(d.k, d.w), day = dayOf(Date.now()); if (!cost) no('선물할 수 없는 스킨입니다.');
      if (!(await store.links(p.id)).some(l => l.id === o.id && l.st === 1)) no('친구에게만 선물할 수 있습니다.');
      const played = (await store.stats(p.id)).reduce((n, r) => n + r.g, 0); if (played < GIVE_G) no(`선물은 사람과 겨룬 경기를 ${GIVE_G}판 한 뒤부터 보낼 수 있습니다. 지금 ${played}판 했습니다.`);
      if ((await store.byId(o.id)).bag?.own?.[d.k + d.w]) no(o.nm + ' 님이 이미 가진 스킨입니다.');
      if ((await store.giftsTo(o.id)).some(g => g.k === d.k && g.w === d.w)) no(o.nm + ' 님에게 같은 선물이 이미 가 있습니다.');
      const n = await store.giftDay(p.id, o.id, day); if (n.gave >= GIVE_DAY) no('선물은 하루에 한 번 보낼 수 있습니다. 내일 다시 보내 주세요.'); if (n.took >= TAKE_DAY) no(o.nm + ' 님은 오늘 선물을 많이 받았습니다. 내일 다시 보내 주세요.');
      let ok; const b = await bags.change(p.id, b => { ok = b.c >= cost; if (!ok) return false; b.c -= cost; }, (id, was, b) => store.sendGift(id, was, b, { b: o.id, nm: p.nm, k: d.k, w: d.w, cost, day }));
      if (!ok) no('코어가 모자랍니다.'); live.poke(o.id); return { msg: `${o.nm} 님에게 ${S.SKINS[d.k - 1].n} 스킨을 선물했습니다.`, bag: await bags.full(p.id, b) };
    },
    async open(p, d) { // 받은 선물 열기. 그사이 같은 스킨을 얻었으면 보낸 사람에게 코어를 돌려준다
      const g = (await store.giftsTo(p.id)).find(g => g.no === d.no); if (!g) no('이미 열어 본 선물입니다.');
      const end = (id, was, b) => store.endGift(id, was, b, g.no); let ok; const b = await bags.change(p.id, b => { ok = !b.own[g.k + g.w]; if (!ok) return false; b.own[g.k + g.w] = 1; }, end);
      if (ok) return { got: [{ k: g.k, w: g.w }], bag: await bags.full(p.id, b) };
      await bags.change(g.a, b => { b.c = Math.min(1e7, b.c + g.cost); }, end); return `이미 가진 ${S.SKINS[g.k - 1].n} 스킨이라 ${g.nm} 님에게 코어를 돌려주었습니다.`;
    },
    async seen(p) { invites.delete(p.id); },
  };
  async function accept(p, o) {
    for (const x of [p, o]) if ((await store.links(x.id)).filter(l => l.st === 1).length >= MAX_FRIENDS) no(x.nm + ` 님의 친구가 ${MAX_FRIENDS}명이라 더 늘릴 수 없습니다.`);
    await store.setLink(o.id, p.id, 1); live.poke(o.id); return o.nm + ' 님과 친구가 되었습니다.';
  }
  setInterval(() => { for (const id of invites.keys()) if (!fresh(id).length) invites.delete(id); }, 60000).unref();
  return {
    async social(d) {
      const id = await whois(d.tok); if (!id) throw refuse(401, '다른 기기에서 로그인했거나 로그인이 끝났습니다.');
      const act = d.act || ''; if (act === 'find') { await me(id, d.name); return { clans: (await store.find(String(d.q || '').trim().toLowerCase().slice(0, 12))).map(o => ({ no: o.no, nm: o.nm, tag: o.tag, n: o.n, rt: o.rt, w: o.w, l: o.l, rank: o.rank, lv: lvOf(o.xp) })) }; }
      if (act === 'raids') { const p = await me(id, d.name); return { raids: (await store.raidTop()).map(o => ({ no: o.no, nm: o.nm, tag: o.tag, w: o.w, ms: o.ms, lv: lvOf(o.xp) })), men: p.clan ? await store.raidMen(p.clan) : [] }; }
      if (act && !Object.hasOwn(ACTS, act)) throw refuse(400, '없는 기능입니다.');
      if (!act) return view(await me(id, d.name));
      limit(id); const msg = await inTurn(async () => ACTS[act](await me(id, d.name), d));
      const { msg: say, ...more } = Object(msg) === msg ? msg : { msg }; return { ...await view(await me(id), say), ...more };
    },
    addRaid: async r => { try { await store.addRaid(r.no, r.n, r.ms, r.ids); for (const o of await store.members(r.no)) live.poke(o.id); } catch (e) { console.error('보스전 기록 저장 실패:', e.message); } },
    async clanOf(id) { const p = await store.prof(id), c = p && p.clan && await store.clan(p.clan); return c ? { no: c.no, tag: c.tag, lv: lvOf(c.xp) } : null; },
    // 끝난 경기: 클랜 사람이 한 것을 주간 과제와 경험치에 더하고, 클랜전이면 점수를 옮긴다. war: { no, n, h: 시작할 때 양쪽의 사람 수, win } 또는 없음
    earn: (rows, war) => inTurn(async () => {
      const mine = new Map(), xp = new Map(), wk = weekOf(Date.now()), up = new Set();
      for (const r of rows) if (r.g) { const o = mine.get(r.id) || { g: 1, w: 0, k: 0 }; o.w = Math.max(o.w, r.w); o.k += r.k + (r.ak || 0); mine.set(r.id, o); }
      for (const [id, o] of mine) { const p = await store.prof(id); if (!p || !p.clan) continue; await store.addWeek(p.clan, wk, id, o); xp.set(p.clan, (xp.get(p.clan) || 0) + 10 + 10 * o.w); }
      const [a, b] = war && war.h && Math.min(...war.h) >= MIN_WAR ? [await store.clan(war.no[0]), await store.clan(war.no[1])] : [];
      if (a && b) {
        const today = (await store.warsOf(a.no, dayAt(Date.now()))).filter(o => o.pts && (o.a === b.no || o.b === b.no)).length, pts = today < PAIR_DAY ? elo(a.rt, b.rt, war.win === 0) : 0;
        await store.addWar(a, b, war.win, pts);
        if (pts) for (const [c, win] of [[a, war.win === 0], [b, war.win === 1]]) { await store.addClanPts(c.no, win ? pts : -pts, win ? 1 : 0, win ? 0 : 1, 0); xp.set(c.no, (xp.get(c.no) || 0) + (win ? 100 : 40)); }
        up.add(a.no).add(b.no);
      }
      for (const [c, n] of xp) { await store.addClanPts(c, 0, 0, 0, n); up.add(c); }
      for (const n of up) { const c = await store.clan(n); if (c) for (const o of await store.members(n)) { live.tag(o.id, { no: n, tag: c.tag, lv: lvOf(c.xp) }); live.poke(o.id); } }
    }).catch(e => console.error('클랜 기록 저장 실패:', e.message)),
  };
}
module.exports = { social, socialStore, TABLES, weekOf, weekAt };
