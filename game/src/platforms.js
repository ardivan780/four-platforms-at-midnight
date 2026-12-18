// The 18 platform rules. Every rule changes the power maths or what is
// legal; each carries its own little station scene (palette + silhouette).
// kind is read by duel.js computePlatform / legalCommit.
const P = (id, name, desc, kind, value, scene, sky, glow) =>
  ({ id, name, desc, kind, value, scene, sky, glow });
export const PLATFORMS = [
  P('hearth', 'Ember Hearth', 'Ember couriers get +2 here.', 'family', 'ember', 'hearth', ['#2a1030', '#6e2418'], '#ff9a3c'),
  P('siding', 'Rain Siding', 'Rain couriers get +2 here.', 'family', 'rain', 'rain', ['#0c2233', '#14586b'], '#7fd8e8'),
  P('brassworks', 'The Brassworks', 'Brass couriers get +2 here.', 'family', 'brass', 'gears', ['#241a08', '#6b4d14'], '#ffc95e'),
  P('conservatory', 'Bloom Conservatory', 'Bloom couriers get +2 here.', 'family', 'bloom', 'glass', ['#0d2a1c', '#2c6b3e'], '#a8e88a'),
  P('shelf', 'Parcel Shelf', 'Couriers costing 2 or less get +2.', 'cheap', 2, 'shelves', ['#1c1638', '#4a3577'], '#c9a8ff'),
  P('arch', 'The Grand Arch', 'Couriers costing 4 or more get +3.', 'grand', 3, 'arch', ['#141b3d', '#3d4a8a'], '#ffd98a'),
  P('gate', 'Narrow Gate', 'At most 3 couriers per postmaster here.', 'capacity', 3, 'gate', ['#101828', '#33455e'], '#9fc4e8'),
  P('express', 'Express Platform', 'Couriers that arrived by transfer get +3.', 'express', 3, 'train', ['#0e1e2e', '#1f5e6b'], '#8ef0d8'),
  P('quiet', 'Quiet Carriage', 'Only your strongest courier counts here.', 'quiet', 0, 'carriage', ['#1a1430', '#453a6e'], '#d8c8ff'),
  P('market', 'Crowded Market', 'With 4+ couriers here, every courier gets +1.', 'market', 1, 'market', ['#2e1408', '#7a4416'], '#ffb35e'),
  P('signal', 'Lone Signal', 'A lone courier on a side gets +4.', 'lone', 4, 'signal', ['#0a1a26', '#1d4a5e'], '#ffe27a'),
  P('twinlamps', 'Twin Lamps', '+2 for each pair of one family on a side.', 'pairs', 2, 'lamps', ['#20102e', '#5e2a6b'], '#ff9fd8'),
  P('mixed', 'Mixed Post', '+2 for each different family on a side.', 'mixed', 2, 'stalls', ['#12242e', '#2a5e5e'], '#a8f0e0'),
  P('early', 'First Bell Post', 'Couriers played on bell 1 or 2 get +2.', 'early', 2, 'clock', ['#16203d', '#3a5a8a'], '#bfe0ff'),
  P('late', 'Last Train', 'Couriers played on bell 4 or 5 get +2.', 'late', 2, 'train', ['#1d0f2e', '#4a2a6b'], '#c89fff'),
  P('freight', 'Heavy Freight', 'Cost 3+ couriers get +2; cost 2 or less lose 1.', 'freight', 2, 'crane', ['#1c1a10', '#5e5220'], '#ffe28a'),
  P('feather', 'Featherweight', 'Couriers costing 1 get +3.', 'feather', 3, 'feathers', ['#0e2a26', '#2a7a6b'], '#a8ffe8'),
  P('mirror', 'Mirror Platform', 'The side behind here gets +3.', 'mirror', 3, 'mirror', ['#241430', '#5e3a7a'], '#e8c8ff'),
];
export const PLATFORM_BY_ID = Object.fromEntries(PLATFORMS.map(p => [p.id, p]));
