// shots.js — deterministic screenshot poses. Opening the game with
// ?shot=cover|map|vehicle|quest freezes a composed scene (fixed clock,
// fixed positions, no rain) so screenshots always show the same frame:
// the town with the buggy, the full route map, driving the east road,
// and delivering the letter at the lighthouse at dusk.
(function () {
  'use strict';
  var OWG = (window.OWG = window.OWG || {});

  function place(game, x, y) {
    game.player.x = x; game.player.y = y;
    game.camera.x = OWG.clamp(x - game.viewW / 2, 0, OWG.WORLD_W - game.viewW);
    game.camera.y = OWG.clamp(y - game.viewH / 2, 0, OWG.WORLD_H - game.viewH);
  }

  var POSES = {
    // Cover: the traveller and the buggy in Harbor Town, elder and the
    // golden quest marker in frame, minimap and quest panel up.
    cover: function (game) {
      game.clock = 10.2;
      game.time = 12.4;
      game.coins = 35;
      game.vehicle.x = 1030; game.vehicle.y = 2728; game.vehicle.angle = -0.35;
      game.player.facing = 1;
      game.player.angle = -0.6;
      game.player.walkPhase = 2.1;
      game.player.moving = true;
      game.prompt = 'E — drive the buggy';
      place(game, 955, 2700);
      game.camera.x = 965 - game.viewW / 2;
      game.camera.y = 2595 - game.viewH / 2;
    },
    // Full map: mid-journey at Windmill Farm with the route drawn east
    // to Sunspire Oasis and every landmark labelled.
    map: function (game) {
      game.clock = 11.0;
      game.time = 30.0;
      game.coins = 215;
      game.crystals = 5;
      game.quests.index = 4;
      game.mapOpen = true;
      game.vehicle.x = 2560; game.vehicle.y = 1760; game.vehicle.angle = 0.3;
      place(game, 2520, 1760);
    },
    // Driving: flat-out in the buggy on the east road toward the oasis,
    // dust trailing, speedometer up, quest arrow pointing the way.
    vehicle: function (game) {
      game.clock = 16.7;
      game.time = 44.2;
      game.coins = 160;
      game.crystals = 5;
      game.quests.index = 4;
      game.driving = true;
      game.vehicle.x = 3580; game.vehicle.y = 2110;
      game.vehicle.angle = 0.46;
      game.vehicle.speed = 528;
      game.vehicle.wheelSpin = 7.3;
      var rng = OWG.mulberry32(99);
      for (var i = 0; i < 26; i++) {
        var back = game.vehicle.angle + Math.PI;
        var d = 34 + i * 13;
        game.vehicle.dust.push({
          x: game.vehicle.x + Math.cos(back) * d + (rng() - 0.5) * 30,
          y: game.vehicle.y + Math.sin(back) * d + (rng() - 0.5) * 26,
          r: 9 + i * 1.9, t: i * 0.03, life: 1.4
        });
      }
      place(game, game.vehicle.x, game.vehicle.y);
      game.camera.x += Math.cos(game.vehicle.angle) * 90;
      game.camera.y += Math.sin(game.vehicle.angle) * 60;
    },
    // Quest: the letter delivered at Gullwing Lighthouse at dusk, beam
    // sweeping, completion banner up, keeper beside the tower.
    quest: function (game) {
      game.clock = 18.35;
      game.time = 4.73; // lighthouse beam sweeping over the sea
      game.coins = 95;
      game.quests.index = 2;
      game.quests.banner = {
        title: 'Quest complete!',
        text: OWG.QUESTS[1].doneText,
        reward: OWG.QUESTS[1].reward,
        t: 0.9
      };
      game.vehicle.x = 596; game.vehicle.y = 2972; game.vehicle.angle = 2.5;
      game.player.facing = -1;
      game.player.angle = Math.PI;
      game.player.walkPhase = 0.6;
      place(game, 548, 3036);
      game.camera.x = 150;
      game.camera.y = 2680;
    }
  };

  // Returns true when a shot pose was applied (the game then renders one
  // frozen frame instead of running the live loop).
  function applyShot(game) {
    var match = /[?&]shot=([a-z]+)/.exec(window.location.search);
    if (!match || !POSES[match[1]]) return false;
    game.state = 'play';
    game.raining = false;
    POSES[match[1]](game);
    game.questTarget = OWG.questTarget(game.quests, game.world, game.player.x, game.player.y);
    return true;
  }
  OWG.applyShot = applyShot;
})();
