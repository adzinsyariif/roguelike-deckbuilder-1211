// Screenshot staging for Emberfall: ?shot=map|combat|reward|boss puts the game into a
// fixed, good-looking state (seeded) so the maker's screenshots show the real game:
// the road, a mid-fight hand, a card reward, and the boss. Used only for pictures.
import { nodeById, advanceTo } from './state.js';
import { makeCard } from './cards.js';
import * as ui from './ui.js';

function stageCombatHand(app, energy) {
  const combat = app.combat();
  if (!combat) return;
  // A composed hand for the picture: a mix of attacks, skills and a power, with
  // one enemy already hurt so the fight reads as mid-battle.
  combat.hand = [
    makeCard('cinderSlash'), makeCard('briarLash'), makeCard('hearthGuard'),
    makeCard('sparkFan'), makeCard('coalHeart'),
  ];
  combat.energy = energy;
  const first = combat.enemies.find((e) => e.alive);
  if (first) {
    first.hp = Math.max(6, first.hp - 9);
    first.block = 4;
  }
  combat.block = 5;
}

export function applyShot(app, kind, seed) {
  if (kind === 'map') {
    app.startRun();
    // Walk three rooms along the road (marking them done, without fighting) so the
    // map shows a road already travelled and the next rooms glowing.
    const run = app.run();
    let current = run.map[0][0];
    for (let i = 0; i < 3; i++) {
      advanceTo(run, current);
      const next = current.next || [];
      if (!next.length) break;
      current = nodeById(run, next[0]);
      if (!current) break;
    }
    app.setScreen('map');
    app.render();
    return;
  }
  if (kind === 'combat' || kind === 'boss') {
    app.startRun();
    const run = app.run();
    if (kind === 'boss') {
      app.enterNode(run.map[11][0]);
    } else {
      app.enterNode(run.map[0][0]);
    }
    stageCombatHand(app, 2);
    app.render();
    return;
  }
  if (kind === 'reward') {
    app.startRun();
    app.setScreen('map');
    app.render();
    const cards = ['coalPunch', 'wildfire', 'emberWard'].map((id) => makeCard(id));
    const overlay = ui.rewardPanel(cards, 24, () => {}, () => {});
    document.body.appendChild(overlay);
    return;
  }
}
