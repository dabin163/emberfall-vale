// Emberfall Vale: a complete open-world lantern quest in one valley.
// Walk or drive between eight landmarks, follow the gold route through a
// six-step main quest, gather embers and moonpetals, fight ash wolves with
// your lantern, talk to the valley's keepers, and relight the Crystal Shrine.

import { WORLD, NPCS, SHARD_SPOTS, PETAL_SPOTS, WOLF_SPOTS, QUESTS, makeProps, distanceToPath, RIVER } from './world.js';
import { render } from './render.js';

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const els = {
  start: document.querySelector('#start'),
  startButton: document.querySelector('#startButton'),
  questTitle: document.querySelector('#questTitle'),
  questText: document.querySelector('#questText'),
  questBar: document.querySelector('#questBar'),
  hearts: document.querySelector('#hearts'),
  shards: document.querySelector('#shards'),
  clock: document.querySelector('#clock'),
  moths: document.querySelector('#moths'),
  toast: document.querySelector('#toast'),
  dialogue: document.querySelector('#dialogue'),
  dialogueName: document.querySelector('#dialogueName'),
  dialogueText: document.querySelector('#dialogueText'),
};

const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  started: false,
  mapOpen: false,
  time: 0,
  dayPhase: 0.34,
  questIndex: 0,
  questProgress: 0,
  shrineLit: false,
  player: {
    x: 760, y: 2140, vx: 0, vy: 0, faceX: 1, moving: false, swing: 0,
    hp: 5, maxHp: 5, hurtCooldown: 0, color: '#ffcf6e', cloak: '#31556e', hat: '#7a3f68',
  },
  vehicle: { x: 1010, y: 2220, angle: -0.25, speed: 0, occupied: false },
  npcs: NPCS.map((n) => ({ ...n, moving: false, faceX: 1 })),
  shards: SHARD_SPOTS.map(([x, y]) => ({ x, y, taken: false })),
  petals: PETAL_SPOTS.map(([x, y]) => ({ x, y, taken: false })),
  hearts: [[1320, 1450], [2380, 2050], [3420, 1120]].map(([x, y]) => ({ x, y, taken: false })),
  wolves: WOLF_SPOTS.map(([x, y], i) => ({
    x, y, homeX: x, homeY: y, hp: 3, maxHp: 3, alive: true, faceX: -1, biteCooldown: i * 0.2,
  })),
  props: makeProps(),
  particles: [],
  fireflies: Array.from({ length: 90 }, (_, i) => ({
    x: (i * 613) % WORLD.width, y: (i * 389) % WORLD.height,
    phase: i * 1.71, speed: 0.25 + (i % 7) * 0.05,
  })),
  moths: Array.from({ length: 12 }, (_, i) => ({
    x: 420 + (i * 337) % 3800, y: 380 + (i * 521) % 2500, taken: false, phase: i * 1.3,
  })),
  weather: 'clear', weatherTimer: 50,
  get quest() { return QUESTS[this.questIndex]; },
};

const keys = new Set();
let toastTimer = 0;
let dialogueTimer = 0;
let audio = null;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize);
resize();

function toast(message, seconds = 3.2) {
  els.toast.textContent = message;
  els.toast.style.opacity = '1';
  toastTimer = seconds;
}

function dialogue(name, text, seconds = 5) {
  els.dialogueName.textContent = name;
  els.dialogueText.textContent = text;
  els.dialogue.style.display = 'block';
  dialogueTimer = seconds;
}

function chime(freq = 660, dur = 0.16, type = 'sine', gain = 0.05) {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type; osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    osc.connect(amp).connect(audio.destination);
    osc.start(); osc.stop(audio.currentTime + dur);
  } catch { /* Sound is decoration; the game is complete without it. */ }
}

function burst(x, y, color, count = 22, speed = 190) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random());
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 55,
      r: 2 + Math.random() * 4, color, life: 0.9, maxLife: 0.9,
    });
  }
}

