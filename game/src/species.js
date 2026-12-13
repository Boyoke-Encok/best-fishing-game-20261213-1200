// Emberwater field guide: every species, spot, bait and piece of gear in the game.
// Fish carry their own colours and body plan so the painter can draw them true to kind.

export const RARITY = [
  { name: 'Common', stars: 1, colour: '#b9c4c9' },
  { name: 'Uncommon', stars: 2, colour: '#8fd6a0' },
  { name: 'Rare', stars: 3, colour: '#6fc3ff' },
  { name: 'Epic', stars: 4, colour: '#c99aff' },
  { name: 'Legendary', stars: 5, colour: '#ffc94d' },
];

// shape: 'perch' deep-bodied, 'slim' torpedo, 'cat' whiskered, 'koi' flowing fins,
// 'eel' ribbon, 'flat' ray-like bottom dweller, 'king' huge deep carp.
export const SPECIES = [
  { id: 'minnow', name: 'Glassfin Minnow', rarity: 0, shape: 'slim', body: '#cfe3e8', belly: '#f4fbfc', fin: '#9fc6d4', mark: '#7fa8ba', minKg: 0.04, maxKg: 0.22, price: 4, fight: 0.25, spots: ['dock', 'reeds', 'deep'], hours: [5, 22], note: 'So clear you can watch its heart beat.' },
  { id: 'perch', name: 'Ember Perch', rarity: 0, shape: 'perch', body: '#e07b39', belly: '#ffd9a0', fin: '#b84e22', mark: '#8a3a1c', minKg: 0.3, maxKg: 1.6, price: 11, fight: 0.45, spots: ['dock', 'reeds'], hours: [6, 20], note: 'Striped like banked coals at dusk.' },
  { id: 'bream', name: 'Honey Bream', rarity: 0, shape: 'perch', body: '#d9a94e', belly: '#f7e3ae', fin: '#b57f2e', mark: '#9c6c24', minKg: 0.5, maxKg: 2.4, price: 13, fight: 0.4, spots: ['dock', 'deep'], hours: [5, 21], note: 'Slow, sweet, and stubborn sideways.' },
  { id: 'trout', name: 'Prism Trout', rarity: 1, shape: 'slim', body: '#7fb7c9', belly: '#f2d7c9', fin: '#e58ca0', mark: '#3f6d84', minKg: 0.4, maxKg: 2.1, price: 22, fight: 0.7, spots: ['reeds', 'dock'], hours: [5, 11], note: 'Dawn light breaks across its flank.' },
  { id: 'koi', name: 'Copper Koi', rarity: 1, shape: 'koi', body: '#f2e6d4', belly: '#fffaf0', fin: '#e8955a', mark: '#c85a2e', minKg: 0.8, maxKg: 3.6, price: 30, fight: 0.55, spots: ['reeds'], hours: [7, 19], note: 'A garden escapee, fat on reed seeds.' },
  { id: 'pike', name: 'Storm Pike', rarity: 2, shape: 'slim', body: '#4e7a5e', belly: '#d8e6c8', fin: '#33523f', mark: '#e8f0d0', minKg: 1.2, maxKg: 6.5, price: 46, fight: 1.05, spots: ['deep', 'reeds'], hours: [6, 21], note: 'Teeth like a broken comb. Mind fingers.' },
  { id: 'catfish', name: 'Moonwhisker Catfish', rarity: 2, shape: 'cat', body: '#5a5f8a', belly: '#c9cbe0', fin: '#3d4066', mark: '#2e3050', minKg: 1.5, maxKg: 9.0, price: 52, fight: 1.15, spots: ['deep', 'dock'], hours: [18, 5], note: 'It tastes the dark with silver whiskers.' },
  { id: 'eel', name: 'Lantern Eel', rarity: 3, shape: 'eel', body: '#2e6f6a', belly: '#bfe8d8', fin: '#57c9a8', mark: '#ffd76a', minKg: 0.6, maxKg: 2.8, price: 85, fight: 0.95, spots: ['deep', 'reeds'], hours: [19, 4], note: 'A row of lamps lit along its spine.' },
  { id: 'sturgeon', name: 'Velvet Sturgeon', rarity: 3, shape: 'slim', body: '#6b5a72', belly: '#d9cdd9', fin: '#4a3d52', mark: '#e8d9b0', minKg: 3.0, maxKg: 14.0, price: 120, fight: 1.45, spots: ['deep'], hours: [5, 23], note: 'Older than the dock, and knows it.' },
  { id: 'arowana', name: 'Sunscale Arowana', rarity: 4, shape: 'koi', body: '#e8a83c', belly: '#ffe9b0', fin: '#c97a1e', mark: '#fff3c9', minKg: 1.0, maxKg: 4.2, price: 220, fight: 1.3, spots: ['reeds', 'dock'], hours: [16, 20], note: 'It jumps for dragonflies at last light.' },
  { id: 'king', name: 'Old King of Emberwater', rarity: 4, shape: 'king', body: '#8a4a3a', belly: '#e8c39a', fin: '#5e2f24', mark: '#ffc94d', minKg: 8.0, maxKg: 21.0, price: 400, fight: 1.8, spots: ['deep'], hours: [17, 6], note: 'One crowned carp. Every angler lies about it.' },
];

