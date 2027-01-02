const selection=document.querySelector('.selection');
let seenView=false; // 뒤로 가기를 누르면 게임을 떠나지 않고 바로 앞 화면으로 돌아간다
addEventListener('popstate',e=>{const v=e.state?.v||'home';openView(v,true);if(v==='den')DEN.open();});
function openView(name,back){
  if(!back&&(!seenView||name!==lobbyPanel.dataset.view)) history[seenView?'pushState':'replaceState']({v:name},'');seenView=true;
  if(name!=='den')DEN.close(); if(name!=='mart')MART.close(); martTurn=myTurn(); if(name==='mart'&&!martTurn)name='deals';
  lobbyPanel.dataset.view=name;
  if(name==='room'||name==='draft'){$(name==='room'?'stage':'draft').prepend(selection);mixBtnUI();}
  if(name==='armory'){look.k=(gradWait()?SKINS.findIndex(s=>s.ask)+1:giftLeft())||look.k;armoryUI();} if(name==='deals'){loadBag();skinSure='';dealUI();} if(name==='mart'){loadBag();skinSure='';MART.open();martUI();} if(name==='mine')mineUI(); if(name==='card')profUI(true); if(name==='rank')rankUI(); if(name==='paper')paperUI(); if(name==='social')socShow(); if(name==='quest')loadQuest(); if(name==='pass')loadPass(); if(name==='flag')setTimeout(flagOpen); if(name==='story'){SEASON.story($('storyL'));bookUI();storyUI();} if(name==='home'){storyUI();giftUI();tutClaim();if(acct&&Date.now()>questEnd)loadQuest();}
  for(const b of $('bar').querySelectorAll('[data-go]')) b.classList.toggle('active',b.dataset.go===(name==='mart'?'deals':name));
  $('acct').classList.toggle('active',name==='mine');
  for(const d of $('bar').querySelectorAll('details')) d.firstElementChild.classList.toggle('active',!!d.querySelector('.active:not(summary)'));
  if(name!=='home'&&callEnd===Infinity){callEnd=0;callUI();} // 새 아이디 안내는 첫 화면에만 (내 페이지에도 같은 글이 있다)
  $('lobby').scrollTop=0;
}
for(const b of lobbyPanel.querySelectorAll('[data-go]')) b.onclick=()=>openView(b.dataset.go);
const barShut=()=>{const d=$('bar').querySelector('details[open]');if(d)d.open=false;return d;}; // 위쪽 메뉴의 펼친 목록(더보기, 내 정보)
addEventListener('click',e=>{for(const d of $('bar').querySelectorAll('details[open]'))if(!d.contains(e.target)||e.target.closest('button'))d.open=false;});
// 시즌: 이야기와 예고 영상은 season.js
$('seasonEye').append(`${SEASON.n}　${SEASON.name}`);$('loginN').textContent=[SEASON.n,until(SEASON.end)].filter(Boolean).join(' · ');$('loginT').textContent=$('storyT').textContent=SEASON.name;$('storyP').textContent=SEASON.about;
const HOOK={stars:()=>gs||local&&!/[?&]solo=1/.test(location.search)?null:(loadBag(),bag.n),play:i=>{location.href='?solo=1&story='+i;},name:id=>CHARS[id].name,me:()=>acct?.id,sound:()=>{audio();return ac&&[ac,bus,OPT.vol*OPT.info];}};SEASON.hook(HOOK);
$('storyPlay').onclick=SEASON.trailer;if(!SEASON.trailer)$('storyPlay').remove();
function mixBtnUI(){loadBag();$('mixBtn').querySelector('small').textContent=mixGot();}
function bookUI(){loadBag();$('bookBtn').querySelector('small').textContent=SECRETS.total().join('/');}
$('bookBtn').onclick=()=>{loadBag();SECRETS.book($('secretBook'));};$('secretBook').querySelector('header button').onclick=()=>$('secretBook').close();
// 다음 시즌 예고편 첫 공개: PREMIERE(시즌 4는 PREMIERE4)부터 그 시즌이 열릴 때까지, 첫 화면보다 먼저 계정마다 한 번 튼다(bag.n.pv, 시즌 4는 pv4). 끝까지 보거나 건너뛰면 본 것으로 적는다. 로그인하지 않은 사람은 로그인 창이 닫힌 바로 뒤에 튼다
// 방 주소로 온 사람(대회 방, 중계, 초대, 매칭), 관리자, 혼자 하기, 하던 자리로 돌아온 사람은 막지 않는다. 내 컴퓨터에서는 ?premiere=2~4로 미리 본다
let debut = false; const PN = premiereOn(Date.now()), PV = PN > 2 ? 'pv' + PN : 'pv', nextTrailer = PN && !local && new Promise((ok, no) => { const s = document.createElement('script'); s.src = `season${PN}.js`; s.onload = () => { const two = window.seasonOf(window.seasonNext); two.hook(HOOK); ok(two); }; s.onerror = no; document.head.append(s); });
if (nextTrailer) nextTrailer.catch(() => {});
async function premiere(ok = true) { // ok: 틀어도 되는지 알려 주는 약속
  if (!nextTrailer || debut || bag.n[PV] || room !== 'main' || gs || seeking || !lobbyOpen || cameBack || seatBack || /[?&](q|admin)=/.test(location.search)) return;
  debut = true; try { const end = (await nextTrailer).trailer(null, Promise.resolve(ok)); bootEnd(); if (await end) { loadBag(); bag.n[PV] = 1; saveBag(); } } catch {} debut = false; bootEnd();
}
$('login').addEventListener('close', () => premiere());
{ const at = [S2AT, 0, S4AT, S5AT][SN - 1], tick = () => { const s = Math.max(0, Math.ceil((at - Date.now()) / 1000)), two = n => String(n % 60 | 0).padStart(2, '0'); $('till').lastChild.textContent = `${s / 86400 | 0}일 ${two(s / 3600 % 24)}:${two(s / 60)}:${two(s)}`; }; // 다음 시즌까지 남은 시간. 시즌 2에는 시즌 3까지 세지 않는다
  const small = matchMedia('(max-width:850px),(max-height:500px)'), put = () => small.matches ? $('seasonEye').append($('till')) : $('home').querySelector('.featured').prepend($('till')); // 휴대폰에서는 아래 상자가 화면 밖이라 맨 윗줄에 둔다
  if (at) { $('till').firstChild.textContent = `시즌 ${SN + 1}까지`; $('till').hidden = false; put(); small.onchange = put; tick(); setInterval(tick, 1000); } }
