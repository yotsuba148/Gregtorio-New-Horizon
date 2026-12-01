/* Matching drawers precede the selected chest for quick deposits. */
(function(root){
 'use strict';
 function ensure(S){
  var state=S.warehouse||(S.warehouse={sequence:0,targetId:null}),used=new Set();
  state.sequence=Math.max(0,Math.floor(Number(state.sequence)||0));
  (S.chests||[]).forEach(function(chest){
   if(!chest.itemStoreId||used.has(chest.itemStoreId)){
    do{chest.itemStoreId='warehouse-'+(++state.sequence);}while(used.has(chest.itemStoreId)||(S.chests||[]).some(function(other){return other!==chest&&other.itemStoreId===chest.itemStoreId;}));
   }
   used.add(chest.itemStoreId);
  });
  if(!used.has(state.targetId))state.targetId=(S.chests||[])[0]?.itemStoreId||null;
  return state;
 }
 function selected(S){var state=ensure(S);return(S.chests||[]).find(function(c){return c.itemStoreId===state.targetId;})||null;}
 function select(S,id){var state=ensure(S);if(!(S.chests||[]).some(function(c){return c.itemStoreId===id;}))return false;state.targetId=id;return true;}
 function target(S){var chest=selected(S);return chest?{type:'chest',storeId:chest.itemStoreId,group:true}:null;}
 function targets(S,stack){
  var refs=WAREHOUSE_DRAWERS.targets(S,stack),chest=target(S);
  if(chest)refs.push(chest);
  return refs;
 }
  function organizeDrawers(S) {
    const drawers = WAREHOUSE_DRAWERS;
    const destinations = new Map();
    for (const m of drawers.list(S)) {
      const stack = drawers.stored(m);
      if (!stack || !drawers.available(m, stack)) continue;
      const key = CONTENT.canonicalKey(stack.k);
      if (!destinations.has(key)) destinations.set(key, { drawers: [], index: 0 });
      destinations.get(key).drawers.push(m);
    }
    if (!destinations.size) return 0;

    let total = 0;
    (S.chests || []).forEach((chest, box) => {
      chest.slots.forEach((stack, index) => {
        if (!drawers.canStore(stack)) return;
        const row = destinations.get(CONTENT.canonicalKey(stack.k));
        if (!row) return;
        const from = { type: 'chest', box, index };
        while (chest.slots[index] && row.index < row.drawers.length) {
          const m = row.drawers[row.index];
          const result = ITEM_TRANSFER.move(S, from, drawers.reference(m), { swap: false });
          if (!result.ok || !drawers.available(m, stack)) row.index++;
          if (result.ok) total += result.moved;
        }
      });
    });
    return total;
  }

 root.WAREHOUSE={ensure:ensure,selected:selected,select:select,target:target,targets:targets,organizeDrawers:organizeDrawers};
})(typeof window!=='undefined'?window:globalThis);

STATE_SCHEMA.register("warehouse",["warehouse"]);
