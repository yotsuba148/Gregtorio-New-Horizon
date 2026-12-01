/* Strip retired tool instance data from save records before runtime restoration. */
(function(root){
 'use strict';

 function keyFor(key,tag){
  return CONTENT.canonicalKey(SAVE_PICK_PROGRESSION.keyForLegacy(key,tag));
 }

 function migrate(S){
  for(const stack of Object.values(S.tools||{})){
   if(stack&&stack.n==null)stack.n=1;
  }
  SAVE_ITEMS.visitSavedObjects(S,record=>{
   if(typeof record.k==='string'&&(typeof record.n==='number'||record.tinker||record.dur!=null)){
    if(record.entityUid||!PLAYER_TOOLS.isPlain(record.k))return;
    record.k=keyFor(record.k,record.tinker);
    PLAYER_TOOLS.normalize(record);
   }else if(record.kind==='item'&&typeof record.key==='string'&&typeof record.amount==='number'){
    if(record.attributes?.entityUid||!PLAYER_TOOLS.isPlain(record.key))return;
    record.key=keyFor(record.key,record.attributes?.tinker);
    delete record.attributes;
   }
  });
 }

 root.SAVE_PLAIN_TOOLS={migrate};
})(typeof window!=='undefined'?window:globalThis);
