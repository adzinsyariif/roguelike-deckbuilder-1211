// Emberfall bootstrap: screens, the road, and the glue between the combat engine
// and the DOM. The run lives here; combat.js owns the fight rules, ui.js the pixels.
import { newRun, availableNodes, advanceTo, nodeById, healRun, addGold, addRelic, addCardToDeck, removeCardFromDeck, upgradeCardInDeck, runSummary } from './state.js';
import { startCombat, playCard, endPlayerTurn, playableCards } from './combat.js';
import { CARDS, describeCard, makeCard, cardPrice, REWARD_RARITY } from './cards.js';
import { RELICS, RELIC_POOL } from './relics.js';
import { EVENTS } from './events.js';
import { weighted, shuffle, pick } from './rng.js';
import * as ui from './ui.js';
import { playSound, toggleMute, isMuted } from './audio.js';
import { applyShot } from './shots.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);

let run = null;
let combat = null;
let screen = 'title';
let selectedCard = null;
let shopOffers = null;
let seed = Number(params.get('seed')) || (Math.floor(Math.random() * 1e9) + 1);

function seedEmbers() {
  const layer = document.getElementById('embers');
  for (let i = 0; i < 22; i++) {
    const m = document.createElement('i');
    const size = 3 + Math.random() * 5;
    m.style.width = `${size}px`;
    m.style.height = `${size}px`;
    m.style.left = `${Math.random() * 100}%`;
    m.style.animationDuration = `${7 + Math.random() * 9}s`;
    m.style.animationDelay = `${-Math.random() * 12}s`;
    layer.appendChild(m);
  }
}

function announce(msg) {
  const s = document.getElementById('status');
  if (s) s.textContent = msg;
}

function render() {
  // The victory/defeat screen is written to #app directly; a stray render must
  // never wipe it.
  if (screen === 'end') return;
  app.innerHTML = '';
  if (screen === 'title') {
    app.appendChild(ui.titleScreen(startRun, () => {}));
  } else if (screen === 'map') {
    app.appendChild(ui.mapScreen(run, availableNodes(run), enterNode));
  } else if (screen === 'combat' && combat) {
    app.appendChild(ui.combatScreen(combat, combatHandlers()));
  }
  const mute = document.getElementById('mute-btn');
  if (mute) mute.addEventListener('click', () => {
    const nowMuted = toggleMute();
    mute.textContent = nowMuted ? 'Sound: Off' : 'Sound: On';
  });
}

function wireFx(c) {
  c.fx = {
    num: (target, amount, kind) => ui.fxNumber(target, amount, kind),
    shake: () => ui.shakeScreen(),
    sound: (kind) => playSound(kind),
  };
}

function startRun() {
  run = newRun(seed);
  combat = null;
  screen = 'map';
  announce('A new run begins. Choose a room on the map.');
  render();
}

function enterNode(node) {
  advanceTo(run, node);
  if (node.kind === 'fight' || node.kind === 'elite' || node.kind === 'boss') {
    startFight(node.kind);
  } else if (node.kind === 'rest') {
    showRest();
  } else if (node.kind === 'shop') {
    showShop();
  } else if (node.kind === 'event') {
    showEvent(node.eventId);
  } else if (node.kind === 'treasure') {
    showTreasure();
  }
}

function startFight(kind) {
  combat = startCombat(run, kind);
  wireFx(combat);
  selectedCard = null;
  screen = 'combat';
  announce(`A fight begins: ${combat.enemies.map((e) => e.name).join(', ')}.`);
  render();
}

function combatHandlers() {
  return {
    selectedCard,
    onCardClick: (uid) => {
      if (!combat || combat.over) return;
      const inst = combat.hand.find((c) => c.uid === uid);
      if (!inst) return;
      const card = describeCard(inst);
      if (card.cost > combat.energy) return;
      if (card.type === 'attack') {
        selectedCard = selectedCard === uid ? null : uid;
        render();
        return;
      }
      const res = playCard(combat, uid);
      if (res.ok) {
        selectedCard = null;
        afterPlay();
      }
    },
    onEnemyClick: (enemyUid) => {
      if (!combat || combat.over) return;
      if (selectedCard == null) return;
      const res = playCard(combat, selectedCard, enemyUid);
      if (res.ok) {
        selectedCard = null;
        afterPlay();
      } else {
        selectedCard = null;
        render();
      }
    },
    onEndTurn: () => {
      if (!combat || combat.over) return;
      selectedCard = null;
      endPlayerTurn(combat);
      afterPlay();
    },
    onDeckView: () => showDeckOverlay('Your Deck', run.deck),
    onPileView: (pile) => {
      const cards = pile === 'draw' ? combat.drawPile : pile === 'discard' ? combat.discardPile : combat.exhaustPile;
      showDeckOverlay(`${pile[0].toUpperCase() + pile.slice(1)} Pile (${cards.length})`, cards);
    },
  };
}

