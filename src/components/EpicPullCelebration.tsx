import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Trophy, Download, Check, X, VolumeX, Crown, Flame } from 'lucide-react';
import { getOptimizedCardImageUrl, handleCardImageError } from '../utils/imageOptimizer';
import { DRAGON_AURA_STYLES, type DragonAuraId } from '../config/dragonPrefs';
import type { CelebrationPayload, EpicPullTier } from '../utils/celebrationHelpers';

interface EpicPullCelebrationProps {
  celebration: CelebrationPayload | null;
  lang: 'es' | 'en';
  userName?: string;
  activeDragonAura?: DragonAuraId;
  onClose: () => void;
  onDisableCelebrations: () => void;
}

const TIER_STYLES: Record<
  EpicPullTier,
  {
    labelES: string;
    labelEN: string;
    subES: string;
    subEN: string;
    ringBorder: string;
    glowHex: string;
    cardGlow: string;
    badgeBg: string;
    gradientText: string;
    sparkColor: string;
    barBg: string;
  }
> = {
  divine: {
    labelES: '¡PULL DIVINO REGISTRADO!',
    labelEN: 'GOD-TIER PULL REGISTERED!',
    subES: 'Rareza Suprema · Joya absoluta de tu colección',
    subEN: 'Supreme Rarity · Crown jewel of your collection',
    ringBorder: 'border-amber-300',
    glowHex: 'rgba(251, 191, 36, 0.75)',
    cardGlow: 'shadow-[0_0_55px_rgba(251,191,36,0.65),0_0_25px_rgba(239,68,68,0.45)] border-amber-300/90',
    badgeBg: 'bg-gradient-to-r from-amber-400 via-yellow-200 to-rose-400 text-black',
    gradientText: 'from-amber-200 via-yellow-300 to-rose-300',
    sparkColor: 'bg-amber-300',
    barBg: 'from-amber-400 via-yellow-300 to-rose-400',
  },
  legendary: {
    labelES: '¡PULL LEGENDARIO!',
    labelEN: 'LEGENDARY PULL!',
    subES: 'Carta secreta añadida a tu bóveda',
    subEN: 'Secret rare added to your vault',
    ringBorder: 'border-fuchsia-400',
    glowHex: 'rgba(232, 121, 249, 0.7)',
    cardGlow: 'shadow-[0_0_50px_rgba(232,121,249,0.58),0_0_24px_rgba(251,191,36,0.35)] border-fuchsia-300/85',
    badgeBg: 'bg-gradient-to-r from-fuchsia-500 via-pink-400 to-amber-300 text-black',
    gradientText: 'from-fuchsia-200 via-pink-300 to-amber-200',
    sparkColor: 'bg-fuchsia-300',
    barBg: 'from-fuchsia-500 via-pink-400 to-amber-300',
  },
  epic: {
    labelES: '¡PULL ÉPICO · ALT-ART!',
    labelEN: 'EPIC ALT-ART PULL!',
    subES: 'Hit especial registrado en tu colección',
    subEN: 'Special hit added to your collection',
    ringBorder: 'border-orange-400',
    glowHex: 'rgba(249, 115, 22, 0.65)',
    cardGlow: 'shadow-[0_0_45px_rgba(249,115,22,0.55),0_0_20px_rgba(34,211,238,0.3)] border-orange-300/80',
    badgeBg: 'bg-gradient-to-r from-orange-400 via-amber-300 to-cyan-300 text-black',
    gradientText: 'from-orange-200 via-amber-300 to-cyan-200',
    sparkColor: 'bg-orange-300',
    barBg: 'from-orange-500 via-amber-400 to-cyan-400',
  },
};

const CONFETTI_PIECES = Array.from({ length: 24 }, (_, idx) => ({
  id: idx,
  left: `${(idx * 4.1 + (idx % 3) * 1.7) % 96 + 2}%`,
  delay: (idx % 6) * 0.16,
  duration: 2.2 + (idx % 4) * 0.45,
  rotateEnd: (idx % 2 === 0 ? 1 : -1) * (220 + (idx % 5) * 65),
  color:
    idx % 4 === 0
      ? 'bg-amber-300'
      : idx % 4 === 1
      ? 'bg-emerald-400'
      : idx % 4 === 2
      ? 'bg-orange-400'
      : 'bg-yellow-200',
  shape: idx % 3 === 0 ? 'w-2.5 h-2.5 rounded-full' : 'w-2 h-4 rounded-sm',
}));

