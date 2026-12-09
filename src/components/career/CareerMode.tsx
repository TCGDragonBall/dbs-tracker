import * as React from 'react';
import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Trophy,
  Swords,
  Lock,
  Unlock,
  Check,
  X,
  RefreshCw,
  Search,
  ShoppingCart,
  Coins,
  History,
  Link as LinkIcon,
  Trash2,
  BarChart2,
  Award,
  Flame,
  Sparkles,
  ExternalLink,
  Undo2,
  Download,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Target,
  Shield,
  Crown,
  Palette,
  Zap,
} from 'lucide-react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { getOptimizedCardImageUrl, handleCardImageError } from '../../utils/imageOptimizer';
import { DRAGON_AURA_STYLES, type DragonAuraId } from '../../config/dragonPrefs';

interface Card {
  id: string;
  name: string;
  color: string;
  imageUrl: string;
  backImageUrl?: string;
  type: string;
  expansion: string;
  cardNumber: string;
  legalStatus?: string;
}

interface InventoryItem {
  cardId: string;
  quantity: number;
}

interface CareerModeProps {
  cards: Card[];
  inventory: InventoryItem[];
  lang: 'es' | 'en';
  userUid?: string;
  gameType: 'masters' | 'fusion';
  userName?: string;
  activeDragonAura?: DragonAuraId;
}

interface MatchRecord {
  result: 'win' | 'loss';
  type: 'test' | 'local' | 'regional';
  date: string;
  opponentLeaderId?: string;
  winDelta?: number;
  coinsDelta?: number;
  usedDoubleBoost?: boolean;
  completedChallenge?: boolean;
}

interface LeaderChallenge {
  id: string;
  kind: 'local_wins' | 'win_streak' | 'defeat_color' | 'logged_wins';
  target: number;
  progress: number;
  targetColor?: string;
  rewardCoins: number;
  completed: boolean;
}

interface GraduatedRecord {
  id: string;
  matches: MatchRecord[];
  wins?: number;
  losses?: number;
  isUndefeated?: boolean;
  isElite?: boolean;
  regionalWins?: number;
  graduatedAt?: string;
}

interface CareerSlot {
  gameType: 'Masters' | 'Fusion World';
  filter: 'recent' | 'legacy';
  poolMode?: 'collection' | 'all';
  activeLeader: string | null;
  draftedLeaders: string[];
  lockedForMulligan: string[];
  mulliganUsed: boolean;
  discardedLeaders: string[];
  coins: number;
  wins: number;
  losses: number;
  lossStreak: number;
  winStreak?: number;
  bestWinStreak?: number;
  doubleWinActive?: boolean;
  activeChallenge?: LeaderChallenge | null;
  recentOpponents?: string[];
  matches: MatchRecord[];
  graduatedLeaders: string[];
  graduatedRecords?: GraduatedRecord[];
  unlockedAchievements?: string[];
  deckUrl: string;
  status: 'empty' | 'draft' | 'active' | 'market' | 'graduated';
}

const INITIAL_SLOT: CareerSlot = {
  gameType: 'Fusion World',
  filter: 'legacy',
  poolMode: 'collection',
  activeLeader: null,
  draftedLeaders: [],
  lockedForMulligan: [],
  mulliganUsed: false,
  discardedLeaders: [],
  coins: 0,
  wins: 0,
  losses: 0,
  lossStreak: 0,
  winStreak: 0,
  bestWinStreak: 0,
  doubleWinActive: false,
  activeChallenge: null,
  recentOpponents: [],
  matches: [],
  graduatedLeaders: [],
  graduatedRecords: [],
  unlockedAchievements: [],
  deckUrl: '',
  status: 'empty',
};

const DEFAULT_DATA: Record<string, CareerSlot> = {
  masters_slot1: { ...INITIAL_SLOT, gameType: 'Masters' },
  masters_slot2: { ...INITIAL_SLOT, gameType: 'Masters' },
  masters_slot3: { ...INITIAL_SLOT, gameType: 'Masters' },
  fusion_slot1: { ...INITIAL_SLOT, gameType: 'Fusion World' },
  fusion_slot2: { ...INITIAL_SLOT, gameType: 'Fusion World' },
  fusion_slot3: { ...INITIAL_SLOT, gameType: 'Fusion World' },
};

interface CareerAchievementDef {
  id: string;
  title: { es: string; en: string };
  description: { es: string; en: string };
  target: number;
  rewardCoins: number;
  getProgress: (slot: CareerSlot, cards: Card[]) => number;
}

const getAllSlotMatches = (slot: CareerSlot): MatchRecord[] => [
  ...(slot.matches || []),
  ...((slot.graduatedRecords || []).flatMap((r) => r.matches || [])),
];

const CAREER_ACHIEVEMENTS: CareerAchievementDef[] = [
  {
    id: 'grad_1',
    title: { es: 'Primer Graduado', en: 'First Graduate' },
    description: { es: 'Gradúa a tu primer líder al Salón de la Fama', en: 'Graduate your first leader to the Hall of Fame' },
    target: 1,
    rewardCoins: 3,
    getProgress: (slot) => slot.graduatedLeaders.length,
  },
  {
    id: 'grad_3',
    title: { es: 'Entrenador Prometedor', en: 'Promising Trainer' },
    description: { es: 'Gradúa a 3 líderes al Salón de la Fama', en: 'Graduate 3 leaders to the Hall of Fame' },
    target: 3,
    rewardCoins: 5,
    getProgress: (slot) => slot.graduatedLeaders.length,
  },
  {
    id: 'grad_5',
    title: { es: 'Instructor Experto', en: 'Expert Instructor' },
    description: { es: 'Gradúa a 5 líderes al Salón de la Fama', en: 'Graduate 5 leaders to the Hall of Fame' },
    target: 5,
    rewardCoins: 5,
    getProgress: (slot) => slot.graduatedLeaders.length,
  },
  {
    id: 'grad_10',
    title: { es: 'Maestro Táctico', en: 'Tactical Master' },
    description: { es: 'Gradúa a 10 líderes al Salón de la Fama', en: 'Graduate 10 leaders to the Hall of Fame' },
    target: 10,
    rewardCoins: 5,
    getProgress: (slot) => slot.graduatedLeaders.length,
  },
  {
    id: 'grad_15',
    title: { es: 'Leyenda del Dojo', en: 'Dojo Legend' },
    description: { es: 'Gradúa a 15 líderes al Salón de la Fama', en: 'Graduate 15 leaders to the Hall of Fame' },
    target: 15,
    rewardCoins: 5,
    getProgress: (slot) => slot.graduatedLeaders.length,
  },
  {
    id: 'grad_25',
    title: { es: 'Dios de la Destrucción', en: 'God of Destruction' },
    description: { es: 'Gradúa a 25 líderes al Salón de la Fama', en: 'Graduate 25 leaders to the Hall of Fame' },
    target: 25,
    rewardCoins: 8,
    getProgress: (slot) => slot.graduatedLeaders.length,
  },
  {
    id: 'elite_grad',
    title: { es: 'Graduación Élite', en: 'Elite Graduation' },
    description: { es: 'Gradúa a un líder con 2 derrotas o menos', en: 'Graduate a leader with 2 losses or fewer' },
    target: 1,
    rewardCoins: 4,
    getProgress: (slot) =>
      (slot.graduatedRecords || []).filter((r) => {
        const l = r.losses ?? (r.matches || []).filter((m) => m.result === 'loss').length;
        return r.isElite || r.isUndefeated || l <= 2;
      }).length,
  },
  {
    id: 'local_champ',
    title: { es: 'Campeón de Local', en: 'Local Champion' },
    description: { es: 'Consigue 5 victorias en Torneos Locales', en: 'Win 5 Local Tournament matches' },
    target: 5,
    rewardCoins: 3,
    getProgress: (slot) => getAllSlotMatches(slot).filter((m) => m.result === 'win' && m.type === 'local').length,
  },
  {
    id: 'regional_vet',
    title: { es: 'Veterano de Regional', en: 'Regional Veteran' },
    description: { es: 'Consigue tu primera victoria en Regional', en: 'Win your first Regional match' },
    target: 1,
    rewardCoins: 4,
    getProgress: (slot) => getAllSlotMatches(slot).filter((m) => m.result === 'win' && m.type === 'regional').length,
  },
  {
    id: 'zenkai_streak_5',
    title: { es: 'Racha Zenkai x5', en: 'Zenkai Streak x5' },
    description: { es: 'Encadena 5 victorias consecutivas', en: 'Win 5 matches in a row' },
    target: 5,
    rewardCoins: 4,
    getProgress: (slot) => Math.max(slot.bestWinStreak || 0, slot.winStreak || 0),
  },
  {
    id: 'multicolor_master',
    title: { es: 'Maestro Multicolor', en: 'Multicolor Master' },
    description: { es: 'Gradúa líderes de 3 colores distintos', en: 'Graduate leaders of 3 different colors' },
    target: 3,
    rewardCoins: 5,
    getProgress: (slot, cards) => {
      const colors = new Set<string>();
      slot.graduatedLeaders.forEach((lid) => {
        const c = cards.find((x) => x.id === lid);
        if (c?.color) {
          const base = c.color.split('/')[0].trim();
          if (base) colors.add(base);
        }
      });
      return colors.size;
    },
  },
];

const COLOR_OPTIONS_BASE = [
  { id: 'Red', es: 'Rojo', en: 'Red', pill: 'bg-red-500/20 text-red-300 border-red-500/40' },
  { id: 'Blue', es: 'Azul', en: 'Blue', pill: 'bg-blue-500/20 text-blue-300 border-blue-500/40' },
  { id: 'Green', es: 'Verde', en: 'Green', pill: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
  { id: 'Yellow', es: 'Amarillo', en: 'Yellow', pill: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40' },
  { id: 'Black', es: 'Negro', en: 'Black', pill: 'bg-zinc-600/30 text-zinc-200 border-zinc-400/40' },
];

const GUEST_STORAGE_KEY = 'dbs_career_guest_data_v2';

const CONFETTI_PIECES = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: `${(i * 4.5 + (i % 3) * 1.4) % 94 + 3}%`,
  delay: (i % 6) * 0.15,
  duration: 2.1 + (i % 4) * 0.4,
  rotateEnd: (i % 2 === 0 ? 1 : -1) * (200 + i * 25),
  color: i % 3 === 0 ? 'bg-amber-300' : i % 3 === 1 ? 'bg-orange-400' : 'bg-yellow-200',
}));

const createRandomChallenge = (seedStr: string): LeaderChallenge => {
  const hash = seedStr.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) + Math.floor(Math.random() * 100);
  const pick = hash % 4;
  if (pick === 0) {
    return {
      id: `ch_local_${Date.now()}`,
      kind: 'local_wins',
      target: 2,
      progress: 0,
      rewardCoins: 2,
      completed: false,
    };
  }
  if (pick === 1) {
    return {
      id: `ch_streak_${Date.now()}`,
      kind: 'win_streak',
      target: 3,
      progress: 0,
      rewardCoins: 2,
      completed: false,
    };
  }
  if (pick === 2) {
    const colorPool = ['Red', 'Blue', 'Green', 'Yellow', 'Black'];
    const targetColor = colorPool[hash % colorPool.length];
    return {
      id: `ch_color_${Date.now()}`,
      kind: 'defeat_color',
      target: 2,
      progress: 0,
      targetColor,
      rewardCoins: 2,
      completed: false,
    };
  }
  return {
    id: `ch_logged_${Date.now()}`,
    kind: 'logged_wins',
    target: 4,
    progress: 0,
    rewardCoins: 2,
    completed: false,
  };
};

const getChallengeText = (ch: LeaderChallenge, lang: 'es' | 'en'): string => {
  if (ch.kind === 'local_wins') {
    return lang === 'es'
      ? `Gana ${ch.target} partidas en Torneo Local`
      : `Win ${ch.target} Local Tournament matches`;
  }
  if (ch.kind === 'win_streak') {
    return lang === 'es'
      ? `Consigue una racha de ${ch.target} victorias seguidas`
      : `Reach a ${ch.target}-win streak`;
  }
  if (ch.kind === 'defeat_color') {
    const colObj = COLOR_OPTIONS_BASE.find((c) => c.id === ch.targetColor);
    const colLabel = colObj ? colObj[lang] : ch.targetColor || '';
    return lang === 'es'
      ? `Derrota ${ch.target} veces a un líder ${colLabel}`
      : `Defeat a ${colLabel} leader ${ch.target} times`;
  }
  return lang === 'es'
    ? `Registra ${ch.target} victorias indicando líder rival`
    : `Log ${ch.target} wins with an opponent leader`;
};

const normalizeExternalUrl = (raw: string): string | null => {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return null;
};

