(function(root){
 'use strict';
 const retired=TOOL_DURABILITY_RETIREMENT.items;
 function migrate(S){
  SAVE_ITEMS.retire(S,retired);
  for(const field of ['quests','qever','questAchievements','questChecks'])if(S[field])delete S[field][TOOL_DURABILITY_RETIREMENT.quest];
 }
 root.SAVE_TOOL_DURABILITY={migrate};
})(typeof window!=='undefined'?window:globalThis);
