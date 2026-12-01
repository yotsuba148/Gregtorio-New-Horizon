(function(root){
 'use strict';
 function references(value,retired){
  if(typeof value==='string')return retired.has(value);
  return !!value&&typeof value==='object'&&Object.values(value).some(child=>references(child,retired));
 }
 function cancelOrders(S,retired){
  if(!S.ae)return;
  // Keep the IDs before pattern normalization can recompute a crafting result.
  const affected=new Set(S.ae.cpus.filter(cpu=>cpu.order&&references(cpu.order,retired)).map(cpu=>cpu.id));
  S.ae.patterns=S.ae.patterns.filter(pattern=>!references(pattern,retired));
  const ae=AE_STATE.ensure(S);
  for(const cpu of ae.cpus){
   if(references(cpu.planTarget,retired)){
    delete cpu.planTarget;
    delete cpu.planFailure;
    delete cpu.planJob;
   }
   if(!cpu.order||!affected.has(cpu.id)&&!references(cpu.order,retired))continue;
   const result=AE_ORDERS.cancelPending(S,cpu);
   if(!result.ok)throw Error('ME 旧订单退料失败 '+cpu.id+' '+result.code);
   delete cpu.order.missing;
   delete cpu.order.outputBlocked;
   delete cpu.order.blocked;
  }
 }
 root.AE_SAVE_RETIRED_ITEMS={references,cancelOrders};
})(typeof window!=='undefined'?window:globalThis);
