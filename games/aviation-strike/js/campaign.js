/* Aviation Strike: the campaigns. Each battle is described by its features (river, hills, forests, marsh,
   villages, roads) and its forces; the map is built from that (map.js), the photo map was made with Higgsfield
   from the layout plan of the same data. Survivors carry over with their experience (and a bonus for surviving).
   Germany: eight battles against Russia, three of them defences; Russia: eight battles against the Bundeswehr,
   two of them defences; USA and China: eight battles each on an island in the Pacific, two of them defences –
   as in Aviation General. */
"use strict";

(function (AS) {
  const { U } = AS;
  const C = (AS.Campaign = {});
  const W = 2400, H = 1600;

  // the core force of the Bundeswehr at the start of the campaign
  C.START = {
    DE: ["leo2a8", "leo2a8", "leo2a8", "leo2a8", "puma", "puma", "puma", "pzgren", "pzgren", "pzgren", "pzgren", "fennek", "fennek",
      "pzh2000", "pzh2000", "mars2", "skyranger", "tiger", "tiger", "lkh", "lkh", "nh90", "nh90"],
    RU: ["t90m", "t90m", "t90m", "t80bvm", "t80bvm", "bmp3", "bmp3", "bmp3", "msr", "msr", "msr", "msr", "tigr", "tigr",
      "msta", "msta", "tornados", "pantsir", "ka52", "ka52", "ka52", "mi8", "mi8"],
    US: ["m1e3", "m1e3", "m1e3", "m1a2", "m2a4", "m2a4", "m2a4", "usinf", "usinf", "usinf", "usinf", "jltv", "jltv",
      "m109a7", "m109a7", "himars", "mshorad", "ah64e", "ah64e", "ah64e", "uh60m", "uh60m"],
    CN: ["ztz100", "ztz100", "ztz100", "ztz99a", "zbd04a", "zbd04a", "zbd04a", "plainf", "plainf", "plainf", "plainf", "csk", "csk",
      "pcl181", "pcl181", "phl16", "pgl625", "z10", "z10", "z10", "z20", "z20"],
  };
  // the enemy's attack helicopters and the air defence at its FARP
  const FOE_HELI = { RU: "ka52", DE: "tiger", CN: "z10", US: "ah64e" }, FOE_FARP_AA = { RU: "pantsir", DE: "skyranger", CN: "pgl625", US: "mshorad" };
  C.SURVIVE_XP = 3; // experience for surviving a battle

  const R = (x0, amp, w, f = 260, ph = 0) => ({ x0, amp, w, f, ph });
  C.BATTLES = {
    DE: [
      { title: "Border Watch", mode: "defend", time: 20, hold: 2, seed: 101,
        brief: ["Battle 1 of 8 – defence. Russian forces are massing behind the border stream. The battle group has to hold the line until the reserves arrive.",
          "Hold at least two of Grenzhausen, Hill 204 and Lindenau for 20 minutes, or beat the attack off. The enemy comes from the east across the two bridges and the ford, in waves.",
          "Your units start at the objectives – reposition them, dig the infantry in and keep the helicopters back as a mobile reserve."],
        river: R(1700, 45, 22), hills: [[1350, 820, 32, 170, 150], [600, 300, 18, 250, 200], [2100, 1300, 20, 200, 200]],
        forests: [[900, 330, 120], [780, 1300, 130], [1500, 1420, 90], [2050, 280, 120], [2150, 1150, 100], [1520, 620, 60], [300, 1100, 90]],
        marsh: [[1720, 1450, 90, 60]],
        villages: [["Wendorf", 520, 800, 80, 9], ["Grenzhausen", 1250, 480, 90, 12], ["Lindenau", 1220, 1150, 85, 11], ["Ostheim", 2050, 700, 70, 8]],
        roads: [[[0, 800], "Wendorf", "Grenzhausen", [1700, 460], "Ostheim", [2400, 650]], [[0, 1200], [700, 1190], "Lindenau", [1700, 1180], [2400, 1250]],
          [["Wendorf"], ["Lindenau"], 6], [["Grenzhausen"], [1350, 820], ["Lindenau"], 6], [[1350, 820], [1700, 860], [2400, 900], 6]],
        objectives: ["Grenzhausen", ["Hill 204", 1350, 820, 100], "Lindenau"],
        own: { farp: [220, 912], zone: [60, 500, 420, 1100], add: [] },
        foe: { waves: [[30, "t90m t90m t90m bmp3 bmp3 msr msr msr verbaTeam"], [300, "t80bvm t80bvm t80bvm bmp3 bmp3 msr msr"], [600, "t90m t90m t80bvm t80bvm bmp3 bmp3 msr msr"]],
          rear: [[2300, 500, "msta"], [2300, 1100, "msta"], [2200, 800, "pantsir"], [2000, 1000, "torm2"]], farp: [2244, 312], ka52: 1 } },
      { title: "The Mill Valley", mode: "attack", time: 40, seed: 202,
        brief: ["Battle 2 of 8 – attack. The enemy holds the valley of the Mühlbach. The mill village sits on the ford, the bridges are further north and south.",
          "Take Mühlbach, Oberhof on its hill and Niederfeld within 40 minutes. A tank reserve waits east of the river.",
          "Russian air defence covers Oberhof. The ridges north and south of the valley give the helicopters cover."],
        river: R(1150, 60, 24, 240), hills: [[1250, 250, 38, 350, 120], [1250, 1380, 36, 350, 130], [1700, 500, 25, 200, 180]],
        forests: [[1150, 180, 150], [1350, 1450, 130], [600, 1300, 110], [650, 300, 100], [2050, 1100, 120], [1900, 250, 90]],
        marsh: [[1050, 1080, 80, 60]],
        villages: [["Westrup", 450, 820, 70, 7], ["Mühlbach", 1230, 820, 85, 11], ["Oberhof", 1700, 480, 80, 10], ["Niederfeld", 1750, 1180, 85, 10]],
        roads: [[[0, 520], [700, 520], [1150, 470], "Oberhof", [2400, 450]], [[0, 1150], [800, 1180], [1150, 1200], "Niederfeld", [2400, 1220]],
          [[0, 820], "Westrup", [950, 830], "Mühlbach", [1450, 800], "Oberhof", 6], [["Mühlbach"], ["Niederfeld"], 6], [["Oberhof"], [1900, 850], ["Niederfeld"]]],
        objectives: ["Mühlbach", "Oberhof", "Niederfeld"],
        own: { farp: [236, 896], zone: [50, 450, 380, 1200], add: ["leo2a8", "pzgren", "pzgren"] },
        foe: { def: [["Mühlbach", "msr msr bmp3 t90m verbaTeam"], ["Oberhof", "t90m t90m msr msr torm2 verbaTeam"], ["Niederfeld", "t90m t80bvm msr msr bmp3"]],
          reserve: [2000, 820, "t80bvm t80bvm t80bvm bmp3"], rear: [[2300, 800, "msta"], [2300, 1000, "msta"], [1950, 700, "pantsir"]], farp: [2348, 1464], ka52: 1 } },
      { title: "Hold the Ridge", mode: "defend", time: 22, hold: 2, seed: 303,
        brief: ["Battle 3 of 8 – defence. The enemy has counter-attacked across the eastern stream. The ridge in the middle of the area overlooks the whole valley.",
          "Hold at least two of Ridge North, Kammdorf and Ridge South for 22 minutes, or beat the attack off.",
          "On the ridge you see far and stand in hull-down positions; the forests on its slopes hide infantry. Expect two Ka-52 from the east."],
        river: R(1950, 40, 18), hills: [[1100, 350, 45, 170, 200], [1100, 800, 40, 160, 180], [1100, 1250, 45, 170, 200]],
        forests: [[1180, 600, 70], [1180, 1040, 70], [700, 300, 100], [650, 1300, 110], [1600, 400, 110], [1600, 1250, 120], [2200, 800, 100]],
        marsh: [],
        villages: [["Westend", 330, 800, 60, 6], ["Kammdorf", 850, 800, 80, 10], ["Ostwiese", 1600, 800, 75, 8], ["Bergheim", 2150, 450, 70, 7], ["Talhof", 2150, 1150, 70, 7]],
        roads: [[[0, 800], "Westend", "Kammdorf", [1100, 800], "Ostwiese", [1950, 780], [2400, 800]], [[0, 400], [800, 420], [1300, 430], "Bergheim", [2400, 420]],
          [[0, 1200], [800, 1180], [1300, 1170], "Talhof", [2400, 1200]], [["Ostwiese"], ["Bergheim"], 6], [["Ostwiese"], ["Talhof"], 6]],
        objectives: [["Ridge North", 1100, 420, 110], "Kammdorf", ["Ridge South", 1100, 1220, 110]],
        own: { farp: [300, 528], zone: [60, 450, 420, 1150], add: ["leo2a8", "puma", "pzgren", "pzgren"] },
        foe: { waves: [[30, "t90m t90m t90m bmp3 bmp3 msr msr msr verbaTeam"], [330, "t80bvm t80bvm t90m bmp3 bmp3 msr msr"], [660, "t90m t90m bmp3 bmp3 msr msr msr"]],
          rear: [[2320, 600, "msta"], [2320, 1000, "msta"], [2150, 800, "pantsir"], [2050, 300, "torm2"]], farp: [2284, 1456], ka52: 2 } },
      { title: "Forest Road", mode: "attack", time: 40, seed: 404,
        brief: ["Battle 4 of 8 – attack. A single road runs through a large forest to Eichenau. Tanks are bound to the road; the forest belongs to the infantry.",
          "Take Waldheim, Forsthaus and Eichenau within 40 minutes.",
          "Use the helicopters to carry infantry past the forest and the Fenneks to find the ambushes along the road."],
        river: null, hills: [[1200, 700, 20, 300, 300], [2000, 1200, 25, 200, 200]],
        forests: [[500, 350, 220], [450, 1250, 220], [1100, 300, 230], [1150, 1300, 240], [1650, 450, 200], [1700, 1350, 200], [2200, 250, 150], [2250, 1150, 130]],
        marsh: [[1950, 950, 90, 70]],
        villages: [["Waldheim", 900, 820, 85, 10], ["Forsthaus", 1500, 820, 80, 9], ["Eichenau", 2050, 650, 90, 11]],
        roads: [[[0, 820], "Waldheim", "Forsthaus", [1800, 760], "Eichenau", [2400, 600]], [[0, 1560], [600, 1510], [1000, 1560], [1500, 1510], [2000, 1460], [2400, 1510], 6],
          [["Forsthaus"], [1550, 900], [1900, 1000], [2400, 1000], 6], [["Waldheim"], [900, 1100], [1000, 1560], 6]],
        objectives: ["Waldheim", "Forsthaus", "Eichenau"],
        own: { farp: [204, 736], zone: [50, 600, 350, 1050], add: ["leo2a8", "puma", "pzgren", "pzgren", "fennek"] },
        foe: { def: [["Waldheim", "msr msr msr bmp3 verbaTeam"], ["Forsthaus", "t90m t90m msr msr bmp3"], ["Eichenau", "t90m t90m t80bvm msr msr pantsir verbaTeam"]],
          reserve: [2200, 760, "t80bvm t80bvm bmp3 bmp3"], rear: [[2300, 400, "msta"], [2300, 1300, "msta"], [1900, 650, "torm2"]], farp: [2324, 1416], ka52: 2 } },
      { title: "Twin Bridges", mode: "attack", time: 40, seed: 505,
        brief: ["Battle 5 of 8 – attack. Two road bridges cross the river at Nordbrück and Südbrück; behind them the church hill of Kirchberg commands both.",
          "Take Nordbrück, Südbrück and Kirchberg within 40 minutes. There is no ford: the bridges are the only way across for the vehicles – or the helicopters carry the infantry over.",
          "The enemy artillery is strong. Locate it with the counter-battery radar and answer with the MARS."],
        river: R(1200, 40, 30, 280), hills: [[1900, 800, 35, 220, 220], [500, 400, 15, 200, 200]],
        forests: [[700, 1300, 130], [600, 250, 100], [1500, 250, 110], [1550, 1400, 120], [2150, 400, 100], [2200, 1300, 110], [950, 820, 80]],
        marsh: [[1250, 1450, 100, 70]],
        villages: [["Westhof", 600, 800, 70, 7], ["Nordbrück", 1330, 500, 85, 11], ["Südbrück", 1330, 1100, 85, 11], ["Kirchberg", 1900, 800, 80, 9]],
        roads: [[[0, 520], [800, 520], [1200, 500], "Nordbrück", [1900, 500], [2400, 520]], [[0, 1100], [800, 1100], "Südbrück", [2400, 1080]],
          [["Nordbrück"], "Kirchberg", ["Südbrück"]], [[0, 800], "Westhof", [1000, 650], [1100, 520], 6], [["Westhof"], [1000, 950], [1100, 1100], 6]],
        objectives: ["Nordbrück", "Südbrück", "Kirchberg"],
        own: { farp: [284, 688], zone: [50, 450, 400, 1150], add: ["leo2a8", "leo2a8", "puma", "pzgren", "pzgren", "pzh2000"] },
        foe: { def: [["Nordbrück", "t90m t90m bmp3 msr msr verbaTeam"], ["Südbrück", "t90m t80bvm bmp3 msr msr verbaTeam"], ["Kirchberg", "t90m t90m msr msr torm2 pantsir"]],
          reserve: [2200, 800, "t80bvm t80bvm t80bvm bmp3"], rear: [[2300, 600, "msta"], [2300, 900, "msta"], [2300, 1150, "msta"]], farp: [2340, 1456], ka52: 2 } },
      { title: "Counterstroke", mode: "defend", time: 25, hold: 2, seed: 606,
        brief: ["Battle 6 of 8 – defence. The enemy throws everything he has against the small town of Altstadt to regain the initiative.",
          "Hold at least two of Altstadt, Nordhof and Südhof for 25 minutes, or beat the attack off. Three waves are expected, the last one the strongest.",
          "Infantry in the town is hard to dislodge. Keep the attack helicopters out of the reach of the Pantsir and the Tor."],
        river: null, hills: [[900, 500, 20, 200, 200], [900, 1150, 22, 200, 200]],
        forests: [[500, 300, 120], [500, 1300, 130], [1500, 350, 120], [1500, 1300, 120], [2050, 1100, 100], [2200, 300, 90]],
        marsh: [],
        villages: [["Altstadt", 1100, 800, 140, 26], ["Nordhof", 900, 420, 70, 8], ["Südhof", 900, 1200, 70, 8], ["Ostdorf", 1800, 800, 75, 9]],
        roads: [[[0, 800], [600, 800], "Altstadt", "Ostdorf", [2400, 800]], [[0, 420], "Nordhof", "Altstadt"], [[0, 1200], "Südhof", "Altstadt"],
          [["Ostdorf"], [2100, 450], [2400, 400], 6], [["Ostdorf"], [2100, 1150], [2400, 1250], 6], [["Altstadt"], [1100, 350], [1600, 200], [2400, 200], 6], [[1000, 700], [1200, 700], 6], [[1000, 900], [1200, 900], 6]],
        objectives: [["Altstadt", 1100, 800, 140], "Nordhof", "Südhof"],
        own: { farp: [300, 736], zone: [60, 500, 450, 1100], add: ["leo2a8", "leo2a8", "puma", "puma", "pzgren", "pzgren"] },
        foe: { waves: [[30, "t90m t90m t90m t90m bmp3 bmp3 bmp3 msr msr msr verbaTeam"], [360, "t80bvm t80bvm t80bvm bmp3 bmp3 bmp3 msr msr msr verbaTeam"], [700, "t90m t90m t90m t80bvm t80bvm bmp3 bmp3 msr msr msr"]],
          rear: [[2320, 550, "msta"], [2320, 800, "msta"], [2320, 1050, "msta"], [2100, 800, "pantsir"], [1950, 500, "torm2"]], farp: [2324, 1456], ka52: 2 } },
      { title: "The Long River", mode: "attack", time: 45, seed: 707,
        brief: ["Battle 7 of 8 – attack. The broad river is crossed by a single bridge at Fährdorf and a ford at Furthausen. Marsh lines both banks.",
          "Take Fährdorf, Furthausen and Hochfeld within 45 minutes.",
          "An air assault over the river can take the far bank before the bridge falls under fire. The ford is Slow Go – expect losses there."],
        river: R(1100, 80, 42, 300), hills: [[1800, 800, 30, 250, 250], [400, 1200, 18, 200, 200]],
        forests: [[600, 300, 120], [700, 1350, 110], [1500, 250, 120], [1550, 1380, 130], [2150, 480, 100], [2200, 1200, 110]],
        marsh: [[1050, 1300, 140, 100], [1220, 330, 90, 70]],
        villages: [["Westufer", 800, 560, 70, 8], ["Fährdorf", 1300, 540, 85, 11], ["Furthausen", 1260, 1080, 80, 10], ["Hochfeld", 1800, 800, 85, 10]],
        roads: [[[0, 560], "Westufer", [1100, 545], "Fährdorf", [1800, 560], [2400, 560]], [[0, 1080], [700, 1080], [1100, 1080], "Furthausen", [1600, 1000], "Hochfeld", 6],
          [["Fährdorf"], "Hochfeld", [2400, 850]], [["Furthausen"], [1800, 1250], [2400, 1300], 6]],
        objectives: ["Fährdorf", "Furthausen", "Hochfeld"],
        own: { farp: [236, 792], zone: [50, 450, 450, 1200], add: ["leo2a8", "puma", "pzgren", "pzgren"] },
        foe: { def: [["Fährdorf", "t90m t90m bmp3 msr msr verbaTeam"], ["Furthausen", "t90m bmp3 bmp3 msr msr"], ["Hochfeld", "t90m t90m t80bvm msr msr torm2 pantsir"]],
          reserve: [2150, 800, "t80bvm t80bvm t80bvm bmp3 bmp3"], rear: [[2300, 500, "msta"], [2300, 800, "msta"], [2300, 1100, "msta"], [1600, 620, "pantsir"]], farp: [2332, 1440], ka52: 2 } },
      { title: "Gates of the Capital", mode: "attack", time: 45, seed: 808,
        brief: ["Battle 8 of 8 – attack. The last enemy position is the city behind the river. Three bridges lead into it.",
          "Take the suburb of Vorstadt and the three city districts – City West, City North and City South – within 45 minutes.",
          "Street fighting favours infantry; tanks are vulnerable to anti-tank teams in the houses. Strong air defence protects the city."],
        river: R(1400, 30, 30, 260), hills: [[700, 800, 15, 250, 250]],
        forests: [[500, 250, 110], [500, 1350, 120], [1000, 220, 90], [1000, 1380, 100], [1650, 160, 90], [1650, 1460, 90]],
        marsh: [],
        villages: [["Vorstadt", 950, 800, 90, 12], ["Hauptstadt", 2000, 800, 260, 60]],
        roads: [[[0, 800], "Vorstadt", [1400, 800], [1780, 800], [2400, 800]], [[0, 450], [900, 450], [1400, 520], [2050, 600], [2400, 560]],
          [[0, 1150], [900, 1150], [1400, 1080], [2050, 1020], [2400, 1050]], [[1780, 800], [2050, 600]], [[1780, 800], [2050, 1020]], [[2050, 600], [2250, 800], [2050, 1020]],
          [[1750, 650], [2250, 650]], [[1750, 950], [2250, 950]], [[1900, 560], [1900, 1060]], [[2150, 560], [2150, 1060]]],
        objectives: ["Vorstadt", ["City West", 1800, 800, 110], ["City North", 2060, 600, 110], ["City South", 2060, 1010, 110]],
        own: { farp: [300, 736], zone: [50, 450, 450, 1200], add: ["leo2a8", "leo2a8", "puma", "puma", "pzgren", "pzgren", "pzgren", "pzh2000", "fennek"] },
        foe: { def: [["Vorstadt", "msr msr bmp3 verbaTeam"], ["City West", "t90m t90m msr msr msr bmp3"], ["City North", "t90m t80bvm msr msr msr pantsir"], ["City South", "t90m t90m msr msr msr torm2"]],
          reserve: [2280, 800, "t80bvm t80bvm t80bvm t90m"], rear: [[2350, 400, "msta"], [2350, 1200, "msta"], [2350, 800, "msta"]], farp: [2300, 1472], ka52: 2 } },
    ],
    RU: [
      { title: "Recon in Force", mode: "attack", time: 35, seed: 1101,
        brief: ["Battle 1 of 8 – attack. The motor rifle battalion probes the German covering force along the border road.",
          "Take Feldkirch, Hill 186 and Brunnhof within 35 minutes. The enemy is thin here, but Leopards wait in reserve behind Brunnhof.",
          "Send the Tigr-M ahead – they are hard to spot. The Mi-8 can fly a motor rifle squad onto the hill before the tanks arrive."],
        river: null, hills: [[1200, 500, 30, 220, 180], [700, 1250, 18, 250, 200], [1950, 1150, 22, 220, 200]],
        forests: [[650, 350, 110], [1300, 1150, 120], [1750, 300, 100], [2150, 700, 90], [400, 1300, 100], [1650, 1450, 90]],
        marsh: [[950, 900, 80, 55]],
        villages: [["Grenzweiler", 450, 800, 70, 7], ["Feldkirch", 1000, 650, 85, 11], ["Brunnhof", 1650, 900, 85, 11], ["Westerholz", 2150, 1000, 70, 8]],
        roads: [[[0, 800], "Grenzweiler", "Feldkirch", [1400, 760], "Brunnhof", "Westerholz", [2400, 1050]], [[0, 300], [800, 320], [1500, 380], [2400, 360], 6],
          [["Feldkirch"], [1200, 500], [1500, 400], 6], [["Grenzweiler"], [800, 1150], [1400, 1250], [2400, 1300]], [["Brunnhof"], [1700, 1250], [1700, 1600], 6]],
        objectives: ["Feldkirch", ["Hill 186", 1200, 500, 100], "Brunnhof"],
        own: { farp: [228, 1000], zone: [50, 550, 400, 1150], add: [] },
        foe: { def: [["Feldkirch", "pzgren pzgren puma fennek"], ["Hill 186", "pzgren puma leo2a8"], ["Brunnhof", "pzgren pzgren puma leo2a8"]],
          reserve: [1950, 850, "leo2a8 leo2a8 puma"], rear: [[2280, 500, "pzh2000"], [2050, 950, "skyranger"]], farp: [2292, 1504], helis: "tiger" } },
      { title: "Marsh Road", mode: "attack", time: 40, seed: 1202,
        brief: ["Battle 2 of 8 – attack. Between the forests lies a broad moor. One causeway crosses it; the tanks are bound to it, the moor is No Go for wheels and Slow Go for tracks.",
          "Take Moorhausen, Dammfeld and Birkenhof within 40 minutes.",
          "Fly the motor rifles over the moor with the Mi-8 and let the Tornado-S hit the German artillery once the radar finds it."],
        river: null, hills: [[1900, 600, 25, 220, 200], [400, 400, 15, 200, 200]],
        forests: [[600, 250, 140], [650, 1350, 140], [1500, 200, 130], [1550, 1420, 120], [2200, 1200, 110], [2200, 300, 90]],
        marsh: [[1050, 700, 230, 130], [1150, 1080, 200, 110]],
        villages: [["Moorhausen", 650, 820, 80, 9], ["Dammfeld", 1450, 860, 85, 11], ["Birkenhof", 1950, 600, 85, 10]],
        roads: [[[0, 840], "Moorhausen", [1050, 880], "Dammfeld", [1750, 760], "Birkenhof", [2400, 560]], [[0, 1560], [800, 1540], [1600, 1560], [2400, 1520], 6],
          [["Dammfeld"], [1600, 1150], [2400, 1150]], [["Moorhausen"], [700, 500], [1200, 420], "Birkenhof", 6]],
        objectives: ["Moorhausen", "Dammfeld", "Birkenhof"],
        own: { farp: [220, 760], zone: [50, 500, 380, 1150], add: ["t90m", "t90m", "bmp3", "msr", "msr"] },
        foe: { def: [["Moorhausen", "pzgren pzgren fennek"], ["Dammfeld", "leo2a8 puma pzgren pzgren"], ["Birkenhof", "leo2a8 puma pzgren skyranger"]],
          reserve: [2100, 900, "leo2a8 puma"], rear: [[2300, 700, "pzh2000"], [2300, 1000, "pzh2000"]], farp: [2212, 1400], helis: "tiger lkh" } },
      { title: "The Bend", mode: "defend", time: 22, hold: 2, seed: 1303,
        brief: ["Battle 3 of 8 – defence. The battalion holds a bridgehead in the bend of the river. The Bundeswehr counter-attacks across both bridges and the ford.",
          "Hold at least two of Bogenau, the Mill and Hill 142 for 22 minutes, or beat the attack off. Three waves are expected from the east.",
          "Dig the motor rifles in at the objectives, keep the tanks back for counter-attacks and the Pantsir over the FARP – the Tigers will come."],
        river: R(1550, 140, 26, 300, 1.2), hills: [[1150, 1150, 30, 200, 180], [2000, 500, 20, 220, 200]],
        forests: [[700, 300, 120], [650, 1350, 120], [1250, 250, 100], [2100, 1300, 120], [2200, 250, 100], [1000, 820, 60]],
        marsh: [[1600, 1450, 110, 60]],
        villages: [["Ackerstedt", 450, 800, 70, 7], ["Bogenau", 1250, 600, 85, 11], ["Mühle", 1300, 950, 60, 6], ["Osterfeld", 2000, 800, 80, 9]],
        roads: [[[0, 800], "Ackerstedt", [900, 700], "Bogenau", [1700, 560], [2400, 520]], [[0, 1150], [900, 1150], [1150, 1150], [1700, 1050], "Osterfeld", [2400, 850]],
          [["Bogenau"], "Mühle", [1700, 900], "Osterfeld", 6], [["Osterfeld"], [2400, 1250], 6]],
        objectives: ["Bogenau", ["Mill", 1300, 950, 90], ["Hill 142", 1150, 1150, 100]],
        own: { farp: [276, 592], zone: [60, 450, 420, 1150], add: ["t90m", "btr82a", "btr82a", "msr", "msr", "verbaTeam"] },
        foe: { waves: [[30, "leo2a8 leo2a8 puma pzgren pzgren"], [330, "leo2a8 leo2a8 puma puma pzgren pzgren"], [660, "leo2a8 leo2a8 leo2a8 puma pzgren pzgren fennek"]],
          rear: [[2320, 600, "pzh2000"], [2320, 1000, "pzh2000"], [2200, 800, "skyranger"], [2150, 400, "mars2"]], farp: [2284, 1456], helis: "tiger tiger" } },
      { title: "Hill Country", mode: "attack", time: 40, seed: 1404,
        brief: ["Battle 4 of 8 – attack. Wooded hills with small villages in the valleys. From the crests the Leopards see far.",
          "Take Hill 288, Talheim and Hill 301 within 40 minutes.",
          "Attack the hills from the side, not up the open slope. The Ka-52 can pop up behind the crests – the Skyrangers sit in the villages."],
        river: null, hills: [[1050, 450, 48, 190, 170], [1750, 1100, 46, 200, 180], [600, 1250, 30, 200, 180], [1900, 350, 32, 200, 160], [1400, 820, 20, 180, 160]],
        forests: [[1150, 300, 90], [1700, 1250, 90], [550, 1400, 100], [600, 300, 110], [2200, 800, 110], [1350, 1400, 90]],
        marsh: [],
        villages: [["Unterberg", 450, 800, 70, 7], ["Talheim", 1400, 760, 85, 11], ["Kuppenhof", 2150, 600, 70, 8]],
        roads: [[[0, 800], "Unterberg", [900, 790], "Talheim", [1900, 700], "Kuppenhof", [2400, 600]], [[0, 1550], [900, 1500], [1500, 1520], [2400, 1450], 6],
          [["Talheim"], [1100, 520], [1050, 200], [1000, 0], 6], [["Talheim"], [1600, 950], [1750, 1100], [2000, 1500], 6]],
        objectives: [["Hill 288", 1050, 450, 110], "Talheim", ["Hill 301", 1750, 1100, 110]],
        own: { farp: [180, 960], zone: [50, 550, 400, 1200], add: ["t90m", "t80bvm", "bmp3", "msr", "msr"] },
        foe: { def: [["Hill 288", "leo2a8 puma pzgren pzgren"], ["Talheim", "leo2a8 puma pzgren pzgren skyranger"], ["Hill 301", "leo2a8 leo2a8 pzgren pzgren"]],
          reserve: [2100, 900, "leo2a8 leo2a8 puma puma"], rear: [[2300, 400, "pzh2000"], [2300, 1200, "pzh2000"], [2250, 800, "skyranger"]], farp: [2292, 1520], helis: "tiger lkh" } },
      { title: "Night Bridge", mode: "attack", time: 40, seed: 1505,
        brief: ["Battle 5 of 8 – attack. At first light the battalion has to take the bridge at Brückendorf while the Germans are still waiting for the attack further south.",
          "Take Brückendorf, Uferheim and Kapellenberg within 40 minutes. The bridge and a ford in the south are the only ways across.",
          "Fly the VDV paratroopers and the motor rifles across first, and keep the Pantsir with the tanks as they cross."],
        river: R(1150, 50, 30, 260), hills: [[1800, 800, 34, 220, 220], [500, 400, 15, 200, 200]],
        forests: [[700, 1300, 120], [650, 300, 100], [1500, 250, 110], [1550, 1420, 110], [2200, 400, 100], [2200, 1300, 110]],
        marsh: [[1150, 1400, 90, 70]],
        villages: [["Westdorf", 650, 800, 70, 7], ["Brückendorf", 1300, 760, 85, 11], ["Uferheim", 1300, 1180, 75, 9], ["Kapellenberg", 1800, 800, 80, 9]],
        roads: [[[0, 800], "Westdorf", [1100, 780], "Brückendorf", "Kapellenberg", [2400, 820]], [[0, 1180], [800, 1180], [1150, 1180], "Uferheim", [1800, 1100], 6],
          [["Brückendorf"], [1350, 400], [2400, 380]], [["Kapellenberg"], [2000, 1250], [2400, 1300], 6], [["Uferheim"], ["Kapellenberg"], 6]],
        objectives: ["Brückendorf", "Uferheim", "Kapellenberg"],
        own: { farp: [284, 736], zone: [50, 450, 400, 1200], add: ["t90m", "t90m", "bmp3", "msr", "msr", "msta"] },
        foe: { def: [["Brückendorf", "leo2a8 puma pzgren pzgren"], ["Uferheim", "puma pzgren pzgren"], ["Kapellenberg", "leo2a8 pzgren pzgren skyranger"]],
          reserve: [2150, 800, "leo2a8 leo2a8 puma"], rear: [[2300, 600, "pzh2000"], [2300, 1000, "pzh2000"], [2300, 800, "mars2"]], farp: [2284, 1464], helis: "tiger tiger" } },
      { title: "Rearguard", mode: "defend", time: 25, hold: 2, seed: 1606,
        brief: ["Battle 6 of 8 – defence. The Bundeswehr strikes back with everything it has. The battalion has to hold the crossroads town of Kreuzstadt and the villages around it.",
          "Hold at least two of Kreuzstadt, Nordheim and Südheim for 25 minutes, or beat the attack off. Three waves, the last one the strongest.",
          "Motor rifles in the town are hard to dislodge. The MARS II will look for your artillery – move it after every fire mission."],
        river: null, hills: [[900, 480, 22, 200, 200], [900, 1150, 22, 200, 200]],
        forests: [[480, 300, 120], [480, 1300, 130], [1500, 330, 120], [1500, 1300, 120], [2050, 1100, 100], [2200, 300, 90]],
        marsh: [[1700, 800, 70, 50]],
        villages: [["Kreuzstadt", 1100, 800, 140, 26], ["Nordheim", 900, 420, 70, 8], ["Südheim", 900, 1200, 70, 8], ["Ostrup", 1850, 650, 75, 9]],
        roads: [[[0, 800], [600, 800], "Kreuzstadt", [1500, 760], "Ostrup", [2400, 600]], [[0, 420], "Nordheim", "Kreuzstadt"], [[0, 1200], "Südheim", "Kreuzstadt"],
          [["Kreuzstadt"], [1500, 1000], [2400, 1150], 6], [["Ostrup"], [2050, 300], [2400, 250], 6], [[1000, 700], [1200, 700], 6], [[1000, 900], [1200, 900], 6]],
        objectives: [["Kreuzstadt", 1100, 800, 140], "Nordheim", "Südheim"],
        own: { farp: [380, 736], zone: [60, 500, 450, 1100], add: ["t90m", "t80bvm", "bmp3", "bmp3", "msr", "msr", "torm2"] },
        foe: { waves: [[30, "leo2a8 leo2a8 puma puma pzgren pzgren pzgren"], [360, "leo2a8 leo2a8 puma pzgren pzgren pzgren fennek"], [700, "leo2a8 leo2a8 leo2a8 puma puma pzgren pzgren pzgren"]],
          rear: [[2320, 550, "pzh2000"], [2320, 1050, "pzh2000"], [2320, 800, "mars2"], [2150, 800, "skyranger"], [1950, 450, "skyranger"]], farp: [2260, 1440], helis: "tiger tiger lkh" } },
      { title: "Breakthrough", mode: "attack", time: 45, seed: 1707,
        brief: ["Battle 7 of 8 – attack. Behind two belts of forest the Bundeswehr has built its main defence line. Break through it.",
          "Take Waldrand, Schanze and Hohenfeld within 45 minutes.",
          "The gaps between the forests are covered by the Leopards. Use the forests for the motor rifles, the paratroopers for the rear, and the Tornado-S for the artillery."],
        river: null, hills: [[1850, 800, 28, 250, 250], [600, 400, 15, 200, 200]],
        forests: [[1000, 250, 170], [1000, 820, 120], [1000, 1380, 170], [1550, 400, 150], [1550, 1250, 150], [2250, 1350, 110]],
        marsh: [[2150, 350, 80, 60]],
        villages: [["Vorfeld", 500, 800, 75, 8], ["Waldrand", 1250, 560, 80, 9], ["Schanze", 1300, 1060, 75, 9], ["Hohenfeld", 1850, 800, 90, 12]],
        roads: [[[0, 800], "Vorfeld", [800, 600], "Waldrand", [1550, 700], "Hohenfeld", [2400, 800]], [[0, 1100], [700, 1080], "Schanze", [1550, 950], "Hohenfeld", 6],
          [["Waldrand"], [1300, 200], [2400, 180], 6], [["Hohenfeld"], [2050, 1150], [2400, 1250]]],
        objectives: ["Waldrand", "Schanze", "Hohenfeld"],
        own: { farp: [196, 672], zone: [50, 450, 450, 1200], add: ["t90m", "t90m", "bmp3", "btr82a", "msr", "msr", "tigr"] },
        foe: { def: [["Waldrand", "leo2a8 puma pzgren pzgren pzgren"], ["Schanze", "leo2a8 puma pzgren pzgren"], ["Hohenfeld", "leo2a8 leo2a8 leo2a8 puma pzgren pzgren skyranger"]],
          reserve: [2150, 800, "leo2a8 leo2a8 puma puma"], rear: [[2320, 500, "pzh2000"], [2320, 1100, "pzh2000"], [2320, 800, "mars2"], [1700, 800, "skyranger"]], farp: [2348, 1528], helis: "tiger lkh lkh" } },
      { title: "Last Line", mode: "attack", time: 45, seed: 1808,
        brief: ["Battle 8 of 8 – attack. The last German line runs along the river in front of the city. Three bridges lead into it.",
          "Take the river village of Uferdorf and the three city districts – Altmarkt, Nordviertel and Südviertel – within 45 minutes.",
          "Street fighting favours infantry; send the motor rifles and VDV first and keep the tanks in support. Skyrangers cover the city."],
        river: R(1350, 30, 30, 260), hills: [[700, 800, 15, 250, 250]],
        forests: [[500, 250, 110], [500, 1350, 120], [1000, 220, 90], [1000, 1380, 100], [1650, 160, 90], [1650, 1460, 90]],
        marsh: [[1300, 1450, 80, 50]],
        villages: [["Uferdorf", 950, 800, 90, 12], ["Stadt", 2000, 800, 260, 60]],
        roads: [[[0, 800], "Uferdorf", [1350, 800], [1780, 800], [2400, 800]], [[0, 450], [900, 450], [1350, 520], [2050, 600], [2400, 560]],
          [[0, 1150], [900, 1150], [1350, 1080], [2050, 1020], [2400, 1050]], [[1780, 800], [2050, 600]], [[1780, 800], [2050, 1020]], [[2050, 600], [2250, 800], [2050, 1020]],
          [[1750, 650], [2250, 650]], [[1750, 950], [2250, 950]], [[1900, 560], [1900, 1060]], [[2150, 560], [2150, 1060]]],
        objectives: ["Uferdorf", ["Altmarkt", 1800, 800, 110], ["Nordviertel", 2060, 600, 110], ["Südviertel", 2060, 1010, 110]],
        own: { farp: [276, 904], zone: [50, 450, 450, 1200], add: ["t90m", "t90m", "bmp3", "bmp3", "msr", "msr", "msr", "msta", "tigr"] },
        foe: { def: [["Uferdorf", "pzgren pzgren puma fennek"], ["Altmarkt", "leo2a8 leo2a8 pzgren pzgren pzgren puma"], ["Nordviertel", "leo2a8 pzgren pzgren pzgren skyranger"], ["Südviertel", "leo2a8 pzgren pzgren pzgren"]],
          reserve: [2280, 800, "leo2a8 leo2a8 puma"], rear: [[2350, 400, "pzh2000"], [2350, 1200, "pzh2000"], [2350, 800, "mars2"]], farp: [2292, 1464], helis: "tiger tiger lkh" } },
    ],
    US: [
      { title: "Beachhead Valley", mode: "attack", time: 35, seed: 2101,
        brief: ["Battle 1 of 8 – attack. The brigade has landed on the island. Inland, a valley leads from the beachhead to the airfield road; the PLA holds the villages along it.",
          "Take Port Arlen, Kessin and Hollis Ridge within 35 minutes.",
          "Send the JLTVs ahead to find the PGL-625s, then let the Apaches hunt the armour. The Black Hawks can put infantry on Hollis Ridge."],
        river: null, hills: [[1650, 450, 34, 200, 170], [700, 300, 18, 250, 200], [1100, 1300, 20, 250, 180]],
        forests: [[600, 1250, 120], [1250, 300, 110], [1950, 1250, 120], [2200, 500, 90], [900, 800, 60], [1450, 1450, 90]],
        marsh: [[400, 450, 90, 60]],
        villages: [["Maro Bay", 400, 800, 75, 8], ["Port Arlen", 1000, 650, 85, 11], ["Kessin", 1350, 1050, 85, 11], ["Talun", 2100, 850, 70, 8]],
        roads: [[[0, 800], "Maro Bay", "Port Arlen", [1350, 600], [1650, 500], [2400, 500]], [[0, 1200], [700, 1150], "Kessin", "Talun", [2400, 900]],
          [["Port Arlen"], "Kessin", 6], [["Port Arlen"], [1650, 450], 6], [["Talun"], [2050, 400], [2400, 300], 6]],
        objectives: ["Port Arlen", "Kessin", ["Hollis Ridge", 1650, 450, 100]],
        own: { farp: [276, 992], zone: [50, 550, 400, 1200], add: [] },
        foe: { def: [["Port Arlen", "plainf plainf zbl08 csk"], ["Kessin", "plainf plainf zbd04a ztz99a"], ["Hollis Ridge", "plainf ztz99a zbd04a pgl625"]],
          reserve: [2000, 750, "ztz99a ztz99a zbd04a"], rear: [[2300, 1100, "pcl181"], [2150, 650, "pgl625"]], farp: [2252, 1456], helis: "z10" } },
      { title: "Route Iron", mode: "attack", time: 40, seed: 2202,
        brief: ["Battle 2 of 8 – attack. Route Iron, the main road across the island, runs through three villages between wooded hills.",
          "Take Senja, Corran and Ivo Point within 40 minutes.",
          "The road is covered by tanks and ATGM teams in the woods. Strike the HQ-17A first – it covers the whole road against the Apaches."],
        river: null, hills: [[900, 300, 30, 260, 150], [900, 1300, 30, 260, 150], [1700, 300, 28, 240, 150], [1700, 1300, 28, 240, 150]],
        forests: [[700, 350, 140], [700, 1250, 140], [1450, 300, 130], [1450, 1300, 130], [2150, 300, 110], [2150, 1300, 110]],
        marsh: [[1950, 1000, 80, 60]],
        villages: [["Lakeside", 350, 800, 70, 7], ["Senja", 1000, 800, 85, 11], ["Corran", 1600, 780, 85, 11], ["Ivo Point", 2100, 800, 80, 10]],
        roads: [[[0, 800], "Lakeside", "Senja", "Corran", "Ivo Point", [2400, 800]], [[0, 1550], [800, 1530], [1600, 1560], [2400, 1530], 6], [[0, 50], [800, 70], [1600, 40], [2400, 60], 6],
          [["Senja"], [1000, 1530], 6], [["Corran"], [1600, 40], 6]],
        objectives: ["Senja", "Corran", "Ivo Point"],
        own: { farp: [220, 976], zone: [50, 550, 380, 1150], add: ["m1e3", "m2a4", "usinf", "usinf"] },
        foe: { def: [["Senja", "plainf plainf zbd04a"], ["Corran", "ztz99a zbd04a plainf plainf"], ["Ivo Point", "ztz100 ztz99a plainf plainf hq17a"]],
          reserve: [2250, 650, "ztz99a zbl08"], rear: [[2320, 1150, "pcl181"], [2320, 450, "pcl181"]], farp: [2308, 1416], helis: "z10 z10" } },
      { title: "Hold the Pass", mode: "defend", time: 22, hold: 2, seed: 2303,
        brief: ["Battle 3 of 8 – defence. The PLA counter-attacks through the pass between two high ridges. The brigade has to hold it.",
          "Hold at least two of Varro, the Pass and Nessa for 22 minutes, or beat the attack off. Three waves are expected from the east.",
          "The ridges give your tanks hull-down positions and long sight. Keep the M-SHORAD with the FARP: the Z-10s will come."],
        river: null, hills: [[1200, 300, 55, 300, 200], [1200, 1300, 55, 300, 200], [700, 800, 15, 200, 200]],
        forests: [[1250, 350, 120], [1250, 1250, 120], [600, 300, 100], [600, 1300, 110], [1900, 350, 100], [1900, 1250, 110]],
        marsh: [],
        villages: [["Halden", 350, 800, 65, 7], ["Varro", 900, 650, 80, 10], ["Nessa", 900, 1000, 75, 9], ["Ostrell", 1900, 800, 80, 9]],
        roads: [[[0, 800], "Halden", [700, 800], "Varro", [1250, 790], "Ostrell", [2400, 800]], [["Halden"], [700, 800], "Nessa", [1250, 830], 6], [["Ostrell"], [2400, 1150], 6], [["Ostrell"], [2400, 450], 6]],
        objectives: ["Varro", ["Pass", 1250, 800, 110], "Nessa"],
        own: { farp: [212, 536], zone: [60, 450, 420, 1150], add: ["m1a2", "m2a4", "usinf", "usinf", "jltv"] },
        foe: { waves: [[30, "ztz99a ztz99a zbd04a zbd04a plainf plainf plainf"], [330, "ztz100 ztz99a zbd04a zbl08 plainf plainf"], [660, "ztz100 ztz100 ztz99a zbd04a zbd04a plainf plainf plainf"]],
          rear: [[2320, 600, "pcl181"], [2320, 1000, "pcl181"], [2200, 800, "pgl625"], [2150, 400, "phl16"]], farp: [2292, 1488], helis: "z10 z10" } },
      { title: "River of Hills", mode: "attack", time: 40, seed: 2404,
        brief: ["Battle 4 of 8 – attack. A river winds between low hills; the PLA holds the crossings and the hills behind them.",
          "Take Brightwater, Kaimo and Redfern Hill within 40 minutes. Two bridges and a ford cross the river.",
          "Use the Black Hawks to carry infantry over the river and the HIMARS against the PHL-16 once the radar finds it."],
        river: R(1150, 70, 26, 250), hills: [[1700, 450, 36, 200, 180], [1750, 1200, 30, 220, 180], [600, 400, 15, 200, 200]],
        forests: [[700, 1300, 120], [600, 250, 100], [1500, 1450, 110], [2150, 300, 100], [2200, 1100, 110], [1400, 250, 90]],
        marsh: [[1100, 1450, 100, 70]],
        villages: [["Tamsin", 650, 800, 70, 7], ["Brightwater", 1350, 600, 85, 11], ["Kaimo", 1350, 1080, 80, 10], ["Coldspring", 2150, 750, 70, 8]],
        roads: [[[0, 600], [800, 600], "Brightwater", [1700, 600], [2400, 600]], [[0, 1080], [800, 1080], "Kaimo", [1750, 1050], "Coldspring", [2400, 900]], [[0, 800], "Tamsin", [1000, 850], "Kaimo", 6],
          [["Brightwater"], [1700, 450], "Coldspring", 6]],
        objectives: ["Brightwater", "Kaimo", ["Redfern Hill", 1700, 450, 100]],
        own: { farp: [212, 736], zone: [50, 450, 400, 1200], add: ["m1e3", "m2a4", "usinf", "usinf", "m109a7"] },
        foe: { def: [["Brightwater", "zbd04a plainf plainf"], ["Kaimo", "zbl08 plainf plainf"], ["Redfern Hill", "ztz99a plainf plainf hq17a"]],
          reserve: [2150, 800, "ztz99a zbd04a"], rear: [[2300, 1150, "pcl181"], [2300, 400, "phl16"], [1900, 800, "pgl625"]], farp: [2284, 1432], helis: "z10 z10" } },
      { title: "Air Cavalry", mode: "attack", time: 40, seed: 2505,
        brief: ["Battle 5 of 8 – attack. Deep behind the PLA front lies Mirren airfield. A wide forest blocks the road for the tanks – this is a job for the helicopters.",
          "Take Westgate, Mirren and Sanlo within 40 minutes.",
          "Fly the infantry in with the Black Hawks and the C-17, cover them with the Apaches, and let the tanks fight their way along the forest road."],
        river: null, hills: [[1800, 800, 22, 250, 250], [500, 1250, 15, 200, 200]],
        forests: [[1000, 350, 200], [1000, 1250, 200], [1150, 800, 140], [1600, 250, 130], [1600, 1350, 130], [2250, 1250, 100]],
        marsh: [[2150, 350, 90, 60]],
        villages: [["Dunmore", 450, 800, 70, 7], ["Westgate", 1450, 600, 80, 9], ["Mirren", 1850, 850, 110, 16], ["Sanlo", 1500, 1100, 80, 9]],
        roads: [[[0, 800], "Dunmore", [800, 820], [1150, 1050], "Sanlo", "Mirren", [2400, 900]], [["Westgate"], "Mirren"], [["Westgate"], [1500, 200], [2400, 150], 6], [[1700, 800], [2000, 800], 12]],
        objectives: ["Westgate", "Mirren", "Sanlo"],
        own: { farp: [260, 856], zone: [50, 500, 420, 1150], add: ["m1e3", "m2a4", "usinf", "usinf", "uh60m"] },
        foe: { def: [["Westgate", "plainf plainf zbl08 pgl625"], ["Mirren", "ztz99a ztz99a plainf plainf plainf hq17a"], ["Sanlo", "zbd04a plainf plainf"]],
          reserve: [2150, 900, "ztz99a zbd04a zbd04a"], rear: [[2320, 500, "pcl181"], [2320, 1150, "pcl181"]], farp: [2244, 1408], helis: "z10 z10" } },
      { title: "Firebase", mode: "defend", time: 25, hold: 2, seed: 2606,
        brief: ["Battle 6 of 8 – defence. The brigade has built Firebase Ashby on a hill. The PLA throws its reserves against it to cut the island in two.",
          "Hold at least two of Firebase Ashby, Pinecrest and Kerrow for 25 minutes, or beat the attack off. Three waves, the last one the strongest.",
          "The PHL-16 will look for your guns – move the M109A7 after every fire mission. The Apaches are your mobile reserve."],
        river: null, hills: [[1050, 800, 32, 200, 200], [700, 300, 15, 200, 200]],
        forests: [[500, 300, 120], [500, 1300, 130], [1500, 330, 120], [1500, 1300, 120], [2050, 1100, 100], [2200, 300, 90]],
        marsh: [[1750, 800, 70, 50]],
        villages: [["Lomond", 400, 800, 70, 7], ["Pinecrest", 950, 420, 75, 9], ["Kerrow", 950, 1180, 75, 9], ["Fairhaven", 1900, 650, 75, 9]],
        roads: [[[0, 800], "Lomond", [1050, 800], [1500, 760], "Fairhaven", [2400, 600]], [[0, 420], "Pinecrest", [1050, 800]], [[0, 1180], "Kerrow", [1050, 800]],
          [[1050, 800], [1500, 1000], [2400, 1150], 6], [["Fairhaven"], [2050, 300], [2400, 250], 6]],
        objectives: [["Firebase Ashby", 1050, 800, 110], "Pinecrest", "Kerrow"],
        own: { farp: [276, 712], zone: [60, 500, 450, 1100], add: ["m1e3", "m1a2", "m2a4", "usinf", "usinf", "mshorad"] },
        foe: { waves: [[30, "ztz99a ztz99a zbd04a zbd04a plainf plainf plainf"], [360, "ztz100 ztz99a zbl08 zbd04a plainf plainf csk"], [700, "ztz100 ztz100 ztz99a zbd04a zbd04a plainf plainf plainf"]],
          rear: [[2320, 550, "pcl181"], [2320, 1050, "pcl181"], [2320, 800, "phl16"], [2150, 800, "pgl625"], [1950, 450, "hq17a"]], farp: [2284, 1360], helis: "z10 z10 z10" } },
      { title: "Highland Push", mode: "attack", time: 45, seed: 2707,
        brief: ["Battle 7 of 8 – attack. The PLA has fallen back into the highlands. Its line runs along a chain of hills with villages in the saddles.",
          "Take Stonebridge, Elden and Marrow Hill within 45 minutes.",
          "The hills give the PLA long sight. Blind it with the MQ-1C and the artillery, and use the valleys for the approach."],
        river: R(900, 40, 20, 260), hills: [[1500, 350, 45, 200, 170], [1900, 800, 50, 220, 200], [1500, 1250, 45, 200, 170]],
        forests: [[1500, 220, 90], [1500, 1380, 90], [600, 300, 110], [600, 1300, 110], [2250, 400, 100], [2250, 1250, 100]],
        marsh: [[900, 1450, 90, 60]],
        villages: [["Ashby West", 500, 800, 70, 7], ["Stonebridge", 1150, 600, 80, 10], ["Elden", 1250, 1050, 80, 10], ["Marrow", 2050, 800, 80, 9]],
        roads: [[[0, 800], "Ashby West", [900, 700], "Stonebridge", [1700, 650], "Marrow", [2400, 800]], [[0, 1150], [900, 1150], "Elden", [1700, 1000], "Marrow", 6],
          [["Stonebridge"], "Elden", 6]],
        objectives: ["Stonebridge", "Elden", ["Marrow Hill", 1900, 800, 110]],
        own: { farp: [228, 720], zone: [50, 450, 400, 1200], add: ["m1e3", "m1e3", "m2a4", "usinf", "usinf", "jltv"] },
        foe: { def: [["Stonebridge", "ztz99a zbd04a plainf plainf"], ["Elden", "ztz99a zbl08 plainf plainf"], ["Marrow Hill", "ztz100 ztz99a plainf plainf hq17a"]],
          reserve: [2250, 800, "ztz99a zbd04a"], rear: [[2320, 500, "pcl181"], [2320, 1150, "pcl181"], [2320, 800, "phl16"]], farp: [2260, 1480], helis: "z10 z10 z10" } },
      { title: "The Citadel", mode: "attack", time: 45, seed: 2808,
        brief: ["Battle 8 of 8 – attack. The last PLA stronghold is the harbour town of Fairhaven behind the river, called the Citadel by the troops.",
          "Take the river village of Elm Ford and the three town districts – Harbour West, Harbour North and Harbour South – within 45 minutes.",
          "Street fighting favours infantry; send the infantry and the 82nd Airborne first and keep the Abrams in support. The HQ-17A covers the town."],
        river: R(1350, 30, 30, 260), hills: [[700, 800, 15, 250, 250]],
        forests: [[500, 250, 110], [500, 1350, 120], [1000, 220, 90], [1000, 1380, 100], [1650, 160, 90], [1650, 1460, 90]],
        marsh: [[1300, 1450, 80, 50]],
        villages: [["Elm Ford", 950, 800, 90, 12], ["Fairhaven", 2000, 800, 260, 60]],
        roads: [[[0, 800], "Elm Ford", [1350, 800], [1780, 800], [2400, 800]], [[0, 450], [900, 450], [1350, 520], [2050, 600], [2400, 560]],
          [[0, 1150], [900, 1150], [1350, 1080], [2050, 1020], [2400, 1050]], [[1780, 800], [2050, 600]], [[1780, 800], [2050, 1020]],
          [[1750, 650], [2250, 650]], [[1750, 950], [2250, 950]], [[1900, 560], [1900, 1060]], [[2150, 560], [2150, 1060]]],
        objectives: ["Elm Ford", ["Harbour West", 1800, 800, 110], ["Harbour North", 2060, 600, 110], ["Harbour South", 2060, 1010, 110]],
        own: { farp: [148, 864], zone: [50, 450, 450, 1200], add: ["m1e3", "m1e3", "m2a4", "m2a4", "usinf", "usinf", "usinf", "m109a7", "jltv"] },
        foe: { def: [["Elm Ford", "plainf plainf zbl08 csk"], ["Harbour West", "ztz99a ztz99a plainf plainf plainf zbd04a"], ["Harbour North", "ztz100 plainf plainf plainf pgl625"], ["Harbour South", "ztz99a plainf plainf plainf"]],
          reserve: [2280, 800, "ztz100 ztz99a zbd04a"], rear: [[2350, 400, "pcl181"], [2350, 1200, "pcl181"], [2350, 800, "phl16"], [2200, 800, "hq17a"]], farp: [2260, 1456], helis: "z10 z10 z10" } },
    ],
    CN: [
      { title: "First Contact", mode: "attack", time: 35, seed: 3101,
        brief: ["Battle 1 of 8 – attack. The landing force has come ashore on the island. Inland, US covering forces hold the villages along the coast road.",
          "Take Cape Lorn, Tarrow and Bellmoor within 35 minutes.",
          "Send the CSK-181 ahead to find the M-SHORAD, then hit the armour with the Z-10s. The Z-20s can put infantry on Bellmoor before the Abrams get there."],
        river: null, hills: [[1700, 1150, 32, 200, 170], [700, 1300, 18, 250, 200], [1150, 300, 22, 250, 180]],
        forests: [[600, 300, 120], [1300, 1300, 110], [1950, 350, 120], [2200, 1150, 90], [950, 850, 60], [1500, 200, 90]],
        marsh: [[400, 1200, 90, 60]],
        villages: [["Saltmarsh", 400, 800, 75, 8], ["Cape Lorn", 1000, 950, 85, 11], ["Tarrow", 1350, 600, 85, 11], ["Bellmoor", 1750, 1050, 80, 10], ["Oakhurst", 2150, 750, 70, 8]],
        roads: [[[0, 800], "Saltmarsh", "Cape Lorn", [1350, 1000], "Bellmoor", [2400, 1100]], [[0, 400], [700, 450], "Tarrow", "Oakhurst", [2400, 700]],
          [["Cape Lorn"], "Tarrow", 6], [["Bellmoor"], "Oakhurst", 6], [["Tarrow"], [1500, 200], [2400, 150], 6]],
        objectives: ["Cape Lorn", "Tarrow", "Bellmoor"],
        own: { farp: [212, 576], zone: [50, 500, 400, 1150], add: [] },
        foe: { def: [["Cape Lorn", "usinf usinf jltv stryker"], ["Tarrow", "usinf usinf m2a4 m1a2"], ["Bellmoor", "usinf m1a2 m2a4 mshorad"]],
          reserve: [2050, 900, "m1a2 m1a2 m2a4"], rear: [[2300, 450, "m109a7"], [2150, 1200, "mshorad"]], farp: [2236, 1464], helis: "ah64e" } },
      { title: "Terraced Hills", mode: "attack", time: 40, seed: 3202,
        brief: ["Battle 2 of 8 – attack. Terraced fields climb the hills; the villages sit in the valleys between them. The US brigade defends from the high ground.",
          "Take Thornby, Glenrock and Highfold within 40 minutes.",
          "From the terraces the Abrams see far. Blind them with the CH-4 and the PCL-181, and use the valleys to get close."],
        river: null, hills: [[900, 400, 36, 220, 160], [900, 1250, 34, 220, 160], [1650, 450, 40, 220, 170], [1650, 1200, 38, 220, 170], [2150, 800, 30, 200, 200]],
        forests: [[900, 260, 90], [900, 1400, 90], [1650, 300, 90], [1650, 1380, 90], [2250, 400, 100], [400, 1350, 100]],
        marsh: [],
        villages: [["Millbrook", 400, 800, 70, 7], ["Thornby", 1050, 800, 85, 11], ["Glenrock", 1500, 820, 85, 11], ["Highfold", 2100, 780, 80, 10]],
        roads: [[[0, 800], "Millbrook", "Thornby", "Glenrock", "Highfold", [2400, 800]], [[0, 1550], [800, 1520], [1600, 1550], [2400, 1520], 6], [[0, 50], [800, 80], [1600, 50], [2400, 70], 6],
          [["Thornby"], [900, 400], [900, 80], 6], [["Glenrock"], [1650, 1200], [1600, 1550], 6]],
        objectives: ["Thornby", "Glenrock", "Highfold"],
        own: { farp: [164, 1024], zone: [50, 550, 380, 1150], add: ["ztz100", "zbd04a", "plainf", "plainf"] },
        foe: { def: [["Thornby", "usinf usinf m2a4"], ["Glenrock", "m1a2 m2a4 usinf usinf"], ["Highfold", "m1e3 m1a2 usinf usinf nasams"]],
          reserve: [2250, 650, "m1a2 stryker"], rear: [[2320, 1150, "m109a7"], [2320, 450, "m109a7"]], farp: [2284, 1456], helis: "ah64e ah64e" } },
      { title: "Hold the Crossing", mode: "defend", time: 22, hold: 2, seed: 3303,
        brief: ["Battle 3 of 8 – defence. The brigade has crossed the river and holds the crossing. The US Army counter-attacks across the far bank.",
          "Hold at least two of Ravenford, the Crossing and Calder for 22 minutes, or beat the attack off. Three waves are expected from the east.",
          "Dig the infantry in at the objectives, keep the tanks back for counter-attacks and the PGL-625 over the FARP – the Apaches will come."],
        river: R(700, 60, 24, 260), hills: [[1300, 1150, 26, 200, 180], [1900, 450, 20, 220, 200]],
        forests: [[1250, 300, 110], [1150, 1350, 110], [1800, 1300, 110], [2200, 300, 100], [400, 300, 100], [400, 1300, 100]],
        marsh: [[650, 1450, 90, 60]],
        villages: [["Eastwick", 350, 800, 65, 7], ["Ravenford", 1050, 600, 80, 10], ["Calder", 1100, 1050, 75, 9], ["Dunstan", 1950, 800, 80, 9]],
        roads: [[[0, 800], "Eastwick", [700, 750], "Ravenford", [1500, 700], "Dunstan", [2400, 800]], [["Eastwick"], [700, 900], "Calder", [1500, 1000], "Dunstan", 6], [["Dunstan"], [2400, 1250], 6], [["Dunstan"], [2400, 400], 6]],
        objectives: ["Ravenford", ["Crossing", 720, 800, 100], "Calder"],
        own: { farp: [284, 480], zone: [60, 450, 420, 1150], add: ["ztz100", "ztz99a", "zbd04a", "zbd04a", "plainf", "plainf", "plainf", "csk"] },
        foe: { waves: [[30, "m1a2 m2a4 m2a4 usinf usinf usinf"], [330, "m1a2 m2a4 stryker usinf usinf"], [660, "m1e3 m1a2 m2a4 usinf usinf usinf"]],
          rear: [[2320, 600, "m109a7"], [2320, 1000, "m109a7"], [2200, 800, "mshorad"], [2150, 400, "himars"]], farp: [2252, 1368], helis: "ah64e ah64e" } },
      { title: "Valley Thrust", mode: "attack", time: 40, seed: 3404,
        brief: ["Battle 4 of 8 – attack. A long valley leads to the centre of the island. US blocking positions sit on both slopes.",
          "Take Northcliff, Wickham and Southmere within 40 minutes.",
          "The HIMARS will hunt your artillery – move it after every fire mission. The Z-20s can carry the infantry over the ridges."],
        river: null, hills: [[1300, 250, 45, 400, 160], [1300, 1350, 45, 400, 160], [2100, 800, 25, 200, 200]],
        forests: [[1100, 230, 120], [1500, 1380, 120], [700, 1300, 100], [700, 300, 100], [2200, 350, 100], [2200, 1250, 100]],
        marsh: [[1700, 800, 80, 50]],
        villages: [["Greyhaven", 450, 800, 70, 7], ["Northcliff", 1300, 500, 80, 10], ["Wickham", 1450, 850, 85, 11], ["Southmere", 1300, 1150, 80, 10], ["Port Rowan", 2150, 800, 70, 8]],
        roads: [[[0, 800], "Greyhaven", [1000, 820], "Wickham", [1900, 820], "Port Rowan", [2400, 800]], [["Wickham"], "Northcliff", [1300, 250], [1300, 0], 6], [["Wickham"], "Southmere", [1300, 1600], 6], [["Greyhaven"], [900, 1150], "Southmere", 6]],
        objectives: ["Northcliff", "Wickham", "Southmere"],
        own: { farp: [236, 736], zone: [50, 450, 400, 1200], add: ["ztz100", "zbd04a", "plainf", "plainf", "pcl181"] },
        foe: { def: [["Northcliff", "m2a4 usinf usinf"], ["Wickham", "stryker m2a4 usinf usinf"], ["Southmere", "m1a2 usinf usinf nasams"]],
          reserve: [2150, 700, "m1a2 m2a4"], rear: [[2300, 1150, "m109a7"], [2300, 400, "himars"], [1900, 800, "mshorad"]], farp: [2324, 1488], helis: "ah64e ah64e" } },
      { title: "Lightning Bridges", mode: "attack", time: 40, seed: 3505,
        brief: ["Battle 5 of 8 – attack. Two bridges cross the river at Kingsport and Ellery. Take them before the US engineers can blow them – or before the Abrams arrive.",
          "Take Kingsport, Ellery and Harrow Gap within 40 minutes.",
          "Drop the airborne infantry behind the river with the Y-20 and fly more troops over with the Z-20s while the tanks race for the bridges."],
        river: R(1200, 40, 30, 280), hills: [[1900, 800, 34, 220, 220], [500, 400, 15, 200, 200]],
        forests: [[700, 1300, 130], [600, 250, 100], [1500, 250, 110], [1550, 1400, 120], [2150, 400, 100], [2200, 1300, 110]],
        marsh: [[1250, 1450, 100, 70]],
        villages: [["Eastmere", 600, 800, 70, 7], ["Kingsport", 1330, 500, 85, 11], ["Ellery", 1330, 1100, 85, 11], ["Harrow Gap", 1900, 800, 80, 9]],
        roads: [[[0, 520], [800, 520], [1200, 500], "Kingsport", [1900, 500], [2400, 520]], [[0, 1100], [800, 1100], "Ellery", [2400, 1080]],
          [["Kingsport"], "Harrow Gap", ["Ellery"]], [[0, 800], "Eastmere", [1000, 650], [1100, 520], 6], [["Eastmere"], [1000, 950], [1100, 1100], 6]],
        objectives: ["Kingsport", "Ellery", "Harrow Gap"],
        own: { farp: [212, 728], zone: [50, 450, 400, 1150], add: ["ztz100", "ztz99a", "zbd04a", "plainf", "plainf", "pcl181"] },
        foe: { def: [["Kingsport", "m1a2 m2a4 usinf usinf"], ["Ellery", "stryker usinf usinf"], ["Harrow Gap", "m1e3 usinf usinf mshorad"]],
          reserve: [2200, 800, "m1a2 m2a4"], rear: [[2300, 600, "m109a7"], [2300, 1000, "m109a7"], [2300, 800, "himars"]], farp: [2236, 1504], helis: "ah64e ah64e" } },
      { title: "The Dam Road", mode: "defend", time: 25, hold: 2, seed: 3606,
        brief: ["Battle 6 of 8 – defence. The road from the dam is the only good route into the interior. The US Army throws its reserves against it to cut off the landing force.",
          "Hold at least two of Damford, Northgate and Southgate for 25 minutes, or beat the attack off. Three waves, the last one the strongest.",
          "Infantry in the town is hard to dislodge. Keep the Z-10s out of the reach of the NASAMS and the M-SHORAD."],
        river: R(1550, 25, 24, 300), hills: [[900, 480, 22, 200, 200], [900, 1150, 22, 200, 200]],
        forests: [[480, 300, 120], [480, 1300, 130], [1350, 330, 110], [1350, 1300, 110], [2050, 1100, 100], [2200, 300, 90]],
        marsh: [[1550, 250, 70, 120], [1550, 1350, 70, 120]],
        villages: [["Damford", 1100, 800, 140, 26], ["Northgate", 900, 420, 70, 8], ["Southgate", 900, 1200, 70, 8], ["Eastholm", 1950, 800, 75, 9]],
        roads: [[[0, 800], [600, 800], "Damford", [1550, 800], "Eastholm", [2400, 800]], [[0, 420], "Northgate", "Damford"], [[0, 1200], "Southgate", "Damford"],
          [["Eastholm"], [2100, 450], [2400, 350], 6], [["Eastholm"], [2100, 1150], [2400, 1250], 6], [[1000, 700], [1200, 700], 6], [[1000, 900], [1200, 900], 6]],
        objectives: [["Damford", 1100, 800, 140], "Northgate", "Southgate"],
        own: { farp: [308, 728], zone: [60, 500, 450, 1100], add: ["ztz100", "ztz99a", "zbd04a", "plainf", "plainf", "pgl625"] },
        foe: { waves: [[30, "m1a2 m1a2 m2a4 m2a4 usinf usinf usinf"], [360, "m1e3 m1a2 stryker m2a4 usinf usinf jltv"], [700, "m1e3 m1a2 m2a4 m2a4 usinf usinf usinf"]],
          rear: [[2320, 550, "m109a7"], [2320, 1050, "m109a7"], [2320, 800, "himars"], [2150, 650, "mshorad"], [2150, 1000, "nasams"]], farp: [2260, 1408], helis: "ah64e ah64e ah64e" } },
      { title: "Mountain Gate", mode: "attack", time: 45, seed: 3707,
        brief: ["Battle 7 of 8 – attack. The last ridge before the capital is held by the US brigade. Its line runs along the hills with a gate road through a narrow saddle.",
          "Take the Gate, Kestrel Hill and Northfold within 45 minutes.",
          "The hills give the US long sight. Blind them with the CH-4 and the artillery, and use the forests for the infantry."],
        river: R(800, 40, 20, 260), hills: [[1500, 400, 48, 200, 170], [1500, 1200, 48, 200, 170], [2000, 800, 30, 220, 200]],
        forests: [[1500, 250, 100], [1500, 1350, 100], [600, 300, 110], [600, 1300, 110], [2250, 400, 100], [2250, 1250, 100]],
        marsh: [[800, 1450, 90, 60]],
        villages: [["Westfold", 450, 800, 70, 7], ["Gate", 1500, 800, 80, 10], ["Northfold", 2000, 550, 80, 10], ["Southfold", 2000, 1100, 70, 8]],
        roads: [[[0, 800], "Westfold", [1100, 800], "Gate", [1800, 780], "Northfold", [2400, 500]], [["Gate"], "Southfold", [2400, 1150], 6], [[0, 1200], [900, 1200], [1500, 1400], "Southfold", 6]],
        objectives: ["Gate", ["Kestrel Hill", 1500, 400, 110], "Northfold"],
        own: { farp: [204, 680], zone: [50, 450, 400, 1200], add: ["ztz100", "ztz100", "zbd04a", "plainf", "plainf", "csk"] },
        foe: { def: [["Gate", "m2a4 usinf usinf"], ["Kestrel Hill", "usinf usinf nasams"], ["Northfold", "m1a2 usinf usinf mshorad"]],
          reserve: [2250, 800, "m1a2"], rear: [[2320, 300, "m109a7"], [2320, 1150, "m109a7"], [2320, 800, "himars"]], farp: [2316, 1520], helis: "ah64e ah64e ah64e" } },
      { title: "Decisive Battle", mode: "attack", time: 45, seed: 3808,
        brief: ["Battle 8 of 8 – attack. The US brigade has fallen back into the island's capital behind the river. Three bridges lead into it.",
          "Take the river village of Ashford and the three city districts – Capitol, Harbour Quarter and Hill Quarter – within 45 minutes.",
          "Street fighting favours infantry; send the infantry and the airborne first and keep the tanks in support. NASAMS covers the city."],
        river: R(1350, 30, 30, 260), hills: [[700, 800, 15, 250, 250]],
        forests: [[500, 250, 110], [500, 1350, 120], [1000, 220, 90], [1000, 1380, 100], [1650, 160, 90], [1650, 1460, 90]],
        marsh: [[1300, 1450, 80, 50]],
        villages: [["Ashford", 950, 800, 90, 12], ["Capital", 2000, 800, 260, 60]],
        roads: [[[0, 800], "Ashford", [1350, 800], [1780, 800], [2400, 800]], [[0, 450], [900, 450], [1350, 520], [2050, 600], [2400, 560]],
          [[0, 1150], [900, 1150], [1350, 1080], [2050, 1020], [2400, 1050]], [[1780, 800], [2050, 600]], [[1780, 800], [2050, 1020]],
          [[1750, 650], [2250, 650]], [[1750, 950], [2250, 950]], [[1900, 560], [1900, 1060]], [[2150, 560], [2150, 1060]]],
        objectives: ["Ashford", ["Capitol", 1800, 800, 110], ["Harbour Quarter", 2060, 600, 110], ["Hill Quarter", 2060, 1010, 110]],
        own: { farp: [204, 648], zone: [50, 450, 450, 1200], add: ["ztz100", "ztz100", "zbd04a", "zbd04a", "plainf", "plainf", "plainf", "pcl181", "csk"] },
        foe: { def: [["Ashford", "usinf usinf jltv"], ["Capitol", "m1a2 usinf usinf m2a4"], ["Harbour Quarter", "m1a2 usinf usinf mshorad"], ["Hill Quarter", "usinf usinf usinf"]],
          reserve: [2280, 800, "m1a2 m2a4"], rear: [[2350, 400, "m109a7"], [2350, 1200, "m109a7"], [2350, 800, "himars"], [2200, 800, "nasams"]], farp: [2332, 1440], helis: "ah64e ah64e ah64e" } },
    ],
  };

  /* ---------- the map of a battle ---------- */
  C.mapDesc = function (def) {
    const rnd = U.rng(def.seed * 7 + 1);
    const vil = {};
    for (const v of def.villages) vil[v[0]] = [v[1], v[2]];
    const pt = (p) => (typeof p === "string" ? vil[p] : Array.isArray(p) && typeof p[0] === "string" ? vil[p[0]] : p);
    const roads = def.roads.map((r) => {
      const w = typeof r[r.length - 1] === "number" ? r[r.length - 1] : 9;
      const list = r.filter((p) => typeof p !== "number").map(pt);
      // gentle curves: extra points with a little sideways jitter
      const pts = [list[0]];
      for (let i = 1; i < list.length; i++) {
        const [ax, ay] = list[i - 1], [bx, by] = list[i], d = Math.hypot(bx - ax, by - ay), n = Math.floor(d / 190);
        for (let k = 1; k <= n; k++) {
          const t = k / (n + 1), j = (rnd() - 0.5) * 36;
          pts.push([ax + (bx - ax) * t - ((by - ay) / d) * j, ay + (by - ay) * t + ((bx - ax) / d) * j]);
        }
        pts.push([bx, by]);
      }
      return { pts, w, track: w < 8 ? 1 : 0 };
    });
    const rv = def.river;
    return {
      w: W, h: H, seed: def.seed,
      river: rv ? { x: (y) => rv.x0 + rv.amp * Math.sin(y / rv.f + rv.ph) + rv.amp * 0.4 * Math.sin(y / (rv.f * 0.42) + 1), width: rv.w } : null,
      hills: def.hills.map(([x, y, a, sx, sy]) => ({ x, y, a, sx, sy })),
      forests: def.forests.map(([x, y, r]) => ({ x, y, r })),
      marsh: def.marsh.map(([x, y, rx, ry]) => ({ x, y, rx, ry })),
      roads,
      villages: def.villages.map(([name, x, y, r, n]) => ({ name, x, y, r, n })),
    };
  };

  /* ---------- campaign progress ---------- */
  C.state = function (army) {
    let st = AS.Store.get("campaign." + army, null);
    if (!st) {
      // a new campaign: the start force, with the experience of the tutorial veterans
      const vets = ((AS.Store.get("veterans", {}) || {})[army] || []).slice();
      const core = C.START[army].map((type) => {
        const i = vets.findIndex((v) => v.type === type);
        const xp = i >= 0 ? vets.splice(i, 1)[0].xp : 0;
        return { type, xp: Math.round(xp) };
      });
      st = { battle: 0, core, won: [] };
    }
    return st;
  };
  C.save = (army, st) => AS.Store.set("campaign." + army, st);
  C.reset = (army) => AS.Store.set("campaign." + army, null);

  /* ---------- a battle as a scenario for the simulation ---------- */
  C.scenario = function (army, idx) {
    const def = C.BATTLES[army][idx], st = C.state(army), enemy = AS.ARMIES[army].enemy;
    const desc = C.mapDesc(def);
    const map = AS.Map.build(desc);
    const vil = {};
    for (const v of def.villages) vil[v[0]] = v;
    const objectives = def.objectives.map((o) => {
      if (typeof o === "string") { const v = vil[o]; return { name: o, x: v[1], y: v[2], r: Math.max(80, v[3] + 5), owner: def.mode === "defend" ? army : enemy }; }
      return { name: o[0], x: o[1], y: o[2], r: o[3], owner: def.mode === "defend" ? army : enemy };
    });
    const rnd = U.rng(def.seed * 13 + 5);
    const taken = [], sites = [def.own.farp, def.foe.farp].filter(Boolean);
    // a free place for a unit near (x, y), not too close to the others
    const place = (type, x, y, r, minD = 20) => {
      const T = AS.TYPES[type];
      for (let tries = 0; tries < 240; tries++) {
        const a = rnd() * U.TAU, d = Math.sqrt(rnd()) * r, px = U.clamp(x + Math.cos(a) * d, 20, W - 20), py = U.clamp(y + Math.sin(a) * d, 20, H - 20);
        const k = AS.Map.idx(map, px, py);
        if (!T.air && AS.G.factor(map, T.mob, k, T.swim) <= 0) continue;
        if (T.air && !AS.Map.landable(map, px, py)) continue;
        if (T.heli && ![0, 1, 2, 3, 4, 5, 6, 7].every((q) => AS.Map.landable(map, px + Math.cos(q * U.TAU / 8) * 10, py + Math.sin(q * U.TAU / 8) * 10))) continue;
        if (sites.some((f) => Math.abs(px - f[0]) < AS.G.FARP_HALF[0] + 8 && Math.abs(py - f[1]) < AS.G.FARP_HALF[1] + 8)) continue; // the FARPs stay free
        if (taken.some((p) => Math.hypot(p[0] - px, p[1] - py) < (tries < 40 ? minD : minD / 2))) continue;
        taken.push([px, py]);
        return [px, py];
      }
      taken.push([x, y]);
      return [x, y];
    };
    const units = { [army]: [], [enemy]: [] };
    const add = (side, type, xy, ang, opt) => units[side].push([type, Math.round(xy[0]), Math.round(xy[1]), ang, opt || {}]);
    /* our side */
    const OWN = def.own, core = st.core.slice(), fresh = OWN.add.map((type) => ({ type, xp: 0 }));
    const all = core.concat(fresh);
    const [zx0, zy0, zx1, zy1] = OWN.zone, zcx = (zx0 + zx1) / 2, zcy = (zy0 + zy1) / 2;
    const farp = OWN.farp;
    add(army, "farp" + army, farp, 0, { deployed: true });
    const defObjs = def.mode === "defend" ? objectives : null;
    let rr = 0;
    for (const c of all) {
      const T = AS.TYPES[c.type], opt = { xp: c.xp };
      if (T.heli) { opt.landed = true; add(army, c.type, place(c.type, farp[0], farp[1], 140, 34), 0, opt); continue; }
      const ind = T.weapons.length && T.weapons.every((w) => w.ind);
      if (defObjs && !ind && !T.aa) {
        const o = defObjs[rr++ % defObjs.length];
        add(army, c.type, place(c.type, o.x - o.r * 0.2, o.y, o.r * 0.9), 0, opt);
      } else if (ind) add(army, c.type, place(c.type, zx0 + 40, zcy, 160), 0, opt);
      else if (T.aa) add(army, c.type, place(c.type, farp[0] + 90, farp[1], 80), 0, opt);
      else add(army, c.type, place(c.type, zx1 - 60, zcy, Math.min(zy1 - zy0, 520) / 2), 0, opt);
    }
    /* the enemy */
    const R = def.foe;
    const objByName = (n) => objectives.find((o) => o.name === n);
    if (R.def) for (const [name, list] of R.def) {
      const o = objByName(name);
      for (const type of list.split(" ")) {
        const T = AS.TYPES[type];
        add(enemy, type, place(type, o.x + (T.aa ? 60 : 0), o.y, T.men ? o.r * 0.7 : o.r * 0.95, T.men ? 14 : 24), 180);
      }
    }
    if (R.reserve) { const [x, y, list] = R.reserve; for (const type of list.split(" ")) add(enemy, type, place(type, x, y, 90), 180, { reserve: true }); }
    if (R.waves) R.waves.forEach(([t, list], wi) => {
      const y = [800, 450, 1150][wi % 3];
      for (const type of list.split(" ")) add(enemy, type, place(type, W - 170, y, 150, 26), 180, { assault: true, wave: t });
    });
    for (const [x, y, type] of R.rear || []) add(enemy, type, place(type, x, y, 50), 180);
    if (R.farp) {
      add(enemy, "farp" + enemy, R.farp, 180, { deployed: true });
      const helis = R.helis ? R.helis.split(" ") : Array(R.ka52 || 0).fill(FOE_HELI[enemy]);
      for (const ht of helis) add(enemy, ht, place(ht, R.farp[0] - 75, R.farp[1] - 30, 95, 34), 180, { landed: true });
      const aa = FOE_FARP_AA[enemy];
      add(enemy, aa, place(aa, R.farp[0] - 100, R.farp[1] + 20, 60), 180);
    }
    return {
      id: army.toLowerCase() + (idx + 1), campaign: army, battle: idx, title: def.title, mode: def.mode, hold: def.hold,
      map: desc, prebuilt: map, player: army, enemy, timeLimit: def.time * 60, briefing: def.brief, objectives, units,
      mapId: army.toLowerCase() + (idx + 1), camera: { x: def.mode === "defend" ? (zcx + objectives[0].x) / 2 : zcx + 200, y: zcy, z: 1.5 },
    };
  };

  // after a battle: the survivors carry over with their experience and a bonus for surviving
  C.finish = function (army, idx, win, survivors) {
    const st = C.state(army);
    if (!win) return st;
    st.core = survivors.map((s) => ({ type: s.type, xp: Math.round(s.xp + C.SURVIVE_XP) }));
    st.won[idx] = true;
    st.battle = Math.max(st.battle, idx + 1);
    C.save(army, st);
    return st;
  };
})(window.AS);
