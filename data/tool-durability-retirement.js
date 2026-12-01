(function(root){
 'use strict';
 const items=new Set(['TConstruct:materials@43','TConstruct:materials@6']);
 const quest=1127;
 GD.quests=GD.quests.filter(q=>q.id!==quest);
 const wroughtIron=GD.quests.find(q=>q.id===948);
 if(wroughtIron)wroughtIron.desc=wroughtIron.desc.replace(/锻铁常用于制造机器外壳,也可以用来制作一些耐久更好的工具\(要是你不想消耗钢的话\)\./,'锻铁常用于制造机器外壳。');
 root.TOOL_DURABILITY_RETIREMENT={items,quest};
})(typeof window!=='undefined'?window:globalThis);
