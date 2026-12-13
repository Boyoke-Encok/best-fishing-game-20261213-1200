// Emberwater — a dusk fishing tale.
// Cast soft, read the nibble, strike on the plunge, then mind the tension:
// hold to reel, let go when it surges. Coins buy gear, the journal fills,
// and something crowned cruises the deep channel after dark.

import {
  W, H, WATER_Y, DOCK_X, DOCK_Y, paletteAt, drawSky, drawWater, drawReeds,
  drawDock, drawAngler, drawLine, drawBobber, drawRipple, drawFish,
  drawFireflies, drawRain, roundRect,
} from './scene.js';
import {
  SPECIES, SPOTS, BAITS, GEAR, QUESTS, speciesById, rollSpecies, rollWeight,
  lengthCm, coinValue,
} from './species.js';
import {
  drawHud, drawPrompt, drawPowerMeter, drawTensionMeter, drawTitle,
  drawCatchCard, drawJournalShop, drawHelp, drawPaused, drawToast, text,
  shopRows, SHOP_X, SHOP_Y, SHOP_W, SHOP_ROW_H,
} from './hud.js';
import { ensureAudio, setMuted, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

// Deterministic RNG when a seed is asked for (screenshots), lively otherwise.
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = params.has('seed') ? mulberry(Number(params.get('seed')) || 1) : Math.random;
const rand = (lo, hi) => lo + rng() * (hi - lo);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

const state = {
  mode: 'title', // title | aim | charge | castFly | wait | bite | fight | catchShow
  overlay: null, // journal | help | null
  paused: false,
  time: 0,
  day: 1,
  hour: 17.35, // first cast lands in golden light
  weather: 'clear', // clear | breeze | rain
  weatherTimer: 90,
  spotId: 'dock',
  aimX: 860,
  power: 0,
  bobber: { x: 860, y: WATER_Y + 6, dip: 0 },
  castFrom: null,
  castT: 0,
  castToX: 860,
  softLanding: true,
  target: null, // {species, kg, cm, coins, x, y, flip, swim}
  waitTimer: 0,
  nibbleTimer: 0,
  nibbles: 0,
  biteWindow: 0,
  tension: 0,
  distance: 0,
  startDistance: 0,
  surging: false,
  surgeTimer: 0,
  slackTimer: 0,
  reeling: false,
  held: false,
  coins: 25,
  caughtToday: 0,
  caughtTotal: 0,
  haulKg: 0,
  haulCoins: 0,
  journal: {},
  todaySpecies: {},
  todayBestKg: 0,
  todayBestRarity: -1,
  todayNight: false,
  gear: { rod: 0, reel: 0, lantern: 0 },
  baitId: 'worm',
  baitsOwned: ['worm'],
  questIndex: 0,
  questDone: false,
  lastCatch: null,
  catchT: 0,
  toast: null,
  prompt: '',
  promptSub: '',
  promptHot: false,
  ambient: [],
  particles: [],
  ripples: [],
  bubbles: [],
  birdTimer: 4,
  frogTimer: 7,
  reelTickTimer: 0,
  shake: 0,
};

function spot() { return SPOTS.find((s) => s.id === state.spotId); }
function bait() { return BAITS.find((b) => b.id === state.baitId); }
function quest() { return QUESTS[state.questIndex % QUESTS.length]; }
function isNight() { return state.hour < 5.5 || state.hour > 19.5; }

function toast(message) {
  state.toast = { text: message, ttl: 3.2 };
}

function luck() {
  return bait().luck + state.gear.lantern * (isNight() ? 0.22 : 0.06)
    + (state.weather === 'rain' ? 0.12 : 0);
}

function spawnAmbient() {
  state.ambient = [];
  for (let i = 0; i < 10; i++) {
    const species = rollSpecies(state.spotId, state.hour, luck() * 0.5, rng);
    state.ambient.push({
      species,
      x: rand(400, 1240),
      y: WATER_Y + 46 + rng() * 190 * spot().depth + rng() * 40,
      flip: rng() > 0.5 ? 1 : -1,
      speed: rand(14, 42) * (species.shape === 'eel' ? 1.4 : 1),
      len: rand(56, 118) * (species.rarity >= 3 ? 1.35 : 1),
      swim: rng() * 9,
      wobble: rng() * 9,
    });
  }
}

function splash(x, y, count, power) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y,
      vx: rand(-70, 70) * power,
      vy: rand(-230, -60) * power,
      life: rand(0.4, 0.95),
      age: 0,
      r: rand(1.6, 4.2),
    });
  }
  state.ripples.push({ x, y: y + 4, age: 0, strength: Math.min(1.4, power) });
}

