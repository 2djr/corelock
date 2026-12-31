// ---- 3D 기본 (크롬북용: 해상도 1배, 그림자는 맵을 만들 때 한 번만 계산해 두고 계속 쓴다) ----
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch {} return null; };
const OPT = Object.assign({ sens: 1, vol: 1, gun: 1, step: 1, skill: 1, info: 1, skin: 1, bgm: 1, shape: 'cross', col: '#ffffff', size: 9, thick: 2, gap: 0, line: 1, alpha: 1 }, store('opt'));
OPT.dot ??= Math.max(2, Math.round(OPT.size / 3)); // 점 크기를 따로 두기 전에는 크기의 1/3이었다
delete OPT.gfx; // 이전 브라우저 설정이 현재 렌더링에 영향을 주지 않도록 한다.
const GFX = 'sharp';
const classic = () => GFX === 'sharp';
// 크롬북은 해상도를 유지하면서 멀티샘플 버퍼와 합성 비용을 줄인다.
const chromebook = /CrOS/i.test(navigator.userAgent) || navigator.userAgentData?.platform === 'Chrome OS';
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: !chromebook, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.localClippingEnabled = true; renderer.toneMapping = THREE.NoToneMapping; renderer.toneMappingExposure = 1.02; // 영화 같은 색 보정: 밝은 곳이 하얗게 날아가지 않는다
renderer.shadowMap.enabled = false; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.type = THREE.PCFSoftShadowMap; // 그림자 가장자리를 부드럽게
const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#c9d6e6', 900, 3200);
const camera = new THREE.PerspectiveCamera(75, 1, 2, 14000);
const hazeM = new THREE.Mesh(new THREE.SphereGeometry(7900, 16, 10), new THREE.MeshBasicMaterial({ side: THREE.BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false, toneMapped: false })); hazeM.renderOrder = 1001; hazeM.visible = false; scene.add(hazeM); // 정전과 날씨가 하늘을 덮는 막. 그때만 그린다
scene.add(camera, new THREE.HemisphereLight('#bddfff', '#b4a69b', 1.58)); // 하늘빛과 땅에서 되비치는 빛
const sun = new THREE.DirectionalLight('#ffebc9', 3.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0015; scene.add(sun, sun.target);
{ // 하늘: 위는 파랗고 지평선은 뿌옇게, 그 사이에 구름
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#2f6cc0'); g.addColorStop(0.42, '#8fb9e6'); g.addColorStop(0.5, '#c9d6e6'); g.addColorStop(1, '#c9d6e6'); x.fillStyle = g; x.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 46; i++) { // 구름: 흰 타원 여러 개를 겹친다 (위치는 늘 같다)
    const cx = (i * 197) % 1024, cy = 40 + (i * 53) % 70, n = 4 + i % 4;
    for (let k = 0; k < n; k++) { const rx = 26 + (i * 7 + k * 13) % 30, ex = cx + k * 22 - n * 11, ey = cy + (k % 2) * 5; const rg = x.createRadialGradient(ex, ey, 0, ex, ey, rx); rg.addColorStop(0, 'rgba(255,255,255,.75)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.save(); x.translate(ex, ey); x.scale(1, 0.45); x.translate(-ex, -ey); x.fillRect(ex - rx, ey - rx, rx * 2, rx * 2); x.restore(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(8000, 32, 16),
    new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,fog:false,depthWrite:false,toneMapped:false}));
  sky.renderOrder = 1000;
  scene.add(sky);
  camera.userData.sky = sky;
  // 낮음에서는 사용하지 않는 반사 환경맵을 만들지 않는다.
  var getSkyEnv = () => {
    const e = t.clone(), generator = new THREE.PMREMGenerator(renderer);
    e.mapping = THREE.EquirectangularReflectionMapping;
    const env = generator.fromEquirectangular(e).texture;
    generator.dispose();
    e.dispose();
    getSkyEnv = () => env;
    return env;
  }; // 금속과 유리에 비치는 하늘 (높음에서만 씀)
}
// 벽과 바닥의 무늬는 그림 파일 없이 여기서 그린다
const TEX = {};
const imageLoader=new THREE.TextureLoader();
// 큰 그림의 압축을 푸는 일은 다른 줄(createImageBitmap)에 맡겨 화면이 멈추지 않게 한다. 그래픽 카드에 올린 뒤에는 원래 그림으로 돌려놓는다(블록 세상이 다시 읽고, 화면을 잃었다 되찾을 때 다시 올린다)
imageLoader.load=imageLoader.load; // 맵 바탕 그림은 캔버스에도 그리니 원래 방식으로 받는다
if(window.createImageBitmap)THREE.TextureLoader.prototype.load=function(url,ok,_,bad){
  const t=new THREE.Texture(),img=new Image();img.onerror=()=>bad?.();
  img.onload=async()=>{
    try{const m=await createImageBitmap(await(await fetch(url,{cache:'force-cache'})).blob(),{imageOrientation:t.flipY?'flipY':'none',premultiplyAlpha:'none',colorSpaceConversion:'none'});t.image=m;t.onUpdate=()=>{t.onUpdate=null;t.image=img;m.close();};}catch{t.image=img;}
    t.needsUpdate=true;ok?.(t);
  };
  img.src=url;return t;
};
const [atlas,skyArt]=await Promise.all(['art/7.webp','art/8.webp'].map(url=>imageLoader.loadAsync(url).catch(()=>null)));
if(skyArt){
  skyArt.colorSpace=THREE.SRGBColorSpace;skyArt.wrapS=THREE.MirroredRepeatWrapping;
  // 구의 UV에 직접 매핑하면 배경용 큐브맵 변환을 생략할 수 있다.
  skyArt.repeat.x = -2; // 거울처럼 이어 붙여 이음매가 없다
  skyArt.offset.x = 1; skyArt.minFilter = THREE.LinearMipmapNearestFilter;
  const sky = camera.userData.sky;
  sky.material.dispose();
  sky.material = mapSurface(skyArt,false,THREE.BackSide);
  sky.material.depthWrite = sky.material.fog = false;
}

