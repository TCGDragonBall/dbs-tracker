import React from 'react';
import { X, ArrowUpDown, Sparkles } from 'lucide-react';

export type OwnedFilterMode = 'all' | 'owned' | 'not-owned' | 'duplicates';
export type AltFilterMode = 'all' | 'base' | 'only-alts';
export type SortByMode = 'index' | 'name' | 'rarity' | 'missing-first' | 'quantity';
export type GridDensity = 'large' | 'normal' | 'compact';

export interface CardFilterState {
  rarities: string[];
  colors: string[];
  expansion: string;
  types: string[];
  legalStatus: string[];
  alternatives: string[];
  traits: string[];
  characters: string[];
  eras: string[];
  owned: OwnedFilterMode;
}

export const COLOR_DOT_STYLES: Record<string, { dot: string; ring: string }> = {
  Red: { dot: 'bg-red-500', ring: 'border-red-500/60 bg-red-500/15 text-red-300' },
  Blue: { dot: 'bg-blue-500', ring: 'border-blue-500/60 bg-blue-500/15 text-blue-300' },
  Green: { dot: 'bg-emerald-500', ring: 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300' },
  Yellow: { dot: 'bg-yellow-400', ring: 'border-yellow-400/60 bg-yellow-400/15 text-yellow-300' },
  Black: { dot: 'bg-zinc-400', ring: 'border-zinc-400/60 bg-zinc-400/15 text-zinc-200' },
  Multi: { dot: 'bg-gradient-to-tr from-red-500 via-yellow-400 to-blue-500', ring: 'border-purple-400/60 bg-purple-500/15 text-purple-200' },
  White: { dot: 'bg-white', ring: 'border-white/60 bg-white/15 text-white' },
};

interface QuickFilterBarProps {
  filters: CardFilterState;
  setFilters: React.Dispatch<React.SetStateAction<CardFilterState>>;
  altMode: AltFilterMode;
  setAltMode: (mode: AltFilterMode) => void;
  sortBy: SortByMode;
  setSortBy: (sort: SortByMode) => void;
  availableColors: string[];
  defaultAlternatives: string[];
  lang: 'es' | 'en';
  colorNames?: Record<string, string>;
  typeNames?: Record<string, string>;
  searchQuery: string;
  onClearSearch: () => void;
  onClearAll: () => void;
  showExpansionChip?: boolean;
  expansionLabel?: string;
  onClearExpansion?: () => void;
  totalInScope?: number;
  visibleCount: number;
  showAltControls?: boolean;
  gridDensity?: GridDensity;
  setGridDensity?: (density: GridDensity) => void;
  viewMode?: 'grid' | 'list';
}

export const QuickFilterBar: React.FC<QuickFilterBarProps> = ({
  filters,
  setFilters,
  altMode,
  setAltMode,
  sortBy,
  setSortBy,
  availableColors,
  defaultAlternatives,
  lang,
  colorNames,
  typeNames,
  searchQuery,
  onClearSearch,
  onClearAll,
  showExpansionChip = false,
  expansionLabel,
  onClearExpansion,
  totalInScope,
  visibleCount,
  showAltControls = true,
  gridDensity = 'normal',
  setGridDensity,
  viewMode = 'grid',
}) => {
  const ownedOptions: { id: OwnedFilterMode; label: string }[] = [
    { id: 'all', label: lang === 'es' ? 'Todas' : 'All' },
    { id: 'owned', label: lang === 'es' ? 'Tengo' : 'Owned' },
    { id: 'not-owned', label: lang === 'es' ? 'Faltan' : 'Missing' },
    { id: 'duplicates', label: lang === 'es' ? 'Sobrantes' : 'Extras' },
  ];

  const altOptions: { id: AltFilterMode; label: string }[] = [
    { id: 'all', label: '+Alts' },
    { id: 'base', label: 'Base' },
    { id: 'only-alts', label: lang === 'es' ? 'Alts' : 'Alts' },
  ];

  const sortOptions: { id: SortByMode; label: string }[] = [
    { id: 'index', label: lang === 'es' ? 'Nº Set' : 'Set #' },
    { id: 'rarity', label: lang === 'es' ? 'Rareza ↓' : 'Rarity ↓' },
    { id: 'missing-first', label: lang === 'es' ? 'Faltan ↑' : 'Missing ↑' },
    { id: 'quantity', label: lang === 'es' ? 'Cantidad ↓' : 'Qty ↓' },
    { id: 'name', label: 'A-Z' },
  ];

  const toggleColor = (color: string) => {
    setFilters((prev) => ({
      ...prev,
      colors: prev.colors.includes(color)
        ? prev.colors.filter((c) => c !== color)
        : [...prev.colors, color],
    }));
  };

  // Build removable active chips
  const activeChips: { key: string; label: string; onRemove: () => void }[] = [];

  if (showExpansionChip && filters.expansion !== 'Todos' && onClearExpansion) {
    activeChips.push({
      key: `exp-${filters.expansion}`,
      label: expansionLabel || filters.expansion,
      onRemove: onClearExpansion,
    });
  }

  if (searchQuery.trim().length >= 2) {
    activeChips.push({
      key: 'search-q',
      label: `"${searchQuery.trim()}"`,
      onRemove: onClearSearch,
    });
  }

  if (filters.owned !== 'all') {
    const ownedLbl = ownedOptions.find((o) => o.id === filters.owned)?.label || filters.owned;
    activeChips.push({
      key: `owned-${filters.owned}`,
      label: ownedLbl,
      onRemove: () => setFilters((prev) => ({ ...prev, owned: 'all' })),
    });
  }

  if (showAltControls && altMode !== 'all') {
    activeChips.push({
      key: `alt-${altMode}`,
      label: altMode === 'base' ? (lang === 'es' ? 'Solo Base' : 'Base Only') : (lang === 'es' ? 'Solo Alts' : 'Alts Only'),
      onRemove: () => setAltMode('all'),
    });
  }

  filters.colors.forEach((c) => {
    activeChips.push({
      key: `color-${c}`,
      label: colorNames?.[c] || c,
      onRemove: () => setFilters((prev) => ({ ...prev, colors: prev.colors.filter((x) => x !== c) })),
    });
  });

  filters.rarities.forEach((r) => {
    activeChips.push({
      key: `rar-${r}`,
      label: (r || '').replace(/\*/g, '★'),
      onRemove: () => setFilters((prev) => ({ ...prev, rarities: prev.rarities.filter((x) => x !== r) })),
    });
  });

  filters.types.forEach((tp) => {
    activeChips.push({
      key: `type-${tp}`,
      label: typeNames?.[tp] || tp,
      onRemove: () => setFilters((prev) => ({ ...prev, types: prev.types.filter((x) => x !== tp) })),
    });
  });

  filters.characters.forEach((ch) => {
    activeChips.push({
      key: `char-${ch}`,
      label: ch,
      onRemove: () => setFilters((prev) => ({ ...prev, characters: prev.characters.filter((x) => x !== ch) })),
    });
  });

  filters.traits.forEach((tr) => {
    activeChips.push({
      key: `trait-${tr}`,
      label: tr,
      onRemove: () => setFilters((prev) => ({ ...prev, traits: prev.traits.filter((x) => x !== tr) })),
    });
  });

  filters.eras.forEach((er) => {
    activeChips.push({
      key: `era-${er}`,
      label: er,
      onRemove: () => setFilters((prev) => ({ ...prev, eras: prev.eras.filter((x) => x !== er) })),
    });
  });

  filters.legalStatus.forEach((st) => {
    activeChips.push({
      key: `legal-${st}`,
      label: st.toUpperCase(),
      onRemove: () => setFilters((prev) => ({ ...prev, legalStatus: prev.legalStatus.filter((x) => x !== st) })),
    });
  });

  if (filters.alternatives.length < defaultAlternatives.length) {
    activeChips.push({
      key: 'alts-custom',
      label: lang === 'es' ? 'Packs filtrados' : 'Filtered packs',
      onRemove: () => setFilters((prev) => ({ ...prev, alternatives: defaultAlternatives })),
    });
  }

  return (
    <div className={activeChips.length > 0 ? 'space-y-2 w-full max-w-full' : 'hidden md:block w-full max-w-full'}>
      {/* Full quick-filter toolbar: visible on tablet/desktop (md+), hidden on mobile to prioritize cards */}
      <div className="hidden md:flex md:items-center md:flex-wrap gap-2">
        {/* Ownership segmented control */}
        <div className="inline-flex items-center bg-[#1E1E1E] border border-white/5 rounded-xl p-1">
          {ownedOptions.map((opt) => {
            const active = filters.owned === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => setFilters((prev) => ({ ...prev, owned: opt.id }))}
                className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all text-center whitespace-nowrap ${
                  active
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Variants / Alt-Art segmented control */}
        {showAltControls && (
          <div className="inline-flex items-center bg-[#1E1E1E] border border-white/5 rounded-xl p-1">
            {altOptions.map((opt) => {
              const active = altMode === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => setAltMode(opt.id)}
                  className={`px-2 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all whitespace-nowrap flex items-center gap-1 ${
                    active
                      ? opt.id === 'only-alts'
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        : 'bg-white/15 text-white'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {opt.id === 'only-alts' && <Sparkles size={10} />}
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Quick Color dots */}
        {availableColors.length > 0 && (
          <div className="inline-flex items-center flex-wrap gap-1 bg-[#1E1E1E] border border-white/5 rounded-xl px-2 py-1">
            {availableColors.map((color) => {
              const selected = filters.colors.includes(color);
              const style = COLOR_DOT_STYLES[color] || { dot: 'bg-gray-500', ring: 'border-white/40 bg-white/10 text-white' };
              const label = colorNames?.[color] || color;
              return (
                <button
                  key={color}
                  onClick={() => toggleColor(color)}
                  title={label}
                  aria-label={label}
                  className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-all active:scale-90 ${
                    selected
                      ? `${style.ring} scale-105 shadow-sm`
                      : 'border-transparent hover:bg-white/5 opacity-75 hover:opacity-100'
                  }`}
                >
                  <span className={`w-3 h-3 rounded-full ${style.dot} ${selected ? 'ring-2 ring-white/80' : ''}`} />
                </button>
              );
            })}
          </div>
        )}

        {/* Right controls: Grid density (when in grid view) + Sort selector */}
        <div className="inline-flex items-center gap-2 ml-auto">
          {setGridDensity && viewMode === 'grid' && (
            <div
              className="inline-flex items-center bg-[#1E1E1E] border border-white/5 rounded-xl p-1"
              title={lang === 'es' ? 'Tamaño de cuadrícula' : 'Grid size'}
            >
              {([
                { id: 'large', label: lang === 'es' ? 'G' : 'L', title: lang === 'es' ? 'Cartas grandes' : 'Large cards' },
                { id: 'normal', label: 'M', title: lang === 'es' ? 'Tamaño estándar' : 'Standard size' },
                { id: 'compact', label: lang === 'es' ? 'P' : 'S', title: lang === 'es' ? 'Compacto' : 'Compact' },
              ] as { id: GridDensity; label: string; title: string }[]).map((d) => (
                <button
                  key={d.id}
                  onClick={() => setGridDensity(d.id)}
                  title={d.title}
                  className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase transition-all ${
                    gridDensity === d.id
                      ? 'bg-white/15 text-white'
                      : 'text-gray-500 hover:text-gray-300'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          )}

          <div className="inline-flex items-center gap-1 bg-[#1E1E1E] border border-white/5 rounded-xl px-2.5 py-1.5">
            <ArrowUpDown size={12} className="text-gray-500 shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortByMode)}
              aria-label={lang === 'es' ? 'Ordenar por' : 'Sort by'}
              className="bg-transparent text-[10px] font-black uppercase tracking-wider text-gray-300 outline-none cursor-pointer pr-0.5"
            >
              {sortOptions.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-[#1E1E1E] text-white">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Active filter chips + live counter (visible on ALL viewports ONLY when filters are active) */}
      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 px-0.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-gray-500 mr-0.5">
            {totalInScope !== undefined
              ? (lang === 'es' ? `${visibleCount}/${totalInScope}` : `${visibleCount}/${totalInScope}`)
              : (lang === 'es' ? `${visibleCount} res.` : `${visibleCount} res.`)}
          </span>
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              onClick={chip.onRemove}
              className="inline-flex items-center gap-1 max-w-full px-2 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/25 text-orange-400 hover:bg-orange-500/20 text-[10px] font-black uppercase tracking-wider transition-colors"
            >
              <span className="truncate max-w-[140px]">{chip.label}</span>
              <X size={10} className="shrink-0" />
            </button>
          ))}
          <button
            onClick={onClearAll}
            className="text-[10px] font-black uppercase tracking-wider text-gray-400 hover:text-white px-2 py-0.5 rounded-full hover:bg-white/5 transition-colors ml-auto"
          >
            {lang === 'es' ? 'Limpiar' : 'Clear'}
          </button>
        </div>
      )}
    </div>
  );
};
