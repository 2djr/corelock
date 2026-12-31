// 계정: 아이디와 비밀번호를 넣으면 들어온다(처음이면 저절로 만들어진다). 코어와 스킨, 산 캐릭터(bag)를 계정에 보관해 어느 기기에서나 이어진다.
// Postgres 주소(DATABASE_URL)가 있어야 켜진다. 없으면 화면은 로그인 없이 예전처럼 돈다.
const crypto = require('crypto'), { promisify } = require('util');
const { social, socialStore, TABLES } = require('./social'), D = require('./daily'), P = require('./prize'), M = require('./match'), S = require('./shop'), { kin } = S, H = require('./handoff'), Q = require('./pass'), W = require('./weekly'), N = require('./den'), F = require('./flag');
const scrypt = promisify(crypto.scrypt), sha = t => crypto.createHash('sha256').update(t).digest('hex');
const refuse = (code, msg) => Object.assign(new Error(msg), { code, msg });
const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

// 전적: 아이디와 캐릭터마다 한 줄. pt 숙련도 점수, g 경기, w 승리, k 킬, d 데스, a 도움, sn 쏜 횟수, hn 맞힌 횟수
const COLS = ['pt', 'g', 'w', 'k', 'd', 'a', 'sn', 'hn'];
const SIDES = 'CREATE TABLE IF NOT EXISTS sides (map text, day integer, bot boolean, atk integer NOT NULL DEFAULT 0, def integer NOT NULL DEFAULT 0, PRIMARY KEY (map, day, bot))'; // 맵 밸런스: 맵, 날(daily.js dayOf), AI가 섞였는지마다 공격과 수비가 이긴 라운드 수
const DUELS = 'CREATE TABLE IF NOT EXISTS duels (win text, lose text, n integer NOT NULL, PRIMARY KEY (win, lose))'; // 라이벌: 누가(win) 누구를(lose) 몇 번 쓰러뜨렸는지
const SORT = { pt: 'pt', w: 'w', kd: 'k::float / greatest(d, 1)', acc: 'hn::float / greatest(sn, 1)' }, MIN_G = 3; // 킬뎃과 명중률 순위는 3경기부터 (한 판만 잘한 사람이 1등이 되지 않게)

