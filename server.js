// 코어록 서버: 게임 화면을 내려 주고, WebSocket으로 방 상태를 주고받는다.
// 실행: npm install && npm start  (http://localhost:3000)
const fs = require('fs'), vm = require('vm'), http = require('http'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const { WebSocketServer } = require('ws');
if (process.env.RENDER) return require('./render'); // Render는 저장소의 이 파일을 켠다. 진짜 게임 서버는 Pages에서 받아 돌린다
const { accounts, handler, pgStore } = require('./accounts'), { pair, START } = require('./match'), { pack: packRoom, unpack, turn } = require('./handoff');
const news = new Map(); // 아이디 -> 친구·클랜 소식 번호. 바뀌면 그 사람의 화면이 새로 받아 간다
const CUP = 'p-602', BOSS = 'asasa6878'; // 대회 방의 코드와, 그 방을 열고 진행할 수 있는 단 하나의 계정
const live = { // 친구와 클랜(social.js)이 지금 누가 어느 방에 있는지 보는 창구
  each(f) { const now = Date.now(); for (const [room, r] of rooms) for (const pid in r.s.pl) { const p = r.s.pl[pid]; if (p.acct && now - p.seen < 10000) f(room, r.s, p, pid); } },
  all() { const m = new Map(); live.each((room, s, p, pid) => { const on = p.t == null && !s.free ? 1 : s.ph === 'lobby' ? 2 : 3; if (!(m.get(p.acct)?.on > on)) m.set(p.acct, { on, room, pid }); }); return m; },
  at(room, pid) { const r = rooms.get(room), p = r && Object.hasOwn(r.s.pl, pid) && r.s.pl[pid]; return p ? p.acct : null; },
  mark(p, c) { p.tg = c ? c.tag : ''; p.cl = c ? c.no : 0; p.tl = c ? c.lv : 0; }, // 이름 앞 표시, 클랜 번호, 표시 색을 정하는 클랜 레벨
  tag(id, c) { live.each((room, s, p) => { if (p.acct === id) live.mark(p, c); }); },
  war(no) { const now = Date.now(); for (const [room, r] of rooms) if (r.s.war && r.s.war.no.includes(no) && now - r.at < (r.s.gid ? 15000 : 300000)) return room; return null; }, // 이 클랜의 열려 있는 클랜전 방
  open(a, b) { // 클랜전 방 열기. 아무도 안 오면 5분 뒤 다시 도전할 수 있다
    if (rooms.size >= 190) return null; let k; do k = 'p-' + crypto.randomInt(1000, 10000); while (rooms.has(k));
    const s = newRoom(); s.free = true; s.war = { no: [a.no, b.no], n: [a.nm, b.nm] }; rooms.set(k, { s, at: Date.now() }); return k;
  },
  raid(no) { const now = Date.now(); for (const [room, r] of rooms) if (r.s.raid?.no === no && now - r.at < 60000) return room; return null; }, // 이 클랜의 열려 있는 보스전 방. 1분 동안 비면 새로 연다
  openRaid(c) {
    if (rooms.size >= 190) return null; let k; do k = 'p-' + crypto.randomInt(1000, 10000); while (rooms.has(k));
    const s = newRoom(); s.free = true; s.raid = { no: c.no, n: c.nm }; rooms.set(k, { s, at: Date.now() }); return k;
  },
  boss: BOSS, grad: () => page.includes('const GRAD_OPEN = true;'), cup() { const c = rooms.get(CUP)?.s.cup; return c ? { c, champ: rules.cupChamp(c) } : null; },
  won(id, ks) { for (const r of rooms.values()) for (const pid in r.s.pl) if (r.s.pl[pid].acct === id) r.s.pl[pid].won = ks; }, // 받은 대회 상품이 바뀌었다
  gear(id, g) { for (const r of rooms.values()) for (const pid in r.s.pl) if (r.s.pl[pid].acct === id) Object.assign(r.s.pl[pid], g); }, // 가진 것이나 코어가 바뀌었다: { own, ch, no, co }
  poke(id) { news.set(id, (news.get(id) || 0) + 1); },
};
const store = process.env.DATABASE_URL ? pgStore(process.env.DATABASE_URL) : null, members = store && accounts(store, live), account = handler(members);

// 벽 모양은 화면 코드(src/maps.js)에 한 번만 적혀 있다. 그 구간을 읽어 규칙에 넘겨 주면 서버가 이동과 사격을 검사하고 봇이 길을 찾는다.
const page = require('./page')();
const GEO = new Function(page.slice(page.indexOf('// MAPS-BEGIN'), page.indexOf('// MAPS-END')) + '; return MAPS;')();
// 규칙은 함수 하나로 감싸서 켠다. vm.createContext로 켜면 규칙이 자기 함수나 값을 부를 때마다 느린 길을 지나 CPU를 몇 배 쓴다. 밖에서 쓰는 이름은 여기 적는다
const PASSED = ['ADMIN_KEY', 'cupChamp', 'daily', 'duels', 'mmRoom', 'newCup', 'newRoom', 'payout', 'prepMs', 'raidOf', 'ranked', 'step', 'tally', 'weekNews'];
const rules = vm.runInThisContext(`(function (o) { ${fs.readFileSync(path.join(__dirname, 'rules.js'), 'utf8')}\nLOCK_PRIZE = STRICT = 1; ZERO_AT = o.zero; HARU_AT = o.haru; SUMBI_AT = o.sumbi; SIMJI_AT = o.simji; GEO = o.geo; return { ${PASSED} }; })`, 'rules.js')({
  zero: Date.parse(require('./prize').END + 'T00:00:00+09:00'), haru: Date.parse('2027-01-05T00:00:00+09:00'), sumbi: Date.parse('2027-01-13T00:00:00+09:00'), simji: Date.parse('2027-01-20T00:00:00+09:00'), geo: GEO });

async function meet(s) { // 라이벌: 이 방 사람들의 지난 상대 전적을 읽는다. 경기가 시작될 때와 경기 중에 누가 들어왔을 때. 끝난 뒤에는 이번 경기가 저장소에 들어가 두 번 세게 되니 읽지 않는다
  if (s.ph === 'lobby' || s.ph === 'over') return; const gid = s.gid, ids = Object.values(s.pl).map(p => p.acct).filter(Boolean); if (ids.length < 2) return;
  try { const past = await members.past(ids); if (s.gid === gid && s.ph !== 'over') s.past = past; } catch (e) { console.error('상대 전적 읽기 실패:', e.message); }
}
const newRoom = () => { const s = rules.newRoom(); s.nid = crypto.randomInt(4000000) * 1000; return s; }; // 번호를 아무 데서나 시작한다: 1부터면 서버가 다시 켜진 뒤 옛 번호를 대는 사람이 남의 자리에 앉는다
const rooms = new Map(); // 방 이름 -> { s: 방 상태, at: 마지막으로 쓴 시각 }
setInterval(() => { for (const [k, r] of rooms) if (Date.now() - r.at > 600000) rooms.delete(k); }, 60000); // 10분간 빈 방은 지움
if (members) setInterval(() => members.settle().catch(e => console.error('대회 상품 저장 실패:', e.message)), 3000);

// 빠른 매칭: 첫 화면(main)에서 찾는 사람(p.mq = 누른 때)을 1초마다 묶어 새 방을 열고, 그 방의 이름(p.go)을 알려 준다. 방 이름은 p-m으로 시작해 네 자리 방 코드로는 못 들어온다
const seekers = () => Object.values(rooms.get('main')?.s.pl || {}).filter(p => p.mq && !p.go && Date.now() - p.seen < 3000);
setInterval(() => {
  if (moving) return; const now = Date.now(), queue = seekers().filter(p => p.dev && (!members || p.acct !== undefined || now - p.mq > 10000)).map(p => ({ p, at: p.mq, n: p.n, dev: p.dev, acct: p.acct || null, rate: p.rate || START })); // 아이디를 확인하는 중이면 잠깐 기다린다
  for (const teams of pair(queue, now)) { if (rooms.size >= 190) return; const k = 'p-m' + crypto.randomBytes(5).toString('hex'); rooms.set(k, { s: rules.mmRoom(newRoom(), teams, now), at: now }); for (const o of teams.flat()) o.p.go = k; }
}, 1000);

const rulesJs = fs.readFileSync(path.join(__dirname, 'rules.js')); // AI와 연습(?solo=1)은 규칙을 브라우저에서 돌린다
// 화면 버전: 화면이 받는 파일이 하나라도 바뀌면 달라진다. 켜 둔 화면은 자기 버전과 다르면 새로고침한다. build-site.js가 만든 화면에는 이미 적혀 있다
const VER = /const VER = '([0-9a-f]{8})'/.exec(page)?.[1] || (h => { const pub = path.join(__dirname, 'public'); for (const f of fs.readdirSync(pub, { recursive: true }).sort()) if (fs.statSync(path.join(pub, f)).isFile()) h.update(f).update(fs.readFileSync(path.join(pub, f))); return h.digest('hex').slice(0, 8); })(crypto.createHash('sha1').update(rulesJs).update(page));
const html = page.replace('__VER__', VER);
// 화면(html), 규칙, 총 모양(relief.js, apex.js), 마무리(forms.js, fin3d.js, finacts.js, apexfin.js), 에이스와 클러치(feat.js), 결승점 느린 화면(lastkill.js), 초월 둘러보기(apexshow.js)와 그림: 한 번 받은 브라우저에는 바뀌지 않았다고만 알려 준다(304)
const pack = (file, b) => ({ body: /\.(js|html)$/.test(file) ? zlib.gzipSync(b) : b, tag: '"' + crypto.createHash('sha1').update(b).digest('hex') + '"' });
const casts = { '/index.html': pack('/index.html', html), '/rules.js': pack('/rules.js', rulesJs) }, castFile = file => casts[file] || (casts[file] = pack(file, fs.readFileSync(path.join(__dirname, 'public', file))));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.webm': 'video/webm' };
const sendCast = (req, res, file) => {
  let f; try { f = castFile(file); } catch { res.statusCode = 404; return res.end(); }
  res.setHeader('ETag', f.tag); res.setHeader('Cache-Control', 'no-cache'); if ((req.headers['if-none-match'] || '').includes(f.tag)) { res.statusCode = 304; return res.end(); }
  res.setHeader('Content-Type', MIME[path.extname(file)]); if (/\.(js|html)$/.test(file)) res.setHeader('Content-Encoding', 'gzip'); res.end(f.body);
};
const SITE = process.env.SITE; // 화면이 다른 곳(GitHub Pages)에 있으면 그 주소(neon.js). 여기서는 계정과 버전만 답하고, 나머지는 화면으로 보낸다
const server = http.createServer((req, res) => {
  const file = req.url.split("?")[0];
  if (SITE) { if (file !== '/ver' && !file.startsWith('/api/')) return res.writeHead(302, { Location: SITE + (/\?.*/.exec(req.url)?.[0] || '') }).end(); res.setHeader('Access-Control-Allow-Origin', new URL(SITE).origin); }
  if (file === '/ver') { res.setHeader('Cache-Control', 'no-store'); return res.end(VER); }
  if (file.startsWith('/api/')) return account(req, res);
  if (/^\/((cards|later|paper|den|vault|feat|lastkill|rally|podium|season[2345]?|story|bios|bonds|news|champfin|champion|classmatch|salt|silk|saltsilkfin|relief|relief16|relief8|hero8|durian|skins16|acts16|skins88|acts88|acts100|classfin|snd16|forms|fin3d|finacts|apex|apexfin|apexkit|apexland|apexshow|hands|twins|moonfall|moonfin|paradox|graduation|graduationmesh|graduationfin|secrets|park|tower|market|isle|well|yard|paradoxfin|reaper|requiem|solar|solarfin|sync|syncfin|zero|zerofin|inverse|inversefin|dusk|duskmesh|duskfin|trident|tridentfin|ordohand|ordohandmesh|ordohandfin)\.js|season[2345]\.css|art\/(gun|yard|fin|form|card|full|thumb|season[2345]?)-[a-z]+(-[a-z]+){0,2}\.webp|art\/([1-9]|1[0-9]|2[0-9]|3[0-9]|4[01])\.webp|art\/secrets\.webp|art\/intro\/[a-z]+\.webp|art\/season[34]-film\.webm|rules\.js)$/.test(file)) return sendCast(req, res, file);
  sendCast(req, res, '/index.html');
});
// 압축: 26명이 1시간이면 1GB를 넘는데, Render가 한 달에 보내 주는 양이 5GB라서. WebSocket에 원래 있는 압축은 Render 앞단이 꺼 버려서 직접 한다
// 연결마다 하나의 압축 흐름(답마다 줄바꿈으로 끝남)이라 앞의 답과 같은 부분은 거의 안 보낸다. 화면이 주소에 ?z를 붙여야 켜진다
new WebSocketServer({ server, maxPayload: 16384 }).on('connection', (ws, req) => {
  ws.ver = /[?&]v=([0-9a-f]{8})/.exec(req.url)?.[1]; first = first || Date.now(); met = true; // 이 화면의 버전
  const z = req.url.startsWith('/?z') && zlib.createDeflate({ level: 9, flush: zlib.constants.Z_SYNC_FLUSH }), reply = s => { if (!z) ws.send(s); else if (!z.destroyed) z.write(s + '\n'); }; // flush: 쓸 때마다 바로 내보낸다. 따로 z.flush를 부르면 압축 일꾼을 두 번 깨운다
  if (z) { z.on('data', b => ws.send(b)).on('error', () => ws.close()); ws.on('close', () => z.destroy()); }
  ws.on('message', async data => {
    try {
      let [room, id, me, evs] = JSON.parse(data);
      const key = String(room || 'main').slice(0, 20);
      me = { ...me, key: undefined }; // 관리자 암호는 받지 않는다. 관리자는 대회 방에 로그인해 들어온 BOSS뿐이다
      if (key === CUP) {
        const tok = String(me.tok || '');
        if (ws.tok !== tok) { ws.boss = false; ws.tok = tok; ws.boss = !!(members && tok) && await members.whois(tok) === BOSS; } // 연결마다 한 번 확인한다. 번호(id)는 남이 흉내 낼 수 있어 믿지 않는다
      }
      const aw = away(key, id); if (aw) return reply(aw);
      if (key === CUP) {
        if (!rooms.has(CUP)) { if (!ws.boss) return reply('{"shut":1}'); const s = newRoom(); s.free = true; s.cup = rules.newCup(Date.now()); rooms.set(CUP, { s }); }
        if (ws.boss) { me = { key: rules.ADMIN_KEY, q: me.q, cv: me.cv, tv: me.tv }; id = ''; }
      }
      if (key.startsWith('p-m') && !rooms.has(key)) return reply('{"gone":1}'); // 끝나서 없어진 매칭 방
      if (!rooms.has(key)) { if (rooms.size >= 200) return ws.close(); rooms.set(key, { s: newRoom() }); rooms.get(key).s.free = key.startsWith('p-'); } // p-로 시작하는 방은 학생끼리 여는 팀 연습방
      const r = rooms.get(key); r.at = Date.now();
      if (ws.r === r && me.q < ws.q) me.q = ws.q; // 화면은 답을 기다리지 않고 보낸다: 이 연결로 이미 보낸 일을 두 번 보내지 않는다
      const was = r.s.ph, gid = r.s.gid, out = rules.step(r.s, id, me || {}, Array.isArray(evs) ? evs.slice(0, 50) : [], r.at);
      if (r.s.side) { if (members) members.addSide(r.s.side); r.s.side = null; }
      ws.r = r; ws.q = out.seq; delete r.s.log; if (r.old || r.wait) gather(r, ws, out);
      if (members) {
        const who = Array.isArray(evs) && evs.findLast(e => e && e.t === 'acct'), p = r.s.pl[out.id];
        const know = async n => { // 누구의 전적과 코어로 쌓을지
          try {
            const a = await members.whois(who.tok); if (p.tok !== who.tok) return; if (key === 'main') p.rate = a ? await members.rateOf(a) : START;
            if (p.acct !== a) { p.won = null; ws.won = ws.co = null; p.own = a ? {} : null; p.no = p.co = p.ch = null; } p.acct = a;
            if (a) { p.won = await members.wonOf(a); Object.assign(p, await members.gearOf(a)); }
            live.mark(p, null); const c = a && await members.clanOf(a); if (c && p.acct === a) live.mark(p, c); if (a) await meet(r.s);
          } catch (e) { console.error('계정 확인 실패:', e.message); if (n < 5) setTimeout(know, n * 2000, n + 1); } // 저장소가 잠깐 안 되면 이긴 코어를 못 받으니 다시 한다
        };
        if (who && p) { p.tok = who.tok; know(1); }
        if (r.s.gid !== gid) meet(r.s);
        if (was !== 'over' && r.s.ph === 'over') { const rows = rules.tally(r.s), w = r.s.war; members.record(rows); members.earn(rows, w && { no: w.no, n: w.n, h: w.h, win: r.s.win }); members.addDaily(rules.daily(r.s)); members.payWins(rules.payout(r.s)); members.addDuels(rules.duels(r.s)); members.addWeek(rules.weekNews(r.s)); const won = rules.raidOf(r.s); if (won) members.addRaid(won);
          members.addRanked(rules.ranked(r.s), (o, rt) => { const p = r.s.pl[o.pid]; if (p && p.acct === o.id) p.rr = [o.d, rt]; }); }
      }
      const mine = r.s.pl[out.id];
      if (key === 'main' && mine) { const e = Array.isArray(evs) && evs.findLast(e => e && e.t === 'seek'); if (e) { mine.mq = e.on ? mine.mq || r.at : 0; mine.go = null; } out.mq = [seekers().length, mine.mq ? Math.floor((r.at - mine.mq) / 1000) : -1]; if (mine.go) out.go = mine.go; } // [찾는 사람 수, 내가 기다린 초]
      if (mine && mine.acct) out.nw = news.get(mine.acct) || 0;
      if (mine && mine.won && ws.won !== String(mine.won)) { out.won = mine.won; ws.won = String(mine.won); } // 연결마다, 받은 상품이 바뀔 때만
      if (mine && mine.co != null && ws.co !== mine.co) out.co = ws.co = mine.co; // 코어도 바뀔 때만
      if (key === CUP && ws.boss) out.boss = 1;
      if (!ws.told) ws.told = out.v = VER; // 연결마다 한 번. 업데이트되면 서버가 새로 켜져 모두 다시 연결한다
      reply(JSON.stringify(out));
    } catch (e) { ws.close(); } // 잘못된 메시지를 보내는 연결은 끊는다
  });
});

// ---- 업데이트: 온라인 경기를 새 서버로 넘긴다(handoff.js). 저장소가 없으면 예전처럼 끊긴다 ----
const born = Date.now(), PULL = 180000, YOUNG = 10000, ME = crypto.randomUUID();
let moving = false, first = 0, pulling = null, mine = !store, met = false; // first: 처음 온 연결의 때, mine: 이 서버가 당번인가(handoff.js의 lead), met: 새로 온 연결이 있었나
function away(key, id) { // 이 서버가 답하면 안 되는 방인가
  if (moving) return '{"mv":1}'; if (!mine) return '{"wait":1}';
  return store && key !== 'main' && id && !rooms.has(key) && Date.now() - first < YOUNG ? '{"wait":1}' : null; // 켜진 직후에 번호를 대며 온 사람: 옛 서버가 방을 적을 때까지 기다린다. 여기서 새 방을 열면 자리를 잃는다
}
async function pull(all) { // 새 서버: 옛 서버가 적어 둔 방을 가져온다. all: 막 당번이 됐을 때는 '!'로 시작하는 대회 방 사본도 본다. 옛 서버가 방을 적고 꺼졌으면 사본은 버린다
  const rows = await store.takeRooms(all);
  for (const { k: name, s } of rows) {
    const k = name.replace('!', ''); if (k !== name && rows.some(r => r.k === k)) continue;
    try { const now = Date.now(); rules.step(unpack(s, now), '', {}, [], now); rooms.set(k, { s: unpack(s, now), at: now, old: true }); console.log('이어받은 방:', k); } // 옛 규칙이 만든 방이 새 규칙에서 도는지 사본으로 먼저 본다
    catch (e) { console.error('방을 이어받지 못함:', k, e.message); }
  }
}
let seen, saved = 0; async function beat() { // 당번을 맡거나 이어 가고, 당번이면 넘어온 방을 가져온다
  try {
    const m = met; met = false; const l = await store.lead(ME, m), t = turn(mine, seen, l); seen = l.at;
    if (t === 'quit') { if (!mine && first) await store.sentBack(); console.log(mine ? '다른 서버가 당번이 됨' : '당번이 이미 있어 꺼짐'); move(); }
    if (t === 'mine') { if (l.took && !mine) await new Promise(ok => setTimeout(ok, 3000)); await pull(!mine); mine = true; } // 앞 당번이 살아 있으면 뺏긴 것을 알고 방을 적을 틈을 준다
    const c = mine && rooms.get(CUP); if (c && Date.now() - saved > 10000) { saved = Date.now(); await store.putRoom('!' + CUP, packRoom(c.s, saved)); } // 서버가 신호 없이 죽어도 대회는 10초 전부터 이어진다
  } catch (e) { console.error('당번 확인 실패:', e.message); if (Date.now() - born > YOUNG) mine = true; } // 저장소가 안 되면 혼자라고 보고 게임은 계속한다
}
if (store) (function again() { if (!moving) pulling = beat().then(() => { setTimeout(again, mine && Date.now() - born > PULL ? 2000 : 700); }); })();
async function move() { // 옛 서버: 사람이 있는 방을 모두 적고, 당번을 내려놓고, 화면이 옮겨 갈 틈을 준 뒤 꺼진다
  if (!store) process.exit(0); if (moving) return; moving = true; const now = Date.now(); await Promise.race([pulling, new Promise(ok => setTimeout(ok, 1000))]);
  const put = async (k, b) => { for (let n = 0; n < 8; n++) try { return await store.putRoom(k, b); } catch (e) { console.error('방을 넘기지 못함:', k, e.message); await new Promise(ok => setTimeout(ok, 1000)); } };
  await Promise.all([...rooms].filter(([k, r]) => k !== 'main' && (r.s.cup || r.s.mm && now - r.at < 60000 || Object.values(r.s.pl).some(p => !p.bot && now - p.seen < 15000))).map(([k, r]) => put(k, packRoom(r.s, now))));
  await store.unlead(ME).catch(() => {}); console.log('새 서버로 넘김'); setTimeout(() => process.exit(0), 1500); // 경기 결과와 전적을 적던 것도 이 사이에 끝난다
}
function gather(r, ws, out) { // 새 서버: 준비 시간이 되면 옛 화면을 새로고침시키고, 다 돌아올 때까지 준비 시간을 멈춰 둔다
  const s = r.s, now = r.at; if (r.old && s.ph === 'prep' && !s.pz) { r.old = false; r.wait = { till: now + 30000, back: new Set() }; }
  const w = r.wait; if (!w) return; if (ws.ver === VER) w.back.add(out.id);
  const late = Object.keys(s.pl).filter(k => !s.pl[k].bot && s.pl[k].t != null && !w.back.has(k));
  if (!late.length || now > w.till || s.ph !== 'prep') { r.wait = null; return; }
  s.end = now + rules.prepMs(s); for (const k of late) s.pl[k].seen = now; out.up = late.length;
}
process.on('SIGTERM', move);
server.listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));
module.exports = { server, VER, move }; // neon.js가 쓴다
