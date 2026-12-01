(function (root) {
  'use strict';

  const computer = 'miscutils:MU-metaitem.01@32055';
  for (const [base, rule] of Object.entries(MACHINE_STORAGE_RULES.batteries)) {
    if (base === computer || rule.tier < 0 || (rule.mode !== -2 && rule.mode !== -3)) continue;
    const tier = rule.tier === 15 ? 'MAX+' : DEFS.tagOf(rule.tier);
    for (const key of CONTENT.byBase[base] || []) {
      const item = CONTENT.rawItems[key];
      const name = GD.items[key] || item.name;
      if (name) item.name = GD.items[key] = tier + ' ' + name;
    }
  }

  const sizes = [
    { slots: 1, standard: 160, late: 11270, face: '1a' },
    { slots: 4, standard: 170, late: 11260, face: '4a' },
    { slots: 9, standard: 180, late: 11250, face: '4a' },
    { slots: 16, standard: 190, late: 11240, face: '16a' }
  ];
  for (const size of sizes) for (let tier = 0; tier < 14; tier++) {
    const key = 'gregtech:gt.blockmachines@' + (tier < 10 ? size.standard + tier : size.late + tier - 10);
    if (!GD.items[key]) continue;
    const volt = DEFS.voltOf(tier);
    const name = GD.items[key] = GD.items[key] + '（' + size.slots + '槽）';
    const icon = 'modicons/battery-buffer/' + tier + '-' + size.face + '.png';
    GD.faceIcons[key] = GD.gridFaceIcons[key] = icon;
    GD.extraMachineDefinitions.push({
      key, cn: name, entityName: name, cat: 'battery_buffer', behavior: 'battery_buffer',
      tier, tag: DEFS.tagOf(tier), volt, amperage: size.slots * 2,
      slots: { in: size.slots, out: 0, fluid: 0 },
      energyCapacity: volt * 64 * size.slots, minimumOutputEnergy: volt * 16 * size.slots,
      startEnergy: 0, energyRelay: true, powerOutputFace: true, autoItems: false, autoFluids: false, hideIOToggles: true,
      preserveItemSlots: true, controlCircuit: false, recipeMap: 'none:battery_buffer'
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);