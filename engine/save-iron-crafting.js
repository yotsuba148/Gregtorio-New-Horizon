(function(root) {
  'use strict';

  function migrate(S) {
    const content = root.CONTENT;
    const groups = new Map(root.IRON_CRAFTING.previousGroups.map(members => {
      const keys = members.map(index => content.canonicalKey(content.data.items[index].k));
      const removed = new Set(members.filter(index => root.IRON_CRAFTING.pigIron.has(index))
        .map(index => content.canonicalKey(content.data.items[index].k)));
      return [signature(keys), removed];
    }));

    root.SAVE_ITEMS.visitSavedObjects(S, pattern => {
      if (pattern.mode !== 'crafting' || !Array.isArray(pattern.inputs)) return;
      for (const input of pattern.inputs) {
        if (input?.kind !== 'item' || !Array.isArray(input.alternatives)) continue;
        const removed = groups.get(signature([input.key, ...input.alternatives]));
        if (!removed || removed.has(input.key)) continue;
        input.alternatives = input.alternatives.filter(key => !removed.has(key));
        if (!input.alternatives.length) {
          delete input.alternatives;
          delete input.mixable;
        }
      }
    });
  }

  function signature(keys) {
    return [...new Set(keys)].sort().join(',');
  }

  root.SAVE_IRON_CRAFTING = { migrate };
})(typeof window !== 'undefined' ? window : globalThis);
