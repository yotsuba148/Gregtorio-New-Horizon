/* Gregtorio 章节：如何发电（玩家 2026-11-03 指定，顺序与文案来自玩家，缺的补写）。 */
(function () {
  'use strict';
  window.GD = window.GD || {};
  window.GD.quests = window.GD.quests || [];

  var CHAP = 'HowtoGeneratePow', CPCN = '如何发电', IDX = 26;
  function quest(id, name, desc, pre, items) {
    return { id: id, chap: CHAP, chapcn: CPCN, chapi: IDX, name: name, pre: pre, desc: desc, items: items || [] };
  }

  window.GD.quests.push(
    quest(910301, '这里的锅炉不会炸',
      "先造一座小型燃煤锅炉，把水和燃料放齐，接蒸汽管给第一台蒸汽机器供汽。",
      [],
      [['gregtech:gt.blockmachines', 100, 1]]),

    quest(910302, '第一次工业革命',
      '蒸汽时代的遗老，你肯定有大把的蒸汽存着来不及使用吧？在你进入 LV 之后第一个发电方式便是蒸汽轮机，你将使用它们一直到你的内燃机革命。',
      [910301,88],
      [['gregtech:gt.blockmachines', 1120, 1]]),

    quest(910303, '第二次工业革命',
      '内燃机的活塞轰隆隆地响，举起的铁锤响叮当——欢迎回到 2049。你已步入内燃机时代，石油将是你这段时间最需要的东西，你的第一款燃料应当是脱硫的轻燃油。',
      [910302],
      [['gregtech:gt.blockmachines', 1110, 1], ['gregtech:gt.metaitem.01', 30740, 1]]),

    quest(910304, '升级你的燃料',
      "轻燃油用顺手后，可以先换成柴油。想让同样一仓燃料烧得更久，再往高十六烷值柴油走。到了 EV，还可以试试高辛烷值汽油。",
      [910303],
      [['gregtech:gt.metaitem.01', 30708, 1], ['gregtech:gt.metaitem.01', 30709, 1], ['gregtech:gt.metaitem.01', 30998, 1]]),

    quest(910305, '化学键？我要原子核！',
      "搭好核反应堆，装 26 个反应仓、两个输入总线、一个输出总线和一个动力仓。起步可以用四联钍燃料棒和 360K 氦冷却单元。用两个总线分别补燃料和冷却单元，输出总线收走耗尽的燃料棒和氦单元。",
      [176,8000209],
      [['IC2:blockGenerator@5', 0, 1], ['IC2:blockReactorChamber@0', 0, 26], ['gregtech:gt.blockmachines@15229', 0, 1]]),

    quest(910306, '来自外星文明的馈赠',
      "把第一次聚变制得的铕压成板，用来制作大师魔法能源吸收器。带回火星地牢的苦力怕蛋，装入吸收器发电。",
      [8000292,1446],
      [['gregtech:gt.blockmachines', 1129, 1]]),

    quest(910307, 'IV阶段的内燃机',
      '是的，我们操之过急了。其实你在 IV 阶段依然有内燃机可以选择，叫做极限内燃引擎。',
      [8000231,1261],
      [['gregtech:gt.blockmachines', 2105, 1]]),

    quest(910308, '特大燃气涡轮',
      '用硝基苯带动特大燃气涡轮。装好十二个转子仓，放入相同材料、相同规格的涡轮转子，也可以从输入总线补充转子。宽松配合提高流量，紧密配合更省燃气。',
      [1493], [['gregtech:gt.blockmachines', 31073, 1], ['gregtech:gt.blockmachines', 30010, 12]]),

    quest(910309, '通用化学燃料引擎',
      '柴油、燃气和火箭燃料都能用。把燃料与助燃剂分别接进输入仓。引擎每秒取一次料，按这一秒的用量和助燃剂比例发电。',
      [910307,1493,1667,1707], [['gregtech:gt.blockmachines', 32001, 1]]),

    quest(910310, '用岩浆烧蒸汽',
      '超级热交换机左侧接热流体，下面接蒸馏水。冷却后的流体从左下方排走。热流体充足时会产出超临界蒸汽，否则产出过热蒸汽。上侧和右侧的出汽仓可以分别锁定这两种蒸汽。',
      [8000231,475,81], [['gregtech:gt.blockmachines', 32017, 1]]),

    quest(910311, '让蒸汽转三次',
      '超临界蒸汽先进入超临界蒸汽涡轮。排出的过热蒸汽接入大型高压蒸汽涡轮，再把普通蒸汽送入大型蒸汽涡轮。大型蒸汽涡轮排出的蒸馏水可以送回热交换机。',
      [910310,1261], [['gregtech:gt.blockmachines', 32016, 1], ['gregtech:gt.blockmachines', 1152, 1], ['gregtech:gt.blockmachines', 1131, 1]]),

    quest(910312, '深地热泵',
      '给深地热泵接上电和蒸馏水，就能持续供应过热蒸汽。把蒸汽接入大型高压蒸汽涡轮，再利用它排出的普通蒸汽。切换到加热冷却液模式，也可以为超级热交换机供应热冷却液。',
      [1493], [['gregtech:gt.blockmachines', 12729, 1], ['gregtech:gt.blockmachines', 1152, 1]])
  );
})();
