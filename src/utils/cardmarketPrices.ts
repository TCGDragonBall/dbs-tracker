export type PriceTuple = [number, number, number, number, number, number]; // [trend, low, avg1, avg7, avg30, idProduct]

export interface CardmarketPriceIndex {
  updatedAt: string;
  catalogAt?: string | null;
  stats?: {
    totalProducts: number;
    pricedProducts: number;
    codeKeys: number;
    nameKeys: number;
  };
  byCode: Record<string, PriceTuple[]>;
  byName: Record<string, PriceTuple[]>;
}

export interface CardPriceInfo {
  trend: number;
  low: number;
  avg1: number;
  avg7: number;
  avg30: number;
  idProduct: number;
  delta30Pct: number | null;
  delta7Pct: number | null;
}

export interface PortfolioSnapshot {
  date: string; // YYYY-MM-DD
  trendEur: number;
  lowEur: number;
  uniqueCards: number;
}

export type PerformanceRange = '7D' | '30D' | '3M' | '1A';

export interface PerformancePoint {
  label: string;
  date: string;
  value: number;
}

export interface PortfolioValuation {
  totalTrend: number;
  totalLow: number;
  totalAvg1: number;
  totalAvg7: number;
  totalAvg30: number;
  pricedOwnedUnique: number;
  totalOwnedUnique: number;
  delta30Eur: number;
  delta30Pct: number | null;
  delta7Eur: number;
  delta7Pct: number | null;
  topValuableCards: {
    card: any;
    qty: number;
    unitTrend: number;
    totalValue: number;
    delta30Pct: number | null;
  }[];
}

let cachedPriceIndex: CardmarketPriceIndex | null = null;
let inflightFetch: Promise<CardmarketPriceIndex | null> | null = null;

export async function loadCardmarketPrices(): Promise<CardmarketPriceIndex | null> {
  if (cachedPriceIndex) return cachedPriceIndex;
  if (inflightFetch) return inflightFetch;

  inflightFetch = fetch('/prices/cm-prices.json')
    .then(async (res) => {
      if (!res.ok) return null;
      const data = (await res.json()) as CardmarketPriceIndex;
      cachedPriceIndex = data;
      return data;
    })
    .catch((err) => {
      console.warn('[CardmarketPrices] Unable to load price index:', err);
      return null;
    })
    .finally(() => {
      inflightFetch = null;
    });

  return inflightFetch;
}