export const SPOTS = [
  { id: 'dock', name: 'Lantern Dock', key: '1', blurb: 'Balanced water off the old planks.', depth: 0.55, tint: '#2e6f8e' },
  { id: 'reeds', name: 'Reed Shallows', key: '2', blurb: 'Warm shallows: koi, trout, bright things.', depth: 0.35, tint: '#3a8a7a' },
  { id: 'deep', name: 'Deep Channel', key: '3', blurb: 'Cold dark water. Big mouths live here.', depth: 0.85, tint: '#274a72' },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', cost: 0, luck: 0, blurb: 'Honest. Everything eats a worm.' },
  { id: 'shrimp', name: 'River Shrimp', cost: 35, luck: 0.35, blurb: 'Rarer fish come sniffing.' },
  { id: 'glow', name: 'Glow Lure', cost: 90, luck: 0.8, blurb: 'A false moon. Night hunters strike it.' },
];

export const GEAR = [
  { id: 'rod', name: 'Rod', tiers: ['Bamboo Rod', 'Cedar Rod', 'Emberglass Rod'], costs: [0, 60, 160], blurb: 'Longer casts, stronger line.' },
  { id: 'reel', name: 'Reel', tiers: ['Tin Reel', 'Brass Reel', 'Songbird Reel'], costs: [0, 55, 140], blurb: 'Faster retrieve, gentler tension.' },
  { id: 'lantern', name: 'Lantern', tiers: ['Candle Jar', 'Oil Lantern', 'Firefly Lantern'], costs: [0, 45, 120], blurb: 'Draws night fish to your light.' },
];

export const QUESTS = [
  { id: 'q-perch', text: 'Land 3 Ember Perch', kind: 'species', target: 'perch', need: 3, reward: 40 },
  { id: 'q-heavy', text: 'Land a fish over 3 kg', kind: 'weight', need: 3, reward: 55 },
  { id: 'q-rare', text: 'Land a Rare fish or better', kind: 'rarity', need: 2, reward: 70 },
  { id: 'q-five', text: 'Land 5 fish today', kind: 'count', need: 5, reward: 45 },
  { id: 'q-night', text: 'Land a fish after dark', kind: 'night', need: 1, reward: 60 },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

export function hourActive(species, hour) {
  const [from, to] = species.hours;
  if (from <= to) return hour >= from && hour <= to;
  return hour >= from || hour <= to;
}

// Weighted pick: spot and hour gate the pool, bait luck and lantern lift the rare end.
export function rollSpecies(spotId, hour, luck, rng) {
  const pool = SPECIES.filter((s) => s.spots.includes(spotId) && hourActive(s, hour));
  const usable = pool.length ? pool : SPECIES.filter((s) => s.spots.includes(spotId));
  let total = 0;
  const weights = usable.map((s) => {
    const base = [100, 42, 16, 5.5, 1.6][s.rarity];
    const w = base * Math.pow(1 + luck, s.rarity);
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < usable.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return usable[i];
  }
  return usable[usable.length - 1];
}

export function rollWeight(species, rng) {
  const t = Math.pow(rng(), 1.6); // most fish modest, a few are the story
  const kg = species.minKg + (species.maxKg - species.minKg) * t;
  return Math.round(kg * 100) / 100;
}

export function lengthCm(species, kg) {
  const base = 14 + Math.cbrt(kg) * 26;
  const shapeBoost = species.shape === 'eel' ? 1.7 : species.shape === 'slim' ? 1.15 : 1;
  return Math.round(base * shapeBoost);
}

export function coinValue(species, kg) {
  const sizeBonus = 1 + (kg - species.minKg) / Math.max(0.1, species.maxKg - species.minKg) * 1.6;
  return Math.max(2, Math.round(species.price * sizeBonus));
}
