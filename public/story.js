// 스토리 모드: 시즌 1 「깨어난 코어」와 시즌 2 「거꾸로 선 도시」를 여섯 화씩 혼자 AI와 플레이한다. 주소 ?solo=1&story=1~6(시즌 1), 7~12(시즌 2). 규칙은 진짜 경기(rules.js)의 것을 그대로 쓰고, 라운드 끝과 봇의 생각만 여기 것으로 바꾼다.
// 이야기 글은 season.js와 season2.js의 eps에 있고, 여기에는 임무만 있다. 화마다 cut 앞의 대사는 임무 전에, 뒤의 대사는 임무가 끝난 뒤에 나온다.
// 자리는 모두 게임 안의 진짜 좌표다(맵의 원래 크기에 1.3을 곱한 것). test.js가 벽 속이 아닌지, 걸어서 갈 수 있는지 본다.
{
// 잔상: hp 체력, spd 걸음, acc 맞힐 확률, burst 이어 쏘는 수, rest 쉬는 시간, reach 알아보는 거리, near 이만큼 다가와서 싸운다
const KIND = {
  roam: { n: '잔상', hp: 55, w: 'pistol', spd: 95, acc: .34, burst: 2, rest: 900, reach: 700 },
  rush: { n: '달리는 잔상', hp: 70, w: 'smg', spd: 150, acc: .22, burst: 5, rest: 900, reach: 560, near: 150 },
  gun: { n: '총 든 잔상', hp: 100, w: 'rifle', spd: 105, acc: .26, burst: 3, rest: 1000, reach: 900 },
  big: { n: '큰 잔상', hp: 260, w: 'lmg', spd: 85, acc: .2, burst: 8, rest: 1300, reach: 800, near: 320 },
  boss: { n: '뒤섞인 잔상', hp: 1800, w: 'rifle', spd: 110, acc: .28, burst: 4, rest: 900, reach: 1100, near: 260, cast: 1 },
};
const LEVEL = [['쉬움', '잔상의 공격이 약합니다. 처음이면 이것을 고르세요.', .35, .8], ['보통', '숨을 곳을 찾으며 싸워야 합니다.', .6, 1], ['어려움', '진짜 경기만큼 아픕니다.', 1, 1.25]]; // 이름, 설명, 내가 받는 피해, 잔상 체력
// 단계 k: go 가기, use F 누르고 있기(sec초), collect 조각 모으기, kill 모두 물리치기, hold 코어 지키기, chase 따라가기, boss, duel 다섯 대 다섯.
// sec: go와 collect에서는 제한 시간(초), n: 그 막대나 지킬 것의 이름, lost: 시간이 다 됐을 때의 글, still: 가만히 서 있으면 몸이 굳는다(체력이 준다), hp: 우두머리의 체력(없으면 KIND의 값)
// waves: 차례로 나오는 잔상 [종류, x, y, 하는 일(hunt 쫓아온다, 없으면 그 자리를 지킨다)]. say: 시작할 때 무전, mid: 그 차례가 나올 때 무전, lv: 그동안의 사건
const EPS = [
  { cut: 8, hero: 'bolt', gun: 'rifle', map: 'depot', pals: ['fuse'], cast: ['bolt', 'fuse', 'iron'], start: [230, 900, 0], par: 210, goal: '정전의 원인을 찾아 창고 코어까지 가세요.', steps: [
    { k: 'go', t: '창고 가운데로 가기', p: '바닥의 빛을 따라가세요.', at: [1150, 930], say: [['fuse', '전기가 아직도 깜빡여. 배전함부터 보자.'], ['bolt', '뛰면 금방이야. 따라와.']] },
    { k: 'use', t: '배전함 다시 켜기', p: '배전함 앞에서 F를 누르고 계세요.', at: [1400, 720], sec: 3, say: [['fuse', '저 위쪽 방에 배전함이 있어.']] },
    { k: 'kill', t: '잔상 물리치기', p: '빛나는 그림자를 모두 물리치세요. 파란 이름표가 있는 사람은 우리 편입니다.', dark: 3500, waves: [[['roam', 1000, 960], ['roam', 1480, 1190], ['roam', 1700, 790]], [['roam', 1010, 700], ['rush', 1700, 1010, 'hunt']]],
      say: [['bolt', '하나, 둘, 셋. 또 3초야.'], ['fuse', '잠깐, 저거 나잖아? 나 여기 있는데!'], ['bolt', '우리가 아니야. 3초 동안 놓고 온 그림자야.']], mid: { 1: [['fuse', '더 온다! 내 얼굴 하고 쏘지 말라고!']] } },
    { k: 'go', t: '동쪽 길로 빠져나가기', p: '가운데 길을 지나 동쪽 창고로 가세요.', at: [2650, 760], fall: [1, 2300], waves: [[['roam', 2100, 1050], ['gun', 2650, 640]]], say: [['bolt', '떨림이 북쪽 거점에서 와. 돌아서 들어가자.'], ['fuse', '구름다리 밑은 빨리 지나가. 아까부터 삐걱거려.']] },
    { k: 'kill', t: '거점 A 되찾기', p: '거점 A의 잔상을 모두 물리치세요.', waves: [[['roam', 2350, 400], ['gun', 2110, 420], ['roam', 1900, 580]], [['rush', 1850, 220, 'hunt'], ['gun', 1860, 660]]], say: [['fuse', '저기 바닥에 푸른빛 보여? 코어 바로 위야.']] },
    { k: 'use', t: '바닥에 손 대 보기', p: '거점 A 가운데에서 F를 누르고 계세요.', at: [2090, 540], sec: 3 },
    { k: 'hold', t: '코어 지키기', p: '잔상이 코어에 닿지 못하게 막으세요.', at: [2090, 540], dark: 3500, waves: [[['rush', 2660, 380, 'core'], ['roam', 1860, 220, 'core'], ['roam', 2350, 640, 'core']], [['gun', 2660, 520, 'core'], ['rush', 1860, 200, 'core'], ['rush', 2350, 660, 'core'], ['roam', 2500, 380, 'core']]],
      say: [['bolt', '뛰고 있어. 진짜 심장 같아.'], ['fuse', '감동은 나중에! 그림자들이 코어로 온다!']], mid: { 1: [['bolt', '한 번 더 와. 코어 옆에서 떨어지지 마.']] } },
  ] },
  { cut: 7, hero: 'blink', gun: 'carbine', map: 'cross', pals: ['sona'], cast: ['blink', 'sona', 'hawk'], start: [230, 940, 0], par: 300, goal: '사라진 3초의 흔적을 모아 발소리의 주인을 쫓으세요.', steps: [
    { k: 'collect', t: '시간의 조각 모으기', p: '보랏빛 조각에 닿으면 모입니다. 필살기도 함께 찹니다.', orbs: [[620, 430], [640, 1500], [1090, 700], [1090, 1200], [1690, 690]], waves: [[['roam', 640, 280], ['roam', 660, 1560], ['roam', 1620, 1150], ['roam', 1700, 780]]], say: [['blink', '오려 낸 자리에는 부스러기가 남는 법이지.'], ['sona', '교차로 곳곳에서 작게 째깍거려요. 다섯 군데예요.']] },
    { k: 'use', t: '조각 맞추기', p: '표시된 자리에서 F를 누르고 계세요.', at: [1710, 900], sec: 3, say: [['blink', '이 정도면 3초를 잠깐 되감아 볼 수 있겠어.']] },
    { k: 'kill', t: '잔상 물리치기', p: '몰려오는 잔상을 모두 물리치세요.', dark: 3500, waves: [[['rush', 1060, 1000, 'hunt'], ['roam', 1690, 1200], ['gun', 1900, 940]], [['gun', 1100, 680], ['rush', 1700, 440, 'hunt'], ['roam', 1690, 1300, 'hunt']]], say: [['sona', '선배, 되감긴 게 3초만이 아니에요!'], ['blink', '그림자까지 따라 나왔군. 뒤로 붙어.']] },
    { k: 'chase', t: '발소리 따라가기', p: '발소리의 그림자를 놓치지 말고 따라가세요. 멀어지면 기다려 줍니다.', who: { n: '발소리', c: 'veil', ghost: 1, spd: 118 }, from: [1720, 560], path: [[1850, 480], [2150, 160], [2420, 310], [2650, 480], [2650, 940], [2650, 1400], [2400, 1560], [2160, 1540]], waves: [[['roam', 2400, 940], ['roam', 2650, 1250]]],
      say: [['sona', '들려요. 바로 앞이에요. 그날 밤의 발소리예요!'], ['blink', '쏘지 마. 저건 우리를 공격하지 않아.'], ['sona', '북쪽 코어를 지나서 남쪽으로 가요.']] },
    { k: 'hold', t: '남쪽 코어 지키기', p: '발소리가 멈춘 곳입니다. 잔상이 코어에 닿지 못하게 막으세요.', at: [1960, 1610], waves: [[['roam', 2500, 1560, 'core'], ['rush', 1700, 1320, 'core'], ['roam', 1690, 1700, 'core']], [['gun', 2640, 1560, 'core'], ['rush', 2080, 1340, 'core'], ['rush', 1700, 1300, 'core']], [['big', 2600, 1560, 'core'], ['roam', 1690, 1700, 'core'], ['rush', 1850, 1300, 'core']]],
      say: [['blink', '여기서 끊겼어. 코어 바로 앞에서.'], ['sona', '조용히 하고 싶은데, 그림자가 너무 시끄러워요!']], mid: { 2: [['sona', '발소리가 무거워요. 큰 게 와요.']] } },
    { k: 'use', t: '코어에 귀 대기', p: '코어 앞에서 F를 누르고 계세요.', at: [1960, 1610], sec: 4, say: [['blink', '조용해졌군. 지금 들어 봐.']] },
  ] },
  { cut: 10, map: 'garden', hero: 'ember', gun: 'rifle', pals: [], cast: [], start: [1560, 1521, -Math.PI / 2], par: 240, goal: '여는 쪽과 잠그는 쪽을 한 번씩 맡아 다섯 대 다섯으로 이기세요.',
    sides: [{ n: '여는 쪽', c: ['ember', 'fuse', 'bolt', 'ink', 'arc'], w: '모르니까 열어 봐야죠.', by: 'ember' }, { n: '잠그는 쪽', c: ['warden', 'gard', 'iron', 'frost', 'lumi'], w: '모르는 문은 열지 않는 겁니다.', by: 'warden' }],
    steps: [{ k: 'duel' }, { k: 'duel' }],
    duel: [{ t: '여는 쪽: 장치 터뜨리기', p: '거점에서 F를 3초 눌러 장치를 설치하고, 터질 때까지 지키세요. 상대를 모두 쓰러뜨려도 이깁니다.', say: [['ember', '가요. 안에 뭐가 있는지 우리가 봐야 해요.'], ['fuse', '설치는 맡길게. 길은 내가 뚫는다!']] },
      { t: '잠그는 쪽: 코어 잠그기', p: '설치를 막으세요. 장치가 설치되면 옆에서 F를 5초 눌러 해체합니다. 상대를 모두 쓰러뜨려도 이깁니다.', say: [['warden', '문은 닫혀 있을 때 문입니다. 자리를 지키세요.'], ['gard', '화분 쪽으로는 쏘지 말고요.']] }] },
  { cut: 4, hero: 'howser', gun: 'lmg', map: 'harbor', pals: ['keel', 'chime'], cast: ['howser', 'keel', 'nacre'], start: [3150, 1014, Math.PI], par: 240, goal: '폭풍 속에서 항구의 코어를 세 번의 파도로부터 지키세요.', steps: [
    { k: 'go', t: '가운데 부두로 가기', p: '바닥의 빛을 따라가세요.', at: [2450, 1010], lv: 'storm', waves: [[['roam', 2260, 860], ['roam', 2060, 1060]]], say: [['keel', '우리를 따라온 게 있어. 폭풍 속에 숨어서.'], ['howser', '항구에서는 내 말을 듣는다. 붙어라.']] },
    { k: 'use', t: '조명탄 쏘기', p: '표시된 자리에서 F를 누르고 계세요.', at: [2080, 1010], sec: 3, say: [['howser', '조명탄을 올리겠다. 몇이나 되는지 봐야지.']] },
    { k: 'kill', t: '드러난 잔상 물리치기', p: '조명탄에 드러난 잔상을 모두 물리치세요.', waves: [[['rush', 1850, 830, 'hunt'], ['gun', 1850, 1180], ['roam', 2280, 850]], [['gun', 2800, 1010, 'hunt'], ['rush', 2950, 900, 'hunt'], ['rush', 2950, 1150, 'hunt']]], say: [['chime', '하나, 둘, 셋. 아니에요. 훨씬 많아요.'], ['howser', '사람 모양을 한 폭풍이군.']], mid: { 1: [['keel', '뒤다! 우리가 온 길로 온다!']] } },
    { k: 'go', t: '남쪽 부두로 가기', p: '동쪽 길로 나가 남쪽 코어로 가세요.', at: [2480, 1700], waves: [[['roam', 2960, 1300], ['gun', 2960, 1600]]], say: [['chime', '종소리가 남쪽으로 기울었어요. 그쪽 코어예요.']] },
    { k: 'hold', t: '남쪽 코어 지키기', p: '잔상이 코어에 닿지 못하게 막으세요. 세 번 몰려옵니다.', at: [2250, 1620], storm: 1, waves: [
      [['rush', 1540, 1720, 'core'], ['roam', 1600, 1700, 'core'], ['roam', 2980, 1700, 'core']],
      [['gun', 2980, 1720, 'core'], ['rush', 2960, 1500, 'core'], ['rush', 1540, 1700, 'core'], ['roam', 1600, 1740, 'core']],
      [['big', 1540, 1720, 'core'], ['gun', 2980, 1720, 'core'], ['rush', 2960, 1450, 'core'], ['rush', 1640, 1700, 'core']]],
      say: [['howser', '여기서 버틴다. 양쪽 문을 나눠 맡아라.'], ['keel', '파도는 세 번 친다. 늘 그랬어.']], mid: { 1: [['chime', '두 번째예요. 바람이 다시 불어요.']], 2: [['keel', '마지막 파도다. 큰 놈이 온다!']] } },
    { k: 'use', t: '종 붙잡기', p: '저절로 울리는 종을 F를 눌러 붙잡으세요.', at: [2480, 1620], sec: 3, say: [['chime', '종이 또 혼자 울려요. 붙잡아 주세요!']] },
  ] },
  { cut: 2, hero: 'moth', gun: 'smg', map: 'mill', pals: ['mirror'], cast: ['veil', 'mirror', 'spindle'], start: [230, 1230, 0], par: 300, goal: '방직소에 숨은 사람을 등불로 찾아내세요.', steps: [
    { k: 'use', t: '북쪽 방 비추기', p: '표시된 자리에서 F를 눌러 등불을 비추세요.', at: [1155, 495], sec: 2, waves: [[['roam', 760, 400], ['roam', 1500, 380]]], say: [['mirror', '방이 너무 많아. 하나씩 비춰 보자.'], ['moth', '가까운 북쪽 방부터 갈게요.']] },
    { k: 'kill', t: '잔상 물리치기', p: '등불에 드러난 잔상을 모두 물리치세요.', waves: [[['rush', 1605, 615, 'hunt'], ['roam', 1080, 460], ['gun', 1520, 300]]], say: [['moth', '그림자는 있는데 사람이 없어요!']] },
    { k: 'use', t: '남쪽 방 비추기', p: '표시된 자리에서 F를 눌러 등불을 비추세요.', at: [1245, 1695], sec: 2, waves: [[['roam', 1300, 1100], ['gun', 1760, 1500], ['rush', 945, 1605]]], say: [['mirror', '반대쪽이야. 내 분신이 남쪽에서 뭘 봤대.']] },
    { k: 'chase', t: '도망치는 사람 쫓기', p: '놓치지 말고 따라가세요. 파란 이름표를 보세요.', who: { n: '베일', c: 'veil', spd: 165 }, from: [1450, 1700], path: [[1660, 1630], [1900, 1600], [2130, 1560], [2175, 1245], [2205, 1005], [2120, 600], [1900, 560], [1605, 495], [1560, 160], [2000, 150], [2660, 150], [2690, 700], [2700, 1090], [3050, 1100]],
      waves: [[['roam', 2325, 885], ['roam', 2385, 1275]], []], say: [['veil', '아, 들켰다.'], ['mirror', '베일이야! 거기 서!'], ['moth', '저 사람은 진짜예요. 그림자가 하나뿐이에요.']] },
    { k: 'kill', t: '베일의 그림자 물리치기', p: '베일을 따라다니던 잔상을 모두 물리치세요.', waves: [[['roam', 3200, 900, 'hunt', 'veil'], ['roam', 3200, 1300, 'hunt', 'veil'], ['rush', 2950, 860, 'hunt', 'veil']], [['big', 3250, 1100, 'hunt', 'veil'], ['rush', 2950, 1400, 'hunt', 'veil'], ['rush', 3250, 780, 'hunt', 'veil']]], dark: 3500,
      say: [['veil', '나 말고 뒤를 봐! 저것들이 그날부터 나를 따라다녀.'], ['mirror', '네 그림자가 이렇게 많았어?']], mid: { 1: [['veil', '제일 큰 게 온다. 도와줘서 고맙다는 말은 나중에 할게.']] } },
  ] },
  { cut: 2, hero: 'scout', gun: 'dmr', map: 'summit', pals: ['frost', 'grav'], cast: ['frost', 'grav', 'scout'], start: [1716, 1970, -Math.PI / 2], par: 330, goal: '신호기 세 개를 세워 설산에 있는 모든 신호를 세세요.', steps: [
    { k: 'use', t: '첫 번째 신호기 세우기', p: '서쪽 거점에서 F를 누르고 계세요.', at: [680, 1080], sec: 3, waves: [[['roam', 480, 1700], ['roam', 700, 1330], ['gun', 420, 900]]], say: [['frost', '서쪽부터 간다. 발밑 조심해라.'], ['scout', '신호기 세 개면 산 전체가 잡혀.']] },
    { k: 'use', t: '두 번째 신호기 세우기', p: '산 가운데를 지나 동쪽 거점으로 가세요.', at: [2820, 1010], sec: 3, lv: 'storm', waves: [[['roam', 1400, 1150], ['gun', 1995, 1245], ['rush', 1965, 915], ['gun', 2700, 860]]], say: [['grav', '눈의 무게가 달라졌습니다. 눈보라가 옵니다.'], ['frost', '벽을 따라 걸어. 멀리 있는 것은 안 보인다.']] },
    { k: 'use', t: '세 번째 신호기 세우기', p: '다시 산 가운데로 돌아가세요.', at: [1500, 1330], sec: 3, waves: [[['rush', 2340, 420, 'hunt'], ['gun', 1905, 945], ['roam', 1395, 1395], ['rush', 1480, 1700, 'hunt']]], say: [['scout', '하나만 더. 가운데야.']] },
    { k: 'boss', t: '뒤섞인 잔상 물리치기', p: '모습이 바뀔 때마다 싸우는 방법도 바뀝니다. 기둥 뒤로 숨으며 싸우세요.', dark: 3500, at: [1480, 1180],
      boss: [{ c: 'frost', at: [1900, 960] }, { c: 'grav', at: [2010, 1240], with: [['rush', 1400, 1400, 'hunt'], ['roam', 1960, 920, 'hunt']] }, { c: 'scout', at: [1450, 1160], with: [['rush', 2055, 1425, 'hunt'], ['rush', 1980, 930, 'hunt'], ['gun', 1395, 1425]] }],
      say: [['scout', '신호가 한곳으로 모여. 바로 여기로!'], ['grav', '여러 사람의 무게가 하나로 뭉쳤습니다.'], ['frost', '물러서지 마라. 얼리면 그만이다.']], mid: { 1: [['grav', '모습이 바뀝니다. 이번에는 저를 닮았습니다.']], 2: [['scout', '이번엔 나야? 그럼 어디로 숨을지 알겠네.']] } },
    { k: 'use', t: '신호 세기', p: '신호기 앞에서 F를 누르고 신호를 모두 세세요.', at: [1500, 1330], sec: 5, say: [['frost', '눈보라가 다시 온다. 빨리 끝내.'], ['scout', '하나, 둘, 셋.']] },
  ] },
  // ---- 시즌 2 「거꾸로 선 도시」: 7~12번이 1~6화 (글은 season2.js) ----
  { cut: 9, hero: 'arc', gun: 'rifle', map: 'cross', pals: ['scout'], cast: ['arc', 'scout', 'blink'], start: [230, 940, 0], par: 210, goal: '3초가 멈춘 동안 흩어진 새해 사진 조각을 모두 모으세요.', steps: [
    { k: 'go', t: '시계탑 아래로 가기', p: '바닥의 빛을 따라가세요.', at: [1080, 960], say: [['scout', '사진이 산산조각 났어. 3초가 멈췄을 때 드론이 부서졌거든.'], ['arc', '내 최고의 불꽃놀이가 찍힌 사진인데! 당장 찾자.']] },
    { k: 'kill', t: '하늘에서 떨어진 잔상 물리치기', p: '빛나는 그림자를 모두 물리치세요.', dark: 3500, waves: [[['roam', 1090, 1170], ['roam', 1080, 720], ['roam', 1370, 1110]], [['rush', 1690, 1100, 'hunt'], ['gun', 1700, 780], ['roam', 1090, 1200, 'hunt']]], say: [['arc', '또 그림자야? 작년에 다 치운 줄 알았는데.'], ['scout', '이번에는 땅이 아니라 하늘에서 떨어졌어.']], mid: { 1: [['scout', '동쪽에서 더 온다!']] } },
    { k: 'collect', t: '사진 조각 모으기', p: '조각에 닿으면 모입니다. 시간이 다 되면 조각이 하늘로 떨어집니다.', n: '조각이 떨어지기까지', lost: '사진 조각이 하늘로 떨어졌습니다', sec: 100, orbs: [[1700, 690], [1710, 500], [1940, 480], [1700, 1290], [1950, 1350]], waves: [[['roam', 1920, 260], ['roam', 1620, 1150], ['gun', 1940, 1410]]], say: [['scout', '조각이 다섯. 그런데 천천히 위로 떨어지고 있어.'], ['arc', '위로 떨어진다는 말은 처음 들어 보네. 뛰자!']] },
    { k: 'hold', t: '사진이 나올 때까지 지키기', p: '잔상이 드론에 닿지 못하게 막으세요.', n: '드론', at: [1920, 330], waves: [[['roam', 2420, 310, 'core'], ['rush', 2650, 480, 'core'], ['roam', 1720, 560, 'core']], [['gun', 2650, 400, 'core'], ['rush', 1720, 690, 'core'], ['rush', 2420, 280, 'core'], ['roam', 1700, 780, 'core']]], say: [['scout', '조각을 드론에 넣었어. 사진이 나올 때까지 버텨 줘.']], mid: { 1: [['arc', '다들 사진 찍히고 싶은 모양이네. 줄을 서!']] } },
    { k: 'use', t: '사진 꺼내기', p: '드론 앞에서 F를 누르고 계세요.', at: [1920, 330], sec: 3, say: [['scout', '다 됐다. 한번 볼까.']] },
  ] },
  { cut: 14, hero: 'tally', gun: 'carbine', map: 'depot', pals: ['bolt', 'fuse'], cast: ['tally', 'bolt', 'fuse'], start: [230, 900, 0], par: 240, goal: '창고에서 사라진 0번 총의 발자국을 쫓으세요.', steps: [
    { k: 'use', t: '증거품이 있던 자리 살펴보기', p: '표시된 자리에서 F를 누르고 계세요.', at: [1000, 930], sec: 2, waves: [[['roam', 1000, 720], ['roam', 1290, 930]]], say: [['tally', '방금까지 여기 있었어. 장부에도 적었고.'], ['fuse', '나 아니야. 이번에는 진짜로 아니야.']] },
    { k: 'chase', t: '발자국 따라가기', p: '발자국의 주인을 놓치지 말고 따라가세요. 멀어지면 기다려 줍니다.', who: { n: '발자국', c: 'zero', ghost: 1, spd: 122 }, from: [1290, 930], path: [[1410, 780], [1840, 780], [1890, 600], [2070, 520], [2350, 400], [2650, 360], [2660, 640], [2650, 870]], waves: [[['roam', 1710, 790], ['gun', 2350, 520]], []], say: [['bolt', '저기! 상자를 들고 간다!'], ['tally', '쏘지 마. 증거품에 구멍 나면 네가 다시 써야 해, 장부.']] },
    { k: 'kill', t: '길을 막은 잔상 물리치기', p: '발자국을 지우려는 잔상을 모두 물리치세요.', dark: 3500, waves: [[['rush', 2460, 1050, 'hunt'], ['roam', 2820, 750], ['gun', 2820, 1110]], [['big', 2650, 1290, 'hunt'], ['rush', 2820, 700, 'hunt'], ['rush', 2460, 990, 'hunt']]], say: [['fuse', '없어졌어. 벽으로 올라갔나?'], ['tally', '아니, 천장이야. 그보다 앞을 봐!']], mid: { 1: [['bolt', '큰 놈이다. 상자를 못 찾게 하려는 거야.']] } },
    { k: 'go', t: '발자국이 지워지기 전에 가기', p: '남쪽 길을 돌아 거점 B로 뛰세요.', n: '발자국이 지워지기까지', lost: '발자국이 모두 지워졌습니다', sec: 40, at: [2040, 1410], say: [['tally', '먼지가 다시 쌓이고 있어. 지워지기 전에 따라가야 해.'], ['bolt', '뛰는 거라면 맡겨. 하나, 둘, 셋!']] },
    { k: 'kill', t: '거점 B 되찾기', p: '거점 B의 잔상을 모두 물리치세요.', waves: [[['gun', 1830, 1230], ['rush', 1770, 1560, 'hunt'], ['roam', 2070, 1230]], [['rush', 1290, 1380, 'hunt'], ['gun', 1590, 1390], ['roam', 1950, 1710, 'hunt']]], say: [['fuse', '상자다! 저 녀석들이 둘러싸고 있어.']] },
    { k: 'use', t: '상자 열기', p: '상자 앞에서 F를 누르고 계세요.', at: [2010, 1300], sec: 4, say: [['tally', '열어 볼게. 다들 증인이 되어 줘.']] },
  ] },
  { cut: 2, hero: 'chime', gun: 'smg', map: 'park', pals: ['ink', 'lumi'], cast: ['chime', 'ink', 'lumi'], start: [234, 962, 0], par: 300, goal: '회전목마의 음악이 멈추지 않게 지키세요.', steps: [
    { k: 'go', t: '음악 소리를 따라가기', p: '바닥의 빛을 따라 회전목마로 가세요.', at: [930, 1090], waves: [[['roam', 690, 1080], ['roam', 930, 900]]], say: [['chime', '이 노래, 처음 듣는데 다음 음을 알겠어요.'], ['ink', '으스스하다. 그래도 그림은 되겠는데.']] },
    { k: 'kill', t: '잔상 물리치기', p: '음악에 이끌려 온 잔상을 모두 물리치세요.', waves: [[['roam', 930, 1290], ['gun', 1050, 700], ['rush', 560, 1090, 'hunt']], [['rush', 1410, 1090, 'hunt'], ['roam', 1050, 1530, 'hunt'], ['rush', 1050, 600, 'hunt']]], say: [['lumi', '음악을 끄려는 것 같아요. 막아야 해요.']] },
    { k: 'collect', t: '흩어진 악보 모으기', p: '광장에 흩어진 악보에 닿으면 모입니다.', orbs: [[1470, 930], [1710, 1090], [1590, 1410], [1410, 390]], waves: [[['roam', 1590, 1170], ['gun', 1710, 780], ['rush', 1440, 740], ['roam', 1410, 1680]]], say: [['chime', '노래가 자꾸 같은 데서 끊겨요. 악보가 날아갔나 봐요.'], ['ink', '저기, 광장 쪽. 종이가 거꾸로 떨어지고 있어.']] },
    { k: 'hold', t: '음악 지키기', p: '회전목마로 돌아가 잔상이 음악 상자에 닿지 못하게 막으세요.', n: '음악 상자', at: [930, 1090], waves: [[['roam', 1050, 600, 'core'], ['roam', 560, 1090, 'core']], [['rush', 1050, 1530, 'core'], ['gun', 1050, 560, 'core'], ['roam', 1410, 1090, 'core']], [['big', 480, 1090, 'core'], ['rush', 1050, 1590, 'core'], ['rush', 1050, 560, 'core']]], say: [['chime', '음악이 멈추면, 저 안의 시간도 같이 멈춰요. 그런 느낌이 들어요.'], ['lumi', '그럼 멈추게 두면 안 되죠.']], mid: { 1: [['ink', '두 번째 소절이야. 더 온다!']], 2: [['chime', '마지막 소절이에요. 무거운 발소리가 박자를 밟아요.']] } },
    { k: 'use', t: '태엽 감기', p: '회전목마 옆에서 F를 누르고 계세요.', at: [930, 1090], sec: 4, say: [['chime', '태엽을 감을게요. 이제 끝까지 들어 봐요.']] },
  ] },
  { cut: 1, hero: 'gard', gun: 'lmg', map: 'garden', pals: ['ember', 'lumi'], cast: ['gard', 'warden', 'frost'], start: [1560, 1521, -Math.PI / 2], par: 300, goal: '찢어진 첫 장의 조각을 모두 찾아 맞추세요.', steps: [
    { k: 'go', t: '정원 가운데로 가기', p: '바닥의 빛을 따라가세요.', at: [1500, 930], waves: [[['roam', 1590, 1110], ['roam', 1420, 980]]], say: [['gard', '책의 첫 장이 없어. 누가 밟고 간 화분도 하나 있고.'], ['ember', '화분보다 책이 먼저예요!']] },
    { k: 'chase', t: '첫 장을 가진 그림자 쫓기', p: '그림자를 놓치지 말고 따라가세요. 멀어지면 기다려 줍니다.', who: { n: '울음을 참는 그림자', c: 'warden', ghost: 1, spd: 122 }, from: [1410, 780], path: [[1110, 780], [800, 780], [490, 800], [480, 960], [510, 1140], [630, 1230], [660, 1470], [900, 1560], [1200, 1560], [1500, 1600]], waves: [[['roam', 700, 640], ['roam', 480, 1100]], [['gun', 1350, 1590]]], say: [['lumi', '저건 워든 선배 아니에요?'], ['gard', '아니, 그림자야. 그런데 왜 워든의 모습을 하고 있지?'], ['ember', '종이를 들고 있어요. 따라가요!']] },
    { k: 'kill', t: '잔상 물리치기', p: '종이를 찢으려는 잔상을 모두 물리치세요.', dark: 3500, waves: [[['rush', 1950, 1590, 'hunt'], ['roam', 1410, 1700], ['gun', 1900, 1650]], [['rush', 2300, 1590, 'hunt'], ['gun', 1530, 1230], ['roam', 1590, 1290, 'hunt']]], say: [['ember', '종이가 바람에 날려요!'], ['gard', '줍는 건 나중에. 먼저 저것들부터.']] },
    { k: 'collect', t: '종이 조각 모으기', p: '조각에 닿으면 모입니다. 동쪽 길을 따라 북쪽까지 날아갔습니다.', orbs: [[2250, 1620], [2540, 1410], [2540, 1050], [2490, 750], [2310, 750]], waves: [[['roam', 2540, 1530], ['gun', 2540, 840], ['roam', 2070, 700]]], say: [['lumi', '글자가 보여요. "이 책을 읽는 사람에게"래요.']] },
    { k: 'use', t: '조각 맞추기', p: '몰려오는 잔상을 막으며 표시된 자리에서 F를 누르고 계세요. 손을 떼면 다시 흩어집니다.', at: [2450, 510], sec: 7, waves: [[['rush', 2010, 510, 'hunt'], ['roam', 2700, 470, 'hunt'], ['gun', 2430, 330, 'hunt'], ['rush', 2070, 720, 'hunt']]], say: [['ember', '제가 볼게요. 조금만 막아 주세요.'], ['gard', '벽은 내가 세운다. 천천히 맞춰.']] },
  ] },
  { cut: 14, hero: 'mist', gun: 'carbine', map: 'harbor', pals: ['keel', 'nacre'], cast: ['mist', 'keel', 'nacre'], start: [3150, 1014, Math.PI], par: 270, goal: '탑의 그림자가 닿은 항구에서 멈춘 파도를 깨우세요.', steps: [
    { k: 'go', t: '그림자 속을 지나가기', p: '탑의 그림자 안에서 가만히 서 있으면 몸이 굳습니다. 계속 움직이세요.', still: 1, at: [2450, 1010], waves: [[['roam', 2260, 860], ['roam', 2060, 1060]]], say: [['mist', '멈춰 서면 안 돼요. 그림자가 발을 붙잡아요.'], ['keel', '가만히 있으면 저 파도처럼 된다는 말이군.']] },
    { k: 'collect', t: '멈춘 물결 깨우기', p: '빛나는 물결에 닿으면 다시 흐릅니다. 서 있지 말고 계속 움직이세요.', still: 1, orbs: [[2250, 1620], [1350, 930], [1090, 1010], [1230, 930], [1500, 1320]], waves: [[['roam', 1500, 1090], ['rush', 1090, 930], ['roam', 1140, 1230], ['gun', 1230, 780]]], say: [['mist', '물이 숨을 참고 있어요. 하나씩 깨울게요.'], ['nacre', '물결 다섯. 잠망경으로 다 보여.']] },
    { k: 'hold', t: '흐르는 물 지키기', p: '물이 다시 흐르는 동안은 서 있어도 됩니다. 잔상이 물길에 닿지 못하게 막으세요.', n: '물길', at: [1100, 1010], storm: 1, waves: [[['roam', 480, 1010, 'core'], ['rush', 1500, 1090, 'core'], ['roam', 1230, 750, 'core']], [['gun', 1500, 1090, 'core'], ['rush', 400, 1110, 'core'], ['rush', 1100, 1290, 'core']], [['big', 1500, 1090, 'core'], ['gun', 400, 990, 'core'], ['rush', 1500, 1320, 'core'], ['rush', 1230, 750, 'core']]], say: [['mist', '흐르기 시작했어요. 여기서 지켜요.'], ['keel', '바다가 다시 시끄럽군. 이제야 마음에 들어.']], mid: { 1: [['nacre', '양쪽에서 온다. 등을 맞대.']], 2: [['keel', '큰 파도다. 다리에 힘 줘!']] } },
    { k: 'go', t: '그림자보다 먼저 도착하기', p: '그림자가 넓어집니다. 멈추지 말고 남쪽 부두로 뛰세요.', still: 1, n: '그림자가 덮기까지', lost: '탑의 그림자가 항구를 덮었습니다', sec: 70, at: [2480, 1700], waves: [[['roam', 2960, 1300], ['gun', 2960, 1650]]], say: [['nacre', '그림자가 넓어진다! 남쪽 부두만 남았어.'], ['mist', '뛰어요. 돌아보지 말고요.']] },
    { k: 'use', t: '탑의 창문 들여다보기', p: '표시된 자리에서 F를 누르고 잠망경을 보세요.', at: [2480, 1620], sec: 4, say: [['nacre', '여기면 탑 창문이 보여. 잠망경 빌려줄게.']] },
  ] },
  { cut: 5, hero: 'ember', gun: 'rifle', map: 'summit', pals: ['veil', 'bolt'], cast: ['zero', 'gard', 'hawk'], start: [1716, 1970, -Math.PI / 2], par: 330, goal: '도시가 닿기 전에 설산에 올라 하늘의 문을 지키세요.', steps: [
    { k: 'go', t: '산 가운데로 뛰어오르기', p: '하늘의 도시가 닿기 전에 올라가세요.', n: '도시가 닿기까지', lost: '하늘의 도시가 산에 닿았습니다', sec: 75, at: [1500, 1330], lv: 'storm', waves: [[['roam', 1470, 1700], ['roam', 1480, 1470]]], say: [['bolt', '머리 위 좀 봐. 지붕이 코앞이야!'], ['ember', '0번이 혼자 붙잡고 있어요. 빨리 가야 해요.']] },
    { k: 'hold', t: '하늘의 문 지키기', p: '0번이 문을 붙잡고 있습니다. 잔상이 문에 닿지 못하게 막으세요.', n: '하늘의 문', at: [1500, 1330], dark: 3500, waves: [[['rush', 2340, 420, 'core'], ['gun', 1905, 945, 'core'], ['roam', 1480, 1700, 'core']], [['gun', 1995, 1245, 'core'], ['rush', 1480, 1750, 'core'], ['rush', 1140, 1140, 'core'], ['roam', 1905, 945, 'core']], [['big', 1995, 1245, 'core'], ['rush', 1480, 1700, 'core'], ['rush', 1905, 945, 'core'], ['gun', 1140, 1170, 'core']]], say: [['veil', '전에는 내가 열었으니까, 이번에는 내가 지킬게.'], ['ember', '다친 사람 없이 끝내요.']], mid: { 1: [['bolt', '하나 끝! 둘 온다!']], 2: [['veil', '문틈으로 큰 게 빠져나왔어!']] } },
    { k: 'collect', t: '꺼진 불씨 모으기', p: '0번의 손이 얼어붙고 있습니다. 불씨를 모아 돌아가야 합니다.', n: '손이 얼기까지', lost: '0번의 손이 얼어붙었습니다', sec: 110, orbs: [[1140, 1140], [690, 1350], [680, 1080], [930, 1070], [1380, 930]], waves: [[['roam', 700, 1300], ['gun', 560, 900], ['rush', 900, 1200], ['roam', 1140, 700]]], say: [['ember', '손이 얼음장이래요. 불씨가 있으면 녹일 수 있어요.'], ['bolt', '서쪽에 불빛 보인다. 다섯 개!']] },
    { k: 'boss', t: '뒤섞인 잔상 물리치기', p: '모습이 바뀔 때마다 싸우는 방법도 바뀝니다. 기둥 뒤로 숨으며 싸우세요.', dark: 3500, at: [1480, 1180], hp: 1100,
      boss: [{ c: 'gard', at: [1900, 960] }, { c: 'hawk', at: [2010, 1240], with: [['rush', 1400, 1400, 'hunt'], ['roam', 1960, 920, 'hunt']] }, { c: 'zero', at: [1450, 1160], with: [['rush', 2055, 1425, 'hunt'], ['rush', 1980, 930, 'hunt']] }],
      say: [['veil', '문틈에서 그림자가 한꺼번에 쏟아져!'], ['bolt', '하나로 뭉친다. 벽을 세우는 걸 보니 가드를 닮았어.']], mid: { 1: [['ember', '이번에는 호크예요. 발밑을 조심해요!']], 2: [['veil', '저건 0번이야. 백 년 동안 문을 잡고 있던 그림자.'], ['ember', '그렇게 오래 혼자 있었던 거예요?']] } },
    { k: 'use', t: '0번의 손 녹이기', p: '문 앞에서 F를 누르고 계세요.', at: [1500, 1330], sec: 5, say: [['ember', '이제 괜찮아요. 우리가 왔어요.']] },
  ] },
];
const PER = 6, partOf = i => [Math.floor(i / PER) + 1, i % PER]; // 여섯 화가 한 시즌이다. 0부터 센 차례 → [시즌, 그 시즌의 몇째 화(0부터)]

const $$ = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
const key = i => 'st' + (i + 1), STARS = ['끝까지 해냄', '한 번도 안 쓰러짐']; // 별: 계정의 bag.n에 st1~st12로 적는다(1 끝냄, 2 안 쓰러짐, 4 시간 안에)
const stars = v => [1, 2, 4].map(b => v & b ? '★' : '☆').join(''), clock = ms => Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0');
const opened = (n, i) => !(i % PER) || !!n[key(i - 1)]; // 앞의 화를 깨면 열린다. 시즌의 첫 화는 늘 열려 있다

function play(no, H) { // H: 화면(index.html)이 넘겨 주는 것
  const E = EPS[no - 1], [SE, ep] = partOf(no - 1), map = E.map, title = H.season.eps[ep][1], s = H.s, W = window, $ = H.$, me = H.me, CELL = W.CELL, big = 1e9;
  let st = 'boot', i = -1, cur = null, c = null, T = 0, last = 0, downs = 0, busy = true, dead = 0, cp = null, lines = [], lineEnd = 0, aim = null, aimT = 0, hp0 = 100, hpT = 0, heal = 0, dots = [], dotT = 0, level = H.store('saga')?.d ?? 0, L = LEVEL[level], side = 0, res = null, after = 0, hud = '', orbAll = 0;
  const mine = () => s.pl[H.id()], run = evs => W.step(s, '', { key: W.ADMIN_KEY }, evs, Date.now()), bots = f => Object.keys(s.pl).filter(k => s.pl[k].bot && (!f || f(s.pl[k].sg || {}, s.pl[k]))), d2 = (a, x, y) => Math.hypot(a.x - x, a.y - y), pick = a => a[Math.floor(Math.random() * a.length)];
  const clean = () => { for (const k of ['tools', 'sm', 'br', 'rv', 'zn', 'dr', 'ob', 'dl', 'orb', 'dc']) s[k] = []; s.dev = s.dd = null; };
  const calm = () => { s.lv = { op: -1, k: 'dark', i: 0, ph: 3, at: 0 }; }; // 살아 있는 맵의 사건은 저절로 일어나지 않고 단계가 부를 때만 일어난다
  const event = (k, ms, ph = 2, i = 0) => { s.lv = { op: -1, k, i, ph, at: ms === big ? Infinity : Date.now() + ms }; };

  // ---- 규칙 바꿔 끼우기 ----
  const hurt0 = W.hurt, think0 = W.botThink;
  W.finish = () => {}; W.endRound = (s, team, why) => { if (cur?.k === 'duel' && !res) { res = [team, why]; dead = 0; after = T + (Date.now() - (s.fin || 0) < 1000 ? s.fsec * 1000 + 500 : 2600); s.msg = team === 0 ? '성공! ' + why : '실패: ' + why; s.bk = Infinity; } };
  W.hurt = (s, by, q, dmg, src, part, now, nl) => {
    const g = q.sg || {}; if (g.npc || g.inv > T || st !== 'play') return;
    if (!q.bot && by && by !== q) dmg = Math.max(1, Math.round(dmg * L[2]));
    if (g.pal) { dmg = Math.min(dmg, q.hp - 35); if (dmg <= 0) return; } // 함께 다니는 우리 편은 쓰러지지 않는다
    if (!g.pal && q.t === 1) g.seen = T + 7000;
    if (cur?.k !== 'duel' && !g.boss) s.pl._ = { t: q.t, al: true }; // 단계마다 마지막 잔상에게 마무리 연출이 터지지 않게, 한 명이 더 있는 것으로 센다. 우두머리에게만 터진다
    try { hurt0(s, by, q, dmg, src, part, now, nl); } finally { delete s.pl._; }
  };
  const slow = (p, now) => (p.tar > now ? .45 : 1) * (p.hvy > now ? .5 : 1) * (s.zn.some(z => z.kind === 'slow' && z.team !== p.t && W.on(s, p, z, z.r)) ? .5 : 1);
  const look = (p, reach) => { // 보이는 적 가운데 가장 가까운 사람
    let foe = null, fd = Math.min(reach, W.liveSee(s)); const now = Date.now();
    for (const k in s.pl) { const q = s.pl[k]; if (!q.al || q.t == null || q.t === p.t || q.sg?.npc) continue; const d = d2(p, q.x, q.y); if (d < fd && !(q.inv > now && d > 150) && W.clear(s, p.x, p.y, q.x, q.y, (p.z || 0) + 30, (q.z || 0) + 30) && !(d > 100 && s.sm.some(o => W.segDist(o.x, o.y, p.x, p.y, q.x, q.y) < o.r * .85))) { fd = d; foe = q; } }
    return [foe, fd];
  };
  const shoot = (p, id, q, fd, g, now) => {
    if (now < (p.nf || 0) || p.jammed > now || p.dazzle > now) return;
    g.b = (g.b || 0) + 1; const wp = W.WEAPONS[p.w], gap = p.w === 'pistol' ? 500 : p.w === 'lmg' ? 180 : 260; p.nf = now + (g.b % g.burst ? gap : g.rest * (.8 + Math.random() * .5)); p.report = now;
    const hit = Math.random() < g.acc * (1.1 - .5 * fd / 900) * (q.moving > now ? .8 : 1) * (p.warp > now || p.flp > now ? .4 : 1), ez = (p.z || 0) + 30, fz = (q.z || 0) + 30; let m = hit ? 0 : Math.random() < .5 ? 30 : -30;
    if (m && !W.clear(s, p.x, p.y, q.x + m, q.y + m, ez, fz)) m = W.clear(s, p.x, p.y, q.x - m, q.y - m, ez, fz) ? -m : 0;
    s.ev.push({ q: ++s.seq, t: 'shot', by: id, v: [p.x, p.y, q.x + m, q.y + m, ez - 6, fz - 8].map(Math.round) });
    if (hit) W.hurt(s, p, q, Math.round(wp.dmg * (Math.random() < .25 ? .75 : 1)), p.w, 'body', now); // 잔상은 머리를 노리지 않는다
  };
  const walk = (p, x, y, v, dt, now) => { if (!(p.root > now)) W.botMove(s, p, x, y, v * slow(p, now) * dt / 1000, now, 0); };
  const side1 = (p, a, v, dt) => { const x = p.x + Math.cos(a) * v * dt / 1000, y = p.y + Math.sin(a) * v * dt / 1000; if (W.inWall(s, x, y, 16, p.z) || s.br.some(b => W.inRect(x, y, 16, b.r))) return false; p.x = x; p.y = y; p.moving = Date.now() + 550; return true; };
  W.botThink = (s, id, p, dt, now) => {
    const g = p.sg; if (!g || p.rp || p.tst > now) return think0(s, id, p, dt, now);
    if (st !== 'play') return;
    p.z = p.gz = W.flAt(s, p.x, p.y, p.up > 0 ? p.gz : p.z);
    const due = p.cq.filter(e => e.at <= now).map(e => e.e); if (due.length) { p.cq = p.cq.filter(e => e.at > now); W.step(s, id, {}, due, now); if (!p.al) return; } // 예약한 스킬 (rules.js botThink와 같다)
    const u = mine();
    if (g.npc) { // 앞장서는 사람: 내가 가까우면 다음 자리로 간다
      const to = g.path[g.i]; if (!to) { p.a = Math.atan2(u.y - p.y, u.x - p.x); return; }
      if (d2(u, p.x, p.y) > 420 && g.i) { p.a = Math.atan2(u.y - p.y, u.x - p.x); return; }
      walk(p, ...to, g.spd, dt, now); if (d2(p, ...to) < 45) g.i++; return;
    }
    const [q, fd] = look(p, g.reach);
    if (g.pal) {
      const far = d2(u, p.x, p.y);
      if (q) { p.a = Math.atan2(q.y - p.y, q.x - p.x); if (!p.rt) p.rt = now + 500; if (now > p.rt) shoot(p, id, q, fd, g, now); } else p.rt = 0;
      if (far > 1500 && aim) { const a = [0, 1, 2, 3, 4, 5].map(k => u.a + Math.PI + (k % 2 ? 1 : -1) * k * .4).find(a => !W.inWall(s, u.x + Math.cos(a) * 60, u.y + Math.sin(a) * 60, 16, 0)); if (a != null) Object.assign(p, { x: u.x + Math.cos(a) * 60, y: u.y + Math.sin(a) * 60 }); } // 길이 엇갈려 너무 멀어지면 곁으로 데려온다
      else if (aim && (far > 170 + g.pal * 45 || !q && far > 110 + g.pal * 45)) walk(p, aim.x, aim.y, far > 350 ? 185 : 135, dt, now);
      else if (far < 46) side1(p, Math.atan2(p.y - u.y, p.x - u.x), 90, dt); // 길을 막지 않게 비켜선다
      return;
    }
    const core = g.go === 'core' && cur?.k === 'hold' && cur.at, atCore = core && d2(p, ...core) < 105;
    if (q) {
      g.seen = T + 7000; if (!atCore || fd < 250) p.a = Math.atan2(q.y - p.y, q.x - p.x);
      if (!p.rt) p.rt = now + 650 + Math.random() * 500;
      if (now > p.rt) { if (g.cast && W.botCast(s, id, p, q, fd, 'foe', now)) { p.nf = now + 500; return; } shoot(p, id, q, fd, g, now); }
      if (atCore) return; if (core && fd > 220) return walk(p, ...core, g.spd * .75, dt, now); // 코어를 노리는 잔상은 쏘면서도 걸어간다
      if (g.near && fd > g.near) return walk(p, q.x, q.y, g.spd, dt, now);
      if (!(p.root > now)) { if (T > (g.turn || 0)) { g.turn = T + 700 + Math.random() * 900; g.dir = pick([-1, 0, 1]); } if (g.dir && !side1(p, p.a + g.dir * Math.PI / 2, g.spd * .55 * slow(p, now), dt)) g.dir = -g.dir; } // 좌우로 움직이며 쏜다
      return;
    }
    p.rt = 0;
    if (core) { if (!atCore) walk(p, ...core, g.spd, dt, now); else p.a = Math.atan2(core[1] - p.y, core[0] - p.x); return; }
    if ((g.go === 'hunt' || g.seen > T) && aim) return walk(p, aim.x, aim.y, g.spd, dt, now);
    if (d2(p, ...g.home) > 60) walk(p, ...g.home, g.spd * .7, dt, now); else p.a = g.a + Math.sin(T / 1400 + g.home[0]) * .9; // 제자리에서 두리번거린다
  };

  // ---- 사람 놓기 ----
  const bot = (t, ch, x, y, w, sg, hp = 100) => {
    W.addBot(s, t); const id = 'b' + s.nid, q = s.pl[id]; Object.assign(q, { n: sg.n || H.name(ch), c: ch, x, y, ox: x, oy: y, a: mine() ? Math.atan2(mine().y - y, mine().x - x) : 0, hp, al: true, z: 0, gz: W.flAt(s, x, y, 0), cq: [], sk: [9, 9, 9], u: 0, kitCD: [], cdS: [], gr: [], log: [], sg }); q.z = q.gz; W.giveGun(q, w); return id;
  };
  const foe = ([k, x, y, go, ch], more = {}) => {
    const K = KIND[k], id = bot(1, ch || pick(E.cast), x, y, K.w, { ...K, go, home: [x, y], ghost: 1, ...more }, Math.round(K.hp * L[3])); s.pl[id].sg.a = s.pl[id].a; c.ids.push(id);
    s.ev.push({ q: ++s.seq, t: 'sil', by: '', z: s.pl[id].z, v: [x, y, 60] }); return id;
  };
  const putMe = ([x, y, a = 0], ch) => { const p = mine(); p.c = ch || p.c; for (const k of ['jammed', 'tar', 'dazzle', 'warp', 'sil', 'root', 'brn', 'hvy', 'tst', 'flp', 'mkT', 'stain', 'prism', 'trail']) p[k] = 0; p.fx = p.mb = p.fly = null; Object.assign(p, { x, y, ox: x, oy: y, a, z: 0, gz: W.flAt(s, x, y, 0), al: true, hp: 100, ar: 0, dv: 0, kb: null, log: [], rs: (p.rs || 0) + 1 }); p.z = p.gz; hp0 = 100; };
  const armMe = w => { const p = mine(); p.o = p.wk = null; p.w = 'pistol'; W.giveGun(p, w); };
  const synced = () => H.S().map === map && me.sp === s.sp * 100 + (mine().rs || 0);

  // ---- 단계 ----
  const talk = l => { if (l) lines.push(...l); };
  const wave = () => { for (const f of cur.waves[c.w]) foe(f); if (c.w) talk(cur.mid?.[c.w]); c.w++; c.next = 0; };
  function enter(k, again) {
    i = k; cur = E.steps[k]; c = { t: T, n: 0, w: 0, ids: [], next: 0, hp: 100 }; dead = 0; res = null; lines = []; lineEnd = 0; dots = []; calm(); s.msg = '';
    if (cur.k === 'duel') return duel(k);
    if (again) { for (const b of bots(g => !g.pal)) delete s.pl[b]; clean(); putMe(cp); armMe(E.gun); bots(g => g.pal).forEach((b, n) => Object.assign(s.pl[b], { x: cp[0], y: cp[1], hp: 100 })); }
    else { const p = mine(); cp = k ? [Math.round(p.x), Math.round(p.y), p.a] : cp; if (p.z > 12) cp = [...(E.steps[k - 1].at || cp).slice(0, 2), p.a]; talk(cur.say); }
    if (cur.waves) wave(); if (cur.orbs) { s.orb = cur.orbs.map(o => o.slice()); orbAll = s.orb.length; }
    if (cur.who) { const [x, y] = cur.from; c.npc = bot(0, cur.who.c, x, y, 'pistol', { ...cur.who, npc: 1, path: cur.path, i: 0 }); }
    if (cur.boss) { const B = cur.boss[0]; c.boss = foe(['boss', ...B.at, 'hunt', B.c], { boss: 1, inv: T + 2500 }); if (cur.hp) s.pl[c.boss].hp = Math.round(cur.hp * L[3]); c.max = s.pl[c.boss].hp; s.pl[c.boss].u = 0; }
    if (cur.dark) event('dark', cur.dark); else if (cur.lv || cur.storm) event('storm', big);
    show();
  }
  function duel(k) { // 다섯 대 다섯: 규칙의 라운드를 그대로 쓴다. 0 = 여는 쪽(공격), 1 = 잠그는 쪽(수비)
    const sd = k ? 1 - side : side, D = E.duel[sd], us = E.sides[sd].c, them = E.sides[1 - sd].c; Object.assign(cur, { t: D.t, p: D.p, sd });
    for (const b of bots()) delete s.pl[b]; const p = mine(); p.c = us[0]; p.sg = null; armMe(E.gun);
    us.slice(1).forEach((ch, n) => { const q = s.pl[bot(0, ch, 0, 0, n % 2 ? 'rifle' : 'smg', {})]; q.sg = null; }); them.forEach((ch, n) => { const q = s.pl[bot(1, ch, 0, 0, n % 2 ? 'smg' : 'rifle', {})]; q.sg = null; });
    s.rd = sd * 5; s.sc = [0, 0]; W.startRound(s, Date.now()); for (const b of bots()) s.pl[b].hp = s.pl[b].t ? Math.round(100 * L[3]) : 100; s.ph = 'live'; s.end = Date.now() + 150000; s.orb = []; s.bk = 0; calm(); p.u = 0; hp0 = 100; talk(D.say); show();
  }
  const gone = () => !c.ids.some(b => s.pl[b]?.al);
  function ready() { // 이 단계를 다 했는가
    const p = mine(), at = cur.at, by = at && d2(p, ...at) < (cur.k === 'use' ? 75 : 100) && p.z < 40;
    if (cur.k === 'go') return by;
    if (cur.k === 'use') { const on = by && H.keys.has('KeyF'); c.n = Math.max(0, Math.min(cur.sec, c.n + (on ? c.dt : -c.dt * 2) / 1000)); if (on && T - (c.tick || 0) > 450) { c.tick = T; H.play('beep', .35); } return c.n >= cur.sec; }
    if (cur.k === 'collect') { const n = orbAll - s.orb.length; if (n > c.n) { c.n = n; H.play('ready', .7); } return !s.orb.length; }
    if (cur.k === 'chase') { const q = s.pl[c.npc]; if (q.sg.i >= 6 && c.w < cur.waves.length) wave(); return q.sg.i >= cur.path.length && d2(p, q.x, q.y) < 140; }
    if (cur.k === 'boss') { const q = s.pl[c.boss]; if (q?.al) { phase(q); return false; } if (!after) after = T + (Date.now() - (s.fin || 0) < 2000 ? s.fsec * 1000 + 600 : 2500); for (const b of c.ids) if (s.pl[b]?.al) W.hurt(s, null, s.pl[b], 999, 'burn', 'body', Date.now()); return T > after; }
    if (cur.k === 'kill' || cur.k === 'hold') {
      if (cur.k === 'hold') { const n = c.ids.filter(b => s.pl[b]?.al && d2(s.pl[b], ...at) < 105).length; c.hp = n ? c.hp - n * 5 * c.dt / 1000 : Math.min(100, c.hp + 2 * c.dt / 1000); if (n && T - (c.bell || 0) > 2500) { c.bell = T; H.play('beep2', .5); } if (c.hp <= 0) { fall(cur.n ? `잔상을 막지 못했습니다 (${cur.n})` : '코어가 잔상에 덮였습니다'); return false; } }
      if (!gone()) return false; if (c.w >= cur.waves.length) return true;
      if (!c.next) c.next = T + 2200; else if (T > c.next) { wave(); if (cur.storm) event('storm', big); } return false;
    }
    if (cur.k === 'duel') { if (!res || T < after) return false; if (res[0] === 0) { s.msg = ''; return true; } fall(res[1]); return false; }
  }
  function press(p, dt) { // 제한 시간과 굳는 그림자
    if (cur.sec && cur.k !== 'use' && T - c.t > cur.sec * 1000) return fall(cur.lost);
    if (!cur.still) return; if (!c.at || d2(p, ...c.at) > 40) { c.at = [p.x, p.y]; c.stop = T; } c.stiff = T - c.stop > 2500;
    if (c.stiff) { p.hp -= 22 * dt / 1000; if (T - (c.bell || 0) > 700) { c.bell = T; H.play('beep2', .5); } if (p.hp <= 1) { p.hp = 1; fall('그림자 속에서 몸이 굳었습니다'); } }
  }
  function phase(q) { // 우두머리: 체력이 3분의 1 줄 때마다 모습과 자리가 바뀌고 잔상을 부른다
    const n = Math.min(2, Math.floor((1 - q.hp / c.max) * 3)); if (n <= c.n) return; c.n = n; const B = cur.boss[n]; q.sg.inv = T + 2500; q.c = B.c; q.cq = []; q.kitCD = []; q.u = n > 1 ? W.ULT : 0; [q.x, q.y] = q.sg.home = B.at; q.ox = q.x; q.oy = q.y; q.rt = 0; q.root = q.tst = q.brn = 0;
    s.ev.push({ q: ++s.seq, t: 'sil', by: '', z: 0, v: [q.x, q.y, 160] }); event('dark', 3000); for (const f of B.with || []) foe(f); talk(cur.mid[n]);
  }
  function fall(why) { if (dead) return; downs++; dead = T; c.why = why; H.play('powerdown', .6); show(); }
  function next() {
    H.play('ready'); after = 0; if (c.npc) delete s.pl[c.npc];
    if (i + 1 < E.steps.length) { if (cur.k === 'duel') { st = 'wait'; sheet({ eye: '절반이 지났습니다', t: '이제 자리를 바꿉니다', p: `상대의 이유로도 싸워 봐야 하니까요. 이번에는 ${E.sides[1 - side].n}입니다.`, go: [['시작하기', () => { st = 'play'; resume(); enter(i + 1); }]] }); return; } return enter(i + 1); }
    st = 'wait'; cur = null; s.msg = ''; show(); hold(); for (const b of bots(g => !g.pal)) delete s.pl[b]; H.season.scene(ep, null, E.cut, 99, result);
  }
  function result() {
    const got = 1 | (downs ? 0 : 2) | (T <= E.par * 1000 ? 4 : 0), was = H.count()[key(no - 1)] || 0, all = was | got; H.save(key(no - 1), all);
    const n = { ...H.count(), [key(no - 1)]: all }, full = EPS.every((_, k) => partOf(k)[0] !== SE || n[key(k)]), nx = H.season.eps[ep + 1], gift = H.gift(SE), name = SE > 1 ? '셋을 세지 못한 사람' : '3초를 되찾은 사람';
    sheet({ eye: `${ep + 1}화 끝`, t: title, big: stars(all), rows: [[STARS[0], got & 1], [STARS[1], got & 2, downs ? `${downs}번 쓰러짐` : ''], [`${clock(E.par * 1000)} 안에 끝내기`, got & 4, clock(T)]], p: gift ? `여섯 화를 모두 끝냈습니다. ${gift}을 받으세요. 칭호 「${name}」도 얻었습니다.` : nx ? `다음 이야기는 「${nx[1]}」입니다.` : full && !was ? `여섯 화를 모두 끝냈습니다. 칭호 「${name}」을 얻었습니다. 프로필에서 끼울 수 있습니다.` : H.season.last || '시즌 1의 이야기가 모두 끝났습니다. 서른한 번째는 누구일까요?',
      go: [...gift ? [['보상 받기', H.out]] : nx ? [['다음 화', () => { location.href = '?solo=1&story=' + (no + 1); }]] : [], ['다시 하기', () => location.reload()], ['이야기 목록', H.out]] });
  }

  // ---- 화면: 할 일 칸, 무전, 카드 ----
  const el = $('saga'), say = $('sagaS'), dlg = $('sagaD'), use = t => H.touch ? t.replace(/F를( 5초| 3초)? ?(누르고|눌러)/g, (_, n = '', v) => `설치 해체 단추를${n} ${v}`) : t;
  function show() {
    const k = !cur ? '' : dead ? '다시 일어나는 중' : cur.k === 'collect' ? `${c.n} / ${orbAll}` : cur.k === 'kill' || cur.k === 'hold' ? `남은 잔상 ${c.ids.filter(b => s.pl[b]?.al).length}` + (cur.waves.length > 1 ? ` · ${c.w} / ${cur.waves.length}번째` : '') : '', sig = [i, k, !!cur, cur?.t].join();
    if (sig === hud) return; hud = sig; el.hidden = !cur; if (!cur) return;
    el.replaceChildren($$('small', '', `${ep + 1}화 ${title} · ${i + 1} / ${E.steps.length}`), $$('h2', '', cur.t), $$('p', '', use(cur.p)), $$('b', '', k));
  }
  function radio() {
    if (T < lineEnd) return; const l = lines.shift(); say.hidden = !l; if (!l) return;
    lineEnd = T + 1500 + l[1].length * 85; const f = $$('i'); H.face(f, l[0]); const w = $$('div'); w.append($$('b', '', H.name(l[0])), $$('span', '', l[1])); say.replaceChildren(f, w); H.play('radio', .5);
  }
  const hold = () => { busy = true; H.keys.clear(); H.mouse.down = H.mouse.right = false; say.hidden = true; if (document.pointerLockElement) H.free(); };
  const resume = () => { busy = false; if (s.pz) run([{ t: 'pause' }]); s.feed = []; H.grab(); };
  function sheet({ eye, t, big, rows, p, pick, go }) { // 가운데 카드: 시작, 편 고르기, 결과
    hold(); const box = $$('div', 'row');
    for (const [n, f] of go) { const b = $$('button', box.childElementCount ? '' : 'cta', n); b.onclick = () => { dlg.close(); f(); }; box.append(b); }
    const ch = pick && $$('div', 'pick'); if (pick) { pick.list.forEach(([n, d], k) => { const b = $$('button'); b.append($$('b', '', n), $$('span', '', d)); b.ariaPressed = k === pick.on; b.onclick = () => { pick.set(k); for (const o of ch.children) o.ariaPressed = o === b; }; ch.append(b); }); }
    dlg.style.setProperty('--map', `url(art/season-${map}.webp)`); dlg.setAttribute('aria-label', t);
    dlg.replaceChildren($$('small', '', eye), $$('h2', '', t), ...big ? [$$('div', 'stars', big)] : [], ...rows ? [(() => { const u = $$('ul'); for (const [n, ok, more] of rows) { const l = $$('li', ok ? 'ok' : ''); l.append($$('span', '', (ok ? '★ ' : '☆ ') + n), $$('span', '', more || '')); u.append(l); } return u; })()] : [], $$('p', '', p), ...ch ? [ch] : [], box);
    dlg.showModal(); box.firstChild.focus();
  }
  dlg.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') e.preventDefault(); }; dlg.oncancel = e => e.preventDefault();
  const start = () => sheet({ eye: `스토리 모드 · 시즌 ${SE} ${ep + 1}화`, t: title, p: `${E.goal} ${E.sides ? '' : H.name(E.hero) + '로 플레이합니다.'}`, pick: { list: LEVEL, on: level, set: k => { level = k; L = LEVEL[k]; H.store('saga', { d: k }); } }, go: [['시작하기', () => H.season.scene(ep, null, 0, E.cut, E.sides ? choose : go)], ['이야기 목록', H.out]] });
  const choose = () => sheet({ eye: '어느 편에 설까요?', t: '먼저 맡을 쪽을 고르세요', p: '절반이 지나면 자리를 바꿔 다른 쪽도 맡습니다.', pick: { list: E.sides.map(d => [d.n, `${H.name(d.by)}: ${d.w}`]), on: 0, set: k => { side = k; } }, go: [['시작하기', go]] });
  const go = () => { st = 'play'; T = 0; cp = E.start; if (!E.sides) { for (const b of bots(g => g.cold)) delete s.pl[b]; } resume(); enter(0); };

  function begin() { // 맵을 열고 사람을 놓는다. 첫 카드와 대사가 나오는 동안 모형을 미리 굽는다
    s.calm = 1; run([{ t: 'stop' }, { t: 'nobot' }]); const p = mine(); p.t = 0; p.c = E.hero; run([{ t: 'start', map }]);
    s.ph = 'live'; s.rd = 0; clean(); calm(); s.bk = Infinity; p.u = 0; putMe(E.start, E.hero); armMe(E.gun);
    const cold = (t, ch) => { s.pl[bot(t, ch, ...E.start, 'pistol', { cold: 1 })].al = false; };
    E.pals.forEach((ch, n) => bot(0, ch, E.start[0] + 10, E.start[1] + 45 * (n ? -1 : 1), 'rifle', { pal: n + 1, reach: 800, acc: .2, burst: 3, rest: 900, go: '' }));
    for (const ch of E.cast) cold(1, ch); if (E.sides) for (const [t, sd] of [[0, 0], [1, 1]]) for (const ch of E.sides[sd].c) cold(t, ch); // 두 번째 판의 색은 그 앞 카드가 떠 있는 동안 굽는다
    st = 'wait'; start();
  }
  return {
    get busy() { return busy; }, get duel() { return cur?.k === 'duel'; },
    ghost: id => !!s.pl[id]?.sg?.ghost,
    tick() { // 규칙을 돌리기 직전마다
      const S = H.S(), p = mine(), now = Date.now(); if (!S || !p) return; if (st === 'boot') return begin();
      const stop = busy || H.menu(); if (stop !== !!s.pz) { run([{ t: 'pause' }]); s.feed = []; } const dt = Math.min(250, now - (last || now)); last = now; if (stop) return;
      if (st !== 'play' || !synced()) return; W.GEO[map].turn?.forEach(d => { s.dw[d] = 0; }); T += dt; c.dt = dt; p.cr = 0; s.dr = s.dr.filter(o => !(cur.at && d2(o, ...cur.at) < 130)).slice(-4);
      if (cur.k !== 'duel') { s.end = now + 90000; s.ph = 'live'; if (s.bk === Infinity) s.bk = now; }
      if (T > aimT) { aimT = T + 450; if (!aim || d2(aim, p.x, p.y) > 40) aim = { x: p.x, y: p.y }; }
      if (p.sk) p.sk = p.sk.map(n => Math.max(n, 3));
      if (p.hp < hp0) hpT = heal = T; else if (p.al && p.hp < 100 && T - hpT > 4500 && T - heal > 200) { heal = T; p.hp = Math.min(100, p.hp + 3); } hp0 = p.hp; if (p.al && !dead) press(p, dt);
      for (const b of bots()) { const q = s.pl[b]; if (q.al) q.at = 0; else if (q.sg && !q.sg.cold) { if (!q.at) q.at = T; else if (T - q.at > 3400) delete s.pl[b]; } } // 쓰러진 모습을 보여 준 뒤 치운다
      if (cur.fall && !c.fell && p.x > cur.fall[1]) { c.fell = 1; event('fall', 2500, 1, cur.fall[0]); }
      if (cur.k === 'duel' && !p.al && !res) { if (!dead) { dead = T; downs++; } if (T - dead > 5000) { dead = 0; const at = W.MAPS[map][cur.sd ? 'def' : 'atk'], w = p.w; putMe(at); armMe(E.gun); } show(); return; }
      if (cur.k !== 'duel' && !p.al) fall('쓰러졌습니다');
      if (dead) { if (T - dead > 2600) { if (cur.k === 'duel') s.msg = ''; enter(i, true); } return; }
      if (ready()) next(); else if (!dead) { show(); radio(); }
    },
    frame(now, G) { // 3차원 장면: 가야 할 곳의 빛기둥, 바닥의 길 표시, 코어
      if (!cur || busy) return; const p = goal(); if (cur.at && cur.k !== 'boss') { G.beam(...cur.at, cur.k === 'hold' && c.hp < 40 ? '#ff6b5e' : '#7df4e5'); if (cur.k === 'hold') G.ring(...cur.at, 105, '#7df4e5'); }
      if (now > dotT) { dotT = now + 350; dots = p && !p.foe ? route(p) : []; } dots.forEach(([x, y], k) => G.dot(x, y, (k * .22 - now / 900) % 1));
    },
    draw(ctx, CW, CH, text, mark) { // 글자 화면
      if (!cur || busy) return; const p = mine(), g = goal(); if (g) mark(g.x, g.y, g.foe ? '#ff7668' : '#ffd166');
      const bar = (n, v, col) => { const w = Math.min(420, CW * .5); ctx.fillStyle = '#051720d9'; ctx.fillRect(CW / 2 - w / 2 - 8, 10, w + 16, 40); text(n, CW / 2, 28, 15, '#fff9ed'); ctx.fillStyle = '#ffffff30'; ctx.fillRect(CW / 2 - w / 2, 36, w, 7); ctx.fillStyle = col; ctx.fillRect(CW / 2 - w / 2, 36, w * Math.max(0, v), 7); };
      if (cur.k === 'boss' && s.pl[c.boss]?.al) { const q = s.pl[c.boss]; bar(q.n + (q.sg.inv > T ? ' (모습이 바뀌는 중)' : ''), q.hp / c.max, q.sg.inv > T ? '#9fb6c2' : '#ff7668'); }
      if (cur.sec && cur.k !== 'use' && !dead) { const v = 1 - (T - c.t) / cur.sec / 1000; bar(`${cur.n} ${Math.ceil(Math.max(0, v) * cur.sec)}초`, v, v < .25 ? '#ff7668' : '#ffd166'); }
      if (c.stiff && !dead) text('몸이 굳고 있습니다. 움직이세요!', CW / 2, CH * .4, 24, '#ff7668');
      if (cur.k === 'hold') bar((cur.n || '코어') + ' ' + Math.ceil(c.hp) + '%', c.hp / 100, c.hp < 40 ? '#ff7668' : '#79ffe1');
      if (cur.k === 'duel') bar(s.ph === 'planted' ? '장치가 터지기까지 ' + clock(Math.max(0, s.end - Date.now())) : '남은 시간 ' + clock(Math.max(0, s.end - Date.now())), Math.max(0, s.end - Date.now()) / (s.ph === 'planted' ? 35000 : 150000), s.ph === 'planted' ? '#ff7668' : '#79ffe1');
      if (cur.k === 'use' && p.al && d2(p, ...cur.at) < 75) { text(H.touch ? '설치 해체 단추를 누르고 계세요' : '[F] 누르고 계세요', CW / 2, CH * .57, 19, '#ffd166'); if (c.n) { ctx.fillStyle = '#222'; ctx.fillRect(CW / 2 - 150, CH * .57 + 14, 300, 12); ctx.fillStyle = '#ffd166'; ctx.fillRect(CW / 2 - 150, CH * .57 + 14, 300 * c.n / cur.sec, 12); } }
      if (dead) { ctx.fillStyle = `rgba(3,13,21,${Math.min(.72, (T - dead) / 1400)})`; ctx.fillRect(0, 0, CW, CH); text(cur.k === 'duel' && !res ? `쓰러졌습니다. ${Math.max(1, Math.ceil((5000 - T + dead) / 1000))}초 뒤 다시 들어갑니다` : c.why, CW / 2, CH / 2 - 14, 28, '#fff9ed'); if (cur.k !== 'duel' || res) text('이 단계의 처음부터 다시 시작합니다', CW / 2, CH / 2 + 22, 17, '#b9d7da'); }
    },
    jump: k => { for (const b of bots(g => !g.pal)) delete s.pl[b]; enter(k); }, // 시험용
    goalOf: () => goal(), // 시험용
    get state() { return { st, i, k: cur?.k, T, downs, c, busy, left: cur && c.ids.filter(b => s.pl[b]?.al).length }; },
  };
  function goal() { // 지금 가야 할 자리
    if (dead) return null; const p = mine(), near = a => a.sort((a, b) => d2(p, a.x, a.y) - d2(p, b.x, b.y))[0];
    if (cur.k === 'collect') return near(s.orb.map(([x, y]) => ({ x, y })));
    if (cur.k === 'chase') return s.pl[c.npc];
    if (cur.k === 'duel') { const d = s.dev || s.dd || (cur.sd ? null : p.dv ? near(H.sites().map(o => ({ x: o.x + o.w / 2 - 60, y: o.y + 60 }))) : null); return d; }
    if (cur.k === 'go' || cur.k === 'use') return { x: cur.at[0], y: cur.at[1] };
    const q = near(c.ids.map(b => s.pl[b]).filter(q => q?.al)); return q && { x: q.x, y: q.y, foe: 1 };
  }
  function route(p) { // 봇의 길찾기 표를 내 자리에서부터 따라간다. 두 칸마다 점 하나
    const f = W.field(s, Math.floor(p.x / CELL), Math.floor(p.y / CELL), 0), N = f.W * f.H, out = []; let n = W.cellAt(f, [me.x, me.y, 0]) % N, x = n % f.W, y = (n - x) / f.W;
    for (let k = 0; k < 26; k++) { let b = null, bd = f.d[x + y * f.W]; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, m = X + Y * f.W; if (X < 0 || Y < 0 || X >= f.W || Y >= f.H || !f.open[m] || dx && dy && !(f.open[X + y * f.W] && f.open[x + Y * f.W])) continue; if (f.d[m] < bd) { bd = f.d[m]; b = [X, Y]; } } if (!b) break; [x, y] = b; if (k % 2 && k > 1) out.push([x * CELL + CELL / 2, y * CELL + CELL / 2]); }
    return out;
  }
}
window.saga = { PER, partOf, EPS, KIND, LEVEL, play, key, stars, opened };
}
