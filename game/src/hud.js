// Emberwater interface: HUD chips, title, catch card, journal, shop and help.
// Panels are parchment-and-ink cards kept to the edges so the water stays the star.

import { W, H, roundRect, drawFish } from './scene.js';
import { SPECIES, SPOTS, BAITS, GEAR, RARITY } from './species.js';

export const INK = '#2c2118';
export const PARCHMENT = 'rgba(247,234,206,0.96)';
export const PARCHMENT_DARK = 'rgba(38,30,24,0.88)';

export function panel(c, x, y, w, h, dark) {
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.45)';
  c.shadowBlur = 18;
  c.shadowOffsetY = 5;
  c.fillStyle = dark ? PARCHMENT_DARK : PARCHMENT;
  roundRect(c, x, y, w, h, 14);
  c.fill();
  c.shadowBlur = 0;
  c.shadowOffsetY = 0;
  c.strokeStyle = dark ? 'rgba(255,201,120,0.45)' : 'rgba(122,84,40,0.55)';
  c.lineWidth = 2;
  roundRect(c, x + 1, y + 1, w - 2, h - 2, 13);
  c.stroke();
  c.strokeStyle = dark ? 'rgba(255,201,120,0.18)' : 'rgba(122,84,40,0.25)';
  roundRect(c, x + 7, y + 7, w - 14, h - 14, 10);
  c.stroke();
  c.restore();
}

export function text(c, str, x, y, size, colour, align, weight, font) {
  c.save();
  c.font = `${weight || 600} ${size}px ${font || "Georgia, 'Times New Roman', serif"}`;
  c.fillStyle = colour || INK;
  c.textAlign = align || 'left';
  c.textBaseline = 'middle';
  c.fillText(str, x, y);
  c.restore();
}

export function chip(c, x, y, label, value, accent) {
  c.save();
  c.font = "700 17px Georgia, serif";
  const w = c.measureText(`${label} ${value}`).width + 34;
  c.fillStyle = 'rgba(24,20,32,0.72)';
  roundRect(c, x, y, w, 36, 18);
  c.fill();
  c.strokeStyle = 'rgba(255,214,150,0.4)';
  c.lineWidth = 1.5;
  roundRect(c, x, y, w, 36, 18);
  c.stroke();
  c.fillStyle = accent || '#ffd98a';
  c.beginPath(); c.arc(x + 17, y + 18, 5, 0, Math.PI * 2); c.fill();
  c.textBaseline = 'middle';
  c.fillStyle = '#d8c9a8';
  c.textAlign = 'left';
  c.fillText(label, x + 28, y + 19);
  const lw = c.measureText(`${label} `).width;
  c.fillStyle = '#fff6e0';
  c.fillText(value, x + 28 + lw, y + 19);
  c.restore();
  return w;
}

export function drawHud(c, s) {
  // top-left: the day at a glance
  let x = 18;
  x += chip(c, x, 16, 'Day', `${s.day} · ${s.clockLabel}`, '#ffd98a') + 10;
  x += chip(c, x, 16, 'Coins', `${s.coins}`, '#ffc94d') + 10;
  x += chip(c, x, 16, 'Caught', `${s.caughtToday} today · ${s.caughtTotal} all`, '#8fd6a0') + 10;
  chip(c, x, 16, 'Haul', `${s.haulKg.toFixed(1)} kg · ${s.haulCoins}c`, '#6fc3ff');

  // top-right: spot tabs + weather
  const spotW = 118;
  SPOTS.forEach((spot, i) => {
    const sx = W - 18 - (SPOTS.length - i) * (spotW + 8);
    const active = s.spotId === spot.id;
    c.save();
    c.fillStyle = active ? 'rgba(255,176,92,0.92)' : 'rgba(24,20,32,0.72)';
    roundRect(c, sx, 16, spotW, 36, 18);
    c.fill();
    c.strokeStyle = active ? '#ffe3ae' : 'rgba(255,214,150,0.4)';
    c.lineWidth = 1.5;
    roundRect(c, sx, 16, spotW, 36, 18);
    c.stroke();
    text(c, `${spot.key} ${spot.name}`, sx + spotW / 2, 35, 14.5, active ? '#3a2410' : '#f3e2c2', 'center', 700);
    c.restore();
  });
  text(c, s.weatherLabel, W - 24, 70, 15, 'rgba(255,246,224,0.92)', 'right', 600);
  text(c, `${s.gearLabel} · ${s.baitLabel}`, W - 24, 92, 14, 'rgba(255,246,224,0.75)', 'right', 500);

  // quest ribbon, bottom-left above the bank (hidden under overlays)
  const q = s.overlay ? null : s.quest;
  if (q) {
    panel(c, 18, H - 92, 342, 74, true);
    text(c, q.done ? 'QUEST COMPLETE' : 'TODAY’S QUEST', 36, H - 72, 12.5, '#ffc94d', 'left', 800);
    text(c, q.text, 36, H - 49, 17, '#fff6e0', 'left', 700);
    text(c, q.done ? `+${q.reward} coins banked` : `${q.progress} · reward ${q.reward}c`, 36, H - 28, 14, '#d8c9a8', 'left', 500);
  }

  // controls hint, bottom-right
  if (!s.overlay) text(c, 'SPACE cast / strike / reel · J journal · B shop · H help · P pause · M mute',
    W - 24, H - 26, 14.5, 'rgba(255,246,224,0.88)', 'right', 600);
}

