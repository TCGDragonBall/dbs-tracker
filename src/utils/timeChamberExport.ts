// Time Chamber (https://time-chamber.net) CSV collection export utility for Dragon Ball Super Card Game: Masters.
// Generates RFC 4180 CSV matching Time Chamber's native export & import schema:
//   Count,Card Number,Name,Set,Rarity,Printing

export interface TimeChamberCardInput {
  id: string;
  name: string;
  rarity: string;
  type: string;
  expansion: string;
}

export interface TimeChamberInventoryInput {
  cardId: string;
  quantity: number;
}

export type TimeChamberVariantMode = 'separate' | 'merge_base' | 'base_only';

export interface TimeChamberExportOptions {
  variantMode: TimeChamberVariantMode;
  includeEnergyMarkers?: boolean;
  /** Optional expansion filter (DBS Tracker expansion ID, e.g. 'BT1'). Omit or pass 'ALL' for full Masters collection. */
  expansionFilter?: string;
  /** Maximum data rows per CSV file (Time Chamber enforces a 5,000-row import limit per file). */
  maxRowsPerFile?: number;
}

export interface TimeChamberCsvRow {
  count: number;
  cardNumber: string;
  name: string;
  set: string;
  rarity: string;
  printing: number;
}

export interface TimeChamberCsvChunk {
  part: number;
  totalParts: number;
  rows: TimeChamberCsvRow[];
  totalRows: number;
  totalCopies: number;
  firstCardNumber: string;
  lastCardNumber: string;
  csv: string;
}

export interface TimeChamberExportResult {
  csv: string;
  rows: TimeChamberCsvRow[];
  chunks: TimeChamberCsvChunk[];
  totalRows: number;
  totalCopies: number;
  uniqueCards: number;
  skippedItems: number;
  skippedReasons: {
    accessoriesAndSealed: number;
    unsupportedMarkersOrTokens: number;
    excludedVariants: number;
  };
}

/** Maximum number of data rows accepted per single CSV import in Time Chamber. */
export const TIME_CHAMBER_MAX_ROWS_PER_FILE = 5000;

/** Exact regex enforced by Time Chamber's client-side CSV importer. */
export const TIME_CHAMBER_CARD_NUMBER_REGEX = /^[A-Z]{1,5}\d{0,3}-[A-Z]?\d{1,4}[A-Z]?$/;

/** Non-playable / non-Time-Chamber item types in DBS Tracker's Masters catalog. */
const EXCLUDED_MASTERS_TYPES = new Set([
  'Case',
  'Playmat',
  'Sealed',
  'Separator',
  'Sleeve',
  'Storage Box',
  'Accessory',
  'Binder',
  'Merit',
  'Token',
]);