function afterPlay() {
  if (!combat) return;
  if (combat.over) {
    if (combat.won) {
      playSound('win');
      finishFightWon();
    } else {
      playSound('lose');
      screen = 'end';
      app.innerHTML = '';
      app.appendChild(ui.endScreen(false, runSummary(run), restart));
    }
    return;
  }
  render();
}

function rollRewardCards(n) {
  const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
  const chosen = new Set();
  while (chosen.size < n) {
    const rarity = weighted(run.rng, REWARD_RARITY);
    const ofRarity = pool.filter((id) => CARDS[id].rarity === rarity && !chosen.has(id));
    if (ofRarity.length) chosen.add(pick(run.rng, ofRarity));
    else chosen.add(pick(run.rng, pool.filter((id) => !chosen.has(id))));
  }
  return [...chosen].map((id) => makeCard(id));
}

function finishFightWon() {
  const isBoss = combat.kind === 'boss';
  addGold(run, combat.goldReward);
  if (combat.goldReward) playSound('coin');
  if (isBoss) {
    screen = 'end';
    app.innerHTML = '';
    app.appendChild(ui.endScreen(true, runSummary(run), restart));
    return;
  }
  const count = run.relics.includes('luckyCinder') ? 4 : 3;
  const cards = rollRewardCards(count);
  const overlay = ui.rewardPanel(cards, combat.goldReward,
    (uid) => {
      const inst = cards.find((c) => c.uid === uid);
      if (inst) run.deck.push(inst);
      overlay.remove();
      screen = 'map';
      render();
    },
    () => {
      overlay.remove();
      screen = 'map';
      render();
    });
  document.body.appendChild(overlay);
  screen = 'map';
  render();
}

function showDeckOverlay(title, cards, onPick, note) {
  const overlay = ui.deckPanel(title, cards, onPick ? (uid) => {
    onPick(uid);
    overlay.remove();
  } : null, note);
  document.body.appendChild(overlay);
}

function showRest() {
  const { overlay, panel } = ui.overlayPanel('Campfire', 'The road pauses here. Rest, or hone a card.');
  const opts = document.createElement('div');
  opts.className = 'rest-options';
  opts.innerHTML = `
    <div class="rest-opt" id="rest-heal"><h3>✚ Rest</h3><p>Heal 30% of your max HP (${Math.round(run.maxHp * 0.3)} HP).</p></div>
    <div class="rest-opt" id="rest-upgrade"><h3>⚒ Sharpen</h3><p>Upgrade one card in your deck.</p></div>
    <div class="rest-opt" id="rest-leave"><h3>➤ Move On</h3><p>Leave the campfire behind.</p></div>`;
  panel.appendChild(opts);
  opts.querySelector('#rest-heal').addEventListener('click', () => {
    healRun(run, Math.round(run.maxHp * 0.3));
    playSound('heal');
    overlay.remove();
    screen = 'map';
    render();
  });
  opts.querySelector('#rest-upgrade').addEventListener('click', () => {
    overlay.remove();
    const upgradable = run.deck.filter((c) => !c.upgraded);
    if (!upgradable.length) {
      screen = 'map';
      render();
      return;
    }
    showDeckOverlay('Choose a card to upgrade', run.deck, (uid) => {
      upgradeCardInDeck(run, uid);
      playSound('coin');
      screen = 'map';
      render();
    }, 'Click a card to upgrade it. Upgraded cards hit harder and guard better.');
  });
  opts.querySelector('#rest-leave').addEventListener('click', () => {
    overlay.remove();
    screen = 'map';
    render();
  });
  document.body.appendChild(overlay);
}

function rollShopOffers() {
  const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
  const cards = [];
  const used = new Set();
  while (cards.length < 4) {
    const rarity = weighted(run.rng, REWARD_RARITY);
    const ofRarity = pool.filter((id) => CARDS[id].rarity === rarity && !used.has(id));
    const id = ofRarity.length ? pick(run.rng, ofRarity) : pick(run.rng, pool.filter((x) => !used.has(x)));
    used.add(id);
    cards.push({ inst: makeCard(id), price: cardPrice(CARDS[id]), sold: false });
  }
  const relicPool = RELIC_POOL.filter((id) => !run.relics.includes(id));
  const relic = relicPool.length ? { id: pick(run.rng, relicPool), price: 95, sold: false } : null;
  return { cards, relic, removalPrice: 75 };
}

