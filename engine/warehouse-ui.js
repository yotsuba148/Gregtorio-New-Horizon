(function(root) {
  'use strict';

  const trashIcon = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">' +
    '<path fill="currentColor" d="M6.5 1h3v1H13v1.6H3V2h3.5V1z M3.4 4.8h9.2l-.8 9.1a1.1 1.1 0 0 1-1.1 1H5.3a1.1 1.1 0 0 1-1.1-1L3.4 4.8z"/></svg>';
  let view;

  function slotTip(S, stack) {
    const contents = stack.entityUid && DROPPED_ITEMS.packedDescription(S, stack);
    return contents ? nameOf(stack.k) + '，' + contents : nameOf(stack.k);
  }

  function slotBody(stack) {
    return iconHtml(stack.k, 34) + (stack.n > 1 ? '<span class="cnt">' + stack.n + '</span>' : '');
  }

  function slotHtml(S, stack, box, index) {
    const attrs = ' data-cslot="' + box + '" data-i="' + index + '"';
    return stack
      ? '<div class="cslot"' + attrs + ' data-tip="' + esc(slotTip(S, stack)) + '">' + slotBody(stack) + '</div>'
      : '<div class="cslot empty"' + attrs + '></div>';
  }

  // Record the fields shown by a slot so in-place quantity changes are visible too.
  function snapshot(stack) {
    return stack ? {k:stack.k, n:stack.n, entityUid:stack.entityUid} : null;
  }

  function sameSlot(before, stack) {
    return before?.k === stack?.k && before?.n === stack?.n && before?.entityUid === stack?.entityUid;
  }

  function makeChest(S, chest, index) {
    const node = document.createElement('div');
    node.className = 'chest';
    node.dataset.warehouseSelect = chest.itemStoreId;
    const slots = Array.from(chest.slots);
    node.innerHTML = '<div class="chead" role="button" tabindex="0">' + iconHtml('minecraft:chest@0',28) +
      '<input class="cname" maxlength="12" spellcheck="false" title="点击改名">' +
      '<span class="chest-target-badge"></span><div class="chest-actions">' +
      '<button class="btn" data-csort title="排序并合并同类堆">整理</button>' +
      '<button class="btn" data-ctop title="只存入箱内已有的物品种类">补齐</button>' +
      '<button type="button" class="cdel" data-cdel title="删除箱子和里面的物品" aria-label="删除箱子">' +
      trashIcon + '</button></div></div>' +
      '<div class="cgrid' + (slots.length === 27 ? ' cgrid-standard' : '') + '">' +
      slots.map((stack, slot) => slotHtml(S, stack, index, slot)).join('') + '</div>';
    const header = node.firstElementChild, grid = node.lastElementChild;
    return {node, header, grid, input:header.querySelector('.cname'), badge:header.querySelector('.chest-target-badge'),
      buttons:Array.from(header.querySelectorAll('.chest-actions button')),
      cells:Array.from(grid.children), stacks:slots.map(snapshot)};
  }

  function syncChestSlots(S, entry, chest, index) {
    const { cells, stacks, grid } = entry;
    const { slots } = chest;
    if (cells.length !== slots.length) grid.classList.toggle('cgrid-standard', slots.length === 27);
    const replaced = entry.chest !== chest;
    for (let i = 0; i < slots.length; i++) {
      const stack = slots[i], node = cells[i];
      if (!node) {
        grid.insertAdjacentHTML('beforeend', slotHtml(S, stack, index, i));
        cells.push(grid.lastElementChild);
      } else {
        if (entry.index !== index) node.dataset.cslot = index;
        if (sameSlot(stacks[i], stack)) {
          if (replaced && stack?.entityUid) node.dataset.tip = slotTip(S, stack);
          continue;
        }
        node.classList.toggle('empty', !stack);
        if (stack) {
          node.dataset.tip = slotTip(S, stack);
          node.innerHTML = slotBody(stack);
        } else {
          node.removeAttribute('data-tip');
          node.replaceChildren();
        }
      }
      stacks[i] = snapshot(stack);
    }
    while (cells.length > slots.length) cells.pop().remove();
    stacks.length = slots.length;
  }

  function chestCard(S, chest, index, entry, selected, active) {
    if (!entry) entry = makeChest(S, chest, index);
    else syncChestSlots(S, entry, chest, index);
    entry.chest = chest;
    const { node, header, input, buttons, badge } = entry;
    if (entry.index !== index) {
      node.dataset.cdrop = index;
      input.dataset.cname = index;
      buttons[0].dataset.csort = index;
      buttons[1].dataset.ctop = index;
      buttons[2].dataset.cdel = index;
      entry.index = index;
    }
    if (entry.name !== chest.name) {
      header.setAttribute('aria-label', '选择' + chest.name + '作为快速存入目标');
      entry.name = chest.name;
    }
    if (input !== active && input.value !== chest.name) input.value = chest.name;
    const target = chest.itemStoreId === selected;
    if (entry.target !== target) {
      node.classList.toggle('selected', target);
      header.setAttribute('aria-pressed', String(target));
      badge.textContent = target ? '存入目标' : '';
      entry.target = target;
    }
    return entry;
  }

  function drawerCard(drawer, entry) {
    const stack = WAREHOUSE_DRAWERS.stored(drawer);
    if (entry && sameSlot(entry.stack, stack)) return entry;
    view.template.innerHTML = DRAWER_UI.card(drawer);
    const fresh = view.template.content.firstElementChild;
    if (entry) UI_KIT.sync(entry.node, fresh);
    else entry = {node:fresh};
    entry.stack = snapshot(stack);
    return entry;
  }

  function syncCards(host, entries, rows, idOf, render) {
    const ids = new Set(rows.map(idOf));
    let scroll;
    for (const [id, entry] of entries) {
      if (ids.has(id)) continue;
      scroll ??= host.scrollTop;
      entry.node.remove();
      entries.delete(id);
    }
    let next = host.firstElementChild;
    rows.forEach((record, index) => {
      const id = idOf(record);
      const entry = render(record, index, entries.get(id));
      entries.set(id, entry);
      if (entry.node !== next) {
        scroll ??= host.scrollTop;
        host.insertBefore(entry.node, next);
      }
      next = entry.node.nextElementSibling;
    });
    if (scroll > 0) host.scrollTop = scroll;
  }

  function render(S) {
    if (!view) {
      const chests = document.getElementById('chestpage'), drawers = document.getElementById('warehouse-drawers');
      UI_KIT.mount(document.getElementById('page-chest'));
      view = { chests, drawers, chestCards:new Map(), drawerCards:new Map(), template:document.createElement('template'),
        chestCount:document.getElementById('warehouse-chest-count'), drawerCount:document.getElementById('warehouse-drawer-count') };
    }
    const stamp = WAREHOUSE_DRAWERS.revision(S);
    if (view.drawerStamp !== stamp) {
      const drawers = WAREHOUSE_DRAWERS.list(S);
      const label = drawers.length + ' 个抽屉';
      if (view.drawerCount.textContent !== label) view.drawerCount.textContent = label;
      syncCards(view.drawers, view.drawerCards, drawers, m => m.uid, (m, _, entry) => drawerCard(m, entry));
      view.drawerStamp = stamp;
    }
    const { targetId } = WAREHOUSE.ensure(S);
    const label = S.chests.length + ' 个箱子';
    if (view.chestCount.textContent !== label) view.chestCount.textContent = label;
    const active = document.activeElement;
    syncCards(view.chests, view.chestCards, S.chests, c => c.itemStoreId,
      (chest, index, entry) => chestCard(S, chest, index, entry, targetId, active));
  }

  root.WAREHOUSE_UI = { render };
})(typeof window !== 'undefined' ? window : globalThis);
