// 그림에서 온 요원의 얼굴: 입체로 파낸 이목구비 대신, 매끈한 얼굴 위에 원화처럼 눈, 눈썹, 코, 입을 그려 붙인다. 표가 없는 요원은 char-model.js의 옛 얼굴을 쓴다
// eye [안쪽 z, 바깥쪽 z, 높이, 꼬리 올림, 눈꺼풀이 덮는 정도], brow [높이, 기울기, 굵기, 휜 정도], mouth [너비, 웃음, 벌린 정도], nose 콧날, jaw 턱 너비, lash 속눈썹, joy 웃느라 감긴 눈
const TOON = {
  peony:   { eye: [.4, 1.42, .46, .08, .24], brow: [.47, .04, .104, .1], mouth: [.58, .18, .26], nose: .45, jaw: .98, lash: 1 },
  tundra:  { eye: [.4, 1.4, .37, .12, .42], brow: [.31, .18, .169, .05], mouth: [.45, -.04, 0], nose: .65, jaw: 1, lash: .6 },
  lumen:   { eye: [.4, 1.42, .48, .11, .26], brow: [.46, .07, .098, .1], mouth: [.37, .07, 0], nose: .45, jaw: .94, lash: 1 },
  mint:    { eye: [.4, 1.42, .49, .06, .16], brow: [.52, .05, .111, .13], mouth: [.63, .19, .3], nose: .42, jaw: .98, lash: .8, paint: 1 },
  vega:    { eye: [.4, 1.44, .42, .16, .34], brow: [.38, .15, .117, .06], mouth: [.37, .03, 0], nose: .5, jaw: .94, lash: 1, mole: 1 },
  rivet:   { eye: [.44, 1.24, .33, .04, .2], brow: [.34, .04, .221, .12], mouth: [.6, .16, .2], nose: .9, jaw: 1.22, lash: 0 },
  morrow:  { eye: [.44, 1.26, .32, .04, .28], brow: [.31, .08, .182, .08], mouth: [.43, .03, 0], nose: .85, jaw: 1.1, lash: 0 },
  echo:    { eye: [.4, 1.36, .4, .11, .38], brow: [.38, .1, .143, .06], mouth: [.39, .05, 0], nose: .6, jaw: 1, lash: .35 },
  palette: { eye: [.42, 1.34, .35, .08, .24], brow: [.38, .1, .169, .1], mouth: [.58, .18, .14], nose: .75, jaw: 1.05, lash: .2 },
  solene:  { eye: [.4, 1.42, .4, .13, .38], brow: [.43, .1, .117, .12], mouth: [.45, .08, 0], nose: .55, jaw: .96, lash: 1 },
  nix:     { eye: [.4, 1.42, .4, .13, .38], brow: [.4, .1, .117, .06], mouth: [.37, .01, 0], nose: .5, jaw: .95, lash: .9 },
  vanta:   { eye: [.4, 1.44, .39, .17, .44], brow: [.4, .17, .111, .1], mouth: [.41, .08, 0], nose: .5, jaw: .94, lash: 1.2 },
  ciel:    { eye: [.4, 1.36, .4, .11, .3], brow: [.39, .1, .13, .08], mouth: [.45, .12, 0], nose: .58, jaw: .98, lash: .35 },
  anchor:  { eye: [.44, 1.28, .35, .06, .3], brow: [.34, .08, .208, .1], mouth: [.58, .18, .14], nose: .8, jaw: 1.18, lash: .1 },
  haven:   { eye: [.4, 1.42, .44, .11, .22], brow: [.43, .1, .124, .1], mouth: [.45, .15, 0], nose: .45, jaw: .98, lash: .8 },
  hanul:   { eye: [.4, 1.38, .37, .13, .36], brow: [.36, .12, .13, .05], mouth: [.37, .05, 0], nose: .6, jaw: .98, lash: .4 },
  hanulb:  { eye: [.4, 1.42, .44, .11, .16], brow: [.45, .07, .098, .12], mouth: [.43, .15, 0], nose: .43, jaw: .94, lash: 1 },
  corvin:  { eye: [.4, 1.42, .36, .17, .5], brow: [.25, .26, .16, .02], mouth: [.42, -.04, 0], nose: .8, jaw: .95, lash: .5 },
};
const TEYE_Y = -.42, TMOUTH_Y = -1.74;
function toonSkull(T, J, W) { // 턱을 줄이고 볼에서 턱끝으로 갸름하게 모은다
  const k = T.jaw, back = [[1.2, -2.72], [1.9, -2.36], [2.4, -1.76], [2.75, -1], [2.92, -.3]], up = [[1.2, 2.06], [1.9, 1.84], [2.4, 1.4], [2.75, .8], [2.92, 0]];
  return { wide: [[-2.78, .34], [-2.62, .74 * k], [-2.25, 1.2 * k], [-1.7, 1.6 * k], [-1.1, 1.82 * (.6 + .4 * k)], [-.4, 1.98], [.4, 2.05], ...up],
    front: [[-2.78, 1.5], [-2.6, 1.72], [-2.25, 1.8], [-1.7, 1.86], [-1.1, 1.94], [-.4, 2.02], [.4, 2.12], [1.2, 2.14], [1.9, 1.78], [2.4, 1.18], [2.75, .4], [2.92, -.3]],
    rear: [[-2.78, .95], [-2.55, .3], [-2.1, -.5], [-1.55, -1.4], [-.9, -2.05], [-.2, -2.5], [.5, -2.72], ...back],
    low: [-2.78, -2.6, -2.2, -1.7, -1.1, -.4, .4, 1.2, 2.1, 2.92], ys: [-2.78, -2.7, -2.56, -2.38, -2.16, -1.92, -1.7, -1.48, -1.3, -1.18, -1.08, -.98, -.84, -.66, -.42, -.16, .12, .42, .72, 1.1, 1.5, 1.95, 2.4, 2.75, 2.92],
    relief: (y, z) => { const t = Math.max(0, Math.min(1, (.1 - y) / 1.12)); return T.nose * (.5 * t ** 1.7 * G(z, .17 + .1 * t) * (y < -1.02 ? G(y + 1.02, .15) : 1) + .1 * G(z, .16) * G(y + .3, .6)) + .07 * G(z, .42) * G(y - TMOUTH_Y + .2, .14) + .05 * G(z, .4) * G(y - TMOUTH_Y - .12, .1); } };
}
const toonNormal = (x, y, z) => { const v = new THREE.Vector3((x + .5) / 5.6, (y + 3.4) / 17, z / 5.4).normalize(); return [v.x, v.y, v.z]; }; // 코와 볼에 얼룩진 그늘이 안 지게 달걀 모양의 법선을 쓴다
function toonFace(T, { f, skinC, browC, lipC, fine, faceX }) { // 정점 표 하나로 돌려준다: pos, nor, col, idx
  const pos = [], nor = [], col = [], idx = [], S = Math.sin, PI = Math.PI, glow = '#' + new THREE.Color(f.iris).multiplyScalar(1.9).getHexString(), full = f.lips && T.lash > .5, skinD = mixC(skinC, '#7a2c26', .42), line = mixC(skinC, '#1c0c10', .86), step = fine ? .014 : .035, base = fine ? .02 : .1;
  // 띠 한 장: 너비 z0~z1을 n칸으로 나누고 위아래 곡선 사이를 채운다. cols는 위에서 아래로 [자리, 색]
  const strip = (s, lay, n, z0, z1, top, bot, cols) => { const c = cols.map(([v, k]) => [v, lin3(k)]), m = c.length, p0 = pos.length / 3; n = fine ? n : Math.ceil(n / 3);
    for (let i = 0; i <= n; i++) { const t = i / n, z = mixN(z0, z1, t) * s, a = top(t), b = Math.min(a, bot(t)); c.forEach(([v, k], j) => { const y = mixN(a, b, v), x = faceX(y, z); pos.push(x + base + lay * step, y, z); nor.push(...toonNormal(x, y, z)); col.push(k.r, k.g, k.b); if (i && j) { const q = p0 + i * m + j, w = [q - m - 1, q - 1, q, q - m - 1, q, q - m]; idx.push(...(s * (z1 - z0) < 0 ? [w[0], w[2], w[1], w[3], w[5], w[4]] : w)); } }); } };
  const one = c => [[0, c], [1, c]], disc = (s, lay, y, z, rx, ry, cols, up = () => 9, lo = () => -9) => strip(s, lay, 10, z - rx, z + rx, t => { const h = Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)); return Math.min(y + ry * h, up(z + rx * (t * 2 - 1))); }, t => { const h = Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)); return Math.max(y - ry * h, lo(z + rx * (t * 2 - 1))); }, cols);
  const [z0, z1, H, slant, lid] = T.eye, [by, ba, bt, bc] = T.brow, [mw, sm, op] = T.mouth, lash = T.lash;
  const tOf = z => Math.max(0, Math.min(1, (z - z0) / (z1 - z0))), mid = t => TEYE_Y + slant * (t - .45), upT = t => mid(t) + H * (.62 - lid * .5) * S(PI * t ** .84) ** .6, loT = t => mid(t) - H * .44 * S(PI * t ** 1.12) ** .72, up = z => upT(tOf(z)), lo = z => loT(tOf(z));
  for (const s of [-1, 1]) {
    strip(s, 0, 14, z0, z1, upT, loT, [[0, '#c9bcc4'], [.34, '#f4eeea'], [1, '#fffaf4']]); // 흰자: 위 눈꺼풀 그늘
    const zi = mixN(z0, z1, .5), yi = TEYE_Y + slant * .05 + H * .03, ry = H * .56, rx = ry, dark = mixC(f.iris, '#120a14', .7);
    disc(s, 1, yi, zi, rx, ry, one(dark), up, lo); disc(s, 2, yi, zi, rx * .88, ry * .9, [[0, dark], [.5, f.iris], [1, glow]], up, lo); disc(s, 3, yi + ry * .04, zi, rx * .4, ry * .42, one('#140c12'), up, lo);
    if (fine) { disc(s, 5, yi + ry * .3, zi - s * rx * .36, rx * .27, ry * .22, one('#ffffff'), up); disc(s, 4, yi - ry * .5, zi + s * rx * .36, rx * .16, ry * .12, one(mixC(f.iris, '#ffffff', .75)), up, lo); }
    const w = .035 + .05 * lash; strip(s, 6, 16, z0 - .03, z1 + .05 + .13 * lash, t => { const q = z0 - .03 + (z1 - z0 + .08 + .13 * lash) * t, o = Math.max(0, q - z1); return up(q) + (w + .05) * Math.min(1, t * 3 + .15) * (1 - .55 * t ** 5) + o * 1.1; }, t => { const q = z0 - .03 + (z1 - z0 + .08 + .13 * lash) * t, o = Math.max(0, q - z1); return up(q) - .012 + o * 1.05; }, one(line)); // 위 속눈썹과 눈꼬리
    if (fine) { strip(s, 5, 10, mixN(z0, z1, .38), z1, t => loT(.38 + .62 * t) + .012, t => loT(.38 + .62 * t) - .028 * t, one(mixC(skinC, '#3a1418', .62))); strip(s, 1, 12, z0 + .06, z1 + .04, t => up(mixN(z0 + .06, z1, t)) + .15 + w + .03 * S(PI * t), t => up(mixN(z0 + .06, z1, t)) + .15 + w, one(skinD)); }
    strip(s, 2, 12, z0 - .02, z1 + .12, t => TEYE_Y + by + ba * (t - .3) + bc * S(PI * t ** 1.25) + bt * (1 - .8 * t ** 2.2) * Math.min(1, .55 + t * 3), t => TEYE_Y + by + ba * (t - .3) + bc * S(PI * t ** 1.25) - bt * .55 * (1 - .95 * t ** 1.6), one(browC)); // 눈썹
  }
  // 코: 콧망울 아래의 짧은 그늘, 입: 가운데 선과 옅은 입술
  if (fine) { const nw = .13 + .1 * T.nose; strip(1, 1, 8, -nw, nw, t => -1.2 - .035 * Math.cos((t - .5) * PI * 3), t => -1.24 - .05 * S(PI * t), one(mixC(skinC, '#7a2c26', .5))); }
  if (f.scar && fine) strip(1, 2, 6, .98, 1.3, t => -.02 - 1.15 * t, t => -.02 - 1.15 * t - .16 * S(PI * t) - .02, one(mixC(skinC, '#b8543c', .45)));
  if (T.mole && fine) strip(-1, 2, 4, 1.12, 1.18, () => -.98, () => -1.04, one('#3a1c18'));
  if (T.paint && fine) for (const [a, b] of [[-.98, 1.05], [-1.16, 1.3]]) strip(1, 2, 3, b - .2, b + .22, () => a + .05, () => a - .05, one('#f4f8f6'));
  const y = t => TMOUTH_Y + sm * (2 * t - 1) ** 2 - sm * .35, thin = (t, a, b = 0) => b + a * S(PI * t) ** .7;
  const lipU = full ? .11 : .035, lipL = (full ? .19 : .1) * (op ? .6 : 1), gap = op * .95, lipD = mixC(lipC, '#7a1c20', .3);
  strip(1, 1, 14, -mw, mw, t => y(t) + lipU * S(PI * t) ** .6 * (1 - .3 * G(t - .5, .07)), y, [[0, full ? lipC : skinD], [1, lipD]]);
  strip(1, 1, 14, -mw * .8, mw * .8, t => y(.1 + .8 * t) - thin(t, gap), t => y(.1 + .8 * t) - thin(t, gap + lipL), [[0, lipC], [1, full ? mixC(lipC, '#ffd8c8', .25) : mixC(lipC, skinC, .6)]]);
  if (op) { strip(1, 2, 14, -mw * .92, mw * .92, t => y(.04 + .92 * t), t => y(.04 + .92 * t) - thin(t, gap), one('#7a2530')); strip(1, 3, 14, -mw * .86, mw * .86, t => y(.07 + .86 * t) - .012, t => y(.07 + .86 * t) - thin(t, gap * .72), one('#fffaf2')); }
  strip(1, 4, 14, -mw * 1.04, mw * 1.04, t => y(t) + thin(t, .008, .012), t => y(t) - thin(t, .014, .01), one(mixC(lipC, '#2a0a12', .72)));
  return { pos, nor, col, idx };
}
