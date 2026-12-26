// 비밀 수첩의 물건 그림(public/art/secrets.webp)을 secrets.js의 모형으로 찍는다. 물건을 더하거나 모형을 고친 뒤 다시 돌린다
// 쓰는 법: npm pack으로 받은 three의 build 폴더를 넘긴다. node tools/secretart.js <three/build 폴더>
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright');
const three = process.argv[2], root = path.join(__dirname, '..', 'public');
const page = `<script src="/secrets.js"></script><script type="module">import * as THREE from '/three.module.js';
const D = secretsOf(), C = 240, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(C * 2, C * 2, false);
const out = document.createElement('canvas'); out.width = C * 3; out.height = C * D.ids.length; const x = out.getContext('2d'); x.imageSmoothingQuality = 'high';
D.ids.forEach((id, j) => [0, 1, 2].forEach(i => { const s = new THREE.Scene(), m = D.model(THREE, c => new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: .1 }), [id, i]); s.add(m, new THREE.HemisphereLight('#dff4ff', '#3a4a55', 1.7)); const l = new THREE.DirectionalLight('#fff2d8', 2.6); l.position.set(-3, 6, 5); s.add(l);
  const b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3()), R = b.getSize(new THREE.Vector3()).length() / 2, cam = new THREE.PerspectiveCamera(24, 1, 1, 500), d = R / Math.sin(12 * Math.PI / 180) * .9; cam.position.set(c.x + d * .34, c.y + d * .42, c.z + d * .84); cam.lookAt(c); r.setClearColor(0, 0); r.render(s, cam);
  const X = i * C, Y = j * C, g = x.createRadialGradient(X + C / 2, Y + C * .45, 10, X + C / 2, Y + C / 2, C * .72); g.addColorStop(0, '#2f7285'); g.addColorStop(1, '#0d2e3c'); x.fillStyle = g; x.fillRect(X, Y, C, C); x.drawImage(r.domElement, X, Y, C, C); }));
window.art = out.toDataURL('image/webp', .86);</script>`;
(async () => {
  const srv = http.createServer((q, s) => { const f = q.url; s.setHeader('Content-Type', f === '/' ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8'); s.end(f === '/' ? page : fs.readFileSync(f === '/secrets.js' ? root + f : path.join(three, path.basename(f)))); }).listen(0);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); await p.goto('http://localhost:' + srv.address().port + '/'); await p.waitForFunction('window.art', null, { timeout: 60000 });
  const d = Buffer.from((await p.evaluate('window.art')).split(',')[1], 'base64'); fs.writeFileSync(root + '/art/secrets.webp', d); console.log(d.length); await b.close(); srv.close();
})();
