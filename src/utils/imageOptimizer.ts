// Zero-cost image optimization helper for external card thumbnails.
// Routes slow HTTP/1.1 no-cache hosts (www.dbs-cardgame.com) through wsrv.nl
// (free Cloudflare-backed WebP resizer with HTTP/2-3 and 1-year Cache-Control),
// with automatic failover to the direct original URL on any error.

const PROXY_OPTIMIZED_HOSTS = new Set([
  'www.dbs-cardgame.com',
  'dbs-cardgame.com',
]);

export function getOptimizedCardImageUrl(url: string | undefined | null, width = 280): string {
  if (!url) return '';
  if (!url.startsWith('http://') && !url.startsWith('https://')) return url;

  try {
    const parsed = new URL(url);
    if (!PROXY_OPTIMIZED_HOSTS.has(parsed.hostname)) {
      return url;
    }
    return `https://wsrv.nl/?url=${encodeURIComponent(url)}&w=${width}&output=webp&q=78&we`;
  } catch {
    return url;
  }
}

export function handleCardImageError(
  e: React.SyntheticEvent<HTMLImageElement, Event>,
  card: { id: string; cardNumber: string; imageUrl?: string }
): void {
  const target = e.currentTarget;
  const stage = target.dataset.fallbackStage || '';

  // Stage 1: If CDN proxy failed, immediately fall back to the direct original URL
  if (stage === '' && card.imageUrl && target.src.startsWith('https://wsrv.nl/')) {
    target.dataset.fallbackStage = 'direct';
    target.src = card.imageUrl;
    return;
  }

  // Stage 2: Legacy card fallback (energy marker back or base card image)
  if (stage !== 'legacy') {
    target.dataset.fallbackStage = 'legacy';
    const isEnergyMarker =
      card.cardNumber.startsWith('E-') ||
      card.cardNumber.startsWith('E01-') ||
      card.cardNumber.startsWith('E02-') ||
      card.cardNumber.startsWith('E03-') ||
      card.cardNumber.startsWith('M-') ||
      /^[EM]\d+/.test(card.cardNumber);

    if (isEnergyMarker) {
      target.src = 'https://static.fw.dbscards.fr/cards/common/back-energy.webp';
    } else {
      const baseNum = card.cardNumber.split('_')[0];
      const fallbackUrl = `https://www.dbs-cardgame.com/images/cardlist/cardimg/${baseNum}.png`;
      if (target.src !== fallbackUrl) {
        target.src = fallbackUrl;
      }
    }
  }
}