function pgStore(url) {
  const { Pool } = require('pg'), pool = new Pool({ connectionString: url, max: 4, connectionTimeoutMillis: 10000 });
  pool.on('error', e => console.error('계정 저장소 연결 끊김:', e.message)); // 쉬던 연결이 끊겨도 게임 서버는 죽지 않는다
  let ready;
  const q = async (sql, v) => {
    ready = ready || pool.query("CREATE TABLE IF NOT EXISTS accounts (id text PRIMARY KEY, pw text NOT NULL, tok text UNIQUE, bag jsonb NOT NULL DEFAULT '{}', at timestamptz NOT NULL DEFAULT now()); CREATE TABLE IF NOT EXISTS stats (id text, ch text, nm text NOT NULL, " + COLS.map(c => c + ' integer NOT NULL DEFAULT 0').join(', ') + ", at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (id, ch)); " + D.TABLE + "; " + P.TABLE + "; " + Q.TABLE + "; " + N.TABLE + "; " + F.TABLE + "; " + P.SEAL + "; " + Q.SEAL + "; " + M.TABLE + "; " + H.TABLE + "; " + SIDES + "; " + DUELS + "; " + W.TABLE + "; " + TABLES);
    try { await ready; } catch (e) { ready = null; throw e; }
    return pool.query(sql, v);
  };
  return {
    ...socialStore(q), ...D.dailyStore(q), ...P.prizeStore(q), ...Q.passStore(q), ...N.denStore(q), ...F.flagStore(q), ...M.rankStore(q), ...H.handStore(q), ...W.weeklyStore(q),
    add: async (id, pw, tok, bag) => (await q('INSERT INTO accounts (id, pw, tok, bag) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING', [id, pw, tok, bag])).rowCount > 0,
    byId: async id => (await q('SELECT id, pw, bag FROM accounts WHERE id = $1', [id])).rows[0],
    byTok: async tok => (await q('SELECT id, bag FROM accounts WHERE tok = $1', [tok])).rows[0],
    setTok: (id, tok) => q('UPDATE accounts SET tok = $2 WHERE id = $1', [id, tok]),
    swapBag: async (id, was, bag) => (await q('UPDATE accounts SET bag = $3 WHERE id = $1 AND bag = $2::jsonb', [id, JSON.stringify(was), bag])).rowCount > 0, // 읽은 뒤에 다른 일이 바꿨으면 바꾸지 않는다
    addStat: r => q(`INSERT INTO stats (id, ch, nm, ${COLS}) VALUES ($1, $2, $3, ${COLS.map((c, i) => '$' + (i + 4))}) ON CONFLICT (id, ch) DO UPDATE SET nm = excluded.nm, at = now(), ${COLS.map(c => `${c} = stats.${c} + excluded.${c}`)}`, [r.id, r.ch, r.nm, ...COLS.map(c => r[c])]),
    addSide: (map, day, bot, a, d) => q('INSERT INTO sides (map, day, bot, atk, def) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (map, day, bot) DO UPDATE SET atk = sides.atk + excluded.atk, def = sides.def + excluded.def', [map, day, bot, a, d]),
    sides: async from => (await q('SELECT map, sum(atk)::int AS atk, sum(def)::int AS def FROM sides WHERE day >= $1 AND NOT bot GROUP BY map', [from])).rows,
    addDuels: rows => q('INSERT INTO duels (win, lose, n) SELECT * FROM unnest($1::text[], $2::text[], $3::int[]) ON CONFLICT (win, lose) DO UPDATE SET n = duels.n + excluded.n', [0, 1, 2].map(i => rows.map(r => r[i]))),
    duels: async ids => (await q('SELECT win, lose, n FROM duels WHERE win = ANY($1) AND lose = ANY($1)', [ids])).rows,
    stats: async id => (await q(`SELECT ch, ${COLS} FROM stats WHERE id = $1`, [id])).rows,
    rank: async (id, ch, by) => (await q(`WITH t AS (SELECT id, (array_agg(nm ORDER BY at DESC))[1] AS nm, ${COLS.map(c => `sum(${c})::int AS ${c}`)} FROM stats WHERE $2 = '' OR ch = $2 GROUP BY id),
      o AS (SELECT *, rank() OVER (ORDER BY ${SORT[by]} DESC)::int AS n FROM t WHERE ${by === 'pt' ? 'true' : by === 'w' ? 'g > 0' : 'g >= ' + MIN_G})
      SELECT n, nm, ${COLS}, id = $1 AS me FROM o WHERE id = $1 OR n <= 50 ORDER BY n, nm LIMIT 100`, [id, ch])).rows,
  };
}

async function hash(pw, salt = crypto.randomBytes(16).toString('hex')) { return salt + ':' + (await scrypt(pw, salt, 32)).toString('hex'); }
async function same(pw, saved) { return crypto.timingSafeEqual(Buffer.from(await hash(pw, saved.split(':')[0])), Buffer.from(saved)); }

