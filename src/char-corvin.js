// ---- 코빈 ---- 규칙은 rules.js의 코빈. S.loot = 훔친 스킬 [캐릭터, 칸(3은 필살기)], 남은 횟수는 S.sk[1]
const CGREEN = '#2fe38c', CLIGHT = '#d6ffe9', CDARK = '#0c1f1a', THIEF_S = { corvin0: .5, corvin3: 1 };
const thief = () => S.my?.c === 'corvin', wield = () => thief() && S.loot ? S.loot[0] : S.my?.c; // 지금 쓸 수 있는 스킬의 원래 주인
const myKey = k => thief() ? 'E' : k; // 훔친 스킬은 원래 어느 칸이었든 E로 쓴다
const mayC = (q, c) => q.c === c || q.c === 'corvin'; // 남이 이 캐릭터의 스킬을 쓰고 있을 수 있는가
const lootAb = ([c, k]) => CHARS[c].ab['QECX'[k]].map((v, i) => i === 1 ? 1 : v); // 한 번만 쓰니 재사용 시간은 이어 누르는 스킬을 위한 1초뿐
const steals = leveled([]); // 훔친 기술 조각이 주인에게서 코빈에게 날아가는 중
function corvinSeen({ t, v, z = 0 }, now) {
  if (t === 'loot') { const [id, qid, c, k, x, y] = v, name = CHARS[c].ab['QECX'[k]][0]; at('c_corvinE', { x, y }, 1200, 1); steals.push({ id, x, y, z, t: now });
    if (id === myId) { Object.assign(me, { braced: false, law: null, bend: false, bow: false, beat: null, orb: null, anchor: null, blinkN: 0 }); pickMap = null; me.cds.E = 0; note(`${CHARS[c].name}의 ${name}: E로 한 번 쓸 수 있습니다`); } // 앞서 훔친 스킬에서 이어지던 것은 여기서 끝난다
    if (qid === myId) note(`코빈이 내 ${k === 3 ? '필살기를' : '스킬을'} 훔쳤습니다: ${name}`); return; }
  if (t === 'slip') { const p = manOf(v[0]); if (p) at('kbreak', p, 900, .5); if (v[0] === myId) note('놓쳤습니다. 사이에 벽이 끼면 끊깁니다'); return; }
  if (t === 'clip') { const [id, qid, x, y, got] = v; at('magout', { x, y }, 900, 1); emit('petal', 14, { x, y, h: 3, r: 14, up: [20, 90], life: [.4, .8], s: [4, 2], c: [CGREEN, CDARK], spin: 6 }); if (qid === myId) note(got ? `코빈에게 크레딧 ${got}을 소매치기당했습니다` : '코빈이 주머니를 뒤졌습니다'); if (id === myId) note(got ? `크레딧 +${got}, 탄창을 가득 채웠습니다` : '탄창을 가득 채웠습니다'); return; }
  const [id, qid, x, y, got] = v, p = { x, y }; at('trap', p, 1100, 1); at('c_corvinE', p, 1000, .7); emit('shard', 24, { ...p, h: 8, r: 8, v: 110, up: [30, 160], life: [.4, .8], s: [4, 2], c: [CGREEN, CLIGHT], g: 420, spin: 8 }); emit('petal', 16, { ...p, h: 6, r: 14, v: 60, up: [30, 110], life: [.6, 1.1], s: [6, 3], c: [CDARK, CGREEN], spin: 5 });
  if (qid === myId) { shake = Math.max(shake, .4); note(got ? `미끼 총입니다! 방탄복 ${got}을 빼앗기고 위치가 드러납니다` : '미끼 총입니다! 위치가 드러납니다'); } if (id === myId) note(got ? `미끼에 걸렸습니다: 방탄복 +${got}` : '미끼에 걸렸습니다');
}
function corvinFrame(now) {
  for (let i = steals.length - 1; i >= 0; i--) { const o = steals[i], k = (now - o.t) / 650, p = manOf(o.id); if (k >= 1 || !p || p !== me && !p.vis) { steals.splice(i, 1); continue; } // 조각 셋이 포물선으로 날아간다
    const e = p === me ? { x: me.x + Math.cos(yaw) * 12, y: me.y + Math.sin(yaw) * 12, z: eye() - 6 } : { x: p.x, y: p.y, z: p.z + 28 };
    for (let j = 0; j < 3; j++) { const u = Math.max(0, Math.min(1, k * 1.25 - j * .12)), m = prop('ccard', o.x + (e.x - o.x) * u, o.z + 28 + (e.z - o.z - 28) * u + Math.sin(u * Math.PI) * (26 + j * 9), o.y + (e.y - o.y) * u, now / 70 + j, .9 * (1 - u * .6)); m.rotation.z = now / 110 + j; } }
}
function corvinText() {
  for (const o of S.tools || []) { const s = THIEF_S[o[3]], left = s - toolAge(o); if (!s || left <= 0) continue; const foe = o[6][0] === myId; if (!foe && o[10] !== myId) continue; const ult = o[3] === 'corvin3';
    return foe ? `코빈이 ${ult ? '필살기를' : '크레딧을'} 훔치는 중 ${left.toFixed(1)}초 · 벽 뒤로 숨으세요` : `${ult ? '필살기' : '크레딧'} 훔치는 중 ${left.toFixed(1)}초 · 눈에서 놓치지 마세요`; }
}
