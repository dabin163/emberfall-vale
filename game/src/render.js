// Canvas renderer for Emberfall Vale. The world is drawn in painter's order:
// terrain, river and roads first, then props and actors sorted by depth, then
// weather, day-cycle tint, minimap and the full world map.

import { WORLD, LANDMARKS, ROADS, RIVER, HOUSES, distanceToPath, seededRandom } from './world.js';

const TAU = Math.PI * 2;

function circle(ctx, x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = fill; ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fillStyle = fill; ctx.fill();
}

function rounded(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
}

function pathStroke(ctx, points, width, stroke, dash = []) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length - 1; i++) {
    const mx = (points[i][0] + points[i + 1][0]) / 2;
    const my = (points[i][1] + points[i + 1][1]) / 2;
    ctx.quadraticCurveTo(points[i][0], points[i][1], mx, my);
  }
  ctx.lineTo(points.at(-1)[0], points.at(-1)[1]);
  ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]);
}

function drawTerrain(ctx, view, time) {
  const grad = ctx.createLinearGradient(0, 0, WORLD.width, WORLD.height);
  grad.addColorStop(0, '#5f8f5e'); grad.addColorStop(0.35, '#7fae62');
  grad.addColorStop(0.68, '#a9b96a'); grad.addColorStop(1, '#6d9a68');
  ctx.fillStyle = grad; ctx.fillRect(view.x - 80, view.y - 80, view.w + 160, view.h + 160);

  const rand = seededRandom(77123);
  for (let i = 0; i < 260; i++) {
    const x = rand() * WORLD.width, y = rand() * WORLD.height;
    if (x < view.x - 260 || x > view.x + view.w + 260 || y < view.y - 220 || y > view.y + view.h + 220) continue;
    const dry = x > 2700 && y < 1500;
    ellipse(ctx, x, y, 55 + rand() * 115, 28 + rand() * 58,
      dry ? 'rgba(196,164,96,0.14)' : (rand() > 0.5 ? 'rgba(52,105,62,0.12)' : 'rgba(190,214,112,0.11)'));
  }

  // Snowy shrine highlands and the moonpetal meadow read as distinct biomes.
  ellipse(ctx, 4050, 500, 620, 430, 'rgba(226,238,248,0.55)');
  ellipse(ctx, 2260, 1900, 520, 360, 'rgba(255,183,213,0.20)');
  ellipse(ctx, 760, 2050, 560, 430, 'rgba(232,196,120,0.22)');

  // River with animated sparkle, then a stone bridge on the market road.
  pathStroke(ctx, RIVER, 150, '#3d7fa8');
  pathStroke(ctx, RIVER, 118, '#55a7c9');
  pathStroke(ctx, RIVER, 62, 'rgba(174,231,255,0.55)');
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 46; i++) {
    const t = (i / 46 + ((time * 0.008) % 0.02) + 1) % 1;
    const seg = Math.min(RIVER.length - 2, Math.floor(t * (RIVER.length - 1)));
    const f = t * (RIVER.length - 1) - seg;
    const x = RIVER[seg][0] + (RIVER[seg + 1][0] - RIVER[seg][0]) * f + Math.sin(i * 7.3) * 34;
    const y = RIVER[seg][1] + (RIVER[seg + 1][1] - RIVER[seg][1]) * f;
    if (x > view.x - 40 && x < view.x + view.w + 40 && y > view.y - 40 && y < view.y + view.h + 40) {
      ctx.beginPath(); ctx.moveTo(x - 18, y); ctx.lineTo(x + 18, y - 5); ctx.stroke();
    }
  }
  ctx.restore();
  rounded(ctx, 2810, 2075, 250, 74, 18, '#8b7a68');
  for (let i = 0; i < 7; i++) rounded(ctx, 2830 + i * 34, 2084, 24, 56, 5, '#a08a72');

  for (const road of ROADS) {
    pathStroke(ctx, road, 74, 'rgba(122,91,58,0.55)');
    pathStroke(ctx, road, 56, '#c9a66b');
    pathStroke(ctx, road, 8, 'rgba(255,238,190,0.35)', [26, 34]);
  }
}

