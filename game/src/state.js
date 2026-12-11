// Run state for Emberfall: the run's seed, the Warden's deck and relics, and the
// branching road of rooms that ends in the boss. A run is 12 columns of nodes; the
// player walks one node per column, and the boss waits in the last.
import { makeRng, range, pick, shuffle, weighted } from './rng.js';
import { STARTER_DECK, makeCard } from './cards.js';
import { EVENT_POOL } from './events.js';

export const MAP_COLUMNS = 12;
export const BOSS_COLUMN = 11;

const NODE_KINDS = [
  ['fight', 52], ['event', 16], ['rest', 12], ['shop', 10], ['treasure', 10],
];

function nodeKindFor(rng, col) {
  if (col === 0) return 'fight';
  if (col === 4 || col === 8) return weighted(rng, [['elite', 45], ['fight', 55]]);
  if (col === 10) return 'rest';
  return weighted(rng, NODE_KINDS);
}

export function newRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed,
    rng,
    hp: 70,
    maxHp: 70,
    gold: 60,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [],
    floor: 0,
    map: [],
    currentNode: null,
    path: [],
    kills: 0,
    fightsWon: 0,
    startedAt: Date.now(),
  };
  run.map = buildMap(rng);
  return run;
}

function buildMap(rng) {
  const columns = [];
  for (let col = 0; col < MAP_COLUMNS; col++) {
    const count = col === BOSS_COLUMN ? 1 : col === 0 ? 1 : 2 + (rng() < 0.45 ? 1 : 0);
    const nodes = [];
    for (let row = 0; row < count; row++) {
      const kind = col === BOSS_COLUMN ? 'boss' : nodeKindFor(rng, col);
      const node = {
        id: `c${col}r${row}`,
        col, row, kind,
        done: false,
        eventId: kind === 'event' ? pick(rng, EVENT_POOL) : null,
        x: 0, y: 0,
      };
      nodes.push(node);
    }
    columns.push(nodes);
  }
  // Lay out nodes on a 1000x560 canvas, then link each node to 1-2 nodes ahead
  // that sit within one row of it, so every road stays walkable.
  for (let col = 0; col < MAP_COLUMNS; col++) {
    const nodes = columns[col];
    nodes.forEach((node, i) => {
      node.x = 70 + col * 82;
      node.y = nodes.length === 1 ? 280 : 130 + i * (300 / (nodes.length - 1));
    });
  }
  for (let col = 0; col < MAP_COLUMNS - 1; col++) {
    for (const node of columns[col]) {
      const ahead = columns[col + 1];
      const near = ahead.filter((n) => Math.abs(n.row - node.row) <= 1);
      const targets = near.length ? near : ahead;
      node.next = shuffle(rng, targets).slice(0, targets.length > 1 && rng() < 0.6 ? 2 : 1).map((n) => n.id);
    }
  }
  return columns;
}

export function nodeById(run, id) {
  for (const col of run.map) for (const n of col) if (n.id === id) return n;
  return null;
}

export function availableNodes(run) {
  if (!run.currentNode) return run.map[0];
  const current = nodeById(run, run.currentNode);
  return current.next.map((id) => nodeById(run, id)).filter(Boolean);
}

export function advanceTo(run, node) {
  // Walking the same room twice must not count twice.
  if (node.done) return;
  node.done = true;
  run.currentNode = node.id;
  run.floor = node.col + 1;
  run.path.push(node.id);
}

export function healRun(run, amount) {
  run.hp = Math.min(run.maxHp, run.hp + amount);
}

export function damageRun(run, amount) {
  run.hp = Math.max(0, run.hp - amount);
  return run.hp <= 0;
}

export function addGold(run, amount) {
  run.gold = Math.max(0, run.gold + amount);
}

export function addRelic(run, relicId) {
  if (!run.relics.includes(relicId)) run.relics.push(relicId);
}

export function addCardToDeck(run, cardId, upgraded = false) {
  const card = makeCard(cardId, upgraded);
  run.deck.push(card);
  return card;
}

export function removeCardFromDeck(run, uid) {
  const i = run.deck.findIndex((c) => c.uid === uid);
  if (i >= 0) run.deck.splice(i, 1);
}

export function upgradeCardInDeck(run, uid) {
  const card = run.deck.find((c) => c.uid === uid);
  if (card && !card.upgraded) card.upgraded = true;
  return card;
}

export function runSummary(run) {
  const minutes = Math.max(1, Math.round((Date.now() - run.startedAt) / 60000));
  return {
    floors: run.floor,
    kills: run.kills,
    fightsWon: run.fightsWon,
    deckSize: run.deck.length,
    relics: run.relics.length,
    gold: run.gold,
    minutes,
  };
}
