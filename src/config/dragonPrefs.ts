export type MedalRarity = 'bronze' | 'silver' | 'gold' | 'platinum' | 'divine';
export type DragonId = 'shenron' | 'porunga' | 'super-shenron';
export type DragonWishId =
  | 'shenron_aura'
  | 'shenron_radar'
  | 'shenron_titles'
  | 'porunga_aura'
  | 'porunga_vitrina'
  | 'porunga_titles'
  | 'super_aura'
  | 'super_seal'
  | 'super_titles'
  // Legacy compatibility IDs
  | 'dragon_aura'
  | 'extra_pins'
  | 'dragon_radar'
  | 'dragon_titles';

export type DragonAuraId = 'none' | 'shenron' | 'porunga' | 'super-shenron';

export interface DragonPrefs {
  pinnedAchievements: string[];
  summonedDragons: DragonId[];
  dragonWishes: DragonWishId[];
  activeDragonAura: DragonAuraId;
  equippedTitle: string;
}

export const DEFAULT_DRAGON_PREFS: DragonPrefs = {
  pinnedAchievements: [],
  summonedDragons: [],
  dragonWishes: [],
  activeDragonAura: 'none',
  equippedTitle: '',
};

export const DRAGON_ARTWORKS: Record<DragonId, {
  imageUrl: string;
  fallbackUrl: string;
  objectPos: string;
  glowColor: string;
  ringGradient: string;
  backdropGradient: string;
  badgeText: string;
}> = {
  shenron: {
    imageUrl: '/assets/dragons/shenron.webp',
    fallbackUrl: 'https://www.dbs-cardgame.com/images/cardlist/cardimg/BT21-147.png',
    objectPos: '50% 50%',
    glowColor: 'rgba(16, 185, 129, 0.65)',
    ringGradient: 'from-emerald-400 via-amber-300 to-emerald-600',
    backdropGradient: 'from-emerald-950 via-[#041f12] to-black',
    badgeText: 'SHENRON',
  },
  porunga: {
    imageUrl: '/assets/dragons/porunga.webp',
    fallbackUrl: 'https://www.dbs-cardgame.com/images/cardlist/cardimg/TB3-066.png',
    objectPos: '50% 50%',
    glowColor: 'rgba(45, 212, 191, 0.65)',
    ringGradient: 'from-teal-300 via-emerald-400 to-cyan-600',
    backdropGradient: 'from-teal-950 via-[#042126] to-black',
    badgeText: 'PORUNGA',
  },
  'super-shenron': {
    imageUrl: '/assets/dragons/super_shenron.webp',
    fallbackUrl: 'https://www.dbs-cardgame.com/images/cardlist/cardimg/BT23-139.png',
    objectPos: '50% 50%',
    glowColor: 'rgba(251, 191, 36, 0.78)',
    ringGradient: 'from-amber-300 via-yellow-400 to-purple-500',
    backdropGradient: 'from-amber-950 via-[#2a1245] to-black',
    badgeText: 'SUPER SHENRON',
  },
};

