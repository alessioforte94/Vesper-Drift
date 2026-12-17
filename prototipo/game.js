'use strict';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');
const W = 480;
const H = 270;
const STEP = 1 / 60;
const campaignRoute = ['gola', 'cantiere', 'cintura'];
const stageNames = { gola: 'Gola di Rame', cantiere: 'Cantiere di Marea', cintura: 'Cintura di Vetro' };
const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const smooth = (value) => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};
const RAY_TICK_STEPS = 48;
const RAY_STEPS = 5 * RAY_TICK_STEPS;
const RAY_DAMAGE = 7;
const PLASMA_CHARGE = .42;
const PLASMA_CYCLE = .82;
const SHIELD_DISCHARGE = .62;
const DOCK_RAIL_Y = 15;
const DOCK_DECK_Y = 247;
const DOCK_VENT_OUTLET = DOCK_DECK_Y - 34;
const dockWakeLanes = [56, 83, 110, 137, 164, 191, 218];
const dockArmor = [
  { points: [[-25, -18], [6, -20], [23, -12], [20, 0], [-23, 0]], vx: 40, vy: -35, spin: .8 },
  { points: [[-23, 0], [20, 0], [24, 13], [5, 23], [-23, 19]], vx: -22, vy: 19, spin: -.9 }
];
const sentryGateLanes = [55, 82, 109, 136, 163, 190, 217];
const shieldTestAngles = [-.78, .65, 0, Math.PI];
const droneRails = [
  [-6, -6, -1], [-9, 6, 1], [1, -6, -1], [-2, 6, 1], [5, 0, 0]
];
const practiceTargets = [
  { role: 'turret', x: 329, y: 92 },
  { role: 'carrier', x: 377, y: 141 },
  { role: 'skimmer', x: 341, y: 194 }
];
const reducedEffects = matchMedia('(prefers-reduced-motion: reduce)').matches;

const ships = [
  { name: 'Rondine', frames: ['player1', 'player2', 'player3'], width: 38, height: 31 },
  { name: 'Saetta B · Petrolio', frames: ['saetta-b'], width: 48, height: 16 },
  { name: 'Scintilla', frames: ['ship'], width: 36, height: 24 }
];
const specials = {
  missile: { name: 'Missili', glyph: 'M', color: '#ffcb81' },
  ray: { name: 'Raggio', glyph: 'R', color: '#b5c4ff' },
  wave: { name: 'Onda', glyph: 'O', color: '#efb1ff' },
  bomb: { name: 'Plasma', glyph: 'B', color: '#ffc080' },
  swarm: { name: 'Droni', glyph: 'A', color: '#c4b8ff' },
  shield: { name: 'Scudo', glyph: 'S', color: '#9effdd' },
  repair: { name: 'Riparazione', glyph: 'H', color: '#b8f1ff' },
  rate: { name: 'Cadenza', glyph: 'V', color: '#ffb578' },
  double: { name: 'Doppio', glyph: 'D', color: '#71e6ff' },
  fan: { name: 'Ventaglio', glyph: 'F', color: '#71e6ff' },
  ion: { name: 'Ioni', glyph: 'I', color: '#71e6ff' },
  seeker: { name: 'Laser a ricerca', glyph: 'L', color: '#a9dbff' },
  burst: { name: 'Cariche a frammentazione', glyph: 'C', color: '#ffac81' },
  ricochet: { name: 'Rimbalzo', glyph: 'R', color: '#e5c091' },
  life: { name: 'Vita extra', glyph: '+', color: '#ffdd83' }
};
const arsenal = ['missile', 'ray', 'wave', 'bomb', 'swarm'];
const baseModules = ['double', 'fan', 'ion', 'seeker', 'burst', 'ricochet'];
const augmentIcons = new Map([
  ['seeker', null], ['burst', null], ['ricochet', null]
]);
const balance = {
  gola: { boss: [220, 285], hull: [8, 10, 15, 11, 27], speed: 1, interval: 1 },
  cantiere: { boss: [290, 365], hull: [15, 18, 24, 19, 39], speed: 1.07, interval: .83 },
  cintura: { boss: [365, 450], hull: [23, 26, 34, 28, 54], speed: 1.12, interval: .70 }
};
const armorClasses = {
  drift: 0, dive: 1, turret: 2, skimmer: 3, carrier: 4, welder: 1,
  forge: 2, wraith: 3, guard: 4, viper: 1, scale: 2
};
const baseChassis = () => ({
  shield: 0, rate: 0, special: 'missile',
  ammo: { missile: 1, ray: 0, wave: 0, bomb: 0, swarm: 0 },
  modules: Object.fromEntries(baseModules.map((type) => [type, 0]))
});
const stockButtons = new Map();
const roles = {
  drift: { hp: 6, speed: 67, sprite: 'enemy1' },
  dive: { hp: 7, speed: 78, sprite: 'enemy3' },
  turret: { hp: 13, speed: 48, sprite: 'enemy5', points: 150 },
  skimmer: { hp: 7, speed: 94, sprite: 'enemy2', points: 125 },
  carrier: { hp: 24, speed: 42, sprite: 'enemy4', points: 250 },
  welder: { hp: 9, speed: 82, sprite: 'enemy2', points: 135 },
  forge: { hp: 15, speed: 57, sprite: 'enemy5', points: 175 },
  wraith: { hp: 10, speed: 102, sprite: 'enemy3', points: 150 },
  guard: { hp: 19, speed: 49, sprite: 'enemy4', points: 200 },
  viper: { hp: 8, speed: 83, sprite: 'serpe-vipera', points: 140 },
  scale: { hp: 16, speed: 58, sprite: 'serpe-scudo', points: 200 }
};
const dockFleets = {
  patrol: { light: 'dock-patrol', heavy: 'dock-shuttle', lightColor: '#9ae9d8' },
  works: { light: 'dock-welder', heavy: 'dock-forge', lightColor: '#ffac62' },
  guard: { light: 'dock-wraith', heavy: 'dock-guard', lightColor: '#dea8ff' }
};

const art = {};
const artRegions = {};
const crystalBlendCanvas = document.createElement('canvas');
const crystalBlendContext = crystalBlendCanvas.getContext('2d');
const mutatedSegments = [];
const smokeTextures = new Map();
const lightTextures = new Map();
const lastPose = new WeakMap();
const movingLayers = ['enemies', 'bolts', 'hostile', 'pickups', 'particles', 'effects', 'explosions', 'reactive'];
const pickupRegions = {
  shield: ['pickup-status', 107, 189, 346, 339],
  repair: ['pickup-status', 659, 199, 315, 314],
  life: ['pickup-status', 1181, 223, 355, 261],
  rate: ['pickup-status', 1720, 242, 355, 237],
  double: ['pickup-armamenti', 137, 126, 190, 173],
  fan: ['pickup-armamenti', 478, 125, 267, 178],
  ion: ['pickup-armamenti', 855, 136, 270, 145],
  missile: ['pickup-armamenti', 95, 452, 268, 268],
  ray: ['pickup-armamenti', 468, 452, 275, 268],
  wave: ['pickup-armamenti', 856, 452, 265, 268],
  bomb: ['pickup-armamenti', 1236, 452, 272, 268],
  swarm: ['pickup-armamenti', 1619, 452, 265, 268]
};
const sentryPorts = [[-33, -13], [-37, 2], [-33, 17]];
const sentryWearMarks = [[15, -20], [26, 13], [-14, 20], [35, -4]];
const dockWearMarks = [[13, -12], [-26, 14], [30, 13], [-35, -5]];
const armorPlates = [
  { points: [[-9, -18], [13, -17], [25, -5], [20, 2], [-1, -3]], vx: 51, vy: -42, spin: .95 },
  { points: [[-2, 4], [19, 5], [21, 14], [10, 23], [-11, 20]], vx: -35, vy: 15, spin: -1.25 }
];
const requested = [
  ...new Set(gola.sectors.map((sector) => sector.backdrop)), cantiere.backdrop, 'cantiere-interno',
  'dock-fleet', 'bacino-mobile', 'bacino-braccio', 'cantiere-ostacoli', 'saetta-moduli', 'sentinella-corazzata',
  ...new Set(cintura.sectors.map((sector) => sector.backdrop)), 'cintura-creature', 'serpe-mutata',
  'pickup-status', 'pickup-armamenti', 'saetta-transito',
  ...ships.flatMap((ship) => ship.frames),
  ...Object.values(roles).map((role) => role.sprite).filter((name) => name.startsWith('enemy')),
  ...Array.from({ length: 5 }, (_, i) => 'explosion' + (i + 1))
];
const keyboard = new Set();
const pointers = new Map();
const held = (code) => keyboard.has(code) || [...pointers.values()].some((p) => p.code === code);
const controls = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyX', 'KeyQ', 'KeyE', ...arsenal.map((_, i) => 'Digit' + (i + 1))]);

let mode = 'loading';
let selected = 1;
let selectedLevel = 'gola';
let campaignSelected = true;
let state = null;
let specialPressed = false;
let accumulator = 0;
let gameAudio;

function showCard(label, title, copy, action) {
  $('overlay-label').textContent = label;
  $('overlay-title').textContent = title;
  $('overlay-copy').textContent = copy;
  $('start').textContent = action;
  $('overlay').hidden = false;
}

function resetInput() {
  keyboard.clear();
  pointers.clear();
  specialPressed = false;
  document.querySelectorAll('.touch .active').forEach((button) => button.classList.remove('active'));
}

function launch(practice = false, { level = selectedLevel, campaign = false, intro = false, carry = null } = {}) {
  if (mode === 'loading') return;
  resetInput();
  accumulator = 0;
  state = {
    ship: carry?.ship ?? ships[selected], sector: practice ? 2 : 0, practice, campaign, level: practice ? 'gola' : level,
    transitStyle: carry?.transitStyle ?? $('transit-style').value,
    x: 85, y: 135, lives: 3, health: 3, score: 0, ...baseChassis(),
    time: 0, next: 0, gun: 0, invincible: 0, ray: null, pulse: 0,
    bolts: [], hostile: [], enemies: [], pickups: [], explosions: [], effects: [], particles: [], reactive: [],
    salvage: [], fireCount: 0, triggerAt: 0,
    droneLaunch: null, plasmaLaunch: null, fxSeed: 637, pickupPressure: 0,
    pitch: 0, thrust: 0, shieldTestIndex: 0,
    boss: null, bossArrived: false, notice: '', noticeTime: 0
  };
  if (practice) {
    state.time = gola.sectors[state.sector].start + 8;
    state.special = 'bomb';
    for (const type of arsenal) state.ammo[type] = 9;
    state.targets = practiceTargets.map((slot) => ({ ...slot, respawnAt: state.time }));
    for (const [type, x, y] of [['shield', 209, 82], ['seeker', 179, 132],
      ['burst', 239, 170], ['ricochet', 185, 210]]) {
      state.pickups.push({ x, y, type, demo: true });
    }
    refreshPracticeTargets(state);
  } else if (state.level === 'cantiere') {
    state.gates = cantiere.gates.map((gate) => ({ ...gate, contacted: false }));
    state.hazards = cantiere.hazards.map((hazard) => ({ ...hazard }));
    state.modules.double = 1;
    state.lives = 4;
    state.shield = 1;
  } else if (state.level === 'cintura') {
    state.modules.double = 1;
    state.lives = 4;
    state.shield = 1;
  }
  if (carry) {
    for (const key of ['lives', 'health', 'shield', 'rate', 'score', 'special']) state[key] = carry[key];
    state.ammo = { ...carry.ammo };
    state.modules = { ...carry.modules };
    state.salvage = pendingSalvage(carry).map(({ type }, i) => ({ type, at: 1.2 + i * 1.65 }));
  }
  if (intro && !practice) state.cinematic = { kind: 'arrival', age: 0 };
  mode = 'playing';
  $('overlay').hidden = true;
  $('hud').hidden = false;
  $('arsenal').hidden = false;
  $('preview-boss').hidden = !practice;
  $('test-shield').hidden = !practice;
  $('test-damage').hidden = !practice;
  $('pause').disabled = false;
  $('pause').textContent = 'Pausa';
  document.querySelector('h1').textContent = stageNames[state.level];
  document.activeElement?.blur();
  announceSector(practice ? 'Poligono · Munizioni illimitate' :
    state.level === 'cantiere' ? cantiere.zones[0].name :
      state.level === 'cintura' ? 'Gallerie di cristallo' : gola.sectors[0].name, 2.2);
  updateHud();
  if (state.cinematic) showFlightHud(false);
}

function showFlightHud(visible) {
  $('hud').hidden = !visible;
  $('arsenal').hidden = !visible;
  $('sector-banner').hidden = !visible;
}

function beginSortie() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (Audio) {
    gameAudio ??= new Audio();
    gameAudio.resume().catch(() => {});
  }
  launch(false, { level: campaignSelected ? campaignRoute[0] : selectedLevel,
    campaign: campaignSelected, intro: true });
}

function previewTransit(style) {
  launch(true);
  state.ship = ships[1];
  state.modules = Object.fromEntries(baseModules.map((type) => [type, 2]));
  state.shield = 2;
  state.rate = 2;
  state.transitStyle = style;
  state.transitDemo = true;
  state.cinematic = { kind: 'departure', age: 0 };
  for (const id of ['preview-boss', 'test-shield', 'test-damage']) $(id).hidden = true;
  showFlightHud(false);
}

function pause() {
  if (mode === 'paused') {
    resetInput();
    gameAudio?.resume().catch(() => {});
    accumulator = 0;
    mode = 'playing';
    $('overlay').hidden = true;
    $('pause').textContent = 'Pausa';
    document.activeElement?.blur();
  } else if (mode === 'playing') {
    resetInput();
    gameAudio?.suspend().catch(() => {});
    mode = 'paused';
    $('pause').textContent = 'Riprendi';
    showCard(state.practice ? 'PROVA SPECIALI' : 'SORTITA IN SOSPESO', 'In pausa',
      'La navicella è al sicuro finché riprendi.', 'Riprendi');
  }
}

function finish(won) {
  mode = 'ended';
  resetInput();
  $('pause').disabled = true;
  $('pause').textContent = 'Pausa';
  const dock = state.level === 'cantiere';
  const serpent = state.level === 'cintura';
  const title = won ? (state.campaign ? 'Campagna completata' :
    dock ? 'Bacino attraversato' : serpent ? 'Cintura attraversata' : 'Gola attraversata') : 'Navicella perduta';
  const result = dock ? 'Bacino mobile abbattuto · ' +
    (state.transportDown ? 'Trasporto intercettato' : 'Trasporto sfuggito') : serpent ?
    'Serpe di Vetro abbattuta' : 'Sentinella corazzata abbattuta';
  showCard(won ? 'FINE SORTITA' : 'GAME OVER', title, (won ? result + ' · ' : 'Punti raccolti · ') + state.score,
    state.practice ? 'Riprova nel poligono' : state.campaign ? 'Ricomincia la campagna' : 'Riprova');
  $('sector-banner').hidden = true;
}

function announceSector(label, duration) {
  state.bannerUntil = state.time + duration;
  $('sector-banner').textContent = label;
  $('sector-banner').hidden = false;
}

function updateHud() {
  $('lives').textContent = state.lives;
  $('health').textContent = state.health + '/3 · ' + state.shield;
  $('rate').textContent = '×' + (1 + state.rate * .22).toFixed(2).replace('.', ',');
  for (const [type, button] of stockButtons) {
    const stock = state.practice ? '∞' : String(state.ammo[type]);
    if (button.lastElementChild.textContent !== stock) button.lastElementChild.textContent = stock;
    const label = specials[type].name + ' ' + stock;
    if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
    const active = String(state.special === type);
    if (button.getAttribute('aria-pressed') !== active) button.setAttribute('aria-pressed', active);
    const empty = String(state.ammo[type] === 0);
    if (button.dataset.empty !== empty) button.dataset.empty = empty;
  }
  $('score').textContent = String(state.score).padStart(5, '0');
  const hudBoss = ['dock', 'serpent'].includes(state.boss?.kind) ? state.boss : null;
  $('dock-health').hidden = !hudBoss;
  if (hudBoss) {
    const health = Math.round(hudBoss.hp / hudBoss.max * 100) + '%';
    if ($('dock-health-value').textContent !== health) $('dock-health-value').textContent = health;
  }
  const phase = state.level === 'cintura' ? (state.boss ? 'Serpe di Vetro · ' + state.boss.phase + '/2' :
    state.clearAt !== undefined ? 'Livello completato' : cintura.sectors[state.sector].name) :
    state.level === 'cantiere' ? (state.boss ? 'Bacino mobile · ' + state.boss.phase + '/2' :
    state.clearAt !== undefined ? 'Livello completato' : cantiere.zones[state.sector].name) :
    state.clearAt !== undefined ? 'Livello completato' :
    state.boss ? 'Sentinella · ' + state.boss.phase + '/2' :
    state.practice ? 'Prova speciali' : gola.sectors[state.sector].name;
  if ($('phase').textContent !== phase) $('phase').textContent = phase;
}

function chooseSpecial(type) {
  if (mode === 'playing' && !state.cinematic) {
    state.special = type;
    updateHud();
  }
}

function cycleSpecial(direction) {
  const index = arsenal.indexOf(state.special);
  for (let step = 1; step <= arsenal.length; step++) {
    const type = arsenal[(index + step * direction + arsenal.length) % arsenal.length];
    if (state.ammo[type] > 0) {
      chooseSpecial(type);
      return;
    }
  }
}

function spawn(event) {
  if (event.pickup) {
    state.pickups.push({ x: W + 12, y: event.y, type: event.pickup });
    return;
  }
  const spec = roles[event.role];
  const tuning = balance[state.level];
  const max = state.practice ? spec.hp : tuning.hull[armorClasses[event.role]];
  const pace = state.practice ? 1 : tuning.interval;
  const fleet = state.level === 'cantiere' ? dockFleets[cantiere.zones[state.sector].faction] : null;
  const heavy = ['carrier', 'turret', 'forge', 'guard'].includes(event.role);
  state.enemies.push({
    x: W + 18, y: event.y, base: event.y, role: event.role, age: 0, vy: 0,
    hp: max, max, speed: spec.speed * (state.practice ? 1 : tuning.speed),
    sprite: fleet ? (heavy ? fleet.heavy : fleet.light) : spec.sprite,
    fleet, heavy, pace, drop: event.drop, transport: event.transport, pending: 1.05 * pace
  });
}

function refreshPracticeTargets(s) {
  for (const slot of s.targets) {
    if (slot.respawnAt > s.time) continue;
    spawn(slot);
    const enemy = s.enemies.at(-1);
    enemy.x = slot.x;
    enemy.slot = slot;
    slot.respawnAt = Infinity;
  }
}

function aimedShot(x, y, speed, offset = 0, style = 'orb') {
  const angle = Math.atan2(state.y - y, state.x - x) + offset;
  state.hostile.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, style, age: 0 });
}

function moveEnemy(enemy, dt) {
  enemy.age += dt;
  const age = enemy.age;
  const previousY = enemy.y;
  let speed = enemy.speed;
  if (enemy.role === 'viper' || enemy.role === 'scale') {
    const armored = enemy.role === 'scale';
    const pursuit = armored ? 0 : clamp(state.y - enemy.base, -51, 51) * smooth((age - .25) / 1.38);
    enemy.track = (enemy.track ?? 0) + (pursuit - (enemy.track ?? 0)) * (1 - Math.exp(-3.4 * dt));
    enemy.y = enemy.base + enemy.track + Math.sin(age * (armored ? 2.6 : 4.1)) * (armored ? 14 : 29) * smooth(age / .55);
    if (armored) speed *= 1 - .63 * smooth((age - 1) / .55) * (1 - smooth((age - 2.7) / .55));
  } else if (enemy.role === 'drift') {
    enemy.y = enemy.base + Math.sin(age * 3.65) * 23 * smooth(age / .55);
  } else if (enemy.role === 'dive') {
    const commitment = smooth((age - 1.2) / .95);
    const targetSpeed = clamp((state.y - enemy.y) * 2.6, -84, 84) * (1 - commitment);
    enemy.vy += (targetSpeed - enemy.vy) * (1 - Math.exp(-5 * dt));
    enemy.y = clamp(enemy.y + enemy.vy * dt, 44, H - 31);
    speed += 46 * commitment;
  } else if (enemy.role === 'turret') {
    const brake = smooth((age - 1.1) / .65) * (1 - smooth((age - 3.25) / .9));
    speed *= 1 - .93 * brake;
    enemy.y = enemy.base + Math.sin(age * 1.7) * 5;
  } else if (enemy.role === 'skimmer') {
    const inward = enemy.base < H / 2 ? 1 : -1;
    enemy.y = enemy.base + inward * 61 * smooth((age - .1) / 1.8) * (1 - smooth((age - 2.45) / 2));
    speed += 16 * smooth((age - 2) / 1.1);
  } else if (enemy.role === 'welder' || enemy.role === 'wraith') {
    const inward = enemy.base < H / 2 ? 1 : -1;
    const sweep = smooth((age - .45) / 1.15) - smooth((age - 2.45) / 1.2);
    enemy.y = enemy.base + inward * (enemy.role === 'wraith' ? 78 : 49) * sweep;
    speed += 25 * smooth((age - 2) / .7);
  } else {
    enemy.y = enemy.base + Math.sin(age * 2.05) * 18 * smooth(age / .45);
  }
  enemy.x -= speed * dt;
  const bank = clamp((previousY - enemy.y) / dt / 420, -.22, .22);
  enemy.bank = (enemy.bank ?? 0) + (bank - (enemy.bank ?? 0)) * (1 - Math.exp(-8 * dt));
  if (enemy.age >= enemy.pending && enemy.x > state.x + 28 && enemy.x < W - 6) {
    if (enemy.role === 'viper' || enemy.role === 'scale') {
      if (enemy.role === 'viper') aimedShot(enemy.x - 12, enemy.y, 111, 0, 'venom');
      else for (const offset of [-.24, .24]) aimedShot(enemy.x - 12, enemy.y, 121, offset, 'scale');
      enemy.pending += (enemy.role === 'viper' ? 1.7 : 2.35) * enemy.pace;
      return;
    }
    sparks(state, enemy.x - 12, enemy.y, 4, enemy.fleet?.lightColor ?? '#faac6e', -1, 50);
    if (enemy.role === 'drift') {
      state.hostile.push({ x: enemy.x - 12, y: enemy.y, vx: -123, vy: 0, style: 'orb', age: 0 });
      enemy.pending += 2.45 * enemy.pace;
    } else if (enemy.role === 'dive') {
      aimedShot(enemy.x - 12, enemy.y, 174, 0, 'needle');
      enemy.pending += 1.7 * enemy.pace;
    } else if (enemy.role === 'turret') {
      for (const offset of [-.35, 0, .35]) aimedShot(enemy.x - 12, enemy.y, 88, offset, 'seed');
      enemy.pending += 1.6 * enemy.pace;
    } else if (enemy.role === 'skimmer') {
      const direction = enemy.base < H / 2 ? 1 : -1;
      state.hostile.push({
        x: enemy.x - 12, y: enemy.y, vx: -145, vy: direction * 44,
        curve: direction * 62, style: 'spark', age: 0
      });
      enemy.pending += 1.42 * enemy.pace;
    } else if (enemy.role === 'welder' || enemy.role === 'wraith') {
      for (const offset of [-.13, .13]) {
        aimedShot(enemy.x - 12, enemy.y, enemy.role === 'wraith' ? 166 : 131, offset, 'needle');
      }
      enemy.pending += 2 * enemy.pace;
    } else if (enemy.role === 'forge' || enemy.role === 'guard') {
      for (const offset of [-.31, 0, .31]) aimedShot(enemy.x - 14, enemy.y, 116, offset, 'seed');
      enemy.pending += 2.3 * enemy.pace;
    } else {
      for (const vy of [-44, 44]) {
        state.hostile.push({ x: enemy.x - 14, y: enemy.y, vx: -69, vy, style: 'orb', age: 0 });
      }
      enemy.pending += 1.95 * enemy.pace;
    }
  }
}

