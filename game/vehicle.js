// vehicle.js — the little red buggy parked by the Harbor Town plaza.
// Press E beside it to climb in; W/S throttle and brake, A/D steer.
// It crosses the whole vale in about a minute on the dirt roads.
(function () {
  'use strict';
  var OWG = (window.OWG = window.OWG || {});

  function createVehicle(x, y) {
    return {
      x: x, y: y,
      angle: -0.5,     // heading, radians (0 = east)
      speed: 0,        // px per second along heading
      steerVis: 0,     // smoothed front-wheel angle for drawing
      wheelSpin: 0,
      radius: 26,
      dust: []         // dust puffs kicked up behind the wheels
    };
  }
  OWG.createVehicle = createVehicle;

  var MAX_SPEED = 600;
  var MAX_REVERSE = -190;

  // input: {throttle: -1..1, steer: -1..1}
  function updateVehicle(vehicle, world, input, dt, onBump) {
    var ground = OWG.groundSpeedFactor(vehicle.x, vehicle.y);
    var accel = input.throttle > 0 ? 330 : input.throttle < 0 ? (vehicle.speed > 8 ? -560 : -240) : 0;
    vehicle.speed += accel * dt * (0.55 + ground * 0.45);
    // Rolling drag + soft top speed that depends on the surface.
    var top = MAX_SPEED * ground;
    vehicle.speed -= vehicle.speed * 0.55 * dt;
    if (vehicle.speed > top) vehicle.speed = Math.max(top, vehicle.speed - 420 * dt);
    if (vehicle.speed < MAX_REVERSE) vehicle.speed = MAX_REVERSE;
    if (Math.abs(vehicle.speed) < 2 && input.throttle === 0) vehicle.speed = 0;

    // Steering bites harder at speed, and flips in reverse like a real car.
    var steerAuthority = OWG.clamp(Math.abs(vehicle.speed) / 240, 0, 1.15);
    vehicle.angle += input.steer * 2.15 * steerAuthority * dt * (vehicle.speed < 0 ? -1 : 1);
    vehicle.steerVis += (input.steer * 0.5 - vehicle.steerVis) * Math.min(1, dt * 9);
    vehicle.wheelSpin += (vehicle.speed / 13) * dt;

    var nx = vehicle.x + Math.cos(vehicle.angle) * vehicle.speed * dt;
    var ny = vehicle.y + Math.sin(vehicle.angle) * vehicle.speed * dt;
    var blocked = false;
    if (!OWG.isWater(nx, vehicle.y)) vehicle.x = nx; else blocked = true;
    if (!OWG.isWater(vehicle.x, ny)) vehicle.y = ny; else blocked = true;
    var beforeX = vehicle.x, beforeY = vehicle.y;
    OWG.collide(world, vehicle, vehicle.radius);
    if (OWG.dist(beforeX, beforeY, vehicle.x, vehicle.y) > 2.5) blocked = true;
    if (blocked && Math.abs(vehicle.speed) > 130 && onBump) onBump();
    if (blocked) vehicle.speed *= 0.35;

    // Dust while moving fast, more off-road.
    if (Math.abs(vehicle.speed) > 150 && Math.random() < dt * 26) {
      var back = vehicle.angle + Math.PI;
      vehicle.dust.push({
        x: vehicle.x + Math.cos(back) * 30 + (Math.random() - 0.5) * 22,
        y: vehicle.y + Math.sin(back) * 30 + (Math.random() - 0.5) * 22,
        r: 6 + Math.random() * 8, t: 0, life: 0.8 + Math.random() * 0.5
      });
    }
    for (var i = vehicle.dust.length - 1; i >= 0; i--) {
      var d = vehicle.dust[i];
      d.t += dt; d.r += 26 * dt; d.y -= 12 * dt;
      if (d.t > d.life) vehicle.dust.splice(i, 1);
    }
  }
  OWG.updateVehicle = updateVehicle;
  OWG.VEHICLE_MAX_SPEED = MAX_SPEED;
})();
