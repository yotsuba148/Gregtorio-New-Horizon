(function(root){
  'use strict';
  const content=root.CONTENT, data=content.data;
  const machine=meta=>'gregtech:gt.blockmachines@'+meta;
  const component=meta=>'gregtech:gt.metaitem.01@'+meta;

  // These seven recipes supplement the imported crafting table.
  const supplements=[
    [226,1123,'HV',32670,17085,11,'minecraft:beacon@0'],
    [227,1124,'EV',32671,17084,12,'minecraft:beacon@0'],
    [228,1125,'IV',32672,17129,13,'minecraft:beacon@0'],
    [557,1127,'HV',32670,17085,11,machine(1123)],
    [558,1128,'EV',32671,17084,12,machine(1124)],
    [559,1129,'IV',32672,17070,13,machine(1124)],
    [560,1130,'LuV',32673,17129,13,machine(1125)]
  ];
  const outputs=new Set(data.crafting.map(row=>data.items[row[1]].k));
  for(const [id,meta,tier,sensor,plate,hull,base] of supplements){
    const output=machine(meta);
    if(outputs.has(output))continue;
    const circuits=content.ingredientChoices('dreamcraft:item.Circuit'+tier+'@0');
    content.registerWorkbenchRecipe('gen:add:'+id,output,1,3,3,[
      circuits,component(sensor),circuits,
      component(plate),machine(hull),component(plate),
      circuits,base,circuits
    ]);
  }
})(typeof window!=='undefined'?window:globalThis);
