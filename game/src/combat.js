// Combat engine for Emberfall: turns, intents, statuses and damage. This module
// holds no DOM: it mutates a combat object and reports what happened so the UI can
// show floating numbers, shakes and banners.
import { range, pick, shuffle, weighted } from './rng.js';
import { ENEMIES, FIGHT_POOLS, ELITE_POOL } from './enemies.js';
import { describeCard } from './cards.js';
import { RELICS } from './relics.js';

export const DRAW_PER_TURN = 5;
export const BASE_ENERGY = 3;

let nextEnemyUid = 1;

function makeEnemy(id, rng, level) {
  const def = ENEMIES[id];
  const hp = range(rng, def.hp[0], def.hp[1]) + (level > 1 ? level * 2 : 0);
  return {
    uid: nextEnemyUid++, id, name: def.name, art: def.art, hue: def.hue,
    hp, maxHp: hp, block: 0, strength: 0, vulnerable: 0, weak: 0, burn: 0,
    thorns: def.thorns ?? 0, intent: null, alive: true, elite: !!def.elite, boss: !!def.boss,
  };
}

export function pickEnemies(rng, kind, floor) {
  const level = Math.min(3, Math.floor(floor / 4));
  if (kind === 'boss') return ['ashenMatriarch'];
  if (kind === 'elite') return [pick(rng, ELITE_POOL)];
  const pool = FIGHT_POOLS[Math.min(FIGHT_POOLS.length - 1, Math.floor(floor / 3))];
  const count = rng() < 0.45 ? 2 : 1;
  const ids = [];
  for (let i = 0; i < count; i++) ids.push(pick(rng, pool));
  // A lone wisp never fights alone.
  if (ids.length === 1 && ids[0] === 'emberWisp') ids.push('cinderImp');
  return ids;
}

export function startCombat(run, kind) {
  const rng = run.rng;
  const enemyIds = pickEnemies(rng, kind, run.floor);
  const combat = {
    run,
    kind,
    enemies: enemyIds.map((id) => makeEnemy(id, rng, Math.floor(run.floor / 4))),
    hand: [],
    drawPile: shuffle(rng, run.deck.slice()),
    discardPile: [],
    exhaustPile: [],
    energy: BASE_ENERGY,
    energyMax: BASE_ENERGY,
    block: 0,
    strength: 0,
    thorns: 0,
    vulnerable: 0,
    weak: 0,
    turn: 0,
    attacksPlayedThisTurn: 0,
    over: false,
    won: false,
    goldReward: 0,
    log: [],
    fx: null,
  };
  applyStartOfCombatRelics(combat);
  for (const e of combat.enemies) chooseIntent(combat, e);
  startPlayerTurn(combat);
  return combat;
}

function hasRelic(combat, id) {
  return combat.run.relics.includes(id);
}

function applyStartOfCombatRelics(combat) {
  if (hasRelic(combat, 'featherCharm')) combat.block += 4;
  if (hasRelic(combat, 'pocketForge')) combat.strength += 1;
  if (hasRelic(combat, 'thornmailCharm')) combat.thorns += 2;
}

function chooseIntent(combat, enemy) {
  const def = ENEMIES[enemy.id];
  const options = def.moves
    .filter((m) => !(enemy.lastMove === m.kind && def.moves.length > 1 && m.kind !== 'attack'))
    .map((m) => [m, m.weight]);
  const move = weighted(combat.run.rng, options);
  enemy.intent = { ...move };
  enemy.lastMove = move.kind;
}

export function intentLabel(intent) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack': return `⚔ ${intent.dmg}${intent.hits > 1 ? `×${intent.hits}` : ''}${intent.burn ? ` +${intent.burn} Burn` : ''}${intent.weak ? ` +Weak` : ''}`;
    case 'block': return `🛡 Block ${intent.amount}`;
    case 'strength': return `▲ +${intent.amount} Strength`;
    case 'vulnerable': return `▼ Apply ${intent.amount} Vulnerable`;
    case 'weak': return `▼ Apply ${intent.amount} Weak`;
    case 'summon': return `✦ Summon a Wisp`;
    case 'heal': return `✚ Heal ${intent.amount}`;
    default: return intent.kind;
  }
}

