import { ARENAS, MAX_BOOSTERS, MAX_POKEMON_ID, OUTFITS, REFILL_INTERVAL_MS } from './config.js';
import {
  loadBoosterState,
  loadEquippedMap,
  loadFavorites,
  loadUnlockedOutfits,
  saveBoosterState,
  saveEquippedMap,
  saveFavorites,
  saveUnlockedOutfits
} from './storage.js';
import { fetchPokemonBatch, fetchSpeciesFlavorFr } from './pokeapi.js';
import { drawArenaBackdrop, drawCombatEffects, drawPokemonUnit } from './renderer-canvas.js';
import { computeTurnAction, createFighterState } from './combat-engine.js';
import { renderArenasCatalog, renderDetailPanel, renderOutfitsCatalog, renderPokemonGrid } from './ui.js';

const state = {
  pokemonList: [],
  loadedMaxId: 0,
  selectedId: 1,
  favSet: new Set(),
  onlyFavs: false,
  familyFilter: 'ALL',
  rankFilter: 'ALL',
  searchQuery: '',
  shiny: false,
  heatMode: false,
  unlockedOutfits: new Set(),
  equippedMap: {},
  booster: { count: MAX_BOOSTERS, lastRefillAt: Date.now() },
  activeView: 'dex',
  battle: {
    fighterA: null,
    fighterB: null,
    turn: 1,
    autoTimer: null,
    animId: null,
    lastAction: null,
    fx: { projectile: null, floatingText: null },
    animStartMs: 0,
    animDurationMs: 550
  },
  studioRafId: null,
  catalogRafId: null,
  bgLoadController: null
};

function stopAllAnimations() {
  if (state.battle.animId) {
    cancelAnimationFrame(state.battle.animId);
    state.battle.animId = null;
  }
  if (state.battle.autoTimer) {
    clearInterval(state.battle.autoTimer);
    state.battle.autoTimer = null;
  }
  if (state.studioRafId) {
    cancelAnimationFrame(state.studioRafId);
    state.studioRafId = null;
  }
  if (state.catalogRafId) {
    cancelAnimationFrame(state.catalogRafId);
    state.catalogRafId = null;
  }
}

function getPokemonById(id) {
  return state.pokemonList.find((p) => p.id === id) || state.pokemonList[0] || null;
}