function drawHouse(ctx, h) {
  ellipse(ctx, h.x, h.y + h.h * 0.52, h.w * 0.62, 22, 'rgba(35,45,35,0.28)');
  rounded(ctx, h.x - h.w / 2, h.y - h.h / 2, h.w, h.h, 8, '#f2dfbd');
  ctx.beginPath();
  ctx.moveTo(h.x - h.w * 0.62, h.y - h.h * 0.34);
  ctx.lineTo(h.x, h.y - h.h * 0.98);
  ctx.lineTo(h.x + h.w * 0.62, h.y - h.h * 0.34);
  ctx.closePath(); ctx.fillStyle = h.roof; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.moveTo(h.x, h.y - h.h * 0.98); ctx.lineTo(h.x + h.w * 0.62, h.y - h.h * 0.34); ctx.lineTo(h.x, h.y - h.h * 0.34); ctx.closePath(); ctx.fill();
  rounded(ctx, h.x - 15, h.y + 4, 30, h.h * 0.44, 12, '#6b4630');
  rounded(ctx, h.x - h.w * 0.36, h.y - h.h * 0.12, 24, 24, 4, '#ffe49a');
  rounded(ctx, h.x + h.w * 0.2, h.y - h.h * 0.12, 24, 24, 4, '#ffe49a');
  circle(ctx, h.x + h.w * 0.34, h.y - h.h * 0.72, 9, '#7a6a5c');
}

