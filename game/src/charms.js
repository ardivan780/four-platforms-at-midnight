// The 12 charms: passive keepsakes drafted 1-of-3 after campaign wins.
// hook names the exact place duel.js applies each one.
const H = (id, name, text, hook, value, icon, color) => ({ id, name, text, hook, value, icon, color });
export const CHARMS = [
  H('oil', 'Lantern Oil', '+1 lantern on bells 2 and 4.', 'lanternBells', 1, 'lantern', '#ffb35e'),
  H('satchel', 'Swift Satchel', 'You may transfer twice each bell.', 'extraTransfer', 1, 'satchel', '#7fd8e8'),
  H('ironstamp', 'Iron Stamp', 'Your couriers cannot be sent home.', 'noSendHome', 0, 'stamp', '#c9c9d8'),
  H('twine', 'Parcel Twine', 'Your couriers costing 1 get +2 power.', 'cheapPlus', 2, 'parcel', '#e8c88a'),
  H('seal', 'Grand Seal', 'Your couriers costing 4 or more get +2.', 'grandPlus', 2, 'seal', '#ff9fd8'),
  H('twinticket', 'Twin Ticket', '+1 per different family you have on a platform.', 'mixedPlus', 1, 'ticket', '#a8f0e0'),
  H('owl', 'Night Owl', 'Couriers you play on bell 4 or 5 get +2.', 'latePlus', 2, 'owl', '#c89fff'),
  H('earlypost', 'Early Post', 'Couriers you play on bell 1 or 2 get +2.', 'earlyPlus', 2, 'sun', '#ffe27a'),
  H('rainticket', 'Rain Ticket', 'Your transferred couriers get +3.', 'transferPlus', 3, 'drop', '#7fd8e8'),
  H('brasskey', 'Brass Key', 'Your Brass couriers cost 1 less (minimum 1).', 'brassDiscount', 1, 'key', '#ffc95e'),
  H('vial', 'Bloom Vial', 'At every bell, your weakest courier gains +2.', 'weakestGrow', 2, 'vial', '#a8e88a'),
  H('mirrorcharm', 'Mirror Charm', 'Where you trail by 2 or less, gain +2.', 'closePlus', 2, 'mirror', '#e8c8ff'),
];
export const CHARM_BY_ID = Object.fromEntries(CHARMS.map(c => [c.id, c]));
