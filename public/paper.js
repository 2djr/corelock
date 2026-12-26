// 주간 신문의 글과 지면. 무엇을 싣는지는 서버(weekly.js)가 정하고, 여기서는 받은 것을 기사로 쓴다. 이름은 다른 사람이 적은 글이라 textContent로만 넣는다
window.paperKit = ({ char, map, full, view }) => {
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
  const day = t => { const d = new Date(t + 9 * 3600000); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };
  const to = (a, b) => `${a}대${b}${/[036]$/.test(b) ? '으로' : '로'}`; // 숫자를 읽을 때의 받침
  const end = ({ sc: [a, b] }) => a > b ? `경기는 ${to(a, b)} 이겼습니다.` : `경기는 ${to(a, b)} 졌지만 이 장면은 남았습니다.`;
  // 장면 종류(rules.js weekNews) -> [제목, 본문]. o: 이름 nm, 장면 x
  const ACT = {
    ace: ({ nm, x }) => [x.vs > 1 ? `${nm}, 혼자 남아 ${x.n}명을 모두 잡다` : `${nm}, 한 라운드에 ${x.n}명을 모두 잡다`, `${where(x)} 상대 팀 ${x.n}명이 전부 ${nm} 선수에게 쓰러졌습니다. ` + (x.vs > 1 ? `우리 편이 모두 쓰러져 1대${x.vs}${x.vs === 3 ? '이' : '가'} 된 뒤에 나온 에이스입니다. ` : '에이스입니다. ') + end(x)],
    cl: ({ nm, x }) => [`${nm}, 1대${x.vs}${x.vs === 3 ? '을' : '를'} 뒤집다`, `${where(x)} 혼자 남은 ${nm} 선수가 상대 ${x.vs}명을 두고 라운드를 가져왔습니다. ${end(x)}`],
    cb: ({ nm, x }) => [`${x.n}점 뒤지던 ${nm} 팀, 역전승`, `${where(x)} ${nm} 선수의 팀은 한때 ${x.n}점을 뒤졌습니다. 그래도 끝까지 따라붙어 ${to(...x.sc)} 이겼습니다.`],
    dl: ({ nm, x }) => [`${nm}, 터지기 5초 전에 해체`, `${where(x)} 장치가 터지기까지 5초도 남지 않았을 때 ${nm} 선수가 해체를 끝냈습니다. ${end(x)}`],
    mk: ({ nm, x }) => [`${nm}, 한 경기 ${x.n}킬`, `${where(x)} ${nm} 선수의 ${x.n}킬은 이번 호에서 한 경기 최고 기록입니다. ${end(x)}`],
    nd: ({ nm, x }) => [`${nm}, 한 번도 쓰러지지 않다`, `${where(x)} ${nm} 선수는 ${x.n}킬을 하는 동안 한 번도 쓰러지지 않았습니다. ${end(x)}`],
    pw: ({ nm, x }) => [`${nm} 팀, ${x.sc[0]}대0 완승`, `${where(x)} ${nm} 선수의 팀이 라운드를 하나도 내주지 않고 이겼습니다.`],
    ot: ({ nm, x }) => [`${x.n}라운드까지 간 연장전, ${nm} 팀 승리`, `${where(x)} 두 팀은 ${x.n}라운드까지 싸웠고, ${nm} 선수의 팀이 ${to(...x.sc)} 이겼습니다.`],
  };
  const where = x => `맵 ${map(x.m)}, 캐릭터 ${char(x.c)}.`;
  const TOP = { w: ['승리', '승'], k: ['킬', '킬'], hs: ['머리 킬', '킬'], dm: ['상대에게 준 피해', ''], a: ['도움', '번'], fb: ['라운드 첫 킬', '번'] };
  const photo = o => { const f = el('figure', 'ph'), img = (cls, src) => { const i = el('img', cls); i.alt = ''; i.loading = 'lazy'; i.draggable = false; i.src = src; f.append(i); }; img('bg', view(o.x.m)); img('who', full(o.x.c)); return f; };
  const act = (o, cls = '') => { const [t, p] = ACT[o.k](o); return el('article', cls, el('h3', '', t), photo(o), el('p', '', p)); };
  return d => { // d: /api/weekly의 답
    const acts = d.acts.filter(o => ACT[o.k]), now = d.no === d.last, head = el('header', '', el('h2', '', '코어록 신문'), el('p', '', el('span', '', `제${d.no}호`), el('span', '', `${day(d.from)} ~ ${day(d.from + 6 * 864e5)}`), el('span', '', now ? '이번 주, 계속 바뀝니다' : '다 나온 신문')));
    if (!d.n) return [head, el('p', 'none', now ? '아직 실을 소식이 없습니다. 사람끼리 한 경기를 끝내면 첫 기사가 실립니다.' : '이 주에는 사람끼리 한 경기가 없었습니다.')];
    const tops = el('aside', 'tops', el('h3', '', now ? '이번 주 최고 기록' : '이 주의 최고 기록'), ...d.tops.map(([k, L]) => el('section', '', el('h4', '', TOP[k][0]), el('ol', '', ...L.map(o => el('li', o.me ? 'me' : '', el('span', '', o.nm + (o.me ? ' (나)' : '')), el('b', '', o.v.toLocaleString() + TOP[k][1])))))));
    const list = (L, name, unit) => L.map(([k, n]) => `${name(k)} ${n}${unit}`).join(', '), foot = el('footer', '', el('p', '', el('b', '', '사람끼리 한 경기 '), `${d.n}판, 나온 사람 ${d.men}명`), el('p', '', el('b', '', '많이 고른 캐릭터 '), list(d.chs, char, '번')), el('p', '', el('b', '', '많이 한 맵 '), list(d.maps, map, '판')));
    const lead = acts[0] ? act(acts[0], 'top') : el('article', 'top', el('h3', '', `이번 호의 경기는 ${d.n}판`), el('p', '', '1면에 실을 장면은 아직 없습니다. 에이스, 혼자 남아 이긴 라운드, 역전승이 나오면 이 자리에 실립니다.'));
    return [head, el('div', 'front', el('div', '', lead, ...acts.slice(1, 2).map(o => act(o, 'next'))), tops), ...acts.length > 2 ? [el('div', 'more', ...acts.slice(2).map(o => act(o)))] : [], foot];
  };
};
