import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Download,
  AlertCircle,
  Loader2,
  FileSpreadsheet,
  FileText,
  Copy,
  Check,
  ExternalLink,
  Layers,
  Info,
} from 'lucide-react';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { loadRawCatalogData } from '../utils/catalogLoader';
import {
  buildTimeChamberCsv,
  parseRawMastersCatalogForExport,
  TIME_CHAMBER_MAX_ROWS_PER_FILE,
  type TimeChamberCardInput,
  type TimeChamberCsvChunk,
  type TimeChamberVariantMode,
} from '../utils/timeChamberExport';

interface Card {
  id: string;
  name: string;
  rarity: string;
  type: string;
  color: string;
  expansion: string;
  imageUrl: string;
}

interface InventoryItem {
  cardId: string;
  quantity: number;
}

export type ExportModalTab = 'timechamber' | 'excel';

interface ExcelExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  cards: Card[];
  inventory: InventoryItem[];
  collectionGoal: 'collector' | 'player';
  lang: 'es' | 'en';
  gameType?: 'masters' | 'fusion';
  currentExpansion?: string;
  initialTab?: ExportModalTab;
}

export const ExcelExportModal: React.FC<ExcelExportModalProps> = ({
  isOpen,
  onClose,
  cards,
  inventory,
  collectionGoal,
  lang,
  gameType = 'masters',
  currentExpansion,
  initialTab = 'timechamber',
}) => {
  const [activeTab, setActiveTab] = useState<ExportModalTab>(initialTab);

  // Time Chamber CSV state
  const [mastersCatalog, setMastersCatalog] = useState<TimeChamberCardInput[] | null>(null);
  const [isLoadingMasters, setIsLoadingMasters] = useState(false);
  const [variantMode, setVariantMode] = useState<TimeChamberVariantMode>('separate');
  const [includeEnergyMarkers, setIncludeEnergyMarkers] = useState(true);
  const [scope, setScope] = useState<'all' | 'current'>('all');
  const [copiedCsv, setCopiedCsv] = useState(false);
  const [downloadedCsv, setDownloadedCsv] = useState(false);
  const [copiedPart, setCopiedPart] = useState<number | null>(null);
  const [downloadedPart, setDownloadedPart] = useState<number | null>(null);

  // Excel Missing Cards state
  const [selectedGame, setSelectedGame] = useState<'fusion' | 'masters' | null>(gameType);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);

  const hasCurrentMastersSet =
    gameType === 'masters' &&
    !!currentExpansion &&
    currentExpansion !== 'Todos' &&
    currentExpansion !== 'ALL';

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setSelectedGame(gameType);
    setError(null);
    setCopiedCsv(false);
    setDownloadedCsv(false);
    setCopiedPart(null);
    setDownloadedPart(null);
    if (!hasCurrentMastersSet) {
      setScope('all');
    }
  }, [isOpen, initialTab, gameType, hasCurrentMastersSet]);

  // Lazy-load the full Masters catalog so Time Chamber CSV works even when browsing Fusion World
  useEffect(() => {
    if (!isOpen || activeTab !== 'timechamber' || mastersCatalog) return;
    let cancelled = false;
    setIsLoadingMasters(true);
    setError(null);

    loadRawCatalogData('masters')
      .then((raw) => {
        if (cancelled) return;
        setMastersCatalog(parseRawMastersCatalogForExport(raw));
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) {
          setError(
            lang === 'es'
              ? 'No se pudo cargar el catálogo de Masters para exportar.'
              : 'Could not load the Masters catalog for export.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingMasters(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, activeTab, mastersCatalog, lang]);

  const tcExport = useMemo(() => {
    if (!mastersCatalog) return null;
    return buildTimeChamberCsv(mastersCatalog, inventory, {
      variantMode,
      includeEnergyMarkers,
      expansionFilter: scope === 'current' && hasCurrentMastersSet ? currentExpansion : undefined,
      maxRowsPerFile: TIME_CHAMBER_MAX_ROWS_PER_FILE,
    });
  }, [mastersCatalog, inventory, variantMode, includeEnergyMarkers, scope, hasCurrentMastersSet, currentExpansion]);

  const isMultiPart = (tcExport?.chunks.length ?? 0) > 1;

  const csvPreviewLines = useMemo(() => {
    if (!tcExport || tcExport.totalRows === 0) return [];
    const lines = tcExport.csv.trim().split('\n');
    return lines.slice(0, 5);
  }, [tcExport]);

  const getChunkFilename = (chunk: TimeChamberCsvChunk) => {
    const scopeSuffix =
      scope === 'current' && hasCurrentMastersSet && currentExpansion
        ? `-${currentExpansion.toLowerCase()}`
        : '';
    if (chunk.totalParts <= 1) {
      return `time-chamber-owned${scopeSuffix}.csv`;
    }
    return `time-chamber-owned${scopeSuffix}-part${chunk.part}-of-${chunk.totalParts}.csv`;
  };

  const handleDownloadChunk = (chunk: TimeChamberCsvChunk) => {
    const blob = new Blob([chunk.csv], { type: 'text/csv;charset=utf-8' });
    saveAs(blob, getChunkFilename(chunk));
    setDownloadedPart(chunk.part);
    setTimeout(() => {
      setDownloadedPart((prev) => (prev === chunk.part ? null : prev));
    }, 2500);
  };

  const handleCopyChunk = async (chunk: TimeChamberCsvChunk) => {
    try {
      await navigator.clipboard.writeText(chunk.csv);
      setCopiedPart(chunk.part);
      setTimeout(() => {
        setCopiedPart((prev) => (prev === chunk.part ? null : prev));
      }, 2500);
    } catch {
      setError(
        lang === 'es'
          ? 'No se pudo copiar al portapapeles. Usa el botón de descargar CSV.'
          : 'Could not copy to clipboard. Use the Download CSV button instead.'
      );
    }
  };

  const handleDownloadTimeChamberCsv = () => {
    if (!tcExport || tcExport.chunks.length === 0) return;
    if (tcExport.chunks.length === 1) {
      const blob = new Blob([tcExport.chunks[0].csv], { type: 'text/csv;charset=utf-8' });
      saveAs(blob, getChunkFilename(tcExport.chunks[0]));
    } else {
      // Trigger each part with a small stagger so browsers accept multi-file downloads cleanly
      tcExport.chunks.forEach((chunk, index) => {
        setTimeout(() => {
          const blob = new Blob([chunk.csv], { type: 'text/csv;charset=utf-8' });
          saveAs(blob, getChunkFilename(chunk));
        }, index * 350);
      });
    }
    setDownloadedCsv(true);
    setTimeout(() => setDownloadedCsv(false), 2500);
  };

  const handleCopyTimeChamberCsv = async () => {
    if (!tcExport || tcExport.totalRows === 0) return;
    try {
      await navigator.clipboard.writeText(tcExport.csv);
      setCopiedCsv(true);
      setTimeout(() => setCopiedCsv(false), 2500);
    } catch {
      setError(
        lang === 'es'
          ? 'No se pudo copiar al portapapeles. Usa el botón de descargar CSV.'
          : 'Could not copy to clipboard. Use the Download CSV button instead.'
      );
    }
  };

  const t = {
    modalTitle: lang === 'es' ? 'Exportar Colección' : 'Export Collection',
    tabTc: 'Time Chamber (CSV)',
    tabExcel: lang === 'es' ? 'Faltas (Excel)' : 'Missing (Excel)',
    excelTitle: lang === 'es' ? 'Exportar Faltas' : 'Export Missing Cards',
    excelDesc:
      lang === 'es'
        ? 'Selecciona el juego del que quieres exportar tus cartas faltantes en formato Excel (.xlsx).'
        : 'Select the game to export your missing cards in Excel (.xlsx) format.',
    fusion: 'Fusion World',
    masters: 'Masters',
    cancel: lang === 'es' ? 'Cerrar' : 'Close',
    export: lang === 'es' ? 'Exportar Excel' : 'Export Excel',
    exporting: lang === 'es' ? 'Exportando...' : 'Exporting...',
    noMissing:
      lang === 'es'
        ? 'No tienes cartas faltantes para este juego'
        : 'You have no missing cards for this game',
    error: lang === 'es' ? 'Error al exportar' : 'Error exporting',
  };

  const handleExcelExport = async () => {
    if (!selectedGame) return;
    setIsExporting(true);
    setProgress({ current: 0, total: 0 });
    setError(null);

    try {
      const filteredCards = cards.filter((c) => {
        const isFusion =
          c.expansion.startsWith('FB') ||
          c.expansion.startsWith('FS') ||
          c.expansion.startsWith('FP') ||
          c.expansion.startsWith('TP0') ||
          c.id.includes('1ST_ANNIV') ||
          c.id.includes('UB2') ||
          c.id.includes('CH2') ||
          c.id.includes('40TH') ||
          c.expansion.includes('AS202') ||
          c.expansion.includes('LP2') ||
          c.expansion === 'CP_W2';
        return selectedGame === 'fusion' ? isFusion : !isFusion;
      });

      const limit = collectionGoal === 'collector' ? 1 : 4;
      const missingCards: { card: Card; missingQty: number }[] = [];

      for (const card of filteredCards) {
        const owned = inventory.find((i) => i.cardId === card.id)?.quantity || 0;
        if (owned < limit) {
          missingCards.push({ card, missingQty: limit - owned });
        }
      }

      if (missingCards.length === 0) {
        setError(t.noMissing);
        setIsExporting(false);
        return;
      }

      setProgress({ current: 0, total: missingCards.length });

      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'DBS Tracker';
      workbook.lastModifiedBy = 'DBS Tracker';
      workbook.created = new Date();
      workbook.modified = new Date();

      const sheet = workbook.addWorksheet(t.excelTitle, {
        views: [{ state: 'frozen', ySplit: 1 }],
      });

      sheet.columns = [
        { header: lang === 'es' ? 'Imagen' : 'Image', key: 'imagen', width: 14 },
        { header: lang === 'es' ? 'Código' : 'Code', key: 'codigo', width: 20 },
        { header: lang === 'es' ? 'Nombre' : 'Name', key: 'nombre', width: 45 },
        { header: lang === 'es' ? 'Color' : 'Color', key: 'color', width: 15 },
        { header: 'Set', key: 'set', width: 25 },
        { header: lang === 'es' ? 'Faltan' : 'Missing', key: 'faltan', width: 12 },
      ];

      const headerRow = sheet.getRow(1);
      headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFf97316' },
      };
      headerRow.alignment = { vertical: 'middle', horizontal: 'center' };

      const fetchImageBase64 = async (url: string): Promise<string | null> => {
        try {
          const proxiedUrl = `https://wsrv.nl/?url=${encodeURIComponent(
            url.replace(/^https?:\/\//, '')
          )}&w=100&h=140&fit=contain`;
          const resp = await fetch(proxiedUrl);
          if (!resp.ok) return null;
          const blob = await resp.blob();
          return new Promise<string | null>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(blob);
          });
        } catch {
          return null;
        }
      };

      for (let i = 0; i < missingCards.length; i++) {
        const item = missingCards[i];
        const row = sheet.addRow({
          codigo: item.card.id,
          nombre: item.card.name,
          color: item.card.color,
          set: item.card.expansion,
          faltan: item.missingQty,
        });

        row.height = 80;
        row.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
        sheet.getCell(`B${row.number}`).font = { bold: true };
        sheet.getCell(`A${row.number}`).alignment = { horizontal: 'center', vertical: 'middle' };
        sheet.getCell(`F${row.number}`).alignment = { horizontal: 'center', vertical: 'middle' };
        sheet.getCell(`F${row.number}`).font = { bold: true, color: { argb: 'FFef4444' } };

        const imageUrl = item.card.imageUrl;
        const base64Data = await fetchImageBase64(imageUrl);

        if (base64Data) {
          try {
            const imageId = workbook.addImage({
              base64: base64Data,
              extension: 'png',
            });
            sheet.addImage(imageId, {
              tl: { col: 0.15, row: row.number - 1 + 0.1 },
              ext: { width: 50, height: 70 },
            });
          } catch {
            sheet.getCell(`A${row.number}`).value = { formula: `IMAGE("${imageUrl}")`, result: '' };
          }
        } else {
          sheet.getCell(`A${row.number}`).value = { formula: `IMAGE("${imageUrl}")`, result: '' };
        }

        setProgress((prev) => ({ ...prev, current: i + 1 }));
      }

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      saveAs(blob, `DBS_Faltas_${selectedGame}_${new Date().toISOString().split('T')[0]}.xlsx`);

      onClose();
      setTimeout(() => {
        setIsExporting(false);
        setProgress({ current: 0, total: 0 });
      }, 500);
    } catch (err) {
      console.error(err);
      setError(t.error);
      setIsExporting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            if (!isExporting) onClose();
          }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#141414] border border-white/10 p-5 sm:p-6 rounded-3xl w-full max-w-lg shadow-2xl relative my-auto max-h-[92vh] overflow-y-auto"
          >
            <button
              onClick={() => {
                if (!isExporting) onClose();
              }}
              className="absolute top-4 right-4 p-2 bg-white/5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              disabled={isExporting}
              aria-label={t.cancel}
            >
              <X size={18} className="text-gray-400" />
            </button>

            <div className="flex items-center gap-3 mb-4 pr-8">
              <div className="p-2.5 bg-orange-500/15 text-orange-400 rounded-xl border border-orange-500/20">
                <Download size={22} />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-black text-white leading-tight">
                  {t.modalTitle}
                </h2>
                <p className="text-[11px] text-gray-400">
                  {lang === 'es'
                    ? 'Time Chamber CSV (Masters) y hojas de faltas Excel'
                    : 'Time Chamber CSV (Masters) & Excel missing sheets'}
                </p>
              </div>
            </div>

            {/* Mode Switch Tabs */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-black/50 rounded-2xl border border-white/5 mb-5">
              <button
                type="button"
                disabled={isExporting}
                onClick={() => {
                  setActiveTab('timechamber');
                  setError(null);
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'timechamber'
                    ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <FileText size={14} />
                <span>{t.tabTc}</span>
              </button>
              <button
                type="button"
                disabled={isExporting}
                onClick={() => {
                  setActiveTab('excel');
                  setError(null);
                }}
                className={`py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'excel'
                    ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <FileSpreadsheet size={14} />
                <span>{t.tabExcel}</span>
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3.5 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-2.5 text-red-400">
                <AlertCircle size={18} className="shrink-0" />
                <span className="text-xs font-bold">{error}</span>
              </div>
            )}

            {activeTab === 'timechamber' ? (
              <div className="space-y-4">
                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-orange-500/5 border border-orange-500/20 text-[11px] text-gray-300 leading-relaxed">
                  <Info size={15} className="text-orange-400 shrink-0 mt-0.5" />
                  <div>
                    {lang === 'es' ? (
                      <>
                        Genera el archivo <code className="text-orange-300 font-mono">time-chamber-owned.csv</code> con el formato exacto de{' '}
                        <a
                          href="https://time-chamber.net"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-orange-400 underline hover:text-orange-300 inline-flex items-center gap-0.5 font-bold"
                        >
                          Time Chamber <ExternalLink size={10} />
                        </a>{' '}
                        para tu colección de <strong className="text-white">Masters</strong>.
                      </>
                    ) : (
                      <>
                        Generates <code className="text-orange-300 font-mono">time-chamber-owned.csv</code> matching the exact format of{' '}
                        <a
                          href="https://time-chamber.net"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-orange-400 underline hover:text-orange-300 inline-flex items-center gap-0.5 font-bold"
                        >
                          Time Chamber <ExternalLink size={10} />
                        </a>{' '}
                        for your <strong className="text-white">Masters</strong> collection.
                      </>
                    )}
                  </div>
                </div>

                {/* Scope selector (shown if user is viewing a specific Masters set) */}
                {hasCurrentMastersSet && currentExpansion && (
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 block">
                      {lang === 'es' ? 'Alcance' : 'Scope'}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setScope('all')}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          scope === 'all'
                            ? 'border-orange-500 bg-orange-500/15 text-orange-300'
                            : 'border-white/10 bg-white/5 text-gray-400 hover:text-white'
                        }`}
                      >
                        {lang === 'es' ? 'Toda la colección Masters' : 'Full Masters collection'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setScope('current')}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer truncate ${
                          scope === 'current'
                            ? 'border-orange-500 bg-orange-500/15 text-orange-300'
                            : 'border-white/10 bg-white/5 text-gray-400 hover:text-white'
                        }`}
                      >
                        {lang === 'es' ? `Solo set ${currentExpansion}` : `Set ${currentExpansion} only`}
                      </button>
                    </div>
                  </div>
                )}

                {/* Variant / Printing Mode */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-1.5">
                    <Layers size={12} className="text-orange-400" />
                    <span>{lang === 'es' ? 'Versiones alternativas (Printing)' : 'Alternate Printings'}</span>
                  </label>
                  <div className="space-y-2">
                    {[
                      {
                        id: 'separate' as TimeChamberVariantMode,
                        title:
                          lang === 'es'
                            ? 'Separar versiones (Printing 0, 1, 2...)'
                            : 'Separate printings (Printing 0, 1, 2...)',
                        desc:
                          lang === 'es'
                            ? 'Recomendado · Base = 0, SPR/GDR/SLR = 1 y promos/reprints en índices separados.'
                            : 'Recommended · Base = 0, SPR/GDR/SLR = 1, promos/reprints on separate indices.',
                      },
                      {
                        id: 'merge_base' as TimeChamberVariantMode,
                        title:
                          lang === 'es'
                            ? 'Agrupar todo en versión base (Printing 0)'
                            : 'Merge all copies into base (Printing 0)',
                        desc:
                          lang === 'es'
                            ? 'Suma copias de base + alt-arts en Printing 0. Garantiza 100% de coincidencia sin desajustes de promos.'
                            : 'Sums base + alt-art copies into Printing 0. Guarantees 100% match with zero promo index mismatch.',
                      },
                      {
                        id: 'base_only' as TimeChamberVariantMode,
                        title:
                          lang === 'es'
                            ? 'Solo cartas base (excluir alt-arts y promos)'
                            : 'Base cards only (exclude alt-arts & promos)',
                        desc:
                          lang === 'es'
                            ? 'Exporta únicamente las versiones regulares (Printing 0).'
                            : 'Exports only regular base printings (Printing 0).',
                      },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setVariantMode(opt.id)}
                        className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                          variantMode === opt.id
                            ? 'border-orange-500 bg-orange-500/10'
                            : 'border-white/10 bg-white/[0.03] hover:border-white/20'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-xs font-black ${
                              variantMode === opt.id ? 'text-orange-300' : 'text-white'
                            }`}
                          >
                            {opt.title}
                          </span>
                          <span
                            className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                              variantMode === opt.id ? 'border-orange-400' : 'border-gray-600'
                            }`}
                          >
                            {variantMode === opt.id && (
                              <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />
                            )}
                          </span>
                        </div>
                        <p className="text-[10px] text-gray-400 mt-0.5 leading-snug">{opt.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Energy Markers Toggle */}
                <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 cursor-pointer">
                  <div>
                    <span className="text-xs font-bold text-white block">
                      {lang === 'es' ? 'Incluir Energy Markers (M-01..)' : 'Include Energy Markers (M-01..)'}
                    </span>
                    <span className="text-[10px] text-gray-400">
                      {lang === 'es'
                        ? 'Accesorios, tokens y sellados se excluyen automáticamente.'
                        : 'Accessories, tokens & sealed items are excluded automatically.'}
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={includeEnergyMarkers}
                    onChange={(e) => setIncludeEnergyMarkers(e.target.checked)}
                    className="w-4 h-4 accent-orange-500 rounded cursor-pointer"
                  />
                </label>

                {/* Live Summary & Preview */}
                <div className="rounded-2xl bg-black/50 border border-white/10 p-3.5 space-y-2.5">
                  {isLoadingMasters ? (
                    <div className="flex items-center justify-center gap-2 py-4 text-xs text-gray-400 font-bold">
                      <Loader2 size={16} className="animate-spin text-orange-400" />
                      <span>
                        {lang === 'es'
                          ? 'Preparando catálogo Masters...'
                          : 'Preparing Masters catalog...'}
                      </span>
                    </div>
                  ) : tcExport && tcExport.totalRows > 0 ? (
                    <>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-white/5 rounded-xl py-2 px-1">
                          <span className="text-sm font-black text-white block leading-none">
                            {tcExport.totalRows.toLocaleString()}
                          </span>
                          <span className="text-[9px] font-bold uppercase text-gray-400 mt-1 block">
                            {lang === 'es' ? 'Filas CSV' : 'CSV Rows'}
                          </span>
                        </div>
                        <div className="bg-white/5 rounded-xl py-2 px-1">
                          <span className="text-sm font-black text-orange-400 block leading-none">
                            {tcExport.totalCopies.toLocaleString()}
                          </span>
                          <span className="text-[9px] font-bold uppercase text-gray-400 mt-1 block">
                            {lang === 'es' ? 'Copias' : 'Copies'}
                          </span>
                        </div>
                        <div className="bg-white/5 rounded-xl py-2 px-1">
                          <span className="text-sm font-black text-cyan-400 block leading-none">
                            {tcExport.uniqueCards.toLocaleString()}
                          </span>
                          <span className="text-[9px] font-bold uppercase text-gray-400 mt-1 block">
                            {lang === 'es' ? 'Cartas únicas' : 'Unique Cards'}
                          </span>
                        </div>
                      </div>

                      {tcExport.skippedItems > 0 && (
                        <p className="text-[10px] text-gray-400 leading-snug">
                          {lang === 'es'
                            ? `Omitidos ${tcExport.skippedItems} elementos no compatibles con Time Chamber (accesorios/tokens/sellados o variantes filtradas).`
                            : `Skipped ${tcExport.skippedItems} items not supported by Time Chamber (accessories/tokens/sealed or filtered variants).`}
                        </p>
                      )}

                      {isMultiPart && (
                        <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 space-y-2.5">
                          <div className="flex items-start gap-2 text-[11px] text-amber-200 leading-snug">
                            <AlertCircle size={15} className="text-amber-400 shrink-0 mt-0.5" />
                            <span>
                              {lang === 'es'
                                ? `Tu exportación supera el límite de ${TIME_CHAMBER_MAX_ROWS_PER_FILE.toLocaleString()} filas por importación de Time Chamber. Se dividirá automáticamente en ${tcExport.chunks.length} archivos CSV:`
                                : `Your export exceeds Time Chamber's ${TIME_CHAMBER_MAX_ROWS_PER_FILE.toLocaleString()}-row import limit. It will automatically split into ${tcExport.chunks.length} CSV files:`}
                            </span>
                          </div>
                          <div className="space-y-1.5">
                            {tcExport.chunks.map((chunk) => (
                              <div
                                key={chunk.part}
                                className="flex items-center justify-between gap-2 bg-black/40 border border-white/10 rounded-lg px-2.5 py-2"
                              >
                                <div className="min-w-0">
                                  <span className="text-[11px] font-black text-white block truncate">
                                    {lang === 'es'
                                      ? `Parte ${chunk.part}/${chunk.totalParts}`
                                      : `Part ${chunk.part}/${chunk.totalParts}`}{' '}
                                    <span className="text-amber-300 font-bold">
                                      · {chunk.totalRows.toLocaleString()} {lang === 'es' ? 'filas' : 'rows'}
                                    </span>
                                  </span>
                                  <span className="text-[9px] font-mono text-gray-400 block truncate">
                                    {chunk.firstCardNumber} → {chunk.lastCardNumber} ({chunk.totalCopies.toLocaleString()}{' '}
                                    {lang === 'es' ? 'copias' : 'copies'})
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleCopyChunk(chunk)}
                                    title={lang === 'es' ? `Copiar Parte ${chunk.part}` : `Copy Part ${chunk.part}`}
                                    className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-bold text-gray-200 flex items-center gap-1 cursor-pointer transition-colors"
                                  >
                                    {copiedPart === chunk.part ? (
                                      <Check size={12} className="text-green-400" />
                                    ) : (
                                      <Copy size={12} />
                                    )}
                                    <span className="hidden sm:inline">
                                      {copiedPart === chunk.part
                                        ? lang === 'es'
                                          ? 'Copiado'
                                          : 'Copied'
                                        : lang === 'es'
                                          ? 'Copiar'
                                          : 'Copy'}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDownloadChunk(chunk)}
                                    title={lang === 'es' ? `Descargar Parte ${chunk.part}` : `Download Part ${chunk.part}`}
                                    className="px-2.5 py-1.5 rounded-lg bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/40 text-[10px] font-black text-orange-300 flex items-center gap-1 cursor-pointer transition-colors"
                                  >
                                    {downloadedPart === chunk.part ? (
                                      <Check size={12} className="text-green-400" />
                                    ) : (
                                      <Download size={12} />
                                    )}
                                    <span>CSV</span>
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="rounded-xl bg-[#0b0b0b] border border-white/5 p-2.5 overflow-x-auto">
                        <pre className="text-[10px] font-mono text-gray-300 leading-relaxed whitespace-pre">
                          {csvPreviewLines.join('\n')}
                          {tcExport.totalRows > 4
                            ? `\n... (+${tcExport.totalRows - 4} ${lang === 'es' ? 'filas más' : 'more rows'})`
                            : ''}
                        </pre>
                      </div>
                    </>
                  ) : (
                    <div className="py-4 text-center text-xs text-gray-400 font-bold">
                      {lang === 'es'
                        ? 'No tienes cartas de Masters marcadas en tu colección para exportar.'
                        : 'You have no owned Masters cards in your collection to export.'}
                    </div>
                  )}
                </div>

                {/* Quick Import Instructions */}
                <div className="text-[10px] text-gray-400 space-y-1 px-1 leading-relaxed">
                  <p className="font-black text-gray-300 uppercase tracking-wider">
                    {lang === 'es' ? 'Cómo importarlo en Time Chamber:' : 'How to import in Time Chamber:'}
                  </p>
                  <p>
                    {isMultiPart
                      ? lang === 'es'
                        ? `1. Descarga las ${tcExport?.chunks.length} partes (cada una tiene ≤ ${TIME_CHAMBER_MAX_ROWS_PER_FILE.toLocaleString()} filas) · 2. En time-chamber.net → Collection → Owned → "Import cards", importa cada archivo parte por parte (ninguna carta se divide entre archivos).`
                        : `1. Download all ${tcExport?.chunks.length} parts (each has ≤ ${TIME_CHAMBER_MAX_ROWS_PER_FILE.toLocaleString()} rows) · 2. Open time-chamber.net → Collection → Owned → "Import cards" and import each file one by one (no card is split across files).`
                      : lang === 'es'
                        ? '1. Descarga el CSV (o cópialo) · 2. Entra en time-chamber.net → Collection → Owned → botón "Import cards" · 3. Sube el archivo o pégalo, elige Add / Replace y pulsa Import.'
                        : '1. Download or copy the CSV · 2. Open time-chamber.net → Collection → Owned → "Import cards" · 3. Upload or paste it, pick Add / Replace, and click Import.'}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  {!isMultiPart && (
                    <button
                      type="button"
                      onClick={handleCopyTimeChamberCsv}
                      disabled={isLoadingMasters || !tcExport || tcExport.totalRows === 0}
                      className="sm:flex-1 py-3 px-4 rounded-xl font-black text-xs bg-white/5 hover:bg-white/10 border border-white/10 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {copiedCsv ? (
                        <>
                          <Check size={15} className="text-green-400" />
                          <span className="text-green-400">
                            {lang === 'es' ? 'CSV Copiado' : 'CSV Copied'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy size={15} />
                          <span>{lang === 'es' ? 'Copiar CSV' : 'Copy CSV'}</span>
                        </>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleDownloadTimeChamberCsv}
                    disabled={isLoadingMasters || !tcExport || tcExport.totalRows === 0}
                    className="sm:flex-[1.3] py-3 px-4 rounded-xl font-black text-xs bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white shadow-lg shadow-orange-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {downloadedCsv ? (
                      <>
                        <Check size={15} />
                        <span>
                          {isMultiPart
                            ? lang === 'es'
                              ? `¡${tcExport?.chunks.length} archivos descargados!`
                              : `${tcExport?.chunks.length} files downloaded!`
                            : lang === 'es'
                              ? '¡Descargado!'
                              : 'Downloaded!'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Download size={15} />
                        <span>
                          {isMultiPart
                            ? lang === 'es'
                              ? `Descargar los ${tcExport?.chunks.length} archivos CSV`
                              : `Download all ${tcExport?.chunks.length} CSV files`
                            : lang === 'es'
                              ? 'Descargar CSV'
                              : 'Download CSV'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <p className="text-sm text-gray-400 mb-5">{t.excelDesc}</p>

                {!isExporting ? (
                  <div className="space-y-3 mb-6">
                    <button
                      type="button"
                      onClick={() => setSelectedGame('fusion')}
                      className={`w-full p-4 rounded-xl border-2 font-black transition-all cursor-pointer ${
                        selectedGame === 'fusion'
                          ? 'border-blue-500 bg-blue-500/10 text-blue-400'
                          : 'border-white/10 bg-white/5 text-gray-400 hover:border-white/20'
                      }`}
                    >
                      {t.fusion}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedGame('masters')}
                      className={`w-full p-4 rounded-xl border-2 font-black transition-all cursor-pointer ${
                        selectedGame === 'masters'
                          ? 'border-orange-500 bg-orange-500/10 text-orange-400'
                          : 'border-white/10 bg-white/5 text-gray-400 hover:border-white/20'
                      }`}
                    >
                      {t.masters}
                    </button>
                  </div>
                ) : (
                  <div className="mb-6 space-y-4">
                    <div className="flex items-center justify-between text-sm font-bold text-gray-400">
                      <span className="flex items-center gap-2">
                        <Loader2 size={16} className="animate-spin text-blue-500" />
                        {t.exporting}
                      </span>
                      <span>
                        {progress.current} / {progress.total}
                      </span>
                    </div>
                    <div className="w-full bg-white/5 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-cyan-400 h-full transition-all duration-300"
                        style={{
                          width: `${
                            progress.total > 0 ? (progress.current / progress.total) * 100 : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isExporting}
                    className="flex-1 py-3 rounded-xl font-bold bg-white/5 hover:bg-white/10 text-white transition-colors cursor-pointer"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={handleExcelExport}
                    disabled={!selectedGame || isExporting}
                    className="flex-1 py-3 rounded-xl font-bold bg-gradient-to-r from-blue-600 to-blue-400 hover:from-blue-500 hover:to-blue-300 text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    {t.export}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
