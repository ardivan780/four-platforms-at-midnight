// The 12 rival postmasters: 3 lines of 4, the 4th of each line a boss with
// a signature rule. The "tell" is shown before the match and is honest:
// it describes the AI personality numbers the duel engine actually uses.
import { CARDS } from './cards.js';
const R = (id, name, title, line, tier, tell, focus, params, face, boss) =>
  ({ id, name, title, line, tier, tell, focus, params, face, boss: boss || null });
// params: aggression (chase flips), spread (cover all platforms),
// patience (hold big cards early), transfer (appetite for transfers)
export const LINES = [
  { id: 'furnace', name: 'The Furnace Line', color: '#e4572e' },
  { id: 'rainline', name: 'The Rain Line', color: '#1f8a9e' },
  { id: 'garden', name: 'The Garden Line', color: '#4d9e57' },
];
export const RIVALS = [
  R('mabel', 'Mabel Cinder', 'Stoker of Platform One', 'furnace', 0,
    'Stacks one platform and dares you to take it.', 'ember',
    { aggression: 0.8, spread: 0.2, patience: 0.3, transfer: 0.3 },
    { skin: '#c98a5e', hat: 'cap', coat: '#7c2410', hair: '#2a1a12', extra: 'scarf' }),
  R('otto', 'Otto Brass', 'Ticket Inspector, Retired Twice', 'furnace', 1,
    'Patient. Saves the heavy couriers for the last bells.', 'brass',
    { aggression: 0.4, spread: 0.5, patience: 0.9, transfer: 0.2 },
    { skin: '#e8b88a', hat: 'bowler', coat: '#5e3f0e', hair: '#d8d8d8', extra: 'glasses' }),
  R('vera', 'Vera Kiln', 'Keeper of the Night Furnaces', 'furnace', 2,
    'Crowds every platform, then burns the crowded ones brighter.', 'ember',
    { aggression: 0.6, spread: 0.9, patience: 0.4, transfer: 0.5 },
    { skin: '#8a5a3c', hat: 'hood', coat: '#8a2a12', hair: '#120a08', extra: 'earring' }),
  R('ashking', 'The Ash King', 'Boss of the Furnace Line', 'furnace', 3,
    'Boss rule: his Ember couriers get +1 everywhere.', 'ember',
    { aggression: 0.9, spread: 0.6, patience: 0.6, transfer: 0.6 },
    { skin: '#6b4a34', hat: 'crown', coat: '#3d1208', hair: '#0a0605', extra: 'beard' },
    { kind: 'familyPlus', family: 'ember', value: 1, text: 'His Ember couriers get +1 on every platform.' }),
  R('nils', 'Nils Drizzle', 'Postie of the Wet Platforms', 'rainline', 0,
    'Never stands still. Transfers at every bell.', 'rain',
    { aggression: 0.5, spread: 0.6, patience: 0.3, transfer: 1.0 },
    { skin: '#e8c39a', hat: ' souwester'.trim(), coat: '#0d3d4a', hair: '#4a3018', extra: 'scarf' }),
  R('petra', 'Petra Puddle', 'Collector of Lost Umbrellas', 'rainline', 1,
    'Spreads thin, wins small, everywhere at once.', 'rain',
    { aggression: 0.3, spread: 1.0, patience: 0.5, transfer: 0.7 },
    { skin: '#a86b42', hat: 'beret', coat: '#14586b', hair: '#1a0f08', extra: 'earring' }),
  R('silas', 'Silas Sluice', 'Ferryman of the Canal Post', 'rainline', 2,
    'Moves your couriers as happily as his own.', 'rain',
    { aggression: 0.7, spread: 0.5, patience: 0.5, transfer: 0.8 },
    { skin: '#d8a878', hat: 'cap', coat: '#123a4a', hair: '#2e2e2e', extra: 'beard' }),
  R('duchessr', 'Madame Monsoon', 'Boss of the Rain Line', 'rainline', 3,
    'Boss rule: her transfers give +2 power.', 'rain',
    { aggression: 0.8, spread: 0.7, patience: 0.7, transfer: 1.0 },
    { skin: '#7a4a30', hat: 'wide', coat: '#0a2e3d', hair: '#0d0d14', extra: 'glasses' },
    { kind: 'transferPlus', value: 2, text: 'Her transferred couriers gain +2 power.' }),
  R('wren', 'Wren Seedling', 'Youngest Postmaster on the Line', 'garden', 0,
    'Plants small couriers early and lets them grow.', 'bloom',
    { aggression: 0.3, spread: 0.7, patience: 0.2, transfer: 0.3 },
    { skin: '#f0c8a0', hat: 'beret', coat: '#1d4a28', hair: '#6b3a16', extra: 'flower' }),
  R('basil', 'Basil Thorn', 'Guard of the Glasshouse', 'garden', 1,
    'Defends two platforms like a hedge. Ignores the rest.', 'bloom',
    { aggression: 0.2, spread: 0.1, patience: 0.6, transfer: 0.1 },
    { skin: '#b07a4e', hat: 'hood', coat: '#24542e', hair: '#141414', extra: 'beard' }),
  R('ivy', 'Ivy Clockwork', 'Half Gardener, Half Machine', 'garden', 2,
    'Brass and Bloom together: discounts, then doubles the small.', 'brass',
    { aggression: 0.6, spread: 0.6, patience: 0.8, transfer: 0.4 },
    { skin: '#e0aa7c', hat: 'bowler', coat: '#3d4a1e', hair: '#3a2410', extra: 'glasses' }),
  R('rosequeen', 'The Rose Queen', 'Boss of the Garden Line', 'garden', 3,
    'Boss rule: her Bloom couriers grow +1 at every bell.', 'bloom',
    { aggression: 0.7, spread: 0.8, patience: 0.6, transfer: 0.5 },
    { skin: '#8a5a44', hat: 'crown', coat: '#173d22', hair: '#200a14', extra: 'flower' },
    { kind: 'growFamily', family: 'bloom', value: 1, text: 'Her Bloom couriers grow +1 at every bell.' }),
];
export const RIVAL_BY_ID = Object.fromEntries(RIVALS.map(r => [r.id, r]));
// A rival deck leans on their focus family; higher tiers bring rarer cards
// and a heavier curve. Always 15 cards, at most 2 copies of any courier.
export function rivalDeck(rival) {
  const focus = CARDS.filter(c => c.family === rival.focus);
  const others = CARDS.filter(c => c.family !== rival.focus);
  const byCost = (a, b) => a.cost - b.cost || b.power - a.power;
  const cheap = others.filter(c => c.cost <= 3).sort(byCost).filter((_, i) => i % 2 === 0);
  const deck = [];
  const add = (card, copies) => { for (let i = 0; i < copies && deck.length < 15; i++) deck.push(card.id); };
  focus.filter(c => c.cost <= 2).forEach(c => add(c, 1));
  if (rival.tier >= 2) focus.filter(c => c.cost === 1).forEach(c => add(c, 1));
  focus.filter(c => c.cost === 3).forEach(c => add(c, 1));
  if (rival.tier >= 1) focus.filter(c => c.cost === 4).forEach(c => add(c, 1));
  if (rival.tier >= 3) focus.filter(c => c.cost === 5).forEach(c => add(c, 1));
  let i = 0;
  while (deck.length < 15) { add(cheap[i % cheap.length], 1); i++; }
  return deck.slice(0, 15);
}
