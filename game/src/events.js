// Roadside events for Emberfall: short choices with a cost and a payoff. Each event
// offers two or three options; picking one applies its outcome at once.
export const EVENTS = {
  wanderingTrader: {
    name: 'Wandering Trader', art: '⚖',
    text: 'A trader wrapped in ash-grey cloth opens a case of warm relics. "One is free to a fellow traveller," she says, "but the road remembers debts."',
    options: [
      { label: 'Take a relic, lose 5 max HP', hint: 'Gain a random relic. Your max HP falls by 5.', run: (s) => ({ relic: true, maxHp: -5 }) },
      { label: 'Buy a card for 30 gold', hint: 'Add a random card to your deck.', run: (s) => ({ card: true, gold: -30, disabled: s.gold < 30 }) },
      { label: 'Walk on', hint: 'Nothing changes.', run: () => ({}) },
    ],
  },
  emberShrine: {
    name: 'Ember Shrine', art: '✦',
    text: 'A shrine of banked coals hums in the dark. The keeper’s ghost offers a bargain: feed it your warmth, and it will feed you strength.',
    options: [
      { label: 'Offer 6 HP, gain 6 max HP', hint: 'Lose 6 HP now, raise max HP by 6.', run: () => ({ hp: -6, maxHp: 6 }) },
      { label: 'Rest by the coals', hint: 'Heal 10 HP.', run: () => ({ hp: 10 }) },
      { label: 'Leave it be', hint: 'Nothing changes.', run: () => ({}) },
    ],
  },
  oldWell: {
    name: 'Old Well', art: '◉',
    text: 'A stone well stands where no village does. Something glints at the bottom, and the rope looks strong enough.',
    options: [
      { label: 'Climb down for the glint', hint: 'Gain 45 gold.', run: () => ({ gold: 45 }) },
      { label: 'Drink and move on', hint: 'Heal 8 HP.', run: () => ({ hp: 8 }) },
      { label: 'Ignore it', hint: 'Nothing changes.', run: () => ({}) },
    ],
  },
  cursedIdol: {
    name: 'Cursed Idol', art: '♛',
    text: 'An idol of blackened gold stares from a hollow tree. It feels warm, and it feels hungry.',
    options: [
      { label: 'Take the idol', hint: 'Gain a random relic. Lose 7 HP.', run: () => ({ relic: true, hp: -7 }) },
      { label: 'Smash it', hint: 'Gain 25 gold.', run: () => ({ gold: 25 }) },
      { label: 'Back away slowly', hint: 'Nothing changes.', run: () => ({}) },
    ],
  },
  lostScout: {
    name: 'Lost Scout', art: '➤',
    text: 'A scout of the Ember Ward leans on a broken spear. "Take my spare technique," she wheezes, "and tell the Ward the road is worse than they think."',
    options: [
      { label: 'Learn her technique', hint: 'Add a random card to your deck.', run: () => ({ card: true }) },
      { label: 'Share your rations', hint: 'Heal 12 HP.', run: () => ({ hp: 12 }) },
      { label: 'Press on alone', hint: 'Nothing changes.', run: () => ({}) },
    ],
  },
};

export const EVENT_POOL = Object.keys(EVENTS);