/** Official Time Chamber Set labels (`[SET] Official Name`) verified against time-chamber.net/api/v1/cards/filters. */
export const TIME_CHAMBER_SET_NAMES: Record<string, string> = {
  BT1: '[BT1] Galactic Battle',
  BT2: '[BT2] Union Force',
  BT3: '[BT3] Cross Worlds',
  BT4: '[BT4] Colossal Warfare',
  BT5: '[BT5] Miraculous Revival',
  BT6: '[BT6] Destroyer Kings',
  BT7: '[BT7] Assault of the Saiyans',
  BT8: '[BT8] Malicious Machinations',
  BT9: '[BT9] Universal Onslaught',
  BT10: '[BT10] Rise of the Unison Warrior',
  BT11: '[BT11] Vermilion Bloodline',
  BT12: '[BT12] Vicious Rejuvenation',
  BT13: '[BT13] Supreme Rivalry',
  BT14: '[BT14] Cross Spirits',
  BT15: '[BT15] Saiyan Showdown',
  BT16: '[BT16] Realm of the Gods',
  BT17: '[BT17] Ultimate Squad',
  BT18: '[BT18] Dawn of the Z-Legends',
  BT19: "[BT19] Fighter's Ambition",
  BT20: '[BT20] Power Absorbed',
  BT21: '[BT21] Wild Resurgence',
  BT22: '[BT22] Critical Blow',
  BT23: '[BT23] Perfect Combination',
  BT24: '[BT24] Beyond Generations',
  BT25: '[BT25] Legend of the Dragon Balls',
  BT26: '[BT26] Ultimate Advent',
  BT27: '[BT27] History of Z',
  BT28: '[BT28] Prismatic Clash',
  BT29: '[BT29] Fearsome Rivals',
  BT30: '[BT30] Three Glorious Fighters',
  BT31: '[BT31] Impact Beyond Dimensions',
  BT32: '[BT32] Chromatic Ascension',
  BT33: '[BT33] Ultimate Saiyan Power',

  TB1: '[TB1] The Tournament of Power',
  TB2: '[TB2] World Martial Arts Tournament',
  TB3: '[TB3] Clash of Fates',

  DB1: '[DB1] Dragon Brawl',
  DB2: '[DB2] Divine Multiverse',
  DB3: '[DB3] Giant Force',

  EB1: '[EB1] Battle Evolution Booster',

  EX01: '[EX01] Mighty Heroes',
  EX02: '[EX02] Dark Demon’s Villains',
  EX03: '[EX03] Ultimate Box',
  EX04: '[EX04] Unity of Saiyans',
  EX05: '[EX05] Unity of Destruction',
  EX06: '[EX06] Special Anniversary Box',
  EX07: '[EX07] Fusion Hero',
  EX08: '[EX08] Forsaken Warrior',
  EX09: '[EX09] Saiyan Surge',
  EX10: '[EX10] Namekian Surge',
  EX11: '[EX11] Universe 7 Unison',
  EX12: '[EX12] Universe 11 Unison',
  EX13: '[EX13] Special Anniversary Box 2020',
  EX14: '[EX14] Battle Advanced',
  EX15: '[EX15] Battle Enhanced',
  EX16: '[EX16] Ultimate Deck',
  EX17: '[EX17] Saiyan Boost',
  EX18: '[EX18] Namekian Boost',
  EX19: '[EX19] Special Anniversary Box 2021',
  EX20: '[EX20] Ultimate Deck 2022',
  EX21: '[EX21] 5th Anniversary Set',
  EX22: '[EX22] Ultimate Deck 2023',
  EX23: '[EX23] Premium Anniversary Box 2023',
  EX24: '[EX24] Premium Anniversary Box 2024',
  EX25: '[EX25] Premium Anniversary Box 2025',

  SD1: '[SD1] The Awakening',
  SD2: '[SD2] The Extreme Evolution',
  SD3: '[SD3] The Dark Invasion',
  SD4: '[SD4] The Guardian of Namekians',
  SD5: '[SD5] The Crimson Saiyan',
  SD6: '[SD6] Resurrected Fusion',
  SD7: "[SD7] Shenron's Advent",
  SD8: '[SD8] Rising Broly',
  SD9: '[SD9] Saiyan Legacy',
  SD10: '[SD10] Parasitic Overlord',
  SD11: '[SD11] Instincts Surpassed',
  SD12: '[SD12] Spirit of Potara',
  SD13: '[SD13] Clan Collusion',
  SD14: '[SD14] Saiyan Wonder',
  SD15: '[SD15] Pride of the Saiyans',
  SD16: '[SD16] Darkness Reborn',
  SD17: '[SD17] Red Rage',
  SD18: '[SD18] Blue Future',
  SD19: '[SD19] Green Fusion',
  SD20: '[SD20] Yellow Transformation',
  SD21: '[SD21] Ultimate Awakened Power',
  SD22: '[SD22] Proud Warrior',
  SD23: '[SD23] Final Radiance',

  XD1: '[XD1] Universe 6 Assailants',
  XD2: '[XD2] Android Duality',
  XD3: '[XD3] The Ultimate Life Form',

  P: '[P] Promotion Cards',
  M: '[M] Energy Marker',
};

/** Official Time Chamber Rarity strings verified against time-chamber.net/api/v1/cards/filters. */
export const TIME_CHAMBER_RARITY_NAMES: Record<string, string> = {
  C: 'Common[C]',
  UC: 'Uncommon[UC]',
  R: 'Rare[R]',
  SR: 'Super Rare[SR]',
  SPR: 'Special Rare[SPR]',
  SPR_S: 'Special Rare Signature[SPR_S]',
  SCR: 'Secret Rare[SCR]',
  GDR: 'God Rare[GDR]',
  AGDR: 'Anniversary God Rare[AGDR]',
  ST: 'Starter Rare[ST]',
  EX: 'Expansion Rare[EX]',
  PR: 'Promotion[PR]',
  'PR*': 'Promotion[PR]',
  PRW: 'Promotion[PR]',
  EP12: 'Promotion[PR]',
  ALT: 'Promotion[PR]',
  CR: 'Concept Rare[CR]',
  DAR: 'Destroyer & Angel Rare[DAR]',
  DR: 'Destruction Rare[DR]',
  DBR: 'Dragon Ball Rare[DBR]',
  DPR: 'Duo Power Rare[DPR]',
  FR: 'Feature Rare[FR]',
  GFR: 'Giant Force Rare[GFR]',
  IAR: 'Iconic Attack Rare[IAR]',
  ISR: 'Infinite Saiyan Rares[ISR]',
  IVR: 'Ignoble Villain Rare[IVR]',
  NHR: 'Noble Hero Rare[NHR]',
  RLR: 'Reboot Leader Rare[RLR]',
  SGR: 'Son Gohan Rare[SGR]',
  SLR: 'Special Leader Rare[SLR]',
  'LEADER RARE': 'Special Leader Rare[SLR]',
};

