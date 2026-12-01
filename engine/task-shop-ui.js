(function (root) {
  'use strict';

  const page = document.getElementById('page-shop');
  const format = new Intl.NumberFormat('zh-CN');
  const lockIcon = '<svg viewBox="0 0 12 14" width="9" height="11" aria-hidden="true"><path d="M3 6V4a3 3 0 0 1 6 0v2M2 6h8v7H2z" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';
  const size = 34;
  let state, view, options, active, currency = '', listing = [], entries;
  let pendingLayout = 0, lastStatus, outputEffect;
  const cards = new Map();

  function setText(element, text) {
    if (element.textContent !== text) element.textContent = text;
  }

  function paintLayout() {
    pendingLayout = 0;
    const width = view.grid.clientWidth;
    if (!width) return;
    const styles = getComputedStyle(view.grid);
    const space = parseFloat(styles.columnGap);
    const rowHeight = parseFloat(styles.gridAutoRows);
    const columns = Math.max(1, Math.floor((width + space) / (57 + space)));
    const compact = width < 390;
    const span = Math.min(columns, compact ? 5 : 6);
    const rows = compact ? 2 : 1;
    const lastRow = Math.max(rows, Math.ceil((listing.length + span * rows) / columns));
    const checkoutHeight = rows * (rowHeight + space) - space;
    view.stock.classList.toggle('shop-compact', compact);
    view.grid.style.setProperty('--shop-columns', columns);
    view.stock.style.setProperty('--shop-checkout-height', checkoutHeight + 'px');
    view.checkout.style.width = ((width + space) * span / columns - space) + 'px';
    view.checkout.style.right = (view.stock.clientWidth - width) + 'px';
    view.reserve.hidden = !listing.length || Math.ceil(listing.length / columns) * (rowHeight + space) <=
      view.scroller.clientHeight - checkoutHeight;
    view.reserve.style.gridArea = (lastRow - rows + 1) + ' / ' + (columns - span + 1) + ' / span ' + rows + ' / span ' + span;
  }

  function scheduleLayout() {
    if (!pendingLayout) pendingLayout = requestAnimationFrame(paintLayout);
  }

  function makeCard(entry) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'shop-card';
    button.dataset.product = entry.offer.id;
    button.setAttribute('aria-label', entry.name + ' ×' + entry.offer.n);
    button.innerHTML = '<span class="shop-product-icon">' + entry.icon + '<b>' + entry.offer.n +
      '</b></span><span class="shop-product-price">' + TASK_CURRENCY_UI.icon(entry.coin) + format.format(entry.offer.price) +
      '</span><span class="shop-lock">' + lockIcon + '</span>';
    return button;
  }

  function paintSelection() {
    const entry = cards.get(active)?.entry;
    for (const [id, {element}] of cards) element.setAttribute('aria-pressed', String(id === active));
    setText(view.name, entry?.name || '');
    view.coinIcon.innerHTML = entry ? TASK_CURRENCY_UI.icon(entry.coin) : '';
    setText(view.cost, entry ? format.format(entry.offer.price) + ' ' + entry.coin.name : '');
    lastStatus = '';
    updateClock();
  }

  function clockText(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds / 60) % 60;
    const rest = String(seconds % 60).padStart(2, '0');
    return hours ? hours + ':' + String(minutes).padStart(2, '0') + ':' + rest : minutes + ':' + rest;
  }

  function updateClock() {
    if (!view) return;
    const entry = cards.get(active)?.entry;
    const status = entry && TASK_SHOP.status(state, entry.offer);
    const signature = status?.code + ':' + (status?.seconds || 0);
    if (signature === lastStatus) return;
    lastStatus = signature;
    let label = '';
    if (status?.code === 'LOCKED') {
      const missing = (entry.offer.quests || []).filter(id => !state.quests?.[id]).map(id => view.quests.get(id));
      label = missing.length ? '完成「' + missing.join('」「') + '」' : entry.offer.unlockHint || '未解锁';
    }
    if (status?.code === 'FUNDS') label = '任务币不足';
    if (status?.code === 'SOLD_OUT') label = '已售罄';
    if (status?.code === 'COOLDOWN') label = clockText(status.seconds);
    setText(view.status, label);
    view.status.setAttribute('aria-label', label);
    view.buy.disabled = status?.code !== 'AVAILABLE';
  }

  function refresh({resetScroll = false} = {}) {
    if (!view) return;
    for (const {type, button, balance} of view.money) {
      const amount = format.format(TASK_CURRENCIES.balance(state, type.id));
      setText(balance, amount);
      button.setAttribute('aria-label', type.name + ' ' + amount);
    }
    const terms = SEARCH_TEXT.words(view.search.value);
    const filtered = entries.filter(({offer, search}) =>
      (!currency || offer.currency === currency) && (!view.only.checked || TASK_SHOP.unlocked(state, offer)) &&
      (!terms.length || SEARCH_TEXT.matches(search, terms)));
    const orderChanged = filtered.length !== listing.length || filtered.some((entry, index) => entry !== listing[index]);
    listing = filtered;
    view.empty.hidden = listing.length > 0;
    if (orderChanged) {
      const fragment = document.createDocumentFragment();
      cards.clear();
      for (const entry of listing) {
        const element = makeCard(entry);
        cards.set(entry.offer.id, {element, entry});
        fragment.append(element);
      }
      view.grid.replaceChildren(fragment, view.reserve);
    }
    for (const {entry, element} of cards.values()) {
      element.classList.toggle('shop-locked', !TASK_SHOP.unlocked(state, entry.offer));
    }
    if (!cards.has(active)) active = (listing.find(({offer}) => TASK_SHOP.unlocked(state, offer)) || listing[0])?.offer.id;
    if (resetScroll) view.scroller.scrollTop = 0;
    paintSelection();
    scheduleLayout();
  }

  function purchase() {
    const entry = cards.get(active)?.entry;
    if (!entry) return;
    const result = TASK_SHOP.buy(state, entry.offer.id);
    if (!result.ok) {
      if (result.code === 'OUTPUT') UI_NOTICES.text('物品栏和仓库已满');
      updateClock();
      return;
    }
    view.tray.innerHTML = '<span class="shop-product-icon">' + options.icon(entry.offer.k, 24) + '<b>' +
      entry.offer.n + '</b></span>';
    view.tray.setAttribute('aria-label', '已购买 ' + entry.name + ' ×' + entry.offer.n);
    outputEffect?.cancel();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      outputEffect = view.tray.firstElementChild.animate([
        {transform: 'translateY(-5px)', opacity: 0}, {transform:'translateY(0)', opacity: 1}
      ], {duration: 160, easing: 'ease-out'});
    }
    refresh();
    options.received();
  }

  function mount() {
    page.innerHTML = `
      <div class="shop-heading">
        <h1>任务商店</h1>
        <input class="shop-search" type="search" aria-label="搜索商品" placeholder="搜索商品">
        <label class="shop-only"><input type="checkbox">仅已解锁</label>
      </div>
      <div class="shop-money" role="group" aria-label="任务币筛选"></div>
      <div class="shop-stock">
        <div class="shop-scroller" aria-label="商品">
          <div class="shop-grid"></div>
          <div class="shop-empty" hidden>没有符合条件的商品</div>
        </div>
        <div class="shop-checkout">
          <div class="shop-detail"><strong></strong><span class="shop-status"></span></div>
          <div class="shop-total"><span class="shop-coin-icon"></span><span class="shop-cost"></span></div>
          <button type="button" class="shop-buy" disabled>购买</button>
          <output class="shop-tray" aria-label="出货口" aria-live="polite"></output>
        </div>
      </div>`;
    const find = selector => page.querySelector(selector);
    const money = find('.shop-money');
    money.innerHTML = '<button type="button" data-shop-currency="" aria-pressed="true">全部</button>';
    const reserve = document.createElement('div');
    reserve.className = 'shop-reserve';
    reserve.setAttribute('aria-hidden', 'true');
    view = {
      search: find('.shop-search'), only: find('.shop-only input'), stock: find('.shop-stock'),
      grid: find('.shop-grid'), scroller: find('.shop-scroller'), reserve, empty: find('.shop-empty'),
      checkout: find('.shop-checkout'), name: find('.shop-detail strong'), status: find('.shop-status'),
      coinIcon: find('.shop-coin-icon'), cost: find('.shop-cost'), buy: find('.shop-buy'), tray: find('.shop-tray'),
      money: [], quests: new Map(GD.quests.map(quest => [quest.id, quest.n || quest.title || quest.name]))
    };
    for (const type of TASK_CURRENCIES.types) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.shopCurrency = type.id;
      button.setAttribute('aria-pressed', 'false');
      button.innerHTML = TASK_CURRENCY_UI.icon(type) + '<span>' + type.name + '</span><b></b>';
      money.append(button);
      view.money.push({type, button, balance: button.lastElementChild});
    }
    money.addEventListener('click', event => {
      const button = event.target.closest('[data-shop-currency]');
      if (!button || currency === button.dataset.shopCurrency) return;
      currency = button.dataset.shopCurrency;
      money.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      refresh({resetScroll:true});
    });
    const refilter = () => refresh({resetScroll:true});
    view.search.addEventListener('input', refilter);
    view.only.addEventListener('change', refilter);
    view.grid.addEventListener('click', event => {
      const button = event.target.closest('[data-product]');
      if (!button) return;
      active = button.dataset.product;
      paintSelection();
    });
    view.grid.addEventListener('focusin', event => {
      const button = event.target.closest('[data-product]');
      if (!button || !button.matches(':focus-visible')) return;
      const card = button.getBoundingClientRect();
      const checkout = view.checkout.getBoundingClientRect();
      if (card.right > checkout.left && card.bottom > checkout.top) {
        const scale = card.height / button.offsetHeight;
        view.scroller.scrollTop += (card.bottom - checkout.top) / scale;
      }
    });
    view.buy.addEventListener('click', purchase);
    new ResizeObserver(scheduleLayout).observe(view.scroller);
  }

  function open(nextState, nextOptions) {
    state = nextState;
    options = nextOptions;
    if (!view) {
      mount();
      entries = [...TASK_SHOP.offers().values()].map(offer => {
        const name = options.name(offer.k);
        return {offer, name, icon: options.icon(offer.k, size), coin: TASK_CURRENCIES.type(offer.currency),
          search: SEARCH_TEXT.index(name, '', offer.k)};
      });
    }
    refresh();
  }
  root.TASK_SHOP_UI = {open, refresh, updateClock};
})(window);
