// 시즌 4 「가라앉은 하늘」: 글, 예고 영상, 음악. 보여 주는 화면은 season.js가 맡는다(이 파일이 먼저 불려야 한다). 그림은 art/season4-*.webp(tools/season4_art.py)
{
const ICE = '#a8ffe0', LIME = '#c8ff9a', ORANGE = '#ff9a4a', INK = '#020d0b';
const says = {
  bolt: '하늘까지 뛰어오르면 수영을 해야 하나? 해 보면 알겠지.', spark: '물속에서 번개를 쓰면 안 된대. 하늘이 물이면 어떡하지?', iron: '물이 쏟아지면 내가 문을 막는다. 모두 올라갈 때까지.', blink: '숨 참기 기록은 4분. 저 사람 앞에서는 말 안 할래.',
  sona: '들려요. 아주 느린 심장 소리예요. 1분에 한 번.', arc: '바닷속에도 불꽃이 있더라. 스스로 빛나는 물고기들 말이야.', veil: '이번에는 문이 아니라 입이네. 그래도 내가 먼저 들어갈게.', scout: '새 신호는 사람 것이 아니야. 너무 커서 지도에 안 들어가.',
  haze: '연기가 하늘에 닿으면 거품이 돼. 예쁘더라.', mist: '물이 돌아오고 싶어 해요. 저는 알 수 있어요.', frost: '얼음 밑에서 오래 버티는 법은 하나다. 서두르지 않는 것.', grav: '바다가 위로 떨어졌습니다. 제가 한 일은 아닙니다.',
  gard: '벽을 쌓을 시간은 있어요. 물보다 빨리 쌓으면 돼요.', warden: '평생 문을 잠갔더니 손힘은 좋습니다. 같이 밉시다.', hawk: '저 위에서 뭔가 우리를 보고 있다. 눈 하나가 배만 하다.', lumi: '비밀은 혼자 들고 있으면 무거워요. 저도 이번에 알았어요.',
  ember: '백 년이나 참았으면, 이제 쉬게 해 줘야죠.', fuse: '고래 배 속에서는 절대 안 터뜨릴게. 진짜로!', howser: '바다가 하늘에 있으니 포를 어디로 겨눠야 할지 모르겠군.', mirror: '하늘이 물이라 위를 봐도 내가 비쳐.',
  pleat: '종이배를 접었어. 이번에는 날려야 바다에 뜨네.', tally: '고래가 마신 물이 얼마인지 적어 뒀어. 다 돌려받을 거야.', nacre: '잠망경을 거꾸로 들었더니 딱 맞아. 드디어 쓸모가 있네.', kiln: '숨도 그릇과 같아요. 너무 오래 채워 두면 금이 갑니다.',
  spindle: '저 사람 밧줄 매듭 봤어? 백 년이 지나도 안 풀렸어.', ratchet: '마른 바닥에 배가 줄줄이 누워 있어. 고칠 게 산더미야!', chime: '작은 노크일수록 끝까지 들어 줘야 해요.', ink: '하늘에 고래를 그리려고 했는데 진짜가 지나갔어.',
  keel: '닻을 위로 던졌더니 걸리더군. 40년 만에 처음이야.', moth: '등불을 끄면 더 잘 보여요. 바다가 스스로 빛나거든요.', zero: '숨 한 번 참고 온다더니, 진짜로 한 번이었네.', haru: '물이 하늘로 이사 갔어! 이번에는 내가 안 그랬어.', sumbi: '물속에서는 서두르는 사람이 먼저 진다. 천천히 와.', dan: '물은 베어도 다시 붙더라. 그래서 한 번 더 벴어.', geumeum: '바다 밑은 언제나 그믐이지요. 고향에 온 것 같습니다.', kael: '바다를 들어 올린 것은 달이다. 놀랄 일이 아니지.', justia: '백 년이 지난 일이라도 저울에는 똑같이 올립니다.', tempo: '물속에서는 소리가 느리게 와. 그러니까 내가 먼저 움직일게.', ieum: '물속의 문은 천천히 열립니다. 대신 닫힐 때는 조심하세요.', volto: '물속에서는 실이 저절로 춤을 춰. 손을 놓아도 될 만큼.', peony: '종이는 물에 젖으면 안 되는데. 언니, 우산 좀 접어 줘!', tundra: '물이 얼면 길이 된다. 내가 앞을 얼리마.', lumen: '물속에서는 빛이 꺾여 보여요. 여기는 제 집 같네요.', mint: '바퀴 달고 헤엄치는 법, 아는 사람?', vega: '물 위로 별이 비친다. 어느 쪽이 하늘인지 헷갈리지 마.', rivet: '물에 잠긴 건물도 구조할 수 있다. 숨만 참으면 돼!', morrow: '우산을 가져오길 잘했군요. 다만 물이 아래에서 옵니다.', echo: '물속에서는 소리가 네 배 빨라. 네 말도 먼저 들려.', palette: '파란색만 백 가지야. 물감이 모자라겠는데.', rift: '물속에서는 조각이 멀리 떠내려가. 다리 좀 찾아 줄래?', solene: '바다 밑에도 볕을 내려 줄게. 거울 하나면 충분해.', nix: '숨비야, 줄 잡았어. 이번에는 백 년 말고 금방 와.', vanta: '바다 밑은 빛이 없네. 훔칠 게 없잖아.', ciel: '매는 물에 안 들어가. 하늘이 바다면 어쩌지.', anchor: '파도도 밀면 밀리더라! 조금이지만.', haven: '숨은 천천히요. 물 위에서도 물 밑에서도요.', hanul: '부채질하면 파도가 가! 누이, 배까지 갔다.', corvin: '바다 밑에도 빼앗긴 이름들이 가라앉아 있어. 숨을 빌려줘.', simji: '물이 위로 갔어? 그럼 이제 밑에서 올라올 수 있겠다.', ferro: '바닷물은 쇠를 갉아먹지. 이번에는 내가 먼저 삼킨다.', ordo: '바다가 하늘로 물러났다. 왕좌는 물러나지 않는다.',
};
const eps = [
  ['harbor', '물이 이사 간 날', [
    ['', '항구 방송입니다. 오늘 날씨 맑음. 파도 낮음. 이상 없음.', '', '', 'radio'],
    ['howser', '정정한다. 파도가 없다. 다시 말한다. 파도가 아니라 물이 없다.', '', '', 'radio'],
    ['howser', '정정한다. 물은 있다. 위에 있다.', 'shake', 'dry', 'radio'],
    ['howser', '모두 고개를 들어라. 저것은 하늘이 아니다. 바다다.', '', '', 'radio'],
    ['ratchet', '여기는 부두! 배가 전부 바닥에 누웠어! 불가사리도!', '', '', 'radio'],
    ['pleat', '종이배를 접었는데 위로 날아가 버렸어요.', '', '', 'radio'],
    ['haru', '나 아니야! 이번에는 진짜 나 아니야!', '', '', 'radio'],
    ['howser', '방송을 마친다. 침착해라. 나는 침착하다.', '', '', 'radio'],
    ['chime', '잠깐만요. 조용히 해 보세요.'],
    ['', '머리 위의 바다에서 소리가 났다. 똑, 똑, 똑.', 'knock'],
    ['chime', '배 밑에서 나던 소리예요. 이제 배 밑이 저 위니까요.'],
    ['nacre', '잠망경을 거꾸로 들었어. 저 위에 주황색 점이 하나 떠 있어.'],
    ['', '0번이 잠망경을 빼앗아 들었다. 그 손이 떨리고 있었다.'],
    ['dawn', '테왁이야. 바다에 사람이 있을 때만 띄우는 거야.'],
  ]],
  ['key', '부치지 못한 편지', [
    ['', '0번의 외투 안쪽에는 편지가 한 묶음 있었다. 모두 같은 사람에게 쓴 것이었다.'],
    ['', '숨비에게. 물길이 말라서 다들 이사 간대. 네가 물을 찾으러 간다고 했을 때 말릴걸. 숨 한 번이면 된다고 했지?', '', '', 'letter'],
    ['', '숨비에게. 숨 한 번이 너무 길다. 오늘도 부두에 나갔어. 네 테왁이 아직 떠 있어. 그러니까 너는 아직 바다에 있는 거지.', '', '', 'letter'],
    ['', '숨비에게. 하루한테는 네가 조개를 고르느라 늦는다고 했어. 하루가 제일 큰 걸로 가져오래.', '', '', 'letter'],
    ['', '숨비에게. 도시가 멈췄어. 나는 문을 잡으러 가. 네가 돌아왔을 때 아무도 없으면 어떡하지.', '', '', 'letter'],
    ['', '숨비에게. 문에서 나왔더니 백 년이 지났대. 이 편지는 부칠 데가 없네. 미안해. 내가 먼저 못 기다려서.', 'dark', '', 'letter'],
    ['haru', '새벽. 이거 왜 안 보여 줬어?', 'light', 'dry'],
    ['dawn', '아무리 숨을 오래 참아도 백 년은 못 참으니까. 그래서 다 끝난 일인 줄 알았어.'],
    ['mist', '그런데 저 부표, 아직 떠 있잖아요.'],
    ['dawn', '응.'],
    ['mist', '사람이 있을 때만 띄우는 거라면서요.'],
    ['', '0번은 편지 묶음을 도로 품에 넣고 밧줄을 집어 들었다.'],
  ]],
  ['whale', '섬이 숨을 쉰다', [
    ['', '네이커의 잠수 일지. 오전 9시. 하늘의 바다로 올라감. 먼 바다 지부가 있던 섬이 보임. 섬도 거꾸로 떠 있음.', '', '', 'file'],
    ['', '오전 9시 40분. 섬에 내림. 바닥이 따뜻함. 킬 선장이 40년 동안 배를 댄 섬인데 처음 알았다고 함.', '', '', 'file'],
    ['', '오전 10시. 소나가 심장 소리를 들음. 1분에 한 번. 내 심장은 아님. 내 건 지금 엄청 빠름.', '', '', 'file'],
    ['', '오전 10시 5분. 잉크가 바위에 그림을 그리려다 멈춤. 바위가 아니라 피부라고 함. 농담인 줄 알고 웃었음.', '', '', 'file'],
    ['', '오전 10시 6분. 농담 아님.', 'shake', '', 'file'],
    ['', '오전 10시 7분. 섬 끝의 절벽이 열림. 눈이었음. 집보다 큼. 나를 봄.', 'light', '', 'file'],
    ['keel', '내가 40년을 고래 등에서 살았다고?'],
    ['nacre', '우리 지부 코어도 만든 게 아니었어. 이 고래의 심장이야.'],
    ['chime', '노크 소리가 가까워졌어요. 그런데 이상해요. 고래 안이 아니라 바깥에서 나요.'],
    ['', '무언가 작은 그림자가 고래의 배 밑으로 얼른 숨었다. 아무도 보지 못했다.'],
    ['', '고래가 입을 아주 조금 벌렸다. 들어오라는 것처럼.'],
    ['', '오전 10시 30분. 들어감. 이 일지를 누가 주우면, 내 잠망경은 하루에게 줄 것.', '', '', 'file'],
  ]],
  ['heart', '숨 한 번', [
    ['', '고래 안은 성당처럼 높고 조용했다. 하얀 뼈 끝에서 커다란 심장이 천천히 뛰었다. 물 위에 주황색 테왁이 떠 있었다.'],
    ['sumbi', '손님이 많네.'],
    ['dawn', '숨비야.'],
    ['sumbi', '새벽. 너 하나도 안 늙었다. 나 얼마나 있었어?'],
    ['dawn', '백 년.'],
    ['sumbi', '그래? 숨 한 번이었는데.'],
    ['haru', '숨비 언니! 나야, 하루!'],
    ['sumbi', '하루는 요만했는데.'],
    ['haru', '다들 그 말만 해.'],
    ['sumbi', '손 내밀어 봐. 제일 큰 걸로 골랐어.'],
    ['', '숨비가 하루의 손바닥에 조개껍데기를 올려놓았다. 백 년 동안 쥐고 있어서 반질반질했다.'],
    ['mist', '고래는 왜 숨을 참고 있어요?'],
    ['sumbi', '물을 다 마셨으니까. 내쉬면 한꺼번에 쏟아져. 도시도 항구도 다 잠겨. 그래서 참는 거야. 착한 애거든.'],
    ['', '모두가 나간 뒤에도 루미는 심장 앞에 남아 있었다.', 'dark'],
    ['lumi', '심장이 느려지고 있어요. 아까는 1분, 지금은 1분하고 10초. 숨을 내쉬면 저 심장은 멈춰요. 알고 있었죠?', 'light'],
    ['sumbi', '쉿. 애들한테는 말하지 마.'],
    ['lumi', '왜요?'],
    ['sumbi', '알면 아무도 못 내쉬게 할 거잖아. 얘는 이제 쉬고 싶대.'],
  ]],
  ['dry', '스물네 시간', [
    ['ratchet', '남은 시간 24시간. 하루네 도시의 마른 물길로 바다를 받는다. 물길 문은 모두 열두 개!', '', '', 'radio'],
    ['kiln', '남은 시간 19시간. 금 간 물길 세 곳을 이었어요.', '', '', 'radio'],
    ['iron', '남은 시간 14시간. 사람들을 산으로 옮기는 중이다. 마지막 한 명까지 내가 뒤에 선다.', '', '', 'radio'],
    ['bolt', '남은 시간 9시간. 고양이도 옮겼어. 할퀴었어. 그래도 옮겼어.', '', '', 'radio'],
    ['howser', '남은 시간 5시간. 항구에 남은 사람 없음. 나 빼고.', '', '', 'radio'],
    ['ratchet', '남은 시간 3시간. 열한 번째 문까지 열림. 이제 하나만...', '', '', 'radio'],
    ['', '하늘에서 쿵, 소리가 났다. 고래가 몸을 떨었다. 바닷물 한 줄기가 떨어져 마지막 문을 때렸다.', 'shake'],
    ['ratchet', '문이 부서졌어! 손잡이가 떨어졌어! 이대로면 물이 거리로 가!', 'dark'],
    ['warden', '고래에게 조금만 더 참아 달라고 부탁할 수 있습니까?', 'light'],
    ['lumi', '안 돼요!'],
    ['', '루미가 그렇게 크게 소리치는 것을 다들 처음 들었다.'],
    ['lumi', '숨을 내쉬면 고래가 죽어요. 그런데 더 참으면 더 아파요. 미안해요. 말하지 말라고 해서, 혼자 알고 있었어요.'],
    ['', '아무도 말하지 않았다. 하늘의 바다만 조용히 출렁였다.'],
    ['haru', '그럼 더 기다리게 하지 말자. 기다리는 거, 진짜 힘들어.'],
    ['', '워든이 붉은 소매를 걷고 부서진 문에 손을 댔다. 엠버가 그 옆에 섰다. 볼트가, 아이언이, 0번이, 모두가 섰다.'],
    ['warden', '평생 문을 잠갔더니 손힘은 좋습니다. 셋에 밉니다.'],
    ['', '맨손으로 민 마지막 문이 열렸다.', 'light'],
  ]],
  ['summit', '숨비소리', [
    ['', '모두가 산 위에서 하늘을 올려다보았다.'],
    ['sumbi', '이제 됐어. 내쉬어.'],
    ['', '호오이.', 'breath'],
    ['', '백 년 동안 참은 숨이 비가 되어 내렸다. 물은 길을 잃지 않고 물길마다 찾아 들어갔다.', 'light', 'rain'],
    ['', '하늘이 텅 비자 고래가 천천히 바다로 내려왔다.', '', 'whale'],
    ['', '쿵.'],
    ['', '...쿵.'],
    ['', '다음 소리는 나지 않았다.', 'dark'],
    ['', '숨비가 고래의 눈 옆에 기대앉았다. 아무 말도 하지 않았다.'],
    ['', '그때 물 밑에서 소리가 났다. 똑, 똑, 똑.', 'knock'],
    ['', '작은 고래 한 마리가 배 밑에서 떠올랐다. 머리로 엄마의 배를 두드리고 있었다. 똑, 똑, 똑.', 'light'],
    ['chime', '너였구나. 그동안 우리한테 도와 달라고 한 거였어.'],
    ['dawn', '숨비야. 정말 몰랐어? 백 년이 지난 거.'],
    ['sumbi', '거짓말이야. 다 셌어. 삼만 육천오백 일.'],
    ['dawn', '나갈 수 있었잖아. 왜 안 나왔어.'],
    ['sumbi', '내가 나가면 얘가 혼자 참아야 하잖아.'],
    ['', '새끼 고래가 한 번 더 두드렸다. 똑, 똑, 똑.', 'knock'],
    ['', '한참 뒤, 아주 작은 소리가 났다.'],
    ['', '쿵.', 'shake'],
    ['lumi', '뛰어요! 느리지만 뛰어요! 자는 거예요. 아주 깊이 자는 거예요!'],
    ['', '고래는 살았다. 하지만 다시 헤엄치지는 못했다. 바다 한가운데에 잠든 섬이 되었다.', '', 'asleep'],
    ['keel', '40년을 업어 줬으니, 이제 우리가 지키지.'],
    ['', '숨비가 백 년 만에 숨을 들이쉬었다. 그리고 소리 내어 울었다.', 'breath'],
    ['tally', '고래는 물을 왜 다 마신 거야?'],
    ['sumbi', '욕심나서 마신 게 아니야. 숨긴 거야. 밑에서 올라오는 것한테서.'],
    ['', '비가 그친 땅에서 하얀 김이 올랐다. 땅이 따뜻했다. 조금씩, 더 따뜻해지고 있었다.', 'shake'],
  ]],
];

// ---- 예고 영상 65초. K는 season.js가 넘겨 주는 그리는 도구. 숨비의 스킬, 소총, 마무리는 게임 안에서 찍은 소리 없는 필름(art/season4-film.webm: 스킬 1.6, 1.6, 2.2초, 소총 4초, 마무리 5.6초) ----
// 아래 draw와 score의 시각은 필름을 뺀 50초 기준이다. warp가 필름 자리에서는 100대(스킬과 소총)와 200대(마무리)를 돌려준다
const CUTS = [[19, 28.4, 0], [56, 61.6, 9.4]], warp = t => t < 19 ? t : t < 28.4 ? t + 81 : t < 56 ? t - 9.4 : t < 61.6 ? t + 144 : t - 15, late = t => t < 19 ? t : t < 46.6 ? t + 9.4 : t + 15;
function draw(x, t, K) {
  const { fill, bg, night, glow, man, say, bits, embers, jolt, flash, shade, low, pics, cl, S, OUT, H1, CAST, W, HH, FONT } = K, M = '150,255,214', O = '255,150,70';
  const fade = (a, b) => fill(INK, S(t, a, b)), big = (s, a, o) => say(s, 600, 54, { in: a, w: 900, ...o });
  const deep = k => { x.globalCompositeOperation = 'multiply'; fill(`rgb(${255 - 165 * k | 0},${255 - 70 * k | 0},${255 - 95 * k | 0})`); x.globalCompositeOperation = 'source-over'; }; // 앞 시즌의 맵 그림을 물빛에 담근다
  const sea = (a, h = 150) => { // 머리 위에 뒤집힌 물낯: 아래쪽 가장자리가 일렁인다
    x.save(); x.globalAlpha = a; for (let k = 0; k < 3; k++) { const Y = i => h * (.55 + k * .24) + Math.sin(i * .009 * (1 + k * .4) + t * (1.1 + k * .4)) * 14 + Math.sin(i * .023 - t * 1.7 + k) * 7; const g = x.createLinearGradient(0, -20, 0, h * 1.2); g.addColorStop(0, 'rgba(3,46,40,.95)'); g.addColorStop(1, `rgba(40,150,128,${.5 - k * .12})`); x.fillStyle = g; x.beginPath(); x.moveTo(-40, -60); for (let i = -40; i <= W + 40; i += 20) x.lineTo(i, Y(i)); x.lineTo(W + 40, -60); x.fill(); x.strokeStyle = `rgba(214,255,240,${.75 - k * .2})`; x.lineWidth = 2.5 - k * .6; x.beginPath(); for (let i = -40; i <= W + 40; i += 20) x.lineTo(i, Y(i)); x.stroke(); } x.restore(); };
  const rays = (a, cx = 640) => { x.save(); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const u = cx + (i - 3) * 170 + Math.sin(t * .5 + i * 2) * 40, g = x.createLinearGradient(0, 0, 0, HH); g.addColorStop(0, `rgba(${M},${a * (.1 + .09 * H1(i))})`); g.addColorStop(1, `rgba(${M},0)`); x.fillStyle = g; x.beginPath(); x.moveTo(u - 26, -10); x.lineTo(u + 26, -10); x.lineTo(u + (u - cx) * .5 + 120, HH); x.lineTo(u + (u - cx) * .5 - 90, HH); x.fill(); } x.restore(); };
  const bubbles = (a, n = 40) => bits(n, (i, p, q, r) => { const u = (t * (.09 + r * .13) + q) % 1, R = 2 + r * r * 9; x.globalAlpha = a * Math.sin(u * Math.PI) * (.35 + r * .5); x.strokeStyle = '#e8fff6'; x.lineWidth = 1.6; x.beginPath(); x.arc(p * W + Math.sin(t * 1.6 + i) * 14, HH - u * HH * 1.05, R, 0, 7); x.stroke(); x.globalAlpha = 1; });
  const rain = (a, slow = 1) => { x.save(); x.strokeStyle = `rgba(226,255,246,${.55 * a})`; x.lineWidth = 2; x.beginPath(); bits(150, (i, p, q, r) => { const y = ((t * (.55 + r * .5) * slow + q) % 1) * 840 - 60, X = p * 1400 - 40; x.moveTo(X, y); x.lineTo(X - 4, y + 26 + r * 26); }); x.stroke(); x.restore(); };
  const buoy = (px, py, r) => { x.save(); x.translate(px, py); const g = x.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r * 1.05); g.addColorStop(0, '#ffc08a'); g.addColorStop(.45, '#ff7a1f'); g.addColorStop(1, '#a63f08'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.strokeStyle = 'rgba(246,234,206,.85)'; x.lineWidth = Math.max(1.2, r * .05); for (const k of [-.62, 0, .62]) { x.beginPath(); x.ellipse(0, 0, Math.abs(k) * r + .1, r, 0, 0, 7); x.stroke(); x.beginPath(); x.ellipse(0, k * r, r * Math.sqrt(1 - k * k), r * .16, 0, 0, 7); x.stroke(); } x.restore(); };

  if (t >= 200) { // 마무리 「심해왕의 행성」
    if (!K.film()) { bg('whale', 1.3 + (t - 200) * .05, .4, .5); deep(.5); sea(1, 260); bubbles(.8); } fill(INK, 1 - S(t, 200, 200.3)); fade(205.35, 205.6);
  } else if (t >= 105.4) { // 소총 「심해왕의 삼지창」이 0에서 5까지 깨어난다
    const on = K.film(); if (!on) { bg('heart', 1.3, .5, .4); night(.6); } bubbles(.4, 20); shade(); say('심해왕의 삼지창', 588, 58, { in: 105.7, w: 900, col: ICE }); say('처치할 때마다, 행성이 깨어난다', 650, 30, { in: 106.3, w: 700 }); fade(109.15, 109.4);
  } else if (t >= 100) { // 숨비의 스킬 셋
    const [a, name, txt] = t < 101.6 ? [100, '테왁', '숨어도 부표가 떠오른다'] : t < 103.2 ? [101.6, '깊은 수압', '발밑이 바다 밑이 된다'] : [103.2, '만조', '하늘의 바다가 내려앉는다'];
    if (!K.film()) { bg('heart', 1.2, .5, .4); man('sumbi', 890, 800, 800, { a: 1 }); } shade(); flash(a, .2, '#d8fff0', .5); say(name, 590, 56, { in: a + .05, x: 84, al: 'left', w: 900, col: ICE }); say(txt, 650, 30, { in: a + .2, x: 86, al: 'left', w: 700 });
  } else if (t < 5) { // 어두운 물속, 멀리 떠 있는 주황색 점 하나
    fill('#04201c'); rays(.9 * S(t, .4, 2)); const u = OUT(t, .3, 4.6), y = 250 - u * 26 + Math.sin(t * 1.3) * 7; bubbles(.6); x.strokeStyle = 'rgba(246,234,206,.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(640, y + 30); x.quadraticCurveTo(620 + Math.sin(t) * 16, 500, 646, 760); x.stroke(); glow(640, y, 210, O, .4); buoy(640, y, 30 + u * 10); sea(1, 130); shade(); fill(INK, 1 - S(t, 0, 1.2)); low('숨 한 번 참고 올게.', 1.1, 4.8); fade(4.7, 5);
  } else if (t < 9.6) { // 바다가 하늘로 올라간 항구
    const u = t - 5; jolt(5, 9, .7); bg('dry', 1.22 - u * .035, .5, .35); embers(.5, M); shade(); flash(5, .4, '#d8fff0', .8); low('그날, 바다가 하늘로 올라갔다.', 5.4, 9.4); fade(9.3, 9.6);
  } else if (t < 14) { // 섬이 눈을 뜬다
    const u = t - 9.6; bg('whale', 1.06 + u * .055, .5, .5); jolt(11.4, 10, 1); glow(640, 360, 620, M, .28 * S(t, 11.4, 12)); sea(.55, 90); shade(); say('섬인 줄 알았던 것이', 610, 40, { in: 9.9, out: 11.5 }); say('눈을 떴다', 600, 60, { in: 11.7, out: 13.8, w: 900 }); fade(13.7, 14);
  } else if (t < 19) { // 숨비
    const u = t - 14, on = OUT(t, 15.2, .8); bg('heart', 1.25 - u * .012, .5, .45); night(.55 * (1 - on)); rays(.8); bubbles(.7, 26); glow(890, 330, 460, M, .34 * on); man('sumbi', 890, 800 - (1 - on) * 700 + Math.sin(t * 1.6) * 5, 800, { a: cl(on * 2) }); if (t > 15.2 && t < 16.4) bits(26, (i, p, q, r) => { const k = t - 15.2; x.globalAlpha = (1 - k / 1.2) * .8; x.strokeStyle = '#e8fff6'; x.lineWidth = 2; x.beginPath(); x.arc(890 + (p - .5) * 340, 700 - k * (200 + r * 500), 3 + r * 12, 0, 7); x.stroke(); x.globalAlpha = 1; });
    say('“그래? 숨 한 번이었는데.”', 300, 50, { in: 15.9, x: 84, al: 'left', w: 900 }); say('백 년 동안 숨을 참은 잠수부, 숨비', 368, 29, { in: 16.7, x: 86, al: 'left', w: 700, col: ORANGE }); fade(18.7, 19);
  } else if (t < 26) { // 닻을 던지고, 거꾸로 보고, 마른 물길에 서고, 종을 울린다
    const k = Math.min(3, Math.floor((t - 19) / 1.75)), a = 19 + k * 1.75, u = t - a, [scene, who, side, txt] = [['dry', 'keel', 1, '닻을 하늘로 던지고'], ['whale', 'nacre', 0, '바다를 거꾸로 올려다보고'], ['garden', 'mist', 1, '마른 물길을 열고'], ['heart', 'chime', 0, '고래에게 종을 울린다']][k];
    if (k) jolt(a, 9, .4); bg(scene, 1.2 - u * .04, side ? .2 : .8, .4); deep(k === 2 ? .9 : .15); sea(k < 3 ? .8 : 0, 110); bubbles(.45, 24); const s = OUT(t, a + .05, .45); man(who, (side ? 940 : 340) + (side ? 1 : -1) * ((1 - s) * 520 - u * 12), 980, 930, { a: cl(s * 2) });
    if (k === 0) { const v = OUT(t, a + .2, .9); x.strokeStyle = '#d8c79a'; x.lineWidth = 7; x.setLineDash([16, 7]); x.beginPath(); x.moveTo(900, 560); x.quadraticCurveTo(700, 420, 900 - 480 * v, 560 - 520 * v); x.stroke(); x.setLineDash([]); }
    if (k === 2) { x.strokeStyle = `rgba(${M},.85)`; x.lineWidth = 5; for (let i = 0; i < 4; i++) { x.beginPath(); for (let j = 0; j <= 30 * OUT(t, a + .25, 1.1); j++) x.lineTo(-20 + j * 26, 560 + i * 26 + Math.sin(j * .5 + t * 5 + i) * 8); x.stroke(); } }
    if (k === 3) for (const b of [.35, .75, 1.15]) { const v = t - a - b; if (v > 0 && v < .9) { x.globalAlpha = 1 - v / .9; x.strokeStyle = LIME; x.lineWidth = 4; x.beginPath(); x.arc(380, 400, 40 + v * 560, 0, 7); x.stroke(); x.globalAlpha = 1; } }
    shade(); big(txt, a + .1); flash(a, .2, '#d8fff0', .6);
  } else if (t < 33.4) { // 스물네 시간: 시계가 줄어들고, 3시간을 남기고 문이 부서지고, 모두가 손으로 민다
    const broke = t >= 30.2, left = broke ? 3 * 3600 - (t - 30.2) * 40 : 86400 - (86400 - 10800) * S(t, 26.5, 30.1), p = v => String(Math.floor(v)).padStart(2, '0'); jolt(26, 6, .3); jolt(30.2, 16, .9);
    bg(broke ? 'heart' : 'dry', 1.24 - (t - 26) * .012, .5, .4); deep(.35); sea(.9, 120 + (broke ? 60 : (t - 26) * 14)); rain(broke ? .9 : .15 + (t - 26) * .1); bubbles(.35, 20); night(broke ? .3 : .15);
    x.font = `900 ${broke ? 96 : 132}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = INK; x.shadowBlur = 26; x.fillStyle = broke ? '#ff8a5c' : '#f4fffb'; x.fillText(`${p(left / 3600)}:${p(left / 60 % 60)}:${p(left % 60)}`, W / 2, broke ? 130 : 330); x.shadowBlur = 0;
    if (broke) ['iron', 'warden', 'ember', 'bolt', 'gard', 'ratchet', 'kiln'].forEach((id, i) => { const a = OUT(t, 30.9 + i * .13, .35); man(id, 160 + i * 160, 860 + (1 - a) * 60, 620, { a, col: '#04211c', k: .45 }); });
    shade(); say('고래가 숨을 참을 수 있는 시간', 610, 40, { in: 26.3, out: 28 }); say('그 안에 바다가 돌아갈 길을 만든다', 610, 40, { in: 28.2, out: 30.1 }); say('마지막 문이 부서졌다', 610, 50, { in: 30.3, out: 31.6, w: 900, col: '#ff8a5c' }); say('그러면, 손으로 연다', 610, 54, { in: 31.7, w: 900, col: ICE }); flash(30.2, .3, '#fff', .7); fade(33.1, 33.4);
  } else if (t < 39.4) { // 들이쉬고, 참고, 내쉰다: 화면이 숨처럼 부풀었다가 가라앉는다
    const k = Math.min(2, Math.floor((t - 33.4) / 2)), a = 33.4 + k * 2, u = t - a, z = k === 0 ? 1.08 + .16 * S(t, a, a + 2) : k === 1 ? 1.24 : 1.24 - .2 * OUT(t, a, 1.6); bg(['cross', 'park', 'summit'][k], z, .5, .5); deep(1); rays(.8); sea(1, k === 2 ? 170 + 260 * OUT(t, a + .1, 1.7) : 150 + 14 * k); if (k === 1) fill(INK, .45 + .2 * Math.sin(u * 5)); bubbles(.8);
    if (k === 2) flash(a, .4, '#e8fff6', .8); x.globalAlpha = S(t, a, a + .2) * (1 - S(t, a + 1.8, a + 2)); x.font = `900 ${150 + (k === 0 ? u * 22 : k === 1 ? 44 : 44 - u * 10)}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = INK; x.shadowBlur = 30; x.fillStyle = k === 2 ? ICE : '#f4fffb'; x.fillText(['들이쉬고', '참고', '내쉰다'][k], W / 2, 380); x.shadowBlur = 0; x.globalAlpha = 1;
  } else if (t < 45.2) { // 고래의 심장 앞에 모두 모인다
    const u = t - 39.4, on = S(t, 42.6, 45), n = CAST.length, beat = Math.max(0, ...[40.2, 42.6, 43.6, 44.2].map(a => t < a ? 0 : 1 - (t - a) / .7)); bg('heart', 1.3 - u * .02 + beat * .012, .5, .4); night(.5 * (1 - on)); glow(640, 320, 560, M, .16 + on * .6 + beat * .25);
    CAST.forEach((id, i) => { const row = i % 2, a = OUT(u, .3 + i * .05, .35); man(id, 30 + i * (1220 / (n - 1)), 790 + row * 40 + (1 - a) * 40, 430 + row * 30, { a, col: '#03211c', k: .74 - on * .3 }); }); bubbles(.6 + on * .4, 46);
    say('백 년 동안 참은 숨을', 120, 42, { in: 40.2, out: 42.4 }); say('이제, 함께 내쉰다', 120, 50, { in: 42.6, w: 900 }); fill('#e8fff6', S(t, 44.5, 45.1)); fade(45.05, 45.2);
  } else if (t < 46.6) { // 숨비소리
    const k = t - 45.35; fill(INK); if (k > 0) for (let i = 0; i < 3; i++) { const v = k - i * .16; if (v > 0) { x.globalAlpha = cl(1 - v / 1) * .9; x.strokeStyle = ICE; x.lineWidth = 3; x.beginPath(); x.ellipse(W / 2, HH / 2, 20 + v * 620, (20 + v * 620) * .34, 0, 0, 7); x.stroke(); x.globalAlpha = 1; } }
  } else { // 제목
    jolt(46.6, 12, .6); bg('key', 1.1 - OUT(t, 46.6, 3.4) * .1, 1, .3); rain(.8); embers(.8, M); const g = x.createLinearGradient(0, 0, 760, 0); g.addColorStop(0, 'rgba(2,13,11,.88)'); g.addColorStop(1, 'rgba(2,13,11,0)'); x.fillStyle = g; x.fillRect(0, 0, W, HH); flash(46.6, .6, '#e8fff6');
    say('CORELOCK', 270, 92, { in: 46.8, x: 70, al: 'left', w: 900 }); say('시즌 4  가라앉은 하늘', 362, 46, { in: 47.2, x: 74, al: 'left', col: ICE }); say('백 년 만에 내쉬는 숨', 424, 26, { in: 47.8, x: 76, al: 'left', w: 600 }); fade(49.7, 50);
  }
}
const n = k => 440 * 2 ** ((k - 69) / 12);
function score(put) { // 숨처럼 느리게 부풀었다 가라앉는 낮은 화음, 그 위로 물방울 같은 높은 소리
  const at = (t, ...a) => put(late(t), ...a); // 50초 기준의 때를 진짜 때로
  put(19, 'pad', 5.6, .07, n(39), n(46), n(55)); [19, 20.6, 22.2].forEach((t, i) => { put(t, 'boom', .7); put(t + .1, 'pluck', .2, n([75, 79, 82][i])); put(t + .4, 'drum', .5); put(t + .8, 'drum', .5); put(t + 1.2, 'drum', .6); }); put(22.4, 'wind', 2, .24, 900); // 스킬 셋
  put(24.4, 'heart', .9); put(24.4, 'pad', 4.2, .09, n(44), n(51), n(60)); for (let i = 1; i < 6; i++) { put(24.65 + i * .6, 'boom', .3 + i * .12); [0, 7, 12].forEach((k, j) => put(24.65 + i * .6 + j * .07, 'pluck', .16, n(67 + i * 2 + k))); } // 소총이 한 단계씩 깨어난다
  put(56, 'heart', .6); put(56.4, 'fall', 1.2); put(56.4, 'pad', 4.2, .1, n(36), n(43), n(51), n(55)); put(56.9, 'rise', .8, .3); [57.7, 57.95, 58.2].forEach((t, i) => { put(t, 'boom', .8 + i * .15); put(t, 'knock', .8); }); put(58.4, 'wind', 1.7, .42, 1400); put(58.4, 'boom', .6); put(59.2, 'heart', .9); put(60, 'rise', .55, .5); put(60.55, 'boom', 1.2); put(60.55, 'wind', 1, .42, 3000); put(60.55, 'pad', 1.4, .12, n(44), n(56), n(60), n(63)); [80, 84, 87, 92].forEach((k, i) => put(60.65 + i * .18, 'pluck', .18, n(k))); // 마무리: 행성이 내려오고, 가시 셋이 꽂히고, 바다가 쏟아지고, 거꾸로 빨려 올라가 구슬이 된다
  const drip = (t, step, ...ks) => ks.forEach((k, i) => k && at(t + i * step, 'pluck', .15, n(k)));
  at(0, 'pad', 5.4, .06, n(39), n(46), n(51)); at(.3, 'wind', 4.5, .06, 420); drip(1.1, .46, 82, 0, 87, 0, 84, 0, 79);
  at(4.6, 'rise', .4, .2); at(5, 'boom', .8); at(5, 'pad', 4.7, .08, n(44), n(51), n(60)); at(5.2, 'wind', 4, .22, 900); drip(5.6, .4, 75, 80, 84, 87, 0, 84, 80, 0, 82);
  at(9.6, 'pad', 4.4, .06, n(36), n(43), n(51)); for (const t of [9.9, 11.4, 12.9]) at(t, 'heart', .8); at(10.7, 'rise', .7, .22); at(11.4, 'boom', .8); at(11.4, 'pad', 2.6, .1, n(32), n(44), n(48), n(55));
  at(14, 'wind', 1.3, .16, 700); at(15.2, 'boom', .6); at(15.2, 'pad', 3.8, .09, n(39), n(51), n(55), n(58)); drip(15.6, .34, 79, 82, 87, 91, 89, 87, 0, 82, 87);
  for (let i = 0; i < 28; i++) { at(19 + i / 4, i % 4 ? 'tick' : 'drum', i % 4 ? .05 : .8, 300 + i % 3 * 120); at(19 + i / 4, 'pluck', .1, n([63, 70, 75, 79, 82, 79, 75, 70][i % 8] + (i > 13 ? 2 : 0))); } at(19, 'pad', 3.6, .08, n(44), n(51), n(56)); at(22.5, 'pad', 3.6, .09, n(46), n(53), n(58)); for (const t of [24.6, 25, 25.4]) at(t, 'knock', .7); at(25.2, 'rise', .8, .25);
  at(26, 'boom', .6); at(26, 'pad', 4.2, .06, n(41), n(48), n(53)); for (let i = 0; i < 12; i++) at(26.5 + i * .3, 'tick', .1 + i * .015, 900); at(29.4, 'rise', .75, .3); at(30.2, 'boom', 1); at(30.2, 'pad', 3.2, .1, n(43), n(50), n(55), n(59)); for (let i = 0; i < 9; i++) at(30.2 + i / 3, 'drum', i % 3 ? .3 : .8);
  at(33.4, 'pad', 2.1, .1, n(44), n(51), n(56), n(60)); at(33.4, 'rise', 1.9, .35); at(35.4, 'heart', .9); at(36.4, 'heart', .7); at(37.4, 'boom', 1); at(37.4, 'wind', 2, .4, 1500); at(37.4, 'pad', 2.4, .1, n(39), n(51), n(58), n(63)); at(37.5, 'fall', .5);
  at(39.5, 'pad', 3.4, .08, n(36), n(48), n(55), n(58)); for (const t of [40.2, 42.6, 43.6, 44.2]) at(t, 'heart', .8); drip(40, .3, 75, 79, 82, 0, 84, 82, 79); at(42.6, 'pad', 2.7, .12, n(44), n(56), n(60), n(63)); drip(42.6, .28, 68, 72, 75, 80, 84, 87, 92, 96); at(43.2, 'rise', 1.8, .5);
  at(45.35, 'wind', 1.1, .3, 3200); for (const [t, k] of [[45.35, 91], [45.55, 94], [45.8, 99]]) at(t, 'pluck', .26, n(k)); at(46.6, 'boom', 1.1); at(46.6, 'pad', 3.3, .11, n(39), n(51), n(55), n(58), n(63)); at(46.7, 'wind', 3, .2, 1300); drip(47.2, .26, 87, 91, 94);
}
// 로비 음악 72초: 한 마디 4초, 열여덟 마디. 숨을 들이쉬듯 부푸는 화음(두 마디에 한 번 숨소리)에 물방울 가락
const LOOP = 72, BARS = [[39, 55, 58], [44, 55, 60], [41, 56, 60], [46, 56, 62], [39, 55, 58], [48, 55, 63], [44, 56, 60], [46, 53, 62], [36, 55, 60], [44, 56, 63], [39, 58, 63], [46, 58, 62], [41, 56, 60], [44, 55, 60], [43, 53, 58], [36, 55, 63], [44, 56, 60], [46, 53, 58]];
const DROPS = [[0, 1, 2, 4, 5], [0, 2, 3, 5, 6], [1, 2, 4, 6, 7]], AIR = [[0, 82], [3, 79], [4, 75], [7, 77], [8, 79], [12, 72], [16, 75], [19, 77], [20, 79], [22, 82], [24, 84], [28, 82]]; // [박(0.5초), 음] 네 마디 가락
function lay(I) {
  BARS.forEach((c, i) => { const t = i * 4; I.pad(t, 5.4, .055, ...c.map(n), n(c[0] - 12)); if (i % 2 === 0) { I.wind(t + .4, 3, .03, 700); I.heart(t, .2); }
    for (const [j, k] of DROPS[i % 3].entries()) I.pluck(t + k * .5, .075, n([c[1] + 12, c[2] + 12, c[1] + 24, c[0] + 36, c[2] + 24][j])); if (i > 5 && i < 16) for (const k of [1, 3, 5, 7]) I.tick(t + k * .5, .008, 1500); });
  for (const s of [16, 32, 48]) for (const [b, k] of AIR) I.pluck(s + b * .5, s === 32 ? .19 : .14, n(k));
}
window.seasonNext = {
  n: '시즌 4', name: '가라앉은 하늘', end: '2027-01-19', key: 'season4', own: 'art/season4-', pics: ['key', 'dry', 'whale', 'heart', 'rain', 'asleep', 'sumbi', 'dawn'], names: { dawn: '0번' }, ink: INK, last: '시즌 4 끝. 고래는 물을 누구에게서 숨겼을까요?',
  about: '시계 도시가 바다에 내려앉은 다음 날, 바다가 하늘로 올라가 버렸습니다. 고개를 들면 파도와 고래 그림자가 보입니다. 그 바다 한가운데 주황색 부표 하나가 떠 있습니다. 백 년 전 숨 한 번 참고 오겠다던 사람의 부표입니다.',
  map: { depot: '산으로 옮길 짐을 싸는 곳', cross: '하늘에서 물결 빛이 비치는 거리', garden: '물길이 지나갈 자리를 비워 둔 곳', harbor: '물이 이사 간 항구', mill: '고래에게 닿을 밧줄을 꼬는 곳', park: '백 년 만에 숨비가 웃은 곳', summit: '숨비소리를 다 함께 들은 곳', tower: '종소리에 물결이 이는 곳', market: '시계 대신 물결이 시간을 재는 시장', isle: '고래가 등에 업어 준 섬', yard: '고래 구름을 보며 응원하던 운동장' },
  says, eps, scenes: ['key', 'dry', 'whale', 'heart', 'sumbi', 'summit', 'garden', 'cross', 'park'], cast: Object.keys(says).filter(k => !['zero', 'haru', 'sumbi', 'ordo', 'simji', 'dan', 'geumeum', 'kael', 'justia', 'tempo', 'ieum', 'volto', 'peony', 'tundra', 'lumen', 'mint', 'vega', 'rivet', 'morrow', 'echo', 'palette', 'rift', 'solene', 'nix', 'vanta', 'ciel', 'anchor', 'haven', 'hanul', 'corvin'].includes(k)), draw, score, lay, LOOP, len: 65, film: 'art/season4-film.webm', cuts: CUTS, warp,
};
}
