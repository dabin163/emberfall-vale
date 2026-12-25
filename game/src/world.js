// Emberfall Vale world data: one hand-authored valley with deterministic dressing.
// Every landmark below is reachable on foot; the ember-cart simply makes the
// long market-to-shrine route faster and safer at dusk.

export const WORLD = { width: 4600, height: 3200 };

export const LANDMARKS = [
  { id: 'market', name: 'Lantern Market', x: 760, y: 2050, icon: '⌂', color: '#ffb84d' },
  { id: 'windmill', name: 'Tallow Windmill', x: 1580, y: 760, icon: '✦', color: '#ffe08a' },
  { id: 'harbor', name: 'Moth Harbor', x: 3550, y: 2520, icon: '⚓', color: '#7fd4ff' },
  { id: 'ruins', name: 'Ashen Ruins', x: 3020, y: 980, icon: '♜', color: '#ff9d7a' },
  { id: 'shrine', name: 'Crystal Shrine', x: 4050, y: 520, icon: '◆', color: '#c9a7ff' },
  { id: 'grove', name: 'Moonpetal Grove', x: 2260, y: 1900, icon: '❀', color: '#ffb7d5' },
  { id: 'tower', name: 'Clocktower Hill', x: 1120, y: 1320, icon: '♟', color: '#f7e7b4' },
  { id: 'falls', name: 'Silver Falls', x: 2550, y: 420, icon: '≈', color: '#9be7ff' },
];

export const ROADS = [
  [[420, 2380], [760, 2050], [1120, 1320], [1580, 760], [2260, 900], [3020, 980], [4050, 520]],
  [[760, 2050], [1500, 2200], [2260, 1900], [3000, 2250], [3550, 2520]],
  [[2260, 1900], [2450, 1300], [3020, 980]],
  [[1120, 1320], [1800, 1450], [2260, 1900]],
];

export const RIVER = [[2380, -80], [2520, 420], [2320, 900], [2620, 1450], [2920, 2050], [3300, 2550], [3650, 3280]];

export const HOUSES = [
  [610, 1900, '#b65c4a'], [830, 1880, '#c97b4a'], [650, 2220, '#8f5aa8'], [900, 2240, '#4f7fa8'],
  [1010, 2020, '#b65c4a'], [520, 2070, '#5d8a5a'], [1450, 880, '#c97b4a'], [1700, 650, '#8f5aa8'],
  [3380, 2380, '#4f7fa8'], [3680, 2380, '#b65c4a'], [3460, 2680, '#5d8a5a'], [3820, 2620, '#c97b4a'],
  [2140, 2020, '#8f5aa8'], [2380, 1780, '#b65c4a'], [1040, 1180, '#4f7fa8'], [1240, 1450, '#c97b4a'],
].map(([x, y, roof], i) => ({ x, y, roof, w: 118 + (i % 3) * 18, h: 86 + (i % 4) * 9, seed: i * 17 + 3 }));

export const NPCS = [
  { id: 'mira', name: 'Mira, Lantern Keeper', x: 760, y: 1980, color: '#ffcf6e', hat: '#7a3f68' },
  { id: 'bram', name: 'Bram, Miller', x: 1580, y: 850, color: '#a8d8a8', hat: '#6b4a2f' },
  { id: 'sella', name: 'Sella, Cartwright', x: 930, y: 2160, color: '#9fd8ff', hat: '#31556e' },
  { id: 'orin', name: 'Orin, Shrine Warden', x: 3960, y: 610, color: '#d8c2ff', hat: '#4b3a75' },
];

export const SHARD_SPOTS = [
  [1050, 1760], [1320, 1120], [1900, 980], [2050, 1620], [2480, 1180],
  [2760, 760], [3180, 1420], [3520, 900], [3820, 680], [2280, 2320],
];

export const PETAL_SPOTS = [[2160, 1840], [2320, 1980], [2240, 2070], [2400, 1820], [2080, 1960]];

export const WOLF_SPOTS = [[2920, 900], [3120, 1060], [3000, 1140], [3260, 880], [2860, 1080]];

export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

export function distanceToPath(x, y, path) {
  let best = Infinity;
  for (let i = 0; i < path.length - 1; i++) {
    best = Math.min(best, distanceToSegment(x, y, path[i][0], path[i][1], path[i + 1][0], path[i + 1][1]));
  }
  return best;
}

export function makeProps() {
  const rand = seededRandom(20261225);
  const props = [];
  const clearOf = (x, y) => {
    if (distanceToPath(x, y, RIVER) < 120) return false;
    if (ROADS.some((road) => distanceToPath(x, y, road) < 82)) return false;
    if (LANDMARKS.some((l) => Math.hypot(x - l.x, y - l.y) < 190)) return false;
    if (HOUSES.some((h) => Math.abs(x - h.x) < 115 && Math.abs(y - h.y) < 95)) return false;
    return true;
  };
  let guard = 0;
  while (props.filter((p) => p.kind === 'tree').length < 430 && guard++ < 6000) {
    const x = 90 + rand() * (WORLD.width - 180);
    const y = 90 + rand() * (WORLD.height - 180);
    if (!clearOf(x, y)) continue;
    const pine = y < 1150 || x > 3300;
    props.push({ kind: 'tree', x, y, s: 0.75 + rand() * 0.85, pine, hue: rand() });
  }
  guard = 0;
  while (props.filter((p) => p.kind === 'rock').length < 130 && guard++ < 3000) {
    const x = 80 + rand() * (WORLD.width - 160);
    const y = 80 + rand() * (WORLD.height - 160);
    if (clearOf(x, y)) props.push({ kind: 'rock', x, y, s: 0.6 + rand() * 1.1, hue: rand() });
  }
  for (let i = 0; i < 520; i++) {
    const x = 60 + rand() * (WORLD.width - 120);
    const y = 60 + rand() * (WORLD.height - 120);
    if (distanceToPath(x, y, RIVER) > 95) props.push({ kind: 'flower', x, y, s: 0.7 + rand(), hue: rand() });
  }
  for (let i = 0; i < 90; i++) {
    const road = ROADS[i % ROADS.length];
    const seg = Math.floor(rand() * (road.length - 1));
    const t = rand();
    const x = road[seg][0] + (road[seg + 1][0] - road[seg][0]) * t + (rand() - 0.5) * 130;
    const y = road[seg][1] + (road[seg + 1][1] - road[seg][1]) * t + (rand() - 0.5) * 130;
    props.push({ kind: 'lamp', x, y, s: 1, hue: rand() });
  }
  return props.sort((a, b) => a.y - b.y);
}

export const QUESTS = [
  { title: 'The Last Lantern', text: 'Speak with Mira in Lantern Market.', target: [760, 1980], need: 1 },
  { title: 'Embers on the Wind', text: 'Gather 5 ember shards scattered across the vale.', target: [1900, 980], need: 5 },
  { title: 'Flour and Firelight', text: 'Carry the embers to Bram at Tallow Windmill.', target: [1580, 850], need: 1 },
  { title: 'Moonpetals for the Road', text: 'Gather 3 moonpetals in Moonpetal Grove.', target: [2260, 1900], need: 3 },
  { title: 'Wolves of the Ruins', text: 'Drive off 3 ash wolves at the Ashen Ruins.', target: [3020, 980], need: 3 },
  { title: 'Relight the Vale', text: 'Reach the Crystal Shrine and light the great lantern.', target: [4050, 520], need: 1 },
  { title: 'Emberfall Restored', text: 'The valley glows again. Explore freely, keeper.', target: [4050, 520], need: 1 },
];
