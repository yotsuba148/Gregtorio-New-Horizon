(function (root) {
  'use strict';

  const {types, legacyKeys} = TASK_CURRENCY_DATA;
  const byId = new Map(types.map(type => [type.id, type]));

  function balance(state, id) {
    const amount = byId.has(id) ? state.taskCurrencyBalances?.[id] : 0;
    return Number.isSafeInteger(amount) && amount > 0 ? amount : 0;
  }

  function creditPlan(state, entries) {
    const next = {...state.taskCurrencyBalances};
    for (const entry of entries) {
      if (!byId.has(entry?.currency) || !Number.isSafeInteger(entry.n) || entry.n < 1) return null;
      const prior = next[entry.currency] ?? 0;
      const amount = prior + entry.n;
      if (!Number.isSafeInteger(prior) || prior < 0 || !Number.isSafeInteger(amount)) return null;
      next[entry.currency] = amount;
    }
    return next;
  }

  function debitPlan(state, id, cost) {
    const available = balance(state, id);
    if (!Number.isSafeInteger(cost) || cost < 1 || cost > available) return null;
    return {...state.taskCurrencyBalances, [id]: available - cost};
  }

  function restore(state) {
    state.taskCurrencyBalances = Object.fromEntries(types
      .map(({id}) => [id, balance(state, id)])
      .filter(([, amount]) => amount > 0));
  }

  function retireLegacyItems(state) {
    SAVE_ITEMS.retire(state, legacyKeys, {includeSettings: true});
  }

  root.TASK_CURRENCIES = {types, type: id => byId.get(id), balance, creditPlan, debitPlan, restore, retireLegacyItems};
})(typeof window !== 'undefined' ? window : globalThis);

STATE_SCHEMA.register('task-currencies', ['taskCurrencyBalances']);
