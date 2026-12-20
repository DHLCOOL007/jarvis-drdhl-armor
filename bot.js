// jarvis-vanguard candidate for battle.training Armor s3 — built 2026-12-15 for drdhl engine.
// Draft + BFS objective fields + focus fire + target lead + halt-to-shoot + artillery dodge.
const FP = 65536, FULL = 4096;
const DRAFT = ["mbt","mbt","mbt"];
let rules, map, side, fields = [], objectives0 = [], memory = new Map(), spawn = null;
function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
function angleTo(ax, ay, bx, by) { return Math.round((Math.atan2(by - ay, bx - ax) / (2 * Math.PI)) * FULL) & (FULL - 1); }
function angDiff(a, b) { let d = (b - a) & (FULL - 1); return d > FULL / 2 ? d - FULL : d; }
function passableTile(tx, ty) {
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return false;
  return (rules.terrainSpeed[map.terrain[ty * map.width + tx]] ?? 0) > 0;
}
// Dijkstra field from a tile; cost = 1/terrainSpeed so roads preferred, forests avoided
function fieldFrom(sx, sy) {
  const W = map.width, H = map.height, d = new Float64Array(W * H).fill(Infinity);
  // find nearest passable seed
  let seed = -1;
  outer: for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++)
    if (passableTile(sx + dx, sy + dy)) { seed = (sy + dy) * W + sx + dx; break outer; }
  if (seed < 0) return d;
  d[seed] = 0;
  const heap = [[0, seed]];
  while (heap.length) {
    // simple binary heap pop
    let top = heap[0], last = heap.pop();
    if (heap.length) { heap[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } }
    const [cd, ci] = top; if (cd > d[ci]) continue;
    const cx = ci % W, cy = (ci / W) | 0;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (!passableTile(nx, ny)) continue;
      const sp = rules.terrainSpeed[map.terrain[ny * W + nx]] || 1;
      const nd = cd + FP / Math.max(sp, 1);
      const ni = ny * W + nx;
      if (nd < d[ni]) { d[ni] = nd; heap.push([nd, ni]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }
    }
  }
  return d;
}
function steerTo(u, tx, ty, order, speedFrac) {
  const spec = rules.units[u.kind];
  const want = angleTo(u.x, u.y, tx, ty);
  const d = angDiff(u.heading, want);
  order.steer = Math.max(-FP, Math.min(FP, Math.round((d / spec.turnRate) * FP)));
  order.throttle = Math.round(FP * speedFrac * (Math.abs(d) > 700 ? 0.25 : Math.abs(d) > 350 ? 0.6 : 1));
  if (u.blocked) { order.throttle = -FP; order.steer = FP; }
}
// gradient descent on a field: pick best neighbour tile centre within lookahead
function fieldGoal(field, u) {
  const W = map.width, tx = Math.floor(u.x / FP), ty = Math.floor(u.y / FP);
  let best = null, bv = Infinity;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const nx = tx + dx, ny = ty + dy;
    if (nx < 0 || ny < 0 || nx >= W || ny >= map.height) continue;
    const v = field[ny * W + nx];
    if (v < bv) { bv = v; best = [(nx + 0.5) * FP, (ny + 0.5) * FP]; }
  }
  return best;
}
globalThis.controller = {
  draft(h) {
    const d = h.draft; if (!d) return undefined;
    const cost = DRAFT.reduce((c, k) => c + (d.costs[k] ?? 99), 0);
    return cost <= d.budget && DRAFT.every(k => d.roster.includes(k)) ? DRAFT.slice() : undefined;
  },
  hello(h) {
    rules = h.rules; map = h.map; side = h.side;
    objectives0 = h.objectives || [];
    fields = objectives0.map(o => fieldFrom(Math.floor(o.x / FP), Math.floor(o.y / FP)));
    spawn = map.spawns ? map.spawns[side] : null;
    memory = new Map();
  },
  tick(o) {
    for (const c of o.contacts) memory.set(c.id, { ...c, seen: o.tick });
    const units = [];
    const alive = o.units.filter(u => u.alive);
    // objective assignment: sort by weight, centre locked until tick 500 in s3
    const objs = (o.objectives || []).map((ob, i) => ({ ...ob, i }))
      .sort((a, b) => b.weight - a.weight);
    alive.forEach((u, idx) => {
      const spec = rules.units[u.kind];
      const order = { id: u.id };
      // focus target: lowest hpFrac contact in/near range, prefer armed kinds
      let target = null, tScore = Infinity, tDist = Infinity;
      for (const c of o.contacts) {
        if (c.kind === "drone" && spec.gun && spec.gun.antiAir === false) continue;
        const d = dist(u.x, u.y, c.x, c.y);
        const s = c.hpFrac / FP * 2 + d / (40 * FP) + (c.kind === "drone" ? 0.5 : 0);
        if (s < tScore) { tScore = s; target = c; tDist = d; }
      }
      // movement goal
      let goal = null, useField = -1;
      const myObj = objs.length ? objs[Math.min(idx === 0 ? 0 : idx - 1, objs.length - 1)] : null;
      if (u.kind === "drone") {
        goal = objs.length ? [objs[0].x, objs[0].y] : [map.width * FP / 2, map.height * FP / 2];
      } else if (myObj) {
        const inside = dist(u.x, u.y, myObj.x, myObj.y) < (myObj.radius || 3 * FP) * 0.7;
        if (!inside || myObj.owner !== side) { useField = myObj.i; goal = [myObj.x, myObj.y]; }
      }
      // engage: if target in good range band, hold position to shoot accurately (dispersion 0 halted)
      const gun = spec.gun || {};
      const inBand = target && gun.maxRange && tDist <= gun.maxRange * 0.92 && tDist >= (gun.minRange || 0);
      let hold = false;
      if (inBand && u.kind !== "scout" && u.kind !== "drone") hold = true;
      if (u.kind === "scout" && target && tDist < gun.maxRange * 0.45) {
        goal = [u.x * 2 - target.x, u.y * 2 - target.y]; useField = -1; // kite
      }
      if (u.kind === "artillery" && target && tDist < (gun.minRange || 0) * 1.4) { goal = [u.x * 2 - target.x, u.y * 2 - target.y]; useField = -1; }
      if (u.kind === "missile" && target && tDist < (gun.minRange || 0) * 1.2) { goal = [u.x * 2 - target.x, u.y * 2 - target.y]; useField = -1; }
      // dodge incoming artillery
      let dodge = null;
      for (const inc of o.incoming || []) if (dist(u.x, u.y, inc.x, inc.y) < 4 * FP) dodge = inc;
      if (o.canMove && dodge) {
        const a = angleTo(dodge.x, dodge.y, u.x, u.y) + 1024;
        steerTo(u, u.x + Math.cos(a / FULL * 2 * Math.PI) * 6 * FP, u.y + Math.sin(a / FULL * 2 * Math.PI) * 6 * FP, order, 1);
      } else if (o.canMove && !hold && goal) {
        let g = goal;
        if (useField >= 0 && fields[useField] && u.kind !== "drone") {
          const fg = fieldGoal(fields[useField], u);
          if (fg && dist(u.x, u.y, goal[0], goal[1]) > 2.5 * FP) g = fg;
        }
        steerTo(u, g[0], g[1], order, 1);
      } else if (hold) { order.throttle = 0; }
      // weapons with lead
      if (target) {
        const shellSpeed = gun.shellSpeed || FP;
        const tof = shellSpeed > 0 ? tDist / shellSpeed : 0;
        const vx = Math.cos(target.heading / FULL * 2 * Math.PI) * (target.speed || 0);
        const vy = Math.sin(target.heading / FULL * 2 * Math.PI) * (target.speed || 0);
        const ax = Math.round(target.x + vx * tof), ay = Math.round(target.y + vy * tof);
        if (gun.mode === "direct") {
          order.aimAt = [ax, ay];
          const aimed = Math.abs(angDiff(u.turret, angleTo(u.x, u.y, ax, ay))) <= (gun.aimTolerance || 64);
          if (u.reload === 0 && aimed && tDist <= gun.maxRange && (u.ammo === -1 || u.ammo > 0)) order.fire = true;
        } else if (gun.mode === "indirect") {
          if (u.reload === 0 && tDist >= gun.minRange && tDist <= gun.maxRange) {
            const flight = 40 + tDist / FP; // ~2s + 0.05s/tile at 20Hz
            order.fire = [Math.round(target.x + vx * flight), Math.round(target.y + vy * flight)];
          }
        } else if (gun.mode === "lock" || u.kind === "missile") {
          order.target = target.id;
          if (u.lockTarget === target.id && u.lockTicks >= (gun.lockTicks || 40) && u.reload === 0 && tDist >= gun.minRange && tDist <= gun.maxRange) order.fire = true;
        } else if (spec.secondary && u.reload2 === 0 && tDist <= spec.secondary.maxRange) {
          order.fire = true;
        }
      }
      units.push(order);
    });
    return { units };
  },
};
