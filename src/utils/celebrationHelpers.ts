export type EpicPullTier = 'divine' | 'legendary' | 'epic';

export interface CelebrationCard {
  id: string;
  cardNumber: string;
  name: string;
  rarity: string;
  expansion?: string;
  imageUrl?: string;
  type?: string;
}

export type CelebrationPayload =
  | {
      kind: 'pull';
      tier: EpicPullTier;
      card: CelebrationCard;
    }
  | {
      kind: 'set_complete';
      setId: string;
      setLabel: string;
      totalCards: number;
      setBgUrl?: string;
      finalCard?: CelebrationCard;
      collectionGoal: 'collector' | 'player';
      gameType: 'masters' | 'fusion';
    };

/**
 * Determines whether a newly acquired card qualifies for an Epic Pull celebration.
 * Keeps celebrations exciting and exclusive to true collector hits (GDR, AGDR, SCR, SLR, SPR, RLR, PRW, and Alt-Art ★/*).
 */
export function getEpicPullTier(card: { id: string; rarity?: string }): EpicPullTier | null {
  const r = (card.rarity || '').toUpperCase().trim();
  const id = (card.id || '').toUpperCase();

  if (r === 'GDR' || r === 'AGDR' || r.includes('SCR**') || r.includes('SCR★★')) {
    return 'divine';
  }
  if (r.startsWith('SCR') || r === 'LEADER RARE' || id.includes('_SLR')) {
    return 'legendary';
  }
  if (r === 'SPR' || r === 'RLR' || r === 'PRW' || r.includes('*') || r.includes('★')) {
    return 'epic';
  }
  return null;
}