function getFilteredPokemon() {
  const q = state.searchQuery.trim().toLowerCase();
  return state.pokemonList.filter((p) => {
    if (state.onlyFavs && !state.favSet.has(p.id)) return false;
    if (state.familyFilter !== 'ALL' && p.family !== state.familyFilter) return false;
    if (state.rankFilter !== 'ALL' && p.rank !== state.rankFilter) return false;
    if (!q) return true;
    const cleanNum = q.replace(/^#/, '');
    return p.name.includes(q) || String(p.id) === cleanNum || String(p.id).padStart(4, '0').includes(cleanNum);
  });
}

function syncBoosterRefill() {
  const now = Date.now();
  if (state.booster.count >= MAX_BOOSTERS) {
    state.booster.lastRefillAt = now;
    saveBoosterState(state.booster);
    return;
  }
  const elapsed = now - state.booster.lastRefillAt;
  if (elapsed >= REFILL_INTERVAL_MS) {
    state.booster.count = MAX_BOOSTERS;
    state.booster.lastRefillAt = now;
    saveBoosterState(state.booster);
  }
}

function updateBoosterHud() {
  syncBoosterRefill();
  const countEl = document.getElementById('boosterStockText');
  const headerCountEl = document.getElementById('headerBoosterCount');
  const timerEl = document.getElementById('boosterTimerText');

  if (countEl) countEl.textContent = `${state.booster.count} / ${MAX_BOOSTERS}`;
  if (headerCountEl) headerCountEl.textContent = String(state.booster.count);

  if (!timerEl) return;
  if (state.booster.count >= MAX_BOOSTERS) {
    timerEl.textContent = 'Complet';
    return;
  }
  const remaining = Math.max(0, REFILL_INTERVAL_MS - (Date.now() - state.booster.lastRefillAt));
  const mins = Math.floor(remaining / 60000);
  const secs = Math.floor((remaining % 60000) / 1000);
  timerEl.textContent = `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

function openBoosters(amount) {
  syncBoosterRefill();
  const toOpen = Math.min(amount, state.booster.count);
  const revealZone = document.getElementById('boosterRevealZone');
  if (!revealZone) return;

  if (toOpen <= 0) {
    revealZone.innerHTML = '<p class="muted">Aucun booster disponible pour le moment. Patientez jusqu’à la recharge.</p>';
    updateBoosterHud();
    return;
  }

  state.booster.count -= toOpen;
  if (state.booster.count < MAX_BOOSTERS && !state.booster.lastRefillAt) {
    state.booster.lastRefillAt = Date.now();
  }
  saveBoosterState(state.booster);

  revealZone.innerHTML = '';
  for (let i = 0; i < toOpen; i += 1) {
    const picked = OUTFITS[Math.floor(Math.random() * OUTFITS.length)];
    const isNew = !state.unlockedOutfits.has(picked.id);
    state.unlockedOutfits.add(picked.id);

    const card = document.createElement('div');
    card.className = 'catalog-item';
    card.innerHTML = `
      <span class="tag-badge">${isNew ? 'NOUVEAU' : 'DOUBLON'} • ${picked.rarity}</span>
      <strong>${picked.name}</strong>
      <small class="muted">Faction : ${picked.faction}</small>
      <small class="muted">+${picked.atkBonus} ATQ / +${picked.defBonus} DEF</small>
    `;
    revealZone.appendChild(card);
  }

  saveUnlockedOutfits(Array.from(state.unlockedOutfits));
  updateBoosterHud();
  refreshOutfitSelectors();
  renderOutfitsCatalog(document.getElementById('outfitsCatalogGrid'), state.unlockedOutfits, state.equippedMap);
}

function toggleFavorite(id) {
  if (state.favSet.has(id)) {
    state.favSet.delete(id);
  } else {
    state.favSet.add(id);
  }
  saveFavorites(Array.from(state.favSet));
  renderDexView();
}

async function selectPokemon(id) {
  state.selectedId = id;
  renderDexView();
  const current = getPokemonById(id);
  if (current && !current.flavorText) {
    await fetchSpeciesFlavorFr(current);
    const flavorEl = document.getElementById('detailFlavorText');
    if (flavorEl && state.selectedId === id) {
      flavorEl.textContent = current.flavorText || '';
    }
  }
}

function renderDexView() {
  const grid = document.getElementById('dexGrid');
  const detail = document.getElementById('dexDetailPanel');
  const status = document.getElementById('dexStatusText');

  const filtered = getFilteredPokemon();
  if (status) {
    status.textContent = `${filtered.length} affichés / ${state.pokemonList.length} chargés`;
  }

  renderPokemonGrid(
    grid,
    filtered.slice(0, 120),
    state.selectedId,
    state.favSet,
    state.equippedMap,
    selectPokemon,
    toggleFavorite
  );

  const selected = filtered.find((p) => p.id === state.selectedId) || getPokemonById(state.selectedId);
  const eqId = selected ? state.equippedMap[selected.id] : null;
  const eqOutfit = OUTFITS.find((o) => o.id === eqId) || null;

  renderDetailPanel(
    detail,
    selected,
    state.favSet,
    eqOutfit,
    state.shiny,
    state.heatMode,
    () => {
      state.shiny = !state.shiny;
      renderDexView();
    },
    () => {
      state.heatMode = !state.heatMode;
      renderDexView();
    },
    toggleFavorite
  );
}

function refreshOutfitSelectors() {
  const unlockedList = OUTFITS.filter((o) => state.unlockedOutfits.has(o.id));
  const studioOutfitSelect = document.getElementById('studioOutfitSelect');
  const fighterAOutfit = document.getElementById('fighterAOutfit');
  const fighterBOutfit = document.getElementById('fighterBOutfit');

  const fillOutfitSelect = (sel) => {
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = '<option value="">Aucune tenue (Standard)</option>';
    for (const o of unlockedList) {
      const opt = document.createElement('option');
      opt.value = o.id;
      opt.textContent = `${o.name} (${o.faction})`;
      sel.appendChild(opt);
    }
    if ([...sel.options].some((o) => o.value === prev)) {
      sel.value = prev;
    }
  };

  fillOutfitSelect(studioOutfitSelect);
  fillOutfitSelect(fighterAOutfit);
  fillOutfitSelect(fighterBOutfit);
}

function refreshPokemonSelectors() {
  const selects = [
    document.getElementById('studioPokemonSelect'),
    document.getElementById('fighterASelect'),
    document.getElementById('fighterBSelect')
  ];

  for (const sel of selects) {
    if (!sel) continue;
    const currentVal = sel.value;
    sel.innerHTML = '';
    for (const p of state.pokemonList) {
      const opt = document.createElement('option');
      opt.value = String(p.id);
      opt.textContent = `#${String(p.id).padStart(4, '0')} ${p.displayName}`;
      sel.appendChild(opt);
    }
    if (currentVal && [...sel.options].some((o) => o.value === currentVal)) {
      sel.value = currentVal;
    }
  }
}