function updateHud() {
  const q = state.quest;
  els.questTitle.textContent = q.title;
  els.questText.textContent = state.questIndex === 1 || state.questIndex === 3 || state.questIndex === 4
    ? `${q.text}  (${state.questProgress}/${q.need})`
    : q.text;
  els.questBar.style.width = `${Math.min(100, state.questProgress / q.need * 100)}%`;
  els.hearts.textContent = '♥'.repeat(Math.max(0, state.player.hp)) + '♡'.repeat(Math.max(0, state.player.maxHp - state.player.hp));
  const held = state.shards.filter((s) => s.taken).length;
  els.shards.textContent = `◆ ${held} ember shard${held === 1 ? '' : 's'}`;
  const names = ['☀ Morning', '☀ Midday', '☀ Afternoon', '🌇 Dusk', '☾ Night', '☾ Late night'];
  els.clock.textContent = names[Math.floor(state.dayPhase * names.length) % names.length] + (state.weather === 'rain' ? ' 🌧' : '');
  const mothsHeld = state.moths.filter((m) => m.taken).length;
  els.moths.textContent = `🦋 ${mothsHeld}/12 glowmoths`;
}

function advanceQuest(message) {
  state.questIndex = Math.min(QUESTS.length - 1, state.questIndex + 1);
  state.questProgress = 0;
  if (message) toast(message, 4.2);
  chime(880, 0.28, 'triangle', 0.07);
  setTimeout(() => chime(1174, 0.34, 'triangle', 0.06), 130);
  updateHud();
}

function near(x, y, radius) {
  return Math.hypot(state.player.x - x, state.player.y - y) < radius;
}

function interact() {
  const p = state.player;
  if (state.vehicle.occupied) {
    state.vehicle.occupied = false;
    p.x = state.vehicle.x + Math.cos(state.vehicle.angle + Math.PI / 2) * 74;
    p.y = state.vehicle.y + Math.sin(state.vehicle.angle + Math.PI / 2) * 74;
    toast('You hop down from the ember-cart.');
    return;
  }
  if (near(state.vehicle.x, state.vehicle.y, 118)) {
    state.vehicle.occupied = true;
    toast('Driving the ember-cart — WASD steers, E hops down.');
    chime(440, 0.2, 'triangle');
    return;
  }
  const npc = state.npcs.find((n) => near(n.x, n.y, 118));
  if (npc) {
    talkTo(npc);
    return;
  }
  if (near(4050, 520, 210)) {
    if (state.questIndex === 5) {
      state.shrineLit = true;
      burst(4050, 430, '#ffe08a', 90, 330);
      burst(4050, 430, '#c9a7ff', 60, 250);
      dialogue('Orin, Shrine Warden', 'There it is — the vale remembers its light. Every road home is lit again, keeper.');
      advanceQuest('✦ The Crystal Shrine is lit. Emberfall Vale is restored!');
    } else if (!state.shrineLit) {
      dialogue('Orin, Shrine Warden', 'The shrine sleeps until Mira\'s quest brings embers, moonpetals and safe roads back to it.');
    }
    return;
  }
  toast('Nothing to do here — follow the gold route ◆');
}

function talkTo(npc) {
  if (npc.id === 'mira') {
    if (state.questIndex === 0) {
      dialogue('Mira, Lantern Keeper', 'Keeper, the great lantern died at dawn. Gather five ember shards from the old roads — the gold route will guide you.');
      advanceQuest('Quest updated: gather 5 ember shards ◆');
    } else {
      dialogue('Mira, Lantern Keeper', 'Your lantern looks brighter already. The market believes in you.');
    }
  } else if (npc.id === 'bram') {
    if (state.questIndex === 2) {
      dialogue('Bram, Miller', 'Five true embers! I\'ll grind moonpetal flour by their light. Gather three moonpetals in the grove, south-east of here.');
      advanceQuest('Quest updated: gather 3 moonpetals ❀');
    } else {
      dialogue('Bram, Miller', 'Wind\'s fair today. Mind the ash wolves by the ruins, east of the grove.');
    }
  } else if (npc.id === 'sella') {
    dialogue('Sella, Cartwright', 'That ember-cart is yours for the road. E climbs in, WASD drives, and she crosses the whole vale faster than boots.');
  } else if (npc.id === 'orin') {
    dialogue('Orin, Shrine Warden', state.shrineLit
      ? 'Listen — the whole valley is humming again.'
      : 'Bring the quest to its end, then press E at the crystal to wake the lantern.');
  }
  chime(587, 0.18, 'triangle', 0.045);
}