function moveBoss(dt) {
  const boss = state.boss;
  if (boss.kind === 'serpent') {
    moveSerpent(boss, dt);
    return;
  }
  if ((boss.wear ?? 0) > .3 && !boss.preview && boss.hp > 0) {
    boss.smokeDelay = (boss.smokeDelay ?? 0) - dt;
    if (boss.smokeDelay <= 0) {
      const critical = boss.wear > .76;
      boss.smokeDelay = critical ? .12 : .31;
      emitSmoke(state, boss.x + 14, boss.y - 13, critical && !reducedEffects ? 3 : 1);
      if (critical) sparks(state, boss.x + 14, boss.y - 13, 3, '#ffc281', 0, 68);
    }
  }
  if (boss.kind === 'dock') {
    moveDockBoss(boss, dt);
    return;
  }
  boss.age += dt;
  boss.phaseAge += dt;
  if (boss.preview) {
    if (boss.phase === 1 && boss.phaseAge >= .85) exposeSentryCore(boss);
    return;
  }
  boss.windup -= dt;
  boss.x = Math.max(409, W + 52 - boss.age * 70);
  moveCannonRig(boss, boss.attack === 'gate' && boss.windup <= 1.11, dt);
  const second = boss.phase === 2;
  const movement = Math.min(1, boss.phaseAge / 1.25);
  const destination = 137 + Math.sin(boss.phaseAge * (second ? 1.15 : .84)) * (second ? 62 : 34);
  boss.y = boss.entryY + (destination - boss.entryY) * movement;
  if (boss.attack === 'lance' && boss.windup > .72) boss.lanceTarget = { x: state.x, y: state.y };
  if (boss.windup > 0) return;

  if (boss.attack === 'gate') {
    if (!fireBossSalvo(boss, dt)) return;
    boss.attack = 'cross';
    boss.windup = 1.85;
  } else if (boss.attack === 'cross') {
    for (const [index, offset] of [[0, -.19], [0, .05], [2, -.05], [2, .19]]) {
      const [x, y] = sentryPorts[index];
      aimedShot(boss.x + x, boss.y + y, 143, offset, 'needle');
    }
    boss.attack = 'lance';
    boss.windup = 1.62;
  } else if (boss.attack === 'lance') {
    const [dx, dy] = sentryPorts[1];
    const x = boss.x + dx;
    const y = boss.y + dy;
    const target = boss.lanceTarget ?? state;
    const aim = Math.atan2(target.y - y, target.x - x);
    for (const spread of second ? [-.095, 0, .095] : [0]) {
      state.hostile.push({ x, y, vx: Math.cos(aim + spread) * 250,
        vy: Math.sin(aim + spread) * 250, style: 'lance', age: 0 });
    }
    sparks(state, x, y, 15, '#ffe1a0', -1, 125);
    boss.attack = second ? 'gate' : 'fan';
    boss.gateIndex = ((boss.gateIndex ?? 0) + 1) % 3;
    boss.windup = second ? 1.7 : 1.78;
  } else {
    const center = clamp(Math.atan2(state.y - boss.y, Math.max(45, boss.x - state.x)), -.47, .47);
    for (const [index, offset] of [[0, -.41], [0, -.20], [1, 0], [2, .20], [2, .41]]) {
      const [x, y] = sentryPorts[index];
      const angle = center + offset;
      state.hostile.push({ x: boss.x + x, y: boss.y + y, vx: -99 * Math.cos(angle), vy: 99 * Math.sin(angle), style: 'seed', age: 0 });
    }
    boss.attack = 'lance';
    boss.windup = 2.25;
  }
}

function moveDockBoss(boss, dt) {
  boss.age += dt;
  boss.phaseAge = (boss.phaseAge ?? 0) + dt;
  boss.windup -= dt;
  moveCannonRig(boss, boss.attack === 'wake' && boss.windup <= 1.11, dt);
  const second = boss.phase === 2;
  const sweep = second ? smooth(boss.phaseAge / 1.5) : 0;
  boss.x = Math.max(394 - 24 * sweep, 548 - boss.age * 67);
  boss.y = 137 + Math.sin(boss.age * .84) * (31 + 16 * sweep) * smooth((boss.age - 1.7) / 1.1);
  if (boss.windup > 0) return;
  if (boss.attack === 'mines') {
    for (const [i, sign] of (second ? [-1, 0, 1] : [-1, 1]).entries()) {
      const { x, y } = dockArmMuzzle(boss, sign || boss.firingSide || 1);
      state.hostile.push({ x, y, vx: -110 - i * 10, vy: sign * 36, style: 'mine', age: 0,
        fuse: 1.16 + i * .23, fragments: second ? 7 : 5 });
      sparks(state, x, y, 8, '#aaffdc', -1, 72);
    }
    boss.attack = 'arms';
    boss.windup = second ? 2.2 : 2.5;
  } else if (boss.attack === 'arms') {
    for (const sign of dockFiringArms(boss)) {
      const { x, y } = dockArmMuzzle(boss, sign);
      sparks(state, x, y, 14, '#ffc58f', -1, 92);
      const spread = second ? [-.34, -.12, .12, .34] : [-.23, .05, .28];
      for (const offset of spread) aimedShot(x, y, second ? 157 : 141, offset, 'needle');
    }
    boss.attack = 'wake';
    boss.windup = second ? 1.85 : 2.65;
  } else {
    if (!fireBossSalvo(boss, dt)) return;
    boss.safeLane = second ? ({ 83: 137, 137: 191, 191: 83 })[boss.safeLane] :
      boss.safeLane === 83 ? 191 : 83;
    if (second) boss.firingSide *= -1;
    boss.attack = 'mines';
    boss.windup = second ? 1.65 : 2.15;
  }
}

function salvoCannons(boss) {
  const dock = boss.kind === 'dock';
  const lanes = dock ? dockWakeLanes : sentryGateLanes;
  const firing = dock ? lanes.filter((y) => !dockLaneIsSafe(boss, y)) : gateLanes(boss);
  const muzzle = dock ? -42 : -31;
  const spacing = dock ? 8 : 7;
  return lanes.map((lane, index) => {
    const y = boss.y + (index - 3) * spacing;
    return { index, x: boss.x + muzzle, y, angle: Math.atan2(lane - y, 85 - boss.x - muzzle),
      firing: firing.includes(lane) };
  });
}

function cannonTip(cannon, length) {
  return { x: cannon.x + Math.cos(cannon.angle) * length, y: cannon.y + Math.sin(cannon.angle) * length };
}

function drawSalvoCannons(boss) {
  const dock = boss.kind === 'dock';
  const rig = boss.cannonRig ?? 0;
  const charge = boss.salvo ? 1 : smooth((1.06 - boss.windup) / 1.06);
  for (const cannon of salvoCannons(boss)) {
    ctx.save();
    ctx.translate(cannon.x, cannon.y);
    ctx.rotate(cannon.angle);
    const recoilAge = boss.age - (boss.cannonFiredAt?.[cannon.index] ?? -1);
    const recoil = recoilAge < .19 ? 3.8 * (1 - smooth(recoilAge / .19)) : 0;
    const tip = 4 + rig * (cannon.firing ? 18 : 6) - recoil;
    const metal = dock ? ['#182c35', '#698595', '#a8b8b8'] : ['#32272a', '#9d6242', '#d2a27a'];
    const tube = ctx.createLinearGradient(0, -2.6, 0, 2.6);
    tube.addColorStop(0, metal[2]);
    tube.addColorStop(.33, metal[1]);
    tube.addColorStop(1, metal[0]);
    ctx.save();
    ctx.beginPath();
    ctx.rect(1, -3.4, 25, 6.8);
    ctx.clip();
    ctx.translate(tip, 0);
    ctx.fillStyle = tube;
    tracePlate([[-23, -2], [-5, -2], [-4, -2.8], [-1, -2.8], [0, -1.5], [0, 1.5], [-1, 2.8], [-4, 2.8], [-5, 2], [-23, 2]]);
    ctx.fill();
    ctx.fillStyle = metal[0];
    ctx.fillRect(-9, -2.4, 2, 4.8);
    ctx.fillRect(-2, -.8, 2, 1.6);
    if (recoilAge < .11) drawDockLamp(1, 0, 7, 2.8, '#ffe3a2', (1 - recoilAge / .11) * .95);
    ctx.restore();
    tracePlate([[-6, -2.5], [-3, -3.3], [3, -3.3], [5, -2], [5, 2], [3, 3.3], [-3, 3.3], [-6, 2.5]]);
    ctx.fillStyle = metal[0];
    ctx.fill();
    ctx.strokeStyle = metal[1];
    ctx.lineWidth = .65;
    ctx.stroke();
    drawDockLamp(-1, 0, 2.2, 1, cannon.firing && rig > .05 ? '#ffb46e' : '#9fffe0', .28 + rig * (.27 + charge * .33));
    ctx.restore();
  }
}

function moveCannonRig(boss, deploying, dt) {
  const extension = boss.cannonRig ?? 0;
  boss.cannonRig = clamp(extension + dt * (deploying ? 1.55 : -1.95), 0, 1);
}

function fireBossSalvo(boss, dt) {
  const firing = salvoCannons(boss).filter((cannon) => cannon.firing);
  const interval = boss.kind === 'dock' && boss.phase === 2 ? .14 : .18;
  boss.salvo ??= { since: 0, next: 0 };
  const salvo = boss.salvo;
  salvo.since += dt;
  if (salvo.next < firing.length && salvo.since >= salvo.next * interval) {
    const cannon = firing[salvo.next++];
    const tip = cannonTip(cannon, 22);
    (boss.cannonFiredAt ??= {})[cannon.index] = boss.age;
    const speed = boss.kind === 'dock' && boss.phase === 2 ? 171 : 148;
    sparks(state, tip.x, tip.y, 8, '#ffd1a0', -1, 69);
    state.hostile.push({ ...tip, vx: Math.cos(cannon.angle) * speed,
      vy: Math.sin(cannon.angle) * speed, style: 'spark', age: 0 });
  }
  if (salvo.next < firing.length || salvo.since < firing.length * interval + .18) return false;
  boss.salvo = null;
  return true;
}

function dockFiringArms(boss) {
  return boss.phase === 2 ? [boss.firingSide] : [-1, 1];
}

function dockCharge(boss) {
  const duration = boss.attack === 'wake' ? 1.15 : .86;
  return smooth((duration - boss.windup) / duration);
}

const serpentPatterns = {
  1: ['venom', 'bite', 'scale', 'tail', 'spines'],
  2: ['tail', 'venom', 'bite', 'spines', 'scale', 'bite']
};
const serpentAttackTimes = {
  venom: { windup: 1.12, action: .52, recovery: .72 },
  scale: { windup: 1.14, action: .58, recovery: .78 },
  spines: { windup: 1.36, action: .68, recovery: .72 },
  bite: { windup: 1.85, action: .86, recovery: 1 },
  tail: { windup: 2.12, action: 1.05, recovery: 1.05 }
};

function serpentPose(boss) {
  const attack = boss.attack;
  const { windup, action, recovery } = serpentAttackTimes[attack];
  const charge = smooth(boss.attackAge / windup);
  const strike = clamp((boss.attackAge - windup) / action, 0, 1);
  const release = smooth((boss.attackAge - windup - action) / recovery);
  const baseX = Math.max(386, 538 - boss.age * 85);
  const extension = smooth(strike / .53) * (1 - smooth((strike - .62) / .38));
  const recoil = attack === 'bite' ? (charge * 33 - (baseX + 25) * extension) * (1 - release) : 0;
  const hover = 133 + Math.sin(boss.age * 1.16) * 17;
  const aim = attack === 'bite' ? smooth(boss.attackAge / (windup * .62)) * (1 - release) : 0;
  const tailAim = attack === 'tail' ? charge * (1 - release) : 0;
  const tailTarget = boss.markY ?? hover;
  boss.x = baseX + recoil;
  boss.y = hover + ((boss.markY ?? hover) - hover) * aim;
  boss.parts = [];
  for (let i = 0; i < 15; i++) {
    const fraction = (i + 1) / 15;
    const sweep = attack === 'tail' ? extension * fraction ** 1.55 : 0;
    const bunch = attack === 'tail' ? charge * (1 - extension) * (1 - release) : 0;
    const coil = (Math.sin(fraction * 12) * bunch * 26 + (tailTarget - hover) * tailAim * .55) * fraction;
    const naturalY = boss.y + Math.sin(boss.age * 3.2 - fraction * 6.4) * (12 + 11 * fraction);
    const sweepY = tailTarget + Math.sin(fraction * Math.PI) * 15 * (1 - fraction);
    const depth = smooth(sweep / .73);
    const restingX = boss.x + 20 + (112 - 55 * bunch) * fraction - recoil * fraction * .74;
    boss.parts.push({
      x: restingX - (boss.x + 144 - 55 * bunch) * sweep,
      y: naturalY + coil + (sweepY - naturalY - coil) * depth,
      size: 32 - 17 * fraction + (attack === 'bite' ? Math.max(0, 1 - fraction * 2.8) * charge * 11 * (1 - strike) : 0)
    });
  }
}

