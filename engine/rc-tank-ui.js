(function(root){
 'use strict';var T=RC_TANKS;
 function body(m,u){var stored=m.tanksIn&&m.tanksIn[0],s=T.size(m),bounds=MULTIBLOCKS.bounds(m),r=T.ensure(m),t=T.type(m),h='<div class="rc-tank-body'+(t.steel?' steel':'')+'" data-rc-tank-body style="width:'+bounds.w*u+'px;height:'+bounds.h*u+'px">';
  h+='<div class="rc-tank-interior" style="left:'+u+'px;top:'+u+'px;width:'+(bounds.w-2)*u+'px;height:'+(bounds.h-2)*u+'px">'+FLUID_RENDERER.html(stored,T.capacity(m),{fillClass:'rc-tank-liquid'}).replace('data-fluid-level','data-fluid-level data-ui-preserve')+'</div>';
  var installed=m.structure?.installedParts||[],walls=T.amount(installed,t.wall),windows=T.amount(installed,t.gauge),faces=T.candidates(m);
  for(var y=0;y<s.height;y++)for(var x=0;x<s.width;x++){var edge=x===0||y===0||x===s.width-1||y===s.height-1,id=faces.find(function(f){return f.startsWith(x+','+y+',');}),valve=id&&r.valves.includes(id),gap=!!m.uid&&!valve&&!(edge?walls:windows),file=valve?'v':edge?'s':'g',point=MULTIBLOCKS.point(m,x,y);h+='<span class="rc-tank-cell'+(edge?' edge':' window')+(gap?' missing':'')+'" data-rc-cell="'+(id||'')+'" style="left:'+point.x*u+'px;top:'+point.y*u+'px;width:'+u+'px;height:'+u+'px"><img src="modicons/phase84/rctank-'+file+'.png" alt="">'+(valve&&u<64?'<i class="rc-valve-mark">'+({input:'入',output:'出',both:'双'})[T.mode(m,id)]+'</i>':'')+'</span>';}
  return h+'</div>';
 }
 function signature(m){return JSON.stringify([m.rotation,m.rcTank,m.structure&&m.structure.formed]);}
 function fluid(m,host){FLUID_RENDERER.update(host,m.tanksIn&&m.tanksIn[0],T.capacity(m));}
 function refreshBody(m,host){var n=host.querySelector('[data-rc-tank-body]'),sig=signature(m);if(!n)return;if(!n.dataset.signature)n.dataset.signature=sig;if(n.dataset.signature!==sig){var next=document.createElement('div');next.innerHTML=body(m,64);n.replaceWith(next.firstElementChild);n=host.querySelector('[data-rc-tank-body]');n.dataset.signature=sig;}fluid(m,host);}
 function mount(host,m,S,save){if(host._rcMachine===m){host._refresh();return;}host._rcMachine=m;var selected=T.ensure(m).valves[0],moving=null,last='';
  var pane='<div class="rc-tank-controls mb-port-pane"><div class="mb-port-heading"><strong data-rc-selection></strong></div>'+
   '<div class="rc-valve-modes" role="group" aria-label="阀门用途"><button class="btn" data-rc-mode="input">输入</button><button class="btn" data-rc-mode="output">输出</button><button class="btn" data-rc-mode="both">双向</button></div>'+
   '<div class="rc-tank-actions"><button class="btn" data-rc-install>安装阀门</button><button class="btn" data-rc-move>移动阀门</button><button class="btn" data-rc-remove>拆下阀门</button><button class="btn" data-rc-cancel hidden>取消移动</button></div>'+
   '<button type="button" class="io-toggle" data-rc-auto role="switch"><span>流体自动输出</span><i class="io-switch-track" aria-hidden="true"></i></button></div>';
  host.innerHTML='<section class="rc-tank-panel"><div class="mb-structure-heading"><span class="mb-formed" data-rc-status></span><span class="rc-tank-size"></span></div>'+
   MULTIBLOCK_LAYOUT.splitPreview('<div class="rc-tank-map"></div>',pane)+
   '<div class="mb-material-zone">'+MULTIBLOCK_LAYOUT.column('固定','mb-fixed',MULTIBLOCK_LAYOUT.fixedFill('class="btn" data-rc-fill'))+'</div></section>';
  function feedback(r){if(!r.ok){if(typeof toast==='function')toast(r.code==='CONTENTS'?'先清空储罐中的流体':r.code==='LAST_VALVE'?'至少保留一个阀门':r.code==='OCCUPIED'?'这里已有阀门':'结构材料不足');return;}if(save)save();if(typeof markInv==='function')markInv();if(typeof renderInv==='function')renderInv();refresh();if(root.__fxRepaint)root.__fxRepaint();}
  host.addEventListener('click',function(e){var page=e.target.closest('[data-mb-page]');if(page){MULTIBLOCK_LAYOUT.activatePage(page);return;}var cell=e.target.closest('[data-rc-cell]');if(cell&&cell.dataset.rcCell){var id=cell.dataset.rcCell;if(moving){var r=T.valve(S,m,'move',moving,id);if(r.ok){moving=null;selected=id;}feedback(r);}else{selected=id;refresh();}return;}
   if(e.target.closest('[data-rc-fill]'))feedback(STRUCTURES.fillFixed(S,m));
   else if(e.target.closest('[data-rc-install]'))feedback(T.valve(S,m,'install',selected));
   else if(e.target.closest('[data-rc-remove]'))feedback(T.valve(S,m,'remove',selected));
   else if(e.target.closest('[data-rc-move]')){moving=selected;refresh();}
   else if(e.target.closest('[data-rc-cancel]')){moving=null;refresh();}
   else if(e.target.closest('[data-rc-auto]')){m.autoFluids=!m.autoFluids;feedback({ok:true});}
   else if(e.target.closest('[data-rc-mode]'))feedback(T.setMode(m,selected,e.target.closest('[data-rc-mode]').dataset.rcMode));
  });
  function refresh(){var r=T.ensure(m),s=T.size(m),formed=!!(m.structure&&m.structure.formed),sig=signature(m);host.querySelector('[data-rc-status]').textContent=formed?'已建成':'未建成';host.querySelector('.rc-tank-size').textContent=s.width+' × '+s.width+' × '+s.height;
   var map=host.querySelector('.rc-tank-map');if(sig!==last){map.innerHTML=body(m,30);var viewport=host.querySelector('.mb-map-host');MULTIBLOCK_LAYOUT.preview(viewport,viewport.firstElementChild,host.querySelector('.mb-view-tools')).draw();last=sig;}fluid(m,map);map.querySelectorAll('[data-rc-cell]').forEach(function(n){var id=n.dataset.rcCell;n.classList.toggle('selected',id===selected);if(id){n.setAttribute('role','button');var tip=r.valves.includes(id)?'阀门':'可安装阀门';n.setAttribute('aria-label',tip);if(r.valves.includes(id))n.removeAttribute('data-tip');else if(n.dataset.tip!==tip)n.dataset.tip=tip;}});
   var has=r.valves.includes(selected);host.querySelector('[data-rc-selection]').textContent=moving?'选择新位置':has?'阀门':'罐壁';
   host.querySelector('.rc-valve-modes').style.visibility=has&&!moving?'visible':'hidden';
   var mode=has?T.mode(m,selected):null;
   host.querySelectorAll('[data-rc-mode]').forEach(function(b){
    var active=mode===b.dataset.rcMode;
    b.disabled=!has||!!moving;
    b.classList.toggle('on',active);
    b.setAttribute('aria-pressed',String(active));
   });
   host.querySelector('[data-rc-install]').hidden=has||!!moving;host.querySelector('[data-rc-move]').hidden=!has||!!moving;host.querySelector('[data-rc-remove]').hidden=!has||!!moving;host.querySelector('[data-rc-remove]').disabled=r.valves.length<=1;host.querySelector('[data-rc-cancel]').hidden=!moving;
   var rows=T.fixedParts(m).map(function(p){
    return MULTIBLOCK_LAYOUT.fixedRow(p.k,GD.items[p.k]||CONTENT.item(p.k).name,T.amount(m.structure?.installedParts||[],p.k),p.n);
   });MULTIBLOCK_LAYOUT.page(host.querySelector('.mb-fixed'),rows);
   host.querySelector('[data-rc-fill]').disabled=formed;host.querySelector('[data-rc-auto]').setAttribute('aria-checked',String(!!m.autoFluids));
  }host._refresh=refresh;refresh();
 }
 Object.keys(STRUCTURES.profiles).forEach(function(id){var p=STRUCTURES.profiles[id];if(T.type({k:p.key})){p.bodyHtml=body;p.mount=mount;p.refreshBody=refreshBody;}});
})(typeof window!=='undefined'?window:globalThis);
