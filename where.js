// 온라인 게임 서버가 있는 곳. on만 바꿔 main에 합치면 화면(src/state.js의 SRV)과 두 서버(neon.js)가 함께 따라온다: 켜진 쪽만 경기를 맡고, 나머지는 사람을 새 화면으로 보내기만 한다
module.exports = { on: 'render', at: { neon: 'https://br-shy-lab-bi9ukmjr-corelock.compute.c-5.ap-southeast-1.aws.neon.tech', render: 'https://corelock-q0tm.onrender.com' } };
