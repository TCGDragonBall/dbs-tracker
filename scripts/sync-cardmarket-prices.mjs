#!/usr/bin/env node
/**
 * Syncs daily public Cardmarket Price Guide & Singles Catalog for Dragon Ball Super (idGame = 13)
 * covering both DBS Card Game Masters and DBS Fusion World.
 *
 * Zero API key, zero scraping, 100% official Cardmarket public S3 JSON feeds.
 * Outputs a compact index at public/prices/cm-prices.json for zero-cost static CDN delivery.
 */

import fs from 'node:fs';
import path from 'node:path';

const PRODUCTS_URL =
  'https://downloads.s3.cardmarket.com/productCatalog/productList/products_singles_13.json';
const PRICE_GUIDE_URL =
  'https://downloads.s3.cardmarket.com/productCatalog/priceGuide/price_guide_13.json';
const OUT_PATH = path.resolve(process.cwd(), 'public/prices/cm-prices.json');

const round2 = (n) => {
  if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0) return 0;
  return Math.round(n * 100) / 100;
};

/**
 * Normalizes a card name for cross-matching Masters cards where Cardmarket omits the card code.
 * Strips version tags like "(V.2)", "[Fusion World]", "(SPR)", punctuation and whitespace.
 */
function normalizeName(raw) {
  return String(raw || '')
    .replace(/\[Fusion World\]/gi, '')
    .replace(/\((V\.\d+|SPR|GDR|SCR|SLR|Alt(?:ernate)?\s*Art|Super\s*Alternate\s*Art|Reprint|Promo|Pre-Release|Championship[^)]*|Release Event[^)]*|Event Pack[^)]*|Tournament Pack[^)]*|Judge[^)]*|Gold|Silver)\)/gi, '')
    .replace(/\([A-Z]{1,3}\d{0,2}-\d+[A-Z]?\)/gi, '')
    .replace(/\/\/|\/|:/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Extracts a Dragon Ball card code (e.g. FB11-020, FS01-01, SB01-001, FP-103, E-42, BT28-120)
 * from a Cardmarket product name if present.
 */
function extractCardCode(name) {
  const m = String(name || '').match(
    /\(([A-Z]{1,3}\d{0,2}-\d{1,3}(?:[A-Z])?)(?:\s*[-–]\s*[^)]+)?\)/i
  );
  if (!m) return null;
  return m[1].toUpperCase();
}

/**
 * Detects variant level from Cardmarket product title:
 * 0 = base, 1 = V.2 / Alt-Art / SPR / Silver, 2 = V.3 / Super Alt-Art / GDR / Gold, 3 = V.4+
 */
function detectVariantLevel(name) {
  const s = String(name || '');
  const vMatch = s.match(/\(V\.(\d+)\)/i);
  if (vMatch) {
    const v = parseInt(vMatch[1], 10);
    return Math.max(0, Math.min(3, v - 1));
  }
  if (/super\s*alternate\s*art|\bGDR\b|\bAGDR\b|\(Gold\)/i.test(s)) return 2;
  if (/alternate\s*art|\bSPR\b|\bSLR\b|\(Silver\)/i.test(s)) return 1;
  return 0;
}

function extractPriceTuple(guide, preferFoil = false) {
  if (!guide) return null;

  const normTrend = round2(guide.trend);
  const normLow = round2(guide.low);
  const normAvg = round2(guide.avg);
  const normAvg1 = round2(guide.avg1);
  const normAvg7 = round2(guide.avg7);
  const normAvg30 = round2(guide.avg30);

  const foilTrend = round2(guide['trend-foil']);
  const foilLow = round2(guide['low-foil']);
  const foilAvg = round2(guide['avg-foil']);
  const foilAvg1 = round2(guide['avg1-foil']);
  const foilAvg7 = round2(guide['avg7-foil']);
  const foilAvg30 = round2(guide['avg30-foil']);

  const pickBest = (useFoil) => {
    const t = useFoil
      ? foilTrend || foilAvg7 || foilAvg30 || foilAvg || foilLow
      : normTrend || normAvg7 || normAvg30 || normAvg || normLow;
    if (!t) return null;
    const low = useFoil ? foilLow || t : normLow || t;
    const a1 = useFoil ? foilAvg1 || t : normAvg1 || t;
    const a7 = useFoil ? foilAvg7 || t : normAvg7 || t;
    const a30 = useFoil ? foilAvg30 || a7 || t : normAvg30 || a7 || t;
    return [t, low, a1, a7, a30];
  };

  if (preferFoil) {
    return pickBest(true) || pickBest(false);
  }
  return pickBest(false) || pickBest(true);
}