function showShop() {
  shopOffers = rollShopOffers();
  const { overlay, panel } = ui.overlayPanel('Roadside Market', `Gold: ${run.gold}. Spend it well — the road only gets harder.`);
  const grid = document.createElement('div');
  grid.className = 'shop-grid';
  const renderShop = () => {
    grid.innerHTML = '';
    const cardSection = document.createElement('div');
    cardSection.className = 'shop-section';
    cardSection.innerHTML = '<h3>Cards</h3>';
    const cardRow = document.createElement('div');
    cardRow.className = 'shop-cards';
    shopOffers.cards.forEach((offer) => {
      const item = document.createElement('div');
      item.className = `shop-item${offer.sold ? ' sold' : ''}`;
      const node = ui.cardNode(offer.inst, { mini: true });
      const buy = document.createElement('button');
      buy.className = 'btn small';
      buy.textContent = offer.sold ? 'Sold' : `Buy — ${offer.price}g`;
      buy.disabled = offer.sold || run.gold < offer.price;
      buy.addEventListener('click', () => {
        addGold(run, -offer.price);
        run.deck.push(offer.inst);
        offer.sold = true;
        playSound('coin');
        renderShop();
      });
      item.appendChild(node);
      item.appendChild(buy);
      cardRow.appendChild(item);
    });
    cardSection.appendChild(cardRow);
    grid.appendChild(cardSection);
    if (shopOffers.relic) {
      const relicSection = document.createElement('div');
      relicSection.className = 'shop-section';
      const r = RELICS[shopOffers.relic.id];
      relicSection.innerHTML = `<h3>Relic</h3>
        <p style="font-size:15px"><b>${r.art} ${r.name}</b> — ${r.text}</p>`;
      const buy = document.createElement('button');
      buy.className = 'btn small';
      buy.textContent = shopOffers.relic.sold ? 'Sold' : `Buy — ${shopOffers.relic.price}g`;
      buy.disabled = shopOffers.relic.sold || run.gold < shopOffers.relic.price;
      buy.addEventListener('click', () => {
        addGold(run, -shopOffers.relic.price);
        giveRelic(shopOffers.relic.id);
        shopOffers.relic.sold = true;
        playSound('coin');
        renderShop();
      });
      relicSection.appendChild(buy);
      grid.appendChild(relicSection);
    }
    const serviceSection = document.createElement('div');
    serviceSection.className = 'shop-section';
    serviceSection.innerHTML = '<h3>Services</h3>';
    const removeBtn = document.createElement('button');
    removeBtn.className = 'btn small';
    removeBtn.textContent = `Remove a card — ${shopOffers.removalPrice}g`;
    removeBtn.disabled = run.gold < shopOffers.removalPrice || run.deck.length <= 4;
    removeBtn.addEventListener('click', () => {
      showDeckOverlay('Choose a card to remove', run.deck, (uid) => {
        addGold(run, -shopOffers.removalPrice);
        removeCardFromDeck(run, uid);
        playSound('coin');
        renderShop();
      }, 'Removing a card thins your deck, so your best cards show up more often.');
    });
    serviceSection.appendChild(removeBtn);
    grid.appendChild(serviceSection);
  };
  renderShop();
  panel.appendChild(grid);
  const leave = document.createElement('button');
  leave.className = 'btn';
  leave.style.marginTop = '16px';
  leave.textContent = 'Leave the Market';
  leave.addEventListener('click', () => {
    overlay.remove();
    screen = 'map';
    render();
  });
  panel.appendChild(leave);
  document.body.appendChild(overlay);
}

function giveRelic(id) {
  addRelic(run, id);
  if (id === 'obsidianHeart') {
    run.maxHp += 8;
    healRun(run, 8);
  }
  if (id === 'emberCoin') addGold(run, 40);
}

function showTreasure() {
  const pool = RELIC_POOL.filter((id) => !run.relics.includes(id));
  const { overlay, panel } = ui.overlayPanel('Buried Cache', 'Something glints beneath the ash.');
  if (!pool.length) {
    panel.insertAdjacentHTML('beforeend', '<p class="sub">The cache is empty — you already carry every relic the wilds offer. Take 40 gold instead.</p>');
    addGold(run, 40);
  } else {
    const id = pick(run.rng, pool);
    const r = RELICS[id];
    panel.insertAdjacentHTML('beforeend', `<p style="font-size:22px">${r.art}</p><p style="font-size:18px"><b>${r.name}</b></p><p class="sub">${r.text}</p>`);
    giveRelic(id);
    playSound('win');
  }
  const take = document.createElement('button');
  take.className = 'btn primary';
  take.style.marginTop = '12px';
  take.textContent = 'Take It and Move On';
  take.addEventListener('click', () => {
    overlay.remove();
    screen = 'map';
    render();
  });
  panel.appendChild(take);
  document.body.appendChild(overlay);
}