function drawLandmark(ctx, l, time, lit) {
  const { x, y } = l;
  ellipse(ctx, x, y + 58, 105, 28, 'rgba(30,42,35,0.30)');
  if (l.id === 'windmill') {
    ctx.fillStyle = '#e8d7b8';
    ctx.beginPath(); ctx.moveTo(x - 52, y + 70); ctx.lineTo(x - 30, y - 130); ctx.lineTo(x + 30, y - 130); ctx.lineTo(x + 52, y + 70); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#9a5a44'; ctx.beginPath(); ctx.moveTo(x - 44, y - 126); ctx.lineTo(x, y - 190); ctx.lineTo(x + 44, y - 126); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(x, y - 128); ctx.rotate(time * 0.35);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(18, -24); ctx.lineTo(112, -34); ctx.lineTo(112, 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(112, -12); ctx.stroke();
    }
    ctx.restore(); circle(ctx, x, y - 128, 13, '#6b4630');
    rounded(ctx, x - 17, y + 18, 34, 52, 14, '#6b4630');
  } else if (l.id === 'tower') {
    rounded(ctx, x - 42, y - 190, 84, 260, 10, '#cbb99a');
    ctx.fillStyle = '#5d6f9e'; ctx.beginPath(); ctx.moveTo(x - 58, y - 186); ctx.lineTo(x, y - 272); ctx.lineTo(x + 58, y - 186); ctx.closePath(); ctx.fill();
    circle(ctx, x, y - 132, 34, '#fff6d8'); circle(ctx, x, y - 132, 29, '#f7e7b4');
    ctx.strokeStyle = '#4a3a2c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y - 132); ctx.lineTo(x + Math.cos(time * 0.12) * 19, y - 132 + Math.sin(time * 0.12) * 19); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - 132); ctx.lineTo(x, y - 154); ctx.stroke();
    rounded(ctx, x - 16, y + 20, 32, 50, 14, '#6b4630');
  } else if (l.id === 'shrine') {
    for (const [dx, h, c] of [[-92, 150, '#62b6e8'], [-42, 230, '#a678e8'], [18, 300, '#c9a7ff'], [72, 190, '#5aa7d9']]) {
      ctx.beginPath(); ctx.moveTo(x + dx - 30, y + 70); ctx.lineTo(x + dx, y + 70 - h); ctx.lineTo(x + dx + 34, y + 70); ctx.closePath();
      ctx.fillStyle = c; ctx.globalAlpha = 0.88; ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2; ctx.stroke();
    }
    rounded(ctx, x - 118, y + 52, 236, 34, 12, '#8d99b8');
    const glow = lit ? 0.85 + Math.sin(time * 3) * 0.15 : 0.22;
    const g = ctx.createRadialGradient(x, y - 90, 4, x, y - 90, 190);
    g.addColorStop(0, `rgba(255,214,120,${glow})`); g.addColorStop(1, 'rgba(255,214,120,0)');
    circle(ctx, x, y - 90, 190, g);
    circle(ctx, x, y - 90, lit ? 30 : 20, lit ? '#ffe9a8' : '#8d99b8');
  } else if (l.id === 'ruins') {
    for (const [dx, h] of [[-105, 120], [-45, 190], [25, 150], [88, 215]]) {
      rounded(ctx, x + dx - 22, y + 65 - h, 44, h, 7, '#9a8d7d');
      rounded(ctx, x + dx - 30, y + 58 - h, 60, 18, 5, '#b7a893');
    }
    ctx.strokeStyle = '#8d7f6e'; ctx.lineWidth = 20;
    ctx.beginPath(); ctx.moveTo(x - 105, y - 105); ctx.quadraticCurveTo(x, y - 190, x + 88, y - 140); ctx.stroke();
    circle(ctx, x, y - 38, 24, 'rgba(255,122,69,0.8)');
  } else if (l.id === 'harbor') {
    rounded(ctx, x - 170, y + 28, 340, 42, 10, '#8a6844');
    for (let i = 0; i < 8; i++) rounded(ctx, x - 158 + i * 43, y + 34, 30, 30, 4, '#a87e52');
    for (const dx of [-105, 35, 125]) {
      ctx.fillStyle = '#7a4a36'; ctx.beginPath(); ctx.moveTo(x + dx - 58, y + 92); ctx.lineTo(x + dx + 58, y + 92); ctx.lineTo(x + dx + 34, y + 126); ctx.lineTo(x + dx - 34, y + 126); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#5d4630'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + dx, y + 92); ctx.lineTo(x + dx, y - 58); ctx.stroke();
      ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.moveTo(x + dx + 4, y - 54); ctx.lineTo(x + dx + 4, y + 58); ctx.lineTo(x + dx + 62, y + 58); ctx.closePath(); ctx.fill();
    }
  } else if (l.id === 'falls') {
    ctx.fillStyle = '#7d8b96'; ctx.beginPath(); ctx.moveTo(x - 150, y + 90); ctx.lineTo(x - 80, y - 170); ctx.lineTo(x + 90, y - 170); ctx.lineTo(x + 155, y + 90); ctx.closePath(); ctx.fill();
    const g = ctx.createLinearGradient(x, y - 160, x, y + 95);
    g.addColorStop(0, '#dff7ff'); g.addColorStop(1, '#62b6d9');
    rounded(ctx, x - 42, y - 160, 84, 250, 34, g);
    ellipse(ctx, x, y + 98, 150, 38, 'rgba(150,225,255,0.75)');
  } else if (l.id === 'market') {
    for (const [dx, c] of [[-130, '#c95d63'], [0, '#e0a13e'], [130, '#5d8a9e']]) {
      rounded(ctx, x + dx - 58, y - 8, 116, 72, 8, '#8a6844');
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x + dx - 72, y - 8); ctx.lineTo(x + dx, y - 72); ctx.lineTo(x + dx + 72, y - 8); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 4; i++) circle(ctx, x + dx - 36 + i * 24, y + 24, 10, ['#ffb84d', '#ff8fa3', '#a8d8a8', '#ffe08a'][i]);
    }
    circle(ctx, x, y - 118, 25, '#ffe9a8');
    ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x, y - 92); ctx.lineTo(x, y - 18); ctx.stroke();
  } else if (l.id === 'grove') {
    for (const [dx, dy, s] of [[-90, 10, 1.15], [0, -28, 1.45], [92, 14, 1.1]]) {
      ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 15 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + dx, y + dy + 62 * s); ctx.quadraticCurveTo(x + dx + 12 * s, y + dy, x + dx - 8 * s, y + dy - 52 * s); ctx.stroke();
      for (const [ox, oy, r] of [[-42, -72, 48], [28, -92, 56], [2, -48, 62]]) circle(ctx, x + dx + ox * s, y + dy + oy * s, r * s, 'rgba(255,167,201,0.88)');
    }
  }
  // Name plate keeps landmarks legible in screenshots.
  ctx.font = '700 21px Georgia, serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(l.name).width + 30;
  rounded(ctx, x - w / 2, y + 82, w, 34, 17, 'rgba(24,28,48,0.72)');
  ctx.fillStyle = '#fff2d8'; ctx.fillText(`${l.icon} ${l.name}`, x, y + 106);
}

