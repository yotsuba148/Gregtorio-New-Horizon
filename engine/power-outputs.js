/* 发电机输出项：统一多方块与单方块。
 * 多方块由动力仓提供多项；单方块发电机只有一项，电压电流取定义，输出面取 outFace。 */
(function (root) {
  'use strict';

  // 变压器的所有输出面共享当前档位的电流上限。
  function transformerOutputs(m, d) {
    if (!d.transformer || !root.POWER_TRANSFORMER) return [];
    var v = root.POWER_TRANSFORMER.volts(m, d);
    var f = root.POWER_TRANSFORMER.faces(m, d);
    var outVolt = v.outVolt || 0;
    if (!outVolt) return [];
    var total = Math.min(v.outAmps, Math.floor((m.eu || 0) / outVolt));
    if (total <= 0) return [];
    return f.outputs.map(function (side) {
      return { volt: outVolt, amps: v.outAmps, group: 'tf:' + m.uid, groupTotal: total, face: String(side) };
    });
  }

  function of(m, d, state) {
    if (!m || !d) return [];
    if (d.energyOutputToggle && !m.emitEnergy) return [];
    if (d.transformer) return transformerOutputs(m, d);
    if (Array.isArray(d.outputs) && d.outputs.length) return d.outputs;
    if (m.outFace === -1) return [];
    var volt = d.volt || 0;
    if (!volt) return [];
    var behavior = root.ENGINE && ENGINE.behavior(d.behavior);
    var amps = behavior && behavior.outputAmps ? behavior.outputAmps(m, d, state) : d.amperage;
    return [{ volt: volt, amps: amps == null ? 1 : amps, face: m.outFace == null ? null : String(m.outFace) }];
  }

  root.POWER_OUTPUTS = { of: of };
})(typeof window !== 'undefined' ? window : globalThis);
