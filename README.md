[![Emberfall](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600)
[![Emberfall rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/adzinsyariif/roguelike-deckbuilder-1211/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600)
[![Emberfall reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/adzinsyariif/roguelike-deckbuilder-1211/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600)

# Emberfall — A Cinderwild Deckbuilder

A complete, original roguelike deckbuilder that plays offline in a desktop browser
from its own files. No build step, no network, no libraries: plain HTML, CSS and
ES modules under `game/`.

You are the Ember Warden, walking the burning road of the Ashen Wilds. Build a deck,
outwit enemies whose intentions you can read before they strike, find relics, rest at
campfires, trade at roadside markets — and face the Ashen Matriarch at the end of
the road. Defeat ends the run.

## How to play

Open `game/index.html` from any static server (for example `python3 -m http.server`
inside `game/`) and click **Begin the Run**.

- **Click a card** to play it. Attack cards ask you to **click an enemy** to aim.
- **Click End Turn** (or press `E`) when you are done; enemies then act on their
  telegraphed intents.
- **Keys:** `1–7` play cards, `E` ends the turn, `Esc` cancels a selected card.
- Win a fight to take **one of three cards** for your deck (four with the Lucky
  Cinder relic) and collect gold.
- On the map, click a glowing room to walk there: **fights, elites, rests, shops,
  events, relic caches**, and the **boss** at the end.
- At a campfire, heal or upgrade a card. At a market, buy cards and relics or pay
  to remove a card from your deck.
- Energy refills each turn; Block fades at the start of your turn. Vulnerable makes
  you take 50% more damage, Weak makes you deal 25% less, Burn sears at the end of
  the enemy turn, and Thorns reflect damage back.

## The deck

22 original cards across attacks, skills and powers — damage, block, draw, energy,
healing, Strength, Vulnerable, Weak, Burn and Thorns — plus 10 relics that change
how a run plays (extra energy, starting block, healing after fights, stronger
rewards) and 5 roadside events with real choices.

## Layout

- `game/index.html` — the page
- `game/css/style.css` — all of the game's look (CSS art only, no images)
- `game/src/main.js` — screens and the road
- `game/src/state.js` — the run and its branching map
- `game/src/combat.js` — turns, intents, statuses and damage
- `game/src/cards.js`, `game/src/enemies.js`, `game/src/relics.js`, `game/src/events.js` — the game's data
- `game/src/ui.js` — rendering, floating damage numbers and overlays
- `game/src/shots.js` — `?shot=map|combat|reward|boss` staging for screenshots
- `game/src/audio.js` — synthesized sound effects (WebAudio, no files)
- `game/src/rng.js` — the seeded random stream
- `main.ts` — hands `game/` and `screenshots/` in and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Screenshots

The four screenshots in `screenshots/` are real renders of this game in a browser:
the road, a fight, a card reward, and the boss. The first by name is the cover.

## Balance notes

- A run is 12 rooms: 1 opening fight, then a mix of fights, elites, rests, shops,
  events and a relic cache, ending in the boss at floor 12. Enemy HP grows with
  depth (`+2` per 4 floors) and the boss sits at 92–98 HP.
- The starter deck is 10 cards; a normal fight rewards 1 of 3 cards and 15–30 gold.
  Card removal costs 75 gold at the market, so thinning the deck is a real decision.
- There is no meta-progression between runs: every run starts from the same 10
  cards. What carries over is the player's judgment, not the save file.
- Known limits: keyboard play covers cards 1–7 and End Turn (E); the map itself is
  click-only. Sound is synthesized blips with a mute toggle, not music.

## License

MIT — see `LICENSE`.