function drawProp(ctx, p, time) {
  if (p.kind === 'tree') {
    ellipse(ctx, p.x, p.y + 8, 34 * p.s, 12 * p.s, 'rgba(30,50,35,0.28)');
    ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 9 * p.s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x, p.y + 8); ctx.lineTo(p.x, p.y - 42 * p.s); ctx.stroke();
    if (p.pine) {
      for (let i = 0; i < 3; i++) {
        const w = (58 - i * 13) * p.s, yy = p.y - (34 + i * 34) * p.s;
        ctx.fillStyle = ['#2f6b4f', '#357a57', '#3f8a5f'][i];
        ctx.beginPath(); ctx.moveTo(p.x - w / 2, yy); ctx.lineTo(p.x, yy - 58 * p.s); ctx.lineTo(p.x + w / 2, yy); ctx.closePath(); ctx.fill();
      }
    } else {
      const sway = Math.sin(time * 1.2 + p.x * 0.01) * 3;
      circle(ctx, p.x - 24 * p.s + sway, p.y - 62 * p.s, 34 * p.s, p.hue > 0.82 ? '#d98a4a' : '#4d8a4f');
      circle(ctx, p.x + 25 * p.s + sway, p.y - 66 * p.s, 36 * p.s, p.hue > 0.82 ? '#e6a04e' : '#5da05a');
      circle(ctx, p.x + sway, p.y - 92 * p.s, 42 * p.s, p.hue > 0.82 ? '#f0b45c' : '#6db364');
      if (p.hue > 0.72) for (let i = 0; i < 5; i++) circle(ctx, p.x + Math.sin(i * 2.4 + p.x) * 34 * p.s, p.y - (62 + (i % 3) * 18) * p.s, 5, '#ffcf6e');
    }
  } else if (p.kind === 'rock') {
    ellipse(ctx, p.x, p.y + 8, 30 * p.s, 11 * p.s, 'rgba(40,45,45,0.25)');
    ctx.fillStyle = '#8d99a0';
    ctx.beginPath(); ctx.moveTo(p.x - 28 * p.s, p.y + 8); ctx.lineTo(p.x - 12 * p.s, p.y - 24 * p.s);
    ctx.lineTo(p.x + 16 * p.s, p.y - 30 * p.s); ctx.lineTo(p.x + 30 * p.s, p.y + 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath(); ctx.moveTo(p.x - 12 * p.s, p.y - 24 * p.s); ctx.lineTo(p.x + 16 * p.s, p.y - 30 * p.s); ctx.lineTo(p.x + 8 * p.s, p.y + 4); ctx.closePath(); ctx.fill();
  } else if (p.kind === 'flower') {
    const colors = ['#ffd166', '#ff8fab', '#ffffff', '#c9a7ff'];
    circle(ctx, p.x, p.y, 4.5 * p.s, colors[Math.floor(p.hue * 4) % 4]);
    circle(ctx, p.x + 7, p.y + 3, 3.5 * p.s, colors[Math.floor(p.hue * 7) % 4]);
  } else if (p.kind === 'lamp') {
    ctx.strokeStyle = '#4a3a2c'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 54); ctx.stroke();
    const g = ctx.createRadialGradient(p.x, p.y - 62, 2, p.x, p.y - 62, 52);
    g.addColorStop(0, 'rgba(255,214,120,0.85)'); g.addColorStop(1, 'rgba(255,214,120,0)');
    circle(ctx, p.x, p.y - 62, 52, g);
    rounded(ctx, p.x - 9, p.y - 74, 18, 24, 5, '#ffe9a8');
  }
}

