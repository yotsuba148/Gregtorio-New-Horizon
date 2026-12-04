(function () {
  'use strict';
  const gt = (id, meta) => `gregtech:gt.${id}@${meta}`;
  const casing = (family, meta) => gt('blockcasings' + family, meta);
  const machine = id => gt('blockmachines', id);
  const ring = gt('metaitem.03', 32253), rawRing = gt('metaitem.03', 32254);
  const part = (k,n=1) => ({k,n});
  function ore(tag) {
    const key = CONTENT.data.items[CONTENT.data.ore[tag]?.[0]]?.k;
    if (!key) throw Error('Missing GT 2.9 ingredient ' + tag);
    return CONTENT.canonicalKey(key);
  }
  const plate = name => ore('plate' + name);
  const frame = name => ore('frameGt' + name);
  const tools = TOOL_CLEANUP.toolByType;

  function shapedCasing(id, output, shell, support, structure) {
    CONTENT.registerWorkbenchRecipe('gtnh29:' + id, output, 1, 3, 3, [
      shell, tools.get('hammer'), shell,
      support, structure, support,
      shell, tools.get('wrench'), shell,
    ]);
  }
  shapedCasing('mixer-casing',casing(12,13),plate('MaragingSteel300'),plate('MaragingSteel250'),frame('Polytetrafluoroethylene'));
  shapedCasing('forming-core',casing(12,14),plate('StainlessSteel'),plate('Steel'),frame('StainlessSteel'));
  shapedCasing('algae-casing',casing(12,15),plate('RoseGold'),plate('StainlessSteel'),frame('RoseGold'));
  shapedCasing('extruder-casing',casing(14,6),plate('TPVAlloy'),plate('Titanium'),frame('TungstenSteel'));
  shapedCasing('tension-resistant-casing',casing(14,7),plate('Inconel690'),plate('HSSG'),frame('Titanium'));
  CONTENT.registerWorkbenchRecipe('gtnh29:forming-press', machine(15552), 1, 1, 1, [machine(792)]);
  CONTENT.registerWorkbenchRecipe('gtnh29:chemical-bath', machine(15551), 1, 1, 1, [machine(850)]);

  function process(id,map,eut,durationTicks,ingredients,output,extra) {
    CONTENT.registerRecipe({id:'gtnh29:' + id,map:'gt.recipe.' + map,eut,durationTicks,
      in:ingredients,out:[part(output)],...extra});
  }
  process('black-steel-sheet', 'metalbender', 30, 10, [part(plate('BlackSteel'),2)],gt('sheetmetal',334),{req:[{circuit:11}]});
  process('tungsten-sheet', 'metalbender', 30, 10, [part(plate('Tungsten'),2)],gt('sheetmetal',81),{req:[{circuit:11}]});
  process('refined-graphite', 'compressor', 120, 600, [part(ore('dustGraphite'),18)],casing(13,4));
  process('alumina-raw-ring', 'press', 7680, 500, [part(ore('dustAlumina'),4)],rawRing,{req:[part(gt('metaitem.01',32322))]});
  process('alumina-ring', 'blastfurnace', 1920, 1200, [part(rawRing)],ring,{heat:4000});
  process('insulated-fluid-pipe-casing','assembler',1920,400,[part(ore('pipeLargeTitanium')),
    part(ore('pipeMediumTitanium')),part('dreamcraft:item.MicaInsulatorFoil@0',16),part(plate('StainlessSteel'),4),part(ring,2)],casing(13,2));
  process('assembling-forming-core','assembler',15,50,[part(frame('StainlessSteel')),
    part(plate('StainlessSteel'),4),part(plate('Steel'),2)],casing(12,14),{req:[{circuit:2}]});
  process('assembling-algae-casing','assembler',15,50,[part(frame('RoseGold')),
    part(plate('RoseGold'),4),part(plate('StainlessSteel'),2)],casing(12,15),{req:[{circuit:1}]});
})();
