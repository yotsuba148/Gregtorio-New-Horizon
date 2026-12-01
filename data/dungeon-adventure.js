(function(){
 'use strict';
 const rewards=[
  ['minecraft:stone@0',100,32],
  ['minecraft:sand@0',95,32],
  ['minecraft:clay_ball@0',90,32],
  ['minecraft:stick@0',80,8],
  ['gregtech:gt.metaitem.01@11035',80,4,8],
  ['minecraft:iron_ingot@0',70,3,12],
  ['gregtech:gt.metaitem.01@11057',70,4,8],
  ['gregtech:gt.metaitem.01@11300',45,1,7],
  ['minecraft:dye@4',45,7,16],
  ['minecraft:gold_ingot@0',45,5,9],
  ['gregtech:gt.metaitem.01@11305',40,3,6],
  ['minecraft:obsidian@0',35],
  ['minecraft:emerald@0',30,1,8],
  ['gregtech:gt.metaitem.01@32716',30],
  ['gregtech:gt.metaitem.01@32700',30],
  ['minecraft:diamond@0',30],
  ['IC2:itemPartCircuit@0',15],
  ['minecraft:brewing_stand@0',15],
  ['IronChest:BlockIronChest@4',13],
  ['gregtech:gt.blockmachines@9240',10],
  ['gregtech:gt.metaitem.01@11367',10,1,4],
  ['gregtech:gt.blockmachines@817',9],
  ['gregtech:gt.blockmachines@9250',8],
  ['IronChest:BlockIronChest@2',5]
 ];
 const action={
  id:'dungeon_expedition',name:'地牢探险',dim:'overworld',group:'wilds',
  icon:'minecraft:iron_bars@0',time:60,timing:'search',effortTimeIsIdleDesign:true,
  hoverDescription:'各种稀奇古怪但是有用的奖励！',outputDescription:'随机获得一项地牢奖励',
  out:[],outputOverflow:'drops',randomOutputs:rewards.map(([k,weight,n=1,max])=>
   max==null?{k,weight,n}:{k,weight,min:n,max})
 };
 GD.sources.push(action);
 ACTIVITIES.register(action);
})();
