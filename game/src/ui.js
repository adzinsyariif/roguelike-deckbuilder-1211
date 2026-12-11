// Rendering for Emberfall: every screen the player sees, built as plain DOM. The
// combat engine owns the rules; this module owns the pixels, the floating damage
// numbers, the banners and the click handling.
import { describeCard, cardDef } from './cards.js';
import { RELICS } from './relics.js';
import { intentLabel } from './combat.js';

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, cls, html) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html !== undefined) n.innerHTML = html;
  return n;
};

export function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// Build a card's rules text from its effect, so upgraded cards show true numbers.
export function cardText(inst) {
  const card = describeCard(inst);
  const e = card.effect;
  const parts = [];
  if (e.dmg) parts.push(`Deal <b>${e.dmg}</b> damage${e.target === 'all' ? ' to ALL enemies' : ''}${e.hits > 1 ? ` ${e.hits} times` : ''}.`);
  if (e.block) parts.push(`Gain <b>${e.block}</b> Block.`);
  if (e.draw) parts.push(`Draw <b>${e.draw}</b> card${e.draw > 1 ? 's' : ''}.`);
  if (e.energy) parts.push(`Gain <b>${e.energy}</b> Energy.`);
  if (e.heal) parts.push(`Heal <b>${e.heal}</b> HP.`);
  if (e.strength) parts.push(`Gain <b>${e.strength}</b> Strength.`);
  if (e.thorns) parts.push(`Gain <b>${e.thorns}</b> Thorns.`);
  if (e.auraBlock) parts.push(`At the start of your turn, gain <b>${e.auraBlock}</b> Block.`);
  if (e.vulnerable) parts.push(`Apply <b>${e.vulnerable}</b> Vulnerable.`);
  if (e.weak) parts.push(`Apply <b>${e.weak}</b> Weak.`);
  if (e.burn) parts.push(`Apply <b>${e.burn}</b> Burn.`);
  if (e.hpCost) parts.push(`Lose <b>${e.hpCost}</b> HP.`);
  if (e.killBlock) parts.push(`If it defeats the enemy, gain <b>${e.killBlock}</b> Block.`);
  if (e.exhaust) parts.push(`Exhaust.`);
  return parts.join(' ');
}

export function cardNode(inst, opts = {}) {
  const card = describeCard(inst);
  const node = el('div', `card ${card.type}${opts.mini ? ' mini' : ''}`);
  node.dataset.uid = inst.uid;
  if (opts.pick) node.dataset.pick = opts.pick;
  node.innerHTML = `
    <div class="cost">${card.cost}</div>
    ${inst.upgraded ? '<div class="upg">+</div>' : ''}
    <h4>${esc(card.name)}</h4>
    <div class="art">${card.art}</div>
    <div class="type">${card.type}</div>
    <div class="text">${cardText(inst)}</div>`;
  return node;
}

function statusChips(unit) {
  const chips = [];
  if (unit.strength) chips.push(`<span class="status strength">▲ ${unit.strength} Str</span>`);
  if (unit.vulnerable) chips.push(`<span class="status vulnerable">▼ ${unit.vulnerable} Vuln</span>`);
  if (unit.weak) chips.push(`<span class="status weak">▼ ${unit.weak} Weak</span>`);
  if (unit.burn) chips.push(`<span class="status burn">✦ ${unit.burn} Burn</span>`);
  if (unit.thorns) chips.push(`<span class="status thorns">✷ ${unit.thorns} Thorns</span>`);
  if (unit.block) chips.push(`<span class="status block">🛡 ${unit.block} Block</span>`);
  return chips.join('');
}

function relicRow(relics) {
  const row = el('div', 'relicrow');
  for (const id of relics) {
    const r = RELICS[id];
    const chip = el('div', 'relic', r.art);
    chip.title = `${r.name} — ${r.text}`;
    row.appendChild(chip);
  }
  return row;
}

export function topbar(run, extra = '') {
  const bar = el('div', 'topbar');
  bar.innerHTML = `
    <span class="title">EMBERFALL</span>
    <span class="chip">Floor <b>${run.floor}</b> / 12</span>
    <span class="hpbar"><span>HP</span><span class="track"><span class="fill" style="width:${Math.round((run.hp / run.maxHp) * 100)}%"></span></span><b>${run.hp} / ${run.maxHp}</b></span>
    <span class="chip">Gold <b>${run.gold}</b></span>
    ${extra}
    <span class="spacer"></span>
    <button class="btn small" id="mute-btn">Sound: On</button>`;
  bar.appendChild(relicRow(run.relics));
  return bar;
}