function swingLantern() {
  const p = state.player;
  if (p.swing > 0 || state.vehicle.occupied) return;
  p.swing = 0.28;
  chime(980, 0.1, 'sine', 0.035);
  for (const wolf of state.wolves) {
    if (!wolf.alive) continue;
    if (Math.hypot(wolf.x - p.x, wolf.y - p.y) < 118) {
      wolf.hp -= 1;
      wolf.x += (wolf.x - p.x) * 0.35;
      wolf.y += (wolf.y - p.y) * 0.35;
      burst(wolf.x, wolf.y - 20, '#ffb84d', 16, 170);
      if (wolf.hp <= 0) {
        wolf.alive = false;
        burst(wolf.x, wolf.y - 16, '#c9a7ff', 34, 240);
        toast('An ash wolf scatters into harmless cinders.');
        if (state.questIndex === 4) {
          state.questProgress += 1;
          if (state.questProgress >= state.quest.need) {
            advanceQuest('Quest updated: reach the Crystal Shrine ◆');
          } else updateHud();
        }
      } else {
        toast(`The wolf recoils — ${wolf.hp} hit${wolf.hp === 1 ? '' : 's'} to go.`);
      }
    }
  }
}

function gather() {
  const p = state.player;
  let found = false;
  for (const s of state.shards) {
    if (!s.taken && Math.hypot(s.x - p.x, s.y - p.y) < 82) {
      s.taken = true; found = true;
      burst(s.x, s.y, '#ffb84d', 24, 190); chime(1046, 0.22, 'triangle', 0.06);
      if (state.questIndex === 1) {
        state.questProgress += 1;
        if (state.questProgress >= state.quest.need) advanceQuest('Quest updated: carry the embers to Tallow Windmill ✦');
        else { toast(`Ember shard gathered (${state.questProgress}/5)`); updateHud(); }
      } else { toast('Ember shard gathered ◆'); updateHud(); }
    }
  }
  for (const petal of state.petals) {
    if (!petal.taken && Math.hypot(petal.x - p.x, petal.y - p.y) < 82) {
      petal.taken = true; found = true;
      burst(petal.x, petal.y, '#ffb7d5', 22, 160); chime(1318, 0.24, 'sine', 0.05);
      if (state.questIndex === 3) {
        state.questProgress += 1;
        if (state.questProgress >= state.quest.need) advanceQuest('Quest updated: drive off 3 ash wolves ♜');
        else { toast(`Moonpetal gathered (${state.questProgress}/3)`); updateHud(); }
      } else toast('Moonpetal gathered ❀');
    }
  }
  for (const h of state.hearts) {
    if (!h.taken && Math.hypot(h.x - p.x, h.y - p.y) < 78) {
      h.taken = true; found = true;
      p.hp = Math.min(p.maxHp, p.hp + 2);
      burst(h.x, h.y, '#ff8fa3', 20, 150); toast('Warmth restored ♥'); updateHud();
    }
  }
  if (!found) toast('Nothing to gather here — look for ◆ embers and ❀ moonpetals.');
}

function hurtPlayer(fromX, fromY) {
  const p = state.player;
  if (p.hurtCooldown > 0 || state.vehicle.occupied) return;
  p.hp -= 1;
  p.hurtCooldown = 1.1;
  p.x += (p.x - fromX) * 0.45;
  p.y += (p.y - fromY) * 0.45;
  burst(p.x, p.y - 24, '#ff8fa3', 18, 180);
  chime(220, 0.25, 'sawtooth', 0.035);
  if (p.hp <= 0) {
    p.hp = p.maxHp;
    p.x = 760; p.y = 2140;
    state.vehicle.occupied = false;
    dialogue('Mira, Lantern Keeper', 'Easy, keeper. The market lanterns carried you home. Rest a moment, then take the road again.');
    toast('You wake in Lantern Market, lantern still lit.');
  } else {
    toast('An ash wolf nips you! Swing with Click or Space.');
  }
  updateHud();
}

