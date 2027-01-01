export interface ChangelogEntry {
  version: string;
  date: string;
  changes: { es: string; en: string }[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '6.5.1',
    date: '1 de enero de 2027',
    changes: [
      {
        es: 'Corrección de estabilidad en Brave y navegadores con extensiones: solucionado el pantallazo de error («¡Ups! Algo salió mal.») provocado por scripts externos, escudos de privacidad o archivos en caché tras actualizaciones, con recuperación automática y diagnóstico técnico opcional.',
        en: 'Stability fix for Brave & extension-heavy browsers: fixed the unexpected error screen ("Oops! Something went wrong.") triggered by browser extensions, strict privacy shields, or stale cached bundles after updates, adding automatic recovery and optional technical details.'
      },
      {
        es: 'Correcciones menores: protegidos todos los accesos al almacenamiento local en modos de privacidad estrictos y corregido el icono de pestaña (favicon).',
        en: 'Minor fixes: hardened all remaining localStorage accesses for strict privacy modes and fixed the browser tab favicon.'
      }
    ]
  },
  {
    version: '6.5.0',
    date: '30 de diciembre de 2026',
    changes: [
      {
        es: 'Gran ampliación de Accesorios y Coleccionismo en Fusion World (+21 referencias oficiales): nuevos Playmats (Games Battle Hour 2024, Judge 2025, Accessories Set 01 y 02), Fundas exclusivas de Card Cases y 1st Anniversary, Card Cases (Son Goku, 1st y 2nd Anniversary en piel sintética), Separadores/Dividers, Storage Boxes y Card Loaders, con la sección Coleccionismo reorganizada por línea y año.',
        en: 'Major Fusion World Accessories & Collectibles expansion (+21 official items): new Playmats (Games Battle Hour 2024, Judge 2025, Accessories Set 01 & 02), exclusive Card Case & 1st Anniversary Sleeves, Card Cases (Son Goku and 1st/2nd Anniversary Synthetic Leather), official Dividers, Storage Boxes, and Card Loaders, with Collectibles neatly reorganized by product line and year.'
      },
      {
        es: 'Catálogo ampliado de Tapetes en Masters (+18 nuevos, 132 en total): añadidos los tapetes oficiales faltantes (Store Celebrations 2019, 40th Anniversary, Otakon 2019, Celebrations 2019, Championship 2019–2025 y Worlds 2021–2025) y mejorada a alta resolución la imagen de varios tapetes existentes.',
        en: 'Expanded Masters Playmats catalog (+18 new, 132 total): added missing official playmats (Store Celebrations 2019, 40th Anniversary, Otakon 2019, Celebrations 2019, Championship 2019–2025, and Worlds 2021–2025) and upgraded existing playmat artwork to full resolution.'
      },
      {
        es: 'Nuevas Fundas, Deck Cases, Storage Boxes y Binders en Masters (+61 accesorios oficiales): 34 fundas nuevas (todas las de Anniversary Boxes EX06–EX25, Gift Collections y torneos), Deck Cases de Gift Collections, nueva sección de Storage Boxes (21 cajas de eventos y Anniversary Boxes) y nueva sección de Binders / Álbumes oficiales (Ultimate Box EX03 y Collector’s Selection Vol. 1–3).',
        en: 'New Masters Sleeves, Deck Cases, Storage Boxes & Binders (+61 official accessories): 34 new sleeves (all Anniversary Boxes EX06–EX25, Gift Collections, and tournaments), Gift Collection Deck Cases, new Storage Boxes section (21 event & Anniversary boxes), and new official Binders section (Ultimate Box EX03 & Collector’s Selection Vol. 1–3).'
      },
      {
        es: 'Reorganización cronológica en Masters → Coleccionismo: Championship Packs, Tapetes y Fest & Convenciones ahora se organizan por Año → Eventos dentro, y Tournament Packs por Era oficial (Clásicos, Unison Warrior, Zenkai Series y Ultra Bout & Overdrive), manteniendo intacta toda tu colección guardada.',
        en: 'Chronological reorganization in Masters → Collectibles: Championship Packs, Playmats, and Fest & Conventions are now grouped by Year → Events inside, and Tournament Packs by official Era (Classics, Unison Warrior, Zenkai Series, and Ultra Bout & Overdrive), keeping your saved collection completely intact.'
      },
      {
        es: 'Variantes de eventos y promocionales junto a su carta base: corregida la agrupación y ordenación dentro de los sets estándar de Masters y Fusion World (BT, EX, SD, XD, P, FB, FS, SB y ST) para que cada carta base muestre inmediatamente a continuación todas sus versiones de Fest, Championship, Gen Con, Anniversary y promocionales.',
        en: 'Event & promo variants grouped right next to their base card: fixed set matching and sorting across standard Masters and Fusion World sets (BT, EX, SD, XD, P, FB, FS, SB, and ST) so every base card is immediately followed by all its Fest, Championship, Gen Con, Anniversary, and promo versions.'
      }
    ]
  },
  {
    version: '6.4.0',
    date: '29 de diciembre de 2026',
    changes: [
      {
        es: '¡Nueva colección completa en Fusion World — STORY BOOSTER 02 [ST02] (172 cartas)! Desbloqueada en Box con las 148 cartas principales (ST02-001 a ST02-071 con todos sus artes alternativos ★/★★ y los 4 reprints alt-art de Líderes FB01-104 y FB05-049) más los 24 Energy Markers oficiales (E-190 a E-201 en versión normal y Alt), disponibles tanto dentro de ST02 como en la sección Energy Markers.',
        en: 'Full new Fusion World set — STORY BOOSTER 02 [ST02] (172 cards)! Unlocked under Box with all 148 main cards (ST02-001 to ST02-071 including all ★/★★ alternate arts and the 4 reprinted Leader alt-arts FB01-104 & FB05-049) plus all 24 official Energy Markers (E-190 to E-201 Normal & Alt), accessible in both ST02 and Energy Markers.'
      },
      {
        es: 'Premios oficiales de World Championship 26-27 y Championship 26-27 Finals en Masters: nueva carpeta World Championship 26-27 con las 3 cartas trofeo de BT9-136 (Champion, 2nd Place y 3rd Place), añadidos los Líderes 2nd y 3rd Place de Finals 26-27 (BT31-001) en Championship 26-27 Regionals & Finals, el Championship 2026 Finals Pack completo (18 cartas + sobre sellado) y el Championship 2026 Premium Energy Marker Pack (11 Energy Markers CS26-01 a CS26-11 + sobre sellado, visibles también en Energy Markers).',
        en: 'Official Masters World Championship 26-27 & Championship 26-27 Finals prizes: new World Championship 26-27 folder with all 3 BT9-136 trophy cards (Champion, 2nd Place, and 3rd Place), added the Finals 26-27 2nd & 3rd Place Leaders (BT31-001) under Championship 26-27 Regionals & Finals, the full Championship 2026 Finals Pack (18 cards + sealed pack), and the Championship 2026 Premium Energy Marker Pack (11 Energy Markers CS26-01 to CS26-11 + sealed pack, also listed under Energy Markers).'
      },
      {
        es: 'Nuevo Judge Pack 2026 Wave 2 (JP19) en Masters: incorporadas las 10 cartas oficiales con sus ilustraciones exclusivas en Judge Packs y la nueva sección Judge Packs dentro de Sellado.',
        en: 'New Masters Judge Pack 2026 Wave 2 (JP19): added all 10 official cards with exclusive artwork under Judge Packs, along with a new Judge Packs folder under Sealed.'
      }
    ]
  },
  {
    version: '6.3.3',
    date: '23 de diciembre de 2026',
    changes: [
      {
        es: '14 nuevas cartas promocionales y artes alternativos de Fusion World: añadidos los eventos Release Event FS13/FS14 (FP-107, FP-114 a FP-117 y Energy Marker E-213), Release Event ST02 (FP-082 y FP-083) y la nueva carpeta Ultimate Battle 2027 Vol. 1 (FS13-13 Winner, FB10-045 Top 8, FP-084, FP-085, FP-093, FP-096 y FP-118) con sus ilustraciones oficiales y nuevas carpetas en Store Events y Promos.',
        en: '14 new Fusion World promo & alternate-art cards: added Release Event FS13/FS14 (FP-107, FP-114 to FP-117, and Energy Marker E-213), Release Event ST02 (FP-082 & FP-083), and the new Ultimate Battle 2027 Vol. 1 folder (FS13-13 Winner, FB10-045 Top 8, FP-084, FP-085, FP-093, FP-096, and FP-118) with official artwork and organized Store Events & Promos folders.'
      },
      {
        es: 'Banners de portada actualizados con los próximos lanzamientos oficiales: BT33 Ultimate Saiyan Power (19 de febrero) en Masters y ST02 Story Booster 02 (15 de enero) en Fusion World.',
        en: 'Updated homepage banners for the upcoming official releases: BT33 Ultimate Saiyan Power (February 19th) for Masters and ST02 Story Booster 02 (January 15th) for Fusion World.'
      },
      {
        es: 'Correcciones menores y estabilidad: solucionado el error al cambiar entre Masters y Fusion World desde el selector inicial y desde el botón superior fijo, además de pequeñas mejoras de estabilidad al navegar entre formatos.',
        en: 'Minor fixes & stability: fixed the error when switching between Masters and Fusion World from both the initial game selector and the persistent top-bar toggle, along with minor cross-format navigation fixes.'
      }
    ]
  },
  {
    version: '6.3.2',
    date: '22 de diciembre de 2026',
    changes: [
      {
        es: 'Revisión completa de Anniversary Boxes y colecciones especiales de Masters: enlazados los más de 150 reprints y artes alternativos dentro de sus cajas oficiales (EX6 Anniversary Box 2019, EX7 Fusion Hero, EX8 Forsaken Warrior, EX13 Anniversary Box 2020, EX19 Anniversary Box 2021, EX21 5th Anniversary Set, EX23/EX24/EX25 Premium Anniversary Boxes con Energy Markers M-09 a M-13) y añadidas las 17 cartas que faltaban, incluida BT14-152 Pure Silver SCR (EX21), BT10-088 (completando Gift Collection 2022 al 3/3) y las 9 faltantes de EX25.',
        en: 'Full audit of Masters Anniversary Boxes & special products: linked over 150 alt-art reprints inside their official boxes (EX6 Anniversary Box 2019, EX7 Fusion Hero, EX8 Forsaken Warrior, EX13 Anniversary Box 2020, EX19 Anniversary Box 2021, EX21 5th Anniversary Set, and EX23/EX24/EX25 Premium Anniversary Boxes including Energy Markers M-09 to M-13) and added all 17 missing cards, including BT14-152 Pure Silver SCR (EX21), BT10-088 (completing Gift Collection 2022 3/3), and 9 missing EX25 alt-arts.'
      },
      {
        es: 'Nuevos artes alternativos de Fusion World: completados al 100% el 2nd Anniversary Set (16/16 con las 10 cartas Alt-Art ★ principales y el Energy Marker E-132) y Dragon Ball: Sparking! ZERO Collector’s Edition (4/4 con Kamehameha FS01-15, Final Flash FS02-16 y E-04).',
        en: 'New Fusion World alternate-art cards: completed both 2nd Anniversary Set (16/16 with all 10 main ★ Alt-Arts and Energy Marker E-132) and Dragon Ball: Sparking! ZERO Collector’s Edition (4/4 with Kamehameha FS01-15, Final Flash FS02-16, and E-04).'
      },
      {
        es: 'Corrección de imágenes y metadatos de producto: reparado el frontal de BT18-089_ANNY (EX24), reasignadas correctamente BT1-053_PR02 (EX7 Fusion Hero) y BT1-005_PR04 (Anniversary Box 2021) y actualizadas las etiquetas de procedencia conservando intacto tu inventario.',
        en: 'Artwork & product metadata fixes: repaired the front image of BT18-089_ANNY (EX24), reassigned BT1-053_PR02 (EX7 Fusion Hero) and BT1-005_PR04 (Anniversary Box 2021) to their accurate products, and updated source labels while keeping your inventory intact.'
      }
    ]
  },
  {
    version: '6.3.1',
    date: '21 de diciembre de 2026',
    changes: [
      {
        es: 'División automática en varios archivos CSV para Time Chamber: si tu colección supera el límite de 5.000 filas por importación de Time Chamber, la exportación se divide automáticamente en varias partes (sin cortar ninguna carta entre archivos), permitiendo descargar todas las partes de golpe o descargar/copiar cada parte por separado.',
        en: 'Automatic multi-file CSV splitting for Time Chamber: when your collection exceeds Time Chamber’s 5,000-row import limit, the export now automatically splits into multiple CSV parts (without splitting any card across files), with both batch download and per-part Download/Copy buttons.'
      }
    ]
  },
  {
    version: '6.3.0',
    date: '21 de diciembre de 2026',
    changes: [
      {
        es: '¡Nueva exportación de colección en CSV compatible con Time Chamber (Masters)! Accesible desde la barra superior («Exportar»), Estadísticas y Perfil: genera time-chamber-owned.csv listo para importar en time-chamber.net con descarga directa o copia al portapapeles, vista previa en vivo, 3 modos de variantes (Printing 0/1/2+, agrupar en base o solo base), filtro por set o colección completa e interruptor de Energy Markers, junto a la exportación de faltas en Excel (.xlsx).',
        en: 'New Time Chamber-compatible CSV collection export (Masters)! Accessible from the top bar ("Export"), Statistics, and Profile: generates time-chamber-owned.csv ready to import into time-chamber.net with direct download or clipboard copy, live preview, 3 Printing modes (separate 0/1/2+, merge into base, or base only), full-collection or per-set scope, and an Energy Markers toggle, alongside missing-cards Excel (.xlsx) export.'
      },
      {
        es: 'Nuevas cartas promo de Fest y Convenciones (Masters y Fusion World): añadida la carpeta Fest & Convenciones en Masters con las promos de Bandai Card Games Fest & Official Guide (BT1-031 God Break Son Goku, BT1-073 Broly), los 4 bloques completos de DBSCG Fest 2022 (32 cartas) y Gen Con 2019 (11 cartas); en Fusion World se desbloquea Bandai Card Games Fest 25-26 (E-93) y se añade Gen Con 2024 (FS02-04).',
        en: 'New Fest & Convention promo cards (Masters & Fusion World): added the Fest & Conventions folder in Masters featuring Bandai Card Games Fest & Official Guide promos (BT1-031 God Break Son Goku, BT1-073 Broly), all 4 DBSCG Fest 2022 sets (32 cards), and Gen Con 2019 (11 cards); in Fusion World unlocked Bandai Card Games Fest 25-26 (E-93) and added Gen Con 2024 (FS02-04).'
      },
      {
        es: 'Verificación visual, corrección de imágenes y reorganización de 94 artes alternativos existentes: reparados los anversos y reversos dorados de premios Championship (BT11-001_PR, BT23-033_PR02, BT24-055_PR02, BT26-032_PR02, BT26-060_PR02 y BT26-061_PR02), reetiquetada FB01-066_A_FB02 en la nueva carpeta Sparking! ZERO Collector’s Edition (Fusion World) y organizadas en 8 carpetas nuevas de Masters (Championship & Premier TO 2020, Championship 2022–26/27 Prizes, Gift Collection 2022 y Release Tournament Winners 2017–2018) conservando intacto tu inventario.',
        en: 'Visual verification, artwork fixes, and organization of 94 existing alternate-art cards: repaired front and golden-back artwork on Championship prizes (BT11-001_PR, BT23-033_PR02, BT24-055_PR02, BT26-032_PR02, BT26-060_PR02, and BT26-061_PR02), relabeled FB01-066_A_FB02 into the new Sparking! ZERO Collector’s Edition folder (Fusion World), and organized existing cards into 8 new Masters folders (Championship & Premier TO 2020, Championship 2022–26/27 Prizes, Gift Collection 2022, and Release Tournament Winners 2017–2018) while keeping your inventory intact.'
      }
    ]
  },
  {
    version: '6.2.0',
    date: '19 de diciembre de 2026',
    changes: [
      {
        es: 'Nuevas cartas de Dragon Ball Super Masters: añadida la Anniversary God Rare BT32-156 (AGDR), los 12 Energy Markers de BT32 Chromatic Ascension (BT32-EM01 a BT32-EM06 en versión normal y Gold-Stamped) y la nueva carpeta ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol. 1 (P-765 a P-780, 4 cartas Winner y sobre sellado).',
        en: 'New Dragon Ball Super Masters cards: added the Anniversary God Rare BT32-156 (AGDR), all 12 BT32 Chromatic Ascension Energy Markers (BT32-EM01 to BT32-EM06 in Normal and Gold-Stamped), and the new ULTRA-BOUT Series OVERDRIVE Tournament Pack 2027 Vol. 1 folder (P-765 to P-780, 4 Winner cards, and sealed pack).'
      },
      {
        es: 'Actualización de Dragon Ball Super Fusion World: completada al 100% la colección FB12 -REACH THE GOD- (162/162 cartas), añadidas las promos FP-113 y FP-113 (Alt) del Release Event de FB12 y el nuevo Energy Marker E-213 de la campaña COMBAT NAVIGATOR.',
        en: 'Dragon Ball Super Fusion World update: completed FB12 -REACH THE GOD- to 100% (162/162 cards), added the FB12 Release Event promos FP-113 & FP-113 (Alt), and added the new E-213 Energy Marker from the COMBAT NAVIGATOR campaign.'
      },
      {
        es: 'Revisión y mejora integral de imágenes en Energy Markers (Masters y Fusion World): incorporadas las ilustraciones reales en alta calidad de los BT31 Gold-Stamped (BT31-EM01 a BT31-EM06), reparados y recortados a sangre los BT29 Fearsome Rivals Gold-Stamped (M-25 a M-33), actualizados E-131 y Battle Hour 2026 (E-133 a E-139) con sus artes oficiales de Bandai y limpiado el encuadre de E-172 y E-173.',
        en: 'Full Energy Markers artwork overhaul (Masters & Fusion World): added real high-res Gold-Stamped artwork for BT31 (BT31-EM01 to BT31-EM06), repaired and full-bleed cropped BT29 Fearsome Rivals Gold-Stamped (M-25 to M-33), upgraded E-131 and Battle Hour 2026 (E-133 to E-139) to official Bandai artwork, and cleaned up framing for E-172 and E-173.'
      }
    ]
  },
  {
    version: '6.1.0',
    date: '10 de diciembre de 2026',
    changes: [
      {
        es: '¡Nuevo Planificador de Compras Cardmarket €! Disponible en la 3ª pestaña de Wants («Planificador €») y con acceso directo desde Portada y Estadísticas: indica tu presupuesto en euros y reserva opcional de envíos para recibir sugerencias inteligentes de compra con tus cartas faltantes.',
        en: 'New Cardmarket € Shopping Planner! Available as the 3rd tab inside Wants ("Planner €") with quick shortcuts from Home and Statistics: enter your EUR budget and optional shipping buffer to get smart purchase suggestions from your missing cards.'
      },
      {
        es: '4 estrategias de compra y exportación directa a Cardmarket: elige entre «Cierra-Sets» (te muestra qué colecciones completas al 100%), «Bajadas 30d» (mayores caídas de precio del último mes), «Caza de Hits» (GDR/SCR/SPR/Alts) o «Máx. Volumen»; descarta cualquier carta para rellenar el presupuesto al instante, copia la lista lista para Cardmarket Wants (Shopping Wizard) o guárdala como nueva lista de Wants con un toque.',
        en: '4 smart buying strategies & direct Cardmarket export: choose between "Close Sets" (shows which sets hit 100%), "30d Drops" (biggest price dips over the last month), "Chase Hits" (GDR/SCR/SPR/Alts), or "Max Volume"; dismiss any card to instantly refill the freed budget, copy the list formatted for Cardmarket Wants (Shopping Wizard), or save it as a new Wants list in one tap.'
      },
      {
        es: 'Faltantes y progreso al 100% totalmente unificados: los sets estándar ahora contabilizan únicamente sus cartas nativas (sin que las promos externas de Event Packs, Tournament Packs, Judge Packs o Pre-Release desvirtúen el 100%, ya que siguen en sus carpetas de Eventos/Coleccionismo) e incluyen un botón rápido por si quieres mostrarlas puntualmente.',
        en: 'Unified missing cards & 100% set tracking: standard sets now count only their native set cards (so external Event Pack, Tournament Pack, Judge Pack, and Pre-Release promos no longer distort 100% completion while remaining tracked in their own Events/Collectibles folders), plus a 1-tap toggle to show them whenever desired.'
      },
      {
        es: 'Modo Jugador coherente en «Solo faltan» y «+Wants»: al ver tus faltantes desde Portada o Colección, ahora se combinan tus copias entre versiones base, alternativas y de evento y se muestra una única versión base por carta pendiente, coincidiendo exactamente con el contador de faltantes.',
        en: 'Consistent Player Mode in "Missing only" & "+Wants": viewing missing cards from Home or Collection now combines copies across base, alternate, and event printings and shows a single canonical base card per missing card, matching your missing counter 1-to-1.'
      }
    ]
  },
  {
    version: '6.0.0',
    date: '9 de diciembre de 2026',
    changes: [
      {
        es: '¡Integración oficial con precios diarios de Cardmarket (EUR)! Ahora puedes consultar directamente en la ficha de cada carta (Masters y Fusion World) su precio Tendencia (Trend), precio mínimo (Low), medias de 7 y 30 días, variación mensual (30d), el valor total de tus copias repetidas y un botón directo «Ver en Cardmarket ↗».',
        en: 'Official daily Cardmarket (EUR) price integration! View Trend price, Lowest (Low), 7-day & 30-day averages, 30-day trend delta, total value for multiple copies, and a direct "View on Cardmarket ↗" link right inside every card’s detail view (Masters & Fusion World).'
      },
      {
        es: 'Valor Estimado de Colección y Gráfico de Rendimiento en Portada y Estadísticas: descubre cuánto vale tu colección en € (Trend y Mínimo) y sigue su evolución por días, semanas y meses (7D · 30D · 3M · 1A) con gráficas interactivas e historial diario automático guardado en tu perfil.',
        en: 'Estimated Collection Value & Performance Charts on Home and Statistics: track your collection’s estimated EUR value (Trend & Low) and follow its performance across days, weeks, and months (7D · 30D · 3M · 1Y) with interactive charts and automatic daily snapshots saved to your profile.'
      },
      {
        es: 'Top 5 Cartas Más Valiosas en Estadísticas: visualiza al instante las joyas de mayor valor de tu colección (respetando el filtro de ámbito activo) y ábrelas con un toque para consultar su cotización en Cardmarket.',
        en: 'Top 5 Most Valuable Cards in Statistics: instantly spot the highest-value gems you own (respecting the active scope filter) and tap any of them to inspect their Cardmarket pricing.'
      },
      {
        es: 'Nuevo diseño «Split Studio» para el Detalle de Carta en pantallas grandes: ahora en escritorio ves a la vez la carta en grande con controles de colección a la izquierda y toda la ficha legible a la derecha (atributos, habilidad, Cardmarket EUR, estado legal y tus listas de Wants en 2 columnas) sin tener que alternar vistas, manteniendo una experiencia limpia y ágil en móvil.',
        en: 'New "Split Studio" Card Detail design on wide screens: on desktop you now see the full-size card and collection controls on the left alongside all readable details on the right (stats, skill text, Cardmarket EUR pricing, legal status, and 2-column Wants lists) without toggling views, while keeping a clean, fast layout on mobile.'
      }
    ]
  },
  {
    version: '5.9.0',
    date: '9 de diciembre de 2026',
    changes: [
      {
        es: 'Rediseño completo del Modo Carrera (Road to Glory): ahora puedes jugar con «Mi Colección» o con el «Catálogo Completo» de líderes desde el minuto uno, consultar la guía rápida «¿Cómo se juega?» y registrar partidas en 2 toques con Líder Rival opcional, acceso rápido a tus Rivales Recientes, botón «Deshacer última partida» y enlace directo para abrir tu Decklist.',
        en: 'Complete Road to Glory Career Mode overhaul: play with "My Collection" or the "Full Catalog" of leaders right away, check the collapsible "How to play" guide, and log matches in 2 taps with an optional Opponent Leader, 1-tap Recent Rivals strip, "Undo last match", and a direct button to open your Decklist.'
      },
      {
        es: 'Torneos con recompensas reales, Rachas Zenkai y Retos de Líder: ganar en Torneo Local otorga +1 moneda extra, ganar en Regional cuenta doble (+2 victorias y +2 monedas), cada 3 victorias seguidas sumas +1 moneda de Racha Zenkai y cada líder trae un Reto Bonus activo (+2 monedas).',
        en: 'Meaningful tournament rewards, Zenkai Streaks & Leader Contracts: Local Tournament wins award +1 bonus coin, Regional wins count double (+2 wins & +2 coins), every 3-win streak earns +1 Zenkai bonus coin, and each leader comes with an active Bonus Contract (+2 coins).'
      },
      {
        es: 'Nuevo Mercado táctico en Road to Glory: añade Entrenamiento Intensivo (tu próxima victoria cuenta ×2), Semilla Senzu (borra tu última derrota para buscar Graduación Élite/Invicta), Ojeador por Color (elige color y escoge entre 3 líderes) y buscador con filtro por color en el Fichaje Estrella.',
        en: 'New tactical Road to Glory Market: adds Intensive Training (next win counts ×2), Senzu Bean (erases your last loss to chase Elite/Undefeated runs), Color Scout (pick a color and choose from 3 leaders), plus search & color filters in Star Signing.'
      },
      {
        es: '11 Logros de Carrera variados y Tarjeta PNG de Graduación: nuevos hitos de torneo, rachas y colores con contador de recompensas pendientes, insignias Invicto/Élite en el Salón de la Fama y descarga de tarjeta conmemorativa HD en PNG adaptada al aura de tu Dragón activo.',
        en: '11 varied Career Achievements & Graduation PNG Card: new tournament, streak, and color milestones with unclaimed reward badges, Undefeated/Elite Hall of Fame honors, and a downloadable HD commemorative PNG card themed with your active Dragon Aura.'
      },
      {
        es: 'Hub Competitivo más limpio y correcciones en Road to Glory: retirado el Tracker de Partidas para centrar el Hub en Road to Glory y Turtle Hub, incluidos Manga Boosters (SB) en Fusion World, deduplicación de variantes Alt-Art en el draft y corrección del botón Nuevo Draft para conservar intactos tu Salón de la Fama y logros.',
        en: 'Cleaner Competitive Hub & Road to Glory fixes: retired the Match Tracker to focus the hub on Road to Glory and Turtle Hub, added Manga Boosters (SB) to Fusion World leader pools, deduplicated Alt-Art draft variants, and fixed New Draft so your Hall of Fame and achievements are always preserved.'
      }
    ]
  },
  {
    version: '5.8.0',
    date: '9 de diciembre de 2026',
    changes: [
      {
        es: 'Nuevas celebraciones holográficas al registrar Pulls Épicos: al añadir por primera vez una carta especial de forma individual —Divina (GDR, AGDR, SCR★★), Legendaria (SCR, SCR★, Leader Rare, SLR) o Épica (SPR, RLR, PRW y Alt-Art ★)— aparece una animación con efecto foil 3D interactivo, destellos de energía y autocierre suave sin interrumpir la selección múltiple.',
        en: 'New holographic celebrations when registering Epic Pulls: adding a special card for the first time individually —Divine (GDR, AGDR, SCR★★), Legendary (SCR, SCR★, Leader Rare, SLR), or Epic (SPR, RLR, PRW & Alt-Art ★)— triggers an interactive 3D foil highlight with energy bursts and gentle auto-dismiss without interrupting multi-select.'
      },
      {
        es: 'Celebración de Set Masterizado al 100% con Tarjeta PNG descargable: al completar la última carta de cualquier colección (en modo Coleccionista o Playset), salta una pantalla conmemorativa con confeti dorado, la carta decisiva y descarga directa de una tarjeta HD en PNG personalizada con el aura de tu Dragón activo para compartir en redes.',
        en: '100% Set Mastered celebration with downloadable PNG Card: completing the final card of any set (Collector or Playset mode) launches a golden confetti showcase highlighting your decisive card and letting you download a custom HD PNG card themed with your active Dragon Aura.'
      },
      {
        es: 'Control rápido desde Perfil: nuevo interruptor «Celebraciones de Pull Épico y Set 100%» para activar o desactivar estos efectos en cualquier momento.',
        en: 'Quick toggle in Profile: new "Epic Pull & 100% Set Celebrations" switch to enable or disable these effects anytime.'
      }
    ]
  },
  {
    version: '5.7.0',
    date: '9 de diciembre de 2026',
    changes: [
      {
        es: 'Pantalla de Estadísticas completamente rediseñada e interactiva: nuevo panel superior con medidor radial de progreso, indicador de próximo rango de poder, 5 tarjetas KPI pulsables, filtro de ámbito (Todo, Masters o Fusion World) y vistas detalladas con Joyas de la Corona, Radar de Colores, Top 5 Personajes con arte de cartas, Mapa de Calor de Sets y escalera de los 30 niveles de Poder.',
        en: 'Completely redesigned interactive Statistics dashboard: new hero overview with radial progress gauge, next power rank tracker, 5 clickable KPI cards, scope filter (All, Masters, or Fusion World), and detailed views featuring Crown Jewels, Color Radar, Top 5 Characters with card art, Set Mastery Heatmap, and the 30-tier Power Ladder.'
      },
      {
        es: 'Tarjeta de Poder coleccionable 3D descargable en PNG: comparte tu rango, nivel de poder, rarezas y aura de dragón activa desde Estadísticas con un toque.',
        en: 'Downloadable 3D collectible Power Card PNG: share your rank, power level, top rarities, and active dragon aura straight from Statistics in one tap.'
      },
      {
        es: 'Nuevo sistema de Logros y Medallas Z: 5 rarezas de medalla (Bronce a Divino) con Puntos de Logro (AP) y Nivel de Cazador, vitrina de medallas fijadas, maestría evolutiva por set (25%, 50%, 75% y 100%), nuevos logros y secretos «???» con pistas para Masters y Fusion World, y acceso directo desde Inicio y el menú lateral.',
        en: 'Revamped Achievements & Z Medals system: 5 medal rarities (Bronze to Divine) with Achievement Points (AP) and Hunter Level, pinned medals showcase, evolving set mastery (25%, 50%, 75%, and 100%), new milestones and mystery "???" secrets with hints for Masters & Fusion World, plus direct shortcuts from Home and the sidebar.'
      },
      {
        es: 'Altar de los 3 Dragones Eternos (Shenron, Porunga y Super Shenron): reúne las 7 Esferas de cada dragón completando retos de colección, disfruta de su secuencia de invocación animada y concede hasta 9 deseos exclusivos sin repeticiones (auras de perfil y Tarjeta PNG, Radar del Dragón, vitrina ampliada a 5 medallas, sello divino y títulos equipables).',
        en: 'Altar of the 3 Eternal Dragons (Shenron, Porunga, and Super Shenron): gather all 7 Dragon Balls for each dragon through collection challenges, trigger their animated summoning sequence, and unlock up to 9 unique wishes (Profile & PNG Card auras, Dragon Radar, 5-medal expanded showcase, divine seal, and equippable titles).'
      },
      {
        es: 'Navegación contextual y notificaciones más limpias: botón «Volver a Estadísticas / Logros» al inspeccionar sets o cartas desde estas pantallas manteniendo tu pestaña activa, y agrupación inteligente en un único aviso («+5 logros desbloqueados» con botón directo a Logros) cuando desbloqueas muchos logros de golpe.',
        en: 'Contextual navigation & cleaner notifications: "Back to Stats / Achievements" button when inspecting sets or cards while preserving your active tab, plus smart notification grouping ("+5 achievements unlocked" with a direct jump to Achievements) when unlocking multiple milestones at once.'
      }
    ]
  },
  {
    version: '5.6.0',
    date: '9 de diciembre de 2026',
    changes: [
      {
        es: 'Nuevo Inicio accionable: retoma al instante tus últimos 3 sets visitados («Continuar colección»), consulta los 3 sets que tienes más cerca de completar con botón directo «Ver faltantes» y accede a Estadísticas desde la tarjeta de progreso global.',
        en: 'New actionable Home: jump right back into your last 3 visited sets ("Continue collecting"), see your top 3 sets closest to completion with a direct "View missing" button, and open Stats from the global progress card.'
      },
      {
        es: 'Flujo directo entre Colección y Wants + nueva sección de Sobrantes (Haves): envía las cartas faltantes de cualquier set a una lista de Wants con un toque («+Wants») y gestiona tus repetidas desde la nueva pestaña «Sobrantes (Haves)» con buscador y exportación/compartición en collage PNG.',
        en: 'Direct Collection ↔ Wants flow + new Extras (Haves) tab: send missing cards from any set straight into a Wants list in one tap ("+Wants") and manage your duplicates in the new "Extras (Haves)" tab with search and PNG collage export/sharing.'
      },
      {
        es: 'Navegación simplificada en 5 pilares y Hub Competitivo unificado: barra móvil más limpia (Inicio, Colección, Wants, Buscar y Competitivo) reuniendo Carrera, Tracker de Partidas y Turtle School Hub en una sola vista con selector superior.',
        en: 'Streamlined 5-pillar navigation & unified Competitive Hub: cleaner mobile bar (Home, Collection, Wants, Search, Competitive) bringing Career, Match Tracker, and Turtle School Hub together under a single switcher.'
      },
      {
        es: 'Experiencia mejorada en escritorio y móvil: nueva barra lateral fija en pantallas grandes, ancho aprovechado al máximo con paneles laterales de filtros/sets, selector de densidad de cuadrícula (Grande, Estándar o Compacto), carpetas en rejilla con contador X/Y y cabecera compacta en móvil con botón «Solo faltan» y barra flotante al hacer scroll.',
        en: 'Upgraded desktop & mobile experience: fixed left sidebar on wide screens, wider layouts with side filter/set drawers, grid density control (Large, Standard, Compact), multi-column folder grids with X/Y counts, and a compact mobile set header with 1-tap "Missing only" and sticky scroll bar.'
      },
      {
        es: 'Filtros y exploración renovados: barra rápida con chips activos removibles, filtro de sobrantes y variantes Alt-Art, selector de ordenación ampliado, vista en cuadrícula o lista oscura, botón directo de selección múltiple, rutas de navegación (breadcrumbs) en Colección y filtros independientes entre Colección y Buscar.',
        en: 'Revamped filtering & browsing: quick filter bar with removable active chips, extras and Alt-Art variant filters, expanded sorting options, grid or dark list view, explicit multi-select toggle, Collection breadcrumbs, and independent filters between Collection and Search.'
      },
      {
        es: 'Mejoras generales de fluidez y respuesta al buscar y filtrar cartas.',
        en: 'General responsiveness and smoothness improvements when searching and filtering cards.'
      }
    ]
  },
  {
    version: '5.5.0',
    date: '4 de diciembre de 2026',
    changes: [
      {
        es: 'Nuevas colecciones de Booster Box en Fusion World: FB11: BRIGHTNESS OF HOPE (162 cartas) y FB12: REACH THE GOD (150 cartas), además de ST02: STORY BOOSTER 02 como Próximamente.',
        en: 'New Fusion World Booster Box sets: FB11: BRIGHTNESS OF HOPE (162 cards) and FB12: REACH THE GOD (150 cards), plus ST02: STORY BOOSTER 02 marked as Coming Soon.'
      },
      {
        es: 'Nuevos Starter Decks en Fusion World: FS13: THE SAIYAN RAISED ON EARTH (36 cartas) y FS14: THE PRINCE OF SAIYAN (36 cartas).',
        en: 'New Fusion World Starter Decks: FS13: THE SAIYAN RAISED ON EARTH (36 cards) and FS14: THE PRINCE OF SAIYAN (36 cards).'
      },
      {
        es: 'Actualización de Promotion Cards (FP-094 a FP-112) y más de 75 Energy Markers nuevos en Fusion World (E-126 a E-212, incluyendo variantes Alt).',
        en: 'Updated Fusion World Promotion Cards (FP-094 to FP-112) and over 75 new Energy Markers (E-126 to E-212, including Alt variants).'
      },
      {
        es: 'Nuevos Store Events y Release Events: Release Event FB11 y FB12, Tournament Pack 12 y 13 (Store Tournament 2026 Vol.4 y 2027 Vol.1), Ultimate Battle 2026 Vol.4 y Bandai Card Games Fest 26-27.',
        en: 'New Store Events and Release Events: FB11 & FB12 Release Events, Tournament Pack 12 & 13 (Store Tournament 2026 Vol.4 & 2027 Vol.1), Ultimate Battle 2026 Vol.4, and Bandai Card Games Fest 26-27.'
      },
      {
        es: 'Championship 26-27 completo: Limited Pack 26/27 Wave 2 (20 cartas Alt-Art), Wave 2 Top Cards y Playmat, Finals 26-27 y Grand Finals 26-27 (cartas Top, Trophy y Playmats).',
        en: 'Complete Championship 26-27 lineup: Limited Pack 26/27 Wave 2 (20 Alt-Art cards), Wave 2 Top Cards & Playmat, 26-27 Finals, and 26-27 Grand Finals (Top, Trophy cards, and Playmats).'
      },
      {
        es: 'Coleccionismo y Accesorios: Premium Card Collection Vol.3 (PCC03), Official Playmat & Card Set Limited Edition 02 (PM03 + E-173), Sleeves Limited Edition 05 (Broly) y 06 (Vegeta), Energy Marker Pack Judge Edition 01 (JEM01) y nuevos Playmats de Championship 26-27.',
        en: 'Collectibles & Accessories: Premium Card Collection Vol.3 (PCC03), Official Playmat & Card Set Limited Edition 02 (PM03 + E-173), Sleeves Limited Edition 05 (Broly) & 06 (Vegeta), Energy Marker Pack Judge Edition 01 (JEM01), and new Championship 26-27 Playmats.'
      },
      {
        es: 'Corregido el fallo de visualización del fondo en Manga Booster 02 (SB02) y mejorada la estabilidad de carga de las portadas de sets.',
        en: 'Fixed the broken background image in Manga Booster 02 (SB02) and improved loading reliability for set covers.'
      },
      {
        es: 'Mejoras generales de rendimiento y velocidad de carga en toda la aplicación.',
        en: 'General performance and loading speed improvements across the application.'
      }
    ]
  },

  {
    version: '4.1.15',
    date: '1 de agosto de 2026',
    changes: [
      { es: 'Añadidas las cartas de ULTRA-BOUT Series Tournament Pack Vol.4 con sus versiones Winner (BT24-134_PR02, BT28-054_PR02, BT28-138_PR02, P-658_PR03) y regulares, e incorporado su sobre sellado.', en: 'Added ULTRA-BOUT Series Tournament Pack Vol.4 cards with Winner versions (BT24-134_PR02, BT28-054_PR02, BT28-138_PR02, P-658_PR03) and regular versions, plus sealed pack.' },
      { es: 'Añadidas versiones prerelease doradas independientes (BT18-089_ANNY, BT19-034_ANNY, BT20-114_ANNY, BT22-054_ANNY).', en: 'Added independent gold prerelease versions (BT18-089_ANNY, BT19-034_ANNY, BT20-114_ANNY, BT22-054_ANNY).' },
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas imágenes para BT11-054_PR y BT11-097_PR.', en: 'Added images for BT11-054_PR and BT11-097_PR.' },
      { es: 'Añadida imagen para BT11-065_PR.', en: 'Added image for BT11-065_PR.' },
      { es: 'Añadidas las cartas BT6-007_PR y BT6-029_PR de Magnificent Collection.', en: 'Added BT6-007_PR and BT6-029_PR cards from Magnificent Collection.' },
      { es: 'Eliminadas las cartas duplicadas BT9-131_PR y BT9-133_PR.', en: 'Removed duplicate cards BT9-131_PR and BT9-133_PR.' },
      { es: 'Añadidas las cartas BT10-098, BT10-099 y BT10-099_PR (eliminada BT10-098_PR por estar duplicada).', en: 'Added cards BT10-098, BT10-099 and BT10-099_PR (removed BT10-098_PR as it was duplicated).' },
      { es: 'Registrada la imagen para BT11-005_PR.', en: 'Registered image for BT11-005_PR.' },
      { es: 'Eliminadas cartas duplicadas BT11-034_PR y BT11-052_PR. Vinculadas BT11-005_PR y BT11-005_PR02 a EXP19 y eliminada BT10-098_PR de BT10.', en: 'Removed duplicate cards BT11-034_PR and BT11-052_PR. Linked BT11-005_PR and BT11-005_PR02 to EXP19 and removed BT10-098_PR from BT10.' },
      { es: 'Registradas nuevas variantes PR03 para BT11-054, BT11-065 y BT11-097 y añadidas explícitamente a la colección base BT11.', en: 'Registered new PR03 variants for BT11-054, BT11-065 and BT11-097 and added explicitly to BT11 base collection.' },
      { es: 'Registrada nueva variante PR02 para BT11-153 con nuevo arte y añadida explícitamente a BT11.', en: 'Registered new PR02 variant for BT11-153 with new art and added explicitly to BT11.' },
    ]
  },

  {
    version: '4.1.14',
    date: '29 de julio de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Eliminado el icono redundante en la cabecera de los sets y eliminada la carta duplicada BT13-071_PR.', en: 'Removed redundant icon in set headers and deleted duplicate card BT13-071_PR.' }
    ]
  },

  {
    version: '4.1.13',
    date: '8 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas las cartas de Championship 2021 Tournament Pack Vault Set Finalist en la categoría de coleccionismo.', en: 'Added Championship 2021 Tournament Pack Vault Set Finalist cards in collections.' }
    ]
  },

  {
    version: '4.1.12',
    date: '8 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas las cartas de Championship 2021 Tournament Pack Vault Set Side Event en la categoría de coleccionismo y corregido el formato de rarezas ALT y (★★).', en: 'Added Championship 2021 Tournament Pack Vault Set Side Event cards in collections and fixed ALT and (★★) rarity formats.' }
    ]
  },