export function drawPrompt(c, s, time) {
  if (!s.prompt) return;
  const pulse = 1 + Math.sin(time * 5) * 0.02;
  c.save();
  c.translate(W / 2, 128);
  c.scale(pulse, pulse);
  c.font = "800 30px Georgia, serif";
  const w = c.measureText(s.prompt).width + 56;
  c.fillStyle = s.promptHot ? 'rgba(166,44,30,0.92)' : 'rgba(24,20,32,0.78)';
  roundRect(c, -w / 2, -27, w, 54, 27);
  c.fill();
  c.strokeStyle = s.promptHot ? '#ffd76a' : 'rgba(255,214,150,0.55)';
  c.lineWidth = 2;
  roundRect(c, -w / 2, -27, w, 54, 27);
  c.stroke();
  text(c, s.prompt, 0, 2, 29, '#fff6e0', 'center', 800);
  c.restore();
  if (s.promptSub) text(c, s.promptSub, W / 2, 172, 17, 'rgba(255,246,224,0.95)', 'center', 600);
}

export function drawPowerMeter(c, power, sweet) {
  const x = W / 2 - 190, y = H - 118, w = 380, h = 26;
  panel(c, x - 16, y - 34, w + 32, 84, true);
  text(c, 'CAST POWER — release in the gold to land soft', W / 2, y - 16, 14, '#ffd98a', 'center', 800);
  c.save();
  c.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(c, x, y, w, h, 13); c.fill();
  const grad = c.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#6fc3ff');
  grad.addColorStop(0.55, '#8fd6a0');
  grad.addColorStop(0.82, '#ffc94d');
  grad.addColorStop(1, '#e0573a');
  c.fillStyle = grad;
  roundRect(c, x, y, Math.max(10, w * power), h, 13); c.fill();
  // sweet-spot window
  c.strokeStyle = '#fff6e0';
  c.lineWidth = 3;
  roundRect(c, x + w * sweet[0], y - 4, w * (sweet[1] - sweet[0]), h + 8, 8);
  c.stroke();
  c.restore();
}

export function drawTensionMeter(c, s) {
  const x = W / 2 - 230, y = 196, w = 460, h = 24;
  panel(c, x - 18, y - 40, w + 36, 104, true);
  const label = s.surging ? 'IT SURGES — LET GO!' : s.reeling ? 'REELING…' : 'HOLD SPACE TO REEL';
  text(c, label, W / 2, y - 20, 18, s.surging ? '#ff9a7a' : '#ffd98a', 'center', 800);
  c.save();
  c.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(c, x, y, w, h, 12); c.fill();
  const grad = c.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57c9a8');
  grad.addColorStop(0.55, '#ffc94d');
  grad.addColorStop(0.82, '#f08a4e');
  grad.addColorStop(1, '#e03a2a');
  c.fillStyle = grad;
  roundRect(c, x, y, Math.max(10, w * Math.min(1, s.tension)), h, 12); c.fill();
  c.strokeStyle = 'rgba(255,246,224,0.85)';
  c.lineWidth = 2;
  for (const t of [0.55, 0.82]) {
    c.beginPath();
    c.moveTo(x + w * t, y - 3);
    c.lineTo(x + w * t, y + h + 3);
    c.stroke();
  }
  c.restore();
  text(c, `LINE TENSION ${Math.round(s.tension * 100)}%`, x, y + h + 20, 13, '#d8c9a8', 'left', 700);
  // distance-to-dock bar
  const dx = x + 190, dw = w - 190;
  c.save();
  c.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(c, dx, y + h + 10, dw, 12, 6); c.fill();
  c.fillStyle = '#6fc3ff';
  roundRect(c, dx, y + h + 10, Math.max(8, dw * s.reelProgress), 12, 6); c.fill();
  c.restore();
  text(c, `${Math.max(0, s.distanceM).toFixed(1)} m to the dock`, x + w, y + h + 20, 13, '#bfe0f2', 'right', 700);
}