export function titleScreen(onStart, onHow) {
  const screen = el('div', 'screen title-screen');
  screen.innerHTML = `
    <h1>EMBERFALL</h1>
    <h2>A Cinderwild Deckbuilder</h2>
    <p class="tag">The Ashen Wilds are burning, and only the Ember Warden walks them willingly.
      Build a deck, outwit what waits on the road, and face the Ashen Matriarch at its end.</p>
    <button class="btn primary" id="start-run">Begin the Run</button>
    <div class="howto">
      <b>Click</b> a card to play it &nbsp;·&nbsp; <b>Click an enemy</b> to aim an attack &nbsp;·&nbsp;
      <span class="kbd">1–7</span> play cards &nbsp;·&nbsp; <span class="kbd">E</span> end turn<br>
      Win fights to take new cards. Rest, trade and find relics on the road. Defeat ends the run.
    </div>`;
  screen.querySelector('#start-run').addEventListener('click', onStart);
  return screen;
}

const NODE_GLYPH = {
  fight: '⚔', elite: '♜', rest: '✚', shop: '◉', event: '?', treasure: '✦', boss: '♛',
};
const NODE_LABEL = {
  fight: 'FIGHT', elite: 'ELITE', rest: 'REST', shop: 'SHOP', event: 'EVENT', treasure: 'RELIC', boss: 'BOSS',
};

export function mapScreen(run, available, onNode) {
  const screen = el('div', 'screen');
  screen.appendChild(topbar(run));
  const wrap = el('div', 'map-wrap');
  const W = 1000, H = 560;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const byId = {};
  for (const col of run.map) for (const n of col) byId[n.id] = n;
  for (const col of run.map) {
    for (const n of col) {
      for (const nextId of n.next || []) {
        const t = byId[nextId];
        if (!t) continue;
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', n.x); line.setAttribute('y1', n.y);
        line.setAttribute('x2', t.x); line.setAttribute('y2', t.y);
        line.setAttribute('class', `map-edge${run.path.includes(n.id) && run.path.includes(t.id) ? ' taken' : ''}`);
        svg.appendChild(line);
      }
    }
  }
  for (const col of run.map) {
    for (const n of col) {
      const isAvailable = available.some((a) => a.id === n.id);
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', `map-node${isAvailable ? ' available' : ''}${n.done ? ' done' : ''}${run.currentNode === n.id ? ' current' : ''}`);
      g.setAttribute('data-node', n.id);
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', n.x); c.setAttribute('cy', n.y);
      c.setAttribute('r', n.kind === 'boss' ? 26 : 20);
      c.setAttribute('class', 'body');
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('x', n.x); t.setAttribute('y', n.y + 5);
      t.textContent = NODE_GLYPH[n.kind];
      const l = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      l.setAttribute('x', n.x); l.setAttribute('y', n.y + 36);
      l.setAttribute('class', 'lbl');
      l.textContent = NODE_LABEL[n.kind];
      g.appendChild(c); g.appendChild(t); g.appendChild(l);
      if (isAvailable) {
        // Map rooms are SVG groups, so give them keyboard access too: tab to a
        // glowing room, press Enter or Space to walk there.
        g.setAttribute('tabindex', '0');
        g.setAttribute('role', 'button');
        g.setAttribute('aria-label', `Walk to ${NODE_LABEL[n.kind]}`);
        g.addEventListener('click', () => onNode(n));
        g.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onNode(n); }
        });
      }
      svg.appendChild(g);
    }
  }
  wrap.appendChild(svg);
  const side = el('div', 'map-side');
  side.innerHTML = `<h3>The Road Ahead</h3>
    <div class="row"><span>Deck</span><b>${run.deck.length} cards</b></div>
    <div class="row"><span>Relics</span><b>${run.relics.length}</b></div>
    <div class="row"><span>Fights won</span><b>${run.fightsWon}</b></div>
    <div class="row"><span>Gold</span><b>${run.gold}</b></div>
    <p style="margin:8px 0 0;color:var(--ink-dim)">Click a glowing room to walk there. The boss waits at the end of the road.</p>`;
  wrap.appendChild(side);
  const legend = el('div', 'map-legend',
    '⚔ Fight &nbsp; ♜ Elite &nbsp; ✚ Rest &nbsp; ◉ Shop &nbsp; ? Event &nbsp; ✦ Relic &nbsp; ♛ Boss');
  wrap.appendChild(legend);
  screen.appendChild(wrap);
  return screen;
}