function storyGift(s,b){return [...STORY_CHAR[s]?[b.ch?.[STORY_CHAR[s]]&&!storyGot(b,s)?[`코어 ${CHAR_COST}`,`${CHARS[STORY_CHAR[s]].name}가 이미 있어서 대신`]:[`캐릭터 ${CHARS[STORY_CHAR[s]].name}`,'바로 쓸 수 있습니다']]:[],[`스킨 선택권 ${STORY_GIFT.skin}장`,'초월까지 원하는 총 스킨'],[`캐릭터 선택권 ${STORY_GIFT.char}장`,'원하는 캐릭터'],[`스킨 뽑기 ${STORY_GIFT.draw}번`,'무기고에서 무료로']];} // [받는 것, 설명]
function storyUI(){loadBag();const did=(s,i)=>bag.n?.[window.saga.key((s-1)*window.saga.PER+i)],ep=[0,1,2,3,4,5],left=s=>ep.findIndex(i=>!did(s,i)),panels=[...document.querySelectorAll('.storyGift')].filter(p=>+p.dataset.s<=SN),s=panels.map(p=>+p.dataset.s).find(s=>left(s)>=0),i=s?left(s):0; // s: 아직 다 안 깬 시즌. 새 시즌부터
  $('storyHome').querySelector('small').textContent=panels.some(p=>left(+p.dataset.s)<0&&!storyGot(bag,+p.dataset.s))?'받을 보상이 있어요':!s?'모두 깸':i?`시즌 ${s} ${i+1}화 이어 하기`:STORY_CHAR[s]&&!bag.ch?.[STORY_CHAR[s]]?`깨면 ${CHARS[STORY_CHAR[s]].name}와 초월 스킨`:'깨면 초월 스킨 선택권';
  // 여섯 화를 모두 깬 보상: 시즌마다 계정에 한 번. 이미 깬 사람도 여기서 받는다
  for(const p of document.querySelectorAll('.storyGift')){const s=+p.dataset.s,all=left(s)<0,n=ep.filter(i=>did(s,i)).length,got=!!acct&&storyGot(bag,s),b=p.querySelector('button');p.hidden=s>SN;p.classList.toggle('can',all&&!got);
    p.querySelector('b').textContent=got?'보상을 받았습니다':all?'여섯 화를 모두 깼습니다':`여섯 화를 모두 깨면 받습니다 · ${n} / 6화`;
    p.querySelector('ul').replaceChildren(...storyGift(s,bag).map(([a,c])=>{const l=document.createElement('li'),m=document.createElement('small');m.textContent=c;l.append(a,m);return l;}));
    b.textContent=!acct?'로그인하기':got?'스킨 고르러 가기':'보상 받기';b.hidden=acct?got?!chooseLeft(bag):!all:$('acct').hidden;
    b.onclick=!acct?openLogin:got?()=>{openView('armory');look.k=SKINS.findIndex((s,k)=>s.t===5&&canChoose(bag,k+1,kin(look.w)))+1||look.k;armoryUI();}:()=>storyClaim(s,b);}}