export function drawTitle(c, s, time) {
  c.save();
  const veil = c.createLinearGradient(0, 0, 0, H);
  veil.addColorStop(0, 'rgba(16,12,30,0.42)');
  veil.addColorStop(0.55, 'rgba(16,12,30,0.10)');
  veil.addColorStop(1, 'rgba(16,12,30,0.35)');
  c.fillStyle = veil;
  c.fillRect(0, 0, W, H);
  c.textAlign = 'center';
  c.shadowColor = 'rgba(0,0,0,0.6)';
  c.shadowBlur = 16;
  text(c, 'E M B E R W A T E R', W / 2, 118, 74, '#ffe9bd', 'center', 800);
  c.shadowBlur = 8;
  text(c, 'a dusk fishing tale — cast, read the bite, mind the line', W / 2, 166, 22, '#f3e2c2', 'center', 500);
  c.restore();

  panel(c, W / 2 - 330, 206, 660, 252, false);
  const lines = [
    ['Aim', 'Mouse or A / D moves your cast mark along the water'],
    ['Cast', 'Hold SPACE to charge, release in the gold to land soft'],
    ['Bite', 'Nibbles tease — strike with SPACE when the bobber plunges'],
    ['Reel', 'Hold to reel, let go when it surges or the line will part'],
    ['Grow', 'Sell the haul, buy gear, fill the journal, chase the King'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 244 + i * 40;
    text(c, head, W / 2 - 292, y, 19, '#a03d2e', 'left', 800);
    text(c, body, W / 2 - 196, y, 18.5, INK, 'left', 500);
  });
  const pulse = 0.75 + Math.sin(time * 3.2) * 0.25;
  c.save();
  c.globalAlpha = pulse;
  text(c, 'Press SPACE or click to start fishing', W / 2, 512, 27, '#fff6e0', 'center', 800);
  c.restore();
  text(c, 'Spots 1 · 2 · 3    Journal J    Shop B    Help H    Pause P    Mute M',
    W / 2, 552, 17, 'rgba(255,246,224,0.9)', 'center', 600);
}

export function drawCatchCard(c, s, time) {
  const f = s.lastCatch;
  if (!f) return;
  const rarity = RARITY[f.species.rarity];
  const x = W - 452, y = 118, w = 424, h = 300;
  panel(c, x, y, w, h, false);
  text(c, f.isNew ? 'NEW SPECIES!' : 'LANDED!', x + 28, y + 36, 15, '#a03d2e', 'left', 800);
  text(c, '★'.repeat(rarity.stars) + '☆'.repeat(5 - rarity.stars), x + w - 28, y + 36, 19, '#c98a1e', 'right', 800);
  text(c, f.species.name, x + 28, y + 72, 31, INK, 'left', 800);
  text(c, `${rarity.name} · ${f.kg.toFixed(2)} kg · ${f.cm} cm`, x + 28, y + 104, 19, '#6e5236', 'left', 700);
  // the fish itself, still dripping
  c.save();
  c.fillStyle = 'rgba(80,150,175,0.16)';
  roundRect(c, x + 24, y + 122, w - 48, 104, 12);
  c.fill();
  c.restore();
  drawFish(c, f.species, x + w / 2, y + 174 + Math.sin(time * 6) * 3, {
    len: Math.min(300, 150 + f.kg * 22), swim: time * 9, glow: f.species.rarity >= 3 ? 0.8 : 0,
  });
  text(c, `“${f.species.note}”`, x + w / 2, y + 248, 16.5, '#6e5236', 'center', 500);
  text(c, `Worth ${f.coins} coins · catch #${s.caughtTotal} · journal ${s.journalCount}/${SPECIES.length}`,
    x + w / 2, y + 276, 17, INK, 'center', 800);
}

