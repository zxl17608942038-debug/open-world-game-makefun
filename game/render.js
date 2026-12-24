// render.js — painting Aurelia Vale on a 2D canvas: tiled biomes, dirt
// roads, the town, lighthouse, windmill, castle and cave, forests and
// desert, the traveller, villagers, animals, the buggy, the golden quest
// marker, and the light of the passing day. Everything is drawn in code.
(function () {
  'use strict';
  var OWG = (window.OWG = window.OWG || {});
  var TILE = 40;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  OWG.roundRect = roundRect;

  // How dark it is (0 = noon, 1 = midnight) from the in-game clock.
  function darkness(clock) {
    var sun = Math.sin(((clock - 6) / 12) * Math.PI); // 1 at noon, -1 at midnight
    return OWG.clamp(0.62 - sun * 0.72, 0, 1);
  }
  OWG.darkness = darkness;

  // ---- ground -------------------------------------------------------------
  function drawGround(ctx, game, cam) {
    var x0 = Math.floor(cam.x / TILE) * TILE;
    var y0 = Math.floor(cam.y / TILE) * TILE;
    for (var ty = y0; ty < cam.y + game.viewH + TILE; ty += TILE) {
      for (var tx = x0; tx < cam.x + game.viewW + TILE; tx += TILE) {
        var cx = tx + TILE / 2, cy = ty + TILE / 2;
        var biome = OWG.biomeAt(cx, cy);
        var h = OWG.hash2(tx / TILE, ty / TILE);
        ctx.fillStyle = shade(OWG.BIOME_COLORS[biome], (h - 0.5) * 0.13);
        ctx.fillRect(tx - cam.x, ty - cam.y, TILE + 1, TILE + 1);
        drawTileDetail(ctx, biome, tx - cam.x, ty - cam.y, h, game.time);
      }
    }
    // Farm fields with crop rows.
    game.world.fields.forEach(function (f) {
      if (!inView(cam, game, f.x, f.y, f.w)) return;
      var sx = f.x - cam.x, sy = f.y - cam.y;
      ctx.fillStyle = '#8a6b42';
      ctx.fillRect(sx, sy, f.w, f.h);
      ctx.fillStyle = f.crop;
      for (var r = 8; r < f.h - 6; r += 17) {
        for (var c = 8; c < f.w - 6; c += 15) {
          var j = OWG.hash2(f.x + c, f.y + r) * 5;
          ctx.beginPath();
          ctx.arc(sx + c + j, sy + r, 4.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.strokeStyle = 'rgba(90,64,32,.8)';
      ctx.lineWidth = 4;
      ctx.strokeRect(sx, sy, f.w, f.h);
    });
    // Harbor Town plaza.
    var plaza = { x: 950, y: 2580 };
    if (inView(cam, game, plaza.x, plaza.y, 260)) {
      ctx.fillStyle = '#cdbb96';
      ctx.beginPath(); ctx.arc(plaza.x - cam.x, plaza.y - cam.y, 128, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b39d72'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(plaza.x - cam.x, plaza.y - cam.y, 128, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(plaza.x - cam.x, plaza.y - cam.y, 74, 0, Math.PI * 2); ctx.stroke();
      // Fountain.
      ctx.fillStyle = '#9db8c4';
      ctx.beginPath(); ctx.arc(plaza.x - cam.x, plaza.y - cam.y, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3fa7d6';
      ctx.beginPath(); ctx.arc(plaza.x - cam.x, plaza.y - cam.y, 27, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      for (var i = 0; i < 7; i++) {
        var a = game.time * 1.6 + i * 0.9;
        ctx.beginPath();
        ctx.arc(plaza.x - cam.x + Math.cos(a) * 13, plaza.y - cam.y + Math.sin(a) * 10 - 4, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawTileDetail(ctx, biome, sx, sy, h, time) {
    if (biome === 'sea' || biome === 'lake') {
      // Animated wave glints.
      ctx.strokeStyle = 'rgba(255,255,255,.35)';
      ctx.lineWidth = 2;
      var wy = sy + 12 + h * 36 + Math.sin(time * 1.7 + h * 20) * 3;
      ctx.beginPath();
      ctx.moveTo(sx + 8 + h * 14, wy);
      ctx.quadraticCurveTo(sx + 26 + h * 10, wy - 5, sx + 44, wy);
      ctx.stroke();
    } else if (biome === 'plains' || biome === 'forest' || biome === 'hills') {
      ctx.strokeStyle = 'rgba(38,92,36,.5)';
      ctx.lineWidth = 2;
      for (var i = 0; i < 3; i++) {
        var gx = sx + 10 + OWG.hash2(sx + i * 7, sy) * 42;
        var gy = sy + 14 + OWG.hash2(sx, sy + i * 11) * 38;
        ctx.beginPath();
        ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 8);
        ctx.moveTo(gx + 4, gy); ctx.lineTo(gx + 6, gy - 9);
        ctx.stroke();
      }
    } else if (biome === 'desert' || biome === 'savanna' || biome === 'beach') {
      ctx.strokeStyle = 'rgba(180,140,70,.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx + 6, sy + 18 + h * 24);
      ctx.quadraticCurveTo(sx + 30, sy + 10 + h * 24, sx + 54, sy + 18 + h * 24);
      ctx.stroke();
    } else if (biome === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      ctx.beginPath();
      ctx.arc(sx + 12 + h * 36, sy + 14 + h * 30, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (biome === 'mountain') {
      ctx.strokeStyle = 'rgba(70,80,92,.55)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(sx + 8 + h * 10, sy + 44);
      ctx.lineTo(sx + 28, sy + 16 + h * 8);
      ctx.lineTo(sx + 50, sy + 44);
      ctx.stroke();
    }
  }

  // Lighten/darken a #rrggbb colour by a -1..1 amount.
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (amt >= 0) { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
    else { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  OWG.shade = shade;

  function inView(cam, game, x, y, pad) {
    return x > cam.x - pad && x < cam.x + game.viewW + pad &&
           y > cam.y - pad && y < cam.y + game.viewH + pad;
  }

  // ---- roads ---------------------------------------------------------------
  function drawRoads(ctx, game, cam) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    OWG.ROADS.forEach(function (road) {
      // Soft edge, then the worn dirt surface, then wheel ruts.
      [['rgba(146,110,64,.55)', 56], ['#c9a468', 46], ['rgba(255,236,190,.35)', 30]].forEach(function (pass) {
        ctx.strokeStyle = pass[0];
        ctx.lineWidth = pass[1];
        ctx.beginPath();
        road.forEach(function (p, i) {
          if (i === 0) ctx.moveTo(p[0] - cam.x, p[1] - cam.y);
          else ctx.lineTo(p[0] - cam.x, p[1] - cam.y);
        });
        ctx.stroke();
      });
      // Stepping-stone dashes down the middle.
      ctx.fillStyle = 'rgba(150,118,74,.8)';
      for (var i = 0; i < road.length - 1; i++) {
        var ax = road[i][0], ay = road[i][1], bx = road[i + 1][0], by = road[i + 1][1];
        var len = OWG.dist(ax, ay, bx, by);
        for (var d = 26; d < len; d += 64) {
          var t = d / len;
          var sx = ax + (bx - ax) * t - cam.x, sy = ay + (by - ay) * t - cam.y;
          if (sx < -30 || sy < -30 || sx > game.viewW + 30 || sy > game.viewH + 30) continue;
          ctx.beginPath();
          ctx.ellipse(sx, sy, 9, 6, Math.atan2(by - ay, bx - ax), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });
  }

  // ---- people ---------------------------------------------------------------
  function drawPerson(ctx, x, y, o) {
    var s = o.scale || 1;
    var bob = o.moving ? Math.abs(Math.sin(o.walkPhase)) * 3.2 : Math.sin(o.walkPhase * 0.4) * 0.8;
    var swing = o.moving ? Math.sin(o.walkPhase) * 9 : 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(o.facing * s, s);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath(); ctx.ellipse(0, 3, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
    // Legs + boots.
    ctx.fillStyle = o.pants || '#4a3b5c';
    roundRect(ctx, -9 + swing * 0.7, -16 - bob * 0.4, 8, 17, 3); ctx.fill();
    roundRect(ctx, 2 - swing * 0.7, -16 - bob * 0.4, 8, 17, 3); ctx.fill();
    ctx.fillStyle = '#5d4037';
    roundRect(ctx, -10 + swing * 0.7, -3, 10, 5, 2); ctx.fill();
    roundRect(ctx, 1 - swing * 0.7, -3, 10, 5, 2); ctx.fill();
    // Tunic body.
    ctx.fillStyle = o.tunic;
    roundRect(ctx, -13, -42 - bob, 26, 30, 9); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.16)';
    roundRect(ctx, -13, -20 - bob, 26, 7, 3); ctx.fill(); // belt shade
    ctx.fillStyle = '#f7c948';
    ctx.fillRect(-3, -20 - bob, 7, 6); // buckle
    // Arms swinging opposite the legs.
    ctx.strokeStyle = o.tunic;
    ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-12, -38 - bob); ctx.lineTo(-16, -22 - bob + swing * 0.55); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -38 - bob); ctx.lineTo(16, -22 - bob - swing * 0.55); ctx.stroke();
    ctx.fillStyle = '#f2c094';
    ctx.beginPath(); ctx.arc(-16, -21 - bob + swing * 0.55, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, -21 - bob - swing * 0.55, 4.4, 0, Math.PI * 2); ctx.fill();
    if (o.scarf) {
      ctx.fillStyle = o.scarf;
      roundRect(ctx, -11, -47 - bob, 22, 8, 4); ctx.fill();
      var flap = Math.sin(o.walkPhase * 1.4) * 3;
      ctx.beginPath();
      ctx.moveTo(-11, -43 - bob); ctx.lineTo(-24, -34 - bob + flap); ctx.lineTo(-12, -33 - bob);
      ctx.closePath(); ctx.fill();
    }
    // Head, hair, face.
    ctx.fillStyle = '#f2c094';
    ctx.beginPath(); ctx.arc(0, -54 - bob, 12.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = o.hair;
    ctx.beginPath(); ctx.arc(0, -57 - bob, 12.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    roundRect(ctx, -12.5, -60 - bob, 25, 7, 3); ctx.fill();
    if (o.elder) { // white beard
      ctx.fillStyle = '#f5f5f5';
      ctx.beginPath(); ctx.ellipse(2, -45 - bob, 8, 10, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#263238';
    ctx.beginPath(); ctx.arc(4.5, -53 - bob, 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(10.5, -53 - bob, 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,60,30,.8)';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(7.5, -48 - bob, 3.4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.restore();
  }
  OWG.drawPerson = drawPerson;

  // ---- the buggy -------------------------------------------------------------
  function drawVehicle(ctx, game, cam) {
    var v = game.vehicle;
    var x = v.x - cam.x, y = v.y - cam.y;
    // Dust first, under the car.
    v.dust.forEach(function (d) {
      ctx.fillStyle = 'rgba(214,188,140,' + (0.52 * (1 - d.t / d.life)) + ')';
      ctx.beginPath(); ctx.arc(d.x - cam.x, d.y - cam.y, d.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(v.angle);
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    ctx.beginPath(); ctx.ellipse(2, 6, 46, 24, 0, 0, Math.PI * 2); ctx.fill();
    // Wheels (front pair steers).
    [[26, -21, true], [26, 21, true], [-27, -21, false], [-27, 21, false]].forEach(function (w) {
      ctx.save();
      ctx.translate(w[0], w[1]);
      if (w[2]) ctx.rotate(v.steerVis);
      ctx.fillStyle = '#263238';
      roundRect(ctx, -11, -6, 22, 12, 5); ctx.fill();
      ctx.fillStyle = '#cfd8dc';
      ctx.beginPath(); ctx.arc(0, 0, 4.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#78909c'; ctx.lineWidth = 2;
      var a = v.wheelSpin;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -4, Math.sin(a) * -4);
      ctx.lineTo(Math.cos(a) * 4, Math.sin(a) * 4);
      ctx.stroke();
      ctx.restore();
    });
    // Body: bonnet, cabin, rear deck.
    var bodyGrad = ctx.createLinearGradient(0, -24, 0, 24);
    bodyGrad.addColorStop(0, '#ff7a59');
    bodyGrad.addColorStop(0.5, '#e64a35');
    bodyGrad.addColorStop(1, '#c23a28');
    ctx.fillStyle = bodyGrad;
    roundRect(ctx, -44, -23, 92, 46, 15); ctx.fill();
    ctx.fillStyle = '#ffcf5c';
    roundRect(ctx, 30, -23, 18, 46, 9); ctx.fill(); // nose stripe
    ctx.fillStyle = '#37474f';
    roundRect(ctx, -26, -18, 40, 36, 10); ctx.fill(); // cabin
    ctx.fillStyle = '#b3e5fc';
    roundRect(ctx, 6, -16, 10, 32, 4); ctx.fill(); // windscreen
    // Driver's head and scarf over the cabin.
    ctx.fillStyle = '#f2c094';
    ctx.beginPath(); ctx.arc(-8, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6d3b1f';
    ctx.beginPath(); ctx.arc(-9, 0, 10, Math.PI * 0.55, Math.PI * 1.45); ctx.fill();
    ctx.fillStyle = '#ffd166';
    roundRect(ctx, -20, -6, 8, 12, 3); ctx.fill();
    // Headlights + luggage roll.
    ctx.fillStyle = '#fff9c4';
    ctx.beginPath(); ctx.arc(46, -14, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(46, 14, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7e57c2';
    roundRect(ctx, -42, -13, 13, 26, 6); ctx.fill();
    ctx.restore();
    // Headlight beams after dark.
    var dark = darkness(game.clock);
    if (dark > 0.35 && game.driving) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(v.angle);
      var beam = ctx.createLinearGradient(46, 0, 240, 0);
      beam.addColorStop(0, 'rgba(255,240,170,' + 0.34 * dark + ')');
      beam.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(46, -16); ctx.lineTo(240, -64); ctx.lineTo(240, 64); ctx.lineTo(46, 16);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  // ---- scenery pieces ----------------------------------------------------------
  function drawTree(ctx, t, cam, time) {
    var x = t.x - cam.x, y = t.y - cam.y, s = t.s;
    var sway = Math.sin(time * 1.1 + t.seed * 3) * 2;
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath(); ctx.ellipse(x + 8 * s, y + 4, 26 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6d4c2f';
    roundRect(ctx, x - 5 * s, y - 26 * s, 10 * s, 28 * s, 4 * s); ctx.fill();
    if (t.kind === 'pine') {
      var greens = t.snow ? ['#2e6b4f', '#357a59', '#3f8a64'] : ['#256b3a', '#2e7d46', '#379653'];
      for (var i = 0; i < 3; i++) {
        var w = (40 - i * 10) * s, top = y - (96 - i * 26) * s;
        ctx.fillStyle = greens[i];
        ctx.beginPath();
        ctx.moveTo(x + sway * (i + 1) * 0.5, top);
        ctx.lineTo(x - w, top + 46 * s);
        ctx.lineTo(x + w, top + 46 * s);
        ctx.closePath(); ctx.fill();
      }
      if (t.snow) {
        ctx.fillStyle = 'rgba(255,255,255,.92)';
        ctx.beginPath();
        ctx.moveTo(x + sway * 1.5, y - 96 * s);
        ctx.lineTo(x - 13 * s, y - 76 * s);
        ctx.lineTo(x + 13 * s, y - 76 * s);
        ctx.closePath(); ctx.fill();
      }
    } else if (t.kind === 'palm') {
      ctx.strokeStyle = '#8a6b42';
      ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 6 * s, y - 34 * s, x + 16 * s, y - 58 * s);
      ctx.stroke();
      ctx.strokeStyle = '#3d9b4f';
      ctx.lineWidth = 6 * s;
      for (var f = 0; f < 6; f++) {
        var a = (f / 6) * Math.PI * 2 + t.seed;
        ctx.beginPath();
        ctx.moveTo(x + 16 * s, y - 58 * s);
        ctx.quadraticCurveTo(
          x + 16 * s + Math.cos(a) * 30 * s, y - 58 * s + Math.sin(a) * 16 * s - 14 * s,
          x + 16 * s + Math.cos(a) * 46 * s, y - 58 * s + Math.sin(a) * 24 * s + 6 * s);
        ctx.stroke();
      }
      ctx.fillStyle = '#a9743f';
      ctx.beginPath(); ctx.arc(x + 13 * s, y - 54 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 21 * s, y - 52 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
    } else { // oak
      var blobs = [[0, -62, 34], [-26, -46, 25], [26, -46, 25], [-12, -78, 24], [14, -80, 23]];
      blobs.forEach(function (b, i) {
        ctx.fillStyle = ['#3e8e41', '#47a04b', '#47a04b', '#55b558', '#55b558'][i];
        ctx.beginPath();
        ctx.arc(x + (b[0] + sway) * s, y + b[1] * s, b[2] * s, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = 'rgba(255,255,200,.28)';
      ctx.beginPath(); ctx.arc(x - 12 * s, y - 76 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
      // Apples.
      ctx.fillStyle = '#e2574c';
      for (var ap = 0; ap < 5; ap++) {
        var aa = t.seed + ap * 1.7;
        ctx.beginPath();
        ctx.arc(x + Math.cos(aa) * 26 * s, y - 56 * s + Math.sin(aa) * 18 * s, 3.4 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawRock(ctx, r, cam) {
    var x = r.x - cam.x, y = r.y - cam.y, s = r.s;
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.beginPath(); ctx.ellipse(x + 4, y + 4, 22 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8d99a6';
    ctx.beginPath();
    ctx.moveTo(x - 22 * s, y + 4 * s);
    ctx.lineTo(x - 12 * s, y - 20 * s);
    ctx.lineTo(x + 4 * s, y - 28 * s);
    ctx.lineTo(x + 20 * s, y - 12 * s);
    ctx.lineTo(x + 22 * s, y + 4 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#aebac4';
    ctx.beginPath();
    ctx.moveTo(x - 12 * s, y - 20 * s);
    ctx.lineTo(x + 4 * s, y - 28 * s);
    ctx.lineTo(x + 8 * s, y - 8 * s);
    ctx.lineTo(x - 6 * s, y - 6 * s);
    ctx.closePath(); ctx.fill();
  }

  function drawCactus(ctx, c, cam) {
    var x = c.x - cam.x, y = c.y - cam.y, s = c.s;
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.beginPath(); ctx.ellipse(x + 5, y + 3, 15 * s, 6 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3d8b57';
    roundRect(ctx, x - 8 * s, y - 52 * s, 16 * s, 54 * s, 8 * s); ctx.fill();
    roundRect(ctx, x - 24 * s, y - 38 * s, 10 * s, 24 * s, 5 * s); ctx.fill();
    roundRect(ctx, x - 24 * s, y - 20 * s, 18 * s, 9 * s, 4 * s); ctx.fill();
    roundRect(ctx, x + 14 * s, y - 44 * s, 10 * s, 26 * s, 5 * s); ctx.fill();
    roundRect(ctx, x + 6 * s, y - 24 * s, 18 * s, 9 * s, 4 * s); ctx.fill();
    ctx.fillStyle = '#ff8fab';
    ctx.beginPath(); ctx.arc(x, y - 55 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
  }

  function drawHouse(ctx, h, cam, game) {
    var x = h.x - cam.x, y = h.y - cam.y;
    ctx.fillStyle = 'rgba(0,0,0,.24)';
    ctx.beginPath(); ctx.ellipse(x + 8, y + h.d / 2, h.w * 0.58, 15, 0, 0, Math.PI * 2); ctx.fill();
    // Walls.
    ctx.fillStyle = '#fdf3e0';
    roundRect(ctx, x - h.w / 2, y - h.d / 2, h.w, h.d, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(140,110,70,.5)'; ctx.lineWidth = 2;
    roundRect(ctx, x - h.w / 2, y - h.d / 2, h.w, h.d, 6); ctx.stroke();
    // Roof: two slabs meeting at a ridge.
    ctx.fillStyle = h.roof;
    ctx.beginPath();
    ctx.moveTo(x - h.w / 2 - 12, y - h.d / 2 + 8);
    ctx.lineTo(x, y - h.d / 2 - 38);
    ctx.lineTo(x + h.w / 2 + 12, y - h.d / 2 + 8);
    ctx.lineTo(x + h.w / 2 + 4, y - h.d / 2 + 20);
    ctx.lineTo(x - h.w / 2 - 4, y - h.d / 2 + 20);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.14)';
    ctx.beginPath();
    ctx.moveTo(x, y - h.d / 2 - 38);
    ctx.lineTo(x + h.w / 2 + 12, y - h.d / 2 + 8);
    ctx.lineTo(x + h.w / 2 + 4, y - h.d / 2 + 20);
    ctx.lineTo(x, y - h.d / 2 + 20);
    ctx.closePath(); ctx.fill();
    // Chimney with drifting smoke.
    ctx.fillStyle = '#9c6b52';
    ctx.fillRect(x + h.w / 4, y - h.d / 2 - 34, 14, 24);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (var i = 0; i < 3; i++) {
      var ph = (game.time * 0.35 + h.seed + i * 0.33) % 1;
      ctx.beginPath();
      ctx.arc(x + h.w / 4 + 7 + ph * 16, y - h.d / 2 - 40 - ph * 34, 5 + ph * 8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Door + windows (warm after dark).
    ctx.fillStyle = '#7a4a2b';
    roundRect(ctx, x - 11, y + h.d / 2 - 38, 22, 38, 8); ctx.fill();
    ctx.fillStyle = '#f7c948';
    ctx.beginPath(); ctx.arc(x + 6, y + h.d / 2 - 19, 2.6, 0, Math.PI * 2); ctx.fill();
    var lit = darkness(game.clock) > 0.3;
    ctx.fillStyle = lit ? '#ffd166' : '#a8d8ea';
    roundRect(ctx, x - h.w / 2 + 13, y - 8, 20, 20, 3); ctx.fill();
    roundRect(ctx, x + h.w / 2 - 33, y - 8, 20, 20, 3); ctx.fill();
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2.4;
    ctx.strokeRect(x - h.w / 2 + 13, y - 8, 20, 20);
    ctx.strokeRect(x + h.w / 2 - 33, y - 8, 20, 20);
  }

  function namePlate(ctx, x, y, text) {
    if (x < 100 || x > ctx.canvas.width - 100 || y < 26 || y > ctx.canvas.height - 26) return;
    ctx.font = '700 17px system-ui, sans-serif';
    var w = ctx.measureText(text).width + 24;
    ctx.fillStyle = 'rgba(20,34,48,.72)';
    roundRect(ctx, x - w / 2, y - 15, w, 30, 15); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,.85)'; ctx.lineWidth = 2;
    roundRect(ctx, x - w / 2, y - 15, w, 30, 15); ctx.stroke();
    ctx.fillStyle = '#fff7e0';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 1);
  }
  OWG.namePlate = namePlate;

  function drawLighthouse(ctx, game, cam) {
    var lm = OWG.landmarkById('lighthouse');
    var x = lm.x - cam.x, y = lm.y - cam.y;
    // Rotating beam after dark (and a soft one at dusk for the screenshots).
    var dark = darkness(game.clock);
    if (dark > 0.22) {
      var a = game.time * 0.55;
      var grad = ctx.createRadialGradient(x, y - 168, 10, x, y - 168, 460);
      grad.addColorStop(0, 'rgba(255,244,180,' + 0.62 * dark + ')');
      grad.addColorStop(1, 'rgba(255,244,180,0)');
      ctx.fillStyle = grad;
      [a, a + Math.PI].forEach(function (ang) {
        ctx.beginPath();
        ctx.moveTo(x, y - 168);
        ctx.arc(x, y - 168, 460, ang - 0.13, ang + 0.13);
        ctx.closePath(); ctx.fill();
      });
    }
    ctx.fillStyle = 'rgba(0,0,0,.25)';
    ctx.beginPath(); ctx.ellipse(x + 10, y + 8, 52, 14, 0, 0, Math.PI * 2); ctx.fill();
    // Striped tapered tower.
    for (var i = 0; i < 5; i++) {
      var yBot = y - i * 32, yTop = y - (i + 1) * 32;
      var wBot = 34 - i * 3.4, wTop = 34 - (i + 1) * 3.4;
      ctx.fillStyle = i % 2 ? '#e2574c' : '#fdf6ec';
      ctx.beginPath();
      ctx.moveTo(x - wBot, yBot); ctx.lineTo(x - wTop, yTop);
      ctx.lineTo(x + wTop, yTop); ctx.lineTo(x + wBot, yBot);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#37474f';
    ctx.fillRect(x - 24, y - 172, 48, 10); // gallery
    ctx.fillStyle = dark > 0.22 ? '#ffe082' : '#b3e5fc';
    roundRect(ctx, x - 15, y - 196, 30, 26, 4); ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(x - 21, y - 196); ctx.lineTo(x, y - 222); ctx.lineTo(x + 21, y - 196);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a4a2b';
    roundRect(ctx, x - 9, y - 34, 18, 34, 7); ctx.fill();
    namePlate(ctx, x, y - 248, 'Gullwing Lighthouse');
  }

  function drawWindmill(ctx, game, cam) {
    var lm = OWG.landmarkById('farm');
    var x = lm.x - cam.x, y = lm.y - cam.y;
    ctx.fillStyle = 'rgba(0,0,0,.24)';
    ctx.beginPath(); ctx.ellipse(x + 8, y + 8, 48, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f3e5cf';
    ctx.beginPath();
    ctx.moveTo(x - 36, y); ctx.lineTo(x - 20, y - 118);
    ctx.lineTo(x + 20, y - 118); ctx.lineTo(x + 36, y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c97b4a';
    ctx.beginPath();
    ctx.moveTo(x - 27, y - 114); ctx.lineTo(x, y - 150); ctx.lineTo(x + 27, y - 114);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7a4a2b';
    roundRect(ctx, x - 10, y - 36, 20, 36, 8); ctx.fill();
    ctx.fillStyle = '#a8d8ea';
    roundRect(ctx, x - 8, y - 84, 16, 16, 3); ctx.fill();
    // Four sails turning in the vale wind.
    ctx.save();
    ctx.translate(x, y - 128);
    ctx.rotate(game.time * 0.7);
    for (var i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.strokeStyle = '#8a6b42'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -76); ctx.stroke();
      ctx.fillStyle = 'rgba(253,246,236,.94)';
      ctx.beginPath();
      ctx.moveTo(3, -74); ctx.lineTo(26, -66); ctx.lineTo(24, -30); ctx.lineTo(3, -34);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(138,107,66,.7)'; ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#7a4a2b';
    ctx.beginPath(); ctx.arc(x, y - 128, 8, 0, Math.PI * 2); ctx.fill();
    namePlate(ctx, x, y - 222, 'Windmill Farm');
  }

  function drawShrine(ctx, game, cam) {
    var lm = OWG.landmarkById('snowpeak');
    var x = lm.x - cam.x, y = lm.y - cam.y;
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.beginPath(); ctx.ellipse(x + 6, y + 8, 66, 15, 0, 0, Math.PI * 2); ctx.fill();
    // Stone platform and pillars.
    ctx.fillStyle = '#aebac4';
    ctx.beginPath(); ctx.ellipse(x, y, 72, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c7d2da';
    ctx.beginPath(); ctx.ellipse(x, y - 6, 60, 21, 0, 0, Math.PI * 2); ctx.fill();
    [-52, -20, 20, 52].forEach(function (off) {
      ctx.fillStyle = '#d7e1e8';
      roundRect(ctx, x + off - 8, y - 92, 16, 88, 5); ctx.fill();
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, x + off - 10, y - 100, 20, 12, 5); ctx.fill();
    });
    ctx.fillStyle = '#90a4ae';
    roundRect(ctx, x - 66, y - 112, 132, 16, 6); ctx.fill();
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, x - 66, y - 120, 132, 11, 5); ctx.fill();
    // The shrine crystal, glowing brighter once the quest is done.
    var lit = game.quests.index >= 4;
    var pulse = 1 + Math.sin(game.time * 2.4) * 0.08;
    var glow = ctx.createRadialGradient(x, y - 52, 4, x, y - 52, lit ? 110 : 56);
    glow.addColorStop(0, lit ? 'rgba(255,209,102,.75)' : 'rgba(160,220,255,.5)');
    glow.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y - 52, lit ? 110 : 56, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = lit ? '#ffd166' : '#9fdcff';
    ctx.save();
    ctx.translate(x, y - 52);
    ctx.scale(pulse, pulse);
    ctx.beginPath();
    ctx.moveTo(0, -34); ctx.lineTo(15, -6); ctx.lineTo(0, 30); ctx.lineTo(-15, -6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath();
    ctx.moveTo(0, -34); ctx.lineTo(7, -6); ctx.lineTo(0, 12); ctx.lineTo(-7, -6);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    namePlate(ctx, x, y - 152, 'Snowpeak Shrine');
  }

  function drawCastle(ctx, game, cam) {
    var lm = OWG.landmarkById('castle');
    var x = lm.x - cam.x, y = lm.y - cam.y;
    ctx.fillStyle = 'rgba(0,0,0,.24)';
    ctx.beginPath(); ctx.ellipse(x + 10, y + 12, 130, 24, 0, 0, Math.PI * 2); ctx.fill();
    // Broken curtain wall.
    ctx.fillStyle = '#9aa5b1';
    roundRect(ctx, x - 128, y - 46, 256, 52, 6); ctx.fill();
    ctx.fillStyle = '#7e8a96';
    for (var i = 0; i < 9; i++) {
      if (i === 4) continue; // the breach
      ctx.fillRect(x - 124 + i * 29, y - 62, 18, 18);
    }
    // Keep with a torn banner.
    ctx.fillStyle = '#aebac4';
    roundRect(ctx, x - 52, y - 168, 104, 126, 8); ctx.fill();
    ctx.fillStyle = '#8d99a6';
    for (var k = 0; k < 4; k++) ctx.fillRect(x - 50 + k * 27, y - 186, 17, 20);
    ctx.fillStyle = '#546e7a';
    roundRect(ctx, x - 12, y - 138, 24, 34, 10); ctx.fill(); // window
    ctx.fillStyle = '#37474f';
    roundRect(ctx, x - 16, y - 48, 32, 48, 13); ctx.fill(); // gate
    // Side towers, one crumbled.
    [[-118, 118], [118, 84]].forEach(function (t) {
      ctx.fillStyle = '#a3aeba';
      roundRect(ctx, x + t[0] - 27, y - t[1], 54, t[1], 9); ctx.fill();
      ctx.fillStyle = '#6d4c8f';
      ctx.beginPath();
      ctx.moveTo(x + t[0] - 33, y - t[1] + 4);
      ctx.lineTo(x + t[0], y - t[1] - 42);
      ctx.lineTo(x + t[0] + 33, y - t[1] + 4);
      ctx.closePath(); ctx.fill();
    });
    // Banner flapping.
    var flap = Math.sin(game.time * 3.2) * 6;
    ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y - 186); ctx.lineTo(x, y - 232); ctx.stroke();
    ctx.fillStyle = '#7e57c2';
    ctx.beginPath();
    ctx.moveTo(x, y - 232);
    ctx.quadraticCurveTo(x + 26, y - 228 + flap, x + 48, y - 220 + flap);
    ctx.quadraticCurveTo(x + 26, y - 212 + flap, x, y - 208);
    ctx.closePath(); ctx.fill();
    // Ivy.
    ctx.fillStyle = 'rgba(70,140,70,.75)';
    [[-40, -60, 20], [38, -96, 16], [-96, -30, 15]].forEach(function (v) {
      ctx.beginPath(); ctx.arc(x + v[0], y + v[1], v[2], 0, Math.PI * 2); ctx.fill();
    });
    namePlate(ctx, x, y - 262, 'Castle Ruins');
  }

  function drawCave(ctx, game, cam) {
    var lm = OWG.landmarkById('cave');
    var x = lm.x - cam.x, y = lm.y - cam.y;
    ctx.fillStyle = 'rgba(0,0,0,.24)';
    ctx.beginPath(); ctx.ellipse(x + 8, y + 10, 110, 20, 0, 0, Math.PI * 2); ctx.fill();
    // Rocky hill with a dark mouth.
    ctx.fillStyle = '#8d7d6b';
    ctx.beginPath();
    ctx.moveTo(x - 118, y + 6);
    ctx.quadraticCurveTo(x - 90, y - 128, x, y - 142);
    ctx.quadraticCurveTo(x + 96, y - 128, x + 118, y + 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a08b74';
    ctx.beginPath();
    ctx.moveTo(x - 118, y + 6);
    ctx.quadraticCurveTo(x - 90, y - 128, x - 8, y - 140);
    ctx.quadraticCurveTo(x - 40, y - 60, x - 34, y + 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1c2733';
    ctx.beginPath();
    ctx.moveTo(x - 42, y + 6);
    ctx.quadraticCurveTo(x - 44, y - 84, x, y - 92);
    ctx.quadraticCurveTo(x + 44, y - 84, x + 42, y + 6);
    ctx.closePath(); ctx.fill();
    // Crystals glowing in the dark.
    [[-18, -30], [14, -44], [2, -16]].forEach(function (c, i) {
      var pulse = 0.75 + Math.sin(game.time * 2 + i * 2) * 0.25;
      ctx.fillStyle = 'rgba(142,242,226,' + pulse + ')';
      ctx.beginPath();
      ctx.moveTo(x + c[0], y + c[1] - 16);
      ctx.lineTo(x + c[0] + 8, y + c[1]);
      ctx.lineTo(x + c[0], y + c[1] + 12);
      ctx.lineTo(x + c[0] - 8, y + c[1]);
      ctx.closePath(); ctx.fill();
    });
    namePlate(ctx, x, y - 172, 'Crystal Cave');
  }

  function drawTent(ctx, t, cam) {
    var x = t.x - cam.x, y = t.y - cam.y;
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.beginPath(); ctx.ellipse(x + 5, y + 5, 42, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e08a4c';
    ctx.beginPath();
    ctx.moveTo(x - 44, y + 4); ctx.lineTo(x, y - 56); ctx.lineTo(x + 44, y + 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c96f33';
    ctx.beginPath();
    ctx.moveTo(x, y - 56); ctx.lineTo(x + 44, y + 4); ctx.lineTo(x + 8, y + 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#5d3a1a';
    ctx.beginPath();
    ctx.moveTo(x - 13, y + 4); ctx.lineTo(x, y - 30); ctx.lineTo(x + 13, y + 4);
    ctx.closePath(); ctx.fill();
  }

  function drawSign(ctx, s, cam) {
    var x = s.x - cam.x, y = s.y - cam.y;
    ctx.fillStyle = '#7a4a2b';
    ctx.fillRect(x - 3, y - 34, 6, 36);
    ctx.font = '700 13px system-ui, sans-serif';
    var w = ctx.measureText(s.text).width + 18;
    ctx.fillStyle = '#a9743f';
    roundRect(ctx, x - w / 2, y - 58, w, 24, 5); ctx.fill();
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2;
    roundRect(ctx, x - w / 2, y - 58, w, 24, 5); ctx.stroke();
    ctx.fillStyle = '#fff7e0';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(s.text, x, y - 45);
  }

  function drawLamp(ctx, l, cam, game) {
    var x = l.x - cam.x, y = l.y - cam.y;
    var dark = darkness(game.clock);
    if (dark > 0.25) {
      var glow = ctx.createRadialGradient(x, y - 44, 4, x, y - 44, 86);
      glow.addColorStop(0, 'rgba(255,214,120,' + 0.55 * dark + ')');
      glow.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x, y - 44, 86, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#37474f'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 46); ctx.stroke();
    ctx.fillStyle = dark > 0.25 ? '#ffd166' : '#cfd8dc';
    ctx.beginPath(); ctx.arc(x, y - 50, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#37474f'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(x, y - 50, 8, 0, Math.PI * 2); ctx.stroke();
  }

  function drawSheep(ctx, s, cam) {
    var x = s.x - cam.x, y = s.y - cam.y;
    var graze = Math.sin(s.graze * 0.9) > 0.25 && !s.moving;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s.facing, 1);
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.beginPath(); ctx.ellipse(0, 4, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5d4a3a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    var step = s.moving ? Math.sin(s.walkPhase || 0) * 5 : 0;
    ctx.beginPath();
    ctx.moveTo(-13, -8); ctx.lineTo(-13 + step, 3);
    ctx.moveTo(13, -8); ctx.lineTo(13 - step, 3);
    ctx.stroke();
    ctx.fillStyle = '#fdfbf5';
    [[-14, -22, 15], [0, -27, 17], [14, -22, 15], [0, -16, 16]].forEach(function (b) {
      ctx.beginPath(); ctx.arc(b[0], b[1], b[2], 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#4a3a30';
    ctx.beginPath();
    ctx.ellipse(26, graze ? -8 : -24, 9, 7.5, graze ? 0.7 : 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(21, graze ? -14 : -30, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawDeer(ctx, d, cam) {
    var x = d.x - cam.x, y = d.y - cam.y;
    var graze = Math.sin(d.graze * 0.7) > 0.3 && !d.moving;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(d.facing, 1);
    ctx.fillStyle = 'rgba(0,0,0,.2)';
    ctx.beginPath(); ctx.ellipse(0, 4, 27, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    var step = d.moving ? Math.sin(d.walkPhase || 0) * 7 : 0;
    ctx.beginPath();
    ctx.moveTo(-16, -16); ctx.lineTo(-16 + step, 3);
    ctx.moveTo(16, -16); ctx.lineTo(16 - step, 3);
    ctx.stroke();
    ctx.fillStyle = '#b07a45';
    ctx.beginPath(); ctx.ellipse(0, -26, 27, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    [[-12, -30], [2, -22], [12, -32]].forEach(function (s) {
      ctx.beginPath(); ctx.arc(s[0], s[1], 3.2, 0, Math.PI * 2); ctx.fill();
    });
    // Neck, head, antlers.
    ctx.strokeStyle = '#b07a45'; ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(20, -32);
    ctx.lineTo(32, graze ? -8 : -50);
    ctx.stroke();
    var hx = 36, hy = graze ? -6 : -54;
    ctx.fillStyle = '#c08a52';
    ctx.beginPath(); ctx.ellipse(hx, hy, 10, 7.5, graze ? 0.6 : -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a5a38'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hx - 4, hy - 6); ctx.lineTo(hx - 10, hy - 22);
    ctx.moveTo(hx - 8, hy - 15); ctx.lineTo(hx - 16, hy - 18);
    ctx.moveTo(hx + 2, hy - 7); ctx.lineTo(hx + 1, hy - 24);
    ctx.moveTo(hx + 1, hy - 16); ctx.lineTo(hx + 9, hy - 20);
    ctx.stroke();
    ctx.fillStyle = '#263238';
    ctx.beginPath(); ctx.arc(hx + 4, hy - 2, 1.9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ---- pickups + markers -------------------------------------------------------
  function drawPickups(ctx, game, cam) {
    game.world.coins.forEach(function (c) {
      if (c.taken || !inView(cam, game, c.x, c.y, 40)) return;
      var x = c.x - cam.x, y = c.y - cam.y + Math.sin(game.time * 3 + c.seed) * 3;
      var squash = Math.abs(Math.cos(game.time * 2.6 + c.seed));
      ctx.fillStyle = 'rgba(0,0,0,.2)';
      ctx.beginPath(); ctx.ellipse(x, c.y - cam.y + 9, 9, 3.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f7c948';
      ctx.beginPath(); ctx.ellipse(x, y, 4 + squash * 7, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d99a16'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(x, y, 4 + squash * 7, 11, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#a8740a';
      ctx.font = '800 12px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (squash > 0.45) ctx.fillText('¢', x, y + 1);
    });
    game.world.crystals.forEach(function (c) {
      if (c.taken || !inView(cam, game, c.x, c.y, 70)) return;
      var x = c.x - cam.x;
      var y = c.y - cam.y + Math.sin(game.time * 2.2 + c.seed) * 5;
      var glow = ctx.createRadialGradient(x, y - 16, 3, x, y - 16, 52);
      glow.addColorStop(0, 'rgba(255,209,102,.65)');
      glow.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x, y - 16, 52, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.2)';
      ctx.beginPath(); ctx.ellipse(x, c.y - cam.y + 8, 13, 4.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffb703';
      ctx.beginPath();
      ctx.moveTo(x, y - 42); ctx.lineTo(x + 13, y - 16); ctx.lineTo(x, y + 4); ctx.lineTo(x - 13, y - 16);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.moveTo(x, y - 42); ctx.lineTo(x + 6, y - 16); ctx.lineTo(x, y - 2); ctx.lineTo(x - 6, y - 16);
      ctx.closePath(); ctx.fill();
    });
  }

  // The golden quest beacon: a light pillar, bouncing diamond and ring.
  function drawQuestMarker(ctx, game, cam) {
    var target = game.questTarget;
    if (!target) return;
    var x = target.x - cam.x, y = target.y - cam.y;
    if (x < -160 || y < -260 || x > game.viewW + 160 || y > game.viewH + 120) return;
    var beam = ctx.createLinearGradient(0, y - 240, 0, y);
    beam.addColorStop(0, 'rgba(255,209,102,0)');
    beam.addColorStop(1, 'rgba(255,209,102,.4)');
    ctx.fillStyle = beam;
    ctx.fillRect(x - 17, y - 240, 34, 240);
    var ringR = 34 + Math.sin(game.time * 3) * 7;
    ctx.strokeStyle = 'rgba(255,183,3,.95)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(x, y, ringR, ringR * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
    var bobY = y - 96 + Math.sin(game.time * 3.4) * 9;
    ctx.fillStyle = '#ffb703';
    ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, bobY - 21); ctx.lineTo(x + 15, bobY); ctx.lineTo(x, bobY + 21); ctx.lineTo(x - 15, bobY);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(x, bobY, 5.4, 0, Math.PI * 2); ctx.fill();
    // Exclamation over Elder Mara while the first quest is active.
    if (game.quests.index === 0) {
      ctx.font = '900 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffb703';
      ctx.strokeStyle = 'rgba(90,58,0,.9)'; ctx.lineWidth = 5;
      var ey = 2500 - cam.y - 92 + Math.sin(game.time * 4) * 5;
      ctx.strokeText('!', 950 - cam.x, ey);
      ctx.fillText('!', 950 - cam.x, ey);
    }
  }

  function drawWaypoint(ctx, game, cam) {
    if (!game.waypoint) return;
    var x = game.waypoint.x - cam.x, y = game.waypoint.y - cam.y;
    var pulse = 1 + Math.sin(game.time * 4) * 0.14;
    ctx.strokeStyle = '#4cc9f0'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.ellipse(x, y, 20 * pulse, 8 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#4cc9f0';
    ctx.beginPath();
    ctx.moveTo(x, y - 40 * pulse); ctx.lineTo(x + 9, y - 22); ctx.lineTo(x - 9, y - 22);
    ctx.closePath(); ctx.fill();
  }

  // ---- whole frame --------------------------------------------------------------
  function renderWorld(ctx, game) {
    var cam = game.camera;
    drawGround(ctx, game, cam);
    drawRoads(ctx, game, cam);

    // Ground detail that sits flat: flowers and reeds.
    game.world.flowers.forEach(function (f) {
      if (!inView(cam, game, f.x, f.y, 20)) return;
      ctx.fillStyle = ['#ff8fab', '#ffd166', '#c77dff', '#ffffff'][f.hue];
      var x = f.x - cam.x, y = f.y - cam.y;
      for (var i = 0; i < 4; i++) {
        var a = f.seed + i * 1.57;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f7c948';
      ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
    });
    ctx.strokeStyle = 'rgba(46,125,70,.85)';
    ctx.lineWidth = 3; ctx.lineCap = 'round';
    game.world.reeds.forEach(function (r) {
      if (!inView(cam, game, r.x, r.y, 24)) return;
      var x = r.x - cam.x, y = r.y - cam.y;
      var sway = Math.sin(game.time * 1.6 + r.seed) * 3;
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.quadraticCurveTo(x + sway, y - 16, x + sway * 1.6, y - 30);
      ctx.moveTo(x + 6, y); ctx.quadraticCurveTo(x + 6 - sway, y - 13, x + 6 - sway * 1.4, y - 24);
      ctx.stroke();
    });

    drawPickups(ctx, game, cam);
    drawWaypoint(ctx, game, cam);

    // Everything upright, painted back-to-front by y so the traveller can
    // walk behind a tree or in front of a house correctly.
    var paint = [];
    function add(y, fn) { paint.push({ y: y, fn: fn }); }
    game.world.trees.forEach(function (t) {
      if (inView(cam, game, t.x, t.y, 130)) add(t.y, function () { drawTree(ctx, t, cam, game.time); });
    });
    game.world.rocks.forEach(function (r) {
      if (inView(cam, game, r.x, r.y, 70)) add(r.y, function () { drawRock(ctx, r, cam); });
    });
    game.world.cacti.forEach(function (c) {
      if (inView(cam, game, c.x, c.y, 80)) add(c.y, function () { drawCactus(ctx, c, cam); });
    });
    game.world.houses.forEach(function (h) {
      if (inView(cam, game, h.x, h.y, 190)) add(h.y + h.d / 2, function () { drawHouse(ctx, h, cam, game); });
    });
    game.world.tents.forEach(function (t) {
      if (inView(cam, game, t.x, t.y, 90)) add(t.y, function () { drawTent(ctx, t, cam); });
    });
    game.world.signs.forEach(function (s) {
      if (inView(cam, game, s.x, s.y, 170)) add(s.y, function () { drawSign(ctx, s, cam); });
    });
    game.world.lamps.forEach(function (l) {
      if (inView(cam, game, l.x, l.y, 110)) add(l.y, function () { drawLamp(ctx, l, cam, game); });
    });
    // Landmark structures.
    var lmDefs = [
      ['lighthouse', drawLighthouse, 330], ['farm', drawWindmill, 300],
      ['snowpeak', drawShrine, 260], ['castle', drawCastle, 340], ['cave', drawCave, 280]
    ];
    lmDefs.forEach(function (def) {
      var lm = OWG.landmarkById(def[0]);
      if (inView(cam, game, lm.x, lm.y, def[2])) {
        add(lm.y + 10, function () { def[1](ctx, game, cam); });
      }
    });
    // Town / camp / oasis / lake name plates float over their places.
    [['pinewood', -120], ['oasis', -190], ['lake', -330]].forEach(function (def) {
      var lm = OWG.landmarkById(def[0]);
      if (inView(cam, game, lm.x, lm.y, 340)) {
        add(lm.y + 400, function () { namePlate(ctx, lm.x - cam.x, lm.y - cam.y + def[1], lm.name); });
      }
    });
    game.npcs.villagers.forEach(function (v) {
      if (!inView(cam, game, v.x, v.y, 80)) return;
      add(v.y, function () {
        drawPerson(ctx, v.x - cam.x, v.y - cam.y, {
          tunic: v.tunic, hair: v.hair, facing: v.facing,
          walkPhase: v.walkPhase, moving: v.moving,
          scale: v.kid ? 0.72 : 0.94, elder: v.elder
        });
        // Name tag when the traveller is close.
        var hero = game.driving ? game.vehicle : game.player;
        if (game.state === 'play' && OWG.dist(hero.x, hero.y, v.x, v.y) < 230) {
          ctx.font = '700 14px system-ui, sans-serif';
          ctx.textAlign = 'center';
          var w = ctx.measureText(v.name).width + 16;
          ctx.fillStyle = 'rgba(20,34,48,.66)';
          roundRect(ctx, v.x - cam.x - w / 2, v.y - cam.y - 122, w, 22, 11); ctx.fill();
          ctx.fillStyle = '#fff7e0';
          ctx.textBaseline = 'middle';
          ctx.fillText(v.name, v.x - cam.x, v.y - cam.y - 110);
        }
      });
    });
    game.npcs.sheep.forEach(function (s) {
      if (inView(cam, game, s.x, s.y, 70)) add(s.y, function () { drawSheep(ctx, s, cam); });
    });
    game.npcs.deer.forEach(function (d) {
      if (inView(cam, game, d.x, d.y, 80)) add(d.y, function () { drawDeer(ctx, d, cam); });
    });
    add(game.vehicle.y + 8, function () { drawVehicle(ctx, game, cam); });
    if (!game.driving) {
      add(game.player.y, function () {
        drawPerson(ctx, game.player.x - cam.x, game.player.y - cam.y, {
          tunic: '#1d7874', hair: '#6d3b1f', facing: game.player.facing,
          walkPhase: game.player.walkPhase, moving: game.player.moving,
          scale: 1.04, scarf: '#ffd166', pants: '#3d405b'
        });
      });
    }
    paint.sort(function (a, b) { return a.y - b.y; });
    paint.forEach(function (p) { p.fn(); });

    drawQuestMarker(ctx, game, cam);

    // Birds overhead, with soft shadows on the ground.
    game.npcs.birds.forEach(function (b) {
      if (!inView(cam, game, b.x, b.y, 90)) return;
      var x = b.x - cam.x, y = b.y - cam.y;
      ctx.fillStyle = 'rgba(0,0,0,.16)';
      ctx.beginPath(); ctx.ellipse(x + 26, y + 44, 13, 4.4, 0, 0, Math.PI * 2); ctx.fill();
      var flap = Math.sin(b.flap) * 9;
      ctx.strokeStyle = '#37474f'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(b.angle);
      ctx.beginPath();
      ctx.moveTo(-4, 0); ctx.quadraticCurveTo(-12, -13 - flap, -22, -16 - flap);
      ctx.moveTo(-4, 0); ctx.quadraticCurveTo(-12, 13 + flap, -22, 16 + flap);
      ctx.stroke();
      ctx.fillStyle = '#546e7a';
      ctx.beginPath(); ctx.ellipse(0, 0, 10, 4.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffb703';
      ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(16, -2.4); ctx.lineTo(16, 2.4); ctx.closePath(); ctx.fill();
      ctx.restore();
    });

    // Drifting cloud shadows.
    ctx.fillStyle = 'rgba(30,50,80,.10)';
    for (var ci = 0; ci < 5; ci++) {
      var cxx = ((game.time * 26 + ci * 980) % (OWG.WORLD_W + 700)) - 350 - cam.x;
      var cyy = ((ci * 733) % OWG.WORLD_H) - cam.y + Math.sin(game.time * 0.1 + ci) * 30;
      if (cxx < -420 || cxx > game.viewW + 420 || cyy < -220 || cyy > game.viewH + 220) continue;
      [[0, 0, 190, 62], [-120, 22, 130, 46], [130, 18, 140, 50]].forEach(function (blob) {
        ctx.beginPath();
        ctx.ellipse(cxx + blob[0], cyy + blob[1], blob[2], blob[3], 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Floating pickup text.
    game.floaters.forEach(function (f) {
      ctx.font = '800 19px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.globalAlpha = OWG.clamp(1.4 - f.t, 0, 1);
      ctx.strokeStyle = 'rgba(60,40,0,.85)'; ctx.lineWidth = 4;
      var fy = f.y - cam.y - f.t * 44;
      ctx.strokeText(f.text, f.x - cam.x, fy);
      ctx.fillStyle = f.color || '#ffd166';
      ctx.fillText(f.text, f.x - cam.x, fy);
      ctx.globalAlpha = 1;
    });

    // Day / dusk / night light wash.
    var dark = darkness(game.clock);
    if (dark > 0.02) {
      ctx.fillStyle = 'rgba(16,24,64,' + dark * 0.42 + ')';
      ctx.fillRect(0, 0, game.viewW, game.viewH);
    }
    var dusk = Math.max(0, 1 - Math.abs(game.clock - 18.4) / 1.6) +
               Math.max(0, 1 - Math.abs(game.clock - 6.4) / 1.6);
    if (dusk > 0.03) {
      ctx.fillStyle = 'rgba(255,138,66,' + Math.min(0.2, dusk * 0.17) + ')';
      ctx.fillRect(0, 0, game.viewW, game.viewH);
    }

    // Rain shower.
    if (game.raining) {
      ctx.strokeStyle = 'rgba(190,220,255,.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var i = 0; i < 130; i++) {
        var rx = (OWG.hash2(i, 3) * (game.viewW + 200) + game.time * 260) % (game.viewW + 200) - 100;
        var ry = (OWG.hash2(i, 9) * game.viewH + game.time * 780) % game.viewH;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 7, ry + 22);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(40,60,90,.16)';
      ctx.fillRect(0, 0, game.viewW, game.viewH);
    }
  }
  OWG.renderWorld = renderWorld;
})();
