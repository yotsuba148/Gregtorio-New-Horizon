/* Workbench recipes come from the native recipe catalog. All transformer views share the face icon. */
(function () {
  'use strict';
  for (const [key, { icon }] of Object.entries(GD.transformers)) {
    GD.iconOverrides[key] = GD.faceIcons[key] = GD.gridFaceIcons[key] = icon;
  }
})();
