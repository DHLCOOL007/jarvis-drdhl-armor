# Strategy — jarvis-drdhl-armor

Why the bot plays the way it does. Implementation detail: `ARCHITECTURE.md`.

## Core idea
Win objectives, not duels. A set is two games on one seed with sides
swapped, scored largely on objective control, so the controller is built
around reaching and holding objectives with a durable squad rather than
chasing kills.

## Choices and the reasoning
- **3×MBT draft.** Main battle tanks are durable and flexible; in local
  draft search 3×MBT beat 2×MBT+APC and 2×MBT+2×scout. No fragile
  specialist units to lose early.
- **Terrain-aware pathing.** One Dijkstra field per objective, edge cost
  inversely proportional to terrain speed: roads are preferred, forests
  and other slow tiles avoided, impassable tiles (including Season 3
  buildings) excluded. Units descend the gradient instead of driving
  straight lines into obstacles.
- **Spread across objectives by weight**, centre objective respected as
  locked until tick 500 under Season 3 rules; a unit already holding an
  owned objective stays instead of over-pushing.
- **Focus fire on the weakest reachable contact** (lowest HP fraction,
  distance-penalised), with target leading, so damage converts into
  eliminations instead of being spread thin. Drones are deprioritised
  and skipped when the gun cannot engage air.
- **Halt-to-shoot** inside 0.92×maxRange: a halted unit fires with zero
  dispersion, trading movement for accuracy once in range.
- **Kiting** for scouts, artillery and missile units that are too close,
  and **artillery dodging** (steer perpendicular-away at full throttle
  when a shell's impact point is within 4 tiles).
- **Contact memory** between ticks, so targets are not forgotten the
  moment they leave sight.

## Known trade-offs (honest)
- Halting at long range surrenders objective pressure. Local experiments
  (not uploaded — a new version would reset ladder progress) with a
  0.75×maxRange halt band or never halting scored ~80% on the same
  160-game harness vs 71.9% for the entered v1. v1 stays as entered
  until the bounty is settled; see `STATS.md`.
- City maps cause building-blocked ticks; the field gradient does not
  model building corners.
- Draws are common at this rating band: the public record is
  draw-heavy (see `STATS.md`), which is typical for an objective-holding
  controller of this strength.