function setMode(mode) {
  state.mode = mode;
  state.prompt = '';
  state.promptSub = '';
  state.promptHot = false;
}

// ---- the cast ---------------------------------------------------------------

function sweetSpot() {
  const width = 0.16 + state.gear.rod * 0.045;
  return [0.62 - width / 2, 0.62 + width / 2];
}

function beginCharge() {
  if (state.mode !== 'aim') return;
  setMode('charge');
  state.power = 0;
}

function releaseCast() {
  if (state.mode !== 'charge') return;
  const [lo, hi] = sweetSpot();
  const p = state.power;
  state.softLanding = p >= lo && p <= hi;
  let landX;
  if (state.softLanding) landX = state.aimX;
  else if (p < lo) landX = lerp(430, state.aimX, 0.35 + p * 0.8);
  else landX = Math.min(1210, state.aimX + (p - hi) * 620);
  state.castToX = landX;
  state.castFrom = { x: DOCK_X + 250, y: DOCK_Y - 215 };
  state.castT = 0;
  setMode('castFly');
  sfx.cast();
}

function landBobber() {
  state.bobber.x = state.castToX;
  state.bobber.y = WATER_Y + 6;
  state.bobber.dip = 0;
  splash(state.bobber.x, WATER_Y + 4, state.softLanding ? 10 : 34, state.softLanding ? 0.55 : 1.25);
  sfx.plop();
  const species = rollSpecies(state.spotId, state.hour, luck(), rng);
  const kg = rollWeight(species, rng);
  state.target = {
    species, kg,
    cm: lengthCm(species, kg),
    coins: coinValue(species, kg),
    x: state.bobber.x + rand(-190, 190),
    y: WATER_Y + 78 + rng() * 120 * spot().depth,
    flip: 1, swim: rng() * 9,
  };
  state.nibbles = 0;
  state.nibbleTimer = rand(1.1, 2.2);
  // a soft landing and good bait shorten the wait; a splash spooks the water
  state.waitTimer = rand(3.2, 6.4) / (1 + bait().luck * 0.7) + (state.softLanding ? 0 : 2.6);
  setMode('wait');
  state.prompt = state.softLanding ? 'Soft landing… watch the bobber' : 'Big splash — the shallows scatter';
  state.promptSub = 'Nibbles tease. Strike only when it plunges.';
}

function strike() {
  if (state.mode === 'wait') {
    splash(state.bobber.x, WATER_Y + 4, 16, 0.8);
    sfx.escape();
    toast('Too soon — that was only a nibble. It spooked.');
    endAttempt();
    return;
  }
  if (state.mode !== 'bite') return;
  sfx.strike();
  splash(state.bobber.x, WATER_Y + 4, 42, 1.3);
  state.shake = 5;
  const distM = (state.bobber.x - DOCK_X) / 34;
  state.distance = distM;
  state.startDistance = distM;
  state.tension = 0.34;
  state.surging = false;
  state.surgeTimer = rand(1.6, 3.0);
  state.slackTimer = 0;
  setMode('fight');
  state.prompt = `Hooked: something ${state.target.species.rarity >= 2 ? 'heavy' : 'lively'}!`;
  state.promptSub = '';
}

function endAttempt() {
  state.target = null;
  state.tension = 0;
  state.surging = false;
  setMode('aim');
}

function landFish() {
  const f = state.target;
  const isNew = !state.journal[f.species.id];
  const entry = state.journal[f.species.id] || { count: 0, bestKg: 0 };
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, f.kg);
  state.journal[f.species.id] = entry;
  state.coins += f.coins;
  state.caughtToday += 1;
  state.caughtTotal += 1;
  state.haulKg += f.kg;
  state.haulCoins += f.coins;
  state.todaySpecies[f.species.id] = (state.todaySpecies[f.species.id] || 0) + 1;
  state.todayBestKg = Math.max(state.todayBestKg, f.kg);
  state.todayBestRarity = Math.max(state.todayBestRarity, f.species.rarity);
  if (isNight()) state.todayNight = true;
  state.lastCatch = Object.assign({}, f, { isNew });
  state.catchT = 0;
  setMode('catchShow');
  sfx.catchJingle(f.species.rarity >= 2);
  setTimeout(() => sfx.coin(), 420);
  checkQuest();
}

function questProgress() {
  const q = quest();
  if (q.kind === 'species') return `${state.todaySpecies[q.target] || 0} / ${q.need}`;
  if (q.kind === 'weight') return `best ${state.todayBestKg.toFixed(1)} kg`;
  if (q.kind === 'rarity') return state.todayBestRarity >= q.need ? 'done' : 'not yet';
  if (q.kind === 'count') return `${state.caughtToday} / ${q.need}`;
  if (q.kind === 'night') return state.todayNight ? 'done' : 'wait for dark';
  return '';
}