async function storyClaim(s,b){ // 방금 깬 기록이 서버에 먼저 올라가 있어야 준다
  const a=acct,what=storyGift(s,bag).map(g=>g[0]).join(', ');b.disabled=true;
  try{loadBag();await api('save',{tok:a.tok,bag});if(acct===a&&await buy({op:'story',s})){play('coins');call1(what+'을 받았습니다.');}}
  catch(e){if(e.code===401&&acct===a)signOut(e.message);else call1(e.code?e.message:'서버에 연결하지 못했습니다. 잠시 뒤 다시 해 주세요.');}
  b.disabled=false;storyUI();giftUI();}
$('storyHome').onclick=()=>{openView('story');if([1,2].some(s=>storyDone(bag,s)&&!storyGot(bag,s)))return;[...$('storyL').querySelectorAll('.go:enabled')].find(b=>b.textContent==='플레이')?.scrollIntoView({block:'center'});}; // 아직 안 깬 화가 보이게
const SOLO=local&&/[?&]solo=1/.test(location.search); // AI 연습전(?solo=1). 첫 화면 단추는 온라인과 똑같다: 플레이는 온라인으로 돌아가고, AI 연습전은 연습 화면을 연다
$('enter').onclick=()=>SOLO?location.search=room==='main'?'?go=play':'?room='+encodeURIComponent(room):openView(local?'draft':S&&inRoom()?'room':'play');
$('modeBtn').textContent=local&&!SOLO||gs?'조작 안내':'AI 연습전';
$('modeBtn').onclick=()=>{if(SOLO)openView('draft');else if(local||gs)openView('guide');else $('tosolo').click();};
if(!local)$('console').style.display='none';
if(local&&!SOLO)$('enter').firstChild.textContent='연습 플레이';
for(const pair of ['이동|W A S D','점프 · 걷기 · 앉기|Space · Shift · Ctrl','사격 · 조준|좌클릭 · 우클릭','재장전 · 총 버리기|R · G','장치 버리기|T','총 살펴보기|Y','떨어진 총 바꿔 들기|총 앞에서 F','주무기 · 권총 · 칼|1 · 2 · 3 (휠로도 전환)','위치 핑|Z · 휠 클릭','무기고 여닫기 · 큰 지도|B · M','팀 작전 그리기|준비 시간에 M','산 총 되팔기|무기고에서 G','총 요청 · 사 주기|무기고에서 T 누르고 숫자 · H','스킬 · 필살기|Q E C · X','장치 설치 · 해체|4 또는 F 길게 · F 길게','점수판|Tab','메뉴 · 경기 나가기|Esc','팀 신호 · 항복 투표|. 누르고 1~4 · P','감도 조절 · 시점 회전|[ ] · ← →']){
  const [label,key]=pair.split('|');const row=document.createElement('div');row.innerHTML=label+'<b>'+key+'</b>';document.querySelector('.manual').append(row);
}
openView(/[?&](q=|go=play)/.test(location.search)?'play':/[?&]go=story/.test(location.search)?'story':/[?&]go=flag/.test(location.search)?'flag':!/[?&]room=/.test(location.search)?'home':local?'draft':'room');
$('roles').firstChild.click(); recUI();
for (const b of document.querySelectorAll('[data-team]')) b.onclick = () => { sel.team = +b.dataset.team; pick(); };
let lastSig = '', lobbyOpen = true, wasPlay = false, seated = null; // seated: 자동으로 팀에 앉힌 적이 있는 내 번호. 방장이 뺀 사람을 다시 앉히지 않는다
function lobbyUI() {
  if (ADMIN) { lobbyOpen = false; $('lobby').style.display = 'none'; return tvOn() ? undefined : adminUI(); }
  if (spec && (S.ph === 'lobby' || S.my?.t != null)) spec = false;
  lobbyOpen = !spec && (S.ph === 'lobby' || !S.my || S.my.t == null); document.body.classList.toggle('qk', !!S.qk); document.body.classList.toggle('dm', S.qk?.k === 'dm'); document.body.classList.toggle('gt', S.qk?.k === 'gt' || S.qk?.k === 'bs'); document.body.classList.toggle('bs', S.qk?.k === 'bs'); if (lobbyOpen && $('menu').open) $('menu').close();
  $('lobby').style.display = lobbyOpen ? 'flex' : 'none';
  if (!lobbyOpen) { wasPlay = true; if ($('login').open && !tut?.end) $('login').close(); if ($('news').open) $('news').close(); if (!SAGA) SEASON.shut(); return; }
  if (document.pointerLockElement) document.exitPointerLock();
  const mine = S.my && S.my.t != null;
  if (local) { put($('status'), 'AI 연습전　 /　 ' + (soloMode ? '3 대 3' : '2 대 2')); modeUI(document.querySelector('#solobox .modes'), soloMode, true); }
  else {
    if (wasPlay && S.ph === 'lobby' && mine) openView('room'); // 경기가 끝나면 다 같이 대기방으로
    if (S.war) { if (S.ph === 'lobby' && !mine && S.war.me >= 0 && seated !== myId) { seated = myId; sel.team = S.war.me; pick(); } } // 클랜전은 우리 클랜 자리로
    else if (S.mm) { if (!mine && S.mm.me >= 0 && S.mm.st < 2 && seated !== myId) { seated = myId; pick(); } } // 빠른 매칭: 정해진 팀으로. 경기 중에 새로 고쳤어도 다시 앉는다
    else if (S.free && !S.cup && S.ph === 'lobby' && !mine && seated !== myId) { seated = myId; const n = t => S.roster.filter(o => o.t === t).length; sel.team = n(1) < n(0) ? 1 : 0; pick(); } // 학생 방에 들어오면 사람이 적은 팀에 앉힌다
  }
  wasPlay = false; if (!mine) newsUI();
  const sig = JSON.stringify([S.roster.map(o => [o.id, o.n, o.t, o.c, o.ok, o.lg]), S.ph, S.host, S.pick, S.md, S.sc, S.mm && [S.mm.st, S.mm.me, S.mm.rt, S.mm.at, S.mm.ban, S.mm.v], S.bp, S.bpk && [S.bpk.me, S.bpk.at, S.bpk.ban, S.bpk.v]]);
  if (draft()) mmTurn();
  if (sig === lastSig) return; lastSig = sig;
  if (!local) roomUI();
  for (const t of [0, 1]) {
    const ul = $('t' + t); ul.textContent = '';
    for (const o of S.roster.filter(o => o.t === t)) {
      const li = document.createElement('li');
      li.textContent = `${o.n} (${CHARS[o.c].name})${o.id === myId ? ' ← 나' : ''}`; ul.append(li);
    }
  }
  for(const b of document.querySelectorAll('[data-team]')) b.classList.toggle('on',mine&&Number(b.dataset.team)===S.my.t);
  if (mine) sel.char = S.my.c; // 서버가 정해 준 캐릭터 (같은 팀에서 겹치면 바뀔 수 있음)
  if (!owned(sel.char)) { const c = [...FREE_CHARS, ...rosterIds].find(c => owned(c) && !banned(c) && !taken(c)); if (c) { sel.char = c; pick(); } } // 로그아웃하거나 다른 계정으로 바꿔 이제 내 것이 아니면 기본 캐릭터로. 밴 때문에 내 캐릭터가 하나도 안 남으면 서버가 준 캐릭터를 이번 경기만 쓴다
  $('chars').classList.toggle('ban', banning());
  for (const b of document.querySelectorAll('[data-char]')) {
    const id = b.dataset.char;
    const v = banning() ? Object.values(draft().v || {}).filter(c => c === id).length : 0, no = banned(id) && !S.mm?.st; b.classList.toggle('no', no); b.classList.toggle('vote', !!v); if (v || no) b.dataset.v = no ? '밴' : v + '표'; else delete b.dataset.v;
    b.disabled = no || !banning() && owned(id) && taken(id); // 잠긴 캐릭터는 팀원이 쓰고 있어도 구경하고 살 수 있다
  }
  markSel();
}
