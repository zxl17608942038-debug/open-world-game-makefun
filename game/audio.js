// audio.js — every sound is synthesized with WebAudio: pickup chimes, the
// quest fanfare, the buggy engine, birdsong and rain. No audio files.
(function () {
  'use strict';
  var OWG = (window.OWG = window.OWG || {});

  var ctx = null;
  var master = null;
  var muted = false;
  var engineOsc = null;
  var engineGain = null;
  var rainGain = null;

  // Browsers only allow audio after a user gesture; main.js calls this on
  // the first click or key press.
  function initAudio() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
  }
  OWG.initAudio = initAudio;

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.5;
    return muted;
  }
  OWG.toggleMute = toggleMute;
  OWG.isMuted = function () { return muted; };

  function tone(freq, dur, type, vol, when, slideTo) {
    if (!ctx) return;
    var t = ctx.currentTime + (when || 0);
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol || 0.2, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  OWG.sfxCoin = function () { tone(1318, 0.12, 'square', 0.08); tone(1760, 0.2, 'square', 0.08, 0.07); };
  OWG.sfxCrystal = function () {
    tone(1568, 0.25, 'sine', 0.16); tone(2093, 0.3, 'sine', 0.14, 0.08);
    tone(2637, 0.4, 'sine', 0.1, 0.16);
  };
  OWG.sfxQuestDone = function () {
    [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.32, 'triangle', 0.2, i * 0.11); });
    tone(1319, 0.55, 'triangle', 0.16, 0.46);
  };
  OWG.sfxNewQuest = function () { tone(784, 0.16, 'triangle', 0.14); tone(988, 0.24, 'triangle', 0.14, 0.1); };
  OWG.sfxEnterVehicle = function () { tone(220, 0.14, 'square', 0.1, 0, 330); tone(440, 0.12, 'square', 0.07, 0.12); };
  OWG.sfxExitVehicle = function () { tone(330, 0.14, 'square', 0.09, 0, 196); };
  OWG.sfxBump = function () { tone(90, 0.12, 'sine', 0.22, 0, 55); };
  OWG.sfxWin = function () {
    [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach(function (f, i) {
      tone(f, 0.4, 'triangle', 0.2, i * 0.16);
    });
  };
  OWG.sfxBird = function () {
    var base = 2400 + Math.random() * 900;
    tone(base, 0.09, 'sine', 0.035, 0, base * 1.3);
    tone(base * 1.15, 0.08, 'sine', 0.03, 0.13, base * 0.9);
  };

  // The buggy engine: a low sawtooth whose pitch follows the throttle.
  function setEngine(on, speedFrac) {
    if (!ctx) return;
    if (on && !engineOsc) {
      engineOsc = ctx.createOscillator();
      engineGain = ctx.createGain();
      var filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 520;
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 62;
      engineGain.gain.value = 0.045;
      engineOsc.connect(filter); filter.connect(engineGain); engineGain.connect(master);
      engineOsc.start();
    }
    if (engineOsc) {
      engineOsc.frequency.setTargetAtTime(62 + speedFrac * 130, ctx.currentTime, 0.08);
      engineGain.gain.setTargetAtTime(on ? 0.04 + speedFrac * 0.035 : 0, ctx.currentTime, 0.1);
      if (!on) {
        var osc = engineOsc;
        setTimeout(function () { try { osc.stop(); } catch (e) { /* already stopped */ } }, 350);
        engineOsc = null; engineGain = null;
      }
    }
  }
  OWG.setEngine = setEngine;

  // Filtered noise for rain showers.
  function setRain(on) {
    if (!ctx) return;
    if (on && !rainGain) {
      var len = ctx.sampleRate * 2;
      var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      var src = ctx.createBufferSource();
      src.buffer = buffer; src.loop = true;
      var filter = ctx.createBiquadFilter();
      filter.type = 'bandpass'; filter.frequency.value = 1400; filter.Q.value = 0.4;
      rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      src.connect(filter); filter.connect(rainGain); rainGain.connect(master);
      src.start();
    }
    if (rainGain) rainGain.gain.setTargetAtTime(on ? 0.05 : 0, ctx.currentTime, 0.8);
  }
  OWG.setRain = setRain;
})();