export function shopRows(s) {
  const rows = [];
  GEAR.forEach((gear) => {
    const tier = s.gear[gear.id];
    const maxed = tier >= gear.tiers.length - 1;
    rows.push({
      kind: 'gear', id: gear.id, name: `${gear.name}: ${gear.tiers[tier]}`,
      detail: maxed ? 'Best there is.' : `Next: ${gear.tiers[tier + 1]} — ${gear.blurb}`,
      cost: maxed ? null : gear.costs[tier + 1], owned: maxed,
    });
  });
  BAITS.forEach((bait, i) => {
    const owned = s.baitsOwned.includes(bait.id);
    const active = s.baitId === bait.id;
    rows.push({
      kind: 'bait', id: bait.id, name: `Bait: ${bait.name}`,
      detail: active ? 'On your hook now.' : owned ? 'Owned — click to tie it on.' : bait.blurb,
      cost: owned ? null : bait.cost, owned: active, index: i,
    });
  });
  return rows;
}

export const SHOP_X = 690;
export const SHOP_Y = 104;
export const SHOP_W = 552;
export const SHOP_ROW_H = 64;

export function drawJournalShop(c, s, time) {
  c.save();
  c.fillStyle = 'rgba(12,10,24,0.45)';
  c.fillRect(0, 0, W, H);
  c.restore();

  // journal, left
  panel(c, 36, 84, 620, 552, false);
  text(c, 'FIELD JOURNAL', 64, 122, 26, INK, 'left', 800);
  text(c, `${s.journalCount} of ${SPECIES.length} species · haul ${s.haulKg.toFixed(1)} kg · ${s.haulCoins} coins today`,
    64, 152, 16, '#6e5236', 'left', 600);
  SPECIES.forEach((sp, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 60 + col * 304, y = 186 + row * 74;
    const entry = s.journal[sp.id];
    c.save();
    c.fillStyle = entry ? 'rgba(80,150,175,0.14)' : 'rgba(60,50,40,0.08)';
    roundRect(c, x, y, 292, 66, 10);
    c.fill();
    c.restore();
    if (entry) {
      drawFish(c, sp, x + 56, y + 34, { len: sp.shape === 'cat' ? 74 : 86, swim: time * 5 + i });
      text(c, sp.name, x + 124, y + 22, sp.name.length > 16 ? 14 : 16.5, INK, 'left', 800);
      text(c, `×${entry.count} · best ${entry.bestKg.toFixed(2)} kg`, x + 128, y + 46, 14.5, '#6e5236', 'left', 600);
      text(c, '★'.repeat(RARITY[sp.rarity].stars), x + 278, y + 20, 13, '#c98a1e', 'right', 800);
    } else {
      text(c, '? ? ?', x + 62, y + 34, 24, 'rgba(90,70,50,0.5)', 'center', 800);
      text(c, 'Undiscovered', x + 128, y + 24, 16, 'rgba(90,70,50,0.65)', 'left', 700);
      text(c, `${SPOTS.filter((p) => sp.spots.includes(p.id)).map((p) => p.name.replace('Lantern ', '').replace(' Shallows', '').replace(' Channel', '')).join(' · ')}`,
        x + 128, y + 47, 13, 'rgba(90,70,50,0.6)', 'left', 500);
    }
  });

  // shop, right
  panel(c, SHOP_X, SHOP_Y - 20, SHOP_W, 552, false);
  text(c, 'TACKLE SHOP', SHOP_X + 28, SHOP_Y + 18, 26, INK, 'left', 800);
  text(c, `${s.coins} coins`, SHOP_X + SHOP_W - 28, SHOP_Y + 18, 21, '#a03d2e', 'right', 800);
  text(c, 'Gear changes the cast, the fight and what bites.', SHOP_X + 28, SHOP_Y + 48, 15.5, '#6e5236', 'left', 500);
  shopRows(s).forEach((row, i) => {
    const y = SHOP_Y + 72 + i * SHOP_ROW_H;
    const afford = row.cost === null || s.coins >= row.cost;
    c.save();
    c.fillStyle = row.owned ? 'rgba(120,180,110,0.20)' : afford ? 'rgba(255,252,240,0.75)' : 'rgba(60,50,40,0.08)';
    roundRect(c, SHOP_X + 20, y, SHOP_W - 40, SHOP_ROW_H - 10, 10);
    c.fill();
    c.strokeStyle = 'rgba(122,84,40,0.35)';
    roundRect(c, SHOP_X + 20, y, SHOP_W - 40, SHOP_ROW_H - 10, 10);
    c.stroke();
    c.restore();
    text(c, row.name, SHOP_X + 38, y + 20, 18, INK, 'left', 800);
    text(c, row.detail, SHOP_X + 38, y + 42, 14.5, '#6e5236', 'left', 500);
    const label = row.owned ? 'OWNED' : row.cost === null ? 'TIE ON' : `${row.cost}c`;
    text(c, label, SHOP_X + SHOP_W - 38, y + 27, 18, afford ? '#a03d2e' : 'rgba(90,70,50,0.55)', 'right', 800);
  });
  text(c, 'Click a row to buy or equip · J / B / Esc to close', W / 2, H - 44, 17, '#fff6e0', 'center', 700);
}

