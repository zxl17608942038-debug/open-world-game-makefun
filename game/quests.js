// quests.js — the story route across Aurelia Vale. Six quests chain the
// landmarks together: meet the elder, carry her letter to the lighthouse,
// gather sun crystals, offer them at the shrine, fetch oasis water, and
// bring it home. The golden marker, the minimap route line and the HUD
// objective all read from the quest state defined here.
(function () {
  'use strict';
  var OWG = (window.OWG = window.OWG || {});

  // type 'visit' completes inside `radius` of the target point.
  // type 'collect' completes when the crystal counter reaches `need`.
  var QUESTS = [
    {
      title: 'A Letter for the Keeper',
      text: 'Elder Mara is waiting by the Harbor Town plaza. Go and hear her out.',
      type: 'visit', x: 950, y: 2520, radius: 90, reward: 10,
      doneText: 'Mara presses a sealed letter into your hand. “For the lighthouse keeper — before the storm season.”'
    },
    {
      title: 'A Letter for the Keeper',
      text: 'Deliver Mara’s letter to Gullwing Lighthouse, down the coast road.',
      type: 'visit', x: 500, y: 3060, radius: 110, reward: 40,
      doneText: 'The keeper reads, smiles, and points at the darkening shrine light. “The vale needs its sun crystals back.”'
    },
    {
      title: 'Five Sun Crystals',
      text: 'Collect 5 glowing sun crystals scattered across the vale. The buggy makes it quicker — press E beside it.',
      type: 'collect', need: 5, reward: 60,
      doneText: 'Five crystals hum warm in your pack. The shrine is calling.'
    },
    {
      title: 'The Shrine Light',
      text: 'Carry the crystals north to Snowpeak Shrine, past Pinewood Camp.',
      type: 'visit', x: 1950, y: 560, radius: 120, reward: 80,
      doneText: 'The shrine flares gold. Somewhere far east, the oasis spring begins to stir.'
    },
    {
      title: 'Water of Sunspire',
      text: 'Cross the vale to Sunspire Oasis and fill the shrine flask at the spring.',
      type: 'visit', x: 4080, y: 2520, radius: 150, reward: 80,
      doneText: 'The flask fills with water that sparkles like morning. One last road: home.'
    },
    {
      title: 'Home to Harbor Town',
      text: 'Bring the oasis water back to Elder Mara in Harbor Town.',
      type: 'visit', x: 950, y: 2520, radius: 100, reward: 120,
      doneText: 'Mara pours the water into the town well. By evening, every lamp in Harbor Town burns a little brighter.'
    }
  ];
  OWG.QUESTS = QUESTS;

  function createQuestState() {
    return {
      index: 0,               // current quest
      banner: null,           // {title, text, t} completion card on screen
      finished: false,
      startedAt: 0
    };
  }
  OWG.createQuestState = createQuestState;

  function currentQuest(qs) {
    return qs.index < QUESTS.length ? QUESTS[qs.index] : null;
  }
  OWG.currentQuest = currentQuest;

  // Where the golden marker points. For the collect quest it points at the
  // nearest remaining crystal.
  function questTarget(qs, world, px, py) {
    var q = currentQuest(qs);
    if (!q) return null;
    if (q.type === 'visit') return { x: q.x, y: q.y, label: q.title };
    var best = null, bestD = 1e18;
    world.crystals.forEach(function (c) {
      if (c.taken) return;
      var d = OWG.dist(px, py, c.x, c.y);
      if (d < bestD) { bestD = d; best = c; }
    });
    return best ? { x: best.x, y: best.y, label: 'Sun crystal' } : null;
  }
  OWG.questTarget = questTarget;

  // Called every frame by main.js. Advances the chain when the objective is
  // met and returns an event describing what happened (or null).
  function updateQuests(qs, game) {
    if (qs.banner) {
      qs.banner.t += game.dt;
      if (qs.banner.t > 5.2) qs.banner = null;
    }
    var q = currentQuest(qs);
    if (!q || qs.finished) return null;
    var hero = game.driving ? game.vehicle : game.player;
    var met = false;
    if (q.type === 'visit') {
      met = OWG.dist(hero.x, hero.y, q.x, q.y) < q.radius;
    } else if (q.type === 'collect') {
      met = game.crystals >= q.need;
    }
    if (!met) return null;

    game.coins += q.reward;
    qs.index++;
    var last = qs.index >= QUESTS.length;
    qs.banner = {
      title: last ? '✦ The Vale Shines Again ✦' : 'Quest complete!',
      text: q.doneText,
      reward: q.reward,
      t: 0
    };
    if (last) qs.finished = true;
    return { completed: q, finished: last };
  }
  OWG.updateQuests = updateQuests;
})();
