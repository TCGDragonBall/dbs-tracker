export interface MissingCardLike {
  id: string;
  cardNumber?: string;
  name?: string;
  rarity?: string;
  type?: string;
  expansion?: string;
  sourceProduct?: string;
}

const EXTERNAL_EVENT_TAGS = new Set([
  'event',
  'tournament',
  'judge',
  'giant',
  'championship',
  'ultimate-battle',
  'serial',
  'anniversary',
  'winner',
  'sleeve',
  'playmat',
  'case',
  'separator',
]);

// Matches external promo / event / tournament / judge / pre-release / serial / championship suffixes
// Does NOT match native booster suffixes like _A, _AA, _A_FB05, _A_SB01, _B_SB01, _SPR, _SLR, _GDR, _AGDR, _SCR
const EXTERNAL_VARIANT_ID_REGEX =
  /_(PR\d*|EP\d*|JP\d*|TP\d*|RE\d*|UB\d*|CP\d*|AS\d*|ANNY|PACS\d*|GS\d*|SE\d*|CS\d+|TS\d+|LP\d+|LCP\d+|JSP\d+|JEP\d+|FEST\d*|GC\d*|BCGF\d*|CH\d*|CM\d*|FNL\d*|WC\d*|RTW|PCC\d*|SZ|40TH|W)(?:_|$)/i;

/**
 * Returns true if a card is an external Event/Tournament/Judge/Pre-Release/Championship/Serial/Anniversary
 * variant rather than a native card pulled from a standard booster/starter set.
 */
export function isExternalEventOrPromoVariant(
  card: MissingCardLike,
  tags?: readonly string[]
): boolean {
  if (tags && tags.length > 0) {
    for (let i = 0; i < tags.length; i++) {
      if (EXTERNAL_EVENT_TAGS.has(tags[i])) return true;
    }
  }
  const id = (card.id || '').toUpperCase();
  if (!id.includes('_')) return false;
  return EXTERNAL_VARIANT_ID_REGEX.test(id);
}

/**
 * Returns true if the card is an Alternate Art / High-Rarity variant (used for planner filters).
 */
export function isAltOrHighRarityVariant(card: MissingCardLike): boolean {
  const r = (card.rarity || '').toUpperCase().trim();
  const id = (card.id || '').toUpperCase();
  return (
    r.includes('*') ||
    r.includes('★') ||
    r === 'SPR' ||
    r === 'GDR' ||
    r === 'AGDR' ||
    r === 'SLR' ||
    r === 'LEADER RARE' ||
    id.includes('_A') ||
    id.includes('_SPR') ||
    id.includes('_SLR') ||
    id.includes('_GDR') ||
    id.includes('_AGDR')
  );
}

/**
 * Shared target quantity calculation for Collector (1) vs Player (4 standard, 1 Leader/SCR/GDR/SLR/Marker/Playmat).
 */
export function getTargetQuantityShared(
  card: MissingCardLike,
  goal: 'collector' | 'player'
): number {
  if (goal === 'collector') return 1;
  const cardType = card.type || '';
  const rarity = (card.rarity || '').toUpperCase().trim();
  const id = card.id || '';
  const isOneUnitOnly =
    (cardType.includes('Leader') && !cardType.toLowerCase().includes('z-leader')) ||
    id.includes('_SLR') ||
    cardType.includes('Marker') ||
    cardType.toLowerCase().includes('merit') ||
    cardType.includes('Playmat') ||
    cardType.includes('Sleeve') ||
    cardType.includes('Case') ||
    cardType.includes('Separator') ||
    cardType.includes('Storage Box') ||
    cardType.includes('Accessory') ||
    cardType.includes('Binder') ||
    rarity === 'SCR' ||
    rarity.startsWith('SCR*') ||
    rarity.startsWith('SCR★') ||
    rarity === 'GDR' ||
    rarity === 'AGDR' ||
    rarity === 'LEADER RARE' ||
    /_CS[1-3]/.test(id) ||
    /_TS0[1-9]/.test(id);
  return isOneUnitOnly ? 1 : 4;
}

/**
 * Computes the deduplication key used in Player mode to merge quantities across alternate/promo printings
 * of the same functional game card.
 */