export const CareerMode: React.FC<CareerModeProps> = ({
  cards,
  inventory,
  lang,
  userUid,
  gameType,
  userName,
  activeDragonAura = 'none',
}) => {
  const [careerData, setCareerData] = useState<Record<string, CareerSlot>>(DEFAULT_DATA);
  const [activeSlotId, setActiveSlotId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [poolModeBySlot, setPoolModeBySlot] = useState<Record<string, 'collection' | 'all'>>({});

  // Market states
  const [showStarMarket, setShowStarMarket] = useState(false);
  const [showReserveMarket, setShowReserveMarket] = useState(false);
  const [showColorScout, setShowColorScout] = useState(false);
  const [colorScoutOptions, setColorScoutOptions] = useState<string[] | null>(null);
  const [colorScoutSelectedColor, setColorScoutSelectedColor] = useState<string | null>(null);
  const [starSearchQuery, setStarSearchQuery] = useState('');
  const [starSearchColor, setStarSearchColor] = useState('Todos');

  const [confirmReset, setConfirmReset] = useState<string | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [selectedHofRecord, setSelectedHofRecord] = useState<{ leader: Card; record: GraduatedRecord } | null>(null);
  const [viewingHofForSlot, setViewingHofForSlot] = useState<string | null>(null);
  const [selectedMatchDetail, setSelectedMatchDetail] = useState<{ match: MatchRecord; index: number } | null>(null);
  const [isStatsModalOpen, setIsStatsModalOpen] = useState(false);
  const [statsTab, setStatsTab] = useState<'career' | 'current'>('current');
  const [isAchievementsModalOpen, setIsAchievementsModalOpen] = useState(false);

  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [registerResult, setRegisterResult] = useState<'win' | 'loss' | null>(null);
  const [registerMatchType, setRegisterMatchType] = useState<'test' | 'local' | 'regional'>('test');
  const [registerOpponentId, setRegisterOpponentId] = useState<string | null>(null);
  const [isOpponentSearchOpen, setIsOpponentSearchOpen] = useState(false);
  const [opponentSearchQuery, setOpponentSearchQuery] = useState('');
  const [opponentSearchColor, setOpponentSearchColor] = useState('Todos');

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [downloadedCardId, setDownloadedCardId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  // Fast inventory lookup map
  const ownedSet = useMemo(() => {
    const set = new Set<string>();
    for (let i = 0; i < inventory.length; i++) {
      if (inventory[i].quantity > 0) set.add(inventory[i].cardId);
    }
    return set;
  }, [inventory]);

  const cardById = useMemo(() => {
    const map = new Map<string, Card>();
    for (let i = 0; i < cards.length; i++) map.set(cards[i].id, cards[i]);
    return map;
  }, [cards]);

  // Load from Firebase or guest localStorage (fixes infinite loading when logged out)
  useEffect(() => {
    let isMounted = true;

    const loadGuest = () => {
      try {
        const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          setCareerData({ ...DEFAULT_DATA, ...parsed });
        }
      } catch {
        // ignore storage errors
      }
      if (isMounted) setIsLoading(false);
    };

    if (!userUid) {
      loadGuest();
      return () => {
        isMounted = false;
      };
    }

    const fetchCareerData = async () => {
      try {
        const snapshot = await getDoc(doc(db, 'users', userUid, 'career', 'data'));
        if (!isMounted) return;

        if (snapshot.exists()) {
          const data = snapshot.data();
          const migratedData: Record<string, CareerSlot> = { ...DEFAULT_DATA };
          let needsSave = false;

          Object.keys(data).forEach((key) => {
            if (key.includes('_slot')) {
              migratedData[key] = { ...INITIAL_SLOT, ...data[key] };
            }
          });

          ['slot1', 'slot2', 'slot3'].forEach((oldKey) => {
            if (data[oldKey] && data[oldKey].status !== 'empty') {
              const gt = data[oldKey].gameType === 'Fusion World' ? 'fusion' : 'masters';
              for (let i = 1; i <= 3; i++) {
                const newKey = `${gt}_slot${i}`;
                if (migratedData[newKey].status === 'empty') {
                  migratedData[newKey] = { ...INITIAL_SLOT, ...data[oldKey] };
                  needsSave = true;
                  break;
                }
              }
            }
          });

          setCareerData(migratedData);
          if (needsSave) {
            await setDoc(doc(db, 'users', userUid, 'career', 'data'), migratedData, { merge: true });
          }
        } else {
          await setDoc(doc(db, 'users', userUid, 'career', 'data'), DEFAULT_DATA, { merge: true });
        }
      } catch (error) {
        console.error('Career getDoc error:', error);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchCareerData();
    return () => {
      isMounted = false;
    };
  }, [userUid]);

  const saveSlot = async (slotId: string, data: CareerSlot) => {
    setCareerData((prev) => {
      const next = { ...prev, [slotId]: data };
      if (!userUid) {
        try {
          window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
      }
      return next;
    });
    if (userUid) {
      await setDoc(doc(db, 'users', userUid, 'career', 'data'), { [slotId]: data }, { merge: true });
    }
  };

  const resetSlot = async (slotId: string) => {
    const existingSlot = careerData[slotId];
    await saveSlot(slotId, {
      ...INITIAL_SLOT,
      gameType: existingSlot?.gameType || (slotId.startsWith('fusion') ? 'Fusion World' : 'Masters'),
    });
    setConfirmReset(null);
  };

  // Eligible leaders with SB support for FW + Alt-Art deduplication + collection/all pool mode
  const getEligibleLeaders = (
    gt: 'Masters' | 'Fusion World',
    filter: 'recent' | 'legacy',
    poolMode: 'collection' | 'all' = 'collection'
  ): Card[] => {
    const dedupMap = new Map<string, Card>();

    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      const isLeader = c.type === 'Leader' || c.type === 'Leader Card';
      if (!isLeader) continue;
      if (c.legalStatus && c.legalStatus.includes('Banned')) continue;

      const cn = c.cardNumber || '';
      const isFW =
        cn.startsWith('FS') || cn.startsWith('FB') || cn.startsWith('FP') || cn.startsWith('SB');
      if (gt === 'Fusion World' && !isFW) continue;
      if (gt === 'Masters' && isFW) continue;

      if (gt === 'Masters' && filter === 'recent') {
        const btMatch = cn.match(/^BT(\d+)-/);
        const sdMatch = cn.match(/^SD(\d+)-/);
        const isRecentBt = btMatch && parseInt(btMatch[1], 10) >= 28;
        const isRecentSd = sdMatch && parseInt(sdMatch[1], 10) >= 21;
        if (!isRecentBt && !isRecentSd) continue;
      }

      const isOwned = ownedSet.has(c.id);
      if (poolMode === 'collection' && !isOwned) continue;

      // Deduplicate Alt-Art / Parallel versions by base card number (prefer base or owned card)
      const baseKey = cn.split('_')[0] || c.id;
      const existing = dedupMap.get(baseKey);
      if (!existing) {
        dedupMap.set(baseKey, c);
      } else {
        const existingIsAlt = existing.id.includes('_');
        const currentIsAlt = c.id.includes('_');
        if (existingIsAlt && !currentIsAlt) {
          dedupMap.set(baseKey, c);
        }
      }
    }

    return Array.from(dedupMap.values());
  };

  const getUnclaimedAchievementsCount = (slot: CareerSlot): number => {
    const unlocked = slot.unlockedAchievements || [];
    let count = 0;
    for (const ach of CAREER_ACHIEVEMENTS) {
      if (!unlocked.includes(ach.id) && ach.getProgress(slot, cards) >= ach.target) {
        count++;
      }
    }
    return count;
  };

  const getGraduatedBaseSet = (graduatedLeaders: string[]): Set<string> => {
    const set = new Set<string>();
    graduatedLeaders.forEach((lid) => {
      set.add(lid);
      const card = cardById.get(lid);
      if (card?.cardNumber) set.add(card.cardNumber.split('_')[0]);
    });
    return set;
  };

  const startDraft = async (
    slotId: string,
    gt: 'Masters' | 'Fusion World',
    filter: 'recent' | 'legacy',
    poolMode: 'collection' | 'all' = 'collection',
    costToDeduct = 0
  ) => {
    const existingSlot = careerData[slotId] || INITIAL_SLOT;
    const gradBaseSet = getGraduatedBaseSet(existingSlot.graduatedLeaders || []);
    const eligible = getEligibleLeaders(gt, filter, poolMode).filter(
      (c) => !gradBaseSet.has(c.id) && !gradBaseSet.has(c.cardNumber.split('_')[0])
    );

    const drafted: string[] = [];

    if (eligible.length < 20) {
      const targetCount = Math.min(5, eligible.length);
      const shuffled = [...eligible].sort(() => Math.random() - 0.5);
      const selectedColors = new Set<string>();
      const skipped: Card[] = [];

      for (const card of shuffled) {
        if (drafted.length >= targetCount) break;
        const baseColor = (card.color || '').split('/')[0].trim();
        if (!selectedColors.has(baseColor)) {
          drafted.push(card.id);
          selectedColors.add(baseColor);
        } else {
          skipped.push(card);
        }
      }
      for (const card of skipped) {
        if (drafted.length >= targetCount) break;
        drafted.push(card.id);
      }
    } else {
      const colors =
        gt === 'Fusion World'
          ? ['Red', 'Blue', 'Green', 'Yellow', 'Black']
          : ['Red', 'Blue', 'Green', 'Yellow', 'Black', 'Multi', 'White'];
      colors.forEach((col) => {
        const pool = eligible.filter((c) => c.color === col || (col === 'Multi' && c.color?.includes('/')));
        if (pool.length > 0) {
          const randomCard = pool[Math.floor(Math.random() * pool.length)];
          if (!drafted.includes(randomCard.id)) drafted.push(randomCard.id);
        }
      });
    }

    // FIX: Preserve graduatedLeaders, graduatedRecords, unlockedAchievements & recentOpponents on New Draft!
    const newSlot: CareerSlot = {
      ...INITIAL_SLOT,
      coins: Math.max(0, existingSlot.coins - costToDeduct),
      graduatedLeaders: existingSlot.graduatedLeaders || [],
      graduatedRecords: existingSlot.graduatedRecords || [],
      unlockedAchievements: existingSlot.unlockedAchievements || [],
      recentOpponents: existingSlot.recentOpponents || [],
      bestWinStreak: existingSlot.bestWinStreak || 0,
      gameType: gt,
      filter,
      poolMode,
      draftedLeaders: drafted,
      status: 'draft',
    };

    setShowStarMarket(false);
    setShowReserveMarket(false);
    setShowColorScout(false);
    setColorScoutOptions(null);
    await saveSlot(slotId, newSlot);
    setActiveSlotId(slotId);
  };

  const handleMulligan = async () => {
    if (!activeSlotId) return;
    const slot = careerData[activeSlotId];
    if (slot.mulliganUsed) return;

    const gradBaseSet = getGraduatedBaseSet(slot.graduatedLeaders || []);
    const eligible = getEligibleLeaders(slot.gameType, slot.filter, slot.poolMode || 'collection').filter(
      (c) => !gradBaseSet.has(c.id) && !gradBaseSet.has(c.cardNumber.split('_')[0])
    );

    let newDrafted: string[] = [];

    if (eligible.length < 20) {
      newDrafted = [...slot.lockedForMulligan];
      const targetCount = Math.min(5, eligible.length);
      const availablePool = eligible
        .filter((c) => !slot.lockedForMulligan.includes(c.id))
        .sort(() => Math.random() - 0.5);

      const lockedCards = slot.lockedForMulligan.map((id) => cardById.get(id)).filter(Boolean);
      const selectedColors = new Set(lockedCards.map((c) => (c!.color || '').split('/')[0].trim()));
      const skipped: Card[] = [];

      for (const card of availablePool) {
        if (newDrafted.length >= targetCount) break;
        const baseColor = (card.color || '').split('/')[0].trim();
        if (!selectedColors.has(baseColor)) {
          newDrafted.push(card.id);
          selectedColors.add(baseColor);
        } else {
          skipped.push(card);
        }
      }
      for (const card of skipped) {
        if (newDrafted.length >= targetCount) break;
        newDrafted.push(card.id);
      }
    } else {
      newDrafted = [...slot.draftedLeaders];
      slot.draftedLeaders.forEach((leaderId, index) => {
        if (!slot.lockedForMulligan.includes(leaderId)) {
          const card = cardById.get(leaderId);
          if (card) {
            const pool = eligible.filter((c) => c.color === card.color && c.id !== leaderId);
            if (pool.length > 0) {
              newDrafted[index] = pool[Math.floor(Math.random() * pool.length)].id;
            }
          }
        }
      });
    }

    await saveSlot(activeSlotId, {
      ...slot,
      draftedLeaders: newDrafted,
      mulliganUsed: true,
      lockedForMulligan: [],
    });
  };

  const toggleLock = (leaderId: string) => {
    if (!activeSlotId) return;
    const slot = careerData[activeSlotId];
    const locked = slot.lockedForMulligan.includes(leaderId)
      ? slot.lockedForMulligan.filter((id) => id !== leaderId)
      : [...slot.lockedForMulligan, leaderId];

    setCareerData((prev) => ({
      ...prev,
      [activeSlotId]: { ...slot, lockedForMulligan: locked },
    }));
  };

  const selectLeader = async (leaderId: string) => {
    if (!activeSlotId) return;
    const slot = careerData[activeSlotId];
    const discarded = slot.draftedLeaders.filter((id) => id !== leaderId);

    await saveSlot(activeSlotId, {
      ...slot,
      activeLeader: leaderId,
      discardedLeaders: discarded,
      activeChallenge: createRandomChallenge(leaderId),
      doubleWinActive: false,
      winStreak: 0,
      status: 'active',
    });
  };

  const registerMatch = async (result: 'win' | 'loss', type: 'test' | 'local' | 'regional', opponentId?: string) => {
    if (!activeSlotId) return;
    const slot = careerData[activeSlotId];

    let newWins = slot.wins;
    let newLosses = slot.losses;
    let coinsDelta = 0;
    let newLossStreak = slot.lossStreak;
    let newWinStreak = slot.winStreak || 0;
    let newBestWinStreak = slot.bestWinStreak || 0;
    let doubleWinActive = Boolean(slot.doubleWinActive);
    let usedDoubleBoost = false;
    let winDelta = 0;
    let completedChallengeNow = false;
    let nextChallenge: LeaderChallenge | null = slot.activeChallenge ? { ...slot.activeChallenge } : null;

    const bonusNotes: string[] = [];

    if (result === 'win') {
      const baseProgress = type === 'regional' ? 2 : 1;
      winDelta = doubleWinActive ? baseProgress * 2 : baseProgress;
      if (doubleWinActive) {
        usedDoubleBoost = true;
        doubleWinActive = false;
        bonusNotes.push(lang === 'es' ? 'Entrenamiento x2' : 'x2 Training');
      }

      const prevWins = newWins;
      newWins = Math.min(10, prevWins + winDelta);
      newLossStreak = 0;
      newWinStreak += 1;
      if (newWinStreak > newBestWinStreak) newBestWinStreak = newWinStreak;

      // Milestone coins crossed (1, 3, 5, 7)
      for (const milestone of [1, 3, 5, 7]) {
        if (prevWins < milestone && newWins >= milestone) {
          coinsDelta += 1;
        }
      }

      // Tournament weight bonus coins
      if (type === 'local') {
        coinsDelta += 1;
        bonusNotes.push(lang === 'es' ? '+1 Local' : '+1 Local');
      } else if (type === 'regional') {
        coinsDelta += 2;
        bonusNotes.push(lang === 'es' ? '+2 Regional' : '+2 Regional');
      }

      // Zenkai Streak bonus every 3 consecutive wins
      if (newWinStreak > 0 && newWinStreak % 3 === 0) {
        coinsDelta += 1;
        bonusNotes.push(lang === 'es' ? '🔥 Racha Zenkai +1' : '🔥 Zenkai Streak +1');
      }

      // Leader active challenge progress
      if (nextChallenge && !nextChallenge.completed) {
        let progressed = false;
        if (nextChallenge.kind === 'local_wins' && type === 'local') {
          nextChallenge.progress += 1;
          progressed = true;
        } else if (nextChallenge.kind === 'win_streak') {
          nextChallenge.progress = Math.max(nextChallenge.progress, newWinStreak);
          progressed = true;
        } else if (nextChallenge.kind === 'logged_wins' && opponentId) {
          nextChallenge.progress += 1;
          progressed = true;
        } else if (nextChallenge.kind === 'defeat_color' && opponentId && nextChallenge.targetColor) {
          const opp = cardById.get(opponentId);
          if (opp?.color?.includes(nextChallenge.targetColor)) {
            nextChallenge.progress += 1;
            progressed = true;
          }
        }
        if (progressed && nextChallenge.progress >= nextChallenge.target) {
          nextChallenge.progress = nextChallenge.target;
          nextChallenge.completed = true;
          completedChallengeNow = true;
          coinsDelta += nextChallenge.rewardCoins;
          bonusNotes.push(lang === 'es' ? `🎯 Reto +${nextChallenge.rewardCoins}` : `🎯 Contract +${nextChallenge.rewardCoins}`);
        }
      }

      // Graduation bonus
      if (newWins >= 10) {
        coinsDelta += 3;
      }
    } else {
      newLosses += 1;
      newLossStreak += 1;
      newWinStreak = 0;
      if (newLossStreak >= 5) {
        coinsDelta += 1;
        newLossStreak = 0;
        bonusNotes.push(lang === 'es' ? 'Moneda de piedad +1' : 'Pity coin +1');
      }
    }

    const match: MatchRecord = {
      result,
      type,
      date: new Date().toISOString(),
      opponentLeaderId: opponentId,
      winDelta,
      coinsDelta,
      usedDoubleBoost,
      completedChallenge: completedChallengeNow,
    };

    const nextMatches = [...slot.matches, match];
    const nextRecentOpponents = opponentId
      ? [opponentId, ...(slot.recentOpponents || []).filter((id) => id !== opponentId)].slice(0, 6)
      : slot.recentOpponents || [];

    const nextSlot: CareerSlot = {
      ...slot,
      wins: newWins,
      losses: newLosses,
      lossStreak: newLossStreak,
      winStreak: newWinStreak,
      bestWinStreak: newBestWinStreak,
      doubleWinActive,
      activeChallenge: nextChallenge,
      recentOpponents: nextRecentOpponents,
      coins: slot.coins + coinsDelta,
      matches: nextMatches,
      status: newWins >= 10 ? 'graduated' : 'active',
    };

    if (newWins >= 10 && slot.activeLeader) {
      const regionalWins = nextMatches.filter((m) => m.result === 'win' && m.type === 'regional').length;
      nextSlot.graduatedLeaders = [...slot.graduatedLeaders, slot.activeLeader];
      nextSlot.graduatedRecords = [
        ...(slot.graduatedRecords || []),
        {
          id: slot.activeLeader,
          matches: nextMatches,
          wins: newWins,
          losses: newLosses,
          isUndefeated: newLosses === 0,
          isElite: newLosses <= 2,
          regionalWins,
          graduatedAt: new Date().toISOString(),
        },
      ];
    }

    await saveSlot(activeSlotId, nextSlot);

    if (coinsDelta > 0 && newWins < 10) {
      const extra = bonusNotes.length > 0 ? ` (${bonusNotes.join(' · ')})` : '';
      showToast(
        lang === 'es'
          ? `+${coinsDelta} ${coinsDelta === 1 ? 'Moneda' : 'Monedas'}${extra}`
          : `+${coinsDelta} ${coinsDelta === 1 ? 'Coin' : 'Coins'}${extra}`
      );
    }
  };

  const handleUndoLastMatch = async () => {
    if (!activeSlotId) return;
    const slot = careerData[activeSlotId];
    if (!slot.matches || slot.matches.length === 0) return;

    const last = slot.matches[slot.matches.length - 1];
    const remaining = slot.matches.slice(0, -1);

    // Recalculate current win/loss streaks cleanly from remaining matches
    let winStreak = 0;
    for (let i = remaining.length - 1; i >= 0; i--) {
      if (remaining[i].result === 'win') winStreak++;
      else break;
    }
    let lossStreak = 0;
    for (let i = remaining.length - 1; i >= 0; i--) {
      if (remaining[i].result === 'loss') lossStreak++;
      else break;
    }

    const nextWins = Math.max(0, slot.wins - (last.result === 'win' ? last.winDelta || (last.type === 'regional' ? 2 : 1) : 0));
    const nextLosses = Math.max(0, slot.losses - (last.result === 'loss' ? 1 : 0));
    const nextCoins = Math.max(0, slot.coins - (last.coinsDelta || 0));

    let nextChallenge = slot.activeChallenge ? { ...slot.activeChallenge } : null;
    if (last.completedChallenge && nextChallenge) {
      nextChallenge.completed = false;
      nextChallenge.progress = Math.max(0, nextChallenge.progress - 1);
    }

    await saveSlot(activeSlotId, {
      ...slot,
      wins: nextWins,
      losses: nextLosses,
      coins: nextCoins,
      winStreak,
      lossStreak,
      doubleWinActive: last.usedDoubleBoost ? true : slot.doubleWinActive,
      activeChallenge: nextChallenge,
      matches: remaining,
    });

    setSelectedMatchDetail(null);
    showToast(lang === 'es' ? 'Última partida deshecha' : 'Last match undone');
  };

  const claimAchievement = async (achievementId: string) => {
    if (!activeSlotId) return;
    const slot = careerData[activeSlotId];
    const achievement = CAREER_ACHIEVEMENTS.find((a) => a.id === achievementId);
    if (!achievement) return;

    const unlocked = slot.unlockedAchievements || [];
    if (unlocked.includes(achievementId)) return;
    if (achievement.getProgress(slot, cards) < achievement.target) return;

    await saveSlot(activeSlotId, {
      ...slot,
      coins: slot.coins + achievement.rewardCoins,
      unlockedAchievements: [...unlocked, achievementId],
    });
    showToast(
      lang === 'es'
        ? `+${achievement.rewardCoins} Monedas reclamadas`
        : `+${achievement.rewardCoins} Coins claimed`
    );
  };

  // Tactical market items (Double Win Training & Senzu Bean)
  const buyTacticalItem = async (item: 'double_win' | 'senzu') => {
    if (!activeSlotId) return;
    const slot = careerData[activeSlotId];
    if (!slot.activeLeader || slot.coins < 2) return;

    if (item === 'double_win') {
      if (slot.doubleWinActive) return;
      await saveSlot(activeSlotId, {
        ...slot,
        coins: slot.coins - 2,
        doubleWinActive: true,
        status: 'active',
      });
      showToast(
        lang === 'es'
          ? '🎯 Entrenamiento Intensivo activo: ¡tu próxima victoria cuenta x2!'
          : '🎯 Intensive Training active: your next win counts x2!'
      );
      return;
    }

    if (item === 'senzu') {
      if (slot.losses <= 0) return;
      const nextMatches = [...slot.matches];
      let removedIdx = -1;
      for (let i = nextMatches.length - 1; i >= 0; i--) {
        if (nextMatches[i].result === 'loss') {
          removedIdx = i;
          break;
        }
      }
      if (removedIdx !== -1) nextMatches.splice(removedIdx, 1);

      await saveSlot(activeSlotId, {
        ...slot,
        coins: slot.coins - 2,
        losses: Math.max(0, slot.losses - 1),
        lossStreak: 0,
        matches: nextMatches,
        status: 'active',
      });
      showToast(
        lang === 'es'
          ? '🫘 Semilla Senzu usada: última derrota eliminada del historial'
          : '🫘 Senzu Bean used: last loss erased from record'
      );
    }
  };

  const rollColorScout = (colorId: string) => {
    if (!activeSlotId) return;
    const slot = careerData[activeSlotId];
    if (slot.coins < 3) return;

    const gradBaseSet = getGraduatedBaseSet(slot.graduatedLeaders || []);
    const eligible = getEligibleLeaders(slot.gameType, slot.filter, slot.poolMode || 'collection').filter(
      (c) =>
        !gradBaseSet.has(c.id) &&
        !gradBaseSet.has(c.cardNumber.split('_')[0]) &&
        c.id !== slot.activeLeader &&
        (c.color === colorId || c.color?.includes(colorId))
    );

    if (eligible.length === 0) {
      showToast(
        lang === 'es'
          ? 'No quedan líderes elegibles de ese color'
          : 'No eligible leaders left for that color'
      );
      return;
    }

    const picked = [...eligible]
      .sort(() => Math.random() - 0.5)
      .slice(0, 3)
      .map((c) => c.id);
    setColorScoutSelectedColor(colorId);
    setColorScoutOptions(picked);
  };

  const buyFromMarket = async (
    type: 'reserve' | 'color_scout' | 'star' | 'new_draft',
    leaderId?: string
  ) => {
    if (!activeSlotId) return;
    const slot = careerData[activeSlotId];

    if (type === 'new_draft') {
      if (slot.coins < 5) return;
      await startDraft(activeSlotId, slot.gameType, slot.filter, slot.poolMode || 'collection', 5);
      return;
    }

    const cost = type === 'reserve' ? 2 : type === 'color_scout' ? 3 : 5;
    if (slot.coins < cost || !leaderId) return;

    const newDiscarded =
      type === 'reserve' ? slot.discardedLeaders.filter((id) => id !== leaderId) : slot.discardedLeaders;

    await saveSlot(activeSlotId, {
      ...slot,
      coins: slot.coins - cost,
      activeLeader: leaderId,
      discardedLeaders: newDiscarded,
      activeChallenge: createRandomChallenge(leaderId),
      doubleWinActive: false,
      winStreak: 0,
      status: 'active',
      wins: 0,
      losses: 0,
      lossStreak: 0,
      matches: [],
    });

    setShowStarMarket(false);
    setShowReserveMarket(false);
    setShowColorScout(false);
    setColorScoutOptions(null);
    setColorScoutSelectedColor(null);
  };

  // HD 1200x675 Graduation / Hall of Fame PNG Card generator (zero-cost client-side canvas)
  const handleDownloadHofCardPng = (leader: Card, record: GraduatedRecord) => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 675;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const aura = DRAGON_AURA_STYLES[activeDragonAura] || DRAGON_AURA_STYLES.none;
      const matches = record.matches || [];
      const winsCount = record.wins ?? matches.filter((m) => m.result === 'win').length;
      const lossesCount = record.losses ?? matches.filter((m) => m.result === 'loss').length;
      const total = winsCount + lossesCount;
      const winRate = total > 0 ? Math.round((winsCount / total) * 100) : 100;
      const isUndefeated = record.isUndefeated ?? lossesCount === 0;
      const isElite = record.isElite ?? lossesCount <= 2;

      // Background
      const bg = ctx.createLinearGradient(0, 0, 1200, 675);
      bg.addColorStop(0, aura.canvasStops[0]);
      bg.addColorStop(0.55, aura.canvasStops[1]);
      bg.addColorStop(1, aura.canvasStops[2]);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1200, 675);

      const glow = ctx.createRadialGradient(600, 290, 40, 600, 290, 500);
      glow.addColorStop(0, isUndefeated ? 'rgba(251, 191, 36, 0.34)' : aura.auraHex);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 1200, 675);

      // Golden borders
      ctx.strokeStyle = isUndefeated ? '#FBBF24' : '#F97316';
      ctx.lineWidth = 5;
      ctx.strokeRect(26, 26, 1148, 623);
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(38, 38, 1124, 599);

      // Top badge
      ctx.fillStyle = 'rgba(251,191,36,0.16)';
      ctx.beginPath();
      ctx.roundRect(380, 66, 440, 40, 20);
      ctx.fill();
      ctx.strokeStyle = 'rgba(251,191,36,0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#FDE68A';
      ctx.font = '900 16px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ROAD TO GLORY · HALL OF FAME', 600, 92);

      // Seal
      const sealText = isUndefeated
        ? lang === 'es'
          ? '★ INVICTO · SALÓN DE LA FAMA ★'
          : '★ UNDEFEATED · HALL OF FAME ★'
        : isElite
        ? lang === 'es'
          ? '★ GRADUACIÓN ÉLITE ★'
          : '★ ELITE GRADUATION ★'
        : lang === 'es'
        ? 'LÍDER GRADUADO'
        : 'GRADUATED LEADER';

      ctx.fillStyle = '#FBBF24';
      ctx.font = 'italic 900 54px system-ui, -apple-system, sans-serif';
      ctx.fillText(sealText, 600, 188);

      // Leader name auto-fit
      const nameStr = leader.name.toUpperCase();
      let nameFont = 44;
      ctx.font = `900 ${nameFont}px system-ui, -apple-system, sans-serif`;
      while (ctx.measureText(nameStr).width > 1000 && nameFont > 24) {
        nameFont -= 2;
        ctx.font = `900 ${nameFont}px system-ui, -apple-system, sans-serif`;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(nameStr, 600, 262);

      ctx.fillStyle = '#FDBA74';
      ctx.font = '800 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(`${leader.cardNumber}  •  ${(leader.color || '').toUpperCase()}`, 600, 300);

      // 3 KPI cards
      const kpis = [
        {
          label: lang === 'es' ? 'RÉCORD' : 'RECORD',
          value: `${winsCount}V - ${lossesCount}D`,
          accent: '#34D399',
        },
        {
          label: 'WIN RATE',
          value: `${winRate}%`,
          accent: '#FBBF24',
        },
        {
          label: lang === 'es' ? 'PARTIDAS' : 'MATCHES',
          value: `${total}`,
          accent: '#60A5FA',
        },
      ];

      kpis.forEach((k, i) => {
        const bx = 170 + i * 300;
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.beginPath();
        ctx.roundRect(bx, 344, 260, 96, 18);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = k.accent;
        ctx.font = '800 14px system-ui, -apple-system, sans-serif';
        ctx.fillText(k.label, bx + 130, 376);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 32px system-ui, -apple-system, sans-serif';
        ctx.fillText(k.value, bx + 130, 418);
      });

      // Player line
      ctx.fillStyle = 'rgba(255,255,255,0.86)';
      ctx.font = '700 22px system-ui, -apple-system, sans-serif';
      const playerLabel = userName || (lang === 'es' ? 'Jugador' : 'Player');
      ctx.fillText(
        lang === 'es' ? `Entrenado por ${playerLabel}` : `Trained by ${playerLabel}`,
        600,
        506
      );

      // Footer
      const dateStr = (record.graduatedAt ? new Date(record.graduatedAt) : new Date()).toLocaleDateString(
        lang === 'es' ? 'es-ES' : 'en-US',
        { year: 'numeric', month: 'short', day: 'numeric' }
      );
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '800 15px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('DBSTRACKER.COM · ROAD TO GLORY', 72, 605);
      ctx.textAlign = 'right';
      ctx.fillText(dateStr.toUpperCase(), 1128, 605);

      const link = document.createElement('a');
      link.download = `DBS_RoadToGlory_${leader.cardNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      setDownloadedCardId(leader.id);
      window.setTimeout(() => setDownloadedCardId(null), 2600);
    } catch (err) {
      console.error('Error creating graduation PNG:', err);
    }
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-white/60">
          <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-bold uppercase tracking-widest">
            {lang === 'es' ? 'Cargando Road to Glory...' : 'Loading Road to Glory...'}
          </span>
        </div>
      );
    }

    if (activeSlotId && careerData[activeSlotId]) {
      const slot = careerData[activeSlotId];
      const unclaimedCount = getUnclaimedAchievementsCount(slot);

      /* ==================== DRAFT SCREEN ==================== */
      if (slot.status === 'draft') {
        const gradBaseSet = getGraduatedBaseSet(slot.graduatedLeaders || []);
        const eligible = getEligibleLeaders(slot.gameType, slot.filter, slot.poolMode || 'collection').filter(
          (c) => !gradBaseSet.has(c.id) && !gradBaseSet.has(c.cardNumber.split('_')[0])
        );
        const isLowCollection = eligible.length < 20;

        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <button
                onClick={() => setActiveSlotId(null)}
                className="text-white/60 hover:text-white flex items-center gap-2 text-sm font-bold cursor-pointer"
              >
                <X size={18} /> {lang === 'es' ? 'Volver a Ranuras' : 'Back to Slots'}
              </button>
              <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-white/5 border border-white/10 text-orange-300">
                {slot.poolMode === 'all'
                  ? lang === 'es'
                    ? 'Pool: Catálogo Completo'
                    : 'Pool: Full Catalog'
                  : lang === 'es'
                  ? 'Pool: Mi Colección'
                  : 'Pool: My Collection'}
              </span>
            </div>

            {slot.draftedLeaders.length === 0 ? (
              <div className="bg-[#1a1a1a] border border-orange-500/30 rounded-3xl p-8 text-center space-y-4 max-w-lg mx-auto">
                <Trophy className="w-12 h-12 text-orange-400 mx-auto" />
                <h3 className="text-xl font-black text-white">
                  {lang === 'es' ? 'No hay líderes disponibles en tu colección' : 'No eligible leaders in your collection'}
                </h3>
                <p className="text-sm text-white/60">
                  {lang === 'es'
                    ? 'Aún no has marcado líderes de este formato en tu colección (o ya los has graduado todos). Puedes jugar usando el catálogo completo de líderes.'
                    : 'You have not marked any leaders for this format yet (or already graduated all of them). You can play using the full leader catalog instead.'}
                </p>
                <button
                  onClick={() => startDraft(activeSlotId, slot.gameType, slot.filter, 'all', 0)}
                  className="px-6 py-3 bg-orange-500 hover:bg-orange-400 text-white font-black rounded-xl text-sm uppercase tracking-wider cursor-pointer shadow-lg"
                >
                  {lang === 'es' ? 'Hacer Draft con Catálogo Completo' : 'Draft from Full Catalog'}
                </button>
              </div>
            ) : (
              <>
                {isLowCollection && (
                  <div className="bg-yellow-500/10 border border-yellow-500/30 p-4 rounded-xl flex items-start gap-3 text-xs sm:text-sm text-yellow-200">
                    <span className="text-lg leading-none">ℹ️</span>
                    <p>
                      {lang === 'es'
                        ? 'Hay menos de 20 líderes disponibles en este pool. El draft se ha adaptado mostrando hasta 5 opciones con variedad de colores.'
                        : 'Fewer than 20 eligible leaders in this pool. The draft adapted to show up to 5 options with color variety.'}
                    </p>
                  </div>
                )}

                <div className="text-center space-y-1.5">
                  <h2 className="text-2xl sm:text-3xl font-black text-white uppercase italic tracking-tight">
                    {lang === 'es' ? 'El Gran Draft' : 'The Grand Draft'}
                  </h2>
                  <p className="text-xs sm:text-sm text-white/60">
                    {lang === 'es'
                      ? 'Elige tu Líder inicial o bloquea con el candado los que quieras mantener antes de hacer Mulligan.'
                      : 'Pick your starting Leader, or lock the ones you want to keep before using your Mulligan.'}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                  {slot.draftedLeaders.map((id, i) => {
                    const card = cardById.get(id);
                    const isLocked = slot.lockedForMulligan.includes(id);
                    if (!card) return <div key={i} className="aspect-[2.5/3.5] bg-white/5 rounded-xl animate-pulse" />;

                    return (
                      <div key={card.id + i} className="relative group flex flex-col gap-2">
                        <div className="relative rounded-xl overflow-hidden border-2 border-white/10 group-hover:border-orange-500/70 transition-all shadow-lg">
                          <img
                            src={getOptimizedCardImageUrl(card.imageUrl, 360)}
                            onError={(e) => handleCardImageError(e, card)}
                            alt={card.name}
                            className="w-full h-auto block"
                          />

                          {!slot.mulliganUsed && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleLock(card.id);
                              }}
                              title={lang === 'es' ? 'Bloquear para Mulligan' : 'Lock for Mulligan'}
                              className={`absolute top-2 right-2 p-2 rounded-full text-white shadow-lg z-10 transition-colors cursor-pointer ${
                                isLocked
                                  ? 'bg-red-600 hover:bg-red-700'
                                  : 'bg-black/65 hover:bg-black/90 border border-white/20'
                              }`}
                            >
                              {isLocked ? <Lock size={15} /> : <Unlock size={15} />}
                            </button>
                          )}

                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity hidden sm:flex flex-col items-center justify-center gap-3">
                            <button
                              onClick={() => selectLeader(card.id)}
                              className="px-5 py-2.5 rounded-xl bg-orange-500 font-black text-white shadow-xl hover:bg-orange-400 cursor-pointer uppercase text-xs tracking-wider"
                            >
                              {lang === 'es' ? 'Elegir Líder' : 'Pick Leader'}
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 px-1">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white truncate">{card.name}</p>
                            <p className="text-[10px] text-white/40 font-mono">{card.cardNumber}</p>
                          </div>
                          <button
                            onClick={() => selectLeader(card.id)}
                            className="sm:hidden px-3 py-1.5 rounded-lg bg-orange-500 text-white font-black text-[10px] uppercase shrink-0"
                          >
                            {lang === 'es' ? 'Elegir' : 'Pick'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {!slot.mulliganUsed && (
                  <div className="flex justify-center pt-4">
                    <button
                      onClick={handleMulligan}
                      className="px-7 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black text-sm rounded-xl shadow-lg flex items-center gap-2 hover:scale-[1.03] transition-transform cursor-pointer"
                    >
                      <RefreshCw size={16} />
                      {lang === 'es' ? 'Mulligan Selectivo (1 uso)' : 'Selective Mulligan (1 use)'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        );
      }

      /* ==================== ACTIVE / MARKET / GRADUATED ==================== */
      if (slot.status === 'active' || slot.status === 'market' || slot.status === 'graduated') {
        const activeCard = slot.activeLeader ? cardById.get(slot.activeLeader) : undefined;
        const deckHref = normalizeExternalUrl(slot.deckUrl);
        const lastGradRecord =
          slot.graduatedRecords && slot.graduatedRecords.length > 0
            ? slot.graduatedRecords[slot.graduatedRecords.length - 1]
            : null;
        const eligibleStarLeaders = getEligibleLeaders(
          slot.gameType,
          slot.filter,
          slot.poolMode || 'collection'
        ).filter((c) => {
          const gradSet = getGraduatedBaseSet(slot.graduatedLeaders || []);
          if (gradSet.has(c.id) || gradSet.has(c.cardNumber.split('_')[0])) return false;
          if (starSearchColor !== 'Todos' && !c.color?.includes(starSearchColor)) return false;
          if (
            starSearchQuery.trim() &&
            !c.name.toLowerCase().includes(starSearchQuery.toLowerCase()) &&
            !c.cardNumber.toLowerCase().includes(starSearchQuery.toLowerCase())
          ) {
            return false;
          }
          return true;
        });

        const scoutColors =
          slot.gameType === 'Fusion World'
            ? COLOR_OPTIONS_BASE
            : [
                ...COLOR_OPTIONS_BASE,
                { id: 'White', es: 'Blanco', en: 'White', pill: 'bg-white/20 text-white border-white/40' },
              ];

        return (
          <div className="space-y-6">
            {/* Top Bar */}
            <div className="flex flex-wrap justify-between items-center gap-3 bg-[#1a1a1a] px-4 py-3.5 rounded-2xl border border-white/10">
              <button
                onClick={() => {
                  setActiveSlotId(null);
                  setIsFlipped(false);
                }}
                className="text-white/70 hover:text-white flex items-center gap-2 text-xs sm:text-sm font-bold cursor-pointer"
              >
                ← {lang === 'es' ? 'Ranuras de Carrera' : 'Career Slots'}
              </button>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setIsStatsModalOpen(true)}
                  className="flex items-center gap-1.5 text-[11px] font-black text-orange-400 hover:text-orange-300 uppercase tracking-wider bg-orange-500/10 px-3 py-1.5 rounded-xl border border-orange-500/20 cursor-pointer"
                >
                  <BarChart2 size={14} /> {lang === 'es' ? 'Stats' : 'Stats'}
                </button>
                <button
                  onClick={() => setIsAchievementsModalOpen(true)}
                  className="relative flex items-center gap-1.5 text-[11px] font-black text-yellow-400 hover:text-yellow-300 uppercase tracking-wider bg-yellow-500/10 px-3 py-1.5 rounded-xl border border-yellow-500/25 cursor-pointer"
                >
                  <Award size={14} /> {lang === 'es' ? 'Logros' : 'Awards'}
                  {unclaimedCount > 0 && (
                    <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-amber-400 text-black text-[9px] font-black leading-none animate-pulse">
                      {unclaimedCount}
                    </span>
                  )}
                </button>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 font-black text-sm">
                  <Coins size={15} />
                  <span>{slot.coins}</span>
                </div>
              </div>
            </div>

            {slot.status === 'graduated' ? (
              /* ==================== GRADUATION CELEBRATION ==================== */
              <div className="relative bg-gradient-to-b from-[#211a0a] via-[#171618] to-[#121214] p-7 sm:p-10 rounded-3xl border-2 border-yellow-400/60 flex flex-col items-center justify-center text-center shadow-[0_0_60px_rgba(234,179,8,0.22)] overflow-hidden">
                {/* Golden Confetti */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                  {CONFETTI_PIECES.map((c) => (
                    <motion.span
                      key={c.id}
                      style={{ left: c.left }}
                      initial={{ y: -20, opacity: 0, rotate: 0 }}
                      animate={{ y: 560, opacity: [0, 1, 1, 0], rotate: c.rotateEnd }}
                      transition={{ repeat: Infinity, duration: c.duration, delay: c.delay, ease: 'linear' }}
                      className={`absolute top-0 w-2 h-3.5 rounded-sm ${c.color}`}
                    />
                  ))}
                </div>

                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="relative z-10 flex flex-col items-center max-w-xl"
                >
                  <Trophy className="w-16 h-16 text-yellow-400 mb-3 drop-shadow-[0_0_20px_rgba(250,204,21,0.5)]" />
                  <div className="flex flex-wrap justify-center gap-2 mb-3">
                    <span className="px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase tracking-widest">
                      +3 {lang === 'es' ? 'Monedas de Graduación' : 'Graduation Coins'}
                    </span>
                    {slot.losses === 0 ? (
                      <span className="px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-200 text-black text-[10px] font-black uppercase tracking-widest flex items-center gap-1">
                        <Crown size={11} /> {lang === 'es' ? 'INVICTO (10-0)' : 'UNDEFEATED (10-0)'}
                      </span>
                    ) : slot.losses <= 2 ? (
                      <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black uppercase tracking-widest">
                        ★ {lang === 'es' ? 'GRADUACIÓN ÉLITE' : 'ELITE GRADUATION'}
                      </span>
                    ) : null}
                  </div>

                  <h2 className="text-3xl sm:text-5xl font-black text-white italic uppercase mb-2">
                    {lang === 'es' ? '¡Líder Graduado!' : 'Leader Graduated!'}
                  </h2>
                  <p className="text-sm sm:text-base text-white/70 mb-6">
                    {lang === 'es'
                      ? `${activeCard?.name || 'Tu líder'} entra al Salón de la Fama con un récord de ${slot.wins}V - ${slot.losses}D.`
                      : `${activeCard?.name || 'Your leader'} enters the Hall of Fame with a ${slot.wins}W - ${slot.losses}L record.`}
                  </p>

                  {activeCard && (
                    <div className="w-44 sm:w-48 mb-6 rounded-2xl overflow-hidden shadow-2xl border-2 border-yellow-400/70">
                      <img
                        src={getOptimizedCardImageUrl(activeCard.imageUrl, 400)}
                        onError={(e) => handleCardImageError(e, activeCard)}
                        alt={activeCard.name}
                        className="w-full h-auto"
                      />
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                    {activeCard && lastGradRecord && (
                      <button
                        onClick={() => handleDownloadHofCardPng(activeCard, lastGradRecord)}
                        className="px-6 py-3.5 bg-white/10 hover:bg-white/15 border border-amber-400/40 text-amber-200 font-black text-xs uppercase tracking-wider rounded-2xl flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {downloadedCardId === activeCard.id ? <Check size={16} /> : <Download size={16} />}
                        {downloadedCardId === activeCard.id
                          ? lang === 'es'
                            ? '¡Tarjeta guardada!'
                            : 'Card saved!'
                          : lang === 'es'
                          ? 'Descargar Tarjeta PNG'
                          : 'Download PNG Card'}
                      </button>
                    )}
                    <button
                      onClick={() => {
                        saveSlot(activeSlotId, {
                          ...slot,
                          activeLeader: null,
                          activeChallenge: null,
                          doubleWinActive: false,
                          wins: 0,
                          losses: 0,
                          lossStreak: 0,
                          winStreak: 0,
                          matches: [],
                          status: 'market',
                        });
                      }}
                      className="px-8 py-3.5 bg-gradient-to-r from-amber-400 to-yellow-300 text-black font-black text-sm uppercase tracking-wider rounded-2xl hover:brightness-110 transition-all shadow-lg cursor-pointer"
                    >
                      {lang === 'es' ? 'Ir al Mercado →' : 'Go to Market →'}
                    </button>
                  </div>
                </motion.div>
              </div>
            ) : slot.status === 'market' ? (
              /* ==================== TACTICAL & LEADER MARKET ==================== */
              <div className="space-y-6">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <h2 className="text-2xl font-black text-white uppercase italic">
                      {lang === 'es' ? 'Mercado de Road to Glory' : 'Road to Glory Market'}
                    </h2>
                    <p className="text-xs text-white/50">
                      {lang === 'es'
                        ? 'Invierte tus monedas en mejoras tácticas para tu líder actual o ficha un nuevo líder.'
                        : 'Spend coins on tactical upgrades for your current leader or sign a new leader.'}
                    </p>
                  </div>
                  {slot.activeLeader && (
                    <button
                      onClick={() => {
                        setShowStarMarket(false);
                        setShowReserveMarket(false);
                        setShowColorScout(false);
                        saveSlot(activeSlotId, { ...slot, status: 'active' });
                      }}
                      className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-black uppercase text-white cursor-pointer"
                    >
                      {lang === 'es' ? 'Volver al Líder' : 'Back to Leader'}
                    </button>
                  )}
                </div>

                {/* Tactical Items (only when you have an active leader) */}
                {slot.activeLeader && (
                  <div className="space-y-3">
                    <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-orange-400 flex items-center gap-1.5">
                      <Zap size={13} />
                      {lang === 'es' ? 'Objetos Tácticos (Líder actual)' : 'Tactical Items (Current Leader)'}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="bg-[#1a1a1a] p-5 rounded-2xl border border-orange-500/25 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="p-3 rounded-xl bg-orange-500/15 text-orange-400 shrink-0">
                            <Target size={22} />
                          </div>
                          <div>
                            <h4 className="font-black text-white text-sm">
                              {lang === 'es' ? 'Entrenamiento Intensivo' : 'Intensive Training'}
                            </h4>
                            <p className="text-xs text-white/55 mt-0.5">
                              {lang === 'es'
                                ? 'Tu próxima victoria cuenta doble progreso (×2).'
                                : 'Your next win counts for double progress (×2).'}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => buyTacticalItem('double_win')}
                          disabled={slot.coins < 2 || Boolean(slot.doubleWinActive)}
                          className={`px-4 py-2.5 rounded-xl font-black text-xs shrink-0 transition-colors ${
                            slot.doubleWinActive
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-default'
                              : slot.coins >= 2
                              ? 'bg-orange-500 hover:bg-orange-400 text-white cursor-pointer'
                              : 'bg-white/10 text-white/40 cursor-not-allowed'
                          }`}
                        >
                          {slot.doubleWinActive
                            ? lang === 'es'
                              ? 'ACTIVO'
                              : 'ACTIVE'
                            : lang === 'es'
                            ? '2 Monedas'
                            : '2 Coins'}
                        </button>
                      </div>

                      <div className="bg-[#1a1a1a] p-5 rounded-2xl border border-emerald-500/25 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="p-3 rounded-xl bg-emerald-500/15 text-emerald-400 shrink-0">
                            <Shield size={22} />
                          </div>
                          <div>
                            <h4 className="font-black text-white text-sm">
                              {lang === 'es' ? 'Semilla Senzu' : 'Senzu Bean'}
                            </h4>
                            <p className="text-xs text-white/55 mt-0.5">
                              {lang === 'es'
                                ? 'Elimina tu última derrota del historial (clave para Graduación Élite).'
                                : 'Erases your last loss from this leader’s record (great for Elite runs).'}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => buyTacticalItem('senzu')}
                          disabled={slot.coins < 2 || slot.losses <= 0}
                          className={`px-4 py-2.5 rounded-xl font-black text-xs shrink-0 transition-colors ${
                            slot.coins >= 2 && slot.losses > 0
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-black cursor-pointer'
                              : 'bg-white/10 text-white/40 cursor-not-allowed'
                          }`}
                        >
                          {slot.losses <= 0
                            ? lang === 'es'
                              ? 'Sin derrotas'
                              : 'No losses'
                            : lang === 'es'
                            ? '2 Monedas'
                            : '2 Coins'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Leader Signings */}
                <div className="space-y-3">
                  <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-amber-300 flex items-center gap-1.5">
                    <Sparkles size={13} />
                    {lang === 'es' ? 'Fichaje de Nuevo Líder' : 'Sign a New Leader'}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Banquillo */}
                    <div className="bg-[#1a1a1a] p-5 rounded-2xl border border-white/10 space-y-4 text-center flex flex-col justify-between">
                      <div>
                        <History className="w-10 h-10 mx-auto text-blue-400 mb-3" />
                        <h4 className="text-base font-black text-white">{lang === 'es' ? 'Banquillo' : 'Bench'}</h4>
                        <p className="text-xs text-white/55 mt-1">
                          {lang === 'es'
                            ? `Recupera un líder descartado en tu último draft (${slot.discardedLeaders.length} disp.).`
                            : `Recover a leader discarded in your last draft (${slot.discardedLeaders.length} avail.).`}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setShowReserveMarket(!showReserveMarket);
                          setShowStarMarket(false);
                          setShowColorScout(false);
                        }}
                        disabled={slot.coins < 2 || slot.discardedLeaders.length === 0}
                        className={`w-full py-2.5 rounded-xl font-black text-xs uppercase transition-colors ${
                          slot.coins >= 2 && slot.discardedLeaders.length > 0
                            ? 'bg-blue-600/25 text-blue-300 hover:bg-blue-600/35 border border-blue-500/30 cursor-pointer'
                            : 'bg-white/10 text-white/40 cursor-not-allowed'
                        }`}
                      >
                        {lang === 'es' ? '2 Monedas' : '2 Coins'}
                      </button>
                    </div>

                    {/* Ojeador por Color (picks 3 to choose 1!) */}
                    <div className="bg-[#1a1a1a] p-5 rounded-2xl border border-emerald-500/25 space-y-4 text-center flex flex-col justify-between">
                      <div>
                        <Palette className="w-10 h-10 mx-auto text-emerald-400 mb-3" />
                        <h4 className="text-base font-black text-white">
                          {lang === 'es' ? 'Ojeador por Color' : 'Color Scout'}
                        </h4>
                        <p className="text-xs text-white/55 mt-1">
                          {lang === 'es'
                            ? 'Elige un color y te revela 3 líderes al azar para escoger 1.'
                            : 'Pick a color and reveal 3 random leaders to choose 1.'}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setShowColorScout(!showColorScout);
                          setShowStarMarket(false);
                          setShowReserveMarket(false);
                        }}
                        disabled={slot.coins < 3}
                        className={`w-full py-2.5 rounded-xl font-black text-xs uppercase transition-colors ${
                          slot.coins >= 3
                            ? 'bg-emerald-500/25 text-emerald-300 hover:bg-emerald-500/35 border border-emerald-500/30 cursor-pointer'
                            : 'bg-white/10 text-white/40 cursor-not-allowed'
                        }`}
                      >
                        {lang === 'es' ? '3 Monedas' : '3 Coins'}
                      </button>
                    </div>

                    {/* Fichaje Estrella (with search + color filter) */}
                    <div className="bg-[#1a1a1a] p-5 rounded-2xl border border-yellow-500/35 space-y-4 text-center shadow-[0_0_20px_rgba(234,179,8,0.08)] flex flex-col justify-between">
                      <div>
                        <Trophy className="w-10 h-10 mx-auto text-yellow-400 mb-3" />
                        <h4 className="text-base font-black text-white">
                          {lang === 'es' ? 'Fichaje Estrella' : 'Star Signing'}
                        </h4>
                        <p className="text-xs text-white/55 mt-1">
                          {lang === 'es'
                            ? 'Elige a dedo cualquier líder disponible con buscador y filtro.'
                            : 'Hand-pick any eligible leader with search and color filter.'}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setShowStarMarket(!showStarMarket);
                          setShowReserveMarket(false);
                          setShowColorScout(false);
                        }}
                        disabled={slot.coins < 5}
                        className={`w-full py-2.5 rounded-xl font-black text-xs uppercase transition-colors ${
                          slot.coins >= 5
                            ? 'bg-yellow-500 text-black hover:bg-yellow-400 cursor-pointer'
                            : 'bg-white/10 text-white/40 cursor-not-allowed'
                        }`}
                      >
                        {lang === 'es' ? '5 Monedas' : '5 Coins'}
                      </button>
                    </div>

                    {/* Nuevo Draft (preserves HOF & achievements!) */}
                    <div className="bg-[#1a1a1a] p-5 rounded-2xl border border-purple-500/35 space-y-4 text-center flex flex-col justify-between">
                      <div>
                        <RefreshCw className="w-10 h-10 mx-auto text-purple-400 mb-3" />
                        <h4 className="text-base font-black text-white">
                          {lang === 'es' ? 'Nuevo Draft' : 'New Draft'}
                        </h4>
                        <p className="text-xs text-white/55 mt-1">
                          {lang === 'es'
                            ? 'Genera un draft nuevo conservando tu Salón de la Fama y logros.'
                            : 'Roll a fresh draft while keeping your Hall of Fame & awards.'}
                        </p>
                      </div>
                      <button
                        onClick={() => buyFromMarket('new_draft')}
                        disabled={slot.coins < 5}
                        className={`w-full py-2.5 rounded-xl font-black text-xs uppercase transition-colors ${
                          slot.coins >= 5
                            ? 'bg-purple-500 text-white hover:bg-purple-400 cursor-pointer'
                            : 'bg-white/10 text-white/40 cursor-not-allowed'
                        }`}
                      >
                        {lang === 'es' ? '5 Monedas' : '5 Coins'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Color Scout Drawer */}
                {showColorScout && (
                  <div className="bg-[#1a1a1a] p-5 rounded-2xl border border-emerald-500/35 space-y-4">
                    <h4 className="text-sm font-black text-emerald-300 uppercase">
                      {lang === 'es' ? '1. Elige el color del Ojeador' : '1. Pick a color to scout'}
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {scoutColors.map((col) => (
                        <button
                          key={col.id}
                          onClick={() => rollColorScout(col.id)}
                          className={`px-4 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                            colorScoutSelectedColor === col.id
                              ? 'bg-emerald-500 text-black border-emerald-300'
                              : `${col.pill} hover:brightness-125`
                          }`}
                        >
                          {col[lang]}
                        </button>
                      ))}
                    </div>

                    {colorScoutOptions && colorScoutOptions.length > 0 && (
                      <div className="space-y-3 pt-2 border-t border-white/10">
                        <p className="text-xs font-bold text-white/70">
                          {lang === 'es'
                            ? '2. Elige 1 de estos líderes encontrados (se cobrarán 3 monedas al confirmar):'
                            : '2. Choose 1 of the scouted leaders (3 coins charged upon selection):'}
                        </p>
                        <div className="grid grid-cols-3 gap-4 max-w-xl">
                          {colorScoutOptions.map((lid) => {
                            const leader = cardById.get(lid);
                            if (!leader) return null;
                            return (
                              <button
                                key={lid}
                                onClick={() => buyFromMarket('color_scout', lid)}
                                className="group relative rounded-xl overflow-hidden border-2 border-emerald-500/30 hover:border-emerald-400 transition-all cursor-pointer text-left bg-black/40"
                              >
                                <img
                                  src={getOptimizedCardImageUrl(leader.imageUrl, 320)}
                                  onError={(e) => handleCardImageError(e, leader)}
                                  alt={leader.name}
                                  className="w-full h-auto"
                                />
                                <div className="p-2">
                                  <p className="text-[11px] font-bold text-white truncate">{leader.name}</p>
                                  <span className="text-[9px] font-black uppercase text-emerald-400">
                                    {lang === 'es' ? 'Fichar (3🪙)' : 'Sign (3🪙)'}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Star Signing Drawer with Search + Color Filter */}
                {showStarMarket && (
                  <div className="bg-[#1a1a1a] p-5 rounded-2xl border border-yellow-500/35 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <h4 className="text-base font-black text-yellow-300 uppercase">
                        {lang === 'es' ? 'Selecciona tu Fichaje Estrella' : 'Select your Star Signing'}
                      </h4>
                      <div className="relative w-full sm:w-64">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                        <input
                          type="text"
                          value={starSearchQuery}
                          onChange={(e) => setStarSearchQuery(e.target.value)}
                          placeholder={lang === 'es' ? 'Buscar nombre o código...' : 'Search name or code...'}
                          className="w-full bg-black/50 border border-white/10 rounded-xl py-2 pl-9 pr-3 text-xs text-white outline-none focus:border-yellow-500/50"
                        />
                      </div>
                    </div>

                    <div className="flex gap-1.5 overflow-x-auto pb-1">
                      <button
                        onClick={() => setStarSearchColor('Todos')}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-black cursor-pointer shrink-0 ${
                          starSearchColor === 'Todos' ? 'bg-yellow-500 text-black' : 'bg-white/5 text-white/60 hover:text-white'
                        }`}
                      >
                        {lang === 'es' ? 'Todos' : 'All'}
                      </button>
                      {COLOR_OPTIONS_BASE.map((c) => (
                        <button
                          key={c.id}
                          onClick={() => setStarSearchColor(c.id)}
                          className={`px-3 py-1.5 rounded-lg text-[11px] font-black cursor-pointer shrink-0 ${
                            starSearchColor === c.id ? 'bg-yellow-500 text-black' : 'bg-white/5 text-white/60 hover:text-white'
                          }`}
                        >
                          {c[lang]}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3 max-h-[380px] overflow-y-auto pr-1 custom-scrollbar">
                      {eligibleStarLeaders.map((leader) => (
                        <button
                          key={leader.id}
                          onClick={() => buyFromMarket('star', leader.id)}
                          className="relative group rounded-xl overflow-hidden border-2 border-transparent hover:border-yellow-400 transition-colors cursor-pointer bg-black/40"
                        >
                          <img
                            src={getOptimizedCardImageUrl(leader.imageUrl, 260)}
                            onError={(e) => handleCardImageError(e, leader)}
                            alt={leader.name}
                            loading="lazy"
                            className="w-full h-auto"
                          />
                          <div className="absolute inset-0 bg-black/65 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <span className="text-yellow-300 font-black text-xs uppercase">
                              {lang === 'es' ? 'Fichar' : 'Sign'}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Bench Drawer */}
                {showReserveMarket && (
                  <div className="bg-[#1a1a1a] p-5 rounded-2xl border border-blue-500/35 space-y-4">
                    <h4 className="text-base font-black text-blue-300 uppercase">
                      {lang === 'es' ? 'Líderes en el Banquillo' : 'Bench Leaders'}
                    </h4>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3 max-h-[360px] overflow-y-auto pr-1">
                      {slot.discardedLeaders.map((leaderId) => {
                        const leader = cardById.get(leaderId);
                        if (!leader) return null;
                        return (
                          <button
                            key={leader.id}
                            onClick={() => buyFromMarket('reserve', leader.id)}
                            className="relative group rounded-xl overflow-hidden border-2 border-transparent hover:border-blue-400 transition-colors cursor-pointer"
                          >
                            <img
                              src={getOptimizedCardImageUrl(leader.imageUrl, 260)}
                              onError={(e) => handleCardImageError(e, leader)}
                              alt={leader.name}
                              className="w-full h-auto"
                            />
                            <div className="absolute inset-0 bg-black/65 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                              <span className="text-blue-300 font-black text-xs uppercase">
                                {lang === 'es' ? 'Fichar' : 'Sign'}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* ==================== ACTIVE LEADER DASHBOARD ==================== */
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                {/* Left column: Leader card + Decklist */}
                <div className="md:col-span-4 space-y-4">
                  {activeCard ? (
                    <div className="relative group">
                      <img
                        src={getOptimizedCardImageUrl(
                          isFlipped && activeCard.backImageUrl ? activeCard.backImageUrl : activeCard.imageUrl,
                          480
                        )}
                        onError={(e) => handleCardImageError(e, activeCard)}
                        alt={activeCard.name}
                        className={`w-full rounded-2xl shadow-2xl border-4 transition-all ${
                          (slot.winStreak || 0) >= 3
                            ? 'border-amber-400/80 shadow-[0_0_35px_rgba(251,191,36,0.3)]'
                            : 'border-orange-500/25'
                        }`}
                      />
                      {activeCard.backImageUrl && (
                        <button
                          onClick={() => setIsFlipped((prev) => !prev)}
                          className="absolute top-3 right-3 bg-black/80 text-white p-2.5 rounded-full hover:bg-black transition-colors border border-white/20 shadow-lg cursor-pointer"
                          title={lang === 'es' ? 'Voltear Líder' : 'Flip Leader'}
                        >
                          <RefreshCw size={18} />
                        </button>
                      )}
                      {/* Active Status Badges */}
                      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap gap-1.5 pointer-events-none">
                        {(slot.winStreak || 0) >= 2 && (
                          <span className="px-2.5 py-1 rounded-full bg-black/85 border border-amber-400/60 text-amber-300 text-[10px] font-black uppercase flex items-center gap-1">
                            <Flame size={12} className="text-orange-400" />
                            {lang === 'es' ? `Racha ×${slot.winStreak}` : `Streak ×${slot.winStreak}`}
                          </span>
                        )}
                        {slot.doubleWinActive && (
                          <span className="px-2.5 py-1 rounded-full bg-orange-500 text-white text-[10px] font-black uppercase flex items-center gap-1 shadow-md">
                            <Target size={11} /> {lang === 'es' ? 'Próx. Victoria ×2' : 'Next Win ×2'}
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="aspect-[2.5/3.5] bg-white/5 rounded-2xl animate-pulse" />
                  )}

                  {/* Decklist URL with clickable Open link */}
                  <div className="bg-[#1a1a1a] p-4 rounded-2xl border border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] text-white/45 font-black uppercase tracking-wider">
                        {lang === 'es' ? 'Enlace de tu Mazo (Decklist)' : 'Your Decklist URL'}
                      </label>
                      {deckHref && (
                        <a
                          href={deckHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] font-black text-orange-400 hover:text-orange-300 flex items-center gap-1 uppercase"
                        >
                          {lang === 'es' ? 'Abrir' : 'Open'} <ExternalLink size={11} />
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-2 bg-black/40 border border-white/10 rounded-xl px-3 py-2">
                      <LinkIcon className="text-white/40 shrink-0" size={14} />
                      <input
                        type="url"
                        value={slot.deckUrl}
                        onChange={(e) => saveSlot(activeSlotId, { ...slot, deckUrl: e.target.value })}
                        placeholder="https://deckplanet.net/..."
                        className="bg-transparent text-xs text-white flex-1 outline-none min-w-0"
                      />
                    </div>
                  </div>
                </div>

                {/* Right column: Progress, Active Contract, History, HOF, Market */}
                <div className="md:col-span-8 space-y-5">
                  {/* Progress Hero */}
                  <div className="bg-[#1a1a1a] p-6 sm:p-8 rounded-3xl border border-white/10 flex flex-col items-center text-center">
                    <p className="text-[11px] font-black uppercase tracking-[0.2em] text-orange-400 mb-1">
                      {activeCard?.name || (lang === 'es' ? 'Líder Activo' : 'Active Leader')}
                    </p>
                    <div className="flex items-end gap-2 mb-4">
                      <span className="text-6xl sm:text-7xl font-black text-orange-500 leading-none">{slot.wins}</span>
                      <span className="text-lg sm:text-2xl text-white/40 font-black pb-1">
                        / 10 {lang === 'es' ? 'VICTORIAS' : 'WINS'}
                      </span>
                    </div>

                    {/* 10-step bar with coin milestone dots at 1, 3, 5, 7, 10 */}
                    <div className="grid grid-cols-10 gap-1.5 w-full max-w-md mx-auto mb-3">
                      {Array.from({ length: 10 }).map((_, i) => {
                        const step = i + 1;
                        const isCoinMilestone = [1, 3, 5, 7, 10].includes(step);
                        const filled = i < slot.wins;
                        return (
                          <div key={i} className="flex flex-col items-center gap-1">
                            <div
                              className={`h-2.5 w-full rounded-sm transition-all ${
                                filled
                                  ? 'bg-gradient-to-r from-orange-500 to-amber-400 shadow-[0_0_8px_rgba(249,115,22,0.55)]'
                                  : 'bg-white/10'
                              }`}
                            />
                            <span
                              className={`text-[8px] font-black ${
                                isCoinMilestone
                                  ? filled
                                    ? 'text-amber-300'
                                    : 'text-amber-500/60'
                                  : 'text-transparent select-none'
                              }`}
                            >
                              {step === 10 ? '+3🪙' : isCoinMilestone ? '+1🪙' : '.'}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <p className="text-xs text-white/55 mb-6 max-w-md">
                      {lang === 'es'
                        ? 'Local: +1🪙 extra · Regional: +2 victorias y +2🪙 · Racha de 3: +1🪙'
                        : 'Local: +1🪙 bonus · Regional: +2 wins & +2🪙 · 3-win streak: +1🪙'}
                    </p>

                    <div className="w-full max-w-md">
                      <button
                        onClick={() => setIsRegisterModalOpen(true)}
                        className="w-full py-4 bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-500 hover:to-amber-500 text-white rounded-2xl font-black text-base uppercase tracking-wider transition-all flex items-center justify-center gap-2.5 shadow-lg shadow-orange-500/20 active:scale-[0.98] cursor-pointer"
                      >
                        <Swords size={20} />
                        {lang === 'es' ? 'Registrar Resultado' : 'Log Match Result'}
                      </button>
                    </div>
                  </div>

                  {/* Active Leader Contract / Bonus Mission */}
                  {slot.activeChallenge && (
                    <div
                      className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
                        slot.activeChallenge.completed
                          ? 'bg-emerald-500/10 border-emerald-500/30'
                          : 'bg-[#1a1a1a] border-amber-500/25'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`p-2.5 rounded-xl shrink-0 ${
                            slot.activeChallenge.completed
                              ? 'bg-emerald-500/20 text-emerald-400'
                              : 'bg-amber-500/15 text-amber-400'
                          }`}
                        >
                          {slot.activeChallenge.completed ? <Check size={18} /> : <Target size={18} />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                            {slot.activeChallenge.completed
                              ? lang === 'es'
                                ? 'Reto del Líder Completado'
                                : 'Leader Contract Completed'
                              : lang === 'es'
                              ? `Reto Bonus del Líder (+${slot.activeChallenge.rewardCoins} Monedas)`
                              : `Bonus Leader Contract (+${slot.activeChallenge.rewardCoins} Coins)`}
                          </p>
                          <p className="text-xs sm:text-sm font-bold text-white truncate">
                            {getChallengeText(slot.activeChallenge, lang)}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono font-black text-xs px-3 py-1.5 rounded-xl bg-black/50 border border-white/10 text-amber-300 shrink-0">
                        {slot.activeChallenge.progress} / {slot.activeChallenge.target}
                      </span>
                    </div>
                  )}

                  {/* Recent Match History with Undo */}
                  {slot.matches.length > 0 && (
                    <div className="bg-[#1a1a1a] p-5 rounded-3xl border border-white/10">
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <h3 className="font-black text-white text-sm flex items-center gap-2">
                          <History size={16} className="text-white/50" />
                          {lang === 'es' ? 'Últimos resultados' : 'Recent results'}
                        </h3>
                        <button
                          onClick={handleUndoLastMatch}
                          className="flex items-center gap-1.5 text-[11px] font-bold text-white/60 hover:text-amber-300 bg-white/5 hover:bg-white/10 px-2.5 py-1.5 rounded-xl border border-white/10 transition-colors cursor-pointer"
                          title={lang === 'es' ? 'Deshacer el último resultado' : 'Undo last match'}
                        >
                          <Undo2 size={13} />
                          {lang === 'es' ? 'Deshacer último' : 'Undo last'}
                        </button>
                      </div>
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {slot.matches
                          .slice(-12)
                          .reverse()
                          .map((m, revIdx) => {
                            const origIdx = slot.matches.length - 1 - revIdx;
                            const opp = m.opponentLeaderId ? cardById.get(m.opponentLeaderId) : undefined;
                            return (
                              <button
                                key={origIdx}
                                onClick={() => setSelectedMatchDetail({ match: m, index: origIdx })}
                                className={`hover:scale-105 transition-transform flex-shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                                  m.result === 'win'
                                    ? 'bg-green-500/10 border-green-500/25 text-green-400'
                                    : 'bg-red-500/10 border-red-500/25 text-red-400'
                                }`}
                              >
                                {opp && (
                                  <div className="w-5 h-5 rounded-full overflow-hidden border border-current opacity-85 shrink-0">
                                    <img
                                      src={getOptimizedCardImageUrl(opp.imageUrl, 100)}
                                      onError={(e) => handleCardImageError(e, opp)}
                                      alt={opp.name}
                                      className="w-full h-full object-cover object-top"
                                    />
                                  </div>
                                )}
                                <span>
                                  {m.result === 'win' ? (lang === 'es' ? 'V' : 'W') : lang === 'es' ? 'D' : 'L'}
                                  {m.winDelta && m.winDelta > 1 ? `×${m.winDelta}` : ''}{' '}
                                  <span className="opacity-45">•</span>{' '}
                                  <span className="uppercase text-[10px]">
                                    {m.type === 'test' ? 'Test' : m.type === 'local' ? 'Local' : 'Reg.'}
                                  </span>
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {/* Quick Actions Row */}
                  <div className="grid grid-cols-2 gap-3.5">
                    <button
                      onClick={() => saveSlot(activeSlotId, { ...slot, status: 'market' })}
                      className="p-4 bg-[#1a1a1a] border border-white/10 rounded-2xl hover:border-blue-400/40 hover:bg-white/[0.04] transition-all flex items-center gap-3.5 group cursor-pointer"
                    >
                      <div className="p-3 bg-blue-500/15 rounded-xl text-blue-400 group-hover:scale-105 transition-transform">
                        <ShoppingCart size={20} />
                      </div>
                      <div className="text-left min-w-0">
                        <h3 className="font-black text-white text-sm">{lang === 'es' ? 'Mercado' : 'Market'}</h3>
                        <p className="text-[11px] text-white/50 truncate">
                          {lang === 'es' ? 'Mejoras tácticas y fichajes' : 'Upgrades & signings'}
                        </p>
                      </div>
                    </button>

                    <div className="p-4 bg-[#1a1a1a] border border-white/10 rounded-2xl flex items-center gap-3.5">
                      <div className="p-3 bg-purple-500/15 rounded-xl text-purple-400">
                        <Flame size={20} />
                      </div>
                      <div className="text-left min-w-0">
                        <h3 className="font-black text-white text-sm">
                          {slot.wins}V - {slot.losses}D
                        </h3>
                        <p className="text-[11px] text-white/50 truncate">
                          {lang === 'es'
                            ? `Racha V: ${slot.winStreak || 0} · D: ${slot.lossStreak}/5`
                            : `Win streak: ${slot.winStreak || 0} · Loss: ${slot.lossStreak}/5`}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Hall of Fame Compact Row */}
                  {slot.graduatedLeaders && slot.graduatedLeaders.length > 0 && (
                    <div className="bg-[#1a1a1a] p-5 rounded-3xl border border-yellow-500/20">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-black text-yellow-400 text-sm flex items-center gap-2 uppercase">
                          <Trophy size={16} />
                          {lang === 'es' ? 'Salón de la Fama' : 'Hall of Fame'} ({slot.graduatedLeaders.length})
                        </h3>
                        {slot.graduatedLeaders.length > 8 && (
                          <button
                            onClick={() => setViewingHofForSlot(activeSlotId)}
                            className="text-[11px] font-bold text-yellow-400 hover:underline cursor-pointer"
                          >
                            {lang === 'es' ? 'Ver todos' : 'View all'}
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        {slot.graduatedLeaders.slice(0, 10).map((lid, idx) => {
                          const c = cardById.get(lid);
                          if (!c) return null;
                          const rec = slot.graduatedRecords?.find((r) => r.id === lid) || { id: lid, matches: [] };
                          const losses = rec.losses ?? rec.matches.filter((m) => m.result === 'loss').length;
                          const isElite = rec.isElite || rec.isUndefeated || (rec.matches.length > 0 && losses <= 2);
                          return (
                            <button
                              key={`${lid}-${idx}`}
                              onClick={() => setSelectedHofRecord({ leader: c, record: rec })}
                              className={`relative w-12 h-12 rounded-full overflow-hidden border-2 transition-transform hover:scale-105 shadow-lg cursor-pointer ${
                                isElite
                                  ? 'border-amber-300 ring-2 ring-amber-400/40'
                                  : 'border-yellow-500/50 hover:border-yellow-400'
                              }`}
                              title={c.name}
                            >
                              <img
                                src={getOptimizedCardImageUrl(c.imageUrl, 160)}
                                onError={(e) => handleCardImageError(e, c)}
                                alt={c.name}
                                className="w-full h-full object-cover object-top"
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      }
    }

    /* ==================== SLOT SELECTION HOME ==================== */
    const gtLabel = gameType === 'fusion' ? 'Fusion World' : 'Masters';
    const ownedCountFW = getEligibleLeaders('Fusion World', 'legacy', 'collection').length;
    const ownedCountMastersRecent = getEligibleLeaders('Masters', 'recent', 'collection').length;
    const ownedCountMastersLegacy = getEligibleLeaders('Masters', 'legacy', 'collection').length;

    return (
      <div className="space-y-6 pb-20">
        {/* Header + Collapsible How-to-Play */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-4xl font-black text-white uppercase italic tracking-tight flex items-center gap-3">
              <Trophy className="text-orange-500 shrink-0" size={32} />
              Road to Glory
            </h1>
            <p className="text-xs sm:text-sm text-white/60 mt-1.5">
              {lang === 'es'
                ? 'Haz un draft de líderes, suma 10 victorias, gana monedas en Local/Regional y construye tu Salón de la Fama.'
                : 'Draft leaders, climb to 10 wins, earn bonus coins in Locals/Regionals, and build your Hall of Fame.'}
            </p>
          </div>
          <button
            onClick={() => setShowHowToPlay((v) => !v)}
            className="self-start sm:self-auto px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-amber-300 flex items-center gap-2 cursor-pointer"
          >
            <HelpCircle size={15} />
            <span>{lang === 'es' ? '¿Cómo se juega?' : 'How to play'}</span>
            {showHowToPlay ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>

        {!userUid && (
          <div className="bg-blue-500/10 border border-blue-500/25 rounded-2xl px-4 py-3 text-xs text-blue-200">
            {lang === 'es'
              ? 'Modo local (sin sesión): tu progreso se guarda en este dispositivo. Inicia sesión para sincronizarlo en la nube.'
              : 'Guest local mode: your progress is saved on this device. Sign in to sync it to the cloud.'}
          </div>
        )}

        <AnimatePresence>
          {showHowToPlay && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="bg-[#18181b] border border-orange-500/25 rounded-2xl p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-black/40 border border-white/5 space-y-1">
                    <span className="font-black text-orange-400 uppercase">
                      1. {lang === 'es' ? 'Draft y Mulligan' : 'Draft & Mulligan'}
                    </span>
                    <p className="text-white/65 leading-relaxed">
                      {lang === 'es'
                        ? 'Elige un líder del draft (usa tus cartas o el catálogo completo) y cumple su Reto Bonus para +2 monedas.'
                        : 'Pick a leader from your draft (your collection or full catalog) and complete its Bonus Contract for +2 coins.'}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-black/40 border border-white/5 space-y-1">
                    <span className="font-black text-amber-300 uppercase">
                      2. {lang === 'es' ? 'Sube a 10 Victorias' : 'Reach 10 Wins'}
                    </span>
                    <p className="text-white/65 leading-relaxed">
                      {lang === 'es'
                        ? 'Ganar en Local da +1🪙 extra; en Regional cuenta doble (+2 victorias y +2🪙). Cada 3 victorias seguidas: +1🪙.'
                        : 'Local wins grant +1🪙 bonus; Regional wins count double (+2 wins & +2🪙). Every 3 wins in a row: +1🪙.'}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-black/40 border border-white/5 space-y-1">
                    <span className="font-black text-emerald-400 uppercase">
                      3. {lang === 'es' ? 'Mercado y Salón de la Fama' : 'Market & Hall of Fame'}
                    </span>
                    <p className="text-white/65 leading-relaxed">
                      {lang === 'es'
                        ? 'Al llegar a 10 victorias gradúas al líder (+3🪙) y descargas su tarjeta PNG. Gasta monedas en Senzu, x2 u Ojeador por Color.'
                        : 'At 10 wins your leader graduates (+3🪙) with a downloadable PNG card. Spend coins on Senzu, x2 Training, or Color Scout.'}
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 3 Career Slots */}
        <div className="space-y-4">
          {[1, 2, 3].map((slotNum) => {
            const slotId = `${gameType}_slot${slotNum}`;
            const slot = careerData[slotId] || DEFAULT_DATA[slotId];
            const activeLeaderCard = slot.activeLeader ? cardById.get(slot.activeLeader) : undefined;
            const unclaimed = getUnclaimedAchievementsCount(slot);
            const selectedPoolMode = poolModeBySlot[slotId] || (gameType === 'fusion' ? (ownedCountFW >= 3 ? 'collection' : 'all') : (ownedCountMastersLegacy >= 3 ? 'collection' : 'all'));

            return (
              <div
                key={slotId}
                className="bg-[#1a1a1a] rounded-3xl border border-white/10 relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-orange-500/[0.04] to-blue-500/[0.04] pointer-events-none" />
                <div className="relative p-5 sm:p-6 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    {activeLeaderCard ? (
                      <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-lg border-2 border-orange-500/40 shrink-0">
                        <img
                          src={getOptimizedCardImageUrl(activeLeaderCard.imageUrl, 180)}
                          onError={(e) => handleCardImageError(e, activeLeaderCard)}
                          className="w-full h-full object-cover object-top"
                          alt={activeLeaderCard.name}
                        />
                      </div>
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center text-white/25 border border-white/10 shrink-0">
                        <Swords size={24} />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg sm:text-xl font-black text-white">
                          {lang === 'es' ? `Carrera ${slotNum}` : `Career ${slotNum}`}
                        </h3>
                        {unclaimed > 0 && slot.status !== 'empty' && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-400 text-black text-[9px] font-black uppercase">
                            {unclaimed} {lang === 'es' ? 'premio' : 'reward'}
                          </span>
                        )}
                      </div>
                      {slot.status === 'empty' ? (
                        <p className="text-xs text-white/45 mt-0.5">
                          {lang === 'es' ? `Ranura disponible · ${gtLabel}` : `Empty slot · ${gtLabel}`}
                        </p>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2.5 text-xs mt-1">
                          <span className="text-orange-400 font-black">
                            {slot.wins}/10 {lang === 'es' ? 'Victorias' : 'Wins'}
                          </span>
                          <span className="text-white/25">•</span>
                          <span className="text-amber-300 font-bold flex items-center gap-1">
                            <Coins size={12} /> {slot.coins}
                          </span>
                          {slot.graduatedLeaders.length > 0 && (
                            <>
                              <span className="text-white/25">•</span>
                              <span className="text-yellow-400 font-bold flex items-center gap-1">
                                <Trophy size={12} /> {slot.graduatedLeaders.length}
                              </span>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {slot.status === 'empty' ? (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
                      {/* Pool mode toggle: My Collection vs Full Catalog */}
                      <div className="flex bg-black/45 p-1 rounded-xl border border-white/10 text-[10px] font-black uppercase">
                        <button
                          onClick={() => setPoolModeBySlot((p) => ({ ...p, [slotId]: 'collection' }))}
                          className={`flex-1 sm:flex-none px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                            selectedPoolMode === 'collection'
                              ? 'bg-white/15 text-white'
                              : 'text-white/45 hover:text-white/80'
                          }`}
                        >
                          {lang === 'es' ? 'Mi Colección' : 'My Collection'}
                        </button>
                        <button
                          onClick={() => setPoolModeBySlot((p) => ({ ...p, [slotId]: 'all' }))}
                          className={`flex-1 sm:flex-none px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                            selectedPoolMode === 'all'
                              ? 'bg-orange-500/30 text-orange-300'
                              : 'text-white/45 hover:text-white/80'
                          }`}
                        >
                          {lang === 'es' ? 'Catálogo Completo' : 'Full Catalog'}
                        </button>
                      </div>

                      {gameType === 'fusion' ? (
                        <button
                          onClick={() => startDraft(slotId, 'Fusion World', 'legacy', selectedPoolMode)}
                          className="px-5 py-2.5 bg-blue-600/25 text-blue-300 border border-blue-500/30 font-black text-xs uppercase rounded-xl hover:bg-blue-600/35 cursor-pointer whitespace-nowrap"
                        >
                          {lang === 'es' ? 'Empezar FW' : 'Start FW'}
                          {selectedPoolMode === 'collection' ? ` (${ownedCountFW})` : ''}
                        </button>
                      ) : (
                        <div className="flex gap-2">
                          <button
                            onClick={() => startDraft(slotId, 'Masters', 'recent', selectedPoolMode)}
                            className="flex-1 sm:flex-none px-4 py-2.5 bg-red-600/20 text-red-300 border border-red-500/30 font-black text-xs uppercase rounded-xl hover:bg-red-600/30 cursor-pointer whitespace-nowrap"
                          >
                            BT28+{selectedPoolMode === 'collection' ? ` (${ownedCountMastersRecent})` : ''}
                          </button>
                          <button
                            onClick={() => startDraft(slotId, 'Masters', 'legacy', selectedPoolMode)}
                            className="flex-1 sm:flex-none px-4 py-2.5 bg-purple-600/20 text-purple-300 border border-purple-500/30 font-black text-xs uppercase rounded-xl hover:bg-purple-600/30 cursor-pointer whitespace-nowrap"
                          >
                            Legacy{selectedPoolMode === 'collection' ? ` (${ownedCountMastersLegacy})` : ''}
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex gap-2 w-full lg:w-auto">
                      <button
                        onClick={() => {
                          setActiveSlotId(slotId);
                          setIsFlipped(false);
                        }}
                        className="flex-1 lg:flex-none px-6 py-2.5 bg-orange-500 hover:bg-orange-400 text-white font-black text-xs uppercase tracking-wider rounded-xl cursor-pointer transition-colors"
                      >
                        {lang === 'es' ? 'Continuar' : 'Continue'}
                      </button>
                      <button
                        onClick={() => {
                          if (confirmReset === slotId) {
                            resetSlot(slotId);
                          } else {
                            setConfirmReset(slotId);
                            window.setTimeout(() => setConfirmReset(null), 3200);
                          }
                        }}
                        className={`px-3.5 py-2.5 font-black text-xs rounded-xl transition-colors flex items-center justify-center cursor-pointer ${
                          confirmReset === slotId
                            ? 'bg-red-600 text-white'
                            : 'bg-red-600/15 text-red-400 hover:bg-red-600/25'
                        }`}
                        title={lang === 'es' ? 'Borrar Carrera' : 'Delete Career'}
                      >
                        {confirmReset === slotId ? (lang === 'es' ? 'Confirmar' : 'Confirm') : <Trash2 size={17} />}
                      </button>
                    </div>
                  )}
                </div>

                {slot.graduatedLeaders && slot.graduatedLeaders.length > 0 && (
                  <div className="px-5 sm:px-6 pb-5 pt-1 relative z-10 border-t border-white/5">
                    <div className="flex items-center justify-between mt-3 mb-2.5">
                      <span className="text-[11px] font-black text-yellow-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Trophy size={13} /> {lang === 'es' ? 'Salón de la Fama' : 'Hall of Fame'}
                      </span>
                      {slot.graduatedLeaders.length > 8 && (
                        <button
                          onClick={() => setViewingHofForSlot(slotId)}
                          className="text-[11px] font-bold text-yellow-400 hover:underline cursor-pointer"
                        >
                          +{slot.graduatedLeaders.length - 8} {lang === 'es' ? 'más' : 'more'}
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {slot.graduatedLeaders.slice(0, 8).map((lid, idx) => {
                        const c = cardById.get(lid);
                        if (!c) return null;
                        const rec = slot.graduatedRecords?.find((r) => r.id === lid) || { id: lid, matches: [] };
                        return (
                          <button
                            key={`${lid}-${idx}`}
                            onClick={() => setSelectedHofRecord({ leader: c, record: rec })}
                            className="w-11 h-11 rounded-full overflow-hidden border-2 border-yellow-500/50 hover:border-yellow-400 transition-transform hover:scale-105 cursor-pointer"
                            title={c.name}
                          >
                            <img
                              src={getOptimizedCardImageUrl(c.imageUrl, 140)}
                              onError={(e) => handleCardImageError(e, c)}
                              alt={c.name}
                              className="w-full h-full object-cover object-top"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <>
      {renderContent()}

      {/* Floating Feedback Toast */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-24 sm:bottom-8 left-1/2 -translate-x-1/2 z-[120] px-5 py-3 rounded-2xl bg-[#18181b] border border-amber-400/50 text-amber-200 font-black text-xs sm:text-sm shadow-[0_0_30px_rgba(251,191,36,0.25)] whitespace-nowrap"
          >
            {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== FULL HALL OF FAME MODAL ==================== */}
      {viewingHofForSlot && careerData[viewingHofForSlot] && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto"
          onClick={() => setViewingHofForSlot(null)}
        >
          <div
            className="bg-[#1a1a1a] border border-yellow-500/30 rounded-3xl p-6 sm:p-8 max-w-4xl w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-6">
              <div className="flex items-center gap-3.5">
                <Trophy size={34} className="text-yellow-400" />
                <div>
                  <h3 className="text-2xl font-black text-white uppercase">
                    {lang === 'es' ? 'Salón de la Fama' : 'Hall of Fame'}
                  </h3>
                  <p className="text-yellow-400 text-xs font-bold">
                    {careerData[viewingHofForSlot].graduatedLeaders.length}{' '}
                    {lang === 'es' ? 'Líderes Graduados' : 'Graduated Leaders'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewingHofForSlot(null)}
                className="text-white/50 hover:text-white bg-white/5 p-2 rounded-full cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-h-[68vh] overflow-y-auto pr-1 custom-scrollbar">
              {careerData[viewingHofForSlot].graduatedLeaders.map((lid, idx) => {
                const c = cardById.get(lid);
                if (!c) return null;
                const rec = careerData[viewingHofForSlot].graduatedRecords?.find((r) => r.id === lid) || {
                  id: lid,
                  matches: [],
                };
                const losses = rec.losses ?? rec.matches.filter((m) => m.result === 'loss').length;
                const isElite = rec.isElite || rec.isUndefeated || (rec.matches.length > 0 && losses <= 2);

                return (
                  <button
                    key={`${lid}-${idx}`}
                    onClick={() => setSelectedHofRecord({ leader: c, record: rec })}
                    className={`group bg-[#111] p-4 rounded-2xl border transition-colors flex flex-col items-center gap-3 text-center cursor-pointer ${
                      isElite ? 'border-amber-400/50 hover:border-amber-300' : 'border-white/10 hover:border-yellow-500/50'
                    }`}
                  >
                    <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-yellow-500/50 group-hover:border-yellow-400">
                      <img
                        src={getOptimizedCardImageUrl(c.imageUrl, 200)}
                        onError={(e) => handleCardImageError(e, c)}
                        alt={c.name}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div>
                      <h4 className="font-bold text-white text-xs line-clamp-2">{c.name}</h4>
                      {isElite && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[9px] font-black uppercase">
                          {losses === 0 ? (lang === 'es' ? 'INVICTO' : 'UNDEFEATED') : 'ÉLITE'}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== SELECTED HOF LEADER MODAL (WITH PNG EXPORT) ==================== */}
      {selectedHofRecord && (
        <div
          className="fixed inset-0 z-[65] bg-black/85 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={() => setSelectedHofRecord(null)}
        >
          <div
            className="bg-[#1a1a1a] border border-yellow-500/35 rounded-3xl p-6 max-w-md w-full space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-yellow-400 shrink-0">
                  <img
                    src={getOptimizedCardImageUrl(selectedHofRecord.leader.imageUrl, 180)}
                    onError={(e) => handleCardImageError(e, selectedHofRecord.leader)}
                    alt={selectedHofRecord.leader.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg font-black text-white truncate">{selectedHofRecord.leader.name}</h3>
                  <p className="text-yellow-400 text-xs font-bold flex items-center gap-1">
                    <Trophy size={13} /> {lang === 'es' ? 'Salón de la Fama' : 'Hall of Fame'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedHofRecord(null)}
                className="text-white/50 hover:text-white cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            {selectedHofRecord.record.matches.length > 0 ? (
              <div className="space-y-3">
                <h4 className="text-white/70 text-xs font-black uppercase tracking-wider">
                  {lang === 'es' ? 'Historial de partidas' : 'Match history'}
                </h4>
                <div className="grid grid-cols-5 gap-2 max-h-56 overflow-y-auto pr-1">
                  {selectedHofRecord.record.matches.map((m, i) => {
                    const opp = m.opponentLeaderId ? cardById.get(m.opponentLeaderId) : undefined;
                    return (
                      <div
                        key={i}
                        className={`relative flex flex-col items-center justify-center p-2 rounded-xl border overflow-hidden ${
                          m.result === 'win'
                            ? 'bg-green-500/10 border-green-500/25 text-green-400'
                            : 'bg-red-500/10 border-red-500/25 text-red-400'
                        }`}
                      >
                        {opp && (
                          <div className="absolute inset-0 opacity-20 grayscale pointer-events-none">
                            <img
                              src={getOptimizedCardImageUrl(opp.imageUrl, 120)}
                              alt={opp.name}
                              className="w-full h-full object-cover object-top"
                            />
                          </div>
                        )}
                        <span className="font-black text-base leading-none mb-1 relative z-10">
                          {m.result === 'win' ? (lang === 'es' ? 'V' : 'W') : lang === 'es' ? 'D' : 'L'}
                        </span>
                        <span className="text-[9px] uppercase font-bold opacity-75 relative z-10">{m.type}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="text-center text-white/45 py-6 text-xs">
                {lang === 'es'
                  ? 'No hay historial detallado guardado para este líder.'
                  : 'No detailed match history stored for this leader.'}
              </div>
            )}

            <button
              onClick={() => handleDownloadHofCardPng(selectedHofRecord.leader, selectedHofRecord.record)}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-300 text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 cursor-pointer"
            >
              {downloadedCardId === selectedHofRecord.leader.id ? <Check size={15} /> : <Download size={15} />}
              {downloadedCardId === selectedHofRecord.leader.id
                ? lang === 'es'
                  ? '¡Tarjeta descargada!'
                  : 'Card downloaded!'
                : lang === 'es'
                ? 'Descargar Tarjeta PNG'
                : 'Download PNG Card'}
            </button>
          </div>
        </div>
      )}

      {/* ==================== REGISTER MATCH MODAL (OPTIONAL RIVAL + RECENT RIVALS) ==================== */}
      {isRegisterModalOpen && activeSlotId && careerData[activeSlotId] && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 backdrop-blur-md"
          onClick={() => setIsRegisterModalOpen(false)}
        >
          <div
            className="bg-[#1E1E1E] border border-orange-500/30 rounded-3xl p-6 max-w-lg w-full flex flex-col gap-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-black text-white uppercase tracking-tight">
                {lang === 'es' ? 'Registrar Resultado' : 'Log Match Result'}
              </h3>
              <button
                onClick={() => setIsRegisterModalOpen(false)}
                className="text-white/50 hover:text-white cursor-pointer"
              >
                <X size={22} />
              </button>
            </div>

            {!isOpponentSearchOpen ? (
              <div className="space-y-5">
                {/* Match Type with real reward labels */}
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">
                    {lang === 'es' ? 'Tipo de Torneo' : 'Event Type'}
                  </label>
                  <div className="grid grid-cols-3 gap-2 bg-[#111] p-1.5 rounded-2xl border border-white/5">
                    {(
                      [
                        { id: 'test', es: 'Testeo', en: 'Test', sub: '+1V' },
                        { id: 'local', es: 'Local', en: 'Local', sub: '+1V · +1🪙' },
                        { id: 'regional', es: 'Regional', en: 'Regional', sub: '+2V · +2🪙' },
                      ] as const
                    ).map((tObj) => (
                      <button
                        key={tObj.id}
                        onClick={() => setRegisterMatchType(tObj.id)}
                        className={`py-2.5 px-2 rounded-xl transition-all cursor-pointer flex flex-col items-center ${
                          registerMatchType === tObj.id
                            ? 'bg-orange-500 text-white shadow-lg'
                            : 'text-white/55 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        <span className="text-xs font-black uppercase">{tObj[lang]}</span>
                        <span
                          className={`text-[9px] font-bold mt-0.5 ${
                            registerMatchType === tObj.id ? 'text-amber-100' : 'text-amber-400/70'
                          }`}
                        >
                          {tObj.sub}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Result */}
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">
                    {lang === 'es' ? 'Resultado' : 'Result'}
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => setRegisterResult('win')}
                      className={`py-4 rounded-2xl font-black text-base flex items-center justify-center gap-2 border-2 transition-all cursor-pointer ${
                        registerResult === 'win'
                          ? 'bg-green-500/20 text-green-300 border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.25)]'
                          : 'bg-[#111] text-white/45 border-white/5 hover:border-green-500/40'
                      }`}
                    >
                      <Trophy size={18} /> {lang === 'es' ? 'Victoria' : 'Win'}
                    </button>
                    <button
                      onClick={() => setRegisterResult('loss')}
                      className={`py-4 rounded-2xl font-black text-base flex items-center justify-center gap-2 border-2 transition-all cursor-pointer ${
                        registerResult === 'loss'
                          ? 'bg-red-500/20 text-red-300 border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.25)]'
                          : 'bg-[#111] text-white/45 border-white/5 hover:border-red-500/40'
                      }`}
                    >
                      <X size={18} /> {lang === 'es' ? 'Derrota' : 'Loss'}
                    </button>
                  </div>
                </div>

                {/* Optional Opponent Leader + Recent Rivals Quick-Pick */}
                <div className="space-y-2.5">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                      {lang === 'es' ? 'Líder Rival (Opcional)' : 'Opponent Leader (Optional)'}
                    </label>
                    {registerOpponentId && (
                      <button
                        onClick={() => setRegisterOpponentId(null)}
                        className="text-[11px] font-bold text-red-400 hover:text-red-300 cursor-pointer"
                      >
                        {lang === 'es' ? 'Quitar' : 'Clear'}
                      </button>
                    )}
                  </div>

                  {/* Recent rivals 1-tap strip */}
                  {(careerData[activeSlotId].recentOpponents || []).length > 0 && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      <span className="text-[9px] font-black uppercase text-white/40 shrink-0">
                        {lang === 'es' ? 'Recientes:' : 'Recent:'}
                      </span>
                      {(careerData[activeSlotId].recentOpponents || []).map((rid) => {
                        const rc = cardById.get(rid);
                        if (!rc) return null;
                        const active = registerOpponentId === rid;
                        return (
                          <button
                            key={rid}
                            onClick={() => setRegisterOpponentId(active ? null : rid)}
                            className={`w-10 h-10 rounded-full overflow-hidden border-2 shrink-0 transition-transform cursor-pointer ${
                              active ? 'border-orange-400 scale-110' : 'border-white/15 hover:border-white/40'
                            }`}
                            title={rc.name}
                          >
                            <img
                              src={getOptimizedCardImageUrl(rc.imageUrl, 120)}
                              onError={(e) => handleCardImageError(e, rc)}
                              alt={rc.name}
                              className="w-full h-full object-cover object-top"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <button
                    onClick={() => setIsOpponentSearchOpen(true)}
                    className="w-full bg-[#111] border border-white/10 hover:border-orange-500/50 p-3.5 rounded-2xl flex items-center justify-between transition-colors group cursor-pointer"
                  >
                    {registerOpponentId && cardById.get(registerOpponentId) ? (
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-14 rounded-md overflow-hidden border border-white/20 shrink-0">
                          <img
                            src={getOptimizedCardImageUrl(cardById.get(registerOpponentId)!.imageUrl, 140)}
                            alt="Rival"
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                        <div className="text-left min-w-0">
                          <p className="text-white font-bold text-sm truncate">
                            {cardById.get(registerOpponentId)!.name}
                          </p>
                          <p className="text-xs text-white/45 font-mono">
                            {cardById.get(registerOpponentId)!.cardNumber}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 text-white/50 group-hover:text-white/80">
                        <div className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center">
                          <Search size={16} />
                        </div>
                        <span className="font-bold text-sm">
                          {lang === 'es' ? 'Buscar líder rival...' : 'Search opponent leader...'}
                        </span>
                      </div>
                    )}
                    <span className="text-xs font-bold text-orange-400 ml-2 shrink-0">
                      {lang === 'es' ? 'Buscar' : 'Search'}
                    </span>
                  </button>
                </div>

                <div className="pt-3 border-t border-white/10">
                  <button
                    disabled={!registerResult}
                    onClick={() => {
                      if (registerResult) {
                        registerMatch(registerResult, registerMatchType, registerOpponentId || undefined);
                        setIsRegisterModalOpen(false);
                        setRegisterResult(null);
                        setRegisterOpponentId(null);
                        setOpponentSearchQuery('');
                        setOpponentSearchColor('Todos');
                      }
                    }}
                    className="w-full py-3.5 bg-orange-600 text-white rounded-2xl font-black text-base uppercase tracking-wider hover:bg-orange-500 transition-colors disabled:opacity-45 disabled:cursor-not-allowed shadow-lg cursor-pointer"
                  >
                    {lang === 'es' ? 'Confirmar Resultado' : 'Confirm Result'}
                  </button>
                </div>
              </div>
            ) : (
              /* Opponent Picker */
              <div className="space-y-3 flex flex-col h-[58vh]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" size={16} />
                  <input
                    type="text"
                    placeholder={lang === 'es' ? 'Buscar por nombre o número...' : 'Search by name or code...'}
                    value={opponentSearchQuery}
                    onChange={(e) => setOpponentSearchQuery(e.target.value)}
                    className="w-full bg-[#111] border border-white/10 rounded-xl py-2.5 pl-9 pr-4 text-sm text-white outline-none focus:border-orange-500/50"
                  />
                </div>

                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  <button
                    onClick={() => setOpponentSearchColor('Todos')}
                    className={`flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                      opponentSearchColor === 'Todos' ? 'bg-orange-500 text-white' : 'bg-white/5 text-white/55'
                    }`}
                  >
                    {lang === 'es' ? 'Todos' : 'All'}
                  </button>
                  {COLOR_OPTIONS_BASE.map((col) => (
                    <button
                      key={col.id}
                      onClick={() => setOpponentSearchColor(col.id)}
                      className={`flex-shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                        opponentSearchColor === col.id ? 'bg-orange-500 text-white' : 'bg-white/5 text-white/55'
                      }`}
                    >
                      {col[lang]}
                    </button>
                  ))}
                </div>

                <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                  {cards
                    .filter((c) => {
                      if (!c.type.toLowerCase().includes('leader')) return false;
                      if (opponentSearchColor !== 'Todos' && !c.color?.includes(opponentSearchColor)) return false;
                      if (
                        opponentSearchQuery.trim() &&
                        !c.name.toLowerCase().includes(opponentSearchQuery.toLowerCase()) &&
                        !c.cardNumber.toLowerCase().includes(opponentSearchQuery.toLowerCase())
                      ) {
                        return false;
                      }
                      const slot = careerData[activeSlotId];
                      if (slot.gameType === 'Fusion World') {
                        return (
                          c.cardNumber.startsWith('FS') ||
                          c.cardNumber.startsWith('FB') ||
                          c.cardNumber.startsWith('SB') ||
                          c.cardNumber.startsWith('FP')
                        );
                      }
                      return !(
                        c.cardNumber.startsWith('FS') ||
                        c.cardNumber.startsWith('FB') ||
                        c.cardNumber.startsWith('SB') ||
                        c.cardNumber.startsWith('FP')
                      );
                    })
                    .slice(0, 60)
                    .map((card) => (
                      <button
                        key={card.id}
                        onClick={() => {
                          setRegisterOpponentId(card.id);
                          setIsOpponentSearchOpen(false);
                        }}
                        className="rounded-xl overflow-hidden border-2 border-transparent hover:border-orange-500 transition-colors cursor-pointer"
                      >
                        <img
                          src={getOptimizedCardImageUrl(card.imageUrl, 220)}
                          onError={(e) => handleCardImageError(e, card)}
                          alt={card.name}
                          loading="lazy"
                          className="w-full h-auto"
                        />
                      </button>
                    ))}
                </div>

                <button
                  onClick={() => setIsOpponentSearchOpen(false)}
                  className="w-full py-2.5 bg-white/10 text-white rounded-xl font-bold text-sm hover:bg-white/20 cursor-pointer"
                >
                  {lang === 'es' ? 'Volver' : 'Back'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== MATCH DETAIL MODAL ==================== */}
      {selectedMatchDetail && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4 backdrop-blur-md"
          onClick={() => setSelectedMatchDetail(null)}
        >
          <div
            className="bg-[#1a1a1a] border border-orange-500/30 rounded-3xl p-6 max-w-sm w-full flex flex-col items-center gap-5 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedMatchDetail(null)}
              className="absolute top-4 right-4 text-white/50 hover:text-white cursor-pointer"
            >
              <X size={22} />
            </button>

            <div
              className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest ${
                selectedMatchDetail.match.result === 'win'
                  ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                  : 'bg-red-500/20 text-red-400 border border-red-500/30'
              }`}
            >
              {selectedMatchDetail.match.result === 'win'
                ? lang === 'es'
                  ? 'Victoria'
                  : 'Win'
                : lang === 'es'
                ? 'Derrota'
                : 'Loss'}{' '}
              •{' '}
              {selectedMatchDetail.match.type === 'test'
                ? lang === 'es'
                  ? 'Testeo'
                  : 'Test'
                : selectedMatchDetail.match.type === 'local'
                ? 'Local'
                : 'Regional'}
            </div>

            {selectedMatchDetail.match.opponentLeaderId &&
            cardById.get(selectedMatchDetail.match.opponentLeaderId) ? (
              <div className="flex flex-col items-center gap-3 w-full">
                <span className="text-white/50 font-bold uppercase text-[10px] tracking-widest">
                  {lang === 'es' ? 'Líder Rival' : 'Opponent Leader'}
                </span>
                <img
                  src={getOptimizedCardImageUrl(
                    cardById.get(selectedMatchDetail.match.opponentLeaderId)!.imageUrl,
                    360
                  )}
                  alt="Rival"
                  className="w-44 rounded-xl shadow-lg border border-white/10"
                />
                <h3 className="font-bold text-white text-center text-base">
                  {cardById.get(selectedMatchDetail.match.opponentLeaderId)!.name}
                </h3>
              </div>
            ) : (
              <div className="text-center py-6 text-white/40 text-sm font-bold">
                {lang === 'es' ? 'Rival no especificado' : 'Opponent not specified'}
              </div>
            )}

            {activeSlotId &&
              careerData[activeSlotId] &&
              selectedMatchDetail.index === careerData[activeSlotId].matches.length - 1 && (
                <button
                  onClick={handleUndoLastMatch}
                  className="w-full py-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 font-bold text-xs uppercase flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Undo2 size={14} /> {lang === 'es' ? 'Deshacer esta partida' : 'Undo this match'}
                </button>
              )}
          </div>
        </div>
      )}

      {/* ==================== CAREER STATS MODAL ==================== */}
      {isStatsModalOpen && activeSlotId && careerData[activeSlotId] && (
        <div
          className="fixed inset-0 z-[70] bg-black/90 flex items-center justify-center p-4 backdrop-blur-md"
          onClick={() => setIsStatsModalOpen(false)}
        >
          <div
            className="bg-[#1E1E1E] border border-orange-500/30 rounded-3xl p-6 max-w-lg w-full flex flex-col gap-5 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-500/20 rounded-xl flex items-center justify-center text-orange-500">
                  <BarChart2 size={22} />
                </div>
                <h3 className="text-xl font-black text-white uppercase">
                  {lang === 'es' ? 'Estadísticas de Carrera' : 'Career Stats'}
                </h3>
              </div>
              <button onClick={() => setIsStatsModalOpen(false)} className="text-white/50 hover:text-white cursor-pointer">
                <X size={22} />
              </button>
            </div>

            <div className="flex gap-2 bg-[#111] p-1.5 rounded-2xl border border-white/5">
              <button
                onClick={() => setStatsTab('current')}
                className={`flex-1 py-2 rounded-xl text-xs font-black uppercase transition-all cursor-pointer ${
                  statsTab === 'current' ? 'bg-orange-500 text-white' : 'text-white/50 hover:text-white'
                }`}
              >
                {lang === 'es' ? 'Líder Actual' : 'Current Leader'}
              </button>
              <button
                onClick={() => setStatsTab('career')}
                className={`flex-1 py-2 rounded-xl text-xs font-black uppercase transition-all cursor-pointer ${
                  statsTab === 'career' ? 'bg-orange-500 text-white' : 'text-white/50 hover:text-white'
                }`}
              >
                {lang === 'es' ? 'Toda la Carrera' : 'Full Career'}
              </button>
            </div>

            {(() => {
              const slot = careerData[activeSlotId];
              const targetMatches = statsTab === 'current' ? slot.matches : getAllSlotMatches(slot);
              const totalMatches = targetMatches.length;
              const wins = targetMatches.filter((m) => m.result === 'win').length;
              const losses = totalMatches - wins;
              const winRate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0;

              const colorStats: Record<string, { win: number; loss: number; name: string }> = {
                Red: { win: 0, loss: 0, name: lang === 'es' ? 'Rojo' : 'Red' },
                Blue: { win: 0, loss: 0, name: lang === 'es' ? 'Azul' : 'Blue' },
                Green: { win: 0, loss: 0, name: lang === 'es' ? 'Verde' : 'Green' },
                Yellow: { win: 0, loss: 0, name: lang === 'es' ? 'Amarillo' : 'Yellow' },
                Black: { win: 0, loss: 0, name: lang === 'es' ? 'Negro' : 'Black' },
                Unknown: { win: 0, loss: 0, name: lang === 'es' ? 'Sin reg.' : 'Unlogged' },
              };

              const leaderStats: Record<string, { win: number; loss: number }> = {};

              targetMatches.forEach((m) => {
                let col = 'Unknown';
                if (m.opponentLeaderId) {
                  if (!leaderStats[m.opponentLeaderId]) leaderStats[m.opponentLeaderId] = { win: 0, loss: 0 };
                  if (m.result === 'win') leaderStats[m.opponentLeaderId].win++;
                  else leaderStats[m.opponentLeaderId].loss++;

                  const oppCard = cardById.get(m.opponentLeaderId);
                  if (oppCard?.color) {
                    if (oppCard.color.includes('Red')) col = 'Red';
                    else if (oppCard.color.includes('Blue')) col = 'Blue';
                    else if (oppCard.color.includes('Green')) col = 'Green';
                    else if (oppCard.color.includes('Yellow')) col = 'Yellow';
                    else if (oppCard.color.includes('Black')) col = 'Black';
                  }
                }
                if (m.result === 'win') colorStats[col].win++;
                else colorStats[col].loss++;
              });

              let bestMatchups: string[] = [];
              let worstMatchups: string[] = [];
              let maxDiff = 0;
              let minDiff = 0;
              Object.entries(leaderStats).forEach(([id, st]) => {
                const diff = st.win - st.loss;
                if (diff > 0) {
                  if (diff > maxDiff) {
                    maxDiff = diff;
                    bestMatchups = [id];
                  } else if (diff === maxDiff) bestMatchups.push(id);
                }
                if (diff < 0) {
                  if (diff < minDiff) {
                    minDiff = diff;
                    worstMatchups = [id];
                  } else if (diff === minDiff) worstMatchups.push(id);
                }
              });

              const chartData = Object.values(colorStats).filter((d) => d.win > 0 || d.loss > 0);

              return (
                <div className="flex flex-col gap-4 overflow-y-auto max-h-[68vh] pr-1">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="bg-[#111] border border-white/5 p-3.5 rounded-2xl text-center">
                      <span className="text-white/50 text-[10px] font-bold uppercase block">
                        {lang === 'es' ? 'Partidas' : 'Matches'}
                      </span>
                      <span className="text-2xl font-black text-white">{totalMatches}</span>
                    </div>
                    <div className="bg-[#111] border border-white/5 p-3.5 rounded-2xl text-center">
                      <span className="text-white/50 text-[10px] font-bold uppercase block">
                        {lang === 'es' ? 'Victorias' : 'Wins'}
                      </span>
                      <span className="text-2xl font-black text-green-400">{wins}</span>
                    </div>
                    <div className="bg-[#111] border border-white/5 p-3.5 rounded-2xl text-center">
                      <span className="text-white/50 text-[10px] font-bold uppercase block">
                        {lang === 'es' ? 'Derrotas' : 'Losses'}
                      </span>
                      <span className="text-2xl font-black text-red-400">{losses}</span>
                    </div>
                    <div className="bg-[#111] border border-white/5 p-3.5 rounded-2xl text-center">
                      <span className="text-white/50 text-[10px] font-bold uppercase block">Win Rate</span>
                      <span className="text-2xl font-black text-orange-400">{winRate}%</span>
                    </div>
                  </div>

                  {(bestMatchups.length > 0 || worstMatchups.length > 0) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {bestMatchups.length > 0 && (
                        <div className="bg-[#111] border border-green-500/20 p-3.5 rounded-2xl">
                          <span className="text-green-400 text-[10px] font-black uppercase mb-2.5 flex items-center gap-1.5">
                            <Trophy size={12} /> {lang === 'es' ? 'Mejor Matchup' : 'Best Matchup'}
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {bestMatchups.map((id) => {
                              const c = cardById.get(id);
                              if (!c) return null;
                              return (
                                <div
                                  key={id}
                                  className="relative w-12 h-16 rounded-md overflow-hidden border border-green-500/30"
                                >
                                  <img
                                    src={getOptimizedCardImageUrl(c.imageUrl, 120)}
                                    alt={c.name}
                                    className="w-full h-full object-cover object-top"
                                  />
                                  <div className="absolute bottom-0 right-0 bg-green-500 text-black text-[9px] font-black px-1">
                                    {leaderStats[id].win}-{leaderStats[id].loss}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                      {worstMatchups.length > 0 && (
                        <div className="bg-[#111] border border-red-500/20 p-3.5 rounded-2xl">
                          <span className="text-red-400 text-[10px] font-black uppercase mb-2.5 flex items-center gap-1.5">
                            <X size={12} /> {lang === 'es' ? 'Peor Matchup' : 'Worst Matchup'}
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {worstMatchups.map((id) => {
                              const c = cardById.get(id);
                              if (!c) return null;
                              return (
                                <div
                                  key={id}
                                  className="relative w-12 h-16 rounded-md overflow-hidden border border-red-500/30"
                                >
                                  <img
                                    src={getOptimizedCardImageUrl(c.imageUrl, 120)}
                                    alt={c.name}
                                    className="w-full h-full object-cover object-top"
                                  />
                                  <div className="absolute bottom-0 right-0 bg-red-500 text-white text-[9px] font-black px-1">
                                    {leaderStats[id].win}-{leaderStats[id].loss}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="bg-[#111] border border-white/5 p-4 rounded-2xl h-60 flex flex-col">
                    <span className="text-white/50 text-[10px] font-bold uppercase tracking-widest mb-3">
                      {lang === 'es' ? 'Resultados por Color Rival' : 'Results by Opponent Color'}
                    </span>
                    {chartData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
                          <XAxis dataKey="name" stroke="#a1a1aa" fontSize={10} tickLine={false} axisLine={false} />
                          <YAxis stroke="#a1a1aa" fontSize={10} tickLine={false} axisLine={false} allowDecimals={false} />
                          <Tooltip
                            cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                            contentStyle={{
                              backgroundColor: '#1E1E1E',
                              borderColor: 'rgba(255,255,255,0.1)',
                              borderRadius: '12px',
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: '10px' }} />
                          <Bar dataKey="win" name={lang === 'es' ? 'Victorias' : 'Wins'} fill="#22c55e" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="loss" name={lang === 'es' ? 'Derrotas' : 'Losses'} fill="#ef4444" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex-1 flex items-center justify-center text-white/30 text-xs font-bold">
                        {lang === 'es' ? 'Aún no hay partidas registradas' : 'No matches logged yet'}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* ==================== EXPANDED CAREER ACHIEVEMENTS MODAL ==================== */}
      {isAchievementsModalOpen && activeSlotId && careerData[activeSlotId] && (
        <div
          className="fixed inset-0 z-[80] bg-black/90 flex items-center justify-center p-4 backdrop-blur-md"
          onClick={() => setIsAchievementsModalOpen(false)}
        >
          <div
            className="bg-[#1E1E1E] border border-yellow-500/30 rounded-3xl p-6 max-w-2xl w-full flex flex-col gap-5 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-yellow-500/20 rounded-xl flex items-center justify-center text-yellow-400">
                  <Award size={22} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-white uppercase">
                    {lang === 'es' ? 'Logros de Carrera' : 'Career Achievements'}
                  </h3>
                  <p className="text-[11px] text-white/50">
                    {lang === 'es'
                      ? 'Completa hitos de torneo, rachas y graduaciones para ganar monedas extra.'
                      : 'Complete tournament, streak, and graduation milestones for bonus coins.'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAchievementsModalOpen(false)}
                className="text-white/50 hover:text-white cursor-pointer"
              >
                <X size={22} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 overflow-y-auto max-h-[68vh] pr-1 custom-scrollbar">
              {CAREER_ACHIEVEMENTS.map((ach) => {
                const slot = careerData[activeSlotId];
                const unlocked = slot.unlockedAchievements || [];
                const isClaimed = unlocked.includes(ach.id);
                const rawProg = ach.getProgress(slot, cards);
                const progress = Math.min(rawProg, ach.target);
                const isCompleted = rawProg >= ach.target;
                const progressPercent = Math.round((progress / ach.target) * 100);

                return (
                  <div
                    key={ach.id}
                    className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 transition-colors ${
                      isClaimed
                        ? 'bg-yellow-500/5 border-yellow-500/20'
                        : isCompleted
                        ? 'bg-green-500/10 border-green-500/35'
                        : 'bg-[#111] border-white/5'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div>
                        <h4
                          className={`font-black text-sm leading-tight ${
                            isClaimed ? 'text-yellow-400' : isCompleted ? 'text-green-300' : 'text-white'
                          }`}
                        >
                          {ach.title[lang]}
                        </h4>
                        <p className="text-white/50 text-[11px] mt-1 leading-snug">{ach.description[lang]}</p>
                      </div>
                      <span className="flex items-center gap-1 font-black text-xs shrink-0 px-2 py-1 rounded-lg bg-amber-500/15 text-amber-300">
                        +{ach.rewardCoins} <Coins size={12} />
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-bold text-white/45">
                        <span>
                          {progress} / {ach.target}
                        </span>
                        <span>{progressPercent}%</span>
                      </div>
                      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${progressPercent}%` }}
                          className={`h-full rounded-full ${
                            isClaimed ? 'bg-yellow-400' : isCompleted ? 'bg-green-400' : 'bg-orange-500'
                          }`}
                        />
                      </div>

                      {isClaimed ? (
                        <div className="text-center text-[10px] font-black uppercase text-yellow-400/75 flex items-center justify-center gap-1 pt-1">
                          <Check size={12} /> {lang === 'es' ? 'Reclamado' : 'Claimed'}
                        </div>
                      ) : isCompleted ? (
                        <button
                          onClick={() => claimAchievement(ach.id)}
                          className="w-full py-2 rounded-xl bg-green-500 hover:bg-green-400 text-black font-black text-xs uppercase tracking-wider cursor-pointer"
                        >
                          {lang === 'es' ? `Reclamar +${ach.rewardCoins} Monedas` : `Claim +${ach.rewardCoins} Coins`}
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
