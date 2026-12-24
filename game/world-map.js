// world-map.js — the land of Aurelia Vale: biomes, landmarks, roads and
// every tree, rock, house and collectible, placed by a seeded generator so
// the world is identical on every visit. No assets, no network: the whole
// map is described by the functions below.
(function () {
  'use strict';
  var OWG = (window.OWG = window.OWG || {});

  var WORLD_W = 4800;
  var WORLD_H = 3600;
  OWG.WORLD_W = WORLD_W;
  OWG.WORLD_H = WORLD_H;

  // ---- deterministic random helpers -------------------------------------
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  OWG.mulberry32 = mulberry32;

  // Stable 0..1 hash of a tile coordinate, for ground texture variation.
  function hash2(x, y) {
    var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return h - Math.floor(h);
  }
  OWG.hash2 = hash2;

  function dist(x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  }
  OWG.dist = dist;
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  OWG.clamp = clamp;

  // ---- landmarks ---------------------------------------------------------
  // The named places the quest route crosses. `icon` is drawn on the maps.
  var LANDMARKS = [
    { id: 'town',       name: 'Harbor Town',       x: 950,  y: 2580, icon: '⌂', color: '#ffd166' },
    { id: 'lighthouse', name: 'Gullwing Lighthouse', x: 430, y: 3120, icon: '▲', color: '#ff6b6b' },
    { id: 'pinewood',   name: 'Pinewood Camp',     x: 720,  y: 1120, icon: '♣', color: '#7bd88a' },
    { id: 'snowpeak',   name: 'Snowpeak Shrine',   x: 1950, y: 470,  icon: '✦', color: '#bfe9ff' },
    { id: 'farm',       name: 'Windmill Farm',     x: 2520, y: 1680, icon: '✿', color: '#ffe29a' },
    { id: 'lake',       name: 'Mirror Lake',       x: 2120, y: 2760, icon: '≈', color: '#6fd3ff' },
    { id: 'castle',     name: 'Castle Ruins',      x: 3450, y: 880,  icon: '♜', color: '#c9b8ff' },
    { id: 'oasis',      name: 'Sunspire Oasis',    x: 4080, y: 2380, icon: '☀', color: '#ffb35c' },
    { id: 'cave',       name: 'Crystal Cave',      x: 3180, y: 3120, icon: '◆', color: '#8ef2e2' }
  ];
  OWG.LANDMARKS = LANDMARKS;
  OWG.landmarkById = function (id) {
    for (var i = 0; i < LANDMARKS.length; i++) if (LANDMARKS[i].id === id) return LANDMARKS[i];
    return null;
  };

  // ---- roads -------------------------------------------------------------
  // Dirt roads joining the landmarks; the route a traveller (or a buggy)
  // follows across the vale. Each road is a polyline of waypoints.
  var ROADS = [
    // Harbor Town -> Gullwing Lighthouse (coast road)
    [[950, 2580], [760, 2820], [600, 2980], [460, 3090]],
    // Harbor Town -> Mirror Lake -> Crystal Cave -> Sunspire Oasis
    [[950, 2580], [1400, 2620], [1750, 2560], [2120, 2500], [2600, 2720], [3000, 3000], [3180, 3100], [3620, 2820], [3950, 2540], [4060, 2420]],
    // Harbor Town -> Windmill Farm -> Sunspire Oasis (the long east road)
    [[950, 2580], [1500, 2280], [2050, 1960], [2500, 1720], [3050, 1900], [3600, 2140], [4040, 2360]],
    // Harbor Town -> Pinewood Camp -> Snowpeak Shrine (mountain road)
    [[950, 2580], [820, 2050], [740, 1600], [730, 1160], [1050, 880], [1500, 640], [1920, 500]],
    // Windmill Farm -> Castle Ruins
    [[2520, 1680], [2950, 1300], [3400, 950]],
    // Snowpeak -> Castle Ruins (high pass)
    [[1950, 470], [2650, 560], [3420, 860]]
  ];
  OWG.ROADS = ROADS;

  function distToSegment(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    var len2 = dx * dx + dy * dy || 1;
    var t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
    return dist(px, py, ax + dx * t, ay + dy * t);
  }
  OWG.distToSegment = distToSegment;

  // Distance to the nearest road centreline (used for speed + placement).
  function roadDistance(x, y) {
    var best = 1e9;
    for (var r = 0; r < ROADS.length; r++) {
      var pts = ROADS[r];
      for (var i = 0; i < pts.length - 1; i++) {
        var d = distToSegment(x, y, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
        if (d < best) best = d;
      }
    }
    return best;
  }
  OWG.roadDistance = roadDistance;

  // ---- biomes ------------------------------------------------------------
  // One function decides what the ground is anywhere in the vale.
  function biomeAt(x, y) {
    // The sea wraps the south and west edges with a wavy coastline.
    var coastS = 3380 + Math.sin(x * 0.0016) * 90 + Math.sin(x * 0.004) * 30;
    var coastW = 210 + Math.sin(y * 0.0018) * 80;
    if (y > coastS || x < coastW) return 'sea';
    if (y > coastS - 70 || x < coastW + 60) return 'beach';
    // Mirror Lake, an ellipse in the south-centre.
    var lx = (x - 2120) / 540, ly = (y - 2780) / 300;
    var lakeD = lx * lx + ly * ly;
    if (lakeD < 0.82) return 'lake';
    if (lakeD < 1.05) return 'beach';
    // Sunspire Oasis pool.
    if (dist(x, y, 4080, 2380) < 120) return 'lake';
    if (dist(x, y, 4080, 2380) < 175) return 'beach';
    // Northern mountains, snow on the high ground.
    var mLine = 760 + Math.sin(x * 0.0012 + 2) * 140;
    if (y < mLine) return y < 400 + Math.sin(x * 0.002) * 60 ? 'snow' : 'mountain';
    // Eastern desert.
    var desertEdge = 3350 + Math.sin(y * 0.0014) * 160;
    if (x > desertEdge && y > 1450) return 'desert';
    if (x > desertEdge - 220 && y > 1450) return 'savanna';
    // Western pine forest.
    if (x < 1500 && y < 1950) return 'forest';
    if (x < 1750 && y < 1500) return 'forest';
    // Rocky hills around the castle.
    if (dist(x, y, 3450, 880) < 620) return 'hills';
    return 'plains';
  }
  OWG.biomeAt = biomeAt;

  var BIOME_COLORS = {
    sea: '#1d6fa8', lake: '#2b9fd8', beach: '#eed9a4', snow: '#eef6fb',
    mountain: '#8d99a6', desert: '#eec27f', savanna: '#d9c27a',
    forest: '#4e8f4a', hills: '#7fae5c', plains: '#79b657'
  };
  OWG.BIOME_COLORS = BIOME_COLORS;

  function isWater(x, y) {
    var b = biomeAt(x, y);
    return b === 'sea' || b === 'lake';
  }
  OWG.isWater = isWater;

  // ---- world generation --------------------------------------------------
  // Builds every placed object once at boot: trees by biome, houses in town,
  // rocks, cacti, crystals, coins, signposts and the collision list.
  function buildWorld() {
    var rng = mulberry32(20261224);
    var world = {
      trees: [], rocks: [], cacti: [], houses: [], solids: [],
      coins: [], crystals: [], flowers: [], reeds: [], signs: [],
      fields: [], tents: [], lamps: []
    };

    var CLEAR_RADIUS = { town: 310, lighthouse: 250, farm: 215, pinewood: 170 };
    function clearOfLandmarks(x, y, r) {
      for (var i = 0; i < LANDMARKS.length; i++) {
        var need = Math.max(r, CLEAR_RADIUS[LANDMARKS[i].id] || 0);
        if (dist(x, y, LANDMARKS[i].x, LANDMARKS[i].y) < need) return false;
      }
      return true;
    }
    function solid(x, y, r) { world.solids.push({ x: x, y: y, r: r }); }

    // Trees: dense pines in the forest, round oaks on the plains, palms at
    // the oasis, sparse snow pines in the mountains.
    var tries = 0;
    while (world.trees.length < 1500 && tries < 14000) {
      tries++;
      var x = 120 + rng() * (WORLD_W - 240);
      var y = 120 + rng() * (WORLD_H - 240);
      var b = biomeAt(x, y);
      var density = { forest: 0.95, plains: 0.34, hills: 0.4, savanna: 0.16, mountain: 0.3, snow: 0.22, beach: 0.05 }[b] || 0;
      if (rng() > density) continue;
      if (roadDistance(x, y) < 62) continue;
      if (!clearOfLandmarks(x, y, 130)) continue;
      var kind = b === 'forest' || b === 'mountain' || b === 'snow' ? 'pine'
        : b === 'beach' ? 'palm' : 'oak';
      var s = 0.8 + rng() * 0.55;
      world.trees.push({ x: x, y: y, kind: kind, s: s, seed: rng() * 10, snow: b === 'snow' });
      solid(x, y, 13 * s);
    }
    // Oasis palms ring the pool.
    for (var p = 0; p < 14; p++) {
      var pa = (p / 14) * Math.PI * 2 + rng() * 0.3;
      var px = 4080 + Math.cos(pa) * (185 + rng() * 60);
      var py = 2380 + Math.sin(pa) * (185 + rng() * 60);
      world.trees.push({ x: px, y: py, kind: 'palm', s: 1 + rng() * 0.3, seed: rng() * 10 });
      solid(px, py, 12);
    }

    // Rocks in the mountains, hills, desert and along the shore.
    tries = 0;
    while (world.rocks.length < 420 && tries < 6000) {
      tries++;
      var rx = 100 + rng() * (WORLD_W - 200);
      var ry = 100 + rng() * (WORLD_H - 200);
      var rb = biomeAt(rx, ry);
      var rd = { mountain: 0.8, snow: 0.5, hills: 0.55, desert: 0.35, beach: 0.3, forest: 0.18, plains: 0.08 }[rb] || 0;
      if (rng() > rd) continue;
      if (roadDistance(rx, ry) < 55) continue;
      if (!clearOfLandmarks(rx, ry, 105)) continue;
      var rs = 0.6 + rng() * 1.1;
      world.rocks.push({ x: rx, y: ry, s: rs, seed: rng() * 10 });
      if (rs > 0.85) solid(rx, ry, 16 * rs);
    }

    // Cacti in the desert.
    tries = 0;
    while (world.cacti.length < 130 && tries < 3000) {
      tries++;
      var cx = 3400 + rng() * 1300, cy = 1500 + rng() * 1800;
      if (biomeAt(cx, cy) !== 'desert') continue;
      if (roadDistance(cx, cy) < 55 || !clearOfLandmarks(cx, cy, 150)) continue;
      world.cacti.push({ x: cx, y: cy, s: 0.8 + rng() * 0.6, seed: rng() * 10 });
      solid(cx, cy, 13);
    }

    // Harbor Town houses around a plaza, plus the farm cottage.
    var houseSpots = [
      [800, 2400, '#e2574c'], [1080, 2380, '#f2a541'], [760, 2620, '#4c9be2'],
      [1140, 2620, '#7bc950'], [830, 2830, '#b565d8'], [1100, 2840, '#e88ca0'],
      [950, 2280, '#f2d541'], [660, 2480, '#5cc8b4'], [1240, 2480, '#e2574c'],
      [2380, 1560, '#f2a541'], [2660, 1820, '#e88ca0']
    ];
    houseSpots.forEach(function (h, i) {
      var w = 104 + (i % 3) * 14, d = 84;
      world.houses.push({ x: h[0], y: h[1], w: w, d: d, roof: h[2], seed: i * 1.7 });
      solid(h[0], h[1] + 10, Math.max(w, d) * 0.40);
    });
    // Pinewood Camp tents.
    [[660, 1060], [790, 1180], [640, 1210]].forEach(function (t) {
      world.tents.push({ x: t[0], y: t[1] });
      solid(t[0], t[1], 34);
    });
    // Town lamps (they glow after dark).
    [[880, 2520], [1020, 2520], [880, 2660], [1020, 2660], [950, 2440]].forEach(function (l) {
      world.lamps.push({ x: l[0], y: l[1] });
      solid(l[0], l[1], 7);
    });
    // Farm fields beside Windmill Farm.
    world.fields.push({ x: 2240, y: 1820, w: 300, h: 190, crop: '#e8c84a' });
    world.fields.push({ x: 2620, y: 1420, w: 280, h: 170, crop: '#8fce5a' });
    world.fields.push({ x: 2280, y: 1420, w: 220, h: 150, crop: '#d98a4a' });

    // Landmark structures are solid too.
    solid(430, 3120, 40);   // lighthouse
    solid(2520, 1680, 42);  // windmill
    solid(1950, 470, 46);   // shrine
    solid(3180, 3120, 70);  // cave mouth
    solid(3450, 880, 95);   // castle keep

    // Signposts where roads leave town and at each landmark.
    LANDMARKS.forEach(function (lm) {
      world.signs.push({ x: lm.x + 86, y: lm.y + 64, text: lm.name });
    });

    // Coins scattered along roads and around landmarks (the traveller's
    // reward for crossing the vale on foot or by buggy).
    for (var c = 0; c < 64; c++) {
      var road = ROADS[Math.floor(rng() * ROADS.length)];
      var seg = Math.floor(rng() * (road.length - 1));
      var t = rng();
      var cxx = road[seg][0] + (road[seg + 1][0] - road[seg][0]) * t + (rng() - 0.5) * 90;
      var cyy = road[seg][1] + (road[seg + 1][1] - road[seg][1]) * t + (rng() - 0.5) * 90;
      if (isWater(cxx, cyy)) continue;
      world.coins.push({ x: cxx, y: cyy, taken: false, seed: rng() * 6.28 });
    }

    // Sun crystals: the quest needs five; twelve exist, in pretty places.
    var crystalSpots = [
      [2120, 2440], [1620, 2780], [2620, 2620], [720, 980], [1500, 700],
      [3050, 1250], [3720, 2050], [4300, 2750], [3180, 2980], [560, 2920],
      [2520, 1980], [1180, 1900]
    ];
    crystalSpots.forEach(function (s, i) {
      world.crystals.push({ x: s[0], y: s[1], taken: false, seed: i * 1.3 });
    });

    // Flowers and lake reeds for ground detail.
    for (var f = 0; f < 700; f++) {
      var fx = 150 + rng() * (WORLD_W - 300), fy = 150 + rng() * (WORLD_H - 300);
      var fb = biomeAt(fx, fy);
      if (fb !== 'plains' && fb !== 'forest' && fb !== 'hills') continue;
      world.flowers.push({ x: fx, y: fy, hue: Math.floor(rng() * 4), seed: rng() * 6.28 });
    }
    for (var rd2 = 0; rd2 < 160; rd2++) {
      var ra = rng() * Math.PI * 2;
      var rxx = 2120 + Math.cos(ra) * 545, ryy = 2780 + Math.sin(ra) * 305;
      if (!isWater(rxx, ryy)) world.reeds.push({ x: rxx, y: ryy, seed: rng() * 6.28 });
    }

    // Sort paintables by y once; render filters by viewport each frame.
    world.trees.sort(function (a, b) { return a.y - b.y; });
    return world;
  }
  OWG.buildWorld = buildWorld;

  // Push a circle (the player or the buggy) out of every solid it overlaps
  // and keep it inside the world and out of deep water.
  function collide(world, body, radius) {
    body.x = clamp(body.x, 60, WORLD_W - 60);
    body.y = clamp(body.y, 60, WORLD_H - 60);
    for (var i = 0; i < world.solids.length; i++) {
      var s = world.solids[i];
      var dx = body.x - s.x, dy = body.y - s.y;
      var rr = radius + s.r;
      if (Math.abs(dx) > rr || Math.abs(dy) > rr) continue;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d > 0.001 && d < rr) {
        body.x = s.x + (dx / d) * rr;
        body.y = s.y + (dy / d) * rr;
      }
    }
  }
  OWG.collide = collide;

  // Ground speed factor: roads are fast, sand and snow are slow.
  function groundSpeedFactor(x, y) {
    if (roadDistance(x, y) < 30) return 1.18;
    var b = biomeAt(x, y);
    if (b === 'desert' || b === 'snow') return 0.72;
    if (b === 'beach' || b === 'mountain') return 0.85;
    return 1;
  }
  OWG.groundSpeedFactor = groundSpeedFactor;
})();
