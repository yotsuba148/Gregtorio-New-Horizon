(function(root){
 'use strict';
 var box=null,active=null,indices=new Map(),restoringFocus=false;
 function esc(s){return String(s).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];});}
 function close(){if(box)box.hidden=true;active=null;}
 function dismiss(){
  const anchor=active?.anchor;
  close();
  restoringFocus=true;
  try{UI_KIT.focus(anchor);}finally{restoringFocus=false;}
 }
 function render(){if(!active||!active.anchor.isConnected){close();return;}var needle=String(active.input.value||'').trim().toLowerCase(),q=SEARCH_TEXT.words(needle),all=CONTENT.fluids.filter(function(f){if(active.allowed&&!active.allowed(f.id)||root.CONTENT_SCOPE&&!CONTENT_SCOPE.fluidAllowed(f.id))return false;if(!indices.has(f.id))indices.set(f.id,SEARCH_TEXT.index(FLUID_PRESENTATION.name(f.id)));return SEARCH_TEXT.matches(indices.get(f.id),q);}),preferred=new Set(active.preferred||[]);all.sort(function(a,b){var an=FLUID_PRESENTATION.name(a.id),bn=FLUID_PRESENTATION.name(b.id);return Number(bn.toLowerCase()===needle)-Number(an.toLowerCase()===needle)||Number(preferred.has(b.id))-Number(preferred.has(a.id))||(needle?an.length-bn.length:0)||an.localeCompare(bn,'zh-CN');});box.querySelector('.fluid-picker-results').innerHTML=all.slice(0,40).map(function(f){return'<button type="button" data-fluid-choice="'+esc(f.id)+'">'+FLUID_PRESENTATION.html(f.id,22)+'<span>'+esc(FLUID_PRESENTATION.name(f.id))+'</span></button>';}).join('')||'<span class="fluid-picker-empty">没有匹配的流体</span>';position();}
 function position(){if(!active||!active.anchor.isConnected){close();return;}var z=typeof root.uiZoom==='function'?root.uiZoom():1,r=active.anchor.getBoundingClientRect(),h=Math.min(active.search?250:204,(window.innerHeight-16)/z),top=r.bottom/z+4;if(top+h>innerHeight/z-8)top=Math.max(8,r.top/z-h-4);box.style.cssText='left:'+Math.max(8,Math.min(r.left/z,innerWidth/z-224))+'px;top:'+top+'px;width:'+Math.max(210,Math.min(300,r.width/z))+'px;max-height:'+h+'px';box.hidden=false;}
 function open(input,options){if(restoringFocus)return;if(!box){box=document.createElement('div');box.className='fluid-picker';box.hidden=true;document.body.appendChild(box);box.addEventListener('pointerdown',function(e){if(!e.target.closest('input'))e.preventDefault();});box.addEventListener('click',function(e){var n=e.target.closest('[data-fluid-choice]');if(!n||!active)return;var pick=active.onSelect;close();pick(n.dataset.fluidChoice);});document.addEventListener('pointerdown',function(e){if(active&&e.target!==active.anchor&&!box.contains(e.target))close();},true);document.addEventListener('scroll',function(e){if(active&&!box.contains(e.target))position();},true);window.addEventListener('resize',close);}
  var search=!input.matches('input,textarea');box.innerHTML=(search?'<div class="fluid-picker-search"><input type="search" autocomplete="off" placeholder="搜索流体" aria-label="搜索流体" data-fluid-search></div>':'')+'<div class="fluid-picker-results"></div>';active=Object.assign({anchor:input,input:search?box.querySelector('input'):input,search:search},options);if(search)active.input.addEventListener('input',render);render();if(search)active.input.focus();}
 function ownsFocus(target){return !!active&&(target===active.anchor||box.contains(target));}
 root.FLUID_PICKER={open:open,refresh:render,close:close,dismiss:dismiss,ownsFocus:ownsFocus};
})(typeof window!=='undefined'?window:globalThis);
