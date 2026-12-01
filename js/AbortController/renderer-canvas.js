import { ARENAS, FACTIONS } from './config.js';

const imageCache = new Map();

function getSpriteImage(url) {
  if (!url) return null;
  if (imageCache.has(url)) return imageCache.get(url);
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = url;
  imageCache.set(url, img);
  return img;
}

export function drawArenaBackdrop(ctx, width, height, arenaId, timeSec, isBattle = false) {
  const arena = ARENAS[arenaId] || ARENAS.tokyo;
  const grad = ctx.createLinearGradient(0, 0, 0, height * 0.72);
  grad.addColorStop(0, arena.skyTop);
  grad.addColorStop(1, arena.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Immeubles & néons urbains
  const buildingCount = 9;
  const bw = width / buildingCount;
  for (let i = 0; i < buildingCount; i += 1) {
    const bh = 75 + ((i * 37) % 85);
    const x = i * bw;
    const y = height * 0.65 - bh;
    ctx.fillStyle = i % 2 === 0 ? '#0c0f1a' : '#121626';
    ctx.fillRect(x + 2, y, bw - 4, bh + 20);

    // Fenêtres / néons
    const neonPulse = 0.65 + 0.35 * Math.sin(timeSec * 3 + i);
    ctx.fillStyle = i % 3 === 0 ? arena.accent : '#22d3ee';
    ctx.globalAlpha = isBattle ? neonPulse : 0.45;
    ctx.fillRect(x + 8, y + 12, Math.max(8, bw - 16), 5);
    ctx.globalAlpha = 1;
  }

  // Sol de rue
  ctx.fillStyle = arena.ground;
  ctx.fillRect(0, height * 0.65, width, height * 0.35);

  // Ligne d'horizon néon
  ctx.strokeStyle = arena.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.65);
  ctx.lineTo(width, height * 0.65);
  ctx.stroke();
}

export function drawOutfitOverlay(ctx, x, y, size, outfit, flipX = false) {
  if (!outfit) return;
  const faction = FACTIONS[outfit.faction] || FACTIONS.YAKUZA;
  const dir = flipX ? -1 : 1;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  // Veste / torse stylisé
  ctx.fillStyle = faction.color;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.roundRect(-size * 0.26, size * 0.04, size * 0.52, size * 0.28, 6);
  ctx.fill();

  // Revers / détail doré ou néon
  ctx.strokeStyle = faction.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(-size * 0.26, size * 0.04, size * 0.52, size * 0.28);

  // Accessoire de tête (bandeau / chapeau / casquette)
  ctx.fillStyle = faction.accent;
  ctx.fillRect(-size * 0.22, -size * 0.34, size * 0.44, size * 0.07);

  ctx.restore();
}

export function drawPokemonUnit(ctx, opts) {
  const {
    pokemon,
    outfit,
    x,
    y,
    size = 110,
    shiny = false,
    heatMode = false,
    flipX = false,
    alpha = 1,
    scale = 1
  } = opts;

  if (!pokemon) return;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Plateforme elliptique au sol
  ctx.fillStyle = heatMode ? 'rgba(244, 63, 94, 0.28)' : 'rgba(34, 211, 238, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.36, size * 0.44, size * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();

  const url = shiny ? pokemon.spriteShiny : pokemon.spriteNormal;
  const img = getSpriteImage(url);

  if (img && img.complete && img.naturalWidth > 0) {
    ctx.save();
    if (flipX) {
      ctx.scale(-1, 1);
    }
    if (heatMode) {
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 18;
    }
    ctx.drawImage(img, -size * 0.45, -size * 0.45, size * 0.9, size * 0.9);
    ctx.restore();
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`#${pokemon.id}`, 0, 4);
  }

  drawOutfitOverlay(ctx, 0, 0, size, outfit, flipX);
  ctx.restore();
}

export function drawCombatEffects(ctx, fxState) {
  if (!fxState) return;

  if (fxState.projectile) {
    const { x, y, color } = fxState.projectile;
    ctx.save();
    ctx.fillStyle = color || '#22d3ee';
    ctx.shadowColor = color || '#22d3ee';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (fxState.floatingText && fxState.floatingText.alpha > 0) {
    const { text, x, y, color, alpha } = fxState.floatingText;
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#090a0f';
    ctx.lineWidth = 4;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color || '#facc15';
    ctx.fillText(text, x, y);
    ctx.restore();
  }
}