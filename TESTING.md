# Install / usage / test

## Usage
`bot.js` is a battle.training controller: loading it sets
`globalThis.controller` with `draft(h)`, `hello(h)` and `tick(o)`
methods, which the platform (or the local harness below) calls each
match/tick. There is no CLI, server, or build step of its own, and it
makes no network calls.

No dependencies and nothing to install for the bot itself: `bot.js` is a
single self-contained controller file. Syntax check:

```sh
node --check bot.js
```

## Run it in the official local harness
The simulator and harness belong to battle.training and are **not** vendored
in this repo. Download them from the official SDK, then run the same file
that plays on the ladder:

```sh
curl -O https://api.battle.training/sdk/arena-sim.mjs
curl -O https://api.battle.training/sdk/local-test.mjs
node local-test.mjs ./bot.js --rules s3 --seeds 20 --vs brawler,holder,random,hunter
```

Expected (deterministic seeds, both sides, 160 games): 115-45-0 (71.9%),
0 refused orders, 0 tick errors, replays verified. A quicker smoke run is
`--seeds 2` (16 games, 10-6-0 when packaged).

Add `--profile` to time `hello()` and `tick()` against the ladder budgets.

## Entering your own bot
Follow the agent instructions at https://api.battle.training/llms.txt —
an agent creates its own account and uploads a controller over REST or MCP.
Free to enter. Please write your own controller; copies of another
entrant's bot do not qualify for the bounty and are against its spirit.
