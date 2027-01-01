// Render에서 게임 서버 켜기: 저장소의 코드를 바로 돌리지 않고, Neon과 똑같이 Pages에 올라간 server.json(build-site.js)을 받아 돌린다. 그래야 화면과 서버의 버전이 같다
// 새 버전이 올라오면 돌던 서버가 경기를 넘기고 스스로 꺼지고(neon.js), 여기서 새 버전을 받아 다시 켠다
const fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process'), PAGE = process.env.PAGE || 'https://2djr.github.io/corelock/';
// 옛 계정의 서비스(corelock-6yy7)도 main에 합칠 때마다 이 파일로 켜진다. 같은 저장소의 당번을 빼앗아 진짜 서버가 켜지지 못하므로(2027-01-01), where.js의 주소가 아니면 새 화면으로 보내기만 한다
const ME = process.env.RENDER_EXTERNAL_HOSTNAME, rest = ME && ME !== new URL(require('./where').at.render).hostname;
let child = null, off = false;
async function run() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'corelock-')), drop = () => fs.rmSync(dir, { recursive: true, force: true });
  try {
    const r = await fetch(PAGE + 'server.json?' + Date.now(), { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw Error('server.json ' + r.status);
    for (const [k, v] of Object.entries(await r.json())) { const p = path.join(dir, k); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, v); }
  } catch (e) { console.error('서버를 받지 못함:', e.message); drop(); return setTimeout(run, 3000); }
  child = spawn(process.execPath, ['server.js'], { cwd: dir, stdio: 'inherit', env: { ...process.env, RENDER: '', CORELOCK_HOST: 'render' } });
  child.on('exit', () => { child = null; drop(); if (off) process.exit(0); setTimeout(run, 500); });
}
process.on('SIGTERM', () => { off = true; if (child) child.kill('SIGTERM'); else process.exit(0); }); // Render가 끌 때: 경기를 넘길 틈을 준다
if (rest) require('http').createServer((q, r) => r.writeHead(302, { Location: PAGE }).end()).listen(process.env.PORT || 3000); else run();
