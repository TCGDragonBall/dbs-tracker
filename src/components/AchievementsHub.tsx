import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronLeft,
  Trophy,
  Sparkles,
  Crown,
  Star,
  Lock,
  CheckCircle2,
  Search,
  Pin,
  PinOff,
  Zap,
  Flame,
  Eye,
  Shield,
  Award,
  Layers,
  X,
  ListTodo,
  ExternalLink,
  Compass,
  Wand2,
  Check,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { getOptimizedCardImageUrl, handleCardImageError } from '../utils/imageOptimizer';
import {
  DRAGON_ARTWORKS,
  DRAGON_AURA_STYLES,
  MEDAL_RARITY_META,
  type MedalRarity,
  type DragonId,
  type DragonWishId,
  type DragonAuraId,
  type DragonPrefs,
} from '../config/dragonPrefs';

export interface HubAchievementDef {
  id: string;
  title: Record<'es' | 'en', string>;
  description: Record<'es' | 'en', string>;
  icon: string;
  type: 'unique' | 'tiered';
  category: string;
  subCategory?: string;
  hidden?: boolean;
  rarity?: MedalRarity;
  hint?: Record<'es' | 'en', string>;
  radarHint?: Record<'es' | 'en', string>;
  rewardTitle?: Record<'es' | 'en', string>;
  requiredCardIds?: string[];
  setId?: string;
  tiers?: { goal: number; title: Record<'es' | 'en', string> }[];
  check: (cards: any[], inventory: any[], inventoryMap: Map<string, number>) => {
    earned: boolean;
    progress?: number;
    tier?: number;
  };
}

export interface AchievementsHubProps {
  cards: any[];
  inventory: { cardId: string; quantity: number }[];
  achievementsList: HubAchievementDef[];
  userAchievements: { achievementId: string; currentTier?: number; unlockedAt?: any }[];
  lang: 'es' | 'en';
  gameType: 'masters' | 'fusion';
  collectionGoal: 'collector' | 'player';
  groups: any[];
  cachedCategoryCards: {
    catMap: Map<string, any[]>;
    subMap: Map<string, any[]>;
    setMap: Map<string, any[]>;
  };
  setBgMap: Record<string, string>;
  dragonPrefs: DragonPrefs;
  onUpdateDragonPrefs: (next: DragonPrefs) => void;
  onBack: () => void;
  backLabel?: string;
  onOpenSet: (setId: string, onlyMissing?: boolean) => void;
  onSelectCard: (card: any) => void;
  onSendCardsToWants: (cardIds: string[], suggestedName: string) => void;
}

interface DragonBallGoal {
  star: number;
  titleES: string;
  titleEN: string;
  current: number;
  target: number;
  done: boolean;
}

interface DragonConfig {
  id: DragonId;
  name: string;
  realmES: string;
  realmEN: string;
  wishAllowance: number;
  apReward: number;
  accentText: string;
  accentBg: string;
  borderGlow: string;
  summonGradient: string;
  quoteES: string;
  quoteEN: string;
  balls: DragonBallGoal[];
}

const getRarityFromDef = (def: HubAchievementDef, tier?: number): MedalRarity => {
  if (def.rarity) {
    if (def.setId && def.type === 'tiered') {
      if (tier === 3) return 'platinum';
      if (tier === 2) return 'gold';
      if (tier === 1) return 'silver';
      return 'bronze';
    }
    return def.rarity;
  }
  if (def.hidden) return 'gold';
  if (def.type === 'tiered') return 'silver';
  return 'bronze';
};

const renderMedalIcon = (icon: string, size = 22) => {
  if (icon && (icon.startsWith('/') || icon.startsWith('http'))) {
    return (
      <img
        src={getOptimizedCardImageUrl(icon)}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={(e) => {
          const el = e.currentTarget;
          if (el.src !== icon) el.src = icon;
        }}
        className="w-full h-full object-cover"
      />
    );
  }
  switch (icon) {
    case 'Crown':
      return <Crown size={size} />;
    case 'Star':
      return <Star size={size} />;
    case 'Zap':
      return <Zap size={size} />;
    case 'Flame':
      return <Flame size={size} />;
    case 'Sparkles':
      return <Sparkles size={size} />;
    case 'Shield':
      return <Shield size={size} />;
    case 'Layers':
    case 'Library':
      return <Layers size={size} />;
    case 'Award':
      return <Award size={size} />;
    default:
      return <Trophy size={size} />;
  }
};

const DragonBallOrb: React.FC<{
  star: number;
  lit: boolean;
  selected: boolean;
  dragonId: DragonId;
  onClick: () => void;
}> = ({ star, lit, selected, dragonId, onClick }) => {
  const starPositions: Record<number, [number, number][]> = {
    1: [[50, 50]],
    2: [[36, 44], [64, 56]],
    3: [[50, 32], [35, 62], [65, 62]],
    4: [[36, 36], [64, 36], [36, 64], [64, 64]],
    5: [[50, 28], [30, 46], [70, 46], [38, 68], [62, 68]],
    6: [[34, 32], [66, 32], [30, 52], [70, 52], [38, 70], [62, 70]],
    7: [[50, 50], [50, 26], [30, 38], [70, 38], [30, 62], [70, 62], [50, 74]],
  };

  const orbBg = !lit
    ? 'radial-gradient(circle at 32% 28%, rgba(255,255,255,0.12), rgba(38,38,42,0.85) 55%, rgba(18,18,20,0.95))'
    : dragonId === 'super-shenron'
    ? 'radial-gradient(circle at 30% 26%, #FEF08A, #F59E0B 48%, #B45309 85%, #451A03)'
    : dragonId === 'porunga'
    ? 'radial-gradient(circle at 30% 26%, #FDE68A, #FB923C 45%, #EA580C 85%, #7C2D12)'
    : 'radial-gradient(circle at 30% 26%, #FEF9C3, #F97316 48%, #C2410C 85%, #7C2D12)';

  return (
    <button
      onClick={onClick}
      className={`relative w-11 h-11 sm:w-13 sm:h-13 rounded-full transition-all duration-300 cursor-pointer flex items-center justify-center shrink-0 ${
        lit
          ? 'shadow-[0_0_20px_rgba(249,115,22,0.55)] hover:scale-110'
          : 'opacity-55 hover:opacity-85 hover:scale-105'
      } ${selected ? 'ring-2 ring-white scale-110' : 'ring-1 ring-white/15'}`}
      style={{ background: orbBg }}
      title={`${star}★`}
    >
      {/* Gloss reflection */}
      <span className="absolute top-1.5 left-2 w-3 h-1.5 rounded-full bg-white/45 blur-[0.5px] -rotate-25 pointer-events-none" />
      <svg viewBox="0 0 100 100" className="w-full h-full">
        {(starPositions[star] || starPositions[1]).map(([cx, cy], idx) => (
          <text
            key={idx}
            x={cx}
            y={cy + 5}
            textAnchor="middle"
            fontSize={star >= 6 ? '16' : '19'}
            fill={lit ? '#DC2626' : '#52525B'}
            fontWeight="900"
          >
            ★
          </text>
        ))}
      </svg>
    </button>
  );
};

const DragonPortrait: React.FC<{
  dragonId: DragonId;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  animated?: boolean;
}> = ({ dragonId, size = 'md', animated = false }) => {
  const art = DRAGON_ARTWORKS[dragonId];
  const dims =
    size === 'xs'
      ? 'w-6 h-6'
      : size === 'sm'
      ? 'w-12 h-12'
      : size === 'lg'
      ? 'w-44 h-44 sm:w-52 sm:h-52'
      : 'w-14 h-14 sm:w-16 sm:h-16';

  return (
    <div className={`relative ${dims} rounded-full shrink-0 flex items-center justify-center`}>
      {/* Unique animated outer halo per dragon */}
      {animated && (
        <>
          <motion.div
            animate={{ scale: [0.96, 1.12, 0.96], opacity: [0.55, 0.85, 0.55] }}
            transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut' }}
            className="absolute -inset-3 rounded-full blur-2xl pointer-events-none"
            style={{ backgroundColor: art.glowColor }}
          />
          {dragonId === 'super-shenron' && (
            <>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 9, ease: 'linear' }}
                className="absolute -inset-2 rounded-full border-2 border-dashed border-amber-300/80 pointer-events-none"
              />
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ repeat: Infinity, duration: 14, ease: 'linear' }}
                className="absolute -inset-4 rounded-full border border-dotted border-fuchsia-400/60 pointer-events-none"
              />
            </>
          )}
          {dragonId === 'porunga' && (
            <>
              <motion.div
                animate={{ scale: [1, 1.16, 1], opacity: [0.75, 0.2, 0.75] }}
                transition={{ repeat: Infinity, duration: 2.0, ease: 'easeInOut' }}
                className="absolute -inset-2 rounded-full border-2 border-teal-300/70 pointer-events-none"
              />
              <motion.div
                animate={{ scale: [1.04, 1.24, 1.04], opacity: [0.45, 0.08, 0.45] }}
                transition={{ repeat: Infinity, duration: 2.6, ease: 'easeInOut', delay: 0.4 }}
                className="absolute -inset-3 rounded-full border border-emerald-400/50 pointer-events-none"
              />
            </>
          )}
          {dragonId === 'shenron' && (
            <>
              <motion.div
                animate={{ scale: [1, 1.12, 1], opacity: [0.85, 0.3, 0.85] }}
                transition={{ repeat: Infinity, duration: 1.7, ease: 'easeInOut' }}
                className="absolute -inset-1.5 rounded-full border-2 border-emerald-400/80 pointer-events-none"
              />
              <motion.div
                animate={{ rotate: 360, opacity: [0.4, 0.8, 0.4] }}
                transition={{ repeat: Infinity, duration: 6, ease: 'linear' }}
                className="absolute -inset-3 rounded-full border border-dashed border-amber-300/60 pointer-events-none"
              />
            </>
          )}
        </>
      )}

      {/* Metallic gradient ring */}
      <div
        className={`relative w-full h-full rounded-full p-[2.5px] bg-gradient-to-tr ${art.ringGradient} shadow-lg`}
        style={{ boxShadow: size === 'xs' ? undefined : `0 0 24px ${art.glowColor}` }}
      >
        <div className={`w-full h-full rounded-full overflow-hidden bg-gradient-to-b ${art.backdropGradient} relative`}>
          <img
            src={art.imageUrl}
            alt={art.badgeText}
            loading="eager"
            decoding="sync"
            onError={(e) => {
              const el = e.currentTarget;
              if (el.dataset.fb !== '1') {
                el.dataset.fb = '1';
                el.src = art.fallbackUrl;
              }
            }}
            style={{ objectPosition: art.objectPos }}
            className="w-full h-full object-cover scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent pointer-events-none" />
        </div>
      </div>
    </div>
  );
};

