// main.js — Aurelia Vale's engine room: game state, keyboard / mouse /
// touch input, the camera, the day clock and weather, and the frame loop
// that ties world, player, vehicle, quests, NPCs, render and HUD together.
(function () {
  'use strict';
  var OWG = window.OWG;
  var VIEW_W = 1280;
  var VIEW_H = 720;
  var DAY_SECONDS = 300; // one full day-night cycle

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');

  var game = {
    viewW: VIEW_W,
    viewH: VIEW_H,
    state: 'title', // title | play
    paused: false,
    mapOpen: false,
    world: OWG.buildWorld(),
    player: OWG.createPlayer(960, 2720),
    vehicle: OWG.createVehicle(1035, 2700),
    npcs: OWG.createNpcs(),
    quests: OWG.createQuestState(),
    driving: false,
    camera: { x: 0, y: 0 },
    clock: 9.6,          // in-game hour, 0..24
    time: 0,             // seconds since boot (animation clock)
    elapsed: 0,          // seconds of play, for the victory screen
    dt: 0,
    coins: 0,
    crystals: 0,
    waypoint: null,
    questTarget: null,
    prompt: null,
    floaters: [],
    raining: false,
    weatherTimer: 70,
    birdTimer: 4,
    victoryShown: false,
    frozen: false
  };
  game.vehicle.angle = 0.12;
  game.camera.x = game.player.x - VIEW_W / 2;
  game.camera.y = game.player.y - VIEW_H / 2;
  window.__aureliaVale = game; // handy for debugging in the console

  // ---- input ---------------------------------------------------------------
  var keys = {};
  var touchMove = { x: 0, y: 0, active: false };

  function heroPos() { return game.driving ? game.vehicle : game.player; }

  function startGame() {
    OWG.initAudio();
    if (game.state === 'title') {
      game.state = 'play';
      OWG.sfxNewQuest();
    }
  }

  function toggleVehicle() {
    if (game.driving) {
      game.driving = false;
      var side = game.vehicle.angle + Math.PI / 2;
      game.player.x = game.vehicle.x + Math.cos(side) * 52;
      game.player.y = game.vehicle.y + Math.sin(side) * 52;
      if (OWG.isWater(game.player.x, game.player.y)) {
        game.player.x = game.vehicle.x - Math.cos(side) * 52;
        game.player.y = game.vehicle.y - Math.sin(side) * 52;
      }
      game.vehicle.speed = 0;
      OWG.setEngine(false, 0);
      OWG.sfxExitVehicle();
    } else if (OWG.dist(game.player.x, game.player.y, game.vehicle.x, game.vehicle.y) < 86) {
      game.driving = true;
      OWG.sfxEnterVehicle();
    }
  }

  window.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) e.preventDefault();
    if (k === 'tab') e.preventDefault();
    keys[k] = true;
    OWG.initAudio();
    if (game.state === 'title' && (k === 'enter' || k === ' ')) startGame();
    else if (game.victoryShown && k === 'enter') game.victoryShown = false;
    else if (k === 'e' && game.state === 'play' && !game.mapOpen) toggleVehicle();
    else if ((k === 'tab' || k === 'n') && game.state === 'play') game.mapOpen = !game.mapOpen;
    else if (k === 'escape') { game.mapOpen = false; game.paused = false; }
    else if (k === 'p' && game.state === 'play') game.paused = !game.paused;
    else if (k === 'm') OWG.toggleMute();
  });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });

  function canvasPoint(e) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (VIEW_W / rect.width),
      y: (e.clientY - rect.top) * (VIEW_H / rect.height)
    };
  }

  canvas.addEventListener('pointerdown', function (e) {
    OWG.initAudio();
    var p = canvasPoint(e);
    if (game.state === 'title') { startGame(); return; }
    if (game.victoryShown) { game.victoryShown = false; return; }
    if (game.mapOpen) {
      // Click on the full map sets a waypoint there.
      var mw = 1020, mh = 612, mx = VIEW_W / 2 - mw / 2, my = 54;
      if (p.x > mx && p.x < mx + mw && p.y > my && p.y < my + mh) {
        game.waypoint = {
          x: (p.x - mx) / mw * OWG.WORLD_W,
          y: (p.y - my) / mh * OWG.WORLD_H
        };
        OWG.sfxNewQuest();
      }
      return;
    }
    // Click on the minimap sets a waypoint; click in the world does too.
    var mmw = 248, mmh = 186, mmx = VIEW_W - mmw - 16, mmy = 14;
    if (p.x > mmx && p.x < mmx + mmw && p.y > mmy && p.y < mmy + mmh) {
      game.waypoint = {
        x: (p.x - mmx) / mmw * OWG.WORLD_W,
        y: (p.y - mmy) / mmh * OWG.WORLD_H
      };
    } else {
      game.waypoint = { x: p.x + game.camera.x, y: p.y + game.camera.y };
    }
    OWG.sfxNewQuest();
  });

  // Touch: drag on the left half to walk/drive, ACT button to interact.
  var joyBase = null;
  canvas.addEventListener('touchstart', function (e) {
    OWG.initAudio();
    if (game.state === 'title') { startGame(); return; }
    var t = e.changedTouches[0];
    var p = canvasPoint(t);
    if (p.x < VIEW_W * 0.55) {
      joyBase = p;
      touchMove.active = true;
    }
  }, { passive: true });
  canvas.addEventListener('touchmove', function (e) {
    if (!joyBase) return;
    var p = canvasPoint(e.changedTouches[0]);
    var dx = (p.x - joyBase.x) / 60, dy = (p.y - joyBase.y) / 60;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len > 1) { dx /= len; dy /= len; }
    touchMove.x = dx; touchMove.y = dy;
  }, { passive: true });
  function endTouch() { joyBase = null; touchMove.active = false; touchMove.x = 0; touchMove.y = 0; }
  canvas.addEventListener('touchend', endTouch);
  canvas.addEventListener('touchcancel', endTouch);
  var actBtn = document.getElementById('btn-act');
  if (actBtn) {
    actBtn.addEventListener('touchstart', function (e) {
      e.preventDefault();
      OWG.initAudio();
      if (game.state === 'title') startGame();
      else toggleVehicle();
    }, { passive: false });
  }
  var mapBtn = document.getElementById('btn-map');
  if (mapBtn) {
    mapBtn.addEventListener('touchstart', function (e) {
      e.preventDefault();
      if (game.state === 'play') game.mapOpen = !game.mapOpen;
    }, { passive: false });
  }

  function readMoveInput() {
    var x = 0, y = 0;
    if (keys['a'] || keys['arrowleft']) x -= 1;
    if (keys['d'] || keys['arrowright']) x += 1;
    if (keys['w'] || keys['arrowup']) y -= 1;
    if (keys['s'] || keys['arrowdown']) y += 1;
    if (touchMove.active && (touchMove.x || touchMove.y)) {
      x = touchMove.x; y = touchMove.y;
    }
    return { x: x, y: y, sprint: !!(keys['shift']) };
  }

  // ---- simulation ------------------------------------------------------------
  function update(dt) {
    game.dt = dt;
    game.time += dt;
    game.clock = (game.clock + dt * 24 / DAY_SECONDS) % 24;

    // Weather: a rain shower now and then, then clear skies again.
    game.weatherTimer -= dt;
    if (game.weatherTimer <= 0) {
      game.raining = !game.raining;
      game.weatherTimer = game.raining ? 26 : 80 + Math.random() * 70;
      OWG.setRain(game.raining);
    }
    // Daytime birdsong.
    game.birdTimer -= dt;
    if (game.birdTimer <= 0) {
      game.birdTimer = 3 + Math.random() * 6;
      if (OWG.darkness(game.clock) < 0.3 && !game.raining) OWG.sfxBird();
    }

    OWG.updateNpcs(game.npcs, dt);
    if (game.state !== 'play') return; // title screen: the world idles behind it
    game.elapsed += dt;

    if (game.driving) {
      var throttle = 0, steer = 0;
      if (keys['w'] || keys['arrowup']) throttle += 1;
      if (keys['s'] || keys['arrowdown']) throttle -= 1;
      if (keys['a'] || keys['arrowleft']) steer -= 1;
      if (keys['d'] || keys['arrowright']) steer += 1;
      if (touchMove.active) {
        throttle = -touchMove.y;
        steer = touchMove.x;
      }
      OWG.updateVehicle(game.vehicle, game.world, { throttle: throttle, steer: steer }, dt, function () {
        OWG.sfxBump();
        game.player.health = Math.max(35, game.player.health - 2);
      });
      game.player.x = game.vehicle.x;
      game.player.y = game.vehicle.y;
      OWG.setEngine(true, Math.abs(game.vehicle.speed) / OWG.VEHICLE_MAX_SPEED);
    } else {
      OWG.updatePlayer(game.player, game.world, readMoveInput(), dt);
    }
    // Health slowly returns; the vale is a kind place.
    game.player.health = Math.min(100, game.player.health + dt * 1.6);

    // Pickups work on foot and from the buggy alike.
    var events = OWG.collectPickups(heroPos(), game.world);
    events.forEach(function (ev) {
      if (ev.kind === 'coin') { game.coins += 5; OWG.sfxCoin(); }
      if (ev.kind === 'crystal') { game.crystals += 1; OWG.sfxCrystal(); }
      game.floaters.push({ x: ev.x, y: ev.y - 26, text: ev.text, t: 0, color: '#ffd166' });
    });
    for (var i = game.floaters.length - 1; i >= 0; i--) {
      game.floaters[i].t += dt;
      if (game.floaters[i].t > 1.5) game.floaters.splice(i, 1);
    }

    // Quest progression.
    var hero = heroPos();
    game.questTarget = OWG.questTarget(game.quests, game.world, hero.x, hero.y);
    var questEvent = OWG.updateQuests(game.quests, game);
    if (questEvent) {
      if (questEvent.finished) {
        game.victoryShown = true;
        OWG.sfxWin();
      } else {
        OWG.sfxQuestDone();
        setTimeout(function () { OWG.sfxNewQuest(); }, 650);
      }
      game.questTarget = OWG.questTarget(game.quests, game.world, hero.x, hero.y);
    }

    // Interaction prompt.
    if (game.driving) game.prompt = 'E — get out of the buggy';
    else if (OWG.dist(game.player.x, game.player.y, game.vehicle.x, game.vehicle.y) < 86) {
      game.prompt = 'E — drive the buggy';
    } else game.prompt = null;

    // Waypoint reached?
    if (game.waypoint && OWG.dist(hero.x, hero.y, game.waypoint.x, game.waypoint.y) < 46) {
      game.waypoint = null;
    }

    // Camera follows the hero, looking a little ahead while driving.
    var lookX = game.driving ? Math.cos(game.vehicle.angle) * 110 : 0;
    var lookY = game.driving ? Math.sin(game.vehicle.angle) * 80 : 0;
    var tx = OWG.clamp(hero.x + lookX - VIEW_W / 2, 0, OWG.WORLD_W - VIEW_W);
    var ty = OWG.clamp(hero.y + lookY - VIEW_H / 2, 0, OWG.WORLD_H - VIEW_H);
    var blend = Math.min(1, dt * 4.2);
    game.camera.x += (tx - game.camera.x) * blend;
    game.camera.y += (ty - game.camera.y) * blend;
  }

  function render() {
    OWG.renderWorld(ctx, game);
    if (game.state === 'title') {
      OWG.drawTitle(ctx, game);
    } else {
      OWG.drawHud(ctx, game);
      if (game.mapOpen) OWG.drawFullMap(ctx, game);
      if (game.victoryShown) OWG.drawVictory(ctx, game);
      if (game.paused) {
        ctx.fillStyle = 'rgba(10,22,36,.55)';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        ctx.font = '900 54px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd166';
        ctx.fillText('Paused', VIEW_W / 2, VIEW_H / 2 - 10);
        ctx.font = '700 21px system-ui, sans-serif';
        ctx.fillStyle = '#fff7e0';
        ctx.fillText('Press P to keep exploring', VIEW_W / 2, VIEW_H / 2 + 36);
      }
    }
  }

  // Screenshot poses render one frozen, composed frame.
  game.frozen = OWG.applyShot(game);
  if (game.frozen) {
    render();
    window.__gameReady = true;
  } else {
    var last = performance.now();
    function frame(now) {
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!game.paused && !game.mapOpen) update(dt);
      else { game.dt = dt; game.time += dt; }
      render();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    window.__gameReady = true;
  }
})();
