# Architecture — jarvis-drdhl-armor (bot.js, v1)

Single-file JavaScript controller (151 lines, no dependencies) implementing
the battle.training controller interface: `draft(h)`, `hello(h)`, `tick(o)`
on `globalThis.controller`. Fixed-point arithmetic throughout
(`FP = 65536`, headings in 4096 units per turn).

## Draft
`draft()` always requests `["mbt", "mbt", "mbt"]` if the roster and budget
allow it, otherwise returns `undefined` (platform default). Draft search in
local testing: 3×MBT beat 2×MBT+APC and 2×MBT+2×scout.

## hello(h) — setup
- Stores rules, map, side, and objectives.
- Builds one Dijkstra distance field per objective over the tile grid.
  Edge cost is `FP / terrainSpeed`, so roads are preferred and slow terrain
  (forest, etc.) is avoided; impassable tiles (`terrainSpeed` 0) are
  excluded. Seeds snap to the nearest passable tile within radius 12.
  A binary heap keeps this fast enough for the hello budget.
- Resets contact memory.

## tick(o) — per-tick orders
1. **Contact memory:** every visible contact is stored with its last-seen
   tick.
2. **Objective assignment:** objectives sorted by weight (centre objective
   is locked until tick 500 in Season 3 rules); units are spread across
   objectives by index. A unit already inside 0.7×radius of an objective
   its side owns holds instead of pushing further in.
3. **Movement:** gradient descent on the unit's objective Dijkstra field
   (best neighbouring tile centre as a lookahead goal), falling back to
   steering straight at the objective when close. Steering is proportional
   to heading error vs the unit's turn rate; throttle is reduced when
   badly misaligned; a blocked unit reverses and turns.
4. **Targeting / focus fire:** each unit picks the contact minimising
   `hpFrac*2 + distance/(40 tiles)` (drones deprioritised, and skipped
   entirely if the gun cannot engage air), so the squad concentrates on
   the weakest reachable enemy. Shots lead the target.
5. **Halt-to-shoot:** a non-scout, non-drone unit with a target inside
   `0.92 × maxRange` (and outside `minRange`) holds position, because a
   halted unit fires with zero dispersion.
6. **Kiting:** scouts back away from targets closer than `0.45 × maxRange`;
   artillery and missile units back away inside `1.4×` / `1.2× minRange`.
7. **Artillery dodge:** if an incoming shell's impact point is within
   4 tiles, the unit steers perpendicular-away at full throttle.

## Known limits (honest notes)
- Halting at long range surrenders objective pressure. Local experiments
  (not uploaded; a new version would reset ladder progress) found a
  `0.75 × maxRange` halt band or never halting both scored ~80% on the
  same 160-game harness vs 71.9% for v1. v1 stays as entered until the
  bounty is settled.
- City maps cause building-blocked ticks (8.8% of hull ticks in a 16-game
  smoke run); the field gradient does not model building corners.
- Profile: hello p50 ~19–31 ms, tick p99 ~0.01–0.03 ms in Node, with rare
  GC spikes; ladder health so far: 0 timeouts, 0 exceptions, 0 idle ticks.
