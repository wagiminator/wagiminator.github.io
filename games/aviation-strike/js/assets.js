/* Aviation Strike: the pictures made with Higgsfield – one sprite atlas (top-down units, hull and turret apart,
   houses, FARP parts, soldiers) and the photo maps of the tutorial and the campaign battles, made from their layout plans.
   The campaign maps are lazy: they are only loaded when their battle starts. The voices (one mp3 per army) are loaded by audio.js.
   The game looks for the files in assets/ first and loads them from the Higgsfield CDN otherwise
   (tools/get-assets.sh or .ps1 copies them into assets/). If neither works it keeps the code graphics. */
"use strict";

(function (AS) {
  const CDN = "https://d2ol7oe51mr4n9.cloudfront.net/user_3MSM6OfaNZ3pFtv671CDk0fPutR/";
  const GEN = "https://d8j0ntlcm91z4.cloudfront.net/user_3MSM6OfaNZ3pFtv671CDk0fPutR/";
  const As = (AS.Assets = {
    files: {
      atlas: { local: "assets/atlas_v4.webp", remote: CDN + "9f223174-3c1f-4cb4-b70e-fad3a8918ef3.webp" },
      map_tutorial: { local: "assets/map_tutorial.jpg", remote: GEN + "hf_20261129_010706_6c70fd4e-c884-4c2d-b2cc-acb6b0e5a176.jpeg" },
      map_de1: { local: "assets/map_de1_v2.jpg", remote: GEN + "hf_20261129_093515_3ad4681f-dbfe-4726-91aa-562d110dc2e0.jpeg", lazy: true },
      map_de2: { local: "assets/map_de2_v2.jpg", remote: GEN + "hf_20261129_093515_9419cc4f-7943-4de9-bc11-0f54e0c3b3f9.jpeg", lazy: true },
      map_de3: { local: "assets/map_de3_v2.jpg", remote: GEN + "hf_20261129_093515_9046b19f-2b87-4b32-97e6-df6739fcddf9.jpeg", lazy: true },
      map_de4: { local: "assets/map_de4_v2.jpg", remote: GEN + "hf_20261129_093515_4e127749-9ff1-4d62-a845-4c77ad1172ae.jpeg", lazy: true },
      map_de5: { local: "assets/map_de5_v2.jpg", remote: GEN + "hf_20261129_093628_8cea35b8-36e4-4104-9042-919abe6541c3.jpeg", lazy: true },
      map_de6: { local: "assets/map_de6_v2.jpg", remote: GEN + "hf_20261129_093628_3d541cc9-633e-44cb-a6b3-7ea50cfa9297.jpeg", lazy: true },
      map_de7: { local: "assets/map_de7_v2.jpg", remote: GEN + "hf_20261129_093629_0b088802-ffbb-4db6-a04c-c7de1d6e5255.jpeg", lazy: true },
      map_de8: { local: "assets/map_de8_v2.jpg", remote: GEN + "hf_20261129_093628_46b59ea9-00a9-4348-9f99-2fa59aa28f8b.jpeg", lazy: true },
      map_ru1: { local: "assets/map_ru1.jpg", remote: GEN + "hf_20261129_093734_88b96979-b67e-4508-ab25-7bd1bcb5f29d.jpeg", lazy: true },
      map_ru2: { local: "assets/map_ru2.jpg", remote: GEN + "hf_20261129_093734_3c6e8ea5-3fb0-4bbd-82df-09ff7437b293.jpeg", lazy: true },
      map_ru3: { local: "assets/map_ru3.jpg", remote: GEN + "hf_20261129_093734_c0d6ff65-7772-4f77-8f03-326484c6d0d9.jpeg", lazy: true },
      map_ru4: { local: "assets/map_ru4.jpg", remote: GEN + "hf_20261129_093735_40abc65a-0f21-46d8-9726-dbe9e386be1e.jpeg", lazy: true },
      map_ru5: { local: "assets/map_ru5.jpg", remote: GEN + "hf_20261129_093845_59b3bf51-4207-4e82-8fb9-78817b867adc.jpeg", lazy: true },
      map_ru6: { local: "assets/map_ru6.jpg", remote: GEN + "hf_20261129_093846_b74f7c16-1927-43fa-8f37-521391574012.jpeg", lazy: true },
      map_ru7: { local: "assets/map_ru7.jpg", remote: GEN + "hf_20261129_093846_17d5b271-dd9e-4bed-8a81-aac40b51055b.jpeg", lazy: true },
      map_ru8: { local: "assets/map_ru8.jpg", remote: GEN + "hf_20261129_093845_1fd6cc6c-5a3d-4388-95e7-7ff08c4dae2c.jpeg", lazy: true },
      map_us1: { local: "assets/map_us1.jpg", remote: GEN + "hf_20261129_101059_6e9bedd7-2b7b-48e1-9984-72b3201ee9d0.jpeg", lazy: true },
      map_us2: { local: "assets/map_us2.jpg", remote: GEN + "hf_20261129_101055_581784de-8099-49ea-a8eb-9a4c6faf0c8a.jpeg", lazy: true },
      map_us3: { local: "assets/map_us3.jpg", remote: GEN + "hf_20261129_101055_51b435ee-5747-4c17-9461-ae0d303f6d66.jpeg", lazy: true },
      map_us4: { local: "assets/map_us4.jpg", remote: GEN + "hf_20261129_101055_4fff4137-060b-4aee-8a0a-95fc3eb66ed1.jpeg", lazy: true },
      map_us5: { local: "assets/map_us5.jpg", remote: GEN + "hf_20261129_101209_43b1382e-1ed4-4706-9edb-44c6c4271842.jpeg", lazy: true },
      map_us6: { local: "assets/map_us6.jpg", remote: GEN + "hf_20261129_101210_3b749da4-fce9-456b-9e0c-27f46736aaf5.jpeg", lazy: true },
      map_us7: { local: "assets/map_us7.jpg", remote: GEN + "hf_20261129_101210_0c151799-edfa-4da9-9ffa-b727f30e1965.jpeg", lazy: true },
      map_us8: { local: "assets/map_us8.jpg", remote: GEN + "hf_20261129_101207_72a96fc0-2abc-408e-a88c-801c7781d851.jpeg", lazy: true },
      map_cn1: { local: "assets/map_cn1.jpg", remote: GEN + "hf_20261129_105837_63ef30cd-bcf8-40e8-b7cc-f377eddd309f.jpeg", lazy: true },
      map_cn2: { local: "assets/map_cn2.jpg", remote: GEN + "hf_20261129_105837_aa680d37-1d5c-4f96-813b-d37939b49f9f.jpeg", lazy: true },
      map_cn3: { local: "assets/map_cn3.jpg", remote: GEN + "hf_20261129_105838_77fb02da-7402-4ceb-bf34-7207429dcbf2.jpeg", lazy: true },
      map_cn4: { local: "assets/map_cn4.jpg", remote: GEN + "hf_20261129_105837_0f59027d-638e-4d3c-a8cd-8129d75e20d2.jpeg", lazy: true },
      map_cn5: { local: "assets/map_cn5.jpg", remote: GEN + "hf_20261129_105943_65633070-911e-45dd-90aa-e847fa6deac4.jpeg", lazy: true },
      map_cn6: { local: "assets/map_cn6.jpg", remote: GEN + "hf_20261129_105943_6b8f85ba-50c9-417f-a831-6c2a32a1fb2e.jpeg", lazy: true },
      map_cn7: { local: "assets/map_cn7.jpg", remote: GEN + "hf_20261129_105943_99163473-01b2-495b-ab4f-e1fb85573840.jpeg", lazy: true },
      map_cn8: { local: "assets/map_cn8.jpg", remote: GEN + "hf_20261129_105943_2f228dbe-6402-4820-9368-bcd286823861.jpeg", lazy: true },
      voice_DE: { local: "assets/voice_DE.mp3", remote: CDN + "8fa6963d-c8f0-4d2f-a6aa-86fd36d9bf40.mp3", lazy: true, audio: true },
      voice_RU: { local: "assets/voice_RU.mp3", remote: CDN + "945aa8cf-19b0-41ca-8307-8b6749befd33.mp3", lazy: true, audio: true },
      voice_US: { local: "assets/voice_US.mp3", remote: CDN + "cef7e138-87c2-4480-9c1c-e7e1e7c99e37.mp3", lazy: true, audio: true },
      voice_CN: { local: "assets/voice_CN.mp3", remote: CDN + "ab575c9d-dc83-4ed6-afe8-f3faf08f2752.mp3", lazy: true, audio: true },
    },
    img: {}, done: 0, total: 0, finished: false, cache: new Map(),
    // rects in the atlas: r = [x, y, w, h], pxm = pixels per metre, ring = turret ring on the hull, pivot = turret pivot
    atlas: {"fennek":{"pxm":16,"r":[576,388,91,69]},"mars2":{"pxm":16,"r":[861,534,112,53]},"pantsir":{"pxm":16,"r":[0,534,144,56]},"torm2":{"pxm":16,"r":[398,534,120,55]},"skyranger":{"pxm":16,"r":[1594,534,126,51]},"tiger":{"pxm":16,"r":[250,272,224,113],"rotor":0.62},"lkh":{"pxm":16,"r":[935,272,208,92],"rotor":0.625},"nh90":{"pxm":16,"r":[1723,272,256,80],"rotor":0.65},"ka52":{"pxm":16,"r":[1106,0,224,176],"rotor":0.525},"a400m":{"pxm":5,"r":[741,0,225,230]},"leo2a8":{"pxm":16,"ring":[68,31],"r":[1661,388,123,64]},"leo2a8_t":{"pxm":16,"pivot":[34.6,25.7],"r":[1722,534,126,51]},"t90m":{"pxm":16,"ring":[60,29],"r":[853,469,112,61]},"t90m_t":{"pxm":16,"pivot":[31.3,32.6],"r":[1551,388,108,65]},"t80bvm":{"pxm":16,"ring":[60,30],"r":[967,469,112,61]},"t80bvm_t":{"pxm":16,"pivot":[29.2,27.3],"r":[520,534,109,55]},"puma":{"pxm":16,"ring":[67,32],"r":[1905,388,122,63]},"puma_t":{"pxm":16,"pivot":[32.5,27.8],"r":[146,534,122,56]},"bmp3":{"pxm":16,"ring":[65,28],"r":[1081,469,114,60]},"bmp3_t":{"pxm":16,"pivot":[35.6,28.9],"r":[1314,469,115,58]},"pzh2000":{"pxm":16,"ring":[50,28],"r":[270,534,126,56]},"pzh2000_t":{"pxm":16,"pivot":[28.2,21.5],"r":[608,592,124,43]},"msta":{"pxm":16,"ring":[57,28],"r":[1197,469,115,59]},"msta_t":{"pxm":16,"pivot":[27.9,26.0],"r":[1381,534,113,52]},"lrauv":{"pxm":24,"r":[449,592,72,47]},"luna":{"pxm":24,"r":[1470,0,76,147]},"solDE_walk":{"pxm":24,"r":[1265,592,34,21]},"solDE_run":{"pxm":24,"r":[853,592,38,25]},"solDE_stand":{"pxm":24,"r":[1010,592,30,23]},"solDE_kneel":{"pxm":24,"r":[1301,592,40,20]},"solDE_prone":{"pxm":24,"r":[1469,592,46,15]},"solDE_dead":{"pxm":24,"r":[1042,592,41,23]},"solRU_walk":{"pxm":24,"r":[937,592,33,24]},"solRU_run":{"pxm":24,"r":[775,592,42,26]},"solRU_stand":{"pxm":24,"r":[819,592,32,26]},"solRU_kneel":{"pxm":24,"r":[893,592,42,25]},"solRU_prone":{"pxm":24,"r":[1517,592,46,15]},"solRU_dead":{"pxm":24,"r":[734,592,39,28]},"house1":{"pxm":8,"r":[0,469,96,63]},"house2":{"pxm":8,"r":[98,469,97,63]},"house1x":{"pxm":8,"r":[100,388,98,73]},"house2x":{"pxm":8,"r":[0,388,98,79]},"house3":{"pxm":8,"r":[1496,534,96,52]},"house4":{"pxm":8,"r":[956,388,95,67]},"house3x":{"pxm":8,"r":[669,388,99,69]},"house4x":{"pxm":8,"r":[1145,272,99,82]},"farp_tank":{"pxm":12,"r":[1246,272,114,82]},"farp_ammo":{"pxm":12,"r":[1609,272,112,81]},"farp_pad":{"pxm":12,"r":[705,272,111,96]},"farp_net":{"pxm":12,"r":[818,272,115,94]},"mi8":{"pxm":16,"r":[1548,0,291,136],"rotor":0.62},"il76":{"pxm":5,"r":[267,0,235,242]},"orlan":{"pxm":24,"r":[975,534,46,53]},"tornados":{"pxm":16,"r":[197,469,192,63]},"tigr":{"pxm":16,"r":[239,592,91,49]},"btr82a":{"pxm":16,"r":[0,592,123,50]},"m1e3":{"pxm":16,"ring":[63.5,31.9],"r":[1053,388,126,66]},"m1e3_t":{"pxm":16,"pivot":[37.1,28.6],"r":[1637,469,126,57]},"m1a2":{"pxm":16,"ring":[66.8,32.2],"r":[448,388,126,72]},"m1a2_t":{"pxm":16,"pivot":[35.9,32.9],"r":[1181,388,126,66]},"m2a4":{"pxm":16,"ring":[47.8,27.5],"r":[1765,469,104,57]},"m2a4_t":{"pxm":16,"pivot":[31.8,29.0],"r":[1431,469,103,58]},"m109a7":{"pxm":16,"ring":[50.9,33.6],"r":[1309,388,110,66]},"m109a7_t":{"pxm":16,"pivot":[29.3,26.9],"r":[631,534,113,54]},"ztz100":{"pxm":16,"ring":[57.3,28.7],"r":[1871,469,112,57]},"ztz100_t":{"pxm":16,"pivot":[32.8,27.0],"r":[746,534,113,54]},"ztz99a":{"pxm":16,"ring":[60.9,31.2],"r":[1786,388,117,64]},"ztz99a_t":{"pxm":16,"pivot":[34.6,25.3],"r":[1850,534,118,51]},"stryker":{"pxm":16,"r":[1023,534,112,53]},"jltv":{"pxm":16,"r":[1536,469,99,58]},"himars":{"pxm":16,"r":[125,592,112,50]},"mshorad":{"pxm":16,"r":[1137,534,112,53]},"ah64e":{"pxm":16,"r":[0,272,248,114],"rotor":0.62},"uh60m":{"pxm":16,"r":[1362,272,245,82],"rotor":0.63},"mq1c":{"pxm":16,"r":[1332,0,136,174]},"c17":{"pxm":5,"r":[0,0,265,270]},"zbd04a":{"pxm":16,"r":[332,592,115,49]},"zbl08":{"pxm":16,"r":[1251,534,128,53]},"csk":{"pxm":16,"r":[523,592,83,44]},"pcl181":{"pxm":16,"r":[537,469,160,62]},"phl16":{"pxm":16,"r":[770,388,184,69]},"pgl625":{"pxm":16,"r":[1421,388,128,66]},"hq17a":{"pxm":16,"r":[699,469,152,62]},"z10":{"pxm":16,"r":[476,272,227,111],"rotor":0.57},"solUS_walk":{"pxm":24,"r":[1343,592,32,20]},"solUS_run":{"pxm":24,"r":[972,592,36,24]},"solUS_stand":{"pxm":24,"r":[1123,592,28,22]},"solUS_kneel":{"pxm":24,"r":[1377,592,27,20]},"solUS_prone":{"pxm":24,"r":[1613,592,46,14]},"solUS_dead":{"pxm":24,"r":[1153,592,39,22]},"solCN_walk":{"pxm":24,"r":[1406,592,32,20]},"solCN_run":{"pxm":24,"r":[1085,592,36,23]},"solCN_stand":{"pxm":24,"r":[1194,592,28,22]},"solCN_kneel":{"pxm":24,"r":[1440,592,27,20]},"solCN_prone":{"pxm":24,"r":[1565,592,46,15]},"solCN_dead":{"pxm":24,"r":[1224,592,39,22]},"z20":{"pxm":16,"r":[200,388,246,73],"rotor":0.66},"ch4":{"pxm":16,"r":[968,0,136,183]},"y20":{"pxm":5,"r":[504,0,235,242]},"nasams":{"pxm":16,"r":[391,469,144,63]}},
  });

  // photo graphics on (default) or off
  As.photo = () => !!As.img.atlas; // the code graphics remain only as a fallback when the pictures cannot be loaded
  As.mapPhoto = (id) => As.img["map_" + id] || null;

  As.load = function (onDone) {
    const keys = Object.keys(As.files).filter((k) => !As.files[k].lazy);
    As.total = keys.length; As.done = 0;
    let finished = false;
    const end = () => { if (!finished) { finished = true; As.finished = true; onDone && onDone(); } };
    const timer = setTimeout(end, 30000);
    for (const k of keys) {
      const f = As.files[k];
      const tryLoad = (src, next) => {
        const im = new Image();
        if (/^https?:/.test(src)) im.crossOrigin = "anonymous"; // the 3D view uploads the pictures to WebGL
        im.onload = () => { As.img[k] = im; As.done++; if (As.done >= As.total) { clearTimeout(timer); end(); } };
        im.onerror = () => { if (next) tryLoad(next, null); else { As.done++; if (As.done >= As.total) { clearTimeout(timer); end(); } } };
        im.src = src;
      };
      tryLoad(f.local, f.remote);
    }
  };

  As.failed = {};
  // load one file later (the photo maps of the campaign battles)
  As.loadOne = function (k) {
    const f = As.files[k];
    if (!f || As.img[k] || f.loading) return;
    f.loading = true;
    const tryLoad = (src, next) => { const im = new Image(); if (/^https?:/.test(src)) im.crossOrigin = "anonymous"; im.onload = () => { As.img[k] = im; }; im.onerror = () => { if (next) tryLoad(next, null); else As.failed[k] = true; }; im.src = src; };
    tryLoad(f.local, f.remote);
  };

  // a sprite cut out of the atlas: a canvas with pxm (pixels per metre) and its pivot
  As.sprite = function (id) {
    if (!As.img.atlas) return null;
    const a = As.atlas[id];
    if (!a) return null;
    let cv = As.cache.get(id);
    if (cv) return cv;
    const [x, y, w, h] = a.r;
    cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    cv.getContext("2d").drawImage(As.img.atlas, x, y, w, h, 0, 0, w, h);
    cv.pxm = a.pxm;
    cv.px = a.pivot ? a.pivot[0] : w / 2; cv.py = a.pivot ? a.pivot[1] : h / 2;
    if (a.ring) cv.ring = [(a.ring[0] - w / 2) / a.pxm, (a.ring[1] - h / 2) / a.pxm]; // turret ring in metres from the hull centre
    if (a.rotor) cv.rotor = (a.rotor - 0.5) * w / a.pxm; // rotor mast in metres ahead of the centre
    As.cache.set(id, cv);
    return cv;
  };
})(window.AS);
