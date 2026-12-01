(function(){
 'use strict';
 const id=910313, prerequisite=910301;
 const after=GD.quests.findIndex(q=>q.id===prerequisite);
 if(after<0||GD.quests.some(q=>q.id===id))return;
 const {chap,chapcn,chapi}=GD.quests[after];
 GD.quests.splice(after+1,0,{id,chap,chapcn,chapi,name:'RC集水器',
  desc:'用 26 块 RC集水器搭出集水结构。放在露天，下雨时能多收一些水。',
  pre:[prerequisite],items:[],icon:'Railcraft:machine.alpha@14'});
 GD.questRules.rules[id]={pre:[prerequisite],preLogic:'AND',taskLogic:'AND',
  groups:[{type:'waterCollector',label:'建成一座 RC集水器',items:[]}]};
})();