function startStudioLoop() {
  const canvas = document.getElementById('studioCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const pokeSelect = document.getElementById('studioPokemonSelect');
  const outfitSelect = document.getElementById('studioOutfitSelect');
  const shinyToggle = document.getElementById('studioShinyToggle');
  const heatToggle = document.getElementById('studioHeatToggle');
  const infoBox = document.getElementById('studioOutfitInfo');

  const renderFrame = (nowMs) => {
    const t = nowMs / 1000;
    const p = getPokemonById(Number(pokeSelect?.value) || 1);
    const outfit = OUTFITS.find((o) => o.id === outfitSelect?.value) || null;

    if (infoBox && outfit) {
      infoBox.textContent = `${outfit.name} [${outfit.faction}] — Bonus : +${outfit.atkBonus} ATQ, +${outfit.defBonus} DEF, +${outfit.heatBonus} HEAT`;
    } else if (infoBox) {
      infoBox.textContent = 'Aucune tenue sélectionnée.';
    }

    drawArenaBackdrop(ctx, canvas.width, canvas.height, 'tokyo', t, false);
    drawPokemonUnit(ctx, {
      pokemon: p,
      outfit,
      x: canvas.width * 0.5,
      y: canvas.height * 0.62 + Math.sin(t * 3) * 4,
      size: 135,
      shiny: Boolean(shinyToggle?.checked),
      heatMode: Boolean(heatToggle?.checked)
    });

    state.studioRafId = requestAnimationFrame(renderFrame);
  };

  state.studioRafId = requestAnimationFrame(renderFrame);
}

function updateBattleMeters() {
  const { fighterA, fighterB } = state.battle;
  if (!fighterA || !fighterB) return;

  const pctA = Math.max(0, Math.round((fighterA.hp / fighterA.maxHp) * 100));
  const pctB = Math.max(0, Math.round((fighterB.hp / fighterB.maxHp) * 100));

  document.getElementById('hpAText').textContent = `${fighterA.hp}/${fighterA.maxHp}`;
  document.getElementById('hpBText').textContent = `${fighterB.hp}/${fighterB.maxHp}`;
  document.getElementById('hpABar').style.width = `${pctA}%`;
  document.getElementById('hpBBar').style.width = `${pctB}%`;

  document.getElementById('heatAText').textContent = `${fighterA.heat}%`;
  document.getElementById('heatBText').textContent = `${fighterB.heat}%`;
  document.getElementById('heatABar').style.width = `${fighterA.heat}%`;
  document.getElementById('heatBBar').style.width = `${fighterB.heat}%`;
}

function appendBattleLog(message) {
  const log = document.getElementById('battleLog');
  if (!log) return;
  const line = document.createElement('div');
  line.textContent = message;
  log.prepend(line);
}

function setupBattleFighters() {
  if (state.battle.autoTimer) {
    clearInterval(state.battle.autoTimer);
    state.battle.autoTimer = null;
  }
  const pA = getPokemonById(Number(document.getElementById('fighterASelect')?.value) || 1);
  const pB = getPokemonById(Number(document.getElementById('fighterBSelect')?.value) || 4);
  const oA = OUTFITS.find((o) => o.id === document.getElementById('fighterAOutfit')?.value) || null;
  const oB = OUTFITS.find((o) => o.id === document.getElementById('fighterBOutfit')?.value) || null;

  state.battle.fighterA = createFighterState(pA, oA, 'A');
  state.battle.fighterB = createFighterState(pB, oB, 'B');
  state.battle.turn = 1;
  state.battle.lastAction = null;
  state.battle.fx = { projectile: null, floatingText: null };
  updateBattleMeters();
}

function triggerTurn(replayOnly = false) {
  const { fighterA, fighterB } = state.battle;
  if (!fighterA || !fighterB) return;

  if (!replayOnly) {
    if (fighterA.ko || fighterB.ko) {
      appendBattleLog('Le combat est déjà terminé. Réinitialisez pour lancer un nouveau duel.');
      if (state.battle.autoTimer) {
        clearInterval(state.battle.autoTimer);
        state.battle.autoTimer = null;
      }
      return;
    }

    const firstIsA = state.battle.turn % 2 === 1 ? fighterA.spd >= fighterB.spd : fighterA.spd < fighterB.spd;
    const attacker = firstIsA ? fighterA : fighterB;
    const defender = firstIsA ? fighterB : fighterA;

    const action = computeTurnAction(attacker, defender, state.battle.turn);
    state.battle.lastAction = action;
    state.battle.turn += 1;
    updateBattleMeters();

    appendBattleLog(
      `${attacker.pokemon.displayName} utilise ${action.moveName} sur ${defender.pokemon.displayName} (-${action.damage} PV)${action.ko ? ' — K.O. !' : ''}`
    );
  }

  const speed = Number(document.getElementById('arenaSpeedSelect')?.value) || 1;
  state.battle.animStartMs = performance.now();
  state.battle.animDurationMs = Math.max(220, 560 / speed);
  const act = state.battle.lastAction;
  if (act) {
    state.battle.fx.floatingText = {
      text: `-${act.damage} PV`,
      x: act.attackerSide === 'A' ? 640 : 260,
      y: 210,
      color: act.isHeatAction ? '#f43f5e' : '#facc15',
      alpha: 1
    };
  }
}

function startBattleLoop() {
  const canvas = document.getElementById('arenaCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const renderFrame = (nowMs) => {
    const t = nowMs / 1000;
    const district = document.getElementById('arenaDistrictSelect')?.value || 'tokyo';
    const { fighterA, fighterB, fx, animStartMs, animDurationMs } = state.battle;

    drawArenaBackdrop(ctx, canvas.width, canvas.height, district, t, true);

    let offsetAX = 0;
    let offsetBX = 0;
    fx.projectile = null;

    if (state.battle.lastAction && animStartMs > 0) {
      const elapsed = nowMs - animStartMs;
      const progress = Math.min(1, elapsed / animDurationMs);
      const lunge = Math.sin(progress * Math.PI) * 55;

      if (state.battle.lastAction.attackerSide === 'A') {
        offsetAX = lunge;
        fx.projectile = progress < 0.7 ? { x: 260 + progress * 380, y: 255, color: '#22d3ee' } : null;
      } else {
        offsetBX = -lunge;
        fx.projectile = progress < 0.7 ? { x: 640 - progress * 380, y: 255, color: '#f43f5e' } : null;
      }

      if (fx.floatingText) {
        fx.floatingText.y = 210 - progress * 28;
        fx.floatingText.alpha = 1 - progress;
      }
    }

    if (fighterA) {
      drawPokemonUnit(ctx, {
        pokemon: fighterA.pokemon,
        outfit: fighterA.outfit,
        x: 240 + offsetAX,
        y: 268 + Math.sin(t * 4) * 3,
        size: 120,
        heatMode: fighterA.heat >= 100,
        alpha: fighterA.ko ? 0.35 : 1
      });
    }

    if (fighterB) {
      drawPokemonUnit(ctx, {
        pokemon: fighterB.pokemon,
        outfit: fighterB.outfit,
        x: 660 + offsetBX,
        y: 268 + Math.cos(t * 4) * 3,
        size: 120,
        flipX: true,
        heatMode: fighterB.heat >= 100,
        alpha: fighterB.ko ? 0.35 : 1
      });
    }

    drawCombatEffects(ctx, fx);
    state.battle.animId = requestAnimationFrame(renderFrame);
  };

  state.battle.animId = requestAnimationFrame(renderFrame);
}

function switchView(viewName) {
  state.activeView = viewName;
  stopAllAnimations();

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });
  document.querySelectorAll('.view-section').forEach((sec) => {
    sec.classList.toggle('active', sec.id === `view-${viewName}`);
  });

  if (viewName === 'dex') {
    renderDexView();
  } else if (viewName === 'studio') {
    refreshPokemonSelectors();
    refreshOutfitSelectors();
    startStudioLoop();
  } else if (viewName === 'arena') {
    refreshPokemonSelectors();
    refreshOutfitSelectors();
    if (!state.battle.fighterA || !state.battle.fighterB) {
      setupBattleFighters();
    }
    startBattleLoop();
  } else if (viewName === 'catalogs') {
    renderOutfitsCatalog(document.getElementById('outfitsCatalogGrid'), state.unlockedOutfits, state.equippedMap);
    const sample = getPokemonById(state.selectedId);
    const sampleOutfit = OUTFITS.find((o) => o.id === state.equippedMap[sample?.id]) || null;
    renderArenasCatalog(document.getElementById('arenasCatalogGrid'), sample, sampleOutfit, performance.now() / 1000);
  }
}

