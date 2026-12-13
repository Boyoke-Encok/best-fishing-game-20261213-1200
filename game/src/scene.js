// Emberwater painter: sky, mountains, dock, angler, water and every fish,
// all drawn with canvas paths — no image assets anywhere in the game.

export const W = 1280;
export const H = 720;
export const WATER_Y = 438;
export const DOCK_X = 238;
export const DOCK_Y = 430;

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(hexA, hexB, t) {
  const a = hexRgb(hexA), b = hexRgb(hexB);
  const c = a.map((v, i) => Math.round(lerp(v, b[i], clamp(t, 0, 1))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// Palette stops across a day: [hour, skyTop, skyLow, sun, farHill, nearHill, waterTop, waterDeep]
const DAY_STOPS = [
  [0, '#0b1026', '#1d2440', '#e8ecff', '#141c33', '#0e1626', '#16324a', '#081826'],
  [5, '#1c2342', '#4a3a5e', '#f0d9b0', '#232a4a', '#182038', '#1d3d56', '#0c2233'],
  [7, '#5e7fb8', '#f2b880', '#ffd9a0', '#4a5a86', '#33436b', '#2e6f8e', '#14425e'],
  [12, '#6fb7e8', '#cfeef2', '#fff3c9', '#6a94b8', '#47708f', '#35a3b8', '#17617e'],
  [16, '#5e8fc4', '#f6c98a', '#ffe3a8', '#54648c', '#3a4a6e', '#2e7f9e', '#144a66'],
  [18.5, '#3a3468', '#f08a4e', '#ffb35c', '#3d3560', '#2a2448', '#2a5f7e', '#102f47'],
  [20, '#141a38', '#5e3a5e', '#f0c9a0', '#1e2444', '#141a30', '#1d405c', '#0c2438'],
  [24, '#0b1026', '#1d2440', '#e8ecff', '#141c33', '#0e1626', '#16324a', '#081826'],
];

export function paletteAt(hour) {
  let i = 0;
  while (i < DAY_STOPS.length - 2 && hour > DAY_STOPS[i + 1][0]) i++;
  const a = DAY_STOPS[i], b = DAY_STOPS[i + 1];
  const t = clamp((hour - a[0]) / Math.max(0.001, b[0] - a[0]), 0, 1);
  return {
    skyTop: mix(a[1], b[1], t), skyLow: mix(a[2], b[2], t), sun: mix(a[3], b[3], t),
    far: mix(a[4], b[4], t), near: mix(a[5], b[5], t),
    waterTop: mix(a[6], b[6], t), waterDeep: mix(a[7], b[7], t),
    night: hour < 5.5 || hour > 19.5 ? 1 : hour < 7 || hour > 18 ? 0.45 : 0,
  };
}

function seeded(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawSky(c, pal, hour, time, weather) {
  const grad = c.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(1, pal.skyLow);
  c.fillStyle = grad;
  c.fillRect(0, 0, W, WATER_Y);

  // stars fade in with night
  if (pal.night > 0.05) {
    c.save();
    for (let i = 0; i < 130; i++) {
      const x = seeded(i) * W, y = seeded(i + 500) * 300;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + i * 1.7));
      c.globalAlpha = pal.night * tw * 0.9;
      c.fillStyle = '#ffffff';
      c.fillRect(x, y, seeded(i + 9) > 0.85 ? 2.4 : 1.4, seeded(i + 9) > 0.85 ? 2.4 : 1.4);
    }
    c.restore();
  }

  // sun by day, moon by night, both travelling an arc
  const dayT = clamp((hour - 5.5) / 14.5, 0, 1);
  const sunX = lerp(150, 1130, dayT);
  const sunY = 330 - Math.sin(dayT * Math.PI) * 235;
  if (hour > 5 && hour < 20.4) {
    const glow = c.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
    glow.addColorStop(0, 'rgba(255,196,110,0.85)');
    glow.addColorStop(0.35, 'rgba(255,150,80,0.32)');
    glow.addColorStop(1, 'rgba(255,140,70,0)');
    c.fillStyle = glow;
    c.fillRect(sunX - 200, sunY - 200, 400, 400);
    c.fillStyle = pal.sun;
    c.beginPath(); c.arc(sunX, sunY, 34, 0, Math.PI * 2); c.fill();
    // sun glitter path on the water
    c.save();
    c.globalAlpha = 0.5;
    for (let i = 0; i < 46; i++) {
      const y = WATER_Y + 8 + i * 6.2;
      const spread = 26 + i * 3.4;
      const x = sunX + (seeded(i * 3 + Math.floor(time * 2)) - 0.5) * spread * 2;
      c.fillStyle = i % 3 ? 'rgba(255,190,110,0.55)' : 'rgba(255,230,180,0.8)';
      c.fillRect(x, y, 14 + seeded(i) * 30, 2.2);
    }
    c.restore();
  }
  if (pal.night > 0.62) {
    const mx = 1055, my = 92;
    const glow = c.createRadialGradient(mx, my, 10, mx, my, 120);
    glow.addColorStop(0, 'rgba(220,230,255,0.5)');
    glow.addColorStop(1, 'rgba(220,230,255,0)');
    c.fillStyle = glow;
    c.fillRect(mx - 130, my - 130, 260, 260);
    c.fillStyle = '#eef1ff';
    c.beginPath(); c.arc(mx, my, 27, 0, Math.PI * 2); c.fill();
    c.fillStyle = pal.skyTop;
    c.beginPath(); c.arc(mx + 13, my - 7, 23, 0, Math.PI * 2); c.fill();
  }

  drawClouds(c, pal, time, weather);
  drawHills(c, pal, time);
  drawBirds(c, pal, time);
}

function drawClouds(c, pal, time, weather) {
  const dark = weather === 'rain' ? 0.55 : 0;
  c.save();
  for (let i = 0; i < 7; i++) {
    const speed = 4 + i * 1.3;
    const x = ((seeded(i + 40) * 1500 + time * speed) % 1560) - 180;
    const y = 42 + seeded(i + 80) * 150;
    const s = 0.7 + seeded(i + 3) * 0.9;
    c.fillStyle = mix('#fff1dd', '#3a4058', Math.max(pal.night * 0.55, dark));
    c.globalAlpha = weather === 'rain' ? 0.92 : 0.72;
    c.beginPath();
    c.ellipse(x, y, 74 * s, 20 * s, 0, 0, Math.PI * 2);
    c.ellipse(x - 44 * s, y + 7 * s, 48 * s, 15 * s, 0, 0, Math.PI * 2);
    c.ellipse(x + 48 * s, y + 6 * s, 52 * s, 16 * s, 0, 0, Math.PI * 2);
    c.ellipse(x + 4 * s, y - 13 * s, 46 * s, 17 * s, 0, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha *= 0.55;
    c.fillStyle = mix('#ffb98a', '#2c3350', pal.night);
    c.beginPath();
    c.ellipse(x, y + 13 * s, 66 * s, 9 * s, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function hillPath(c, baseY, amp, seedOff) {
  c.beginPath();
  c.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - Math.sin(x * 0.004 + seedOff) * amp - Math.sin(x * 0.011 + seedOff * 2) * amp * 0.45;
    c.lineTo(x, y);
  }
  c.lineTo(W, WATER_Y);
  c.closePath();
}

function drawHills(c, pal, time) {
  c.fillStyle = pal.far;
  hillPath(c, 356, 62, 1.3);
  c.fill();
  // pine silhouettes on the far ridge
  c.fillStyle = pal.far;
  for (let i = 0; i < 42; i++) {
    const x = seeded(i + 200) * W;
    const y = 356 - Math.sin(x * 0.004 + 1.3) * 62 - Math.sin(x * 0.011 + 2.6) * 28;
    pine(c, x, y + 4, 12 + seeded(i + 7) * 16);
  }
  c.fillStyle = pal.near;
  hillPath(c, 412, 34, 4.1);
  c.fill();
  c.fillStyle = pal.near;
  for (let i = 0; i < 30; i++) {
    const x = seeded(i + 400) * W;
    if (x < 330) continue; // keep the dock shore clear
    const y = 412 - Math.sin(x * 0.004 + 4.1) * 34 - Math.sin(x * 0.011 + 8.2) * 15;
    pine(c, x, y + 4, 16 + seeded(i + 11) * 22);
  }
  // mist band where hills meet water
  const mist = c.createLinearGradient(0, WATER_Y - 46, 0, WATER_Y + 6);
  mist.addColorStop(0, 'rgba(255,235,210,0)');
  mist.addColorStop(1, 'rgba(255,235,210,0.20)');
  c.fillStyle = mist;
  c.fillRect(0, WATER_Y - 46, W, 52);
}

function pine(c, x, y, h) {
  c.beginPath();
  c.moveTo(x, y - h);
  c.lineTo(x - h * 0.32, y - h * 0.35);
  c.lineTo(x - h * 0.14, y - h * 0.35);
  c.lineTo(x - h * 0.38, y);
  c.lineTo(x + h * 0.38, y);
  c.lineTo(x + h * 0.14, y - h * 0.35);
  c.lineTo(x + h * 0.32, y - h * 0.35);
  c.closePath();
  c.fill();
}

function drawBirds(c, pal, time) {
  if (pal.night > 0.6) return;
  c.save();
  c.strokeStyle = 'rgba(30,32,52,0.75)';
  c.lineWidth = 2;
  c.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const x = ((seeded(i + 60) * 1400 + time * (16 + i * 3)) % 1500) - 110;
    const y = 96 + seeded(i + 61) * 110 + Math.sin(time * 1.3 + i * 2) * 7;
    const flap = Math.sin(time * 7 + i * 1.9) * 5;
    c.beginPath();
    c.moveTo(x - 11, y + flap);
    c.quadraticCurveTo(x - 4, y - 4, x, y);
    c.quadraticCurveTo(x + 4, y - 4, x + 11, y + flap);
    c.stroke();
  }
  c.restore();
}

export function drawWater(c, pal, time, spotTint) {
  const grad = c.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, mix(pal.waterTop, spotTint, 0.35));
  grad.addColorStop(0.35, pal.waterTop);
  grad.addColorStop(1, pal.waterDeep);
  c.fillStyle = grad;
  c.fillRect(0, WATER_Y, W, H - WATER_Y);

  // god rays slanting into the depths
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x = 420 + i * 145 + Math.sin(time * 0.24 + i * 1.8) * 26;
    const ray = c.createLinearGradient(x, WATER_Y, x - 90, H);
    ray.addColorStop(0, `rgba(255,220,160,${0.10 - pal.night * 0.06})`);
    ray.addColorStop(1, 'rgba(255,220,160,0)');
    c.fillStyle = ray;
    c.beginPath();
    c.moveTo(x, WATER_Y);
    c.lineTo(x + 52, WATER_Y);
    c.lineTo(x - 40, H);
    c.lineTo(x - 130, H);
    c.closePath();
    c.fill();
  }
  c.restore();

  drawLakeBed(c, pal, time);
  drawSurface(c, pal, time);
}

function drawLakeBed(c, pal, time) {
  // sandy bed with rocks, weed beds and a sunken log
  c.fillStyle = mix('#8a7a52', '#1c2c3a', 0.35 + pal.night * 0.5);
  c.beginPath();
  c.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) {
    c.lineTo(x, H - 26 - Math.sin(x * 0.008 + 2) * 13 - seeded(x) * 8);
  }
  c.lineTo(W, H);
  c.closePath();
  c.fill();
  c.fillStyle = mix('#5d6a6e', '#16242f', pal.night * 0.7);
  for (let i = 0; i < 16; i++) {
    const x = 360 + seeded(i + 700) * 880;
    const y = H - 22 - seeded(i + 701) * 26;
    const r = 12 + seeded(i + 702) * 30;
    c.beginPath();
    c.ellipse(x, y, r, r * 0.55, 0, Math.PI, Math.PI * 2);
    c.fill();
  }
  // sunken log, a favourite hiding place
  c.save();
  c.translate(905, H - 44);
  c.rotate(-0.05);
  c.fillStyle = mix('#4d3a28', '#101c26', pal.night * 0.6);
  c.beginPath();
  c.ellipse(0, 0, 118, 17, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = mix('#6e5236', '#1a2a36', pal.night * 0.6);
  c.beginPath(); c.ellipse(-112, 0, 15, 15, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.25)';
  c.beginPath(); c.ellipse(-112, 0, 9, 9, 0, 0, Math.PI * 2); c.stroke();
  c.restore();
  // swaying weed
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const x = 350 + seeded(i + 800) * 900;
    const hgt = 46 + seeded(i + 801) * 92;
    const sway = Math.sin(time * 0.9 + i * 1.4) * 9;
    c.strokeStyle = mix(i % 3 ? '#2e7a5e' : '#3f9a6a', '#0e2c34', pal.night * 0.65);
    c.lineWidth = 4.5;
    c.beginPath();
    c.moveTo(x, H - 18);
    c.quadraticCurveTo(x + sway * 0.4, H - 18 - hgt * 0.6, x + sway, H - 18 - hgt);
    c.stroke();
  }
  c.restore();
}

function drawSurface(c, pal, time) {
  c.save();
  for (let row = 0; row < 5; row++) {
    const y = WATER_Y + 4 + row * 15;
    c.strokeStyle = `rgba(255,240,214,${0.34 - row * 0.055})`;
    c.lineWidth = 2;
    c.beginPath();
    for (let x = 300; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.028 + time * 1.7 + row * 1.9) * 2.4;
      if (x === 300) c.moveTo(x, yy); else c.lineTo(x, yy);
    }
    c.stroke();
  }
  c.restore();
}

