(function () {
  const mainChapters = [
    'AndSoItBegins', 'Tier0StoneAge', 'Tier05Steam', 'Tier1LV', 'Tier2MV', 'Tier3HV',
    'ExtremeVoltage', 'InsaneVoltage', 'LudicrousVoltage', 'ZPMVoltage', 'UltimateVoltage',
  ];
  const order = new Map(mainChapters.map((id, i) => [id, i]));
  const other = new Map();
  for (const quest of GD.quests) {
    if (!order.has(quest.chap) && quest.chap !== 'IdleEdition' && !other.has(quest.chap)) {
      other.set(quest.chap, { index: quest.chapi ?? 999, name: quest.chapcn || quest.chap });
    }
  }
  const topics = [...other].sort(([, a], [, b]) =>
    a.index - b.index || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const [id] of topics) order.set(id, order.size);
  order.set('IdleEdition', order.size);
  for (const quest of GD.quests) quest.chapi = order.get(quest.chap);
})();
