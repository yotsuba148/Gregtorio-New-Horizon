/* ============================================================================
 * data/fuels.js —— 燃料能量表（EU / 每单位）
 *
 * 这里的数字决定了"一块煤能发多少电"，属于玩法数值，不能随便编。
 * 已经能对上交接包原文的只有两种液体燃料；煤那一档标了 verified:false，
 * 是从 GT 常规值推的，等查到 wiki 原文再改。
 * ==========================================================================*/
(function () {
  'use strict';

  window.GD = window.GD || {};
  window.GD.fuels = {
    /* 交接包任务书原文：乙醇 192000 EU/单元、生物柴油 320000 EU/单元 */
    'gregtech:gt.metaitem.01@30003': { eu: 192000, verified: true, cn: '乙醇单元' },
    'gregtech:gt.metaitem.01@30013': { eu: 320000, verified: true, cn: '生物柴油单元' },

    /* 固体燃料：数值未核，先按 GT 常见值放这儿，别当真 */
    'minecraft:coal@0': { eu: 1600, verified: false, cn: '煤' },
    'minecraft:charcoal@0': { eu: 1600, verified: false, cn: '木炭' }
  };
})();
