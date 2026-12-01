/* Playable recipe selections and fixes for native records. */
(function(root) {
 'use strict';
 const tofu='harvestcraft:firmtofuItem@0';
 const machine=meta=>'gregtech:gt.blockmachines@'+meta;
 const coolantCell=(capacity,type)=>'gregtech:gt.'+capacity+'k_'+type+'_Coolantcell@0';
 const coolantChoices=capacity=>[{
  input:coolantCell(capacity,'Helium'),count:1,
  alternatives:['NaK','Space'].map(type=>coolantCell(capacity,type))
 }];
 const coolant180=coolantChoices(180),coolant360=coolantChoices(360);
 root.RECIPE_CORRECTIONS={
  distinctItems:['Botania:manaGlass@0','EnderIO:blockFusedQuartz@1'],
  inactiveCraft:[
  33886,33970,33971,33975,33976,35315,40509,41812,44063,44064,44065,44066,
  44373,44441,44442,44443,44838,44839,44840,44841,44842,47475,47591,48448,
  54277,54278,54279,54280,54281,54580,54581,55631,56063
 ],
  inactiveMachines:{
  'gt.recipe.assembler':[10308,13006,13007,13008],
  'gt.recipe.cuttingsaw':[213,214,215],
  'gt.recipe.macerator':[101,102,103,104,1859,1860,1861]
 },
  machineCircuits:{
   'gt.recipe.chemicalreactor':{1450:2},
   'gt.recipe.largechemicalreactor':{1363:2}
  },
  unimplementedMaps:[
  'gt.recipe.packager','gtpp.recipe.chemicaldehydrator','gg.recipe.componentassemblyline'
 ],
  machineInputAlternatives:{
   'gt.recipe.fakeAssemblylineProcess':{
    [machine(36)]:coolant180,[machine(37)]:coolant360,[machine(38)]:coolant360,
    [machine(46)]:coolant180,[machine(47)]:coolant360,[machine(48)]:coolant360,
    [machine(1132)]:[
     {input:machine(1822),count:32,alternatives:[machine(1802)]},
     {input:'gregtech:gt.metaitem.01@32723',count:64,alternatives:['gregtech:gt.metaitem.01@32722']}
    ]
   }
  },
  excludedCraftAlternatives:{43780:tofu,44494:tofu,54384:tofu,54385:tofu,56393:'TConstruct:strangeFood@1'},
  itemNames:{'miscutils:itemCellIodine@0':'熔融碘单元','gregtech:gt.blockglass1@0':'防爆玻璃'},
  nativeDurations:{
   'gt.recipe.alloysmelter':{8025:79,8563:128,8574:128,8598:128,8599:128,8600:128,8603:128},
   'gt.recipe.extruder':{7560:79,8846:128,8918:128,9113:128,9116:128,9119:128,9134:128},
   'gt.recipe.fluidextractor':{8152:20},
   'gt.recipe.fluidsolidifier':{425:20}
  }
 };
})(typeof window!=='undefined'?window:globalThis);
