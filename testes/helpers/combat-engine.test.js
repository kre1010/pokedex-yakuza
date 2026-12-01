import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeTurnAction, createFighterState } from '../js/combat-engine.js';

const mockTank = {
  id: 213,
  name: 'shuckle',
  displayName: 'Shuckle',
  stats: { hp: 20, atk: 10, def: 230, spd: 5 }
};

const mockWeak = {
  id: 129,
  name: 'magikarp',
  displayName: 'Magikarp',
  stats: { hp: 20, atk: 10, def: 55, spd: 80 }
};

const mockOutfit = {
  id: 'yk_1',
  name: 'Veste Dos Dragon',
  atkBonus: 15,
  defBonus: 10,
  heatBonus: 20
};

describe('combat-engine.js — Moteur de combat', () => {
  it('applique les bonus de tenue aux statistiques du combattant', () => {
    const fighter = createFighterState(mockWeak, mockOutfit, 'A');
    assert.equal(fighter.atk, 25);
    assert.equal(fighter.def, 65);
    assert.equal(fighter.heatGain, 38);
    assert.equal(fighter.hp, fighter.maxHp);
  });

  it('garantit toujours au moins 1 point de dégât même contre une défense très élevée', () => {
    for (let i = 0; i < 30; i += 1) {
      const attacker = createFighterState(mockWeak, null, 'A');
      const defender = createFighterState(mockTank, null, 'B');
      const action = computeTurnAction(attacker, defender, i + 1);
      assert.ok(action.damage >= 1, `Les dégâts doivent être >= 1, reçu : ${action.damage}`);
    }
  });

  it('déclenche une Heat Action à 100 de Heat et réinitialise la jauge de l’attaquant', () => {
    const attacker = createFighterState(mockWeak, mockOutfit, 'A');
    const defender = createFighterState(mockWeak, null, 'B');
    attacker.heat = 100;

    const action = computeTurnAction(attacker, defender, 1);
    assert.equal(action.isHeatAction, true);
    assert.equal(attacker.heat, 0);
    assert.ok(action.moveName.startsWith('HEAT ACTION :'));
  });

  it('passe l’état du défenseur à K.O. lorsque ses PV atteignent 0', () => {
    const strongAttacker = {
      ...mockWeak,
      stats: { hp: 80, atk: 180, def: 80, spd: 100 }
    };
    const attacker = createFighterState(strongAttacker, mockOutfit, 'A');
    const defender = createFighterState(mockWeak, null, 'B');
    defender.hp = 1;

    const action = computeTurnAction(attacker, defender, 1);
    assert.equal(defender.hp, 0);
    assert.equal(defender.ko, true);
    assert.equal(action.ko, true);
  });
});