export function drawReeds(c, pal, time, spotId) {
  const density = spotId === 'reeds' ? 46 : 20;
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < density; i++) {
    const side = i % 5 === 0;
    const x = side ? 318 + seeded(i + 900) * 60 : 1060 + seeded(i + 900) * 205;
    const hgt = 78 + seeded(i + 901) * 96;
    const sway = Math.sin(time * 1.1 + i * 2.1) * 7;
    c.strokeStyle = mix(i % 4 ? '#3d6e46' : '#55854e', '#12242e', pal.night * 0.7);
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(x, WATER_Y + 26);
    c.quadraticCurveTo(x + sway * 0.3, WATER_Y + 26 - hgt * 0.6, x + sway, WATER_Y + 26 - hgt);
    c.stroke();
    if (i % 4 === 0) { // cattail head
      c.fillStyle = mix('#6e4a2a', '#1c1a26', pal.night * 0.6);
      c.beginPath();
      c.ellipse(x + sway, WATER_Y + 22 - hgt, 5, 15, sway * 0.02, 0, Math.PI * 2);
      c.fill();
    }
  }
  // lily pads with one pink bloom in the shallows
  if (spotId === 'reeds') {
    for (let i = 0; i < 7; i++) {
      const x = 470 + seeded(i + 950) * 640;
      const y = WATER_Y + 16 + seeded(i + 951) * 42;
      c.fillStyle = mix('#3f8a52', '#14303a', pal.night * 0.6);
      c.beginPath();
      c.ellipse(x, y, 30 + seeded(i) * 16, 9, 0, 0.25, Math.PI * 2 - 0.25);
      c.lineTo(x, y);
      c.fill();
    }
    c.fillStyle = '#f2a7c3';
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      c.beginPath();
      c.ellipse(688 + Math.cos(a) * 9, WATER_Y + 26 + Math.sin(a) * 4, 9, 5.5, a, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#ffd76a';
    c.beginPath(); c.arc(688, WATER_Y + 26, 5, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

// ---- dock, angler and rod -------------------------------------------------

export function drawDock(c, pal, time, lanternTier) {
  // shore bank behind the dock
  c.fillStyle = mix('#3d5a3a', '#101a26', pal.night * 0.75);
  c.beginPath();
  c.moveTo(0, WATER_Y + 60);
  c.quadraticCurveTo(120, WATER_Y - 34, 300, WATER_Y - 6);
  c.quadraticCurveTo(360, WATER_Y + 8, 380, WATER_Y + 60);
  c.lineTo(380, H);
  c.lineTo(0, H);
  c.closePath();
  c.fill();
  // grass tufts on the bank
  c.strokeStyle = mix('#5d8a4e', '#16262e', pal.night * 0.7);
  c.lineWidth = 3;
  c.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = seeded(i + 1000) * 320;
    const y = WATER_Y - 16 + seeded(i + 1001) * 44;
    const sway = Math.sin(time * 1.4 + i) * 3;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + sway, y - 13, x + sway * 1.6, y - 22 - seeded(i) * 10);
    c.stroke();
  }
  // planks
  const plankY = DOCK_Y;
  for (let i = 0; i < 7; i++) {
    const x = 66 + i * 44;
    c.fillStyle = mix(i % 2 ? '#7a5a38' : '#8a683f', '#1e2432', pal.night * 0.55);
    c.fillRect(x, plankY, 41, 15);
    c.fillStyle = 'rgba(0,0,0,0.28)';
    c.fillRect(x, plankY + 12, 41, 3);
    c.fillStyle = 'rgba(255,225,180,0.20)';
    c.fillRect(x, plankY, 41, 2.5);
  }
  // posts into the water
  for (const px of [92, 196, 318]) {
    c.fillStyle = mix('#5d422a', '#161e2a', pal.night * 0.55);
    c.fillRect(px, plankY + 8, 15, 118);
    c.fillStyle = 'rgba(255,240,210,0.16)';
    c.fillRect(px, plankY + 8, 4, 118);
    c.strokeStyle = 'rgba(255,240,214,0.35)';
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(px + 7, plankY + 66 + Math.sin(time * 1.6 + px) * 2, 26, 5, 0, 0, Math.PI * 2);
    c.stroke();
  }
  // tackle box and bucket of the day's catch
  c.fillStyle = mix('#a03d2e', '#2a2030', pal.night * 0.5);
  roundRect(c, 96, plankY - 30, 56, 30, 5); c.fill();
  c.fillStyle = mix('#c2553f', '#362838', pal.night * 0.5);
  roundRect(c, 96, plankY - 38, 56, 13, 5); c.fill();
  c.strokeStyle = '#e8c98a';
  c.lineWidth = 3;
  c.beginPath(); c.arc(124, plankY - 38, 13, Math.PI, Math.PI * 2); c.stroke();
  c.fillStyle = mix('#7d8a92', '#232c38', pal.night * 0.5);
  c.beginPath();
  c.moveTo(296, plankY - 34); c.lineTo(336, plankY - 34);
  c.lineTo(330, plankY); c.lineTo(302, plankY);
  c.closePath(); c.fill();
  c.fillStyle = 'rgba(160,220,235,0.75)';
  c.beginPath(); c.ellipse(316, plankY - 34, 20, 5, 0, 0, Math.PI * 2); c.fill();
  // a tail flicking in the bucket
  const flick = Math.sin(time * 5.2) * 0.5;
  c.save();
  c.translate(316, plankY - 36);
  c.rotate(flick);
  c.fillStyle = '#e07b39';
  c.beginPath();
  c.moveTo(0, 0); c.lineTo(-9, -17); c.lineTo(2, -12); c.lineTo(11, -18);
  c.closePath(); c.fill();
  c.restore();
  drawLantern(c, pal, time, lanternTier);
}

function drawLantern(c, pal, time, tier) {
  const x = 348, topY = 318;
  c.strokeStyle = mix('#4d3a28', '#141c28', pal.night * 0.5);
  c.lineWidth = 7;
  c.beginPath(); c.moveTo(x, DOCK_Y + 6); c.lineTo(x, topY); c.stroke();
  c.lineWidth = 5;
  c.beginPath(); c.moveTo(x, topY); c.quadraticCurveTo(x + 26, topY - 6, x + 30, topY + 12); c.stroke();
  const lx = x + 30, ly = topY + 34 + Math.sin(time * 1.8) * 2;
  const lit = pal.night > 0.12 || tier > 0;
  if (lit) {
    const radius = 90 + tier * 55;
    const glow = c.createRadialGradient(lx, ly, 4, lx, ly, radius);
    glow.addColorStop(0, `rgba(255,196,110,${0.5 + pal.night * 0.3})`);
    glow.addColorStop(1, 'rgba(255,170,90,0)');
    c.fillStyle = glow;
    c.fillRect(lx - radius, ly - radius, radius * 2, radius * 2);
  }
  c.strokeStyle = '#2c2c34';
  c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(lx, topY + 12); c.lineTo(lx, ly - 16); c.stroke();
  c.fillStyle = '#33333e';
  roundRect(c, lx - 11, ly - 17, 22, 34, 4); c.fill();
  c.fillStyle = lit ? '#ffd98a' : '#8a94a2';
  roundRect(c, lx - 7, ly - 12, 14, 24, 3); c.fill();
  if (lit) {
    c.fillStyle = '#fff3c9';
    c.beginPath();
    c.ellipse(lx, ly + 2, 4, 8 + Math.sin(time * 9) * 1.4, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#23232c';
  c.beginPath();
  c.moveTo(lx - 14, ly - 17); c.lineTo(lx, ly - 27); c.lineTo(lx + 14, ly - 17);
  c.closePath(); c.fill();
}

export function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

// Angler pose is driven by the game state: idle sway, cast wind-up, fight lean.
export function rodTipFor(pose) {
  // pose: {lean, lift, bend} — returns grip and tip in canvas space
  const gripX = DOCK_X + 34 + pose.lean * 14;
  const gripY = DOCK_Y - 92 - pose.lift * 26;
  const angle = -0.72 - pose.lift * 0.85 + pose.lean * 0.22;
  const len = 238;
  const tipX = gripX + Math.cos(angle) * len - pose.bend * 62;
  const tipY = gripY + Math.sin(angle) * len + pose.bend * 88;
  return { gripX, gripY, tipX, tipY, angle, len };
}

export function drawAngler(c, pal, time, pose, rodTier) {
  const bob = Math.sin(time * 1.7) * 2;
  const hipX = DOCK_X + pose.lean * 10;
  const hipY = DOCK_Y - 58 + bob * 0.4;
  const shoulderX = hipX + 8 + pose.lean * 16;
  const shoulderY = hipY - 52;
  const headX = shoulderX + 7 + pose.lean * 6;
  const headY = shoulderY - 30;
  const rod = rodTipFor(pose);

  c.save();
  c.lineCap = 'round';
  // legs in waders, boots on the planks
  c.strokeStyle = mix('#4a5d4e', '#141e28', pal.night * 0.55);
  c.lineWidth = 15;
  c.beginPath(); c.moveTo(hipX - 4, hipY); c.lineTo(DOCK_X - 16, DOCK_Y - 4); c.stroke();
  c.beginPath(); c.moveTo(hipX + 8, hipY); c.lineTo(DOCK_X + 26, DOCK_Y - 4); c.stroke();
  c.fillStyle = '#2e2a26';
  roundRect(c, DOCK_X - 30, DOCK_Y - 10, 30, 10, 4); c.fill();
  roundRect(c, DOCK_X + 14, DOCK_Y - 10, 32, 10, 4); c.fill();
  // mustard rain jacket
  c.fillStyle = mix('#d9a83c', '#3a3040', pal.night * 0.45);
  c.beginPath();
  c.moveTo(hipX - 20, hipY + 8);
  c.quadraticCurveTo(shoulderX - 24, shoulderY + 6, shoulderX - 12, shoulderY - 8);
  c.lineTo(shoulderX + 20, shoulderY - 6);
  c.quadraticCurveTo(hipX + 26, hipY - 6, hipX + 22, hipY + 10);
  c.quadraticCurveTo(hipX, hipY + 18, hipX - 20, hipY + 8);
  c.fill();
  c.strokeStyle = 'rgba(90,55,15,0.55)';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(shoulderX + 4, shoulderY - 4);
  c.lineTo(hipX + 4, hipY + 12);
  c.stroke();
  // scarf tails in the breeze
  c.strokeStyle = mix('#b84e3a', '#33222e', pal.night * 0.5);
  c.lineWidth = 8;
  c.beginPath();
  c.moveTo(shoulderX - 6, shoulderY - 6);
  c.quadraticCurveTo(shoulderX - 34, shoulderY + 2 + Math.sin(time * 3) * 4, shoulderX - 44, shoulderY + 20 + Math.sin(time * 3.4) * 6);
  c.stroke();
  // head, beard, wide hat
  c.fillStyle = mix('#e8b48c', '#6e5648', pal.night * 0.45);
  c.beginPath(); c.arc(headX, headY, 17, 0, Math.PI * 2); c.fill();
  c.fillStyle = mix('#7a4a30', '#2c2226', pal.night * 0.5);
  c.beginPath();
  c.arc(headX + 4, headY + 8, 13, 0.15 * Math.PI, 0.95 * Math.PI);
  c.quadraticCurveTo(headX + 2, headY + 30, headX - 6, headY + 12);
  c.fill();
  c.fillStyle = '#241d18';
  c.beginPath(); c.arc(headX + 9, headY - 2, 2.4, 0, Math.PI * 2); c.fill();
  c.fillStyle = mix('#8a683f', '#2a2432', pal.night * 0.5);
  c.beginPath(); c.ellipse(headX, headY - 12, 30, 7, -0.06, 0, Math.PI * 2); c.fill();
  c.beginPath();
  c.moveTo(headX - 17, headY - 12);
  c.quadraticCurveTo(headX - 14, headY - 34, headX, headY - 35);
  c.quadraticCurveTo(headX + 16, headY - 34, headX + 17, headY - 12);
  c.closePath(); c.fill();
  c.fillStyle = '#b84e3a';
  c.fillRect(headX - 17, headY - 17, 34, 6);
  // arms reaching to the grip
  c.strokeStyle = mix('#c99a34', '#362c3a', pal.night * 0.45);
  c.lineWidth = 13;
  c.beginPath();
  c.moveTo(shoulderX + 12, shoulderY + 2);
  c.quadraticCurveTo(shoulderX + 34, shoulderY + 26, rod.gripX, rod.gripY + 6);
  c.stroke();
  c.beginPath();
  c.moveTo(shoulderX + 2, shoulderY + 8);
  c.quadraticCurveTo(shoulderX + 22, shoulderY + 38, rod.gripX - 16, rod.gripY + 16);
  c.stroke();
  c.fillStyle = mix('#e8b48c', '#6e5648', pal.night * 0.45);
  c.beginPath(); c.arc(rod.gripX, rod.gripY + 6, 7.5, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(rod.gripX - 16, rod.gripY + 16, 7, 0, Math.PI * 2); c.fill();
  c.restore();

  drawRod(c, rod, pose, rodTier, time);
  return rod;
}

function drawRod(c, rod, pose, rodTier, time) {
  const colours = ['#9a7a4a', '#7a5230', '#4a3a52'];
  const buttX = rod.gripX - Math.cos(rod.angle) * 34;
  const buttY = rod.gripY - Math.sin(rod.angle) * 34;
  const midX = (buttX + rod.tipX) / 2 + pose.bend * 26;
  const midY = (buttY + rod.tipY) / 2 - pose.bend * 30;
  c.save();
  c.lineCap = 'round';
  c.strokeStyle = colours[rodTier] || colours[0];
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(buttX, buttY);
  c.quadraticCurveTo(midX, midY, rod.tipX, rod.tipY);
  c.stroke();
  c.strokeStyle = rodTier === 2 ? '#ffc94d' : 'rgba(255,235,200,0.5)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(buttX, buttY - 2);
  c.quadraticCurveTo(midX, midY - 2, rod.tipX, rod.tipY - 1);
  c.stroke();
  // line guides
  c.fillStyle = '#d9d9e2';
  for (const t of [0.3, 0.55, 0.78, 0.95]) {
    const x = lerp(lerp(buttX, midX, t), lerp(midX, rod.tipX, t), t);
    const y = lerp(lerp(buttY, midY, t), lerp(midY, rod.tipY, t), t);
    c.beginPath(); c.arc(x, y + 4, 3.2 - t * 1.2, 0, Math.PI * 2); c.fill();
  }
  // reel under the grip, spool spins while retrieving
  const rx = rod.gripX - 8, ry = rod.gripY + 20;
  c.fillStyle = '#3a3a44';
  c.beginPath(); c.arc(rx, ry, 13, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#c9a24d';
  c.beginPath(); c.arc(rx, ry, 8.5, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#5e4a1e';
  c.lineWidth = 2.4;
  const spin = pose.reeling ? time * 22 : 0.7;
  c.beginPath();
  c.moveTo(rx, ry);
  c.lineTo(rx + Math.cos(spin) * 16, ry + Math.sin(spin) * 16);
  c.stroke();
  c.fillStyle = '#2c2c34';
  c.beginPath(); c.arc(rx + Math.cos(spin) * 17, ry + Math.sin(spin) * 17, 4, 0, Math.PI * 2); c.fill();
  c.restore();
}

export function drawLine(c, rod, targetX, targetY, tension, time) {
  const sag = lerp(90, 6, clamp(tension, 0, 1));
  const midX = (rod.tipX + targetX) / 2;
  const midY = (rod.tipY + targetY) / 2 + sag;
  c.save();
  const hot = tension > 0.78;
  c.strokeStyle = hot ? 'rgba(255,120,90,0.95)' : 'rgba(245,248,255,0.82)';
  c.lineWidth = hot ? 2.4 : 1.7;
  if (hot) { // the line sings when it is about to part
    c.shadowColor = 'rgba(255,90,60,0.8)';
    c.shadowBlur = 6;
  }
  c.beginPath();
  c.moveTo(rod.tipX, rod.tipY);
  c.quadraticCurveTo(midX, midY + Math.sin(time * 2.2) * (1 - tension) * 3, targetX, targetY);
  c.stroke();
  c.restore();
}

export function drawBobber(c, x, y, dip, time) {
  c.save();
  c.translate(x, y + dip);
  c.rotate(Math.sin(time * 2.4 + x) * 0.14 + dip * 0.02);
  c.fillStyle = '#f4f0e6';
  c.beginPath(); c.arc(0, 0, 9, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#d64535';
  c.beginPath(); c.arc(0, 0, 9, Math.PI, Math.PI * 2); c.fill();
  c.fillRect(-2, -24, 4, 16);
  c.fillStyle = '#ffd76a';
  c.beginPath(); c.arc(0, -26, 4.5, 0, Math.PI * 2); c.fill();
  c.restore();
}

export function drawRipple(c, x, y, age, strength) {
  const r = 8 + age * 46;
  c.save();
  c.strokeStyle = `rgba(255,244,220,${Math.max(0, 0.55 - age * 0.4) * strength})`;
  c.lineWidth = 2.2;
  c.beginPath(); c.ellipse(x, y, r, r * 0.24, 0, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = `rgba(255,244,220,${Math.max(0, 0.32 - age * 0.26) * strength})`;
  c.beginPath(); c.ellipse(x, y, r * 0.62, r * 0.15, 0, 0, Math.PI * 2); c.stroke();
  c.restore();
}

// ---- fish, drawn true to species -------------------------------------------
// opts: {len, flip, swim (phase), glow, alpha, hooked}
export function drawFish(c, species, x, y, opts) {
  const o = Object.assign({ len: 90, flip: 1, swim: 0, glow: 0, alpha: 1, angle: 0 }, opts || {});
  const L = o.len;
  const depthRatio = { perch: 0.46, slim: 0.30, cat: 0.36, koi: 0.38, eel: 0.16, flat: 0.22, king: 0.5 }[species.shape] || 0.36;
  const D = L * depthRatio;
  const wag = Math.sin(o.swim) * 0.16;

  c.save();
  c.translate(x, y);
  c.rotate(o.angle);
  c.scale(o.flip, 1);
  c.globalAlpha = o.alpha;
  if (o.glow > 0) {
    c.shadowColor = 'rgba(255,201,77,0.9)';
    c.shadowBlur = 26 * o.glow;
  }

  if (species.shape === 'eel') drawEelBody(c, species, L, D, o.swim);
  else drawFishBody(c, species, L, D, wag);

  c.restore();
}

function bodyGradient(c, species, D) {
  const g = c.createLinearGradient(0, -D / 2, 0, D / 2);
  g.addColorStop(0, species.body);
  g.addColorStop(0.55, mix(species.body, species.belly, 0.45));
  g.addColorStop(1, species.belly);
  return g;
}

function drawFishBody(c, species, L, D, wag) {
  const nose = L * 0.5, tailBase = -L * 0.34;
  // tail fin, forked for slim hunters, flowing for koi
  c.fillStyle = species.fin;
  c.globalAlpha *= 0.92;
  c.beginPath();
  c.moveTo(tailBase, 0);
  if (species.shape === 'koi' || species.shape === 'king') {
    c.quadraticCurveTo(-L * 0.62, -D * 0.85 + wag * L * 0.3, -L * 0.58, -D * 0.2 + wag * L * 0.4);
    c.quadraticCurveTo(-L * 0.5, wag * L * 0.4, -L * 0.58, D * 0.35 + wag * L * 0.4);
    c.quadraticCurveTo(-L * 0.6, D * 0.95 + wag * L * 0.3, tailBase, D * 0.18);
  } else {
    c.lineTo(-L * 0.56, -D * 0.62 + wag * L * 0.35);
    c.lineTo(-L * 0.47, wag * L * 0.4);
    c.lineTo(-L * 0.56, D * 0.62 + wag * L * 0.35);
    c.lineTo(tailBase, D * 0.16);
  }
  c.closePath();
  c.fill();
  c.globalAlpha /= 0.92;

  // dorsal fin
  c.fillStyle = species.fin;
  c.beginPath();
  if (species.shape === 'perch' || species.shape === 'king') {
    c.moveTo(-L * 0.22, -D * 0.42);
    for (let i = 0; i <= 5; i++) {
      const fx = -L * 0.22 + (i / 5) * L * 0.42;
      c.lineTo(fx, -D * (0.42 + (i % 2 ? 0.30 : 0.16)));
    }
    c.lineTo(L * 0.2, -D * 0.4);
  } else {
    c.moveTo(-L * 0.2, -D * 0.4);
    c.quadraticCurveTo(0, -D * 0.86, L * 0.16, -D * 0.42);
  }
  c.closePath();
  c.fill();

  // body
  c.fillStyle = bodyGradient(c, species, D);
  c.beginPath();
  c.moveTo(nose, 0);
  c.quadraticCurveTo(L * 0.34, -D * 0.52, L * 0.02, -D * 0.5);
  c.quadraticCurveTo(tailBase, -D * 0.34, tailBase - L * 0.03, 0);
  c.quadraticCurveTo(tailBase, D * 0.36, L * 0.02, D * 0.5);
  c.quadraticCurveTo(L * 0.36, D * 0.46, nose, 0);
  c.fill();

  drawSpeciesMarks(c, species, L, D);

  // pectoral fin, fanning as it swims
  c.fillStyle = species.fin;
  c.globalAlpha *= 0.9;
  c.beginPath();
  c.moveTo(L * 0.2, D * 0.14);
  c.quadraticCurveTo(L * 0.02, D * (0.55 + wag * 0.7), -L * 0.08, D * 0.34);
  c.quadraticCurveTo(L * 0.06, D * 0.2, L * 0.2, D * 0.14);
  c.fill();
  c.globalAlpha /= 0.9;

  // gill curve, eye, mouth
  c.strokeStyle = 'rgba(20,26,34,0.35)';
  c.lineWidth = Math.max(1.4, L * 0.016);
  c.beginPath();
  c.arc(L * 0.27, 0, D * 0.34, -1.15, 1.15);
  c.stroke();
  const eyeX = L * 0.36, eyeY = -D * 0.14;
  c.fillStyle = '#f8f4e8';
  c.beginPath(); c.arc(eyeX, eyeY, Math.max(3, L * 0.045), 0, Math.PI * 2); c.fill();
  c.fillStyle = '#14181f';
  c.beginPath(); c.arc(eyeX + L * 0.012, eyeY, Math.max(1.8, L * 0.026), 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath(); c.arc(eyeX + L * 0.02, eyeY - L * 0.014, Math.max(0.9, L * 0.01), 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(20,26,34,0.55)';
  c.lineWidth = Math.max(1.4, L * 0.015);
  c.beginPath();
  if (species.shape === 'cat' || species.shape === 'king') {
    c.arc(nose - L * 0.045, D * 0.1, L * 0.045, -0.5, 1.5);
  } else if (species.id === 'pike') {
    c.moveTo(nose, D * 0.04);
    c.lineTo(L * 0.3, D * 0.1);
    for (let i = 0; i < 4; i++) { // needle teeth
      const tx = nose - i * L * 0.045;
      c.moveTo(tx, D * 0.05);
      c.lineTo(tx - L * 0.012, D * 0.13);
    }
  } else {
    c.arc(nose - L * 0.02, D * 0.05, L * 0.028, -1.2, 1.2);
  }
  c.stroke();

  if (species.shape === 'cat') drawWhiskers(c, species, L, D);
  if (species.shape === 'king') drawCrownMark(c, species, L, D);
}

function drawSpeciesMarks(c, species, L, D) {
  c.save();
  // clip marks to the body silhouette
  c.beginPath();
  c.moveTo(L * 0.5, 0);
  c.quadraticCurveTo(L * 0.34, -D * 0.52, L * 0.02, -D * 0.5);
  c.quadraticCurveTo(-L * 0.34, -D * 0.34, -L * 0.37, 0);
  c.quadraticCurveTo(-L * 0.34, D * 0.36, L * 0.02, D * 0.5);
  c.quadraticCurveTo(L * 0.36, D * 0.46, L * 0.5, 0);
  c.clip();
  if (species.id === 'perch' || species.id === 'king') {
    c.fillStyle = species.mark;
    c.globalAlpha = 0.5;
    for (let i = 0; i < 5; i++) {
      const x = L * 0.24 - i * L * 0.13;
      c.beginPath();
      c.moveTo(x, -D * 0.55);
      c.lineTo(x + L * 0.05, -D * 0.55);
      c.lineTo(x - L * 0.02, D * 0.55);
      c.lineTo(x - L * 0.07, D * 0.55);
      c.closePath();
      c.fill();
    }
  } else if (species.id === 'koi' || species.id === 'arowana') {
    c.fillStyle = species.mark;
    c.globalAlpha = species.id === 'koi' ? 0.75 : 0.4;
    const blobs = [[0.3, -0.2, 0.13], [0.05, 0.12, 0.16], [-0.2, -0.14, 0.12], [0.16, 0.28, 0.09], [-0.08, -0.3, 0.08]];
    for (const [bx, by, br] of blobs) {
      c.beginPath();
      c.ellipse(L * bx, D * by, L * br, D * br * 1.5, 0.4, 0, Math.PI * 2);
      c.fill();
    }
    if (species.id === 'arowana') { // coin scales
      c.strokeStyle = 'rgba(255,243,201,0.75)';
      c.lineWidth = 1.6;
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 7; i++) {
          c.beginPath();
          c.arc(L * (0.32 - i * 0.1) + (row % 2) * L * 0.05, D * (-0.24 + row * 0.24), L * 0.055, 0.2, Math.PI - 0.2);
          c.stroke();
        }
      }
    }
  } else if (species.id === 'trout') {
    c.fillStyle = species.mark;
    for (let i = 0; i < 26; i++) {
      const x = L * (0.36 - seeded(i + 31) * 0.66);
      const y = D * (seeded(i + 77) - 0.62) * 0.8;
      c.globalAlpha = 0.55;
      c.beginPath(); c.arc(x, y, 1.6 + seeded(i) * 2.6, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 0.5;
    c.fillStyle = '#e58ca0';
    c.fillRect(-L * 0.36, -D * 0.07, L * 0.8, D * 0.14);
  } else if (species.id === 'pike') {
    c.fillStyle = species.mark;
    c.globalAlpha = 0.65;
    for (let i = 0; i < 18; i++) {
      const x = L * (0.3 - (i % 6) * 0.12);
      const y = D * (-0.28 + Math.floor(i / 6) * 0.26);
      c.beginPath();
      c.ellipse(x, y, L * 0.035, D * 0.07, 0.5, 0, Math.PI * 2);
      c.fill();
    }
  } else if (species.id === 'sturgeon') {
    c.fillStyle = species.mark;
    for (let i = 0; i < 7; i++) { // bony scutes along the flank
      const x = L * (0.3 - i * 0.1);
      c.beginPath();
      c.moveTo(x, -D * 0.16);
      c.lineTo(x + L * 0.035, 0);
      c.lineTo(x, D * 0.16);
      c.lineTo(x - L * 0.035, 0);
      c.closePath();
      c.fill();
    }
  } else if (species.id === 'minnow') {
    c.strokeStyle = species.mark;
    c.globalAlpha = 0.7;
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(L * 0.44, 0);
    c.quadraticCurveTo(0, D * 0.06, -L * 0.36, 0);
    c.stroke();
  } else if (species.id === 'bream') {
    c.strokeStyle = species.mark;
    c.globalAlpha = 0.4;
    c.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.arc(L * (0.26 - i * 0.1), 0, D * 0.4, -1.1, 1.1);
      c.stroke();
    }
  }
  c.restore();
}

function drawWhiskers(c, species, L, D) {
  c.save();
  c.strokeStyle = '#e8ecff';
  c.lineWidth = Math.max(1.6, L * 0.018);
  c.lineCap = 'round';
  for (const [dy, bend] of [[-0.05, -0.5], [0.08, 0.1], [0.2, 0.65]]) {
    c.beginPath();
    c.moveTo(L * 0.46, D * dy);
    c.quadraticCurveTo(L * 0.66, D * (dy + bend * 0.4), L * 0.78, D * (dy + bend));
    c.stroke();
    c.beginPath();
    c.moveTo(L * 0.44, D * (dy + 0.16));
    c.quadraticCurveTo(L * 0.6, D * (dy + 0.55), L * 0.68, D * (dy + 0.95));
    c.stroke();
  }
  c.restore();
}

function drawCrownMark(c, species, L, D) {
  c.save();
  c.fillStyle = '#ffc94d';
  c.shadowColor = 'rgba(255,201,77,0.9)';
  c.shadowBlur = 12;
  const cx = L * 0.3, cy = -D * 0.52, s = L * 0.09;
  c.beginPath();
  c.moveTo(cx - s, cy);
  c.lineTo(cx - s, cy - s * 0.9);
  c.lineTo(cx - s * 0.4, cy - s * 0.35);
  c.lineTo(cx, cy - s * 1.15);
  c.lineTo(cx + s * 0.4, cy - s * 0.35);
  c.lineTo(cx + s, cy - s * 0.9);
  c.lineTo(cx + s, cy);
  c.closePath();
  c.fill();
  c.restore();
}

function drawEelBody(c, species, L, D, swim) {
  c.save();
  c.lineCap = 'round';
  // ribbon body as a tapering wave
  for (let pass = 0; pass < 2; pass++) {
    c.strokeStyle = pass ? bodyGradient(c, species, D * 2) : species.fin;
    c.lineWidth = pass ? D : D * 1.7;
    c.beginPath();
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const x = L * 0.5 - t * L;
      const y = Math.sin(swim + t * 5.2) * D * 1.5 * t;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
  }
  // lantern dots along the spine
  c.fillStyle = species.mark;
  c.shadowColor = 'rgba(255,215,106,0.95)';
  c.shadowBlur = 10;
  for (let i = 0; i < 9; i++) {
    const t = 0.12 + i * 0.1;
    const x = L * 0.5 - t * L;
    const y = Math.sin(swim + t * 5.2) * D * 1.5 * t - D * 0.42;
    c.beginPath(); c.arc(x, y, Math.max(2, L * 0.022), 0, Math.PI * 2); c.fill();
  }
  c.shadowBlur = 0;
  c.fillStyle = '#10141c';
  c.beginPath(); c.arc(L * 0.42, -D * 0.16, Math.max(2.2, L * 0.03), 0, Math.PI * 2); c.fill();
  c.restore();
}

export function drawFireflies(c, time, night) {
  if (night < 0.25) return;
  c.save();
  for (let i = 0; i < 26; i++) {
    const x = 330 + seeded(i + 1200) * 900 + Math.sin(time * 0.6 + i * 2.4) * 26;
    const y = WATER_Y - 26 - seeded(i + 1201) * 130 + Math.cos(time * 0.8 + i * 1.7) * 15;
    const pulse = Math.max(0, Math.sin(time * 1.6 + i * 2.9));
    c.globalAlpha = night * pulse * 0.9;
    c.fillStyle = '#ffe98a';
    c.shadowColor = 'rgba(255,233,138,0.95)';
    c.shadowBlur = 12;
    c.beginPath(); c.arc(x, y, 2.4, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

export function drawRain(c, time, amount) {
  if (amount <= 0) return;
  c.save();
  c.strokeStyle = 'rgba(200,222,245,0.5)';
  c.lineWidth = 1.6;
  c.beginPath();
  const drops = Math.floor(150 * amount);
  for (let i = 0; i < drops; i++) {
    const x = (seeded(i + 1500) * 1400 + time * 130) % 1340 - 30;
    const y = (seeded(i + 1501) * 760 + time * 560) % 760 - 20;
    c.moveTo(x, y);
    c.lineTo(x - 5, y + 17);
  }
  c.stroke();
  // rain rings on the surface
  c.strokeStyle = 'rgba(230,244,255,0.4)';
  for (let i = 0; i < 18; i++) {
    const x = 360 + seeded(i + 1600) * 880;
    const phase = (time * 0.9 + seeded(i + 1601)) % 1;
    c.globalAlpha = (1 - phase) * 0.55;
    c.beginPath();
    c.ellipse(x, WATER_Y + 12 + seeded(i + 1602) * 60, 4 + phase * 17, 1.4 + phase * 4.5, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
}