function questMet() {
  const q = quest();
  if (q.kind === 'species') return (state.todaySpecies[q.target] || 0) >= q.need;
  if (q.kind === 'weight') return state.todayBestKg > q.need;
  if (q.kind === 'rarity') return state.todayBestRarity >= q.need;
  if (q.kind === 'count') return state.caughtToday >= q.need;
  if (q.kind === 'night') return state.todayNight;
  return false;
}

function checkQuest() {
  if (state.questDone || !questMet()) return;
  state.questDone = true;
  state.coins += quest().reward;
  sfx.quest();
  toast(`Quest complete: ${quest().text} (+${quest().reward} coins)`);
}

function newDay() {
  toast(`Day ${state.day} haul: ${state.caughtToday} fish, ${state.haulKg.toFixed(1)} kg, ${state.haulCoins} coins. A new day dawns.`);
  state.day += 1;
  state.caughtToday = 0;
  state.haulKg = 0;
  state.haulCoins = 0;
  state.todaySpecies = {};
  state.todayBestKg = 0;
  state.todayBestRarity = -1;
  state.todayNight = false;
  state.questIndex += 1;
  state.questDone = false;
  spawnAmbient();
}

// ---- update -----------------------------------------------------------------

function update(dt) {
  state.time += dt;
  if (state.toast) {
    state.toast.ttl -= dt;
    if (state.toast.ttl <= 0) state.toast = null;
  }
  if (state.paused || state.overlay) return;

  // clock: a full day in about eighteen minutes of fishing
  const prevHour = state.hour;
  state.hour = (state.hour + dt * (24 / 1080)) % 24;
  if (prevHour > 23 && state.hour < 1) newDay();

  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    state.weatherTimer = rand(70, 150);
    const roll = rng();
    state.weather = roll < 0.55 ? 'clear' : roll < 0.82 ? 'breeze' : 'rain';
    if (state.weather === 'rain') toast('Rain dimples the lake — fish rise to feed.');
    else if (state.weather === 'breeze') toast('A breeze ruffles the surface.');
  }

  updateAmbient(dt);
  updateParticles(dt);
  updateCritterSounds(dt);

  if (params.has('shot')) return; // staged screenshot: hold the moment, ambient life goes on
  switch (state.mode) {
    case 'charge':
      state.power = Math.min(1, state.power + dt / 1.05);
      if (state.power >= 1) releaseCast();
      break;
    case 'castFly': {
      state.castT += dt / 0.85;
      if (state.castT >= 1) landBobber();
      break;
    }
    case 'wait': updateWait(dt); break;
    case 'bite':
      state.biteWindow -= dt;
      state.bobber.dip = 15 + Math.sin(state.time * 26) * 3;
      if (state.target) {
        state.target.x = state.bobber.x + Math.sin(state.time * 9) * 14;
        state.target.y = WATER_Y + 52 + Math.abs(Math.sin(state.time * 7)) * 22;
        state.target.swim += dt * 16;
      }
      if (state.biteWindow <= 0) {
        sfx.escape();
        splash(state.bobber.x, WATER_Y + 4, 20, 0.9);
        toast('It felt the hook and spat the bait. Gone.');
        endAttempt();
      }
      break;
    case 'fight': updateFight(dt); break;
    case 'catchShow':
      state.catchT += dt;
      if (state.catchT > 6) endAttempt();
      break;
    default: break;
  }
  state.shake = Math.max(0, state.shake - dt * 16);
}

function updateWait(dt) {
  const f = state.target;
  state.bobber.dip = Math.max(0, state.bobber.dip - dt * 26);
  if (f) {
    // the interested fish circles in, closer with every nibble
    const orbit = Math.max(26, 150 - state.nibbles * 42);
    const a = state.time * 0.85;
    const gx = state.bobber.x + Math.cos(a) * orbit;
    const gy = WATER_Y + 62 + Math.abs(Math.sin(a)) * 74 * spot().depth;
    f.flip = gx >= f.x ? 1 : -1;
    f.x = lerp(f.x, gx, dt * 1.6);
    f.y = lerp(f.y, gy, dt * 1.6);
    f.swim += dt * 9;
    if (rng() < dt * 0.7) {
      state.bubbles.push({ x: f.x + f.flip * 34, y: f.y - 8, r: rand(2, 4.5), age: 0 });
    }
  }
  state.nibbleTimer -= dt;
  state.waitTimer -= dt;
  if (state.nibbleTimer <= 0 && state.waitTimer > 0.4) {
    state.nibbles += 1;
    state.nibbleTimer = rand(0.9, 1.9);
    state.bobber.dip = 7;
    state.ripples.push({ x: state.bobber.x, y: WATER_Y + 10, age: 0, strength: 0.55 });
    sfx.nibble();
    state.prompt = state.nibbles === 1 ? 'A nibble… not yet' : 'It is tasting the bait…';
  }
  if (state.waitTimer <= 0) {
    state.biteWindow = 0.82 + state.gear.rod * 0.12;
    setMode('bite');
    state.prompt = 'STRIKE!';
    state.promptSub = 'SPACE — now!';
    state.promptHot = true;
    splash(state.bobber.x, WATER_Y + 4, 26, 1.05);
    sfx.strike();
  }
}

