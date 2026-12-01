(function(root){
 'use strict';
 function rememberOpener(panel){
  let trigger,opener;
  function capture(e){
   if(panel.contains(e.target))return;
   trigger=e.target.closest?.('button, a[href], input, select, [tabindex], [data-uid]')||
    document.activeElement;
  }
  root.addEventListener('pointerdown',capture,true);
  root.addEventListener('click',capture,true);
  new MutationObserver(records=>{
   if(panel.hidden){opener=null;return;}
   if(records.some(record=>record.oldValue!==null)&&trigger&&!panel.contains(trigger))opener=trigger;
  }).observe(panel,{attributes:true,attributeOldValue:true,attributeFilter:['hidden']});
  return ()=>opener;
 }
 function modalOpen(){return !!document.querySelector('dialog[open]');}
 function scope(selector){return target=>!!target?.closest?.(selector);}
 function topbar(layers){
  const entries=layers.map(({selector,trigger,close,related})=>({
   active:()=>!!document.querySelector(selector+':not([hidden])'),
   scope:scope(selector+','+trigger), trigger:scope(trigger), close, related,
   opener:()=>document.querySelector(trigger)
  }));
  return {
   isTrigger:target=>entries.some(entry=>entry.trigger(target)),
   switchTo(target){
    const selected=entries.find(entry=>entry.trigger(target));
    if(!selected)return false;
    entries.forEach(entry=>{if(entry!==selected&&entry.active())entry.close();});
    return true;
   },
   active:()=>entries.find(entry=>entry.active()),
   entries
  };
 }
 function onEscape(layers){
  root.addEventListener('keydown',e=>{
   if(e.key!=='Escape'||e.defaultPrevented||e.isComposing||e.repeat||modalOpen())return;
   const opened=layers.filter(layer=>layer.active());
   const layer=opened.find(candidate=>candidate.scope?.(e.target))||opened[0];
   if(!layer)return;
   const target=layer.opener?.();
   e.preventDefault();
   layer.close();
   UI_KIT.focus(target);
  });
 }
 root.UI_OVERLAYS={rememberOpener,onEscape,modalOpen,scope,topbar};
})(window);
