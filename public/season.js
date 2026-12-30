// 시즌: 이야기(6화), 캐릭터마다 한마디, 맵마다 한 줄, 예고 영상. 그림은 art/season-*.webp(tools/season_art.py)이고, 누가 볼 때만 받는다.
// 시즌 2부터는 그 시즌의 글과 영상만 다른 파일(season2.js~season5.js)에 두고 window.seasonNext로 넘긴다. 보여 주는 화면과 악기는 여기 것을 함께 쓴다.
// seasonNext: SEASON과 같은 글 + { key 읽은 화를 적는 이름, own 'art/season3-'처럼 이 시즌에만 있는 그림 앞말, pics 그 그림들, names 이야기에만 나오는 사람, last 마지막 말, scenes, draw(x, t, 그리는 도구), score, lay, LOOP }. draw가 없으면 예고 영상이 없는 시즌
window.seasonOf = NEXT => { // NEXT가 없으면 시즌 1
const ONE = {
  n: '시즌 1', name: '깨어난 코어', end: '2026-12-29', // 이날 밤 12시(한국 시간)까지
  about: '코어는 땅속에 잠든 푸른 수정입니다. 여섯 곳에 하나씩 있고, 도시의 불은 모두 코어에서 나옵니다. 코어록 요원들은 오랫동안 그 코어를 잠가 지켜 왔습니다. 12월의 어느 밤, 여섯 코어가 한꺼번에 꺼지기 전까지는요.',
  map: { depot: '정전이 시작된 곳', cross: '3초가 사라진 거리', garden: '두 편으로 갈라선 곳', harbor: '폭풍과 함께 열 명이 내린 곳', mill: '발소리가 끊긴 곳', park: '3초가 지나도 음악이 멈추지 않은 곳', summit: '서른한 번째 신호가 잡힌 곳', yard: '정전이 끝나고 다시 불이 켜진 운동장' },
  says: {
    bolt: '그날 밤 나는 창고에 있었어. 3초를 세면서.', spark: '코어가 꺼진 순간, 내 번개도 같이 꺼졌어. 처음 있는 일이야.', iron: '문이 열리든 닫히든, 앞에는 내가 선다.', blink: '3초 전으로 열두 번 돌아갔지. 그 3초만 없더군.',
    sona: '들어간 발소리는 하나. 나온 발소리는 둘이었어요.', arc: '정전? 나한테 말하지. 빛이라면 얼마든지 있는데.', veil: '안에서 누가 두드렸어. 너라면 그냥 지나갔겠어?', scout: '세 번 셌어. 신호는 서른하나야.',
    haze: '연기는 바람을 타지. 그런데 요즘은 땅에서 바람이 불어.', mist: '물이 떨리고 있어요. 1분에 스무 번, 정확하게.', frost: '설산 코어는 백 년 동안 얼어 있었다. 지금은 따뜻하다.', grav: '코어의 무게가 달라졌습니다. 딱 한 사람만큼 가벼워졌어요.',
    gard: '벽은 싸우라고 세우는 게 아니야. 식히라고 세우는 거지.', warden: '모르는 문은 열지 않는 겁니다. 제 스승도 그렇게 말했지요.', hawk: '내 덫에 아무것도 안 걸렸는데, 줄은 끊어져 있었다.', lumi: '다친 사람은 어느 편이든 내가 봐요. 그건 안 바뀌어요.',
    ember: '모르니까 열어 봐야죠. 겁난다고 덮어 둘 수는 없잖아요.', fuse: '진짜로, 이번엔 나 아니라니까!', howser: '그날 조명탄을 쐈다. 그림자가 하나 더 있었지.', mirror: '내 분신은 넷이야. 그런데 어제는 다섯이 달렸어.',
    pleat: '종이배를 접어 띄웠더니, 물길을 거슬러 코어 쪽으로 가더라.', tally: '장부가 안 맞아. 총 서른 자루를 빌려줬는데 서른한 자루가 돌아왔어.', nacre: '잠망경으로 바다 밑을 봤어. 거기도 푸른빛이 있던데.', kiln: '깨진 자리는 금으로 이으면 됩니다. 코어도 그럴까요?',
    spindle: '줄 하나로 다 이어져 있어. 한쪽을 당기면 여섯 곳이 흔들려.', ratchet: '기계는 이유 없이 안 멈춰. 누가 멈춘 거야.', chime: '종이 저절로 울렸어요. 똑, 똑, 똑, 세 번.', ink: '벽에 그린 적 없는 그림이 생겼어. 문 그림이야.',
    keel: '40년 배를 탔지만, 땅 밑에서 부는 폭풍은 처음이군.', moth: '등불은 거짓말을 못 해요. 숨어 있어도 그림자는 남거든요.', zero: '잠깐 문을 잡고 있었을 뿐이야. 3초쯤.', haru: '거기 누구 있어? 여기는 아직 저녁이야.', ferro: '온 공장의 쇠가 떨더군. 코어가 부르고 있어.', ordo: '왕좌는 앉는 자리가 아니다. 지키는 자리다.', sumbi: '숨 한 번만 참고 올게. 금방이야.', dan: '그날 벤 게 뭔지 나도 몰라. 칼에 금이 간 건 처음이었어.', geumeum: '그 밤에는 달이 없었지요. 제 그림자가 먼저 일어나 문을 보더군요.', kael: '하늘이 두 번 어두워졌다. 한 번은 내가 한 일이 아니다.', justia: '문이 저절로 열렸다는 증언은 기각합니다. 연 사람이 있습니다.', tempo: '무대가 흔들렸는데 관객이 없더라. 그럼 누가 박수를 쳤지?', ieum: '벽이 흔들리던데요. 문을 하나 달아 두면 덜 답답할 겁니다.', volto: '가면 여섯이 한꺼번에 문 쪽을 봤어. 누가 들어온 거지.', peony: '학을 천 마리 접으면 소원이 이루어진대. 지금 구백구십구 마리!', tundra: '추위는 사람을 고르지 않는다. 그래서 나도 고르지 않고 막는다.', lumen: '빛은 곧게만 간다고 누가 그래요?', mint: '배달 왔어! 문 말고 창문으로.', vega: '별 넷이 모이면 길을 잃지 않는다. 내가 첫 번째 별이다.', rivet: '무너진 것은 다시 세우면 된다. 사람부터 꺼내고!', morrow: '약속 시간보다 5분 일찍 오는 것이 예의입니다.', echo: '방금 그 소리, 두 번 났어. 하나는 메아리야.', palette: '회색 벽은 못 참지. 칠할 자리가 이렇게 많은데!', rift: '몸이 없으니 흔들려도 안 넘어져. 손은 어디 갔더라?', solene: '코어의 빛이 아무리 세도 해만은 못해. 온실은 내가 데운다.', nix: '절벽 위에서 줄을 잡고 있었어. 그날 밤 줄이 먼저 떨리더라.', vanta: '코어의 빛, 한 조각만 가져갈게. 티도 안 날걸?', ciel: '매는 벌써 봤대. 코어가 눈을 뜨는 걸.', anchor: '땅이 흔들려? 그럼 내가 벽이 되면 되지!', haven: '코어도 맥박이 있네요. 지금은 조금 빨라요.', hanul: '오라비, 땅이 북을 쳐! 누이, 그건 코어야.', corvin: '하늘의 돌을 훔치고 싶었는데, 저건 주머니에 안 들어가겠더군.', simji: '다섯 번째 칸이 비네. 다시 셀게.',
  },
  // 화마다: [맵, 제목, [말하는 사람('' = 이야기), 말, 일어나는 일, 바뀌는 배경, 읽는 모양]...]. 읽는 모양: letter 편지, diary 일기, file 기록, radio 무전, night 혼잣말, photo 사진(같은 모양이 이어지면 한 장에 쌓인다). 일: dark 불이 꺼짐, light 다시 켜짐, shake 흔들림, knock 두드림, tick 째깍
  eps: [
    ['depot', '3초', [
      ['', '12월의 어느 밤. 볼트는 창고에서 마지막 상자를 나르고 있었다.'],
      ['bolt', '퓨즈, 이 상자 왜 이렇게 무거워? 또 폭탄 넣었지.'],
      ['fuse', '아니야! 나도 폭탄 없는 날이 있어.'],
      ['', '그때 불이 꺼졌다. 창고만이 아니었다. 여섯 곳의 코어가 한꺼번에 꺼졌다.', 'dark'],
      ['bolt', '하나, 둘, 셋.'],
      ['fuse', '어, 켜졌다. 에이, 3초짜리 정전이네.', 'light'],
      ['bolt', '퓨즈. 구름다리가 왜 흔들려?', 'shake'],
      ['fuse', '진짜로, 이번엔 나 아니라니까!'],
      ['bolt', '알아. 바닥에 손 대 봐. 코어가 뛰고 있어. 심장처럼.'],
    ]],
    ['cross', '사라진 시간', [
      ['', '다음 날, 교차로. 블링크는 시계를 세 번째 닦고 있었다.'],
      ['sona', '선배는 3초 전으로 돌아갈 수 있잖아요. 정전 순간을 보고 오면 되지 않아요?'],
      ['blink', '갔지. 열두 번.'],
      ['sona', '뭐가 있었어요?'],
      ['blink', '아무것도. 그 3초만 없더군. 누가 가위로 오려 낸 것처럼.'],
      ['sona', '이상하네요. 저는 들었거든요.'],
      ['blink', '뭘 들었는데?'],
      ['sona', '발소리요. 코어가 있는 방으로 들어간 발소리가 하나.'],
      ['blink', '한 사람이 들어갔다. 그리고?'],
      ['sona', '나온 발소리는, 둘이었어요.'],
    ]],
    ['garden', '여는 쪽, 잠그는 쪽', [
      ['', '요원들이 정원에 모였다. 의견은 둘로 갈렸다.'],
      ['warden', '여섯 코어를 모두 잠급시다. 다시는 열리지 않게.'],
      ['ember', '안에서 뭔가 뛰고 있는데, 그냥 덮자고요?'],
      ['warden', '모르는 문은 열지 않는 겁니다.'],
      ['ember', '모르니까 열어 봐야죠.'],
      ['gard', '둘 다 목소리 낮춰요. 화분 떨려요.'],
      ['warden', '그럼 오래된 규칙대로 합시다. 다섯 대 다섯.'],
      ['ember', '여는 쪽은 장치를 설치하고.'],
      ['warden', '잠그는 쪽은 장치를 해체하고.'],
      ['gard', '절반이 지나면 자리를 바꾼다. 상대의 이유로도 싸워 봐야 하니까.'],
      ['', '그날부터 요원들은 두 편으로 나뉘어 싸웠다. 누가 어느 편에 설지는 매번 달라졌다.'],
    ]],
    ['harbor', '폭풍을 타고 온 배', [
      ['', '폭풍이 몰려온 밤, 배 한 척이 항구에 닿았다. 세모 배지를 단 열 명이 내렸다.', 'shake'],
      ['howser', '거기 서. 어디 소속이냐.'],
      ['keel', '같은 코어록이다. 먼 바다 지부. 우리 코어는 벌써 꺼졌어.'],
      ['howser', '꺼졌다고? 그럼 거기 사람들은?'],
      ['chime', '모두 무사해요. 그런데 꺼지기 전날 밤에 제 종이 저절로 울렸어요.'],
      ['howser', '종이야 바람에도 울리지.'],
      ['chime', '바람은 박자를 맞추지 않아요. 똑, 똑, 똑. 세 번이었어요.', 'knock'],
      ['keel', '문 두드리는 소리였지. 바다 밑바닥에서.'],
    ]],
    ['mill', '방직소의 발소리', [
      ['', '소나가 들은 발소리는 방직소에서 끊겼다. 모스가 등불을 들었다.'],
      ['moth', '나와요. 등불은 거짓말을 못 해요. 숨어 있어도 그림자는 남거든요.'],
      ['veil', '들켰네.'],
      ['mirror', '베일? 그날 코어가 있는 방에 들어간 게 너였어?'],
      ['veil', '응. 내가 문을 열었어.'],
      ['mirror', '도대체 왜?'],
      ['veil', '안에서 누가 두드렸거든. 너라면 그냥 지나갔겠어?', 'knock'],
      ['moth', '안에 누가 있었나요?'],
      ['veil', '아니. 비어 있었어. 그래서 문을 닫고 나왔지.'],
      ['mirror', '소나는 나온 발소리가 둘이라고 했어.'],
      ['veil', '난 혼자 나왔는데.'],
    ]],
    ['summit', '서른한 번째', [
      ['', '설산 꼭대기. 스카우트가 위성으로 모든 요원의 신호를 찾고 있었다.'],
      ['frost', '눈보라가 온다. 빨리 끝내.', 'shake'],
      ['scout', '거의 다 됐어. 스물여덟, 스물아홉, 서른. 전부 찾았다.'],
      ['frost', '그럼 내려가지.'],
      ['scout', '잠깐. 숫자가 하나 더 올라갔어.'],
      ['grav', '요원은 서른 명뿐입니다.'],
      ['scout', '세 번 셌어. 신호는 서른하나야.'],
      ['grav', '그 신호는 지금 어디에 있습니까?'],
      ['scout', '여기. 이 방 안에.'],
      ['', '그리고 불이 꺼졌다. 이번에도 딱 3초였다.', 'dark'],
    ]],
  ],
}, SEASON = NEXT || ONE;
const art = (n, B = SEASON) => (/^season\d/.test(n) ? 'art/' : B.pics?.includes(n) ? B.own : 'art/season-') + n + '.webp', nameOf = (id, B = SEASON) => B.names?.[id] || H.name(id);
let H = { name: id => id, sound: () => null }; // 화면(index.html)이 넘겨 주는 것: 캐릭터 이름, 소리 [ac, 내보낼 곳, 크기]
const $$ = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };

