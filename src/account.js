// ---- 계정: 서버의 accounts.js와 짝. 서버에 저장소가 없거나 서버 없는 연습판이면 아무것도 보이지 않는다 ----
async function api(name, body) {
  const r = await fetch(SRV + '/api/' + name, { method: 'POST', body: JSON.stringify(body) }), o = await r.json();
  if (!r.ok) throw Object.assign(new Error(o.err), { code: r.status }); return o;
}
let pushing = false;
async function pushBag() { // 끼운 것과 도전 과제가 바뀔 때마다 계정에 올린다(코어와 가진 것은 서버가 받지 않는다). 연결이 끊겼으면 될 때까지 다시 한다
  if (!acct) return; acct.up = 1; store('acct', acct); if (pushing) return; pushing = true;
  for (let a; (a = acct) && a.up;) {
    a.up = 0;
    try { await api('save', { tok: a.tok, bag }); if (acct === a) store('acct', a); }
    catch (e) { a.up = 1; if (e.code === 401) { if (acct === a) signOut(e.message); } else await new Promise(ok => setTimeout(ok, 5000)); }
  }
  pushing = false;
}
function setBag(b) { peek = null; ctDirty = false; lastSig = ''; Object.assign(bag, { c: 0, own: {}, ch: {}, eq: {}, cs: {}, n: {}, cd: 1, tt: 1, last: 0, fu: 0, tk: 0, dr: 0, tg: {}, pk: 0, nw: [], wn: [], ds: [], my: [] }, b); if (b) store(bagKey(), bag); else loadBag(); rec = rk = null; $('rankS').querySelector('[data-by=map]')?.remove(); if (rankBy === 'map') rankBy = 'rr'; recUI(); loadRec(); quest = null; loadQuest(); passV = null; passSn = undefined; loadPass(); sendSkins(); photoJobs.length = 0; if (lobbyPanel.dataset.view === 'armory') armoryUI(); else giftUI(); if (lobbyPanel.dataset.view === 'deals') dealUI(); if (lobbyPanel.dataset.view === 'mart') openView('mart'); else martUI(); storyUI(); tutEnd(); tutClaim(); }