function tex(kind, base) {
  const key = GFX+kind+base; if (TEX[key]) return TEX[key];
  const px = GFX === 'high' ? 512 : GFX === 'sharp' ? 256 : 128, c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'), rnd = n => Math.random() * n;
  x.scale(px / 128, px / 128); // 아래 그림은 모두 128 칸 기준으로 그린다
  x.fillStyle = base; x.fillRect(0, 0, 128, 128);
  const fineN = GFX !== 'low'; for (let i = 0; i < (fineN ? 9000 : 1400); i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.06)'; const d = fineN ? 0.4 + rnd(1.1) : 1 + rnd(3); x.fillRect(rnd(128), rnd(128), d, d); } // 얼룩 (높음은 더 잘게)
  if (fineN) for (let i = 0; i < 10; i++) { const cx = rnd(128), cy = rnd(128), r = 12 + rnd(30), g3 = x.createRadialGradient(cx, cy, 0, cx, cy, r); g3.addColorStop(0, `rgba(${Math.random() < 0.6 ? '0,0,0' : '255,255,255'},.06)`); g3.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g3; x.fillRect(0, 0, 128, 128); } // 넓은 얼룩
  const line = (x1, y1, x2, y2, col, w = 2) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke(); };
  const dark = 'rgba(0,0,0,.35)', lite = 'rgba(255,255,255,.18)';
  if (kind === 'brick' || kind === 'bldg') for (let y = 0; y < 128; y += 16) for (let bx = (y / 16 % 2) * 16 - 32; bx < 128; bx += 32) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,235,200'},${(0.04 + rnd(0.12)).toFixed(2)})`; x.fillRect(bx, y, 32, 16); } // 벽돌마다 조금씩 다른 색
  if (kind === 'stucco') { for (let i = 0; i < 12; i++) { x.fillStyle = 'rgba(0,0,0,.035)'; x.beginPath(); x.arc(rnd(128), rnd(128), 10 + rnd(22), 0, 7); x.fill(); } for (let i = 0; i < 6; i++) line(rnd(128), rnd(128), rnd(128), rnd(128), 'rgba(0,0,0,.08)', 1); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, 116, 128, 12); } // 회칠한 벽: 얼룩, 잔금, 아래쪽 때
  if (kind === 'wood') for (let y = 0; y < 128; y += 16) { x.fillStyle = `rgba(0,0,0,${(rnd(0.14)).toFixed(2)})`; x.fillRect(0, y, 128, 16); line(0, y, 128, y, 'rgba(0,0,0,.4)', 1.5); const j = (y * 37) % 128; line(j, y, j, y + 16, 'rgba(0,0,0,.35)', 1); for (let i = 0; i < 3; i++) line(rnd(128), y + 4 + rnd(8), rnd(128), y + 4 + rnd(8), 'rgba(0,0,0,.07)', 1); } // 마룻바닥
  if (kind === 'brick' || kind === 'bldg') for (let y = 0; y < 128; y += 16) { line(0, y, 128, y, dark); line(0, y + 2, 128, y + 2, 'rgba(255,255,255,.08)', 1); for (let bx = (y / 16 % 2) * 16; bx < 128; bx += 32) line(bx, y, bx, y + 16, dark); }
  if (kind === 'plaster') { for (let i = 0; i < 9; i++) line(rnd(128), rnd(128), rnd(128), rnd(128), 'rgba(0,0,0,.07)', 1); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 118, 128, 10); } // 회벽: 잔금과 아래쪽 때
  if (kind === 'bldg' || kind === 'plaster') { // 창문: 틀, 유리, 가운데 살, 창턱, 덧문
    x.fillStyle = '#2c3440'; x.fillRect(36, 30, 56, 66); x.fillStyle = '#86bfe0'; x.fillRect(40, 34, 48, 58);
    const gl = x.createLinearGradient(40, 34, 88, 92); gl.addColorStop(0, 'rgba(255,255,255,.55)'); gl.addColorStop(0.5, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(20,40,70,.35)'); x.fillStyle = gl; x.fillRect(40, 34, 48, 58);
    x.fillStyle = '#2c3440'; x.fillRect(62, 34, 4, 58); x.fillRect(40, 60, 48, 3);
    x.fillStyle = '#e6e9ee'; x.fillRect(31, 96, 66, 6); x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(33, 102, 62, 3);
    x.fillStyle = kind === 'plaster' ? '#4f7a63' : '#6b4a36'; x.fillRect(24, 30, 11, 66); x.fillRect(93, 30, 11, 66); for (let yy = 34; yy < 94; yy += 7) { line(25, yy, 34, yy, 'rgba(0,0,0,.3)', 1); line(94, yy, 103, yy, 'rgba(0,0,0,.3)', 1); }
  }
  if (kind === 'roof') for (let y = 0; y < 128; y += 16) { line(0, y, 128, y, 'rgba(0,0,0,.4)', 3); for (let bx = (y / 16 % 2) * 8; bx < 128; bx += 16) line(bx, y, bx, y + 16, 'rgba(0,0,0,.18)', 1); line(0, y + 4, 128, y + 4, 'rgba(255,255,255,.12)', 2); } // 기와
  if (kind === 'door') { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, 128, 128); x.fillStyle = base; x.fillRect(8, 8, 112, 120); for (const [dx, dy, dw, dh] of [[18, 18, 40, 44], [70, 18, 40, 44], [18, 74, 40, 46], [70, 74, 40, 46]]) { x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(dx, dy, dw, dh); x.fillStyle = 'rgba(255,255,255,.1)'; x.fillRect(dx, dy, dw, 3); } x.fillStyle = '#e8c24a'; x.beginPath(); x.arc(104, 70, 5, 0, 7); x.fill(); } // 문
  if (kind === 'metal') { for (let bx = 0; bx < 128; bx += 16) { x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(bx, 0, 5, 128); x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(bx + 5, 0, 3, 128); } x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(0, 0, 128, 6); x.fillRect(0, 122, 128, 6); } // 골이 진 컨테이너
  if (kind === 'asph') { for (let i = 0; i < 600; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.07)'; x.fillRect(rnd(128), rnd(128), 2, 2); } x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(60, 8, 8, 44); } // 아스팔트와 차선
  if (kind === 'panel') { x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(0, 96, 128, 32); line(0, 1, 128, 1, lite); line(0, 96, 128, 96, dark); line(1, 0, 1, 128, dark); line(64, 0, 64, 96, 'rgba(0,0,0,.15)'); for (const [bx, by] of [[8, 8], [120, 8], [8, 88], [120, 88]]) { x.fillStyle = dark; x.fillRect(bx - 2, by - 2, 4, 4); } }
  if (kind === 'crate') { x.strokeStyle = 'rgba(60,35,10,.8)'; x.lineWidth = 12; x.strokeRect(6, 6, 116, 116); line(10, 10, 118, 118, 'rgba(60,35,10,.7)', 10); for (let y = 32; y < 128; y += 32) line(12, y, 116, y, 'rgba(0,0,0,.2)'); }
  if (kind === 'tile') { line(0, 0, 128, 0, dark); line(0, 0, 0, 128, dark); line(0, 2, 128, 2, lite, 1); line(64, 0, 64, 128, 'rgba(0,0,0,.12)', 1); line(0, 64, 128, 64, 'rgba(0,0,0,.12)', 1); for (let i = 0; i < 5; i++) line(rnd(128), rnd(128), rnd(128), rnd(128), 'rgba(0,0,0,.08)', 1); for (let i = 0; i < 4; i++) { x.fillStyle = 'rgba(0,0,0,.05)'; x.beginPath(); x.arc(rnd(128), rnd(128), 8 + rnd(14), 0, 7); x.fill(); } }
  if (kind === 'grass') { const hiG = GFX === 'high'; for (let i = 0; i < (hiG ? 3500 : 500); i++) { const gx = rnd(128), gy = rnd(128); line(gx, gy, gx + rnd(3) - 1.5, gy - 1.5 - rnd(3), ['rgba(20,70,20,.45)', 'rgba(170,220,120,.35)', 'rgba(60,110,40,.4)'][i % 3], hiG ? 0.35 : 1); }
    for (let i = 0; i < 10; i++) { x.fillStyle = ['rgba(255,255,255,.8)', 'rgba(255,220,90,.8)', 'rgba(255,150,170,.8)'][i % 3]; x.beginPath(); x.arc(rnd(128), rnd(128), hiG ? 0.6 : 1.4, 0, 7); x.fill(); } } // 풀잎과 들꽃
  if (kind === 'hedge') for (let i = 0; i < 260; i++) { x.fillStyle = ['rgba(15,60,25,.5)', 'rgba(120,190,90,.35)', 'rgba(40,110,50,.5)'][i % 3]; x.beginPath(); x.arc(rnd(128), rnd(128), 3 + rnd(5), 0, 7); x.fill(); }
  if (kind === 'dock') { // 부두 콘크리트: 큰 판 이음매, 판마다 다른 밝기, 쇠고리, 바랜 노란 안전선
    for (const [bx, by] of [[0, 0], [64, 0], [0, 64], [64, 64]]) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${(0.03 + rnd(0.06)).toFixed(2)})`; x.fillRect(bx, by, 64, 64); }
    line(0, 0, 128, 0, dark, 2.5); line(0, 64, 128, 64, dark, 2); line(0, 0, 0, 128, dark, 2.5); line(64, 0, 64, 128, dark, 2); line(0, 2.5, 128, 2.5, lite, 1); line(0, 66, 128, 66, lite, 1);
    x.fillStyle = 'rgba(230,180,40,.55)'; x.fillRect(0, 118, 128, 6); for (let k = 0; k < 40; k++) { x.fillStyle = 'rgba(120,120,110,.6)'; x.fillRect(rnd(128), 118 + rnd(6), 1 + rnd(3), 1 + rnd(2)); }
    x.strokeStyle = 'rgba(40,40,40,.6)'; x.lineWidth = 1.6; x.beginPath(); x.arc(32, 32, 3.5, 0, 7); x.stroke(); x.fillStyle = 'rgba(110,60,30,.25)'; x.beginPath(); x.arc(33, 35, 6, 0, 7); x.fill();
    for (let i = 0; i < 4; i++) { const cx = rnd(128), cy = rnd(110); x.fillStyle = 'rgba(0,0,0,.08)'; x.beginPath(); x.ellipse(cx, cy, 6 + rnd(14), 3 + rnd(6), rnd(3), 0, 7); x.fill(); } }
  if (kind === 'water') { for (let i = 0; i < 220; i++) { const wx = rnd(128), wy = rnd(128), l = 4 + rnd(14); line(wx, wy, wx + l, wy + rnd(2) - 1, Math.random() < 0.5 ? 'rgba(255,255,255,.16)' : 'rgba(0,20,40,.22)', 0.8 + rnd(1.4)); } }
  if (kind === 'step') { x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(0, 0, 128, 10); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 118, 128, 10); }
  if (GFX === 'high' && ['brick', 'bldg', 'plaster', 'stucco', 'panel'].includes(kind)) { // 비에 씻긴 얼룩: 위에서 아래로 흐른 때 자국
    for (let i = 0; i < 9; i++) { const sx = rnd(128), sw = 2 + rnd(7), g2 = x.createLinearGradient(0, 0, 0, 128); g2.addColorStop(0, 'rgba(0,0,0,.09)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g2; x.fillRect(sx, 0, sw, 30 + rnd(98)); } }
  if (GFX === 'high' && (kind === 'tile' || kind === 'asph')) for (let i = 0; i < 3; i++) { const cx = rnd(128), cy = rnd(128); let px2 = cx, py2 = cy; x.strokeStyle = 'rgba(0,0,0,.14)'; x.lineWidth = 0.4; x.beginPath(); x.moveTo(cx, cy); for (let k = 0; k < 6; k++) { px2 += rnd(14) - 7; py2 += rnd(14) - 3; x.lineTo(px2, py2); } x.stroke(); } // 바닥 금
  const tile={stucco:0,brick:0,panel:1,tile:2,dock:2,hedge:0,crate:3,metal:1}[kind];
  if(atlas&&tile!==undefined){
    const img=atlas.image,r=img.width/2;
    x.drawImage(img,r*(tile%2)+3,r*Math.floor(tile/2)+3,r-6,r-6,0,0,128,128);
    if(tile===0||tile===1){x.globalCompositeOperation='multiply';x.globalAlpha=.48;x.fillStyle=base;x.fillRect(0,0,128,128);}
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 1;
  return TEX[key] = t;
}
const ROUGH = { metal: 0.45, tile: 0.7, asph: 0.95, panel: 0.6, step: 0.75, door: 0.6, roof: 0.8 }; // 무늬별 거칠기 (나머지 0.9)
const skin = (kind, base, rx, ry) => { const t = tex(kind, base).clone(); t.repeat.set(rx, ry); if (GFX === 'low') return new THREE.MeshLambertMaterial({ map: t });
  return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: kind === 'grass' || kind === 'hedge' ? 3 : 1.6, roughness: ROUGH[kind] ?? 0.9, metalness: kind === 'metal' ? 0.35 : 0 }); }; // 높음: 무늬의 밝기로 요철을 주어 벽돌 줄눈과 홈이 파여 보인다
// 맵마다 분위기: 바닥, 큰 벽, 바깥 담, 건물 색
const THEME = {
  // house: 두꺼운 벽을 건물로 그릴 때의 [무늬, 벽 색들, 지붕 색, 박공지붕인가], out: 담 밖 장식(tree 나무 / box 컨테이너)
  depot: { floor: ['tile', '#8a8f98', 150], wall: ['panel', '#b9bec8'], edge: ['panel', '#77839c'], bldg: '#b0744f', sun: [500, 900, 350], house: ['bldg', ['#9a6a52', '#7d8798', '#a39174'], '#3a4050', false], out: 'box', fog: '#c9d6e6' },
  cross: { floor: ['tile', '#6f7480', 120], wall: ['brick', '#c2a58c'], edge: ['panel', '#6e7890'], bldg: '#a8553f', sun: [-450, 900, 400], house: ['plaster', ['#e3cfae', '#d9b596', '#c9d2d6'], '#9a4a34', true], out: 'tree', fog: '#d6dbe2' },
  harbor: { floor: ['dock', '#9a9890', 180], wall: ['metal', '#5d7f8f'], edge: ['panel', '#6b7684'], bldg: '#8a6a52', sun: [700, 850, -350], house: ['metal', ['#9b4f3a', '#3f6f80', '#8a8f98', '#b08a3e', '#4f7a5a'], '#33404c', false], out: 'water', fog: '#c4d4de' },
  summit: { floor: ['tile', '#c3cedb', 160], wall: ['panel', '#8b97a6'], edge: ['panel', '#66748a'], bldg: '#6b4f3c', sun: [-520, 800, -380], house: ['plaster', ['#d8dfe8', '#b9a48e', '#a9b6c4'], '#dfe8f2', true], out: 'tree', fog: '#c8d6e6' },
  mill: { floor: ['tile', '#a08a72', 140], wall: ['brick', '#c79b7b'], edge: ['brick', '#a98468'], bldg: '#9a5238', sun: [-620, 700, 430], house: ['bldg', ['#a35a3e', '#8f5b46', '#b98a68'], '#7c4a3a', true], out: 'tree', fog: '#ecd3b0' },
  tower: { floor: ['tile', '#a8969b', 140], wall: ['panel', '#c9acad'], edge: ['panel', '#a98b95'], bldg: '#8a6876', sun: [560, 800, 420], house: ['plaster', ['#d8c2c0', '#c9b0b8', '#dccbc4'], '#54405a', false], out: 'asph', fog: '#dcbcb6' },
  market: { floor: ['tile', '#9a8fa6', 140], wall: ['panel', '#d8c0c8'], edge: ['panel', '#9d8aa8'], bldg: '#6d4f78', sun: [-640, 640, -420], house: ['plaster', ['#efdcc0', '#dcc0c0', '#c6cbdc'], '#5a4578', true], out: 'tree', fog: '#cbb2cf' },
  park: { floor: ['tile', '#a89a90', 140], wall: ['panel', '#e6d3bd'], edge: ['panel', '#b7a2a0'], bldg: '#c9485b', sun: [-560, 820, 420], house: ['plaster', ['#f0e2cc', '#e2c4b8', '#cfdcdc'], '#8f4a5e', true], out: 'tree', fog: '#e6cdc4' },
  well: { floor: ['tile', '#6f7787', 140], wall: ['brick', '#8f97a6'], edge: ['brick', '#8a92a4'], bldg: '#4f5a72', sun: [420, 760, 520], house: ['plaster', ['#ffffff', '#f1ece2', '#e6eaf4'], '#3d4a63', true], out: 'asph', fog: '#8792b4' },
  yard: { floor: ['tile', '#cdb088', 140], wall: ['panel', '#e6dcc8'], edge: ['brick', '#e9e0cd'], bldg: '#b5694a', sun: [460, 900, 420], house: ['plaster', ['#ffffff', '#fff6ea', '#f2f7f7'], '#5a7f86', false], out: 'tree', fog: '#a79dbd' },
  isle: { floor: ['tile', '#7f8f88', 140], wall: ['brick', '#a9b8b0'], edge: ['brick', '#7f948e'], bldg: '#5a6f6a', sun: [-480, 860, 420], house: ['plaster', ['#e3e0d2', '#c9d6cf', '#d8cdb8'], '#44706c', true], out: 'water', fog: '#b9d6d0' },
  arena: { floor: ['tile', '#8b93a2', 150], wall: ['panel', '#6d7688'], edge: ['panel', '#4a5263'], bldg: '#4f8f92', sun: [420, 900, -380], house: ['plaster', ['#ffffff', '#eef2fa', '#e6edf7'], '#39414e', false], out: 'asph', fog: '#5a6a88' },
  range: { floor: ['tile', '#b9c4cc', 150], wall: ['panel', '#cfd8de'], edge: ['panel', '#5f7f8c'], bldg: '#4f8f92', sun: [-560, 900, -300], house: ['bldg', ['#dfe7ea', '#c9d6da', '#b7c8ce'], '#33505c', false], out: 'box', fog: '#cfe0e8' },
  garden: { floor: ['grass', '#5f9a4c', 160], wall: ['hedge', '#3f8a45'], edge: ['brick', '#b9b2a4'], bldg: '#c9b48a', sun: [300, 900, -500], house: ['plaster', ['#f0e6d0', '#e6d2ac', '#d8c3a0'], '#b05a36', true], out: 'tree', fog: '#cfe0e6' },
};
const mat = c => new THREE.MeshLambertMaterial({ color: c });
const doorLampOn = new THREE.MeshBasicMaterial({ color: '#ffcc33' });
const dyn = new THREE.Group(); scene.add(dyn);
const holes = new THREE.Group(), holeMat = new THREE.MeshBasicMaterial({ color: '#15161a' }); scene.add(holes); // 벽에 남는 탄흔 (최대 40개, 오래된 것부터 지움)
const dropMat = new THREE.MeshLambertMaterial({ color: '#ffd166' });
const tracerMat = new THREE.MeshBasicMaterial({ color: '#fff2a8', fog: false }), sparkMat = new THREE.MeshBasicMaterial({ color: '#ff9a3c', fog: false }), tossMat = new THREE.MeshBasicMaterial({ color: '#e8edf5' }), orbMat = new THREE.MeshBasicMaterial({ color: '#c77dff', fog: false }), padMat = new THREE.MeshBasicMaterial({ color: '#b04dff', transparent: true, opacity: 0.8 }), markMat = new THREE.MeshBasicMaterial({ color: '#ffd84a', fog: false, depthTest: false, transparent: true });
const smokeGeo = new THREE.SphereGeometry(1, 16, 10), unitBox = new THREE.BoxGeometry(1, 1, 1), unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10).rotateX(Math.PI / 2);
// 모서리를 둥글게 깎은 상자 (크기별로 한 번만 만든다): 상자 꼭짓점을 안쪽 상자에서 반지름 r만큼만 떨어지게 당긴다
let plainBox = false; const rbCache = {}; function rbox(w, h, d, k = 0.25) {
  if (GFX === 'low' || plainBox || Math.min(w, h, d) < .2) k = 0; // 얇은 조각은 둥글려도 보이지 않는다
  const key = w + ',' + h + ',' + d + ',' + k; if (rbCache[key]) return rbCache[key];
  if (!k) return rbCache[key] = new THREE.BoxGeometry(w,h,d);
  // 꼭짓점마다 세 면의 점을 하나씩 두고 면, 모서리 띠, 귀퉁이 세모로 잇는다 (삼각형 44개). 법선이 면에서 면으로 이어져 둥글게 보인다
  const r = Math.min(w, h, d) * k, half = [w / 2, h / 2, d / 2], pos = [], nor = [], index = [], g = new THREE.BufferGeometry(), at = (c, a) => c * 3 + a, bit = (c, a) => c >> a & 1;
  for (let c = 0; c < 8; c++) for (let a = 0; a < 3; a++) for (let i = 0; i < 3; i++) { const sg = bit(c, i) ? 1 : -1; pos.push(sg * (half[i] - (i === a ? 0 : r))); nor.push(i === a ? sg : 0); }
  const tri = (...q) => { const [A, B, C] = q.map(i => new THREE.Vector3().fromArray(pos, i * 3)), n = B.clone().sub(A).cross(C.clone().sub(A)); index.push(...(n.dot(A.add(B).add(C)) > 0 ? q : [q[0], q[2], q[1]])); }, quad = (p, q, u, v) => { tri(p, q, u); tri(q, v, u); };
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, e = (a + 2) % 3;
    for (const s of [0, 1]) { const c = s << a; quad(at(c, a), at(c | 1 << b, a), at(c | 1 << e, a), at(c | 1 << b | 1 << e, a)); }
    for (let m = 0; m < 4; m++) { const c = (m & 1) << b | (m >> 1) << e; quad(at(c, b), at(c, e), at(c | 1 << a, b), at(c | 1 << a, e)); } }
  for (let c = 0; c < 8; c++) tri(at(c, 0), at(c, 1), at(c, 2));
  g.setIndex(index); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(48), 2));
  return rbCache[key] = g; }
const matCache = {}, mc = c => matCache[c] || (matCache[c] = new THREE.MeshLambertMaterial({ color: c })); // 같은 색은 재질 하나를 나눠 쓴다
// 재질: 높음에서는 금속·천 느낌이 나는 물리 재질, 낮음에서는 가벼운 재질
const glossy = (c, rough, metal) => { const k = c + rough + metal; if (!matCache[k]) { matCache[k] = new THREE.MeshLambertMaterial({ color: c }); matCache[k].userData.gloss = Math.min(1, (1 - rough) * 0.75 + metal * 0.5); } return matCache[k]; };
const pmCache = {}, pm = (c, rough = 0.6, metal = 0.15) => GFX !== 'high' ? glossy(c, rough, metal) : pmCache[c + rough + metal] || (pmCache[c + rough + metal] = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal }));