// ---- 이야기 ----
const seenIn = B => { try { return JSON.parse(localStorage[B.key || 'season1'] || '{}'); } catch { return {}; } };
function story(el) { // 이야기 목록: 화마다 플레이(story.js)와 읽기. 플레이할 임무는 시즌 1과 2에 있어서, 다음 시즌에도 두 목록을 아래에 남긴다
  const n = H.stars?.(), row = (B, [id, title, lines], i) => {
    const b = $$('div', 'ep' + (seenIn(B)[i] ? ' seen' : '')), who = [...new Set(lines.map(l => l[0]).filter(Boolean))], row = $$('div'), rd = $$('button', '', '이야기 읽기'), no = i + (B === ONE ? 0 : window.saga.PER), can = n && (B === ONE || B.key === 'season2'), open = can && window.saga.opened(n, no), v = can && n[window.saga.key(no)];
    b.style.backgroundImage = 'url(' + (B.pics?.includes(id) ? art(id, B) : 'art/thumb-'+id+'.webp') + ')'; b.append($$('small', '', i + 1 + '화' + (v ? ' · ' + window.saga.stars(v) : '')), $$('b', '', title), $$('span', '', who.map(w => nameOf(w, B)).join(', ')), row); rd.onclick = () => scene(i, el, 0, 99, null, B);
    if (can) { const go = $$('button', 'go', open ? v ? '다시 플레이' : '플레이' : `${i}화를 깨면 열립니다`); go.disabled = !open; go.onclick = () => H.play(no + 1); row.append(go); } row.append(rd); return b;
  };
  el.replaceChildren(...SEASON.eps.map((e, i) => row(SEASON, e, i)), ...[window.season2, ONE].filter(B => B && NEXT && B !== NEXT).flatMap(B => [$$('h3', '', `${B.n} 「${B.name}」`), ...B.eps.map((e, i) => row(B, e, i))]));
}
function scene(i, list, from = 0, to = 99, done, B = SEASON) { // from부터 to 앞까지의 대사. 스토리 모드에서는 임무 앞뒤로 나누어 보여 주고, 닫히면 done을 부른다
  const [m, title, all] = B.eps[i], lines = all.slice(from, to), d = $$('dialog', 'scene'), bg = $$('div', 'bg'), men = $$('div', 'men'), box = $$('button', 'say'), nm = $$('b'), tx = $$('p'), pg = $$('small'), shut = $$('button', 'shut', done ? '건너뛰기' : '닫기'), head = $$('h2', '', `${i + 1}화 · ${title}`), page = $$('div', 'page');
  bg.style.backgroundImage = `url(${art(m, B)})`; box.append(nm, tx, pg); d.append(bg, men, page, head, shut, box); page.setAttribute('aria-live', 'polite'); page.hidden = true; page.onclick = () => next(); d.setAttribute('aria-label', head.textContent); box.setAttribute('aria-live', 'polite'); d.onkeydown = e => e.stopPropagation(); document.body.append(d); // Esc가 첫 화면으로 돌아가는 키로도 읽히지 않게
  const cast = [...new Set(lines.map(l => l[0]).filter(Boolean))].map((id, k) => { const g = new Image(); g.src = art(id, B); g.alt = ''; g.className = k % 2 ? 'r' : 'l'; men.append(g); return [id, g]; });
  const seen = () => { try { localStorage[B.key || 'season1'] = JSON.stringify({ ...seenIn(B), [i]: 1 }); } catch {} };
  let k = -1, ended = false; const next = () => {
    if (ended) return d.close(); if (++k >= lines.length) { if (from + k >= all.length) seen(); if (done) return d.close(); ended = true; page.hidden = true; d.classList.remove('read'); const more = B.eps[i + 1]; nm.textContent = ''; tx.textContent = more ? `${i + 1}화 끝. 다음 이야기는 「${more[1]}」입니다.` : B.last || '시즌 1 끝. 서른한 번째는 누구일까요?'; pg.textContent = '눌러서 닫기'; return; }
    const [who, line, act, to, look = ''] = lines[k], say = line.replace('{me}', H.me?.() || '이름을 적지 않은 당신'); if (to) bg.style.backgroundImage = `url(${art(to, B)})`; nm.textContent = who ? nameOf(who, B) : ''; tx.textContent = say; pg.textContent = `${k + 1} / ${lines.length}`; box.classList.toggle('tale', !who); if (who) men.style.opacity = ''; else if (to) men.style.opacity = 0; // 새 그림이 나오면 다음 사람이 말할 때까지 그림만 보인다
    if (look !== (page.dataset.look || '')) { page.replaceChildren(); page.dataset.look = look; page.className = 'page ' + look; } page.hidden = !look; d.classList.toggle('read', !!look);
    if (look) { const p = $$('p'); if (look === 'photo') { const g = new Image(); g.src = art(to, B); g.alt = ''; p.append(g); } if (who) p.append($$('b', '', nameOf(who, B))); p.append(say); page.append(p); if (page.scrollHeight > page.clientHeight + 1) page.replaceChildren(p); tx.textContent = ''; pg.textContent += ' · 눌러서 계속'; } // 한 장이 다 차면 새 장으로 넘긴다
    if (who) { const side = cast.find(c => c[0] === who)[1].className[0]; for (const [id, g] of cast) if (g.className[0] === side) g.classList.toggle('on', id === who); }
    for (const [id, g] of cast) g.classList.toggle('dim', id !== who);
    if (act === 'dark') d.classList.add('dark'); if (act === 'light') d.classList.remove('dark');
    if (act) { bg.classList.remove('jolt'); void bg.offsetWidth; if (act === 'shake' || act === 'knock') bg.classList.add('jolt'); cue(act); }
  };
  box.onclick = next; shut.onclick = () => d.close(); d.onclose = () => { d.remove(); done ? done() : story(list); }; d.showModal(); box.focus(); next();
}

