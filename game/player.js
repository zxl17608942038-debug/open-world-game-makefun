// player.js — the traveller: walking, sprinting with stamina, swimming
// shallows at the shore, and picking up coins and sun crystals.
(function () {
  'use strict';
  var OWG = (window.OWG = window.OWG || {});

  function createPlayer(x, y) {
    return {
      x: x, y: y,
      vx: 0, vy: 0,
      facing: 1,          // 1 right, -1 left (sprite flip)
      angle: Math.PI / 2, // heading for the compass / marker arrow
      walkPhase: 0,       // leg-swing animation clock
      moving: false,
      sprinting: false,
      health: 100,
      stamina: 100,
      radius: 15
    };
  }
  OWG.createPlayer = createPlayer;

  // input: {x, y} desired direction in -1..1, sprint: boolean.
  function updatePlayer(player, world, input, dt) {
    var len = Math.sqrt(input.x * input.x + input.y * input.y);
    player.moving = len > 0.01;
    var wantSprint = input.sprint && player.moving && player.stamina > 1;
    player.sprinting = wantSprint;
    if (wantSprint) player.stamina = Math.max(0, player.stamina - 26 * dt);
    else player.stamina = Math.min(100, player.stamina + 17 * dt);

    var ground = OWG.groundSpeedFactor(player.x, player.y);
    var speed = (wantSprint ? 372 : 238) * ground;
    var tx = 0, ty = 0;
    if (player.moving) {
      tx = (input.x / len) * speed;
      ty = (input.y / len) * speed;
      player.angle = Math.atan2(input.y, input.x);
      if (input.x !== 0) player.facing = input.x > 0 ? 1 : -1;
      player.walkPhase += dt * (wantSprint ? 13 : 9.5);
    }
    // Smooth acceleration so starting and stopping feel like feet, not ice.
    var blend = Math.min(1, dt * 10);
    player.vx += (tx - player.vx) * blend;
    player.vy += (ty - player.vy) * blend;

    var nx = player.x + player.vx * dt;
    var ny = player.y + player.vy * dt;
    // Deep water is a wall; the beach shallows are fine to wade.
    if (!OWG.isWater(nx, player.y)) player.x = nx; else player.vx = 0;
    if (!OWG.isWater(player.x, ny)) player.y = ny; else player.vy = 0;
    OWG.collide(world, player, player.radius);
  }
  OWG.updatePlayer = updatePlayer;

  // Walk-over pickups. Returns a list of events for sound + floating text.
  function collectPickups(player, world) {
    var events = [];
    world.coins.forEach(function (c) {
      if (!c.taken && OWG.dist(player.x, player.y, c.x, c.y) < 34) {
        c.taken = true;
        events.push({ kind: 'coin', x: c.x, y: c.y, text: '+5 coins' });
      }
    });
    world.crystals.forEach(function (c) {
      if (!c.taken && OWG.dist(player.x, player.y, c.x, c.y) < 40) {
        c.taken = true;
        events.push({ kind: 'crystal', x: c.x, y: c.y, text: 'Sun crystal!' });
      }
    });
    return events;
  }
  OWG.collectPickups = collectPickups;
})();
