import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { installMemoryLocalStorage } from './helpers/mock-storage.js';
import { MAX_BOOSTERS } from '../js/config.js';
import {
  loadBoosterState,
  loadEquippedMap,
  loadFavorites,
  loadUnlockedOutfits,
  saveBoosterState,
  saveEquippedMap,
  saveFavorites,
  saveUnlockedOutfits
} from '../js/storage.js';

describe('storage.js — Persistance et validation de schéma', () => {
  beforeEach(() => {
    installMemoryLocalStorage();
  });

  it('sauvegarde et recharge les favoris en filtrant les valeurs invalides', () => {
    saveFavorites([25, 6, -1, 'abc', 25, 0, null]);
    const loaded = loadFavorites();
    assert.deepEqual(loaded, [25, 6]);
  });

  it('retourne un tableau vide si le JSON des favoris est corrompu', () => {
    localStorage.setItem('yakuzadex_favs_v1', '{json_invalide');
    assert.deepEqual(loadFavorites(), []);
  });

  it('rejette les identifiants de tenues inconnus ou non valides', () => {
    saveUnlockedOutfits(['yk_1', 'tenue_inexistante', 123, 'cr_1']);
    assert.deepEqual(loadUnlockedOutfits(), ['yk_1', 'cr_1']);
  });

  it('nettoie les tenues équipées malformées', () => {
    saveEquippedMap({
      6: 'yk_1',
      999: 'fausse_tenue',
      abc: 'cr_1'
    });
    assert.deepEqual(loadEquippedMap(), { 6: 'yk_1' });
  });

  it('borne correctement le stock de boosters entre 0 et MAX_BOOSTERS', () => {
    saveBoosterState({ count: 999, lastRefillAt: 1700000000000 });
    const stateHigh = loadBoosterState(1700000005000);
    assert.equal(stateHigh.count, MAX_BOOSTERS);

    saveBoosterState({ count: -5, lastRefillAt: 1700000000000 });
    const stateLow = loadBoosterState(1700000005000);
    assert.equal(stateLow.count, 0);
  });
});