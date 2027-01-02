// 비밀 임무: 규칙은 rules.js의 TASKS(같은 차례). 받은 사람에게만 지도 아래에, 상점이 열려 있으면 상점 위쪽에 보인다. 해내면 같은 자리에서 우리 팀 모두에게 알린다
const TASK_N = ['이번 라운드의 첫 킬 하기', '머리를 맞혀 한 명 쓰러뜨리기', '필살기 구슬 하나 먹기', '5미터 안에서 한 명 쓰러뜨리기', '등 뒤에서 한 명 쓰러뜨리기', '권총으로 한 명 쓰러뜨리기', '한 라운드에 두 명 쓰러뜨리기', '칼로 한 명 쓰러뜨리기'];
const taskPay = cr => cr ? `+${cr} CR` : '필살기 점수 +1';
let taskPop = null, taskKey = '', taskRd = -1, taskLow = 0; // taskLow: 지도 아래 칸의 아래쪽. 팀원의 말은 그 밑에 적는다. taskPop: { v: [해낸 사람, 크레딧], t }
function taskDone(v, now) { taskPop = { v, t: now }; play('coins', .8, 0, { at: .25 }); }
function taskHud(now, y, free) { // free: 지도를 크게 보거나 점수판을 펴지 않았다
  const el = $('task'), shop = shopOn(), on = S.my?.t != null && !tut && !SAGA && !LAB && free && now > lineEnd, lk = finNow || lastNow;
  if (taskPop && lk) taskPop.t = now; // 마무리와 느린 화면이 끝난 뒤에 보여 준다
  if (taskPop && now - taskPop.t > 4200) taskPop = null;
  const m = S.ms, live = m && !m[2] && S.my?.al && ['prep', 'live', 'planted'].includes(S.ph), rows = !on || lk ? null
    : taskPop ? [taskPop.v[0] === myId ? '비밀 임무 성공!' : `${S.roster.find(o => o.id === taskPop.v[0])?.n || '팀원'} 님 비밀 임무 성공!`, `우리 팀 모두 ${taskPay(taskPop.v[1])}`, '']
    : live ? [m[3] ? '비밀 임무 · 기회를 놓쳤습니다' : '비밀 임무 · 나에게만 보입니다', TASK_N[m[0]], m[3] ? '' : `해내면 우리 팀 모두 ${taskPay(m[1])}`] : null;
  const key = rows ? [...rows, shop].join('|') : ''; taskLow = rows && !shop ? y + 92 : 0; if (taskLow) el.style.top = y + 'px';
  if (key === taskKey) return; taskKey = key; el.className = ''; if (!rows) return;
  if (el.parentNode !== (shop ? $('shop') : document.body)) (shop ? $('shop') : document.body).append(el);
  el.replaceChildren(...['small', 'b', 'span'].map((t, i) => { const e = document.createElement(t); e.textContent = rows[i]; return e; }));
  const fresh = !taskPop && taskRd !== S.sp; if (fresh) { taskRd = S.sp; play('radio', .7); }
  if (fresh || taskPop) void el.offsetWidth; el.className = 'on' + (taskPop ? ' won' : m[3] ? ' lost' : '') + (fresh || taskPop ? ' new' : '');
}
