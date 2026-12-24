// npcs.js — the living vale: villagers who wander Harbor Town, sheep on
// Windmill Farm, deer in Pinewood Forest, and birds crossing the sky.
(function () {
  'use strict';
  var OWG = (window.OWG = window.OWG || {});

  var VILLAGERS = [
    { name: 'Elder Mara', x: 950, y: 2500, home: [950, 2520], roam: 46, tunic: '#8e44ad', hair: '#e8e8e8', elder: true },
    { name: 'Finn the Fisher', x: 830, y: 2720, home: [840, 2700], roam: 150, tunic: '#2471a3', hair: '#5d4037' },
    { name: 'Berta Baker', x: 1060, y: 2460, home: [1050, 2470], roam: 130, tunic: '#c0392b', hair: '#f39c12' },
    { name: 'Tom the Smith', x: 780, y: 2520, home: [790, 2530], roam: 110, tunic: '#616a6b', hair: '#212121' },
    { name: 'Little Pip', x: 1010, y: 2640, home: [1000, 2630], roam: 190, tunic: '#27ae60', hair: '#6e2c00', kid: true },
    { name: 'Sage Wren', x: 720, y: 1130, home: [720, 1140], roam: 120, tunic: '#1e8449', hair: '#aed6f1' },
    { name: 'Farmer June', x: 2440, y: 1760, home: [2450, 1750], roam: 170, tunic: '#d4ac0d', hair: '#7e5109' },
    { name: 'Keeper Odell', x: 510, y: 3050, home: [520, 3040], roam: 80, tunic: '#922b21', hair: '#f5f5f5' }
  ];

  function createNpcs() {
    var rng = OWG.mulberry32(777);
    var villagers = VILLAGERS.map(function (v) {
      return {
        name: v.name, x: v.x, y: v.y, home: v.home, roam: v.roam,
        tunic: v.tunic, hair: v.hair, elder: !!v.elder, kid: !!v.kid,
        tx: v.x, ty: v.y, wait: rng() * 3, walkPhase: rng() * 6,
        facing: 1, moving: false, speed: v.kid ? 92 : 52
      };
    });
    var sheep = [];
    for (var i = 0; i < 9; i++) {
      sheep.push({
        x: 2380 + rng() * 420, y: 1880 + rng() * 260,
        tx: 0, ty: 0, wait: rng() * 4, graze: rng() * 6, facing: 1
      });
      sheep[i].tx = sheep[i].x; sheep[i].ty = sheep[i].y;
    }
    var deer = [];
    for (var d = 0; d < 7; d++) {
      deer.push({
        x: 420 + rng() * 900, y: 700 + rng() * 900,
        tx: 0, ty: 0, wait: rng() * 4, graze: rng() * 6, facing: 1
      });
      deer[d].tx = deer[d].x; deer[d].ty = deer[d].y;
    }
    var birds = [];
    for (var b = 0; b < 14; b++) {
      birds.push({
        x: rng() * OWG.WORLD_W, y: rng() * OWG.WORLD_H,
        angle: rng() * Math.PI * 2, speed: 95 + rng() * 60,
        flap: rng() * 6.28, turn: (rng() - 0.5) * 0.24
      });
    }
    return { villagers: villagers, sheep: sheep, deer: deer, birds: birds };
  }
  OWG.createNpcs = createNpcs;

  // Wander toward a target, pause, pick a new one near home.
  function wander(n, dt, homeX, homeY, roam, speed) {
    var d = OWG.dist(n.x, n.y, n.tx, n.ty);
    if (d < 8) {
      n.moving = false;
      n.wait -= dt;
      if (n.wait <= 0) {
        var a = Math.random() * Math.PI * 2;
        var r = Math.random() * roam;
        n.tx = homeX + Math.cos(a) * r;
        n.ty = homeY + Math.sin(a) * r;
        if (OWG.isWater(n.tx, n.ty)) { n.tx = homeX; n.ty = homeY; }
        n.wait = 1.5 + Math.random() * 3.5;
      }
      return;
    }
    n.moving = true;
    var vx = (n.tx - n.x) / d, vy = (n.ty - n.y) / d;
    n.x += vx * speed * dt;
    n.y += vy * speed * dt;
    if (vx !== 0) n.facing = vx > 0 ? 1 : -1;
    n.walkPhase = (n.walkPhase || 0) + dt * 8;
  }

  function updateNpcs(npcs, dt) {
    npcs.villagers.forEach(function (v) {
      wander(v, dt, v.home[0], v.home[1], v.roam, v.speed);
    });
    npcs.sheep.forEach(function (s) {
      s.graze += dt;
      wander(s, dt, 2590, 2010, 300, 26);
    });
    npcs.deer.forEach(function (d) {
      d.graze += dt;
      wander(d, dt, 870, 1150, 620, 44);
    });
    npcs.birds.forEach(function (b) {
      b.angle += b.turn * dt;
      if (Math.random() < dt * 0.08) b.turn = (Math.random() - 0.5) * 0.3;
      b.x += Math.cos(b.angle) * b.speed * dt;
      b.y += Math.sin(b.angle) * b.speed * dt;
      b.flap += dt * 9;
      // Wrap around the world edges.
      if (b.x < -80) b.x = OWG.WORLD_W + 80;
      if (b.x > OWG.WORLD_W + 80) b.x = -80;
      if (b.y < -80) b.y = OWG.WORLD_H + 80;
      if (b.y > OWG.WORLD_H + 80) b.y = -80;
    });
  }
  OWG.updateNpcs = updateNpcs;
})();
