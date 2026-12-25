// 시즌 4 「가라앉은 하늘」: 글, 예고 영상, 음악. 보여 주는 화면은 season.js가 맡는다(이 파일이 먼저 불려야 한다). 그림은 art/season4-*.webp(tools/season4_art.py)
{
const ICE = '#a8ffe0', LIME = '#c8ff9a', ORANGE = '#ff9a4a', INK = '#020d0b';
const says = {
  bolt: '하늘까지 뛰어오르면 수영을 해야 하나? 해 보면 알겠지.', spark: '물속에서 번개를 쓰면 안 된대. 하늘이 물이면 어떡하지?', iron: '물이 쏟아지면 내가 문을 막는다. 모두 올라갈 때까지.', blink: '숨 참기 기록은 4분. 저 사람 앞에서는 말 안 할래.',
  sona: '들려요. 아주 느린 심장 소리예요. 1분에 한 번.', arc: '바닷속에도 불꽃이 있더라. 스스로 빛나는 물고기들 말이야.', veil: '이번에는 문이 아니라 입이네. 그래도 내가 먼저 들어갈게.', scout: '새 신호는 사람 것이 아니야. 너무 커서 지도에 안 들어가.',
  haze: '연기가 하늘에 닿으면 거품이 돼. 예쁘더라.', mist: '물이 돌아오고 싶어 해요. 저는 알 수 있어요.', frost: '얼음 밑에서 오래 버티는 법은 하나다. 서두르지 않는 것.', grav: '바다가 위로 떨어졌습니다. 제가 한 일은 아닙니다.',
  gard: '벽을 쌓을 시간은 있어요. 물보다 빨리 쌓으면 돼요.', warden: '숨을 내쉬지 말라고 부탁하는 일이 이렇게 미안할 줄은 몰랐습니다.', hawk: '저 위에서 뭔가 우리를 보고 있다. 눈 하나가 배만 하다.', lumi: '숨을 너무 오래 참으면 다쳐요. 고래도 마찬가지예요.',
  ember: '백 년이나 참았으면 이제 쉬게 해 줘야죠.', fuse: '고래 배 속에서는 절대 안 터뜨릴게. 진짜로!', howser: '바다가 하늘에 있으니 포를 어디로 겨눠야 할지 모르겠군.', mirror: '하늘이 물이라 위를 봐도 내가 비쳐.',
  pleat: '종이배를 접었어. 이번에는 날려야 바다에 뜨네.', tally: '고래가 마신 물이 얼마인지 적어 뒀어. 다 돌려받을 거야.', nacre: '잠망경을 거꾸로 들었더니 딱 맞아. 드디어 쓸모가 있네.', kiln: '숨도 그릇과 같아요. 너무 오래 채워 두면 금이 갑니다.',
  spindle: '저 사람 밧줄 매듭 봤어? 백 년이 지나도 안 풀렸어.', ratchet: '마른 바닥에 배가 줄줄이 누워 있어. 고칠 게 산더미야!', chime: '우리 배 밑에서 난 소리가 이거였어요. 똑, 똑, 똑.', ink: '하늘에 고래를 그리려고 했는데 진짜가 지나갔어.',
  keel: '닻을 위로 던졌더니 걸리더군. 40년 만에 처음이야.', moth: '등불을 끄면 더 잘 보여요. 바다가 스스로 빛나거든요.', zero: '숨 한 번 참고 온다더니, 진짜로 한 번이었네.', haru: '물이 하늘로 이사 갔어! 이번에는 내가 안 그랬어.', sumbi: '물속에서는 서두르는 사람이 먼저 진다. 천천히 와.', ferro: '바닷물은 쇠를 갉아먹지. 이번에는 내가 먼저 삼킨다.', ordo: '바다가 하늘로 물러났다. 왕좌는 물러나지 않는다.',
};
const eps = [
  ['harbor', '물이 이사 간 날', [
    ['', '시계 도시가 바다에 내려앉은 다음 날, 바다가 넘쳤다. 옆으로가 아니라 위로.', 'shake'],
    ['howser', '비상이다! 물이 하늘로 올라간다!'],
    ['', '파도가 하늘에 붙었다. 항구에는 배와 불가사리만 남았다. 고개를 들면 바다의 밑바닥이 보였다.', '', 'dry'],
    ['haru', '나 아니야! 이번에는 진짜 나 아니야!'],
    ['keel', '닻을 위로 던져야 하는 날이 올 줄이야.'],
    ['ratchet', '배가 전부 바닥에 누웠어. 이거 다 고치려면 한 달은 걸리겠는데?'],
    ['chime', '잠깐만요. 조용히 해 보세요.'],
    ['', '하늘에서 소리가 났다. 똑, 똑, 똑.', 'knock'],
    ['chime', '배 밑에서 나던 소리예요. 이제 배 밑이 저 위니까요.'],
    ['nacre', '잠망경을 거꾸로 들었어. 저 위에 주황색 점이 하나 있어.'],
    ['dawn', '주황색?'],
    ['', '0번의 얼굴이 하얘졌다.'],
  ]],
  ['summit', '여섯 개만 만들었는데', [
    ['frost', '바다 밑의 코어를 만든 사람을 아는군.'],
    ['dawn', '아무도 안 만들었어. 나는 여섯 개만 만들었는데, 처음부터 하나가 더 뛰고 있었어. 아주 큰 심장처럼.'],
    ['mist', '심장이요?'],
    ['dawn', '백 년 전 어느 날 도시의 물길이 말랐어. 누가 물을 다 마신 것처럼. 내 친구가 찾으러 간다고 했지.'],
    ['haru', '숨비 언니! 나한테 조개껍데기 줬어.'],
    ['dawn', '바다에서 제일 오래 숨을 참는 사람이었어. 숨 한 번 참고 올게, 그러고는 안 왔어.'],
    ['blink', '백 년 동안 숨을 한 번?'],
    ['dawn', '걔가 한 번이라고 했으면 한 번이야.'],
    ['', '하늘에 뜬 주황색 점이 천천히 흔들렸다. 바다에 사람이 있을 때만 띄우는 부표, 테왁이었다.'],
  ]],
  ['whale', '섬이 숨을 쉰다', [
    ['', '먼 바다 지부가 있던 섬에 다시 돌아왔다. 섬이 어제보다 높아져 있었다.'],
    ['keel', '40년 동안 이 섬에 배를 댔어. 섬이 움직이는 건 처음 보는군.'],
    ['sona', '심장 소리가 나요. 바닥에서요. 1분에 한 번.'],
    ['ink', '이 바위에 그림이 있는데? 아니다. 이거 바위가 아니라 피부야.'],
    ['hawk', '물러서. 눈이다.'],
    ['', '섬 끝의 절벽이 천천히 열렸다. 집보다 큰 눈이 하나, 민트빛으로 빛났다.', 'light'],
    ['spindle', '우리 지부, 고래 등에 지은 거였어?'],
    ['nacre', '지부 코어는 만든 게 아니었어. 이 고래의 심장이야.'],
    ['chime', '노크한 사람은요? 저 안에 있어요?'],
    ['', '고래가 입을 아주 조금 벌렸다. 들어오라는 것처럼.'],
    ['veil', '이번에는 문이 아니라 입이네. 내가 먼저 갈게.'],
  ]],
  ['heart', '숨 한 번', [
    ['', '고래 안은 성당처럼 높고 조용했다. 하얀 뼈가 기둥처럼 서 있고, 그 끝에서 커다란 심장이 천천히 뛰었다.'],
    ['', '심장 앞 물 위에 주황색 테왁이 떠 있었다. 밧줄 끝을 한 사람이 쥐고 있었다.'],
    ['sumbi', '손님이 많네.'],
    ['dawn', '숨비야.'],
    ['sumbi', '새벽. 너 하나도 안 늙었다. 나 얼마나 있었어?'],
    ['dawn', '백 년.'],
    ['sumbi', '그래? 숨 한 번이었는데.'],
    ['lumi', '어떻게 백 년이나 숨을 참았어요?'],
    ['sumbi', '얘랑 같이 참았어. 얘가 참으면 안에 있는 나도 시간이 천천히 가거든. 가끔 너희 배를 두드렸는데, 아무도 안 나오더라.'],
    ['mist', '고래는 왜 숨을 참고 있어요?'],
    ['sumbi', '물을 다 마셨으니까. 내쉬면 전부 쏟아져. 도시도, 항구도 다 잠기지.', '', 'heart'],
    ['', '심장이 한 번 뛰었다. 아까보다 조금 느렸다.', 'dark'],
    ['sumbi', '근데 이제 한계야. 얘도, 나도.'],
  ]],
  ['garden', '참는 쪽, 내쉬는 쪽', [
    ['ember', '지금 내쉬게 해야 해요. 저러다 고래가 죽어요.'],
    ['warden', '지금 내쉬면 거리에 있는 사람들이 잠깁니다. 조금만 더 참아 달라고 해야 합니다.'],
    ['lumi', '둘 다 맞아서 큰일이에요.'],
    ['', '싸움의 뜻이 또 한 번 달라졌다. 여는 쪽은 고래의 숨을 틔우려 했고, 잠그는 쪽은 모두가 높은 곳에 오를 때까지 숨을 지키려 했다.'],
    ['gard', '벽을 쌓을 시간이 필요해요. 물길을 만들어 두면 덜 다쳐요.'],
    ['kiln', '빈 그릇을 준비해 두는 거군요. 도시에는 마른 물길이 아주 많지요.'],
    ['mist', '맞아요! 하루네 도시의 물길요. 백 년 동안 비어 있었잖아요.'],
    ['haru', '우리 물길로 오면 돼! 거기 원래 물 자리야!'],
    ['warden', '사람은 산으로, 물은 물길로. 얼마나 걸립니까?'],
    ['ratchet', '이틀. 아니, 하루! 다 같이 하면.'],
    ['sumbi', '하루면 참을 수 있어. 백 년도 했는데.'],
  ]],
  ['summit', '숨비소리', [
    ['', '모두가 산에 올랐다. 도시의 물길 문이 전부 열렸다. 하늘의 바다가 숨을 죽인 것처럼 잔잔했다.'],
    ['sona', '심장 소리가 들려요. 하나.'],
    ['bolt', '이번에는 내가 안 셀게. 숨비가 세.'],
    ['sumbi', '세는 거 아니야. 쉬는 거지. 다 같이 들이쉬고.'],
    ['', '모두가 숨을 들이쉬었다. 하늘도 함께 부풀었다.'],
    ['sumbi', '내쉬어.'],
    ['', '호오이. 휘파람 같은 숨소리가 온 하늘에 울렸다. 백 년 동안 참은 숨이었다.', 'breath'],
    ['', '바다가 비가 되어 내렸다. 천천히, 아주 부드럽게. 물은 길을 잃지 않고 물길마다 찾아 들어갔다.', 'light', 'rain'],
    ['haru', '우리 집 앞에 물이 흐른다! 배 띄워도 돼?'],
    ['pleat', '종이배라면 서른세 척 접어 뒀어.'],
    ['', '멀리서 고래가 크게 뛰어올랐다. 그러고는 꼬리를 한 번 흔들고 먼 바다로 갔다.'],
    ['keel', '우리 지부가 떠나는군.'],
    ['howser', '새로 지으면 된다. 이번에는 진짜 땅인지 확인하고.'],
    ['dawn', '숨비야. 이제 뭐 할 거야?'],
    ['sumbi', '숨 쉬어야지. 많이.'],
    ['', '모두가 웃었다. 숨비만 발밑을 내려다보고 있었다.'],
    ['ember', '왜 그래요?'],
    ['sumbi', '고래가 물을 왜 마셨는지 생각 안 해 봤어? 욕심이 나서 마신 게 아니야. 숨긴 거야.'],
    ['tally', '숨겨? 누구한테서?'],
    ['sumbi', '밑에서 올라오는 것한테서.'],
    ['', '비가 그친 자리에서 하얀 김이 올랐다. 땅이 따뜻했다. 조금씩, 더 따뜻해지고 있었다.', 'shake'],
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
  } else if (t < 33.4) { // 두 편의 새 이유
    const u = t - 26, half = (left, k, body) => { x.save(); x.beginPath(); const e = 90; if (left) { x.moveTo(0, 0); x.lineTo(W / 2 + e, 0); x.lineTo(W / 2 - e, HH); x.lineTo(0, HH); } else { x.moveTo(W / 2 + e + 7, 0); x.lineTo(W, 0); x.lineTo(W, HH); x.lineTo(W / 2 - e + 7, HH); } x.clip(); x.translate((left ? -1 : 1) * (1 - k) * 760, 0); body(); x.restore(); };
    const wall = (n, c1, c2) => { bg(n, 1.25 - u * .01, .5, .4); x.globalCompositeOperation = 'multiply'; x.fillStyle = c1; x.fillRect(-W, 0, W * 3, HH); x.globalCompositeOperation = 'source-over'; const g = x.createLinearGradient(0, 0, 0, HH); g.addColorStop(0, c2 + '00'); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(-W, 0, W * 3, HH); };
    const crowd = (ids, x0, dx, col, at) => ids.forEach((id, i) => { const a = OUT(t, at + i * .16, .45); man(id, x0 + dx * i, 700 + (1 - a) * 60, 470, { a, col, k: .5 }); }), away = S(t, 30, 30.6);
    half(true, OUT(t, 26, .55), () => { wall('heart', '#e0685a', '#2a0506'); crowd(['veil', 'spindle', 'mist', 'arc', 'nacre'], 40, 108, '#3a0808', 30.2); man('ember', 315 - u * 5, 1080 - away * 300, 1040 - away * 400); });
    half(false, OUT(t, 27.9, .55), () => { wall('garden', '#3f6fc0', '#04122c'); crowd(['iron', 'gard', 'howser', 'kiln', 'frost'], 1240, -108, '#06142e', 30.2); man('warden', 965 + u * 5, 1070 - away * 290, 1030 - away * 390); });
    if (t < 30.2) shade(); say('“이제 쉬게 해 줘야죠.”', 610, 38, { in: 26.5, out: 30.2, x: 262 }); say('“조금만 더 참아 주십시오.”', 610, 38, { in: 28.3, out: 30.2, x: 990 });
    say('숨을 틔우는 쪽', 84, 52, { in: 30.4, x: 260, col: '#ffb4a8', w: 900 }); say('숨을 지키는 쪽', 84, 52, { in: 30.4, x: 1010, col: '#b9d9ff', w: 900 }); flash(30.2, .3, '#fff', .6); fade(33.1, 33.4);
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
  at(26, 'boom', .6); at(26, 'pad', 4.2, .06, n(41), n(48), n(53)); at(27.9, 'boom', .6); at(30.2, 'boom', .8); at(30.2, 'pad', 3.2, .1, n(43), n(50), n(55), n(59)); for (let i = 0; i < 9; i++) at(30.2 + i / 3, 'drum', i % 3 ? .3 : .8);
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
  n: '시즌 4', name: '가라앉은 하늘', end: '2027-01-19', key: 'season4', own: 'art/season4-', pics: ['key', 'dry', 'whale', 'heart', 'rain', 'sumbi', 'dawn', 'haru'], names: { sumbi: '숨비', haru: '하루', dawn: '0번' }, ink: INK, last: '시즌 4 끝. 고래는 물을 누구에게서 숨겼을까요?',
  about: '시계 도시가 바다에 내려앉은 다음 날, 바다가 하늘로 올라가 버렸습니다. 고개를 들면 파도와 고래 그림자가 보입니다. 그 바다 한가운데 주황색 부표 하나가 떠 있습니다. 백 년 전 숨 한 번 참고 오겠다던 사람의 부표입니다.',
  map: { depot: '산으로 옮길 짐을 싸는 곳', cross: '하늘에서 물결 빛이 비치는 거리', garden: '숨을 틔울지 지킬지 다툰 곳', harbor: '물이 이사 간 항구', mill: '고래에게 닿을 밧줄을 꼬는 곳', park: '백 년 만에 숨비가 웃은 곳', summit: '모두가 함께 숨을 내쉰 곳', tower: '종소리에 물결이 이는 곳', market: '시계 대신 물결이 시간을 재는 시장', isle: '고래가 등에 업어 준 섬' },
  says, eps, scenes: ['key', 'dry', 'whale', 'heart', 'sumbi', 'summit', 'garden', 'cross', 'park'], cast: Object.keys(says).filter(k => !['zero', 'haru', 'sumbi', 'ordo'].includes(k)), draw, score, lay, LOOP, len: 65, film: 'art/season4-film.webm', cuts: CUTS, warp,
};
}