function bindEvents() {
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.getElementById('searchInput')?.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderDexView();
  });

  document.getElementById('familyFilter')?.addEventListener('change', (e) => {
    state.familyFilter = e.target.value;
    renderDexView();
  });

  document.getElementById('rankFilter')?.addEventListener('change', (e) => {
    state.rankFilter = e.target.value;
    renderDexView();
  });

  document.getElementById('favFilterBtn')?.addEventListener('click', (e) => {
    state.onlyFavs = !state.onlyFavs;
    e.currentTarget.textContent = state.onlyFavs ? '★ Favoris uniquement' : '☆ Favoris';
    renderDexView();
  });

  document.getElementById('loadMoreBtn')?.addEventListener('click', async () => {
    const nextStart = state.loadedMaxId + 1;
    if (nextStart > MAX_POKEMON_ID) return;
    const nextEnd = Math.min(MAX_POKEMON_ID, nextStart + 59);
    const batch = await fetchPokemonBatch(nextStart, nextEnd);
    const existingIds = new Set(state.pokemonList.map((p) => p.id));
    for (const item of batch) {
      if (!existingIds.has(item.id)) state.pokemonList.push(item);
    }
    state.pokemonList.sort((a, b) => a.id - b.id);
    state.loadedMaxId = Math.max(state.loadedMaxId, nextEnd);
    renderDexView();
    refreshPokemonSelectors();
  });

  document.getElementById('openOneBoosterBtn')?.addEventListener('click', () => openBoosters(1));
  document.getElementById('openFiveBoostersBtn')?.addEventListener('click', () => openBoosters(5));

  document.getElementById('equipOutfitBtn')?.addEventListener('click', () => {
    const pokeId = Number(document.getElementById('studioPokemonSelect')?.value);
    const outfitId = document.getElementById('studioOutfitSelect')?.value;
    if (!pokeId || !outfitId) return;
    state.equippedMap[pokeId] = outfitId;
    saveEquippedMap(state.equippedMap);
    renderDexView();
  });

  document.getElementById('unequipOutfitBtn')?.addEventListener('click', () => {
    const pokeId = Number(document.getElementById('studioPokemonSelect')?.value);
    if (!pokeId) return;
    delete state.equippedMap[pokeId];
    saveEquippedMap(state.equippedMap);
    renderDexView();
  });

  ['fighterASelect', 'fighterBSelect', 'fighterAOutfit', 'fighterBOutfit'].forEach((id) => {
    document.getElementById(id)?.addEventListener('change', () => {
      setupBattleFighters();
    });
  });

  document.getElementById('stepBattleBtn')?.addEventListener('click', () => triggerTurn(false));
  document.getElementById('replayMoveBtn')?.addEventListener('click', () => {
    if (state.battle.lastAction) triggerTurn(true);
  });

  document.getElementById('startAutoBattleBtn')?.addEventListener('click', () => {
    if (state.battle.autoTimer) {
      clearInterval(state.battle.autoTimer);
      state.battle.autoTimer = null;
      return;
    }
    const speed = Number(document.getElementById('arenaSpeedSelect')?.value) || 1;
    const intervalMs = Math.max(450, Math.round(1100 / speed));
    triggerTurn(false);
    state.battle.autoTimer = setInterval(() => {
      const { fighterA, fighterB } = state.battle;
      if (!fighterA || !fighterB || fighterA.ko || fighterB.ko) {
        clearInterval(state.battle.autoTimer);
        state.battle.autoTimer = null;
        return;
      }
      triggerTurn(false);
    }, intervalMs);
  });

  document.getElementById('randomMatchupBtn')?.addEventListener('click', () => {
    if (state.pokemonList.length < 2) return;
    const idxA = Math.floor(Math.random() * state.pokemonList.length);
    let idxB = Math.floor(Math.random() * state.pokemonList.length);
    if (idxB === idxA) idxB = (idxA + 1) % state.pokemonList.length;

    document.getElementById('fighterASelect').value = String(state.pokemonList[idxA].id);
    document.getElementById('fighterBSelect').value = String(state.pokemonList[idxB].id);
    setupBattleFighters();
    appendBattleLog(`Nouveau duel tiré au sort : ${state.pokemonList[idxA].displayName} vs ${state.pokemonList[idxB].displayName}.`);
  });

  document.getElementById('resetBattleBtn')?.addEventListener('click', () => {
    setupBattleFighters();
    document.getElementById('battleLog').innerHTML = '';
    appendBattleLog('Arène réinitialisée.');
  });
}

