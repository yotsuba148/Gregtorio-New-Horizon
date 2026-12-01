(function (root) {
  'use strict';
  const data = GD.contentData;
  const item = 'cropsnh:fertilizer@0', liquid = 'cropsnh.fertilizer', enriched = 'cropsnh.enrichedFertilizer';
  const oldItem = 'IC2:itemFertilizer@0', oldLiquid = 'fluid.fertiliser';
  const retiredItems = new Set(['18', '32'].flatMap(grade =>
    ['', 'itemDust', 'itemDustSmall', 'itemDustTiny'].map(form => 'miscutils:' + form + 'UN' + grade + 'Fertiliser@0')));
  const retiredFluids = new Set(['fluid.un18fertiliser', 'fluid.un32fertiliser']);
  const duplicateRecipes = new Map([
    ['gt:gt.recipe.mixer:92', 'cropsnh:fertilizer'],
    ['gt:gt.recipe.fluidextractor:9126', 'cropsnh:liquid_fertilizer']
  ]);

  if (!data.items.some(entry => entry.k === item)) {
    data.items.push({ k: item, base: item, id: 'cropsnh:fertilizer', meta: 0, nbt: null, name: '肥料', maxStack: 64 });
  }
  for (const [id, name] of [[liquid, '流体肥料'], [enriched, '富集肥料']]) {
    if (!data.fluids.some(fluid => fluid.id === id)) data.fluids.push({ id, name, nbt: null });
  }
  (data.idleItemAliases ||= {})[oldItem] = item;
  if (data.resolvedItemAliases) data.resolvedItemAliases[oldItem] = item;
  (data.idleFluidAliases ||= {})[oldLiquid] = liquid;
  root.FERTILIZER_CONTENT = { item, liquid, enriched, oldLiquid, retiredItems, retiredFluids, duplicateRecipes };
})(typeof window !== 'undefined' ? window : globalThis);
