(function (root) {
  'use strict';

  const B = MULTIBLOCK_CATALOG;
  const cleanWater = ['water', 'ic2distilledwater'];
  const acceptsWater = fluid => cleanWater.includes(fluid);
  const smallMap = 'native:solar_boiler';
  const largeMap = 'native:large_solar_boiler';
  const panelMap = 'none:solar_panel';
  const tanks = { in: 0, out: 0, fluid: 0 };
  const steamPerWater = 160;
  const boilerFamilies = [
    { meta: 105, capacity: 16000, rate: 240, cool: 1 },
    { meta: 114, capacity: 32000, rate: 720, cool: 2 }
  ];
  const largeRates = [9600, 28800];
  const steamPeriod = 5;
  const clearAmps = 16;
  const wetAmps = 8;

  function level(m, state) {
    return ENVIRONMENT.sunlight(state?.env, ENTITIES.dimension(m));
  }

  function status(m, code, text) {
    if (m.status?.code === code && m.status.text === text) return false;
    m.status = { code, text };
    return true;
  }

  function panelAmps(m, state) {
    const sunlight = level(m, state);
    return sunlight === 1 ? clearAmps : sunlight === 0.5 ? wetAmps : 0;
  }

  for (let tier = 1; tier <= 8; tier++) {
    const key = B.key(2732 + tier);
    const volt = DEFS.voltOf(tier);
    GD.extraMachineDefinitions.push({
      key, cn: GD.items[key], cat: 'solar_panel', tier, tag: DEFS.tagOf(tier), volt,
      behavior: 'solar_panel', recipeMap: panelMap, generator: true,
      slots: tanks, energyCapacity: volt * 10000, startEnergy: 0, amperage: clearAmps,
      controlCircuit: false, autoItems: false, autoFluids: false
    });
  }

  ENGINE.registerBehavior('solar_panel', {
    acceptsItem: () => false,
    acceptsFluid: () => false,
    outputAmps(m, definition, state) {
      return panelAmps(m, state) || clearAmps;
    },
    generatorTick(m, definition, state) {
      const amps = panelAmps(m, state);
      const energy = Math.max(0, Math.min(definition.energyCapacity - m.eu, amps * definition.volt));
      m.eu += energy;
      if (!amps) return status(m, 'ENVIRONMENT', m.eu > 0 ? '储电供电' : '无日照');
      return energy > 0
        ? status(m, 'GENERATING', amps + ' A ' + definition.tag)
        : status(m, 'ENERGY_FULL', '储能满');
    },
    tick: () => false
  });

  for (const config of boilerFamilies) {
    const key = B.key(config.meta);
    GD.extraMachineDefinitions.push({
      key, cn: GD.items[key], cat: 'solar_boiler', tier: 0, tag: '蒸汽', volt: 0,
      behavior: 'solar_steam_boiler', recipeMap: smallMap,
      slots: { in: 0, out: 0, fluid: config.capacity },
      fluidInputTanks: [config.capacity], inputTankFluids: [cleanWater], fluidOutputTanks: [config.capacity],
      energyCapacity: 0, startEnergy: 0, amperage: 0, controlCircuit: false,
      autoItems: false, autoFluids: true, defaultAutoFluids: true, autoFluidPeriodTicks: steamPeriod,
      thermal: { rate: config.rate, maxTemperature: 500, cool: config.cool }
    });
  }

  // Three native layers share one footprint. Hatches face out of the two end sections.
  const layers = [
    ['     C~C     ', ' C  CAAAC  C ', 'CCC CAAAC CCC', ' C  CAAAC  C ', '     CCC     '],
    ['     DDD     ', 'CAC D   D CAC', 'A-A D   D A-A', 'CAC D   D CAC', '     DDD     '],
    ['     FFF     ', 'GJG FHHHF GKG', 'JCCEFHHHFECCK', 'GJG FHHHF GKG', '     FFF     ']
  ];
  const layerCounts = layers.flat().join('').split('').reduce((counts, cell) => {
    counts[cell] = (counts[cell] || 0) + 1;
    return counts;
  }, {});
  const pattern = layers[0].map((row, y) => Array.from(row, (_, x) => {
    const at = layers.map(layer => layer[y][x]);
    const symbol = ['~', 'J', 'K', 'A', 'C', 'D', 'E', 'F', 'G', 'H'].find(type => at.includes(type));
    return symbol === '~' ? 'C' : symbol === 'C' ? 's' : symbol?.toLowerCase() || ' ';
  }).join(''));
  const glass = 'gregtech:gt.blockglass1@0';
  const silver = 'gregtech:gt.blockmetal6@10';
  const bodies = [B.block(1, 10), B.block(2, 0)];
  const greenhouseParts = tier => [
    B.part(bodies[tier], layerCounts.C + layerCounts.J + layerCounts.K),
    B.part(B.block(2, tier ? 3 : 2), layerCounts.D),
    B.part(B.block(2, tier ? 13 : 12), layerCounts.E),
    B.part(B.block(3, tier ? 14 : 13), layerCounts.F),
    B.part('gregtech:gt.blockframes@' + (tier ? 305 : 300), layerCounts.G)
  ];
  const pressure = m => m.structure?.variant?.pressure === 1 ? 1 : 0;
  const grade = B.variants('pressure', '结构等级', ['青铜', '钢'], tier => {
    const parts = greenhouseParts(tier);
    parts[0].n -= 2;
    return parts;
  });
  const large = B.basic({
    id: 'large_solar_boiler', name: GD.items[B.key(19076)], meta: 19076, map: largeMap, pattern,
    parts: v => greenhouseParts(v.pressure === 1 ? 1 : 0).concat(
      B.part(glass, layerCounts.A), B.part(silver, layerCounts.H)),
    defaultPorts: [51, 61], maintenance: false, upgrades: [grade],
    portTiles: ['s', 'j', 'k'],
    allowed: (m, face, hatch) => !hatch.steamComponent && !hatch.me &&
      (hatch.type === 'fluidIn' || hatch.type === 'fluidOut'),
    portRequirements: { fluidIn: 1, fluidOut: 1 },
    capability: (m, c) => { c.voltage = 0; c.power = 0; },
    definition: {
      behavior: 'solar_steam_boiler', volt: 0, energyCapacity: 0, startEnergy: 0, amperage: 0,
      slots: tanks, fluidInputTanks: [], fluidOutputTanks: [], autoItems: false, autoFluids: true,
      inputIsolationFixed: false, supportsVoidProtection: false, portFluidPeriodTicks: steamPeriod,
      uiPanels: ['large_solar_boiler']
    }
  });
  large.renderWithItemIcons = true;
  large.portFace = (x, y, side) => {
    const end = pattern[0].length - 1;
    if (side === 3) return x === 0 && y >= 1 && y <= 3;
    if (side === 1) return x === end && y >= 1 && y <= 3;
    return (x <= 2 || x >= end - 2) && (side === 0 ? y === 1 : y === 3);
  };
  large.portChoices = (m, key, faces) => {
    const defaults = MULTIBLOCKS.spec(key).type === 'fluidIn' ? '0,2,3' : '12,2,1';
    return faces.slice().sort((a, b) => Number(b.id === defaults) - Number(a.id === defaults));
  };

  const previousFaces = new Map([
    ['1,1,3', '0,1,3'], ['1,3,3', '0,3,3'],
    ['11,1,1', '12,1,1'], ['11,3,1', '12,3,1']
  ]);
  SAVE_MIGRATIONS.register('solar-boiler-faces', { steps: [function (S) {
    for (const machine of S.fx?.machines || []) {
      if (machine.k !== B.key(19076)) continue;
      for (const port of machine.structure?.ports || []) {
        port.face = previousFaces.get(port.face) || port.face;
      }
    }
  }] });
  large.fluidPortAccepts = (face, fluid, direction) => direction === 'input' ? acceptsWater(fluid) : fluid === 'steam';
  const projectedKeys = [greenhouseParts(0), greenhouseParts(1)].map(parts => parts.map(part => part.k));
  large.materialKey = (m, cell, code) => {
    const source = { s: 0, j: 0, k: 0, d: 1, e: 2, f: 3, g: 4 };
    if (code === 'a') return glass;
    if (code === 'h') return silver;
    return source[code] === undefined ? null : projectedKeys[pressure(m)][source[code]];
  };

  function heat(m, sunlight, d) {
    if (d.multiblock) {
      const initial = m.solarHeat || 0;
      // Hundredths of one percent, updated once per second of simulated time.
      m.solarHeat = Math.max(0, Math.min(10000, initial + (sunlight === 1 ? 10 : -1)));
      return initial !== m.solarHeat;
    }
    const initial = m.temperature ?? 20;
    const delta = sunlight === 1 ? 3 : sunlight > 0 ? 0.5 : -d.thermal.cool;
    m.temperature = Math.max(20, Math.min(d.thermal.maxTemperature, initial + delta));
    return initial !== m.temperature;
  }

  function outputPlan(m, d, amount) {
    const addition = [{ f: 'steam', mb: amount }];
    return MULTIBLOCK_OUTPUT.fluids(m, addition, d);
  }

  function steamCycle(m, d, production) {
    const availableWater = m.tanksIn.reduce((sum, t) => sum + (t && acceptsWater(t.f) ? t.mb : 0), 0);
    const credit = m.solarSteamCredit || 0;
    const produced = Math.min(production, availableWater * steamPerWater + credit);
    if (!produced) return status(m, 'NO_WATER', '缺水');
    const plan = outputPlan(m, d, produced);
    if (!plan) return status(m, 'FLUID_OUTPUT', '蒸汽已满');
    const cost = Math.max(0, Math.ceil((produced - credit) / steamPerWater));
    let left = cost;
    for (let i = 0; i < m.tanksIn.length && left; i++) {
      const tank = m.tanksIn[i];
      if (!tank || !acceptsWater(tank.f)) continue;
      const taken = Math.min(tank.mb, left);
      tank.mb -= taken;
      left -= taken;
      if (!tank.mb) m.tanksIn[i] = null;
    }
    if (d.multiblock) MULTIBLOCKS.commitFluidOutput(m, plan);
    else m.tanksOut = plan;
    m.solarSteamCredit = credit + cost * steamPerWater - produced;
    m.steamProduced = (m.steamProduced || 0) + produced;
    status(m, 'BOILING', (produced * GAME_TIME.TPS / steamPeriod).toLocaleString() + ' mB/s');
    return true;
  }

  ENGINE.registerBehavior('solar_steam_boiler', {
    acceptsItem: () => false,
    acceptsFluid: (m, fluid) => acceptsWater(fluid),
    tick(m, context) {
      const d = context.definition;
      if (d.multiblock && !m.structure?.formed) return status(m, 'STRUCTURE', '结构不完整');
      if (context.tick % steamPeriod) return false;
      const sunlight = level(m, context.state);
      const changed = context.tick % GAME_TIME.TPS === 0 && heat(m, sunlight, d);
      const rate = d.multiblock
        ? Math.floor(largeRates[pressure(m)] * (m.solarHeat || 0) / 10000)
        : m.temperature >= 100 ? d.thermal.rate : 0;
      const batch = Math.floor(rate * steamPeriod / GAME_TIME.TPS);
      return (batch ? steamCycle(m, d, batch) : status(m, sunlight ? 'HEATING' : 'ENVIRONMENT',
        sunlight ? '升温' : '无日照')) || changed;
    },
    adjust(d, cells) {
      if (d.multiblock) return { progress: false };
      for (const cell of cells) {
        cell.x = cell.kind === 'fin' ? 68 : 114;
        cell.y = 25;
        cell.w = 12;
        cell.h = 54;
      }
      return { heat: true, progress: false };
    }
  });

  RESOURCE_UI.registerPanel('large_solar_boiler', (host, m) => {
    const heat = document.createElement('progress');
    heat.max = 10000;
    heat.setAttribute('aria-label', '热量');
    host.append(heat);
    host._refresh = () => {
      heat.value = m.solarHeat || 0;
      heat.title = '热量 ' + (heat.value / 100).toFixed(1) + '%';
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