export function getCardDedupKey(card: MissingCardLike): string {
  const raw = card.cardNumber || card.id || '';
  const baseId = raw.split('_')[0];
  const rarity = (card.rarity || '').toUpperCase().trim();
  if (rarity === 'SPR' || rarity === 'GDR' || rarity === 'AGDR' || (card.id || '').includes('_SLR')) {
    return `${baseId}_${rarity || 'SLR'}`;
  }
  if (rarity === 'SCR' || rarity.startsWith('SCR*') || rarity.startsWith('SCR★')) {
    return `${baseId}_SCR`;
  }
  return baseId;
}

/**
 * Pre-computes total owned copies per dedupKey across the entire catalog (used in Player mode so
 * copies of Alt-Art / Event / Promo printings count toward a standard set's playset completion).
 */
export function buildPlayerOwnedByDedupKey<T extends MissingCardLike>(
  allCards: readonly T[],
  getQty: (cardId: string) => number
): Map<string, number> {
  const map = new Map<string, number>();
  for (let i = 0; i < allCards.length; i++) {
    const c = allCards[i];
    const qty = getQty(c.id);
    if (qty <= 0) continue;
    const key = getCardDedupKey(c);
    map.set(key, (map.get(key) || 0) + qty);
  }
  return map;
}

/**
 * Filters a set's cards down to its native core cards for standard sets (excluding external Event/Tournament/
 * Judge/Pre-Release/Championship/Serial/Anniversary reprints, which have their own dedicated folders).
 * Virtual/Event/Promo sets are returned untouched.
 */
export function filterCoreSetCards<T extends MissingCardLike>(
  setCards: readonly T[],
  options: {
    setId: string;
    isVirtual: boolean;
    getTags?: (card: T) => readonly string[];
    extraSetIds?: ReadonlySet<string>;
  }
): T[] {
  const { setId, isVirtual, getTags, extraSetIds } = options;
  if (isVirtual || setId === 'PR' || setId === 'P' || setId === 'FP' || setId === 'Todos') {
    return setCards as T[];
  }
  const out: T[] = [];
  for (let i = 0; i < setCards.length; i++) {
    const c = setCards[i];
    if (extraSetIds?.has(c.id)) {
      out.push(c);
      continue;
    }
    const tags = getTags ? getTags(c) : undefined;
    if (!isExternalEventOrPromoVariant(c, tags)) {
      out.push(c);
    }
  }
  return out;
}

/**
 * Unified set/category completion stats for Collector and Player modes.
 * When externalPlayerOwnedByKey is supplied (standard sets in Player mode), copies of alt/event
 * versions owned anywhere in the catalog credit the playset requirement of that card.
 */
export function getDeduplicatedStatsShared<T extends MissingCardLike>(
  subsetCards: readonly T[],
  getQty: (cardId: string) => number,
  goal: 'collector' | 'player',
  externalPlayerOwnedByKey?: ReadonlyMap<string, number>
): { total: number; owned: number } {
  if (goal === 'collector') {
    let total = 0;
    let owned = 0;
    for (let i = 0; i < subsetCards.length; i++) {
      const c = subsetCards[i];
      const target = 1;
      const qty = getQty(c.id);
      total += target;
      if (qty > 0) owned += 1;
    }
    return { total, owned: Math.max(0, Math.min(owned, total)) };
  }

  const baseMap = new Map<string, { needed: number; ownedInSubset: number }>();
  for (let i = 0; i < subsetCards.length; i++) {
    const c = subsetCards[i];
    const key = getCardDedupKey(c);
    const target = getTargetQuantityShared(c, goal);
    const qty = getQty(c.id);
    const existing = baseMap.get(key);
    if (!existing) {
      baseMap.set(key, { needed: target, ownedInSubset: qty });
    } else {
      if (target > existing.needed) existing.needed = target;
      existing.ownedInSubset += qty;
    }
  }

  let total = 0;
  let owned = 0;
  baseMap.forEach((v, key) => {
    const combinedOwned = externalPlayerOwnedByKey
      ? Math.max(v.ownedInSubset, externalPlayerOwnedByKey.get(key) || 0)
      : v.ownedInSubset;
    total += v.needed;
    owned += Math.min(combinedOwned, v.needed);
  });
  return { total, owned: Math.max(0, Math.min(owned, total)) };
}