async function main() {
  console.log('[Cardmarket Sync] Downloading official Dragon Ball Super S3 feeds...');
  const headers = { 'User-Agent': 'DBSTracker-PriceSync/1.0' };

  const [prodRes, guideRes] = await Promise.all([
    fetch(PRODUCTS_URL, { headers }),
    fetch(PRICE_GUIDE_URL, { headers }),
  ]);

  if (!prodRes.ok) throw new Error(`Products fetch failed: HTTP ${prodRes.status}`);
  if (!guideRes.ok) throw new Error(`PriceGuide fetch failed: HTTP ${guideRes.status}`);

  const [prodJson, guideJson] = await Promise.all([prodRes.json(), guideRes.json()]);
  const products = prodJson.products || [];
  const priceGuides = guideJson.priceGuides || [];

  const guideById = new Map();
  for (const g of priceGuides) {
    guideById.set(g.idProduct, g);
  }

  // Group by card code (primarily Fusion World + Energy Markers + coded Masters)
  // and by normalized name (primarily Masters).
  // Compact tuple format: [trend, low, avg1, avg7, avg30, idProduct]
  const codeBuckets = new Map();
  const nameBuckets = new Map();
  let pricedProducts = 0;

  for (const p of products) {
    const guide = guideById.get(p.idProduct);
    const tuple = extractPriceTuple(guide, false);
    if (!tuple) continue;
    pricedProducts++;

    const foilTuple = extractPriceTuple(guide, true);
    const entry = {
      v: detectVariantLevel(p.name),
      isFw: p.name.includes('[Fusion World]'),
      id: p.idProduct,
      exp: p.idExpansion,
      t: tuple,
      ft: foilTuple && foilTuple[0] > tuple[0] ? foilTuple : null,
    };

    const code = extractCardCode(p.name);
    if (code) {
      let arr = codeBuckets.get(code);
      if (!arr) {
        arr = [];
        codeBuckets.set(code, arr);
      }
      arr.push(entry);
    }

    // Index non-FW (Masters) and also coded fallback by normalized name
    if (!entry.isFw) {
      const norm = normalizeName(p.name);
      if (norm.length >= 3) {
        let arr = nameBuckets.get(norm);
        if (!arr) {
          arr = [];
          nameBuckets.set(norm, arr);
        }
        arr.push(entry);
      }
    }
  }

  // Compact code map: code -> sorted array of [trend, low, avg1, avg7, avg30, idProduct]
  // Ordered by variant level (v asc), then trend asc so index 0 = base, index 1 = Alt-Art ★, last = Super Alt / GDR
  const byCode = {};
  for (const [code, list] of codeBuckets.entries()) {
    list.sort((a, b) => a.v - b.v || a.t[0] - b.t[0] || a.id - b.id);
    // Keep up to 4 distinct representative versions to stay compact
    const compact = [];
    for (const item of list) {
      const prev = compact[compact.length - 1];
      if (prev && prev[0] === item.t[0] && prev[1] === item.t[1] && compact.length >= 2) continue;
      compact.push([...item.t, item.id]);
      if (compact.length >= 4) break;
    }
    byCode[code] = compact;
  }

  // Compact name map for Masters: normName -> [baseTuple, sameExpHighTuple?]
  // Sort by idProduct asc so the original printing's expansion comes first, avoiding Trophy/Championship outliers
  const byName = {};
  for (const [norm, list] of nameBuckets.entries()) {
    list.sort((a, b) => a.id - b.id);
    const primaryExp = list[0].exp;
    const sameExpList = list.filter((item) => item.exp === primaryExp);
    sameExpList.sort((a, b) => a.v - b.v || a.t[0] - b.t[0] || a.id - b.id);

    const base = sameExpList[0];
    const baseRow = [...base.t, base.id];

    // Pick best high-rarity / foil candidate within the same expansion (SPR / SLR / GDR)
    let bestHigh = null;
    for (const item of sameExpList) {
      const candidate = item.ft ? [...item.ft, item.id] : [...item.t, item.id];
      if (!bestHigh || candidate[0] > bestHigh[0]) {
        bestHigh = candidate;
      }
    }

    if (bestHigh && bestHigh[0] > baseRow[0] * 1.15) {
      byName[norm] = [baseRow, bestHigh];
    } else {
      byName[norm] = [baseRow];
    }
  }

  const output = {
    updatedAt: guideJson.createdAt || new Date().toISOString(),
    catalogAt: prodJson.createdAt || null,
    stats: {
      totalProducts: products.length,
      pricedProducts,
      codeKeys: Object.keys(byCode).length,
      nameKeys: Object.keys(byName).length,
    },
    byCode,
    byName,
  };

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  const serialized = JSON.stringify(output);
  fs.writeFileSync(OUT_PATH, serialized, 'utf-8');

  console.log(
    `[Cardmarket Sync] Wrote ${OUT_PATH} (${(serialized.length / 1024).toFixed(1)} KB) | ` +
      `updatedAt=${output.updatedAt} | codes=${output.stats.codeKeys} | names=${output.stats.nameKeys}`
  );
}

main().catch((err) => {
  console.error('[Cardmarket Sync] Fatal error:', err);
  process.exit(1);
});
