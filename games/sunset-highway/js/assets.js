/* SUNSET HIGHWAY: bitmap assets (sprites, panoramas, pictures) and their loader */
"use strict";
window.XA = window.XA || {};

(function (XA) {
  // name: [width, height] in pixels of the 640 x 360 frame buffer
  const SPR = {"palm":[246,364],"palm2":[211,240],"umbrella":[123,119],"tower":[158,238],"cactus":[105,153],"rock":[193,101],"mesa":[457,407],"skull":[105,94],"pine":[211,287],"snowfir":[211,259],"snowman":[88,108],"chalet":[316,235],"log":[158,108],"deer":[88,157],"building":[457,709],"building2":[422,534],"lamp":[70,116],"neon":[193,258],"redpillar":[228,288],"arch":[562,335],"windmill":[281,382],"cow":[123,80],"barn":[352,283],"hay":[123,99],"autumn":[228,245],"birch":[158,263],"bench":[88,51],"hut":[264,237],"cliff":[457,443],"deadtree":[176,181],"lavarock":[193,117],"warn":[88,152],"billboard":[422,399],"billboard2":[422,396],"curveL":[105,171],"curveR":[105,171],"crowd":[316,79],"flagman":[105,258],"sails":[150,144],"tumble":[60,56],"gullA":[26,21],"gullB":[26,11],"cloud0":[110,53],"cloud1":[120,21],"cloud2":[50,30],"flag":[60,49],"car_blue0":[202,149],"car_blue1":[222,150],"car_blue2":[265,149],"car_yellow0":[202,182],"car_yellow1":[229,182],"car_yellow2":[279,181],"car_white0":[202,166],"car_white1":[232,166],"car_white2":[279,167],"car_green0":[185,173],"car_green1":[205,172],"car_green2":[240,173],"truck0":[264,341],"truck1":[365,343],"truck2":[432,346],"van0":[220,239],"van1":[262,239],"van2":[307,242],"player0":[160,116],"player1":[180,116],"player2":[202,122],"drv_drive":[34,32],"drv_fist":[32,38],"drv_slapped":[32,32],"drv_cheer":[38,37],"pas_sit":[30,33],"pas_cheer":[33,36],"pas_slap":[45,32],"pas_point":[43,33],"drv_fly":[40,33],"drv_dazed":[37,35],"pas_scared":[35,34],"pas_fly":[32,24],"pas_dazed":[27,26],"pas_wave":[31,37],"drv_cheer2":[22,46],"drv_point":[22,46],"drv_sit":[27,31],"drv_hit":[28,43],"pas_cheer2":[23,46],"pas_wave2":[21,45],"pas_sit2":[25,31],"pas_throw":[43,39],"startgate":[880,206],"cpgate":[880,206],"goalgate":[880,207],"logo":[560,239]};
  const BG = {"title":[640,360],"radio":[640,360],"pan_sea":[780,88],"pan_dunes":[470,48],"pan_mesas":[508,88],"pan_sandhills":[351,48],"pan_mountains":[505,88],"pan_treeline":[303,48],"pan_peaks":[449,88],"pan_snowhills":[317,48],"pan_skyline":[465,88],"pan_citylow":[293,48],"pan_redcliffs":[463,88],"pan_redhills":[432,48],"pan_farmhills":[513,88],"pan_fields":[371,48],"pan_lake":[588,88],"pan_autumnline":[366,48],"pan_sunsetsea":[845,88],"pan_cliffs":[332,48],"pan_volcano":[382,88],"pan_ashhills":[584,48]};
  // extra data: deck = first row of the car body in each player car frame (the occupants sit above it)
  const META = {"deck":[34,32,34]};
  const Assets = (XA.Assets = { SPR, BG, META, img: {}, done: 0, total: 0 });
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