function updateFight(dt) {
  const f = state.target;
  const strength = f.species.fight * (0.75 + f.kg / Math.max(1, f.species.maxKg) * 0.7);
  state.reeling = state.held;

  state.surgeTimer -= dt;
  if (!state.surging && state.surgeTimer <= 0) {
    state.surging = true;
    state.surgeTimer = rand(0.85, 1.5) * (0.8 + strength * 0.35);
    sfx.surge();
    splash(f.x, WATER_Y + 4, 18, 0.9);
  } else if (state.surging && state.surgeTimer <= 0) {
    state.surging = false;
    state.surgeTimer = rand(1.7, 3.2) / strength;
  }

  const lineStrength = 1 + state.gear.rod * 0.28;
  if (state.reeling) {
    const gain = (state.surging ? 0.62 : 0.30) * strength / lineStrength;
    state.tension += gain * dt;
    const pull = (1.5 + state.gear.reel * 0.55) * (state.surging ? 0.25 : 1) / (0.7 + strength * 0.55);
    state.distance -= pull * dt;
    state.slackTimer = 0;
    state.reelTickTimer -= dt;
    if (state.reelTickTimer <= 0) {
      state.reelTickTimer = 0.09;
      sfx.reelTick();
    }
  } else {
    state.tension -= (state.surging ? 0.20 : 0.42) * dt;
    if (state.surging) state.distance += 0.55 * strength * dt; // it takes line
    if (state.tension < 0.12) {
      state.slackTimer += dt;
      if (state.slackTimer > 2.4) {
        sfx.escape();
        splash(f.x, WATER_Y + 4, 24, 1);
        toast('Too much slack — it shook the hook free.');
        endAttempt();
        return;
      }
    } else state.slackTimer = 0;
  }
  state.tension = clamp(state.tension, 0, 1.12);

  // the fish fights toward open water, surfacing as it tires
  const progress = 1 - state.distance / Math.max(0.1, state.startDistance);
  const fightX = lerp(state.bobber.x, DOCK_X + 150, clamp(progress, 0, 1))
    + Math.sin(state.time * (state.surging ? 6.5 : 3.2)) * (state.surging ? 46 : 24);
  f.flip = fightX >= f.x ? 1 : -1;
  f.x = lerp(f.x, fightX, dt * 3.2);
  const depth = lerp(WATER_Y + 120 * spot().depth, WATER_Y + 34, clamp(progress, 0, 1));
  f.y = lerp(f.y, depth + Math.sin(state.time * 5.4) * (state.surging ? 20 : 9), dt * 3);
  f.swim += dt * (state.surging ? 22 : 13);
  if (rng() < dt * (state.surging ? 9 : 3)) {
    splash(f.x + rand(-24, 24), WATER_Y + 4, 3, 0.6);
  }
  if (state.tension > 0.8) state.shake = Math.max(state.shake, 2.4);

  if (state.tension >= 1) {
    sfx.snap();
    splash(f.x, WATER_Y + 4, 36, 1.2);
    toast(`The line parted! A ${f.species.name} keeps your ${bait().name.toLowerCase()}.`);
    endAttempt();
    return;
  }
  if (state.distance <= 0.4) landFish();
}

function updateAmbient(dt) {
  for (const fish of state.ambient) {
    fish.swim += dt * 7;
    fish.x += fish.flip * fish.speed * dt;
    fish.y += Math.sin(state.time * 0.9 + fish.wobble) * 7 * dt;
    fish.y = clamp(fish.y, WATER_Y + 34, H - 58);
    if (fish.x > 1300) { fish.x = 1300; fish.flip = -1; }
    if (fish.x < 370) { fish.x = 370; fish.flip = 1; }
    if (rng() < dt * 0.25) {
      state.bubbles.push({ x: fish.x + fish.flip * fish.len * 0.45, y: fish.y - 6, r: rand(1.6, 3.6), age: 0 });
    }
  }
}

