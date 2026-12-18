// The 36 couriers. Cards are pure data: cost, power and a list of ops that
// the single interpreter in duel.js resolves. Card text always matches ops.
// Families read by colour AND window shape AND stamp icon, never colour alone.
export const FAMILIES = {
  ember: { name: 'Ember', color: '#e4572e', deep: '#7c2410', pale: '#ffd9a8', shape: 'triangle', stamp: 'flame', motto: 'Burn bright, stand alone.' },
  rain: { name: 'Rain', color: '#1f8a9e', deep: '#0d3d4a', pale: '#bfeaf2', shape: 'arch', stamp: 'drop', motto: 'Never where you left them.' },
  brass: { name: 'Brass', color: '#c9922e', deep: '#5e3f0e', pale: '#f7e3ae', shape: 'hexagon', stamp: 'gear', motto: 'Every cog turns another.' },
  bloom: { name: 'Bloom', color: '#4d9e57', deep: '#1d4a28', pale: '#d3f0c2', shape: 'circle', stamp: 'leaf', motto: 'Small seeds, midnight gardens.' },
};
export const RARITIES = {
  common: { name: 'Common', trim: '#8a7a5c', gem: '#b8a888' },
  rare: { name: 'Rare', trim: '#3e6fb0', gem: '#7fc4ff' },
  legendary: { name: 'Legendary', trim: '#b03e8c', gem: '#ff9fe0' },
};
// op kinds: alone, crowded, famHere, adjFam, sendHome, moveEnemy, copyPower,
// discount, draw, lantern, grow, doubleSmall, shield, swift, anchored,
// transferBonus, hop, buffFamHere, buffFamAll, protect
const C = (id, name, family, rarity, cost, power, text, ops, art) =>
  ({ id, name, family, rarity, cost, power, text, ops, art });
