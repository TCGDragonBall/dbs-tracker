import React, { useMemo, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  PieChart,
  Pie,
  AreaChart,
  Area,
  CartesianGrid,
} from 'recharts';
import {
  BarChart3,
  Trophy,
  Zap,
  Info,
  Layers,
  Award,
  Star,
  Sparkles,
  X,
  Download,
  Share2,
  RefreshCw,
  ChevronRight,
  Search,
  CheckCircle2,
  Lock,
  Flame,
  Crown,
  Filter,
  ArrowUpRight,
  Gem,
  TrendingUp,
  TrendingDown,
  ExternalLink,
} from 'lucide-react';
import { DonutChart } from './DonutChart';
import { getOptimizedCardImageUrl, handleCardImageError } from '../utils/imageOptimizer';
import { DRAGON_AURA_STYLES, type DragonAuraId } from '../config/dragonPrefs';
import {
  evaluatePortfolioValue,
  buildPerformanceSeries,
  formatEur,
  type CardmarketPriceIndex,
  type PortfolioSnapshot,
  type PerformanceRange,
} from '../utils/cardmarketPrices';

export interface StatsCardItem {
  id: string;
  cardNumber: string;
  name: string;
  rarity: string;
  color: string;
  type: string;
  expansion: string;
  character?: string;
  era?: string;
  imageUrl?: string;
  [key: string]: any;
}

export interface StatsInventoryItem {
  cardId: string;
  quantity: number;
}

export interface StatsAchievementDef {
  id: string;
  hidden?: boolean;
  [key: string]: any;
}

export interface StatsUserAchievement {
  achievementId: string;
  [key: string]: any;
}

export interface StatsFilterPatch {
  color?: string;
  rarity?: string;
  type?: string;
  character?: string;
  era?: string;
  onlyMissing?: boolean;
}

export interface StatsDashboardProps {
  cards: StatsCardItem[];
  inventory: StatsInventoryItem[];
  collectionGoal: 'collector' | 'player';
  lang: 'es' | 'en';
  achievementsList: StatsAchievementDef[];
  userAchievements: StatsUserAchievement[];
  gameType: 'masters' | 'fusion';
  isInventoryLoading: boolean;
  groups: any[];
  categories: any[];
  cachedCategoryCards: {
    catMap: Map<string, StatsCardItem[]>;
    subMap: Map<string, StatsCardItem[]>;
    setMap: Map<string, StatsCardItem[]>;
  };
  setBgMap: Record<string, string>;
  colorNames?: Record<string, string>;
  typeNames?: Record<string, string>;
  onOpenSet: (setId: string, onlyMissing?: boolean) => void;
  onExploreFilter: (patch: StatsFilterPatch) => void;
  onSelectCard: (card: StatsCardItem) => void;
  onOpenHaves: () => void;
  onOpenAchievements: () => void;
  userDisplayName?: string;
  userPhotoUrl?: string | null;
  initialSubTab?: 'overview' | 'sets' | 'ranks';
  initialScopeId?: string;
  onViewStateChange?: (subTab: 'overview' | 'sets' | 'ranks', scopeId: string) => void;
  activeDragonAura?: DragonAuraId;
  equippedTitle?: string;
  priceIndex?: CardmarketPriceIndex | null;
  portfolioHistory?: PortfolioSnapshot[];
}

interface TierDef {
  index: number;
  minPct: number;
  maxPct: number;
  nameES: string;
  nameEN: string;
  theme: 'zinc' | 'emerald' | 'yellow' | 'red' | 'cyan' | 'fuchsia' | 'purple';
  stars: number;
}

const TIER_LADDER: TierDef[] = [
  { index: 1, minPct: 0, maxPct: 3, nameES: 'Humano Corriente', nameEN: 'Ordinary Human', theme: 'zinc', stars: 1 },
  { index: 2, minPct: 3, maxPct: 6, nameES: 'Discípulo de Mutenroshi', nameEN: "Master Roshi's Disciple", theme: 'zinc', stars: 1 },
  { index: 3, minPct: 6, maxPct: 9, nameES: 'Humano Potenciado', nameEN: 'Enhanced Human', theme: 'zinc', stars: 1 },
  { index: 4, minPct: 9, maxPct: 12, nameES: 'Superviviente del Planeta Vegeta', nameEN: 'Planet Vegeta Survivor', theme: 'zinc', stars: 1 },
  { index: 5, minPct: 12, maxPct: 15, nameES: 'Humano Más Poderoso', nameEN: 'Strongest Human', theme: 'emerald', stars: 2 },
  { index: 6, minPct: 15, maxPct: 19, nameES: 'Guerrero de Élite (Ejército de Frieza)', nameEN: 'Elite Warrior (Frieza Force)', theme: 'emerald', stars: 2 },
  { index: 7, minPct: 19, maxPct: 23, nameES: 'Estado Ozaru', nameEN: 'Great Ape State', theme: 'emerald', stars: 2 },
  { index: 8, minPct: 23, maxPct: 27, nameES: 'Kaioken', nameEN: 'Kaioken', theme: 'red', stars: 3 },
  { index: 9, minPct: 27, maxPct: 31, nameES: 'Kaioken x20', nameEN: 'Kaioken x20', theme: 'red', stars: 3 },
  { index: 10, minPct: 31, maxPct: 36, nameES: 'Falso Super Saiyan', nameEN: 'False Super Saiyan', theme: 'yellow', stars: 3 },
  { index: 11, minPct: 36, maxPct: 41, nameES: 'Super Saiyan (SSJ)', nameEN: 'Super Saiyan (SSJ)', theme: 'yellow', stars: 4 },
  { index: 12, minPct: 41, maxPct: 46, nameES: 'Super Saiyan Máximo Poder', nameEN: 'Super Saiyan Full Power', theme: 'yellow', stars: 4 },
  { index: 13, minPct: 46, maxPct: 51, nameES: 'Super Saiyan 2 (SSJ2)', nameEN: 'Super Saiyan 2 (SSJ2)', theme: 'yellow', stars: 4 },
  { index: 14, minPct: 51, maxPct: 56, nameES: 'Majin (Poder Despertado)', nameEN: 'Majin (Awakened Power)', theme: 'fuchsia', stars: 4 },
  { index: 15, minPct: 56, maxPct: 61, nameES: 'Super Saiyan 3 (SSJ3)', nameEN: 'Super Saiyan 3 (SSJ3)', theme: 'yellow', stars: 5 },
  { index: 16, minPct: 61, maxPct: 66, nameES: 'Estado Definitivo (Ultimate)', nameEN: 'Ultimate State', theme: 'zinc', stars: 5 },
  { index: 17, minPct: 66, maxPct: 71, nameES: 'Guerrero Fusionado (Base)', nameEN: 'Fused Warrior (Base)', theme: 'yellow', stars: 5 },
  { index: 18, minPct: 71, maxPct: 75, nameES: 'Ozaru Dorado', nameEN: 'Golden Great Ape', theme: 'yellow', stars: 5 },
  { index: 19, minPct: 75, maxPct: 79, nameES: 'Super Saiyan 4 (SSJ4)', nameEN: 'Super Saiyan 4 (SSJ4)', theme: 'red', stars: 6 },
  { index: 20, minPct: 79, maxPct: 83, nameES: 'Super Saiyan God', nameEN: 'Super Saiyan God', theme: 'red', stars: 6 },
  { index: 21, minPct: 83, maxPct: 86, nameES: 'Super Saiyan Blue', nameEN: 'Super Saiyan Blue', theme: 'cyan', stars: 6 },
  { index: 22, minPct: 86, maxPct: 89, nameES: 'Super Saiyan Blue Evolution', nameEN: 'SSB Evolution', theme: 'cyan', stars: 6 },
  { index: 23, minPct: 89, maxPct: 91, nameES: 'Rosé', nameEN: 'Rosé', theme: 'fuchsia', stars: 7 },
  { index: 24, minPct: 91, maxPct: 93, nameES: 'Beast Mode', nameEN: 'Beast Mode', theme: 'emerald', stars: 7 },
  { index: 25, minPct: 93, maxPct: 95, nameES: 'Ultra Ego', nameEN: 'Ultra Ego', theme: 'fuchsia', stars: 7 },
  { index: 26, minPct: 95, maxPct: 97, nameES: 'Ultra Instinto Señal', nameEN: 'Ultra Instinct Sign', theme: 'zinc', stars: 7 },
  { index: 27, minPct: 97, maxPct: 98, nameES: 'Ultra Instinto Dominado', nameEN: 'Mastered Ultra Instinct', theme: 'cyan', stars: 7 },
  { index: 28, minPct: 98, maxPct: 99, nameES: 'Dios de la Destrucción', nameEN: 'God of Destruction', theme: 'fuchsia', stars: 7 },
  { index: 29, minPct: 99, maxPct: 100, nameES: 'Ángel', nameEN: 'Angel', theme: 'cyan', stars: 7 },
  { index: 30, minPct: 100, maxPct: 100, nameES: 'Zeno Sama', nameEN: 'Zeno Sama', theme: 'purple', stars: 7 },
];

const THEME_STYLES: Record<TierDef['theme'], {
  bg: string;
  borderColor: string;
  textColor: string;
  glow: string;
  accentColor: string;
  auraColor: string;
  strokeHex: string;
  canvasStops: [string, string, string];
  canvasAccent: string;
}> = {
  zinc: {
    bg: 'from-zinc-950 via-neutral-900 to-black',
    borderColor: 'border-zinc-500/50',
    textColor: 'text-zinc-300',
    glow: 'shadow-zinc-500/15',
    accentColor: 'text-zinc-300 bg-zinc-500/15 border-zinc-500/30',
    auraColor: 'rgba(161, 161, 170, 0.22)',
    strokeHex: '#A1A1AA',
    canvasStops: ['#18181B', '#111113', '#09090B'],
    canvasAccent: '#D4D4D8',
  },
  emerald: {
    bg: 'from-emerald-950 via-[#0a1e12] to-black',
    borderColor: 'border-emerald-500/50',
    textColor: 'text-emerald-400',
    glow: 'shadow-emerald-500/20',
    accentColor: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
    auraColor: 'rgba(16, 185, 129, 0.28)',
    strokeHex: '#10B981',
    canvasStops: ['#052E16', '#0A1E12', '#09090B'],
    canvasAccent: '#34D399',
  },
  yellow: {
    bg: 'from-amber-950 via-yellow-900/40 to-black',
    borderColor: 'border-yellow-500/60',
    textColor: 'text-yellow-400',
    glow: 'shadow-yellow-500/30 shadow-[0_0_24px_rgba(234,179,8,0.22)]',
    accentColor: 'text-yellow-400 bg-yellow-500/15 border-yellow-500/30',
    auraColor: 'rgba(234, 179, 8, 0.35)',
    strokeHex: '#FACC15',
    canvasStops: ['#451A03', '#2E1F05', '#09090B'],
    canvasAccent: '#FACC15',
  },
  red: {
    bg: 'from-red-950 via-rose-950/55 to-black',
    borderColor: 'border-red-500/60',
    textColor: 'text-red-400',
    glow: 'shadow-red-500/30 shadow-[0_0_24px_rgba(239,68,68,0.25)]',
    accentColor: 'text-red-400 bg-red-500/15 border-red-500/30',
    auraColor: 'rgba(239, 68, 68, 0.38)',
    strokeHex: '#EF4444',
    canvasStops: ['#450A0A', '#2B090C', '#09090B'],
    canvasAccent: '#F87171',
  },
  cyan: {
    bg: 'from-cyan-950 via-sky-950/60 to-black',
    borderColor: 'border-cyan-400/60',
    textColor: 'text-cyan-400',
    glow: 'shadow-cyan-400/30 shadow-[0_0_26px_rgba(34,211,238,0.28)]',
    accentColor: 'text-cyan-400 bg-cyan-400/15 border-cyan-400/30',
    auraColor: 'rgba(34, 211, 238, 0.42)',
    strokeHex: '#22D3EE',
    canvasStops: ['#083344', '#082F49', '#09090B'],
    canvasAccent: '#22D3EE',
  },
  fuchsia: {
    bg: 'from-fuchsia-950 via-pink-950/60 to-black',
    borderColor: 'border-fuchsia-500/60',
    textColor: 'text-fuchsia-400',
    glow: 'shadow-fuchsia-500/30 shadow-[0_0_26px_rgba(217,70,239,0.28)]',
    accentColor: 'text-fuchsia-400 bg-fuchsia-500/15 border-fuchsia-500/30',
    auraColor: 'rgba(217, 70, 239, 0.42)',
    strokeHex: '#E879F9',
    canvasStops: ['#4A044E', '#3B0726', '#09090B'],
    canvasAccent: '#E879F9',
  },
  purple: {
    bg: 'from-purple-950 via-indigo-950/60 to-black',
    borderColor: 'border-purple-500/80',
    textColor: 'text-purple-400',
    glow: 'shadow-purple-500/40 shadow-[0_0_30px_rgba(168,85,247,0.35)]',
    accentColor: 'text-purple-400 bg-purple-500/15 border-purple-500/35',
    auraColor: 'rgba(168, 85, 247, 0.48)',
    strokeHex: '#A855F7',
    canvasStops: ['#3B0764', '#1E1B4B', '#09090B'],
    canvasAccent: '#C084FC',
  },
};

