(function(){
 var quests=[
  {
    "id": 910201,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "吱吱吱...充电",
    "pre": [
      88,
      479
    ],
    "desc": "到下界找含有赛特斯石英的石英岩矿脉。用 LV 化学反应釜让赛特斯石英粉和红石粉反应，再把充能粉放进 LV 高压釜晶化。用蒸馏水时把电路调到 2。",
    "items": []
  },
  {
    "id": 910202,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "1K ME 存储组件",
    "pre": [
      910207,
      160
    ],
    "desc": "先做一块 1K 存储组件。把逻辑处理器和物品电路 I 在 HV 组装机里做成物品处理器 I，再用它制作存储组件。",
    "items": []
  },
  {
    "id": 910203,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "福鲁伊克斯水晶",
    "pre": [
      910201
    ],
    "desc": "把 1 个充能赛特斯石英水晶、1 份红石粉和 1 个下界石英放进 LV 搅拌机，加 500 mB 水就能得到 2 个福鲁伊克斯水晶。",
    "items": []
  },
  {
    "id": 910204,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "高纯度晶体",
    "pre": [
      910203
    ],
    "desc": "用砂子和对应的晶体粉做种子。把种子送进晶体催生仓，也可以在 GT 高压釜里用水或蒸馏水晶化。",
    "items": []
  },
  {
    "id": 910205,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "破坏核心和成型核心",
    "pre": [
      910204
    ],
    "desc": "成型核心——将能量转化成物质的组件。\n破坏核心——将物质转化成能量的组件。\nME网络的一切I/O接口都依赖它们。",
    "items": []
  },
  {
    "id": 910206,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "外星科技-线缆",
    "pre": [
      910203
    ],
    "desc": "用 ME 线缆连接控制器、终端和机器。相邻的同色线缆可以连通，默认色可以连到任意颜色。需要给独立网络送电时，可以用石英纤维隔开两边的网络。",
    "items": []
  },
  {
    "id": 910207,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "获得第一个AE处理器",
    "pre": [
      910203
    ],
    "desc": "先做压印模板和压印器。分别压出硅板和对应的电路板，再加红石做成逻辑、运算和工程处理器。已经有 GT 组装机的话，也可以用它加工对应配方。",
    "items": []
  },
  {
    "id": 910208,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "ME控制器",
    "pre": [
      910207
    ],
    "desc": "给 ME 控制器接 GT 线缆供电，再用 ME 线缆连到设备。想扩建就把新的控制器紧贴旧的，最大占地 7×7。把两组分开的控制器用 ME 线缆连进同一网络，会产生控制器冲突。",
    "items": []
  },
  {
    "id": 910209,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "存储你的ME数据",
    "pre": [
      910207,
      910206
    ],
    "desc": "驱动器有十个盘位。装入存储元件后，把驱动器和 ME 终端接到同一个有电的网络，就能通过终端存取物品。",
    "items": []
  },
  {
    "id": 910210,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "1阶AE存储",
    "pre": [
      910202
    ],
    "desc": "把 1K 存储组件做成 1K ME 存储元件，再插进 ME 驱动器。",
    "items": []
  },
  {
    "id": 910211,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "照明面板",
    "pre": [
      910201
    ],
    "desc": "所有的终端都是由此合成出来的. 所以你应该需要不少.",
    "items": []
  },
  {
    "id": 910212,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "样板终端",
    "pre": [
      910211
    ],
    "desc": "在样板终端选择要编码的配方，放入空白样板后点击编码。工作台配方用合成样板，机器配方用加工样板。",
    "items": []
  },
  {
    "id": 910213,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "配方模板",
    "pre": [
      910212
    ],
    "desc": "一个空白的模板,只要通过样板终端进行编码,就可以放入分子装配室或者ME接口中,以实现自动合成或者调用外部机器进行生产.",
    "items": []
  },
  {
    "id": 910214,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "ME接口",
    "pre": [
      910205
    ],
    "desc": "把 ME 接口对着接料设备。编码好的样板放进接口，网络接到订单后，接口会把那一批原料送给对面的设备。",
    "items": []
  },
  {
    "id": 910215,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "ME存储总线",
    "pre": [
      910214
    ],
    "desc": "把 ME 存储总线贴着产线里的箱子或抽屉，再接上 ME 网络，就能从终端访问它的存货。抽屉仍按自己的容量和溢出设置收料。",
    "items": []
  },
  {
    "id": 910216,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "从网络中提取物品",
    "pre": [
      910205
    ],
    "desc": "把 ME 输出总线对准要收货的设备，在总线里标记要输出的物品。有货并且设备能收下时，总线就会把东西送过去。",
    "items": []
  },
  {
    "id": 910217,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "将物品输入网络",
    "pre": [
      910205
    ],
    "desc": "把 ME 输入总线对准要取货的设备。默认导入可取出的物品，也可以在界面里只标记要收的几种。",
    "items": []
  },
  {
    "id": 910218,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "保持网络稳定",
    "pre": [
      910204
    ],
    "desc": "能源元件可以帮助你稳定网络中的用电波动. 它可以存储2000000AE的能源. 不过能源元件不能直接接受电能,但是可以通过ME网络进行能量缓冲.",
    "items": []
  },
  {
    "id": 910219,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "自动合成",
    "pre": [
      910210
    ],
    "desc": "这是合成处理单元的组成部分之一,这个特殊的方块并没有提供合成处理单元的功能,但是可以作为一个\"填充\"块存在. 并且也是制造合成监视器、并行处理器和不同规格的合成存储器的基础组件.",
    "items": []
  },
  {
    "id": 910220,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "1K合成存储器",
    "pre": [
      910219
    ],
    "desc": "把合成存储器接进网络，给自动合成订单留出存储空间。复杂订单需要更大容量，想同时跑几笔也可以安排多组 CPU。",
    "items": []
  },
  {
    "id": 910221,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "把组件放进去",
    "pre": [
      910210
    ],
    "desc": "一个空的存储外壳,可以放入任何的存储组件来制造一个相应大小可用的存储元件.\n你还可以直接合成出存储元件,从而跳过这一步.",
    "items": []
  },
  {
    "id": 910222,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "外星科技-自动合成",
    "pre": [
      910214
    ],
    "desc": "手动合成物品很痛苦,为什么不把它们交给外星科技呢？\n\n（在 Gregtorio 中，样板放进ME接口，接口对着分子装配室，终端里下单。）",
    "items": []
  },
  {
    "id": 910223,
    "chap": "AppliedEnergistics",
    "chapcn": "AE",
    "chapi": 30,
    "name": "终端无处不在",
    "pre": [
      910211
    ],
    "desc": "ME 终端用来查找和存取网络里的物品。想在终端里摆九宫格，就用 ME 合成终端。想从一处查看各接口的样板，就用 ME 接口终端。",
    "items": []
  }
];
 quests.forEach(function(q){if(GD.quests.some(function(v){return v.id===q.id;}))throw Error("Duplicate AE quest");GD.quests.push(q);});
 Object.assign(GD.questRules.rules,{
  "910201": {
    "pre": [
      88,
      479
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:item.ItemMultiMaterial@1",
            "n": 1
          }
        ]
      }
    ]
  },
  "910202": {
    "pre": [
      910207,
      160
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:item.ItemMultiMaterial@35",
            "n": 1
          }
        ]
      }
    ]
  },
  "910203": {
    "pre": [
      910201
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:item.ItemMultiMaterial@7",
            "n": 16
          }
        ]
      }
    ]
  },
  "910204": {
    "pre": [
      910203
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:item.ItemMultiMaterial@10",
            "n": 4
          },
          {
            "k": "appliedenergistics2:item.ItemMultiMaterial@11",
            "n": 4
          },
          {
            "k": "appliedenergistics2:item.ItemMultiMaterial@12",
            "n": 4
          }
        ]
      }
    ]
  },
  "910205": {
    "pre": [
      910204
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:item.ItemMultiMaterial@43",
            "n": 4
          },
          {
            "k": "appliedenergistics2:item.ItemMultiMaterial@44",
            "n": 4
          }
        ]
      }
    ]
  },
  "910206": {
    "pre": [
      910203
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:item.ItemMultiPart@16",
            "n": 32
          }
        ]
      }
    ]
  },
  "910207": {
    "pre": [
      910203
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:item.ItemMultiMaterial@22",
            "n": 8
          },
          {
            "k": "appliedenergistics2:item.ItemMultiMaterial@23",
            "n": 8
          },
          {
            "k": "appliedenergistics2:item.ItemMultiMaterial@24",
            "n": 8
          }
        ]
      }
    ]
  },
  "910208": {
    "pre": [
      910207
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:tile.BlockController@0",
            "n": 1
          }
        ]
      }
    ]
  },
  "910209": {
    "pre": [
      910207,
      910206
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:tile.BlockDrive@0",
            "n": 1
          }
        ]
      }
    ]
  },
  "910210": {
    "pre": [
      910202
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:item.ItemBasicStorageCell.1k@0",
            "n": 1
          }
        ]
      }
    ]
  },
  "910211": {
    "pre": [
      910201
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:item.ItemMultiPart@180",
            "n": 8
          }
        ]
      }
    ]
  },
  "910212": {
    "pre": [
      910211
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:item.ItemMultiPart@340",
            "n": 1
          }
        ]
      }
    ]
  },
  "910213": {
    "pre": [
      910212
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:item.ItemMultiMaterial@52",
            "n": 8
          }
        ]
      }
    ]
  },
  "910214": {
    "pre": [
      910205
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:tile.BlockInterface@0",
            "n": 1
          }
        ]
      }
    ]
  },
  "910215": {
    "pre": [
      910214
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:item.ItemMultiPart@220",
            "n": 1
          }
        ]
      }
    ]
  },
  "910216": {
    "pre": [
      910205
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:item.ItemMultiPart@260",
            "n": 1
          }
        ]
      }
    ]
  },
  "910217": {
    "pre": [
      910205
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:item.ItemMultiPart@240",
            "n": 1
          }
        ]
      }
    ]
  },
  "910218": {
    "pre": [
      910204
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:tile.BlockEnergyCell@0",
            "n": 1
          }
        ]
      }
    ]
  },
  "910219": {
    "pre": [
      910210
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:tile.BlockCraftingUnit@0",
            "n": 1
          }
        ]
      }
    ]
  },
  "910220": {
    "pre": [
      910219
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:tile.BlockCraftingStorage@0",
            "n": 1
          }
        ]
      }
    ]
  },
  "910221": {
    "pre": [
      910210
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:item.ItemMultiMaterial@39",
            "n": 1
          }
        ]
      }
    ]
  },
  "910222": {
    "pre": [
      910214
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "ae",
        "milestone": "order",
        "label": "完成一笔自动合成订单，成品回到ME存储",
        "items": []
      }
    ]
  },
  "910223": {
    "pre": [
      910211
    ],
    "preLogic": "AND",
    "taskLogic": "AND",
    "groups": [
      {
        "type": "retrieval",
        "ignoreNBT": true,
        "requireOnlyOneItem": false,
        "items": [
          {
            "k": "appliedenergistics2:item.ItemMultiPart@360",
            "n": 1
          }
        ]
      }
    ]
  }
});
})();