// Removed Excel export changes from changelog during staging
  
  {
    version: '5.4.4',
    date: '14 de julio de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregida y perfeccionada la lógica de filtrado "No tengo / Faltantes" para respetar estrictamente las reglas de modo Jugador y Coleccionista. En modo Jugador, una carta desaparecerá si se tienen 4 copias, combinando las versiones normales y foil para determinar el playset. En modo Coleccionista, desaparecerá si se tiene al menos 1 copia, pero cada arte alternativo o versión rara especial se considerará de forma individual y seguirá apareciendo hasta tener su propia copia.', en: 'Fixed and perfected the "Not Owned / Missing" filtering logic to strictly adhere to Player and Collector modes. In Player mode, a card will be hidden if you have 4 copies, combining regular and foil versions to determine the playset. In Collector mode, it will be hidden if you have at least 1 copy, but each alternate art or special rare version will be considered individually and will continue to appear until you obtain its own copy.' }
    ]
  },
  {
    version: '5.4.3',
    date: '23 de junio de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidos los nuevos sobres y conjuntos de cartas de Championship Pack 2020 Vol. 2, Event Pack 06, Event Pack 07, y UW Tournament Pack Vol. 1 y Vol. 2 en el módulo de Coleccionismo y Sellado con imágenes oficiales de alta calidad.', en: 'Added new pack profiles and card sets for Championship Pack 2020 Vol. 2, Event Pack 06, Event Pack 07, and UW Tournament Pack Vol. 1 and Vol. 2 in both Coleccionismo and Sealed modules with high-quality official images.' }
    ]
  },
  {
    version: '5.4.2',
    date: '23 de junio de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadida la nueva sección "Fundas (Sleeves)" a "Coleccionismo" en el modo Masters, registrando la primera funda oficial "Gogeta Blue" con su descripción detallada (Draft Box 05 Tournament) e imagen de alta definición.', en: 'Added the new "Fundas (Sleeves)" section to "Coleccionismo" in Masters mode, registering the first official "Gogeta Blue" sleeve with its detailed description (Draft Box 05 Tournament) and high-definition image.' }
    ]
  },
  {
    version: '5.4.1',
    date: '23 de junio de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Habilitado y enlazado el catálogo completo de cartas "Draft Box Tournament" de DB1 y DB2/Divine Multiverse, asociando urls de imágenes oficiales de alta definición directamente. Eliminados varios registros duplicados innecesarios de cartas de DB1 (DB1-002_PR, DB1-021_PR02, DB1-040_PR y DB1-057_PR02).', en: 'Enabled and linked full "Draft Box Tournament" card catalog variants for DB1 and DB2/Divine Multiverse, associating official high-definition image URLs directly. Removed unnecessary DB1 duplicate card mappings (DB1-002_PR, DB1-021_PR02, DB1-040_PR, and DB1-057_PR02).' }
    ]
  },
  {
    version: '5.4.0',
    date: '22 de junio de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas las cartas de Collection\'s Selection Vol. 1, 2 y 3, así como las dos Theme Selection (History of Son Goku y History of Vegeta).', en: 'Added Collector\'s Selection Vol. 1, 2 and 3 cards, along with the two Theme Selection sets (History of Son Goku and History of Vegeta).' }
    ]
  },
  {
    version: '5.3.0',
    date: '5 de junio de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas las nuevas cartas promocionales del Ultimate Battle 2026 Vol. 3 (Participation Promo FP-092, Top 8 Extra FB09-096_UB_26_V3_T8 y Winner Battle FB10-040_UB_26_V3_W).', en: 'Added new promo cards for Ultimate Battle 2026 Vol. 3 (Participation Promo FP-092, Top 8 Extra FB09-096_UB_26_V3_T8, and Winner Battle FB10-040_UB_26_V3_W).' }
    ]
  },
  {
    version: '5.2.0',
    date: '2 de junio de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Incorporada la nueva colección Dragon Ball Super Card Game Fusion World: FB10 Ultimate Squad.', en: 'Added the new Dragon Ball Super Card Game Fusion World set: FB10 Ultimate Squad.' },
      { es: 'Actualizados de forma detallada todos los últimos Energy Markers y marcadores físicos en el catálogo.', en: 'Detailed update for all the latest Energy Markers and physical markers in the catalog.' },
      { es: 'Optimización de las estadísticas de progreso global con límite del 100% para prevenir desbordamientos visuales de interfaz.', en: 'Optimization of global progress statistics with a 100% cap to prevent visual layout overflows.' }
    ]
  },
  {
    version: '5.1.0',
    date: '28 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: '¡Lanzamiento del nuevo Modo Listas! Renombrado el sistema anterior de "Selecciones" a "Tus Listas" en toda la plataforma. Corregida la lógica para que los playsets respeten las reglas propias de copia (1 copia para líderes y cartas SCR/GDR en Masters; 1 copia para líderes en Fusion World), con vinculación en tiempo real de las cantidades obtenidas directamente de tu inventario para ambos modos de colección.', en: 'New List Mode Launch! Renamed the previous "selections" system to "Your Lists" across the platform. Corrected the playset logical system to respect individual copy limits (1 copy for leaders and SCR/GDR in Masters; 1 copy for leaders in Fusion World), linking obtained status directly with local inventory in real-time.' }
    ]
  },
  {
    version: '5.0.26',
    date: '22 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Actualizadas múltiples cartas promocionales de Masters (se han añadido P-442_PR02/PR03 y P-479_PR02/PR03, se han configurado URLs específicas para variantes existentes y se ha corregido el formato para la carta P-270_JP14). Se han eliminado variantes incorrectas.', en: 'Updated multiple Masters promo cards (added P-442_PR02/PR03 and P-479_PR02/PR03, configured specific URLs for existing variants, and fixed format for P-270_JP14). Removed incorrect variants.' }
    ]
  },
  {
    version: '5.0.25',
    date: '22 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas las nuevas cartas promocionales de Masters (Ultra-bout Series TOURNAMENT PACK VOL.3 P-739 a P-754 con sus variantes Winner).', en: 'Added new Masters promo cards (Ultra-bout Series TOURNAMENT PACK VOL.3 P-739 to P-754 with Winner variants).' }
    ]
  },
  {
    version: '5.0.24',
    date: '21 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Eliminados duplicados de PR02/PR03 no solicitados explícitamente en cartas que ya tenían variante Winner (_W).', en: 'Removed explicitly unrequested PR02/PR03 duplicates on cards that already had a Winner (_W) variant.' }
    ]
  },
  {
    version: '5.0.23',
    date: '21 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Resuelto problema con imágenes de promos terminadas en _W (Winner).', en: 'Resolved issue with images for promos ending in _W (Winner).' }
    ]
  },
  {
    version: '5.0.22',
    date: '21 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes de DB2 y EX, y eliminación de la promo EX6-30_PR.', en: 'Added DB2 and EX variants, and removed the EX6-30_PR promo.' }
    ]
  },
  {
    version: '5.0.21',
    date: '21 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Actualizadas variantes de EB1 y DB1, añadiendo imágenes correctas para los PR y eliminando repeticiones', en: 'Updated EB1 and DB1 variants, adding correct images for PRs and removing repetitions.' }
    ]
  },
  {
    version: '5.0.20',
    date: '21 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Eliminadas promos de EB1 inexistentes y añadida la imagen de la promo EB1-22_PR03.', en: 'Removed some non-existent EB1 promos and added EB1-22_PR03 image.' }
    ]
  },
  {
    version: '5.0.19',
    date: '21 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Actualizadas variantes de TB1, eliminada promo inexistente de TB3 y corregidos los IDs de las cartas del set EB1.', en: 'Updated TB1 variants, removed non-existent TB3 promo, and fixed EB1 set card IDs.' }
    ]
  },
  {
    version: '5.0.18',
    date: '21 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Actualizada la lista de cartas baneadas y limitadas (efectivos desde el 3 de julio de 2026).', en: 'Updated the banned and limited cards list (effective July 3, 2026).' }
    ]
  },
  {
    version: '5.0.17',
    date: '20 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Restauradas las marcas de limitación y baneo que habían desaparecido por error de la interfaz.', en: 'Restored the limitation and ban marks that had mistakenly disappeared from the interface.' },
      { es: 'Añadidas las cartas limitadas a 1 copia en Fusion World.', en: 'Added the cards limited to 1 copy in Fusion World.' }
    ]
  },
  {
    version: '5.0.16',
    date: '20 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas imágenes para promos de BT19, BT21, BT22 y BT23, y eliminadas entradas redundantes.', en: 'Added images for BT19, BT21, BT22, and BT23 promos, and removed redundant entries.' }
    ]
  },
  {
    version: '5.0.15',
    date: '20 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas imágenes para promos de BT17 y BT18, y limpiezas menores en data.', en: 'Added images for BT17 and BT18 promos, and minor cleanups in data.' }
    ]
  },
  {
    version: '5.0.14',
    date: '20 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas imágenes para promos de BT14, BT15 y BT16.', en: 'Added images for BT14, BT15, and BT16 promos.' }
    ]
  },
  {
    version: '5.0.13',
    date: '20 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas imágenes para promos de BT11.', en: 'Added images for BT11 promos.' }
    ]
  },
  {
    version: '5.0.12',
    date: '20 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas imágenes para promos de BT9 y BT10.', en: 'Added images for BT9 and BT10 promos.' }
    ]
  },
  {
    version: '5.0.11',
    date: '20 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregida imagen de BT7-073_EP17, BT7-057_PR y añadida BT8-017_PR02.', en: 'Fixed BT7-073_EP17, BT7-057_PR images and added BT8-017_PR02.' }
    ]
  },
  {
    version: '5.0.10',
    date: '20 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregidas imágenes de promos de BT7.', en: 'Fixed BT7 promo images.' }
    ]
  },
  {
    version: '5.0.9',
    date: '20 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregidas imágenes de promos de BT6.', en: 'Fixed BT6 promo images.' }
    ]
  },
  {
    version: '5.0.8',
    date: '20 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregidas imágenes de promos de BT5 y añadida BT5-050_PR03.', en: 'Fixed BT5 promo images and added BT5-050_PR03.' }
    ]
  },
  {
    version: '5.0.7',
    date: '20 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregidas imágenes de promos de BT3.', en: 'Fixed BT3 promo images.' }
    ]
  },
  {
    version: '5.0.6',
    date: '20 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregida imagen de BT2-064_PR02.', en: 'Fixed BT2-064_PR02 image.' }
    ]
  },
  {
    version: '5.0.5',
    date: '20 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregidas varias promos y metadatos de BT1, y arreglado BT24-138 GDR.', en: 'Fixed several BT1 promos/metadata and fixed BT24-138 GDR.' }
    ]
  },
  {
    version: '5.0.4',
    date: '20 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregidas las imágenes de los Judge Packs 04 y 05, y ajustado el orden lógico dentro de sus sets base.', en: 'Fix Judge Packs 04 and 05 images and logic sort inside their expansion set.' }
    ]
  },
  {
    version: '5.0.3',
    date: '20 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas las cartas de los Judge Store y Event Packs 04 y 05 para Fusion World.', en: 'Added Judge Store and Event Packs 04 and 05 cards to Fusion World.' }
    ]
  },
  {
    version: '5.0.2',
    date: '15 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Nuevo tutorial interactivo para ayudar a los nuevos usuarios a familiarizarse con la app.', en: 'New interactive tutorial to help new users familiarize themselves with the app.' },
      { es: 'Añadidos Empty States visuales cuando no hay cartas en la colección o al buscar.', en: 'Added visual Empty States when there are no cards in the collection or searching.' }
    ]
  },
  {
    version: '5.0.1',
    date: '15 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadido botón de donaciones en el perfil para apoyar el proyecto mediante Ko-fi.', en: 'Added donation button in profile to support the project via Ko-fi.' },
      { es: 'Raffinada la lógica de filtros y opciones de versiones alternativas separando Fusion World y Masters.', en: 'Refined filtering logic and alternative versions choices separating Fusion World and Masters.' },
      { es: 'Corregida la etiqueta de secciones de color en el menú de filtros.', en: 'Fixed color section label in the filters menu.' }
    ]
  },
  {
    version: '5.0.0',
    date: '14 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: '¡Hito alcanzado! Catálogo de Fusion World completado al 100%.', en: 'Milestone reached! Fusion World catalog 100% complete.' },
      { es: 'Lanzamiento de la versión mayor 5.0.0 con todas las colecciones y variantes registradas.', en: 'Major version 5.0.0 launch with all collections and variants registered.' }
    ]
  },
  {
    version: '4.6.0',
    date: '13 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Implementado el sistema avanzado de origen de cartas con navegación inteligente al pack/set correspondiente.', en: 'Implemented advanced card origin system with smart navigation to the corresponding pack/set.' },
      { es: 'Mejorada la navegación en la sección de Colección, mostrando nombres descriptivos en lugar de identificadores técnicos.', en: 'Improved navigation in the Collection section, showing descriptive names instead of technical identifiers.' },
      { es: 'Añadida la subcategoría "Winner Release Event FB02" a Promos.', en: 'Added "Winner Release Event FB02" subcategory to Promos.' }
    ]
  },
  {
    version: '4.5.0',
    date: '13 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Nueva categoría "Ultimate Battle" añadida con subcategorías por años.', en: 'New "Ultimate Battle" category added with subcategories by year.' },
      { es: 'Añadidas las cartas de Ultimate Battle 2024 Vol.1 (Winner y Top 8).', en: 'Added Ultimate Battle 2024 Vol.1 cards (Winner and Top 8).' },
      { es: 'Mejorado el sistema de origen de las cartas para permitir navegación directa al pack correspondiente.', en: 'Improved card origin system to allow direct navigation to the corresponding pack.' }
    ]
  },
  {
    version: '4.4.0',
    date: '13 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas las cartas del Tournament Pack 02 (Normal y Winner) a Fusion World.', en: 'Added Tournament Pack 02 cards (Normal and Winner) to Fusion World.' },
      { es: 'Movida la carta de Ganador de Son Gohan (Release Event FB02) a la categoría de Promos.', en: 'Moved Son Gohan Winner card (Release Event FB02) to the Promos category.' },
      { es: 'Mejorada la visualización del origen de obtención en el detalle de las cartas (Tournament, Championship, Playmat, Anniversary).', en: 'Improved display of card origin in card details (Tournament, Championship, Playmat, Anniversary).' }
    ]
  },
  {
    version: '4.3.0',
    date: '13 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas nuevas categorías a Fusion World: Sleeves, Premium Card Collection, Cases, Serial Cards y Accessories.', en: 'Added new categories to Fusion World: Sleeves, Premium Card Collection, Cases, Serial Cards, and Accessories.' },
      { es: 'Actualizados los fondos de las categorías principales con imágenes de producto en alta calidad.', en: 'Updated main category backgrounds with high-quality product images.' },
      { es: 'Corregidas las imágenes de las Premium Card Collection 01 y 02 con las versiones oficiales correctas.', en: 'Fixed images for Premium Card Collection 01 and 02 with the correct official versions.' },
      { es: 'Base de datos de Fusion World actualizada con las últimas cartas reveladas.', en: 'Fusion World database updated with the latest revealed cards.' }
    ]
  },
  {
    version: '4.2.1',
    date: '9 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Optimizaciones críticas de Firestore para reducir el consumo de cuota de lectura.', en: 'Critical Firestore optimizations to reduce read quota consumption.' },
      { es: 'Implementado sistema de caché persistente (IndexedDB) para mejorar la velocidad y ahorrar datos.', en: 'Implemented persistent cache (IndexedDB) to improve speed and save data.' },
      { es: 'Denormalización de estadísticas de usuario para un ranking más eficiente.', en: 'User stats denormalization for more efficient rankings.' }
    ]
  },
  {
    version: '4.2.0',
    date: '8 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Implementado filtro de propiedad (Tengo / No tengo) en todas las vistas.', en: 'Implemented ownership filter (Owned / Not Owned) across all views.' },
      { es: 'Optimización de filtros en la pestaña de búsqueda.', en: 'Filter optimization in the search tab.' }
    ]
  },
  {
    version: '4.1.11',
    date: '8 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Implementado formato apaisado (landscape) especial para Playmats en todas las vistas.', en: 'Implemented special landscape format for Playmats across all views.' },
      { es: 'Añadidos los Playmats oficiales a la base de datos de cartas.', en: 'Added official Playmats to the card database.' }
    ]
  },
  {
    version: '4.1.10',
    date: '8 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Actualizada la imagen del Playmat 40th Anniversary y optimizada la navegación de Playmats.', en: 'Updated 40th Anniversary Playmat image and optimized Playmats navigation.' },
      { es: 'Acceso directo al listado de Playmats habilitado desde el menú principal.', en: 'Direct access to Playmats list enabled from the main menu.' }
    ]
  },
  {
    version: '4.1.9',
    date: '8 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadido el nuevo Playmat oficial del 40 aniversario (40th Anniversary ver.) y habilitada la categoría de Playmats.', en: 'Added the new official 40th Anniversary Playmat and enabled the Playmats category.' }
    ]
  },
  {
    version: '4.1.8',
    date: '8 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Nuevas imágenes de fondo para las expansiones ST01 (Starter Deck) y FB10 (Ultimate Squad).', en: 'New background images for ST01 (Starter Deck) and FB10 (Ultimate Squad) expansions.' }
    ]
  },
  {
    version: '4.1.7',
    date: '8 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas ilustraciones para cartas promocionales FB06, FB07 y FB08 en Fusion World.', en: 'Added artworks for FB06, FB07, and FB08 promotional cards in Fusion World.' },
      { es: 'Nuevos enlaces directos para variantes de Goku Black, Kefla y Son Goku (Ultra Instinct).', en: 'New direct links for Goku Black, Kefla, and Son Goku (Ultra Instinct) variants.' }
    ]
  },
  {
    version: '4.1.6',
    date: '8 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Actualizadas múltiples ilustraciones de cartas promocionales FB05 en Fusion World.', en: 'Updated multiple FB05 promotional card artworks in Fusion World.' },
      { es: 'Corregidos enlaces de imágenes para variantes específicas de Goku, Vegeta y otros líderes.', en: 'Fixed image links for specific variants of Goku, Vegeta, and other leaders.' }
    ]
  },
  {
    version: '4.1.5',
    date: '8 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Optimizado el acceso a Box en Fusion World: ahora redirige directamente al listado.', en: 'Optimized access to Box in Fusion World: now redirects directly to the list.' },
      { es: 'Ajustes finales en la lógica de Energy Markers y sus imágenes predeterminadas.', en: 'Final adjustments to Energy Markers logic and their default images.' }
    ]
  },
  {
    version: '4.1.4',
    date: '8 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidos Energy Markers de Fusion World (E01, E02, E03) y múltiples versiones alternativas.', en: 'Added Fusion World Energy Markers (E01, E02, E03) and multiple alternative versions.' },
      { es: 'Implementada imagen de reserva (fallback) para Energy Markers en Fusion y Masters.', en: 'Implemented fallback image for Energy Markers in Fusion and Masters.' },
      { es: 'Actualizadas imágenes especiales para marcadores de eventos y promocionales.', en: 'Updated special images for event and promotional markers.' }
    ]
  },
  {
    version: '4.1.3',
    date: '8 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Activada la categoría de Energy Markers en la sección de Fusion World.', en: 'Activated the Energy Markers category in the Fusion World section.' },
      { es: 'Listado completo de Energy Markers disponibles (E01-01 a E-147) con versiones alternativas ya accesible.', en: 'Full list of available Energy Markers (E01-01 to E-147) with alternative versions now accessible.' }
    ]
  },
  {
    version: '4.1.1',
    date: '8 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregida la ruta de la imagen para la carta promocional FB01-049_A_FB03, asegurando que se muestre la versión correcta (p3).', en: 'Fixed the image path for celebratory card FB01-049_A_FB03, ensuring the correct version (p3) is displayed.' },
      { es: 'Revisiones aplicadas a las URLs de los banners de los sets FB05 a FB08 para mejorar la fiabilidad de carga.', en: 'Applied revisions to the banner URLs for sets FB05 to FB08 to improve loading reliability.' },
      { es: 'Ajustada la lógica de sufijos para todas las reimpresiones de Fusion World.', en: 'Adjusted suffix logic for all Fusion World reprints.' }
    ]
  },
  {
    version: '4.1.0',
    date: '8 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Mejorada la lógica de carga de imágenes para Fusion World, garantizando que todas las versiones promocionales y reimpresiones se muestren correctamente mediante un sistema de overrides unificado.', en: 'Improved image loading logic for Fusion World, ensuring all promotional and reprint versions display correctly via a unified overrides system.' },
      { es: 'Añadido soporte para nuevas imágenes de alta calidad de Energy Markers y verificada la integración con TCGPlayer.', en: 'Added support for new high-quality Energy Marker images and verified TCGPlayer integration.' },
      { es: 'Mejoras de estabilidad general en el mapeo de imágenes de cartas para las colecciones Masters y Fusion World.', en: 'General stability improvements in card image mapping for both Masters and Fusion World collections.' }
    ]
  },
  {
    version: '4.0.0',
    date: '7 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: '¡Lanzamiento oficial de Dragon Ball Super Card Game Fusion World para todos los usuarios!', en: 'Official release of Dragon Ball Super Card Game Fusion World for all users!' },
      { es: 'Nuevo selector de juego al inicio: elige entre Masters y Fusion World cada día.', en: 'New game selector on startup: choose between Masters and Fusion World every day.' },
      { es: 'Liberada la colección de Fusion World (anteriormente en fase de pruebas).', en: 'Released Fusion World collection (previously in testing phase).' }
    ]
  },
  {
    version: '3.3.4',
    date: '5 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Modificados los filtros para permitir la selección múltiple de rarezas simultáneamente.', en: 'Modified filters to allow multiple rarity selections simultaneously.' }
    ]
  },
  {
    version: '3.3.3',
    date: '5 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Desactivado el menú contextual nativo en móviles para mejorar la experiencia de selección múltiple al mantener pulsado.', en: 'Disabled native context menu on mobile to improve long-press multi-select experience.' }
    ]
  },
  {
    version: '3.3.2',
    date: '5 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Optimizado el tiempo de respuesta de la pulsación larga (500ms) y eliminada la necesidad de mover el cursor para activar la selección.', en: 'Optimized long-press response time (500ms) and removed the need to move the cursor to activate selection.' }
    ]
  },
  {
    version: '3.3.1',
    date: '5 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Refinada la visualización en selección múltiple: las cartas no obtenidas permanecen en blanco y negro si no están seleccionadas para facilitar la identificación de faltantes.', en: 'Refined multi-select visualization: unowned cards stay in black and white if not selected to make missing ones easier to spot.' }
    ]
  },
  {
    version: '3.3.0',
    date: '5 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Implementado sistema de selección múltiple manteniendo pulsada una carta.', en: 'Implemented multi-selection system by long-pressing a card.' },
      { es: 'Añadida barra de acciones masivas para actualizar inventario en lote.', en: 'Added bulk action bar for batch inventory updates.' },
      { es: 'Permite seleccionar cantidad masiva en el modo de perfil jugador.', en: 'Allows bulk quantity selection in player profile mode.' }
    ]
  },
  {
    version: '3.2.6',
    date: '5 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregido el conteo total de cartas Leader Rare (_SLR) en las estadísticas.', en: 'Fixed total count of Leader Rare cards (_SLR) in statistics.' },
      { es: 'Actualizada la lógica de cartas alternativas para incluir SLR como base.', en: 'Updated alternative card logic to include SLR as base.' }
    ]
  },
  {
    version: '3.2.5',
    date: '5 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Traducción de los nombres de colores en estadísticas y filtros.', en: 'Translation of color names in statistics and filters.' },
      { es: 'Corregido el conteo de estadísticas para cartas Leader Rare (_SLR).', en: 'Fixed statistics counting for Leader Rare cards (_SLR).' },
      { es: 'Eliminada la rareza inexistente EP12 de las estadísticas.', en: 'Removed non-existent rarity EP12 from statistics.' }
    ]
  },
  {
    version: '3.2.4',
    date: '5 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Eliminada la carta duplicada EX13-30_PR del catálogo.', en: 'Removed duplicate card EX13-30_PR from the catalog.' }
    ]
  },
  {
    version: '3.2.3',
    date: '5 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Sincronización persistente de preferencias (idioma y tipo de coleccionista) en la nube: ahora tus ajustes se mantienen entre dispositivos y sesiones al iniciar sesión.', en: 'Persistent cloud synchronization of preferences (language and collector type): your settings now remain consistent across devices and sessions when logging in.' },
      { es: 'Optimización del flujo de onboarding para evitar repeticiones innecesarias.', en: 'Optimized onboarding flow to avoid unnecessary repetitions.' }
    ]
  },
  {
    version: '3.2.2',
    date: '5 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Migración masiva de imágenes de fondo al directorio local (/public) para garantizar su correcta visualización.', en: 'Mass migration of background images to the local directory (/public) to guarantee correct display.' },
      { es: 'Normalizados nombres de archivos (eliminando espacios) para mayor compatibilidad con navegadores.', en: 'Normalized filenames (removing spaces) for better browser compatibility.' }
    ]
  },
  {
    version: '3.2.1',
    date: '5 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregida la consistencia del número de versión en la interfaz y el sistema de actualización.', en: 'Fixed version number consistency in the UI and update system.' }
    ]
  },
  {
    version: '3.2.0',
    date: '5 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas imágenes de fondo personalizadas para todos los Starter Decks (SD1-SD23) y Expert Decks (XD1-XD3).', en: 'Added custom background images for all Starter Decks (SD1-SD23) and Expert Decks (XD1-XD3).' },
      { es: 'Incorporadas ilustraciones temáticas para las categorías de coleccionismo: Merit Cards, Energy Markers, Serial Cards y Tokens.', en: 'Incorporated thematic illustrations for collectible categories: Merit Cards, Energy Markers, Serial Cards, and Tokens.' },
      { es: 'Ajustada la posición de los fondos (60%) para una mejor visibilidad del arte en dispositivos móviles y escritorio.', en: 'Adjusted background position (60%) for better artwork visibility on mobile and desktop devices.' }
    ]
  },
  {
    version: '3.1.0',
    date: '4 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'La aplicación ha sido renombrada oficialmente a DBSCG Masters Tracker.', en: 'The application has been officially renamed to DBSCG Masters Tracker.' },
      { es: 'Limpieza masiva de cartas promocionales duplicadas e incorrectas en la sección Promos.', en: 'Massive cleanup of duplicate and incorrect promotional cards in the Promos section.' },
      { es: 'Añadidas imágenes de alta calidad para las promos P-514, P-515, P-516 y el rango P-588 a P-592.', en: 'Added high-quality images for promos P-514, P-515, P-516 and the range P-588 to P-592.' },
      { es: 'Eliminados rangos de cartas promocionales que aún no han sido lanzadas para mantener la integridad de los datos.', en: 'Removed promotional card ranges that have not yet been released to maintain data integrity.' }
    ]
  },
  {
    version: '3.0.0',
    date: '2 de mayo de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Versión 3.0.0 establecida tras la reestructuración completa y correcta inclusión de las versiones promocionales (Event Packs y Judge Packs) integradas numéricamente junto a sus versiones base dentro de cada set, eliminando duplicados.', en: 'Version 3.0.0 established after the complete restructuring and correct inclusion of promotional versions (Event Packs and Judge Packs) numerically integrated next to their base versions within each set, eliminating duplicates.' }
    ]
  },
  {
    version: '2.9.8',
    date: '30 de abril de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Actualizadas las imágenes de los ENERGY MARKERS con URLs de alta calidad de TCGPlayer.', en: 'Updated ENERGY MARKERS images with high-quality URLs from TCGPlayer.' }
    ]
  },
  {
    version: '2.9.7',
    date: '30 de abril de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Nueva categoría de coleccionismo: ENERGY MARKERS. Incluye listado completo M-01 a M-53 con sus imágenes correspondientes.', en: 'New collection category: ENERGY MARKERS. Includes complete list M-01 to M-53 with corresponding images.' }
    ]
  },
  {
    version: '2.9.6',
    date: '30 de abril de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Reducido el tamaño de fuente de los títulos de los sets para un diseño más estilizado y compacto.', en: 'Reduced set title font size for a more stylized and compact design.' }
    ]
  },
  {
    version: '2.9.5',
    date: '30 de abril de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Mejorada la interfaz de las categorías: nombres de sets siempre alineados a la izquierda y eliminación de subtítulos redundantes.', en: 'Improved category interface: set names always left-aligned and removal of redundant subtitles.' }
    ]
  },
  {
    version: '2.9.4',
    date: '30 de abril de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'El aviso a la comunidad ahora se muestra una vez por semana. Mejoras en la navegación y scroll del modal en dispositivos móviles.', en: 'Community notice now appears once a week. Improved modal navigation and scrolling on mobile devices.' }
    ]
  },
  {
    version: '2.9.3',
    date: '30 de abril de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregida la alineación de los nombres de los sets (siempre a la izquierda) y eliminados los subtítulos redundantes en las listas de expansiones.', en: 'Fixed set names alignment (always left-aligned) and removed redundant sub-titles in expansion lists.' }
    ]
  },
  {
    version: '2.9.2',
    date: '30 de abril de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Eliminadas las cartas con el sufijo genérico _JP que estaban duplicadas respecto a sus versiones en Judge Packs específicos (ej. _JP07).', en: 'Removed cards with the generic _JP suffix that were duplicates of their specific Judge Pack versions (e.g. _JP07).' }
    ]
  },
  {
    version: '2.9.1',
    date: '30 de abril de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Eliminadas las cartas con el sufijo genérico _EP que estaban duplicadas respecto a sus versiones en Event Packs específicos (ej. _EP03).', en: 'Removed cards with the generic _EP suffix that were duplicates of their specific Event Pack versions (e.g. _EP03).' },
      { es: 'Añadida navegación directa haciendo click en el apartado "Incluida en el set" del detalle de cada carta.', en: 'Added direct navigation by clicking the "Included in set" section in the card detail modal.' }
    ]
  },
  {
    version: '2.9.0',
    date: '30 de abril de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas Merit Cards como nueva categoría de coleccionismo: 22 cartas exclusivas de eventos añadidas al listado.', en: 'Added Merit Cards as a new collectible category: 22 event-exclusive cards added to the list.' }
    ]
  },
  {
    version: '2.8.1',
    date: '30 de abril de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Eliminadas cartas duplicadas de la sección Promos que ya estaban disponibles en Event Packs y Judge Packs.', en: 'Removed duplicate cards from Promos section that were already available in Event Packs and Judge Packs.' }
    ]
  },
  {
    version: '2.8.0',
    date: '30 de abril de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidos Tokens como nueva categoría de coleccionismo con todas sus variantes (Tokens de Campeonato, etc).', en: 'Added Tokens as a new collectible category with all their variants (Championship Tokens, etc).' },
      { es: 'Añadidos Judge Packs 16, 17 y 18 con todas sus variantes promocionales de arte alternativo.', en: 'Added Judge Packs 16, 17, and 18 with all their alternate art promo variants.' },
      { es: 'Reorganizadas las cartas de arte alternativo correspondientes a los paquetes de torneos para mantener la consistencia.', en: 'Reorganized alternate art cards corresponding to tournament packs to maintain consistency.' }
    ]
  },
  {
    version: '2.1.05',
    date: '25 de abril de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Actualizada la lista de cartas baneadas con más de 60 nuevas incorporaciones.', en: 'Updated the banned cards list with over 60 new entries.' },
      { es: 'Corregidos estados legales que pasaron de Errata/Limitada a Baneada.', en: 'Corrected legal statuses that changed from Errata/Limited to Banned.' }
    ]
  },
  {
    version: '2.1.04',
    date: '25 de abril de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadida referencia oficial para cartas baneadas y limitadas.', en: 'Added official reference for banned and limited cards.' }
    ]
  },
  {
    version: '2.1.03',
    date: '25 de abril de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregido el estado legal de la última tanda de cartas a "Limitadas" (1 copia).', en: 'Corrected legal status of the latest batch of cards to "Limited" (1 copy).' },
      { es: 'Mantenida la infraestructura para futuros baneos en formato BO1.', en: 'Maintained infrastructure for future BO1 format bans.' }
    ]
  },
  {
    version: '2.1.02',
    date: '25 de abril de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadido el estado legal "Baneada (BO1)" y listado de cartas baneadas en este formato.', en: 'Added "Banned (BO1)" legal status and list of banned cards for this format.' },
      { es: 'Actualizada la lista de cartas con restricciones legales.', en: 'Updated the list of cards with legal restrictions.' }
    ]
  },
  {
    version: '2.1.01',
    date: '25 de abril de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Nuevo formato de versión implementado (2.1.01).', en: 'New version format implemented (2.1.01).' },
      { es: 'Eliminado el correo electrónico del ranking de coleccionistas para mayor privacidad.', en: 'Removed email from collectors ranking for better privacy.' },
      { es: 'Solucionado el error de notificaciones repetitivas en logros de set (ej. SD10).', en: 'Fixed repetitive notification bug in set achievements (e.g., SD10).' },
      { es: 'Corregida la imagen oficial de la carta BT24-063_SPR.', en: 'Corrected official image for card BT24-063_SPR.' },
      { es: 'Optimización de la limpieza de logros obsoletos en la base de datos.', en: 'Optimization of obsolete achievement cleanup in the database.' }
    ]
  },
  {
    version: '2.1.00',
    date: '25 de abril de 2026',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregido error de persistencia en notificaciones de logros.', en: 'Fixed persistence bug in achievement notifications.' },
      { es: 'Corrección de imagen para la carta BT24-063_SPR.', en: 'Image fix for card BT24-063_SPR.' },
      { es: 'Mejorada la sincronización de logros entre sesiones.', en: 'Improved achievement synchronization between sessions.' }
    ]
  },
  {
    version: '2.0.0',
    date: '24 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: '¡Versión 2.0! Completada la integración de todas las variantes oficiales (PR, SPR, etc.) detectadas en la web oficial.', en: 'Version 2.0! Completed integration of all official variants (PR, SPR, etc.) detected from the official website.' },
      { es: 'Añadidas más de 400 nuevas versiones de cartas de productos especiales (SD, XD, TB, DB, EB, EX).', en: 'Added over 400 new card versions from special products (SD, XD, TB, DB, EB, EX).' }
    ]
  },
  {
    version: '1.9.7',
    date: '24 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes PR de BT26 y BT27: 33 nuevas versiones añadidas.', en: 'Added PR variants for BT26 and BT27: 33 new versions added.' }
    ]
  },
  {
    version: '1.9.6',
    date: '24 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes PR y SPR de BT25 Legend of the Dragon Balls: 26 nuevas versiones añadidas.', en: 'Added PR and SPR variants for BT25 Legend of the Dragon Balls: 26 new versions added.' }
    ]
  },
  {
    version: '1.9.5',
    date: '24 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes PR y SPR de BT24 Beyond Evolution: 95 nuevas versiones añadidas.', en: 'Added PR and SPR variants for BT24 Beyond Evolution: 95 new versions added.' }
    ]
  },
  {
    version: '1.9.4',
    date: '24 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes PR de BT23 Perfect Combination: 10 nuevas versiones añadidas.', en: 'Added PR variants for BT23 Perfect Combination: 10 new versions added.' }
    ]
  },
  {
    version: '1.9.3',
    date: '24 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes PR de BT22 Critical Blow: 21 nuevas versiones añadidas.', en: 'Added PR variants for BT22 Critical Blow: 21 new versions added.' }
    ]
  },
  {
    version: '1.9.2',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes PR de BT21 Wild Resurgence: 17 nuevas versiones añadidas.', en: 'Added PR variants for BT21 Wild Resurgence: 17 new versions added.' }
    ]
  },
  {
    version: '1.9.1',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes PR de BT20 Power Absorbed: 78 nuevas versiones añadidas al catálogo.', en: 'Added PR variants for BT20 Power Absorbed: 78 new versions added to the catalog.' }
    ]
  },
  {
    version: '1.9.0',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes PR y SPR de BT19 Fighter’s Ambition: 18 nuevas versiones añadidas.', en: 'Added PR and SPR variants for BT19 Fighter’s Ambition: 18 new versions added.' }
    ]
  },
  {
    version: '1.8.9',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes PR y SPR de BT18 Dawn of the Z-Legends: 31 nuevas versiones añadidas.', en: 'Added PR and SPR variants for BT18 Dawn of the Z-Legends: 31 new versions added.' }
    ]
  },
  {
    version: '1.8.8',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes PR y SPR de BT17 Ultimate Fusion: 14 nuevas versiones añadidas.', en: 'Added PR and SPR variants for BT17 Ultimate Fusion: 14 new versions added.' }
    ]
  },
  {
    version: '1.8.7',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes PR y SPR de BT16 Realm of the Gods: 19 nuevas versiones añadidas.', en: 'Added PR and SPR variants for BT16 Realm of the Gods: 19 new versions added.' }
    ]
  },
  {
    version: '1.8.6',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes Promo (Alter) y SPR de BT15: 9 nuevas versiones añadidas al catálogo.', en: 'Added BT15 Promo variants (Alter) and SPRs: 9 new versions added to the catalog.' }
    ]
  },
  {
    version: '1.8.5',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes Promo (Alter) de BT14: 14 nuevas versiones añadidas al catálogo.', en: 'Added BT14 Promo variants (Alter): 14 new versions added to the catalog.' }
    ]
  },
  {
    version: '1.8.4',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes Promo (Alter) de BT13: 15 nuevas versiones añadidas al catálogo.', en: 'Added BT13 Promo variants (Alter): 15 new versions added to the catalog.' }
    ]
  },
  {
    version: '2.7.1',
    date: '29 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Diseño de cartas más moderno con bordes menos redondeados.', en: 'More modern card design with less rounded corners.' },
      { es: 'Eliminada sincronización manual; ahora el ranking se actualiza al instante.', en: 'Manual sync removed; ranking now updates instantly.' },
      { es: 'Limpieza de herramientas administrativas en el perfil.', en: 'Cleaned up administrative tools in profile.' }
    ]
  },
  {
    version: '2.7.0',
    date: '28 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidos Event Packs 13, 14, 15, 16, 17 y 18 con todas sus variantes promocionales.', en: 'Added Event Packs 13, 14, 15, 16, 17, and 18 with all their promo variants.' }
    ]
  },
  {
    version: '2.6.0',
    date: '27 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Actualizado Event Pack 11 con 10 nuevas cartas promocionales.', en: 'Updated Event Pack 11 with 10 new promo cards.' }
    ]
  },
  {
    version: '2.5.0',
    date: '27 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadido Event Pack 12 con 17 nuevas cartas promocionales.', en: 'Added Event Pack 12 with 17 new promo cards.' }
    ]
  },
  {
    version: '2.4.0',
    date: '27 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadido Event Pack 11 con la nueva carta promocional SS4 Vegeta.', en: 'Added Event Pack 11 with the new SS4 Vegeta promo card.' }
    ]
  },
  {
    version: '2.3.0',
    date: '27 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadido Event Pack 10 con 10 nuevas cartas promocionales.', en: 'Added Event Pack 10 with 10 new promo cards.' },
      { es: 'Corregido error de filtrado en las pestañas de Event Packs 08, 09 y 10.', en: 'Fixed filtering bug in Event Packs 08, 09, and 10 tabs.' }
    ]
  },
  {
    version: '2.2.0',
    date: '27 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Actualizada la lógica de progreso global: ahora el 100% solo se alcanza si se tienen todas las versiones físicas (incluyendo variantes y SPRs).', en: 'Updated global progress logic: 100% is now only reached if all physical versions (including variants and SPRs) are owned.' },
      { es: 'Añadido selector de idioma persistente para nuevos usuarios.', en: 'Added persistent language selector for new users.' },
      { es: 'Corregida la procedencia y el etiquetado de los Event Packs 08 y 09.', en: 'Fixed sourcing and tagging for Event Packs 08 and 09.' }
    ]
  },
  {
    version: '1.8.3',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes Promo (Alter) de BT12: 11 nuevas versiones añadidas al catálogo.', en: 'Added BT12 Promo variants (Alter): 11 new versions added to the catalog.' }
    ]
  },
  {
    version: '1.8.2',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes Promo (Alter) de BT10 y BT11: 56 nuevas versiones añadidas al catálogo.', en: 'Added BT10 & BT11 Promo variants (Alter): 56 new versions added to the catalog.' }
    ]
  },
  {
    version: '1.8.1',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes Promo (Alter) de BT9: 11 nuevas versiones añadidas al catálogo.', en: 'Added BT9 Promo variants (Alter): 11 new versions added to the catalog.' }
    ]
  },
  {
    version: '1.8.0',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadido soporte para variantes Promo de BT8 Malicious Machinations.', en: 'Added support for BT8 Malicious Machinations Promo variants.' }
    ]
  },
  {
    version: '1.7.9',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes Promo (Alter) de BT7: 115 nuevas versiones añadidas al catálogo.', en: 'Added BT7 Promo variants (Alter): 115 new versions added to the catalog.' }
    ]
  },
  {
    version: '1.7.8',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes Promo (Alter) de BT6: 70 nuevas versiones añadidas al catálogo.', en: 'Added BT6 Promo variants (Alter): 70 new versions added to the catalog.' }
    ]
  },
  {
    version: '1.7.7',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes Promo (Alter) de BT5: 21 nuevas versiones añadidas al catálogo.', en: 'Added BT5 Promo variants (Alter): 21 new versions added to the catalog.' }
    ]
  },
  {
    version: '1.7.6',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes Promo (Alter) de BT4: 17 nuevas versiones añadidas al catálogo.', en: 'Added BT4 Promo variants (Alter): 17 new versions added to the catalog.' }
    ]
  },
  {
    version: '1.7.5',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregida errata en número de carta: BT3-063_PR2 ahora es BT3-063_PR02.', en: 'Corrected card number typo: BT3-063_PR2 is now BT3-063_PR02.' }
    ]
  },
  {
    version: '1.7.4',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes Promo (Alter) de BT3: 22 nuevas versiones añadidas al catálogo.', en: 'Added BT3 Promo variants (Alter): 22 new versions added to the catalog.' }
    ]
  },
  {
    version: '1.7.3',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregidas y añadidas variantes Promo (Alter) de BT2: BT2-039_PR integrada correctamente.', en: 'Corrected and added BT2 Promo variants (Alter): BT2-039_PR correctly integrated.' }
    ]
  },
  {
    version: '1.7.2',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Eliminada información automática de promociones a petición del usuario', en: 'Removed automatic promo information per user request' }
    ]
  },
  {
    version: '1.7.1',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregida P-002: eliminada nota regional que solo aplica a P-001', en: 'Fixed P-002: removed regional note only applying to P-001' },
      { es: 'Refinado formato oficial: añadido prefijo \"PR CARD\" a todas las notas', en: 'Refined official format: added \"PR CARD\" prefix to all notes' },
      { es: 'Ajustada precisión en packs promocionales y dash packs de todas las series', en: 'Adjusted precision in promo packs and dash packs for all series' }
    ]
  },
  {
    version: '1.7.0',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Sincronización estricta de procedencia con la web oficial (campo Notes)', en: 'Strict synchronization of source origin with the official website (Notes field)' },
      { es: 'Corregida la procedencia de P-001 a P-600 con datos reales paso a paso', en: 'Fixed source origin for P-001 to P-600 with real step-by-step data' },
      { es: 'Añadidas notas específicas de regiones (ej. Latin America para P-001)', en: 'Added region-specific notes (e.g. Latin America for P-001)' }
    ]
  },
  {
    version: '1.6.0',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Sistema de procedencia de cartas: Ahora puedes ver el producto original de donde proviene cada carta (Tournament Pack, Dash Pack, etc.).', en: 'Card source system: You can now see the original product where each card comes from (Tournament Pack, Dash Pack, etc.).' },
      { es: 'Enriquecimiento de metadatos para más de 700 cartas promocionales y todos los sets principales.', en: 'Metadata enrichment for over 700 promo cards and all main sets.' }
    ]
  },
  {
    version: '1.5.0',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Sistema de efectos de brillo (Foil) mejorado y progresivo según la rareza de la carta (R, SR, SPR, SCR, GDR).', en: 'Improved and progressive foil effects based on card rarity (R, SR, SPR, SCR, GDR).' }
    ]
  },
  {
    version: '1.4.0',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Ampliación de la colección BT1: Añadidas variantes Promo de BT1-109 y BT1-110.', en: 'BT1 collection expansion: Added Promo variants for BT1-109 and BT1-110.' }
    ]
  },
  {
    version: '1.3.9',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes Promo BT1-107_PR y BT1-107_PR02.', en: 'Added BT1-107_PR and BT1-107_PR02 Promo variants.' }
    ]
  },
  {
    version: '1.3.8',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes Promo de BT1: BT1-069_PR, BT1-079_PR, BT1-080_PR/02 y BT1-100_PR.', en: 'Added BT1 Promo variants: BT1-069_PR, BT1-079_PR, BT1-080_PR/02 and BT1-100_PR.' }
    ]
  },
  {
    version: '1.3.7',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Eliminadas las referencias a precios y valores de mercado del tracker.', en: 'Removed all price and market value references from the tracker.' }
    ]
  },
  {
    version: '1.3.6',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Corregidos datos de BT1: Eliminada variante SPR inexistente de Beerus (BT1-041).', en: 'Fixed BT1 data: Removed non-existent Beerus SPR (BT1-041).' }
    ]
  },
  {
    version: '1.3.5',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Actualización visual y de identidad para un logro secreto.', en: 'Visual and identity update for a secret achievement.' }
    ]
  },
  {
    version: '1.3.4',
    date: '23 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Nuevo logro secreto para coleccionistas de variantes.', en: 'New secret achievement for variant collectors.' }
    ]
  },
  {
    version: '1.3.3',
    date: '22 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Eliminado filtro por coste de energía por errores en los datos.', en: 'Removed energy cost filter due to data inaccuracies.' }
    ]
  },
  {
    version: '1.3.2',
    date: '22 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Implementado filtro por coste de energía (comenzando por BT1).', en: 'Implemented energy cost filter (starting with BT1).' },
      { es: 'Añadidos datos de coste de energía a la colección Galactic Battle (BT1).', en: 'Added energy cost data to Galactic Battle collection (BT1).' }
    ]
  },
  {
    version: '1.3.1',
    date: '22 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Actualizado estado legal de Senzu Bean (Errata) y añadidas variantes de Whis\'s Coercion.', en: 'Updated Senzu Bean legal status (Errata) and added Whis\'s Coercion variants.' },
      { es: 'Inclusión de metadatos de obtención para las nuevas promos de BT1.', en: 'Included acquisition metadata for new BT1 promos.' }
    ]
  },
  {
    version: '1.3.0',
    date: '22 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Expansión masiva de la base de datos promocional de BT1 (Champa, Piccolo, Cabba, Objection, Senzu).', en: 'Massive BT1 promo database expansion (Champa, Piccolo, Cabba, Objection, Senzu).' },
      { es: 'Actualización de estados legales y metadatos de obtención para cartas clásicas.', en: 'Updated legal status and acquisition metadata for classic cards.' },
      { es: 'Ajustes en la iconografía de logros de comunidad.', en: 'Adjustments to community achievement iconography.' }
    ]
  },
  {
    version: '1.2.9',
    date: '22 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Mejorada la búsqueda de cartas permitiendo omitir guiones y caracteres especiales en los códigos.', en: 'Improved card search allowing users to omit hyphens and special characters in codes.' },
      { es: 'Normalización de búsqueda para mayor flexibilidad en nombres y números de carta.', en: 'Search normalization for greater flexibility in names and card numbers.' }
    ]
  },
  {
    version: '1.2.8',
    date: '22 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidas variantes promo de BT1-005 (Champa) con metadatos específicos.', en: 'Added BT1-005 (Champa) promo variants with specific metadata.' },
      { es: 'Actualización de la base de datos de cartas licenciadas.', en: 'Updated licensed card database.' }
    ]
  },
  {
    version: '1.2.7',
    date: '22 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Actualización del sistema de gestión de activos y optimización de versiones.', en: 'Asset management system update and version optimization.' },
      { es: 'Añadidos nuevos trofeos ocultos al sistema de logros.', en: 'Added new hidden trophies to the achievement system.' }
    ]
  },
  {
    version: '1.2.6',
    date: '22 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Refactorización de la interfaz de estados legales.', en: 'Refactored legal status interface.' },
      { es: 'Implementación de indicadores visuales (dots) en miniaturas de cartas.', en: 'Implemented visual status indicators (dots) on card thumbnails.' },
      { es: 'Añadidos filtros avanzados por estado legal (Baneada, Limitada, Errata).', en: 'Added advanced filters by legal status (Banned, Limited, Errata).' }
    ]
  },
  {
    version: '1.2.5',
    date: '22 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Implementación de metadatos por expansión (BT1: Galactic Battle).', en: 'Implemented set metadata system (BT1: Galactic Battle).' },
      { es: 'Visualización de legalidad y fechas de lanzamiento en el visor de detalles.', en: 'Legal status and release date visualization in details viewer.' }
    ]
  },
  {
    version: '1.2.4',
    date: '22 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Unificación de base de datos para estados legales y fechas.', en: 'Unified database for legal status and dates.' },
      { es: 'Mejoras en la consistencia de metadatos globales.', en: 'Global metadata consistency improvements.' }
    ]
  },
  {
    version: '1.2.3',
    date: '22 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Añadidos activos visuales para logros de colección avanzada.', en: 'Added visual assets for advanced collection achievements.' },
      { es: 'Correcciones menores en la visualización de iconos.', en: 'Minor icon visualization fixes.' }
    ]
  },
  {
    version: '1.2.2',
    date: '22 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Actualización de iconos del sistema de logros generales.', en: 'General achievement system icon updates.' },
      { es: 'Optimización de carga de recursos estáticos.', en: 'Static asset loading optimization.' }
    ]
  },
  {
    version: '1.2.1',
    date: '21 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Mejoras en el rendimiento de los filtros de búsqueda.', en: 'Search filter performance improvements.' },
      { es: 'Sincronización optimizada con Firestore para inventarios grandes.', en: 'Optimized Firestore sync for large inventories.' }
    ]
  },
  {
    version: '1.2.0',
    date: '20 de abril, 2024',
    changes: [
      { es: 'Los sets Collector\'s Selection ahora se consideran completos al 100% con 1 sola copia por carta, tanto en modo Coleccionista como en modo Jugador.', en: 'Collector\'s Selection sets are now considered 100% complete with just 1 copy per card, in both Collector and Player modes.' },
      { es: 'Eliminada la carta BT16-005_PR.', en: 'Removed card BT16-005_PR.' },
      { es: 'Eliminada la carta BT13-012_PR.', en: 'Removed card BT13-012_PR.' },
      { es: 'Lanzamiento del nuevo sistema de Logros y Títulos.', en: 'Launch of the new Achievement and Titles system.' },
      { es: 'Nueva vista de estadísticas detalladas por rareza y color.', en: 'New detailed statistics view by rarity and color.' },
      { es: 'Rediseño del panel de perfil de usuario.', en: 'User profile panel redesign.' }
    ]
  }
];
