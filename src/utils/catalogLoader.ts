// Lazy catalog data loader by game format (Masters vs Fusion World).
// Keeps all src/data/*.ts files 100% untouched while preventing them from
// blocking the landing page or downloading the inactive format.

const rawCatalogCache: Partial<Record<'masters' | 'fusion', string>> = {};
const inflightLoads: Partial<Record<'masters' | 'fusion', Promise<string>>> = {};

export async function loadRawCatalogData(gameType: 'masters' | 'fusion'): Promise<string> {
  if (rawCatalogCache[gameType]) {
    return rawCatalogCache[gameType]!;
  }
  if (inflightLoads[gameType]) {
    return inflightLoads[gameType]!;
  }

  const loader = (async () => {
    if (gameType === 'fusion') {
      const [
        { fusionWorldData },
        { st01Data },
        { st02Data },
        { fb11Data },
        { fb12Data },
        { fs13Data },
        { fs14Data },
        { fwPromosExtraData },
        { fwEnergyMarkersExtraData },
        { fwEventsExtraData },
        { fwCollectiblesExtraData },
      ] = await Promise.all([
        import('../data/fusion_world'),
        import('../data/st01'),
        import('../data/st02'),
        import('../data/fb11'),
        import('../data/fb12'),
        import('../data/fs13'),
        import('../data/fs14'),
        import('../data/fw_promos_extra'),
        import('../data/fw_energy_markers_extra'),
        import('../data/fw_events_extra'),
        import('../data/fw_collectibles_extra'),
      ]);
      const combined = `${fusionWorldData}\n${st01Data}\n${st02Data}\n${fb11Data}\n${fb12Data}\n${fs13Data}\n${fs14Data}\n${fwPromosExtraData}\n${fwEnergyMarkersExtraData}\n${fwEventsExtraData}\n${fwCollectiblesExtraData}`;
      rawCatalogCache.fusion = combined;
      return combined;
    }

    const [
      { bt1Data },
      { promoData },
      { startersData },
      { expertsData },
      { expansionsData },
      { tb3Data },
      { tb2Data },
      { tb1Data },
      { eb1Data },
      { db3Data },
      { db2Data },
      { db1Data },
      { bt2Data },
      { bt3Data },
      { bt4Data },
      { bt5Data },
      { bt6Data },
      { bt7Data },
      { bt8Data },
      { bt9Data },
      { bt10Data },
      { bt11Data },
      { bt12Data },
      { bt13Data },
      { bt14Data },
      { bt15Data },
      { bt16Data },
      { bt17Data },
      { bt18Data },
      { bt19Data },
      { bt20Data },
      { bt21Data },
      { bt22Data },
      { bt23Data },
      { bt24Data },
      { bt25Data },
      { bt26Data },
      { bt27Data },
      { bt28Data },
      { bt29Data },
      { bt30Data },
      { bt31Data },
      { bt32Data },
      { energyMarkersData },
      { tokensData },
      { meritsData },
      { sealedCardsData },
      { sleevesData },
      { playmatsData },
      { casesData, separatorsData, storageBoxesData, bindersData },
      { mastersEventsExtraData },
    ] = await Promise.all([
      import('../data/bt1'),
      import('../data/promos'),
      import('../data/starters'),
      import('../data/experts'),
      import('../data/expansions'),
      import('../data/tb3'),
      import('../data/tb2'),
      import('../data/tb1'),
      import('../data/eb1'),
      import('../data/db3'),
      import('../data/db2'),
      import('../data/db1'),
      import('../data/bt2'),
      import('../data/bt3'),
      import('../data/bt4'),
      import('../data/bt5'),
      import('../data/bt6'),
      import('../data/bt7'),
      import('../data/bt8'),
      import('../data/bt9'),
      import('../data/bt10'),
      import('../data/bt11'),
      import('../data/bt12'),
      import('../data/bt13'),
      import('../data/bt14'),
      import('../data/bt15'),
      import('../data/bt16'),
      import('../data/bt17'),
      import('../data/bt18'),
      import('../data/bt19'),
      import('../data/bt20'),
      import('../data/bt21'),
      import('../data/bt22'),
      import('../data/bt23'),
      import('../data/bt24'),
      import('../data/bt25'),
      import('../data/bt26'),
      import('../data/bt27'),
      import('../data/bt28'),
      import('../data/bt29'),
      import('../data/bt30'),
      import('../data/bt31'),
      import('../data/bt32'),
      import('../data/energy_markers'),
      import('../data/tokens'),
      import('../data/merits'),
      import('../data/sealed'),
      import('../data/sleeves'),
      import('../data/playmats'),
      import('../data/accessories'),
      import('../data/masters_events_extra'),
    ]);

    const combined = `${bt1Data}\n${promoData}\n${startersData}\n${expertsData}\n${expansionsData}\n${tb3Data}\n${tb2Data}\n${tb1Data}\n${eb1Data}\n${db3Data}\n${db2Data}\n${db1Data}\n${bt2Data}\n${bt3Data}\n${bt4Data}\n${bt5Data}\n${bt6Data}\n${bt7Data}\n${bt8Data}\n${bt9Data}\n${bt10Data}\n${bt11Data}\n${bt12Data}\n${bt13Data}\n${bt14Data}\n${bt15Data}\n${bt16Data}\n${bt17Data}\n${bt18Data}\n${bt19Data}\n${bt20Data}\n${bt21Data}\n${bt22Data}\n${bt23Data}\n${bt24Data}\n${bt25Data}\n${bt26Data}\n${bt27Data}\n${bt28Data}\n${bt29Data}\n${bt30Data}\n${bt31Data}\n${bt32Data}\n${energyMarkersData}\n${tokensData}\n${meritsData}\n${sealedCardsData}\n${sleevesData}\n${playmatsData}\n${casesData}\n${separatorsData}\n${storageBoxesData}\n${bindersData}\n${mastersEventsExtraData}`;
    rawCatalogCache.masters = combined;
    return combined;
  })();

  inflightLoads[gameType] = loader;
  try {
    return await loader;
  } finally {
    delete inflightLoads[gameType];
  }
}