function update(dt) {
  state.time += dt;
  state.dayPhase = (state.dayPhase + dt / 240) % 1;
  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    state.weather = state.weather === 'rain' ? 'clear' : 'rain';
    state.weatherTimer = state.weather === 'rain' ? 35 : 70;
    toast(state.weather === 'rain' ? '🌧 A soft rain rolls over the vale…' : '☀ The rain clears; lanterns steam in the sun.');
  }
  for (const m of state.moths) {
    if (!m.taken && Math.hypot(m.x - state.player.x, m.y - state.player.y) < 70) {
      m.taken = true;
      burst(m.x, m.y, '#a7f3ff', 26, 180); chime(1568, 0.3, 'sine', 0.055);
      const n = state.moths.filter((x) => x.taken).length;
      toast(n >= 12 ? '🦋 All 12 glowmoths found — the vale dances with light!' : `🦋 Glowmoth befriended (${n}/12)`);
      updateHud();
    }
  }
  const p = state.player;
  p.swing = Math.max(0, p.swing - dt);
  p.hurtCooldown = Math.max(0, p.hurtCooldown - dt);
  toastTimer -= dt;
  if (toastTimer <= 0) els.toast.style.opacity = '0';
  dialogueTimer -= dt;
  if (dialogueTimer <= 0) els.dialogue.style.display = 'none';

  const left = keys.has('a') || keys.has('arrowleft');
  const right = keys.has('d') || keys.has('arrowright');
  const up = keys.has('w') || keys.has('arrowup');
  const down = keys.has('s') || keys.has('arrowdown');
  const ix = Number(right) - Number(left);
  const iy = Number(down) - Number(up);

  if (state.vehicle.occupied) {
    const v = state.vehicle;
    const throttle = iy !== 0 ? -iy : (keys.has('shift') ? 1 : 0);
    v.speed += throttle * 520 * dt;
    v.speed *= Math.pow(0.32, dt);
    v.speed = Math.max(-260, Math.min(620, v.speed));
    if (Math.abs(v.speed) > 12) v.angle += ix * 1.65 * dt * Math.sign(v.speed);
    v.x += Math.cos(v.angle) * v.speed * dt;
    v.y += Math.sin(v.angle) * v.speed * dt;
    v.x = Math.max(70, Math.min(WORLD.width - 70, v.x));
    v.y = Math.max(70, Math.min(WORLD.height - 70, v.y));
    p.x = v.x; p.y = v.y;
    p.moving = Math.abs(v.speed) > 20;
    if (p.moving && Math.random() < dt * 18) {
      state.particles.push({
        x: v.x - Math.cos(v.angle) * 62, y: v.y - Math.sin(v.angle) * 62 + 18,
        vx: -Math.cos(v.angle) * 60, vy: -35, r: 5, color: '#ffd9a0', life: 0.55, maxLife: 0.55,
      });
    }
  } else {
    const len = Math.hypot(ix, iy) || 1;
    const inRiver = distanceToPath(p.x, p.y, RIVER) < 62;
    const speed = (keys.has('shift') ? 430 : 285) * (inRiver ? 0.55 : 1);
    p.moving = ix !== 0 || iy !== 0;
    if (p.moving) {
      p.x += ix / len * speed * dt;
      p.y += iy / len * speed * dt;
      if (ix !== 0) p.faceX = ix;
    }
    p.x = Math.max(55, Math.min(WORLD.width - 55, p.x));
    p.y = Math.max(55, Math.min(WORLD.height - 55, p.y));
  }

  // Gentle NPC idle sway keeps villages feeling inhabited.
  for (const npc of state.npcs) npc.faceX = p.x >= npc.x ? 1 : -1;

  for (const wolf of state.wolves) {
    if (!wolf.alive) continue;
    wolf.biteCooldown -= dt;
    const d = Math.hypot(p.x - wolf.x, p.y - wolf.y);
    const aggro = d < 520 || state.questIndex === 4 && d < 760;
    const tx = aggro ? p.x : wolf.homeX + Math.sin(state.time * 0.35 + wolf.homeX) * 90;
    const ty = aggro ? p.y : wolf.homeY + Math.cos(state.time * 0.3 + wolf.homeY) * 70;
    const dist = Math.hypot(tx - wolf.x, ty - wolf.y) || 1;
    const speed = aggro ? 205 : 62;
    if (dist > 54 || !aggro) {
      wolf.x += (tx - wolf.x) / dist * speed * dt;
      wolf.y += (ty - wolf.y) / dist * speed * dt;
    }
    wolf.faceX = tx >= wolf.x ? 1 : -1;
    if (d < 72 && wolf.biteCooldown <= 0) {
      wolf.biteCooldown = 1.25;
      hurtPlayer(wolf.x, wolf.y);
    }
  }

  // Walking over a pickup gathers it, so the route never stalls on a key hunt.
  if (!state.vehicle.occupied) {
    const before = state.shards.filter((s) => s.taken).length + state.petals.filter((s) => s.taken).length;
    const nearPickup = [...state.shards, ...state.petals, ...state.hearts]
      .some((s) => !s.taken && Math.hypot(s.x - p.x, s.y - p.y) < 62);
    if (nearPickup) gather();
    void before;
  }

  for (const particle of state.particles) {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 260 * dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
  updateHud();
}