function updateParticles(dt) {
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 640 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life && p.y < WATER_Y + 26);
  for (const r of state.ripples) r.age += dt;
  state.ripples = state.ripples.filter((r) => r.age < 1.5);
  for (const b of state.bubbles) {
    b.age += dt;
    b.y -= 34 * dt;
    b.x += Math.sin(state.time * 4 + b.age * 6) * 9 * dt;
  }
  state.bubbles = state.bubbles.filter((b) => b.y > WATER_Y + 8);
  if (state.weather === 'rain' && rng() < dt * 2.2) sfx.rainTick();
}

function updateCritterSounds(dt) {
  state.birdTimer -= dt;
  state.frogTimer -= dt;
  if (state.birdTimer <= 0) {
    state.birdTimer = rand(5, 13);
    if (!isNight() && state.weather !== 'rain') sfx.bird();
  }
  if (state.frogTimer <= 0) {
    state.frogTimer = rand(6, 14);
    if (isNight() || state.spotId === 'reeds') sfx.frog();
  }
}

// ---- render -----------------------------------------------------------------

function clockLabel() {
  const h = Math.floor(state.hour);
  const m = Math.floor((state.hour - h) * 60);
  const names = h < 5 ? 'deep night' : h < 7 ? 'dawn' : h < 11 ? 'morning'
    : h < 15 ? 'midday' : h < 17.5 ? 'afternoon' : h < 19.5 ? 'dusk' : 'night';
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} ${names}`;
}

function hudState() {
  return {
    day: state.day,
    clockLabel: clockLabel(),
    coins: state.coins,
    caughtToday: state.caughtToday,
    caughtTotal: state.caughtTotal,
    haulKg: state.haulKg,
    haulCoins: state.haulCoins,
    spotId: state.spotId,
    weatherLabel: state.weather === 'rain' ? 'Rain — fish are feeding'
      : state.weather === 'breeze' ? 'Breeze on the water' : 'Calm water',
    gearLabel: `${GEAR[0].tiers[state.gear.rod]} · ${GEAR[1].tiers[state.gear.reel]}`,
    baitLabel: bait().name,
    quest: Object.assign({}, quest(), { progress: questProgress(), done: state.questDone }),
    prompt: state.prompt,
    promptSub: state.promptSub,
    promptHot: state.promptHot,
    tension: state.tension,
    surging: state.surging,
    reeling: state.reeling,
    distanceM: state.distance,
    reelProgress: state.startDistance ? clamp(1 - state.distance / state.startDistance, 0, 1) : 0,
    lastCatch: state.lastCatch,
    journal: state.journal,
    journalCount: Object.keys(state.journal).length,
    gear: state.gear,
    overlay: state.overlay,
    baitId: state.baitId,
    baitsOwned: state.baitsOwned,
  };
}

function poseFor() {
  const t = state.time;
  switch (state.mode) {
    case 'charge': return { lean: -0.35 - state.power * 0.4, lift: 0.55 + state.power * 0.45, bend: state.power * 0.35, reeling: false };
    case 'castFly': return { lean: 0.55, lift: 0.25, bend: 0.12, reeling: false };
    case 'fight': return {
      lean: state.surging ? -0.5 : 0.18, lift: 0.34,
      bend: 0.25 + state.tension * 0.75, reeling: state.reeling,
    };
    case 'bite': return { lean: 0.4, lift: 0.6, bend: 0.4, reeling: false };
    case 'catchShow': return { lean: 0.3, lift: 0.85, bend: 0.55, reeling: false };
    default: return { lean: Math.sin(t * 0.8) * 0.08, lift: 0.12 + Math.sin(t * 1.3) * 0.04, bend: 0.06, reeling: false };
  }
}

function bobberPos() {
  if (state.mode === 'castFly') {
    const t = state.castT;
    const x = lerp(state.castFrom.x, state.castToX, t);
    const y = lerp(state.castFrom.y, WATER_Y + 6, t) - Math.sin(t * Math.PI) * 150;
    return { x, y, flying: true };
  }
  return { x: state.bobber.x, y: state.bobber.y, flying: false };
}

function render() {
  const pal = paletteAt(state.hour);
  ctx.save();
  if (state.shake > 0) {
    ctx.translate(rand(-state.shake, state.shake) * 0.6, rand(-state.shake, state.shake) * 0.6);
  }
  drawSky(ctx, pal, state.hour, state.time, state.weather);
  drawWater(ctx, pal, state.time, spot().tint);

  // ambient fish under the surface, dimmer with depth
  for (const fish of state.ambient) {
    const depthT = clamp((fish.y - WATER_Y) / 260, 0, 1);
    drawFish(ctx, fish.species, fish.x, fish.y, {
      len: fish.len, flip: fish.flip, swim: fish.swim,
      alpha: 0.92 - depthT * 0.38,
    });
  }
  // bubbles
  ctx.save();
  ctx.strokeStyle = 'rgba(220,245,255,0.65)';
  ctx.lineWidth = 1.4;
  for (const b of state.bubbles) {
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();

  // the fish that matters
  const f = state.target;
  if (f && (state.mode === 'wait' || state.mode === 'bite' || state.mode === 'fight')) {
    drawFish(ctx, f.species, f.x, f.y, {
      len: clamp(96 + f.kg * 15, 96, 240), flip: f.flip, swim: f.swim,
      glow: f.species.rarity >= 3 ? 0.65 : 0,
      angle: state.mode === 'fight' && state.surging ? Math.sin(state.time * 8) * 0.18 : 0,
    });
  }
  if (state.mode === 'catchShow' && state.lastCatch) drawLeapingCatch();

  drawReeds(ctx, pal, state.time, state.spotId);
  for (const r of state.ripples) drawRipple(ctx, r.x, r.y, r.age, r.strength);
  drawDock(ctx, pal, state.time, state.gear.lantern);
  const rod = drawAngler(ctx, pal, state.time, poseFor(), state.gear.rod);

  drawLineAndBobber(rod);
  drawAimMark();
  drawParticles();
  drawRain(ctx, state.time, state.weather === 'rain' ? 1 : 0);
  drawFireflies(ctx, state.time, pal.night);
  ctx.restore();

  const hs = hudState();
  if (state.mode !== 'title') drawHud(ctx, hs);
  if (state.mode === 'charge') drawPowerMeter(ctx, state.power, sweetSpot());
  if (state.mode === 'fight') drawTensionMeter(ctx, hs);
  if (state.mode === 'catchShow') drawCatchCard(ctx, hs, state.time);
  drawPrompt(ctx, hs, state.time);
  drawToast(ctx, state.toast);
  if (state.mode === 'title') drawTitle(ctx, hs, state.time);
  if (state.overlay === 'journal') drawJournalShop(ctx, hs, state.time);
  if (state.overlay === 'help') drawHelp(ctx);
  if (state.paused) drawPaused(ctx);
}

function drawLeapingCatch() {
  const f = state.lastCatch;
  const t = clamp(state.catchT / 1.15, 0, 1);
  // arc from the water beside the dock up to the angler's hands, then held high
  const x = lerp(DOCK_X + 190, DOCK_X + 128, t);
  const y = lerp(WATER_Y - 6, DOCK_Y - 196, t) - Math.sin(t * Math.PI) * 120
    + (t >= 1 ? Math.sin(state.time * 7) * 5 : 0);
  drawFish(ctx, f.species, x, y, {
    len: clamp(150 + f.kg * 20, 150, 280),
    swim: state.time * 11,
    glow: f.species.rarity >= 3 ? 0.9 : 0.25,
    angle: lerp(-0.7, 0.12, t) + (t >= 1 ? Math.sin(state.time * 7) * 0.1 : 0),
  });
  state.leapPos = { x: x + 60, y: y - 8 };
  if (t < 0.5 && rng() < 0.7) splash(x, WATER_Y + 2, 2, 0.7);
}

function drawLineAndBobber(rod) {
  const inWater = ['wait', 'bite'].includes(state.mode);
  if (state.mode === 'castFly') {
    const b = bobberPos();
    drawLine(ctx, rod, b.x, b.y, 0.25, state.time);
    drawBobber(ctx, b.x, b.y, 0, state.time);
  } else if (inWater) {
    const dip = state.bobber.dip;
    drawLine(ctx, rod, state.bobber.x, state.bobber.y + dip - 18, state.mode === 'bite' ? 0.85 : 0.18, state.time);
    drawBobber(ctx, state.bobber.x, state.bobber.y, dip, state.time);
    if (state.mode === 'bite') {
      // shrinking strike ring around the bobber
      const frac = clamp(state.biteWindow / 0.95, 0, 1);
      ctx.save();
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(state.bobber.x, state.bobber.y - 8, 34 + (1 - frac) * 26, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
      ctx.stroke();
      text(ctx, '!', state.bobber.x, state.bobber.y - 66, 44, '#ffd76a', 'center', 800);
      ctx.restore();
    }
  } else if (state.mode === 'fight' && state.target) {
    const f = state.target;
    drawLine(ctx, rod, f.x + f.flip * clamp(96 + f.kg * 15, 96, 240) * 0.48, f.y - 4,
      state.tension, state.time);
  } else if (state.mode === 'catchShow' && state.leapPos) {
    drawLine(ctx, rod, state.leapPos.x, state.leapPos.y, 0.55, state.time);
  } else if (state.mode === 'aim' || state.mode === 'charge') {
    // lure dangling from the tip, ready
    const sway = Math.sin(state.time * 2.1) * 7;
    drawLine(ctx, rod, rod.tipX + sway, rod.tipY + 52, 0.05, state.time);
    drawBobber(ctx, rod.tipX + sway, rod.tipY + 58, 0, state.time);
  }
}

function drawAimMark() {
  if (state.mode !== 'aim' && state.mode !== 'charge') return;
  const x = state.aimX;
  const pulse = 1 + Math.sin(state.time * 4) * 0.08;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,217,138,0.95)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, WATER_Y + 10, 44 * pulse, 11 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,138,0.45)';
  ctx.beginPath();
  ctx.ellipse(x, WATER_Y + 10, 70 * pulse, 17 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([5, 7]);
  ctx.beginPath();
  ctx.moveTo(x, WATER_Y - 54);
  ctx.lineTo(x, WATER_Y + 4);
  ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, `${((x - DOCK_X) / 34).toFixed(0)} m`, x, WATER_Y - 68, 16, '#ffe9bd', 'center', 800);
  ctx.restore();
}

function drawParticles() {
  ctx.save();
  for (const p of state.particles) {
    ctx.globalAlpha = clamp(1 - p.age / p.life, 0, 1) * 0.9;
    ctx.fillStyle = '#eaf7ff';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---- input ------------------------------------------------------------------

function pressAction() {
  ensureAudio();
  if (state.overlay || state.paused) return;
  if (state.mode === 'title') {
    setMode('aim');
    toast('Aim with the mouse. Hold SPACE to charge your cast.');
    return;
  }
  if (state.mode === 'aim') beginCharge();
  else if (state.mode === 'wait' || state.mode === 'bite') strike();
  else if (state.mode === 'catchShow' && state.catchT > 0.7) endAttempt();
}

function releaseAction() {
  if (state.mode === 'charge') releaseCast();
}

function setSpot(id) {
  if (state.spotId === id) return;
  if (['wait', 'bite', 'fight', 'castFly'].includes(state.mode)) {
    toast('Finish this cast before moving spots.');
    return;
  }
  state.spotId = id;
  spawnAmbient();
  toast(`${spot().name} — ${spot().blurb}`);
  sfx.plop();
}

function buyRow(row) {
  if (row.kind === 'bait') {
    if (state.baitsOwned.includes(row.id)) {
      state.baitId = row.id;
      toast(`${BAITS.find((b) => b.id === row.id).name} tied on.`);
      sfx.buy();
      return;
    }
    if (state.coins < row.cost) { sfx.denied(); toast('Not enough coins for that bait yet.'); return; }
    state.coins -= row.cost;
    state.baitsOwned.push(row.id);
    state.baitId = row.id;
    sfx.buy();
    toast(`${BAITS.find((b) => b.id === row.id).name} bought and tied on.`);
    return;
  }
  const gear = GEAR.find((g) => g.id === row.id);
  const tier = state.gear[row.id];
  if (tier >= gear.tiers.length - 1) return;
  const cost = gear.costs[tier + 1];
  if (state.coins < cost) { sfx.denied(); toast(`Need ${cost} coins for the ${gear.tiers[tier + 1]}.`); return; }
  state.coins -= cost;
  state.gear[row.id] += 1;
  sfx.buy();
  toast(`${gear.tiers[tier + 1]} — ${gear.blurb}`);
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * W,
    y: (event.clientY - rect.top) / rect.height * H,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const pos = canvasPos(event);
  const maxAim = 1060 + state.gear.rod * 70;
  state.aimX = clamp(pos.x, 470, maxAim);
});
canvas.addEventListener('mousedown', (event) => {
  ensureAudio();
  const pos = canvasPos(event);
  if (state.overlay === 'journal') {
    const rows = shopRows(hudState());
    rows.forEach((row, i) => {
      const y = SHOP_Y + 72 + i * SHOP_ROW_H;
      if (pos.x > SHOP_X + 20 && pos.x < SHOP_X + SHOP_W - 20 && pos.y > y && pos.y < y + SHOP_ROW_H - 10) {
        buyRow(row);
      }
    });
    return;
  }
  if (state.overlay || state.paused) return;
  // spot tabs
  const spotW = 118;
  let hitSpot = false;
  SPOTS.forEach((s, i) => {
    const sx = W - 18 - (SPOTS.length - i) * (spotW + 8);
    if (pos.x > sx && pos.x < sx + spotW && pos.y > 16 && pos.y < 52) {
      setSpot(s.id);
      hitSpot = true;
    }
  });
  if (hitSpot) return;
  state.held = true;
  pressAction();
});
window.addEventListener('mouseup', () => {
  if (state.held) releaseAction();
  state.held = false;
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === ' ') {
    event.preventDefault();
    if (!event.repeat) {
      state.held = true;
      pressAction();
    }
    return;
  }
  if (key === 'arrowleft' || key === 'a') state.aimX = clamp(state.aimX - 26, 470, 1200);
  else if (key === 'arrowright' || key === 'd') state.aimX = clamp(state.aimX + 26, 470, 1060 + state.gear.rod * 70);
  else if (key === '1') setSpot('dock');
  else if (key === '2') setSpot('reeds');
  else if (key === '3') setSpot('deep');
  else if (key === 'j' || key === 'b') {
    state.overlay = state.overlay === 'journal' ? null : 'journal';
    ensureAudio();
  } else if (key === 'h') state.overlay = state.overlay === 'help' ? null : 'help';
  else if (key === 'p') state.paused = !state.paused;
  else if (key === 'm') toast(setMuted(!isMuted()) ? 'Sound off.' : 'Sound on.');
  else if (key === 'escape') {
    state.overlay = null;
    state.paused = false;
  } else if (key === 'r' && (state.paused || state.mode === 'aim')) {
    state.hour = 17.35;
    state.paused = false;
    endAttempt();
    newDay();
  }
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') {
    state.held = false;
    releaseAction();
  }
});

// ---- screenshot presets: real game states, staged for the camera ------------

function stageShot(name) {
  state.hour = 18.15;
  state.weather = 'clear';
  state.coins = 184;
  state.day = 3;
  state.gear = { rod: 1, reel: 1, lantern: 1 };
  state.baitId = 'shrimp';
  state.baitsOwned = ['worm', 'shrimp'];
  state.journal = {
    minnow: { count: 6, bestKg: 0.19 }, perch: { count: 9, bestKg: 1.42 },
    bream: { count: 4, bestKg: 2.1 }, trout: { count: 3, bestKg: 1.86 },
    koi: { count: 2, bestKg: 3.2 }, pike: { count: 2, bestKg: 5.4 },
    catfish: { count: 1, bestKg: 6.8 },
  };
  state.caughtTotal = 27;
  state.caughtToday = 6;
  state.haulKg = 11.4;
  state.haulCoins = 212;
  state.todaySpecies = { perch: 3 };
  state.questIndex = 1;
  state.todayBestKg = 3.2;
  spawnAmbient();

  if (name === 'cover') {
    const species = speciesById('arowana');
    state.lastCatch = {
      species, kg: 3.42, cm: lengthCm(species, 3.42),
      coins: coinValue(species, 3.42), isNew: true,
    };
    state.journal.arowana = { count: 1, bestKg: 3.42 };
    state.caughtTotal = 28;
    state.caughtToday = 7;
    state.haulKg = 14.8;
    state.haulCoins = 212 + state.lastCatch.coins;
    state.coins += state.lastCatch.coins;
    setMode('catchShow');
    state.catchT = 1.25;
    splash(DOCK_X + 190, WATER_Y + 4, 30, 1.1);
  } else if (name === 'reel') {
    state.spotId = 'deep';
    state.hour = 19.05;
    spawnAmbient();
    const species = speciesById('sturgeon');
    state.target = {
      species, kg: 9.6, cm: lengthCm(species, 9.6), coins: coinValue(species, 9.6),
      x: 760, y: WATER_Y + 74, flip: 1, swim: 2.2,
    };
    state.bobber.x = 880;
    state.distance = 7.4;
    state.startDistance = 19;
    state.tension = 0.71;
    state.surging = true;
    state.reeling = false;
    setMode('fight');
    state.prompt = 'Hooked: something heavy!';
    splash(760, WATER_Y + 4, 26, 1.1);
  } else if (name === 'bite') {
    state.spotId = 'reeds';
    state.hour = 17.6;
    spawnAmbient();
    const species = speciesById('koi');
    state.target = {
      species, kg: 2.9, cm: lengthCm(species, 2.9), coins: coinValue(species, 2.9),
      x: 872, y: WATER_Y + 58, flip: -1, swim: 4.1,
    };
    state.bobber.x = 900;
    state.bobber.dip = 14;
    state.biteWindow = 0.62;
    setMode('bite');
    state.prompt = 'STRIKE!';
    state.promptSub = 'SPACE — now!';
    state.promptHot = true;
    splash(900, WATER_Y + 4, 24, 1.0);
  } else if (name === 'log') {
    setMode('aim');
    state.overlay = 'journal';
  } else if (name === 'aim') {
    setMode('aim');
    state.aimX = 920;
    state.prompt = '';
  }
}

// ---- boot -------------------------------------------------------------------

spawnAmbient();
const shot = params.get('shot');
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