function normalizeNameClient(raw: string): string {
  return String(raw || '')
    .replace(/\(Alt(?:ernate)?(?:\s*Art)?\)|\(Parallel\)|\(SPR\)|\(GDR\)|\(SCR\)|\(SLR\)|\(Gold\)|\(Silver\)/gi, '')
    .replace(/\[Fusion World\]/gi, '')
    .replace(/\/\/|\/|:/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function getCardVariantTier(card: { id?: string; rarity?: string; name?: string }): 0 | 1 | 2 {
  const r = (card.rarity || '').toUpperCase().trim();
  const id = (card.id || '').toUpperCase();
  const name = (card.name || '').toLowerCase();

  if (
    r === 'GDR' ||
    r === 'AGDR' ||
    r.includes('**') ||
    r.includes('★★') ||
    id.includes('_AA') ||
    id.includes('_P2') ||
    id.includes('_GDR') ||
    id.includes('_AGDR') ||
    name.includes('super alt') ||
    name.includes('gold')
  ) {
    return 2;
  }
  if (
    r === 'SPR' ||
    r === 'SLR' ||
    r === 'LEADER RARE' ||
    r === 'PRW' ||
    r === 'RLR' ||
    r.includes('*') ||
    r.includes('★') ||
    id.includes('_A') ||
    id.includes('_P1') ||
    id.includes('_SPR') ||
    id.includes('_SLR') ||
    name.includes('(alt)')
  ) {
    return 1;
  }
  return 0;
}

function tupleToInfo(t: PriceTuple): CardPriceInfo {
  const [trend, low, avg1, avg7, avg30, idProduct] = t;
  const delta30Pct = avg30 > 0 ? Math.round(((trend - avg30) / avg30) * 1000) / 10 : null;
  const delta7Pct = avg7 > 0 ? Math.round(((trend - avg7) / avg7) * 1000) / 10 : null;
  return { trend, low, avg1, avg7, avg30, idProduct, delta30Pct, delta7Pct };
}

export function lookupCardmarketPrice(
  card: { id: string; cardNumber?: string; name?: string; rarity?: string; type?: string },
  index: CardmarketPriceIndex | null
): CardPriceInfo | null {
  if (!index || !card) return null;

  const variantTier = getCardVariantTier(card);
  const rawCode = (card.cardNumber || card.id || '').toUpperCase();
  const baseCode = rawCode.split('_')[0];

  // 1. Direct code match (covers ~98% of Fusion World, Energy Markers, and coded Masters promos)
  const codeCandidates = index.byCode[baseCode];
  if (codeCandidates && codeCandidates.length > 0) {
    if (variantTier === 2) {
      return tupleToInfo(codeCandidates[codeCandidates.length - 1]);
    }
    if (variantTier === 1 && codeCandidates.length > 1) {
      return tupleToInfo(codeCandidates[Math.min(1, codeCandidates.length - 1)]);
    }
    return tupleToInfo(codeCandidates[0]);
  }

  // 2. Exact normalized name match (covers Masters cards)
  if (card.name) {
    const fullNorm = normalizeNameClient(card.name);
    let nameCandidates = index.byName[fullNorm];

    // If two-sided leader ("Front / Back"), also try front side alone
    if (!nameCandidates && (card.name.includes('/') || card.name.includes('//'))) {
      const front = card.name.split(/\/\/|\//)[0].trim();
      const frontNorm = normalizeNameClient(front);
      if (frontNorm.length >= 4) {
        nameCandidates = index.byName[frontNorm];
      }
    }

    if (nameCandidates && nameCandidates.length > 0) {
      const r = (card.rarity || '').toUpperCase().trim();
      const isHighRarity =
        variantTier >= 1 || r.startsWith('SCR') || r === 'GDR' || r === 'AGDR' || r === 'SPR';
      if (isHighRarity && nameCandidates.length > 1) {
        return tupleToInfo(nameCandidates[nameCandidates.length - 1]);
      }
      return tupleToInfo(nameCandidates[0]);
    }
  }

  return null;
}

export function getCardmarketSearchUrl(card: {
  cardNumber?: string;
  id?: string;
  name?: string;
}): string {
  const baseCode = (card.cardNumber || card.id || '').split('_')[0].trim();
  const isFWCode = /^(FB\d+|FS\d+|SB\d+|FP-\d+|E-\d+|ST\d+)/i.test(baseCode);

  if (isFWCode) {
    return `https://www.cardmarket.com/en/DragonBallSuper/Products/Search?searchString=${encodeURIComponent(baseCode)}`;
  }

  // For Masters, clean name gives exact matches on Cardmarket search
  const cleanName = (card.name || baseCode)
    .replace(/\s*\(Alt(?:ernate)?(?:\s*Art)?\)\s*/gi, '')
    .split(/\/\/|\//)[0]
    .trim();
  return `https://www.cardmarket.com/en/DragonBallSuper/Products/Search?searchString=${encodeURIComponent(cleanName || baseCode)}`;
}

export function formatEur(value: number, lang: 'es' | 'en' = 'es'): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat(lang === 'es' ? 'es-ES' : 'en-IE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function evaluatePortfolioValue(
  cards: any[],
  inventoryMap: Map<string, number>,
  priceIndex: CardmarketPriceIndex | null
): PortfolioValuation {
  let totalTrend = 0;
  let totalLow = 0;
  let totalAvg1 = 0;
  let totalAvg7 = 0;
  let totalAvg30 = 0;
  let pricedOwnedUnique = 0;
  let totalOwnedUnique = 0;
  const valuables: PortfolioValuation['topValuableCards'] = [];

  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];
    const qty = inventoryMap.get(card.id) || 0;
    if (qty <= 0) continue;
    totalOwnedUnique++;

    const price = lookupCardmarketPrice(card, priceIndex);
    if (!price || price.trend <= 0) continue;

    pricedOwnedUnique++;
    const lineTrend = price.trend * qty;
    totalTrend += lineTrend;
    totalLow += price.low * qty;
    totalAvg1 += (price.avg1 || price.trend) * qty;
    totalAvg7 += (price.avg7 || price.trend) * qty;
    totalAvg30 += (price.avg30 || price.avg7 || price.trend) * qty;

    valuables.push({
      card,
      qty,
      unitTrend: price.trend,
      totalValue: lineTrend,
      delta30Pct: price.delta30Pct,
    });
  }

  valuables.sort((a, b) => b.unitTrend - a.unitTrend || b.totalValue - a.totalValue);

  const r2 = (n: number) => Math.round(n * 100) / 100;
  totalTrend = r2(totalTrend);
  totalLow = r2(totalLow);
  totalAvg1 = r2(totalAvg1);
  totalAvg7 = r2(totalAvg7);
  totalAvg30 = r2(totalAvg30);

  const delta30Eur = r2(totalTrend - totalAvg30);
  const delta30Pct = totalAvg30 > 0 ? Math.round(((totalTrend - totalAvg30) / totalAvg30) * 1000) / 10 : null;
  const delta7Eur = r2(totalTrend - totalAvg7);
  const delta7Pct = totalAvg7 > 0 ? Math.round(((totalTrend - totalAvg7) / totalAvg7) * 1000) / 10 : null;

  return {
    totalTrend,
    totalLow,
    totalAvg1,
    totalAvg7,
    totalAvg30,
    pricedOwnedUnique,
    totalOwnedUnique,
    delta30Eur,
    delta30Pct,
    delta7Eur,
    delta7Pct,
    topValuableCards: valuables.slice(0, 10),
  };
}

const HISTORY_KEY_PREFIX = 'dbs_cm_portfolio_history_v1_';

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadLocalPortfolioHistory(gameType: 'masters' | 'fusion'): PortfolioSnapshot[] {
  try {
    const raw = window.localStorage.getItem(`${HISTORY_KEY_PREFIX}${gameType}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function mergeAndSavePortfolioSnapshot(
  gameType: 'masters' | 'fusion',
  existing: PortfolioSnapshot[],
  valuation: PortfolioValuation
): { next: PortfolioSnapshot[]; changed: boolean } {
  if (valuation.totalOwnedUnique === 0 || valuation.totalTrend <= 0) {
    return { next: existing, changed: false };
  }

  const today = getTodayIsoDate();
  const map = new Map<string, PortfolioSnapshot>();
  for (const s of existing) {
    if (s && s.date && typeof s.trendEur === 'number') {
      map.set(s.date, s);
    }
  }

  const prevToday = map.get(today);
  const nextSnap: PortfolioSnapshot = {
    date: today,
    trendEur: valuation.totalTrend,
    lowEur: valuation.totalLow,
    uniqueCards: valuation.totalOwnedUnique,
  };

  const changed =
    !prevToday ||
    Math.abs(prevToday.trendEur - nextSnap.trendEur) >= 0.5 ||
    prevToday.uniqueCards !== nextSnap.uniqueCards;

  if (!changed) {
    return { next: existing, changed: false };
  }

  map.set(today, nextSnap);
  const next = Array.from(map.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-365);

  try {
    window.localStorage.setItem(`${HISTORY_KEY_PREFIX}${gameType}`, JSON.stringify(next));
  } catch {
    // ignore storage quota
  }

  return { next, changed: true };
}

function addDaysIso(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function formatShortDateLabel(isoDate: string, lang: 'es' | 'en', includeMonthOnly = false): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (includeMonthOnly) {
    return dt.toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', { month: 'short', timeZone: 'UTC' });
  }
  return dt.toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

/**
 * Builds a clean performance curve for 7D, 30D, 3M, and 1A.
 * Combines real saved user daily snapshots with Cardmarket's official 30d/7d/1d/trend market benchmarks
 * so the chart delivers accurate day/week/month performance immediately on Day 1 and grows richer over time.
 */
export function buildPerformanceSeries(
  range: PerformanceRange,
  valuation: PortfolioValuation,
  snapshots: PortfolioSnapshot[],
  lang: 'es' | 'en'
): {
  points: PerformancePoint[];
  startValue: number;
  endValue: number;
  deltaEur: number;
  deltaPct: number | null;
  hasRealSnapshotsInRange: boolean;
} {
  const today = getTodayIsoDate();
  const snapByDate = new Map<string, number>();
  for (const s of snapshots) {
    snapByDate.set(s.date, s.trendEur);
  }
  snapByDate.set(today, valuation.totalTrend);

  const r2 = (n: number) => Math.round(n * 100) / 100;
  const points: PerformancePoint[] = [];

  // Helper: market benchmark anchor value for a day offset <= 0 (0=today, -1=avg1, -7=avg7, -30=avg30)
  const marketAnchor = (offsetDays: number): number => {
    if (offsetDays >= 0) return valuation.totalTrend;
    if (offsetDays === -1) return valuation.totalAvg1 || valuation.totalTrend;
    if (offsetDays > -7) {
      const t = (Math.abs(offsetDays) - 1) / 6;
      const a1 = valuation.totalAvg1 || valuation.totalTrend;
      const a7 = valuation.totalAvg7 || a1;
      return r2(a1 + (a7 - a1) * t);
    }
    if (offsetDays === -7) return valuation.totalAvg7 || valuation.totalTrend;
    if (offsetDays > -30) {
      const t = (Math.abs(offsetDays) - 7) / 23;
      const a7 = valuation.totalAvg7 || valuation.totalTrend;
      const a30 = valuation.totalAvg30 || a7;
      return r2(a7 + (a30 - a7) * t);
    }
    return valuation.totalAvg30 || valuation.totalAvg7 || valuation.totalTrend;
  };

  let realSnapsUsed = 0;

  if (range === '7D') {
    for (let off = -6; off <= 0; off++) {
      const iso = addDaysIso(today, off);
      const saved = snapByDate.get(iso);
      if (saved !== undefined && off < 0) realSnapsUsed++;
      points.push({
        date: iso,
        label: off === 0 ? (lang === 'es' ? 'Hoy' : 'Today') : formatShortDateLabel(iso, lang),
        value: saved !== undefined ? saved : marketAnchor(off),
      });
    }
  } else if (range === '30D') {
    // 7 checkpoints across 30 days (every ~5 days + today)
    const offsets = [-30, -25, -20, -15, -10, -7, -3, -1, 0];
    for (const off of offsets) {
      const iso = addDaysIso(today, off);
      const saved = snapByDate.get(iso);
      if (saved !== undefined && off < 0) realSnapsUsed++;
      points.push({
        date: iso,
        label: off === 0 ? (lang === 'es' ? 'Hoy' : 'Today') : formatShortDateLabel(iso, lang),
        value: saved !== undefined ? saved : marketAnchor(off),
      });
    }
  } else if (range === '3M') {
    // Weekly buckets across ~90 days (13 weeks)
    const cutoff = addDaysIso(today, -90);
    const inWindow = snapshots.filter((s) => s.date >= cutoff && s.date < today);
    if (inWindow.length >= 4) {
      realSnapsUsed = inWindow.length;
      const step = Math.max(1, Math.floor(inWindow.length / 10));
      for (let i = 0; i < inWindow.length; i += step) {
        points.push({
          date: inWindow[i].date,
          label: formatShortDateLabel(inWindow[i].date, lang),
          value: inWindow[i].trendEur,
        });
      }
      points.push({
        date: today,
        label: lang === 'es' ? 'Hoy' : 'Today',
        value: valuation.totalTrend,
      });
    } else {
      // Seed with real market anchors from -30d to today until 3M snapshots accumulate
      const offsets = [-30, -21, -14, -7, -1, 0];
      for (const off of offsets) {
        const iso = addDaysIso(today, off);
        const saved = snapByDate.get(iso);
        if (saved !== undefined && off < 0) realSnapsUsed++;
        points.push({
          date: iso,
          label: off === 0 ? (lang === 'es' ? 'Hoy' : 'Today') : formatShortDateLabel(iso, lang),
          value: saved !== undefined ? saved : marketAnchor(off),
        });
      }
    }
  } else {
    // 1A: Monthly buckets across last 12 months
    const cutoff = addDaysIso(today, -365);
    const inWindow = snapshots.filter((s) => s.date >= cutoff);
    const byMonth = new Map<string, PortfolioSnapshot>();
    for (const s of inWindow) {
      const ym = s.date.slice(0, 7);
      byMonth.set(ym, s); // latest snapshot of each month
    }
    const monthlyList = Array.from(byMonth.values()).sort((a, b) => a.date.localeCompare(b.date));
    if (monthlyList.length >= 2) {
      realSnapsUsed = monthlyList.length;
      for (const s of monthlyList) {
        points.push({
          date: s.date,
          label: formatShortDateLabel(s.date, lang, true),
          value: s.trendEur,
        });
      }
      if (points[points.length - 1]?.date !== today) {
        points.push({
          date: today,
          label: lang === 'es' ? 'Hoy' : 'Today',
          value: valuation.totalTrend,
        });
      }
    } else {
      // Seed cleanly with 30d market benchmark -> today
      const d30 = addDaysIso(today, -30);
      const d7 = addDaysIso(today, -7);
      points.push(
        { date: d30, label: formatShortDateLabel(d30, lang), value: marketAnchor(-30) },
        { date: d7, label: formatShortDateLabel(d7, lang), value: marketAnchor(-7) },
        { date: today, label: lang === 'es' ? 'Hoy' : 'Today', value: valuation.totalTrend }
      );
    }
  }

  const startValue = points.length > 0 ? points[0].value : valuation.totalTrend;
  const endValue = points.length > 0 ? points[points.length - 1].value : valuation.totalTrend;
  const deltaEur = r2(endValue - startValue);
  const deltaPct = startValue > 0 ? Math.round(((endValue - startValue) / startValue) * 1000) / 10 : null;

  return {
    points,
    startValue,
    endValue,
    deltaEur,
    deltaPct,
    hasRealSnapshotsInRange: realSnapsUsed > 0,
  };
}
