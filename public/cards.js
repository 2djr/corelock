// 프로필 카드와 칭호의 목록. 번호는 저장되므로 카드도 칭호도 맨 뒤에만 붙이고, 있는 것의 순서를 바꾸지 않는다.
// 캐릭터 카드와 캐릭터 칭호의 번호는 101 + 캐릭터 순서(ids)다.
window.cardBook = (ids, name) => {
  // [이름, 그림, 등급, 흩날림, 두 번째 그림이 겹치는 모양(on: 밝은 곳의 빛, swap: 다른 장면)]
  const CARDS = {}, COST = [0, 100, 200, 500, 900, 1500], CHAR_PT = 300, MASTER_PT = 1000;
  [['코어록', 'core', 0], ['새벽 능선', 'ridge', 1], ['오로라', 'aurora', 1, 'star'], ['밤의 도시', 'neon', 1], ['벚꽃 언덕', 'blossom', 1, 'petal'], ['모래 언덕', 'dunes', 1], ['안개 숲', 'woods', 1, 'spark'], ['푸른 파도', 'wave', 1], ['유성우', 'meteor', 1, 'star'],
    ['천둥북', 'thunder', 3, 'spark', 'on'], ['심해등불', 'deep', 3, 'bubble', 'on'], ['은하수', 'galaxy', 3, 'star', 'on'], ['산군', 'tiger', 3, 'leaf', 'on'], ['비취궁', 'jade', 3, 'spark', 'on'], ['서리맥', 'frost', 3, 'snow', 'on'],
    ['구미호', 'fox', 4, 'petal', 'on'], ['천문의', 'orrery', 4, 'star', 'on'], ['불새', 'bird', 4, 'leaf', 'on'], ['화이트 크리스마스', 'xmas', 4, 'snow', 'on'], ['용오름', 'dragon', 4, 'bubble', 'on'],
    ['문폴', 'moon', 5, 'star', 'swap'], ['태양 불사조', 'sun', 5, 'spark', 'on']].forEach(([n, a, t, p, b], i) => { CARDS[i + 1] = { n, a, t, p, b, cost: COST[t] }; });
  // st: 지금까지의 기록 { g, w, k, d, a, sn, hn, wins 이겨 본 캐릭터 수, chars 가진 캐릭터 수, skins 가진 스킨 수, apex 초월 스킨 수, xmas, cards 가진 카드 수, pt(캐릭터) }
  // [이름, 등급, 값(숫자) 또는 [얻는 법, 지금 값, 목표]]
  const TITLES = {}, acc = st => st.sn ? st.hn / st.sn * 100 : 0;
  [['신입 요원', 0, 0], ['급식 1등', 0, 100], ['지각 대장', 0, 100], ['체육 부장', 0, 100], ['매점 단골', 0, 100], ['시험 기간', 1, 200], ['맨 뒷자리', 1, 200], ['야자 탈출', 1, 200], ['도서관의 유령', 1, 200], ['방과 후 영웅', 2, 400], ['전교 1등', 2, 400], ['졸업 예정자', 2, 400], ['전설의 전학생', 3, 800],
    ['첫 승리', 0, ['경기 1번 이기기', st => st.w, 1]], ['승리의 맛', 1, ['경기 10번 이기기', st => st.w, 10]], ['승부사', 2, ['경기 30번 이기기', st => st.w, 30]], ['우승 제조기', 3, ['경기 100번 이기기', st => st.w, 100]], ['살아 있는 전설', 4, ['경기 300번 이기기', st => st.w, 300]],
    ['사냥꾼', 1, ['50킬 하기', st => st.k, 50]], ['해결사', 2, ['300킬 하기', st => st.k, 300]], ['일당백', 3, ['1000킬 하기', st => st.k, 1000]], ['든든한 어깨', 1, ['도움 30번 하기', st => st.a, 30]], ['최고의 단짝', 2, ['도움 150번 하기', st => st.a, 150]], ['백전노장', 3, ['경기 100번 하기', st => st.g, 100]],
    ['매의 눈', 2, ['10경기 넘게 하고 명중률 30% 넘기', st => st.g < 10 ? 0 : acc(st), 30]], ['명사수', 3, ['20경기 넘게 하고 명중률 40% 넘기', st => st.g < 20 ? 0 : acc(st), 40]], ['불사신', 3, ['20경기 넘게 하고 킬뎃 2 넘기', st => st.g < 20 ? 0 : st.k / Math.max(1, st.d), 2]],
    ['팔방미인', 2, ['캐릭터 10명으로 이기기', st => st.wins, 10]], ['만능 요원', 4, ['캐릭터 30명으로 이기기', st => st.wins, 30]], ['드림팀 감독', 4, ['캐릭터 30명 모으기', st => st.chars, 30]],
    ['수집가', 1, ['총 스킨 20개 모으기', st => st.skins, 20]], ['큰손', 2, ['총 스킨 100개 모으기', st => st.skins, 100]], ['박물관장', 3, ['총 스킨 300개 모으기', st => st.skins, 300]], ['초월자', 5, ['초월 스킨 얻기', st => st.apex, 1]], ['산타의 친구', 4, ['화이트 크리스마스 스킨 받기', st => st.xmas, 1]], ['카드 수집가', 3, ['카드 15장 모으기', st => st.cards, 15]],
  ].forEach(([n, t, how], i) => { TITLES[i + 1] = { n, t, ...(Array.isArray(how) ? { how: how[0], now: how[1], goal: how[2] } : { cost: how }) }; });
  ids.forEach((id, i) => {
    CARDS[101 + i] = { n: name(id), a: id, t: 2, cost: COST[2], how: '숙련도 ' + CHAR_PT + '이면 무료', now: st => st.pt(id), goal: CHAR_PT };
    TITLES[101 + i] = { n: name(id) + ' 장인', t: 3, how: name(id) + ' 숙련도 ' + MASTER_PT, now: st => st.pt(id), goal: MASTER_PT };
  });
  const pic = n => 'art/card-' + n + '.webp';
  const has = (o, key, st, cs) => o.cost === 0 || !!cs[key] || !!o.goal && o.now(st) >= o.goal;
  return { CARDS, TITLES, pic, has };
};
