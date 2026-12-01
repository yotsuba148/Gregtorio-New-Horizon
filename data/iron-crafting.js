(function(root) {
  'use strict';
  const { ore, ingredientGroups } = root.GD.contentData;
  const pigIron = new Set();
  for (const [tag, members] of Object.entries(ore)) {
    if (tag.endsWith('PigIron')) for (const member of members) pigIron.add(member);
  }

  function signature(members) {
    return [...new Set(members)].sort((a, b) => a - b).join(',');
  }

  // Imported crafting slots store concrete members, so match the full ore group.
  const genericIronGroups = new Set();
  for (const [tag, members] of Object.entries(ore)) {
    if (tag.endsWith('AnyIron') && members.some(member => pigIron.has(member))) {
      genericIronGroups.add(signature(members));
    }
  }
  const previousGroups = [];
  ingredientGroups.forEach((members, index) => {
    if (members.length < 2 || !members.some(member => pigIron.has(member))) return;
    if (!genericIronGroups.has(signature(members))) return;
    const accepted = members.filter(member => !pigIron.has(member));
    if (!accepted.length) return;
    previousGroups.push(members);
    ingredientGroups[index] = accepted;
  });
  root.IRON_CRAFTING = { previousGroups, pigIron };
})(typeof window !== 'undefined' ? window : globalThis);
