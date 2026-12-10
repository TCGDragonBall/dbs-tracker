import React, { useMemo, useState, useEffect } from 'react';
import {
  ShoppingBag,
  Target,
  TrendingDown,
  Gem,
  Layers,
  ExternalLink,
  Copy,
  Check,
  ListPlus,
  X,
  RotateCcw,
  Sparkles,
  Trophy,
  SlidersHorizontal,
  Info,
  Euro,
  Truck,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
} from 'lucide-react';
import {
  CardmarketPriceIndex,
  CardPriceInfo,
  formatEur,
  getCardmarketSearchUrl,
  lookupCardmarketPrice,
} from '../utils/cardmarketPrices';
import {
  buildPlayerOwnedByDedupKey,
  computeMissingCardEntries,
  getDeduplicatedStatsShared,
  isAltOrHighRarityVariant,
} from '../utils/missingCards';

type StrategyId = 'close-sets' | 'deals' | 'hits' | 'volume';
type ScopeMode = 'all' | 'almost' | 'set' | 'wants';
type PriceMetric = 'trend' | 'low';

interface PlannerCardLike {
  id: string;
  cardNumber: string;
  name: string;
  rarity: string;
  type: string;
  color: string;
  expansion: string;
  imageUrl?: string;
  sourceProduct?: string;
}

interface PlannerWantsList {
  id: string;
  name: string;
  gameType?: 'masters' | 'fusion';
  items: { cardId: string; quantity?: number }[];
}

export interface CardmarketBudgetPlannerProps {
  cards: PlannerCardLike[];
  exactInventoryMap: Map<string, number>;
  collectionGoal: 'collector' | 'player';
  gameType: 'masters' | 'fusion';
  lang: 'es' | 'en';
  priceIndex: CardmarketPriceIndex | null;
  groups: any[];
  cachedCategoryCards: {
    catMap: Map<string, any[]>;
    subMap: Map<string, any[]>;
    setMap: Map<string, any[]>;
  };
  wantsLists: PlannerWantsList[];
  isVirtualSetFn: (setId: string) => boolean;
  getCardTagsFn: (card: any) => string[];
  getExpansionNameFn: (expId: string) => string;
  getOptimizedImageUrl: (url?: string, width?: number) => string | undefined;
  onSelectCard: (card: any) => void;
  onOpenSet: (setId: string, onlyMissing?: boolean) => void;
  onCreateWantsList: (
    name: string,
    cardIds: string[]
  ) => Promise<{ added: number; skippedLimit: number } | null>;
}

interface CandidateItem {
  card: PlannerCardLike;
  dedupKey: string;
  missingQty: number;
  ownedQty: number;
  targetQty: number;
  unitPrice: number;
  priceInfo: CardPriceInfo;
  setId: string;
  setLabel: string;
  setPct: number;
  setOwned: number;
  setTotal: number;
  rarityRank: number;
}

interface PlannedCartItem extends CandidateItem {
  plannedQty: number;
  lineTotal: number;
}

const BUDGET_STORAGE_KEY = 'dbs_cm_planner_budget_v1';
const SHIPPING_STORAGE_KEY = 'dbs_cm_planner_shipping_v1';

const getRarityPower = (rarityRaw: string): number => {
  const r = (rarityRaw || '').toUpperCase().trim();
  if (r === 'AGDR') return 100;
  if (r === 'GDR') return 96;
  if (r.includes('SCR**') || r.includes('SCR★★')) return 92;
  if (r.includes('SCR*') || r.includes('SCR★')) return 88;
  if (r.startsWith('SCR')) return 84;
  if (r.includes('★★') || r.includes('**')) return 80;
  if (r === 'LEADER RARE' || r === 'SLR') return 76;
  if (r === 'SPR') return 72;
  if (r.includes('SR*') || r.includes('SR★')) return 68;
  if (r.includes('L*') || r.includes('L★')) return 64;
  if (r.includes('*') || r.includes('★')) return 60;
  if (r === 'SR') return 52;
  if (r === 'L' || r === 'LEADER') return 44;
  if (r === 'PR' || r === 'P') return 36;
  if (r === 'R') return 28;
  if (r === 'UC') return 18;
  if (r === 'C') return 10;
  return 15;
};