// ---- 소리: 파일 없이 만든다. 악기마다 (시각, 크기, ...)를 받아 c에 예약한다 ----
function band(c, dest) {
  const len = c.sampleRate * 2, nb = c.createBuffer(1, len, c.sampleRate), nd = nb.getChannelData(0); let sd = 7; for (let i = 0; i < len; i++) nd[i] = ((sd = sd * 16807 % 2147483647) / 1073741823.5) - 1;
  const ir = c.createBuffer(2, c.sampleRate * 2.4, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const a = ir.getChannelData(ch); for (let i = 0; i < a.length; i++) a[i] = ((sd = sd * 16807 % 2147483647) / 1073741823.5 - 1) * Math.exp(-i / c.sampleRate * 2.6); }
  const dry = c.createGain(), wet = c.createConvolver(), wg = c.createGain(); wet.buffer = ir; wg.gain.value = .32; dry.connect(dest); dry.connect(wet).connect(wg).connect(dest);
  const env = (t, a, h, r, v) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + a + h); g.gain.exponentialRampToValueAtTime(v * .001, t + a + h + r); g.gain.linearRampToValueAtTime(0, t + a + h + r + .01); return g; };
  const osc = (t, type, f0, f1, e, d) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + d); o.connect(e); o.start(t); o.stop(t + d + .05); return o; };
  const hiss = (t, d, type, f0, f1, q, e) => { const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = nb; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); s.connect(f).connect(e); e.connect(dry); s.start(t, t % 1); s.stop(t + d + .05); };
  const I = {
    drum(t, v) { const e = env(t, .003, .02, .7, v); osc(t, 'sine', 150, 46, e, .6); e.connect(dry); hiss(t, .12, 'lowpass', 1800, 300, 1, env(t, .002, .01, .1, v * .5)); },
    heart(t, v) { for (const [d, k] of [[0, 1], [.24, .7]]) { const e = env(t + d, .01, .03, .22, v * k); osc(t + d, 'sine', 88, 52, e, .28); osc(t + d, 'triangle', 176, 98, e, .2); e.connect(dry); } },
    knock(t, v) { const e = env(t, .001, .008, .16, v); osc(t, 'triangle', 330, 170, e, .16); osc(t, 'sine', 160, 92, e, .16); e.connect(dry); hiss(t, .05, 'bandpass', 1500, 700, 2, env(t, .001, .004, .05, v * 1.4)); },
    pad(t, d, v, ...fs) { const e = env(t, d * .3, d * .4, d * .3, v), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(420, t); f.frequency.linearRampToValueAtTime(1500, t + d * .7); e.connect(f).connect(dry); for (const h of fs) for (const k of [.996, 1.004]) osc(t, 'sawtooth', h * k, h * k, e, d); },
    pluck(t, v, h) { const e = env(t, .003, .01, .9, v); osc(t, 'triangle', h, h, e, .95); osc(t, 'sine', h * 2, h * 2, e, .95); e.connect(dry); },
    rise(t, d, v) { hiss(t, d, 'bandpass', 260, 5200, 1.2, env(t, d * .95, .01, .05, v)); },
    fall(t, v) { const e = env(t, .01, .1, 1.2, v); osc(t, 'sawtooth', 340, 36, e, 1.3); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; e.connect(f).connect(dry); },
    wind(t, d, v, f = 700) { hiss(t, d, 'bandpass', f * .6, f, .8, env(t, d * .3, d * .3, d * .4, v)); },
    boom(t, v) { const e = env(t, .004, .1, 1.7, v); osc(t, 'sine', 96, 30, e, 1.8); e.connect(dry); hiss(t, 1.4, 'lowpass', 2600, 90, .7, env(t, .003, .08, 1.3, v * .8)); },
    tick(t, v, h) { const e = env(t, .001, .004, .05, v); osc(t, 'square', h, h, e, .06); e.connect(dry); },
  }; return I;
}
function cue(act) { const s = H.sound(); if (!s) return; const [c, to, v] = s, g = c.createGain(); g.gain.value = v; g.connect(to); const I = band(c, g), t = c.currentTime + .02; if (act === 'dark') I.fall(t, .5); if (act === 'light') I.rise(t, .5, .3); if (act === 'shake') I.boom(t, .6); if (act === 'knock') for (const d of [0, .42, .84]) I.knock(t + d, .8); if (act === 'breath') { I.wind(t, 1.8, .3, 2800); [[0, 1568], [.18, 1865], [.42, 2489]].forEach(([d, h]) => I.pluck(t + d, .3, h)); } if (act === 'tick') { I.tick(t, .3, 900); I.tick(t + .16, .2, 620); } setTimeout(() => g.disconnect(), 5000); }

