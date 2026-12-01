(function (root) {
  'use strict';

  const format = new Intl.NumberFormat('zh-CN');
  function icon(type) {
    return '<img class="task-currency-icon" src="' + type.icon + '" alt="" draggable="false">';
  }
  function rewardHtml(coins) {
    return coins.map(({currency, n}) => {
      const type = TASK_CURRENCIES.type(currency);
      return type ? '<span class="qchip reference">' + icon(type) + '<em>' + type.name + '</em><b>+' +
        format.format(n) + '</b></span>' : '';
    }).join('');
  }
  function init() {
    document.getElementById('task-currency-toggle').innerHTML = icon(TASK_CURRENCIES.type('technician'));
  }
  root.TASK_CURRENCY_UI = {init, icon, rewardHtml};
})(window);