/**
 * Normalizes a DBS Tracker Masters card ID into Time Chamber's canonical `Card Number`:
 * - Strips internal variant suffixes (`_SPR`, `_JP04`, `_BCGF24`, `_PR`, etc.)
 * - Zero-pads single-digit Expansion sets: `EX1-01` -> `EX01-01`
 * - Strips leading zero on Expert Decks: `XD01-01` -> `XD1-01`
 */
export function normalizeToTimeChamberCardNumber(rawCardId: string): string {
  const base = rawCardId.split('_')[0].trim().toUpperCase();
  const exMatch = /^EX(\d)-(.+)$/.exec(base);
  if (exMatch) {
    return `EX0${exMatch[1]}-${exMatch[2]}`;
  }
  const xdMatch = /^XD0(\d)-(.+)$/.exec(base);
  if (xdMatch) {
    return `XD${xdMatch[1]}-${xdMatch[2]}`;
  }
  return base;
}

/**
 * Extracts the front-face name for double-sided cards (Leaders, Z-Leaders, BT6-118 Super Dragon Balls).
 * Time Chamber exports only `face_index === 0` names (e.g. `Champa`, `Son Goku & Vegeta`).
 */
export function extractTimeChamberFrontName(name: string, type: string): string {
  const trimmed = (name || '').trim();
  if (!trimmed) return '';
  const isDualFace =
    type === 'Leader' ||
    type === 'Z-Leader' ||
    trimmed.includes(' / ') ||
    trimmed.includes('//') ||
    trimmed.includes('/ ');
  if (!isDualFace) return trimmed;
  return trimmed.split(/\s*\/\/?\s*/)[0].trim();
}

/** Resolves Time Chamber's `[SET] Name` label from the normalized card number prefix. */
export function getTimeChamberSetName(normalizedCardNumber: string, fallbackExpansion: string): string {
  const prefix = normalizedCardNumber.split('-')[0];
  if (TIME_CHAMBER_SET_NAMES[prefix]) {
    return TIME_CHAMBER_SET_NAMES[prefix];
  }
  return fallbackExpansion ? `[${prefix}] ${fallbackExpansion}` : `[${prefix}]`;
}

/** Resolves Time Chamber's `Rarity[CODE]` label, preserving base card rarity on generic promo reprints. */
export function getTimeChamberRarity(
  card: TimeChamberCardInput,
  baseRarity: string | undefined,
  normalizedCardNumber: string
): string {
  const prefix = normalizedCardNumber.split('-')[0];
  if (card.type === 'Marker' || prefix === 'M') {
    return '';
  }

  const rawRarity = (card.rarity || '').trim().toUpperCase();
  const suffix = card.id.includes('_') ? card.id.slice(card.id.indexOf('_') + 1).toUpperCase() : '';

  // Dedicated high-rarity alt printings always keep their own rarity
  if (suffix === 'SPR' || suffix.startsWith('SPR0')) return TIME_CHAMBER_RARITY_NAMES.SPR;
  if (suffix === 'SPR_S') return TIME_CHAMBER_RARITY_NAMES.SPR_S;
  if (suffix === 'GDR') return TIME_CHAMBER_RARITY_NAMES.GDR;
  if (suffix === 'AGDR') return TIME_CHAMBER_RARITY_NAMES.AGDR;
  if (suffix === 'SLR') return TIME_CHAMBER_RARITY_NAMES.SLR;

  // For promo/event reprints of non-Promo cards (e.g. BT1-005_JP04, BT1-011_PR), Time Chamber keeps the card's base rarity
  const isGenericPromoReprint =
    suffix !== '' &&
    prefix !== 'P' &&
    (rawRarity === 'PR' || rawRarity === 'PR*' || rawRarity === 'PRW' || rawRarity === 'ALT' || rawRarity === 'EP12');

  if (isGenericPromoReprint && baseRarity) {
    const baseKey = baseRarity.trim().toUpperCase();
    if (TIME_CHAMBER_RARITY_NAMES[baseKey]) {
      return TIME_CHAMBER_RARITY_NAMES[baseKey];
    }
  }

  return TIME_CHAMBER_RARITY_NAMES[rawRarity] || (rawRarity ? rawRarity : '');
}

