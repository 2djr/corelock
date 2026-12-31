// SKINS-BEGIN (test.js도 이 구간을 읽는다)
const GIFT = { zero: 2, haru: 3, sumbi: 4, simji: 5, hanul: 99 }; // 시즌 패스로만 받는 캐릭터와 그 시즌. 99는 아직 안 파는 캐릭터(TRY_OUT)
// 총 스킨: 컨셉 하나가 무기 11종 전부에 있다. 번호 = 배열 순서 + 1이고 저장되므로 새 컨셉은 맨 뒤에만 붙인다. t: -1은 없앤 스킨: 줄은 지우지 않고 rules.js의 SKIN_GONE에도 적는다. 가진 사람은 takeBack이 코어로 돌려준다
// gift(마지막 날)가 있으면 기간 한정 스킨: 받는 기간과 그 뒤에도 뽑기에서 늘 빠진다. 기간 한정은 꼭 gift를 적는다. cup이면 대회 상품(뽑기에서 빠지고 서버의 prize.js가 from부터 준다), guns 있는 무기가 정해진 스킨, t 등급, c [쇠, 어두운 부분, 장식, 빛(예광탄, 총구 불꽃)], pat 무늬(PATTERN), deco 덧붙이는 모양(DECO), snd 총소리에 얹는 음 [처음, 끝, 종류, 길이], flow 무늬가 흐르는 빠르기
// p 뽑기 확률, cost 골라서 바로 사는 값(없으면 뽑기로만). 그 등급 아무거나 하나를 뽑는 데 드는 평균(210, 330, 670, 1820)보다 비싸게 둔다
const TIERS = [{ n: '일반', c: '#9db2c0', p: 47.5, cost: 250 }, { n: '희귀', c: '#45a6ff', p: 30, cost: 500 }, { n: '영웅', c: '#b16cff', p: 15, cost: 1000 }, { n: '전설', c: '#ffb52e', p: 5.5, cost: 2500 }, { n: '신화', c: '#ff4a70', p: 1.5 }, { n: '초월', c: '#7df4ff', p: .5 }, { n: '시즌', c: '#ffffff', p: 0 }]; // 시즌: 초월보다 높은 등급. 뽑기로는 안 나오고 시즌 동안의 승리로만 받는다
const GRAD_OPEN = true; // 졸업(93번) 스킨을 여는 스위치. 닫혀 있으면 무기고와 첫 화면에 없고, 서버(server.js)도 이 줄을 읽어 요청을 막는다. 열 때 여기만 true로 바꾸고 news.js에 한 줄을 더한다
const SKINS = [
  { n: '모래바람', t: 0, c: ['#8d7b5e', '#4b4032', '#e2c98f', '#ffe2a0'], d: '바짝 마른 사막의 얼룩무늬' },
  { n: '숲그늘', t: -1, c: ['#56614a', '#23291f', '#9fb46a', '#e4ffa8'], d: '나뭇잎 사이로 빛이 떨어진 얼룩무늬' },
  { n: '칠판', t: -1, c: ['#8a6a43', '#4a3724', '#f4f1e4', '#ffffff'], d: '분필 낙서가 남은 교실 칠판' },
  { n: '체크 담요', t: 0, c: ['#5c6470', '#262b33', '#f0d9a8', '#ffd9b0'], d: '겨울 무릎 담요의 체크무늬' },
  { n: '형광펜', t: 0, c: ['#4f5866', '#20242c', '#ff5fa2', '#f6ff5a'], d: '시험 전날의 밑줄 자국' },
  { n: '벚꽃길', t: 1, c: ['#a5828d', '#4a2f3b', '#ff9dbd', '#ffc3d8'], d: '꽃잎이 흩날리는 봄 등굣길', deco: 'blossom' },
  { n: '파도결', t: -1, c: ['#7f93a8', '#142c52', '#f2f6fa', '#8fd8ff'], d: '겹겹이 밀려오는 푸른 물결', deco: 'wave' },
  { n: '과자가게', t: 1, c: ['#8fd9d0', '#7a4a34', '#ff5d7e', '#ffb7e0'], d: '사탕 줄무늬와 알록달록 가루', deco: 'candy' },
  { n: '픽셀', t: 1, c: ['#39406b', '#14172e', '#53f2a0', '#53f2a0'], d: '오락실 화면에서 튀어나온 네모들', deco: 'pixel' },
  { n: '수박화채', t: 1, c: ['#e8445a', '#1f4d2b', '#f5fbe9', '#ff8d98'], d: '한여름 평상 위의 수박', deco: 'melon' },
  { n: '서리결정', t: 2, c: ['#a9cfe4', '#27506e', '#e9fbff', '#8ff0ff'], d: '총열을 타고 자라난 얼음 가시', deco: 'ice' },
  { n: '용암굴', t: 2, c: ['#4c3a36', '#1c1413', '#ff7a1c', '#ff8a2a'], d: '갈라진 바위 틈으로 끓는 쇳물', deco: 'lava', flow: .012 },
  { n: '태엽공방', t: 2, c: ['#b5863f', '#3b2a1c', '#e3b860', '#ffcf6b'], d: '톱니바퀴와 구리관으로 돌아가는 총', deco: 'gear' },
  { n: '단청', t: 2, c: ['#c9a24a', '#5a1f1a', '#e4572e', '#ffcf5e'], d: '처마 끝이 하늘로 들린 다섯 빛깔 단청', deco: 'eaves' },
  { n: '천둥북', t: 3, c: ['#68709a', '#171a33', '#ffd83a', '#ffe95a'], d: '방아쇠를 당길 때마다 북이 울리고 번개가 친다', deco: 'thunder', snd: [90, 45, 'triangle', .28], flow: .03 },
  { n: '심해등불', t: 3, c: ['#2e6a78', '#06202c', '#6dffe0', '#5dfff0'], d: '빛 없는 바다에서 총을 감아 오른 촉수', deco: 'deep', snd: [320, 90, 'sine', .3], flow: .015 },
  { n: '은하수', t: 3, c: ['#6a5a9c', '#120d2b', '#d9b8ff', '#c9a0ff'], d: '별이 흐르는 몸통과 그 둘레를 도는 행성', deco: 'galaxy', snd: [1400, 500, 'sine', .22], flow: .02 },
  { n: '산군', t: 3, c: ['#c9782a', '#2a1a12', '#fff3dd', '#ffab3d'], d: '민화 속 호랑이가 총구에서 으르렁댄다', deco: 'tiger', snd: [140, 60, 'sawtooth', .24] },
  { n: '구미호', t: 4, c: ['#e9c9a0', '#6b1f2a', '#ff5a4d', '#59e8ff'], d: '아홉 꼬리가 살랑이고 여우불이 총열을 맴돈다', deco: 'fox', snd: [900, 1500, 'sine', .2], flow: .012 },
  { n: '천문의', t: 4, c: ['#d8b25a', '#0d1738', '#ffe39a', '#9fc4ff'], d: '황금 고리가 돌며 별자리를 그리는 천문 기구', deco: 'orrery', snd: [660, 1320, 'triangle', .25], flow: .01 },
  { n: '불새', t: 4, c: ['#ffb03a', '#5a1208', '#ffe07a', '#ff7a1c'], d: '날갯짓할 때마다 깃털 끝이 타오른다', deco: 'phoenix', snd: [240, 700, 'sawtooth', .18], flow: .03 },
  { n: '화이트 크리스마스', t: 4, c: ['#e9bf55', '#123c2a', '#e3243b', '#ffe9a3'], d: '루돌프가 빨간 코를 밝히고 꼬마 썰매가 총열을 도는 성탄 한정판', deco: 'xmas', snd: [1318, 1568, 'triangle', .22], dots: ['#ffffff', '#ffe28a'], gift: '2026-12-25', // 뽑기에는 나오지 않고, 이날(한국 시간)이 끝날 때까지 무기고에서 무료로 받는다
    song: [[4, 0], [4, 1], [4, 2], [4, 4], [4, 5], [4, 6], [4, 8], [7, 9], [0, 10], [2, 11.5], [4, 12]] },
  { n: '청바지', t: -1, c: ['#7b8794', '#22304f', '#f0a040', '#ffc46b'], d: '주황 실로 두 번 박은 튼튼한 청바지' },
  { n: '신문지', t: -1, c: ['#8f8b80', '#2b2925', '#e9e2cf', '#fff3cf'], d: '어제의 기사를 둘둘 만 신문지' },
  { n: '택배 상자', t: 0, c: ['#a9a093', '#5e4226', '#d8483a', '#ffd79a'], d: '테이프로 꽁꽁 싸맨 골판지 상자' },
  { n: '장마', t: -1, c: ['#7c93a8', '#24364a', '#ffd23f', '#b8e6ff'], d: '노란 우산 위로 떨어지는 빗방울' },
  { n: '바둑판', t: 0, c: ['#8c6a3c', '#3a2a17', '#f5f2ea', '#ffe6ae'], d: '나무판 위에서 겨루는 흑돌과 백돌' },
  { n: '금붕어', t: -1, c: ['#8fb9c4', '#10404a', '#ff6a3c', '#ffb38a'], d: '연못을 유유히 헤엄치는 금붕어', deco: 'koi' },
  { n: '라면 한 그릇', t: 1, c: ['#e8c25a', '#7a2318', '#fff1cf', '#ffd45a'], d: '김이 모락모락 나는 야식', deco: 'ramen' },
  { n: '야광별', t: 1, c: ['#5a6cae', '#151b3d', '#b9ff7a', '#c8ff8a'], d: '불을 끄면 빛나는 천장의 별 스티커', deco: 'glowstar' },
  { n: '결승골', t: 1, c: ['#8d99a3', '#16181d', '#ffffff', '#9dffb0'], d: '골망을 흔드는 마지막 한 방', deco: 'soccer' },
  { n: '무당벌레', t: -1, c: ['#6a7078', '#17181c', '#ff3b30', '#ff8a7a'], d: '등딱지를 열고 날아오르는 무당벌레', deco: 'bug' },
  { n: '청자', t: 2, c: ['#d9b35c', '#2f5a50', '#eef6ec', '#a8ffe0'], d: '학이 나는 비취빛 도자기, 그 속에서 향로가 달그락거린다', deco: 'celadon' },
  { n: '독버섯', t: 2, c: ['#8a6bb0', '#2a1838', '#ff4fa0', '#9dff5c'], d: '밤마다 포자를 뿜는 숲의 버섯', deco: 'shroom' },
  { n: '로켓 발사', t: 2, c: ['#dfe5ea', '#2a3442', '#ff5a36', '#ffb03a'], d: '카운트다운이 끝나면 불을 뿜는다', deco: 'rocket' },
  { n: '해적선', t: 2, c: ['#c79a45', '#2e1c12', '#d63a2f', '#ffd76a'], d: '돛을 올리고 보물을 찾아 떠난 배', deco: 'pirate' },
  { n: '용오름', t: 4, c: ['#ffc545', '#0b1140', '#8a4dff', '#7df4ff'], d: '남청 비늘의 용이 흰 갈기를 휘날리며 여의주를 품었다', deco: 'dragon', snd: [330, 990, 'sine', .26], dots: ['#8ff5ff', '#ffe08a'] },
  { n: '얼룩말', t: 0, c: ['#8d9196', '#1b1a1d', '#f6f3ec', '#ffffff'], d: '초원을 가로지르는 검고 흰 줄무늬' },
  { n: '젖소', t: 0, c: ['#b9b2ad', '#2a2524', '#f3a7b0', '#ffe0e4'], d: '목장에서 막 나온 얼룩덜룩한 무늬' },
  { n: '떡볶이', t: 0, c: ['#c8b59a', '#5a1410', '#ffd9a8', '#ff9a6b'], d: '매콤달콤한 국물에 빠진 떡과 어묵' },
  { n: '계란후라이', t: 0, c: ['#9fb0b4', '#1d4a4c', '#ffb62e', '#ffe08a'], d: '아침 프라이팬 위의 반숙 노른자' },
  { n: '김밥', t: -1, c: ['#c2a878', '#1c2420', '#ffd23f', '#fff3c0'], d: '소풍 가는 날 아침의 꽁다리까지' },
  { n: '노선도', t: -1, c: ['#98a2ac', '#25303c', '#2f7de0', '#9fd0ff'], d: '어디로 돌아가도 이어지는 도시의 지하철' },
  { n: '공사장', t: 0, c: ['#8c8f92', '#1d1d1f', '#ffcc1a', '#ffe36b'], d: '들어오지 마시오, 노랑과 검정의 경고 띠' },
  { n: '모눈종이', t: -1, c: ['#a7b4c2', '#2b3d5c', '#e2503c', '#bfe0ff'], d: '수학 시간에 그리다 만 포물선' },
  { n: '바코드', t: -1, c: ['#a0a4a8', '#17181a', '#e2303a', '#ffffff'], d: '삑, 계산대를 지나온 총' },
  { n: '뭉게구름', t: 0, c: ['#b7cbdc', '#3c6f9e', '#ffffff', '#fff3c4'], d: '운동장에 누워 올려다본 여름 하늘' },
  { n: '고양이 발자국', t: -1, c: ['#c7a988', '#6a4630', '#f58a9a', '#ffd0d6'], d: '새벽 다섯 시에 이불 위를 지나간 흔적' },
  { n: '네모 위장', t: -1, c: ['#7f8a94', '#262d36', '#b8c4cf', '#d6e8ff'], d: '도시 한복판에서 사라지는 회색 네모들' },
  { n: '대나무숲', t: -1, c: ['#8fa06a', '#1d3a22', '#d8e8a0', '#d9ffb0'], d: '바람이 불면 사각거리는 초록 숲' },
  { n: '단풍길', t: 0, c: ['#b08a5a', '#4a2318', '#ffb52e', '#ffd98a'], d: '책갈피에 끼워 두려고 주운 가을' },
  { n: '장난감 블록', t: 0, c: ['#c3c8cc', '#33383e', '#ffd23f', '#fff0b0'], d: '맨발로 밟으면 지는 알록달록 블록' },
  { n: '회로판', t: 0, c: ['#c9a24a', '#0c3526', '#e9c65a', '#8dffb0'], d: '납땜 냄새가 가시지 않은 초록 기판' },
  { n: '등고선', t: -1, c: ['#9a9478', '#3d3a2a', '#f2ead0', '#fff2c0'], d: '꼭대기까지 몇 걸음인지 적힌 산길 지도' },
  { n: '조각보', t: -1, c: ['#c9b48a', '#4a3340', '#f5e9cf', '#ffe9c0'], d: '할머니가 자투리 천으로 이어 붙인 보자기' },
  { n: '물감 범벅', t: 0, c: ['#b9bcc2', '#2c2c34', '#ff4f8a', '#ffffff'], d: '미술실에서 넘어진 뒤 생긴 작품' },
  { n: '악보', t: -1, c: ['#a89878', '#2a221a', '#8c2f2f', '#fff0cf'], d: '한 번도 끝까지 못 친 피아노 소곡' },
  ...[58].map(i => ({ n: '빈 번호 ' + i, t: -1, c: ['#888888', '#333333', '#ffffff', '#ffffff'], d: '' })), // 없앤 스킨의 번호는 다시 쓰지 않는다. 59와 60은 새 초월 두 종의 자리
  { n: '문폴', t: 5, c: ['#e9ecf2', '#141a26', '#2f7bff', '#a9d4ff'], d: '개기일식을 문 백자, 금으로 이은 틈마다 흐르는 푸른 기운', deco: 'moon', snd: [392, 1176, 'sine', .3], dots: ['#ffd98a', '#9dbcff'] },
  { n: '태양 불사조', t: 5, c: ['#e0a23a', '#2a0c10', '#d3203a', '#ffb53a'], d: '유리 깃털 사이로 용암이 흐르는, 꼬리에 작은 태양을 품은 불사조', deco: 'sun', snd: [294, 1176, 'triangle', .3], dots: ['#ffb347', '#ff4a14'] },
  { n: '비취궁', t: 3, c: ['#d8b45a', '#123f36', '#efe3bd', '#7dffce'], d: '금빛 봉황이 비취 기와 위에 내려앉은 궁궐', deco: 'jade', snd: [523, 784, 'triangle', .26] },
  { n: '서리맥', t: 3, c: ['#a9b8dc', '#141a3a', '#cdbcff', '#b9a4ff'], d: '얼어붙은 쇠 속에서 자수정 맥이 심장처럼 뛴다', deco: 'frost', snd: [1800, 900, 'sine', .24] },
  { n: '레퀴엠', t: 5, c: ['#a9a4b4', '#15121f', '#7a3cff', '#b684ff'], d: '쓰러뜨린 수를 모래시계에 새기는 흑요석 까마귀. 옆면에 누적 킬수가 뜬다', deco: 'requiem', snd: [147, 1175, 'sine', .32], dots: ['#8a5cff', '#4a3488'] },
  { n: '붉은 양', t: 4, gift: '2027-01-01', from: '2026-12-26', pick: 1, c: ['#efe8df', '#23252b', '#d3142c', '#ff2f45'], d: '상아빛 장갑을 두른 붉은 기계 양이 2027년의 출발선에 섰다', deco: 'ram', snd: [220, 880, 'sawtooth', .2], dots: ['#ff5a66', '#fff1ea'] },
  { n: '챔피언', t: 5, cup: 1, from: '2026-12-28', guns: ['pistol'], how: '신재혁배 e스포츠 대회에서 우승한 팀이 모두 받습니다', grade: '대회', c: ['#e2ad45', '#0b1a52', '#f6d27a', '#4f8dff'], d: '6-2 사파이어 위에 왕관이 떠 있는 우승자의 권총', deco: 'champion', snd: [392, 1568, 'triangle', .3], dots: ['#ffd36a', '#5a9bff'] },
  { n: '싱크', t: 5, cup: 1, from: '2026-12-28', guns: ['knife'], how: '신재혁배 e스포츠 대회에 참가한 모두가 받습니다', grade: '대회', c: ['#c9cbe6', '#101a4a', '#8a5cff', '#6fe3ff'], d: '함께한 순간이 은하수로 흐르는 유리 검. 여섯 수정과 두 줄기 빛이 6학년 2반을 잇는다', deco: 'sync', snd: [659, 1318, 'sine', .3], dots: ['#7deaff', '#b07cff'] },
  { n: '패러독스', t: 5, c: ['#e8e6ee', '#1c1a26', '#ff4fc0', '#4fe8e0'], d: '청록 문으로 들어간 계단이 분홍 문에서 다시 시작되는 총', deco: 'paradox', snd: [440, 880, 'sine', .3], dots: ['#5ff0e6', '#ff6ad0'] },
  { n: '리바이어던의 척추', t: 4, c: ['#d6bd92', '#2a1c12', '#ff9d2e', '#4ff0dc'], d: '호박 속에 잠든 바다 괴물의 뼈가 총신을 감쌌다', deco: 'leviathan', snd: [73, 220, 'triangle', .4], dots: ['#54eedb', '#ffb04a'] },
  { n: '매드 하우스', t: 4, c: ['#4a1f5c', '#160c1e', '#e9dfc9', '#b45cff'], d: '검은 해가 웃는 상자에서 카드가 끝없이 나오는 유랑 극장', deco: 'madhouse', snd: [311, 1245, 'triangle', .24], dots: ['#c07aff', '#f3e6c8'] },
  { n: '에덴의 포식자', t: 4, c: ['#6f9a34', '#16240f', '#ff5fae', '#c9ff4d'], d: '이슬 맺힌 입을 벌리고 빛을 기다리는 온실의 주인', deco: 'carnivora', snd: [196, 392, 'sine', .32], dots: ['#d6ff6a', '#ff8ac4'] },
  { n: '블랙박스', t: 3, c: ['#ff7a1e', '#1c1a1c', '#b9b4ac', '#ffab54'], d: '마지막 순간의 소리를 두 릴에 감아 둔 주황색 기록 장치', deco: 'blackbox', snd: [880, 440, 'square', .14] },
  { n: '베놈 스트라이크', t: 3, c: ['#2a2d34', '#0f1013', '#a98a50', '#b8ff2e'], d: '검은 갑각 아래로 녹색 독이 꼬리 끝까지 차오른다', deco: 'venom', snd: [130, 520, 'sawtooth', .18] },
  { n: '그랜드 오르간', t: 3, c: ['#5a3420', '#23160f', '#f6efdd', '#ffd36a'], d: '쏠 때마다 은빛 관이 한 음씩 노래하는 오르간', deco: 'organ', snd: [262, 523, 'triangle', .4] },
  { n: '잃어버린 유적', t: 3, c: ['#a89a82', '#17130f', '#cdb98c', '#ff9b3d'], d: '돌판이 제자리를 찾으면 미로에 불빛이 흐른다', deco: 'relic', snd: [98, 294, 'triangle', .34] },
  { n: '벨벳 나이트', t: 3, c: ['#5a123f', '#1d0a18', '#d8cfd2', '#ffca7a'], d: '가면무도회의 촛불과 진주가 벨벳 위에서 흔들린다', deco: 'velvet', snd: [349, 698, 'sine', .3] },
  { n: '벤딩 러시', t: 2, c: ['#e8322e', '#1b2430', '#f4f0e6', '#ffd84a'], d: '단추를 누르면 시원한 캔이 굴러 나오는 자판기', deco: 'vending', snd: [988, 1319, 'square', .1] },
  { n: '스트라이크 텐', t: 2, c: ['#7a1fc0', '#1b1030', '#f4e6cc', '#5ff0e0'], d: '공이 레인을 굴러 핀 열 개를 모두 쓰러뜨린다', deco: 'strike', snd: [110, 660, 'triangle', .24] },
  { n: '허니콤', t: 2, c: ['#f0a51e', '#3a2408', '#fff0c4', '#ffc23d'], d: '벌들이 벌집 총을 오가며 꿀을 모은다', deco: 'honey', snd: [330, 990, 'sine', .22] },
  { n: '파이널 컷', t: 2, c: ['#7a4a28', '#201a16', '#d9b984', '#ffe2a6'], d: '필름이 돌면 총구에서 마지막 장면이 비친다', deco: 'finalcut', snd: [523, 262, 'square', .1] },
  { n: '클로 머신', t: 2, c: ['#ff9ec8', '#33304a', '#a6ead6', '#ffc2ea'], d: '집게가 토끼 인형을 집어 올리는 뽑기 기계', deco: 'claw', snd: [784, 1568, 'sine', .2] },
  { n: '킥플립', t: 2, c: ['#ff6a1c', '#26222b', '#b7dd2a', '#c8f03a'], d: '총구에서 바퀴가 돌고 옆구리에서 보드가 튀어 오른다', deco: 'kickflip', snd: [165, 330, 'sawtooth', .14] },
  { n: '제네시스 랩', t: 2, c: ['#dfe6e2', '#123a36', '#b9a06a', '#6ff0b4'], d: '배양관 속 아기 외계인이 새근새근 잠들어 있다', deco: 'genesis', snd: [587, 1175, 'sine', .24] },
  { n: '제로 시즌 1', t: 6, cup: 1, win: 10, till: '2026-12-29', guns: ['sniper'], how: '시즌 1이 끝나는 12월 29일까지 10번 이기면 받습니다. 승리 수는 순위표에 나오는 그대로이고, 받은 총은 시즌이 끝나도 계속 가집니다', c: ['#dedcd8', '#141416', '#f4f4f2', '#ffffff'], d: '무에서 태어나는 총. 빛줄 윤곽뿐이던 총이 처치할 때마다 한 부분씩 진짜가 된다', deco: 'zero', snd: [196, 1568, 'sine', .34], dots: ['#ffffff', '#c9cdd2'] },
  { n: '인버스', t: 6, cup: 1, win: 6, from: '2026-12-30', till: '2027-01-04', guns: ['shotgun'], how: '시즌 2가 끝나는 1월 4일까지 시즌 패스에서 6승을 하면 받습니다. 받은 총은 시즌이 끝나도 계속 가집니다', c: ['#e9e6ea', '#17151b', '#ff7a5c', '#ffb48c'], d: '총 속에 거꾸로 선 도시가 산다. 처치할 때마다 첨탑과 유리 날개가 자라고, 끝내 거꾸로 선 성당이 종을 울린다', deco: 'inverse', snd: [147, 1175, 'sine', .34], dots: ['#ffb48c', '#fff1ea'] },
  { n: '다시 흐르는 물결', t: 6, cup: 1, win: 6, from: '2027-01-05', till: '2027-01-12', guns: ['lmg'], how: '시즌 3이 끝나는 1월 12일까지 시즌 패스에서 6승을 하면 받습니다. 받은 총은 시즌이 끝나도 계속 가집니다', c: ['#17131f', '#0c0a12', '#8a5cff', '#ff9a3c'], d: '검은 액체 쇠 위에 노을 한 방울이 멈춰 있다. 처치할 때마다 멈췄던 시간이 다시 흘러 물이 튀어 오르고, 휘감기고, 솟구치며 총의 모습이 바뀌고, 다섯 번째에는 노을을 품은 큰 물결이 총을 덮는다', deco: 'dusk', snd: [147, 880, 'sine', .34], dots: ['#ffb066', '#a98bff'] },
  { n: '심해왕의 삼지창', t: 6, cup: 1, win: 6, from: '2027-01-13', till: '2027-01-19', guns: ['rifle'], how: '시즌 4가 끝나는 1월 19일까지 시즌 패스에서 6승을 하면 받습니다. 받은 총은 시즌이 끝나도 계속 가집니다', c: ['#10201d', '#a8ffe0', '#c8ff9a', '#58c8ff'], d: '심해왕이 바다째 움켜쥔 작은 행성. 검은 가시 셋이 그 행성을 쥐고 총이 되었다. 처치할 때마다 등에 가시가 돋고, 날개가 펼쳐지고, 뿔의 왕관이 솟고, 칼날의 고리가 떠오른다', deco: 'trident', snd: [110, 1175, 'sine', .34], dots: ['#a8ffe0', '#c8ff9a'] },
  { n: '두리안', t: 2, guns: ['knife'], as: '철퇴', c: ['#8f9434', '#3d2614', '#d9a441', '#ffd257'], d: '가시 껍질 다섯 쪽이 꽃처럼 벌어지면 금빛 과육이 드러나는 철퇴. 향은 상상에 맡긴다', deco: 'durian', snd: [98, 392, 'triangle', .26], dots: ['#ffe07a', '#b9d65a'] },
  { n: '메두사', t: 4, c: ['#2f6f66', '#1c1d1a', '#c9c5bb', '#a8ff3c'], d: '감은 눈이 떠지는 순간, 조준선 끝의 모든 것이 돌이 된다', deco: 'medusa', snd: [98, 588, 'sawtooth', .22], dots: ['#b4ff5a', '#d9d5c8'] },
  { n: '쇠먹는 짐승', t: 4, c: ['#6a4c38', '#1b1512', '#a9a29a', '#ff8a1e'], d: '전장의 칼과 자물쇠를 삼키며 자란 옛이야기 속 짐승. 배 속은 아직 용광로다', deco: 'ironeater', snd: [65, 196, 'sawtooth', .34], dots: ['#ffa23d', '#ffd9a0'] },
  { n: '야간열차', t: 3, c: ['#1d2f5c', '#0f1322', '#c69a4c', '#ffd27a'], d: '자정에 떠나는 급행. 객실 창마다 아직 내리지 않은 승객이 앉아 있다', deco: 'nightexpress', snd: [156, 311, 'triangle', .34], dots: ['#ffd98a', '#e8edf6'] },
  { n: '레드라인', t: 3, c: ['#b01722', '#17181c', '#c9ccd2', '#5f8dff'], d: '바늘이 붉은 선을 넘으면 배기구가 파랗게 타오른다', deco: 'redline', snd: [82, 330, 'sawtooth', .22], dots: ['#6f9bff', '#ff5a4a'] },
  { n: '악몽 인형', t: 3, c: ['#8a6fae', '#231f26', '#b9a68b', '#b56bff'], d: '버려진 토끼 인형이 가위를 물고 돌아왔다. 태엽은 스스로 감긴다', deco: 'stitches', snd: [523, 740, 'triangle', .24], dots: ['#c58aff', '#a9dcb8'] },
  { n: '졸업', t: 5, c: ['#f0c8b8', '#1b1b30', '#ff9a4a', '#ffb27a'], d: '마지막 노을이 드는 교실의 커튼. 창문 너머에는 빈 책상 하나가 남아 있다', deco: 'graduation', snd: [523, 784, 'sine', .3], dots: ['#ffd2a0', '#ff9ab0'], cup: 1, ask: 1, guns: ['dmr'], how: '요청하고 허락받기', grade: 'GRADUATION 2026 문산초 6-2' },
  { n: '황제의 왼손', t: 6, cup: 1, win: 6, from: '2027-01-20', till: '2027-01-26', guns: ['dmr'], how: '시즌 5가 끝나는 1월 26일까지 시즌 패스에서 6승을 하면 받습니다. 받은 총은 시즌이 끝나도 계속 가집니다', c: ['#cdbb9c', '#1c1f26', '#c98f3a', '#ff9a3c'], d: '왕좌에서 떨어져 나온 황제의 돌 왼손이 그대로 총이 되었다. 처치할 때마다 손가락이 하나씩 펴지고, 손바닥 위에 등불이, 계단이, 다리가, 성문이 섰다가, 다섯 손가락이 다 펴지면 땅 밑에서 올라온 사람들의 도시가 불을 켠다', deco: 'ordohand', tip: -7.1, snd: [131, 523, 'triangle', .34], dots: ['#ffc46a', '#ffe9c4'] },
  { n: '쌍궤도', t: 5, cup: 1, from: '2027-01-04', guns: ['knife'], as: '검', how: '6-2 vs 5-2 반 대항전에 나온 사람에게 관리자가 직접 줍니다', grade: '2026년 문산초 2반s 대항전', role: '참가', c: ['#3f7dff', '#1a1f3a', '#f0c060', '#8f7bff'], d: '파랑과 빨강, 두 궤도가 서로를 감아 돌다 하나의 별에서 만난다. 함께 달린 모두의 칼', deco: 'twinorbit', snd: [440, 880, 'triangle', .28], dots: ['#7fa8ff', '#ff7a68'] },
  { n: '정점', t: 5, cup: 1, from: '2027-01-04', guns: ['pistol'], how: '6-2 vs 5-2 반 대항전에서 이긴 반에게 관리자가 직접 줍니다', grade: '2026년 문산초 2반s 대항전', role: '승리', c: ['#f0c25a', '#2a2350', '#eeeafc', '#7a8cff'], d: '갈라 세운 왕관이 그대로 총이 되었다. 가장 높은 첨탑 아래에서 푸른 별이 쉬지 않고 돈다', deco: 'zenith', tip: -5.7, snd: [523, 1047, 'triangle', .3], dots: ['#ffd27a', '#8fa4ff'] },
  { n: '여명', t: 5, cup: 1, from: '2027-01-04', guns: ['pistol'], how: '6-2 vs 5-2 반 대항전에서 끝까지 싸운 반에게 관리자가 직접 줍니다', grade: '2026년 문산초 2반s 대항전', role: '패배', c: ['#2f6fc8', '#1c1826', '#ff7a2a', '#ff8a4a'], d: '깨진 별의 조각을 자수정 심장이 붙들고 있다. 가장 어두운 밤이 지나면 다시 하나로 이어져 해가 뜬다', deco: 'daybreak', tip: -5.8, snd: [294, 587, 'triangle', .3], dots: ['#ff9a4a', '#c58aff'] },
  { n: '소금 대성당', t: 5, c: ['#f4e6e0', '#0b2a26', '#ffb0a4', '#4ff5bb'], d: '바다가 마른 자리에 소금으로 지은 성당. 창에서 쏟아진 에메랄드 폭포가 탄창을 채운다', deco: 'salt', snd: [523, 1047, 'sine', .34], dots: ['#7dffd0', '#ffc9bd'] }, // 98번과 99번: 재혁의 그림 docs/skins/salt-silk.webp
  { n: '비단 폭풍', t: 5, c: ['#c9152f', '#120c0e', '#e8b04a', '#ff3548'], d: '금빛 가위가 바람을 자르고, 풀려 나온 비단과 금실이 총이 되어 휘몰아친다', deco: 'silk', snd: [330, 1320, 'triangle', .3], dots: ['#ffcf6b', '#ff3a50'] },
  { n: '피트스톱', t: 3, c: ['#f2f0ea', '#1a1b1e', '#ff6a1c', '#ff7a2a'], d: '2초면 바퀴 넷. 빨간 불 다섯이 꺼지는 순간 총구가 먼저 출발한다', deco: 'pitstop', snd: [110, 440, 'sawtooth', .2], dots: ['#ff8a3c', '#ffd070'] },
  { n: '스노글로브 익스프레스', t: 3, c: ['#1b5a5e', '#0e2a30', '#d2a35e', '#ffc873'], d: '유리 너머 산골 마을에는 늘 눈이 온다. 총을 흔들면 빨간 케이블카가 눈보라 속을 달린다', deco: 'snowglobe', snd: [523, 1047, 'sine', .28], dots: ['#f2f7ff', '#ffd08a'] },
  { n: '잭팟 리프', t: 3, c: ['#4a1f78', '#1a0b2e', '#e3b25c', '#5fffd0'], d: '산호초 속 핀볼판. 쏠 때마다 튕기개가 쇠구슬을 쳐 올리고, 운이 좋은 날엔 조개가 열린다', deco: 'jackpot', snd: [659, 1319, 'triangle', .26], dots: ['#7dffda', '#ffc860'] },
];
const gradeOf = s => s.grade || TIERS[s.t].n; // 등급 이름. 졸업과 대회 상품은 초월과 같지만 제 이름(grade)을 쓴다. 그 글자는 위의 표 한 곳에만 있다
const gunsOf = s => s.guns || SKIN_GUNS, DRAW_COST = 100, DRAW10_COST = 900, FREE_DRAWS = 10, freeLeft = b => FREE_DRAWS + (b.dr || 0) - (b.fu || 0), SKIN_GUNS = ['pistol', 'burst', 'magnum', 'smg', 'shotgun', 'carbine', 'rifle', 'dmr', 'lmg', 'sniper', 'knife'];
// 한 번 뽑기: 등급을 확률대로 정하고 그 등급에서 아직 없는 것을 준다. 다 모은 등급은 빼고 나머지로 확률을 나눈다. own = { '번호+무기': 1 }
const tierLeft = (own, t) => SKINS.flatMap((s, i) => s.t === t && !s.gift && !s.cup ? gunsOf(s).filter(w => !own[i + 1 + w]).map(w => ({ k: i + 1, w })) : []);
const TICKETS = [2, 3, 4, 5], gaveOne = (b, t) => t > 3 && !(b.tk & 1 << t), ticketsOf = (b, t) => TICKETS.includes(t) ? gaveOne(b, t) + (b.tg?.[t] || 0) : 0, hasTicket = (b, t) => ticketsOf(b, t) > 0; // 계정마다 신화와 초월 뽑기권 한 장씩(bag.tk: 쓴 등급의 비트). 시즌 패스에서 받은 것은 bag.tg에 장수로
// 스토리 모드 여섯 화를 모두 깬 보상(재혁 2026-12-29): 시즌 s마다 계정에 한 번. 받은 표시는 bag.tk의 6번(시즌 1), 7번(시즌 2) 비트, 스킨 선택권은 bag.tg[0]에 장수로
const STORY_GIFT = { skin: 2, char: 2, draw: 10 }, STORY_CHAR = { 2: 'tempo' }, storyDone = (b, s = 1) => [1, 2, 3, 4, 5, 6].every(i => b.n?.['st' + (i + (s - 1) * 6)]), storyGot = (b, s = 1) => !!(b.tk & 32 << s); // STORY_CHAR: 그 시즌에만 더 주는 캐릭터. 이미 있으면 그 값(CHAR_COST)을 코어로 준다
const chooseLeft = b => b.tg?.[0] || 0, canChoose = (b, k, w) => { const s = Number.isInteger(k) && SKINS[k - 1]; return !!s && chooseLeft(b) > 0 && s.t >= 0 && s.t <= 5 && !s.gift && !s.cup && gunsOf(s).includes(w) && !b.own[k + w]; }; // 초월까지. 기간 한정, 대회 상품, 졸업, 시즌 총은 못 고른다
function drawSkin(own, rnd = Math.random) {
  const left = TIERS.map((_, t) => tierLeft(own, t));
  let x = rnd() * TIERS.reduce((a, T, t) => a + (left[t].length ? T.p : 0), 0);
  for (let t = 0; t < TIERS.length; t++) if (left[t].length && (x -= TIERS[t].p) < 0) return left[t][Math.floor(rnd() * left[t].length)];
  return left.findLast(l => l.length)?.[0] || null; // 전부 모았으면 null
}
// 지금 거저 받을 수 있는 선물 스킨의 번호. 없으면 0
const giftSoon = (s, now = Date.now()) => now < Date.parse(s.from + 'T00:00:00+09:00'), giftOf = (now = Date.now()) => SKINS.findIndex(s => s.gift && !giftSoon(s, now) && now < Date.parse(s.gift + 'T00:00:00+09:00') + 864e5) + 1;
// 모을 수 있는 수: 선물은 받은 것만 센다
const skinTotal = own => SKINS.reduce((n, s, i) => n + (s.t < 0 ? 0 : gunsOf(s).filter(w => !s.gift && !s.cup || own[i + 1 + w]).length), 0), skinLive = k => SKINS[parseInt(k) - 1]?.t >= 0;
// 없앤 스킨을 가진 것과 끼운 것에서 빼고 하나에 SKIN_BACK씩 돌려준다. 빼면서 함께 주므로 몇 번을 불러도 한 번만 받는다. 뺀 수를 준다
const SKIN_BACK = 100;
function takeBack(bag) {
  const dead = k => SKINS[parseInt(k) - 1]?.t < 0, ks = Object.keys(bag.own).filter(dead);
  for (const k of ks) delete bag.own[k]; for (const w in bag.eq) if (dead(bag.eq[w])) delete bag.eq[w];
  for (const id of Object.keys(bag.ch || {})) if (FREE_CHARS.includes(id)) { delete bag.ch[id]; bag.c += CHAR_COST; } // 산 뒤에 기본 캐릭터가 된 것(재혁 2026-12-30)도 값을 돌려준다
  bag.c += SKIN_BACK * ks.length; return ks.length;
}
// 처음부터 쓰는 캐릭터: 공격, 회복, 방어, 연막, 정찰이 둘씩. 밴으로 둘이 막히고 팀원 넷이 하나씩 골라도 남는다. rules.js CD_OK의 앞 열 명과 같아야 한다(같은 팀에서 겹치면 서버가 앞에서부터 빈 캐릭터를 준다)
const FREE_CHARS = ['bolt', 'haze', 'lumi', 'sona', 'gard', 'ember', 'mist', 'scout', 'keel', 'chime'], CHAR_COST = 300;
// 골라서 바로 사는 값. 0이면 팔지 않는다: 신화와 초월, 기간 한정, 대회 상품, 없앤 번호
const skinCost = (k, w) => { const s = Number.isInteger(k) && SKINS[k - 1]; return s && !s.gift && !s.cup && gunsOf(s).includes(w) && TIERS[s.t]?.cost || 0; };
// 오늘의 상점: 사람(who)과 날짜로 정해지는 할인 상품 넷. 한국 시각 0시에 바뀐다. 등급마다 하나씩이고, 다 모은 등급의 자리는 다른 등급으로 채운다
// 가진 것은 빼지만 오늘 여기서 산 것(bag.ds: [날, '번호+무기'...])은 자리를 지킨다: 사고 나서 새 할인이 또 나오지 않게
const DEALS = 4, DEAL_OFF = [20, 20, 20, 30, 30, 30, 40, 40, 50], dayOf = now => Math.floor((now + 324e5) / 864e5);
const hashOf = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ h >>> 15, 2246822519); h = Math.imul(h ^ h >>> 13, 3266489917); return (h ^ h >>> 16) >>> 0; };
function dealsOf(bag, who, now = Date.now()) {
  const day = dayOf(now), sold = bag.ds?.[0] === day ? bag.ds.slice(1) : [];
  const all = SKINS.flatMap((s, i) => gunsOf(s).filter(w => skinCost(i + 1, w) && (!bag.own[i + 1 + w] || sold.includes(i + 1 + w))).map(w => ({ k: i + 1, w, t: s.t, r: hashOf(`${who} ${day} ${i + 1}${w}`) }))).sort((a, b) => a.r - b.r);
  const L = [3, 2, 1, 0].map(t => all.find(o => o.t === t)).filter(Boolean); for (const o of all) if (L.length < DEALS && !L.includes(o)) L.push(o);
  return L.map(({ k, w, r }) => { const off = DEAL_OFF[r % DEAL_OFF.length], was = skinCost(k, w); return { k, w, off, was, cost: was * (100 - off) / 100 }; });
}
// 나만의 상점: 이틀에 한 번, 하루 동안 여는 할인 여섯 개. 사람(who)과 회차로 정해지고, 자물쇠를 쏴서 연 것만 살 수 있다
// bag.my: [회차, 연 자물쇠(비트), '번호+무기'...]. 첫 자물쇠를 열 때 여섯 개를 적어 둔다: 그 뒤에 뽑기로 하나를 얻어도 다른 것으로 바뀌지 않게
const MY_AT = '2026-12-29', MY_GAP = 2, MY_OPEN = 1, MY_N = 6, MY_OFF = [30, 30, 30, 40, 40, 40, 50, 50, 60];
const myDays = now => dayOf(now) - dayOf(Date.parse(MY_AT + 'T00:00:00+09:00')), myTurn = (now = Date.now()) => { const d = myDays(now); return d >= 0 && d % MY_GAP < MY_OPEN ? Math.floor(d / MY_GAP) + 1 : 0; }; // 지금 연 회차, 닫혔으면 0
const myNext = (now = Date.now()) => { const d = myDays(now), n = myTurn(now) ? Math.floor(d / MY_GAP) * MY_GAP + MY_OPEN : d < 0 ? 0 : Math.ceil(d / MY_GAP) * MY_GAP; return Date.parse(MY_AT + 'T00:00:00+09:00') + n * 864e5; }; // 열려 있으면 닫는 때, 닫혔으면 여는 때
const myParts = key => [parseInt(key), String(key).replace(/^\d+/, '')], myClean = v => Array.isArray(v) && Number.isInteger(v[0]) && v[0] > 0 && v.length > 2 && v.length <= 2 + MY_N && Number.isInteger(v[1]) && v[1] > 0 && v[1] < 1 << v.length - 2 && v.slice(2).every(k => typeof k === 'string' && skinCost(...myParts(k))) ? v : [];
function myShop(bag, who, now = Date.now()) {
  const turn = myTurn(now); if (!turn) return [];
  const old = bag.my?.[0] === turn, r = key => hashOf(`${who} my${turn} ${key}`), L = old ? bag.my.slice(2) : [];
  if (!old) { // 전설, 영웅, 희귀 둘씩. 다 모은 등급의 자리는 다른 등급으로 채운다
    const all = SKINS.flatMap((s, i) => gunsOf(s).map(w => ({ key: i + 1 + w, t: s.t, ok: skinCost(i + 1, w) && !bag.own[i + 1 + w] }))).filter(o => o.ok).sort((a, b) => r(a.key) - r(b.key));
    const fresh = key => !L.some(k => parseInt(k) === parseInt(key)); // 같은 스킨은 되도록 하나만
    for (const t of [3, 2, 1]) for (let n = 0; n < 2; n++) { const o = all.find(o => o.t === t && fresh(o.key)); if (o) L.push(o.key); } for (const o of all) if (L.length < MY_N && fresh(o.key)) L.push(o.key); for (const o of all) if (L.length < MY_N && !L.includes(o.key)) L.push(o.key);
    L.sort((a, b) => r(a + '#') - r(b + '#')); // 자리를 보고 등급을 알 수 없게 섞는다
  }
  return L.map((key, i) => { const [k, w] = myParts(key), off = MY_OFF[r(key) % MY_OFF.length], was = skinCost(k, w); return { k, w, off, was, cost: was * (100 - off) / 100, open: old && !!(bag.my[1] >> i & 1) }; });
}
// 지금 이 사람이 낼 값. 두 상점에 함께 나왔으면 싼 쪽
const priceOf = (bag, who, k, w, now) => skinCost(k, w) && Math.min(skinCost(k, w), ...[...dealsOf(bag, who, now), ...myShop(bag, who, now).filter(o => o.open)].filter(o => o.k === k && o.w === w).map(o => o.cost));
// 코어로 하는 일은 모두 여기서 한다. 로그인한 사람 것은 서버(shop.js)가, 로그인하지 않은 사람 것은 화면이 부른다. 되면 bag을 바꾸고 얻은 것을, 안 되면 그대로 두고 null을 준다
// d: { op: 'draw' 스킨 뽑기 n, free면 한 사람에 FREE_DRAWS번 주는 무료 뽑기(쓴 횟수 bag.fu) | 'ticket' 그 등급이 꼭 나오는 뽑기권 t(로그인한 계정만) | 'tut' 튜토리얼을 다 깬 보상, 캐릭터 선택권 한 장(계정마다 한 번, 받은 표시는 bag.tk의 0번 비트. 서버는 정말 깼는지 볼 수 없다) | 'story' 시즌 s(1, 2)의 스토리 모드를 다 깬 보상(깬 기록 st1~st12는 화면이 올린 것이라 서버는 정말 깼는지 볼 수 없다) | 'choose' 스킨 선택권으로 받기 k, w | 'skin' 스킨 골라 사기 k, w. 오늘의 상점에 있으면 할인한 값으로 산다. c: 화면에 보인 값, 다르면(0시가 지났으면) 팔지 않는다 | 'unlock' 나만의 상점의 자물쇠 열기 m(비트) | 'cards' 배너 뽑기 n | 'char' 캐릭터 id, pick이면 코어 대신 선택권(bag.pk, 시즌 패스와 튜토리얼에서 받는다. 시즌 2 보상인 제로는 못 고른다) | 'card' 배너·칭호 tab, k | 'gift' 선물 w }, st: cards.js의 기록, ids: 모든 캐릭터, who: 오늘의 상점을 정하는 사람(아이디, 로그인 안 했으면 브라우저 번호)
function trade(bag, d, BOOK, st, ids, who, rnd = Math.random, now = Date.now()) {
  const n = d.n === 10 ? 10 : 1, spend = c => bag.c >= c && (bag.c -= c, true), got = [];
  if (d.op === 'draw' || d.op === 'cards') {
    const key = d.op === 'draw' ? 'own' : 'cs', has = { ...bag[key] };
    while (got.length < n) { const g = key === 'own' ? drawSkin(has, rnd) : { cd: BOOK.draw(st, has, rnd) }; if (!g || g.cd === 0) return null; has[g.cd ? 'c' + g.cd : g.k + g.w] = 1; got.push(g); }
    if (d.free ? key !== 'own' || freeLeft(bag) < n : !spend(n === 10 ? DRAW10_COST : DRAW_COST)) return null; if (d.free) bag.fu = (bag.fu || 0) + n; bag[key] = has; return got;
  }
  if (d.op === 'ticket') { const L = hasTicket(bag, d.t) ? tierLeft(bag.own, d.t) : []; if (!L.length) return null; const g = L[Math.floor(rnd() * L.length)]; if (gaveOne(bag, d.t)) bag.tk |= 1 << d.t; else bag.tg[d.t]--; bag.own[g.k + g.w] = 1; return [g]; }
  if (d.op === 'tut') return bag.tk & 1 ? null : (bag.tk |= 1, bag.pk = (bag.pk || 0) + 1, got);
  if (d.op === 'story') { const s = d.s === 2 ? 2 : 1, ch = STORY_CHAR[s]; if (!storyDone(bag, s) || storyGot(bag, s)) return null; bag.tk |= 32 << s; if (ch) { if (bag.ch[ch]) bag.c += CHAR_COST; else bag.ch[ch] = 1; } bag.pk = (bag.pk || 0) + STORY_GIFT.char; bag.dr = (bag.dr || 0) + STORY_GIFT.draw; bag.tg = { ...bag.tg, 0: chooseLeft(bag) + STORY_GIFT.skin }; return got; }
  if (d.op === 'choose') { if (!canChoose(bag, d.k, d.w)) return null; bag.tg[0]--; bag.own[d.k + d.w] = 1; return [{ k: d.k, w: d.w }]; }
  if (d.op === 'skin') {
    const key = d.k + d.w, deal = skinCost(d.k, d.w) && dealsOf(bag, who, now).some(o => o.k + o.w === key), c = priceOf(bag, who, d.k, d.w, now); if (!c || bag.own[key] || d.c != null && d.c !== c || !spend(c)) return null;
    if (deal) bag.ds = [dayOf(now), ...bag.ds?.[0] === dayOf(now) ? bag.ds.slice(1) : [], key]; bag.own[key] = 1; got.push({ k: d.k, w: d.w }); return got;
  }
  if (d.op === 'unlock') { const L = myShop(bag, who, now), m = Number.isInteger(d.m) && d.m > 0 && d.m < 1 << L.length && d.m; if (!m) return null; const was = L.reduce((n, o, i) => n | o.open << i, 0); bag.my = [myTurn(now), was | m, ...L.map(o => o.k + o.w)]; return got; }
  if (d.op === 'char') return ids.includes(d.id) && !GIFT[d.id] && !FREE_CHARS.includes(d.id) && !bag.ch[d.id] && (d.pick ? bag.pk > 0 && bag.pk-- : spend(CHAR_COST)) ? (bag.ch[d.id] = 1, got) : null;
  if (d.op === 'card') { const L = d.tab === 'c' ? BOOK.CARDS : d.tab === 't' ? BOOK.TITLES : {}, o = Number.isInteger(d.k) && L[d.k]; return o && o.cost && !BOOK.has(o, d.tab + d.k, st, bag.cs) && spend(o.cost) ? (bag.cs[d.tab + d.k] = 1, got) : null; }
  if (d.op === 'gift') {
    const k = giftOf(now), pick = k && SKINS[k - 1].pick, has = w => bag.own[k + w]; if (!k || (pick ? !SKIN_GUNS.includes(d.w) || SKIN_GUNS.some(has) : SKIN_GUNS.every(has))) return null;
    for (const w of pick ? [d.w] : SKIN_GUNS) { bag.own[k + w] = 1; got.push({ k, w }); } return got;
  }
  return null;
}
// 같은 종류의 두 번째 총. 스킨은 짝이 되는 총의 것(own의 열쇠)을 함께 쓰고, 같은 스킨을 둘에 함께 끼우지는 못한다. rules.js의 TWIN과 같다
const TWIN = { smgb: 'smg', shotgunb: 'shotgun', rifleb: 'rifle', lmgb: 'lmg', sniperb: 'sniper' }, kin = w => TWIN[w] || w, twinOf = w => TWIN[w] || (w + 'b' in TWIN ? w + 'b' : '');
const putOn = (bag, w, k) => { if (bag.eq[twinOf(w)] === k) delete bag.eq[twinOf(w)]; bag.eq[w] = k; };
// SKINS-END