/**
 * Ranks candidate printings of the same dedupKey to pick the single cleanest canonical card
 * to display in "Missing" views and Budget Planner (base non-underscore card wins).
 */
function getCanonicalPrintingRank<T extends MissingCardLike>(
  card: T,
  tags?: readonly string[],
  preferAltOnly = false
): number {
  const id = card.id || '';
  const hasUnderscore = id.includes('_');
  const isExternal = isExternalEventOrPromoVariant(card, tags);
  const isAlt = hasUnderscore && !isExternal;

  if (preferAltOnly) {
    if (isAlt) return 0;
    if (!hasUnderscore) return 1;
    return 2;
  }

  // Standard canonical preference: Base (no underscore) > Native Alt > External Promo
  if (!hasUnderscore) return 0;
  if (!isExternal) return 1;
  return 2;
}

export interface MissingCardEntry<T extends MissingCardLike> {
  card: T;
  dedupKey: string;
  ownedQty: number;
  targetQty: number;
  missingQty: number;
}

/**
 * Computes the exact list of truly missing cards for a given card scope.
 * Guarantees 100% consistency with getDeduplicatedStatsShared:
 *  - Collector mode: 1 entry per missing card in subsetCards (qty < 1)
 *  - Player mode: 1 canonical representative entry per unsatisfied dedupKey (combinedOwned < targetQty),
 *    with exact remaining copies (missingQty = targetQty - combinedOwned).
 */
export function computeMissingCardEntries<T extends MissingCardLike>(
  subsetCards: readonly T[],
  options: {
    getQty: (cardId: string) => number;
    goal: 'collector' | 'player';
    externalPlayerOwnedByKey?: ReadonlyMap<string, number>;
    getTags?: (card: T) => readonly string[];
    preferAltOnly?: boolean;
  }
): MissingCardEntry<T>[] {
  const { getQty, goal, externalPlayerOwnedByKey, getTags, preferAltOnly = false } = options;

  if (goal === 'collector') {
    const entries: MissingCardEntry<T>[] = [];
    for (let i = 0; i < subsetCards.length; i++) {
      const c = subsetCards[i];
      const qty = getQty(c.id);
      if (qty < 1) {
        entries.push({
          card: c,
          dedupKey: c.id,
          ownedQty: qty,
          targetQty: 1,
          missingQty: 1,
        });
      }
    }
    return entries;
  }

  // Player mode: group by dedupKey, sum copies across versions, emit 1 canonical card per missing key
  const groups = new Map<
    string,
    {
      needed: number;
      ownedInSubset: number;
      rep: T;
      repRank: number;
    }
  >();

  for (let i = 0; i < subsetCards.length; i++) {
    const c = subsetCards[i];
    const key = getCardDedupKey(c);
    const target = getTargetQuantityShared(c, goal);
    const qty = getQty(c.id);
    const rank = getCanonicalPrintingRank(c, getTags ? getTags(c) : undefined, preferAltOnly);
    const existing = groups.get(key);
    if (!existing) {
      groups.set(key, {
        needed: target,
        ownedInSubset: qty,
        rep: c,
        repRank: rank,
      });
    } else {
      if (target > existing.needed) existing.needed = target;
      existing.ownedInSubset += qty;
      if (rank < existing.repRank || (rank === existing.repRank && c.id.length < existing.rep.id.length)) {
        existing.rep = c;
        existing.repRank = rank;
      }
    }
  }

  const entries: MissingCardEntry<T>[] = [];
  groups.forEach((g, key) => {
    const combinedOwned = externalPlayerOwnedByKey
      ? Math.max(g.ownedInSubset, externalPlayerOwnedByKey.get(key) || 0)
      : g.ownedInSubset;
    if (combinedOwned < g.needed) {
      entries.push({
        card: g.rep,
        dedupKey: key,
        ownedQty: combinedOwned,
        targetQty: g.needed,
        missingQty: g.needed - combinedOwned,
      });
    }
  });

  return entries;
}
