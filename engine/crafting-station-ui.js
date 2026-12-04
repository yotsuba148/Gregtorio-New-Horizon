(function () {
  'use strict';
  const Station = CRAFTING_STATION;
  const sideNames = ['上','右','下','左'];
  const panels = new WeakMap();
  const empty = '<span class="station-empty">空</span>';
  function slot(stack, label, ref) {
    return '<button class="line-storage-slot" aria-label="'+esc(label)+'" data-tip="'+esc(label)+'"'+
      (ref?' data-transfer-ref="'+esc(JSON.stringify(ref))+'"':'')+'>'+
      (stack?iconHtml(stack.k,27)+(stack.n>1?'<b>'+stack.n+'</b>':''):'')+'</button>';
  }

  function refresh(host, machine) {
    const panel = panels.get(host);
    if (!panel) return;
    const sig = JSON.stringify(machine.ins);
    if (panel.gridStamp !== sig) {
      panel.gridStamp = sig;
      UI_KIT.patch(host.querySelector('[data-station-grid]'),machine.ins.map((stack,index) =>
        slot(stack,stack?nameOf(stack.k):'合成格 '+(index+1),{type:'machine',uid:machine.uid,kind:'in',index})).join(''));
      const result = Station.result(machine), target = host.querySelector('[data-station-result]');
      target.disabled = !result;
      target.dataset.id = result?.id || '';
      target.dataset.tip = result?nameOf(result.key):'产物';
      UI_KIT.patch(target,result?iconHtml(result.key,27)+(result.count>1?'<b>'+result.count+'</b>':''):'');
    }
    const m = panel.chests[panel.tab];
    const chest = host.querySelector('[data-station-chest]');
    if (!m || chest.hidden) return;
    const same = m.location?.kind === 'grid' && m.location.blueprintId === machine.location.blueprintId &&
      Math.abs(m.x-machine.x)+Math.abs(m.y-machine.y)===1;
    const chestSig = same ? JSON.stringify(m.ins) : '';
    if (chest._chest !== m || chest._stamp !== chestSig) {
      UI_KIT.patch(chest,same?m.ins.map((stack,index) => slot(stack,stack?nameOf(stack.k):'储物槽',
        {type:'craftStationChest',uid:machine.uid,chest:m.uid,side:panel.tab,index})).join(''):empty);
      chest._chest=m;chest._stamp=chestSig;
    }
  }

  function bind(host, m, S, save) {
    const panel = {tab:-1,page:0,chests:[],gridStamp:null};
    panels.set(host,panel);
    const query = host.querySelector('input'), recipes = host.querySelector('[data-station-recipes]');
    const chest = host.querySelector('[data-station-chest]');
    const tabs = host.querySelector('[data-station-tabs]');
    function drawRecipes() {
      const {recipes: rows,more} = Station.search(S,m,query.value,panel.page);
      UI_KIT.patch(recipes,rows.map(row=>'<article><b title="'+esc(row.name)+'">'+iconHtml(row.key,24)+esc(row.name)+'</b><span class="station-ingredients">'+
        row.ingredients.map(k=>'<span title="'+esc(nameOf(k))+'">'+iconHtml(k,17)+'</span>').join('')+'</span><div>'+
        '<button class="btn" data-station-action="fill" data-id="'+esc(row.id)+'">摆放</button> <button class="btn" data-station-action="make" data-id="'+esc(row.id)+'"'+(row.canMake?'':' disabled')+'>合成</button></div></article>').join('')+
        (query.value.trim()&&!rows.length?'<p>没有匹配的配方</p>':'')+
        (panel.page||more?'<div class="station-pagination"><button class="btn" data-station-page="-1"'+(panel.page?'':' disabled')+'>上一页</button><button class="btn" data-station-page="1"'+(more?'':' disabled')+'>下一页</button></div>':''));
    }
    function select(side) {
      panel.chests = Station.scope(S,m) || [];
      panel.tab = panel.chests[side] ? side : -1;
      const showingRecipes = panel.tab < 0;
      UI_KIT.patch(tabs,'<button class="btn" data-station-side="-1" aria-pressed="'+showingRecipes+'">配方</button>'+
        panel.chests.map((chest,i)=>chest?'<button class="btn" data-station-side="'+i+'" aria-pressed="'+(panel.tab===i)+'" data-tip="'+esc(sideNames[i]+'侧 '+nameOf(chest.k))+'" aria-label="'+esc(sideNames[i]+'侧 '+nameOf(chest.k))+'">'+iconHtml(chest.k,20)+sideNames[i]+'</button>':'').join(''));
      query.hidden = recipes.hidden = !showingRecipes;chest.hidden=showingRecipes;
      if (showingRecipes) drawRecipes();
      refresh(host,m);
    }
    query.addEventListener('input',()=>{panel.page=0;drawRecipes();});
    host.addEventListener('click',e=>{
      const tab = e.target.closest('[data-station-side]');
      if (tab) return select(+tab.dataset.stationSide);
      const pager = e.target.closest('[data-station-page]');
      if (pager) {panel.page += +pager.dataset.stationPage;return drawRecipes();}
      const action = e.target.closest('[data-station-action]');
      if (!action || action.disabled) return;
      QUESTS.observe(S);
      const result = Station.command(S,m,{operation:action.dataset.stationAction,id:action.dataset.id});
      if (result.ok) {
        markInv();markDynamic();QUESTS.observe(S);if(save)save();
        if (result.crafted) toastAt(null,'+'+result.crafted.count+' '+nameOf(result.crafted.key));
      } else toastAt(null,result.code==='OUTPUT'?'物品栏空间不足':result.code==='INPUT'?'材料不足':'合成格或箱子已变化');
      if (panel.tab < 0) drawRecipes();
      refresh(host,m);
    });
    select(-1);
  }

  LINE_STORAGE_UI.register(Station.behavior,{
    layout:'<section class="factory-crafting-station" data-uses-inventory><div class="station-work"><div class="line-storage-grid" data-station-grid></div><span aria-hidden="true">→</span><button class="line-storage-slot" data-station-result data-station-action="take" aria-label="取出产物"></button></div><nav class="drawer-capacity" data-station-tabs></nav><input type="search" placeholder="搜索配方" aria-label="搜索配方"><div data-station-recipes></div><div class="line-storage-grid" data-station-chest hidden></div></section>',
    bind,refresh,
  });
})();
