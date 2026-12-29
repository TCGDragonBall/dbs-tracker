import React, { useState, useEffect, useMemo, useRef, useCallback, lazy, Suspense, startTransition, useDeferredValue } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { ChangelogEntry } from './config/changelog';
import { IMAGE_OVERRIDES } from './config/imageOverrides';
import { LEGAL_STATUS_MAP } from './config/legalStatus';
import { FW_SET_REPRINT_MAP } from './config/reprintMap';
import { loadRawCatalogData } from './utils/catalogLoader';
import { getOptimizedCardImageUrl, handleCardImageError } from './utils/imageOptimizer';
import { DonutChart } from './components/DonutChart';
import { QuickFilterBar, COLOR_DOT_STYLES, type CardFilterState, type AltFilterMode, type SortByMode, type OwnedFilterMode, type GridDensity } from './components/QuickFilterBar';
import { 
  Search, 
  Filter, 
  LayoutGrid, 
  List,
  ArrowUpDown,
  ArrowUp,
  Sparkles,
  User, 
  TrendingUp, 
  Zap,
  Plus, 
  Minus,
  Save,
  CheckCircle2,
  Trash2,
  LogOut, 
  ChevronRight,
  ChevronLeft,
  Camera,
  Download,
  Users,
  Home,
  CreditCard,
  BarChart3,
  Star,
  Layers,
  RefreshCw,
  ChevronDown,
  Palmtree,
  Sword,
  Settings,
  Library,
  MessageSquare,
  Send,
  X,
  Globe,
  Trophy,
  Medal,
  Lock,
  Award,
  Shield,
  ShieldCheck,
  FileText,
  Cookie,
  ExternalLink,
  Package,
  Expand,
  Maximize,
  Binary,
  Info,
  Swords,
  Gem,
  Diamond,
  Store,
  Coffee,
  AlertTriangle,
  ListTodo,
  Share2,
  Copy,
  Check,
  Heart,
  CheckSquare,
  Square,
  Edit2,
  TrendingDown,
  ShoppingBag
} from 'lucide-react';
import { collection, query, onSnapshot, where, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, getDocFromServer, writeBatch, getCountFromServer, getDoc } from 'firebase/firestore';
import { MultiSelect } from './components/MultiSelect';
const ExcelExportModal = lazy(() => import('./components/ExcelExportModal').then(m => ({ default: m.ExcelExportModal })));
const TurtleHub = lazy(() => import('./components/turtle/TurtleHub').then(m => ({ default: m.TurtleHub })));
const CareerMode = lazy(() => import('./components/career/CareerMode').then(m => ({ default: m.CareerMode })));
const LegalPolicyModal = lazy(() => import('./components/LegalPolicyModal').then(m => ({ default: m.LegalPolicyModal })));
const StatsDashboard = lazy(() => import('./components/StatsDashboard').then(m => ({ default: m.StatsDashboard })));
const AchievementsHub = lazy(() => import('./components/AchievementsHub').then(m => ({ default: m.AchievementsHub })));
const EpicPullCelebration = lazy(() => import('./components/EpicPullCelebration').then(m => ({ default: m.EpicPullCelebration })));
const CardmarketBudgetPlanner = lazy(() => import('./components/CardmarketBudgetPlanner'));
import { getEpicPullTier, type CelebrationPayload } from './utils/celebrationHelpers';
import {
  buildPlayerOwnedByDedupKey,
  computeMissingCardEntries,
  filterCoreSetCards,
  getCardDedupKey,
  getDeduplicatedStatsShared,
  getTargetQuantityShared,
  isExternalEventOrPromoVariant,
} from './utils/missingCards';
import {
  loadCardmarketPrices,
  lookupCardmarketPrice,
  getCardmarketSearchUrl,
  evaluatePortfolioValue,
  buildPerformanceSeries,
  loadLocalPortfolioHistory,
  mergeAndSavePortfolioSnapshot,
  formatEur,
  type CardmarketPriceIndex,
  type PortfolioSnapshot,
  type PortfolioValuation,
  type PerformanceRange,
} from './utils/cardmarketPrices';
import { DEFAULT_DRAGON_PREFS, DRAGON_AURA_STYLES, type DragonPrefs, type MedalRarity } from './config/dragonPrefs';
import { db, auth, googleProvider, handleFirestoreError, OperationType, isQuotaError } from './firebase';
import { signInWithPopup, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { useAuth } from './AuthContext';
import emailjs from '@emailjs/browser';


const APP_VERSION = '6.4.0';

const CATEGORY_BG: Record<string, string> = {
  'box': '/fondobox.jpg',
  'decks': '/fondodecks.jpg',
  'expansions': '/fondoexpansion-1.jpg',
  'promos': '/fondopromos.jpg',
  'coleccionismo': '/fondocoleccionismo-1.jpg',
  'energy-markers': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/E-42.webp?v1',
  'playmats': 'https://www.dbs-cardgame.com/fw/bccard/jp/news/2024/09/03/h5ChG0qML4QTah6S/FW_DB40th_PlayMat_dummy_s.png',
  'tournament-packs': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/06/06/f9sCr873KqqohGQX/EN_FW_FB04-104_Battle_SR_PARA_dummy.webp',
  'anniversary': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/06/06/MinCeQqNOsOKDmcT/EN_FW_FB03-125_Battle_SR_PARA_dummy.webp',
  'championship-2024': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/E-42.webp?v1',
  'sleeves': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/04/24/9kIScwUijTQ7mUsA/FW_CHAMPIONSHIP_sleeve_wave1_dummy.png?_=',
  'premium': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS01-01_f_p1.webp',
  'cases': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/07/09/EwzftqLxABcsbbzQ/set.png',
  'accessories': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/07/09/SO7IRc932UC2usKA/set.png',
  'UB_FOLDER_MAIN': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/05/15/ymjpMgIsvOoUsSOS/EN_FW_FB01-096_Battle_SR_RE_dummy_s1.png?_='
};

const SET_BG: Record<string, string> = {
  'BT1': '/galacticbattle.png',
  'BT2': '/unionforce.jpg',
  'BT3': '/crossworlds.png',
  'BT4': '/colossalwarfare.png',
  'BT5': '/miraculousrevival.jpg',
  'BT6': '/destroyerkings.png',
  'BT7': '/assaultofthesaiyans.jpg',
  'BT8': '/maliciousmachinations.jpg',
  'BT9': '/universalonslaught.jpg',
  'BT10': '/riseoftheunisonwarrior.jpg',
  'BT11': '/vermilionbloodline.jpg',
  'BT12': '/viciousrejuvenation.jpg',
  'BT13': '/supremerivalry.jpg',
  'BT14': '/crossspirits.jpg',
  'BT15': '/saiyanshowdown.jpg',
  'BT16': '/realmofthegods.jpg',
  'BT17': '/ultimatesquad.jpg',
  'BT18': '/dawnofthezlegends.jpg',
  'BT19': '/fightersambition.webp',
  'BT20': '/powerabsorbed.jpg',
  'BT21': '/wildresurgence.jpg',
  'BT22': '/criticalblow.webp',
  'BT23': '/perfectcombination.jpg',
  'BT24': '/beyondgenerations.jpg',
  'BT25': '/legendofthedragonballs.jpg',
  'BT26': '/ultimateadvent.jpg',
  'BT27': '/historyofz.jpg',
  'BT28': '/prismaticclash.jpg',
  'BT29': '/fearsomerivals.webp',
  'BT30': '/threegloriousfighters.webp',
  'BT31': 'https://www.dbs-cardgame.com/images/top/mv_ultra-bout-series04.jpg?1',
  'BT32': 'https://www.dbs-cardgame.com/images/top/mv_ultra-bout-series05.jpg?1',
  'TB1': '/the_tournament_of_power.png',
  'TB2': '/worldmartialartstournament.png',
  'TB3': '/clashoffates.jpg',
  'EB1': '/battleevolutionbooster.webp',
  'DB1': '/dragonbrawl.jpg',
  'DB2': '/divinemultiverse.jpg',
  'DB3': '/giantforce.webp',
  'SD1': '/theawakening.jpg',
  'SD2': '/extremeevolution.png',
  'SD3': '/darkinvasion.jpg',
  'SD4': '/theguardianofnamekians.jpg',
  'SD5': '/crimsonsaiyan.jpg',
  'SD6': '/resurrectedfusion.jpg',
  'SD7': '/shenronsadvent.jpg',
  'SD8': '/risingbroly.jpg',
  'SD9': '/saiyanlegacy.png',
  'SD10': '/parasiticoverlord.png',
  'SD11': '/instinctsurpassed.jpg',
  'SD12': '/spiritofpotara.jpg',
  'SD13': '/clancolussion.jpg',
  'SD14': '/saiyanwonder.png',
  'SD15': '/prideofthesaiyans.png',
  'SD16': '/darknessreborn.png',
  'SD17': '/redrage.jpg',
  'SD18': '/bluefuture.jpg',
  'SD19': '/greenfusion.jpg',
  'SD20': '/yellowtransformation.png',
  'SD21': '/ultimateawakenedpower.jpg',
  'SD22': '/proudwarrior.jpg',
  'SD23': '/finalradiance.png',
  'XD1': '/universe6assailants.jpg',
  'XD2': '/android_duality.jpg',
  'XD3': '/ultimatelifeform.png',
  'COL01': 'https://static.dbscards.fr/cards/en/mc/image-trading-cards-dragon-ball-super-card-game-tcg-dbscards-en-mc-001-celebrations-high-rank-player.webp',
  'ENM': 'https://tcgplayer-cdn.tcgplayer.com/product/588329_in_800x800.jpg',
  'CS01': 'https://dragonball.center/files/module_dbc/objetos/86/v9p0116003.jpg',
  'CS02': 'https://dragonball.center/files/module_dbc/objetos/97/9yw5116005.jpg',
  'CS03': 'https://dragonball.center/files/module_dbc/objetos/40/htla122989.jpg',
  'TS01': 'https://dragonball.center/files/module_dbc/objetos/96/vmsh115962.png',
  'TS02': 'https://dragonball.center/files/module_dbc/objetos/105/c5al115980.png',
  'COL09': 'https://dragonball.center/files/module_dbc/objetos/86/v9p0116003.jpg',
  'COL10': 'https://dragonball.center/files/module_dbc/objetos/96/vmsh115962.png',
  'COL08': '/BT1-111_PR02.png',
  'COL03': 'https://static.dbscards.fr/cards/en/image-trading-cards-dragon-ball-super-card-game-tcg-dbscards-en-tk-01-shadow-token.webp',
  'FS01': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/31/0JYpHsOgXNKBIVZo/FS01.png',
  'FS02': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/31/7bAhAB1xTlIkACRO/FS02.png',
  'FS03': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/31/lDijgGD9sNgAJ526/FS03.png',
  'FS04': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/31/EWmY0UQexasYyBcu/FS04.png',
  'FS05': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/31/vk4KRkbLTeK67SY3/FS05.png',
  'FS06': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/31/MPNeBICdnlm3BYoQ/FS06.png',
  'FS07': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/31/uRZ7VwVGj1sUOphO/FS07.png',
  'FS08': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/02/05/O9dVggbjsfdOXlIq/FS08.png',
  'FS09': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/05/21/wozb8VBEY0R5e6PV/FS09.png',
  'FS10': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/05/21/6M1LHunLr3sp5zNe/FS10_en.png',
  'FS11': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/01/07/zbWLU6s5chJjCGWi/FS11.png',
  'FS12': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/01/07/8QtfKLrXGRlNkKvE/FS12_jp.png',
  'FS13': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/09/18/SA1wBMurvV6uVjGQ/FS13_en.png',
  'FS14': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/09/18/Tj5jL1Y4zubSjCnS/FS14_en.png',
  'FB01': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/31/jvH8MiiPf2XJ2dGV/FB01.png',
  'FB02': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/31/M7HClkTQ56OBGybA/FB02_en.png',
  'FB03': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/31/srq3Ydq35EDVEdoE/FB03_en.png',
  'FB04': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/31/mVfgBLYmhYbbJMER/FB04.png',
  'FB05': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/11/28/ZePngwMDfOSFUiWN/FB05.png',
  'FB06': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/02/03/kUojrv7IQ7GcUj53/FB06.png',
  'FB07': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/06/06/M3LgrWwQ7EgG87eg/FB07.png',
  'FB08': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/09/17/8lb43IDYb8Hxk7e0/FB08.png',
  'FB09': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/12/17/pMRcttD9S1974seK/FB09.webp',
  'SB01': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/05/02/nBCg0NGTfrlDxjTh/SB01.png',
  'SB02': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/07/15/juWqXLzujCKVtKRM/SB02.png',
  'ST01': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/04/16/wjNNKPFHb03XRs2y/ST01.png',
  'ST02': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/11/18/hfxUVBCMR68IfqOB/ST02.png',
  'FB10': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/03/06/JS4ULo0ymDGIxniT/FB10_en.png',
  'FB11': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/07/13/2673kgarRaFRw5Vt/FB11_en.png',
  'FB12': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/09/18/zKs7xaZyT9WHv4Wn/FB12_en.png',
  'PM01': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/11/19/VqCUMN4dxFjbIcp6/thumbnail_en.webp',
  'PM02': 'https://www.dbs-cardgame.com/fw/bccard/jp/news/2024/09/03/h5ChG0qML4QTah6S/FW_DB40th_PlayMat_dummy_s.png',
  'SL04': 'https://www.dbs-cardgame.com/fw/bccard/jp/news/2026/01/21/IeDlRDboddQ4vqy1/thumbnail.png',
  'SL-ILL': 'https://www.dbs-cardgame.com/fw/bccard/jp/news/2025/07/15/5tfav6uAZ6OTsLyL/thumbnail.png',
  'SL-ILL-SP': 'https://www.dbs-cardgame.com/fw/bccard/jp/news/2025/09/30/VpkKmgawLxxAM1sp/thumbnail.png',
  'SL01': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/31/xQfxsXaOgDB8va5d/sleeve.png',
  'SL-LTD03-BULMA': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/06/18/U5AFzLqhvaxCHh8a/thumbnail.png',
  'SL-LTD04-GOKU': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/06/18/NNeMLJVYa4xUyLus/thumbnail.png',
  'SL03': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/05/08/he4GN6a9tDlsY9G2/thumbnail.png',
  'SL02': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/03/0J6RzvOEaa68mXHb/sleeve02.png',
  'SL-LTD02-GOKU': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/07/25/UbHawtxNemzYvFZg/sleeves_limited02.png',
  'SL-LTD02-SHENRON': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/07/25/Khbw3O3Crkag45xW/sleeves_limited01.png',
  'CC-BARDOCK': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/07/09/EwzftqLxABcsbbzQ/set.png',
  'CC-BROLY': 'https://www.dbs-cardgame.com/fw/bccard/jp/news/2025/03/11/hdrXCKyfx6JN1Xey/FW_broly_dummy_s1.png?_=',
  'CC-VEGITO': 'https://www.dbs-cardgame.com/fw/bccard/jp/news/2025/01/10/lZ4yDQQaG7k7NVkx/FW_vegetto_cardcase_dummy_s1.png?_=',
  'CC-GOGETA': 'https://www.dbs-cardgame.com/fw/bccard/jp/news/2025/01/10/FQxr1BG8NVADGhcf/FW_gogeta_cardcase_dummy_s1.png?_=',
  'ACS02': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/07/09/Q95wCMSqaTSlZjKf/set.png',
  'ACS01': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/07/09/SO7IRc932UC2usKA/set.png',
  'FS01-01': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS01-01_f.webp',
  'FS01-01_b': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS01-01_b.webp',
  'FS02-01': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS02-01_f.webp',
  'FS02-01_b': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS02-01_b.webp',
  'FS03-01': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS03-01_f.webp',
  'FS03-01_b': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS03-01_b.webp',
  'FS04-01': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS04-01_f.webp',
  'FS04-01_b': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS04-01_b.webp',
  'FS05-01': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS05-01_f.webp',
  'FS05-01_b': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS05-01_b.webp',
  'FB02-119': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB02-119.webp',
  'FB04-012': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB04-012.webp',
  'FB06-036': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB06-036.webp',
  'FB06-062': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB06-062.webp',
  'FB06-097': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB06-097.webp',
  'FS01-01_P1': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS01-01_f_p1.webp',
  'FS01-01_P1_b': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS01-01_b_p1.webp',
  'FS02-01_P1': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS02-01_f_p1.webp',
  'FS02-01_P1_b': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS02-01_b_p1.webp',
  'FS03-01_P1': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS03-01_f_p1.webp',
  'FS03-01_P1_b': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS03-01_b_p1.webp',
  'FS04-01_P1': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS04-01_f_p1.webp',
  'FS04-01_P1_b': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS04-01_b_p1.webp',
  'FS05-01_P1': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS05-01_f_p1.webp',
  'FS05-01_P1_b': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS05-01_b_p1.webp',
  'FB02-119_P3': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB02-119_p3.webp?v1',
  'FB04-012_P3': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB04-012_p3.webp?v1',
  'FB06-036_P1': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB06-036_p1.webp?v1',
  'FB06-062_P1': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB06-062_p1.webp?v1',
  'FB06-097_P3': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB06-097_p3.webp?v1',
  'SEALED_SPECIAL_TOKEN_PACK': 'https://dragonball.center/files/module_dbc/objetos/49/rou4116849.jpg',
  'MASTERS_SEALED_SPECIAL_TOKEN_PACK': 'https://dragonball.center/files/module_dbc/objetos/49/rou4116849.jpg',
  'RE_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/09/29/cElfkJ4Rfp1L1qCI/EN_FW_FP-027_Battle_PR_TOP_dummy_s.png?_=',
  'MASTERS_TP_FOLDER': 'https://dragonball.center/files/module_dbc/objetos/63/xqsm15537.jpg',
  'MASTERS_TP01': 'https://dragonball.center/files/module_dbc/objetos/63/xqsm15537.jpg',
  'MASTERS_TP02': 'https://dragonball.center/files/module_dbc/objetos/63/lmaa15538.jpg',
  'MASTERS_TP03': 'https://dragonball.center/files/module_dbc/objetos/73/fjce15541.jpg',
  'MASTERS_TP04': 'https://dragonball.center/files/module_dbc/objetos/102/lgxn15544.jpg',
  'MASTERS_TP05': 'https://dragonball.center/files/module_dbc/objetos/119/clgd116267.jpg',
  'MASTERS_TP06': 'https://dragonball.center/files/module_dbc/objetos/71/mlxq36458.jpg', 
  'MASTERS_TP07': 'https://dragonball.center/files/module_dbc/objetos/96/cwxq36507.jpg', 
  'MASTERS_TP08': 'https://dragonball.center/files/module_dbc/objetos/121/r5r7116678.jpg', 
  'MASTERS_TP09': 'https://dragonball.center/files/module_dbc/objetos/93/col7116757.jpg', 
  'MASTERS_EX_TP': 'https://dragonball.center/files/module_dbc/objetos/117/rsb4116679.jpg',
  'MASTERS_CHAMPIONSHIP_FOLDER': 'https://dragonball.center/files/module_dbc/objetos/73/hsci15546.jpg',
  'MASTERS_CHAMPIONSHIP_2018': 'https://dragonball.center/files/module_dbc/objetos/73/hsci15546.jpg', 
  'MASTERS_CHAMPIONSHIP_2019': 'https://dragonball.center/files/module_dbc/objetos/123/cmtm36514.jpg',
  'MASTERS_EU_INVITATION_2019': 'https://dragonball.center/files/module_dbc/objetos/123/cmtm36514.jpg',
  'PM_CHAMPIONSHIP_2019': 'https://dragonball.center/files/module_dbc/objetos/123/cmtm36514.jpg',
  'MASTERS_CHAMPIONSHIP_2020_V1': 'https://dragonball.center/files/module_dbc/objetos/69/0sji116595.jpg',
  'MASTERS_CHAMPIONSHIP_2020_V2': 'https://dragonball.center/files/module_dbc/objetos/71/3d0y116596.jpg',
  'MASTERS_CHAMPIONSHIP_2021': 'https://dragonball.center/files/module_dbc/objetos/32/wqq7116457.jpg',
  'MASTERS_CHAMPIONSHIP_2021_VAULT': 'https://dragonball.center/files/module_dbc/objetos/32/wqq7116457.jpg',
  'MASTERS_CHAMPIONSHIP_2021_V1': 'https://dragonball.center/files/module_dbc/objetos/32/wqq7116457.jpg',
  'MASTERS_CHAMPIONSHIP_2021_V2': 'https://dragonball.center/files/module_dbc/objetos/116/rg89116458.jpg',
  'MASTERS_CHAMPIONSHIP_2021_V3': 'https://dragonball.center/files/module_dbc/objetos/8/oyzv116484.jpg',
  'MASTERS_CHAMPIONSHIP_2022_V1': 'https://dragonball.center/files/module_dbc/objetos/14/f312117084.jpg',
  'MASTERS_CHAMPIONSHIP_2022_V2': 'https://dragonball.center/files/module_dbc/objetos/142/eul5117163.jpg',
  'MASTERS_CHAMPIONSHIP_2022_V3': 'https://dragonball.center/files/module_dbc/objetos/40/tpp4123012.jpg',
  'MASTERS_TP_UW1': 'https://dragonball.center/files/module_dbc/objetos/81/4tui116879.jpg',
  'MASTERS_TP_UW2': 'https://dragonball.center/files/module_dbc/objetos/86/ejwv116880.jpg',
  'MASTERS_TP_UW3': 'https://dragonball.center/files/module_dbc/objetos/40/mapv116909.jpg',
  'MASTERS_TP_UW4': 'https://dragonball.center/files/module_dbc/objetos/93/gjq4116911.jpg',
  'MASTERS_TP_UW5': 'https://dragonball.center/files/module_dbc/objetos/118/jfwy116936.jpg',
  'MASTERS_TP_UW6': 'https://dragonball.center/files/module_dbc/objetos/6/mjyn116942.jpg',
  'MASTERS_TP_UW7': 'https://dragonball.center/files/module_dbc/objetos/6/cxhp116943.jpg',
  'MASTERS_TP_UW8': 'https://dragonball.center/files/module_dbc/objetos/62/zaoa116368.jpg',
  'MASTERS_ZENKAI_START_PACK': 'https://dragonball.center/files/module_dbc/objetos/64/fyjq123011.jpg',
  'MASTERS_ZENKAI_TP_V1': 'https://dragonball.center/files/module_dbc/objetos/135/7swi122950.jpg',
  'MASTERS_ZENKAI_SERIES_PACK_V1': 'https://dragonball.center/files/module_dbc/objetos/115/4k9o123018.jpg',
  'MASTERS_CHAMPIONSHIP_2022_CEL': 'https://dragonball.center/files/module_dbc/objetos/4/rs88123041.jpg',
  'MASTERS_CHAMPIONSHIP_2022_FP': 'https://dragonball.center/files/module_dbc/objetos/35/3xzi123077.jpg',
  'MASTERS_CHAMPIONSHIP_2022_ZS': 'https://dragonball.center/files/module_dbc/objetos/32/6zsr123078.jpg',
  'MASTERS_ZENKAI_TP_V2': 'https://dragonball.center/files/module_dbc/objetos/27/mkoc122952.jpg',
  'MASTERS_Z03_DASH_PACK': 'https://dragonball.center/files/module_dbc/objetos/137/mfrg123993.png',
  'MASTERS_ZENKAI_TP_V3': 'https://dragonball.center/files/module_dbc/objetos/47/kpcb122958.jpg',
  'EP11': 'https://dragonball.center/files/module_dbc/objetos/71/cu13129170.jpg',
  'MASTERS_ZENKAI_TP_V4': 'https://dragonball.center/files/module_dbc/objetos/103/g9q4128321.jpg',
  'EP12': 'https://dragonball.center/files/module_dbc/objetos/88/08o3129402.jpg',
  'MASTERS_ZENKAI_TP_V5': 'https://dragonball.center/files/module_dbc/objetos/143/mr5o131700.jpg',
  'EP13': 'https://dragonball.center/files/module_dbc/objetos/117/w5wq131818.jpg',
  'MASTERS_ZENKAI_TP_V6': 'https://dragonball.center/files/module_dbc/objetos/59/ygzo134694.jpg',
  'MASTERS_CHAMPIONSHIP_2023_CEL': 'https://dragonball.center/files/module_dbc/objetos/19/j293134624.jpg',
  'MASTERS_CHAMPIONSHIP_2023_ZENKAI': 'https://dragonball.center/files/module_dbc/objetos/69/wsqn134674.jpg',
  'MASTERS_ZENKAI_TP_V7': 'https://dragonball.center/files/module_dbc/objetos/24/ln8y139425.jpg',
  'MASTERS_DELUXE_PACK_2024_V1': 'https://dragonball.center/files/module_dbc/objetos/97/osye141870.jpg',
  'EP14': 'https://dragonball.center/files/module_dbc/objetos/33/xxn2141880.jpg',
  'MASTERS_ZENKAI_TP_V8': 'https://dragonball.center/files/module_dbc/objetos/32/vawf146000.jpg',
  'MASTERS_DELUXE_PACK_2024_V2': 'https://dragonball.center/files/module_dbc/objetos/85/d5rt144450.jpg',
  'EP15': 'https://dragonball.center/files/module_dbc/objetos/11/q8oy144466.jpg',
  'MASTERS_ZENKAI_TP_V9': 'https://dragonball.center/files/module_dbc/objetos/23/zrla147214.jpg',
  'MASTERS_CHAMPIONSHIP_2024_FINALS': 'https://dragonball.center/files/module_dbc/objetos/19/jk9s152920.jpg',
  'MASTERS_CHAMPIONSHIP_2024_ZENKAI': 'https://dragonball.center/files/module_dbc/objetos/74/g1ej152938.jpg',
  'MASTERS_ZENKAI_TP_V10': 'https://dragonball.center/files/module_dbc/objetos/91/mtb8153415.jpg',
  'MASTERS_DELUXE_PACK_2025_V1': 'https://dragonball.center/files/module_dbc/objetos/120/7pyd156261.jpg',
  'MASTERS_ZENKAI_TP_V11': 'https://dragonball.center/files/module_dbc/objetos/141/p1x7156276.jpg',
  'EP16': 'https://dragonball.center/files/module_dbc/objetos/135/n5pn156298.jpg',
  'MASTERS_ZENKAI_TP_V12': 'https://dragonball.center/files/module_dbc/objetos/49/up9w159574.jpg',
  'MASTERS_DELUXE_PACK_2025_V2': 'https://dragonball.center/files/module_dbc/objetos/143/yef6162047.jpg',
  'EP17': 'https://dragonball.center/files/module_dbc/objetos/143/i9mt162048.jpg',
  'MASTERS_ULTRA_BOUT_TP_V13': 'https://dragonball.center/files/module_dbc/objetos/15/uoxk163555.jpg',
  'MASTERS_ULTRA_BOUT_TP_V1': 'https://dragonball.center/files/module_dbc/objetos/103/b4pn168655.jpg',
  'MASTERS_DELUXE_PACK_2026_V1': 'https://dragonball.center/files/module_dbc/objetos/0/u0nt175101.jpg',
  'MASTERS_ULTRA_BOUT_TP_V2': 'https://dragonball.center/files/module_dbc/objetos/68/c17q173477.jpg',
  'EP18': 'https://dragonball.center/files/module_dbc/objetos/147/6p0d175120.jpg',
  'MASTERS_ULTRA_BOUT_TP_V3': 'https://dragonball.center/files/module_dbc/objetos/149/0rkf177061.jpg',
  'MASTERS_ULTRA_BOUT_TP_V4': 'https://www.dbs-cardgame.com/images/event/prizes/pack/img_tournament-ultra-bout_vol04.png?v1',
  'MASTERS_ULTRA_BOUT_OVERDRIVE_TP_2027_V1': 'https://www.dbs-cardgame.com/images/event/prizes/pack/img_tournament-ultra-bout-overdrive-2027_vol01.png?v1',
  'MASTERS_SEALED_TP_FOLDER': 'https://dragonball.center/files/module_dbc/objetos/63/xqsm15537.jpg',
  'MASTERS_SEALED_TP01': 'https://dragonball.center/files/module_dbc/objetos/63/xqsm15537.jpg',
  'MASTERS_SEALED_TP02': 'https://dragonball.center/files/module_dbc/objetos/63/lmaa15538.jpg',
  'MASTERS_SEALED_TP03': 'https://dragonball.center/files/module_dbc/objetos/73/fjce15541.jpg',
  'MASTERS_SEALED_TP04': 'https://dragonball.center/files/module_dbc/objetos/102/lgxn15544.jpg',
  'MASTERS_SEALED_TP05': 'https://dragonball.center/files/module_dbc/objetos/119/clgd116267.jpg',
  'MASTERS_SEALED_TP06': 'https://dragonball.center/files/module_dbc/objetos/71/mlxq36458.jpg', 
  'MASTERS_SEALED_TP07': 'https://dragonball.center/files/module_dbc/objetos/96/cwxq36507.jpg', 
  'MASTERS_SEALED_TP08': 'https://dragonball.center/files/module_dbc/objetos/121/r5r7116678.jpg', 
  'MASTERS_SEALED_TP09': 'https://dragonball.center/files/module_dbc/objetos/93/col7116757.jpg', 
  'MASTERS_SEALED_EX_TP': 'https://dragonball.center/files/module_dbc/objetos/117/rsb4116679.jpg',
  'MASTERS_SEALED_EP_FOLDER': 'https://dragonball.center/files/module_dbc/objetos/40/eald15548.jpg',
  'MASTERS_SEALED_EP01': 'https://dragonball.center/files/module_dbc/objetos/40/eald15548.jpg',
  'MASTERS_SEALED_EP02': 'https://dragonball.center/files/module_dbc/objetos/110/rk3z116268.jpg', 
  'MASTERS_SEALED_EP03': 'https://dragonball.center/files/module_dbc/objetos/99/vomp36551.jpg',
  'MASTERS_SEALED_EP04': 'https://dragonball.center/files/module_dbc/objetos/49/v7is116373.jpg',
  'MASTERS_SEALED_EP05': 'https://dragonball.center/files/module_dbc/objetos/82/20oy116345.jpg',
  'PB_FOLDER': 'https://dragonball.center/files/module_dbc/objetos/136/wrfd36478.jpg',
  'PB01': 'https://dragonball.center/files/module_dbc/objetos/136/wrfd36478.jpg',
  'MASTERS_PB01': 'https://dragonball.center/files/module_dbc/objetos/136/wrfd36478.jpg',
  'PB02': 'https://dragonball.center/files/module_dbc/objetos/131/ubym36506.jpg', 
  'PB03': 'https://dragonball.center/files/module_dbc/objetos/9/yhfy36526.jpg',
  'MASTERS_PB02': 'https://dragonball.center/files/module_dbc/objetos/131/ubym36506.jpg', 
  'MASTERS_PB03': 'https://dragonball.center/files/module_dbc/objetos/9/yhfy36526.jpg',
  'MASTERS_SEALED_PB_FOLDER': 'https://dragonball.center/files/module_dbc/objetos/136/wrfd36478.jpg',
  'MASTERS_SEALED_PB01': 'https://dragonball.center/files/module_dbc/objetos/136/wrfd36478.jpg',
  'MASTERS_SEALED_PB02': 'https://dragonball.center/files/module_dbc/objetos/131/ubym36506.jpg', 
  'MASTERS_SEALED_PB03': 'https://dragonball.center/files/module_dbc/objetos/9/yhfy36526.jpg',
  'MASTERS_SEALED_CHAMPIONSHIP_FOLDER': 'https://dragonball.center/files/module_dbc/objetos/73/hsci15546.jpg',
  'MASTERS_SEALED_CHAMPIONSHIP_2018': 'https://dragonball.center/files/module_dbc/objetos/73/hsci15546.jpg', 
  'MASTERS_SEALED_CHAMPIONSHIP_2019': 'https://dragonball.center/files/module_dbc/objetos/123/cmtm36514.jpg',
  'MASTERS_SEALED_CHAMPIONSHIP_2020_V1': 'https://dragonball.center/files/module_dbc/objetos/69/0sji116595.jpg',
  'MASTERS_SEALED_CHAMPIONSHIP_2020_V2': 'https://dragonball.center/files/module_dbc/objetos/71/3d0y116596.jpg',
  'MASTERS_SEALED_CHAMPIONSHIP_2021_V1': 'https://dragonball.center/files/module_dbc/objetos/32/wqq7116457.jpg',
  'MASTERS_SEALED_CHAMPIONSHIP_2021_V2': 'https://dragonball.center/files/module_dbc/objetos/116/rg89116458.jpg',
  'MASTERS_SEALED_CHAMPIONSHIP_2021_V3': 'https://dragonball.center/files/module_dbc/objetos/8/oyzv116484.jpg',
  'MASTERS_SEALED_CHAMPIONSHIP_2022_V1': 'https://dragonball.center/files/module_dbc/objetos/14/f312117084.jpg',
  'MASTERS_SEALED_CHAMPIONSHIP_2022_V2': 'https://dragonball.center/files/module_dbc/objetos/142/eul5117163.jpg',
  'MASTERS_SEALED_CHAMPIONSHIP_2022_V3': 'https://dragonball.center/files/module_dbc/objetos/40/tpp4123012.jpg',
  'MASTERS_SEALED_TP_UW1': 'https://dragonball.center/files/module_dbc/objetos/81/4tui116879.jpg',
  'MASTERS_SEALED_TP_UW2': 'https://dragonball.center/files/module_dbc/objetos/86/ejwv116880.jpg',
  'MASTERS_SEALED_TP_UW3': 'https://dragonball.center/files/module_dbc/objetos/40/mapv116909.jpg',
  'MASTERS_SEALED_TP_UW4': 'https://dragonball.center/files/module_dbc/objetos/93/gjq4116911.jpg',
  'MASTERS_SEALED_TP_UW5': 'https://dragonball.center/files/module_dbc/objetos/118/jfwy116936.jpg',
  'MASTERS_SEALED_TP_UW6': 'https://dragonball.center/files/module_dbc/objetos/6/mjyn116942.jpg',
  'MASTERS_SEALED_TP_UW7': 'https://dragonball.center/files/module_dbc/objetos/6/cxhp116943.jpg',
  'MASTERS_SEALED_TP_UW8': 'https://dragonball.center/files/module_dbc/objetos/62/zaoa116368.jpg',
  'MASTERS_SEALED_ZENKAI_START_PACK': 'https://dragonball.center/files/module_dbc/objetos/64/fyjq123011.jpg',
  'MASTERS_SEALED_ZENKAI_TP_V1': 'https://dragonball.center/files/module_dbc/objetos/135/7swi122950.jpg',
  'MASTERS_SEALED_ZENKAI_SERIES_PACK_V1': 'https://dragonball.center/files/module_dbc/objetos/115/4k9o123018.jpg',
  'MASTERS_SEALED_CHAMPIONSHIP_2022_CEL': 'https://dragonball.center/files/module_dbc/objetos/4/rs88123041.jpg',
  'MASTERS_SEALED_CHAMPIONSHIP_2022_FP': 'https://dragonball.center/files/module_dbc/objetos/35/3xzi123077.jpg',
  'MASTERS_SEALED_CHAMPIONSHIP_2022_ZS': 'https://dragonball.center/files/module_dbc/objetos/32/6zsr123078.jpg',
  'MASTERS_SEALED_ZENKAI_TP_V2': 'https://dragonball.center/files/module_dbc/objetos/27/mkoc122952.jpg',
  'MASTERS_SEALED_Z03_DASH_PACK': 'https://dragonball.center/files/module_dbc/objetos/137/mfrg123993.png',
  'MASTERS_SEALED_ZENKAI_TP_V3': 'https://dragonball.center/files/module_dbc/objetos/47/kpcb122958.jpg',
  'MASTERS_SEALED_EP11': 'https://dragonball.center/files/module_dbc/objetos/71/cu13129170.jpg',
  'MASTERS_SEALED_ZENKAI_TP_V4': 'https://dragonball.center/files/module_dbc/objetos/103/g9q4128321.jpg',
  'MASTERS_SEALED_EP12': 'https://dragonball.center/files/module_dbc/objetos/88/08o3129402.jpg',
  'MASTERS_SEALED_ZENKAI_TP_V5': 'https://dragonball.center/files/module_dbc/objetos/143/mr5o131700.jpg',
  'MASTERS_SEALED_EP13': 'https://dragonball.center/files/module_dbc/objetos/117/w5wq131818.jpg',
  'MASTERS_SEALED_ZENKAI_TP_V6': 'https://dragonball.center/files/module_dbc/objetos/59/ygzo134694.jpg',
  'MASTERS_SEALED_CHAMPIONSHIP_2023_CEL': 'https://dragonball.center/files/module_dbc/objetos/19/j293134624.jpg',
  'MASTERS_SEALED_CHAMPIONSHIP_2023_ZENKAI': 'https://dragonball.center/files/module_dbc/objetos/69/wsqn134674.jpg',
  'MASTERS_SEALED_ZENKAI_TP_V7': 'https://dragonball.center/files/module_dbc/objetos/24/ln8y139425.jpg',
  'MASTERS_SEALED_DELUXE_PACK_2024_V1': 'https://dragonball.center/files/module_dbc/objetos/97/osye141870.jpg',
  'MASTERS_SEALED_EP14': 'https://dragonball.center/files/module_dbc/objetos/33/xxn2141880.jpg',
  'MASTERS_SEALED_ZENKAI_TP_V8': 'https://dragonball.center/files/module_dbc/objetos/32/vawf146000.jpg',
  'MASTERS_SEALED_DELUXE_PACK_2024_V2': 'https://dragonball.center/files/module_dbc/objetos/85/d5rt144450.jpg',
  'MASTERS_SEALED_EP15': 'https://dragonball.center/files/module_dbc/objetos/11/q8oy144466.jpg',
  'MASTERS_SEALED_ZENKAI_TP_V9': 'https://dragonball.center/files/module_dbc/objetos/23/zrla147214.jpg',
  'MASTERS_SEALED_CHAMPIONSHIP_2024_FINALS': 'https://dragonball.center/files/module_dbc/objetos/19/jk9s152920.jpg',
  'MASTERS_SEALED_CHAMPIONSHIP_2024_ZENKAI': 'https://dragonball.center/files/module_dbc/objetos/74/g1ej152938.jpg',
  'MASTERS_SEALED_ZENKAI_TP_V10': 'https://dragonball.center/files/module_dbc/objetos/91/mtb8153415.jpg',
  'MASTERS_SEALED_DELUXE_PACK_2025_V1': 'https://dragonball.center/files/module_dbc/objetos/120/7pyd156261.jpg',
  'MASTERS_SEALED_ZENKAI_TP_V11': 'https://dragonball.center/files/module_dbc/objetos/141/p1x7156276.jpg',
  'MASTERS_SEALED_EP16': 'https://dragonball.center/files/module_dbc/objetos/135/n5pn156298.jpg',
  'MASTERS_SEALED_ZENKAI_TP_V12': 'https://dragonball.center/files/module_dbc/objetos/49/up9w159574.jpg',
  'MASTERS_SEALED_DELUXE_PACK_2025_V2': 'https://dragonball.center/files/module_dbc/objetos/143/yef6162047.jpg',
  'MASTERS_SEALED_EP17': 'https://dragonball.center/files/module_dbc/objetos/143/i9mt162048.jpg',
  'MASTERS_SEALED_ULTRA_BOUT_TP_V13': 'https://dragonball.center/files/module_dbc/objetos/15/uoxk163555.jpg',
  'MASTERS_SEALED_ULTRA_BOUT_TP_V1': 'https://dragonball.center/files/module_dbc/objetos/103/b4pn168655.jpg',
  'MASTERS_SEALED_DELUXE_PACK_2026_V1': 'https://dragonball.center/files/module_dbc/objetos/0/u0nt175101.jpg', 
  'MASTERS_SEALED_DELUXE_PACK_2026_V2': 'https://dragonball.center/files/module_dbc/objetos/0/u0nt175101.jpg',

  'MASTERS_SEALED_ULTRA_BOUT_TP_V2': 'https://dragonball.center/files/module_dbc/objetos/68/c17q173477.jpg',
  'MASTERS_SEALED_EP18': 'https://dragonball.center/files/module_dbc/objetos/147/6p0d175120.jpg',
  'MASTERS_SEALED_ULTRA_BOUT_TP_V3': 'https://dragonball.center/files/module_dbc/objetos/149/0rkf177061.jpg',
  'MASTERS_SEALED_ULTRA_BOUT_TP_V4': 'https://www.dbs-cardgame.com/images/event/prizes/pack/img_tournament-ultra-bout_vol04.png?v1',
  'MASTERS_SEALED_ULTRA_BOUT_OVERDRIVE_TP_2027_V1': 'https://www.dbs-cardgame.com/images/event/prizes/pack/img_tournament-ultra-bout-overdrive-2027_vol01.png?v1',
  'MASTERS_SEALED_EP06': 'https://dragonball.center/files/module_dbc/objetos/7/pdlh116356.jpg',
  'MASTERS_SEALED_EP07': 'https://dragonball.center/files/module_dbc/objetos/121/2m0b116459.jpg',
  'MASTERS_SEALED_EP08': 'https://dragonball.center/files/module_dbc/objetos/51/ga20116470.jpg',
  'MASTERS_SEALED_EP09': 'https://dragonball.center/files/module_dbc/objetos/119/29k5116802.jpg',
  'MASTERS_SEALED_EP10': 'https://dragonball.center/files/module_dbc/objetos/85/rcnf116813.jpg',
  'TP01_FOLDER': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS01-06_p2.webp?v1',
  'TP01_NORMAL_VIEW': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS01-06_p1.webp?v1',
  'TP01_WINNER_VIEW': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS01-06_p2.webp?v1',
  'TP02_FOLDER': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB02-077_p2.webp?v1',
  'TP02_NORMAL_VIEW': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB02-077_p1.webp?v1',
  'TP02_WINNER_VIEW': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB02-077_p2.webp?v1',
  'FB03-011_BCGF': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/07/02/A3VziO6hMr6kTH4t/%E3%80%90FB03-011%E3%80%91Son%20Goku.png?_=',
  'FB02-007_UB_V2_T8': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/07/21/JYhlFKokuS4Q89Kc/EN_FW_FB02-007_Battle_R_RE_dummy_s1.png?_=',
  'FB02-061_UB_V2_W': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/07/21/CXb3Zfj5xVmvlkeq/EN_FW_FB02-061_Battle_SR_RE_dummy_s1.png?_=',
  'TP03_FOLDER': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB03-061_p2.webp?v1',
  'TP03_NORMAL_VIEW': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB03-061_p1.webp?v1',
  'TP03_WINNER_VIEW': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB03-061_p2.webp?v1',
  'TP04_FOLDER': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB03-024_p2.webp?v1',
  'TP04_NORMAL_VIEW': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB03-024_p1.webp?v1',
  'TP04_WINNER_VIEW': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB03-024_p2.webp?v1',
  'TP05_FOLDER': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB04-046_p2.webp?v1',
  'TP05_NORMAL_VIEW': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB04-046_p1.webp?v1',
  'TP05_WINNER_VIEW': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB04-046_p2.webp?v1',
  'TP06_FOLDER': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB05-086_p2.webp?v1',
  'TP06_NORMAL_VIEW': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB05-086_p1.webp?v1',
  'TP06_WINNER_VIEW': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB05-086_p2.webp?v1',
  'UB25-1_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/12/26/ZqGXkFNX0GIzEIN5/EN_FW_FB03-121_UB_WINNER_dummy_s.png?_=',
  'UB25-2_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/04/10/ejld3cbA4wCft2YK/EN_FW_FB05-030_Battle_SR_PARA_RE_dummy_s1_R.png?_=',
  '1ST_ANNIV_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/12/26/WXPyXZacJEuCphta/EN_FW_FB05-053_Battle_RE_dummy_s.png?_=',
  '40TH_ANNIV_FOLDER_MAIN': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/06/27/2ea50zIaAVQXj7oh/%E3%80%90WINNER%E3%80%91EN_FW_SB01-057_Battle_SR_dummy_s.png?_=',
  '40TH_ANNIV_VOL1_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/06/27/2ea50zIaAVQXj7oh/%E3%80%90WINNER%E3%80%91EN_FW_SB01-057_Battle_SR_dummy_s.png?_=',
  '40TH_ANNIV_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/06/27/2ea50zIaAVQXj7oh/%E3%80%90WINNER%E3%80%91EN_FW_SB01-057_Battle_SR_dummy_s.png?_=',
  'LP01_FOLDER': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/SB01-053_p2.webp?v1',
  'RE_SB01_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/06/12/nG0BNZXtCeMjhmhN/EN_FW_FP-049_Battle_PR_TOP_dummy_s.png?_=',
  
  'AS2025': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/06/06/EdgUH3ACmi7DqQsH/EN_FW_FS03-16_Extra_C_PARA_dummy.webp',
  'CP01_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/04/26/bbppxPiBXGySaAx4/ChampionshipPack_01_dummy.png?_=',
  'CP01_NORMAL_VIEW': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/04/26/bbppxPiBXGySaAx4/ChampionshipPack_01_dummy.png?_=',
  'CP01_ALT_VIEW': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/04/26/bbppxPiBXGySaAx4/ChampionshipPack_01_dummy.png?_=',
  'CP02_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/08/29/Q9gEnVAJPuDW6Oe8/ChampionshipPack_02-dummy.png?_=',
  'CP02_NORMAL_VIEW': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/08/29/Q9gEnVAJPuDW6Oe8/ChampionshipPack_02-dummy.png?_=',
  'CP02_ALT_VIEW': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/08/29/Q9gEnVAJPuDW6Oe8/ChampionshipPack_02-dummy.png?_=',
  'CP03_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/11/x1JlIbQCaRDVlTYE/ChampionshipPack_03_dummy.png?_=',
  'CP03_NORMAL_VIEW': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/11/x1JlIbQCaRDVlTYE/ChampionshipPack_03_dummy.png?_=',
  'CP03_ALT_VIEW': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/11/QkXmqcQ9e1m9izLV/ChampionshipPack_03_FINALIST_dummy.png?_=',
  'SP01_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/11/3Be5453plg5PYCUV/SelectionPack_01_dummy.png?_=',
  'SP01_NORMAL_VIEW': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/11/3Be5453plg5PYCUV/SelectionPack_01_dummy.png?_=',
  'SP01_ALT_VIEW': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/11/c7luXuU0RJh2VOID/SelectionPack_01_FINALIST_dummy.png?_=',
  'PM-CH-FINALS24': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/10/11/jkPK5Db2R8Mc3OeJ/FW_FINALS_PlayMat_dummy_s.png?_=',
  'PM-CH-GF24': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/11/01/O12MLkTmtVACXaht/FW_GRANDFINALS_PlayMat_dummy_s1.png?_=',
  'PLAYMATS_MASTERS_FOLDER': 'https://dragonball.center/files/module_dbc/objetos/10/3cxf116262.jpg',
  'ANIMENEXT_2019': 'https://dragonball.center/files/module_dbc/objetos/10/3cxf116262.jpg',
  'PM-AN2019-01': 'https://dragonball.center/files/module_dbc/objetos/10/3cxf116262.jpg',
  'PM-AN2019-02': 'https://dragonball.center/files/module_dbc/objetos/42/l5j3116263.jpg',
  'PM-AN2019-03': 'https://dragonball.center/files/module_dbc/objetos/53/1dw2116264.jpg',
  'PM-AN2019-04': 'https://dragonball.center/files/module_dbc/objetos/112/h8es116265.jpg',
  'PM-AN2019-05': 'https://dragonball.center/files/module_dbc/objetos/21/sev0116266.jpg',
  'TR_FINALS_24': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB01-129_p2.webp?v1',
  'TR_GRAND_FINALS_24': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/11/01/0X8hYNPOO9yEn5XD/EN_FW_FP-034_Battle_GF_trophy_1st_dummy%EF%BC%88%E3%83%86%E3%82%AD%E3%82%B9%E3%83%88%E7%84%A1%E3%81%97%EF%BC%89.png?_=',
  'SL-CH-W1': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/04/24/9kIScwUijTQ7mUsA/FW_CHAMPIONSHIP_sleeve_wave1_dummy.png?_=',
  'SL-CH-W2': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/08/29/Ju7bjBR2JTAyejO0/FW_CHAMPIONSHIP_sleeve_wave1_dummy_s.png?_=',
  'PM-CH-W1': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/04/24/bpzkY5QiMzlJVRCN/FW_CHAMPIONSHIP_dummy.png?_=',
  'PM-CH-W2': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/08/29/GPPbDeDEuZOTChL8/FW_CHAMPIONSHIP_595%C3%97340mm_dummy_S.png?_=',
  'CP_W1': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/04/24/uO3dSaidPNSES1DP/EN_FW_FB02-133_Battle_SR_RE_dummy.png?_=',
  'CP_W2': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/08/21/mvAKAMuUD6gcnjXv/EN_FW_FB03-064_Battle_SR_RE_dummy_sample.png?_=',
  'ACC25_W1': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/01/29/MKimgAngwNNNmDeH/FW_Championship25_sleeve_dummy_s1.png?_=',
  'CH25_W1_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/01/29/ReK59w0AjEdDCeKK/EN_FW_FB04-094_Battle_SR_PARA_RE_dummy_s1.png?_=',
  'LP25_01_NORMAL': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/01/29/wIqwg5O1ttSHGi1J/EN_FW_FB02-029_Battle_UC-PARA_dummy_s1.png?_=',
  'LP25_01_WINNER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/01/29/BmdGg9pOLCAJcnlw/EN_FW_FB02-029_Battle_UC-PARA_RARE_dummy_s1.png?_=',
  'CP25_W1_TOP': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/01/29/1ZgkrMHur99gwJrA/EN_FW_FB04-130_Battle_SCR_PARA_RE_dummy_s1.png?_=',
  'SL-CH25-W1': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/01/29/MKimgAngwNNNmDeH/FW_Championship25_sleeve_dummy_s1.png?_=',
  'PM-CH25-W1': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/01/29/1PB3zAVz9yRiuEEd/FW_Championship_W_PlayMat_dummy_s5.png?_=',
  'CP25_W2_TOP': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/06/13/BrVypixviIelgtzW/EN_FW_SB01-012_Battle_SR_PARA_dummy_s_R.png?_=',
  'CH25_W2_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/06/13/BrVypixviIelgtzW/EN_FW_SB01-012_Battle_SR_PARA_dummy_s_R.png?_=',
  'CH25_FINALS_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/09/30/EBjkoxmAdji5mbVZ/EN_FW_FB04-129_Battle_SCR_PARA_dummy_s.webp',
  'CH25_GFINALS_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/jp/news/2025/10/29/J9CjHAWSpJBWeV1H/EN_FW_FB07-122_Battle_TOP3_trophy_Champion_dummy.webp',
  'LP25_02_NORMAL': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/06/13/jCh2vV8bWW3NIAqF/EN_FW_FB03-123_Battle_UC_dummy_s1_R.png?_=',
  'LP25_02_WINNER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/06/13/qjj1DNT0Hr8vfl8H/EN_FW_FB03-123_Battle_UC_PARA_dummy_s1_R.png?_=',
  'ACC25_W2': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/06/13/SmQAsUNhl27cE9Ik/FW_Championship_wave2_sleeve_dummy_s_R.png?_=',
  'SL-CH25-W2': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/06/13/SmQAsUNhl27cE9Ik/FW_Championship_wave2_sleeve_dummy_s_R.png?_=',
  'PM-CH25-W2': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/06/13/o3Z7Cw0z0lJ2nu3f/FW_Championship_wave2_PlayMat_dummy_s1.png?_=',
  'UB_2024_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/05/15/ymjpMgIsvOoUsSOS/EN_FW_FB01-096_Battle_SR_RE_dummy_s1.png?_=',
  'UB_2025_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/12/26/PfUcUruECPvQtknB/EN_FW_FS01-08_UB_WINNER_dummy_s.png?_=',
  'UB_2026_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2025/12/08/EkTQphCDKtCXGaxM/FB07-035_p2.webp',
  'UB_2027_FOLDER': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS13-13_p2.webp',
  // Fusion World 2026-2027 Store Events, Release Events, Championship 26-27 & Collectibles
  'FP_RELEASE_FB11': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/08/31/TEfSBCt37Ok84eXj/en_refb11.jpg',
  'FP_RELEASE_FB12': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/11/04/F0JJrKtwYg6W5QC1/page_img.jpg',
  'FP_RELEASE_ST02': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/12/18/m2bUR1GqOnok8u2p/banner_ST02%E7%99%BA%E5%A3%B2%E8%A8%98%E5%BF%B5%E3%82%A4%E3%83%99%E3%83%B3%E3%83%88_en.jpg',
  'FP_RELEASE_FS13_14': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/12/04/vkw8XItxx5W5yEav/banner_Bring%20Your%20Friend%20Campaign_en.jpg',
  'TP12_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/08/31/r4cfU2tfKkxx6IyR/TournamentPack_12_dummy.webp',
  'TP12_NORMAL_VIEW': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/08/31/r4cfU2tfKkxx6IyR/TournamentPack_12_dummy.webp',
  'TP13_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/11/25/Aj2IyZci1tkPPZ3r/TournamentPack_13_dummy.png?_=',
  'TP13_NORMAL_VIEW': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/11/25/Aj2IyZci1tkPPZ3r/TournamentPack_13_dummy.png?_=',
  'UB26-4': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/09/30/Zhk2STwq0FKfhyze/%E3%80%90TOP%E3%80%91EN_FW_FS11-14_Battle_SR_PARA_dummy_s.webp',
  'UB27-1': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FS13-13_p2.webp',
  'BCG_FEST_25': 'https://www.dbs-cardgame.com/images/event/exhibition-event/bcg-fest25-26/img_mv.jpg?v2',
  'BCG_FEST_26': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/08/04/1CcLp1k2Ke0uVAKl/MV_en.jpg',
  'FP_GENCON_2024': 'https://dragonball.center/files/module_dbc/objetos/76/atx5148884.jpg',
  'FP_SPARKING_ZERO': 'https://www.dbs-cardgame.com/fw/images/cards/card/en/FB01-066_p2.webp?v1',
  'MASTERS_CHAMPIONSHIP_2020_PRIZES': 'https://dragonball.center/files/module_dbc/objetos/100/naey116864.jpg',
  'MASTERS_CHAMPIONSHIP_2022_PRIZES': 'https://www.dbs-cardgame.com/images/cardlist/cardimg/BT18-003_PR.png',
  'MASTERS_CHAMPIONSHIP_2023_PRIZES': 'https://www.dbs-cardgame.com/images/cardlist/cardimg/P-372_PR.png',
  'MASTERS_CHAMPIONSHIP_2024_PRIZES': 'https://www.dbs-cardgame.com/images/cardlist/cardimg/BT26-060_PR02_b.png',
  'MASTERS_CHAMPIONSHIP_2025_PRIZES': 'https://www.dbs-cardgame.com/images/cardlist/cardimg/BT25-098_PR02_b.png',
  'MASTERS_CHAMPIONSHIP_2026_PRIZES': 'https://www.dbs-cardgame.com/images/cardlist/cardimg/BT31-001_PR02_b.png',
  'MASTERS_WORLD_CHAMPIONSHIP_2026': '/assets/cards/masters_2026/BT9-136_WC26_1ST.webp',
  'MASTERS_CHAMPIONSHIP_2026_FINALS': '/assets/cards/masters_2026/SEALED_CHAMPIONSHIP_2026_FINALS.webp',
  'MASTERS_CHAMPIONSHIP_2026_EM': '/assets/cards/masters_2026/CH26-EM01.webp',
  'JP19': '/assets/cards/masters_2026/SEALED_JUDGE_PACK_2026_W2.webp',
  'MASTERS_SEALED_CHAMPIONSHIP_2026_FINALS': '/assets/cards/masters_2026/SEALED_CHAMPIONSHIP_2026_FINALS.webp',
  'MASTERS_SEALED_CHAMPIONSHIP_2026_EM': '/assets/cards/masters_2026/SEALED_CHAMPIONSHIP_2026_EM.webp',
  'MASTERS_SEALED_JP_FOLDER': '/assets/cards/masters_2026/SEALED_JUDGE_PACK_2026_W2.webp',
  'MASTERS_SEALED_JUDGE_PACK_2026_W2': '/assets/cards/masters_2026/SEALED_JUDGE_PACK_2026_W2.webp',
  'MASTERS_RELEASE_TOURNAMENT_WINNERS': 'https://www.dbs-cardgame.com/images/cardlist/cardimg/BT3-005_PR.png',
  'MASTERS_GIFT_COLLECTION_2022': 'https://www.dbs-cardgame.com/images/cardlist/cardimg/BT14-029_PR02.png',
  'MASTERS_FEST_CONV_FOLDER': 'https://www.dbs-cardgame.com/images/event/exhibition-event/bcg-fest24-25/img_mv.png',
  'MASTERS_OFFICIAL_GUIDE_PROMOS': 'https://tcgplayer-cdn.tcgplayer.com/product/565284_in_1000x1000.jpg',
  'MASTERS_DBSCG_FEST_22_FOLDER': 'https://dragonball.center/files/module_dbc/objetos/0/b36r116983.jpg',
  'MASTERS_DBSCG_FEST_22_SCR': 'https://dragonball.center/files/module_dbc/objetos/0/b36r116983.jpg',
  'MASTERS_DBSCG_FEST_22_SET': 'https://dragonball.center/files/module_dbc/objetos/1/pecu116954.jpg',
  'MASTERS_DBSCG_FEST_22_UNISON': 'https://dragonball.center/files/module_dbc/objetos/80/xumi116965.jpg',
  'MASTERS_DBSCG_FEST_22_VAULT': 'https://dragonball.center/files/module_dbc/objetos/22/f5jg116973.jpg',
  'MASTERS_GENCON_2019': 'https://tcgplayer-cdn.tcgplayer.com/product/215331_in_1000x1000.jpg',
  'CH2026_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/05/13/G00ajxr82ivVA1hf/banner_CS26-27_en.jpg',
  'CH26_W2_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/05/13/NlhbTYfEeqJJYPlM/banner_CS26-27_wave2_en.jpg',
  'LP26_W2_VIEW': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/07/08/sOhU7bz0EoNAl7HK/LimitedPack_26_27wave2_EN_dummy.webp',
  'CH26_W2_TOP_VIEW': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/08/07/KyEBRlAQPbQqLf40/EN_FW_FB10-121_Battle_SCR_dummy_s.webp',
  'CH26_W2_ACC_VIEW': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/08/07/OZ2tPBQKSKESXkne/Playmat.webp',
  'CH26_FINALS_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/08/05/xVvZtgZ5fY7KAKwR/EN_banner_CS26-27_FINALS.jpg',
  'CH26_FINALS_TOP': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/09/25/ZGIE19Y5nvFObJiU/TOP32_EN_FW_FB09-122_Battle_SCR_PARA_dummy.webp',
  'CH26_FINALS_TROPHY': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/09/25/Qf3QnhjIOw4R8OQZ/EN_FW_FB09-121_Battle_TOP3_trophy_Champion_dummy.webp',
  'CH26_FINALS_ACC': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/09/25/0aBszZ14uytZnvmr/TOP16%E3%83%97%E3%83%AC%E3%82%A4%E3%83%9E%E3%83%83%E3%83%88_FW_26_27_FinalsTop16_PlayMat_dummy.png?_=',
  'CH26_GFINALS_FOLDER': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/08/05/TziyYCE9RxqAWJpP/EN_banner_CS26-27_GRAND_FINALS.jpg',
  'CH26_GFINALS_TROPHY': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/11/26/B9r1zIFRQpvrJULe/EN_FW_FB11-121_Battle_TOP3_trophy_Champion_dummy_s.webp',
  'CH26_GFINALS_ACC': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/11/26/1Ij9T3rwmWrzW1Jp/FW_26_27_GrandFinals_PlayMat_dummy_s.webp',
  'JEM01': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/07/08/Kx70zwEmHa7ssEpG/EN_FW_E-161_Energy_dummy_s.webp',
  'PCC03': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/08/10/Ab4w9RRChlbXUBMh/thumbnail.png',
  'PM03': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/08/10/aqGr35zm2fAjpIq8/thumbnail.png',
  'PM-CH26-W1': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/03/10/ibHFtL8X0sH6OEs4/FW_Championship26_27_PlayMat_dummy_s_R.jpg?_=',
  'PM-CH26-W2': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/08/07/OZ2tPBQKSKESXkne/Playmat.webp',
  'PM-CH-FINALS26': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/09/25/0aBszZ14uytZnvmr/TOP16%E3%83%97%E3%83%AC%E3%82%A4%E3%83%9E%E3%83%83%E3%83%88_FW_26_27_FinalsTop16_PlayMat_dummy.png?_=',
  'PM-CH-GF26': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/11/26/1Ij9T3rwmWrzW1Jp/FW_26_27_GrandFinals_PlayMat_dummy_s.webp',
  'PM-CH-GF26-DIG': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/11/26/bcHb0LOn4JpvZabM/FW_26_27_GrandFinals_PlayMat_digital_dummy_s.webp',
  'PM-JUDGE-2026': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/09/25/RE8ciaYeKk0Bms7c/FW_Judge_PlayMat_2026_dummy.png?_=',
  'SL-LTD05-BROLY': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/08/10/iEshCXr3GKlrwVv6/thumbnail.png',
  'SL-LTD06-VEGETA': 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/08/10/ZehJMmjAhLrc3A4K/thumbnail.png'
};

const SET_BG_POS: Record<string, string> = {
  'MASTERS_TP_FOLDER': 'bg-[50%_25%]',
  'MASTERS_TP01': 'bg-[50%_25%]',
  'MASTERS_TP02': 'bg-[50%_25%]',
  'MASTERS_TP03': 'bg-[50%_25%]',
  'MASTERS_TP04': 'bg-[50%_25%]',
  'MASTERS_TP05': 'bg-[50%_25%]',
  'MASTERS_TP06': 'bg-[50%_25%]', 
  'MASTERS_TP07': 'bg-[50%_25%]', 
  'MASTERS_TP08': 'bg-[50%_25%]', 
  'MASTERS_TP09': 'bg-[50%_25%]', 
  'MASTERS_EX_TP': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_FOLDER': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2018': 'bg-[50%_25%]', 
  'MASTERS_CHAMPIONSHIP_2019': 'bg-[50%_25%]',
  'PM_CHAMPIONSHIP_2019': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2020_V1': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2020_V2': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2021': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2021_VAULT': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2021_V1': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2021_V2': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2021_V3': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2022_V1': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2022_V2': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2022_V3': 'bg-[50%_25%]',
  'MASTERS_TP_UW1': 'bg-[50%_25%]',
  'MASTERS_TP_UW2': 'bg-[50%_25%]',
  'MASTERS_TP_UW3': 'bg-[50%_25%]',
  'MASTERS_TP_UW4': 'bg-[50%_25%]',
  'MASTERS_TP_UW5': 'bg-[50%_25%]',
  'MASTERS_TP_UW6': 'bg-[50%_25%]',
  'MASTERS_TP_UW7': 'bg-[50%_25%]',
  'MASTERS_TP_UW8': 'bg-[50%_25%]',
  'MASTERS_ZENKAI_START_PACK': 'bg-[50%_25%]',
  'MASTERS_ZENKAI_TP_V1': 'bg-[50%_25%]',
  'MASTERS_ZENKAI_SERIES_PACK_V1': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2022_CEL': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2022_FP': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2022_ZS': 'bg-[50%_25%]',
  'MASTERS_ZENKAI_TP_V2': 'bg-[50%_25%]',
  'MASTERS_Z03_DASH_PACK': 'bg-[50%_25%]',
  'MASTERS_ZENKAI_TP_V3': 'bg-[50%_25%]',
  'EP11': 'bg-[50%_25%]',
  'MASTERS_ZENKAI_TP_V4': 'bg-[50%_25%]',
  'EP12': 'bg-[50%_25%]',
  'MASTERS_ZENKAI_TP_V5': 'bg-[50%_25%]',
  'EP13': 'bg-[50%_25%]',
  'MASTERS_ZENKAI_TP_V6': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2023_CEL': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2023_ZENKAI': 'bg-[50%_25%]',
  'MASTERS_ZENKAI_TP_V7': 'bg-[50%_25%]',
  'MASTERS_DELUXE_PACK_2024_V1': 'bg-[50%_25%]',
  'EP14': 'bg-[50%_25%]',
  'MASTERS_ZENKAI_TP_V8': 'bg-[50%_25%]',
  'MASTERS_DELUXE_PACK_2024_V2': 'bg-[50%_25%]',
  'EP15': 'bg-[50%_25%]',
  'MASTERS_ZENKAI_TP_V9': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2024_FINALS': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2024_ZENKAI': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_PACS_2026_V2': 'bg-[50%_25%]',
  'MASTERS_CHAMPIONSHIP_2020_PRIZES': 'bg-[50%_20%]',
  'MASTERS_CHAMPIONSHIP_2022_PRIZES': 'bg-[50%_20%]',
  'MASTERS_CHAMPIONSHIP_2023_PRIZES': 'bg-[50%_20%]',
  'MASTERS_CHAMPIONSHIP_2024_PRIZES': 'bg-[50%_20%]',
  'MASTERS_CHAMPIONSHIP_2025_PRIZES': 'bg-[50%_20%]',
  'MASTERS_CHAMPIONSHIP_2026_PRIZES': 'bg-[50%_20%]',
  'MASTERS_WORLD_CHAMPIONSHIP_2026': 'bg-[50%_20%]',
  'MASTERS_CHAMPIONSHIP_2026_FINALS': 'bg-[50%_20%]',
  'MASTERS_CHAMPIONSHIP_2026_EM': 'bg-[50%_20%]',
  'JP19': 'bg-[50%_20%]',
  'MASTERS_RELEASE_TOURNAMENT_WINNERS': 'bg-[50%_20%]',
  'MASTERS_GIFT_COLLECTION_2022': 'bg-[50%_20%]',
  'FP_SPARKING_ZERO': 'bg-[50%_20%]',
  'MASTERS_FEST_CONV_FOLDER': 'bg-[50%_20%]',
  'MASTERS_OFFICIAL_GUIDE_PROMOS': 'bg-[50%_20%]',
  'MASTERS_DBSCG_FEST_22_FOLDER': 'bg-[50%_20%]',
  'MASTERS_DBSCG_FEST_22_SCR': 'bg-[50%_20%]',
  'MASTERS_DBSCG_FEST_22_SET': 'bg-[50%_20%]',
  'MASTERS_DBSCG_FEST_22_UNISON': 'bg-[50%_20%]',
  'MASTERS_DBSCG_FEST_22_VAULT': 'bg-[50%_20%]',
  'MASTERS_GENCON_2019': 'bg-[50%_20%]',
  'FP_GENCON_2024': 'bg-[50%_20%]',
  'BCG_FEST_25': 'bg-[50%_25%]',
  'MASTERS_ZENKAI_TP_V10': 'bg-[50%_25%]',
  'MASTERS_DELUXE_PACK_2025_V1': 'bg-[50%_25%]',
  'MASTERS_ZENKAI_TP_V11': 'bg-[50%_25%]',
  'EP16': 'bg-[50%_25%]',
  'MASTERS_ZENKAI_TP_V12': 'bg-[50%_25%]',
  'MASTERS_DELUXE_PACK_2025_V2': 'bg-[50%_25%]',
  'EP17': 'bg-[50%_25%]',
  'MASTERS_ULTRA_BOUT_TP_V13': 'bg-[50%_25%]',
  'MASTERS_ULTRA_BOUT_TP_V1': 'bg-[50%_25%]',
  'MASTERS_DELUXE_PACK_2026_V1': 'bg-[50%_25%]', 
  'MASTERS_DELUXE_PACK_2026_V2': 'bg-[50%_25%]',
  'MASTERS_ULTRA_BOUT_TP_V2': 'bg-[50%_25%]',
  'EP18': 'bg-[50%_25%]',
  'EP19': 'bg-[50%_25%]',
  'MASTERS_ULTRA_BOUT_TP_V3': 'bg-[50%_25%]',
  'MASTERS_ULTRA_BOUT_TP_V4': 'bg-[50%_25%]',
  'MASTERS_ULTRA_BOUT_OVERDRIVE_TP_2027_V1': 'bg-[50%_25%]',
  'MASTERS_SEALED_TP_FOLDER': 'bg-[50%_25%]',
  'MASTERS_SEALED_TP01': 'bg-[50%_25%]',
  'MASTERS_SEALED_TP02': 'bg-[50%_25%]',
  'MASTERS_SEALED_TP03': 'bg-[50%_25%]',
  'MASTERS_SEALED_TP04': 'bg-[50%_25%]',
  'MASTERS_SEALED_TP05': 'bg-[50%_25%]',
  'MASTERS_SEALED_TP06': 'bg-[50%_25%]', 
  'MASTERS_SEALED_TP07': 'bg-[50%_25%]', 
  'MASTERS_SEALED_TP08': 'bg-[50%_25%]', 
  'MASTERS_SEALED_TP09': 'bg-[50%_25%]', 
  'MASTERS_SEALED_EX_TP': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP_FOLDER': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP01': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP02': 'bg-[50%_25%]', 
  'MASTERS_SEALED_EP03': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP04': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP05': 'bg-[50%_25%]',
  'PB_FOLDER': 'bg-[50%_25%]',
  'PB01': 'bg-[50%_25%]',
  'MASTERS_PB01': 'bg-[50%_25%]',
  'PB02': 'bg-[50%_25%]', 
  'PB03': 'bg-[50%_25%]',
  'MASTERS_PB02': 'bg-[50%_25%]', 
  'MASTERS_PB03': 'bg-[50%_25%]',
  'MASTERS_SEALED_PB_FOLDER': 'bg-[50%_25%]',
  'MASTERS_SEALED_PB01': 'bg-[50%_25%]',
  'MASTERS_SEALED_PB02': 'bg-[50%_25%]', 
  'MASTERS_SEALED_PB03': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_FOLDER': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_2018': 'bg-[50%_25%]', 
  'MASTERS_SEALED_CHAMPIONSHIP_2019': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_2020_V1': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_2020_V2': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_2021_V1': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_2021_V2': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_2021_V3': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_2022_V1': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_2022_V2': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_2022_V3': 'bg-[50%_25%]',
  'MASTERS_SEALED_TP_UW1': 'bg-[50%_25%]',
  'MASTERS_SEALED_TP_UW2': 'bg-[50%_25%]',
  'MASTERS_SEALED_TP_UW3': 'bg-[50%_25%]',
  'MASTERS_SEALED_TP_UW4': 'bg-[50%_25%]',
  'MASTERS_SEALED_TP_UW5': 'bg-[50%_25%]',
  'MASTERS_SEALED_TP_UW6': 'bg-[50%_25%]',
  'MASTERS_SEALED_TP_UW7': 'bg-[50%_25%]',
  'MASTERS_SEALED_TP_UW8': 'bg-[50%_25%]',
  'MASTERS_SEALED_ZENKAI_START_PACK': 'bg-[50%_25%]',
  'MASTERS_SEALED_ZENKAI_TP_V1': 'bg-[50%_25%]',
  'MASTERS_SEALED_ZENKAI_SERIES_PACK_V1': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_2022_CEL': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_2022_FP': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_2022_ZS': 'bg-[50%_25%]',
  'MASTERS_SEALED_ZENKAI_TP_V2': 'bg-[50%_25%]',
  'MASTERS_SEALED_Z03_DASH_PACK': 'bg-[50%_25%]',
  'MASTERS_SEALED_ZENKAI_TP_V3': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP11': 'bg-[50%_25%]',
  'MASTERS_SEALED_ZENKAI_TP_V4': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP12': 'bg-[50%_25%]',
  'MASTERS_SEALED_ZENKAI_TP_V5': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP13': 'bg-[50%_25%]',
  'MASTERS_SEALED_ZENKAI_TP_V6': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_2023_CEL': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_2023_ZENKAI': 'bg-[50%_25%]',
  'MASTERS_SEALED_ZENKAI_TP_V7': 'bg-[50%_25%]',
  'MASTERS_SEALED_DELUXE_PACK_2024_V1': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP14': 'bg-[50%_25%]',
  'MASTERS_SEALED_ZENKAI_TP_V8': 'bg-[50%_25%]',
  'MASTERS_SEALED_DELUXE_PACK_2024_V2': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP15': 'bg-[50%_25%]',
  'MASTERS_SEALED_ZENKAI_TP_V9': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_2024_FINALS': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_2024_ZENKAI': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_PACS_2026_V2': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_2026_FINALS': 'bg-[50%_25%]',
  'MASTERS_SEALED_CHAMPIONSHIP_2026_EM': 'bg-[50%_25%]',
  'MASTERS_SEALED_JP_FOLDER': 'bg-[50%_25%]',
  'MASTERS_SEALED_JUDGE_PACK_2026_W2': 'bg-[50%_25%]',
  'MASTERS_SEALED_ZENKAI_TP_V10': 'bg-[50%_25%]',
  'MASTERS_SEALED_DELUXE_PACK_2025_V1': 'bg-[50%_25%]',
  'MASTERS_SEALED_ZENKAI_TP_V11': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP16': 'bg-[50%_25%]',
  'MASTERS_SEALED_ZENKAI_TP_V12': 'bg-[50%_25%]',
  'MASTERS_SEALED_DELUXE_PACK_2025_V2': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP17': 'bg-[50%_25%]',
  'MASTERS_SEALED_ULTRA_BOUT_TP_V13': 'bg-[50%_25%]',
  'MASTERS_SEALED_ULTRA_BOUT_TP_V1': 'bg-[50%_25%]',
  'MASTERS_SEALED_DELUXE_PACK_2026_V1': 'bg-[50%_25%]', 
  'MASTERS_SEALED_DELUXE_PACK_2026_V2': 'bg-[50%_25%]',
  'MASTERS_SEALED_ULTRA_BOUT_TP_V2': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP18': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP19': 'bg-[50%_25%]',
  'MASTERS_SEALED_ULTRA_BOUT_TP_V3': 'bg-[50%_25%]',
  'MASTERS_SEALED_ULTRA_BOUT_TP_V4': 'bg-[50%_25%]',
  'MASTERS_SEALED_ULTRA_BOUT_OVERDRIVE_TP_2027_V1': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP06': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP07': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP08': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP09': 'bg-[50%_25%]',
  'MASTERS_SEALED_EP10': 'bg-[50%_25%]',
  'TP01_FOLDER': 'bg-[50%_25%]',
  'TP01_NORMAL_VIEW': 'bg-[50%_25%]',
  'TP01_WINNER_VIEW': 'bg-[50%_25%]',
  'AS2025': 'bg-[50%_25%]',
  'CP01_FOLDER': 'bg-[50%_25%]',
  'UB_FOLDER_MAIN': 'bg-[50%_25%]',
  'UB_2024_FOLDER': 'bg-[50%_25%]',
  'UB_2025_FOLDER': 'bg-[50%_25%]',
  'UB_2026_FOLDER': 'bg-[50%_25%]',
  'UB_2027_FOLDER': 'bg-[50%_20%]',
  'UB27-1': 'bg-[50%_20%]',
  '40TH_ANNIV_FOLDER': 'bg-[50%_25%]',
  '40TH_ANNIV_VOL1_FOLDER': 'bg-[50%_25%]',
  '40TH_ANNIV_FOLDER_MAIN': 'bg-[50%_25%]',
  'CP01_NORMAL_VIEW': 'bg-[50%_25%]',
  'CP01_ALT_VIEW': 'bg-[50%_25%]',
  'SL-CH-W2': 'bg-[50%_25%]',
  'PM-CH-W2': 'bg-[50%_25%]',
  'CP02_FOLDER': 'bg-[50%_25%]',
  'CP02_NORMAL_VIEW': 'bg-[50%_25%]',
  'CP02_ALT_VIEW': 'bg-[50%_25%]',
  'CP03_FOLDER': 'bg-[50%_25%]',
  'CP03_NORMAL_VIEW': 'bg-[50%_25%]',
  'CP03_ALT_VIEW': 'bg-[50%_25%]',
  'SP01_FOLDER': 'bg-[50%_25%]',
  'SP01_NORMAL_VIEW': 'bg-[50%_25%]',
  'SP01_ALT_VIEW': 'bg-[50%_25%]',
  'TR_FINALS_24': 'bg-[50%_25%]',
  'TR_GRAND_FINALS_24': 'bg-[50%_25%]',
  'CH25_FINALS_FOLDER': 'bg-[50%_25%]',
  'CH25_GFINALS_FOLDER': 'bg-[50%_25%]',
  'CP_W2': 'bg-[50%_25%]',
  'BT2': 'bg-[50%_40%]',
  'BT5': 'bg-[50%_0%]',
  'BT6': 'bg-[50%_60%]',
  'SD1': 'bg-[50%_60%]',
  'SD2': 'bg-[50%_60%]',
  'SD3': 'bg-[50%_60%]',
  'SD4': 'bg-[50%_60%]',
  'SD5': 'bg-[50%_60%]',
  'SD6': 'bg-[50%_60%]',
  'SD7': 'bg-[50%_60%]',
  'SD8': 'bg-[50%_60%]',
  'SD9': 'bg-[50%_60%]',
  'SD10': 'bg-[50%_60%]',
  'SD11': 'bg-[50%_60%]',
  'SD12': 'bg-[50%_60%]',
  'SD13': 'bg-[50%_60%]',
  'SD14': 'bg-[50%_60%]',
  'SD15': 'bg-[50%_60%]',
  'SD16': 'bg-[50%_60%]',
  'SD17': 'bg-[50%_60%]',
  'SD18': 'bg-[50%_60%]',
  'SD19': 'bg-[50%_60%]',
  'SD20': 'bg-[50%_60%]',
  'SD21': 'bg-[50%_60%]',
  'SD22': 'bg-[50%_60%]',
  'SD23': 'bg-[50%_60%]',
  'XD1': 'bg-[50%_60%]',
  'XD2': 'bg-[50%_60%]',
  'XD3': 'bg-[50%_60%]',
  'COL01': 'bg-[50%_50%]',
  'ENM': 'bg-[50%_50%]',
  'COL08': 'bg-[50%_50%]',
  'COL03': 'bg-[50%_50%]',
  'FS01': 'bg-[50%_50%]',
  'FS02': 'bg-[50%_50%]',
  'FS03': 'bg-[50%_50%]',
  'FS04': 'bg-[50%_50%]',
  'FS05': 'bg-[50%_50%]',
  'FS06': 'bg-[50%_50%]',
  'FS07': 'bg-[50%_50%]',
  'FS08': 'bg-[50%_50%]',
  'FS09': 'bg-[50%_50%]',
  'FS10': 'bg-[50%_50%]',
  'FS11': 'bg-[50%_50%]',
  'FS12': 'bg-[50%_50%]',
  'FS13': 'bg-[50%_50%]',
  'FS14': 'bg-[50%_50%]',
  'FB01': 'bg-[50%_50%]',
  'FB02': 'bg-[50%_50%]',
  'FB03': 'bg-[50%_50%]',
  'FB04': 'bg-[50%_50%]',
  'FB05': 'bg-[50%_50%]',
  'FB06': 'bg-[50%_50%]',
  'FB07': 'bg-[50%_50%]',
  'FB08': 'bg-[50%_50%]',
  'FB09': 'bg-[50%_50%]',
  'SB01': 'bg-[50%_50%]',
  'SB02': 'bg-[50%_50%]',
  'FP': 'bg-[50%_50%]',
};

const MAIN_CATEGORIES = [
  { 
    id: 'box', 
    label: { es: 'Box', en: 'Box' }, 
    icon: 'Package',
    categories: ['Booster Box', 'Themed Booster', 'Evolution Booster', 'Draft Box'] 
  },
  { 
    id: 'decks', 
    label: { es: 'Decks', en: 'Decks' }, 
    icon: 'Layers',
    categories: ['Starter Deck', 'Expert Deck'] 
  },
  { 
    id: 'expansions', 
    label: { es: 'Expansion sets', en: 'Expansion sets' }, 
    icon: 'Expand',
    categories: ['Expansion Set'] 
  },
  { 
    id: 'promos', 
    label: { es: 'Promos', en: 'Promos' }, 
    icon: 'Star',
    categories: ['Promos'] 
  },
  { 
    id: 'coleccionismo', 
    label: { es: 'Coleccionismo', en: 'Coleccionismo' }, 
    icon: 'Library',
    categories: ['Coleccionismo'] 
  },
  {
    id: 'sellado',
    label: { es: 'Sellado', en: 'Sealed' },
    icon: 'Box',
    categories: ['Sellado']
  }
];

const expansionGroups: ExpansionGroup[] = [
  {
    category: 'Booster Box',
    items: [
      { id: 'BT1', label: 'BT01: Galactic Battle', sub: 'Main Set' },
      { id: 'BT2', label: 'BT02: Union Force', sub: 'Main Set' },
      { id: 'BT3', label: 'BT03: Cross Worlds', sub: 'Main Set' },
      { id: 'BT4', label: 'BT04: Colossal Warfare', sub: 'Main Set' },
      { id: 'BT5', label: 'BT05: Miraculous Revival', sub: 'Main Set' },
      { id: 'BT6', label: 'BT06: Destroyer Kings', sub: 'Main Set' },
      { id: 'BT7', label: 'BT07: Assault of the Saiyans', sub: 'Main Set' },
      { id: 'BT8', label: 'BT08: Malicious Machinations', sub: 'Main Set' },
      { id: 'BT9', label: 'BT09: Universal Onslaught', sub: 'Main Set' },
      { id: 'BT10', label: 'BT10: Rise of the Unison Warrior', sub: 'Main Set' },
      { id: 'BT11', label: 'BT11: Vermilion Bloodline', sub: 'Main Set' },
      { id: 'BT12', label: 'BT12: Vicious Rejuvenation', sub: 'Main Set' },
      { id: 'BT13', label: 'BT13: Supreme Rivalry', sub: 'Main Set' },
      { id: 'BT14', label: 'BT14: Cross Spirits', sub: 'Main Set' },
      { id: 'BT15', label: 'BT15: Saiyan Showdown', sub: 'Main Set' },
      { id: 'BT16', label: 'BT16: Realm of the Gods', sub: 'Main Set' },
      { id: 'BT17', label: 'BT17: Ultimate Squad', sub: 'Main Set' },
      { id: 'BT18', label: 'BT18: Dawn of the Z-Legends', sub: 'Main Set' },
      { id: 'BT19', label: 'BT19: Fighter\'s Ambition', sub: 'Main Set' },
      { id: 'BT20', label: 'BT20: Power Absorbed', sub: 'Main Set' },
      { id: 'BT21', label: 'BT21: Wild Resurgence', sub: 'Main Set' },
      { id: 'BT22', label: 'BT22: Critical Blow', sub: 'Main Set' },
      { id: 'BT23', label: 'BT23: Perfect Combination', sub: 'Main Set' },
      { id: 'BT24', label: 'BT24: Beyond Generations', sub: 'Main Set' },
      { id: 'BT25', label: 'BT25: Legend of the Dragon Balls', sub: 'Main Set' },
      { id: 'BT26', label: 'BT26: Ultimate Advent', sub: 'Main Set' },
      { id: 'BT27', label: 'BT27: History of Z', sub: 'Main Set' },
      { id: 'BT28', label: 'BT28: Prismatic Clash', sub: 'Main Set' },
      { id: 'BT29', label: 'BT29: Fearsome Rivals', sub: 'Main Set' },
      { id: 'BT30', label: 'BT30: Three Glorious Fighters', sub: 'Main Set' },
      { id: 'BT31', label: 'BT31: Impact Beyond Dimensions', sub: 'Main Set' },
      { id: 'BT32', label: 'BT32: Chromatic Ascension', sub: 'Main Set' }
    ]
  },
  {
    category: 'Themed Booster',
    items: [
      { id: 'TB1', label: 'TB01: The Tournament of Power', sub: 'Themed Set' },
      { id: 'TB2', label: 'TB02: World Martial Arts Tournament', sub: 'Themed Set' },
      { id: 'TB3', label: 'TB03: Clash of Fates', sub: 'Themed Set' }
    ]
  },
  {
    category: 'Evolution Booster',
    items: [
      { id: 'EB1', label: 'EB1: Battle Evolution Booster', sub: 'Main Set' }
    ]
  },
  {
    category: 'Draft Box',
    items: [
      { id: 'DB1', label: 'DB1: Dragon Brawl (DB04)', sub: 'Draft Set' },
      { id: 'DB2', label: 'DB2: Divine Multiverse (DB05)', sub: 'Draft Set' },
      { id: 'DB3', label: 'DB3: Giant Force (DB06)', sub: 'Draft Set' }
    ]
  },
  {
    category: 'Starter Deck',
    items: [
      { id: 'SD1', label: 'SD1: The Awakening', sub: 'Starter Deck' },
      { id: 'SD2', label: 'SD2: The Extreme Evolution', sub: 'Starter Deck' },
      { id: 'SD3', label: 'SD3: The Dark Invasion', sub: 'Starter Deck' },
      { id: 'SD4', label: 'SD4: The Guardian Of Namekians', sub: 'Starter Deck' },
      { id: 'SD5', label: 'SD5: The Crimson Saiyan', sub: 'Starter Deck' },
      { id: 'SD6', label: 'SD6: Resurrected Fusion', sub: 'Starter Deck' },
      { id: 'SD7', label: 'SD7: Shenron\'s Advent', sub: 'Starter Deck' },
      { id: 'SD8', label: 'SD8: Rising Broly', sub: 'Starter Deck' },
      { id: 'SD9', label: 'SD9: Saiyan Legacy', sub: 'Starter Deck' },
      { id: 'SD10', label: 'SD10: Parasitic Overlord', sub: 'Starter Deck' },
      { id: 'SD11', label: 'SD11: Instinct Surpassed', sub: 'Starter Deck' },
      { id: 'SD12', label: 'SD12: Spirit of Potara', sub: 'Starter Deck' },
      { id: 'SD13', label: 'SD13: Clan Collusion', sub: 'Starter Deck' },
      { id: 'SD14', label: 'SD14: Saiyan Wonder', sub: 'Starter Deck' },
      { id: 'SD15', label: 'SD15: Pride of the Saiyans', sub: 'Starter Deck' },
      { id: 'SD16', label: 'SD16: Darkness Reborn', sub: 'Starter Deck' },
      { id: 'SD17', label: 'SD17: Zenkai- Red Rage', sub: 'Starter Deck' },
      { id: 'SD18', label: 'SD18: Zenkai- Blue Future', sub: 'Starter Deck' },
      { id: 'SD19', label: 'SD19: Zenkai- Green Fusion', sub: 'Starter Deck' },
      { id: 'SD20', label: 'SD20: Zenkai- Yellow Transformation', sub: 'Starter Deck' },
      { id: 'SD21', label: 'SD21: Ultimate Awakened Power', sub: 'Starter Deck' },
      { id: 'SD22', label: 'SD22: Proud Warrior', sub: 'Starter Deck' },
      { id: 'SD23', label: 'SD23: Final Radiance', sub: 'Starter Deck' }
    ]
  },
  {
    category: 'Expert Deck',
    items: [
      { id: 'XD1', label: 'XD1: Universe 6 Assailants', sub: 'Expert Set' },
      { id: 'XD2', label: 'XD2: Android Duality', sub: 'Expert Set' },
      { id: 'XD3', label: 'XD3: The Ultimate Life Form', sub: 'Expert Set' }
    ]
  },
  {
    category: 'Expansion Set',
    items: [
      { id: 'EXP1', label: 'EX1: Mighty Heroes', sub: 'Expansion' },
      { id: 'EXP2', label: 'EX2: Dark Demon\'s Villains', sub: 'Expansion' },
      { id: 'EXP3', label: 'EX3: Ultimate Box', sub: 'Expansion' },
      { id: 'EXP4', label: 'EX4: Unity of Saiyans', sub: 'Expansion' },
      { id: 'EXP5', label: 'EX5: Unity of Destruction', sub: 'Expansion' },
      { id: 'EXP6', label: 'EX6: Anniversary Box 2019', sub: 'Expansion' },
      { id: 'EXP7', label: 'EX7: Fusion Hero', sub: 'Expansion' },
      { id: 'EXP8', label: 'EX8: Forsaken Warrior', sub: 'Expansion' },
      { id: 'EXP9', label: 'EX9: Saiyan Surge', sub: 'Expansion' },
      { id: 'EXP10', label: 'EX10: Namekian Surge', sub: 'Expansion' },
      { id: 'EXP11', label: 'EX11: Universe 7 Unison', sub: 'Expansion' },
      { id: 'EXP12', label: 'EX12: Universe 11 Unison', sub: 'Expansion' },
      { id: 'EXP13', label: 'EX13: Anniversary Box 2020', sub: 'Expansion' },
      { id: 'EXP14', label: 'EX14: Battle Advanced', sub: 'Expansion' },
      { id: 'EXP15', label: 'EX15: Battle Enhanced', sub: 'Expansion' },
      { id: 'EXP16', label: 'EX16: Ultimate Deck 2021', sub: 'Expansion' },
      { id: 'EXP17', label: 'EX17: Saiyan Boost', sub: 'Expansion' },
      { id: 'EXP18', label: 'EX18: Namekian Boost', sub: 'Expansion' },
      { id: 'EXP19', label: 'EX19: Anniversary Box 2021', sub: 'Expansion' },
      { id: 'EXP20', label: 'EX20: Ultimate Deck 2022', sub: 'Expansion' },
      { id: 'EXP21', label: 'EX21: Anniversary Box 2022', sub: 'Expansion' },
      { id: 'EXP22', label: 'EX22: Ultimate Deck 2023', sub: 'Expansion' },
      { id: 'EXP23', label: 'EX23: Anniversary Box 2023', sub: 'Expansion' },
      { id: 'EXP24', label: 'EX24: Anniversary Box 2024', sub: 'Expansion' },
      { id: 'EXP25', label: 'EX25: Anniversary Box 2025', sub: 'Expansion' }
    ]
  },
  {
    category: 'Promos',
    items: [
      { id: 'FP', label: 'P: Promo Cards', sub: 'Cartas especiales' },
    ]
  },
  {
    category: 'Coleccionismo',
    items: [
      { id: 'COL01', label: 'Merit Cards', sub: 'Premios de torneos' },
      { id: 'ENM', label: 'Energy Markers', sub: 'Markers' },
      { id: 'COL02', label: 'Giant Size Cards', sub: 'Cartas Especiales', locked: false },
      { 
        id: 'COL05', 
        label: 'Event Packs', 
        sub: 'Eventos especiales',
        subItems: [
          { id: 'EP01', label: 'Event Pack 2018 (Event pack 01)', sub: '2018' },
          { id: 'EP02', label: 'Event Pack 2018 (Event pack 02)', sub: '2018' },
          { id: 'EP03', label: 'Event Pack 03', sub: 'Eventos' },
          { id: 'EP04', label: 'Event Pack 04', sub: 'Eventos' },
          { id: 'EP05', label: 'Event Pack 05', sub: 'Eventos' },
          { id: 'EP06', label: 'Event Pack 06', sub: 'Eventos' },
          { id: 'EP07', label: 'Event Pack 07', sub: 'Eventos' },
          { id: 'EP08', label: 'Event Pack 08', sub: 'Eventos' },
          { id: 'EP09', label: 'Event Pack 09', sub: 'Eventos' },
          { id: 'EP10', label: 'Event Pack 10', sub: 'Eventos' },
          { id: 'EP11', label: 'Event Pack 11', sub: 'Eventos' },
          { id: 'EP12', label: 'Event Pack 12', sub: 'Eventos' },
          { id: 'EP13', label: 'Event Pack 13', sub: 'Eventos' },
          { id: 'EP14', label: 'Event Pack 14', sub: 'Eventos' },
          { id: 'EP15', label: 'Event Pack 15', sub: 'Eventos' },
          { id: 'EP16', label: 'Event Pack 16', sub: 'Eventos' },
          { id: 'EP17', label: 'Event Pack 17', sub: 'Eventos' },
          { id: 'EP18', label: 'Event Pack 18', sub: 'Eventos' },
          { id: 'EP19', label: 'Event Pack 19', sub: 'Eventos' }
        ]
      },
      {
        id: 'PB_FOLDER',
        label: 'Power Boosters',
        sub: 'Booster Packs',
        subItems: [
          { id: 'PB01', label: 'Power Booster: Colossal Warfare', sub: 'Power Booster' },
          { id: 'PB02', label: 'Power Booster: Miraculous Revival', sub: 'Power Booster' },
          { id: 'PB03', label: 'Power Booster: World Martial Arts Tournament', sub: 'Power Booster' }
        ]
      },
      { 
        id: 'COL07', 
        label: 'Judge Packs', 
        sub: 'Judge Program',
        subItems: [
          { id: 'JP01', label: 'Judge Pack 01', sub: 'Judge' },
          { id: 'JP02', label: 'Judge Pack 02', sub: 'Judge' },
          { id: 'JP03', label: 'Judge Pack 03', sub: 'Judge' },
          { 
            id: 'JP04_FOLDER', 
            label: 'Judge Pack 04', 
            sub: 'Judge',
            subItems: [
              { id: 'JP04', label: 'Level 1', sub: 'Judge' },
              { id: 'JP04_LVL2', label: 'Level 2', sub: 'Judge' }
            ]
          },
          { 
            id: 'JP05_FOLDER', 
            label: 'Judge Pack 05', 
            sub: 'Judge',
            subItems: [
              { id: 'JP05', label: 'Level 1', sub: 'Judge' },
              { id: 'JP05_LVL2', label: 'Level 2', sub: 'Judge' }
            ]
          },
          { id: 'JP06', label: 'Judge Pack 06', sub: 'Judge' },
          { id: 'JP07', label: 'Judge Pack 07', sub: 'Judge' },
          { id: 'JP08', label: 'Judge Pack 08', sub: 'Judge' },
          { id: 'JP09', label: 'Judge Pack 09', sub: 'Judge' },
          { id: 'JP10', label: 'Judge Pack 10', sub: 'Judge' },
          { id: 'JP11', label: 'Judge Pack 11', sub: 'Judge' },
          { id: 'JP12', label: 'Judge Pack 12', sub: 'Judge' },
          { id: 'JP13', label: 'Judge Pack 13', sub: 'Judge' },
          { id: 'JP14', label: 'Judge Pack 14', sub: 'Judge' },
          { id: 'JP15', label: 'Judge Pack 15', sub: 'Judge' },
          { id: 'JP16', label: 'Judge Pack 16', sub: 'Judge' },
          { id: 'JP17', label: 'Judge Pack 17', sub: 'Judge' },
          { id: 'JP18', label: 'Judge Pack 18', sub: 'Judge' },
          { id: 'JP19', label: 'Judge Pack 2026 Wave 2', sub: 'Judge' },
        ]
      },
      {
        id: 'COL09',
        label: "Collector's Selection",
        sub: "Collector's Selection Series",
        subItems: [
          { id: 'CS01', label: "Collector's Selection Vol.1", sub: 'Premium' },
          { id: 'CS02', label: "Collector's Selection Vol.2", sub: 'Premium' },
          { id: 'CS03', label: "Collector's Selection Vol.3", sub: 'Premium' }
        ]
      },
      {
        id: 'COL10',
        label: "Theme Selection",
        sub: "Theme Selection Series",
        subItems: [
          { id: 'TS01', label: "History of Son Goku", sub: 'Premium' },
          { id: 'TS02', label: "History of Vegeta", sub: 'Premium' }
        ]
      },
      {
        id: 'MASTERS_TP_FOLDER',
        label: "Tournament Packs",
        sub: "Tournament Packs",
        subItems: [
          { id: 'MASTERS_TP01', label: 'Tournament Pack 01', sub: 'Tournament' },
          { id: 'MASTERS_TP02', label: 'Tournament Pack 02', sub: 'Tournament' },
          { id: 'MASTERS_TP03', label: 'Tournament Pack 03', sub: 'Tournament' },
          { id: 'MASTERS_TP04', label: 'Tournament Pack 04', sub: 'Tournament' },
          { id: 'MASTERS_TP05', label: 'Tournament Pack 05', sub: 'Tournament' },
          { id: 'MASTERS_TP06', label: 'Tournament Pack 06', sub: 'Tournament' },
          { id: 'MASTERS_TP07', label: 'Tournament Pack 07', sub: 'Tournament' },
          { id: 'MASTERS_TP08', label: 'Tournament Pack 08', sub: 'Tournament' },
          { id: 'MASTERS_TP09', label: 'Tournament Pack 09', sub: 'Tournament' },
          { id: 'MASTERS_EX_TP', label: 'Expansion Set Tournament Pack', sub: 'Tournament' },
          { id: 'MASTERS_TP_UW1', label: 'UW Tournament Pack Vol 1', sub: 'Tournament' },
          { id: 'MASTERS_TP_UW2', label: 'UW Tournament Pack Vol 2', sub: 'Tournament' },
          { id: 'MASTERS_TP_UW3', label: 'UW Tournament Pack Vol 3', sub: 'Tournament' },
          { id: 'MASTERS_TP_UW4', label: 'UW Tournament Pack Vol 4', sub: 'Tournament' },
          { id: 'MASTERS_TP_UW5', label: 'UW Tournament Pack Vol 5', sub: 'Tournament' },
          { id: 'MASTERS_TP_UW6', label: 'UW Tournament Pack Vol 6', sub: 'Tournament' },
          { id: 'MASTERS_TP_UW7', label: 'UW Tournament Pack Vol 7', sub: 'Tournament' },
          { id: 'MASTERS_TP_UW8', label: 'UW Tournament Pack Vol 8', sub: 'Tournament' },
          { id: 'MASTERS_ZENKAI_START_PACK', label: 'Zenkai Start Pack', sub: 'Tournament' },
          { id: 'MASTERS_ZENKAI_TP_V1', label: 'Zenkai Series Tournament Pack Vol 1', sub: 'Tournament' },
          { id: 'MASTERS_ZENKAI_SERIES_PACK_V1', label: 'Zenkai Series Pack Vol 1', sub: 'Tournament' },
          { id: 'MASTERS_ZENKAI_TP_V2', label: 'Zenkai Series Tournament Pack Vol 2', sub: 'Tournament' },
          { id: 'MASTERS_Z03_DASH_PACK', label: 'Z03 Dash Pack', sub: 'Tournament' },
          { id: 'MASTERS_ZENKAI_TP_V3', label: 'Zenkai Series Tournament Pack Vol 3', sub: 'Tournament' },
          { id: 'MASTERS_ZENKAI_TP_V4', label: 'Zenkai Series Tournament Pack Vol 4', sub: 'Tournament' },
          { id: 'MASTERS_ZENKAI_TP_V5', label: 'Zenkai Series Tournament Pack Vol 5', sub: 'Tournament' },
          { id: 'MASTERS_ZENKAI_TP_V6', label: 'Zenkai Series Tournament Pack Vol 6', sub: 'Tournament' },
          { id: 'MASTERS_ZENKAI_TP_V7', label: 'Zenkai Series Tournament Pack Vol 7', sub: 'Tournament' },
          { id: 'MASTERS_DELUXE_PACK_2024_V1', label: 'Deluxe Pack 2024 Vol. 1', sub: 'Promo' },
          { id: 'MASTERS_ZENKAI_TP_V8', label: 'Zenkai Series Tournament Pack Vol 8', sub: 'Tournament' },
          { id: 'MASTERS_DELUXE_PACK_2024_V2', label: 'Deluxe Pack 2024 Vol. 2', sub: 'Promo' },
          { id: 'MASTERS_ZENKAI_TP_V9', label: 'Zenkai Series Tournament Pack Vol 9', sub: 'Tournament' },
          { id: 'MASTERS_ZENKAI_TP_V10', label: 'Zenkai Series Tournament Pack Vol 10', sub: 'Tournament' },
          { id: 'MASTERS_DELUXE_PACK_2025_V1', label: 'Deluxe Pack 2025 Vol. 1', sub: 'Promo' },
          { id: 'MASTERS_ZENKAI_TP_V11', label: 'Zenkai Series Tournament Pack Vol 11', sub: 'Tournament' },
          { id: 'MASTERS_ZENKAI_TP_V12', label: 'Zenkai Series Tournament Pack Vol 12', sub: 'Tournament' },
          { id: 'MASTERS_DELUXE_PACK_2025_V2', label: 'Deluxe Pack 2025 Vol. 2', sub: 'Promo' },
          { id: 'MASTERS_ULTRA_BOUT_TP_V13', label: 'Ultra Bout Series Tournament Pack Vol. 13', sub: 'Tournament' },
          { id: 'MASTERS_ULTRA_BOUT_TP_V1', label: 'Ultra Bout Series Tournament Pack Vol. 1', sub: 'Tournament' },
          { id: 'MASTERS_DELUXE_PACK_2026_V1', label: 'Deluxe Pack 2026 Vol. 1', sub: 'Promo' },
          { id: 'MASTERS_ULTRA_BOUT_TP_V2', label: 'Ultra Bout Series Tournament Pack Vol. 2', sub: 'Tournament' },
          { id: 'MASTERS_ULTRA_BOUT_TP_V3', label: 'Ultra Bout Series Tournament Pack Vol. 3', sub: 'Tournament' },
          { id: 'MASTERS_ULTRA_BOUT_TP_V4', label: 'Ultra Bout Series Tournament Pack Vol. 4', sub: 'Tournament' },
          { id: 'MASTERS_ULTRA_BOUT_OVERDRIVE_TP_2027_V1', label: 'Ultra Bout Overdrive Tournament Pack 2027 Vol. 1', sub: 'Tournament' }
        ]
      },
      {
        id: 'MASTERS_CHAMPIONSHIP_FOLDER',
        label: "Championship Packs",
        sub: "Championship Packs",
        subItems: [
          { id: 'MASTERS_CHAMPIONSHIP_2018', label: 'Championship 2018', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2019', label: 'Championship 2019', sub: 'Championship' },
          { id: 'MASTERS_EU_INVITATION_2019', label: 'EU Invitation Finals 2019', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2020_V1', label: 'Championship Pack 2020 Vol 1', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2020_V2', label: 'Championship Pack 2020 Vol 2', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2020_PRIZES', label: 'Championship & Premier TO 2020 Prizes', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2021', label: 'Championship 2021', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2021_VAULT', label: 'Championship 2021 Vault Set', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2021_V1', label: 'Championship Pack 2021 Vol 1', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2021_V2', label: 'Championship Pack 2021 Vol 2', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2021_V3', label: 'Championship Pack 2021 Vol 3', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2022_V1', label: 'Championship Pack 2022 Vol 1', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2022_V2', label: 'Championship Pack 2022 Vol 2', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2022_V3', label: 'Championship Pack 2022 Vol 3', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2022_CEL', label: 'Championship Pack 2022 Celebration', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2022_FP', label: 'Championship 2022 Fusion & Potara', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2022_ZS', label: 'Championship 2022 ZENKAI Selection', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2022_PRIZES', label: 'Championship 2022 Regionals, Zenkai & Finals', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2023_CEL', label: 'Championship 2023 Finals Celebration', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2023_ZENKAI', label: 'Championship 2023 Finals Zenkai Premium', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2023_PRIZES', label: 'Championship 2023 Alt-Art Sets & Store Champ', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2024_FINALS', label: 'Championship 2024 Finals Pack', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2024_ZENKAI', label: 'Championship 2024 Finals ZENKAI Pack', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2024_PRIZES', label: 'Championship 2024 Regionals, Finals & Premium Alt-Art', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2025_PRIZES', label: 'Championship 2025 Regionals & Finals', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2026_PRIZES', label: 'Championship 26-27 Regionals & Finals', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_PACS_2026_V2', label: 'Premium Alt-Art Card Set 2026 Vol.2', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2026_FINALS', label: 'Championship 2026 Finals Pack', sub: 'Championship' },
          { id: 'MASTERS_CHAMPIONSHIP_2026_EM', label: 'Championship 2026 Premium Energy Marker Pack', sub: 'Championship' },
          { id: 'MASTERS_WORLD_CHAMPIONSHIP_2026', label: 'World Championship 26-27', sub: 'World Championship' },
        ]
      },
      {
        id: 'MASTERS_FEST_CONV_FOLDER',
        label: 'Fest & Convenciones',
        sub: 'Eventos',
        subItems: [
          { id: 'MASTERS_OFFICIAL_GUIDE_PROMOS', label: 'BCG Fest & Gen Con (Official Guide)', sub: '2023-2024' },
          { id: 'MASTERS_GIFT_COLLECTION_2022', label: 'Gift Collection 2022 (Alt-Arts)', sub: '2022' },
          {
            id: 'MASTERS_DBSCG_FEST_22_FOLDER',
            label: 'DBSCG Fest 2022',
            sub: 'Fest 2022',
            subItems: [
              { id: 'MASTERS_DBSCG_FEST_22_SCR', label: 'Fest Stamp SCR', sub: 'Fest 2022' },
              { id: 'MASTERS_DBSCG_FEST_22_SET', label: 'Fest Set', sub: 'Fest 2022' },
              { id: 'MASTERS_DBSCG_FEST_22_UNISON', label: 'Unison Fest Set', sub: 'Fest 2022' },
              { id: 'MASTERS_DBSCG_FEST_22_VAULT', label: 'Vault Fest Set', sub: 'Fest 2022' },
            ]
          },
          { id: 'MASTERS_GENCON_2019', label: 'Gen Con 2019', sub: '2019' },
          { id: 'MASTERS_RELEASE_TOURNAMENT_WINNERS', label: 'Release Tournament Winners (2017–2018)', sub: 'Clásicas' },
        ]
      },
      { id: 'COL03', label: 'Tokens', sub: 'Extras' },
      { 
        id: 'PLAYMATS_MASTERS_FOLDER', 
        label: 'Tapetes', 
        sub: 'Accessories', 
        locked: false,
        subItems: [

          { id: 'PM_CELEBRATIONS_2019', label: 'Celebrations 2019', sub: 'Eventos' },
          { id: 'PM_CHAMPIONSHIP_2019', label: 'Championship 2019', sub: 'Eventos' },
          { id: 'PM_CHAMPIONSHIP_2020', label: 'Championship 2020', sub: 'Eventos' },
          { id: 'PM_ONLINE_CHAMPIONS_CUP_2021', label: 'Online Champions Cup 2021', sub: 'Eventos' },
          { id: 'PM_CHAMPIONSHIP_2021', label: 'Championship 2021', sub: 'Eventos' },
          { id: 'PM_WORLD_CHAMPIONSHIP_2021', label: '2021 World Championship', sub: 'Eventos' },
          { id: 'PM_DBSCG_FEST', label: 'DBSCG Fest', sub: 'Eventos' },
          { id: 'PM_CHAMPIONSHIP_2022_REGIONALS', label: 'Championship 2022 Regionals', sub: 'Eventos' },
          { id: 'PM_CHAMPIONSHIP_2022_FINALS', label: 'Championship 2022 Finals', sub: 'Eventos' },
          { id: 'PM_WORLD_CHAMPIONSHIP_2022', label: '2022 World Championship', sub: 'Eventos' },
          { id: 'PM_CHAMPIONSHIP_2023_REGIONALS', label: 'Championship 2023 Regionals', sub: 'Eventos' },
          { id: 'PM_CHAMPIONSHIP_2023_FINALS', label: 'Championship 2023 Finals', sub: 'Eventos' },
          { id: 'PM_WORLD_CHAMPIONSHIP_2023', label: '2023 World Championship', sub: 'Eventos' },
          { id: 'PM_CHAMPIONSHIP_2024_REGIONALS', label: 'Championship 2024 Regionals', sub: 'Eventos' },
          { id: 'PM_WORLD_CHAMPIONSHIP_2024', label: '2024 World Championship', sub: 'Eventos' },
          { id: 'PM_CHAMPIONSHIP_2025_REGIONALS', label: 'Championship 2025 Regionals', sub: 'Eventos' },
          { id: 'PM_WORLD_CHAMPIONSHIP_2025', label: '2025 World Championship', sub: 'Eventos' },
          { id: 'PM_PREMIER_TO_2020', label: 'Premier TO Online Event 2020', sub: 'Eventos' },
          { id: 'PM_PRE_RELEASE_UWS2', label: 'UWS2 Pre Release Tournament', sub: 'Eventos' },
          { id: 'ANIMENEXT_2019', label: 'AnimeNEXT 2019', sub: 'Eventos' },
          { id: 'ORIGINS_2019', label: 'Origins 2019', sub: 'Eventos' },
          { id: 'ANIME_EXPO_2019', label: 'Anime Expo 2019', sub: 'Eventos' },
          { id: 'OTAKON_2019', label: 'Otakon 2019', sub: 'Eventos' }
        ]
      },

      {
        id: 'SLEEVES_MASTERS_FOLDER',
        label: 'Fundas',
        sub: 'Accessories',
        locked: false,
        subItems: [
          { id: 'COL11', label: 'Fundas Generales', sub: 'Sleeves' },
          { id: 'SL_CELEBRATIONS_2019', label: 'Celebrations 2019', sub: 'Eventos' }
        ]
      },
      {
        id: 'CASES_MASTERS_FOLDER',
        label: 'Cases',
        sub: 'Accessories',
        locked: false,
        subItems: [
          { id: 'CASE_CELEBRATIONS_2019', label: 'Celebrations 2019', sub: 'Eventos' },
          { id: 'CASE_CHAMPIONSHIP_2021', label: 'Championship 2021', sub: 'Eventos' },
          { id: 'CASE_UNIVERSAL_ONSLAUGHT_PRE', label: 'Series 9 Pre-release', sub: 'Eventos' },
          { id: 'CASE_UNIVERSAL_ONSLAUGHT', label: 'Universal Onslaught', sub: 'Eventos' },
        ]
      },
      {
        id: 'SEPARATORS_MASTERS_FOLDER',
        label: 'Separators',
        sub: 'Accessories',
        locked: false,
        subItems: [
          { id: 'SEP_CELEBRATIONS_2019', label: 'Celebrations 2019', sub: 'Eventos' }
        ]
      },
    ]
  },
  {
    category: 'Sellado',
    items: [
      {
        id: 'MASTERS_SEALED_TP_FOLDER',
        label: "Tournament Packs",
        sub: "Sellado",
        subItems: [
          { id: 'MASTERS_SEALED_TP01', label: 'Tournament Pack 01', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_TP02', label: 'Tournament Pack 02', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_TP03', label: 'Tournament Pack 03', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_TP04', label: 'Tournament Pack 04', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_TP05', label: 'Tournament Pack 05', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_TP06', label: 'Tournament Pack 06', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_TP07', label: 'Tournament Pack 07', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_TP08', label: 'Tournament Pack 08', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_TP09', label: 'Tournament Pack 09', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_EX_TP', label: 'Expansion Set Tournament Pack', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_TP_UW1', label: 'UW Tournament Pack Vol 1', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_TP_UW2', label: 'UW Tournament Pack Vol 2', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_TP_UW3', label: 'UW Tournament Pack Vol 3', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_TP_UW4', label: 'UW Tournament Pack Vol 4', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_TP_UW5', label: 'UW Tournament Pack Vol 5', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_TP_UW6', label: 'UW Tournament Pack Vol 6', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_TP_UW7', label: 'UW Tournament Pack Vol 7', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_TP_UW8', label: 'UW Tournament Pack Vol 8', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_ZENKAI_START_PACK', label: 'Zenkai Start Pack', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_ZENKAI_TP_V1', label: 'Zenkai Series Tournament Pack Vol 1', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_ZENKAI_SERIES_PACK_V1', label: 'Zenkai Series Pack Vol 1', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_ZENKAI_TP_V2', label: 'Zenkai Series Tournament Pack Vol 2', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_Z03_DASH_PACK', label: 'Z03 Dash Pack', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_ZENKAI_TP_V3', label: 'Zenkai Series Tournament Pack Vol 3', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_ZENKAI_TP_V4', label: 'Zenkai Series Tournament Pack Vol 4', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_ZENKAI_TP_V5', label: 'Zenkai Series Tournament Pack Vol 5', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_ZENKAI_TP_V6', label: 'Zenkai Series Tournament Pack Vol 6', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_ZENKAI_TP_V7', label: 'Zenkai Series Tournament Pack Vol 7', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_DELUXE_PACK_2024_V1', label: 'Deluxe Pack 2024 Vol. 1', sub: 'Promo' },
          { id: 'MASTERS_SEALED_ZENKAI_TP_V8', label: 'Zenkai Series Tournament Pack Vol 8', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_DELUXE_PACK_2024_V2', label: 'Deluxe Pack 2024 Vol. 2', sub: 'Promo' },
          { id: 'MASTERS_SEALED_ZENKAI_TP_V9', label: 'Zenkai Series Tournament Pack Vol 9', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_ZENKAI_TP_V10', label: 'Zenkai Series Tournament Pack Vol 10', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_DELUXE_PACK_2025_V1', label: 'Deluxe Pack 2025 Vol. 1', sub: 'Promo' },
          { id: 'MASTERS_SEALED_ZENKAI_TP_V11', label: 'Zenkai Series Tournament Pack Vol 11', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_ZENKAI_TP_V12', label: 'Zenkai Series Tournament Pack Vol 12', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_DELUXE_PACK_2025_V2', label: 'Deluxe Pack 2025 Vol. 2', sub: 'Promo' },
          { id: 'MASTERS_SEALED_ULTRA_BOUT_TP_V13', label: 'Ultra Bout Series Tournament Pack Vol. 13', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_ULTRA_BOUT_TP_V1', label: 'Ultra Bout Series Tournament Pack Vol. 1', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_DELUXE_PACK_2026_V1', label: 'Deluxe Pack 2026 Vol. 1', sub: 'Promo' }, 
          { id: 'MASTERS_SEALED_DELUXE_PACK_2026_V2', label: 'Deluxe Pack 2026 Vol. 2', sub: 'Promo' },

          { id: 'MASTERS_SEALED_ULTRA_BOUT_TP_V2', label: 'Ultra Bout Series Tournament Pack Vol. 2', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_ULTRA_BOUT_TP_V3', label: 'Ultra Bout Series Tournament Pack Vol. 3', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_ULTRA_BOUT_TP_V4', label: 'Ultra Bout Series Tournament Pack Vol. 4', sub: 'Tournament' },
          { id: 'MASTERS_SEALED_ULTRA_BOUT_OVERDRIVE_TP_2027_V1', label: 'Ultra Bout Overdrive Tournament Pack 2027 Vol. 1', sub: 'Tournament' }
        ]
      },
      {
        id: 'MASTERS_SEALED_CHAMPIONSHIP_FOLDER',
        label: "Championship Packs",
        sub: "Sellado",
        subItems: [
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2018', label: 'Championship 2018', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2019', label: 'Championship 2019', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2020_V1', label: 'Championship Pack 2020 Vol 1', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2020_V2', label: 'Championship Pack 2020 Vol 2', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2021_V1', label: 'Championship Pack 2021 Vol 1', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2021_V2', label: 'Championship Pack 2021 Vol 2', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2021_V3', label: 'Championship Pack 2021 Vol 3', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2022_V1', label: 'Championship Pack 2022 Vol 1', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2022_V2', label: 'Championship Pack 2022 Vol 2', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2022_V3', label: 'Championship Pack 2022 Vol 3', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2022_CEL', label: 'Championship Pack 2022 Celebration', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2022_FP', label: 'Championship 2022 Fusion & Potara', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2022_ZS', label: 'Championship 2022 ZENKAI Selection', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2023_CEL', label: 'Championship 2023 Finals Celebration', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2023_ZENKAI', label: 'Championship 2023 Finals Zenkai Premium', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2024_FINALS', label: 'Championship 2024 Finals Pack', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2024_ZENKAI', label: 'Championship 2024 Finals ZENKAI Pack', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_PACS_2026_V2', label: 'Premium Alt-Art Card Set 2026 Vol.2', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2026_FINALS', label: 'Championship 2026 Finals Pack', sub: 'Championship' },
          { id: 'MASTERS_SEALED_CHAMPIONSHIP_2026_EM', label: 'Championship 2026 Premium Energy Marker Pack', sub: 'Championship' },
        ]
      },
      {
        id: 'MASTERS_SEALED_JP_FOLDER',
        label: "Judge Packs",
        sub: "Sellado",
        subItems: [
          { id: 'MASTERS_SEALED_JUDGE_PACK_2026_W2', label: '2026 Wave 2 Judge Pack', sub: 'Judge' },
        ]
      },
      {
        id: 'MASTERS_SEALED_EP_FOLDER',
        label: "Event Packs",
        sub: "Sellado",
        subItems: [
          { id: 'MASTERS_SEALED_EP01', label: 'Event Pack 2018 (Event Pack 01)', sub: 'Event Pack' },
          { id: 'MASTERS_SEALED_EP02', label: 'Event Pack 2018 (Event Pack 02)', sub: 'Event Pack' },
          { id: 'MASTERS_SEALED_EP03', label: 'Event Pack 03', sub: 'Event Pack' },
          { id: 'MASTERS_SEALED_EP04', label: 'Event Pack 04', sub: 'Event Pack' },
          { id: 'MASTERS_SEALED_EP05', label: 'Event Pack 05', sub: 'Event Pack' },
          { id: 'MASTERS_SEALED_EP06', label: 'Event Pack 06', sub: 'Event Pack' },
          { id: 'MASTERS_SEALED_EP07', label: 'Event Pack 07', sub: 'Event Pack' },
          { id: 'MASTERS_SEALED_EP08', label: 'Event Pack 08', sub: 'Event Pack' },
          { id: 'MASTERS_SEALED_EP09', label: 'Event Pack 09', sub: 'Event Pack' },
          { id: 'MASTERS_SEALED_EP10', label: 'Event Pack 10', sub: 'Event Pack' },
          { id: 'MASTERS_SEALED_EP11', label: 'Event Pack 11', sub: 'Event Pack' },
          { id: 'MASTERS_SEALED_EP12', label: 'Event Pack 12', sub: 'Event Pack' },
          { id: 'MASTERS_SEALED_EP13', label: 'Event Pack 13', sub: 'Event Pack' },
          { id: 'MASTERS_SEALED_EP14', label: 'Event Pack 14', sub: 'Event Pack' },
          { id: 'MASTERS_SEALED_EP15', label: 'Event Pack 15', sub: 'Event Pack' },
          { id: 'MASTERS_SEALED_EP16', label: 'Event Pack 16', sub: 'Event Pack' },
          { id: 'MASTERS_SEALED_EP17', label: 'Event Pack 17', sub: 'Event Pack' },
          { id: 'MASTERS_SEALED_EP18', label: 'Event Pack 18', sub: 'Event Pack' },
          { id: 'MASTERS_SEALED_EP19', label: 'Event Pack 19', sub: 'Event Pack' }
        ]
      },
      { id: 'MASTERS_SEALED_SPECIAL_TOKEN_PACK', label: 'Special Token Pack', sub: 'Sellado' },
      {
        id: 'MASTERS_SEALED_PB_FOLDER',
        label: "Power Boosters",
        sub: "Sellado",
        subItems: [
          { id: 'MASTERS_SEALED_PB01', label: 'Power Booster: Colossal Warfare', sub: 'Power Booster' },
          { id: 'MASTERS_SEALED_PB02', label: 'Power Booster: Miraculous Revival', sub: 'Power Booster' },
          { id: 'MASTERS_SEALED_PB03', label: 'Power Booster: World Martial Arts Tournament', sub: 'Power Booster' }
        ]
      }
    ]
  }
];

const FUSION_CATEGORIES = [
  { 
    id: 'box', 
    label: { es: 'Box', en: 'Box' }, 
    icon: 'Package',
    categories: ['Booster Box'] 
  },
  { 
    id: 'decks', 
    label: { es: 'Starters', en: 'Starters' }, 
    icon: 'Layers',
    categories: ['Starter Deck'] 
  },
  { 
    id: 'promos', 
    label: { es: 'Promos', en: 'Promos' }, 
    icon: 'Star',
    categories: ['Promos'] 
  },
  { 
    id: 'store-events', 
    label: { es: 'Store Events', en: 'Store Events' }, 
    icon: 'Store',
    categories: ['Store Events'] 
  },
  { 
    id: 'championship', 
    label: { es: 'Championship', en: 'Championship' }, 
    icon: 'Trophy',
    categories: ['Championship'] 
  },
  { 
    id: 'energy-markers', 
    label: { es: 'Energy Markers', en: 'Energy Markers' }, 
    icon: 'Zap',
    categories: ['Energy Markers'],
    locked: false
  },
  { 
    id: 'coleccionismo', 
    label: { es: 'Coleccionismo', en: 'Collectibles' }, 
    icon: 'Diamond',
    categories: ['Coleccionismo'],
    locked: false
  },
];

const FUSION_EXPANSION_GROUPS: ExpansionGroup[] = [
  {
    category: 'Booster Box',
    items: [
      { id: 'FB01', label: 'FB01: Awakened Pulse', sub: 'Main Set', locked: false },
      { id: 'FB02', label: 'FB02: Blazing Aura', sub: 'Main Set', locked: false },
      { id: 'FB03', label: 'FB03: Raging Roar', sub: 'Main Set', locked: false },
      { id: 'FB04', label: 'FB04: Ultra Limit', sub: 'Main Set', locked: false },
      { id: 'FB05', label: 'FB05: New Adventure', sub: 'Main Set', locked: false },
      { id: 'FB06', label: 'FB06: Rivals Clash', sub: 'Main Set', locked: false },
      { id: 'FB07', label: 'FB07: WISH FOR SHENRON', sub: 'Main Set', locked: false },
      { id: 'FB08', label: 'FB08: SAIYAN’S PRIDE', sub: 'Main Set', locked: false },
      { id: 'FB09', label: 'FB09: DUAL EVOLUTION', sub: 'Main Set', locked: false },
      { id: 'FB10', label: 'FB10: CROSS FORCE', sub: 'Main Set', locked: false },
      { id: 'FB11', label: 'FB11: BRIGHTNESS OF HOPE', sub: 'Main Set', locked: false },
      { id: 'FB12', label: 'FB12: REACH THE GOD', sub: 'Main Set', locked: false },
      { id: 'SB01', label: 'SB01: Manga booster 01', sub: 'Special Set', locked: false },
      { id: 'SB02', label: 'SB02: Manga booster 02', sub: 'Special Set', locked: false },
      { id: 'ST01', label: 'ST01: STORY BOOSTER 01', sub: 'Special Set', locked: false },
      { id: 'ST02', label: 'ST02: STORY BOOSTER 02', sub: 'Special Set', locked: false },
    ]
  },
  {
    category: 'Starter Deck',
    items: [
      { id: 'FS01', label: 'FS01: Son Goku', sub: 'Starter Deck', locked: false },
      { id: 'FS02', label: 'FS02: Vegeta', sub: 'Starter Deck', locked: false },
      { id: 'FS03', label: 'FS03: Broly', sub: 'Starter Deck', locked: false },
      { id: 'FS04', label: 'FS04: Frieza', sub: 'Starter Deck', locked: false },
      { id: 'FS05', label: 'FS05: Bardock', sub: 'Starter Deck', locked: false },
      { id: 'FS06', label: 'FS06: Son Goku (Mini)', sub: 'Starter Deck', locked: false },
      { id: 'FS07', label: 'FS07: Vegeta (Mini)', sub: 'Starter Deck', locked: false },
      { id: 'FS08', label: 'FS08: Vegeta (Mini) Super Saiyan 3', sub: 'Starter Deck', locked: false },
      { id: 'FS09', label: 'FS09: EX Shallot', sub: 'Starter Deck', locked: false },
      { id: 'FS10', label: 'EX Giblet', sub: 'Starter Deck', locked: false },
      { id: 'FS11', label: 'FS11: THE PHASE OF EVOLUTION', sub: 'Starter Deck', locked: false },
      { id: 'FS12', label: 'FS12: THE BEAT OF KI', sub: 'Starter Deck', locked: false },
      { id: 'FS13', label: 'FS13: THE SAIYAN RAISED ON EARTH', sub: 'Starter Deck', locked: false },
      { id: 'FS14', label: 'FS14: THE PRINCE OF SAIYAN', sub: 'Starter Deck', locked: false },
    ]
  },
  {
    category: 'Promos',
    items: [
      { id: 'FP_FOLDER_MAIN', label: 'Promotion Cards', sub: 'Promos', locked: false, subItems: [
        { id: 'FP', label: 'All Promotion Cards', sub: 'Todas' },
        { id: 'FP_NY_COMIC_CON', label: 'New York Comic Con 2024', sub: 'Eventos' },
        { id: 'FP_GENCON_2024', label: 'Gen Con 2024', sub: 'Eventos' },
        { id: 'FP_SPARKING_ZERO', label: 'Sparking! ZERO Collector\'s Edition', sub: 'Especiales' },
        { id: 'FP_CELEBRATION', label: 'Celebration Event', sub: 'Eventos' },
        { id: 'FP_RELEASE_FB01', label: 'Release Event FB01', sub: 'Eventos' },
        { id: 'FP_RELEASE_FB02', label: 'Release Event FB02', sub: 'Eventos' },
        { id: 'FP_RELEASE_FB03', label: 'Release Event FB03', sub: 'Eventos' },
        { id: 'FP_RELEASE_FB04', label: 'Release Event FB04', sub: 'Eventos' },
        { id: 'FP_RELEASE_FB05', label: 'Release Event FB05', sub: 'Eventos' },
        { id: 'FP_RELEASE_FB06', label: 'Release Event FB06', sub: 'Eventos' },
        { id: 'FP_RELEASE_FB07', label: 'Release Event FB07', sub: 'Eventos' },
        { id: 'FP_RELEASE_FB08', label: 'Release Event FB08', sub: 'Eventos' },
        { id: 'FP_RELEASE_FB09', label: 'Release Event FB09', sub: 'Eventos' },
        { id: 'FP_RELEASE_FB10', label: 'Release Event FB10', sub: 'Eventos' },
        { id: 'FP_RELEASE_FB11', label: 'Release Event FB11', sub: 'Eventos' },
        { id: 'FP_RELEASE_FB12', label: 'Release Event FB12', sub: 'Eventos' },
        { id: 'FP_RELEASE_ST02', label: 'Release Event ST02', sub: 'Eventos' },
        { id: 'FP_RELEASE_FS13_14', label: 'Release Event FS13/FS14', sub: 'Eventos' }
      ] },
    ]
  },
  {
    category: 'Store Events',
    items: [
      {
        id: 'RE_FOLDER',
        label: 'Release Events',
        sub: 'Eventos',
        locked: false,
        subItems: [
          { id: 'FP_RELEASE_FB01', label: 'Release Event FB01', sub: 'FB01' },
          { id: 'FP_RELEASE_FB02', label: 'Release Event FB02', sub: 'FB02' },
          { id: 'FP_RELEASE_FB03', label: 'Release Event FB03', sub: 'FB03' },
          { id: 'FP_RELEASE_FB04', label: 'Release Event FB04', sub: 'FB04' },
          { id: 'FP_RELEASE_FB05', label: 'Release Event FB05', sub: 'FB05' },
          { id: 'FP_RELEASE_FB06', label: 'Release Event FB06', sub: 'FB06' },
          { id: 'FP_RELEASE_FB07', label: 'Release Event FB07', sub: 'FB07' },
          { id: 'FP_RELEASE_FB08', label: 'Release Event FB08', sub: 'FB08' },
          { id: 'FP_RELEASE_FB09', label: 'Release Event FB09', sub: 'FB09' },
          { id: 'FP_RELEASE_FB10', label: 'Release Event FB10', sub: 'FB10' },
          { id: 'FP_RELEASE_FB11', label: 'Release Event FB11', sub: 'FB11' },
          { id: 'FP_RELEASE_FB12', label: 'Release Event FB12', sub: 'FB12' },
          { id: 'FP_RELEASE_ST02', label: 'Release Event ST02', sub: 'ST02' },
          { id: 'FP_RELEASE_FS13_14', label: 'Release Event FS13/FS14', sub: 'FS13/FS14' },
          { id: 'RE_SB01_FOLDER', label: 'Release Event SB01', sub: 'SB01' },
          { id: 'RE_SB02_FOLDER', label: 'Release Event SB02', sub: 'SB02' }
        ]
      },
      {
        id: 'TP_FOLDER_MAIN',
        label: 'Tournament Packs',
        sub: 'Eventos',
        locked: false,
        subItems: [
          { 
            id: 'TP01_FOLDER', 
            label: 'Tournament Pack 01', 
            sub: 'TP01', 
            subItems: [
              { id: 'TP01_NORMAL_VIEW', label: 'Tournament Pack 01 (Normal)', sub: 'Normal' },
              { id: 'TP01_WINNER_VIEW', label: 'Tournament Pack 01 (Winner)', sub: 'Winner' }
            ]
          },
          { 
            id: 'TP02_FOLDER', 
            label: 'Tournament Pack 02', 
            sub: 'TP02',
            subItems: [
              { id: 'TP02_NORMAL_VIEW', label: 'Tournament Pack 02 (Normal)', sub: 'Normal' },
              { id: 'TP02_WINNER_VIEW', label: 'Tournament Pack 02 (Winner)', sub: 'Winner' }
            ]
          },
          { 
            id: 'TP03_FOLDER', 
            label: 'Tournament Pack 03', 
            sub: 'TP03',
            subItems: [
              { id: 'TP03_NORMAL_VIEW', label: 'Tournament Pack 03 (Normal)', sub: 'Normal' },
              { id: 'TP03_WINNER_VIEW', label: 'Tournament Pack 03 (Winner)', sub: 'Winner' }
            ]
          },
          { 
            id: 'TP04_FOLDER', 
            label: 'Tournament Pack 04', 
            sub: 'TP04',
            subItems: [
              { id: 'TP04_NORMAL_VIEW', label: 'Tournament Pack 04 (Normal)', sub: 'Normal' },
              { id: 'TP04_WINNER_VIEW', label: 'Tournament Pack 04 (Winner)', sub: 'Winner' }
            ]
          },
          {
            id: 'TP05_FOLDER',
            label: 'Tournament Pack 05',
            sub: 'TP05',
            subItems: [
              { id: 'TP05_NORMAL_VIEW', label: 'Tournament Pack 05 (Normal)', sub: 'Normal' },
              { id: 'TP05_WINNER_VIEW', label: 'Tournament Pack 05 (Winner)', sub: 'Winner' }
            ]
          },
          {
            id: 'TP06_FOLDER',
            label: 'Tournament Pack 06',
            sub: 'TP06',
            subItems: [
              { id: 'TP06_NORMAL_VIEW', label: 'Tournament Pack 06 (Normal)', sub: 'Normal' },
              { id: 'TP06_WINNER_VIEW', label: 'Tournament Pack 06 (Winner)', sub: 'Winner' }
            ]
          },
          {
            id: 'TP07_FOLDER',
            label: 'Tournament Pack 07',
            sub: 'TP07',
            subItems: [
              { id: 'TP07_NORMAL_VIEW', label: 'Tournament Pack 07 (Normal)', sub: 'Normal' },
              { id: 'TP07_WINNER_VIEW', label: 'Tournament Pack 07 (Winner)', sub: 'Winner' }
            ]
          },
          {
            id: 'TP08_FOLDER',
            label: 'Tournament Pack 08',
            sub: 'TP08',
            subItems: [
              { id: 'TP08_NORMAL_VIEW', label: 'Tournament Pack 08 (Normal)', sub: 'Normal' },
              { id: 'TP08_WINNER_VIEW', label: 'Tournament Pack 08 (Winner)', sub: 'Winner' }
            ]
          },
          {
            id: 'TP09_FOLDER',
            label: 'Tournament Pack 09',
            sub: 'TP09',
            subItems: [
              { id: 'TP09_NORMAL_VIEW', label: 'Tournament Pack 09 (Normal)', sub: 'Normal' },
              { id: 'TP09_WINNER_VIEW', label: 'Tournament Pack 09 (Winner)', sub: 'Winner' }
            ]
          },
          {
            id: 'TP10_FOLDER',
            label: 'Tournament Pack 10',
            sub: 'TP10',
            subItems: [
              { id: 'TP10_NORMAL_VIEW', label: 'Tournament Pack 10', sub: 'Normal' }
            ]
          },
          {
            id: 'TP11_FOLDER',
            label: 'Tournament Pack 11',
            sub: 'TP11',
            subItems: [
              { id: 'TP11_NORMAL_VIEW', label: 'Tournament Pack 11', sub: 'Normal' }
            ]
          },
          {
            id: 'TP12_FOLDER',
            label: 'Tournament Pack 12',
            sub: 'TP12',
            subItems: [
              { id: 'TP12_NORMAL_VIEW', label: 'Tournament Pack 12', sub: 'Normal' }
            ]
          },
          {
            id: 'TP13_FOLDER',
            label: 'Tournament Pack 13',
            sub: 'TP13',
            subItems: [
              { id: 'TP13_NORMAL_VIEW', label: 'Tournament Pack 13', sub: 'Normal' }
            ]
          }
        ]
      },
      {
        id: 'UB_FOLDER_MAIN',
        label: 'Ultimate Battle',
        sub: 'Eventos',
        locked: false,
        subItems: [
          {
            id: 'UB_2024_FOLDER',
            label: 'Ultimate Battle 2024',
            sub: '2024',
            subItems: [
              { id: 'UB24-1', label: 'Ultimate Battle 2024 VOL 1', sub: 'Vol.1' },
              { id: 'UB24-2', label: 'Ultimate Battle 2024 VOL 2', sub: 'Vol.2' },
              { id: 'UB24-3', label: 'Ultimate Battle 2024 VOL 3', sub: 'Vol.3' }
            ]
          },
          {
            id: 'UB_2025_FOLDER',
            label: 'Ultimate Battle 2025',
            sub: '2025',
            subItems: [
              { id: 'UB25-1', label: 'Ultimate Battle 2025 VOL 1', sub: 'Vol.1' },
              { id: 'UB25-2', label: 'Ultimate Battle 2025 VOL 2', sub: 'Vol.2' },
              { id: 'UB25-4', label: 'Ultimate Battle 2025 VOL 4', sub: 'Vol.4' },
              { id: 'UB25-5', label: 'Ultimate Battle 2025 VOL 5', sub: 'Vol.5' }
            ]
          },
          {
            id: 'UB_2026_FOLDER',
            label: 'Ultimate Battle 2026',
            sub: '2026',
            subItems: [
              { id: 'UB26-1', label: 'Ultimate Battle 2026 VOL 1', sub: 'Vol.1' },
              { id: 'UB26-2', label: 'Ultimate Battle 2026 VOL 2', sub: 'Vol.2' },
              { id: 'UB26-3', label: 'Ultimate Battle 2026 VOL 3', sub: 'Vol.3' },
              { id: 'UB26-4', label: 'Ultimate Battle 2026 VOL 4', sub: 'Vol.4' }
            ]
          },
          {
            id: 'UB_2027_FOLDER',
            label: 'Ultimate Battle 2027',
            sub: '2027',
            subItems: [
              { id: 'UB27-1', label: 'Ultimate Battle 2027 VOL 1', sub: 'Vol.1' }
            ]
          }
        ]
      },
      {
        id: 'SPECIAL_EVENTS_FOLDER',
        label: 'Special Events',
        sub: 'Eventos',
        locked: false,
        subItems: [
          { id: '1ST_ANNIV_FOLDER', label: '1st Anniversary Event', sub: 'Anniv' },
          { 
            id: '40TH_ANNIV_FOLDER_MAIN', 
            label: '40th Anniversary Event', 
            sub: 'Anniv',
            subItems: [
              { 
                id: '40TH_ANNIV_VOL1_FOLDER', 
                label: 'Vol. 1', 
                sub: 'Vol. 1',
                subItems: [
                  { id: '40TH_ANNIV_FOLDER', label: '40th Anniversary Event Vol.1', sub: 'Event' },
                  { id: 'LP01_FOLDER', label: 'Limited Pack Manga Version 01', sub: 'Manga' }
                ]
              },
              { 
                id: '40TH_ANNIV_VOL2_FOLDER', 
                label: 'Vol. 2', 
                sub: 'Vol. 2',
                subItems: [
                  { id: '40TH_ANNIV_V2', label: '40th Anniversary Event Vol.2', sub: 'Event' },
                  { id: 'LP02_FOLDER', label: 'Limited Pack Manga Version 02', sub: 'Manga' }
                ]
              }
            ]
          }
        ]
      },
      {
        id: 'BCG_FEST_FOLDER',
        label: 'Bandai Card Games Fest',
        sub: 'Eventos',
        locked: false,
        subItems: [
          { id: 'BCG_FEST_24', label: 'Bandai Card Games Fest 24-25', sub: '24-25' },
          { id: 'BCG_FEST_25', label: 'Bandai Card Games Fest 25-26', sub: '25-26' },
          { id: 'BCG_FEST_26', label: 'Bandai Card Games Fest 26-27', sub: '26-27' }
        ]
      }
    ]
  },
  {
    category: 'Championship',
    items: [
      { 
        id: 'CH2024_FOLDER', 
        label: 'Championship 2024', 
        sub: 'Championship', 
        locked: false,
        subItems: [
          {
            id: 'CH2024_W1_FOLDER',
            label: 'Championship 2024 Wave 1',
            sub: 'Wave 1',
            subItems: [
              { id: 'CP01_NORMAL_VIEW', label: 'Championship Pack 01 (Normal)', sub: 'Normal' },
              { id: 'CP01_ALT_VIEW', label: 'Championship Pack 01 (Alt)', sub: 'Alt' },
              { id: 'CP_W1', label: 'Top Cards', sub: 'Top' }
            ]
          },
          {
            id: 'CH2024_W2_FOLDER',
            label: 'Championship 2024 Wave 2',
            sub: 'Wave 2',
            subItems: [
              { id: 'CP02_NORMAL_VIEW', label: 'Championship Pack 02 (Normal)', sub: 'Normal' },
              { id: 'CP02_ALT_VIEW', label: 'Championship Pack 02 (Alt)', sub: 'Alt' },
              { id: 'CP_W2', label: 'Top Cards', sub: 'Top' }
            ]
          },
          {
            id: 'CH2024_FINALS_FOLDER',
            label: 'Championship 2024 Finals',
            sub: 'Finals',
            subItems: [
              { id: 'CP03_NORMAL_VIEW', label: 'Championship Pack 03 (Normal)', sub: 'Normal' },
              { id: 'CP03_ALT_VIEW', label: 'Championship Pack 03 (Alt)', sub: 'Alt' },
              { id: 'SP01_NORMAL_VIEW', label: 'Selection Pack 01 (Normal)', sub: 'Normal' },
              { id: 'SP01_ALT_VIEW', label: 'Selection Pack 01 (Alt)', sub: 'Alt' },
              { id: 'TR_FINALS_24', label: 'Finals 2024 Trophy Cards', sub: 'Trophy' }
            ]
          },
          { id: 'TR_GRAND_FINALS_24', label: 'Grand Finals 2024 Trophy Cards', sub: 'Grand Finals' }
        ]
      },
      { 
        id: 'CH2025_FOLDER', 
        label: 'Championship 2025', 
        sub: 'Championship', 
        locked: false,
        subItems: [
          {
            id: 'CH25_W1_FOLDER',
            label: 'Championship 2025 Wave 1',
            sub: 'Wave 1',
            subItems: [
              { id: 'LP25_01_NORMAL', label: 'Limited Pack Vol. 1 (Normal)', sub: 'Normal' },
              { id: 'LP25_01_WINNER', label: 'Limited Pack Vol. 1 (Winner)', sub: 'Winner' },
              { id: 'CP25_W1_TOP', label: 'Wave 1 Top Cards', sub: 'Top' },
              { id: 'ACC25_W1', label: 'Wave 1 Accessories', sub: 'Eventos' }
            ]
          },
          {
            id: 'CH25_W2_FOLDER',
            label: 'Championship 2025 Wave 2',
            sub: 'Wave 2',
            subItems: [
              { id: 'LP25_02_NORMAL', label: 'Limited Pack Vol. 2 (Normal)', sub: 'Normal' },
              { id: 'LP25_02_WINNER', label: 'Limited Pack Vol. 2 (Winner)', sub: 'Winner' },
              { id: 'CP25_W2_TOP', label: 'Wave 2 Top Cards', sub: 'Top' },
              { id: 'ACC25_W2', label: 'Wave 2 Accessories', sub: 'Eventos' }
            ]
          },
          {
            id: 'CH25_FINALS_FOLDER',
            label: 'Championship 2025 Finals',
            sub: 'Finals',
            subItems: [
              { id: 'CH25_FINALS_TOP', label: 'Finals Top Cards', sub: 'Top' },
              { id: 'CH25_FINALS_TROPHY', label: 'Finals Trophy Cards', sub: 'Trophy' },
              { id: 'CH25_FINALS_ACC', label: 'Finals Accessories', sub: 'Eventos' }
            ]
          },
          {
            id: 'CH25_GFINALS_FOLDER',
            label: 'Championship 2025 Grand Finals',
            sub: 'Grand Finals',
            subItems: [
              { id: 'CH25_GFINALS_TROPHY', label: 'Grand Finals Trophy Cards', sub: 'Trophy' },
              { id: 'CH25_GFINALS_ACC', label: 'Grand Finals Accessories', sub: 'Eventos' }
            ]
          }
        ]
      },
      {
        id: 'CH2026_FOLDER',
        label: 'Championship 26-27',
        sub: 'Championship',
        locked: false,
        subItems: [
          {
            id: 'CH26_W1_FOLDER',
            label: 'Championship 26-27 Wave 1',
            sub: 'Wave 1',
            subItems: [
              { id: 'LP26_W1_VIEW', label: 'Limited Pack 26/27 Wave 1', sub: 'Limited Pack' },
              { id: 'CH26_W1_TOP_VIEW', label: 'Wave 1 Top Cards', sub: 'Top' },
              { id: 'CH26_W1_ACC_VIEW', label: 'Wave 1 Accessories', sub: 'Playmat' }
            ]
          },
          {
            id: 'CH26_W2_FOLDER',
            label: 'Championship 26-27 Wave 2',
            sub: 'Wave 2',
            subItems: [
              { id: 'LP26_W2_VIEW', label: 'Limited Pack 26/27 Wave 2', sub: 'Limited Pack' },
              { id: 'CH26_W2_TOP_VIEW', label: 'Wave 2 Top Cards', sub: 'Top' },
              { id: 'CH26_W2_ACC_VIEW', label: 'Wave 2 Accessories', sub: 'Playmat' }
            ]
          },
          {
            id: 'CH26_FINALS_FOLDER',
            label: 'Championship 26-27 Finals',
            sub: 'Finals',
            subItems: [
              { id: 'CH26_FINALS_TOP', label: 'Finals Top & Participation Cards', sub: 'Top' },
              { id: 'CH26_FINALS_TROPHY', label: 'Finals Trophy Cards', sub: 'Trophy' },
              { id: 'CH26_FINALS_ACC', label: 'Finals Accessories', sub: 'Eventos' }
            ]
          },
          {
            id: 'CH26_GFINALS_FOLDER',
            label: 'Championship 26-27 Grand Finals',
            sub: 'Grand Finals',
            subItems: [
              { id: 'CH26_GFINALS_TROPHY', label: 'Grand Finals Trophy & Participation', sub: 'Trophy' },
              { id: 'CH26_GFINALS_ACC', label: 'Grand Finals Accessories', sub: 'Eventos' }
            ]
          },
          { id: 'CH26_GOLDEN_V2_VIEW', label: 'Golden Card 2026 Vol.2', sub: 'Championship' }
        ]
      }
    ]
  },
  {
    category: 'Coleccionismo',
    items: [
      {
        id: 'ANNIVERSARY_FOLDER',
        label: 'Anniversary Set',
        sub: 'Anniversary',
        locked: false,
        subItems: [
          { id: 'AS2025', label: '1st Anniversary Set', sub: 'Premium' },
          { id: 'AS2026', label: '2nd Anniversary Set', sub: 'Premium' },
        ]
      },
      {
        id: 'SLEEVES_FOLDER',
        label: 'Sleeves',
        sub: 'Accessories',
        locked: false,
        subItems: [
          { id: 'SL-CH-W1', label: 'Championship 2024 Wave 1', sub: 'Eventos', locked: false },
          { id: 'SL-CH-W2', label: 'Championship 2024 Wave 2', sub: 'Eventos', locked: false },
          { id: 'SL-CH25-W1', label: 'Championship 2025 Wave 1 Sleeve', sub: 'Eventos', locked: false },
          { id: 'SL-CH25-W2', label: 'Championship 2025 Wave 2 Sleeve', sub: 'Eventos', locked: false },
          { id: 'SL01', label: 'OFFICIAL CARD SLEEVES 01', sub: 'Accessories', locked: false },
          { id: 'SL02', label: 'OFFICIAL CARD SLEEVES 02', sub: 'Accessories', locked: false },
          { id: 'SL03', label: 'OFFICIAL CARD SLEEVES 03', sub: 'Accessories', locked: false },
          { id: 'SL04', label: 'OFFICIAL CARD SLEEVES 04', sub: 'Accessories', locked: false },
          { id: 'SL-ILL', label: 'OFFICIAL CARD SLEEVES -ILLUSTRATIONS-', sub: 'Accessories', locked: false },
          { id: 'SL-ILL-SP', label: 'OFFICIAL CARD SLEEVES -ILLUSTRATIONS- Special', sub: 'Accessories', locked: false },
          { id: 'SL-LTD02-GOKU', label: 'Official Card Sleeves Limited Edition 02 - Son Goku Gold', sub: 'Accessories', locked: false },
          { id: 'SL-LTD02-SHENRON', label: 'Official Card Sleeves Limited Edition 02 - Shenron', sub: 'Accessories', locked: false },
          { id: 'SL-LTD03-BULMA', label: 'Official Card Sleeves Limited Edition 03 - Bulma', sub: 'Accessories', locked: false },
          { id: 'SL-LTD04-GOKU', label: 'Official Card Sleeves Limited Edition 04 - Son Goku', sub: 'Accessories', locked: false },
          { id: 'SL-LTD05-BROLY', label: 'Official Card Sleeve Limited Edition 05 - Broly', sub: 'Accessories', locked: false },
          { id: 'SL-LTD06-VEGETA', label: 'Official Card Sleeve Limited Edition 06 - Vegeta', sub: 'Accessories', locked: false },
        ]
      },
      {
        id: 'PLAYMATS_FOLDER',
        label: 'Playmats',
        sub: 'Accessories',
        locked: false,
        subItems: [
          { id: 'PM-CH-FINALS24', label: 'Finals 2024 Playmat', sub: 'Eventos', locked: false },
          { id: 'PM-CH-GF24', label: 'Grand Finals 2024 Playmat', sub: 'Eventos', locked: false },
          { id: 'PM-CH-W1', label: 'Championship 2024 Wave 1', sub: 'Eventos', locked: false },
          { id: 'PM-CH-W2', label: 'Championship 2024 Wave 2', sub: 'Eventos', locked: false },
          { id: 'PM-CH25-W1', label: 'Championship 2025 Wave 1 Playmat', sub: 'Eventos', locked: false },
          { id: 'PM-CH25-W2', label: 'Championship 2025 Wave 2 Playmat', sub: 'Eventos', locked: false },
          { id: 'PM-CH-FINALS25', label: 'Finals 2025 Playmat', sub: 'Eventos', locked: false },
          { id: 'PM-CH-GF25', label: 'Grand Finals 2025 Playmat', sub: 'Eventos', locked: false },
          { id: 'PM-CH26-W1', label: 'Championship 26-27 Wave 1 Playmat', sub: 'Eventos', locked: false },
          { id: 'PM-CH26-W2', label: 'Championship 26-27 Wave 2 Playmat', sub: 'Eventos', locked: false },
          { id: 'PM-CH-FINALS26', label: 'Finals 26-27 Playmat', sub: 'Eventos', locked: false },
          { id: 'PM-CH-GF26', label: 'Grand Finals 26-27 Playmat', sub: 'Eventos', locked: false },
          { id: 'PM-CH-GF26-DIG', label: 'Digital Grand Finals 26-27 Playmat', sub: 'Eventos', locked: false },
          { id: 'PM-JUDGE-2026', label: 'Fusion World Judge Playmat 2026', sub: 'Eventos', locked: false },
          { id: 'PM01', label: 'OFFICIAL PLAYMAT & CARD SET Limited Edition 01', sub: 'Accessories', locked: false },
          { id: 'PM02', label: 'Official Playmat 40th Anniversary ver.', sub: 'Accessories', locked: false },
          { id: 'PM03', label: 'OFFICIAL PLAYMAT & CARD SET Limited Edition 02', sub: 'Accessories', locked: false },
        ]
      },
      {
        id: 'PREMIUM_COLLECTION_FOLDER',
        label: 'Premium Card Collection',
        sub: 'Premium',
        locked: false,
        subItems: [
          { id: 'PCC01', label: 'Premium Card Collection Vol.1', sub: 'Premium', locked: false },
          { id: 'PCC02', label: 'Premium Card Collection Vol.2', sub: 'Premium', locked: false },
          { id: 'PCC03', label: 'Premium Card Collection Vol.3', sub: 'Premium', locked: false }
        ]
      },
      {
        id: 'JUDGE_PACKS_FOLDER',
        label: 'Judge Packs',
        sub: 'Eventos',
        locked: false,
        subItems: [
          { id: 'JSP01', label: 'Judge Store Pack 01', sub: 'Store', locked: false },
          { id: 'JSP02', label: 'Judge Store Pack 02', sub: 'Store', locked: false },
          { id: 'JSP03', label: 'Judge Store Pack 03', sub: 'Store', locked: false },
          { id: 'JSP04', label: 'Judge Store Pack 04', sub: 'Store', locked: false },
          { id: 'JSP05', label: 'Judge Store Pack 05', sub: 'Store', locked: false },
          { id: 'JEP01', label: 'Judge Event Pack 01', sub: 'Event', locked: false },
          { id: 'JEP02', label: 'Judge Event Pack 02', sub: 'Event', locked: false },
          { id: 'JEP03', label: 'Judge Event Pack 03', sub: 'Event', locked: false },
          { id: 'JEP04', label: 'Judge Event Pack 04', sub: 'Event', locked: false },
          { id: 'JEP05', label: 'Judge Event Pack 05', sub: 'Event', locked: false },
          { id: 'JEM01', label: 'Energy Marker Pack – Judge Edition 01', sub: 'Judge', locked: false },
        ]
      },
      {
        id: 'CARD_CASE_FOLDER',
        label: 'Card Case',
        sub: 'Accessories',
        locked: false,
        subItems: [
          { id: 'CC-BARDOCK', label: 'Official Card Case Sleeves Set 01 - Bardock', sub: 'Accessories', locked: false },
          { id: 'CC-VEGITO', label: 'Official Card Case Sleeves Set 02 - Vegito', sub: 'Accessories', locked: false },
          { id: 'CC-GOGETA', label: 'Official Card Case Sleeves Set 03 - Gogeta', sub: 'Accessories', locked: false },
          { id: 'CC-BROLY', label: 'Official Card Case Sleeves Set 04 - Broly', sub: 'Accessories', locked: false },
          { id: 'ACS01', label: 'OFFICIAL ACCESSORIES SET 01 - Son Goku vs Frieza', sub: 'Accessories', locked: false },
          { id: 'ACS02', label: 'OFFICIAL ACCESSORIES SET 02 - Vegito', sub: 'Accessories', locked: false },
        ]
      }
    ]
  }
];

// Card catalog data is dynamically loaded per format via src/utils/catalogLoader.ts
import { initGA, trackPageView, trackEvent } from './utils/analytics';

// --- Types ---
const translations = {
  es: {
    home: 'Inicio',
    collection: 'Colección',
    wants: 'Listas Wants',
    stats: 'Estadísticas',
    profile: 'Perfil',
    career: 'Carrera',
    welcome: '¡Bienvenido!',
    modeLabel: 'Preferencia de Colección',
    collector: 'Coleccionista',
    player: 'Jugador',
    collectorDesc: 'Objetivo de 1 unidad por carta.',
    playerDesc: 'Objetivo de playsets (4 copias).',
    searchPlaceholder: 'Buscar carta...',
    search: 'Buscar',
    recentAdded: 'Últimas añadidas',
    last7days: 'Últimos 7 días',
    exploreCollections: 'Explorar Colecciones',
    mostCompletedSet: 'Set más completo',
    completionProgress: 'Progreso de Colección',
    uniqueCards: 'Cartas Únicas',
    copies: 'Copias del Playset',
    totalTarget: 'Objetivo Total',
    distributionByType: 'Distribución por Tipo',
    distributionByRarity: 'Distribución por Rareza',
    topCollections: 'Top Colecciones',
    generalStats: 'Estadísticas Generales',
    colorProgress: 'Progreso por Color',
    raritiesFound: 'Rarezas Encontradas',
    alternatives: 'Versiones Alternativas',
    showAlternatives: 'Mostrar Alternativas',
    allAlternatives: 'Todas las alternativas',
    ownedFilter: 'Propiedad',
    allCards: 'Todas',
    onlyOwned: 'Tengo',
    onlyNotOwned: 'No tengo',
    language: 'Idioma',
    sendFeedback: 'Enviar Feedback',
    logout: 'Cerrar Sesión',
    donateTitle: 'Apoyar el proyecto',
    donateDesc: 'Ayúdame a mantener la app y añadir nuevas funciones',
    sponsorLabel: 'Patrocinador oficial',
    visitSponsor: 'Visitar montalfan.com',
    syncOfficial: 'Sincronizando con la web oficial...',
    thanksFeedback: '¡Gracias por tu feedback!',
    statusOk: 'Conectado',
    statusOffline: 'Desconectado',
    filters: 'Filtros y Orden',
    apply: 'APLICAR FILTROS',
    sortBy: 'Ordenar por',
    collectionNumber: 'Nº Colección',
    highestValue: 'Mayor Valor',
    nameAZ: 'Nombre A-Z',
    noCardsFound: 'No se encontraron cartas con estos filtros',
    clearFilters: 'Limpiar filtros',
    allCollections: 'Todas las Colecciones',
    seeAll: 'Ver todo el catálogo',
    flipCard: 'GIRAR CARTA (DESPERTAR)',
    quantity: 'Cantidad',
    currentSet: 'Set Actual',
    viewDetails: 'VER DETALLES',
    hideDetails: 'OCULTAR DETALLES',
    type: 'Tipo',
    banned: 'Baneada',
    bannedBO1: 'Baneada (BO1)',
    limited: 'Limitada',
    errata: 'Errateada',
    bannedSince: 'desde',
    includedInSet: 'Incluida en el set',
    obtainedIn: 'Se obtiene en',
    availableFrom: 'Disponible desde',
    legalStatusLabel: 'Estado Legal',
    changelog: 'Novedades',
    viewLatestChanges: 'Ver últimos cambios',
    changelogTitle: 'Últimas Actualizaciones',
    changelogSubtitle: 'Explora las mejoras técnicas recientes',
    close: 'Cerrar',
    color: 'Color',
    onboardingSub: '¿Cómo quieres gestionar tu colección de Dragon Ball Super?',
    changeCollection: 'Cambiar Colección',
    changeToGrid: 'Cambiar a Cuadrícula',
    changeToList: 'Cambiar a Lista',
    completed: 'Completado',
    remaining: 'Restante',
    cardNo: 'Nº Carta',
    cardsLabel: 'cartas',
    achievements: 'Logros',
    achievementUnlocked: '¡Logro Desbloqueado!',
    noAchievements: 'Aún no has conseguido ningún logro. ¡Sigue coleccionando!',
    unique: 'Único',
    tiered: 'Progreso',
    viewAchievement: 'Detalles del Logro',
    unlockedAt: 'Desbloqueado el',
    secretAchievement: 'Logro Secreto',
    secretAchievementDesc: 'Este logro es una sorpresa. ¡Sigue coleccionando para descubrirlo!',
    achievementStats: 'Estadísticas de Logros',
    visibleAchievements: 'Visibles',
    hiddenAchievements: 'Ocultos',
    totalAchievements: 'Total',
    sourceOrigin: 'Procedencia',
    viewOfficialErrata: 'Consultar Erratas Oficiales',
    viewOfficialBannedList: 'Ver lista oficial de baneos/limites',
    colorNames: {
      Red: 'Rojo',
      Blue: 'Azul',
      Green: 'Verde',
      Yellow: 'Amarillo',
      Black: 'Negro',
      Multi: 'Multicolor',
      White: 'Blanco'
    },
    typeNames: {
      Leader: 'Leader',
      Battle: 'Battle',
      Extra: 'Extra',
      'Energy Marker': 'Energy Marker',
      'Leader Rare': 'Leader Rare',
      'Marker': 'Energy Marker',
      'Accessory': 'Accesorio',
      'Token': 'Ficha'
    }
  },
  en: {
    home: 'Home',
    collection: 'Collection',
    wants: 'Wants Lists',
    stats: 'Statistics',
    profile: 'Profile',
    career: 'Career',
    welcome: 'Welcome!',
    modeLabel: 'Collection Preference',
    collector: 'Collector',
    player: 'Player',
    collectorDesc: 'Objective of 1 unit per card.',
    playerDesc: 'Objective of playsets (4 copies).',
    searchPlaceholder: 'Search card...',
    search: 'Search',
    recentAdded: 'Recently added',
    last7days: 'Last 7 days',
    exploreCollections: 'Explore Collections',
    mostCompletedSet: 'Most completed set',
    completionProgress: 'Collection Progress',
    uniqueCards: 'Unique Cards',
    copies: 'Playset Copies',
    totalTarget: 'Total Target',
    distributionByType: 'Distribution by Type',
    distributionByRarity: 'Distribution by Rarity',
    topCollections: 'Top Collections',
    generalStats: 'General Statistics',
    colorProgress: 'Progress by Color',
    raritiesFound: 'Rarities Found',
    alternatives: 'Alternative Versions',
    showAlternatives: 'Show Alternatives',
    allAlternatives: 'All alternatives',
    ownedFilter: 'Ownership',
    allCards: 'All',
    onlyOwned: 'Owned',
    onlyNotOwned: 'Not Owned',
    language: 'Language',
    sendFeedback: 'Send Feedback',
    logout: 'Logout',
    donateTitle: 'Support the project',
    donateDesc: 'Help me maintain the app and add new features',
    sponsorLabel: 'Official sponsor',
    visitSponsor: 'Visit montalfan.com',
    syncOfficial: 'Syncing with official website...',
    thanksFeedback: 'Thanks for your feedback!',
    statusOk: 'Connected',
    statusOffline: 'Disconnected',
    filters: 'Filters & Order',
    apply: 'APPLY FILTERS',
    sortBy: 'Sort by',
    collectionNumber: 'Collection No.',
    highestValue: 'Highest Value',
    nameAZ: 'Name A-Z',
    noCardsFound: 'No cards found with these filters',
    clearFilters: 'Clear filters',
    allCollections: 'All Collections',
    seeAll: 'See all catalog',
    flipCard: 'FLIP CARD (AWAKEN)',
    quantity: 'Quantity',
    currentSet: 'Current Set',
    viewDetails: 'VIEW DETAILS',
    hideDetails: 'HIDE DETAILS',
    type: 'Type',
    banned: 'Banned',
    bannedBO1: 'Banned (BO1)',
    limited: 'Limited',
    errata: 'Errata',
    bannedSince: 'since',
    includedInSet: 'Included in set',
    obtainedIn: 'Obtained in',
    availableFrom: 'Available from',
    legalStatusLabel: 'Legal Status',
    changelog: 'Changelog',
    viewLatestChanges: 'View latest changes',
    changelogTitle: 'Latest Updates',
    changelogSubtitle: 'Explore recent technical improvements',
    close: 'Close',
    color: 'Color',
    onboardingSub: 'How do you want to manage your Dragon Ball Super collection?',
    changeCollection: 'Change Collection',
    changeToGrid: 'Change to Grid',
    changeToList: 'Change to List',
    completed: 'Completed',
    remaining: 'Remaining',
    cardNo: 'Card No.',
    cardsLabel: 'cards',
    achievements: 'Achievements',
    achievementUnlocked: 'Achievement Unlocked!',
    noAchievements: 'You haven\'t earned any achievements yet. Keep collecting!',
    unique: 'Unique',
    tiered: 'Ranked',
    viewAchievement: 'Achievement Details',
    unlockedAt: 'Unlocked on',
    secretAchievement: 'Secret Achievement',
    secretAchievementDesc: 'This achievement is a surprise. Keep collecting to discover it!',
    achievementStats: 'Achievement Statistics',
    visibleAchievements: 'Visible',
    hiddenAchievements: 'Hidden',
    totalAchievements: 'Total',
    sourceOrigin: 'Origin',
    viewOfficialErrata: 'View Official Erratas',
    viewOfficialBannedList: 'View official banned/limited list',
    colorNames: {
      Red: 'Red',
      Blue: 'Blue',
      Green: 'Green',
      Yellow: 'Yellow',
      Black: 'Black',
      Multi: 'Multicolor',
      White: 'White'
    },
    typeNames: {
      Leader: 'Leader',
      Battle: 'Battle',
      Extra: 'Extra',
      'Energy Marker': 'Energy Marker',
      'Leader Rare': 'Leader Rare',
      'Marker': 'Energy Marker',
      'Accessory': 'Accessory',
      'Token': 'Token'
    }
  }
};

interface ExpansionItem {
  id: string;
  label: string;
  sub: string;
  locked?: boolean;
  isSubItem?: boolean;
  isGiant?: boolean;
  subItems?: ExpansionItem[];
}

interface ExpansionGroup {
  category: string;
  items: ExpansionItem[];
}

interface Card {
  id: string;
  index: number;
  name: string;
  cardNumber: string;
  rarity: string;
  type: string;
  color: string;
  expansion: string;
  imageUrl: string;
  backImageUrl?: string;
  isFoil?: boolean;
  legalStatus?: 'Banned' | 'Limited' | 'Errata' | 'Banned (BO1)';
  legalDate?: string;
  sourceProduct?: string;
  releaseDate?: string;
  description?: string;
  sourceUrl?: string;
  traits?: string;
  skill?: string;
  power?: string;
  energy?: string;
  comboEnergy?: string;
  comboPower?: string;
  character?: string;
  era?: string;
  specialTrait?: string;
  backPower?: string;
  backCharacter?: string;
  backEra?: string;
  backSpecialTrait?: string;
  backSkill?: string;
}

interface InventoryItem {
  id: string;
  cardId: string;
  quantity: number;
  ownerId: string;
  addedAt?: any;
}

interface MatchRecord {
  id?: string;
  ownerId: string;
  date: string;
  leaderId: string;
  leaderColor: string;
  opponentLeader: string;
  opponentColor: string;
  tournamentType: string;
  result: 'win' | 'loss' | 'draw';
  notes?: string;
  myDecklist?: string;
  oppDecklist?: string;
  gameType: 'masters' | 'fusion';
  createdAt?: any;
}

interface WantsList {
  id: string;
  ownerId: string | null;
  name: string;
  description?: string;
  cardIds: string[];
  acquiredCardIds: string[];
  cardQuantities?: Record<string, number>;
  acquiredQuantities?: Record<string, number>;
  isPublic?: boolean;
  gameType?: 'masters' | 'fusion' | string;
  createdAt?: any;
  updatedAt?: any;
}

interface UserAchievement {
  id: string;
  achievementId: string;
  ownerId: string;
  unlockedAt: any;
  currentProgress?: number;
  currentTier?: number;
  isSeen?: boolean;
}

interface AchievementDef {
  id: string;
  title: Record<'es' | 'en', string>;
  description: Record<'es' | 'en', string>;
  icon: string;
  type: 'unique' | 'tiered';
  category: string;
  subCategory?: string;
  hidden?: boolean;
  rarity?: MedalRarity;
  hint?: Record<'es' | 'en', string>;
  radarHint?: Record<'es' | 'en', string>;
  rewardTitle?: Record<'es' | 'en', string>;
  requiredCardIds?: string[];
  setId?: string;
  tiers?: { goal: number; title: Record<'es' | 'en', string> }[];
  check: (cards: Card[], inventory: InventoryItem[], inventoryMap: Map<string, number>) => { earned: boolean; progress?: number; tier?: number };
}

const SET_METADATA: Record<string, { sourceProduct: string; releaseDate?: string; description?: string; sourceUrl?: string }> = {
  'BT1': { sourceProduct: 'Galactic Battle', releaseDate: '28 de julio de 2017' },
  'BT2': { sourceProduct: 'Union Force', releaseDate: '3 de noviembre de 2017' },
  'BT3': { sourceProduct: 'Cross Worlds', releaseDate: '9 de marzo de 2018' },
  'BT4': { sourceProduct: 'Colossal Warfare', releaseDate: '13 de julio de 2018' },
  'BT5': { sourceProduct: 'Miraculous Revival', releaseDate: '9 de noviembre de 2018' },
  'BT6': { sourceProduct: 'Destroyer Kings', releaseDate: '15 de marzo de 2019' },
  'BT7': { sourceProduct: 'Assault of the Saiyans', releaseDate: '1 de agosto de 2019' },
  'BT8': { sourceProduct: 'Malicious Machinations', releaseDate: '22 de noviembre de 2019' },
  'BT9': { sourceProduct: 'Universal Onslaught', releaseDate: '14 de febrero de 2020' },
  'BT10': { sourceProduct: 'Rise of the Unison Warrior', releaseDate: '17 de julio de 2020' },
  'BT32': { sourceProduct: 'Chromatic Ascension', releaseDate: '27 de noviembre de 2026' },
  'TB1': { sourceProduct: 'The Tournament of Power', releaseDate: '25 de mayo de 2018' },
  'TB2': { sourceProduct: 'World Martial Arts Tournament', releaseDate: '21 de septiembre de 2018' },
  'TB3': { sourceProduct: 'Clash of Fates', releaseDate: '1 de febrero de 2019' },
  'SD1': { sourceProduct: 'Starter Deck: The Awakening' },
  'SD2': { sourceProduct: 'Starter Deck: The Darkness' },
  'SD3': { sourceProduct: 'Starter Deck: The Guardian of Namekians' },
  'SD4': { sourceProduct: 'Starter Deck: The Resurrected Frieza' },
  'SD5': { sourceProduct: 'Starter Deck: The Crimson Saiyan' },
  'SD6': { sourceProduct: 'Starter Deck: Resurrected Fusion' },
  'SD7': { sourceProduct: 'Starter Deck: Shenron\'s Advent' },
  'SD8': { sourceProduct: 'Starter Deck: Rising Broly' },
  'SD9': { sourceProduct: 'Starter Deck: Saiyan Legacy' },
  'SD10': { sourceProduct: 'Starter Deck: Parasitic Overlord' },
  'SD11': { sourceProduct: 'Starter Deck: Instinct Surpassed' },
  'DB1': { sourceProduct: 'Draft Box 01' },
  'DB2': { sourceProduct: 'Draft Box 02' },
  'DB3': { sourceProduct: 'Draft Box 03' },
  'EB1': { sourceProduct: 'Battle Evolution Booster' },
  'ENM': { sourceProduct: 'Energy Markers' },
  'MASTERS_TP01': { sourceProduct: 'Tournament Pack 01' },
  'MASTERS_TP02': { sourceProduct: 'Tournament Pack 02' },
  'MASTERS_TP03': { sourceProduct: 'Tournament Pack 03' },
  'MASTERS_TP04': { sourceProduct: 'Tournament Pack 04' },
  'MASTERS_TP05': { sourceProduct: 'Tournament Pack 05' },
  'MASTERS_TP06': { sourceProduct: 'Tournament Pack 06' }, 
  'MASTERS_TP07': { sourceProduct: 'Tournament Pack 07' }, 
  'MASTERS_TP08': { sourceProduct: 'Tournament Pack 08' }, 
  'MASTERS_TP09': { sourceProduct: 'Tournament Pack 09' }, 
  'MASTERS_EX_TP': { sourceProduct: 'Expansion Set Tournament Pack' },
  'MASTERS_CHAMPIONSHIP_2018': { sourceProduct: 'Championship 2018' }, 
  'MASTERS_CHAMPIONSHIP_2019': { sourceProduct: 'Championship 2019' },
  'MASTERS_CHAMPIONSHIP_2020_V1': { sourceProduct: 'Championship Pack 2020 Vol 1' },
  'JSP01': { sourceProduct: 'Judge Store Pack 01' },
  'JSP02': { sourceProduct: 'Judge Store Pack 02' },
  'JSP03': { sourceProduct: 'Judge Store Pack 03' },
  'JSP04': { sourceProduct: 'Judge Store Pack 04' },
  'JSP05': { sourceProduct: 'Judge Store Pack 05' },
  'JEP01': { sourceProduct: 'Judge Event Pack 01' },
  'JEP02': { sourceProduct: 'Judge Event Pack 02' },
  'JEP03': { sourceProduct: 'Judge Event Pack 03' },
  'JEP04': { sourceProduct: 'Judge Event Pack 04' },
  'JEP05': { sourceProduct: 'Judge Event Pack 05' },
  'TP01': { sourceProduct: 'Tournament Pack 01' },
  'TP02': { sourceProduct: 'Tournament Pack 02' },
  'TP03': { sourceProduct: 'Tournament Pack 03' },
  'TP04': { sourceProduct: 'Tournament Pack 04' },
  'TP05': { sourceProduct: 'Tournament Pack 05' },
  'TP06': { sourceProduct: 'Tournament Pack 06' },
  'TP07': { sourceProduct: 'Tournament Pack 07' },
  'TP08': { sourceProduct: 'Tournament Pack 08' },
  'TP09': { sourceProduct: 'Tournament Pack 09' },
  'TP10': { sourceProduct: 'Tournament Pack 10' },
  'TP11': { sourceProduct: 'Tournament Pack 11' },
  'TP12': { sourceProduct: 'Tournament Pack 12 (Store Tournament 2026 Vol.4)' },
  'TP13': { sourceProduct: 'Tournament Pack 13 (Store Tournament 2027 Vol.1)' },
  'UB24-1': { sourceProduct: 'Ultimate Battle 2024 Vol.1' },
  'UB24-2': { sourceProduct: 'Ultimate Battle 2024 Vol.2' },
  'UB24-3': { sourceProduct: 'Ultimate Battle 2024 Vol.3' },
  'UB25-1': { sourceProduct: 'Ultimate Battle 2025 Vol.1' },
  'UB25-2': { sourceProduct: 'Ultimate Battle 2025 Vol.2' },
  'UB25-4': { sourceProduct: 'Ultimate Battle 2025 Vol.4' },
  'UB25-5': { sourceProduct: 'Ultimate Battle 2025 Vol.5' },
  'UB26-1': { sourceProduct: 'Ultimate Battle 2026 Vol.1' },
  'UB26-2': { sourceProduct: 'Ultimate Battle 2026 Vol.2' },
  'UB26-3': { sourceProduct: 'Ultimate Battle 2026 Vol.3' },
  'UB26-4': { sourceProduct: 'Ultimate Battle 2026 Vol.4' },
  'UB27-1': { sourceProduct: 'Ultimate Battle 2027 Vol.1' },
  'CH26_W1_FOLDER': { sourceProduct: 'Championship 26-27 Wave 1' },
  'CH26_W2_FOLDER': { sourceProduct: 'Championship 26-27 Wave 2' },
  'LP26_W2_VIEW': { sourceProduct: 'Limited Pack 26-27 Wave 2' },
  'CH26_FINALS_FOLDER': { sourceProduct: 'Championship 26-27 Finals' },
  'CH26_GFINALS_FOLDER': { sourceProduct: 'Championship 26-27 Grand Finals' },
  'JEM01': { sourceProduct: 'Energy Marker Pack – Judge Edition 01' },
  'PCC03': { sourceProduct: 'Premium Card Collection Vol.3' },
  'PM03': { sourceProduct: 'Official Playmat & Card Set Limited Edition 02' },
  'SL-LTD05-BROLY': { sourceProduct: 'Official Card Sleeve Limited Edition 05 - Broly' },
  'SL-LTD06-VEGETA': { sourceProduct: 'Official Card Sleeve Limited Edition 06 - Vegeta' },
  'AS2026': { sourceProduct: '2nd Anniversary Set' },
  '40TH_ANNIV_V2': { sourceProduct: '40th Anniversary Vol.2' },
  '1ST_ANNIV_FOLDER': { sourceProduct: '1st Anniversary Event' },
  '40TH_ANNIV_FOLDER': { sourceProduct: '40th Anniversary Event' },
  'LP01_FOLDER': { sourceProduct: 'Limited Pack Manga Version 01' },
  'LP02_FOLDER': { sourceProduct: 'Limited Pack Manga Version 02' },
  'BCG_FEST_24': { sourceProduct: 'Bandai Card Games Fest 24-25' },
  'BCG_FEST_25': { sourceProduct: 'Bandai Card Games Fest 25-26' },
  'BCG_FEST_26': { sourceProduct: 'Bandai Card Games Fest 26-27 (London / Orlando)' },
  'FP_RELEASE_FB01': { sourceProduct: 'Release Event FB01' },
  'FP_RELEASE_FB02': { sourceProduct: 'Release Event FB02' },
  'FP_RELEASE_FB03': { sourceProduct: 'Release Event FB03' },
  'FP_RELEASE_FB04': { sourceProduct: 'Winner Release Event FB04' },
  'FP_RELEASE_FB05': { sourceProduct: 'Release Event FB05' },
  'FP_RELEASE_FB06': { sourceProduct: 'Release Event FB06' },
  'FP_RELEASE_FB07': { sourceProduct: 'Release Event FB07' },
  'FP_RELEASE_FB08': { sourceProduct: 'Release Event FB08' },
  'FP_RELEASE_FB09': { sourceProduct: 'Release Event FB09' },
  'FP_RELEASE_FB10': { sourceProduct: 'Release Event FB10' },
  'FP_RELEASE_FB11': { sourceProduct: 'Release Event FB11' },
  'FP_RELEASE_FB12': { sourceProduct: 'Release Event FB12' },
  'FP_RELEASE_ST02': { sourceProduct: 'Release Event ST02' },
  'FP_RELEASE_FS13_14': { sourceProduct: 'FS13/FS14 Release Event' },
  'RE_SB01_FOLDER': { sourceProduct: 'Release Event SB01' },
  'RE_SB02_FOLDER': { sourceProduct: 'Release Event SB02' },
  'FP_CELEBRATION': { sourceProduct: 'Celebration Event' },
  'FP_NY_COMIC_CON': { sourceProduct: 'New York Comic Con 2024' },
  'FP_GENCON_2024': { sourceProduct: 'Gen Con 2024' },
  'MASTERS_FEST_CONV_FOLDER': { sourceProduct: 'Fest & Convenciones (Masters)' },
  'MASTERS_OFFICIAL_GUIDE_PROMOS': { sourceProduct: 'Bandai Card Games Official Guide (Gen Con / BCG Fest)' },
  'MASTERS_DBSCG_FEST_22_FOLDER': { sourceProduct: 'Dragon Ball Super Card Game Fest 2022' },
  'MASTERS_DBSCG_FEST_22_SCR': { sourceProduct: 'DBSCG Fest 2022 — Fest Stamp SCR' },
  'MASTERS_DBSCG_FEST_22_SET': { sourceProduct: 'DBSCG Fest 2022 — Fest Set' },
  'MASTERS_DBSCG_FEST_22_UNISON': { sourceProduct: 'DBSCG Fest 2022 — Unison Fest Set' },
  'MASTERS_DBSCG_FEST_22_VAULT': { sourceProduct: 'DBSCG Fest 2022 — Vault Fest Set' },
  'MASTERS_GENCON_2019': { sourceProduct: 'Gen Con 2019' },
  // Card Specific Metadata
  'FB03-011_BCGF': { 
    sourceProduct: 'Bandai Card Games Fest 24', 
    sourceUrl: 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/07/02/A3VziO6hMr6kTH4t/%E3%80%90FB03-011%E3%80%91Son%20Goku.png?_=',
    description: 'Carta promocional regalada a los asistentes del Bandai Card Games Fest 24.'
  },
  'FS02-04_GC24': {
    sourceProduct: 'Gen Con 2024',
    description: 'Carta promocional Alt-Art (C★) entregada en Gen Con 2024 para Fusion World.'
  },
  'BT1-031_BCGF24': {
    sourceProduct: 'Gen Con 2024 / Bandai Card Games Fest 24-25',
    description: 'Carta promocional Alt-Art borderless de la Bandai Card Games Official Guide 2024 (Gen Con 2024 / BCG Fest 24-25).'
  },
  'BT1-073_GC23': {
    sourceProduct: 'Gen Con 2023 / Bandai Card Games Official Guide',
    description: 'Carta promocional Alt-Art borderless de la Bandai Card Games Official Guide 2023 (Gen Con 2023 y grandes eventos Bandai).'
  },
  'BT12-154_FEST22': {
    sourceProduct: 'DBSCG Fest 2022 — Fest Stamp SCR',
    description: 'Versión Secret Rare estampada con el sello exclusivo de Dragon Ball Super Card Game Fest 2022.'
  },
  'BT12-154_FEST22_W': {
    sourceProduct: 'DBSCG Fest 2022 — Fest WINNER Stamp SCR',
    description: 'Versión Secret Rare Alt-Art dorada con sello Fest WINNER entregada al campeón de DBSCG Fest 2022.'
  },
  'FP-021_RE_FB03': { 
    sourceProduct: 'Release Event FB03',
    sourceUrl: 'https://www.dbs-cardgame.com/fw/bccard/en/news/2024/07/23/s2jWOEnr6cXsMuSo/EN_FW_FP-021_Battle_PR_TOP_dummy_s1.png?_=',
    description: 'Carta promocional del Release Event de la expansión FB03.'
  },
  'FP-008_RE_FB01': { 
    sourceProduct: 'Release Event FB01',
    sourceUrl: 'https://www.dbs-cardgame.com/fw/bccard/en/news/2023/12/14/mCVUo1ZouJsrdlrI/EN_FW_FP-008_Battle_PR_SP_dummy.png?_=',
    description: 'Carta promocional del Release Event de la expansión FB01.'
  },
  'FP-006_CE_G': {
    sourceProduct: 'Celebration Event',
    sourceUrl: 'https://www.dbs-cardgame.com/fw/bccard/en/news/2023/12/14/pQSFBcZBq2rYUgx1/EN_FW_FP-006_Battle_PR_SP_dummy.png?_=',
    description: 'Versión alternativa dorada de la carta promocional del Celebration Event.'
  },
  'FP-007_CE_G': {
    sourceProduct: 'Celebration Event',
    sourceUrl: 'https://www.dbs-cardgame.com/fw/bccard/en/news/2023/12/14/WOwpML1X5lM7LuhY/EN_FW_FP-007_Battle_PR_SP_dummy.png?_=',
    description: 'Versión alternativa dorada de la carta promocional del Celebration Event.'
  },
  'FP': { sourceProduct: 'Promotion Cards' },
  'AS2025': { sourceProduct: 'Anniversary Set 2025' },
  'ST02': { sourceProduct: 'STORY BOOSTER 02 [ST02]' },
  'MASTERS_WORLD_CHAMPIONSHIP_2026': { sourceProduct: 'World Championship 26-27' },
  'MASTERS_CHAMPIONSHIP_2026_FINALS': { sourceProduct: 'Championship 2026 Finals Pack' },
  'MASTERS_CHAMPIONSHIP_2026_EM': { sourceProduct: 'Championship 2026 Finals Premium Energy Marker Pack' },
  'JP19': { sourceProduct: '2026 Wave 2 Judge Pack' },
};

const getDynamicPromoSource = (cardNumber: string): string | undefined => {
  if (!cardNumber.startsWith('P-')) return undefined;
  // User will provide official notes manually
  return undefined;
};

const CARD_METADATA: Record<string, { sourceProduct: string; releaseDate?: string }> = {
  'BT6-029_PR': { sourceProduct: 'Magnificent Collection' },

  'BT6-007_PR': { sourceProduct: 'Magnificent Collection' },

  'P-219_TV_FIN': { sourceProduct: 'Championship 2021 Vault Set Finalist' },
  'P-261_TV_FIN': { sourceProduct: 'Championship 2021 Vault Set Finalist' },
  'P-284_TV_FIN': { sourceProduct: 'Championship 2021 Vault Set Finalist' },
  'P-293_TV_FIN': { sourceProduct: 'Championship 2021 Vault Set Finalist' },
  'P-302_TV_FIN': { sourceProduct: 'Championship 2021 Vault Set Finalist' },
  'P-310_TV_FIN': { sourceProduct: 'Championship 2021 Vault Set Finalist' },

  'P-219_TV_SE': { sourceProduct: 'Championship 2021 Vault Set Side Event' },
  'P-261_TV_SE': { sourceProduct: 'Championship 2021 Vault Set Side Event' },
  'P-284_TV_SE': { sourceProduct: 'Championship 2021 Vault Set Side Event' },
  'P-293_TV_SE': { sourceProduct: 'Championship 2021 Vault Set Side Event' },
  'P-302_TV_SE': { sourceProduct: 'Championship 2021 Vault Set Side Event' },
  'P-310_TV_SE': { sourceProduct: 'Championship 2021 Vault Set Side Event' },

  // Base Promo Tournament Pack 01
  'P-002': { sourceProduct: 'Tournament Pack 01' }, 'P-003': { sourceProduct: 'Tournament Pack 01' }, 'P-004': { sourceProduct: 'Tournament Pack 01' }, 'P-005': { sourceProduct: 'Tournament Pack 01' }, 'P-006': { sourceProduct: 'Tournament Pack 01' }, 'P-007': { sourceProduct: 'Tournament Pack 01' }, 'P-008': { sourceProduct: 'Tournament Pack 01' }, 'P-009': { sourceProduct: 'Tournament Pack 01' },
  // BCC Battles
  'P-010': { sourceProduct: 'BCC Battles Vol.1' },
  'P-020': { sourceProduct: 'BCC Battles Vol.2' },
  'P-038': { sourceProduct: 'BCC Battles Vol.3' },
  'P-047': { sourceProduct: 'BCC Battles Vol.4' },
  'P-062': { sourceProduct: 'BCC Battles Vol.5' },
  'P-074': { sourceProduct: 'BCC Battles Vol.6' },
  'P-090': { sourceProduct: 'BCC Battles Vol.7' },
  // Championship
  'MASTERS_CHAMPIONSHIP_2018': { sourceProduct: 'Championship 2018' }, 
  'MASTERS_CHAMPIONSHIP_2019': { sourceProduct: 'Championship 2019' },
  'MASTERS_EU_INVITATION_2019': { sourceProduct: 'EU Invitation Finals 2019' },
  'P-036_CM19': { sourceProduct: 'Championship 2019' }, 'P-078_CM19': { sourceProduct: 'Championship 2019' }, 'P-091_GS': { sourceProduct: 'Championship 2019' }, 'P-092_GS': { sourceProduct: 'Championship 2019' }, 'P-138': { sourceProduct: 'Championship 2019' }, 'P-139': { sourceProduct: 'Championship 2019' }, 'P-140': { sourceProduct: 'Championship 2019' }, 'P-141': { sourceProduct: 'Championship 2019' }, 'P-142': { sourceProduct: 'Championship 2019' },
  'BT7-025_CM19_1ST': { sourceProduct: 'Championship 2019 Finals' }, 'BT7-025_CM19_METAL': { sourceProduct: 'Championship 2019 Finals' },
  'P-092_CM19_2ND': { sourceProduct: 'Championship 2019 Finals' }, 'P-092_CM19_METAL': { sourceProduct: 'Championship 2019 Finals' },
  'EX3-07_CM19_3RD': { sourceProduct: 'Championship 2019 Finals' }, 'EX3-07_CM19_METAL': { sourceProduct: 'Championship 2019 Finals' },
  'BT7-026_CM19_METAL': { sourceProduct: 'Championship 2019 Finals' },
  'BT8-066_EU19_METAL': { sourceProduct: 'EU Invitation Finals 2019' },
  'BT8-067_EU19_METAL': { sourceProduct: 'EU Invitation Finals 2019' },
  'MASTERS_CHAMPIONSHIP_2020_V1': { sourceProduct: 'Championship Pack 2020 Vol 1' },
  'BT7-101_CM20_W': { sourceProduct: 'Championship 2020' }, 'BT9-071_CM20_TWC': { sourceProduct: 'Championship 2020' }, 'BT9-109_CM20_RC': { sourceProduct: 'Championship 2020' }, 'DB1-086_CM20_W': { sourceProduct: 'Championship 2020' }, 'P-124_CM20_W': { sourceProduct: 'Championship 2020' }, 'P-125_CM20_W': { sourceProduct: 'Championship 2020' }, 'P-175_CM20_W': { sourceProduct: 'Championship 2020' }, 'TB3-005_CM20_ER': { sourceProduct: 'Championship 2020' },
  'BT16-001_CM21_1ST': { sourceProduct: 'Championship 2021' }, 'BT16-001_CM21_METAL_1ST': { sourceProduct: 'Championship 2021' }, 'BT10-093_CM21_2ND': { sourceProduct: 'Championship 2021' }, 'BT10-093_CM21_METAL_2ND': { sourceProduct: 'Championship 2021' }, 'SD15-01_CM21_3RD': { sourceProduct: 'Championship 2021' }, 'SD15-01_CM21_METAL_3RD': { sourceProduct: 'Championship 2021' }, 'BT12-122_CM21_TOP16': { sourceProduct: 'Championship 2021' }, 'BT12-122_CM21_METAL_TOP16': { sourceProduct: 'Championship 2021' },
  'P-329_CM21_VS': { sourceProduct: 'Championship 2021 Vault Set' }, 'P-329_CM21_VS_FIN': { sourceProduct: 'Championship 2021 Vault Set' }, 'P-329_CM21_VS_SEW': { sourceProduct: 'Championship 2021 Vault Set' }, 'P-331_CM21_VS': { sourceProduct: 'Championship 2021 Vault Set' }, 'P-331_CM21_VS_FIN': { sourceProduct: 'Championship 2021 Vault Set' }, 'P-331_CM21_VS_SEW': { sourceProduct: 'Championship 2021 Vault Set' }, 'P-335_CM21_VS': { sourceProduct: 'Championship 2021 Vault Set' }, 'P-335_CM21_VS_FIN': { sourceProduct: 'Championship 2021 Vault Set' }, 'P-335_CM21_VS_SEW': { sourceProduct: 'Championship 2021 Vault Set' }, 'P-337_CM21_VS': { sourceProduct: 'Championship 2021 Vault Set' }, 'P-337_CM21_VS_FIN': { sourceProduct: 'Championship 2021 Vault Set' }, 'P-337_CM21_VS_SEW': { sourceProduct: 'Championship 2021 Vault Set' }, 'P-355_CM21_VS': { sourceProduct: 'Championship 2021 Vault Set' }, 'P-355_CM21_VS_FIN': { sourceProduct: 'Championship 2021 Vault Set' }, 'P-355_CM21_VS_SEW': { sourceProduct: 'Championship 2021 Vault Set' }, 'P-357_CM21_VS': { sourceProduct: 'Championship 2021 Vault Set' }, 'P-357_CM21_VS_FIN': { sourceProduct: 'Championship 2021 Vault Set' }, 'P-357_CM21_VS_SEW': { sourceProduct: 'Championship 2021 Vault Set' },
  'P-063': { sourceProduct: 'Championship 2018' }, 'P-064': { sourceProduct: 'Championship 2018' }, 'P-065': { sourceProduct: 'Championship 2018' }, 'P-066': { sourceProduct: 'Championship 2018' }, 'P-067': { sourceProduct: 'Championship 2018' },
  'P-201': { sourceProduct: 'Championship Pack 2020 Vol 1' }, 'P-201_PR': { sourceProduct: 'Championship Pack 2020 Vol 1' }, 'P-202': { sourceProduct: 'Championship Pack 2020 Vol 1' }, 'P-203': { sourceProduct: 'Championship Pack 2020 Vol 1' }, 'P-203_PR': { sourceProduct: 'Championship Pack 2020 Vol 1' }, 'P-204': { sourceProduct: 'Championship Pack 2020 Vol 1' }, 'P-204_PR': { sourceProduct: 'Championship Pack 2020 Vol 1' }, 'P-205': { sourceProduct: 'Championship Pack 2020 Vol 1' }, 'P-205_PR': { sourceProduct: 'Championship Pack 2020 Vol 1' }, 'P-206': { sourceProduct: 'Championship Pack 2020 Vol 1' }, 'P-206_PR': { sourceProduct: 'Championship Pack 2020 Vol 1' }, 'P-207': { sourceProduct: 'Championship Pack 2020 Vol 1' }, 'P-207_PR': { sourceProduct: 'Championship Pack 2020 Vol 1' }, 'P-208': { sourceProduct: 'Championship Pack 2020 Vol 1' }, 'P-208_PR': { sourceProduct: 'Championship Pack 2020 Vol 1' }, 'P-209': { sourceProduct: 'Championship Pack 2020 Vol 1' }, 'P-209_PR': { sourceProduct: 'Championship Pack 2020 Vol 1' }, 'P-210': { sourceProduct: 'Championship Pack 2020 Vol 1' }, 'P-210_PR': { sourceProduct: 'Championship Pack 2020 Vol 1' },
  // Tournament Pack 02
  'P-012': { sourceProduct: 'Tournament Pack 02' }, 'P-013': { sourceProduct: 'Tournament Pack 02' }, 'P-014': { sourceProduct: 'Tournament Pack 02' }, 'P-015': { sourceProduct: 'Tournament Pack 02' }, 'P-016': { sourceProduct: 'Tournament Pack 02' }, 'P-017': { sourceProduct: 'Tournament Pack 02' }, 'P-018': { sourceProduct: 'Tournament Pack 02' }, 'P-019': { sourceProduct: 'Tournament Pack 02' },
  // Tournament Pack 03
  'P-030': { sourceProduct: 'Tournament Pack 03' }, 'P-031': { sourceProduct: 'Tournament Pack 03' }, 'P-032': { sourceProduct: 'Tournament Pack 03' }, 'P-033': { sourceProduct: 'Tournament Pack 03' }, 'P-034': { sourceProduct: 'Tournament Pack 03' }, 'P-035': { sourceProduct: 'Tournament Pack 03' }, 'P-036': { sourceProduct: 'Tournament Pack 03' }, 'P-037': { sourceProduct: 'Tournament Pack 03' },
  // Tournament Pack 04
  'P-049': { sourceProduct: 'Tournament Pack 04' }, 'P-050': { sourceProduct: 'Tournament Pack 04' }, 'P-051': { sourceProduct: 'Tournament Pack 04' }, 'P-052': { sourceProduct: 'Tournament Pack 04' }, 'P-053': { sourceProduct: 'Tournament Pack 04' }, 'P-054': { sourceProduct: 'Tournament Pack 04' }, 'P-055': { sourceProduct: 'Tournament Pack 04' }, 'P-056': { sourceProduct: 'Tournament Pack 04' },
  // Tournament Pack 05
  'P-077': { sourceProduct: 'Tournament Pack 05' }, 'P-078': { sourceProduct: 'Tournament Pack 05' }, 'P-079': { sourceProduct: 'Tournament Pack 05' }, 'P-080': { sourceProduct: 'Tournament Pack 05' }, 'P-081': { sourceProduct: 'Tournament Pack 05' }, 'P-082': { sourceProduct: 'Tournament Pack 05' }, 'P-083': { sourceProduct: 'Tournament Pack 05' }, 'P-084': { sourceProduct: 'Tournament Pack 05' },
  // Tournament Pack 06
  'P-095': { sourceProduct: 'Tournament Pack 06' }, 'P-096': { sourceProduct: 'Tournament Pack 06' }, 'P-097': { sourceProduct: 'Tournament Pack 06' }, 'P-098': { sourceProduct: 'Tournament Pack 06' }, 'P-099': { sourceProduct: 'Tournament Pack 06' }, 'P-100': { sourceProduct: 'Tournament Pack 06' }, 'P-101': { sourceProduct: 'Tournament Pack 06' }, 'P-102': { sourceProduct: 'Tournament Pack 06' },
  // Fusion World FB02 Promos
  'FB01-066_A_FB02': { sourceProduct: 'Dragon Ball: Sparking! ZERO Collector\'s Edition' },
  'FS01-15_A_FB02': { sourceProduct: 'FB02: Blazing Aura' },
  'FS03-15_A_FB02': { sourceProduct: 'FB02: Blazing Aura' },
  'FS04-16_A_FB02': { sourceProduct: 'FB02: Blazing Aura' },
  // Fusion World FB03 Promos
  'FB01-016_A_FB03': { sourceProduct: 'FB03: Raging Roar' },
  'FB01-049_A_FB03': { sourceProduct: 'FB03: Raging Roar' },
  'FS04-09_A_FB03': { sourceProduct: 'FB03: Raging Roar' },
  // Judge Packs
  'P-003_JP01': { sourceProduct: 'Judge Pack 01' }, 'P-015_JP01': { sourceProduct: 'Judge Pack 01' }, 'P-016_JP01': { sourceProduct: 'Judge Pack 01' }, 'P-018_JP01': { sourceProduct: 'Judge Pack 01' },
  'P-030_JP02': { sourceProduct: 'Judge Pack 02' }, 'P-032_JP02': { sourceProduct: 'Judge Pack 02' }, 'P-033_JP02': { sourceProduct: 'Judge Pack 02' }, 'P-036_JP02': { sourceProduct: 'Judge Pack 02' }, 'P-035_JP02': { sourceProduct: 'Judge Pack 02' },
  'P-053_JP03': { sourceProduct: 'Judge Pack 03' }, 'P-049_JP03': { sourceProduct: 'Judge Pack 03' }, 'P-040_JP03': { sourceProduct: 'Judge Pack 03' }, 'P-048_JP03': { sourceProduct: 'Judge Pack 03' }, 'P-052_JP03': { sourceProduct: 'Judge Pack 03' },
  'BT4-073_JP04': { sourceProduct: 'Judge Pack 04' }, 'BT1-005_JP04': { sourceProduct: 'Judge Pack 04' }, 'BT4-103_JP04': { sourceProduct: 'Judge Pack 04' }, 'BT2-093_JP04': { sourceProduct: 'Judge Pack 04' }, 'BT1-110_JP04': { sourceProduct: 'Judge Pack 04' }, 'BT2-060_JP04': { sourceProduct: 'Judge Pack 04' }, 'BT2-044_JP04': { sourceProduct: 'Judge Pack 04' }, 'BT3-110_JP04': { sourceProduct: 'Judge Pack 04' }, 'BT1-080_JP04': { sourceProduct: 'Judge Pack 04' }, 'BT2-010_JP04': { sourceProduct: 'Judge Pack 04' },
  'BT4-073_JP04_L2': { sourceProduct: 'Judge Pack 04' }, 'BT1-005_JP04_L2': { sourceProduct: 'Judge Pack 04' }, 'BT4-103_JP04_L2': { sourceProduct: 'Judge Pack 04' }, 'BT2-093_JP04_L2': { sourceProduct: 'Judge Pack 04' }, 'BT1-110_JP04_L2': { sourceProduct: 'Judge Pack 04' }, 'BT2-060_JP04_L2': { sourceProduct: 'Judge Pack 04' }, 'BT2-044_JP04_L2': { sourceProduct: 'Judge Pack 04' }, 'BT3-110_JP04_L2': { sourceProduct: 'Judge Pack 04' }, 'BT1-080_JP04_L2': { sourceProduct: 'Judge Pack 04' }, 'BT2-010_JP04_L2': { sourceProduct: 'Judge Pack 04' },
  'BT1-055_JP05': { sourceProduct: 'Judge Pack 05' }, 'BT2-104_JP05': { sourceProduct: 'Judge Pack 05' }, 'BT5-038_JP05': { sourceProduct: 'Judge Pack 05' }, 'BT1-076_JP05': { sourceProduct: 'Judge Pack 05' }, 'BT4-102_JP05': { sourceProduct: 'Judge Pack 05' }, 'BT1-108_JP05': { sourceProduct: 'Judge Pack 05' }, 'BT5-073_JP05': { sourceProduct: 'Judge Pack 05' }, 'BT2-067_JP05': { sourceProduct: 'Judge Pack 05' }, 'BT5-075_JP05': { sourceProduct: 'Judge Pack 05' }, 'P-077_JP05': { sourceProduct: 'Judge Pack 05' },
  'BT1-055_JP05_L2': { sourceProduct: 'Judge Pack 05' }, 'BT2-104_JP05_L2': { sourceProduct: 'Judge Pack 05' }, 'BT5-038_JP05_L2': { sourceProduct: 'Judge Pack 05' }, 'BT1-076_JP05_L2': { sourceProduct: 'Judge Pack 05' }, 'BT4-102_JP05_L2': { sourceProduct: 'Judge Pack 05' }, 'BT1-108_JP05_L2': { sourceProduct: 'Judge Pack 05' }, 'BT5-073_JP05_L2': { sourceProduct: 'Judge Pack 05' }, 'BT2-067_JP05_L2': { sourceProduct: 'Judge Pack 05' }, 'BT5-075_JP05_L2': { sourceProduct: 'Judge Pack 05' }, 'P-077_JP05_L2': { sourceProduct: 'Judge Pack 05' },
  'BT5-115_JP06': { sourceProduct: 'Judge Pack 06' }, 'BT5-109_JP06': { sourceProduct: 'Judge Pack 06' }, 'BT6-107_JP06': { sourceProduct: 'Judge Pack 06' }, 'BT5-101_JP06': { sourceProduct: 'Judge Pack 06' }, 'P-090_JP06': { sourceProduct: 'Judge Pack 06' }, 'BT5-050_JP06': { sourceProduct: 'Judge Pack 06' }, 'TB3-048_JP06': { sourceProduct: 'Judge Pack 06' }, 'BT6-026_JP06': { sourceProduct: 'Judge Pack 06' }, 'BT6-025_JP06': { sourceProduct: 'Judge Pack 06' }, 'BT5-023_JP06': { sourceProduct: 'Judge Pack 06' },
  'EX3-08_JP07': { sourceProduct: 'Judge Pack 07' }, 'EX4-03_JP07': { sourceProduct: 'Judge Pack 07' }, 'P-112_JP07': { sourceProduct: 'Judge Pack 07' }, 'BT3-008_JP07': { sourceProduct: 'Judge Pack 07' }, 'BT1-025_JP07': { sourceProduct: 'Judge Pack 07' }, 'BT7-120_JP07': { sourceProduct: 'Judge Pack 07' }, 'TB2-024_JP07': { sourceProduct: 'Judge Pack 07' }, 'BT6-117_JP07': { sourceProduct: 'Judge Pack 07' }, 'BT7-117_JP07': { sourceProduct: 'Judge Pack 07' }, 'P-159_JP07': { sourceProduct: 'Judge Pack 07' },
  'BT7-106_JP08': { sourceProduct: 'Judge Pack 08' }, 'DB1-048_JP08': { sourceProduct: 'Judge Pack 08' }, 'BT8-113_JP08': { sourceProduct: 'Judge Pack 08' }, 'BT8-053_JP08': { sourceProduct: 'Judge Pack 08' }, 'BT7-078_JP08': { sourceProduct: 'Judge Pack 08' }, 'BT8-120_JP08': { sourceProduct: 'Judge Pack 08' }, 'BT9-102_JP08': { sourceProduct: 'Judge Pack 08' }, 'BT7-107_JP08': { sourceProduct: 'Judge Pack 08' }, 'BT7-029_JP08': { sourceProduct: 'Judge Pack 08' }, 'BT9-123_JP08': { sourceProduct: 'Judge Pack 08' },
  'BT10-140_JP09': { sourceProduct: 'Judge Pack 09' }, 'DB1-020_JP09': { sourceProduct: 'Judge Pack 09' }, 'DB1-096_JP09': { sourceProduct: 'Judge Pack 09' }, 'BT6-013_JP09': { sourceProduct: 'Judge Pack 09' }, 'BT4-061_JP09': { sourceProduct: 'Judge Pack 09' }, 'BT3-120_JP09': { sourceProduct: 'Judge Pack 09' }, 'BT6-012_JP09': { sourceProduct: 'Judge Pack 09' }, 'TB1-044_JP09': { sourceProduct: 'Judge Pack 09' }, 'EX5-02_JP09': { sourceProduct: 'Judge Pack 09' }, 'TB3-025_JP09': { sourceProduct: 'Judge Pack 09' },
  'EX6-35_JP10': { sourceProduct: 'Judge Pack 10' }, 'P-241_JP10': { sourceProduct: 'Judge Pack 10' }, 'P-206_JP10': { sourceProduct: 'Judge Pack 10' }, 'DB2-143_JP10': { sourceProduct: 'Judge Pack 10' }, 'BT9-112_JP10': { sourceProduct: 'Judge Pack 10' }, 'DB1-101_JP10': { sourceProduct: 'Judge Pack 10' }, 'BT9-100_JP10': { sourceProduct: 'Judge Pack 10' }, 'BT10-064_JP10': { sourceProduct: 'Judge Pack 10' }, 'BT11-063_JP10': { sourceProduct: 'Judge Pack 10' }, 'DB3-015_JP10': { sourceProduct: 'Judge Pack 10' },
  'BT1-083_JP11': { sourceProduct: 'Judge Pack 11' }, 'BT13-034_JP11': { sourceProduct: 'Judge Pack 11' }, 'EB1-37_JP11': { sourceProduct: 'Judge Pack 11' }, 'BT5-103_JP11': { sourceProduct: 'Judge Pack 11' }, 'EB1-22_JP11': { sourceProduct: 'Judge Pack 11' }, 'EB1-11_JP11': { sourceProduct: 'Judge Pack 11' }, 'EB1-48_JP11': { sourceProduct: 'Judge Pack 11' }, 'EX13-34_JP11': { sourceProduct: 'Judge Pack 11' }, 'BT10-147_JP11': { sourceProduct: 'Judge Pack 11' }, 'EX13-30_JP11': { sourceProduct: 'Judge Pack 11' },
  'BT13-073_JP12': { sourceProduct: 'Judge Pack 12' }, 'BT15-128_JP12': { sourceProduct: 'Judge Pack 12' }, 'BT14-082_JP12': { sourceProduct: 'Judge Pack 12' }, 'BT13-137_JP12': { sourceProduct: 'Judge Pack 12' }, 'BT10-055_JP12': { sourceProduct: 'Judge Pack 12' }, 'BT16-030_JP12': { sourceProduct: 'Judge Pack 12' }, 'BT16-124_JP12': { sourceProduct: 'Judge Pack 12' }, 'EB1-20_JP12': { sourceProduct: 'Judge Pack 12' }, 'BT11-127_JP12': { sourceProduct: 'Judge Pack 12' }, 'EX20-01_JP12': { sourceProduct: 'Judge Pack 12' },
  // Judge Pack 13
  'BT10-058_JP13': { sourceProduct: 'Judge Pack 13' }, 'BT17-059_JP13': { sourceProduct: 'Judge Pack 13' }, 'BT17-135_JP13': { sourceProduct: 'Judge Pack 13' }, 'DB1-064_JP13': { sourceProduct: 'Judge Pack 13' }, 'DB2-136_JP13': { sourceProduct: 'Judge Pack 13' }, 'DB3-059_JP13': { sourceProduct: 'Judge Pack 13' }, 'DB3-101_JP13': { sourceProduct: 'Judge Pack 13' }, 'EX6-02_JP13': { sourceProduct: 'Judge Pack 13' }, 'SD2-04_JP13': { sourceProduct: 'Judge Pack 13' }, 'SD8-04_JP13': { sourceProduct: 'Judge Pack 13' },
  // Judge Pack 14
  'BT1-043_JP14': { sourceProduct: 'Judge Pack 14' }, 'BT8-032_JP14': { sourceProduct: 'Judge Pack 14' }, 'BT9-109_JP14': { sourceProduct: 'Judge Pack 14' }, 'BT13-121_JP14': { sourceProduct: 'Judge Pack 14' }, 'BT18-005_JP14': { sourceProduct: 'Judge Pack 14' }, 'BT18-128_JP14': { sourceProduct: 'Judge Pack 14' }, 'DB3-077_JP14': { sourceProduct: 'Judge Pack 14' }, 'P-270_JP14': { sourceProduct: 'Judge Pack 14' }, 'P-402_JP14': { sourceProduct: 'Judge Pack 14' }, 'P-405_JP14': { sourceProduct: 'Judge Pack 14' },
  'BT19-055_JP15': { sourceProduct: 'Judge Pack 15' }, 'BT14-073_JP15': { sourceProduct: 'Judge Pack 15' }, 'EX21-16_JP15': { sourceProduct: 'Judge Pack 15' }, 'SD17-05_JP15': { sourceProduct: 'Judge Pack 15' }, 'BT9-002_JP15': { sourceProduct: 'Judge Pack 15' }, 'P-275_JP15': { sourceProduct: 'Judge Pack 15' }, 'P-292_JP15': { sourceProduct: 'Judge Pack 15' }, 'DB1-101_JP15': { sourceProduct: 'Judge Pack 15' }, 'BT13-142_JP15': { sourceProduct: 'Judge Pack 15' }, 'P-419_JP15': { sourceProduct: 'Judge Pack 15' },
  // Judge Pack 16
  'BT8-022_JP16': { sourceProduct: 'Judge Pack 16' }, 'BT10-088_JP16': { sourceProduct: 'Judge Pack 16' }, 'EX21-15_JP16': { sourceProduct: 'Judge Pack 16' }, 'BT13-020_JP16': { sourceProduct: 'Judge Pack 16' }, 'BT12-115_JP16': { sourceProduct: 'Judge Pack 16' }, 'BT21-051_JP16': { sourceProduct: 'Judge Pack 16' }, 'P-219_JP16': { sourceProduct: 'Judge Pack 16' }, 'P-159_JP16': { sourceProduct: 'Judge Pack 16' }, 'BT14-135_JP16': { sourceProduct: 'Judge Pack 16' }, 'P-321_JP16': { sourceProduct: 'Judge Pack 16' },
  // Judge Pack 17
  'EX19-24_JP17': { sourceProduct: 'Judge Pack 17' }, 'BT13-073_JP17': { sourceProduct: 'Judge Pack 17' }, 'BT25-052_JP17': { sourceProduct: 'Judge Pack 17' }, 'BT10-090_JP17': { sourceProduct: 'Judge Pack 17' }, 'P-359_JP17': { sourceProduct: 'Judge Pack 17' }, 'BT10-123_JP17': { sourceProduct: 'Judge Pack 17' }, 'BT25-005_JP17': { sourceProduct: 'Judge Pack 17' }, 'P-453_JP17': { sourceProduct: 'Judge Pack 17' }, 'BT11-053_JP17': { sourceProduct: 'Judge Pack 17' }, 'BT16-087_JP17': { sourceProduct: 'Judge Pack 17' },
  // Judge Pack 18
  'DB2-097_JP18': { sourceProduct: 'Judge Pack 18' }, 'BT14-007_JP18': { sourceProduct: 'Judge Pack 18' }, 'BT15-033_JP18': { sourceProduct: 'Judge Pack 18' }, 'BT7-110_JP18': { sourceProduct: 'Judge Pack 18' }, 'BT19-049_JP18': { sourceProduct: 'Judge Pack 18' }, 'P-643_JP18': { sourceProduct: 'Judge Pack 18' }, 'BT24-113_JP18': { sourceProduct: 'Judge Pack 18' }, 'BT15-063_JP18': { sourceProduct: 'Judge Pack 18' }, 'BT7-087_JP18': { sourceProduct: 'Judge Pack 18' }, 'BT24-088_JP18': { sourceProduct: 'Judge Pack 18' },
  // P-739 to P-754 are from Ultra-bout Series TOURNAMENT PACK VOL.3
  'P-739': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-740': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-741': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-742': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-743': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-744': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-744_W': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-745': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-746': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-746_W': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-747': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-748': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-749': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-750': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-750_W': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-751': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-752': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-753': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-754': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'P-754_W': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.3' },
  'BT24-134_PR': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.4' },
  'BT24-134_PR02': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.4' },
  'BT28-054_PR': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.4' },
  'BT28-054_PR02': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.4' },
  'BT28-138_PR': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.4' },
  'BT28-138_PR02': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.4' },
  'P-658_PR02': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.4' },
  'P-658_PR03': { sourceProduct: 'Ultra-bout Series TOURNAMENT PACK VOL.4' },
  'P-757': { sourceProduct: 'Deluxe Pack 2026 Vol.2' },
  'P-758': { sourceProduct: 'Deluxe Pack 2026 Vol.2' },
  'P-759': { sourceProduct: 'Deluxe Pack 2026 Vol.2' },
  'P-760': { sourceProduct: 'Deluxe Pack 2026 Vol.2' },
  'P-761': { sourceProduct: 'Deluxe Pack 2026 Vol.2' },
  'P-761_PR': { sourceProduct: 'Deluxe Pack 2026 Vol.2' },
  'P-762': { sourceProduct: 'Deluxe Pack 2026 Vol.2' },
  'P-762_PR': { sourceProduct: 'Deluxe Pack 2026 Vol.2' },
  // -CHROMATIC ASCENSION- Release Promo
  'P-763': { sourceProduct: '-CHROMATIC ASCENSION- Release Promo' },
  'P-763_PR': { sourceProduct: '-CHROMATIC ASCENSION- Release Promo TOP' },
  'P-764': { sourceProduct: '-CHROMATIC ASCENSION- Release Promo' },
  'P-764_PR': { sourceProduct: '-CHROMATIC ASCENSION- Release Promo TOP' },
  // ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1
  'P-765': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1' },
  'P-766': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1' },
  'P-767': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1' },
  'P-768': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1' },
  'P-768_PR': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1 -Winner-' },
  'P-769': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1' },
  'P-770': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1' },
  'P-771': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1' },
  'P-771_PR': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1 -Winner-' },
  'P-772': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1' },
  'P-772_PR': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1 -Winner-' },
  'P-773': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1' },
  'P-774': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1' },
  'P-774_PR': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1 -Winner-' },
  'P-775': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1' },
  'P-776': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1' },
  'P-777': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1' },
  'P-778': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1' },
  'P-779': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1' },
  'P-780': { sourceProduct: 'ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol.1' },
  // Fusion World FB12 Release Event & COMBAT NAVIGATOR Campaign
  'FP-113': { sourceProduct: 'FB12 Release Event Participation' },
  'FP-113_A': { sourceProduct: 'FB12 Release Event WINNER' },
  'E-213': { sourceProduct: 'COMBAT NAVIGATOR Release Celebration Campaign' },

  
  // Event Pack 09
  'BT12-004_EP09': { sourceProduct: 'Event Pack 09' },
  'BT16-012_EP09': { sourceProduct: 'Event Pack 09' },
  'BT11-103_EP09': { sourceProduct: 'Event Pack 09' },
  'DB3-115_EP09': { sourceProduct: 'Event Pack 09' },
  'BT9-132_EP09': { sourceProduct: 'Event Pack 09' },
  'BT13-137_EP09': { sourceProduct: 'Event Pack 09' },
  'P-220_EP09': { sourceProduct: 'Event Pack 09' },
  'P-288_EP09': { sourceProduct: 'Event Pack 09' },
  'P-331_EP09': { sourceProduct: 'Event Pack 09' },
  'EB1-35_EP09': { sourceProduct: 'Event Pack 09' },

  // Event Pack 04
  'BT5-008_EP04': { sourceProduct: 'Event Pack 04' },
  'BT5-041_EP04': { sourceProduct: 'Event Pack 04' },
  'BT5-061_EP04': { sourceProduct: 'Event Pack 04' },
  'BT5-088_EP04': { sourceProduct: 'Event Pack 04' },
  'BT5-119_EP04': { sourceProduct: 'Event Pack 04' },
  'BT6-110_EP04': { sourceProduct: 'Event Pack 04' },
  'BT6-114_EP04': { sourceProduct: 'Event Pack 04' },
  'BT7-111_EP04': { sourceProduct: 'Event Pack 04' },
  'P-105_EP04': { sourceProduct: 'Event Pack 04' },
  'EX3-08_EP04': { sourceProduct: 'Event Pack 04' },

  // Event Pack 05
  'BT1-027_EP05': { sourceProduct: 'Event Pack 05' },
  'BT3-017_EP05': { sourceProduct: 'Event Pack 05' },
  'BT3-113_EP05': { sourceProduct: 'Event Pack 05' },
  'BT5-108_EP05': { sourceProduct: 'Event Pack 05' },
  'BT6-057_EP05': { sourceProduct: 'Event Pack 05' },
  'BT8-115_EP05': { sourceProduct: 'Event Pack 05' },
  'TB2-011_EP05': { sourceProduct: 'Event Pack 05' },
  'TB2-067_EP05': { sourceProduct: 'Event Pack 05' },
  'TB3-065_EP05': { sourceProduct: 'Event Pack 05' },
  'BT7-103_EP05': { sourceProduct: 'Event Pack 05' },

  // Event Pack 06
  'TB3-009_EP06': { sourceProduct: 'Event Pack 06' },
  'BT9-018_EP06': { sourceProduct: 'Event Pack 06' },
  'BT9-037_EP06': { sourceProduct: 'Event Pack 06' },
  'BT9-039_EP06': { sourceProduct: 'Event Pack 06' },
  'DB1-040_EP06': { sourceProduct: 'Event Pack 06' },
  'BT2-060_EP06': { sourceProduct: 'Event Pack 06' },
  'DB1-064_EP06': { sourceProduct: 'Event Pack 06' },
  'BT5-070_EP06': { sourceProduct: 'Event Pack 06' },
  'BT7-100_EP06': { sourceProduct: 'Event Pack 06' },
  'BT9-114_EP06': { sourceProduct: 'Event Pack 06' },

  // Event Pack 07
  'DB2-042_EP07': { sourceProduct: 'Event Pack 07' },
  'SD8-05_EP07': { sourceProduct: 'Event Pack 07' },
  'DB2-119_EP07': { sourceProduct: 'Event Pack 07' },
  'BT10-126_EP07': { sourceProduct: 'Event Pack 07' },
  'DB1-038_EP07': { sourceProduct: 'Event Pack 07' },
  'DB2-127_EP07': { sourceProduct: 'Event Pack 07' },
  'P-248_EP07': { sourceProduct: 'Event Pack 07' },
  'DB2-146_EP07': { sourceProduct: 'Event Pack 07' },
  'DB1-052_EP07': { sourceProduct: 'Event Pack 07' },
  'SD8-04_EP07': { sourceProduct: 'Event Pack 07' },

  // Event Pack 08
  'BT10-044_EP08': { sourceProduct: 'Event Pack 08' },
  'TB3-047_EP08': { sourceProduct: 'Event Pack 08' },
  'BT10-105_EP08': { sourceProduct: 'Event Pack 08' },
  'BT10-145_EP08': { sourceProduct: 'Event Pack 08' },
  'DB2-160_EP08': { sourceProduct: 'Event Pack 08' },
  'P-219_EP08': { sourceProduct: 'Event Pack 08' },
  'P-261_EP08': { sourceProduct: 'Event Pack 08' },
  'P-263_EP08': { sourceProduct: 'Event Pack 08' },
  'P-274_EP08': { sourceProduct: 'Event Pack 08' },
  'BT10-088_EP08': { sourceProduct: 'Event Pack 08' },
  // Event Pack 10
  'BT14-007_EP10': { sourceProduct: 'Event Pack 10' },
  'DB3-055_EP10': { sourceProduct: 'Event Pack 10' },
  'BT14-063_EP10': { sourceProduct: 'Event Pack 10' },
  'BT9-102_EP10': { sourceProduct: 'Event Pack 10' },
  'BT14-122_EP10': { sourceProduct: 'Event Pack 10' },
  'BT14-135_EP10': { sourceProduct: 'Event Pack 10' },
  'EX6-27_EP10': { sourceProduct: 'Event Pack 10' },
  'EX6-27_PR': { sourceProduct: 'Premium Anniversary Box 2023' },
  'P-333_EP10': { sourceProduct: 'Event Pack 10' },
  'EB1-62_EP10': { sourceProduct: 'Event Pack 10' },
  // Event Pack 11
  'BT13-130_EP11': { sourceProduct: 'Event Pack 11' },
  'EX11-07_EP11': { sourceProduct: 'Event Pack 11' },
  'DB2-092_EP11': { sourceProduct: 'Event Pack 11' },
  'DB3-040_EP11': { sourceProduct: 'Event Pack 11' },
  'DB3-013_EP11': { sourceProduct: 'Event Pack 11' },
  'BT8-033_EP11': { sourceProduct: 'Event Pack 11' },
  'DB2-156_EP11': { sourceProduct: 'Event Pack 11' },
  'BT14-097_EP11': { sourceProduct: 'Event Pack 11' },
  // Event Pack 12
  'DB1-003_EP12': { sourceProduct: 'Event Pack 12' },
  'BT14-005_EP12': { sourceProduct: 'Event Pack 12' },
  'SD11-02_EP12': { sourceProduct: 'Event Pack 12' },
  'BT11-035_EP12': { sourceProduct: 'Event Pack 12' },
  'DB1-036_EP12': { sourceProduct: 'Event Pack 12' },
  'BT16-045_EP12': { sourceProduct: 'Event Pack 12' },
  'BT21-058_EP12': { sourceProduct: 'Event Pack 12' },
  'BT21-077_EP12': { sourceProduct: 'Event Pack 12' },
  'DB3-089_EP12': { sourceProduct: 'Event Pack 12' },
  'DB3-093_EP12': { sourceProduct: 'Event Pack 12' },
  'DB2-097_EP12': { sourceProduct: 'Event Pack 12' },
  'EX13-14_EP12': { sourceProduct: 'Event Pack 12' },
  'BT13-146_EP12': { sourceProduct: 'Event Pack 12' },
  'DB2-165_EP12': { sourceProduct: 'Event Pack 12' },
  'DB2-174_EP12': { sourceProduct: 'Event Pack 12' },
  'EB1-55_EP12': { sourceProduct: 'Event Pack 12' },
  // Event Pack 13
  'DB3-101_EP13': { sourceProduct: 'Event Pack 13' },
  'BT9-110_EP13': { sourceProduct: 'Event Pack 13' },
  'BT10-090_EP13': { sourceProduct: 'Event Pack 13' },
  'TB3-029_EP13': { sourceProduct: 'Event Pack 13' },
  'EX13-04_EP13': { sourceProduct: 'Event Pack 13' },
  'BT23-063_EP13': { sourceProduct: 'Event Pack 13' },
  'BT8-031_EP13': { sourceProduct: 'Event Pack 13' },
  'BT8-074_EP13': { sourceProduct: 'Event Pack 13' },
  'BT8-015_EP13': { sourceProduct: 'Event Pack 13' },
  'BT8-051_EP13': { sourceProduct: 'Event Pack 13' },
  'BT18-006_EP13': { sourceProduct: 'Event Pack 13' },
  'BT18-144_EP13': { sourceProduct: 'Event Pack 13' },
  'BT22-136_EP13': { sourceProduct: 'Event Pack 13' },
  'BT18-086_EP13': { sourceProduct: 'Event Pack 13' },
  'BT22-134_EP13': { sourceProduct: 'Event Pack 13' },
  'BT23-108_EP13': { sourceProduct: 'Event Pack 13' },
  'BT5-112_EP13': { sourceProduct: 'Event Pack 13' },
  'EB1-13_EP15': { sourceProduct: 'Event Pack 15' },
  'BT5-108_EP13': { sourceProduct: 'Event Pack 13' },
  // Event Pack 14
  'DB2-129_EP14': { sourceProduct: 'Event Pack 14' },
  'BT14-060_EP14': { sourceProduct: 'Event Pack 14' },
  'BT19-036_EP14': { sourceProduct: 'Event Pack 14' },
  'P-383_EP14': { sourceProduct: 'Event Pack 14' },
  'XD01-10_EP14': { sourceProduct: 'Event Pack 14' },
  'BT13-082_EP14': { sourceProduct: 'Event Pack 14' },
  'BT18-143_EP14': { sourceProduct: 'Event Pack 14' },
  'BT11-132_EP14': { sourceProduct: 'Event Pack 14' },
  'SD18-02_EP14': { sourceProduct: 'Event Pack 14' },
  'BT18-069_EP14': { sourceProduct: 'Event Pack 14' },
  'BT16-140_EP14': { sourceProduct: 'Event Pack 14' },
  'P-159_EP14': { sourceProduct: 'Event Pack 14' },
  'SD17-02_EP14': { sourceProduct: 'Event Pack 14' },
  'BT16-018_EP14': { sourceProduct: 'Event Pack 14' },
  'BT16-069_EP14': { sourceProduct: 'Event Pack 14' },
  'BT16-092_EP14': { sourceProduct: 'Event Pack 14' },
  'BT16-125_EP14': { sourceProduct: 'Event Pack 14' },
  'SD14-05_EP14': { sourceProduct: 'Event Pack 14' },
  // Event Pack 15
  'BT13-151_EP15': { sourceProduct: 'Event Pack 15' },
  'BT8-065_EP15': { sourceProduct: 'Event Pack 15' },
  'BT10-077_EP15': { sourceProduct: 'Event Pack 15' },
  'BT16-091_EP15': { sourceProduct: 'Event Pack 15' },
  'BT10-030_EP15': { sourceProduct: 'Event Pack 15' },
  'BT9-023_EP15': { sourceProduct: 'Event Pack 15' },
  'EB1-63_EP15': { sourceProduct: 'Event Pack 15' },
  'BT10-010_EP15': { sourceProduct: 'Event Pack 15' },
  'P-113_EP15': { sourceProduct: 'Event Pack 15' },
  'DB3-059_EP15': { sourceProduct: 'Event Pack 15' },
  'BT20-121_EP15': { sourceProduct: 'Event Pack 15' },
  'BT15-073_EP15': { sourceProduct: 'Event Pack 15' },
  'P-191_EP15': { sourceProduct: 'Event Pack 15' },
  'P-262_EP15': { sourceProduct: 'Event Pack 15' },
  // Event Pack 16
  'BT3-027_EP16': { sourceProduct: 'Event Pack 16' },
  'BT21-052_EP16': { sourceProduct: 'Event Pack 16' },
  'P-403_EP16': { sourceProduct: 'Event Pack 16' },
  'EX6-30_EP16': { sourceProduct: 'Event Pack 16' },
  'BT5-073_EP16': { sourceProduct: 'Event Pack 16' },
  'BT17-004_EP16': { sourceProduct: 'Event Pack 16' },
  'P-455_EP16': { sourceProduct: 'Event Pack 16' },
  'BT10-123_EP16': { sourceProduct: 'Event Pack 16' },
  'BT12-113_EP16': { sourceProduct: 'Event Pack 16' },
  'BT10-062_EP16': { sourceProduct: 'Event Pack 16' },
  'EX19-12_EP16': { sourceProduct: 'Event Pack 16' },
  'BT13-137_EP16': { sourceProduct: 'Event Pack 16' },
  'P-405_EP16': { sourceProduct: 'Event Pack 16' },
  'TB1-023_EP16': { sourceProduct: 'Event Pack 16' },
  'BT13-098_EP16': { sourceProduct: 'Event Pack 16' },
  'EX6-36_EP16': { sourceProduct: 'Event Pack 16' },
  'BT12-128_EP16': { sourceProduct: 'Event Pack 16' },
  'EB1-20_EP16': { sourceProduct: 'Event Pack 16' },
  // Event Pack 17
  'BT24-133_EP17': { sourceProduct: 'Event Pack 17' },
  'BT17-134_EP17': { sourceProduct: 'Event Pack 17' },
  'BT4-107_EP17': { sourceProduct: 'Event Pack 17' },
  'DB3-136_EP17': { sourceProduct: 'Event Pack 17' },
  'BT25-083_EP17': { sourceProduct: 'Event Pack 17' },
  'P-082_EP17': { sourceProduct: 'Event Pack 17' },
  'DB3-012_EP17': { sourceProduct: 'Event Pack 17' },
  'BT12-108_EP17': { sourceProduct: 'Event Pack 17' },
  'BT7-073_EP17': { sourceProduct: 'Event Pack 17' },
  'BT25-140_EP17': { sourceProduct: 'Event Pack 17' },
  'BT22-127_EP17': { sourceProduct: 'Event Pack 17' },
  'BT22-112_EP17': { sourceProduct: 'Event Pack 17' },
  'BT21-062_EP17': { sourceProduct: 'Event Pack 17' },
  'BT25-130_EP17': { sourceProduct: 'Event Pack 17' },
  'BT24-063_EP17': { sourceProduct: 'Event Pack 17' },
  'BT20-011_EP17': { sourceProduct: 'Event Pack 17' },
  'BT25-009_EP17': { sourceProduct: 'Event Pack 17' },
  'BT25-107_EP17': { sourceProduct: 'Event Pack 17' },
  'P-005_PR': { sourceProduct: 'Anime Expo 2017 - Puzzle Hunt' },
  // Event Pack 18
  'BT27-048_EP18': { sourceProduct: 'Event Pack 18' },
  'SD23-04_EP18': { sourceProduct: 'Event Pack 18' },
  'BT27-019_EP18': { sourceProduct: 'Event Pack 18' },
  'BT10-055_EP18': { sourceProduct: 'Event Pack 18' },
  'BT14-083_EP18': { sourceProduct: 'Event Pack 18' },
  'BT11-050_EP18': { sourceProduct: 'Event Pack 18' },
  'DB2-029_EP18': { sourceProduct: 'Event Pack 18' },
  'P-537_EP18': { sourceProduct: 'Event Pack 18' },
  'BT24-136_EP18': { sourceProduct: 'Event Pack 18' },
  'BT11-127_EP18': { sourceProduct: 'Event Pack 18' },
  'DB3-101_EP18': { sourceProduct: 'Event Pack 18' },
  'P-614_EP18': { sourceProduct: 'Event Pack 18' },
  'BT8-074_EP18': { sourceProduct: 'Event Pack 18' },
  'BT25-120_EP18': { sourceProduct: 'Event Pack 18' },
  'BT8-015_EP18': { sourceProduct: 'Event Pack 18' },
  'BT13-082_EP18': { sourceProduct: 'Event Pack 18' },
  'BT23-115_EP18': { sourceProduct: 'Event Pack 18' },
  'BT16-045_EP18': { sourceProduct: 'Event Pack 18' },
  'BT1-005_PR': { 
    sourceProduct: 'BCC Battles (Dec 2018) / National Finals 2018 (US/CA/OC/AS/EU)', 
    releaseDate: 'Diciembre de 2018' 
  },
  'BT1-005_PR02': { sourceProduct: 'US: National Championship Finals 2018' },
  'BT5-053_PR': { sourceProduct: 'Gift Box 01' },
  'BT1-010_PR': { sourceProduct: 'Winner - UNION FORCE Release Tournament' },
  'BT1-014_PR': { sourceProduct: 'Anniversary Box 2019' },
  'BT1-030_PR': { sourceProduct: 'Launch Kit' },
  'BT1-045_PR': { sourceProduct: 'Winner - UNION FORCE Release Tournament' },
  'BT1-069_PR': { sourceProduct: 'Winner - UNION FORCE Release Tournament' },
  'BT1-100_PR': { sourceProduct: 'Winner - UNION FORCE Release Tournament' },
  'BT2-022_PR': { sourceProduct: 'Winner - CROSS WORLDS Release Tournament' },
  'BT2-052_PR': { sourceProduct: 'Winner - CROSS WORLDS Release Tournament' },
  'BT2-083_PR': { sourceProduct: 'Winner - CROSS WORLDS Release Tournament' },
  'BT2-039_PR': { sourceProduct: 'Winner - MIRACULOUS REVIVAL Release Tournament' },
  'BT2-094_PR': { sourceProduct: 'Winner - MIRACULOUS REVIVAL Release Tournament' },
  'BT3-015_PR': { sourceProduct: 'Winner - MIRACULOUS REVIVAL Release Tournament' },
  'BT2-064_PR': { sourceProduct: 'Winner - DESTROYER KINGS Release Tournament' },
  'BT2-064_PR02': { sourceProduct: 'Mythic Booster' },
  'TB3-045_MB': { sourceProduct: 'Mythic Booster' },
  'TB3-051_MB': { sourceProduct: 'Mythic Booster' },
  'P-172_PR': { sourceProduct: 'Mythic Booster' },
  'P-212_PR': { sourceProduct: 'Mythic Booster' },
  'P-219_TV': { sourceProduct: '2021 Tournament Pack Vault Set' },
  'P-219_MB': { sourceProduct: 'Mythic Booster' },
  'P-274_MB': { sourceProduct: 'Mythic Booster' },
  'P-261_TV': { sourceProduct: '2021 Tournament Pack Vault Set' },
  'P-284_TV': { sourceProduct: '2021 Tournament Pack Vault Set' },
  'P-293_TV': { sourceProduct: '2021 Tournament Pack Vault Set' },
  'P-302_TV': { sourceProduct: '2021 Tournament Pack Vault Set' },
  'P-310_TV': { sourceProduct: '2021 Tournament Pack Vault Set' },
  'P-261_MB': { sourceProduct: 'Mythic Booster' },
  'P-260_MB': { sourceProduct: 'Mythic Booster' },
  'P-219_PCC': { sourceProduct: "Player's Choice Campaign" },
  'P-223_TP': { sourceProduct: 'UW Tournament Pack Vol 1' },
  'P-223_PCC': { sourceProduct: "Player's Choice Campaign" },
  'BT3-063_PR': { sourceProduct: 'Championship 2024 Finals Pack' },
  'BT3-063_PR02': { sourceProduct: 'Championship 2024 Finals EX Pack (Finalist ver.)' },
  'BT3-005_PR': { sourceProduct: 'Winner - COLOSSAL WARFARE Release Tournament' },
  'BT3-039_PR': { sourceProduct: 'Winner - COLOSSAL WARFARE Release Tournament' },
  'BT3-075_PR': { sourceProduct: 'Winner - COLOSSAL WARFARE Release Tournament' },
  'BT3-105_PR': { sourceProduct: 'Winner - COLOSSAL WARFARE Release Tournament' },
  'BT3-117_PR': { sourceProduct: 'Winner - COLOSSAL WARFARE Release Tournament' },
  'BT1-005_PR03': { sourceProduct: 'Magnificent Collection' },
  'BT1-005_PR04': { sourceProduct: 'Anniversary Box 2021' },
  'BT1-052_PR02': { sourceProduct: 'Anniversary Box 2019' },
  'BT1-052_PR03': { sourceProduct: 'EXPANSION SET Magnificent Collection -Fusion Hero-' },
  'BT1-053_PR02': { sourceProduct: 'EXPANSION SET Magnificent Collection -Fusion Hero-' },
  'BT1-053_PR05': { sourceProduct: 'Alt Art Card Set 2023' },
  'BT1-055_PR02': { sourceProduct: 'EXPANSION SET Magnificent Collection -Fusion Hero-' },
  'BT1-110_PR03': { sourceProduct: 'EXPANSION SET Magnificent Collection -Forsaken Warrior-' },
  'BT1-052_EP03': { sourceProduct: 'Event Pack 03' },
  'BT1-053_PR': { sourceProduct: 'Anniversary Box 2019' },
  'BT1-055_PR': { sourceProduct: 'Anniversary Box 2019' },
  'BT4-012_EP03': { sourceProduct: 'Event Pack 03' },
  'BT4-048_EP03': { sourceProduct: 'Event Pack 03' },
  'BT6-060_EP03': { sourceProduct: 'Event Pack 03' },
  'BT4-093_EP03': { sourceProduct: 'Event Pack 03' },
  'BT1-109_EP03': { sourceProduct: 'Event Pack 03' },
  'BT5-117_EP03': { sourceProduct: 'Event Pack 03' },
  'BT4-118_EP03': { sourceProduct: 'Event Pack 03' },
  'BT3-120_EP03': { sourceProduct: 'Event Pack 03' },
  'P-618_PR': { sourceProduct: 'Deluxe Pack 2024 Vol.2' },
  'P-619_PR': { sourceProduct: 'Deluxe Pack 2024 Vol.2' },
  'BT22-033_PR': { sourceProduct: 'Premium Alt-Art Card Set 2024 Vol.1' },
  'BT21-111_PR': { sourceProduct: 'Premium Alt-Art Card Set 2024 Vol.1' },
  'BT20-082_PR': { sourceProduct: 'Premium Alt-Art Card Set 2024 Vol.1' },
  'BT18-130_PR': { sourceProduct: 'Premium Alt-Art Card Set 2024 Vol.1' },
  'EX23-09_PR': { sourceProduct: 'Premium Alt-Art Card Set 2024 Vol.1' },
  'BT10-140_PR': { sourceProduct: 'Premium Alt-Art Card Set 2024 Vol.2' },
  'BT18-069_PR02': { sourceProduct: 'Premium Alt-Art Card Set 2024 Vol.2' },
  'BT22-135_PR': { sourceProduct: 'Premium Alt-Art Card Set 2024 Vol.2' },
  'SD17-02_PR04': { sourceProduct: 'Premium Alt-Art Card Set 2024 Vol.2' },
  'SD22-06_PR': { sourceProduct: 'Premium Alt-Art Card Set 2024 Vol.2' },
  'BT22-137_PR': { sourceProduct: 'TOP 16 Alt.Art card Vol.1' },
  'BT21-079_PR': { sourceProduct: 'TOP 16 Alt-Art card Vol.2' },
  'BT11-001_PR': { sourceProduct: 'Championship 2024 Golden Card Vol.1' },
  'BT24-055_PR02': { sourceProduct: 'Championship 2024 Golden Card Vol.2' },
  'BT1-111_PR02': { sourceProduct: 'Versión exclusiva de Europa' },
  'FB01-005_TP': { sourceProduct: 'Tournament Pack 01' },
  'FB01-049_TP': { sourceProduct: 'Tournament Pack 01' },
  'FB01-049_TP_W': { sourceProduct: 'Tournament Pack 01' },
  'FB01-057_TP': { sourceProduct: 'Tournament Pack 01' },
  'FB01-087_TP': { sourceProduct: 'Tournament Pack 01' },
  'FB01-087_TP_W': { sourceProduct: 'Tournament Pack 01' },
  'FB01-088_TP': { sourceProduct: 'Tournament Pack 01' },
  'FB01-124_TP': { sourceProduct: 'Tournament Pack 01' },
  'FB01-128_TP': { sourceProduct: 'Tournament Pack 01' },
  'FB01-128_TP_W': { sourceProduct: 'Tournament Pack 01' },
  'FS01-06_TP': { sourceProduct: 'Tournament Pack 01' },
  'FS01-06_TP_W': { sourceProduct: 'Tournament Pack 01' },
  'FB02-004_TP': { sourceProduct: 'Tournament Pack 02' },
  'FB02-034_TP': { sourceProduct: 'Tournament Pack 02' },
  'FB02-047_TP': { sourceProduct: 'Tournament Pack 02' },
  'FB02-077_TP': { sourceProduct: 'Tournament Pack 02' },
  'FB02-051_TP': { sourceProduct: 'Tournament Pack 02' },
  'FB02-088_TP': { sourceProduct: 'Tournament Pack 02' },
  'FB02-110_TP': { sourceProduct: 'Tournament Pack 02' },
  'FB02-136_TP': { sourceProduct: 'Tournament Pack 02' },
  'FB02-034_TP_W': { sourceProduct: 'Tournament Pack 02' },
  'FB02-051_TP_W': { sourceProduct: 'Tournament Pack 02' },
  'FB02-077_TP_W': { sourceProduct: 'Tournament Pack 02' },
  'FB02-136_TP_W': { sourceProduct: 'Tournament Pack 02' },
  'FB01-096_UB_W': { sourceProduct: 'Ultimate Battle 2024 VOL 1' },
  'FS04-12_UB_T8': { sourceProduct: 'Ultimate Battle 2024 VOL 1' },
  'FB01-004_AS': { sourceProduct: 'Anniversary Set 2025' },
  'FB02-018_AS': { sourceProduct: 'Anniversary Set 2025' },
  'FB04-033_AS': { sourceProduct: 'Anniversary Set 2025' },
  'FS02-15_AS': { sourceProduct: 'Anniversary Set 2025' },
  'FB01-078_AS': { sourceProduct: 'Anniversary Set 2025' },
  'FS03-16_AS': { sourceProduct: 'Anniversary Set 2025' },
  'FB02-119_AS': { sourceProduct: 'Anniversary Set 2025' },
  'FS04-11_AS': { sourceProduct: 'Anniversary Set 2025' },
  'FB03-125_AS': { sourceProduct: 'Anniversary Set 2025' },
  'FB04-104_AS': { sourceProduct: 'Anniversary Set 2025' },
  'FB01-007_AS': { sourceProduct: 'Anniversary Set 2025' },
  'FS02-10_AS': { sourceProduct: 'Anniversary Set 2025' },
  'FB04-068_AS': { sourceProduct: 'Anniversary Set 2025' },
  'FB05-074_AS': { sourceProduct: 'Anniversary Set 2025' },
  'FB03-127_AS': { sourceProduct: 'Anniversary Set 2025' },
  'CP01': { sourceProduct: 'Championship Pack 01' },
  'FB01-005_CP': { sourceProduct: 'Championship Pack 01' },
  'FB01-005_CP_A': { sourceProduct: 'Championship Pack 01' },
  'FB02-033_CP': { sourceProduct: 'Championship Pack 01' },
  'FB02-033_CP_A': { sourceProduct: 'Championship Pack 01' },
  'FB02-039_CP': { sourceProduct: 'Championship Pack 01' },
  'FB02-039_CP_A': { sourceProduct: 'Championship Pack 01' },
  'FB02-042_CP': { sourceProduct: 'Championship Pack 01' },
  'FB02-042_CP_A': { sourceProduct: 'Championship Pack 01' },
  'FB02-085_CP': { sourceProduct: 'Championship Pack 01' },
  'FB02-085_CP_A': { sourceProduct: 'Championship Pack 01' },
  'FB02-086_CP': { sourceProduct: 'Championship Pack 01' },
  'FB02-086_CP_A': { sourceProduct: 'Championship Pack 01' },
  'FB02-132_CP': { sourceProduct: 'Championship Pack 01' },
  'FB02-132_CP_A': { sourceProduct: 'Championship Pack 01' },
  'FB02-137_CP': { sourceProduct: 'Championship Pack 01' },
  'FB02-137_CP_A': { sourceProduct: 'Championship Pack 01' },
  'FB01-139_AA': { sourceProduct: 'Booster Box FB01' },
  'FB02-139_AA': { sourceProduct: 'Booster Box FB02' },
  'FB03-140_AA': { sourceProduct: 'Booster Box FB03' },
  'FB04-129_AA': { sourceProduct: 'Booster Box FB04' },
  'FB05-119_AA': { sourceProduct: 'Booster Box FB05' },
  'FB05-120_AA': { sourceProduct: 'Booster Box FB05' },
  'FB05-119_RE': { sourceProduct: 'Championship Pack 01' },
  'FB02-133_RE': { sourceProduct: 'Championship 2024 Wave 1' },
  'FB01-015_RE': { sourceProduct: 'Championship 2024 Wave 1' },
  'FP-001_SE': { sourceProduct: 'Serial Collection Wave 1' },
  'FP-013_W_G': { sourceProduct: 'Winner Release Event FB02' },
  'TP02_NORMAL_VIEW': { sourceProduct: 'Tournament Pack 02' },
  'TP02_WINNER_VIEW': { sourceProduct: 'Tournament Pack 02' },
  'TP03_NORMAL_VIEW': { sourceProduct: 'Tournament Pack 03' },
  'TP03_WINNER_VIEW': { sourceProduct: 'Tournament Pack 03' },
  'TP04_NORMAL_VIEW': { sourceProduct: 'Tournament Pack 04' },
  'TP04_WINNER_VIEW': { sourceProduct: 'Tournament Pack 04' },
  'TP05_NORMAL_VIEW': { sourceProduct: 'Tournament Pack 05' },
  'TP05_WINNER_VIEW': { sourceProduct: 'Tournament Pack 05' },
  'TP06_NORMAL_VIEW': { sourceProduct: 'Tournament Pack 06' },
  'TP06_WINNER_VIEW': { sourceProduct: 'Tournament Pack 06' },
  
  // Premium Alt-Art Card Set 2026 Vol.2
    'BT26-049_CH26_W2_T16': { sourceProduct: 'CHAMPIONSHIP 26-27 Online/Offline Regionals Wave 2 Top 16 Alt-Art Card' },
  'BT28-078_CH26_GLD2': { sourceProduct: 'CHAMPIONSHIP 26-27 Golden Card 2026 Vol.2' },
  // CHAMPIONSHIP 26-27 Finals
  'BT1-053_PR06': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Pack' },
  'BT13-135_PR02': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Pack' },
  'BT19-150_PR02': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Pack' },
  'BT20-099_PR02': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Pack' },
  'BT24-118_PR03': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Pack' },
  'BT25-137_PR02': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Pack' },
  'BT26-019_PR': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Pack' },
  'BT26-031_PR02': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Championship Top 16 Alt-Art Leader Card' },
  'BT26-128_PR02': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Pack' },
  'BT27-039_PR02': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Pack' },
  'BT27-088_PR': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Pack' },
  'BT27-138_PR02': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Pack' },
  'BT28-081_PR': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Pack' },
  'BT29-149_PR': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Championship Top 16 Alt-Art Card' },
  'BT31-001_PR02': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Championship Alt-Art Leader Card Top 1~3' },
  'EX19-12_PR02': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Pack' },
  'EX21-04_PR02': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Pack' },
  'EX23-09_PR02': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Pack' },
  'P-219_PR04': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Pack' },
  'P-575_PR03': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Pack' },
  'P-690_PR02': { sourceProduct: 'CHAMPIONSHIP 26-27 Finals Pack' },
  'BT22-034_PACS2': { sourceProduct: 'Premium Alt-Art Card Set 2026 Vol.2' },
  'BT26-128_PACS2': { sourceProduct: 'Premium Alt-Art Card Set 2026 Vol.2' },
  'BT27-059_PACS2': { sourceProduct: 'Premium Alt-Art Card Set 2026 Vol.2' },
  'BT28-003_PACS2': { sourceProduct: 'Premium Alt-Art Card Set 2026 Vol.2' },
  'BT28-083_PACS2': { sourceProduct: 'Premium Alt-Art Card Set 2026 Vol.2' },
  // Event Pack 19
  'BT27-025_EP19': { sourceProduct: 'Event Pack 19' },
  'BT5-044_EP19': { sourceProduct: 'Event Pack 19' },
  'BT5-112_EP19': { sourceProduct: 'Event Pack 19' },
  'BT10-010_EP19': { sourceProduct: 'Event Pack 19' },
  'BT21-041_EP19': { sourceProduct: 'Event Pack 19' },
  'BT24-083_EP19': { sourceProduct: 'Event Pack 19' },
  'BT27-021_EP19': { sourceProduct: 'Event Pack 19' },
  'BT27-059_EP19': { sourceProduct: 'Event Pack 19' },
  'BT27-064_EP19': { sourceProduct: 'Event Pack 19' },
  'BT27-076_EP19': { sourceProduct: 'Event Pack 19' },
  'BT28-034_EP19': { sourceProduct: 'Event Pack 19' },
  'BT28-113_EP19': { sourceProduct: 'Event Pack 19' },
  'BT28-124_EP19': { sourceProduct: 'Event Pack 19' },
  'BT28-139_EP19': { sourceProduct: 'Event Pack 19' },
  'DB3-089_EP19': { sourceProduct: 'Event Pack 19' },
  'EX10-05_EP19': { sourceProduct: 'Event Pack 19' },
  'P-473_EP19': { sourceProduct: 'Event Pack 19' },
  'P-680_EP19': { sourceProduct: 'Event Pack 19' },
  // Visually verified existing Masters Championship, Gift Collection & Release Tournament Alt-Arts
  'FP_SPARKING_ZERO': { sourceProduct: 'Dragon Ball: Sparking! ZERO Collector\'s Edition' },
  'MASTERS_CHAMPIONSHIP_2020_PRIZES': { sourceProduct: 'Championship & Premier TO Online Event Series 2020' },
  'MASTERS_CHAMPIONSHIP_2022_PRIZES': { sourceProduct: 'Championship 2022 Regionals, Zenkai Cup & Finals' },
  'MASTERS_CHAMPIONSHIP_2023_PRIZES': { sourceProduct: 'Championship 2023 Alt-Art Card Sets & Store Championship' },
  'MASTERS_CHAMPIONSHIP_2024_PRIZES': { sourceProduct: 'Championship 2024 Regionals, Finals & Premium Alt-Art' },
  'MASTERS_CHAMPIONSHIP_2025_PRIZES': { sourceProduct: 'Championship 2025 Regionals & Finals' },
  'MASTERS_CHAMPIONSHIP_2026_PRIZES': { sourceProduct: 'Championship 26-27 Regionals & Finals' },
  'MASTERS_RELEASE_TOURNAMENT_WINNERS': { sourceProduct: 'Release Tournament Winners (2017–2018)' },
  'MASTERS_GIFT_COLLECTION_2022': { sourceProduct: 'Gift Collection 2022 (Alt-Art)' },
  'BT14-029_PR02': { sourceProduct: 'Gift Collection 2022 (Alt-Art)' },
  'BT15-119_SPR02': { sourceProduct: 'Gift Collection 2022 (Alt-Art)' },
  'BT1-107_PR': { sourceProduct: 'Winner - CROSS WORLDS Release Tournament' },
  'BT3-104_PR': { sourceProduct: 'Winner - MIRACULOUS REVIVAL Release Tournament' },
  'BT4-111_PR': { sourceProduct: 'Winner - MIRACULOUS REVIVAL Release Tournament' },
  'BT7-025_PR': { sourceProduct: 'Championship 2019 Finals (Limited Leader)' },
  'BT5-115_ALT': { sourceProduct: 'Premier TO Online Event Series 2020 (Alt-Art Silver Foil)' },
  'BT6-047_ALT': { sourceProduct: 'Premier TO Online Event Series 2020 (Alt-Art Silver Foil)' },
  'BT9-122_W': { sourceProduct: 'Championship 2020 / Premier TO Online Event Series 2020 (Champion)' },
  'BT10-033_W': { sourceProduct: 'Premier TO Online Event Series 2020 (Winner Gold Stamp)' },
  'BT10-096_W': { sourceProduct: 'Premier TO Online Event Series 2020 (Winner Gold Stamp)' },
  'DB3-134_W': { sourceProduct: 'Premier TO Online Event Series 2020 (Winner Gold Stamp)' },
  'BT7-023_W': { sourceProduct: 'Championship 2020 (Winner)' },
  'DB1-066_W': { sourceProduct: 'Championship 2020 (Winner)' },
  'BT14-037_PR': { sourceProduct: 'Championship 2022 Regionals (Top 4)' },
  'DB3-065_PR': { sourceProduct: 'Championship 2022 Regionals (Top 16)' },
  'BT9-005_PR': { sourceProduct: 'Championship 2022 Regionals (Top 32)' },
  'EB1-43_PR': { sourceProduct: 'Store Championship 2022 (Winner Alt-Art)' },
  'BT1-111_PR': { sourceProduct: 'Zenkai Cup 2022 Champion — Serial Number Card (000/600)' },
  'BT18-003_PR': { sourceProduct: 'Zenkai Cup 2022 (Champion)' },
  'BT18-005_PR': { sourceProduct: 'Zenkai Cup 2022 (Top 8)' },
  'BT18-107_PR02': { sourceProduct: 'Zenkai Cup 2022 (Top 32)' },
  'BT18-034_PR': { sourceProduct: 'Zenkai Cup 2022 (Top 64)' },
  'BT18-063_PR': { sourceProduct: 'Zenkai Cup 2022 (Participation)' },
  'BT18-001_PR': { sourceProduct: 'Championship 2022 Finals (Top 1–3 Gold Foil Leader)' },
  'BT18-030_PR': { sourceProduct: 'Championship 2022 Finals (Top 1–3 Gold Foil Leader)' },
  'BT18-089_PR': { sourceProduct: 'Championship 2022 Finals (Top 1–3 Gold Foil Leader)' },
  'BT16-071_PR02': { sourceProduct: 'Championship 2022 Finals (Top 16 Metal Leader)' },
  'BT14-045_PR': { sourceProduct: 'Championship 2023 Alt-Art Card Set Vol.1 (Top 16)' },
  'DB1-048_PR': { sourceProduct: 'Championship 2023 Alt-Art Card Set Vol.1 (Top 16)' },
  'P-246_PR': { sourceProduct: 'Championship 2023 Alt-Art Card Set Vol.1 (Top 16)' },
  'BT9-105_PR': { sourceProduct: 'Championship 2023 Alt-Art Card Set Vol.2 (Top 16)' },
  'P-331_PR': { sourceProduct: 'Championship 2023 Alt-Art Card Set Vol.2 (Top 16)' },
  'P-394_PR02': { sourceProduct: 'Championship 2023 Alt-Art Card Set Vol.2 (Top 16)' },
  'EX9-06_PR': { sourceProduct: 'Championship 2023 Alt-Art Card Set Vol.3 (Top 16)' },
  'P-427_PR': { sourceProduct: 'Championship 2023 Alt-Art Card Set Vol.3 (Top 16)' },
  'P-372_PR': { sourceProduct: 'Store Championship 2023 (Winner)' },
  'BT22-138_PR': { sourceProduct: 'Championship 2024 Regionals / Store Regionals (Alt-Art)' },
  'BT26-060_PR02': { sourceProduct: 'Championship 2024 Finals (Top 1–3 Golden Leader)' },
  'BT26-032_PR02': { sourceProduct: 'Championship 2024 Finals (Top 16 Alt-Art Leader)' },
  'BT19-152_PR': { sourceProduct: 'Championship 2025 Wave 1 (Serial Number Card)' },
  'BT21-097_PR03': { sourceProduct: 'Championship 2025 Wave 1 (Top 16 Alt-Art)' },
  'BT23-033_PR02': { sourceProduct: 'Championship 2025 Wave 2 (Top 4 Alt-Art)' },
  'BT26-061_PR02': { sourceProduct: 'Championship 2025 Wave 2 Champion (Golden Card)' },
  'BT25-098_PR02': { sourceProduct: 'Championship 2025 Finals (Top 1–3 Golden Leader)' },
  'BT27-001_PR02': { sourceProduct: 'Championship 2025 Finals (Alt-Art Leader)' },
  'BT27-140_PR': { sourceProduct: 'Championship 2025 Finals (Alt-Art SCR)' },
  'BT22-116_PR': { sourceProduct: 'Championship 26-27 Regionals Wave 1 (Alt-Art)' },
  'BT27-139_PR': { sourceProduct: 'Championship 26-27 Regionals Wave 1 (Serial Number Card)' },
  'EX24-01_PR02': { sourceProduct: 'Championship 26-27 Regionals Wave 1 (Golden Card)' },
  // TP03 Cards Metadata
  'FB03-011_BCGF': { sourceProduct: 'Bandai Card Games Fest 2024' },
  'FB02-007_UB_V2_T8': { sourceProduct: 'Ultimate Battle 2024 VOL 2' },
  'FB02-061_UB_V2_W': { sourceProduct: 'Ultimate Battle 2024 VOL 2' },
  'FB03-014_TP': { sourceProduct: 'Tournament Pack 03' },
  'FB03-032_TP': { sourceProduct: 'Tournament Pack 03' },
  'FB03-052_TP': { sourceProduct: 'Tournament Pack 03' },
  'FB03-061_TP': { sourceProduct: 'Tournament Pack 03' },
  'FB03-073_TP': { sourceProduct: 'Tournament Pack 03' },
  'FB03-081_TP': { sourceProduct: 'Tournament Pack 03' },
  'FB03-122_TP': { sourceProduct: 'Tournament Pack 03' },
  'FB03-124_TP': { sourceProduct: 'Tournament Pack 03' },
  
  'FB03-032_TP_W': { sourceProduct: 'Tournament Pack 03' },
  'FB03-061_TP_W': { sourceProduct: 'Tournament Pack 03' },
  'FB03-081_TP_W': { sourceProduct: 'Tournament Pack 03' },
  'FB03-124_TP_W': { sourceProduct: 'Tournament Pack 03' },
  'FB03-022_TP': { sourceProduct: 'Tournament Pack 04' },
  'FB03-024_TP': { sourceProduct: 'Tournament Pack 04' },
  'FB03-024_TP_W': { sourceProduct: 'Tournament Pack 04' },
  'FB03-050_TP': { sourceProduct: 'Tournament Pack 04' },
  'FB03-050_TP_W': { sourceProduct: 'Tournament Pack 04' },
  'FB03-057_TP': { sourceProduct: 'Tournament Pack 04' },
  'FB03-086_TP': { sourceProduct: 'Tournament Pack 04' },
  'FB03-086_TP_W': { sourceProduct: 'Tournament Pack 04' },
  'FB03-101_TP': { sourceProduct: 'Tournament Pack 04' },
  'FB03-114_TP': { sourceProduct: 'Tournament Pack 04' },
  'FB03-114_TP_W': { sourceProduct: 'Tournament Pack 04' },
  'FB03-132_TP': { sourceProduct: 'Tournament Pack 04' },
  'FB03-093_UB_V3_T8': { sourceProduct: 'Ultimate Battle 2024 VOL 3' },
  'FS03-10_UB_V3_W': { sourceProduct: 'Ultimate Battle 2024 VOL 3' },
  'FP-027_RE_FB04_W': { sourceProduct: 'Winner Release Event FB04' },
  'FS06-01_CE_G': { sourceProduct: 'Celebration Event' },
  'FS07-01_CE_G': { sourceProduct: 'Celebration Event' },
  'SL-CH-W1': { sourceProduct: 'Championship 2024 Wave 1' },
  'PM-CH-W1': { sourceProduct: 'Championship 2024 Wave 1' },
  // Masters — Anniversary Box 2019 (EX06)
  'BT1-079_PR': { sourceProduct: 'Anniversary Box 2019' },
  'BT3-104_PR02': { sourceProduct: 'Anniversary Box 2019' },
  'BT5-116_PR': { sourceProduct: 'Anniversary Box 2019' },
  'TB1-008_PR': { sourceProduct: 'Anniversary Box 2019' },
  'TB1-076_PR': { sourceProduct: 'Anniversary Box 2019' },
  'P-008_PR': { sourceProduct: 'Anniversary Box 2019' },
  'P-018_EX06': { sourceProduct: 'Anniversary Box 2019' },
  'P-033_EX06': { sourceProduct: 'Anniversary Box 2019' },
  'P-036_PR': { sourceProduct: 'Anniversary Box 2019' },
  'P-041_PR': { sourceProduct: 'Anniversary Box 2019' },
  'P-049_PR02': { sourceProduct: 'Anniversary Box 2019' },
  'P-074_PR': { sourceProduct: 'Anniversary Box 2019' },
  'P-077_PR': { sourceProduct: 'Anniversary Box 2019' },
  'P-078_PR': { sourceProduct: 'Anniversary Box 2019' },
  'P-080_PR': { sourceProduct: 'Anniversary Box 2019' },
  'P-089_PR': { sourceProduct: 'Anniversary Box 2019' },
  // Masters — Magnificent Collection -Fusion Hero- (EX07)
  'BT3-118_PR': { sourceProduct: 'EXPANSION SET Magnificent Collection -Fusion Hero-' },
  'BT5-034_PR': { sourceProduct: 'EXPANSION SET Magnificent Collection -Fusion Hero-' },
  'BT5-041_EX07': { sourceProduct: 'EXPANSION SET Magnificent Collection -Fusion Hero-' },
  'BT5-050_PR': { sourceProduct: 'EXPANSION SET Magnificent Collection -Fusion Hero-' },
  'BT6-004_PR02': { sourceProduct: 'EXPANSION SET Magnificent Collection -Fusion Hero-' },
  'BT6-005_PR02': { sourceProduct: 'EXPANSION SET Magnificent Collection -Fusion Hero-' },
  'BT6-008_PR02': { sourceProduct: 'EXPANSION SET Magnificent Collection -Fusion Hero-' },
  'BT6-009_PR02': { sourceProduct: 'EXPANSION SET Magnificent Collection -Fusion Hero-' },
  'SD2-03_PR': { sourceProduct: 'EXPANSION SET Magnificent Collection -Fusion Hero-' },
  'P-091_PR': { sourceProduct: 'EXPANSION SET Magnificent Collection -Fusion Hero-' },
  'P-108_PR': { sourceProduct: 'EXPANSION SET Magnificent Collection -Fusion Hero-' },
  // Masters — Magnificent Collection -Forsaken Warrior- (EX08)
  'BT3-088_PR': { sourceProduct: 'EXPANSION SET Magnificent Collection -Forsaken Warrior-' },
  'BT4-075_PR': { sourceProduct: 'EXPANSION SET Magnificent Collection -Forsaken Warrior-' },
  'BT4-078_PR': { sourceProduct: 'EXPANSION SET Magnificent Collection -Forsaken Warrior-' },
  'BT4-084_PR': { sourceProduct: 'EXPANSION SET Magnificent Collection -Forsaken Warrior-' },
  'BT4-091_PR': { sourceProduct: 'EXPANSION SET Magnificent Collection -Forsaken Warrior-' },
  'BT4-095_PR': { sourceProduct: 'EXPANSION SET Magnificent Collection -Forsaken Warrior-' },
  'BT4-118_PR02': { sourceProduct: 'EXPANSION SET Magnificent Collection -Forsaken Warrior-' },
  'BT5-088_EX08': { sourceProduct: 'EXPANSION SET Magnificent Collection -Forsaken Warrior-' },
  'BT5-101_PR': { sourceProduct: 'EXPANSION SET Magnificent Collection -Forsaken Warrior-' },
  'P-036_PR03': { sourceProduct: 'EXPANSION SET Magnificent Collection -Forsaken Warrior-' },
  'P-090_PR': { sourceProduct: 'EXPANSION SET Magnificent Collection -Forsaken Warrior-' },
  'P-092_PR': { sourceProduct: 'EXPANSION SET Magnificent Collection -Forsaken Warrior-' },
  'P-110_PR': { sourceProduct: 'EXPANSION SET Magnificent Collection -Forsaken Warrior-' },
  'P-111_PR': { sourceProduct: 'EXPANSION SET Magnificent Collection -Forsaken Warrior-' },
  'P-115_PR': { sourceProduct: 'EXPANSION SET Magnificent Collection -Forsaken Warrior-' },
  // Masters — Anniversary Box 2020 (EX13)
  'BT3-105_PR02': { sourceProduct: 'Anniversary Box 2020' },
  'BT4-108_PR': { sourceProduct: 'Anniversary Box 2020' },
  'BT7-021_PR02': { sourceProduct: 'Anniversary Box 2020' },
  'TB2-024_PR': { sourceProduct: 'Anniversary Box 2020' },
  'TB3-048_PR': { sourceProduct: 'Anniversary Box 2020' },
  'DB1-014_PR': { sourceProduct: 'Anniversary Box 2020' },
  'DB1-021_PR': { sourceProduct: 'Anniversary Box 2020' },
  'DB1-061_PR': { sourceProduct: 'Anniversary Box 2020' },
  'DB1-088_PR': { sourceProduct: 'Anniversary Box 2020' },
  'DB1-090_PR': { sourceProduct: 'Anniversary Box 2020' },
  'DB1-091_PR': { sourceProduct: 'Anniversary Box 2020' },
  'DB1-092_PR': { sourceProduct: 'Anniversary Box 2020' },
  'DB1-093_PR': { sourceProduct: 'Anniversary Box 2020' },
  'EX1-01_PR': { sourceProduct: 'Anniversary Box 2020' },
  'EX3-18_PR': { sourceProduct: 'Anniversary Box 2020' },
  'EX5-04_PR': { sourceProduct: 'Anniversary Box 2020' },
  'P-121_PR': { sourceProduct: 'Anniversary Box 2020' },
  'P-142_PR': { sourceProduct: 'Anniversary Box 2020' },
  'P-159_PR': { sourceProduct: 'Anniversary Box 2020' },
  'P-177_PR': { sourceProduct: 'Anniversary Box 2020' },
  // Masters — Anniversary Box 2021 (EX19)
  'BT5-073_PR': { sourceProduct: 'Anniversary Box 2021' },
  'BT5-112_PR02': { sourceProduct: 'Anniversary Box 2021' },
  'BT6-117_PR': { sourceProduct: 'Anniversary Box 2021' },
  'BT11-005_PR': { sourceProduct: 'Anniversary Box 2021' },
  'BT11-005_PR02': { sourceProduct: 'Anniversary Box 2021' },
  'BT11-054_PR': { sourceProduct: 'Anniversary Box 2021' },
  'BT11-065_PR': { sourceProduct: 'Anniversary Box 2021' },
  'BT11-097_PR': { sourceProduct: 'Anniversary Box 2021' },
  'BT11-130_PR': { sourceProduct: 'Anniversary Box 2021' },
  'TB2-011_PR': { sourceProduct: 'Anniversary Box 2021' },
  'DB1-064_PR': { sourceProduct: 'Anniversary Box 2021' },
  'DB2-036_PR': { sourceProduct: 'Anniversary Box 2021' },
  'DB2-040_PR': { sourceProduct: 'Anniversary Box 2021' },
  'DB3-109_PR': { sourceProduct: 'Anniversary Box 2021' },
  'P-105_PR': { sourceProduct: 'Anniversary Box 2021' },
  'P-124_PR': { sourceProduct: 'Anniversary Box 2021' },
  'P-175_PR': { sourceProduct: 'Anniversary Box 2021' },
  'P-215_PR': { sourceProduct: 'Anniversary Box 2021' },
  'P-234_PR': { sourceProduct: 'Anniversary Box 2021' },
  'P-238_PR': { sourceProduct: 'Anniversary Box 2021' },
  // Masters — 5th Anniversary Set / Premium Edition (EX21)
  'BT3-123_PR': { sourceProduct: '5th Anniversary Set (SCR Alt-Art)' },
  'BT3-123_PR02': { sourceProduct: '5th Anniversary Set -Premium Edition- (SCR Alt-Art)' },
  'BT6-125_PR': { sourceProduct: '5th Anniversary Set (SCR Alt-Art)' },
  'BT6-125_PR02': { sourceProduct: '5th Anniversary Set -Premium Edition- (SCR Alt-Art)' },
  'BT11-153_PR': { sourceProduct: '5th Anniversary Set (SCR Alt-Art)' },
  'BT11-153_PR02': { sourceProduct: '5th Anniversary Set -Premium Edition- (SCR Alt-Art)' },
  'BT14-152_EX21': { sourceProduct: '5th Anniversary Set -Premium Edition- (Pure Silver Card)' },
  // Masters — Gift Collection 2022
  'BT10-088_GC22': { sourceProduct: 'Gift Collection 2022 (Alt-Art)' },
  // Masters — Premium Anniversary Box 2023 (EX23)
  'BT16-147_PR': { sourceProduct: 'Premium Anniversary Box 2023' },
  'EX13-02_PR': { sourceProduct: 'Premium Anniversary Box 2023' },
  'EX21-04_PR': { sourceProduct: 'Premium Anniversary Box 2023' },
  'SD8-04_PR': { sourceProduct: 'Premium Anniversary Box 2023' },
  'SD14-05_PR': { sourceProduct: 'Premium Anniversary Box 2023' },
  // Masters — Premium Anniversary Box 2024 (EX24)
  'BT18-089_ANNY': { sourceProduct: 'Premium Anniversary Box 2024' },
  'BT19-034_ANNY': { sourceProduct: 'Premium Anniversary Box 2024' },
  'BT20-114_ANNY': { sourceProduct: 'Premium Anniversary Box 2024' },
  'BT22-054_ANNY': { sourceProduct: 'Premium Anniversary Box 2024' },
  'BT23-033_PR': { sourceProduct: 'Premium Anniversary Box 2024' },
  'SD17-01_PR': { sourceProduct: 'Premium Anniversary Box 2024' },
  'SD22-01_PR': { sourceProduct: 'Premium Anniversary Box 2024' },
  'SD23-01_PR': { sourceProduct: 'Premium Anniversary Box 2024' },
  'P-477_PR': { sourceProduct: 'Premium Anniversary Box 2024' },
  'P-502_EX24': { sourceProduct: 'Premium Anniversary Box 2024 (Holo + Gold Foil)' },
  'P-505_EX24': { sourceProduct: 'Premium Anniversary Box 2024 (Holo + Gold Foil)' },
  'P-540_PR': { sourceProduct: 'Premium Anniversary Box 2024' },
  // Masters — Premium Anniversary Box 2025 (EX25)
  'BT1-011_EX25': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT8-115_EX25': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT10-045_PR02': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT10-057_EX25': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT11-062_PR': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT11-066_EX25': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT12-122_PR': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT12-136_PR': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT13-091_PR': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT13-101_PR': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT16-001_PR': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT16-005_EX25': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT17-059_PR': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT17-061_PR': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT17-148_PR': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT17-148_PR02': { sourceProduct: 'Premium Anniversary Box 2025 (Alt-Art SCR)' },
  'BT22-021_PR': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT22-066_PR': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT22-092_PR': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT23-002_PR': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT23-022_EX25': { sourceProduct: 'Premium Anniversary Box 2025' },
  'BT24-082_PR03': { sourceProduct: 'Premium Anniversary Box 2025' },
  'TB3-019_PR': { sourceProduct: 'Premium Anniversary Box 2025' },
  'SD18-01_PR': { sourceProduct: 'Premium Anniversary Box 2025' },
  'P-185_EX25': { sourceProduct: 'Premium Anniversary Box 2025' },
  'P-560_EX25': { sourceProduct: 'Premium Anniversary Box 2025' },
  'P-585_EX25': { sourceProduct: 'Premium Anniversary Box 2025' },
  'P-593_PR02': { sourceProduct: 'Premium Anniversary Box 2025' },
  'P-595_PR': { sourceProduct: 'Premium Anniversary Box 2025' },
  'M-09': { sourceProduct: 'Premium Anniversary Box 2025 (Energy Marker)' },
  'M-10': { sourceProduct: 'Premium Anniversary Box 2025 (Energy Marker)' },
  'M-11': { sourceProduct: 'Premium Anniversary Box 2025 (Energy Marker)' },
  'M-11_PR': { sourceProduct: 'Premium Anniversary Box 2025 (Energy Marker Foil)' },
  'M-12': { sourceProduct: 'Premium Anniversary Box 2025 (Energy Marker)' },
  'M-13': { sourceProduct: 'Premium Anniversary Box 2025 (Energy Marker)' },
  // Fusion World — 2nd Anniversary Set (AS2026) & Sparking! ZERO
  'FB02-136_AS2': { sourceProduct: '2nd Anniversary Set' },
  'FB06-103_AS2': { sourceProduct: '2nd Anniversary Set' },
  'FB07-063_AS2': { sourceProduct: '2nd Anniversary Set' },
  'FB08-034_AS2': { sourceProduct: '2nd Anniversary Set' },
  'FB09-020_AS2': { sourceProduct: '2nd Anniversary Set' },
  'FB09-035_AS2': { sourceProduct: '2nd Anniversary Set' },
  'FB09-059_AS2': { sourceProduct: '2nd Anniversary Set' },
  'FB09-079_AS2': { sourceProduct: '2nd Anniversary Set' },
  'FB09-119_AS2': { sourceProduct: '2nd Anniversary Set' },
  'FS01-16_AS2': { sourceProduct: '2nd Anniversary Set' },
  'E-132': { sourceProduct: '2nd Anniversary Set (Energy Marker)' },
  'FS01-15_SZ': { sourceProduct: 'Dragon Ball: Sparking! ZERO Collector\'s Edition' },
  'FS02-16_SZ': { sourceProduct: 'Dragon Ball: Sparking! ZERO Collector\'s Edition' },
  'E-04': { sourceProduct: 'Dragon Ball: Sparking! ZERO Collector\'s Edition (Energy Marker)' },
  // Fusion World — FS13/FS14 Release Event (Jan-Feb 2027)
  'FP-107': { sourceProduct: 'FS13/FS14 Release Event Participation' },
  'FP-114': { sourceProduct: 'FS13/FS14 Release Event Participation' },
  'FP-115': { sourceProduct: 'FS13/FS14 Release Event Participation' },
  'FP-116': { sourceProduct: 'FS13/FS14 Release Event Participation' },
  'FP-117': { sourceProduct: 'FS13/FS14 Release Event Participation' },
  // Fusion World — Ultimate Battle 2027 Vol.1 (Feb 2027)
  'FP-084': { sourceProduct: 'Ultimate Battle 2027 Vol.1 (New Participant Prize)' },
  'FP-085': { sourceProduct: 'Ultimate Battle 2027 Vol.1 (New Participant Prize)' },
  'FP-093': { sourceProduct: 'Ultimate Battle 2027 Vol.1 (New Participant Prize)' },
  'FP-096': { sourceProduct: 'Ultimate Battle 2027 Vol.1 (New Participant Prize)' },
  'FP-118': { sourceProduct: 'Ultimate Battle 2027 Vol.1 (New Participant Prize)' },
  'FB10-045_UB_27_V1_T8': { sourceProduct: 'Ultimate Battle 2027 Vol.1 (Top 8 Prize)' },
  'FS13-13_UB_27_V1_W': { sourceProduct: 'Ultimate Battle 2027 Vol.1 (Winner Prize)' },
  // Fusion World — ST02 Release Event (Jan 2027)
  'FP-082': { sourceProduct: 'ST02 Release Event Participation' },
  'FP-083': { sourceProduct: 'ST02 Release Event Participation' },
  // Fusion World — STORY BOOSTER 02 [ST02] Leader Reprints & Energy Markers
  'FB01-104_p2_ST02': { sourceProduct: 'STORY BOOSTER 02 [ST02]' },
  'FB01-104_p3_ST02': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Alt-Art)' },
  'FB05-049_p3_ST02': { sourceProduct: 'STORY BOOSTER 02 [ST02]' },
  'FB05-049_p4_ST02': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Alt-Art)' },
  'E-190': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker)' },
  'E-190_A': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker Alt)' },
  'E-191': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker)' },
  'E-191_A': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker Alt)' },
  'E-192': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker)' },
  'E-192_A': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker Alt)' },
  'E-193': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker)' },
  'E-193_A': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker Alt)' },
  'E-194': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker)' },
  'E-194_A': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker Alt)' },
  'E-195': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker)' },
  'E-195_A': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker Alt)' },
  'E-196': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker)' },
  'E-196_A': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker Alt)' },
  'E-197': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker)' },
  'E-197_A': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker Alt)' },
  'E-198': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker)' },
  'E-198_A': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker Alt)' },
  'E-199': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker)' },
  'E-199_A': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker Alt)' },
  'E-200': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker)' },
  'E-200_A': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker Alt)' },
  'E-201': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker)' },
  'E-201_A': { sourceProduct: 'STORY BOOSTER 02 [ST02] (Energy Marker Alt)' },
  // Masters — World Championship 26-27 & Finals 26-27
  'BT9-136_WC26_1ST': { sourceProduct: 'World Championship 26-27 (Champion Trophy Card)' },
  'BT9-136_WC26_2ND': { sourceProduct: 'World Championship 26-27 (2nd Place Trophy Card)' },
  'BT9-136_WC26_3RD': { sourceProduct: 'World Championship 26-27 (3rd Place Trophy Card)' },
  'BT31-001_CH26_2ND': { sourceProduct: 'Championship 26-27 Finals (2nd Place Leader)' },
  'BT31-001_CH26_3RD': { sourceProduct: 'Championship 26-27 Finals (3rd Place Leader)' },
  // Masters — Championship 2026 Finals Pack
  'BT1-053_CH26_FP': { sourceProduct: 'Championship 2026 Finals Pack' },
  'BT13-135_CH26_FP': { sourceProduct: 'Championship 2026 Finals Pack' },
  'BT19-150_CH26_FP': { sourceProduct: 'Championship 2026 Finals Pack' },
  'BT20-099_CH26_FP': { sourceProduct: 'Championship 2026 Finals Pack' },
  'BT24-118_CH26_FP': { sourceProduct: 'Championship 2026 Finals Pack' },
  'BT25-137_CH26_FP': { sourceProduct: 'Championship 2026 Finals Pack' },
  'BT26-019_CH26_FP': { sourceProduct: 'Championship 2026 Finals Pack' },
  'BT26-128_CH26_FP': { sourceProduct: 'Championship 2026 Finals Pack' },
  'BT27-039_CH26_FP': { sourceProduct: 'Championship 2026 Finals Pack' },
  'BT27-088_CH26_FP': { sourceProduct: 'Championship 2026 Finals Pack' },
  'BT27-138_CH26_FP': { sourceProduct: 'Championship 2026 Finals Pack' },
  'BT28-081_CH26_FP': { sourceProduct: 'Championship 2026 Finals Pack' },
  'EX19-12_CH26_FP': { sourceProduct: 'Championship 2026 Finals Pack' },
  'EX21-04_CH26_FP': { sourceProduct: 'Championship 2026 Finals Pack' },
  'EX23-09_CH26_FP': { sourceProduct: 'Championship 2026 Finals Pack' },
  'P-219_CH26_FP': { sourceProduct: 'Championship 2026 Finals Pack' },
  'P-575_CH26_FP': { sourceProduct: 'Championship 2026 Finals Pack' },
  'P-690_CH26_FP': { sourceProduct: 'Championship 2026 Finals Pack' },
  // Masters — Championship 2026 Finals Premium Energy Marker Pack (CS26-01..CS26-11)
  'CH26-EM01': { sourceProduct: 'Championship 2026 Finals Premium Energy Marker Pack (CS26-01)' },
  'CH26-EM02': { sourceProduct: 'Championship 2026 Finals Premium Energy Marker Pack (CS26-02)' },
  'CH26-EM03': { sourceProduct: 'Championship 2026 Finals Premium Energy Marker Pack (CS26-03)' },
  'CH26-EM04': { sourceProduct: 'Championship 2026 Finals Premium Energy Marker Pack (CS26-04)' },
  'CH26-EM05': { sourceProduct: 'Championship 2026 Finals Premium Energy Marker Pack (CS26-05)' },
  'CH26-EM06': { sourceProduct: 'Championship 2026 Finals Premium Energy Marker Pack (CS26-06)' },
  'CH26-EM07': { sourceProduct: 'Championship 2026 Finals Premium Energy Marker Pack (CS26-07)' },
  'CH26-EM08': { sourceProduct: 'Championship 2026 Finals Premium Energy Marker Pack (CS26-08)' },
  'CH26-EM09': { sourceProduct: 'Championship 2026 Finals Premium Energy Marker Pack (CS26-09)' },
  'CH26-EM10': { sourceProduct: 'Championship 2026 Finals Premium Energy Marker Pack (CS26-10)' },
  'CH26-EM11': { sourceProduct: 'Championship 2026 Finals Premium Energy Marker Pack (CS26-11)' },
  // Masters — 2026 Wave 2 Judge Pack (JP19)
  'BT21-088_JP19': { sourceProduct: '2026 Wave 2 Judge Pack' },
  'BT27-007_JP19': { sourceProduct: '2026 Wave 2 Judge Pack' },
  'BT27-028_JP19': { sourceProduct: '2026 Wave 2 Judge Pack' },
  'BT27-067_JP19': { sourceProduct: '2026 Wave 2 Judge Pack' },
  'BT27-095_JP19': { sourceProduct: '2026 Wave 2 Judge Pack' },
  'BT28-112_JP19': { sourceProduct: '2026 Wave 2 Judge Pack' },
  'BT28-130_JP19': { sourceProduct: '2026 Wave 2 Judge Pack' },
  'DB1-040_JP19': { sourceProduct: '2026 Wave 2 Judge Pack' },
  'P-652_JP19': { sourceProduct: '2026 Wave 2 Judge Pack' },
  'P-707_JP19': { sourceProduct: '2026 Wave 2 Judge Pack' },
};




const EXTRA_VARIANTS_PROMOS: Record<string, { id: string; label: Record<string, string>; isFoil: boolean; rarity?: string }> = {
  'P-232': { id: 'P-232_W', label: { es: 'Winner', en: 'Winner' }, isFoil: true },
  'BT9-076': { id: 'BT9-076_CM', label: { es: 'Cardmarket Series Tournament', en: 'Cardmarket Series Tournament' }, isFoil: true },
  'DB1-027': { id: 'DB1-027_CM', label: { es: 'Cardmarket Series Tournament', en: 'Cardmarket Series Tournament' }, isFoil: true }
};
const EXTRA_VARIANTS_CELEBRATIONS: Record<string, { id: string; label: Record<string, string>; isFoil: boolean; rarity?: string }> = {
  'BT5-027': { id: 'BT5-027_GS_T1', label: { es: 'Celebrations 2019 Team Top 1 (Giant)', en: 'Celebrations 2019 Team Top 1 (Giant)' }, isFoil: true },
  'BT5-054': { id: 'BT5-054_GS_T8', label: { es: 'Celebrations 2019 Team Top 8 (Giant)', en: 'Celebrations 2019 Team Top 8 (Giant)' }, isFoil: true },
  'BT6-001': { id: 'BT6-001_GS_S2', label: { es: 'Celebrations 2019 Single Top 2 (Giant)', en: 'Celebrations 2019 Single Top 2 (Giant)' }, isFoil: true },
  'BT6-002': { id: 'BT6-002_GS_S2', label: { es: 'Celebrations 2019 Single Top 2 (Giant)', en: 'Celebrations 2019 Single Top 2 (Giant)' }, isFoil: true },
  'BT6-080': { id: 'BT6-080_GS_T8', label: { es: 'Celebrations 2019 Team Top 8 (Giant)', en: 'Celebrations 2019 Team Top 8 (Giant)' }, isFoil: true },
  'EX3-07': { id: 'EX3-07_GS_T2', label: { es: 'Celebrations 2019 Team Top 2 (Giant)', en: 'Celebrations 2019 Team Top 2 (Giant)' }, isFoil: true },
  'EX3-13': { id: 'EX3-13_GS_T3', label: { es: 'Celebrations 2019 Team Top 3 (Giant)', en: 'Celebrations 2019 Team Top 3 (Giant)' }, isFoil: true },
  'EX3-19': { id: 'EX3-19_GS_T3', label: { es: 'Celebrations 2019 Team Top 3 (Giant)', en: 'Celebrations 2019 Team Top 3 (Giant)' }, isFoil: true },
  'P-071': { id: 'P-071_GS_T8', label: { es: 'Celebrations 2019 Team Top 8 (Giant)', en: 'Celebrations 2019 Team Top 8 (Giant)' }, isFoil: true },
  'SD6-01': { id: 'SD6-01_GS_T2', label: { es: 'Celebrations 2019 Team Top 2 (Giant)', en: 'Celebrations 2019 Team Top 2 (Giant)' }, isFoil: true },
  'SD7-01': { id: 'SD7-01_GS_T1', label: { es: 'Celebrations 2019 Team Top 1 (Giant)', en: 'Celebrations 2019 Team Top 1 (Giant)' }, isFoil: true },
  'SD8-01': { id: 'SD8-01_GS_T1', label: { es: 'Celebrations 2019 Team Top 1 (Giant)', en: 'Celebrations 2019 Team Top 1 (Giant)' }, isFoil: true },
  'TB2-001': { id: 'TB2-001_GS_T3', label: { es: 'Celebrations 2019 Team Top 3 (Giant)', en: 'Celebrations 2019 Team Top 3 (Giant)' }, isFoil: true },
  'TB2-065': { id: 'TB2-065_GS_T2', label: { es: 'Celebrations 2019 Team Top 2 (Giant)', en: 'Celebrations 2019 Team Top 2 (Giant)' }, isFoil: true },
  'TB3-001': { id: 'TB3-001_GS_S3', label: { es: 'Celebrations 2019 Single Top 3 (Giant)', en: 'Celebrations 2019 Single Top 3 (Giant)' }, isFoil: true },
  'TB3-034': { id: 'TB3-034_GS_S8', label: { es: 'Celebrations 2019 Single Top 8 (Giant)', en: 'Celebrations 2019 Single Top 8 (Giant)' }, isFoil: true }
};

const EXTRA_VARIANTS_ORIGINS: Record<string, { id: string; label: Record<string, string>; isFoil: boolean; rarity?: string }> = {
  'BT1-053': { id: 'BT1-053_OR19', label: { es: 'Origins 2019', en: 'Origins 2019' }, isFoil: false },
  'BT1-014': { id: 'BT1-014_OR19', label: { es: 'Origins 2019', en: 'Origins 2019' }, isFoil: false },
  'BT1-052_EP03': { id: 'BT1-052_OR19', label: { es: 'Origins 2019', en: 'Origins 2019' }, isFoil: false },
  'BT3-104': { id: 'BT3-104_OR19', label: { es: 'Origins 2019', en: 'Origins 2019' }, isFoil: false },
  'BT1-109_EP03': { id: 'BT1-109_OR19', label: { es: 'Origins 2019', en: 'Origins 2019' }, isFoil: false },
  'BT3-120_EP03': { id: 'BT3-120_OR19', label: { es: 'Origins 2019', en: 'Origins 2019' }, isFoil: false },
  'BT4-012_EP03': { id: 'BT4-012_OR19', label: { es: 'Origins 2019', en: 'Origins 2019' }, isFoil: false },
  'BT4-048_EP03': { id: 'BT4-048_OR19', label: { es: 'Origins 2019', en: 'Origins 2019' }, isFoil: false },
  'BT4-093_EP03': { id: 'BT4-093_OR19', label: { es: 'Origins 2019', en: 'Origins 2019' }, isFoil: false },
  'BT4-118_EP03': { id: 'BT4-118_OR19', label: { es: 'Origins 2019', en: 'Origins 2019' }, isFoil: false },
  'BT5-112_EP03': { id: 'BT5-112_OR19', label: { es: 'Origins 2019', en: 'Origins 2019' }, isFoil: false },
  'BT5-117_EP03': { id: 'BT5-117_OR19', label: { es: 'Origins 2019', en: 'Origins 2019' }, isFoil: false }
        };


const EXTRA_VARIANTS_OTAKON: Record<string, { id: string; label: Record<string, string>; isFoil: boolean; rarity?: string }> = {
  'P-041': { id: 'P-041_OT19', label: { es: 'Otakon 2019', en: 'Otakon 2019' }, isFoil: false },
  'BT1-055': { id: 'BT1-055_OT19', label: { es: 'Otakon 2019', en: 'Otakon 2019' }, isFoil: false },
  'BT1-079': { id: 'BT1-079_OT19', label: { es: 'Otakon 2019', en: 'Otakon 2019' }, isFoil: false },
  'P-089': { id: 'P-089_OT19', label: { es: 'Otakon 2019', en: 'Otakon 2019' }, isFoil: false }
};

// IMAGE_OVERRIDES extracted to src/config/imageOverrides.ts

// LEGAL_STATUS_MAP extracted to src/config/legalStatus.ts

// CHANGELOG extracted to src/config/changelog.ts (lazy-loaded on demand)

const renderEnergyCost = (energy: string) => {
  if (!energy) return null;
  const match = energy.match(/^(\d+|-)(?:\(([A-Z]+)\))?$/);
  
  if (match) {
    const total = match[1];
    const colors = match[2] || '';
    
    return (
      <span className="flex items-center text-[11px] font-bold text-white leading-none">
        {total !== '-' && <span className="mr-1">{total}</span>}
        {colors.split('').map((c, i) => {
           let dotBg = "bg-gray-400";
           if (c === 'R') dotBg = "bg-[#E62020] border border-[#FF6B6B]";
           else if (c === 'B' || c === 'U') dotBg = "bg-[#0A5BC4] border border-[#4D94FF]";
           else if (c === 'G') dotBg = "bg-[#1C8A33] border border-[#40CC5E]";
           else if (c === 'Y') dotBg = "bg-[#D9A100] border border-[#FFCF3D]";
           else if (c === 'K' || c === 'W') {
             // Handle K and W similar to before, K is black, W is white
             dotBg = c === 'K' ? "bg-zinc-800 border border-zinc-500/50" : "bg-white border border-gray-300";
           }
           
           return (
             <span key={i} className={`inline-flex items-center justify-center w-3 h-3 rounded-full ${dotBg} shadow-[0_1px_2px_rgba(0,0,0,0.5)] mr-0.5`} title={c} />
           );
        })}
      </span>
    );
  }
  
  return <span className="font-bold text-white text-[10px]">{energy}</span>;
};

const renderSkillText = (text: string) => {
  const parts = text.split(/(\[.*?\])/g);
  return parts.map((part, index) => {
    if (part.startsWith('[') && part.endsWith(']')) {
      const content = part.slice(1, -1);
      const lower = content.toLowerCase();
      
      // Check if it is a colorless energy cost like [one], [two], [1], [2], etc.
      const numMap: { [key: string]: string } = {
        one: '1', two: '2', three: '3', four: '4', five: '5',
        six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
        free: '0', zero: '0'
      };
      
      if (numMap[lower] !== undefined || /^\d+$/.test(lower)) {
        const val = numMap[lower] || lower;
        return (
          <span key={index} className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-white border border-gray-400 text-black text-[9px] font-black shadow-[0_1px_2px_rgba(0,0,0,0.4)] mx-0.5 align-middle select-none" style={{ transform: 'translateY(-1px)' }}>
            {val}
          </span>
        );
      }
      
      let bgClass = "bg-red-600 border border-red-500 text-white";
      let txtClass = "text-white";
      
      if (lower.includes('auto')) {
        bgClass = "bg-[#0A417C] border border-[#1E67C1]";
      } else if (lower.includes('activate') || lower.includes('awaken') || lower.includes('wish')) {
        bgClass = "bg-[#D9A100] border border-[#FFCF3D]";
        txtClass = "text-black drop-shadow-[0_1px_0_rgba(255,255,255,0.4)]";
      } else if (lower.includes('counter')) {
        bgClass = "bg-[#1E7C1E] border border-[#2DB82D]";
      }
      
      return (
        <span key={index} className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-black mr-1 uppercase tracking-wider align-middle shadow-sm leading-none bg-opacity-90 ${bgClass} ${txtClass}`}>
          {content}
        </span>
      );
    }
    
    // Split by curly brace segments (e.g. {R}) or by uppercase color-cost boundaries (e.g. RRR, BB, G, Y, K, W) or word boundary/Japanese costs
    const textParts = part.split(/((?:\{[a-zA-Z0-9]+\})+\s*\d*|\b[RBYGKW]+\b|[白赤青緑黄黒紫])/g);
    
    return (
      <span key={index} className="align-middle inline-block">
        {textParts.map((tPart, j) => {
            if (/^(?:\{[a-zA-Z0-9]+\})+\s*\d*$/.test(tPart)) {
              const marks = [...tPart.matchAll(/\{([a-zA-Z0-9]+)\}/g)];
              const trailingNumMatch = tPart.match(/\}\s*(\d+)$/);
              const trailingNum = trailingNumMatch ? trailingNumMatch[1] : null;
              
              const allValid = marks.length > 0 && marks.every(m => {
                const colorChar = m[1].toUpperCase();
                const validColors = ['R', 'B', 'U', 'G', 'Y', 'K', 'BK', 'W', 'WHITE', 'BLACK'];
                return validColors.includes(colorChar) || /^\d+$/.test(colorChar);
              });

              if (allValid) {
                return (
                  <span key={j} className="inline-flex items-center align-middle mx-1" style={{ transform: 'translateY(-1px)' }}>
                    {marks.map((m, k) => {
                      const colorChar = m[1].toUpperCase();
                      let dotBg = "bg-gray-400";
                      let innerText = "";
                      
                      if (colorChar === 'R') dotBg = "bg-[#E62020] border border-[#FF6B6B]";
                      else if (colorChar === 'B' || colorChar === 'U') dotBg = "bg-[#0A5BC4] border border-[#4D94FF]";
                      else if (colorChar === 'G') dotBg = "bg-[#1C8A33] border border-[#40CC5E]";
                      else if (colorChar === 'Y') dotBg = "bg-[#D9A100] border border-[#FFCF3D]";
                      else if (colorChar === 'K' || colorChar === 'BK' || colorChar === 'BLACK') dotBg = "bg-zinc-800 border border-zinc-500/50";
                      else if (colorChar === 'W' || colorChar === 'WHITE') dotBg = "bg-white border border-gray-300";
                      else if (/^\d+$/.test(colorChar)) {
                        dotBg = "bg-white border border-gray-300";
                        innerText = colorChar;
                      }
                      
                      return (
                        <span key={k} className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-full ${dotBg} shadow-[0_1px_2px_rgba(0,0,0,0.5)] mr-0.5`} title={colorChar}>
                          {innerText && <span className="text-black text-[9px] font-black leading-none">{innerText}</span>}
                        </span>
                      );
                    })}
                    {trailingNum && (
                      <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-white border border-gray-300 text-black text-[9px] font-black shadow-[0_1px_2px_rgba(0,0,0,0.5)] mr-0.5" style={{ lineHeight: 1 }}>
                        {trailingNum}
                      </span>
                    )}
                  </span>
                );
              }
            } else if (/^[RBYGKW]+$/.test(tPart) || /^[白赤青緑黄黒紫]$/.test(tPart)) {
              return (
                <span key={j} className="inline-flex items-center align-middle mx-1" style={{ transform: 'translateY(-1px)' }}>
                  {tPart.split('').map((colorChar, k) => {
                    let dotBg = "bg-gray-400";
                    if (colorChar === 'R' || colorChar === '赤') dotBg = "bg-[#E62020] border border-[#FF6B6B]";
                    else if (colorChar === 'B' || colorChar === '青') dotBg = "bg-[#0A5BC4] border border-[#4D94FF]";
                    else if (colorChar === 'G' || colorChar === '緑') dotBg = "bg-[#1C8A33] border border-[#40CC5E]";
                    else if (colorChar === 'Y' || colorChar === '黄') dotBg = "bg-[#D9A100] border border-[#FFCF3D]";
                    else if (colorChar === 'K' || colorChar === '黒') dotBg = "bg-zinc-800 border border-zinc-500/50";
                    else if (colorChar === 'W' || colorChar === '白') dotBg = "bg-white border border-gray-300";
                    
                    return (
                      <span key={k} className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-full ${dotBg} shadow-[0_1px_2px_rgba(0,0,0,0.4)] mr-0.5 select-none`} title={colorChar} />
                    );
                  })}
                </span>
              );
            }
            return <span key={j}>{tPart}</span>;
        })}
      </span>
    );
  });
};

const isHorizontalFormat = (card: Card) => card.type === 'Playmat';

const isAlternative = (cardId: string) => {
  if (cardId.includes('_SPR') || cardId.includes('_GDR') || cardId.includes('_AGDR') || cardId.includes('_W') || cardId.includes('_SLR')) return false;
  return cardId.includes('_');
};

const isVirtualSet = (setId: string) => {
  return ['COL01', 'COL02', 'COL03', 'COL05', 'COL08', 'PB_FOLDER', 'PB01', 'PB02', 'PB03', 'COL06', 'COL07', 'JP01', 'JP02', 'JP03', 'JP04', 'JP04_FOLDER', 'JP04_LVL2', 'JP05', 'JP05_FOLDER', 'JP05_LVL2', 'JP06', 'JP07', 'JP08', 'JP09', 'JP10', 'JP11', 'JP12', 'JP13', 'JP14', 'JP15', 'JP16', 'JP17', 'JP18', 'JP19', 'TP_FOLDER', 'TP01_NORMAL_VIEW', 'TP01', 'TP02', 'TP03', 'TP04', 'TP05', 'TP06', 'TP07', 'TP08', 'TP09', 'TP10', 'TP11', 'TP12', 'TP12_NORMAL_VIEW', 'TP13', 'TP13_NORMAL_VIEW', 'UB24-1', 'UB24-2', 'UB24-3', 'UB25-1', 'UB25-2', 'UB25-4', 'UB25-5', 'UB26-1', 'UB26-2', 'UB26-3', 'UB26-4', 'UB27-1', '1ST_ANNIV', '1ST_ANNIV_FOLDER', '40TH_ANNIV', '40TH_ANNIV_V2', '40TH_ANNIV_FOLDER', '40TH_ANNIV_FOLDER_MAIN', '40TH_ANNIV_VOL1_FOLDER', '40TH_ANNIV_VOL2_FOLDER', 'LP01', 'LP01_FOLDER', 'LP02', 'LP02_FOLDER', 'LP26_W1_VIEW', 'LP26_W2_VIEW', 'BCG_FEST_24', 'BCG_FEST_25', 'BCG_FEST_26', 'FP', 'AS2025', 'AS2026', 'PCC01', 'PCC02', 'PCC03', 'JEM01', 'ANNIVERSARY_FOLDER', 'SLEEVES_FOLDER', 'SLEEVES_MASTERS_FOLDER', 'PLAYMATS_FOLDER', 'CASES_MASTERS_FOLDER', 'CASE_CELEBRATIONS_2019', 'CASE_CHAMPIONSHIP_2021', 'CASE_UNIVERSAL_ONSLAUGHT_PRE', 'CASE_UNIVERSAL_ONSLAUGHT', 'SEPARATORS_MASTERS_FOLDER', 'SEP_CELEBRATIONS_2019', 'PM_CELEBRATIONS_2019', 'SL_CELEBRATIONS_2019', 'PLAYMATS_MASTERS_FOLDER', 'ANIMENEXT_2019', 'ORIGINS_2019', 'ANIME_EXPO_2019', 'OTAKON_2019', 'PM_CHAMPIONSHIP_2019', 'PM_PRE_RELEASE_UWS2', 'PM_PREMIER_TO_2020', 'PM_CHAMPIONSHIP_2020', 'PM_ONLINE_CHAMPIONS_CUP_2021', 'PM_CHAMPIONSHIP_2021', 'MASTERS_EU_INVITATION_2019', 'PREMIUM_COLLECTION_FOLDER', 'CARD_CASE_FOLDER', 'RE_SB01_FOLDER', 'RE_SB02_FOLDER', 'UB_2024_FOLDER', 'UB_2025_FOLDER', 'UB_2026_FOLDER', 'UB_2027_FOLDER', 'CH2026_FOLDER', 'CH26_W1_FOLDER', 'BCG_FEST_FOLDER', 'ENM', 'ENM_FW', 'CS01', 'CS02', 'CS03', 'COL09', 'TS01', 'TS02', 'COL10', 'COL11'].includes(setId) || setId.startsWith('FP_') || setId.startsWith('CP_') || setId.startsWith('SL') || setId.startsWith('PM') || setId.startsWith('CC-') || setId.startsWith('ACS') || setId.startsWith('CH2024_') || setId.startsWith('CH25_') || setId.startsWith('CH26_') || setId.startsWith('SP01_') || setId.startsWith('TR_') || setId.startsWith('SEALED_') || setId.startsWith('MASTERS_') || setId.startsWith('EP') || setId.startsWith('CASE-');
};

const EXPANSION_SET_TOURNAMENT_PACK = ['P-177', 'P-178', 'P-179', 'P-180', 'P-181', 'P-182', 'P-183', 'P-184', 'P-185', 'P-186'];

const EVENT_PACK_01 = [
  'TB1-003_EP01', 'P-003_EP01', 'P-009_EP01', 'EX2-01_EP01', 
  'P-015_EP01', 'EX2-02_EP01', 'P-033_EP01', 'BT3-043_EP01', 
  'BT3-068_EP01', 'BT3-100_EP01'
];

const EVENT_PACK_02 = [
  'TB1-012_EP02', 'TB1-027_EP02', 'P-047_EP02', 'P-057_EP02', 
  'P-060_EP02', 'P-062_EP02', 'TB1-088_EP02', 'EX3-14_EP02'
];

const EVENT_PACK_03 = [
  'BT4-012_EP03', 'BT4-048_EP03', 'BT1-052_EP03', 'BT6-060_EP03',
  'BT4-093_EP03', 'BT1-109_EP03', 'BT5-112_EP03', 'BT5-117_EP03',
  'BT4-118_EP03', 'BT3-120_EP03'
];

const EVENT_PACK_04 = [
  'BT5-008_EP04', 'BT5-041_EP04', 'BT5-061_EP04', 'BT5-088_EP04',
  'BT5-119_EP04', 'BT6-110_EP04', 'BT6-114_EP04', 'BT7-111_EP04',
  'P-105_EP04', 'EX3-08_EP04'
];

const EVENT_PACK_05 = [
  'BT1-027_EP05', 'BT3-017_EP05', 'BT3-113_EP05', 'BT5-108_EP05',
  'BT6-057_EP05', 'BT8-115_EP05', 'TB2-011_EP05', 'TB2-067_EP05',
  'TB3-065_EP05', 'BT7-103_EP05'
];

const EVENT_PACK_06 = [
  'TB3-009_EP06', 'BT9-018_EP06', 'BT9-037_EP06', 'BT9-039_EP06',
  'DB1-040_EP06', 'BT2-060_EP06', 'DB1-064_EP06', 'BT5-070_EP06',
  'BT7-100_EP06', 'BT9-114_EP06'
];

const EVENT_PACK_07 = [
  'DB2-042_EP07', 'SD8-05_EP07', 'DB2-119_EP07', 'BT10-126_EP07',
  'DB1-038_EP07', 'DB2-127_EP07', 'P-248_EP07', 'DB2-146_EP07',
  'DB1-052_EP07', 'SD8-04_EP07'
];

const EVENT_PACK_08 = [
  'BT10-044_EP08', 'TB3-047_EP08', 'BT10-105_EP08', 'BT10-145_EP08', 'DB2-160_EP08',
  'P-219_EP08', 'P-261_EP08', 'P-263_EP08', 'P-274_EP08', 'BT10-088_EP08'
];

const EVENT_PACK_09 = [
  'BT12-004_EP09', 'BT16-012_EP09', 'BT11-103_EP09', 'DB3-115_EP09', 'BT9-132_EP09',
  'BT13-137_EP09', 'P-220_EP09', 'P-288_EP09', 'P-331_EP09', 'EB1-35_EP09'
];

const EVENT_PACK_10 = [
  'BT14-007_EP10', 'DB3-055_EP10', 'BT14-063_EP10', 'BT9-102_EP10', 'BT12-113_EP10',
  'BT14-122_EP10', 'BT14-135_EP10', 'EX6-27_EP10', 'P-333_EP10', 'EB1-62_EP10'
];

const EVENT_PACK_11 = [
  'BT13-130_EP11', 'EX11-07_EP11', 'DB2-092_EP11', 'DB3-040_EP11',
  'BT17-134_EP11', 'DB3-013_EP11', 'BT8-033_EP11', 'DB2-156_EP11', 'P-191_EP11',
  'BT14-097_EP11'
];

const EVENT_PACK_12 = [
  'DB1-003_EP12', 'BT14-005_EP12', 'SD11-02_EP12', 'BT11-035_EP12', 'DB1-036_EP12',
  'BT16-045_EP12', 'BT21-058_EP12', 'DB3-059_EP12', 'BT21-077_EP12', 'DB3-089_EP12',
  'DB2-097_EP12', 'DB3-093_EP12', 'BT12-120_EP12', 'EX13-14_EP12', 'BT13-146_EP12', 'DB2-165_EP12',
  'DB2-174_EP12', 'EB1-55_EP12'
];

const EVENT_PACK_13 = [
  'DB3-101_EP13', 'BT9-110_EP13', 'BT10-090_EP13', 'TB3-029_EP13', 'EX13-04_EP13',
  'BT23-063_EP13', 'BT8-031_EP13', 'BT8-074_EP13', 'BT8-015_EP13',
  'BT8-051_EP13', 'BT18-006_EP13', 'BT18-144_EP13', 'BT22-136_EP13', 'BT18-086_EP13',
  'BT22-134_EP13', 'BT23-108_EP13', 'BT5-112_EP13', 'BT5-108_EP13'
];

const EVENT_PACK_14 = [
  'DB2-129_EP14', 'BT14-060_EP14', 'BT19-036_EP14', 'P-383_EP14', 'XD01-10_EP14',
  'BT13-082_EP14', 'BT18-143_EP14', 'BT11-132_EP14', 'SD18-02_EP14', 'BT18-069_EP14',
  'BT16-140_EP14', 'P-159_EP14', 'SD17-02_EP14', 'BT16-018_EP14', 'BT16-069_EP14',
  'BT16-092_EP14', 'BT16-125_EP14', 'SD14-05_EP14'
];

const EVENT_PACK_15 = [
  'BT13-151_EP15', 'BT8-065_EP15', 'BT10-077_EP15',
  'BT16-091_EP15', 'BT10-030_EP15', 'BT9-023_EP15', 'EB1-63_EP15',
  'BT10-010_EP15', 'P-113_EP15', 'BT20-121_EP15',
  'BT15-073_EP15', 'P-262_EP15', 'EB1-13_EP15',
  'BT11-042_EP15', 'DB3-059_EP15', 'BT9-087_EP15', 'BT12-120_EP15', 'P-191_EP15'
];

const EVENT_PACK_16 = [
  'BT3-027_EP16', 'BT21-052_EP16', 'P-403_EP16', 'EX6-30_EP16', 'BT5-073_EP16',
  'BT17-004_EP16', 'P-455_EP16', 'BT10-123_EP16', 'BT10-062_EP16',
  'EX19-12_EP16', 'BT13-137_EP16', 'P-405_EP16', 'TB1-023_EP16', 'BT13-098_EP16',
  'EX6-36_EP16', 'EB1-20_EP16', 'BT12-113_EP16', 'BT12-128_EP16'
];

const EVENT_PACK_17 = [
  'BT24-133_EP17', 'BT17-134_EP17', 'BT4-107_EP17', 'DB3-136_EP17', 'BT25-083_EP17',
  'P-082_EP17', 'DB3-012_EP17', 'BT12-108_EP17', 'BT7-073_EP17', 'BT25-140_EP17',
  'BT22-127_EP17', 'BT22-112_EP17', 'BT21-062_EP17', 'BT25-130_EP17', 'BT24-063_EP17',
  'BT20-011_EP17', 'BT25-009_EP17', 'BT25-107_EP17'
];

const EVENT_PACK_18 = [
  'BT27-048_EP18', 'SD23-04_EP18', 'DB3-101_EP18', 'P-614_EP18', 'BT8-074_EP18',
  'BT25-120_EP18', 'BT8-015_EP18', 'BT27-019_EP18', 'BT13-082_EP18', 'BT10-055_EP18',
  'BT23-115_EP18', 'BT14-083_EP18', 'BT11-050_EP18', 'DB2-029_EP18', 'P-537_EP18',
  'BT24-136_EP18', 'BT16-045_EP18', 'BT11-127_EP18'
];

const EVENT_PACK_19 = [
  'BT27-025_EP19', 'BT5-044_EP19', 'BT5-112_EP19', 'BT10-010_EP19', 'BT21-041_EP19', 'BT24-083_EP19', 'BT27-021_EP19', 'BT27-059_EP19', 'BT27-064_EP19', 'BT27-076_EP19', 'BT28-034_EP19', 'BT28-113_EP19', 'BT28-124_EP19', 'BT28-139_EP19', 'DB3-089_EP19', 'EX10-05_EP19', 'P-473_EP19', 'P-680_EP19'
];

const CHAMPIONSHIP_PACS_2026_V2 = [
  'BT22-034_PACS2', 'BT26-128_PACS2', 'BT27-059_PACS2', 'BT28-003_PACS2', 'BT28-083_PACS2'
];

const MASTERS_OFFICIAL_GUIDE_PROMOS_CARDS = [
  'BT1-073_GC23', 'BT1-031_BCGF24'
];

const MASTERS_DBSCG_FEST_22_SCR_CARDS = [
  'BT12-154_FEST22', 'BT12-154_FEST22_W'
];

const MASTERS_DBSCG_FEST_22_SET_CARDS = [
  'BT10-068_FEST22', 'BT11-014_FEST22', 'BT12-100_FEST22', 'BT13-012_FEST22', 'BT14-078_FEST22',
  'BT15-107_FEST22', 'BT16-081_FEST22', 'EX13-16_FEST22', 'EX20-04_FEST22', 'EX20-08_FEST22'
];

const MASTERS_DBSCG_FEST_22_UNISON_CARDS = [
  'BT10-096_FEST22', 'BT11-033_FEST22', 'BT12-004_FEST22', 'BT13-034_FEST22', 'BT13-093_FEST22',
  'BT14-123_FEST22', 'BT15-004_FEST22', 'BT16-023_FEST22', 'DB3-103_FEST22', 'EX13-30_FEST22'
];

const MASTERS_DBSCG_FEST_22_VAULT_CARDS = [
  'BT10-011_FEST22', 'BT11-066_FEST22', 'BT12-038_FEST22', 'BT13-010_FEST22', 'BT13-047_FEST22',
  'BT13-076_FEST22', 'BT14-071_FEST22', 'BT15-030_FEST22', 'BT15-047_FEST22', 'BT16-092_FEST22'
];

const MASTERS_GENCON_2019_CARDS = [
  'BT1-052_GC19', 'BT1-109_GC19', 'BT3-120_GC19', 'BT4-012_GC19', 'BT4-048_GC19',
  'BT4-093_GC19', 'BT4-118_GC19', 'BT5-112_GC19', 'BT5-117_GC19', 'BT7-112_GC19', 'BT7-117_GC19'
];

const JUDGE_PACK_01 = ['P-003_JP01', 'P-015_JP01', 'P-016_JP01', 'P-018_JP01'];
const JUDGE_PACK_02 = ['P-030_JP02', 'P-032_JP02', 'P-033_JP02', 'P-036_JP02', 'P-035_JP02'];
const JUDGE_PACK_03 = ['P-053_JP03', 'P-049_JP03', 'P-040_JP03', 'P-048_JP03', 'P-052_JP03'];
const JUDGE_PACK_04 = ['BT4-073_JP04', 'BT1-005_JP04', 'BT4-103_JP04', 'BT2-093_JP04', 'BT1-110_JP04', 'BT2-060_JP04', 'BT2-044_JP04', 'BT3-110_JP04', 'BT1-080_JP04', 'BT2-010_JP04'];
const JUDGE_PACK_04_L2 = ['BT4-073_JP04_L2', 'BT1-005_JP04_L2', 'BT4-103_JP04_L2', 'BT2-093_JP04_L2', 'BT1-110_JP04_L2', 'BT2-060_JP04_L2', 'BT2-044_JP04_L2', 'BT3-110_JP04_L2', 'BT1-080_JP04_L2', 'BT2-010_JP04_L2'];
const JUDGE_PACK_05 = ['BT1-055_JP05', 'BT2-104_JP05', 'BT5-038_JP05', 'BT1-076_JP05', 'BT4-102_JP05', 'BT1-108_JP05', 'BT5-073_JP05', 'BT2-067_JP05', 'BT5-075_JP05', 'P-077_JP05'];
const JUDGE_PACK_05_L2 = ['BT1-055_JP05_L2', 'BT2-104_JP05_L2', 'BT5-038_JP05_L2', 'BT1-076_JP05_L2', 'BT4-102_JP05_L2', 'BT1-108_JP05_L2', 'BT5-073_JP05_L2', 'BT2-067_JP05_L2', 'BT5-075_JP05_L2', 'P-077_JP05_L2'];
const JUDGE_PACK_06 = ['BT5-115_JP06', 'BT5-109_JP06', 'BT6-107_JP06', 'BT5-101_JP06', 'P-090_JP06', 'BT5-050_JP06', 'TB3-048_JP06', 'BT6-026_JP06', 'BT6-025_JP06', 'BT5-023_JP06'];
const JUDGE_PACK_07 = ['EX3-08_JP07', 'EX4-03_JP07', 'P-112_JP07', 'BT3-008_JP07', 'BT1-025_JP07', 'BT7-120_JP07', 'TB2-024_JP07', 'BT6-117_JP07', 'BT7-117_JP07', 'P-159_JP07'];
const JUDGE_PACK_08 = ['BT7-106_JP08', 'DB1-048_JP08', 'BT8-113_JP08', 'BT8-053_JP08', 'BT7-078_JP08', 'BT8-120_JP08', 'BT9-102_JP08', 'BT7-107_JP08', 'BT7-029_JP08', 'BT9-123_JP08'];
const JUDGE_PACK_09 = ['BT10-140_JP09', 'DB1-020_JP09', 'DB1-096_JP09', 'BT6-013_JP09', 'BT4-061_JP09', 'BT3-120_JP09', 'BT6-012_JP09', 'TB1-044_JP09', 'EX5-02_JP09', 'TB3-025_JP09'];
const JUDGE_PACK_10 = ['EX6-35_JP10', 'P-241_JP10', 'P-206_JP10', 'DB2-143_JP10', 'BT9-112_JP10', 'DB1-101_JP10', 'BT9-100_JP10', 'BT10-064_JP10', 'BT11-063_JP10', 'DB3-015_JP10'];
const JUDGE_PACK_11 = ['BT1-083_JP11', 'BT5-103_JP11', 'BT10-147_JP11', 'BT13-034_JP11', 'EB1-11_JP11', 'EB1-22_JP11', 'EB1-37_JP11', 'EB1-48_JP11', 'EX13-30_JP11', 'EX13-34_JP11'];
const JUDGE_PACK_12 = ['BT10-055_JP12', 'BT11-127_JP12', 'BT13-073_JP12', 'BT13-137_JP12', 'BT14-082_JP12', 'BT15-128_JP12', 'BT16-030_JP12', 'BT16-124_JP12', 'EB1-20_JP12', 'EX20-01_JP12'];
const JUDGE_PACK_13 = ['BT10-058_JP13', 'BT17-059_JP13', 'BT17-135_JP13', 'DB1-064_JP13', 'DB2-136_JP13', 'DB3-059_JP13', 'DB3-101_JP13', 'EX6-02_JP13', 'SD2-04_JP13', 'SD8-04_JP13'];
const JUDGE_PACK_14 = ['BT1-043_JP14', 'BT8-032_JP14', 'BT9-109_JP14', 'BT13-121_JP14', 'BT18-005_JP14', 'BT18-128_JP14', 'DB3-077_JP14', 'P-270_JP14', 'P-402_JP14', 'P-405_JP14'];
const JUDGE_PACK_15 = ['BT19-055_JP15', 'BT14-073_JP15', 'EX21-16_JP15', 'SD17-05_JP15', 'BT9-002_JP15', 'P-275_JP15', 'P-292_JP15', 'DB1-101_JP15', 'BT13-142_JP15', 'P-419_JP15'];
const JUDGE_PACK_16 = ['BT8-022_JP16', 'BT10-088_JP16', 'EX21-15_JP16', 'BT13-020_JP16', 'BT12-115_JP16', 'BT21-051_JP16', 'P-219_JP16', 'P-159_JP16', 'BT14-135_JP16', 'P-321_JP16'];
const JUDGE_PACK_17 = ['EX19-24_JP17', 'BT13-073_JP17', 'BT25-052_JP17', 'BT10-090_JP17', 'P-359_JP17', 'BT10-123_JP17', 'BT25-005_JP17', 'P-453_JP17', 'BT11-053_JP17', 'BT16-087_JP17'];
const JUDGE_PACK_18 = ['DB2-097_JP18', 'BT14-007_JP18', 'BT15-033_JP18', 'BT7-110_JP18', 'BT19-049_JP18', 'P-643_JP18', 'BT24-113_JP18', 'BT15-063_JP18', 'BT7-087_JP18', 'BT24-088_JP18'];
const JUDGE_PACK_19 = ['BT21-088_JP19', 'BT27-007_JP19', 'BT27-028_JP19', 'BT27-067_JP19', 'BT27-095_JP19', 'BT28-112_JP19', 'BT28-130_JP19', 'DB1-040_JP19', 'P-652_JP19', 'P-707_JP19'];
const CHAMPIONSHIP_2026_FINALS_PACK = [
  'BT1-053_CH26_FP', 'BT13-135_CH26_FP', 'BT19-150_CH26_FP', 'BT20-099_CH26_FP',
  'BT24-118_CH26_FP', 'BT25-137_CH26_FP', 'BT26-019_CH26_FP', 'BT26-128_CH26_FP',
  'BT27-039_CH26_FP', 'BT27-088_CH26_FP', 'BT27-138_CH26_FP', 'BT28-081_CH26_FP',
  'EX19-12_CH26_FP', 'EX21-04_CH26_FP', 'EX23-09_CH26_FP', 'P-219_CH26_FP',
  'P-575_CH26_FP', 'P-690_CH26_FP'
];
const CHAMPIONSHIP_2026_FINALS_EM_PACK = [
  'CH26-EM01', 'CH26-EM02', 'CH26-EM03', 'CH26-EM04', 'CH26-EM05', 'CH26-EM06',
  'CH26-EM07', 'CH26-EM08', 'CH26-EM09', 'CH26-EM10', 'CH26-EM11'
];
const WORLD_CHAMPIONSHIP_2026_TROPHY = ['BT9-136_WC26_1ST', 'BT9-136_WC26_2ND', 'BT9-136_WC26_3RD'];

const POWER_BOOSTER_01 = ['P-112', 'P-113', 'P-114', 'P-115', 'P-116'];
const POWER_BOOSTER_02 = ['P-119', 'P-120', 'P-121', 'P-122', 'P-123'];
const POWER_BOOSTER_03 = ['P-143', 'P-144', 'P-145', 'P-146', 'P-147', 'P-148', 'P-149', 'P-150', 'P-151', 'P-152', 'P-153', 'P-154', 'P-155', 'P-156', 'P-157', 'P-158', 'P-159', 'P-160', 'P-161', 'P-162'];

const TOURNAMENT_PACK_01_NORMAL = ['FS01-06_TP', 'FB01-005_TP', 'FB01-049_TP', 'FB01-057_TP', 'FB01-087_TP', 'FB01-088_TP', 'FB01-124_TP', 'FB01-128_TP'];
const TOURNAMENT_PACK_01_WINNER = ['FS01-06_TP_W', 'FB01-049_TP_W', 'FB01-087_TP_W', 'FB01-128_TP_W'];
const TOURNAMENT_PACK_02_NORMAL = ['FB02-004_TP', 'FB02-034_TP', 'FB02-047_TP', 'FB02-077_TP', 'FB02-051_TP', 'FB02-088_TP', 'FB02-110_TP', 'FB02-136_TP'];
const TOURNAMENT_PACK_02_WINNER = ['FB02-034_TP_W', 'FB02-051_TP_W', 'FB02-077_TP_W', 'FB02-136_TP_W'];

const TOURNAMENT_PACK_03_NORMAL = ['FB03-014_TP', 'FB03-032_TP', 'FB03-052_TP', 'FB03-061_TP', 'FB03-073_TP', 'FB03-081_TP', 'FB03-122_TP', 'FB03-124_TP'];
const TOURNAMENT_PACK_03_WINNER = ['FB03-032_TP_W', 'FB03-061_TP_W', 'FB03-081_TP_W', 'FB03-124_TP_W'];
const TOURNAMENT_PACK_04_NORMAL = ['FB03-022_TP', 'FB03-024_TP', 'FB03-050_TP', 'FB03-057_TP', 'FB03-086_TP', 'FB03-101_TP', 'FB03-114_TP', 'FB03-132_TP'];
const TOURNAMENT_PACK_04_WINNER = ['FB03-024_TP_W', 'FB03-050_TP_W', 'FB03-086_TP_W', 'FB03-114_TP_W'];
const TOURNAMENT_PACK_05_NORMAL = ['FB04-004_TP', 'FB04-006_TP', 'FB04-046_TP', 'FB04-057_TP', 'FB04-069_TP', 'FB04-091_TP', 'FB04-117_TP', 'FB04-119_TP'];
const TOURNAMENT_PACK_05_WINNER = ['FB04-046_TP_W', 'FB04-069_TP_W', 'FB04-091_TP_W', 'FB04-117_TP_W'];
const TOURNAMENT_PACK_06_NORMAL = ['FB05-007_TP', 'FB05-039_TP', 'FB05-048_TP', 'FB05-053_TP', 'FB05-071_TP', 'FB05-086_TP', 'FB05-106_TP', 'FB05-116_TP'];
const TOURNAMENT_PACK_06_WINNER = ['FB05-039_TP_W', 'FB05-053_TP_W', 'FB05-086_TP_W', 'FB05-116_TP_W'];
const TOURNAMENT_PACK_07_NORMAL = ['FP-044', 'FP-045', 'FP-046', 'FP-047', 'FP-048'];
const TOURNAMENT_PACK_07_WINNER = ['FP-044_W', 'FP-045_W', 'FP-046_W', 'FP-047_W', 'FP-048_W'];
const TOURNAMENT_PACK_08_NORMAL = ['FP-052', 'FP-053', 'FP-054', 'FP-055', 'FP-056'];
const TOURNAMENT_PACK_08_WINNER = ['FP-052_W', 'FP-053_W', 'FP-054_W', 'FP-055_W', 'FP-056_W'];
const TOURNAMENT_PACK_09_NORMAL = ['FP-063', 'FP-064', 'FP-065', 'FP-066', 'FP-067'];
const TOURNAMENT_PACK_09_WINNER = ['FP-063_W', 'FP-064_W', 'FP-065_W', 'FP-066_W', 'FP-067_W'];
const TOURNAMENT_PACK_10_NORMAL = ['FP-070', 'FP-071', 'FP-072', 'FP-073', 'FP-074'];
const TOURNAMENT_PACK_11_NORMAL = ['FP-086', 'FP-087', 'FP-088', 'FP-089', 'FP-090'];
const TOURNAMENT_PACK_12_NORMAL = ['FP-097', 'FP-098', 'FP-099', 'FP-100', 'FP-101'];
const TOURNAMENT_PACK_13_NORMAL = ['FP-108', 'FP-109', 'FP-110', 'FP-111', 'FP-112'];
const ULTIMATE_BATTLE_2024_V3 = ['FB03-093_UB_V3_T8', 'FS03-10_UB_V3_W'];
const ULTIMATE_BATTLE_2025_V1 = ['FB04-114_UB_V1_T8', 'FB03-121_UB_V1_W', 'FB01-089_UB_V1_W', 'FS01-08_UB_V1_W'];
const ULTIMATE_BATTLE_2025_V2 = ['FB05-080_UB_V2_T8', 'FB05-030_UB_V2_W'];
const ULTIMATE_BATTLE_2025_V4 = ['SB01-018_UB_V4_W', 'FP-041_UB_V4_T8'];
const ULTIMATE_BATTLE_2025_V5 = ['SB02-007_40TH_W', 'FB07-104_40TH_T8'];
const ULTIMATE_BATTLE_2026_V1 = ['FB07-035_UB_26_V1_W', 'FB08-024_UB_26_V1_T8'];
const ULTIMATE_BATTLE_2026_V2 = ['FS11-07_UB_26_V2_W', 'FB09-010_UB_26_V2_T8'];
const ULTIMATE_BATTLE_2026_V3 = ['FB10-040_UB_26_V3_W', 'FB09-096_UB_26_V3_T8', 'FP-092_UB26_3'];
const ULTIMATE_BATTLE_2026_V4 = ['FS11-14_UB_26_V4_W', 'FB11-020_UB_26_V4_T8', 'FP-103'];
const ULTIMATE_BATTLE_2027_V1 = ['FS13-13_UB_27_V1_W', 'FB10-045_UB_27_V1_T8', 'FP-084', 'FP-085', 'FP-093', 'FP-096', 'FP-118'];

const LIMITED_PACK_26_01 = [
  'FB09-006_LP26_W1', 'FB09-008_LP26_W1', 'FB09-009_LP26_W1', 'FB09-023_LP26_W1',
  'FB09-033_LP26_W1', 'FB09-038_LP26_W1', 'FB09-043_LP26_W1', 'FB09-047_LP26_W1',
  'FB09-052_LP26_W1', 'FB09-056_LP26_W1', 'FB09-058_LP26_W1', 'FB09-062_LP26_W1',
  'FB09-074_LP26_W1', 'FB09-080_LP26_W1', 'FB09-092_LP26_W1', 'FB09-094_LP26_W1',
  'FB09-113_LP26_W1', 'FB09-116_LP26_W1', 'FB09-118_LP26_W1', 'FB09-120_LP26_W1'
];
const LIMITED_PACK_26_02 = [
  'FB10-005_LP26_W2', 'FB10-009_LP26_W2', 'FB10-012_LP26_W2', 'FB10-023_LP26_W2',
  'FB10-031_LP26_W2', 'FB10-035_LP26_W2', 'FB10-038_LP26_W2', 'FB10-045_LP26_W2',
  'FB10-055_LP26_W2', 'FB10-060_LP26_W2', 'FB10-065_LP26_W2', 'FB10-067_LP26_W2',
  'FB10-076_LP26_W2', 'FB10-085_LP26_W2', 'FB10-087_LP26_W2', 'FB10-095_LP26_W2',
  'FB10-101_LP26_W2', 'FB10-109_LP26_W2', 'FB10-115_LP26_W2', 'FB10-118_LP26_W2'
];
const CHAMPIONSHIP_2026_W1_TOP = ['FB09-037_CH26_T4', 'FB09-060_CH26_T8'];
const CHAMPIONSHIP_2026_W2_TOP = ['E-160', 'FB09-007_CH26_SE', 'FB10-024_CH26_W2_T8', 'FB10-121_CH26_W2_T4', 'BT26-049_CH26_W2_T16'];
const CHAMPIONSHIP_2026_GOLDEN_V2 = ['BT28-078_CH26_GLD2'];
const CHAMPIONSHIP_2026_W1_SERIAL = ['FB09-007_CH26_SE'];
const CHAMPIONSHIP_26_FINALS_TOP = ['E-208', 'E-209', 'E-210', 'FB10-032_FNL26_128', 'ST01-068_FNL26_64', 'FB09-122_FNL26_32', 'E-211'];
const CHAMPIONSHIP_26_FINALS_TROPHY = ['FB09-121_FNL26_3RD', 'FB09-121_FNL26_2ND', 'FB09-121_FNL26_CHAMP'];
const CHAMPIONSHIP_26_GFINALS_TROPHY = ['E-212', 'FB11-121_GFNL26_3RD', 'FB11-121_GFNL26_2ND', 'FB11-121_GFNL26_CHAMP', 'FB11-121_GFNL26_3RD_DIG', 'FB11-121_GFNL26_2ND_DIG', 'FB11-121_GFNL26_CHAMP_DIG'];
const JUDGE_ENERGY_MARKER_01 = ['E-161', 'E-162', 'E-163', 'E-164', 'E-165', 'E-166', 'E-167', 'E-168', 'E-169', 'E-170'];
const BCG_FEST_25 = ['E-93'];
const BCG_FEST_26 = ['E-184'];

const LP02_NORMAL = ['FB02-047_LP02', 'FB05-100_LP02', 'FS02-03_LP02', 'FS07-12_LP02', 'SB02-002_LP02', 'SB02-003_LP02', 'SB02-011_LP02', 'SB02-049_LP02', 'SB02-059_LP02'];
const T1ST_ANNIV_EVENT = ['FP-037_1ST_ANNIV', 'FB05-053_1ST_ANNIV_W'];
const T40TH_ANNIV_EVENT = ['FB05-054_40TH_T8', 'SB01-057_40TH_W'];
const LP01_NORMAL = ['FB02-063_LP01', 'FB04-072_LP01', 'FB05-031_LP01', 'FB05-099_LP01', 'FB06-029_LP01', 'FS04-11_LP01', 'SB01-053_LP01', 'FP-034_LP01', 'FP-045_LP01'];

const PCC01_NORMAL = ['FS01-01_P1', 'FS02-01_P1', 'FS03-01_P1', 'FS04-01_P1', 'FS05-01_P1'];
const PCC02_NORMAL = ['FB02-119_P3', 'FB04-012_P3', 'FB06-036_P1', 'FB06-062_P1', 'FB06-097_P3'];
const PCC03_NORMAL = ['FP-070_PCC03', 'FP-087_PCC03', 'FP-072_PCC03', 'FP-077_PCC03', 'FP-078_PCC03', 'E-172'];

const LIMITED_PACK_25_01_NORMAL = ['FB02-029_LCP01', 'FB03-047_LCP01', 'FB04-042_LCP01', 'FB04-060_LCP01', 'FB04-076_LCP01', 'FB04-085_LCP01', 'FB04-095_LCP01', 'FB04-117_LCP01', 'FB04-123_LCP01', 'FS01-16_LCP01'];
const LIMITED_PACK_25_01_WINNER = ['FB02-029_LCP01_W', 'FB03-047_LCP01_W', 'FB04-042_LCP01_W', 'FB04-060_LCP01_W', 'FB04-076_LCP01_W', 'FB04-085_LCP01_W', 'FB04-095_LCP01_W', 'FB04-117_LCP01_W', 'FB04-123_LCP01_W', 'FS01-16_LCP01_W'];
const CHAMPIONSHIP_25_W1_TOP = ['FB04-094_CP25_W1_T', 'FB04-130_CP25_W1_T'];
const CHAMPIONSHIP_25_W1_SERIAL = ['FB04-012_SE_CP25'];

const LIMITED_PACK_25_02_NORMAL = ['FB03-123_LCP02', 'FB05-076_LCP02', 'FB06-013_LCP02', 'FB06-044_LCP02', 'FB06-057_LCP02', 'SB01-013_LCP02', 'SB01-021_LCP02', 'SB01-024_LCP02', 'SB01-034_LCP02', 'SB01-047_LCP02'];
const LIMITED_PACK_25_02_WINNER = ['FB03-123_LCP02_W', 'FB05-076_LCP02_W', 'FB06-013_LCP02_W', 'FB06-044_LCP02_W', 'FB06-057_LCP02_W', 'SB01-013_LCP02_W', 'SB01-021_LCP02_W', 'SB01-024_LCP02_W', 'SB01-034_LCP02_W', 'SB01-047_LCP02_W'];
const CHAMPIONSHIP_25_W2_TOP = ['SB01-012_CP25_W2_T', 'FB06-097_CP25_W2_T'];

const CHAMPIONSHIP_25_FINALS_TOP = ['SB02-053_FNL25_128', 'FB06-063_FNL25_64', 'FB04-129_FNL25_32'];
const CHAMPIONSHIP_25_FINALS_TROPHY = ['FB07-121_FNL25_3RD', 'FB07-121_FNL25_2ND', 'FB07-121_FNL25_CHAMP'];
const CHAMPIONSHIP_25_GFINALS_TROPHY = ['FB07-122_GFNL25_3RD', 'FB07-122_GFNL25_2ND', 'FB07-122_GFNL25_CHAMP'];

const CHAMPIONSHIP_PACK_01_NORMAL = [
  'FB01-005_CP', 'FB02-033_CP', 'FB02-039_CP', 'FB02-042_CP', 
  'FB02-085_CP', 'FB02-086_CP', 'FB02-132_CP', 'FB02-137_CP'
];
const CHAMPIONSHIP_PACK_01_ALT = [
  'FB01-005_CP_A', 'FB02-033_CP_A', 'FB02-039_CP_A', 'FB02-042_CP_A', 
  'FB02-085_CP_A', 'FB02-086_CP_A', 'FB02-132_CP_A', 'FB02-137_CP_A'
];
const CHAMPIONSHIP_PACK_02_NORMAL = [
  'FB03-011_CP2', 'FB02-102_CP2', 'FB03-023_CP2', 'FB03-049_CP2', 
  'FB03-075_CP2', 'FB03-083_CP2', 'FB03-119_CP2', 'FS05-16_CP2'
];
const CHAMPIONSHIP_PACK_02_ALT = [
  'FB03-011_CP2_A', 'FB02-102_CP2_A', 'FB03-023_CP2_A', 'FB03-049_CP2_A', 
  'FB03-075_CP2_A', 'FB03-083_CP2_A', 'FB03-119_CP2_A', 'FS05-16_CP2_A'
];
const CHAMPIONSHIP_PACK_03_NORMAL = [
  'FB01-004_CP3', 'FB02-012_CP3', 'FB02-049_CP3', 'FB02-116_CP3', 'FB03-028_CP3',
  'FB03-127_CP3', 'FS03-13_CP3', 'FS03-16_CP3', 'FS04-11_CP3', 'FS05-15_CP3'
];
const CHAMPIONSHIP_PACK_03_ALT = [
  'FB01-004_CP3_A', 'FB02-012_CP3_A', 'FB02-049_CP3_A', 'FB02-116_CP3_A', 'FB03-028_CP3_A',
  'FB03-127_CP3_A', 'FS03-13_CP3_A', 'FS03-16_CP3_A', 'FS04-11_CP3_A', 'FS05-15_CP3_A'
];
const SELECTION_PACK_01_NORMAL = [
  'FP-014_SP1', 'FP-015_SP1', 'FP-016_SP1', 'FP-022_SP1', 'FP-023_SP1'
];
const SELECTION_PACK_01_ALT = [
  'FP-014_SP1_A', 'FP-015_SP1_A', 'FP-016_SP1_A', 'FP-022_SP1_A', 'FP-023_SP1_A'
];
const TROPHY_FINALS_24 = [
  'FB01-129_TR1', 'FB01-129_TR2', 'FB01-129_TR3'
];
const TROPHY_GRAND_FINALS_24 = [
  'FP-034_TR1', 'FP-034_TR2', 'FP-034_TR3'
];
const ANNIVERSARY_SET_2025 = [
  'FB01-004_AS', 'FB02-018_AS', 'FB04-033_AS', 'FS02-15_AS', 'FB01-078_AS', 
  'FS03-16_AS', 'FB02-119_AS', 'FS04-11_AS', 'FB03-125_AS', 'FB04-104_AS', 
  'FB01-007_AS', 'FS02-10_AS', 'FB04-068_AS', 'FB05-074_AS', 'FB03-127_AS'
];

const ANNIVERSARY_SET_2026 = [
  'FP-075_AS2', 'FP-076_AS2', 'FP-079_AS2_W', 'FP-080_AS2_W', 'FP-081_AS2_W',
  'FB02-136_AS2', 'FB06-103_AS2', 'FB07-063_AS2', 'FB08-034_AS2', 'FB09-020_AS2',
  'FB09-035_AS2', 'FB09-059_AS2', 'FB09-079_AS2', 'FB09-119_AS2', 'FS01-16_AS2',
  'E-132',
];

const DB1_DBT_LIST = Array.from({ length: 100 }, (_, i) => `DB1-${String(i + 1).padStart(3, '0')}`);
const DB2_DBT_LIST = Array.from({ length: 100 }, (_, i) => `DB2-${String(i + 1).padStart(3, '0')}`);
const DBT_ENABLED_CARDS = new Set([...DB1_DBT_LIST, ...DB2_DBT_LIST]);

const ULTIMATE_BATTLE_2024_V1 = ['FB01-096_UB_W', 'FS04-12_UB_T8'];
const ULTIMATE_BATTLE_2024_V2 = ['FB02-007_UB_V2_T8', 'FB02-061_UB_V2_W'];
const BCG_FEST_24 = ['FB03-011_BCGF'];

const FUSION_JUDGE_STORE_PACK_01 = ['FB01-007_JSP01', 'FB01-008_JSP01', 'FB01-016_JSP01', 'FB01-037_JSP01', 'FB01-081_JSP01', 'FB01-098_JSP01', 'FB01-108_JSP01', 'FB01-136_JSP01', 'FS02-10_JSP01', 'FS04-09_JSP01'];
const FUSION_JUDGE_STORE_PACK_02 = ['FB02-029_JSP02', 'FB02-040_JSP02', 'FB03-018_JSP02', 'FB03-036_JSP02', 'FB03-066_JSP02', 'FB03-071_JSP02', 'FB03-084_JSP02', 'FB03-094_JSP02', 'FB03-132_JSP02', 'FS05-13_JSP02'];
const FUSION_JUDGE_STORE_PACK_03 = ['FB04-007_JSP03', 'FB04-042_JSP03', 'FB04-060_JSP03', 'FB04-072_JSP03', 'FB04-089_JSP03', 'FB04-092_JSP03', 'FB04-112_JSP03', 'FB04-125_JSP03', 'FS06-05_JSP03', 'FS07-06_JSP03'];
const FUSION_JUDGE_STORE_PACK_04 = ['FB05-011_JSP04', 'FB05-018_JSP04', 'FB05-041_JSP04', 'FB05-062_JSP04', 'FB05-083_JSP04', 'FB05-114_JSP04', 'FB06-026_JSP04', 'FB06-061_JSP04', 'FB06-085_JSP04', 'FB06-108_JSP04'];
const FUSION_JUDGE_STORE_PACK_05 = ['FB07-007_JSP05', 'FB07-011_JSP05', 'FB07-027_JSP05', 'FB07-043_JSP05', 'FB07-063_JSP05', 'FB07-069_JSP05', 'FB07-080_JSP05', 'FB07-085_JSP05', 'FB07-103_JSP05', 'FB07-116_JSP05'];
const FUSION_JUDGE_EVENT_PACK_01 = ['FB01-007_JEP01', 'FB01-008_JEP01', 'FB01-016_JEP01', 'FB01-037_JEP01', 'FB01-081_JEP01', 'FB01-098_JEP01', 'FB01-108_JEP01', 'FB01-136_JEP01', 'FS02-10_JEP01', 'FS04-09_JEP01'];
const FUSION_JUDGE_EVENT_PACK_02 = ['FB02-029_JEP02', 'FB02-040_JEP02', 'FB03-018_JEP02', 'FB03-036_JEP02', 'FB03-066_JEP02', 'FB03-071_JEP02', 'FB03-084_JEP02', 'FB03-094_JEP02', 'FB03-132_JEP02', 'FS05-13_JEP02'];
const FUSION_JUDGE_EVENT_PACK_03 = ['FB04-007_JEP03', 'FB04-042_JEP03', 'FB04-060_JEP03', 'FB04-072_JEP03', 'FB04-089_JEP03', 'FB04-092_JEP03', 'FB04-112_JEP03', 'FB04-125_JEP03', 'FS06-05_JEP03', 'FS07-06_JEP03'];
const FUSION_JUDGE_EVENT_PACK_04 = ['FB05-011_JEP04', 'FB05-018_JEP04', 'FB05-041_JEP04', 'FB05-062_JEP04', 'FB05-083_JEP04', 'FB05-114_JEP04', 'FB06-026_JEP04', 'FB06-061_JEP04', 'FB06-085_JEP04', 'FB06-108_JEP04'];
const FUSION_JUDGE_EVENT_PACK_05 = ['FB07-007_JEP05', 'FB07-011_JEP05', 'FB07-027_JEP05', 'FB07-043_JEP05', 'FB07-063_JEP05', 'FB07-069_JEP05', 'FB07-080_JEP05', 'FB07-085_JEP05', 'FB07-103_JEP05', 'FB07-116_JEP05'];

const EXTRA_SET_CARDS: Record<string, string[]> = {
  'EXP6': [
    'BT1-014_PR', 'BT1-052_PR02', 'BT1-053_PR', 'BT1-055_PR', 'BT1-079_PR',
    'BT3-104_PR02', 'BT5-116_PR', 'TB1-008_PR', 'TB1-076_PR',
    'P-008_PR', 'P-018_EX06', 'P-033_EX06', 'P-036_PR', 'P-041_PR',
    'P-049_PR02', 'P-074_PR', 'P-077_PR', 'P-078_PR', 'P-080_PR', 'P-089_PR',
  ],
  'EXP7': [
    'BT1-052_PR03', 'BT1-053_PR02', 'BT1-055_PR02', 'BT3-118_PR',
    'BT5-034_PR', 'BT5-041_EX07', 'BT5-050_PR',
    'BT6-004_PR02', 'BT6-005_PR02', 'BT6-007_PR', 'BT6-008_PR02', 'BT6-009_PR02', 'BT6-029_PR',
    'SD2-03_PR', 'P-091_PR', 'P-108_PR',
  ],
  'EXP8': [
    'BT1-005_PR03', 'BT1-110_PR03', 'BT3-088_PR',
    'BT4-075_PR', 'BT4-078_PR', 'BT4-084_PR', 'BT4-091_PR', 'BT4-095_PR', 'BT4-118_PR02',
    'BT5-088_EX08', 'BT5-101_PR',
    'P-036_PR03', 'P-090_PR', 'P-092_PR', 'P-110_PR', 'P-111_PR', 'P-115_PR',
  ],
  'EXP13': [
    'BT3-105_PR02', 'BT4-108_PR', 'BT7-021_PR02', 'TB2-024_PR', 'TB3-048_PR',
    'DB1-014_PR', 'DB1-021_PR', 'DB1-061_PR', 'DB1-088_PR', 'DB1-090_PR',
    'DB1-091_PR', 'DB1-092_PR', 'DB1-093_PR',
    'EX1-01_PR', 'EX3-18_PR', 'EX5-04_PR',
    'P-121_PR', 'P-142_PR', 'P-159_PR', 'P-177_PR',
  ],
  'EXP19': [
    'BT1-005_PR04', 'BT5-073_PR', 'BT5-112_PR02', 'BT6-117_PR',
    'BT11-005_PR', 'BT11-005_PR02', 'BT11-054_PR', 'BT11-065_PR', 'BT11-097_PR', 'BT11-130_PR',
    'TB2-011_PR', 'DB1-064_PR', 'DB2-036_PR', 'DB2-040_PR', 'DB3-109_PR',
    'P-105_PR', 'P-124_PR', 'P-175_PR', 'P-215_PR', 'P-234_PR', 'P-238_PR',
  ],
  'EXP21': [
    'BT3-123_PR', 'BT3-123_PR02', 'BT6-125_PR', 'BT6-125_PR02',
    'BT11-153_PR', 'BT11-153_PR02', 'BT14-152_EX21',
  ],
  'EXP23': [
    'BT16-147_PR', 'EX6-27_PR', 'EX13-02_PR', 'EX21-04_PR', 'SD8-04_PR', 'SD14-05_PR',
  ],
  'EXP24': [
    'BT18-089_ANNY', 'BT19-034_ANNY', 'BT20-114_ANNY', 'BT22-054_ANNY',
    'BT23-033_PR', 'SD17-01_PR', 'SD22-01_PR', 'SD23-01_PR',
    'P-477_PR', 'P-502_EX24', 'P-505_EX24', 'P-540_PR',
  ],
  'EXP25': [
    'BT1-011_EX25', 'BT8-115_EX25', 'BT10-045_PR02', 'BT10-057_EX25',
    'BT11-062_PR', 'BT11-066_EX25', 'BT12-122_PR', 'BT12-136_PR',
    'BT13-091_PR', 'BT13-101_PR', 'BT16-001_PR', 'BT16-005_EX25',
    'BT17-059_PR', 'BT17-061_PR', 'BT17-148_PR', 'BT17-148_PR02',
    'BT22-021_PR', 'BT22-066_PR', 'BT22-092_PR', 'BT23-002_PR', 'BT23-022_EX25',
    'BT24-082_PR03', 'TB3-019_PR', 'SD18-01_PR',
    'P-185_EX25', 'P-560_EX25', 'P-585_EX25', 'P-593_PR02', 'P-595_PR',
    'M-09', 'M-10', 'M-11', 'M-11_PR', 'M-12', 'M-13',
  ],
  'BT11': ['BT11-054_PR03', 'BT11-065_PR03', 'BT11-097_PR03', 'BT11-153_PR02'],
  'SD22': ['BT10-098', 'BT10-099', 'BT10-099_PR'],
  'ST02': [
    'E-190', 'E-190_A', 'E-191', 'E-191_A', 'E-192', 'E-192_A',
    'E-193', 'E-193_A', 'E-194', 'E-194_A', 'E-195', 'E-195_A',
    'E-196', 'E-196_A', 'E-197', 'E-197_A', 'E-198', 'E-198_A',
    'E-199', 'E-199_A', 'E-200', 'E-200_A', 'E-201', 'E-201_A',
  ]
};

const PACK_ARRAYS: Record<string, string[]> = {
  'MASTERS_SEALED_TP_FOLDER': [
    'SEALED_TP01', 'SEALED_TP02', 'SEALED_TP03', 'SEALED_TP04', 'SEALED_TP05_2019', 'SEALED_TP06', 'SEALED_TP07', 'SEALED_TP08', 'SEALED_TP09', 'SEALED_EX_TP', 'SEALED_TP_UW1', 'SEALED_TP_UW2', 'SEALED_TP_UW3', 'SEALED_TP_UW4', 'SEALED_TP_UW5', 'SEALED_TP_UW6', 'SEALED_TP_UW7', 'SEALED_TP_UW8', 'SEALED_ZENKAI_START_PACK', 'SEALED_ZENKAI_TP_V1', 'SEALED_ZENKAI_SERIES_PACK_V1', 'SEALED_ZENKAI_TP_V2', 'SEALED_Z03_DASH_PACK', 'SEALED_ZENKAI_TP_V3', 'SEALED_ZENKAI_TP_V4', 'SEALED_ZENKAI_TP_V5', 'SEALED_ZENKAI_TP_V6', 'SEALED_ZENKAI_TP_V7', 'SEALED_DELUXE_PACK_2024_V1', 'SEALED_ZENKAI_TP_V8', 'SEALED_DELUXE_PACK_2024_V2', 'SEALED_ZENKAI_TP_V9', 'SEALED_ZENKAI_TP_V10', 'SEALED_DELUXE_PACK_2025_V1', 'SEALED_ZENKAI_TP_V11', 'SEALED_ZENKAI_TP_V12', 'SEALED_DELUXE_PACK_2025_V2', 'SEALED_ULTRA_BOUT_TP_V13', 'SEALED_ULTRA_BOUT_TP_V1', 'SEALED_DELUXE_PACK_2026_V1', 'SEALED_DELUXE_PACK_2026_V2', 'SEALED_ULTRA_BOUT_TP_V2', 'SEALED_ULTRA_BOUT_TP_V3', 'SEALED_ULTRA_BOUT_TP_V4', 'SEALED_ULTRA_BOUT_OVERDRIVE_TP_2027_V1'
  ],
  'MASTERS_SEALED_TP01': ['SEALED_TP01'],
  'MASTERS_SEALED_TP02': ['SEALED_TP02'],
  'MASTERS_SEALED_TP03': ['SEALED_TP03'],
  'MASTERS_SEALED_TP04': ['SEALED_TP04'],
  'MASTERS_SEALED_TP05': ['SEALED_TP05_2019'],
  'MASTERS_SEALED_TP06': ['SEALED_TP06'], 
  'MASTERS_SEALED_TP07': ['SEALED_TP07'], 
  'MASTERS_SEALED_TP08': ['SEALED_TP08'], 
  'MASTERS_SEALED_TP09': ['SEALED_TP09'], 
  'MASTERS_SEALED_EX_TP': ['SEALED_EX_TP'],
  'MASTERS_SEALED_TP_UW1': ['SEALED_TP_UW1'],
  'MASTERS_SEALED_TP_UW2': ['SEALED_TP_UW2'],
  'MASTERS_SEALED_TP_UW3': ['SEALED_TP_UW3'],
  'MASTERS_SEALED_TP_UW4': ['SEALED_TP_UW4'],
  'MASTERS_SEALED_TP_UW5': ['SEALED_TP_UW5'],
  'MASTERS_SEALED_TP_UW6': ['SEALED_TP_UW6'],
  'MASTERS_SEALED_TP_UW7': ['SEALED_TP_UW7'],
  'MASTERS_SEALED_TP_UW8': ['SEALED_TP_UW8'],
  'MASTERS_SEALED_ZENKAI_START_PACK': ['SEALED_ZENKAI_START_PACK'],
  'MASTERS_SEALED_ZENKAI_TP_V1': ['SEALED_ZENKAI_TP_V1'],
  'MASTERS_SEALED_ZENKAI_SERIES_PACK_V1': ['SEALED_ZENKAI_SERIES_PACK_V1'],
  'MASTERS_SEALED_ZENKAI_TP_V2': ['SEALED_ZENKAI_TP_V2'],
  'MASTERS_SEALED_Z03_DASH_PACK': ['SEALED_Z03_DASH_PACK'],
  'MASTERS_SEALED_ZENKAI_TP_V3': ['SEALED_ZENKAI_TP_V3'],
  'MASTERS_SEALED_ZENKAI_TP_V4': ['SEALED_ZENKAI_TP_V4'],
  'MASTERS_SEALED_ZENKAI_TP_V5': ['SEALED_ZENKAI_TP_V5'],
  'MASTERS_SEALED_ZENKAI_TP_V6': ['SEALED_ZENKAI_TP_V6'],
  'MASTERS_SEALED_ZENKAI_TP_V7': ['SEALED_ZENKAI_TP_V7'],
  'MASTERS_SEALED_DELUXE_PACK_2024_V1': ['SEALED_DELUXE_PACK_2024_V1'],
  'MASTERS_SEALED_ZENKAI_TP_V8': ['SEALED_ZENKAI_TP_V8'],
  'MASTERS_SEALED_DELUXE_PACK_2024_V2': ['SEALED_DELUXE_PACK_2024_V2'],
  'MASTERS_SEALED_ZENKAI_TP_V9': ['SEALED_ZENKAI_TP_V9'],
  'MASTERS_SEALED_ZENKAI_TP_V10': ['SEALED_ZENKAI_TP_V10'],
  'MASTERS_SEALED_DELUXE_PACK_2025_V1': ['SEALED_DELUXE_PACK_2025_V1'],
  'MASTERS_SEALED_ZENKAI_TP_V11': ['SEALED_ZENKAI_TP_V11'],
  'MASTERS_SEALED_ZENKAI_TP_V12': ['SEALED_ZENKAI_TP_V12'],
  'MASTERS_SEALED_DELUXE_PACK_2025_V2': ['SEALED_DELUXE_PACK_2025_V2'],
  'MASTERS_SEALED_ULTRA_BOUT_TP_V13': ['SEALED_ULTRA_BOUT_TP_V13'],
  'MASTERS_SEALED_ULTRA_BOUT_TP_V1': ['SEALED_ULTRA_BOUT_TP_V1'],
  'MASTERS_SEALED_DELUXE_PACK_2026_V1': ['SEALED_DELUXE_PACK_2026_V1'], 
  'MASTERS_SEALED_DELUXE_PACK_2026_V2': ['SEALED_DELUXE_PACK_2026_V2'],

  'MASTERS_SEALED_ULTRA_BOUT_TP_V2': ['SEALED_ULTRA_BOUT_TP_V2'],
  'MASTERS_SEALED_ULTRA_BOUT_TP_V3': ['SEALED_ULTRA_BOUT_TP_V3'],
  'MASTERS_SEALED_ULTRA_BOUT_TP_V4': ['SEALED_ULTRA_BOUT_TP_V4'],
  'MASTERS_SEALED_ULTRA_BOUT_OVERDRIVE_TP_2027_V1': ['SEALED_ULTRA_BOUT_OVERDRIVE_TP_2027_V1'],
  'MASTERS_SEALED_EP_FOLDER': [
    'SEALED_EVENT_PACK_01', 'SEALED_EVENT_PACK_02', 'SEALED_EVENT_PACK_03', 'SEALED_EVENT_PACK_04', 'SEALED_EVENT_PACK_05', 'SEALED_EVENT_PACK_06', 'SEALED_EVENT_PACK_07', 'SEALED_EVENT_PACK_08', 'SEALED_EVENT_PACK_09', 'SEALED_EVENT_PACK_10', 'SEALED_EVENT_PACK_11', 'SEALED_EVENT_PACK_12', 'SEALED_EVENT_PACK_13', 'SEALED_EVENT_PACK_14', 'SEALED_EVENT_PACK_15', 'SEALED_EVENT_PACK_16', 'SEALED_EVENT_PACK_17', 'SEALED_EVENT_PACK_18', 'SEALED_EVENT_PACK_19'
  ],
  'MASTERS_SEALED_EP01': ['SEALED_EVENT_PACK_01'],
  'MASTERS_SEALED_EP02': ['SEALED_EVENT_PACK_02'], 
  'MASTERS_SEALED_EP03': ['SEALED_EVENT_PACK_03'],
  'MASTERS_SEALED_EP04': ['SEALED_EVENT_PACK_04'],
  'MASTERS_SEALED_EP05': ['SEALED_EVENT_PACK_05'],
  'MASTERS_SEALED_EP06': ['SEALED_EVENT_PACK_06'],
  'MASTERS_SEALED_EP07': ['SEALED_EVENT_PACK_07'],
  'MASTERS_SEALED_EP08': ['SEALED_EVENT_PACK_08'],
  'MASTERS_SEALED_EP09': ['SEALED_EVENT_PACK_09'],
  'MASTERS_SEALED_EP10': ['SEALED_EVENT_PACK_10'],
  'MASTERS_SEALED_EP11': ['SEALED_EVENT_PACK_11'],
  'MASTERS_SEALED_EP12': ['SEALED_EVENT_PACK_12'],
  'MASTERS_SEALED_EP13': ['SEALED_EVENT_PACK_13'],
  'MASTERS_SEALED_EP14': ['SEALED_EVENT_PACK_14'],
  'MASTERS_SEALED_EP15': ['SEALED_EVENT_PACK_15'],
  'MASTERS_SEALED_EP16': ['SEALED_EVENT_PACK_16'],
  'MASTERS_SEALED_EP17': ['SEALED_EVENT_PACK_17'],
  'MASTERS_SEALED_EP18': ['SEALED_EVENT_PACK_18'],
  'MASTERS_SEALED_EP19': ['SEALED_EVENT_PACK_19'],
  'MASTERS_SEALED_SPECIAL_TOKEN_PACK': ['SEALED_SPECIAL_TOKEN_PACK'],
  'MASTERS_SEALED_PB_FOLDER': [
    'SEALED_PB01', 'SEALED_PB02', 'SEALED_PB03'
  ],
  'MASTERS_SEALED_PB01': ['SEALED_PB01'],
  'MASTERS_SEALED_PB02': ['SEALED_PB02'], 
  'MASTERS_SEALED_PB03': ['SEALED_PB03'],
  'MASTERS_SEALED_CHAMPIONSHIP_FOLDER': [
    'SEALED_CHAMPIONSHIP_2018', 'SEALED_CHAMPIONSHIP_2019', 'SEALED_CHAMPIONSHIP_2020_V1', 'SEALED_CHAMPIONSHIP_2020_V2', 'SEALED_CHAMPIONSHIP_2021_V1', 'SEALED_CHAMPIONSHIP_2021_V2', 'SEALED_CHAMPIONSHIP_2021_V3', 'SEALED_CHAMPIONSHIP_2022_V1', 'SEALED_CHAMPIONSHIP_2022_V2', 'SEALED_CHAMPIONSHIP_2022_V3', 'SEALED_CHAMPIONSHIP_2022_CEL', 'SEALED_CHAMPIONSHIP_2022_FP', 'SEALED_CHAMPIONSHIP_2022_ZS', 'SEALED_CHAMPIONSHIP_2023_CEL', 'SEALED_CHAMPIONSHIP_2023_ZENKAI', 'SEALED_CHAMPIONSHIP_2024_FINALS', 'SEALED_CHAMPIONSHIP_2024_ZENKAI', 'SEALED_CHAMPIONSHIP_PACS_2026_V2', 'SEALED_CHAMPIONSHIP_2026_FINALS', 'SEALED_CHAMPIONSHIP_2026_EM'
  ],
  'MASTERS_SEALED_CHAMPIONSHIP_2018': ['SEALED_CHAMPIONSHIP_2018'], 
  'MASTERS_SEALED_CHAMPIONSHIP_2019': ['SEALED_CHAMPIONSHIP_2019'],
  'MASTERS_SEALED_CHAMPIONSHIP_2020_V1': ['SEALED_CHAMPIONSHIP_2020_V1'],
  'MASTERS_SEALED_CHAMPIONSHIP_2020_V2': ['SEALED_CHAMPIONSHIP_2020_V2'],
  'MASTERS_SEALED_CHAMPIONSHIP_2021_V1': ['SEALED_CHAMPIONSHIP_2021_V1'],
  'MASTERS_SEALED_CHAMPIONSHIP_2021_V2': ['SEALED_CHAMPIONSHIP_2021_V2'],
  'MASTERS_SEALED_CHAMPIONSHIP_2021_V3': ['SEALED_CHAMPIONSHIP_2021_V3'],
  'MASTERS_SEALED_CHAMPIONSHIP_2022_V1': ['SEALED_CHAMPIONSHIP_2022_V1'],
  'MASTERS_SEALED_CHAMPIONSHIP_2022_V2': ['SEALED_CHAMPIONSHIP_2022_V2'],
  'MASTERS_SEALED_CHAMPIONSHIP_2022_V3': ['SEALED_CHAMPIONSHIP_2022_V3'],
  'MASTERS_SEALED_CHAMPIONSHIP_2022_CEL': ['SEALED_CHAMPIONSHIP_2022_CEL'],
  'MASTERS_SEALED_CHAMPIONSHIP_2022_FP': ['SEALED_CHAMPIONSHIP_2022_FP'],
  'MASTERS_SEALED_CHAMPIONSHIP_2022_ZS': ['SEALED_CHAMPIONSHIP_2022_ZS'],
  'MASTERS_SEALED_CHAMPIONSHIP_2023_CEL': ['SEALED_CHAMPIONSHIP_2023_CEL'],
  'MASTERS_SEALED_CHAMPIONSHIP_2023_ZENKAI': ['SEALED_CHAMPIONSHIP_2023_ZENKAI'],
  'MASTERS_SEALED_CHAMPIONSHIP_2024_FINALS': ['SEALED_CHAMPIONSHIP_2024_FINALS'],
  'MASTERS_SEALED_CHAMPIONSHIP_2024_ZENKAI': ['SEALED_CHAMPIONSHIP_2024_ZENKAI'],
  'MASTERS_SEALED_CHAMPIONSHIP_PACS_2026_V2': ['SEALED_CHAMPIONSHIP_PACS_2026_V2'],
  'MASTERS_SEALED_CHAMPIONSHIP_2026_FINALS': ['SEALED_CHAMPIONSHIP_2026_FINALS'],
  'MASTERS_SEALED_CHAMPIONSHIP_2026_EM': ['SEALED_CHAMPIONSHIP_2026_EM'],
  'MASTERS_SEALED_JP_FOLDER': ['SEALED_JUDGE_PACK_2026_W2'],
  'MASTERS_SEALED_JUDGE_PACK_2026_W2': ['SEALED_JUDGE_PACK_2026_W2'],

  'SLEEVES_MASTERS_FOLDER': ['COL11', 'SL_CELEBRATIONS_2019'],
  'COL11': ['SL-M01', 'SL-OR2019', 'SL-MM-01'],
  'SLEEVES_FOLDER': ['SL-CH-W1', 'SL-CH-W2', 'SL-CH25-W1', 'SL-CH25-W2', 'SL01', 'SL02', 'SL-LTD02-GOKU', 'SL-LTD02-SHENRON', 'SL03', 'SL-ILL', 'SL-ILL-SP', 'SL04', 'SL-LTD03-BULMA', 'SL-LTD04-GOKU', 'SL-LTD05-BROLY', 'SL-LTD06-VEGETA'],
  'PLAYMATS_FOLDER': ['PM-CH-FINALS24', 'PM-CH-GF24', 'PM-CH-W1', 'PM-CH-W2', 'PM-CH25-W1', 'PM-CH25-W2', 'PM-CH-FINALS25', 'PM-CH-GF25', 'PM-CH26-W1', 'PM-CH26-W2', 'PM-CH-FINALS26', 'PM-CH-GF26', 'PM-CH-GF26-DIG', 'PM-JUDGE-2026', 'PM01', 'PM02', 'PM03'],
  'CARD_CASE_FOLDER': ['CC-BARDOCK', 'CC-VEGITO', 'CC-GOGETA', 'CC-BROLY', 'ACS01', 'ACS02'],

  'CASES_MASTERS_FOLDER': ['CASE_CELEBRATIONS_2019', 'CASE_CHAMPIONSHIP_2021', 'CASE_UNIVERSAL_ONSLAUGHT_PRE', 'CASE_UNIVERSAL_ONSLAUGHT'],
  'CASE_CELEBRATIONS_2019': ['CASE-CEL19-01', 'CASE-CEL19-02'],
  'CASE_CHAMPIONSHIP_2021': ['CASE-CM21-01'],
  'CASE_UNIVERSAL_ONSLAUGHT_PRE': ['CASE-S9-PRE'],
  'CASE_UNIVERSAL_ONSLAUGHT': ['CASE-UO-01'],
  'SEPARATORS_MASTERS_FOLDER': ['SEP_CELEBRATIONS_2019'],
  'SEP_CELEBRATIONS_2019': ['SEP-CEL19-01', 'SEP-CEL19-02', 'SEP-CEL19-03', 'SEP-CEL19-04', 'SEP-CEL19-05'],
  'PM_CELEBRATIONS_2019': ['PM-CEL19-01', 'PM-CEL19-02', 'PM-CEL19-03', 'PM-CEL19-04', 'PM-CEL19-05', 'PM-CEL19-06', 'PM-CEL19-07', 'PM-CEL19-08', 'PM-CEL19-09', 'PM-CEL19-10', 'PM-CEL19-11', 'PM-CEL19-12', 'PM-CEL19-13', 'PM-CEL19-14', 'PM-CEL19-15', 'PM-CEL19-16', 'PM-CEL19-17'],
  'SL_CELEBRATIONS_2019': ['SL-CEL19-01'],
  'PLAYMATS_MASTERS_FOLDER': ['PM_CELEBRATIONS_2019', 'PM_CHAMPIONSHIP_2019', 'ANIMENEXT_2019', 'ORIGINS_2019', 'ANIME_EXPO_2019', 'OTAKON_2019', 'PM_PRE_RELEASE_UWS2', 'PM_PREMIER_TO_2020', 'PM_CHAMPIONSHIP_2020', 'PM_ONLINE_CHAMPIONS_CUP_2021', 'PM_CHAMPIONSHIP_2021', 'PM_WORLD_CHAMPIONSHIP_2021', 'PM_DBSCG_FEST', 'PM_CHAMPIONSHIP_2022_REGIONALS', 'PM_CHAMPIONSHIP_2022_FINALS', 'PM_WORLD_CHAMPIONSHIP_2022', 'PM_CHAMPIONSHIP_2023_REGIONALS', 'PM_CHAMPIONSHIP_2023_FINALS', 'PM_WORLD_CHAMPIONSHIP_2023', 'PM_CHAMPIONSHIP_2024_REGIONALS', 'PM_WORLD_CHAMPIONSHIP_2024', 'PM_CHAMPIONSHIP_2025_REGIONALS', 'PM_WORLD_CHAMPIONSHIP_2025'],
  'PM_CHAMPIONSHIP_2019': ['PM-CM19-01', 'PM-CM19-02', 'PM-CM19-03', 'PM-CM19-04', 'PM-CM19-05', 'PM-CM19-06', 'PM-CM19-07', 'PM-CM19-08', 'PM-CM19-09'],
  'PM_PRE_RELEASE_UWS2': ['PM-UWS2-01'],
  'PM_PREMIER_TO_2020': ['PM-PTO20-01', 'PM-PTO20-02'],
  'PM_CHAMPIONSHIP_2020': ['PM-CM20-01', 'PM-CM20-02', 'PM-CM20-03', 'PM-CM20-04', 'PM-CM20-05'],
  'PM_ONLINE_CHAMPIONS_CUP_2021': ['PM-OCC21-01'],
  'PM_CHAMPIONSHIP_2021': ['PM-CM21-01', 'PM-CM21-02', 'PM-CM21-03', 'PM-CM21-04', 'PM-CM21-05', 'PM-CM21-06', 'PM-CM21-07', 'PM-CM21-08', 'PM-CM21-09'],
  'PM_WORLD_CHAMPIONSHIP_2021': ['PM-WC21-01'],
  'PM_DBSCG_FEST': ['PM-FEST-01'],
  'PM_CHAMPIONSHIP_2022_REGIONALS': ['PM-CM22-01', 'PM-CM22-02'],
  'PM_CHAMPIONSHIP_2022_FINALS': ['PM-CM22-03', 'PM-CM22-04', 'PM-CM22-05', 'PM-CM22-06', 'PM-CM22-07', 'PM-CM22-08'],
  'PM_WORLD_CHAMPIONSHIP_2022': ['PM-WC22-01'],
  'PM_CHAMPIONSHIP_2023_REGIONALS': ['PM-CM23-01', 'PM-CM23-02', 'PM-CM23-03'],
  'PM_CHAMPIONSHIP_2023_FINALS': ['PM-CM23-04', 'PM-CM23-05', 'PM-CM23-06', 'PM-CM23-07', 'PM-CM23-08', 'PM-CM23-09'],
  'PM_WORLD_CHAMPIONSHIP_2023': ['PM-WC23-01'],
  'PM_CHAMPIONSHIP_2024_REGIONALS': ['PM-CM24-01'],
  'PM_WORLD_CHAMPIONSHIP_2024': ['PM-WC24-01'],
  'PM_CHAMPIONSHIP_2025_REGIONALS': ['PM-CM25-01', 'PM-CM25-02'],
  'PM_WORLD_CHAMPIONSHIP_2025': ['PM-WC25-01'],
  'OTAKON_2019': ['PM-OT2019-01', 'PM-OT2019-02', 'PM-OT2019-03', 'PM-OT2019-04', 'PM-OT2019-05', 'PM-OT2019-06', 'PM-OT2019-07', 'PM-OT2019-08', 'PM-OT2019-09', 'PM-OT2019-10', 'PM-OT2019-11', 'PM-OT2019-12', 'PM-OT2019-13', 'PM-OT2019-14', 'PM-OT2019-15'],
  'ANIME_EXPO_2019': ['PM-AX2019-01', 'PM-AX2019-02'],
  'ANIMENEXT_2019': ['PM-AN2019-01', 'PM-AN2019-02', 'PM-AN2019-03', 'PM-AN2019-04', 'PM-AN2019-05'],
  'ORIGINS_2019': ['PM-OR2019-01', 'PM-OR2019-02', 'PM-OR2019-03', 'PM-OR2019-04', 'PM-OR2019-05', 'PM-OR2019-06', 'PM-OR2019-07', 'PM-OR2019-08', 'PM-OR2019-09', 'PM-OR2019-10', 'PM-OR2019-11', 'PM-OR2019-12', 'PM-OR2019-13', 'PM-OR2019-14', 'PM-OR2019-15', 'PM-OR2019-16', 'PM-OR2019-17', 'PM-OR2019-18', 'PM-OR2019-19', 'PM-OR2019-20', 'PM-OR2019-21', 'PM-OR2019-22'],
  'MASTERS_TP01': ['P-002', 'P-003', 'P-004', 'P-005', 'P-006', 'P-007', 'P-008', 'P-009'],
  'MASTERS_TP02': ['P-012', 'P-013', 'P-014', 'P-015', 'P-016', 'P-017', 'P-018', 'P-019'],
  'MASTERS_TP03': ['P-030', 'P-031', 'P-032', 'P-033', 'P-034', 'P-035', 'P-036', 'P-037'],
  'MASTERS_TP04': ['P-049', 'P-050', 'P-051', 'P-052', 'P-053', 'P-054', 'P-055', 'P-056'],
  'MASTERS_TP05': ['P-077', 'P-078', 'P-079', 'P-080', 'P-081', 'P-082', 'P-083', 'P-084'],
  'MASTERS_TP06': ['P-095', 'P-096', 'P-097', 'P-098', 'P-099', 'P-100', 'P-101', 'P-102'], 
  'MASTERS_TP07': ['P-126', 'P-127', 'P-128', 'P-129', 'P-130', 'P-131', 'P-132', 'P-133'], 
  'MASTERS_TP08': ['P-165', 'P-166', 'P-167', 'P-168', 'P-169', 'P-170', 'P-171', 'P-172', 'P-172_PR'], 
  'MASTERS_TP09': ['P-188', 'P-189', 'P-190', 'P-191', 'P-192', 'P-193', 'P-194', 'P-195'], 
  'MASTERS_EX_TP': [...EXPANSION_SET_TOURNAMENT_PACK],
  'MASTERS_PB01': POWER_BOOSTER_01,
  'MASTERS_PB02': POWER_BOOSTER_02, 
  'MASTERS_PB03': [...POWER_BOOSTER_03],
  'MASTERS_CHAMPIONSHIP_2018': ['P-063', 'P-064', 'P-065', 'P-066', 'P-067'], 
  'MASTERS_CHAMPIONSHIP_2019': ['P-036_CM19', 'P-078_CM19', 'P-091_GS', 'P-092_GS', 'P-138', 'P-139', 'P-140', 'P-141', 'P-142', 'BT7-025_CM19_1ST', 'BT7-025_CM19_METAL', 'P-092_CM19_2ND', 'P-092_CM19_METAL', 'EX3-07_CM19_3RD', 'EX3-07_CM19_METAL', 'BT7-026_CM19_METAL', 'PM-CM19-01', 'PM-CM19-02', 'PM-CM19-03', 'PM-CM19-04', 'PM-CM19-05', 'PM-CM19-06', 'PM-CM19-07', 'PM-CM19-08', 'PM-CM19-09'],
  'MASTERS_EU_INVITATION_2019': ['BT8-066_EU19_METAL', 'BT8-067_EU19_METAL'],
  'MASTERS_CHAMPIONSHIP_25': ['UB25-5'], // Placeholder / mapped properly
  'MASTERS_CHAMPIONSHIP_2020_V1': ['P-201', 'P-202', 'P-203', 'P-204', 'P-205', 'P-206', 'P-207', 'P-208', 'P-209', 'P-210'],
  'MASTERS_CHAMPIONSHIP_2020_V2': ['P-233', 'P-234', 'P-235', 'P-236', 'P-237', 'P-238', 'P-239', 'P-240', 'P-241', 'P-242'],
  'MASTERS_CHAMPIONSHIP_2021': ['BT16-001_CM21_1ST', 'BT16-001_CM21_METAL_1ST', 'BT10-093_CM21_2ND', 'BT10-093_CM21_METAL_2ND', 'SD15-01_CM21_3RD', 'SD15-01_CM21_METAL_3RD', 'BT12-122_CM21_TOP16', 'BT12-122_CM21_METAL_TOP16'],
  'MASTERS_CHAMPIONSHIP_2021_VAULT': ['P-329_CM21_VS', 'P-329_CM21_VS_FIN', 'P-329_CM21_VS_SEW', 'P-331_CM21_VS', 'P-331_CM21_VS_FIN', 'P-331_CM21_VS_SEW', 'P-335_CM21_VS', 'P-335_CM21_VS_FIN', 'P-335_CM21_VS_SEW', 'P-337_CM21_VS', 'P-337_CM21_VS_FIN', 'P-337_CM21_VS_SEW', 'P-355_CM21_VS', 'P-355_CM21_VS_FIN', 'P-355_CM21_VS_SEW', 'P-357_CM21_VS', 'P-357_CM21_VS_FIN', 'P-357_CM21_VS_SEW', 'P-219_TV', 'P-219_TV_SE', 'P-219_TV_FIN', 'P-261_TV', 'P-261_TV_SE', 'P-261_TV_FIN', 'P-284_TV', 'P-284_TV_SE', 'P-284_TV_FIN', 'P-293_TV', 'P-293_TV_SE', 'P-293_TV_FIN', 'P-302_TV', 'P-302_TV_SE', 'P-302_TV_FIN', 'P-310_TV', 'P-310_TV_SE', 'P-310_TV_FIN'],
  'MASTERS_CHAMPIONSHIP_2021_V1': ['P-328', 'P-329', 'P-330', 'P-331', 'P-332'],
  'MASTERS_CHAMPIONSHIP_2021_V2': ['P-333', 'P-334', 'P-335', 'P-336', 'P-337'],
  'MASTERS_CHAMPIONSHIP_2021_V3': ['P-355', 'P-356', 'P-357', 'P-358', 'P-359'],
  'MASTERS_TP_UW1': ['P-214', 'P-215', 'P-216', 'P-217', 'P-218', 'P-219', 'P-220', 'P-221', 'P-222', 'P-223', 'P-224', 'P-225', 'P-226', 'P-227', 'P-228', 'P-229', 'P-230', 'P-231'],
  'MASTERS_TP_UW2': ['P-246', 'P-247', 'P-248', 'P-249', 'P-250', 'P-251', 'P-252', 'P-253', 'P-254', 'P-255', 'P-256', 'P-257', 'P-258', 'P-259', 'P-260', 'P-261', 'P-262', 'P-263'],
  'MASTERS_TP_UW3': ['P-272', 'P-273', 'P-274', 'P-275', 'P-276', 'P-277', 'P-278', 'P-279', 'P-280', 'P-281', 'P-282', 'P-283', 'P-284', 'P-285', 'P-286', 'P-287', 'P-288', 'P-289'],
  'MASTERS_TP_UW4': ['P-293', 'P-294', 'P-295', 'P-296', 'P-297', 'P-298', 'P-299', 'P-300', 'P-301', 'P-302', 'P-303', 'P-304', 'P-305', 'P-306', 'P-307', 'P-308', 'P-309', 'P-310'],
  'MASTERS_TP_UW5': ['P-314', 'P-315', 'P-316', 'P-317', 'P-318', 'P-319', 'P-320', 'P-321', 'P-322', 'P-323', 'P-324', 'P-325', 'P-326', 'P-327', 'BT11-030_PR', 'DB3-069_PR'],
  'MASTERS_TP_UW6': ['P-341', 'P-342', 'P-343', 'P-344', 'P-345', 'P-346', 'P-347', 'P-348', 'P-349', 'P-350', 'P-351', 'P-352', 'P-353', 'P-354', 'P-355', 'P-356', 'P-357', 'P-358', 'BT7-083_PR', 'DB1-057_PR'],
  'MASTERS_TP_UW7': ['P-363', 'P-364', 'P-365', 'P-366', 'P-367', 'P-368', 'P-369', 'P-370', 'P-371', 'P-372', 'P-373', 'P-374', 'P-375', 'P-376', 'DB1-012_PR', 'DB2-061_PR'],
  'MASTERS_CHAMPIONSHIP_2022_V1': ['P-394', 'P-395', 'P-396', 'P-397', 'P-398'],
  'MASTERS_TP_UW8': ['P-380', 'P-381', 'P-382', 'P-383', 'P-384', 'P-385', 'P-386', 'P-387', 'P-388', 'P-389', 'P-390', 'P-391', 'P-392', 'P-393', 'DB3-136_PR', 'DB3-142_PR'],
  'MASTERS_CHAMPIONSHIP_2022_V2': ['P-420', 'P-421', 'P-422', 'P-423', 'P-424'],
  'MASTERS_CHAMPIONSHIP_2022_V3': ['P-428', 'P-429', 'P-430', 'P-431', 'P-432'],
  'MASTERS_ZENKAI_START_PACK': ['P-402', 'P-403', 'P-404', 'P-405'],
  'MASTERS_ZENKAI_TP_V1': ['P-406', 'P-407', 'P-408', 'P-409', 'P-410', 'P-411', 'P-412', 'P-413', 'P-414', 'P-415', 'P-416', 'P-417', 'P-418', 'P-419', 'BT15-096_PR', 'DB3-124_PR'],
  'MASTERS_ZENKAI_SERIES_PACK_V1': ['BT18-009_PR', 'BT18-062_PR', 'BT19-065_PR', 'BT20-131_PR', 'BT19-109_PR', 'BT19-110_PR', 'EX21-03_PR', 'EX21-05_PR', 'EX21-28_PR', 'BT18-086_PR'],
  'MASTERS_ZENKAI_TP_V2': ['P-437', 'P-438', 'P-439', 'P-440', 'P-441', 'P-442', 'P-443', 'P-444', 'P-445', 'P-446', 'P-447', 'P-448', 'P-449', 'P-450', 'P-451', 'P-452'],
  'MASTERS_Z03_DASH_PACK': ['P-458', 'P-459', 'P-460', 'P-461', 'P-462', 'P-463', 'P-464', 'P-465', 'P-466', 'P-467', 'P-468', 'P-469', 'P-470', 'P-471', 'P-472', 'P-473', 'P-474', 'P-475'],
  'MASTERS_ZENKAI_TP_V3': ['P-479', 'P-480', 'P-481', 'P-482', 'P-483', 'P-484', 'P-485', 'P-486', 'P-487', 'P-488', 'P-489', 'P-490', 'P-491', 'P-492', 'P-493', 'P-494'],
  'MASTERS_ZENKAI_TP_V4': ['P-498', 'P-499', 'P-500', 'P-501', 'P-502', 'P-503', 'P-504', 'P-505', 'P-506', 'P-507', 'P-508', 'P-509', 'P-510', 'P-511', 'P-512', 'P-513'],
  'MASTERS_ZENKAI_TP_V5': ['P-520', 'P-521', 'P-522', 'P-523', 'P-524', 'P-525', 'P-526', 'P-527', 'P-528', 'P-529', 'P-530', 'P-531', 'P-532', 'P-533', 'P-534', 'P-535'],
  'MASTERS_ZENKAI_TP_V6': ['P-554', 'P-555', 'P-556', 'P-557', 'P-558', 'P-559', 'P-560', 'P-561', 'P-562', 'P-563', 'P-564', 'P-565', 'P-566', 'P-567', 'P-568', 'P-569'],
  'MASTERS_ZENKAI_TP_V7': ['P-572', 'P-573', 'P-574', 'P-575', 'P-576', 'P-577', 'P-578', 'P-579', 'P-580', 'P-581', 'P-582', 'P-583', 'P-584', 'P-585', 'P-586', 'P-587'],
  'MASTERS_ZENKAI_TP_V8': ['P-601', 'P-602', 'P-603', 'P-604', 'P-605', 'P-606', 'P-607', 'P-608', 'P-609', 'P-610', 'P-611', 'P-612', 'P-613', 'P-614', 'P-615', 'P-616'],
  'MASTERS_ZENKAI_TP_V9': ['P-625', 'P-626', 'P-627', 'P-628', 'P-629', 'P-630', 'P-631', 'P-632', 'P-633', 'P-634', 'P-635', 'P-636', 'P-637', 'P-638', 'P-639', 'P-640'],
  'MASTERS_ZENKAI_TP_V10': ['P-641', 'P-642', 'P-643', 'P-644', 'P-645', 'P-646', 'P-647', 'P-648', 'P-649', 'P-650', 'P-651', 'P-652', 'P-653', 'P-654', 'P-655', 'P-656'],
  'MASTERS_ZENKAI_TP_V11': ['P-665', 'P-666', 'P-667', 'P-668', 'P-669', 'P-670', 'P-671', 'P-672', 'P-673', 'P-674', 'P-675', 'P-676', 'P-677', 'P-678', 'P-679', 'P-680'],
  'MASTERS_ZENKAI_TP_V12': ['P-681', 'P-682', 'P-683', 'P-684', 'P-685', 'P-686', 'P-687', 'P-688'],
  'MASTERS_DELUXE_PACK_2025_V2': ['P-689', 'P-690', 'P-691', 'P-692', 'P-693', 'P-694'],
  'MASTERS_ULTRA_BOUT_TP_V13': ['P-697', 'P-698', 'P-699', 'P-700', 'P-701', 'P-702', 'P-703', 'P-704', 'P-705', 'P-706', 'P-707', 'P-708', 'P-709', 'P-710', 'P-711', 'P-712'],
  'MASTERS_DELUXE_PACK_2026_V1': ['P-717', 'P-718', 'P-719', 'P-720', 'P-721', 'P-722'],
  'MASTERS_DELUXE_PACK_2026_V2': ['P-757', 'P-758', 'P-759', 'P-760', 'P-761', 'P-761_PR', 'P-762', 'P-762_PR'],

  'MASTERS_ULTRA_BOUT_TP_V2': ['P-723', 'P-724', 'P-725', 'P-726', 'P-727', 'P-728', 'P-729', 'P-730', 'P-731', 'P-732', 'P-733', 'P-734', 'P-735', 'P-736', 'P-737', 'P-738'],
  'MASTERS_ULTRA_BOUT_TP_V3': ['P-739', 'P-740', 'P-741', 'P-742', 'P-743', 'P-744', 'P-745', 'P-746', 'P-747', 'P-748', 'P-749', 'P-750', 'P-751', 'P-752', 'P-753', 'P-754'],
  'MASTERS_ULTRA_BOUT_TP_V4': ['BT24-134_PR', 'BT24-134_PR02', 'BT28-054_PR', 'BT28-054_PR02', 'BT28-138_PR', 'BT28-138_PR02', 'P-658_PR02', 'P-658_PR03'],
  'MASTERS_ULTRA_BOUT_OVERDRIVE_TP_2027_V1': ['P-765', 'P-766', 'P-767', 'P-768', 'P-768_PR', 'P-769', 'P-770', 'P-771', 'P-771_PR', 'P-772', 'P-772_PR', 'P-773', 'P-774', 'P-774_PR', 'P-775', 'P-776', 'P-777', 'P-778', 'P-779', 'P-780'],
  'MASTERS_DELUXE_PACK_2024_V1': ['SEALED_DELUXE_PACK_2024_V1'],
  'MASTERS_DELUXE_PACK_2024_V2': ['SEALED_DELUXE_PACK_2024_V2'],
  'MASTERS_DELUXE_PACK_2025_V1': ['SEALED_DELUXE_PACK_2025_V1'],
  'MASTERS_CHAMPIONSHIP_2022_CEL': ['SEALED_CHAMPIONSHIP_2022_CEL'],
  'MASTERS_CHAMPIONSHIP_2022_FP': ['SEALED_CHAMPIONSHIP_2022_FP'],
  'MASTERS_CHAMPIONSHIP_2022_ZS': ['SEALED_CHAMPIONSHIP_2022_ZS'],
  'MASTERS_CHAMPIONSHIP_2023_CEL': ['SEALED_CHAMPIONSHIP_2023_CEL'],
  'MASTERS_CHAMPIONSHIP_2023_ZENKAI': ['SEALED_CHAMPIONSHIP_2023_ZENKAI'],
  'MASTERS_CHAMPIONSHIP_2024_FINALS': ['SEALED_CHAMPIONSHIP_2024_FINALS'],
  'MASTERS_CHAMPIONSHIP_2024_ZENKAI': ['SEALED_CHAMPIONSHIP_2024_ZENKAI'],
  'MASTERS_CHAMPIONSHIP_2020_PRIZES': [
    'BT5-115_ALT', 'BT6-047_ALT', 'P-223_TP',
    'P-125_CM20_W', 'BT9-122_W', 'BT10-033_W', 'BT10-096_W', 'DB3-134_W',
    'BT7-023_W', 'DB1-066_W',
    'BT9-071_CM20_TWC', 'BT9-109_CM20_RC', 'DB1-086_CM20_W',
    'P-124_CM20_W', 'P-175_CM20_W', 'TB3-005_CM20_ER',
  ],
  'MASTERS_CHAMPIONSHIP_2022_PRIZES': [
    'BT14-037_PR', 'DB3-065_PR', 'BT9-005_PR', 'EB1-43_PR',
    'BT1-111_PR', 'BT1-111_PR02',
    'BT18-003_PR', 'BT18-005_PR', 'BT18-107_PR02', 'BT18-034_PR', 'BT18-063_PR',
    'BT18-001_PR', 'BT18-030_PR', 'BT18-089_PR', 'BT16-071_PR02',
  ],
  'MASTERS_CHAMPIONSHIP_2023_PRIZES': [
    'BT14-045_PR', 'DB1-048_PR', 'P-246_PR',
    'BT9-105_PR', 'P-331_PR', 'P-394_PR02',
    'BT1-053_PR05', 'EX9-06_PR', 'P-427_PR', 'P-372_PR',
  ],
  'MASTERS_CHAMPIONSHIP_2024_PRIZES': [
    'BT11-001_PR', 'BT22-138_PR', 'BT22-137_PR',
    'BT24-055_PR02', 'BT21-079_PR',
    'BT26-060_PR02', 'BT26-032_PR02',
    'BT22-033_PR', 'BT21-111_PR', 'BT20-082_PR', 'BT18-130_PR', 'EX23-09_PR',
    'BT10-140_PR', 'BT18-069_PR02', 'BT22-135_PR', 'SD17-02_PR04', 'SD22-06_PR',
  ],
  'MASTERS_CHAMPIONSHIP_2025_PRIZES': [
    'BT19-152_PR', 'BT21-097_PR03', 'BT23-033_PR02', 'BT26-061_PR02',
    'BT25-098_PR02', 'BT27-001_PR02', 'BT27-140_PR',
  ],
  'MASTERS_CHAMPIONSHIP_2026_PRIZES': [
    'BT22-116_PR', 'BT27-139_PR', 'EX24-01_PR02',
    'BT26-049_CH26_W2_T16', 'BT28-078_CH26_GLD2',
    'BT26-031_PR02', 'BT29-149_PR', 'BT31-001_PR02', 'BT31-001_CH26_2ND', 'BT31-001_CH26_3RD',
  ],
  'MASTERS_CHAMPIONSHIP_PACS_2026_V2': CHAMPIONSHIP_PACS_2026_V2,
  'MASTERS_CHAMPIONSHIP_2026_FINALS': CHAMPIONSHIP_2026_FINALS_PACK,
  'MASTERS_CHAMPIONSHIP_2026_EM': CHAMPIONSHIP_2026_FINALS_EM_PACK,
  'MASTERS_WORLD_CHAMPIONSHIP_2026': WORLD_CHAMPIONSHIP_2026_TROPHY,
  'MASTERS_GIFT_COLLECTION_2022': ['BT10-088_GC22', 'BT14-029_PR02', 'BT15-119_SPR02'],
  'MASTERS_RELEASE_TOURNAMENT_WINNERS': [
    'BT1-010_PR', 'BT1-045_PR', 'BT1-069_PR', 'BT1-100_PR',
    'BT1-107_PR', 'BT2-022_PR', 'BT2-052_PR', 'BT2-083_PR',
    'BT3-005_PR', 'BT3-039_PR', 'BT3-075_PR', 'BT3-105_PR', 'BT3-117_PR',
    'BT2-039_PR', 'BT2-094_PR', 'BT3-015_PR', 'BT3-104_PR', 'BT4-111_PR',
  ],
  'MASTERS_FEST_CONV_FOLDER': [
    ...MASTERS_OFFICIAL_GUIDE_PROMOS_CARDS,
    'BT10-088_GC22', 'BT14-029_PR02', 'BT15-119_SPR02',
    ...MASTERS_DBSCG_FEST_22_SCR_CARDS,
    ...MASTERS_DBSCG_FEST_22_SET_CARDS,
    ...MASTERS_DBSCG_FEST_22_UNISON_CARDS,
    ...MASTERS_DBSCG_FEST_22_VAULT_CARDS,
    ...MASTERS_GENCON_2019_CARDS,
    'BT1-010_PR', 'BT1-045_PR', 'BT1-069_PR', 'BT1-100_PR',
    'BT1-107_PR', 'BT2-022_PR', 'BT2-052_PR', 'BT2-083_PR',
    'BT3-005_PR', 'BT3-039_PR', 'BT3-075_PR', 'BT3-105_PR', 'BT3-117_PR',
    'BT2-039_PR', 'BT2-094_PR', 'BT3-015_PR', 'BT3-104_PR', 'BT4-111_PR',
  ],
  'MASTERS_OFFICIAL_GUIDE_PROMOS': MASTERS_OFFICIAL_GUIDE_PROMOS_CARDS,
  'MASTERS_DBSCG_FEST_22_FOLDER': [
    ...MASTERS_DBSCG_FEST_22_SCR_CARDS,
    ...MASTERS_DBSCG_FEST_22_SET_CARDS,
    ...MASTERS_DBSCG_FEST_22_UNISON_CARDS,
    ...MASTERS_DBSCG_FEST_22_VAULT_CARDS,
  ],
  'MASTERS_DBSCG_FEST_22_SCR': MASTERS_DBSCG_FEST_22_SCR_CARDS,
  'MASTERS_DBSCG_FEST_22_SET': MASTERS_DBSCG_FEST_22_SET_CARDS,
  'MASTERS_DBSCG_FEST_22_UNISON': MASTERS_DBSCG_FEST_22_UNISON_CARDS,
  'MASTERS_DBSCG_FEST_22_VAULT': MASTERS_DBSCG_FEST_22_VAULT_CARDS,
  'MASTERS_GENCON_2019': MASTERS_GENCON_2019_CARDS,
  TS01: ['BT9-131_TS01', 'BT10-060_TS01', 'BT10-065_TS01', 'BT10-066_TS01', 'BT11-034_TS01', 'BT11-074_TS01', 'BT11-093_TS01', 'BT13-012_TS01', 'BT13-071_TS01', 'BT14-029_TS01', 'DB1-021_TS01', 'DB1-040_TS01', 'DB3-022_TS01', 'DB3-116_TS01', 'DB3-127_TS01'],
  TS02: ['BT9-133_TS02', 'BT10-041_TS02', 'BT10-068_TS02', 'BT10-088_TS02', 'BT10-105_TS02', 'BT11-032_TS02', 'BT11-052_TS02', 'BT11-053_TS02', 'BT11-066_TS02', 'DB1-002_TS02', 'DB2-133_TS02', 'DB2-159_TS02', 'DB3-126_TS02', 'EB1-07_TS02', 'EX12-02_TS02'],
  CS01: ['BT1-057_CS1', 'BT2-001_CS1', 'BT6-014_CS1', 'BT6-107_CS1', 'BT8-110_CS1', 'BT9-130_CS1', 'BT9-131_CS1', 'BT9-132_CS1', 'BT9-133_CS1', 'BT9-134_CS1', 'DB1-057_CS1', 'DB1-064_CS1', 'DB2-001_CS1', 'P-036_CS1', 'P-086_CS1', 'P-112_CS1', 'P-124_CS1', 'P-181_CS1'],
  CS02: ['BT9-090_CS2', 'BT9-091_CS2', 'BT9-096_CS2', 'BT9-099_CS2', 'BT9-107_CS2', 'BT9-115_CS2', 'BT10-075_CS2', 'BT11-030_CS2', 'BT12-013_CS2', 'DB2-039_CS2', 'DB3-003_CS2', 'P-211_CS2', 'P-219_CS2', 'P-263_CS2', 'P-276_CS2', 'P-286_CS2', 'P-331_CS2', 'TB1-052_CS2'],
  CS03: ['BT10-030_CS3', 'BT10-148_CS3', 'BT11-042_CS3', 'BT12-137_CS3', 'BT13-135_CS3', 'BT15-096_CS3', 'BT16-005_CS3', 'BT16-071_CS3', 'BT16-087_CS3', 'BT16-117_CS3', 'BT17-004_CS3', 'BT17-066_CS3', 'EB1-20_CS3', 'EX6-30_CS3', 'EX13-16_CS3', 'P-247_CS3', 'P-337_CS3', 'P-351_CS3'],
  JSP01: FUSION_JUDGE_STORE_PACK_01, JSP02: FUSION_JUDGE_STORE_PACK_02, JSP03: FUSION_JUDGE_STORE_PACK_03, JSP04: FUSION_JUDGE_STORE_PACK_04, JSP05: FUSION_JUDGE_STORE_PACK_05,
  JEP01: FUSION_JUDGE_EVENT_PACK_01, JEP02: FUSION_JUDGE_EVENT_PACK_02, JEP03: FUSION_JUDGE_EVENT_PACK_03, JEP04: FUSION_JUDGE_EVENT_PACK_04, JEP05: FUSION_JUDGE_EVENT_PACK_05,
  EP01: EVENT_PACK_01, EP02: EVENT_PACK_02, EP03: EVENT_PACK_03, EP04: EVENT_PACK_04, EP05: EVENT_PACK_05, EP06: EVENT_PACK_06, EP07: EVENT_PACK_07, EP08: EVENT_PACK_08, EP09: EVENT_PACK_09, EP10: EVENT_PACK_10, EP11: EVENT_PACK_11, EP12: EVENT_PACK_12, EP13: EVENT_PACK_13, EP14: EVENT_PACK_14, EP15: EVENT_PACK_15, EP16: EVENT_PACK_16, EP17: EVENT_PACK_17, EP18: EVENT_PACK_18, EP19: EVENT_PACK_19,
  PB_FOLDER: [...POWER_BOOSTER_01, ...POWER_BOOSTER_02, ...POWER_BOOSTER_03], PB01: POWER_BOOSTER_01, PB02: POWER_BOOSTER_02, PB03: POWER_BOOSTER_03,
  JP01: JUDGE_PACK_01, JP02: JUDGE_PACK_02, JP03: JUDGE_PACK_03, JP04_FOLDER: JUDGE_PACK_04, JP04: JUDGE_PACK_04, JP04_LVL2: JUDGE_PACK_04_L2, JP05_FOLDER: JUDGE_PACK_05, JP05: JUDGE_PACK_05, JP05_LVL2: JUDGE_PACK_05_L2, JP06: JUDGE_PACK_06, JP07: JUDGE_PACK_07, JP08: JUDGE_PACK_08, JP09: JUDGE_PACK_09, JP10: JUDGE_PACK_10, JP11: JUDGE_PACK_11, JP12: JUDGE_PACK_12, JP13: JUDGE_PACK_13, JP14: JUDGE_PACK_14, JP15: JUDGE_PACK_15, JP16: JUDGE_PACK_16, JP17: JUDGE_PACK_17, JP18: JUDGE_PACK_18, JP19: JUDGE_PACK_19,
  TP01: [...TOURNAMENT_PACK_01_NORMAL, ...TOURNAMENT_PACK_01_WINNER],
  TP02: [...TOURNAMENT_PACK_02_NORMAL, ...TOURNAMENT_PACK_02_WINNER],
  TP03: [...TOURNAMENT_PACK_03_NORMAL, ...TOURNAMENT_PACK_03_WINNER],
  TP04: [...TOURNAMENT_PACK_04_NORMAL, ...TOURNAMENT_PACK_04_WINNER],
  TP05: [...TOURNAMENT_PACK_05_NORMAL, ...TOURNAMENT_PACK_05_WINNER],
  TP06: [...TOURNAMENT_PACK_06_NORMAL, ...TOURNAMENT_PACK_06_WINNER],
  TP07: [...TOURNAMENT_PACK_07_NORMAL, ...TOURNAMENT_PACK_07_WINNER],
  TP08: [...TOURNAMENT_PACK_08_NORMAL, ...TOURNAMENT_PACK_08_WINNER],
  TP09: [...TOURNAMENT_PACK_09_NORMAL, ...TOURNAMENT_PACK_09_WINNER],
  TP10: TOURNAMENT_PACK_10_NORMAL,
  TP11: TOURNAMENT_PACK_11_NORMAL,
  TP12: TOURNAMENT_PACK_12_NORMAL,
  TP13: TOURNAMENT_PACK_13_NORMAL,
  TP01_NORMAL_VIEW: TOURNAMENT_PACK_01_NORMAL,
  TP01_WINNER_VIEW: TOURNAMENT_PACK_01_WINNER,
  TP02_NORMAL_VIEW: TOURNAMENT_PACK_02_NORMAL,
  TP02_WINNER_VIEW: TOURNAMENT_PACK_02_WINNER,
  TP03_NORMAL_VIEW: TOURNAMENT_PACK_03_NORMAL,
  TP03_WINNER_VIEW: TOURNAMENT_PACK_03_WINNER,
  TP04_NORMAL_VIEW: TOURNAMENT_PACK_04_NORMAL,
  TP04_WINNER_VIEW: TOURNAMENT_PACK_04_WINNER,
  TP05_NORMAL_VIEW: TOURNAMENT_PACK_05_NORMAL,
  TP05_WINNER_VIEW: TOURNAMENT_PACK_05_WINNER,
  TP06_NORMAL_VIEW: TOURNAMENT_PACK_06_NORMAL,
  TP06_WINNER_VIEW: TOURNAMENT_PACK_06_WINNER,
  TP07_NORMAL_VIEW: TOURNAMENT_PACK_07_NORMAL,
  TP07_WINNER_VIEW: TOURNAMENT_PACK_07_WINNER,
  TP08_NORMAL_VIEW: TOURNAMENT_PACK_08_NORMAL,
  TP08_WINNER_VIEW: TOURNAMENT_PACK_08_WINNER,
  TP09_NORMAL_VIEW: TOURNAMENT_PACK_09_NORMAL,
  TP09_WINNER_VIEW: TOURNAMENT_PACK_09_WINNER,
  TP10_NORMAL_VIEW: TOURNAMENT_PACK_10_NORMAL,
  TP11_NORMAL_VIEW: TOURNAMENT_PACK_11_NORMAL,
  TP12_NORMAL_VIEW: TOURNAMENT_PACK_12_NORMAL,
  TP13_NORMAL_VIEW: TOURNAMENT_PACK_13_NORMAL,
  UB_2024_V1: ULTIMATE_BATTLE_2024_V1,
  UB_2024_V2: ULTIMATE_BATTLE_2024_V2,
  UB_2024_V3: ULTIMATE_BATTLE_2024_V3,
  'UB25-1': ULTIMATE_BATTLE_2025_V1,
  'UB25-2': ULTIMATE_BATTLE_2025_V2,
  'UB25-4': ULTIMATE_BATTLE_2025_V4,
  'UB25-5': ULTIMATE_BATTLE_2025_V5,
  'UB26-1': ULTIMATE_BATTLE_2026_V1,
  'UB26-2': ULTIMATE_BATTLE_2026_V2,
  'UB26-3': ULTIMATE_BATTLE_2026_V3,
  'UB26-4': ULTIMATE_BATTLE_2026_V4,
  'UB27-1': ULTIMATE_BATTLE_2027_V1,
  'CH26_W1_FOLDER': [...LIMITED_PACK_26_01, ...CHAMPIONSHIP_2026_W1_TOP, 'PM-CH26-W1'],
  'CH26_W2_FOLDER': [...LIMITED_PACK_26_02, ...CHAMPIONSHIP_2026_W2_TOP, 'PM-CH26-W2'],
  LP26_W2_VIEW: LIMITED_PACK_26_02,
  'CH26_W2_TOP_VIEW': CHAMPIONSHIP_2026_W2_TOP,
  'CH26_W2_ACC_VIEW': ['PM-CH26-W2'],
  CH26_FINALS_FOLDER: [...CHAMPIONSHIP_26_FINALS_TOP, ...CHAMPIONSHIP_26_FINALS_TROPHY, 'PM-CH-FINALS26', 'PM-JUDGE-2026'],
  CH26_FINALS_TOP: CHAMPIONSHIP_26_FINALS_TOP,
  CH26_FINALS_TROPHY: CHAMPIONSHIP_26_FINALS_TROPHY,
  CH26_FINALS_ACC: ['PM-CH-FINALS26', 'PM-JUDGE-2026'],
  CH26_GFINALS_FOLDER: [...CHAMPIONSHIP_26_GFINALS_TROPHY, 'PM-CH-GF26', 'PM-CH-GF26-DIG'],
  CH26_GFINALS_TROPHY: CHAMPIONSHIP_26_GFINALS_TROPHY,
  CH26_GFINALS_ACC: ['PM-CH-GF26', 'PM-CH-GF26-DIG'],
  'CH26_GOLDEN_V2_VIEW': CHAMPIONSHIP_2026_GOLDEN_V2,
  LP26_W1_VIEW: LIMITED_PACK_26_01,
  CH26_W1_TOP_VIEW: CHAMPIONSHIP_2026_W1_TOP,
  CH26_W1_ACC_VIEW: ['PM-CH26-W1'],
  BCG_FEST_24: BCG_FEST_24,
  BCG_FEST_25: BCG_FEST_25,
  BCG_FEST_26: BCG_FEST_26,
  JEM01: JUDGE_ENERGY_MARKER_01,
  CP01: [...CHAMPIONSHIP_PACK_01_NORMAL, ...CHAMPIONSHIP_PACK_01_ALT],
  CP01_NORMAL_VIEW: CHAMPIONSHIP_PACK_01_NORMAL,
  CP01_ALT_VIEW: CHAMPIONSHIP_PACK_01_ALT,
  CP02_NORMAL_VIEW: CHAMPIONSHIP_PACK_02_NORMAL,
  CP02_ALT_VIEW: CHAMPIONSHIP_PACK_02_ALT,
  CP03_NORMAL_VIEW: CHAMPIONSHIP_PACK_03_NORMAL,
  CP03_ALT_VIEW: CHAMPIONSHIP_PACK_03_ALT,
  SP01_NORMAL_VIEW: SELECTION_PACK_01_NORMAL,
  SP01_ALT_VIEW: SELECTION_PACK_01_ALT,
  TR_FINALS_24: TROPHY_FINALS_24,
  TR_GRAND_FINALS_24: TROPHY_GRAND_FINALS_24,
  '1ST_ANNIV_FOLDER': T1ST_ANNIV_EVENT,
  '40TH_ANNIV_FOLDER': T40TH_ANNIV_EVENT,
  '40TH_ANNIV_V2': ULTIMATE_BATTLE_2025_V5,
  '40TH_ANNIV_VOL1_FOLDER': [...T40TH_ANNIV_EVENT, ...LP01_NORMAL],
  '40TH_ANNIV_VOL2_FOLDER': [...ULTIMATE_BATTLE_2025_V5, ...LP02_NORMAL],
  '40TH_ANNIV_FOLDER_MAIN': [...T40TH_ANNIV_EVENT, ...LP01_NORMAL, ...ULTIMATE_BATTLE_2025_V5, ...LP02_NORMAL],
  'LP01_FOLDER': LP01_NORMAL,
  'LP02_FOLDER': LP02_NORMAL,
  'LP01': LP01_NORMAL,
  'LP02': LP02_NORMAL,
  'PCC01': PCC01_NORMAL,
  'PCC02': PCC02_NORMAL,
  'PCC03': PCC03_NORMAL,
  'PREMIUM_COLLECTION_FOLDER': [...PCC01_NORMAL, ...PCC02_NORMAL, ...PCC03_NORMAL],
  FP_RELEASE_FB01: ['FP-008_RE_FB01'],
  FP_RELEASE_FB02: ['FP-013_W_G'],
  FP_RELEASE_FB03: ['FP-021_RE_FB03'],
  FP_RELEASE_FB04: ['FP-027_RE_FB04_W'],
  FP_RELEASE_FB05: ['FP-034_RE_FB05'],
  FP_RELEASE_FB06: ['FP-041_RE_FB06'],
  FP_RELEASE_FB07: ['FP-050_RE_FB07'],
  FP_RELEASE_FB08: ['FP-068_RE_FB08'],
  FP_RELEASE_FB09: ['FP-077_RE_FB09'],
  FP_RELEASE_FB10: ['FP-091_RE_FB10'],
  FP_RELEASE_FB11: ['FP-095', 'FP-102', 'FP-095_A'],
  FP_RELEASE_FB12: ['FP-094', 'FP-113', 'FP-113_A'],
  FP_RELEASE_ST02: ['FP-082', 'FP-083'],
  FP_RELEASE_FS13_14: ['FP-107', 'FP-114', 'FP-115', 'FP-116', 'FP-117', 'E-213'],
  RE_SB01_FOLDER: ['FP-049_RE_SB01'],
  RE_SB02_FOLDER: ['FP-062_RE_SB02'],
  FP_CELEBRATION: ['FP-006_CE_G', 'FP-007_CE_G', 'FS06-01_CE_G', 'FS07-01_CE_G'],
  FP_NY_COMIC_CON: ['FP-022_NY24'],
  FP_GENCON_2024: ['FS02-04_GC24'],
  FP_SPARKING_ZERO: ['FB01-066_A_FB02', 'FS01-15_SZ', 'FS02-16_SZ', 'E-04'],
  AS2025: ANNIVERSARY_SET_2025,
  AS2026: ANNIVERSARY_SET_2026,
  CP_W1: ['FB02-133_RE', 'FB01-015_RE'],
  CP_W2: ['FB03-064_RE', 'FS05-11_RE'],
  CH2024_W1_FOLDER: [...CHAMPIONSHIP_PACK_01_NORMAL, ...CHAMPIONSHIP_PACK_01_ALT, 'FB02-133_RE', 'FB01-015_RE'],
  CH2024_W2_FOLDER: [...CHAMPIONSHIP_PACK_02_NORMAL, ...CHAMPIONSHIP_PACK_02_ALT, 'FB03-064_RE', 'FS05-11_RE'],
  CH2024_FINALS_FOLDER: [...CHAMPIONSHIP_PACK_03_NORMAL, ...CHAMPIONSHIP_PACK_03_ALT, ...SELECTION_PACK_01_NORMAL, ...SELECTION_PACK_01_ALT, ...TROPHY_FINALS_24],
  CH25_W1_FOLDER: [...LIMITED_PACK_25_01_NORMAL, ...LIMITED_PACK_25_01_WINNER, ...CHAMPIONSHIP_25_W1_TOP, ...CHAMPIONSHIP_25_W1_SERIAL, 'SL-CH25-W1', 'PM-CH25-W1'],
  LP25_01_NORMAL: LIMITED_PACK_25_01_NORMAL,
  LP25_01_WINNER: LIMITED_PACK_25_01_WINNER,
  CP25_W1_TOP: CHAMPIONSHIP_25_W1_TOP,
  CP25_W1_SERIAL: CHAMPIONSHIP_25_W1_SERIAL,
  ACC25_W1: ['SL-CH25-W1', 'PM-CH25-W1'],
  CH25_W2_FOLDER: [...LIMITED_PACK_25_02_NORMAL, ...LIMITED_PACK_25_02_WINNER, ...CHAMPIONSHIP_25_W2_TOP, 'SL-CH25-W2', 'PM-CH25-W2'],
  LP25_02_NORMAL: LIMITED_PACK_25_02_NORMAL,
  LP25_02_WINNER: LIMITED_PACK_25_02_WINNER,
  CP25_W2_TOP: CHAMPIONSHIP_25_W2_TOP,
  ACC25_W2: ['SL-CH25-W2', 'PM-CH25-W2'],
  CH25_FINALS_FOLDER: [...CHAMPIONSHIP_25_FINALS_TOP, ...CHAMPIONSHIP_25_FINALS_TROPHY, 'PM-CH-FINALS25'],
  CH25_FINALS_TOP: CHAMPIONSHIP_25_FINALS_TOP,
  CH25_FINALS_TROPHY: CHAMPIONSHIP_25_FINALS_TROPHY,
  CH25_FINALS_ACC: ['PM-CH-FINALS25'],
  CH25_GFINALS_FOLDER: [...CHAMPIONSHIP_25_GFINALS_TROPHY, 'PM-CH-GF25'],
  CH25_GFINALS_TROPHY: CHAMPIONSHIP_25_GFINALS_TROPHY,
  CH25_GFINALS_ACC: ['PM-CH-GF25'],
  'SL-CH-W1': ['SL-CH-W1'],
  'SL-CH-W2': ['SL-CH-W2'],
  'SL-CH25-W1': ['SL-CH25-W1'],
  'SL-CH25-W2': ['SL-CH25-W2'],
  'PM-CH-W1': ['PM-CH-W1'],
  'PM-CH-W2': ['PM-CH-W2'],
  'PM-CH25-W1': ['PM-CH25-W1'],
  'PM-CH25-W2': ['PM-CH25-W2'],
  'PM-CH-FINALS24': ['PM-CH-FINALS24'],
  'PM-CH-FINALS25': ['PM-CH-FINALS25'],
  'PM-CH-GF24': ['PM-CH-GF24'],
  'PM-CH-GF25': ['PM-CH-GF25'],
  'PM-CH26-W1': ['PM-CH26-W1'],
  'PM-CH26-W2': ['PM-CH26-W2'],
  'PM-CH-FINALS26': ['PM-CH-FINALS26'],
  'PM-CH-GF26': ['PM-CH-GF26'],
  'PM-CH-GF26-DIG': ['PM-CH-GF26-DIG'],
  'PM-JUDGE-2026': ['PM-JUDGE-2026'],
  'PM01': ['PM01'],
  'PM02': ['PM02'],
  'PM03': ['PM03', 'E-173'],
  'SL04': ['SL04'],
  'SL-ILL': ['SL-ILL'],
  'SL-ILL-SP': ['SL-ILL-SP'],
  'SL01': ['SL01'],
  'SL-LTD03-BULMA': ['SL-LTD03-BULMA'],
  'SL-LTD04-GOKU': ['SL-LTD04-GOKU'],
  'SL-LTD05-BROLY': ['SL-LTD05-BROLY'],
  'SL-LTD06-VEGETA': ['SL-LTD06-VEGETA'],
  'SL03': ['SL03'],
  'SL02': ['SL02'],
  'SL-LTD02-GOKU': ['SL-LTD02-GOKU'],
  'SL-LTD02-SHENRON': ['SL-LTD02-SHENRON'],
  'CC-BARDOCK': ['CC-BARDOCK'],
  'CC-BROLY': ['CC-BROLY'],
  'CC-VEGITO': ['CC-VEGITO'],
  'CC-GOGETA': ['CC-GOGETA'],
  'ACS02': ['ACS02'],
  'ACS01': ['ACS01'],
};

const PARSED_CARDS_CACHE: Partial<Record<'masters' | 'fusion', (Card & { baseIndex?: number })[]>> = {};

const PACK_SETS: Record<string, Set<string>> = Object.fromEntries(
  Object.entries(PACK_ARRAYS).map(([k, arr]) => [k, new Set(arr)])
);

const EXTRA_SET_CARDS_SETS: Record<string, Set<string>> = Object.fromEntries(
  Object.entries(EXTRA_SET_CARDS).map(([k, arr]) => [k, new Set(arr)])
);

const ALL_EXTRA_SET_CARD_IDS = new Set<string>(Object.values(EXTRA_SET_CARDS).flat());

const ALL_EVENT_PACK_IDS = new Set<string>([
  ...EVENT_PACK_01, ...EVENT_PACK_02, ...EVENT_PACK_03, ...EVENT_PACK_04, ...EVENT_PACK_05,
  ...EVENT_PACK_06, ...EVENT_PACK_07, ...EVENT_PACK_08, ...EVENT_PACK_09, ...EVENT_PACK_10,
  ...EVENT_PACK_11, ...EVENT_PACK_12, ...EVENT_PACK_13, ...EVENT_PACK_14, ...EVENT_PACK_15,
  ...EVENT_PACK_16, ...EVENT_PACK_17, ...EVENT_PACK_18, ...EVENT_PACK_19,
]);

const ALL_JUDGE_PACK_IDS = new Set<string>([
  ...JUDGE_PACK_01, ...JUDGE_PACK_02, ...JUDGE_PACK_03, ...JUDGE_PACK_04, ...JUDGE_PACK_05,
  ...JUDGE_PACK_06, ...JUDGE_PACK_07, ...JUDGE_PACK_08, ...JUDGE_PACK_09, ...JUDGE_PACK_10,
  ...JUDGE_PACK_11, ...JUDGE_PACK_12, ...JUDGE_PACK_13, ...JUDGE_PACK_14, ...JUDGE_PACK_15,
  ...JUDGE_PACK_16, ...JUDGE_PACK_17, ...JUDGE_PACK_18, ...JUDGE_PACK_19,
]);

const SERIAL_CARD_IDS = new Set<string>([
  'BT22-138_PR', 'BT19-152_PR', 'BT27-139_PR', 'BT1-111_PR', 'BT1-111_PR02',
  'BT27-019_PR', 'BT27-039_PR', 'BT27-059_PR', 'BT27-084_PR', 'BT27-095_PR',
]);

const cardTagsCache = new WeakMap<Card, string[]>();

const getCardTags = (card: Card) => {
  const cached = cardTagsCache.get(card);
  if (cached) return cached;

  const tags: string[] = [];
  const specialCardInfo = CARD_METADATA[card.id];
  const displaySourceProduct = specialCardInfo?.sourceProduct || card.sourceProduct;
  const source = displaySourceProduct?.toLowerCase() || '';
  const id = card.id.toUpperCase();
  
  if (source.includes('event pack') || source.includes('event promo') || source.includes('release event') || id.includes('_EP') || id.includes('_RE') || ALL_EVENT_PACK_IDS.has(id)) {
    tags.push('event');
  }
      
  if (source.includes('tournament pack') || id.includes('_W') || id.includes('_TP')) tags.push('tournament');
  if (id.includes('_TP_W')) tags.push('winner');
  if (id.includes('_AS') || source.includes('anniversary') || id.includes('40TH') || source.includes('40th')) {
    tags.push('anniversary');
    tags.push('event');
  }
  if (id.includes('_CP') || source.includes('championship') || source.includes('premium alt-art')) tags.push('championship');
  
  if (source.includes('judge pack') || source.includes('judge promo') || id.includes('_JP') || ALL_JUDGE_PACK_IDS.has(id)) {
    tags.push('judge');
  }
      
  if (source.includes('giant size') || id.includes('_GS')) tags.push('giant');
  if (source.includes('ultimate battle') || id.includes('_UB_')) tags.push('ultimate-battle');
  
  if (id.includes('_SE') || source.includes('serial') || SERIAL_CARD_IDS.has(id)) tags.push('serial');

  if (id.startsWith('SL-')) tags.push('sleeve');
  if (id.startsWith('PM-')) tags.push('playmat');
  if (id.startsWith('CASE-')) tags.push('case');
  if (id.startsWith('SEP-')) tags.push('separator');

  cardTagsCache.set(card, tags);
  return tags;
};

interface CardVariation {
  id: string;
  label: Record<'es' | 'en', string>;
  isFoil: boolean;
  imageUrl?: string;
  backImageUrl?: string;
  rarity?: string;
}

const CARD_VARIATIONS: Record<string, CardVariation[]> = {};

const getCardQty = (cardId: string, inventory: InventoryItem[] | Map<string, number>): number => {
  const isMap = inventory instanceof Map;
  const variations = CARD_VARIATIONS[cardId];
  if (variations) {
    return variations.reduce((sum, v) => {
      const quantity = isMap ? inventory.get(v.id) : (inventory as InventoryItem[]).find(i => i.cardId === v.id)?.quantity;
      return sum + (quantity || 0);
    }, 0);
  }
  const quantity = isMap ? inventory.get(cardId) : (inventory as InventoryItem[]).find(i => i.cardId === cardId)?.quantity;
  return quantity || 0;
};

const getDeduplicatedStats = (
  subsetCards: Card[],
  inventory: InventoryItem[] | Map<string, number>,
  goal: 'collector' | 'player',
  externalPlayerOwnedByKey?: ReadonlyMap<string, number>
) =>
  getDeduplicatedStatsShared(
    subsetCards,
    (cardId) => getCardQty(cardId, inventory),
    goal,
    externalPlayerOwnedByKey
  );

const getTargetQuantity = (card: Card, goal: 'collector' | 'player') =>
  getTargetQuantityShared(card, goal);

// Dynamic achievement generator
const getAchievementsList = (cards: Card[], groups: ExpansionGroup[], gameType: 'masters' | 'fusion' = 'masters') => {
  const buildSetMasteryTiers = () => [
    { goal: 25, title: { es: 'Bronce (25%)', en: 'Bronze (25%)' } },
    { goal: 50, title: { es: 'Plata (50%)', en: 'Silver (50%)' } },
    { goal: 75, title: { es: 'Oro (75%)', en: 'Gold (75%)' } },
    { goal: 100, title: { es: 'Platino (100%)', en: 'Platinum (100%)' } }
  ];

  const evalSetMastery = (subsetCards: Card[], inventoryMap?: Map<string, number>) => {
    if (subsetCards.length === 0) return { earned: false, progress: 0 };
    let owned = 0;
    for (let i = 0; i < subsetCards.length; i++) {
      if ((inventoryMap?.get(subsetCards[i].id) || 0) > 0) owned++;
    }
    const pct = (owned / subsetCards.length) * 100;
    let tier: number | undefined = undefined;
    if (pct >= 100) tier = 3;
    else if (pct >= 75) tier = 2;
    else if (pct >= 50) tier = 1;
    else if (pct >= 25) tier = 0;
    return { earned: tier !== undefined, progress: pct, tier };
  };

  const evalTieredCount = (count: number, goals: number[]) => {
    let currentTier = -1;
    for (let i = 0; i < goals.length; i++) {
      if (count >= goals[i]) currentTier = i;
    }
    const nextGoal = goals[currentTier + 1] || goals[goals.length - 1];
    return {
      earned: currentTier >= 0,
      progress: Math.min((count / nextGoal) * 100, 100),
      tier: currentTier >= 0 ? currentTier : undefined
    };
  };

  if (gameType === 'fusion') {
    const fwLeaders = cards.filter(c => (c.type || '').toLowerCase().includes('leader'));
    const fwAltArts = cards.filter(c => (c.rarity || '').includes('*') || (c.rarity || '').includes('★') || c.id.includes('_p'));
    const fwSuperAlts = cards.filter(c => (c.rarity || '').includes('**') || (c.rarity || '').includes('★★'));
    const fwScrs = cards.filter(c => (c.rarity || '').toUpperCase().startsWith('SCR'));
    const fwMarkers = cards.filter(c => c.expansion === 'ENM_FW' || (c.type || '').toLowerCase().includes('marker') || c.cardNumber.startsWith('E-'));
    const fwStarters = cards.filter(c => (c.expansion || '').startsWith('FS'));
    const fwManga = cards.filter(c => c.expansion === 'SB01' || c.expansion === 'SB02');
    const fwGoku = cards.filter(c => (c.character || c.name || '').toLowerCase().includes('goku'));
    const fwVegeta = cards.filter(c => (c.character || c.name || '').toLowerCase().includes('vegeta'));
    const fwBroly = cards.filter(c => (c.character || c.name || '').toLowerCase().includes('broly'));
    const fwStoreEvents = cards.filter(c => {
      const tags = getCardTags(c);
      return tags.includes('tournament') || tags.includes('ultimate-battle') || tags.includes('event') || (c.expansion || '').includes('TP') || (c.expansion || '').includes('UB');
    });
    const fwChampionship = cards.filter(c => {
      const tags = getCardTags(c);
      return tags.includes('championship') || (c.expansion || '').toUpperCase().includes('CHAMP');
    });

    const fusionList: AchievementDef[] = [
      {
        id: 'fw_journey_begins',
        category: 'General',
        icon: 'Sparkles',
        rarity: 'bronze',
        title: { es: 'Tu camino comienza', en: 'Your journey begins' },
        description: { es: 'Consigue tu primera carta de Fusion World.', en: 'Obtain your first Fusion World card.' },
        type: 'unique',
        check: (cards, inventory, inventoryMap) => {
          const owned = cards.some(c => (inventoryMap?.get(c.id) || 0) > 0);
          return { earned: owned, progress: owned ? 100 : 0 };
        }
      },
      {
        id: 'fw_total_cards_milestone',
        category: 'General',
        icon: 'Library',
        rarity: 'silver',
        rewardTitle: { es: 'Maestro Fusion World', en: 'Fusion World Master' },
        title: { es: 'Explorador Fusion World', en: 'Fusion World Explorer' },
        description: { es: 'Consigue hitos de cartas únicas en Fusion World.', en: 'Reach unique card milestones in Fusion World.' },
        type: 'tiered',
        tiers: [
          { goal: 50, title: { es: 'Iniciación (50)', en: 'Initiation (50)' } },
          { goal: 150, title: { es: 'Coleccionista (150)', en: 'Collector (150)' } },
          { goal: 300, title: { es: 'Maestro FW (300)', en: 'FW Master (300)' } },
          { goal: 600, title: { es: 'Gran Maestro FW (600)', en: 'Grand FW Master (600)' } }
        ],
        check: (cards, inventory, inventoryMap) => {
          const count = cards.filter(c => (inventoryMap?.get(c.id) || 0) > 0).length;
          return evalTieredCount(count, [50, 150, 300, 600]);
        }
      },
      {
        id: 'fw_leaders_collector',
        category: 'General',
        icon: 'Crown',
        rarity: 'silver',
        rewardTitle: { es: 'Comandante FW', en: 'FW Commander' },
        title: { es: 'Comandante de Líderes', en: 'Leader Commander' },
        description: { es: 'Reúne Líderes únicos de Fusion World.', en: 'Collect unique Fusion World Leaders.' },
        type: 'tiered',
        tiers: [
          { goal: 5, title: { es: '5 Líderes', en: '5 Leaders' } },
          { goal: 15, title: { es: '15 Líderes', en: '15 Leaders' } },
          { goal: 30, title: { es: '30 Líderes', en: '30 Leaders' } },
          { goal: 50, title: { es: '50 Líderes', en: '50 Leaders' } }
        ],
        check: (cards, inventory, inventoryMap) => {
          const count = fwLeaders.filter(c => (inventoryMap?.get(c.id) || 0) > 0).length;
          return evalTieredCount(count, [5, 15, 30, 50]);
        }
      },
      {
        id: 'fw_alt_art_hunter',
        category: 'General',
        icon: 'Star',
        rarity: 'gold',
        rewardTitle: { es: 'Cazador de Alt-Arts', en: 'Alt-Art Hunter' },
        title: { es: 'Cazador de Alt-Arts ★', en: 'Alt-Art Hunter ★' },
        description: { es: 'Consigue variantes Alternate Art (★) en Fusion World.', en: 'Collect Alternate Art (★) cards in Fusion World.' },
        type: 'tiered',
        tiers: [
          { goal: 1, title: { es: 'Primera Alt-Art', en: 'First Alt-Art' } },
          { goal: 10, title: { es: '10 Alt-Arts', en: '10 Alt-Arts' } },
          { goal: 25, title: { es: '25 Alt-Arts', en: '25 Alt-Arts' } },
          { goal: 50, title: { es: '50 Alt-Arts', en: '50 Alt-Arts' } }
        ],
        check: (cards, inventory, inventoryMap) => {
          const count = fwAltArts.filter(c => (inventoryMap?.get(c.id) || 0) > 0).length;
          return evalTieredCount(count, [1, 10, 25, 50]);
        }
      },
      {
        id: 'fw_energy_markers_collector',
        category: 'General',
        icon: 'Zap',
        rarity: 'gold',
        rewardTitle: { es: 'Maestro de Energía', en: 'Energy Master' },
        title: { es: 'Coleccionista de Energy Markers', en: 'Energy Marker Collector' },
        description: { es: 'Reúne Energy Markers únicos para tus partidas y álbum.', en: 'Collect unique Energy Markers for play and display.' },
        type: 'tiered',
        tiers: [
          { goal: 1, title: { es: 'Primer Marker', en: 'First Marker' } },
          { goal: 10, title: { es: '10 Markers', en: '10 Markers' } },
          { goal: 25, title: { es: '25 Markers', en: '25 Markers' } },
          { goal: 50, title: { es: '50 Markers', en: '50 Markers' } }
        ],
        check: (cards, inventory, inventoryMap) => {
          const count = fwMarkers.filter(c => (inventoryMap?.get(c.id) || 0) > 0).length;
          return evalTieredCount(count, [1, 10, 25, 50]);
        }
      },
      {
        id: 'fw_five_colors_balance',
        category: 'General',
        icon: 'Flame',
        rarity: 'gold',
        rewardTitle: { es: 'Equilibrio Elemental', en: 'Elemental Balance' },
        title: { es: 'Armonía de los 5 Colores', en: 'Harmony of 5 Colors' },
        description: { es: 'Consigue al menos 15 cartas únicas de cada uno de los 5 colores (Rojo, Azul, Verde, Amarillo y Negro).', en: 'Collect at least 15 unique cards in each of the 5 colors (Red, Blue, Green, Yellow, Black).' },
        type: 'unique',
        check: (cards, inventory, inventoryMap) => {
          const cols = ['Red', 'Blue', 'Green', 'Yellow', 'Black'];
          let met = 0;
          cols.forEach(col => {
            const cnt = cards.filter(c => c.color === col && (inventoryMap?.get(c.id) || 0) > 0).length;
            if (cnt >= 15) met++;
          });
          return { earned: met === 5, progress: (met / 5) * 100 };
        }
      },
      {
        id: 'fw_starter_master',
        category: 'General',
        icon: 'Layers',
        rarity: 'silver',
        title: { es: 'Estratega de Starters', en: 'Starter Deck Tactician' },
        description: { es: 'Reúne 30 cartas únicas procedentes de Starter Decks (FS).', en: 'Collect 30 unique cards from Starter Decks (FS).' },
        type: 'unique',
        check: (cards, inventory, inventoryMap) => {
          const count = fwStarters.filter(c => (inventoryMap?.get(c.id) || 0) > 0).length;
          return { earned: count >= 30, progress: Math.min((count / 30) * 100, 100) };
        }
      },
      {
        id: 'fw_scr_collector',
        category: 'General',
        icon: 'Star',
        rarity: 'platinum',
        hidden: true,
        rewardTitle: { es: 'Buscador de Secretas', en: 'Secret Seeker' },
        hint: { es: 'Las cartas más codiciadas de cada Booster Box esconden un brillo especial...', en: 'The most coveted cards in every Booster Box hide a special shine...' },
        radarHint: { es: 'Consigue cartas de rareza SCR en Fusion World (1, 5, 10, 20).', en: 'Collect SCR rarity cards in Fusion World (1, 5, 10, 20).' },
        title: { es: 'Buscador de Secretas FW', en: 'FW Secret Seeker' },
        description: { es: 'Consigue cartas Secret Rare (SCR) en Fusion World.', en: 'Collect Secret Rare (SCR) cards in Fusion World.' },
        type: 'tiered',
        tiers: [
          { goal: 1, title: { es: 'Primera SCR', en: 'First SCR' } },
          { goal: 5, title: { es: '5 SCR', en: '5 SCR' } },
          { goal: 10, title: { es: '10 SCR', en: '10 SCR' } },
          { goal: 20, title: { es: '20 SCR', en: '20 SCR' } }
        ],
        check: (cards, inventory, inventoryMap) => {
          const count = fwScrs.filter(c => (inventoryMap?.get(c.id) || 0) > 0).length;
          return evalTieredCount(count, [1, 5, 10, 20]);
        }
      },
      {
        id: 'fw_super_alt_hunter',
        category: 'General',
        icon: 'Crown',
        rarity: 'divine',
        hidden: true,
        rewardTitle: { es: 'Ojo de los Dioses', en: 'Eye of the Gods' },
        hint: { es: 'Dos estrellas brillan por encima de todas las demás en Fusion World...', en: 'Two stars shine above all others in Fusion World...' },
        radarHint: { es: 'Consigue al menos 1 carta Super Alt-Art de doble estrella (★★ / SCR**).', en: 'Obtain at least 1 double-star Super Alt-Art card (★★ / SCR**).' },
        title: { es: 'Reliquia Doble Estrella ★★', en: 'Double Star Relic ★★' },
        description: { es: 'Consigue una carta Super Alt-Art (★★) en Fusion World.', en: 'Obtain a Super Alt-Art (★★) card in Fusion World.' },
        type: 'unique',
        check: (cards, inventory, inventoryMap) => {
          const owned = fwSuperAlts.some(c => (inventoryMap?.get(c.id) || 0) > 0);
          return { earned: owned, progress: owned ? 100 : 0 };
        }
      },
      {
        id: 'fw_manga_40th_tribute',
        category: 'General',
        icon: 'Sparkles',
        rarity: 'platinum',
        hidden: true,
        rewardTitle: { es: 'Homenaje 40 Aniversario', en: '40th Anniversary Tribute' },
        hint: { es: 'Viñetas clásicas del manga original cobran vida en sobres especiales...', en: 'Classic panels from the original manga come alive in special boosters...' },
        radarHint: { es: 'Consigue 10 cartas únicas de Manga Booster 01 (SB01) o Manga Booster 02 (SB02).', en: 'Collect 10 unique cards from Manga Booster 01 (SB01) or 02 (SB02).' },
        title: { es: 'Legado del Manga (40º Aniv.)', en: 'Manga Legacy (40th Anniv.)' },
        description: { es: 'Reúne 10 cartas únicas de los sets Manga Booster (SB01 / SB02).', en: 'Collect 10 unique cards from Manga Booster sets (SB01 / SB02).' },
        type: 'unique',
        check: (cards, inventory, inventoryMap) => {
          const count = fwManga.filter(c => (inventoryMap?.get(c.id) || 0) > 0).length;
          return { earned: count >= 10, progress: Math.min((count / 10) * 100, 100) };
        }
      },
      {
        id: 'fw_store_events_champ',
        category: 'General',
        icon: 'Trophy',
        rarity: 'gold',
        hidden: true,
        rewardTitle: { es: 'Campeón de Tienda', en: 'Store Champion' },
        hint: { es: 'Quienes compiten en su tienda local se llevan recompensas exclusivas...', en: 'Those who battle at their local game store earn exclusive rewards...' },
        radarHint: { es: 'Consigue 5 cartas de Store Events (Tournament Packs o Ultimate Battle).', en: 'Collect 5 Store Events cards (Tournament Packs or Ultimate Battle).' },
        title: { es: 'Veterano de Store Events', en: 'Store Events Veteran' },
        description: { es: 'Consigue 5 cartas únicas de Store Events, Tournament Packs o Ultimate Battle.', en: 'Collect 5 unique cards from Store Events, Tournament Packs, or Ultimate Battle.' },
        type: 'unique',
        check: (cards, inventory, inventoryMap) => {
          const count = fwStoreEvents.filter(c => (inventoryMap?.get(c.id) || 0) > 0).length;
          return { earned: count >= 5, progress: Math.min((count / 5) * 100, 100) };
        }
      },
      {
        id: 'fw_championship_prestige',
        category: 'General',
        icon: 'Crown',
        rarity: 'divine',
        hidden: true,
        rewardTitle: { es: 'Aspirante al Mundial', en: 'World Contender' },
        hint: { es: 'Solo los guerreros del circuito oficial Championship tocan estas cartas...', en: 'Only warriors of the official Championship circuit hold these cards...' },
        radarHint: { es: 'Consigue al menos 1 carta de la categoría Championship.', en: 'Obtain at least 1 card from the Championship category.' },
        title: { es: 'Prestigio Championship', en: 'Championship Prestige' },
        description: { es: 'Consigue al menos 1 carta oficial del circuito Championship.', en: 'Obtain at least 1 official Championship circuit card.' },
        type: 'unique',
        check: (cards, inventory, inventoryMap) => {
          const owned = fwChampionship.some(c => (inventoryMap?.get(c.id) || 0) > 0);
          return { earned: owned, progress: owned ? 100 : 0 };
        }
      },
      {
        id: 'fw_goku_fan',
        category: 'General',
        icon: 'Flame',
        rarity: 'silver',
        hidden: true,
        rewardTitle: { es: 'Discípulo de Goku', en: 'Goku Disciple' },
        hint: { es: 'El Saiyan criado en la Tierra protagoniza tu colección...', en: 'The Saiyan raised on Earth stars in your binder...' },
        radarHint: { es: 'Consigue 25 cartas únicas de Son Goku en Fusion World.', en: 'Collect 25 unique Son Goku cards in Fusion World.' },
        title: { es: 'Espíritu de Son Goku', en: 'Spirit of Son Goku' },
        description: { es: 'Reúne 25 cartas únicas de Son Goku en Fusion World.', en: 'Collect 25 unique Son Goku cards in Fusion World.' },
        type: 'unique',
        check: (cards, inventory, inventoryMap) => {
          const count = fwGoku.filter(c => (inventoryMap?.get(c.id) || 0) > 0).length;
          return { earned: count >= 25, progress: Math.min((count / 25) * 100, 100) };
        }
      },
      {
        id: 'fw_vegeta_fan',
        category: 'General',
        icon: 'Zap',
        rarity: 'silver',
        hidden: true,
        rewardTitle: { es: 'Orgullo Saiyan', en: 'Saiyan Pride' },
        hint: { es: 'El orgullo del Príncipe de los Saiyans exige tributo en tus álbumes...', en: 'The pride of the Prince of Saiyans demands tribute in your albums...' },
        radarHint: { es: 'Consigue 20 cartas únicas de Vegeta en Fusion World.', en: 'Collect 20 unique Vegeta cards in Fusion World.' },
        title: { es: 'Príncipe de los Saiyans', en: 'Prince of All Saiyans' },
        description: { es: 'Reúne 20 cartas únicas de Vegeta en Fusion World.', en: 'Collect 20 unique Vegeta cards in Fusion World.' },
        type: 'unique',
        check: (cards, inventory, inventoryMap) => {
          const count = fwVegeta.filter(c => (inventoryMap?.get(c.id) || 0) > 0).length;
          return { earned: count >= 20, progress: Math.min((count / 20) * 100, 100) };
        }
      },
      {
        id: 'fw_broly_fan',
        category: 'General',
        icon: 'Flame',
        rarity: 'gold',
        hidden: true,
        rewardTitle: { es: 'Furia Legendaria', en: 'Legendary Fury' },
        hint: { es: 'Un poder verde descontrolado ruge entre tus cartas...', en: 'An unstoppable green power roars among your cards...' },
        radarHint: { es: 'Consigue 8 cartas únicas de Broly en Fusion World.', en: 'Collect 8 unique Broly cards in Fusion World.' },
        title: { es: 'Poder Descontrolado', en: 'Unleashed Power' },
        description: { es: 'Reúne 8 cartas únicas de Broly en Fusion World.', en: 'Collect 8 unique Broly cards in Fusion World.' },
        type: 'unique',
        check: (cards, inventory, inventoryMap) => {
          const count = fwBroly.filter(c => (inventoryMap?.get(c.id) || 0) > 0).length;
          return { earned: count >= 8, progress: Math.min((count / 8) * 100, 100) };
        }
      }
    ];

    // 1 clean Evolving Set Mastery medal per Fusion World set (Bronze 25% -> Silver 50% -> Gold 75% -> Platinum 100%)
    const seenFwSets = new Set<string>();
    const addFwSetMedals = (items: any[], groupCat: string) => {
      items.forEach(set => {
        if (set.locked) return;
        if (set.subItems && set.subItems.length > 0) {
          addFwSetMedals(set.subItems, groupCat);
          return;
        }
        if (!set.id || seenFwSets.has(set.id)) return;
        const setCards = cards.filter(c => c.expansion === set.id || (PACK_ARRAYS[set.id] && PACK_ARRAYS[set.id].includes(c.id)));
        if (setCards.length === 0) return;
        seenFwSets.add(set.id);

        fusionList.push({
          id: `fw_set_completion_${set.id}`,
          category: groupCat,
          subCategory: set.label,
          setId: set.id,
          icon: SET_BG[set.id] || 'Package',
          rarity: 'bronze',
          title: { es: `Maestría: ${set.id}`, en: `Mastery: ${set.id}` },
          description: { es: `Evoluciona tu medalla de ${set.label} alcanzando 25%, 50%, 75% y 100%.`, en: `Evolve your ${set.label} medal by reaching 25%, 50%, 75%, and 100%.` },
          type: 'tiered',
          tiers: buildSetMasteryTiers(),
          check: (cards, inventory, inventoryMap) => evalSetMastery(setCards, inventoryMap)
        });
      });
    };

    groups.forEach(group => {
      if (group.category === 'Sellado') return;
      if (group.items) addFwSetMedals(group.items, group.category);
    });

    return fusionList;
  }

  // ================= MASTERS ACHIEVEMENTS =================
  const serranoCardGroups: Record<string, string[]> = {};
  cards.forEach(c => {
    const base = c.cardNumber.split('_')[0];
    if (!serranoCardGroups[base]) serranoCardGroups[base] = [];
    serranoCardGroups[base].push(c.id);
  });
  const serranoTargetBases = Object.keys(serranoCardGroups).filter(base => serranoCardGroups[base].length >= 5);

  const globalLeaderCards = cards.filter(c => c.type.toLowerCase().includes('leader'));
  const globalScrCards = cards.filter(c => c.rarity === 'SCR');
  const globalGdrCards = cards.filter(c => c.rarity === 'GDR' || c.rarity === 'AGDR');
  const globalBattleCards = cards.filter(c => c.type.toLowerCase().includes('battle'));
  const globalDbrCards = cards.filter(c => c.rarity === 'DBR');
  const globalFpCards = cards.filter(c => c.expansion === 'FP');

  const list: AchievementDef[] = [
    {
      id: 'total_cards_milestone',
      category: 'General',
      icon: 'Library',
      rarity: 'silver',
      rewardTitle: { es: 'Gran Maestro Coleccionista', en: 'Grand Master Collector' },
      title: { es: 'Hitos de Colección', en: 'Collection Milestones' },
      description: { es: 'Añade cartas únicas a tu colección de Masters.', en: 'Add unique cards to your Masters collection.' },
      type: 'tiered',
      tiers: [
        { goal: 100, title: { es: 'Primeras 100', en: 'First 100' } },
        { goal: 250, title: { es: 'Estable (250)', en: 'Steady (250)' } },
        { goal: 500, title: { es: 'Veterano (500)', en: 'Veteran (500)' } },
        { goal: 1000, title: { es: 'Gran Maestro (1000)', en: 'Grand Master (1000)' } }
      ],
      check: (cards, inventory, inventoryMap) => {
        const count = inventoryMap ? inventoryMap.size : 0;
        return evalTieredCount(count, [100, 250, 500, 1000]);
      }
    },
    {
      id: 'leader_milestone',
      category: 'General',
      icon: 'Crown',
      rarity: 'silver',
      rewardTitle: { es: 'Comandante de Líderes', en: 'Leader Commander' },
      title: { es: 'Comandante de Líderes', en: 'Leader Commander' },
      description: { es: 'Consigue líderes únicos de todos los sets.', en: 'Collect unique leaders from all sets.' },
      type: 'tiered',
      tiers: [
        { goal: 10, title: { es: '10 Líderes', en: '10 Leaders' } },
        { goal: 25, title: { es: '25 Líderes', en: '25 Leaders' } },
        { goal: 50, title: { es: '50 Líderes', en: '50 Leaders' } },
        { goal: 100, title: { es: '100 Líderes', en: '100 Leaders' } }
      ],
      check: (cards, inventory, inventoryMap) => {
        const count = globalLeaderCards.filter(c => (inventoryMap?.get(c.id) || 0) > 0).length;
        return evalTieredCount(count, [10, 25, 50, 100]);
      }
    },
    {
      id: 'battle_specialist',
      category: 'General',
      icon: 'Flame',
      rarity: 'bronze',
      title: { es: 'Especialista de Combate', en: 'Battle Specialist' },
      description: { es: 'Consigue 5 cartas únicas de tipo Battle.', en: 'Collect 5 unique Battle type cards.' },
      type: 'unique',
      check: (cards, inventory, inventoryMap) => {
        const uniqueCount = globalBattleCards.filter(c => (inventoryMap?.get(c.id) || 0) > 0).length;
        return { earned: uniqueCount >= 5, progress: Math.min((uniqueCount / 5) * 100, 100) };
      }
    },
    {
      id: 'promo_count_100',
      category: 'Promos',
      icon: 'Layers',
      rarity: 'gold',
      rewardTitle: { es: 'Archivista Promo', en: 'Promo Archivist' },
      title: { es: 'Coleccionista de Promos', en: 'Promo Collector' },
      description: { es: 'Reúne cartas promocionales únicas de la serie P.', en: 'Collect unique promotional cards from the P series.' },
      type: 'tiered',
      tiers: [
        { goal: 50, title: { es: '50 Promos', en: '50 Promos' } },
        { goal: 150, title: { es: '150 Promos', en: '150 Promos' } },
        { goal: 300, title: { es: '300 Promos', en: '300 Promos' } },
        { goal: 500, title: { es: '500 Promos', en: '500 Promos' } }
      ],
      check: (cards, inventory, inventoryMap) => {
        const count = globalFpCards.filter(c => (inventoryMap?.get(c.id) || 0) > 0).length;
        return evalTieredCount(count, [50, 150, 300, 500]);
      }
    },
    {
      id: 'scr_milestone',
      category: 'General',
      icon: 'Star',
      rarity: 'platinum',
      hidden: true,
      rewardTitle: { es: 'Buscador de Secretas', en: 'Secret Seeker' },
      hint: { es: 'Solo las cartas de rareza secreta despiertan esta medalla...', en: 'Only Secret Rare cards awaken this medal...' },
      radarHint: { es: 'Consigue cartas SCR (1, 5, 10, 25, 50).', en: 'Collect SCR cards (1, 5, 10, 25, 50).' },
      title: { es: 'Buscador de Secretas', en: 'Secret Seeker' },
      description: { es: 'Colecciona las cartas más raras del juego (SCR).', en: 'Collect the rarest Secret Rare (SCR) cards in the game.' },
      type: 'tiered',
      tiers: [
        { goal: 1, title: { es: 'Primera SCR', en: 'First SCR' } },
        { goal: 5, title: { es: 'Elite SCR (5)', en: 'Elite SCR (5)' } },
        { goal: 10, title: { es: 'Maestro SCR (10)', en: 'SCR Master (10)' } },
        { goal: 25, title: { es: 'Coleccionista (25)', en: 'Collector (25)' } },
        { goal: 50, title: { es: 'Omnipotente (50)', en: 'Omnipotent (50)' } }
      ],
      check: (cards, inventory, inventoryMap) => {
        const count = globalScrCards.filter(c => (inventoryMap?.get(c.id) || 0) > 0).length;
        return evalTieredCount(count, [1, 5, 10, 25, 50]);
      }
    },
    {
      id: 'gdr_milestone',
      category: 'General',
      icon: 'Zap',
      rarity: 'divine',
      hidden: true,
      rewardTitle: { es: 'Cazador de Dioses', en: 'God Rare Hunter' },
      hint: { es: 'Existe una rareza divina por encima incluso de las Secret Rares...', en: 'A divine rarity exists even above Secret Rares...' },
      radarHint: { es: 'Consigue cartas GDR o AGDR (1, 5, 10, 25, 50).', en: 'Collect GDR or AGDR cards (1, 5, 10, 25, 50).' },
      title: { es: 'Cazador de God Rares', en: 'God Rare Hunter' },
      description: { es: 'Consigue la rareza máxima: God Rare (GDR / AGDR).', en: 'Collect the ultimate rarity: God Rare (GDR / AGDR).' },
      type: 'tiered',
      tiers: [
        { goal: 1, title: { es: 'Primera GDR', en: 'First GDR' } },
        { goal: 5, title: { es: 'Iluminado (5)', en: 'Enlightened (5)' } },
        { goal: 10, title: { es: 'Avatar Divino (10)', en: 'Divine Avatar (10)' } },
        { goal: 25, title: { es: 'Poder Infinito (25)', en: 'Infinite Power (25)' } },
        { goal: 50, title: { es: 'Creador (50)', en: 'Creator (50)' } }
      ],
      check: (cards, inventory, inventoryMap) => {
        const count = globalGdrCards.filter(c => (inventoryMap?.get(c.id) || 0) > 0).length;
        return evalTieredCount(count, [1, 5, 10, 25, 50]);
      }
    },
    {
      id: 'ultimate_god_hunter',
      category: 'General',
      icon: 'Crown',
      rarity: 'divine',
      hidden: true,
      rewardTitle: { es: 'Elegido de los Dioses', en: 'Chosen of the Gods' },
      hint: { es: 'La hazaña definitiva: poseer absolutamente todas las reliquias divinas.', en: 'The ultimate feat: owning every single divine relic in existence.' },
      radarHint: { es: 'Reúne TODAS las cartas GDR y AGDR del catálogo de Masters.', en: 'Collect ALL GDR and AGDR cards in the Masters catalog.' },
      title: { es: 'Elegido de los Dioses', en: 'Chosen of the Gods' },
      description: { es: 'Consigue TODAS las God Rares de la base de datos.', en: 'Collect ALL God Rares in the database.' },
      type: 'unique',
      check: (cards, inventory, inventoryMap) => {
        if (globalGdrCards.length === 0) return { earned: false, progress: 0 };
        const owned = globalGdrCards.filter(c => (inventoryMap?.get(c.id) || 0) > 0);
        return { earned: owned.length === globalGdrCards.length, progress: (owned.length / globalGdrCards.length) * 100 };
      }
    },
    {
      id: 'puzzle_hunt_treasure',
      category: 'General',
      icon: 'https://www.dbs-cardgame.com/images/cardlist/cardimg/P-005.png',
      rarity: 'platinum',
      hidden: true,
      rewardTitle: { es: 'Cazatesoros 2017', en: '2017 Treasure Hunter' },
      hint: { es: 'Un joven guerrero con espada apareció en la Anime Expo de 2017...', en: 'A young sword-wielding warrior appeared at Anime Expo 2017...' },
      radarHint: { es: 'Consigue la carta promocional P-005_PR (Trunks).', en: 'Obtain promo card P-005_PR (Trunks).' },
      requiredCardIds: ['P-005_PR'],
      title: { es: 'Búsqueda del tesoro', en: 'Treasure Hunt' },
      description: { es: 'Has encontrado la carta secreta de la Anime Expo 2017: Trunks P-005.', en: 'You have found the secret card from Anime Expo 2017: Trunks P-005.' },
      type: 'unique',
      check: (cards, inventory, inventoryMap) => {
        const isOwned = (inventoryMap?.get('P-005_PR') || 0) > 0;
        return { earned: isOwned, progress: isOwned ? 100 : 0 };
      }
    },
    {
      id: 'lone_wolf_desert',
      category: 'General',
      icon: '/assets/achievements/yamcha.jpg',
      rarity: 'gold',
      hidden: true,
      rewardTitle: { es: 'Lobo Solitario', en: 'Lone Wolf' },
      hint: { es: 'Un bandido del desierto protagonizó dos líderes en los primeros diez sets...', en: 'A desert bandit starred as a Leader twice within the first ten sets...' },
      radarHint: { es: 'Consigue los líderes Yamcha BT5-001 y BT10-001.', en: 'Collect Yamcha leaders BT5-001 and BT10-001.' },
      requiredCardIds: ['BT5-001', 'BT10-001'],
      title: { es: 'El Lobo Solitario del Desierto', en: 'Lone Wolf of the Desert' },
      description: { es: 'Consigue los dos líderes Yamcha de BT5 y BT10.', en: 'Collect both Yamcha leaders from BT5 and BT10.' },
      type: 'unique',
      check: (cards, inventory, inventoryMap) => {
        const yamchaIds = ['BT5-001', 'BT10-001'];
        const owned = yamchaIds.filter(id => (inventoryMap?.get(id) || 0) > 0);
        return { earned: owned.length === yamchaIds.length, progress: (owned.length / yamchaIds.length) * 100 };
      }
    },
    {
      id: 'turtle_school_master',
      category: 'General',
      icon: '/assets/achievements/masterroshi.jpg',
      rarity: 'gold',
      hidden: true,
      rewardTitle: { es: 'Maestro Tortuga', en: 'Turtle Master' },
      hint: { es: 'El maestro de Kame House lidera la batalla en BT18...', en: 'The master of Kame House leads the fight in BT18...' },
      radarHint: { es: 'Consigue el líder Master Roshi BT18-059.', en: 'Collect Master Roshi leader BT18-059.' },
      requiredCardIds: ['BT18-059'],
      title: { es: 'Turtle School', en: 'Turtle School' },
      description: { es: 'Consigue el líder Master Roshi de BT18.', en: 'Collect the Master Roshi leader from BT18.' },
      type: 'unique',
      check: (cards, inventory, inventoryMap) => {
        const isOwned = (inventoryMap?.get('BT18-059') || 0) > 0;
        return { earned: isOwned, progress: isOwned ? 100 : 0 };
      }
    },
    {
      id: 'dragon_ball_history',
      category: 'General',
      icon: '/assets/achievements/oolong.jpg',
      rarity: 'platinum',
      hidden: true,
      rewardTitle: { es: 'Historiador Z', en: 'Z Historian' },
      hint: { es: 'Siete cartas narran la historia clásica de Dragon Ball bajo una rareza única...', en: 'Seven cards retell the classic Dragon Ball story under a unique rarity...' },
      radarHint: { es: 'Consigue las 7 cartas de rareza DBR (History of Dragon Ball).', en: 'Collect all 7 DBR rarity cards.' },
      requiredCardIds: globalDbrCards.map(c => c.id),
      title: { es: 'Historia de Dragon Ball', en: 'Dragon Ball History' },
      description: { es: 'Consigue las 7 cartas de rareza DBR (History of Dragon Ball).', en: 'Collect the 7 DBR rarity cards (History of Dragon Ball).' },
      type: 'unique',
      check: (cards, inventory, inventoryMap) => {
        const dbrIds = globalDbrCards.map(c => c.id);
        if (dbrIds.length === 0) return { earned: false, progress: 0 };
        const owned = dbrIds.filter(id => (inventoryMap?.get(id) || 0) > 0);
        return { earned: owned.length >= dbrIds.length, progress: Math.min((owned.length / dbrIds.length) * 100, 100) };
      }
    },
    {
      id: 'kefla_fanatic',
      category: 'General',
      icon: '/assets/achievements/kefla.jpg',
      rarity: 'gold',
      hidden: true,
      rewardTitle: { es: 'Fusión del Universo 6', en: 'Universe 6 Fusion' },
      hint: { es: 'La fusión más explosiva del Universo 6 cuenta con 4 cartas Líder...', en: 'Universe 6’s most explosive fusion has 4 Leader cards...' },
      radarHint: { es: 'Consigue los 4 líderes de Kefla: P-184, EX3-01, BT7-075 y BT23-100.', en: 'Collect the 4 Kefla leaders: P-184, EX3-01, BT7-075, and BT23-100.' },
      requiredCardIds: ['P-184', 'EX3-01', 'BT7-075', 'BT23-100'],
      title: { es: 'Keflaaaaaa', en: 'Keflaaaaaa' },
      description: { es: 'Consigue los 4 líderes de Kefla: P-184, EX3-01, BT7-075 y BT23-100.', en: 'Collect the 4 Kefla leaders: P-184, EX3-01, BT7-075 and BT23-100.' },
      type: 'unique',
      check: (cards, inventory, inventoryMap) => {
        const keflaIds = ['P-184', 'EX3-01', 'BT7-075', 'BT23-100'];
        const owned = keflaIds.filter(id => (inventoryMap?.get(id) || 0) > 0);
        return { earned: owned.length === keflaIds.length, progress: (owned.length / keflaIds.length) * 100 };
      }
    },
    {
      id: 'how_it_started',
      category: 'General',
      icon: '/assets/achievements/gokubulma.jpg',
      rarity: 'gold',
      hidden: true,
      rewardTitle: { es: 'Comienzo del Viaje', en: 'Start of a Journey' },
      hint: { es: 'Una chica en moto y un niño con cola iniciaron la mayor aventura en BT27...', en: 'A girl on a motorbike and a boy with a tail started the grandest journey in BT27...' },
      radarHint: { es: 'Consigue Goku & Bulma (BT27-044 o SLR) y Start of a Journey (BT27-060).', en: 'Collect Goku & Bulma (BT27-044 or SLR) and Start of a Journey (BT27-060).' },
      requiredCardIds: ['BT27-044', 'BT27-060'],
      title: { es: 'Así empezó todo', en: 'How it all started' },
      description: { es: 'Consigue el líder Goku & Bulma (BT27-044 o SLR) y la carta Extra "Start of a Journey" (BT27-060).', en: 'Collect the Goku & Bulma leader (BT27-044 or SLR) and the Extra card "Start of a Journey" (BT27-060).' },
      type: 'unique',
      check: (cards, inventory, inventoryMap) => {
        const hasLeader = (inventoryMap?.get('BT27-044') || 0) > 0 || (inventoryMap?.get('BT27-044_SLR') || 0) > 0;
        const hasExtra = (inventoryMap?.get('BT27-060') || 0) > 0;
        const count = (hasLeader ? 1 : 0) + (hasExtra ? 1 : 0);
        return { earned: hasLeader && hasExtra, progress: (count / 2) * 100 };
      }
    },
    {
      id: 'started_with_you',
      category: 'General',
      icon: '/assets/achievements/comingsoon.png',
      rarity: 'platinum',
      hidden: true,
      rewardTitle: { es: 'Pionero de 2017', en: '2017 Pioneer' },
      hint: { es: 'La primera carta jamás creada en toda la historia del juego...', en: 'The very first card ever created in the entire history of the game...' },
      radarHint: { es: 'Consigue el líder Son Goku Promo BT1-030_PR.', en: 'Collect promo Son Goku leader BT1-030_PR.' },
      requiredCardIds: ['BT1-030_PR'],
      title: { es: 'Contigo empezó todo', en: 'It all started with you' },
      description: { es: 'Consigue la primera carta que existió del juego: el líder Son Goku Promo (BT1-030_PR).', en: 'Collect the first card that ever existed: the promo Son Goku leader (BT1-030_PR).' },
      type: 'unique',
      check: (cards, inventory, inventoryMap) => {
        const isOwned = (inventoryMap?.get('BT1-030_PR') || 0) > 0;
        return { earned: isOwned, progress: isOwned ? 100 : 0 };
      }
    },
    {
      id: 'kruskalf_fan',
      category: 'General',
      icon: '/assets/achievements/kruskalf.jpg',
      rarity: 'gold',
      hidden: true,
      hint: { es: 'Un guiño legendario de la comunidad: acumular 10 copias de cierta carta de EX4...', en: 'A legendary community easter egg: hoarding 10 copies of a certain EX4 card...' },
      radarHint: { es: 'Añade 10 o más copias de EX4-03.', en: 'Add 10 or more copies of EX4-03.' },
      requiredCardIds: ['EX4-03'],
      title: { es: 'Kruskalf', en: 'Kruskalf' },
      description: { es: 'Añade 10 o más unidades de la carta EX4-03.', en: 'Add 10 or more units of the card EX4-03.' },
      type: 'unique',
      check: (cards, inventory, inventoryMap) => {
        const quantity = (inventoryMap?.get('EX4-03') || 0) + (inventoryMap?.get('EX4-003') || 0) + (inventoryMap?.get('EX04-03') || 0);
        return { earned: quantity >= 10, progress: Math.min((quantity / 10) * 100, 100) };
      }
    },
    {
      id: 'nuclear_clown',
      category: 'General',
      icon: '/assets/achievements/belmod.jpg',
      rarity: 'gold',
      hidden: true,
      hint: { es: 'Un Dios de la Destrucción con sonrisa inquietante trama algo en BT28 y EX6...', en: 'A grinning God of Destruction plots something across BT28 and EX6...' },
      radarHint: { es: 'Consigue BT28-106_SLR, BT28-150 y EX6-35.', en: 'Collect BT28-106_SLR, BT28-150, and EX6-35.' },
      requiredCardIds: ['BT28-106_SLR', 'BT28-150', 'EX6-35'],
      title: { es: 'Payasada Nuclear', en: 'Nuclear Clown Business' },
      description: { es: 'Consigue las cartas BT28-106_SLR, BT28-150 y EX6-35.', en: 'Collect cards BT28-106_SLR, BT28-150 and EX6-35.' },
      type: 'unique',
      check: (cards, inventory, inventoryMap) => {
        const reqIds = ['BT28-106_SLR', 'BT28-150', 'EX6-35'];
        const owned = reqIds.filter(id => (inventoryMap?.get(id) || 0) > 0);
        return { earned: owned.length === reqIds.length, progress: (owned.length / reqIds.length) * 100 };
      }
    },
    {
      id: 'tarraco_one',
      category: 'General',
      icon: '/assets/achievements/tarraco.jpg',
      rarity: 'platinum',
      hidden: true,
      rewardTitle: { es: 'The Tarraco One', en: 'The Tarraco One' },
      hint: { es: 'Cuatro líderes icónicos (tres SLR y un Starter) forjan esta leyenda de la comunidad...', en: 'Four iconic leaders (three SLRs and a Starter) forge this community legend...' },
      radarHint: { es: 'Consigue BT27-001_SLR, BT24-001_SLR, SD17-01 y BT30-001_SLR.', en: 'Collect BT27-001_SLR, BT24-001_SLR, SD17-01, and BT30-001_SLR.' },
      requiredCardIds: ['BT27-001_SLR', 'BT24-001_SLR', 'SD17-01', 'BT30-001_SLR'],
      title: { es: 'The Tarraco One', en: 'The Tarraco One' },
      description: { es: 'Consigue las cartas BT27-001_SLR, BT24-001_SLR, SD17-01 y BT30-001_SLR.', en: 'Collect cards BT27-001_SLR, BT24-001_SLR, SD17-01 and BT30-001_SLR.' },
      type: 'unique',
      check: (cards, inventory, inventoryMap) => {
        const reqIds = ['BT27-001_SLR', 'BT24-001_SLR', 'SD17-01', 'ST17-01', 'BT30-001_SLR'];
        const owned = reqIds.filter(id => (inventoryMap?.get(id) || 0) > 0);
        const uniqueMatches = new Set(owned.map(id => id.replace('SD', 'ST'))).size;
        return { earned: uniqueMatches >= 4, progress: (uniqueMatches / 4) * 100 };
      }
    },
    {
      id: 'serrano_style',
      category: 'General',
      icon: '/serranos.jpg',
      rarity: 'gold',
      hidden: true,
      rewardTitle: { es: 'Serrano Style', en: 'Serrano Style' },
      hint: { es: 'Un auténtico fan reúne un playset completo de una carta con múltiples artes alternativos...', en: 'A true collector completes a playset of a card with many alternate printings...' },
      radarHint: { es: 'Reúne 4 copias combinadas de cualquier carta que tenga 5 o más versiones en el catálogo.', en: 'Collect 4 combined copies of any card that has 5+ versions in the catalog.' },
      title: { es: 'Serrano Style', en: 'Serrano Style' },
      description: { es: 'Consigue un playset (4 copias) de una carta que tenga al menos 4 versiones alternativas además de la original.', en: 'Collect a playset (4 copies) of a card that has at least 4 alternative versions besides the original.' },
      type: 'unique',
      check: (cards, inventory, inventoryMap) => {
        if (serranoTargetBases.length === 0) return { earned: false, progress: 0 };
        let maxProgress = 0;
        let earned = false;
        serranoTargetBases.forEach(base => {
          const ids = serranoCardGroups[base];
          const totalOwned = ids.reduce((sum, id) => sum + (inventoryMap?.get(id) || 0), 0);
          const progress = Math.min((totalOwned / 4) * 100, 100);
          if (progress > maxProgress) maxProgress = progress;
          if (totalOwned >= 4) earned = true;
        });
        return { earned, progress: maxProgress };
      }
    },
    {
      id: 'picolansa_campero',
      category: 'General',
      icon: '/Chilled.jpg',
      rarity: 'gold',
      hidden: true,
      hint: { es: 'El clan de Chilled se atrinchera con playsets completos en BT13...', en: 'Chilled’s squad camps with full playsets inside BT13...' },
      radarHint: { es: 'Consigue 4 copias de BT13-085, BT13-086, BT13-087 y BT13-088.', en: 'Collect 4 copies each of BT13-085, BT13-086, BT13-087, and BT13-088.' },
      requiredCardIds: ['BT13-085', 'BT13-086', 'BT13-087', 'BT13-088'],
      title: { es: 'Picolansa el campero', en: 'Picolansa the Camper' },
      description: { es: 'Completa el playset (4 copias) de BT13-088, BT13-085, BT13-087 y BT13-086.', en: 'Complete the playset (4 copies) of BT13-088, BT13-085, BT13-087 and BT13-086.' },
      type: 'unique',
      check: (cards, inventory, inventoryMap) => {
        const reqIds = ['BT13-088', 'BT13-085', 'BT13-087', 'BT13-086'];
        const completedCount = reqIds.filter(id => (inventoryMap?.get(id) || 0) >= 4).length;
        return { earned: completedCount === reqIds.length, progress: (completedCount / reqIds.length) * 100 };
      }
    }
  ];

  // 1 clean Evolving Set Mastery medal per Masters set (preserves base ID for backward compatibility)
  const seenIds = new Set<string>(list.map(a => a.id));
  groups.forEach(group => {
    if (!['Booster Box', 'Themed Booster', 'Evolution Booster', 'Draft Box', 'Starter Deck', 'Expert Deck', 'Expansion Set', 'Coleccionismo'].includes(group.category)) return;
    group.items.forEach(set => {
      if (set.locked) return;
      const baseAchId = `${set.id.toLowerCase()}_complete_base`;
      if (seenIds.has(baseAchId)) return;

      const isVirtual = isVirtualSet(set.id);
      const sCardsBase = cards.filter(c => {
        const tags = getCardTags(c);
        let inSet = false;
        if (set.id === 'COL02') inSet = tags.includes('giant') || (PACK_ARRAYS['COL02'] && PACK_ARRAYS['COL02'].includes(c.id));
        else if (set.id === 'COL08') inSet = tags.includes('serial');
        else if (set.id === 'COL05') inSet = tags.includes('event');
        else if (set.id === 'COL06') inSet = tags.includes('tournament');
        else if (set.id === 'COL07') inSet = tags.includes('judge');
        else if (PACK_ARRAYS[set.id]) inSet = PACK_ARRAYS[set.id].includes(c.id);
        else if (c.expansion === set.id) inSet = true;
        else if (typeof EXTRA_SET_CARDS !== 'undefined' && EXTRA_SET_CARDS[set.id] && EXTRA_SET_CARDS[set.id].includes(c.id)) inSet = true;
        if (!inSet) return false;
        return isVirtual || !c.id.match(/_PR\d*$/) || c.rarity === 'SPR' || c.rarity === 'GDR' || c.rarity === 'AGDR';
      });

      if (sCardsBase.length === 0) return;
      seenIds.add(baseAchId);

      list.push({
        id: baseAchId,
        category: group.category,
        subCategory: set.label,
        setId: set.id,
        icon: SET_BG[set.id] || 'Trophy',
        rarity: 'bronze',
        title: { es: `Maestría: ${set.id}`, en: `Mastery: ${set.id}` },
        description: { es: `Evoluciona tu medalla de ${set.label} alcanzando 25%, 50%, 75% y 100%.`, en: `Evolve your ${set.label} medal by reaching 25%, 50%, 75%, and 100%.` },
        type: 'tiered',
        tiers: buildSetMasteryTiers(),
        check: (cards, inventory, inventoryMap) => evalSetMastery(sCardsBase, inventoryMap)
      });
    });
  });

  return list;
};


type DashboardSetSummary = {
  id: string;
  label: string;
  owned: number;
  total: number;
  pct: number;
  bgImage?: string;
};

const Dashboard = ({ 
  cards, 
  inventory, 
  collectionGoal, 
  lang, 
  recentlyAddedCards, 
  setSelectedCard,
  isMultiSelectMode,
  selectedCardIds,
  handleLongPress,
  toggleCardSelection,
  isInventoryLoading,
  gameType,
  recentSets = [],
  almostCompleteSets = [],
  onOpenSet,
  onOpenStats,
  onOpenAchievements,
  onOpenPlanner,
  portfolioValuation,
  portfolioHistory = [],
  priceUpdatedAt,
}: { 
  cards: Card[], 
  inventory: InventoryItem[], 
  collectionGoal: 'collector' | 'player',
  lang: 'es' | 'en',
  recentlyAddedCards: Card[],
  setSelectedCard: (card: Card) => void,
  isMultiSelectMode: boolean,
  selectedCardIds: Set<string>,
  handleLongPress: (id: string) => void,
  toggleCardSelection: (id: string) => void,
  isInventoryLoading: boolean,
  gameType: 'masters' | 'fusion',
  recentSets?: DashboardSetSummary[],
  almostCompleteSets?: DashboardSetSummary[],
  onOpenSet?: (setId: string, onlyMissing?: boolean) => void,
  onOpenStats?: () => void,
  onOpenAchievements?: () => void,
  onOpenPlanner?: () => void,
  portfolioValuation?: PortfolioValuation | null,
  portfolioHistory?: PortfolioSnapshot[],
  priceUpdatedAt?: string | null,
}) => {
  const t = translations[lang];
  const [homePerfRange, setHomePerfRange] = useState<PerformanceRange>('30D');
  
  const exactInventoryMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!inventory) return map;
    for (const item of inventory) {
      if (item.quantity > 0) {
        map.set(item.cardId, item.quantity);
      }
    }
    return map;
  }, [inventory]);

  // Calculate completion based on goal
  const stats = useMemo(() => {
    const { total: totalNeeded, owned: totalOwned } = getDeduplicatedStats(cards, exactInventoryMap, collectionGoal);

    return {
      totalNeeded,
      totalOwned,
      percentage: totalNeeded > 0 ? Math.min(100, Math.round((totalOwned / totalNeeded) * 100)) : 0
    };
  }, [cards, exactInventoryMap, collectionGoal]);

  const chartData = [
    { name: t.completed, value: stats.totalOwned, color: '#FF8C00' },
    { name: t.remaining, value: Math.max(0, stats.totalNeeded - stats.totalOwned), color: '#2A2A2A' }
  ];

  return (
    <div className="space-y-6 pb-20">
      {/* Sponsor Banner */}
      {gameType === 'masters' ? (
        <motion.a
          href="https://montalfan.com/categoria-producto/dragon-ball-tcg-masters/"
          target="_blank"
          rel="noopener noreferrer"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="block bg-gradient-to-r from-cyan-600/25 via-[#0F1326]/90 to-[#1B0E2E]/90 rounded-2xl p-6 border border-white/10 relative overflow-hidden group shadow-2xl min-h-[140px] flex items-center"
        >
          {/* Full background image spanning 100% of the banner */}
          <div 
            className="absolute inset-0 opacity-25 bg-cover bg-no-repeat bg-center mix-blend-lighten pointer-events-none transition-opacity duration-700 group-hover:opacity-35 animate-fade-in"
            style={{ backgroundImage: "url('https://i.ytimg.com/vi/bgfYlWTIwnc/maxresdefault.jpg')" }}
          />
          
          {/* Ambient Glows */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-cyan-500/10 rounded-full -mr-12 -mt-12 blur-3xl group-hover:bg-cyan-500/25 transition-all duration-700" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-500/10 rounded-full -ml-12 -mb-12 blur-3xl group-hover:bg-purple-500/25 transition-all duration-700" />

          <div className="relative z-10 w-full flex flex-row items-center justify-between gap-4">
            {/* Left Column: Sponsor & Reservation info */}
            <div className="flex flex-col items-start text-left flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <p className="text-[9px] font-black tracking-widest text-cyan-400 uppercase italic">
                  {lang === 'es' ? 'PATROCINADOR OFICIAL' : 'OFFICIAL SPONSOR'}
                </p>
                <div className="h-1.5 w-1.5 bg-cyan-400 rounded-full animate-ping" />
              </div>
              
              <img 
                src="/assets/montalfan.png" 
                alt="Montalfan Sponsor"
                className="h-8 object-contain mb-3 group-hover:scale-105 transition-transform duration-500"
              />
              
              <h3 className="text-white font-extrabold text-[#FFF] text-md sm:text-lg md:text-xl tracking-tight leading-tight uppercase mb-1.5 group-hover:text-cyan-300 transition-colors truncate w-full">
                {lang === 'es' ? '¡Reserva BT33 Ultimate Saiyan Power!' : 'Pre-order BT33 Ultimate Saiyan Power!'}
              </h3>
              
              <p className="text-cyan-300 font-extrabold text-[10px] sm:text-[11px] tracking-wider uppercase flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-1.5 py-0.5 rounded text-[8px] font-bold">CÓDIGO ANULIX</span>
                <span>{lang === 'es' ? 'para un descuento' : 'for a discount'}</span>
              </p>
            </div>

            {/* Right Column: Release Date badge */}
            <div className="flex flex-col items-end text-right shrink-0">
              <span className="text-[9px] font-black tracking-widest text-cyan-300/70 uppercase">
                {lang === 'es' ? 'SALIDA' : 'RELEASES'}
              </span>
              <span className="text-white font-black text-xs sm:text-sm md:text-md tracking-tight uppercase bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2.5 sm:px-3 py-1 rounded-xl shadow-[0_0_15px_rgba(34,211,238,0.15)] mt-1 whitespace-nowrap">
                {lang === 'es' ? '19 de Febrero' : 'February 19th'}
              </span>
            </div>
          </div>
        </motion.a>
      ) : (
        <motion.a
          href="https://montalfan.com/categoria-producto/dragon-ball-tcg-fusion-world/"
          target="_blank"
          rel="noopener noreferrer"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          className="block bg-gradient-to-r from-amber-600/25 via-[#1C1208]/90 to-[#1A0A26]/90 rounded-2xl p-6 border border-white/10 relative overflow-hidden group shadow-2xl min-h-[140px] flex items-center"
        >
          {/* Full background image spanning 100% of the banner */}
          <div 
            className="absolute inset-0 opacity-25 bg-cover bg-no-repeat bg-center mix-blend-lighten pointer-events-none transition-opacity duration-700 group-hover:opacity-35 animate-fade-in"
            style={{ backgroundImage: "url('https://www.dbs-cardgame.com/fw/bccard/en/news/2026/11/18/1Rbv4ETL9WXmiNks/EN_banner_ST02.jpg')" }}
          />
          
          {/* Ambient Glows */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full -mr-12 -mt-12 blur-3xl group-hover:bg-amber-500/25 transition-all duration-700" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-500/10 rounded-full -ml-12 -mb-12 blur-3xl group-hover:bg-purple-500/25 transition-all duration-700" />

          <div className="relative z-10 w-full flex flex-row items-center justify-between gap-4">
            {/* Left Column: Sponsor & Reservation info */}
            <div className="flex flex-col items-start text-left flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <p className="text-[9px] font-black tracking-widest text-amber-400 uppercase italic">
                  {lang === 'es' ? 'PATROCINADOR OFICIAL' : 'OFFICIAL SPONSOR'}
                </p>
                <div className="h-1.5 w-1.5 bg-amber-500 rounded-full animate-ping" />
              </div>
              
              <img 
                src="/assets/montalfan.png" 
                alt="Montalfan Sponsor"
                className="h-8 object-contain mb-3 group-hover:scale-105 transition-transform duration-500"
              />
              
              <h3 className="text-white font-extrabold text-[#FFF] text-md sm:text-lg md:text-xl tracking-tight leading-tight uppercase mb-1.5 group-hover:text-amber-400 transition-colors truncate w-full">
                {lang === 'es' ? '¡Reserva ST02 Story Booster 02!' : 'Pre-order ST02 Story Booster 02!'}
              </h3>
              
              <p className="text-amber-400 font-extrabold text-[10px] sm:text-[11px] tracking-wider uppercase flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 px-1.5 py-0.5 rounded text-[8px] font-bold">CÓDIGO ANULIX</span>
                <span>{lang === 'es' ? 'para un descuento' : 'for a discount'}</span>
              </p>
            </div>

            {/* Right Column: Release Date badge */}
            <div className="flex flex-col items-end text-right shrink-0">
              <span className="text-[9px] font-black tracking-widest text-amber-400/70 uppercase">
                {lang === 'es' ? 'SALIDA' : 'RELEASES'}
              </span>
              <span className="text-white font-black text-xs sm:text-sm md:text-md tracking-tight uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2.5 sm:px-3 py-1 rounded-xl shadow-[0_0_15px_rgba(245,158,11,0.15)] mt-1 whitespace-nowrap">
                {lang === 'es' ? '15 de Enero' : 'January 15th'}
              </span>
            </div>
          </div>
        </motion.a>
      )}

      {/* Main Progress Ring OR Empty State */}
      {isInventoryLoading ? (
        <div className="bg-[#1E1E1E] rounded-2xl p-16 shadow-xl flex flex-col items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-orange-500 mb-4"></div>
          <p className="text-orange-500/60 font-black animate-pulse">CARGANDO DATOS...</p>
        </div>
      ) : inventory.length === 0 ? (
        <div className="bg-[#1E1E1E] rounded-2xl p-8 shadow-xl border border-dashed border-orange-500/30 flex flex-col items-center text-center relative overflow-hidden">
          <div className="w-20 h-20 bg-orange-500/10 rounded-full flex items-center justify-center mb-6 relative">
            <div className="absolute inset-0 bg-orange-500/20 rounded-full animate-ping opacity-50" />
            <Package size={36} className="text-orange-500 relative z-10" />
          </div>
          <h3 className="text-2xl font-black text-white mb-3">¡Empieza tu Colección!</h3>
          <p className="text-gray-400 text-sm mb-6 max-w-[280px]">
            {lang === 'es' 
              ? 'Tu colección está vacía. Usa el menú inferior para descubrir cartas y gestionar tu colección.' 
              : 'Your collection is empty. Use the bottom menu to discover cards and manage your collection.'}
          </p>
          <div className="grid grid-cols-2 gap-3 w-full">
            <div className="bg-white/5 rounded-xl p-4 flex flex-col items-center border border-white/5 shadow-inner">
              <Package size={20} className="text-cyan-500 mb-2" />
              <span className="text-[10px] font-black uppercase text-gray-300 tracking-widest">{lang === 'es' ? 'Explora' : 'Browse'}</span>
            </div>
            <div className="bg-white/5 rounded-xl p-4 flex flex-col items-center border border-white/5 shadow-inner">
              <Search size={20} className="text-rose-500 mb-2" />
              <span className="text-[10px] font-black uppercase text-gray-300 tracking-widest">{lang === 'es' ? 'Busca' : 'Search'}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-[#1E1E1E] rounded-2xl p-8 shadow-xl border border-white/5 flex flex-col items-center text-center relative overflow-hidden">
          {/* Background Image with Opacity */}
          <img 
            src="/fondo portada.jpg"
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover z-0 opacity-15"
            alt=""
          />
          <div className="absolute inset-0 z-1 bg-gradient-to-b from-transparent to-[#1E1E1E]/60" />
          
          <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 rounded-full -mr-16 -mt-16 blur-3xl opacity-50 z-2" />
          
          <div className="relative z-10 w-full flex flex-col items-center">
            <div className="flex flex-col items-center mb-8 pt-4">
              <h3 className="text-[10px] font-black text-orange-500 uppercase tracking-[0.3em] mb-1 italic">
                {lang === 'es' ? 'COLECCIÓN GLOBAL' : 'GLOBAL COLLECTION'}
              </h3>
              <p className="text-[8px] font-bold text-gray-500 uppercase tracking-[0.2em]">
                MODO: {collectionGoal === 'collector' ? t.collector : t.player}
              </p>
            </div>
            
            <div className="relative w-56 h-56 mb-4 group lowercase">
              <div className="absolute inset-0 bg-orange-500/5 rounded-full blur-2xl group-hover:bg-orange-500/10 transition-all duration-700" />
              <DonutChart
                data={chartData}
                size={224}
                innerRadius={75}
                outerRadius={95}
                paddingAngle={8}
                cornerRadius={10}
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-6xl font-black text-white italic leading-none drop-shadow-2xl">{stats.percentage}%</span>
                <span className="text-[8px] font-bold text-gray-500 uppercase tracking-[0.2em] mt-2">{t.completionProgress}</span>
              </div>
            </div>

            <div className="w-full flex items-end justify-between gap-2 mt-4 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                {onOpenStats && (
                  <button
                    onClick={onOpenStats}
                    className="inline-flex items-center gap-1.5 bg-white/5 hover:bg-orange-500/15 border border-white/10 hover:border-orange-500/30 text-gray-300 hover:text-orange-400 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer"
                  >
                    <BarChart3 size={13} className="text-orange-500" />
                    <span>{lang === 'es' ? 'Estadísticas' : 'Stats'}</span>
                    <ChevronRight size={12} />
                  </button>
                )}
                {onOpenAchievements && (
                  <button
                    onClick={onOpenAchievements}
                    className="inline-flex items-center gap-1.5 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 hover:border-amber-400/50 text-amber-300 hover:text-amber-200 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer"
                  >
                    <Trophy size={13} className="text-amber-400" />
                    <span>{lang === 'es' ? 'Logros' : 'Medals'}</span>
                    <ChevronRight size={12} />
                  </button>
                )}
              </div>

              <div className="flex flex-col items-end gap-1">
                <div className="flex items-center gap-2 bg-black/40 px-3 py-1.5 rounded-full border border-white/10 backdrop-blur-sm shadow-xl">
                  <Layers size={12} className="text-orange-500" />
                  <span className="text-[13px] font-black text-white uppercase tracking-tighter">
                    {stats.totalOwned} <span className="text-gray-500">/ {stats.totalNeeded}</span>
                  </span>
                </div>
                <div className="flex items-baseline gap-1 mr-2">
                  <span className="text-xs font-black text-orange-400 italic leading-none">{cards.length}</span>
                  <span className="text-[7px] font-black text-gray-400 uppercase tracking-tighter">{t.cardsLabel}</span>
                </div>
              </div>
            </div>
            
            {/* Value section removed */}
          </div>
        </div>
      )}

      {/* Cardmarket Estimated Collection Value & Performance Widget */}
      {!isInventoryLoading && inventory.length > 0 && portfolioValuation && portfolioValuation.totalTrend > 0 && (() => {
        const perf = buildPerformanceSeries(homePerfRange, portfolioValuation, portfolioHistory, lang);
        const pts = perf.points;
        const vals = pts.map(p => p.value);
        const minV = Math.min(...vals);
        const maxV = Math.max(...vals);
        const span = maxV - minV || Math.max(1, maxV * 0.05);
        const W = 320;
        const H = 82;
        const padX = 6;
        const padY = 10;
        const coords = pts.map((p, idx) => {
          const x = pts.length <= 1 ? W / 2 : padX + (idx / (pts.length - 1)) * (W - padX * 2);
          const y = H - padY - ((p.value - minV) / span) * (H - padY * 2);
          return { x, y, ...p };
        });
        const lineD = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
        const areaD = coords.length > 0
          ? `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} ${H} L ${coords[0].x.toFixed(1)} ${H} Z`
          : '';
        const isUp = perf.deltaEur >= 0;
        const strokeHex = isUp ? '#34D399' : '#FB7185';
        const gradId = `homeCmGrad_${gameType}`;

        return (
          <div className="bg-gradient-to-br from-[#161c19] via-[#1b1b20] to-[#161619] rounded-2xl p-5 border border-emerald-500/20 shadow-xl relative overflow-hidden">
            <div className="absolute -top-16 -right-16 w-44 h-44 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[9px] font-black uppercase tracking-[0.18em] text-emerald-300">
                    <TrendingUp size={10} />
                    CARDMARKET · EUR
                  </span>
                  {priceUpdatedAt && (
                    <span className="text-[9px] font-mono text-gray-500">
                      {priceUpdatedAt.slice(0, 10)}
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-2.5 mt-2 flex-wrap">
                  <span className="text-2xl sm:text-3xl font-black text-white italic tracking-tight leading-none">
                    {formatEur(portfolioValuation.totalTrend, lang)}
                  </span>
                  {perf.deltaPct !== null && (
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-black border ${
                        isUp
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      }`}
                    >
                      {isUp ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                      {isUp ? '+' : ''}{formatEur(perf.deltaEur, lang)} ({perf.deltaPct >= 0 ? '+' : ''}{perf.deltaPct}%)
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-gray-400 mt-1">
                  {lang === 'es' ? 'Valor estimado (Trend)' : 'Estimated value (Trend)'}
                  <span className="mx-1.5 text-white/20">•</span>
                  {lang === 'es' ? 'Mín:' : 'Low:'} <strong className="text-gray-200">{formatEur(portfolioValuation.totalLow, lang)}</strong>
                </p>
              </div>

              {/* 7D / 30D / 3M / 1A selector */}
              <div className="flex bg-black/50 p-1 rounded-xl border border-white/10 self-start shrink-0">
                {(
                  [
                    { id: '7D', es: '7D', en: '7D' },
                    { id: '30D', es: '30D', en: '30D' },
                    { id: '3M', es: '3M', en: '3M' },
                    { id: '1A', es: '1A', en: '1Y' },
                  ] as const
                ).map(r => (
                  <button
                    key={r.id}
                    onClick={() => setHomePerfRange(r.id)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase transition-all cursor-pointer ${
                      homePerfRange === r.id
                        ? 'bg-emerald-500 text-black shadow'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {r[lang]}
                  </button>
                ))}
              </div>
            </div>

            {/* Clean lightweight SVG Sparkline Performance Chart */}
            {coords.length >= 2 && (
              <div className="relative z-10 mt-3">
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-20 overflow-visible" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={strokeHex} stopOpacity="0.32" />
                      <stop offset="100%" stopColor={strokeHex} stopOpacity="0.01" />
                    </linearGradient>
                  </defs>
                  <path d={areaD} fill={`url(#${gradId})`} />
                  <path d={lineD} fill="none" stroke={strokeHex} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  <circle
                    cx={coords[coords.length - 1].x}
                    cy={coords[coords.length - 1].y}
                    r="3.8"
                    fill="#ffffff"
                    stroke={strokeHex}
                    strokeWidth="2"
                  />
                </svg>
                <div className="flex items-center justify-between text-[9px] font-mono text-gray-500 mt-1">
                  <span>{pts[0].label} · {formatEur(pts[0].value, lang)}</span>
                  <span>{pts[pts.length - 1].label} · {formatEur(pts[pts.length - 1].value, lang)}</span>
                </div>
              </div>
            )}

            <div className="relative z-10 mt-3 pt-3 border-t border-white/5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] text-gray-500">
                {portfolioValuation.pricedOwnedUnique}/{portfolioValuation.totalOwnedUnique}{' '}
                {lang === 'es' ? 'cartas valoradas' : 'priced cards'}
              </span>
              <div className="flex items-center gap-3 flex-wrap">
                {onOpenPlanner && (
                  <button
                    onClick={onOpenPlanner}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-black border border-emerald-500/30 text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                  >
                    <ShoppingBag size={11} />
                    <span>{lang === 'es' ? 'Planificador €' : 'Planner €'}</span>
                  </button>
                )}
                {onOpenStats && (
                  <button
                    onClick={onOpenStats}
                    className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    <span>{lang === 'es' ? 'Rendimiento y Top Valiosas' : 'Performance & Top Value'}</span>
                    <ChevronRight size={13} />
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Continue Collection (last visited sets) */}
      {recentSets.length > 0 && onOpenSet && (
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-black text-white uppercase tracking-tight italic">
              {lang === 'es' ? 'Continuar colección' : 'Continue collecting'}
            </h3>
            <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest">
              {lang === 'es' ? 'Recientes' : 'Recent'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {recentSets.map((set) => (
              <button
                key={`recent-${set.id}`}
                onClick={() => onOpenSet(set.id, false)}
                className="group relative bg-[#1E1E1E] border border-white/5 hover:border-orange-500/35 rounded-2xl p-4 text-left overflow-hidden transition-all shadow-lg flex flex-col justify-between gap-3"
              >
                {set.bgImage && (
                  <>
                    <img
                      src={getOptimizedCardImageUrl(set.bgImage, 360) || null}
                      loading="lazy"
                      decoding="async"
                      alt=""
                      className="absolute inset-0 w-full h-full object-cover object-center opacity-15 grayscale group-hover:grayscale-0 group-hover:opacity-25 transition-all duration-300 pointer-events-none"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1E1E1E] via-[#1E1E1E]/75 to-transparent pointer-events-none" />
                  </>
                )}
                <div className="relative z-10 flex items-start justify-between gap-2">
                  <span className="text-xs font-black text-white group-hover:text-orange-400 transition-colors uppercase italic leading-snug line-clamp-2">
                    {set.label}
                  </span>
                  <ChevronRight size={15} className="text-gray-600 group-hover:text-orange-400 shrink-0 mt-0.5 transition-colors" />
                </div>
                <div className="relative z-10 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-black">
                    <span className="text-gray-400">{set.owned}/{set.total}</span>
                    <span className="text-orange-400">{set.pct}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-black/50 rounded-full overflow-hidden border border-white/5">
                    <div className="h-full bg-gradient-to-r from-orange-500 to-amber-400" style={{ width: `${set.pct}%` }} />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Almost Complete Sets */}
      {almostCompleteSets.length > 0 && onOpenSet && (
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-black text-white uppercase tracking-tight italic">
              {lang === 'es' ? 'Más cerca de completar' : 'Closest to completion'}
            </h3>
            <span className="text-[9px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider">
              {lang === 'es' ? 'Top progreso' : 'Top progress'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {almostCompleteSets.map((set) => {
              const missingCount = Math.max(0, set.total - set.owned);
              return (
                <div
                  key={`almost-${set.id}`}
                  className="bg-[#1E1E1E] border border-white/5 hover:border-white/15 rounded-2xl p-4 flex flex-col justify-between gap-3 shadow-lg transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-white uppercase italic truncate">{set.label}</span>
                      <span className="text-xs font-black text-emerald-400 shrink-0">{set.pct}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-black/50 rounded-full overflow-hidden border border-white/5">
                      <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-400" style={{ width: `${set.pct}%` }} />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                      {lang === 'es'
                        ? missingCount === 1
                          ? 'Falta 1'
                          : `Faltan ${missingCount}`
                        : `${missingCount} missing`}
                    </span>
                    <button
                      onClick={() => onOpenSet(set.id, true)}
                      className="px-2.5 py-1 rounded-lg bg-orange-500/15 hover:bg-orange-500 text-orange-400 hover:text-white border border-orange-500/30 text-[10px] font-black uppercase tracking-wider transition-all"
                    >
                      {lang === 'es' ? 'Ver faltantes' : 'See missing'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Recently Added Section Moved Here */}
      {recentlyAddedCards.length > 0 && (
        <section className="space-y-4 px-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white uppercase tracking-tight italic">{t.recentAdded}</h3>
            <span className="text-[9px] font-black text-orange-400 bg-orange-500/10 px-2.5 py-1 rounded-full border border-orange-500/20 uppercase tracking-tighter shadow-lg shadow-orange-500/5">{t.last7days}</span>
          </div>
          <div className="grid grid-cols-4 gap-3">
            {recentlyAddedCards.map((card, idx) => (
              <CardItem 
                key={`${card.id}-${card.expansion}-${idx}`} 
                card={card} 
                quantity={getCardQty(card.id, exactInventoryMap)}
                collectionGoal={collectionGoal}
                isSelected={selectedCardIds.has(card.id)}
                isMultiSelectMode={isMultiSelectMode}
                onLongPress={handleLongPress}
                onSelect={toggleCardSelection}
                onClick={setSelectedCard} 
              />
            ))}
          </div>

        </section>
      )}
    </div>
  );
};

const FoilEffect = ({ rarity, mouseX = 0, mouseY = 0, isMetal = false }: { rarity: string, mouseX?: number, mouseY?: number, isMetal?: boolean }) => {
  const isHighRarity = ['SCR', 'GDR', 'AGDR', 'LEADER RARE', 'SPR', 'SR', 'RLR', 'PRW'].includes(rarity) || rarity.includes('*');
  const isFoil = isHighRarity || rarity === 'R' || isMetal;
  
  if (!isFoil) return null;

  // Normalize mouse positions to 0-100% for background positioning
  const px = (mouseX + 1) * 50;
  const py = (mouseY + 1) * 50;

  // Rarity-based base configurations
  const config = {
    isR: rarity === 'R' || rarity === 'R*',
    isSR: rarity === 'SR' || rarity === 'SR*',
    isSPR: rarity === 'SPR',
    isSCR: rarity.startsWith('SCR'),
    isGDR: rarity === 'GDR' || rarity === 'AGDR',
    isAlt: rarity.includes('*'),
    isMetal
  };

  // 0. Metal Card - Solid Gold Foil Sheen
  if (config.isMetal) {
    return (
      <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden rounded-3xl">
        <div
          className="absolute inset-0 opacity-70"
          style={{ 
            backgroundImage: `
              linear-gradient(${115 + mouseX * 50}deg, 
                rgba(255, 215, 0, 0.1) 0%, 
                rgba(255, 230, 100, 0.7) 40%, 
                rgba(255, 215, 0, 0.9) 50%, 
                rgba(255, 240, 120, 0.8) 60%, 
                rgba(255, 215, 0, 0.1) 100%)
            `,
            backgroundSize: '200% 200%',
            backgroundPosition: `${px}% ${py}%`,
            mixBlendMode: 'color-dodge',
            filter: 'contrast(1.5) brightness(1.2)'
          }}
        />
        <div 
          className="absolute inset-0 opacity-30 mix-blend-overlay animate-pulse"
          style={{ 
            backgroundImage: 'radial-gradient(circle at center, rgba(255,255,255,0.5) 0%, transparent 60%)',
            backgroundPosition: `${px}% ${py}%`,
          }}
        />
      </div>
    );
  }

  // 1. R (Rare) - Simple silver sheen
  if (config.isR && !config.isAlt) {
    return (
      <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden rounded-3xl">
        <div
          className="absolute inset-0 opacity-30"
          style={{ 
            backgroundImage: `linear-gradient(${110 + mouseX * 20}deg, transparent 40%, rgba(255,255,255,0.8) 50%, transparent 60%)`,
            backgroundSize: '200% 200%',
            backgroundPosition: `${px}% ${py}%`,
            mixBlendMode: 'overlay' 
          }}
        />
      </div>
    );
  }

  // Fusion World / Parallel Alts - Shiny Rainbow (like SR or better)
  if (config.isAlt) {
    return (
      <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden rounded-3xl">
        <div
          className="absolute inset-0 opacity-50"
          style={{ 
            backgroundImage: `
              linear-gradient(${mouseX * 20}deg, 
                rgba(255,0,0,0.1) 0%, 
                rgba(255,255,0,0.1) 20%, 
                rgba(0,255,0,0.1) 40%, 
                rgba(0,255,255,0.1) 60%, 
                rgba(0,0,255,0.1) 80%, 
                rgba(255,0,255,0.1) 100%
              ),
              radial-gradient(circle at ${px}% ${py}%, rgba(255,255,255,0.4) 0%, transparent 40%)
            `,
            backgroundSize: '200% 200%',
            mixBlendMode: 'color-dodge'
          }}
        />
      </div>
    );
  }

  // 2. SR (Super Rare) - Metallic rainbow sheen
  if (config.isSR) {
    return (
      <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden rounded-3xl">
        <div
          className="absolute inset-0 opacity-40"
          style={{ 
            backgroundImage: `
              linear-gradient(${115 + mouseX * 30}deg, 
                rgba(255,0,0,0.1), rgba(255,255,0,0.1), rgba(0,255,0,0.1), rgba(0,255,255,0.1), rgba(0,0,255,0.1), rgba(255,0,255,0.1)
              ),
              linear-gradient(${110 + mouseX * 20}deg, transparent 45%, rgba(255,255,255,0.9) 50%, transparent 55%)
            `,
            backgroundSize: '200% 200%, 200% 200%',
            backgroundPosition: `${px}% ${py}%, ${px}% ${py}%`,
            mixBlendMode: 'color-dodge' 
          }}
        />
      </div>
    );
  }

  // 3. SPR (Special Rare) - Defined texture + intense rainbow + shimmer
  if (config.isSPR) {
    return (
      <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden rounded-3xl">
        <div
          className="absolute inset-0 opacity-60"
          style={{ 
            backgroundImage: `
              radial-gradient(circle at ${px}% ${py}%, rgba(255,255,255,0.4) 0%, transparent 50%),
              linear-gradient(${120 + mouseX * 40}deg, 
                #ff000033, #ffff0033, #00ff0033, #00ffff33, #0000ff33, #ff00ff33
              )
            `,
            backgroundSize: '150% 150%, 200% 200%',
            backgroundPosition: `${px}% ${py}%, ${px}% ${py}%`,
            mixBlendMode: 'color-dodge' 
          }}
        />
        <div 
          className="absolute inset-0 opacity-20 mix-blend-overlay"
          style={{ backgroundImage: 'url("https://www.transparenttextures.com/patterns/stardust.png")' }}
        />
      </div>
    );
  }

  // 4. SCR (Secret Rare) - Prismatic Holographic + Stars + Flares
  if (config.isSCR) {
    return (
      <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden rounded-3xl">
        <div
          className="absolute inset-0 opacity-80"
          style={{ 
            backgroundImage: `
              repeating-linear-gradient(${mouseX * 10}deg, 
                #ff000022 0%, #ffff0022 10%, #00ff0022 20%, #00ffff22 30%, #0000ff22 40%, #ff00ff22 50%
              ),
              radial-gradient(circle at ${px}% ${py}%, rgba(255,255,255,0.6) 0%, transparent 40%)
            `,
            backgroundSize: '400% 400%, 100% 100%',
            backgroundPosition: `${px}% ${py}%, center`,
            mixBlendMode: 'color-dodge',
            filter: 'contrast(1.2) brightness(1.2)'
          }}
        />
        <div 
          className="absolute inset-0 opacity-40 mix-blend-screen animate-pulse"
          style={{ 
            backgroundImage: 'url("https://www.transparenttextures.com/patterns/stardust.png")',
            backgroundSize: '100px 100px'
          }}
        />
      </div>
    );
  }

  // 5. GDR (God Rare) - Divine Gold/Crimson Glow + Intense Stardust + Power Pulse
  if (config.isGDR) {
    return (
      <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden rounded-2xl border-2 border-yellow-500/30">
        <div
          className="absolute inset-0 opacity-90"
          style={{ 
            backgroundImage: `
              radial-gradient(circle at ${px}% ${py}%, rgba(255, 215, 0, 0.4) 0%, rgba(255, 0, 0, 0.2) 30%, transparent 60%),
              linear-gradient(${115 + mouseX * 50}deg, 
                rgba(255, 215, 0, 0.1) 0%, 
                rgba(255, 255, 255, 0.4) 50%, 
                rgba(255, 215, 0, 0.1) 100%
              )
            `,
            backgroundSize: '150% 150%, 200% 200%',
            backgroundPosition: `${px}% ${py}%, ${px}% ${py}%`,
            mixBlendMode: 'color-dodge',
            filter: 'brightness(1.4) saturate(2) contrast(1.2)'
          }}
        />
        <div 
          className="absolute inset-0 opacity-50 mix-blend-overlay"
          style={{ 
            backgroundImage: 'url("https://www.transparenttextures.com/patterns/stardust.png")',
            filter: 'invert(1)'
          }}
        />
        <motion.div 
          animate={{ opacity: [0.1, 0.3, 0.1] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute inset-0 bg-gradient-to-t from-yellow-500/10 to-transparent mix-blend-screen"
        />
      </div>
    );
  }

  // Fallback for other foils (PRW, RLR, etc)
  return (
    <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden rounded-3xl">
      <div
        className="absolute inset-0 opacity-40"
        style={{ 
          backgroundImage: `linear-gradient(${110 + mouseX * 20}deg, transparent 40%, rgba(255,255,255,0.6) 50%, transparent 60%)`,
          backgroundSize: '200% 200%',
          backgroundPosition: `${px}% ${py}%`,
          mixBlendMode: 'overlay' 
        }}
      />
    </div>
  );
};

const CardListItem = React.memo(({ 
  card, 
  quantity, 
  onClick, 
  collectionGoal, 
  lang,
  isSelected,
  isMultiSelectMode,
  onLongPress,
  onSelect
}: { 
  card: Card, 
  quantity?: number, 
  onClick: (card: Card) => void, 
  collectionGoal: 'collector' | 'player', 
  lang: 'es' | 'en',
  isSelected?: boolean,
  isMultiSelectMode?: boolean,
  onLongPress?: (id: string) => void,
  onSelect?: (id: string) => void
}) => {
  const t = translations[lang];
  const isHorizontal = isHorizontalFormat(card);
  const isOwned = quantity && quantity > 0;
  const target = getTargetQuantity(card, collectionGoal);
  const isPlaysetComplete = quantity && quantity >= target;

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPressActive = useRef(false);

  const handleMouseDown = () => {
    isLongPressActive.current = false;
    if (isMultiSelectMode) return;
    timerRef.current = setTimeout(() => {
      isLongPressActive.current = true;
      onLongPress?.(card.id);
    }, 500);
  };

  const handleMouseUp = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    if (isLongPressActive.current) {
      e.preventDefault();
      e.stopPropagation();
      isLongPressActive.current = false;
      return;
    }
    
    if (isMultiSelectMode) {
      onSelect?.(card.id);
    } else {
      onClick(card);
    }
  };
  
  return (
    <div
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchStart={handleMouseDown}
      onTouchEnd={handleMouseUp}
      onClick={handleClick}
      onContextMenu={(e) => e.preventDefault()}
      style={{ contentVisibility: 'auto', containIntrinsicSize: '100% 76px' }}
      className={`p-2.5 sm:p-3 rounded-2xl border flex items-center gap-3.5 cursor-pointer transition-all select-none ${
        isSelected 
          ? 'bg-orange-500/15 border-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.18)]' 
          : isMultiSelectMode
            ? 'bg-[#1E1E1E]/80 border-white/10 hover:border-orange-500/40'
            : isOwned 
              ? (isPlaysetComplete ? 'bg-[#1E1E1E] border-emerald-500/20 hover:border-emerald-500/40' : 'bg-[#1E1E1E] border-orange-500/20 hover:border-orange-500/40') 
              : 'bg-[#171717] border-white/5 hover:border-white/15 opacity-75 hover:opacity-100'
      }`}
    >
      <div className={`relative ${isHorizontal ? 'w-20 h-12' : 'w-11 h-16'} rounded-lg overflow-hidden flex-shrink-0 border border-white/10 shadow-md bg-[#121212]`}>
        <img 
          src={getOptimizedCardImageUrl(card?.imageUrl, 160) || `https://picsum.photos/seed/${card?.id}/400/600`} 
          alt={card.name}
          onError={(e) => handleCardImageError(e, card)}
          loading="lazy"
          decoding="async"
          className={`w-full h-full object-cover ${isOwned || isSelected ? 'grayscale-0' : 'grayscale opacity-50'}`}
          referrerPolicy="no-referrer"
        />
        {isSelected && (
          <div className="absolute inset-0 bg-orange-500/40 flex items-center justify-center backdrop-blur-[1px]">
            <CheckCircle2 className="text-white w-5 h-5" />
          </div>
        )}
        {card.legalStatus && (
          <div className={`absolute top-1 right-1 w-2.5 h-2.5 rounded-full border border-black/40 shadow ${
            card.legalStatus === 'Banned' ? 'bg-red-500' :
            card.legalStatus === 'Banned (BO1)' ? 'bg-orange-600' :
            card.legalStatus === 'Limited' ? 'bg-blue-500' :
            'bg-yellow-400'
          }`} />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {card.type === 'Leader' && (
              <span className="shrink-0 bg-yellow-400 text-black text-[8px] font-black px-1.5 py-0.5 rounded-sm uppercase tracking-tight">
                LEADER
              </span>
            )}
            <h4 className={`font-black text-xs sm:text-sm truncate ${isOwned ? 'text-white' : 'text-gray-400'}`}>
              {card.name}
            </h4>
          </div>
          {!isMultiSelectMode && isOwned && (
            collectionGoal === 'player' ? (
              <span className={`shrink-0 text-[10px] font-black px-2 py-0.5 rounded-lg shadow-sm ${isPlaysetComplete ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-orange-500/20 text-orange-400 border border-orange-500/30'}`}>
                {`${quantity}/${target}`}
              </span>
            ) : (
              <span className={`shrink-0 text-[10px] font-black px-2 py-0.5 rounded-lg ${quantity && quantity > 1 ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'}`}>
                {quantity && quantity > 1 ? `×${quantity}` : '✓'}
              </span>
            )
          )}
        </div>
        <div className="flex items-center flex-wrap gap-1.5 mt-1.5">
          {card.color && card.color !== 'None' && card.color !== 'Neutral' && (
            <span className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider border ${
              card.color === 'Red' ? 'bg-red-500/15 text-red-400 border-red-500/25' :
              card.color === 'Blue' ? 'bg-blue-500/15 text-blue-400 border-blue-500/25' :
              card.color === 'Green' ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25' :
              card.color === 'Yellow' ? 'bg-yellow-500/15 text-yellow-300 border-yellow-500/25' :
              card.color === 'Black' ? 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30' :
              card.color === 'Multi' ? 'bg-purple-500/15 text-purple-300 border-purple-500/25' :
              card.color === 'White' ? 'bg-white/15 text-white border-white/25' :
              'bg-white/5 text-gray-400 border-white/10'
            }`}>
              {(t as any).colorNames?.[card.color] || card.color}
            </span>
          )}
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tight">
            {card.cardNumber}
          </span>
          <span className="text-[10px] font-black text-orange-400/90 uppercase">
            • {(card.rarity || '').replace(/\*/g, '★')}
          </span>
          {card.type && card.type !== 'Leader' && (
            <span className="hidden sm:inline text-[9px] font-bold text-gray-500 uppercase">
              • {(t as any).typeNames?.[card.type] || card.type}
            </span>
          )}
        </div>
      </div>
      <ChevronRight size={16} className="text-gray-600 shrink-0" />
    </div>
  );
}, areEqualListItem);

function areEqualListItem(prevProps: any, nextProps: any) {
  return prevProps.card.id === nextProps.card.id &&
         prevProps.quantity === nextProps.quantity &&
         prevProps.collectionGoal === nextProps.collectionGoal &&
         prevProps.isSelected === nextProps.isSelected &&
         prevProps.isMultiSelectMode === nextProps.isMultiSelectMode &&
         prevProps.lang === nextProps.lang;
};

const ModalCard = ({ selectedCard, isFlipped, setIsFlipped }: { selectedCard: Card, isFlipped: boolean, setIsFlipped: (f: boolean) => void }) => {
  const isHorizontal = isHorizontalFormat(selectedCard);
  return (
    <div
      onClick={() => setIsFlipped(!isFlipped)}
      className={`relative w-full ${isHorizontal ? 'max-w-xl aspect-[1.8/1] sm:aspect-[2/1]' : 'max-w-sm aspect-[2/3]'} cursor-pointer mx-auto transition-transform duration-300`}
    >
      <div 
        className="w-full h-full relative transition-all duration-500"
        style={{ transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)", transformStyle: "preserve-3d" }}
      >
        <div className="absolute inset-0 backface-hidden rounded-2xl overflow-hidden shadow-2xl ring-1 ring-white/20" style={{ backfaceVisibility: "hidden" }}>
          <img src={selectedCard.imageUrl || `https://picsum.photos/seed/${selectedCard.id}/400/600`} alt={selectedCard.name} className={`w-full h-full ${isHorizontal ? 'object-contain' : 'object-cover object-top'}`} />
        </div>
        <div className="absolute inset-0 backface-hidden rounded-2xl overflow-hidden shadow-2xl ring-1 ring-white/20" style={{ transform: "rotateY(180deg)", backfaceVisibility: "hidden" }}>
          <img src={selectedCard.backImageUrl || selectedCard.imageUrl || `https://picsum.photos/seed/${selectedCard.id}/400/600`} alt="Back" className={`w-full h-full ${isHorizontal ? 'object-contain' : 'object-cover'}`} />
        </div>
      </div>
    </div>
  );
};

const CardItem = React.memo(({ 
  card, 
  quantity, 
  onClick, 
  collectionGoal,
  isSelected,
  isMultiSelectMode,
  onLongPress,
  onSelect,
  priority = false
}: { 
  card: Card, 
  quantity?: number, 
  onClick: (card: Card) => void, 
  collectionGoal: 'collector' | 'player',
  isSelected?: boolean,
  isMultiSelectMode?: boolean,
  onLongPress?: (id: string) => void,
  onSelect?: (id: string) => void,
  priority?: boolean
}) => {
  const isHorizontal = isHorizontalFormat(card);
  const isOwned = quantity && quantity > 0;
  const target = getTargetQuantity(card, collectionGoal);
  const isPlaysetComplete = quantity && quantity >= target;
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPressActive = useRef(false);

  const handleMouseDown = () => {
    isLongPressActive.current = false;
    if (isMultiSelectMode) return;
    timerRef.current = setTimeout(() => {
      isLongPressActive.current = true;
      onLongPress?.(card.id);
    }, 500);
  };

  const handleMouseUp = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    if (isLongPressActive.current) {
      e.preventDefault();
      e.stopPropagation();
      isLongPressActive.current = false;
      return;
    }
    
    if (isMultiSelectMode) {
      onSelect?.(card.id);
    } else {
      onClick(card);
    }
  };

  const imgSrc = getOptimizedCardImageUrl(card?.imageUrl, isHorizontal ? 480 : 280) || `https://picsum.photos/seed/${card?.id}/400/600`;

  return (
    <div
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onTouchStart={handleMouseDown}
      onTouchEnd={handleMouseUp}
      onClick={handleClick}
      onContextMenu={(e) => e.preventDefault()}
      style={{ contentVisibility: 'auto', containIntrinsicSize: isHorizontal ? '320px 180px' : '160px 240px' }}
      className={`relative cursor-pointer group transition-transform duration-150 select-none ${isSelected ? 'z-10 scale-95' : 'hover:scale-105'} ${isHorizontal ? 'col-span-2' : ''}`}
    >
      <div className={`relative ${isHorizontal ? 'aspect-video' : 'aspect-[2/3]'} rounded-xl overflow-hidden shadow-xl transition-shadow duration-150 ${
        isSelected 
          ? 'ring-4 ring-orange-500 ring-offset-2 ring-offset-black shadow-[0_0_30px_rgba(249,115,22,0.3)]' 
          : 'ring-1 ring-white/10 group-hover:ring-white/30'
      }`}>
        <div className="relative w-full h-full overflow-hidden bg-[#1E1E1E]">
          <img 
            src={imgSrc}
            alt={card.name}
            onError={(e) => handleCardImageError(e, card)}
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            className={`w-full h-full object-cover ${
              isSelected || isOwned ? 'grayscale-0' : 'grayscale opacity-40'
            } ${isSelected ? 'brightness-125' : ''}`}
            referrerPolicy="no-referrer"
          />
          


          {isSelected && (
            <div className="absolute inset-0 bg-orange-500/40 flex items-center justify-center backdrop-blur-[2px]">
              <div className="bg-white p-2 rounded-full shadow-2xl scale-125">
                <CheckCircle2 className="text-orange-500 w-6 h-6" />
              </div>
            </div>
          )}

          {/* Quantity indicator */}
          {!isMultiSelectMode && isOwned && collectionGoal === 'player' && (
            <div className={`absolute bottom-1 right-1 z-30 px-1.5 py-0.5 rounded shadow-lg text-[10px] font-black ${isPlaysetComplete ? 'bg-green-500 text-white' : 'bg-orange-500 text-white'}`}>
              {`${quantity}/${target}`}
            </div>
          )}

          {card.type === 'Leader' && (
            <div className="absolute top-1 left-1 z-20 bg-yellow-400 text-black text-[8px] font-black px-1.5 py-0.5 rounded-sm shadow-sm flex items-center gap-0.5">
              <RefreshCw size={8} />
              LEADER
            </div>
          )}

          {card.legalStatus && (
            <div className={`absolute top-1 right-1 z-40 w-3 h-3 rounded-full border border-white/20 shadow-lg ${
              card.legalStatus === 'Banned' ? 'bg-red-500' :
              card.legalStatus === 'Banned (BO1)' ? 'bg-orange-600' :
              card.legalStatus === 'Limited' ? 'bg-blue-500' :
              'bg-yellow-400'
            }`} />
          )}
        </div>
      </div>
    </div>
  );
}, areEqualCardItem);

function areEqualCardItem(prevProps: any, nextProps: any) {
  return prevProps.card.id === nextProps.card.id &&
         prevProps.quantity === nextProps.quantity &&
         prevProps.collectionGoal === nextProps.collectionGoal &&
         prevProps.isSelected === nextProps.isSelected &&
         prevProps.isMultiSelectMode === nextProps.isMultiSelectMode;
};




const CustomIcon = ({ src, active, size = 24 }: { src: string, active?: boolean, size?: number }) => (
  <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
    <img 
      src={src || null} 
      alt="icon" 
      className={`w-full h-full object-contain transition-all duration-300 ${active ? 'opacity-100' : 'opacity-40 grayscale'}`}
      onError={(e) => {
        // Fallback to a simple colored circle if image fails to load
        e.currentTarget.style.display = 'none';
        e.currentTarget.parentElement!.innerHTML = `<div class="w-full h-full rounded-full ${active ? 'bg-orange-500' : 'bg-white/20'}"></div>`;
      }}
      referrerPolicy="no-referrer"
    />
  </div>
);

const HomeIcon = (props: any) => <CustomIcon src="/assets/inicio.png" {...props} />;
const CollectionIcon = (props: any) => <CustomIcon src="/assets/coleccion.png" {...props} />;
const StatsIcon = (props: any) => <CustomIcon src="/assets/stats.png" {...props} />;
const ProfileIcon = (props: any) => <CustomIcon src="/assets/perfil.png" {...props} />;
const SearchIcon = (props: any) => <CustomIcon src="/assets/buscar.png" {...props} />;
const CareerIcon = ({ active, size = 24 }: { active?: boolean, size?: number }) => (
  <div className="flex items-center justify-center" style={{ width: size, height: size }}>
    <Trophy size={size} className={`transition-all duration-300 ${active ? 'text-orange-500 scale-110' : 'text-gray-400 opacity-60'}`} />
  </div>
);
const WantsIcon = ({ active, size = 24 }: { active?: boolean, size?: number }) => (
  <div className="flex items-center justify-center" style={{ width: size, height: size }}>
    <ListTodo size={size} className={`transition-all duration-300 ${active ? 'text-orange-500 scale-110' : 'text-gray-400 opacity-60'}`} />
  </div>
);

  const Navbar = ({ activeTab, handleTabChange, lang, gameType }: { 
    activeTab: string, 
    handleTabChange: (t: string) => void,
    lang: 'es' | 'en',
    gameType?: 'masters' | 'fusion'
  }) => {
    const t = translations[lang];
    const navTabs = [
      { id: 'home', icon: HomeIcon, label: t.home },
      { id: 'collection', icon: CollectionIcon, label: t.collection },
      { id: 'wants', icon: WantsIcon, label: t.wants },
      { id: 'search', icon: SearchIcon, label: t.search },
      { id: 'career', icon: CareerIcon, label: lang === 'es' ? 'Competitivo' : 'Competitive' },
    ];

    return (
      <>
        {/* Mobile & Tablet Bottom Navigation (< lg) - 5 clean pillars */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-[#1E1E1E]/90 backdrop-blur-xl border-t border-white/5 px-2 py-3 z-50 flex justify-between items-center w-full mx-auto rounded-t-3xl shadow-[0_-4px_20px_rgba(0,0,0,0.5)] sm:max-w-none sm:rounded-none">
          {navTabs.map((tab) => {
            const isActive = activeTab === tab.id || (tab.id === 'home' && activeTab === 'stats');
            return (
              <button
                key={tab.id}
                id={`tour-nav-${tab.id}`}
                onClick={() => handleTabChange(tab.id)}
                className={`flex flex-1 flex-col items-center justify-center gap-1 transition-colors px-1 ${isActive ? 'text-orange-500' : 'text-white/70'}`}
              >
                <div className={`transition-all duration-300 ${isActive ? 'scale-110' : ''}`}>
                  <tab.icon size={24} active={isActive} />
                </div>
                <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider text-center line-clamp-1">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Desktop Left Sidebar (lg+) */}
        <aside className="hidden lg:flex fixed left-0 top-0 bottom-0 w-20 xl:w-56 bg-[#161616]/95 backdrop-blur-xl border-r border-white/5 z-50 flex-col py-5 px-2.5 xl:px-4 select-none">
          <button
            onClick={() => handleTabChange('home')}
            className="flex items-center justify-center xl:justify-start gap-3 px-2 py-2 mb-6 rounded-2xl hover:bg-white/5 transition-colors text-left"
          >
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
              gameType === 'fusion'
                ? 'bg-cyan-500/15 border-cyan-500/30 text-cyan-400'
                : 'bg-orange-500/15 border-orange-500/30 text-orange-400'
            }`}>
              <Zap size={18} />
            </div>
            <div className="hidden xl:block min-w-0">
              <p className="text-sm font-black text-white uppercase italic tracking-tight leading-none">DBS Tracker</p>
              <p className={`text-[9px] font-black uppercase tracking-widest mt-1 ${
                gameType === 'fusion' ? 'text-cyan-400' : 'text-orange-400'
              }`}>
                {gameType === 'fusion' ? 'Fusion World' : 'Masters'}
              </p>
            </div>
          </button>

          <nav className="flex-1 flex flex-col gap-1.5">
            {navTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  title={tab.label}
                  className={`flex flex-col xl:flex-row items-center justify-center xl:justify-start gap-1 xl:gap-3 px-2 xl:px-3.5 py-2.5 xl:py-3 rounded-2xl border transition-all ${
                    isActive
                      ? 'bg-orange-500/15 border-orange-500/30 text-orange-400 shadow-sm'
                      : 'bg-transparent border-transparent text-gray-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <div className={`transition-transform duration-200 shrink-0 ${isActive ? 'scale-105' : ''}`}>
                    <tab.icon size={22} active={isActive} />
                  </div>
                  <span className="text-[9px] xl:text-xs font-black uppercase tracking-wider truncate">
                    {tab.label}
                  </span>
                </button>
              );
            })}

            <div className="my-2 border-t border-white/5" />

            <button
              onClick={() => handleTabChange('stats')}
              title={t.stats}
              className={`flex flex-col xl:flex-row items-center justify-center xl:justify-start gap-1 xl:gap-3 px-2 xl:px-3.5 py-2.5 xl:py-3 rounded-2xl border transition-all ${
                activeTab === 'stats'
                  ? 'bg-orange-500/15 border-orange-500/30 text-orange-400 shadow-sm'
                  : 'bg-transparent border-transparent text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <div className={`transition-transform duration-200 shrink-0 ${activeTab === 'stats' ? 'scale-105' : ''}`}>
                <StatsIcon size={22} active={activeTab === 'stats'} />
              </div>
              <span className="text-[9px] xl:text-xs font-black uppercase tracking-wider truncate">
                {t.stats}
              </span>
            </button>

            <button
              onClick={() => handleTabChange('achievements_shortcut')}
              title={t.achievements}
              className="flex flex-col xl:flex-row items-center justify-center xl:justify-start gap-1 xl:gap-3 px-2 xl:px-3.5 py-2.5 xl:py-3 rounded-2xl border border-transparent text-gray-400 hover:bg-amber-500/10 hover:border-amber-500/20 hover:text-amber-300 transition-all cursor-pointer"
            >
              <div className="transition-transform duration-200 shrink-0 text-amber-400">
                <Trophy size={21} />
              </div>
              <span className="text-[9px] xl:text-xs font-black uppercase tracking-wider truncate">
                {t.achievements}
              </span>
            </button>
          </nav>

          <div className="pt-4 border-t border-white/5 flex items-center justify-center xl:justify-between px-2">
            <span className="text-[9px] font-black uppercase tracking-widest text-gray-600">v{APP_VERSION}</span>
            <button
              onClick={() => handleTabChange('profile')}
              className={`hidden xl:inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider transition-colors ${
                activeTab === 'profile' ? 'text-orange-400' : 'text-gray-500 hover:text-white'
              }`}
            >
              <Settings size={13} />
              <span>{t.profile || 'Perfil'}</span>
            </button>
          </div>
        </aside>
      </>
    );
  };


const IconRenderer = ({ name, size = 20, className = "" }: { name: string, size?: number, className?: string }) => {
  const icons: Record<string, any> = { Trophy, Medal, Award, Layers, Star, Zap, Sword, Search };
  const [isLoaded, setIsLoaded] = useState(false);
  
  if (name.startsWith('/') || name.includes('.')) {
    return (
      <div className="relative w-full h-full overflow-hidden">
        {/* Lighter placeholder to avoid harsh orange flash */}
        {!isLoaded && (
          <div className="absolute inset-0 bg-white/5 animate-pulse" />
        )}
        <img 
          src={name || null} 
          alt="icon" 
          onLoad={() => setIsLoaded(true)}
          className={`${className} w-full h-full object-cover transition-opacity duration-300 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  const IconComponent = icons[name] || Trophy;
  return <IconComponent size={size} className={className} />;
};

type QueuedAchievement = {
  def: AchievementDef;
  tier?: number;
};

const AchievementUnlockPopup = ({ event, lang, onDone }: { event: QueuedAchievement, lang: 'es' | 'en', onDone: () => void }) => {
  const t = translations[lang];
  const { def, tier } = event;
  
  useEffect(() => {
    // Standard duration for a notification
    const timer = setTimeout(() => {
      onDone();
    }, 5000);
    return () => clearTimeout(timer);
  }, [def.id, tier, onDone]);

  const displayTitle = (def.type === 'tiered' && tier !== undefined && def.tiers && def.tiers[tier])
    ? def.tiers[tier].title[lang]
    : def.title[lang];

  return (
    <motion.div
      key={`${def.id}-${tier ?? 'base'}`}
      initial={{ y: -100, opacity: 0, scale: 0.8 }}
      animate={{ y: 20, opacity: 1, scale: 1 }}
      exit={{ y: -100, opacity: 0, scale: 0.5 }}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      onDragEnd={(_, info) => {
        if (Math.abs(info.offset.x) > 80 || Math.abs(info.velocity.x) > 500) {
          onDone();
        }
      }}
      whileDrag={{ scale: 1.05 }}
      className="fixed top-0 left-1/2 -translate-x-1/2 z-[250] w-[90%] max-w-sm cursor-grab active:cursor-grabbing touch-none"
    >
      <div className="bg-gradient-to-r from-orange-600 to-orange-400 p-4 rounded-2xl shadow-2xl border border-white/20 flex items-center gap-4 db-glow-orange relative overflow-hidden">
        <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
          <IconRenderer name={def.icon} size={32} className="text-white" />
        </div>
        <div className="flex-1">
          <p className="text-[10px] font-black text-white/80 uppercase tracking-widest leading-none mb-1">{t.achievementUnlocked}</p>
          <h4 className="text-sm font-black text-white uppercase tracking-tight">{displayTitle}</h4>
        </div>
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onDone();
          }}
          className="p-1 hover:bg-white/10 rounded-full transition-colors text-white/50 hover:text-white"
        >
          <X size={16} />
        </button>
      </div>
    </motion.div>
  );
};

function GameSelectionModal({ lang, onSelect }: { lang: 'es' | 'en', onSelect: (type: 'masters' | 'fusion') => void }) {
  const t = {
    title: { es: 'SELECCIONA TU JUEGO', en: 'SELECT YOUR GAME' },
    subtitle: { es: '¿Qué colección quieres gestionar hoy?', en: 'Which collection do you want to manage today?' },
    masters: 'MASTERS',
    fusion: 'FUSION WORLD'
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[200] flex items-center justify-center p-6"
    >
      <motion.div 
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        className="bg-[#1E1E1E] p-8 rounded-3xl border border-white/10 shadow-2xl max-w-2xl w-full text-center space-y-8"
      >
        <div className="space-y-4">
          <div className="flex justify-center">
            <div className="w-20 h-2 bg-orange-500 rounded-full mb-4" />
          </div>
          <h2 className="text-3xl font-black text-white italic tracking-tighter uppercase">{t.title[lang]}</h2>
          <p className="text-gray-400 text-sm">{t.subtitle[lang]}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelect('masters')}
            className="group relative bg-white p-10 rounded-2xl border border-gray-200 hover:border-orange-500 transition-all flex flex-col items-center justify-center h-48 shadow-lg"
          >
             <div className="w-full flex items-center justify-center overflow-hidden">
                <img referrerPolicy="no-referrer" src="/logo_masters.webp" alt="Masters" className="max-h-32 w-auto object-contain transition-transform duration-500 group-hover:scale-110" />
             </div>
             <div className="absolute inset-0 bg-orange-500/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl" />
          </motion.button>
          
          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelect('fusion')}
            className="group relative bg-white p-10 rounded-2xl border border-gray-200 hover:border-cyan-500 transition-all flex flex-col items-center justify-center h-48 shadow-lg"
          >
             <div className="w-full flex items-center justify-center overflow-hidden">
                <img referrerPolicy="no-referrer" src="/logo_fw_b.png" alt="Fusion World" className="max-h-32 w-auto object-contain transition-transform duration-500 group-hover:scale-110" />
             </div>
             <div className="absolute inset-0 bg-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl" />
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}


const safeStorage = {
  getItem: (key: string) => {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  },
  setItem: (key: string, value: string) => {
    try {
      window.localStorage.setItem(key, value);
    } catch (e) {
      // Ignored
    }
  }
};




export default function TrackerApp() {
  const { user, loading: authLoading, profile, error, isQuotaExceeded, quotaErrorMessage, setIsQuotaExceeded } = useAuth();
  const isAdmin = user?.email === 'anulix1983@gmail.com';
  const [dataProtected, setDataProtected] = useState(true);
  const [activeTab, setActiveTab] = useState('home');
  const [emailAuth, setEmailAuth] = useState({ email: '', password: '', isLogin: true, error: '' });
  const [lang, setLang] = useState<'es' | 'en'>(() => {
    const saved = safeStorage.getItem('lang');
    return (saved as 'es' | 'en') || 'es';
  });
  const [showLanguageSelector, setShowLanguageSelector] = useState(() => {
    return !safeStorage.getItem('lang');
  });

  const [gameType, setGameType] = useState<'masters' | 'fusion'>(() => {
    const saved = safeStorage.getItem('gameType');
    return (saved as 'masters' | 'fusion') || 'masters';
  });

  const [showGameSelector, setShowGameSelector] = useState(() => {
    const lastSelection = safeStorage.getItem('lastGameSelectionDate');
    const today = new Date().toDateString();
    return lastSelection !== today;
  });
  const [showCareerBetaNotice, setShowCareerBetaNotice] = useState(() => {
    return !safeStorage.getItem('seenCareerBetaNotice');
  });
  const [showQuotaDetails, setShowQuotaDetails] = useState(false);
  const [deletingWantsList, setDeletingWantsList] = useState<WantsList | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [activePolicyDoc, setActivePolicyDoc] = useState<'privacy' | 'terms' | 'cookies' | null>(null);
  const [showCookieBanner, setShowCookieBanner] = useState(() => {
    return !safeStorage.getItem('cookie_consent_accepted');
  });

  // States for landing page interactive demo
  const [landingDemoTab, setLandingDemoTab] = useState<'binder' | 'wants' | 'stats' | 'achievements'>('binder');
  const [landingDemoInv, setLandingDemoInv] = useState<Record<string, number>>({
    'FB10-040_UB_26_V3_W': 1,
    'FB09-096_UB_26_V3_T8': 0,
    'FP-092_UB26_3': 1
  });
  const [landingDemoWants, setLandingDemoWants] = useState<Record<string, boolean>>({
    'FB09-096_UB_26_V3_T8': true,
    'FP-092_UB26_3': false
  });
  const [landingActiveList, setLandingActiveList] = useState<'deck_red' | 'deck_blue'>('deck_red');

  const currentCategories = useMemo(() => {
    if (gameType === 'fusion') return FUSION_CATEGORIES;
    return MAIN_CATEGORIES;
  }, [gameType]);

  const currentGroups = useMemo(() => {
    if (gameType === 'fusion') return FUSION_EXPANSION_GROUPS;
    return expansionGroups;
  }, [gameType]);

  const getExpansionName = useCallback((id: string) => {
    if (id === 'Todos') return 'Todos';
    const findLabel = (items: any[]): string | null => {
      for (const item of items) {
        if (item.id === id) {
          return typeof item.label === 'string'
            ? item.label
            : (item.label as any)?.[lang] || (item.label as any)?.en || id;
        }
        if (item.subItems) {
          const found = findLabel(item.subItems);
          if (found) return found;
        }
      }
      return null;
    };
    for (const group of currentGroups) {
      if (group.items) {
        const found = findLabel(group.items);
        if (found) return found;
      }
    }
    return id;
  }, [currentGroups, lang]);

  const updateProfileFields = async (fields: any) => {
    if (!user || isQuotaExceeded) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), fields);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const handleLanguageSelect = (selectedLang: 'es' | 'en') => {
    setLang(selectedLang);
    safeStorage.setItem('lang', selectedLang);
    setShowLanguageSelector(false);
    if (user) {
      updateProfileFields({ language: selectedLang });
    }
  };

  useEffect(() => {
    if (profile) {
      if (profile.language && profile.language !== lang) {
        setLang(profile.language as 'es' | 'en');
        safeStorage.setItem('lang', profile.language);
        setShowLanguageSelector(false);
      }
      if (profile.collectionGoal && profile.collectionGoal !== collectionGoal) {
        setCollectionGoal(profile.collectionGoal as 'collector' | 'player');
        safeStorage.setItem('collectionGoal', profile.collectionGoal);
      }
      if (profile.hasSetGoal !== undefined && profile.hasSetGoal !== hasSetGoal) {
        setHasSetGoal(profile.hasSetGoal);
        safeStorage.setItem('hasSetGoal', profile.hasSetGoal.toString());
      }
      if (profile.hasCompletedTutorial !== undefined && profile.hasCompletedTutorial !== hasCompletedTutorial) {
        setHasCompletedTutorial(profile.hasCompletedTutorial);
        safeStorage.setItem('tutorialStep', profile.hasCompletedTutorial ? 'completed' : '');
      }
    }
  }, [profile]);

  useEffect(() => {
    safeStorage.setItem('lang', lang);
  }, [lang]);

  const t = translations[lang];

  const [cards, setCards] = useState<Card[]>([]);
  const [cardsGameType, setCardsGameType] = useState<'masters' | 'fusion' | null>(null);

  // Wants Lists States
  const [wantsLists, setWantsLists] = useState<WantsList[]>([]);
  const [activeWantsListId, setActiveWantsListId] = useState<string | null>(null);
  const [isWantsLoading, setIsWantsLoading] = useState(false);
  const [sharedWantsList, setSharedWantsList] = useState<WantsList | null>(null);

  // Subscribe/Load Wants Lists
  useEffect(() => {
    let unsubscribe: () => void = () => {};
    if (user && !isQuotaExceeded) {
      setIsWantsLoading(true);
      console.log("[Firestore] Subscribing to custom lists...");
      try {
        const q = query(collection(db, 'lists'), where('ownerId', '==', user.uid));
        unsubscribe = onSnapshot(q, (snapshot) => {
          const lists = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WantsList));
          setWantsLists(lists);
          setIsWantsLoading(false);
        }, (error) => {
          setIsWantsLoading(false);
          handleFirestoreError(error, OperationType.LIST, 'lists');
        });
      } catch (err) {
        setIsWantsLoading(false);
        console.error(err);
      }
    } else {
      setIsWantsLoading(true);
      const local = safeStorage.getItem('wantsLists');
      if (local) {
        try {
          setWantsLists(JSON.parse(local));
        } catch (e) {
          console.error('[Wants] Error parsing local wantsLists', e);
        }
      } else {
        setWantsLists([]);
      }
      setIsWantsLoading(false);
    }
    return () => unsubscribe();
  }, [user, isQuotaExceeded]);

  // Deep Link Parser
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareListId = params.get('shareList');
    const hideAcqParam = params.get('hideAcquired') === '1';
    if (hideAcqParam) {
      setWantsHideAcquired(true);
    }
    if (shareListId && cards.length > 0) {
      const fetchSharedList = async () => {
        try {
          const docRef = doc(db, 'lists', shareListId);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            const listData = { id: docSnap.id, ...docSnap.data() } as WantsList;
            setSharedWantsList(listData);
            setActiveTab('wants');
            setActiveWantsListId(listData.id);
            // Clean up the URL search param without reloading the page
            const newUrl = window.location.pathname;
            window.history.replaceState({}, '', newUrl);
          } else {
            console.warn('[Wants] Shared list not found in Firestore.');
          }
        } catch (e) {
          console.error('[Wants] Error fetching shared list:', e);
        }
      };
      fetchSharedList();
    }
  }, [cards]);

  const handleAddWantsList = async (name: string, description?: string) => {
    const currentWantsLists = wantsLists.filter(l => l.gameType === gameType || (!l.gameType && gameType === 'masters'));
    if (currentWantsLists.length >= 10) {
      alert(lang === 'es' ? 'Has alcanzado el límite máximo de 10 listas para este juego. Elimina alguna lista existente antes de crear una nueva.' : 'You have reached the maximum limit of 10 lists for this game. Please delete an existing list before creating a new one.');
      return;
    }
    const newListId = 'list_' + Date.now();
    const newList: Omit<WantsList, 'id'> = {
      ownerId: user ? user.uid : null,
      name,
      description: description || '',
      cardIds: [],
      acquiredCardIds: [],
      isPublic: true,
      gameType,
    };

    if (user && !isQuotaExceeded) {
      try {
        await addDoc(collection(db, 'lists'), {
          ...newList,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } catch (e: any) {
        handleFirestoreError(e, OperationType.CREATE, 'lists');
      }
    } else {
      const fullList: WantsList = { id: newListId, ...newList };
      const updated = [...wantsLists, fullList];
      setWantsLists(updated);
      safeStorage.setItem('wantsLists', JSON.stringify(updated));
    }
  };

  const handleDeleteWantsList = async (listId: string) => {
    if (user && !isQuotaExceeded && !listId.startsWith('list_')) {
      try {
        await deleteDoc(doc(db, 'lists', listId));
        if (activeWantsListId === listId) {
          setActiveWantsListId(null);
        }
      } catch (e: any) {
        handleFirestoreError(e, OperationType.DELETE, 'lists');
      }
    } else {
      const updated = wantsLists.filter(l => l.id !== listId);
      setWantsLists(updated);
      safeStorage.setItem('wantsLists', JSON.stringify(updated));
      if (activeWantsListId === listId) {
        setActiveWantsListId(null);
      }
    }
    if (sharedWantsList?.id === listId) {
      setSharedWantsList(null);
    }
  };

  const handleToggleCardInWantsList = async (listId: string, cardId: string) => {
    const list = wantsLists.find(l => l.id === listId) || (sharedWantsList?.id === listId ? sharedWantsList : null);
    if (!list) return;

    const isExist = list.cardIds.includes(cardId);
    let updatedCardIds = [...list.cardIds];
    let updatedAcquiredCardIds = [...list.acquiredCardIds];

    if (isExist) {
      updatedCardIds = updatedCardIds.filter(id => id !== cardId);
      updatedAcquiredCardIds = updatedAcquiredCardIds.filter(id => id !== cardId);
    } else {
      if (updatedCardIds.length >= 50) {
        alert(lang === 'es' ? 'Límite de 50 cartas por lista alcanzado. ¡Comienza una lista nueva!' : 'Limit of 50 cards per list reached. Start a new list!');
        return;
      }
      updatedCardIds.push(cardId);
    }

    if (user && !isQuotaExceeded && !listId.startsWith('list_')) {
      try {
        await updateDoc(doc(db, 'lists', listId), {
          cardIds: updatedCardIds,
          acquiredCardIds: updatedAcquiredCardIds,
          updatedAt: serverTimestamp()
        });
      } catch (e: any) {
        handleFirestoreError(e, OperationType.UPDATE, 'lists');
      }
    } else {
      const updatedLists = wantsLists.map(l => {
        if (l.id === listId) {
          return { ...l, cardIds: updatedCardIds, acquiredCardIds: updatedAcquiredCardIds };
        }
        return l;
      });
      setWantsLists(updatedLists);
      safeStorage.setItem('wantsLists', JSON.stringify(updatedLists));

      if (sharedWantsList?.id === listId) {
        setSharedWantsList({ ...sharedWantsList, cardIds: updatedCardIds, acquiredCardIds: updatedAcquiredCardIds });
      }
    }
  };

  const handleBulkAddCardsToWantsList = async (listId: string, cardIdsToAdd: string[]): Promise<{ added: number; skippedLimit: number; alreadyPresent: number }> => {
    const list = wantsLists.find(l => l.id === listId);
    if (!list) return { added: 0, skippedLimit: 0, alreadyPresent: 0 };

    const existingSet = new Set(list.cardIds);
    const updatedCardIds = [...list.cardIds];
    let added = 0;
    let skippedLimit = 0;
    let alreadyPresent = 0;

    for (const id of cardIdsToAdd) {
      if (existingSet.has(id)) {
        alreadyPresent++;
        continue;
      }
      if (updatedCardIds.length >= 50) {
        skippedLimit++;
        continue;
      }
      updatedCardIds.push(id);
      existingSet.add(id);
      added++;
    }

    if (added > 0) {
      if (user && !isQuotaExceeded && !listId.startsWith('list_')) {
        try {
          await updateDoc(doc(db, 'lists', listId), {
            cardIds: updatedCardIds,
            updatedAt: serverTimestamp()
          });
        } catch (e: any) {
          handleFirestoreError(e, OperationType.UPDATE, 'lists');
        }
      } else {
        const updatedLists = wantsLists.map(l => l.id === listId ? { ...l, cardIds: updatedCardIds } : l);
        setWantsLists(updatedLists);
        safeStorage.setItem('wantsLists', JSON.stringify(updatedLists));
      }
    }

    return { added, skippedLimit, alreadyPresent };
  };

  const handleCreateWantsListWithCards = async (name: string, cardIdsToAdd: string[]): Promise<{ added: number; skippedLimit: number } | null> => {
    const currentWantsLists = wantsLists.filter(l => l.gameType === gameType || (!l.gameType && gameType === 'masters'));
    if (currentWantsLists.length >= 10) {
      alert(lang === 'es' ? 'Has alcanzado el límite de 10 listas de Wants en este formato.' : 'You have reached the 10 Wants lists limit for this format.');
      return null;
    }
    const uniqueIds = Array.from(new Set(cardIdsToAdd));
    const sliced = uniqueIds.slice(0, 50);
    const skippedLimit = Math.max(0, uniqueIds.length - 50);

    const newListData = {
      ownerId: user?.uid || 'local',
      name: name.trim(),
      description: '',
      cardIds: sliced,
      acquiredCardIds: [] as string[],
      gameType,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    if (user && !isQuotaExceeded) {
      try {
        await addDoc(collection(db, 'lists'), newListData);
      } catch (e: any) {
        handleFirestoreError(e, OperationType.CREATE, 'lists');
      }
    } else {
      const localId = 'list_' + Date.now();
      const fullList: WantsList = {
        ...newListData,
        id: localId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      const updated = [...wantsLists, fullList];
      setWantsLists(updated);
      safeStorage.setItem('wantsLists', JSON.stringify(updated));
    }

    return { added: sliced.length, skippedLimit };
  };

  const getCardWantedQty = (list: WantsList, cardId: string) => {
    if (collectionGoal === 'player') {
      if (list.cardQuantities?.[cardId] !== undefined) {
        return list.cardQuantities[cardId];
      }
      const card = cards.find(c => c.id === cardId);
      if (card) {
        const listGameType = list.gameType || 'masters';
        const isLeader = card.type === 'Leader' || card.type === 'Z-Leader' || card.type?.toLowerCase().includes('leader');
        if (listGameType === 'masters') {
          const isSCRorGDR = card.rarity === 'SCR' || card.rarity === 'GDR' || card.rarity === 'AGDR' || card.rarity?.toLowerCase() === 'scr' || card.rarity?.toLowerCase() === 'gdr' || card.rarity?.toLowerCase() === 'agdr';
          if (isLeader || isSCRorGDR) {
            return 1;
          }
        } else {
          // Fusion World
          if (isLeader) {
            return 1;
          }
        }
      }
      return 4;
    }
    return list.cardQuantities?.[cardId] ?? 1;
  };

  const getCardAcquiredQty = (list: WantsList, cardId: string) => {
    const isSharedFromOther = sharedWantsList?.id === list.id && list.ownerId !== null && list.ownerId !== undefined && list.ownerId !== user?.uid;
    if (!isSharedFromOther) {
      const inventoryQty = exactInventoryMap.get(cardId) || 0;
      if (collectionGoal === 'player') {
        const wantedQty = getCardWantedQty(list, cardId);
        return Math.min(inventoryQty, wantedQty);
      } else {
        // collector mode
        if (inventoryQty > 0) {
          return 1;
        }
        // Fallback for custom / manual markings
        if (list.acquiredCardIds?.includes(cardId)) {
          return 1;
        }
        if (list.acquiredQuantities && list.acquiredQuantities[cardId] !== undefined) {
          return list.acquiredQuantities[cardId] > 0 ? 1 : 0;
        }
        return 0;
      }
    }
    if (list.acquiredQuantities && list.acquiredQuantities[cardId] !== undefined) {
      return list.acquiredQuantities[cardId];
    }
    return list.acquiredCardIds.includes(cardId) ? (list.cardQuantities?.[cardId] ?? 1) : 0;
  };

  const isCardFullyAcquired = (list: WantsList, cardId: string) => {
    return getCardAcquiredQty(list, cardId) >= getCardWantedQty(list, cardId);
  };

  const handleUpdateCardWantedQty = async (listId: string, cardId: string, wantedQty: number) => {
    const list = wantsLists.find(l => l.id === listId) || (sharedWantsList?.id === listId ? sharedWantsList : null);
    if (!list) return;

    const clampedWanted = Math.max(1, Math.min(20, wantedQty)); // Max 20 copies per card
    const updatedCardQuantities = { ...(list.cardQuantities || {}) };
    updatedCardQuantities[cardId] = clampedWanted;

    const updatedAcquiredQuantities = { ...(list.acquiredQuantities || {}) };
    const currentAcquired = getCardAcquiredQty(list, cardId);
    let nextAcquired = currentAcquired;
    if (currentAcquired > clampedWanted) {
      nextAcquired = clampedWanted;
    }
    updatedAcquiredQuantities[cardId] = nextAcquired;

    let updatedAcquiredCardIds = [...list.acquiredCardIds];
    if (nextAcquired === clampedWanted) {
      if (!updatedAcquiredCardIds.includes(cardId)) {
        updatedAcquiredCardIds.push(cardId);
      }
    } else {
      updatedAcquiredCardIds = updatedAcquiredCardIds.filter(id => id !== cardId);
    }

    if (user && !isQuotaExceeded && !listId.startsWith('list_')) {
      try {
        await updateDoc(doc(db, 'lists', listId), {
          cardQuantities: updatedCardQuantities,
          acquiredQuantities: updatedAcquiredQuantities,
          acquiredCardIds: updatedAcquiredCardIds,
          updatedAt: serverTimestamp()
        });
      } catch (e: any) {
        handleFirestoreError(e, OperationType.UPDATE, 'lists');
      }
    } else {
      const updatedLists = wantsLists.map(l => {
        if (l.id === listId) {
          return { ...l, cardQuantities: updatedCardQuantities, acquiredQuantities: updatedAcquiredQuantities, acquiredCardIds: updatedAcquiredCardIds };
        }
        return l;
      });
      setWantsLists(updatedLists);
      safeStorage.setItem('wantsLists', JSON.stringify(updatedLists));

      if (sharedWantsList?.id === listId) {
        setSharedWantsList({ ...sharedWantsList, cardQuantities: updatedCardQuantities, acquiredQuantities: updatedAcquiredQuantities, acquiredCardIds: updatedAcquiredCardIds });
      }
    }
  };

  const handleUpdateCardAcquiredQty = async (listId: string, cardId: string, acquiredQty: number) => {
    const list = wantsLists.find(l => l.id === listId) || (sharedWantsList?.id === listId ? sharedWantsList : null);
    if (!list) return;

    const isSharedFromOther = sharedWantsList?.id === list.id && list.ownerId !== null && list.ownerId !== undefined && list.ownerId !== user?.uid;
    if (!isSharedFromOther) {
      const currentInventoryQty = inventory.find(i => i.cardId === cardId)?.quantity || 0;
      const targetQty = Math.max(0, acquiredQty);
      const delta = targetQty - currentInventoryQty;
      if (delta !== 0) {
        await handleUpdateQuantity(cardId, delta);
      }
      return;
    }

    const wantedQty = getCardWantedQty(list, cardId);
    const clampedAcquired = Math.max(0, Math.min(wantedQty, acquiredQty));

    const updatedAcquiredQuantities = { ...(list.acquiredQuantities || {}) };
    updatedAcquiredQuantities[cardId] = clampedAcquired;

    let updatedAcquiredCardIds = [...list.acquiredCardIds];
    if (clampedAcquired === wantedQty) {
      if (!updatedAcquiredCardIds.includes(cardId)) {
        updatedAcquiredCardIds.push(cardId);
      }
    } else {
      updatedAcquiredCardIds = updatedAcquiredCardIds.filter(id => id !== cardId);
    }

    if (user && !isQuotaExceeded && !listId.startsWith('list_')) {
      try {
        await updateDoc(doc(db, 'lists', listId), {
          acquiredQuantities: updatedAcquiredQuantities,
          acquiredCardIds: updatedAcquiredCardIds,
          updatedAt: serverTimestamp()
        });
      } catch (e: any) {
        handleFirestoreError(e, OperationType.UPDATE, 'lists');
      }
    } else {
      const updatedLists = wantsLists.map(l => {
        if (l.id === listId) {
          return { ...l, acquiredQuantities: updatedAcquiredQuantities, acquiredCardIds: updatedAcquiredCardIds };
        }
        return l;
      });
      setWantsLists(updatedLists);
      safeStorage.setItem('wantsLists', JSON.stringify(updatedLists));

      if (sharedWantsList?.id === listId) {
        setSharedWantsList({ ...sharedWantsList, acquiredQuantities: updatedAcquiredQuantities, acquiredCardIds: updatedAcquiredCardIds });
      }
    }
  };

  const handleToggleCardAcquiredInWantsList = async (listId: string, cardId: string) => {
    const list = wantsLists.find(l => l.id === listId) || (sharedWantsList?.id === listId ? sharedWantsList : null);
    if (!list) return;

    const isSharedFromOther = sharedWantsList?.id === list.id && list.ownerId !== null && list.ownerId !== undefined && list.ownerId !== user?.uid;
    if (!isSharedFromOther) {
      const wantedQty = getCardWantedQty(list, cardId);
      const currentAcquired = getCardAcquiredQty(list, cardId);
      const targetQty = currentAcquired < wantedQty ? wantedQty : 0;
      const currentInventoryQty = inventory.find(i => i.cardId === cardId)?.quantity || 0;
      const delta = targetQty - currentInventoryQty;
      if (delta !== 0) {
        await handleUpdateQuantity(cardId, delta);
      }
      return;
    }

    const wantedQty = getCardWantedQty(list, cardId);
    const currentAcquired = getCardAcquiredQty(list, cardId);
    const nextAcquired = currentAcquired < wantedQty ? wantedQty : 0;

    const updatedAcquiredQuantities = { ...(list.acquiredQuantities || {}) };
    updatedAcquiredQuantities[cardId] = nextAcquired;

    let updatedAcquiredCardIds = [...list.acquiredCardIds];
    if (nextAcquired === wantedQty) {
      if (!updatedAcquiredCardIds.includes(cardId)) {
        updatedAcquiredCardIds.push(cardId);
      }
    } else {
      updatedAcquiredCardIds = updatedAcquiredCardIds.filter(id => id !== cardId);
    }

    if (user && !isQuotaExceeded && !listId.startsWith('list_')) {
      try {
        await updateDoc(doc(db, 'lists', listId), {
          acquiredQuantities: updatedAcquiredQuantities,
          acquiredCardIds: updatedAcquiredCardIds,
          updatedAt: serverTimestamp()
        });
      } catch (e: any) {
        handleFirestoreError(e, OperationType.UPDATE, 'lists');
      }
    } else {
      const updatedLists = wantsLists.map(l => {
        if (l.id === listId) {
          return { ...l, acquiredQuantities: updatedAcquiredQuantities, acquiredCardIds: updatedAcquiredCardIds };
        }
        return l;
      });
      setWantsLists(updatedLists);
      safeStorage.setItem('wantsLists', JSON.stringify(updatedLists));

      if (sharedWantsList?.id === listId) {
        setSharedWantsList({ ...sharedWantsList, acquiredQuantities: updatedAcquiredQuantities, acquiredCardIds: updatedAcquiredCardIds });
      }
    }
  };

  const handleImportWantsList = async (listToImport: WantsList) => {
    const listGameType = listToImport.gameType || gameType;
    const currentWantsLists = wantsLists.filter(l => l.gameType === listGameType || (!l.gameType && listGameType === 'masters'));
    if (currentWantsLists.length >= 10) {
      alert(lang === 'es' ? 'No puedes importar más de 10 listas para este juego. Por favor elimina alguna lista existente primero.' : 'You cannot import more than 10 lists for this game. Please delete an existing list first.');
      return;
    }
    const importedName = `${listToImport.name} ` + (lang === 'es' ? '(Importada)' : '(Imported)');
    const newListId = 'list_' + Date.now();
    const slicedCardIds = listToImport.cardIds.slice(0, 50);
    const slicedAcquiredCardIds = (listToImport.acquiredCardIds || []).filter(id => slicedCardIds.includes(id));

    const importedCardQuantities: Record<string, number> = {};
    const importedAcquiredQuantities: Record<string, number> = {};
    if (listToImport.cardQuantities) {
      Object.keys(listToImport.cardQuantities).forEach(k => {
        if (slicedCardIds.includes(k)) {
          importedCardQuantities[k] = listToImport.cardQuantities[k];
        }
      });
    }
    if (listToImport.acquiredQuantities) {
      Object.keys(listToImport.acquiredQuantities).forEach(k => {
        if (slicedCardIds.includes(k)) {
          importedAcquiredQuantities[k] = listToImport.acquiredQuantities[k];
        }
      });
    }

    const newList: WantsList = {
      id: newListId,
      ownerId: user ? user.uid : null,
      name: importedName,
      description: listToImport.description || '',
      cardIds: slicedCardIds,
      acquiredCardIds: slicedAcquiredCardIds,
      cardQuantities: importedCardQuantities,
      acquiredQuantities: importedAcquiredQuantities,
      isPublic: true,
      gameType: listGameType,
    };

    if (user && !isQuotaExceeded) {
      try {
        await addDoc(collection(db, 'lists'), {
          ownerId: user.uid,
          name: importedName,
          description: listToImport.description || '',
          cardIds: slicedCardIds,
          acquiredCardIds: slicedAcquiredCardIds,
          cardQuantities: importedCardQuantities,
          acquiredQuantities: importedAcquiredQuantities,
          isPublic: true,
          gameType: listGameType,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } catch (e: any) {
        handleFirestoreError(e, OperationType.CREATE, 'lists');
      }
    } else {
      const updated = [...wantsLists, newList];
      setWantsLists(updated);
      safeStorage.setItem('wantsLists', JSON.stringify(updated));
    }

    setSharedWantsList(null);
    setActiveWantsListId(newListId);
    if (listToImport.cardIds.length > 50) {
      alert(lang === 'es' ? 'La lista importada ha sido limitada a las primeras 50 cartas.' : 'The imported list was capped at its first 50 cards.');
    }
  };

  const [showCopyToast, setShowCopyToast] = useState(false);
  const handleCopyWantsLink = (listId: string) => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?shareList=${listId}${wantsHideAcquired ? '&hideAcquired=1' : ''}`;
    
    const fallbackCopy = () => {
      const textArea = document.createElement('textarea');
      textArea.value = shareUrl;
      textArea.style.position = 'fixed';
      textArea.style.left = '-9999px';
      textArea.style.top = '0';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        const successful = document.execCommand('copy');
        if (successful) {
          setShowCopyToast(true);
          setTimeout(() => setShowCopyToast(false), 2000);
        } else {
          prompt(lang === 'es' ? 'Copia este enlace manualmente:' : 'Copy this link manually:', shareUrl);
        }
      } catch (err) {
        console.error('ExecCommand copy failed:', err);
        prompt(lang === 'es' ? 'Copia este enlace manualmente:' : 'Copy this link manually:', shareUrl);
      }
      document.body.removeChild(textArea);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl)
        .then(() => {
          setShowCopyToast(true);
          setTimeout(() => setShowCopyToast(false), 2000);
        })
        .catch(err => {
          console.warn('Clipboard API write failed, trying fallback...', err);
          fallbackCopy();
        });
    } else {
      fallbackCopy();
    }
  };

  const generateWantsListCanvas = async (list: WantsList, hideAcquired = false): Promise<HTMLCanvasElement | null> => {
    let listedCards = list.cardIds.map(id => cards.find(c => c.id === id)).filter(Boolean) as Card[];
    if (hideAcquired) {
      listedCards = listedCards.filter(c => !isCardFullyAcquired(list, c.id));
    }
    if (listedCards.length === 0) return null;

    // Load images with premium global image cache, CORS proxy (images.weserv.nl), and intelligent sequential fallbacks.
    // TCGPlayer CDN (where some manual images are hosted) has strict DDoS/scraping protections (Cloudflare/Akamai)
    // that block proxy services. To solve this, we attempt the main URL first, and if that or its proxy fails,
    // we sequentially fall back to the official dbs-cardgame.com image patterns which support both proxies wonderfully.
    const imgPromises = listedCards.map(card => {
      return new Promise<{ id: string; img: HTMLImageElement | null }>(async (resolve) => {
        const urlAttempts: string[] = [];

        // 1. Add the primary image URL if present
        if (card.imageUrl) {
          urlAttempts.push(card.imageUrl);
        }

        // 2. Add dbs-cardgame.com official site fallback URLs
        const code = card.cardNumber || '';
        if (code) {
          if (gameType === 'fusion') {
            const base = code.split('_')[0];
            urlAttempts.push(`https://www.dbs-cardgame.com/fw/images/cards/card/en/${base}.webp`);
            urlAttempts.push(`https://www.dbs-cardgame.com/fw/images/cards/card/en/${base}_f.webp`);
          } else {
            // For Masters, map EVENT PACK / JUDGE PACK / PROMO suffixes dynamically to official PR / base codes
            const cleanForPr = code.replace(/_[A-Z]+\d+$/, '_PR');
            urlAttempts.push(`https://www.dbs-cardgame.com/images/cardlist/cardimg/${cleanForPr}.png`);

            const base = code.split('_')[0];
            urlAttempts.push(`https://www.dbs-cardgame.com/images/cardlist/cardimg/${base}.png`);
            urlAttempts.push(`https://www.dbs-cardgame.com/images/cardlist/cardimg/${base}_PR.png`);
          }
        }

        // Try standard fallback images
        for (const rawUrl of urlAttempts) {
          const cleanUrl = rawUrl.trim();
          if (!cleanUrl) continue;

          // Attempt A: Proxy-assisted load (guarantees no CORS taint, webp compression, speed)
          try {
            const img = await new Promise<HTMLImageElement>((res, rej) => {
              const image = new Image();
              image.crossOrigin = 'anonymous';
              image.onload = () => res(image);
              image.onerror = () => rej();
              image.src = `https://images.weserv.nl/?url=${encodeURIComponent(cleanUrl)}&w=300&output=webp`;
            });
            resolve({ id: card.id, img });
            return;
          } catch (e) {
            // Attempt B: Direct standard load without proxy (in case proxy was blocked or down)
            try {
              const img = await new Promise<HTMLImageElement>((res, rej) => {
                const image = new Image();
                image.crossOrigin = 'anonymous';
                image.onload = () => res(image);
                image.onerror = () => rej();
                image.src = cleanUrl;
              });
              resolve({ id: card.id, img });
              return;
            } catch (e2) {
              // Try the next URL in the fallbacks list
            }
          }
        }

        // If everything failed, resolve with null so we gracefully render the card fallback label
        console.warn(`All image loading attempts failed for card ${card.id}`);
        resolve({ id: card.id, img: null });
      });
    });
    const resolvedImgs = await Promise.all(imgPromises);
    const imgMap = new Map(resolvedImgs.map(item => [item.id, item.img]));

    const cardWidth = 150;
    const cardHeight = 210;
    const cardGap = 20;
    const cols = Math.min(5, listedCards.length);
    const rows = Math.ceil(listedCards.length / cols);
    
    const padding = 40;
    const headerHeight = 120;
    const footerHeight = 60;
    
    const width = cols * cardWidth + (cols - 1) * cardGap + padding * 2;
    const height = headerHeight + (rows * cardHeight) + ((rows - 1) * cardGap) + footerHeight + padding * 2;
    
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get Canvas 2D context');

    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, width, height);

    // Simple grid lines overlay
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i < width; i += 60) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, height);
      ctx.stroke();
    }
    for (let j = 0; j < height; j += 60) {
      ctx.beginPath();
      ctx.moveTo(0, j);
      ctx.lineTo(width, j);
      ctx.stroke();
    }

    // Title header
    const grad = ctx.createLinearGradient(0, 0, width, 0);
    grad.addColorStop(0, '#f97316');
    grad.addColorStop(1, '#ea580c');
    ctx.fillStyle = grad;
    ctx.fillRect(padding, padding, width - padding * 2, 80);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${list.name.toUpperCase()}${hideAcquired ? ' (FALTANTES / WANTED)' : ''}`, padding + 20, padding + 40);

    const totalWantedQty = list.cardIds.reduce((sum, id) => sum + getCardWantedQty(list, id), 0);
    const totalAcquiredQty = list.cardIds.reduce((sum, id) => sum + getCardAcquiredQty(list, id), 0);
    const progressPercent = totalWantedQty > 0 ? Math.round((totalAcquiredQty / totalWantedQty) * 100) : 0;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    if (hideAcquired) {
      ctx.fillText(`${listedCards.length} FALTANTES / MISSING`, width - padding - 20, padding + 40);
    } else {
      ctx.fillText(`${totalAcquiredQty} / ${totalWantedQty} COPIAS / COPIES (${progressPercent}%)`, width - padding - 20, padding + 40);
    }

    // Card Grid rendering
    listedCards.forEach((card, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      
      const x = padding + col * (cardWidth + cardGap);
      const y = padding + headerHeight + row * (cardHeight + cardGap) + 10;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.fillRect(x, y, cardWidth, cardHeight);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, cardWidth, cardHeight);

      const img = imgMap.get(card.id);
      if (img) {
        ctx.drawImage(img, x, y, cardWidth, cardHeight);
      } else {
        ctx.fillStyle = '#6B7280';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(card.cardNumber, x + cardWidth / 2, y + cardHeight / 2);
      }

      const wantedQty = getCardWantedQty(list, card.id);
      const acquiredQty = getCardAcquiredQty(list, card.id);
      const isFullyAcquired = isCardFullyAcquired(list, card.id);

      if (isFullyAcquired) {
        ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
        ctx.fillRect(x, y, cardWidth, cardHeight);
        
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, cardWidth, cardHeight);

        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(x + cardWidth - 18, y + 18, 11, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✓', x + cardWidth - 18, y + 18);
      }

      if (wantedQty > 1) {
        const isRed = !isFullyAcquired;
        ctx.fillStyle = isRed ? '#EF4444' : '#10B981';
        ctx.strokeStyle = isRed ? '#F87171' : '#34D399';
        ctx.lineWidth = 1.5;
        
        const pillX = x + 8;
        const pillY = y + 8;
        const pillW = 44;
        const pillH = 18;
        const r = 6;
        
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(pillX, pillY, pillW, pillH, r);
        } else {
          ctx.rect(pillX, pillY, pillW, pillH);
        }
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'black 10px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${acquiredQty}/${wantedQty}`, pillX + pillW / 2, pillY + pillH / 2);
      }

      ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
      ctx.fillRect(x, y + cardHeight - 22, cardWidth, 22);
      
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(card.cardNumber, x + cardWidth / 2, y + cardHeight - 11);
    });

    ctx.fillStyle = '#6B7280';
    ctx.font = 'italic 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DRAGON BALL SUPER TCG TRACKER APP • PERSONAL WANTS LIST', width / 2, height - padding - 15);

    return canvas;
  };

  const exportWantsListAsImage = async (list: WantsList) => {
    const listCardsCount = wantsHideAcquired 
      ? list.cardIds.filter(id => !isCardFullyAcquired(list, id)).length 
      : list.cardIds.length;

    if (listCardsCount === 0) {
      alert(lang === 'es' ? 'La lista filtrada está vacía.' : 'The filtered list is empty.');
      return;
    }

    setIsExportingImage(true);
    try {
      const canvas = await generateWantsListCanvas(list, wantsHideAcquired);
      if (!canvas) return;
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `${(list.name || "").replace(/\s+/g, '_').toLowerCase()}_wants.png`;
      link.href = dataUrl;
      link.click();
    } catch (e) {
      console.error(e);
      alert('Error exporting lists image');
    } finally {
      setIsExportingImage(false);
    }
  };

  const shareWantsListAsImage = async (list: WantsList) => {
    const listCardsCount = wantsHideAcquired 
      ? list.cardIds.filter(id => !isCardFullyAcquired(list, id)).length 
      : list.cardIds.length;

    if (listCardsCount === 0) {
      alert(lang === 'es' ? 'La lista filtrada está vacía.' : 'The filtered list is empty.');
      return;
    }

    setIsExportingImage(true);
    try {
      const canvas = await generateWantsListCanvas(list, wantsHideAcquired);
      if (!canvas) {
        handleCopyWantsLink(list.id);
        return;
      }

      canvas.toBlob(async (blob) => {
        if (!blob) {
          handleCopyWantsLink(list.id);
          return;
        }

        const file = new File([blob], `${(list.name || "").replace(/\s+/g, '_').toLowerCase()}_wants.png`, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: list.name,
              text: lang === 'es' ? `¡Mira mi lista "${list.name}"!` : `Check out my list "${list.name}"!`,
            });
          } catch (shareErr) {
            console.warn('Native share failed or dismissed, fallback to copy url', shareErr);
            handleCopyWantsLink(list.id);
          }
        } else {
          handleCopyWantsLink(list.id);
        }
      }, 'image/png');
    } catch (e) {
      console.error('Sharing failed, fallback to copy link', e);
      handleCopyWantsLink(list.id);
    } finally {
      setIsExportingImage(false);
    }
  };

  const generateHavesCanvas = async (havesItems: { card: Card; extraQty: number }[], title: string): Promise<HTMLCanvasElement | null> => {
    const listedItems = havesItems.slice(0, 50);
    if (listedItems.length === 0) return null;

    const imgPromises = listedItems.map(({ card }) => {
      return new Promise<{ id: string; img: HTMLImageElement | null }>(async (resolve) => {
        const urlAttempts: string[] = [];
        if (card.imageUrl) urlAttempts.push(card.imageUrl);
        const code = card.cardNumber || '';
        if (code) {
          const base = code.split('_')[0];
          if (gameType === 'fusion') {
            urlAttempts.push(`https://www.dbs-cardgame.com/fw/images/cards/card/en/${base}.webp`);
            urlAttempts.push(`https://www.dbs-cardgame.com/fw/images/cards/card/en/${base}_f.webp`);
          } else {
            urlAttempts.push(`https://www.dbs-cardgame.com/images/cardlist/cardimg/${base}.png`);
          }
        }
        for (const rawUrl of urlAttempts) {
          const cleanUrl = rawUrl.trim();
          if (!cleanUrl) continue;
          try {
            const img = await new Promise<HTMLImageElement>((res, rej) => {
              const image = new Image();
              image.crossOrigin = 'anonymous';
              image.onload = () => res(image);
              image.onerror = () => rej();
              image.src = `https://images.weserv.nl/?url=${encodeURIComponent(cleanUrl)}&w=300&output=webp`;
            });
            resolve({ id: card.id, img });
            return;
          } catch {
            try {
              const img = await new Promise<HTMLImageElement>((res, rej) => {
                const image = new Image();
                image.crossOrigin = 'anonymous';
                image.onload = () => res(image);
                image.onerror = () => rej();
                image.src = cleanUrl;
              });
              resolve({ id: card.id, img });
              return;
            } catch {
              // try next fallback
            }
          }
        }
        resolve({ id: card.id, img: null });
      });
    });

    const resolvedImgs = await Promise.all(imgPromises);
    const imgMap = new Map(resolvedImgs.map(item => [item.id, item.img]));

    const cardWidth = 150;
    const cardHeight = 210;
    const cardGap = 20;
    const cols = Math.min(5, listedItems.length);
    const rows = Math.ceil(listedItems.length / cols);

    const padding = 40;
    const headerHeight = 120;
    const footerHeight = 60;

    const width = Math.max(560, cols * cardWidth + (cols - 1) * cardGap + padding * 2);
    const height = headerHeight + (rows * cardHeight) + ((rows - 1) * cardGap) + footerHeight + padding * 2;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#0F1115';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1;
    for (let i = 0; i < width; i += 30) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, height); ctx.stroke();
    }
    for (let j = 0; j < height; j += 30) {
      ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(width, j); ctx.stroke();
    }

    const grad = ctx.createLinearGradient(0, 0, width, 0);
    grad.addColorStop(0, '#10b981');
    grad.addColorStop(1, '#0d9488');
    ctx.fillStyle = grad;
    ctx.fillRect(padding, padding, width - padding * 2, 80);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title.toUpperCase(), padding + 20, padding + 40);

    const totalExtraCopies = listedItems.reduce((sum, item) => sum + item.extraQty, 0);
    ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${listedItems.length} CARTAS • ${totalExtraCopies} COPIAS`, width - padding - 20, padding + 40);

    listedItems.forEach(({ card, extraQty }, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = padding + col * (cardWidth + cardGap);
      const y = padding + headerHeight + row * (cardHeight + cardGap) + 10;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.fillRect(x, y, cardWidth, cardHeight);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, cardWidth, cardHeight);

      const img = imgMap.get(card.id);
      if (img) {
        ctx.drawImage(img, x, y, cardWidth, cardHeight);
      } else {
        ctx.fillStyle = '#6B7280';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(card.cardNumber, x + cardWidth / 2, y + cardHeight / 2);
      }

      // Extra copies badge
      ctx.fillStyle = '#10B981';
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 1.5;
      const pillX = x + 8;
      const pillY = y + 8;
      const pillW = 38;
      const pillH = 20;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(pillX, pillY, pillW, pillH, 6);
      else ctx.rect(pillX, pillY, pillW, pillH);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`×${extraQty}`, pillX + pillW / 2, pillY + pillH / 2);

      ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
      ctx.fillRect(x, y + cardHeight - 22, cardWidth, 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '9px monospace';
      ctx.fillText(card.cardNumber, x + cardWidth / 2, y + cardHeight - 11);
    });

    ctx.fillStyle = '#6B7280';
    ctx.font = 'italic 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DRAGON BALL SUPER TCG TRACKER APP • HAVES / TRADE LIST', width / 2, height - padding - 15);

    return canvas;
  };

  const exportHavesAsImage = async (havesItems: { card: Card; extraQty: number }[], title: string) => {
    if (havesItems.length === 0) return;
    setIsExportingImage(true);
    try {
      const canvas = await generateHavesCanvas(havesItems, title);
      if (!canvas) return;
      const link = document.createElement('a');
      link.download = `${title.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}_haves.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (e) {
      console.error(e);
      alert(lang === 'es' ? 'Error al generar la imagen de sobrantes.' : 'Error generating haves image.');
    } finally {
      setIsExportingImage(false);
    }
  };

  const shareHavesAsImage = async (havesItems: { card: Card; extraQty: number }[], title: string) => {
    if (havesItems.length === 0) return;
    setIsExportingImage(true);
    try {
      const canvas = await generateHavesCanvas(havesItems, title);
      if (!canvas) return;
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], `${title.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}_haves.png`, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title,
              text: lang === 'es' ? `¡Mira mis cartas sobrantes (${title})!` : `Check out my trade extras (${title})!`,
            });
            return;
          } catch {
            // fallback to download
          }
        }
        const link = document.createElement('a');
        link.download = file.name;
        link.href = URL.createObjectURL(blob);
        link.click();
      }, 'image/png');
    } catch (e) {
      console.error(e);
    } finally {
      setIsExportingImage(false);
    }
  };



  const [inventory, setInventory] = useState<InventoryItem[]>([]);

  const exactInventoryMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!inventory) return map;
    for (const item of inventory) {
      if (item.quantity > 0) {
        map.set(item.cardId, item.quantity);
      }
    }
    return map;
  }, [inventory]);

  const cachedCategoryCards = useMemo(() => {
    const catMap = new Map<string, Card[]>();
    const subMap = new Map<string, Card[]>();
    const setMap = new Map<string, Card[]>();

    if (cards.length === 0) {
      return { catMap, subMap, setMap };
    }

    // Single O(N) pass to index all cards by id, expansion, and tag
    const cardsById = new Map<string, Card[]>();
    const cardsByExpansion = new Map<string, Card[]>();
    const cardsByTag = new Map<string, Card[]>();
    const addToMap = (map: Map<string, Card[]>, key: string, card: Card) => {
      if (!key) return;
      let list = map.get(key);
      if (!list) {
        list = [];
        map.set(key, list);
      }
      list.push(card);
    };

    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      addToMap(cardsById, c.id, c);
      addToMap(cardsByExpansion, c.expansion, c);
      const tags = getCardTags(c);
      for (let t = 0; t < tags.length; t++) {
        addToMap(cardsByTag, tags[t], c);
      }
    }

    const collectItemInto = (item: any, out: Set<Card>, isPremium = false) => {
      if (isPremium) {
        const byId = cardsById.get(item.id);
        if (byId) for (const c of byId) out.add(c);
        return;
      }
      if (item.id === 'COL02' || item.isGiant) {
        const tagged = cardsByTag.get('giant');
        if (tagged) for (const c of tagged) out.add(c);
        return;
      }
      if (item.id === 'COL08') {
        const tagged = cardsByTag.get('serial');
        if (tagged) for (const c of tagged) out.add(c);
        return;
      }
      if (item.id === 'COL05') {
        const tagged = cardsByTag.get('event');
        if (tagged) for (const c of tagged) out.add(c);
        return;
      }
      if (item.id === 'COL06') {
        const tagged = cardsByTag.get('tournament');
        if (tagged) for (const c of tagged) out.add(c);
        return;
      }
      if (item.id === 'COL07') {
        const tagged = cardsByTag.get('judge');
        if (tagged) for (const c of tagged) out.add(c);
        return;
      }

      const byId = cardsById.get(item.id);
      if (byId) for (const c of byId) out.add(c);

      const byExp = cardsByExpansion.get(item.id);
      if (byExp) for (const c of byExp) out.add(c);

      const extraIds = EXTRA_SET_CARDS[item.id];
      if (extraIds) {
        for (const id of extraIds) {
          const found = cardsById.get(id);
          if (found) for (const c of found) out.add(c);
        }
      }

      const packIds = PACK_ARRAYS[item.id];
      if (packIds) {
        for (const id of packIds) {
          const found = cardsById.get(id);
          if (found) for (const c of found) out.add(c);
        }
      }

      if (item.id.startsWith('FB') && !['FB10', 'FB11', 'FB12'].includes(item.id)) {
        const relIds = PACK_ARRAYS[`FP_RELEASE_${item.id}`];
        if (relIds) {
          for (const id of relIds) {
            const found = cardsById.get(id);
            if (found) for (const c of found) out.add(c);
          }
        }
      }

      if (item.id === 'SB01') {
        const sbIds = PACK_ARRAYS['RE_SB01_FOLDER'];
        if (sbIds) {
          for (const id of sbIds) {
            const found = cardsById.get(id);
            if (found) for (const c of found) out.add(c);
          }
        }
      }

      if (item.subItems) {
        for (const sub of item.subItems) {
          collectItemInto(sub, out, false);
        }
      }
    };

    // 1. Resolve groups & individual sets in O(1) per lookup
    for (const group of currentGroups) {
      const groupSet = new Set<Card>();
      const isPremium = group.category === 'Premium' || group.category === 'Special';

      for (const item of group.items) {
        const itemSet = new Set<Card>();
        collectItemInto(item, itemSet, isPremium);
        const rawItemCards = Array.from(itemSet);
        const hasSubItems = Boolean(item.subItems && item.subItems.length > 0);
        const itemCards = hasSubItems
          ? rawItemCards
          : filterCoreSetCards(rawItemCards, {
              setId: item.id,
              isVirtual: isVirtualSet(item.id),
              getTags: getCardTags,
              extraSetIds: EXTRA_SET_CARDS_SETS[item.id],
            });
        setMap.set(item.id, itemCards);

        // Group union uses standard (non-premium-restricted) matching for subMap
        if (isPremium) {
          collectItemInto(item, groupSet, false);
        } else {
          for (const c of itemCards) groupSet.add(c);
        }

        if (item.subItems) {
          for (const sub of item.subItems) {
            const subItemSet = new Set<Card>();
            collectItemInto(sub, subItemSet, false);
            const rawSubCards = Array.from(subItemSet);
            const subCards = filterCoreSetCards(rawSubCards, {
              setId: sub.id,
              isVirtual: isVirtualSet(sub.id),
              getTags: getCardTags,
              extraSetIds: EXTRA_SET_CARDS_SETS[sub.id],
            });
            setMap.set(sub.id + '_sub', subCards);
          }
        }
      }

      subMap.set(group.category, Array.from(groupSet));
    }

    // 2. Resolve top-level categories by unioning their already-indexed groups
    for (const cat of currentCategories) {
      if (cat.id === 'energy-markers') {
        catMap.set(cat.id, cardsByExpansion.get(gameType === 'fusion' ? 'ENM_FW' : 'ENM') || []);
        continue;
      }
      const catSet = new Set<Card>();
      const subCategoriesList = cat.categories || [];
      for (const subCat of subCategoriesList) {
        const subCards = subMap.get(subCat);
        if (subCards) {
          for (const c of subCards) catSet.add(c);
        }
      }
      catMap.set(cat.id, Array.from(catSet));
    }

    return { catMap, subMap, setMap };
  }, [cards, currentCategories, currentGroups, gameType]);
  const [isInventoryLoading, setIsInventoryLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [renderCount, setRenderCount] = useState(0); // 0 means not chunking or done
  const [isRendering, setIsRendering] = useState(false);
  const [wantsSearchQuery, setWantsSearchQuery] = useState('');
  const [wantsFilterExpansion, setWantsFilterExpansion] = useState('Todos');
  const [wantsFilterColor, setWantsFilterColor] = useState('Todos');
  const [wantsFilterRarity, setWantsFilterRarity] = useState('Todos');
  const [wantsSearchLimit, setWantsSearchLimit] = useState(15);
  const [isWantsCreateModalOpen, setIsWantsCreateModalOpen] = useState(false);
  const [newWantsListName, setNewWantsListName] = useState('');
  const [newWantsListDescription, setNewWantsListDescription] = useState('');
  const [isExportingImage, setIsExportingImage] = useState(false);
  const [isWantsSearchExpanded, setIsWantsSearchExpanded] = useState(false);
  const [wantsHideAcquired, setWantsHideAcquired] = useState(false);

  useEffect(() => {
    setWantsSearchLimit(15);
  }, [wantsSearchQuery, wantsFilterExpansion, wantsFilterColor, wantsFilterRarity]);

  const allAvailableRarities = useMemo(() => {
    return ['Todos', ...Array.from(new Set(cards.map(c => c.rarity).filter(Boolean)))];
  }, [cards]);

  const allAvailableColors = useMemo(() => {
    return ['Todos', ...Array.from(new Set(cards.map(c => c.color).filter(Boolean)))];
  }, [cards]);

  const allAvailableExpansions = useMemo(() => {
    const list: { id: string; label: string }[] = [{ id: 'Todos', label: lang === 'es' ? 'Todas las Colecciones' : 'All Expansions' }];
    currentGroups.forEach(group => {
      group.items.forEach(item => {
        list.push({ id: item.id, label: item.label });
        if (item.subItems) {
          item.subItems.forEach(sub => {
            list.push({ id: sub.id, label: `  ${sub.label}` });
          });
        }
      });
    });
    return list;
  }, [currentGroups, lang]);

  const wantsSearchResults = useMemo(() => {
    const trimmedQuery = wantsSearchQuery.trim();
    const queryActive = trimmedQuery.length > 0;
    const filterExpansionActive = wantsFilterExpansion !== 'Todos';
    const filterColorActive = wantsFilterColor !== 'Todos';
    const filterRarityActive = wantsFilterRarity !== 'Todos';

    const q = trimmedQuery.toLowerCase();
    const normalize = (str: string) => (str || "").toLowerCase().replace(/[^a-z0-9]/g, '');
    const nq = normalize(trimmedQuery);

    return cards.filter(card => {
      if (queryActive) {
        const cardNameMatches = card.name && (card.name.toLowerCase().includes(q) || normalize(card.name).includes(nq));
        const cardNumberMatches = card.cardNumber && (card.cardNumber.toLowerCase().includes(q) || normalize(card.cardNumber).includes(nq));
        const cardIdMatches = card.id && card.id.toLowerCase().includes(q);

        if (!cardNameMatches && !cardNumberMatches && !cardIdMatches) {
          return false;
        }
      }

      if (filterExpansionActive) {
        if (wantsFilterExpansion === 'COL02') {
          if (card.expansion !== 'COL02') return false;
        } else if (PACK_ARRAYS[wantsFilterExpansion]) {
          if (!PACK_ARRAYS[wantsFilterExpansion].includes(card.id)) return false;
        } else {
          let matchesExp = card.expansion === wantsFilterExpansion || (typeof EXTRA_SET_CARDS !== 'undefined' && EXTRA_SET_CARDS[wantsFilterExpansion] && EXTRA_SET_CARDS[wantsFilterExpansion].includes(card.id));
          if (gameType === 'fusion') {
            if (wantsFilterExpansion.startsWith('FB') && !['FB10', 'FB11', 'FB12'].includes(wantsFilterExpansion) && PACK_ARRAYS[`FP_RELEASE_${wantsFilterExpansion}`]?.includes(card.id)) matchesExp = true;
            if (wantsFilterExpansion === 'SB01' && PACK_ARRAYS['RE_SB01_FOLDER']?.includes(card.id)) matchesExp = true;
          }
          if (!matchesExp && gameType === 'fusion' && (wantsFilterExpansion.startsWith('FB') || wantsFilterExpansion.startsWith('FS') || wantsFilterExpansion.startsWith('SB'))) {
            if (card.cardNumber?.split('_')[0].startsWith(wantsFilterExpansion + '-')) {
              matchesExp = true;
            }
          }
          if (!matchesExp) return false;
        }
      }

      if (filterColorActive) {
        if (!card.color || card.color.toLowerCase() !== wantsFilterColor.toLowerCase()) {
          return false;
        }
      }

      if (filterRarityActive) {
        const cleanCardRarity = (card.rarity || "").replace(/\*/g, '');
        const cleanFilterRarity = (wantsFilterRarity || "").replace(/\*/g, '');
        if (cleanCardRarity.toLowerCase() !== cleanFilterRarity.toLowerCase()) {
          return false;
        }
      }

      return true;
    });
  }, [cards, wantsSearchQuery, wantsFilterExpansion, wantsFilterColor, wantsFilterRarity, gameType]);

  const hasWantsActiveSearch = useMemo(() => {
    return wantsSearchQuery.trim().length > 0 || wantsFilterExpansion !== 'Todos' || wantsFilterColor !== 'Todos' || wantsFilterRarity !== 'Todos';
  }, [wantsSearchQuery, wantsFilterExpansion, wantsFilterColor, wantsFilterRarity]);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [selectedVariationId, setSelectedVariationId] = useState<string | null>(null);

  useEffect(() => {
    if (selectedCard) {
      const vars = CARD_VARIATIONS[selectedCard.id];
      if (vars && vars.length > 0) {
        setSelectedVariationId(vars[0].id);
      } else {
        setSelectedVariationId(null);
      }
    } else {
      setSelectedVariationId(null);
    }
  }, [selectedCard]);

  const cardToRender = useMemo(() => {
    if (!selectedCard) return null;
    if (selectedVariationId) {
      const vars = CARD_VARIATIONS[selectedCard.id];
      const selectedVar = vars?.find(v => v.id === selectedVariationId);
      if (selectedVar) {
        if (selectedVar.id.endsWith('_var_foil')) {
          return {
            ...selectedCard,
            isFoil: selectedVar.isFoil,
            rarity: selectedVar.isFoil ? `${selectedCard.rarity} FOIL` : selectedCard.rarity
          };
        } else if (selectedVar.id !== selectedCard.id) {
          return {
            ...selectedCard,
            id: selectedVar.id,
            imageUrl: selectedVar.imageUrl || selectedCard.imageUrl,
            backImageUrl: selectedVar.backImageUrl || selectedCard.backImageUrl,
            rarity: selectedVar.rarity || 'PR',
            isFoil: selectedVar.isFoil
          };
        }
      }
    }
    return selectedCard;
  }, [selectedCard, selectedVariationId]);
  const [isExpanded, setIsExpanded] = useState(true);
  const [isFabOpen, setIsFabOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [selectedCardIds, setSelectedCardIds] = useState<Set<string>>(new Set());
  const [bulkQuantity, setBulkQuantity] = useState(1);
  const [bulkVariantLabelEn, setBulkVariantLabelEn] = useState<string>('Normal');

  const commonVariants = useMemo(() => {
    if (selectedCardIds.size === 0) return [];
    let currentCommon: Record<'es' | 'en', string>[] | null = null;
    
    for (const cardId of selectedCardIds) {
      const variations = CARD_VARIATIONS[cardId] || [{ id: cardId, label: { es: 'Normal', en: 'Normal' }, isFoil: false }];
      
      if (currentCommon === null) {
        currentCommon = variations.map(v => v.label);
      } else {
        const variationLabels = variations.map(v => v.label.en);
        currentCommon = currentCommon.filter(c => variationLabels.includes(c.en));
      }
    }
    
    return currentCommon || [];
  }, [selectedCardIds]);

  useEffect(() => {
    if (commonVariants.length > 0 && !commonVariants.some(v => v.en === bulkVariantLabelEn)) {
      setBulkVariantLabelEn(commonVariants[0].en);
    }
  }, [commonVariants, bulkVariantLabelEn]);
  const [isSyncing, setIsSyncing] = useState(false);
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);

  const handleLongPress = useCallback((cardId: string) => {
    setIsMultiSelectMode(true);
    setSelectedCardIds(prev => {
      const newSelected = new Set(prev);
      newSelected.add(cardId);
      return newSelected;
    });
  }, []);

  const toggleCardSelection = useCallback((cardId: string) => {
    setSelectedCardIds(prev => {
      const newSelected = new Set(prev);
      if (newSelected.has(cardId)) {
        newSelected.delete(cardId);
        if (newSelected.size === 0) {
          setTimeout(() => setIsMultiSelectMode(false), 0);
        }
      } else {
        newSelected.add(cardId);
      }
      return newSelected;
    });
  }, []);


  const handleBulkUpdate = async (action?: 'add' | 'delete') => {
    if (selectedCardIds.size === 0 || !user || isQuotaExceeded) return;
    
    setIsSyncing(true);
    try {
      const batch = writeBatch(db);
      const now = serverTimestamp();
      const updatedBaseCardIds = Array.from(selectedCardIds);
      
      let newInventory = [...inventory];

      // Determine the specific variation ID for each selected base card
      const getTargetId = (baseId: string) => {
        if (!bulkVariantLabelEn) return baseId;
        const variations = CARD_VARIATIONS[baseId];
        if (variations) {
          const match = variations.find(v => v.label.en === bulkVariantLabelEn);
          if (match) return match.id;
        }
        return baseId; // Fallback
      };

      const updatedCardIds = updatedBaseCardIds.map(getTargetId);

      // Determine if this is a deletion
      const isDeletion = action === 'delete' || (
        action === undefined &&
        collectionGoal === 'collector' && 
        updatedCardIds.every(id => {
          const item = inventory.find(i => i.cardId === id);
          return item && item.quantity >= 1;
        })
      );
      
      for (const cardId of updatedCardIds) {
        // Find ALL items matching this card ID to handle duplicates properly
        const matchingItems = inventory.filter(i => i.cardId === cardId);
        
        if (isDeletion) {
          // Delete all matching documents to fully unmark and clear duplicates
          matchingItems.forEach(item => {
            const docRef = doc(db, 'inventory', item.id);
            batch.delete(docRef);
            newInventory = newInventory.filter(i => i.id !== item.id);
          });
        } else {
          const qty = collectionGoal === 'player' ? bulkQuantity : 1;
          
          if (matchingItems.length > 0) {
            // Update the first matching document
            const primaryItem = matchingItems[0];
            const docRef = doc(db, 'inventory', primaryItem.id);
            batch.update(docRef, { 
              quantity: qty,
              updatedAt: now 
            });
            
            const index = newInventory.findIndex(i => i.id === primaryItem.id);
            if (index > -1) newInventory[index].quantity = qty;

            // Delete any extra duplicates to keep the database and local state perfectly clean
            for (let k = 1; k < matchingItems.length; k++) {
              const duplicateItem = matchingItems[k];
              const dupRef = doc(db, 'inventory', duplicateItem.id);
              batch.delete(dupRef);
              newInventory = newInventory.filter(i => i.id !== duplicateItem.id);
            }
          } else {
            // If not exists, create new doc
            const newDocRef = doc(collection(db, 'inventory'));
            batch.set(newDocRef, {
              cardId,
              ownerId: user.uid,
              quantity: qty,
              addedAt: now
            });
            // We don't add to local newInventory here because onSnapshot will deliver it
          }
        }
      }

      if (!isDeletion && updatedCardIds.length > 0) {
        const bulkQtyVal = collectionGoal === 'player' ? bulkQuantity : 1;
        const nextInvMap = new Map<string, number>(exactInventoryMap);
        updatedCardIds.forEach(cid => nextInvMap.set(cid, bulkQtyVal));
        evaluateCelebration(updatedCardIds, exactInventoryMap, nextInvMap, true);
      }

      setInventory(newInventory);
      setIsMultiSelectMode(false);
      setSelectedCardIds(new Set());
      setBulkQuantity(1);

      await batch.commit();
      
      // Calculate true unique cards based on unique cardId counts, handling any duplicate records safely
      const uniqueCardIds = new Set(newInventory.filter(i => i.quantity > 0).map(i => i.cardId));
      const uniqueCards = uniqueCardIds.size;
      const totalCards = newInventory.reduce((sum, i) => sum + i.quantity, 0);
      
      updateDoc(doc(db, 'users', user.uid), {
        uniqueCards,
        totalCards,
        lastStatsUpdate: serverTimestamp()
      }).catch(err => console.error("Failed to update user stats post-bulk:", err));
      
      console.log(`[BulkUpdate] Successfully synced ${updatedCardIds.length} cards.`);
    } catch (error) {
      console.error("Error in bulk update:", error);
      handleFirestoreError(error, OperationType.WRITE, 'inventory_bulk');
    } finally {
      setIsSyncing(false);
    }
  };

  const syncItemToFirestore = async (cardId: string, quantity: number) => {
    if (!user || isQuotaExceeded) return;
    // This is now predominantly a fallback or for single updates.
    // Optimal usage should favor handleUpdateQuantity or handleBulkUpdate.
    try {
      const existingItem = inventory.find(i => i.cardId === cardId);
      if (existingItem) {
        await updateDoc(doc(db, 'inventory', existingItem.id), { 
          quantity,
          updatedAt: serverTimestamp()
        });
      } else {
        // Double check with server only if really necessary, 
        // but typically inventory state from onSnapshot is enough.
        await addDoc(collection(db, 'inventory'), {
          cardId,
          ownerId: user.uid,
          quantity,
          addedAt: serverTimestamp()
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `inventory/${cardId}`);
    }
  };

  const [isChangelogModalOpen, setIsChangelogModalOpen] = useState(false);
  const [showChangelogOnEntry, setShowChangelogOnEntry] = useState(false);
  const [changelogEntries, setChangelogEntries] = useState<ChangelogEntry[]>([]);

  useEffect(() => {
    if ((showChangelogOnEntry || isChangelogModalOpen) && changelogEntries.length === 0) {
      import('./config/changelog').then((mod) => setChangelogEntries(mod.CHANGELOG));
    }
  }, [showChangelogOnEntry, isChangelogModalOpen, changelogEntries.length]);
  const [isCommunityModalOpen, setIsCommunityModalOpen] = useState(false);
  const [totalUsersCount, setTotalUsersCount] = useState<number | null>(null);

  // Fetch total users for admin
  useEffect(() => {
    if (user?.email === 'anulix1983@gmail.com') {
      let isMounted = true;
      let retryTimer: ReturnType<typeof setTimeout> | null = null;

      const fetchTotalUsers = async (attempt = 1) => {
        try {
          const coll = collection(db, 'users');
          const snapshot = await getCountFromServer(coll);
          if (isMounted) {
            setTotalUsersCount(snapshot.data().count);
          }
        } catch (error: any) {
          const isNetworkError = 
            error?.code === 'unavailable' || 
            error?.message?.includes('offline') || 
            error?.message?.includes('Connection failed') ||
            error?.message?.includes('backend');

          if (isNetworkError && attempt <= 3) {
            retryTimer = setTimeout(() => {
              if (isMounted) {
                fetchTotalUsers(attempt + 1);
              }
            }, 2500 * attempt);
            return;
          }
          console.warn("Could not fetch total users count:", error?.message || error);
        }
      };

      fetchTotalUsers();

      return () => {
        isMounted = false;
        if (retryTimer) clearTimeout(retryTimer);
      };
    }
  }, [user]);

  // Initialize Google Analytics on app mount
  useEffect(() => {
    initGA();
  }, []);

  // Check changelog visibility on entry
  useEffect(() => {
    const lastSeenVersion = safeStorage.getItem('lastSeenVersion');
    const isNewVersion = lastSeenVersion !== APP_VERSION;

    if (user) {
      if (isNewVersion) {
        setShowChangelogOnEntry(true);
      } else {
        // If not showing changelog, check if we should show the community modal (once a week)
        const lastCommunityModalSeen = safeStorage.getItem('lastCommunityModalSeen');
        const now = Date.now();
        const ONE_WEEK = 7 * 24 * 60 * 60 * 1000;
        
        if (!lastCommunityModalSeen || (now - parseInt(lastCommunityModalSeen) > ONE_WEEK)) {
          setIsCommunityModalOpen(true);
        }
      }
    }
  }, [user]);

  // Dynamic SEO Title & Meta Description update
  useEffect(() => {
    let title = 'DBSCG Tracker | Colección Dragon Ball Super';
    let description = '';
    const formatName = gameType === 'fusion' ? 'Fusion World' : 'Masters';

    if (lang === 'es') {
      switch (activeTab) {
        case 'home':
          title = 'Inicio | DBSCG Tracker - Tu Álbum de Dragon Ball Super';
          description = `Bienvenido al tracker de Dragon Ball Super Card Game. Organiza y gestiona tu colección de cartas para ${formatName} y Masters en español e inglés.`;
          break;
        case 'collection':
          title = `${formatName} Colección | DBSCG Tracker - Álbum de Cartas`;
          description = `Explora y actualiza las cartas en tu binder de la colección ${formatName}. Revisa tu nivel de progreso, porcentaje completado y cartas faltantes.`;
          break;
        case 'wants':
          title = 'Lista de Deseos (Wants) | DBSCG Tracker';
          description = `Gestiona tus listas de wants, prioriza las cartas que te faltan en tu mazo de Dragon Ball Super Card Game y compártelo con tus amigos.`;
          break;
        case 'search':
          title = 'Buscador de Cartas Dragon Ball Super | DBSCG Tracker';
          description = `Busca rápidamente cartas de Dragon Ball Super (Fusion World y Masters). Filtra por color, rareza, expansión, tipo o poder en segundos.`;
          break;
        case 'stats':
          title = 'Estadísticas de Colección | DBSCG Tracker';
          description = `Observa gráficos interactivos del progreso de tu colección, distribución de rarezas, porcentajes por colores de tus cartas de Dragon Ball Super.`;
          break;
        case 'profile':
          title = 'Tu Perfil de Coleccionista | DBSCG Tracker';
          description = `Gestiona tus preferencias de coleccionista o jugador de mazo, revisa tu cuenta y apoya el proyecto DBSCG Tracker.`;
          break;
        default:
          title = 'DBSCG Tracker | Dragon Ball Super Card Game';
          description = `Lleva el control de tu colección del juego de cartas de Dragon Ball Super (Fusion World y Masters).`;
      }
    } else {
      switch (activeTab) {
        case 'home':
          title = 'Home | DBSCG Tracker - Track Your Dragon Ball Super Binder';
          description = `Welcome to the premier DBSCG companion. Organize and checklist your card collection for both ${formatName} and Masters formats.`;
          break;
        case 'collection':
          title = `${formatName} Collection | DBSCG Tracker - Card Binder Checklist`;
          description = `Browse and check off your ${formatName} card collection. Monitor your progress trackers, binder filling rate, and missing cards easily.`;
          break;
        case 'wants':
          title = 'My Want Lists | DBSCG Tracker - Wishlist';
          description = `Manage your personal want lists. Prioritize missing singles for your custom decks and collection goals in Dragon Ball Super TCG.`;
          break;
        case 'search':
          title = 'Dragon Ball Super Card Search | DBSCG Tracker Finder';
          description = `Fast searchable database of Dragon Ball Super Card Game cards. Filter by color, power, energy, type, or specific expansion sets.`;
          break;
        case 'stats':
          title = 'Collection Charts & Stats | DBSCG Tracker';
          description = `Analyze interactive charts of your DBSCG card binder. View rarity distribution, color progression, and playset targets progress.`;
          break;
        case 'profile':
          title = 'Collector Profile | DBSCG Tracker';
          description = `Configure your profile preferences, custom targets (playset vs collection binder), and manage your account.`;
          break;
        default:
          title = 'DBSCG Tracker | Dragon Ball Super Card Game Collection Companion';
          description = `Durable and intuitive album companion to track details, promos, alternate arts, and sets of Dragon Ball Super TCG.`;
      }
    }

    if (title) {
      document.title = title;
    }

    if (description) {
      let metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute('content', description);
      } else {
        metaDesc = document.createElement('meta');
        metaDesc.setAttribute('name', 'description');
        metaDesc.setAttribute('content', description);
        document.head.appendChild(metaDesc);
      }

      let ogDesc = document.querySelector('meta[property="og:description"]');
      if (ogDesc) {
        ogDesc.setAttribute('content', description);
      }
      let ogTitle = document.querySelector('meta[property="og:title"]');
      if (ogTitle) {
        ogTitle.setAttribute('content', title);
      }
    }

    // Track active tab and game format views in GA4
    trackPageView(activeTab, gameType);
  }, [lang, activeTab, gameType]);

  const markChangelogAsSeen = () => {
    const wasShownOnEntry = showChangelogOnEntry;
    safeStorage.setItem('lastSeenVersion', APP_VERSION);
    setShowChangelogOnEntry(false);
    setIsChangelogModalOpen(false);
    
    // Show community message after changelog on entry if it's been more than a week
    const lastCommunityModalSeen = safeStorage.getItem('lastCommunityModalSeen');
    const now = Date.now();
    const ONE_WEEK = 7 * 24 * 60 * 60 * 1000;
    
    if (wasShownOnEntry && (!lastCommunityModalSeen || (now - parseInt(lastCommunityModalSeen) > ONE_WEEK))) {
      setIsCommunityModalOpen(true);
    }
  };
  const [isExpansionSheetOpen, setIsExpansionSheetOpen] = useState(false);

  const closeCommunityModal = () => {
    safeStorage.setItem('lastCommunityModalSeen', Date.now().toString());
    setIsCommunityModalOpen(false);
  };

  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [isSendingFeedback, setIsSendingFeedback] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => {
    const saved = safeStorage.getItem('cardViewMode');
    return saved === 'list' ? 'list' : 'grid';
  });
  useEffect(() => {
    safeStorage.setItem('cardViewMode', viewMode);
  }, [viewMode]);
  const [gridDensity, setGridDensity] = useState<GridDensity>(() => {
    const saved = safeStorage.getItem('gridDensity');
    return (saved === 'large' || saved === 'compact' || saved === 'normal') ? saved : 'normal';
  });
  useEffect(() => {
    safeStorage.setItem('gridDensity', gridDensity);
  }, [gridDensity]);
  const getCardGridClass = useCallback((density: GridDensity) => {
    if (density === 'large') return 'grid grid-cols-3 sm:grid-cols-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 relative pb-8';
    if (density === 'compact') return 'grid grid-cols-5 sm:grid-cols-6 md:grid-cols-7 lg:grid-cols-9 xl:grid-cols-10 gap-2 relative pb-8';
    return 'grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-7 xl:grid-cols-8 gap-3 relative pb-8';
  }, []);
  const [isDesktop, setIsDesktop] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : false));
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const setHeaderRef = useRef<HTMLDivElement | null>(null);
  const [isSetHeaderSticky, setIsSetHeaderSticky] = useState(false);
  const [collectionAltMode, setCollectionAltMode] = useState<AltFilterMode>('all');
  const [searchAltMode, setSearchAltMode] = useState<AltFilterMode>('all');
  const activeAltMode = activeTab === 'search' ? searchAltMode : collectionAltMode;
  const setActiveAltMode = activeTab === 'search' ? setSearchAltMode : setCollectionAltMode;
  const [currentCollectionCategory, setCurrentCollectionCategory] = useState<string | null>(null);
  const [currentCollectionSubCategory, setCurrentCollectionSubCategory] = useState<string | null>(null);
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const [collectionGoal, setCollectionGoal] = useState<'collector' | 'player'>(() => {
    const saved = safeStorage.getItem('collectionGoal');
    return (saved as 'collector' | 'player') || 'collector';
  });
  const [hasSetGoal, setHasSetGoal] = useState(() => {
    return safeStorage.getItem('hasSetGoal') === 'true';
  });

  const [hasCompletedTutorial, setHasCompletedTutorial] = useState(() => {
    return safeStorage.getItem('tutorialStep') === 'completed';
  });

  const [userAchievements, setUserAchievements] = useState<UserAchievement[]>([]);
  const userAchievementsRef = useRef<UserAchievement[]>([]);
  
  useEffect(() => {
    userAchievementsRef.current = userAchievements;
  }, [userAchievements]);
  const [unlockedAchievement, setUnlockedAchievement] = useState<QueuedAchievement | null>(null);
  const [unlockedQueue, setUnlockedQueue] = useState<QueuedAchievement[]>([]);
  const [newAchievementsCount, setNewAchievementsCount] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const processedAchievementIds = useRef<Set<string>>(new Set());
  const achievementsLoaded = useRef(false);
  const failedWrites = useRef<Set<string>>(new Set());

  // Achievement queue processor
  const handleAchievementDismiss = useCallback(() => {
    setUnlockedAchievement(null);
  }, []);

  useEffect(() => {
    if (unlockedQueue.length > 5) {
      const collapsedCount = unlockedQueue.length + (unlockedAchievement ? 1 : 0);
      unlockedQueue.forEach(item => {
        const tierKey = item.tier !== undefined ? `${item.def.id}_tier_${item.tier}` : item.def.id;
        localStorage.setItem(`seen_ach_${tierKey}`, 'true');
        const userAch = userAchievements.find(a => a.achievementId === item.def.id);
        if (userAch && !userAch.isSeen) {
          updateDoc(doc(db, 'achievements', userAch.id), { isSeen: true })
            .catch((err) => handleFirestoreError(err, OperationType.UPDATE, `achievements/${userAch.id}`));
        }
      });
      setUnlockedAchievement(null);
      setUnlockedQueue([]);
      setNewAchievementsCount(prev => prev + collapsedCount);
      return;
    }

    if (unlockedQueue.length > 0 && !unlockedAchievement) {
      const next = unlockedQueue[0];
      console.log(`[ACHIEVEMENT] Pulling from queue: ${next.def.id} (Tier: ${next.tier ?? 'N/A'})`);
      setUnlockedAchievement(next);
      setUnlockedQueue(prev => prev.slice(1));
      
      const tierKey = next.tier !== undefined ? `${next.def.id}_tier_${next.tier}` : next.def.id;
      localStorage.setItem(`seen_ach_${tierKey}`, 'true');

      // If it was marked as unseen in DB, we should mark it as seen now
      const userAch = userAchievements.find(a => a.achievementId === next.def.id);
      if (userAch && !userAch.isSeen) {
        updateDoc(doc(db, 'achievements', userAch.id), { isSeen: true })
          .then(() => console.log(`[ACHIEVEMENT] Marked as seen in DB: ${next.def.id}`))
          .catch((err) => handleFirestoreError(err, OperationType.UPDATE, `achievements/${userAch.id}`));
      }
    }
  }, [unlockedQueue, unlockedAchievement, userAchievements]);
  const [profileView, setProfileView] = useState<'main' | 'achievements' | 'turtle'>('main');

  const achievementsList = useMemo(
    () => (cardsGameType === gameType ? getAchievementsList(cards, currentGroups, gameType) : []),
    [cards, cardsGameType, currentGroups, gameType]
  );

  const currentGameUserAchievements = useMemo(() => {
    const seen = new Set<string>();
    return userAchievements.filter(ua => {
      if (achievementsList.some(def => def.id === ua.achievementId)) {
        if (!seen.has(ua.achievementId)) {
          seen.add(ua.achievementId);
          return true;
        }
      }
      return false;
    });
  }, [userAchievements, achievementsList]);

  useEffect(() => {
    safeStorage.setItem('collectionGoal', collectionGoal);
  }, [collectionGoal]);

  const DEFAULT_ALTERNATIVES = ['event', 'tournament', 'judge', 'giant', 'championship', 'ultimate-battle', 'serial', 'sleeve', 'playmat'];

  const createDefaultFilters = (expansion = 'Todos'): CardFilterState => ({
    rarities: [],
    colors: [],
    expansion,
    types: [],
    legalStatus: [],
    alternatives: DEFAULT_ALTERNATIVES,
    traits: [],
    characters: [],
    eras: [],
    owned: 'all'
  });

  useEffect(() => {
    safeStorage.setItem('hasSetGoal', hasSetGoal.toString());
  }, [hasSetGoal]);

  useEffect(() => {
    safeStorage.setItem('gameType', gameType);
    setCurrentCollectionCategory(null);
    setCurrentCollectionSubCategory(null);
    setExpandedCategories([]);
    setSearchQuery('');
    setFilters(createDefaultFilters('Todos'));
    setSearchFilters(createDefaultFilters('Todos'));
    setCollectionAltMode('all');
    setSearchAltMode('all');
    setSortBy('index');
    setActiveWantsListId(null);
    setWantsSearchQuery('');
    setWantsFilterExpansion('Todos');
    setWantsFilterColor('Todos');
    setWantsFilterRarity('Todos');
  }, [gameType]);

  const recentlyAddedCards = useMemo(() => {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    return inventory
      .filter(item => {
        if (!item.addedAt) return false;
        const addedDate = item.addedAt.toDate ? item.addedAt.toDate() : new Date(item.addedAt);
        return addedDate > sevenDaysAgo && item.quantity > 0;
      })
      .sort((a, b) => {
        const dateA = a.addedAt.toDate ? a.addedAt.toDate() : new Date(a.addedAt);
        const dateB = b.addedAt.toDate ? b.addedAt.toDate() : new Date(b.addedAt);
        return dateB - dateA;
      })
      .slice(0, 4)
      .map(item => cards.find(c => c.id === item.cardId))
      .filter((c): c is Card => !!c);
  }, [inventory, cards]);

  const [filters, setFilters] = useState<CardFilterState>(() => createDefaultFilters('Todos'));
  const [searchFilters, setSearchFilters] = useState<CardFilterState>(() => createDefaultFilters('Todos'));

  const activeFilters = activeTab === 'search' ? searchFilters : filters;
  const setActiveFilters: React.Dispatch<React.SetStateAction<CardFilterState>> = activeTab === 'search' ? setSearchFilters : setFilters;

  const [sortBy, setSortBy] = useState<SortByMode>('index');
  const deferredSearchQuery = useDeferredValue(searchQuery);

  useEffect(() => {
    setIsSearchOpen(false);
    if (activeTab === 'search') {
      setSearchQuery('');
    }
  }, [activeTab]);

  useEffect(() => {
    // Solo subimos al principio si estamos entrando en una expansión específica (vista de cartas)
    if (filters.expansion !== 'Todos') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [filters.expansion]);

  // Lightweight sticky mini-bar trigger when scrolling down long sets
  useEffect(() => {
    if (activeTab !== 'collection' || filters.expansion === 'Todos') {
      setIsSetHeaderSticky(false);
      return;
    }
    const el = setHeaderRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsSetHeaderSticky(false);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsSetHeaderSticky(!entry.isIntersecting && entry.boundingClientRect.top < 80);
      },
      { rootMargin: '-64px 0px 0px 0px', threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [activeTab, filters.expansion]);

  const [returnOrigin, setReturnOrigin] = useState<'stats' | 'achievements' | null>(null);
  const [statsViewState, setStatsViewState] = useState<{ subTab: 'overview' | 'sets' | 'ranks'; scopeId: string }>({
    subTab: 'overview',
    scopeId: 'all',
  });

  const [dragonPrefs, setDragonPrefs] = useState<DragonPrefs>(() => {
    try {
      const raw = safeStorage.getItem(`dragonPrefs_${gameType}`);
      return raw ? { ...DEFAULT_DRAGON_PREFS, ...JSON.parse(raw) } : DEFAULT_DRAGON_PREFS;
    } catch {
      return DEFAULT_DRAGON_PREFS;
    }
  });

  useEffect(() => {
    try {
      const remote = profile?.dragonPrefs?.[gameType];
      if (remote) {
        const merged = { ...DEFAULT_DRAGON_PREFS, ...remote };
        setDragonPrefs(merged);
        safeStorage.setItem(`dragonPrefs_${gameType}`, JSON.stringify(merged));
        return;
      }
      const raw = safeStorage.getItem(`dragonPrefs_${gameType}`);
      setDragonPrefs(raw ? { ...DEFAULT_DRAGON_PREFS, ...JSON.parse(raw) } : DEFAULT_DRAGON_PREFS);
    } catch {
      setDragonPrefs(DEFAULT_DRAGON_PREFS);
    }
  }, [gameType, profile?.dragonPrefs]);

  const handleUpdateDragonPrefs = useCallback((next: DragonPrefs) => {
    setDragonPrefs(next);
    safeStorage.setItem(`dragonPrefs_${gameType}`, JSON.stringify(next));
    if (user) {
      updateProfileFields({ [`dragonPrefs.${gameType}`]: next });
    }
  }, [gameType, user]);

  // Cardmarket daily EUR prices (lazy background fetch from static CDN) & portfolio history
  const [priceIndex, setPriceIndex] = useState<CardmarketPriceIndex | null>(null);
  const [portfolioHistory, setPortfolioHistory] = useState<PortfolioSnapshot[]>(() =>
    loadLocalPortfolioHistory(gameType)
  );
  const lastSavedSnapKeyRef = useRef<string>('');

  useEffect(() => {
    let alive = true;
    loadCardmarketPrices().then((idx) => {
      if (alive && idx) setPriceIndex(idx);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const local = loadLocalPortfolioHistory(gameType);
    const remote: PortfolioSnapshot[] = Array.isArray(profile?.portfolioHistory?.[gameType])
      ? profile.portfolioHistory[gameType]
      : [];
    const mergedMap = new Map<string, PortfolioSnapshot>();
    for (const s of local) if (s?.date) mergedMap.set(s.date, s);
    for (const s of remote) if (s?.date) mergedMap.set(s.date, s);
    const merged = Array.from(mergedMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-365);
    setPortfolioHistory(merged);
  }, [gameType, profile?.portfolioHistory]);

  const portfolioValuation = useMemo(
    () => evaluatePortfolioValue(cards, exactInventoryMap, priceIndex),
    [cards, exactInventoryMap, priceIndex]
  );

  useEffect(() => {
    if (isInventoryLoading || !priceIndex || cardsGameType !== gameType || portfolioValuation.totalTrend <= 0) return;
    const snapKey = `${gameType}:${portfolioValuation.totalTrend}:${portfolioValuation.totalOwnedUnique}`;
    if (lastSavedSnapKeyRef.current === snapKey) return;

    const { next, changed } = mergeAndSavePortfolioSnapshot(gameType, portfolioHistory, portfolioValuation);
    lastSavedSnapKeyRef.current = snapKey;
    if (changed) {
      setPortfolioHistory(next);
      if (user) {
        updateProfileFields({ [`portfolioHistory.${gameType}`]: next });
      }
    }
  }, [gameType, cardsGameType, isInventoryLoading, priceIndex, portfolioValuation, portfolioHistory, user]);

  const [activeCelebration, setActiveCelebration] = useState<CelebrationPayload | null>(null);
  const [celebrationsEnabled, setCelebrationsEnabled] = useState<boolean>(() => {
    try {
      return safeStorage.getItem('dbs_celebrations_enabled') !== 'false';
    } catch {
      return true;
    }
  });

  const toggleCelebrationsEnabled = useCallback((next: boolean) => {
    setCelebrationsEnabled(next);
    safeStorage.setItem('dbs_celebrations_enabled', String(next));
    if (!next) setActiveCelebration(null);
  }, []);

  const evaluateCelebration = useCallback((
    affectedCardIds: string[],
    prevInvMap: Map<string, number>,
    nextInvMap: Map<string, number>,
    isBulk: boolean
  ) => {
    if (!celebrationsEnabled || affectedCardIds.length === 0) return;

    const affectedSet = new Set(affectedCardIds);
    const primaryCard = cards.find(c => c.id === affectedCardIds[0]);

    // 1. Check if any set just crossed from <100% to 100% mastered (highest priority)
    const candidateSets: { id: string; label: string; setCards: Card[] }[] = [];
    const seenSetIds = new Set<string>();

    const tryPushSet = (setId: string, fallbackLabel?: string) => {
      if (!setId || setId === 'all' || seenSetIds.has(setId)) return;
      const setCards =
        cachedCategoryCards.setMap.get(setId + '_sub') ||
        cachedCategoryCards.setMap.get(setId) ||
        [];
      if (setCards.length === 0) return;
      if (!setCards.some(c => affectedSet.has(c.id))) return;
      seenSetIds.add(setId);
      let label = fallbackLabel || setId;
      for (const grp of currentGroups) {
        for (const item of grp.items) {
          if (item.id === setId) {
            label = item.sub ? `${item.label} — ${item.sub}` : item.label;
            break;
          }
          if (item.subItems) {
            const sub = item.subItems.find(s => s.id === setId);
            if (sub) {
              label = sub.sub ? `${sub.label} — ${sub.sub}` : sub.label;
              break;
            }
          }
        }
      }
      candidateSets.push({ id: setId, label, setCards });
    };

    if (filters.expansion && filters.expansion !== 'all') {
      tryPushSet(filters.expansion);
    }
    if (primaryCard?.expansion) {
      tryPushSet(primaryCard.expansion);
    }
    if (candidateSets.length === 0) {
      for (const grp of currentGroups) {
        for (const item of grp.items) {
          if (item.subItems && item.subItems.length > 0) {
            for (const sub of item.subItems) {
              tryPushSet(sub.id, sub.sub ? `${sub.label} — ${sub.sub}` : sub.label);
            }
          } else {
            tryPushSet(item.id, item.sub ? `${item.label} — ${item.sub}` : item.label);
          }
        }
      }
    }

    const prevDedupMap =
      collectionGoal === 'player'
        ? buildPlayerOwnedByDedupKey(cards, (id) => prevInvMap.get(id) || 0)
        : undefined;
    const nextDedupMap =
      collectionGoal === 'player'
        ? buildPlayerOwnedByDedupKey(cards, (id) => nextInvMap.get(id) || 0)
        : undefined;

    for (const candidate of candidateSets) {
      const isVirt = isVirtualSet(candidate.id);
      const before = getDeduplicatedStats(
        candidate.setCards,
        prevInvMap,
        collectionGoal,
        isVirt ? undefined : prevDedupMap
      );
      const after = getDeduplicatedStats(
        candidate.setCards,
        nextInvMap,
        collectionGoal,
        isVirt ? undefined : nextDedupMap
      );
      if (before.total > 0 && before.owned < before.total && after.owned >= after.total) {
        setActiveCelebration({
          kind: 'set_complete',
          setId: candidate.id,
          setLabel: candidate.label,
          totalCards: after.total,
          setBgUrl: SET_BG[candidate.id],
          finalCard: primaryCard
            ? {
                id: primaryCard.id,
                cardNumber: primaryCard.cardNumber,
                name: primaryCard.name,
                rarity: primaryCard.rarity,
                expansion: primaryCard.expansion,
                imageUrl: primaryCard.imageUrl,
                type: primaryCard.type,
              }
            : undefined,
          collectionGoal,
          gameType,
        });
        return;
      }
    }

    // 2. For single-card first-time additions only, check Epic / Legendary / Divine Pull
    if (!isBulk && primaryCard) {
      const prevQty = prevInvMap.get(primaryCard.id) || 0;
      const nextQty = nextInvMap.get(primaryCard.id) || 0;
      if (prevQty === 0 && nextQty > 0) {
        const tier = getEpicPullTier(primaryCard);
        if (tier) {
          setActiveCelebration({
            kind: 'pull',
            tier,
            card: {
              id: primaryCard.id,
              cardNumber: primaryCard.cardNumber,
              name: primaryCard.name,
              rarity: primaryCard.rarity,
              expansion: primaryCard.expansion,
              imageUrl: primaryCard.imageUrl,
              type: primaryCard.type,
            },
          });
        }
      }
    }
  }, [celebrationsEnabled, cards, cachedCategoryCards, currentGroups, filters.expansion, collectionGoal, gameType]);

  const handleReturnToOrigin = useCallback(() => {
    const origin = returnOrigin;
    setReturnOrigin(null);
    startTransition(() => {
      if (origin === 'stats') {
        setActiveTab('stats');
        setProfileView('main');
      } else if (origin === 'achievements') {
        setActiveTab('profile');
        setProfileView('achievements');
      }
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [returnOrigin]);

  const handleTabChange = (tabId: string) => {
    setReturnOrigin(null);
    if (tabId === 'achievements_shortcut') {
      startTransition(() => {
        setActiveTab('profile');
        setProfileView('achievements');
        setSearchQuery('');
        setIsMultiSelectMode(false);
        setSelectedCardIds(new Set());
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    startTransition(() => {
      setActiveTab(tabId);
      setSearchQuery('');
      setIsMultiSelectMode(false);
      setSelectedCardIds(new Set());
    });
  };

  const varToCardId = useMemo(() => {
    const map = new Map<string, string>();
    cards.forEach(c => {
      const vars = CARD_VARIATIONS[c.id];
      if (vars) {
        vars.forEach(v => map.set(v.id, c.id));
      }
    });
    return map;
  }, [cards]);

  const ownedCardQuantities = useMemo(() => {
    const quantities = new Map<string, number>();
    if (!cards || !inventory) return quantities;
    
    inventory.forEach(i => {
      if (i.quantity > 0) {
        const cardId = varToCardId.get(i.cardId) || i.cardId;
        quantities.set(cardId, (quantities.get(cardId) || 0) + i.quantity);
      }
    });
    return quantities;
  }, [inventory, varToCardId]);

  // Pre-normalized text search index (computed once per catalog/language load)
  const searchIndexMap = useMemo(() => {
    const expansionLabels = new Map<string, string>();
    if (currentGroups) {
      const traverse = (items: any[]) => {
        if (!items) return;
        for (const item of items) {
          const label = typeof item.label === 'string' ? item.label : (item?.label?.[lang] || '');
          expansionLabels.set(item.id, label.toLowerCase());
          if (item.subItems) traverse(item.subItems);
        }
      };
      for (const group of currentGroups) {
        if (group.items) traverse(group.items);
      }
    }

    const map = new Map<string, { lower: string; norm: string }>();
    for (const card of cards) {
      const specialCardInfo = CARD_METADATA[card.id];
      const sourceProduct = specialCardInfo?.sourceProduct || card.sourceProduct || '';
      const setName = SET_METADATA[card.expansion]?.sourceProduct || '';
      const expLabel = expansionLabels.get(card.expansion) || '';
      const lower = [
        card.name,
        card.cardNumber,
        card.id,
        sourceProduct,
        setName,
        card.character,
        card.specialTrait,
        card.era,
        card.traits,
        card.skill,
        expLabel,
      ].filter(Boolean).join(' ').toLowerCase();
      const norm = [card.name, card.cardNumber, sourceProduct, setName]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
      map.set(card.id, { lower, norm });
    }
    return map;
  }, [cards, currentGroups, lang]);

  // Shared expansion matcher so filteredCards, availableOptions, and set totals never diverge
  const buildExpansionMatcher = useCallback((expansionId: string) => {
    if (expansionId === 'Todos') {
      return (_card: Card) => true;
    }

    let expandedPackIdSet: Set<string> | null = null;
    if (PACK_ARRAYS[expansionId]) {
      const result = new Set<string>();
      const visited = new Set<string>();
      const collect = (setId: string) => {
        if (visited.has(setId)) return;
        visited.add(setId);
        const arr = PACK_ARRAYS[setId];
        if (!arr) {
          result.add(setId);
          return;
        }
        for (const id of arr) {
          if (id === setId) result.add(id);
          else collect(id);
        }
      };
      collect(expansionId);
      expandedPackIdSet = result;
    }

    // Collect nested subItem IDs if expansionId refers to a parent folder
    const subItemExpansionIds = new Set<string>();
    if (currentGroups) {
      const findSubItems = (items: any[]) => {
        for (const item of items) {
          if (item.id === expansionId && item.subItems) {
            const collectSubs = (subs: any[]) => {
              for (const s of subs) {
                subItemExpansionIds.add(s.id);
                if (PACK_ARRAYS[s.id]) {
                  PACK_ARRAYS[s.id].forEach((cid) => subItemExpansionIds.add(cid));
                }
                if (s.subItems) collectSubs(s.subItems);
              }
            };
            collectSubs(item.subItems);
            return true;
          }
          if (item.subItems && findSubItems(item.subItems)) return true;
        }
        return false;
      };
      for (const g of currentGroups) {
        if (g.items && findSubItems(g.items)) break;
      }
    }

    const activeExtraSet = EXTRA_SET_CARDS_SETS[expansionId];
    const activeFpReleaseSet = expansionId.startsWith('FB') && !['FB10', 'FB11', 'FB12'].includes(expansionId)
      ? PACK_SETS[`FP_RELEASE_${expansionId}`]
      : undefined;
    const activeSb01Set = expansionId === 'SB01' ? PACK_SETS['RE_SB01_FOLDER'] : undefined;
    const col02Set = PACK_SETS['COL02'];
    const isPrefixMatchableExpansion =
      (gameType === 'fusion' && (expansionId.startsWith('FB') || expansionId.startsWith('FS') || expansionId.startsWith('SB'))) ||
      (gameType === 'masters' && (expansionId.startsWith('BT') || expansionId.startsWith('TB') || expansionId.startsWith('DB') || expansionId.startsWith('EB')));
    const expansionDashPrefix = expansionId + '-';

    return (card: Card) => {
      const cardTags = getCardTags(card);
      const isGiant = cardTags.includes('giant');
      if (expansionId === 'COL02') return isGiant || !!col02Set?.has(card.id);
      if (expansionId === 'COL05') return cardTags.includes('event');
      if (expansionId === 'COL06') return cardTags.includes('tournament');
      if (expansionId === 'COL07') return cardTags.includes('judge');
      if (expandedPackIdSet) return expandedPackIdSet.has(card.id);
      if (expansionId === 'FP' && gameType === 'fusion') {
        return card.expansion === 'FP' || card.cardNumber.startsWith('FP-');
      }
      if (card.expansion === expansionId && !isGiant) return true;
      if (activeExtraSet?.has(card.id)) return true;
      if (activeFpReleaseSet?.has(card.id)) return true;
      if (activeSb01Set?.has(card.id)) return true;
      if (subItemExpansionIds.size > 0 && (subItemExpansionIds.has(card.expansion) || subItemExpansionIds.has(card.id))) return true;
      if (isPrefixMatchableExpansion) {
        const baseNumber = card.cardNumber.split('_')[0];
        if (baseNumber.startsWith(expansionDashPrefix)) return true;
      }
      return false;
    };
  }, [currentGroups, gameType]);

  const needsOwnedData = activeFilters.owned !== 'all' || sortBy === 'missing-first' || sortBy === 'quantity' || deferredSearchQuery.toLowerCase() === 'faltantes';

  const [includeExternalPromosInMissing, setIncludeExternalPromosInMissing] = useState(false);

  useEffect(() => {
    setIncludeExternalPromosInMissing(false);
  }, [filters.expansion, gameType]);

  const playerOwnedByDedupKey = useMemo(() => {
    if (collectionGoal !== 'player') return undefined;
    return buildPlayerOwnedByDedupKey(cards, (id) => ownedCardQuantities.get(id) || 0);
  }, [cards, ownedCardQuantities, collectionGoal]);

  const getRarityRank = useCallback((rarity: string | undefined) => {
    const r = (rarity || '').toUpperCase();
    const order = gameType === 'fusion'
      ? ['SCR**', 'SCR*', 'SCR', 'GDR', 'AGDR', 'SR*', 'SR', 'L*', 'L', 'R*', 'R', 'UC*', 'UC', 'C*', 'C', 'ST*', 'ST', 'PR*', 'PR', 'E*', 'E']
      : ['GDR', 'AGDR', 'SCR', 'SLR', 'SPR', 'SR', 'R', 'UC', 'C', 'L', 'ST', 'SD', 'EX', 'PR', 'EM'];
    const idx = order.indexOf(r);
    return idx === -1 ? 999 : idx;
  }, [gameType]);

  const filteredCards = useMemo(() => {
    // Skip expensive catalog filtering when user is not in Collection/Search card grids
    if (activeTab !== 'collection' && activeTab !== 'search') return [];
    if (activeTab === 'collection' && activeFilters.expansion === 'Todos' && !deferredSearchQuery) return [];

    const isSecretFilter = deferredSearchQuery.toLowerCase() === 'faltantes';
    const isDeluxeFilter = deferredSearchQuery.toLowerCase() === 'deluxe pack 2024 vol.1';
    const isUnionForceFilter = deferredSearchQuery.toLowerCase() === 'union force release tournament';
    const isCrossWorldsFilter = deferredSearchQuery.toLowerCase() === 'cross worlds release tournament';
    const isColossalWarfareFilter = deferredSearchQuery.toLowerCase() === 'colossal warfare release tournament';
    const isPuzzleHuntFilter = deferredSearchQuery.toLowerCase() === 'anime expo 2017' || deferredSearchQuery.toLowerCase() === 'puzzle hunt';
    const q = deferredSearchQuery.trim().toLowerCase();
    const nq = q.replace(/[^a-z0-9]/g, '');
    const hasHyphen = deferredSearchQuery.includes('-');
    const queryActive = q.length >= 2 && !isSecretFilter;

    const matchesExpansionFn = buildExpansionMatcher(activeFilters.expansion);
    const activeExtraSet = activeFilters.expansion !== 'Todos' ? EXTRA_SET_CARDS_SETS[activeFilters.expansion] : undefined;
    const isVirtual = isVirtualSet(activeFilters.expansion);
    const isMissingFilter = activeFilters.owned === 'not-owned';
    const isStandardSet =
      activeFilters.expansion !== 'Todos' &&
      !isVirtual &&
      activeFilters.expansion !== 'PR' &&
      activeFilters.expansion !== 'P' &&
      activeFilters.expansion !== 'FP';

    const rawMatched = cards.filter(card => {
      // Hide P-005_PR by default (unless puzzle hunt searched or owned)
      if (card.id === 'P-005_PR') {
        const isOwned = (exactInventoryMap?.get('P-005_PR') || 0) > 0;
        if (!isPuzzleHuntFilter && !isOwned) return false;
      }

      if (isDeluxeFilter) return card.id === 'P-593_PR' || card.id === 'P-597_PR';
      if (isUnionForceFilter) return ['BT1-010_PR', 'BT1-045_PR', 'BT1-069_PR', 'BT1-100_PR'].includes(card.id);
      if (isCrossWorldsFilter) return ['BT2-005_PR', 'BT2-045_PR', 'BT2-073_PR', 'BT2-106_PR'].includes(card.id);
      if (isColossalWarfareFilter) return ['BT4-013_PR', 'BT4-046_PR', 'BT4-076_PR', 'BT4-098_PR'].includes(card.id);

      if (activeFilters.expansion === 'Todos' && card.id.match(/_FB\d+$/)) return false;

      if (!matchesExpansionFn(card)) return false;

      if (queryActive) {
        const indexed = searchIndexMap.get(card.id);
        if (indexed) {
          const hitLower = indexed.lower.includes(q);
          const hitNorm = !hasHyphen && nq.length > 0 && indexed.norm.includes(nq);
          if (!hitLower && !hitNorm) return false;
        }
      }

      if (isSecretFilter && (ownedCardQuantities.get(card.id) || 0) > 0) return false;

      const cardTags = getCardTags(card);
      const isEvent = cardTags.includes('event');
      const isTournament = cardTags.includes('tournament');
      const isJudge = cardTags.includes('judge');
      const isGiant = cardTags.includes('giant');
      const isExplicitExtra = ALL_EXTRA_SET_CARD_IDS.has(card.id) || !!activeExtraSet?.has(card.id);

      // Option A: When viewing missing cards in a standard set, exclude external Event/Tournament/Judge/Pre-Release/
      // Championship/Serial/Anniversary reprints by default so the grid matches the exact set completion count.
      if (isMissingFilter && isStandardSet && !includeExternalPromosInMissing && !isExplicitExtra) {
        if (isExternalEventOrPromoVariant(card, cardTags)) return false;
        if (card.expansion !== activeFilters.expansion) return false;
      }

      // Handle Alt-Art filter mode (Base / +Alts / Solo Alts)
      const isAlt = isAlternative(card.id) && card.rarity !== 'SPR' && card.rarity !== 'GDR' && card.rarity !== 'AGDR';
      if (activeAltMode === 'base') {
        if (!isVirtual && !isExplicitExtra && activeFilters.expansion !== 'Todos' && isAlt) return false;
        if (activeFilters.expansion === 'Todos' && isAlt) return false;
      } else if (activeAltMode === 'only-alts') {
        const isAnyAltVariant = isAlternative(card.id) || (card.rarity && card.rarity.includes('*')) || card.rarity === 'SPR' || card.rarity === 'GDR' || card.rarity === 'AGDR';
        if (!isAnyAltVariant) return false;
      }

      // Filters from quick bar & modal
      if (activeFilters.rarities.length > 0 && !activeFilters.rarities.includes(card.rarity)) return false;
      if (activeFilters.colors.length > 0 && !activeFilters.colors.includes(card.color)) return false;

      const effectiveType = card.id.includes('_SLR') ? 'Leader Rare' : card.type;
      if (activeFilters.types.length > 0 && !activeFilters.types.includes(effectiveType)) return false;

      if (activeFilters.legalStatus.length > 0 && !(card.legalStatus && activeFilters.legalStatus.includes(card.legalStatus.toLowerCase()))) return false;

      if (activeFilters.characters.length > 0) {
        const cardCharacters = card.character?.split(/[\/\-]/).map(s => s.trim()) || [];
        if (!activeFilters.characters.some(c => cardCharacters.includes(c))) return false;
      }

      if (activeFilters.traits.length > 0) {
        const cardTraits = (card.specialTrait || card.traits)?.split(/[\/\-]/).map(s => s.trim()) || [];
        if (!activeFilters.traits.some(tr => cardTraits.includes(tr))) return false;
      }

      if (activeFilters.eras.length > 0) {
        const cardEras = card.era?.split(/[\/\-]/).map(s => s.trim()) || [];
        if (!activeFilters.eras.some(e => cardEras.includes(e))) return false;
      }

      // Ownership filter logic (unified with getDeduplicatedStats in Player mode)
      if (activeFilters.owned !== 'all') {
        const qty = ownedCardQuantities.get(card.id) || 0;
        const targetQty = getTargetQuantity(card, collectionGoal);
        if (activeFilters.owned === 'owned' && qty === 0) return false;
        if (activeFilters.owned === 'not-owned') {
          if (collectionGoal === 'player' && !isVirtual && playerOwnedByDedupKey) {
            const combinedQty = playerOwnedByDedupKey.get(getCardDedupKey(card)) || 0;
            if (combinedQty >= targetQty) return false;
          } else {
            if (qty >= targetQty) return false;
          }
        }
        if (activeFilters.owned === 'duplicates' && qty <= targetQty) return false;
      }

      // Alternatives individual filters
      if (isEvent && !activeFilters.alternatives.includes('event')) return false;
      if (isTournament && !activeFilters.alternatives.includes('tournament')) return false;
      
      if (gameType === 'masters') {
        if (isJudge && !activeFilters.alternatives.includes('judge')) return false;
        if (isGiant && !activeFilters.alternatives.includes('giant')) return false;
      } else {
        const isChampionship = cardTags.includes('championship');
        const isUltimateBattle = cardTags.includes('ultimate-battle');
        const isSerialTag = cardTags.includes('serial');
        if (isChampionship && !activeFilters.alternatives.includes('championship')) return false;
        if (isUltimateBattle && !activeFilters.alternatives.includes('ultimate-battle')) return false;
        if (isSerialTag && !activeFilters.alternatives.includes('serial')) return false;
      }

      return true;
    });

    // In Player mode "Missing" view, emit 1 canonical card per unsatisfied dedupKey (unless user explicitly wants all external promos)
    const matched =
      isMissingFilter && collectionGoal === 'player' && !isVirtual && !includeExternalPromosInMissing
        ? computeMissingCardEntries(rawMatched, {
            getQty: (id) => ownedCardQuantities.get(id) || 0,
            goal: 'player',
            externalPlayerOwnedByKey: playerOwnedByDedupKey,
            getTags: getCardTags,
            preferAltOnly: activeAltMode === 'only-alts',
          }).map((e) => e.card)
        : rawMatched;

    return matched.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);

      if (sortBy === 'rarity') {
        const diff = getRarityRank(a.rarity) - getRarityRank(b.rarity);
        if (diff !== 0) return diff;
      }

      if (sortBy === 'missing-first') {
        const aOwned =
          collectionGoal === 'player' && !isVirtual && playerOwnedByDedupKey
            ? playerOwnedByDedupKey.get(getCardDedupKey(a)) || 0
            : ownedCardQuantities.get(a.id) || 0;
        const bOwned =
          collectionGoal === 'player' && !isVirtual && playerOwnedByDedupKey
            ? playerOwnedByDedupKey.get(getCardDedupKey(b)) || 0
            : ownedCardQuantities.get(b.id) || 0;
        const aMissing = aOwned < getTargetQuantity(a, collectionGoal) ? 0 : 1;
        const bMissing = bOwned < getTargetQuantity(b, collectionGoal) ? 0 : 1;
        if (aMissing !== bMissing) return aMissing - bMissing;
      }

      if (sortBy === 'quantity') {
        const aQty = ownedCardQuantities.get(a.id) || 0;
        const bQty = ownedCardQuantities.get(b.id) || 0;
        if (aQty !== bQty) return bQty - aQty;
      }
      
      if (activeFilters.expansion !== 'Todos') {
        const aBase = a.cardNumber.split('_')[0];
        const bBase = b.cardNumber.split('_')[0];
        
        if (aBase === bBase) {
          const aIsBase = !a.cardNumber.includes('_');
          const bIsBase = !b.cardNumber.includes('_');
          if (aIsBase && !bIsBase) return -1;
          if (!aIsBase && bIsBase) return 1;
          
          const aSub = a.cardNumber.split('_')[1] || '';
          const bSub = b.cardNumber.split('_')[1] || '';
          return aSub.localeCompare(bSub, undefined, { numeric: true });
        }
        
        // Native expansion cards first
        let aIsNative = a.expansion === activeFilters.expansion;
        let bIsNative = b.expansion === activeFilters.expansion;
        if (gameType === 'fusion' && activeFilters.expansion.length > 0) {
          aIsNative = aBase.startsWith(activeFilters.expansion + '-');
          bIsNative = bBase.startsWith(activeFilters.expansion + '-');
        }
        if (aIsNative && !bIsNative) return -1;
        if (!aIsNative && bIsNative) return 1;
        
        // Special override: BT1-111 cards in BT18 should go to the end of the list
        if (activeFilters.expansion === 'BT18') {
          const aIsBt1_111 = aBase.startsWith('BT1-111');
          const bIsBt1_111 = bBase.startsWith('BT1-111');
          if (aIsBt1_111 && !bIsBt1_111) return 1;
          if (!aIsBt1_111 && bIsBt1_111) return -1;
        }

        if (activeFilters.expansion === 'ENM' || activeFilters.expansion === 'ENM_FW') {
          const getBtEmRank = (base: string) => {
            const m = base.match(/^BT(\d+)-EM/);
            return m ? parseInt(m[1], 10) : 0;
          };
          const aRank = getBtEmRank(aBase);
          const bRank = getBtEmRank(bBase);
          if (aRank !== bRank) return aRank - bRank;
        }
        return aBase.localeCompare(bBase, undefined, { numeric: true });
      }
      
      // Sort globally by baseIndex so promos group with their original card position
      const aBaseIndex = (a as any).baseIndex ?? a.index;
      const bBaseIndex = (b as any).baseIndex ?? b.index;
      
      if (aBaseIndex === bBaseIndex) {
          const aSub = a.cardNumber.split('_')[1] || '';
          const bSub = b.cardNumber.split('_')[1] || '';
          if (aSub === bSub) return a.index - b.index;
          return aSub.localeCompare(bSub, undefined, { numeric: true });
      }
      
      return aBaseIndex - bBaseIndex;
    });
  }, [cards, activeTab, deferredSearchQuery, activeFilters, activeAltMode, sortBy, collectionGoal, gameType, searchIndexMap, buildExpansionMatcher, getRarityRank, needsOwnedData ? ownedCardQuantities : null, needsOwnedData ? exactInventoryMap : null, needsOwnedData ? playerOwnedByDedupKey : null, includeExternalPromosInMissing]);

  useEffect(() => {
    if (filteredCards.length > 200) {
      setRenderCount(120);
      setIsRendering(true);
    } else {
      setRenderCount(filteredCards.length);
      setIsRendering(false);
    }
  }, [filteredCards.length, activeFilters, activeAltMode, sortBy, deferredSearchQuery, activeTab, currentCollectionCategory]);

  useEffect(() => {
    if (isRendering && renderCount < filteredCards.length) {
      const rafId = requestAnimationFrame(() => {
        setRenderCount(prev => Math.min(prev + 240, filteredCards.length));
      });
      return () => cancelAnimationFrame(rafId);
    } else if (isRendering && renderCount >= filteredCards.length) {
      setIsRendering(false);
    }
  }, [isRendering, renderCount, filteredCards.length]);

  const hasActiveFilters = useMemo(() => {
    return (
      activeFilters.rarities.length > 0 ||
      activeFilters.colors.length > 0 ||
      activeFilters.expansion !== 'Todos' ||
      activeFilters.types.length > 0 ||
      activeFilters.legalStatus.length > 0 ||
      activeFilters.owned !== 'all' ||
      activeFilters.traits.length > 0 ||
      activeFilters.characters.length > 0 ||
      activeFilters.eras.length > 0 ||
      activeAltMode !== 'all' ||
      activeFilters.alternatives.length < DEFAULT_ALTERNATIVES.length
    );
  }, [activeFilters, activeAltMode]);

  // Count active filters for the badge on the Filter button (excludes expansion when in Collection set view)
  const activeFilterBadgeCount = useMemo(() => {
    let count = 0;
    if (activeTab === 'search' && activeFilters.expansion !== 'Todos') count += 1;
    if (activeFilters.owned !== 'all') count += 1;
    if (activeAltMode !== 'all') count += 1;
    count += activeFilters.colors.length;
    count += activeFilters.rarities.length;
    count += activeFilters.types.length;
    count += activeFilters.characters.length;
    count += activeFilters.traits.length;
    count += activeFilters.eras.length;
    count += activeFilters.legalStatus.length;
    if (activeFilters.alternatives.length < DEFAULT_ALTERNATIVES.length) count += 1;
    return count;
  }, [activeFilters, activeAltMode, activeTab]);

  const globalSearchResults = useMemo(() => {
    if (deferredSearchQuery.trim().length < 2 && !hasActiveFilters) {
      if (activeFilters.expansion === 'Todos') return [];
      return filteredCards;
    }
    return filteredCards;
  }, [filteredCards, deferredSearchQuery, hasActiveFilters, activeFilters.expansion]);

  // Cards scoped to current expansion (for accurate set header progress and availableOptions)
  const scopedExpansionCards = useMemo(() => {
    if (activeTab !== 'collection' && activeTab !== 'search') return [];
    if (activeTab === 'collection' && activeFilters.expansion === 'Todos') return [];
    const matcher = buildExpansionMatcher(activeFilters.expansion);
    return cards.filter(matcher);
  }, [cards, activeTab, activeFilters.expansion, buildExpansionMatcher]);

  const currentSetHeaderStats = useMemo(() => {
    if (activeTab !== 'collection' || filters.expansion === 'Todos') return null;
    const isVirt = isVirtualSet(filters.expansion);
    const coreCards =
      cachedCategoryCards.setMap.get(filters.expansion + '_sub') ||
      cachedCategoryCards.setMap.get(filters.expansion) ||
      filterCoreSetCards(scopedExpansionCards, {
        setId: filters.expansion,
        isVirtual: isVirt,
        getTags: getCardTags,
        extraSetIds: EXTRA_SET_CARDS_SETS[filters.expansion],
      });
    const { total, owned } = getDeduplicatedStats(
      coreCards,
      exactInventoryMap,
      collectionGoal,
      isVirt ? undefined : playerOwnedByDedupKey
    );
    const pct = total > 0 ? Math.min(100, Math.round((owned / total) * 100)) : 0;
    const hiddenExternalCount = isVirt
      ? 0
      : Math.max(0, scopedExpansionCards.length - coreCards.length);
    return { total, owned, pct, rawCount: scopedExpansionCards.length, hiddenExternalCount, isVirtual: isVirt };
  }, [activeTab, filters.expansion, scopedExpansionCards, cachedCategoryCards.setMap, exactInventoryMap, collectionGoal, playerOwnedByDedupKey]);

  // Block C: Competitive sub-tabs, Wants/Haves/Planner sub-tabs, Recent sets & Send-to-Wants modal
  const [competitiveSubTab, setCompetitiveSubTab] = useState<'career' | 'turtle'>('career');
  const [wantsSubTab, setWantsSubTab] = useState<'wants' | 'haves' | 'planner'>('wants');
  const [havesSearchQuery, setHavesSearchQuery] = useState('');
  const [isSendMissingToWantsOpen, setIsSendMissingToWantsOpen] = useState(false);
  const [sendToWantsFeedback, setSendToWantsFeedback] = useState<string | null>(null);

  const openPlannerDirectly = useCallback((origin?: 'stats' | 'achievements' | null) => {
    if (origin) setReturnOrigin(origin);
    setActiveWantsListId(null);
    setWantsSubTab('planner');
    setActiveTab('wants');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const [recentSetIds, setRecentSetIds] = useState<string[]>(() => {
    try {
      const raw = safeStorage.getItem(`recentSets_${gameType}`);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.slice(0, 3) : [];
    } catch {
      return [];
    }
  });

  const handleSwitchGame = useCallback((newType: 'masters' | 'fusion') => {
    safeStorage.setItem('gameType', newType);
    safeStorage.setItem('lastGameSelectionDate', new Date().toDateString());
    if (newType === gameType) return;

    setGameType(newType);
    setCurrentCollectionCategory(null);
    setCurrentCollectionSubCategory(null);
    setExpandedCategories([]);
    setSearchQuery('');
    setFilters(createDefaultFilters('Todos'));
    setSearchFilters(createDefaultFilters('Todos'));
    setCollectionAltMode('all');
    setSearchAltMode('all');
    setSortBy('index');
    setActiveWantsListId(null);
    setWantsSearchQuery('');
    setWantsFilterExpansion('Todos');
    setWantsFilterColor('Todos');
    setWantsFilterRarity('Todos');
    setSelectedCard(null);
    setIsMultiSelectMode(false);
    setSelectedCardIds(new Set());
    setStatsViewState({ subTab: 'overview', scopeId: 'all' });
    setReturnOrigin(null);

    try {
      const raw = safeStorage.getItem(`recentSets_${newType}`);
      const parsed = raw ? JSON.parse(raw) : [];
      setRecentSetIds(Array.isArray(parsed) ? parsed.slice(0, 3) : []);
    } catch {
      setRecentSetIds([]);
    }

    const cached = PARSED_CARDS_CACHE[newType];
    if (cached) {
      setCards(cached);
      setCardsGameType(newType);
    } else {
      setCards([]);
      setCardsGameType(null);
    }
  }, [gameType]);

  const handleGameSelect = useCallback((type: 'masters' | 'fusion') => {
    handleSwitchGame(type);
    setShowGameSelector(false);
  }, [handleSwitchGame]);

  useEffect(() => {
    try {
      const raw = safeStorage.getItem(`recentSets_${gameType}`);
      const parsed = raw ? JSON.parse(raw) : [];
      setRecentSetIds(Array.isArray(parsed) ? parsed.slice(0, 3) : []);
    } catch {
      setRecentSetIds([]);
    }
  }, [gameType]);

  useEffect(() => {
    if (activeTab === 'collection' && filters.expansion !== 'Todos' && cardsGameType === gameType) {
      const expId = filters.expansion;
      const existsInGame = currentGroups.some(g => {
        const search = (items: any[]): boolean =>
          items.some(it => it.id === expId || (it.subItems && search(it.subItems)));
        return g.items ? search(g.items) : false;
      });
      if (!existsInGame) return;
      setRecentSetIds(prev => {
        const next = [expId, ...prev.filter(id => id !== expId)].slice(0, 3);
        safeStorage.setItem(`recentSets_${gameType}`, JSON.stringify(next));
        return next;
      });
    }
  }, [activeTab, filters.expansion, gameType, cardsGameType, currentGroups]);

  const openSetDirectly = useCallback((setId: string, onlyMissing = false) => {
    let parentGroupCat = '';
    let parentItemLabel = '';
    const searchInItems = (items: any[], groupCat: string, topLabel: string | null): boolean => {
      for (const item of items) {
        if (item.id === setId) {
          parentGroupCat = groupCat;
          parentItemLabel = topLabel || item.label;
          return true;
        }
        if (item.subItems && searchInItems(item.subItems, groupCat, topLabel || item.label)) {
          return true;
        }
      }
      return false;
    };
    for (const g of currentGroups) {
      if (g.items && searchInItems(g.items, g.category, null)) break;
    }

    const targetCategory = currentCategories.find(c => c.categories.includes(parentGroupCat));
    startTransition(() => {
      setActiveTab('collection');
      if (targetCategory) {
        setCurrentCollectionCategory(targetCategory.id);
        if (['Coleccionismo', 'Store Events', 'Championship'].includes(parentGroupCat)) {
          setCurrentCollectionSubCategory(parentItemLabel);
        } else {
          setCurrentCollectionSubCategory(parentGroupCat);
        }
      } else {
        setCurrentCollectionCategory(null);
        setCurrentCollectionSubCategory(null);
      }
      setIncludeExternalPromosInMissing(false);
      setFilters(onlyMissing ? { ...createDefaultFilters(setId), owned: 'not-owned' } : createDefaultFilters(setId));
      setCollectionAltMode('all');
      setSearchQuery('');
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentGroups, currentCategories]);

  const exploreStatsFilter = useCallback((patch: {
    color?: string;
    rarity?: string;
    type?: string;
    character?: string;
    era?: string;
    onlyMissing?: boolean;
  }) => {
    setReturnOrigin('stats');
    startTransition(() => {
      setActiveTab('search');
      setSearchQuery('');
      setSearchAltMode('all');
      const next = createDefaultFilters('Todos');
      if (patch.color) next.colors = [patch.color];
      if (patch.rarity) next.rarities = [patch.rarity];
      if (patch.type) next.types = [patch.type];
      if (patch.character) next.characters = [patch.character];
      if (patch.era) next.eras = [patch.era];
      if (patch.onlyMissing) next.owned = 'not-owned';
      setSearchFilters(next);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Pre-compute Dashboard "Continue collecting" & "Closest to completion" sets (only on Home tab)
  const { recentSetSummaries, almostCompleteSets } = useMemo(() => {
    if (activeTab !== 'home' || cards.length === 0 || cardsGameType !== gameType) {
      return { recentSetSummaries: [] as DashboardSetSummary[], almostCompleteSets: [] as DashboardSetSummary[] };
    }

    const leafSetMap = new Map<string, { id: string; label: string; locked?: boolean }>();
    const collectLeaves = (items: any[]) => {
      for (const item of items) {
        if (item.subItems && item.subItems.length > 0) {
          collectLeaves(item.subItems);
        } else if (item.id && !item.locked) {
          leafSetMap.set(item.id, { id: item.id, label: item.label, locked: item.locked });
        }
      }
    };
    for (const group of currentGroups) {
      if (group.items) collectLeaves(group.items);
    }

    const buildSummary = (id: string, label: string): DashboardSetSummary | null => {
      const setCards = cachedCategoryCards.setMap.get(id + '_sub') || cachedCategoryCards.setMap.get(id) || [];
      if (setCards.length === 0) return null;
      const isVirt = isVirtualSet(id);
      const { total, owned } = getDeduplicatedStats(
        setCards,
        exactInventoryMap,
        collectionGoal,
        isVirt ? undefined : playerOwnedByDedupKey
      );
      if (total === 0) return null;
      const pct = Math.min(100, Math.round((owned / total) * 100));
      const bgImage = SET_BG[id] || setCards[0]?.imageUrl;
      return { id, label, owned, total, pct, bgImage };
    };

    const recent: DashboardSetSummary[] = [];
    for (const id of recentSetIds) {
      const leaf = leafSetMap.get(id);
      if (!leaf && !cachedCategoryCards.setMap.has(id) && !cachedCategoryCards.setMap.has(id + '_sub')) continue;
      const label = leaf?.label || getExpansionName(id);
      const summary = buildSummary(id, label);
      if (summary) recent.push(summary);
    }

    const candidates: DashboardSetSummary[] = [];
    leafSetMap.forEach((leaf) => {
      if (leaf.id === 'FP' || leaf.id === 'ENM' || leaf.id === 'ENM_FW') return;
      const summary = buildSummary(leaf.id, leaf.label);
      if (summary && summary.total >= 5 && summary.pct > 0 && summary.pct < 100) {
        candidates.push(summary);
      }
    });
    candidates.sort((a, b) => b.pct - a.pct || (a.total - a.owned) - (b.total - b.owned));

    return {
      recentSetSummaries: recent.slice(0, 3),
      almostCompleteSets: candidates.slice(0, 3),
    };
  }, [activeTab, cards.length, cardsGameType, gameType, currentGroups, cachedCategoryCards, exactInventoryMap, collectionGoal, recentSetIds, playerOwnedByDedupKey, getExpansionName]);

  // All duplicate/extra cards available for trade (Haves)
  const allHavesItems = useMemo(() => {
    if (activeTab !== 'wants' || wantsSubTab !== 'haves') return [] as { card: Card; extraQty: number; totalQty: number }[];
    const q = havesSearchQuery.trim().toLowerCase();
    const list: { card: Card; extraQty: number; totalQty: number }[] = [];
    for (const card of cards) {
      const qty = ownedCardQuantities.get(card.id) || 0;
      const target = getTargetQuantity(card, collectionGoal);
      if (qty > target) {
        if (q.length >= 2) {
          const hit = card.name.toLowerCase().includes(q) || card.cardNumber.toLowerCase().includes(q) || (card.expansion || '').toLowerCase().includes(q);
          if (!hit) continue;
        }
        list.push({ card, extraQty: qty - target, totalQty: qty });
      }
    }
    return list.sort((a, b) => {
      const rDiff = getRarityRank(a.card.rarity) - getRarityRank(b.card.rarity);
      if (rDiff !== 0) return rDiff;
      return b.extraQty - a.extraQty;
    });
  }, [activeTab, wantsSubTab, havesSearchQuery, cards, ownedCardQuantities, collectionGoal, getRarityRank]);

  // Missing cards within the current filtered Collection set view (for "Send missing to Wants")
  // Unified with Option A so alt/event duplicates of satisfied cards are never sent to Wants
  const missingVisibleCardIds = useMemo(() => {
    if (activeTab !== 'collection' || filters.expansion === 'Todos') return [] as string[];
    const isVirt = isVirtualSet(filters.expansion);
    const activeExtraSet = EXTRA_SET_CARDS_SETS[filters.expansion];
    const basePool =
      !isVirt && !includeExternalPromosInMissing
        ? filteredCards.filter(
            (c) =>
              activeExtraSet?.has(c.id) ||
              (c.expansion === filters.expansion && !isExternalEventOrPromoVariant(c, getCardTags(c)))
          )
        : filteredCards;

    return computeMissingCardEntries(basePool, {
      getQty: (id) => ownedCardQuantities.get(id) || 0,
      goal: collectionGoal,
      externalPlayerOwnedByKey: isVirt ? undefined : playerOwnedByDedupKey,
      getTags: getCardTags,
      preferAltOnly: collectionAltMode === 'only-alts',
    }).map((e) => e.card.id);
  }, [activeTab, filters.expansion, filteredCards, ownedCardQuantities, collectionGoal, playerOwnedByDedupKey, includeExternalPromosInMissing, collectionAltMode]);

  const availableOptions = useMemo(() => {
    if (activeTab !== 'collection' && activeTab !== 'search') {
      return { colors: [] as string[], rarities: [] as string[], types: [] as string[], characters: [] as string[], traits: [] as string[], eras: [] as string[] };
    }
    if (activeTab === 'collection' && activeFilters.expansion === 'Todos') {
      return { colors: [] as string[], rarities: [] as string[], types: [] as string[], characters: [] as string[], traits: [] as string[], eras: [] as string[] };
    }

    const q = deferredSearchQuery.trim().toLowerCase();
    const nq = q.replace(/[^a-z0-9]/g, '');
    const hasHyphen = deferredSearchQuery.includes('-');
    const queryActive = q.length >= 2 && q !== 'faltantes';

    const expansionCards = queryActive
      ? scopedExpansionCards.filter(card => {
          const indexed = searchIndexMap.get(card.id);
          if (!indexed) return true;
          return indexed.lower.includes(q) || (!hasHyphen && nq.length > 0 && indexed.norm.includes(nq));
        })
      : scopedExpansionCards;

    const getEffectiveType = (card: Card) => {
      if (card.id.includes('_SLR')) return 'Leader Rare';
      return card.type;
    };

    const COLOR_ORDER = ['Red', 'Blue', 'Green', 'Yellow', 'Black', 'Multi', 'White'];
    let colors = Array.from(new Set(expansionCards.map(c => c.color).filter(Boolean)))
      .filter(c => gameType === 'fusion' ? (c !== 'Multi' && c !== 'None' && c !== 'Neutral') : (c !== 'None' && c !== 'Neutral'))
      .sort((a, b) => {
        const iA = COLOR_ORDER.indexOf(a);
        const iB = COLOR_ORDER.indexOf(b);
        if (iA !== -1 && iB !== -1) return iA - iB;
        if (iA !== -1) return -1;
        if (iB !== -1) return 1;
        return a.localeCompare(b);
      });

    const rarities = Array.from(new Set(expansionCards.map(c => c.rarity)))
      .filter(r => r && r !== 'EP12' && r !== 'Todos')
      .sort((a, b) => {
        const rankDiff = getRarityRank(a) - getRarityRank(b);
        if (rankDiff !== 0) return rankDiff;
        return a.localeCompare(b);
      });

    const types = Array.from(new Set(expansionCards.map(getEffectiveType).filter(Boolean)))
      .sort((a, b) => {
        if (gameType === 'fusion') {
          const typeOrder = ['Leader', 'Battle', 'Extra', 'Energy Marker'];
          const indexA = typeOrder.indexOf(a);
          const indexB = typeOrder.indexOf(b);
          if (indexA !== -1 && indexB !== -1) return indexA - indexB;
          if (indexA !== -1) return -1;
          if (indexB !== -1) return 1;
        }
        return a.localeCompare(b);
      });

    // Only compute heavy text option lists when filter sheet is open or already selected
    const needDeepLists = isFilterSheetOpen || activeFilters.characters.length > 0 || activeFilters.traits.length > 0 || activeFilters.eras.length > 0;
    const characters = needDeepLists ? Array.from(new Set(expansionCards.flatMap(c => c.character?.split(/[\/\-]/).map(s => s.trim()) || []).filter(Boolean))).sort() : [];
    const traits = needDeepLists ? Array.from(new Set(expansionCards.flatMap(c => (c.specialTrait || c.traits)?.split(/[\/\-]/).map(s => s.trim()) || []).filter(Boolean))).sort() : [];
    const eras = needDeepLists ? Array.from(new Set(expansionCards.flatMap(c => c.era?.split(/[\/\-]/).map(s => s.trim()) || []).filter(Boolean))).sort() : [];

    return { colors, rarities, types, characters, traits, eras };
  }, [activeTab, activeFilters.expansion, activeFilters.characters.length, activeFilters.traits.length, activeFilters.eras.length, scopedExpansionCards, deferredSearchQuery, searchIndexMap, gameType, getRarityRank, isFilterSheetOpen]);

  const globalStats = useMemo(() => {
    // Para el conteo deduplicado (slots de juego)
    const baseCardsMap = new Map<string, { needed: number; owned: number }>();
    // Para el conteo raw (total de cartas físicas únicas)
    let rawNeeded = 0;
    let rawOwned = 0;
    
    cards.forEach(c => {
      let baseId = c.cardNumber.split('_')[0];
      if (c.rarity === 'SPR' || c.rarity === 'GDR' || c.rarity === 'AGDR' || c.rarity === 'SCR' || c.id.includes('_SLR')) {
        baseId = `${baseId}_${c.rarity || 'SLR'}`;
      }
      const isAlt = isAlternative(c.id) && c.rarity !== 'SPR' && c.rarity !== 'GDR' && c.rarity !== 'AGDR';
      
      const target = getTargetQuantity(c, collectionGoal);
      const quantity = exactInventoryMap.get(c.id) || 0;
      const ownedValue = Math.min(quantity, target);

      // Raw stats (para el header)
      rawNeeded += target;
      rawOwned += ownedValue;

      if (!baseCardsMap.has(baseId)) {
        baseCardsMap.set(baseId, { needed: isAlt ? 0 : target, owned: ownedValue });
      } else {
        const existing = baseCardsMap.get(baseId)!;
        if (!isAlt && existing.needed === 0) existing.needed = target;
        existing.owned = Math.max(existing.owned, ownedValue);
      }
    });

    let dedupNeeded = 0;
    let dedupOwned = 0;
    baseCardsMap.forEach(v => {
      dedupNeeded += v.needed;
      dedupOwned += v.owned;
    });

    return {
      needed: dedupNeeded,
      owned: dedupOwned,
      percentage: rawNeeded > 0 ? Math.min(100, Math.round((rawOwned / rawNeeded) * 100)) : 0,
      rawNeeded,
      rawOwned
    };
  }, [cards, inventory, collectionGoal]);

  // Reset filters only if they become invalid within the active view
  useEffect(() => {
    if (activeTab !== 'collection' && activeTab !== 'search') return;
    if (activeTab === 'collection' && activeFilters.expansion === 'Todos') return;

    if (activeFilters.colors.length > 0 && availableOptions.colors.length > 0) {
      const validSelectedColors = activeFilters.colors.filter(c => availableOptions.colors.includes(c));
      if (validSelectedColors.length !== activeFilters.colors.length) {
        setActiveFilters(prev => ({ ...prev, colors: validSelectedColors }));
      }
    }
    if (activeFilters.rarities.length > 0 && availableOptions.rarities.length > 0) {
      const validSelectedRarities = activeFilters.rarities.filter(r => availableOptions.rarities.includes(r));
      if (validSelectedRarities.length !== activeFilters.rarities.length) {
        setActiveFilters(prev => ({ ...prev, rarities: validSelectedRarities }));
      }
    }
    if (activeFilters.types.length > 0 && availableOptions.types.length > 0) {
      const validSelectedTypes = activeFilters.types.filter(t => availableOptions.types.includes(t));
      if (validSelectedTypes.length !== activeFilters.types.length) {
        setActiveFilters(prev => ({ ...prev, types: validSelectedTypes }));
      }
    }
    if (activeFilters.characters.length > 0 && availableOptions.characters.length > 0) {
      const validSelectedCharacters = activeFilters.characters.filter(c => availableOptions.characters.includes(c));
      if (validSelectedCharacters.length !== activeFilters.characters.length) {
        setActiveFilters(prev => ({ ...prev, characters: validSelectedCharacters }));
      }
    }
    if (activeFilters.traits.length > 0 && availableOptions.traits.length > 0) {
      const validSelectedTraits = activeFilters.traits.filter(t => availableOptions.traits.includes(t));
      if (validSelectedTraits.length !== activeFilters.traits.length) {
        setActiveFilters(prev => ({ ...prev, traits: validSelectedTraits }));
      }
    }
    if (activeFilters.eras.length > 0 && availableOptions.eras.length > 0) {
      const validSelectedEras = activeFilters.eras.filter(e => availableOptions.eras.includes(e));
      if (validSelectedEras.length !== activeFilters.eras.length) {
        setActiveFilters(prev => ({ ...prev, eras: validSelectedEras }));
      }
    }
  }, [activeTab, availableOptions, activeFilters.expansion, activeFilters.colors.length, activeFilters.rarities.length, activeFilters.types.length, activeFilters.characters.length, activeFilters.traits.length, activeFilters.eras.length]);

  // Main card data loading logic (lazy per format, skipped on landing page)
  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const loadCards = async () => {
      const cached = PARSED_CARDS_CACHE[gameType];
      if (cached) {
        setCards(cached);
        setCardsGameType(gameType);
        return;
      }

      let combinedData = '';
      try {
        combinedData = await loadRawCatalogData(gameType);
      } catch (err) {
        console.error(`[CatalogLoader] Failed to load ${gameType} catalog:`, err);
        return;
      }
      if (cancelled) return;

      let parsedCards: (Card & { baseIndex?: number })[] = combinedData.split('\n').filter(line => line.trim()).map((line, i) => {
        const parts = line.split('\t').map(s => s?.trim() || '');
        
        let cardNumber = parts[0];
        let name = parts[1];
        let rarity = parts[2];
        let type = parts[3];
        let color = parts[4];
        let expansion = parts[5];
        let power = parts[6];
        let energy = parts[7];
        let comboEnergy = parts[8];
        let comboPower = parts[9];
        let character = undefined;
        let specialTrait = undefined;
        let era = undefined;
        let skill = undefined;

        if (parts.length >= 14) {
          character = parts[10];
          specialTrait = parts[11];
          era = parts[12];
          skill = parts[13];
        } else {
          specialTrait = parts[10];
          era = parts[11];
          skill = parts[12];
        }
        
        let backPower, backCharacter, backEra, backSpecialTrait, backSkill;
        
        const splitField = (field: string | undefined): [string | undefined, string | undefined] => {
          if (!field) return [undefined, undefined];
          const splitParts = field.split('//').map(s => s.trim());
          if (splitParts.length > 1) return [splitParts[0], splitParts[1]];
          return [field, undefined];
        };

        [power, backPower] = splitField(power);
        [character, backCharacter] = splitField(character);
        [specialTrait, backSpecialTrait] = splitField(specialTrait);
        [era, backEra] = splitField(era);
        [skill, backSkill] = splitField(skill);

        let expansionId = expansion || '';
        if (gameType === 'masters') {
          if (expansion === 'Promos' || expansion === 'PROMO') expansionId = 'FP';
          if (expansion === 'EX1') expansionId = 'EXP1';
        }

        let imageCode = cardNumber || '';
        let imageUrl = '';
        let backImageUrl = '';
        
        if (gameType === 'fusion') {
          const originalImageCode = imageCode;

          if (IMAGE_OVERRIDES[originalImageCode]) {
            imageUrl = IMAGE_OVERRIDES[originalImageCode];
            if (type === 'Leader') {
              backImageUrl = IMAGE_OVERRIDES[originalImageCode + '_b'] || '';
            }
          } else {
            // Clean image code for standard Fusion World path
            let cleanCode = imageCode.replace(/_FB\d+$/, '').replace(/_SB\d+$/, '');
            
            // Set up FW specific override map mapping
            const set_reprint_map = FW_SET_REPRINT_MAP;

          if (set_reprint_map[originalImageCode]) {
            const mapped = set_reprint_map[originalImageCode];
            if (type === 'Leader') {
              const base = mapped.split('_')[0];
              const p_suffix = mapped.split('_')[1];
              imageUrl = `https://www.dbs-cardgame.com/fw/images/cards/card/en/${base}_f_${p_suffix}.webp`;
              backImageUrl = `https://www.dbs-cardgame.com/fw/images/cards/card/en/${base}_b_${p_suffix}.webp`;
            } else {
              imageUrl = `https://www.dbs-cardgame.com/fw/images/cards/card/en/${mapped}.webp?v1`;
            }
          } else {
            // General Parallel Art Replacement
            let finalCode = cleanCode.replace(/_AA$/, '_p2').replace(/_A$/, '_p1');
            let postfix = imageCode.startsWith('FP-') || imageCode.startsWith('E-') || imageCode.startsWith('E01-') || imageCode.startsWith('E02-') || imageCode.startsWith('E03-') || expansion === 'FP' || imageCode.includes('_') ? '?v1' : '';

            if (type === 'Leader') {
              const base = cleanCode.replace(/_AA$/, '').replace(/_A$/, '');
              const p = cleanCode.includes('_AA') ? 'p2' : cleanCode.includes('_A') ? 'p1' : '';
              if (p) {
                imageUrl = `https://www.dbs-cardgame.com/fw/images/cards/card/en/${base}_f_${p}.webp`;
                backImageUrl = `https://www.dbs-cardgame.com/fw/images/cards/card/en/${base}_b_${p}.webp`;
              } else {
                imageUrl = `https://www.dbs-cardgame.com/fw/images/cards/card/en/${base}_f.webp`;
                backImageUrl = `https://www.dbs-cardgame.com/fw/images/cards/card/en/${base}_b.webp`;
              }
            } else {
              imageUrl = `https://www.dbs-cardgame.com/fw/images/cards/card/en/${finalCode}.webp${postfix}`;
            }
          }
          }
        } else {
          // Masters Image Logic
          if (IMAGE_OVERRIDES[imageCode]) {
            imageUrl = IMAGE_OVERRIDES[imageCode];
            if (type === 'Leader') {
              backImageUrl = IMAGE_OVERRIDES[imageCode + '_b'] || '';
            }
          } else {
            let finalCode = imageCode;

            // Map standard promo suffixes back to PR, as most event/judge pack generic promos are registered as _PR on the official site
            if (finalCode.includes('_SLR')) {
              if (finalCode === 'BT31-115_SLR') {
                finalCode = 'BT31-115_SPR';
              } else {
                finalCode = finalCode.replace('_SLR', '_PR');
              }
            }
            if (/_EP\d+$/.test(finalCode) || /_JP\d+$/.test(finalCode) || (/_PR\d+$/.test(finalCode) && !finalCode.startsWith('BT20-') && !finalCode.startsWith('BT24-'))) {
               finalCode = finalCode.replace(/_[A-Z]+\d+$/, '_PR');
            }
            
            // Fix Expansion Set EX 1-9 leading zeros (e.g. EX2-01 -> EX02-01)
            finalCode = finalCode.replace(/^EX([1-9])(-)/, 'EX0$1$2');
            
            // Fix Expert Deck XD 1-9 leading zeros (e.g. XD01-01 -> XD1-01)
            finalCode = finalCode.replace(/^XD0([1-9])(-)/, 'XD$1$2');

            // Clean specific suffixes that shouldn't affect image lookup
            finalCode = finalCode.replace(/_TS$/, '_PR').replace(/_W$/, '_PR').replace(/_GS$/, '').replace(/_PB01_F$/, '').replace(/_PB01$/, '');

            imageUrl = `https://www.dbs-cardgame.com/images/cardlist/cardimg/${finalCode}.png`;
            if (type === 'Leader') {
              let isSpecialPrBack = false;
              if (finalCode.endsWith('_PR') || finalCode.endsWith('_SPR')) {
                const expMatch = finalCode.match(/^(?:BT|Bt)(\d+)-/);
                const expNum = expMatch ? parseInt(expMatch[1], 10) : 0;
                if (expNum >= 24 || expNum === 18 || expNum === 20) {
                  isSpecialPrBack = true;
                }
              }
              
              if (IMAGE_OVERRIDES[imageCode + '_b']) {
                backImageUrl = IMAGE_OVERRIDES[imageCode + '_b'];
              } else if (isSpecialPrBack) {
                backImageUrl = `https://www.dbs-cardgame.com/images/cardlist/cardimg/${finalCode}_b.png`;
              } else {
                const baseCodeForBack = finalCode.split('_')[0];
                backImageUrl = `https://www.dbs-cardgame.com/images/cardlist/cardimg/${baseCodeForBack}_b.png`;
              }
            }
          }
        }

        // Fallback for Energy Markers without image
        const isEnergyMarker = imageCode.startsWith('M-') || imageCode.startsWith('E-') || imageCode.startsWith('E01-') || imageCode.startsWith('E02-') || imageCode.startsWith('E03-') || /^[EM]\d+/.test(imageCode);
        if (isEnergyMarker && !IMAGE_OVERRIDES[imageCode]) {
          // If it's a Fusion World marker, we generally have a URL pattern, but if it's Masters
          // or a non-standard Fusion one, we use the fallback.
          if (gameType !== 'fusion' || (!imageCode.startsWith('E-') && !imageCode.startsWith('E01-') && !imageCode.startsWith('E02-') && !imageCode.startsWith('E03-'))) {
            imageUrl = 'https://static.fw.dbscards.fr/cards/common/back-energy.webp';
          }
        }
        
        const legalStatusEntry = LEGAL_STATUS_MAP[cardNumber] || LEGAL_STATUS_MAP[cardNumber.split('_')[0]];
        return {
          id: cardNumber || `unknown_${i}`,
          index: i + 1,
          name: name || 'Unknown Name',
          cardNumber: cardNumber || 'Unknown',
          rarity: rarity || 'C',
          type: type || 'Battle',
          color: color || 'Red',
          expansion: expansionId || 'BT1',
          imageUrl: imageUrl,
          backImageUrl: backImageUrl,
          isFoil: ['SR', 'SPR', 'SCR', 'GDR', 'AGDR', 'RLR', 'PRW', 'LEADER RARE', 'L*', 'C*', 'UC*', 'R*', 'SR*', 'SCR*', 'SCR**'].includes(rarity) || (cardNumber || '').includes('METAL'),
          power: power,
          energy: energy,
          comboEnergy: comboEnergy,
          comboPower: comboPower,
          character: character,
          specialTrait: specialTrait,
          era: era,
          skill: skill,
          backPower: backPower,
          backCharacter: backCharacter,
          backSpecialTrait: backSpecialTrait,
          backEra: backEra,
          backSkill: backSkill,
          ...(legalStatusEntry ? { legalStatus: legalStatusEntry.status, legalDate: legalStatusEntry.date } : {}),
          ...(SET_METADATA[cardNumber] || SET_METADATA[expansionId] || {})
        } as Card & { baseIndex?: number };
      });
      
      const baseIndexMap = new Map<string, number>();
      const baseCardMap = new Map<string, Card>();
      parsedCards.forEach(card => {
        const base = card.cardNumber.split('_')[0];
        if (!card.cardNumber.includes('_') && !baseIndexMap.has(base)) {
           baseIndexMap.set(base, card.index);
           baseCardMap.set(base, card);
        }
      });
      
      parsedCards = parsedCards.map(card => {
        const base = card.cardNumber.split('_')[0];
        card.baseIndex = baseIndexMap.has(base) ? baseIndexMap.get(base) : card.index;
        
        if (card.cardNumber.includes('_') && baseCardMap.has(base)) {
          const baseCard = baseCardMap.get(base)!;
          if (!card.power) card.power = baseCard.power;
          if (!card.energy) card.energy = baseCard.energy;
          if (!card.comboEnergy) card.comboEnergy = baseCard.comboEnergy;
          if (!card.comboPower) card.comboPower = baseCard.comboPower;
          if (!card.character) card.character = baseCard.character;
          if (!card.specialTrait) card.specialTrait = baseCard.specialTrait;
          if (!card.era) card.era = baseCard.era;
          if (!card.skill) card.skill = baseCard.skill;
          if (!card.backPower) card.backPower = baseCard.backPower;
          if (!card.backCharacter) card.backCharacter = baseCard.backCharacter;
          if (!card.backSpecialTrait) card.backSpecialTrait = baseCard.backSpecialTrait;
          if (!card.backEra) card.backEra = baseCard.backEra;
          if (!card.backSkill) card.backSkill = baseCard.backSkill;
        }
        return card;
      });

      // Clear CARD_VARIATIONS only when rebuilding Masters catalog (so switching to Fusion and back keeps Masters variations intact)
      if (gameType === 'masters') {
        Object.keys(CARD_VARIATIONS).forEach(key => delete CARD_VARIATIONS[key]);
      }

      // Dynamically populate CARD_VARIATIONS for base cards in enabled expansions
      const foilEnabledExpansions = new Set(['BT3', 'TB1', 'BT4', 'TB2', 'BT5', 'BT6', 'BT7', 'BT8', 'BT9', 'DB1', 'DB2', 'DB3']);
      const foilRarityExpansions = new Set([
        'BT10', 'BT11', 'BT12', 'BT13', 'BT14', 'BT15', 'BT16', 'BT17',
        'BT18', 'BT19', 'BT20', 'BT21', 'BT22', 'Bt22', 'BT23', 'EB1'
      ]);
      const prUcRExpansions = new Set([
        'BT10', 'BT11', 'BT12', 'BT13', 'BT14', 'BT15', 'BT16', 'BT17',
        'BT18', 'BT19', 'BT20', 'BT21', 'BT22', 'Bt22', 'BT23', 'BT24',
        'BT25', 'BT26', 'BT27'
      ]);

      parsedCards.forEach(card => {
        if (!card.id.includes('_')) {
          const variationsList: CardVariation[] = [];

          // 1. Check if this card has Foil version
          const hasFoil = 
            (foilEnabledExpansions.has(card.expansion) && (card.rarity === 'C' || card.rarity === 'UC')) ||
            (foilRarityExpansions.has(card.expansion) && (card.rarity === 'C' || card.rarity === 'UC' || card.rarity === 'R')) ||
            (['P-002', 'P-003', 'P-004', 'P-005', 'P-006', 'P-007', 'P-008', 'P-009', 'P-012', 'P-013', 'P-014', 'P-015', 'P-016', 'P-017', 'P-018', 'P-019', 'P-030', 'P-031', 'P-032', 'P-033', 'P-034', 'P-035', 'P-036', 'P-037', 'P-049', 'P-050', 'P-051', 'P-052', 'P-053', 'P-054', 'P-055', 'P-056', 'P-063', 'P-064', 'P-065', 'P-066', 'P-067', 'P-077', 'P-078', 'P-079', 'P-080', 'P-081', 'P-082', 'P-083', 'P-084', 'P-095', 'P-096', 'P-097', 'P-098', 'P-099', 'P-100', 'P-101', 'P-102', 'P-112', 'P-113', 'P-114', 'P-115', 'P-116', 'P-119', 'P-120', 'P-121', 'P-122', 'P-123', 'P-124', 'P-125', 'P-126', 'P-127', 'P-128', 'P-129', 'P-130', 'P-131', 'P-132', 'P-133', 'P-138', 'P-139', 'P-140', 'P-141', 'P-142', 'P-143', 'P-144', 'P-145', 'P-146', 'P-147', 'P-148', 'P-149', 'P-150', 'P-151', 'P-152', 'P-153', 'P-154', 'P-155', 'P-156', 'P-157', 'P-158', 'P-159', 'P-160', 'P-161', 'P-162', 'P-165', 'P-166', 'P-167', 'P-168', 'P-169', 'P-170', 'P-171', 'P-172', 'P-172_PR', 'P-188', 'P-189', 'P-190', 'P-191', 'P-192', 'P-193', 'P-194', 'P-195', 'P-201', 'P-202', 'P-203', 'P-204', 'P-205', 'P-206', 'P-207', 'P-208', 'P-209', 'P-210'].includes(card.id));
          if (hasFoil) {
            variationsList.push(
               { id: card.id, label: { es: 'Normal', en: 'Normal' }, isFoil: false },
               { id: `${card.id}_var_foil`, label: { es: 'Foil', en: 'Foil' }, isFoil: true }
            );
          }

          // 2. Check if Pre-Release (_PR) checks are supported for this card
          const isPrSupported = 
            (card.expansion === 'BT6' && (card.rarity === 'C' || card.rarity === 'UC')) || 
            (card.expansion === 'BT7' && card.id !== 'BT7-083') ||
            (card.expansion === 'BT8' && (card.rarity === 'C' || card.rarity === 'UC' || card.rarity === 'R')) ||
            (card.expansion === 'BT9' && (card.rarity === 'C' || card.rarity === 'UC' || card.rarity === 'R')) ||
            (prUcRExpansions.has(card.expansion) && (card.rarity === 'UC' || card.rarity === 'R')) ||
            ['EX21-03', 'EX21-05', 'EX21-28'].includes(card.id);

          if (isPrSupported) {
            const isZsp = ['BT18-009', 'BT18-062', 'BT19-065', 'BT20-131', 'BT19-110', 'BT19-109', 'EX21-03', 'EX21-05', 'EX21-28', 'BT18-086'].includes(card.id);
            const prLabel = isZsp ? { es: 'Zenkai Series Pack', en: 'Zenkai Series Pack' } : { es: 'Pre Release', en: 'Pre Release' };

            const prCard = parsedCards.find(c => c.id === `${card.id}_PR`);
            if (prCard) {
              // If we didn't add Foil variations already, we must add the Normal base option as the starting option
              if (variationsList.length === 0) {
                variationsList.push({ id: card.id, label: { es: 'Normal', en: 'Normal' }, isFoil: false });
              }
              variationsList.push({
                id: prCard.id,
                label: prLabel,
                isFoil: false,
                imageUrl: prCard.imageUrl,
                backImageUrl: prCard.backImageUrl,
                rarity: prCard.rarity
              });
            } else if (card.expansion === 'BT8' || card.expansion === 'BT9' || prUcRExpansions.has(card.expansion)) {
              // BT8-BT27 don't have the _PR cards defined yet, so we generate the variation dynamically
              if (variationsList.length === 0) {
                variationsList.push({ id: card.id, label: { es: 'Normal', en: 'Normal' }, isFoil: false });
              }
              const isBaseImgFallback = 
                card.expansion === 'BT11' || card.expansion === 'BT12' || card.expansion === 'BT13' || 
                (prUcRExpansions.has(card.expansion) && card.expansion !== 'BT10') || 
                card.type === 'Leader';
              const prImageUrl = IMAGE_OVERRIDES[`${card.id}_PR`] || (isBaseImgFallback ? card.imageUrl : `https://www.dbs-cardgame.com/images/cardlist/cardimg/${card.id}_PR.png`);
              const prBackImageUrl = card.type === 'Leader' 
                ? (IMAGE_OVERRIDES[`${card.id}_PR_b`] || (() => {
                    const expMatch = card.id.match(/^BT(\d+)-/);
                    const expNum = expMatch ? parseInt(expMatch[1], 10) : 0;
                    if (expNum >= 24 || expNum === 18 || expNum === 20) {
                      return `https://www.dbs-cardgame.com/images/cardlist/cardimg/${card.id}_PR_b.png`;
                    }
                    return isBaseImgFallback ? (card.backImageUrl || `https://www.dbs-cardgame.com/images/cardlist/cardimg/${card.id}_b.png`) : `https://www.dbs-cardgame.com/images/cardlist/cardimg/${card.id}_b.png`;
                  })())
                : undefined;
              variationsList.push({
                id: `${card.id}_PR`,
                label: prLabel,
                isFoil: false,
                imageUrl: prImageUrl,
                backImageUrl: prBackImageUrl,
                rarity: 'PR'
              });
            }
          }

          // 3. Check if Draft Box Tournament / Release variation is supported for this card (DB1, DB2)
          const isDbtSupported = (card.expansion === 'DB1' || card.expansion === 'DB2') && DBT_ENABLED_CARDS.has(card.id);
          if (isDbtSupported) {
            if (variationsList.length === 0) {
              variationsList.push({ id: card.id, label: { es: 'Normal', en: 'Normal' }, isFoil: false });
            }
            const dbtImageUrl = IMAGE_OVERRIDES[`${card.id}_DBT`] || card.imageUrl;
            const dbtBackImageUrl = card.type === 'Leader' 
              ? (IMAGE_OVERRIDES[`${card.id}_DBT_b`] || card.backImageUrl)
              : undefined;

            variationsList.push({
              id: `${card.id}_DBT`,
              label: { es: 'Draft Box Tournament', en: 'Draft Box Tournament' },
              isFoil: false,
              imageUrl: dbtImageUrl,
              backImageUrl: dbtBackImageUrl,
              rarity: 'PR'
            });
          }


          
          
          const isJudgePackLevel1 = card.id.endsWith('_JP04') || card.id.endsWith('_JP05');
          if (isJudgePackLevel1) {
            if (variationsList.length === 0) {
              variationsList.push({ id: card.id, label: { es: 'Level 1', en: 'Level 1' }, isFoil: false });
            }
            const l2Id = card.id + '_L2';
            const l2Card = parsedCards.find(c => c.id === l2Id);
            if (l2Card) {
              variationsList.push({
                id: l2Id,
                label: { es: 'Level 2', en: 'Level 2' },
                isFoil: true,
                imageUrl: l2Card.imageUrl,
                backImageUrl: l2Card.backImageUrl
              });
            }
          }

          // 4. Inject extra variants from EXTRA_VARIANTS_ORIGINS

          if (EXTRA_VARIANTS_ORIGINS[card.id] || EXTRA_VARIANTS_OTAKON[card.id] || EXTRA_VARIANTS_CELEBRATIONS[card.id] || EXTRA_VARIANTS_PROMOS[card.id]) {
            if (variationsList.length === 0) {
              variationsList.push({ id: card.id, label: { es: 'Normal', en: 'Normal' }, isFoil: false });
            }
            const v = EXTRA_VARIANTS_ORIGINS[card.id] || EXTRA_VARIANTS_OTAKON[card.id] || EXTRA_VARIANTS_CELEBRATIONS[card.id] || EXTRA_VARIANTS_PROMOS[card.id];
            variationsList.push({
              ...v,
              imageUrl: IMAGE_OVERRIDES[v.id] || card.imageUrl,
              backImageUrl: card.type === 'Leader' ? (IMAGE_OVERRIDES[v.id + '_b'] || card.backImageUrl) : undefined
            });
          }



          if (variationsList.length > 0) {
            CARD_VARIATIONS[card.id] = variationsList;
          }
        }
      });

      // Filter out raw _PR cards that are already nested as variations (e.g. BT6, BT7, and BT8)
      const prIdsToHide = new Set<string>();
      Object.values(CARD_VARIATIONS).forEach(vars => {
        vars.forEach(v => {
          if (v.id.includes('_PR') || v.id.endsWith('_L2')) {
            prIdsToHide.add(v.id);
          }
        });
      });
      parsedCards = parsedCards.filter(c => !prIdsToHide.has(c.id));
      PARSED_CARDS_CACHE[gameType] = parsedCards;
      if (!cancelled) {
        setCards(parsedCards);
        setCardsGameType(gameType);
      }
    };

    loadCards();
    return () => { cancelled = true; };
  }, [gameType, user]);


  // Separate inventory listener to prevent redundant re-subscriptions on game/group change
  useEffect(() => {
    if (user && !isQuotaExceeded) {
      setIsInventoryLoading(true);
      console.log("[Firestore] Subscribing to inventory...");
      const q = query(collection(db, 'inventory'), where('ownerId', '==', user.uid));
      const unsubscribeInv = onSnapshot(q, 
        (snapshot) => {
          const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InventoryItem));
          setInventory(items);
          setIsInventoryLoading(false);
          console.log(`[Firestore] Inventory updated: ${items.length} items.`);
        },
        (error) => {
          setIsInventoryLoading(false);
          handleFirestoreError(error, OperationType.LIST, 'inventory');
        }
      );

      return () => unsubscribeInv();
    } else {
      setIsInventoryLoading(false);
      if (!user) setInventory([]);
    }
  }, [user?.uid, isQuotaExceeded]);

  // Separate achievements listener
  useEffect(() => {
    if (user && !isQuotaExceeded) {
      console.log("[Firestore] Subscribing to achievements...");
      const qAch = query(collection(db, 'achievements'), where('ownerId', '==', user.uid));
      const unsubscribeAch = onSnapshot(qAch, 
        (snapshot) => {
          const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserAchievement));
          setUserAchievements(items);
          achievementsLoaded.current = true;
          console.log(`[Firestore] Achievements updated: ${items.length} items.`);
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, 'achievements');
        }
      );

      return () => unsubscribeAch();
    }
  }, [user?.uid, isQuotaExceeded]);

  // Handle achievement notifications (unseen logic)
  useEffect(() => {
    if (!user || userAchievements.length === 0 || achievementsList.length === 0) return;
    
   // Identify unseen achievements for notification on login
    const unseen = userAchievements.filter(a => {
      const tierKey = a.currentTier !== undefined ? `${a.achievementId}_tier_${a.currentTier}` : a.achievementId;
      const isLocalSeen = localStorage.getItem(`seen_ach_${tierKey}`) === 'true';
      
      // If it implies it was seen locally but not in DB (due to race condition), sync it
      if (a.isSeen === false && isLocalSeen) {
        updateDoc(doc(db, 'achievements', a.id), { isSeen: true })
          .catch(e => console.error("Silent sync fail", e));
        return false;
      }

      return a.isSeen === false && !isLocalSeen && !processedAchievementIds.current.has(tierKey);
    });

    if (unseen.length > 0 && unlockedQueue.length === 0 && !unlockedAchievement) {
      // Re-check seen status before adding to queue using tier-aware keys
      const toQueue = unseen.map(a => {
        const def = achievementsList.find(d => d.id === a.achievementId);
        if (!def) return null;
        const tierKey = a.currentTier !== undefined ? `${a.achievementId}_tier_${a.currentTier}` : a.achievementId;
        if (processedAchievementIds.current.has(tierKey)) return null;
        return { def, tierKey, ach: a };
      }).filter((x): x is { def: AchievementDef, tierKey: string, ach: UserAchievement } => x !== null);
      
      if (toQueue.length > 5) {
        setNewAchievementsCount(prev => prev + toQueue.length);
        const batch = writeBatch(db);
        toQueue.forEach(item => {
          batch.update(doc(db, 'achievements', item.ach.id), { isSeen: true });
          processedAchievementIds.current.add(item.tierKey);
          localStorage.setItem(`seen_ach_${item.tierKey}`, 'true');
        });
        batch.commit().catch(err => {
          if (!isQuotaError(err)) console.error("Achievement batch fail", err);
        });
      } else if (toQueue.length > 0) {
        toQueue.forEach(item => {
          processedAchievementIds.current.add(item.tierKey);
          localStorage.setItem(`seen_ach_${item.tierKey}`, 'true');
          updateDoc(doc(db, 'achievements', item.ach.id), { isSeen: true })
            .catch(err => handleFirestoreError(err, OperationType.UPDATE, `achievements/${item.ach.id}`));
        });
        setUnlockedQueue(prev => {
          const newItems = toQueue.map(t => ({ def: t.def, tier: t.ach.currentTier })).filter(item => 
            !prev.some(a => a.def.id === item.def.id && a.tier === item.tier) && 
            !(unlockedAchievement?.def.id === item.def.id && unlockedAchievement?.tier === item.tier)
          );
          return [...prev, ...newItems];
        });
      }
    }
  }, [userAchievements, user, achievementsList, unlockedAchievement, unlockedQueue.length]);

  // BACKGROUND FIREBASE INVENTORY DEDUPLICATION
  // Silently detects and purges any duplicate documents for the same user and same cardId in Firestore,
  // preventing over-counting, multi-select unmarking inconsistencies, and ghost achievements.
  useEffect(() => {
    if (!user || isInventoryLoading || inventory.length === 0) return;

    const findAndCleanDuplicates = async () => {
      const cardMap = new Map<string, InventoryItem[]>();
      inventory.forEach(item => {
        if (!cardMap.has(item.cardId)) {
          cardMap.set(item.cardId, []);
        }
        cardMap.get(item.cardId)!.push(item);
      });

      const duplicatesToClean: { keep: InventoryItem; remove: InventoryItem[] }[] = [];
      cardMap.forEach((items) => {
        if (items.length > 1) {
          const sorted = [...items].sort((a, b) => {
            if (b.quantity !== a.quantity) return b.quantity - a.quantity;
            return a.id.localeCompare(b.id);
          });
          duplicatesToClean.push({
            keep: sorted[0],
            remove: sorted.slice(1)
          });
        }
      });

      if (duplicatesToClean.length > 0) {
        console.log(`[Deduplication] Found ${duplicatesToClean.length} duplicate card structures. Starting cleanup batch...`);
        const batch = writeBatch(db);
        let operationsCount = 0;

        for (const dup of duplicatesToClean) {
          for (const itemToRemove of dup.remove) {
            batch.delete(doc(db, 'inventory', itemToRemove.id));
            operationsCount++;
          }
          const maxQuantity = Math.max(...dup.remove.map(r => r.quantity), dup.keep.quantity);
          if (dup.keep.quantity !== maxQuantity) {
            batch.update(doc(db, 'inventory', dup.keep.id), { quantity: maxQuantity });
            operationsCount++;
          }
          if (operationsCount >= 400) break;
        }

        if (operationsCount > 0) {
          try {
            await batch.commit();
            console.log(`[Deduplication] Cleaned up ${operationsCount} duplicate elements successfully.`);
          } catch (err) {
            console.error("[Deduplication] Failed to commit cleanup batch:", err);
          }
        }
      }
    };

    const timer = setTimeout(findAndCleanDuplicates, 3000);
    return () => clearTimeout(timer);
  }, [inventory, user, isInventoryLoading]);

  // UNIFIED REAL-TIME STATS SYNCHRONIZATION
  // Single source of truth for computing card counts. Deduplicates quantities in real-time,
  // and debounces writes to the Firestore user profile to prevent any database discrepancies or overcounting.
  useEffect(() => {
    if (!user || isInventoryLoading) return;

    const groupedInventory = new Map<string, number>();
    inventory.forEach(i => {
      if (i.quantity > 0) {
        groupedInventory.set(i.cardId, Math.max(groupedInventory.get(i.cardId) || 0, i.quantity));
      }
    });

    const realUnique = groupedInventory.size;
    let realTotal = 0;
    groupedInventory.forEach(qty => {
      realTotal += qty;
    });

    if (profile && (profile.uniqueCards !== realUnique || profile.totalCards !== realTotal)) {
      console.log(`[StatsSync] Correcting state drift: Unique: ${profile.uniqueCards} -> ${realUnique}, Total: ${profile.totalCards} -> ${realTotal}`);

      const timer = setTimeout(async () => {
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            uniqueCards: realUnique,
            totalCards: realTotal,
            lastStatsUpdate: serverTimestamp()
          });
          console.log("[StatsSync] Firestore updated successfully with correct counts.");
        } catch (err) {
          console.error("Failed to sync profile stats to Firestore:", err);
        }
      }, 2500);

      return () => clearTimeout(timer);
    }
  }, [inventory, user, isInventoryLoading, profile?.uniqueCards, profile?.totalCards]);

  const lastProgressSent = useRef<Record<string, number>>({});
  const lastAchievementCheck = useRef<number>(0);

  // DEBOUCED ACHIEVEMENT CHECKER
  // Avoids old throttles that silently skipped snapshot updates, ensuring that when cards are
  // unmarked physically, their revoked achievements are 100% reliably removed from Firestore.
  useEffect(() => {
    if (!user || cards.length === 0 || cardsGameType !== gameType || isQuotaExceeded || isInventoryLoading) return;

    const runChecks = async () => {
      if (!achievementsLoaded.current || achievementsList.length === 0) return;

      // Pre-evaluate all achievements in memory so we know upfront if >5 unlocked simultaneously
      const evaluated = achievementsList.map((def) => {
        const res = def.check(cards, inventory, exactInventoryMap);
        const allMatching = userAchievementsRef.current.filter(a => a.achievementId === def.id);
        const existing = allMatching[0];
        return { def, res, allMatching, existing };
      });

      const pendingUnlockDefs: { def: AchievementDef; tier: number; tierKey: string }[] = [];
      for (const { def, res, existing } of evaluated) {
        if (!res.earned || failedWrites.current.has(def.id)) continue;
        const newTier = res.tier || 0;
        const tierKey = res.tier !== undefined ? `${def.id}_tier_${res.tier}` : def.id;
        if (!existing && !processedAchievementIds.current.has(tierKey)) {
          pendingUnlockDefs.push({ def, tier: newTier, tierKey });
        } else if (existing && def.type === 'tiered' && newTier > (existing.currentTier || 0)) {
          const tierKeyUpdate = `${def.id}_tier_${newTier}`;
          if (!processedAchievementIds.current.has(tierKeyUpdate)) {
            pendingUnlockDefs.push({ def, tier: newTier, tierKey: tierKeyUpdate });
          }
        }
      }

      const shouldCollapseBatch = pendingUnlockDefs.length > 5;
      const batchUnlockedNow: QueuedAchievement[] = [];
      const addingInThisRun = new Set<string>();

      for (const { def, res, allMatching, existing } of evaluated) {
        const { earned, progress, tier } = res;

        if (earned) {
          const tierKey = tier !== undefined ? `${def.id}_tier_${tier}` : def.id;
          if (failedWrites.current.has(def.id)) continue;

          // Heal/clean up any database duplicates for this achievement in the background
          if (allMatching.length > 1) {
            for (let idx = 1; idx < allMatching.length; idx++) {
              try {
                await deleteDoc(doc(db, 'achievements', allMatching[idx].id));
              } catch (err) {
                console.error("Failed to clean up duplicate achievement", err);
              }
            }
          }

          if (!existing && !addingInThisRun.has(def.id) && !processedAchievementIds.current.has(tierKey)) {
            addingInThisRun.add(def.id);
            processedAchievementIds.current.add(tierKey);
            if (shouldCollapseBatch) {
              localStorage.setItem(`seen_ach_${tierKey}`, 'true');
            }
            try {
              await addDoc(collection(db, 'achievements'), {
                achievementId: def.id,
                ownerId: user.uid,
                unlockedAt: serverTimestamp(),
                currentProgress: progress,
                currentTier: tier || 0,
                isSeen: shouldCollapseBatch
              });
              batchUnlockedNow.push({ def, tier: tier || 0 });
            } catch (err) {
              if (!handleFirestoreError(err, OperationType.CREATE, 'achievements')) {
                console.error("Failed to add achievement, skipping future retries this session", err);
              }
              failedWrites.current.add(def.id);
            }
          } else if (existing) {
            const currentTierStored = existing.currentTier || 0;
            const newTier = tier || 0;
            const progressChanged = progress !== undefined && Math.abs(progress - (existing.currentProgress || 0)) >= 1;

            if (def.type === 'tiered' && newTier !== currentTierStored) {
              const tierIncreased = newTier > currentTierStored;
              if (tierIncreased) {
                const tierKeyUpdate = `${def.id}_tier_${newTier}`;
                if (!processedAchievementIds.current.has(tierKeyUpdate)) {
                  processedAchievementIds.current.add(tierKeyUpdate);
                  if (shouldCollapseBatch) {
                    localStorage.setItem(`seen_ach_${tierKeyUpdate}`, 'true');
                  }
                  try {
                    await updateDoc(doc(db, 'achievements', existing.id), {
                      currentTier: newTier,
                      currentProgress: progress,
                      unlockedAt: serverTimestamp(),
                      isSeen: shouldCollapseBatch
                    });
                    batchUnlockedNow.push({ def, tier: newTier });
                  } catch (err) {
                    if (!handleFirestoreError(err, OperationType.UPDATE, 'achievements')) {
                      console.error("Failed to update achievement tier, skipping future retries", err);
                    }
                    failedWrites.current.add(def.id);
                  }
                }
              } else {
                try {
                  await updateDoc(doc(db, 'achievements', existing.id), {
                    currentTier: newTier,
                    currentProgress: progress
                  });
                } catch (err) {
                  if (!handleFirestoreError(err, OperationType.UPDATE, 'achievements')) {
                    console.error("Failed to down-tier achievement, skipping future retries", err);
                  }
                  failedWrites.current.add(def.id);
                }
              }
            } else if (progressChanged) {
              const lastSent = lastProgressSent.current[existing.id] !== undefined ? lastProgressSent.current[existing.id] : (existing.currentProgress || 0);
              if (Math.abs(progress - lastSent) >= 1) {
                try {
                  lastProgressSent.current[existing.id] = progress;
                  await updateDoc(doc(db, 'achievements', existing.id), {
                    currentProgress: progress
                  });
                } catch (err) {
                  if (!handleFirestoreError(err, OperationType.UPDATE, 'achievements')) {
                    console.error("Failed to update achievement progress, skipping future retries", err);
                  }
                  failedWrites.current.add(def.id);
                }
              }
            }
          }
        } else {
          if (allMatching.length > 0) {
            for (const item of allMatching) {
              try {
                await deleteDoc(doc(db, 'achievements', item.id));
              } catch (err) {
                if (!handleFirestoreError(err, OperationType.DELETE, 'achievements')) {
                  console.error("Failed to delete revoked achievement from database", err);
                }
              }
            }
            setUnlockedQueue(prev => prev.filter(item => item.def.id !== def.id));
            processedAchievementIds.current.delete(def.id);
            if (def.type === 'tiered' && def.tiers) {
              for (let t = 0; t < def.tiers.length; t++) {
                processedAchievementIds.current.delete(`${def.id}_tier_${t}`);
              }
            }
          }
        }
      }

      if (batchUnlockedNow.length > 5) {
        setUnlockedAchievement(null);
        setUnlockedQueue([]);
        setNewAchievementsCount(prev => prev + batchUnlockedNow.length);
      } else if (batchUnlockedNow.length > 0) {
        setUnlockedQueue(prev => {
          const nextItems = batchUnlockedNow.filter(item =>
            !prev.some(a => a.def.id === item.def.id && a.tier === item.tier) &&
            !(unlockedAchievement?.def.id === item.def.id && unlockedAchievement?.tier === item.tier)
          );
          return [...prev, ...nextItems];
        });
      }
    };

    const timer = setTimeout(runChecks, 400);
    return () => clearTimeout(timer);
  }, [inventory, cards, cardsGameType, gameType, user, isQuotaExceeded, achievementsList, userAchievements, isInventoryLoading]);

  const handleLogin = () => {
    if (isQuotaExceeded) {
      alert(lang === 'es' 
        ? 'El límite de tráfico diario ha sido alcanzado. Inténtalo de nuevo mañana.' 
        : 'Daily traffic limit reached. Please try again tomorrow.');
      return;
    }

    if (/FBAN|FBAV|Instagram|WhatsApp|Line|LinkedIn|Snapchat|Viber|Threads/i.test(navigator.userAgent)) {
      alert(lang === 'es' 
        ? 'El inicio de sesión de Google no funciona dentro de WhatsApp o Instagram. Por favor, abre la app en Safari/Chrome usando el menú de opciones inferior, o utiliza el registro por email que tienes justo abajo.' 
        : 'Google Sign-In does not work in this embedded browser. Please open the app in Safari/Chrome using the options menu, or use email login below.');
      return;
    }

    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const isSafari = /WebKit/i.test(navigator.userAgent) && !/CriOS|FxiOS|OPiOS/i.test(navigator.userAgent);
    
    if (isIOS && isSafari) {
      const proceed = window.confirm(lang === 'es'
        ? 'Aviso: Safari en iPhone suele bloquear el inicio de sesión con Google por su sistema de privacidad (verás una pantalla blanca con error de sessionStorage).\n\nSi te ocurre, vuelve atrás y utiliza el ACCESO POR EMAIL de abajo, o abre la web en Chrome.\n\n¿Quieres intentar usar Google de todos modos?'
        : 'Notice: Safari on iOS often blocks Google Sign-in due to privacy settings (you might see a blank screen with a sessionStorage error).\n\nIf this happens, please go back and use EMAIL LOGIN below, or use Chrome.\n\nDo you want to try Google Sign-in anyway?');
      if (!proceed) return;
    }

    signInWithPopup(auth, googleProvider).catch((error) => {
      console.error("Login failed:", error);
      if (error.code !== 'auth/popup-closed-by-user' && error.code !== 'auth/cancelled-popup-request') {
        alert(lang === 'es' ? `Error al iniciar sesión: ${error.message}` : `Login failed: ${error.message}`);
      }
    });
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isQuotaExceeded) {
      setEmailAuth(p => ({...p, error: lang === 'es' ? 'El límite de tráfico diario ha sido alcanzado. Inténtalo de nuevo mañana.' : 'Daily traffic limit reached.'}));
      return;
    }
    
    if (!emailAuth.email || !emailAuth.password) {
      setEmailAuth(p => ({...p, error: lang === 'es' ? 'Rellena todos los campos.' : 'Please fill all fields.'}));
      return;
    }
    
    try {
      if (emailAuth.isLogin) {
        await signInWithEmailAndPassword(auth, emailAuth.email, emailAuth.password);
      } else {
        await createUserWithEmailAndPassword(auth, emailAuth.email, emailAuth.password);
      }
      setEmailAuth({ email: '', password: '', isLogin: true, error: '' });
    } catch (error: any) {
      console.error("Auth failed:", error);
      // Simplify error message for user
      let errMsg = error.message;
      if (error.code === 'auth/invalid-credential') errMsg = lang === 'es' ? 'Credenciales incorrectas' : 'Invalid credentials';
      if (error.code === 'auth/email-already-in-use') errMsg = lang === 'es' ? 'El email ya está en uso' : 'Email already in use';
      if (error.code === 'auth/weak-password') errMsg = lang === 'es' ? 'La contraseña debe tener al menos 6 caracteres' : 'Password should be at least 6 characters';
      
      setEmailAuth(p => ({...p, error: errMsg}));
    }
  };
  const handleLogout = () => signOut(auth);

  const handleSendFeedback = async () => {
    if (!feedbackMessage.trim() || !user) return;
    setIsSendingFeedback(true);
    try {
      // 1. Intentamos guardar en Firestore como backup (si hay cuota)
      if (!isQuotaExceeded) {
        try {
          await addDoc(collection(db, 'feedback'), {
            userId: user.uid,
            userEmail: user.email,
            message: feedbackMessage.trim(),
            createdAt: serverTimestamp(),
          });
        } catch (fErr) {
          console.warn("Could not save feedback to Firestore due to quota/error, but proceeding with email", fErr);
        }
      }

      // 2. Intentamos enviar el correo si las claves están configuradas
      const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
      const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
      const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

      if (serviceId && templateId && publicKey) {
        await emailjs.send(
          serviceId,
          templateId,
          {
            from_name: user.displayName || user.email,
            from_email: user.email,
            message: feedbackMessage.trim(),
            to_email: 'anulix1983@gmail.com', // Tu correo fijo
            reply_to: user.email,
          },
          publicKey
        );
      }

      setFeedbackMessage('');
      setIsFeedbackModalOpen(false);
      alert('¡Gracias por tu feedback! Nos ayuda mucho a mejorar la app.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'feedback');
    } finally {
      setIsSendingFeedback(false);
    }
  };

  const handleExportUsers = async () => {
    if (!user || user.email !== 'anulix1983@gmail.com' || isQuotaExceeded) return;
    setIsExporting(true);
    try {
      const usersCol = collection(db, 'users');
      let snapshot;
      try {
        snapshot = await getDocs(usersCol);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'users');
        return;
      }
      const userList = snapshot.docs.map(doc => {
        const data = doc.data();
        return `- ${data.displayName} (${data.email || 'No email'})`;
      }).join('\n');

      const messageContent = `Reporte de Usuarios Registrados (${snapshot.size}):\n\n${userList}`;

      const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
      const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
      const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

      if (serviceId && templateId && publicKey) {
        await emailjs.send(
          serviceId,
          templateId,
          {
            from_name: 'DBS Tracker Admin',
            from_email: 'system@dbstracker.com',
            message: messageContent,
            to_email: 'anulix1983@gmail.com',
          },
          publicKey
        );
        alert(`Se ha enviado la lista de ${snapshot.size} usuarios a tu correo.`);
      } else {
        alert('Configuración de EmailJS no encontrada.');
      }
    } catch (error) {
      console.error("Error exporting users:", error);
      alert('Error al exportar usuarios.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleNextCard = () => {
    const list = activeTab === 'search' ? globalSearchResults : filteredCards;
    if (!selectedCard || list.length <= 1) return;
    
    const currentIndex = list.findIndex(c => c.id === selectedCard.id);
    if (currentIndex === -1) return;
    
    const nextIndex = (currentIndex + 1) % list.length;
    setSelectedCard(list[nextIndex]);
    setIsFlipped(false);
    setShowDetails(false);
  };

  const handlePrevCard = () => {
    const list = activeTab === 'search' ? globalSearchResults : filteredCards;
    if (!selectedCard || list.length <= 1) return;
    
    const currentIndex = list.findIndex(c => c.id === selectedCard.id);
    if (currentIndex === -1) return;
    
    const prevIndex = (currentIndex - 1 + list.length) % list.length;
    setSelectedCard(list[prevIndex]);
    setIsFlipped(false);
    setShowDetails(false);
  };

  // Keyboard navigation for card detail modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedCard) return;
      if (e.key === 'ArrowRight') handleNextCard();
      if (e.key === 'ArrowLeft') handlePrevCard();
      if (e.key === 'Escape') setSelectedCard(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCard, handleNextCard, handlePrevCard]);

  const handleUpdateQuantity = async (cardId: string, delta: number) => {
    if (!user || isQuotaExceeded) return;
    
    try {
      const existingItem = inventory.find(i => i.cardId === cardId);
      let newInventoryState: InventoryItem[] = [];
      
      // OPTIMISTIC UPDATE: Update React State Immediately to eliminate UI lag
      setInventory(prevInventory => {
        const existingIdx = prevInventory.findIndex(i => i.cardId === cardId);
        let updated = [...prevInventory];
        if (existingIdx === -1) {
          if (delta > 0) {
             updated.push({
                 id: 'temp-' + Date.now(),
                 cardId,
                 ownerId: user.uid,
                 quantity: delta,
                 addedAt: new Date()
             } as any);
          }
        } else {
          const item = updated[existingIdx];
          const newQty = Math.max(0, item.quantity + delta);
          if (newQty === 0) {
            updated.splice(existingIdx, 1);
          } else {
            updated[existingIdx] = { ...item, quantity: newQty };
          }
        }
        newInventoryState = updated;
        return updated;
      });

      const prevQty = exactInventoryMap.get(cardId) || 0;
      if (delta > 0) {
        const nextInvMap = new Map<string, number>(exactInventoryMap);
        nextInvMap.set(cardId, prevQty + delta);
        evaluateCelebration([cardId], exactInventoryMap, nextInvMap, false);
      }

      if (!existingItem) {
        if (delta > 0) {
          const docData = {
            cardId,
            ownerId: user.uid,
            quantity: delta,
            addedAt: serverTimestamp()
          };
          
          addDoc(collection(db, 'inventory'), docData).catch(e => console.error("Error adding doc:", e));
          
          if (cardId === 'P-005_PR' && user.email !== 'anulix1983@gmail.com') {
            const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
            const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
            const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
            if (serviceId && templateId && publicKey) {
              emailjs.send(
                serviceId,
                templateId,
                {
                  from_name: 'DBS Tracker System',
                  from_email: 'system@dbstracker.com',
                  message: `🏆 ¡LOGRO OCULTO! El usuario ${user.displayName || user.email || 'Anónimo'} (${user.email}) ha encontrado la P-005_PR.`,
                  to_email: 'anulix1983@gmail.com',
                  reply_to: user.email,
                },
                publicKey
              ).catch(e => console.error("Error notifying winner:", e));
            }
          }
        }
      } else {
        const itemDocId = existingItem.id;
        const newQuantity = Math.max(0, existingItem.quantity + delta);
        
        if (newQuantity === 0) {
          deleteDoc(doc(db, 'inventory', itemDocId)).catch(e => console.error("Error deleting doc:", e));
        } else {
          updateDoc(doc(db, 'inventory', itemDocId), {
            quantity: newQuantity
          }).catch(e => console.error("Error updating doc:", e));
        }
      }

      // Denormalize stats to user profile asynchronously
      setTimeout(() => {
          if (newInventoryState.length > 0 || inventory.length > 0) {
            const stateToUse = newInventoryState.length > 0 ? newInventoryState : inventory;
            const uniqueCards = stateToUse.filter(i => i.quantity > 0).length;
            const totalCards = stateToUse.reduce((sum, i) => sum + i.quantity, 0);
            
            updateDoc(doc(db, 'users', user.uid), {
              uniqueCards,
              totalCards,
              lastStatsUpdate: serverTimestamp()
            }).catch(err => {
              console.error("Failed to update user stats:", err);
            });
          }
      }, 0);

    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'inventory');
    }
  };

  if (authLoading) return (
    <div className="min-h-screen bg-[#0F0F0F] flex items-center justify-center">
      <motion.div 
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        className="w-12 h-12 border-4 border-yellow-400 border-t-transparent rounded-full"
      />
    </div>
  );

  if (!user) {
    // Mini helper list for card details in the unauthenticated landing interactive playground mockup
    const demoCardList = [
      {
        id: 'FB10-040_UB_26_V3_W',
        name: 'Vegito (Winner Ultimate Battle 3)',
        img: 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/04/30/1oIYeI4ohKiIOmeI/WINNER_EN_FW_FB10-040_Battle_SR_PARA_dummy_s.webp',
        rarity: 'SR*',
        color: 'blue'
      },
      {
        id: 'FB09-096_UB_26_V3_T8',
        name: 'Warrior Who Defeats the Evil Demon (Top 8)',
        img: 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/04/30/g5gWYc5QWYCCWKwt/BEST8_EN_FW_FB09-096_Extra_SR_PARA_dummy_s.webp',
        rarity: 'SR*',
        color: 'yellow'
      },
      {
        id: 'FP-092_UB26_3',
        name: 'Son Goku (Participation Battle)',
        img: 'https://www.dbs-cardgame.com/fw/bccard/en/news/2026/04/30/9h8JVsE5XXne8vQ7/%E5%8F%82%E5%8A%A0%E8%B3%9E_EN_FW_FP-092_Battle_PR_dummy_s%202.webp',
        rarity: 'PR*',
        color: 'red'
      }
    ];

    // Calculate progression metrics for the landing dashboard demo
    const totalDemoCards = demoCardList.length * 4;
    const currentDemoRegistered = Object.values(landingDemoInv).reduce((sum, val) => sum + Math.min(val, 4), 0);
    const demoProgressPercentage = Math.round((currentDemoRegistered / totalDemoCards) * 100);

    return (
      <div className="min-h-screen bg-[#070707] text-gray-100 flex flex-col relative overflow-x-hidden font-sans select-none">
        {/* Ambient background blur elements */}
        <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-orange-500/10 via-black to-black opacity-95" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-orange-600/5 rounded-full blur-[120px] pointer-events-none z-0" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-amber-500/5 rounded-full blur-[120px] pointer-events-none z-0" />
        
        {/* Navigation Header */}
        <header className="relative z-20 border-b border-white/[0.06] bg-black/40 backdrop-blur-md px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden shadow-[0_0_20px_rgba(249,115,22,0.3)] border border-orange-500/30">
              <img src="/portada.jpg" alt="DBS Tracker" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
            <div>
              <span className="text-xl font-black tracking-tight uppercase italic text-white flex items-center gap-1.5">
                DBS<span className="text-orange-500">TRACKER</span>
                <span className="text-[9px] font-mono tracking-widest bg-orange-500/15 text-orange-400 px-1.5 py-0.5 rounded border border-orange-500/20 font-black mb-1">PRO</span>
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => {
                const targetLang = lang === 'es' ? 'en' : 'es';
                setLang(targetLang);
                safeStorage.setItem('lang', targetLang);
              }}
              className="flex items-center gap-1.5 bg-white/5 hover:bg-white/10 active:scale-95 text-xs text-white/90 px-2 sm:px-3 py-1.5 rounded-xl border border-white/10 transition-all font-black uppercase tracking-wider"
            >
              <Globe size={13} className="text-orange-500 animate-pulse" />
              <span className="hidden sm:inline">{lang === 'es' ? 'English' : 'Español'}</span>
            </button>
            <button
              onClick={() => setShowLoginModal(true)}
              className="flex items-center gap-1.5 bg-orange-600 hover:bg-orange-500 active:scale-95 text-xs text-white px-2.5 sm:px-3.5 py-1.5 rounded-xl border border-orange-500/50 transition-all font-black uppercase tracking-wider shadow-md shadow-orange-950/40"
            >
              <User size={13} />
              <span className="hidden sm:inline">{lang === 'es' ? 'Iniciar Sesión' : 'Sign In'}</span>
            </button>
          </div>
        </header>

        {/* Core Layout Main Section */}
        <main className="flex-1 relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-16 flex flex-col items-center justify-center">
          
          <div className="w-full max-w-4xl mx-auto flex flex-col justify-center space-y-8">
            
            {/* Centered Promotional Showcase / Interactive Playground */}
            <section className="w-full flex flex-col justify-center space-y-6">
              
              <div className="text-center flex flex-col items-center">
                <span className="inline-flex items-center gap-1.5 text-[9px] sm:text-xs font-black text-orange-400 bg-orange-500/10 border border-orange-500/20 px-2.5 py-1 rounded-full uppercase tracking-widest mb-3 text-center flex-wrap justify-center">
                  <Zap size={12} className="text-orange-400" />
                  {lang === 'es' ? 'COMPAÑERO DE COLECCIÓN NO OFICIAL' : 'UNOFFICIAL COLLECTION COMPANION'}
                </span>
                <h2 className="text-3xl sm:text-5xl font-black text-white uppercase italic tracking-tight leading-[1.1] mb-4">
                  {lang === 'es' ? 'Lleva tu álbum de' : 'Organize your entire'} <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-orange-500 to-amber-300 drop-shadow-[0_2px_10px_rgba(249,115,22,0.2)]">
                    Dragon Ball Super
                  </span> <br />
                  {lang === 'es' ? 'al siguiente nivel' : 'collection with premium style'}
                </h2>
                <p className="text-gray-400 text-sm sm:text-base leading-relaxed max-w-xl font-medium text-center">
                  {lang === 'es'
                    ? 'Únete a miles de coleccionistas y jugadores en la herramienta más estética para Fusion World y Masters. Gestiona tu binder, realiza un seguimiento de sets completos y comparte tus listas de deseos.'
                    : 'The premier companion app for DBSCG. Track your binder, discover promos and alternate cards, analyze collection curves, and synchronize your wants list in high contrast.'}
                </p>
              </div>

              {/* DYNAMIC BENTO BOX PLAYGROUND */}
              <div className="bg-[#111111]/90 border border-white/[0.08] rounded-3xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.6)] backdrop-blur-md flex flex-col transition-all">
                
                {/* Simulated Navigation Bar */}
                <div className="flex border-b border-white/[0.06] bg-black/40 overflow-x-auto scrollbar-none antialiased">
                  <button
                    onClick={() => setLandingDemoTab('binder')}
                    className={`flex-1 py-3.5 px-4 flex items-center justify-center gap-2 font-black text-[10px] sm:text-xs uppercase tracking-wider transition-all border-b-2 min-w-[110px] ${
                      landingDemoTab === 'binder'
                        ? 'border-orange-500 text-white bg-white/[0.02]'
                        : 'border-transparent text-white/50 hover:text-white/80'
                    }`}
                  >
                    <Library size={13} className={landingDemoTab === 'binder' ? 'text-orange-500' : ''} />
                    {lang === 'es' ? 'Archivador' : 'Binder'}
                  </button>
                  <button
                    onClick={() => setLandingDemoTab('wants')}
                    className={`flex-1 py-3.5 px-4 flex items-center justify-center gap-2 font-black text-[10px] sm:text-xs uppercase tracking-wider transition-all border-b-2 min-w-[110px] ${
                      landingDemoTab === 'wants'
                        ? 'border-orange-500 text-white bg-white/[0.02]'
                        : 'border-transparent text-white/50 hover:text-white/80'
                    }`}
                  >
                    <CheckSquare size={13} className={landingDemoTab === 'wants' ? 'text-orange-500' : ''} />
                    {lang === 'es' ? 'Listas Wants' : 'Wants Lists'}
                  </button>
                  <button
                    onClick={() => setLandingDemoTab('stats')}
                    className={`flex-1 py-3.5 px-4 flex items-center justify-center gap-2 font-black text-[10px] sm:text-xs uppercase tracking-wider transition-all border-b-2 min-w-[110px] ${
                      landingDemoTab === 'stats'
                        ? 'border-orange-500 text-white bg-white/[0.02]'
                        : 'border-transparent text-white/50 hover:text-white/80'
                    }`}
                  >
                    <BarChart3 size={13} className={landingDemoTab === 'stats' ? 'text-orange-500' : ''} />
                    {lang === 'es' ? 'Métricas' : 'Stats'}
                  </button>
                  <button
                    onClick={() => setLandingDemoTab('achievements')}
                    className={`flex-1 py-3.5 px-4 flex items-center justify-center gap-2 font-black text-[10px] sm:text-xs uppercase tracking-wider transition-all border-b-2 min-w-[110px] ${
                      landingDemoTab === 'achievements'
                        ? 'border-orange-500 text-white bg-white/[0.02]'
                        : 'border-transparent text-white/50 hover:text-white/80'
                    }`}
                  >
                    <Trophy size={13} className={landingDemoTab === 'achievements' ? 'text-orange-500' : ''} />
                    {lang === 'es' ? 'Logros' : 'Achievements'}
                  </button>
                </div>

                {/* Simulated Playground Body */}
                <div className="p-4 sm:p-6 bg-gradient-to-b from-[#131313] to-[#0a0a0a] min-h-[310px] flex flex-col justify-between">
                  <AnimatePresence mode="wait">
                    
                    {/* SIMULATED WORKFLOW 1: INTERACTIVE CHECKLIST */}
                    {landingDemoTab === 'binder' && (
                      <motion.div
                        key="demo-binder"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="space-y-4 flex-1 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0 mb-2">
                            <h4 className="text-[11px] font-black uppercase text-orange-400 tracking-wider flex items-center gap-2 bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded">
                              <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-ping"></span>
                              {lang === 'es' ? 'Archivador Interactivo (Demo)' : 'Interactive Binder Playground'}
                            </h4>
                            <span className="text-[9px] font-mono text-gray-500 uppercase tracking-widest">
                              {lang === 'es' ? 'Simulador' : 'Simulated View'}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400">
                            {lang === 'es'
                              ? 'Pulsa + / - en las cartas del Ultimate Battle 2026 Vol 3 para ver cómo reacciona tu porcentaje de progreso de forma dinámica.'
                              : 'Click + / - on these real Ultimate Battle 2026 Vol 3 promos to see your digital binder completion rate update instantaneously.'}
                          </p>
                        </div>

                        {/* Interactive cards row */}
                        <div className="grid grid-cols-3 gap-3 my-2">
                          {demoCardList.map((card) => {
                            const qty = landingDemoInv[card.id] || 0;
                            return (
                              <div
                                key={card.id}
                                className={`relative rounded-2xl overflow-hidden border p-2 flex flex-col justify-between transition-all bg-black/40 ${
                                  qty > 0 
                                    ? 'border-orange-500/40 bg-orange-950/10 shadow-[0_0_15px_rgba(249,115,22,0.15)]' 
                                    : 'border-white/5 opacity-80 hover:opacity-100 hover:border-white/10'
                                }`}
                              >
                                {/* Card image wrapper */}
                                <div className="aspect-[3/4.2] w-full rounded-xl overflow-hidden bg-white/5 relative mb-2 flex items-center justify-center border border-white/5 group">
                                  <img 
                                    src={card?.img || null} 
                                    alt={card.name} 
                                    className="w-full h-full object-cover transition-transform group-hover:scale-105" 
                                    referrerPolicy="no-referrer"
                                  />
                                  {qty > 0 && (
                                    <div className="absolute top-1 right-1 px-1.5 py-0.5 bg-orange-600 border border-orange-400 text-[10px] font-black italic rounded text-white flex items-center justify-center shadow-lg">
                                      x{qty}
                                    </div>
                                  )}
                                </div>

                                <div className="space-y-0.5">
                                  <div className="text-[10px] font-black text-gray-300 truncate tracking-tight">{card.name}</div>
                                  <div className="text-[8px] font-mono font-bold text-gray-500 tracking-wider">
                                    {card.id.split('_')[0]} • {card.rarity}
                                  </div>
                                  <div className="flex items-center gap-1.5 pt-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setLandingDemoInv(prev => ({
                                          ...prev,
                                          [card.id]: Math.max(0, (prev[card.id] || 0) - 1)
                                        }));
                                      }}
                                      className="flex-1 py-1 rounded bg-white/5 hover:bg-white/10 text-white border border-white/5 active:scale-90 transition-all font-black text-xs flex justify-center items-center"
                                    >
                                      -
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setLandingDemoInv(prev => ({
                                          ...prev,
                                          [card.id]: Math.min(4, (prev[card.id] || 0) + 1)
                                        }));
                                      }}
                                      className="flex-1 py-1 rounded bg-orange-500 hover:bg-orange-600 text-white active:scale-90 transition-all font-black text-xs flex justify-center items-center font-bold"
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Interactive progress tracker bar */}
                        <div className="border-t border-white/[0.06] pt-3.5 mt-2">
                          <div className="flex justify-between items-center text-xs mb-1.5">
                            <span className="font-bold text-gray-300">
                              {lang === 'es' ? 'Progreso de tu Álbum (DBSCG)' : 'Your Binder Progress (DBSCG)'}
                            </span>
                            <span className="font-black font-mono text-orange-400 bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded leading-none text-xs">
                              {demoProgressPercentage}%
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-black rounded-full overflow-hidden border border-white/[0.08] p-0.5">
                            <div 
                              className="h-full bg-gradient-to-r from-orange-600 to-amber-500 rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(249,115,22,0.5)]"
                              style={{ width: `${demoProgressPercentage}%` }}
                            />
                          </div>
                          <div className="flex justify-between text-[9px] text-gray-400 mt-1 font-mono uppercase tracking-wider">
                            <span>{currentDemoRegistered} {lang === 'es' ? 'Marcadas' : 'Checked'}</span>
                            <span>{totalDemoCards} {lang === 'es' ? 'Máximo Playsets (4x)' : 'Playset limit (4x)'}</span>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* SIMULATED WORKFLOW 2: WANTS CHECKLISTS */}
                    {landingDemoTab === 'wants' && (
                      <motion.div
                        key="demo-wants"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="space-y-4 flex-1 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0 mb-2">
                            <h4 className="text-[11px] font-black uppercase text-orange-400 tracking-wider flex items-center gap-2 bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded">
                              <span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span>
                              {lang === 'es' ? 'Tus Listas de Deseos' : 'Your Custom Checklists'}
                            </h4>
                            <span className="text-[9px] font-mono text-gray-500 uppercase tracking-widest">
                              {lang === 'es' ? 'Wants' : 'Wants'}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400">
                            {lang === 'es'
                              ? 'Crea listas independientes de deseos para tus mazos favoritos. Marca o desmarca cartas para comprarlas o cambiarlas fácilmente.'
                              : "Assemble clean custom checklists of cards needed for deck building or tracking list additions."}
                          </p>
                        </div>

                        {/* List switcher buttons */}
                        <div className="flex flex-wrap gap-2 bg-black/60 p-1 rounded-xl self-start">
                          <button
                            type="button"
                            onClick={() => setLandingActiveList('deck_red')}
                            className={`px-3 py-1 text-[9.5px] font-black uppercase rounded-lg border transition-all ${
                              landingActiveList === 'deck_red'
                                ? 'bg-orange-500 text-white border-orange-400'
                                : 'bg-transparent text-gray-400 border-transparent hover:text-white'
                            }`}
                          >
                            🟥 {lang === 'es' ? 'Mazo Goku GT' : 'Red Goku Deck'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setLandingActiveList('deck_blue')}
                            className={`px-3 py-1 text-[9.5px] font-black uppercase rounded-lg border transition-all ${
                              landingActiveList === 'deck_blue'
                                ? 'bg-orange-500 text-white border-orange-400'
                                : 'bg-transparent text-gray-400 border-transparent hover:text-white'
                            }`}
                          >
                            🟦 {lang === 'es' ? 'Promos Ultimate' : 'Ultimate Promos'}
                          </button>
                        </div>

                        {/* Simulated Wants item checklist rows */}
                        <div className="space-y-1.5 py-1 flex-1 flex flex-col justify-center">
                          {demoCardList.map((card) => {
                            // Filter according to list
                            const belongs = landingActiveList === 'deck_red' 
                              ? card.id !== 'FB10-040_UB_26_V3_W' 
                              : card.id !== 'FP-092_UB26_3';
                            if (!belongs) return null;

                            const isWanted = landingDemoWants[card.id] || false;
                            const isOwned = landingDemoInv[card.id] > 0;

                            return (
                              <div 
                                key={card.id}
                                className={`flex items-center justify-between bg-black/40 border p-2 rounded-xl transition-all ${
                                  isOwned 
                                    ? 'border-emerald-500/10 bg-emerald-500/5' 
                                    : 'border-white/[0.04]'
                                }`}
                              >
                                <div className="flex items-center gap-3 truncate">
                                  <div className="w-8 h-11 bg-white/5 rounded-lg overflow-hidden flex-shrink-0 border border-white/10 shadow">
                                    <img src={card?.img || null} alt={card.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                  </div>
                                  <div className="text-left truncate">
                                    <h5 className="text-[10px] sm:text-[11px] font-black text-white truncate max-w-[140px] sm:max-w-[180px]">{card.name}</h5>
                                    <p className="text-[9px] text-gray-500 font-mono tracking-wider">{card.id.split('_')[0]}</p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setLandingDemoWants(prev => ({
                                        ...prev,
                                        [card.id]: !isWanted
                                      }));
                                    }}
                                    className={`text-[9.5px] font-black uppercase px-3 py-1 rounded-lg transition-all active:scale-95 border ${
                                      isWanted
                                        ? 'bg-orange-500 text-white border-orange-400'
                                        : 'bg-white/5 border-white/10 text-gray-300 hover:text-white'
                                    }`}
                                  >
                                    {isWanted ? (lang === 'es' ? 'DESMARCAR' : 'UNMARK') : (lang === 'es' ? 'MARCAR' : 'MARK')}
                                  </button>
                                  {isOwned && (
                                    <span className="text-[8.5px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded uppercase font-mono tracking-tighter shrink-0">
                                      {lang === 'es' ? 'ÁLBUM ✓' : 'OWNED ✓'}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <p className="text-[10px] text-center text-gray-500 font-medium italic">
                          {lang === 'es' 
                            ? '💡 Las listas son flexibles y se actualizan al instante de forma independiente.' 
                            : '💡 Lists are fully flexible and let you toggle card requirements at matching speeds.'}
                        </p>
                      </motion.div>
                    )}

                    {/* SIMULATED WORKFLOW 3: METRICS & GRAPHS */}
                    {landingDemoTab === 'stats' && (
                      <motion.div
                        key="demo-stats"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="space-y-4 flex-1 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0 mb-2">
                            <h4 className="text-[11px] font-black uppercase text-orange-400 tracking-wider flex items-center gap-2 bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded">
                              <span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span>
                              {lang === 'es' ? 'Estadísticas de Coleccionista' : 'Collector Analytics'}
                            </h4>
                            <span className="text-[9px] font-mono text-gray-500 uppercase tracking-widest">
                              {lang === 'es' ? 'Panel Visual' : 'Dashboard'}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400">
                            {lang === 'es'
                              ? 'Organiza y analiza visualmente tu binder. Con gráficos interactivos que detallan tus faltantes, repetidas y ratios de juego.'
                              : "Review real-time dashboards mapping out your rarity gaps, color distributions, and binders fulfillment curves."}
                          </p>
                        </div>

                        {/* Interactive UI stats meters */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2 flex-1 items-center">
                          {/* Radial Progress representation */}
                          <div className="bg-black/25 border border-white/5 rounded-2xl p-4 flex flex-col items-center justify-center relative">
                            <div className="relative w-24 h-24 flex items-center justify-center">
                              <svg className="w-full h-full transform -rotate-90">
                                <circle
                                  cx="48"
                                  cy="48"
                                  r="40"
                                  className="stroke-white/5 fill-transparent"
                                  strokeWidth="6"
                                />
                                <circle
                                  cx="48"
                                  cy="48"
                                  r="40"
                                  className="stroke-orange-500 fill-transparent transition-all duration-700"
                                  strokeWidth="6"
                                  strokeDasharray={2 * Math.PI * 40}
                                  strokeDashoffset={2 * Math.PI * 40 * (1 - demoProgressPercentage / 100)}
                                  strokeLinecap="round"
                                />
                              </svg>
                              <div className="absolute flex flex-col items-center justify-center">
                                <span className="text-xl font-black text-white">{demoProgressPercentage}%</span>
                                <span className="text-[8px] font-black text-gray-500 uppercase tracking-widest">{lang === 'es' ? 'ALBUM' : 'BINDER'}</span>
                              </div>
                            </div>
                          </div>

                          {/* Linear progress breakdown */}
                          <div className="bg-black/25 border border-white/5 rounded-2xl p-4 space-y-3.5 flex flex-col justify-center">
                            <div className="space-y-1">
                              <div className="flex justify-between text-[10px] text-gray-300 font-bold leading-none uppercase">
                                <span>Winner Promos</span>
                                <span>{landingDemoInv['FB10-040_UB_26_V3_W'] ? '100%' : '0%'}</span>
                              </div>
                              <div className="w-full h-1.5 bg-black rounded-full overflow-hidden">
                                <div className="h-full bg-blue-500 rounded-full transition-all duration-500" style={{ width: landingDemoInv['FB10-040_UB_26_V3_W'] ? '100%' : '0%' }}></div>
                              </div>
                            </div>
                            <div className="space-y-1">
                              <div className="flex justify-between text-[10px] text-gray-300 font-bold leading-none uppercase">
                                <span>Top 8 Cards</span>
                                <span>{landingDemoInv['FB09-096_UB_26_V3_T8'] ? '100%' : '0%'}</span>
                              </div>
                              <div className="w-full h-1.5 bg-black rounded-full overflow-hidden">
                                <div className="h-full bg-yellow-500 rounded-full transition-all duration-500" style={{ width: landingDemoInv['FB09-096_UB_26_V3_T8'] ? '100%' : '0%' }}></div>
                              </div>
                            </div>
                            <div className="space-y-1">
                              <div className="flex justify-between text-[10px] text-gray-300 font-bold leading-none uppercase">
                                <span>Participation</span>
                                <span>{Math.round(((landingDemoInv['FP-092_UB26_3'] || 0) / 4) * 100)}%</span>
                              </div>
                              <div className="w-full h-1.5 bg-black rounded-full overflow-hidden">
                                <div className="h-full bg-red-500 rounded-full transition-all duration-500" style={{ width: `${Math.round(((landingDemoInv['FP-092_UB26_3'] || 0) / 4) * 100)}%` }}></div>
                              </div>
                            </div>
                          </div>
                        </div>

                        <p className="text-[9px] text-center text-orange-400 bg-orange-500/5 border border-orange-500/10 p-2 rounded-xl font-bold uppercase tracking-wider">
                          {lang === 'es' 
                            ? '📈 Se reestructura automáticamente al cambiar tus filtros de playset.' 
                            : '📈 Dashboards restructure instantenously upon altering binder filter options.'}
                        </p>
                      </motion.div>
                    )}

                    {/* SIMULATED WORKFLOW 4: TROPHY BADGES CABINET */}
                    {landingDemoTab === 'achievements' && (
                      <motion.div
                        key="demo-achievements"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="space-y-4 flex-1 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-0 mb-2">
                            <h4 className="text-[11px] font-black uppercase text-orange-400 tracking-wider flex items-center gap-2 bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded">
                              <Trophy size={11} className="text-orange-400 animate-pulse" />
                              {lang === 'es' ? 'Logros de Coleccionista' : 'Collector Milestones'}
                            </h4>
                            <span className="text-[9px] font-mono text-gray-500 uppercase tracking-widest">
                              {lang === 'es' ? 'Retos' : 'Unlockables'}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400">
                            {lang === 'es'
                              ? 'Consigue medallas virtuales con tu progreso. ¡Añade cartas en la pestaña anterior para desbloquear estos logros!'
                              : "Earn dynamic trophies as your collection grows. Increment card quantities in the Archivador tab to activate them!"}
                          </p>
                        </div>

                        {/* Interactive Medals Display Board */}
                        <div className="grid grid-cols-3 gap-3 py-1 flex-1 items-center">
                          {/* Rookie Collector Medal */}
                          {(() => {
                            const isUnlocked = currentDemoRegistered >= 1;
                            return (
                              <div className={`relative bg-black/20 border rounded-2xl p-3.5 flex flex-col items-center text-center transition-all ${
                                isUnlocked 
                                  ? 'border-yellow-500/30 bg-gradient-to-b from-yellow-500/5 to-transparent shadow-[0_0_15px_rgba(234,179,8,0.1)]' 
                                  : 'border-white/5 opacity-40'
                              }`}>
                                <div className={`w-11 h-11 rounded-full flex items-center justify-center mb-2.5 border-2 ${
                                  isUnlocked 
                                    ? 'bg-yellow-500/10 border-yellow-500 text-yellow-400 animate-bounce' 
                                    : 'bg-white/5 border-gray-600 text-gray-500'
                                }`}>
                                  <Trophy size={18} />
                                </div>
                                <h5 className="text-[9.5px] font-black text-white uppercase tracking-tight truncate max-w-full">
                                  {lang === 'es' ? 'Iniciado' : 'Rookie'}
                                </h5>
                                <p className="text-[7.5px] text-gray-400 mt-1 leading-snug">
                                  {lang === 'es' ? 'Registra una carta' : 'Own first card'}
                                </p>
                                <span className={`text-[6.5px] font-black uppercase mt-2 px-1.5 py-0.5 rounded ${
                                  isUnlocked ? 'bg-yellow-500/20 text-yellow-300' : 'bg-black/40 text-gray-500'
                                }`}>
                                  {isUnlocked ? (lang === 'es' ? 'CONSEGUIDO ✓' : 'UNLOCKED ✓') : (lang === 'es' ? 'BLOQUEADO' : 'LOCKED')}
                                </span>
                              </div>
                            );
                          })()}

                          {/* Master Playset Medal */}
                          {(() => {
                            const isUnlocked = Object.values(landingDemoInv).some(qty => qty === 4);
                            return (
                              <div className={`relative bg-black/20 border rounded-2xl p-3.5 flex flex-col items-center text-center transition-all ${
                                isUnlocked 
                                  ? 'border-orange-500/30 bg-gradient-to-b from-orange-500/5 to-transparent shadow-[0_0_15px_rgba(249,115,22,0.1)]' 
                                  : 'border-white/5 opacity-40'
                              }`}>
                                <div className={`w-11 h-11 rounded-full flex items-center justify-center mb-2.5 border-2 ${
                                  isUnlocked 
                                    ? 'bg-orange-500/10 border-orange-500 text-orange-400' 
                                    : 'bg-white/5 border-gray-600 text-gray-500'
                                }`}>
                                  <Award size={18} />
                                </div>
                                <h5 className="text-[9.5px] font-black text-white uppercase tracking-tight truncate max-w-full">
                                  {lang === 'es' ? 'Playset' : 'Playset'}
                                </h5>
                                <p className="text-[7.5px] text-gray-400 mt-1 leading-snug">
                                  {lang === 'es' ? 'Consigue x4 copias' : 'Reach x4 playset'}
                                </p>
                                <span className={`text-[6.5px] font-black uppercase mt-2 px-1.5 py-0.5 rounded ${
                                  isUnlocked ? 'bg-orange-500/20 text-orange-300' : 'bg-black/40 text-gray-500'
                                }`}>
                                  {isUnlocked ? (lang === 'es' ? 'CONSEGUIDO ✓' : 'UNLOCKED ✓') : (lang === 'es' ? 'BLOQUEADO' : 'LOCKED')}
                                </span>
                              </div>
                            );
                          })()}

                          {/* Epic Hunter Medal */}
                          {(() => {
                            const isUnlocked = currentDemoRegistered >= 4;
                            return (
                              <div className={`relative bg-black/20 border rounded-2xl p-3.5 flex flex-col items-center text-center transition-all ${
                                isUnlocked 
                                  ? 'border-blue-500/30 bg-gradient-to-b from-blue-500/5 to-transparent shadow-[0_0_15px_rgba(59,130,246,0.1)]' 
                                  : 'border-white/5 opacity-40'
                              }`}>
                                <div className={`w-11 h-11 rounded-full flex items-center justify-center mb-2.5 border-2 ${
                                  isUnlocked 
                                    ? 'bg-blue-500/10 border-blue-500 text-blue-400' 
                                    : 'bg-white/5 border-gray-600 text-gray-500'
                                }`}>
                                  <Zap size={18} />
                                </div>
                                <h5 className="text-[9.5px] font-black text-white uppercase tracking-tight truncate max-w-full">
                                  {lang === 'es' ? 'Cazador' : 'Hunter'}
                                </h5>
                                <p className="text-[7.5px] text-gray-400 mt-1 leading-snug">
                                  {lang === 'es' ? 'Reúne 4 cartas' : 'Gather 4 cards'}
                                </p>
                                <span className={`text-[6.5px] font-black uppercase mt-2 px-1.5 py-0.5 rounded ${
                                  isUnlocked ? 'bg-blue-500/20 text-blue-300' : 'bg-black/40 text-gray-500'
                                }`}>
                                  {isUnlocked ? (lang === 'es' ? 'CONSEGUIDO ✓' : 'UNLOCKED ✓') : (lang === 'es' ? 'BLOQUEADO' : 'LOCKED')}
                                </span>
                              </div>
                            );
                          })()}
                        </div>

                        <p className="text-[9px] text-center text-orange-400 bg-orange-500/5 border border-orange-500/10 p-2 rounded-xl font-bold uppercase tracking-wider">
                          {lang === 'es' 
                            ? '✨ ¡Completa la colección entera para conseguir los Logros del juego real!' 
                            : '✨ Complete your full digital binders inside the dashboard to secure final Achievements!'}
                        </p>
                      </motion.div>
                    )}

                  </AnimatePresence>
                </div>

              </div>

              {/* Badges footer */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white/[0.02]/80 border border-white/5 p-4 rounded-xl flex items-start gap-3 text-left">
                  <div className="w-8 h-8 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center shrink-0">
                    <Swords className="text-orange-400" size={15} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-white uppercase mb-0.5">{lang === 'es' ? 'Doble Formato' : 'Dual Engine'}</h4>
                    <p className="text-[10px] text-gray-400 leading-normal">{lang === 'es' ? 'Configuraciones de Fusion World y Masters por separado.' : 'Fusion World & Masters separated layouts in parallel.'}</p>
                  </div>
                </div>

                <div className="bg-white/[0.02]/80 border border-white/5 p-4 rounded-xl flex items-start gap-3 text-left">
                  <div className="w-8 h-8 rounded-lg bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center shrink-0">
                    <Award className="text-yellow-400" size={15} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-white uppercase mb-0.5">{lang === 'es' ? 'Retos y Logros' : 'Trophy Badges'}</h4>
                    <p className="text-[10px] text-gray-400 leading-normal">{lang === 'es' ? 'Completa tareas y acumula medallas en tu estantería virtual.' : 'Earn permanent collectible achievement pins inside your profile.'}</p>
                  </div>
                </div>

                <div className="bg-white/[0.02]/80 border border-white/5 p-4 rounded-xl flex items-start gap-3 text-left">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
                    <Zap className="text-blue-400" size={15} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-white uppercase mb-0.5">{lang === 'es' ? 'Sincronizado' : 'Cloud Dynamic'}</h4>
                    <p className="text-[10px] text-gray-400 leading-normal">{lang === 'es' ? 'Fácil guardado en la nube y sincronización multiplataforma automática.' : 'Real-time cloud backup with automatic cross-platform synchronization.'}</p>
                  </div>
                </div>
              </div>

            </section>

          </div>

        </main>

        {/* LOGIN MODAL */}
        <AnimatePresence>
          {showLoginModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
              onClick={() => setShowLoginModal(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                transition={{ type: 'spring', duration: 0.4 }}
                className="w-full max-w-sm bg-[#101010]/95 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-[0_25px_60px_rgba(0,0,0,0.85)] relative"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Close Button */}
                <button
                  onClick={() => setShowLoginModal(false)}
                  className="absolute top-4 right-4 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 p-2 rounded-xl border border-white/5 transition-all outline-none"
                >
                  <X size={15} />
                </button>

                <div>
                  <div className="w-20 h-20 rounded-2xl mx-auto mb-6 flex items-center justify-center shadow-[0_0_30px_rgba(234,88,12,0.35)] overflow-hidden border-2 border-white/10">
                    <img 
                      src="/portada.jpg" 
                      alt="DBS Tracker Logo" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  <h3 className="text-2xl font-black text-white text-center uppercase italic tracking-tight mb-1">
                    {emailAuth.isLogin 
                      ? (lang === 'es' ? 'Iniciar Sesión' : 'Sign In') 
                      : (lang === 'es' ? 'Crear Cuenta' : 'Create Account')}
                  </h3>
                  <p className="text-xs text-gray-400 text-center mb-6 max-w-xs mx-auto">
                    {lang === 'es'
                      ? 'Inicia sesión para poder guardar, ordenar y recuperar tu colección desde cualquier móvil u ordenador.'
                      : 'Keep details, stats, achievements and cards backups updated seamlessly across all your devices.'}
                  </p>
                  
                  <div className="flex flex-col gap-4 w-full">
                    {/FBAN|FBAV|Instagram|WhatsApp|Line|LinkedIn|Snapchat|Viber|Threads/i.test(navigator.userAgent) && (
                      <div className="bg-red-500/20 border border-red-500/50 p-3 rounded-xl text-left mb-2">
                        <div className="flex items-start gap-2.5">
                          <AlertTriangle className="text-red-500 shrink-0 mt-0.5" size={16} />
                          <div>
                            <h3 className="text-red-400 font-bold text-xs mb-0.5">{lang === 'es' ? 'Aviso importante' : 'Important Notice'}</h3>
                            <p className="text-gray-300 text-[10px] leading-relaxed">
                              {lang === 'es' 
                                ? 'Has abierto la app desde WhatsApp o similar. Para poder unirte o iniciar sesión con Google correctamente, haz clic en los tres puntos superiores y ábrelo en Safari o Chrome.' 
                                : 'You are inside an embedded web view. To avoid issues with Google Auth, consider opening in standard Chrome or Safari.'}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleLogin}
                      className="w-full py-3.5 bg-white text-black font-black rounded-xl hover:bg-gray-150 hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-3 shadow-md uppercase tracking-tight text-xs"
                    >
                      <img src="https://www.google.com/favicon.ico" className="w-4 h-4" alt="Google Logo" />
                      {lang === 'es' ? 'Entrar con Google' : 'Sign in with Google'}
                    </button>

                    <div className="flex items-center gap-3 my-1">
                      <div className="h-px bg-white/10 flex-1"></div>
                      <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest leading-none">
                        {lang === 'es' ? 'O usa tu correo' : 'OR USER EMAIL'}
                      </span>
                      <div className="h-px bg-white/10 flex-1"></div>
                    </div>

                    <form onSubmit={handleEmailSubmit} className="flex flex-col gap-3">
                      <input
                        type="email"
                        placeholder="Email"
                        value={emailAuth.email}
                        onChange={e => setEmailAuth(p => ({...p, email: e.target.value}))}
                        className="w-full px-4 py-2.5 bg-black/40 border-2 border-white/5 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition-colors"
                        autoComplete="email"
                      />
                      <input
                        type="password"
                        placeholder={lang === 'es' ? 'Contraseña' : 'Password'}
                        value={emailAuth.password}
                        onChange={e => setEmailAuth(p => ({...p, password: e.target.value}))}
                        className="w-full px-4 py-2.5 bg-black/40 border-2 border-white/5 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition-colors"
                        autoComplete="current-password"
                      />
                      {emailAuth.error && (
                        <p className="text-red-400 text-[11px] font-bold text-center">{emailAuth.error}</p>
                      )}
                      
                      <button
                        type="submit"
                        className="w-full py-3 bg-orange-600 text-white font-black rounded-xl hover:bg-orange-500 hover:scale-[1.01] active:scale-95 transition-all shadow-md uppercase tracking-tight text-xs border border-orange-500/50 mt-1"
                      >
                        {emailAuth.isLogin ? (lang === 'es' ? 'Entrar' : 'Sign In') : (lang === 'es' ? 'Registrarme' : 'Sign Up')}
                      </button>
                    </form>
                    
                    <button
                      type="button"
                      onClick={() => setEmailAuth(p => ({...p, isLogin: !p.isLogin, error: ''}))}
                      className="mt-1 text-[11.5px] font-bold text-gray-400 hover:text-white transition-colors underline decoration-white/20 underline-offset-4 text-center"
                    >
                      {emailAuth.isLogin 
                        ? (lang === 'es' ? '¿No tienes cuenta? Registrate aquí' : "Don't have an account? Sign up here")
                        : (lang === 'es' ? '¿Ya tienes cuenta? Entra aquí' : "Already have an account? Sign in here")}
                    </button>
                  </div>
                </div>

                <div className="mt-8 pt-4 border-t border-white/[0.05] text-center">
                  <p className="text-[10px] text-gray-500 font-semibold leading-normal">
                    {lang === 'es'
                      ? 'DBSCG Tracker es una herramienta gratuita y sin ánimo de lucro diseñada para fans. Las marcas, nombres e imágenes pertenecen a Bandai Co., Ltd.'
                      : 'DBSCG Tracker is a free fan-made companion. Intellectual attributes and visual card files belong to Bandai Co., Ltd.'}
                  </p>
                </div>

              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Footer with Legal Links */}
        <footer className="relative z-20 border-t border-white/[0.05] bg-black/60 backdrop-blur-md py-6 px-4 mt-auto">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-gray-400">DBSCG TRACKER</span>
              <span>© {new Date().getFullYear()}</span>
            </div>
            
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 font-bold text-gray-400">
              <button 
                onClick={() => setActivePolicyDoc('terms')}
                className="hover:text-orange-500 hover:underline transition-colors outline-none cursor-pointer"
              >
                {lang === 'es' ? 'Aviso Legal' : 'Legal Notice'}
              </button>
              <button 
                onClick={() => setActivePolicyDoc('privacy')}
                className="hover:text-orange-500 hover:underline transition-colors outline-none cursor-pointer"
              >
                {lang === 'es' ? 'Política de Privacidad' : 'Privacy Policy'}
              </button>
              <button 
                onClick={() => setActivePolicyDoc('cookies')}
                className="hover:text-orange-500 hover:underline transition-colors outline-none cursor-pointer"
              >
                {lang === 'es' ? 'Política de Cookies' : 'Cookie Policy'}
              </button>
            </div>
          </div>
        </footer>

        {/* LEGAL DOCUMENT MODAL */}
        {activePolicyDoc && (
          <Suspense fallback={null}>
            <LegalPolicyModal 
              activeDoc={activePolicyDoc} 
              onClose={() => setActivePolicyDoc(null)} 
              onChangeDoc={(doc) => setActivePolicyDoc(doc)}
              lang={lang} 
            />
          </Suspense>
        )}

        {/* COOKIE CONSENT BANNER */}
        <AnimatePresence>
          {showCookieBanner && (
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md z-50 bg-[#141414] border border-white/10 rounded-2xl p-5 shadow-[0_20px_50px_rgba(0,0,0,0.8)] backdrop-blur-md flex flex-col gap-4 text-left"
            >
              <div className="flex items-start gap-3">
                <div className="p-2 bg-orange-500/10 rounded-lg text-orange-400 shrink-0">
                  <Info size={18} />
                </div>
                <div>
                  <h4 className="text-sm font-black text-white uppercase tracking-wider mb-1">
                    {lang === 'es' ? 'Uso de Cookies' : 'Cookie Usage'}
                  </h4>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    {lang === 'es'
                      ? 'Utilizamos cookies técnicas y almacenamiento local para recordar tu idioma, guardar tus sesiones de inicio y recordar tus preferencias. No utilizamos cookies de marketing ni rastreo.'
                      : 'We use technical cookies and local storage to remember your language, secure your sign-in sessions, and save preferences. No marketing or tracking cookies are used.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 border-t border-white/5 pt-3">
                <button
                  onClick={() => setActivePolicyDoc('cookies')}
                  className="text-xs font-bold text-gray-400 hover:text-white transition-colors underline underline-offset-4 cursor-pointer outline-none"
                >
                  {lang === 'es' ? 'Saber más' : 'Read Policy'}
                </button>
                <button
                  onClick={() => {
                    safeStorage.setItem('cookie_consent_accepted', 'true');
                    setShowCookieBanner(false);
                  }}
                  className="bg-orange-600 hover:bg-orange-500 active:scale-95 text-xs text-white px-4 py-2 rounded-xl font-black uppercase tracking-wider border border-orange-500/50 transition-all shadow-md cursor-pointer"
                >
                  {lang === 'es' ? 'Aceptar' : 'Accept'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  if (profile && !profile.hasAcceptedTerms) {
    return (
      <div className="min-h-screen bg-[#121212] flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
        <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-orange-500/10 via-black to-black opacity-60"></div>
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-[#1E1E1E] border border-white/10 rounded-3xl p-6 sm:p-10 max-w-2xl w-full shadow-2xl relative z-10 flex flex-col max-h-[90vh]"
        >
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 bg-orange-500/10 rounded-full flex items-center justify-center">
              <Shield size={24} className="text-orange-500" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight">
              {lang === 'es' ? 'Términos y Condiciones' : 'Terms & Conditions'}
            </h2>
          </div>
          
          <div className="overflow-y-auto pr-4 mb-8 space-y-6 text-gray-300 text-sm leading-relaxed custom-scrollbar flex-1 border border-white/5 rounded-2xl p-6 bg-black/40">
            <section>
              <h3 className="text-white font-bold text-base mb-2">{lang === 'es' ? '1. Uso de la Aplicación' : '1. App Usage'}</h3>
              <p>{lang === 'es' ? 'DBS Tracker es una aplicación no oficial creada por fans para gestionar colecciones del Dragon Ball Super Card Game. Todos los derechos de imágenes y nombres de las cartas pertenecen a Bandai Co., Ltd. y Bird Studio/Shueisha, Toei Animation.' : 'DBS Tracker is an unofficial fan-made app for managing Dragon Ball Super Card Game collections. All rights to card images and names belong to Bandai Co., Ltd. and Bird Studio/Shueisha, Toei Animation.'}</p>
            </section>
            
            <section>
              <h3 className="text-white font-bold text-base mb-2">{lang === 'es' ? '2. Privacidad de Datos' : '2. Data Privacy'}</h3>
              <p>{lang === 'es' ? 'Tu información de inicio de sesión, inventario y estadísticas se almacenan de forma segura en Google Cloud (Firebase). No compartimos ni vendemos tu información personal a terceros. Los datos recabados se utilizan exclusivamente para el funcionamiento de la aplicación.' : 'Your login info, inventory, and stats are securely stored on Google Cloud (Firebase). We do not share or sell your personal information to third parties. Collected data is used exclusively for the application\'s operation.'}</p>
            </section>

            <section>
              <h3 className="text-white font-bold text-base mb-2">{lang === 'es' ? '3. Disponibilidad y Servicio' : '3. Availability and Service'}</h3>
              <p>{lang === 'es' ? 'Esta herramienta es gratuita y hacemos un gran esfuerzo para mantenerla online de forma continua, pero se proporciona "tal cual". Podría experimentar tiempos de inactividad o pérdida de datos. No nos hacemos responsables por eventuales discrepancias en tu inventario.' : 'This tool is free and we make a great effort to keep it continuously online, but it is provided "as is". You might experience downtime or data loss. We are not responsible for eventual discrepancies in your inventory.'}</p>
            </section>

            <section>
              <h3 className="text-white font-bold text-base mb-2">{lang === 'es' ? '4. Conducta' : '4. Conduct'}</h3>
              <p>{lang === 'es' ? 'El abuso del sistema, incluyendo múltiples cuentas automatizadas, extracción masiva de datos (scraping) u otra acción que perjudique el servidor, resultará en el acceso denegado.' : 'System abuse, including multiple automated accounts, data scraping, or any action that harms the server, will result in access denial.'}</p>
            </section>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 mt-auto border-t border-white/5 pt-6">
            <button 
              onClick={() => signOut(auth)}
              className="flex-1 py-4 bg-white/5 text-white font-bold rounded-xl hover:bg-white/10 active:scale-95 transition-all uppercase tracking-wider text-sm flex justify-center items-center gap-2"
            >
              <X size={18} />
              {lang === 'es' ? 'Rechazar y Salir' : 'Decline & Exit'}
            </button>
            <button 
              onClick={async () => {
                try {
                  await updateDoc(doc(db, 'users', user.uid), { 
                    hasAcceptedTerms: true,
                    acceptedTermsAt: serverTimestamp()
                  });
                } catch (err) {
                  console.error(err);
                  handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
                }
              }}
              className="flex-1 py-4 bg-orange-600 text-white font-black rounded-xl hover:bg-orange-500 active:scale-95 transition-all shadow-xl uppercase tracking-wider text-sm flex justify-center items-center gap-2 border border-orange-500/50"
            >
              <CheckCircle2 size={18} />
              {lang === 'es' ? 'Aceptar y Entrar' : 'Accept & Enter'}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#121212] text-gray-100 pb-32 lg:pb-10 lg:pl-20 xl:pl-56 font-sans">
      {/* Quota Exceeded Warning - Only visible to owner */}
      {isQuotaExceeded && user?.email === 'anulix1983@gmail.com' && (
        <div className="fixed top-0 inset-x-0 z-[1000] flex flex-col items-center">
          <button 
             onClick={() => setShowQuotaDetails(!showQuotaDetails)}
             className="bg-red-600 text-white px-4 py-1 text-[10px] font-black uppercase tracking-widest flex items-center gap-2 rounded-b shadow-xl border-x border-b border-red-500 hover:bg-red-500 transition-colors"
          >
             <Zap size={14} className={showQuotaDetails ? "" : "animate-pulse"} />
             <span>{showQuotaDetails ? 'Ocultar Alerta de Cuota' : 'ALERTA DE CUOTA EXCEDIDA (Pulsar para ver)'}</span>
          </button>
          
          {showQuotaDetails && (
            <div className="bg-red-600 w-full text-white p-3 text-[10px] flex flex-col items-center justify-center gap-2 shadow-xl border-b border-red-500 mt-0">
               <div className="flex items-center justify-center gap-4 w-full">
                  <div className="flex items-center gap-2 font-black uppercase tracking-widest">
                    <Zap size={14} className="animate-pulse" />
                    <span>ERROR DE RECURSOS (PLATAFORMA). Si estás en el Plan Blaze, revisa tus límites de presupuesto o cuotas en la Google Cloud Console.</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => {
                        setIsQuotaExceeded(false);
                        window.location.reload();
                      }}
                      className="px-3 py-1 bg-white text-red-600 hover:bg-white/90 font-bold rounded shadow-sm transition-colors uppercase tracking-widest"
                    >
                      Reintentar
                    </button>
                  </div>
               </div>
               
              <div className="max-w-2xl mx-auto mt-3 w-full bg-black/30 p-3 rounded border border-white/10 normal-case font-normal text-[11px] whitespace-pre-wrap leading-relaxed">
                <div className="font-bold text-red-300 mb-1 border-b border-white/10 pb-1">DIAGNÓSTICO TÉCNICO:</div>
                {quotaErrorMessage 
                  ? `Error Original: ${quotaErrorMessage}\n\nSi estás en el Plan Blaze y ves "Google Maps Platform Transition Account", es probable que tu proyecto esté vinculado a una cuenta de facturación heredada o restringida que ignora el plan de Firebase.\n\nDebes ir a Google Cloud Console > Facturación y asegurarte de que el proyecto esté vinculado a una CUENTA DE FACTURACIÓN PERSONAL ACTIVA con tarjeta de crédito válida.`
                  : "No se capturó el mensaje de error específico, pero Firebase ha denegado la solicitud por falta de cuota o recursos.\n\nSi estás en el Plan Blaze, revisa tus límites de presupuesto en la Google Cloud Console y asegúrate de que el Administrador de la Cuenta de Facturación (Google Maps Transition) te haya dado permisos o vincula el proyecto a una nueva cuenta."}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Language Selector Overlay for New Users */}
      <AnimatePresence>
        {showLanguageSelector && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-[#121212] flex flex-col items-center justify-center p-6 text-center"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="max-w-xs w-full space-y-8"
            >
              <div className="w-24 h-24 rounded-3xl mx-auto flex items-center justify-center shadow-[0_0_50px_rgba(250,204,21,0.2)] overflow-hidden border-2 border-yellow-400">
                <Globe size={40} className="text-yellow-400" />
              </div>
              
              <div className="space-y-2">
                <h2 className="text-3xl font-black text-white italic uppercase tracking-tighter italic">Selecciona Idioma</h2>
                <p className="text-gray-400 text-sm">Select your language</p>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <button
                  onClick={() => handleLanguageSelect('es')}
                  className="group relative flex items-center justify-between p-5 bg-white/5 border border-white/10 rounded-2xl hover:bg-yellow-400/10 hover:border-yellow-400/50 transition-all text-left"
                >
                  <div className="flex items-center gap-4">
                    <span className="text-2xl">🇪🇸</span>
                    <span className="font-bold text-white group-hover:text-yellow-400 transition-colors uppercase italic tracking-tighter">Español</span>
                  </div>
                  <ChevronRight size={20} className="text-gray-600 group-hover:text-yellow-400" />
                </button>

                <button
                  onClick={() => handleLanguageSelect('en')}
                  className="group relative flex items-center justify-between p-5 bg-white/5 border border-white/10 rounded-2xl hover:bg-yellow-400/10 hover:border-yellow-400/50 transition-all text-left"
                >
                  <div className="flex items-center gap-4">
                    <span className="text-2xl">🇺🇸</span>
                    <span className="font-bold text-white group-hover:text-yellow-400 transition-colors uppercase italic tracking-tighter">English</span>
                  </div>
                  <ChevronRight size={20} className="text-gray-600 group-hover:text-yellow-400" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 lg:left-20 xl:left-56 bg-[#1E1E1E]/85 backdrop-blur-md z-40 border-b border-white/5 px-4 sm:px-6 lg:px-8 py-3 max-w-md mx-auto rounded-b-2xl shadow-xl sm:max-w-none sm:rounded-none">
        <div className="flex justify-between items-center w-full max-w-7xl mx-auto">
          <div className="flex items-center gap-2">
            {activeTab === 'collection' && (currentCollectionCategory !== null || filters.expansion !== 'Todos') && (
              <button 
                onClick={() => {
                  if (returnOrigin && filters.expansion !== 'Todos') {
                    handleReturnToOrigin();
                    return;
                  }
                  if (filters.expansion !== 'Todos') {
                    setFilters({...filters, expansion: 'Todos'});
                  } else if (currentCollectionSubCategory !== null) {
                    const activeCatObj = currentCategories.find(c => c.id === currentCollectionCategory);
                    const isSingleSubCat = activeCatObj && activeCatObj.categories.length === 1 && !['store-events', 'championship', 'coleccionismo'].includes(activeCatObj.id);
                    if (isSingleSubCat) {
                      setCurrentCollectionSubCategory(null);
                      setCurrentCollectionCategory(null);
                    } else {
                      let parentLabel = null;
                      const findParent = (items: any[], currentLabel: string, currentParentLabel: string | null) => {
                        for (const item of items) {
                          if (item.label === currentLabel || item.id === currentLabel) {
                            parentLabel = currentParentLabel;
                            return true;
                          }
                          if (item.subItems) {
                            if (findParent(item.subItems, currentLabel, item.label)) return true;
                          }
                        }
                        return false;
                      };
                      for (const group of currentGroups) {
                        if (findParent(group.items, currentCollectionSubCategory, null)) break;
                      }
                      if (parentLabel && parentLabel !== 'Store Events' && parentLabel !== 'Championship' && parentLabel !== 'Coleccionismo' && parentLabel !== 'Promos') {
                        setCurrentCollectionSubCategory(parentLabel);
                      } else {
                        setCurrentCollectionSubCategory(null);
                      }
                    }
                  } else {
                    setCurrentCollectionCategory(null);
                  }
                  window.scrollTo(0, 0);
                }}
                className="flex items-center sm:gap-2 bg-white/5 px-2 sm:px-3 py-1.5 rounded-full border border-white/5 text-orange-500 hover:bg-orange-500/10 transition-all active:scale-95"
              >
                <ChevronLeft size={16} />
                <span className="hidden sm:inline text-[10px] font-black uppercase tracking-widest">{lang === 'es' ? 'VOLVER' : 'BACK'}</span>
              </button>
            )}

            <button 
              onClick={() => {
                const newType = gameType === 'masters' ? 'fusion' : 'masters';
                handleSwitchGame(newType);
              }}
              className={`${activeTab === 'collection' && (currentCollectionCategory !== null || filters.expansion !== 'Todos') ? 'hidden sm:flex' : 'flex'} items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all ${
                gameType === 'fusion' 
                  ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-500' 
                  : 'bg-orange-500/10 border-orange-500/30 text-orange-500'
              }`}
            >
              <Zap size={12} />
              <span className="text-[10px] font-black uppercase tracking-tight">
                {gameType === 'fusion' ? 'Fusion World' : 'Masters'}
              </span>
            </button>

            {/* Goal Toggle Mini */}
            <button 
              onClick={() => {
                const newGoal = collectionGoal === 'collector' ? 'player' : 'collector';
                setCollectionGoal(newGoal);
                if (user) updateProfileFields({ collectionGoal: newGoal });
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all ${
                collectionGoal === 'player' 
                  ? 'bg-orange-500/10 border-orange-500/30 text-orange-500' 
                  : 'bg-white/5 border-white/5 text-gray-500'
              }`}
            >
              {collectionGoal === 'player' ? <Sword size={12} /> : <Library size={12} />}
              <span className="text-[10px] font-black uppercase tracking-tight">
                {collectionGoal === 'player' ? t.player : t.collector}
              </span>
            </button>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-3">
            {activeTab === 'collection' && filters.expansion !== 'Todos' && (
              <motion.button 
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsSearchOpen(!isSearchOpen)}
                className={`p-2 rounded-full transition-colors ${isSearchOpen ? 'bg-orange-400 text-black' : 'text-gray-500 hover:text-gray-300'}`}
              >
                <Search size={22} />
              </motion.button>
            )}

            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={() => setIsExportModalOpen(true)}
              title={lang === 'es' ? 'Exportar colección (CSV Time Chamber / Excel)' : 'Export collection (Time Chamber CSV / Excel)'}
              aria-label={lang === 'es' ? 'Exportar colección' : 'Export collection'}
              className="flex items-center gap-1.5 px-2.5 py-2 sm:px-3 rounded-full bg-white/5 hover:bg-orange-500/15 border border-white/10 hover:border-orange-500/30 text-gray-300 hover:text-orange-400 transition-all cursor-pointer"
            >
              <Download size={16} />
              <span className="hidden md:inline text-[10px] font-black uppercase tracking-wider">
                {lang === 'es' ? 'Exportar' : 'Export'}
              </span>
            </motion.button>

            <button 
              id="tour-nav-profile"
              onClick={() => setActiveTab('profile')}
              className={`w-10 h-10 rounded-full overflow-hidden border-2 transition-all bg-white/5 flex items-center justify-center ${activeTab === 'profile' ? 'border-orange-500 db-glow-orange' : 'border-white/10'}`}
            >
              <img 
                src={profile?.photoURL || user?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.uid || 'default'}`} 
                alt="Profile" 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.onerror = null;
                  target.src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.uid || 'default'}`;
                }}
              />
            </button>
          </div>
        </div>

        {/* Full-width Search Bar Dropdown */}
        <AnimatePresence>
          {isSearchOpen && activeTab === 'collection' && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden w-full max-w-7xl mx-auto"
            >
              <div className="pt-3 pb-1 px-2 sm:px-6">
                <div className="relative">
                  <input 
                    type="text"
                    placeholder={(() => {
                      if (filters.expansion === 'Todos') return t.searchPlaceholder;
                      const findExpansionName = (items: any[]): string | undefined => {
                        for (const item of items) {
                          if (item.id === filters.expansion) return item.label;
                          if (item.subItems) {
                            const found = findExpansionName(item.subItems);
                            if (found) return found;
                          }
                        }
                      };
                      let expName = undefined;
                      for (const group of currentGroups) {
                        expName = findExpansionName(group.items);
                        if (expName) break;
                      }
                      return expName ? `${lang === 'es' ? 'Buscar en' : 'Search in'} ${expName}...` : t.searchPlaceholder;
                    })()}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    autoFocus
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-12 py-3 text-sm text-white focus:ring-2 focus:ring-orange-500 outline-none transition-all placeholder:text-gray-500"
                  />
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                  {searchQuery && (
                    <button 
                      onClick={() => setSearchQuery('')}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
                    >
                      <X size={18} />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Compact Sticky Mini-Bar when scrolling down inside a long Collection set */}
      <AnimatePresence>
        {isSetHeaderSticky && activeTab === 'collection' && filters.expansion !== 'Todos' && !isSearchOpen && (
          <motion.div
            initial={{ y: -16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -16, opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed top-[65px] left-0 right-0 lg:left-20 xl:left-56 z-30 bg-[#161616]/95 backdrop-blur-xl border-b border-white/10 shadow-lg"
          >
            <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="text-xs font-black text-white uppercase italic truncate">
                  {getExpansionName(filters.expansion)}
                </span>
                {currentSetHeaderStats && (
                  <span className="text-[10px] font-black text-orange-400 bg-orange-500/10 border border-orange-500/20 px-1.5 py-0.5 rounded-md shrink-0 leading-none">
                    {currentSetHeaderStats.owned}/{currentSetHeaderStats.total}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => setFilters(prev => ({ ...prev, owned: prev.owned === 'not-owned' ? 'all' : 'not-owned' }))}
                  className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all ${
                    filters.owned === 'not-owned'
                      ? 'bg-orange-500 text-white border-orange-400'
                      : 'bg-white/5 text-gray-400 border-white/10 hover:text-white'
                  }`}
                >
                  {lang === 'es' ? 'Faltan' : 'Missing'}
                </button>
                <button
                  onClick={() => setIsFilterSheetOpen(true)}
                  className={`relative p-1.5 rounded-lg border transition-all ${
                    activeFilterBadgeCount > 0
                      ? 'bg-orange-500/15 text-orange-400 border-orange-500/40'
                      : 'bg-white/5 text-gray-400 border-white/10 hover:text-white'
                  }`}
                  title={t.filters}
                >
                  <Filter size={14} />
                  {activeFilterBadgeCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] px-0.5 rounded-full bg-orange-500 text-white text-[8px] font-black flex items-center justify-center border border-[#161616]">
                      {activeFilterBadgeCount}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="p-1.5 rounded-lg bg-white/5 border border-white/10 text-gray-400 hover:text-white transition-all"
                  title={lang === 'es' ? 'Subir arriba' : 'Back to top'}
                >
                  <ArrowUp size={14} />
                </button>
              </div>
            </div>
            {currentSetHeaderStats && (
              <div className="w-full h-0.5 bg-black/50">
                <div
                  className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-300"
                  style={{ width: `${currentSetHeaderStats.pct}%` }}
                />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <main className={`pt-20 px-3.5 sm:px-6 lg:px-8 mx-auto ${(activeTab === 'collection' || activeTab === 'search' || activeTab === 'stats' || (activeTab === 'profile' && profileView === 'achievements')) ? 'max-w-7xl' : 'max-w-5xl'}`}>
        {returnOrigin && activeTab !== 'stats' && !(activeTab === 'profile' && profileView === 'achievements') && (
          <div className="mb-3 flex items-center justify-between gap-2">
            <button
              onClick={handleReturnToOrigin}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/35 text-xs font-black text-orange-300 hover:text-white transition-all cursor-pointer shadow-sm"
            >
              <ChevronLeft size={15} />
              <span>
                {returnOrigin === 'stats'
                  ? (lang === 'es' ? 'Volver a Estadísticas' : 'Back to Stats')
                  : (lang === 'es' ? 'Volver a Logros' : 'Back to Achievements')}
              </span>
            </button>
            <button
              onClick={() => setReturnOrigin(null)}
              className="p-1.5 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-white/5 transition-colors cursor-pointer"
              title={lang === 'es' ? 'Ocultar' : 'Dismiss'}
            >
              <X size={14} />
            </button>
          </div>
        )}
        {activeTab === 'home' && (
          <div className="space-y-4">
            <Dashboard 
              cards={cards} 
              inventory={inventory} 
              collectionGoal={collectionGoal}
              lang={lang}
              recentlyAddedCards={recentlyAddedCards}
              setSelectedCard={setSelectedCard}
              isMultiSelectMode={isMultiSelectMode}
              selectedCardIds={selectedCardIds}
              handleLongPress={handleLongPress}
              toggleCardSelection={toggleCardSelection}
              isInventoryLoading={isInventoryLoading}
              gameType={gameType}
              recentSets={recentSetSummaries}
              almostCompleteSets={almostCompleteSets}
              onOpenSet={openSetDirectly}
              onOpenStats={() => handleTabChange('stats')}
              onOpenAchievements={() => handleTabChange('achievements_shortcut')}
              onOpenPlanner={() => openPlannerDirectly(null)}
              portfolioValuation={portfolioValuation}
              portfolioHistory={portfolioHistory}
              priceUpdatedAt={priceIndex?.updatedAt}
            />
          </div>
        )}

        {activeTab === 'collection' && (
          <div className="space-y-4">
            {/* Clickable Breadcrumbs when navigating inside Collection */}
            {(currentCollectionCategory !== null || filters.expansion !== 'Todos') && (() => {
              const activeCatObj = currentCategories.find(c => c.id === currentCollectionCategory);
              const catLabel = activeCatObj ? (lang === 'es' ? activeCatObj.label.es : activeCatObj.label.en) : null;
              const isSingleSubCat = activeCatObj && activeCatObj.categories.length === 1 && !['store-events', 'championship', 'coleccionismo'].includes(activeCatObj.id);
              const showSubCrumb = currentCollectionSubCategory !== null && !isSingleSubCat;
              const hasSetCrumb = filters.expansion !== 'Todos';

              return (
                <nav aria-label="Breadcrumb" className={`${hasSetCrumb ? 'hidden md:flex' : 'flex'} flex-wrap items-center gap-x-1.5 gap-y-1 text-[10px] font-black uppercase tracking-wider px-1 pt-1`}>
                  <button
                    onClick={() => {
                      setFilters(prev => ({ ...prev, expansion: 'Todos' }));
                      setCurrentCollectionCategory(null);
                      setCurrentCollectionSubCategory(null);
                      window.scrollTo(0, 0);
                    }}
                    className="text-gray-500 hover:text-white transition-colors shrink-0"
                  >
                    {t.collection}
                  </button>
                  {catLabel && (
                    <>
                      <ChevronRight size={12} className="text-gray-700 shrink-0" />
                      <button
                        onClick={() => {
                          setFilters(prev => ({ ...prev, expansion: 'Todos' }));
                          if (isSingleSubCat && activeCatObj) {
                            setCurrentCollectionSubCategory(activeCatObj.categories[0]);
                          } else {
                            setCurrentCollectionSubCategory(null);
                          }
                          window.scrollTo(0, 0);
                        }}
                        className={`transition-colors shrink-0 ${!showSubCrumb && !hasSetCrumb ? 'text-orange-400' : 'text-gray-500 hover:text-white'}`}
                      >
                        {catLabel}
                      </button>
                    </>
                  )}
                  {showSubCrumb && (
                    <>
                      <ChevronRight size={12} className="text-gray-700 shrink-0" />
                      <button
                        onClick={() => {
                          setFilters(prev => ({ ...prev, expansion: 'Todos' }));
                          window.scrollTo(0, 0);
                        }}
                        className={`transition-colors shrink-0 ${!hasSetCrumb ? 'text-orange-400' : 'text-gray-500 hover:text-white'}`}
                      >
                        {currentCollectionSubCategory}
                      </button>
                    </>
                  )}
                  {hasSetCrumb && (
                    <>
                      <ChevronRight size={12} className="text-gray-700 shrink-0" />
                      <span className="text-orange-400 truncate">
                        {getExpansionName(filters.expansion)}
                      </span>
                    </>
                  )}
                </nav>
              );
            })()}

            {filters.expansion === 'Todos' ? (
              <div className="space-y-8">
                {currentCollectionCategory === null ? (
                  /* Level 0: Main Categories */
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-4">
                    {currentCategories.map(cat => {
                      let bgImage = CATEGORY_BG[cat.id];
                      if (!bgImage && cat.categories) {
                        const targetCatName = cat.categories[0];
                        const group = currentGroups.find(g => g.category === targetCatName);
                        if (group && group.items && group.items.length > 0) {
                           let firstCards: Card[] = [];
                           if (group.items[0].subItems && group.items[0].subItems.length > 0) {
                             firstCards = cachedCategoryCards.setMap.get(group.items[0].subItems[0].id + '_sub') || [];
                           } else {
                             firstCards = cachedCategoryCards.setMap.get(group.items[0].id) || [];
                           }
                           if (firstCards.length > 0) {
                             bgImage = firstCards[0].imageUrl;
                             if (bgImage && !bgImage.startsWith('http') && !bgImage.startsWith('/')) {
                                bgImage = '/' + bgImage;
                             }
                           }
                        }
                      }
                      
                      const isLocked = (cat as any).locked;
                      const label = lang === 'es' ? cat.label.es : cat.label.en;
                      const displayLabel = isLocked ? `${label} (Próximamente)` : label;
                      
                      const IconComponent = cat.icon === 'Package' ? Package : cat.icon === 'Layers' ? Layers : cat.icon === 'Expand' ? Expand : cat.icon === 'Star' ? Star : cat.icon === 'Library' ? Library : Library;

                      // Calculate Level 0 Category Progress dynamically based on nested sets
                      const subCategoriesList = cat.categories || [];
                      const groupsForCat = currentGroups.filter((g: any) => subCategoriesList.includes(g.category));
                      const itemsForCat = groupsForCat.flatMap((g: any) => g.items);
                      
                      const cardsInCat = cachedCategoryCards.catMap.get(cat.id) || [];
                      
                      const { total: catTotal, owned: catOwned } = getDeduplicatedStats(cardsInCat, exactInventoryMap, collectionGoal);
                      const catProgress = catTotal > 0 ? Math.min(100, Math.round((catOwned / catTotal) * 100)) : 0;

                      return (
                        <motion.button
                          key={cat.id}
                          whileHover={!isLocked ? { y: -4 } : {}}
                          whileTap={!isLocked ? { scale: 0.98 } : {}}
                          disabled={isLocked}
                          onClick={() => {
                            if (isLocked) return;
                            if (cat.id === 'promos') {
                               setFilters({...filters, expansion: 'FP'});
                            } else if (cat.id === 'energy-markers') {
                               setFilters({...filters, expansion: gameType === 'fusion' ? 'ENM_FW' : 'ENM'});
                            } else if (cat.categories.length === 1 && !['store-events', 'championship', 'coleccionismo'].includes(cat.id)) {
                               setCurrentCollectionCategory(cat.id);
                               setCurrentCollectionSubCategory(cat.categories[0]);
                            } else {
                               setCurrentCollectionCategory(cat.id);
                               setCurrentCollectionSubCategory(null);
                            }
                            window.scrollTo(0, 0);
                          }}
                          className={`group relative bg-[#1E1E1E] p-6 rounded-2xl border border-white/5 overflow-hidden shadow-2xl flex flex-col justify-between gap-6 transition-all min-h-[140px] text-left ${isLocked ? 'opacity-50 grayscale cursor-not-allowed' : 'hover:border-orange-500/30'}`}
                        >
                          {bgImage && (
                            <>
                              <img 
                                src={getOptimizedCardImageUrl(bgImage, 500) || null}
                                onError={(e) => {
                                  const t = e.currentTarget;
                                  if (t.dataset.fallbackStage !== 'direct' && bgImage && t.src !== bgImage) {
                                    t.dataset.fallbackStage = 'direct';
                                    t.src = bgImage;
                                  }
                                }}
                                loading="lazy"
                                decoding="async"
                                alt=""
                                style={{ contentVisibility: 'auto' }}
                                className={`absolute inset-0 w-full h-full object-cover z-0 ${['decks', 'expansions', 'promos', 'energy-markers', 'store-events', 'championship'].includes(cat.id) ? 'object-[50%_25%]' : 'object-center'} opacity-15 pointer-events-none grayscale group-hover:grayscale-0 transition-all duration-500`}
                              />
                              <div className="absolute inset-0 z-1 bg-gradient-to-b from-transparent to-[#1E1E1E]/80 pointer-events-none" />
                            </>
                          )}
                          
                          <div className="relative z-10 w-full flex flex-col items-start text-left">
                            <span className="text-[10px] font-black text-orange-500 uppercase tracking-wider leading-none mb-1">{lang === 'es' ? 'Categoría' : 'Category'}</span>
                            <h3 className="text-xl font-black text-white group-hover:text-orange-500 transition-colors uppercase italic leading-tight">{displayLabel}</h3>
                            {isLocked && <span className="text-[7px] bg-white/10 text-gray-500 px-1.5 py-0.5 rounded mt-1 font-bold">SOON</span>}
                          </div>

                          {!isLocked && (
                            <div className="relative z-10 w-full flex items-center justify-between gap-2 mt-auto pt-2 border-t border-white/5">
                              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                                {catOwned}/{catTotal}
                              </span>
                              <div className="flex items-center gap-2.5">
                                <p className="text-sm font-black text-white">{catProgress}%</p>
                                <div className="w-20 h-2 bg-gray-800 rounded-full overflow-hidden border border-white/5">
                                  <div className="h-full bg-gradient-to-r from-orange-500 to-amber-500" style={{ width: `${catProgress}%` }} />
                                </div>
                              </div>
                            </div>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                ) : currentCollectionSubCategory === null ? (
                  /* Level 1: Subcategories of the selected main category */
                  (() => {
                    const category = currentCategories.find(c => c.id === currentCollectionCategory);
                    if (!category) return null;
                    const isStoreEvents = currentCollectionCategory === 'store-events';
                    const isChampionship = currentCollectionCategory === 'championship';
                    const isColeccionismo = currentCollectionCategory === 'coleccionismo';

                    const subcategories = isColeccionismo
                      ? (currentGroups.find(g => g.category === 'Coleccionismo')?.items.filter(i => !i.isSubItem).map(i => i.label) || []) as string[]
                      : isStoreEvents
                      ? (currentGroups.find(g => g.category === 'Store Events')?.items.map(i => i.label) || []) as string[]
                      : isChampionship
                      ? (currentGroups.find(g => g.category === 'Championship')?.items.map(i => i.label) || []) as string[]
                      : category.categories;

                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {subcategories.map(sub => {
                          const expansionItem = isColeccionismo 
                            ? currentGroups.find(g => g.category === 'Coleccionismo')?.items.find(i => i.label === sub)
                            : isStoreEvents 
                            ? currentGroups.find(g => g.category === 'Store Events')?.items.find(i => i.label === sub)
                            : isChampionship
                            ? currentGroups.find(g => g.category === 'Championship')?.items.find(i => i.label === sub)
                            : null;

                          let itemsInSub: any[] = [];
                          if (isColeccionismo || isStoreEvents || isChampionship) {
                            if (expansionItem) {
                              if (expansionItem.subItems) {
                                itemsInSub = expansionItem.subItems;
                              } else {
                                itemsInSub = [expansionItem];
                              }
                            } else {
                              const directItem = currentGroups.find(g => g.category === 'Coleccionismo' || g.category === 'Store Events' || g.category === 'Championship')?.items.find(i => i.label === sub);
                              if (directItem) {
                                itemsInSub = directItem.subItems || [directItem];
                              }
                            }
                          } else {
                            const group = currentGroups.find(g => g.category === sub);
                            if (group) {
                              itemsInSub = group.items;
                            }
                          }

                          let cardsInSub: Card[] = [];
                          if (isColeccionismo || isStoreEvents || isChampionship) {
                            cardsInSub = itemsInSub.flatMap(item => 
                              cachedCategoryCards.setMap.get(item.id + '_sub') || cachedCategoryCards.setMap.get(item.id) || []
                            );
                          } else {
                            cardsInSub = cachedCategoryCards.subMap.get(sub) || [];
                          }

                          const { total: subTotal, owned: subOwned } = getDeduplicatedStats(cardsInSub, exactInventoryMap, collectionGoal);
                          const subProgress = subTotal > 0 ? Math.min(100, Math.round((subOwned / subTotal) * 100)) : 0;

                          let subBgImage = undefined;
                          if (cardsInSub.length > 0) {
                            subBgImage = cardsInSub[0].imageUrl;
                            if (subBgImage && !subBgImage.startsWith('http') && !subBgImage.startsWith('/')) {
                              subBgImage = '/' + subBgImage;
                            }
                          }

                          const isLocked = expansionItem?.locked;

                          return (
                            <motion.button
                              key={sub}
                              whileHover={!isLocked ? { y: -4 } : {}}
                              whileTap={!isLocked ? { scale: 0.98 } : {}}
                              disabled={isLocked}
                              onClick={() => {
                                if (isLocked) return;
                                setCurrentCollectionSubCategory(sub);
                                window.scrollTo(0, 0);
                              }}
                              className={`group relative bg-[#1E1E1E] p-6 rounded-2xl border border-white/5 overflow-hidden shadow-2xl flex flex-col justify-between gap-6 transition-all min-h-[140px] text-left ${isLocked ? 'opacity-50 grayscale cursor-not-allowed' : 'hover:border-orange-500/30'}`}
                            >
                              {subBgImage && (
                                <>
                                  <img 
                                    src={getOptimizedCardImageUrl(subBgImage, 500) || null}
                                    onError={(e) => {
                                      const target = e.currentTarget;
                                      if (target.dataset.fallbackStage !== 'direct' && subBgImage && target.src !== subBgImage) {
                                        target.dataset.fallbackStage = 'direct';
                                        target.src = subBgImage;
                                      }
                                    }}
                                    loading="lazy"
                                    decoding="async"
                                    alt=""
                                    style={{ contentVisibility: 'auto' }}
                                    className="absolute inset-0 w-full h-full object-cover z-0 object-[50%_25%] opacity-15 pointer-events-none grayscale group-hover:grayscale-0 transition-all duration-500"
                                  />
                                  <div className="absolute inset-0 z-1 bg-gradient-to-b from-transparent to-[#1E1E1E]/80 pointer-events-none" />
                                </>
                              )}
                              
                              <div className="relative z-10 w-full flex flex-col items-start text-left">
                                <span className="text-[10px] font-black text-orange-500 uppercase tracking-wider leading-none mb-1">{lang === 'es' ? 'Colección' : 'Collection'}</span>
                                <h3 className="text-lg font-black text-white group-hover:text-orange-500 transition-colors uppercase italic leading-tight">{sub}</h3>
                                {isLocked && <span className="text-[7px] bg-white/10 text-gray-500 px-1.5 py-0.5 rounded mt-1 font-bold">SOON</span>}
                              </div>

                              {!isLocked && (
                                <div className="relative z-10 w-full flex items-center justify-between gap-2 mt-auto pt-2 border-t border-white/5">
                                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                                    {subOwned}/{subTotal} {lang === 'es' ? 'cartas' : 'cards'}
                                  </span>
                                  <div className="flex items-center gap-2.5">
                                    <p className="text-sm font-black text-white">{subProgress}%</p>
                                    <div className="w-20 h-2 bg-gray-800 rounded-full overflow-hidden border border-white/5">
                                      <div className="h-full bg-gradient-to-r from-orange-500 to-amber-500" style={{ width: `${subProgress}%` }} />
                                    </div>
                                  </div>
                                </div>
                              )}
                            </motion.button>
                          );
                        })}
                      </div>
                    );
                  })()
                ) : (
                  (() => {

                          // LEVEL 2 LIST OF SETS
                            const isColeccionismo = currentCollectionCategory === 'coleccionismo';
                            const isStoreEvents = currentCollectionCategory === 'store-events';
                            const isChampionship = currentCollectionCategory === 'championship';
                            const isPremium = false;
                            
                            let activeGroup;
                            if (isColeccionismo) {
                              const parent = currentGroups.find((g) => g.category === 'Coleccionismo')?.items.find((i) => i.label === currentCollectionSubCategory);
                              if (parent) {
                                activeGroup = { items: parent.subItems || [parent] };
                              }
                            } else {
                              const rootGroup = currentGroups.find((g) => g.category === currentCollectionSubCategory);
                              if (rootGroup) {
                                activeGroup = rootGroup;
                              } else {
                                const findSubcategoryItems = (items) => {
                                  for (const i of items) {
                                    if (i.label === currentCollectionSubCategory && i.subItems) {
                                      return { items: i.subItems };
                                    }
                                    if (i.subItems) {
                                      const found = findSubcategoryItems(i.subItems);
                                      if (found) return found;
                                    }
                                  }
                                  return null;
                                };
                                for (const group of currentGroups) {
                                  const foundGroup = findSubcategoryItems(group.items);
                                  if (foundGroup) {
                                    activeGroup = foundGroup;
                                    break;
                                  }
                                }
                              }
                            }
                          
                          if (!activeGroup || activeGroup.items.length === 0) return null;

                          return (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
                               {activeGroup.items.map((item, index) => {
                                 const cardsInSet = cachedCategoryCards.setMap.get(item.id + '_sub') || cachedCategoryCards.setMap.get(item.id) || [];

                                 const isExpandable = !!item.subItems && item.subItems.length > 0;
                                 const isExpanded = expandedCategories.includes(item.id);

                                 const { total: neededInSet, owned: ownedInSet } = getDeduplicatedStats(
                                   cardsInSet,
                                   exactInventoryMap,
                                   collectionGoal,
                                   isVirtualSet(item.id) ? undefined : playerOwnedByDedupKey
                                 );
                                 const progress = neededInSet > 0 ? Math.min(100, Math.round((ownedInSet / neededInSet) * 100)) : 0;
                                 
                                 const firstCard = cardsInSet[0];
                                 let firstCardImage = firstCard ? firstCard.imageUrl : undefined;
                                 if (!firstCardImage && item.subItems?.[0]) {
                                   const subId = item.subItems[0].id;
                                   const fallbackCards = cachedCategoryCards.setMap.get(subId + '_sub') || [];
                                   firstCardImage = fallbackCards[0]?.imageUrl;
                                 }
                                 const cardFallback = firstCardImage ? (firstCardImage.startsWith('http') || firstCardImage.startsWith('/') ? firstCardImage : `/${firstCardImage}`) : undefined;
                                 
                                 const bgImage = SET_BG[item.id] || (item.subItems?.[0] && SET_BG[item.subItems[0].id]) || cardFallback || CATEGORY_BG[currentCollectionCategory || ''];
                                 const bgPos = SET_BG_POS[item.id] || (['decks', 'expansions', 'promos', 'energy-markers', 'store-events', 'championship'].includes(currentCollectionCategory || '') ? 'bg-[50%_25%]' : 'bg-center');

                                 if (isPremium) {
                                   if (index > 0) return null;
                                   return (
                                     <div key={`premium-cards-wrapper-${item.id}`} className="grid w-full grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-3">
                                       {activeGroup.items.flatMap(i => cards.filter(c => c.cardNumber === i.id || c.id === i.id)).map(card => (
                                          <CardItem 
                                            key={card.id} 
                                            card={card} 
                                            quantity={getCardQty(card.id, exactInventoryMap)}
                                            collectionGoal={collectionGoal}
                                            isSelected={selectedCardIds.has(card.id)}
                                            isMultiSelectMode={isMultiSelectMode}
                                            onLongPress={handleLongPress}
                                            onSelect={toggleCardSelection}
                                            onClick={setSelectedCard} 
                                          />
                                       ))}
                                     </div>
                                   );
                                 }

                                 return (
                                   <div key={item.id} className="relative bg-[#1E1E1E] rounded-2xl border border-white/5 overflow-hidden shadow-2xl">
                                     {bgImage && (
                                       <img 
                                         src={getOptimizedCardImageUrl(bgImage, 500) || null}
                                         onError={(e) => {
                                           const t = e.currentTarget;
                                           const stage = t.dataset.fallbackStage || '';
                                           if (stage === '' && bgImage && t.src !== bgImage) {
                                             t.dataset.fallbackStage = 'direct';
                                             t.src = bgImage;
                                           } else if (stage !== 'card' && cardFallback && cardFallback !== bgImage) {
                                             t.dataset.fallbackStage = 'card';
                                             t.src = getOptimizedCardImageUrl(cardFallback, 500) || cardFallback;
                                           }
                                         }}
                                         loading="lazy"
                                         decoding="async"
                                         alt=""
                                         style={{ contentVisibility: 'auto' }}
                                         className={`absolute inset-0 w-full h-full object-cover z-0 ${bgPos.replace('bg-[50%_25%]', 'object-[50%_25%]').replace('bg-center', 'object-center').replace('bg-top', 'object-top')} opacity-15 pointer-events-none`}
                                       />
                                     )}
                                     <button 
                                       disabled={item.locked}
                                       onClick={() => {
                                         if (isExpandable) {
                                           setExpandedCategories(prev => 
                                             prev.includes(item.id) ? prev.filter(x => x !== item.id) : [...prev, item.id]
                                           );
                                         } else {
                                           setFilters({...filters, expansion: item.id});
                                         }
                                       }}
                                       className={`relative z-10 w-full p-5 flex items-center justify-between transition-all ${item.locked ? 'opacity-50 cursor-not-allowed' : 'hover:bg-white/5'}`}
                                     >
                                       <div className="flex flex-col items-start flex-1 mr-4">
                                         <div className="flex items-center gap-2">
                                           <span className="text-xs font-black text-white uppercase tracking-tight italic text-left">{item.label}</span>
                                           {item.locked && <span className="text-[7px] bg-white/10 text-white/40 px-1.5 py-0.5 rounded-md font-black uppercase tracking-tighter">SOON</span>}
                                         </div>
                                       </div>
                                       
                                       <div className="flex items-center gap-4">
                                         {!item.locked && (
                                            <div className="text-right">
                                              <p className="text-[11px] font-black text-gray-300">
                                                <span className="text-[10px] font-bold text-gray-500 mr-1.5">{ownedInSet}/{neededInSet}</span>
                                                {progress}%
                                              </p>
                                              <div className="w-16 h-1.5 bg-gray-800 rounded-full mt-1 overflow-hidden ml-auto">
                                                <div className="h-full bg-orange-500" style={{ width: `${progress}%` }} />
                                              </div>
                                            </div>
                                         )}
                                         {isExpandable ? (
                                           <motion.div animate={{ rotate: isExpanded ? 180 : 0 }}>
                                             <ChevronDown size={22} className="text-gray-600" />
                                           </motion.div>
                                         ) : (
                                           !item.locked && <ChevronRight size={22} className="text-gray-700 hover:text-orange-500" />
                                         )}
                                       </div>
                                     </button>

                                     <AnimatePresence>
                                       {isExpandable && isExpanded && (
                                         <motion.div
                                           initial={{ height: 0, opacity: 0 }}
                                           animate={{ height: 'auto', opacity: 1 }}
                                           exit={{ height: 0, opacity: 0 }}
                                           className="bg-black/20 border-t border-white/5 p-3 space-y-1"
                                         >
                                           {(item.subItems || []).map(sub => {
                                              const cardsInSub = cachedCategoryCards.setMap.get(sub.id + '_sub') || cachedCategoryCards.setMap.get(sub.id) || [];
                                              const { total: neededInSub, owned: ownedInSub } = getDeduplicatedStats(
                                                cardsInSub,
                                                exactInventoryMap,
                                                collectionGoal,
                                                isVirtualSet(sub.id) ? undefined : playerOwnedByDedupKey
                                              );
                                              const subProgress = neededInSub > 0 ? Math.min(100, Math.round((ownedInSub / neededInSub) * 100)) : 0;

                                              return (
                                                <button
                                                  key={sub.id}
                                                  onClick={() => setFilters({...filters, expansion: sub.id})}
                                                  className="w-full p-4 rounded-2xl hover:bg-orange-500/10 transition-all flex items-center justify-between group text-left"
                                                >
                                                  <span className="text-sm font-black text-gray-300 group-hover:text-orange-500 transition-colors uppercase italic">{sub.label}</span>
                                                  <div className="flex items-center gap-4">
                                                    <div className="text-right">
                                                      <p className="text-[10px] font-black text-gray-400">{subProgress}%</p>
                                                      <div className="w-12 h-1 bg-gray-800 rounded-full mt-1 overflow-hidden">
                                                        <div className="h-full bg-orange-500" style={{ width: `${subProgress}%` }} />
                                                      </div>
                                                    </div>
                                                    <ChevronRight size={16} className="text-gray-700 group-hover:text-orange-500" />
                                                  </div>
                                                </button>
                                              );
                                            })}
                                         </motion.div>
                                       )}
                                    </AnimatePresence>
                                   </div>
                                 );
                               })}
                            </div>
                          );
                        })())}
                      </div>
            ) : (
              <div className="space-y-3">
                <div ref={setHeaderRef} className="bg-[#1E1E1E] rounded-2xl border border-white/5 shadow-xl overflow-hidden">
                  <div className="px-3.5 pt-3 pb-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        onClick={() => setIsExpansionSheetOpen(true)}
                        className="text-left min-w-0 flex-1 group flex items-center gap-1.5"
                        title={t.changeCollection}
                      >
                        <h3 className="font-black text-sm text-white group-hover:text-orange-400 transition-colors leading-tight uppercase italic truncate">
                          {getExpansionName(filters.expansion)}
                        </h3>
                        <ChevronDown size={15} className="text-gray-500 group-hover:text-orange-400 shrink-0 transition-colors" />
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => setViewMode(prev => prev === 'grid' ? 'list' : 'grid')}
                          className="p-2 bg-white/5 text-gray-400 rounded-xl border border-white/5 hover:bg-orange-500/10 hover:text-orange-500 transition-all"
                          title={viewMode === 'grid' ? (lang === 'es' ? 'Vista lista' : 'List view') : (lang === 'es' ? 'Vista cuadrícula' : 'Grid view')}
                        >
                          {viewMode === 'grid' ? <List size={16} /> : <LayoutGrid size={16} />}
                        </button>
                        <button
                          onClick={() => {
                            if (isMultiSelectMode) {
                              setIsMultiSelectMode(false);
                              setSelectedCardIds(new Set());
                            } else {
                              setIsMultiSelectMode(true);
                            }
                          }}
                          className={`p-2 rounded-xl border transition-all ${
                            isMultiSelectMode
                              ? 'bg-orange-500 text-white border-orange-400 shadow-lg shadow-orange-500/20'
                              : 'bg-white/5 text-gray-400 border-white/5 hover:bg-orange-500/10 hover:text-orange-500'
                          }`}
                          title={lang === 'es' ? 'Selección múltiple' : 'Multi-select'}
                        >
                          <CheckSquare size={16} />
                        </button>
                        <button 
                          onClick={() => setIsFilterSheetOpen(true)}
                          className={`relative p-2 rounded-xl border transition-all ${
                            activeFilterBadgeCount > 0
                              ? 'bg-orange-500/15 text-orange-400 border-orange-500/40'
                              : 'bg-white/5 text-gray-400 border-white/5 hover:bg-orange-500/10 hover:text-orange-500'
                          }`}
                          title={t.filters}
                        >
                          <Filter size={16} />
                          {activeFilterBadgeCount > 0 && (
                            <span className="absolute -top-1.5 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-orange-500 text-white text-[9px] font-black flex items-center justify-center shadow-md border border-[#1E1E1E]">
                              {activeFilterBadgeCount}
                            </span>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {currentSetHeaderStats && (
                          <span className="text-[10px] font-black text-orange-400 bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded-md leading-none shrink-0">
                            {currentSetHeaderStats.owned}/{currentSetHeaderStats.total} · {currentSetHeaderStats.pct}%
                          </span>
                        )}
                        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider truncate">
                          {filteredCards.length} {lang === 'es' ? (filteredCards.length === 1 ? 'carta' : 'cartas') : (filteredCards.length === 1 ? 'card' : 'cards')}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {filters.owned === 'duplicates' && filteredCards.length > 0 && (
                          <button
                            disabled={isExportingImage}
                            onClick={() => {
                              const items = filteredCards
                                .map(c => ({ card: c, extraQty: Math.max(0, (ownedCardQuantities.get(c.id) || 0) - getTargetQuantity(c, collectionGoal)) }))
                                .filter(x => x.extraQty > 0);
                              exportHavesAsImage(items, `${getExpansionName(filters.expansion)} - Haves`);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500 hover:text-white transition-all disabled:opacity-50"
                            title={lang === 'es' ? 'Exportar sobrantes como imagen PNG' : 'Export extras as PNG image'}
                          >
                            {isExportingImage ? <RefreshCw size={11} className="animate-spin" /> : <Download size={11} />}
                            <span>Haves</span>
                          </button>
                        )}
                        {missingVisibleCardIds.length > 0 && filters.owned !== 'duplicates' && (
                          <button
                            onClick={() => setIsSendMissingToWantsOpen(true)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border bg-white/5 text-gray-400 border-white/10 hover:text-orange-400 hover:border-orange-500/30 hover:bg-orange-500/10 transition-all"
                            title={lang === 'es' ? 'Añadir cartas faltantes visibles a una lista de Wants' : 'Add visible missing cards to a Wants list'}
                          >
                            <ListTodo size={11} />
                            <span>+Wants</span>
                          </button>
                        )}
                        <button
                          onClick={() => setFilters(prev => ({ ...prev, owned: prev.owned === 'not-owned' ? 'all' : 'not-owned' }))}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all shrink-0 ${
                            filters.owned === 'not-owned'
                              ? 'bg-orange-500 text-white border-orange-400 shadow-sm shadow-orange-500/20'
                              : 'bg-white/5 text-gray-400 border-white/10 hover:text-white hover:bg-white/10'
                          }`}
                        >
                          {lang === 'es' ? 'Solo faltan' : 'Missing only'}
                        </button>
                      </div>
                    </div>

                    {filters.owned === 'not-owned' && currentSetHeaderStats && !currentSetHeaderStats.isVirtual && (currentSetHeaderStats.hiddenExternalCount > 0 || collectionGoal === 'player') && (
                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/5 flex-wrap">
                        <span className="text-[10px] text-gray-400 leading-tight">
                          {collectionGoal === 'player'
                            ? (lang === 'es'
                                ? 'Modo Jugador: cuenta copias combinadas (base + alts/eventos).'
                                : 'Player Mode: counts combined copies (base + alts/events).')
                            : (lang === 'es'
                                ? 'Mostrando solo cartas nativas del set (sin promos de eventos).'
                                : 'Showing native set cards only (excluding event promos).')}
                        </span>
                        {currentSetHeaderStats.hiddenExternalCount > 0 && (
                          <button
                            onClick={() => setIncludeExternalPromosInMissing(v => !v)}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border transition-all shrink-0 cursor-pointer ${
                              includeExternalPromosInMissing
                                ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                                : 'bg-white/5 text-gray-400 border-white/10 hover:text-white'
                            }`}
                          >
                            {includeExternalPromosInMissing
                              ? (lang === 'es' ? '✓ Incl. eventos/promos' : '✓ Incl. events/promos')
                              : (lang === 'es'
                                  ? `+${currentSetHeaderStats.hiddenExternalCount} eventos/promos`
                                  : `+${currentSetHeaderStats.hiddenExternalCount} events/promos`)}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {currentSetHeaderStats && (
                    <div className="w-full h-1 bg-black/40 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-500"
                        style={{ width: `${currentSetHeaderStats.pct}%` }}
                      />
                    </div>
                  )}
                </div>

                <QuickFilterBar
                  filters={filters}
                  setFilters={setFilters}
                  altMode={collectionAltMode}
                  setAltMode={setCollectionAltMode}
                  sortBy={sortBy}
                  setSortBy={setSortBy}
                  availableColors={availableOptions.colors}
                  defaultAlternatives={DEFAULT_ALTERNATIVES}
                  lang={lang}
                  colorNames={(t as any).colorNames}
                  typeNames={(t as any).typeNames}
                  searchQuery={searchQuery}
                  onClearSearch={() => setSearchQuery('')}
                  onClearAll={() => {
                    setFilters(createDefaultFilters(filters.expansion));
                    setCollectionAltMode('all');
                    setSearchQuery('');
                  }}
                  totalInScope={currentSetHeaderStats?.rawCount}
                  visibleCount={filteredCards.length}
                  gridDensity={gridDensity}
                  setGridDensity={setGridDensity}
                  viewMode={viewMode}
                />

                <div className={viewMode === 'grid' ? getCardGridClass(gridDensity) : "flex flex-col gap-2 relative pb-8"}>
                  {isRendering && (
                    <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 bg-black/80 backdrop-blur-md px-6 py-3 rounded-full border border-orange-500/30 flex items-center gap-3 shadow-xl shadow-black/50 pointer-events-none">
                      <div className="w-5 h-5 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                      <span className="text-orange-400 font-bold text-sm">
                        {lang === 'es' ? 'Renderizando...' : 'Rendering...'} {renderCount} / {filteredCards.length}
                      </span>
                    </div>
                  )}

                  {filteredCards.slice(0, isRendering ? renderCount : filteredCards.length).map((card, idx) => (
                    viewMode === 'grid' ? (
                      <CardItem 
                        key={`${card.id}-${card.expansion}-${idx}`} 
                        card={card} 
                        quantity={getCardQty(card.id, exactInventoryMap)}
                        collectionGoal={collectionGoal}
                        isSelected={selectedCardIds.has(card.id)}
                        isMultiSelectMode={isMultiSelectMode}
                        onLongPress={handleLongPress}
                        onSelect={toggleCardSelection}
                        onClick={setSelectedCard}
                        priority={idx < 16}
                      />
                    ) : (
                      <CardListItem
                        key={`${card.id}-${card.expansion}-${idx}`}
                        card={card}
                        quantity={getCardQty(card.id, exactInventoryMap)}
                        collectionGoal={collectionGoal}
                        lang={lang}
                        isSelected={selectedCardIds.has(card.id)}
                        isMultiSelectMode={isMultiSelectMode}
                        onLongPress={handleLongPress}
                        onSelect={toggleCardSelection}
                        onClick={setSelectedCard}
                      />
                    )
                  ))}
                </div>

                {filteredCards.length === 0 && (
                  <div className="text-center py-12">
                    <p className="text-gray-400 font-bold">{t.noCardsFound}</p>
                    <button 
                      onClick={() => {
                        setFilters(createDefaultFilters(filters.expansion));
                        setCollectionAltMode('all');
                        setSearchQuery('');
                      }}
                      className="mt-4 text-cyan-500 text-sm font-bold underline"
                    >
                      {t.clearFilters}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'wants' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="pb-24 space-y-6"
          >
            {/* Link Copy Confirmation Toast */}
            <AnimatePresence>
              {showCopyToast && (
                <motion.div
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 50 }}
                  className="fixed bottom-24 left-1/2 -translate-x-1/2 bg-emerald-500 text-white px-6 py-3 rounded-full font-black text-xs uppercase tracking-widest z-50 shadow-2xl flex items-center gap-2 border border-emerald-400 text-center"
                >
                  <Check size={16} />
                  <span>{lang === 'es' ? '¡ENLACE COPIADO!' : 'LINK COPIED!'}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {activeWantsListId ? (
              // --- DETAIL VIEW OF A WANT LIST ---
              (() => {
                const list = wantsLists.find(l => l.id === activeWantsListId) || (sharedWantsList?.id === activeWantsListId ? sharedWantsList : null);
                if (!list) {
                  return (
                    <div className="text-center py-12 bg-[#1E1E1E]/50 border border-white/5 rounded-3xl p-6">
                      <p className="text-gray-400 font-bold mb-4">
                        {lang === 'es' ? 'La lista no existe o no tienes permiso para verla.' : 'The list does not exist or you do not have permission to view it.'}
                      </p>
                      <button
                        onClick={() => { setActiveWantsListId(null); setWantsSearchQuery(''); }}
                        className="px-6 py-3 bg-orange-500 hover:bg-orange-600 font-bold text-white rounded-2xl transition-all"
                      >
                        {lang === 'es' ? 'Volver a mis Listas' : 'Back to My Lists'}
                      </button>
                    </div>
                  );
                }

                const listCards = list.cardIds.map(id => cards.find(c => c.id === id)).filter(Boolean) as Card[];
                const visibleListCards = wantsHideAcquired
                  ? listCards.filter(c => !isCardFullyAcquired(list, c.id))
                  : listCards;
                const acquiredCount = list.cardIds.filter(id => isCardFullyAcquired(list, id)).length;
                const totalCount = list.cardIds.length;
                const progressWidth = totalCount > 0 ? Math.min(100, (acquiredCount / totalCount) * 100) : 0;

                const totalWantedQty = list.cardIds.reduce((sum, id) => sum + getCardWantedQty(list, id), 0);
                const totalAcquiredQty = list.cardIds.reduce((sum, id) => sum + getCardAcquiredQty(list, id), 0);
                const progressPercent = totalWantedQty > 0 ? Math.min(100, Math.round((totalAcquiredQty / totalWantedQty) * 100)) : 0;

                const inlineSearchResults = wantsSearchQuery.length >= 2 ? cards.filter(c =>
                  c.name.toLowerCase().includes(wantsSearchQuery.toLowerCase()) ||
                  c.cardNumber.toLowerCase().includes(wantsSearchQuery.toLowerCase())
                ).slice(0, 5) : [];

                const isAnotherOwner = list.ownerId && list.ownerId !== user?.uid;

                return (
                  <div className="space-y-6">
                    {/* Header Controls */}
                    <div className="flex items-center justify-between">
                      <button
                        onClick={() => {
                          setActiveWantsListId(null);
                          setWantsSearchQuery('');
                          setSharedWantsList(null);
                        }}
                        className="flex items-center gap-1 text-xs font-black uppercase text-orange-500 tracking-widest hover:text-orange-400 bg-orange-500/10 p-2.5 px-4 rounded-xl border border-orange-500/20 active:scale-95 transition-all animate-fade-in"
                      >
                        <ChevronLeft size={16} />
                        <span>{lang === 'es' ? 'VOLVER' : 'BACK'}</span>
                      </button>

                      {isAnotherOwner && (
                        <span className="text-[10px] font-black uppercase bg-blue-500/10 text-blue-400 border border-blue-500/20 px-3 py-1.5 rounded-full">
                          {lang === 'es' ? 'LISTA DE OTRO USUARIO' : 'OTHER USER\'S LIST'}
                        </span>
                      )}
                    </div>

                    {/* Want List Main Info Card */}
                    <div className="bg-[#1E1E1E]/50 border border-white/5 rounded-3xl p-6 backdrop-blur-xl relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 rounded-full blur-2xl -mr-8 -mt-8 pointer-events-none" />

                      <h2 className="text-2xl font-black text-white leading-tight mb-2 tracking-tight uppercase italic flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <span>{list.name}</span>
                        <span className="text-[10px] text-gray-400 normal-case not-italic font-black bg-white/5 px-2.5 py-1.5 rounded-xl border border-white/5 uppercase tracking-widest">
                          {totalCount} / 50 {lang === 'es' ? 'cartas' : 'cards'}
                        </span>
                      </h2>
                      {list.description && (
                        <p className="text-gray-400 text-sm mb-6 whitespace-pre-wrap">{list.description}</p>
                      )}

                      {/* Progress Statistics */}
                      <div className="space-y-3 border-t border-white/5 pt-4">
                        <div className="flex justify-between items-center text-xs font-black tracking-widest">
                          <span className="text-gray-400 uppercase">{lang === 'es' ? 'CONSEGUIDAS' : 'ACQUIRED'}</span>
                          <span className="text-white bg-white/5 px-2.5 py-1 rounded-lg">
                            {collectionGoal === 'player' ? (
                              <span>{totalAcquiredQty} / {totalWantedQty} ({progressPercent}%) {lang === 'es' ? 'COPIAS' : 'COPIES'}</span>
                            ) : (
                              <span>{acquiredCount} / {totalCount} ({Math.round(progressWidth)}%)</span>
                            )}
                          </span>
                        </div>

                        <div className="w-full bg-white/5 rounded-full h-2.5 overflow-hidden border border-white/10 p-0.5">
                          <div
                            className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-300"
                            style={{ width: `${collectionGoal === 'player' ? progressPercent : progressWidth}%` }}
                          />
                        </div>
                      </div>

                      {/* Export / Share Actions */}
                      <div className="grid grid-cols-2 gap-3 mt-6 border-t border-white/5 pt-5">
                        <button
                          onClick={() => shareWantsListAsImage(list)}
                          disabled={isExportingImage}
                          className="flex items-center justify-center gap-2 p-3.5 bg-white/5 hover:bg-white/10 disabled:opacity-50 text-white rounded-2xl border border-white/10 font-bold text-xs uppercase tracking-wider active:scale-95 transition-all text-center text-ellipsis overflow-hidden"
                        >
                          {isExportingImage ? <RefreshCw size={16} className="animate-spin" /> : <Share2 size={16} className="text-orange-500 shrink-0" />}
                          <span className="truncate">{isExportingImage ? (lang === 'es' ? 'CREANDO...' : 'CREATING...') : (lang === 'es' ? 'COMPARTIR' : 'SHARE')}</span>
                        </button>
                        <button
                          onClick={() => exportWantsListAsImage(list)}
                          disabled={isExportingImage}
                          className="flex items-center justify-center gap-2 p-3.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white rounded-2xl font-black text-xs uppercase tracking-wider active:scale-95 transition-all text-center text-ellipsis overflow-hidden"
                        >
                          {isExportingImage ? <RefreshCw size={16} className="animate-spin" /> : <Download size={16} className="shrink-0" />}
                          <span className="truncate">{isExportingImage ? (lang === 'es' ? 'CREANDO...' : 'CREATING...') : (lang === 'es' ? 'DESCARGAR' : 'DOWNLOAD')}</span>
                        </button>
                      </div>

                      {isAnotherOwner && (
                        <div className="mt-5 p-4 bg-blue-500/10 border-2 border-blue-500/30 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
                          <div>
                            <p className="text-xs font-black uppercase text-blue-400 tracking-wider mb-1">
                              {lang === 'es' ? '¿Te gusta esta lista?' : 'Do you like this list?'}
                            </p>
                            <p className="text-[10px] text-gray-400">
                              {lang === 'es' ? 'Guárdala en tus colecciones para editarla y hacerle seguimiento.' : 'Save it locally/online to edit and track it yourself.'}
                            </p>
                          </div>
                          <button
                            onClick={() => handleImportWantsList(list)}
                            className="bg-blue-500 hover:bg-blue-600 text-white font-black text-xs uppercase tracking-widest px-4 py-2.5 rounded-xl transition-all shadow-md active:scale-95 shrink-0"
                          >
                            {lang === 'es' ? 'GUARDAR EN MI APP' : 'SAVE TO MY APP'}
                          </button>
                        </div>
                      )}
                    </div>

                    {!isAnotherOwner && (
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-1">
                        <button
                          onClick={() => setIsWantsSearchExpanded(!isWantsSearchExpanded)}
                          className={`flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${
                            isWantsSearchExpanded
                              ? 'bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20'
                              : 'bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/15'
                          } active:scale-95 shrink-0`}
                        >
                          {isWantsSearchExpanded ? <X size={14} /> : <Plus size={14} />}
                          <span>
                            {isWantsSearchExpanded
                              ? (lang === 'es' ? 'OCULTAR BUSCADOR' : 'CLOSE SEARCH')
                              : (lang === 'es' ? 'AÑADIR CARTAS A LA LISTA' : 'ADD CARDS TO LIST')}
                          </span>
                        </button>
                        
                        {!isWantsSearchExpanded && (
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest text-left hidden sm:inline">
                            {lang === 'es' ? 'Abre el motor de catálogo para incorporar nuevas cartas' : 'Open the catalog engine to query and append cards'}
                          </span>
                        )}
                      </div>
                    )}

                    <AnimatePresence>
                      {!isAnotherOwner && isWantsSearchExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="bg-[#1E1E1E]/50 border border-white/5 rounded-3xl p-5 backdrop-blur-sm space-y-4">
                            <div className="flex justify-between items-center gap-2">
                              <span className="text-[10px] font-black text-orange-500 uppercase tracking-widest pl-1">
                                {lang === 'es' ? 'Buscador de Cartas' : 'Card search'}
                              </span>
                              <button
                                onClick={() => setIsWantsSearchExpanded(false)}
                                className="p-1.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors text-[10px] font-black uppercase tracking-widest flex items-center gap-1 border border-white/5"
                              >
                                <X size={12} />
                                <span>{lang === 'es' ? 'CERRAR' : 'CLOSE'}</span>
                              </button>
                            </div>

                            <div className="flex flex-col gap-1.5 text-left">
                              <div className="relative">
                                <input
                                  type="text"
                                  placeholder={lang === 'es' ? 'Buscar por nombre, código... (ej. FB01-001)' : 'Search by name, code... (e.g. FB01-001)'}
                                  value={wantsSearchQuery}
                                  onChange={(e) => setWantsSearchQuery(e.target.value)}
                                  className="w-full bg-[#121212] border border-white/10 rounded-2xl px-12 py-3.5 text-sm text-white focus:ring-2 focus:ring-orange-500 outline-none transition-all placeholder:text-gray-500"
                                />
                                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                                {wantsSearchQuery && (
                                  <button
                                    onClick={() => setWantsSearchQuery('')}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
                                  >
                                    <X size={18} />
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Combined Select Dropdowns */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              {/* Expansion Filter */}
                              <div className="flex flex-col gap-1.5 text-left">
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">
                                  {lang === 'es' ? 'Colección' : 'Expansion'}
                                </span>
                                <select
                                  value={wantsFilterExpansion}
                                  onChange={(e) => setWantsFilterExpansion(e.target.value)}
                                  className="w-full bg-[#121212] text-xs text-white border border-white/10 rounded-xl px-3 py-3 outline-none focus:ring-2 focus:ring-orange-500 transition-all font-bold cursor-pointer"
                                >
                                  {allAvailableExpansions.map(exp => (
                                    <option key={exp.id} value={exp.id} className="bg-[#1E1E1E]">
                                      {exp.label}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              {/* Color Filter */}
                              <div className="flex flex-col gap-1.5 text-left">
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">
                                  {lang === 'es' ? 'Color' : 'Color'}
                                </span>
                                <select
                                  value={wantsFilterColor}
                                  onChange={(e) => setWantsFilterColor(e.target.value)}
                                  className="w-full bg-[#121212] text-xs text-white border border-white/10 rounded-xl px-3 py-3 outline-none focus:ring-2 focus:ring-orange-500 transition-all font-bold cursor-pointer"
                                >
                                  <option value="Todos" className="bg-[#1E1E1E]">
                                    {lang === 'es' ? 'Todos los Colores' : 'All Colors'}
                                  </option>
                                  {allAvailableColors.filter(c => c !== 'Todos').map(color => (
                                    <option key={color} value={color} className="bg-[#1E1E1E]">
                                      {color}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              {/* Rarity Filter */}
                              <div className="flex flex-col gap-1.5 text-left">
                                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest pl-1">
                                  {lang === 'es' ? 'Rareza' : 'Rarity'}
                                </span>
                                <select
                                  value={wantsFilterRarity}
                                  onChange={(e) => setWantsFilterRarity(e.target.value)}
                                  className="w-full bg-[#121212] text-xs text-white border border-white/10 rounded-xl px-3 py-3 outline-none focus:ring-2 focus:ring-orange-500 transition-all font-bold cursor-pointer"
                                >
                                  <option value="Todos" className="bg-[#1E1E1E]">
                                    {lang === 'es' ? 'Todas las Rarezas' : 'All Rarities'}
                                  </option>
                                  {allAvailableRarities.filter(r => r !== 'Todos').map(rarity => (
                                    <option key={rarity} value={rarity} className="bg-[#1E1E1E]">
                                      {((rarity as string) || "").replace(/\*/g, "★")}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            {/* Clear Search & Filter State button */}
                            {hasWantsActiveSearch && (
                              <div className="flex justify-end pt-1">
                                <button
                                  onClick={() => {
                                    setWantsSearchQuery('');
                                    setWantsFilterExpansion('Todos');
                                    setWantsFilterColor('Todos');
                                    setWantsFilterRarity('Todos');
                                  }}
                                  className="text-[10px] font-black text-orange-500 uppercase tracking-widest hover:underline active:scale-95 transition-all flex items-center gap-1.5 bg-orange-500/10 px-3 py-1.5 rounded-full border border-orange-500/20"
                                >
                                  <X size={10} />
                                  <span>{lang === 'es' ? 'LIMPIAR BÚSQUEDA' : 'CLEAR SEARCH'}</span>
                                </button>
                              </div>
                            )}

                            {/* Results list */}
                            {true && (
                              <div className="space-y-4 pt-4 border-t border-white/5">
                                <div className="flex justify-between items-center px-1">
                                  <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                                    {hasWantsActiveSearch
                                      ? (lang === 'es' ? 'RESULTADOS DE BÚSQUEDA' : 'SEARCH RESULTS')
                                      : (lang === 'es' ? 'CATÁLOGO DE CARTAS' : 'CARD CATALOG')} ({wantsSearchResults.length})
                                  </h4>
                                </div>

                                {wantsSearchResults.length > 0 ? (
                                  <div className="space-y-4">
                                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3.5 max-h-[360px] overflow-y-auto p-1.5 custom-scrollbar bg-[#121212]/30 border border-white/5 rounded-2xl">
                                      {wantsSearchResults.slice(0, wantsSearchLimit).map((card) => {
                                        const isIncluded = list.cardIds.includes(card.id);
                                        return (
                                          <div
                                            key={card.id}
                                            onClick={() => handleToggleCardInWantsList(list.id, card.id)}
                                            className={`bg-[#121212] border rounded-2xl p-2.5 relative overflow-hidden transition-all flex flex-col group/search-card cursor-pointer select-none border-white/10 hover:border-orange-500/50 ${
                                              isIncluded ? 'border-orange-500 bg-orange-500/[0.04]' : ''
                                            }`}
                                          >
                                            <div className="absolute top-1.5 right-1.5 z-20">
                                              <div
                                                className={`p-1.5 rounded-full border transition-all ${
                                                  isIncluded
                                                    ? 'bg-orange-500 text-white border-orange-400'
                                                    : 'bg-black/60 text-white/50 border-white/10 group-hover/search-card:text-white'
                                                }`}
                                              >
                                                {isIncluded ? <Check size={10} /> : <Plus size={10} />}
                                              </div>
                                            </div>

                                            <div className="relative pt-[140%] overflow-hidden rounded-xl">
                                              <img
                                                src={card?.imageUrl || null}
                                                alt={card.name}
                                                className="absolute inset-0 w-full h-full object-cover rounded-xl shadow transition-transform duration-500 group-hover/search-card:scale-105"
                                                referrerPolicy="no-referrer"
                                              />
                                            </div>

                                            <div className="text-left pt-2 flex-1 flex flex-col justify-between">
                                              <div>
                                                <p className="text-[11px] font-black tracking-tight text-white line-clamp-1 leading-tight mb-0.5">
                                                  {card.name}
                                                </p>
                                                <p className="text-[9px] text-orange-500 font-extrabold uppercase tracking-widest flex items-center justify-between">
                                                  <span>{card.cardNumber}</span>
                                                  <span className="text-gray-400 text-[8px]">{(card.rarity || "").replace(/\*/g, '')}</span>
                                                </p>
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>

                                    {wantsSearchResults.length > wantsSearchLimit && (
                                      <div className="flex justify-center pt-1">
                                        <button
                                          onClick={() => setWantsSearchLimit(prev => prev + 15)}
                                          className="px-5 py-2 bg-white/5 hover:bg-white/10 text-white border border-white/10 text-[10px] font-black uppercase tracking-widest rounded-xl transition-all active:scale-95"
                                        >
                                          {lang === 'es' ? 'CARGAR MÁS RESULTADOS' : 'LOAD MORE RESULTS'}
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div className="text-center py-8 bg-[#121212]/30 border border-white/5 rounded-2xl p-4">
                                    <p className="text-xs text-gray-500">
                                      {lang === 'es' ? 'No se encontraron cartas con los filtros seleccionados' : 'No cards found with the selected filters'}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {listCards.length > 0 ? (
                      <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-3">
                          <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
                            <span>{lang === 'es' ? 'CARTAS REGISTRADAS' : 'REGISTERED CARDS'}</span>
                            <span className="text-orange-500 font-black">
                              ({wantsHideAcquired ? visibleListCards.length : listCards.length} / {totalCount})
                            </span>
                          </h3>

                          {/* Switch toggle control */}
                          <div className="flex items-center gap-2 bg-white/5 p-1.5 px-3 rounded-xl border border-white/5">
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                              {lang === 'es' ? 'Compartir/Ver sólo faltantes' : 'Share/Show missing only'}
                            </span>
                            <button
                              onClick={() => setWantsHideAcquired(!wantsHideAcquired)}
                              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                wantsHideAcquired ? 'bg-orange-500' : 'bg-white/11'
                              }`}
                            >
                              <span
                                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                  wantsHideAcquired ? 'translate-x-5' : 'translate-x-0'
                                }`}
                              />
                            </button>
                          </div>
                        </div>

                        {visibleListCards.length === 0 ? (
                          <div className="text-center py-16 bg-[#1E1E1E]/20 border border-white/5 rounded-3xl p-6">
                            <div className="w-12 h-12 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-3">
                              <Check size={20} />
                            </div>
                            <h4 className="text-sm font-black text-white uppercase tracking-wider mb-1">
                              {lang === 'es' ? '¡LISTA COMPLETADA!' : 'LIST COMPLETED!'}
                            </h4>
                            <p className="text-xs text-gray-400 max-w-[280px] mx-auto leading-relaxed text-balance">
                              {lang === 'es'
                                ? '¡Felicidades! Tienes todas las cartas registradas en esta lista.'
                                : 'Congratulations! You have obtained all the cards in this list.'}
                            </p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5 pb-8">
                            {visibleListCards.map((card) => {
                              const wantedQty = getCardWantedQty(list, card.id);
                              const acquiredQty = getCardAcquiredQty(list, card.id);
                              const isAcquired = isCardFullyAcquired(list, card.id);
                              const inventoryQty = getCardQty(card.id, exactInventoryMap);
                              const isOwnedInInventory = inventoryQty > 0;

                              return (
                                <div
                                  key={card.id}
                                  className={`bg-[#1E1E1E]/50 border rounded-3xl p-3 relative overflow-hidden transition-all flex flex-col group/want-card ${
                                    isAcquired ? 'border-emerald-500/30' : 'border-white/5 hover:border-white/20'
                                  }`}
                                >
                                  {isAcquired && (
                                    <div className="absolute top-[28%] left-0 right-0 h-0.5 bg-emerald-500/20 z-20 pointer-events-none" />
                                  )}

                                  <div className="absolute top-2.5 right-2.5 z-20 flex gap-1.5">
                                    {isOwnedInInventory && (
                                      <span className="text-[8px] font-black uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded-full flex items-center justify-center" title={lang === 'es' ? 'En Colección' : 'In Collection'}>
                                        <Gem size={8} />
                                      </span>
                                    )}
                                    <button
                                      onClick={() => handleToggleCardAcquiredInWantsList(list.id, card.id)}
                                      className={`p-1.5 rounded-full backdrop-blur-md border hover:scale-110 active:scale-95 transition-all ${
                                        isAcquired
                                          ? 'bg-emerald-500 text-white border-emerald-400'
                                          : 'bg-black/40 text-white/50 border-white/10 hover:text-white'
                                      }`}
                                    >
                                      <Check size={12} />
                                    </button>
                                  </div>

                                  <div
                                    onClick={() => setSelectedCard(card)}
                                    className={`relative pt-[140%] overflow-hidden rounded-xl cursor-pointer ${
                                      isAcquired ? 'opacity-40 grayscale group-hover/want-card:opacity-60 transition-opacity' : ''
                                    }`}
                                  >
                                    <img
                                      src={card?.imageUrl || null}
                                      alt={card.name}
                                      className="absolute inset-0 w-full h-full object-cover rounded-xl shadow-md transition-transform duration-500 group-hover/want-card:scale-105"
                                      referrerPolicy="no-referrer"
                                    />
                                    {(collectionGoal === 'player' || wantedQty > 1) && (
                                      <div className="absolute bottom-2 left-2 z-10 bg-[#000000]/85 backdrop-blur-md px-2 py-0.5 rounded-lg text-[9px] font-black text-white border border-white/10 shadow-lg flex items-center gap-1">
                                        <span className={isAcquired ? 'text-emerald-400 font-black' : 'text-gray-200'}>
                                          {acquiredQty} / {wantedQty}
                                        </span>
                                      </div>
                                    )}
                                  </div>

                                  <div className="text-left pt-2 flex-1 flex flex-col justify-between">
                                    <div>
                                      <p className={`text-[11px] font-black tracking-tight text-white line-clamp-1 leading-tight mb-0.5 ${isAcquired ? 'line-through text-gray-400' : ''}`}>
                                        {card.name}
                                      </p>
                                      <p className="text-[9px] text-orange-500 font-extrabold uppercase tracking-widest mb-1.5 flex items-center justify-between">
                                        <span>{card.cardNumber}</span>
                                        <span className="text-gray-400 text-[8px]">{(card.rarity || "").replace(/\*/g, '')}</span>
                                      </p>

                                      {/* Quantity Editors for Owner */}
                                      {!isAnotherOwner && (
                                        <div className="mt-1.5 mb-2.5 space-y-1 bg-white/5 rounded-2xl p-1.5 border border-white/5">
                                          {/* Wanted Select */}
                                          <div className="flex items-center justify-between text-[10px] py-0.5">
                                            <span className="text-gray-400 font-bold uppercase tracking-wider scale-90 origin-left">
                                              {lang === 'es' ? 'Faltan:' : 'Need:'}
                                            </span>
                                            <div className="flex items-center gap-1 px-1 rounded-md bg-black/30">
                                              <button
                                                onClick={(e) => { e.stopPropagation(); handleUpdateCardWantedQty(list.id, card.id, wantedQty - 1); }}
                                                className="text-gray-400 hover:text-white px-1 active:scale-95 text-xs font-bold"
                                              >
                                                -
                                              </button>
                                              <span className="text-white font-extrabold text-[10px] min-w-[10px] text-center">
                                                {wantedQty}
                                              </span>
                                              <button
                                                onClick={(e) => { e.stopPropagation(); handleUpdateCardWantedQty(list.id, card.id, wantedQty + 1); }}
                                                className="text-gray-400 hover:text-white px-1 active:scale-95 text-xs font-bold"
                                              >
                                                +
                                              </button>
                                            </div>
                                          </div>

                                          {/* Got Select */}
                                          <div className="flex items-center justify-between text-[10px] py-0.5 border-t border-white/5">
                                            <span className="text-gray-400 font-bold uppercase tracking-wider scale-90 origin-left">
                                              {lang === 'es' ? 'Tengo:' : 'Got:'}
                                            </span>
                                            <div className="flex items-center gap-1 px-1 rounded-md bg-black/30">
                                              <button
                                                onClick={(e) => { e.stopPropagation(); handleUpdateCardAcquiredQty(list.id, card.id, acquiredQty - 1); }}
                                                className="text-gray-400 hover:text-white px-1 active:scale-95 text-xs font-bold"
                                              >
                                                -
                                              </button>
                                              <span className={`font-extrabold text-[10px] min-w-[10px] text-center ${isAcquired ? 'text-emerald-400' : 'text-white'}`}>
                                                {acquiredQty}
                                              </span>
                                              <button
                                                onClick={(e) => { e.stopPropagation(); handleUpdateCardAcquiredQty(list.id, card.id, acquiredQty + 1); }}
                                                className="text-gray-400 hover:text-white px-1 active:scale-95 text-xs font-bold"
                                              >
                                                +
                                              </button>
                                            </div>
                                          </div>
                                        </div>
                                      )}
                                    </div>

                                    {!isAnotherOwner && (
                                      <button
                                        onClick={() => handleToggleCardInWantsList(list.id, card.id)}
                                        className="w-full text-center text-[9px] font-black text-gray-500 uppercase tracking-widest hover:text-red-400 p-1.5 rounded-lg bg-white/0 hover:bg-red-500/10 transition-all border border-transparent hover:border-red-500/10 flex items-center justify-center gap-1 mt-1.5"
                                      >
                                        <Trash2 size={10} />
                                        <span>{lang === 'es' ? 'DESMARCAR' : 'UNMARK'}</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-20 bg-[#1E1E1E]/30 border border-white/5 rounded-3xl p-6 opacity-80">
                        <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4 mx-auto text-orange-500">
                          <ListTodo size={28} />
                        </div>
                        <h3 className="text-base font-black text-white uppercase italic tracking-wider mb-2">{lang === 'es' ? 'Lista vacía' : 'Empty List'}</h3>
                        <p className="text-xs text-gray-400 max-w-[280px] mx-auto leading-relaxed">
                          {lang === 'es'
                            ? 'Busca cartas arriba para empezar a construir tu lista, o hazlo navegando por la colección y tocando "Añadir a lista" en los detalles de las cartas.'
                            : 'Search cards above to start building your custom list, or do so from any card detail modal as you browse through the catalogs.'}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })()
            ) : (
              // --- DIRECTORY/LIST DIRECTORY VIEW ---
              (() => {
                const currentWantsLists = wantsLists.filter(l => l.gameType === gameType || (!l.gameType && gameType === 'masters'));
                const havesExportTitle = havesSearchQuery.trim()
                  ? `${lang === 'es' ? 'Sobrantes' : 'Haves'} - ${havesSearchQuery.trim().toUpperCase()}`
                  : (lang === 'es' ? `Sobrantes ${gameType === 'fusion' ? 'Fusion World' : 'Masters'}` : `${gameType === 'fusion' ? 'Fusion World' : 'Masters'} Haves`);
                return (
                  <div className="space-y-5 animate-fade-in">
                    {/* Wants / Haves / Budget Planner Segmented Switcher */}
                    <div className="bg-[#1E1E1E]/80 border border-white/10 p-1 rounded-2xl grid grid-cols-3 gap-1 max-w-xl mx-auto sm:mx-0">
                      <button
                        onClick={() => setWantsSubTab('wants')}
                        className={`py-2.5 px-2.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          wantsSubTab === 'wants'
                            ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                            : 'text-gray-400 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        <ListTodo size={14} className="shrink-0" />
                        <span className="truncate">{lang === 'es' ? 'Mis Wants' : 'My Wants'}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono hidden sm:inline ${wantsSubTab === 'wants' ? 'bg-black/20 text-white' : 'bg-white/5 text-gray-500'}`}>
                          {currentWantsLists.length}
                        </span>
                      </button>
                      <button
                        onClick={() => setWantsSubTab('haves')}
                        className={`py-2.5 px-2.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          wantsSubTab === 'haves'
                            ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                            : 'text-gray-400 hover:text-white hover:bg-white/5'
                        }`}
                      >
                        <Layers size={14} className="shrink-0" />
                        <span className="truncate">{lang === 'es' ? 'Sobrantes' : 'Haves'}</span>
                        {wantsSubTab === 'haves' && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-md font-mono bg-black/20 text-white hidden sm:inline">
                            {allHavesItems.length}
                          </span>
                        )}
                      </button>
                      <button
                        onClick={() => setWantsSubTab('planner')}
                        className={`py-2.5 px-2.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          wantsSubTab === 'planner'
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-black shadow-md shadow-emerald-500/25'
                            : 'text-emerald-300/80 hover:text-emerald-200 hover:bg-emerald-500/10'
                        }`}
                      >
                        <ShoppingBag size={14} className="shrink-0" />
                        <span className="truncate">{lang === 'es' ? 'Planificador €' : 'Planner €'}</span>
                      </button>
                    </div>

                    {wantsSubTab === 'planner' ? (
                      <Suspense
                        fallback={
                          <div className="bg-[#1E1E1E]/80 rounded-3xl p-16 shadow-xl flex flex-col items-center justify-center border border-white/5">
                            <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3" />
                            <p className="text-[11px] font-black uppercase tracking-widest text-gray-500">
                              {lang === 'es' ? 'Cargando planificador Cardmarket...' : 'Loading Cardmarket planner...'}
                            </p>
                          </div>
                        }
                      >
                        <CardmarketBudgetPlanner
                          cards={cards}
                          exactInventoryMap={exactInventoryMap}
                          collectionGoal={collectionGoal}
                          gameType={gameType}
                          lang={lang}
                          priceIndex={priceIndex}
                          groups={currentGroups}
                          cachedCategoryCards={cachedCategoryCards}
                          wantsLists={currentWantsLists}
                          isVirtualSetFn={isVirtualSet}
                          getCardTagsFn={getCardTags}
                          getExpansionNameFn={getExpansionName}
                          getOptimizedImageUrl={getOptimizedCardImageUrl}
                          onSelectCard={(card) => setSelectedCard(card as Card)}
                          onOpenSet={openSetDirectly}
                          onCreateWantsList={handleCreateWantsListWithCards}
                        />
                      </Suspense>
                    ) : wantsSubTab === 'haves' ? (
                      <div className="space-y-5">
                        {/* Haves Header & PNG Export */}
                        <div className="bg-[#1E1E1E]/50 border border-emerald-500/20 rounded-3xl p-5 sm:p-6 backdrop-blur-xl relative overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-5">
                          <div className="text-center sm:text-left">
                            <h2 className="text-xl sm:text-2xl font-black text-white italic tracking-tight uppercase mb-1.5 flex flex-wrap items-center gap-2.5 justify-center sm:justify-start">
                              <span>{lang === 'es' ? 'TUS SOBRANTES (HAVES)' : 'YOUR EXTRAS (HAVES)'}</span>
                              <span className="text-[11px] not-italic bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-lg font-mono tracking-normal font-bold">
                                {allHavesItems.length}
                              </span>
                            </h2>
                            <p className="text-gray-400 text-xs sm:text-sm max-w-md leading-relaxed">
                              {collectionGoal === 'player'
                                ? (lang === 'es'
                                    ? 'Cartas con más copias de las necesarias para tu playset (>4 en cartas normales, >1 en Líderes/SCR). Expórtalas en PNG para intercambios.'
                                    : 'Cards with extra copies beyond your playset (>4 standard, >1 Leaders/SCR). Export as PNG for trading.')
                                : (lang === 'es'
                                    ? 'Cartas repetidas con más de 1 copia en tu colección. Filtra por set o nombre y compártelas como collage PNG.'
                                    : 'Duplicate cards with more than 1 copy in your collection. Filter by set or name and share as a PNG collage.')}
                            </p>
                            {allHavesItems.length > 50 && (
                              <p className="text-[11px] text-emerald-400/80 font-bold mt-2">
                                {lang === 'es'
                                  ? 'El collage PNG incluye hasta 50 cartas (priorizando rarezas altas). Usa el buscador para exportar un set concreto.'
                                  : 'PNG collage includes up to 50 cards (highest rarities first). Use search to export a specific set.'}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                            <button
                              disabled={isExportingImage || allHavesItems.length === 0}
                              onClick={() => shareHavesAsImage(allHavesItems, havesExportTitle)}
                              className="flex-1 sm:flex-initial bg-white/5 hover:bg-white/10 disabled:opacity-40 text-white font-black text-[11px] uppercase tracking-wider px-4 py-3 rounded-2xl transition-all border border-white/10 flex items-center justify-center gap-2 active:scale-95"
                            >
                              {isExportingImage ? <RefreshCw size={15} className="animate-spin text-emerald-400" /> : <Share2 size={15} className="text-emerald-400" />}
                              <span>{lang === 'es' ? 'Compartir' : 'Share'}</span>
                            </button>
                            <button
                              disabled={isExportingImage || allHavesItems.length === 0}
                              onClick={() => exportHavesAsImage(allHavesItems, havesExportTitle)}
                              className="flex-1 sm:flex-initial bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-white font-black text-[11px] uppercase tracking-wider px-4 py-3 rounded-2xl transition-all shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2 active:scale-95 border border-emerald-400/30"
                            >
                              {isExportingImage ? <RefreshCw size={15} className="animate-spin" /> : <Download size={15} />}
                              <span>{lang === 'es' ? 'Descargar PNG' : 'Download PNG'}</span>
                            </button>
                          </div>
                        </div>

                        {/* Search Haves */}
                        <div className="relative">
                          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                          <input
                            type="text"
                            value={havesSearchQuery}
                            onChange={(e) => setHavesSearchQuery(e.target.value)}
                            placeholder={lang === 'es' ? 'Filtrar sobrantes por nombre, código o set (ej. FB11, Goku)...' : 'Filter extras by name, code, or set (e.g. FB11, Goku)...'}
                            className="w-full bg-[#1E1E1E]/80 border border-white/10 rounded-2xl pl-11 pr-10 py-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-emerald-500/50 transition-colors"
                          />
                          {havesSearchQuery && (
                            <button
                              onClick={() => setHavesSearchQuery('')}
                              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-500 hover:text-white rounded-lg transition-colors"
                            >
                              <X size={15} />
                            </button>
                          )}
                        </div>

                        {/* Haves Grid */}
                        {allHavesItems.length > 0 ? (
                          <div className={getCardGridClass(gridDensity)}>
                            {allHavesItems.map(({ card, extraQty, totalQty }) => (
                              <div
                                key={card.id}
                                onClick={() => setSelectedCard(card)}
                                className="group relative bg-[#1E1E1E] rounded-2xl overflow-hidden border border-emerald-500/20 hover:border-emerald-400/60 transition-all cursor-pointer shadow-lg hover:shadow-emerald-500/10"
                              >
                                <div className="relative aspect-[63/88] w-full overflow-hidden bg-black/40">
                                  <img
                                    src={getOptimizedCardImageUrl(card.imageUrl)}
                                    alt={card.name}
                                    loading="lazy"
                                    referrerPolicy="no-referrer"
                                    onError={(e) => handleCardImageError(e, card)}
                                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                  />
                                  <div className="absolute top-1.5 right-1.5 bg-emerald-500 text-white text-[10px] font-black px-2 py-0.5 rounded-lg shadow-lg border border-emerald-300/40 font-mono">
                                    ×{extraQty}
                                  </div>
                                  <div className="absolute top-1.5 left-1.5 bg-black/75 backdrop-blur-sm text-gray-200 text-[9px] font-bold px-1.5 py-0.5 rounded-md border border-white/10 font-mono">
                                    {card.rarity}
                                  </div>
                                </div>
                                <div className="p-2 text-left">
                                  <p className="text-[11px] font-bold text-white truncate leading-tight">{card.name}</p>
                                  <div className="flex items-center justify-between gap-1 mt-0.5">
                                    <span className="text-[9px] font-mono text-gray-400 truncate">{card.cardNumber}</span>
                                    <span className="text-[9px] font-bold text-emerald-400 shrink-0">
                                      {lang === 'es' ? `Total: ${totalQty}` : `Total: ${totalQty}`}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-center py-16 bg-[#1E1E1E]/30 border border-white/5 rounded-3xl p-6">
                            <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center justify-center mb-4 mx-auto text-emerald-400">
                              <Layers size={28} />
                            </div>
                            <h3 className="text-base font-black text-white uppercase italic mb-1.5">
                              {havesSearchQuery.trim()
                                ? (lang === 'es' ? 'Sin coincidencias en tus sobrantes' : 'No matching extras')
                                : (lang === 'es' ? 'Aún no tienes cartas sobrantes' : 'No extra cards yet')}
                            </h3>
                            <p className="text-xs text-gray-400 max-w-sm mx-auto leading-relaxed">
                              {havesSearchQuery.trim()
                                ? (lang === 'es' ? 'Prueba con otro nombre, código o limpia la búsqueda.' : 'Try another name, card number, or clear the search.')
                                : (lang === 'es'
                                    ? 'Cuando marques más copias de las necesarias en tu colección, aparecerán aquí automáticamente listas para intercambiar.'
                                    : 'Whenever you log more copies than your collection goal, they will automatically appear here ready to trade.')}
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        <div className="bg-[#1E1E1E]/50 border border-white/5 rounded-3xl p-6 backdrop-blur-xl relative overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-6">
                          <div className="text-center sm:text-left">
                            <h2 className="text-2xl font-black text-white italic tracking-tight uppercase mb-2 flex flex-wrap items-center gap-2.5 justify-center sm:justify-start">
                              <span>{lang === 'es' ? 'TUS LISTAS' : 'YOUR LISTS'}</span>
                              <span className="text-[11px] not-italic bg-orange-500/10 text-orange-400 border border-orange-500/20 px-2.5 py-0.5 rounded-lg font-mono tracking-normal font-bold">
                                {currentWantsLists.length}/10
                              </span>
                            </h2>
                            <p className="text-gray-400 text-sm max-w-sm leading-relaxed">
                              {lang === 'es'
                                ? 'Crea listas personalizadas de rarezas, personajes o metas específicas para hacerles seguimiento físico y compartirlas.'
                                : 'Create personalized lists (wants, priorities, or specific characters) to track acquisitions physically and export high-fidelity collages.'}
                            </p>
                          </div>
                          <button
                            onClick={() => setIsWantsCreateModalOpen(true)}
                            className="bg-orange-500 hover:bg-orange-600 text-white font-black text-xs uppercase tracking-widest px-6 py-4 rounded-2xl transition-all shadow-md active:scale-95 flex items-center gap-2 shrink-0 border border-orange-400/20"
                          >
                            <Plus size={16} />
                            <span>{lang === 'es' ? 'CREAR LISTA' : 'CREATE LIST'}</span>
                          </button>
                        </div>

                        {currentWantsLists.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {currentWantsLists.map((list) => {
                              const totalCards = list.cardIds.length;
                              const acquiredCards = list.cardIds.filter(id => isCardFullyAcquired(list, id)).length;
                              
                              const totalWantedQty = list.cardIds.reduce((sum, id) => sum + getCardWantedQty(list, id), 0);
                              const totalAcquiredQty = list.cardIds.reduce((sum, id) => sum + getCardAcquiredQty(list, id), 0);
                              const progressPercent = totalWantedQty > 0 ? Math.min(100, (totalAcquiredQty / totalWantedQty) * 100) : 0;
                              
                              const progress = totalCards > 0 ? Math.min(100, (acquiredCards / totalCards) * 100) : 0;

                              return (
                                <div
                                  key={list.id}
                                  onClick={() => {
                                    setActiveWantsListId(list.id);
                                    setWantsSearchQuery('');
                                  }}
                                  className="bg-[#1E1E1E]/50 border border-white/5 rounded-3xl p-5 hover:border-white/10 hover:bg-[#1E1E1E]/75 transition-all text-left flex flex-col justify-between relative cursor-pointer group/list-row overflow-hidden pb-6"
                                >
                                  <div className="space-y-2">
                                    <div className="flex items-start justify-between gap-3">
                                      <h3 className="text-base font-black text-white group-hover/list-row:text-orange-500 transition-colors uppercase leading-none italic tracking-tight">
                                        {list.name}
                                      </h3>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setDeletingWantsList(list);
                                        }}
                                        className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors active:scale-90"
                                      >
                                        <Trash2 size={15} />
                                      </button>
                                    </div>

                                    {list.description && (
                                      <p className="text-gray-400 text-xs line-clamp-2 leading-relaxed">
                                        {list.description}
                                      </p>
                                    )}
                                  </div>

                                  <div className="mt-5 space-y-2 border-t border-white/5 pt-4">
                                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-gray-500">
                                      <span>{totalCards} {lang === 'es' ? 'CARTAS REGISTRADAS' : 'CARDS ADDED'}</span>
                                      <span className="text-white bg-white/5 px-2 py-0.5 rounded">
                                        {collectionGoal === 'player' ? (
                                          <span>{totalAcquiredQty} / {totalWantedQty} ({Math.round(progressPercent)}%) {lang === 'es' ? 'COPIAS' : 'COPIES'}</span>
                                        ) : (
                                          <span>{acquiredCards} / {totalCards} ({Math.round(progress)}%)</span>
                                        )}
                                      </span>
                                    </div>
                                    <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden p-[1px] border border-white/5">
                                      <div
                                        className="bg-gradient-to-r from-orange-500 to-amber-400 h-full rounded-full transition-all duration-300"
                                        style={{ width: `${collectionGoal === 'player' ? progressPercent : progress}%` }}
                                      />
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="text-center py-20 bg-[#1E1E1E]/30 border border-white/5 rounded-3xl p-6">
                            <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-5 mx-auto text-orange-500/40">
                              <ListTodo size={36} />
                            </div>
                            <h3 className="text-lg font-black text-white uppercase italic mb-2">{lang === 'es' ? 'Ninguna lista creada' : 'No Selections Found'}</h3>
                            <p className="text-sm text-gray-400 max-w-sm mx-auto mb-8 leading-relaxed">
                              {lang === 'es'
                                ? 'Empieza creando tu primera lista de Wants. Puedes añadir cartas directamente buscando dentro de la propia lista o navegando por el catálogo principal.'
                                : 'Start by building your first curated wants selection. You can define priorities, missing rarities, and tick cards off anytime.'}
                            </p>
                            <button
                              onClick={() => setIsWantsCreateModalOpen(true)}
                              className="bg-orange-500 hover:bg-orange-600 border border-orange-400/20 text-white font-black text-xs uppercase tracking-widest px-6 py-3.5 rounded-2xl transition-all shadow-md active:scale-95"
                            >
                              {lang === 'es' ? 'CREAR NUEVA LISTA' : 'CREATE FIRST LIST'}
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })()
            )}
          </motion.div>
        )}

        {/* --- CUSTOM LIST CREATION MODAL --- */}
        <AnimatePresence>
          {isWantsCreateModalOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.6 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsWantsCreateModalOpen(false)}
                className="fixed inset-0 bg-black z-[100]"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                className="fixed inset-x-4 top-1/2 -translate-y-1/2 bg-[#1E1E1E] rounded-3xl border border-white/10 shadow-2xl p-6 z-[110] max-w-md mx-auto space-y-5"
              >
                <div className="flex justify-between items-center pb-2 border-b border-white/5">
                  <h3 className="text-lg font-black text-white uppercase tracking-tight italic flex items-center gap-2">
                    <ListTodo className="text-orange-500" size={20} />
                    <span>{lang === 'es' ? 'NUEVA LISTA' : 'NEW LIST'}</span>
                  </h3>
                  <button
                    onClick={() => setIsWantsCreateModalOpen(false)}
                    className="p-1.5 hover:bg-white/5 rounded-lg text-gray-500 hover:text-white transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-4 text-left">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">
                      {lang === 'es' ? 'Nombre de la Lista' : 'List Name'}
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      placeholder={lang === 'es' ? 'Ej. Mis Rarezas Secretas, Playsets BT03...' : 'e.g. My Secret Rares, BT03 playsets...'}
                      value={newWantsListName}
                      onChange={(e) => setNewWantsListName(e.target.value)}
                      className="w-full bg-[#121212] border border-white/10 rounded-2xl px-4 py-3.5 text-sm text-white focus:ring-2 focus:ring-orange-500 outline-none transition-all placeholder:text-gray-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider">
                      {lang === 'es' ? 'Descripción (Opcional)' : 'Description (Optional)'}
                    </label>
                    <textarea
                      maxLength={500}
                      rows={3}
                      placeholder={lang === 'es' ? 'Añade una descripción sobre los objetivos de esta lista...' : 'Describe the targets or goal of this custom curation...'}
                      value={newWantsListDescription}
                      onChange={(e) => setNewWantsListDescription(e.target.value)}
                      className="w-full bg-[#121212] border border-white/10 rounded-2xl p-4 text-sm text-white focus:ring-2 focus:ring-orange-500 outline-none transition-all placeholder:text-gray-600 resize-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    onClick={() => setIsWantsCreateModalOpen(false)}
                    className="p-3.5 bg-white/5 hover:bg-white/10 text-white rounded-2xl font-bold text-xs uppercase tracking-wider transition-colors active:scale-95"
                  >
                    {lang === 'es' ? 'CANCELAR' : 'CANCEL'}
                  </button>
                  <button
                    onClick={() => {
                      if (!newWantsListName.trim()) {
                        alert(lang === 'es' ? 'Por favor escribe un nombre válido' : 'Please provide a valid list name');
                        return;
                      }
                      handleAddWantsList(newWantsListName.trim(), newWantsListDescription.trim());
                      setNewWantsListName('');
                      setNewWantsListDescription('');
                      setIsWantsCreateModalOpen(false);
                    }}
                    className="p-3.5 bg-orange-500 hover:bg-orange-600 border border-orange-400/10 text-white rounded-2xl font-black text-xs uppercase tracking-wider transition-colors active:scale-95"
                  >
                    {lang === 'es' ? 'CREAR LISTA' : 'CREATE LIST'}
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {activeTab === 'search' && (
          <div className="space-y-3">
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <div className="relative flex-1 min-w-0">
                  <input 
                    type="text"
                    placeholder={t.searchPlaceholder}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    autoFocus
                    className="w-full bg-[#1E1E1E] border border-white/10 rounded-2xl pl-10 pr-9 py-3 text-sm sm:text-base text-white focus:ring-2 focus:ring-orange-500 outline-none transition-all placeholder:text-gray-500"
                  />
                  <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
                  {searchQuery && (
                    <button 
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>

                <button
                  onClick={() => setViewMode(prev => prev === 'grid' ? 'list' : 'grid')}
                  className="p-3 bg-[#1E1E1E] text-gray-400 rounded-2xl border border-white/10 hover:bg-orange-500/10 hover:text-orange-500 transition-all shrink-0"
                  title={viewMode === 'grid' ? (lang === 'es' ? 'Vista lista' : 'List view') : (lang === 'es' ? 'Vista cuadrícula' : 'Grid view')}
                >
                  {viewMode === 'grid' ? <List size={18} /> : <LayoutGrid size={18} />}
                </button>
                <button
                  onClick={() => {
                    if (isMultiSelectMode) {
                      setIsMultiSelectMode(false);
                      setSelectedCardIds(new Set());
                    } else {
                      setIsMultiSelectMode(true);
                    }
                  }}
                  className={`p-3 rounded-2xl border transition-all shrink-0 ${
                    isMultiSelectMode
                      ? 'bg-orange-500 text-white border-orange-400 shadow-lg shadow-orange-500/20'
                      : 'bg-[#1E1E1E] text-gray-400 border-white/10 hover:bg-orange-500/10 hover:text-orange-500'
                  }`}
                  title={lang === 'es' ? 'Selección múltiple' : 'Multi-select'}
                >
                  <CheckSquare size={18} />
                </button>
                <button 
                  onClick={() => setIsExpansionSheetOpen(true)}
                  className={`hidden md:flex p-3 rounded-2xl border transition-all shrink-0 ${
                    searchFilters.expansion !== 'Todos'
                      ? 'bg-orange-500/15 text-orange-400 border-orange-500/40'
                      : 'bg-[#1E1E1E] text-gray-400 border-white/10 hover:bg-orange-500/10 hover:text-orange-500'
                  }`}
                  title={t.changeCollection}
                >
                  <Layers size={18} />
                </button>
                <button 
                  onClick={() => setIsFilterSheetOpen(true)}
                  className={`relative p-3 rounded-2xl border transition-all shrink-0 ${
                    activeFilterBadgeCount > 0
                      ? 'bg-orange-500/15 text-orange-400 border-orange-500/40'
                      : 'bg-[#1E1E1E] text-gray-400 border-white/10 hover:bg-orange-500/10 hover:text-orange-500'
                  }`}
                  title={t.filters}
                >
                  <Filter size={18} />
                  {activeFilterBadgeCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-orange-500 text-white text-[9px] font-black flex items-center justify-center shadow-md border border-[#121212]">
                      {activeFilterBadgeCount}
                    </span>
                  )}
                </button>
              </div>

              {/* Compact mobile-only helper row: Set selector + 1-tap Solo faltan */}
              <div className="flex md:hidden items-center justify-between gap-2">
                <button
                  onClick={() => setIsExpansionSheetOpen(true)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[10px] font-black uppercase tracking-wider min-w-0 max-w-[62%] transition-all ${
                    searchFilters.expansion !== 'Todos'
                      ? 'bg-orange-500/15 text-orange-400 border-orange-500/35'
                      : 'bg-[#1E1E1E] text-gray-400 border-white/10 hover:text-white'
                  }`}
                >
                  <Layers size={12} className="shrink-0" />
                  <span className="truncate">
                    {searchFilters.expansion === 'Todos'
                      ? (lang === 'es' ? 'Todos los sets' : 'All sets')
                      : getExpansionName(searchFilters.expansion)}
                  </span>
                  <ChevronDown size={12} className="shrink-0 opacity-70" />
                </button>

                <button
                  onClick={() => setSearchFilters(prev => ({ ...prev, owned: prev.owned === 'not-owned' ? 'all' : 'not-owned' }))}
                  className={`px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all shrink-0 ${
                    searchFilters.owned === 'not-owned'
                      ? 'bg-orange-500 text-white border-orange-400 shadow-sm shadow-orange-500/20'
                      : 'bg-[#1E1E1E] text-gray-400 border-white/10 hover:text-white'
                  }`}
                >
                  {lang === 'es' ? 'Solo faltan' : 'Missing only'}
                </button>
              </div>
            </div>

            <QuickFilterBar
              filters={searchFilters}
              setFilters={setSearchFilters}
              altMode={searchAltMode}
              setAltMode={setSearchAltMode}
              sortBy={sortBy}
              setSortBy={setSortBy}
              availableColors={availableOptions.colors}
              defaultAlternatives={DEFAULT_ALTERNATIVES}
              lang={lang}
              colorNames={(t as any).colorNames}
              typeNames={(t as any).typeNames}
              searchQuery={searchQuery}
              onClearSearch={() => setSearchQuery('')}
              onClearAll={() => {
                setSearchFilters(createDefaultFilters('Todos'));
                setSearchAltMode('all');
                setSearchQuery('');
              }}
              showExpansionChip={true}
              expansionLabel={getExpansionName(searchFilters.expansion)}
              onClearExpansion={() => setSearchFilters(prev => ({ ...prev, expansion: 'Todos' }))}
              visibleCount={globalSearchResults.length}
              gridDensity={gridDensity}
              setGridDensity={setGridDensity}
              viewMode={viewMode}
            />

            {deferredSearchQuery.trim().length < 2 && !hasActiveFilters ? (
              <div className="flex flex-col items-center justify-center py-16 text-center px-4 opacity-80">
                <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-5 relative">
                  <div className="absolute inset-0 bg-cyan-500/20 rounded-full animate-ping opacity-50" />
                  <Search size={36} className="text-cyan-500 relative z-10" />
                </div>
                <h3 className="text-xl font-black text-white mb-2 tracking-tight">
                  {lang === 'es' ? 'Empieza a buscar' : 'Start searching'}
                </h3>
                <p className="text-gray-400 text-sm max-w-[300px] mb-6 leading-relaxed">
                  {lang === 'es' ? (
                    <>Busca por <strong className="text-white">Nombre</strong>, <strong className="text-white">Código</strong> (ej. FB11-001) o usa los filtros rápidos de arriba.</>
                  ) : (
                    <>Search by <strong className="text-white">Name</strong>, <strong className="text-white">Code</strong> (e.g. FB11-001), or use the quick filters above.</>
                  )}
                </p>
                <div className="flex items-center gap-4 w-full max-w-[280px]">
                  <div className="h-[1px] flex-1 bg-white/10" />
                  <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                    {lang === 'es' ? 'o prueba con' : 'or try'}
                  </span>
                  <div className="h-[1px] flex-1 bg-white/10" />
                </div>
                <div className="flex flex-wrap justify-center gap-2 mt-5">
                   <button onClick={() => setSearchQuery('Son Goku')} className="px-4 py-2 bg-white/5 border border-white/10 rounded-full text-xs font-bold text-gray-300 hover:bg-orange-500/20 hover:text-orange-400 hover:border-orange-500/50 transition-all">Son Goku</button>
                   <button onClick={() => setSearchQuery('Vegeta')} className="px-4 py-2 bg-white/5 border border-white/10 rounded-full text-xs font-bold text-gray-300 hover:bg-orange-500/20 hover:text-orange-400 hover:border-orange-500/50 transition-all">Vegeta</button>
                   <button onClick={() => setSearchAltMode('only-alts')} className="px-4 py-2 bg-amber-500/10 border border-amber-500/25 rounded-full text-xs font-bold text-amber-400 hover:bg-amber-500/20 transition-all flex items-center gap-1.5">
                     <Sparkles size={12} />
                     {lang === 'es' ? 'Solo Alt-Arts' : 'Alt-Arts Only'}
                   </button>
                   <button onClick={() => setSearchFilters(prev => ({ ...prev, owned: 'not-owned' }))} className="px-4 py-2 bg-white/5 border border-white/10 rounded-full text-xs font-bold text-gray-300 hover:bg-orange-500/20 hover:text-orange-400 hover:border-orange-500/50 transition-all">
                     {lang === 'es' ? 'Me faltan' : 'Missing'}
                   </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {activeFilterBadgeCount === 0 && (
                  <div className="flex items-center justify-between">
                    <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest px-1">
                      {globalSearchResults.length} {lang === 'es' ? 'RESULTADOS' : 'RESULTS'}
                    </h3>
                  </div>
                )}

                {globalSearchResults.length > 0 ? (
                  <div className={viewMode === 'grid' ? getCardGridClass(gridDensity) : "flex flex-col gap-2 pb-8"}>
                    {globalSearchResults.slice(0, isRendering ? renderCount : globalSearchResults.length).map((card, idx) => (
                      viewMode === 'grid' ? (
                        <CardItem 
                          key={`${card.id}-${card.expansion}-${idx}`} 
                          card={card} 
                          quantity={getCardQty(card.id, exactInventoryMap)}
                          collectionGoal={collectionGoal}
                          isSelected={selectedCardIds.has(card.id)}
                          isMultiSelectMode={isMultiSelectMode}
                          onLongPress={handleLongPress}
                          onSelect={toggleCardSelection}
                          onClick={setSelectedCard}
                          priority={idx < 15}
                        />
                      ) : (
                        <CardListItem
                          key={`${card.id}-${card.expansion}-${idx}`}
                          card={card}
                          quantity={getCardQty(card.id, exactInventoryMap)}
                          collectionGoal={collectionGoal}
                          lang={lang}
                          isSelected={selectedCardIds.has(card.id)}
                          isMultiSelectMode={isMultiSelectMode}
                          onLongPress={handleLongPress}
                          onSelect={toggleCardSelection}
                          onClick={setSelectedCard}
                        />
                      )
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20">
                    <p className="text-gray-500 font-bold">{t.noCardsFound}</p>
                    <button 
                      onClick={() => {
                        setSearchFilters(createDefaultFilters('Todos'));
                        setSearchAltMode('all');
                        setSearchQuery('');
                      }}
                      className="mt-4 text-cyan-500 text-sm font-bold underline"
                    >
                      {t.clearFilters}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'career' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="pb-24 max-w-7xl mx-auto space-y-5"
          >
            {/* Competitive Hub 2-Tab Switcher */}
            <div className="bg-[#1E1E1E]/85 border border-white/10 p-1 rounded-2xl grid grid-cols-2 gap-1 max-w-md mx-auto">
              <button
                onClick={() => setCompetitiveSubTab('career')}
                className={`py-2.5 px-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  competitiveSubTab === 'career'
                    ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Trophy size={14} className="shrink-0" />
                <span className="truncate">{lang === 'es' ? 'Road to Glory' : 'Road to Glory'}</span>
              </button>
              <button
                onClick={() => setCompetitiveSubTab('turtle')}
                className={`py-2.5 px-3 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  competitiveSubTab === 'turtle'
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <span className="text-sm leading-none shrink-0">🐢</span>
                <span className="truncate">Turtle Hub</span>
              </button>
            </div>

            {competitiveSubTab === 'career' ? (
              <Suspense fallback={<div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" /></div>}>
                <CareerMode
                  cards={cards}
                  inventory={inventory}
                  lang={lang}
                  userUid={user?.uid}
                  gameType={gameType}
                  userName={profile?.displayName || user?.displayName || user?.email?.split('@')[0] || (lang === 'es' ? 'Coleccionista' : 'Collector')}
                  activeDragonAura={dragonPrefs.activeDragonAura}
                />
              </Suspense>
            ) : (
              <Suspense fallback={<div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" /></div>}>
                <TurtleHub
                  onBack={() => setCompetitiveSubTab('career')}
                  lang={lang}
                  cards={cards}
                />
              </Suspense>
            )}
          </motion.div>
        )}

        {activeTab === 'stats' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="pb-24 space-y-4 max-w-7xl mx-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => handleTabChange('home')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-gray-300 hover:text-white transition-colors cursor-pointer"
              >
                <ChevronLeft size={15} />
                <span>{lang === 'es' ? 'Inicio' : 'Home'}</span>
              </button>
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-[10px] font-black uppercase tracking-widest text-gray-500">
                  {lang === 'es' ? 'Centro de Estadísticas' : 'Analytics Hub'}
                </span>
                <button
                  onClick={() => setIsExportModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/30 text-xs font-black text-orange-300 hover:text-orange-200 transition-colors cursor-pointer"
                >
                  <Download size={14} />
                  <span>{lang === 'es' ? 'Exportar CSV' : 'Export CSV'}</span>
                </button>
              </div>
            </div>
            <Suspense
              fallback={
                <div className="bg-[#1E1E1E]/80 rounded-3xl p-16 shadow-xl flex flex-col items-center justify-center border border-white/5">
                  <div className="w-10 h-10 border-2 border-orange-500 border-t-transparent rounded-full animate-spin mb-3" />
                  <p className="text-[11px] font-black uppercase tracking-widest text-gray-500">
                    {lang === 'es' ? 'Cargando estadísticas...' : 'Loading stats...'}
                  </p>
                </div>
              }
            >
              <StatsDashboard
                cards={cards}
                inventory={inventory}
                collectionGoal={collectionGoal}
                lang={lang}
                achievementsList={achievementsList}
                userAchievements={userAchievements}
                gameType={gameType}
                isInventoryLoading={isInventoryLoading}
                groups={currentGroups}
                categories={currentCategories}
                cachedCategoryCards={cachedCategoryCards}
                setBgMap={SET_BG}
                colorNames={(t as any).colorNames}
                typeNames={(t as any).typeNames}
                onOpenSet={(setId, onlyMissing) => {
                  setReturnOrigin('stats');
                  openSetDirectly(setId, onlyMissing);
                }}
                onExploreFilter={exploreStatsFilter}
                onSelectCard={(card) => setSelectedCard(card as Card)}
                onOpenHaves={() => {
                  setReturnOrigin('stats');
                  setWantsSubTab('haves');
                  setActiveTab('wants');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenAchievements={() => {
                  setReturnOrigin('stats');
                  setActiveTab('profile');
                  setProfileView('achievements');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenPlanner={() => openPlannerDirectly('stats')}
                isVirtualSetFn={isVirtualSet}
                userDisplayName={profile?.displayName || user?.displayName || user?.email?.split('@')[0]}
                userPhotoUrl={profile?.photoURL || user?.photoURL || null}
                initialSubTab={statsViewState.subTab}
                initialScopeId={statsViewState.scopeId}
                onViewStateChange={(subTab, scopeId) => setStatsViewState({ subTab, scopeId })}
                activeDragonAura={dragonPrefs.activeDragonAura}
                equippedTitle={dragonPrefs.equippedTitle}
                priceIndex={priceIndex}
                portfolioHistory={portfolioHistory}
              />
            </Suspense>
          </motion.div>
        )}


        {activeTab === 'profile' && (
          <div className={profileView === 'main' ? "max-w-md mx-auto space-y-8" : "w-full max-w-7xl mx-auto"}>
            {profileView === 'main' ? (
              <>
                <div className="flex flex-col items-center py-6">
                  <div className={`w-24 h-24 rounded-full overflow-hidden border-4 mb-3 bg-white/5 flex items-center justify-center transition-all ${DRAGON_AURA_STYLES[dragonPrefs.activeDragonAura || 'none'].ringClass}`}>
                    <img 
                      src={profile?.photoURL || user?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.uid || 'default'}`} 
                      alt="Avatar" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.onerror = null;
                        target.src = `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.uid || 'default'}`;
                      }}
                    />
                  </div>
                  <h2 className="text-2xl font-black text-white">{profile?.displayName}</h2>
                  {dragonPrefs.equippedTitle && (
                    <span className="mt-1 px-3 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-300 border border-amber-400/30">
                      {dragonPrefs.equippedTitle}
                    </span>
                  )}
                  {(dragonPrefs.activeDragonAura !== 'none' || dragonPrefs.dragonWishes.includes('super_seal')) && (
                    <div className="mt-1.5 flex items-center justify-center flex-wrap gap-1.5">
                      {dragonPrefs.activeDragonAura !== 'none' && (
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase border ${DRAGON_AURA_STYLES[dragonPrefs.activeDragonAura].badgeClass}`}>
                          <Sparkles size={10} />
                          <span>{lang === 'es' ? DRAGON_AURA_STYLES[dragonPrefs.activeDragonAura].labelES : DRAGON_AURA_STYLES[dragonPrefs.activeDragonAura].labelEN}</span>
                        </span>
                      )}
                      {dragonPrefs.dragonWishes.includes('super_seal') && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase border bg-gradient-to-r from-amber-500/25 to-purple-500/25 text-amber-200 border-amber-300/50 shadow-[0_0_12px_rgba(251,191,36,0.3)]">
                          <Star size={10} className="fill-amber-300 text-amber-300" />
                          <span>{lang === 'es' ? 'Dios de los Dragones' : 'Dragon of the Gods'}</span>
                        </span>
                      )}
                    </div>
                  )}
                  <p className="text-gray-500 text-sm mt-1 mb-4">{profile?.email}</p>

                  {/* Pinned Medals Showcase */}
                  {dragonPrefs.pinnedAchievements.length > 0 && (() => {
                    const pinnedDefs = dragonPrefs.pinnedAchievements
                      .map(id => achievementsList.find(a => a.id === id))
                      .filter(Boolean) as AchievementDef[];
                    if (pinnedDefs.length === 0) return null;
                    return (
                      <button
                        onClick={() => setProfileView('achievements')}
                        className="w-full mt-2 p-3 rounded-2xl bg-[#1E1E1E]/80 border border-white/10 hover:border-orange-500/30 transition-all cursor-pointer"
                      >
                        <p className="text-[9px] font-black uppercase tracking-widest text-gray-500 mb-2">
                          {lang === 'es' ? 'Vitrina de Medallas' : 'Medal Showcase'}
                        </p>
                        <div className="flex items-center justify-center flex-wrap gap-2">
                          {pinnedDefs.map(def => (
                            <span
                              key={def.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-orange-500/10 border border-orange-500/25 text-[10px] font-black text-orange-200"
                            >
                              <Trophy size={11} className="text-amber-400 shrink-0" />
                              <span className="truncate max-w-[130px]">{def.title[lang]}</span>
                            </span>
                          ))}
                        </div>
                      </button>
                    );
                  })()}
                </div>

                <div className="space-y-3">
                  {/* Stats link */}
                  <button
                    onClick={() => handleTabChange('stats')}
                    className="w-full p-5 bg-white/5 rounded-2xl flex items-center justify-between hover:bg-white/10 transition-colors border border-white/5 text-white"
                  >
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-white/5 rounded-lg text-cyan-400"><BarChart3 size={20} /></div>
                      <span className="font-bold">{t.stats}</span>
                    </div>
                    <ChevronRight size={20} className="text-gray-600" />
                  </button>

                  {/* Achievements link */}
                  <button 
                    onClick={() => setProfileView('achievements')}
                    className="w-full p-5 bg-white/5 rounded-2xl flex items-center justify-between hover:bg-white/10 transition-colors border border-white/5 text-white"
                  >
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-white/5 rounded-lg text-orange-500"><Trophy size={20} /></div>
                      <span className="font-bold">{t.achievements}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-orange-500 bg-orange-500/10 px-2 py-1 rounded-lg">
                        {currentGameUserAchievements.length}/{achievementsList.length}
                      </span>
                      <ChevronRight size={20} className="text-gray-600" />
                    </div>
                  </button>

                  {/* Export Collection (Time Chamber CSV / Excel) */}
                  <button
                    onClick={() => setIsExportModalOpen(true)}
                    className="w-full p-5 bg-white/5 rounded-2xl flex items-center justify-between hover:bg-white/10 transition-colors border border-white/5 text-white cursor-pointer"
                  >
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-orange-500/10 rounded-lg text-orange-400">
                        <Download size={20} />
                      </div>
                      <div className="text-left">
                        <span className="font-bold block text-white">
                          {lang === 'es' ? 'Exportar Colección' : 'Export Collection'}
                        </span>
                        <span className="text-[10px] text-gray-400 font-bold uppercase">
                          {lang === 'es'
                            ? 'CSV para Time Chamber · Faltas Excel'
                            : 'Time Chamber CSV · Missing Excel'}
                        </span>
                      </div>
                    </div>
                    <ChevronRight size={20} className="text-gray-600" />
                  </button>

                  {/* Turtle School Hub link (routes into Competitivo hub) */}
                  <button 
                    onClick={() => {
                      setCompetitiveSubTab('turtle');
                      handleTabChange('career');
                    }}
                    className="w-full p-5 bg-green-500/10 rounded-2xl flex items-center justify-between hover:bg-green-500/20 transition-colors border border-green-500/20 text-green-400 group relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-green-500 to-transparent opacity-20"></div>
                    <div className="flex items-center gap-4 relative z-10">
                      <div className="p-2 bg-green-500/10 rounded-lg">
                        <span className="text-xl">🐢</span>
                      </div>
                      <div className="text-left">
                        <span className="font-bold block text-white group-hover:text-green-400 transition-colors">Turtle School Hub</span>
                        <span className="text-[10px] text-green-500 font-bold uppercase">{lang === 'es' ? 'Torneos y Ligas' : 'Tournaments & Leagues'}</span>
                      </div>
                    </div>
                    <ChevronRight size={20} className="text-green-600 relative z-10" />
                  </button>

                  <div className="p-5 bg-white/5 rounded-2xl border border-white/5 space-y-4">
                    <div className="flex items-center gap-4 text-gray-400">
                      <div className="p-2 bg-white/5 rounded-lg"><Settings size={20} /></div>
                      <span className="font-bold">{t.modeLabel}</span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2 bg-black/40 p-1 rounded-xl">
                      <button 
                        onClick={() => {
                          setCollectionGoal('collector');
                          if (user) updateProfileFields({ collectionGoal: 'collector' });
                        }}
                        className={`py-2.5 rounded-lg text-xs font-black uppercase transition-all flex items-center justify-center gap-2 ${collectionGoal === 'collector' ? 'bg-orange-500 text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}
                      >
                        <Library size={14} />
                        {t.collector}
                      </button>
                      <button 
                        onClick={() => {
                          setCollectionGoal('player');
                          if (user) updateProfileFields({ collectionGoal: 'player' });
                        }}
                        className={`py-2.5 rounded-lg text-xs font-black uppercase transition-all flex items-center justify-center gap-2 ${collectionGoal === 'player' ? 'bg-orange-500 text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}
                      >
                        <Sword size={14} />
                        {t.player}
                      </button>
                    </div>
                    <p className="text-[10px] text-gray-500 leading-tight italic">
                      {collectionGoal === 'collector' ? t.collectorDesc : t.playerDesc}
                    </p>
                  </div>

                  {/* Epic Pull & 100% Set Celebrations Toggle */}
                  <div className="p-5 bg-white/5 rounded-2xl border border-white/5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="p-2 bg-amber-500/10 rounded-lg text-amber-400 shrink-0"><Sparkles size={20} /></div>
                      <div className="min-w-0">
                        <span className="font-bold text-white block text-sm">
                          {lang === 'es' ? 'Celebraciones de Pull Épico y Set 100%' : 'Epic Pull & 100% Set Celebrations'}
                        </span>
                        <span className="text-[10px] text-gray-400 block leading-snug mt-0.5">
                          {lang === 'es'
                            ? 'Efecto holográfico al registrar SCR/GDR/SPR/Alt-Art y tarjeta PNG al completar un set.'
                            : 'Holographic highlight for SCR/GDR/SPR/Alt-Art pulls and PNG card on 100% set mastery.'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCelebrationsEnabled(!celebrationsEnabled)}
                      className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer ${
                        celebrationsEnabled ? 'bg-amber-500' : 'bg-white/15'
                      }`}
                      aria-label={lang === 'es' ? 'Alternar celebraciones' : 'Toggle celebrations'}
                    >
                      <span
                        className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                          celebrationsEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="p-5 bg-white/5 rounded-2xl border border-white/5 space-y-4">
                    <div className="flex items-center gap-4 text-gray-400">
                      <div className="p-2 bg-white/5 rounded-lg"><Globe size={20} /></div>
                      <span className="font-bold">{t.language}</span>
                    </div>
                    
                   <div className="grid grid-cols-2 gap-2 bg-black/40 p-1 rounded-xl">
                      <button 
                        onClick={() => {
                          setLang('es');
                          if (user) updateProfileFields({ language: 'es' });
                        }}
                        className={`py-2.5 rounded-lg text-xs font-black uppercase transition-all flex items-center justify-center gap-2 ${lang === 'es' ? 'bg-orange-500 text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}
                      >
                        Español
                      </button>
                      <button 
                        onClick={() => {
                          setLang('en');
                          if (user) updateProfileFields({ language: 'en' });
                        }}
                        className={`py-2.5 rounded-lg text-xs font-black uppercase transition-all flex items-center justify-center gap-2 ${lang === 'en' ? 'bg-orange-500 text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}
                      >
                        English
                      </button>
                    </div>
                  </div>

                  <button 
                    onClick={() => setIsFeedbackModalOpen(true)}
                    className="w-full p-5 bg-orange-500/10 rounded-2xl flex items-center justify-between hover:bg-orange-500/20 transition-colors border border-orange-500/20 text-orange-400"
                  >
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-orange-500/10 rounded-lg"><MessageSquare size={20} /></div>
                      <span className="font-bold">{t.sendFeedback}</span>
                    </div>
                    <ChevronRight size={20} className="text-orange-900" />
                  </button>

                  {/* Changelog Button */}
                  <button 
                    onClick={() => setIsChangelogModalOpen(true)}
                    className="w-full p-5 bg-white/5 rounded-2xl flex items-center justify-between hover:bg-white/10 transition-colors border border-white/5 text-gray-400"
                  >
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-white/5 rounded-lg text-blue-500"><Library size={20} /></div>
                      <div className="text-left">
                        <span className="font-bold block text-white">{t.changelog}</span>
                        <span className="text-[10px] text-gray-600 font-bold uppercase">{t.viewLatestChanges}</span>
                      </div>
                    </div>
                    <ChevronRight size={20} className="text-gray-800" />
                  </button>

                  {/* Documentación Legal y Privacidad */}
                  <div className="p-5 bg-white/5 rounded-2xl border border-white/5 space-y-3.5">
                    <div className="flex items-center gap-4 text-gray-400">
                      <div className="p-2 bg-white/5 rounded-lg text-orange-500">
                        <Shield size={20} />
                      </div>
                      <div className="text-left">
                        <span className="font-bold block text-white text-sm">
                          {lang === 'es' ? 'Documentación Legal y Privacidad' : 'Legal & Privacy Documentation'}
                        </span>
                        <span className="text-[10px] text-gray-500 font-bold uppercase">
                          {lang === 'es' ? 'Aviso legal, privacidad RGPD y cookies' : 'Legal notice, GDPR privacy & cookies'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <button
                        onClick={() => setActivePolicyDoc('terms')}
                        className="w-full p-3.5 bg-black/40 hover:bg-white/10 border border-white/5 rounded-xl flex items-center justify-between transition-all group text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-1.5 bg-orange-500/10 rounded-lg text-orange-400 shrink-0">
                            <FileText size={17} />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-gray-200 group-hover:text-white transition-colors block">
                              {lang === 'es' ? 'Aviso Legal y Condiciones de Uso' : 'Legal Notice & Terms of Use'}
                            </span>
                            <span className="text-[10px] text-gray-500">
                              {lang === 'es' ? 'Propiedad intelectual, exención y normas' : 'Intellectual property, disclaimer & rules'}
                            </span>
                          </div>
                        </div>
                        <ChevronRight size={16} className="text-gray-600 group-hover:text-gray-300 transition-colors" />
                      </button>

                      <button
                        onClick={() => setActivePolicyDoc('privacy')}
                        className="w-full p-3.5 bg-black/40 hover:bg-white/10 border border-white/5 rounded-xl flex items-center justify-between transition-all group text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-1.5 bg-green-500/10 rounded-lg text-green-400 shrink-0">
                            <ShieldCheck size={17} />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-gray-200 group-hover:text-white transition-colors block">
                              {lang === 'es' ? 'Política de Privacidad (RGPD)' : 'Privacy Policy (GDPR)'}
                            </span>
                            <span className="text-[10px] text-gray-500">
                              {lang === 'es' ? 'Tratamiento de datos y derechos ARCO' : 'Data protection & GDPR rights'}
                            </span>
                          </div>
                        </div>
                        <ChevronRight size={16} className="text-gray-600 group-hover:text-gray-300 transition-colors" />
                      </button>

                      <button
                        onClick={() => setActivePolicyDoc('cookies')}
                        className="w-full p-3.5 bg-black/40 hover:bg-white/10 border border-white/5 rounded-xl flex items-center justify-between transition-all group text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-1.5 bg-yellow-500/10 rounded-lg text-yellow-400 shrink-0">
                            <Cookie size={17} />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-gray-200 group-hover:text-white transition-colors block">
                              {lang === 'es' ? 'Política de Cookies' : 'Cookie Policy'}
                            </span>
                            <span className="text-[10px] text-gray-500">
                              {lang === 'es' ? 'Cookies técnicas y almacenamiento local' : 'Technical cookies & local storage'}
                            </span>
                          </div>
                        </div>
                        <ChevronRight size={16} className="text-gray-600 group-hover:text-gray-300 transition-colors" />
                      </button>
                    </div>
                  </div>

                  {user?.email === 'anulix1983@gmail.com' && totalUsersCount !== null && (
                    <div className="p-5 bg-yellow-500/10 rounded-2xl border border-yellow-500/20 text-yellow-400">
                      <div className="flex items-center gap-4">
                        <div className="p-2 bg-yellow-500/10 rounded-lg">
                          <Users size={20} />
                        </div>
                        <div className="text-left">
                          <span className="text-[10px] text-yellow-500/60 font-bold uppercase block leading-none mb-1">ADMIN: Usuarios Totales</span>
                          <span className="text-2xl font-black italic">{totalUsersCount}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  <a 
                    href="https://ko-fi.com/pabloanulix" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="w-full p-5 bg-pink-500/10 rounded-2xl flex items-center justify-between hover:bg-pink-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] border border-pink-500/30 text-pink-500 shadow-[0_0_15px_rgba(236,72,153,0.15)] overflow-hidden relative group"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-pink-500/10 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]" />
                    <div className="flex items-center gap-4 relative z-10">
                      <div className="p-2.5 bg-gradient-to-br from-pink-500 to-rose-500 text-white rounded-xl shadow-lg border border-pink-400/50">
                        <Coffee size={24} className="animate-[wiggle_2s_ease-in-out_infinite]" />
                      </div>
                      <div className="text-left">
                        <span className="font-black text-lg block">{t.donateTitle}</span>
                        <span className="text-xs text-pink-400/80 font-medium">{t.donateDesc}</span>
                      </div>
                    </div>
                    <ExternalLink size={20} className="text-pink-400 opacity-50 group-hover:opacity-100 transition-opacity relative z-10" />
                  </a>

                  <button 
                    onClick={handleLogout}
                    className="w-full p-5 bg-red-500/10 rounded-2xl flex items-center justify-between hover:bg-red-500/20 transition-colors border border-red-500/20 text-red-400"
                  >
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-red-500/10 rounded-lg"><LogOut size={20} /></div>
                      <span className="font-bold">{t.logout}</span>
                    </div>
                  </button>

                </div>
              </>
            ) : profileView === 'achievements' ? (
              <Suspense
                fallback={
                  <div className="bg-[#1E1E1E]/80 rounded-3xl p-16 shadow-xl flex flex-col items-center justify-center border border-white/5">
                    <div className="w-10 h-10 border-2 border-orange-500 border-t-transparent rounded-full animate-spin mb-3" />
                    <p className="text-[11px] font-black uppercase tracking-widest text-gray-500">
                      {lang === 'es' ? 'Cargando medallas...' : 'Loading medals...'}
                    </p>
                  </div>
                }
              >
                <AchievementsHub
                  cards={cards}
                  inventory={inventory}
                  achievementsList={achievementsList}
                  userAchievements={userAchievements}
                  lang={lang}
                  gameType={gameType}
                  collectionGoal={collectionGoal}
                  groups={currentGroups}
                  cachedCategoryCards={cachedCategoryCards}
                  setBgMap={SET_BG}
                  dragonPrefs={dragonPrefs}
                  onUpdateDragonPrefs={handleUpdateDragonPrefs}
                  backLabel={returnOrigin === 'stats' ? (lang === 'es' ? 'Estadísticas' : 'Stats') : (lang === 'es' ? 'Perfil' : 'Profile')}
                  onBack={() => {
                    if (returnOrigin === 'stats') {
                      handleReturnToOrigin();
                    } else {
                      setProfileView('main');
                    }
                  }}
                  onOpenSet={(setId, onlyMissing) => {
                    setReturnOrigin('achievements');
                    openSetDirectly(setId, onlyMissing);
                  }}
                  onSelectCard={(card) => setSelectedCard(card as Card)}
                  onSendCardsToWants={async (cardIds, suggestedName) => {
                    const name = `${lang === 'es' ? 'Logro:' : 'Medal:'} ${suggestedName}`.slice(0, 75);
                    const res = await handleCreateWantsListWithCards(name, cardIds);
                    if (res) {
                      const msg = lang === 'es'
                        ? `Lista "${name}" creada con ${res.added} cartas`
                        : `List "${name}" created with ${res.added} cards`;
                      setSendToWantsFeedback(msg);
                      window.setTimeout(() => {
                        setSendToWantsFeedback(prev => (prev === msg ? null : prev));
                      }, 3500);
                    }
                  }}
                />
              </Suspense>
            ) : profileView === 'turtle' ? (
              <Suspense fallback={<div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" /></div>}>
                <TurtleHub 
                  onBack={() => setProfileView('main')} 
                  lang={lang} 
                  cards={cards}
                />
              </Suspense>
            ) : null}

            <div className="pt-8 pb-12 text-center flex flex-col items-center gap-2">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                <p className="text-[10px] font-black text-gray-600 uppercase tracking-[0.3em]">DBS Tracker v{APP_VERSION}</p>
              </div>
              <p className="text-[8px] font-bold text-gray-800 uppercase">Actualizado hoy</p>
              <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-semibold text-gray-500 mt-2">
                <button 
                  onClick={() => setActivePolicyDoc('terms')} 
                  className="hover:text-orange-400 transition-colors underline decoration-white/10 cursor-pointer"
                >
                  {lang === 'es' ? 'Aviso Legal' : 'Legal Notice'}
                </button>
                <span className="text-gray-700">•</span>
                <button 
                  onClick={() => setActivePolicyDoc('privacy')} 
                  className="hover:text-orange-400 transition-colors underline decoration-white/10 cursor-pointer"
                >
                  {lang === 'es' ? 'Política de Privacidad' : 'Privacy Policy'}
                </button>
                <span className="text-gray-700">•</span>
                <button 
                  onClick={() => setActivePolicyDoc('cookies')} 
                  className="hover:text-orange-400 transition-colors underline decoration-white/10 cursor-pointer"
                >
                  {lang === 'es' ? 'Cookies' : 'Cookie Policy'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Onboarding Goal Selector */}
      <AnimatePresence>
        {!hasSetGoal && user && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-6 text-center"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-[#1E1E1E] p-8 rounded-2xl border border-white/5 shadow-2xl max-w-sm w-full space-y-6"
            >
              <div className="w-16 h-16 bg-orange-500/20 rounded-2xl flex items-center justify-center mx-auto">
                <Star size={32} className="text-orange-500" />
              </div>
              
              <div className="space-y-2">
                <h2 className="text-2xl font-black text-white italic tracking-tighter uppercase">{t.welcome}</h2>
                <p className="text-gray-400 text-sm">{t.onboardingSub}</p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <button 
                  onClick={() => {
                    setCollectionGoal('collector');
                    setHasSetGoal(true);
                    if (user) updateProfileFields({ collectionGoal: 'collector', hasSetGoal: true });
                  }}
                  className="p-5 bg-white/5 border border-white/10 rounded-2xl hover:bg-orange-500/10 hover:border-orange-500/30 group transition-all text-left"
                >
                  <div className="flex items-center gap-4 mb-2">
                    <div className="p-2 bg-white/5 rounded-lg group-hover:bg-orange-500/20"><Library size={20} className="text-gray-400 group-hover:text-orange-400" /></div>
                    <span className="font-black text-white uppercase tracking-tight">{t.collector}</span>
                  </div>
                  <p className="text-[10px] text-gray-500 group-hover:text-gray-400">{t.collectorDesc}</p>
                </button>

                <button 
                  onClick={() => {
                    setCollectionGoal('player');
                    setHasSetGoal(true);
                    if (user) updateProfileFields({ collectionGoal: 'player', hasSetGoal: true });
                  }}
                  className="p-5 bg-white/5 border border-white/10 rounded-2xl hover:bg-orange-500/10 hover:border-orange-500/30 group transition-all text-left"
                >
                  <div className="flex items-center gap-4 mb-2">
                    <div className="p-2 bg-white/5 rounded-lg group-hover:bg-orange-500/20"><Sword size={20} className="text-gray-400 group-hover:text-orange-400" /></div>
                    <span className="font-black text-white uppercase tracking-tight">{t.player}</span>
                  </div>
                  <p className="text-[10px] text-gray-500 group-hover:text-gray-400">{t.playerDesc}</p>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Card Detail Modal — Wide Split Studio on Desktop, Clean Focused View on Mobile */}
      <AnimatePresence mode="wait">
        {selectedCard && (() => {
          const targetCard = cardToRender || selectedCard;
          const isHoriz = isHorizontalFormat(selectedCard);
          const cmPrice = lookupCardmarketPrice(targetCard, priceIndex);
          const cmUrl = getCardmarketSearchUrl(targetCard);
          const ownedQty = exactInventoryMap.get(selectedVariationId || selectedCard.id) || 0;
          const currentWantsLists = wantsLists.filter(
            (l) => l.gameType === gameType || (!l.gameType && gameType === 'masters')
          );

          const expansionLabel = (() => {
            const expId = selectedCard.expansion;
            for (const g of currentGroups) {
              for (const i of g.items) {
                if (i.id === expId)
                  return typeof i.label === 'string'
                    ? i.label
                    : (i.label as any)[lang] || (i.label as any).en || i.label;
                if (i.subItems) {
                  const s = i.subItems.find((sub) => sub.id === expId);
                  if (s)
                    return typeof s.label === 'string'
                      ? s.label
                      : (s.label as any)[lang] || (s.label as any).en || s.label;
                }
              }
            }
            return expId;
          })();

          const activePower = isFlipped && selectedCard.backPower ? selectedCard.backPower : selectedCard.power;
          const activeCharacter = isFlipped && selectedCard.backCharacter ? selectedCard.backCharacter : selectedCard.character;
          const activeTrait = isFlipped && selectedCard.backSpecialTrait ? selectedCard.backSpecialTrait : selectedCard.specialTrait;
          const activeEra = isFlipped && selectedCard.backEra ? selectedCard.backEra : selectedCard.era;
          const activeSkill = isFlipped && selectedCard.backSkill ? selectedCard.backSkill : selectedCard.skill;

          const closeModal = () => {
            setSelectedCard(null);
            setShowDetails(false);
            setIsFlipped(false);
          };

          const handleOpenSealedSet = (e: React.MouseEvent) => {
            e.stopPropagation();
            setSelectedCard(null);

            let targetCat = 'coleccionismo';
            let targetSub = 'Tournament Packs';
            let targetExpansion = 'MASTERS_TP01';

            if (selectedCard.id === 'SEALED_TP01') targetExpansion = 'MASTERS_TP01';
            else if (selectedCard.id === 'SEALED_TP02') targetExpansion = 'MASTERS_TP02';
            else if (selectedCard.id === 'SEALED_TP03') targetExpansion = 'MASTERS_TP03';
            else if (selectedCard.id === 'SEALED_TP04') targetExpansion = 'MASTERS_TP04';
            else if (selectedCard.id === 'SEALED_TP05_2018' || selectedCard.id === 'SEALED_TP05_2019') targetExpansion = 'MASTERS_TP05';
            else if (selectedCard.id === 'SEALED_TP06') targetExpansion = 'MASTERS_TP06';
            else if (selectedCard.id === 'SEALED_TP07') targetExpansion = 'MASTERS_TP07';
            else if (selectedCard.id === 'SEALED_TP08') targetExpansion = 'MASTERS_TP08';
            else if (selectedCard.id === 'SEALED_TP09') targetExpansion = 'MASTERS_TP09';
            else if (selectedCard.id === 'SEALED_EX_TP') targetExpansion = 'MASTERS_EX_TP';
            else if (selectedCard.id === 'SEALED_EVENT_PACK_01') { targetExpansion = 'EP01'; targetSub = 'Eventos especiales'; }
            else if (selectedCard.id === 'SEALED_EVENT_PACK_02') targetExpansion = 'EP02';
            else if (selectedCard.id === 'SEALED_EVENT_PACK_03') targetExpansion = 'EP03';
            else if (selectedCard.id === 'SEALED_EVENT_PACK_04') { targetExpansion = 'EP04'; targetSub = 'Eventos especiales'; }
            else if (selectedCard.id === 'SEALED_EVENT_PACK_05') { targetExpansion = 'EP05'; targetSub = 'Eventos especiales'; }
            else if (selectedCard.id === 'SEALED_CHAMPIONSHIP_2018') targetExpansion = 'MASTERS_CHAMPIONSHIP_2018';
            else if (selectedCard.id === 'SEALED_CHAMPIONSHIP_2019') { targetExpansion = 'MASTERS_CHAMPIONSHIP_2019'; targetSub = 'Championship Packs'; }
            else if (selectedCard.id === 'SEALED_CHAMPIONSHIP_2020_V1') { targetExpansion = 'MASTERS_CHAMPIONSHIP_2020_V1'; targetSub = 'Championship Packs'; }
            else if (selectedCard.id === 'SEALED_CHAMPIONSHIP_2020_V2') { targetExpansion = 'MASTERS_CHAMPIONSHIP_2020_V2'; targetSub = 'Championship Packs'; }
            else if (selectedCard.id === 'SEALED_EVENT_PACK_06') { targetExpansion = 'EP06'; targetSub = 'Eventos especiales'; }
            else if (selectedCard.id === 'SEALED_EVENT_PACK_07') { targetExpansion = 'EP07'; targetSub = 'Eventos especiales'; }
            else if (selectedCard.id === 'SEALED_TP_UW1') targetExpansion = 'MASTERS_TP_UW1';
            else if (selectedCard.id === 'SEALED_TP_UW2') targetExpansion = 'MASTERS_TP_UW2';
            else if (selectedCard.id === 'SEALED_TP_UW3') targetExpansion = 'MASTERS_TP_UW3';
            else if (selectedCard.id === 'SEALED_TP_UW4') targetExpansion = 'MASTERS_TP_UW4';
            else if (selectedCard.id === 'SEALED_TP_UW5') targetExpansion = 'MASTERS_TP_UW5';
            else if (selectedCard.id === 'SEALED_TP_UW6') targetExpansion = 'MASTERS_TP_UW6';
            else if (selectedCard.id === 'SEALED_TP_UW7') targetExpansion = 'MASTERS_TP_UW7';
            else if (selectedCard.id === 'SEALED_TP_UW8') targetExpansion = 'MASTERS_TP_UW8';
            else if (selectedCard.id === 'SEALED_ZENKAI_START_PACK') targetExpansion = 'MASTERS_ZENKAI_START_PACK';
            else if (selectedCard.id === 'SEALED_ZENKAI_TP_V1') targetExpansion = 'MASTERS_ZENKAI_TP_V1';
            else if (selectedCard.id === 'SEALED_ZENKAI_SERIES_PACK_V1') targetExpansion = 'MASTERS_ZENKAI_SERIES_PACK_V1';
            else if (selectedCard.id.startsWith('SEALED_EVENT_PACK_')) {
              targetExpansion = 'EP' + selectedCard.id.replace('SEALED_EVENT_PACK_', '');
              targetSub = 'Eventos especiales';
            } else if (selectedCard.id.startsWith('SEALED_CHAMPIONSHIP_')) {
              targetExpansion = selectedCard.id.replace('SEALED_', 'MASTERS_');
              targetSub = 'Championship Packs';
            } else if (selectedCard.id.startsWith('SEALED_')) {
              targetExpansion = selectedCard.id.replace('SEALED_', 'MASTERS_');
              targetSub = 'Tournament Packs';
            }

            setCurrentCollectionCategory(targetCat);
            setCurrentCollectionSubCategory(targetSub);
            setFilters((prev) => ({ ...prev, expansion: targetExpansion }));
          };

          const displaySourceProduct = CARD_METADATA[selectedCard.id]?.sourceProduct || selectedCard.sourceProduct;
          const targetSourceSetId = (() => {
            if (!displaySourceProduct) return null;
            const lowerSource = displaySourceProduct.toLowerCase();
            const setEntry = Object.entries(SET_METADATA).find(
              ([, meta]) => meta.sourceProduct.toLowerCase() === lowerSource
            );
            if (setEntry) {
              const baseId = setEntry[0];
              for (const group of currentGroups) {
                for (const item of group.items) {
                  if (item.id === `${baseId}_FOLDER` || item.id === baseId) {
                    if (item.subItems) {
                      let expectedMatch = null;
                      if (selectedCard.id.includes('_W') || selectedCard.id.includes('_WINNER')) {
                        expectedMatch = item.subItems.find((s) => s.label.toLowerCase().includes('winner'));
                      } else if (selectedCard.id.includes('_A') || selectedCard.id.includes('_ALT')) {
                        expectedMatch = item.subItems.find((s) => s.label.toLowerCase().includes('alt'));
                      }
                      if (!expectedMatch) {
                        expectedMatch = item.subItems.find((s) => s.label.toLowerCase().includes('normal'));
                      }
                      if (expectedMatch) return expectedMatch.id;
                    }
                    return item.id;
                  }
                  if (item.subItems) {
                    const directMatch = item.subItems.find((s) => s.id === baseId || s.id === `${baseId}_FOLDER`);
                    if (directMatch) return directMatch.id;
                  }
                }
              }
              return baseId;
            }
            for (const group of currentGroups) {
              for (const item of group.items) {
                let labelMatch = false;
                if (typeof item.label === 'string') {
                  labelMatch = item.label.toLowerCase() === lowerSource || item.label.toLowerCase().includes(lowerSource);
                } else {
                  labelMatch = Object.values(item.label).some(
                    (l) => (l as string).toLowerCase() === lowerSource || (l as string).toLowerCase().includes(lowerSource)
                  );
                }
                if (labelMatch) {
                  if (item.locked) return null;
                  if (item.subItems) {
                    const isWinner = selectedCard.id.includes('_W') || selectedCard.id.includes('_WINNER');
                    const isAlt = selectedCard.id.includes('_A') || selectedCard.id.includes('_ALT');
                    const sub = item.subItems.find((s) => {
                      if (isWinner) return s.label.toLowerCase().includes('winner');
                      if (isAlt) return s.label.toLowerCase().includes('alt');
                      return s.label.toLowerCase().includes('normal');
                    });
                    if (sub) return sub.id;
                  }
                  return item.id;
                }
              }
            }
            return null;
          })();
          const isSpecialSource =
            getCardTags(selectedCard).some((tag) =>
              ['winner', 'tournament', 'anniversary', 'playmat', 'championship', 'sleeve', 'ultimate-battle'].includes(tag)
            ) ||
            selectedCard.id.includes('_PR') ||
            selectedCard.id.includes('_RE_');

          const handleOpenSourceProduct = () => {
            if (!targetSourceSetId || !displaySourceProduct) return;
            let parentCategoryId = '';
            let parentLabel = '';
            for (const group of currentGroups) {
              for (const item of group.items) {
                if (item.id === targetSourceSetId) {
                  parentCategoryId = group.category;
                  parentLabel = item.label;
                  break;
                } else if (item.subItems?.find((sub) => sub.id === targetSourceSetId)) {
                  parentCategoryId = group.category;
                  parentLabel = item.label;
                  break;
                }
              }
              if (parentCategoryId) break;
            }
            const targetCategory = (gameType === 'fusion' ? FUSION_CATEGORIES : MAIN_CATEGORIES).find((c) =>
              c.categories.includes(parentCategoryId)
            );
            if (targetCategory) {
              setActiveTab('collection');
              setCurrentCollectionCategory(targetCategory.id);
              setCurrentCollectionSubCategory(parentLabel);
              if (['Coleccionismo', 'Store Events', 'Championship'].includes(parentCategoryId) && targetSourceSetId.includes('_FOLDER')) {
                setTimeout(() => setFilters({ ...filters, expansion: 'Todos' }), 50);
              } else {
                setTimeout(() => setFilters({ ...filters, expansion: targetSourceSetId }), 50);
              }
              setSearchQuery('');
              setSelectedCard(null);
              window.scrollTo(0, 0);
            } else {
              setSearchQuery(displaySourceProduct);
              handleTabChange('search');
              setSelectedCard(null);
              window.scrollTo(0, 0);
            }
          };

          const cardmarketSection = (
            <div className="bg-gradient-to-br from-[#131e1a]/95 via-[#16181c]/95 to-[#141418]/95 rounded-2xl p-4 border border-emerald-500/25 w-full text-left shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-black text-emerald-300 uppercase tracking-[0.18em] flex items-center gap-1.5">
                      <TrendingUp size={12} />
                      <span>CARDMARKET · EUR</span>
                    </span>
                    {cmPrice && cmPrice.delta30Pct !== null && cmPrice.delta30Pct !== 0 && (
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                          cmPrice.delta30Pct > 0
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                        }`}
                      >
                        30d: {cmPrice.delta30Pct > 0 ? '+' : ''}{cmPrice.delta30Pct}%
                      </span>
                    )}
                  </div>

                  {cmPrice ? (
                    <div className="flex items-baseline gap-4 flex-wrap">
                      <div>
                        <span className="text-[10px] font-bold text-gray-400 uppercase mr-1.5">
                          {lang === 'es' ? 'Tendencia' : 'Trend'}
                        </span>
                        <span className="text-2xl font-black text-white italic leading-none">
                          {formatEur(cmPrice.trend, lang)}
                        </span>
                      </div>
                      {ownedQty > 1 && (
                        <div className="text-xs font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 rounded-lg">
                          ×{ownedQty}: <span className="font-black">{formatEur(cmPrice.trend * ownedQty, lang)}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400 pt-0.5">
                      {lang === 'es'
                        ? 'Sin precio de referencia en la guía diaria para esta versión.'
                        : 'No daily guide price listed for this print yet.'}
                    </p>
                  )}
                </div>

                <a
                  href={cmUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="py-2.5 px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shrink-0"
                >
                  <span>{lang === 'es' ? 'Ver en Cardmarket' : 'View on Cardmarket'}</span>
                  <ExternalLink size={13} />
                </a>
              </div>

              {cmPrice && (
                <div className="grid grid-cols-3 gap-2 bg-black/40 rounded-xl p-2.5 border border-white/5 text-center mt-3">
                  <div>
                    <span className="block text-[9px] font-bold text-gray-500 uppercase">
                      {lang === 'es' ? 'Mínimo (Low)' : 'Lowest'}
                    </span>
                    <span className="text-xs sm:text-sm font-black text-gray-100">
                      {formatEur(cmPrice.low, lang)}
                    </span>
                  </div>
                  <div className="border-x border-white/10">
                    <span className="block text-[9px] font-bold text-gray-500 uppercase">
                      {lang === 'es' ? 'Media 7d' : '7d Avg'}
                    </span>
                    <span className="text-xs sm:text-sm font-black text-gray-100">
                      {formatEur(cmPrice.avg7, lang)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[9px] font-bold text-gray-500 uppercase">
                      {lang === 'es' ? 'Media 30d' : '30d Avg'}
                    </span>
                    <span className="text-xs sm:text-sm font-black text-gray-100">
                      {formatEur(cmPrice.avg30, lang)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );

          const detailsContent = (
            <div className="space-y-4 text-left w-full">
              {/* Card Title & Core Metadata Badges */}
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-white leading-tight">
                    {selectedCard.name}
                  </h2>
                  {selectedCard.type === 'Leader' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsFlipped(!isFlipped);
                      }}
                      className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/30 text-orange-300 text-[11px] font-black uppercase shrink-0 transition-all cursor-pointer"
                    >
                      <RefreshCw size={13} className={isFlipped ? 'rotate-180 transition-transform duration-500' : 'transition-transform duration-500'} />
                      <span>{isFlipped ? (lang === 'es' ? 'Cara Frontal' : 'Front Side') : (lang === 'es' ? 'Voltear Líder' : 'Flip Leader')}</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-xs font-black text-white font-mono">
                    {selectedCard.cardNumber}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-orange-500/20 border border-orange-500/35 text-xs font-black text-orange-300 uppercase">
                    {(targetCard.rarity || '').replace(/\*/g, '★')}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-xs font-bold text-cyan-300">
                    {expansionLabel}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-bold text-gray-200">
                    {(t as any).colorNames?.[selectedCard.color] || selectedCard.color}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-bold text-gray-200">
                    {(t as any).typeNames?.[selectedCard.id.includes('_SLR') ? 'Leader Rare' : selectedCard.type] ||
                      (selectedCard.id.includes('_SLR') ? 'Leader Rare' : selectedCard.type)}
                  </span>
                </div>
              </div>

              {/* Cardmarket EUR Section (always visible in right panel on desktop) */}
              <div className="hidden lg:block">{cardmarketSection}</div>

              {/* Combat & Energy Stats */}
              {(activePower || selectedCard.energy || selectedCard.comboEnergy || selectedCard.comboPower) && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-white/[0.04] p-3.5 rounded-2xl border border-white/10">
                  {activePower && (
                    <div>
                      <p className="text-[10px] text-gray-400 uppercase font-black tracking-wider mb-0.5">Power</p>
                      <p className="font-black text-white text-sm">{activePower}</p>
                    </div>
                  )}
                  {selectedCard.energy && (
                    <div>
                      <p className="text-[10px] text-gray-400 uppercase font-black tracking-wider mb-0.5">Energy</p>
                      {renderEnergyCost(selectedCard.energy)}
                    </div>
                  )}
                  {selectedCard.comboEnergy && (
                    <div>
                      <p className="text-[10px] text-gray-400 uppercase font-black tracking-wider mb-0.5">C. Energy</p>
                      <p className="font-black text-white text-sm">{selectedCard.comboEnergy}</p>
                    </div>
                  )}
                  {selectedCard.comboPower && (
                    <div>
                      <p className="text-[10px] text-gray-400 uppercase font-black tracking-wider mb-0.5">C. Power</p>
                      <p className="font-black text-white text-sm">{selectedCard.comboPower}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Character / Trait / Era */}
              {(activeCharacter || activeTrait || activeEra) && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white/[0.03] p-3.5 rounded-2xl border border-white/10">
                  {activeCharacter && (
                    <div>
                      <p className="text-[10px] text-gray-400 uppercase font-black tracking-wider mb-0.5">Character</p>
                      <p className="font-bold text-white text-xs sm:text-sm break-words">{activeCharacter}</p>
                    </div>
                  )}
                  {activeTrait && (
                    <div>
                      <p className="text-[10px] text-gray-400 uppercase font-black tracking-wider mb-0.5">Trait</p>
                      <p className="font-bold text-white text-xs sm:text-sm break-words">{activeTrait}</p>
                    </div>
                  )}
                  {activeEra && (
                    <div>
                      <p className="text-[10px] text-gray-400 uppercase font-black tracking-wider mb-0.5">Era</p>
                      <p className="font-bold text-white text-xs sm:text-sm break-words">{activeEra}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Skill Text */}
              {activeSkill && (
                <div className="p-4 sm:p-5 bg-white/[0.04] rounded-2xl border border-white/10">
                  <p className="text-[10px] text-orange-400 uppercase font-black tracking-widest mb-2 leading-none">
                    Skill
                  </p>
                  <div className="text-xs sm:text-[13px] text-gray-200 font-medium leading-relaxed space-y-2.5">
                    {activeSkill.split('|').map((line, i) => (
                      <p key={i} className="flex flex-wrap items-center gap-y-1">
                        {renderSkillText(line.trim())}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* Description */}
              {selectedCard.description && (
                <div className="p-4 bg-white/[0.04] rounded-2xl border border-white/10">
                  <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest mb-1.5 leading-none">
                    {lang === 'es' ? 'Descripción' : 'Description'}
                  </p>
                  <p className="text-xs sm:text-sm text-gray-300 font-medium leading-relaxed italic">
                    "{selectedCard.description}"
                  </p>
                </div>
              )}

              {/* Special Deluxe Pack 2024 Shortcut */}
              {['P-593_PR', 'P-597_PR'].includes(selectedCard.id) && (
                <button
                  onClick={() => {
                    setSearchQuery('Deluxe Pack 2024 Vol.1');
                    setActiveTab('search');
                    setSelectedCard(null);
                    setShowDetails(false);
                    setFilters({
                      rarities: [],
                      colors: [],
                      expansion: 'Todos',
                      types: [],
                      legalStatus: [],
                      alternatives: DEFAULT_ALTERNATIVES,
                      traits: [],
                      characters: [],
                      eras: [],
                      owned: 'all',
                    });
                    window.scrollTo(0, 0);
                  }}
                  className="w-full p-3.5 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 rounded-2xl transition-all flex items-center justify-between group/deluxe shadow-lg cursor-pointer"
                >
                  <div className="text-left">
                    <p className="text-[9px] text-gray-400 uppercase font-black tracking-widest mb-1">Deluxe Pack 2024 Vol.1</p>
                    <p className="font-black text-xs text-orange-400 uppercase italic">
                      {lang === 'es' ? 'Ver pack completo' : 'View full pack'}
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-orange-500/10 text-orange-500 group-hover/deluxe:bg-orange-500/20 transition-all">
                    <Package size={18} />
                  </div>
                </button>
              )}

              {/* Legal Status & Official Errata / Banlist Links */}
              {selectedCard.legalStatus && (
                <div
                  className={`p-4 rounded-2xl border ${
                    selectedCard.legalStatus === 'Banned'
                      ? 'bg-red-500/10 border-red-500/25'
                      : selectedCard.legalStatus === 'Banned (BO1)'
                      ? 'bg-orange-500/10 border-orange-500/25'
                      : selectedCard.legalStatus === 'Limited'
                      ? 'bg-blue-500/10 border-blue-500/25'
                      : 'bg-yellow-400/10 border-yellow-400/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <Shield
                          size={13}
                          className={
                            selectedCard.legalStatus === 'Banned'
                              ? 'text-red-500'
                              : selectedCard.legalStatus === 'Banned (BO1)'
                              ? 'text-orange-500'
                              : selectedCard.legalStatus === 'Limited'
                              ? 'text-blue-500'
                              : 'text-yellow-400'
                          }
                        />
                        <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest leading-none">
                          {t.legalStatusLabel}
                        </p>
                      </div>
                      <p
                        className={`font-black text-sm ${
                          selectedCard.legalStatus === 'Banned'
                            ? 'text-red-400'
                            : selectedCard.legalStatus === 'Banned (BO1)'
                            ? 'text-orange-400'
                            : selectedCard.legalStatus === 'Limited'
                            ? 'text-blue-400'
                            : 'text-yellow-300'
                        }`}
                      >
                        {selectedCard.legalStatus === 'Banned'
                          ? t.banned
                          : selectedCard.legalStatus === 'Banned (BO1)'
                          ? t.bannedBO1
                          : selectedCard.legalStatus === 'Limited'
                          ? gameType === 'fusion'
                            ? lang === 'es'
                              ? 'Restringida'
                              : 'Restricted'
                            : t.limited
                          : t.errata}
                        {selectedCard.legalDate && (
                          <span className="ml-1.5 text-gray-400 font-bold text-xs">({selectedCard.legalDate})</span>
                        )}
                      </p>
                    </div>

                    {selectedCard.legalStatus === 'Errata' ? (
                      <a
                        href="https://www.dbs-cardgame.com/asia/rule/errata-cards.php"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-yellow-400/20 hover:bg-yellow-400/30 border border-yellow-400/30 rounded-xl text-[10px] font-black text-yellow-400 uppercase"
                      >
                        <span>{t.viewOfficialErrata}</span>
                        <ExternalLink size={13} />
                      </a>
                    ) : (
                      (selectedCard.legalStatus === 'Banned' ||
                        selectedCard.legalStatus === 'Limited' ||
                        selectedCard.legalStatus === 'Banned (BO1)') && (
                        <a
                          href="https://www.dbs-cardgame.com/europe-en/rule/banned-limited-cards.php"
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex items-center gap-1.5 px-3 py-2 border rounded-xl text-[10px] font-black uppercase ${
                            selectedCard.legalStatus === 'Banned'
                              ? 'bg-red-500/20 border-red-500/30 text-red-400 hover:bg-red-500/30'
                              : selectedCard.legalStatus === 'Banned (BO1)'
                              ? 'bg-orange-500/20 border-orange-500/30 text-orange-400 hover:bg-orange-500/30'
                              : 'bg-blue-500/20 border-blue-500/30 text-blue-400 hover:bg-blue-500/30'
                          }`}
                        >
                          <span>{t.viewOfficialBannedList}</span>
                          <ExternalLink size={13} />
                        </a>
                      )
                    )}
                  </div>
                </div>
              )}

              {/* Wants Lists (shown inside right panel on desktop; mobile displays it right below Cardmarket) */}
              {currentWantsLists.length > 0 && (
                <div className="hidden lg:block bg-white/[0.04] rounded-2xl p-4 border border-white/10 w-full text-left space-y-2.5">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                    <ListTodo size={13} className="text-orange-500" />
                    <span>{lang === 'es' ? 'MIS LISTAS DE WANTS' : 'MY WANTS LISTS'}</span>
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto custom-scrollbar">
                    {currentWantsLists.map((list) => {
                      const hasCard = list.cardIds.includes(selectedCard.id);
                      const wantedQty = getCardWantedQty(list, selectedCard.id);
                      return (
                        <div
                          key={list.id}
                          className={`w-full p-2.5 rounded-xl text-xs flex items-center justify-between gap-2 transition-all border ${
                            hasCard
                              ? 'bg-orange-500/10 border-orange-500/25 text-orange-300 font-bold'
                              : 'bg-black/30 border-white/5 hover:border-white/15 text-gray-300'
                          }`}
                        >
                          <button
                            onClick={() => handleToggleCardInWantsList(list.id, selectedCard.id)}
                            className="truncate text-left flex-1 hover:text-white transition-all font-bold cursor-pointer"
                          >
                            {list.name}
                          </button>
                          <div className="flex items-center gap-1.5 shrink-0 font-black">
                            {hasCard && (
                              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-black/50 border border-white/10">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleUpdateCardWantedQty(list.id, selectedCard.id, wantedQty - 1);
                                  }}
                                  className="text-gray-400 hover:text-white px-0.5 text-[10px] cursor-pointer"
                                >
                                  -
                                </button>
                                <span className="text-white text-[10px] min-w-[10px] text-center">{wantedQty}</span>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleUpdateCardWantedQty(list.id, selectedCard.id, wantedQty + 1);
                                  }}
                                  className="text-gray-400 hover:text-white px-0.5 text-[10px] cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            )}
                            <button
                              onClick={() => handleToggleCardInWantsList(list.id, selectedCard.id)}
                              className="text-[9px] font-black tracking-wider uppercase cursor-pointer"
                            >
                              {hasCard ? '✓' : lang === 'es' ? '+ AÑADIR' : '+ ADD'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );

          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[60] overflow-y-auto"
            >
              <div className="min-h-screen flex items-center justify-center p-3 sm:p-6 lg:px-20 pb-24 lg:pb-10 relative">
                {/* Top Controls - Fixed to Viewport */}
                <div className="fixed top-3 left-3 right-3 sm:top-5 sm:left-5 sm:right-5 flex items-center justify-between z-[120] pointer-events-none">
                  {/* Top Left: Mobile Info/Card Toggle (hidden on desktop where split layout shows both!) */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowDetails(!showDetails);
                    }}
                    className={`lg:hidden pointer-events-auto h-9 sm:h-10 px-3 flex items-center justify-center gap-1.5 rounded-xl backdrop-blur-xl transition-all border text-xs font-black uppercase ${
                      showDetails
                        ? 'bg-orange-500 text-white border-orange-400 shadow-lg'
                        : 'bg-white/10 hover:bg-white/20 text-gray-200 border-white/15'
                    }`}
                  >
                    <Info size={16} />
                    <span>{showDetails ? (lang === 'es' ? 'Ver Carta' : 'Card') : 'Info'}</span>
                  </button>

                  {/* Spacer on desktop */}
                  <div className="hidden lg:block" />

                  {/* Center: Legal Status Badge (mobile full-card view) */}
                  {!showDetails && selectedCard.legalStatus && (
                    <div
                      className={`lg:hidden pointer-events-auto px-3 py-1.5 rounded-xl font-black text-[9px] uppercase tracking-[0.2em] backdrop-blur-xl border border-white/20 shadow-2xl flex items-center gap-1.5 ${
                        selectedCard.legalStatus === 'Banned'
                          ? 'bg-red-500/80 text-white'
                          : selectedCard.legalStatus === 'Banned (BO1)'
                          ? 'bg-orange-600/80 text-white'
                          : selectedCard.legalStatus === 'Limited'
                          ? 'bg-blue-500/80 text-white'
                          : 'bg-yellow-400/90 text-black'
                      }`}
                    >
                      <Shield size={12} className={selectedCard.legalStatus === 'Errata' ? 'text-black' : 'text-white'} />
                      <span>
                        {selectedCard.legalStatus === 'Banned'
                          ? t.banned
                          : selectedCard.legalStatus === 'Banned (BO1)'
                          ? t.bannedBO1
                          : selectedCard.legalStatus === 'Limited'
                          ? gameType === 'fusion'
                            ? lang === 'es'
                              ? 'Restringida'
                              : 'Restricted'
                            : t.limited
                          : t.errata}
                      </span>
                    </div>
                  )}

                  {/* Top Right: Flip (mobile) & Close */}
                  <div className="flex gap-2 pointer-events-auto">
                    {selectedCard.type === 'Leader' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsFlipped(!isFlipped);
                        }}
                        className="lg:hidden w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center bg-white/10 hover:bg-orange-500/40 text-white rounded-xl backdrop-blur-xl transition-all border border-white/10"
                      >
                        <RefreshCw
                          size={18}
                          className={
                            isFlipped
                              ? 'rotate-180 transition-transform duration-500'
                              : 'transition-transform duration-500'
                          }
                        />
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        closeModal();
                      }}
                      className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center bg-white/10 hover:bg-red-500/40 text-white rounded-xl backdrop-blur-xl transition-all border border-white/15 cursor-pointer"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>

                {/* Prev / Next Navigation Arrows — clean outer margins */}
                <div className="flex fixed inset-x-0 top-1/2 -translate-y-1/2 px-2 sm:px-4 lg:px-5 justify-between pointer-events-none z-[110]">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePrevCard();
                    }}
                    className="p-2.5 sm:p-3.5 bg-white/10 rounded-full hover:bg-orange-500 hover:text-white transition-all text-gray-300 pointer-events-auto shadow-2xl backdrop-blur-md border border-white/10 cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleNextCard();
                    }}
                    className="p-2.5 sm:p-3.5 bg-white/10 rounded-full hover:bg-orange-500 hover:text-white transition-all text-gray-300 pointer-events-auto shadow-2xl backdrop-blur-md border border-white/10 cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
                  </button>
                </div>

                {/* Main Responsive Modal Container */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-2xl lg:max-w-6xl mx-auto relative pt-12 sm:pt-14 lg:pt-8"
                >
                  <motion.div
                    key={selectedCard.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    drag={isDesktop ? false : 'x'}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.2}
                    onDragEnd={(_, { offset, velocity }) => {
                      if (isDesktop) return;
                      if (offset.x < -100 || velocity.x < -500) handleNextCard();
                      else if (offset.x > 100 || velocity.x > 500) handlePrevCard();
                    }}
                    className="w-full lg:bg-[#121216]/90 lg:border lg:border-white/10 lg:rounded-3xl lg:p-7 xl:p-8 lg:shadow-[0_25px_80px_rgba(0,0,0,0.75)] lg:backdrop-blur-2xl"
                  >
                    {/* 2-Column Split on Desktop (lg:), Single Focused Column on Mobile */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
                      {/* LEFT COLUMN: Large Card Artwork + Quantity + Variations + Set Origin */}
                      <div
                        className={`lg:col-span-5 flex flex-col items-center gap-4 lg:sticky lg:top-6 ${
                          showDetails ? 'hidden lg:flex' : 'flex'
                        }`}
                      >
                        {/* Mobile compact pill */}
                        <div className="lg:hidden bg-black/80 px-4 py-1.5 rounded-full border border-white/20 backdrop-blur-md shadow-xl">
                          <span className="text-xs sm:text-sm font-black tracking-widest text-white/90 uppercase">
                            {selectedCard.cardNumber} <span className="text-orange-500 mx-1.5">•</span>{' '}
                            {(targetCard.rarity || '').replace(/\*/g, '★')}
                          </span>
                        </div>

                        {/* Large Card Showcase */}
                        <div
                          className={`w-full mx-auto ${
                            isHoriz
                              ? 'max-w-[460px] lg:max-w-full'
                              : 'max-w-[265px] sm:max-w-[310px] lg:max-w-[350px]'
                          }`}
                        >
                          <ModalCard
                            selectedCard={targetCard}
                            isFlipped={isFlipped}
                            setIsFlipped={setIsFlipped}
                          />
                        </div>

                        {selectedCard.type === 'Sealed' && (
                          <button
                            onClick={handleOpenSealedSet}
                            className="w-full max-w-[320px] flex items-center justify-center gap-2 bg-gradient-to-r from-orange-500 to-orange-600 font-black text-white px-4 py-3 rounded-2xl shadow-xl hover:scale-[1.02] transition-transform text-xs uppercase tracking-widest border border-white/20 cursor-pointer"
                          >
                            <Library size={16} />
                            {lang === 'es' ? 'Ver Cartas del Set' : 'View Cards from Set'}
                          </button>
                        )}

                        {/* Collection Controls (Variations + Quantity + Source) */}
                        <div className="flex flex-col gap-3 w-full max-w-[320px] lg:max-w-[350px] mx-auto">
                          {CARD_VARIATIONS[selectedCard.id] && (
                            <div className="flex flex-col gap-1.5 w-full">
                              <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest text-center">
                                {lang === 'es' ? 'VERSIÓN EN COLECCIÓN' : 'VERSION IN COLLECTION'}
                              </span>
                              <div
                                className={`grid bg-white/5 p-1 rounded-2xl border border-white/10 ${
                                  CARD_VARIATIONS[selectedCard.id].length === 3 ? 'grid-cols-3' : 'grid-cols-2 gap-1'
                                }`}
                              >
                                {CARD_VARIATIONS[selectedCard.id].map((v) => {
                                  const isActive = selectedVariationId === v.id;
                                  const vQty = exactInventoryMap.get(v.id) || 0;
                                  return (
                                    <button
                                      key={v.id}
                                      onClick={() => setSelectedVariationId(v.id)}
                                      className={`py-2 px-3 rounded-xl font-bold text-xs transition-all uppercase tracking-tight flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                                        isActive
                                          ? 'bg-orange-500 text-white shadow-lg font-black'
                                          : 'text-gray-400 hover:text-white hover:bg-white/5'
                                      }`}
                                    >
                                      <span>{v.label[lang] || v.label.en}</span>
                                      <span className={`text-[9px] ${isActive ? 'text-white/80' : 'text-gray-500'}`}>
                                        ({vQty})
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Quantity Stepper */}
                          <div className="bg-white/[0.06] backdrop-blur-xl rounded-2xl flex items-center justify-between p-1.5 border border-white/10 w-full shadow-xl">
                            <button
                              onClick={() => handleUpdateQuantity(selectedVariationId || selectedCard.id, -1)}
                              className="w-11 h-11 flex items-center justify-center text-white/65 hover:text-white hover:bg-white/10 active:scale-95 rounded-xl transition-all cursor-pointer"
                            >
                              <Minus size={18} />
                            </button>
                            <div className="flex items-center gap-3">
                              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                {t.quantity}
                              </span>
                              <span className="text-2xl font-black text-white tabular-nums">{ownedQty}</span>
                            </div>
                            <button
                              onClick={() => handleUpdateQuantity(selectedVariationId || selectedCard.id, 1)}
                              className="w-11 h-11 flex items-center justify-center text-white/65 hover:text-white hover:bg-white/10 active:scale-95 rounded-xl transition-all cursor-pointer"
                            >
                              <Plus size={18} />
                            </button>
                          </div>

                          {/* Mobile Cardmarket Panel (shown below quantity on mobile; desktop shows it wide on right column) */}
                          <div className="lg:hidden">{cardmarketSection}</div>

                          {/* Mobile Wants Lists Panel */}
                          {currentWantsLists.length > 0 && (
                            <div className="lg:hidden bg-white/[0.04] rounded-2xl p-3.5 border border-white/10 w-full text-left space-y-2">
                              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-1.5">
                                <ListTodo size={12} className="text-orange-500" />
                                <span>{lang === 'es' ? 'MIS LISTAS DE WANTS' : 'MY WANTS LISTS'}</span>
                              </span>
                              <div className="flex flex-col gap-1.5 max-h-32 overflow-y-auto">
                                {currentWantsLists.map((list) => {
                                  const hasCard = list.cardIds.includes(selectedCard.id);
                                  const wantedQty = getCardWantedQty(list, selectedCard.id);
                                  return (
                                    <div
                                      key={list.id}
                                      className={`w-full p-2.5 rounded-xl text-xs flex items-center justify-between gap-2 transition-all border ${
                                        hasCard
                                          ? 'bg-orange-500/10 border-orange-500/25 text-orange-300 font-bold'
                                          : 'bg-black/30 border-white/5 text-gray-300'
                                      }`}
                                    >
                                      <button
                                        onClick={() => handleToggleCardInWantsList(list.id, selectedCard.id)}
                                        className="truncate text-left flex-1 font-bold"
                                      >
                                        {list.name}
                                      </button>
                                      <div className="flex items-center gap-1.5 shrink-0 font-black">
                                        {hasCard && (
                                          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-black/50 border border-white/10">
                                            <button
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleUpdateCardWantedQty(list.id, selectedCard.id, wantedQty - 1);
                                              }}
                                              className="text-gray-400 px-0.5 text-[10px]"
                                            >
                                              -
                                            </button>
                                            <span className="text-white text-[10px]">{wantedQty}</span>
                                            <button
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleUpdateCardWantedQty(list.id, selectedCard.id, wantedQty + 1);
                                              }}
                                              className="text-gray-400 px-0.5 text-[10px]"
                                            >
                                              +
                                            </button>
                                          </div>
                                        )}
                                        <button
                                          onClick={() => handleToggleCardInWantsList(list.id, selectedCard.id)}
                                          className="text-[9px] font-black uppercase"
                                        >
                                          {hasCard ? '✓' : lang === 'es' ? '+ AÑADIR' : '+ ADD'}
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Source Set Link */}
                          {displaySourceProduct && (
                            <button
                              onClick={handleOpenSourceProduct}
                              className={`w-full bg-black/45 p-3 px-4 rounded-2xl border transition-all group/set flex items-center justify-between ${
                                targetSourceSetId
                                  ? 'hover:bg-orange-500/10 border-orange-500/30 cursor-pointer'
                                  : 'border-white/5 cursor-default opacity-80'
                              }`}
                            >
                              <div className="text-left min-w-0">
                                <p className="text-[9px] text-gray-500 uppercase font-black tracking-[0.2em] mb-0.5 leading-none">
                                  {isSpecialSource ? 'INFO ORIGEN' : 'SET COLECCIÓN'}
                                </p>
                                <p
                                  className={`font-black text-xs uppercase italic tracking-tight truncate ${
                                    targetSourceSetId
                                      ? 'text-orange-400 group-hover/set:text-orange-300'
                                      : 'text-white/80'
                                  }`}
                                >
                                  {displaySourceProduct}
                                </p>
                              </div>
                              {targetSourceSetId && (
                                <div className="p-1.5 rounded-lg bg-orange-500/10 text-orange-400 group-hover/set:bg-orange-500/20 border border-orange-500/20 shrink-0">
                                  <ChevronRight size={14} />
                                </div>
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* RIGHT COLUMN: Full Readable Details + Cardmarket + Skill + Wants */}
                      <div
                        className={`lg:col-span-7 w-full ${
                          showDetails
                            ? 'block bg-[#121216]/95 border border-white/10 rounded-3xl p-4 sm:p-6 lg:bg-transparent lg:border-0 lg:p-0'
                            : 'hidden lg:block'
                        }`}
                      >
                        {/* On mobile when viewing Info, show a compact card header + quantity bar */}
                        {showDetails && (
                          <div className="lg:hidden flex items-center gap-3 pb-4 mb-4 border-b border-white/10">
                            <div className="w-16 shrink-0 rounded-lg overflow-hidden border border-white/15">
                              <img
                                src={getOptimizedCardImageUrl(targetCard.imageUrl, 180)}
                                onError={(e) => handleCardImageError(e, targetCard)}
                                alt={selectedCard.name}
                                className="w-full h-auto"
                              />
                            </div>
                            <div className="flex-1 flex items-center justify-between bg-white/5 rounded-xl p-1.5 border border-white/10">
                              <button
                                onClick={() => handleUpdateQuantity(selectedVariationId || selectedCard.id, -1)}
                                className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white rounded-lg"
                              >
                                <Minus size={16} />
                              </button>
                              <span className="text-lg font-black text-white tabular-nums">{ownedQty}</span>
                              <button
                                onClick={() => handleUpdateQuantity(selectedVariationId || selectedCard.id, 1)}
                                className="w-9 h-9 flex items-center justify-center text-white/70 hover:text-white rounded-lg"
                              >
                                <Plus size={16} />
                              </button>
                            </div>
                          </div>
                        )}

                        {detailsContent}
                      </div>
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      <AnimatePresence>
        {isExpansionSheetOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsExpansionSheetOpen(false)}
              className="fixed inset-0 bg-black/50 lg:bg-black/25 backdrop-blur-sm lg:backdrop-blur-[1px] z-[70]"
            />
            <motion.div
              initial={isDesktop ? { x: "100%" } : { y: "100%" }}
              animate={isDesktop ? { x: 0 } : { y: 0 }}
              exit={isDesktop ? { x: "100%" } : { y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              className="fixed bottom-0 left-0 right-0 lg:top-0 lg:left-auto lg:w-[420px] xl:w-[440px] bg-[#1E1E1E] rounded-t-[32px] lg:rounded-none z-[80] px-4 py-6 sm:p-7 pb-10 shadow-2xl max-w-md mx-auto sm:max-w-2xl lg:max-w-none h-[80vh] lg:h-full overflow-y-auto border-t lg:border-t-0 lg:border-l border-white/10"
            >
              <div className="lg:hidden w-12 h-1.5 bg-white/10 rounded-full mx-auto mb-6 sticky top-0" />
              <div className="flex items-center justify-between mb-6 sticky top-0 bg-[#1E1E1E] z-10 py-1">
                <h3 className="text-xl font-black text-white uppercase italic">{t.collection}</h3>
                <button
                  onClick={() => setIsExpansionSheetOpen(false)}
                  className="p-2 bg-white/5 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
              
              <div className="space-y-6">
                <button 
                  onClick={() => {
                    setActiveFilters(prev => ({ ...prev, expansion: 'Todos', types: [], colors: [] }));
                    setIsExpansionSheetOpen(false);
                  }}
                  className={`w-full p-4 rounded-2xl border text-left transition-all flex items-center justify-between ${activeFilters.expansion === 'Todos' ? 'bg-orange-500/10 border-orange-500/30' : 'bg-white/5 border-white/5 hover:bg-white/10'}`}
                >
                  <div>
                    <p className={`font-black text-sm ${activeFilters.expansion === 'Todos' ? 'text-orange-500' : 'text-white'}`}>{t.allCollections}</p>
                    <p className="text-[10px] text-gray-500 font-bold uppercase mt-0.5">{t.seeAll}</p>
                  </div>
                  {activeFilters.expansion === 'Todos' && <div className="w-2 h-2 bg-orange-500 rounded-full" />}
                </button>

                {currentGroups.map((group) => (
                  <div key={group.category} className="space-y-2.5">
                    <div className="flex items-center justify-between px-1">
                      <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{group.category}</h4>
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      {group.items.map((set) => {
                        const hasSubs = !!(set.subItems && set.subItems.length > 0);
                        const isDirectSelected = activeFilters.expansion === set.id;
                        return (
                          <div key={set.id} className="space-y-1.5">
                            <button 
                              disabled={set.locked}
                              onClick={() => {
                                setActiveFilters(prev => ({ ...prev, expansion: set.id }));
                                setIsExpansionSheetOpen(false);
                              }}
                              className={`w-full p-3.5 rounded-2xl border text-left transition-all flex items-center justify-between ${set.locked ? 'opacity-50 cursor-not-allowed border-white/5 bg-white/5' : (isDirectSelected ? 'bg-orange-500/10 border-orange-500/30' : 'bg-white/5 border-white/5 hover:bg-white/10')}`}
                            >
                              <div className="text-left flex-1 mr-4">
                                <div className="flex items-center gap-2">
                                  <p className={`font-black text-sm text-left ${isDirectSelected ? 'text-orange-500' : 'text-white'}`}>{set.label}</p>
                                  {set.locked && (
                                    <span className="text-[8px] bg-black/40 text-gray-500 px-1.5 py-0.5 rounded-md font-black uppercase tracking-tighter border border-white/5">
                                      {lang === 'es' ? 'PRÓXIMAMENTE' : 'COMING SOON'}
                                    </span>
                                  )}
                                </div>
                              </div>
                              {isDirectSelected && <div className="w-2 h-2 bg-orange-500 rounded-full shrink-0" />}
                              {set.locked && <Lock size={14} className="text-gray-700 shrink-0" />}
                            </button>
                            {hasSubs && (
                              <div className="pl-3 space-y-1 border-l border-white/10 ml-3">
                                {set.subItems!.map((sub: any) => {
                                  const isSubSelected = activeFilters.expansion === sub.id;
                                  const hasNested = !!(sub.subItems && sub.subItems.length > 0);
                                  return (
                                    <div key={sub.id} className="space-y-1">
                                      <button
                                        disabled={sub.locked}
                                        onClick={() => {
                                          setActiveFilters(prev => ({ ...prev, expansion: sub.id }));
                                          setIsExpansionSheetOpen(false);
                                        }}
                                        className={`w-full px-3.5 py-2.5 rounded-xl border text-left transition-all flex items-center justify-between ${sub.locked ? 'opacity-50 cursor-not-allowed border-white/5 bg-white/[0.02]' : (isSubSelected ? 'bg-orange-500/10 border-orange-500/30' : 'bg-white/[0.03] border-white/5 hover:bg-white/10')}`}
                                      >
                                        <span className={`font-bold text-xs ${isSubSelected ? 'text-orange-400' : 'text-gray-300'}`}>{sub.label}</span>
                                        {isSubSelected && <div className="w-2 h-2 bg-orange-500 rounded-full shrink-0" />}
                                      </button>
                                      {hasNested && (
                                        <div className="pl-3 space-y-1 border-l border-white/5 ml-2">
                                          {sub.subItems.map((leaf: any) => {
                                            const isLeafSelected = activeFilters.expansion === leaf.id;
                                            return (
                                              <button
                                                key={leaf.id}
                                                disabled={leaf.locked}
                                                onClick={() => {
                                                  setActiveFilters(prev => ({ ...prev, expansion: leaf.id }));
                                                  setIsExpansionSheetOpen(false);
                                                }}
                                                className={`w-full px-3 py-2 rounded-xl border text-left transition-all flex items-center justify-between ${isLeafSelected ? 'bg-orange-500/10 border-orange-500/30 text-orange-400' : 'bg-black/20 border-white/5 text-gray-400 hover:text-white hover:bg-white/5'}`}
                                              >
                                                <span className="font-bold text-[11px]">{leaf.label}</span>
                                                {isLeafSelected && <div className="w-1.5 h-1.5 bg-orange-500 rounded-full shrink-0" />}
                                              </button>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isFilterSheetOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFilterSheetOpen(false)}
              className="fixed inset-0 bg-black/50 lg:bg-black/25 backdrop-blur-sm lg:backdrop-blur-[1px] z-[70]"
            />
            <motion.div
              initial={isDesktop ? { x: "100%" } : { y: "100%" }}
              animate={isDesktop ? { x: 0 } : { y: 0 }}
              exit={isDesktop ? { x: "100%" } : { y: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 260 }}
              className="fixed bottom-0 left-0 right-0 lg:top-0 lg:left-auto lg:w-[420px] xl:w-[440px] bg-[#1E1E1E] rounded-t-[32px] lg:rounded-none z-[80] px-4 py-6 sm:p-7 pb-8 shadow-2xl max-w-md mx-auto sm:max-w-2xl lg:max-w-none max-h-[85vh] lg:max-h-none lg:h-full flex flex-col border-t lg:border-t-0 lg:border-l border-white/10"
            >
              <div className="lg:hidden w-12 h-1.5 bg-white/10 rounded-full mx-auto mb-5 shrink-0" />
              <div className="flex justify-between items-center mb-5 shrink-0">
                <div className="flex items-center gap-2.5">
                  <h3 className="text-xl font-black text-white uppercase italic">{t.filters}</h3>
                  {activeFilterBadgeCount > 0 && (
                    <span className="text-[10px] font-black bg-orange-500/15 text-orange-400 border border-orange-500/30 px-2 py-0.5 rounded-full">
                      {activeFilterBadgeCount}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => {
                      setActiveFilters(createDefaultFilters(activeTab === 'search' ? 'Todos' : activeFilters.expansion));
                      setActiveAltMode('all');
                      setSortBy('index');
                    }}
                    className="text-[10px] font-black text-orange-500 uppercase tracking-widest bg-orange-500/10 px-3 py-1.5 rounded-full border border-orange-500/20 active:scale-95 transition-transform"
                  >
                    {lang === 'es' ? 'LIMPIAR TODO' : 'CLEAR ALL'}
                  </button>
                  <button
                    onClick={() => setIsFilterSheetOpen(false)}
                    className="p-2 bg-white/5 hover:bg-white/10 rounded-full text-gray-400 hover:text-white transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
              
              <div className="flex-1 overflow-y-auto pr-1 space-y-6 custom-scrollbar pb-4">
                {/* Ownership */}
                <div className="space-y-2.5">
                  <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest px-1">{t.ownedFilter}</p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'all', label: t.allCards },
                      { id: 'owned', label: t.onlyOwned },
                      { id: 'not-owned', label: t.onlyNotOwned },
                      { id: 'duplicates', label: lang === 'es' ? 'Sobrantes (Repetidas)' : 'Extras (Duplicates)' }
                    ].map(opt => (
                      <button 
                        key={opt.id}
                        onClick={() => setActiveFilters(prev => ({ ...prev, owned: opt.id as OwnedFilterMode }))}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${activeFilters.owned === opt.id ? 'bg-orange-500 text-white border-orange-500 shadow-sm' : 'bg-white/5 text-gray-400 border-white/5 hover:text-white hover:bg-white/10'}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Variants / Alt-Art mode */}
                <div className="space-y-2.5">
                  <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest px-1">
                    {lang === 'es' ? 'Variantes y Alt-Arts' : 'Variants & Alt-Arts'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'all', label: lang === 'es' ? 'Base + Alt-Arts' : 'Base + Alt-Arts' },
                      { id: 'base', label: lang === 'es' ? 'Solo Base' : 'Base Only' },
                      { id: 'only-alts', label: lang === 'es' ? 'Solo Alt-Arts' : 'Alt-Arts Only' }
                    ].map(opt => (
                      <button
                        key={opt.id}
                        onClick={() => setActiveAltMode(opt.id as AltFilterMode)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                          activeAltMode === opt.id
                            ? opt.id === 'only-alts'
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                              : 'bg-orange-500 text-white border-orange-500'
                            : 'bg-white/5 text-gray-400 border-white/5 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        {opt.id === 'only-alts' && <Sparkles size={12} />}
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Colors - tactile chips with real color dots */}
                {availableOptions.colors.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex justify-between items-center px-1">
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{t.color}</p>
                      {activeFilters.colors.length > 0 && (
                        <button 
                          onClick={() => setActiveFilters(prev => ({ ...prev, colors: [] }))}
                          className="text-[10px] font-black text-orange-500 uppercase hover:underline"
                        >
                          {lang === 'es' ? 'LIMPIAR' : 'CLEAR'}
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {availableOptions.colors.map(c => {
                        const isSelected = activeFilters.colors.includes(c);
                        const style = COLOR_DOT_STYLES[c] || { dot: 'bg-gray-400', ring: 'border-orange-500 bg-orange-500/15 text-white' };
                        return (
                          <button
                            key={c}
                            onClick={() => {
                              setActiveFilters(prev => ({
                                ...prev,
                                colors: isSelected ? prev.colors.filter(x => x !== c) : [...prev.colors, c]
                              }));
                            }}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-2 ${
                              isSelected
                                ? style.ring
                                : 'bg-white/5 text-gray-400 border-white/5 hover:text-white hover:bg-white/10'
                            }`}
                          >
                            <span className={`w-2.5 h-2.5 rounded-full ${style.dot}`} />
                            <span>{(t as any).colorNames?.[c] || c}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Rarities - tactile chips (no 'Todos' bug) */}
                {availableOptions.rarities.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex justify-between items-center px-1">
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{t.raritiesFound.split(' ')[0]}</p>
                      {activeFilters.rarities.length > 0 && (
                        <button 
                          onClick={() => setActiveFilters(prev => ({ ...prev, rarities: [] }))}
                          className="text-[10px] font-black text-orange-500 uppercase hover:underline"
                        >
                          {lang === 'es' ? 'LIMPIAR' : 'CLEAR'}
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {availableOptions.rarities.map(r => {
                        const isSelected = activeFilters.rarities.includes(r);
                        const label = (r || '').replace(/\*/g, '★');
                        return (
                          <button
                            key={r}
                            onClick={() => {
                              setActiveFilters(prev => ({
                                ...prev,
                                rarities: isSelected ? prev.rarities.filter(x => x !== r) : [...prev.rarities, r]
                              }));
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-black border transition-all ${
                              isSelected
                                ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                                : 'bg-white/5 text-gray-300 border-white/5 hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Types - tactile chips */}
                {availableOptions.types.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex justify-between items-center px-1">
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{t.distributionByType.split(' ').pop()}</p>
                      {activeFilters.types.length > 0 && (
                        <button 
                          onClick={() => setActiveFilters(prev => ({ ...prev, types: [] }))}
                          className="text-[10px] font-black text-orange-500 uppercase hover:underline"
                        >
                          {lang === 'es' ? 'LIMPIAR' : 'CLEAR'}
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {availableOptions.types.map(typeVal => {
                        const isSelected = activeFilters.types.includes(typeVal);
                        return (
                          <button
                            key={typeVal}
                            onClick={() => {
                              setActiveFilters(prev => ({
                                ...prev,
                                types: isSelected ? prev.types.filter(x => x !== typeVal) : [...prev.types, typeVal]
                              }));
                            }}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                              isSelected
                                ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                                : 'bg-white/5 text-gray-400 border-white/5 hover:text-white hover:bg-white/10'
                            }`}
                          >
                            {(t as any).typeNames?.[typeVal] || typeVal}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Characters - MultiSelect for large lists */}
                {availableOptions.characters?.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex justify-between items-center px-1">
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{lang === 'es' ? 'Personaje' : 'Character'}</p>
                      {activeFilters.characters.length > 0 && (
                        <button 
                          onClick={() => setActiveFilters(prev => ({ ...prev, characters: [] }))}
                          className="text-[10px] font-black text-orange-500 uppercase hover:underline"
                        >
                          {lang === 'es' ? 'LIMPIAR' : 'CLEAR'}
                        </button>
                      )}
                    </div>
                    <MultiSelect
                      options={availableOptions.characters.map(c => ({ value: c, label: c }))}
                      values={activeFilters.characters}
                      onChange={(newCharacters) => setActiveFilters(prev => ({ ...prev, characters: newCharacters }))}
                      placeholder={lang === 'es' ? 'Seleccionar personaje...' : 'Select character...'}
                      searchPlaceholder={lang === 'es' ? 'Buscar personaje...' : 'Search character...'}
                    />
                  </div>
                )}

                {/* Special Traits - MultiSelect for large lists */}
                {availableOptions.traits?.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex justify-between items-center px-1">
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{lang === 'es' ? 'Rasgo especial' : 'Special Trait'}</p>
                      {activeFilters.traits.length > 0 && (
                        <button 
                          onClick={() => setActiveFilters(prev => ({ ...prev, traits: [] }))}
                          className="text-[10px] font-black text-orange-500 uppercase hover:underline"
                        >
                          {lang === 'es' ? 'LIMPIAR' : 'CLEAR'}
                        </button>
                      )}
                    </div>
                    <MultiSelect
                      options={availableOptions.traits.map(tOption => ({ value: tOption, label: tOption }))}
                      values={activeFilters.traits}
                      onChange={(newTraits) => setActiveFilters(prev => ({ ...prev, traits: newTraits }))}
                      placeholder={lang === 'es' ? 'Seleccionar rasgo...' : 'Select trait...'}
                      searchPlaceholder={lang === 'es' ? 'Buscar rasgo...' : 'Search trait...'}
                    />
                  </div>
                )}

                {/* Eras - MultiSelect */}
                {availableOptions.eras?.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex justify-between items-center px-1">
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Era</p>
                      {activeFilters.eras.length > 0 && (
                        <button 
                          onClick={() => setActiveFilters(prev => ({ ...prev, eras: [] }))}
                          className="text-[10px] font-black text-orange-500 uppercase hover:underline"
                        >
                          {lang === 'es' ? 'LIMPIAR' : 'CLEAR'}
                        </button>
                      )}
                    </div>
                    <MultiSelect
                      options={availableOptions.eras.map(e => ({ value: e, label: e }))}
                      values={activeFilters.eras}
                      onChange={(newEras) => setActiveFilters(prev => ({ ...prev, eras: newEras }))}
                      placeholder={lang === 'es' ? 'Seleccionar era...' : 'Select era...'}
                      searchPlaceholder={lang === 'es' ? 'Buscar era...' : 'Search era...'}
                    />
                  </div>
                )}

                {/* Event / Pack sources */}
                <div className="space-y-2.5">
                  <div className="flex justify-between items-center px-1">
                    <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{t.alternatives}</p>
                    {activeFilters.alternatives.length < DEFAULT_ALTERNATIVES.length && (
                      <button 
                        onClick={() => setActiveFilters(prev => ({ ...prev, alternatives: DEFAULT_ALTERNATIVES }))}
                        className="text-[10px] font-black text-orange-500 uppercase hover:underline"
                      >
                        {lang === 'es' ? 'TODAS' : 'ALL'}
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(gameType === 'fusion' ? [
                      { id: 'tournament', label: 'Tournament Packs' },
                      { id: 'championship', label: 'Championship' },
                      { id: 'ultimate-battle', label: 'Ultimate Battle' },
                      { id: 'serial', label: 'Serial Cards' },
                      { id: 'event', label: 'Event Packs' },
                    ] : [
                      { id: 'event', label: 'Event Packs' },
                      { id: 'tournament', label: 'Tournament Packs' },
                      { id: 'judge', label: 'Judge Packs' },
                      { id: 'giant', label: 'Giant Size' }
                    ]).map(alt => {
                      const isSelected = activeFilters.alternatives.includes(alt.id);
                      return (
                        <button 
                          key={alt.id}
                          onClick={() => {
                            const newAlts = isSelected 
                              ? activeFilters.alternatives.filter(x => x !== alt.id)
                              : [...activeFilters.alternatives, alt.id];
                            setActiveFilters(prev => ({ ...prev, alternatives: newAlts }));
                          }}
                          className={`px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-all ${isSelected ? 'bg-orange-500 text-white border-orange-500' : 'bg-white/5 text-gray-400 border-white/5'}`}
                        >
                          {alt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Legal Status */}
                <div className="space-y-2.5">
                  <div className="flex justify-between items-center px-1">
                    <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{t.legalStatusLabel}</p>
                    {activeFilters.legalStatus.length > 0 && (
                      <button 
                        onClick={() => setActiveFilters(prev => ({ ...prev, legalStatus: [] }))}
                        className="text-[10px] font-black text-orange-500 uppercase hover:underline"
                      >
                        {lang === 'es' ? 'LIMPIAR' : 'CLEAR'}
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'banned', label: t.banned, color: 'bg-red-500' },
                      { id: 'banned (bo1)', label: t.bannedBO1, color: 'bg-orange-600' },
                      { id: 'limited', label: gameType === 'fusion' ? (lang === 'es' ? 'Restringida' : 'Restricted') : t.limited, color: 'bg-blue-500' },
                      { id: 'errata', label: t.errata, color: 'bg-yellow-400' }
                    ].filter(st => gameType !== 'fusion' ? true : (st.id === 'banned' || st.id === 'limited')).map(st => {
                      const isSelected = activeFilters.legalStatus.includes(st.id);
                      return (
                        <button 
                          key={st.id}
                          onClick={() => {
                            const newStatus = isSelected 
                              ? activeFilters.legalStatus.filter(x => x !== st.id)
                              : [...activeFilters.legalStatus, st.id];
                            setActiveFilters(prev => ({ ...prev, legalStatus: newStatus }));
                          }}
                          className={`px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-all flex items-center gap-2 ${isSelected ? 'bg-orange-500 text-white border-orange-500' : 'bg-white/5 text-gray-400 border-white/5'}`}
                        >
                          <div className={`w-2 h-2 rounded-full ${st.color}`} />
                          {st.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sort By - expanded */}
                <div className="space-y-2.5">
                  <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest px-1">{t.sortBy}</p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: 'index', label: t.collectionNumber },
                      { id: 'rarity', label: lang === 'es' ? 'Rareza (Mayor a menor)' : 'Rarity (High to Low)' },
                      { id: 'missing-first', label: lang === 'es' ? 'Faltantes primero' : 'Missing first' },
                      { id: 'quantity', label: lang === 'es' ? 'Más repetidas' : 'Most owned' },
                      { id: 'name', label: t.nameAZ }
                    ].map(s => (
                      <button 
                        key={s.id}
                        onClick={() => setSortBy(s.id as SortByMode)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${sortBy === s.id ? 'bg-orange-500 text-white border-orange-500' : 'bg-white/5 text-gray-400 border-white/5 hover:text-white hover:bg-white/10'}`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Grid Density */}
                <div className="space-y-2.5">
                  <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest px-1">
                    {lang === 'es' ? 'Tamaño de cuadrícula' : 'Grid Size'}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {([
                      { id: 'large', label: lang === 'es' ? 'Grande' : 'Large' },
                      { id: 'normal', label: lang === 'es' ? 'Estándar' : 'Standard' },
                      { id: 'compact', label: lang === 'es' ? 'Compacto' : 'Compact' }
                    ] as { id: GridDensity; label: string }[]).map(d => (
                      <button
                        key={d.id}
                        onClick={() => setGridDensity(d.id)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all ${gridDensity === d.id ? 'bg-orange-500 text-white border-orange-500' : 'bg-white/5 text-gray-400 border-white/5 hover:text-white hover:bg-white/10'}`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/5 shrink-0">
                <button 
                  onClick={() => setIsFilterSheetOpen(false)}
                  className="w-full py-4 bg-orange-500 hover:bg-orange-400 text-white font-black rounded-2xl shadow-lg db-glow-orange uppercase tracking-wider text-xs sm:text-sm transition-colors"
                >
                  {(() => {
                    const count = activeTab === 'search' ? globalSearchResults.length : filteredCards.length;
                    return lang === 'es'
                      ? `VER ${count} ${count === 1 ? 'CARTA' : 'CARTAS'}`
                      : `SHOW ${count} ${count === 1 ? 'CARD' : 'CARDS'}`;
                  })()}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Bulk Achievement Notification Summary (>5 unlocked) */}
      <AnimatePresence>
        {newAchievementsCount > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -40, scale: 0.96 }}
            className="fixed top-20 left-1/2 lg:left-[calc(50%+2.5rem)] xl:left-[calc(50%+7rem)] -translate-x-1/2 z-[120] w-[92%] max-w-md"
          >
            <div className="bg-gradient-to-r from-[#1E1A16] via-[#241B14] to-[#1A1A1D] p-4 rounded-2xl shadow-2xl flex items-center gap-3.5 border border-orange-500/45 backdrop-blur-xl">
              <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-400 rounded-2xl flex items-center justify-center shrink-0 shadow-lg shadow-orange-500/25">
                <Trophy size={24} className="text-white" />
              </div>
              <div className="flex-1 min-w-0 text-left">
                <p className="text-white font-black text-sm leading-tight uppercase italic flex items-center gap-1.5">
                  <span>{lang === 'es' ? '+5 logros desbloqueados' : '+5 achievements unlocked'}</span>
                  <Zap size={14} className="text-amber-400 fill-amber-400 shrink-0" />
                </p>
                <p className="text-gray-300 text-xs font-medium mt-0.5">
                  {lang === 'es'
                    ? `${newAchievementsCount} nuevas medallas listas en tu bóveda`
                    : `${newAchievementsCount} new medals ready in your vault`}
                </p>
                <button
                  onClick={() => {
                    setNewAchievementsCount(0);
                    setReturnOrigin(null);
                    setActiveTab('profile');
                    setProfileView('achievements');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-orange-500 hover:bg-orange-400 text-white text-[10px] font-black uppercase tracking-wider rounded-xl shadow-md transition-colors cursor-pointer"
                >
                  <span>{lang === 'es' ? 'Ir a Logros →' : 'Go to Achievements →'}</span>
                </button>
              </div>
              <button
                onClick={() => setNewAchievementsCount(0)}
                className="p-1.5 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-colors self-start cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Navbar activeTab={activeTab} handleTabChange={handleTabChange} lang={lang} gameType={gameType} />

      {/* Multi-Select Helper Pill when active with 0 selected */}
      <AnimatePresence>
        {isMultiSelectMode && selectedCardIds.size === 0 && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed bottom-24 lg:bottom-6 left-1/2 lg:left-[calc(50%+2.5rem)] xl:left-[calc(50%+7rem)] -translate-x-1/2 z-[90] w-[94%] max-w-md"
          >
            <div className="bg-[#1a1a1a]/95 backdrop-blur-xl border border-orange-500/30 px-4 py-3 rounded-2xl shadow-2xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckSquare size={18} className="text-orange-500 shrink-0" />
                <span className="text-xs font-bold text-gray-200 truncate">
                  {lang === 'es' ? 'Toca cartas para seleccionar' : 'Tap cards to select'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => {
                    const list = activeTab === 'search' ? globalSearchResults : filteredCards;
                    if (list.length > 0) {
                      setSelectedCardIds(new Set(list.map(c => c.id)));
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/30 text-orange-400 text-[10px] font-black uppercase tracking-wider transition-colors"
                >
                  {lang === 'es' ? 'Todas' : 'Select all'}
                </button>
                <button
                  onClick={() => {
                    setIsMultiSelectMode(false);
                    setSelectedCardIds(new Set());
                  }}
                  className="p-1.5 rounded-xl hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                  title={lang === 'es' ? 'Cancelar' : 'Cancel'}
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Multi-Select Action Bar */}
      <AnimatePresence>
        {isMultiSelectMode && selectedCardIds.size > 0 && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-24 lg:bottom-6 left-1/2 lg:left-[calc(50%+2.5rem)] xl:left-[calc(50%+7rem)] -translate-x-1/2 z-[90] w-[95%] max-w-lg"
          >
            <div className="bg-[#1a1a1a]/95 backdrop-blur-xl border border-orange-500/30 p-4 rounded-3xl shadow-2xl flex flex-col gap-4">
              <div className="flex items-center justify-between px-2">
                <div className="flex items-center gap-3">
                  <div className="bg-orange-500 p-2 rounded-xl">
                    <CheckCircle2 className="text-white w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-white font-black text-sm uppercase italic">
                      {selectedCardIds.size} {selectedCardIds.size === 1 ? (lang === 'es' ? 'Carta' : 'Card') : (lang === 'es' ? 'Cartas' : 'Cards')}
                    </p>
                    <p className="text-gray-500 text-[10px] font-bold uppercase">
                      {lang === 'es' ? 'Seleccionadas para actualizar' : 'Selected for update'}
                    </p>
                  </div>
                </div>
                
                <button 
                  onClick={() => {
                    setIsMultiSelectMode(false);
                    setSelectedCardIds(new Set());
                  }}
                  className="p-4 hover:bg-white/5 rounded-full text-gray-500 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {commonVariants.length > 1 && (
                <div className="flex items-center gap-2 px-2 overflow-x-auto custom-scrollbar no-scrollbar">
                  {commonVariants.map(variant => (
                    <button
                      key={variant.en}
                      onClick={() => setBulkVariantLabelEn(variant.en)}
                      className={`whitespace-nowrap px-3 py-1.5 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider transition-colors ${
                        bulkVariantLabelEn === variant.en 
                          ? 'bg-orange-500 text-white shadow-[0_0_10px_rgba(249,115,22,0.3)]' 
                          : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {lang === 'es' ? variant.es : variant.en}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2 sm:gap-3 w-full">
                {collectionGoal === 'player' && (
                  <div className="flex items-center bg-white/5 border border-white/10 rounded-2xl p-1 shrink-0 overflow-hidden">
                    <button 
                      onClick={() => setBulkQuantity(Math.max(1, bulkQuantity - 1))}
                      className="w-8 h-8 flex items-center justify-center text-white hover:bg-white/5 transition-colors"
                    >
                      <Minus size={14} />
                    </button>
                    <div className="w-8 text-center">
                      <span className="text-orange-500 font-black text-sm">{bulkQuantity}</span>
                    </div>
                    <button 
                      onClick={() => setBulkQuantity(Math.min(4, bulkQuantity + 1))}
                      className="w-8 h-8 flex items-center justify-center text-white hover:bg-white/5 transition-colors"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                )}
                
                <button 
                  onClick={() => handleBulkUpdate('add')}
                  className="flex-1 bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-500 hover:to-orange-400 text-white font-black py-4 rounded-2xl shadow-lg db-glow-orange flex items-center justify-center gap-2 transition-all duration-300 text-xs sm:text-xs md:text-sm uppercase tracking-wider"
                >
                  <Plus size={16} />
                  <span>{collectionGoal === 'player' ? (lang === 'es' ? 'ACTUALIZAR' : 'UPDATE') : (lang === 'es' ? 'MARCAR' : 'MARK')}</span>
                </button>

                <button 
                  onClick={() => handleBulkUpdate('delete')}
                  className="flex-1 bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 text-white font-black py-4 rounded-2xl shadow-lg flex items-center justify-center gap-2 transition-all duration-300 text-xs sm:text-xs md:text-sm uppercase tracking-wider"
                >
                  <Trash2 size={16} />
                  <span>{lang === 'es' ? 'DESMARCAR' : 'UNMARK'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Send Missing Cards to Wants Modal */}
      <AnimatePresence>
        {isSendMissingToWantsOpen && (() => {
          const currentWantsLists = wantsLists.filter(l => l.gameType === gameType || (!l.gameType && gameType === 'masters'));
          const setDisplayName = getExpansionName(filters.expansion);
          const defaultNewListName = `${lang === 'es' ? 'Faltantes' : 'Missing'} ${setDisplayName}`.slice(0, 75);
          const showToast = (msg: string) => {
            setSendToWantsFeedback(msg);
            window.setTimeout(() => {
              setSendToWantsFeedback(prev => (prev === msg ? null : prev));
            }, 3500);
          };

          return (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.65 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsSendMissingToWantsOpen(false)}
                className="fixed inset-0 bg-black z-[100] backdrop-blur-sm"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 12 }}
                className="fixed inset-x-4 top-1/2 -translate-y-1/2 bg-[#1E1E1E] rounded-3xl border border-white/10 shadow-2xl p-6 z-[110] max-w-md mx-auto space-y-4 max-h-[82vh] flex flex-col"
              >
                <div className="flex justify-between items-center pb-3 border-b border-white/5 shrink-0">
                  <div className="text-left">
                    <h3 className="text-base font-black text-white uppercase tracking-tight italic flex items-center gap-2">
                      <ListTodo className="text-orange-500" size={18} />
                      <span>{lang === 'es' ? 'Enviar faltantes a Wants' : 'Send Missing to Wants'}</span>
                    </h3>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      {lang === 'es'
                        ? `${missingVisibleCardIds.length} ${missingVisibleCardIds.length === 1 ? 'carta faltante' : 'cartas faltantes'} en la vista actual`
                        : `${missingVisibleCardIds.length} missing ${missingVisibleCardIds.length === 1 ? 'card' : 'cards'} in current view`}
                    </p>
                  </div>
                  <button
                    onClick={() => setIsSendMissingToWantsOpen(false)}
                    className="p-1.5 hover:bg-white/5 rounded-lg text-gray-500 hover:text-white transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>

                {missingVisibleCardIds.length > 50 && (
                  <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl px-3.5 py-2.5 text-[11px] text-orange-300 leading-relaxed shrink-0">
                    {lang === 'es'
                      ? 'Cada lista de Wants admite hasta 50 cartas. Se añadirán las primeras 50 faltantes (puedes filtrar por rareza o color antes para acotar).'
                      : 'Each Wants list holds up to 50 cards. The first 50 missing cards will be added (filter by rarity or color first to narrow it down).'}
                  </div>
                )}

                <div className="flex-1 overflow-y-auto space-y-2 custom-scrollbar pr-0.5">
                  {currentWantsLists.length > 0 ? (
                    currentWantsLists.map((list) => {
                      const isFull = list.cardIds.length >= 50;
                      return (
                        <button
                          key={list.id}
                          disabled={isFull}
                          onClick={async () => {
                            const res = await handleBulkAddCardsToWantsList(list.id, missingVisibleCardIds);
                            setIsSendMissingToWantsOpen(false);
                            if (res.added > 0) {
                              const capNote = res.skippedLimit > 0
                                ? (lang === 'es' ? ` (límite 50)` : ` (50 cap)`)
                                : '';
                              showToast(
                                lang === 'es'
                                  ? `+${res.added} ${res.added === 1 ? 'carta añadida' : 'cartas añadidas'} a "${list.name}"${capNote}`
                                  : `+${res.added} ${res.added === 1 ? 'card' : 'cards'} added to "${list.name}"${capNote}`
                              );
                            } else {
                              showToast(
                                lang === 'es'
                                  ? `Las cartas faltantes ya estaban en "${list.name}"`
                                  : `Missing cards were already in "${list.name}"`
                              );
                            }
                          }}
                          className="w-full p-3.5 rounded-2xl bg-white/5 hover:bg-orange-500/10 border border-white/5 hover:border-orange-500/30 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-between gap-3 text-left group"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-black text-white group-hover:text-orange-400 transition-colors truncate uppercase italic">
                              {list.name}
                            </p>
                            <p className="text-[10px] text-gray-500 font-bold mt-0.5">
                              {isFull
                                ? (lang === 'es' ? 'Lista llena (50/50)' : 'List full (50/50)')
                                : (lang === 'es' ? `${50 - list.cardIds.length} huecos libres` : `${50 - list.cardIds.length} slots free`)}
                            </p>
                          </div>
                          <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg bg-black/30 border border-white/10 text-gray-300 shrink-0">
                            {list.cardIds.length}/50
                          </span>
                        </button>
                      );
                    })
                  ) : (
                    <div className="text-center py-6 bg-black/20 rounded-2xl border border-white/5 px-4">
                      <p className="text-xs text-gray-400">
                        {lang === 'es'
                          ? 'Aún no tienes listas de Wants en este formato. Crea una al instante abajo.'
                          : 'You have no Wants lists in this format yet. Create one instantly below.'}
                      </p>
                    </div>
                  )}
                </div>

                {currentWantsLists.length < 10 && (
                  <div className="pt-3 border-t border-white/5 shrink-0">
                    <button
                      onClick={async () => {
                        const res = await handleCreateWantsListWithCards(defaultNewListName, missingVisibleCardIds);
                        setIsSendMissingToWantsOpen(false);
                        if (res) {
                          showToast(
                            lang === 'es'
                              ? `Lista "${defaultNewListName}" creada con ${res.added} cartas`
                              : `List "${defaultNewListName}" created with ${res.added} cards`
                          );
                        }
                      }}
                      className="w-full py-3.5 px-4 bg-orange-500 hover:bg-orange-400 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-orange-500/20 flex items-center justify-center gap-2 transition-all active:scale-95"
                    >
                      <Plus size={15} />
                      <span className="truncate">
                        {lang === 'es' ? `Crear "${defaultNewListName}"` : `Create "${defaultNewListName}"`}
                      </span>
                    </button>
                  </div>
                )}
              </motion.div>
            </>
          );
        })()}
      </AnimatePresence>

      {/* Send-to-Wants Confirmation Toast */}
      <AnimatePresence>
        {sendToWantsFeedback && (
          <motion.div
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            className="fixed bottom-24 lg:bottom-6 left-1/2 lg:left-[calc(50%+2.5rem)] xl:left-[calc(50%+7rem)] -translate-x-1/2 z-[120] w-[92%] max-w-md"
          >
            <div className="bg-[#1a1a1a]/95 backdrop-blur-xl border border-orange-500/40 px-4 py-3 rounded-2xl shadow-2xl flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 size={17} className="text-orange-400 shrink-0" />
                <span className="text-xs font-bold text-white truncate">{sendToWantsFeedback}</span>
              </div>
              <button
                onClick={() => {
                  setSendToWantsFeedback(null);
                  setWantsSubTab('wants');
                  handleTabChange('wants');
                }}
                className="text-[10px] font-black uppercase tracking-wider text-orange-400 hover:text-orange-300 bg-orange-500/15 px-2.5 py-1.5 rounded-xl border border-orange-500/30 shrink-0 transition-colors"
              >
                {lang === 'es' ? 'Ver Wants →' : 'View Wants →'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Achievement Unlock Notification */}
      <AnimatePresence>
        {unlockedAchievement && (
          <AchievementUnlockPopup 
            event={unlockedAchievement} 
            lang={lang} 
            onDone={handleAchievementDismiss} 
          />
        )}
      </AnimatePresence>

      {/* Feedback Modal */}
      <AnimatePresence>
        {isExportModalOpen && (
        <Suspense fallback={null}>
          <ExcelExportModal
            isOpen={isExportModalOpen}
            onClose={() => setIsExportModalOpen(false)}
            cards={cards}
            inventory={inventory}
            collectionGoal={collectionGoal}
            lang={lang}
            gameType={gameType}
            currentExpansion={filters.expansion}
          />
        </Suspense>
      )}

      {isFeedbackModalOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFeedbackModalOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-md bg-[#1E1E1E] rounded-3xl p-8 z-[110] border border-white/10 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-black text-white">{t.sendFeedback}</h3>
                <button onClick={() => setIsFeedbackModalOpen(false)} className="text-gray-500 hover:text-white">
                  <X size={24} />
                </button>
              </div>

              <p className="text-sm text-gray-400 mb-6 font-medium">
                ¿Has encontrado algún error? ¿Tienes sugerencias? Cuéntanos qué podemos mejorar para los testers.
              </p>

              <textarea
                value={feedbackMessage}
                onChange={(e) => setFeedbackMessage(e.target.value)}
                placeholder="Escribe aquí tu comentario..."
                className="w-full h-40 bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-sm focus:ring-2 focus:ring-orange-500 outline-none resize-none transition-shadow mb-6"
              />

              <button
                disabled={!feedbackMessage.trim() || isSendingFeedback}
                onClick={handleSendFeedback}
                className="w-full py-4 bg-orange-500 text-white font-black rounded-2xl flex items-center justify-center gap-2 shadow-lg db-glow-orange disabled:opacity-50 disabled:shadow-none transition-all"
              >
                {isSendingFeedback ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Send size={18} />
                    ENVIAR COMENTARIO
                  </>
                )}
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Delete Wants List Confirmation Modal */}
      <AnimatePresence>
        {deletingWantsList && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeletingWantsList(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-md z-[150]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-sm bg-[#181818] rounded-3xl p-6 sm:p-8 z-[160] border border-white/10 shadow-2xl overflow-hidden text-center"
            >
              <div className="mx-auto w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-5 text-red-500 animate-pulse">
                <AlertTriangle size={32} />
              </div>

              <h3 className="text-xl font-black text-white uppercase italic tracking-tight mb-2">
                {lang === 'es' ? '¿ELIMINAR LISTA?' : 'DELETE LIST?'}
              </h3>

              <p className="text-sm text-gray-400 mb-6 leading-relaxed">
                {lang === 'es' ? (
                  <>
                    ¿Estás seguro de que deseas eliminar permanentemente la lista{' '}
                    <span className="text-white font-bold block mt-1.5 px-3 py-1.5 bg-white/5 rounded-xl border border-white/5 truncate">
                      {deletingWantsList.name}
                    </span>{' '}
                    con todo su progreso registrado? Esta acción no se puede deshacer.
                  </>
                ) : (
                  <>
                    Are you sure you want to permanently delete the list{' '}
                    <span className="text-white font-bold block mt-1.5 px-3 py-1.5 bg-white/5 rounded-xl border border-white/5 truncate">
                      {deletingWantsList.name}
                    </span>{' '}
                    and all of its tracked progress? This action cannot be undone.
                  </>
                )}
              </p>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDeletingWantsList(null)}
                  className="w-full py-3.5 bg-white/5 hover:bg-white/10 text-gray-300 font-bold rounded-2xl border border-white/5 active:scale-[0.98] transition-all text-xs uppercase tracking-wider"
                >
                  {lang === 'es' ? 'CANCELAR' : 'CANCEL'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleDeleteWantsList(deletingWantsList.id);
                    setDeletingWantsList(null);
                  }}
                  className="w-full py-3.5 bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 text-white font-black rounded-2xl shadow-lg shadow-red-900/20 active:scale-[0.98] transition-all text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                >
                  <Trash2 size={15} />
                  {lang === 'es' ? 'ELIMINAR' : 'DELETE'}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Changelog Modal (Automatic on version change or Manual) */}
      <AnimatePresence>
        {(showChangelogOnEntry || isChangelogModalOpen) && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 backdrop-blur-md z-[200] flex items-center justify-center p-6 overflow-y-auto"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-[#1E1E1E] rounded-2xl border border-white/10 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh]"
            >
              <div className="p-8 pb-4 text-center border-b border-white/5 relative">
                <div className="w-16 h-16 bg-blue-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-blue-500/30">
                  <Library size={32} className="text-blue-500" />
                </div>
                <h2 className="text-2xl font-black text-white uppercase italic tracking-tight mb-2 font-sans">{t.changelogTitle}</h2>
                <p className="text-[10px] text-gray-500 font-black uppercase tracking-[0.2em] opacity-80">{t.changelogSubtitle}</p>
                
                {(!showChangelogOnEntry && isChangelogModalOpen) && (
                   <button 
                    onClick={() => setIsChangelogModalOpen(false)}
                    className="absolute top-6 right-6 p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors text-gray-500"
                   >
                     <X size={20} />
                   </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-10 custom-scrollbar">
                {changelogEntries.length === 0 ? (
                  <div className="flex justify-center py-8">
                    <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : changelogEntries.slice(0, showChangelogOnEntry ? 1 : 10).map((entry, idx, arr) => (
                  <div key={entry.version} className="relative pl-8">
                    {/* Timeline Line */}
                    {(idx !== arr.length - 1) && (
                      <div className="absolute left-0 top-2 bottom-[-40px] w-0.5 bg-white/5 ml-[7px]" />
                    )}
                    {/* Timeline Dot */}
                    <div className="absolute left-0 top-1 w-4 h-4 rounded-full bg-blue-500/20 border-4 border-[#1E1E1E] shadow-[0_0_0_2px_rgba(59,130,246,0.5)]" />
                    
                    <div className="mb-4">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-lg font-black text-white italic">v{entry.version}</span>
                        <span className="text-[8px] font-black text-gray-600 bg-white/5 px-1.5 py-0.5 rounded-sm uppercase tracking-widest">{entry.date}</span>
                      </div>
                    </div>

                    <ul className="space-y-4">
                      {entry.changes.map((change, cIdx) => (
                        <li key={cIdx} className="flex gap-3 text-sm leading-relaxed">
                          <div className="w-1 h-1 rounded-full bg-blue-500 mt-2 shrink-0" />
                          <span className="text-gray-400 font-medium">{change[lang]}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="p-8 border-t border-white/5">
                <button 
                  onClick={markChangelogAsSeen}
                  className="w-full py-5 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-3xl transition-all shadow-xl shadow-blue-600/20 active:scale-[0.98] uppercase italic"
                >
                  {showChangelogOnEntry ? (lang === 'es' ? 'ENTENDIDO' : 'GOT IT') : t.close}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Community Message Modal */}
      <AnimatePresence>
        {isCommunityModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/95 backdrop-blur-md z-[201] flex items-center justify-center p-4 md:p-6 overflow-y-auto"
            onClick={closeCommunityModal}
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-[#1E1E1E] rounded-3xl border border-white/10 shadow-2xl w-full max-w-lg flex flex-col relative my-auto max-h-[90vh]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 md:p-8 pb-4 text-center border-b border-white/5 sticky top-0 bg-[#1E1E1E] z-10">
                <div className="w-12 h-12 md:w-16 md:h-16 bg-blue-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4 md:mb-6 border border-blue-500/30">
                  <Star size={32} className="text-blue-500" />
                </div>
                <h2 className="text-xl md:text-2xl font-black text-white uppercase italic tracking-tight mb-2 font-sans leading-none">
                  {lang === 'es' ? 'AVISO A LA COMUNIDAD' : 'COMMUNITY NOTICE'}
                </h2>
                <p className="text-[9px] md:text-[10px] text-gray-500 font-black uppercase tracking-[0.2em] opacity-80">
                  {lang === 'es' ? 'AVANZANDO JUNTOS' : 'MOVING FORWARD TOGETHER'}
                </p>
                <button 
                  onClick={closeCommunityModal}
                  className="absolute top-4 right-4 p-2 text-gray-500 hover:text-white transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 md:p-8 overflow-y-auto custom-scrollbar">
                <p className="text-gray-300 text-sm leading-relaxed mb-6 md:mb-8 text-center md:text-left">
                  {lang === 'es' ? (
                    <>
                      Querido jugador/coleccionista hemos completado la integración de todas las cartas que están en la base de datos de la web oficial de Dragon Ball Super Card Game Masters.
                      <br /><br />
                      Somos conscientes que todavía hay muchas versiones de ellas que no están subidas o están incorrectamente listadas. Será una tarea más para ofrecerte el mejor tracker del mundo para tu colección.
                      <br /><br />
                      Si quieres participar con tus aportaciones, puedes hacerlo a través del <strong>feedback</strong> en el perfil o escribiendo directamente en <strong>tcgdragonball@gmail.com</strong>.
                      <br /><br />
                      ¡Muchas gracias y suerte descubriendo todos los logros ocultos!
                    </>
                  ) : (
                    <>
                      Dear player/collector, we have completed the integration of all cards in the official Dragon Ball Super Card Game Masters website database.
                      <br /><br />
                      We are aware that there are still many versions that are not uploaded or are incorrectly listed. It will be another task to offer you the best tracker in the world for your collection.
                      <br /><br />
                      If you want to participate with your contributions, you can do so through <strong>feedback</strong> in the profile or by writing directly to <strong>tcgdragonball@gmail.com</strong>.
                      <br /><br />
                      Thank you very much and good luck discovering all the hidden achievements!
                    </>
                  )}
                </p>

                <button 
                  onClick={closeCommunityModal}
                  className="w-full py-4 md:py-5 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-3xl transition-all shadow-xl shadow-blue-600/20 active:scale-[0.98] uppercase italic"
                >
                  {lang === 'es' ? '¡VAMOS ALLÁ!' : 'LET\'S GO!'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showGameSelector && (
          <GameSelectionModal 
            lang={lang}
            onSelect={handleGameSelect}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCareerBetaNotice && !showGameSelector && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 backdrop-blur-md z-[250] flex items-center justify-center p-6 text-center"
            onClick={() => {
              safeStorage.setItem('seenCareerBetaNotice', 'true');
              setShowCareerBetaNotice(false);
            }}
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#1E1E1E] border border-orange-500/30 p-8 rounded-3xl shadow-2xl max-w-md w-full flex flex-col items-center gap-6 relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-orange-500/20 to-transparent pointer-events-none" />
              <div className="w-20 h-20 bg-orange-500/20 rounded-full flex items-center justify-center text-orange-500 animate-pulse relative z-10">
                <Trophy size={40} />
              </div>
              <div className="relative z-10">
                <h3 className="text-2xl font-black text-white mb-2 uppercase tracking-tight">
                  {lang === 'es' ? '¡Nuevo Modo Carrera!' : 'New Career Mode!'}
                </h3>
                <span className="bg-orange-500 text-white text-[10px] font-black uppercase px-2 py-1 rounded-md mb-4 inline-block">BETA</span>
                <p className="text-white/70 text-sm mb-4">
                  {lang === 'es' 
                    ? 'Te invitamos a probar "Road to Glory", el nuevo modo de juego simulado. Haz un draft de tus líderes, compite en torneos, gana monedas y ficha nuevos líderes en el mercado para completar el Salón de la Fama.' 
                    : 'We invite you to try "Road to Glory", the new simulated game mode. Draft your leaders, compete in tournaments, earn coins, and sign new leaders in the market to complete the Hall of Fame.'}
                </p>
                <p className="text-orange-500/80 text-xs font-bold uppercase tracking-widest">
                  {lang === 'es' ? 'Fase de pruebas en desarrollo' : 'Beta testing phase'}
                </p>
              </div>
              
              <div className="w-full flex flex-col gap-3 relative z-10">
                <button 
                  onClick={() => {
                    safeStorage.setItem('seenCareerBetaNotice', 'true');
                    setShowCareerBetaNotice(false);
                    handleTabChange('career');
                  }}
                  className="w-full bg-orange-500 text-white font-black py-4 rounded-xl hover:bg-orange-600 transition-colors shadow-lg active:scale-95"
                >
                  {lang === 'es' ? 'PROBAR AHORA' : 'TRY IT NOW'}
                </button>
                <button 
                  onClick={() => {
                    safeStorage.setItem('seenCareerBetaNotice', 'true');
                    setShowCareerBetaNotice(false);
                  }}
                  className="w-full py-4 text-white/50 font-bold hover:text-white transition-colors"
                >
                  {lang === 'es' ? 'Quizás más tarde' : 'Maybe later'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LEGAL POLICY MODAL (ACCESSIBLE ACROSS APPLICATION) */}
      {activePolicyDoc && (
        <Suspense fallback={null}>
          <LegalPolicyModal 
            activeDoc={activePolicyDoc} 
            onClose={() => setActivePolicyDoc(null)} 
            onChangeDoc={(doc) => setActivePolicyDoc(doc)}
            lang={lang} 
          />
        </Suspense>
      )}

      {/* EPIC PULL & 100% SET MASTERED CELEBRATION OVERLAY */}
      {activeCelebration && (
        <Suspense fallback={null}>
          <EpicPullCelebration
            celebration={activeCelebration}
            lang={lang}
            userName={profile?.displayName || user?.displayName || user?.email?.split('@')[0] || (lang === 'es' ? 'Coleccionista' : 'Collector')}
            activeDragonAura={dragonPrefs.activeDragonAura}
            onClose={() => setActiveCelebration(null)}
            onDisableCelebrations={() => toggleCelebrationsEnabled(false)}
          />
        </Suspense>
      )}

    </div>
  );
}


