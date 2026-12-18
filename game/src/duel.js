// The duel engine and the rival AI. DOM-free on purpose: the same code
// runs the browser game and the thousand-match balance simulation in Node.
// Frame: 15-card decks (max 2 copies), opening hand 4, draw 1 per bell,
// hand cap 7, lanterns equal the bell number, 5 bells, 4 platforms.
// Each bell both postmasters commit face-down, then reveal in cost order,
// then each may transfer one courier to a neighbouring platform.
import { CARD_BY_ID, hasOp, opValue } from './cards.js';
import { PLATFORM_BY_ID } from './platforms.js';
import { rivalDeck } from './rivals.js';
import { makeRng, streamSeed, shuffle } from './rng.js';

export const BELLS = 5;
export const HAND_CAP = 7;
let uidCounter = 1;
export function makeInst(cardId, owner) {
  return { uid: uidCounter++, cardId, owner, bonus: 0, grown: 0, playedBell: 0,
    transferred: false, faceDown: false };
}
export function cardOf(inst) { return CARD_BY_ID[inst.cardId]; }

export function createMatch({ seed = 1, playerDeck, rival, platforms, charms = [],
  difficulty = 'normal', mode = 'campaign' }) {
  const rngDeck = makeRng(streamSeed(seed, 'deck'));
  const mkPlayer = deckIds => ({
    deck: shuffle(deckIds.slice(), rngDeck), hand: [], discard: [],
    lanterns: 0, discount: 0, discountNext: 0, lanternNext: 0, transfersLeft: 1,
  });
  const state = {
    seed, mode, difficulty, rival, charms: charms.slice(), bell: 0, phase: 'commit',
    platforms: platforms.slice(), board: [[], [], [], []],
    players: [mkPlayer(playerDeck), mkPlayer(rivalDeck(rival))],
    rngAi: makeRng(streamSeed(seed, 'ai')), log: [], winner: null, puzzle: null,
  };
  for (const side of [0, 1]) {
    drawCards(state, side, 4);
    guaranteeCheapOpener(state, side);
  }
  startBell(state);
  return state;
}
function guaranteeCheapOpener(state, side) {
  const p = state.players[side];
  if (p.hand.some(i => cardOf(i).cost <= 1)) return;
  const idx = p.deck.findIndex(id => CARD_BY_ID[id].cost <= 1);
  if (idx < 0) return;
  const [cheap] = p.deck.splice(idx, 1);
  p.deck.push(p.hand[0].cardId);
  p.hand[0] = makeInst(cheap, side);
}
export function drawCards(state, side, n) {
  const p = state.players[side];
  const rng = makeRng(streamSeed(state.seed, 'draw' + side + ':' + state.bell + ':' + p.deck.length));
  for (let i = 0; i < n; i++) {
    if (!p.deck.length && p.discard.length) {
      p.deck = shuffle(p.discard.map(x => x.cardId), rng);
      p.discard = [];
    }
    if (!p.deck.length) return;
    const inst = makeInst(p.deck.pop(), side);
    if (p.hand.length >= HAND_CAP) p.discard.push(inst); else p.hand.push(inst);
  }
}
export function startBell(state) {
  state.bell += 1;
  state.phase = 'commit';
  for (const side of [0, 1]) {
    const p = state.players[side];
    p.lanterns = state.bell + p.lanternNext +
      (side === 0 && state.charms.includes('oil') && (state.bell === 2 || state.bell === 4) ? 1 : 0);
    p.lanternNext = 0;
    p.discount = p.discountNext; p.discountNext = 0;
    p.transfersLeft = 1 + (side === 0 && state.charms.includes('satchel') ? 1 : 0);
    if (state.bell > 1) drawCards(state, side, 1);
  }
  // Bloom grows at every bell after the one it was played on.
  for (const row of state.board) for (const inst of row) {
    const grow = opValue(cardOf(inst), 'grow');
    if (grow && inst.playedBell < state.bell) inst.grown += grow;
    const boss = state.rival && state.rival.boss;
    if (inst.owner === 1 && boss && boss.kind === 'growFamily' &&
      cardOf(inst).family === boss.family && inst.playedBell < state.bell) inst.grown += boss.value;
  }
  if (state.charms.includes('vial')) {
    const mine = state.board.flat().filter(i => i.owner === 0);
    if (mine.length) mine.reduce((a, b) => (powerOf(state, a) <= powerOf(state, b) ? a : b)).bonus += 2;
  }
  state.log.push(`Bell ${state.bell} of ${BELLS}. Lanterns lit: ${state.players[0].lanterns}.`);
}
export function effectiveCost(state, side, card) {
  let cost = card.cost;
  if (side === 0 && state.charms.includes('brasskey') && card.family === 'brass') cost -= 1;
  return Math.max(1, cost);
}
export function commitCost(state, side, picks) {
  if (!picks.length) return 0;
  const costs = picks.map(pk => effectiveCost(state, side,
    cardOf(state.players[side].hand.find(i => i.uid === pk.uid)))).sort((a, b) => b - a);
  costs[0] = Math.max(1, costs[0] - state.players[side].discount);
  return costs.reduce((a, b) => a + b, 0);
}
export function capacityOf(state, platform) {
  const rule = PLATFORM_BY_ID[state.platforms[platform]];
  return rule.kind === 'capacity' ? rule.value : 99;
}
export function legalCommit(state, side, picks) {
  const hand = state.players[side].hand;
  const seen = new Set();
  for (const pk of picks) {
    if (seen.has(pk.uid) || !hand.some(i => i.uid === pk.uid)) return false;
    if (pk.platform < 0 || pk.platform > 3) return false;
    seen.add(pk.uid);
  }
  if (commitCost(state, side, picks) > state.players[side].lanterns) return false;
  for (let p = 0; p < 4; p++) {
    const here = state.board[p].filter(i => i.owner === side).length +
      picks.filter(pk => pk.platform === p).length;
    if (here > capacityOf(state, p)) return false;
  }
  return true;
}
// ---- power maths: every platform rule, op, charm and boss rule lands here
export function computePlatform(state, p) {
  const rule = PLATFORM_BY_ID[state.platforms[p]];
  const here = state.board[p].filter(i => !i.faceDown);
  const powers = new Map();
  const totals = [0, 0];
  for (const side of [0, 1]) {
    const mine = here.filter(i => i.owner === side);
    const families = new Set(mine.map(i => cardOf(i).family));
    let total = 0;
    for (const inst of mine) {
      const card = cardOf(inst);
      let power = card.power + inst.bonus + inst.grown;
      if (hasOp(card, 'alone') && mine.length === 1) power += opValue(card, 'alone');
      if (hasOp(card, 'crowded') && here.length >= 3) power += opValue(card, 'crowded');
      if (hasOp(card, 'famHere')) {
        power += opValue(card, 'famHere') *
          mine.filter(o => o !== inst && cardOf(o).family === card.family).length;
      }
      for (const q of [p - 1, p + 1]) {
        if (q < 0 || q > 3) continue;
        for (const o of state.board[q]) {
          if (o.owner === side && !o.faceDown && hasOp(cardOf(o), 'adjFam') &&
            cardOf(o).family === card.family) power += opValue(cardOf(o), 'adjFam');
        }
      }
      if (rule.kind === 'family' && card.family === rule.value) power += 2;
      if (rule.kind === 'cheap' && card.cost <= 2) power += rule.value;
      if (rule.kind === 'grand' && card.cost >= 4) power += rule.value;
      if (rule.kind === 'express' && inst.transferred) power += rule.value;
      if (rule.kind === 'market' && here.length >= 4) power += rule.value;
      if (rule.kind === 'lone' && mine.length === 1) power += rule.value;
      if (rule.kind === 'early' && inst.playedBell >= 1 && inst.playedBell <= 2) power += rule.value;
      if (rule.kind === 'late' && inst.playedBell >= 4) power += rule.value;
      if (rule.kind === 'freight') power += card.cost >= 3 ? rule.value : -1;
      if (rule.kind === 'feather' && card.cost === 1) power += rule.value;
      if (side === 0) {
        if (state.charms.includes('twine') && card.cost === 1) power += 2;
        if (state.charms.includes('seal') && card.cost >= 4) power += 2;
        if (state.charms.includes('earlypost') && inst.playedBell >= 1 && inst.playedBell <= 2) power += 2;
        if (state.charms.includes('owl') && inst.playedBell >= 4) power += 2;
        if (state.charms.includes('rainticket') && inst.transferred) power += 3;
      }
      const boss = state.rival && state.rival.boss;
      if (side === 1 && boss && boss.kind === 'familyPlus' && card.family === boss.family) {
        power += boss.value;
      }
      power = Math.max(0, power);
      if (card.cost <= 2 && mine.some(o => hasOp(cardOf(o), 'doubleSmall'))) power *= 2;
      powers.set(inst.uid, power);
      total += power;
    }
    if (rule.kind === 'quiet' && mine.length) {
      total = Math.max(...mine.map(i => powers.get(i.uid)));
    }
    if (rule.kind === 'pairs') {
      const counts = {};
      mine.forEach(i => { counts[cardOf(i).family] = (counts[cardOf(i).family] || 0) + 1; });
      total += rule.value * Object.values(counts).reduce((a, n) => a + Math.floor(n / 2), 0);
    }
    if (rule.kind === 'mixed') total += rule.value * families.size;
    if (side === 0 && state.charms.includes('twinticket')) total += families.size;
    totals[side] = total;
  }
  if (rule.kind === 'mirror' && totals[0] !== totals[1]) {
    totals[totals[0] < totals[1] ? 0 : 1] += rule.value;
  }
  if (state.charms.includes('mirrorcharm')) {
    const diff = totals[1] - totals[0];
    if (diff > 0 && diff <= 2) totals[0] += 2;
  }
  return { totals, powers };
}
export function allTotals(state) {
  return [0, 1, 2, 3].map(p => computePlatform(state, p).totals);
}
export function powerOf(state, inst) {
  for (let p = 0; p < 4; p++) {
    if (state.board[p].includes(inst)) return computePlatform(state, p).powers.get(inst.uid) || 0;
  }
  return cardOf(inst).power + inst.bonus + inst.grown;
}
export function platformWinners(state) {
  return allTotals(state).map(([a, b]) => (a > b ? 0 : b > a ? 1 : -1));
}
export function matchResult(state) {
  const totals = allTotals(state);
  const wins = [0, 0];
  totals.forEach(([a, b]) => { if (a > b) wins[0]++; else if (b > a) wins[1]++; });
  const power = [0, 1].map(s => totals.reduce((sum, t) => sum + t[s], 0));
  let winner = -1, reason = 'A perfect tie at midnight.';
  if (wins[0] !== wins[1]) {
    winner = wins[0] > wins[1] ? 0 : 1;
    reason = `Won ${Math.max(...wins)} of the 4 platforms.`;
  } else if (power[0] !== power[1]) {
    winner = power[0] > power[1] ? 0 : 1;
    reason = `Platforms tied; total power ${power[0]} to ${power[1]} decides.`;
  } else if (totals[3][0] !== totals[3][1]) {
    winner = totals[3][0] > totals[3][1] ? 0 : 1;
    reason = 'All tied until Platform Four, the last platform, decides.';
  }
  return { totals, wins, power, winner, reason };
}
// ---- reveal: the one op interpreter
function shieldedFromSendHome(state, inst, platform) {
  if (hasOp(cardOf(inst), 'shield') || hasOp(cardOf(inst), 'anchored')) return true;
  if (inst.owner === 0 && state.charms.includes('ironstamp')) return true;
  for (const q of [platform - 1, platform + 1]) {
    if (q < 0 || q > 3) continue;
    if (state.board[q].some(o => o.owner === inst.owner && hasOp(cardOf(o), 'protect'))) return true;
  }
  return false;
}
function removeFromBoard(state, inst) {
  for (let p = 0; p < 4; p++) {
    const idx = state.board[p].indexOf(inst);
    if (idx >= 0) { state.board[p].splice(idx, 1); return p; }
  }
  return -1;
}
export function evaluate(state, side, phantom) {
  const totals = allTotals(state);
  if (phantom) {
    const order = [0, 1, 2, 3].sort((a, b) => (totals[a][1 - side] - totals[a][side]) -
      (totals[b][1 - side] - totals[b][side]));
    totals[order[0]][1 - side] += phantom;
    totals[order[1]][1 - side] += Math.ceil(phantom / 2);
  }
  let score = 0;
  for (const t of totals) {
    const margin = t[side] - t[1 - side];
    if (margin > 0) score += 60 + Math.min(margin, 10) * 2;
    else if (margin === 0) score += 8;
    else score += Math.max(margin, -12) * 3;
    score += t[side] * 0.25;
  }
  return score;
}
function applyRevealOps(state, inst, platform, event) {
  const card = cardOf(inst);
  const side = inst.owner, foe = 1 - side;
  const name = card.name;
  for (const [kind, value] of card.ops) {
    if (kind === 'sendHome') {
      const targets = state.board[platform].filter(i => i.owner === foe && !i.faceDown &&
        !shieldedFromSendHome(state, i, platform));
      if (targets.length) {
        const victim = targets.reduce((a, b) => (powerOf(state, a) <= powerOf(state, b) ? a : b));
        removeFromBoard(state, victim);
        state.players[foe].discard.push(victim);
        event.removed.push(victim.uid);
        event.notes.push(`${name} sends ${cardOf(victim).name} home.`);
      } else event.notes.push(`${name} finds nobody it can send home.`);
    } else if (kind === 'moveEnemy') {
      const targets = state.board[platform].filter(i => i.owner === foe && !i.faceDown &&
        !hasOp(cardOf(i), 'anchored'));
      const dests = [platform - 1, platform + 1].filter(q => q >= 0 && q <= 3 &&
        state.board[q].filter(i => i.owner === foe).length < capacityOf(state, q));
      if (targets.length && dests.length) {
        const victim = targets.reduce((a, b) => (powerOf(state, a) >= powerOf(state, b) ? a : b));
        let best = dests[0], bestScore = -Infinity;
        for (const q of dests) {
          removeFromBoard(state, victim); state.board[q].push(victim);
          const score = evaluate(state, side);
          removeFromBoard(state, victim); state.board[platform].push(victim);
          if (score > bestScore) { bestScore = score; best = q; }
        }
        removeFromBoard(state, victim); state.board[best].push(victim);
        event.moved.push({ uid: victim.uid, to: best });
        event.notes.push(`${name} moves ${cardOf(victim).name} to Platform ${best + 1}.`);
      } else event.notes.push(`${name} cannot shift anyone here.`);
    } else if (kind === 'copyPower') {
      const others = state.board[platform].filter(i => i !== inst && !i.faceDown);
      if (others.length) {
        const gain = Math.max(0, Math.max(...others.map(i => cardOf(i).power)) - card.power);
        inst.bonus += gain;
        event.notes.push(`${name} copies the strongest stamp here: +${gain}.`);
      }
    } else if (kind === 'discount') {
      state.players[side].discountNext += value;
      event.notes.push(`${name}: first courier next bell costs ${value} less.`);
    } else if (kind === 'draw') {
      drawCards(state, side, value);
      event.notes.push(`${name} draws a courier.`);
    } else if (kind === 'lantern') {
      state.players[side].lanternNext += value;
      event.notes.push(`${name} banks +${value} lantern for next bell.`);
    } else if (kind === 'buffFamHere') {
      state.board[platform].forEach(i => {
        if (i.owner === side && cardOf(i).family === card.family) i.bonus += value;
      });
      event.notes.push(`${name} rallies the ${card.family} couriers here: +${value}.`);
    } else if (kind === 'buffFamAll') {
      state.board.flat().forEach(i => {
        if (i.owner === side && cardOf(i).family === card.family) i.bonus += value;
      });
      event.notes.push(`${name} stamps every ${card.family} courier: +${value}.`);
    } else if (kind === 'hop') {
      const dests = [platform - 1, platform + 1].filter(q => q >= 0 && q <= 3 &&
        state.board[q].filter(i => i.owner === side).length < capacityOf(state, q));
      if (dests.length) {
        let best = dests[0], bestScore = -Infinity;
        for (const q of dests) {
          removeFromBoard(state, inst); state.board[q].push(inst);
          const score = evaluate(state, side);
          removeFromBoard(state, inst); state.board[platform].push(inst);
          if (score > bestScore) { bestScore = score; best = q; }
        }
        removeFromBoard(state, inst); state.board[best].push(inst);
        inst.transferred = true;
        inst.bonus += opValue(card, 'transferBonus');
        event.moved.push({ uid: inst.uid, to: best });
        event.notes.push(`${name} hops to Platform ${best + 1}.`);
      }
    }
  }
}
export function revealCommits(state, playerPicks, rivalPicks) {
  const staged = [];
  for (const [side, picks] of [[0, playerPicks], [1, rivalPicks]]) {
    for (const pk of picks) {
      const hand = state.players[side].hand;
      const idx = hand.findIndex(i => i.uid === pk.uid);
      const [inst] = hand.splice(idx, 1);
      inst.faceDown = true; inst.playedBell = state.bell;
      state.board[pk.platform].push(inst);
      staged.push({ inst, platform: pk.platform });
    }
  }
  staged.sort((a, b) => cardOf(a.inst).cost - cardOf(b.inst).cost || b.inst.owner - a.inst.owner);
  const events = [];
  for (const { inst, platform } of staged) {
    inst.faceDown = false;
    const here = platform;
    const event = { type: 'flip', uid: inst.uid, owner: inst.owner, platform: here,
      cardId: inst.cardId, notes: [], removed: [], moved: [] };
    applyRevealOps(state, inst, here, event);
    event.totals = allTotals(state);
    events.push(event);
    state.log.push(...event.notes);
  }
  state.phase = 'transfer';
  return events;
}
// ---- transfers: the identity mechanic
export function transferOptions(state, side) {
  const options = [];
  for (let p = 0; p < 4; p++) for (const inst of state.board[p]) {
    if (inst.owner !== side) continue;
    const reach = hasOp(cardOf(inst), 'swift') ? 2 : 1;
    for (let q = Math.max(0, p - reach); q <= Math.min(3, p + reach); q++) {
      if (q === p) continue;
      if (state.board[q].filter(i => i.owner === side).length >= capacityOf(state, q)) continue;
      options.push({ uid: inst.uid, from: p, to: q });
    }
  }
  return options;
}
export function applyTransfer(state, side, uid, to) {
  const from = state.board.findIndex(row => row.some(i => i.uid === uid && i.owner === side));
  if (from < 0 || state.players[side].transfersLeft <= 0) return null;
  const inst = state.board[from].find(i => i.uid === uid);
  const reach = hasOp(cardOf(inst), 'swift') ? 2 : 1;
  if (Math.abs(to - from) > reach || to === from) return null;
  if (state.board[to].filter(i => i.owner === side).length >= capacityOf(state, to)) return null;
  removeFromBoard(state, inst);
  state.board[to].push(inst);
  inst.transferred = true;
  inst.bonus += opValue(cardOf(inst), 'transferBonus');
  const boss = state.rival && state.rival.boss;
  if (side === 1 && boss && boss.kind === 'transferPlus') inst.bonus += boss.value;
  state.players[side].transfersLeft -= 1;
  const note = `${cardOf(inst).name} transfers to Platform ${to + 1}.`;
  state.log.push(note);
  return { uid, from, to, note };
}
export function bestTransfer(state, side, appetite = 0.6, rng = null, noise = 0) {
  const base = evaluate(state, side);
  let best = null, bestGain = (1 - appetite) * 14;
  for (const opt of transferOptions(state, side)) {
    const inst = state.board[opt.from].find(i => i.uid === opt.uid);
    const oldBonus = inst.bonus, oldFlag = inst.transferred;
    removeFromBoard(state, inst); state.board[opt.to].push(inst);
    inst.transferred = true;
    inst.bonus += opValue(cardOf(inst), 'transferBonus');
    let gain = evaluate(state, side) - base;
    if (noise && rng) gain += (rng() - 0.5) * noise;
    removeFromBoard(state, inst); state.board[opt.from].push(inst);
    inst.bonus = oldBonus; inst.transferred = oldFlag;
    if (gain > bestGain) { bestGain = gain; best = opt; }
  }
  return best;
}
// ---- choosing commits: heuristic search, never sees the other side's picks
function opHeuristicValue(card, state, side, platform) {
  let value = 0;
  for (const [kind] of card.ops) {
    if (kind === 'sendHome') value += state.board[platform].some(i => i.owner !== side) ? 16 : 2;
    if (kind === 'moveEnemy') value += state.board[platform].some(i => i.owner !== side) ? 13 : 2;
    if (kind === 'draw') value += 7;
    if (kind === 'discount') value += state.bell < BELLS ? 6 : 0;
    if (kind === 'lantern') value += state.bell < BELLS ? 8 : 0;
    if (kind === 'grow') value += (BELLS - state.bell) * 2.2;
    if (kind === 'hop') value += 6;
    if (kind === 'buffFamHere' || kind === 'buffFamAll') value += 9;
    if (kind === 'copyPower') value += 8;
    if (kind === 'transferBonus') value += 3;
    if (kind === 'swift') value += 3;
  }
  return value;
}
export function chooseCommit(state, side, { params, restarts = 24, noise = 4, phantom = 0 } = {}) {
  const rng = state.rngAi;
  const hand = state.players[side].hand;
  const budget = state.players[side].lanterns;
  const candidates = [];
  const tryBuild = greedy => {
    const picks = [];
    const used = new Set();
    let spent = 0;
    while (true) {
      let bestMove = null, bestScore = greedy ? 1.5 : -Infinity;
      const moves = [];
      for (const inst of hand) {
        if (used.has(inst.uid)) continue;
        const card = cardOf(inst);
        const cost = Math.max(1, effectiveCost(state, side, card) -
          (picks.length === 0 ? state.players[side].discount : 0));
        if (spent + cost > budget) continue;
        for (let p = 0; p < 4; p++) {
          if (state.board[p].filter(i => i.owner === side).length +
            picks.filter(pk => pk.platform === p).length >= capacityOf(state, p)) continue;
          inst.playedBell = state.bell;
          state.board[p].push(inst);
          let score = evaluate(state, side, phantom) +
            opHeuristicValue(card, state, side, p) * (0.7 + params.aggression * 0.6);
          state.board[p].pop();
          score -= spent * 0.4;
          // patience: hold the giants for late bells; spread: cover platforms
          if (card.cost >= 4 && state.bell <= 2) score -= params.patience * 26;
          if (card.cost >= 4 && state.bell === 3) score -= params.patience * 10;
          const ownHere = state.board[p].filter(i => i.owner === side).length;
          score += params.spread * (ownHere === 0 ? 9 : ownHere === 1 ? 3 : -4);
          score += params.aggression * 2;
          if (!greedy) score += (rng() - 0.5) * 30;
          moves.push({ inst, platform: p, cost, score });
          if (score > bestScore) { bestScore = score; bestMove = moves[moves.length - 1]; }
        }
      }
      if (!bestMove) break;
      const before = evaluate(state, side, phantom);
      // stage current picks to measure the marginal gain honestly
      const stagedInsts = picks.map(pk => {
        const inst = hand.find(i => i.uid === pk.uid);
        inst.playedBell = state.bell; state.board[pk.platform].push(inst);
        return { inst, platform: pk.platform };
      });
      const stagedScore = evaluate(state, side, phantom);
      bestMove.inst.playedBell = state.bell;
      state.board[bestMove.platform].push(bestMove.inst);
      const gain = evaluate(state, side, phantom) +
        opHeuristicValue(cardOf(bestMove.inst), state, side, bestMove.platform) - stagedScore;
      state.board[bestMove.platform].pop();
      stagedInsts.forEach(({ inst, platform }) => {
        state.board[platform].splice(state.board[platform].indexOf(inst), 1);
      });
      void before;
      if (gain < 2 && picks.length) break;
      if (gain < -6) break;
      picks.push({ uid: bestMove.inst.uid, platform: bestMove.platform });
      used.add(bestMove.inst.uid);
      spent += bestMove.cost;
      if (picks.length >= hand.length) break;
    }
    // score the finished candidate with everything staged
    const stagedInsts = picks.map(pk => {
      const inst = hand.find(i => i.uid === pk.uid);
      inst.playedBell = state.bell; state.board[pk.platform].push(inst);
      return { inst, platform: pk.platform };
    });
    let score = evaluate(state, side, phantom) +
      picks.reduce((sum, pk) => sum + opHeuristicValue(
        cardOf(hand.find(i => i.uid === pk.uid)), state, side, pk.platform), 0);
    stagedInsts.forEach(({ inst, platform }) => {
      state.board[platform].splice(state.board[platform].indexOf(inst), 1);
    });
    // unspent lanterns and held cards keep some value, scaled by patience
    score += (budget - spent) * (2 + params.patience * 5);
    score += (hand.length - picks.length) * params.patience * 3;
    return { picks, score };
  };
  candidates.push(tryBuild(true));
  for (let i = 0; i < restarts; i++) candidates.push(tryBuild(false));
  candidates.sort((a, b) => b.score - a.score);
  let chosen;
  if (noise > 0) {
    const pool = candidates.slice(0, Math.min(6, candidates.length));
    const weighted = pool.map(c => c.score + (rng() - 0.5) * noise);
    chosen = pool[weighted.indexOf(Math.max(...weighted))].picks;
  } else chosen = candidates[0].picks;
  while (chosen.length && !legalCommit(state, side, chosen)) chosen = chosen.slice(0, -1);
  return chosen;
}
export function aiCommit(state) {
  const params = state.rival.params;
  const diff = state.difficulty;
  return chooseCommit(state, 1, {
    params,
    restarts: diff === 'easy' ? 5 : diff === 'hard' ? 56 : 22,
    noise: diff === 'easy' ? 52 : diff === 'hard' ? 0 : 24,
    phantom: diff === 'hard' ? 5 : 0,
  });
}
export function greedyBotCommit(state) {
  return chooseCommit(state, 0, {
    params: { aggression: 0.85, spread: 0.75, patience: 0.35, transfer: 0.7 },
    restarts: 44, noise: 0, phantom: 0,
  });
}
export function aiTransfer(state) {
  const diff = state.difficulty;
  const opt = bestTransfer(state, 1, state.rival.params.transfer, state.rngAi,
    diff === 'easy' ? 26 : diff === 'hard' ? 0 : 8);
  return opt ? applyTransfer(state, 1, opt.uid, opt.to) : null;
}
export function assertZones(state) {
  const seen = new Set();
  let total = 0;
  for (const side of [0, 1]) {
    const p = state.players[side];
    total += p.deck.length;
    for (const inst of [...p.hand, ...p.discard]) {
      if (seen.has(inst.uid)) throw new Error('card in two zones: ' + inst.uid);
      seen.add(inst.uid); total++;
    }
  }
  for (const row of state.board) for (const inst of row) {
    if (seen.has(inst.uid)) throw new Error('card in two zones: ' + inst.uid);
    seen.add(inst.uid); total++;
  }
  return total;
}
// ---- puzzle endgames
export function createPuzzleState(puzzle, seed = 7) {
  const state = {
    seed, mode: 'puzzle', difficulty: 'normal', rival: null, charms: [], bell: BELLS,
    phase: 'commit', platforms: puzzle.rules.slice(), board: [[], [], [], []],
    players: [
      { deck: [], hand: [], discard: [], lanterns: puzzle.lanterns, discount: 0,
        discountNext: 0, lanternNext: 0, transfersLeft: 1 },
      { deck: [], hand: [], discard: [], lanterns: 0, discount: 0,
        discountNext: 0, lanternNext: 0, transfersLeft: 0 },
    ],
    rngAi: makeRng(streamSeed(seed, 'puzzle')), log: [], winner: null, puzzle,
  };
  puzzle.you.forEach((row, p) => row.forEach(id => {
    const inst = makeInst(id, 0); inst.playedBell = 3; state.board[p].push(inst);
  }));
  puzzle.foe.forEach((row, p) => row.forEach(id => {
    const inst = makeInst(id, 1); inst.playedBell = 3; state.board[p].push(inst);
  }));
  state.players[0].hand = puzzle.hand.map(id => makeInst(id, 0));
  return state;
}