function camera() {
  const w = innerWidth, h = innerHeight;
  const focusX = state.vehicle.occupied ? state.vehicle.x : state.player.x;
  const focusY = state.vehicle.occupied ? state.vehicle.y : state.player.y;
  return {
    w, h,
    x: Math.max(0, Math.min(WORLD.width - w, focusX - w / 2)),
    y: Math.max(0, Math.min(WORLD.height - h, focusY - h / 2)),
  };
}

let last = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  if (state.started) update(dt);
  else state.time += dt;
  render(ctx, state, camera(), state.time);
  requestAnimationFrame(frame);
}

function begin() {
  if (state.started) return;
  state.started = true;
  els.start.style.display = 'none';
  toast('Follow the gold route to Mira ◆  •  Press M for the world map', 4.5);
  chime(659, 0.22, 'triangle', 0.05);
}
els.startButton.addEventListener('click', begin);

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  if (!state.started && (key === 'enter' || key === ' ')) { begin(); return; }
  keys.add(key);
  if (event.repeat) return;
  if (key === 'e') interact();
  if (key === 'f') gather();
  if (key === ' ') swingLantern();
  if (key === 'm') state.mapOpen = !state.mapOpen;
  if (key === 'r') {
    state.player.hp = state.player.maxHp;
    state.dayPhase = 0.34;
    toast('You rest until morning. Hearts restored ♥');
    updateHud();
  }
});
addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
canvas.addEventListener('pointerdown', () => { if (state.started) swingLantern(); });

// Deterministic screenshot scenes: real gameplay states, posed for the dossier.
function poseForScreenshot(name) {
  begin();
  els.toast.style.opacity = '0';
  if (name === 'cover') {
    state.player.x = 545; state.player.y = 2335; state.player.faceX = 1;
    state.vehicle.x = 1040; state.vehicle.y = 2240;
    state.dayPhase = 0.42;
    dialogue('Mira, Lantern Keeper', 'Keeper, the great lantern died at dawn. Follow the gold route — the vale is yours to cross.');
  } else if (name === 'route') {
    state.questIndex = 1; state.questProgress = 3;
    state.shards.slice(0, 3).forEach((s) => { s.taken = true; });
    state.vehicle.occupied = true;
    state.vehicle.x = 1830; state.vehicle.y = 1180; state.vehicle.angle = -0.42;
    state.player.x = state.vehicle.x; state.player.y = state.vehicle.y;
    state.dayPhase = 0.62;
    toast('Driving the ember-cart toward the next ember ◆', 99);
  } else if (name === 'map') {
    state.questIndex = 3; state.questProgress = 1;
    state.player.x = 2260; state.player.y = 1900;
    state.mapOpen = true;
    state.dayPhase = 0.38;
  } else if (name === 'shrine') {
    state.questIndex = 6; state.questProgress = 1; state.shrineLit = true;
    state.shards.forEach((s) => { s.taken = true; });
    state.petals.forEach((s) => { s.taken = true; });
    state.wolves.forEach((wolf) => { wolf.alive = false; });
    state.player.x = 3920; state.player.y = 660; state.player.faceX = 1;
    state.vehicle.x = 3720; state.vehicle.y = 760; state.vehicle.angle = -0.5;
    state.dayPhase = 0.76;
    burst(4050, 430, '#ffe08a', 70, 300);
    dialogue('Orin, Shrine Warden', 'There it is — the vale remembers its light. Every road home is lit again, keeper.');
  }
  updateHud();
}
if (shot) poseForScreenshot(shot);

updateHud();
requestAnimationFrame(frame);
