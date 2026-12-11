// Relics for Emberfall: passive treasures that change how a run plays. Each one is
// original, with a plain-English effect the combat engine honours.
export const RELICS = {
  kindledLantern: {
    name: 'Kindled Lantern', art: '✧',
    text: 'On the first turn of each combat, gain 1 Energy.',
    apply: 'firstTurnEnergy',
  },
  whetstone: {
    name: 'Whetstone', art: '▬',
    text: 'Your first attack each turn deals 2 extra damage.',
    apply: 'firstAttackBonus',
  },
  featherCharm: {
    name: 'Feather Charm', art: '❧',
    text: 'Start each combat with 4 Block.',
    apply: 'startBlock',
  },
  oldCompass: {
    name: 'Old Compass', art: '◎',
    text: 'Heal 4 HP after each fight.',
    apply: 'healAfterFight',
  },
  pocketForge: {
    name: 'Pocket Forge', art: '⚒',
    text: 'At the start of each combat, gain 1 Strength.',
    apply: 'startStrength',
  },
  obsidianHeart: {
    name: 'Obsidian Heart', art: '♥',
    text: 'Raise your max HP by 8 and heal 8 HP.',
    apply: 'maxHp',
  },
  thornmailCharm: {
    name: 'Thornmail Charm', art: '✷',
    text: 'Gain 2 Thorns at the start of each combat.',
    apply: 'startThorns',
  },
  swiftBoots: {
    name: 'Swift Boots', art: '➤',
    text: 'Draw 1 extra card on the first turn of each combat.',
    apply: 'firstTurnDraw',
  },
  luckyCinder: {
    name: 'Lucky Cinder', art: '✶',
    text: 'Card rewards offer 4 cards instead of 3.',
    apply: 'rewardPlusOne',
  },
  emberCoin: {
    name: 'Ember Coin', art: '◉',
    text: 'Gain 40 gold at once.',
    apply: 'goldNow',
  },
};

export const RELIC_POOL = Object.keys(RELICS);