export const DRAGON_AURA_STYLES: Record<DragonAuraId, {
  labelES: string;
  labelEN: string;
  ringClass: string;
  badgeClass: string;
  bgGradient: string;
  canvasStops: [string, string, string];
  canvasAccent: string;
  auraHex: string;
}> = {
  none: {
    labelES: 'Sin Aura',
    labelEN: 'No Aura',
    ringClass: 'border-orange-500 db-glow-orange',
    badgeClass: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
    bgGradient: 'from-zinc-900 via-neutral-900 to-black',
    canvasStops: ['#18181B', '#111113', '#09090B'],
    canvasAccent: '#F97316',
    auraHex: 'rgba(249,115,22,0.35)',
  },
  shenron: {
    labelES: 'Aura de Shenron',
    labelEN: 'Shenron Aura',
    ringClass: 'border-emerald-400 shadow-[0_0_28px_rgba(16,185,129,0.55)] ring-2 ring-amber-400/50',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
    bgGradient: 'from-emerald-950 via-[#072617] to-black',
    canvasStops: ['#052E16', '#0B3B24', '#07130C'],
    canvasAccent: '#34D399',
    auraHex: 'rgba(16,185,129,0.45)',
  },
  porunga: {
    labelES: 'Aura de Porunga (Namek)',
    labelEN: 'Porunga Aura (Namek)',
    ringClass: 'border-teal-300 shadow-[0_0_28px_rgba(45,212,191,0.55)] ring-2 ring-yellow-300/50',
    badgeClass: 'bg-teal-500/20 text-teal-300 border-teal-400/40',
    bgGradient: 'from-teal-950 via-[#092E32] to-black',
    canvasStops: ['#042F2E', '#0D3B40', '#061316'],
    canvasAccent: '#2DD4BF',
    auraHex: 'rgba(45,212,191,0.45)',
  },
  'super-shenron': {
    labelES: 'Aura de Super Shenron',
    labelEN: 'Super Shenron Aura',
    ringClass: 'border-amber-300 shadow-[0_0_34px_rgba(251,191,36,0.7)] ring-2 ring-purple-400/60',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-300/50',
    bgGradient: 'from-amber-950 via-[#2E1065] to-black',
    canvasStops: ['#451A03', '#2E1065', '#09090B'],
    canvasAccent: '#FBBF24',
    auraHex: 'rgba(251,191,36,0.55)',
  },
};

export const MEDAL_RARITY_META: Record<MedalRarity, {
  ap: number;
  labelES: string;
  labelEN: string;
  border: string;
  bg: string;
  badge: string;
  bar: string;
  glow: string;
}> = {
  bronze: {
    ap: 10,
    labelES: 'Bronce',
    labelEN: 'Bronze',
    border: 'border-amber-700/50 hover:border-amber-600/80',
    bg: 'from-amber-950/35 to-[#181513]',
    badge: 'bg-amber-900/40 text-amber-300 border-amber-700/50',
    bar: 'from-amber-700 to-amber-500',
    glow: 'shadow-amber-900/20',
  },
  silver: {
    ap: 25,
    labelES: 'Plata',
    labelEN: 'Silver',
    border: 'border-slate-400/45 hover:border-slate-300/80',
    bg: 'from-slate-800/40 to-[#16181C]',
    badge: 'bg-slate-500/25 text-slate-200 border-slate-400/40',
    bar: 'from-slate-400 to-slate-200',
    glow: 'shadow-slate-400/15',
  },
  gold: {
    ap: 50,
    labelES: 'Oro',
    labelEN: 'Gold',
    border: 'border-yellow-500/55 hover:border-yellow-400/90',
    bg: 'from-yellow-950/40 via-amber-950/25 to-[#171510]',
    badge: 'bg-yellow-500/20 text-yellow-300 border-yellow-400/45',
    bar: 'from-yellow-500 to-amber-300',
    glow: 'shadow-yellow-500/20',
  },
  platinum: {
    ap: 100,
    labelES: 'Platino',
    labelEN: 'Platinum',
    border: 'border-cyan-400/55 hover:border-cyan-300/90',
    bg: 'from-cyan-950/45 via-sky-950/25 to-[#11171B]',
    badge: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/45',
    bar: 'from-cyan-400 to-sky-300',
    glow: 'shadow-cyan-400/20',
  },
  divine: {
    ap: 250,
    labelES: 'Divino',
    labelEN: 'Divine',
    border: 'border-fuchsia-400/60 hover:border-amber-300/90',
    bg: 'from-fuchsia-950/50 via-purple-950/35 to-[#16111B]',
    badge: 'bg-gradient-to-r from-fuchsia-500/30 to-amber-500/30 text-amber-200 border-fuchsia-400/50',
    bar: 'from-fuchsia-500 via-purple-400 to-amber-400',
    glow: 'shadow-fuchsia-500/25',
  },
};
