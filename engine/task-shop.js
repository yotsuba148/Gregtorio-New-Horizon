(function (root) {
  'use strict';

  const whole = value => Number.isSafeInteger(value) && value >= 0;
  const clock = state => SIMULATION.session(state).clock.tick;
  const groupOf = offer => offer.group ?? offer.id;
  const unlocked = (state, offer) => (offer.quests || []).every(id => !!state.quests?.[id]) &&
    (!offer.aeMilestone || !!root.AE_PROGRESS?.met(state, offer.aeMilestone));
  let catalogue;

  function offers() {
    if (catalogue) return catalogue;
    const questIds = new Set(GD.quests.map(quest => quest.id));
    catalogue = new Map();
    for (const offer of GD.taskShop || []) {
      const k = CONTENT.canonicalKey(offer.k);
      if (typeof offer.id !== 'string' || !/^[a-z\d][a-z\d-]*$/.test(offer.id) || catalogue.has(offer.id)) continue;
      if (!TASK_CURRENCIES.type(offer.currency) || !whole(offer.price) || !offer.price ||
          !whole(offer.n) || !offer.n || !CONTENT.item(k) || !CONTENT_SCOPE.allowed(k)) continue;
      if (offer.quests?.some(id => !questIds.has(id))) continue;
      catalogue.set(offer.id, {...offer, k});
    }
    return catalogue;
  }

  function status(state, offer) {
    if (!unlocked(state, offer)) return {code: 'LOCKED'};
    const record = state.taskShopPurchases?.[groupOf(offer)];
    if (offer.limit > 0 && record?.count >= offer.limit) return {code: 'SOLD_OUT'};
    const seconds = Math.ceil(((record?.nextTick || 0) - clock(state)) / GAME_TIME.TPS);
    if (seconds > 0) return {code: 'COOLDOWN', seconds};
    if (TASK_CURRENCIES.balance(state, offer.currency) < offer.price) return {code: 'FUNDS'};
    return {code: 'AVAILABLE'};
  }

  function buy(state, id) {
    const offer = offers().get(id);
    if (!offer) return {ok: false, code: 'OFFER'};
    const availability = status(state, offer);
    if (availability.code !== 'AVAILABLE') return {ok: false, ...availability};
    const balances = TASK_CURRENCIES.debitPlan(state, offer.currency, offer.price);
    if (!balances) return {ok: false, code: 'FUNDS'};
    const result = COMMANDS.exchange(state, [], [{k: offer.k, n: offer.n}], {requireOutputSpace: true});
    if (!result.ok) return result;

    state.taskCurrencyBalances = balances;
    if (offer.cooldown > 0 || offer.limit > 0) {
      const group = groupOf(offer);
      const records = state.taskShopPurchases ??= {};
      records[group] = {
        nextTick: clock(state) + (offer.cooldown || 0) * GAME_TIME.TPS,
        count: offer.limit > 0 ? (records[group]?.count || 0) + 1 : 0
      };
    }
    return result;
  }

  function restore(state) {
    const records = state.taskShopPurchases;
    if (!records || typeof records !== 'object' || Array.isArray(records)) {
      delete state.taskShopPurchases;
      return;
    }
    const groups = new Set([...offers().values()].map(groupOf));
    state.taskShopPurchases = Object.fromEntries(Object.entries(records)
      .filter(([id, record]) => groups.has(id) && (whole(record?.nextTick) || whole(record?.count)))
      .map(([id, record]) => [id, {
        nextTick: whole(record.nextTick) ? record.nextTick : 0,
        count: whole(record.count) ? record.count : 0
      }]));
  }

  root.TASK_SHOP = {offers, unlocked, status, buy, restore};
})(window);

STATE_SCHEMA.register('task-shop', ['taskShopPurchases']);
