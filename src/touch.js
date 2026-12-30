// ---- 터치 조작 (대기실에서 고른다): 버튼은 키보드를 누른 것과 똑같이 처리한다 ----
let TOUCH = false;
function setCtl(t) {
  TOUCH = t; document.body.classList.toggle('touch', t);
  try { localStorage.setItem('ctl', t ? 'touch' : 'key'); } catch {} // 저장이 막힌 환경에서는 매번 고른다
  for (const b of document.querySelectorAll('[data-ctl]')) b.classList.toggle('on', (b.dataset.ctl === 'touch') === t);
}
for (const b of document.querySelectorAll('[data-ctl]')) b.onclick = () => setCtl(b.dataset.ctl === 'touch');
{ let saved = null; try { saved = localStorage.getItem('ctl'); } catch {} setCtl(saved ? saved === 'touch' : matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches); } // 처음에는 마우스가 없는 기기만 터치로
const press = (k, down) => {
  if (k === 'fire' && down && lawing()) lawGo(true);
  else if (k === 'fire' && down && bowing()) bowHold();
  else if (k === 'fire') { mouse.down = down; if (down) audio(); else bowFree(); }
  else if (k === 'zoom') mouse.right = down;
  else if (k === 'mark') { if (down) mark(); }
  else if (k === 'knife') { if (down) hold(slotNow() % 3 + 1 === 1 && !gunIn(1) ? 2 : slotNow() % 3 + 1); }
  else if (k === 'help') { if (down) say(1); }
  else if (k === 'inspect') { if (down) inspect(); }
  else if (k === 'bendL' || k === 'bendR') { if (down) bendGo(k === 'bendL' ? -1 : 1); }
  else if (k === 'menu') { if (down) openMenu(); }
  else dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: k, key: '' }));
};
for (const b of document.querySelectorAll('#touch button')) {
  const k = b.dataset.k, toggle = 'toggle' in b.dataset;
  b.addEventListener('pointerdown', e => { e.preventDefault(); if (toggle) { press(k, b.classList.toggle('on')); return; } b.classList.add('on'); press(k, true); try { b.setPointerCapture(e.pointerId); } catch {} });
  if (!toggle) for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, () => { b.classList.remove('on'); setTimeout(() => press(k, false), k === 'fire' ? 60 : 0); }); // 짧게 톡 쳐도 한 발은 나가게
}
{ // 조이스틱: 기운 방향을 W A S D로 바꾼다 (8방향)
  const st = $('stick'), knob = st.firstElementChild, DIR = { KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
  const set = (dx, dy) => { knob.style.transform = `translate(${dx * 45}px, ${dy * 45}px)`; for (const c in DIR) (dx * DIR[c][0] + dy * DIR[c][1] > 0.38 ? keys.add(c) : keys.delete(c)); };
  const move = e => { const r = st.getBoundingClientRect(); let dx = (e.clientX - r.left) / r.width * 2 - 1, dy = (e.clientY - r.top) / r.height * 2 - 1; const n = Math.max(1, Math.hypot(dx, dy)); set(dx / n, dy / n); };
  let held = false;
  st.addEventListener('pointerdown', e => { e.preventDefault(); held = true; move(e); try { st.setPointerCapture(e.pointerId); } catch {} });
  st.addEventListener('pointermove', e => { if (held) move(e); });
  for (const ev of ['pointerup', 'pointercancel']) st.addEventListener(ev, () => { held = false; set(0, 0); });
}
{ // 빈 화면을 끌면 시점이 돈다
  const last = new Map();
  cv.addEventListener('touchstart', e => { if (TOUCH) e.preventDefault(); }, { passive: false }); // 터치가 마우스 클릭(사격)으로 바뀌지 않게
  cv.addEventListener('pointerdown', e => { if (TOUCH && e.pointerType !== 'mouse' && plan) { if (!plan.pts) { Object.assign(plan, { x: e.clientX, y: e.clientY, id: e.pointerId }); planDown(); } } else if (TOUCH && e.pointerType !== 'mouse' && pickOn()) { Object.assign(pickMap, { x: e.clientX, y: e.clientY }); cast(pickMap.key); } else if (TOUCH && e.pointerType !== 'mouse') last.set(e.pointerId, [e.clientX, e.clientY]); });
  cv.addEventListener('pointermove', e => {
    if (plan?.pts && plan.id === e.pointerId) { Object.assign(plan, { x: e.clientX, y: e.clientY }); return planMove(); }
    const p = last.get(e.pointerId); if (!p) return;
    const k = 0.006 * OPT.sens * (aiming() ? AIMFOV[me.w] / 75 : 1); yaw += (e.clientX - p[0]) * k; pitch = Math.max(-1.3, Math.min(1.3, pitch - (e.clientY - p[1]) * k));
    last.set(e.pointerId, [e.clientX, e.clientY]);
  });
  for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, e => { last.delete(e.pointerId); if (plan?.id === e.pointerId) planUp(); });
}