export function combatScreen(combat, handlers) {
  const run = combat.run;
  const screen = el('div', 'screen combat');
  const bar = topbar(run, `<span class="chip">Turn <b>${combat.turn}</b></span>`);
  const deckBtn = el('button', 'btn small', `Deck (${run.deck.length})`);
  deckBtn.addEventListener('click', handlers.onDeckView);
  bar.appendChild(deckBtn);
  screen.appendChild(bar);

  const banner = el('div', 'turn-banner', combat.turn === 1 ? 'YOUR TURN' : `TURN ${combat.turn}`);
  screen.appendChild(banner);
  requestAnimationFrame(() => banner.classList.add('show'));

  const row = el('div', 'enemy-row');
  for (const enemy of combat.enemies) {
    const node = el('div', `enemy${enemy.alive ? '' : ' dead'}${handlers.selectedCard ? ' targetable' : ''}`);
    node.dataset.uid = enemy.uid;
    const intent = enemy.alive ? intentLabel(enemy.intent) : '';
    const intentCls = enemy.intent?.kind === 'attack' ? 'atk' : enemy.intent?.kind === 'block' ? 'def' : 'buff';
    node.innerHTML = `
      ${enemy.block > 0 ? `<div class="block-badge">${enemy.block}</div>` : ''}
      <div class="portrait" style="background:linear-gradient(180deg, ${enemy.hue}, #1c1008)">${enemy.art}</div>
      <div class="name"><b>${esc(enemy.name)}</b>
        <div class="hp-line">${Math.max(0, enemy.hp)} / ${enemy.maxHp} HP</div>
        <div class="hp-track"><div class="hp-fill" style="width:${Math.max(0, (enemy.hp / enemy.maxHp) * 100)}%"></div></div>
      </div>
      ${enemy.alive ? `<div class="intent ${intentCls}"><span class="ico">${enemy.intent?.kind === 'attack' ? '⚔' : enemy.intent?.kind === 'block' ? '🛡' : '▲'}</span>${esc(intent)}</div>` : ''}
      <div class="statuses">${statusChips(enemy)}</div>`;
    if (enemy.alive) node.addEventListener('click', () => handlers.onEnemyClick(enemy.uid));
    row.appendChild(node);
  }
  screen.appendChild(row);

  const mid = el('div', 'combat-mid');
  const plate = el('div', 'player-plate');
  plate.innerHTML = `
    <div class="avatar">✦</div>
    <div>
      <div style="font-size:17px"><b>Ember Warden</b> &nbsp; <span style="color:var(--ink-dim)">${run.hp} / ${run.maxHp} HP</span></div>
      <div class="statuses" style="justify-content:flex-start">${statusChips({ ...combat, block: combat.block })}</div>
    </div>`;
  mid.appendChild(plate);
  const energy = el('div', 'energy');
  energy.innerHTML = `<span class="orb" id="energy-count">${combat.energy}</span> / ${combat.energyMax} Energy`;
  mid.appendChild(energy);
  const piles = el('div', 'pile-counts');
  piles.innerHTML = `
    <button class="pile" data-pile="draw">Draw ${combat.drawPile.length}</button>
    <button class="pile" data-pile="discard">Discard ${combat.discardPile.length}</button>
    <button class="pile" data-pile="exhaust">Exhaust ${combat.exhaustPile.length}</button>`;
  piles.querySelector('[data-pile="draw"]').addEventListener('click', () => handlers.onPileView('draw'));
  piles.querySelector('[data-pile="discard"]').addEventListener('click', () => handlers.onPileView('discard'));
  piles.querySelector('[data-pile="exhaust"]').addEventListener('click', () => handlers.onPileView('exhaust'));
  mid.appendChild(piles);
  screen.appendChild(mid);

  const hand = el('div', 'hand');
  combat.hand.forEach((inst, i) => {
    const card = describeCard(inst);
    const node = cardNode(inst);
    if (card.cost > combat.energy) node.classList.add('unplayable');
    if (handlers.selectedCard === inst.uid) node.classList.add('selected');
    node.addEventListener('click', () => handlers.onCardClick(inst.uid, i));
    hand.appendChild(node);
  });
  screen.appendChild(hand);

  const endRow = el('div', 'endturn-row');
  const endBtn = el('button', 'btn primary', 'End Turn  (E)');
  endBtn.id = 'end-turn';
  endBtn.addEventListener('click', handlers.onEndTurn);
  endRow.appendChild(endBtn);
  const hint = el('span', '', 'Click a card, then an enemy to attack. <span class="kbd">Esc</span> cancels.');
  hint.style.cssText = 'align-self:center;color:var(--ink-dim);font-size:13px';
  endRow.appendChild(hint);
  screen.appendChild(endRow);
  return screen;
}