export function drawHelp(c) {
  c.save();
  c.fillStyle = 'rgba(12,10,24,0.5)';
  c.fillRect(0, 0, W, H);
  c.restore();
  panel(c, W / 2 - 380, 96, 760, 528, false);
  text(c, 'HOW TO FISH EMBERWATER', W / 2, 140, 28, INK, 'center', 800);
  const rows = [
    ['Aim & cast', 'Mouse or A/D sets the mark. Hold SPACE, release in the gold window: a soft landing spooks nothing, a splash scares the shallows.'],
    ['Read the bite', 'Fish circle the bait. Small dips are nibbles — wait. When the bobber plunges and STRIKE! flashes, hit SPACE inside the ring.'],
    ['The fight', 'Hold SPACE to reel. Tension climbs; when the fish surges (line sings red) let go, or it parts. Slack too long and it shakes free.'],
    ['Spots & hours', 'Keys 1/2/3 move between dock, reed shallows and the deep channel. Dawn trout, dusk arowana, night catfish — the clock matters.'],
    ['Gear & bait', 'Coins buy rods (cast + line strength), reels (speed) and lanterns (night luck). Shrimp and glow lures pull rarer mouths.'],
    ['The King', 'Something crowned cruises the deep channel after dark. Bring the best line you can afford.'],
  ];
  rows.forEach(([head, body], i) => {
    const y = 196 + i * 68;
    text(c, head, W / 2 - 340, y, 19, '#a03d2e', 'left', 800);
    wrapText(c, body, W / 2 - 168, y - 8, 512, 17, 23);
  });
  text(c, 'H or Esc to close', W / 2, 596, 17, '#6e5236', 'center', 700);
}

function wrapText(c, str, x, y, maxW, size, lineH) {
  c.save();
  c.font = `500 ${size}px Georgia, serif`;
  c.fillStyle = INK;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (c.measureText(trial).width > maxW && line) {
      c.fillText(line, x, yy);
      yy += lineH;
      line = word;
    } else line = trial;
  }
  if (line) c.fillText(line, x, yy);
  c.restore();
}

export function drawPaused(c) {
  c.save();
  c.fillStyle = 'rgba(12,10,24,0.55)';
  c.fillRect(0, 0, W, H);
  c.restore();
  panel(c, W / 2 - 240, H / 2 - 110, 480, 220, false);
  text(c, 'PAUSED', W / 2, H / 2 - 52, 40, INK, 'center', 800);
  text(c, 'The lake waits. P to resume · R to restart the day', W / 2, H / 2 + 4, 18, '#6e5236', 'center', 600);
  text(c, 'J journal · B shop · H help', W / 2, H / 2 + 42, 17, '#6e5236', 'center', 600);
}

export function drawToast(c, toast) {
  if (!toast) return;
  c.save();
  c.globalAlpha = Math.min(1, toast.ttl);
  c.font = "700 19px Georgia, serif";
  const w = c.measureText(toast.text).width + 52;
  c.fillStyle = 'rgba(24,20,32,0.88)';
  roundRect(c, W / 2 - w / 2, H - 176, w, 48, 24);
  c.fill();
  c.strokeStyle = 'rgba(255,201,120,0.6)';
  c.lineWidth = 2;
  roundRect(c, W / 2 - w / 2, H - 176, w, 48, 24);
  c.stroke();
  text(c, toast.text, W / 2, H - 151, 19, '#fff6e0', 'center', 700);
  c.restore();
}
