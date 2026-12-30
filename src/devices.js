const tm = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity });
const wireMat = [tm('#6de38b', 0.9), tm('#ff5a5a', 0.55)], linkMat = tm('#ffe08a', 0.9), trailMat = tm('#ffd166', 0.8); // 새 스킬의 설치물과 효과
const ZONEHUE = { burn: ['#ff4a0a', '#ffd86a'], heal: ['#2fd070', '#d8ffe4'], slow: ['#5fb0e0', '#f0fbff'], ice: ['#8fd4f6', '#ffffff'], ward: ['#ffc23a', '#fff6d2'], grav: ['#7a3df0', '#e0ccff'] };
const ringGeo = new THREE.RingGeometry(0.94, 1, 48).rotateX(-Math.PI / 2);

function label(text, color, size = 1) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d'); x.font = '600 34px "Pretendard Variable", "Noto Sans KR", sans-serif'; x.textAlign = 'center';
  const draw = () => { x.clearRect(0, 0, 256, 64); x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.8)'; x.strokeText(text, 128, 44); x.fillStyle = color; x.fillText(text, 128, 44); }; draw();
  const map = new THREE.CanvasTexture(c), s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
  if (!document.fonts.check(x.font, text)) document.fonts.load(x.font, text).then(() => { draw(); map.needsUpdate = true; }, () => {}); // 글꼴이 늦게 오면 이름표를 다시 그린다
  s.scale.set(40 * size, 10 * size, 1); return s;
}
const mapGroup = new THREE.Group(); scene.add(mapGroup);
const gableGeo = (() => { const sh = new THREE.Shape(); sh.moveTo(-0.5, 0); sh.lineTo(0.5, 0); sh.lineTo(0, 1); sh.closePath(); return new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); })(); // 박공지붕: 세모 단면을 길이 1로 뽑은 것
const pipeGeo = new THREE.CylinderGeometry(2.4, 2.4, 1, 8), acGeo = new THREE.BoxGeometry(30, 22, 12), lampGeo = new THREE.SphereGeometry(3.2, 10, 8), fanGeo = new THREE.CircleGeometry(8, 16), fanM = new THREE.MeshStandardMaterial({ color: '#2a2e35', roughness: 0.8, side: THREE.DoubleSide });
const pipeM = new THREE.MeshStandardMaterial({ color: '#6d737c', roughness: 0.4, metalness: 0.6 }), acM = new THREE.MeshStandardMaterial({ color: '#a9afb7', roughness: 0.55, metalness: 0.3 }), lampM = new THREE.MeshBasicMaterial({ color: '#ffe6a8' });
// 바닥에 까는 그림 (벽 밑 그늘, 얼룩, 금, 하수구, 웅덩이, 낙엽): 그림 파일 없이 여기서 그린다
const decalTex = {}; function dtex(kind) { if (decalTex[kind]) return decalTex[kind];
  if (kind === 'pad') { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.strokeStyle = '#5ff0ff'; x.lineWidth = 6; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.stroke(); x.fillStyle = 'rgba(95,240,255,.25)'; x.fill(); x.fillStyle = '#bffaff'; for (const o of [-26, 0, 26]) { x.beginPath(); x.moveTo(52 + o, 34); x.lineTo(76 + o, 64); x.lineTo(52 + o, 94); x.lineTo(62 + o, 94); x.lineTo(86 + o, 64); x.lineTo(62 + o, 34); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return decalTex[kind] = t; }
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), rnd = n => Math.random() * n;
  if (kind === 'ao') { c.width = 4; const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(0.35, 'rgba(0,0,0,.22)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 4, 128); }
  if (kind === 'stain') for (let i = 0; i < 14; i++) { const cx = 64 + rnd(40) - 20, cy = 64 + rnd(40) - 20, r = 10 + rnd(30), g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(20,18,15,.16)'); g.addColorStop(1, 'rgba(20,18,15,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  if (kind === 'crack') { x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineCap = 'round'; for (let b = 0; b < 3; b++) { let px = 20 + rnd(30), py = 20 + rnd(90); x.lineWidth = 1.1 - b * 0.3; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 9; k++) { px += 6 + rnd(8); py += rnd(16) - 8; x.lineTo(px, py); } x.stroke(); } }
  if (kind === 'drain') { x.fillStyle = '#3a3f46'; x.fillRect(24, 24, 80, 80); x.fillStyle = '#15181c'; for (let k = 0; k < 7; k++) x.fillRect(32 + k * 10, 30, 5, 68); x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 2; x.strokeRect(24, 24, 80, 80); const g = x.createRadialGradient(64, 64, 30, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.25)'); x.fillStyle = g; x.globalCompositeOperation = 'destination-over'; x.fillRect(0, 0, 128, 128); }
  if (kind === 'puddle') { x.fillStyle = 'rgba(255,255,255,1)'; for (let i = 0; i < 6; i++) { x.beginPath(); x.ellipse(64 + rnd(36) - 18, 64 + rnd(30) - 15, 18 + rnd(20), 10 + rnd(14), rnd(3), 0, 7); x.fill(); } }
  if (kind === 'leaf') for (let i = 0; i < 40; i++) { x.fillStyle = ['#8a5a2b', '#b5762e', '#6f7d32', '#c99a3a'][i % 4]; x.save(); x.translate(10 + rnd(108), 10 + rnd(108)); x.rotate(rnd(7)); x.beginPath(); x.ellipse(0, 0, 4, 2, 0, 0, 7); x.fill(); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return decalTex[kind] = t; }
function buildDevices(put) {
    const shM = classic() ? mat('#8d96a3') : skin('metal', '#8d96a3', 1, 2), railM = mat('#3a4250'), stripe = classic() ? mat('#c9a227') : skin('door', '#c9a227', 1, 1), lightOff = new THREE.MeshBasicMaterial({ color: '#7a5a10' });
    mapGroup.userData.doors = (M.doors || []).map(([x, y, w, h], i) => {
      const long = w >= h, cx = x + w / 2, cz = y + h / 2;
      if (!classic()) put(new THREE.BoxGeometry(long ? w + 8 : w + 10, 16, long ? h + 10 : h + 8), railM, cx, WALLH - 8, cz);
      if (!classic()) for (const sg of [-1, 1]) put(new THREE.BoxGeometry(long ? 5 : w + 6, WALLH, long ? h + 6 : 5), railM, long ? cx + sg * (w / 2 + 1) : cx, WALLH / 2, long ? cz : cz + sg * (h / 2 + 1));
      const panel = put(new THREE.BoxGeometry(long ? w : w * 0.5, 1, long ? h * 0.5 : h), M.turn?.includes(i) ? mat('#b8505f') : M.snap?.includes(i) ? MARKET.door() : shM, cx, WALLH, cz), edge = put(new THREE.BoxGeometry(long ? w : w * 0.6, 6, long ? h * 0.6 : h), stripe, cx, WALLH, cz);
      const lamp = put(new THREE.BoxGeometry(8, 8, 8), lightOff, cx, WALLH + 4, cz, false);
      return { panel, edge, lamp, cur: 0 };
    });
    const padM = new THREE.MeshBasicMaterial({ map: dtex('pad'), transparent: true, depthWrite: false });
    mapGroup.userData.pads = (M.jp || []).map(([x, y, a]) => { // 점프 패드: 바닥판과 날아가는 쪽을 가리키는 빛나는 화살표
      put(new THREE.CylinderGeometry(34, 38, 6, 24), mat('#2f3644'), x, 3, y);
      const top = put(new THREE.PlaneGeometry(64, 64).rotateX(-Math.PI / 2), padM, x, 6.3, y, false); top.rotation.y = -a; return top; });
}

// 첫 버전의 격자 바닥과 패널 벽. 색과 음영을 정점에 구워 한 번에 그린다.
function mapSurface(map, vertexColors=false, side=THREE.FrontSide) {
  // 조명이 없는 표면의 sRGB 원본을 그대로 출력한다. 안개와 깊이 검사는 유지한다.
  map.colorSpace = THREE.NoColorSpace;
  const material = new THREE.MeshBasicMaterial({map,vertexColors,side}); material.userData.wk = map.userData.wk; // 세상이 바뀌는 판의 블록 무늬 (world.js)
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <colorspace_fragment>', '');
  };
  return material;
}