function drawCards(combat, n) {
  for (let i = 0; i < n; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = shuffle(combat.run.rng, combat.discardPile);
      combat.discardPile = [];
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

export function startPlayerTurn(combat) {
  combat.turn++;
  // Block fades between turns, except on the first turn, when start-of-combat
  // relics (Feather Charm) have already kindled some.
  if (combat.turn > 1) combat.block = 0;
  combat.energy = combat.energyMax;
  combat.attacksPlayedThisTurn = 0;
  if (combat.turn === 1) {
    if (hasRelic(combat, 'kindledLantern')) combat.energy += 1;
    if (hasRelic(combat, 'swiftBoots')) drawCards(combat, 1);
  }
  for (const e of combat.enemies) {
    if (e.alive && e.burn > 0) {
      const burnDmg = e.burn;
      e.hp -= burnDmg;
      combat.log.push(`${e.name} burns for ${burnDmg}.`);
      if (e.hp <= 0) killEnemy(combat, e);
    }
  }
  // Aura powers (Ember Aura) grant block at turn start.
  const aura = combat.powers?.auraBlock ?? 0;
  if (aura > 0) combat.block += aura;
  drawCards(combat, DRAW_PER_TURN);
  if (combat.powers?.auraBlock) combat.log.push(`Ember Aura kindles ${combat.powers.auraBlock} Block.`);
}

function killEnemy(combat, enemy) {
  enemy.alive = false;
  enemy.hp = 0;
  combat.run.kills++;
  if (combat.enemies.every((e) => !e.alive)) {
    combat.over = true;
    combat.won = true;
    combat.goldReward = combat.kind === 'boss' ? 0 : combat.kind === 'elite'
      ? range(combat.run.rng, 30, 45)
      : range(combat.run.rng, 15, 30);
    combat.run.fightsWon++;
    if (hasRelic(combat, 'oldCompass')) {
      combat.run.hp = Math.min(combat.run.maxHp, combat.run.hp + 4);
      combat.log.push('Old Compass mends 4 HP.');
    }
  }
}

function damageDealt(combat, base, attackerWeak, targetVulnerable, bonus = 0) {
  let dmg = base + bonus;
  if (attackerWeak) dmg = Math.floor(dmg * 0.75);
  if (targetVulnerable) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

function hitEnemy(combat, enemy, rawDmg, source) {
  if (!enemy.alive) return 0;
  let dmg = rawDmg;
  const absorbed = Math.min(enemy.block, dmg);
  enemy.block -= absorbed;
  dmg -= absorbed;
  enemy.hp -= dmg;
  combat.fx?.num(enemy, dmg, 'dmg');
  if (dmg > 0 && enemy.thorns > 0) {
    combat.log.push(`${enemy.name}'s thorns bite back.`);
    // Reflect through hitPlayer so block absorbs it and a lethal bite ends the run.
    hitPlayer(combat, enemy.thorns, enemy, true);
  }
  if (enemy.hp <= 0) killEnemy(combat, enemy);
  return dmg;
}

function hitPlayer(combat, rawDmg, sourceEnemy, fromThorns = false) {
  let dmg = rawDmg;
  if (combat.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  const absorbed = Math.min(combat.block, dmg);
  combat.block -= absorbed;
  dmg -= absorbed;
  combat.run.hp -= dmg;
  combat.fx?.num('player', dmg, 'dmg');
  if (dmg >= 8) combat.fx?.shake();
  // Thorns reflect — skipped when this hit itself came from thorns, so the
  // two thorns can never bounce off each other forever.
  if (dmg > 0 && combat.thorns > 0 && sourceEnemy?.alive && !fromThorns) {
    hitEnemy(combat, sourceEnemy, combat.thorns, 'thorns');
    combat.log.push(`Thorns reflect ${combat.thorns} damage.`);
  }
  if (combat.run.hp <= 0) {
    combat.run.hp = 0;
    combat.over = true;
    combat.won = false;
  }
  return dmg;
}

export function playableCards(combat) {
  return combat.hand.filter((c) => describeCard(c).cost <= combat.energy);
}

export function playCard(combat, uid, targetUid) {
  const idx = combat.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return { ok: false, reason: 'not in hand' };
  const inst = combat.hand[idx];
  const card = describeCard(inst);
  if (card.cost > combat.energy) return { ok: false, reason: 'not enough energy' };
  const eff = card.effect;
  if (card.type === 'attack') {
    const target = targetUid
      ? combat.enemies.find((e) => e.uid === targetUid && e.alive)
      : combat.enemies.find((e) => e.alive);
    if (!target) return { ok: false, reason: 'no target' };
    if (eff.hpCost) combat.run.hp = Math.max(1, combat.run.hp - eff.hpCost);
    combat.energy -= card.cost;
    const bonus = (combat.attacksPlayedThisTurn === 0 && hasRelic(combat, 'whetstone')) ? 2 : 0;
    const targets = eff.target === 'all' ? combat.enemies.filter((e) => e.alive) : [target];
    const hits = eff.hits ?? 1;
    let killed = false;
    for (const t of targets) {
      for (let h = 0; h < hits; h++) {
        const dmg = damageDealt(combat, eff.dmg ?? 0, combat.weak > 0, t.vulnerable > 0, combat.strength + bonus);
        const wasAlive = t.alive;
        hitEnemy(combat, t, dmg, card.name);
        if (wasAlive && !t.alive) killed = true;
      }
      if (eff.vulnerable) t.vulnerable += eff.vulnerable;
      if (eff.weak) t.weak += eff.weak;
      if (eff.burn) t.burn += eff.burn;
    }
    if (killed && eff.killBlock) {
      combat.block += eff.killBlock;
      combat.fx?.num('player', eff.killBlock, 'block');
    }
    combat.attacksPlayedThisTurn++;
  } else if (card.type === 'skill') {
    if (eff.hpCost) combat.run.hp = Math.max(1, combat.run.hp - eff.hpCost);
    combat.energy -= card.cost;
    if (eff.block) {
      combat.block += eff.block;
      combat.fx?.num('player', eff.block, 'block');
    }
    if (eff.energy) combat.energy += eff.energy;
    if (eff.draw) drawCards(combat, eff.draw);
    if (eff.heal) {
      combat.run.hp = Math.min(combat.run.maxHp, combat.run.hp + eff.heal);
      combat.fx?.num('player', eff.heal, 'heal');
    }
    if (eff.strength) combat.strength += eff.strength;
  } else if (card.type === 'power') {
    combat.energy -= card.cost;
    combat.powers = combat.powers ?? {};
    if (eff.strength) combat.strength += eff.strength;
    if (eff.thorns) combat.thorns += eff.thorns;
    if (eff.auraBlock) combat.powers.auraBlock = (combat.powers.auraBlock ?? 0) + eff.auraBlock;
  }
  combat.hand.splice(idx, 1);
  if (eff.exhaust) combat.exhaustPile.push(inst);
  else combat.discardPile.push(inst);
  combat.fx?.sound?.(card.type);
  return { ok: true, card };
}

export function endPlayerTurn(combat) {
  // Discard the hand, tick the player's own statuses, then the enemies act.
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  if (combat.vulnerable > 0) combat.vulnerable--;
  if (combat.weak > 0) combat.weak--;
  for (const e of combat.enemies) {
    if (e.alive && e.vulnerable > 0) e.vulnerable--;
    if (e.alive && e.weak > 0) e.weak--;
  }
  enemyTurn(combat);
  if (combat.over) return;
  startPlayerTurn(combat);
}

function enemyTurn(combat) {
  for (const enemy of combat.enemies) {
    if (!enemy.alive || combat.over) continue;
    const move = enemy.intent;
    if (!move) continue;
    switch (move.kind) {
      case 'attack': {
        const hits = move.hits ?? 1;
        for (let h = 0; h < hits; h++) {
          if (combat.over) break;
          const dmg = damageDealt(combat, move.dmg, enemy.weak > 0, combat.vulnerable > 0, enemy.strength);
          hitPlayer(combat, dmg, enemy);
        }
        if (move.burn) {
          combat.burn = (combat.burn ?? 0) + move.burn;
        }
        if (move.weak) combat.weak += move.weak;
        break;
      }
      case 'block':
        enemy.block += move.amount;
        break;
      case 'strength':
        enemy.strength += move.amount;
        break;
      case 'vulnerable':
        combat.vulnerable += move.amount;
        break;
      case 'weak':
        combat.weak += move.amount;
        break;
      case 'summon': {
        const alive = combat.enemies.filter((e) => e.alive).length;
        if (alive < 3) {
          const wisp = makeEnemy('emberWisp', combat.run.rng, 0);
          wisp.hp = Math.min(wisp.hp, 12);
          wisp.maxHp = wisp.hp;
          combat.enemies.push(wisp);
          chooseIntent(combat, wisp);
          combat.log.push(`${enemy.name} calls an Ember Wisp.`);
        } else {
          const dmg = damageDealt(combat, 8, enemy.weak > 0, combat.vulnerable > 0, enemy.strength);
          hitPlayer(combat, dmg, enemy);
        }
        break;
      }
      default:
        break;
    }
    if (!combat.over) chooseIntent(combat, enemy);
  }
  // Burn on the player ticks at the end of the enemy turn.
  if (combat.burn > 0 && !combat.over) {
    const burnDmg = combat.burn;
    combat.run.hp = Math.max(0, combat.run.hp - burnDmg);
    combat.log.push(`Burn sears you for ${burnDmg}.`);
    combat.burn = 0;
    if (combat.run.hp <= 0) {
      combat.over = true;
      combat.won = false;
    }
  }
  // Enemy block fades at the end of their turn.
  for (const e of combat.enemies) if (e.alive) e.block = 0;
}
