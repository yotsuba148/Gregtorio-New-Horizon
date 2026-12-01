(function () {
  'use strict';
  CONTENT.registerWorkbenchRecipe('gregtorio:stone-dust-mortar', 'gregtech:gt.metaitem.01@2299', 1, 2, 1, [
    'minecraft:cobblestone@0', ['gregtech:gt.metatool.01@24~92e5a44f9002965462e1', 'gregtech:gt.metatool.01@24~344bdd556698d57b9ba1']
  ]);

  var recipe = CONTENT.recipe('gt:gt.recipe.autoclave:91');
  recipe.out.find(function (output) {
    return output.k === 'bartworks:gt.bwMetaGeneratedItem0@3';
  }).chance = 10000;
})();
