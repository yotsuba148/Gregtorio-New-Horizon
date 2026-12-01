(function (root) {
  'use strict';
  const names = [
    'Ultra Low Voltage Transformer', 'Low Voltage Transformer', 'Medium Voltage Transformer',
    'High Voltage Transformer', 'Extreme Transformer', 'Insane Transformer',
    'Ludicrous Transformer', 'ZPM Voltage Transformer', 'Ultimate Transformer'
  ];
  // GT5U lists amperes by high-voltage and low-voltage side, regardless of direction.
  const standard = { high: 1, low: 4, highInput: 1, lowInput: 4 };
  const families = [
    { icon: 'transformer', ids: names.map((_, tier) => 20 + tier), full: standard,
      capacity: (high, tier) => Math.max(512, 2 ** (tier + 2)) + high * 4 },
    { icon: 'hi-amp', ids: [877, 878, 879, 880, 881, 882, 883, 884, 885, 11989, 11910, 11911, 11912, 11913],
      full: { high: 4, low: 16, highInput: 6, lowInput: 24 },
      half: { high: 2, low: 8, highInput: 3, lowInput: 12 },
      capacity: high => (512 + high * 2) * 8 },
    { icon: 'wet', ids: Array.from({ length: 14 }, (_, tier) => 12000 + tier),
      full: { high: 16, low: 64, highInput: 20, lowInput: 80 },
      half: { high: 8, low: 32, highInput: 10, lowInput: 40 },
      capacity: high => 512 + high * 128 }
  ];
  GD.transformers = GD.transformers || {};
  for (const family of families) family.ids.forEach((meta, tier) => {
    const key = 'gregtech:gt.blockmachines@' + meta;
    const highVolt = DEFS.voltOf(tier + 1), lowVolt = DEFS.voltOf(tier);
    const name = family.full === standard ? names[tier] : GD.items[key];
    const icon = 'modicons/transformer/' + family.icon + '-' + tier + '.png';
    const transformer = { highVolt, lowVolt, full: family.full, half: family.half, icon };
    GD.transformers[key] = transformer;
    GD.extraMachineDefinitions.push({
      key, cn: name, entityName: name, cat: 'transformer',
      tag: DEFS.tagOf(tier + 1) + ' -> ' + DEFS.tagOf(tier), tier: tier + 1, volt: highVolt,
      amperage: family.full.high, energyCapacity: family.capacity(highVolt, tier), startEnergy: 0,
      slots: { in: 0, out: 0, fluid: 0 }, fluidInputTanks: [], fluidOutputTanks: [],
      autoItems: false, autoFluids: false, generator: false,
      behavior: 'transformer', ui: 'transformer', recipeMap: 'none:transformer', transformer
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
