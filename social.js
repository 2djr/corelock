// 친구와 클랜. 화면은 한 주소(/api/social)로 할 일(act)을 보내고, 늘 지금 상태 전체를 받아 다시 그린다.
// 로그인 아이디는 절대 내보내지 않는다: 서로를 부를 때는 친구 코드(code)를, 보여 줄 때는 게임 안 이름(nm)을 쓴다.
const crypto = require('crypto');
const MAX_FRIENDS = 100, MAX_SENT = 30, MAX_CLAN = 30, INVITE_MS = 180000;
const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // 헷갈리는 0 O 1 I는 뺀다
const newCode = () => Array.from(crypto.randomBytes(6), b => ABC[b % 32]).join('');
const plain = nm => /^플레이어\s*\d*$/.test(nm); // 저절로 붙은 이름

const TABLES = `CREATE TABLE IF NOT EXISTS clans (no serial PRIMARY KEY, nm text NOT NULL, tag text NOT NULL, lead text NOT NULL, at timestamptz NOT NULL DEFAULT now());
CREATE UNIQUE INDEX IF NOT EXISTS clans_nm ON clans (lower(nm)); CREATE UNIQUE INDEX IF NOT EXISTS clans_tag ON clans (tag);
CREATE TABLE IF NOT EXISTS profiles (id text PRIMARY KEY, code text NOT NULL UNIQUE, nm text NOT NULL, clan integer REFERENCES clans ON DELETE SET NULL, ask integer REFERENCES clans ON DELETE SET NULL, at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS profiles_clan ON profiles (clan); CREATE INDEX IF NOT EXISTS profiles_ask ON profiles (ask);
CREATE TABLE IF NOT EXISTS friends (a text NOT NULL, b text NOT NULL, st smallint NOT NULL DEFAULT 0, PRIMARY KEY (a, b)); CREATE UNIQUE INDEX IF NOT EXISTS friends_pair ON friends (least(a, b), greatest(a, b)); CREATE INDEX IF NOT EXISTS friends_b ON friends (b)`;
// friends: a가 b에게 보낸 요청 한 줄. st 0 기다림, 1 친구, -1 b가 거절함(a는 다시 못 보낸다). 두 사람 사이에는 한 줄만 있다
const socialStore = q => {
  const all = async (sql, v) => (await q(sql, v)).rows, one = async (sql, v) => (await q(sql, v)).rows[0];
  return {
    prof: id => one('SELECT id, code, nm, clan, ask FROM profiles WHERE id = $1', [id]),
    byCode: code => one('SELECT id, code, nm, clan, ask FROM profiles WHERE code = $1', [code]),
    addProf: (id, code, nm) => q('INSERT INTO profiles (id, code, nm) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [id, code, nm]),
    setProf: (id, k, v) => q(`UPDATE profiles SET ${{ nm: 'nm', clan: 'clan', ask: 'ask' }[k]} = $2${k === 'clan' ? ', at = now()' : ''} WHERE id = $1`, [id, v]), // at: 클랜에 들어온 때
    links: id => all('SELECT p.id, p.code, p.nm, f.st, f.a = $1 AS mine FROM friends f JOIN profiles p ON p.id = CASE WHEN f.a = $1 THEN f.b ELSE f.a END WHERE f.a = $1 OR f.b = $1 ORDER BY p.nm, p.code', [id]),
    link: (a, b) => q('INSERT INTO friends (a, b) VALUES ($1, $2) ON CONFLICT DO NOTHING', [a, b]),
    setLink: (a, b, st) => q('UPDATE friends SET st = $3 WHERE a = $1 AND b = $2', [a, b, st]),
    unlink: (a, b) => q('DELETE FROM friends WHERE (a = $1 AND b = $2) OR (a = $2 AND b = $1)', [a, b]),
    clan: no => one('SELECT no, nm, tag, lead FROM clans WHERE no = $1', [no]),
    find: s => all('SELECT c.no, c.nm, c.tag, count(p.id)::int AS n FROM clans c LEFT JOIN profiles p ON p.clan = c.no WHERE strpos(lower(c.nm), $1) > 0 OR strpos(lower(c.tag), $1) > 0 GROUP BY c.no ORDER BY n DESC, c.no LIMIT 30', [s]),
    addClan: async (nm, tag, lead) => (await one('INSERT INTO clans (nm, tag, lead) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING no', [nm, tag, lead]))?.no,
    setLead: (no, id) => q('UPDATE clans SET lead = $2 WHERE no = $1', [no, id]),
    delClan: no => q('DELETE FROM clans WHERE no = $1', [no]), // 남은 신청은 표가 알아서 비운다
    members: no => all('SELECT id, code, nm FROM profiles WHERE clan = $1 ORDER BY at, id', [no]),
    asks: no => all('SELECT id, code, nm FROM profiles WHERE ask = $1 ORDER BY nm, id LIMIT 50', [no]),
  };
};

// live(server.js): all() = 접속한 사람마다 { on 1 접속 2 대기방 3 경기 중, room, pid }, at(room, pid) = 그 사람의 아이디, tag(id, 글) = 이름 앞 표시 바꾸기, poke(id) = 새 소식이 있다고 알리기
function social(store, whois, live, refuse) {
  const invites = new Map(), used = new Map(); // 초대는 3분만 살아 있어 메모리에만 둔다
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
    const row = (o, room) => { const w = here.get(o.id); return { code: o.code, nm: o.nm, on: w ? w.on : 0, ...(room && w && /^p-\d{4}$/.test(w.room) ? { room: w.room } : {}), ...(w && my && w.on > 1 && my.on > 1 && w.room === my.room ? { pid: w.pid } : {}) }; };
    const out = { code: p.code, nm: p.nm, named: !plain(p.nm), msg, clan: null, ask: null,
      friends: links.filter(o => o.st === 1).map(o => row(o, true)), asks: links.filter(o => !o.st && !o.mine).map(o => row(o)), sent: links.filter(o => !o.st && o.mine).map(o => ({ code: o.code, nm: o.nm, pid: row(o).pid })),
      inv: fresh(p.id).map(v => ({ nm: v.nm, room: v.room, at: v.at })) };
    const c = p.clan && await store.clan(p.clan);
    if (c) out.clan = { nm: c.nm, tag: c.tag, lead: c.lead === p.id, max: MAX_CLAN, members: (await store.members(c.no)).map(o => ({ ...row(o), lead: o.id === c.lead, me: o.id === p.id })), asks: c.lead === p.id ? (await store.asks(c.no)).map(o => ({ code: o.code, nm: o.nm })) : [] };
    else if (p.ask) { const a = await store.clan(p.ask); if (a) out.ask = { nm: a.nm, tag: a.tag }; }
    return out;
  }
  const who = async d => await store.byCode(String(d.code || '').trim().toUpperCase()) || no('그 코드를 쓰는 사람이 없습니다. 코드를 다시 확인해 주세요.');
  const lead = async p => { const c = p.clan && await store.clan(p.clan); if (!c || c.lead !== p.id) no('클랜장만 할 수 있습니다.'); return c; };
  const mate = async (p, d) => { const o = await who(d); if (o.clan !== p.clan || o.id === p.id) no('우리 클랜 사람이 아닙니다.'); return o; };
  const pokeClan = async no => { for (const o of await store.members(no)) live.poke(o.id); };
  const join = async (id, c) => { await store.setProf(id, 'clan', c ? c.no : null); live.tag(id, c ? c.tag : ''); };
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
      const w = live.all().get(p.id), o = await who(d); if (!w || !/^p-\d{4}$/.test(w.room)) no('먼저 방을 만들거나 방에 들어가세요.');
      if (!(p.clan && o.clan === p.clan) && !(await store.links(p.id)).some(l => l.id === o.id && l.st === 1)) no('친구나 클랜 사람만 초대할 수 있습니다.');
      if (!live.all().get(o.id)) no(o.nm + ' 님은 지금 접속해 있지 않습니다.');
      const old = fresh(o.id), last = old.find(v => v.from === p.id);
      if (!last || last.room !== w.room || Date.now() - last.at > 15000) { invites.set(o.id, [...old.filter(v => v.from !== p.id), { from: p.id, nm: p.nm, room: w.room, at: Date.now() }].slice(-5)); live.poke(o.id); }
      return o.nm + ' 님을 초대했습니다.';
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
      const act = d.act || ''; if (act === 'find') { await me(id, d.name); return { clans: await store.find(String(d.q || '').trim().toLowerCase().slice(0, 12)) }; }
      if (act && !Object.hasOwn(ACTS, act)) throw refuse(400, '없는 기능입니다.');
      if (!act) return view(await me(id, d.name));
      limit(id); const msg = await inTurn(async () => ACTS[act](await me(id, d.name), d));
      return view(await me(id), msg);
    },
    async tag(id) { const p = await store.prof(id), c = p && p.clan && await store.clan(p.clan); return c ? c.tag : ''; },
  };
}
module.exports = { social, socialStore, TABLES };