/** Checks if a card ID represents a primary alt-rarity variant that Time Chamber places at Printing = 1. */
function isPrimaryAltRarityVariant(cardId: string, rarity: string): boolean {
  if (!cardId.includes('_')) return false;
  const suffix = cardId.slice(cardId.indexOf('_') + 1).toUpperCase();
  const rar = (rarity || '').trim().toUpperCase();
  return (
    suffix === 'SPR' ||
    suffix === 'GDR' ||
    suffix === 'SLR' ||
    suffix === 'SPR_S' ||
    suffix === 'AGDR' ||
    rar === 'SPR' ||
    rar === 'GDR' ||
    rar === 'SLR' ||
    rar === 'SPR_S' ||
    rar === 'AGDR'
  );
}

/** RFC 4180 CSV cell escaping (only quotes fields containing commas, quotes, or newlines). */
export function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Parses raw Masters TSV catalog data (from `loadRawCatalogData('masters')`) into minimal card entries. */
export function parseRawMastersCatalogForExport(rawTsv: string): TimeChamberCardInput[] {
  const cards: TimeChamberCardInput[] = [];
  const seen = new Set<string>();
  const lines = rawTsv.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith('//')) continue;
    const parts = line.split('\t');
    if (parts.length < 6) continue;
    const id = parts[0].trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const expansionRaw = parts[5].trim();
    const expansion =
      expansionRaw === 'Promos' || expansionRaw === 'PROMO'
        ? 'FP'
        : expansionRaw === 'EX1'
          ? 'EXP1'
          : expansionRaw;
    cards.push({
      id,
      name: parts[1].trim(),
      rarity: parts[2].trim(),
      type: parts[3].trim(),
      expansion,
    });
  }
  return cards;
}

/** Sort priority for set prefixes so exported CSV follows natural set order like Time Chamber. */
const SET_GROUP_ORDER: Record<string, number> = {
  BT: 1,
  TB: 2,
  DB: 3,
  EB: 4,
  EX: 5,
  SD: 6,
  XD: 7,
  P: 8,
  M: 9,
};

function compareTimeChamberRows(a: TimeChamberCsvRow, b: TimeChamberCsvRow): number {
  const parseCode = (code: string) => {
    const [prefix, rest = ''] = code.split('-');
    const prefMatch = /^([A-Z]+)(\d*)$/.exec(prefix);
    const group = prefMatch ? prefMatch[1] : prefix;
    const setNum = prefMatch && prefMatch[2] ? parseInt(prefMatch[2], 10) : 0;
    const cardNumMatch = /(\d+)/.exec(rest);
    const cardNum = cardNumMatch ? parseInt(cardNumMatch[1], 10) : 0;
    return {
      groupOrder: SET_GROUP_ORDER[group] ?? 99,
      group,
      setNum,
      cardNum,
      rest,
    };
  };

  const pa = parseCode(a.cardNumber);
  const pb = parseCode(b.cardNumber);

  if (pa.groupOrder !== pb.groupOrder) return pa.groupOrder - pb.groupOrder;
  if (pa.group !== pb.group) return pa.group.localeCompare(pb.group);
  if (pa.setNum !== pb.setNum) return pa.setNum - pb.setNum;
  if (pa.cardNum !== pb.cardNum) return pa.cardNum - pb.cardNum;
  if (pa.rest !== pb.rest) return pa.rest.localeCompare(pb.rest);
  return a.printing - b.printing;
}

/**
 * Generates a Time Chamber-compatible CSV string and summary metrics from the user's Masters inventory.
 */
