// ---- 입력 ----
function resize() {
  fitView();
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  hud.width = innerWidth; hud.height = innerHeight;
}
addEventListener('resize', resize); resize();
const cv = $('c');
// 클릭 없이 마우스만 움직여도 시점이 돈다. 한 번 클릭하면 마우스가 화면에 고정되어 밖으로 나가지 않는다 (ESC로 해제).
// 고정이 안 되는 환경에서는 커서가 화면 좌우 끝에 닿거나 밖으로 나가면 그 방향으로 계속 돈다.
let locked = false;
let lockAt = 0, freed = false; // freed: 무기고 때문에 게임이 스스로 고정을 풀었다. Esc로 푼 것이 아니니 메뉴를 열지 않는다
function freeMouse() { freed = true; document.exitPointerLock(); }
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === cv; lockAt = performance.now(); if (locked) { mouse.nx = 0; if (shopOn()) freeMouse(); } else if (freed) { freed = false; if (!shopOn() && !saga?.busy) grab({ target: cv }); } else if (!tut && $('lab').hidden && !saga?.busy && document.hasFocus()) openMenu(); }); // 고정된 동안의 Esc는 브라우저가 가져가서, 고정이 풀린 것으로 안다. 튜토리얼은 카드에 그만하기가 있다
// ---- 경기 중 메뉴: 계속하기와 나가기. 온라인 경기는 멈추지 않는다 ----
function openMenu() {
  if (spec) { spec = false; return lobbyUI(); }
  if (ADMIN || lobbyOpen || $('menu').open || saga?.busy) return;
  pickMap = plan = null; keys.clear(); mouse.down = mouse.right = false; mouse.nx = 0;
  $('menuP').textContent = tut ? '튜토리얼을 그만하고 나갈 수 있습니다.' : SAGA ? '잠시 멈췄습니다. 지금 나가면 이 화는 처음부터 다시 합니다.' : LAB ? '캐릭터와 총은 메뉴를 닫고 ' + (TOUCH ? '왼쪽 칸에서' : 'T를 눌러') + ' 바꿀 수 있습니다.' : (local ? '' : '메뉴를 열어도 경기는 계속됩니다. ') + (S.mm ? '지금 나가면 진 것으로 쳐서 랭크 점수가 내려갑니다.' : '지금 나가면 이번 경기의 승리 보상을 받지 못합니다.');
  $('menu').showModal();
}
function goOut() { left = true; // 경기 밖으로: 온라인은 첫 화면, AI 연습전과 튜토리얼은 들어오기 전 화면
  if (SAGA) location.href = '?go=story'; else if (!local) nav('?'); else if (/[?&]solo=1/.test(location.search)) location.href = room === 'main' ? '?' : '?room=' + encodeURIComponent(room); else tutStop('home');
}
$('mback').onclick = () => { $('menu').close(); grab({ target: cv }); };
$('mquit').onclick = () => { if (local) { $('menu').close(); return goOut(); } $('mquit').disabled = true; send({ t: 'bye' }); setTimeout(goOut, 1500); }; // 서버에 알리고 나간다. 답이 없어도 1.5초 뒤에는 나간다
document.addEventListener('mousemove', e => {
  if ($('menu').open || shopOn()) return;
  if (performance.now() - lockAt < 120) return; // 고정이 걸리거나 풀리는 순간 브라우저가 보내는 튀는 값은 버린다
  const cur = pickOn() ? pickMap : plan; if (cur) { // 지도에서 자리를 고르거나 작전을 그리는 동안에는 시점 대신 커서가 움직인다
    Object.assign(cur, locked ? { x: Math.max(0, Math.min(hud.width, cur.x + e.movementX)), y: Math.max(0, Math.min(hud.height, cur.y + e.movementY)) } : { x: e.clientX, y: e.clientY }); planMove(); return;
  }
  if (!locked) mouse.nx = e.clientX / innerWidth * 2 - 1;
  const lim = v => Math.max(-250, Math.min(250, v)) * (aiming() ? AIMFOV[me.w] / 75 : 1); // 조준 중에는 확대한 만큼 천천히 돈다
  yaw += lim(e.movementX) * 0.0025 * OPT.sens;
  pitch = Math.max(-1.3, Math.min(1.3, pitch - lim(e.movementY) * 0.0025 * OPT.sens));
});
cv.addEventListener('mousedown', e => {
  if (bending() && e.button !== 1) return bendGo(e.button ? 1 : -1);
  if (bowing() && e.button !== 1) { audio(); if (e.button) me.bow = false; else bowHold(); return; } // 한울의 활: 왼쪽 클릭은 누르면 당기고 떼면 쏘기, 오른쪽 클릭은 내리기
  if (lawing() && e.button !== 1) { audio(); return lawGo(!e.button); }
  if (e.button === 1) { e.preventDefault(); mark(); } // 휠 클릭: 바라보는 곳에 위치 핑
  if (pickOn() && e.button !== 1) { if (e.button === 0) { audio(); cast(pickMap.key); } else pickMap = null; return; } // 지도에서 왼쪽 클릭은 쓰기, 오른쪽 클릭은 닫기
  if (plan && e.button !== 1) { audio(); if (e.button) send({ t: 'plan' }); else planDown(); return; } // 작전 지도에서 끌면 선, 오른쪽 클릭은 마지막 선 지우기
  if (e.button === 2) mouse.right = true; // 오른쪽 버튼을 누르고 있는 동안 저격총 줌
  if (e.button !== 0) return;
  mouse.down = true; audio();
  if (spec) return; // 관전하는 창의 누르기는 위의 pointerup이 맡는다
  if (!ADMIN && S && S.my && !S.my.al) { // 죽어 있으면 클릭으로 다음 팀원 화면
    const m = [...others].filter(([, q]) => q.t === S.my.t).map(([id]) => id);
    follow = m[(m.indexOf(follow) + 1) % m.length] ?? null;
  }
});
// 마우스 고정: 경기 화면에서 아무 곳이나 클릭하거나 조작 키를 누르면 걸린다 (브라우저 규칙상 클릭이나 키 입력 순간에만 가능).
// ESC로 풀었거나 다른 창에 다녀온 뒤에도 다음 클릭/키 입력에 다시 걸린다.
function grab(e) {
  if (TOUCH || locked || ADMIN || spec || lobbyOpen || $('menu').open || tut?.end || saga?.busy || !S || e.code === 'Escape' || e.target.closest('button, input, select, a')) return;
  if (!shopOn()) try { Promise.resolve(cv.requestPointerLock()).catch(() => {}); } catch {}
  // 앉기(Ctrl)와 W를 함께 누르면 브라우저가 탭을 닫는다. 전체 화면에서만 그 키를 게임이 받을 수 있다 (안 되는 브라우저는 아래 beforeunload가 막는다)
  if (!document.fullscreenElement) try { document.documentElement.requestFullscreen().then(() => navigator.keyboard?.lock(['ControlLeft', 'KeyW', 'KeyT', 'KeyN'])).catch(() => {}); } catch {}
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && shopOn() && !TOUCH && !tut && document.hasFocus()) openMenu(); }); // 전체 화면의 Esc도 브라우저가 가져간다. 무기고에서는 고정이 이미 풀려 있어 이것으로 안다
addEventListener('beforeunload', e => { if (keys.has('ControlLeft')) e.preventDefault(); }); // 앉은 채 탭이 닫히려 하면 한 번 물어본다
document.addEventListener('mousedown', grab); document.addEventListener('keydown', grab);
document.addEventListener('mouseleave', e => { if ($('menu').open || shopOn() || pickOn() || plan) return; if (e.clientX <= 0) mouse.nx = -1; else if (e.clientX >= innerWidth - 1) mouse.nx = 1; }); // 밖으로 나간 쪽으로 계속 회전
addEventListener('mouseup', e => { if (e.button === 2) mouse.right = false; else { mouse.down = false; bowFree(); planUp(); } });
// 조준(오른쪽 버튼, 터치는 줌 버튼): 모든 총에서 된다. 화면이 확대되고 탄이 덜 퍼지는 대신 느리게 걷는다. 저격총만 조준경이 뜬다.
const AIMFOV = { pistol: 62, burst: 62, magnum: 56, smg: 58, shotgun: 64, carbine: 50, rifle: 46, dmr: 32, lmg: 54, sniper: 22, smgb: 52, shotgunb: 64, rifleb: 48, lmgb: 56, sniperb: 30 }; // 총마다 다른 확대 (기본 시야각 75)
const aiming = () => mouse.right && !finNow?.sky && !me.knife && me.rl <= 0 && S && S.my && S.my.al && playing();
const hasScope = w => kin(w) === 'sniper' || w === 'dmr', scoped = () => aiming() && hasScope(me.w); // 조준경 달린 총
cv.addEventListener('contextmenu', e => e.preventDefault());
let radio = false, bigMap = false; // 팀 신호 목록, 큰 지도가 열려 있는지
function say(i) { if (S && S.my && S.my.t != null && S.ph !== 'lobby') { send({ t: 'say', i }); play('radio', 0.9); note(S.my.n + ': ' + SAYS[i]); } }
let wheelAt = 0; cv.addEventListener('wheel', e => { e.preventDefault(); if (Math.abs(e.deltaY) < 50 || performance.now() - wheelAt < 120) return; wheelAt = performance.now();
  const n = slotNow() + Math.sign(e.deltaY); if (n < 4 && n > (gunIn(1) ? 0 : 1)) hold(n); }, { passive: false }); // 휠 아래로 주무기, 권총, 칼 차례. 트랙패드가 살짝 밀린 것은 무시
