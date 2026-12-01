(function(root){
 'use strict';
 var controller='idle:distributor@0',casing='gregtech:gt.blockcasings2@0';
 function item(k,name){CONTENT.registerItem({k:k,base:k,id:k.split('@')[0],meta:Number(k.split('@')[1]),name:name,maxStack:64});if(!GD.catalog.includes(k))GD.catalog.push(k);}
 item(controller,'分料器');
 var definition={key:controller,cat:'ordered_distributor',cn:'分料器',tag:'多方块物流',behavior:'ordered_distributor',structureProfile:'ordered_distributor',multiblock:true,requiresStructure:true,compactMultiblock:true,windowWidth:660,energyCapacity:0,startEnergy:0,volt:0,tier:0,amperage:0,slots:{in:0,out:0},fluidInputTanks:[],fluidOutputTanks:[],controlCircuit:false,controllerCircuit:false,inputIsolationFixed:false,supportsCovers:false,supportsVoidProtection:false,logisticsDevice:true};
 GD.extraMachineDefinitions.push(definition);DEFS.register(definition);
 var faces=GD.faceIcons||(GD.faceIcons={}),grid=GD.gridFaceIcons||(GD.gridFaceIcons={});
 faces[controller]=grid[controller]='modicons/distributor/controller.svg';
 for(var t=0;t<=9;t++){
  var key='idle:output_assembly@'+t,bus=MULTIBLOCKS.spec('gregtech:gt.blockmachines@'+(80+t)),tank=MULTIBLOCKS.spec('gregtech:gt.blockmachines@'+(60+t));
  item(key,'输出总成('+DEFS.tagOf(t)+')');faces[key]=grid[key]='modicons/distributor/output-'+t+'.svg';
  MULTIBLOCKS.registerPort(key,{type:'outputAssembly',hatchRoles:['itemOut','fluidOut'],itemOut:true,fluidOut:true,slots:bus.slots,capacity:tank.capacity,tier:t,voltage:bus.voltage});
  CONTENT.registerRecipe({id:'idle:output-assembly:'+t,map:'gt.recipe.assembler',in:[{k:bus.k,n:1},{k:tank.k,n:1}],out:[{k:key,n:1}],durationTicks:100,eut:30});
 }
 CONTENT.registerRecipe({id:'idle:distributor',map:'gt.recipe.assembler',in:[{k:'gregtech:gt.blockmachines@14',n:1},{k:'gregtech:gt.metaitem.01@32633',n:2},{k:'gregtech:gt.metaitem.01@32613',n:1},{k:'appliedenergistics2:item.ItemMultiMaterial@24',n:2}],out:[{k:controller,n:1}],durationTicks:400,eut:1920});
 root.DISTRIBUTOR_CONTENT={key:controller,casing:casing,maxPositions:16};
})(typeof window!=='undefined'?window:globalThis);
