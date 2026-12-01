import { MAX_BOOSTERS, OUTFITS, STORAGE_KEYS } from './config.js';

const VALID_OUTFIT_IDS = new Set(OUTFITS.map((o) => o.id));

function safeReadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWriteJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore les erreurs de quota ou de stockage restreint
  }
}

export function loadFavorites() {
  const parsed = safeReadJson(STORAGE_KEYS.FAVS, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((id) => Number.isInteger(id) && id > 0);
}

export function saveFavorites(favIds) {
  const clean = Array.from(new Set(favIds)).filter((id) => Number.isInteger(id) && id > 0);
  safeWriteJson(STORAGE_KEYS.FAVS, clean);
}

export function loadUnlockedOutfits() {
  const parsed = safeReadJson(STORAGE_KEYS.OUTFITS, ['yk_3', 'mf_4', 'cr_1', 'ct_1', 'dz_3']);
  if (!Array.isArray(parsed)) return ['yk_3', 'mf_4', 'cr_1', 'ct_1', 'dz_3'];
  const valid = parsed.filter((id) => typeof id === 'string' && VALID_OUTFIT_IDS.has(id));
  return valid.length > 0 ? Array.from(new Set(valid)) : ['yk_3'];
}

export function saveUnlockedOutfits(ids) {
  const clean = Array.from(new Set(ids)).filter((id) => VALID_OUTFIT_IDS.has(id));
  safeWriteJson(STORAGE_KEYS.OUTFITS, clean);
}

export function loadEquippedMap() {
  const parsed = safeReadJson(STORAGE_KEYS.EQUIPPED, {});
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
  const map = {};
  for (const [pokeId, outfitId] of Object.entries(parsed)) {
    const numericId = Number(pokeId);
    if (Number.isInteger(numericId) && numericId > 0 && typeof outfitId === 'string' && VALID_OUTFIT_IDS.has(outfitId)) {
      map[numericId] = outfitId;
    }
  }
  return map;
}

export function saveEquippedMap(map) {
  safeWriteJson(STORAGE_KEYS.EQUIPPED, map);
}

export function loadBoosterState(now = Date.now()) {
  const parsed = safeReadJson(STORAGE_KEYS.BOOSTERS, null);
  if (!parsed || typeof parsed !== 'object') {
    return { count: MAX_BOOSTERS, lastRefillAt: now };
  }
  const count = Number.isFinite(parsed.count)
    ? Math.max(0, Math.min(MAX_BOOSTERS, Math.floor(parsed.count)))
    : MAX_BOOSTERS;
  const lastRefillAt = Number.isFinite(parsed.lastRefillAt) && parsed.lastRefillAt > 0 ? parsed.lastRefillAt : now;
  return { count, lastRefillAt };
}

export function saveBoosterState(state) {
  safeWriteJson(STORAGE_KEYS.BOOSTERS, {
    count: Math.max(0, Math.min(MAX_BOOSTERS, Math.floor(state.count))),
    lastRefillAt: state.lastRefillAt
  });
}