const SPARK_ANGLES = Array.from({ length: 12 }, (_, idx) => {
  const angle = (idx * 2 * Math.PI) / 12;
  const dist = idx % 2 === 0 ? 155 : 120;
  return {
    id: idx,
    tx: Math.cos(angle) * dist,
    ty: Math.sin(angle) * dist,
    delay: (idx % 3) * 0.06,
  };
});

const AUTO_DISMISS_MS = 4400;

export const EpicPullCelebration: React.FC<EpicPullCelebrationProps> = ({
  celebration,
  lang,
  userName = 'Coleccionista',
  activeDragonAura = 'none',
  onClose,
  onDisableCelebrations,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [downloadedOk, setDownloadedOk] = useState(false);
  const timerRef = useRef<number | null>(null);

  // Auto-dismiss only for quick 'pull' celebrations (pauses while hovering the card)
  useEffect(() => {
    setDownloadedOk(false);
    setTilt({ rx: 0, ry: 0 });
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (!celebration || celebration.kind !== 'pull' || isHovered) return;
    timerRef.current = window.setTimeout(() => {
      onClose();
    }, AUTO_DISMISS_MS);
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [celebration, isHovered, onClose]);

  // Escape key closes any celebration immediately
  useEffect(() => {
    if (!celebration) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [celebration, onClose]);

  const handleCardPointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 16, ry: x * 18 });
  };

  const handleDownloadSetCardPng = async () => {
    if (!celebration || celebration.kind !== 'set_complete' || downloadingPng) return;
    setDownloadingPng(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 675;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const aura = DRAGON_AURA_STYLES[activeDragonAura] || DRAGON_AURA_STYLES.none;

      // Background gradient using active Dragon Aura palette
      const bg = ctx.createLinearGradient(0, 0, 1200, 675);
      bg.addColorStop(0, aura.canvasStops[0]);
      bg.addColorStop(0.55, aura.canvasStops[1]);
      bg.addColorStop(1, aura.canvasStops[2]);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1200, 675);

      // Decorative radial glow
      const glow = ctx.createRadialGradient(600, 310, 40, 600, 310, 480);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
      glow.addColorStop(0.5, aura.auraHex);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 1200, 675);

      // Subtle diagonal grid lines
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 1;
      for (let x = -675; x < 1875; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 675, 675);
        ctx.stroke();
      }

      // Outer golden frame
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 5;
      ctx.strokeRect(26, 26, 1148, 623);
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(38, 38, 1124, 599);

      // Top badge pill
      const gameLabel = celebration.gameType === 'fusion' ? 'DBS FUSION WORLD' : 'DBS CARD GAME MASTERS';
      ctx.fillStyle = 'rgba(251,191,36,0.16)';
      ctx.beginPath();
      ctx.roundRect(410, 72, 380, 40, 20);
      ctx.fill();
      ctx.strokeStyle = 'rgba(251,191,36,0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#FDE68A';
      ctx.font = '900 17px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(gameLabel, 600, 98);

      // 100% MASTERED Seal
      ctx.fillStyle = '#FBBF24';
      ctx.font = 'italic 900 84px system-ui, -apple-system, sans-serif';
      ctx.fillText('100% MASTERED', 600, 218);

      // Set Name (auto-fit font size)
      const setTitle = celebration.setLabel.toUpperCase();
      let titleSize = 44;
      ctx.font = `900 ${titleSize}px system-ui, -apple-system, sans-serif`;
      while (ctx.measureText(setTitle).width > 1020 && titleSize > 24) {
        titleSize -= 2;
        ctx.font = `900 ${titleSize}px system-ui, -apple-system, sans-serif`;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(setTitle, 600, 295);

      // Stats pills row
      const modeText =
        celebration.collectionGoal === 'player'
          ? lang === 'es'
            ? 'MODO PLAYSET'
            : 'PLAYSET MODE'
          : lang === 'es'
          ? 'MODO COLECCIONISTA'
          : 'COLLECTOR MODE';

      const cardsPillText = `${celebration.totalCards} / ${celebration.totalCards} ${lang === 'es' ? 'CARTAS' : 'CARDS'}`;

      // Left stat pill
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.roundRect(240, 345, 340, 78, 18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#6EE7B7';
      ctx.font = '800 14px system-ui, -apple-system, sans-serif';
      ctx.fillText(lang === 'es' ? 'PROGRESO DEL SET' : 'SET PROGRESS', 410, 374);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 28px system-ui, -apple-system, sans-serif';
      ctx.fillText(cardsPillText, 410, 408);

      // Right stat pill
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.roundRect(620, 345, 340, 78, 18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#FDE68A';
      ctx.font = '800 14px system-ui, -apple-system, sans-serif';
      ctx.fillText(lang === 'es' ? 'OBJETIVO COMPLETADO' : 'COMPLETED GOAL', 790, 374);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 24px system-ui, -apple-system, sans-serif';
      ctx.fillText(modeText, 790, 406);

      // Collector name & final card highlight
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '700 22px system-ui, -apple-system, sans-serif';
      const collectorLine =
        lang === 'es' ? `Completado por ${userName}` : `Completed by ${userName}`;
      ctx.fillText(collectorLine, 600, 492);

      if (celebration.finalCard) {
        ctx.fillStyle = '#FDBA74';
        ctx.font = '700 17px system-ui, -apple-system, sans-serif';
        const finalLine =
          lang === 'es'
            ? `Carta decisiva: ${celebration.finalCard.cardNumber} · ${celebration.finalCard.name}`
            : `Final card: ${celebration.finalCard.cardNumber} · ${celebration.finalCard.name}`;
        ctx.fillText(finalLine.slice(0, 78), 600, 526);
      }

      // Footer
      const todayStr = new Date().toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '800 15px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('DBSTRACKER.COM', 72, 605);
      ctx.textAlign = 'right';
      ctx.fillText(todayStr.toUpperCase(), 1128, 605);

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `DBS_Set_100_${celebration.setId.replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
      link.href = dataUrl;
      link.click();
      setDownloadedOk(true);
    } catch (err) {
      console.error('Error generating set completion PNG:', err);
    } finally {
      setDownloadingPng(false);
    }
  };

  return (
    <AnimatePresence>
      {celebration && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/82 backdrop-blur-md"
          />

          {celebration.kind === 'pull' ? (
            (() => {
              const style = TIER_STYLES[celebration.tier];
              const card = celebration.card;
              const cardImgSrc = getOptimizedCardImageUrl(card.imageUrl, 520);

              return (
                <motion.div
                  key={`pull-${card.id}`}
                  initial={{ opacity: 0, scale: 0.78, y: 24 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.88, y: -16 }}
                  transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                  onMouseEnter={() => setIsHovered(true)}
                  onMouseLeave={() => {
                    setIsHovered(false);
                    setTilt({ rx: 0, ry: 0 });
                  }}
                  className="relative z-10 w-full max-w-sm flex flex-col items-center text-center"
                >
                  {/* Radial energy burst behind card */}
                  <motion.div
                    initial={{ scale: 0.3, opacity: 0.95 }}
                    animate={{ scale: 2.35, opacity: 0 }}
                    transition={{ duration: 0.9, ease: 'easeOut' }}
                    className="absolute top-36 w-48 h-48 rounded-full blur-2xl pointer-events-none"
                    style={{
                      background: `radial-gradient(circle, rgba(255,255,255,0.95) 0%, ${style.glowHex} 50%, transparent 75%)`,
                    }}
                  />

                  {/* Expanding shockwave rings */}
                  <motion.div
                    initial={{ scale: 0.45, opacity: 0.85 }}
                    animate={{ scale: 2.2, opacity: 0 }}
                    transition={{ duration: 0.95, ease: 'easeOut' }}
                    className={`absolute top-36 w-44 h-44 rounded-full border-2 ${style.ringBorder} pointer-events-none`}
                  />

                  {/* Radiant sparks */}
                  <div className="absolute top-52 left-1/2 pointer-events-none">
                    {SPARK_ANGLES.map((sp) => (
                      <motion.span
                        key={sp.id}
                        initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                        animate={{ x: sp.tx, y: sp.ty, scale: 0, opacity: 0 }}
                        transition={{ duration: 0.85, delay: sp.delay, ease: 'easeOut' }}
                        className={`absolute w-2 h-2 rounded-full ${style.sparkColor} shadow-lg`}
                      />
                    ))}
                  </div>

                  {/* Header badge & title */}
                  <motion.div
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="mb-4 space-y-1 relative z-10"
                  >
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/70 border border-white/15 text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">
                      {celebration.tier === 'divine' ? <Crown size={12} /> : <Sparkles size={12} />}
                      <span>{card.rarity}</span>
                    </div>
                    <h3
                      className={`text-xl sm:text-2xl font-black uppercase italic tracking-wider bg-gradient-to-r ${style.gradientText} bg-clip-text text-transparent drop-shadow-[0_2px_12px_rgba(251,191,36,0.35)]`}
                    >
                      {lang === 'es' ? style.labelES : style.labelEN}
                    </h3>
                    <p className="text-[11px] text-gray-300 font-medium">
                      {lang === 'es' ? style.subES : style.subEN}
                    </p>
                  </motion.div>

                  {/* 3D Tilt Holographic Card Showcase */}
                  <motion.div
                    initial={{ rotateY: -22, scale: 0.72 }}
                    animate={{ rotateY: 0, scale: 1 }}
                    transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                    onMouseMove={handleCardPointerMove}
                    style={{
                      transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                      transition: 'transform 120ms ease-out',
                    }}
                    className={`relative z-10 w-52 sm:w-56 aspect-[2.5/3.5] rounded-2xl overflow-hidden border-2 bg-zinc-900 ${style.cardGlow}`}
                  >
                    <img
                      src={cardImgSrc}
                      alt={card.name}
                      loading="eager"
                      decoding="sync"
                      onError={(e) => handleCardImageError(e, card)}
                      className="w-full h-full object-cover"
                    />
                    {/* Animated holographic diagonal foil sweep */}
                    <motion.div
                      initial={{ x: '-140%' }}
                      animate={{ x: '160%' }}
                      transition={{
                        repeat: Infinity,
                        repeatDelay: 1.5,
                        duration: 1.1,
                        ease: 'easeInOut',
                      }}
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          'linear-gradient(115deg, transparent 22%, rgba(255,255,255,0.48) 45%, rgba(251,191,36,0.35) 52%, transparent 72%)',
                        mixBlendMode: 'screen',
                      }}
                    />
                    {/* Rarity pill overlay */}
                    <span
                      className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shadow-md ${style.badgeBg}`}
                    >
                      {card.rarity}
                    </span>
                  </motion.div>

                  {/* Card caption & actions */}
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.22 }}
                    className="mt-4 w-full bg-[#161619]/95 border border-white/10 rounded-2xl p-4 space-y-3 shadow-2xl relative z-10"
                  >
                    <div>
                      <p className="text-sm font-black text-white truncate">{card.name}</p>
                      <p className="text-[11px] font-mono text-gray-400">
                        {card.cardNumber}
                        {card.expansion ? ` · ${card.expansion}` : ''}
                      </p>
                    </div>

                    {/* Auto-dismiss progress bar (pauses on hover) */}
                    {!isHovered && (
                      <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                        <motion.div
                          key={`bar-${card.id}`}
                          initial={{ width: '100%' }}
                          animate={{ width: '0%' }}
                          transition={{ duration: AUTO_DISMISS_MS / 1000, ease: 'linear' }}
                          className={`h-full bg-gradient-to-r ${style.barBg}`}
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <button
                        onClick={onDisableCelebrations}
                        className="inline-flex items-center gap-1.5 text-[10px] font-bold text-gray-500 hover:text-gray-300 transition-colors cursor-pointer"
                      >
                        <VolumeX size={12} />
                        <span>{lang === 'es' ? 'Desactivar efectos' : 'Disable effects'}</span>
                      </button>
                      <button
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-[11px] uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        {lang === 'es' ? '¡Genial!' : 'Awesome!'}
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              );
            })()
          ) : (
            /* ================= SET 100% MASTERED CELEBRATION ================= */
            <motion.div
              key={`set-${celebration.setId}`}
              initial={{ opacity: 0, scale: 0.86, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: -16 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-full max-w-lg rounded-3xl bg-gradient-to-b from-[#1e190c] via-[#151518] to-[#0f0f12] border border-amber-400/50 shadow-[0_0_70px_rgba(251,191,36,0.3)] overflow-hidden"
            >
              {/* Falling golden confetti */}
              <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
                {CONFETTI_PIECES.map((c) => (
                  <motion.span
                    key={c.id}
                    style={{ left: c.left }}
                    initial={{ y: -24, opacity: 0, rotate: 0 }}
                    animate={{ y: 520, opacity: [0, 1, 1, 0], rotate: c.rotateEnd }}
                    transition={{
                      repeat: Infinity,
                      duration: c.duration,
                      delay: c.delay,
                      ease: 'linear',
                    }}
                    className={`absolute top-0 ${c.shape} ${c.color}`}
                  />
                ))}
              </div>

              {/* Close button */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 z-20 p-2 rounded-xl bg-black/50 hover:bg-black/75 text-white border border-white/10 cursor-pointer"
                aria-label="Close"
              >
                <X size={16} />
              </button>

              {/* Top Banner */}
              <div className="relative h-40 w-full overflow-hidden bg-black/60">
                {celebration.setBgUrl ? (
                  <img
                    src={celebration.setBgUrl}
                    alt={celebration.setLabel}
                    className="w-full h-full object-cover opacity-55 scale-105"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-tr from-amber-950/80 via-orange-900/40 to-emerald-950/60" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#151518] via-[#151518]/40 to-black/30" />

                {/* Floating 100% Trophy Seal */}
                <motion.div
                  initial={{ scale: 0.4, rotate: -12 }}
                  animate={{ scale: [0.4, 1.12, 1], rotate: 0 }}
                  transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 flex flex-col items-center justify-center"
                >
                  <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-amber-500 via-yellow-300 to-amber-500 p-[3px] shadow-[0_0_35px_rgba(251,191,36,0.7)]">
                    <div className="w-full h-full rounded-full bg-[#14120c] flex flex-col items-center justify-center">
                      <Trophy size={26} className="text-amber-300" />
                      <span className="text-[11px] font-black text-amber-200 tracking-tighter leading-none mt-0.5">
                        100%
                      </span>
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Body */}
              <div className="relative z-10 px-6 pb-6 pt-2 text-center space-y-5">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">
                    <Flame size={12} />
                    {lang === 'es' ? '¡SET MASTERIZADO AL 100%!' : 'SET 100% MASTERED!'}
                  </span>
                  <h3 className="text-2xl font-black text-white uppercase italic tracking-wide leading-tight">
                    {celebration.setLabel}
                  </h3>
                  <p className="text-xs text-gray-300">
                    {lang === 'es'
                      ? `Has completado las ${celebration.totalCards} cartas de esta colección (${celebration.collectionGoal === 'player' ? 'Modo Playset' : 'Modo Coleccionista'}).`
                      : `You completed all ${celebration.totalCards} cards in this set (${celebration.collectionGoal === 'player' ? 'Playset Mode' : 'Collector Mode'}).`}
                  </p>
                </div>

                {/* Final Decisive Card Highlight */}
                {celebration.finalCard && (
                  <div className="flex items-center gap-3.5 bg-black/45 border border-white/10 rounded-2xl p-3 text-left">
                    <img
                      src={getOptimizedCardImageUrl(celebration.finalCard.imageUrl, 160)}
                      alt={celebration.finalCard.name}
                      onError={(e) => handleCardImageError(e, celebration.finalCard!)}
                      className="w-12 h-16 rounded-lg object-cover border border-amber-400/40 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                        {lang === 'es' ? 'Carta decisiva' : 'Final card'}
                      </p>
                      <p className="text-xs font-black text-white truncate">{celebration.finalCard.name}</p>
                      <p className="text-[10px] font-mono text-gray-400">
                        {celebration.finalCard.cardNumber} · {celebration.finalCard.rarity}
                      </p>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    onClick={handleDownloadSetCardPng}
                    disabled={downloadingPng}
                    className="py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 hover:brightness-110 text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(251,191,36,0.35)] transition-all cursor-pointer disabled:opacity-60"
                  >
                    {downloadedOk ? <Check size={15} /> : <Download size={15} />}
                    <span>
                      {downloadedOk
                        ? lang === 'es'
                          ? '¡Tarjeta guardada!'
                          : 'Card saved!'
                        : lang === 'es'
                        ? 'Descargar Tarjeta PNG'
                        : 'Download PNG Card'}
                    </span>
                  </button>
                  <button
                    onClick={onClose}
                    className="py-3 px-4 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-black text-xs uppercase tracking-wider border border-white/10 transition-colors cursor-pointer"
                  >
                    {lang === 'es' ? 'Continuar' : 'Continue'}
                  </button>
                </div>

                <button
                  onClick={onDisableCelebrations}
                  className="inline-flex items-center gap-1.5 text-[10px] font-bold text-gray-500 hover:text-gray-300 transition-colors cursor-pointer"
                >
                  <VolumeX size={12} />
                  <span>{lang === 'es' ? 'Desactivar celebraciones automáticas' : 'Disable automatic celebrations'}</span>
                </button>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
};