function showEvent(eventId) {
  const ev = EVENTS[eventId];
  const { overlay, panel } = ui.overlayPanel(ev.name, '');
  panel.insertAdjacentHTML('beforeend', `<div class="event-art">${ev.art}</div><p class="sub" style="font-size:16px;line-height:1.55">${ev.text}</p>`);
  const opts = document.createElement('div');
  opts.className = 'event-opts';
  ev.options.forEach((opt) => {
    const btn = document.createElement('button');
    btn.className = 'btn';
    btn.textContent = `${opt.label} — ${opt.hint}`;
    btn.addEventListener('click', () => {
      const outcome = opt.run(run);
      if (outcome.disabled) {
        // An option the traveller cannot afford (the trader's card): say so and
        // let them pick another option instead of handing them a free card.
        opts.innerHTML = `<p class="sub" style="font-size:16px">Not enough gold for that.</p>`;
        const back = document.createElement('button');
        back.className = 'btn primary';
        back.textContent = 'Choose again';
        back.addEventListener('click', () => { overlay.remove(); showEvent(eventId); });
        opts.appendChild(back);
        return;
      }
      applyEventOutcome(outcome);
      opts.innerHTML = `<p class="sub" style="font-size:16px">${eventResultText(outcome)}</p>`;
      const cont = document.createElement('button');
      cont.className = 'btn primary';
      cont.textContent = 'Continue';
      cont.addEventListener('click', () => {
        overlay.remove();
        if (run.hp <= 0) {
          screen = 'end';
          app.innerHTML = '';
          app.appendChild(ui.endScreen(false, runSummary(run), restart));
        } else {
          screen = 'map';
          render();
        }
      });
      opts.appendChild(cont);
    });
    opts.appendChild(btn);
  });
  panel.appendChild(opts);
  document.body.appendChild(overlay);
}

function applyEventOutcome(o) {
  if (o.hp) {
    if (o.hp > 0) healRun(run, o.hp);
    else run.hp = Math.max(1, run.hp + o.hp);
  }
  if (o.maxHp) {
    run.maxHp = Math.max(10, run.maxHp + o.maxHp);
    run.hp = Math.min(run.hp, run.maxHp);
  }
  if (o.gold) addGold(run, o.gold);
  if (o.relic) {
    const pool = RELIC_POOL.filter((id) => !run.relics.includes(id));
    if (pool.length) giveRelic(pick(run.rng, pool));
  }
  if (o.card) {
    const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');
    addCardToDeck(run, pick(run.rng, pool));
  }
}

function eventResultText(o) {
  const bits = [];
  if (o.hp > 0) bits.push(`You recover ${o.hp} HP.`);
  if (o.hp < 0) bits.push(`You lose ${-o.hp} HP.`);
  if (o.maxHp > 0) bits.push(`Your max HP rises by ${o.maxHp}.`);
  if (o.maxHp < 0) bits.push(`Your max HP falls by ${-o.maxHp}.`);
  if (o.gold > 0) bits.push(`You gain ${o.gold} gold.`);
  if (o.gold < 0) bits.push(`You pay ${-o.gold} gold.`);
  if (o.relic) bits.push('A relic joins your pack.');
  if (o.card) bits.push('A new card joins your deck.');
  return bits.length ? bits.join(' ') : 'Nothing changes. The road goes on.';
}

function restart() {
  seed = Math.floor(Math.random() * 1e9) + 1;
  run = null;
  combat = null;
  startRun();
}

document.addEventListener('keydown', (e) => {
  if (screen !== 'combat' || !combat || combat.over) return;
  if (e.key >= '1' && e.key <= '7') {
    const idx = Number(e.key) - 1;
    const inst = combat.hand[idx];
    if (inst) combatHandlers().onCardClick(inst.uid);
  } else if (e.key === 'e' || e.key === 'E') {
    combatHandlers().onEndTurn();
  } else if (e.key === 'Escape') {
    selectedCard = null;
    render();
  }
});

seedEmbers();
render();
if (params.get('shot')) {
  applyShot({ startRun, enterNode, run: () => run, combat: () => combat, render, setScreen: (s) => { screen = s; }, setCombat: (c) => { combat = c; } }, params.get('shot'), seed);
}
