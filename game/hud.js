// hud.js — everything drawn over the world: health and stamina, the quest
// panel, compass, minimap with the route line, the full map (Tab), the
// speedometer, quest banners, and the title / victory screens.
(function () {
  'use strict';
  var OWG = (window.OWG = window.OWG || {});
  var roundRect = OWG.roundRect;

  // Pre-render the whole vale once at 1px per 10 world units; the minimap
  // and the full map both draw from this little painting.
  var mapCanvas = null;
  function buildMapCanvas() {
    if (mapCanvas) return mapCanvas;
    mapCanvas = document.createElement('canvas');
    mapCanvas.width = OWG.WORLD_W / 10;
    mapCanvas.height = OWG.WORLD_H / 10;
    var m = mapCanvas.getContext('2d');
    for (var y = 0; y < mapCanvas.height; y++) {
      for (var x = 0; x < mapCanvas.width; x++) {
        m.fillStyle = OWG.BIOME_COLORS[OWG.biomeAt(x * 10 + 5, y * 10 + 5)];
        m.fillRect(x, y, 1, 1);
      }
    }
    // Forest speckle so the woods read as woods on the map.
    var rng = OWG.mulberry32(4242);
    m.fillStyle = 'rgba(24,80,38,.8)';
    for (var i = 0; i < 2600; i++) {
      var fx = rng() * mapCanvas.width, fy = rng() * mapCanvas.height;
      if (OWG.biomeAt(fx * 10, fy * 10) === 'forest') m.fillRect(fx, fy, 2, 2);
    }
    // Roads.
    m.strokeStyle = '#e8cf9e';
    m.lineWidth = 2.4;
    m.lineCap = 'round';
    OWG.ROADS.forEach(function (road) {
      m.beginPath();
      road.forEach(function (p, j) {
        if (j === 0) m.moveTo(p[0] / 10, p[1] / 10);
        else m.lineTo(p[0] / 10, p[1] / 10);
      });
      m.stroke();
    });
    return mapCanvas;
  }
  OWG.buildMapCanvas = buildMapCanvas;

  function panel(ctx, x, y, w, h, alpha) {
    ctx.fillStyle = 'rgba(16,30,44,' + (alpha || 0.78) + ')';
    roundRect(ctx, x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,.55)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  }

  function bar(ctx, x, y, w, h, frac, color, label) {
    ctx.fillStyle = 'rgba(0,0,0,.5)';
    roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
    ctx.fillStyle = color;
    if (frac > 0.01) {
      roundRect(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * OWG.clamp(frac, 0, 1)), h - 4, (h - 4) / 2);
      ctx.fill();
    }
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff7e0';
    ctx.fillText(label, x + 9, y + h / 2 + 1);
  }

  // The map itself: terrain, route line, landmarks, waypoint, player arrow.
  function drawMap(ctx, game, x, y, w, h, withLabels) {
    var sx = w / OWG.WORLD_W, sy = h / OWG.WORLD_H;
    ctx.save();
    roundRect(ctx, x, y, w, h, 14);
    ctx.clip();
    ctx.drawImage(buildMapCanvas(), x, y, w, h);
    var hero = game.driving ? game.vehicle : game.player;
    // Route line to the quest target.
    if (game.questTarget) {
      ctx.strokeStyle = 'rgba(255,183,3,.95)';
      ctx.lineWidth = withLabels ? 4 : 3;
      ctx.setLineDash([9, 7]);
      ctx.lineDashOffset = -game.time * 26;
      ctx.beginPath();
      ctx.moveTo(x + hero.x * sx, y + hero.y * sy);
      ctx.lineTo(x + game.questTarget.x * sx, y + game.questTarget.y * sy);
      ctx.stroke();
      ctx.setLineDash([]);
      // Pulsing target diamond.
      var tx = x + game.questTarget.x * sx, ty = y + game.questTarget.y * sy;
      var pr = (withLabels ? 13 : 9) + Math.sin(game.time * 4) * 2.4;
      ctx.fillStyle = '#ffb703';
      ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx, ty - pr); ctx.lineTo(tx + pr * 0.72, ty);
      ctx.lineTo(tx, ty + pr); ctx.lineTo(tx - pr * 0.72, ty);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (game.waypoint) {
      ctx.fillStyle = '#4cc9f0';
      ctx.beginPath();
      ctx.arc(x + game.waypoint.x * sx, y + game.waypoint.y * sy, withLabels ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Landmarks.
    OWG.LANDMARKS.forEach(function (lm) {
      var lx = x + lm.x * sx, ly = y + lm.y * sy;
      ctx.fillStyle = lm.color;
      ctx.strokeStyle = 'rgba(20,34,48,.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lx, ly, withLabels ? 9 : 6, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#14222e';
      ctx.font = '900 ' + (withLabels ? 13 : 10) + 'px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(lm.icon, lx, ly + 1);
      if (withLabels) {
        ctx.font = '800 19px system-ui, sans-serif';
        ctx.strokeStyle = 'rgba(16,30,44,.88)';
        ctx.lineWidth = 5;
        var labelX = OWG.clamp(lx, x + 86, x + w - 86);
        ctx.strokeText(lm.name, labelX, ly - 24);
        ctx.fillStyle = '#fff7e0';
        ctx.fillText(lm.name, labelX, ly - 24);
      }
    });
    // Player arrow.
    var px = x + hero.x * sx, py = y + hero.y * sy;
    var heading = game.driving ? game.vehicle.angle : game.player.angle;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(heading);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#14222e'; ctx.lineWidth = 2.4;
    var ar = withLabels ? 15 : 11;
    ctx.beginPath();
    ctx.moveTo(ar, 0); ctx.lineTo(-ar * 0.75, ar * 0.62); ctx.lineTo(-ar * 0.4, 0);
    ctx.lineTo(-ar * 0.75, -ar * 0.62);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,209,102,.8)';
    ctx.lineWidth = 2.6;
    roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  }
  OWG.drawMap = drawMap;

  function drawCompass(ctx, game) {
    var w = 420, x = game.viewW / 2 - w / 2, y = 14, h = 40;
    panel(ctx, x, y, w, h, 0.66);
    var hero = game.driving ? game.vehicle : game.player;
    var heading = game.driving ? game.vehicle.angle : game.player.angle;
    // Compass bearing: 0 = north.
    var bearing = ((heading + Math.PI / 2) * 180 / Math.PI % 360 + 360) % 360;
    var dirs = [[0, 'N'], [45, 'NE'], [90, 'E'], [135, 'SE'], [180, 'S'], [225, 'SW'], [270, 'W'], [315, 'NW']];
    ctx.save();
    roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 10);
    ctx.clip();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (var d = -180; d <= 180; d += 15) {
      var rel = ((d - bearing + 540) % 360) - 180;
      if (Math.abs(rel) > 78) continue;
      var cx = game.viewW / 2 + rel * (w / 160);
      ctx.strokeStyle = 'rgba(255,247,224,.5)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, y + h - 11); ctx.lineTo(cx, y + h - 5); ctx.stroke();
    }
    dirs.forEach(function (dir) {
      var rel = ((dir[0] - bearing + 540) % 360) - 180;
      if (Math.abs(rel) > 78) return;
      var cx = game.viewW / 2 + rel * (w / 160);
      ctx.font = '900 19px system-ui, sans-serif';
      ctx.fillStyle = dir[1] === 'N' ? '#ff8a7a' : '#fff7e0';
      ctx.fillText(dir[1], cx, y + 17);
    });
    // Landmark ticks on the compass.
    OWG.LANDMARKS.forEach(function (lm) {
      var ang = Math.atan2(lm.y - hero.y, lm.x - hero.x);
      var b = ((ang + Math.PI / 2) * 180 / Math.PI % 360 + 360) % 360;
      var rel = ((b - bearing + 540) % 360) - 180;
      if (Math.abs(rel) > 78) return;
      var cx = game.viewW / 2 + rel * (w / 160);
      ctx.fillStyle = lm.color;
      ctx.beginPath(); ctx.arc(cx, y + h - 8, 3.6, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
    // Centre needle.
    ctx.fillStyle = '#ffb703';
    ctx.beginPath();
    ctx.moveTo(game.viewW / 2, y + h - 2);
    ctx.lineTo(game.viewW / 2 - 7, y + h - 13);
    ctx.lineTo(game.viewW / 2 + 7, y + h - 13);
    ctx.closePath(); ctx.fill();
  }

  function formatClock(clock) {
    var hh = Math.floor(clock) % 24;
    var mm = Math.floor((clock % 1) * 60);
    return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
  }

  function drawHud(ctx, game) {
    var hero = game.driving ? game.vehicle : game.player;
    // Vitals + purse, top-left.
    panel(ctx, 16, 14, 252, 104);
    bar(ctx, 30, 28, 224, 20, game.player.health / 100, '#e2574c', '♥ HEALTH');
    bar(ctx, 30, 54, 224, 18, game.player.stamina / 100, '#57cc99', '⚡ STAMINA');
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('¢ ' + game.coins + ' coins', 32, 94);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('◆ ' + game.crystals + ' crystals', 150, 94);

    // Quest panel under the vitals.
    var q = OWG.currentQuest(game.quests);
    panel(ctx, 16, 130, 330, q ? 118 : 74);
    ctx.textAlign = 'left';
    if (q) {
      ctx.font = '900 15px system-ui, sans-serif';
      ctx.fillStyle = '#ffb703';
      ctx.fillText('✦ QUEST ' + (game.quests.index + 1) + ' / ' + OWG.QUESTS.length, 32, 152);
      ctx.font = '900 21px system-ui, sans-serif';
      ctx.fillStyle = '#fff7e0';
      ctx.fillText(q.title, 32, 178);
      ctx.font = '600 15.5px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,247,224,.88)';
      wrapText(ctx, q.text, 32, 202, 300, 20, 2);
      if (game.questTarget) {
        var d = Math.round(OWG.dist(hero.x, hero.y, game.questTarget.x, game.questTarget.y) / 10);
        ctx.font = '800 15px system-ui, sans-serif';
        ctx.fillStyle = '#ffd166';
        ctx.fillText('◆ ' + d + ' m to objective', 32, 238);
      }
    } else {
      ctx.font = '900 19px system-ui, sans-serif';
      ctx.fillStyle = '#ffd166';
      ctx.fillText('✦ Free roam — the vale is yours', 32, 158);
      ctx.font = '600 15px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,247,224,.88)';
      ctx.fillText('Find the remaining crystals and coins!', 32, 184);
    }

    drawCompass(ctx, game);

    // Clock + weather chip under the compass.
    panel(ctx, game.viewW / 2 - 86, 62, 172, 34, 0.66);
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff7e0';
    var dark = OWG.darkness(game.clock);
    var icon = game.raining ? '🌧' : dark > 0.55 ? '☾' : dark > 0.25 ? '☀' : '☀';
    ctx.fillText(icon + ' ' + formatClock(game.clock) + (game.raining ? '  rain' : ''), game.viewW / 2, 80);

    // Minimap, top-right.
    var mw = 248, mh = 186, mx = game.viewW - mw - 16, my = 14;
    drawMap(ctx, game, mx, my, mw, mh, false);
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,247,224,.92)';
    ctx.fillText('AURELIA VALE · Tab = full map', mx + 4, my + mh + 18);

    // Nearest landmark label, bottom-left.
    var near = null, nearD = 1e18;
    OWG.LANDMARKS.forEach(function (lm) {
      var d = OWG.dist(hero.x, hero.y, lm.x, lm.y);
      if (d < nearD) { nearD = d; near = lm; }
    });
    if (near && nearD < 560) {
      panel(ctx, 16, game.viewH - 58, 300, 42, 0.62);
      ctx.font = '900 19px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = near.color;
      ctx.fillText(near.icon + '  ' + near.name, 32, game.viewH - 36);
    }

    // Interaction prompt.
    if (game.prompt) {
      ctx.font = '900 19px system-ui, sans-serif';
      var pw = ctx.measureText(game.prompt).width + 44;
      panel(ctx, game.viewW / 2 - pw / 2, game.viewH - 96, pw, 44, 0.85);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff7e0';
      ctx.fillText(game.prompt, game.viewW / 2, game.viewH - 73);
    }

    // Controls hint, bottom-right.
    ctx.font = '700 14.5px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,247,224,.85)';
    ctx.strokeStyle = 'rgba(10,20,30,.7)';
    ctx.lineWidth = 3.4;
    var hint = game.driving
      ? 'W/S drive · A/D steer · E get out · Tab map · M mute'
      : 'WASD walk · Shift sprint · E interact · Click waypoint · Tab map · M mute';
    ctx.strokeText(hint, game.viewW - 18, game.viewH - 22);
    ctx.fillText(hint, game.viewW - 18, game.viewH - 22);

    // Speedometer while driving.
    if (game.driving) {
      var cx = game.viewW - 108, cy = game.viewH - 118, r = 66;
      ctx.fillStyle = 'rgba(16,30,44,.8)';
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,209,102,.7)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      var frac = OWG.clamp(Math.abs(game.vehicle.speed) / OWG.VEHICLE_MAX_SPEED, 0, 1);
      ctx.strokeStyle = frac > 0.8 ? '#ff6b6b' : '#ffb703';
      ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, r - 13, Math.PI * 0.75, Math.PI * 0.75 + frac * Math.PI * 1.5);
      ctx.stroke();
      ctx.font = '900 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff7e0';
      ctx.fillText(String(Math.round(Math.abs(game.vehicle.speed) / 6)), cx, cy + 2);
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,247,224,.8)';
      ctx.fillText('km/h', cx, cy + 26);
    }

    drawEdgeArrow(ctx, game);
    drawBanner(ctx, game);
  }

  // Golden arrow at the screen edge when the objective is off-screen.
  function drawEdgeArrow(ctx, game) {
    if (!game.questTarget) return;
    var cam = game.camera;
    var sx = game.questTarget.x - cam.x, sy = game.questTarget.y - cam.y;
    if (sx > 40 && sx < game.viewW - 40 && sy > 40 && sy < game.viewH - 40) return;
    var cx = game.viewW / 2, cy = game.viewH / 2;
    var ang = Math.atan2(sy - cy, sx - cx);
    var ex = OWG.clamp(sx, 70, game.viewW - 70);
    var ey = OWG.clamp(sy, 120, game.viewH - 170);
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(ang);
    var pulse = 1 + Math.sin(game.time * 4) * 0.12;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffb703';
    ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(26, 0); ctx.lineTo(-14, 15); ctx.lineTo(-6, 0); ctx.lineTo(-14, -15);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    var hero = game.driving ? game.vehicle : game.player;
    var d = Math.round(OWG.dist(hero.x, hero.y, game.questTarget.x, game.questTarget.y) / 10);
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(60,40,0,.9)'; ctx.lineWidth = 4;
    ctx.strokeText(d + ' m', ex, ey + 38);
    ctx.fillStyle = '#ffd166';
    ctx.fillText(d + ' m', ex, ey + 38);
  }

  // Quest-complete card sliding in at the top centre.
  function drawBanner(ctx, game) {
    var b = game.quests.banner;
    if (!b) return;
    var slide = OWG.clamp(b.t / 0.45, 0, 1);
    var fade = b.t > 4.5 ? OWG.clamp((5.2 - b.t) / 0.7, 0, 1) : 1;
    var w = 640, h = 128;
    var x = game.viewW / 2 - w / 2;
    var y = 116 - (1 - slide) * 150;
    ctx.save();
    ctx.globalAlpha = fade;
    panel(ctx, x, y, w, h, 0.92);
    ctx.textAlign = 'center';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText(b.title, game.viewW / 2, y + 40);
    ctx.font = '600 16.5px system-ui, sans-serif';
    ctx.fillStyle = '#fff7e0';
    wrapText(ctx, b.text, game.viewW / 2, y + 68, w - 70, 21, 2, true);
    ctx.font = '900 17px system-ui, sans-serif';
    ctx.fillStyle = '#57cc99';
    ctx.fillText('Reward: +' + b.reward + ' coins', game.viewW / 2, y + h - 16);
    ctx.restore();
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines, centered) {
    var words = text.split(' ');
    var lines = [];
    var line = '';
    words.forEach(function (word) {
      var test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = test;
    });
    if (line) lines.push(line);
    lines.slice(0, maxLines || 3).forEach(function (l, i) {
      ctx.fillText(l, centered ? x : x, y + i * lineHeight);
    });
  }
  OWG.wrapText = wrapText;

  // ---- full-screen map -------------------------------------------------------
  function drawFullMap(ctx, game) {
    ctx.fillStyle = 'rgba(10,20,32,.72)';
    ctx.fillRect(0, 0, game.viewW, game.viewH);
    var w = 1020, h = 612;
    var x = game.viewW / 2 - w / 2, y = 54;
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('✦  Map of Aurelia Vale  ✦', game.viewW / 2, 38);
    drawMap(ctx, game, x, y, w, h, true);
    // Legend strip.
    ctx.font = '800 16.5px system-ui, sans-serif';
    ctx.fillStyle = '#fff7e0';
    ctx.fillText('▲ you   ◆ objective   - - route   ● landmarks   ·   Tab closes · click sets waypoint',
      game.viewW / 2, y + h + 34);
  }
  OWG.drawFullMap = drawFullMap;

  // ---- title + victory screens -------------------------------------------------
  function drawTitle(ctx, game) {
    // Soft darkening at the edges so the title pops over the live world.
    var grad = ctx.createRadialGradient(
      game.viewW / 2, game.viewH / 2, 240, game.viewW / 2, game.viewH / 2, 780);
    grad.addColorStop(0, 'rgba(10,24,40,.18)');
    grad.addColorStop(1, 'rgba(10,24,40,.66)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, game.viewW, game.viewH);

    ctx.textAlign = 'center';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = 'rgba(60,40,0,.85)'; ctx.lineWidth = 5;
    ctx.strokeText('✦  A N   O P E N   W O R L D   A D V E N T U R E  ✦', game.viewW / 2, 118);
    ctx.fillText('✦  A N   O P E N   W O R L D   A D V E N T U R E  ✦', game.viewW / 2, 118);

    ctx.font = '900 104px Georgia, serif';
    ctx.strokeStyle = 'rgba(40,26,4,.9)'; ctx.lineWidth = 12;
    ctx.strokeText('AURELIA VALE', game.viewW / 2, 224);
    var titleGrad = ctx.createLinearGradient(0, 150, 0, 235);
    titleGrad.addColorStop(0, '#fff3c4');
    titleGrad.addColorStop(0.55, '#ffd166');
    titleGrad.addColorStop(1, '#f08c2e');
    ctx.fillStyle = titleGrad;
    ctx.fillText('AURELIA VALE', game.viewW / 2, 224);

    ctx.font = '700 23px system-ui, sans-serif';
    ctx.fillStyle = '#fff7e0';
    ctx.strokeStyle = 'rgba(10,20,30,.8)'; ctx.lineWidth = 5;
    var sub = 'Cross the whole vale on foot or by buggy — town, lighthouse, shrine, oasis.';
    ctx.strokeText(sub, game.viewW / 2, 272);
    ctx.fillText(sub, game.viewW / 2, 272);

    var lines = [
      'WASD / Arrows — walk        Shift — sprint        E — drive the buggy',
      'Tab — full map        Click — set waypoint        M — mute        P — pause'
    ];
    panel(ctx, game.viewW / 2 - 430, 312, 860, 96, 0.72);
    ctx.font = '800 21px system-ui, sans-serif';
    ctx.fillStyle = '#fff7e0';
    lines.forEach(function (l, i) {
      ctx.fillText(l, game.viewW / 2, 348 + i * 36);
    });

    var pulse = 1 + Math.sin(game.time * 3.2) * 0.035;
    ctx.save();
    ctx.translate(game.viewW / 2, 478);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ffb703';
    roundRect(ctx, -210, -34, 420, 68, 34); ctx.fill();
    ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 3;
    roundRect(ctx, -210, -34, 420, 68, 34); ctx.stroke();
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillStyle = '#4a2f00';
    ctx.textBaseline = 'middle';
    ctx.fillText('▶  Begin the journey', 0, 2);
    ctx.restore();
    ctx.textBaseline = 'alphabetic';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,247,224,.9)';
    ctx.fillText('or press Enter', game.viewW / 2, 548);
  }
  OWG.drawTitle = drawTitle;

  function drawVictory(ctx, game) {
    ctx.fillStyle = 'rgba(10,22,36,.58)';
    ctx.fillRect(0, 0, game.viewW, game.viewH);
    // Confetti.
    for (var i = 0; i < 90; i++) {
      var cx = OWG.hash2(i, 1) * game.viewW;
      var cy = ((OWG.hash2(i, 2) * game.viewH + game.time * (60 + OWG.hash2(i, 3) * 90)) % (game.viewH + 30)) - 15;
      ctx.fillStyle = ['#ffd166', '#ff8fab', '#57cc99', '#4cc9f0', '#c77dff'][i % 5];
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(game.time * 2 + i);
      ctx.fillRect(-6, -3.4, 12, 6.8);
      ctx.restore();
    }
    var w = 680, h = 380, x = game.viewW / 2 - w / 2, y = 150;
    panel(ctx, x, y, w, h, 0.94);
    ctx.textAlign = 'center';
    ctx.font = '900 52px Georgia, serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('✦ The Vale Shines Again ✦', game.viewW / 2, y + 76);
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillStyle = '#fff7e0';
    wrapText(ctx, 'The shrine light burns, the oasis flows, and Harbor Town’s well ' +
      'sparkles. You crossed Aurelia Vale end to end — on foot and by buggy.',
      game.viewW / 2, y + 118, w - 110, 26, 3, true);
    var mins = Math.floor(game.elapsed / 60);
    var secs = Math.floor(game.elapsed % 60);
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('Time  ' + mins + ':' + (secs < 10 ? '0' : '') + secs +
      '      ¢ ' + game.coins + ' coins      ◆ ' + game.crystals + ' / 12 crystals',
      game.viewW / 2, y + 228);
    ctx.fillStyle = '#ffb703';
    roundRect(ctx, game.viewW / 2 - 240, y + 268, 480, 62, 31); ctx.fill();
    ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 3;
    roundRect(ctx, game.viewW / 2 - 240, y + 268, 480, 62, 31); ctx.stroke();
    ctx.font = '900 25px system-ui, sans-serif';
    ctx.fillStyle = '#4a2f00';
    ctx.textBaseline = 'middle';
    ctx.fillText('Keep exploring (Enter)', game.viewW / 2, y + 301);
    ctx.textBaseline = 'alphabetic';
  }
  OWG.drawVictory = drawVictory;

  OWG.drawHud = drawHud;
})();
