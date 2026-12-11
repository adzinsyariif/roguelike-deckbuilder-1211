// Enemy library for Emberfall. Every enemy is original: its own name, portrait glyph,
// colour and behaviour. An enemy acts from a small pattern of moves; each turn it picks
// one and telegraphs it as an intent the player can read before the hit.
// Move kinds: attack (dmg, hits), block, strength, vulnerable, weak, burn, summon, heal.
export const ENEMIES = {
  ashHound: {
    name: 'Ash Hound', art: '◉', hue: '#8a5a2a', hp: [24, 28],
    moves: [
      { kind: 'attack', dmg: 6, weight: 3 },
      { kind: 'attack', dmg: 4, hits: 2, weight: 2 },
      { kind: 'strength', amount: 2, weight: 1 },
    ],
  },
  cinderImp: {
    name: 'Cinder Imp', art: '✦', hue: '#b3541e', hp: [16, 20],
    moves: [
      { kind: 'attack', dmg: 4, burn: 2, weight: 3 },
      { kind: 'attack', dmg: 7, weight: 2 },
      { kind: 'vulnerable', amount: 1, weight: 1 },
    ],
  },
  brambleWolf: {
    name: 'Bramble Wolf', art: '✕', hue: '#4a6a3a', hp: [28, 33], thorns: 2,
    moves: [
      { kind: 'attack', dmg: 7, weight: 3 },
      { kind: 'weak', amount: 1, weight: 2 },
      { kind: 'attack', dmg: 5, hits: 2, weight: 1 },
    ],
  },
  gloomMoth: {
    name: 'Gloom Moth', art: '❖', hue: '#5a4a7a', hp: [18, 22],
    moves: [
      { kind: 'vulnerable', amount: 2, weight: 2 },
      { kind: 'attack', dmg: 5, weight: 3 },
      { kind: 'weak', amount: 1, weight: 1 },
    ],
  },
  emberWisp: {
    name: 'Ember Wisp', art: '●', hue: '#c07a2a', hp: [12, 15],
    moves: [
      { kind: 'attack', dmg: 3, hits: 2, weight: 3 },
      { kind: 'attack', dmg: 5, burn: 1, weight: 2 },
    ],
  },
  ridgeTroll: {
    name: 'Ridge Troll', art: '■', hue: '#6a5a4a', hp: [40, 46], thorns: 1,
    moves: [
      { kind: 'block', amount: 9, weight: 2 },
      { kind: 'attack', dmg: 11, weight: 3 },
      { kind: 'strength', amount: 2, weight: 1 },
    ],
  },
  ashKnight: {
    name: 'Ash Knight', art: '♜', hue: '#7a2a2a', hp: [52, 58], elite: true,
    moves: [
      { kind: 'attack', dmg: 9, weight: 3 },
      { kind: 'block', amount: 10, weight: 2 },
      { kind: 'strength', amount: 3, weight: 1 },
      { kind: 'attack', dmg: 6, hits: 2, weight: 2 },
    ],
  },
  hollowHound: {
    name: 'Hollow Hound', art: '◈', hue: '#3a3a5a', hp: [56, 62], elite: true,
    moves: [
      { kind: 'attack', dmg: 8, weak: 1, weight: 3 },
      { kind: 'vulnerable', amount: 2, weight: 2 },
      { kind: 'attack', dmg: 12, weight: 2 },
    ],
  },
  ashenMatriarch: {
    name: 'The Ashen Matriarch', art: '♛', hue: '#8a2a4a', hp: [92, 98], boss: true,
    moves: [
      { kind: 'attack', dmg: 10, weight: 3 },
      { kind: 'attack', dmg: 6, hits: 2, weight: 2 },
      { kind: 'summon', weight: 2 },
      { kind: 'attack', dmg: 14, burn: 2, weight: 2 },
      { kind: 'strength', amount: 3, weight: 1 },
    ],
  },
};

// Which enemies can appear in a normal fight, by floor depth.
export const FIGHT_POOLS = [
  ['ashHound', 'cinderImp', 'emberWisp'],
  ['ashHound', 'brambleWolf', 'gloomMoth', 'cinderImp'],
  ['brambleWolf', 'gloomMoth', 'ridgeTroll', 'emberWisp'],
  ['ridgeTroll', 'brambleWolf', 'gloomMoth', 'ashHound'],
];

export const ELITE_POOL = ['ashKnight', 'hollowHound'];