// ---- 예고 영상: 시각 t(초)만 넣으면 그 장면을 그린다. 1280x720 칸 기준 ----
const LEN = NEXT?.len || 50, W = 1280, HH = 720, FONT = '"Pretendard Variable", "Noto Sans KR", sans-serif', ICE = '#7df4e5', RED = '#ff5345', BLUE = '#58acff';
const SCENES = NEXT?.scenes || ['core', 'cross', 'garden', 'harbor', 'depot', 'summit', 'mill', 'cliff', 'beam', 'key'], CAST = NEXT?.cast || Object.keys(SEASON.says).filter(id => !['zero', 'haru', 'sumbi', 'ordo', 'simji', 'dan', 'geumeum', 'kael', 'justia', 'tempo', 'ieum', 'volto', 'peony', 'tundra', 'lumen', 'mint', 'vega', 'rivet', 'morrow', 'echo', 'palette', 'rift', 'solene', 'nix', 'vanta', 'ciel', 'anchor', 'haven', 'hanul', 'corvin'].includes(id)), pics = {}, dim = {};
const load = () => Promise.all([...SCENES, ...CAST].map(n => pics[n] ||= new Promise(r => { const g = new Image(); g.onload = () => r(pics[n] = g); g.onerror = () => r(pics[n] = null); g.src = art(n); })).concat(NEXT?.film ? pics.film ||= reel(NEXT.film) : []));
// 게임 안에서 찍은 필름(소리 없음). 통째로 받아 두고, 예고편의 시각에 맞춰 돌린다. 못 받거나 못 트는 브라우저에서는 null이고 그 장면은 그림으로 나온다
const reel = async url => { try { const r = await fetch(url); if (!r.ok) throw 0; const v = document.createElement('video'); v.muted = v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(await r.blob()); await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; }); return pics.film = v; } catch { return pics.film = null; } };
const frameAt = t => { const c = NEXT?.cuts?.find(c => t < c[1]); return c && [c[2] + Math.max(0, t - c[0]), t >= c[0]]; }; // [필름의 초, 지금 도는 중인지]. 쉬는 동안에는 다음 장면 앞에서 기다린다
const roll = t => { const v = pics.film, f = frameAt(t); if (!v?.play) return; if (!f) return v.pause(); if (Math.abs(v.currentTime - f[0]) > (f[1] ? .25 : .04) && !v.seeking) v.currentTime = f[0]; if (f[1] && v.paused) v.play().catch(() => {}); else if (!f[1] && !v.paused) v.pause(); };
const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, S = (t, a, b) => { t = cl((t - a) / (b - a)); return t * t * (3 - 2 * t); }, OUT = (t, a, d) => 1 - (1 - cl((t - a) / d)) ** 3, H1 = i => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
const tint = (n, col, a) => dim[n + col + a] ||= (() => { const g = pics[n], c = document.createElement('canvas'); c.width = g.width; c.height = g.height; const x = c.getContext('2d'); x.drawImage(g, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; })(); // 사람 그림에 색을 입혀 둔다
const WHO = [[0, -436], [22, -434], [36, -414], [36, -384], [26, -356], [17, -344], [20, -328], [58, -316], [86, -304], [98, -270], [106, -200], [116, -130], [120, -84], [108, -62], [96, -76], [94, -130], [80, -204], [70, -246], [62, -190], [66, -120], [84, -30], [100, 60], [60, 70]]; // 서른한 번째의 오른쪽 윤곽. 서른 명 누구도 닮지 않게 그렸다
function kit(x, t) { // 그 순간의 그리는 도구
  const fill = (c, a = 1) => { x.globalAlpha = a; x.fillStyle = c; x.fillRect(-60, -60, W + 120, HH + 120); x.globalAlpha = 1; }; // 흔들려도 가장자리가 안 비게 넉넉히
  const bg = (n, zoom, cx = .5, cy = .5, a = 1) => { const g = pics[n]; if (!g || a <= 0) return; x.globalAlpha = a; const w = W * zoom, h = HH * zoom; x.drawImage(g, (W - w) * cx, (HH - h) * cy, w, h); x.globalAlpha = 1; };
  const night = k => { x.globalCompositeOperation = 'multiply'; fill(`rgb(${255 - 205 * k | 0},${255 - 165 * k | 0},${255 - 115 * k | 0})`); x.globalCompositeOperation = 'source-over'; };
  const glow = (px, py, r, col, a) => { if (a <= 0) return; const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.4, `rgba(${col},${a * .35})`); g.addColorStop(1, `rgba(${col},0)`); x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); x.globalCompositeOperation = 'source-over'; };
  const man = (n, px, foot, h, o = {}) => { const g = o.col ? pics[n] && tint(n, o.col, o.k) : pics[n]; if (!g) return; const w = h * g.width / g.height; x.globalAlpha = o.a ?? 1; if (o.flip) { x.save(); x.translate(px, 0); x.scale(-1, 1); x.drawImage(g, -w / 2, foot - h, w, h); x.restore(); } else x.drawImage(g, px - w / 2, foot - h, w, h); x.globalAlpha = 1; };
  const say = (s, py, size, o = {}) => { const a = (o.in == null ? 1 : S(t, o.in, o.in + .35)) * (o.out == null ? 1 : 1 - S(t, o.out - .3, o.out)); if (a <= 0) return; x.globalAlpha = a; x.font = `${o.w || 800} ${size}px ${FONT}`; x.textAlign = o.al || 'center'; x.textBaseline = 'middle'; x.shadowColor = 'rgba(0,8,16,.9)'; x.shadowBlur = 16; x.fillStyle = o.col || '#fff9ec'; x.fillText(s, (o.x ?? W / 2), py + (o.in == null ? 0 : (1 - OUT(t, o.in, .5)) * 14)); x.shadowBlur = 0; x.globalAlpha = 1; };
  const bits = (n, f) => { for (let i = 0; i < n; i++) f(i, H1(i + 1), H1(i + 77), H1(i + 301)); };
  const embers = (a, col = '125,244,229') => bits(46, (i, p, q, r) => { const u = (t * (.05 + r * .09) + q) % 1; x.globalAlpha = a * Math.sin(u * Math.PI) * (.4 + r * .6); x.fillStyle = `rgb(${col})`; const s = 1.5 + r * 3; x.fillRect(p * W + Math.sin(t * .7 + i) * 26, HH - u * HH * 1.05, s, s); x.globalAlpha = 1; });
  const jolt = (at, k, d = .7) => { const u = t - at; if (u > 0 && u < d) x.translate(Math.sin(u * 71) * k * (1 - u / d), Math.cos(u * 57) * k * (1 - u / d)); };
  const flash = (at, d, col = '#e8fffb', k = 1) => { const u = t - at; if (u >= 0 && u < d) fill(col, k * (1 - u / d) ** 2); };
  const shade = () => { const g = x.createLinearGradient(0, 470, 0, HH); g.addColorStop(0, 'rgba(2,8,15,0)'); g.addColorStop(.7, 'rgba(2,8,15,.78)'); x.fillStyle = g; x.fillRect(-60, 470, W + 120, 310); }; // 밝은 그림 위의 글자가 읽히게
  const low = (s, a, b, o) => say(s, 610, 40, { in: a, out: b, ...o });
  const film = () => { const v = pics.film; if (!v?.play) return false; x.drawImage(v, 0, 0, W, HH); return true; };
  return { fill, bg, night, glow, man, say, bits, embers, jolt, flash, shade, low, film, pics, cl, S, OUT, H1, tint, CAST, W, HH, FONT };
}
function draw(x, t) {
  t = NEXT?.warp?.(t) ?? t; // 필름을 끼운 예고편: 그리는 쪽의 시각으로 옮긴다
  const K = kit(x, t), { fill, bg, night, glow, man, say, bits, embers, jolt, flash, shade, low } = K;
  x.save(); fill(NEXT?.ink || '#02080f');

  if (NEXT) NEXT.draw(x, t, K);
  else if (t < 4.6) { // 코어
    const z = 1.05 + t * .06; bg('core', z, .94, .46); const p = .5 + .5 * Math.sin(t * 2.1); glow(W * .925, HH * .47, 330, '60,220,210', .35 + p * .2); embers(.8); fill('#02080f', 1 - S(t, 0, 1.4));
    low('땅속에 잠든 푸른 수정, 코어.', 1, 4.4); fill('#02080f', S(t, 4.3, 4.6));
  } else if (t < 9) { // 밝은 세 도시
    const k = Math.min(2, Math.floor((t - 4.6) / 1.4667)), u = t - 4.6 - k * 1.4667; x.save(); bg(['cross', 'garden', 'harbor'][k], 1.12 - u * .04, [.2, .8, .5][k], .5); x.restore(); shade(); flash(4.6 + k * 1.4667, .35, '#fff', .75);
    low('여섯 도시의 불은 모두 코어에서 나왔다.', 4.9, 8.9);
  } else if (t < 13) { // 정전, 3초
    const u = t - 9; bg('harbor', 1.06, .5, .5); night(1); fill('#02080f', u < .5 ? (Math.sin(u * 60) > 0 ? .85 : .3) : 1);
    if (u > .5) for (let i = 0; i < 3; i++) { const a = u - .7 - i; if (a > 0 && a < 1) { x.globalAlpha = Math.sin(cl(a) * Math.PI) ** .6; x.font = `900 ${130 + a * 14}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff9ec'; x.fillText(i + 1, W / 2, 330); x.globalAlpha = 1; } }
    low('12월의 어느 밤, 3초 동안 모두 꺼졌다.', 9.8, 12.9);
  } else if (t < 18) { // 빛기둥
    const u = t - 13, up = OUT(t, 13.9, .5); jolt(13.9, 18, 1.1); const z = 1.16 - u * .02; bg('cliff', z, .7, .5); bg('beam', z, .7, .5, up * (.86 + .14 * Math.sin(t * 9)));
    const bx = (W - W * z) * .7 + W * z * .763; if (u > .9) { glow(bx, 420, 520, '70,230,220', .5 * (1 - S(t, 14, 16)) + .12); const r = (u - .9) * 900; x.globalAlpha = cl(1 - (u - .9) / 1.1); x.strokeStyle = ICE; x.lineWidth = 5; x.beginPath(); x.ellipse(bx, 500, r, r * .3, 0, 0, 7); x.stroke(); x.globalAlpha = 1; embers(1); }
    flash(13.9, .6); say('코어가 깨어났다', 330, 84, { in: 15, out: 17.8, w: 900, x: 470 });
  } else if (t < 25) { // 살아 움직이는 맵
    const k = Math.min(3, Math.floor((t - 18) / 1.75)), a = 18 + k * 1.75, u = t - a, n = ['depot', 'harbor', 'summit', 'mill'][k], z = 1.14 - u * .03;
    if (k) jolt(a, 10, .5); if (k === 3) jolt(a + .45, 20, 1); bg(n, z, .5, .4); night([.55, .8, .45, .5][k]);
    if (k === 0) { fill('#010409', Math.sin(u * 47) + Math.sin(u * 31) > .9 || u > 1.05 ? .93 : .1); if (u > 1.05) glow(640, 470, 460, '60,220,210', .22); }
    if (k === 1) { x.strokeStyle = 'rgba(200,235,250,.5)'; x.lineWidth = 2; x.beginPath(); bits(170, (i, p, q, r) => { const y = ((t * (1.6 + r) + q) % 1) * 820 - 60, X = p * 1500 - 60 - y * .22; x.moveTo(X, y); x.lineTo(X - 11, y + 46); }); x.stroke(); if (u % .8 < .09) fill('#dff6ff', .55); }
    if (k === 2) { fill('#dfe9f6', .16 + u * .16); x.fillStyle = '#fff'; bits(260, (i, p, q, r) => { x.globalAlpha = .5 + r * .5; const s = 2 + r * 6; x.beginPath(); x.ellipse(((p + t * (.7 + r * .8)) % 1) * 1380 - 50, ((q + t * .25) % 1) * 760 - 20 + Math.sin(t * 5 + i) * 12, s * 1.1, s * .55, .12, 0, 7); x.fill(); }); x.globalAlpha = 1; }
    if (k === 3 && u > .35) { // 구름다리가 떨어진다
      const v = u - .35, g = pics.mill, sx = .47, sy = .27, sw = .37, sh = .22; const X = (W - W * z) * .5 + W * z * sx, Y = (HH - HH * z) * .4 + HH * z * sy, w = W * z * sw, h = HH * z * sh; const dust = (n, al, size) => bits(n, (i, p, q, r) => { const R = size * (.6 + r * .8) + v * 60, G = x.createRadialGradient(0, 0, 0, 0, 0, R); G.addColorStop(0, `rgba(118,102,90,${al})`); G.addColorStop(1, 'rgba(118,102,90,0)'); x.save(); x.translate(X + p * w + (p - .5) * v * 200, Y + h * (.12 + q * .8) + v * 70 * q); x.fillStyle = G; x.fillRect(-R, -R, R * 2, R * 2); x.restore(); }); dust(46, .42 * cl(v * 9), 78);
      for (const s of [0, 1]) if (g) { x.save(); x.translate(X + w * (.25 + s * .5), Y + h / 2 + v * v * 520); x.rotate((s ? -1 : 1) * v * .55); x.drawImage(g, (sx + s * sw / 2) * g.width, sy * g.height, sw / 2 * g.width, sh * g.height, -w / 4, -h / 2, w / 2, h); x.restore(); }
      dust(16, .22 * cl(v * 5), 60);
    }
    shade(); say(['불이 꺼지고', '폭풍이 치고', '눈보라가 몰려오고', '길이 무너진다'][k], 600, 54, { in: a + .1, w: 900 }); flash(a, .18, '#fff', .5);
  } else if (t < 32.5) { // 여는 쪽과 잠그는 쪽
    const u = t - 25, l = OUT(t, 25, .55), r = OUT(t, 26.9, .55), half = (left, k, body) => { x.save(); x.beginPath(); const e = 90; if (left) { x.moveTo(0, 0); x.lineTo(W / 2 + e, 0); x.lineTo(W / 2 - e, HH); x.lineTo(0, HH); } else { x.moveTo(W / 2 + e + 7, 0); x.lineTo(W, 0); x.lineTo(W, HH); x.lineTo(W / 2 - e + 7, HH); } x.clip(); x.translate((left ? -1 : 1) * (1 - k) * 760, 0); body(); x.restore(); };
    const wall = (n, c1, c2) => { bg(n, 1.25 - u * .01, .5, .5); x.globalCompositeOperation = 'multiply'; x.fillStyle = c1; x.fillRect(-W, 0, W * 3, HH); x.globalCompositeOperation = 'source-over'; const g = x.createLinearGradient(0, 0, 0, HH); g.addColorStop(0, c2 + '00'); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(-W, 0, W * 3, HH); };
    const crowd = (ids, x0, dx, col, at) => ids.forEach((id, i) => { const a = OUT(t, at + i * .16, .45); man(id, x0 + dx * i, 700 + (1 - a) * 60, 470, { a, col, k: .5 }); });
    half(true, l, () => { wall('garden', '#a5382f', '#2a0506'); crowd(['howser', 'fuse', 'spark', 'veil', 'ink'], 40, 108, '#3a0808', 29.2); man('ember', 315 - u * 5, 1080 - S(t, 29, 29.6) * 300, 1040 - S(t, 29, 29.6) * 400); });
    half(false, r, () => { wall('garden', '#2f5fa8', '#04122c'); crowd(['iron', 'frost', 'gard', 'keel', 'grav'], 1240, -108, '#06142e', 29.2); man('warden', 965 + u * 5, 1070 - S(t, 29, 29.6) * 290, 1030 - S(t, 29, 29.6) * 390); });
    say('“모르니까 열어 봐야죠.”', 610, 38, { in: 25.5, out: 29.2, x: 232 }); say('“모르는 문은 열지 않는 겁니다.”', 610, 38, { in: 27.2, out: 29.2, x: 960 });
    say('여는 쪽', 84, 58, { in: 29.4, x: 250, col: '#ffb4a8', w: 900 }); say('잠그는 쪽', 84, 58, { in: 29.4, x: 1030, col: '#b9d9ff', w: 900 }); flash(29.2, .3, '#fff', .6); fill('#02080f', S(t, 32.2, 32.5));
  } else if (t < 38) { // 발소리
    const u = t - 32.5; bg('core', 1.2 - u * .012, .5, .8); night(.3);
    const foot = (px, py, s, a) => { x.globalAlpha = a; x.fillStyle = ICE; x.beginPath(); x.ellipse(px, py, 7 * s, 15 * s, 0, 0, 7); x.ellipse(px, py + 22 * s, 5.5 * s, 7 * s, 0, 0, 7); x.fill(); x.globalAlpha = 1; };
    const walk = (cx, at, back) => { for (let i = 0; i < 9; i++) { const j = back ? 8 - i : i, q = j / 8, s = 1.5 - q * .95, a = cl((t - at - i * .17) * 6); foot(cx + (640 - cx) * q * .8 + (i % 2 ? 1 : -1) * 15 * s, 560 - q * 230, s * .9, a * .95); } };
    glow(640, 300, 240, '60,220,210', .5 + .1 * Math.sin(t * 5)); x.fillStyle = 'rgba(190,255,248,.9)'; const op = S(t, 34, 34.3); x.fillRect(640 - 34 * (.12 + op), 205, 68 * (.12 + op), 132);
    walk(640, 32.7, false); if (t > 35.1) { walk(520, 35.1, true); walk(760, 35.35, true); }
    if (t < 35) say('들어간 발소리는 하나.', 640, 42, { in: 32.9, out: 35 }); else say('나온 발소리는, 둘.', 640, 42, { in: 35.2, out: 37.8 }); embers(.6); fill('#02080f', S(t, 37.6, 38));
  } else if (t < 45) { // 서른 명, 그리고 하나 더
    const u = t - 38, n = Math.min(30, Math.floor(u / .085)), end = t > 42.2; bg('cliff', 1.1, .3, .4); fill('#02080f', .55); if (end) jolt(42.2, 12, .5);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) { const k = r * 10 + i; if (k >= n) continue; const a = OUT(u, k * .085, .3), h = 262 + r * 44; man(CAST[k], 90 + i * 122 + (r === 1 ? 24 : 0), 352 + r * 166 + (1 - a) * 30, h, { a, col: '#03202c', k: end ? .86 : .3 - r * .1 }); }
    const g = x.createLinearGradient(0, 480, 0, HH); g.addColorStop(0, 'rgba(2,8,15,0)'); g.addColorStop(1, 'rgba(2,8,15,.96)'); x.fillStyle = g; x.fillRect(0, 480, W, 240);
    if (end) { // 서른한 번째: 그림자뿐이다
      const a = OUT(t, 42.2, .5); fill('#02080f', .45 * a); glow(640, 330, 430, '60,220,210', .6 * a); x.save(); x.translate(640, 640); x.scale(1.02 + (t - 42.2) * .03, 1.02 + (t - 42.2) * .03); x.fillStyle = '#01060b'; x.shadowColor = ICE; x.shadowBlur = 26; x.globalAlpha = a; x.beginPath(); [...WHO, ...WHO.map(([a, b]) => [-a, b]).reverse()].forEach(([a, b], i, all) => { const [c, d] = all[(i + 1) % all.length]; i ? x.quadraticCurveTo(a, b, (a + c) / 2, (b + d) / 2) : x.moveTo((a + c) / 2, (b + d) / 2); }); x.closePath(); x.fill(); x.restore(); x.globalAlpha = 1;
    }
    if (!end) { say('요원은 서른 명.', 640, 46, { in: 40.4 }); if (n) say(String(n), 590, 46, { col: ICE, out: 40.7 }); } else say('신호는 서른한 개.', 640, 50, { in: 42.4, out: 44.9, w: 900 }); fill('#02080f', S(t, 44.7, 45));
  } else if (t < 46.9) for (const d of [45.2, 45.65, 46.1]) { const a = t - d; if (a > 0 && a < .4) { x.globalAlpha = 1 - a / .4; x.strokeStyle = ICE; x.lineWidth = 3; x.beginPath(); x.arc(W / 2, HH / 2, 30 + a * 420, 0, 7); x.stroke(); x.globalAlpha = 1; } } // 똑, 똑, 똑
  else { // 제목
    const u = t - 46.9; jolt(46.9, 14, .7); bg('key', 1.12 - OUT(t, 46.9, 3.1) * .1, 1, .3); embers(1); const g = x.createLinearGradient(0, 0, 760, 0); g.addColorStop(0, 'rgba(2,12,20,.9)'); g.addColorStop(1, 'rgba(2,12,20,0)'); x.fillStyle = g; x.fillRect(0, 0, W, HH); flash(46.9, .6);
    say('CORELOCK', 270, 92, { in: 47.1, x: 70, al: 'left', w: 900 }); say(`${SEASON.n}  ${SEASON.name}`, 362, 46, { in: 47.5, x: 74, al: 'left', col: ICE }); say('서른한 번째는 누구인가', 424, 26, { in: 48, x: 76, al: 'left', w: 600 }); fill('#02080f', S(t, 49.7, 50));
  }
  x.restore(); x.fillStyle = '#000'; x.fillRect(0, 0, W, 46); x.fillRect(0, HH - 46, W, 46);
}
function score(c, dest, from = 0) { // 장면에 맞춘 음악과 소리. from초부터 (끊었다 이을 때)
  const I = band(c, dest), t0 = c.currentTime + .05 - from, D = 73.4, at = (t, f, ...a) => { if (t >= from) I[f](t0 + t, ...a); }; if (NEXT) return NEXT.score(at);
  at(0, 'pad', 5, .05, D, D * 1.5); at(.4, 'wind', 4, .05, 500); [2.2, 2.9, 3.6].forEach((t, i) => at(t, 'pluck', .16, [587, 698, 880][i]));
  at(4.6, 'pad', 4.4, .07, D, D * 1.5, D * 2, D * 2.4); [4.6, 6.07, 7.53].forEach(t => at(t, 'drum', .35)); [587, 698, 880, 1047, 880, 698, 784, 1175].forEach((h, i) => at(4.6 + i * .53, 'pluck', .15, h));
  at(9, 'fall', .6); for (const t of [9.7, 10.7, 11.7]) at(t, 'heart', .75); at(12.4, 'rise', 1.5, .4);
  at(13.9, 'boom', 1); at(13.9, 'pad', 4.4, .1, D / 2, D, D * 1.5, D * 2.38); for (const t of [14.9, 15.9, 16.9]) at(t, 'heart', .5); at(17, 'rise', 1, .25);
  for (let i = 0; i < 28; i++) at(18 + i * .25, i % 7 === 0 ? 'drum' : 'tick', i % 7 === 0 ? .9 : .05, 180 + i % 4 * 60); at(18, 'pad', 7, .09, D / 2, D, D * 1.19); at(19.05, 'fall', .3); at(19.75, 'wind', 2, .3, 1500); at(21.5, 'wind', 2, .34, 900); at(23.7, 'boom', .9);
  at(25, 'boom', .6); at(25, 'pad', 4, .06, D, D * 1.5); at(26.9, 'boom', .6); at(29.2, 'boom', .8); at(29.2, 'pad', 3.2, .1, D, D * 1.19, D * 1.5, D * 2); for (let i = 0; i < 12; i++) at(29.2 + i * .25, 'drum', i % 3 ? .35 : .8);
  at(32.6, 'wind', 5, .05, 400); for (let i = 0; i < 9; i++) { at(32.7 + i * .17, 'tick', .1, 130); at(35.1 + i * .17, 'tick', .1, 130); at(35.35 + i * .17, 'tick', .09, 98); } at(34, 'pluck', .14, 1175); at(37, 'rise', 1, .2);
  for (let i = 0; i < 30; i++) at(38 + i * .085, 'tick', .07, 300 + i * 22); at(38, 'pad', 4.2, .08, D, D * 1.5, D * 1.78); at(40.6, 'drum', .7); at(42.2, 'boom', .9); at(42.2, 'pad', 2.8, .08, D / 2, D * .53, D * 1.06);
  for (const t of [45.2, 45.65, 46.1]) at(t, 'knock', 1.2); at(46.9, 'boom', 1.1); at(46.9, 'pad', 3.1, .11, D / 2, D, D * 1.5, D * 2, D * 2.38); [587, 880, 1175].forEach((h, i) => at(47.5 + i * .25, 'pluck', .2, h));
}
// 로비 음악: 파일 없이 만든다. 심장 소리 위에 잔잔한 화음, 여덟 마디씩 세 부분(잔잔함, 흐름, 가락). 마지막은 처음의 레 단조로 이어진다
const LOOP = NEXT?.LOOP || 76.8, TAIL = 6, TRATE = 22050, hz = n => 440 * 2 ** ((n - 69) / 12);
const CHORDS = [[50, 57, 62, 65], [46, 53, 58, 62], [53, 57, 60, 65], [48, 55, 60, 64], [50, 57, 62, 65], [46, 53, 58, 62], [43, 55, 58, 62], [45, 57, 61, 64], [46, 53, 58, 62], [48, 55, 60, 64], [50, 57, 62, 65], [45, 57, 61, 64]];
const AIR = [[0, 74], [3, 77], [4, 81], [7, 79], [8, 76], [11, 79], [12, 84], [15, 82], [16, 81], [19, 77], [20, 74], [23, 77], [24, 76], [27, 73], [28, 69]]; // 셋째 부분의 가락: [박, 음]
function lay(I) {
  if (NEXT) return NEXT.lay(I, hz);
  CHORDS.forEach((c, i) => { const t = i * 6.4, part = i >> 2;
    I.pad(t, 8.4, .05, ...c.map(hz)); I.heart(t, .3); I.heart(t + 3.2, .22);
    if (!part) [0, 3, 6, 8, 11].forEach((k, j) => I.pluck(t + k * .4, .09, hz(c[[1, 3, 2, 3, 2][j]] + 12)));
    else for (let k = 0; k < 16; k++) { I.pluck(t + k * .4, k % 4 ? .045 : .075, hz(c[[0, 1, 2, 3, 2, 1, 3, 2][k % 8]] + 12)); if (k % 4 === 2) I.tick(t + k * .4, .012, 1900); if (k % 8 === 0) I.drum(t + k * .4, .16); }
    if (i % 4 === 3) I.wind(t + 2.4, 4, .05, 1600); });
  for (const [b, n] of AIR) I.pluck(51.2 + b * .8, .13, hz(n));
}
async function tune() { // 앞 TAIL초를 끝의 여운에 겹쳐 두어, TAIL부터 LOOP + TAIL까지 되풀이하면 이음매가 없다
  const c = new OfflineAudioContext(2, (LOOP + TAIL) * TRATE, TRATE), g = c.createGain(); g.gain.value = .35; g.connect(c.destination); lay(band(c, g)); const b = await c.startRendering();
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch), n = Math.round(LOOP * TRATE); for (let i = n; i < d.length; i++) d[i] += d[i - n]; } return b;
}
async function trailer(_, once) { // once: 첫 공개. 틀어도 되면 true가 되는 약속을 넘기면, 끝까지 봤거나 건너뛰었을 때 true를 돌려준다
  const d = $$('dialog', 'trailer'), cv = $$('canvas'), shut = $$('button', 'shut', once ? '건너뛰기' : '닫기'), wait = $$('p', '', '예고 영상을 불러오는 중'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `${SEASON.n} ${SEASON.name} 예고 영상`); cv.hidden = true; d.append(cv, wait, shut); d.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') done = true; }; document.body.append(d);
  once?.then(ok => ok || d.close());
  const snd = H.sound(); let g, raf = 0, off = false, done = false; shut.onclick = () => { done = true; d.close(); }; d.onclose = () => { off = true; cancelAnimationFrame(raf); g?.disconnect(); pics.film?.pause?.(); d.remove(); for (const k in dim) delete dim[k]; }; d.showModal(); d.tabIndex = -1; (once ? d : shut).focus(); // 첫 공개는 스페이스로 시작하려다 건너뛰지 않게
  const late = once && setTimeout(() => d.close(), 40000); // 그림을 못 받으면 가두지 않고 첫 화면을 보여 준다
  await Promise.all([load(), document.fonts?.load(`900 40px ${FONT}`, '코어가 깨어났다' + SEASON.name).catch(() => {}), once]); clearTimeout(late); if (!d.open) return done;
  if (once && snd && snd[0].state !== 'running') { // 브라우저는 한 번 눌러야 소리를 내 준다
    wait.textContent = '화면을 누르면 예고 영상이 시작됩니다'; await new Promise(r => { d.onclick = r; d.addEventListener('keydown', e => e.key !== 'Escape' && r()); d.addEventListener('close', r); });
    if (d.open) await Promise.race([snd[0].resume(), new Promise(r => setTimeout(r, 500))]); if (!d.open) return done;
  }
  const k = Math.min(1.5, Math.max(.75, innerWidth * Math.min(devicePixelRatio, 1.5) / W)); cv.width = W * k; cv.height = HH * k; const x = cv.getContext('2d', { alpha: false }); x.imageSmoothingQuality = 'medium'; wait.remove(); cv.hidden = false;
  if (snd) { g = snd[0].createGain(); g.gain.value = snd[2] * .5; g.connect(snd[1]); score(snd[0], g); }
  const t0 = performance.now() + 50; const tick = () => { const t = (performance.now() - t0) / 1000; if (t >= LEN) { done = true; return d.close(); } x.setTransform(k, 0, 0, k, 0, 0); roll(t); draw(x, Math.max(0, t)); raf = requestAnimationFrame(tick); }; tick();
  if (once) return new Promise(r => d.addEventListener('close', () => r(done)));
}
const shut = () => { for (const d of document.querySelectorAll('dialog.scene, dialog.trailer')) d.close(); }; // 경기가 시작되면 화면이 부른다
return { ...SEASON, story, scene, trailer: NEXT && !NEXT.draw ? null : trailer, shut, draw, score, load, frameAt, reelOf: () => pics.film, LEN, tune, lay, LOOP, TAIL, hook: o => { H = o; } };
};
{ const no = +/[?&]story=(\d+)/.exec(location.search)?.[1]; window.season = window.seasonOf(no ? no > 6 && window.season2 || null : window.seasonNext); } // 스토리 모드는 시즌이 바뀌어도 그 화가 있는 시즌의 글을 쓴다
