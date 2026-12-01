(function () {
  'use strict';
  const tops = [[105, 'boiler-bronze'], [114, 'boiler-steel']];
  for (let tier = 1; tier <= 8; tier++) tops.push([2732 + tier, 'panel-' + DEFS.tagOf(tier)]);
  const itemKey = meta => 'gregtech:gt.blockmachines@' + meta;
  const asset = name => 'modicons/solar/' + name + '.png';
  function registerIcon(key, path) {
    GD.iconOverrides[key] = GD.faceIcons[key] = GD.gridFaceIcons[key] = path;
  }
  for (const [meta, name] of tops) registerIcon(itemKey(meta), asset(name));

  function registerController(meta, variantField, names) {
    const key = itemKey(meta);
    registerIcon(key, asset(names[0]));
    GD.workingFaces[key] = {
      variantField,
      variants: names.map(name => ({ idle: asset(name), active: asset(name + '-active') }))
    };
  }
  registerController(19076, 'pressure', ['large-boiler-bronze', 'large-boiler-steel']);
  registerController(367, 'model', ['factory-1', 'factory-1', 'factory-2', 'factory-3']);
})();