export function drawPerson(ctx, actor, time, isPlayer = false) {
  const bob = actor.moving ? Math.abs(Math.sin(time * 11 + actor.x * 0.02)) * 5 : Math.sin(time * 2 + actor.x) * 1.5;
  const y = actor.y - bob;
  ellipse(ctx, actor.x, actor.y + 24, 25, 9, 'rgba(25,35,35,0.32)');
  const swing = actor.moving ? Math.sin(time * 11) * 13 : 0;
  ctx.strokeStyle = '#3d3350'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(actor.x - 8, y + 8); ctx.lineTo(actor.x - 10 + swing * 0.4, y + 25); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(actor.x + 8, y + 8); ctx.lineTo(actor.x + 10 - swing * 0.4, y + 25); ctx.stroke();
  // Cloak, tunic, hood and face.
  ctx.fillStyle = actor.cloak || '#31556e';
  ctx.beginPath(); ctx.moveTo(actor.x - 24, y + 18); ctx.quadraticCurveTo(actor.x - 20, y - 28, actor.x, y - 34);
  ctx.quadraticCurveTo(actor.x + 20, y - 28, actor.x + 24, y + 18); ctx.quadraticCurveTo(actor.x, y + 28, actor.x - 24, y + 18); ctx.fill();
  rounded(ctx, actor.x - 13, y - 24, 26, 38, 10, actor.color || '#ffcf6e');
  circle(ctx, actor.x, y - 42, 17, '#f2c49b');
  ctx.fillStyle = actor.hat || '#7a3f68';
  ctx.beginPath(); ctx.arc(actor.x, y - 47, 19, Math.PI, TAU); ctx.fill();
  rounded(ctx, actor.x - 23, y - 50, 46, 8, 4, actor.hat || '#7a3f68');
  circle(ctx, actor.x - 6 + (actor.faceX || 0) * 3, y - 41, 2.4, '#2c2430');
  circle(ctx, actor.x + 6 + (actor.faceX || 0) * 3, y - 41, 2.4, '#2c2430');
  ctx.strokeStyle = '#8a5a44'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(actor.x + (actor.faceX || 0) * 2, y - 35, 5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // Arms and the keeper's lantern.
  const handX = actor.x + 25 + (actor.faceX || 1) * 5;
  const handY = y - 2 + swing * 0.25;
  ctx.strokeStyle = actor.cloak || '#31556e'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(actor.x + 15, y - 16); ctx.lineTo(handX, handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(actor.x - 15, y - 16); ctx.lineTo(actor.x - 25, y + 2 - swing * 0.25); ctx.stroke();
  if (isPlayer) {
    const g = ctx.createRadialGradient(handX + 8, handY + 14, 2, handX + 8, handY + 14, 86);
    g.addColorStop(0, 'rgba(255,205,105,0.75)'); g.addColorStop(1, 'rgba(255,205,105,0)');
    circle(ctx, handX + 8, handY + 14, 86, g);
    rounded(ctx, handX, handY + 2, 17, 24, 5, '#ffe9a8');
    ctx.strokeStyle = '#6b4630'; ctx.lineWidth = 3; ctx.strokeRect(handX, handY + 2, 17, 24);
    if (actor.swing > 0) {
      ctx.save(); ctx.globalAlpha = Math.min(1, actor.swing * 3);
      ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(actor.x, y - 8, 58, -0.8 + (0.28 - actor.swing) * 5, 0.7 + (0.28 - actor.swing) * 5); ctx.stroke();
      ctx.restore();
    }
  }
  if (actor.name && !isPlayer) {
    ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(actor.name).width + 22;
    rounded(ctx, actor.x - w / 2, y - 92, w, 26, 13, 'rgba(24,28,48,0.68)');
    ctx.fillStyle = '#fff2d8'; ctx.fillText(actor.name, actor.x, y - 74);
  }
}

function drawVehicle(ctx, v, time) {
  ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.angle);
  ellipse(ctx, 0, 30, 74, 20, 'rgba(25,35,35,0.32)');
  rounded(ctx, -62, -30, 124, 58, 18, '#8a5a36');
  rounded(ctx, -52, -42, 78, 48, 14, '#b97a45');
  rounded(ctx, 18, -34, 42, 42, 12, '#5d8a9e');
  rounded(ctx, 27, -27, 25, 25, 6, '#c9ecff');
  for (const [x, y] of [[-42, 30], [42, 30], [-42, -32], [42, -32]]) {
    circle(ctx, x, y, 17, '#3a2d28'); circle(ctx, x, y, 8, '#c9a66b');
  }
  circle(ctx, 66, -18, 9, '#ffe9a8'); circle(ctx, 66, 18, 9, '#ffe9a8');
  const g = ctx.createRadialGradient(72, 0, 4, 72, 0, 120);
  g.addColorStop(0, 'rgba(255,220,140,0.5)'); g.addColorStop(1, 'rgba(255,220,140,0)');
  circle(ctx, 72, 0, 120, g);
  ctx.fillStyle = '#ffe9a8'; ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('EMBER-CART', -12, 8);
  ctx.restore();
  if (!v.occupied) {
    ctx.font = '700 16px system-ui, sans-serif'; ctx.textAlign = 'center';
    rounded(ctx, v.x - 72, v.y - 92, 144, 30, 15, 'rgba(24,28,48,0.72)');
    ctx.fillStyle = '#fff2d8'; ctx.fillText('E — drive ember-cart', v.x, v.y - 71);
  }
}

function drawWolf(ctx, wolf, time) {
  const run = Math.sin(time * 13 + wolf.x * 0.03) * 6;
  ellipse(ctx, wolf.x, wolf.y + 22, 38, 12, 'rgba(25,30,35,0.34)');
  ctx.save(); ctx.translate(wolf.x, wolf.y); ctx.scale(wolf.faceX || 1, 1);
  ctx.strokeStyle = '#4a4a58'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  for (const [x, ph] of [[-24, 0], [-8, 1], [18, 1], [32, 0]]) {
    ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x + (ph ? run : -run) * 0.5, 26); ctx.stroke();
  }
  ellipse(ctx, 0, -4, 46, 25, '#5b5b6e');
  ellipse(ctx, 8, -12, 34, 18, '#74748a');
  ctx.beginPath(); ctx.moveTo(-42, -12); ctx.quadraticCurveTo(-72, -28, -78, 2); ctx.quadraticCurveTo(-58, 4, -42, 8); ctx.fillStyle = '#4a4a58'; ctx.fill();
  circle(ctx, 48, -20, 22, '#68687e');
  ctx.fillStyle = '#68687e'; ctx.beginPath(); ctx.moveTo(58, -28); ctx.lineTo(88, -12); ctx.lineTo(58, -4); ctx.closePath(); ctx.fill();
  for (const dx of [36, 52]) { ctx.beginPath(); ctx.moveTo(dx, -38); ctx.lineTo(dx + 7, -58); ctx.lineTo(dx + 15, -36); ctx.closePath(); ctx.fillStyle = '#4a4a58'; ctx.fill(); }
  circle(ctx, 56, -24, 4, '#ffb84d');
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(76, -8); ctx.lineTo(82, 2); ctx.lineTo(70, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (wolf.hp < wolf.maxHp) {
    rounded(ctx, wolf.x - 34, wolf.y - 72, 68, 9, 5, 'rgba(20,20,30,0.65)');
    rounded(ctx, wolf.x - 32, wolf.y - 70, 64 * Math.max(0, wolf.hp / wolf.maxHp), 5, 3, '#ff8fa3');
  }
}

function drawPickups(ctx, state, time) {
  for (const s of state.shards) {
    if (s.taken) continue;
    const bob = Math.sin(time * 3 + s.x) * 6;
    const g = ctx.createRadialGradient(s.x, s.y + bob, 2, s.x, s.y + bob, 54);
    g.addColorStop(0, 'rgba(255,170,70,0.9)'); g.addColorStop(1, 'rgba(255,170,70,0)');
    circle(ctx, s.x, s.y + bob, 54, g);
    ctx.save(); ctx.translate(s.x, s.y + bob); ctx.rotate(Math.sin(time * 2 + s.x) * 0.25);
    ctx.fillStyle = '#ffb84d'; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(15, 0); ctx.lineTo(0, 24); ctx.lineTo(-15, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(8, 0); ctx.lineTo(0, 14); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  for (const p of state.petals) {
    if (p.taken) continue;
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * TAU + time * 0.4;
      ellipse(ctx, p.x + Math.cos(a) * 13, p.y + Math.sin(a) * 10, 13, 8, '#ffb7d5');
    }
    circle(ctx, p.x, p.y, 8, '#ffe9a8');
  }
  for (const h of state.hearts) {
    if (h.taken) continue;
    ctx.font = '34px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b8a'; ctx.fillText('♥', h.x, h.y + Math.sin(time * 3 + h.x) * 5);
  }
}

function drawObjective(ctx, state, time) {
  const q = state.quest;
  if (!q || state.questIndex >= 6) return;
  const [tx, ty] = q.target;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,224,138,0.75)'; ctx.lineWidth = 5; ctx.setLineDash([16, 18]);
  ctx.lineDashOffset = -time * 55;
  ctx.beginPath(); ctx.moveTo(state.player.x, state.player.y);
  ctx.quadraticCurveTo((state.player.x + tx) / 2, Math.min(state.player.y, ty) - 180, tx, ty);
  ctx.stroke(); ctx.setLineDash([]);
  const pulse = 34 + Math.sin(time * 4) * 7;
  ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(tx, ty, pulse, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#ffe08a'; ctx.font = '900 34px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('◆', tx, ty - 58 - Math.sin(time * 4) * 6);
  ctx.restore();
}

function drawMinimap(ctx, state, w, h) {
  const mw = 238, mh = 166, x = w - mw - 22, y = 20;
  rounded(ctx, x, y, mw, mh, 18, 'rgba(22,34,48,0.82)');
  ctx.save(); ctx.beginPath(); ctx.roundRect(x + 5, y + 5, mw - 10, mh - 10, 14); ctx.clip();
  ctx.fillStyle = '#6f9a62'; ctx.fillRect(x, y, mw, mh);
  const sx = (mw - 16) / WORLD.width, sy = (mh - 16) / WORLD.height;
  const mx = (wx) => x + 8 + wx * sx, my = (wy) => y + 8 + wy * sy;
  ctx.strokeStyle = '#55a7c9'; ctx.lineWidth = 7; ctx.beginPath();
  RIVER.forEach(([px, py], i) => i ? ctx.lineTo(mx(px), my(py)) : ctx.moveTo(mx(px), my(py))); ctx.stroke();
  ctx.strokeStyle = '#d9ba7d'; ctx.lineWidth = 3;
  for (const road of ROADS) { ctx.beginPath(); road.forEach(([px, py], i) => i ? ctx.lineTo(mx(px), my(py)) : ctx.moveTo(mx(px), my(py))); ctx.stroke(); }
  for (const l of LANDMARKS) { circle(ctx, mx(l.x), my(l.y), 5, l.color); }
  if (state.questIndex < 6) {
    const [tx, ty] = state.quest.target;
    ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 3; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(mx(state.player.x), my(state.player.y)); ctx.lineTo(mx(tx), my(ty)); ctx.stroke(); ctx.setLineDash([]);
    circle(ctx, mx(tx), my(ty), 7, '#ffe08a');
  }
  circle(ctx, mx(state.player.x), my(state.player.y), 7, '#ffffff');
  circle(ctx, mx(state.player.x), my(state.player.y), 4, '#ff8a3d');
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,226,160,0.65)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, mw, mh, 18); ctx.stroke();
  ctx.fillStyle = '#fff2d8'; ctx.font = '800 12px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('EMBERFALL VALE  •  M', x + 14, y + mh - 12);
}