// Floating damage / block / heal numbers over a target element or the player plate.
export function fxNumber(target, amount, kind) {
  const fx = $('#fx');
  if (!fx) return;
  let x = window.innerWidth / 2, y = window.innerHeight * 0.4;
  if (target && target !== 'player') {
    const node = document.querySelector(`.enemy[data-uid="${target.uid}"]`);
    if (node) {
      const r = node.getBoundingClientRect();
      x = r.left + r.width / 2 + (Math.random() * 40 - 20);
      y = r.top + 30;
    }
  } else if (target === 'player') {
    const node = document.querySelector('.player-plate');
    if (node) {
      const r = node.getBoundingClientRect();
      x = r.left + r.width / 2;
      y = r.top - 10;
    }
  }
  const span = el('span', `fx-num ${kind}`, `${amount > 0 ? (kind === 'dmg' ? '-' : '+') : ''}${Math.abs(amount)}`);
  span.style.left = `${x}px`;
  span.style.top = `${y}px`;
  fx.appendChild(span);
  setTimeout(() => span.remove(), 1050);
}

export function shakeScreen() {
  const app = $('#app');
  if (!app) return;
  app.classList.remove('shake');
  void app.offsetWidth;
  app.classList.add('shake');
}

export function overlayPanel(title, sub) {
  const overlay = el('div', 'overlay');
  const panel = el('div', 'panel');
  panel.innerHTML = `<h2>${esc(title)}</h2>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}`;
  overlay.appendChild(panel);
  return { overlay, panel };
}

export function rewardPanel(cards, gold, onPick, onSkip) {
  const { overlay, panel } = overlayPanel('Victory — Choose a Card', `Take one card for your deck, or skip. You found ${gold} gold.`);
  const row = el('div', 'choice-row');
  cards.forEach((inst) => {
    const node = cardNode(inst);
    node.addEventListener('click', () => onPick(inst.uid));
    row.appendChild(node);
  });
  panel.appendChild(row);
  const skip = el('button', 'btn ghost', 'Skip');
  skip.style.marginTop = '16px';
  skip.addEventListener('click', onSkip);
  panel.appendChild(skip);
  return overlay;
}

export function deckPanel(title, cards, onPick, note) {
  const { overlay, panel } = overlayPanel(title, note || '');
  const grid = el('div', 'deck-grid');
  cards.forEach((inst) => {
    const node = cardNode(inst, { mini: true });
    if (onPick) node.style.cursor = 'pointer';
    if (onPick) node.addEventListener('click', () => onPick(inst.uid));
    grid.appendChild(node);
  });
  panel.appendChild(grid);
  const close = el('button', 'btn', 'Close');
  close.style.marginTop = '16px';
  close.addEventListener('click', () => overlay.remove());
  panel.appendChild(close);
  return overlay;
}

export function endScreen(won, summary, onRestart) {
  const screen = el('div', 'screen title-screen');
  screen.innerHTML = `
    <div class="big">${won ? '♛' : '✝'}</div>
    <h1 style="font-size:52px">${won ? 'THE MATRIARCH FALLS' : 'THE EMBERS FADE'}</h1>
    <h2>${won ? 'The road is yours. The Cinderwild is quiet — for now.' : 'The Warden falls on the road. The wilds keep their embers.'}</h2>
    <div class="end-stats">
      Floors walked <b>${summary.floors}</b> · Foes felled <b>${summary.kills}</b> · Fights won <b>${summary.fightsWon}</b><br>
      Deck <b>${summary.deckSize} cards</b> · Relics <b>${summary.relics}</b> · Gold <b>${summary.gold}</b> · Run time <b>${summary.minutes} min</b>
    </div>
    <button class="btn primary" id="again">Walk the Road Again</button>`;
  screen.querySelector('#again').addEventListener('click', onRestart);
  return screen;
}
