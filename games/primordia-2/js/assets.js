/* PRIMORDIA 2: bitmap assets (pixel art at half the logical resolution) and their loader */
"use strict";
window.XA = window.XA || {};

(function (XA) {
  // name: [logical width, logical height]; the files hold half the logical resolution (one Amiga pixel = 2 logical pixels)
  const SPR = {"ship":[68,66],"drone":[30,30],"tribug":[44,56],"ammo":[38,54],"jelly":[46,50],"fly":[62,44],"spore":[46,44],"sporelet":[16,20],"beetle":[60,66],"wormseg":[40,30],"wormhead":[42,44],"eye":[50,46],"egg":[76,48],"nautilus":[72,104],"darter":[18,56],"bubble":[42,42],"seamine":[30,30],"coin":[26,26],"skimmer":[34,62],"stalker":[32,60],"needle":[18,60],"hornet":[32,22],"seeker":[36,36],"crawler":[50,36],"warden":[126,72],"ark":[84,58],"claw":[80,76],"gen":[58,60],"p_power":[40,20],"p_speed":[40,20],"p_health":[40,20],"p_weapon":[40,22],"p_over":[40,20],"p_bomb":[40,22],"p_life":[40,20],"b_missile":[12,24],"b_cannon":[22,22],"tentacle":[64,14],"jaw":[126,90],"tusk":[60,52],"gunTurret":[54,72],"addCannon":[14,22],"addSide":[10,26],"addLaser":[12,22],"addRear":[16,18],"addRack":[16,16],"addMine":[12,12],"hatchL":[32,60],"hatchR":[32,60],"sentinel":[50,34],"cinder":[50,48],"pod":[30,28],"mine":[24,24],"brain":[102,100],"eyeCore":[52,52],"ocean0":[80,72],"ocean1":[80,50],"ocean2":[80,50],"ocean3":[74,80],"fossil0":[80,62],"fossil1":[80,48],"fossil2":[80,80],"spore0":[80,74],"spore1":[70,80],"spore2":[80,78],"core0":[76,80],"core1":[76,80],"ice0":[76,80],"ice1":[80,52],"ice2":[80,74],"ice3":[80,60],"ember0":[80,72],"ember1":[80,76],"ember2":[80,78],"machine0":[64,80],"machine1":[80,62],"machine2":[80,50],"star0":[80,76],"star1":[72,80],"bossAmmonex":[250,250],"bossOssarius":[322,240],"bossVenom":[320,320],"bossOvermind":[330,218],"bossMammoth":[300,226],"bossDrake":[420,238],"bossColossus":[360,202],"bossAstral":[296,300],"logo":[620,136],"obIce":[456,48],"obEmber":[528,48],"obMachine":[474,48],"obStar":[580,48]};
  const BG = {"oceanFar":[720,954],"oceanMid":[720,954],"fossilFar":[720,954],"fossilMid":[720,954],"sporeFar":[720,954],"sporeMid":[720,954],"coreFar":[720,954],"coreMid":[720,954],"iceFar":[720,954],"iceMid":[720,954],"emberFar":[720,954],"emberMid":[720,954],"machineFar":[720,954],"machineMid":[720,954],"starFar":[720,954],"starMid":[720,954],"title":[1280,720],"shop":[1280,720],"end1":[1280,720],"end2":[1280,720],"end3":[1280,720],"end4":[1280,720],"panelL":[280,720],"panelR":[280,720],"oceanTex":[256,256],"fossilTex":[256,256],"sporeTex":[256,256],"coreTex":[256,256],"iceTex":[256,256],"emberTex":[256,256],"machineTex":[256,256],"starTex":[256,256]};
  // dark screens in the side panels (x, y, w, h in logical pixels), from top to bottom
  const PANEL = {"L":[[53,141,181,71],[53,239,181,73],[53,338,181,72],[53,437,181,71],[53,536,181,73]],"R":[[49,64,186,71],[49,164,186,471]]};
  const Assets = (XA.Assets = { SPR, BG, PANEL, img: {}, done: 0, total: 0 });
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