const cleanCardmarketName = (card: PlannerCardLike): string => {
  return (card.name || card.cardNumber || card.id)
    .replace(/\s*\(Alt(?:ernate)?(?:\s*Art)?\)\s*/gi, '')
    .split(/\/\/|\//)[0]
    .trim();
};

const CardmarketBudgetPlanner: React.FC<CardmarketBudgetPlannerProps> = ({
  cards,
  exactInventoryMap,
  collectionGoal,
  gameType,
  lang,
  priceIndex,
  groups,
  cachedCategoryCards,
  wantsLists,
  isVirtualSetFn,
  getCardTagsFn,
  getExpansionNameFn,
  getOptimizedImageUrl,
  onSelectCard,
  onOpenSet,
  onCreateWantsList,
}) => {
  const [budgetEur, setBudgetEur] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem(BUDGET_STORAGE_KEY));
      return Number.isFinite(saved) && saved > 0 ? saved : 50;
    } catch {
      return 50;
    }
  });
  const [shippingReserveEur, setShippingReserveEur] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem(SHIPPING_STORAGE_KEY));
      return Number.isFinite(saved) && saved >= 0 ? saved : 5;
    } catch {
      return 5;
    }
  });

  const [strategy, setStrategy] = useState<StrategyId>('close-sets');
  const [scope, setScope] = useState<ScopeMode>('all');
  const [selectedSetId, setSelectedSetId] = useState<string>('');
  const [selectedWantsId, setSelectedWantsId] = useState<string>('');
  const [priceMetric, setPriceMetric] = useState<PriceMetric>('trend');
  const [includeAlts, setIncludeAlts] = useState<boolean>(collectionGoal === 'collector');
  const [maxPricePerCard, setMaxPricePerCard] = useState<number>(0); // 0 = no cap
  const [playerCopyMode, setPlayerCopyMode] = useState<'playset' | 'single'>('playset');
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);

  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => new Set());
  const [qtyOverrides, setQtyOverrides] = useState<Record<string, number>>({});
  const [copiedMode, setCopiedMode] = useState<'cm' | 'summary' | null>(null);
  const [savingWants, setSavingWants] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  useEffect(() => {
    setIncludeAlts(collectionGoal === 'collector');
  }, [collectionGoal]);

  useEffect(() => {
    setDismissedIds(new Set());
    setQtyOverrides({});
  }, [gameType, scope, selectedSetId, selectedWantsId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BUDGET_STORAGE_KEY, String(budgetEur));
    } catch {
      // ignore
    }
  }, [budgetEur]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SHIPPING_STORAGE_KEY, String(shippingReserveEur));
    } catch {
      // ignore
    }
  }, [shippingReserveEur]);

  const getQty = useMemo(() => {
    return (cardId: string) => exactInventoryMap.get(cardId) || 0;
  }, [exactInventoryMap]);

  const playerOwnedByDedupKey = useMemo(() => {
    if (collectionGoal !== 'player') return undefined;
    return buildPlayerOwnedByDedupKey(cards, getQty);
  }, [cards, getQty, collectionGoal]);

  const cardsByIdMap = useMemo(() => {
    const m = new Map<string, PlannerCardLike>();
    for (let i = 0; i < cards.length; i++) {
      m.set(cards[i].id, cards[i]);
    }
    return m;
  }, [cards]);

  // Build list of all leaf sets with unified Option A completion stats
  const setSummaries = useMemo(() => {
    const leafMap = new Map<string, { id: string; label: string; isVirtual: boolean }>();
    const collect = (items: any[]) => {
      for (const item of items) {
        if (item.subItems && item.subItems.length > 0) {
          collect(item.subItems);
        } else if (item.id && !item.locked) {
          if (item.id === 'FP' || item.id === 'ENM' || item.id === 'ENM_FW') continue;
          const label = item.sub ? `${item.label} — ${item.sub}` : item.label;
          leafMap.set(item.id, {
            id: item.id,
            label,
            isVirtual: isVirtualSetFn(item.id),
          });
        }
      }
    };
    for (const g of groups) {
      if (g.items) collect(g.items);
    }

    const list: {
      id: string;
      label: string;
      isVirtual: boolean;
      cards: PlannerCardLike[];
      owned: number;
      total: number;
      pct: number;
      missingCount: number;
    }[] = [];

    leafMap.forEach((leaf) => {
      const setCards = (cachedCategoryCards.setMap.get(leaf.id + '_sub') ||
        cachedCategoryCards.setMap.get(leaf.id) ||
        []) as PlannerCardLike[];
      if (setCards.length === 0) return;
      const stats = getDeduplicatedStatsShared(
        setCards,
        getQty,
        collectionGoal,
        leaf.isVirtual ? undefined : playerOwnedByDedupKey
      );
      if (stats.total === 0) return;
      const pct = Math.min(100, (stats.owned / stats.total) * 100);
      list.push({
        id: leaf.id,
        label: leaf.label,
        isVirtual: leaf.isVirtual,
        cards: setCards,
        owned: stats.owned,
        total: stats.total,
        pct,
        missingCount: Math.max(0, stats.total - stats.owned),
      });
    });

    // Sort incomplete sets by progress descending so almost-complete sets appear first
    list.sort((a, b) => {
      const aDone = a.missingCount === 0 ? 1 : 0;
      const bDone = b.missingCount === 0 ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      if (b.pct !== a.pct) return b.pct - a.pct;
      return a.missingCount - b.missingCount;
    });
    return list;
  }, [groups, cachedCategoryCards, getQty, collectionGoal, playerOwnedByDedupKey, isVirtualSetFn]);

  const setSummaryById = useMemo(() => {
    const m = new Map<string, (typeof setSummaries)[number]>();
    for (const s of setSummaries) m.set(s.id, s);
    return m;
  }, [setSummaries]);

  const incompleteSets = useMemo(
    () => setSummaries.filter((s) => s.missingCount > 0),
    [setSummaries]
  );

  const almostCompleteStandardSets = useMemo(
    () => incompleteSets.filter((s) => !s.isVirtual && s.pct >= 70),
    [incompleteSets]
  );

  // Ensure sensible default selected set / wants list when switching scope
  useEffect(() => {
    if (scope === 'set' && (!selectedSetId || !setSummaryById.has(selectedSetId))) {
      const firstStandard = incompleteSets.find((s) => !s.isVirtual) || incompleteSets[0];
      if (firstStandard) setSelectedSetId(firstStandard.id);
    }
  }, [scope, selectedSetId, setSummaryById, incompleteSets]);

  useEffect(() => {
    if (scope === 'wants' && (!selectedWantsId || !wantsLists.some((w) => w.id === selectedWantsId))) {
      if (wantsLists[0]) setSelectedWantsId(wantsLists[0].id);
    }
  }, [scope, selectedWantsId, wantsLists]);

  // Build candidate pool of truly missing cards with prices
  const { candidates, totalMissingInScope, unpricedCount } = useMemo(() => {
    if (!priceIndex) {
      return { candidates: [] as CandidateItem[], totalMissingInScope: 0, unpricedCount: 0 };
    }

    const byKey = new Map<string, CandidateItem>();
    let totalMissing = 0;
    let unpriced = 0;

    const pushCandidate = (
      card: PlannerCardLike,
      dedupKey: string,
      rawMissingQty: number,
      ownedQty: number,
      targetQty: number,
      setMeta: { id: string; label: string; pct: number; owned: number; total: number }
    ) => {
      if (rawMissingQty <= 0) return;
      if (!includeAlts && isAltOrHighRarityVariant(card)) return;
      if (dismissedIds.has(card.id)) return;

      const missingQty =
        collectionGoal === 'player' && playerCopyMode === 'single' ? 1 : rawMissingQty;

      totalMissing++;
      const priceInfo = lookupCardmarketPrice(card, priceIndex);
      const unitPrice = priceInfo
        ? priceMetric === 'low'
          ? priceInfo.low > 0
            ? priceInfo.low
            : priceInfo.trend
          : priceInfo.trend > 0
            ? priceInfo.trend
            : priceInfo.low
        : 0;

      if (!priceInfo || unitPrice <= 0) {
        unpriced++;
        return;
      }
      if (maxPricePerCard > 0 && unitPrice > maxPricePerCard) return;

      const uniqueKey = collectionGoal === 'player' ? dedupKey : card.id;
      const existing = byKey.get(uniqueKey);
      if (!existing || setMeta.pct > existing.setPct) {
        byKey.set(uniqueKey, {
          card,
          dedupKey,
          missingQty,
          ownedQty,
          targetQty,
          unitPrice,
          priceInfo,
          setId: setMeta.id,
          setLabel: setMeta.label,
          setPct: setMeta.pct,
          setOwned: setMeta.owned,
          setTotal: setMeta.total,
          rarityRank: getRarityPower(card.rarity),
        });
      }
    };

    if (scope === 'wants') {
      const targetList = wantsLists.find((w) => w.id === selectedWantsId);
      if (targetList) {
        const listCards: PlannerCardLike[] = [];
        for (const item of targetList.items || []) {
          const c = cardsByIdMap.get(item.cardId);
          if (c) listCards.push(c);
        }
        const entries = computeMissingCardEntries<PlannerCardLike>(listCards, {
          getQty,
          goal: collectionGoal,
          externalPlayerOwnedByKey: playerOwnedByDedupKey,
          getTags: getCardTagsFn,
        });
        for (const entry of entries) {
          const sInfo = setSummaryById.get(entry.card.expansion);
          pushCandidate(
            entry.card,
            entry.dedupKey,
            entry.missingQty,
            entry.ownedQty,
            entry.targetQty,
            sInfo
              ? {
                  id: sInfo.id,
                  label: sInfo.label,
                  pct: sInfo.pct,
                  owned: sInfo.owned,
                  total: sInfo.total,
                }
              : {
                  id: entry.card.expansion,
                  label: getExpansionNameFn(entry.card.expansion),
                  pct: 0,
                  owned: 0,
                  total: 1,
                }
          );
        }
      }
    } else {
      let targetSets: typeof setSummaries = [];
      if (scope === 'set') {
        const found = setSummaryById.get(selectedSetId);
        if (found) targetSets = [found];
      } else if (scope === 'almost') {
        targetSets = almostCompleteStandardSets;
      } else {
        targetSets = incompleteSets.filter((s) => !s.isVirtual);
      }

      for (const s of targetSets) {
        const entries = computeMissingCardEntries<PlannerCardLike>(s.cards, {
          getQty,
          goal: collectionGoal,
          externalPlayerOwnedByKey: s.isVirtual ? undefined : playerOwnedByDedupKey,
          getTags: getCardTagsFn,
        });
        for (const entry of entries) {
          pushCandidate(
            entry.card,
            entry.dedupKey,
            entry.missingQty,
            entry.ownedQty,
            entry.targetQty,
            {
              id: s.id,
              label: s.label,
              pct: s.pct,
              owned: s.owned,
              total: s.total,
            }
          );
        }
      }
    }

    return {
      candidates: Array.from(byKey.values()),
      totalMissingInScope: totalMissing,
      unpricedCount: unpriced,
    };
  }, [
    priceIndex,
    scope,
    selectedSetId,
    selectedWantsId,
    wantsLists,
    cardsByIdMap,
    setSummaryById,
    almostCompleteStandardSets,
    incompleteSets,
    getQty,
    collectionGoal,
    playerOwnedByDedupKey,
    getCardTagsFn,
    getExpansionNameFn,
    includeAlts,
    dismissedIds,
    playerCopyMode,
    priceMetric,
    maxPricePerCard,
  ]);

  const effectiveBudget = Math.max(0, Math.round((budgetEur - shippingReserveEur) * 100) / 100);

  // Run chosen budget optimization strategy
  const plan = useMemo(() => {
    if (candidates.length === 0 || effectiveBudget <= 0) {
      return {
        items: [] as PlannedCartItem[],
        spent: 0,
        remaining: effectiveBudget,
        totalCopies: 0,
        completedSets: [] as { id: string; label: string; beforePct: number }[],
        progressedSets: [] as { id: string; label: string; beforePct: number; afterPct: number }[],
        savingsVs30d: 0,
      };
    }

    // Compute per-set remaining cost to help Close-Sets spot instant 100% closures
    const setCostMap = new Map<string, { cost: number; missingTotal: number }>();
    for (const c of candidates) {
      const qty = Math.min(c.missingQty, qtyOverrides[c.card.id] ?? c.missingQty);
      const prev = setCostMap.get(c.setId) || { cost: 0, missingTotal: 0 };
      prev.cost += c.unitPrice * qty;
      prev.missingTotal += qty;
      setCostMap.set(c.setId, prev);
    }

    const sorted = [...candidates];
    if (strategy === 'close-sets') {
      sorted.sort((a, b) => {
        const aMeta = setCostMap.get(a.setId);
        const bMeta = setCostMap.get(b.setId);
        const aSummary = setSummaryById.get(a.setId);
        const bSummary = setSummaryById.get(b.setId);
        // Check if entire set can be closed inside current budget
        const aCanClose =
          aMeta && aSummary && aMeta.missingTotal >= aSummary.missingCount && aMeta.cost <= effectiveBudget
            ? 1
            : 0;
        const bCanClose =
          bMeta && bSummary && bMeta.missingTotal >= bSummary.missingCount && bMeta.cost <= effectiveBudget
            ? 1
            : 0;
        if (aCanClose !== bCanClose) return bCanClose - aCanClose;
        if (aCanClose && bCanClose && aMeta && bMeta && aMeta.cost !== bMeta.cost) {
          return aMeta.cost - bMeta.cost;
        }
        // Highest progress % first
        if (Math.abs(b.setPct - a.setPct) > 0.1) return b.setPct - a.setPct;
        // Within same set: cheapest first to maximize completion jump
        return a.unitPrice - b.unitPrice;
      });
    } else if (strategy === 'deals') {
      sorted.sort((a, b) => {
        const aD = a.priceInfo.delta30Pct;
        const bD = b.priceInfo.delta30Pct;
        const aHasDrop = aD !== null && aD < 0 ? 1 : 0;
        const bHasDrop = bD !== null && bD < 0 ? 1 : 0;
        if (aHasDrop !== bHasDrop) return bHasDrop - aHasDrop;
        if (aD !== null && bD !== null && aD !== bD) return aD - bD;
        if (aD !== null && bD === null) return -1;
        if (bD !== null && aD === null) return 1;
        return b.rarityRank - a.rarityRank || a.unitPrice - b.unitPrice;
      });
    } else if (strategy === 'hits') {
      sorted.sort((a, b) => {
        if (b.rarityRank !== a.rarityRank) return b.rarityRank - a.rarityRank;
        return b.unitPrice - a.unitPrice;
      });
    } else {
      // volume: cheapest cards first
      sorted.sort((a, b) => a.unitPrice - b.unitPrice || b.setPct - a.setPct);
    }

    const picked: PlannedCartItem[] = [];
    let remaining = effectiveBudget;
    let spent = 0;
    let totalCopies = 0;
    let savingsVs30d = 0;
    const MAX_ITEMS = 60;

    for (let i = 0; i < sorted.length && picked.length < MAX_ITEMS; i++) {
      const cand = sorted[i];
      const desiredQty = Math.max(
        1,
        Math.min(cand.missingQty, qtyOverrides[cand.card.id] ?? cand.missingQty)
      );
      if (cand.unitPrice > remaining + 0.001) continue;

      const affordableQty = Math.min(desiredQty, Math.floor((remaining + 0.001) / cand.unitPrice));
      if (affordableQty <= 0) continue;

      const lineTotal = Math.round(cand.unitPrice * affordableQty * 100) / 100;
      picked.push({
        ...cand,
        plannedQty: affordableQty,
        lineTotal,
      });
      spent = Math.round((spent + lineTotal) * 100) / 100;
      remaining = Math.max(0, Math.round((effectiveBudget - spent) * 100) / 100);
      totalCopies += affordableQty;

      if (cand.priceInfo.avg30 > 0) {
        savingsVs30d += (cand.priceInfo.avg30 - cand.unitPrice) * affordableQty;
      }

      if (remaining < 0.02) break;
    }

    // Compute per-set impact
    const addedBySet = new Map<string, number>();
    for (const item of picked) {
      addedBySet.set(item.setId, (addedBySet.get(item.setId) || 0) + item.plannedQty);
    }

    const completedSets: { id: string; label: string; beforePct: number }[] = [];
    const progressedSets: { id: string; label: string; beforePct: number; afterPct: number }[] = [];
    addedBySet.forEach((added, setId) => {
      const s = setSummaryById.get(setId);
      if (!s || s.total <= 0) return;
      const beforePct = Math.round(s.pct);
      const afterOwned = Math.min(s.total, s.owned + added);
      const afterPct = Math.min(100, Math.round((afterOwned / s.total) * 100));
      if (afterOwned >= s.total && s.owned < s.total) {
        completedSets.push({ id: s.id, label: s.label, beforePct });
      } else if (afterPct > beforePct) {
        progressedSets.push({ id: s.id, label: s.label, beforePct, afterPct });
      }
    });
    progressedSets.sort((a, b) => b.afterPct - a.afterPct);

    return {
      items: picked,
      spent,
      remaining,
      totalCopies,
      completedSets,
      progressedSets: progressedSets.slice(0, 4),
      savingsVs30d: Math.round(savingsVs30d * 100) / 100,
    };
  }, [candidates, effectiveBudget, strategy, qtyOverrides, setSummaryById]);

  const handleCopyForCardmarket = async (mode: 'cm' | 'summary') => {
    if (plan.items.length === 0) return;
    const text =
      mode === 'cm'
        ? plan.items.map((item) => `${item.plannedQty} ${cleanCardmarketName(item.card)}`).join('\n')
        : [
            `🛒 ${lang === 'es' ? 'Plan Cardmarket' : 'Cardmarket Plan'} (${formatEur(budgetEur, lang)}${shippingReserveEur > 0 ? ` · ${lang === 'es' ? 'Envío' : 'Shipping'} ${formatEur(shippingReserveEur, lang)}` : ''})`,
            ...plan.items.map(
              (item) =>
                `- ${item.plannedQty}x ${item.card.name} [${item.card.cardNumber}] (${item.card.rarity}) — ${formatEur(item.lineTotal, lang)}`
            ),
            `Total: ${formatEur(plan.spent, lang)} (${plan.items.length} ${lang === 'es' ? 'cartas' : 'cards'})`,
          ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(mode);
      setTimeout(() => setCopiedMode(null), 3200);
    } catch {
      // fallback
    }
  };

  const handleSaveAsWants = async () => {
    if (plan.items.length === 0 || savingWants) return;
    setSavingWants(true);
    try {
      const stratLabel =
        strategy === 'close-sets'
          ? lang === 'es'
            ? 'Cierra-Sets'
            : 'Close-Sets'
          : strategy === 'deals'
            ? lang === 'es'
              ? 'Ofertas 30d'
              : '30d Deals'
            : strategy === 'hits'
              ? lang === 'es'
                ? 'Hits'
                : 'Hits'
              : lang === 'es'
                ? 'Volumen'
                : 'Volume';
      const listName = `Cardmarket ${Math.round(budgetEur)}€ · ${stratLabel}`.slice(0, 75);
      const res = await onCreateWantsList(
        listName,
        plan.items.map((i) => i.card.id)
      );
      if (res) {
        setSavedFeedback(
          lang === 'es'
            ? `Lista "${listName}" creada con ${res.added} cartas`
            : `List "${listName}" created with ${res.added} cards`
        );
        setTimeout(() => setSavedFeedback(null), 4000);
      }
    } finally {
      setSavingWants(false);
    }
  };

  const budgetUsedPct =
    effectiveBudget > 0 ? Math.min(100, Math.round((plan.spent / effectiveBudget) * 100)) : 0;

  const strategies: {
    id: StrategyId;
    label: string;
    desc: string;
    icon: React.ReactNode;
    accent: string;
  }[] = [
    {
      id: 'close-sets',
      label: lang === 'es' ? 'Cierra-Sets' : 'Close Sets',
      desc: lang === 'es' ? 'Completa sets al 100%' : 'Finish near-100% sets',
      icon: <Target size={15} />,
      accent: 'emerald',
    },
    {
      id: 'deals',
      label: lang === 'es' ? 'Bajadas 30d' : '30d Drops',
      desc: lang === 'es' ? 'Mayores caídas de precio' : 'Biggest 30d price dips',
      icon: <TrendingDown size={15} />,
      accent: 'cyan',
    },
    {
      id: 'hits',
      label: lang === 'es' ? 'Caza de Hits' : 'Chase Hits',
      desc: lang === 'es' ? 'GDR / SCR / SPR / Alts' : 'GDR / SCR / SPR / Alts',
      icon: <Gem size={15} />,
      accent: 'amber',
    },
    {
      id: 'volume',
      label: lang === 'es' ? 'Máx. Volumen' : 'Max Volume',
      desc: lang === 'es' ? 'Más cartas por tu €' : 'Most cards per euro',
      icon: <Layers size={15} />,
      accent: 'orange',
    },
  ];

  if (!priceIndex) {
    return (
      <div className="bg-[#1E1E1E]/60 border border-white/10 rounded-3xl p-10 text-center space-y-3">
        <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-black uppercase tracking-widest text-gray-400">
          {lang === 'es' ? 'Cargando precios de Cardmarket...' : 'Loading Cardmarket prices...'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-[#131d19] via-[#1b1c22] to-[#151519] border border-emerald-500/25 rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="absolute -top-20 -right-16 w-56 h-56 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-black uppercase tracking-[0.18em] text-emerald-300">
                <ShoppingBag size={11} />
                CARDMARKET · EUR
              </span>
              {priceIndex.updatedAt && (
                <span className="text-[10px] font-mono text-gray-500">
                  {lang === 'es' ? 'Precios:' : 'Prices:'} {priceIndex.updatedAt.slice(0, 10)}
                </span>
              )}
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/5 text-gray-400 border border-white/5 uppercase">
                {collectionGoal === 'player'
                  ? lang === 'es'
                    ? 'Modo Jugador'
                    : 'Player Mode'
                  : lang === 'es'
                    ? 'Modo Coleccionista'
                    : 'Collector Mode'}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white italic tracking-tight uppercase">
              {lang === 'es' ? 'Planificador de Compras' : 'Smart Shopping Planner'}
            </h2>
            <p className="text-xs text-gray-400 max-w-xl leading-relaxed">
              {lang === 'es'
                ? 'Introduce tu presupuesto de Cardmarket y te sugerimos qué cartas faltantes comprar según tu estrategia, optimizando sets y bajadas de precio.'
                : 'Enter your Cardmarket budget and get smart purchase suggestions from your missing cards based on your strategy, set closure, and price drops.'}
            </p>
          </div>

          {/* Quick Budget Controls */}
          <div className="bg-black/45 border border-white/10 rounded-2xl p-4 space-y-3 min-w-0 lg:min-w-[330px]">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1 mb-1">
                  <Euro size={11} />
                  {lang === 'es' ? 'Presupuesto' : 'Budget'}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    step={5}
                    value={budgetEur || ''}
                    onChange={(e) => setBudgetEur(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full bg-[#1a1a20] border border-emerald-500/35 focus:border-emerald-400 rounded-xl px-3 py-2 pr-7 text-base font-black text-white outline-none font-mono"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-black text-emerald-400">
                    €
                  </span>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-gray-400 flex items-center gap-1 mb-1">
                  <Truck size={11} />
                  {lang === 'es' ? 'Reserva envío' : 'Shipping buffer'}
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={500}
                    step={1}
                    value={shippingReserveEur}
                    onChange={(e) => setShippingReserveEur(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full bg-[#1a1a20] border border-white/10 focus:border-white/30 rounded-xl px-3 py-2 pr-7 text-base font-black text-gray-200 outline-none font-mono"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-black text-gray-500">
                    €
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Budget Presets */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {[15, 30, 50, 100, 200].map((preset) => (
                <button
                  key={preset}
                  onClick={() => setBudgetEur(preset)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black font-mono transition-all cursor-pointer border ${
                    budgetEur === preset
                      ? 'bg-emerald-500 text-black border-emerald-400 shadow-sm'
                      : 'bg-white/5 text-gray-400 border-white/10 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {preset}€
                </button>
              ))}
              <span className="ml-auto text-[10px] text-gray-500 font-mono">
                {lang === 'es' ? 'Cartas:' : 'Cards:'}{' '}
                <strong className="text-emerald-300">{formatEur(effectiveBudget, lang)}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Strategy Selector */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {strategies.map((s) => {
          const active = strategy === s.id;
          const activeStyle =
            s.accent === 'emerald'
              ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300 shadow-emerald-500/10'
              : s.accent === 'cyan'
                ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300 shadow-cyan-500/10'
                : s.accent === 'amber'
                  ? 'bg-amber-500/15 border-amber-400/50 text-amber-300 shadow-amber-500/10'
                  : 'bg-orange-500/15 border-orange-400/50 text-orange-300 shadow-orange-500/10';
          return (
            <button
              key={s.id}
              onClick={() => setStrategy(s.id)}
              className={`rounded-2xl p-3.5 border text-left transition-all cursor-pointer shadow-lg ${
                active
                  ? activeStyle
                  : 'bg-[#1E1E1E]/70 border-white/10 text-gray-300 hover:border-white/20 hover:bg-[#1E1E1E]'
              }`}
            >
              <div className="flex items-center gap-2 font-black text-xs uppercase tracking-wider">
                {s.icon}
                <span>{s.label}</span>
              </div>
              <p className="text-[11px] text-gray-400 mt-1 leading-snug">{s.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Scope & Filters Bar */}
      <div className="bg-[#1E1E1E]/75 border border-white/10 rounded-2xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Scope Pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'all', es: 'Toda la colección', en: 'Full collection' },
                {
                  id: 'almost',
                  es: `Casi completos (≥70%)`,
                  en: `Near complete (≥70%)`,
                },
                { id: 'set', es: 'Set específico', en: 'Specific set' },
                { id: 'wants', es: 'Lista Wants', en: 'Wants list' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setScope(opt.id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer border ${
                  scope === opt.id
                    ? 'bg-white text-black border-white'
                    : 'bg-white/5 text-gray-400 border-white/10 hover:text-white'
                }`}
              >
                {opt[lang]}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowAdvanced((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-gray-400 hover:text-white bg-white/5 px-3 py-1.5 rounded-xl border border-white/10 self-start md:self-auto cursor-pointer"
          >
            <SlidersHorizontal size={13} />
            <span>{lang === 'es' ? 'Ajustes' : 'Options'}</span>
            {showAdvanced ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>

        {/* Conditional Set or Wants Selector */}
        {scope === 'set' && (
          <div className="flex items-center gap-2 pt-1">
            <select
              value={selectedSetId}
              onChange={(e) => setSelectedSetId(e.target.value)}
              className="w-full sm:max-w-md bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none focus:border-emerald-400"
            >
              {incompleteSets.map((s) => (
                <option key={s.id} value={s.id} className="bg-[#18181b]">
                  {s.label} — {Math.round(s.pct)}% ({lang === 'es' ? 'Faltan' : 'Missing'}{' '}
                  {s.missingCount})
                </option>
              ))}
            </select>
          </div>
        )}

        {scope === 'wants' && (
          <div className="flex items-center gap-2 pt-1">
            {wantsLists.length > 0 ? (
              <select
                value={selectedWantsId}
                onChange={(e) => setSelectedWantsId(e.target.value)}
                className="w-full sm:max-w-md bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none focus:border-emerald-400"
              >
                {wantsLists.map((w) => (
                  <option key={w.id} value={w.id} className="bg-[#18181b]">
                    {w.name} ({w.items?.length || 0} {lang === 'es' ? 'cartas' : 'cards'})
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-xs text-amber-400 font-bold">
                {lang === 'es'
                  ? 'Aún no tienes listas de Wants creadas en este juego.'
                  : 'You do not have any Wants lists in this game yet.'}
              </p>
            )}
          </div>
        )}

        {/* Advanced Options Row */}
        {showAdvanced && (
          <div className="pt-3 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {/* Price metric */}
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-gray-500">
                {lang === 'es' ? 'Referencia precio' : 'Price metric'}
              </span>
              <div className="flex bg-black/40 p-1 rounded-xl border border-white/10">
                <button
                  onClick={() => setPriceMetric('trend')}
                  className={`flex-1 py-1.5 rounded-lg text-[10px] font-black uppercase cursor-pointer ${
                    priceMetric === 'trend' ? 'bg-emerald-500 text-black' : 'text-gray-400'
                  }`}
                >
                  Trend
                </button>
                <button
                  onClick={() => setPriceMetric('low')}
                  className={`flex-1 py-1.5 rounded-lg text-[10px] font-black uppercase cursor-pointer ${
                    priceMetric === 'low' ? 'bg-emerald-500 text-black' : 'text-gray-400'
                  }`}
                >
                  {lang === 'es' ? 'Mínimo (Low)' : 'Lowest (Low)'}
                </button>
              </div>
            </div>

            {/* Include Alt-Arts */}
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-gray-500">
                {lang === 'es' ? 'Versiones Alt-Art ★' : 'Alt-Art ★ versions'}
              </span>
              <button
                onClick={() => setIncludeAlts((v) => !v)}
                className={`w-full py-2 px-3 rounded-xl text-[10px] font-black uppercase border transition-all cursor-pointer ${
                  includeAlts
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                    : 'bg-black/40 text-gray-400 border-white/10'
                }`}
              >
                {includeAlts
                  ? lang === 'es'
                    ? '✓ Incluir Alt / SPR / GDR'
                    : '✓ Include Alt / SPR / GDR'
                  : lang === 'es'
                    ? 'Solo versiones base'
                    : 'Base versions only'}
              </button>
            </div>

            {/* Max price per card */}
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-gray-500">
                {lang === 'es' ? 'Tope por carta' : 'Max per card'}
              </span>
              <div className="flex gap-1">
                {[0, 5, 15, 30, 50].map((cap) => (
                  <button
                    key={cap}
                    onClick={() => setMaxPricePerCard(cap)}
                    className={`flex-1 py-2 rounded-xl text-[10px] font-black font-mono border cursor-pointer ${
                      maxPricePerCard === cap
                        ? 'bg-white text-black border-white'
                        : 'bg-black/40 text-gray-400 border-white/10 hover:text-white'
                    }`}
                  >
                    {cap === 0 ? '∞' : `${cap}€`}
                  </button>
                ))}
              </div>
            </div>

            {/* Player copy mode */}
            {collectionGoal === 'player' && (
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-gray-500">
                  {lang === 'es' ? 'Copias (Modo Jugador)' : 'Copies (Player Mode)'}
                </span>
                <div className="flex bg-black/40 p-1 rounded-xl border border-white/10">
                  <button
                    onClick={() => setPlayerCopyMode('playset')}
                    className={`flex-1 py-1.5 rounded-lg text-[10px] font-black uppercase cursor-pointer ${
                      playerCopyMode === 'playset' ? 'bg-orange-500 text-white' : 'text-gray-400'
                    }`}
                  >
                    Playset (x4)
                  </button>
                  <button
                    onClick={() => setPlayerCopyMode('single')}
                    className={`flex-1 py-1.5 rounded-lg text-[10px] font-black uppercase cursor-pointer ${
                      playerCopyMode === 'single' ? 'bg-orange-500 text-white' : 'text-gray-400'
                    }`}
                  >
                    1x {lang === 'es' ? 'c/u' : 'each'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Budget Meter & Impact Summary */}
      <div className="bg-[#1E1E1E]/85 border border-white/10 rounded-3xl p-5 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="text-2xl sm:text-3xl font-black text-white italic font-mono">
                {formatEur(plan.spent, lang)}
              </span>
              <span className="text-xs font-bold text-gray-400">
                / {formatEur(effectiveBudget, lang)}{' '}
                {shippingReserveEur > 0 && (
                  <span className="text-gray-500">
                    (+ {formatEur(shippingReserveEur, lang)}{' '}
                    {lang === 'es' ? 'envíos' : 'shipping'})
                  </span>
                )}
              </span>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap mt-1 text-[11px] text-gray-400">
              <span>
                <strong className="text-white">{plan.items.length}</strong>{' '}
                {lang === 'es'
                  ? plan.items.length === 1
                    ? 'carta sugerida'
                    : 'cartas sugeridas'
                  : plan.items.length === 1
                    ? 'suggested card'
                    : 'suggested cards'}
                {plan.totalCopies > plan.items.length && (
                  <span className="text-gray-500">
                    {' '}
                    ({plan.totalCopies} {lang === 'es' ? 'copias' : 'copies'})
                  </span>
                )}
              </span>
              <span className="text-white/20">•</span>
              <span>
                {lang === 'es' ? 'Sobra:' : 'Leftover:'}{' '}
                <strong className="text-emerald-300 font-mono">
                  {formatEur(plan.remaining, lang)}
                </strong>
              </span>
              {plan.savingsVs30d >= 0.5 && (
                <>
                  <span className="text-white/20">•</span>
                  <span className="text-cyan-300 font-bold">
                    {lang === 'es' ? 'Ahorro vs media 30d:' : 'Saved vs 30d avg:'}{' '}
                    {formatEur(plan.savingsVs30d, lang)}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            {dismissedIds.size > 0 && (
              <button
                onClick={() => setDismissedIds(new Set())}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 text-[11px] font-black uppercase tracking-wider cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>
                  {lang === 'es' ? 'Restaurar' : 'Restore'} ({dismissedIds.size})
                </span>
              </button>
            )}
            <button
              disabled={plan.items.length === 0}
              onClick={() => handleCopyForCardmarket('cm')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-black text-[11px] font-black uppercase tracking-wider transition-all shadow-md shadow-emerald-500/20 cursor-pointer active:scale-95"
            >
              {copiedMode === 'cm' ? <Check size={14} /> : <Copy size={14} />}
              <span>
                {copiedMode === 'cm'
                  ? lang === 'es'
                    ? '¡Copiado para Wants CM!'
                    : 'Copied for CM Wants!'
                  : lang === 'es'
                    ? 'Copiar para Cardmarket'
                    : 'Copy for Cardmarket'}
              </span>
            </button>
            <button
              disabled={plan.items.length === 0 || savingWants}
              onClick={handleSaveAsWants}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-orange-500/15 hover:bg-orange-500 text-orange-300 hover:text-white disabled:opacity-40 border border-orange-500/35 text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer active:scale-95"
            >
              <ListPlus size={14} />
              <span>
                {savingWants
                  ? lang === 'es'
                    ? 'Guardando...'
                    : 'Saving...'
                  : lang === 'es'
                    ? 'Guardar Wants'
                    : 'Save Wants'}
              </span>
            </button>
            <button
              disabled={plan.items.length === 0}
              onClick={() => handleCopyForCardmarket('summary')}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-40 text-gray-300 border border-white/10 text-[11px] font-black uppercase tracking-wider cursor-pointer"
              title={
                lang === 'es'
                  ? 'Copiar resumen con códigos y precios'
                  : 'Copy summary with codes & prices'
              }
            >
              {copiedMode === 'summary' ? <Check size={14} className="text-emerald-400" /> : <Copy size={13} />}
              <span className="hidden sm:inline">{lang === 'es' ? 'Resumen' : 'Summary'}</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="w-full h-2.5 bg-black/60 rounded-full overflow-hidden border border-white/10">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-400 transition-all duration-500 rounded-full"
              style={{ width: `${budgetUsedPct}%` }}
            />
          </div>
          {copiedMode === 'cm' && (
            <div className="flex items-center justify-between gap-2 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-2 text-[11px] text-emerald-200">
              <span>
                {lang === 'es'
                  ? 'Lista copiada. Pégala en Cardmarket → Wants → "Add multiple" y usa el Shopping Wizard para agrupar vendedores y ahorrar envío.'
                  : 'List copied! Paste it into Cardmarket → Wants → "Add multiple" and run the Shopping Wizard to bundle sellers and save shipping.'}
              </span>
              <a
                href="https://www.cardmarket.com/en/DragonBallSuper/Wants"
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center gap-1 font-black text-emerald-300 hover:underline uppercase"
              >
                <span>Wants CM</span>
                <ExternalLink size={12} />
              </a>
            </div>
          )}
          {savedFeedback && (
            <div className="bg-orange-500/15 border border-orange-500/35 rounded-xl px-3 py-2 text-[11px] font-bold text-orange-200">
              ✓ {savedFeedback}
            </div>
          )}
        </div>

        {/* Set Completion Impact Badges */}
        {(plan.completedSets.length > 0 || plan.progressedSets.length > 0) && (
          <div className="flex items-center gap-2 flex-wrap pt-1">
            {plan.completedSets.map((s) => (
              <button
                key={`comp-${s.id}`}
                onClick={() => onOpenSet(s.id, true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-black cursor-pointer hover:bg-amber-500/25 transition-colors"
              >
                <Trophy size={12} />
                <span>
                  {lang === 'es' ? `¡Completa ${s.label} al 100%!` : `Completes ${s.label} to 100%!`}
                </span>
              </button>
            ))}
            {plan.progressedSets.map((s) => (
              <button
                key={`prog-${s.id}`}
                onClick={() => onOpenSet(s.id, true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-[10px] font-bold cursor-pointer hover:bg-emerald-500/20 transition-colors"
              >
                <Sparkles size={11} />
                <span>
                  {s.label}: {s.beforePct}% → {s.afterPct}%
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Suggested Cart List */}
      {plan.items.length > 0 ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-black uppercase tracking-widest text-gray-400">
              {lang === 'es'
                ? `Cesta sugerida (${plan.items.length})`
                : `Suggested cart (${plan.items.length})`}
            </h3>
            {unpricedCount > 0 && (
              <span className="text-[10px] text-gray-500 inline-flex items-center gap-1">
                <Info size={11} />
                {lang === 'es'
                  ? `${unpricedCount} faltantes sin precio CM omitidas`
                  : `${unpricedCount} unpriced missing cards omitted`}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {plan.items.map((item) => {
              const delta = item.priceInfo.delta30Pct;
              const isDrop = delta !== null && delta <= -2;
              const isRise = delta !== null && delta >= 5;
              const thumb = getOptimizedImageUrl(item.card.imageUrl, 160);

              return (
                <div
                  key={`${item.card.id}-${item.setId}`}
                  className="bg-[#1E1E1E]/80 hover:bg-[#232329] border border-white/8 hover:border-emerald-500/30 rounded-2xl p-3 flex items-center gap-3 transition-all group"
                >
                  {/* Thumbnail */}
                  <button
                    onClick={() => onSelectCard(item.card)}
                    className="w-14 h-20 rounded-xl overflow-hidden bg-black/50 border border-white/10 shrink-0 relative cursor-pointer"
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={item.card.name}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[9px] font-mono text-gray-600">
                        {item.card.cardNumber}
                      </div>
                    )}
                    <span className="absolute bottom-0.5 right-0.5 bg-black/80 text-white text-[9px] font-black px-1 rounded">
                      {item.card.rarity}
                    </span>
                  </button>

                  {/* Card Info */}
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        onClick={() => onSelectCard(item.card)}
                        className="text-left min-w-0 cursor-pointer"
                      >
                        <p className="text-xs sm:text-sm font-black text-white group-hover:text-emerald-300 transition-colors truncate">
                          {item.card.name}
                        </p>
                        <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                          <span className="text-[10px] font-mono text-gray-400">
                            {item.card.cardNumber}
                          </span>
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-white/5 text-gray-300 border border-white/10">
                            {item.setId}
                            {item.setPct > 0 ? ` · ${Math.round(item.setPct)}%` : ''}
                          </span>
                          {isDrop && (
                            <span className="text-[10px] font-black px-1.5 py-0.2 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                              {delta}% 30d
                            </span>
                          )}
                          {isRise && (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-rose-500/10 text-rose-300 border border-rose-500/20">
                              +{delta}% 30d
                            </span>
                          )}
                        </div>
                      </button>

                      {/* Dismiss button */}
                      <button
                        onClick={() =>
                          setDismissedIds((prev) => {
                            const next = new Set(prev);
                            next.add(item.card.id);
                            return next;
                          })
                        }
                        className="p-1 rounded-lg text-gray-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                        title={
                          lang === 'es'
                            ? 'Descartar y rellenar presupuesto con otra carta'
                            : 'Dismiss & refill budget with next card'
                        }
                      >
                        <X size={14} />
                      </button>
                    </div>

                    {/* Price & Qty row */}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        {item.missingQty > 1 ? (
                          <div className="inline-flex items-center bg-black/50 border border-white/10 rounded-lg overflow-hidden">
                            <button
                              onClick={() =>
                                setQtyOverrides((prev) => ({
                                  ...prev,
                                  [item.card.id]: Math.max(1, item.plannedQty - 1),
                                }))
                              }
                              className="px-1.5 py-1 text-gray-400 hover:text-white cursor-pointer"
                            >
                              <Minus size={11} />
                            </button>
                            <span className="px-1.5 text-[11px] font-black font-mono text-white">
                              ×{item.plannedQty}
                            </span>
                            <button
                              onClick={() =>
                                setQtyOverrides((prev) => ({
                                  ...prev,
                                  [item.card.id]: Math.min(item.missingQty, item.plannedQty + 1),
                                }))
                              }
                              className="px-1.5 py-1 text-gray-400 hover:text-white cursor-pointer"
                            >
                              <Plus size={11} />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] font-black font-mono px-2 py-0.5 rounded-md bg-white/5 text-gray-300 border border-white/10">
                            ×{item.plannedQty}
                          </span>
                        )}
                        <span className="text-sm font-black text-emerald-300 font-mono">
                          {formatEur(item.lineTotal, lang)}
                        </span>
                        {item.plannedQty > 1 && (
                          <span className="text-[10px] text-gray-500 font-mono">
                            ({formatEur(item.unitPrice, lang)}/u)
                          </span>
                        )}
                      </div>

                      <a
                        href={getCardmarketSearchUrl(item.card)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500 text-emerald-300 hover:text-black border border-emerald-500/30 text-[10px] font-black uppercase tracking-wider transition-all"
                      >
                        <span>CM</span>
                        <ArrowUpRight size={11} />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-[#1E1E1E]/60 border border-dashed border-white/10 rounded-3xl p-10 text-center space-y-3">
          <ShoppingBag size={32} className="text-gray-600 mx-auto" />
          <p className="text-sm font-black text-white uppercase">
            {effectiveBudget <= 0
              ? lang === 'es'
                ? 'La reserva de envío supera tu presupuesto'
                : 'Shipping reserve exceeds your budget'
              : scope === 'almost' && almostCompleteStandardSets.length === 0
                ? lang === 'es'
                  ? 'No tienes sets por encima del 70% todavía'
                  : 'No sets above 70% completion yet'
                : totalMissingInScope === 0
                  ? lang === 'es'
                    ? '¡No te falta ninguna carta en este filtro!'
                    : 'No missing cards in this scope!'
                  : lang === 'es'
                    ? 'Ninguna carta faltante encaja en este presupuesto'
                    : 'No missing card fits within this budget'}
          </p>
          <p className="text-xs text-gray-400 max-w-md mx-auto">
            {scope === 'almost' && almostCompleteStandardSets.length === 0
              ? lang === 'es'
                ? 'Cambia el origen a "Toda la colección" o elige un set específico para ver sugerencias.'
                : 'Switch scope to "Full collection" or pick a specific set to get suggestions.'
              : lang === 'es'
                ? 'Prueba a subir el presupuesto, reducir la reserva de envío o ajustar el tope por carta.'
                : 'Try increasing your budget, lowering the shipping buffer, or adjusting the per-card cap.'}
          </p>
          {scope === 'almost' && almostCompleteStandardSets.length === 0 && (
            <button
              onClick={() => setScope('all')}
              className="mt-2 px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-black uppercase tracking-wider cursor-pointer"
            >
              {lang === 'es' ? 'Ver toda la colección' : 'Switch to Full Collection'}
            </button>
          )}
        </div>
      )}

      {/* Transparent Disclaimer Footer */}
      <div className="text-[10px] text-gray-500 flex items-start gap-2 px-2">
        <Info size={13} className="shrink-0 mt-0.5 text-gray-600" />
        <p>
          {lang === 'es'
            ? 'Los precios son orientativos basados en la guía diaria oficial de Cardmarket (EUR) y no leen tu saldo privado de cuenta. Usa "Copiar para Cardmarket" y su Shopping Wizard para encontrar los mejores vendedores combinados.'
            : 'Prices are estimates based on Cardmarket official daily EUR price guide and do not read your private account balance. Use "Copy for Cardmarket" with Cardmarket\'s Shopping Wizard to bundle sellers.'}
        </p>
      </div>
    </div>
  );
};

export default CardmarketBudgetPlanner;
