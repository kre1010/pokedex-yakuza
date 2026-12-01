export function createFighterState(pokemon, outfit, side = 'A') {
  const maxHp = Math.max(80, pokemon.stats.hp * 2 + 40);
  const atk = pokemon.stats.atk + (outfit?.atkBonus || 0);
  const def = pokemon.stats.def + (outfit?.defBonus || 0);
  const spd = pokemon.stats.spd;
  const heatGain = 18 + (outfit?.heatBonus || 0);

  return {
    side,
    pokemon,
    outfit: outfit || null,
    maxHp,
    hp: maxHp,
    atk,
    def,
    spd,
    heat: 0,
    heatGain,
    ko: false
  };
}

export function computeTurnAction(attacker, defender, turnNumber) {
  const isHeatAction = attacker.heat >= 100;
  const rawPower = isHeatAction ? 58 : 34;
  const variance = 0.88 + Math.random() * 0.24;

  // Garantie d'un plancher minimal de 1 PV pour éviter toute boucle infinie
  const mitigation = Math.max(0.25, 1 - defender.def / 260);
  const damage = Math.max(1, Math.round(((attacker.atk * rawPower) / 65) * mitigation * variance));

  defender.hp = Math.max(0, defender.hp - damage);
  if (defender.hp <= 0) {
    defender.ko = true;
  }

  if (isHeatAction) {
    attacker.heat = 0;
  } else {
    attacker.heat = Math.min(100, attacker.heat + attacker.heatGain);
  }
  defender.heat = Math.min(100, defender.heat + 10);

  const moveName = isHeatAction
    ? `HEAT ACTION : ${attacker.outfit ? attacker.outfit.name : 'Frappe Ultime'}`
    : turnNumber % 2 === 0
      ? 'Impact de Rue'
      : 'Assaut Clandestin';

  return {
    attackerSide: attacker.side,
    defenderSide: defender.side,
    moveName,
    damage,
    isHeatAction,
    ko: defender.ko
  };
}