// 시즌 3 「끝나지 않는 저녁」: 글, 예고 영상, 음악. 보여 주는 화면은 season.js가 맡는다(이 파일이 먼저 불려야 한다). 그림은 art/season3-*.webp(tools/season3_art.py)
{
const ICE = '#d9c8ff', GOLD = '#ffd984', INK = '#0b0817';
const says = {
  bolt: '이번에도 내가 셀게. 하나, 둘, 셋. 이건 자신 있어.', spark: '저녁이 안 끝나면 저녁밥도 계속 먹어? 좋은데?', iron: '오래 기다린 사람이 있다. 앞은 내가 연다.', blink: '시계가 3초 전에서 멈췄어. 나보다 고집 센 시계는 처음 봐.',
  sona: '도시에서 소리가 나요. 한 사람이 뛰어다니는 소리예요.', arc: '저녁 하늘에는 불꽃놀이가 제일 잘 어울리지. 언제 터뜨릴까?', veil: '문을 연 건 나야. 그러니까 끝까지 내가 볼 거야.', scout: '서른두 번째 신호를 찾았어. 창문에서 손을 흔들고 있어.',
  haze: '저 위에는 바람이 안 불어. 연기도 심심하겠다.', mist: '물길이 말라서 떠나려고 했대요. 물이라면 제가 도울 수 있어요.', frost: '얼어붙은 것과 멈춘 것은 다르다. 멈춘 건 다시 갈 수 있지.', grav: '저 도시에서는 하늘이 바닥입니다. 걸음을 조심하십시오.',
  gard: '워든 자리는 비워 뒀어요. 금방 온다고 했으니까요.', warden: '방금 들어갔다 나왔는데, 화분이 많이 자랐더군요.', hawk: '창문에 글씨가 있다. 거꾸로 적혀 있군.', lumi: '진료소 사람들도 걱정되고, 하루도 걱정돼요. 둘 다요.',
  ember: '화분에 물 주기, 사흘에 한 번. 오늘이 그날이에요.', fuse: '시계탑은 안 터뜨릴게. 진짜로, 약속!', howser: '하늘에서 뭐가 내려오든, 어디 소속인지부터 묻는다.', mirror: '저 도시에 거울을 비추면 어디가 위일까?',
  pleat: '종이학을 접어 올려 보냈어. 저 창문 안으로 들어가더라.', tally: '한 사람에 0.1초씩. 장부에 네 칸도 비워 뒀어.', nacre: '잠망경을 하늘로 돌렸어. 저쪽에서도 나를 보고 있던데.', kiln: '부러진 바늘도 금으로 이으면 됩니다.',
  spindle: '하늘까지 닿는 줄이라니, 내가 안 걸면 누가 걸어?', ratchet: '백 년 된 시계라. 태엽만 봐도 심장이 뛰네.', chime: '하루가 두드린 소리와 바다 밑 소리는 음이 달라요.', ink: '하루가 벽에 그림을 그려 놨어. 나보다 잘 그리면 곤란한데.',
  keel: '하늘에 뜬 도시라. 배를 댈 곳이 있으면 좋겠군.', moth: '등불을 세 번 가렸더니 대답이 왔어요. 세 번.', zero: '내일이 있으면 또 만날 수 있어.', haru: '똑똑똑. 들어가도 돼? 벌써 들어왔지만.', ferro: '바늘도 쇠라면, 내가 한번 당겨 볼게.', ordo: '해가 지지 않으면 석상의 그림자도 움직이지 않는다.', sumbi: '저녁이 끝났다고? 나는 아직 숨을 안 쉬었는데.', dan: '저녁이 안 끝나면, 끝날 때까지 서 있으면 돼.', geumeum: '해가 지지 않으니 그림자가 아주 깁니다. 저에게는 나쁘지 않은 계절이군요.', kael: '해가 지지 않는다고? 내가 가려 주지.', justia: '끝나지 않는 저녁에도 판결의 시간은 옵니다.', tempo: '저녁 공연이 안 끝나면 나야 좋지. 앙코르는 몇 번이든 할게.', ieum: '저녁이 안 끝나면 문을 닫을 시간도 없겠네요. 활짝 열어 두겠습니다.', volto: '같은 저녁을 몇 번이고 올리는 공연이라면, 나도 해 본 적 있어.', peony: '저녁이 안 끝나면 학을 계속 접을 수 있겠네. 신난다!', tundra: '해가 안 지면 눈이 녹는다. 서둘러 끝내자.', lumen: '노을은 하루에 한 번이라서 예쁜 거예요.', mint: '오늘 배달이 오늘 안 끝난다고? 그럼 안 늦은 거네!', vega: '별이 뜰 시간을 이렇게 오래 기다려 본 적은 없어.', rivet: '저녁이 길면 일할 시간도 길지. 망치 가져와!', morrow: '내일은 반드시 옵니다. 제가 표시해 두었습니다.', echo: '같은 노래가 반복돼. 그런데 한 음씩 달라.', palette: '노을 색은 아무리 섞어도 똑같이 안 나와. 그래서 좋아.', rift: '저녁이 안 끝나면 내 안의 별도 계속 떠 있겠네.', solene: '해가 지지 않는다니, 나한테는 휴가 같은데?', nix: '노을이 이렇게 길면 절벽이 참 예뻐. 조금만 더 있다 갈게.', vanta: '해가 안 지면 곤란해. 나는 밤에 일하거든.', ciel: '저녁 바람은 매가 제일 좋아해. 백 년 치면 충분하지.', anchor: '등 뒤는 걱정 마. 백 년이라도 서 있을 수 있어.', haven: '멈춘 사람들도 숨은 쉬고 있었어요. 다행이에요.', hanul: '저녁이 안 끝나면 한 판 더! 누이, 벌써 백 판째다.', corvin: '저녁이 안 끝난다고? 괴도에게는 최고의 소식인데.', simji: '땅속은 원래 저녁이야. 등불 하나면 충분해.',
};
const eps = [
  ['summit', '거기 몇 시야?', [
    ['', '워든이 문 안으로 들어간 다음 날. 거꾸로 선 도시의 창문에서 불이 깜빡였다. 세 번, 쉬고, 세 번.', '', 'rope'],
    ['ember', '워든이에요. 틀림없어요. 대답해 줘요.', '', 'summit'],
    ['moth', '등불로 말을 걸어 볼게요. 짧게 한 번, 길게 한 번이 글자예요.'],
    ['', '여기는 땅. 들리면 대답해 주세요.', '', '', 'radio'],
    ['', '우와. 진짜 대답했다.', '', '', 'radio'],
    ['', '거기 몇 시야?', '', '', 'radio'],
    ['frost', '시간이 멈춘 곳에서 시간을 묻는군.'],
    ['ember', '붉은 옷 입은 사람을 봤냐고 물어봐 줘요.'],
    ['', '붉은 옷 입은 사람을 찾고 있어요.', '', '', 'radio'],
    ['', '봤어. 문 앞에 서 있어.', '', '', 'radio'],
    ['', '근데 안 움직여.', 'dark', '', 'radio'],
    ['', '모스의 손에서 등불이 흔들렸다. 아무도 다음 말을 고르지 못했다. 그때 불빛이 한 번 더 깜빡였다.', 'light'],
    ['', '거기도 저녁이야? 여기는 계속 저녁이야.', '', '', 'radio'],
    ['', '0번이 눈밭에 주저앉았다.'],
    ['dawn', '저렇게 끝없이 물어보는 애를, 나 한 명 알아.'],
  ]],
  ['tower', '하루의 일기', [
    ['', '저녁 1일째. 내일 다 같이 이사를 간다. 새벽은 제일 먼 데로 간다. 그래서 시계탑에 올라가 바늘을 꽉 잡았다. 내일이 안 왔으면 좋겠다.', '', '', 'diary'],
    ['', '저녁 1일째 또. 진짜로 안 왔다! 내가 해냈다!', 'tick', '', 'diary'],
    ['', '저녁 9일째. 엄마가 숟가락을 든 채로 안 움직인다. 이제 그만해도 되는데.', '', '', 'diary'],
    ['', '저녁 30일째. 심심해서 온 동네 신발 끈을 다 묶었다. 엄마가 가르쳐 준 매듭으로. 마지막에 한 번 더 꼬는 건 우리 집만 한다.', '', '', 'diary'],
    ['', '저녁 211일째. 바늘을 다시 밀어 봤다. 부러졌다. 미안해. 미안해. 미안해.', 'shake', '', 'diary'],
    ['', '저녁 400일째. 벽에서 소리가 났다. 똑, 똑, 똑. 나도 똑같이 두드렸다. 친구가 생겼다!', 'knock', '', 'diary'],
    ['', '저녁 401일째. 친구가 또 왔다. 저녁마다 온다. 말은 안 한다. 부끄러운가 보다.', '', '', 'diary'],
    ['', '저녁 12,000일째. 오늘은 두드리는 소리가 다른 사람 같다. 친구도 나이를 먹나? 나는 아주 조금씩 먹는다.', '', '', 'diary'],
    ['', '저녁 12,001일째. 새 친구도 세 번 두드린다. 그럼 됐다.', '', '', 'diary'],
    ['', '저녁 18,000일째. 이번 친구는 손이 작다. 어린애 같다. 두드리고 나서 조금 운다. 울지 말라고 세게 두드려 줬다.', 'knock', '', 'diary'],
    ['', '저녁 36,499일째. 옷이 또 작아졌다. 거울 속 사람이 낯설다.', '', '', 'diary'],
    ['', '저녁 36,500일째. 친구가 안 왔다.', 'dark', '', 'diary'],
    ['', '한참 기다려도 안 왔다. 어디 아픈 걸까. 그래서 처음으로 내가 먼저 두드렸다.', 'knock', '', 'diary'],
    ['', '문이 열렸다.', 'light', '', 'diary'],
  ]],
  ['street', '신발 끈', [
    ['', '스핀들이 하늘까지 줄을 걸었다. 도시에서는 하늘이 발밑에 있었다.', '', 'rope'],
    ['spindle', '계속 움직여! 여기서는 가만히 서 있으면 같이 멈춰.', '', 'street'],
    ['ink', '저 사람들 좀 봐. 멈춘 사람들 신발 끈이 전부 예쁘게 묶여 있어.'],
    ['dawn', '아이를 찾아 줘. 키는 내 허리쯤이고, 앞니가 하나 빠졌어. 이름은 하루야.'],
    ['', '불 켜진 창문 아래에 키 큰 사람이 부러진 시곗바늘을 짚고 서 있었다. 0번이 달려가 물었다.'],
    ['dawn', '저기요. 혹시 요만한 아이 못 봤어요?'],
    ['haru', '...새벽.'],
    ['dawn', '제 이름을 어떻게 알아요?'],
    ['haru', '3초만 기다리라며. 왜 이렇게 늦었어.'],
    ['', '0번은 허리쯤에 멈춰 있던 손을 천천히 들어 올렸다. 이제는 손을 위로 뻗어야 동생의 머리에 닿았다.', 'shake'],
    ['ember', '하루 씨. 벽 너머에서 매일 두드리던 사람, 기억해요?'],
    ['haru', '내 친구! 어디 있어? 갑자기 안 와서 걱정했어.'],
    ['ember', '문 앞에 서 있는 사람이에요. 그 사람의 스승도, 그 스승의 스승도, 백 년 동안 대를 이어서 두드렸대요.'],
    ['', '워든은 문고리를 잡은 채 멈춰 있었다. 구두끈이 예쁘게 묶여 있었다. 마지막에 한 번 더 꼰 매듭이었다.', '', 'gate'],
    ['haru', '모르는 사람인 줄 알았어. 끈이 풀려 있길래 묶어 줬는데.'],
    ['', '하루가 워든의 등에 대고 세 번 두드렸다. 똑, 똑, 똑. 대답은 없었다.', 'knock'],
    ['haru', '괜찮아. 이번에는 내가 기다릴게.'],
  ]],
  ['tower', '내일이 싫어서', [
    ['', '시계탑의 바늘은 열두 시 3초 전에 멈춰 있었다.'],
    ['blink', '이걸 네가 멈췄다고? 문도 코어도 백 년도, 전부?'],
    ['haru', '새벽이 제일 먼 데로 이사 간다고 했거든. 내일이 안 오면 안 헤어지잖아.'],
    ['', '0번은 아무 말도 하지 못했다. 백 년 동안 잡고 있던 문이, 동생이 자기를 붙잡은 손이었다.', 'dark'],
    ['kiln', '바늘은 고칠 수 있어요. 깨진 자리는 금으로 이으면 됩니다.', 'light'],
    ['haru', '고치지 마.'],
    ['kiln', '내일이 아직도 싫어요?'],
    ['haru', '아니. 내일은 이제 좋아. 너무 많이 기다렸어. 그게 아니라...'],
    ['', '하루가 창밖을 보았다. 건너편 집 식탁에 저녁이 차려져 있었다. 의자 두 개가 비어 있었다.', '', 'table'],
    ['haru', '엄마는 아직 그날 저녁이야. 조그만 내가 돌아와서 앉기를 기다리고 있어.'],
    ['haru', '나만 커 버렸어. 엄마가 나를 못 알아보면 어떡해?'],
    ['', '째깍 소리도 없는 방에 아무도 대답하지 못했다.'],
    ['kiln', '깨졌던 그릇은 처음과 똑같아지지 않아요. 그래도 주인은 자기 그릇을 알아봅니다.', '', 'tower'],
    ['', '하루가 부러진 바늘을 내밀었다. 금으로 이은 바늘이 한 번 움찔하고 멈췄다.', 'tick'],
    ['blink', '모자란 건 시간이야. 딱 3초.'],
  ]],
  ['cross', '0.1초 장부', [
    ['tally', '3초를 한 사람이 내면 그 사람이 멈춰. 그러니까 나눠서 내자. 한 사람에 0.1초씩.'],
    ['', '빌린 시간 장부. 낸 0.1초는 돌려받지 못함. 그래도 낼 사람만 적을 것.', '', '', 'file'],
    ['bolt', '결승선 앞의 0.1초. 괜찮아, 그만큼 더 빨리 뛸게.', '', '', 'file'],
    ['fuse', '터지기 직전 0.1초. 제일 좋아하는 거야. 아껴 써!', '', '', 'file'],
    ['arc', '불꽃이 제일 활짝 핀 0.1초.', '', '', 'file'],
    ['hawk', '눈 깜빡하는 0.1초. 나는 원래 안 깜빡인다.', '', '', 'file'],
    ['iron', '방패를 내려놓고 쉬는 0.1초. 없어도 된다.', '', '', 'file'],
    ['howser', '비상벨 뒤의 0.1초. 이번 한 번만이다.', '', '', 'file'],
    ['keel', '40년 가운데 0.1초면 싸지.', '', '', 'file'],
    ['ember', '문이 닫히던 그 0.1초요. 손을 뻗었는데 안 닿았거든요. 그거 가져가세요.', '', '', 'file'],
    ['tally', '모두 스물아홉 명. 합쳐서 2.9초야.'],
    ['spark', '워든이 없어서 한 칸이 비네. 0번은?'],
    ['dawn', '나는 문에서 다 써 버렸어. 남은 게 없어. 하루는 아직 내일이 없고.'],
    ['', '장부의 서른 번째 칸이 비어 있었다. 0.1초가 모자랐다.', 'dark'],
    ['scout', '잠깐. 신호가 하나 더 있어. 너무 가까워서 늘 우리인 줄 알았어.', 'light'],
    ['tally', '맞다. 처음부터 같이 있던 사람이 하나 있지. 시계탑에서도, 정원에서도 우리랑 같이 싸운 사람.'],
    ['', '서른 번째 칸. {me}. 0.1초.', '', '', 'file'],
    ['tally', '지금 이 장부를 읽고 있잖아. 방금 한 번 눌렀지? 그 0.1초, 고맙게 받을게.'],
    ['', '합계 3.0초.', 'tick', '', 'file'],
  ]],
  ['harbor', '다녀왔습니다', [
    ['bolt', '이번에는 끝까지 셀 거야. 하나.'],
    ['', '여섯 코어의 불이 함께 꺼졌다. 파도도 바람도 멈췄다.', 'dark'],
    ['bolt', '둘.'],
    ['', '하늘에서 째깍, 소리가 났다. 백 년 만이었다.', 'tick'],
    ['bolt', '셋!'],
    ['', '도시가 천천히 똑바로 돌아서더니 바다 위에 내려앉았다. 저녁이 끝나고 아침이 왔다.', 'light', 'morning'],
    ['', '문이 열렸다. 워든이 붉은 소매를 털며 걸어 나왔다.'],
    ['warden', '엠버 씨, 왜 웁니까? 저는 방금 들어갔는데요.'],
    ['ember', '화분, 사흘에 한 번 줬어요.'],
    ['warden', '노란 화분은요?'],
    ['ember', '조금 더 줬어요. 가드 씨 모르게.'],
    ['', '워든이 자기 구두를 내려다보았다. 처음 보는 매듭이었다. 그때 누군가 등을 세 번 두드렸다.', 'knock'],
    ['haru', '안녕, 친구. 드디어 얼굴 본다.'],
    ['', '워든은 열 살 때부터 참은 울음을 그제야 터뜨렸다.'],
    ['', '건너편 집 식탁에서 숟가락이 달그락 소리를 냈다. 하루가 문 앞에 섰다. 백 년 전에 나온 문이었다.', '', 'table'],
    ['', '"누구니?" 엄마가 물었다.'],
    ['', '하루는 대답을 백 년 동안 연습했는데, 하나도 생각나지 않았다. 신발 끈만 내려다보았다.', 'dark'],
    ['', '엄마의 눈이 그 끈에서 멈췄다. 마지막에 한 번 더 꼰 매듭. 우리 집만 하는 매듭.', 'light'],
    ['', '"하루야." 엄마가 일어섰다. "언제 이렇게 컸어."'],
    ['haru', '다녀왔습니다.'],
    ['', '그날 저녁은 조금 식었지만 의자는 하나도 비지 않았다.', '', 'morning'],
    ['chime', '하루. 하나만 물어볼게요. 우리 배 밑에서 두드린 것도 하루였어요?'],
    ['haru', '아니. 나는 하늘에서만 두드렸는데.'],
    ['', '바다 밑에서 소리가 났다. 똑, 똑, 똑. 하루의 노크보다 훨씬 작고, 훨씬 급했다.', 'knock'],
  ]],
];

// ---- 예고 영상 57초. K는 season.js가 넘겨 주는 그리는 도구. 하루와 기관총은 게임 안에서 찍은 필름(art/season3-film.webm)이고, 찍는 도구와 순서는 공유 폴더 corelock-web/시즌-3/예고편/에 있다 ----
// CUTS: [예고편에서 시작, 끝, 필름에서 시작]. 필름의 장면 순서와 길이가 바뀌면 여기만 고친다
const CUTS = [[15, 18.4, 0], [18.4, 27.6, 3.4], [33.7, 43.3, 12.6]];
function draw(x, t, K) {
  const { fill, bg, night, glow, man, say, bits, embers, jolt, flash, shade, low, film, cl, S, OUT, H1, CAST, W, HH, FONT } = K, V = '205,170,255', Y = '255,205,120';
  const fade = (a, b) => fill(INK, S(t, a, b)), left = (s, y, size, a, o) => say(s, y, size, { in: a, x: 72, al: 'left', ...o });
  const dusk = k => { x.globalCompositeOperation = 'multiply'; fill(`rgb(${255 - 75 * k | 0},${255 - 115 * k | 0},${255 - 25 * k | 0})`); x.globalCompositeOperation = 'source-over'; }; // 시즌 1의 맵 그림에 보랏빛 저녁을 입힌다
  const petals = a => bits(40, (i, p, q, r) => { x.save(); x.globalAlpha = a * (.35 + r * .6); x.translate(p * W, q * HH); x.rotate(i * 1.7); x.fillStyle = r > .5 ? '#f3dcff' : '#cdb2f5'; x.beginPath(); x.ellipse(0, 0, 4 + r * 7, 2 + r * 3.4, 0, 0, 7); x.fill(); x.restore(); }); // 떨어지다 멈춘 꽃잎: 시각 t를 안 쓴다
  const hand = (cx, cy, r, ang, w) => { x.save(); x.translate(cx, cy); x.rotate(ang); x.fillStyle = '#1b1430'; x.beginPath(); x.moveTo(-w, r * .16); x.lineTo(-w * .6, -r * .8); x.lineTo(0, -r); x.lineTo(w * .6, -r * .8); x.lineTo(w, r * .16); x.closePath(); x.fill(); x.restore(); };
  const clock = (cx, cy, r, sec, a = 1) => { // 그림 없이 그리는 시계판. sec: 열두 시까지 남은 초
    x.save(); x.globalAlpha = a; const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, '#fff3d6'); g.addColorStop(.8, '#f0d3a4'); g.addColorStop(1, '#8d6a5c'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.lineWidth = r * .05; x.strokeStyle = '#2b2040'; x.stroke();
    for (let i = 0; i < 60; i++) { const L = i % 5 ? .04 : .13, c = Math.cos(i * Math.PI / 30), s = Math.sin(i * Math.PI / 30); x.lineWidth = i % 5 ? 2 : r * .024; x.beginPath(); x.moveTo(cx + c * r * .92, cy + s * r * .92); x.lineTo(cx + c * r * (.92 - L), cy + s * r * (.92 - L)); x.stroke(); }
    hand(cx, cy, r * .5, -.012, r * .035); hand(cx, cy, r * .74, -sec * Math.PI / 1800, r * .026); x.save(); x.translate(cx, cy); x.rotate(-sec * Math.PI / 30); x.fillStyle = '#c8452f'; x.fillRect(-r * .008, -r * .84, r * .016, r * 1.02); x.restore(); x.beginPath(); x.arc(cx, cy, r * .05, 0, 7); x.fillStyle = '#2b2040'; x.fill(); x.restore();
  };
  const reel = (k = .22) => { if (!film()) bg('street', 1.15, .5, .5); if (k) dusk(k); }; // 필름을 못 받았으면 멈춘 거리 그림 위에 글자만 나온다
  const side = () => { const g = x.createLinearGradient(0, 400, 0, HH); g.addColorStop(0, 'rgba(12,8,26,0)'); g.addColorStop(.75, 'rgba(12,8,26,.88)'); x.fillStyle = g; x.fillRect(-60, 400, W + 120, 380); };

  if (t < 4.2) { // 하늘에 매달린 도시, 깜빡이는 불 하나
    const z = 1.02 + t * .05; bg('rope', z, .53, .3); const wx = (W - W * z) * .53 + W * z * .528, wy = (HH - HH * z) * .3 + HH * z * .403; for (const a of [.9, 1.4, 1.9, 2.8, 3.2, 3.6]) glow(wx, wy, 190, Y, .95 * S(t, a, a + .06) * (1 - S(t, a + .2, a + .4)));
    glow(wx, wy, 70, Y, .5); embers(.4, V); shade(); fill(INK, 1 - S(t, 0, 1.1)); low('하늘에 거꾸로 매달린 도시.', .8, 4); fade(3.9, 4.2);
  } else if (t < 8) { // 멈춘 거리
    const u = t - 4.2; bg('street', 1.24 - u * .045, .5, .62); petals(1); shade(); flash(4.2, .4, '#efe2ff', .8); low('그곳의 저녁은 백 년째 끝나지 않는다.', 4.5, 7.8); fade(7.7, 8);
  } else if (t < 11.6) { // 열두 시 3초 전. 바늘이 움찔하고 돌아온다
    const at = [8.7, 9.8, 10.9], n = Math.max(0, ...at.map(a => t < a ? 0 : (1 - S(t, a, a + .55)) * Math.min(1, (t - a) * 14))); fill('#140e26'); glow(640, 330, 620, V, .3); for (const a of at) jolt(a, 5, .3); clock(640, 310, 226 + (t - 8) * 5, 3 - n * .85); glow(640, 310, 420, Y, .14 + n * .3); shade(); low('시계는 열두 시, 3초 전.', 8.3, 11.4); fade(11.3, 11.6);
  } else if (t < 15) { // 백 년 전의 아이. 꽃잎 사이로 보였다가 저녁 속으로 사라진다
    const u = t - 11.6, a = S(t, 11.8, 12.5) * (1 - S(t, 13.7, 14.4)); bg('street', 1.32 - u * .012, .5, .5); night(.5 + .3 * S(t, 13.6, 14.4)); glow(860, 340, 430, Y, .34 * a); man('season3-haru', 860, 800, 760, { a }); petals(.8);
    left('모두가 멈춘 도시에서', 300, 46, 11.9, { out: 14.4 }); left('한 아이만 자랐다.', 366, 46, 12.7, { out: 14.4, col: GOLD, w: 900 }); fade(14.4, 14.8);
  } else if (t < 18.4) { // 똑똑똑. 벽에 노란 문이 켜지고 하루가 나온다
    const on = OUT(t, 16.2, .4); jolt(16.2, 7, .35); reel(.25); if (t < 16.3) fill(INK, .5 * (1 - S(t, 15.9, 16.3)) + .5 * (1 - S(t, 15, 15.4))); flash(16.2, .35, '#fff3da', .7); if (on > 0) side();
    left('하루', 560, 92, 16.7, { w: 900, col: GOLD }); left('시즌 3 새 요원', 484, 28, 16.9, {}); left('“똑똑똑. 들어가도 돼?”', 632, 28, 17.2, { w: 600 });
  } else if (t < 27.6) { // 네 스킬. 필름의 한 장면씩
    const at = [18.4, 20.7, 22.9, 25.2, 27.6], k = at.findLastIndex(a => t >= a), a = at[k], u = t - a, [key, name, how] = [['Q', '신발 끈', '밟은 두 사람을 서로 묶는다'], ['E', '똑똑똑', '벽을 두드리고 반대편으로 나온다'], ['C', '바늘 붙잡기', '라운드의 남은 시간을 3초 붙잡는다'], ['X', '무궁화 꽃이 피었습니다', '노래가 끝나면 움직이지 말 것']][k];
    jolt(a, 8, .3); reel(); side();
    if (k === 2) { // 남은 시간이 0:03에서 멈춘다
      const held = u > .5, n = held ? 3 : u > .1 ? 4 : 5; x.save(); x.translate(1060, 150); const z = held ? 1 + .3 * (1 - OUT(u, .5, .35)) : 1; x.scale(z, z); x.font = `900 76px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = INK; x.shadowBlur = 18; x.fillStyle = held ? GOLD : '#fff9ec'; x.fillText('0:0' + n, 0, 0); x.restore();
    }
    if (k === 3) { // 노래하는 동안 글자가 하나씩 켜지고, 다 켜지면 모두 멈춘다
      const stop = u > 1.05;
      if (stop) { fill('#241a44', .3 * S(u, 1.05, 1.2)); flash(a + 1.05, .3, '#fff1cf', .7); }
    }
    x.globalAlpha = S(u, .1, .3); x.strokeStyle = GOLD; x.lineWidth = 3; x.strokeRect(74, 556, 50, 50); x.globalAlpha = 1; say(key, 582, 30, { in: a + .1, x: 99, w: 900, col: GOLD }); left(name, 582, 54, a + .1, { x: 146, w: 900 }); if (k === 3) left(name.slice(0, Math.ceil(cl((u + 1.95) / 3) * name.length)), 582, 54, a + .1, { x: 146, w: 900, col: GOLD }); left(how, 640, 27, a + .25, { w: 600 }); flash(a, .2, '#efe2ff', .6);
  } else if (t < 33.2) { // 하루의 일기: 날짜가 넘어가고, 아이가 저녁 속에서 혼자 자란다
    const at = [27.6, 29, 30.6, 32], k = at.findLastIndex(a => t >= a), a = at[k], u = t - a, [day, line] = [['1', '내일이 안 왔으면 좋겠다.'], ['400', '벽 너머에 친구가 생겼다.'], ['36,500', '친구가 안 왔다.'], ['36,500', '그래서 내가 먼저 두드렸다.']][k];
    bg(k < 2 ? 'tower' : 'table', 1.22 - (t - 27.6) * .02, .5, .45); night(.42 + (k > 1) * .16); const old = S(t, 30.4, 30.9); glow(985, 330, 420, Y, .26); man('season3-haru', 985, 780, 640, { a: 1 - old }); man('haru', 985, 800, 760, { a: old, col: '#1c1230', k: .35 }); petals(.5);
    x.save(); x.translate(400, 350); x.rotate(-.035 + k * .012); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 34; x.fillStyle = '#f6ecd6'; x.fillRect(-300, -170, 600, 340); x.shadowBlur = 0; x.strokeStyle = 'rgba(120,96,150,.25)'; x.lineWidth = 2; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(-262, -44 + i * 44); x.lineTo(262, -44 + i * 44); x.stroke(); }
    x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = '#7a4a9a'; x.font = `900 46px ${FONT}`; x.fillText(`저녁 ${day}일째`, -262, -84); x.fillStyle = '#2b2040'; x.font = `700 36px ${FONT}`; x.fillText(line.slice(0, Math.ceil(cl(u / .75) * line.length)), -262, 32); x.restore(); flash(a, .16, '#fff3da', .35); if (k === 3) jolt(32.2, 6, .3); fade(32.9, 33.2);
  } else if (t < 43.3) { // 시즌 3 기관총: 가까이, 킬마다 차오르는 모습, 쏘기, 마무리
    const [near, turn, fire, fin] = [33.7, 35.1, 38.5, 39.8]; fill('#0d0920');
    if (t < near) glow(640, 360, 500, Y, .1);
    else if (t < fire) { // 총만 찍은 필름은 배경이 검정이라 빛 위에 더해 그린다
      glow(640, 350, 620, V, .14); x.globalCompositeOperation = 'screen'; film(); x.globalCompositeOperation = 'source-over'; embers(.6, Y); if (t < turn) fill(INK, 1 - S(t, near, near + .35)); flash(turn, .25, '#fff1cf', .7); side();
      if (t >= turn) { left('다시 흐르는 물결', 582, 62, turn + .15, { w: 900, col: GOLD }); left('시즌 3 기관총. 쓰러뜨릴 때마다 차오른다', 640, 27, turn + .4, { w: 600 }); }
    } else { reel(0); flash(fire, .2, '#fff1cf', .7); flash(fin, .25, '#fff1cf', .3); }
    fade(43, 43.3);
  } else if (t < 47.2) { // 하나, 둘, 셋: 도시의 불이 차례로 꺼진다
    const k = Math.min(2, Math.floor((t - 43.3) / 1.3)), a = 43.3 + k * 1.3, u = t - a; bg(['cross', 'park', 'harbor'][k], 1.15 - u * .02, .5, .5); dusk(1); const off = S(t, a + .55, a + .65); fill(INK, off * .94); jolt(a + .55, 7, .35);
    x.globalAlpha = S(t, a, a + .12) * (1 - S(t, a + 1.12, a + 1.3)); x.font = `900 ${230 + u * 14}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = INK; x.shadowBlur = 30; x.fillStyle = off > .5 ? GOLD : '#fff9ec'; x.fillText(['하나', '둘', '셋'][k], W / 2, 350); x.shadowBlur = 0; x.globalAlpha = 1;
  } else if (t < 51.4) { // 모두가 시계탑 앞에. 금빛이 새어 나온다
    const u = t - 47.2, on = S(t, 49.2, 51.2), n = CAST.length; bg('tower', 1.3 - u * .02, .5, .3); night(.55 * (1 - on)); glow(880, 330, 560, Y, .15 + on * .75);
    CAST.forEach((id, i) => { const row = i % 2, a = OUT(u, .1 + i * .035, .35); man(id, 30 + i * (1220 / (n - 1)), 790 + row * 40 + (1 - a) * 40, 430 + row * 30, { a, col: '#150d2a', k: .72 - on * .3 }); });
    x.save(); x.translate(880, 330); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { x.rotate(Math.PI / 6); x.fillStyle = `rgba(255,214,140,${on * .13})`; x.beginPath(); x.moveTo(0, 0); x.lineTo(1300, -90 - H1(i) * 90); x.lineTo(1300, 90); x.fill(); } x.restore();
    say('모자란 시간은 3초. 한 사람이 0.1초씩.', 120, 40, { in: 47.5, out: 49.2 }); say('이번에는 함께 센다.', 120, 48, { in: 49.3, w: 900 }); fill('#fff1cf', S(t, 50.7, 51.25)); fade(51.2, 51.4);
  } else if (t < 52.6) { // 째깍
    const k = t - 51.8; fill(INK); if (k > 0) { x.globalAlpha = cl(1 - k / .8); x.strokeStyle = GOLD; x.lineWidth = 3; x.beginPath(); x.arc(W / 2, HH / 2, 20 + k * 520, 0, 7); x.stroke(); x.globalAlpha = 1; }
  } else { // 제목
    jolt(52.6, 12, .6); bg('key', 1.1 - OUT(t, 52.6, 4) * .1, 1, .3); embers(.9, Y); const g = x.createLinearGradient(0, 0, 760, 0); g.addColorStop(0, 'rgba(12,8,26,.88)'); g.addColorStop(1, 'rgba(12,8,26,0)'); x.fillStyle = g; x.fillRect(0, 0, W, HH); flash(52.6, .6, '#fff1cf');
    left('CORELOCK', 270, 92, 52.8, { w: 900 }); left('시즌 3  끝나지 않는 저녁', 362, 46, 53.2, { col: ICE }); left(Date.now() < Date.parse('2027-01-05T00:00:00+09:00') ? '1월 5일 시작' : '내일은 누가 데려올까', 426, 30, 53.8, { col: GOLD }); fade(56.6, 57);
  }
}
const n = k => 440 * 2 ** ((k - 69) / 12);
function score(at) { // 태엽 오르골 같은 3박자. 멈춘 도시라 가락이 자꾸 셋째 박에서 끊긴다. 하루가 나오면 북이 붙는다
  const box = (t, ...ks) => ks.forEach((k, i) => k && at(t + i * .34, 'pluck', .17, n(k)));
  at(0, 'pad', 4.4, .05, n(47), n(54), n(59)); at(.2, 'wind', 3.8, .05, 500); for (const t of [.9, 1.4, 1.9, 2.8, 3.2, 3.6]) at(t, 'pluck', .14, n(86));
  at(4.2, 'drum', .4); at(4.2, 'pad', 3.9, .07, n(47), n(54), n(62)); box(4.3, 74, 78, 81, 0, 79, 78, 76, 0, 74, 73);
  at(8, 'pad', 3.6, .05, n(43), n(50), n(59)); for (let i = 0; i < 5; i++) at(8.2 + i * .7, 'tick', .05, i % 2 ? 620 : 900); for (const t of [8.7, 9.8, 10.9]) { at(t, 'tick', .3, 900); at(t, 'heart', .6); }
  at(11.6, 'pad', 3.2, .08, n(50), n(57), n(62), n(66)); box(11.9, 78, 81, 86, 85, 81, 78, 74);
  for (const t of [15.2, 15.46, 15.72]) at(t, 'knock', 1.2); at(15.7, 'rise', .5, .2); at(16.2, 'boom', .7); at(16.2, 'pad', 2.4, .1, n(47), n(54), n(59), n(62)); box(16.7, 83, 86, 90, 0, 86);
  // 네 스킬: 한 박 1/3초. 끈이 튕기고, 두드리고, 시계가 멎고, 노래가 끝난다
  for (let i = 0; i < 20; i++) { const t = 18.4 + i / 3; if (t < 23.3 || t > 25) at(t, i % 3 ? 'tick' : 'drum', i % 3 ? .06 : .85, 240 + i % 3 * 90); } for (let i = 0; i < 13; i++) at(18.4 + i / 3, 'pluck', .11, n([71, 74, 78, 79, 78, 74][i % 6] + (i > 6 ? 2 : 0)));
  at(18.4, 'pad', 2.5, .08, n(47), n(54), n(59)); at(19.2, 'pluck', .3, n(59)); at(19.24, 'pluck', .22, n(71)); for (const t of [20.72, 20.86, 21]) at(t, 'knock', 1); at(21.2, 'boom', .45); at(20.7, 'pad', 2.4, .08, n(43), n(55), n(59));
  at(22.9, 'tick', .3, 900); at(23, 'tick', .3, 900); at(23.4, 'boom', .7); at(23.4, 'fall', .3); at(23.4, 'pad', 1.9, .06, n(42), n(54), n(61)); for (const t of [24, 24.6]) at(t, 'heart', .7);
  [[25.2, 76], [25.34, 74], [25.57, 76], [25.82, 74], [26.05, 69]].forEach(([t, k]) => { at(t, 'pluck', .34, n(k)); at(t, 'pluck', .2, n(k - 12)); }); at(26.25, 'boom', .8); at(26.7, 'heart', .8); at(27.2, 'heart', .7);
  at(27.6, 'boom', .6); at(27.6, 'pad', 3.2, .06, n(43), n(50), n(55)); at(29, 'boom', .6); box(27.8, 78, 0, 81); box(29.2, 74, 78, 81); at(30.6, 'fall', .3); at(30.6, 'pad', 2.7, .08, n(42), n(54), n(58), n(61)); at(31.2, 'heart', .6); for (const t of [32.2, 32.45, 32.7]) at(t, 'knock', 1);
  // 기관총: 태엽이 감기고, 여섯 번 차오르고, 쏘고, 노을 바다의 파도가 덮친다
  for (let i = 0; i < 12; i++) at(33.3 + i * .15, 'tick', .05 + i * .008, 500 + i * 60); at(33.6, 'pad', 1.8, .08, n(35), n(47), n(54)); at(35.1, 'boom', .8); at(35.1, 'pad', 3.6, .1, n(47), n(54), n(59), n(62)); for (let i = 0; i < 6; i++) { at(35.1 + i * .46, 'drum', .5 + i * .07); at(35.1 + i * .46, 'pluck', .18, n([71, 74, 78, 83, 86, 90][i])); at(35.1 + i * .46, 'tick', .14, 900); }
  for (let i = 0; i < 12; i++) at(38.55 + i * .09, 'drum', .5); at(39.8, 'boom', 1); at(39.8, 'pad', 3.6, .12, n(43), n(50), n(59), n(62), n(66)); box(40, 78, 81, 86, 90, 86, 81, 86, 90); at(42.3, 'rise', .9, .35);
  for (const t of [43.3, 44.6, 45.9]) { at(t, 'boom', .75); at(t + .55, 'fall', .35); at(t + 1, 'tick', .2, 900); }
  at(47.2, 'pad', 2.3, .08, n(43), n(55), n(59), n(62)); box(47.4, 71, 74, 79, 78, 74); at(49.2, 'pad', 2.3, .11, n(45), n(57), n(61), n(64)); for (let i = 0; i < 7; i++) { at(49.2 + i * .27, 'pluck', .13, n([69, 73, 76, 81, 85, 88, 93][i])); at(49.2 + i * .27, 'drum', .25 + i * .06); } at(49.7, 'rise', 1.5, .45);
  at(51.8, 'tick', .5, 900); at(51.96, 'tick', .35, 620); at(52.6, 'boom', 1.1); at(52.6, 'pad', 4.2, .11, n(35), n(47), n(54), n(59), n(62)); box(53.2, 83, 86, 90, 0, 95);
}
// 로비 음악: 오르골 왈츠 72초. 한 마디 2초, 세 박. 네 마디씩 아홉 줄이고 마지막 줄은 처음으로 이어진다
const LOOP = 72, BARS = [47, 43, 50, 45, 47, 43, 40, 42, 43, 45, 50, 47, 43, 45, 42, 47, 47, 43, 50, 45, 40, 42, 47, 47, 43, 50, 45, 47, 40, 43, 42, 42, 47, 43, 42, 47], MAJ = [43, 50, 45, 42];
const AIR = [[0, 78], [2, 76], [3, 74], [5, 71], [6, 69], [8, 74], [9, 73], [12, 78], [14, 81], [15, 79], [17, 74], [18, 76], [20, 79], [21, 78], [22, 73]]; // [박, 음] 여덟 마디 가락
function lay(I) {
  BARS.forEach((r, i) => { const t = i * 2, th = MAJ.includes(r) ? 4 : 3;
    if (i % 2 === 0) I.pad(t, 3.2, .06, n(r), n(r + 7), n(r + 12)); I.pluck(t, .17, n(r)); for (const b of [1, 2]) for (const k of [r + 12 + th, r + 19]) I.pluck(t + b * 2 / 3, .07, n(k));
    if (i >= 12) I.tick(t, .012, 900), I.tick(t + 1, .009, 620); if (i % 12 === 11) I.wind(t - 1, 3, .04, 1200); });
  for (const s of [0, 16, 48]) for (const [b, k] of AIR) I.pluck(s + b * 2 / 3, s ? .2 : .15, n(k + (s === 48 ? 12 : 0)));
}
window.seasonNext = {
  n: '시즌 3', name: '끝나지 않는 저녁', end: '2027-01-12', key: 'season3', own: 'art/season3-', pics: ['key', 'street', 'tower', 'morning', 'rope', 'table', 'gate', 'dawn'], names: { dawn: '0번' }, ink: INK, last: '시즌 3 끝. 바다 밑에서는 누가 두드렸을까요?',
  about: '하늘에 거꾸로 매달린 도시는 백 년째 저녁입니다. 시계가 열두 시 3초 전에 멈췄기 때문입니다. 그런데 모두가 멈춘 그 도시에서 불 하나가 깜빡입니다. 세 번 깜빡이고, 잠깐 쉬고, 다시 세 번. 누군가 우리를 부르고 있습니다.',
  map: { depot: '하늘로 보낼 짐을 싸는 곳', cross: '0.1초씩 모아 3초를 만든 거리', garden: '엠버가 사흘에 한 번 물을 주는 곳', harbor: '도시가 내려앉을 바다', mill: '하늘로 가는 줄을 짠 곳', park: '멈추지 않는 음악이 흐르는 곳', summit: '등불로 하늘에 대답한 곳', tower: '하늘의 집이 그대로 남은 곳', market: '열두 시 3초 전에 멈춘 시장', yard: '두 반이 해가 질 때까지 달린 운동장' },
  says, eps, scenes: ['rope', 'street', 'tower', 'key', 'table', 'season3-haru', 'haru', 'mill', 'summit', 'garden', 'cross', 'park', 'harbor'], cast: Object.keys(says).filter(k => !['zero', 'haru', 'sumbi', 'ordo', 'simji', 'dan', 'geumeum', 'kael', 'justia', 'tempo', 'ieum', 'volto', 'peony', 'tundra', 'lumen', 'mint', 'vega', 'rivet', 'morrow', 'echo', 'palette', 'rift', 'solene', 'nix', 'vanta', 'ciel', 'anchor', 'haven', 'hanul', 'corvin'].includes(k)), draw, score, lay, LOOP, len: 57, film: 'art/season3-film.webm', cuts: CUTS,
};
}