const COLOR_HEX: Record<string, string> = {
  Red: '#EF4444',
  Blue: '#3B82F6',
  Green: '#10B981',
  Yellow: '#FACC15',
  Black: '#71717A',
  Multi: '#A855F7',
  White: '#E2E8F0',
};

const TYPE_PALETTE = ['#F97316', '#3B82F6', '#10B981', '#A855F7', '#EAB308', '#EC4899', '#06B6D4', '#94A3B8'];

const getTargetQuantity = (card: StatsCardItem, goal: 'collector' | 'player'): number => {
  if (goal === 'collector') return 1;
  const cardType = card.type || '';
  const isOneUnitOnly =
    (cardType.includes('Leader') && !cardType.toLowerCase().includes('z-leader')) ||
    card.id.includes('_SLR') ||
    cardType.includes('Marker') ||
    cardType.toLowerCase().includes('merit') ||
    cardType.includes('Playmat') ||
    ['SCR', 'GDR', 'AGDR', 'LEADER RARE'].includes(card.rarity) ||
    /_CS[1-3]/.test(card.id) ||
    /_TS0[1-9]/.test(card.id);
  return isOneUnitOnly ? 1 : 4;
};

const getDeduplicatedStats = (
  subsetCards: StatsCardItem[],
  inventoryMap: Map<string, number>,
  goal: 'collector' | 'player'
) => {
  if (goal === 'collector') {
    let total = 0;
    let owned = 0;
    for (let i = 0; i < subsetCards.length; i++) {
      const c = subsetCards[i];
      const target = 1;
      const qty = inventoryMap.get(c.id) || 0;
      total += target;
      if (qty > 0) owned += 1;
    }
    return { total, owned };
  }

  const baseMap = new Map<string, { needed: number; owned: number }>();
  for (let i = 0; i < subsetCards.length; i++) {
    const c = subsetCards[i];
    let baseId = (c.cardNumber || c.id).split('_')[0];
    if (c.rarity === 'SPR' || c.rarity === 'GDR' || c.rarity === 'AGDR' || c.rarity === 'SCR' || c.id.includes('_SLR')) {
      baseId = `${baseId}_${c.rarity || 'SLR'}`;
    }
    const target = getTargetQuantity(c, goal);
    const qty = inventoryMap.get(c.id) || 0;
    const existing = baseMap.get(baseId);
    if (!existing) {
      baseMap.set(baseId, { needed: target, owned: qty });
    } else {
      if (target > existing.needed) existing.needed = target;
      existing.owned += qty;
    }
  }

  let total = 0;
  let owned = 0;
  baseMap.forEach((v) => {
    total += v.needed;
    owned += Math.min(v.owned, v.needed);
  });
  return { total, owned: Math.max(0, Math.min(owned, total)) };
};

const getRarityPowerRank = (rarityRaw: string): number => {
  const r = (rarityRaw || '').toUpperCase().trim();
  if (r === 'AGDR') return 100;
  if (r === 'GDR') return 95;
  if (r.includes('SCR**') || r.includes('SCR★★')) return 92;
  if (r.includes('SCR*') || r.includes('SCR★')) return 88;
  if (r.startsWith('SCR')) return 84;
  if (r.includes('★★') || r.includes('**')) return 80;
  if (r === 'LEADER RARE' || r === 'SLR') return 76;
  if (r === 'SPR') return 72;
  if (r.includes('★') || r.includes('*')) return 68;
  if (r === 'RLR') return 62;
  if (r === 'SR') return 56;
  if (r === 'L' || r === 'LEADER') return 48;
  if (r === 'PR' || r === 'P') return 42;
  if (r === 'R') return 30;
  if (r === 'UC') return 20;
  if (r === 'C') return 10;
  return 25;
};

const getRarityMultiplier = (rarityRaw: string): number => {
  const rarity = (rarityRaw || '').toUpperCase().trim();
  if (rarity === 'C' || rarity === 'UC') return 10;
  if (rarity === 'R') return 30;
  if (['SR', 'PR', 'RLR'].includes(rarity)) return 100;
  if (['SPR', 'LEADER RARE', 'L'].includes(rarity) || rarity.includes('*') || rarity.includes('★')) return 250;
  if (rarity.startsWith('SCR')) return 750;
  if (rarity === 'GDR') return 2500;
  if (rarity === 'AGDR') return 5000;
  return 5;
};

const getRarityBarHex = (rarityRaw: string): string => {
  const r = (rarityRaw || '').toUpperCase().trim();
  if (r === 'C') return '#9CA3AF';
  if (r === 'UC') return '#60A5FA';
  if (r === 'R') return '#CBD5E1';
  if (r === 'SR' || r.startsWith('SR')) return '#EAB308';
  if (r === 'SPR') return '#F97316';
  if (r.startsWith('SCR')) return '#EC4899';
  if (r === 'GDR' || r === 'AGDR') return '#F59E0B';
  if (r.includes('*') || r.includes('★')) return '#F59E0B';
  if (r === 'L' || r === 'LEADER RARE') return '#06B6D4';
  return '#A855F7';
};