async function init() {
  state.favSet = new Set(loadFavorites());
  state.unlockedOutfits = new Set(loadUnlockedOutfits());
  state.equippedMap = loadEquippedMap();
  state.booster = loadBoosterState();

  bindEvents();
  updateBoosterHud();
  setInterval(updateBoosterHud, 1000);

  // Premier lot rapide (36 Pokémon) pour un affichage immédiat
  const initialBatch = await fetchPokemonBatch(1, 36, (partial) => {
    state.pokemonList = [...partial].sort((a, b) => a.id - b.id);
    state.loadedMaxId = 36;
    renderDexView();
  });

  state.pokemonList = [...initialBatch].sort((a, b) => a.id - b.id);
  state.loadedMaxId = 36;
  await selectPokemon(1);

  // Chargement progressif du reste du Pokédex en arrière-plan
  state.bgLoadController = new AbortController();
  fetchPokemonBatch(37, 251, (batchProgress) => {
    const merged = new Map(state.pokemonList.map((p) => [p.id, p]));
    for (const item of batchProgress) merged.set(item.id, item);
    state.pokemonList = Array.from(merged.values()).sort((a, b) => a.id - b.id);
    state.loadedMaxId = Math.max(state.loadedMaxId, ...state.pokemonList.map((p) => p.id));
    if (state.activeView === 'dex') renderDexView();
  }, state.bgLoadController.signal);
}

window.addEventListener('DOMContentLoaded', init);
window.addEventListener('beforeunload', stopAllAnimations);