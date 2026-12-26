// 시즌 3 「끝나지 않는 저녁」: 글, 예고 영상, 음악. 보여 주는 화면은 season.js가 맡는다(이 파일이 먼저 불려야 한다). 그림은 art/season3-*.webp(tools/season3_art.py)
{
const ICE = '#d9c8ff', GOLD = '#ffd984', INK = '#0b0817';
const says = {
  bolt: '이번에도 내가 셀게. 하나, 둘, 셋. 이건 자신 있어.', spark: '저녁이 안 끝나면 저녁밥도 계속 먹어? 좋은데?', iron: '아이가 기다린다. 앞은 내가 연다.', blink: '시계가 3초 전에서 멈췄어. 나보다 고집 센 시계는 처음 봐.',
  sona: '도시에서 소리가 나요. 한 사람이 뛰어다니는 소리예요.', arc: '저녁 하늘에는 불꽃놀이가 제일 잘 어울리지. 언제 터뜨릴까?', veil: '문을 연 건 나야. 그러니까 끝까지 내가 볼 거야.', scout: '서른두 번째 신호를 찾았어. 창문에서 손을 흔들고 있어.',
  haze: '저 위에는 바람이 안 불어. 연기도 심심하겠다.', mist: '물길이 말라서 떠나려고 했대요. 물이라면 제가 도울 수 있어요.', frost: '얼어붙은 것과 멈춘 것은 다르다. 멈춘 건 다시 갈 수 있지.', grav: '저 도시에서는 하늘이 바닥입니다. 걸음을 조심하십시오.',
  gard: '여는 법도 잠그는 법도 이제 다 알아요. 자리를 하도 바꿔서.', warden: '규칙에 없는 일이군요. 안 된다는 규칙도 없고요.', hawk: '창문에 글씨가 있다. 거꾸로 적혀 있군.', lumi: '진료소 사람들도 걱정되고, 하루도 걱정돼요. 둘 다요.',
  ember: '그래도 보내야죠. 저 위에서 아이가 기다리잖아요.', fuse: '시계탑은 안 터뜨릴게. 진짜로, 약속!', howser: '하늘에서 뭐가 내려오든, 어디 소속인지부터 묻는다.', mirror: '저 도시에 거울을 비추면 어디가 위일까?',
  pleat: '종이학을 접어 올려 보냈어. 저 창문 안으로 들어가더라.', tally: '3초를 빌려주는 건 좋아. 장부에 꼭 적어 둘게.', nacre: '잠망경을 하늘로 돌렸어. 저쪽에서도 나를 보고 있던데.', kiln: '부러진 바늘도 금으로 이으면 됩니다.',
  spindle: '하늘까지 닿는 줄이라니, 내가 안 걸면 누가 걸어?', ratchet: '백 년 된 시계라. 태엽만 봐도 심장이 뛰네.', chime: '하루가 두드린 소리와 바다 밑 소리는 음이 달라요.', ink: '하루가 벽에 그림을 그려 놨어. 나보다 잘 그리면 곤란한데.',
  keel: '하늘에 뜬 도시라. 배를 댈 곳이 있으면 좋겠군.', moth: '등불을 세 번 가렸더니 대답이 왔어요. 세 번.', zero: '내일이 있으면 또 만날 수 있어.', haru: '똑똑똑. 들어가도 돼? 벌써 들어왔지만.', ferro: '바늘도 쇠라면, 내가 한번 당겨 볼게.', ordo: '해가 지지 않으면 석상의 그림자도 움직이지 않는다.', sumbi: '저녁이 끝났다고? 나는 아직 숨을 안 쉬었는데.',
};
const eps = [
  ['summit', '거기 몇 시야?', [
    ['', '거꾸로 선 도시에 켜진 불 하나가 깜빡였다. 세 번 깜빡이고, 잠깐 쉬고, 다시 세 번.'],
    ['moth', '등불로 대답해 볼게요. 세 번.'],
    ['', '모스가 등불을 세 번 가렸다. 도시의 불이 신난 듯 마구 깜빡였다.'],
    ['scout', '서른두 번째 신호가 저기야. 저 창문 안.'],
    ['hawk', '창문에 글씨가 있다. 거꾸로 적혀 있다.'],
    ['frost', '뭐라고 적혀 있지?'],
    ['hawk', '"거기 몇 시야?"'],
    ['frost', '시간을 멈춘 사람이 시간을 묻는다고?'],
    ['moth', '0번, 저 사람을 알아요?'],
    ['dawn', '글씨가 여전히 삐뚤빼뚤하네.'],
    ['', '0번은 그 말만 남기고 산을 내려갔다.'],
  ]],
  ['mill', '하늘로 가는 줄', [
    ['', '방직소의 베틀이 사흘 밤낮을 돌았다. 하늘까지 닿을 줄을 짜기 위해서였다.'],
    ['spindle', '탑 끝에는 내가 걸고 올게. 줄타기 대회 일곱 번 우승, 알지?'],
    ['ratchet', '감개는 내가 고쳤어. 절대 안 끊어져. 아마도.'],
    ['spindle', '아마도?'],
    ['veil', '나도 갈래. 문을 연 건 나니까, 누가 두드렸는지 내가 봐야지.'],
    ['dawn', '가지 마. 거기선 가만히 서 있으면 같이 멈춰.'],
    ['spindle', '그럼 안 쉬면 되네. 나 원래 가만히 못 있어.'],
    ['veil', '0번. 코어는 여섯 개인데 네 열쇠는 다섯 개야. 하나는 어디 있어?'],
    ['dawn', '맡기고 왔어. 저 위에.'],
    ['', '줄이 하늘에 걸렸다. 가지 말라던 0번이 가장 먼저 줄을 잡았다.', '', 'rope'],
  ]],
  ['street', '신발 끈', [
    ['', '도시에서는 하늘이 발밑에 있었다. 골목마다 사람들이 멈춰 있었다. 그런데 모두 신발 끈이 예쁘게 묶여 있었다.'],
    ['spindle', '누가 이걸 다 묶었지?'],
    ['haru', '나! 심심해서. 벌써 세 바퀴째야.'],
    ['', '불 켜진 창문 아래에 아이가 서 있었다. 목에는 열쇠 하나가 걸려 있었다.'],
    ['veil', '문을 두드린 게 너야? 똑, 똑, 똑.', 'knock'],
    ['haru', '응. 진짜로 열릴 줄은 몰랐어. 무서워서 숨었어. 미안.'],
    ['dawn', '하루야.'],
    ['haru', '새벽! 3초만 기다리라며. 왜 이렇게 늦었어?'],
    ['veil', '새벽? 그게 네 이름이야?'],
    ['dawn', '응. 문 안에 두고 온 이름. 그리고 얘는 내 동생이야.'],
  ]],
  ['tower', '내일이 싫어서', [
    ['', '시계탑의 바늘은 열두 시가 되기 3초 전에 멈춰 있었다.'],
    ['blink', '이걸 네가 멈췄다고? 왜?'],
    ['haru', '물길이 말라서 다음 날 모두 이사 가기로 했거든. 새벽은 제일 먼 데로 간댔어. 그래서 내일이 안 오게 바늘을 꽉 잡았어.'],
    ['dawn', '그때 알았으면, 문보다 네 손을 먼저 잡았을 텐데.'],
    ['haru', '근데 아무도 말을 안 하는 저녁은 재미없더라. 나 이제 내일이 와도 돼.'],
    ['kiln', '바늘이 부러졌네요. 깨진 자리는 금으로 이으면 됩니다.'],
    ['', '금으로 이은 바늘이 움찔했다. 하지만 앞으로 가지는 못했다.', 'tick'],
    ['blink', '3초에 한 번씩 움찔거려. 코어가 뛰던 박자야. 코어는 줄곧 이 시계랑 같이 뛰고 있었어.'],
    ['kiln', '무엇이 모자란 걸까요?'],
    ['blink', '시간. 딱 3초. 0번이 쥐고 있다가 새해에 우리한테 돌려준 그 3초야.'],
    ['haru', '그럼 다시 빌려주면 안 돼?'],
  ]],
  ['garden', '3초를 빌려주는 법', [
    ['warden', '3초를 보내려면 여섯 코어를 한꺼번에 꺼야 합니다. 시계가 가지 않으면 우리도 그대로 멈춥니다.'],
    ['ember', '그래도 보내야죠. 저 위에서 아이가 기다리잖아요.'],
    ['tally', '빌려주는 건 좋아. 그런데 꼭 돌려받는다는 약속은 있어?'],
    ['lumi', '진료소에도 지켜야 할 사람들이 있어요. 하루도 걱정되고요. 저는 못 고르겠어요.'],
    ['', '그날부터 싸움의 뜻이 또 달라졌다. 여는 쪽은 3초를 보내려 했고, 잠그는 쪽은 이 세상의 시간을 지키려 했다. 자리는 몇 번이고 바뀌었다.'],
    ['gard', '자리를 하도 바꿨더니, 이제 여는 법도 잠그는 법도 모두가 아네요.'],
    ['ember', '그럼 같이 하면 되잖아요. 우리가 열고, 3초 뒤에 바로 잠그고.'],
    ['warden', '여는 사람과 잠그는 사람이 한편이 된다고요. 규칙에 없는 일입니다.'],
    ['gard', '안 된다는 규칙도 없죠.'],
    ['warden', '그건 그렇군요. 해 봅시다.'],
  ]],
  ['harbor', '하나, 둘, 셋', [
    ['', '여섯 코어 앞에 여는 사람과 잠그는 사람이 나란히 섰다. 하루가 돌려준 열쇠까지, 열쇠는 모두 여섯 개였다.'],
    ['ember', '이번에는 우리가 끄는 거예요.'],
    ['bolt', '내가 셀게. 하나.'],
    ['', '불이 꺼졌다. 파도도 바람도 멈췄다. 멀리 놀이공원의 음악만 들렸다.', 'dark'],
    ['bolt', '둘.'],
    ['', '하늘에서 째깍, 소리가 났다.', 'tick'],
    ['bolt', '셋!'],
    ['warden', '잠급니다!'],
    ['', '불이 켜졌다. 도시가 천천히 똑바로 돌아서더니 바다 위에 내려앉았다. 백 년 만에 저녁이 끝나고 아침이 왔다.', 'light', 'morning'],
    ['howser', '거기 서. 어디 소속이냐.'],
    ['keel', '하우저, 저건 배가 아니라 도시야.'],
    ['tally', '3초, 잘 돌려받았어. 이제야 장부가 맞네.'],
    ['haru', '이제 물이 이렇게 많으니까 이사 안 가도 되겠다!'],
    ['dawn', '그래도 떠나는 사람은 있을 거야. 괜찮아. 내일이 있으면 또 만나.'],
    ['haru', '응. 그럼 내일 봐, 새벽.'],
    ['', '모두가 웃었다. 차임만 바다를 보고 있었다.'],
    ['chime', '하루, 하나만 물어볼게요. 우리 배 밑에서 두드린 것도 하루였어요?'],
    ['haru', '아니. 나는 하늘에서만 두드렸는데.'],
    ['keel', '그럼 우리 지부 코어는 누가 껐지?'],
    ['dawn', '바다 밑에도 코어가 있었어? 나는 여섯 개만 만들었는데.'],
    ['', '바다 밑에서 소리가 났다. 똑, 똑, 똑.', 'knock'],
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
    const u = t - 11.6, a = S(t, 11.8, 12.5) * (1 - S(t, 13.7, 14.4)); bg('street', 1.32 - u * .012, .5, .5); night(.5 + .3 * S(t, 13.6, 14.4)); glow(860, 340, 430, Y, .34 * a); man('haru', 860, 800, 760, { a }); petals(.8);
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
  } else if (t < 33.2) { // 두 편의 새 이유
    const u = t - 27.6, half = (left, k, body) => { x.save(); x.beginPath(); const e = 90; if (left) { x.moveTo(0, 0); x.lineTo(W / 2 + e, 0); x.lineTo(W / 2 - e, HH); x.lineTo(0, HH); } else { x.moveTo(W / 2 + e + 7, 0); x.lineTo(W, 0); x.lineTo(W, HH); x.lineTo(W / 2 - e + 7, HH); } x.clip(); x.translate((left ? -1 : 1) * (1 - k) * 760, 0); body(); x.restore(); };
    const wall = (n, c1, c2) => { bg(n, 1.25 - u * .01, .5, .4); x.globalCompositeOperation = 'multiply'; x.fillStyle = c1; x.fillRect(-W, 0, W * 3, HH); x.globalCompositeOperation = 'source-over'; const g = x.createLinearGradient(0, 0, 0, HH); g.addColorStop(0, c2 + '00'); g.addColorStop(1, c2); x.fillStyle = g; x.fillRect(-W, 0, W * 3, HH); };
    const crowd = (ids, x0, dx, col, at) => ids.forEach((id, i) => { const a = OUT(t, at + i * .12, .4); man(id, x0 + dx * i, 700 + (1 - a) * 60, 470, { a, col, k: .5 }); }), away = S(t, 30.5, 31);
    half(true, OUT(t, 27.6, .5), () => { wall('street', '#c04a3c', '#2a0506'); crowd(['spindle', 'scout', 'veil', 'moth', 'pleat'], 40, 108, '#3a0808', 30.6); man('ember', 315 - u * 5, 1080 - away * 300, 1040 - away * 400); });
    half(false, OUT(t, 29, .5), () => { wall('garden', '#3f6fc0', '#04122c'); crowd(['frost', 'hawk', 'lumi', 'howser', 'tally'], 1240, -108, '#06142e', 30.6); man('warden', 965 + u * 5, 1070 - away * 290, 1030 - away * 390); });
    if (t < 30.6) shade(); say('“하루가 기다리잖아요.”', 610, 38, { in: 27.9, out: 30.6, x: 262 }); say('“이 세상도 멈춥니다.”', 610, 38, { in: 29.2, out: 30.6, x: 1000 });
    say('3초를 보내는 쪽', 84, 52, { in: 30.8, x: 270, col: '#ffb4a8', w: 900 }); say('3초를 지키는 쪽', 84, 52, { in: 30.8, x: 1010, col: '#b9d9ff', w: 900 }); flash(30.6, .3, '#fff', .6); fade(32.9, 33.2);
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
    say('여는 사람도, 잠그는 사람도.', 120, 40, { in: 47.5, out: 49.2 }); say('이번에는 함께 센다.', 120, 48, { in: 49.3, w: 900 }); fill('#fff1cf', S(t, 50.7, 51.25)); fade(51.2, 51.4);
  } else if (t < 52.6) { // 째깍
    const k = t - 51.8; fill(INK); if (k > 0) { x.globalAlpha = cl(1 - k / .8); x.strokeStyle = GOLD; x.lineWidth = 3; x.beginPath(); x.arc(W / 2, HH / 2, 20 + k * 520, 0, 7); x.stroke(); x.globalAlpha = 1; }
  } else { // 제목
    jolt(52.6, 12, .6); bg('key', 1.1 - OUT(t, 52.6, 4) * .1, 1, .3); embers(.9, Y); const g = x.createLinearGradient(0, 0, 760, 0); g.addColorStop(0, 'rgba(12,8,26,.88)'); g.addColorStop(1, 'rgba(12,8,26,0)'); x.fillStyle = g; x.fillRect(0, 0, W, HH); flash(52.6, .6, '#fff1cf');
    left('CORELOCK', 270, 92, 52.8, { w: 900 }); left('시즌 3  끝나지 않는 저녁', 362, 46, 53.2, { col: ICE }); left(Date.now() < Date.parse('2027-01-06T00:00:00+09:00') ? '1월 6일 시작' : '내일은 누가 데려올까', 426, 30, 53.8, { col: GOLD }); fade(56.6, 57);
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
  at(27.6, 'boom', .6); at(27.6, 'pad', 3.2, .06, n(43), n(50), n(55)); at(29, 'boom', .6); at(30.6, 'boom', .8); at(30.6, 'pad', 2.7, .1, n(42), n(54), n(58), n(61)); for (let i = 0; i < 7; i++) at(30.6 + i / 3, 'drum', i % 3 ? .3 : .8);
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
  n: '시즌 3', name: '끝나지 않는 저녁', end: '2027-01-12', key: 'season3', own: 'art/season3-', pics: ['key', 'street', 'tower', 'morning', 'rope', 'haru', 'dawn'], names: { haru: '하루', dawn: '0번' }, ink: INK, last: '시즌 3 끝. 일곱 번째 코어는 누가 만들었을까요?',
  about: '하늘에 거꾸로 매달린 도시는 백 년째 저녁입니다. 시계가 열두 시 3초 전에 멈췄기 때문입니다. 그런데 모두가 멈춘 그 도시에서 불 하나가 깜빡입니다. 세 번 깜빡이고, 잠깐 쉬고, 다시 세 번. 누군가 우리를 부르고 있습니다.',
  map: { depot: '하늘로 보낼 짐을 싸는 곳', cross: '3초를 돌려받은 거리', garden: '빌려줄지 지킬지 다툰 곳', harbor: '도시가 내려앉을 바다', mill: '하늘로 가는 줄을 짠 곳', park: '멈추지 않는 음악이 흐르는 곳', summit: '등불로 하늘에 대답한 곳', tower: '하늘의 집이 그대로 남은 곳', market: '열두 시 3초 전에 멈춘 시장' },
  says, eps, scenes: ['rope', 'street', 'tower', 'key', 'haru', 'mill', 'summit', 'garden', 'cross', 'park', 'harbor'], cast: Object.keys(says).filter(k => !['zero', 'haru', 'sumbi', 'ordo'].includes(k)), draw, score, lay, LOOP, len: 57, film: 'art/season3-film.webm', cuts: CUTS,
};
}
