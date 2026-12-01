(function (root) {
  'use strict';

  const definitions = [
    {id: 'technician', name: '技术员币', native: 'Technician'},
    {id: 'smith', name: '匠师币', native: 'Smith'},
    {id: 'chemist', name: '化学家币', native: 'Chemist'},
    {id: 'survivor', name: '幸存者币', native: 'Survivor'},
    {id: 'adventure', name: '探险家币', native: 'Adventure'},
    {id: 'forestry', name: '护林员币', native: 'Forestry'},
    {id: 'farmer', name: '农民币', native: 'Farmer'},
    {id: 'wizard', name: '魔法师币', native: 'DarkWizard'},
    {id: 'space', name: '太空币', native: 'Space'}
  ];
  const legacyKeys = new Set(definitions.flatMap(({native}) =>
    ['', 'I', 'II', 'III', 'IV'].map(tier => 'dreamcraft:item.Coin' + native + tier + '@0')));
  const types = Object.freeze(definitions.map(({id, name}) => Object.freeze({
    id, name, icon: 'modicons/task-currencies/' + id + '.png'
  })));
  root.TASK_CURRENCY_DATA = {types, legacyKeys};
})(typeof window !== 'undefined' ? window : globalThis);
