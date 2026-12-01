(function(){
 'use strict';
 var refinery='gregtech:gt.blockmachines@849',reservoir='RIO:tile.machine@0',base='modicons/native-utilities/';
 var idle=base+'thermal-refinery-idle.png';
 GD.workingFaces[refinery]={
  front:idle,idle:idle,active:base+'thermal-refinery-active.png',
  activeStill:base+'thermal-refinery-active-still.png',animation:{frames:8,durationMs:1200}
 };
 GD.faceIcons[refinery]=GD.gridFaceIcons[refinery]=idle;
 GD.faceIcons[reservoir]=GD.gridFaceIcons[reservoir]=base+'remoteio-reservoir.png';
 var drawer='StorageDrawers:fullDrawers1@0';
 GD.faceIcons[drawer]=GD.gridFaceIcons[drawer]='modicons/face/StorageDrawers_fullDrawers1_0.png';
 STRUCTURES.profile({k:refinery}).controllerIcon=idle;
})();