export const CARDS = [
  // ---- Ember: burst, alone, crowded ----
  C('pip', 'Pip Spark-Runner', 'ember', 'common', 1, 2, 'Alone here: +2 power.', [['alone', 2]], 0),
  C('cinder', 'Cinder Porter', 'ember', 'common', 1, 2, 'Crowded here (3+ couriers): +2.', [['crowded', 2]], 1),
  C('hearth', 'Hearth Keeper', 'ember', 'common', 2, 3, '+1 for each other Ember here.', [['famHere', 1]], 2),
  C('ash', 'Ash Dancer', 'ember', 'rare', 2, 3, 'Alone here: +3 power.', [['alone', 3]], 3),
  C('coal', 'Coal Stoker', 'ember', 'common', 3, 4, 'Crowded here (3+ couriers): +3.', [['crowded', 3]], 4),
  C('furnace', 'Furnace Foreman', 'ember', 'rare', 3, 4, 'On reveal: send weakest rival here home.', [['sendHome', 0]], 5),
  C('blaze', 'Blaze Courier', 'ember', 'rare', 4, 6, 'Alone here: +4 power.', [['alone', 4]], 6),
  C('kiln', 'Kiln Guard', 'ember', 'common', 4, 7, 'Shield: cannot be sent home.', [['shield', 0]], 7),
  C('mother', 'Mother of Embers', 'ember', 'legendary', 5, 8, 'On reveal: Ember here +2. +1 per other Ember.', [['buffFamHere', 2], ['famHere', 1]], 8),
  // ---- Rain: transfer, Swift, reposition ----
  C('drizzle', 'Drizzle Runner', 'rain', 'common', 1, 2, 'Swift: may transfer 2 platforms.', [['swift', 0]], 9),
  C('puddle', 'Puddle Postie', 'rain', 'common', 1, 2, 'When this transfers: +3 power.', [['transferBonus', 3]], 10),
  C('umbrella', 'Umbrella Bearer', 'rain', 'common', 2, 4, 'Shield: cannot be sent home.', [['shield', 0]], 11),
  C('sluice', 'Sluice Runner', 'rain', 'rare', 2, 3, 'Swift. When this transfers: +2 power.', [['swift', 0], ['transferBonus', 2]], 12),
  C('canal', 'Canal Ferryman', 'rain', 'common', 3, 5, 'On reveal: move strongest rival here aside.', [['moveEnemy', 0]], 13),
  C('storm', 'Storm Herald', 'rain', 'rare', 3, 4, 'Swift. On reveal: hops where needed most.', [['swift', 0], ['hop', 0]], 14),
  C('monsoon', 'Monsoon Captain', 'rain', 'rare', 4, 6, 'On reveal: move strongest rival aside. Transfer: +2.', [['moveEnemy', 0], ['transferBonus', 2]], 15),
  C('tide', 'Tide Clerk', 'rain', 'common', 4, 7, 'Anchored: rivals cannot move this courier.', [['anchored', 0]], 16),
  C('duchess', 'The Rain Duchess', 'rain', 'legendary', 5, 9, 'Swift. When this transfers: +2 power.', [['swift', 0], ['transferBonus', 2]], 17),
  // ---- Brass: machines, discounts, draw ----
  C('cog', 'Cog Runner', 'brass', 'common', 1, 2, 'On reveal: first courier next bell costs 1 less.', [['discount', 1]], 18),
  C('ticket', 'Ticket Puncher', 'brass', 'common', 1, 3, 'Never misses a connection.', [], 19),
  C('gear', 'Gear Tender', 'brass', 'common', 2, 3, '+1 for each other Brass here.', [['famHere', 1]], 20),
  C('engineer', 'Lantern Engineer', 'brass', 'rare', 2, 3, 'On reveal: +1 lantern next bell.', [['lantern', 1]], 21),
  C('clockwork', 'Clockwork Porter', 'brass', 'common', 3, 5, 'Your Brass next door get +1.', [['adjFam', 1]], 22),
  C('vault', 'Vault Clerk', 'brass', 'rare', 3, 4, 'On reveal: draw a courier.', [['draw', 1]], 23),
  C('conductor', 'Grand Conductor', 'brass', 'rare', 4, 6, 'On reveal: +1 lantern next bell. +1 per other Brass.', [['lantern', 1], ['famHere', 1]], 24),
  C('archivist', 'Iron Archivist', 'brass', 'common', 4, 5, 'Anchored. Copies strongest base power here.', [['anchored', 0], ['copyPower', 0]], 25),
  C('abacus', 'The Brass Abacus', 'brass', 'legendary', 5, 8, 'On reveal: all your Brass gain +1.', [['buffFamAll', 1]], 26),
  // ---- Bloom: grow, protect, double the small ----
  C('seed', 'Seed Runner', 'bloom', 'common', 1, 2, 'Grows +1 at every bell.', [['grow', 1]], 27),
  C('petal', 'Petal Porter', 'bloom', 'common', 1, 3, 'Protects neighbours from being sent home.', [['protect', 0]], 28),
  C('greenhouse', 'Greenhouse Keeper', 'bloom', 'common', 2, 3, 'Grows +1 at every bell.', [['grow', 1]], 29),
  C('thorn', 'Thorn Guard', 'bloom', 'rare', 2, 4, 'Shield: cannot be sent home.', [['shield', 0]], 30),
  C('vine', 'Vine Courier', 'bloom', 'common', 3, 4, 'Grows +1 at every bell. +1 per other Bloom here.', [['grow', 1], ['famHere', 1]], 31),
  C('gardener', 'Night Gardener', 'bloom', 'rare', 3, 4, 'Cost 2 or less here counts double.', [['doubleSmall', 0]], 32),
  C('orchard', 'Orchard Warden', 'bloom', 'rare', 4, 6, 'Grows +2 at every bell.', [['grow', 2]], 33),
  C('moss', 'Moss Giant', 'bloom', 'common', 4, 7, 'Anchored. Grows +1 at every bell.', [['anchored', 0], ['grow', 1]], 34),
  C('rose', 'The Midnight Rose', 'bloom', 'legendary', 5, 7, 'Cost 2 or less here counts double. Grows +1.', [['doubleSmall', 0], ['grow', 1]], 35),
];
export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
export const STARTER_DECK = ['pip', 'cinder', 'hearth', 'coal', 'drizzle', 'puddle', 'umbrella', 'canal',
  'cog', 'ticket', 'gear', 'conductor', 'seed', 'petal', 'orchard'];
export const STARTER_OWNED = [...STARTER_DECK, 'ash', 'sluice', 'engineer', 'thorn', 'kiln'];
export function hasOp(card, kind) { return card.ops.some(([k]) => k === kind); }
export function opValue(card, kind) {
  const hit = card.ops.find(([k]) => k === kind);
  return hit ? hit[1] : 0;
}
