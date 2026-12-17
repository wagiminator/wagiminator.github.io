/* X-Fathom: bitmap assets (pixel art at half the logical resolution) and their loader */
"use strict";
window.XA = window.XA || {};

(function (XA) {
  // name: [logical width, logical height]; the files hold half the logical resolution (one Amiga pixel = 2 logical pixels)
  const SPR = {"hull0":[80,34],"hull1":[100,38],"hull2":[104,50],"hull3":[130,54],"fish":[58,40],"dart":[66,22],"jelly":[54,56],"mine":[50,48],"crab":[74,42],"squid":[64,36],"sub":[134,58],"torp":[34,14],"carrier":[76,44],"eelhead":[56,32],"eel":[42,24],"drone":[34,22],"orb":[34,32],"urchin":[60,56],"hivepod":[62,56],"guard":[38,44],"turret":[54,30],"vent":[70,42],"warden":[150,62],"freighter":[104,50],"raptor":[72,28],"diver":[56,34],"lancer":[68,12],"seeker":[42,34],"blade":[50,48],"swarm":[34,22],"pod":[34,28],"pod2":[34,26],"p_gem":[22,24],"p_energy":[38,20],"p_power":[38,20],"p_nova":[38,20],"p_pod":[38,20],"b_missile":[20,10],"b_depth":[18,20],"pincer":[126,72],"serpHead":[124,66],"serpSeg":[60,60],"levTurret":[72,24],"angler":[420,154],"anglerOpen":[420,158],"crabLegA":[110,22],"crabLegB":[110,18],"crabArm":[130,26],"levDoorTop":[120,28],"levDoorBot":[120,26],"coral0":[130,126],"coral1":[130,120],"coral2":[130,72],"coral3":[104,130],"wreck0":[104,130],"wreck1":[130,98],"wreck2":[130,70],"wreck3":[130,118],"lava0":[130,128],"lava1":[96,130],"lava2":[130,44],"lava3":[78,130],"hive0":[86,130],"hive1":[130,86],"hive2":[76,130],"hive3":[130,48],"foundry0":[74,130],"foundry1":[130,86],"foundry2":[66,130],"foundry3":[88,130],"crystal0":[126,130],"crystal1":[130,120],"crystal2":[130,38],"crystal3":[82,130],"ice0":[112,130],"ice1":[130,60],"ice2":[130,114],"ice3":[90,130],"core0":[94,130],"core1":[130,86],"core2":[126,130],"core3":[130,52],"bossCrab":[340,192],"bossHive":[312,330],"bossLev":[520,196],"bossPrism":[240,324],"bossKraken":[290,204],"bossOmega":[246,330],"logo":[640,214]};
  const BG = {"coralFar":[1120,720],"coralMid":[1120,720],"wreckFar":[1120,720],"wreckMid":[1120,720],"lavaFar":[1120,720],"lavaMid":[1120,720],"hiveFar":[1120,720],"hiveMid":[1120,720],"foundryFar":[1120,720],"foundryMid":[1120,720],"crystalFar":[1120,720],"crystalMid":[1120,720],"iceFar":[1120,720],"iceMid":[1120,720],"coreFar":[1120,720],"coreMid":[1120,720],"title":[1280,720],"shop":[1280,720],"end1":[1280,720],"end2":[1280,720],"end3":[1280,720],"end4":[1280,720],"coralTex":[256,256],"wreckTex":[256,256],"lavaTex":[256,256],"hiveTex":[256,256],"foundryTex":[256,256],"crystalTex":[256,256],"iceTex":[256,256],"coreTex":[256,256]};
  const Assets = (XA.Assets = { SPR, BG, img: {}, done: 0, total: 0 });
  function load(path) {
    return new Promise((res) => {
      const im = new Image();
      im.onload = () => { Assets.done++; res(im); };
      im.onerror = () => { Assets.done++; res(null); };
      im.src = path;
    });
  }
  Assets.load = function () {
    const jobs = [];
    for (const k in SPR) jobs.push(load("assets/spr/" + k + ".png").then((im) => { if (im) Assets.img[k] = im; }));
    for (const k in BG) jobs.push(load("assets/bg/" + k + ".png").then((im) => { if (im) Assets.img[k] = im; }));
    Assets.total = jobs.length;
    return Promise.all(jobs);
  };
})(window.XA);
