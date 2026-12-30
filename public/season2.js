// 시즌 2 「거꾸로 선 도시」: 글, 예고 영상, 음악. 보여 주는 화면은 season.js가 맡는다(이 파일이 먼저 불려야 한다). 그림은 art/season2-*.webp(tools/season2_art.py)
{
const ICE = '#ffc2a6', INK = '#0c0d18';
const says = {
  bolt: '새해 3초를 셌는데 시계가 안 따라오더라. 내가 너무 빠른 거지?', spark: '도시가 하늘에 매달렸어! 번개도 위로 떨어질까?', iron: '하늘이 내려오면 방패를 위로 들면 된다.', blink: '열두 번이나 찾아다닌 3초가 제 발로 돌아왔군.',
  sona: '거짓말하는 사람의 발소리는 조금 느려요. 누구인지는 아직 말 안 할래요.', arc: '내 불꽃놀이가 시간까지 멈춰 세웠어. 그 정도로 멋졌지.', veil: '문을 연 건 나야. 그런데 두드린 건 누구지?', scout: '서른한 번째 신호에 드디어 번호가 생겼어. 0번.',
  haze: '연기가 위에서 멈춰. 하늘을 바닥인 줄 아나 봐.', mist: '탑 그림자가 닿은 파도는 움직이지 않아요. 물이 숨을 참고 있어요.', frost: '얼음은 언젠가 녹는다. 저 도시는 백 년째 녹지 않았군.', grav: '저 도시의 무게는 위로 향합니다. 떨어지는 게 아니라 매달려 있는 겁니다.',
  gard: '벽은 얼마든지 세울 수 있어요. 그런데 하늘에는 어떻게 세우죠?', warden: '멈추는 것은 옮습니다. 그래서 문은 닫아야 합니다.', hawk: '천장에 발자국이 있다. 덫을 위에도 놓아야겠군.', lumi: '0번의 손이 얼음장이었어요. 그 손으로 백 년 동안 문을 잡고 있었대요.',
  ember: '저 안에 사람이 있잖아요. 깨워야죠.', fuse: '하늘에 문이 있다고? 여는 건 내 전문인데!', howser: '하늘에서 내려오는 도시는 몇 번 부두에 대라고 해야 하나.', mirror: '다섯 번째로 뛴 게 누구였는지 이제 알아. 인사도 없이 가더라.',
  pleat: '종이비행기를 날렸더니 저 도시 지붕에 거꾸로 앉았어.', tally: '0번 총이 장부에서 빠져나갔어. 반납한 총이 도망가면 뭐라고 적지?', nacre: '잠망경을 뒤집어서 봤어. 그래야 저 도시가 똑바로 보이거든.', kiln: '멈춘 것은 깨진 것보다 어렵습니다. 어디를 이어야 할지 안 보이거든요.',
  spindle: '저 탑 끝에 줄을 걸면 올라가는 걸까, 내려가는 걸까?', ratchet: '백 년 동안 안 풀린 태엽이라니. 열어 보고 싶어서 손이 근질거려.', chime: '회전목마가 부르는 건 백 년 전 노래예요. 이상하게 저도 가사를 알아요.', ink: '거꾸로 선 도시를 그렸는데, 종이를 돌려도 거꾸로야.',
  keel: '탑이 더 내려오면 닻을 하늘에 던져야겠군.', moth: '등불을 비춰도 저 위의 그림자는 안 움직여요. 딱 하나만 빼고요.', zero: '문은 내가 잡고 있어. 이번에는 3초로 안 끝날 거야.', haru: '창문에 불 켜 뒀어. 보이면 손 흔들어 줘.', ferro: '뒤집힌 도시라. 철근이 어디에 박혀 있는지는 알겠어.', ordo: '거꾸로 선 도시라. 저곳의 왕좌는 천장에 있겠군.', sumbi: '물 위가 거꾸로 보인다고? 여기서는 늘 그래.', dan: '위에서 떨어지는 건 벤다. 도시라도.', geumeum: '거꾸로 선 도시에서는 그림자가 하늘로 떨어집니다. 제 기사들이 곤란해하더군요.', kael: '뒤집힌 도시에서도 달은 같은 길을 돈다. 그것을 따라가면 된다.', justia: '위와 아래가 바뀌어도 저울의 가운데는 그대로입니다.', tempo: '거꾸로 매달려서도 박자는 안 놓쳐. 셋, 둘, 하나.', ieum: '하늘에 매달린 문은 저도 처음입니다. 경첩은 어느 쪽에 달아야 하죠?', volto: '거꾸로 매달린 도시라니. 누가 이렇게 큰 인형을 매달아 놨을까.', peony: '학이 자꾸 천장으로 날아가. 저 도시가 위쪽이라고 생각하나 봐.', tundra: '거꾸로 매달린 고드름은 늘 보던 것이다. 놀랄 것 없다.', lumen: '거꾸로 비친 도시라니, 커다란 렌즈 속에 들어온 것 같네요.', mint: '길이 천장에 있으면 천장으로 달리면 되지!', vega: '별자리가 뒤집혔다. 그래도 북쪽은 북쪽이야.', rivet: '거꾸로 선 건물이라. 어디부터 받쳐야 하나, 껄껄.', morrow: '시계가 거꾸로 가도 아침은 옵니다.', echo: '위에서 난 소리가 아래보다 늦게 도착해. 이상하지?', palette: '천장에 그림을 그릴 수 있겠네. 목이 좀 아프겠지만.', rift: '거꾸로 서도 나는 똑같아. 위아래가 원래 없거든.', solene: '해가 발밑에 있다니. 해바라기들이 고개를 어디로 둘지 모르네.', nix: '거꾸로 매달리는 건 익숙해. 다들 처음이야?', vanta: '뒤집힌 도시는 그림자가 위에 있어. 훔치기 딱 좋네.', ciel: '매가 헷갈려 해. 위에도 땅이 있다고.', anchor: '도시가 떨어지면 말해. 두 손으로 받을 테니까.', haven: '다친 사람은 못 봤어요. 위쪽은 아직 모르고요.', hanul: '까치가 위로 갔는데 아래로 왔어! 나도 못 믿겠다, 누이.', corvin: '거꾸로 선 도시라. 금고 문도 거꾸로 열리려나?', simji: '위에도 땅이 있네. 그럼 저기도 팔 수 있겠다.',
};
const eps = [
  ['newyear', '셋, 둘, 하나', [
    ['', '12월 31일 밤. 모두가 교차로 시계탑 아래에 모였다. 새해까지 3초.'],
    ['scout', '단체 사진 찍는다. 다들 드론을 봐.'],
    ['arc', '다 같이! 셋! 둘! 하나!'],
    ['', '시계는 열두 시를 치지 않았다. 불꽃도 종이 가루도 그 자리에 멈췄다.', 'tick'],
    ['blink', '이 3초, 알아. 내가 열두 번 찾아다닌 그 3초야.'],
    ['', '3초가 지나자 불꽃이 마저 터졌다.', 'shake'],
    ['arc', '봤지? 내 불꽃놀이가 최고였지?'],
    ['sona', '아크 선배, 위를 보세요.'],
    ['', '하늘에 도시가 있었다. 집도 탑도 거꾸로 매달린 채, 아무것도 움직이지 않았다.', 'shake', 'key'],
    ['', '새해 단체 사진. 시계가 멈춘 3초 동안 찍힘.', '', 'newyear', 'photo'],
    ['scout', '이상하네. 서른 명이 찍었는데 머리가 서른하나야.', '', 'key'],
    ['mirror', '난 그날 분신을 안 꺼냈어.'],
    ['scout', '세 번 셌어. 한 명은 우리가 아니야.'],
    ['hawk', '누군가 알면서 말을 안 하는 걸 수도 있지.'],
    ['', '아무도 대답하지 않았다. 그날 밤부터 요원들은 서로의 얼굴을 살피기 시작했다.'],
  ]],
  ['depot', '탤리의 조사 기록', [
    ['', '새해 첫날, 창고. 탤리가 의자 하나를 놓고 장부의 새 장을 폈다.'],
    ['', '조사 기록. 질문은 하나. 정전이 된 그 밤, 3초 동안 어디에 있었습니까?', '', '', 'file'],
    ['bolt', '여기. 상자 들고 3초를 셌어. 퓨즈가 봤어.', '', '', 'file'],
    ['fuse', '맞아! 그리고 나 아니야. 아직 아무도 안 물어봤지만 나 아니야.', '', '', 'file'],
    ['mirror', '방직소에서 분신들이랑 뛰었어. 넷을 불렀는데 다섯이 뛰더라.', '', '', 'file'],
    ['warden', '정원에 있었습니다. 화분에 물을 줬습니다.', '', '', 'file'],
    ['gard', '워든이요? 이상하네. 그날 물은 제가 줬는데요.', '', '', 'file'],
    ['veil', '코어 방에. 두드리는 소리가 나서 문을 열었어. 잠겨 있지도 않던데? 늘 잠겨 있었는데, 그날만.', '', '', 'file'],
    ['sona', '매일 밤 그 방 앞에 서 있다 가는 발소리가 있어요. 그런데 그날만 없었어요.', '', '', 'file'],
    ['tally', '누구 발소리인데?', '', '', 'file'],
    ['sona', '아직은 말 못 하겠어요. 늘 울음을 참는 걸음이었거든요.', '', '', 'file'],
    ['tally', '증거품은 하나. 돌아온 총 서른한 자루 가운데 주인 없는 한 자루야. 번호는 0번.'],
    ['bolt', '우리 총은 1번부터 30번까지잖아.'],
    ['fuse', '잠깐. 탤리, 그 증거품 어디 갔어?'],
    ['', '상자는 비어 있었다. 먼지 위에 발자국이 남아 있었다. 바닥이 아니라 천장에.', 'shake'],
  ]],
  ['carousel', '멈추지 않은 음악', [
    ['', '정전 때마다 모든 것이 멈췄지만, 놀이공원 회전목마의 음악만은 한 번도 멈추지 않았다.'],
    ['chime', '이 곡, 백 년 전 노래예요.'],
    ['ink', '저기 봐. 목마에 누가 앉아 있어. 서른 명 중에 저런 사람은 없는데.'],
    ['lumi', '손이 얼음장이네. 다쳤으면 숨기지 말고 말해요.'],
    ['dawn', '다치지 않았어. 잠깐 문을 잡고 있었을 뿐이야. 3초쯤.'],
    ['chime', '3초요? 이 노래를 부르던 사람들은 백 년 전에 사라졌는데요.'],
    ['dawn', '백 년.'],
    ['', '목마가 한 바퀴를 다 돌 때까지 아무도 말하지 않았다.'],
    ['dawn', '그 문 안에서는 3초가 지나면 밖에서 백 년이 지나. 들어갈 때는 몰랐어.'],
    ['lumi', '이름이 뭐예요?'],
    ['dawn', '이름은 문 안에 두고 왔어. 번호만 남았지. 0번.'],
    ['ink', '그럼 서른한 번째가 너였구나. 왜 숨어 다녔어?'],
    ['dawn', '누가 내 편지를 읽고도 안 왔는지 알고 싶었거든.'],
    ['chime', '편지요? 무슨 편지요?'],
    ['dawn', '구하러 와 달라는 편지.'],
  ]],
  ['garden', '찢어진 첫 장', [
    ['', '정원에 모두가 모였다. 워든이 스승에게 물려받은 책을 폈다. 맨 앞 장이 찢겨 있었다.'],
    ['dawn', '거기에 이렇게 적어 놨어.'],
    ['', '이 책을 읽는 사람에게.', '', 'dinner', 'letter'],
    ['', '하늘의 도시는 시간이 멈췄어. 멈추는 건 옮아. 그래서 코어 여섯 개를 자물쇠로 만들어 문을 잠갔어.', '', '', 'letter'],
    ['', '하지만 안에 사람들이 있어. 아직 그날 저녁을 먹고 있을 거야. 내 가족도 거기 있어.', '', '', 'letter'],
    ['', '문은 내가 잡고 있을게. 방법을 찾으면 꼭 구하러 와 줘.', '', '', 'letter'],
    ['ember', '저 안에 사람이 있는데, 백 년 동안 아무도 몰랐다고요?', '', 'garden'],
    ['dawn', '나는 안 찢었어. 구하러 와 달라고 쓴 건데.'],
    ['ember', '그럼 누가 찢었어요?'],
    ['', '워든이 소매에서 노랗게 바랜 종이를 꺼냈다. 찢어진 자리가 책과 꼭 맞았다.', 'shake'],
    ['warden', '제 스승의 스승이 찢었습니다. 모두가 알면 누군가는 문을 열 거라고요. 저는 열 살에 읽었습니다.'],
    ['ember', '안에 사람이 있는 걸 알았어요? 처음부터?'],
    ['warden', '네.'],
    ['ember', '여기서 저랑 그렇게 싸울 때도요?'],
    ['warden', '네.'],
    ['ember', '모르는 문은 열지 않는 거라면서요.'],
    ['', '워든은 대답하지 못했다. 소나가 고개를 숙였다. 울음을 참는 발소리가 정원을 나갔다.', 'dark'],
  ]],
  ['sea', '워든의 밤', [
    ['', '열 살 때부터 매일 밤 코어가 있는 방에 갔다.', '', 'core', 'night'],
    ['', '벽에 대고 세 번 두드렸다. 미안하다는 뜻이었다.', 'knock', '', 'night'],
    ['', '어느 밤, 안에서 대답이 왔다.', '', '', 'night'],
    ['', '똑, 똑, 똑.', 'knock', '', 'night'],
    ['', '누군가 거기 있었다. 그리고 나를 반가워했다.', '', '', 'night'],
    ['', '그래서 더 말할 수 없었다. 하루를 미뤘고, 또 하루를 미뤘다. 그렇게 어른이 되었다.', '', '', 'night'],
    ['', '12월의 그 밤, 나는 처음으로 가지 않았다. 문을 잠그는 것도 잊었다.', '', '', 'night'],
    ['', '내가 안 오자 안에서 먼저 두드렸다. 그 소리를 베일이 들었다.', 'knock', '', 'night'],
    ['', '문이 열렸다. 여섯 코어가 꺼졌다.', 'dark', '', 'night'],
    ['', '도시가 내려오기 시작한 것은, 내가 하루 빠진 그 밤부터였다.', '', '', 'night'],
    ['mist', '파도가 멈췄어요. 탑 그림자가 닿은 자리부터요.', 'light', 'sea'],
    ['keel', '40년 동안 바다가 이렇게 조용한 건 처음이군. 마음에 안 들어.'],
    ['nacre', '잠망경으로 탑 창문을 봤어. 사람들이 숟가락을 든 채로 멈춰 있어.', '', 'dinner'],
    ['keel', '이대로면 내일 밤에 닿는다. 그럼 우리도 저렇게 되겠지.', '', 'sea'],
    ['', '부두 끝에서 워든이 그 말을 듣고 있었다.'],
    ['', '오늘 밤은 가야겠다.', '', 'core', 'night'],
    ['', '똑, 똑, 똑. 워든입니다. 너무 오래 기다리게 했습니다.', 'knock', '', 'night'],
  ]],
  ['door', '일곱째 밤', [
    ['', '일곱째 밤. 탑 끝이 지붕에 닿기 직전이었다. 0번이 설산 꼭대기에서 하늘의 문을 붙잡고 있었다.', 'shake'],
    ['veil', '그날 안에서 두드린 거, 너였지?'],
    ['dawn', '두드린 건 내가 아니야. 나는 문을 잡고 있었어.'],
    ['lumi', '손이 또 얼음장이에요. 이제 놓아야 해요.'],
    ['dawn', '내가 놓으면 도시가 떨어져. 누가 안에서 잡아야 해.'],
    ['ember', '제가 들어갈게요.'],
    ['dawn', '안에서 3초면 여기는 백 년이야. 나오면 아는 사람이 아무도 없어.'],
    ['ember', '그래도 저 안에 사람들이...'],
    ['', '엠버의 말이 끝나기 전에 붉은 소매가 앞을 지나갔다.'],
    ['warden', '엠버 씨는 안 됩니다. 정원에 불을 피울 사람이 없어집니다.'],
    ['ember', '모르는 문은 열지 않는 거라면서요!'],
    ['warden', '모르는 문이 아닙니다. 제가 누구보다 잘 압니다.'],
    ['', '워든이 문을 열었다. 평생 잠그기만 하던 사람이 처음으로 연 문이었다.', 'light'],
    ['', '문이 닫혔다. 내려오던 도시가 멈췄다.', 'dark'],
    ['bolt', '하나. 둘.'],
    ['', '볼트는 셋을 세지 못했다.'],
    ['', '엠버의 손에 접힌 종이 한 장이 남아 있었다.', 'light'],
    ['', '엠버 씨. 모르는 문은 열지 말라고 했지요. 거짓말이었습니다.', '', '', 'letter'],
    ['', '저는 그 문을 누구보다 잘 알았습니다. 무서웠을 뿐입니다.', '', '', 'letter'],
    ['', '정원 화분은 사흘에 한 번 물을 주십시오. 노란 화분은 가드 씨 모르게 조금 더 주셔도 됩니다.', '', '', 'letter'],
    ['', '백 년 뒤에도 정원이 있으면 좋겠습니다. 워든.', '', '', 'letter'],
    ['', '엠버가 닫힌 문을 세 번 두드렸다. 대답은 없었다.', 'knock'],
    ['scout', '신호가 하나 줄었어. 서른. 아니, 잠깐. 다시 서른하나야.'],
    ['ember', '워든이에요?'],
    ['scout', '아니. 처음 보는 신호야. 저 위에 있어.'],
    ['', '거꾸로 선 도시의 창문에 불이 하나 켜졌다. 그리고 세 번 깜빡였다.', 'light', 'window'],
  ]],
];

// ---- 예고 영상 50초. K는 season.js가 넘겨 주는 그리는 도구 ----
const STOP = 4.2; // 새해 앞에서 시간이 멈추는 때
function draw(x, t, K) {
  const { fill, bg, glow, man, say, bits, embers, jolt, shade, low, cl, S, OUT, W, HH, FONT } = K, C = '255,150,110', G = '255,214,160';
  const fade = (a, b) => fill(INK, S(t, a, b)), mix = (op, c, a) => { x.globalCompositeOperation = op; fill(c, a); x.globalCompositeOperation = 'source-over'; };
  const flash = (at, d, c, k = 1) => { const u = t - at; if (u >= 0 && u < d) mix('screen', c, k * (1 - u / d) ** 2); }; // 어두운 그림 위에서 잿빛이 되지 않게 빛으로 더한다
  const roll = q => { if (q <= 0) return; x.translate(W / 2, HH / 2); x.rotate(Math.PI * q); const z = 1 + .8 * Math.sin(Math.PI * q); x.scale(z, z); x.translate(-W / 2, -HH / 2); }; // 화면을 통째로 돌린다. 도는 동안에는 구석이 안 비게 키운다. q = 1이면 거꾸로
  const drops = (a, z = 1) => bits(34, (i, p, q, r) => { const X = (p - .5) * W * 1.1 * z + W / 2, Y = (q * .8 - .45) * HH * z + HH / 2, s = 3 + r * 9; x.globalAlpha = a * (.35 + r * .6); const g = x.createRadialGradient(X - s * .3, Y - s * .4, 0, X, Y, s); g.addColorStop(0, '#fff8f0'); g.addColorStop(.35, 'rgba(255,190,160,.35)'); g.addColorStop(.85, 'rgba(255,225,205,.18)'); g.addColorStop(1, 'rgba(255,240,230,.75)'); x.fillStyle = g; x.beginPath(); x.ellipse(X, Y, s * .86, s, 0, 0, 7); x.fill(); x.globalAlpha = 1; }); // 멈춘 물방울: 시각 t를 안 쓰고, 다가가면 옆으로 비킨다
  const paper = (u, a) => bits(60, (i, p, q, r) => { x.save(); x.globalAlpha = a * (.5 + r * .5); x.translate(((p + Math.sin(u * 1.3 + i) * .02) % 1) * W, ((q + u * (.05 + r * .09)) % 1) * HH); x.rotate(i + u * (1 + r * 3)); x.scale(1, Math.cos(u * (3 + r * 4) + i)); x.fillStyle = ['#ff7a5e', '#ffe3c4', '#ffb36b', '#e2453f'][i % 4]; const s = 4 + r * 9; x.fillRect(-s, -s * .4, s * 2, s * .8); x.restore(); });
  const rings = (at, px, py, col = ICE) => { const k = t - at; if (k > 0 && k < .5) { x.globalAlpha = 1 - k / .5; x.strokeStyle = col; x.lineWidth = 4; x.beginPath(); x.arc(px, py, 24 + k * 460, 0, 7); x.stroke(); x.globalAlpha = 1; } };

  if (t < 8) { // 새해까지 3초. 멈추고, 세상이 뒤집힌다
    const u = Math.min(t, STOP), still = S(t, STOP, STOP + .25), q = S(t, 6.5, 8); x.save(); if (t < STOP) for (const a of [1.2, 2.2, 3.2]) jolt(a, 7, .35); roll(q); bg('newyear', 1.16 + u * .03 + Math.max(0, t - STOP) * .012, .3, .1);
    if (t < STOP) for (const [a, px, py] of [[1.2, 700, 150], [2.2, 960, 170], [3.2, 640, 120]]) glow(px, py, 520, C, .8 * cl(1 - (t - a) / .8) * (t >= a)); paper(u, 1); mix('saturation', '#808080', still * .82); mix('multiply', '#b9bcd6', still * .5); x.restore();
    for (const [a, w] of [[1.2, '셋'], [2.2, '둘'], [3.2, '하나']]) if (t >= a && t < a + 1) { const v = t - a; x.globalAlpha = S(v, 0, .08) * (a === 3.2 ? 1 : 1 - S(v, .8, 1)); x.font = `900 ${290 - OUT(v, 0, .3) * 60}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#e2453f'; x.shadowBlur = 46; x.fillStyle = '#fff6ea'; x.fillText(w, W / 2, 360); x.shadowBlur = 0; x.globalAlpha = 1; }
    if (t < 1.2) { shade(); low('12월 31일 밤, 새해까지 3초.', .2, 1.25); } fill(INK, 1 - S(t, 0, .6)); flash(STOP, .3, '#fff', .9); if (t > STOP) { shade(); low('시계는 열두 시를 치지 않았다.', 4.6, 6.6); } fill('#fff1e6', S(t, 7.7, 8));
  } else if (t < 12) { // 하늘의 도시
    const u = t - 8, z = 1.34 - OUT(t, 8, 4) * .22; jolt(8, 16, .9); bg('key', z, .62, 0); glow(870, 330, 420, C, .22); drops(.5 * S(t, 8.4, 9.4), 1 + u * .03); shade(); flash(8, .7, '#fff1e6', 1); low('그리고 하늘에, 도시가 있었다.', 8.9, 11.8); fade(11.7, 12);
  } else if (t < 16) { // 백 년째 저녁
    const u = t - 12; bg('dinner', 1.08 + u * .035, .62, .5); drops(.95, 1 + u * .06); glow(870, 330, 360, C, .2); shade(); flash(12, .35, '#ffd9c4', .7); low('백 년째 같은 저녁을 먹고 있는 도시.', 12.4, 15.8); fade(15.7, 16);
  } else if (t < 22) { // 0번
    if (t < 18.4) { const u = t - 16; bg('carousel', 1.1 + u * .05, .42, .5); embers(.5, G); for (let i = 0; i < 5; i++) glow(250 + i * 95, 110 + (i % 2) * 24, 150, G, .16 + .14 * Math.sin(t * 7 + i * 2)); shade(); low('아무도 모르는 사람이 앉아 있었다.', 16.4, 18.4); }
    else { const u = t - 18.4, on = OUT(t, 18.4, .5); jolt(18.4, 10, .5); bg('key', 1.75, .3, 0); mix('multiply', '#6a5a86', .8); glow(900, 330, 520, '255,240,230', .3); drops(.6, 1.1 + u * .03); man('dawn', 900, 1130 - on * 30 - u * 6, 1040 + u * 10, { a: cl(on * 2) }); flash(18.4, .4, '#fff', .9);
      say('“이름은 문 안에', 250, 54, { in: 18.7, x: 96, al: 'left', w: 900 }); say('두고 왔어.”', 322, 54, { in: 18.9, x: 96, al: 'left', w: 900 }); say('백 년 전의 첫 요원, 0번', 398, 30, { in: 19.8, x: 98, al: 'left', w: 700, col: ICE }); } fade(21.7, 22);
  } else if (t < 29) { // 두 편: 트럼프 카드처럼 위아래로 마주 본다
    const u = t - 22, away = S(t, 25.6, 26.2); x.save(); x.translate(W / 2, HH / 2); x.rotate(-.07); x.translate(-W / 2, -HH / 2);
    const half = (up, k, who, art, c1, c2, ids) => { x.save(); if (up) { x.translate(W / 2, HH / 2); x.rotate(Math.PI); x.translate(-W / 2, -HH / 2); } x.beginPath(); x.rect(-90, HH / 2 + 4, W + 180, HH); x.clip(); x.translate((1 - k) * 1400, 0);
      x.drawImage(K.pics[art], -90, 300, W + 180, (W + 180) * .5625); x.globalCompositeOperation = 'multiply'; x.fillStyle = c1; x.fillRect(-90, 300, W + 180, 800); x.globalCompositeOperation = 'source-over'; const g = x.createLinearGradient(0, 360, 0, 760); g.addColorStop(0, c2 + '00'); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(-90, 360, W + 180, 460);
      ids.forEach((id, i) => { const a = OUT(t, 26.1 + i * .12, .4); man(id, 540 + i * 128, 990 + (1 - a) * 50, 600, { a, col: c2, k: .45 }); }); man(who, 300 - u * 5, 1370 - away * 60, 990, {}); x.restore(); };
    half(false, OUT(t, 23.6, .5), 'warden', 'garden', '#4f78c8', '#081530', ['frost', 'iron', 'howser']); half(true, OUT(t, 22, .5), 'ember', 'window', '#ff8a6e', '#3a0a0c', ['fuse', 'spindle', 'moth']);
    x.fillStyle = '#fff1e6'; x.shadowColor = ICE; x.shadowBlur = 22; x.fillRect(-90, HH / 2 - 3, (W + 180) * OUT(t, 22.2, .5), 6); x.shadowBlur = 0; x.restore();
    say('“깨워야죠. 문을 열어서.”', 180, 40, { in: 22.5, out: 25.7, x: 400 }); say('“닫아야 합니다.”', 540, 40, { in: 24, out: 25.7, x: 860 }); say('도시를 깨우려는 쪽', 150, 48, { in: 26, x: 232, col: '#ffc4b4', w: 900 }); say('세상을 지키려는 쪽', 590, 48, { in: 26, x: 1040, col: '#bcd6ff', w: 900 }); flash(25.7, .3, '#fff', .55); fade(28.7, 29);
  } else if (t < 33.6) { // 내려오는 하늘. 그림자가 닿은 바다부터 멈춘다
    const u = t - 29; bg('sea', 1.04 + u * .045, .51, .72); x.save(); x.translate(646, 486); x.scale(1, .16); for (let i = 0; i < 4; i++) { const k = (u * .4 + i / 4) % 1; x.globalAlpha = Math.sin(k * Math.PI) * .5; x.strokeStyle = '#ffe3cf'; x.lineWidth = 7; x.beginPath(); x.arc(0, 0, 40 + k * 460, 0, 7); x.stroke(); } x.restore(); glow(646, 440, 260, C, .3 + .1 * Math.sin(t * 3)); drops(.7 * S(t, 31, 32), 1 + u * .05); shade();
    low('도시는 날마다 조금씩 내려오고', 29.3, 31.3); low('그림자가 닿은 바다는 멈춘다.', 31.5, 33.4); flash(29, .3, '#ffd9c4', .7); fade(33.3, 33.6);
  } else if (t < 38.4) { // 뒤집힌 채로 들어와 바로 선다
    const k = Math.min(3, Math.floor((t - 33.6) / 1.2)), a = 33.6 + k * 1.2, u = t - a, [scene, who, side, txt] = [['harbor', 'mist', 0, '멈춘 파도를 깨우고'], ['summit', 'grav', 1, '하늘을 딛고'], ['mill', 'spindle', 0, '탑 끝에 줄을 걸고'], ['cross', 'veil', 1, '닫힌 문을 연다']][k], s = OUT(t, a + .05, .4);
    x.save(); roll(1 - OUT(t, a, .34)); bg(scene, 1.24 - u * .05, side ? .8 : .2, .4); mix('multiply', '#e88f86', .9); mix('multiply', '#8f86b8', .45); glow(side ? 200 : 1080, 200, 620, C, .4); man(who, (side ? 340 : 940) + (side ? -1 : 1) * (1 - s) * 420, 1000, 950, { a: cl(s * 2) }); x.restore(); drops(.5, 1.05 + u * .05); shade(); say(txt, 600, 54, { in: a + .12, w: 900 }); flash(a, .2, '#fff1e6', .7);
  } else if (t < 41.4) { // 시즌 무기
    const u = t - 38.4; jolt(38.4, 14, .6); bg('inverse', 1.16 - OUT(t, 38.4, 3) * .14, .5, .4); const X = -500 + u * 1100; x.globalCompositeOperation = 'lighter'; const g = x.createLinearGradient(X, 0, X + 420, 160); g.addColorStop(0, 'rgba(255,190,150,0)'); g.addColorStop(.5, 'rgba(255,215,190,.3)'); g.addColorStop(1, 'rgba(255,190,150,0)'); x.fillStyle = g; x.fillRect(-60, -60, W + 120, HH + 120); x.globalCompositeOperation = 'source-over'; embers(.9, C); shade(); say('시즌 샷건  인버스', 600, 54, { in: 38.7, w: 900 }); flash(38.4, .4, '#fff', .9); fade(41.1, 41.4);
  } else if (t < 43.8) { // 문을 잡은 손
    const u = t - 41.4; bg('door', 1.16 + u * .05, .55, .3); drops(.7, 1 + u * .05); glow(700, 200, 300, '255,240,230', .35 + .1 * Math.sin(t * 9)); shade(); low('“두드린 건 내가 아니야.”', 41.7, 43.7); flash(41.4, .3, '#fff1e6', .6); fade(43.5, 43.8);
  } else if (t < 46.6) { // 똑, 똑, 똑. 그리고 불이 켜진다
    const lit = t < 45.7 ? 0 : t < 45.8 ? .7 : t < 45.9 ? .15 : 1; for (const a of [44.1, 44.5, 44.9]) jolt(a, 7, .25); const z = 1.3 + (t - 43.8) * .03, wx = W * (1 - z) * .74 + W * z * .657, wy = HH * (1 - z) * .32 + HH * z * .26; bg('window', z, .74, .32); mix('multiply', '#2a2846', .9 * (1 - lit * .5)); glow(wx, wy, 420, G, lit * .5); for (const a of [44.1, 44.5, 44.9]) rings(a, wx, wy, '#ffe3cf'); shade(); fill(INK, 1 - S(t, 43.8, 44)); fade(46.45, 46.6);
  } else { // 제목: 거꾸로 들어와 바로 선다
    jolt(46.9, 14, .7); x.save(); roll(1 - OUT(t, 46.6, .6)); bg('key', 1.14 - OUT(t, 46.6, 3.4) * .1, .6, .2); x.restore(); embers(1, C); drops(.4, 1.1); const g = x.createLinearGradient(0, 0, 820, 0); g.addColorStop(0, 'rgba(12,13,24,.92)'); g.addColorStop(1, 'rgba(12,13,24,0)'); x.fillStyle = g; x.fillRect(-60, -60, W + 120, HH + 120); flash(46.6, .6, '#fff1e6');
    say('CORELOCK', 270, 92, { in: 46.9, x: 70, al: 'left', w: 900 }); say('시즌 2  거꾸로 선 도시', 362, 46, { in: 47.3, x: 74, al: 'left', col: ICE }); say('문을 두드린 사람은 누구인가', 424, 26, { in: 47.9, x: 76, al: 'left', w: 600 }); fade(49.7, 50);
  }
}
const n = k => 440 * 2 ** ((k - 69) / 12), flip = k => 146 - k; // 솔 도리아 음계는 뒤집어도 같은 음계다. 그래서 가락이 나오면 바로 다음에 그 가락이 거꾸로 선다
// 두 마디씩 [화음, 가락 [박, 음]]. 둘째 마디는 둘 다 거꾸로 세운 것(솔 단조는 도 장조로, 파는 레 단조로 바뀐다)
const PAIR = [[[43, 50, 58, 62], [[0, 74], [1, 79], [1.5, 81], [2, 82], [3, 79]]], [[41, 48, 57, 60], [[0, 81], [1, 77], [1.5, 79], [2, 81], [3, 84]]], [[46, 53, 58, 62], [[0, 82], [1, 77], [1.5, 79], [2, 74], [3, 77]]], [[43, 50, 58, 62], [[0, 79], [1, 82], [1.5, 81], [2, 79], [3, 74]]]];
const over = c => c.map(k => 110 - k); // 화음은 낮은 자리에서 뒤집는다: 솔 단조 [43 50 58 62] → [67 60 52 48] 도 장조
function score(at) {
  const tune = (t, step, v, i, up = 0) => { const p = PAIR[i][1]; for (const [b, k] of p) { at(t + b * step, 'pluck', v, n(k + up)); at(t + (4 + b) * step, 'pluck', v, n(flip(k) + up)); } }, pad = (t, d, v, c) => at(t, 'pad', d, v, ...c.map(n));
  at(0, 'wind', 4, .05, 700); pad(.1, 4.4, .07, PAIR[0][0]); for (const [t, k] of [[1.2, 67], [2.2, 70], [3.2, 74]]) { at(t, 'drum', .8); at(t, 'boom', .3); for (const h of [k, k + 12, k + 19]) at(t, 'pluck', .16, n(h)); }
  at(STOP, 'tick', .5, 900); at(STOP, 'fall', .35); at(4.9, 'pluck', .08, n(91)); at(5.9, 'pluck', .07, n(91)); at(6.5, 'rise', 1.5, .5);
  at(8, 'boom', 1.1); pad(8, 4.2, .11, [31, 43, 50, 58, 62]); tune(8.4, .42, .17, 0); pad(12, 4.2, .07, over(PAIR[0][0])); for (let i = 0; i < 4; i++) at(12.4 + i, 'tick', .04, i % 2 ? 620 : 900); tune(12.5, .4, .1, 1, 12);
  pad(16, 2.6, .06, PAIR[2][0]); for (let i = 0; i < 9; i++) at(16.1 + i * .26, 'pluck', .1, n([70, 77, 74, 82, 77, 74, 70, 77, 82][i])); at(18.4, 'boom', .8); pad(18.4, 3.5, .1, [43, 55, 58, 62, 67]); at(18.8, 'heart', .5); at(20.2, 'heart', .5);
  at(22, 'boom', .6); pad(22, 3.8, .07, PAIR[0][0]); at(23.6, 'boom', .6); at(25.3, 'rise', .45, .25); at(25.7, 'boom', .9); pad(25.7, 3.2, .1, over(PAIR[0][0])); for (let i = 0; i < 10; i++) at(25.7 + i * .33, 'drum', i % 3 ? .3 : .8);
  pad(29, 4.6, .09, PAIR[1][0]); at(29, 'wind', 4.4, .06, 420); tune(29.4, .46, .14, 1); for (const t of [30, 31.6, 33]) at(t, 'heart', .6); at(32.8, 'rise', .8, .35);
  for (let i = 0; i < 16; i++) { at(33.6 + i * .3, i % 2 ? 'tick' : 'drum', i % 2 ? .07 : .8, 700); const k = [67, 74, 79, 82][i % 4] + [0, 2, 3, 5][i >> 2]; at(33.6 + i * .3, 'pluck', .12, n(i >> 2 & 1 ? flip(k) + 12 : k)); } pad(33.6, 2.6, .08, PAIR[0][0]); pad(36, 2.5, .09, PAIR[2][0]); for (let k = 0; k < 4; k++) at(33.6 + k * 1.2, 'boom', .4);
  at(38.4, 'boom', 1.1); pad(38.4, 3.2, .12, [36, 48, 55, 60, 64]); for (let i = 0; i < 8; i++) at(38.7 + i * .16, 'pluck', .13, n([72, 76, 79, 84, 88, 91, 96, 100][i])); at(41.4, 'wind', 2.6, .06, 600); pad(41.4, 2.6, .05, PAIR[3][0]);
  for (const t of [44.1, 44.5, 44.9]) at(t, 'knock', 1.3); at(45.7, 'tick', .3, 900); at(45.9, 'pluck', .16, n(86)); at(45.8, 'rise', .8, .35);
  at(46.6, 'boom', 1.2); pad(46.6, 3.4, .12, [31, 43, 50, 58, 62, 67]); for (const [t, k] of [[47.2, 79], [47.5, 82], [47.8, 86]]) { at(t, 'pluck', .18, n(k)); at(t + .9, 'pluck', .14, n(flip(k) + 12)); }
}
// 로비 음악 76.8초: 여덟 마디(가락 넷과 거꾸로 선 가락 넷)를 세 번. 잔잔함, 심장 소리와 함께, 높은 자리에서
const LOOP = 76.8;
function lay(I) {
  for (let s = 0; s < 3; s++) PAIR.forEach(([c, tune], i) => { for (const back of [0, 1]) {
    const t = s * 25.6 + i * 6.4 + back * 3.2, ch = back ? over(c) : c; I.pad(t, 4.6, .045, ...ch.map(n)); I.pluck(t, .085, n(Math.min(...ch)));
    if (s) { I.heart(t, s === 1 ? .24 : .28); if (s === 2) I.tick(t + 1.6, .012, 620); }
    tune.forEach(([b, k], j) => { if (!s && j % 2) return; const h = back ? flip(k) : k; I.pluck(t + b * .8, s ? .11 : .085, n(h)); if (s === 2) I.pluck(t + b * .8 + .4, .06, n(h + 12)); });
  } });
  I.wind(24, 4, .04, 1200); I.wind(49.6, 4, .05, 1200);
}
window.season2 = window.seasonNext = { // season2: 시즌이 지나도 스토리 모드가 찾는다
  n: '시즌 2', name: '거꾸로 선 도시', end: '2027-01-04', key: 'season2', own: 'art/season2-', pics: ['key', 'newyear', 'carousel', 'dinner', 'sea', 'door', 'window', 'dawn'], names: { dawn: '0번' }, ink: INK, last: '시즌 2 끝. 불을 켠 사람은 누구일까요?',
  about: '새해를 세던 밤, 사라졌던 3초가 돌아왔습니다. 그리고 하늘에 도시 하나가 거꾸로 매달렸습니다. 백 년 전에 시간이 멈춘 도시입니다. 그런데 새해 단체 사진에 찍힌 사람은 서른 명이 아니라 서른한 명이었습니다. 누군가는 처음부터 알고 있었고, 아직 말하지 않았습니다.',
  map: { depot: '0번 총이 사라진 창고', cross: '새해 3초가 멈췄던 거리', garden: '찢어진 첫 장이 나온 곳', harbor: '탑 끝이 바다에 닿을 듯한 곳', mill: '끊긴 발소리가 천장에 남은 곳', park: '백 년 전 노래가 흐르는 곳', summit: '하늘의 문이 열린 곳', tower: '하늘의 도시가 처음 땅에 닿은 곳', yard: '두 반이 하늘을 보며 줄을 선 운동장' },
  says, eps, scenes: ['newyear', 'key', 'dinner', 'carousel', 'door', 'sea', 'window', 'inverse', 'garden', 'harbor', 'summit', 'mill', 'cross', 'dawn'], cast: Object.keys(says).filter(k => !['zero', 'haru', 'sumbi', 'ordo', 'simji', 'dan', 'geumeum', 'kael', 'justia', 'tempo', 'ieum', 'volto', 'peony', 'tundra', 'lumen', 'mint', 'vega', 'rivet', 'morrow', 'echo', 'palette', 'rift', 'solene', 'nix', 'vanta', 'ciel', 'anchor', 'haven', 'hanul', 'corvin'].includes(k)), draw, score, lay, LOOP,
};
}