export const AchievementsHub: React.FC<AchievementsHubProps> = ({
  cards,
  inventory,
  achievementsList,
  userAchievements,
  lang,
  gameType,
  collectionGoal,
  groups,
  cachedCategoryCards,
  setBgMap,
  dragonPrefs,
  onUpdateDragonPrefs,
  onBack,
  backLabel,
  onOpenSet,
  onSelectCard,
  onSendCardsToWants,
}) => {
  const [activeFilter, setActiveFilter] = useState<'all' | 'milestones' | 'sets' | 'secrets' | 'unlocked'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDragon, setSelectedDragon] = useState<DragonId>('shenron');
  const [selectedBallStar, setSelectedBallStar] = useState<number>(1);
  const [selectedAch, setSelectedAch] = useState<HubAchievementDef | null>(null);
  const [summonModalDragon, setSummonModalDragon] = useState<DragonId | null>(null);
  const [summonStage, setSummonStage] = useState<'flash' | 'wish'>('flash');
  const [summonPhase, setSummonPhase] = useState<'orbs' | 'emerge' | 'ready'>('orbs');
  const [showTitlesModal, setShowTitlesModal] = useState(false);
  const summonTimersRef = useRef<number[]>([]);

  // Preload all 3 local dragon portraits immediately on mount for zero-latency summon rendering
  useEffect(() => {
    (Object.values(DRAGON_ARTWORKS) as { imageUrl: string }[]).forEach((art) => {
      const img = new Image();
      img.src = art.imageUrl;
    });
    return () => {
      summonTimersRef.current.forEach((id) => window.clearTimeout(id));
      summonTimersRef.current = [];
    };
  }, []);

  // Fast lookup maps
  const { exactInventoryMap, cardByIdMap, userAchMap } = useMemo(() => {
    const invMap = new Map<string, number>();
    for (let i = 0; i < inventory.length; i++) {
      if (inventory[i].quantity > 0) invMap.set(inventory[i].cardId, inventory[i].quantity);
    }
    const cMap = new Map<string, any>();
    for (let i = 0; i < cards.length; i++) {
      cMap.set(cards[i].id, cards[i]);
    }
    const uMap = new Map<string, { achievementId: string; currentTier?: number; unlockedAt?: any }>();
    for (let i = 0; i < userAchievements.length; i++) {
      uMap.set(userAchievements[i].achievementId, userAchievements[i]);
    }
    return { exactInventoryMap: invMap, cardByIdMap: cMap, userAchMap: uMap };
  }, [inventory, cards, userAchievements]);

  // Evaluate every achievement once cleanly
  const evaluatedAchievements = useMemo(() => {
    return achievementsList.map((def) => {
      const checkRes = def.check(cards, inventory, exactInventoryMap);
      const userAch = userAchMap.get(def.id);
      const earned = Boolean(checkRes.earned || userAch);
      const progress = Math.max(0, Math.min(100, Math.round(checkRes.progress ?? (earned ? 100 : 0))));
      const tier = checkRes.tier ?? userAch?.currentTier;
      const rarity = getRarityFromDef(def, tier);
      const ap = MEDAL_RARITY_META[rarity].ap;
      return { def, earned, progress, tier, rarity, ap, userAch };
    });
  }, [achievementsList, cards, inventory, exactInventoryMap, userAchMap]);

  // Dragon Balls metrics (computed in single O(N) pass)
  const dragonMetrics = useMemo(() => {
    let uniqueOwned = 0;
    let totalCopies = 0;
    let highHits = 0;
    let divineHits = 0;
    let leadersOwned = 0;
    let havesCount = 0;
    let powerScore = 0;
    const colorCounts = new Map<string, number>();

    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      const qty = exactInventoryMap.get(c.id) || 0;
      if (qty <= 0) continue;
      uniqueOwned++;
      totalCopies += qty;
      const r = (c.rarity || '').toUpperCase();
      if (r === 'SCR' || r.startsWith('SCR') || r === 'SPR' || r === 'GDR' || r === 'AGDR' || r.includes('*') || r.includes('★')) {
        highHits++;
      }
      if (r === 'GDR' || r === 'AGDR' || r.includes('★★') || r.includes('**')) {
        divineHits++;
      }
      if ((c.type || '').toLowerCase().includes('leader')) leadersOwned++;
      if (c.color) colorCounts.set(c.color, (colorCounts.get(c.color) || 0) + 1);
      const target = collectionGoal === 'player' && !((c.type || '').toLowerCase().includes('leader') || ['SCR', 'GDR', 'AGDR'].includes(r)) ? 4 : 1;
      if (qty > target) havesCount++;

      let mult = 10;
      if (r === 'R') mult = 30;
      else if (['SR', 'PR', 'RLR'].includes(r)) mult = 100;
      else if (['SPR', 'LEADER RARE', 'L'].includes(r) || r.includes('*') || r.includes('★')) mult = 250;
      else if (r.startsWith('SCR')) mult = 750;
      else if (r === 'GDR') mult = 2500;
      else if (r === 'AGDR') mult = 5000;
      powerScore += qty * mult;
    }

    const colorsWith5 = ['Red', 'Blue', 'Green', 'Yellow', 'Black'].filter((col) => (colorCounts.get(col) || 0) >= 5).length;
    const colorsWith25 = ['Red', 'Blue', 'Green', 'Yellow', 'Black'].filter((col) => (colorCounts.get(col) || 0) >= 25).length;

    let completedSets100 = 0;
    let setsOver50 = 0;
    const checkedSets = new Set<string>();
    const walkSets = (items: any[]) => {
      for (const item of items) {
        if (item.locked) continue;
        if (item.subItems?.length) {
          walkSets(item.subItems);
        } else if (item.id && !checkedSets.has(item.id)) {
          checkedSets.add(item.id);
          const sc = cachedCategoryCards.setMap.get(item.id + '_sub') || cachedCategoryCards.setMap.get(item.id) || [];
          if (sc.length < 5) continue;
          let ownedInSet = 0;
          for (let k = 0; k < sc.length; k++) {
            if ((exactInventoryMap.get(sc[k].id) || 0) > 0) ownedInSet++;
          }
          const pct = (ownedInSet / sc.length) * 100;
          if (pct >= 100) completedSets100++;
          if (pct >= 50) setsOver50++;
        }
      }
    };
    for (const g of groups) {
      if (g.category === 'Sellado') continue;
      if (g.items) walkSets(g.items);
    }

    const secretsUnlocked = evaluatedAchievements.filter((e) => e.def.hidden && e.earned).length;
    const globalPct = cards.length > 0 ? (uniqueOwned / cards.length) * 100 : 0;

    return {
      uniqueOwned,
      totalCopies,
      highHits,
      divineHits,
      leadersOwned,
      havesCount,
      powerScore,
      colorsWith5,
      colorsWith25,
      completedSets100,
      setsOver50,
      secretsUnlocked,
      globalPct,
    };
  }, [cards, exactInventoryMap, collectionGoal, groups, cachedCategoryCards.setMap, evaluatedAchievements]);

  // Build the 3 Dragons (Shenron -> Porunga -> Super Shenron)
  const dragons: DragonConfig[] = useMemo(() => {
    const m = dragonMetrics;
    const isFW = gameType === 'fusion';
    return [
      {
        id: 'shenron',
        name: 'Shenron',
        realmES: 'Tierra · 1 Deseo',
        realmEN: 'Earth · 1 Wish',
        wishAllowance: 1,
        apReward: 250,
        accentText: 'text-emerald-400',
        accentBg: 'bg-emerald-500/15 border-emerald-500/35',
        borderGlow: 'border-emerald-500/35 shadow-[0_0_28px_rgba(16,185,129,0.12)]',
        summonGradient: 'from-emerald-950 via-[#052414] to-black',
        quoteES: '«Has reunido las 7 Bolas de Dragón... Dime cuál es tu deseo.»',
        quoteEN: '"You have gathered the 7 Dragon Balls... Speak your wish."',
        balls: [
          { star: 1, titleES: '25 cartas únicas', titleEN: '25 unique cards', current: m.uniqueOwned, target: 25, done: m.uniqueOwned >= 25 },
          { star: 2, titleES: '1 Hit (SCR / SPR / Alt ★)', titleEN: '1 Hit (SCR / SPR / Alt ★)', current: m.highHits, target: 1, done: m.highHits >= 1 },
          { star: 3, titleES: '10 Líderes únicos', titleEN: '10 unique Leaders', current: m.leadersOwned, target: 10, done: m.leadersOwned >= 10 },
          { star: 4, titleES: '4 colores con ≥5 cartas', titleEN: '4 colors with ≥5 cards', current: m.colorsWith5, target: 4, done: m.colorsWith5 >= 4 },
          { star: 5, titleES: '150 copias físicas', titleEN: '150 physical copies', current: m.totalCopies, target: 150, done: m.totalCopies >= 150 },
          { star: 6, titleES: '1 set al ≥50%', titleEN: '1 set at ≥50%', current: m.setsOver50, target: 1, done: m.setsOver50 >= 1 },
          { star: 7, titleES: '1 logro secreto descubierto', titleEN: '1 secret achievement unlocked', current: m.secretsUnlocked, target: 1, done: m.secretsUnlocked >= 1 },
        ],
      },
      {
        id: 'porunga',
        name: 'Porunga',
        realmES: 'Namek · 3 Deseos',
        realmEN: 'Namek · 3 Wishes',
        wishAllowance: 3,
        apReward: 350,
        accentText: 'text-teal-300',
        accentBg: 'bg-teal-500/15 border-teal-400/35',
        borderGlow: 'border-teal-400/35 shadow-[0_0_28px_rgba(45,212,191,0.14)]',
        summonGradient: 'from-teal-950 via-[#072B30] to-black',
        quoteES: '«¡Takkaraputo popporunga pupirittoparo! Concederé 3 deseos a tu colección.»',
        quoteEN: '"Takkaraputo popporunga pupirittoparo! I shall grant 3 wishes for your collection."',
        balls: [
          { star: 1, titleES: '300 cartas únicas', titleEN: '300 unique cards', current: m.uniqueOwned, target: 300, done: m.uniqueOwned >= 300 },
          { star: 2, titleES: '15 Hits (SCR / SPR / Alt ★)', titleEN: '15 Hits (SCR / SPR / Alt ★)', current: m.highHits, target: 15, done: m.highHits >= 15 },
          { star: 3, titleES: '30 Líderes únicos', titleEN: '30 unique Leaders', current: m.leadersOwned, target: 30, done: m.leadersOwned >= 30 },
          { star: 4, titleES: '5 colores con ≥25 cartas', titleEN: '5 colors with ≥25 cards', current: m.colorsWith25, target: 5, done: m.colorsWith25 >= 5 },
          { star: 5, titleES: '20 sobrantes (Haves)', titleEN: '20 trade extras (Haves)', current: m.havesCount, target: 20, done: m.havesCount >= 20 },
          { star: 6, titleES: '3 sets al 100%', titleEN: '3 sets at 100%', current: m.completedSets100, target: 3, done: m.completedSets100 >= 3 },
          { star: 7, titleES: '3 logros secretos', titleEN: '3 secret achievements', current: m.secretsUnlocked, target: 3, done: m.secretsUnlocked >= 3 },
        ],
      },
      {
        id: 'super-shenron',
        name: 'Super Shenron',
        realmES: 'Multiverso · 3 Deseos Divinos',
        realmEN: 'Multiverse · 3 Divine Wishes',
        wishAllowance: 3,
        apReward: 500,
        accentText: 'text-amber-300',
        accentBg: 'bg-amber-500/15 border-amber-400/40',
        borderGlow: 'border-amber-400/45 shadow-[0_0_32px_rgba(251,191,36,0.18)]',
        summonGradient: 'from-amber-950 via-[#2E1065] to-black',
        quoteES: '«¡Sal, Dios de los Dragones, y cumple todos mis deseos... chonmage!»',
        quoteEN: '"Come forth, Dragon of the Gods, and grant every wish... peas and carrots!"',
        balls: [
          { star: 1, titleES: isFW ? '800 cartas únicas' : '1.000 cartas únicas', titleEN: isFW ? '800 unique cards' : '1,000 unique cards', current: m.uniqueOwned, target: isFW ? 800 : 1000, done: m.uniqueOwned >= (isFW ? 800 : 1000) },
          { star: 2, titleES: '1 Reliquia Divina (GDR / ★★) o 40 Hits', titleEN: '1 Divine Relic (GDR / ★★) or 40 Hits', current: m.divineHits > 0 ? 1 : m.highHits, target: m.divineHits > 0 ? 1 : 40, done: m.divineHits >= 1 || m.highHits >= 40 },
          { star: 3, titleES: '60 Líderes únicos', titleEN: '60 unique Leaders', current: m.leadersOwned, target: 60, done: m.leadersOwned >= 60 },
          { star: 4, titleES: '2.500 copias físicas', titleEN: '2,500 physical copies', current: m.totalCopies, target: 2500, done: m.totalCopies >= 2500 },
          { star: 5, titleES: '8 sets al 100%', titleEN: '8 sets at 100%', current: m.completedSets100, target: 8, done: m.completedSets100 >= 8 },
          { star: 6, titleES: '100.000 Puntos de Poder', titleEN: '100,000 Power Score', current: m.powerScore, target: 100000, done: m.powerScore >= 100000 },
          { star: 7, titleES: isFW ? '4 logros secretos' : '6 logros secretos', titleEN: isFW ? '4 secret achievements' : '6 secret achievements', current: m.secretsUnlocked, target: isFW ? 4 : 6, done: m.secretsUnlocked >= (isFW ? 4 : 6) },
        ],
      },
    ];
  }, [dragonMetrics, gameType]);

  const DRAGON_WISH_IDS: Record<DragonId, DragonWishId[]> = {
    shenron: ['shenron_aura', 'shenron_radar', 'shenron_titles'],
    porunga: ['porunga_aura', 'porunga_vitrina', 'porunga_titles'],
    'super-shenron': ['super_aura', 'super_seal', 'super_titles'],
  };

  const unlockedDragons = useMemo(
    () => dragons.filter((d) => d.balls.every((b) => b.done) || dragonPrefs.summonedDragons.includes(d.id)),
    [dragons, dragonPrefs.summonedDragons]
  );

  const hasDragonRadar =
    dragonPrefs.dragonWishes.includes('shenron_radar') ||
    dragonPrefs.dragonWishes.includes('dragon_radar');
  const hasExtraPins =
    dragonPrefs.dragonWishes.includes('porunga_vitrina') ||
    dragonPrefs.dragonWishes.includes('extra_pins');
  const hasShenronAura =
    dragonPrefs.dragonWishes.includes('shenron_aura') ||
    (dragonPrefs.dragonWishes.includes('dragon_aura') && unlockedDragons.some((d) => d.id === 'shenron'));
  const hasPorungaAura =
    dragonPrefs.dragonWishes.includes('porunga_aura') ||
    (dragonPrefs.dragonWishes.includes('dragon_aura') && unlockedDragons.some((d) => d.id === 'porunga'));
  const hasSuperAura =
    dragonPrefs.dragonWishes.includes('super_aura') ||
    (dragonPrefs.dragonWishes.includes('dragon_aura') && unlockedDragons.some((d) => d.id === 'super-shenron'));
  const hasShenronTitles =
    dragonPrefs.dragonWishes.includes('shenron_titles') ||
    dragonPrefs.dragonWishes.includes('dragon_titles');
  const hasPorungaTitles = dragonPrefs.dragonWishes.includes('porunga_titles');
  const hasSuperTitles = dragonPrefs.dragonWishes.includes('super_titles');
  const maxPins = hasExtraPins ? 5 : 3;

  // Achievement Points & Rarity summary
  const summaryStats = useMemo(() => {
    let totalAP = 0;
    let earnedAP = 0;
    let unlockedCount = 0;
    const byRarity: Record<MedalRarity, { earned: number; total: number }> = {
      bronze: { earned: 0, total: 0 },
      silver: { earned: 0, total: 0 },
      gold: { earned: 0, total: 0 },
      platinum: { earned: 0, total: 0 },
      divine: { earned: 0, total: 0 },
    };

    for (const item of evaluatedAchievements) {
      totalAP += item.ap;
      byRarity[item.rarity].total += 1;
      if (item.earned) {
        earnedAP += item.ap;
        unlockedCount += 1;
        byRarity[item.rarity].earned += 1;
      }
    }

    // Bonus AP from summoned dragons
    dragons.forEach((d) => {
      if (dragonPrefs.summonedDragons.includes(d.id)) {
        earnedAP += d.apReward;
      }
    });

    const hunterLevel = Math.floor(earnedAP / 150) + 1;
    const levelProgressPct = Math.round(((earnedAP % 150) / 150) * 100);

    return { totalAP, earnedAP, unlockedCount, totalCount: evaluatedAchievements.length, byRarity, hunterLevel, levelProgressPct };
  }, [evaluatedAchievements, dragons, dragonPrefs.summonedDragons]);

  // Unlockable official titles (from unlocked achievements + Dragon-specific Titles wishes)
  const unlockedTitles = useMemo(() => {
    const titles: { title: string; source: string }[] = [];
    for (const item of evaluatedAchievements) {
      if (item.earned && item.def.rewardTitle) {
        titles.push({
          title: item.def.rewardTitle[lang],
          source: item.def.title[lang],
        });
      }
    }
    if (hasShenronTitles) {
      titles.push({
        title: lang === 'es' ? 'Invocador de Shenron' : 'Shenron Summoner',
        source: 'Shenron',
      });
      titles.push({
        title: lang === 'es' ? 'Guardián de las 7 Esferas' : 'Keeper of the 7 Dragon Balls',
        source: 'Shenron',
      });
    }
    if (hasPorungaTitles) {
      titles.push({
        title: lang === 'es' ? 'Elegido de Namek' : 'Chosen of Namek',
        source: 'Porunga',
      });
      titles.push({
        title: lang === 'es' ? 'Favorito de Porunga' : "Porunga's Chosen",
        source: 'Porunga',
      });
      titles.push({
        title: lang === 'es' ? 'Guerrero Namekiano' : 'Namekian Warrior',
        source: 'Porunga',
      });
    }
    if (hasSuperTitles) {
      titles.push({
        title: lang === 'es' ? 'Soberano del Multiverso' : 'Multiverse Sovereign',
        source: 'Super Shenron',
      });
      titles.push({
        title: lang === 'es' ? 'Dios de los Dragones' : 'Dragon of the Gods',
        source: 'Super Shenron',
      });
      titles.push({
        title: lang === 'es' ? 'Deseo Absoluto' : 'Absolute Wish',
        source: 'Super Shenron',
      });
    }
    return titles;
  }, [evaluatedAchievements, lang, hasShenronTitles, hasPorungaTitles, hasSuperTitles]);

  // "Almost There" top 4 achievements (20%..99% and not hidden locked)
  const almostThere = useMemo(() => {
    return evaluatedAchievements
      .filter((item) => !item.earned && !item.def.hidden && item.progress >= 20 && item.progress < 100)
      .sort((a, b) => b.progress - a.progress || b.ap - a.ap)
      .slice(0, 4);
  }, [evaluatedAchievements]);

  // Filtered achievements list
  const filteredAchievements = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluatedAchievements
      .filter((item) => {
        if (activeFilter === 'milestones' && (item.def.setId || item.def.hidden)) return false;
        if (activeFilter === 'sets' && !item.def.setId) return false;
        if (activeFilter === 'secrets' && !item.def.hidden) return false;
        if (activeFilter === 'unlocked' && !item.earned) return false;

        if (q) {
          const isLockedSecret = item.def.hidden && !item.earned;
          const textToSearch = isLockedSecret
            ? `${item.def.hint?.[lang] || ''} ${hasDragonRadar ? item.def.radarHint?.[lang] || '' : ''}`.toLowerCase()
            : `${item.def.title[lang]} ${item.def.description[lang]} ${item.def.subCategory || ''} ${item.def.setId || ''}`.toLowerCase();
          return textToSearch.includes(q);
        }
        return true;
      })
      .sort((a, b) => {
        if (activeFilter === 'sets') {
          if (a.earned !== b.earned) return a.earned ? -1 : 1;
          return b.progress - a.progress;
        }
        if (a.earned !== b.earned) return a.earned ? -1 : 1;
        return b.progress - a.progress || b.ap - a.ap;
      });
  }, [evaluatedAchievements, activeFilter, searchQuery, lang, hasDragonRadar]);

  const currentDragon = dragons.find((d) => d.id === selectedDragon) || dragons[0];
  const litBallsCount = currentDragon.balls.filter((b) => b.done).length;
  const canSummonCurrent = litBallsCount === 7;
  const selectedBall = currentDragon.balls.find((b) => b.star === selectedBallStar) || currentDragon.balls[0];

  const handleTogglePin = (achId: string) => {
    const exists = dragonPrefs.pinnedAchievements.includes(achId);
    let nextPins: string[];
    if (exists) {
      nextPins = dragonPrefs.pinnedAchievements.filter((id) => id !== achId);
    } else {
      if (dragonPrefs.pinnedAchievements.length >= maxPins) {
        nextPins = [...dragonPrefs.pinnedAchievements.slice(1), achId];
      } else {
        nextPins = [...dragonPrefs.pinnedAchievements, achId];
      }
    }
    onUpdateDragonPrefs({ ...dragonPrefs, pinnedAchievements: nextPins });
  };

  const clearSummonTimers = () => {
    summonTimersRef.current.forEach((id) => window.clearTimeout(id));
    summonTimersRef.current = [];
  };

  const startSummonSequence = () => {
    clearSummonTimers();
    setSummonStage('flash');
    setSummonPhase('orbs');
    const t1 = window.setTimeout(() => setSummonPhase('emerge'), 950);
    const t2 = window.setTimeout(() => setSummonPhase('ready'), 2050);
    summonTimersRef.current = [t1, t2];
  };

  const handleCloseSummon = () => {
    clearSummonTimers();
    setSummonModalDragon(null);
  };

  const handleOpenSummon = (dragonId: DragonId) => {
    setSummonModalDragon(dragonId);
    startSummonSequence();
    if (!dragonPrefs.summonedDragons.includes(dragonId)) {
      const nextSummoned: DragonId[] = [...dragonPrefs.summonedDragons, dragonId];
      onUpdateDragonPrefs({ ...dragonPrefs, summonedDragons: nextSummoned });
    }
  };

  const handleToggleWish = (dragonId: DragonId, wishId: DragonWishId) => {
    const dragonObj = dragons.find((d) => d.id === dragonId);
    if (!dragonObj) return;
    const pool = DRAGON_WISH_IDS[dragonId];
    const limit = dragonObj.wishAllowance; // Shenron = 1, Porunga = 3, Super Shenron = 3
    const active = dragonPrefs.dragonWishes.includes(wishId);

    const otherDragonWishes = dragonPrefs.dragonWishes.filter((w) => !pool.includes(w));
    const currentDragonActive = dragonPrefs.dragonWishes.filter((w) => pool.includes(w));

    let nextForDragon: DragonWishId[];
    if (active) {
      nextForDragon = currentDragonActive.filter((w) => w !== wishId);
    } else if (currentDragonActive.length >= limit) {
      nextForDragon = [...currentDragonActive.slice(currentDragonActive.length - limit + 1), wishId];
    } else {
      nextForDragon = [...currentDragonActive, wishId];
    }

    const nextWishes = [...otherDragonWishes, ...nextForDragon];

    let nextAura = dragonPrefs.activeDragonAura;
    if (!active && wishId === 'shenron_aura') nextAura = 'shenron';
    else if (!active && wishId === 'porunga_aura') nextAura = 'porunga';
    else if (!active && wishId === 'super_aura') nextAura = 'super-shenron';
    else if (
      (nextAura === 'shenron' && !nextWishes.includes('shenron_aura')) ||
      (nextAura === 'porunga' && !nextWishes.includes('porunga_aura')) ||
      (nextAura === 'super-shenron' && !nextWishes.includes('super_aura'))
    ) {
      if (nextWishes.includes('super_aura')) nextAura = 'super-shenron';
      else if (nextWishes.includes('porunga_aura')) nextAura = 'porunga';
      else if (nextWishes.includes('shenron_aura')) nextAura = 'shenron';
      else nextAura = 'none';
    }

    onUpdateDragonPrefs({
      ...dragonPrefs,
      dragonWishes: nextWishes,
      activeDragonAura: nextAura,
    });
  };

  const pinnedItems = useMemo(() => {
    return dragonPrefs.pinnedAchievements
      .map((id) => evaluatedAchievements.find((e) => e.def.id === id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x && x.earned))
      .slice(0, maxPins);
  }, [dragonPrefs.pinnedAchievements, evaluatedAchievements, maxPins]);

  const activeAuraStyle = DRAGON_AURA_STYLES[dragonPrefs.activeDragonAura || 'none'];

  return (
    <div className="space-y-6 pb-28 max-w-7xl mx-auto">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-orange-500/15 border border-white/10 hover:border-orange-500/30 text-xs font-bold text-gray-200 hover:text-orange-300 transition-all cursor-pointer"
          >
            <ChevronLeft size={16} />
            <span>{backLabel || (lang === 'es' ? 'Volver' : 'Back')}</span>
          </button>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-white uppercase italic leading-none">
              {lang === 'es' ? 'Medallas y Desafíos Z' : 'Z Medals & Challenges'}
            </h2>
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-1">
              {summaryStats.unlockedCount} / {summaryStats.totalCount} {lang === 'es' ? 'Desbloqueados' : 'Unlocked'} · {summaryStats.earnedAP.toLocaleString()} AP
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowTitlesModal(true)}
          className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <Crown size={14} />
          <span>{dragonPrefs.equippedTitle || (lang === 'es' ? 'Títulos y Auras' : 'Titles & Auras')}</span>
        </button>
      </div>

      {/* HERO: Hunter Level + Rarity Counters + Pinned Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className={`lg:col-span-7 bg-gradient-to-br ${activeAuraStyle.bgGradient} border border-white/10 rounded-3xl p-5 sm:p-6 shadow-2xl space-y-5 relative overflow-hidden`}>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3.5">
              <div className={`w-14 h-14 rounded-2xl bg-black/50 border-2 flex flex-col items-center justify-center shrink-0 ${activeAuraStyle.ringClass}`}>
                <span className="text-[9px] font-black text-gray-400 uppercase leading-none">LVL</span>
                <span className="text-xl font-black text-white italic leading-tight">{summaryStats.hunterLevel}</span>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-orange-400">
                  {lang === 'es' ? 'RANGO DE CAZADOR' : 'HUNTER RANK'}
                </p>
                <p className="text-2xl sm:text-3xl font-black text-white italic leading-none mt-0.5">
                  {summaryStats.earnedAP.toLocaleString()} <span className="text-xs font-black text-gray-400 not-italic">AP</span>
                </p>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  {dragonPrefs.equippedTitle && (
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-400/30">
                      {dragonPrefs.equippedTitle}
                    </span>
                  )}
                  {dragonPrefs.activeDragonAura !== 'none' && (
                    <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border ${activeAuraStyle.badgeClass}`}>
                      🐉 {lang === 'es' ? activeAuraStyle.labelES : activeAuraStyle.labelEN}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="w-full sm:w-44 space-y-1">
              <div className="flex justify-between text-[10px] font-bold text-gray-400">
                <span>LVL {summaryStats.hunterLevel + 1}</span>
                <span className="text-orange-400 font-mono">{summaryStats.levelProgressPct}%</span>
              </div>
              <div className="w-full h-2 bg-black/50 rounded-full overflow-hidden border border-white/5">
                <div
                  className="h-full bg-gradient-to-r from-orange-500 to-amber-400 rounded-full transition-all duration-700"
                  style={{ width: `${Math.max(4, summaryStats.levelProgressPct)}%` }}
                />
              </div>
            </div>
          </div>

          {/* 5 Medal Rarity Counters */}
          <div className="grid grid-cols-5 gap-2">
            {(['bronze', 'silver', 'gold', 'platinum', 'divine'] as MedalRarity[]).map((r) => {
              const meta = MEDAL_RARITY_META[r];
              const stat = summaryStats.byRarity[r];
              return (
                <div key={r} className={`rounded-2xl p-2.5 border bg-black/35 text-center ${meta.border}`}>
                  <span className="text-[9px] font-black uppercase tracking-tight block truncate text-gray-400">
                    {lang === 'es' ? meta.labelES : meta.labelEN}
                  </span>
                  <p className="text-sm sm:text-base font-black text-white italic mt-0.5">
                    {stat.earned}
                    <span className="text-[10px] text-gray-500 font-bold not-italic">/{stat.total}</span>
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pinned Showcase (3 slots, 5 with Dragon Wish!) */}
        <div className="lg:col-span-5 bg-[#1E1E1E]/90 border border-white/10 rounded-3xl p-5 shadow-xl flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-black text-white uppercase italic tracking-wider flex items-center gap-1.5">
                <Pin size={13} className="text-orange-400" />
                <span>{lang === 'es' ? 'Tu Vitrina de Medallas' : 'Your Medal Showcase'}</span>
              </h3>
              <p className="text-[10px] text-gray-500 mt-0.5">
                {lang === 'es'
                  ? `Fija hasta ${maxPins} logros para mostrarlos en tu Perfil y Tarjeta de Poder`
                  : `Pin up to ${maxPins} medals to display on your Profile & Power Card`}
              </p>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-white/5 text-gray-300 border border-white/10">
              {pinnedItems.length}/{maxPins}
            </span>
          </div>

          <div className={`grid gap-2 ${maxPins === 5 ? 'grid-cols-5' : 'grid-cols-3'}`}>
            {Array.from({ length: maxPins }).map((_, idx) => {
              const item = pinnedItems[idx];
              if (!item) {
                return (
                  <div
                    key={idx}
                    className="rounded-2xl border border-dashed border-white/10 bg-black/25 p-3 flex flex-col items-center justify-center text-center min-h-[84px]"
                  >
                    <Pin size={14} className="text-gray-600 mb-1" />
                    <span className="text-[9px] font-bold text-gray-600 uppercase">
                      {lang === 'es' ? 'Vacío' : 'Empty'}
                    </span>
                  </div>
                );
              }
              const rMeta = MEDAL_RARITY_META[item.rarity];
              return (
                <button
                  key={item.def.id}
                  onClick={() => setSelectedAch(item.def)}
                  className={`rounded-2xl border p-2.5 bg-gradient-to-b ${rMeta.bg} ${rMeta.border} flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer transition-transform hover:scale-105`}
                >
                  <div className="w-9 h-9 rounded-xl overflow-hidden bg-black/40 border border-white/15 flex items-center justify-center text-white">
                    {renderMedalIcon(item.def.icon, 18)}
                  </div>
                  <span className="text-[9px] font-black text-white leading-tight line-clamp-2">
                    {item.def.title[lang]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ================= THE 3 ETERNAL DRAGONS ALTAR ================= */}
      <div className={`bg-[#171A18] rounded-3xl border p-5 sm:p-6 shadow-2xl space-y-5 relative overflow-hidden ${currentDragon.borderGlow}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <DragonPortrait dragonId={currentDragon.id} size="md" animated />
            <div>
              <h3 className="text-sm sm:text-base font-black text-white uppercase italic tracking-tight flex items-center gap-2">
                <span>{currentDragon.name}</span>
                <span className={`text-[10px] not-italic px-2 py-0.5 rounded-lg border font-bold ${currentDragon.accentBg} ${currentDragon.accentText}`}>
                  {lang === 'es' ? currentDragon.realmES : currentDragon.realmEN}
                </span>
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                {lang === 'es'
                  ? 'Ilumina sus 7 esferas para invocarlo y elegir deseos exclusivos de este dragón.'
                  : 'Light up all 7 Dragon Balls to summon this dragon and claim its exclusive wishes.'}
              </p>
            </div>
          </div>

          {/* 3-Dragon Selector */}
          <div className="bg-black/50 p-1 rounded-2xl border border-white/10 grid grid-cols-3 gap-1">
            {dragons.map((d) => {
              const lit = d.balls.filter((b) => b.done).length;
              const active = selectedDragon === d.id;
              return (
                <button
                  key={d.id}
                  onClick={() => {
                    setSelectedDragon(d.id);
                    setSelectedBallStar(1);
                  }}
                  className={`px-2.5 py-2 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    active ? 'bg-orange-500 text-white shadow-md' : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <DragonPortrait dragonId={d.id} size="xs" />
                  <span className="truncate hidden sm:inline">{d.name}</span>
                  <span className="truncate sm:hidden">{d.id === 'super-shenron' ? 'Super' : d.name}</span>
                  <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded-md ${active ? 'bg-black/25 text-white' : 'bg-white/5 text-gray-500'}`}>
                    {lit}/7
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 7 Interactive Glowing Dragon Balls */}
        <div className="flex flex-col lg:flex-row items-center gap-5 bg-black/35 border border-white/5 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-center flex-wrap gap-2.5 sm:gap-3">
            {currentDragon.balls.map((ball) => (
              <DragonBallOrb
                key={ball.star}
                star={ball.star}
                lit={ball.done}
                selected={selectedBallStar === ball.star}
                dragonId={currentDragon.id}
                onClick={() => setSelectedBallStar(ball.star)}
              />
            ))}
          </div>

          {/* Selected Sphere Progress & Summon CTA */}
          <div className="flex-1 w-full bg-[#121214]/90 border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex-1 min-w-0 w-full">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-orange-500/20 text-orange-300 border border-orange-500/30 font-mono">
                  {selectedBall.star}★
                </span>
                <span className="text-xs font-black text-white truncate">
                  {lang === 'es' ? selectedBall.titleES : selectedBall.titleEN}
                </span>
                {selectedBall.done && <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />}
              </div>
              <div className="mt-2.5 space-y-1">
                <div className="flex justify-between text-[10px] font-mono text-gray-400">
                  <span>{Math.min(selectedBall.current, selectedBall.target).toLocaleString()} / {selectedBall.target.toLocaleString()}</span>
                  <span className={selectedBall.done ? 'text-emerald-400 font-bold' : 'text-orange-400 font-bold'}>
                    {Math.min(100, Math.round((selectedBall.current / Math.max(1, selectedBall.target)) * 100))}%
                  </span>
                </div>
                <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      selectedBall.done ? 'bg-emerald-400' : 'bg-gradient-to-r from-orange-500 to-amber-400'
                    }`}
                    style={{ width: `${Math.min(100, Math.round((selectedBall.current / Math.max(1, selectedBall.target)) * 100))}%` }}
                  />
                </div>
              </div>
              <p className="text-[10px] text-gray-500 mt-1.5">
                {lang === 'es' ? currentDragon.realmES : currentDragon.realmEN} · +{currentDragon.apReward} AP
              </p>
            </div>

            <button
              disabled={!canSummonCurrent}
              onClick={() => handleOpenSummon(currentDragon.id)}
              className={`w-full sm:w-auto px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shrink-0 ${
                canSummonCurrent
                  ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 text-black shadow-[0_0_25px_rgba(250,204,21,0.45)] hover:scale-105 active:scale-95 cursor-pointer'
                  : 'bg-white/5 text-gray-500 border border-white/10 cursor-not-allowed'
              }`}
            >
              <Wand2 size={15} />
              <span>
                {canSummonCurrent
                  ? (dragonPrefs.summonedDragons.includes(currentDragon.id)
                      ? (lang === 'es' ? 'Ver Deseos' : 'Manage Wishes')
                      : (lang === 'es' ? `Invocar a ${currentDragon.name}` : `Summon ${currentDragon.name}`))
                  : `${litBallsCount}/7`}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ================= ALMOST THERE CAROUSEL ================= */}
      {almostThere.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-black text-white uppercase italic tracking-wider flex items-center gap-2">
              <Flame size={15} className="text-orange-500" />
              <span>{lang === 'es' ? 'A punto de desbloquear' : 'Almost Unlocked'}</span>
            </h3>
            <span className="text-[10px] font-bold text-gray-500 uppercase">
              {lang === 'es' ? 'Tus metas más cercanas' : 'Your closest milestones'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {almostThere.map((item) => {
              const rMeta = MEDAL_RARITY_META[item.rarity];
              return (
                <button
                  key={item.def.id}
                  onClick={() => setSelectedAch(item.def)}
                  className={`p-4 rounded-2xl border bg-gradient-to-br ${rMeta.bg} ${rMeta.border} text-left transition-all hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-3`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl overflow-hidden bg-black/40 border border-white/10 flex items-center justify-center text-orange-400 shrink-0">
                      {renderMedalIcon(item.def.icon, 20)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-black text-white leading-tight line-clamp-2">{item.def.title[lang]}</p>
                      <span className="text-[10px] font-mono text-orange-400 font-bold">+{item.ap} AP</span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] font-mono">
                      <span className="text-gray-400">{lang === 'es' ? 'Progreso' : 'Progress'}</span>
                      <span className="text-white font-black">{item.progress}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-black/50 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${rMeta.bar}`}
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= FILTER TABS & SEARCH ================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {([
            { id: 'all', label: lang === 'es' ? 'Todos' : 'All' },
            { id: 'milestones', label: lang === 'es' ? 'Hitos y Desafíos' : 'Milestones' },
            { id: 'sets', label: lang === 'es' ? 'Maestría de Sets' : 'Set Mastery' },
            { id: 'secrets', label: lang === 'es' ? 'Secretos ???' : 'Secrets ???' },
            { id: 'unlocked', label: lang === 'es' ? 'Desbloqueados' : 'Unlocked' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider whitespace-nowrap border transition-all cursor-pointer shrink-0 ${
                activeFilter === tab.id
                  ? 'bg-orange-500 text-white border-orange-400 shadow-md shadow-orange-500/20'
                  : 'bg-[#1E1E1E]/80 text-gray-400 border-white/5 hover:text-white hover:border-white/15'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={lang === 'es' ? 'Buscar medalla o set...' : 'Search medal or set...'}
            className="w-full bg-[#1E1E1E]/90 border border-white/10 rounded-xl pl-9 pr-8 py-2 text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-orange-500/50"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white cursor-pointer"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* ================= MEDALS GRID ================= */}
      {filteredAchievements.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filteredAchievements.map((item) => {
            const isLockedSecret = Boolean(item.def.hidden && !item.earned);
            const rMeta = MEDAL_RARITY_META[item.rarity];
            const isPinned = dragonPrefs.pinnedAchievements.includes(item.def.id);
            const bgCover = item.def.setId ? setBgMap[item.def.setId] : undefined;

            if (isLockedSecret) {
              return (
                <button
                  key={item.def.id}
                  onClick={() => setSelectedAch(item.def)}
                  className="group relative rounded-3xl border border-purple-500/25 hover:border-purple-400/60 bg-gradient-to-b from-purple-950/30 to-[#141218] p-4 text-left transition-all hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-3 overflow-hidden"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-12 h-12 rounded-2xl bg-purple-500/15 border border-purple-400/30 flex items-center justify-center text-purple-300 shrink-0 font-black text-base">
                      ???
                    </div>
                    <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-400/30">
                      {lang === 'es' ? 'SECRETO' : 'SECRET'} · +{item.ap} AP
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-black text-purple-200 uppercase italic">
                      {lang === 'es' ? 'Medalla Misteriosa' : 'Mystery Medal'}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                      {item.def.hint?.[lang] ||
                        (lang === 'es'
                          ? 'Un secreto oculto en la bóveda espera ser descubierto...'
                          : 'A hidden secret in the vault awaits discovery...')}
                    </p>
                    {hasDragonRadar && item.def.radarHint?.[lang] && (
                      <p className="text-[10px] text-emerald-400 font-bold mt-2 flex items-center gap-1">
                        <Compass size={11} className="shrink-0" />
                        <span className="truncate">{item.def.radarHint[lang]}</span>
                      </p>
                    )}
                  </div>
                </button>
              );
            }

            return (
              <button
                key={item.def.id}
                onClick={() => setSelectedAch(item.def)}
                className={`group relative rounded-3xl border p-4 text-left transition-all hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-3 overflow-hidden ${
                  item.earned
                    ? `bg-gradient-to-b ${rMeta.bg} ${rMeta.border} shadow-lg ${rMeta.glow}`
                    : 'bg-[#18181B] border-white/5 hover:border-white/20 opacity-85 hover:opacity-100'
                }`}
              >
                {bgCover && (
                  <img
                    src={getOptimizedCardImageUrl(bgCover)}
                    alt=""
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover opacity-[0.1] group-hover:opacity-[0.16] transition-opacity pointer-events-none"
                  />
                )}

                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div
                    className={`w-12 h-12 rounded-2xl overflow-hidden flex items-center justify-center shrink-0 border ${
                      item.earned
                        ? `${rMeta.border} bg-black/50 text-white`
                        : 'border-white/10 bg-white/5 text-gray-500 grayscale'
                    }`}
                  >
                    {renderMedalIcon(item.def.icon, 22)}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ${rMeta.badge}`}>
                      {lang === 'es' ? rMeta.labelES : rMeta.labelEN} · +{item.ap}
                    </span>
                    {isPinned && (
                      <span className="text-[9px] font-black text-orange-400 flex items-center gap-0.5">
                        <Pin size={9} /> {lang === 'es' ? 'Fijada' : 'Pinned'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="relative z-10">
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-sm font-black text-white uppercase italic leading-tight line-clamp-1 group-hover:text-orange-300 transition-colors">
                      {item.def.title[lang]}
                    </h4>
                    {item.earned && <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />}
                  </div>
                  <p className="text-[11px] text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                    {item.def.description[lang]}
                  </p>
                </div>

                <div className="relative z-10 space-y-1.5 pt-1">
                  {item.def.type === 'tiered' && item.def.tiers && (
                    <div className="flex items-center gap-1">
                      {item.def.tiers.map((_, idx) => (
                        <span
                          key={idx}
                          className={`h-1.5 flex-1 rounded-full ${
                            item.tier !== undefined && idx <= item.tier
                              ? 'bg-orange-400'
                              : 'bg-white/10'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-gray-500 uppercase font-sans font-bold">
                      {item.earned
                        ? (item.def.type === 'tiered' && item.tier !== undefined && item.def.tiers?.[item.tier]
                            ? item.def.tiers[item.tier].title[lang]
                            : (lang === 'es' ? 'Completado' : 'Completed'))
                        : (lang === 'es' ? 'En progreso' : 'In progress')}
                    </span>
                    <span className={item.earned ? 'text-emerald-400 font-black' : 'text-orange-400 font-black'}>
                      {item.progress}%
                    </span>
                  </div>
                  {!item.earned && (
                    <div className="w-full h-1.5 bg-black/50 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${rMeta.bar}`}
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-14 bg-[#1E1E1E]/40 rounded-3xl border border-white/5">
          <Trophy size={28} className="mx-auto text-gray-600 mb-2" />
          <p className="text-xs text-gray-400 font-bold">
            {lang === 'es' ? 'No se encontraron medallas con este filtro.' : 'No medals match this filter.'}
          </p>
        </div>
      )}

      {/* ================= ACTIONABLE ACHIEVEMENT DETAIL MODAL ================= */}
      <AnimatePresence>
        {selectedAch && (() => {
          const evalItem = evaluatedAchievements.find((e) => e.def.id === selectedAch.id);
          if (!evalItem) return null;
          const isLockedSecret = Boolean(selectedAch.hidden && !evalItem.earned);
          const rMeta = MEDAL_RARITY_META[evalItem.rarity];
          const isPinned = dragonPrefs.pinnedAchievements.includes(selectedAch.id);
          const requiredCards = (selectedAch.requiredCardIds || [])
            .map((id) => cardByIdMap.get(id))
            .filter(Boolean);
          const missingReqIds = (selectedAch.requiredCardIds || []).filter((id) => (exactInventoryMap.get(id) || 0) <= 0);

          return (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedAch(null)}
                className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[150]"
              />
              <motion.div
                initial={{ scale: 0.94, opacity: 0, y: 16 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.94, opacity: 0, y: 16 }}
                className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[92%] max-w-md bg-[#1A1A1D] rounded-3xl p-6 z-[160] border border-white/10 shadow-2xl space-y-5 max-h-[88vh] overflow-y-auto custom-scrollbar"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-lg border ${rMeta.badge}`}>
                    {lang === 'es' ? rMeta.labelES : rMeta.labelEN} · +{evalItem.ap} AP
                  </span>
                  <button
                    onClick={() => setSelectedAch(null)}
                    className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
                  >
                    <X size={17} />
                  </button>
                </div>

                <div className="text-center space-y-3">
                  <div className={`w-20 h-20 rounded-2xl mx-auto overflow-hidden border-2 flex items-center justify-center ${
                    isLockedSecret
                      ? 'border-purple-400/50 bg-purple-950/50 text-purple-200 font-black text-2xl'
                      : `${rMeta.border} bg-black/50 text-white shadow-xl`
                  }`}>
                    {isLockedSecret ? '???' : renderMedalIcon(selectedAch.icon, 36)}
                  </div>

                  <div>
                    <h3 className="text-xl font-black text-white uppercase italic">
                      {isLockedSecret
                        ? (lang === 'es' ? 'Medalla Secreta' : 'Secret Medal')
                        : selectedAch.title[lang]}
                    </h3>
                    <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">
                      {isLockedSecret
                        ? (selectedAch.hint?.[lang] ||
                            (lang === 'es'
                              ? 'Explora y colecciona cartas especiales para revelar este secreto.'
                              : 'Explore and collect special cards to reveal this secret.'))
                        : selectedAch.description[lang]}
                    </p>
                  </div>
                </div>

                {/* Dragon Radar VIP Clue on locked secrets */}
                {isLockedSecret && (
                  <div className={`p-3.5 rounded-2xl border text-left ${
                    hasDragonRadar
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-purple-500/10 border-purple-500/20 text-purple-300'
                  }`}>
                    <p className="text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                      <Compass size={13} />
                      <span>{lang === 'es' ? 'Radar del Dragón' : 'Dragon Radar'}</span>
                    </p>
                    <p className="text-xs mt-1 leading-relaxed">
                      {hasDragonRadar
                        ? (selectedAch.radarHint?.[lang] || selectedAch.description[lang])
                        : (lang === 'es'
                            ? 'Invoca a Shenron y activa el deseo «Radar del Dragón» para revelar pistas exactas de los secretos.'
                            : 'Summon Shenron and activate the "Dragon Radar" wish to reveal exact clues for locked secrets.')}
                    </p>
                  </div>
                )}

                {/* Progress & Tier Ladder */}
                {!isLockedSecret && (
                  <div className="bg-black/35 border border-white/5 rounded-2xl p-4 space-y-2.5">
                    <div className="flex justify-between text-[11px] font-black uppercase">
                      <span className="text-gray-400">
                        {evalItem.earned ? (lang === 'es' ? 'Estado' : 'Status') : (lang === 'es' ? 'Progreso' : 'Progress')}
                      </span>
                      <span className={evalItem.earned ? 'text-emerald-400' : 'text-orange-400'}>
                        {evalItem.progress}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${rMeta.bar}`}
                        style={{ width: `${evalItem.progress}%` }}
                      />
                    </div>
                    {selectedAch.type === 'tiered' && selectedAch.tiers && (
                      <div className="grid grid-cols-2 gap-1.5 pt-2">
                        {selectedAch.tiers.map((tierStep, idx) => {
                          const reached = evalItem.tier !== undefined && idx <= evalItem.tier;
                          return (
                            <div
                              key={idx}
                              className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold border flex items-center justify-between ${
                                reached
                                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                  : 'bg-white/[0.03] border-white/5 text-gray-500'
                              }`}
                            >
                              <span className="truncate">{tierStep.title[lang]}</span>
                              {reached && <Check size={11} className="shrink-0" />}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Required Specific Cards Preview (when unlocked or visible or radar active) */}
                {requiredCards.length > 0 && (!isLockedSecret || hasDragonRadar) && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                        {lang === 'es' ? 'Cartas requeridas' : 'Required cards'} ({requiredCards.length - missingReqIds.length}/{requiredCards.length})
                      </span>
                      {missingReqIds.length > 0 && (
                        <button
                          onClick={() => {
                            onSendCardsToWants(missingReqIds, selectedAch.title[lang]);
                            setSelectedAch(null);
                          }}
                          className="text-[10px] font-black uppercase text-orange-400 hover:text-orange-300 flex items-center gap-1 cursor-pointer"
                        >
                          <ListTodo size={11} />
                          <span>{lang === 'es' ? '+ Faltantes a Wants' : '+ Missing to Wants'}</span>
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {requiredCards.slice(0, 8).map((c) => {
                        const owned = (exactInventoryMap.get(c.id) || 0) > 0;
                        return (
                          <button
                            key={c.id}
                            onClick={() => {
                              setSelectedAch(null);
                              onSelectCard(c);
                            }}
                            className={`relative aspect-[63/88] rounded-xl overflow-hidden border transition-all cursor-pointer ${
                              owned ? 'border-emerald-400/70' : 'border-white/10 opacity-45 grayscale hover:opacity-80'
                            }`}
                          >
                            <img
                              src={getOptimizedCardImageUrl(c.imageUrl)}
                              alt={c.name}
                              referrerPolicy="no-referrer"
                              onError={(e) => handleCardImageError(e, c)}
                              className="w-full h-full object-cover"
                            />
                            {owned && (
                              <span className="absolute top-1 right-1 bg-emerald-500 text-white rounded-full p-0.5 shadow">
                                <Check size={9} />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-col gap-2 pt-1">
                  {selectedAch.setId && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => {
                          setSelectedAch(null);
                          onOpenSet(selectedAch.setId!, false);
                        }}
                        className="py-3 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <ExternalLink size={13} />
                        <span>{lang === 'es' ? 'Abrir Set' : 'Open Set'}</span>
                      </button>
                      <button
                        onClick={() => {
                          setSelectedAch(null);
                          onOpenSet(selectedAch.setId!, true);
                        }}
                        className="py-3 px-3 rounded-xl bg-orange-500 hover:bg-orange-400 text-white font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Eye size={13} />
                        <span>{lang === 'es' ? 'Ver Faltantes' : 'Missing'}</span>
                      </button>
                    </div>
                  )}

                  {evalItem.earned && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        onClick={() => handleTogglePin(selectedAch.id)}
                        className={`py-3 px-4 rounded-xl font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                          isPinned
                            ? 'bg-orange-500/20 text-orange-300 border-orange-500/40'
                            : 'bg-white/5 hover:bg-white/10 text-white border-white/10'
                        }`}
                      >
                        {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
                        <span>{isPinned ? (lang === 'es' ? 'Quitar de Vitrina' : 'Unpin') : (lang === 'es' ? 'Fijar en Vitrina' : 'Pin to Showcase')}</span>
                      </button>

                      {selectedAch.rewardTitle && (
                        <button
                          onClick={() => {
                            const newTitle = selectedAch.rewardTitle![lang];
                            onUpdateDragonPrefs({
                              ...dragonPrefs,
                              equippedTitle: dragonPrefs.equippedTitle === newTitle ? '' : newTitle,
                            });
                          }}
                          className={`py-3 px-4 rounded-xl font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
                            dragonPrefs.equippedTitle === selectedAch.rewardTitle[lang]
                              ? 'bg-amber-500 text-black border-amber-300'
                              : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-400/30'
                          }`}
                        >
                          <Crown size={14} />
                          <span>
                            {dragonPrefs.equippedTitle === selectedAch.rewardTitle[lang]
                              ? (lang === 'es' ? 'Título Equipado' : 'Equipped')
                              : (lang === 'es' ? 'Equipar Título' : 'Equip Title')}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            </>
          );
        })()}
      </AnimatePresence>

      {/* ================= CINEMATIC DRAGON SUMMON & WISHES MODAL ================= */}
      <AnimatePresence>
        {summonModalDragon && (() => {
          const dragon = dragons.find((d) => d.id === summonModalDragon) || dragons[0];
          const perDragonWishes: Record<DragonId, { id: DragonWishId; titleES: string; titleEN: string; descES: string; descEN: string; icon: React.ReactNode }[]> = {
            shenron: [
              {
                id: 'shenron_aura',
                titleES: 'Aura de Shenron (Esmeralda y Oro)',
                titleEN: 'Shenron Aura (Emerald & Gold)',
                descES: 'Desbloquea el marco animado verde esmeralda y oro de Shenron en tu Perfil y Tarjeta de Poder PNG.',
                descEN: 'Unlocks Shenron’s animated emerald & gold frame on your Profile avatar and Power Card PNG.',
                icon: <Sparkles size={18} className="text-emerald-400" />,
              },
              {
                id: 'shenron_radar',
                titleES: 'Radar del Dragón (Pistas VIP)',
                titleEN: 'Dragon Radar (VIP Secret Clues)',
                descES: 'Revela pistas directas y las cartas exactas de todos los logros secretos ??? bloqueados.',
                descEN: 'Reveals direct clues and exact required cards for every locked ??? secret achievement.',
                icon: <Compass size={18} className="text-cyan-400" />,
              },
              {
                id: 'shenron_titles',
                titleES: 'Títulos del Dragón de la Tierra',
                titleEN: 'Earth Dragon Titles',
                descES: 'Desbloquea «Invocador de Shenron» y «Guardián de las 7 Esferas» para tu Perfil y Tarjeta PNG.',
                descEN: 'Unlocks "Shenron Summoner" and "Keeper of the 7 Dragon Balls" for Profile & PNG Card.',
                icon: <Crown size={18} className="text-yellow-300" />,
              },
            ],
            porunga: [
              {
                id: 'porunga_aura',
                titleES: 'Aura de Namek (Porunga)',
                titleEN: 'Namekian Aura (Porunga)',
                descES: 'Desbloquea el marco turquesa y dorado de Namek en tu Perfil y Tarjeta de Poder PNG.',
                descEN: 'Unlocks Porunga’s Namekian teal & gold frame on your Profile and Power Card PNG.',
                icon: <Sparkles size={18} className="text-teal-300" />,
              },
              {
                id: 'porunga_vitrina',
                titleES: 'Vitrina Ampliada de Namek (5 Medallas)',
                titleEN: 'Expanded Namekian Showcase (5 Medals)',
                descES: 'Amplía de 3 a 5 las medallas fijadas que luces en tu Perfil y Bóveda.',
                descEN: 'Expands your pinned medals showcase from 3 to 5 slots on your Profile & Vault.',
                icon: <Pin size={18} className="text-amber-400" />,
              },
              {
                id: 'porunga_titles',
                titleES: 'Títulos del Gran Patriarca',
                titleEN: 'Grand Elder Titles',
                descES: 'Desbloquea «Elegido de Namek», «Favorito de Porunga» y «Guerrero Namekiano».',
                descEN: 'Unlocks "Chosen of Namek", "Porunga’s Chosen", and "Namekian Warrior".',
                icon: <Crown size={18} className="text-teal-300" />,
              },
            ],
            'super-shenron': [
              {
                id: 'super_aura',
                titleES: 'Aura Cósmica de Super Shenron',
                titleEN: 'Super Shenron Cosmic Aura',
                descES: 'Desbloquea el marco galáctico dorado-púrpura definitivo en tu Perfil y Tarjeta de Poder PNG.',
                descEN: 'Unlocks the ultimate galactic gold & purple frame on your Profile and Power Card PNG.',
                icon: <Sparkles size={18} className="text-amber-300" />,
              },
              {
                id: 'super_seal',
                titleES: 'Sello Divino «Dios de los Dragones»',
                titleEN: 'Divine "Dragon of the Gods" Seal',
                descES: 'Añade un sello dorado exclusivo de Super Shenron en tu Perfil.',
                descEN: 'Adds an exclusive golden Super Shenron divine seal badge on your Profile.',
                icon: <Flame size={18} className="text-amber-400" />,
              },
              {
                id: 'super_titles',
                titleES: 'Títulos del Multiverso',
                titleEN: 'Multiverse Titles',
                descES: 'Desbloquea «Soberano del Multiverso», «Dios de los Dragones» y «Deseo Absoluto».',
                descEN: 'Unlocks "Multiverse Sovereign", "Dragon of the Gods", and "Absolute Wish".',
                icon: <Crown size={18} className="text-amber-300" />,
              },
            ],
          };

          const wishesCatalog = perDragonWishes[dragon.id];
          const dragonPool = DRAGON_WISH_IDS[dragon.id];
          const activeForThisDragon = dragonPrefs.dragonWishes.filter((w) => dragonPool.includes(w)).length;

          const dragonArt = DRAGON_ARTWORKS[dragon.id];
          const summonChant =
            dragon.id === 'porunga'
              ? lang === 'es'
                ? '¡Takkaraputo Popporunga Pupirittoparo!'
                : 'Takkaraputo Popporunga Pupirittoparo!'
              : dragon.id === 'super-shenron'
              ? lang === 'es'
                ? '¡Sal de ahí, Dios de los Dragones, y concede mi deseo!'
                : 'Come forth, Dragon of the Gods, and grant my wish!'
              : lang === 'es'
              ? '¡Sal de ahí, Shenron, y cumple mi deseo!'
              : 'Come forth, Shenron, and grant my wish!';

          const dragonOriginTag =
            dragon.id === 'porunga'
              ? lang === 'es'
                ? 'DRAGÓN SAGRADO DE NAMEK'
                : 'SACRED DRAGON OF NAMEK'
              : dragon.id === 'super-shenron'
              ? lang === 'es'
                ? 'DIOS DE LOS DRAGONES · MULTIVERSO'
                : 'DRAGON OF THE GODS · MULTIVERSE'
              : lang === 'es'
              ? 'DRAGÓN ETERNO DE LA TIERRA'
              : 'ETERNAL DRAGON OF EARTH';

          const shockwaveBorder =
            dragon.id === 'porunga'
              ? 'border-teal-300'
              : dragon.id === 'super-shenron'
              ? 'border-amber-300'
              : 'border-emerald-400';

          const moteColor =
            dragon.id === 'porunga'
              ? 'bg-teal-300'
              : dragon.id === 'super-shenron'
              ? 'bg-amber-300'
              : 'bg-emerald-300';

          return (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={handleCloseSummon}
                className="fixed inset-0 bg-black/92 backdrop-blur-md z-[210]"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                className={`fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[94%] max-w-xl bg-gradient-to-b ${dragon.summonGradient} rounded-3xl p-6 z-[220] border border-amber-400/40 shadow-[0_0_65px_rgba(250,204,21,0.28)] max-h-[90vh] overflow-y-auto overflow-x-hidden custom-scrollbar`}
              >
                {summonStage === 'flash' ? (
                  <div className="relative min-h-[410px] py-6 flex flex-col items-center justify-center text-center overflow-hidden">
                    {/* Top-right Skip / Close controls */}
                    <div className="absolute top-0 right-0 z-20 flex items-center gap-2">
                      <button
                        onClick={() => {
                          clearSummonTimers();
                          setSummonStage('wish');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[10px] font-black uppercase tracking-wider text-amber-200 border border-white/10 transition-colors cursor-pointer"
                      >
                        {lang === 'es' ? 'Saltar' : 'Skip'}
                      </button>
                      <button
                        onClick={handleCloseSummon}
                        className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                        aria-label="Close"
                      >
                        <X size={15} />
                      </button>
                    </div>

                    {summonPhase === 'orbs' ? (
                      <div className="flex flex-col items-center justify-center space-y-8 w-full py-6">
                        {/* 7 Converging Dragon Balls Orbit */}
                        <div className="relative w-56 h-56 flex items-center justify-center">
                          {/* Pulsing convergence core */}
                          <motion.div
                            initial={{ scale: 0.2, opacity: 0.2 }}
                            animate={{ scale: [0.3, 1.05, 1.9], opacity: [0.25, 0.85, 1] }}
                            transition={{ duration: 0.92, ease: 'easeIn' }}
                            className="absolute w-24 h-24 rounded-full blur-2xl pointer-events-none"
                            style={{ backgroundColor: dragonArt.glowColor }}
                          />
                          <motion.div
                            initial={{ scale: 0.1, opacity: 0 }}
                            animate={{ scale: [0.1, 0.6, 1.4], opacity: [0, 0.85, 1] }}
                            transition={{ duration: 0.92, ease: 'easeIn' }}
                            className="absolute w-12 h-12 rounded-full bg-amber-200 blur-md pointer-events-none"
                          />

                          {/* Rotating orbit container */}
                          <motion.div
                            initial={{ rotate: 0 }}
                            animate={{ rotate: 240 }}
                            transition={{ duration: 0.92, ease: 'easeIn' }}
                            className="relative w-full h-full flex items-center justify-center"
                          >
                            {[1, 2, 3, 4, 5, 6, 7].map((star, idx) => {
                              const angle = (idx * 2 * Math.PI) / 7 - Math.PI / 2;
                              const radius = 88;
                              const startX = Math.cos(angle) * radius;
                              const startY = Math.sin(angle) * radius;
                              return (
                                <motion.div
                                  key={star}
                                  initial={{ x: startX, y: startY, scale: 1.05, opacity: 0.9 }}
                                  animate={{
                                    x: [startX, startX * 0.68, 0],
                                    y: [startY, startY * 0.68, 0],
                                    scale: [1.05, 1.2, 0.35],
                                    opacity: [0.95, 1, 0.9],
                                  }}
                                  transition={{ duration: 0.9, ease: 'easeIn' }}
                                  className="absolute w-9 h-9 rounded-full bg-gradient-to-br from-amber-200 via-orange-400 to-orange-600 shadow-[0_0_20px_rgba(251,191,36,0.9)] border border-yellow-200/80 flex items-center justify-center"
                                >
                                  <span className="text-[11px] font-black text-red-700 drop-shadow-[0_0_2px_rgba(255,255,255,0.8)]">
                                    ★
                                  </span>
                                </motion.div>
                              );
                            })}
                          </motion.div>
                        </div>

                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.35 }}
                          className="space-y-1.5 px-4"
                        >
                          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-amber-300/90">
                            {lang === 'es' ? 'INVOCANDO LAS 7 ESFERAS...' : 'SUMMONING THE 7 DRAGON BALLS...'}
                          </p>
                          <p className="text-base sm:text-lg font-black text-white italic">
                            {summonChant}
                          </p>
                        </motion.div>
                      </div>
                    ) : (
                      <div className="relative flex flex-col items-center justify-center w-full py-4 space-y-6">
                        {/* Radial energy flash burst on emergence */}
                        <motion.div
                          initial={{ scale: 0.25, opacity: 0.95 }}
                          animate={{ scale: 3.1, opacity: 0 }}
                          transition={{ duration: 0.9, ease: 'easeOut' }}
                          className="absolute top-28 w-44 h-44 rounded-full bg-gradient-radial from-amber-100 via-amber-300/70 to-transparent blur-xl pointer-events-none"
                          style={{
                            background: `radial-gradient(circle, rgba(254,243,199,0.95) 0%, ${dragonArt.glowColor} 45%, transparent 75%)`,
                          }}
                        />

                        {/* Expanding twin shockwave rings */}
                        <motion.div
                          initial={{ scale: 0.45, opacity: 0.9 }}
                          animate={{ scale: 2.35, opacity: 0 }}
                          transition={{ duration: 1.05, ease: 'easeOut' }}
                          className={`absolute top-24 w-44 h-44 rounded-full border-2 ${shockwaveBorder} pointer-events-none`}
                        />
                        <motion.div
                          initial={{ scale: 0.4, opacity: 0.75 }}
                          animate={{ scale: 2.8, opacity: 0 }}
                          transition={{ duration: 1.35, delay: 0.18, ease: 'easeOut' }}
                          className="absolute top-24 w-44 h-44 rounded-full border border-amber-300/80 pointer-events-none"
                        />

                        {/* Floating ambient energy particles */}
                        {[
                          { left: '16%', delay: 0.0, size: 'w-1.5 h-1.5' },
                          { left: '28%', delay: 0.5, size: 'w-2 h-2' },
                          { left: '42%', delay: 0.2, size: 'w-1.5 h-1.5' },
                          { left: '58%', delay: 0.7, size: 'w-2 h-2' },
                          { left: '72%', delay: 0.3, size: 'w-1.5 h-1.5' },
                          { left: '84%', delay: 0.85, size: 'w-1.5 h-1.5' },
                        ].map((mote, i) => (
                          <motion.span
                            key={i}
                            style={{ left: mote.left }}
                            initial={{ y: 90, opacity: 0 }}
                            animate={{ y: -110, opacity: [0, 0.9, 0] }}
                            transition={{
                              repeat: Infinity,
                              duration: 2.4 + (i % 3) * 0.45,
                              delay: mote.delay,
                              ease: 'easeOut',
                            }}
                            className={`absolute top-44 ${mote.size} rounded-full ${moteColor} blur-[0.5px] pointer-events-none`}
                          />
                        ))}

                        {/* Dragon emergence + gentle continuous levitation */}
                        <motion.div
                          initial={{ scale: 0.35, opacity: 0, y: 26 }}
                          animate={{ scale: [0.35, 1.07, 1], opacity: 1, y: 0 }}
                          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                          className="relative z-10 mt-2"
                        >
                          <motion.div
                            animate={{ y: [0, -7, 0] }}
                            transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut' }}
                          >
                            <DragonPortrait dragonId={dragon.id} size="lg" animated />
                          </motion.div>
                        </motion.div>

                        {/* Dragon title & quote */}
                        <motion.div
                          initial={{ opacity: 0, y: 14 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.25, duration: 0.55 }}
                          className="relative z-10 space-y-2 max-w-md px-2"
                        >
                          <span className="inline-block px-3 py-1 rounded-full bg-black/50 border border-amber-400/35 text-[9px] font-black uppercase tracking-[0.22em] text-amber-300">
                            {dragonOriginTag}
                          </span>
                          <p className="text-2xl sm:text-3xl font-black text-amber-200 uppercase italic tracking-wider drop-shadow-[0_2px_14px_rgba(251,191,36,0.45)]">
                            {lang === 'es' ? `¡${dragon.name} ha aparecido!` : `${dragon.name} has appeared!`}
                          </p>
                          <p className="text-xs sm:text-sm text-gray-200 italic leading-relaxed">
                            «{lang === 'es' ? dragon.quoteES : dragon.quoteEN}»
                          </p>
                        </motion.div>

                        {/* User-controlled CTA to enter Wish Selection */}
                        <div className="relative z-10 min-h-[54px] flex items-center justify-center w-full pt-1">
                          {summonPhase === 'ready' && (
                            <motion.button
                              initial={{ opacity: 0, y: 10, scale: 0.95 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              transition={{ duration: 0.4, ease: 'easeOut' }}
                              onClick={() => setSummonStage('wish')}
                              className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:brightness-110 text-black font-black text-xs sm:text-sm uppercase tracking-widest shadow-[0_0_30px_rgba(251,191,36,0.5)] transition-all cursor-pointer flex items-center gap-2.5"
                            >
                              <Sparkles size={16} />
                              <span>
                                {lang === 'es'
                                  ? `Pedir ${dragon.wishAllowance === 1 ? 'mi deseo' : `mis ${dragon.wishAllowance} deseos`}`
                                  : `Speak ${dragon.wishAllowance === 1 ? 'my wish' : `my ${dragon.wishAllowance} wishes`}`}
                              </span>
                              <ArrowRight size={16} />
                            </motion.button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <DragonPortrait dragonId={dragon.id} size="sm" animated />
                        <div>
                          <h3 className="text-lg font-black text-amber-300 uppercase italic">
                            {dragon.name}
                          </h3>
                          <p className="text-[11px] text-gray-300 italic">
                            {lang === 'es' ? dragon.quoteES : dragon.quoteEN}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={startSummonSequence}
                          title={lang === 'es' ? 'Repetir invocación' : 'Replay summoning'}
                          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-amber-300 cursor-pointer transition-colors"
                        >
                          <RotateCcw size={15} />
                        </button>
                        <button
                          onClick={handleCloseSummon}
                          className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between bg-black/45 border border-white/10 rounded-2xl px-4 py-2.5 text-xs">
                      <span className="text-gray-300 font-bold">
                        {lang === 'es' ? `Deseos de ${dragon.name}:` : `${dragon.name}'s wishes:`}
                      </span>
                      <span className="font-mono font-black text-amber-300">
                        {activeForThisDragon} / {dragon.wishAllowance}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                      {wishesCatalog.map((w) => {
                        const isActive = dragonPrefs.dragonWishes.includes(w.id);
                        return (
                          <button
                            key={w.id}
                            onClick={() => handleToggleWish(dragon.id, w.id)}
                            className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3.5 ${
                              isActive
                                ? 'bg-amber-500/20 border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.2)]'
                                : 'bg-black/40 border-white/10 hover:border-white/30'
                            }`}
                          >
                            <div className="p-2.5 rounded-xl bg-black/50 border border-white/10 shrink-0">{w.icon}</div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-black text-white uppercase">
                                {lang === 'es' ? w.titleES : w.titleEN}
                              </p>
                              <p className="text-[11px] text-gray-300 mt-0.5 leading-relaxed">
                                {lang === 'es' ? w.descES : w.descEN}
                              </p>
                            </div>
                            <span className={`text-[9px] font-black uppercase px-2.5 py-1 rounded-full shrink-0 ${
                              isActive ? 'bg-amber-400 text-black' : 'bg-white/10 text-gray-400'
                            }`}>
                              {isActive ? (lang === 'es' ? 'ACTIVO' : 'ACTIVE') : (lang === 'es' ? 'ELEGIR' : 'PICK')}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      onClick={handleCloseSummon}
                      className="w-full py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs uppercase tracking-widest transition-all cursor-pointer"
                    >
                      {lang === 'es' ? 'Confirmar Deseos' : 'Confirm Wishes'}
                    </button>
                  </div>
                )}
              </motion.div>
            </>
          );
        })()}
      </AnimatePresence>

      {/* ================= TITLES & AURAS CUSTOMIZATION MODAL ================= */}
      <AnimatePresence>
        {showTitlesModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowTitlesModal(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[150]"
            />
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 12 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[92%] max-w-md bg-[#1A1A1D] rounded-3xl p-6 z-[160] border border-white/10 shadow-2xl space-y-5 max-h-[85vh] overflow-y-auto custom-scrollbar"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-white uppercase italic flex items-center gap-2">
                  <Crown size={18} className="text-amber-400" />
                  <span>{lang === 'es' ? 'Títulos y Auras' : 'Titles & Auras'}</span>
                </h3>
                <button
                  onClick={() => setShowTitlesModal(false)}
                  className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Aura Picker */}
              <div className="space-y-2">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">
                  {lang === 'es' ? 'Aura del Dragón (Perfil y Tarjeta PNG)' : 'Dragon Aura (Profile & PNG Card)'}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(['none', 'shenron', 'porunga', 'super-shenron'] as DragonAuraId[]).map((auraId) => {
                    const style = DRAGON_AURA_STYLES[auraId];
                    const isUnlocked =
                      auraId === 'none' ||
                      (auraId === 'shenron' && hasShenronAura) ||
                      (auraId === 'porunga' && hasPorungaAura) ||
                      (auraId === 'super-shenron' && hasSuperAura);
                    const active = dragonPrefs.activeDragonAura === auraId;
                    return (
                      <button
                        key={auraId}
                        disabled={!isUnlocked}
                        onClick={() => onUpdateDragonPrefs({ ...dragonPrefs, activeDragonAura: auraId })}
                        className={`p-3 rounded-2xl border text-left transition-all ${
                          active
                            ? 'bg-orange-500/15 border-orange-400 text-white'
                            : isUnlocked
                            ? 'bg-white/5 border-white/10 text-gray-200 hover:bg-white/10 cursor-pointer'
                            : 'bg-black/30 border-white/5 text-gray-600 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {auraId !== 'none' && <DragonPortrait dragonId={auraId} size="xs" />}
                            <span className="text-[11px] font-black truncate">
                              {lang === 'es' ? style.labelES : style.labelEN}
                            </span>
                          </div>
                          {!isUnlocked && <Lock size={11} className="shrink-0" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Titles Picker */}
              <div className="space-y-2">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">
                  {lang === 'es' ? `Títulos desbloqueados (${unlockedTitles.length})` : `Unlocked titles (${unlockedTitles.length})`}
                </p>
                {unlockedTitles.length > 0 ? (
                  <div className="space-y-1.5">
                    <button
                      onClick={() => onUpdateDragonPrefs({ ...dragonPrefs, equippedTitle: '' })}
                      className={`w-full p-2.5 rounded-xl border text-left text-xs font-bold cursor-pointer ${
                        !dragonPrefs.equippedTitle
                          ? 'bg-orange-500/15 border-orange-400 text-orange-300'
                          : 'bg-white/5 border-white/5 text-gray-400 hover:text-white'
                      }`}
                    >
                      {lang === 'es' ? 'Usar rango automático de colección' : 'Use automatic collection rank'}
                    </button>
                    {unlockedTitles.map((tObj) => {
                      const active = dragonPrefs.equippedTitle === tObj.title;
                      return (
                        <button
                          key={tObj.title}
                          onClick={() => onUpdateDragonPrefs({ ...dragonPrefs, equippedTitle: tObj.title })}
                          className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer ${
                            active
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : 'bg-white/5 border-white/5 text-white hover:bg-white/10'
                          }`}
                        >
                          <div>
                            <p className="text-xs font-black">{tObj.title}</p>
                            <p className="text-[10px] text-gray-500">{tObj.source}</p>
                          </div>
                          {active && <Check size={14} className="text-amber-300 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500 bg-black/30 p-3 rounded-xl border border-white/5">
                    {lang === 'es'
                      ? 'Desbloquea medallas Oro/Divinas o invoca a Shenron para ganar títulos exclusivos.'
                      : 'Unlock Gold/Divine medals or summon Shenron to earn exclusive titles.'}
                  </p>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