function serpentContact(boss, x, y) {
  const { windup, action } = serpentAttackTimes[boss.attack];
  if (boss.attackAge < windup || boss.attackAge >= windup + action) return null;
  if (boss.attack === 'bite') {
    const head = { x: boss.x - 12, y: boss.y };
    return ((head.x - x) / 31) ** 2 + ((head.y - y) / 17) ** 2 <= 1 ? head : null;
  }
  if (boss.attack !== 'tail') return null;
  const tail = boss.parts.slice(-8);
  for (let i = 1; i < tail.length; i++) {
    const a = tail[i - 1];
    const b = tail[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const point = { x: a.x + dx * t, y: a.y + dy * t };
    if (Math.hypot(x - point.x, y - point.y) <= 5 + (a.size + (b.size - a.size) * t) * .33) return point;
  }
  return null;
}

function moveSerpent(boss, dt) {
  boss.age += dt;
  boss.phaseAge += dt;
  boss.attackAge += dt;
  const config = serpentAttackTimes[boss.attack];
  if (boss.attackAge < config.windup * .42) boss.markY = state.y;
  serpentPose(boss);
  if (boss.attackAge >= config.windup * .38 && boss.attackAge < config.windup &&
      Math.floor(boss.attackAge * 13) !== Math.floor((boss.attackAge - dt) * 13)) {
    if (boss.attack === 'bite') sparks(state, boss.x + 13, boss.y + 8, 3, '#e3b18a', -1, 49);
    if (boss.attack === 'tail') {
      const tip = boss.parts.at(-1);
      sparks(state, Math.min(W - 4, tip.x), tip.y, 4, '#dac89d', -1, 59);
    }
  }
  if (boss.attackAge >= config.windup && !boss.released) {
    boss.released = true;
    if (['venom', 'scale', 'spines'].includes(boss.attack)) releaseSerpentShot(boss);
  }
  if (boss.phase === 2 && boss.attack === 'venom' && boss.released &&
      boss.attackAge >= config.windup + .29 && !boss.secondSpit) {
    boss.secondSpit = true;
    releaseSerpentShot(boss);
  }
  if (boss.attackAge < config.windup + config.action + config.recovery) return;
  const cycle = serpentPatterns[boss.phase];
  boss.attackIndex = (boss.attackIndex + 1) % cycle.length;
  boss.attack = cycle[boss.attackIndex];
  boss.attackAge = 0;
  boss.released = false;
  boss.secondSpit = false;
  boss.markY = state.y;
}

function releaseSerpentShot(boss) {
  if (boss.attack === 'venom') {
    for (const angle of [-.22, 0, .22]) {
      aimedShot(boss.x - 26, boss.y + 3, 112, angle, 'venom');
    }
    sparks(state, boss.x - 26, boss.y + 3, 10, '#a3b85e', -1, 62);
  } else if (boss.attack === 'spines') {
    const direction = (boss.markY ?? boss.y) > boss.y ? 1 : -1;
    for (const [i, index] of [1, 3, 5, 7, 9].entries()) {
      const part = boss.parts[index];
      state.hostile.push({ x: Math.min(W - 9, part.x), y: part.y,
        vx: -126 - i * 4, vy: direction * (20 + i * 10), curve: direction * (25 + i * 12), style: 'scale', age: 0 });
      sparks(state, Math.min(W - 5, part.x), part.y - 5, 4, '#e8c19a', 0, 59);
    }
  } else {
    const side = boss.markY < boss.y ? -1 : 1;
    for (const [index, angle] of [-.27, -.12, .05, .24, .39].entries()) {
      const part = boss.parts[index * 2];
      state.hostile.push({ x: Math.min(W - 8, part.x), y: part.y,
        vx: -128 + index * 6, vy: angle * 176 * side, age: 0, style: 'scale' });
    }
  }
}

function enrageSerpent(boss) {
  boss.phase = 2;
  boss.phaseAge = 0;
  boss.hp = boss.max = balance.cintura.boss[1];
  boss.attackIndex = 0;
  boss.attack = serpentPatterns[2][0];
  boss.attackAge = -.65;
  boss.released = false;
  boss.secondSpit = false;
  boss.moltOrigin = { x: boss.x, y: boss.y };
  state.hostile.length = 0;
  sparks(state, boss.x, boss.y, 24, '#aaab76', 0, 87);
  announceSector('La Serpe muta', 1.9);
}

function dockArmAngle(boss) {
  return .07 * Math.sin(boss.age * 2) - (boss.attack === 'arms' ? dockCharge(boss) * .18 : 0);
}

function dockArmMuzzle(boss, sign) {
  const angle = dockArmAngle(boss);
  return { x: boss.x + 39 - 84 * Math.cos(angle) - 5 * Math.sin(angle),
    y: boss.y + sign * (23 - 84 * Math.sin(angle) + 5 * Math.cos(angle)) };
}

function dockLaneIsSafe(boss, y) {
  return Math.abs(y - boss.safeLane) < 33;
}

function gateLanes(boss) {
  const gap = [136, 82, 190][boss.gateIndex];
  return sentryGateLanes.filter((y) => Math.abs(y - gap) > 27);
}

function damageTarget(target, damage, impactX = target.x - 16, impactY = target.y) {
  if (target.kind === 'dock' && target.age < 2) return;
  if (target.preview || (target.phase && target.phaseAge < 1.25)) return;
  const previous = target.hp;
  target.hp = Math.max(0, target.hp - damage);
  target.hitUntil = state.time + .11;
  if (target.phase && target.hp < previous) {
    const worn = 1 - target.hp / target.max;
    target.wear = Math.max(target.wear ?? 0, target.phase === 1 ? worn * .48 : .48 + worn * .52);
    if (!(target.impact?.until > state.time)) {
      const organic = target.kind === 'serpent';
      const x = clamp(impactX - target.x, organic ? -30 : -43, organic ? 27 : 42);
      const y = clamp(impactY - target.y, organic ? -12 : -24, organic ? 13 : 23);
      target.impact = { x, y, until: state.time + .12 };
      if (organic) emitBlood(state, target.x + x, target.y + y, 4 + Math.round(target.wear * 6), 62);
      else sparks(state, target.x + x, target.y + y, 8, '#ffc699', -1, 72);
    }
  }
  if (target.phase !== 1 || target.hp > 0) return;
  if (target.kind === 'serpent') enrageSerpent(target);
  else if (target.kind === 'dock') exposeDockCore(target);
  else exposeSentryCore(target);
}

function exposeDockCore(boss) {
  boss.phase = 2;
  boss.phaseAge = 0;
  boss.hp = boss.max = balance.cantiere.boss[1];
  boss.attack = 'wake';
  boss.windup = 2.55;
  boss.safeLane = 137;
  boss.firingSide = -1;
  boss.salvo = null;
  boss.armorOrigin = { x: boss.x, y: boss.y };
  state.hostile.length = 0;
  sparks(state, boss.x - 25, boss.y, 36, '#aaffef', 0, 115);
  sparks(state, boss.x + 6, boss.y, 25, '#ffc18c', 0, 93);
  announceSector('Fase 2 · Nucleo del Bacino', 2);
}

function exposeSentryCore(target) {
  target.phase = 2;
  target.phaseAge = 0;
  target.entryY = target.y;
  target.hp = target.max = balance.gola.boss[1];
  target.windup = 2.15;
  target.attack = 'gate';
  target.salvo = null;
  target.armorOrigin = { x: target.x, y: target.y };
  state.hostile.length = 0;
  sparks(state, target.x + 5, target.y, 36, '#ffd497', 0, 115);
  sparks(state, target.x + 4, target.y + 4, 20, '#d7804c', 0, 77);
  announceSector('Fase 2 · Nucleo esposto', 2);
}

function previewSentry() {
  launch(true);
  state.enemies.length = 0;
  state.boss = { x: 398, y: 138, hp: balance.gola.boss[0], max: balance.gola.boss[0], age: 0, phase: 1, phaseAge: 0,
    windup: 2.75, attack: 'fan', preview: true };
  announceSector('Fase 1 · Corazza', 1);
}

function useSpecial() {
  const s = state;
  if ((s.special === 'ray' && s.ray) || (s.special === 'bomb' && s.plasmaLaunch) ||
      (s.special === 'swarm' && s.droneLaunch)) return;
  if (!s.ammo[s.special]) {
    s.notice = 'Munizioni esaurite';
    s.noticeTime = 1.15;
    return;
  }
  if (!s.practice) s.ammo[s.special] -= 1;
  s.notice = 'SPECIALE · ' + specials[s.special].name;
  s.noticeTime = .9;
  if (s.special === 'missile') {
    for (const offset of [-8, 0, 8]) {
      s.bolts.push({ x: s.x + 13, y: s.y + offset, vx: 136, vy: offset * 5, damage: 4, style: 'missile', missile: true });
    }
    sparks(s, s.x + 11, s.y, 11, '#8bf4d6', -1, 96);
  } else if (s.special === 'ray') {
    s.ray = { step: 0 };
  } else if (s.special === 'wave') {
    s.pulse = .64;
    s.pulseX = s.x;
    s.pulseY = s.y;
    for (const shot of s.hostile) sparks(s, shot.x, shot.y, 3, '#ffb9ef', 0, 57);
    s.hostile.length = 0;
    for (const target of [...s.enemies, s.boss].filter(Boolean)) damageTarget(target, 4);
  } else if (s.special === 'bomb') {
    s.plasmaLaunch = { time: 0, fired: false };
  } else {
    s.droneLaunch = { time: 0, next: 0 };
  }
}

function plasmaExtension(launch) {
  return smooth(launch.time / .22) * (1 - smooth((launch.time - .58) / .24));
}

function advanceLaunches(s, dt) {
  if (s.droneLaunch) {
    const launch = s.droneLaunch;
    launch.time += dt;
    if (launch.time >= .1 + launch.next * .105) {
      const [x, y, side] = droneRails[launch.next++];
      s.bolts.push({ x: s.x + x, y: s.y + y, vx: 66, vy: side * 59, damage: 3, style: 'swarm', missile: true });
      sparks(s, s.x + x - 5, s.y + y, 7, '#c2fdf2', -1, 65);
      if (launch.next === droneRails.length) s.droneLaunch = null;
    }
  }
  if (s.plasmaLaunch) {
    const launch = s.plasmaLaunch;
    launch.time += dt;
    if (!launch.fired && launch.time >= PLASMA_CHARGE) {
      launch.fired = true;
      const x = s.x + 32, y = s.y + 6;
      s.bolts.push({ x, y, vx: 152, style: 'bomb', damage: 0 });
      sparks(s, x, y, 22, '#ffbd80', 1, 126);
      s.effects.push({ kind: 'muzzle', x, y, age: 0 });
    }
    if (launch.time >= PLASMA_CYCLE) s.plasmaLaunch = null;
  }
}

function randomEffect(s) {
  s.fxSeed = (Math.imul(s.fxSeed, 1664525) + 1013904223) >>> 0;
  return s.fxSeed / 4294967296;
}

function sparks(s, x, y, count, color, direction, speed) {
  const limit = reducedEffects ? 115 : 420;
  const amount = Math.min(limit - s.particles.length, reducedEffects ? Math.ceil(count / 3) : count);
  for (let i = 0; i < amount; i++) {
    const angle = direction ? (direction < 0 ? Math.PI : 0) + (randomEffect(s) - .5) * 1.4 : randomEffect(s) * Math.PI * 2;
    const velocity = speed * (.22 + randomEffect(s) * .78);
    const life = .14 + randomEffect(s) * .42;
    const size = randomEffect(s) > .76 ? 1.65 : 1;
    s.particles.push({ x, y, vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity,
      life, maxLife: life, color, size, kind: 'spark' });
  }
}

function emitSmoke(s, x, y, count, burst = false) {
  const limit = reducedEffects ? 115 : 420;
  for (let i = 0; i < count && s.particles.length < limit; i++) {
    const angle = randomEffect(s) * Math.PI * 2;
    const speed = burst ? 12 + randomEffect(s) * 47 : 5 + randomEffect(s) * 8;
    const life = (burst ? .65 : .48) + randomEffect(s) * .52;
    s.particles.push({ x, y, vx: Math.cos(angle) * speed - (burst ? 4 : 39),
      vy: Math.sin(angle) * speed - 4, life, maxLife: life, size: 2 + randomEffect(s) * 3,
      color: s.level === 'cantiere' ? '#53636a' : '#625355', kind: 'smoke' });
  }
}

function emitBlood(s, x, y, count, speed) {
  const amount = Math.min(420 - s.particles.length, reducedEffects ? Math.ceil(count / 2) : count);
  for (let i = 0; i < amount; i++) {
    const angle = -Math.PI * (.53 + randomEffect(s) * .66);
    const velocity = speed * (.22 + randomEffect(s) * .78);
    const life = .43 + randomEffect(s) * .82;
    s.particles.push({ x, y, vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity,
      size: .7 + randomEffect(s) * 1.5, life, maxLife: life,
      color: i % 3 ? '#a92c46' : '#e15b64', kind: 'blood' });
  }
}

function advanceParticles(s, dt) {
  for (const p of s.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const smoke = p.kind === 'smoke';
    const drag = 1 - (smoke ? .62 : p.kind === 'blood' ? 1.1 : 2.4) * dt;
    p.vx *= drag;
    p.vy = p.vy * drag + (smoke ? -9 : p.kind === 'blood' ? 108 : 52) * dt;
  }
  s.particles = s.particles.filter((p) => p.life > 0);
}

function drawHullDamage(target, s, w, h) {
  const damage = 3 - s.health;
  if (damage <= 0) return;
  target.save();
  target.strokeStyle = '#d1d6c6';
  target.lineWidth = 1;
  target.beginPath();
  target.moveTo(w * .1, -h * .19);
  target.lineTo(w * .23, -h * .05);
  target.lineTo(w * .16, h * .11);
  target.moveTo(-w * .25, h * .14);
  target.lineTo(-w * .12, h * .27);
  target.stroke();
  if (damage >= 2) {
    target.fillStyle = '#131d22';
    target.fillRect(-w * .23, -h * .12, w * .17, h * .28);
    target.fillStyle = '#6f5347';
    target.fillRect(-w * .2, -h * .13, w * .13, 1);
    target.fillStyle = '#e5a56a';
    target.fillRect(-w * .17, h * .07, 2, 1);
  }
  target.restore();
}

function advanceHullSmoke(s, dt) {
  if (s.health >= 3 || s.destruction) return;
  const critical = s.health < 2;
  s.smokeDelay = (s.smokeDelay ?? 0) - dt;
  if (s.smokeDelay > 0) return;
  s.smokeDelay = critical ? .075 : .22;
  emitSmoke(s, s.x - 10, s.y - 3, critical && !reducedEffects ? 2 : 1);
  if (critical && randomEffect(s) < .24) sparks(s, s.x - 9, s.y - 2, 2, '#ffc287', -1, 53);
}

function drawImpactCue(s) {
  const hit = s.impactCue;
  if (!hit) return;
  const age = s.time - hit.start;
  if (age >= .32) return;
  const color = hit.blocked ? '#aefff0' : '#ffae73';
  const strength = (1 - age / .32) ** 1.35 * (reducedEffects ? .36 : .67);
  const radius = (hit.blocked ? 12 : 20) + age * 16;
  ctx.save();
  ctx.globalAlpha = strength;
  const light = ctx.createRadialGradient(hit.x, hit.y, 1, hit.x, hit.y, radius);
  light.addColorStop(0, color);
  light.addColorStop(.38, color + '64');
  light.addColorStop(1, color + '00');
  ctx.fillStyle = light;
  ctx.fillRect(hit.x - radius, hit.y - radius, 2 * radius, 2 * radius);
  ctx.restore();
}

function drawShipBreakup(death) {
  const { age, x, y } = death;
  const size = 12 + 45 * (1 - Math.exp(-age * 6));
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - age / 1.2) * (reducedEffects ? .55 : 1);
  const fire = ctx.createRadialGradient(x, y, 0, x, y, size);
  fire.addColorStop(0, '#fff0bd');
  fire.addColorStop(.27, '#ffb46f');
  fire.addColorStop(.58, '#b7533a65');
  fire.addColorStop(1, '#712a3100');
  ctx.fillStyle = fire;
  ctx.fillRect(x - size, y - size, size * 2, size * 2);
  const shock = 9 + 177 * age - 54 * age * age;
  for (const [offset, color, weight] of [[0, '#fff0bd', 2.5], [14, '#dc9f7a', 1.3]]) {
    if (shock <= offset + 2) continue;
    ctx.globalAlpha = Math.max(0, 1 - age / .94) ** 1.35 * (reducedEffects ? .47 : .95);
    ctx.strokeStyle = color;
    ctx.lineWidth = weight * (1 - age * .43);
    ctx.beginPath();
    ctx.ellipse(x, y, shock - offset, (shock - offset) * .81, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < (reducedEffects ? 8 : 26); i++) {
    const angle = i * 2.39996;
    const distance = (77 + (i * 43 % 123)) * age * (1 - age * .23);
    const streak = (3 + i % 8) * (1 - age * .58);
    if (streak <= 0) continue;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    ctx.globalAlpha = Math.max(0, 1 - age / (i % 3 ? .98 : 1.23));
    ctx.strokeStyle = ['#fff0c5', '#ffb369', '#dd7150'][i % 3];
    ctx.lineWidth = i % 7 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(x + dx * (distance - streak), y + dy * (distance - streak) + age * age * 19);
    ctx.lineTo(x + dx * distance, y + dy * distance + age * age * 19);
    ctx.stroke();
  }
  ctx.globalAlpha = Math.max(0, 1 - age / 1.2) * (reducedEffects ? .55 : 1);
  for (let i = 0; i < 13; i++) {
    const angle = i * 2.4;
    const travel = (28 + (i % 5) * 15) * age;
    ctx.save();
    ctx.translate(x + Math.cos(angle) * travel, y + Math.sin(angle) * travel + age * age * 18);
    ctx.rotate(i + age * (i % 2 ? 3 : -3));
    ctx.fillStyle = i % 3 ? '#387578' : '#a66f4d';
    const width = 3 + i % 4;
    ctx.beginPath();
    ctx.moveTo(-2, -1);
    ctx.lineTo(width - 1, -2 + i % 3);
    ctx.lineTo(width - 3, 2);
    ctx.lineTo(-1, 2 + i % 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9ab9ac';
    ctx.fillRect(-1, -1, width - 2, 1);
    ctx.restore();
  }
  ctx.restore();
}

function advanceRay(s) {
  if (!s.ray || ++s.ray.step % RAY_TICK_STEPS !== 0) return;
  const origin = s.x + 21;
  for (const target of [...s.enemies, s.boss].filter(Boolean)) {
    const boss = target === s.boss;
    if (target.hp > 0 && target.x + (boss ? 34 : 12) >= origin && target.x < W + 10 &&
        Math.abs(target.y - s.y) <= (boss ? 49 : 29)) {
      damageTarget(target, RAY_DAMAGE, target.x - 23, s.y);
      s.effects.push({ kind: 'ray', x: Math.max(origin, target.x - (boss ? 23 : 5)), y: target.y, age: 0 });
      sparks(s, target.x - (boss ? 23 : 5), target.y, 14, '#d2deff', 0, 112);
    }
  }
  if (s.ray.step === RAY_STEPS) s.ray = null;
}

function fireBase(s) {
  const fire = (dy, vy, style, damage = 1, pierce = 0) => {
    s.bolts.push({ x: s.x + 17, y: s.y + dy, vx: style === 'ion' ? 465 : 390,
      vy, style, damage, pierce, targetsHit: new Set() });
  };
  fire(0, 0, 'pulse');
  for (let i = 1; i <= s.modules.double; i++) {
    for (const sign of [-1, 1]) fire(sign * (3 + 3 * i), 0, 'pulse');
  }
  for (let i = 1; i <= s.modules.fan; i++) {
    for (const sign of [-1, 1]) fire(sign * 8, sign * (42 + i * 36), 'fan');
  }
  if (s.modules.ion) fire(-3, 0, 'ion', s.modules.ion, s.modules.ion + 1);
  const volley = s.fireCount++;
  if (s.modules.seeker && volley % (5 - s.modules.seeker) === 0) {
    fire(0, 0, 'seeker', s.modules.seeker === 2 ? 3 : 2);
    s.bolts.at(-1).missile = true;
  }
  if (s.modules.burst && volley % (7 - s.modules.burst) === 0) {
    fire(0, 0, 'burst', 2);
    s.bolts.at(-1).radius = s.modules.burst === 2 ? 40 : 30;
  }
  if (s.modules.ricochet && volley % 4 === 1) {
    fire(-3, -18, 'ricochet', 2, 1 + s.modules.ricochet);
  }
  s.gun = .19 / (1 + s.rate * .22);
}

function pickupCapsule(capsule) {
  const s = state;
  if (capsule.type === 'life') s.lives = Math.min(5, s.lives + 1);
  else if (capsule.type === 'shield') s.shield = Math.min(3, s.shield + 1);
  else if (capsule.type === 'repair') s.health = Math.min(3, s.health + 2);
  else if (capsule.type === 'rate') s.rate = Math.min(3, s.rate + 1);
  else if (baseModules.includes(capsule.type)) s.modules[capsule.type] = Math.min(2, (s.modules[capsule.type] ?? 0) + 1);
  else s.ammo[capsule.type] = Math.min(9, s.ammo[capsule.type] + 1);
  s.install = .28;
  s.pickupCue = { type: capsule.type, until: s.time + 1.2 };
  s.score += 25;
  capsule.collected = true;
}

function shieldGeometry(s) {
  return {
    angle: -.29 + Math.sin(s.time * 2.2) * (reducedEffects ? 0 : .17),
    width: Math.max(26, s.ship.width * .58),
    height: Math.max(16, s.ship.height * .57)
  };
}

function shieldImpactAngle(s, x, y) {
  const { angle, width, height } = shieldGeometry(s);
  const dx = x - s.x;
  const dy = y - s.y;
  return Math.atan2((dy * Math.cos(angle) - dx * Math.sin(angle)) / height,
    (dx * Math.cos(angle) + dy * Math.sin(angle)) / width);
}

function shotTouchesShield(s, shot, ring) {
  const dx = shot.x - s.x;
  const dy = shot.y - s.y;
  if (Math.abs(dx) > ring.width + 2 || Math.abs(dy) > ring.width + 2) return false;
  const localX = dx * Math.cos(ring.angle) + dy * Math.sin(ring.angle);
  const localY = dy * Math.cos(ring.angle) - dx * Math.sin(ring.angle);
  return Math.hypot(localX / (ring.width + 1), localY / (ring.height + 1)) <= 1;
}

function hitPlayer(x, y, practiceShot = false) {
  const s = state;
  const test = s.practice && practiceShot;
  if (s.destruction || (s.practice && !test) || (s.invincible > 0 && !test)) return;
  const blocked = s.shield > 0 && practiceShot !== 'hull';
  s.impactCue = { x, y, start: s.time, blocked };
  if (!reducedEffects && navigator.vibrate) navigator.vibrate(blocked ? 28 : [38, 22, 38]);
  if (blocked) {
    s.shieldDischarge = { angle: shieldImpactAngle(s, x, y), start: s.time };
    sparks(s, x, y, 23, '#a8fff5', 0, 117);
    if (!s.practice) {
      s.shield -= 1;
      s.invincible = .82;
    }
    return;
  }
  s.invincible = .82;
  sparks(s, x, y, 28, '#f6c68b', 0, 132);
  if (--s.health <= 0) {
    s.lives = test ? 0 : s.lives - 1;
    s.destruction = { age: 0, final: s.lives === 0, x: s.x, y: s.y };
    s.explosions.push({ x: s.x, y: s.y, time: 0, size: 58 });
    sparks(s, s.x, s.y, 50, '#ffc48b', 0, 176);
    sparks(s, s.x, s.y, 17, '#77aeae', 0, 123);
    emitSmoke(s, s.x, s.y, reducedEffects ? 5 : 17, true);
    if (!reducedEffects && navigator.vibrate) navigator.vibrate([85, 35, 52]);
  }
}

function fireDamageTest(target) {
  const s = state;
  if (!s?.practice || mode !== 'playing' || s.destruction || s.hostile.some((shot) => shot.practiceShot)) return;
  if (target === 'shield') s.shield = Math.max(s.shield, 1);
  const angle = shieldTestAngles[s.shieldTestIndex++ % shieldTestAngles.length];
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  s.hostile.push({ x: s.x + dx * 74, y: s.y + dy * 74, vx: -dx * 155, vy: -dy * 155,
    style: 'spark', age: 0, practiceShot: target });
  $(target === 'shield' ? 'test-shield' : 'test-damage').blur();
}

function pendingSalvage(s) {
  return [...s.pickups.filter((pickup) => pickup.salvage), ...s.salvage];
}

function advanceDestruction(s, dt) {
  s.destruction.age += dt;
  for (const blast of s.explosions) blast.time += dt;
  s.explosions = s.explosions.filter((blast) => blast.time < .28);
  advanceParticles(s, dt);
  if (s.destruction.age < (s.destruction.final ? 1.24 : .75)) return;
  if (s.destruction.final) {
    finish(false);
  } else {
    const equipment = baseChassis();
    const recover = pendingSalvage(s)
      .filter(({ type }) => type !== 'shield').map(({ type }) => ({ type, rank: 0 }));
    for (const [type, count] of [...baseModules.map((type) => [type, s.modules[type] ?? 0]),
      ['rate', s.rate], ...arsenal.map((type) => [type, s.ammo[type] - equipment.ammo[type]])]) {
      for (let i = 0; i < count; i++) recover.push({ type, rank: i });
    }
    recover.sort((a, b) => a.rank - b.rank);
    s.salvage = [{ type: 'shield' }, ...recover].map(({ type }, i) => ({ type, at: s.time + .6 + i * 1.65 }));
    s.pickups = s.pickups.filter((pickup) => !pickup.salvage);
    Object.assign(s, equipment, { x: 85, y: 135, ray: null, plasmaLaunch: null, droneLaunch: null,
      pitch: 0, thrust: 0, pulse: 0, fireCount: 0, gun: 0, install: 0, pickupCue: null, shieldDischarge: null });
    s.bolts.length = 0;
    s.hostile.length = 0;
    s.reactive.length = 0;
    resetInput();
    s.health = 3;
    s.invincible = 2.2;
    s.destruction = null;
  }
}

function startBossDefeat(s) {
  const boss = s.boss;
  s.score += 1800;
  s.boss = null;
  s.clearAt = s.time;
  s.salvage = pendingSalvage(s);
  s.cinematic = { kind: 'defeat', age: 0, boss, burst: 0 };
  for (const key of ['hostile', 'bolts', 'enemies', 'pickups', 'explosions', 'effects', 'particles', 'reactive']) s[key].length = 0;
  s.ray = s.droneLaunch = s.plasmaLaunch = null;
  resetInput();
  showFlightHud(false);
}

const defeatTimings = {
  sentry: { duration: 2.45, bursts: [.22, .53, 1.05, 1.47], color: '#ffc281' },
  dock: { duration: 2.8, bursts: [.38, .77, 1.29, 1.66], color: '#ffcb8b' },
  serpent: { duration: 4.4, bursts: [.08, .68, 1.4, 2.24, 2.9] }
};

function playSerpentCry(duration, pitch, volume) {
  if (gameAudio?.state !== 'running') return;
  const start = gameAudio.currentTime;
  const voice = gameAudio.createOscillator();
  const rasp = gameAudio.createOscillator();
  const filter = gameAudio.createBiquadFilter();
  const envelope = gameAudio.createGain();
  filter.type = 'bandpass';
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(1650, start);
  filter.frequency.exponentialRampToValueAtTime(470, start + duration);
  voice.type = 'sawtooth';
  voice.frequency.setValueAtTime(pitch * .73, start);
  voice.frequency.exponentialRampToValueAtTime(pitch, start + duration * .16);
  voice.frequency.exponentialRampToValueAtTime(pitch * .25, start + duration);
  rasp.type = 'triangle';
  rasp.frequency.setValueAtTime(pitch * 1.09, start);
  rasp.frequency.exponentialRampToValueAtTime(pitch * .28, start + duration);
  envelope.gain.setValueAtTime(.001, start);
  envelope.gain.linearRampToValueAtTime(volume, start + .065);
  envelope.gain.exponentialRampToValueAtTime(.001, start + duration);
  voice.connect(filter);
  rasp.connect(filter);
  filter.connect(envelope).connect(gameAudio.destination);
  for (const oscillator of [voice, rasp]) {
    oscillator.start(start);
    oscillator.stop(start + duration);
  }
  voice.onended = () => { filter.disconnect(); envelope.disconnect(); };
}

function advanceCinematic(s, dt) {
  const scene = s.cinematic;
  scene.age += dt;
  if (scene.kind === 'arrival') {
    if (scene.age < 2.35) return;
    s.cinematic = null;
    resetInput();
    if (s.transitDemo) {
      mode = 'ended';
      $('pause').disabled = true;
      showCard('SIMULAZIONE SAETTA', s.transitStyle === 'mounted' ? 'Moduli installati' : 'Moduli a scomparsa',
        'Entrambe le prove usano la stessa configurazione di potenziamenti.', 'Ripeti la simulazione');
      return;
    }
    showFlightHud(true);
    return;
  }
  s.time += dt;
  if (scene.kind === 'defeat') {
    const boss = scene.boss;
    const timing = defeatTimings[boss.kind] ?? defeatTimings.sentry;
    if (scene.age >= timing.bursts[scene.burst]) {
      const n = scene.burst++;
      if (boss.kind === 'serpent') {
        const pose = serpentDefeatPose(boss, scene.age);
        const count = [31, 22, 16, 11, 6][n];
        emitBlood(s, pose.x - 24, pose.y + 10, count, 84 - n * 12);
        const wound = pose.parts[2];
        if (wound) emitBlood(s, wound.x, wound.y + 5, Math.ceil(count / 2), 47);
        if (n === 0) playSerpentCry(.84, 635, .105);
        if (n === 2) playSerpentCry(.61, 425, .069);
        if (n === 4) playSerpentCry(.4, 198, .035);
      } else {
        const x = boss.x + [-24, 21, 0, -9][n];
        const y = boss.y + [-18, 19, -4, 17][n];
        sparks(s, x, y, n === 2 ? 38 : 20, timing.color, n % 2 ? 1 : -1, n === 2 ? 150 : 95);
        s.explosions.push({ x, y, time: 0, size: n === 2 ? 69 : 29 + n * 4 });
        emitSmoke(s, x, y, n === 2 ? 15 : 6, true);
      }
    }
    advanceParticles(s, dt);
    for (const blast of s.explosions) blast.time += dt;
    if (scene.age >= timing.duration) s.cinematic = { kind: 'departure', age: 0 };
    return;
  }
  if (scene.age < (s.transitStyle === 'stowed' && hasTransitModules(s) ? 3.65 : 2.65)) return;
  if (s.transitDemo) {
    s.cinematic = { kind: 'arrival', age: 0 };
    return;
  }
  const next = s.campaign && campaignRoute[campaignRoute.indexOf(s.level) + 1];
  if (next) launch(false, { level: next, campaign: true, intro: true, carry: s });
  else finish(true);
}

function advance(dt) {
  const s = state;
  if (s.cinematic) {
    advanceCinematic(s, dt);
    return;
  }
  if (s.destruction) {
    s.time += dt;
    advanceDestruction(s, dt);
    return;
  }
  s.time += dt;
  s.gun -= dt;
  s.invincible -= dt;
  s.pulse -= dt;
  const pressure = smooth((s.enemies.length + s.hostile.length * .55 - 4) / 10);
  s.pickupPressure += (pressure - s.pickupPressure) * Math.min(1, dt * 3);
  s.noticeTime -= dt;
  s.install = Math.max(0, (s.install || 0) - dt);
  for (const effect of s.effects) effect.age += dt;
  s.effects = s.effects.filter((effect) => effect.age < .97);
  advanceParticles(s, dt);

  const horizontal = Number(held('ArrowRight') || held('KeyD')) - Number(held('ArrowLeft') || held('KeyA'));
  const vertical = Number(held('ArrowDown') || held('KeyS')) - Number(held('ArrowUp') || held('KeyW'));
  s.pitch += (vertical * .14 - s.pitch) * (1 - Math.exp(-11 * dt));
  s.thrust += (Math.max(0, horizontal) - s.thrust) * (1 - Math.exp(-9 * dt));
  const step = 152 * dt / (Math.hypot(horizontal, vertical) || 1);
  const rightEdge = s.boss ? Math.min(W - 17, s.boss.kind === 'serpent' ? 350 : s.boss.x - 70) : W - 17;
  const previousX = s.x;
  s.x = clamp(s.x + horizontal * step, 17, rightEdge);
  s.y = clamp(s.y + vertical * step, 40, H - 27);
  advanceHullSmoke(s, dt);

  if (s.time >= s.bannerUntil) $('sector-banner').hidden = true;
  if (s.level === 'cantiere') advanceDock(s, previousX);
  else if (s.level === 'cintura') advanceCintura(s);
  else if (!s.practice) advanceLevel(s);
  else if (!s.boss?.preview) refreshPracticeTargets(s);
  advanceReactive(s, dt);
  if (s.salvage[0]?.at <= s.time && s.pickups.filter((pickup) => pickup.salvage).length < 3) {
    const sequence = s.salvage.shift();
    const y = clamp(s.y + (s.salvage.length % 2 ? -1 : 1) * (22 + s.salvage.length % 3 * 13), 49, 228);
    s.pickups.push({ x: Math.min(W + 12, Math.max(s.x + 98, 243)), y, type: sequence.type, salvage: true });
  }
  if (held('Space') && s.gun <= 0) fireBase(s);
  if (specialPressed) {
    useSpecial();
    specialPressed = false;
  }
  advanceLaunches(s, dt);

  for (const enemy of s.enemies) {
    if (!enemy.slot) moveEnemy(enemy, dt);
  }
  if (s.boss) moveBoss(dt);
  advanceRay(s);
  const targets = [...s.enemies, s.boss].filter(Boolean);
  for (const bolt of s.bolts) {
    bolt.age = (bolt.age || 0) + dt;
    if (bolt.style === 'swarm') bolt.vx = 66 + 154 * smooth(bolt.age / .36);
    if (bolt.style === 'missile') bolt.vx = 136 + 63 * smooth(bolt.age / .4);
    if (bolt.missile && (bolt.style !== 'swarm' || bolt.age > .28)) {
      const target = targets.filter((t) => t.hp > 0 && t.x > bolt.x - 7 && !bolt.targetsHit?.has(t))
        .reduce((near, t) => !near || Math.hypot(t.x - bolt.x, t.y - bolt.y) <
          Math.hypot(near.x - bolt.x, near.y - bolt.y) ? t : near, null);
      if (target) {
        const laser = bolt.style === 'seeker';
        const steering = clamp((target.y - bolt.y) * (laser ? 7 : 4.5), laser ? -235 : -127, laser ? 235 : 127);
        bolt.vy = (bolt.vy || 0) + (steering - (bolt.vy || 0)) * (1 - Math.exp(-(laser ? 16 : 6) * dt));
      }
    }
    const before = bolt.x;
    bolt.y += (bolt.vy || 0) * dt;
    bolt.x += bolt.vx * dt;
    if (specialProjectiles[bolt.style] && Math.floor(bolt.age * 22) !== Math.floor((bolt.age - dt) * 22)) {
      const color = bolt.style === 'bomb' ? '#ffaa68' : bolt.style === 'swarm' ? '#9ae7ff' : '#79cbb8';
      sparks(s, bolt.x - (bolt.style === 'missile' ? 8 : 6), bolt.y, bolt.style === 'bomb' ? 2 : 1, color, -1, 55);
    }
    for (const target of targets) {
      const big = target === s.boss;
      const half = big ? 34 : 12;
      if (target.hp > 0 && !bolt.targetsHit?.has(target) && bolt.x >= target.x - half && before <= target.x + half &&
          Math.abs(bolt.y - target.y) < (big ? 32 : 10)) {
        if (bolt.style === 'bomb') {
          detonate(s, bolt, targets);
          break;
        }
        damageTarget(target, bolt.damage, bolt.x, bolt.y);
        if (bolt.style === 'burst') {
          s.effects.push({ kind: 'burst', x: bolt.x, y: bolt.y, radius: bolt.radius, age: 0 });
          sparks(s, bolt.x, bolt.y, 13, specials.burst.color, 0, 86);
          if (bolt.radius >= 40) triggerEnvironment(s, bolt.x, bolt.y);
          for (const neighbor of targets) {
            if (neighbor !== target && neighbor.hp > 0 && Math.hypot(neighbor.x - bolt.x, neighbor.y - bolt.y) < bolt.radius) {
              damageTarget(neighbor, 2, bolt.x, bolt.y);
            }
          }
          bolt.spent = true;
          break;
        }
        if (specialProjectiles[bolt.style]) sparks(s, bolt.x, bolt.y, 12, '#aee2d4', 0, 100);
        bolt.targetsHit?.add(target);
        if (!bolt.pierce || --bolt.pierce <= 0) {
          bolt.spent = true;
          break;
        }
        if (bolt.style === 'ricochet') {
          const next = targets.find((other) => other.hp > 0 && !bolt.targetsHit.has(other) &&
            other.x > bolt.x + 8 && Math.hypot(other.x - bolt.x, other.y - bolt.y) < 125);
          bolt.missile = Boolean(next);
          if (next) {
            const speed = 335;
            const angle = Math.atan2(next.y - bolt.y, next.x - bolt.x);
            bolt.vx = Math.max(130, Math.cos(angle) * speed);
            bolt.vy = clamp(Math.sin(angle) * speed, -235, 235);
          }
          sparks(s, bolt.x, bolt.y, 5, specials.ricochet.color, 1, 66);
          break;
        }
      }
    }
    if (bolt.style === 'bomb' && !bolt.spent && bolt.x >= W - 18) detonate(s, bolt, targets);
  }
  s.bolts = s.bolts.filter((bolt) => !bolt.spent && bolt.x < W + 20 && bolt.y > -20 && bolt.y < H + 20);
  s.enemies = s.enemies.filter((enemy) => {
    if (enemy.hp <= 0) {
      s.score += roles[enemy.role].points ?? 100;
      if (enemy.transport) s.transportDown = true;
      if (enemy.transport) triggerEnvironment(s, enemy.x, enemy.y);
      s.explosions.push({ x: enemy.x, y: enemy.y, time: 0, size: 32 });
      sparks(s, enemy.x, enemy.y, enemy.role === 'carrier' ? 26 : 15, '#f4a36f', 0, 106);
      emitSmoke(s, enemy.x, enemy.y, enemy.heavy ? 4 : 2, true);
      if (enemy.slot) enemy.slot.respawnAt = s.time + 1.6;
      if (enemy.drop && enemy.x > 40) s.pickups.push({ x: enemy.x, y: enemy.y, type: enemy.drop });
    } else if (Math.abs(enemy.x - s.x) < 19 && Math.abs(enemy.y - s.y) < 12) {
      hitPlayer(enemy.x, enemy.y);
    }
    return enemy.hp > 0 && enemy.x > -24;
  });

  const ring = s.shield ? shieldGeometry(s) : null;
  const shrapnel = [];
  for (const shot of s.hostile) {
    if (shot.spent) continue;
    shot.age += dt;
    if (shot.curve) shot.vy += shot.curve * Math.exp(-2.2 * shot.age) * dt;
    if (shot.style === 'seed' && shot.age > .42 && shot.age < .95) {
      shot.vx *= 1 + .85 * dt;
      shot.vy *= 1 + .85 * dt;
    }
    shot.x += shot.vx * dt;
    shot.y += shot.vy * dt;
    if (shot.style === 'mine' && shot.age >= shot.fuse) {
      for (let i = 0; i < shot.fragments; i++) {
        const angle = i * Math.PI * 2 / shot.fragments + .21;
        shrapnel.push({ x: shot.x, y: shot.y, vx: 92 * Math.cos(angle), vy: 92 * Math.sin(angle), style: 'slag', age: 0 });
      }
      sparks(s, shot.x, shot.y, 14, '#9de7d1', 0, 86);
      shot.spent = true;
      continue;
    }
    if (shot.style === 'venom') shot.vy += 15 * dt;
    if ((shot.curve || shot.style === 'needle') &&
        Math.floor(shot.age * 14) !== Math.floor((shot.age - dt) * 14)) {
      sparks(s, shot.x + 4, shot.y, 1, shot.curve ? '#e5a56e' : '#e5a4ce', 1, 26);
    }
    if ((shot.practiceShot !== 'hull' && s.shield && ring && shotTouchesShield(s, shot, ring)) ||
        (Math.abs(shot.x - s.x) < 10 && Math.abs(shot.y - s.y) < 7)) {
      hitPlayer(shot.x, shot.y, shot.practiceShot);
      shot.spent = true;
    }
  }
  s.hostile.push(...shrapnel);
  s.hostile = s.hostile.filter(({ x, y, spent }) => !spent && x > -12 && x < W + 12 && y > -12 && y < H + 12);
  for (const capsule of s.pickups) {
    if (!capsule.demo) capsule.x -= 58 * dt;
    if (Math.abs(capsule.x - s.x) < 18 && Math.abs(capsule.y - s.y) < 14) pickupCapsule(capsule);
  }
  s.pickups = s.pickups.filter((capsule) => !capsule.collected && capsule.x > -12);
  for (const blast of s.explosions) blast.time += dt;
  s.explosions = s.explosions.filter((blast) => blast.time < .28);
  if (s.boss?.hp > 0) {
    if (s.boss.kind === 'serpent') {
      const contact = serpentContact(s.boss, s.x, s.y);
      if (contact) hitPlayer(contact.x, contact.y);
    } else if (Math.abs(s.boss.x - s.x) < 39 && Math.abs(s.boss.y - s.y) < 28) hitPlayer(s.boss.x, s.boss.y);
  }
  if (!s.destruction && s.boss && s.boss.hp <= 0) {
    startBossDefeat(s);
  }
}

function dockGate(gate, time) {
  const age = time - gate.start;
  const progress = smooth((age - gate.shiftAt) / gate.shiftFor);
  const x = 375 - age * 28;
  return { x, y: gate.from + (gate.to - gate.from) * progress,
    active: x < W + 85, warning: age >= gate.shiftAt - 2 && age < gate.shiftAt + gate.shiftFor };
}

function advanceDock(s, previousX) {
  const nextZone = cantiere.zones[s.sector + 1];
  if (nextZone && s.time >= nextZone.start) {
    s.sector++;
    announceSector(nextZone.name, 2.2);
  }
  while (s.next < cantiere.events.length && cantiere.events[s.next].at <= s.time) {
    const event = cantiere.events[s.next++];
    spawn(event);
    if (event.transport) announceSector('Trasporto in arrivo · carico Plasma', 2);
  }
  for (const gate of s.gates) {
    const frame = dockGate(gate, s.time);
    if (!frame.active || frame.x < -22 || Math.abs(frame.x - s.x) >= 24 ||
        Math.abs(frame.y - s.y) <= gate.halfGap - 9) continue;
    if (!gate.contacted) {
      hitPlayer(frame.x, s.y);
      gate.contacted = true;
    }
    const side = previousX <= frame.x ? -1 : 1;
    const edge = frame.x + side * 24;
    s.x = clamp(s.x + (edge - s.x) * .5, 17, W - 17);
  }
  for (const hazard of s.hazards) {
    const frame = dockHazard(hazard, s.time);
    if (!frame) continue;
    if (hazard.kind === 'cargo') {
      if (Math.abs(frame.x - s.x) < 27 && Math.abs(frame.y - s.y) < 19) hitPlayer(frame.x, frame.y);
    } else if (frame.active && Math.abs(frame.x - s.x) < 13 &&
        s.y >= frame.y - 5 && s.y < DOCK_VENT_OUTLET + 6) {
      hitPlayer(frame.x, Math.min(H, s.y + 10));
    }
  }
  if (s.time < cantiere.bossAt || s.bossArrived) return;
  s.bossArrived = true;
  s.boss = { kind: 'dock', x: 548, y: 137, hp: balance.cantiere.boss[0], max: balance.cantiere.boss[0], age: 0, phase: 1, phaseAge: 0, windup: 3.2,
    attack: 'arms', safeLane: 83 };
  announceSector('Bacino mobile · Ingresso in arena', 2.7);
}

function dockHazard(hazard, time) {
  const age = time - hazard.at;
  const x = 515 - age * 47;
  if (x > W + 73 || x < -65) return null;
  if (hazard.kind === 'cargo') {
    const angle = Math.sin(age * 1.14 + hazard.phase) * .34;
    const length = 103 + 23 * Math.cos(age * .57 + hazard.phase);
    const eyeX = x + Math.sin(angle) * length;
    const eyeY = DOCK_RAIL_Y + Math.cos(angle) * length;
    const roll = -angle * .78 + .045 * Math.sin(age * 2.26 + hazard.phase);
    return { x: eyeX - Math.sin(roll) * 15, y: eyeY + Math.cos(roll) * 15,
      anchor: x, eyeX, eyeY, angle: roll, swingDirection: Math.cos(age * 1.14 + hazard.phase) };
  }
  const cycle = ((age + hazard.phase) % 4.1 + 4.1) % 4.1;
  return { x, y: 124, warning: cycle >= 1.25 && cycle < 2.45,
    warningProgress: clamp((cycle - 1.25) / 1.2, 0, 1),
    active: cycle >= 2.45 && cycle < 3.65,
    vapor: smooth((cycle - 2.34) / .32) * (1 - smooth((cycle - 3.54) / .55)),
    jet: smooth((cycle - 2.45) / .16) * (1 - smooth((cycle - 3.47) / .18)) };
}

function advanceLevel(s) {
  const nextSector = gola.sectors[s.sector + 1];
  if (nextSector && s.time >= nextSector.start) {
    s.sector++;
    announceSector(nextSector.name, 2.2);
  }
  while (s.next < opening.length && opening[s.next].at <= s.time) spawn(opening[s.next++]);
  if (s.time < gola.bossAt || s.bossArrived) return;
  s.boss = {
    x: W + 52, y: 137, entryY: 137, hp: balance.gola.boss[0], max: balance.gola.boss[0], age: 0,
    phase: 1, phaseAge: 0, windup: 2.75, attack: 'fan', gateIndex: 0
  };
  s.bossArrived = true;
  announceSector('Fase 1 · Corazza', 2.2);
}

function advanceCintura(s) {
  const next = cintura.sectors[s.sector + 1];
  if (next && s.time >= next.start) {
    s.sector++;
    announceSector(next.name, 2.2);
  }
  while (s.next < cintura.events.length && cintura.events[s.next].at <= s.time) spawn(cintura.events[s.next++]);
  if (s.time < cintura.bossAt || s.bossArrived) return;
  s.bossArrived = true;
  s.boss = { kind: 'serpent', x: W + 58, y: 137, hp: balance.cintura.boss[0], max: balance.cintura.boss[0], phase: 1, phaseAge: 0,
    age: 0, attack: 'venom', attackIndex: 0, attackAge: -1.65, parts: [] };
  announceSector('Serpe di Vetro', 2);
}

function detonate(s, bolt, targets) {
  bolt.spent = true;
  s.effects.push({ kind: 'impact', x: bolt.x, y: bolt.y, age: 0 });
  s.effects.push({ kind: 'aftershock', x: bolt.x, y: bolt.y, age: -.14 });
  sparks(s, bolt.x, bolt.y, 48, '#ffd49b', 0, 162);
  sparks(s, bolt.x, bolt.y, 16, '#e47848', 0, 120);
  emitSmoke(s, bolt.x, bolt.y, reducedEffects ? 4 : 12, true);
  s.explosions.push({ x: bolt.x, y: bolt.y, time: 0, size: 64 });
  for (const target of targets) {
    if (Math.hypot(target.x - bolt.x, target.y - bolt.y) < 60) damageTarget(target, 12, bolt.x, bolt.y);
  }
  for (const shot of s.hostile) {
    if (Math.hypot(shot.x - bolt.x, shot.y - bolt.y) < 60) shot.spent = true;
  }
  triggerEnvironment(s, bolt.x, bolt.y);
}

function triggerEnvironment(s, x, y) {
  if (s.practice || s.time < s.triggerAt) return;
  const kind = { gola: 'slag', cantiere: 'steam', cintura: 'rock' }[s.level];
  if ((kind === 'slag' && y < 112) || (kind === 'steam' && y < 132)) return;
  s.triggerAt = s.time + 8;
  const offsets = kind === 'rock' ? [-49, 0, 48] : kind === 'slag' ? [-26, 22] : [0];
  for (const [i, offset] of offsets.entries()) {
    const column = clamp(x + offset, 21, W - 21);
    s.reactive.push({ kind, x: column, age: -i * .24, radius: kind === 'rock' ? 8 + (i % 2) * 4 : 9 + i * 2, contact: false });
  }
}

function reactivePose(hazard) {
  const active = hazard.age - 1.1;
  if (hazard.kind === 'rock') return { active, y: active < 0 ? 21 : 21 + active * 62 + active ** 2 * 142 };
  if (hazard.kind === 'slag') return { active, y: 244 - smooth(active / .78) * 130 };
  return { active, y: 236 - smooth(active / .72) * 107 };
}

function advanceReactive(s, dt) {
  for (const hazard of s.reactive) {
    hazard.age += dt;
    const { active, y } = reactivePose(hazard);
    const rock = hazard.kind === 'rock';
    const bottom = hazard.kind === 'steam' ? 235 : 249;
    if (active > 0 && !hazard.contact && Math.abs(hazard.x - s.x) < hazard.radius + 3 &&
        (rock ? Math.abs(y - s.y) < hazard.radius + 5 :
          active < 1.25 && s.y >= y && s.y < bottom)) {
      hitPlayer(hazard.x, rock ? y : s.y);
      hazard.contact = true;
    }
    if (rock && y >= 252 && !hazard.landed) {
      hazard.landed = true;
      sparks(s, hazard.x, 248, 13, '#cc9ecc', 0, 73);
      emitSmoke(s, hazard.x, 248, 4, true);
    }
  }
  s.reactive = s.reactive.filter((hazard) => hazard.age < (hazard.kind === 'rock' ? 2.45 : 2.62));
}

function drawReactive(s) {
  for (const hazard of s.reactive) {
    if (hazard.age < 0) continue;
    const { kind, x, radius } = hazard;
    const { active, y } = reactivePose(hazard);
    const rock = kind === 'rock';
    const anchor = rock ? 21 : kind === 'steam' ? 236 : 244;
    const color = rock ? '#dda0fa' : kind === 'steam' ? '#bdebf4' : '#ffc180';
    ctx.save();
    if (active < 0) {
      const charge = smooth(hazard.age / 1.1);
      drawDockLamp(x, anchor, radius * 2, 2.5, color, .3 + charge * .66);
      ctx.fillStyle = color;
      ctx.globalAlpha = .3 + charge * .5;
      for (let i = 0; i < 6; i++) {
        const offset = (i * 13 % 15) - 7;
        const dust = (hazard.age * (39 + i * 4) + i * 7) % (rock ? 53 : 27);
        ctx.fillRect(x + offset, anchor + dust * (rock ? 1 : -1), 1.5, 2);
      }
    } else if (rock && !hazard.landed) {
      const tail = Math.min(37, 7 + active * 37);
      drawPickupHalo(x, y - tail * .55, '#a685a7', tail, .22);
      ctx.translate(x, y);
      ctx.rotate(active * (radius > 9 ? -2.25 : 2));
      ctx.scale(radius, radius);
      ctx.fillStyle = '#3e2f52';
      tracePlate([[-1, -.32], [-.36, -.94], [.63, -.8], [1, .08], [.39, .87], [-.63, .63]]);
      ctx.fill();
      ctx.fillStyle = '#906cac';
      tracePlate([[-1, -.32], [-.36, -.94], [.63, -.8], [.17, -.22], [-.52, .23]]);
      ctx.fill();
      ctx.fillStyle = '#bc88d2';
      tracePlate([[-.36, -.91], [.49, -.77], [-.32, -.51]]);
      ctx.fill();
    } else if (!rock) {
      const jet = (1 - smooth((active - 1.05) / .45)) * smooth(active / .23);
      const height = Math.max(1, anchor - y);
      ctx.globalAlpha = jet * (kind === 'steam' ? .74 : .9);
      const plume = ctx.createLinearGradient(0, anchor, 0, y);
      plume.addColorStop(0, color);
      plume.addColorStop(.4, kind === 'steam' ? '#80ced980' : '#f97a44b0');
      plume.addColorStop(1, color + '00');
      ctx.fillStyle = plume;
      ctx.beginPath();
      ctx.moveTo(x - radius, anchor);
      ctx.quadraticCurveTo(x - radius * 1.8, anchor - height * .48, x, y - 13);
      ctx.quadraticCurveTo(x + radius * 1.6, anchor - height * .42, x + radius, anchor);
      ctx.fill();
      drawDockLamp(x, anchor - 3, radius * 2, 4, color, .74);
    }
    ctx.restore();
  }
}

function panorama(time) {
  ctx.imageSmoothingEnabled = true;
  const level = state?.level ?? selectedLevel;
  const dock = level === 'cantiere';
  const crystal = level === 'cintura';
  if (crystal && art[cintura.backdrop]) {
    drawCrystalRoute(time);
  } else if (dock && art[cantiere.backdrop]) {
    const blend = smooth((time - 25) / 5);
    if (blend < 1) drawDockBackdrop(art[cantiere.backdrop], time / 31);
    if (blend > 0) {
      ctx.globalAlpha = blend;
      drawDockBackdrop(art['cantiere-interno'], (time - 25) / 67);
      ctx.globalAlpha = 1;
    }
  } else if (art.gola) {
    const index = state?.sector ?? 0;
    const sector = gola.sectors[index];
    const previousSector = gola.sectors[index - 1];
    const elapsed = time - sector.start;
    if (previousSector && previousSector.backdrop !== sector.backdrop && elapsed < 2.4) {
      drawPanorama(previousSector, time);
      ctx.globalAlpha = elapsed / 2.4;
    }
    drawPanorama(sector, time);
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = '#533335';
    ctx.fillRect(0, 0, W, H);
  }
  for (const [speed, y, radius] of [[19, 166, 100], [39, 210, 135], [71, 244, 115]]) {
    const x = W + radius - (time * speed) % (W + radius * 2);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, .17);
    const mist = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    const color = crystal ? '#a4a4c9' : dock ? '#78c6cf' : '#f3a98a';
    mist.addColorStop(0, color + (dock || crystal ? '22' : '2b'));
    mist.addColorStop(1, color + '00');
    ctx.fillStyle = mist;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();
  }
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, '#170c1599');
  shade.addColorStop(.38, '#36232b10');
  shade.addColorStop(.77, '#36232b00');
  shade.addColorStop(1, '#160d17c8');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);
  if (!reducedEffects) drawAmbientMotes(time, crystal ? '#b7abd9' : dock ? '#9bccd1' : '#f1bf9f');
}

