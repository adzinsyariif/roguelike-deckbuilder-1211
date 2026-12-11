// Card library for Emberfall. Every card is original: its own name, art glyph and
// wording. Types: attack (needs a target), skill (plays at once), power (lasts the fight).
// Effects are data: { dmg, hits, block, draw, energy, heal, vulnerable, weak, burn,
// strength, thorns, exhaust, target: 'enemy' | 'all' | 'self' }.
// Rarity: starter, common, uncommon, rare. `up` is the upgraded form's bonus.
export const CARDS = {
  cinderSlash: {
    name: 'Cinder Slash', type: 'attack', cost: 1, rarity: 'starter', art: '✦',
    text: 'Deal 6 damage.',
    effect: { dmg: 6 },
    up: { dmg: 9 },
  },
  hearthGuard: {
    name: 'Hearth Guard', type: 'skill', cost: 1, rarity: 'starter', art: '◆',
    text: 'Gain 5 Block.',
    effect: { block: 5 },
    up: { block: 8 },
  },
  sparkFan: {
    name: 'Spark Fan', type: 'attack', cost: 1, rarity: 'starter', art: '❖',
    text: 'Deal 3 damage to ALL enemies.',
    effect: { dmg: 3, target: 'all' },
    up: { dmg: 5, target: 'all' },
  },
  kindle: {
    name: 'Kindle', type: 'skill', cost: 0, rarity: 'starter', art: '●',
    text: 'Gain 1 Energy. Draw 1 card.',
    effect: { energy: 1, draw: 1 },
    up: { energy: 1, draw: 2 },
  },
  secondWind: {
    name: 'Second Wind', type: 'skill', cost: 1, rarity: 'starter', art: '✚',
    text: 'Heal 4 HP. Draw 1 card.',
    effect: { heal: 4, draw: 1 },
    up: { heal: 7, draw: 1 },
  },
  briarLash: {
    name: 'Briar Lash', type: 'attack', cost: 1, rarity: 'common', art: '✕',
    text: 'Deal 4 damage. Apply 2 Vulnerable.',
    effect: { dmg: 4, vulnerable: 2 },
    up: { dmg: 6, vulnerable: 2 },
  },
  coalPunch: {
    name: 'Coal Punch', type: 'attack', cost: 2, rarity: 'common', art: '■',
    text: 'Deal 11 damage.',
    effect: { dmg: 11 },
    up: { dmg: 15 },
  },
  sparkSpray: {
    name: 'Spark Spray', type: 'attack', cost: 0, rarity: 'common', art: '⁂',
    text: 'Deal 2 damage. Draw 1 card.',
    effect: { dmg: 2, draw: 1 },
    up: { dmg: 4, draw: 1 },
  },
  guttingGust: {
    name: 'Gutting Gust', type: 'attack', cost: 1, rarity: 'common', art: '≋',
    text: 'Deal 7 damage. Apply 1 Weak.',
    effect: { dmg: 7, weak: 1 },
    up: { dmg: 9, weak: 2 },
  },
  stonewall: {
    name: 'Stonewall', type: 'skill', cost: 2, rarity: 'common', art: '▣',
    text: 'Gain 10 Block.',
    effect: { block: 10 },
    up: { block: 14 },
  },
  smokeVeil: {
    name: 'Smoke Veil', type: 'skill', cost: 1, rarity: 'common', art: '◐',
    text: 'Gain 6 Block. Draw 1 card.',
    effect: { block: 6, draw: 1 },
    up: { block: 9, draw: 1 },
  },
  ashenStep: {
    name: 'Ashen Step', type: 'skill', cost: 0, rarity: 'common', art: '➤',
    text: 'Gain 2 Block. Draw 1 card.',
    effect: { block: 2, draw: 1 },
    up: { block: 5, draw: 1 },
  },
  focusBrew: {
    name: 'Focus Brew', type: 'skill', cost: 1, rarity: 'common', art: '⚗',
    text: 'Draw 2 cards.',
    effect: { draw: 2 },
    up: { draw: 3 },
  },
  emberWard: {
    name: 'Ember Ward', type: 'skill', cost: 1, rarity: 'common', art: '⛨',
    text: 'Gain 5 Block. Gain 1 Strength.',
    effect: { block: 5, strength: 1 },
    up: { block: 8, strength: 1 },
  },
  bloodTithe: {
    name: 'Blood Tithe', type: 'skill', cost: 0, rarity: 'uncommon', art: '♦',
    text: 'Lose 3 HP. Gain 2 Energy.',
    effect: { hpCost: 3, energy: 2 },
    up: { hpCost: 2, energy: 2 },
  },
  wildfire: {
    name: 'Wildfire', type: 'attack', cost: 2, rarity: 'uncommon', art: '✹',
    text: 'Deal 8 damage to ALL enemies. Apply 2 Burn.',
    effect: { dmg: 8, target: 'all', burn: 2 },
    up: { dmg: 11, target: 'all', burn: 3 },
  },
  meteor: {
    name: 'Meteor', type: 'attack', cost: 3, rarity: 'rare', art: '☄',
    text: 'Deal 18 damage. Exhaust.',
    effect: { dmg: 18, exhaust: true },
    up: { dmg: 24, exhaust: true },
  },
  cauterize: {
    name: 'Cauterize', type: 'skill', cost: 1, rarity: 'uncommon', art: '✚',
    text: 'Heal 6 HP. Exhaust.',
    effect: { heal: 6, exhaust: true },
    up: { heal: 10, exhaust: true },
  },
  rally: {
    name: 'Rally', type: 'skill', cost: 2, rarity: 'uncommon', art: '⚑',
    text: 'Gain 2 Strength. Draw 1 card.',
    effect: { strength: 2, draw: 1 },
    up: { strength: 3, draw: 1 },
  },
  coalHeart: {
    name: 'Coal Heart', type: 'power', cost: 1, rarity: 'uncommon', art: '♥',
    text: 'Gain 2 Strength.',
    effect: { strength: 2 },
    up: { strength: 3 },
  },
  emberAura: {
    name: 'Ember Aura', type: 'power', cost: 1, rarity: 'uncommon', art: '◉',
    text: 'At the start of your turn, gain 3 Block.',
    effect: { auraBlock: 3 },
    up: { auraBlock: 5 },
  },
  thornmail: {
    name: 'Thornmail', type: 'power', cost: 1, rarity: 'rare', art: '✷',
    text: 'Gain 3 Thorns.',
    effect: { thorns: 3 },
    up: { thorns: 5 },
  },
  flameArc: {
    name: 'Flame Arc', type: 'attack', cost: 1, rarity: 'uncommon', art: '⌒',
    text: 'Deal 5 damage. If it defeats the enemy, gain 4 Block.',
    effect: { dmg: 5, killBlock: 4 },
    up: { dmg: 8, killBlock: 6 },
  },
};

export const STARTER_DECK = [
  'cinderSlash', 'cinderSlash', 'cinderSlash', 'cinderSlash',
  'hearthGuard', 'hearthGuard', 'hearthGuard',
  'sparkFan', 'kindle', 'secondWind',
];

// Rarity weights for card rewards and the shop.
export const REWARD_RARITY = [['common', 62], ['uncommon', 28], ['rare', 10]];

export function cardDef(id) {
  return CARDS[id];
}

// A playable instance: the definition plus upgrade state and a unique id.
let nextUid = 1;
export function makeCard(id, upgraded = false) {
  const def = CARDS[id];
  if (!def) throw new Error(`unknown card id: ${id}`);
  return { uid: nextUid++, id, upgraded };
}

export function describeCard(inst) {
  const def = CARDS[inst.id];
  if (!inst.upgraded) return def;
  const eff = { ...def.effect, ...def.up };
  return { ...def, effect: eff, name: `${def.name}+` };
}

export function cardPrice(def) {
  if (def.rarity === 'rare') return 68;
  if (def.rarity === 'uncommon') return 48;
  return 34;
}
