const SECRETS = window.secrets(THREE, { pm, bake: bakeParts, sky: skyMat, emit: (...a) => emit(...a), n: () => bag.n, me: () => acct?.id, open: () => openMaps().map(e => e[0]), on: () => !tut && !LAB && !SAGA && room !== CUP }); // 맵마다 숨은 물건 셋과 비밀 수첩 (public/secrets.js)
const TOWER = window.tower(THREE, { sky: skyMat, paint: (...a) => { const t = paintCanvas(...a); t.colorSpace = THREE.SRGBColorSpace; return t; }, grad, stamp, win: paintWindow, emit: (...a) => emit(...a), pile: PARK.pile }); // 종탑 맵의 모습 (public/tower.js)
const ISLE = window.isle(THREE, { pm, bake: bakeParts, sky: skyMat, paint: (...a) => { const t = paintCanvas(...a); t.colorSpace = THREE.SRGBColorSpace; return t; }, grad, emit: (...a) => emit(...a), sound: (n, p) => at(n, p, 1000) }); // 고래섬 맵의 모습 (public/isle.js)
const WELL = window.well(THREE, { bake: bakeParts, sky: skyMat, paint: (...a) => { const t = paintCanvas(...a); t.colorSpace = THREE.SRGBColorSpace; return t; }, grad, pile: PARK.pile, emit: (...a) => emit(...a) }); // 등불 우물 맵의 모습 (public/well.js)
const YARD = window.yard(THREE, { sky: skyMat, paint: (...a) => { const t = paintCanvas(...a); t.colorSpace = THREE.SRGBColorSpace; return t; }, grad, pile: PARK.pile, emit: (...a) => emit(...a) }); // 운동장 맵의 모습 (public/yard.js)
function buildClassicMap(put) {
  const th = THEME[curMap], basic = color => new THREE.MeshBasicMaterial({ color });
  const floor = floorTex(curMap); floor.repeat.set(W/130,H/130); floor.anisotropy = 2; floor.userData.wk = 'floor';
  const ground = M.pit ? WELL.ground(M) : new THREE.PlaneGeometry(W,H).rotateX(-Math.PI/2); ground.setAttribute('uv1',ground.attributes.uv);
  const groundMat = mapSurface(floor); groundMat.lightMap = groundLight(curMap); groundMat.lightMapIntensity = Math.PI;
  (mapGroup.userData.ground = put(ground,groundMat,W/2,0,H/2)).renderOrder = 20;
  const walls = {points:[],colors:[],uv:[]}, crates = {points:[],colors:[],uv:[]};
  const houses = {points:[],colors:[],uv:[]}, blocks = [];
  const tiles = {points:[],colors:[],uv:[]}, planks = {points:[],colors:[],uv:[]}, bright = {points:[],colors:[],uv:[]}, layered = !!M.boxes;
  // 경사진 네 면을 한 지붕으로 묶는다. 계단으로 오르는 옥상은 비운다.
  function hipRoof(x,z,w,d,y) {
    const x0=x-3, x1=x+w+3, z0=z-3, z1=z+d+3;
    const rise = Math.min(46,Math.min(w,d)*.44);
    const a=[x0,y,z0], b=[x1,y,z0], c=[x1,y,z1], e=[x0,y,z1];
    const inset=Math.min(w,d)*.31;
    const p=[x+inset,y+rise,z+inset], q=[x+w-inset,y+rise,z+d-inset];
    function face(l,r,u,v,shade) {
      for (const pt of [l,r,u,u,r,v]) {
        tiles.points.push(...pt);
        tiles.colors.push(shade,shade,shade);
        if (l[1]===u[1]) tiles.uv.push(pt[0]/110,pt[2]/55);
        else tiles.uv.push((l[0]===r[0]?pt[2]:pt[0])/110,(pt[1]-y)/48);
      }
    }
    const t=[q[0],q[1],p[2]], f=[p[0],p[1],q[2]];
    face(a,b,p,t,.71); face(b,c,t,q,.92);
    face(c,e,q,f,1); face(e,a,f,p,.63);
    face(p,t,f,q,.85);
    // 처마 아래에서 보이는 어두운 테두리
    for (const [l,r] of [[a,b],[b,c],[c,e],[e,a]]) {
      face(l,r,[l[0],y-3,l[2]],[r[0],y-3,r[2]],.13);
    }
  }
  const a = unitBox.attributes, sunny = new THREE.Vector2(th.sun[0],th.sun[2]).normalize(), cool = new THREE.Color('#8f9ccb');
  // 면마다 해를 보는 정도에 따라 밝기를 정점에 굽는다. 그늘진 면은 푸르스름하다. kind: 담(walls) / 건물(houses) / 상자(crates)
  function box(x,z,w,d,h,tint,batch=walls,y0=0,top=null) {
    const {points,colors,uv} = batch, base = new THREE.Color(tint), color = new THREE.Color(), cap = new THREE.Color(top||'#4c5566');
    for (const slot of unitBox.groups) {
      const axis = slot.materialIndex >> 1, sign = slot.materialIndex & 1 ? -1 : 1;
      if (axis === 1 && sign < 0 && !y0 && batch !== houses) continue; // 땅에 닿은 밑면은 보이지 않는다
      if (axis === 1) color.copy(cap);
      else { const lit = Math.max(0,sign*(axis===0?sunny.x:sunny.y)); color.copy(base).multiply(new THREE.Color().lerpColors(cool,new THREE.Color('#ffffff'),.12+.88*Math.sqrt(lit))); }
      for (let i=slot.start; i<slot.start+slot.count; i++) {
        const j = unitBox.index.getX(i), px=x+w*(.5+a.position.getX(j)), py=y0+h*(.5+a.position.getY(j)), pz=z+d*(.5+a.position.getZ(j)), len=axis===0?d:w;
        points.push(px,py,pz); colors.push(color.r,color.g,color.b);
        if (batch===planks) uv.push(...(axis===1 ? [px/80,pz/80] : [(axis===0?pz:px)/80,py/80]));
        else if (axis === 1) uv.push(px/80,pz/80);
        else if (batch===houses) uv.push(a.uv.getX(j)*Math.max(1,Math.round(len/82))/2,py/WALLH);
        else if (batch===crates) uv.push(a.uv.getX(j)*Math.max(1,Math.round(len/64)),a.uv.getY(j)*Math.max(1,Math.round(h/50)));
        else uv.push(a.uv.getX(j)*len/80,py/WALLH);
      }
    }
  }
  const cuts = mapGroup.userData.cuts = [], cutBox = (x,z,w,d,h,tint,batch=walls,...o) => { const from = batch.points.length; box(x,z,w,d,h,tint,batch,...o); cuts.push({batch,from,to:batch.points.length,r:[x,z,w,d,0,0,'wall']}); }; // 제로가 열 수 있는 벽 (cutMap)
  const stained = i => ['#ffffff','#f3e6d8','#e6ecf4'][i%3], gable = th.house[3];
  M.walls.forEach((wl,i)=>{
    if (M.brk.includes(wl)) return; const [x,z,w,d] = wl; // 뚫리는 벽은 따로 그린다 (liveParts)
    const house = i>=4 && Math.min(w,d)>=75;
    if (house && Math.max(w,d)>120) {
      blocks.push({x,z,w,d,first:houses.points.length/3});
      cutBox(x,z,w,d,WALLH,curMap==='market'?MARKET.tint((x+w/2)/W):curMap==='yard'?YARD.side((x+w/2)/W):stained(i),houses);
      if (gable) hipRoof(x,z,w,d,WALLH);
      else { // 평평한 지붕: 난간과 환풍기
        for (const r of [[x-2,z-2,w+4,5],[x-2,z+d-3,w+4,5],[x-2,z-2,5,d+4],[x+w-3,z-2,5,d+4]]) cutBox(...r,7,th.wall[1],walls,WALLH);
        if (!M.hang) for (let k=0;k<Math.min(4,w*d/14000);k++) cutBox(x+w*(.2+.6*((k*.37+i*.21)%1))-14,z+d*(.25+.5*((k*.61+i*.13)%1))-11,28,22,16+k%2*12,k%2?'#aab3bd':'#7d8794',walls,WALLH,'#8a939e');
      }
    } else if (i>=4 && Math.min(w,d)>=55 && Math.max(w,d)<=156) cutBox(x,z,w,d,WALLH,'#ffffff',crates);
    else (i<4?box:cutBox)(x,z,w,d,WALLH,i<4?th.edge[1]:'#ffffff');
  });
  const rail = M.pit ? '#c99a4e' : '#d9583a'; // 헤븐 난간의 띠
  for (const [x,z,w,d,h,dir] of M.plats) {
    if (!dir) { if (h>48) box(x-1,z-1,w+2,d+2,6,rail,walls,h-9,rail); box(x,z,w,d,h,h>48?'#d9e2ec':'#ffffff',(layered||h<40)&&Math.min(w,d)>30?crates:walls,0,layered?'#a8845f':h<40?'#8c97a6':h>48?rail:'#a9b2bd'); continue; }
    const alongX = dir==='e'||dir==='w';
    for (let i=0;i<8;i++) {
      const k = dir==='e'||dir==='s'?i:7-i;
      box(x+(alongX?w*k/8:0),z+(alongX?0:d*k/8),alongX?w/8:w,alongX?d:d/8,h*(i+1)/8,layered?'#c9b094':'#ffffff',layered?planks:walls,0,layered?(i%2?'#ffffff':'#d8c4ac'):i%2?'#b9c0c9':'#a4acb7');
    }
  }
  if (M.boards) { // 연습장: 사격선과 5m마다 그은 바닥 눈금, 과녁
    const x0 = M.atk[0]; const line = (x,w,c) => box(x,82,w,684,.6,c,bright,0,c); line(x0+26,7,'#ffcf5c'); for (let m=5;m<=45;m+=5) line(x0+m*20,m%10?2:4,m%10?'#8fa9b3':'#2fb3a6'); drawBatch(bright,clothTex());
    const face = new THREE.PlaneGeometry(94,94).rotateY(-Math.PI/2), map = paintCanvas(512,512,94,94,x => { // 과녁: 가운데가 선 사람의 눈높이. 위로 솟는 것을 읽도록 세로 눈금을 둔다
      x.fillStyle='#f7f4ea'; x.fillRect(0,0,94,94); x.strokeStyle='rgba(33,66,77,.16)'; x.lineWidth=.4; for (let i=7;i<94;i+=10) { x.strokeRect(i,-1,0,96); x.strokeRect(-1,i-3,96,0); }
      const cy=97-EYE; for (const [r,c] of [[27,'#cfe6e4'],[21,'#8fcfc8'],[15,'#2fb3a6'],[9,'#ffcf5c'],[4,'#e2573f']]) { x.fillStyle=c; x.beginPath(); x.arc(47,cy,r,0,7); x.fill(); x.strokeStyle='rgba(20,40,50,.5)'; x.lineWidth=.5; x.stroke(); }
      x.strokeStyle='rgba(20,40,50,.55)'; x.lineWidth=.6; x.beginPath(); x.moveTo(47,2); x.lineTo(47,cy); x.stroke(); for (let y=cy-35;y>3;y-=5) { x.beginPath(); x.moveTo(44,y); x.lineTo(50,y); x.stroke(); }
      x.strokeStyle='#21424d'; x.lineWidth=3; x.strokeRect(1.5,1.5,91,91); });
    const all = new THREE.InstancedMesh(face,mapSurface(map),M.boards.length), at = new THREE.Matrix4(); all.frustumCulled = false; mapGroup.add(all);
    M.boards.forEach(([x,z,m],i) => { all.setMatrixAt(i,at.makeTranslation(x-.6,50,z)); const tag = label(m+'m','#ffd166',2.4); tag.position.set(x,WALLH+14,z); mapGroup.add(tag); });
  }
  // 층이 있는 맵: 2층 마루와 들보, 난간, 층마다 다른 벽, 로프, 등불, 널어놓은 천
  if (layered) {
    for (const [x,z,w,d,y0,y1,kind] of M.boxes) {
      if (kind==='wall') cutBox(x,z,w,d,y1-y0,'#ffffff',walls,y0,'#c9a888');
      else if (kind==='beam') box(x,z,w,d,y1-y0,'#ffffff',crates,y0,'#8c7560');
      else if (kind==='rail') { box(x,z,w,d,y1-y0-3,'#8a5f44',planks,y0); box(x-1.5,z-1.5,w+3,d+3,3,'#d9a05c',planks,y1-3,'#ffd9a0'); }
      else { box(x,z,w,d,y1-y0,'#8a5f44',planks,y0,'#ffffff');
        const n = Math.floor(Math.max(w,d)/130), across = w>=d; for (let i=1;i<=n;i++) box(across?x+w*i/(n+1)-5:x,across?z:z+d*i/(n+1)-5,across?10:w,across?d:10,6,'#7a5238',planks,y0-6,'#7a5238'); }
    }
    const dark = '#4a3226', glow = (cx,cy,cz,w,h,d,col) => box(cx-w/2,cz-d/2,w,d,h,col,bright,cy-h/2,col); // 등불과 로프는 한 덩어리로
    for (const [x,z] of lampsOf()) { if (M.boxes.some(b=>b[6]==='deck'&&x>b[0]&&x<b[0]+b[2]&&z>b[1]&&z<b[1]+b[3])) glow(x,67,z,26,3,9,'#ffdf9c'); }
    for (const r of M.ropes||[]) { if (r.drop) continue;
      const [a,b] = [r.p[0],r.p[r.p.length-1]], dx=b[0]-a[0], dz=b[1]-a[1], l=Math.hypot(dx,dz), ux=dx/l, uz=dz/l;
      if (r.zip) { const y = r.p[1][2]+44; glow((a[0]+b[0])/2,y,(a[1]+b[1])/2,Math.abs(dx)+3,3,Math.abs(dz)+3,'#ffb347');
        for (const [p,s] of [[a,-1],[b,1]]) { box(p[0]+ux*s*10-4+Math.abs(uz)*16,p[1]+uz*s*10-4+Math.abs(ux)*16,8,8,WALLH-DECK,dark,planks,DECK); box(p[0]+ux*s*10-4,p[1]+uz*s*10-4,uz?24:8,ux?24:8,5,dark,planks,y-2); } continue; }
      const top = 146, arm = 145; glow(a[0],top/2,a[1],3,top,3,'#ffb347'); glow(a[0],2.5,a[1],9,5,9,'#ffc56b'); for (let y=22;y<top;y+=22) glow(a[0],y,a[1],5.4,3,5.4,'#ffd08a');
      box(Math.min(a[0]-ux*8,a[0]+ux*arm)-3,Math.min(a[1]-uz*8,a[1]+uz*arm)-3,Math.abs(ux)*(arm+8)+6,Math.abs(uz)*(arm+8)+6,6,dark,planks,top-3); }
    const cloth = {points:[],colors:[],uv:[]}, hang = (x,z,w,y1,h,col,alongX) => { const c = new THREE.Color(col), dim = c.clone().multiplyScalar(.62), n = 4; // 물들인 천: 아래로 갈수록 살짝 접힌다
      for (let i=0;i<n;i++) { const at = k => { const o = Math.sin(k*2.4+x+z)*3; return alongX ? [x+w*k/n,z+o] : [x+o,z+w*k/n]; }, [ax,az]=at(i), [bx,bz]=at(i+1), sh=.86+.14*Math.sin(i*2.1+x);
        for (const [px,pz,t] of [[ax,az,0],[ax,az,1],[bx,bz,0],[bx,bz,0],[ax,az,1],[bx,bz,1]]) { const q = t?dim:c; cloth.points.push(px,y1-h*t,pz); cloth.colors.push(q.r*sh,q.g*sh,q.b*sh); cloth.uv.push((alongX?px:pz)/80,t*.9); } } };
    for (const [x,z,w,y,h,col,ax] of M.cloths||[]) hang(x,z,w,y,h,col,ax); if (curMap==='mill') box(1494,702,2,780,2,dark,planks,143); // 마당 위 빨랫줄
    drawBatch(cloth,clothTex(),THREE.DoubleSide); drawBatch(bright,clothTex());
  }
  for (const [x,y,w,h] of M.doors||[]) { // 셔터 문틀도 담과 함께 한 번에 그린다
    const long=w>=h, cx=x+w/2, cz=y+h/2, put2=(bw,bh,bd,px,py,pz)=>box(px-bw/2,pz-bd/2,bw,bd,bh,'#5a6678',walls,py-bh/2);
    put2(long?w+8:w+10,16,long?h+10:h+8,cx,WALLH-8,cz);
    for (const sg of [-1,1]) put2(long?5:w+6,WALLH,long?h+6:5,long?cx+sg*(w/2+1):cx,WALLH/2,long?cz:cz+sg*(h/2+1));
  }
  const wallMap = plainTex(curMap), as = (t,k) => { if (t) t.userData.wk = k; return t; }, none = () => ({points:[],colors:[],uv:[]}), own = (b,x,y,z) => { const m = drawBatch(b,wallMap); m.geometry.translate(-x,-y,-z); m.position.set(x,y,z); return m; };
  const chunk = (b,x,y,z,w,h,d,rx,ry,rz,tint) => { // 기울어진 조각: 상자를 돌려서 담는다
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)), n = new THREE.Vector3(), v = new THREE.Vector3(), c = new THREE.Color(tint), idx = unitBox.index;
    for (let i=0;i<idx.count;i++) { const j = idx.getX(i); n.fromBufferAttribute(unitBox.attributes.normal,j).applyQuaternion(q); const lit = .5+.3*Math.max(0,n.y)+.22*Math.max(0,n.x*sunny.x+n.z*sunny.y);
      v.fromBufferAttribute(a.position,j).multiply({x:w,y:h,z:d}).applyQuaternion(q); b.points.push(x+v.x,y+v.y,z+v.z); b.colors.push(c.r*lit,c.g*lit,c.b*lit); b.uv.push(a.uv.getX(j)*.5+.2,a.uv.getY(j)*.3+.45); } };
  const rnd = i => { const v = Math.sin(i*127.1+curMap.length*311.7)*43758.5453; return v-Math.floor(v); };
  mapGroup.userData.live = { // 살아 있는 맵: 움직이는 것마다 한 덩어리(드로콜 하나). liveMove가 켜고 끈다
    brk: M.brk.map(([x,z,w,d],i) => { const shut = none(), gone = none(), cx = x+w/2, cz = z+d/2; // 막힌 벽에는 널빤지를 덧대 뚫릴 수 있는 벽임을 알린다
      cutBox(x,z,w,d,WALLH,'#e9dccb',shut); for (const [y,h,o] of [[20,11,1.6],[46,11,2.4],[72,11,1.6]]) cutBox(x-o,z-o,w+2*o,d+2*o,h,'#8f6238',shut,y,'#6f4a2a'); cutBox(x-1,z-1,w+2,d+2,5,'#ffb52e',shut,WALLH-9,'#ffb52e');
      box(x-1,z-1,w+2,d+2,15,'#7d8794',gone,WALLH-15,'#5a6678'); box(x-2.4,z-2.4,w+4.8,d+4.8,4,'#3fe08c',gone,WALLH-12,'#3fe08c'); // 뚫린 뒤: 위에 남은 들보와 초록 줄, 바닥에 부스러기
      for (let k=0;k<12;k++) { const u = rnd(k+i*31), v = rnd(k*3+i*17+5), s = 3+rnd(k*7+i)*5, e = k%4, px = e===0?x+4:e===1?x+w-4:x+u*w, pz = e===2?z+4:e===3?z+d-4:z+v*d; chunk(gone,px,s*.3,pz,s*1.5,s*.7,s,u*2,v*6,u,k%3?'#b8ab9a':'#8f6238'); }
      return [own(shut,cx,0,cz),own(gone,cx,0,cz)]; }),
    fall: M.fall.map((f,i) => { const [x,z,w,d] = f, deck = none(), heap = none(), y = WALLH-12, wide = w<d, cx = x+w/2, cz = z+d/2; // 길을 가로질러 걸린 구름다리
      box(x,z,w,d,7,'#aeb6bf',deck,y,'#7d8794'); for (const s of [0,1]) { const rx = wide?x+s*(w-4):x, rz = wide?z:z+s*(d-4), n = 10, L = wide?d:w;
        box(rx,rz,wide?4:w,wide?d:4,3,'#7d8794',deck,y+20,'#7d8794'); for (let k=0;k<=5;k++) box(rx+(wide?0:(w-4)*k/5),rz+(wide?(d-4)*k/5:0),4,4,14,'#7d8794',deck,y+7);
        for (let k=0;k<n;k++) box(wide?x+s*w-(s?0:1.2):x+w*k/n,wide?z+d*k/n:z+s*d-(s?0:1.2),wide?1.2:L/n,wide?L/n:1.2,9,k%2?'#23262b':'#ffc22e',deck,y-1,k%2?'#23262b':'#ffc22e'); }
      for (const k of [.25,.5,.75]) box(wide?x:x+w*k-3,wide?z+d*k-3:z,wide?w:6,wide?6:d,5,'#5a6678',deck,y-5); // 밑면 들보
      box(wide?x+w*.32:x,wide?z:z+d*.32,wide?w*.36:w,wide?d:d*.36,WALLH*.8,'#6f665b',heap,0,'#8d8375'); // 속은 꽉 막고
      for (let k=0;k<76;k++) { const v = rnd(k*11+i*7+2), h = rnd(k*17+i*3+4), t = rnd(k*5+i*13+1), up = 5+h*WALLH*.86, thin = .5+(k%2?1:-1)*(.44-.24*h+.06*t), s = .75+rnd(k*23+i)*.75, col = k%9===0?'#ffc22e':['#a89d8d','#8d8375','#bdb3a2','#77808b','#9b9080'][k%5]; // 겉은 아래로 갈수록 퍼지는 판과 덩어리
        chunk(heap,wide?x+w*thin:x+w*(.04+.92*v),up,wide?z+d*(.04+.92*v):z+d*thin,34*s,(k%3?14:7)*s,25*s,(t-.5)*1.5,t*6.3,(v-.5)*1.5,col); }
      return [own(deck,cx,y,cz),own(heap,cx,0,cz),f,y]; })
  };
  function drawBatch(batch,map,side=THREE.FrontSide) {
    const {points,colors,uv} = batch; if (!points.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    const tint = new THREE.Color();
    for (let i=0; i<colors.length; i+=3) tint.fromArray(colors,i).convertLinearToSRGB().toArray(colors,i);
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    return batch.mesh = put(geo,mapSurface(map,true,side),0,0,0);
  }
  as(wallMap,'wall'); drawBatch(planks,layered&&as(plankTex(),'plank')); drawBatch(crates,as(crateTex(curMap),'crate')); drawBatch(walls,wallMap).renderOrder = 1;
  mapGroup.add(mapGroup.userData.skyline = buildSkyline(curMap));
  if (blocks.length) {
    const mesh = drawBatch(houses,as(facadeTex(curMap),'house')); mesh.renderOrder = -1;
    // 가까운 벽이 먼저 깊이 버퍼를 채우게 한다. 위치가 한 칸 바뀔 때만 인덱스를 갱신한다.
    const indices = new THREE.BufferAttribute(new Uint16Array(houses.points.length/3),1);
    indices.setUsage(THREE.DynamicDrawUsage);
    mesh.geometry.setIndex(indices);
    let lastX, lastZ;
    mapGroup.userData.sortWalls = ({x,z}) => {
      const cx = Math.floor(x/96), cz = Math.floor(z/96);
      if (cx===lastX && cz===lastZ) return;
      lastX=cx; lastZ=cz;
      for (const b of blocks) {
        const dx = Math.max(0,b.x-x,x-b.x-b.w), dz = Math.max(0,b.z-z,z-b.z-b.d);
        b.distance = dx*dx + dz*dz;
      }
      blocks.sort((a,b)=>a.distance-b.distance);
      let at = 0;
      for (const b of blocks)
        for (let i=0; i<unitBox.index.count; i++) indices.array[at++] = b.first+i;
      indices.needsUpdate = true;
    };
  }
  const roofs = mapGroup.userData.roofs = new THREE.Group();
  mapGroup.add(roofs);
  for (const [x,z,w,d] of M.rooms||[]) {
    if (layered) { // 2층 천장: 마루 널, 들보, 빛이 드는 천창
      const c = {points:[],colors:[],uv:[]}, wide = w>=d; box(x,z,w,d,6,'#8a5f44',c,WALLH,'#8a5f44');
      for (let i=1;i<6;i++) box(wide?x+w*i/6-5:x,wide?z:z+d*i/6-5,wide?10:w,wide?d:10,9,'#6a4530',c,WALLH-9,'#6a4530'); box(wide?x:x+w/2-6,wide?z+d/2-6:z,wide?w:12,wide?12:d,6,'#5a3a2a',c,WALLH-14,'#5a3a2a'); roofs.add(drawBatch(c,as(plankTex(),'plank')));
      const g = {points:[],colors:[],uv:[]}; for (let i=0;i<5;i++) for (const o of [.27,.73]) { const bw = wide?w/6*.55:w*.13, bd = wide?d*.13:d/6*.55, cx = wide?x+w*(i+1)/6+w/12:x+w*o, cz = wide?z+d*o:z+d*(i+1)/6+d/12; box(cx-bw/2,cz-bd/2,bw,bd,2,'#ffeecb',g,WALLH-1.6,'#ffeecb'); } roofs.add(drawBatch(g,clothTex())); }
    else roofs.add(put(new THREE.BoxGeometry(w,6,d),basic('#435169'),x+w/2,WALLH+3,z+d/2));
    if (gable) hipRoof(x,z,w,d,WALLH+6);
  }
  if (tiles.points.length) roofs.add(drawBatch(tiles,as(tex('roof',th.house[2]).clone(),'roof'),THREE.DoubleSide));
  for (const s of SITES) {
    const x = s.x+s.w/2, z = s.y+s.h/2;
    put(new THREE.PlaneGeometry(s.w,s.h).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:siteTex(s.n),transparent:true,depthWrite:false}),x,.5,z).name='site';
    const tag = label('거점 '+s.n,'#ffd166',4);
    tag.position.set(x,WALLH+30,z); tag.name='site'; mapGroup.add(tag);
  }
}
// 제로의 모두 열림: 벽은 한 덩어리로 그려 두었으므로, 네모(o)에 걸린 벽의 정점만 한 점으로 모아 지우고 남는 조각을 따로 그린다. 조각의 무늬는 원래 벽의 무늬를 그대로 잇는다. o가 없으면 되돌린다
let cutNow = []; // [덩어리, 원래 정점, 남은 조각]
function cutMap(o) {
  for (const [m, was, bits] of cutNow) { const p = m.geometry.attributes.position; p.array.set(was); p.needsUpdate = true; m.remove(bits); bits.geometry.dispose(); }
  cutNow = []; if (!o) return; const all = new Map();
  for (const { batch: { mesh: m }, from, to, r } of mapGroup.userData.cuts || []) {
    const left = M.cutWalls(M, [r], o); if (left[0] === r) continue;
    const g = m.geometry, p = g.attributes.position, uv = g.attributes.uv, cl = g.attributes.color, X = m.position.x, Z = m.position.z;
    if (!all.has(m)) { if (!g.boundingSphere) g.computeBoundingSphere(); all.set(m, { was: p.array.slice(), at: [], uv: [], cl: [] }); } const out = all.get(m), v = out.was;
    for (const [x, z, w, d] of left) for (let f = from; f < to; f += 18) { // 면 하나 = 정점 여섯. 앞의 셋이 직각 삼각형이라 두 변으로 무늬 자리를 잰다
      const e = [1, 2].map(k => { const q = [0, 1, 2].map(j => v[f + k * 3 + j] - v[f + j]), n = f / 3; return [q, q[0] ** 2 + q[1] ** 2 + q[2] ** 2 || 1, uv.getX(n + k) - uv.getX(n), uv.getY(n + k) - uv.getY(n)]; });
      for (let i = f; i < f + 18; i += 3) { const q = [Math.max(x, Math.min(x + w, v[i] + X)) - X, v[i + 1], Math.max(z, Math.min(z + d, v[i + 2] + Z)) - Z], k = e.map(([s, n]) => ((q[0] - v[f]) * s[0] + (q[1] - v[f + 1]) * s[1] + (q[2] - v[f + 2]) * s[2]) / n);
        out.at.push(...q); out.uv.push(uv.getX(f / 3) + k[0] * e[0][2] + k[1] * e[1][2], uv.getY(f / 3) + k[0] * e[0][3] + k[1] * e[1][3]); out.cl.push(cl.array[i], cl.array[i + 1], cl.array[i + 2]); }
    }
    for (let i = from; i < to; i++) p.array[i] = v[from + (i - from) % 3]; p.needsUpdate = true;
  }
  for (const [m, { was, at, uv, cl }] of all) { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', at, 3], ['color', cl, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); const bits = new THREE.Mesh(g, m.material); bits.renderOrder = m.renderOrder; bits.visible = at.length > 0; m.add(bits); cutNow.push([m, was, bits]); }
}
function buildMap(id) {
  if (world) setWorld(0); // 바뀐 세상에서는 원래 모습으로 되돌린 뒤에 짓는다
  curMap = id; M = MAPS[id]; WALLH = M.wallH || 100; ({ W, H, walls: WALLS, sites: SITES } = M); if (LAB || id === 'arena') SITES = []; BOXES = M.boxes; cutNow = []; // 연습장과 보스전 경기장에는 거점이 없다
  mapGroup.traverse(o => { if(o.isInstancedMesh)o.dispose(); if (o.geometry && ![gableGeo, unitBox, pipeGeo, acGeo, lampGeo, fanGeo].includes(o.geometry)) o.geometry.dispose(); for (const m of [].concat(o.material || [])) { if ([pipeM, acM, lampM, fanM].includes(m)) continue; if (m.map && !Object.values(decalTex).includes(m.map)) m.map.dispose(); m.lightMap?.dispose(); m.dispose(); } }); mapGroup.clear(); mapGroup.userData = {};
  const hi = GFX === 'high', th = THEME[id], put = (geo, material, x, y, z, shade = true) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = shade; mapGroup.add(m); return m; };
  const hash = i => { const v = Math.sin(i * 127.1 + id.length * 311.7) * 43758.5453; return v - Math.floor(v); }; // 0~1, 같은 맵에서는 늘 같은 값
  scene.fog.color.set(th.fog); sunDir.value.fromArray(th.sun).normalize(); scene.environment = hi ? getSkyEnv() : null; scene.environmentIntensity = .62;scene.fog.near=330;scene.fog.far=2150;
  buildDevices(put); SECRETS.build(id, M, mapGroup); flagHang();
  if (classic()) {
    buildClassicMap(put); seasonSky(id); if (M.train) mapGroup.userData.park = PARK.build(M, WALLH, mapGroup); if (M.hang) mapGroup.userData.tower = TOWER.build(M, WALLH, mapGroup); if (M.hand) mapGroup.userData.market = MARKET.build(M, WALLH, mapGroup); if (M.sea) mapGroup.userData.isle = ISLE.build(M, WALLH, mapGroup); if (M.pit) mapGroup.userData.well = WELL.build(M, WALLH, mapGroup, LAMP_H); if (M.ball) mapGroup.userData.yard = YARD.build(M, WALLH, mapGroup, GOURD_H);
    applyDoors();
    return;
  }
  // 상자 하나: 옆면은 길이에 맞춰 무늬를 반복하고 윗면은 따로 칠한다
  const box = (x, y, w, h, y0, y1, kind, base, top, tile = 64) => put(new THREE.BoxGeometry(w, y1 - y0, h), [skin(kind, base, h / tile, (y1 - y0) / tile), skin(kind, base, h / tile, (y1 - y0) / tile), top, top, skin(kind, base, w / tile, (y1 - y0) / tile), skin(kind, base, w / tile, (y1 - y0) / tile)], x + w / 2, (y0 + y1) / 2, y + h / 2);
  const sea = th.out === 'water', Q = 340; // 항구: 담 밖은 폭 Q의 부두 콘크리트, 그 너머는 바다
  if (sea) {
    box(-Q, -Q, W + Q * 2, H + Q * 2, -14, -0.5, 'dock', '#8d8b84', skin('dock', '#8d8b84', (W + Q * 2) / 180, (H + Q * 2) / 180), 64);
    const wm = skin('water', '#1d566b', (W + 6000) / 90, (H + 6000) / 90); if (wm.isMeshStandardMaterial) Object.assign(wm, { roughness: 0.12, metalness: 0.25, bumpScale: 0.075, envMapIntensity: 1.4 });
    put(new THREE.PlaneGeometry(W + 6000, H + 6000).rotateX(-Math.PI / 2), wm, W / 2, -9, H / 2, false).receiveShadow = true; mapGroup.userData.water = wm.map;
  } else put(new THREE.PlaneGeometry(W + 6000, H + 6000).rotateX(-Math.PI / 2), th.out === 'tree' ? skin('grass', '#55803f', (W + 6000) / 200, (H + 6000) / 200) : skin('asph', '#5a5e66', (W + 6000) / 160, (H + 6000) / 160), W / 2, -0.5, H / 2, false).receiveShadow = true; // 담 바깥 땅
  put(new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2), skin('tile',th.floor[1],W/205,H/205), W / 2, 0, H / 2).castShadow = false;
  const capM = mat('#2f3644'), crateTop = skin('crate', '#c98f4e', 1, 1), [hk, hcols, roofC, gable] = th.house, roofM = gable ? skin('roof', roofC, 3, 2) : mat(roofC);
  // 건물: 창문과 덧문이 있는 벽, 처마, 지붕(박공 또는 평지붕 위 설비), 문과 차양. 판정은 원래 벽 그대로(높이만 더 높아 보인다)
  // 외장 패널과 돌출 부재는 벽면에 붙여서 이동 경로를 유지한다.
  const batches=new Map();
  function beam(x,y,z,w,h,d,color,tilt=0,lit=false){
    const k=lit?'lit':color==='#275772'?'glass':'paint';
    if(!batches.has(k))batches.set(k,[]);
    batches.get(k).push([x,y,z,w,h,d,color,tilt]);
  }
  const palette={
    depot:['#e55929','#204154','#c8d2cc','FREIGHT'],
    harbor:['#feb34b','#15566c','#dde5e3','MARINA'],
    cross:['#d96742','#404259','#ffdbab','PLAZA'],
    summit:['#d9583a','#2f4358','#e8eef5','SUMMIT'],
    mill:['#e2963f','#5a3a2e','#f0dcc0','MILL'],
    park:['#c9485b','#2b3558','#f3e4c8','PARK'],
    tower:['#d79a45','#54405a','#e6cfc8','TOWER'],
    market:['#e6b04a','#3a2f55','#efdcc0','MARKET'],
    garden:['#bf4940','#22564d','#fbe6c2','GARDEN'],
    isle:['#ff9a4a','#1d4a46','#dff3ec','ISLE'],
    well:['#ffc46a','#2b3550','#ece6d8','WELL'],
    yard:['#f6c445','#3f6f77','#f4ead6','YARD']
  }[id];
  const [signal,frameC,trimC,district]=palette;
  const signMaterials={};
  function plate(x,y,z,ry,code){
    if(!signMaterials[code]){
      const t=cvTex(512,(p,n)=>{
        p.fillStyle=frameC;p.fillRect(0,0,n,n);
        p.fillStyle=signal;p.fillRect(0,0,n,42);p.fillRect(0,455,n,57);
        p.fillStyle='#fffbec';p.font='900 286px "Pretendard Variable", "Noto Sans KR", sans-serif';p.textAlign='center';p.fillText(code,256,337);
        p.font='bold 50px "Pretendard Variable", "Noto Sans KR", sans-serif';p.fillText(district,256,421);
        for(let j=0;j<11;j++)p.fillRect(14+j*46,471,25,18);
      });
      signMaterials[code]=new THREE.MeshBasicMaterial({map:t,toneMapped:false});
    }
    put(new THREE.PlaneGeometry(35,35),signMaterials[code],x,y,z,false).rotation.y=ry;
  }
  const foliage=[];
  const vine=(point,size,seed)=>{
    const [x,y,z]=point;
    const colors=id==='garden'?['#295643','#537844','#9aba58','#fe9a94','#ffddd2']:['#345b3e','#5d7838','#94b953','#dc5941','#f39551'];
    for(let j=0;j<(hi?14:5);j++){
      const a=j*2.39,rd=size*hash(seed+j)*.86,f=size*(.25+.33*hash(seed+32*j));
      foliage.push([x+rd*Math.sin(a),y+f*.32+hash(j)*size*.57,z+rd*Math.cos(a),f,colors[j%5]]);
    }
  };
  const overhead=(start,end,drop)=>{
    const curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(...start),
      new THREE.Vector3(...start).lerp(new THREE.Vector3(...end),.5).add(new THREE.Vector3(0,-drop,0)),new THREE.Vector3(...end));
    put(new THREE.TubeGeometry(curve,16,.64,5,false),pipeM,0,0,0,false);
  };
  function facade(x,z,w,d,ht,i,civic){
    const mx=x+w/2,mz=z+d/2;
    for(const [axis,sign] of [[0,1],[0,-1],[1,1],[1,-1]]){
      const span=axis?d:w, depth=axis?w:d;
      if(span<48)continue;
      const pos=(u,y,v)=>axis?[mx+sign*(depth/2+v),y,mz+u]:[mx+u,y,mz+sign*(depth/2+v)];
      const strip=(u,y,v,a,b,c,m,lit=false)=>beam(...pos(u,y,v),axis?c:a,b,axis?a:c,m,0,lit);
      strip(0,6,.45,span,12,1.1,frameC);
      strip(0,ht-6,1,span,6,2.4,frameC);
      strip(0,14,.66,span,1.4,1.6,signal);
      if (!hi) continue;
      const bays=Math.max(1,Math.round(span/112)), step=span/bays;
      for(let j=0;j<bays;j++){
        const u=(j+.5)*step-span/2;
        strip(u-step/2+3,ht/2,1,6,ht,2.8,frameC);
        if(hi)strip(u-step/2+3,ht*.45,2.6,2,ht*.79,1,trimC);
        if(civic){
          const wide=gable?step*.49:step-15, y=ht-37;
          strip(u,y,1,wide+5,37,3,frameC);
          strip(u,y,2.8,wide,31,1.2,'#275772');
          strip(u,y+9,3.6,wide,10,.6,'#6a9cae');
          strip(u,y,4,2.6,33,1.8,frameC);
          strip(u,y-19,3,wide+8,3,8,trimC);
          strip(u,y+20,4,wide+10,3,13,signal);
          if(gable)for(const side of [-1,1])strip(u+side*(wide/2+7),y,1.7,10,34,3,frameC);
          if(hi){
            for(const d of [-.36,-.22,.22,.36])strip(u+wide*d,y,3.5,1.2,33,2,frameC);
            strip(u,y+5,4.1,wide,1.4,1.3,frameC);
            if(gable){
              strip(u,y-23,5,wide,8,10,'#88543a');
              for(let l=0;l<4;l++)vine(pos(u+(l-1.5)*wide*.24,y-19,8),8,i+j+l);
              if(id==='cross')for(let l=0;l<7;l++)strip(u+wide*(l-3)/6.4,y+17,10,wide/6.3,6,6,l%2?trimC:signal);
            }else{
              strip(u,ht-6,3.3,wide-2,7,3,trimC);
              for(let k=0;k<6;k++)strip(u+wide*.27+k*2.9,ht-6,5,1.7,5,.65,frameC);
              if(id==='harbor'){
                for(const d of [-1,1])strip(u+d*(step/2-9),ht*.45,3.7,4,ht*.9,5,signal);
              }else if((i+j)%2===0){
                strip(u,ht+7,1,wide*.81,12,4,frameC);
                for(let k=0;k<3;k++)strip(u,ht+4+k*3,3.5,wide*.74,1,1,trimC);
              }
            }
          }
          if(hi&&j%2===0)strip(u,y+17,6,wide*.59,1.6,3,'#fff0c5',true);
        }
        if(j===0&&span>154&&i%3!==1&&i>=4){
          const point=pos(u,39,3);
          plate(...point,axis?sign*Math.PI/2:sign>0?0:Math.PI,String(i%30+1).padStart(2,'0'));
        }
      }
      if(!civic||span<134)continue;
      strip(0,28,1.45,46,56,3,frameC);
      for(const side of [-1,1])strip(side*10.6,25,3.5,20,49,1.8,'#314456');
      strip(0,59,5,56,5,17,signal);strip(0,55,6,30,2,2,'#fff7ce',true);
      if(hi)for(let k=0;k<5;k++)strip(0,9+7*k,4.6,37,1.3,1,'#5d707a');
    }
    if(hi&&civic&&!gable){
      beam(mx,ht+11,mz,w*.64,18,d*.54,trimC);
      beam(mx,ht+22,mz,w*.68,4,d*.58,frameC);
      beam(mx,ht+41,mz,3,59,3,frameC);
      beam(mx,ht+72,mz,4,5,4,'#ff5835',0,true);
      for(let j=0;j<3;j++)beam(mx,ht+40+j*9,mz,31-j*7,1.6,2,frameC);
    }
  }
  const house=(x,y,w,h,ht,i,base=hcols[i%hcols.length])=>{
    box(x,y,w,h,0,ht,gable?'stucco':'panel',base,roofM,128);
    facade(x,y,w,h,ht,i,true);
    beam(x+w/2,ht+2,y+h/2,w+9,4,h+9,frameC);
    if(gable){
      const r=put(gableGeo,roofM,x+w/2,ht+4,y+h/2);
      r.scale.set(Math.min(w,h)+11,29,Math.max(w,h)+11);if(w>=h)r.rotation.y=Math.PI/2;
    }
  };
  // 들어갈 수 있는 집: 벽 조각은 회칠한 벽으로, 문과 창문 위에는 띠를 두르고, 마룻바닥과 지붕을 얹는다. 지붕은 위에서 내려다볼 때 숨긴다
  const rooms = M.rooms || [], inRoom = (x, y, w, h) => rooms.findIndex(([rx, ry, rw, rh]) => x >= rx - 2 && y >= ry - 2 && x + w <= rx + rw + 2 && y + h <= ry + rh + 2), roofs = new THREE.Group(); mapGroup.add(roofs); mapGroup.userData.roofs = roofs;
  const roomCol = i => hcols[i % hcols.length];
  rooms.forEach(([x, y, w, h], i) => {
    put(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), skin('wood', '#9a7048', w / 90, h / 90), x + w / 2, 0.5, y + h / 2).castShadow = false;
    const band = skin('stucco', roomCol(i), 2, 0.4), T = Math.round(16 * 1.3) + 3; // 문과 창문 위를 잇는 띠 (벽보다 살짝 두껍게 해서 겹쳐 보이지 않게)
    for (const [bx, by, bw, bh] of [[x - 1.5, y - 1.5, w + 3, T], [x - 1.5, y + h - T + 1.5, w + 3, T], [x - 1.5, y - 1.5, T, h + 3], [x + w - T + 1.5, y - 1.5, T, h + 3]]) put(new THREE.BoxGeometry(bw, WALLH - 70, bh), band, bx + bw / 2, 70 + (WALLH - 70) / 2, by + bh / 2);
    roofs.add(put(new THREE.BoxGeometry(w + 16, 6, h + 16), [capM, capM, capM, skin('wood', '#c9b48a', w / 120, h / 120), capM, capM], x + w / 2, WALLH + 3, y + h / 2)); // 지붕 판: 아랫면은 나무 천장
    if (gable) { const long = w >= h, r = put(gableGeo, roofM, x + w / 2, WALLH + 6, y + h / 2); r.scale.set((long ? h : w) + 20, 34, (long ? w : h) + 20); if (long) r.rotation.y = Math.PI / 2; roofs.add(r); }
    else if (hi) roofs.add(put(new THREE.BoxGeometry(34, 20, 26), mat('#aab2bd'), x + w * 0.3, WALLH + 16, y + h / 2));
  });
  M.walls.forEach(([x, y, w, h], i) => {
    if(i<4)facade(x,y,w,h,WALLH+30,i,false);
    if (i < 4) return void box(x, y, w, h, 0, WALLH + 30, ...th.edge, capM, 100); // 바깥 담
    { const ri = inRoom(x, y, w, h); if (ri >= 0) return void box(x, y, w, h, 0, WALLH, 'stucco', roomCol(ri), capM, 100); }
    if (Math.max(w, h) <= 120) { // 작은 엄폐물: 쌓아 올린 나무 상자 또는 철제 컨테이너
      const levels=2;
      for(let j=0;j<levels;j++){
        const side=n=>skin('crate','#305466',Math.max(1,Math.round(n/62)),1);
        put(new THREE.BoxGeometry(w-.35,WALLH/levels-.3,h-.35),[side(h),side(h),crateTop,capM,side(w),side(w)],x+w/2,(j+.5)*WALLH/levels,y+h/2);
        beam(x+w/2,j*50+1,y+h/2,w,2,h,frameC);
      }
      return;
    }
    if (Math.min(w, h) >= 75 && Math.max(w, h) >= 190) return void house(x, y, w, h, WALLH + 30 + Math.floor(hash(i) * 3) * 22, i); // 두꺼운 벽은 건물
    box(x, y, w, h, 0, WALLH, ...th.wall, capM, 100);
    facade(x,y,w,h,WALLH,i,false);
    put(new THREE.BoxGeometry(w + 6, 5, h + 6), capM, x + w / 2, WALLH + 2.5, y + h / 2); // 벽 위 갓돌
  });
  for (const [x, y, w, h, top, dir] of M.plats) {
    if (dir) { // 계단: 판정은 매끈한 경사, 보이는 것은 8칸
      const horiz = dir === 'e' || dir === 'w', len = horiz ? w : h, stepM = [skin('step', '#aab0ba', 1, 1), skin('tile', '#8b919c', 0.3, 0.2)];
      for (let i = 0; i < 8; i++) {
        const k = dir === 'e' || dir === 's' ? i : 7 - i, sh = top * (i + 1) / 8;
        put(new THREE.BoxGeometry(horiz ? len / 8 : w, sh, horiz ? h : len / 8), [stepM[1], stepM[1], stepM[0], stepM[1], stepM[1], stepM[1]], horiz ? x + (k + 0.5) * len / 8 : x + w / 2, sh / 2, horiz ? y + h / 2 : y + (k + 0.5) * len / 8);
      }
    } else if (top < 40 && inRoom(x, y, w, h) >= 0) box(x, y, w, h, 0, top, 'stucco', roomCol(inRoom(x, y, w, h)), mat('#e6e9ee'), 100); // 창턱
    else if (top < 40) box(x, y, w, h, 0, top, 'crate', '#c98f4e', crateTop, Math.max(w, h) / 2); // 낮은 상자
    else { // 올라갈 수 있는 2층 건물: 창문 달린 벽, 옥상 바닥, 둘레의 낮은 턱, 문과 차양
      box(x, y, w, h, 0, top, 'bldg', th.bldg, skin('tile', '#9aa0aa', w / 80, h / 80), 96);
      const stair = (rx, ry, rw, rh) => M.plats.some(([sx, sy, sw, sh2, , sd]) => sd && sx < rx + rw + 8 && sx + sw > rx - 8 && sy < ry + rh + 8 && sy + sh2 > ry - 8);
      for (const [rx, ry, rw, rh] of [[x, y, w, 4], [x, y + h - 4, w, 4], [x, y, 4, h], [x + w - 4, y, 4, h]])
        if (!stair(rx, ry, rw, rh)) put(new THREE.BoxGeometry(rw, 5, rh), capM, rx + rw / 2, top + 2.5, ry + rh / 2); // 계단 쪽은 비워 둔다
      if (!stair(x, y, w, 4)) { put(new THREE.BoxGeometry(30, 40, 2), skin('door', '#4a5568', 1, 1), x + w / 2, 20, y - 1.2, false); if (hi) put(new THREE.BoxGeometry(46, 3, 16), mat('#2f6f8f'), x + w / 2, 44, y - 8); }
    }
  }
  if (hi) {
    const steel = mat('#d9a43a'), dark2 = mat('#3a4250');
    const crane = (cx, cz, ry) => { const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = ry; mapGroup.add(g); const p2 = (geo, m2, x2, y2, z2) => { const q = new THREE.Mesh(geo, m2); q.position.set(x2, y2, z2); q.castShadow = hi; g.add(q); return q; };
      for (const lx of [-70, 70]) for (const lz of [-50, 50]) p2(new THREE.BoxGeometry(12, 380, 12), steel, lx, 190, lz);
      for (const y2 of [130, 260]) for (const lz of [-50, 50]) p2(new THREE.BoxGeometry(152, 9, 9), steel, 0, y2, lz);
      p2(new THREE.BoxGeometry(170, 26, 120), steel, 0, 392, 0); p2(new THREE.BoxGeometry(60, 40, 44), dark2, 30, 425, 0);
      p2(new THREE.BoxGeometry(620, 18, 26), steel, -170, 392, 0); p2(new THREE.BoxGeometry(120, 14, 22), steel, 130, 392, 0);
      p2(new THREE.BoxGeometry(30, 22, 30), dark2, -360, 372, 0);
      const hang = new THREE.Group(); hang.position.set(-360, 362, 0); g.add(hang); // 매달린 컨테이너가 바람에 천천히 흔들린다
      for (const [geo, m2, y2] of [[new THREE.CylinderGeometry(1.5, 1.5, 180, 4), dark2, -90], [new THREE.BoxGeometry(70, 10, 30), steel, -184], [new THREE.BoxGeometry(150, 56, 58), skin('metal', '#a8553f', 3, 1), -220]]) { const q = new THREE.Mesh(geo, m2); q.position.y = y2; q.castShadow = hi; hang.add(q); }
      (mapGroup.userData.sway = mapGroup.userData.sway || []).push([hang, cx * 0.01]); };
    const windmill = (cx, cz, k) => { // 풍차: 돌벽 몸통, 지붕, 천천히 도는 날개 넷
      put(new THREE.CylinderGeometry(55, 80, 300, 10), skin('stucco', '#e6dcc8', 4, 3), cx, 150, cz, false); put(new THREE.ConeGeometry(70, 80, 10), mat('#7a4030'), cx, 340, cz, false);
      const hub = new THREE.Group(); hub.position.set(cx, 300, cz + 75); mapGroup.add(hub);
      for (let i = 0; i < 4; i++) { const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2; hub.add(arm); const bl = new THREE.Mesh(new THREE.BoxGeometry(34, 220, 3), mat('#efe6d2')); bl.position.set(10, 120, 0); arm.add(bl); const sp = new THREE.Mesh(new THREE.BoxGeometry(5, 240, 5), mat('#5a4030')); sp.position.y = 120; arm.add(sp); }
      (mapGroup.userData.spin = mapGroup.userData.spin || []).push([hub, k]); };
    if (!sea && th.out === 'box') { crane(W * 0.25, -260, 0); crane(W * 0.7, H + 260, Math.PI); } // 창고: 담 밖 화물 크레인
    if (th.out === 'tree') { windmill(-420, H * 0.3, 0.4); windmill(W + 420, H * 0.75, -0.3); if (th.floor[0] === 'grass') windmill(W * 0.6, -480, 0.5); } // 나무 맵: 멀리 도는 풍차
  if (sea) { // 바다 쪽 풍경: 부두 끝의 계선주와 방충재, 컨테이너 크레인, 떠 있는 배 (모두 판정 밖)
    const n = hi ? 40 : 20, o = new THREE.Object3D(), rim = i => { const k = i / n * 4, sd = Math.floor(k), f = k - sd; return sd === 0 ? [-Q + (W + Q * 2) * f, -Q + 12] : sd === 1 ? [W + Q - 12, -Q + (H + Q * 2) * f] : sd === 2 ? [W + Q - (W + Q * 2) * f, H + Q - 12] : [-Q + 12, H + Q - (H + Q * 2) * f]; };
    const bol = new THREE.InstancedMesh(new THREE.CylinderGeometry(6, 8, 16, 10), mat('#2b2f36'), n), fen = new THREE.InstancedMesh(new THREE.BoxGeometry(30, 12, 6), mat('#1c1c1c'), n), cap2 = new THREE.InstancedMesh(new THREE.CylinderGeometry(9, 9, 3, 10), mat('#c9a227'), n);
    for (let i = 0; i < n; i++) { const [bx, bz] = rim(i), sd = Math.floor(i / n * 4); o.rotation.set(0, sd % 2 ? Math.PI / 2 : 0, 0);
      o.position.set(bx, 8, bz); o.updateMatrix(); bol.setMatrixAt(i, o.matrix); o.position.y = 17; o.updateMatrix(); cap2.setMatrixAt(i, o.matrix);
      o.position.set(bx + (sd === 1 ? 14 : sd === 3 ? -14 : 0), -6, bz + (sd === 0 ? -14 : sd === 2 ? 14 : 0)); o.updateMatrix(); fen.setMatrixAt(i, o.matrix); }
    bol.castShadow = hi; mapGroup.add(bol, fen, cap2);
    const ship = (cx, cz, ry, len, col) => { const g = new THREE.Group(); g.position.set(cx, -9, cz); g.rotation.y = ry; mapGroup.add(g); const p2 = (geo, m2, x2, y2, z2) => { const q = new THREE.Mesh(geo, m2); q.position.set(x2, y2, z2); q.castShadow = hi; g.add(q); return q; };
      p2(new THREE.BoxGeometry(len, 70, 150), mat(col), 0, 25, 0); p2(new THREE.BoxGeometry(len, 14, 152), mat('#8a2f2f'), 0, -3, 0); p2(new THREE.BoxGeometry(len - 20, 4, 140), mat('#6b6f76'), 0, 62, 0);
      p2(new THREE.BoxGeometry(110, 120, 120), mat('#eef0f2'), len / 2 - 80, 120, 0); p2(new THREE.BoxGeometry(116, 12, 126), mat('#28313d'), len / 2 - 80, 160, 0); p2(new THREE.CylinderGeometry(12, 14, 60, 10), mat('#c23b2f'), len / 2 - 100, 210, 0);
      const cc = ['#3f7a8c', '#a8553f', '#c9a227', '#4f8a58', '#8a8f98', '#5a4c8c'];
      for (let k = 0; k < Math.floor((len - 200) / 64); k++) for (let r2 = 0; r2 < 2; r2++) for (let h2 = 0; h2 < 1 + Math.floor(hash(k * 5 + r2 + len) * 3); h2++) p2(new THREE.BoxGeometry(60, 28, 66), skin('metal', cc[Math.floor(hash(k * 7 + r2 * 3 + h2) * 6)], 2, 1), -len / 2 + 50 + k * 64, 78 + h2 * 29, r2 ? 34 : -34); };
    crane(W * 0.3, -Q - 140, 0); crane(W * 0.62, -Q - 140, 0); crane(W * 0.45, H + Q + 140, Math.PI); crane(W + Q + 140, H * 0.5, -Math.PI / 2);
    ship(W * 0.42, -Q - 260, 0, 900, '#26323f'); ship(W * 0.55, H + Q + 270, 0, 760, '#2f4a3a'); ship(W + Q + 300, H * 0.28, Math.PI / 2, 640, '#3d2f2f'); ship(-Q - 280, H * 0.6, Math.PI / 2, 820, '#22303a');
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, d = 1400 + (i * 53 % 500), bw = 260 + (i * 97 % 240), bh = 120 + (i * 61 % 260); // 먼바다 건너편 도시 실루엣
      put(new THREE.BoxGeometry(bw, bh, bw), skin('bldg', ['#9aa3ae', '#a9a196', '#8f97a3'][i % 3], Math.round(bw / 100), Math.round(bh / 90)), W / 2 + Math.cos(a) * (W / 2 + d), bh / 2 - 9, H / 2 + Math.sin(a) * (H / 2 + d), false); }
  } else for (let i = 0; i < 30; i++) { // 담 너머 동네: 들어갈 수 없는 배경 건물
    const a = i / 30 * Math.PI * 2, bw = 200 + (i * 97 % 200), bh = 200 + (i * 53 % 380), d = 560 + (i * 31 % 300);
    const bx = W / 2 + Math.cos(a) * (W / 2 + d), bz = H / 2 + Math.sin(a) * (H / 2 + d), col = gable ? hcols[i % 3] : ['#8f99a8', '#a39b90', '#7f8794'][i % 3];
    put(new THREE.BoxGeometry(bw, bh, bw), skin(gable ? hk : 'bldg', col, Math.round(bw / 100), Math.round(bh / 90)), bx, bh / 2, bz, false);
    if (gable) put(gableGeo, roofM, bx, bh, bz, false).scale.set(bw + 20, 70, bw + 20); else if (hi) put(new THREE.BoxGeometry(bw * 0.4, 30, bw * 0.3), mat('#59616e'), bx, bh + 15, bz, false);
  }
  { // 담 바로 밖에 둘러선 것들: 나무(줄기와 잎) 또는 컨테이너. 한 번에 그려서 가볍다
    const n = hi ? 56 : 24, o = new THREE.Object3D(), spot = i => { const k = i / n * 4, s = Math.floor(k), f = k - s, off = 70 + hash(i) * 150; return s === 0 ? [W * f, -off] : s === 1 ? [W + off, H * f] : s === 2 ? [W * (1 - f), H + off] : [-off, H * (1 - f)]; };
    const inst = (geo, material, fn) => { const m = new THREE.InstancedMesh(geo, material, n); for (let i = 0; i < n; i++) { o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); fn(i, ...spot(i)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.castShadow = hi; mapGroup.add(m); return m; };
    if (th.out === 'tree') {
      inst(new THREE.CylinderGeometry(5, 8, 60, 6), mat('#6b4a2f'), (i, x, z) => { o.position.set(x, 30, z); });
      inst(new THREE.ConeGeometry(38, 90, 7), mat('#3f8a45'), (i, x, z) => { const k = 0.8 + hash(i + 3) * 0.6; o.position.set(x, 50 + 45 * k, z); o.scale.setScalar(k); });
      inst(new THREE.ConeGeometry(26, 60, 7), mat('#58a85a'), (i, x, z) => { const k = 0.8 + hash(i + 3) * 0.6; o.position.set(x, 50 + 100 * k, z); o.scale.setScalar(k); });
    } else {
      const m = inst(new THREE.BoxGeometry(150, 58, 58), skin('metal', '#ffffff', 3, 1), (i, x, z) => { o.position.set(x, 29 + (i % 4 === 0 ? 58 : 0), z); o.rotation.y = Math.floor(i / n * 4) % 2 ? Math.PI / 2 : 0; });
      const c = new THREE.Color(); for (let i = 0; i < n; i++) m.setColorAt(i, c.set(['#3f7a8c', '#a8553f', '#c9a227', '#4f8a58', '#8a8f98'][Math.floor(hash(i + 5) * 5)]));
    }
  }
  }
  { // 벽과 건물 밑의 그늘: 바닥에 벽에서 멀어질수록 옅어지는 띠를 깐다 (전부 한 덩어리)
    const A = 24, pos = [], uv = [], idx = []; let n = 0;
    const quad = (pts) => { for (const [px, pz, v] of pts) { pos.push(px, 0.7, pz); uv.push(0.5, v); } idx.push(n, n + 2, n + 1, n, n + 3, n + 2); n += 4; };
    const rects = M.walls.slice(4).concat(M.plats.filter(q => !q[5] && q[4] >= 40)).concat(M.walls.slice(0, 4));
    for (const [x, y, w, h] of rects) { quad([[x, y, 0], [x + w, y, 0], [x + w, y - A, 1], [x, y - A, 1]]); quad([[x + w, y + h, 0], [x, y + h, 0], [x, y + h + A, 1], [x + w, y + h + A, 1]]); quad([[x, y + h, 0], [x, y, 0], [x - A, y, 1], [x - A, y + h, 1]]); quad([[x + w, y, 0], [x + w, y + h, 0], [x + w + A, y + h, 1], [x + w + A, y, 1]]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const ao = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: dtex('ao'), transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true })); ao.renderOrder = 1; mapGroup.add(ao);
  }
  { // 바닥 그림: 얼룩, 금, 하수구, 웅덩이(높음에서는 하늘이 비침), 정원은 낙엽. 납작해서 판정과 상관없다
    const inWall = (px, pz, r) => (M.doors || []).concat(M.walls).some(([x, y, w, h]) => px > x - r && px < x + w + r && pz > y - r && pz < y + h + r) || M.plats.some(([x, y, w, h]) => px > x - r && px < x + w + r && pz > y - r && pz < y + h + r);
    const kinds = th.out === 'tree' && th.floor[0] === 'grass' ? [['leaf', 40, 60], ['stain', 14, 120]] : [['stain', 36, 130], ['crack', 28, 90], ['drain', 8, 36], ['puddle', hi ? 10 : 0, 110]], o = new THREE.Object3D(), plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    kinds.forEach(([k, cnt, size], ki) => { if (!cnt) return; const puddle = k === 'puddle';
      const material = puddle ? new THREE.MeshStandardMaterial({ color: '#2a3038', alphaMap: dtex('puddle'), transparent: true, opacity: 0.85, roughness: 0.05, metalness: 0.2, depthWrite: false }) : new THREE.MeshBasicMaterial({ map: dtex(k), transparent: true, depthWrite: false });
      const m = new THREE.InstancedMesh(plane, material, cnt); let made = 0;
      for (let t = 0; t < cnt * 8 && made < cnt; t++) { const px = 40 + hash(ki * 1000 + t * 2) * (W - 80), pz = 40 + hash(ki * 1000 + t * 2 + 1) * (H - 80); if (inWall(px, pz, size / 2)) continue;
        o.position.set(px, 0.8 + ki * 0.05, pz); o.rotation.set(0, k === 'drain' ? 0 : hash(t + 77) * 6.3, 0); const sc2 = size * (0.7 + hash(t + 5) * 0.6); o.scale.set(sc2, 1, k === 'drain' ? sc2 : sc2 * (0.6 + hash(t + 9) * 0.6)); o.updateMatrix(); m.setMatrixAt(made++, o.matrix); }
      m.count = made; m.renderOrder = 1; mapGroup.add(m); });
  }
  if (hi && (th.out === 'box' || th.out === 'water' || th.floor[0] === 'tile')) { // 담 밖 가로등 (판정 밖)
    const n = hi ? 16 : 8, o = new THREE.Object3D(), pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(2, 3, 170, 8), pipeM, n), head = new THREE.InstancedMesh(new THREE.BoxGeometry(30, 4, 9), mat('#2f3644'), n), bulb = new THREE.InstancedMesh(new THREE.BoxGeometry(18, 1.5, 6), lampM, n);
    for (let i = 0; i < n; i++) { const k = i / n * 4, sd = Math.floor(k), f = k - sd + 0.5 / n * 4, off = 40, [px, pz, ry] = sd === 0 ? [W * f, -off, Math.PI / 2] : sd === 1 ? [W + off, H * f, 0] : sd === 2 ? [W * (1 - f), H + off, Math.PI / 2] : [-off, H * (1 - f), 0];
      const cx = px + (sd === 1 ? -12 : sd === 3 ? 12 : 0), cz = pz + (sd === 0 ? 12 : sd === 2 ? -12 : 0);
      o.rotation.set(0, 0, 0); o.position.set(px, 85, pz); o.updateMatrix(); pole.setMatrixAt(i, o.matrix); o.rotation.y = ry; o.position.set(cx, 170, cz); o.updateMatrix(); head.setMatrixAt(i, o.matrix); o.position.y = 167.5; o.updateMatrix(); bulb.setMatrixAt(i, o.matrix); }
    pole.castShadow = head.castShadow = hi; mapGroup.add(pole, head, bulb);
  }
  for (const s of SITES) { // 거점: 바닥에 노란 테두리와 글자
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = 'rgba(255,209,102,.22)'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#ffd166'; x.lineWidth = 12; x.setLineDash([28, 14]); x.strokeRect(8, 8, 240, 240);
    x.font = '700 150px "Pretendard Variable", "Noto Sans KR", sans-serif'; x.textAlign = 'center'; x.fillStyle = 'rgba(255,209,102,.8)'; x.fillText(s.n, 128, 180);
    put(new THREE.PlaneGeometry(s.w, s.h).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }), s.x + s.w / 2, 0.6, s.y + s.h / 2, false);
    const l = label('거점 ' + s.n, '#ffd166', 4); l.position.set(s.x + s.w / 2, WALLH + 60, s.y + s.h / 2); mapGroup.add(l);
  }
  if(hi){
    if(id==='depot'||id==='harbor'){
      // 경로 위의 케이블과 적재 시설
      for(const u of [430,W-430]){
        for(const z of [70,H-70]){
          beam(u,147,z,8,294,8,frameC);beam(u,270,z,83,7,10,signal);
          for(const d of [-31,0,31])beam(u+d,278,z,4,11,4,trimC);
        }
        for(const d of [-31,0,31])overhead([u+d,282,70],[u+d,282,H-70],110+d);
      }
      for(let j=0;j<4;j++){
        const x=j%2?W+112:-112,z=H*(.21+.18*j);
        for(const d of [-42,42])beam(x+d,160,z,14,320,16,frameC);
        for(let k=0;k<8;k++)beam(x,25+40*k,z,102,9,19,k%2?signal:trimC,k%2?.44:-.44);
        beam(x,318,z,160,17,67,frameC);beam(x,330,z,162,5,66,signal);
        for(const d of [-60,-30,0,30,60])beam(x+d,318,z+35,18,10,3,'#ffe5ae',0,true);
      }
    }
    if(id==='garden'||id==='cross'){
      for(let j=0;j<26;j++){
        const x=100+j*87,z=j%2?-24:H+24;
        const h=160+hash(j)*144;
        beam(x,h*.5,z,10,h,9,'#694633');
        for(let k=0;k<4;k++){
          const angle=k*1.7;
          vine([x+Math.sin(angle)*36,h-k*14,z+Math.cos(angle)*46],60,j+k);
        }
      }
    }
  }
  if(foliage.length){
    const crown=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,hi?1:0),new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.93,flatShading:true}),foliage.length);
    const pose=new THREE.Object3D();
    foliage.forEach(([x,y,z,r,color],j)=>{
      pose.position.set(x,y,z);pose.scale.set(r,r*.72,r*.92);pose.rotation.set(hash(j),j*.22,hash(j+45));pose.updateMatrix();
      crown.setMatrixAt(j,pose.matrix);crown.setColorAt(j,new THREE.Color(color));
    });
    crown.castShadow=crown.receiveShadow=hi;mapGroup.add(crown);
  }
  // 창틀, 배관과 등은 인스턴스로 묶고, 정적인 벽/바닥은 재질별로 합친다.
  for(const [k,items] of batches){
    const mesh=new THREE.InstancedMesh(unitBox,k==='lit'?new THREE.MeshBasicMaterial({toneMapped:false}):!hi?new THREE.MeshLambertMaterial():new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.56,metalness:.24}),items.length);
    const dummy=new THREE.Object3D();
    items.forEach(([x,y,z,a,b,c,color,tilt],i)=>{
      dummy.position.set(x,y,z);dummy.scale.set(a,b,c);dummy.rotation.z=tilt;dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color(color));
    });
    if(hi&&k==='glass')Object.assign(mesh.material,{metalness:.68,roughness:.16,envMapIntensity:1.6});
    mesh.receiveShadow=mesh.castShadow=hi&&k!=='lit';mapGroup.add(mesh);
  }
  // 고정 표면의 반복 좌표를 정점에 저장한다. 셔터, 지붕, 투명 효과는 분리한다.
  const surfaces=new Map();
  for(const obj of [...mapGroup.children]){
    if(!obj.isMesh||obj.isInstancedMesh||!Array.isArray(obj.material))continue;
    const geo=obj.geometry,attr=geo.attributes;
    if(!geo.index||!attr.uv)continue;
    obj.updateMatrix();
    const v=new THREE.Vector3();
    for(const slot of geo.groups){
      const material=obj.material[slot.materialIndex], map=material.map;
      const k=map?map.source.uuid:material.uuid;
      if(!surfaces.has(k))surfaces.set(k,{material,position:[],normal:[],uv:[]});
      const batch=surfaces.get(k);
      for(let i=slot.start;i<slot.start+slot.count;i++){
        const j=geo.index.getX(i);
        v.fromBufferAttribute(attr.position,j).applyMatrix4(obj.matrix);batch.position.push(v.x,v.y,v.z);
        v.fromBufferAttribute(attr.normal,j).transformDirection(obj.matrix);batch.normal.push(v.x,v.y,v.z);
        batch.uv.push(attr.uv.getX(j)*(map?.repeat.x||1),attr.uv.getY(j)*(map?.repeat.y||1));
      }
    }
    mapGroup.remove(obj);geo.dispose();
  }
  for(const {material,position,normal,uv} of surfaces.values()){
    const b=new THREE.BufferGeometry(),m=material.clone();
    if(material.map){m.map=material.map.clone();m.map.repeat.set(1,1);if(m.bumpMap)m.bumpMap=m.map;}
    for(const [k,a] of Object.entries({position,normal,uv}))b.setAttribute(k,new THREE.Float32BufferAttribute(a,k==='uv'?2:3));
    put(b,m,0,0,0);
  }
  // 해와 그림자: 맵 전체를 한 장에 담아 한 번만 그린다 (낮음에서는 그림자를 끈다)
  sun.castShadow = hi; sun.position.set(W / 2 + th.sun[0], th.sun[1], H / 2 + th.sun[2]); sun.target.position.set(W / 2, 0, H / 2);
  const sc = sun.shadow.camera, half = Math.hypot(W, H) / 2 + 100; Object.assign(sc, { left: -half, right: half, top: half, bottom: -half, near: 100, far: 3000 }); sc.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate = true; applyDoors();
}