function drawFullMap(ctx, state, w, h) {
  ctx.fillStyle = 'rgba(8,12,28,0.72)'; ctx.fillRect(0, 0, w, h);
  const mh = Math.min(h - 150, (w - 90) * WORLD.height / WORLD.width);
  const mw = mh * WORLD.width / WORLD.height;
  const x = (w - mw) / 2, y = (h - mh) / 2;
  rounded(ctx, x - 14, y - 48, mw + 28, mh + 76, 24, '#20304a');
  ctx.fillStyle = '#fff2d8'; ctx.font = '700 30px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('Map of Emberfall Vale', w / 2, y - 14);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, mw, mh, 16); ctx.clip();
  const grad = ctx.createLinearGradient(x, y, x + mw, y + mh);
  grad.addColorStop(0, '#5f8f5e'); grad.addColorStop(0.6, '#93b46a'); grad.addColorStop(1, '#6d9a68');
  ctx.fillStyle = grad; ctx.fillRect(x, y, mw, mh);
  const mx = (wx) => x + wx / WORLD.width * mw, my = (wy) => y + wy / WORLD.height * mh;
  ctx.strokeStyle = '#55a7c9'; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.beginPath();
  RIVER.forEach(([px, py], i) => i ? ctx.lineTo(mx(px), my(py)) : ctx.moveTo(mx(px), my(py))); ctx.stroke();
  ctx.strokeStyle = '#d9ba7d'; ctx.lineWidth = 8;
  for (const road of ROADS) { ctx.beginPath(); road.forEach(([px, py], i) => i ? ctx.lineTo(mx(px), my(py)) : ctx.moveTo(mx(px), my(py))); ctx.stroke(); }
  for (const l of LANDMARKS) {
    circle(ctx, mx(l.x), my(l.y), 11, l.color);
    ctx.fillStyle = '#fff7e6'; ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 5;
    ctx.fillText(l.name, mx(l.x), my(l.y) - 18); ctx.shadowBlur = 0;
  }
  if (state.questIndex < 6) {
    const [tx, ty] = state.quest.target;
    ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 5; ctx.setLineDash([12, 12]);
    ctx.beginPath(); ctx.moveTo(mx(state.player.x), my(state.player.y)); ctx.lineTo(mx(tx), my(ty)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ffe08a'; ctx.font = '900 30px system-ui, sans-serif'; ctx.fillText('◆', mx(tx), my(ty) - 24);
  }
  circle(ctx, mx(state.player.x), my(state.player.y), 13, '#ffffff');
  circle(ctx, mx(state.player.x), my(state.player.y), 8, '#ff8a3d');
  ctx.restore();
  ctx.fillStyle = '#ffe4a3'; ctx.font = '600 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Dashed gold line: your route  •  Press M to return', w / 2, y + mh + 24);
}

