(function(root){
 'use strict';
 function setText(node,value){if(node.textContent!==value)node.textContent=value;}

 RESOURCE_UI.registerPanel('water_collector',function(host,m,S,save){
  host.innerHTML='<div class="mb-port-heading"><strong>集水</strong></div>'+
   '<label class="mb-body-detail-row"><span>环境</span><select data-water-climate="1"></select></label>'+
   '<div class="mb-body-detail-row"><span>出水</span><span>外壁接水管</span></div><div class="water-legacy-items"></div>';
  var select=host.querySelector('[data-water-climate]');
  Object.keys(WATER.climates).forEach(function(id){
   var option=document.createElement('option');option.value=id;option.textContent=WATER.climates[id].name;select.appendChild(option);
  });
  select.value=m.waterClimate||'temperate';
  select.onchange=function(){
   m.waterClimate=select.value;
   if(save)save();
   if(typeof root.toastAt==='function')root.toastAt(null,'集水环境已改为'+WATER.climates[select.value].name);
  };
  var recovery=host.querySelector('.water-legacy-items');
  host._refresh=function(){
   if(recovery._input===m.ins&&recovery._output===m.outs&&!m.ins.some(Boolean)&&!m.outs.some(Boolean))return;
   var html=['ins','outs'].flatMap(function(field){return (m[field]||[]).map(function(stack,index){
    if(!stack)return '';
    var ref={type:'waterRecovery',uid:m.uid,field:field,index:index};
    return '<button type="button" class="mb-slot" data-transfer-ref="'+root.esc(JSON.stringify(ref))+'">'+
     root.iconHtml(stack.k,28)+'<b>'+stack.n+'</b></button>';
   });}).join('');
   if(recovery._html!==html){UI_KIT.patch(recovery,html);recovery._html=html;}
   recovery._input=m.ins;recovery._output=m.outs;
  };
  host._refresh();
 });

 RESOURCE_UI.registerPanel('rc_boiler',function(host,m){
  var size=RC_MACHINES.boilerSize(m),fuel=DEFS.of(m.k).slots.in>0?'固态燃料':'液态燃料';
  host.innerHTML='<div class="mb-port-heading"><strong>'+(size.high?'高压':'低压')+'</strong>'+
   '<span>'+size.width+' × '+size.width+' × '+size.layers+'</span></div>'+
   '<div class="mb-body-detail-row"><span>炉温</span><strong data-rc-heat></strong></div>'+
   '<div class="mb-body-detail-row"><span>底层输入</span><span>水与'+fuel+'</span></div>'+
   '<div class="mb-body-detail-row"><span>上层输出</span><span>蒸汽</span></div>';
  var heat=host.querySelector('[data-rc-heat]');
  host._refresh=function(){setText(heat,RC_MACHINES.boilerHeat(m).toFixed(1)+' °C');};
  host._refresh();
 });
})(typeof window!=='undefined'?window:globalThis);