function drawAmbientMotes(time, color) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < 21; i++) {
    const depth = i % 3;
    const x = W + 8 - (i * 43.7 + time * (8 + depth * 12)) % (W + 16);
    const y = 31 + (i * 29 % 205) + Math.sin(time * .92 + i) * (2 + depth * 2);
    const width = .55 + depth * .45;
    ctx.globalAlpha = .12 + depth * .064;
    ctx.fillRect(x, y, width, width * .75);
  }
  ctx.restore();
}

const crystalBackdrops = cintura.sectors.filter((sector, i, sectors) => sector.backdrop !== sectors[i - 1]?.backdrop);

function drawCrystalRoute(time) {
  const index = crystalBackdrops.findLastIndex((sector) => sector.start <= time);
  const current = crystalBackdrops[Math.max(0, index)];
  const next = crystalBackdrops[index + 1];
  drawCrystalPanorama(art[current.backdrop], time);
  if (!next || index < 0) return;
  const duration = next.backdrop === 'cintura-antro' ? 5 : 6;
  const progress = smooth((time - next.start + duration) / duration);
  if (!progress) return;
  if (reducedEffects) {
    ctx.save();
    ctx.globalAlpha = progress;
    drawCrystalPanorama(art[next.backdrop], time);
    ctx.restore();
    return;
  }
  if (crystalBlendCanvas.width !== canvas.width || crystalBlendCanvas.height !== canvas.height) {
    crystalBlendCanvas.width = canvas.width;
    crystalBlendCanvas.height = canvas.height;
  }
  const layer = crystalBlendContext;
  layer.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  layer.clearRect(0, 0, W, H);
  drawCrystalPanorama(art[next.backdrop], time, layer);
  const halfWidth = 100;
  const edge = W + halfWidth - progress * (W + halfWidth * 2);
  const mask = layer.createLinearGradient(edge - halfWidth, 0, edge + halfWidth, 0);
  mask.addColorStop(0, '#fff0');
  mask.addColorStop(.5, '#fff8');
  mask.addColorStop(1, '#fff');
  layer.save();
  layer.globalCompositeOperation = 'destination-in';
  layer.fillStyle = mask;
  layer.fillRect(0, 0, W, H);
  layer.restore();
  ctx.drawImage(crystalBlendCanvas, 0, 0, W, H);
}

function drawCrystalPanorama(image, time, target = ctx) {
  const tile = W * 1.65;
  const travel = time * 28;
  const first = Math.floor(travel / tile);
  for (let index = first; index <= first + 1; index++) {
    target.save();
    target.translate(index * tile - travel + (index % 2 ? tile : 0), 0);
    if (index % 2) target.scale(-1, 1);
    target.drawImage(image, 0, 0, tile, H);
    target.restore();
  }
}

