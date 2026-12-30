// Pages의 server.json으로 도는 게임 서버의 시작점. Neon Functions에서는 밖에서 온 요청과 WebSocket을 안에서 켠 server.js로 이어 주고, Render에서는(render.js가 켠다) server.js가 바로 받는다
// 두 곳이 같은 저장소를 쓰므로 where.js가 정한 한 곳(on)만 경기를 맡는다. 화면은 GitHub Pages가 내려 준다
const { on } = require('./where'), HOST = process.env.CORELOCK_HOST || 'neon', PAGE = process.env.PAGE || 'https://2djr.github.io/corelock/', SITE = new URL(PAGE).origin;
const watch = (ver, bye) => setInterval(async () => { const v = await fetch(PAGE + 'ver?' + Date.now()).then(r => r.text()).catch(() => ''); if (/^[0-9a-f]{8}$/.test(v) && v !== ver) bye(); }, 60000); // 새 버전이 올라왔나
if (HOST === on) {
  process.env.SITE = PAGE; if (HOST === 'neon') process.env.PORT = '0'; // 빈 포트 아무거나
  const { upgradeWebSocket } = require('@neon/functions'), { server, VER, move } = require('./server'), { WebSocket } = require('ws');
  const up = new Promise(ok => server.listening ? ok() : server.once('listening', ok));
  process.on('SIGINT', move); // Neon은 끌 때 SIGINT를 보내고 5초를 준다. 그사이 하던 경기를 저장소에 적는다. SIGTERM을 흉내 내면(emit) Neon이 먼저 꺼 버려서 직접 부른다
  // 무료 한도를 어디에 썼는지 보려고 1분마다 쓴 양을 기록에 남긴다. Neon은 사람이 붙은 시간이 거의 그대로 계산 시간(10시간)으로 세어지는 것으로 보인다(2026-12-30)
  let cpu = process.cpuUsage(); setInterval(() => { const c = process.cpuUsage(cpu); cpu = process.cpuUsage(); server.getConnections((e, n) => console.log(`사용량: 연결 ${n}, 1분에 CPU ${((c.user + c.system) / 1e6).toFixed(1)}초, 메모리 ${(process.memoryUsage.rss() / 1048576).toFixed(0)}MB, 켜진 지 ${(process.uptime() / 60).toFixed(0)}분`)); }, 60000);
  watch(VER, move); // 하던 경기를 적고 꺼진다. 다음에 켜진 서버가 이어받는다
  module.exports = async req => {
    await up; const u = new URL(req.url), at = '127.0.0.1:' + server.address().port + u.pathname + u.search;
    if (req.headers.get('upgrade')?.toLowerCase() === 'websocket') {
      const { socket: out, response } = upgradeWebSocket(req), wait = [], ws = new WebSocket('ws://' + at, { perMessageDeflate: false });
      out.onmessage = e => { if (ws.readyState === 1) ws.send(e.data); else wait.push(e.data); }; ws.on('open', () => { for (const d of wait) ws.send(d); });
      ws.on('message', (d, bin) => { if (out.readyState === 1) out.send(bin ? d : d.toString()); });
      out.onclose = out.onerror = () => ws.terminate(); ws.on('close', () => out.close()).on('error', () => out.close());
      return response;
    }
    if (!u.pathname.startsWith('/api/') && u.pathname !== '/ver') return Response.redirect(PAGE + u.search, 302);
    const r = await fetch('http://' + at, { method: req.method, body: req.method === 'POST' ? await req.text() : undefined });
    return new Response(await r.text(), { status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'text/plain', 'cache-control': 'no-store', 'access-control-allow-origin': SITE } });
  };
} else { // 쉬는 곳: 저장소도 당번(lead)도 건드리지 않는다
  const ver = /const VER = '([0-9a-f]{8})'/.exec(require('fs').readFileSync(require('path').join(__dirname, 'public', 'index.html'), 'utf8'))[1]; console.log('쉬는 서버: 지금은', on); watch(ver, () => process.exit(0));
  if (HOST === 'render') require('http').createServer((req, res) => res.writeHead(302, { Location: PAGE + (/\?.*/.exec(req.url)?.[0] || '') }).end()).listen(process.env.PORT);
  else module.exports = async req => {
    if (req.headers.get('upgrade')?.toLowerCase() !== 'websocket') return Response.redirect(PAGE + new URL(req.url).search, 302);
    const { socket, response } = require('@neon/functions').upgradeWebSocket(req), z = require('zlib'), bye = '{"gone":1}'; // 서버를 옮기기 전에 켜 둔 화면: 새로고침시킨다
    socket.onmessage = () => { socket.onmessage = null; socket.send(new URL(req.url).search.startsWith('?z') ? z.deflateSync(bye + '\n', { finishFlush: z.constants.Z_SYNC_FLUSH }) : bye); };
    return response;
  };
}
