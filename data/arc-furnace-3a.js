/* Personal patch: the single-block LV arc furnace is a 3A machine.
 * Mark the LV tier before DEFS.build() runs; engine/definitions.js reads
 * t.amps and gives multi-amp machines a voltage * amps recipe power cap.
 * Kept separate so the imported data/machines.js stays untouched. */
(function(root){
 'use strict';
 var machines=root.GD&&root.GD.machines;
 if(!machines)return;
 (machines.cats||[]).forEach(function(cat){
  if(cat.id!=='arcfurnace')return;
  (cat.tiers||[]).forEach(function(t){if(t.t===1)t.amps=3;});
 });
})(typeof window!=='undefined'?window:globalThis);