function drawDockBackdrop(image, travel) {
  const crop = image.width * .72;
  const x = (image.width - crop) * clamp(travel, 0, 1);
  ctx.drawImage(image, x, 0, crop, image.height, 0, 0, W, H);
}

function drawPanorama(sector, time) {
  const image = art[sector.backdrop];
  const start = gola.sectors.find((entry) => entry.backdrop === sector.backdrop).start;
  const crop = image.width * .55;
  const inset = (image.width - crop) * clamp((time - start) / (sector.backdrop === 'gola-crocevia' ? 43 : 32), 0, 1);
  ctx.drawImage(image, inset, 0, crop, image.height, 0, 0, W, H);
}

function drawDockGates(s) {
  for (const gate of s.gates) {
    const { x, y, active, warning } = dockGate(gate, s.time);
    if (!active || x < -155) continue;
    const top = y - gate.halfGap;
    const bottom = y + gate.halfGap;
    for (const [edge, direction, reach] of [[top, -1, top - DOCK_RAIL_Y], [bottom, 1, DOCK_DECK_Y - bottom]]) {
      ctx.save();
      ctx.translate(x, edge);
      ctx.scale(1, direction);
      if (gate.kind === 'sluice') drawSluiceHalf(reach);
      else drawClampHalf(reach);
      drawDockRim();
      const towardSupport = Math.sign(gate.to - gate.from) === direction;
      if (warning) drawGateSignal(s.time, towardSupport);
      ctx.restore();
    }
    drawDockReflection(x, gate.kind === 'clamp' ? 45 : 28, '#8ef7d0', s.time);
  }
}

function drawDockSupports(time) {
  const travel = time * 28 % 72;
  for (const [y, height, floor] of [[3, DOCK_RAIL_Y - 3, false], [DOCK_DECK_Y, 13, true]]) {
    const surface = ctx.createLinearGradient(0, y, 0, y + height);
    surface.addColorStop(0, floor ? '#344e58dc' : '#101c27c9');
    surface.addColorStop(.27, '#273e49cf');
    surface.addColorStop(.8, '#10222cd6');
    surface.addColorStop(1, floor ? '#0d192600' : '#0b1821bf');
    ctx.fillStyle = surface;
    ctx.fillRect(0, y, W, height);
    for (let x = -travel; x < W + 72; x += 72) {
      ctx.fillStyle = '#0e202bc9';
      ctx.fillRect(x + 4, y + 2, 12, height - 4);
      ctx.fillStyle = '#5b77808a';
      ctx.fillRect(x + 6, y + 3, 8, 1);
      ctx.fillRect(x + 21, floor ? y + 1 : y + 8, 31, 1);
      ctx.fillStyle = '#ab795388';
      ctx.fillRect(x + 57, y + 5, 5, 2);
      if (floor) {
        ctx.fillStyle = '#ba8b5a35';
        ctx.fillRect(x + 58, y + 10, 4, 2);
      }
    }
  }
}

function drawDockReflection(x, width, color, time) {
  ctx.save();
  for (let i = 0; i < 9; i++) {
    ctx.globalAlpha = .25 * (1 - i / 9);
    ctx.fillStyle = color;
    const ripple = Math.sin(i * 2.4 + time * 4) * 5;
    ctx.fillRect(x - width / 2 + ripple, H - 31 + i * 2, width * (.55 + i * .027), 1);
  }
  ctx.restore();
}

function drawDockHazards(s) {
  for (const hazard of s.hazards) {
    const frame = dockHazard(hazard, s.time);
    if (!frame) continue;
    ctx.save();
    ctx.translate(frame.x, frame.y);
    if (hazard.kind === 'cargo') {
      const startX = frame.anchor - frame.x, startY = DOCK_RAIL_Y - frame.y;
      const endX = frame.eyeX - frame.x, endY = frame.eyeY - frame.y;
      ctx.strokeStyle = '#112029';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.strokeStyle = '#9b8667';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      const length = Math.hypot(endX - startX, endY - startY);
      ctx.fillStyle = '#d0aa81';
      for (let along = 6; along < length; along += 6) {
        const ratio = along / length;
        ctx.fillRect(startX + ratio * (endX - startX) - 1, startY + ratio * (endY - startY), 2, 1);
      }
      ctx.fillStyle = '#324b57';
      ctx.fillRect(startX - 18, startY - 5, 36, 11);
      ctx.fillStyle = '#718995';
      ctx.fillRect(startX - 15, startY - 3, 30, 2);
      ctx.fillStyle = '#e5a667';
      ctx.fillRect(startX - 3, startY + 2, 6, 2);
      ctx.rotate(frame.angle);
      drawArt(ctx, 'dock-cargo', -26, -16, 52, 36);
      const side = Math.sign(frame.swingDirection);
      drawDockLamp(side * 20, -3, 5, 5, '#ffc477', .32 + .65 * Math.abs(frame.swingDirection));
    } else {
      const base = DOCK_DECK_Y - frame.y;
      drawArt(ctx, 'dock-vent', -28, base - 34, 56, 35);
      if (frame.warning) {
        const charge = 1 + Math.floor(frame.warningProgress * 3);
        for (let i = 0; i < charge; i++) drawDockLamp(-7 + i * 7, base - 22, 4, 5, '#ffc477', .85);
      } else if (frame.active) {
        drawDockLamp(0, base - 29, 13, 3, '#90fcf6', .85);
      }
      if (frame.active) {
        const outlet = base - 33;
        const core = ctx.createLinearGradient(0, -13, 0, outlet);
        core.addColorStop(0, '#70dbef00');
        core.addColorStop(.38, '#7ce4f37a');
        core.addColorStop(1, '#e1fff6');
        ctx.globalAlpha = .28 + frame.jet * .64;
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.moveTo(-5, outlet);
        ctx.bezierCurveTo(-8, outlet * .66, -17, 8, 0, -15);
        ctx.bezierCurveTo(14, 7, 8, outlet * .62, 5, outlet);
        ctx.fill();
        for (let i = 0; i < 16; i++) {
          const height = base - 33;
          const y = height - (s.time * 119 + i * 13) % height;
          const x = Math.sin(i * 3.1 + s.time * 8) * (4 + (height - y) * .075);
          ctx.fillStyle = i % 3 ? '#70ccda' : '#dffffb';
          ctx.fillRect(x, y, i % 3 ? 2 : 3, 2);
        }
      }
    }
    ctx.restore();
    drawDockReflection(frame.x, 33, hazard.kind === 'cargo' ? '#e5ad6a' : '#81eaf7', s.time);
  }
}

function drawDockVapor(s) {
  for (const hazard of s.hazards) {
    if (hazard.kind !== 'vent') continue;
    const frame = dockHazard(hazard, s.time);
    if (!frame?.vapor) continue;
    ctx.save();
    const count = reducedEffects ? 8 : 19;
    for (let i = 0; i < count; i++) {
      const rise = (i / count + s.time * .77) % 1;
      const y = DOCK_VENT_OUTLET - rise * 166;
      const spread = 4 + rise * 33;
      const x = frame.x + Math.sin(i * 2.4 + s.time * 2.8) * spread * .71 - rise * 12;
      const radius = 4 + rise * 14;
      const mist = ctx.createRadialGradient(x, y, 0, x, y, radius);
      mist.addColorStop(0, '#b4e4e6');
      mist.addColorStop(1, '#98c6d000');
      ctx.globalAlpha = frame.vapor * (1 - rise) * (y < frame.y ? .25 : .16);
      ctx.fillStyle = mist;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    ctx.restore();
  }
}

function drawDockLamp(x, y, width, height, color, strength) {
  ctx.save();
  ctx.globalAlpha *= strength;
  ctx.drawImage(lightTexture(color), x - width, y - height - 2, width * 2, height * 2 + 4);
  ctx.fillStyle = color;
  ctx.fillRect(x - width / 2, y - height / 2, width, height);
  ctx.restore();
}

function lightTexture(color) {
  if (!lightTextures.has(color)) {
    const texture = document.createElement('canvas');
    texture.width = texture.height = 32;
    const painter = texture.getContext('2d');
    const glow = painter.createRadialGradient(16, 16, 1, 16, 16, 16);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'transparent');
    painter.globalAlpha = .56;
    painter.fillStyle = glow;
    painter.fillRect(0, 0, 32, 32);
    lightTextures.set(color, texture);
  }
  return lightTextures.get(color);
}

function drawGateSignal(time, towardSupport) {
  const phase = time * 2.1 % 1;
  for (let i = 0; i < 3; i++) {
    const position = towardSupport ? i : 2 - i;
    const strength = reducedEffects ? .82 : .35 + .62 * (1 - Math.abs(phase - position / 2));
    const y = 5 + i * 3;
    for (const x of [-6, 6]) drawDockLamp(x, y, 4, 1.5, '#ffc477', strength);
  }
  const tip = towardSupport ? 12 : 4;
  drawDockLamp(0, tip, 3, 2, '#fff0aa', .88);
}

function drawSluiceHalf(reach) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(-26, 0, 52, reach + 4);
  ctx.clip();
  for (const x of [-23, 17]) {
    for (let y = reach; y > -12; y -= 10) drawArt(ctx, 'dock-sluice-rail', x, y - 10, 6, 11);
  }
  for (const x of [-13, 7]) {
    ctx.fillStyle = '#172831';
    ctx.fillRect(x - 1, 13, 8, Math.max(0, reach - 11));
    ctx.fillStyle = '#8c6b5c';
    ctx.fillRect(x + 1, 13, 5, Math.max(0, reach - 11));
    ctx.fillStyle = '#d9ac8a';
    ctx.fillRect(x + 2, 13, 1, Math.max(0, reach - 11));
    drawGateHardware('dock-sluice-cylinder', x - 1, 8, 24, reach - 28);
  }
  drawGateHardware('dock-sluice-plate', -17, 34, 18);
  ctx.restore();
}

function drawClampHalf(reach) {
  const wrist = { x: 0, y: 13 };
  const length = 91;
  const shoulderY = reach - 7;
  const halfRise = (shoulderY - wrist.y) / 2;
  // The shoulder slides along the gantry so both links keep their original length.
  const bend = 16 * (1 - smooth(Math.abs(halfRise) / length));
  const elbowRise = halfRise - bend;
  const elbow = { x: Math.sqrt(length ** 2 - elbowRise ** 2), y: wrist.y + elbowRise };
  const shoulder = { x: elbow.x + Math.sqrt(length ** 2 - (shoulderY - elbow.y) ** 2), y: shoulderY };
  ctx.save();
  ctx.beginPath();
  ctx.rect(-26, 0, 232, reach + 4);
  ctx.clip();
  drawGateHardware('dock-clamp-mount', shoulder.x - 12, 24, 28, reach - 26);
  ctx.strokeStyle = '#111f2a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(shoulder.x, shoulder.y);
  ctx.quadraticCurveTo(elbow.x + 14, elbow.y + 15, wrist.x + 7, wrist.y);
  ctx.stroke();
  ctx.strokeStyle = '#566c76';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  drawDockLink(shoulder, elbow, length, 15);
  drawDockLink(elbow, wrist, length, 15);
  for (const pin of [shoulder, elbow, wrist]) {
    drawArt(ctx, 'dock-clamp-pin', pin.x - 6, pin.y - 6, 12, 12);
  }
  drawGateHardware('dock-clamp-jaw', -15, 30, 17);
  ctx.restore();
}

function drawDockLink(from, to, length, width) {
  ctx.save();
  ctx.translate(from.x, from.y);
  ctx.rotate(Math.atan2(to.y - from.y, to.x - from.x));
  const half = width / 2;
  ctx.beginPath();
  ctx.moveTo(-2, -half + 3);
  ctx.lineTo(3, -half);
  ctx.lineTo(length - 4, -half);
  ctx.lineTo(length + 1, -half + 4);
  ctx.lineTo(length + 1, half - 3);
  ctx.lineTo(length - 4, half);
  ctx.lineTo(3, half);
  ctx.lineTo(-2, half - 3);
  ctx.closePath();
  ctx.strokeStyle = '#101b23';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();
  ctx.fillStyle = '#684839';
  ctx.fillRect(-3, -half, length + 6, width);
  drawArt(ctx, 'dock-clamp-metal', 2, -half + 1, length - 4, width - 2);
  ctx.fillStyle = '#c3936b';
  ctx.fillRect(3, -half + 1, length - 7, 1);
  ctx.fillStyle = '#382c2b';
  ctx.fillRect(3, half - 2, length - 6, 1);
  ctx.restore();
}

function drawGateHardware(name, x, width, height, y = 0) {
  ctx.save();
  ctx.scale(1, -1);
  drawArt(ctx, name, x, -y - height, width, height);
  ctx.restore();
}

function drawDockRim() {
  const halo = ctx.createLinearGradient(0, -6, 0, 2);
  halo.addColorStop(0, '#7bffe100');
  halo.addColorStop(1, '#7bffe170');
  ctx.fillStyle = halo;
  ctx.fillRect(-15, -6, 30, 8);
  ctx.fillStyle = '#adffe7';
  ctx.fillRect(-14, 0, 28, 1);
  ctx.fillRect(-14, 1, 2, 3);
  ctx.fillRect(12, 1, 2, 3);
}

function drawShip(target, ship, x, y, time, scale = 1, loadout = null) {
  const frame = ship.frames[Math.floor(time * 16) % ship.frames.length];
  const img = art[frame];
  const w = Math.round(ship.width * scale);
  const h = Math.round(ship.height * scale);
  target.save();
  target.imageSmoothingEnabled = false;
  target.translate(x, y);
  if (loadout && frame === 'saetta-b') {
    target.rotate(loadout.pitch * (reducedEffects ? .55 : 1));
    drawSaettaThrust(target, loadout, w);
  }
  if (frame === 'ship') {
    target.save();
    target.rotate(Math.PI / 2);
    target.drawImage(img, 0, 0, 16, 24, -h / 2, -w / 2, h, w);
    target.restore();
  } else if (frame === 'saetta-b') {
    drawArt(target, frame, -w / 2, -h / 2, w, h);
  } else {
    target.drawImage(img, -w / 2, -h / 2, w, h);
  }
  if (loadout) {
    drawModules(target, loadout, frame === 'saetta-b');
    drawHullDamage(target, loadout, w, h);
  }
  target.restore();
}

function drawSaettaThrust(target, s, width) {
  const throttle = s.thrust;
  const ripple = reducedEffects ? 0 : (Math.sin(s.time * 17) + Math.sin(s.time * 29) * .35) * (1 + throttle * .6);
  const exhaust = 5 + 15 * throttle + ripple;
  const nozzle = -width / 2 + 3;
  const plume = target.createLinearGradient(nozzle - exhaust, 0, nozzle, 0);
  plume.addColorStop(0, '#4fdccb00');
  plume.addColorStop(.64, '#4af3d9aa');
  plume.addColorStop(1, '#e2fff4');
  target.save();
  target.globalAlpha = .47 + throttle * .53;
  target.fillStyle = plume;
  for (const y of [-2, 3]) {
    target.beginPath();
    target.moveTo(nozzle, y - 1.5 - throttle);
    target.quadraticCurveTo(nozzle - exhaust * .52, y - 1.4, nozzle - exhaust, y);
    target.quadraticCurveTo(nozzle - exhaust * .52, y + 1.4, nozzle, y + 1.5 + throttle);
    target.fill();
    target.fillStyle = '#d3fff2';
    target.fillRect(nozzle - 2 - 4 * throttle, y - .5, 3 + 4 * throttle, 1);
    target.fillStyle = plume;
  }
  target.restore();
}

function drawArt(target, name, x, y, width, height) {
  const region = artRegions[name];
  if (height === undefined) height = Math.round(width * region.h / region.w);
  target.save();
  target.imageSmoothingEnabled = true;
  target.drawImage(region.image, region.x, region.y, region.w, region.h, x, y, width, height);
  target.restore();
}

function drawModules(target, s, saetta) {
  if (s.modules.double) {
    if (saetta) {
      drawArt(target, 'cannons', 5, 3, 21);
      if (s.modules.double > 1) drawArt(target, 'cannons', 7, -9, 19);
    } else {
      for (const y of [-8, 6]) {
        target.fillStyle = '#243a43';
        target.fillRect(1, y, 13 + s.modules.double * 2, 4);
        target.fillStyle = '#93e9eb';
        target.fillRect(4, y, 7 + s.modules.double * 2, 1);
      }
    }
  }
  if (s.modules.fan) {
    for (const y of [-8, 7]) {
      target.fillStyle = '#203b44';
      target.fillRect(-15, y, 8 + 2 * s.modules.fan, 4);
      target.fillStyle = '#97e695';
      target.fillRect(-12, y + 1, 4 + s.modules.fan, 1);
    }
  }
  if (s.modules.ion) {
    if (saetta) drawArt(target, 'emitter', -9, 4, 12 + s.modules.ion * 2);
    else {
      target.fillStyle = '#8375ad';
      target.fillRect(8, -3, 10 + s.modules.ion * 2, 4);
      target.fillStyle = '#e2c6ff';
      target.fillRect(13, -2, 7 + s.modules.ion, 1);
    }
  }
  for (const [type, x, y] of [['seeker', 7, -7], ['burst', 0, 7], ['ricochet', -14, -7]]) {
    if (!s.modules[type]) continue;
    target.fillStyle = '#293f47';
    target.fillRect(x - 1, y - 2, 8, 4);
    target.fillStyle = specials[type].color;
    target.fillRect(x, y - .5, 3 + s.modules[type], 1);
  }
  if (s.shield) {
    if (saetta) drawArt(target, 'generator', -13, -3, 11);
    else {
      target.fillStyle = '#2c605c';
      target.fillRect(-9, -6, 9, 5);
      target.fillStyle = '#97ffe0';
      target.fillRect(-7, -5, s.shield + 2, 2);
    }
  }
  if (s.rate) {
    target.fillStyle = '#85d8d1';
    target.fillRect(-21, -2, 5 + s.rate, 3);
  }
  if (s.lives > 3) {
    target.fillStyle = '#d2bc9e';
    target.fillRect(-13, 5, 6, 3);
    target.fillStyle = '#70e4bd';
    target.fillRect(-12, 6, s.lives - 2, 1);
  }
  if (s.health < 3) {
    target.fillStyle = '#392d38';
    target.fillRect(-1, -6, 4 - s.health, 2);
    target.fillStyle = '#e0a970';
    target.fillRect(0, -6, 1, 1);
  }
  if (s.ammo[s.special]) {
    const hardware = {
      missile: [-5, 6, 8, 3], ray: [6, -6, 11, 2], wave: [-12, 4, 5, 4],
      bomb: [-4, 8, 9, 4], swarm: [-14, -8, 7, 3]
    }[s.special];
    const [x, y, w, h] = hardware;
    target.fillStyle = '#27313c';
    target.fillRect(x - 1, y - 1, w + 2, h + 2);
    target.fillStyle = specials[s.special].color;
    target.fillRect(x + 1, y, w - 2, h > 2 ? 2 : 1);
  }
  if (s.droneLaunch) {
    for (const [x, y] of droneRails.slice(s.droneLaunch.next)) drawDrone(target, x, y, .58);
  }
  if (s.plasmaLaunch) drawPlasmaCannon(target, s.plasmaLaunch);
  if (s.install > 0) {
    target.globalAlpha = s.install * 2.4;
    target.strokeStyle = '#e4fff0';
    target.beginPath();
    target.ellipse(0, 0, 22 + (1 - s.install * 3) * 6, 14, 0, 0, Math.PI * 2);
    target.stroke();
  }
}

function drawBoss(boss) {
  if (boss.kind === 'serpent') {
    drawSerpent(boss);
    return;
  }
  if (boss.kind === 'dock') {
    drawDockBoss(boss);
    return;
  }
  ctx.save();
  ctx.translate(boss.x, boss.y);
  drawArt(ctx, 'sentinella-corazzata', -45, -35, 92, 70);
  if (boss.phase === 2) drawSentryCore(boss.phaseAge);
  drawBossWear(boss, sentryWearMarks);
  if (!boss.preview && boss.windup < .72 && boss.attack !== 'gate') {
    for (const [index, [x, y]] of sentryPorts.entries()) {
      if (boss.attack === 'cross' && index === 1) continue;
      if (boss.attack === 'lance' && index !== 1) continue;
      const charge = smooth((.72 - boss.windup) / .72);
      drawDockLamp(x, y, 5 + charge * 4, 4 + charge * 2,
        boss.attack === 'lance' ? '#fff1aa' : '#ffc477', .32 + charge * .66);
    }
  }
  ctx.restore();
  if (!boss.preview && boss.phase === 2) drawSalvoCannons(boss);
  if (boss.armorOrigin && boss.phaseAge < 1.8) drawSheddingArmor(boss);
}

function serpentScales(boss) {
  const scales = [];
  let previous = { x: boss.x + 19, y: boss.y, size: 33 };
  for (const [index, part] of boss.parts.entries()) {
    const steps = Math.max(1, Math.ceil(Math.hypot(part.x - previous.x, part.y - previous.y) / (part.size * .37)));
    for (let step = 1; step <= steps; step++) {
      const t = step / steps;
      scales.push({ x: previous.x + (part.x - previous.x) * t,
        y: previous.y + (part.y - previous.y) * t, size: previous.size + (part.size - previous.size) * t,
        index: index + t - 1, joint: step === steps });
    }
    previous = part;
  }
  return scales;
}

