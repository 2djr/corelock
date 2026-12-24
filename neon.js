// Neon Functions에서 도는 게임 서버: server.js를 이 안에서 켜고, 밖에서 온 요청과 WebSocket을 그대로 이어 준다. 화면은 GitHub Pages가 내려 준다
process.env.PORT = '0'; // 빈 포트 아무거나
const { upgradeWebSocket } = require('@neon/functions'), { server, VER, move } = require('./server'), { WebSocket } = require('ws');
const SITE = 'https://2djr.github.io', PAGE = SITE + '/corelock/';
const up = new Promise(ok => server.listening ? ok() : server.once('listening', ok));
process.on('SIGINT', move); // Neon은 끌 때 SIGINT를 보내고 5초를 준다. 그사이 하던 경기를 저장소에 적는다. SIGTERM을 흉내 내면(emit) Neon이 먼저 꺼 버려서 직접 부른다
// 무료 한도(계산 10시간, 대기 400시간)를 Neon이 무료 요금제에는 보여 주지 않아서, 1분마다 쓴 양을 기록에 남긴다
let cpu = process.cpuUsage(); setInterval(() => { const c = process.cpuUsage(cpu); cpu = process.cpuUsage(); server.getConnections((e, n) => console.log(`사용량: 연결 ${n}, 1분에 CPU ${((c.user + c.system) / 1e6).toFixed(1)}초, 켜진 지 ${(process.uptime() / 60).toFixed(0)}분`)); }, 60000);
// 새 버전이 올라오면 하던 경기를 적고 꺼진다. 다음에 온 연결이 새 서버를 켜고 이어받는다
setInterval(async () => { const v = await fetch(PAGE + 'ver?' + Date.now()).then(r => r.text()).catch(() => ''); if (/^[0-9a-f]{8}$/.test(v) && v !== VER) move(); }, 60000);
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
