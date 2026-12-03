/* Crop soil taxonomy: one user-facing layer for the many native block variants.
 * Crop/mutation data stays untouched; this module only resolves blocks to
 * categories and supplies the growth predicates used by the farm UI. */
(function (root) {
  'use strict';

  const C = root.CONTENT;
  const NH = root.GD && root.GD.cropsNH;
  if (!C || !NH) return;

  const SOIL_META = {
    dirtGrass: { name: '泥土/草方块', rep: 'minecraft:dirt@0' },
    sand: { name: '沙子', rep: 'minecraft:sand@0' },
    soulsand: { name: '灵魂沙', rep: 'minecraft:soul_sand@0' },
    stone: { name: '石头类', rep: 'minecraft:stone@0' },
    netherrack: { name: '下界岩', rep: 'minecraft:netherrack@0' },
    brick: { name: '砖块', rep: 'minecraft:brick_block@0' },
    gravel: { name: '砂砾', rep: 'minecraft:gravel@0' },
    mycelium: { name: '菌丝', rep: 'minecraft:mycelium@0' },
    end: { name: '末地石', rep: 'minecraft:end_stone@0' },
    slimy: { name: '黏液土', rep: 'TConstruct:CraftedSoil@0' },
    thaumLogs: { name: '魔法原木', rep: 'Thaumcraft:blockMagicalLog@0' },
    graveyard: { name: '墓地土', rep: 'TConstruct:CraftedSoil@3' }
  };
  const SOIL_ORDER = ['dirtGrass', 'sand', 'soulsand', 'stone', 'netherrack', 'brick', 'gravel', 'mycelium', 'end', 'slimy', 'thaumLogs', 'graveyard'];
  const SOIL_OPTIONS = {};
  SOIL_ORDER.forEach(id => { SOIL_OPTIONS[id] = Object.assign({ category: id }, SOIL_META[id]); });
  SOIL_OPTIONS.farmland = { name: '耕地', rep: 'minecraft:dirt@0', category: 'dirtGrass', tilled: true, requiresHoe: true };
  const SOIL_OPTION_ORDER = ['dirtGrass', 'farmland'].concat(SOIL_ORDER.filter(id => id !== 'dirtGrass'));
  const SOIL_GROUPS = [
    { id: 'all', name: '全部', options: SOIL_OPTION_ORDER.slice(), base: 'dirtGrass' },
    { id: 'dirt', name: '泥土', options: ['dirtGrass', 'farmland'], base: 'dirtGrass' },
    { id: 'sand', name: '砂土', options: ['sand', 'gravel'], base: 'sand' },
    { id: 'stone', name: '石质', options: ['stone'], base: 'stone' },
    { id: 'nether', name: '下界', options: ['netherrack', 'soulsand'], base: 'netherrack' },
    { id: 'end', name: '末地', options: ['end'], base: 'end' },
    { id: 'magic', name: '魔法/黏液', options: ['mycelium', 'slimy', 'thaumLogs', 'graveyard'], base: 'mycelium' },
    { id: 'other', name: '其他', options: ['brick'], base: 'brick' }
  ];
  const SOIL_COMPOUNDS = {
    'mushroom(stone+dirtGrass+mycelium)': ['stone', 'dirtGrass', 'mycelium'],
    'netherMushroom(mushroom(stone+dirtGrass+mycelium)+netherrack)': ['stone', 'dirtGrass', 'mycelium', 'netherrack'],
    'sugarcane(sand+dirtGrass)': ['sand', 'dirtGrass'],
    'slimyDirt(dirtGrass+slimy)': ['dirtGrass', 'slimy'],
    'oil(sand+gravel+soulsand+oilSands)': ['sand', 'gravel', 'soulsand'],
    global: SOIL_ORDER.slice()
  };
  const SOIL_EXTRA_MEMBERS = {
    mycelium: ['minecraft:mycelium@0'],
    end: ['minecraft:end_stone@0'],
    gravel: ['minecraft:gravel@0'],
    slimy: ['TConstruct:CraftedSoil@0', 'TConstruct:CraftedSoil@2', 'TConstruct:CraftedSoil@5', 'TConstruct:slime.grass@0']
  };
  const LEGACY_FARMLAND = new Set((NH.soils && NH.soils.farmland) || []);

  const BOTTOM_META = {
    stone: { name: '石头', rep: 'minecraft:stone@0', stone: true },
    redGranite: { name: '红花岗岩', rep: 'gregtech:gt.blockgranites@8', stone: true },
    blackGranite: { name: '黑花岗岩', rep: 'gregtech:gt.blockgranites@0', stone: true },
    marble: { name: '大理石', rep: 'chisel:marble@1', stone: true },
    basalt: { name: '玄武岩', rep: 'Botania:stone@1', stone: true },
    modernAndesite: { name: '安山岩', rep: 'chisel:andesite@0', stone: true },
    modernDiorite: { name: '闪长岩', rep: 'chisel:diorite@0', stone: true },
    modernGranite: { name: '花岗岩', rep: 'chisel:granite@0', stone: true },
    tuff: { name: '凝灰岩', rep: 'etfuturum:tuff@0', stone: true },
    deepslate: { name: '深板岩', rep: 'etfuturum:deepslate@0', stone: true },
    sand: { name: '沙子', rep: 'minecraft:sand@0' },
    clay: { name: '黏土', rep: 'minecraft:clay@0' },
    netherrack: { name: '下界岩', rep: 'minecraft:netherrack@0' },
    soulSand: { name: '灵魂沙', rep: 'minecraft:soul_sand@0' },
    endStone: { name: '末地石', rep: 'minecraft:end_stone@0' },
    glowstone: { name: '荧石', rep: 'minecraft:glowstone@0' },
    snow: { name: '雪', rep: 'minecraft:snow@0' },
    skull: { name: '头颅', rep: 'minecraft:skull@0' },
    space: { name: '太空岩石', rep: 'GalacticraftCore:tile.moonBlock@3' },
    mixedCrystalCluster: { name: '复相魔晶', rep: 'Thaumcraft:blockCrystal@6' },
    coal: { name: '煤', rep: 'minecraft:coal_ore@0' },
    iron: { name: '铁', rep: 'minecraft:iron_ore@0' },
    gold: { name: '金', rep: 'minecraft:gold_ore@0' },
    diamond: { name: '钻石', rep: 'minecraft:diamond_ore@0' },
    emerald: { name: '绿宝石', rep: 'minecraft:emerald_ore@0' },
    redstone: { name: '红石', rep: 'minecraft:redstone_ore@0' },
    lapis: { name: '青金石', rep: 'minecraft:lapis_ore@0' },
    aluminium: { name: '铝', rep: 'chisel:aluminumblock@0' },
    copper: { name: '铜', rep: 'IC2:blockOreCopper@0' },
    tin: { name: '锡', rep: 'IC2:blockOreTin@0' },
    lead: { name: '铅', rep: 'IC2:blockOreLead@0' },
    silver: { name: '银', rep: 'gregtech:gt.blockmetal6@10' },
    nickel: { name: '镍', rep: 'gregtech:gt.blockmetal5@4' },
    zinc: { name: '锌', rep: 'gregtech:gt.blockmetal8@6' },
    cobalt: { name: '钴', rep: 'gregtech:gt.blockmetal2@5' },
    ardite: { name: '阿迪特', rep: 'TConstruct:decoration.multibrickmetal@1' },
    uranium: { name: '铀', rep: 'gregtech:gt.blockmetal7@15' },
    thorium: { name: '钍', rep: 'gregtech:gt.blockmetal7@5' },
    titanium: { name: '钛', rep: 'gregtech:gt.blockmetal7@9' },
    tungsten: { name: '钨', rep: 'gregtech:gt.blockmetal7@11' },
    platinum: { name: '铂', rep: 'gregtech:gt.blockmetal5@12' },
    osmium: { name: '锇', rep: 'gregtech:gt.blockmetal5@9' },
    iridium: { name: '铱', rep: 'gregtech:gt.blockmetal3@12' },
    manganese: { name: '锰', rep: 'gregtech:gt.blockmetal4@6' },
    naquadah: { name: '硅岩', rep: 'gregtech:gt.blockmetal4@12' },
    ruby: { name: '红宝石', rep: 'gregtech:gt.blockgem2@11' },
    sapphire: { name: '蓝宝石', rep: 'gregtech:gt.blockgem2@12' },
    olivine: { name: '橄榄石', rep: 'gregtech:gt.blockgem2@4' },
    garnetGem: { name: '石榴石', rep: 'gregtech:gt.blockgem2@10' },
    sulfur: { name: '硫', rep: 'Natura:Cloud@3' },
    knightmetal: { name: '骑士金属', rep: 'TwilightForest:tile.KnightmetalBlock@0' },
    steeleaf: { name: '钢叶', rep: 'gregtech:gt.blockmetal8@12' },
    thaumium: { name: '神秘金属', rep: 'gregtech:gt.blockmetal7@4' },
    void: { name: '虚空金属', rep: 'thaumicbases:voidBlock@0' }
  };
  const BOTTOM_ORDER = [
    'stone', 'redGranite', 'blackGranite', 'marble', 'basalt', 'modernAndesite', 'modernDiorite', 'modernGranite', 'tuff', 'deepslate',
    'sand', 'clay', 'netherrack', 'soulSand', 'endStone', 'glowstone', 'snow', 'skull', 'space', 'mixedCrystalCluster',
    'coal', 'iron', 'gold', 'diamond', 'emerald', 'redstone', 'lapis', 'aluminium', 'copper', 'tin', 'lead', 'silver', 'nickel', 'zinc',
    'cobalt', 'ardite', 'uranium', 'thorium', 'titanium', 'tungsten', 'platinum', 'osmium', 'iridium', 'manganese', 'naquadah',
    'ruby', 'sapphire', 'olivine', 'garnetGem', 'sulfur', 'knightmetal', 'steeleaf', 'thaumium', 'void'
  ];
  const STONE_IDS = new Set(BOTTOM_ORDER.filter(id => BOTTOM_META[id].stone));
  const BOTTOM_OPTION_ORDER = BOTTOM_ORDER.slice();
  const BOTTOM_GROUPS = [
    { id: 'all', name: '全部', options: BOTTOM_OPTION_ORDER.slice(), base: 'stone' },
    { id: 'stone', name: '石质', options: BOTTOM_ORDER.filter(id => STONE_IDS.has(id)), base: 'stone' },
    { id: 'soil', name: '土壤', options: ['sand', 'clay'], base: 'sand' },
    { id: 'nether', name: '下界', options: ['netherrack', 'soulSand', 'glowstone', 'sulfur'], base: 'netherrack' },
    { id: 'end', name: '末地', options: ['endStone'], base: 'endStone' },
    { id: 'ore', name: '矿物', options: ['coal', 'iron', 'gold', 'diamond', 'emerald', 'redstone', 'lapis', 'aluminium', 'copper', 'tin', 'lead', 'silver', 'nickel', 'zinc', 'cobalt', 'ardite', 'uranium', 'thorium', 'titanium', 'tungsten', 'platinum', 'osmium', 'iridium', 'manganese', 'naquadah', 'ruby', 'sapphire', 'olivine', 'garnetGem'], base: 'coal' },
    { id: 'magic', name: '魔法', options: ['mixedCrystalCluster', 'thaumium', 'void', 'knightmetal', 'steeleaf'], base: 'mixedCrystalCluster' },
    { id: 'other', name: '其他', options: ['snow', 'skull', 'space'], base: 'snow' }
  ];

  const GROUP_LABEL = {
    'Thaumcraft:blockCrystal@6': 'mixedCrystalCluster',
    'gregtech:gt.blockcasings5@0': 'stone',
    'gregtech:gt.blockgem2@4': 'olivine',
    'gregtech:gt.blockgem3@3': 'glowstone',
    'gregtech:gt.blockgem3@5': 'netherrack',
    'gregtech:gt.blockmetal3@12': 'iridium',
    'gregtech:gt.blockmetal4@6': 'manganese',
    'gregtech:gt.blockmetal5@9': 'osmium',
    'gregtech:gt.blockmetal7@4': 'thaumium',
    'gregtech:gt.blockmetal8@12': 'steeleaf',
    'minecraft:snow@0': 'snow',
    'thaumicbases:quicksilverBlock@0': 'silver',
    'thaumicbases:thauminiteBlock@0': 'thaumium',
    'thaumicbases:voidBlock@0': 'void',
    'GalaxySpace:mercuryblocks@5': 'nickel',
    'GalaxySpace:proteusblocks@4': 'platinum',
    'ProjRed|Exploration:projectred.exploration.ore@5': 'silver',
    'TaintedMagic:BlockShadowOre@0': 'void',
    'dreamcraft:ZincGravelOre@0': 'zinc',
    'gregtech:gt.blockgem3@2': 'garnetGem',
    'gregtech:gt.blockmetal7@5': 'thorium',
    'BiomesOPlenty:gemOre@12': 'sapphire',
    'GalaxySpace:ioblocks@5': 'tungsten',
    'Natura:Cloud@3': 'sulfur',
    'TConstruct:decoration.multibrick@2': 'netherrack',
    'TConstruct:decoration.multibrickmetal@1': 'ardite',
    'TwilightForest:tile.KnightmetalBlock@0': 'knightmetal',
    'minecraft:redstone_ore@0': 'redstone',
    'GalacticraftAmunRa:tile.basaltMultiOre@9': 'titanium',
    'gregtech:gt.blockmetal4@14': 'naquadah',
    'minecraft:coal_ore@0': 'coal',
    'BiomesOPlenty:gemOre@2': 'ruby',
    'TConstruct:decoration.multibrickmetal@2': 'cobalt',
    'chisel:andesite@0': 'modernAndesite',
    'chisel:diorite@0': 'modernDiorite',
    'chisel:granite@0': 'modernGranite',
    'etfuturum:tuff@0': 'tuff',
    'IC2:blockOreLead@0': 'lead',
    'gregtech:gt.blockmetal7@15': 'uranium',
    'minecraft:emerald_ore@0': 'emerald',
    'minecraft:lapis_ore@0': 'lapis',
    'Botania:endStoneBrick@0': 'endStone',
    'minecraft:diamond_ore@0': 'diamond',
    'minecraft:gold_ore@0': 'gold',
    'minecraft:skull@0': 'skull',
    'etfuturum:deepslate_bricks@0': 'deepslate',
    'gregtech:gt.blockgranites@0': 'blackGranite',
    'gregtech:gt.blockgranites@8': 'redGranite',
    'Botania:stone@1': 'basalt',
    'etfuturum:smooth_red_sandstone@0': 'sand',
    'minecraft:iron_ore@0': 'iron',
    'IC2:blockOreTin@0': 'tin',
    'chisel:aluminumblock@0': 'aluminium',
    'minecraft:soul_sand@0': 'soulSand',
    'minecraft:glowstone@0': 'glowstone',
    'chisel:marble@1': 'marble',
    'etfuturum:magenta_glazed_terracotta@0': 'clay',
    'etfuturum:chiseled_copper@0': 'copper',
    'GalacticraftCore:tile.moonBlock@3': 'space',
    'ExtraUtilities:color_stonebrick@0': 'stone'
  };

  const bottomGroupCategory = new Map();
  const bottomKeyCategories = new Map();
  function addBottomKey(key, id) {
    key = C.canonicalKey(key);
    const set = bottomKeyCategories.get(key) || new Set();
    set.add(id);
    bottomKeyCategories.set(key, set);
  }
  function addBottomGroup(group) {
    if (!Array.isArray(group) || !group.length) return;
    const id = GROUP_LABEL[group[0]];
    if (!id || !BOTTOM_META[id]) return;
    bottomGroupCategory.set(group, id);
    group.forEach(key => addBottomKey(key, id));
  }
  Object.values(NH.crops || {}).forEach(crop => {
    (crop.bottom || []).forEach(addBottomGroup);
  });
  Object.values(NH.mutations || {}).forEach(row => {
    (row.bottom || []).forEach(addBottomGroup);
  });
  Object.keys(BOTTOM_META).forEach(id => addBottomKey(BOTTOM_META[id].rep, id));

  function soilMembers(id) {
    const list = [];
    const seen = new Set();
    const add = key => {
      if (!key) return;
      key = C.canonicalKey(key);
      if (!seen.has(key)) { seen.add(key); list.push(key); }
    };
    ((NH.soils && NH.soils[id]) || []).forEach(add);
    (SOIL_EXTRA_MEMBERS[id] || []).forEach(add);
    return list;
  }
  const soilMemberMap = new Map();
  SOIL_ORDER.forEach(id => soilMembers(id).forEach(key => {
    const set = soilMemberMap.get(key) || new Set();
    set.add(id);
    soilMemberMap.set(key, set);
  }));

  function bottomCategoriesOf(key) {
    if (!key) return new Set();
    return bottomKeyCategories.get(C.canonicalKey(key)) || new Set();
  }
  function bottomCategoryOf(key) {
    const set = bottomCategoriesOf(key);
    for (const id of BOTTOM_ORDER) if (set.has(id)) return id;
    return null;
  }
  function primarySoilCategory(key) {
    const set = soilCategoriesOf(key);
    return SOIL_ORDER.find(id => set.has(id)) || null;
  }
  function primaryBottomCategory(key) {
    const set = bottomCategoriesOf(key);
    return BOTTOM_ORDER.find(id => set.has(id)) || null;
  }
  function bottomGroupId(group) {
    return bottomGroupCategory.get(group) || GROUP_LABEL[group && group[0]] || null;
  }
  function soilOptionInfo(id) { return SOIL_OPTIONS[id] || null; }
  function bottomOptionInfo(id) { return BOTTOM_META[id] || null; }
  function soilGroupForOption(id) {
    return (SOIL_GROUPS.find(group => group.id !== 'all' && group.options.includes(id)) || {}).id || null;
  }
  function bottomGroupForOption(id) {
    return (BOTTOM_GROUPS.find(group => group.id !== 'all' && group.options.includes(id)) || {}).id || null;
  }
  function soilOptionForPlot(plot) {
    if (!plot || !plot.soil) return null;
    if (plot.tilled && soilCategoriesOf(plot.soil).has('dirtGrass')) return 'farmland';
    return primarySoilCategory(plot.soil);
  }
  function bottomOptionForPlot(plot) {
    return plot && plot.bottom ? primaryBottomCategory(plot.bottom) : null;
  }
  function bottomFits(requirements, key) {
    if (!requirements || !requirements.length) return true;
    const actual = bottomCategoriesOf(key);
    return requirements.every(group => {
      const id = bottomGroupId(group);
      return id ? actual.has(id) : group.includes(key);
    });
  }
  function soilCategoriesOf(key) {
    if (!key) return new Set();
    const set = new Set(soilMemberMap.get(C.canonicalKey(key)) || []);
    if (bottomCategoriesOf(key) && [...bottomCategoriesOf(key)].some(id => STONE_IDS.has(id))) set.add('stone');
    if (LEGACY_FARMLAND.has(C.canonicalKey(key))) set.add('dirtGrass');
    return set;
  }
  function soilGroupsFor(required) {
    if (required === 'farmland') return ['dirtGrass'];
    return SOIL_COMPOUNDS[required] || (SOIL_META[required] ? [required] : []);
  }
  function soilFitsPlot(seed, plot) {
    const crop = seed && NH.crops[seed.species];
    if (!crop) return false;
    const actual = soilCategoriesOf(plot && plot.soil);
    if (crop.soil === 'farmland') {
      return !!(plot && (plot.tilled || LEGACY_FARMLAND.has(C.canonicalKey(plot.soil)))) && actual.has('dirtGrass');
    }
    return soilGroupsFor(crop.soil).some(id => actual.has(id));
  }
  function soilFits(seed, key) {
    return soilFitsPlot(seed, { soil: key, tilled: LEGACY_FARMLAND.has(C.canonicalKey(key)) });
  }
  function soilChoicesForCrop(crop) {
    return crop ? soilGroupsFor(crop.soil) : SOIL_ORDER.slice();
  }
  function bottomChoicesForCrop(crop) {
    if (!crop || !crop.bottom || !crop.bottom.length) return BOTTOM_ORDER.slice();
    const ids = [];
    crop.bottom.forEach(group => {
      const id = bottomGroupId(group);
      if (id && !ids.includes(id)) ids.push(id);
    });
    return ids.length ? ids : BOTTOM_ORDER.slice();
  }
  function soilOptionsForCrop(crop) {
    const ids = crop && crop.soil ? soilGroupsFor(crop.soil) : SOIL_OPTION_ORDER;
    const out = [];
    ids.forEach(id => {
      if (id === 'dirtGrass') { out.push('dirtGrass', 'farmland'); }
      else if (SOIL_OPTIONS[id] && !out.includes(id)) out.push(id);
    });
    return out.length ? out : SOIL_OPTION_ORDER.slice();
  }
  function bottomOptionsForCrop(crop) {
    return bottomChoicesForCrop(crop);
  }
  function bagStacks(S) {
    return (S && S.inv ? S.inv : []).filter(stack => stack && !stack.entityUid);
  }
  function stackCount(stack) {
    return stack.n == null ? 1 : stack.n;
  }
  function bagCount(S, key) {
    key = C.canonicalKey(key);
    return bagStacks(S).reduce((n, stack) => n + (C.canonicalKey(stack.k) === key ? stackCount(stack) : 0), 0);
  }
  function bagSoilCounts(S) {
    const counts = Object.create(null);
    bagStacks(S).forEach(stack => {
      const n = stackCount(stack);
      soilCategoriesOf(stack.k).forEach(id => counts[id] = (counts[id] || 0) + n);
    });
    return counts;
  }
  function bagBottomCounts(S) {
    const counts = Object.create(null);
    bagStacks(S).forEach(stack => {
      const n = stackCount(stack);
      bottomCategoriesOf(stack.k).forEach(id => counts[id] = (counts[id] || 0) + n);
    });
    return counts;
  }
  function ownsSoil(S, id) {
    return (bagSoilCounts(S)[id] || 0) > 0;
  }
  function ownsBottom(S, id) {
    const counts = bagBottomCounts(S);
    if (counts[id]) return true;
    if (!STONE_IDS.has(id)) return false;
    return BOTTOM_ORDER.some(other => STONE_IDS.has(other) && counts[other]);
  }
  function bagSoilOptions(S) {
    const counts = bagSoilCounts(S);
    return SOIL_ORDER.filter(id => counts[id]).map(id => ({ id, count: counts[id], name: SOIL_META[id].name, rep: SOIL_META[id].rep }));
  }
  function bagBottomOptions(S) {
    return BOTTOM_ORDER.filter(id => ownsBottom(S, id)).map(id => {
      const counts = bagBottomCounts(S);
      const count = STONE_IDS.has(id) ? BOTTOM_ORDER.reduce((n, other) => n + (STONE_IDS.has(other) ? counts[other] || 0 : 0), 0) : (counts[id] || 0);
      return { id, count, name: BOTTOM_META[id].name, rep: BOTTOM_META[id].rep };
    });
  }
  function soilInfo(id) { return SOIL_META[id] || null; }
  function bottomInfo(id) { return BOTTOM_META[id] || null; }
  function soilRep(id) { return SOIL_META[id] && SOIL_META[id].rep; }
  function bottomRep(id) { return BOTTOM_META[id] && BOTTOM_META[id].rep; }

  function migrateFarmland(S) {
    const farm = S && S.farm;
    if (!farm || !Array.isArray(farm.fields)) return;
    farm.fields.forEach(field => (field.plots || []).forEach(plot => {
      if (!plot) return;
      const legacy = !!plot.soil && LEGACY_FARMLAND.has(C.canonicalKey(plot.soil));
      plot.tilled = !!(plot.tilled || legacy);
      if (legacy) plot.soil = 'minecraft:dirt@0';
      if (plot.soil) {
        const cats = soilCategoriesOf(plot.soil);
        const id = SOIL_ORDER.find(value => cats.has(value));
        if (id) plot.soil = SOIL_META[id].rep;
      }
      if (plot.bottom) {
        const id = bottomCategoryOf(plot.bottom);
        if (id) plot.bottom = BOTTOM_META[id].rep;
      }
    }));
  }
  if (root.SAVE_MIGRATIONS) root.SAVE_MIGRATIONS.register('farmland-tilled', { steps: [migrateFarmland] });

  root.SOIL_TAXONOMY = {
    SOIL_META, SOIL_ORDER, SOIL_OPTIONS, SOIL_OPTION_ORDER, SOIL_GROUPS, SOIL_COMPOUNDS,
    BOTTOM_META, BOTTOM_ORDER, BOTTOM_OPTION_ORDER, BOTTOM_GROUPS, STONE_IDS,
    GROUP_LABEL, LEGACY_FARMLAND,
    soilCategoriesOf, soilGroupsFor, soilFitsPlot, soilFits, soilChoicesForCrop, soilOptionsForCrop,
    bottomCategoriesOf, bottomCategoryOf, primarySoilCategory, primaryBottomCategory, bottomGroupId, bottomFits, bottomChoicesForCrop, bottomOptionsForCrop,
    soilOptionInfo, bottomOptionInfo, soilGroupForOption, bottomGroupForOption, soilOptionForPlot, bottomOptionForPlot,
    bagCount, bagSoilCounts, bagBottomCounts, bagSoilOptions, bagBottomOptions,
    ownsSoil, ownsBottom, soilInfo, bottomInfo, soilRep, bottomRep,
    migrateFarmland
  };
})(typeof window !== 'undefined' ? window : globalThis);
