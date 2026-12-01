export const STORAGE_KEYS = {
  FAVS: 'yakuzadex_favs_v1',
  OUTFITS: 'yakuzadex_outfits_v1',
  EQUIPPED: 'yakuzadex_equipped_v1',
  BOOSTERS: 'yakuzadex_boosters_v1'
};

export const MAX_BOOSTERS = 10;
export const REFILL_INTERVAL_MS = 2 * 60 * 60 * 1000; // 2 heures
export const MAX_POKEMON_ID = 1025;

export const FAMILIES = [
  { id: 'Tetsu', label: 'Tetsu (Acier / Rue)', types: ['steel', 'rock', 'ground', 'fighting'] },
  { id: 'Kage', label: 'Kage (Ombre / Nuit)', types: ['dark', 'ghost', 'poison'] },
  { id: 'Hi', label: 'Hi (Chaleur / Rage)', types: ['fire', 'dragon'] },
  { id: 'Kaze', label: 'Kaze (Vitesse / Esprit)', types: ['flying', 'electric', 'psychic', 'ice'] },
  { id: 'Kane', label: 'Kane (Argent / Influence)', types: ['normal', 'fairy', 'grass', 'water', 'bug'] }
];

export const RANKS = ['Wakagashira', 'Kyodai', 'Saiko-Komon', 'Oyabun'];

export const FACTIONS = {
  YAKUZA: { id: 'YAKUZA', name: 'Yakuza', color: '#e11d48', accent: '#facc15' },
  MAFIA: { id: 'MAFIA', name: 'Mafia Italienne', color: '#a855f7', accent: '#fde68a' },
  CRIPS: { id: 'CRIPS', name: 'Gang Crips', color: '#2563eb', accent: '#60a5fa' },
  CARTEL: { id: 'CARTEL', name: 'Cartel Latino', color: '#16a34a', accent: '#f97316' },
  DZ_MAFIA: { id: 'DZ_MAFIA', name: 'DZ Mafia', color: '#10b981', accent: '#f43f5e' }
};

export const OUTFITS = [
  { id: 'yk_1', name: 'Veste Dos Dragon', faction: 'YAKUZA', rarity: 'Épique', atkBonus: 12, defBonus: 8, heatBonus: 18, style: 'jacket_dragon' },
  { id: 'yk_2', name: 'Kimono Noir Kamuro', faction: 'YAKUZA', rarity: 'Légendaire', atkBonus: 16, defBonus: 14, heatBonus: 25, style: 'kimono_gold' },
  { id: 'yk_3', name: 'Bandeau Front Oni', faction: 'YAKUZA', rarity: 'Rare', atkBonus: 8, defBonus: 6, heatBonus: 12, style: 'headband_red' },
  { id: 'yk_4', name: 'Costume Blanc Oyabun', faction: 'YAKUZA', rarity: 'Légendaire', atkBonus: 18, defBonus: 16, heatBonus: 22, style: 'suit_white' },

  { id: 'mf_1', name: 'Costume Rayé Don', faction: 'MAFIA', rarity: 'Épique', atkBonus: 11, defBonus: 12, heatBonus: 14, style: 'pinstripe_suit' },
  { id: 'mf_2', name: 'Borsalino & Lunettes', faction: 'MAFIA', rarity: 'Rare', atkBonus: 9, defBonus: 9, heatBonus: 12, style: 'fedora_glasses' },
  { id: 'mf_3', name: 'Manteau Velours Pourpre', faction: 'MAFIA', rarity: 'Légendaire', atkBonus: 15, defBonus: 15, heatBonus: 20, style: 'velvet_coat' },
  { id: 'mf_4', name: 'Chevalière de Famille', faction: 'MAFIA', rarity: 'Commun', atkBonus: 5, defBonus: 7, heatBonus: 8, style: 'signet_ring' },

  { id: 'cr_1', name: 'Bandana Bleu Ciel', faction: 'CRIPS', rarity: 'Commun', atkBonus: 6, defBonus: 5, heatBonus: 10, style: 'bandana_blue' },
  { id: 'cr_2', name: 'Jersey West Coast #24', faction: 'CRIPS', rarity: 'Rare', atkBonus: 10, defBonus: 7, heatBonus: 15, style: 'jersey_blue' },
  { id: 'cr_3', name: 'Veste Satin Saphir', faction: 'CRIPS', rarity: 'Épique', atkBonus: 14, defBonus: 10, heatBonus: 18, style: 'satin_blue' },
  { id: 'cr_4', name: 'Chaîne Glacée Crip', faction: 'CRIPS', rarity: 'Légendaire', atkBonus: 17, defBonus: 11, heatBonus: 24, style: 'iced_chain' },

  { id: 'ct_1', name: 'Chemise Fleurie Sierra', faction: 'CARTEL', rarity: 'Commun', atkBonus: 6, defBonus: 6, heatBonus: 9, style: 'floral_shirt' },
  { id: 'ct_2', name: 'Chapeau Sombrero Noir', faction: 'CARTEL', rarity: 'Rare', atkBonus: 9, defBonus: 10, heatBonus: 13, style: 'sombrero_dark' },
  { id: 'ct_3', name: 'Veste Cuir & Or', faction: 'CARTEL', rarity: 'Épique', atkBonus: 13, defBonus: 12, heatBonus: 17, style: 'leather_gold' },
  { id: 'ct_4', name: 'Couronne El Patrón', faction: 'CARTEL', rarity: 'Légendaire', atkBonus: 19, defBonus: 14, heatBonus: 25, style: 'patron_crown' },

  { id: 'dz_1', name: 'Survêtement Noir & Vert', faction: 'DZ_MAFIA', rarity: 'Rare', atkBonus: 10, defBonus: 9, heatBonus: 16, style: 'tracksuit_dz' },
  { id: 'dz_2', name: 'Doudoune Sans Manche', faction: 'DZ_MAFIA', rarity: 'Épique', atkBonus: 13, defBonus: 13, heatBonus: 18, style: 'puffer_vest' },
  { id: 'dz_3', name: 'Casquette & Sacoche', faction: 'DZ_MAFIA', rarity: 'Commun', atkBonus: 6, defBonus: 6, heatBonus: 11, style: 'cap_pouch' },
  { id: 'dz_4', name: 'Blouson Quartier Nord', faction: 'DZ_MAFIA', rarity: 'Légendaire', atkBonus: 17, defBonus: 15, heatBonus: 24, style: 'north_jacket' }
];

export const ARENAS = {
  tokyo: {
    id: 'tokyo',
    name: 'Tokyo — Kamuro-Cho',
    subtitle: 'Ruelles néon, enseignes verticales et bitume humide',
    skyTop: '#0b0f24',
    skyBottom: '#261038',
    ground: '#181a24',
    accent: '#f43f5e'
  },
  paris: {
    id: 'paris',
    name: 'Paris — Rue du Nord',
    subtitle: 'Façades haussmanniennes, lampadaires ambrés et pavés',
    skyTop: '#111827',
    skyBottom: '#2c1e24',
    ground: '#1f232d',
    accent: '#eab308'
  },
  miami: {
    id: 'miami',
    name: 'Miami — Vice Boulevard',
    subtitle: 'Crépuscule rose-cyan, palmiers et asphalte brûlant',
    skyTop: '#1b1138',
    skyBottom: '#831843',
    ground: '#1e1b2e',
    accent: '#22d3ee'
  }
};