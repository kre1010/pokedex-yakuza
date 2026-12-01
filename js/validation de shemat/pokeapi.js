import { FAMILIES, MAX_POKEMON_ID, RANKS } from './config.js';

const pokemonCache = new Map();
const speciesCache = new Map();
let activeDetailController = null;

function mapTypeToFamily(types) {
  const primary = types[0] || 'normal';
  const found = FAMILIES.find((f) => f.types.includes(primary));
  return found ? found.id : 'Kane';
}

function computeRank(baseTotal) {
  if (baseTotal >= 580) return RANKS[3]; // Oyabun
  if (baseTotal >= 490) return RANKS[2]; // Saiko-Komon
  if (baseTotal >= 390) return RANKS[1]; // Kyodai
  return RANKS[0]; // Wakagashira
}

export function normalizePokemon(raw) {
  const types = (raw.types || []).map((t) => t.type.name);
  const statsMap = {};
  for (const s of raw.stats || []) {
    statsMap[s.stat.name] = s.base_stat;
  }
  const hp = statsMap.hp || 50;
  const atk = statsMap.attack || 50;
  const def = statsMap.defense || 50;
  const spd = statsMap.speed || 50;
  const total = hp + atk + def + spd + (statsMap['special-attack'] || 50) + (statsMap['special-defense'] || 50);

  return {
    id: raw.id,
    name: raw.name,
    displayName: raw.name.charAt(0).toUpperCase() + raw.name.slice(1),
    types,
    family: mapTypeToFamily(types),
    rank: computeRank(total),
    stats: { hp, atk, def, spd, total },
    spriteNormal:
      raw.sprites?.other?.['official-artwork']?.front_default ||
      raw.sprites?.front_default ||
      '',
    spriteShiny:
      raw.sprites?.other?.['official-artwork']?.front_shiny ||
      raw.sprites?.front_shiny ||
      raw.sprites?.front_default ||
      '',
    flavorText: null
  };
}

export async function fetchPokemonById(id, signal) {
  if (pokemonCache.has(id)) return pokemonCache.get(id);
  const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status} pour #${id}`);
  const data = await res.json();
  const normalized = normalizePokemon(data);
  pokemonCache.set(id, normalized);
  return normalized;
}

export async function fetchPokemonBatch(startId, endId, onProgress, signal) {
  const clampedStart = Math.max(1, startId);
  const clampedEnd = Math.min(MAX_POKEMON_ID, endId);
  const results = [];
  const chunkSize = 15;

  for (let i = clampedStart; i <= clampedEnd; i += chunkSize) {
    if (signal?.aborted) break;
    const batch = [];
    for (let id = i; id < Math.min(i + chunkSize, clampedEnd + 1); id += 1) {
      batch.push(
        fetchPokemonById(id, signal).catch(() => null)
      );
    }
    const settled = await Promise.all(batch);
    for (const item of settled) {
      if (item) results.push(item);
    }
    if (typeof onProgress === 'function') {
      onProgress(results);
    }
  }
  return results;
}

export async function fetchSpeciesFlavorFr(pokemon) {
  if (pokemon.flavorText) return pokemon.flavorText;
  if (speciesCache.has(pokemon.id)) {
    pokemon.flavorText = speciesCache.get(pokemon.id);
    return pokemon.flavorText;
  }

  if (activeDetailController) {
    activeDetailController.abort();
  }
  activeDetailController = new AbortController();

  try {
    const res = await fetch(`https://pokeapi.co/api/v2/pokemon-species/${pokemon.id}`, {
      signal: activeDetailController.signal
    });
    if (!res.ok) throw new Error('Species fetch failed');
    const data = await res.json();
    const frEntry = (data.flavor_text_entries || []).find((e) => e.language?.name === 'fr');
    const enEntry = (data.flavor_text_entries || []).find((e) => e.language?.name === 'en');
    const rawText = frEntry?.flavor_text || enEntry?.flavor_text || 'Aucune archive disponible.';
    const cleanText = rawText.replace(/[\n\f\r]+/g, ' ').trim();
    speciesCache.set(pokemon.id, cleanText);
    pokemon.flavorText = cleanText;
    return cleanText;
  } catch (err) {
    if (err.name === 'AbortError') return null;
    return 'Archive de terrain indisponible.';
  }
}