function drawSerpent(boss) {
  const config = serpentAttackTimes[boss.attack];
  const charging = boss.attackAge >= 0 && boss.attackAge < config.windup;
  const charge = charging ? smooth(boss.attackAge / config.windup) : 0;
  const tailStriking = boss.attack === 'tail' && boss.released && boss.attackAge < config.windup + config.action;
  const tailMarker = boss.attack === 'tail' ? charge : 0;
  const mutated = boss.phase === 2;
  const opacity = ctx.globalAlpha;
  const scales = serpentScales(boss);
  for (let i = scales.length - 1; i >= 0; i--) {
    const part = scales[i];
    const previous = scales[i - 1] ?? { x: boss.x + 19, y: boss.y };
    const next = scales[i + 1] ?? part;
    ctx.save();
    ctx.translate(part.x, part.y);
    const tangent = Math.atan2(next.y - previous.y, next.x - previous.x);
    ctx.rotate(Math.atan2(Math.sin(tangent), Math.abs(Math.cos(tangent))) * (mutated ? .56 : .86));
    if (Math.cos(tangent) < 0) ctx.scale(-1, 1);
    const ridge = charging && ['scale', 'spines'].includes(boss.attack) ? charge * 4 : 0;
    if (mutated) {
      const growth = smooth((boss.phaseAge - part.index * .038) / .64);
      if (growth < 1) {
        ctx.globalAlpha = opacity * (1 - growth);
        drawArt(ctx, 'serpe-segmento', -part.size / 2, -part.size * .42 - ridge, part.size, part.size * .84);
      }
      ctx.globalAlpha = opacity * growth;
      drawMutatedSegment(part.size, ridge, part.joint ? Math.round(part.index) : 1);
      ctx.globalAlpha = opacity;
    } else {
      drawArt(ctx, 'serpe-segmento', -part.size / 2, -part.size * .42 - ridge, part.size, part.size * .84);
    }
    const joint = Math.round(part.index);
    if (part.joint && joint % 3 === 0 && (boss.wear ?? 0) > .17 + joint * .029) {
      ctx.strokeStyle = '#ae4655';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-part.size * .23, -part.size * .16);
      ctx.lineTo(-part.size * .04, -part.size * .22);
      ctx.lineTo(part.size * .16, -part.size * .1);
      ctx.stroke();
    }
    if ((tailMarker > 0 || tailStriking) && part.joint && part.index >= 8) {
      ctx.globalAlpha = opacity * (tailStriking ? .88 : tailMarker * .98);
      ctx.fillStyle = '#d7cc9d';
      ctx.fillRect(-part.size * .3, -part.size * .28, part.size * .52, 2.2);
    }
    ctx.restore();
  }
  ctx.save();
  ctx.translate(boss.x, boss.y);
  const attackProgress = clamp((boss.attackAge - config.windup) / config.action, 0, 1);
  const lunge = boss.attack === 'bite' ? Math.sin(attackProgress * Math.PI) : 0;
  const breath = Math.sin(boss.age * 4);
  const flinch = boss.impact ? clamp((boss.impact.until - state.time) / .12, 0, 1) : 0;
  ctx.rotate((boss.headTilt ?? 0) + breath * .035 - (boss.attack === 'bite' ? charge * .13 : 0) + lunge * .12);
  if (boss.attack === 'bite' && charging) {
    ctx.fillStyle = '#59463b';
    ctx.beginPath();
    ctx.ellipse(19, 8, 11 + charge * 12, 9 + charge * 7, .14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c99f75';
    ctx.globalAlpha = opacity * charge * .66;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(14 + i * 6, 8, 4, 8 + charge * (6 - i), .3, .18, Math.PI * .83);
      ctx.stroke();
    }
    ctx.globalAlpha = opacity;
  }
  const spit = boss.attack === 'venom' ? Math.sin(attackProgress * Math.PI) : 0;
  const jawAngle = -.02 + breath * .028 - charge * (boss.attack === 'bite' ? .19 : .06) -
    lunge * .24 - spit * .16 + flinch * .045;
  if (mutated) drawMutatedJaw(boss.deathJaw ?? lunge * .22);
  else drawSerpentJaw(jawAngle);
  drawSerpentWear(boss);
  if (boss.attack === 'bite' && charging) {
    ctx.globalAlpha = opacity * charge * .54;
    ctx.strokeStyle = '#d6a17a';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(19 + i * 5, 9, 3.5, 8 + charge * (5 - i), .3, .4, Math.PI * .83);
      ctx.stroke();
    }
    ctx.globalAlpha = opacity;
  }
  if (boss.attack === 'venom' && charging) {
    const poison = ctx.createRadialGradient(-19, 6, 0, -19, 6, 9);
    poison.addColorStop(0, '#dbeb9a');
    poison.addColorStop(.42, '#92ad47a0');
    poison.addColorStop(1, '#697d3800');
    ctx.globalAlpha = opacity * charge * .86;
    ctx.fillStyle = poison;
    ctx.beginPath();
    ctx.ellipse(-19, 7, 3 + charge * 7, 2 + charge * 3, -.24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (boss.moltOrigin && boss.phaseAge < 1.45) drawSerpentMolt(boss);
}

function drawMutatedJaw(angle) {
  const jaw = [[-46, 8], [-32, 7], [-22, 7], [-13, 9], [-4, 17], [-13, 25], [-46, 25]];
  ctx.save();
  ctx.beginPath();
  ctx.rect(-59, -35, 115, 69);
  ctx.moveTo(...jaw[0]);
  for (const point of jaw.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.clip('evenodd');
  drawArt(ctx, 'serpe-mutata', -46, -31, 94, 56);
  ctx.restore();
  ctx.save();
  ctx.translate(-7, 12);
  ctx.rotate(-angle);
  ctx.translate(7, -12);
  tracePlate(jaw);
  ctx.clip();
  drawArt(ctx, 'serpe-mutata', -46, -31, 94, 56);
  ctx.restore();
}

function drawMutatedSegment(size, ridge, index) {
  const variant = index % 2 ? 0 : index < 3 ? 1 : 2;
  const sprite = mutatedSegments[variant] ??= makeMutatedSegment(variant);
  ctx.drawImage(sprite, -16 * size / 32, -25 * size / 32 - ridge, size * 39 / 32, size * 38 / 32);
}

function makeMutatedSegment(variant) {
  const sprite = document.createElement('canvas');
  sprite.width = 234;
  sprite.height = 228;
  const ctx = sprite.getContext('2d');
  ctx.save();
  ctx.setTransform(6, 0, 0, 6, 96, 150);
  const skin = ctx.createLinearGradient(0, -8, 0, 12);
  skin.addColorStop(0, '#302439');
  skin.addColorStop(.59, '#4d344c');
  skin.addColorStop(1, '#7b362f');
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(0, 1, 15, 11, -.07, 0, Math.PI * 2);
  ctx.fill();
  if (variant) {
    const images = art['serpe-mutata'];
    const x = -6;
    const y = variant === 1 ? -24 : -20;
    const width = variant === 1 ? 27 : 24;
    const height = -5 - y;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width / 385, height / 145);
    tracePlate([[1, 141], [36, 111], [89, 61], [176, 21], [266, 1], [339, 8], [385, 40],
      [331, 31], [252, 39], [176, 69], [122, 114], [103, 145], [62, 129]], ctx);
    ctx.clip();
    ctx.drawImage(images, 958, 4, 385, 145, 0, 0, 385, 145);
    ctx.restore();
  }
  for (const [x, y, width, height] of [[-13, 2, 26, 10], [-12, -9, 29, 13]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width / 420, height / 184);
    tracePlate([[0, 85], [84, 36], [184, 12], [279, 44], [420, 2], [394, 73],
      [329, 138], [225, 180], [135, 157], [53, 146]], ctx);
    ctx.clip();
    ctx.drawImage(art['serpe-mutata'], 1050, 337, 420, 184, 0, 0, 420, 184);
    ctx.strokeStyle = '#d39352';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(48, 143);
    ctx.bezierCurveTo(170, 179, 276, 208, 413, 33);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  return sprite;
}

function drawSerpentWear(boss) {
  ctx.save();
  for (const [index, [x, y, angle]] of [[-13, -7, -.52], [10, 7, -.62], [22, -9, -.42], [14, -3, -.65]].entries()) {
    const revealed = smooth(((boss.wear ?? 0) - .08 - index * .19) / .18);
    if (!revealed) continue;
    ctx.save();
    ctx.globalAlpha *= revealed * .83;
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#3c1428';
    ctx.beginPath();
    ctx.moveTo(-5.6, 0);
    ctx.quadraticCurveTo(-.3, 1.1, 5.6, -.4);
    ctx.stroke();
    ctx.lineWidth = .85;
    ctx.strokeStyle = '#e27779';
    ctx.beginPath();
    ctx.moveTo(-4.3, .6);
    ctx.quadraticCurveTo(0, 1.45, 4.1, .49);
    ctx.stroke();
    ctx.restore();
  }
  if (boss.impact?.until > state.time) {
    const { x, y, until } = boss.impact;
    const opacity = clamp((until - state.time) / .12, 0, 1);
    drawDockLamp(x, y, 2.4, 1, '#edcaa0', opacity * .55);
  }
  ctx.restore();
}

function drawSerpentMolt(boss) {
  const age = boss.phaseAge;
  ctx.save();
  ctx.globalAlpha = 1 - smooth((age - .8) / .65);
  for (let i = 0; i < 8; i++) {
    const x = boss.moltOrigin.x + 12 + i * 7 - (36 + i * 4) * age;
    const y = boss.moltOrigin.y + (i % 2 ? 19 : -19) * (1 + age) + age * age * 29;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(age * (i % 2 ? 3 : -3.5));
    drawArt(ctx, 'serpe-segmento', -8, -6, 16, 13);
    ctx.restore();
  }
  ctx.restore();
}

function drawSerpentJaw(angle) {
  const jaw = [[-36, 7], [-22, 7], [-10, 3], [5, 6], [7, 21], [-36, 21]];
  ctx.save();
  ctx.beginPath();
  ctx.rect(-39, -25, 80, 51);
  ctx.moveTo(...jaw[0]);
  for (const point of jaw.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.clip('evenodd');
  drawArt(ctx, 'serpe-testa', -37, -21, 74, 42);
  ctx.restore();
  ctx.save();
  ctx.translate(4, 6);
  ctx.rotate(angle);
  ctx.translate(-4, -6);
  tracePlate(jaw);
  ctx.clip();
  drawArt(ctx, 'serpe-testa', -37, -21, 74, 42);
  ctx.restore();
}

function drawBossWear(boss, marks) {
  const wear = boss.wear ?? 0;
  const opacity = ctx.globalAlpha;
  ctx.save();
  for (const [index, [x, y]] of marks.entries()) {
    const revealed = smooth((wear - (.035 + index * .115)) / .14);
    if (revealed <= 0) continue;
    const exposed = smooth((wear - .47 - index * .06) / .31);
    ctx.globalAlpha = opacity * revealed;
    ctx.lineWidth = 2.8 + exposed * 1.75;
    ctx.strokeStyle = '#211923';
    ctx.beginPath();
    ctx.moveTo(x - 9, y - 4);
    ctx.lineTo(x - 3, y - 1);
    ctx.lineTo(x + 1, y - 2);
    ctx.lineTo(x + 7, y + 4);
    ctx.moveTo(x + 1, y - 2);
    ctx.lineTo(x + 5, y - 5);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#f1b591';
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 2.8);
    ctx.lineTo(x - 3, y + .3);
    ctx.lineTo(x + 1, y - .7);
    ctx.lineTo(x + 6, y + 4.8);
    ctx.stroke();
    if (exposed > 0) drawDockLamp(x, y, 4.5, 1.5, '#ffc077',
      exposed * (reducedEffects ? .56 : .41 + .45 * Math.sin(boss.age * 11 + index) ** 2));
  }
  if (boss.impact?.until > state.time) {
    const { x, y, until } = boss.impact;
    ctx.globalAlpha = opacity * clamp((until - state.time) / .12, 0, 1) * (reducedEffects ? .42 : .91);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#ffe2b6';
    ctx.beginPath();
    ctx.moveTo(x - 3, y + 2);
    ctx.lineTo(x + 3, y - 2);
    ctx.moveTo(x - 3, y - 3);
    ctx.lineTo(x + 2, y + 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSerpentMinion(enemy, size) {
  const region = artRegions[enemy.sprite];
  const height = size * region.h / region.w;
  const armored = enemy.role === 'scale';
  const prepare = smooth(1 - (enemy.pending - enemy.age) / .52);
  const columns = 12;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  for (let i = 0; i < columns; i++) {
    const side = i / (columns - 1);
    const width = size / columns;
    const ripple = Math.sin(enemy.age * (armored ? 13 : 17) - side * 6.4) * side * (armored ? 3 : 5);
    const flap = Math.sin(enemy.age * 14) * (armored ? .8 : 2.1) * Math.sin(side * Math.PI);
    const stretch = height + flap;
    ctx.drawImage(region.image, region.x + i * region.w / columns, region.y, region.w / columns, region.h,
      i * width - size / 2, -stretch / 2 + ripple, width + .38, stretch);
  }
  if (prepare > .22) {
    ctx.globalAlpha = prepare * .78;
    ctx.fillStyle = armored ? '#d9c9ad' : '#bfcf64';
    ctx.beginPath();
    if (armored) {
      for (let i = 0; i < 3; i++) ctx.rect(-4 + i * 4, -height * .38 - prepare * 3, 2, 1.2);
    } else {
      ctx.ellipse(-size * .31, 2, 2 + prepare * 2.5, 1 + prepare * 1.8, .12, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.restore();
}

function drawDockBoss(boss) {
  const warning = dockCharge(boss);
  ctx.save();
  ctx.translate(boss.x, boss.y);
  for (const sign of [-1, 1]) {
    ctx.save();
    ctx.translate(39, sign * 23);
    ctx.scale(1, sign);
    ctx.rotate(dockArmAngle(boss));
    ctx.scale(1, -1);
    drawArt(ctx, 'dock-boss-arm', -94, -27, 105, 37);
    ctx.restore();
  }
  drawArt(ctx, 'bacino-mobile', -57, -30, 114, 60);
  if (boss.phase === 2) drawDockExposedCore(boss, warning);
  drawBossWear(boss, dockWearMarks);
  ctx.restore();
  drawSalvoCannons(boss);
  if (boss.armorOrigin && boss.phaseAge < 1.8) drawSheddingArmor(boss, dockArmor, 'bacino-mobile', [-57, -30, 114, 60]);
  if (['arms', 'mines'].includes(boss.attack) && warning > 0) {
    const mines = boss.attack === 'mines';
    for (const sign of mines ? [-1, 1] : dockFiringArms(boss)) {
      const { x, y } = dockArmMuzzle(boss, sign);
      for (let i = 0; i < 3; i++) {
        drawDockLamp(x + 6 + i * 6, y - sign * (2 + i * 2), 4, 2, mines ? '#87f7c7' : '#ffb664',
          clamp(warning * 1.8 - (.5 - i * .2), 0, .9));
      }
      drawDockLamp(x, y, 8, 3, mines ? '#c1ffe4' : '#fff0bd', warning);
    }
  }
}

function drawDockExposedCore(boss, warning) {
  const power = smooth(boss.phaseAge / .65);
  for (const sign of [-1, 1]) {
    ctx.save();
    ctx.translate(4, sign * (17 + 12 * power));
    ctx.rotate(sign * .23 * power);
    ctx.fillStyle = '#1b2731';
    tracePlate([[-30, -5], [23, -4], [31, 0], [24, 7], [-28, 8]]);
    ctx.fill();
    ctx.strokeStyle = '#ad7a50';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#111922';
  tracePlate([[-31, -15], [21, -19], [33, -8], [31, 11], [17, 20], [-32, 15]]);
  ctx.fill();
  ctx.strokeStyle = '#be855b';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const y of [-12, 12]) {
    ctx.fillStyle = '#744f3d';
    ctx.fillRect(-22, y, 44, 2);
  }
  for (const y of [-6, 0, 6]) drawDockLamp(-6, y, 39, 3, '#90ffd9', .45 + .5 * power);
  drawDockLamp(-6, 0, 22, 3, '#fff9dd', .22 + warning * .65);
}

function tracePlate(points, target = ctx) {
  target.beginPath();
  target.moveTo(...points[0]);
  for (const point of points.slice(1)) target.lineTo(...point);
  target.closePath();
}

function drawSentryCore(age) {
  const ignition = smooth((age - .12) / .64);
  for (const { points } of armorPlates) {
    ctx.save();
    tracePlate(points);
    ctx.clip();
    ctx.fillStyle = '#211b25';
    ctx.fillRect(-13, -22, 42, 48);
    for (let x = -10; x < 26; x += 5) {
      ctx.fillStyle = '#563934';
      ctx.fillRect(x, -21, 2, 44);
      ctx.globalAlpha = ignition * .6;
      ctx.fillStyle = '#fb9755';
      ctx.fillRect(x + 2, -20, 1, 42);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    tracePlate(points);
    ctx.strokeStyle = '#8f5a46';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  const pulse = reducedEffects ? 1 : .9 + .1 * Math.sin(age * 5);
  ctx.fillStyle = '#17131c';
  ctx.beginPath();
  ctx.ellipse(6, 2, 13, 16, -.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#995745';
  ctx.stroke();
  const radius = 7 + 18 * ignition;
  const core = ctx.createRadialGradient(6, 2, 1, 6, 2, radius);
  core.addColorStop(0, '#fff2c9');
  core.addColorStop(.25, '#ffd88a');
  core.addColorStop(.47, '#ff8b45');
  core.addColorStop(1, '#ed512800');
  ctx.globalAlpha = ignition * pulse;
  ctx.fillStyle = core;
  ctx.fillRect(6 - radius, 2 - radius, radius * 2, radius * 2);
  ctx.globalAlpha = 1;
}

function drawSheddingArmor(boss, plates = armorPlates, sprite = 'sentinella-corazzata', dimensions = [-45, -35, 92, 70]) {
  const age = boss.phaseAge;
  for (const { points, vx, vy, spin } of plates) {
    ctx.save();
    const motion = reducedEffects ? .55 : 1;
    ctx.translate(boss.armorOrigin.x + vx * age * motion, boss.armorOrigin.y + (vy * age + 77 * age * age) * motion);
    ctx.rotate(spin * age * motion);
    ctx.globalAlpha = 1 - smooth((age - 1.25) / .55);
    tracePlate(points);
    ctx.clip();
    drawArt(ctx, sprite, ...dimensions);
    ctx.restore();
  }
}

const shotStyles = {
  pulse: ['#63ffde', 8, 1.8], fan: ['#a9f392', 5, 2.2],
  ion: ['#ae96ff', 11, 1.55], missile: ['#ffc466', 6, 2.6],
  swarm: ['#a6caff', 4.5, 2.4], bomb: ['#ffc78b', 6, 5],
  orb: ['#ff7848', 3.2, 3.2], seed: ['#ffb04c', 5, 3.5], needle: ['#ff96df', 8, 1.7],
  spark: ['#ed9a65', 5.5, 2.8], lance: ['#ffe2a1', 18, 2.1], slag: ['#98d7ce', 3.8, 2.5],
  seeker: ['#8edbff', 16, 1.25], burst: ['#ff9b72', 4.4, 3.8], ricochet: ['#ecc88b', 8, 2.15]
};

function drawShot(shot) {
  if (shot.style === 'venom' || shot.style === 'scale') {
    drawOrganicShot(shot);
    return;
  }
  if (shot.style === 'mine') {
    ctx.save();
    ctx.translate(shot.x, shot.y);
    ctx.rotate(shot.age * 4);
    ctx.fillStyle = '#224149';
    ctx.strokeStyle = '#8ed6c4';
    ctx.lineWidth = 1.15;
    tracePlate([[-6, 0], [-4, -4], [4, -4], [6, 0], [4, 4], [-4, 4]]);
    ctx.fill();
    ctx.stroke();
    drawDockLamp(0, 0, 3, 2.5, '#d6ffda', .48 + .45 * smooth(shot.age / shot.fuse));
    ctx.restore();
    return;
  }
  const [color, long, wide] = shotStyles[shot.style];
  ctx.save();
  ctx.translate(shot.x, shot.y);
  const angle = Math.atan2(shot.vy || 0, shot.vx);
  ctx.rotate(angle);
  if (shot.style === 'seeker' || shot.style === 'lance') {
    const beam = ctx.createLinearGradient(-long * 1.65, 0, long, 0);
    beam.addColorStop(0, color + '00');
    beam.addColorStop(.55, color);
    beam.addColorStop(1, '#fff9e6');
    ctx.strokeStyle = beam;
    ctx.lineWidth = wide * 1.35;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-long * 1.65, 0);
    ctx.lineTo(long, 0);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (shot.curve) {
    ctx.strokeStyle = '#ffc89588';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.quadraticCurveTo(-9, 0, -16, -Math.sign(shot.curve) * 2);
    ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.globalAlpha = .17;
  ctx.beginPath();
  ctx.ellipse(-1, 0, long + 2, wide + 1.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = .95;
  ctx.beginPath();
  ctx.ellipse(0, 0, long, wide, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shot.style === 'pulse' || shot.style === 'ion' ? '#e5fff7' : '#fff1d8';
  ctx.beginPath();
  ctx.ellipse(long * .29, -wide * .19, Math.max(1.25, long * .48), Math.max(.48, wide * .44), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawOrganicShot(shot) {
  ctx.save();
  ctx.translate(shot.x, shot.y);
  const angle = Math.atan2(shot.vy, shot.vx);
  ctx.rotate(angle + (shot.style === 'scale' ? shot.age * 7.6 : 0));
  if (shot.style === 'venom') {
    const wobble = Math.sin(shot.age * 17) * .65;
    const fluid = ctx.createLinearGradient(0, -5, 0, 6);
    fluid.addColorStop(0, '#d4dd79');
    fluid.addColorStop(.31, '#a8bb49');
    fluid.addColorStop(.7, '#768f32');
    fluid.addColorStop(1, '#3e5a24');
    ctx.fillStyle = '#3b4e23';
    ctx.beginPath();
    ctx.moveTo(-11, 0);
    ctx.quadraticCurveTo(0, -6, 5, -4);
    ctx.quadraticCurveTo(10, 0, 5, 4);
    ctx.quadraticCurveTo(0, 6, -11, 0);
    ctx.fill();
    ctx.fillStyle = fluid;
    ctx.beginPath();
    ctx.moveTo(-9, wobble);
    ctx.bezierCurveTo(-3, -1.5, -1, -4.7 - wobble, 4, -3.4);
    ctx.bezierCurveTo(10, -2.7, 8, 3.9 + wobble, 4, 4);
    ctx.bezierCurveTo(-1, 4.7, -4, 1.5, -9, wobble);
    ctx.fill();
    ctx.fillStyle = '#eff2ac';
    ctx.fillRect(2, -2.4, 3, 1.1);
    for (let i = 0; i < 4; i++) {
      const drop = (shot.age * 8 + i * .24) % 1;
      ctx.globalAlpha = (1 - drop) * .68;
      ctx.fillStyle = '#aeba5d';
      ctx.beginPath();
      ctx.ellipse(-9 - 18 * drop, Math.sin(i * 2.9 + shot.age * 4) * drop * 7,
        Math.max(.45, 1.8 - drop), Math.max(.4, 1.25 - drop), 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#4d4340';
    tracePlate([[-7, 2], [-3, -4], [4, -5], [8, 0], [1, 4]]);
    ctx.fill();
    ctx.fillStyle = '#b7ab8e';
    tracePlate([[-5, 1], [-2, -3], [4, -4], [6, 0], [1, 2]]);
    ctx.fill();
    ctx.fillStyle = '#e4d8ae';
    ctx.fillRect(-2, -2, 5, 1);
  }
  ctx.restore();
}
const specialProjectiles = { missile: 'missile', bomb: 'bomb', swarm: 'swarm' };

function drawDrone(target, x, y, scale = 1) {
  target.save();
  target.translate(x, y);
  target.scale(scale, scale);
  target.fillStyle = '#14242d';
  target.beginPath();
  target.moveTo(10, 0);
  target.lineTo(3, -3);
  target.lineTo(-5, -6);
  target.lineTo(-9, -5);
  target.lineTo(-6, -1);
  target.lineTo(-8, 3);
  target.lineTo(-5, 6);
  target.lineTo(3, 3);
  target.closePath();
  target.fill();
  target.fillStyle = '#23616b';
  target.fillRect(-6, -4, 8, 2);
  target.fillRect(-6, 2, 8, 2);
  target.fillStyle = '#87e8cb';
  target.fillRect(-3, -2, 9, 1);
  target.fillRect(-4, 2, 6, 1);
  target.fillStyle = '#72bcff';
  target.fillRect(1, -1, 4, 2);
  target.fillStyle = '#ddfff4';
  target.fillRect(-10, -1, 3, 2);
  target.restore();
}

function drawPlasmaCannon(target, launch) {
  const extension = plasmaExtension(launch);
  const tip = 15 + Math.round(17 * extension);
  target.fillStyle = '#10282e';
  target.fillRect(4, 3, tip - 3, 8);
  target.fillStyle = '#396a70';
  target.fillRect(5, 3, tip - 5, 2);
  target.fillStyle = '#75d9bd';
  target.fillRect(7, 5, Math.max(2, tip - 12), 1);
  target.fillStyle = '#84a1a1';
  target.fillRect(tip - 5, 4, 4, 6);
  target.fillStyle = '#181e29';
  target.fillRect(tip - 1, 5, 2, 4);
  if (!launch.fired) {
    const charge = smooth(launch.time / PLASMA_CHARGE);
    const radius = 2 + charge * 8;
    target.globalAlpha = .4 + charge * .6;
    for (let i = 0; i < 6; i++) {
      const angle = launch.time * 17 + i * Math.PI / 3;
      target.fillStyle = i % 2 ? '#f5aa65' : '#fff3ce';
      target.fillRect(tip + Math.cos(angle) * radius, 6 + Math.sin(angle) * radius, 1.5, 1.5);
    }
    target.fillStyle = '#ffdb9a';
    target.fillRect(tip - 1, 6, 2 + charge * 3, 2);
    target.globalAlpha = 1;
  }
}

function drawSpecialShot(shot) {
  ctx.save();
  ctx.translate(shot.x, shot.y);
  ctx.rotate(Math.atan2(shot.vy || 0, shot.vx));
  if (shot.style === 'bomb') {
    ctx.fillStyle = '#ffb06027';
    ctx.fillRect(-23, -2, 19, 4);
    ctx.fillStyle = '#592b31';
    ctx.fillRect(-6, -5, 12, 10);
    ctx.fillStyle = '#f48f58';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.fillStyle = '#ffd28b';
    ctx.fillRect(-3, -3, 6, 6);
    ctx.fillStyle = '#fff7de';
    ctx.fillRect(-2, -2, 4, 4);
    for (const [index, tilt] of [-.68, .68, 0].entries()) {
      ctx.save();
      ctx.rotate(tilt);
      ctx.strokeStyle = ['#ffb96a', '#e58d6e', '#e5f7cf'][index];
      ctx.lineWidth = index === 2 ? .7 : 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14 - index, 4 + index, 0, 0, Math.PI * 2);
      ctx.stroke();
      const orbit = shot.age * (7 + index * 2) + index * 2;
      ctx.fillStyle = '#fff1be';
      ctx.fillRect(Math.cos(orbit) * (14 - index) - 1, Math.sin(orbit) * (4 + index) - 1, 2, 2);
      ctx.restore();
    }
  } else if (shot.style === 'missile') {
    const tail = 22 + Math.sin(shot.age * 38) * 2.4;
    const exhaust = ctx.createLinearGradient(-tail - 12, 0, -11, 0);
    exhaust.addColorStop(0, '#46c7b600');
    exhaust.addColorStop(.63, '#48ddc585');
    exhaust.addColorStop(1, '#e8fff3');
    ctx.fillStyle = exhaust;
    ctx.beginPath();
    ctx.moveTo(-11, -2.35);
    ctx.quadraticCurveTo(-23, -2.25, -tail - 12, 0);
    ctx.quadraticCurveTo(-23, 2.25, -11, 2.35);
    ctx.fill();
    drawArt(ctx, 'saetta-razzo', -14, -5.3, 28, 10.6);
  } else {
    ctx.fillStyle = '#8fe8ff55';
    ctx.fillRect(-21, -1, 12, 2);
    drawDrone(ctx, 0, 0, .66 + .34 * smooth(shot.age / .32));
  }
  ctx.restore();
}

function drawRay(s) {
  const step = s.ray.step;
  const age = step * STEP;
  const blend = smooth(step / 16) * (1 - smooth((step - 223) / 17));
  const tick = step % RAY_TICK_STEPS;
  const surge = 1 - smooth(tick / 13);
  const x = s.x + 21;
  const y = s.y;
  const radius = (29 + 4 * surge) * blend;
  const alpha = reducedEffects ? .44 : .78;
  ctx.save();
  ctx.translate(x, y);
  if (radius > 1) {
    const beam = ctx.createLinearGradient(0, -radius, 0, radius);
    beam.addColorStop(0, '#6354da00');
    beam.addColorStop(.21, '#7661ff39');
    beam.addColorStop(.39, '#aa9fff9c');
    beam.addColorStop(.5, '#dff7ff');
    beam.addColorStop(.61, '#aa9fff9c');
    beam.addColorStop(.79, '#7661ff39');
    beam.addColorStop(1, '#6354da00');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = beam;
    ctx.fillRect(0, -radius, W - x, 2 * radius);
    ctx.fillStyle = '#f1faff';
    ctx.fillRect(0, -4 * blend, W - x, 8 * blend);
    if (!reducedEffects) {
      for (let i = 0; i < 28; i++) {
        const px = (i * 43.7 + age * (290 + i % 5 * 36)) % (W - x + 24);
        const side = i % 2 ? 1 : -1;
        const py = side * radius * (.26 + (i % 7) * .1) + Math.sin(i * 1.9 + age * 10) * 3;
        ctx.globalAlpha = blend * (.17 + i % 4 * .15);
        ctx.fillStyle = i % 3 ? '#c1cfff' : '#f4fdff';
        ctx.fillRect(px, py, 4 + i % 5 * 4, i % 5 ? 1 : 2);
      }
    }
  }
  const coreSize = 5 + 13 * blend + 2 * surge;
  const core = ctx.createRadialGradient(0, 0, 1, 0, 0, coreSize);
  core.addColorStop(0, '#fff');
  core.addColorStop(.29, '#dff5ff');
  core.addColorStop(.55, '#97aaffd8');
  core.addColorStop(1, '#a085ff00');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = core;
  ctx.fillRect(-coreSize, -coreSize, coreSize * 2, coreSize * 2);
  ctx.restore();
}

function drawRayShip(s) {
  const age = s.ray.step * STEP;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.strokeStyle = '#b9baff';
  ctx.globalAlpha = reducedEffects ? .28 : .54;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.ellipse(3, 0, 25 + 2 * Math.sin(age * 5), 14, -.13, age * 4, age * 4 + 4.7);
  ctx.stroke();
  if (!reducedEffects) {
    for (let i = 0; i < 16; i++) {
      const progress = (age * (1.45 + i % 4 * .14) + i * .291) % 1;
      const angle = i * 2.4 + age * 1.4;
      const px = Math.cos(angle) * (27 - 17 * progress) + 10 * progress;
      const py = Math.sin(angle) * (19 - 12 * progress);
      ctx.globalAlpha = .18 + progress * .66;
      ctx.fillStyle = i % 3 ? '#a9b5ff' : '#f3faff';
      ctx.fillRect(px, py, i % 3 ? 1 : 3, i % 3 ? 1 : 2);
    }
  }
  ctx.restore();
}

function drawSpecialEffects(s) {
  ctx.save();
  for (const effect of s.effects) {
    const impact = effect.kind === 'impact';
    const aftershock = effect.kind === 'aftershock';
    const duration = impact ? .63 : aftershock ? .7 : .23;
    const progress = effect.age / duration;
    if (progress < 0 || progress >= 1) continue;
    const color = impact || aftershock || effect.kind === 'muzzle' ? '#ffd59f' : specials[effect.kind].color;
    const radius = effect.kind === 'burst' ? 5 + effect.radius * smooth(progress) :
      impact ? 7 + 57 * (1 - (1 - progress) ** 2) : aftershock ? 17 + 65 * progress : 4 + 17 * progress;
    ctx.globalAlpha = (1 - progress) * (reducedEffects ? .45 : .85);
    ctx.strokeStyle = color;
    ctx.lineWidth = impact ? 4 * (1 - progress) + 1 : aftershock ? 1 : 2;
    ctx.beginPath();
    ctx.arc(effect.x, effect.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    if (impact) {
      const fireball = radius * (.86 - .34 * progress);
      const heat = ctx.createRadialGradient(effect.x, effect.y, 1, effect.x, effect.y, fireball);
      heat.addColorStop(0, '#fff4cb');
      heat.addColorStop(.24, '#ffd696d9');
      heat.addColorStop(.67, '#ec855a60');
      heat.addColorStop(1, '#e16b4800');
      ctx.fillStyle = heat;
      ctx.globalAlpha *= 1 - progress;
      ctx.fillRect(effect.x - fireball, effect.y - fireball, fireball * 2, fireball * 2);
    }
  }
  if (s.pulse > 0) {
    const radius = 18 + (.64 - s.pulse) * 780;
    ctx.globalAlpha = Math.min(reducedEffects ? .45 : .9, s.pulse * 2.1);
    for (const [offset, color, width] of [[0, '#f8b5ff', 2.4], [8, '#d484ffb0', 1], [16, '#ef98f977', 1]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(s.pulseX, s.pulseY, Math.max(1, radius - offset), 0, Math.PI * 2);
      ctx.stroke();
    }
    if (!reducedEffects) {
      for (let i = 0; i < 44; i++) {
        const wave = .64 - s.pulse;
        const angle = i * 2.39996 + wave * (i % 2 ? .72 : -.85);
        const distance = radius - (i % 9) * (2 + wave * 4);
        const x = s.pulseX + Math.cos(angle) * distance;
        const y = s.pulseY + Math.sin(angle) * distance;
        if (x < 0 || x > W || y < 0 || y > H) continue;
        ctx.fillStyle = i % 5 === 0 ? '#fff4ff' : '#f69aff';
        const size = i % 7 === 0 ? 3 : 1 + i % 2;
        ctx.fillRect(x, y, size, size);
      }
    }
  }
  ctx.restore();
  if (s.ray) drawRay(s);
}

function drawParticles(s) {
  ctx.save();
  for (const p of s.particles) {
    if (p.kind !== 'smoke') continue;
    const remaining = p.life / p.maxLife;
    const radius = p.size + (1 - remaining) * 8;
    ctx.globalAlpha = Math.sin(Math.PI * remaining ** .8) * .49;
    ctx.drawImage(smokeTexture(p.color), p.x - radius, p.y - radius, radius * 2, radius * 2);
  }
  for (const p of s.particles) {
    if (p.kind === 'smoke') continue;
    const remaining = p.life / p.maxLife;
    const speed = Math.hypot(p.vx, p.vy);
    if (p.kind === 'blood') {
      ctx.globalAlpha = smooth(remaining * 2.5) * .9;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size * (1 + Math.min(.95, speed / 90)), p.size * .67,
        Math.atan2(p.vy, p.vx), 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    const trail = Math.min(.033, 8 / Math.max(1, speed)) * remaining;
    ctx.globalAlpha = remaining ** 1.28;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = p.size;
    ctx.beginPath();
    ctx.moveTo(p.x - p.vx * trail, p.y - p.vy * trail);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    if (p.size > 1 && remaining > .66) {
      ctx.fillStyle = '#fff2d6';
      ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    }
  }
  ctx.restore();
}

function smokeTexture(color) {
  if (!smokeTextures.has(color)) {
    const texture = document.createElement('canvas');
    texture.width = texture.height = 64;
    const painter = texture.getContext('2d');
    const cloud = painter.createRadialGradient(32, 32, 0, 32, 32, 32);
    cloud.addColorStop(0, color);
    cloud.addColorStop(.55, color + '99');
    cloud.addColorStop(1, color + '00');
    painter.fillStyle = cloud;
    painter.fillRect(0, 0, 64, 64);
    smokeTextures.set(color, texture);
  }
  return smokeTextures.get(color);
}

function drawShieldArc(s, front) {
  const { angle, width, height } = shieldGeometry(s);
  const hit = s.shieldDischarge;
  const age = hit ? (s.time - hit.start) / SHIELD_DISCHARGE : 1;
  const start = front ? 0 : Math.PI;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(angle);
  ctx.globalAlpha = (front ? .62 : .34) * (s.shield ? 1 : Math.max(0, 1 - age));
  ctx.strokeStyle = '#81e9c4';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.ellipse(0, 0, width, height, 0, start, start + Math.PI);
  ctx.stroke();
  ctx.strokeStyle = '#54a99d';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, width - 2, height - 2, 0, start + .08, start + Math.PI - .08);
  ctx.stroke();
  for (let i = 0; i < s.shield; i++) {
    const position = (s.time * 1.9 + i * Math.PI * 2 / s.shield) % (2 * Math.PI);
    if ((position < Math.PI) !== front) continue;
    ctx.save();
    ctx.translate(Math.cos(position) * width, Math.sin(position) * height);
    ctx.rotate(Math.atan2(height * Math.cos(position), -width * Math.sin(position)));
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#17383d';
    ctx.fillRect(-3.5, -2, 7, 4);
    ctx.fillStyle = '#6ab6a7';
    ctx.fillRect(-2.5, -2, 5, 1);
    ctx.fillStyle = '#b7ffe0';
    ctx.fillRect(-1.5, -.5, 3, 1);
    ctx.restore();
  }
  if (age < 1) {
    const turn = Math.PI * 2;
    for (const direction of [-1, 1]) {
      for (let i = 0; i < 12; i++) {
        const distance = Math.max(0, age * 3.65 - i * .12);
        const position = ((hit.angle + direction * distance) % turn + turn) % turn;
        if ((position < Math.PI) !== front) continue;
        ctx.globalAlpha = (1 - age) ** .68 * (1 - i / 12) * (front ? 1 : .76);
        ctx.strokeStyle = i < 3 ? '#ecfff6' : '#62f5d2';
        ctx.lineWidth = i < 3 ? 2.7 : 1.6;
        ctx.beginPath();
        ctx.ellipse(0, 0, width + 1, height + 1, 0,
          Math.max(start, position - .077), Math.min(start + Math.PI, position + .077));
        ctx.stroke();
      }
    }
    const origin = (hit.angle + turn) % turn;
    if (age < .24 && (origin < Math.PI) === front) {
      ctx.globalAlpha = 1 - age / .24;
      ctx.fillStyle = '#f3fff4';
      ctx.fillRect(Math.cos(origin) * width - 2, Math.sin(origin) * height - 2, 4, 4);
    }
  }
  ctx.restore();
}

function drawPickupCue(s) {
  const cue = s.pickupCue;
  if (!cue || cue.until <= s.time) return;
  const remaining = cue.until - s.time;
  const { color } = specials[cue.type];
  const name = specials[cue.type].name + (baseModules.includes(cue.type) ? ' · ' + s.modules[cue.type] + '/2' : '');
  const region = artRegions[cue.type];
  const scale = region ? 17 / Math.max(region.w, region.h) : 1;
  const iconWidth = region ? Math.round(region.w * scale) : 17;
  const iconHeight = region ? Math.round(region.h * scale) : 17;
  ctx.save();
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'left';
  const width = Math.ceil(ctx.measureText(name).width) + 32;
  const x = Math.round(clamp(s.x - width / 2, 4, W - width - 4));
  const y = Math.round(s.y < 76 ? s.y + 21 : s.y - 42);
  ctx.globalAlpha = clamp(remaining / .24, 0, 1);
  ctx.fillStyle = '#211829ee';
  ctx.fillRect(x, y, width, 22);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 2, 22);
  drawCapsuleIcon(cue.type, x + 13, y + 11, iconWidth, iconHeight);
  ctx.fillStyle = '#fff0df';
  ctx.fillText(name, x + 26, y + 14);
  ctx.restore();
}

function drawCapsuleIcon(type, x, y, width, height) {
  if (artRegions[type]) {
    drawArt(ctx, type, x - width / 2, y - height / 2, width, height);
    return;
  }
  if (!augmentIcons.get(type)) augmentIcons.set(type, makeAugmentIcon(type));
  ctx.drawImage(augmentIcons.get(type), x - width / 2, y - height / 2, width, height);
}

function makeAugmentIcon(type) {
  const icon = document.createElement('canvas');
  icon.width = icon.height = 144;
  const paint = icon.getContext('2d');
  const color = specials[type].color;
  paint.setTransform(6, 0, 0, 6, 72, 72);
  const plate = paint.createLinearGradient(-7, -9, 8, 9);
  plate.addColorStop(0, '#64818e');
  plate.addColorStop(.23, '#334e5b');
  plate.addColorStop(.72, '#162730');
  plate.addColorStop(1, '#3c4e59');
  tracePlate([[-10, -5], [-5, -10], [5, -10], [10, -5], [10, 5], [5, 10], [-5, 10], [-10, 5]], paint);
  paint.fillStyle = plate;
  paint.fill();
  paint.strokeStyle = '#111a21';
  paint.lineWidth = 1.5;
  paint.stroke();
  tracePlate([[-8, -4], [-4, -8], [4, -8], [8, -4], [8, 4], [4, 8], [-4, 8], [-8, 4]], paint);
  paint.fillStyle = '#10212b';
  paint.fill();
  paint.strokeStyle = color + 'b8';
  paint.lineWidth = .7;
  paint.stroke();
  paint.strokeStyle = color;
  paint.fillStyle = color;
  paint.lineWidth = 1.45;
  paint.lineCap = 'round';
  paint.lineJoin = 'round';
  paint.beginPath();
  if (type === 'seeker') {
    paint.arc(2.2, -2.1, 3.2, -2.5, .82);
    paint.moveTo(-5.4, 5);
    paint.quadraticCurveTo(-4, .4, 2.2, -2.1);
    paint.moveTo(.1, -2.3);
    paint.lineTo(2.2, -2.1);
    paint.lineTo(1.6, .35);
  } else if (type === 'burst') {
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5 - Math.PI / 2;
      paint.moveTo(Math.cos(angle) * 3.1, Math.sin(angle) * 3.1);
      paint.lineTo(Math.cos(angle) * 6.2, Math.sin(angle) * 6.2);
    }
    paint.stroke();
    paint.beginPath();
    paint.moveTo(1.8, 0);
    for (let i = 1; i < 6; i++) {
      const angle = i * Math.PI / 3;
      paint.lineTo(Math.cos(angle) * 1.8, Math.sin(angle) * 1.8);
    }
    paint.fill();
    return icon;
  } else {
    paint.moveTo(-5.3, 3);
    paint.lineTo(-1.9, -3.1);
    paint.lineTo(1.6, 2.7);
    paint.lineTo(5.5, -3.4);
    paint.moveTo(2.8, -3.3);
    paint.lineTo(5.5, -3.4);
    paint.lineTo(5.9, -.6);
  }
  paint.stroke();
  return icon;
}

function drawPickupHalo(x, y, color, radius, strength) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, color + 'd9');
  glow.addColorStop(.36, color + '96');
  glow.addColorStop(.64, color + '40');
  glow.addColorStop(1, color + '00');
  ctx.save();
  ctx.globalAlpha = strength;
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

function hasTransitModules(s) {
  return s.shield || s.rate || s.lives > 3 || s.ammo[s.special] || baseModules.some((type) => s.modules[type]);
}

function drawTransitModules(s, outward, retracted) {
  const slots = [
    { type: 'double', rank: s.modules.double, x: 31, y: 2, width: 16 + s.modules.double * 3, color: '#b2eee0' },
    { rank: s.modules.fan, x: 47, y: 10, width: 14 + s.modules.fan * 2, color: '#9de696' },
    { rank: s.modules.ion, x: 21, y: -13, width: 15, color: '#c4bcff' },
    { rank: s.shield, x: 33, y: -15, width: 13, color: '#81f8de' },
    { rank: s.rate, x: 25, y: 17, width: 11, color: '#f7be83' },
    { rank: s.modules.seeker, x: 20, y: -7, width: 10, color: specials.seeker.color },
    { rank: s.modules.burst, x: 36, y: 12, width: 12, color: specials.burst.color },
    { rank: s.modules.ricochet, x: 49, y: -1, width: 9, color: specials.ricochet.color },
    { rank: s.lives > 3, x: 14, y: -22, width: 8, color: '#ffe1a0' },
    { rank: s.ammo[s.special], x: 41, y: -6, width: 12, color: specials[s.special].color }
  ];
  for (const [index, { type, rank, x, y, width, color }] of slots.entries()) {
    if (!rank) continue;
    const amount = smooth((retracted - index * .018) / .82);
    ctx.save();
    ctx.globalAlpha *= 1 - amount;
    for (const sign of [-1, 1]) {
      ctx.save();
      ctx.translate(sign * x * (1 - amount * .53), (y + (outward ? 4 : 0)) * (1 - amount * .45));
      ctx.rotate(sign * amount * -.42);
      tracePlate([[-width / 2, -2], [-width * .23, -5], [width * .34, -4], [width / 2, 0],
        [width * .37, 4], [-width * .4, 4]]);
      ctx.fillStyle = '#173840';
      ctx.fill();
      ctx.strokeStyle = '#507983';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillRect(-width * .28, -1.6, width * .53, 1.4);
      if (type === 'double') {
        ctx.fillStyle = '#10242f';
        for (const offset of rank > 1 ? [-3.5, 3.5] : [0]) {
          ctx.beginPath();
          ctx.ellipse(offset, 1.5, 2.4, 1.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }
}

function drawShipTransit(s, scene) {
  const outward = scene.kind === 'departure';
  const saetta = s.ship === ships[1];
  const stowing = s.transitStyle === 'stowed' && hasTransitModules(s);
  const hold = outward && stowing ? 1 : 0;
  const travel = outward ? clamp((scene.age - hold) / 2.65, 0, 1) : clamp(scene.age / 2.35, 0, 1);
  const distance = outward ? smooth((travel - .17) / .83) : 1 - smooth(travel / .79);
  const side = outward ? 1 - smooth(travel / .19) : smooth((travel - .79) / .21);
  const x = (outward ? s.x : 85) * (1 - distance) + 282 * distance;
  const y = (outward ? s.y : 135) * (1 - distance) + 122 * distance;
  const zoom = (1.28 - .65 * side) * Math.pow(1 - distance, 1.45) + .045;
  const folded = stowing ? outward ? smooth((scene.age - .17) / .76) : 1 - smooth((travel - .53) / .27) : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(zoom, zoom);
  ctx.globalAlpha = 1 - side;
  if (outward && side < .99) {
    for (const outlet of [-20, 20]) {
      const flare = ctx.createRadialGradient(outlet, 17, 1, outlet, 17, 22);
      flare.addColorStop(0, '#d7fff2');
      flare.addColorStop(.28, '#72ffe29c');
      flare.addColorStop(1, '#33ceb600');
      ctx.fillStyle = flare;
      ctx.fillRect(outlet - 22, -5, 44, 44);
    }
  }
  if (saetta) {
    const sprite = outward ? 'saetta-retro' : 'saetta-fronte';
    drawArt(ctx, sprite, -49, -32, 98, 64);
    drawTransitModules(s, outward, folded);
  } else {
    drawShip(ctx, s.ship, 0, 0, s.time, 1.3, s);
  }
  if (side > 0) {
    ctx.globalAlpha = side;
    ctx.scale(1.48, 1.48);
    if (stowing && outward) {
      drawShip(ctx, s.ship, 0, 0, s.time, 1, {
        ...s, pitch: 0, thrust: .7, modules: {}, shield: 0, rate: 0, lives: 3, ammo: {}
      });
      ctx.save();
      ctx.globalAlpha *= 1 - folded;
      ctx.beginPath();
      ctx.rect(-26 + folded * 14, -12 + folded * 5, 53 - folded * 19, 24 - folded * 10);
      ctx.clip();
      ctx.translate(-folded * 5, 0);
      drawModules(ctx, { ...s, health: 3, install: 0 }, saetta);
      ctx.restore();
    } else {
      drawShip(ctx, s.ship, 0, 0, s.time, 1, { ...s, pitch: 0, thrust: .75 });
    }
  }
  ctx.restore();
  const blackout = outward ? smooth((travel - .72) / .26) : 1 - smooth(travel / .29);
  ctx.fillStyle = 'rgba(11, 15, 23, ' + blackout + ')';
  ctx.fillRect(0, 0, W, H);
}

function drawDefeatRing(x, y, age, color, flatten = 1) {
  if (age < 0 || age > 1.1) return;
  const radius = 6 + smooth(age / 1.1) * 84;
  ctx.save();
  ctx.globalAlpha = (1 - age / 1.1) * .8;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * flatten, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function serpentDefeatPose(boss, age) {
  const fall = smooth((age - .72) / 2.2);
  const strength = (1 - smooth((age - 1.15) / 1.85)) * (reducedEffects ? .65 : 1);
  const spasm = Math.sin(age * 19) * 7 * strength;
  const arch = Math.sin(Math.PI * smooth(age / 1.3));
  const settle = Math.max(0, H - 31 - boss.y);
  const sink = smooth((age - 3.26) / 1.11);
  const x = boss.x + 23 * fall - 15 * arch + spasm;
  const y = boss.y + settle * fall - arch * 24 + spasm * .55 + 21 * sink;
  const parts = boss.parts.map((part, i) => {
    const fraction = (i + 1) / boss.parts.length;
    const curlX = 83 * Math.sin(fraction * 2.7);
    const curlY = -7 - 29 * Math.sin(fraction * Math.PI) + fraction * 10;
    return { ...part, x: (part.x + x - boss.x) * (1 - fall) + (x + 17 + curlX) * fall,
      y: (part.y + y - boss.y) * (1 - fall) + (y + curlY) * fall +
        Math.sin(age * 14 - fraction * 9) * 21 * fraction * strength };
  });
  return { ...boss, x, y, parts, age: boss.age + age * strength, phaseAge: boss.phaseAge + age,
    wear: 1, attack: 'venom', attackAge: 4, moltOrigin: null,
    headTilt: .16 * fall - .31 * arch + spasm * .018,
    deathJaw: (.14 + .28 * Math.sin(age * 8) ** 2) * strength - .18 * fall };
}

function drawSerpentDefeat(boss, age) {
  const pose = serpentDefeatPose(boss, age);
  const pooling = smooth((age - 1.45) / 1.6);
  const fade = 1 - smooth((age - 3.52) / .86);
  ctx.save();
  ctx.globalAlpha *= fade * pooling;
  const pool = ctx.createRadialGradient(pose.x + 7, H - 22, 1, pose.x + 7, H - 22, 34);
  pool.addColorStop(0, '#731b2e');
  pool.addColorStop(.59, '#53182bd6');
  pool.addColorStop(1, '#3c142800');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.ellipse(pose.x + 7, H - 22, 9 + pooling * 29, 1 + pooling * 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha *= fade;
  drawSerpent(pose);
}

function drawBossDefeat(s, scene) {
  const { age, boss } = scene;
  const { x, y } = boss;
  ctx.save();
  if (boss.kind === 'dock') {
    const fall = smooth((age - .56) / 2.1);
    for (const sign of [-1, 1]) {
      const release = smooth((age - (sign < 0 ? .37 : .7)) / 1.48);
      ctx.save();
      ctx.globalAlpha = 1 - smooth((release - .75) / .25);
      ctx.translate(x + 36 + sign * release * 29, y + sign * 24 + release * 69);
      ctx.rotate(sign * (dockArmAngle(boss) + release * .94));
      ctx.scale(1, -sign);
      drawArt(ctx, 'dock-boss-arm', -94, -27, 105, 37);
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = 1 - smooth((fall - .51) / .49);
    ctx.translate(x + fall * 18, y + fall * 86);
    ctx.rotate(fall * .61);
    drawArt(ctx, 'bacino-mobile', -57, -30, 114, 60);
    drawBossWear(boss, dockWearMarks);
    drawDockLamp(-6, 0, 28, 4, '#aaffdf', (1 - fall) * (.54 + Math.sin(age * 20) * .21));
    ctx.restore();
    drawDefeatRing(x - 28, y + 64, age - 1.18, '#b8dbd4', .23);
    drawDefeatRing(x + 9, y + 79, age - 1.63, '#a6d6d4', .25);
  } else if (boss.kind === 'serpent') {
    drawSerpentDefeat(boss, age);
  } else {
    ctx.save();
    ctx.globalAlpha = 1 - smooth((age - 1.02) / .37);
    ctx.translate(x + Math.sin(age * 19) * (reducedEffects ? 0 : age * 1.3), y + age * 6);
    drawArt(ctx, 'sentinella-corazzata', -45, -35, 92, 70);
    drawSentryCore(1.5);
    drawBossWear(boss, sentryWearMarks);
    ctx.restore();
    for (const { points, vx, vy, spin } of armorPlates) {
      const release = Math.max(0, age - .42);
      ctx.save();
      ctx.globalAlpha = 1 - smooth((age - 1.52) / .82);
      ctx.translate(x + vx * release, y + vy * release + 24 * release * release);
      ctx.rotate(spin * release * 1.8);
      tracePlate(points);
      ctx.clip();
      drawArt(ctx, 'sentinella-corazzata', -45, -35, 92, 70);
      ctx.restore();
    }
    drawDefeatRing(x, y + 6, age - 1.03, '#ffbe82', .65);
  }
  ctx.restore();
  drawParticles(s);
  drawExplosions(s);
  drawShip(ctx, s.ship, s.x, s.y, s.time, 1, s);
}

function drawExplosions(s) {
  ctx.save();
  for (const blast of s.explosions) {
    if (blast.time >= .28) continue;
    const pic = art['explosion' + Math.min(5, 1 + Math.floor(blast.time / .056))];
    ctx.globalAlpha = .92 * (1 - smooth((blast.time - .16) / .12));
    ctx.drawImage(pic, blast.x - blast.size / 2, blast.y - blast.size / 2, blast.size, blast.size);
  }
  ctx.restore();
}

function render(s = state) {
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  const time = s?.time ?? 0;
  const hitAge = s?.impactCue ? time - s.impactCue.start : 1;
  const shake = reducedEffects ? 0 : Math.max(0, 1 - hitAge / .22) * (s?.impactCue?.blocked ? 1.7 : 4);
  if (shake > 0) {
    ctx.fillStyle = '#101b26';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.save();
  ctx.translate(Math.sin(hitAge * 136) * shake, Math.sin(hitAge * 177) * shake * .58);
  panorama(s?.cinematic?.kind === 'arrival' && !s.transitDemo ? 0 : time);
  if (!s) {
    ctx.restore();
    return;
  }
  if (s.cinematic) {
    if (s.level === 'cantiere') drawDockSupports(time);
    if (s.cinematic.kind === 'defeat') drawBossDefeat(s, s.cinematic);
    else drawShipTransit(s, s.cinematic);
    ctx.restore();
    return;
  }
  if (s.level === 'cantiere') {
    drawDockGates(s);
    drawDockHazards(s);
    drawDockSupports(time);
  }
  drawReactive(s);
  if (s.boss) drawBoss(s.boss);
  for (const enemy of s.enemies) {
    const size = enemy.role === 'carrier' || enemy.role === 'scale' ? 42 :
      enemy.role === 'viper' || (enemy.fleet && enemy.heavy) ? 36 : 30;
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.rotate(enemy.bank ?? 0);
    if (enemy.role !== 'viper' && enemy.role !== 'scale') {
      const heat = reducedEffects ? .62 : .62 + .18 * Math.sin(enemy.age * 20 + enemy.base);
      drawDockLamp(size * .43, .6, 4, 1.4, enemy.fleet?.lightColor ?? '#e8a069', heat);
    }
    if (enemy.role === 'viper' || enemy.role === 'scale') {
      drawSerpentMinion(enemy, size);
    } else if (enemy.fleet) {
      const region = artRegions[enemy.sprite];
      drawArt(ctx, enemy.sprite, -size / 2, -size * region.h / region.w / 2, size);
    } else ctx.drawImage(art[enemy.sprite], -size / 2, -size / 2, size, size);
    ctx.restore();
    if (enemy.hitUntil > time) {
      ctx.save();
      ctx.globalAlpha = clamp((enemy.hitUntil - time) / .11, 0, 1);
      ctx.fillStyle = '#ffdbab';
      ctx.beginPath();
      ctx.ellipse(enemy.x - size * .14, enemy.y, 2.5, 1.4, -.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (enemy.drop) {
      ctx.fillStyle = specials[enemy.drop].color;
      ctx.fillRect(Math.round(enemy.x) - 5, Math.round(enemy.y) + 10, 10, 2);
    }
    if (enemy.transport) {
      const x = Math.round(enemy.x);
      const y = Math.round(enemy.y);
      ctx.fillStyle = '#1b2633';
      ctx.fillRect(x - 13, y + 10, 26, 9);
      ctx.fillStyle = '#efa86c';
      ctx.fillRect(x - 10, y + 13, 20 * enemy.hp / enemy.max, 3);
      ctx.font = 'bold 8px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe0a9';
      ctx.fillText('TRASPORTO', x, y - 22);
    }
    if (enemy.slot) {
      ctx.fillStyle = '#211829';
      ctx.fillRect(enemy.x - 12, enemy.y - size / 2 - 5, 24, 2);
      ctx.fillStyle = '#e9b38b';
      ctx.fillRect(enemy.x - 12, enemy.y - size / 2 - 5, 24 * enemy.hp / enemy.max, 2);
    }
  }
  drawSpecialEffects(s);
  for (const capsule of s.pickups) {
    const region = artRegions[capsule.type];
    const special = arsenal.includes(capsule.type);
    const newAugment = augmentIcons.has(capsule.type);
    const scale = region ? (special ? 27 : 24) / Math.max(region.w, region.h) : 1;
    const width = region ? Math.round(region.w * scale) : 29;
    const height = region ? Math.round(region.h * scale) : 29;
    const x = capsule.x;
    const y = capsule.y + (reducedEffects ? 0 : Math.sin(time * 4 + capsule.y * .05) * 1.6);
    const breath = reducedEffects ? 0 : Math.sin(time * 2.2 + capsule.y * .04);
    const radius = (newAugment ? 31 : special ? 25 : 22) + s.pickupPressure * 5 + breath * 1.4;
    const strength = (newAugment ? .65 : .49) + s.pickupPressure * .26 + breath * .048;
    drawPickupHalo(x, y, specials[capsule.type].color, radius, strength);
    drawCapsuleIcon(capsule.type, x, y, width, height);
    if (special) {
      ctx.fillStyle = '#271a30';
      ctx.fillRect(x - 19, y + 14, 38, 9);
      ctx.fillStyle = '#ffe0fb';
      ctx.textAlign = 'center';
      ctx.font = 'bold 7px monospace';
      ctx.fillText('SPECIALE', x, y + 21);
    }
  }
  drawParticles(s);
  for (const bolt of s.bolts) {
    if (specialProjectiles[bolt.style]) drawSpecialShot(bolt);
    else drawShot(bolt);
  }
  for (const shot of s.hostile) drawShot(shot);
  const showShield = !s.destruction && (s.shield > 0 || (s.shieldDischarge && time - s.shieldDischarge.start < SHIELD_DISCHARGE));
  if (showShield) drawShieldArc(s, false);
  if (s.destruction) drawShipBreakup(s.destruction);
  else drawShip(ctx, s.ship, s.x, s.y, time, 1, s);
  if (showShield) drawShieldArc(s, true);
  if (s.ray && !s.destruction) drawRayShip(s);
  if (s.level === 'cantiere') drawDockVapor(s);
  if (s.invincible > 0 && !showShield && !s.destruction) {
    ctx.strokeStyle = '#9bffdf';
    ctx.globalAlpha = .65;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 22, 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  drawExplosions(s);
  drawImpactCue(s);
  ctx.restore();
  drawPickupCue(s);
  if (s.noticeTime > 0 && !(s.pickupCue?.until > s.time)) {
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#201924';
    const width = Math.max(92, ctx.measureText(s.notice).width + 16);
    ctx.fillRect((W - width) / 2, H - 44, width, 15);
    ctx.fillStyle = '#a4ffe2';
    ctx.fillText(s.notice, W / 2, H - 33);
  }
}

const poseFields = ['x', 'y', 'vx', 'vy', 'time', 'age', 'bank', 'pitch', 'thrust', 'life', 'phaseAge', 'attackAge', 'windup', 'pulse', 'step', 'cannonRig'];
const playerEffects = ['destruction', 'ray', 'plasmaLaunch', 'droneLaunch', 'cinematic'];

function rememberPose(entity) {
  const pose = {};
  for (const key of poseFields) {
    if (Number.isFinite(entity[key])) pose[key] = entity[key];
  }
  pose.phase = entity.phase;
  pose.attack = entity.attack;
  lastPose.set(entity, pose);
}

function rememberFrame(s) {
  rememberPose(s);
  for (const key of movingLayers) for (const entity of s[key]) rememberPose(entity);
  for (const key of playerEffects) if (s[key]) rememberPose(s[key]);
  if (s.boss) {
    rememberPose(s.boss);
  }
}

function interpolatePose(entity, amount, previous = lastPose.get(entity)) {
  if (!previous || previous.phase !== entity.phase || previous.attack !== entity.attack) return entity;
  const pose = { ...entity };
  for (const key of poseFields) {
    if (previous[key] !== undefined && Number.isFinite(entity[key])) {
      pose[key] = previous[key] + (entity[key] - previous[key]) * amount;
    }
  }
  return pose;
}

function visualFrame(s, amount) {
  const pose = { ...interpolatePose(s, amount) };
  for (const key of movingLayers) pose[key] = s[key].map((entity) => interpolatePose(entity, amount));
  for (const key of playerEffects) if (s[key]) pose[key] = interpolatePose(s[key], amount);
  if (s.boss) {
    pose.boss = interpolatePose(s.boss, amount);
    if (s.boss.kind === 'serpent' && pose.boss !== s.boss) serpentPose(pose.boss);
  }
  return pose;
}

function resizeDrawingSurface() {
  const quality = $('render-quality').value;
  const pixels = canvas.getBoundingClientRect().width * (window.devicePixelRatio || 1);
  const scale = quality === 'auto' ? clamp(Math.ceil(pixels / W), 1, 4) : Number(quality);
  if (canvas.width === W * scale) return;
  canvas.width = W * scale;
  canvas.height = H * scale;
}

new ResizeObserver(resizeDrawingSurface).observe(canvas);
$('render-quality').addEventListener('change', () => {
  resizeDrawingSurface();
  $('render-quality').blur();
});
const displayRoot = document.querySelector('main');
if (document.fullscreenEnabled && displayRoot.requestFullscreen) {
  $('fullscreen').hidden = false;
  $('fullscreen').addEventListener('click', async () => {
    $('fullscreen').blur();
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await displayRoot.requestFullscreen();
    } catch {
      $('fullscreen').focus();
    }
  });
  document.addEventListener('fullscreenchange', () => {
    $('fullscreen').textContent = document.fullscreenElement ? 'Esci da schermo intero' : 'Schermo intero';
    resizeDrawingSurface();
  });
}

let previous = 0;
function frame(now) {
  const dt = Math.min((now - previous) / 1000, .06);
  previous = now;
  if (mode === 'playing') {
    accumulator += dt;
    let updated = false;
    while (accumulator >= STEP && mode === 'playing') {
      rememberFrame(state);
      advance(STEP);
      accumulator = Math.max(0, accumulator - STEP);
      updated = true;
    }
    if (updated) updateHud();
  }
  render(mode === 'playing' ? visualFrame(state, accumulator / STEP) : state);
  requestAnimationFrame(frame);
}

$('start').addEventListener('click', () => {
  if (mode === 'paused') pause();
  else if (state?.transitDemo) previewTransit(state.transitStyle);
  else if (state?.practice) launch(true);
  else beginSortie();
});
$('restart').addEventListener('click', beginSortie);
$('practice').addEventListener('click', () => launch(true));
$('demo-mounted').addEventListener('click', () => previewTransit('mounted'));
$('demo-stowed').addEventListener('click', () => previewTransit('stowed'));
$('transit-style').addEventListener('change', (event) => {
  if (state && !state.cinematic && !state.transitDemo) state.transitStyle = event.target.value;
});
$('preview-boss').addEventListener('click', previewSentry);
$('test-shield').addEventListener('click', () => fireDamageTest('shield'));
$('test-damage').addEventListener('click', () => fireDamageTest('hull'));
$('pause').addEventListener('click', pause);

function selectLevel(level, campaign = false) {
  campaignSelected = campaign;
  selectedLevel = level;
  state = null;
  mode = 'ready';
  resetInput();
  const dock = level === 'cantiere';
  const crystal = level === 'cintura';
  $('campaign').setAttribute('aria-pressed', String(campaign));
  $('gola-level').setAttribute('aria-pressed', String(!campaign && !dock && !crystal));
  $('cantiere-level').setAttribute('aria-pressed', String(dock));
  $('cintura-level').setAttribute('aria-pressed', String(crystal));
  document.querySelector('h1').textContent = dock ? 'Cantiere di Marea' : crystal ? 'Cintura di Vetro' : 'Gola di Rame';
  $('pause').disabled = true;
  $('pause').textContent = 'Pausa';
  for (const id of ['hud', 'arsenal', 'sector-banner', 'preview-boss', 'test-shield', 'test-damage']) $(id).hidden = true;
  if (campaign) {
    showCard('CAMPAGNA', 'Attraversa la gola',
      'Parti dalla Gola di Rame, attraversa il Cantiere di Marea e raggiungi la Cintura di Vetro.', 'Inizia la campagna');
  } else if (dock) {
    showCard('CANTIERE DI MAREA', 'Attraversa il bacino',
      'Segui i varchi luminosi, schiva i carichi e affronta il Bacino mobile. Il trasporto porta una carica di Plasma.', 'Entra nel cantiere');
  } else if (crystal) {
    showCard('CINTURA DI VETRO', 'Entra nelle gallerie',
      'Schiva veleno e squame. Quando la Serpe arretra la testa o avvolge la coda, preparati a cambiare quota.', 'Entra nella cintura');
  } else {
    showCard('PRIMA SORTITA', 'Attraversa la gola',
      'Attraversa i tre settori minerari, raccogli le capsule e affronta la Sentinella corazzata.', 'Inizia la sortita');
  }
}

$('campaign').addEventListener('click', () => selectLevel('gola', true));
$('gola-level').addEventListener('click', () => selectLevel('gola'));
$('cantiere-level').addEventListener('click', () => selectLevel('cantiere'));
$('cintura-level').addEventListener('click', () => selectLevel('cintura'));

arsenal.forEach((type, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.title = (index + 1) + ' · ' + specials[type].name;
  button.style.setProperty('--weapon-color', specials[type].color);
  for (const [className, label] of [['weapon-key', index + 1], ['weapon-name', specials[type].name],
    ['weapon-short', specials[type].glyph], ['weapon-stock', 0]]) {
    const part = document.createElement('span');
    part.className = className;
    part.textContent = label;
    button.append(part);
  }
  button.addEventListener('click', () => {
    chooseSpecial(type);
    button.blur();
  });
  $('arsenal').append(button);
  stockButtons.set(type, button);
});

addEventListener('keydown', (event) => {
  if (event.code === 'Escape') {
    if (!event.repeat) pause();
    return;
  }
  if (mode !== 'playing' || state.cinematic || !controls.has(event.code) ||
      event.target.closest?.('select, input, summary, a') ||
      (event.code === 'Space' && event.target.closest?.('button'))) return;
  event.preventDefault();
  keyboard.add(event.code);
  if (event.code === 'KeyX' && !event.repeat) specialPressed = true;
  if (!event.repeat && (event.code === 'KeyE' || event.code === 'KeyQ')) cycleSpecial(event.code === 'KeyE' ? 1 : -1);
  const direct = arsenal[Number(event.code.slice(5)) - 1];
  if (direct && event.code.startsWith('Digit')) chooseSpecial(direct);
});
addEventListener('keyup', (event) => keyboard.delete(event.code));
addEventListener('blur', () => { if (mode === 'playing') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'playing') pause(); });

document.querySelectorAll('[data-key]').forEach((button) => {
  button.addEventListener('pointerdown', (event) => {
    if (mode !== 'playing' || state.cinematic) return;
    event.preventDefault();
    const code = button.dataset.key;
    button.setPointerCapture(event.pointerId);
    button.classList.add('active');
    pointers.set(event.pointerId, { code, button });
    if (code === 'KeyX') specialPressed = true;
    if (code === 'KeyE') cycleSpecial(1);
  });
  const release = (event) => {
    pointers.delete(event.pointerId);
    if (![...pointers.values()].some((p) => p.button === button)) button.classList.remove('active');
  };
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(name, release);
});

Promise.all(requested.map((name) => new Promise((resolve, reject) => {
  const sprite = new Image();
  sprite.onload = () => { art[name] = sprite; resolve(); };
  sprite.onerror = () => reject(new Error(name));
  sprite.src = 'assets/' + name + '.png';
}))).then(() => {
  const regions = {
    'saetta-fronte': ['saetta-transito', 105, 190, 539, 344],
    'saetta-retro': ['saetta-transito', 815, 185, 542, 350],
    'saetta-razzo': ['saetta-transito', 1587, 274, 475, 177],
    'serpe-mutata': ['serpe-mutata', 146, 3, 1501, 884],
    'serpe-testa': ['cintura-creature', 23, 189, 579, 330],
    'serpe-vipera': ['cintura-creature', 641, 185, 477, 344],
    'serpe-scudo': ['cintura-creature', 1152, 183, 524, 340],
    'serpe-segmento': ['cintura-creature', 1746, 199, 384, 310],
    'dock-sluice-rail': ['cantiere-ostacoli', 62, 187, 56, 106],
    'dock-sluice-cylinder': ['cantiere-ostacoli', 147, 168, 67, 196],
    'dock-sluice-plate': ['cantiere-ostacoli', 95, 358, 352, 185],
    'dock-clamp-jaw': ['cantiere-ostacoli', 532, 413, 219, 118],
    'dock-clamp-mount': ['cantiere-ostacoli', 934, 173, 165, 230],
    'dock-clamp-pin': ['cantiere-ostacoli', 737, 222, 56, 58],
    'dock-clamp-metal': ['cantiere-ostacoli', 810, 298, 49, 18],
    'dock-cargo': ['cantiere-ostacoli', 1148, 217, 418, 303],
    'dock-vent': ['cantiere-ostacoli', 1656, 235, 492, 306],
    'dock-boss-arm': ['bacino-braccio', 417, 18, 1408, 665],
    'dock-patrol': ['dock-fleet', 153, 89, 435, 206],
    'dock-shuttle': ['dock-fleet', 837, 61, 490, 237],
    'dock-welder': ['dock-fleet', 1635, 68, 386, 240],
    'dock-forge': ['dock-fleet', 147, 394, 444, 269],
    'dock-wraith': ['dock-fleet', 843, 424, 453, 213],
    'dock-guard': ['dock-fleet', 1584, 408, 451, 225],
    'bacino-mobile': ['bacino-mobile', 373, 11, 1341, 674],
    ...pickupRegions,
    'saetta-b': ['saetta-b', 430, 148, 1320, 436],
    cannons: ['saetta-moduli', 231, 294, 299, 128],
    emitter: ['saetta-moduli', 858, 287, 285, 139],
    generator: ['saetta-moduli', 1710, 254, 211, 211],
    'sentinella-corazzata': ['sentinella-corazzata', 275, 40, 1137, 939]
  };
  for (const [name, [source, x, y, w, h]] of Object.entries(regions)) {
    artRegions[name] = { image: art[source], x, y, w, h };
  }
  ships.forEach((ship, index) => {
    const button = document.createElement('button');
    const preview = document.createElement('canvas');
    preview.width = 42;
    preview.height = 34;
    preview.setAttribute('aria-hidden', 'true');
    drawShip(preview.getContext('2d'), ship, 21, 17, 0, .9);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(index === selected));
    button.append(preview, ship.name);
    button.addEventListener('click', () => {
      selected = index;
      for (const sibling of $('ships').children) sibling.setAttribute('aria-pressed', String(sibling === button));
    });
    $('ships').append(button);
  });
  mode = 'ready';
  $('start').disabled = false;
  $('practice').disabled = false;
  $('restart').disabled = false;
  $('gola-level').disabled = false;
  $('campaign').disabled = false;
  $('demo-mounted').disabled = false;
  $('demo-stowed').disabled = false;
  $('cantiere-level').disabled = false;
  $('cintura-level').disabled = false;
  $('start').textContent = 'Inizia la campagna';
  requestAnimationFrame(frame);
}).catch((error) => {
  showCard('CARICAMENTO INTERROTTO', 'Asset mancante', 'Impossibile caricare ' + error.message + '.', 'Asset assente');
});
