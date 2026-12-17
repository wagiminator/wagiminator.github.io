/* HELIX DIVER: bitmap assets (pixel art at half the logical resolution) and their loader */
"use strict";
window.XA = window.XA || {};

(function (XA) {
  // name: [logical width, logical height]; the files hold half the logical resolution (one Amiga pixel = 2 logical pixels)
  const SPR = {"hull0":[80,38],"hull1":[100,34],"hull2":[104,54],"hull3":[130,54],"fish":[64,26],"dart":[42,28],"jelly":[52,52],"mine":[50,48],"crab":[74,40],"squid":[72,34],"sub":[118,84],"torp":[40,14],"carrier":[80,64],"drone":[30,28],"urchin":[62,62],"turret":[62,42],"pod":[34,28],"pod2":[34,28],"p_gem":[16,30],"p_energy":[38,18],"p_power":[38,18],"p_nova":[38,18],"p_pod":[38,18],"b_missile":[30,10],"b_depth":[18,18],"blood0":[130,106],"blood1":[130,78],"blood2":[126,130],"blood3":[130,120],"rbc0":[46,46],"rbc1":[46,40],"rbc2":[14,44],"platelet":[40,30],"spore":[26,26],"clotglob":[40,32],"antibody":[40,36],"clotCore":[132,128],"clotPlate0":[112,102],"clotPlate1":[112,98],"clotPlate2":[112,94],"heart0":[112,130],"heart1":[92,130],"heart2":[130,88],"heart3":[124,130],"valveH":[130,208],"valveV":[110,254],"h_spark":[30,28],"h_shard":[26,20],"h_crawler":[74,44],"h_mine":[58,56],"h_shield":[84,76],"h_cyst":[58,72],"h_jelly":[64,48],"h_lancet":[72,32],"pace_body":[380,276],"pace_shut":[130,124],"pace_open":[140,110],"pace_arm":[200,40],"lung0":[102,130],"lung1":[126,130],"lung2":[120,130],"lung3":[118,130],"l_mucus":[120,152],"l_bubble":[30,30],"l_tar":[30,24],"l_dust":[16,14],"l_coccus":[30,20],"l_tarslug":[84,32],"l_puff":[68,48],"l_pollen":[46,44],"l_mite":[64,44],"l_smoke":[86,52],"bel_body":[430,336],"bel_open":[100,70],"bel_shut":[100,66],"bel_strand":[174,44],"liver0":[114,130],"liver1":[94,130],"liver2":[110,130],"liver3":[118,130],"w_web":[76,80],"w_bile":[14,26],"w_spiderling":[32,20],"w_stone":[18,18],"v_kupffer":[104,66],"v_fluke":[74,38],"v_gallstone":[58,48],"v_toxin":[48,26],"v_fat":[72,72],"v_leech":[86,30],"sw_body":[310,170],"sw_head":[116,70],"sw_leg":[96,34],"sw_knot":[54,42],"gut0":[110,130],"gut1":[112,130],"gut2":[130,92],"gut3":[122,130],"g_tile":[56,60],"g_core":[110,100],"g_lacto":[26,22],"g_mucus":[34,22],"g_tapehead":[70,50],"g_tapeseg":[52,30],"g_salmo":[74,40],"g_rota":[50,48],"g_goblet":[64,70],"g_spore":[50,34],"bio_mound":[516,220],"bio_tendril":[208,60],"bio_pod":[120,80],"bio_spire":[60,92],"lymph0":[108,130],"lymph1":[118,130],"lymph2":[120,130],"lymph3":[130,122],"y_hist":[26,26],"y_comp":[40,40],"y_perf":[32,10],"y_net":[90,64],"y_tcell":[60,40],"y_bcell":[90,62],"y_dendrite":[90,76],"y_nk":[56,38],"y_mast":[64,48],"y_neutro":[60,52],"tri_t":[170,118],"tri_b":[170,134],"tri_m":[180,100],"tri_shield":[170,164],"marrow0":[102,130],"marrow1":[130,126],"marrow2":[118,130],"marrow3":[130,118],"m_strut":[70,134],"m_splinter":[32,12],"m_disc":[28,22],"m_slag":[16,24],"m_stem":[44,42],"m_soldier":[64,42],"m_osteo":[84,46],"m_mega":[100,72],"m_launcher":[60,46],"m_chrome":[48,34],"forge_body":[450,220],"forge_core":[110,106],"forge_vent":[90,38],"forge_tube":[130,44],"brain0":[116,130],"brain1":[118,130],"brain2":[112,130],"brain3":[110,130],"n_glitch":[28,26],"n_vesicle":[24,24],"n_spark":[28,22],"n_code":[16,26],"n_astro":[90,66],"n_synapse":[60,60],"n_corrupt":[60,56],"n_microglia":[60,38],"n_prion":[60,46],"n_wasp":[34,24],"tx_array":[380,412],"tx_node":[80,62],"tx_eye":[110,68],"tx_cable":[142,60],"polyp0":[140,126],"polyp1":[140,126],"polyp2":[140,126],"clotMass":[430,760],"logo":[680,128]};
  const BG = {"bloodFar":[1120,720],"bloodMid":[1096,720],"heartFar":[1120,720],"heartMid":[1096,720],"lungFar":[1120,720],"lungMid":[1096,720],"liverFar":[1120,720],"liverMid":[1096,720],"gutFar":[1120,720],"gutMid":[1096,720],"lymphFar":[1120,720],"lymphMid":[1096,720],"marrowFar":[1120,720],"marrowMid":[1096,720],"brainFar":[1120,720],"brainMid":[1096,720],"title":[1280,720],"end1":[1280,720],"end2":[1280,720],"end3":[1280,720],"shop":[1280,720],"bloodTex":[256,256],"heartTex":[256,256],"lungTex":[256,256],"liverTex":[256,256],"gutTex":[256,256],"lymphTex":[256,256],"marrowTex":[256,256],"brainTex":[256,256]};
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
