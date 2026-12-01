import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizePokemon } from '../js/pokeapi.js';

describe('pokeapi.js — Normalisation des données Pokémon', () => {
  it('calcule correctement la famille, le rang et les statistiques', () => {
    const raw = {
      id: 6,
      name: 'charizard',
      types: [{ type: { name: 'fire' } }, { type: { name: 'flying' } }],
      stats: [
        { stat: { name: 'hp' }, base_stat: 78 },
        { stat: { name: 'attack' }, base_stat: 84 },
        { stat: { name: 'defense' }, base_stat: 78 },
        { stat: { name: 'special-attack' }, base_stat: 109 },
        { stat: { name: 'special-defense' }, base_stat: 85 },
        { stat: { name: 'speed' }, base_stat: 100 }
      ],
      sprites: {
        front_default: 'https://example.com/front.png',
        front_shiny: 'https://example.com/shiny.png'
      }
    };

    const p = normalizePokemon(raw);
    assert.equal(p.id, 6);
    assert.equal(p.displayName, 'Charizard');
    assert.equal(p.family, 'Hi');
    assert.equal(p.rank, 'Saiko-Komon');
    assert.equal(p.stats.total, 534);
    assert.equal(p.spriteNormal, 'https://example.com/front.png');
    assert.equal(p.spriteShiny, 'https://example.com/shiny.png');
  });

  it('gère les Pokémon sans stats complètes avec des valeurs par défaut sûres', () => {
    const minimalRaw = {
      id: 9999,
      name: 'missing-test',
      types: [],
      stats: [],
      sprites: {}
    };

    const p = normalizePokemon(minimalRaw);
    assert.equal(p.id, 9999);
    assert.equal(p.family, 'Kane');
    assert.equal(p.rank, 'Wakagashira');
    assert.equal(p.spriteNormal, '');
  });
});