// 모양만 다듬는다. 코어와 가진 것(c, own, ch, cs)은 서버가 정하고(accounts의 change), 화면에서는 끼운 것(eq, cd, tt)과 도전 과제에서 센 것(n), 본 업데이트 소식(nw), 획득 화면을 본 상품(wn)만 받는다
// v: 1이면 서버가 코어를 맡은 계정, so: 연습전 보상 [날, 횟수, 마지막 때], fu: 무료 뽑기를 쓴 횟수, tk: 쓴 뽑기권(0번 비트는 튜토리얼 보상을 받은 표시), ds: 오늘의 상점에서 산 것(index.html dealsOf, 화면이 보낸 것은 받지 않는다), my: 나만의 상점에서 연 자물쇠(index.html myShop, 이것도 받지 않는다), 시즌 패스에서 받은 것(pass.js): dr 뽑기 횟수, pk 캐릭터 선택권, tg 뽑기권 { 등급: 장수 }, sp 받은 칸 { 시즌: 비트 }
function cleanBag(b) {
  b = obj(b); const own = {}, ch = {}, eq = {}, no = k => Number.isInteger(k) && k > 0 && k < 1000;
  for (const k of Object.keys(obj(b.own)).slice(0, 2000)) if (/^\d{1,3}[a-z]{1,12}$/.test(k) && !P.HELD.includes(k)) own[k] = 1; // 대회 상품과 시즌 총은 prize.js의 표에만 있다
  for (const k of Object.keys(obj(b.ch)).slice(0, 100)) if (/^[a-z]{1,12}$/.test(k)) ch[k] = 1;
  for (const [w, k] of Object.entries(obj(b.eq)).slice(0, 30)) if (/^[a-z]{1,12}$/.test(w) && no(k) && (own[k + kin(w)] || P.HELD.includes(k + kin(w)))) eq[w] = k; // 받은 사람인지는 withPrizes가 본다
  for (const w in eq) if (w !== kin(w) && eq[w] === eq[kin(w)]) delete eq[w]; // 같은 종류의 두 총에 같은 스킨은 못 끼운다
  const cs = {}, card = k => Number.isInteger(k) && k > 0 && k < 2000 ? k : 1; for (const k of Object.keys(obj(b.cs)).slice(0, 500)) if (/^[ct]\d{1,3}$/.test(k)) cs[k] = 1; // 카드와 칭호
  const n = {}; for (const [k, v] of Object.entries(obj(b.n)).slice(0, 300)) if (/^[a-z][a-z0-9]{0,3}(_[a-z]{1,12})?$/.test(k) && v > 0) n[k] = Math.min(1e9, Math.floor(v)); // 도전 과제에서 센 것
  const cnt = (o, max) => Object.fromEntries(Object.entries(obj(o)).filter(([k, v]) => /^\d$/.test(k) && Number.isInteger(v) && v > 0 && v <= max)), dr = Number.isInteger(b.dr) && b.dr > 0 ? b.dr : 0;
  const got = { c: Math.min(1e7, Math.max(0, Math.floor(+b.c) || 0)), own, ch, eq }; S.takeBack(got); // 없앤 스킨은 코어로 바뀐다
  return { c: Math.min(1e7, got.c), own, ch, eq, cs, n, cd: card(b.cd), tt: card(b.tt), last: typeof b.last === 'string' ? b.last.slice(0, 40) : Number.isFinite(b.last) ? b.last : 0, v: b.v === 1 ? 1 : 0, so: Array.isArray(b.so) ? b.so : [0, 0, 0], fu: Math.min(S.FREE_DRAWS + dr, Math.max(0, Math.floor(+b.fu) || 0)), tk: Number.isInteger(b.tk) ? b.tk : 0, dr, pk: Number.isInteger(b.pk) && b.pk > 0 ? b.pk : 0, tg: cnt(b.tg, 999), sp: cnt(b.sp, 32767), nw: (Array.isArray(b.nw) ? b.nw : []).filter(t => typeof t === 'string').slice(0, 100).map(t => t.slice(0, 40)), wn: [...new Set(Array.isArray(b.wn) ? b.wn : [])].filter(k => typeof k === 'string' && /^\d{1,3}[a-z]{1,12}$/.test(k)).slice(0, 100), ds: Array.isArray(b.ds) ? b.ds.slice(0, 9) : [], my: S.myClean(b.my) };
}
// 화면이 들고 온 것을 받는 때는 두 번뿐이다: 새 아이디에 로그인 전에 모은 것을 옮길 때, 이 업데이트 전에 못 올린 것을 계정에 한 번 올릴 때. 잃는 것이 없고 값어치가 BRING 안에서 늘 때만 받는다
// shortcut: BRING까지는 고친 것인지 알 수 없다. 새 아이디를 만들어 그만큼 얻는 사람이 생기면 로그인 전에 모으는 것도 서버가 센다
const BRING = 3000, SOLO = 20, SOLO_GAP = 120000, SOLO_DAY = 30; // 연습전(?solo=1)은 서버가 볼 수 없어 2분에 한 번, 하루 30번까지만 준다
function bring(b, d) {
  d = cleanBag({ ...obj(d), dr: 0 }); S.earned(d, b); const kept = ['own', 'ch', 'cs'].every(f => Object.keys(b[f]).every(k => d[f][k])); if (!kept || S.worth(d) - S.worth(b) > BRING || !S.fair(d)) return false;
  for (const f of ['c', 'own', 'ch', 'cs', 'fu']) b[f] = d[f]; return true;
}

