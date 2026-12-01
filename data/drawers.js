(function(root) {
  'use strict';
  const drawer = 'StorageDrawers:fullDrawers1@0';
  const controller = 'StorageDrawers:controller@0';
  const belongs = key => /^StorageDrawers[^:]*:/.test(key);
  const allowed = key => !belongs(key) || key === drawer || key === controller;
  const retired = new Set(Object.keys(CONTENT.items).filter(key => !allowed(key)));

  const data = CONTENT.data;
  const drawerIndex = data.items.findIndex(item => item.k === drawer);
  const controllerIndex = data.items.findIndex(item => item.k === controller);
  const ingredient = data.ingredientGroups.push([drawerIndex])-1;
  for (const row of data.crafting) {
    if (row[1] !== controllerIndex) continue;
    row[3] = row[3].map(group => group >= 0 && data.ingredientGroups[group].some(i=>belongs(data.items[i].k)) ? ingredient : group);
  }
  root.DRAWER_CONTENT = { drawer, controller, allowed, retired };
})(typeof window !== 'undefined' ? window : globalThis);
