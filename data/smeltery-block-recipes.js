(function(){
 'use strict';
 const map='tconstruct:basin';
 const blocks={
  'iron.molten':'minecraft:iron_block@0',
  'gold.molten':'minecraft:gold_block@0',
  'copper.molten':'gregtech:gt.blockmetal2@7',
  'tin.molten':'gregtech:gt.blockmetal7@7',
  'bronze.molten':'gregtech:gt.blockmetal2@0',
  'steel.molten':'gregtech:gt.blockmetal6@13',
  'aluminum.molten':'GalacticraftCore:tile.gcBlockCore@11',
  'aluminumbrass.molten':'TConstruct:MetalBlock@7',
  'alumite.molten':'TConstruct:MetalBlock@8',
  'pigiron.molten':'gregtech:gt.blockmetal5@11',
  'cobalt.molten':'gregtech:gt.blockmetal2@5',
  'ardite.molten':'TConstruct:MetalBlock@1',
  'manyullyn.molten':'TConstruct:MetalBlock@2',
  'electrum.molten':'gregtech:gt.blockmetal2@15',
  'molten.blood_infused_iron':'BloodArsenal:blood_infused_iron_block@0'
 };
 for(const [fluid,block] of Object.entries(blocks)){
  CONTENT.registerRecipe({id:'smeltery:block:'+fluid,map,in:[],out:[{k:block,n:1}],
   fin:[{f:fluid,mb:1296}],durationTicks:100});
 }
})();
