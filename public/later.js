// 총과 마무리의 큰 모양 파일(link rel="later")은 첫 화면이 기다리지 않는다. 그 시즌(data-sn)이 열렸으면 게임이 켜진 뒤에 받고, 그보다 먼저 쓰면 그 자리에서 받는다
// 값이 놓이는 곳: data-gun이 있으면 RELIEF의 그 이름들, 없으면 window의 id. relief.js 뒤에 와야 한다
for (const l of document.querySelectorAll('link[rel=later]')) {
  const [at, names] = l.dataset.gun ? [RELIEF, l.dataset.gun.split(' ')] : [window, [l.id]], waiting = () => Object.getOwnPropertyDescriptor(at, names[0]).get;
  for (const n of names) Object.defineProperty(at, n, { configurable: true, enumerable: true, set(value) { Object.defineProperty(at, n, { value, writable: true }); }, get() { const x = new XMLHttpRequest(); x.open('GET', l.href, false); x.send(); (0, eval)(x.responseText); return at[n]; } });
  if (SN >= l.dataset.sn) addEventListener('load', () => setTimeout(() => fetch(l.href).then(r => r.text()).then(t => { if (waiting()) (0, eval)(t); }).catch(() => {}), 3000)); // 못 받으면 처음 쓸 때 다시 받는다
}
