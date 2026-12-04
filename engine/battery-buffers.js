(function (root) {
  'use strict';

  const id = 'battery_buffer';
  const depletedCells = new Set([32510, 32511, 32520, 32521, 32530, 32531]
    .map(meta => 'gregtech:gt.metaitem.01@' + meta));

  function accepts(key, definition) {
    const base = CONTENT.baseKey(key);
    if (!base.startsWith('gregtech:')) return false;
    const rule = MACHINE_STORAGE.battery({ k: key });
    return !!rule && rule.tier === definition.tier && (rule.mode === -2 || rule.mode === -3);
  }

  function countCells(machine, definition) {
    let count = 0;
    for (let i = 0; i < definition.slots.in; i++) {
      const cell = machine.ins?.[i];
      if (cell && GTTransactions.count(cell) === 1 && accepts(cell.k, definition)) count++;
    }
    return count;
  }

  function tick(machine, context) {
    const definition = context.definition;
    const capacity = definition.energyCapacity;
    // Choose one direction for the whole tick so every cell can run at its own rate.
    const before = machine.eu;
    const third = Math.floor(capacity / 3);
    const direction = before < third ? 'discharge' : Math.floor(before / 2) > third ? 'charge' : null;
    if (!direction) return false;
    let energy = before;
    for (let i = 0; i < definition.slots.in; i++) {
      const cell = machine.ins[i];
      if (!cell || GTTransactions.count(cell) !== 1 || !accepts(cell.k, definition)) continue;
      energy += MACHINE_STORAGE.transferEnergy(cell, energy, capacity, direction);
    }
    machine.eu = energy;
    return before !== energy;
  }

  function status(machine, definition, make) {
    return countCells(machine, definition)
      ? make('stored', machine, '储能')
      : make('empty', machine, '未安装电池');
  }

  function layout(definition, helpers) {
    const size = Math.sqrt(definition.slots.in);
    const cells = helpers.grid(definition.slots.in, 4, 4, size)
      .map(([x, y], index) => ({ kind: 'in', index, x, y }));
    return { cells, progress: null, circuit: null };
  }

  function transport(context) {
    const { index, cell, side, kind, direction, payload } = context;
    const machine = index[cell];
    const definition = machine && DEFS.of(machine.k);
    if (definition?.behavior !== id) return;
    if (kind !== 'item' || !ENTITIES.active(machine) ||
        !TRANSPORT_PORTS.coverAllows(machine, side, kind, direction)) return null;
    const slots = machine.ins;
    if (direction === 'import') {
      if (!payload || payload.entityUid || !accepts(payload.k, definition)) return null;
      const at = Array.from({ length: definition.slots.in }, (_, i) => i).find(i => !slots[i]);
      if (at == null) return null;
      const handler = TRANSPORT_PORTS.itemHandler(slots, CORE.slotBox([null]), machine, null, [at]);
      return TRANSPORT_PORTS.withItemSlotPlan(handler, at, () => null, (state, item, amount) => {
        const moved = amount >= 1 && !state.stack && accepts(item.k, definition) ? 1 : 0;
        return { moved, stack: moved ? { ...item, n: 1 } : state.stack };
      });
    }
    // Ordinary charged cells stay installed. Only the spent acid and mercury cells are extractable.
    const spent = slots.map(item => item && depletedCells.has(CONTENT.baseKey(item.k)) &&
      MACHINE_STORAGE.charge(item) === 0n ? item : null);
    if (!spent.some(Boolean)) return null;
    const view = CORE.slotBox(spent.slice());
    return TRANSPORT_PORTS.itemHandler(slots, view, machine, () => {
      spent.forEach((item, i) => { if (item) slots[i] = view.arr[i]; });
    });
  }

  ENGINE.registerBehavior(id, {
    tick, layout, status,
    slotCaps: { in: Array(16).fill(1) },
    acceptsItem: (machine, key) => accepts(key, DEFS.of(machine.k)),
    inputAmps: (machine, definition) => countCells(machine, definition) * 2,
    outputAmps: (machine, definition) => machine.eu >= definition.minimumOutputEnergy + definition.volt
      ? countCells(machine, definition) : 0
  });
  TRANSPORT_PORTS.register({ resolve: transport });
  function itemText(key, stack) {
    const rule = MACHINE_STORAGE.battery({k:key});
    if (!rule || !accepts(key, rule)) return '';
    const capacity = formatEU(BigInt(rule.capacity));
    const charge = stack ? formatEU(MACHINE_STORAGE.charge(stack)) + ' / ' + capacity : capacity;
    return charge + ' EU\n' + formatEU(rule.transfer) + ' EU/t';
  }

  function ampText(key, machine) {
    const definition = DEFS.of(key);
    if (definition?.behavior !== id) return '';
    return (machine ? countCells(machine, definition) : definition.slots.in) + 'A';
  }

  function formatEU(value) { return String(value).replace(/\B(?=(?:\d{3})+(?!\d))/g, ','); }
  root.BATTERY_BUFFERS = {itemText,ampText};
})(typeof window !== 'undefined' ? window : globalThis);