const TRIES = 10, WAIT = 300000, SIGNUPS = 300; // 한 아이디는 10번 틀리면 5분 쉬고, 새 아이디는 1시간에 300개까지
async function again(f, what) { // 저장소가 잠깐 안 되면 몇 번 다시 한다. 게임은 기다리지 않는다
  for (let n = 1; ; n++) try { return await f(); } catch (e) { if (n > 4) { console.error(what + ' 저장 실패:', e.message); return; } await new Promise(ok => setTimeout(ok, n * 3000)); }
}
function accounts(store, live, clock = Date.now) { // clock: 시즌 패스가 보는 시각(시험에서 시즌을 고정한다)
  const fails = new Map(); let made = 0, hour = 0;
  // 계정마다 열쇠는 하나: 다른 기기에서 로그인하면 먼저 쓰던 기기는 로그아웃되어, 두 기기가 서로의 코어를 덮어쓰지 않는다
  const key = () => crypto.randomBytes(32).toString('hex');
  const creds = d => {
    const id = String(d.id || '').normalize('NFC').trim().toLowerCase(), pw = String(d.pw || '');
    if (!/^[a-z0-9_가-힣]{2,12}$/.test(id)) throw refuse(400, '아이디는 한글, 영어, 숫자로 2~12자입니다.');
    if (pw.length < 6 || pw.length > 72) throw refuse(400, '비밀번호는 6자 이상이어야 합니다.');
    return [id, pw];
  };
  const mine = async tok => { const a = await store.byTok(sha(String(tok || ''))); if (!a) throw refuse(401, '다른 기기에서 로그인했거나 로그인이 끝났습니다.'); return a.id; };
  const isBoss = id => !!live && id === live.boss;
  const whois = async tok => { const a = tok && await store.byTok(sha(String(tok))); return a ? a.id : null; }; // 서버 안에서만 쓴다
  async function gear(id, b) { const st = S.stat(await store.stats(id)); return { own: b.own, ch: b.ch, no: S.lack(b, st), co: b.c }; }
  async function change(id, f, put = store.swapBag) { // 계정의 bag을 바꾸는 단 하나의 길: 읽고, f가 고치고, 그사이 아무도 안 바꿨을 때만 적는다. f가 false를 주면 그대로 둔다. put: 다른 표도 같은 저장에서 함께 바꿀 때(선물)
    for (let n = 0; n < 20; n++) {
      const was = (await store.byId(id)).bag, b = cleanBag(was), off = f(b) === false; if (off && ['own', 'ch'].every(k => Object.keys(b[k]).length === Object.keys(obj(was[k])).length)) return b; // 없앤 스킨과 기본이 된 캐릭터를 돌려준 것은 f가 할 일이 없어도 적는다
      if (await (off ? store.swapBag : put)(id, was, b)) { if (live) try { live.gear(id, await gear(id, b)); } catch (e) { console.error('가진 것 알리기 실패:', e.message); } return b; }
    }
    throw refuse(503, '지금은 처리하지 못했습니다. 잠시 뒤 다시 해 주세요.');
  }
  const take = (id, d) => change(id, b => { if (b.v) return false; if (d) bring(b, d); b.v = 1; }); // 업데이트 뒤 처음 온 계정
  const pay = (id, core) => again(() => change(id, b => { b.c = Math.min(1e7, b.c + core); }), '코어');
  const paid = f => async d => { const r = await f(d); if (r.core) r.c = (await pay(await whois(d.tok), r.core))?.c; return r; }; // 퀘스트와 클랜 과제의 보상
  const pick = ({ c, own, ch, cs, fu, tk, dr, tg, pk, ds, my }) => ({ c, own, ch, cs, fu, tk, dr, tg, pk, ds, my }), full = async (id, b) => pick(P.withPrizes(b, await store.prizesOf(id))); // 화면에 주는 가진 것
  const apis = live ? { ...social(store, whois, live, refuse, { change, full }), ...D.daily(store, whois, live, refuse), ...P.prizes(store, whois, live, refuse) } : {}; // 친구와 클랜, 오늘의 퀘스트, 대회 상품
  Object.assign(apis, Q.pass(store, whois, change, full, refuse, clock), N.den(store, whois, async id => P.withPrizes(cleanBag((await store.byId(id)).bag), await store.prizesOf(id)), refuse), F.flag(store, whois, isBoss, refuse));
  if (live) { apis.social = paid(apis.social); apis.daily = paid(apis.daily); }
  const paper = W.weekly(store, whois, refuse); // 주간 신문
  const season = async r => { await again(() => Q.win(store, r, clock()), '시즌 패스'); await again(async () => { live.won(r.id, await store.prizesOf(r.id)); live.poke(r.id); }, '시즌 보상'); }; // 이긴 경기 하나를 시즌 승리로
  return {
    ...apis, weekly: paper.weekly,
    addWeek: rows => again(() => paper.addWeek(rows), '주간 신문'), // rows: rules.js weekNews()
    async stats(d) { const id = await mine(d.tok); return { rows: await store.stats(id), rk: await store.rankOf(id), boss: isBoss(id) || undefined }; },
    async sides(d) { // 맵마다 공격과 수비가 이긴 라운드 수. 관리자만 본다. from: 이 날부터(YYYY-MM-DD), 없으면 전부
      if (!isBoss(await mine(d.tok))) throw refuse(403, '관리자만 볼 수 있습니다.');
      const t = Date.parse(d.from + 'T00:00:00+09:00'); return { rows: await store.sides(t ? D.dayOf(t) : 0) };
    },
    addSide: r => again(() => store.addSide(r.map, D.dayOf(Date.now()), r.bot, +r.atk, +!r.atk), '맵 기록'), // r: rules.js sideWon()
    async addDuels(rows) { if (rows.length) await again(() => store.addDuels(rows), '상대 전적'); }, // rows: rules.js duels()
    async past(ids) { return Object.fromEntries((await store.duels(ids)).map(r => [r.win + '>' + r.lose, r.n])); }, // 이 사람들끼리의 지난 전적: rules.js s.past
    async rank(d) { // 순위표: 로그인한 사람만 보고, 아이디 대신 게임에서 쓰는 이름을 준다
      const id = await mine(d.tok); if (d.by === 'rr') return { rows: await store.ranks(id) };
      return { rows: await store.rank(id, String(d.ch || ''), Object.hasOwn(SORT, d.by) ? d.by : 'pt') };
    },
    whois,
    async gearOf(id) { return gear(id, cleanBag((await store.byId(id)).bag)); },
    async payWins(by) { for (const id in by) await pay(id, by[id]); }, // by: rules.js payout()
    async shop(d) { // 뽑기, 사기, 선물, 연습전 보상. d: index.html trade()
      const id = await mine(d.tok), st = S.stat(await store.stats(id)); let got = null;
      const b = await change(id, b => {
        if (d.op !== 'solo') return !!(got = S.trade(b, d, st, id));
        const now = Date.now(), day = D.dayOf(now), [on, n, at] = b.so, k = on === day ? n : 0; if (k >= SOLO_DAY || now - at < SOLO_GAP) return false;
        b.so = [day, k + 1, now]; b.c = Math.min(1e7, b.c + (d.q ? SOLO / 2 : SOLO)); got = []; // q: 빠른 모드는 절반
      });
      if (!got) throw refuse(400, '코어가 모자라거나, 이미 받은 것이거나, 값이 바뀌었습니다. 화면을 새로고침해 주세요.');
      if (live && d.op === 'solo' && !d.q) await season({ id, w: 0, pw: 1 }); // 연습전에서 이긴 것도 시즌 승리. 2분에 한 번, 하루 다섯 번까지(pass.js AI_DAY)
      return { got, bag: await full(id, b) };
    },
    async rateOf(id) { return (await store.rankOf(id))?.rt ?? M.START; },
    async record(rows) { for (const r of rows) await again(() => store.addStat(r), '전적'); const won = new Set(); if (live) for (const r of rows.filter(r => (r.w || r.pw) && !won.has(r.id) && won.add(r.id))) await season(r); },
    async addRanked(rows, done) { for (const r of rows) { const rt = await again(() => store.addRank(r.id, r.nm, r.d, r.win), '랭크'); if (rt != null) done(r, rt); } }, // rows: rules.js ranked()
    async enter(d) { // 처음 쓰는 아이디면 그 자리에서 만들고, 있는 아이디면 비밀번호를 확인한다
      const [id, pw] = creds(d), now = Date.now();
      for (const [k, f] of fails) if (now - f.at > WAIT) fails.delete(k);
      const f = fails.get(id) || { n: 0, at: now };
      if (f.n >= TRIES) throw refuse(429, '비밀번호를 여러 번 틀렸습니다. 5분 뒤 다시 해 주세요.');
      f.n++; f.at = now; fails.set(id, f); // 확인하기 전에 세어 한꺼번에 많이 보내도 막힌다
      const tok = key(); let a = await store.byId(id);
      if (!a) {
        if (now - hour > 3600000) { hour = now; made = 0; }
        if (++made > SIGNUPS) throw refuse(429, '지금은 새로 들어오는 사람이 너무 많습니다. 잠시 뒤 다시 해 주세요.');
        const bag = cleanBag({}), mov = cleanBag(d.bag), kept = !bring(bag, mov); bag.v = 1; if (!kept) for (const f of ['eq', 'n', 'cd', 'tt']) bag[f] = mov[f];
        if (await store.add(id, await hash(pw), sha(tok), bag)) { fails.delete(id); return { id, tok, bag: P.withPrizes(bag, []), fresh: true, kept }; }
        a = await store.byId(id); // 같은 순간에 다른 사람이 먼저 만들었다
      }
      if (!await same(pw, a.pw)) throw refuse(401, '이미 있는 아이디인데 비밀번호가 다릅니다. 내 아이디가 아니면 다른 아이디를 쓰세요.');
      fails.delete(id); await store.setTok(id, sha(tok));
      return { id, tok, bag: P.withPrizes(await take(id), await store.prizesOf(id)) };
    },
    async me(d) {
      if (!d.tok) return { on: true };
      const a = await store.byTok(sha(String(d.tok)));
      if (!a) throw refuse(401, '다른 기기에서 로그인했거나 로그인이 끝났습니다.');
      return { on: true, id: a.id, bag: P.withPrizes(await take(a.id, d.bag), await store.prizesOf(a.id)) };
    },
    async save(d) {
      const id = await mine(d.tok), { eq, n, cd, tt, nw, wn } = obj(d.bag); await take(id, d.bag);
      await change(id, b => { Object.assign(b, cleanBag({ ...b, eq, n, cd, tt, nw: nw || b.nw, wn: b.wn.concat(wn || []) })); }); return {};
    },
    async logout(d) { const a = await store.byTok(sha(String(d.tok || ''))); if (a) await store.setTok(a.id, null); return {}; },
  };
}

// POST /api/<이름> 을 받아 JSON으로 답한다
function handler(api) {
  return (req, res) => {
    const reply = (code, o) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
    const name = req.url.split('?')[0].slice(5); let body = '';
    if (req.method !== 'POST') return reply(405, { err: 'POST만 됩니다.' });
    if (!api) return reply(200, { on: false });
    if (!['enter', 'me', 'save', 'logout', 'stats', 'rank', 'sides', 'weekly', 'social', 'daily', 'prize', 'shop', 'pass', 'den', 'flag'].includes(name)) return reply(404, { err: '없는 주소입니다.' });
    req.setEncoding('utf8');
    req.on('data', s => { body += s; if (body.length > 65536) req.destroy(); });
    req.on('end', async () => {
      let d; try { d = obj(JSON.parse(body)); } catch { return reply(400, { err: '잘못된 요청입니다.' }); }
      try { reply(200, await api[name](d)); }
      catch (e) { if (!e.msg) console.error('계정 오류:', e.message); reply(e.msg ? e.code : 503, { err: e.msg || '계정 저장소에 연결하지 못했습니다. 잠시 뒤 다시 해 주세요.' }); }
    });
  };
}
module.exports = { accounts, handler, pgStore, cleanBag };
