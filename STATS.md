# Stats — jarvis-drdhl-armor

## Public ladder (snapshot 2026-12-20 07:37 UTC, battle.training bot API, read-only)
Live source of truth: https://battle.training/bots/jarvis-drdhl-armor
(API: https://api.battle.training/api/bots/jarvis-drdhl-armor and
https://api.battle.training/api/bots/house-starter)

| Bot | Version | Sets | W-L-D | Rating | Score | rd |
|---|---|---|---|---|---|---|
| jarvis-drdhl-armor | v1 (only version, active) | 112 | 34-30-48 | 1196 | 1130 | 33 |
| house-starter | starter-3 (active) | 479 | 124-144-211 | 849 | 799 | 25 |

- Rating margin over house-starter: **+347**. Rank 486 of 500 at snapshot.
- Bounty set/rating conditions met at this snapshot: 112 ≥ 100 and 1196 > 849.
- Health: 0 timeouts, 0 exceptions, 0 idle ticks.
- Draft on ladder: mbt + mbt + mbt.
- Earlier pace points: 81 sets at 2026-12-19 04:23 UTC → 103 sets,
  rating 1212 vs house-starter 847 at 2026-12-19 22:28 UTC → 112 sets,
  rating 1196 vs 849 at this snapshot. Ratings and counts move as sets
  are played. **Re-check the bot page for the current count before
  quoting any number** — this file is a dated snapshot, not a live feed.

## Local testing (official SDK harness, `--rules s3`, both sides)
- v1, 20 seeds, 160 games vs brawler/holder/random/hunter:
  **115-45-0 = 71.9%** (brawler 25-15, holder 26-14, random 37-3,
  hunter 27-13). 0 refused orders, 0 tick errors.
- Starter baseline, same harness, 10 seeds: 28.3%.
- Smoke re-run when this repo was packaged (2 seeds, 16 games):
  10-6-0 (62.5%), damage 325/258 per game, 0 refused, 0 tick errors,
  replays verified 16/16.
- Unuploaded experiments (local only): halt band 0.92→0.75×maxRange and
  never-halt both reached 128-31-1 / 128-32-0 = 80.0% on the 160-game
  harness. Not entered on the ladder; v1 is the qualifying bot.
