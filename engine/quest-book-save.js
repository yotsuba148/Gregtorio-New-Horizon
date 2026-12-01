(function(root) {
  'use strict';

  const revision = 2;
  const persistentGoals = new Set(['location', 'spaceKnowledge', 'spaceLanding']);
  const upgrade = GD.questBookUpgrade;
  const mergedIds = new Set(upgrade.merges.flatMap(({from}) => from.map(String)));

  function finishWithoutRewards(state, quest) {
    state.quests[quest.id] = 1;
    state.qever[quest.id] = 1;
    for (const group of QUEST_REWARDS.status(state, quest).pending) {
      state.questRewardClaims[group.id] = true;
    }
  }

  function mergeQuests(state, catalogue) {
    for (const {from,to} of upgrade.merges) {
      if (state.quests[to]) continue;
      if (from.every(id => state.qever[id])) finishWithoutRewards(state, catalogue.get(to));
      else if (from.length === 1 && state.questChecks?.[from[0]]) (state.questChecks ??= {})[to] = true;
    }
  }

  function migrateFirstBook(state, catalogue) {
    const noPriorReward = new Set(upgrade.noPriorReward);
    QUESTS.withSnapshot(state, () => {
      // A saved unlock remains proof even if the player has spent the original equipment.
      for (const id of upgrade.order) {
        const quest = catalogue.get(id);
        if (state.quests[id]) {
          if (noPriorReward.has(id)) finishWithoutRewards(state, quest);
          continue;
        }
        const groups = QUESTS.groups(quest);
        if (groups.length && groups.every(group => persistentGoals.has(group.type)) && QUESTS.met(state, quest)) {
          finishWithoutRewards(state, quest);
        }
      }
      // Other tasks need their prerequisites and the usual ownership or confirmation checks.
      for (const id of upgrade.order) {
        const quest = catalogue.get(id);
        if (QUESTS.complete(state, quest)) finishWithoutRewards(state, quest);
      }
    });
  }

  function keepLegacyQuest(state, id) {
    return (state.questBookRevision ?? 0) < revision && mergedIds.has(id);
  }

  function prepare(state, legacy = false) {
    const previous = state.questBookRevision ?? 0;
    if (previous >= revision) return false;
    if (legacy) {
      const catalogue = new Map(GD.quests.map(q => [q.id, q]));
      state.quests ??= {};
      state.qever ??= {};
      state.questRewardClaims ??= {};
      Object.assign(state.qever, state.quests);
      mergeQuests(state, catalogue);
      QUESTS.migrateAchievements(state);
      if (previous < 1) migrateFirstBook(state, catalogue);
    }
    state.questBookRevision = revision;
    return true;
  }

  STATE_SCHEMA.register('quest-book', ['questBookRevision']);
  root.QUEST_BOOK_SAVE = { prepare, keepLegacyQuest };
})(typeof window !== 'undefined' ? window : globalThis);