export function render(ctx, state, view, time) {
  const { w, h } = view;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(-view.x, -view.y);
  drawTerrain(ctx, view, time);
  drawObjective(ctx, state, time);
  drawPickups(ctx, state, time);

  const drawables = [];
  for (const p of state.props) {
    if (p.x > view.x - 180 && p.x < view.x + view.w + 180 && p.y > view.y - 220 && p.y < view.y + view.h + 180) {
      drawables.push({ y: p.y, draw: () => drawProp(ctx, p, time) });
    }
  }
  for (const house of HOUSES) drawables.push({ y: house.y + 45, draw: () => drawHouse(ctx, house) });
  for (const l of LANDMARKS) drawables.push({ y: l.y + 70, draw: () => drawLandmark(ctx, l, time, state.shrineLit) });
  for (const npc of state.npcs) drawables.push({ y: npc.y + 24, draw: () => drawPerson(ctx, npc, time) });
  for (const wolf of state.wolves) if (wolf.alive) drawables.push({ y: wolf.y + 24, draw: () => drawWolf(ctx, wolf, time) });
  drawables.push({ y: state.vehicle.y + 34, draw: () => drawVehicle(ctx, state.vehicle, time) });
  if (!state.vehicle.occupied) drawables.push({ y: state.player.y + 24, draw: () => drawPerson(ctx, state.player, time, true) });
  drawables.sort((a, b) => a.y - b.y).forEach((d) => d.draw());

  for (const m of state.moths || []) {
    if (m.taken || m.x < view.x - 60 || m.x > view.x + view.w + 60 || m.y < view.y - 60 || m.y > view.y + view.h + 60) continue;
    const bob = Math.sin(time * 2.4 + m.phase) * 9;
    const flap = Math.abs(Math.sin(time * 9 + m.phase));
    ctx.save(); ctx.translate(m.x, m.y + bob);
    ctx.fillStyle = 'rgba(167,243,255,0.9)';
    ctx.beginPath(); ctx.ellipse(-9, 0, 10 * flap + 3, 6, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9, 0, 10 * flap + 3, 6, 0.6, 0, Math.PI * 2); ctx.fill();
    circle(ctx, 0, 0, 4, '#fff7d6');
    ctx.restore();
  }
  for (const f of state.fireflies) {
    const x = f.x + Math.sin(time * f.speed + f.phase) * 46;
    const y = f.y + Math.cos(time * f.speed * 0.8 + f.phase) * 30;
    if (x < view.x || x > view.x + view.w || y < view.y || y > view.y + view.h) continue;
    const a = 0.35 + Math.abs(Math.sin(time * 2 + f.phase)) * 0.65;
    circle(ctx, x, y, 3.2, `rgba(255,224,138,${a})`);
  }
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    circle(ctx, p.x, p.y, p.r, p.color);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Day cycle: a warm noon, amber dusk and blue night wash over the valley.
  const day = state.dayPhase;
  const darkness = Math.max(0, Math.sin((day - 0.52) * Math.PI * 2)) * 0.34;
  if (darkness > 0.01) { ctx.fillStyle = `rgba(18,24,64,${darkness})`; ctx.fillRect(0, 0, w, h); }
  const warm = Math.max(0, 1 - Math.abs(day - 0.68) * 5) * 0.13;
  if (warm > 0.01) { ctx.fillStyle = `rgba(255,138,61,${warm})`; ctx.fillRect(0, 0, w, h); }
  const vignette = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
  vignette.addColorStop(0, 'rgba(0,0,0,0)'); vignette.addColorStop(1, 'rgba(8,10,24,0.34)');
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, w, h);

  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(174,216,255,0.45)'; ctx.lineWidth = 1.6; ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const rx = (i * 173 + time * 620) % (w + 80) - 40;
      const ry = (i * 291 + time * 980) % (h + 60) - 30;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 20);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(30,44,80,0.16)'; ctx.fillRect(0, 0, w, h);
  }
  drawMinimap(ctx, state, w, h);
  if (state.mapOpen) drawFullMap(ctx, state, w, h);
}
