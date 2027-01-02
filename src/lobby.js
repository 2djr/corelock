// ---- 로비 ----
let saved = ''; try { saved = localStorage.name; } catch {}
$('who').textContent = $('name').value = saved || '플레이어' + Math.floor(Math.random() * 900 + 100);
// 설정: 마우스 감도. 이 브라우저에 저장된다. 환경 설정과 경기 중 메뉴(Esc)에 같은 막대와 숫자 칸(0.01 단위)이 있고, 경기 중에는 [ ] 키로도 바꾼다
const setSens = v => { OPT.sens = Math.round(Math.max(0.01, Math.min(3, v)) * 100) / 100; store('opt', OPT); sensText(); };
function sensText() { for (const i of document.querySelectorAll('[data-sens]')) i.value = OPT.sens.toFixed(2); }
for (const i of document.querySelectorAll('[data-sens]')) i[i.type === 'range' ? 'oninput' : 'onchange'] = () => setSens(+i.value || OPT.sens); // 숫자 칸은 다 쓴 뒤에 받는다. 쓰는 도중에 고치면 1.25를 쓸 수 없다
sensText();
// 소리 크기: 환경 설정과 경기 중 메뉴(Esc)에 같은 막대를 둔다. 손을 떼면 그 크기로 한 번 들려준다
const VOLS = [['vol', '전체', 'g_rifle'], ['gun', '총 · 전투', 'g_rifle'], ['step', '발소리', 'step1'], ['skill', '스킬', 'flash'], ['info', '장치 · 알림', 'planted'], ['skin', '스킨 연출', 'reveal'], ['bgm', '로비 음악']];
for (const box of document.querySelectorAll('.snd')) {
  box.innerHTML = '<h3>소리 크기</h3>' + VOLS.map(([k, n]) => `<label>${n}<input type="range" min="0" max="100" step="5" data-vol="${k}"><b></b></label>`).join('');
  box.oninput = e => { OPT[e.target.dataset.vol] = e.target.value / 100; store('opt', OPT); volText(); };
  box.onchange = async e => { const n = VOLS.find(v => v[0] === e.target.dataset.vol)[2]; audio(); if (!n) return; if (ac && !SB[n]) try { await bake(n); } catch {} trying?.stop(); trying = play(n, 0.9); };
}
let trying = null;
function volText() { for (const i of document.querySelectorAll('[data-vol]')) { i.value = Math.round(OPT[i.dataset.vol] * 100); i.nextSibling.textContent = i.value + '%'; } }
volText();
// XH-BEGIN 조준점: 바뀔 때만 작은 그림으로 만들어 두고, 경기 화면과 미리보기가 같은 그림을 쓴다. 모양만 바뀌고 탄이 가는 곳은 그대로다
const XSHAPES = [['cross', '십자'], ['both', '십자+점'], ['tee', 'T자'], ['ring', '원'], ['ringdot', '원+점'], ['dot', '점']], XCOLS = [['#ffffff', '흰색'], ['#35ff5a', '초록'], ['#2ee6ff', '하늘색'], ['#ffe83d', '노랑'], ['#ff5ad9', '분홍'], ['#ff4545', '빨강']];
const XBARS = [['size', '크기', 2, 20, 1, 'cross both tee ring ringdot'], ['thick', '두께', 1, 6, 1, 'cross both tee ring ringdot'], ['gap', '가운데 틈', 0, 12, 1, 'cross both tee'], ['dot', '점 크기', 1, 8, 1, 'both ringdot dot'], ['line', '검은 테두리', 0, 3, 1, ''], ['alpha', '진하기', 0.2, 1, 0.05, '']]; // 끝은 이 막대가 듣는 모양(비면 모두)
const XH0 = { shape: 'cross', col: '#ffffff', size: 9, thick: 2, gap: 0, dot: 3, line: 1, alpha: 1 };
function crossPic(o) { // 80x80, 한가운데가 조준점
  const c = document.createElement('canvas'), p = new Path2D(), t = o.thick, h = t >> 1, a = o.gap, b = a && a + t % 2, z = o.size, arms = /cross|both|tee/.test(o.shape), e = arms ? t % 2 / 2 : 0; c.width = c.height = 80; // 두께가 홀수면 가운데 줄이 반 칸 옆이라 점도 맞춘다
  const x = c.getContext('2d'), disc = r => { p.moveTo(40 + e + r, 40 + e); p.arc(40 + e, 40 + e, r, 0, Math.PI * 2); };
  if (arms) { p.rect(40 - a - z, 40 - h, z, t); p.rect(40 + b, 40 - h, z, t); p.rect(40 - h, 40 + b, t, z); if (o.shape !== 'tee') p.rect(40 - h, 40 - a - z, t, z); }
  if (/both|dot/.test(o.shape)) disc(o.dot);
  x.strokeStyle = '#000'; x.fillStyle = o.col;
  if (/ring/.test(o.shape)) { const ring = (w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(40, 40, z + t / 2, 0, Math.PI * 2); x.stroke(); }; if (o.line) ring(t + o.line * 2, '#000'); ring(t, o.col); x.strokeStyle = '#000'; }
  if (o.line) { x.lineWidth = o.line * 2; x.stroke(p); }
  x.fill(p); return c;
}
// XH-END
let xhair;
for (const box of document.querySelectorAll('.xh')) { // 환경 설정과 경기 중 메뉴에 같은 것을 둔다
  box.innerHTML = '<h3>조준점</h3><canvas class="xhv" width="420" height="88" role="img" aria-label="미리보기"></canvas><div class="xhs"></div><div class="xhc">' + XCOLS.map(([c, n]) => `<button type="button" data-c="${c}" style="--c:${c}" aria-label="${n}" title="${n}"></button>`).join('') + '<input type="color" aria-label="다른 색 고르기" title="다른 색 고르기"></div><div class="xhr">'
    + XBARS.map(([k, n, lo, hi, st]) => `<label>${n}<input type="range" min="${lo}" max="${hi}" step="${st}" data-x="${k}"><b></b></label>`).join('') + '</div><button type="button" class="xh0">처음 모양으로</button>';
  for (const [k, n] of XSHAPES) { const b = document.createElement('button'); b.type = 'button'; b.dataset.s = k; b.append(crossPic({ ...XH0, shape: k, gap: k === 'both' ? 6 : 3, dot: 2 }), n); box.querySelector('.xhs').append(b); }
  box.oninput = e => { const k = e.target.dataset.x; if (k) OPT[k] = +e.target.value; else OPT.col = e.target.value; xhSet(); };
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.s) OPT.shape = b.dataset.s; else if (b.dataset.c) OPT.col = b.dataset.c; else Object.assign(OPT, XH0); xhSet(); };
}
function xhShow() {
  xhair = crossPic(OPT);
  for (const b of document.querySelectorAll('.xh button:not(.xh0)')) b.setAttribute('aria-pressed', b.dataset.s ? b.dataset.s === OPT.shape : b.dataset.c === OPT.col);
  for (const i of document.querySelectorAll('.xhc input')) i.value = OPT.col;
  for (const i of document.querySelectorAll('[data-x]')) { const [k, , , , , on] = XBARS.find(b => b[0] === i.dataset.x); i.value = OPT[k]; i.nextSibling.textContent = k === 'alpha' ? Math.round(OPT[k] * 100) + '%' : OPT[k]; i.disabled = !!on && !on.split(' ').includes(OPT.shape); }
  for (const c of document.querySelectorAll('.xhv')) { const x = c.getContext('2d'); ['#e9f1f6', '#a98a63', '#26323b'].forEach((col, i) => { x.globalAlpha = 1; x.fillStyle = col; x.fillRect(i * 140, 0, 140, 88); x.globalAlpha = OPT.alpha; x.drawImage(xhair, i * 140 + 30, 4); }); } // 밝은 벽, 흙빛 벽, 어두운 곳에서 어떻게 보이는지
}
const xhSet = () => { store('opt', OPT); xhShow(); };
xhShow();
const sendName = () => { $('who').textContent = $('name').value; try { localStorage.name = $('name').value; } catch {} send({ t: 'join', name: $('name').value }); };
$('name').onchange = sendName;
const artSheets = ['art/1.webp','art/2.webp','art/3.webp','art/4.webp','art/5.webp','art/9.webp','art/10.webp','art/11.webp','art/12.webp','art/13.webp','art/14.webp','art/15.webp','art/16.webp','art/17.webp','art/18.webp','art/19.webp','art/20.webp','art/21.webp','art/22.webp','art/23.webp','art/24.webp','art/25.webp','art/26.webp','art/27.webp','art/28.webp','art/29.webp','art/30.webp','art/31.webp','art/32.webp','art/33.webp','art/34.webp','art/35.webp','art/36.webp','art/37.webp','art/38.webp','art/39.webp','art/40.webp','art/41.webp'];
const rosterIds = Object.keys(SUIT);
const FACES = 61, faceSheets = {}; // 얼굴만 모은 작은 그림(tools/faces.py). 새 요원은 여기 넣기 전까지 artSheets의 원본을 쓴다
const faceImg = src => faceSheets[src] ||= Object.assign(new Image(), { src });
const faceAt = id => { // 얼굴 [그림, 왼쪽, 얼굴 너비, 그림 너비]. 머리의 크기와 자리는 tools/faces.py의 HEAD가 맞춘다
  const n = rosterIds.indexOf(id);
  return n < FACES ? [`art/thumb-face-${'abcdefg'[Math.floor(n/10)]}.webp`, n%10*250, 250, Math.min(10, FACES-Math.floor(n/10)*10)*250] : [artSheets[n-23], 22, 250, 300]; // 제로부터는 한 명에 한 장
};
for (const id of rosterIds) faceImg(faceAt(id)[0]);
function artwork(el,id) { // 얼굴. 칸은 정사각이고, 납작한 자리에서는 아래쪽(목)이 가려진다
  const [src,left,width,W] = faceAt(id);
  el.style.backgroundImage = 'url('+src+')';
  el.style.backgroundSize = W*100/width+'% auto';
  el.style.backgroundPosition = 100*left/(W-width)+'% 0%';
}
const fullArt = id => 'art/full-'+id+'.webp'; // 전신. tools/figures.py가 한 명씩 떼어 만든다
let previewing = false;
for (const role of new Set(['전체', ...rosterIds.map(id => CHARS[id].role)])) {
  const button = document.createElement('button');
  button.textContent = role;
  button.onclick = () => {
    for (const item of $('roles').children) {
      item.classList.toggle('on', item === button);
      item.setAttribute('aria-pressed', String(item === button));
    }
    let count = 0, all = 0;
    for (const card of $('chars').children) {
      const open = inSeason(card.dataset.char); all += open; card.hidden = !open || role !== '전체' && CHARS[card.dataset.char].role !== role;
      if (!card.hidden) count++;
    }
    $('count').textContent = count + ' / ' + all;
    markSel();
  };
  $('roles').append(button);
}
$('preview').onclick = () => {
  previewing = !previewing;
  $('preview').classList.toggle('on', previewing);
  $('preview').setAttribute('aria-pressed', String(previewing));
  $('preview').textContent = previewing ? '미리보기 종료' : '스킬 미리보기';
  markSel();
};
for (const id of rosterIds) {
  const b = document.createElement('button'), c = CHARS[id];
  b.className = 'char'; b.dataset.char = id; b.title = c.name+' · '+c.role;
  b.innerHTML = '<i></i><b>'+c.name+'</b><small></small>';
  artwork(b.firstChild,id);
  b.onclick = () => { if (banning()) { peek = id; send({ t: 'ban', char: id }); return markSel(); } if (previewing) return showBio(id); peek = owned(id) ? null : id; if (peek) return markSel(); sel.char = id; pick(); };
  $('chars').append(b);
}
let peek = null; // 아직 사지 않아 구경만 하는 캐릭터
const pick = () => { if (local && local.s.pl[myId]) local.s.pl[myId].ch = bag.ch; send({ t: 'pick', team: sel.team, char: sel.char }); markSel(); };
function markSel() {
  const id = sel.char || 'bolt';
  $('chosen').textContent = '내 선택 · ' + CHARS[id].name;
  showBio(peek || id);
  for (const b of $('chars').children) {
    b.classList.toggle('see', b.dataset.char === peek);
    b.classList.toggle('on', b.dataset.char === id);
    b.setAttribute('aria-pressed', String(b.dataset.char === id));
  }
}
const BONDS = window.bonds, frOf = id => bag.n['fr_' + id] || 0, frStep = n => BONDS.steps.filter(s => n >= s).length; // 친밀도(bonds.js): 그 캐릭터로 끝낸 경기 수, 몇 단계인가
let bioAt = 0;
function bioTab(n) { // 스킬, 소개, 친밀도 중 하나를 보여 준다. 다른 캐릭터를 눌러도 보던 쪽이 남는다
  bioAt = n; $('bio').classList.toggle('tell', n === 1); $('bio').classList.toggle('bond', n === 2); if (n === 2) bondUI($('bio').dataset.id || peek || sel.char || 'bolt');
  [...$('bioTabs').children].forEach((b, i) => { b.setAttribute('aria-pressed', String(i === n)); b.onclick = () => bioTab(i); });
}
function bondUI(id) {
  const n = frOf(id), lv = frStep(n), S = BONDS.steps, top = S.at(-1), next = S[lv], T = Object.values(TITLES).find(t => t.key === 'fr_' + id), box = $('skills').querySelector('.bondBox'), bar = tag('div', 'bar'), fill = tag('i');
  fill.style.width = Math.min(100, n / top * 100) + '%'; bar.append(fill, ...S.slice(0, -1).map(s => { const e = tag('u'); e.style.left = s / top * 100 + '%'; return e; }));
  const row = (i, h, text) => { const e = tag('section', lv > i ? '' : 'lock'); e.append(tag('b', '', h), tag('p', '', lv > i ? text : `${S[i]}경기를 함께하면 열립니다.`)); return e; };
  box.replaceChildren(tag('strong', '', BONDS.ranks[lv]), tag('small', '', `함께한 경기 ${n}번` + (next ? ` · 다음 단계까지 ${next - n}경기` : '')), bar, tag('small', '', '경기를 끝까지 하면 이겨도 져도 1씩 오릅니다.'), ...BONDS.rows.map((h, i) => row(i, h, BONDS[id][i])), row(3, `전용 칭호 “${T.n}”`, '받았습니다. 프로필의 친밀도 칭호에서 장착할 수 있습니다.'));
}
function showBio(id) {
  if ($('bio').dataset.id === id) return;
  $('bio').dataset.id = id;
  const c = CHARS[id];
  $('figure').style.backgroundImage = 'url('+fullArt(id)+')';
  $('skills').innerHTML = '<div class="callsign">'+id.toUpperCase()+'</div><h2>'+c.name+' <small>'+c.role+'</small></h2><p class="quote">“'+SEASON.says[id]+'”</p>'+(acct && rec ? '<p class="rec">숙련도 '+recOf(id).pt+(recOf(id).g ? ' · '+recOf(id).g+'경기 '+recOf(id).w+'승 · 킬뎃 '+kdOf(recOf(id))+' · 명중률 '+accOf(recOf(id)) : '')+'</p>' : '')+'<div id="bioTabs"><button>스킬</button><button>소개</button><button>친밀도</button></div><div class="bondBox"></div><dl>'+BIOS.rows.map((t,i) => '<dt>'+t+'</dt><dd>'+BIOS[id][i]+'</dd>').join('')+'</dl>'+Object.entries(c.ab).map(([key,[name,cd,desc]]) =>
    '<article><kbd>'+key+'</kbd><div><b>'+name+'</b><small>'+(key==='X'?'필살기':cd+'초')+'</small><p>'+desc+'</p></div></article>').join('');
  bioTab(bioAt);
  if (owned(id)) return;
  if (GIFT[id]) { const p = document.createElement('p'); p.className = 'rec'; p.textContent = `시즌 ${GIFT[id]}에서 3승하면 받습니다`; $('skills').children[2].after(p); return; }
  const b = document.createElement('button'), short = CHAR_COST - bag.c;
  b.className = 'cta'; b.disabled = short > 0; b.textContent = short > 0 ? `코어 ${short} 더 모으면 살 수 있음` : `코어 ${CHAR_COST}으로 사기`; b.onclick = () => buyChar(id);
  $('skills').children[2].after(b);
  if (!bag.pk) return;
  const p = document.createElement('button'); p.className = 'cta'; p.textContent = `선택권으로 받기 · ${bag.pk}장 있음`; b.className = 'or'; b.before(p); // 되돌릴 수 없어 두 번 누르게 한다
  p.onclick = () => { if (p.dataset.sure) return buyChar(id, true); p.dataset.sure = 1; p.textContent = `한 번 더 누르면 ${c.name} 받기`; };
}
const lobbyPanel=$('panel');