const MOVE = { KeyW: [1, 0], KeyS: [-1, 0], KeyD: [0, 1], KeyA: [0, -1], ArrowUp: [1, 0], ArrowDown: [-1, 0] };
const TURN = { ArrowLeft: -1, ArrowRight: 1 }; // 트랙패드로 돌리기 불편할 때를 위한 키보드 회전
function inspect() { insT = me.rl > 0 ? 0 : performance.now(); const n = SKINS[((me.knife ? bag.eq.knife : S?.my?.sk) || 0) - 1]; if (n?.snd && n.deco !== 'ram' && n.t < 6) setTimeout(() => insT && tone(.14, .5, n.snd[0], n.snd[1], n.snd[2]), 900); const show = 'x_' + n?.deco + 'show' + (n?.t > 5 ? S.my?.rq || 0 : ''); if (insT && SB[show]) { showing?.stop(); showing = play(show, 1.1); } else if (n?.deco === 'dragon') setTimeout(() => insT && play('roar', 1.1), 3300); } // 총 살펴보기 (Y)
addEventListener('keydown', e => {
  if(lobbyOpen && !ADMIN){ if(e.code==='Escape'){if(pull)pullNext(true);else{const d=barShut();if(d)d.firstElementChild.focus();else openView('home');}}return; }
  if ($('menu').open || e.target.tagName === 'INPUT') return;
  if (pickOn() && !e.repeat && ['Escape', 'Key' + pickMap.key, 'KeyM'].includes(e.code)) { e.preventDefault(); pickMap = null; return; } // 고르는 지도 닫기
  if (plan && !e.repeat && ['Escape', 'KeyM', 'KeyB'].includes(e.code)) { e.preventDefault(); if (e.code === 'KeyB') shopShut = false; return planClose(); } // 작전 지도 닫기. B는 바로 무기고로
  if (e.code === 'Escape') { e.preventDefault(); return openMenu(); } // 막지 않으면 같은 Esc가 방금 연 메뉴를 닫는다
  if (S && seeing() && S.ph !== 'lobby' && !e.ctrlKey && !e.metaKey && !e.altKey) { audio(); return watchKey(e); }
  audio();
  if (e.ctrlKey && !ADMIN) e.preventDefault(); // 앉은 채 누른 키가 새로 고침, 저장, 찾기가 되지 않게
  if (MOVE[e.code] || TURN[e.code] || e.code === 'Space' || e.code === 'KeyF' || e.code === 'Tab' || e.code === 'KeyV' || e.code === 'ControlLeft' || e.code === 'Digit4' || e.code.startsWith('Shift')) { keys.add(e.code); e.preventDefault(); }
  if (e.repeat) return;
  const ab = { KeyQ: 'Q', KeyE: 'E', KeyC: 'C', KeyX: 'X' }[e.code]; if (ab) cast(ab);
  if (e.code === 'BracketLeft' || e.code === 'BracketRight') { // 경기 중 감도 조절
    const up = e.code === 'BracketRight', st = OPT.sens < 0.1 || !up && OPT.sens === 0.1 ? 0.01 : 0.1; // 0.1 아래에서는 0.01씩
    setSens(OPT.sens + (up ? st : -st)); note('마우스 감도 ' + OPT.sens.toFixed(2));
  }
  const num = e.code.startsWith('Digit') ? +e.code[5] : 0;
  if (e.code === 'Period' || e.code === 'Comma') radio = !radio; // 팀 신호 목록 여닫기
  if (radio && num) { radio = false; if (num <= SAYS.length) say(num - 1); return; }
  if (num && num < 4 && lawing()) { me.law.k = num - 1; return lawGo(true); }
  if (num && num < 4 && !shopOn()) hold(num); // 1 주무기, 2 권총, 3 칼
  if (e.code === 'KeyZ') mark();
  if (e.code === 'Enter' && tut && !tut.end) $('tutSkip').click();
  if (e.code === 'KeyM' && !planOpen()) bigMap = !bigMap; // 준비 시간에는 작전을 그리는 지도가 열린다
  if (e.code === 'KeyB' && S) { if (S.qk?.k === 'gg') note('총 릴레이에서는 처치할 때마다 총이 저절로 바뀝니다'); else if (inPr()) note('숨바꼭질에서는 술래만 권총을 씁니다'); else if (S.ph === 'prep') { shopShut = !shopShut; shopUI(); } else if (inBs()) note('보스전에서는 준비 시간에만 총을 고릅니다'); else if (inGt()) note('거인 술래잡기에서는 준비 시간에만 총을 고릅니다'); else if (S.qk && S.ph === 'live') { shopQ = !shopQ; shopUI(); } else note('무기고는 준비 시간에만 열 수 있습니다'); }
  if (e.code === 'KeyY' && !shopOn()) inspect();
  if (e.code === 'KeyG' && !S?.qk) send(shopOn() ? { t: 'sell' } : { t: 'drop', m: me.ammo }); // 무기고에서는 방금 산 총 되팔기, 경기 중에는 총 버리기 (팀원에게 주기)
  if (e.code === 'KeyR' && !myMon() && !numbed() && me.rl <= 0 && me.ammo < WEAPONS[me.w].mag) me.rl = WEAPONS[me.w].rl * (palOn(myId, 2) ? .6 : 1);
  if (e.code === 'Space' && me.rope) { me.rope = null; me.vz = 60; }
  else if (e.code === 'Space' && hanging()) me.unh = 1;
  else if (e.code === 'Space' && me.gnd && playing() && S.my && S.my.al && me.prog === 0 && !me.braced && !(myFl() & (FL.root | FL.hvy | FL.knl)) && !pressed(me) && !burrowed(myId)) { me.vz = 150; play('jump', 0.6, 0, { rate: jit() }); } // 점프 (무게 추에 맞으면 못 뜀)
  const buy = SHELF[SHOPKEY.indexOf(e.code)]; // 총은 숫자 키 1~9, 0, 방탄복은 Y U, 스킬은 J K L (Shift를 누르고 있어도 같은 키)
  if (buy && shopOn()) { if (e.shiftKey) shopPick(buy, true); else shopTap(buy); }
  if (e.code === 'KeyT' && !S?.qk) { if (shopOn()) askKey(); else if (S && S.car === myId && S.ph === 'live') send({ t: 'ddrop' }); } // 경기 중에는 장치 버리기
  if (e.code === 'KeyH' && S && S.ph === 'prep' && S.my && S.my.t != null) giveKey(); // 무기고를 닫아 두어도 된다
  if (e.code === 'KeyP' && S && S.my && S.my.t != null && S.ph !== 'lobby') { // 항복 투표
    if (S.qk) note('빠른 모드에는 항복 투표가 없습니다'); else if (S.rd >= 4 && S.sc[S.my.t] < S.sc[1 - S.my.t]) send({ t: 'ff' }); else note('항복 투표는 4라운드부터, 지고 있을 때만 할 수 있습니다');
  }
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => { planUp(); me.bowAt = 0; keys.clear(); mouse.down = mouse.right = false; });

