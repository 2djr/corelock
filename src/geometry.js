// ---- 기하 ----
// 벽마다 임시 배열을 만들지 않고 광선과 두 축의 교차 구간을 계산한다.
function rayRect(ox, oy, dx, dy, r) {
  const x = r[0], y = r[1], right = x+r[2], bottom = y+r[3];
  let near = 0, far = Infinity;
  if (Math.abs(dx) < 1e-9) {
    if (ox < x || ox > right) return Infinity;
  } else {
    near = Math.max(0, ((dx>0 ? x : right)-ox)/dx);
    far = ((dx>0 ? right : x)-ox)/dx;
    if (near > far) return Infinity;
  }
  if (Math.abs(dy) < 1e-9) {
    if (oy < y || oy > bottom) return Infinity;
  } else {
    near = Math.max(near, ((dy>0 ? y : bottom)-oy)/dy);
    far = Math.min(far, ((dy>0 ? bottom : y)-oy)/dy);
    if (near > far) return Infinity;
  }
  return near;
}
const clearGlass = (b, v) => { const g = b[11] && M.glass?.[b[11] - 1]; return !!g && ({ e: v.x - g[0] - g[2] / 2, w: g[0] + g[2] / 2 - v.x, s: v.y - g[1] - g[3] / 2, n: g[1] + g[3] / 2 - v.y })[g[4]] > 0; }; // 요술 거울: 비치는 쪽에 선 사람에게는 유리창이다
function behindBarrier(viewer, target, walls) {
  if (!viewer || viewer === target || !walls.length) return false;
  const dx = target.x-viewer.x, dy = target.y-viewer.y;
  for (const wall of walls) {
    if (clearGlass(wall, viewer)) continue;
    // 가짜 벽을 통과하는 동안 시야가 영구히 가려지지 않도록 내부에서는 제외한다.
    const t = M.boxes ? barCut(viewer.x,viewer.y,(viewer.z||0)+EYE,dx,dy,(target.z||0)-(viewer.z||0),wall) : rayRect(viewer.x,viewer.y,dx,dy,wall);
    if (t < 1 && !(wall[6] && t === 0)) return true;
  }
  return false;
}
function rayCircle(ox, oy, dx, dy, cx, cy, r) {
  const fx = cx - ox, fy = cy - oy, proj = fx * dx + fy * dy;
  if (proj < 0) return Infinity;
  const d2 = fx * fx + fy * fy - proj * proj;
  return d2 > r * r ? Infinity : proj - Math.sqrt(r * r - d2);
}
function circRect(cx, cy, r, [x, y, w, h]) {
  const px = Math.max(x, Math.min(cx, x + w)), py = Math.max(y, Math.min(cy, y + h));
  return (cx - px) ** 2 + (cy - py) ** 2 < r * r;
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