export const StatsDashboard: React.FC<StatsDashboardProps> = ({
  cards,
  inventory,
  collectionGoal,
  lang,
  achievementsList,
  userAchievements,
  gameType,
  isInventoryLoading,
  groups,
  categories,
  cachedCategoryCards,
  setBgMap,
  colorNames = {},
  typeNames = {},
  onOpenSet,
  onExploreFilter,
  onSelectCard,
  onOpenHaves,
  onOpenAchievements,
  userDisplayName,
  userPhotoUrl,
  initialSubTab = 'overview',
  initialScopeId = 'all',
  onViewStateChange,
  activeDragonAura = 'none',
  equippedTitle = '',
  priceIndex = null,
  portfolioHistory = [],
}) => {
  const [subTab, setSubTabState] = useState<'overview' | 'sets' | 'ranks'>(initialSubTab);
  const [scopeId, setScopeIdState] = useState<string>(initialScopeId);
  const [perfRange, setPerfRange] = useState<PerformanceRange>('30D');
  const setSubTab = (next: 'overview' | 'sets' | 'ranks') => {
    setSubTabState(next);
    onViewStateChange?.(next, scopeId);
  };
  const setScopeId = (next: string) => {
    setScopeIdState(next);
    onViewStateChange?.(subTab, next);
  };
  const [colorMetric, setColorMetric] = useState<'pct' | 'owned'>('pct');
  const [rarityMetric, setRarityMetric] = useState<'pct' | 'owned'>('pct');
  const [activeTypeIdx, setActiveTypeIdx] = useState<number | null>(null);
  const [setSortMode, setSetSortMode] = useState<'closest' | 'completed' | 'highest' | 'pending'>('closest');
  const [setFilterQuery, setSetFilterQuery] = useState('');
  const [showScoreExpl, setShowScoreExpl] = useState(false);
  const [showShareCardModal, setShowShareCardModal] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [isExportingPowerCard, setIsExportingPowerCard] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50 });
  const cardTiltRef = useRef<HTMLDivElement | null>(null);

  // O(1) lookup maps
  const { exactInventoryMap, cardByIdMap } = useMemo(() => {
    const invMap = new Map<string, number>();
    for (let i = 0; i < inventory.length; i++) {
      if (inventory[i].quantity > 0) invMap.set(inventory[i].cardId, inventory[i].quantity);
    }
    const cMap = new Map<string, StatsCardItem>();
    for (let i = 0; i < cards.length; i++) {
      cMap.set(cards[i].id, cards[i]);
    }
    return { exactInventoryMap: invMap, cardByIdMap: cMap };
  }, [inventory, cards]);

  // Scope options derived from top-level categories
  const scopeOptions = useMemo(() => {
    const opts: { id: string; label: string }[] = [
      { id: 'all', label: lang === 'es' ? 'Todo' : 'All' },
    ];
    for (const cat of categories) {
      if (cat.id === 'sellado') continue;
      const catCards = cachedCategoryCards.catMap.get(cat.id) || [];
      if (catCards.length > 0) {
        opts.push({
          id: cat.id,
          label: typeof cat.label === 'string' ? cat.label : (cat.label?.[lang] || cat.label?.es || cat.id),
        });
      }
    }
    return opts;
  }, [categories, cachedCategoryCards.catMap, lang]);

  // Cards within active scope
  const scopedCards = useMemo(() => {
    if (scopeId === 'all') return cards;
    return cachedCategoryCards.catMap.get(scopeId) || cards;
  }, [scopeId, cards, cachedCategoryCards.catMap]);

  // Cardmarket EUR Valuation & multi-range performance series
  const scopedValuation = useMemo(
    () => evaluatePortfolioValue(scopedCards, exactInventoryMap, priceIndex),
    [scopedCards, exactInventoryMap, priceIndex]
  );

  const performanceData = useMemo(() => {
    // Use saved snapshots only for global scope ('all'); for category sub-scopes use Cardmarket market benchmarks
    const snaps = scopeId === 'all' ? portfolioHistory : [];
    return buildPerformanceSeries(perfRange, scopedValuation, snaps, lang);
  }, [perfRange, scopedValuation, portfolioHistory, scopeId, lang]);

  const scopedCardIdSet = useMemo(() => {
    const s = new Set<string>();
    for (let i = 0; i < scopedCards.length; i++) s.add(scopedCards[i].id);
    return s;
  }, [scopedCards]);

  // Global stats (for Dragon Ball Tier & Power Score) + Scoped stats
  const globalStats = useMemo(() => {
    let rawNeeded = 0;
    let rawOwned = 0;
    let totalCopies = 0;
    let havesCount = 0;
    let score = 0;

    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      const target = getTargetQuantity(c, collectionGoal);
      const qty = exactInventoryMap.get(c.id) || 0;
      rawNeeded += target;
      rawOwned += Math.min(qty, target);
      if (qty > 0) {
        totalCopies += qty;
        score += qty * getRarityMultiplier(c.rarity);
        if (qty > target) havesCount += 1;
      }
    }

    const pct = rawNeeded > 0 ? (rawOwned / rawNeeded) * 100 : 0;
    return { rawNeeded, rawOwned, pct, totalCopies, havesCount, score };
  }, [cards, exactInventoryMap, collectionGoal]);

  const scopedKPI = useMemo(() => {
    const { total, owned } = getDeduplicatedStats(scopedCards, exactInventoryMap, collectionGoal);
    let copies = 0;
    let haves = 0;
    for (let i = 0; i < scopedCards.length; i++) {
      const c = scopedCards[i];
      const qty = exactInventoryMap.get(c.id) || 0;
      if (qty > 0) {
        copies += qty;
        if (qty > getTargetQuantity(c, collectionGoal)) haves += 1;
      }
    }
    const pct = total > 0 ? Math.min(100, (owned / total) * 100) : 0;
    return { total, owned, pct, copies, haves };
  }, [scopedCards, exactInventoryMap, collectionGoal]);

  // Tier calculation + exact progress to next tier
  const tierInfo = useMemo(() => {
    const p = globalStats.pct;
    let current = TIER_LADDER[TIER_LADDER.length - 1];
    for (let i = 0; i < TIER_LADDER.length; i++) {
      if (p < TIER_LADDER[i].maxPct || i === TIER_LADDER.length - 1) {
        current = TIER_LADDER[i];
        break;
      }
    }
    const next = current.index < TIER_LADDER.length ? TIER_LADDER[current.index] : null;
    const span = Math.max(0.01, current.maxPct - current.minPct);
    const inTierPct = next ? Math.max(0, Math.min(100, ((p - current.minPct) / span) * 100)) : 100;
    const cardsNeededForNext = next
      ? Math.max(1, Math.ceil((next.minPct / 100) * globalStats.rawNeeded) - globalStats.rawOwned)
      : 0;
    const themeStyle = THEME_STYLES[current.theme];

    return {
      current,
      next,
      inTierPct,
      cardsNeededForNext,
      themeStyle,
      title: lang === 'es' ? current.nameES : current.nameEN,
      nextTitle: next ? (lang === 'es' ? next.nameES : next.nameEN) : null,
    };
  }, [globalStats, lang]);

  // Achievements summary
  const achievementStats = useMemo(() => {
    const unlockedSet = new Set(userAchievements.map((ua) => ua.achievementId));
    let visibleTotal = 0;
    let visibleUnlocked = 0;
    let hiddenTotal = 0;
    let hiddenUnlocked = 0;
    for (let i = 0; i < achievementsList.length; i++) {
      const a = achievementsList[i];
      const has = unlockedSet.has(a.id);
      if (a.hidden) {
        hiddenTotal++;
        if (has) hiddenUnlocked++;
      } else {
        visibleTotal++;
        if (has) visibleUnlocked++;
      }
    }
    return {
      visibleTotal,
      visibleUnlocked,
      hiddenTotal,
      hiddenUnlocked,
      total: achievementsList.length,
      unlockedTotal: visibleUnlocked + hiddenUnlocked,
    };
  }, [achievementsList, userAchievements]);

  // Hall of Fame / Crown Jewels (top rarest owned cards in scope)
  const crownJewels = useMemo(() => {
    const ownedList: { card: StatsCardItem; qty: number; rank: number }[] = [];
    for (let i = 0; i < scopedCards.length; i++) {
      const c = scopedCards[i];
      const qty = exactInventoryMap.get(c.id) || 0;
      if (qty > 0 && c.imageUrl) {
        ownedList.push({ card: c, qty, rank: getRarityPowerRank(c.rarity) });
      }
    }
    ownedList.sort((a, b) => b.rank - a.rank || b.qty - a.qty);
    return ownedList.slice(0, 12);
  }, [scopedCards, exactInventoryMap]);

  // Color distribution
  const colorData = useMemo(() => {
    let validColors = ['Red', 'Blue', 'Green', 'Yellow', 'Black', 'Multi', 'White'];
    if (gameType === 'fusion') validColors = validColors.filter((c) => c !== 'Multi');

    return validColors
      .map((color) => {
        const subset = scopedCards.filter((c) => c.color === color);
        const { total, owned } = getDeduplicatedStats(subset, exactInventoryMap, collectionGoal);
        const pct = total > 0 ? Math.min(100, Math.round((owned / total) * 100)) : 0;
        return {
          key: color,
          label: colorNames[color] || color,
          owned,
          total,
          missing: Math.max(0, total - owned),
          pct,
          hex: COLOR_HEX[color] || '#F97316',
        };
      })
      .filter((c) => c.total > 0);
  }, [scopedCards, exactInventoryMap, collectionGoal, gameType, colorNames]);

  const favoriteColor = useMemo(() => {
    if (colorData.length === 0) return null;
    return [...colorData].sort((a, b) => b.pct - a.pct || b.owned - a.owned)[0];
  }, [colorData]);

  // Type distribution
  const typeData = useMemo(() => {
    const colorSet = new Set(['Red', 'Blue', 'Green', 'Yellow', 'Black', 'Multi', 'White']);
    const groupsByType = new Map<string, StatsCardItem[]>();
    for (let i = 0; i < scopedCards.length; i++) {
      const c = scopedCards[i];
      if (gameType === 'fusion' && c.color === 'Multi') continue;
      const effType = c.id.includes('_SLR') ? 'Leader Rare' : c.type;
      if (!effType || colorSet.has(effType)) continue;
      let arr = groupsByType.get(effType);
      if (!arr) {
        arr = [];
        groupsByType.set(effType, arr);
      }
      arr.push(c);
    }

    return Array.from(groupsByType.entries())
      .map(([type, subset], idx) => {
        const { total, owned } = getDeduplicatedStats(subset, exactInventoryMap, collectionGoal);
        const pct = total > 0 ? Math.min(100, Math.round((owned / total) * 100)) : 0;
        return {
          key: type,
          label: typeNames[type] || type,
          owned,
          total,
          missing: Math.max(0, total - owned),
          pct,
          color: TYPE_PALETTE[idx % TYPE_PALETTE.length],
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [scopedCards, exactInventoryMap, collectionGoal, gameType, typeNames]);

  // Rarity distribution
  const rarityData = useMemo(() => {
    const map = new Map<string, StatsCardItem[]>();
    for (let i = 0; i < scopedCards.length; i++) {
      const c = scopedCards[i];
      if (!c.rarity || c.rarity === 'EP12') continue;
      let arr = map.get(c.rarity);
      if (!arr) {
        arr = [];
        map.set(c.rarity, arr);
      }
      arr.push(c);
    }

    return Array.from(map.entries())
      .map(([rarity, subset]) => {
        const { total, owned } = getDeduplicatedStats(subset, exactInventoryMap, collectionGoal);
        const pct = total > 0 ? Math.min(100, Math.round((owned / total) * 100)) : 0;
        return {
          name: rarity,
          displayName: rarity.replace(/\*/g, '★'),
          owned,
          total,
          missing: Math.max(0, total - owned),
          pct,
          rank: getRarityPowerRank(rarity),
          hex: getRarityBarHex(rarity),
        };
      })
      .sort((a, b) => b.rank - a.rank || b.total - a.total);
  }, [scopedCards, exactInventoryMap, collectionGoal]);

  const highRaritySpotlights = useMemo(
    () => rarityData.filter((r) => r.rank >= 56 && r.total > 0).slice(0, 6),
    [rarityData]
  );

  // Top 5 Characters (O(N), picks rarest card art for each character portrait!)
  const characterStats = useMemo(() => {
    const charMap = new Map<string, { uniqueCount: number; ownedCount: number; img?: string; bestRank: number }>();
    inventory.forEach((item) => {
      if (item.quantity <= 0) return;
      if (scopeId !== 'all' && !scopedCardIdSet.has(item.cardId)) return;
      const card = cardByIdMap.get(item.cardId);
      if (!card || !card.character) return;
      const rank = getRarityPowerRank(card.rarity);

      const chars = card.character
        .split('/')
        .map((c) => c.trim())
        .filter((c) => {
          const low = c.toLowerCase();
          return c && c !== '-' && low !== 'n/a' && low !== 'none' && low !== 'null' && low !== 'no-character';
        });

      for (const ch of chars) {
        const existing = charMap.get(ch) || { uniqueCount: 0, ownedCount: 0, bestRank: -1 };
        existing.uniqueCount += 1;
        existing.ownedCount += item.quantity;
        if (card.imageUrl && rank > existing.bestRank) {
          existing.img = card.imageUrl;
          existing.bestRank = rank;
        }
        charMap.set(ch, existing);
      }
    });

    return Array.from(charMap.entries())
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.ownedCount - a.ownedCount)
      .slice(0, 5);
  }, [inventory, scopeId, scopedCardIdSet, cardByIdMap]);

  // Top Sagas / Eras (O(N))
  const eraStats = useMemo(() => {
    const eraMap = new Map<string, { uniqueCount: number; ownedCount: number }>();
    inventory.forEach((item) => {
      if (item.quantity <= 0) return;
      if (scopeId !== 'all' && !scopedCardIdSet.has(item.cardId)) return;
      const card = cardByIdMap.get(item.cardId);
      if (!card || !card.era) return;
      const era = card.era.trim();
      const low = era.toLowerCase();
      if (!era || era === '-' || low === 'n/a' || low === 'none' || low === 'null') return;
      const existing = eraMap.get(era) || { uniqueCount: 0, ownedCount: 0 };
      existing.uniqueCount += 1;
      existing.ownedCount += item.quantity;
      eraMap.set(era, existing);
    });

    return Array.from(eraMap.entries())
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.ownedCount - a.ownedCount)
      .slice(0, 4);
  }, [inventory, scopeId, scopedCardIdSet, cardByIdMap]);

  // Set Heatmap items across all leaf sets
  const allSetsProgress = useMemo(() => {
    const leafMap = new Map<string, { id: string; label: string; groupCat: string }>();
    const allowedCats = scopeId === 'all'
      ? null
      : new Set<string>(categories.find((c) => c.id === scopeId)?.categories || []);

    const walk = (items: any[], groupCat: string) => {
      for (const item of items) {
        if (item.locked) continue;
        if (item.subItems && item.subItems.length > 0) {
          walk(item.subItems, groupCat);
        } else if (item.id) {
          leafMap.set(item.id, { id: item.id, label: item.label || item.id, groupCat });
        }
      }
    };

    for (const g of groups) {
      if (g.category === 'Sellado') continue;
      if (allowedCats && !allowedCats.has(g.category)) continue;
      if (g.items) walk(g.items, g.category);
    }

    const list: {
      id: string;
      label: string;
      groupCat: string;
      owned: number;
      total: number;
      missing: number;
      pct: number;
      bgImage?: string;
    }[] = [];

    leafMap.forEach((leaf) => {
      const setCards =
        cachedCategoryCards.setMap.get(leaf.id + '_sub') ||
        cachedCategoryCards.setMap.get(leaf.id) ||
        [];
      if (setCards.length === 0) return;
      const { total, owned } = getDeduplicatedStats(setCards, exactInventoryMap, collectionGoal);
      if (total === 0) return;
      const pct = Math.min(100, Math.round((owned / total) * 100));
      list.push({
        id: leaf.id,
        label: leaf.label,
        groupCat: leaf.groupCat,
        owned,
        total,
        missing: Math.max(0, total - owned),
        pct,
        bgImage: setBgMap[leaf.id] || setCards[0]?.imageUrl,
      });
    });

    return list;
  }, [groups, categories, scopeId, cachedCategoryCards.setMap, exactInventoryMap, collectionGoal, setBgMap]);

  const completedSetsCount = useMemo(
    () => allSetsProgress.filter((s) => s.pct === 100).length,
    [allSetsProgress]
  );

  const filteredSortedSets = useMemo(() => {
    const q = setFilterQuery.trim().toLowerCase();
    let arr = allSetsProgress;
    if (q) {
      arr = arr.filter(
        (s) =>
          s.label.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          s.groupCat.toLowerCase().includes(q)
      );
    }

    if (setSortMode === 'completed') {
      return arr.filter((s) => s.pct === 100).sort((a, b) => b.total - a.total);
    }
    if (setSortMode === 'pending') {
      return arr.filter((s) => s.pct === 0).sort((a, b) => b.total - a.total);
    }
    if (setSortMode === 'highest') {
      return [...arr].sort((a, b) => b.pct - a.pct || b.owned - a.owned);
    }
    // closest to completion (in progress 1..99% first, then 100%, then 0%)
    return [...arr].sort((a, b) => {
      const aRank = a.pct > 0 && a.pct < 100 ? 0 : a.pct === 100 ? 1 : 2;
      const bRank = b.pct > 0 && b.pct < 100 ? 0 : b.pct === 100 ? 1 : 2;
      if (aRank !== bRank) return aRank - bRank;
      return b.pct - a.pct || a.missing - b.missing;
    });
  }, [allSetsProgress, setFilterQuery, setSortMode]);

  const topCharacterMessage = useMemo(() => {
    if (characterStats.length === 0) return '';
    const top = characterStats[0].name.toLowerCase();
    if (top.includes('goku'))
      return lang === 'es' ? '¡Tu colección vibra con la energía infinita de Goku!' : "Your collection vibrates with Goku's infinite energy!";
    if (top.includes('vegeta'))
      return lang === 'es' ? '¡El orgullo inquebrantable del príncipe Vegeta domina tus álbumes!' : 'The unbreakable pride of Prince Vegeta dominates your binders!';
    if (top.includes('cell'))
      return lang === 'es' ? '¡Has alcanzado la perfección de Cell en el inventario!' : "You have achieved Cell's perfection in your inventory!";
    if (top.includes('frieza') || top.includes('freezer'))
      return lang === 'es' ? '¡El emperador Freezer gobierna tu bóveda!' : 'Emperor Frieza rules over your vault!';
    if (top.includes('gohan'))
      return lang === 'es' ? '¡El poder latente de Gohan desborda tu colección!' : "Gohan's latent power overflows your collection!";
    if (top.includes('trunks'))
      return lang === 'es' ? '¡El guerrero del futuro Trunks protege tu colección!' : 'Future warrior Trunks protects your collection!';
    if (top.includes('broly'))
      return lang === 'es' ? '¡El poder descontrolado de Broly sacude tu estantería!' : "Broly's uncontrolled power shakes your shelves!";
    return lang === 'es'
      ? `¡${characterStats[0].name} lidera y protege tu colección!`
      : `${characterStats[0].name} leads and guards your collection!`;
  }, [characterStats, lang]);

  // Interactive 3D tilt handler for Power Card
  const handleTiltMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardTiltRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 18;
    const rx = (0.5 - py) * 18;
    setTilt({ rx, ry, mx: px * 100, my: py * 100 });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, mx: 50, my: 50 });

  // Canvas Generator for downloadable / shareable Collector Power Card PNG
  const generatePowerCardCanvas = async (): Promise<HTMLCanvasElement> => {
    const w = 640;
    const h = 920;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    const dragonAura = activeDragonAura !== 'none' ? DRAGON_AURA_STYLES[activeDragonAura] : null;
    const [stop0, stop1, stop2] = dragonAura ? dragonAura.canvasStops : tierInfo.themeStyle.canvasStops;
    const accent = dragonAura ? dragonAura.canvasAccent : tierInfo.themeStyle.canvasAccent;

    // Outer card rounded rect clip
    const drawRoundRect = (x: number, y: number, rw: number, rh: number, r: number) => {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, rw, rh, r);
      else ctx.rect(x, y, rw, rh);
    };

    ctx.fillStyle = '#09090B';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    drawRoundRect(20, 20, w - 40, h - 40, 42);
    ctx.clip();

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, stop0);
    grad.addColorStop(0.55, stop1);
    grad.addColorStop(1, stop2);
    ctx.fillStyle = grad;
    ctx.fillRect(20, 20, w - 40, h - 40);

    // Subtle radial aura behind avatar
    const aura = ctx.createRadialGradient(w / 2, 240, 10, w / 2, 240, 210);
    aura.addColorStop(0, tierInfo.themeStyle.auraColor);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(20, 20, w - 40, h - 40);

    // Subtle scanlines
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let y = 20; y < h - 20; y += 8) {
      ctx.fillRect(20, y, w - 40, 2);
    }

    // Header
    ctx.fillStyle = '#9CA3AF';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('DBS TRACKER · POWER CARD', 54, 72);

    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    drawRoundRect(w - 190, 48, 138, 34, 12);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(gameType === 'fusion' ? 'FUSION WORLD' : 'MASTERS', w - 121, 70);

    // Divider
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(54, 96);
    ctx.lineTo(w - 54, 96);
    ctx.stroke();

    // Avatar ring + Avatar image or Initial
    const cx = w / 2;
    const cy = 220;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, 82, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#141211';
    ctx.beginPath();
    ctx.arc(cx, cy, 74, 0, Math.PI * 2);
    ctx.fill();

    let avatarDrawn = false;
    if (userPhotoUrl) {
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const i = new Image();
          i.crossOrigin = 'anonymous';
          i.onload = () => resolve(i);
          i.onerror = reject;
          i.src = userPhotoUrl;
        });
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, 72, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(img, cx - 72, cy - 72, 144, 144);
        ctx.restore();
        avatarDrawn = true;
      } catch {
        avatarDrawn = false;
      }
    }

    if (!avatarDrawn) {
      const initial = (userDisplayName || 'Z')[0].toUpperCase();
      ctx.fillStyle = '#FACC15';
      ctx.font = 'italic 900 58px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(initial, cx, cy + 4);
      ctx.textBaseline = 'alphabetic';
    }

    // Stars pill
    const starText = '★'.repeat(tierInfo.current.stars);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    drawRoundRect(cx - 90, 314, 180, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(starText, cx, 335);

    // Custom Title & Display Name
    ctx.fillStyle = '#F97316';
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.fillText((customTitle.trim() || tierInfo.title).toUpperCase(), cx, 382);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'italic 900 34px system-ui, sans-serif';
    ctx.fillText((userDisplayName || (lang === 'es' ? 'GUERRERO Z' : 'Z FIGHTER')).toUpperCase().slice(0, 22), cx, 424);

    // Power Score Box
    ctx.fillStyle = 'rgba(0,0,0,0.52)';
    drawRoundRect(54, 452, w - 108, 146, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#9CA3AF';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(lang === 'es' ? 'NIVEL DE PODER DE COMBATE' : 'COMBAT POWER LEVEL', cx, 486);

    const scoreGrad = ctx.createLinearGradient(cx - 160, 0, cx + 160, 0);
    scoreGrad.addColorStop(0, '#FDE047');
    scoreGrad.addColorStop(0.5, '#FB923C');
    scoreGrad.addColorStop(1, '#F59E0B');
    ctx.fillStyle = scoreGrad;
    ctx.font = 'italic 900 50px system-ui, sans-serif';
    ctx.fillText(`${globalStats.score.toLocaleString()} PTS`, cx, 542);

    ctx.fillStyle = accent;
    ctx.font = 'italic 900 15px system-ui, sans-serif';
    ctx.fillText(`TIER ${tierInfo.current.index} · ${tierInfo.title.toUpperCase()} (${globalStats.pct.toFixed(1)}%)`, cx, 578);

    // 4-Stat Bento Box
    ctx.fillStyle = 'rgba(0,0,0,0.56)';
    drawRoundRect(54, 620, w - 108, 200, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.stroke();

    const gridItems = [
      {
        label: lang === 'es' ? 'COLECCIÓN' : 'COLLECTION',
        val: `${globalStats.totalCopies.toLocaleString()} ${lang === 'es' ? 'cartas' : 'cards'}`,
      },
      {
        label: lang === 'es' ? 'SETS AL 100%' : 'COMPLETED SETS',
        val: `${completedSetsCount} / ${allSetsProgress.length}`,
      },
      {
        label: lang === 'es' ? 'GUARDIÁN' : 'GUARDIAN',
        val: (characterStats[0]?.name || '-').toUpperCase().slice(0, 16),
      },
      {
        label: lang === 'es' ? 'LOGROS' : 'ACHIEVEMENTS',
        val: `${achievementStats.unlockedTotal} / ${achievementStats.total}`,
      },
    ];

    gridItems.forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = 84 + col * 255;
      const by = 668 + row * 86;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#71717A';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(item.label, bx, by);
      ctx.fillStyle = '#F4F4F5';
      ctx.font = 'bold 22px monospace';
      ctx.fillText(item.val, bx, by + 30);
    });

    // Footer
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.moveTo(54, 846);
    ctx.lineTo(w - 54, 846);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#71717A';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(collectionGoal === 'player' ? 'MODE: PLAYER (PLAYSETS)' : 'MODE: COLLECTOR', 54, 876);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#F97316';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.fillText('DBSTRACKER.COM', w - 54, 876);

    ctx.restore();

    // Outer frame border
    drawRoundRect(20, 20, w - 40, h - 40, 42);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.stroke();

    return canvas;
  };

  const handleDownloadPowerCard = async () => {
    setIsExportingPowerCard(true);
    try {
      const canvas = await generatePowerCardCanvas();
      const link = document.createElement('a');
      link.download = `dbs_power_card_${gameType}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (e) {
      console.error(e);
    } finally {
      setIsExportingPowerCard(false);
    }
  };

  const handleSharePowerCard = async () => {
    setIsExportingPowerCard(true);
    try {
      const canvas = await generatePowerCardCanvas();
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], `dbs_power_card_${gameType}.png`, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: lang === 'es' ? 'Mi Tarjeta de Poder DBS Tracker' : 'My DBS Tracker Power Card',
              text: `${tierInfo.title} · ${globalStats.score.toLocaleString()} pts (${globalStats.pct.toFixed(1)}%)`,
            });
            return;
          } catch {
            // fallback download
          }
        }
        const link = document.createElement('a');
        link.download = file.name;
        link.href = URL.createObjectURL(blob);
        link.click();
      }, 'image/png');
    } catch (e) {
      console.error(e);
    } finally {
      setIsExportingPowerCard(false);
    }
  };

  if (isInventoryLoading) {
    return (
      <div className="bg-[#1E1E1E]/80 rounded-3xl p-16 shadow-xl flex flex-col items-center justify-center mt-4 border border-white/5 backdrop-blur-md">
        <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-orange-500 mb-4" />
        <p className="text-xs font-black text-gray-400 uppercase tracking-widest">
          {lang === 'es' ? 'ANALIZANDO TU COLECCIÓN...' : 'ANALYZING YOUR COLLECTION...'}
        </p>
      </div>
    );
  }

  if (inventory.length === 0) {
    return (
      <div className="bg-[#1E1E1E] rounded-3xl p-10 shadow-xl border border-dashed border-orange-500/30 flex flex-col items-center text-center mt-4 max-w-xl mx-auto">
        <div className="w-20 h-20 bg-orange-500/10 rounded-full flex items-center justify-center mb-5 border border-orange-500/20">
          <BarChart3 size={34} className="text-orange-400 animate-pulse" />
        </div>
        <h3 className="text-xl font-black text-white uppercase italic mb-2">
          {lang === 'es' ? 'Sin datos todavía' : 'No data yet'}
        </h3>
        <p className="text-gray-400 text-sm max-w-sm leading-relaxed">
          {lang === 'es'
            ? 'Empieza a marcar cartas en tu colección para desbloquear gráficos interactivos, tu vitrina de joyas, el mapa de sets y tu Tarjeta de Poder descargable.'
            : 'Start tracking cards in your collection to unlock interactive charts, your crown jewels showcase, set heatmap, and downloadable Power Card.'}
        </p>
      </div>
    );
  }

  // SVG Ring math
  const ringR = 54;
  const ringCirc = 2 * Math.PI * ringR;
  const ringDash = (Math.min(100, scopedKPI.pct) / 100) * ringCirc;

  const achievementDonutData = [
    { name: lang === 'es' ? 'Visibles' : 'Visible', value: achievementStats.visibleUnlocked, color: '#F97316' },
    { name: lang === 'es' ? 'Secretos' : 'Hidden', value: achievementStats.hiddenUnlocked, color: '#A855F7' },
    {
      name: lang === 'es' ? 'Pendientes' : 'Remaining',
      value: Math.max(0, achievementStats.total - achievementStats.unlockedTotal),
      color: '#2A2A2A',
    },
  ].filter((d) => d.value > 0 || d.name === (lang === 'es' ? 'Pendientes' : 'Remaining'));

  const highlightedType =
    activeTypeIdx !== null && typeData[activeTypeIdx] ? typeData[activeTypeIdx] : null;

  return (
    <div className="space-y-5 pb-28 max-w-7xl mx-auto">
      {/* Scope Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-gray-500 shrink-0 pr-1">
          <Filter size={12} className="text-orange-500" />
          <span className="hidden sm:inline">{lang === 'es' ? 'Alcance' : 'Scope'}</span>
        </div>
        {scopeOptions.map((opt) => {
          const active = scopeId === opt.id;
          return (
            <button
              key={opt.id}
              onClick={() => setScopeId(opt.id)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider whitespace-nowrap border transition-all shrink-0 cursor-pointer ${
                active
                  ? 'bg-orange-500 text-white border-orange-400 shadow-md shadow-orange-500/20'
                  : 'bg-[#1E1E1E]/80 text-gray-400 border-white/5 hover:text-white hover:border-white/15'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* HERO BENTO: Power Level + Radial Progress + 5 Interactive KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Main Power & Scouter Hero */}
        <div className={`lg:col-span-7 relative overflow-hidden bg-gradient-to-br ${tierInfo.themeStyle.bg} rounded-3xl border ${tierInfo.themeStyle.borderColor} p-5 sm:p-6 shadow-2xl flex flex-col justify-between gap-4`}>
          <div
            className="absolute -top-12 -right-12 w-56 h-56 rounded-full blur-3xl opacity-30 pointer-events-none"
            style={{ backgroundColor: tierInfo.themeStyle.auraColor }}
          />

          <div className="flex flex-col sm:flex-row items-center gap-5 relative z-10">
            {/* Animated Radial Gauge */}
            <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 132 132" className="w-full h-full -rotate-90">
                <circle
                  cx="66"
                  cy="66"
                  r={ringR}
                  fill="none"
                  stroke="rgba(255,255,255,0.07)"
                  strokeWidth="10"
                />
                <circle
                  cx="66"
                  cy="66"
                  r={ringR}
                  fill="none"
                  stroke={tierInfo.themeStyle.strokeHex}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${ringDash} ${ringCirc}`}
                  className="transition-all duration-700"
                  style={{ filter: `drop-shadow(0 0 8px ${tierInfo.themeStyle.auraColor})` }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-black text-white italic leading-none">
                  {scopedKPI.pct.toFixed(1)}%
                </span>
                <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mt-1">
                  {scopeId === 'all' ? (lang === 'es' ? 'Global' : 'Global') : scopeOptions.find((s) => s.id === scopeId)?.label}
                </span>
              </div>
            </div>

            {/* Power Score & Rank Info */}
            <div className="flex-1 min-w-0 text-center sm:text-left w-full">
              <div className="flex items-center justify-center sm:justify-between gap-2 flex-wrap">
                <div className="inline-flex items-center gap-1.5">
                  <span className="text-[10px] font-black tracking-widest text-orange-400 uppercase">
                    {lang === 'es' ? 'NIVEL DE PODER' : 'COLLECTOR POWER'}
                  </span>
                  <button
                    onClick={() => setShowScoreExpl((v) => !v)}
                    className="text-gray-400 hover:text-orange-400 p-0.5 rounded transition-colors cursor-pointer"
                    title={lang === 'es' ? 'Fórmula de puntos' : 'Points formula'}
                  >
                    <Info size={12} />
                  </button>
                </div>
                <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${tierInfo.themeStyle.accentColor}`}>
                  Tier {tierInfo.current.index}/30 · {'★'.repeat(tierInfo.current.stars)}
                </span>
              </div>

              <p className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-orange-400 to-amber-500 italic tracking-tight mt-1 leading-none">
                {globalStats.score.toLocaleString()}{' '}
                <span className="text-xs font-black text-gray-400 not-italic">PTS</span>
              </p>

              <p className={`text-sm font-black uppercase italic tracking-tight mt-2 ${tierInfo.themeStyle.textColor}`}>
                {tierInfo.title}
              </p>

              {/* Progress bar to next Dragon Ball Tier */}
              <div className="mt-3 bg-black/40 border border-white/5 rounded-2xl p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-bold gap-2">
                  {tierInfo.next ? (
                    <>
                      <span className="text-gray-300 truncate">
                        {lang === 'es' ? 'Siguiente:' : 'Next:'}{' '}
                        <strong className="text-white">{tierInfo.nextTitle}</strong>
                      </span>
                      <span className="text-orange-400 font-mono shrink-0">
                        {lang === 'es'
                          ? `~${tierInfo.cardsNeededForNext} cartas`
                          : `~${tierInfo.cardsNeededForNext} cards`}
                      </span>
                    </>
                  ) : (
                    <span className="text-purple-300 font-black uppercase">
                      {lang === 'es' ? '¡Rango máximo alcanzado!' : 'Maximum Rank Reached!'}
                    </span>
                  )}
                </div>
                <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${Math.max(4, tierInfo.inTierPct)}%`,
                      backgroundColor: tierInfo.themeStyle.strokeHex,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Expandable Points Breakdown */}
          <AnimatePresence>
            {showScoreExpl && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden relative z-10"
              >
                <div className="bg-black/50 p-3.5 rounded-2xl border border-white/10 text-[10px] text-gray-300 space-y-1.5">
                  <p className="font-black text-orange-400 uppercase tracking-wider">
                    {lang === 'es' ? 'Fórmula de puntos por copia:' : 'Points per copy:'}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 font-mono">
                    <div className="flex justify-between"><span>C / UC:</span><span className="text-yellow-300 font-bold">10</span></div>
                    <div className="flex justify-between"><span>R:</span><span className="text-yellow-300 font-bold">30</span></div>
                    <div className="flex justify-between"><span>SR / PR:</span><span className="text-yellow-300 font-bold">100</span></div>
                    <div className="flex justify-between"><span>SPR / L / ★:</span><span className="text-yellow-300 font-bold">250</span></div>
                    <div className="flex justify-between"><span>SCR:</span><span className="text-yellow-300 font-bold">750</span></div>
                    <div className="flex justify-between"><span>GDR / AGDR:</span><span className="text-yellow-300 font-bold">2.5k / 5k</span></div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Hero Bottom Actions */}
          <div className="flex flex-wrap items-center gap-2 relative z-10 pt-1">
            <button
              onClick={() => {
                setCustomTitle(equippedTitle || tierInfo.title);
                setShowShareCardModal(true);
              }}
              className="flex-1 sm:flex-initial px-4 py-2.5 bg-orange-500 hover:bg-orange-400 text-white font-black text-[11px] uppercase tracking-wider rounded-xl shadow-lg shadow-orange-500/20 flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <Zap size={14} />
              <span>{lang === 'es' ? 'Tarjeta de Poder PNG' : 'Power Card PNG'}</span>
            </button>
            <button
              onClick={() => setSubTab('ranks')}
              className="flex-1 sm:flex-initial px-4 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 font-black text-[11px] uppercase tracking-wider rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <Crown size={14} className="text-yellow-400" />
              <span>{lang === 'es' ? 'Ver 30 Rangos' : 'View 30 Ranks'}</span>
            </button>
          </div>
        </div>

        {/* Right KPI Bento (5 interactive metrics) */}
        <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-3">
          <div className="bg-[#1E1E1E]/85 p-4 rounded-2xl border border-white/5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-black text-gray-500 uppercase tracking-wider">
                {collectionGoal === 'player'
                  ? (lang === 'es' ? 'PLAYSETS' : 'PLAYSETS')
                  : (lang === 'es' ? 'ÚNICAS' : 'UNIQUE')}
              </span>
              <div className="p-1.5 rounded-lg bg-orange-500/10 text-orange-400">
                <Sparkles size={13} />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-white italic leading-none">
                {scopedKPI.owned.toLocaleString()}
                <span className="text-xs text-gray-500 font-bold not-italic"> / {scopedKPI.total.toLocaleString()}</span>
              </p>
              <p className="text-[10px] text-gray-500 mt-1">
                {lang === 'es'
                  ? `Faltan ${(scopedKPI.total - scopedKPI.owned).toLocaleString()}`
                  : `${(scopedKPI.total - scopedKPI.owned).toLocaleString()} missing`}
              </p>
            </div>
          </div>

          <div className="bg-[#1E1E1E]/85 p-4 rounded-2xl border border-white/5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-black text-gray-500 uppercase tracking-wider">
                {lang === 'es' ? 'COPIAS FÍSICAS' : 'TOTAL COPIES'}
              </span>
              <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
                <Layers size={13} />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-white italic leading-none">
                {scopedKPI.copies.toLocaleString()}
              </p>
              <p className="text-[10px] text-gray-500 mt-1">
                {lang === 'es' ? 'Cartas en álbumes' : 'Cards in binders'}
              </p>
            </div>
          </div>

          <button
            onClick={onOpenHaves}
            className="bg-[#1E1E1E]/85 hover:bg-emerald-500/10 p-4 rounded-2xl border border-white/5 hover:border-emerald-500/30 flex flex-col justify-between text-left transition-all group cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-[9px] font-black text-gray-500 group-hover:text-emerald-400 uppercase tracking-wider transition-colors">
                {lang === 'es' ? 'SOBRANTES' : 'EXTRAS'}
              </span>
              <ArrowUpRight size={14} className="text-emerald-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-emerald-400 italic leading-none">
                {scopedKPI.haves.toLocaleString()}
              </p>
              <p className="text-[10px] text-gray-500 mt-1">
                {lang === 'es' ? 'Abrir Haves →' : 'Open Haves →'}
              </p>
            </div>
          </button>

          <button
            onClick={() => setSubTab('sets')}
            className="bg-[#1E1E1E]/85 hover:bg-amber-500/10 p-4 rounded-2xl border border-white/5 hover:border-amber-500/30 flex flex-col justify-between text-left transition-all group cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-[9px] font-black text-gray-500 group-hover:text-amber-400 uppercase tracking-wider transition-colors">
                {lang === 'es' ? 'SETS AL 100%' : 'SETS 100%'}
              </span>
              <CheckCircle2 size={14} className="text-amber-400" />
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black text-white italic leading-none">
                {completedSetsCount}
                <span className="text-xs text-gray-500 font-bold not-italic"> / {allSetsProgress.length}</span>
              </p>
              <p className="text-[10px] text-gray-500 mt-1">
                {lang === 'es' ? 'Ver mapa de sets →' : 'View sets map →'}
              </p>
            </div>
          </button>

          <button
            onClick={onOpenAchievements}
            className="col-span-2 sm:col-span-2 lg:col-span-2 bg-[#1E1E1E]/85 hover:bg-purple-500/10 p-4 rounded-2xl border border-white/5 hover:border-purple-500/30 flex items-center justify-between gap-4 text-left transition-all group cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2.5 rounded-xl bg-purple-500/15 text-purple-400 border border-purple-500/20 shrink-0">
                <Award size={18} />
              </div>
              <div className="min-w-0">
                <span className="text-[9px] font-black text-purple-400 uppercase tracking-wider block">
                  {lang === 'es' ? 'LOGROS DESBLOQUEADOS' : 'ACHIEVEMENTS UNLOCKED'}
                </span>
                <p className="text-lg font-black text-white italic leading-tight">
                  {achievementStats.unlockedTotal}
                  <span className="text-xs text-gray-500 font-bold not-italic"> / {achievementStats.total}</span>
                  <span className="ml-2 text-xs text-purple-400 font-mono not-italic">
                    {Math.round((achievementStats.unlockedTotal / (achievementStats.total || 1)) * 100)}%
                  </span>
                </p>
              </div>
            </div>
            <ChevronRight size={18} className="text-gray-500 group-hover:text-purple-400 shrink-0 transition-colors" />
          </button>
        </div>
      </div>

      {/* 3-TAB SUB-VIEW SWITCHER */}
      <div className="bg-[#1E1E1E]/90 border border-white/10 p-1 rounded-2xl grid grid-cols-3 gap-1 max-w-xl mx-auto">
        {([
          { id: 'overview', label: lang === 'es' ? 'Resumen' : 'Overview', icon: BarChart3 },
          { id: 'sets', label: lang === 'es' ? 'Rarezas y Sets' : 'Rarities & Sets', icon: Gem },
          { id: 'ranks', label: lang === 'es' ? 'Rangos y Logros' : 'Ranks & Medals', icon: Trophy },
        ] as const).map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id)}
              className={`py-2.5 px-2 sm:px-3 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                active
                  ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon size={14} className="shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================= SUB-VIEW 1: OVERVIEW ================= */}
      {subTab === 'overview' && (
        <div className="space-y-5">
          {/* Cardmarket EUR Portfolio Valuation & Performance Chart */}
          {priceIndex && scopedValuation.totalOwnedUnique > 0 && (
            <div className="bg-gradient-to-br from-[#161c19] via-[#1a1a1f] to-[#141418] border border-emerald-500/25 rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
              <div className="absolute -top-24 -right-24 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

              {/* Header + Range Selector */}
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-5">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-[9px] font-black uppercase tracking-[0.2em] text-emerald-300">
                      <TrendingUp size={11} />
                      CARDMARKET · EUR
                    </span>
                    <span className="text-[10px] font-bold text-gray-500">
                      {lang === 'es' ? 'Guía de precios diaria' : 'Daily price guide'}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-3 mt-2 flex-wrap">
                    <p className="text-3xl sm:text-4xl font-black text-white italic tracking-tight leading-none">
                      {formatEur(scopedValuation.totalTrend, lang)}
                    </p>
                    {performanceData.deltaPct !== null && (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-black border ${
                          performanceData.deltaEur >= 0
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                        }`}
                      >
                        {performanceData.deltaEur >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                        <span>
                          {performanceData.deltaEur >= 0 ? '+' : ''}
                          {formatEur(performanceData.deltaEur, lang)} ({performanceData.deltaPct >= 0 ? '+' : ''}
                          {performanceData.deltaPct}%)
                        </span>
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-400 mt-1.5">
                    {lang === 'es' ? 'Valor mínimo (Low):' : 'Low value:'}{' '}
                    <strong className="text-gray-200">{formatEur(scopedValuation.totalLow, lang)}</strong>
                    <span className="mx-2 text-white/20">•</span>
                    {scopedValuation.pricedOwnedUnique}/{scopedValuation.totalOwnedUnique}{' '}
                    {lang === 'es' ? 'cartas con precio' : 'priced cards'}
                  </p>
                </div>

                {/* Range Tabs: 7D / 30D / 3M / 1A */}
                <div className="flex bg-black/50 p-1 rounded-xl border border-white/10 self-start shrink-0">
                  {(
                    [
                      { id: '7D', es: '7D', en: '7D' },
                      { id: '30D', es: '30D', en: '30D' },
                      { id: '3M', es: '3M', en: '3M' },
                      { id: '1A', es: '1A', en: '1Y' },
                    ] as const
                  ).map((r) => (
                    <button
                      key={r.id}
                      onClick={() => setPerfRange(r.id)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                        perfRange === r.id
                          ? 'bg-emerald-500 text-black shadow-md'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      {r[lang]}
                    </button>
                  ))}
                </div>
              </div>

              {/* AreaChart Performance Graph */}
              <div className="relative z-10 h-56 sm:h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={performanceData.points} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="cmPerfGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="5%"
                          stopColor={performanceData.deltaEur >= 0 ? '#10B981' : '#F43F5E'}
                          stopOpacity={0.38}
                        />
                        <stop
                          offset="95%"
                          stopColor={performanceData.deltaEur >= 0 ? '#10B981' : '#F43F5E'}
                          stopOpacity={0.02}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      stroke="#71717A"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#71717A"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                      domain={['auto', 'auto']}
                      tickFormatter={(v) => `${Math.round(Number(v))}€`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#141418',
                        borderColor: 'rgba(255,255,255,0.12)',
                        borderRadius: '14px',
                        fontSize: '12px',
                      }}
                      formatter={(val: any) => [formatEur(Number(val), lang), lang === 'es' ? 'Valor Trend' : 'Trend Value']}
                      labelStyle={{ color: '#A1A1AA', fontWeight: 700, marginBottom: '4px' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke={performanceData.deltaEur >= 0 ? '#34D399' : '#FB7185'}
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#cmPerfGrad)"
                      activeDot={{ r: 5, fill: '#fff', stroke: performanceData.deltaEur >= 0 ? '#10B981' : '#F43F5E', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Top 5 Most Valuable Cards */}
              {scopedValuation.topValuableCards.length > 0 && (
                <div className="relative z-10 mt-5 pt-4 border-t border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                      <Crown size={13} />
                      {lang === 'es' ? 'Tus 5 cartas más valiosas (Cardmarket)' : 'Your Top 5 Most Valuable Cards (Cardmarket)'}
                    </h4>
                    <span className="text-[10px] text-gray-500 font-mono">
                      {priceIndex.updatedAt ? priceIndex.updatedAt.slice(0, 10) : ''}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                    {scopedValuation.topValuableCards.slice(0, 5).map((item) => (
                      <button
                        key={item.card.id}
                        onClick={() => onSelectCard(item.card)}
                        className="flex sm:flex-col items-center gap-3 sm:gap-2 p-2.5 rounded-2xl bg-black/45 hover:bg-emerald-500/10 border border-white/5 hover:border-emerald-400/35 transition-all text-left sm:text-center group cursor-pointer"
                      >
                        <img
                          src={getOptimizedCardImageUrl(item.card.imageUrl, 180)}
                          onError={(e) => handleCardImageError(e, item.card)}
                          alt={item.card.name}
                          className="w-11 h-16 sm:w-16 sm:h-24 rounded-lg object-cover border border-white/10 group-hover:scale-105 transition-transform shrink-0"
                        />
                        <div className="min-w-0 flex-1 sm:w-full">
                          <p className="text-[11px] font-bold text-white truncate">{item.card.name}</p>
                          <p className="text-[9px] font-mono text-gray-500">
                            {item.card.cardNumber}
                            {item.qty > 1 ? ` · ×${item.qty}` : ''}
                          </p>
                          <div className="flex items-center sm:justify-center gap-1.5 mt-1">
                            <span className="text-xs font-black text-emerald-300">
                              {formatEur(item.unitTrend, lang)}
                            </span>
                            {item.delta30Pct !== null && item.delta30Pct !== 0 && (
                              <span
                                className={`text-[9px] font-black ${
                                  item.delta30Pct > 0 ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                              >
                                {item.delta30Pct > 0 ? '+' : ''}
                                {item.delta30Pct}%
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <p className="relative z-10 text-[10px] text-gray-500 mt-4 leading-relaxed">
                {lang === 'es'
                  ? 'Precios orientativos de la guía diaria oficial de Cardmarket (EUR). El historial personal se guarda automáticamente cada día para enriquecer las vistas de 3M y 1A.'
                  : 'Reference prices from Cardmarket’s official daily Price Guide (EUR). Daily snapshots are saved automatically to enrich 3M and 1Y views over time.'}
              </p>
            </div>
          )}

          {/* Crown Jewels Showcase (Hall of Fame) */}
          {crownJewels.length > 0 && (
            <div className="bg-[#1E1E1E]/90 border border-white/5 rounded-3xl p-5 shadow-xl relative overflow-hidden">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-xs font-black text-white uppercase italic tracking-wider flex items-center gap-2">
                    <Flame size={15} className="text-amber-400" />
                    <span>{lang === 'es' ? 'Joyas de tu Bóveda' : 'Vault Crown Jewels'}</span>
                  </h3>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    {lang === 'es'
                      ? 'Tus cartas de mayor rareza conseguidas · toca cualquiera para abrirla'
                      : 'Your highest-rarity owned hits · tap any card to inspect'}
                  </p>
                </div>
                <button
                  onClick={() => setSubTab('sets')}
                  className="text-[10px] font-black uppercase tracking-wider text-orange-400 hover:text-orange-300 shrink-0 cursor-pointer"
                >
                  {lang === 'es' ? 'Ver rarezas →' : 'See rarities →'}
                </button>
              </div>

              <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
                {crownJewels.map(({ card, qty }) => (
                  <button
                    key={card.id}
                    onClick={() => onSelectCard(card)}
                    className="group relative w-28 sm:w-32 shrink-0 bg-[#121212] rounded-2xl overflow-hidden border border-white/10 hover:border-amber-400/60 transition-all hover:-translate-y-1 shadow-lg text-left cursor-pointer"
                  >
                    <div className="relative aspect-[63/88] w-full overflow-hidden bg-black/50">
                      <img
                        src={getOptimizedCardImageUrl(card.imageUrl)}
                        alt={card.name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => handleCardImageError(e, card)}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span
                        className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md text-[9px] font-black text-white shadow-md font-mono"
                        style={{ backgroundColor: getRarityBarHex(card.rarity) }}
                      >
                        {(card.rarity || '').replace(/\*/g, '★')}
                      </span>
                      {qty > 1 && (
                        <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md text-[9px] font-black bg-black/80 text-amber-300 border border-amber-400/30 font-mono">
                          ×{qty}
                        </span>
                      )}
                    </div>
                    <div className="p-2">
                      <p className="text-[10px] font-bold text-white truncate leading-tight">{card.name}</p>
                      <p className="text-[9px] font-mono text-gray-500 truncate mt-0.5">{card.cardNumber}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Interactive Charts Row: Color Aura Radar + Type Interactive Donut */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Color Radar & Clickable Chips */}
            <div className="bg-[#1E1E1E]/90 border border-white/5 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h3 className="text-xs font-black text-white uppercase italic tracking-wider flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-orange-500" />
                    <span>{lang === 'es' ? 'Radar de Colores' : 'Color Aura Radar'}</span>
                  </h3>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    {lang === 'es' ? 'Toca un color para explorarlo en Buscar' : 'Tap any color to explore it in Search'}
                  </p>
                </div>
                <div className="bg-black/40 p-0.5 rounded-xl border border-white/5 flex text-[10px] font-black uppercase">
                  <button
                    onClick={() => setColorMetric('pct')}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      colorMetric === 'pct' ? 'bg-orange-500 text-white' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    %
                  </button>
                  <button
                    onClick={() => setColorMetric('owned')}
                    className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                      colorMetric === 'owned' ? 'bg-orange-500 text-white' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {lang === 'es' ? 'Cant.' : 'Qty'}
                  </button>
                </div>
              </div>

              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={colorData} outerRadius="74%">
                    <PolarGrid stroke="rgba(255,255,255,0.1)" />
                    <PolarAngleAxis
                      dataKey="label"
                      tick={{ fill: '#D1D5DB', fontSize: 11, fontWeight: 700 }}
                    />
                    <PolarRadiusAxis
                      angle={30}
                      domain={colorMetric === 'pct' ? [0, 100] : [0, 'auto']}
                      tick={false}
                      axisLine={false}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload;
                        return (
                          <div className="bg-[#121212]/95 border border-white/15 rounded-xl px-3 py-2 shadow-2xl text-xs">
                            <p className="font-black text-white uppercase flex items-center gap-1.5">
                              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.hex }} />
                              {d.label}
                            </p>
                            <p className="text-gray-300 font-mono mt-1">
                              {d.owned} / {d.total} ({d.pct}%)
                            </p>
                            <p className="text-[10px] text-orange-400 mt-0.5">
                              {lang === 'es' ? `Faltan ${d.missing}` : `${d.missing} missing`}
                            </p>
                          </div>
                        );
                      }}
                    />
                    <Radar
                      dataKey={colorMetric}
                      stroke="#F97316"
                      strokeWidth={2.5}
                      fill="#F97316"
                      fillOpacity={0.28}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              {/* Clickable Color Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {colorData.map((c) => (
                  <button
                    key={c.key}
                    onClick={() => onExploreFilter({ color: c.key })}
                    className="p-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/5 hover:border-orange-500/30 transition-all text-left group cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="flex items-center gap-1.5 text-[11px] font-black text-white uppercase truncate">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.hex }} />
                        {c.label}
                      </span>
                      <span className="text-[11px] font-black italic text-orange-400">{c.pct}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden mt-1.5">
                      <div className="h-full rounded-full" style={{ width: `${c.pct}%`, backgroundColor: c.hex }} />
                    </div>
                    <p className="text-[9px] font-mono text-gray-500 mt-1 flex justify-between">
                      <span>{c.owned}/{c.total}</span>
                      <span className="opacity-0 group-hover:opacity-100 text-orange-400 transition-opacity">→</span>
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Type Donut & Clickable Legend */}
            <div className="bg-[#1E1E1E]/90 border border-white/5 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col justify-between gap-4">
              <div>
                <h3 className="text-xs font-black text-white uppercase italic tracking-wider flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-cyan-400" />
                  <span>{lang === 'es' ? 'Distribución por Tipo' : 'Distribution by Card Type'}</span>
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  {lang === 'es' ? 'Pasa el cursor o toca cualquier tipo para filtrarlo' : 'Hover or tap any type to filter cards'}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="relative w-52 h-52 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={typeData}
                        dataKey="owned"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        innerRadius={56}
                        outerRadius={84}
                        paddingAngle={3}
                        onMouseEnter={(_, idx) => setActiveTypeIdx(idx)}
                        onMouseLeave={() => setActiveTypeIdx(null)}
                        onClick={(entry: any) => {
                          const typeKey = entry?.payload?.key || entry?.key;
                          if (typeKey) onExploreFilter({ type: typeKey });
                        }}
                        className="cursor-pointer outline-none"
                      >
                        {typeData.map((entry, idx) => (
                          <Cell
                            key={entry.key}
                            fill={entry.color}
                            opacity={activeTypeIdx === null || activeTypeIdx === idx ? 1 : 0.35}
                            stroke="none"
                          />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-4">
                    {highlightedType ? (
                      <>
                        <span className="text-xl font-black text-white italic leading-none">
                          {highlightedType.pct}%
                        </span>
                        <span className="text-[10px] font-black text-cyan-400 uppercase truncate max-w-[96px] mt-1">
                          {highlightedType.label}
                        </span>
                        <span className="text-[9px] font-mono text-gray-400 mt-0.5">
                          {highlightedType.owned}/{highlightedType.total}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-xl font-black text-white italic leading-none">
                          {typeData.length}
                        </span>
                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mt-1">
                          {lang === 'es' ? 'Tipos' : 'Types'}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex-1 w-full space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-1">
                  {typeData.map((tp, idx) => (
                    <button
                      key={tp.key}
                      onMouseEnter={() => setActiveTypeIdx(idx)}
                      onMouseLeave={() => setActiveTypeIdx(null)}
                      onClick={() => onExploreFilter({ type: tp.key })}
                      className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        activeTypeIdx === idx
                          ? 'bg-white/10 border-cyan-400/40'
                          : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.06]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: tp.color }} />
                        <span className="text-xs font-bold text-white truncate">{tp.label}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 font-mono">
                        <span className="text-[10px] text-gray-400">
                          {tp.owned}/{tp.total}
                        </span>
                        <span className="text-[11px] font-black text-cyan-400 w-9 text-right">
                          {tp.pct}%
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Top Characters (with real card portraits!) & Sagas + Dominant Aura */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Top 5 Characters */}
            {characterStats.length > 0 && (
              <div className="bg-[#1E1E1E]/90 border border-white/5 rounded-3xl p-5 sm:p-6 shadow-xl flex flex-col justify-between gap-4">
                <div>
                  <h3 className="text-xs font-black text-white uppercase italic tracking-wider flex items-center gap-2 mb-4">
                    <Star size={14} className="text-amber-400 fill-amber-400" />
                    <span>{lang === 'es' ? 'Top 5 Personajes' : 'Top 5 Characters'}</span>
                  </h3>

                  <div className="space-y-2.5">
                    {characterStats.map((char, i) => {
                      const topCount = characterStats[0].ownedCount || 1;
                      const barW = Math.max(14, Math.round((char.ownedCount / topCount) * 100));
                      return (
                        <button
                          key={char.name}
                          onClick={() => onExploreFilter({ character: char.name })}
                          className="w-full p-2.5 rounded-2xl bg-white/[0.02] hover:bg-white/[0.07] border border-white/5 hover:border-orange-500/30 transition-all flex items-center gap-3 text-left group cursor-pointer"
                        >
                          <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-black/50 border border-white/10 shrink-0">
                            {char.img ? (
                              <img
                                src={getOptimizedCardImageUrl(char.img)}
                                alt={char.name}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  if (char.img && e.currentTarget.src !== char.img) e.currentTarget.src = char.img;
                                }}
                                className="w-full h-full object-cover object-top group-hover:scale-110 transition-transform duration-300"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs font-black text-orange-400">
                                #{i + 1}
                              </div>
                            )}
                            <span className="absolute bottom-0 right-0 bg-black/80 text-[9px] font-black text-amber-400 px-1 rounded-tl-md font-mono">
                              #{i + 1}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-black text-white uppercase truncate group-hover:text-orange-400 transition-colors">
                                {char.name}
                              </span>
                              <span className="text-[10px] font-mono text-gray-400 shrink-0">
                                <strong className="text-white">{char.ownedCount}</strong> {lang === 'es' ? 'copias' : 'copies'} · {char.uniqueCount} u.
                              </span>
                            </div>
                            <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden mt-1.5">
                              <div
                                className="h-full bg-gradient-to-r from-orange-500 to-amber-400 rounded-full transition-all duration-700"
                                style={{ width: `${barW}%` }}
                              />
                            </div>
                          </div>
                          <ChevronRight size={15} className="text-gray-600 group-hover:text-orange-400 shrink-0 transition-colors" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {topCharacterMessage && (
                  <p className="text-[11px] text-gray-400 italic border-t border-white/5 pt-3">
                    "{topCharacterMessage}"
                  </p>
                )}
              </div>
            )}

            {/* Sagas & Dominant Aura */}
            <div className="space-y-4 flex flex-col justify-between">
              {eraStats.length > 0 && (
                <div className="bg-[#1E1E1E]/90 border border-white/5 rounded-3xl p-5 sm:p-6 shadow-xl flex-1">
                  <h3 className="text-xs font-black text-white uppercase italic tracking-wider flex items-center gap-2 mb-4">
                    <Zap size={14} className="text-purple-400" />
                    <span>{lang === 'es' ? 'Sagas Más Recolectadas' : 'Top Collected Sagas'}</span>
                  </h3>
                  <div className="space-y-2.5">
                    {eraStats.map((era) => {
                      const topEra = eraStats[0].ownedCount || 1;
                      const barW = Math.max(14, Math.round((era.ownedCount / topEra) * 100));
                      return (
                        <button
                          key={era.name}
                          onClick={() => onExploreFilter({ era: era.name })}
                          className="w-full p-2.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.07] border border-white/5 hover:border-purple-400/30 transition-all text-left group cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-white truncate group-hover:text-purple-300 transition-colors">
                              {era.name}
                            </span>
                            <span className="font-mono text-[11px] text-purple-300 shrink-0">
                              {era.ownedCount} {lang === 'es' ? 'c.' : 'pcs'}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden mt-1.5">
                            <div
                              className="h-full bg-gradient-to-r from-purple-500 to-pink-400 rounded-full"
                              style={{ width: `${barW}%` }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {favoriteColor && (
                <div className="bg-[#1E1E1E]/90 border border-white/5 rounded-3xl p-5 shadow-xl flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className="w-14 h-14 rounded-2xl flex flex-col items-center justify-center border border-white/15 shrink-0 shadow-lg"
                      style={{ background: `linear-gradient(135deg, ${favoriteColor.hex}55, #121212)` }}
                    >
                      <Zap size={18} className="text-white" />
                      <span className="text-[8px] font-black uppercase text-white mt-0.5">{favoriteColor.pct}%</span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest block">
                        {lang === 'es' ? 'AURA PREDOMINANTE' : 'DOMINANT AURA'}
                      </span>
                      <p className="text-base font-black text-white uppercase italic truncate">
                        {favoriteColor.label}
                      </p>
                      <p className="text-[11px] text-gray-400">
                        {favoriteColor.owned} / {favoriteColor.total} {lang === 'es' ? 'cartas' : 'cards'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => onExploreFilter({ color: favoriteColor.key, onlyMissing: true })}
                    className="px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-orange-500 text-gray-200 hover:text-white border border-white/10 hover:border-orange-400 text-[10px] font-black uppercase tracking-wider shrink-0 transition-all cursor-pointer"
                  >
                    {lang === 'es' ? 'Ver faltantes →' : 'Missing →'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= SUB-VIEW 2: RARITIES & SETS HEATMAP ================= */}
      {subTab === 'sets' && (
        <div className="space-y-5">
          {/* High-Rarity Hits Spotlight + Interactive Rarity Bar Chart */}
          <div className="bg-[#1E1E1E]/90 border border-white/5 rounded-3xl p-5 sm:p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h3 className="text-xs font-black text-white uppercase italic tracking-wider flex items-center gap-2">
                  <Gem size={15} className="text-purple-400" />
                  <span>{lang === 'es' ? 'Completado por Rareza' : 'Completion by Rarity'}</span>
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  {lang === 'es' ? 'Haz clic en cualquier rareza para abrirla en Buscar' : 'Click any rarity to open it in Search'}
                </p>
              </div>
              <div className="bg-black/40 p-0.5 rounded-xl border border-white/5 flex text-[10px] font-black uppercase">
                <button
                  onClick={() => setRarityMetric('pct')}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    rarityMetric === 'pct' ? 'bg-purple-500 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  %
                </button>
                <button
                  onClick={() => setRarityMetric('owned')}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    rarityMetric === 'owned' ? 'bg-purple-500 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {lang === 'es' ? 'Obtenidas' : 'Owned'}
                </button>
              </div>
            </div>

            {/* High-Tier Hits Cards */}
            {highRaritySpotlights.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {highRaritySpotlights.map((r) => (
                  <button
                    key={r.name}
                    onClick={() => onExploreFilter({ rarity: r.name })}
                    className="p-3 rounded-2xl bg-[#141416] hover:bg-white/[0.06] border border-white/5 hover:border-purple-400/40 text-left transition-all group cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="text-[10px] font-black px-1.5 py-0.5 rounded-md text-white font-mono"
                        style={{ backgroundColor: r.hex }}
                      >
                        {r.displayName}
                      </span>
                      <span className="text-xs font-black italic text-white">{r.pct}%</span>
                    </div>
                    <p className="text-[11px] font-mono text-gray-400 mt-2">
                      <strong className="text-white">{r.owned}</strong> / {r.total}
                    </p>
                    <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden mt-1.5">
                      <div className="h-full rounded-full" style={{ width: `${r.pct}%`, backgroundColor: r.hex }} />
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Recharts Interactive BarChart */}
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rarityData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <XAxis
                    dataKey="displayName"
                    tick={{ fill: '#9CA3AF', fontSize: 10, fontWeight: 700 }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={rarityMetric === 'pct' ? [0, 100] : [0, 'auto']}
                    tick={{ fill: '#6B7280', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload;
                      return (
                        <div className="bg-[#121212]/95 border border-white/15 rounded-xl px-3 py-2 shadow-2xl text-xs">
                          <p className="font-black text-white uppercase">{d.displayName}</p>
                          <p className="text-gray-300 font-mono mt-1">
                            {d.owned} / {d.total} ({d.pct}%)
                          </p>
                          <p className="text-[10px] text-purple-400 mt-0.5">
                            {lang === 'es' ? `Faltan ${d.missing} · Clic para abrir` : `${d.missing} missing · Click to open`}
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey={rarityMetric}
                    radius={[8, 8, 0, 0]}
                    onClick={(entry: any) => {
                      const rarityName = entry?.payload?.name || entry?.name;
                      if (rarityName) onExploreFilter({ rarity: rarityName });
                    }}
                    className="cursor-pointer"
                  >
                    {rarityData.map((entry) => (
                      <Cell key={entry.name} fill={entry.hex} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Interactive Sets Heatmap Matrix */}
          <div className="bg-[#1E1E1E]/90 border border-white/5 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-black text-white uppercase italic tracking-wider flex items-center gap-2">
                  <Layers size={15} className="text-orange-400" />
                  <span>{lang === 'es' ? 'Mapa Visual de Sets' : 'Visual Sets Heatmap'}</span>
                  <span className="text-[10px] font-mono bg-white/5 px-2 py-0.5 rounded-md text-gray-300 not-italic">
                    {filteredSortedSets.length}
                  </span>
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  {lang === 'es'
                    ? 'Toca cualquier set para abrirlo en Colección o salta directo a sus faltantes'
                    : 'Tap any set to open it in Collection or jump straight to missing cards'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:flex-initial">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="text"
                    value={setFilterQuery}
                    onChange={(e) => setSetFilterQuery(e.target.value)}
                    placeholder={lang === 'es' ? 'Buscar set...' : 'Search set...'}
                    className="w-full sm:w-44 bg-[#121212] border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-orange-500/50"
                  />
                </div>
                <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/5 overflow-x-auto no-scrollbar">
                  {([
                    { id: 'closest', label: lang === 'es' ? 'Cerca' : 'Closest' },
                    { id: 'highest', label: lang === 'es' ? 'Mayor %' : 'Top %' },
                    { id: 'completed', label: '100%' },
                    { id: 'pending', label: '0%' },
                  ] as const).map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setSetSortMode(m.id)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase whitespace-nowrap transition-colors cursor-pointer ${
                        setSortMode === m.id ? 'bg-orange-500 text-white' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredSortedSets.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                {filteredSortedSets.map((s) => {
                  const statusClass =
                    s.pct === 100
                      ? 'border-emerald-500/50 bg-emerald-950/25 hover:border-emerald-400'
                      : s.pct >= 50
                      ? 'border-orange-500/40 bg-orange-950/20 hover:border-orange-400'
                      : s.pct > 0
                      ? 'border-amber-500/25 bg-amber-950/10 hover:border-amber-400/60'
                      : 'border-white/5 bg-[#141416] hover:border-white/20';

                  const barColor =
                    s.pct === 100
                      ? 'bg-emerald-400'
                      : s.pct >= 50
                      ? 'bg-orange-500'
                      : s.pct > 0
                      ? 'bg-amber-400'
                      : 'bg-zinc-700';

                  return (
                    <div
                      key={s.id}
                      onClick={() => onOpenSet(s.id, false)}
                      className={`relative rounded-2xl border p-3 overflow-hidden cursor-pointer transition-all hover:-translate-y-0.5 flex flex-col justify-between gap-2.5 group ${statusClass}`}
                    >
                      {s.bgImage && (
                        <img
                          src={getOptimizedCardImageUrl(s.bgImage)}
                          alt=""
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover opacity-[0.12] group-hover:opacity-20 transition-opacity pointer-events-none"
                        />
                      )}
                      <div className="relative z-10 flex items-start justify-between gap-1.5">
                        <div className="min-w-0">
                          <span className="text-[9px] font-mono text-gray-400 uppercase block leading-none">
                            {s.id}
                          </span>
                          <p className="text-xs font-black text-white leading-tight line-clamp-2 mt-1 group-hover:text-orange-300 transition-colors">
                            {s.label}
                          </p>
                        </div>
                        <span
                          className={`text-xs font-black italic shrink-0 ${
                            s.pct === 100
                              ? 'text-emerald-400'
                              : s.pct >= 50
                              ? 'text-orange-400'
                              : s.pct > 0
                              ? 'text-amber-300'
                              : 'text-gray-500'
                          }`}
                        >
                          {s.pct}%
                        </span>
                      </div>

                      <div className="relative z-10 space-y-1.5">
                        <div className="w-full h-1.5 bg-black/50 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${s.pct}%` }} />
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono">
                          <span className="text-gray-400">
                            {s.owned}/{s.total}
                          </span>
                          {s.missing > 0 ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenSet(s.id, true);
                              }}
                              className="text-[9px] font-sans font-black uppercase px-1.5 py-0.5 rounded bg-black/50 hover:bg-orange-500 text-orange-400 hover:text-white border border-orange-500/30 transition-colors cursor-pointer"
                            >
                              {lang === 'es' ? `-${s.missing}` : `-${s.missing}`}
                            </button>
                          ) : (
                            <span className="text-[9px] font-sans font-black uppercase text-emerald-400">
                              ✓ 100%
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-10 text-xs text-gray-500">
                {lang === 'es' ? 'No hay sets que coincidan con este filtro.' : 'No sets match this filter.'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= SUB-VIEW 3: RANKS & ACHIEVEMENTS ================= */}
      {subTab === 'ranks' && (
        <div className="space-y-5">
          {/* Interactive Achievements Overview */}
          <div className="bg-[#1E1E1E]/90 border border-white/5 rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
            <div className="flex items-center justify-between gap-2 mb-5">
              <div>
                <h3 className="text-xs font-black text-white uppercase italic tracking-wider flex items-center gap-2">
                  <Award size={15} className="text-purple-400" />
                  <span>{lang === 'es' ? 'Progreso de Logros' : 'Achievements Progress'}</span>
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  {lang === 'es' ? 'Visibles y secretos desbloqueados en este formato' : 'Visible and hidden medals unlocked in this format'}
                </p>
              </div>
              <button
                onClick={onOpenAchievements}
                className="px-3.5 py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500 text-purple-300 hover:text-white border border-purple-500/30 text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
              >
                {lang === 'es' ? 'Abrir Logros →' : 'Open Medals →'}
              </button>
            </div>

            <div className="flex flex-col md:flex-row items-center justify-around gap-6">
              <div className="relative w-44 h-44 shrink-0">
                <DonutChart
                  data={achievementDonutData}
                  size={176}
                  innerRadius={54}
                  outerRadius={74}
                  paddingAngle={4}
                  cornerRadius={6}
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <Trophy size={18} className="text-orange-400 mb-0.5" />
                  <span className="text-2xl font-black text-white italic leading-none">
                    {achievementStats.unlockedTotal}
                  </span>
                  <span className="text-[9px] font-bold text-gray-500 uppercase mt-0.5">
                    / {achievementStats.total}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-md">
                <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-4">
                  <span className="text-[10px] font-black text-orange-400 uppercase tracking-wider">
                    {lang === 'es' ? 'Logros Visibles' : 'Visible Achievements'}
                  </span>
                  <p className="text-2xl font-black text-white italic mt-1">
                    {achievementStats.visibleUnlocked}
                    <span className="text-xs text-gray-500 font-bold not-italic"> / {achievementStats.visibleTotal}</span>
                  </p>
                  <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden mt-2">
                    <div
                      className="h-full bg-orange-500 rounded-full"
                      style={{
                        width: `${achievementStats.visibleTotal > 0 ? Math.round((achievementStats.visibleUnlocked / achievementStats.visibleTotal) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-4">
                  <span className="text-[10px] font-black text-purple-400 uppercase tracking-wider flex items-center gap-1.5">
                    <span>{lang === 'es' ? 'Logros Secretos' : 'Hidden Achievements'}</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
                  </span>
                  <p className="text-2xl font-black text-white italic mt-1">
                    {achievementStats.hiddenUnlocked}
                    <span className="text-xs text-gray-500 font-bold not-italic"> / {achievementStats.hiddenTotal}</span>
                  </p>
                  <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden mt-2">
                    <div
                      className="h-full bg-purple-500 rounded-full"
                      style={{
                        width: `${achievementStats.hiddenTotal > 0 ? Math.round((achievementStats.hiddenUnlocked / achievementStats.hiddenTotal) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 30 Dragon Ball Tiers Ladder */}
          <div className="bg-[#1E1E1E]/90 border border-white/5 rounded-3xl p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h3 className="text-xs font-black text-white uppercase italic tracking-wider flex items-center gap-2">
                  <Crown size={15} className="text-yellow-400" />
                  <span>{lang === 'es' ? 'Camino de los 30 Rangos' : '30-Tier Power Ladder'}</span>
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  {lang === 'es'
                    ? `Actualmente en Tier ${tierInfo.current.index}/30 (${globalStats.pct.toFixed(2)}% global)`
                    : `Currently at Tier ${tierInfo.current.index}/30 (${globalStats.pct.toFixed(2)}% global)`}
                </p>
              </div>
              <span className={`text-[10px] font-black uppercase px-3 py-1 rounded-full border ${tierInfo.themeStyle.accentColor}`}>
                {tierInfo.title}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {TIER_LADDER.map((tier) => {
                const isCurrent = tier.index === tierInfo.current.index;
                const isUnlocked = tier.index < tierInfo.current.index || (tier.index === 30 && globalStats.pct >= 100);
                const tStyle = THEME_STYLES[tier.theme];

                return (
                  <div
                    key={tier.index}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition-all ${
                      isCurrent
                        ? `${tStyle.borderColor} bg-gradient-to-r ${tStyle.bg} ring-1 ring-orange-400/40 shadow-lg`
                        : isUnlocked
                        ? 'border-emerald-500/20 bg-emerald-500/[0.04]'
                        : 'border-white/5 bg-[#141416] opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center text-[11px] font-black font-mono shrink-0 border ${
                          isCurrent
                            ? tStyle.accentColor
                            : isUnlocked
                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                            : 'bg-white/5 text-gray-500 border-white/5'
                        }`}
                      >
                        {isUnlocked && !isCurrent ? <CheckCircle2 size={14} /> : isCurrent ? tier.index : <Lock size={12} />}
                      </div>
                      <div className="min-w-0">
                        <p className={`text-xs font-black truncate ${isCurrent ? 'text-white' : isUnlocked ? 'text-gray-200' : 'text-gray-400'}`}>
                          {lang === 'es' ? tier.nameES : tier.nameEN}
                        </p>
                        <p className="text-[10px] font-mono text-gray-500">
                          {tier.index === 30 ? '100%' : `≥ ${tier.minPct}%`} · {'★'.repeat(tier.stars)}
                        </p>
                      </div>
                    </div>
                    {isCurrent && (
                      <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-md bg-orange-500 text-white shrink-0">
                        {lang === 'es' ? 'ACTUAL' : 'NOW'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= 3D INTERACTIVE POWER CARD MODAL ================= */}
      <AnimatePresence>
        {showShareCardModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowShareCardModal(false)}
              className="fixed inset-0 bg-black/85 backdrop-blur-md z-[200]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 18 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[94%] max-w-2xl bg-[#141211] rounded-3xl p-5 sm:p-6 z-[210] border border-white/10 shadow-2xl overflow-y-auto max-h-[90vh] custom-scrollbar"
            >
              <div className="flex justify-between items-center mb-5">
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-orange-400 to-amber-500 italic uppercase tracking-tight">
                    {lang === 'es' ? 'TARJETA DE PODER HOLOGRÁFICA' : 'HOLOGRAPHIC POWER CARD'}
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    {lang === 'es' ? 'Inclina la tarjeta, personaliza tu título y descárgala en PNG' : 'Tilt the card, customize your title, and download as PNG'}
                  </p>
                </div>
                <button
                  onClick={() => setShowShareCardModal(false)}
                  className="text-gray-400 hover:text-white p-2 rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex flex-col md:flex-row gap-6 items-center">
                {/* 3D Tilt Collectible Card */}
                <div style={{ perspective: '1000px' }} className="shrink-0">
                  <div
                    ref={cardTiltRef}
                    onPointerMove={handleTiltMove}
                    onPointerLeave={resetTilt}
                    style={{
                      transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                      transition: tilt.rx === 0 && tilt.ry === 0 ? 'transform 0.45s ease-out' : 'transform 0.08s linear',
                    }}
                    className={`relative w-[290px] h-[425px] bg-gradient-to-b ${activeDragonAura !== 'none' ? DRAGON_AURA_STYLES[activeDragonAura].bgGradient : tierInfo.themeStyle.bg} rounded-[1.8rem] border-4 ${activeDragonAura !== 'none' ? DRAGON_AURA_STYLES[activeDragonAura].ringClass : `${tierInfo.themeStyle.borderColor} ${tierInfo.themeStyle.glow}`} p-4 shadow-2xl flex flex-col justify-between overflow-hidden select-none`}
                  >
                    {/* Dynamic Holographic Foil Sheen */}
                    <div
                      className="absolute inset-0 pointer-events-none z-20 transition-opacity duration-200"
                      style={{
                        background: `radial-gradient(circle at ${tilt.mx}% ${tilt.my}%, rgba(255,255,255,0.22), rgba(249,115,22,0.08) 30%, transparent 65%)`,
                      }}
                    />

                    {/* Card Header */}
                    <div className="flex justify-between items-center z-10 border-b border-white/10 pb-1.5">
                      <span className="text-[8px] font-black text-gray-400 tracking-widest uppercase flex items-center gap-1">
                        <Trophy size={10} className="text-orange-400" /> DBS Tracker
                      </span>
                      <span className="text-[8px] font-black text-white bg-white/10 px-2 py-0.5 rounded-md uppercase">
                        {gameType === 'fusion' ? 'Fusion World' : 'Masters'}
                      </span>
                    </div>

                    {/* Avatar & Stars */}
                    <div className="flex flex-col items-center py-1 relative z-10">
                      <div
                        className="absolute w-28 h-28 rounded-full blur-2xl opacity-45 pointer-events-none"
                        style={{ backgroundColor: tierInfo.themeStyle.auraColor }}
                      />
                      <div className={`p-1 rounded-full border-2 ${tierInfo.themeStyle.borderColor} bg-black/50 relative z-10`}>
                        <div className="w-20 h-20 rounded-full overflow-hidden bg-[#121110] flex items-center justify-center">
                          {userPhotoUrl ? (
                            <img
                              src={userPhotoUrl}
                              alt="Avatar"
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <span className="font-black text-2xl text-amber-400 italic">
                              {(userDisplayName || 'Z')[0].toUpperCase()}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-1 mt-2 bg-black/60 px-2.5 py-0.5 rounded-full border border-white/10 relative z-10">
                        {Array.from({ length: tierInfo.current.stars }).map((_, idx) => (
                          <Star key={idx} size={9} className="fill-yellow-400 text-yellow-400" />
                        ))}
                      </div>
                    </div>

                    {/* Nameplate */}
                    <div className="text-center z-10 px-2">
                      <p className="text-[8px] font-black text-orange-400 uppercase tracking-widest truncate">
                        {customTitle.trim() || tierInfo.title}
                      </p>
                      <h4 className="text-base font-black text-white italic uppercase truncate">
                        {userDisplayName || (lang === 'es' ? 'GUERRERO Z' : 'Z FIGHTER')}
                      </h4>
                    </div>

                    {/* Combat Power */}
                    <div className="z-10 bg-black/55 border border-white/10 rounded-2xl p-2.5 text-center">
                      <span className="text-[7px] font-black text-gray-400 uppercase tracking-widest block">
                        {lang === 'es' ? 'NIVEL DE PODER DE COMBATE' : 'COMBAT POWER LEVEL'}
                      </span>
                      <p className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-orange-400 to-amber-500 italic">
                        {globalStats.score.toLocaleString()} <span className="text-[10px] text-gray-400 not-italic">PTS</span>
                      </p>
                      <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full border inline-block mt-0.5 ${tierInfo.themeStyle.accentColor}`}>
                        Tier {tierInfo.current.index} · {globalStats.pct.toFixed(1)}%
                      </span>
                    </div>

                    {/* Compact Stats Grid */}
                    <div className="z-10 grid grid-cols-2 gap-1.5 bg-black/60 p-2.5 rounded-2xl border border-white/10 text-[9px] font-mono">
                      <div>
                        <span className="text-[7px] font-sans font-bold text-gray-500 uppercase block">{lang === 'es' ? 'COPIAS' : 'COPIES'}</span>
                        <span className="text-white font-bold">{globalStats.totalCopies.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-[7px] font-sans font-bold text-gray-500 uppercase block">{lang === 'es' ? 'SETS 100%' : 'SETS 100%'}</span>
                        <span className="text-white font-bold">{completedSetsCount}/{allSetsProgress.length}</span>
                      </div>
                      <div>
                        <span className="text-[7px] font-sans font-bold text-gray-500 uppercase block">{lang === 'es' ? 'GUARDIÁN' : 'GUARDIAN'}</span>
                        <span className="text-white font-bold truncate block">{characterStats[0]?.name || '-'}</span>
                      </div>
                      <div>
                        <span className="text-[7px] font-sans font-bold text-gray-500 uppercase block">{lang === 'es' ? 'LOGROS' : 'MEDALS'}</span>
                        <span className="text-white font-bold">{achievementStats.unlockedTotal}/{achievementStats.total}</span>
                      </div>
                    </div>

                    <div className="flex justify-between items-center z-10 text-[7px] font-black text-gray-500 uppercase pt-1 border-t border-white/5">
                      <span>{collectionGoal === 'player' ? 'PLAYER MODE' : 'COLLECTOR MODE'}</span>
                      <span className="text-orange-400">DBSTRACKER.COM</span>
                    </div>
                  </div>
                </div>

                {/* Controls & Export Buttons */}
                <div className="flex-1 w-full space-y-4">
                  <div>
                    <label className="text-[10px] text-gray-400 font-black uppercase tracking-wider block mb-1.5">
                      {lang === 'es' ? 'Personalizar Rango / Título' : 'Customize Rank / Title'}
                    </label>
                    <input
                      type="text"
                      maxLength={28}
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      placeholder={tierInfo.title}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-orange-500 font-semibold"
                    />
                  </div>

                  <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-3.5 text-[11px] text-gray-400 leading-relaxed">
                    {lang === 'es'
                      ? 'Mueve el ratón o el dedo sobre la tarjeta para ver el efecto holográfico 3D. Cuando te guste, descárgala en PNG de alta resolución o compártela directamente.'
                      : 'Move your pointer or finger across the card for the 3D holographic sheen. Download it as a high-res PNG or share it directly.'}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <button
                      disabled={isExportingPowerCard}
                      onClick={handleDownloadPowerCard}
                      className="py-3 px-4 bg-orange-500 hover:bg-orange-400 disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-orange-500/20 flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
                    >
                      {isExportingPowerCard ? <RefreshCw size={15} className="animate-spin" /> : <Download size={15} />}
                      <span>{lang === 'es' ? 'Descargar PNG' : 'Download PNG'}</span>
                    </button>
                    <button
                      disabled={isExportingPowerCard}
                      onClick={handleSharePowerCard}
                      className="py-3 px-4 bg-white/5 hover:bg-white/10 disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider rounded-2xl border border-white/10 flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
                    >
                      {isExportingPowerCard ? <RefreshCw size={15} className="animate-spin" /> : <Share2 size={15} className="text-orange-400" />}
                      <span>{lang === 'es' ? 'Compartir' : 'Share'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