export function buildTimeChamberCsv(
  mastersCards: TimeChamberCardInput[],
  inventory: TimeChamberInventoryInput[],
  options: TimeChamberExportOptions
): TimeChamberExportResult {
  const {
    variantMode,
    includeEnergyMarkers = true,
    expansionFilter,
    maxRowsPerFile = TIME_CHAMBER_MAX_ROWS_PER_FILE,
  } = options;

  const qtyByCardId = new Map<string, number>();
  for (const item of inventory) {
    if (item && item.cardId && item.quantity > 0) {
      qtyByCardId.set(item.cardId, (qtyByCardId.get(item.cardId) || 0) + Math.floor(item.quantity));
    }
  }

  // Group all Masters catalog cards by normalized Time Chamber card number
  // so every variant gets a deterministic Printing index (0 = base, 1 = SPR/GDR/SLR if present, 2+ = promos/reprints)
  const catalogByNormalized = new Map<string, TimeChamberCardInput[]>();
  const baseCardByNormalized = new Map<string, TimeChamberCardInput>();

  for (const card of mastersCards) {
    if (EXCLUDED_MASTERS_TYPES.has(card.type)) continue;
    const normalized = normalizeToTimeChamberCardNumber(card.id);
    if (!TIME_CHAMBER_CARD_NUMBER_REGEX.test(normalized)) continue;

    let list = catalogByNormalized.get(normalized);
    if (!list) {
      list = [];
      catalogByNormalized.set(normalized, list);
    }
    list.push(card);

    if (!card.id.includes('_') && !baseCardByNormalized.has(normalized)) {
      baseCardByNormalized.set(normalized, card);
    }
  }

  // Build deterministic Printing index map: card.id -> variant_index (0, 1, 2, ...)
  const printingIndexByCardId = new Map<string, number>();
  for (const [normalized, group] of catalogByNormalized.entries()) {
    const baseCard = group.find((c) => !c.id.includes('_'));
    const primaryAlts = group.filter((c) => c !== baseCard && isPrimaryAltRarityVariant(c.id, c.rarity));
    const otherVariants = group.filter((c) => c !== baseCard && !isPrimaryAltRarityVariant(c.id, c.rarity));

    if (baseCard) {
      printingIndexByCardId.set(baseCard.id, 0);
    }

    // Reserve Printing = 1 for primary alt rarity (SPR/GDR/SLR), matching Time Chamber's database convention
    let nextIdx = 1;
    for (const alt of primaryAlts) {
      printingIndexByCardId.set(alt.id, nextIdx++);
    }
    for (const other of otherVariants) {
      // If no base card exists at all (rare), still keep non-base promo at 1+ unless it's the only entry
      if (!baseCard && nextIdx === 1 && primaryAlts.length === 0 && otherVariants.length === 1) {
        printingIndexByCardId.set(other.id, 0);
      } else {
        printingIndexByCardId.set(other.id, nextIdx++);
      }
    }
    // Keep reference for TypeScript noUnusedLocals safety
    void normalized;
  }

  const skippedReasons = {
    accessoriesAndSealed: 0,
    unsupportedMarkersOrTokens: 0,
    excludedVariants: 0,
  };

  const normalizedFilter =
    expansionFilter && expansionFilter !== 'ALL' && expansionFilter !== 'Todos'
      ? expansionFilter.toUpperCase()
      : null;

  const rowMap = new Map<string, TimeChamberCsvRow>();

  for (const card of mastersCards) {
    const qty = qtyByCardId.get(card.id) || 0;
    if (qty <= 0) continue;

    // Optional set/expansion filter
    if (normalizedFilter) {
      const cardExp = (card.expansion || '').toUpperCase();
      const cardPrefix = normalizeToTimeChamberCardNumber(card.id).split('-')[0];
      const matchesFilter =
        cardExp === normalizedFilter ||
        cardPrefix === normalizedFilter ||
        (normalizedFilter === 'FP' && cardPrefix === 'P') ||
        (normalizedFilter.startsWith('EXP') && cardPrefix === `EX${normalizedFilter.slice(3).padStart(2, '0')}`);
      if (!matchesFilter) continue;
    }

    // Skip non-card accessories & sealed products
    if (EXCLUDED_MASTERS_TYPES.has(card.type)) {
      if (card.type === 'Token') {
        skippedReasons.unsupportedMarkersOrTokens += 1;
      } else {
        skippedReasons.accessoriesAndSealed += 1;
      }
      continue;
    }

    // Energy Marker toggle
    if (card.type === 'Marker' && !includeEnergyMarkers) {
      skippedReasons.unsupportedMarkersOrTokens += 1;
      continue;
    }

    const normalized = normalizeToTimeChamberCardNumber(card.id);
    if (!TIME_CHAMBER_CARD_NUMBER_REGEX.test(normalized)) {
      skippedReasons.unsupportedMarkersOrTokens += 1;
      continue;
    }

    const isVariant = card.id.includes('_');
    if (variantMode === 'base_only' && isVariant) {
      skippedReasons.excludedVariants += 1;
      continue;
    }

    const baseCard = baseCardByNormalized.get(normalized);
    const setLabel = getTimeChamberSetName(normalized, card.expansion);

    if (variantMode === 'merge_base') {
      const key = `${normalized}:0`;
      const existing = rowMap.get(key);
      if (existing) {
        existing.count = Math.min(9999, existing.count + qty);
      } else {
        const refCard = baseCard || card;
        rowMap.set(key, {
          count: Math.min(9999, qty),
          cardNumber: normalized,
          name: extractTimeChamberFrontName(refCard.name, refCard.type),
          set: setLabel,
          rarity: getTimeChamberRarity(refCard, baseCard?.rarity, normalized),
          printing: 0,
        });
      }
    } else {
      const printing = variantMode === 'base_only' ? 0 : (printingIndexByCardId.get(card.id) ?? 0);
      const key = `${normalized}:${printing}`;
      const existing = rowMap.get(key);
      if (existing) {
        existing.count = Math.min(9999, existing.count + qty);
      } else {
        rowMap.set(key, {
          count: Math.min(9999, qty),
          cardNumber: normalized,
          name: extractTimeChamberFrontName(card.name, card.type),
          set: setLabel,
          rarity: getTimeChamberRarity(card, baseCard?.rarity, normalized),
          printing,
        });
      }
    }
  }

  const rows = Array.from(rowMap.values()).sort(compareTimeChamberRows);
  const header = 'Count,Card Number,Name,Set,Rarity,Printing';
  const serializeRows = (subset: TimeChamberCsvRow[]): string => {
    const lines = [
      header,
      ...subset.map((r) =>
        [
          escapeCsvCell(r.count),
          escapeCsvCell(r.cardNumber),
          escapeCsvCell(r.name),
          escapeCsvCell(r.set),
          escapeCsvCell(r.rarity),
          escapeCsvCell(r.printing),
        ].join(',')
      ),
    ];
    return `${lines.join('\n')}\n`;
  };

  // Split rows into Time Chamber-safe chunks (<= maxRowsPerFile data rows each),
  // preferring clean boundaries between different card numbers so all printings of a card stay together.
  const limit = Math.max(1, Math.floor(maxRowsPerFile || TIME_CHAMBER_MAX_ROWS_PER_FILE));
  const rawChunks: TimeChamberCsvRow[][] = [];
  if (rows.length > 0) {
    let start = 0;
    while (start < rows.length) {
      let end = Math.min(start + limit, rows.length);
      if (end < rows.length && rows[end].cardNumber === rows[end - 1].cardNumber) {
        let backtrack = end - 1;
        while (backtrack > start && rows[backtrack].cardNumber === rows[end].cardNumber) {
          backtrack -= 1;
        }
        if (backtrack > start) {
          end = backtrack + 1;
        }
      }
      rawChunks.push(rows.slice(start, end));
      start = end;
    }
  }

  const totalParts = rawChunks.length;
  const chunks: TimeChamberCsvChunk[] = rawChunks.map((chunkRows, idx) => ({
    part: idx + 1,
    totalParts,
    rows: chunkRows,
    totalRows: chunkRows.length,
    totalCopies: chunkRows.reduce((sum, r) => sum + r.count, 0),
    firstCardNumber: chunkRows[0]?.cardNumber || '',
    lastCardNumber: chunkRows[chunkRows.length - 1]?.cardNumber || '',
    csv: serializeRows(chunkRows),
  }));

  const uniqueCardNumbers = new Set(rows.map((r) => r.cardNumber));
  const totalCopies = rows.reduce((sum, r) => sum + r.count, 0);
  const skippedItems =
    skippedReasons.accessoriesAndSealed +
    skippedReasons.unsupportedMarkersOrTokens +
    skippedReasons.excludedVariants;

  return {
    csv: serializeRows(rows),
    rows,
    chunks,
    totalRows: rows.length,
    totalCopies,
    uniqueCards: uniqueCardNumbers.size,
    skippedItems,
    skippedReasons,
  };
}
