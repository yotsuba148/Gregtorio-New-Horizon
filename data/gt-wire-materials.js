(function () {
  'use strict';

  // Registrations outside GT5U's LoaderMetaPipeEntities.
  // Each row lists material, start ID, voltage, 1x amperage, wire loss, cable loss (null if absent), and color.
  const materials = [
    // NewHorizonsCoreMod 2.7.268, GT_Loader_Wires
    ['EndSteel', 1860, 8192, 6, 6, 3, '#dbce7d'],
    ['ElectrumFlux', 1900, 524288, 6, 6, 3, '#ffff78'],
    ['Bedrockium', 11310, 2097152, 3, 48, 6, '#ffffff'],
    ['Draconium', 11330, 8388608, 8, 64, 32, '#7a44b0'],
    ['NetherStar', 11350, 33554432, 4, 32, 16, '#ffffff'],
    ['Quantium', 11370, 134217728, 4, 128, 32, '#00d10b'],
    ['BlackPlutonium', 11390, 536870912, 8, 8, null, '#323232'],
    ['DraconiumAwakened', 11410, 2147483640, 8, 64, null, '#f44e00'],
    ['Infinity', 11430, 2147483640, 8192, 0, null, '#ffffff'],
    ['Trinium', 11450, 131072, 6, 6, 3, '#c8c8d2'],
    ['HSSS', 11470, 2097152, 8, 8, 4, '#660033'],
    ['ElectricalSteel', 11490, 128, 3, 2, 1, '#d8d8d8'],
    ['EnergeticAlloy', 11510, 512, 4, 2, 1, '#ff8c19'],
    ['VibrantAlloy', 11530, 2048, 6, 6, 3, '#95e011'],
    ['MelodicAlloy', 11550, 32768, 4, 4, 2, '#c155c1'],
    ['StellarAlloy', 11570, 524288, 12, 24, 12, '#d3ffff'],
    ['HSSE', 11590, 32768, 6, 8, 4, '#336600'],
    ['Osmiridium', 11610, 131072, 16, 2, 1, '#6464ff'],
    // TwistSpaceTechnology 0.7.7, MaterialFix
    ['Axonium', 20000, 2147483647, 2147483647, 0, null, '#f32d1b'],
    // GT5U 5.09.51.482, GT++ GregtechConduits
    ['Hypogen', 30585, 33554432, 8, 0, null, '#dc784b'],
    ['RedstoneAlloy', 30645, 32, 1, 2, 0, '#b22222'],
    // GT5U 5.09.51.482, GoodGenerator Loaders and CrackRecipeAdder
    ['Lumiium', 32737, 524288, 8, 64, 16, '#e8f224'],
    ['Signalium', 32749, 131072, 12, 32, 8, '#d44000'],
  ];

  const widths = [1, 2, 4, 8, 12, 16];
  for (const [material, baseId, voltage, baseAmperage, wireLoss, cableLoss, color] of materials) {
    for (const [size, width] of widths.entries()) {
      const rule = { kind: 'wire', material, color, size, voltage, amperage: baseAmperage * width };
      GD.logisticsDefinitions['gregtech:gt.blockmachines@' + (baseId + size)] = {
        ...rule, loss: wireLoss, insulated: false,
      };
      if (cableLoss !== null) {
        GD.logisticsDefinitions['gregtech:gt.blockmachines@' + (baseId + widths.length + size)] = {
          ...rule, loss: cableLoss, insulated: true,
        };
      }
    }
  }
})();
