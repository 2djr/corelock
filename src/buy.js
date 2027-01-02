// ---- 상점: 준비 시간 동안 화면 아래에 뜬다. 카드를 누르거나 SHOPKEY의 키로 구매 ----
const SHELF = Object.keys(SHOP).filter(id => !TWIN[id]); // 상점의 칸. 두 번째 총은 짝과 한 칸에 든다
SHELF.forEach((id0, i) => {
  const cell = document.createElement('div'), two = [id0, twinOf(id0)].filter(id => WEAPONS[id] || id === id0); if (two[1]) cell.className = 'two'; if (!WEAPONS[id0]) cell.className = 'etc'; // 빠른 모드에서는 총만 고른다
  $('guns').append(cell);
  for (const id of two) {
    const b = document.createElement('button'), w = SHOP[id]; b.className = 'char'; b.dataset.w = id;
    for (const [tag, text] of [['b', `${id === id0 ? SHOPKEY[i].slice(-1) + '. ' : ''}${w.name}`], ['i', w.price ? w.price : '무료'], ['span', w.desc]]) {
      const el = document.createElement(tag); el.textContent = text; b.append(el);
    }
    b.onclick = e => shopPick(id, e.shiftKey); cell.append(b);
  }
});
$('sell').onclick = () => send({ t: 'sell' });
// 총 요청(T): 누르고 총을 고르면 팀에 알린다. 팀원은 H나 단추로 자기 크레딧을 내고 사 준다
let asking = false; const askSeen = new Set(); // 요청할 총을 고르는 중인지, 이미 알린 요청
const myAsk = () => (S.ask || []).find(a => a[0] === myId), asksOf = () => (S.ask || []).filter(a => a[0] !== myId);
const swapBack = id => { const [w, cr] = S.sl || []; return w && cr && w === twinOf(id) ? cr : 0; }; // 방금 산 총의 짝을 고르면 산 것을 되팔고 산다: 돌려받을 돈
function shopPick(id, gift) {
  if (S.qk) { if (WEAPONS[id]) { send({ t: 'buy', w: id }); if (S.ph === 'live') { play('buy', 0.9); if (TOUCH) { shopQ = false; shopUI(); } } } // 손가락 화면은 고르면 닫힌다
    return; }
  if (!asking && !gift && swapBack(id) && SHOP[id].price <= S.my.cr + swapBack(id)) send({ t: 'sell' });
  if (asking && WEAPONS[id]) { if (!SHOP[id].price || haveGun(id)) return; asking = false; send({ t: 'ask', w: id }); }
  else send(gift && WEAPONS[id] ? { t: 'buy', w: id, gift: 1 } : { t: 'buy', w: id });
}
// 숫자 키: 이어서 한 번 더 누르면 같은 칸의 다른 총. 첫 구매의 답이 오기 전에 눌렀으면 기다렸다가(want) 바꾼다
let tap = ['', 0], want = '';
function shopTap(id) {
  if (S.qk) return shopPick(S.qk.lo?.includes(id) && twinOf(id) || id);
  const two = twinOf(id), t = performance.now(), again = two && !asking && !haveGun(two) && (tap[0] === id && t - tap[1] < 1500 || haveGun(id) && swapBack(two));
  tap = [asking ? '' : id, t]; want = '';
  if (!again) shopPick(id); else if (haveGun(id) || SHOP[id].price > S.my.cr) shopPick(two); else want = two;
}
function askKey() { if (myAsk()) send({ t: 'ask' }); else asking = !asking; shopUI(); }
function giveKey() { // 가장 먼저 보이는, 살 수 있는 요청부터
  const all = asksOf(), a = all.find(([, w]) => WEAPONS[w].price <= S.my.cr);
  if (a) send({ t: 'askbuy', to: a[0], w: a[1] }); else note(all.length ? '크레딧이 모자라 사 줄 수 없습니다' : '팀원의 총 요청이 없습니다');
}
$('ask').onclick = askKey;
let shopState = '', shopShut = false; // shopShut: 이번 준비 시간에 B로 닫았는지
let shopQ = false; // 난전에서는 싸우는 중에도 B로 총을 고른다
const shopOn = () => !!(S && (S.ph === 'prep' ? !shopShut && S.qk?.k !== 'gg' && !inPr() : shopQ && S.qk?.k === 'dm' && S.ph === 'live') && S.my && S.my.t != null && !plan && performance.now() > lineEnd && !worldTurn());
function shopMouse(open) { // 무기고가 열리면 커서를 돌려주고 시점을 멈춘다. 닫히면 다시 고정한다 (게임이 스스로 푼 고정은 클릭 없이도 다시 걸린다)
  document.body.classList.toggle('shopping', open);
  if (!open) { lockAt = performance.now() + 400; return grab({ target: cv }); } // 고정이 걸릴 때까지 커서 자리로 시점이 돌지 않게
  mouse.nx = 0; mouse.down = mouse.right = false;
  if (locked) freeMouse();
}
function shopUI() {
  if (S.ph !== 'live') shopQ = false;
  if (S.ph !== 'prep') { plan = null; planSeen.clear(); shopShut = false; } // 다음 준비 시간에는 다시 저절로 열린다
  const open = shopOn(), nameOf = id => S.roster.find(p => p.id === id)?.n || '팀원'; if (!open) asking = false;
  if (want && (!open || performance.now() - tap[1] > 1500)) want = ''; if (want && swapBack(want)) { const w = want; want = ''; shopPick(w); }
  if (S.ph !== 'prep') askSeen.clear();
  else if (S.my?.t != null) for (const [id, w] of asksOf()) if (!askSeen.has(id + w)) { askSeen.add(id + w); note(`${nameOf(id)}: ${WEAPONS[w].name} 사 주세요! (H 키)`); play('radio', 0.9); }
  const state = open ? [S.my.cr,S.my.w,S.g2,S.my.ar,S.nx,S.sl,...S.sk,asking,S.ask,S.qk?.lo,S.qk&&S.ph].join('|') : '';
  if (state === shopState) return;
  shopState = state;
  $('shop').style.display = open ? 'block' : 'none';
  if (open !== document.body.classList.contains('shopping')) shopMouse(open);
  if (!open) return;
  $('shop').classList.toggle('free', !!S.qk);
  if (S.qk) { $('sell').hidden = $('ask').hidden = true; $('asks').replaceChildren(); $('credits').replaceChildren(tag('b', '', '모두 무료'), tag('span', '', S.ph === 'prep' ? inBs() ? '모두 방탄 50을 받고 시작합니다. 거신은 크니 기관총과 소총이 좋습니다' : inGt() ? '10초 동안 흩어진 뒤 한 명이 거인이 됩니다. 멀리서 쏠 총을 고르세요' : '주무기와 권총을 하나씩 듭니다' : '지금 고른 총은 다음에 다시 태어날 때 듭니다'), tag('small', '', '1–0 무기 (한 번 더 누르면 아래 총)　 B 닫기')); for (const b of document.querySelectorAll('[data-w]')) { b.disabled = false; b.classList.toggle('on', !!S.qk.lo?.includes(b.dataset.w)); } return; }
  $('ask').hidden = false;
  $('credits').replaceChildren(tag('b', '', S.my.cr + ' CR'), tag('small', '', (S.nx ? `이대로 지면 다음 라운드에 ${Math.min(9000, S.my.cr + S.nx)} CR` + (S.rd === 6 ? '' : `　 (살아서 지면 ${Math.min(9000, S.my.cr + 1000)} CR)`) : S.nx === 0 ? '다음 라운드에는 크레딧과 총이 처음으로 돌아갑니다. 지금 다 쓰세요' : '')), tag('small', '', '1–0 무기 (한 번 더 누르면 아래 총)　 Y U 방탄복　 J K L 스킬　 Shift + 숫자 선물　 B 닫기'));
  const [w, cr, was] = S.sl || []; $('sell').hidden = !w; if (w) $('sell').textContent = cr ? `G. ${WEAPONS[w].name} 되팔기　 +${cr} CR` : `G. ${was ? WEAPONS[was].name + ' 다시 들기' : WEAPONS[w].name + ' 돌려놓기'}`;
  const mine = myAsk(); $('ask').classList.toggle('on', asking); $('ask').textContent = mine ? `T. ${WEAPONS[mine[1]].name} 요청 중　 취소` : asking ? '요청할 총을 고르세요　 T 취소' : 'T. 팀원에게 총 요청';
  $('asks').replaceChildren(...asksOf().map(([id, w]) => { const b = document.createElement('button'); b.textContent = `H. ${nameOf(id)}에게 ${WEAPONS[w].name} 사 주기　 -${WEAPONS[w].price} CR`; b.disabled = WEAPONS[w].price > S.my.cr; b.onclick = () => send({ t: 'askbuy', to: id, w }); return b; }));
  for (const b of document.querySelectorAll('[data-w]')) {
    const id = b.dataset.w, own = WEAPONS[id] && haveGun(id) || (ARMOR[id] && S.my.ar === ARMOR[id].ar);
    b.classList.toggle('on', !!own); b.classList.toggle('poor', !own && SHOP[id].price > S.my.cr + swapBack(id));
    b.disabled = asking && WEAPONS[id] ? own || !SHOP[id].price : !own && (SHOP[id].price > S.my.cr + swapBack(id) || (ARMOR[id] && S.my.ar >= ARMOR[id].ar) || (SKBUY[id] && ((id === 'skE' && thief() || S.sk['QEC'.indexOf(id[2])] >= 3 || id === 'skE' && S.my.c === 'hanul'))));
  }
}

