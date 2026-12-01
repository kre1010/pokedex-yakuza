import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml } from '../js/ui.js';

describe('ui.js — Sécurité et échappement HTML', () => {
  it('échappe les balises script, guillemets et esperluettes', () => {
    const dirty = `<img src=x onerror="alert('xss')">&'`;
    const clean = escapeHtml(dirty);
    assert.equal(clean, `&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt;&amp;&#39;`);
  });

  it('gère null et undefined sans lever d’erreur', () => {
    assert.equal(escapeHtml(null), '');
    assert.equal(escapeHtml(undefined), '');
  });
});