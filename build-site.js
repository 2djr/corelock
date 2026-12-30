// 게임을 두 곳에 나눠 올릴 파일을 _site에 만든다: 화면과 그림은 GitHub Pages, 게임 서버(server.json)는 Render나 Neon Functions가 내려받아 돌린다(where.js)
const fs = require('fs'), path = require('path'), crypto = require('crypto'), where = require('./where'), out = path.join(__dirname, '_site');
fs.rmSync(out, { recursive: true, force: true }); fs.cpSync(path.join(__dirname, 'public'), out, { recursive: true }); fs.writeFileSync(path.join(out, 'index.html'), require('./page')()); // src의 파일을 끼운 화면
const rules = fs.readFileSync(path.join(__dirname, 'rules.js'), 'utf8'), { outputFiles: [js] } = require('esbuild').buildSync({ entryPoints: [path.join(__dirname, 'neon.js')], bundle: true, platform: 'node', target: 'node24', external: ['pg-native'], write: false, logLevel: 'error' });
// 버전: 화면이나 서버 가운데 하나라도 바뀌면 달라진다. 켜 둔 화면은 새로고침하고, 돌던 서버는 새 서버로 넘긴다(neon.js)
const h = crypto.createHash('sha1').update(fs.readFileSync(__filename)).update(rules).update(js.text); for (const f of fs.readdirSync(out, { recursive: true }).sort()) if (fs.statSync(path.join(out, f)).isFile()) h.update(f).update(fs.readFileSync(path.join(out, f)));
const VER = h.digest('hex').slice(0, 8), sum = b => crypto.createHash('sha1').update(b).digest('hex').slice(0, 8);
// 브라우저가 받는 코드는 뜻을 바꾸지 않고 줄인다(설명과 빈칸, 긴 이름). 저장소의 파일과 서버가 읽는 파일은 그대로 둔다
const { transformSync, buildSync } = require('esbuild'), mini = (s, o) => transformSync(s, { minify: true, charset: 'utf8', ...o }).code, raw = fs.readFileSync(path.join(out, 'index.html'), 'utf8').replace('__VER__', VER).replace("'__SRV__'", () => `'${where.at[where.on]}'`); if (!raw.includes(where.at[where.on])) throw Error('화면에 서버 주소를 적지 못했다');
fs.writeFileSync(path.join(out, 'rules.js'), rules); for (const f of fs.readdirSync(out)) if (f.endsWith('.js')) fs.writeFileSync(path.join(out, f), mini(fs.readFileSync(path.join(out, f), 'utf8')));
// three.js도 줄여서 함께 올린다. 남의 서버(jsdelivr)가 막혀도 켜지고, 받는 양이 절반이다
const CDN = `https://cdn.jsdelivr.net/npm/three@${require('./package.json').devDependencies.three}/build/three.module.js`; if (raw.split(CDN).length !== 2) throw Error('index.html과 package.json의 three 버전이 다르다 (함께 바꾸고 npm install)');
buildSync({ stdin: { contents: "export * from 'three'", resolveDir: __dirname }, bundle: true, minify: true, format: 'esm', outfile: path.join(out, 'three.js'), logLevel: 'error' });
const M0 = raw.indexOf('<script type="module">') + 22, M1 = raw.indexOf('</script>', M0), threeUrl = 'three.js?' + sum(fs.readFileSync(path.join(out, 'three.js')));
// 먼저 받아 두기: 코드를 다 읽은 뒤에야 찾는 파일들
// 게임 본문을 따로 캐시한다. 공지나 그림만 바뀌어도 서버 버전은 새 HTML에서 읽는다.
const source = raw.slice(M0, M1).replace(CDN, './' + threeUrl).replace("const VER = '" + VER + "'", "const VER = document.documentElement.dataset.build");
if (!source.includes('const VER = document.documentElement.dataset.build')) throw Error('화면 버전을 분리하지 못했다');
const game = mini(source, { format: 'esm' }), gameUrl = 'game.js?' + sum(game);
fs.writeFileSync(path.join(out, 'game.js'), game);
const early = [threeUrl, gameUrl].map(src => `<link rel="modulepreload" href="${src}">`).join('') + ['7', '8'].map(n => `<link rel="preload" as="image" href="art/${n}.webp" crossorigin>`).join('');
const slim = raw.slice(0, M0 - 1).replace('<html lang="ko">', `<html lang="ko" data-build="${VER}">`).replace('</head>', () => early + '</head>') + ` src="${gameUrl}">` + raw.slice(M1);
if (!slim.includes(`data-build="${VER}"`) || !slim.includes(early) || slim.includes('cdn.jsdelivr.net/npm/three')) throw Error('화면을 줄이지 못했다');
// GitHub Pages는 받은 파일을 10분 동안 다시 묻지 않고 쓰게 한다. 업데이트로 새로고침한 화면에 옛 파일이 섞이지 않게 주소 뒤에 내용의 지문을 붙인다(안 바뀐 파일은 다시 받지 않는다). season${SN}처럼 이름이 정해지지 않은 것은 버전을 붙인다
const page = slim.replace(/(src|href)="([\w${}]+\.(?:js|css))"/g, (_, k, f) => `${k}="${f}?${f.includes('$') ? VER : sum(fs.readFileSync(path.join(out, f)))}"`);
fs.writeFileSync(path.join(out, 'index.html'), page); fs.writeFileSync(path.join(out, 'ver'), VER);
const files = { 'server.js': js.text, 'rules.js': rules, 'public/index.html': raw, 'public/cards.js': fs.readFileSync(path.join(__dirname, 'public', 'cards.js'), 'utf8') };
fs.writeFileSync(path.join(out, 'server.json'), JSON.stringify(files));
// 서버가 이 파일들만으로 켜지는지 본다. 서버가 public의 다른 파일도 읽게 바꾸면 여기서 멈추니 files에 더할 것
const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'site-')); for (const [k, v] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(dir, k)), { recursive: true }); fs.writeFileSync(path.join(dir, k), v); }
require('child_process').execFileSync(process.execPath, ['-e', `require('./server.js')(new Request('http://x/ver')).then(r => r.text()).then(v => process.exit(v === '${VER}' ? 0 : 1))`], { cwd: dir, timeout: 30000, env: { PATH: process.env.PATH, CORELOCK_HOST: where.on, PORT: '0' }, stdio: 'inherit' });
fs.rmSync(dir, { recursive: true }); console.log(VER);
