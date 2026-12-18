// Game flow and input: title, campaign, quick duel, puzzles, collection,
// the commit / reveal / transfer loop, drafts, keyboard, and the staged
// screenshot states (?shot=cover|title|victory|defeat) that render real
// game state through the same screens a player sees.
import { CARDS, CARD_BY_ID, STARTER_DECK, STARTER_OWNED } from './cards.js';
import { PLATFORMS } from './platforms.js';
import { RIVALS, RIVAL_BY_ID } from './rivals.js';
import { CHARMS } from './charms.js';
import { PUZZLES } from './puzzles.js';
import { createMatch, createPuzzleState, makeInst, aiCommit, revealCommits, aiTransfer,
  applyTransfer, startBell, matchResult, legalCommit, allTotals, BELLS } from './duel.js';
import { stationBackdrop } from './art.js';
import { ensureAudio, setMuted, isMuted, sfx } from './audio.js';
import { makeRng, streamSeed, shuffle } from './rng.js';
import * as view from './render.js';

const root = document.getElementById('app');
function freshProfile() {
  return { owned: STARTER_OWNED.slice(), deck: STARTER_DECK.slice(), charms: [],
    beaten: [], puzzlesSolved: [], difficulty: 'normal', reduceFlash: false, seedCounter: 11 };
}
function loadProfile() {
  try {
    const raw = localStorage.getItem('four-platforms-profile');
    if (raw) return { ...freshProfile(), ...JSON.parse(raw) };
  } catch (err) { /* storage unavailable: play in memory */ }
  return freshProfile();
}
function saveProfile() {
  try { localStorage.setItem('four-platforms-profile', JSON.stringify(app.profile)); }
  catch (err) { /* in-memory only */ }
}
const app = {
  screen: 'title', profile: loadProfile(), match: null, matchMode: 'campaign',
  picks: [], selectedUid: null, uiPhase: 'commit', message: '', hoverCard: null,
  totalsOverride: null, stagedUids: new Set(), shownUids: new Set(), flippingUid: null,
  transferSel: null, showTransferArrow: false, stampBurst: '', result: null, draft: null,
  prematch: null, puzzleIndex: 0, help: false, paused: false, muted: false, shot: null,
};
function render() {
  let screen = '';
  if (app.screen === 'title') screen = view.titleScreen(app);
  else if (app.screen === 'campaign') screen = view.campaignScreen(app);
  else if (app.screen === 'prematch') screen = view.prematchScreen(app);
  else if (app.screen === 'match') screen = view.matchScreen(app);
  else if (app.screen === 'result') screen = view.resultScreen(app);
  else if (app.screen === 'collection') screen = view.collectionScreen(app);
  else if (app.screen === 'puzzles') screen = view.puzzlesScreen(app);
  root.innerHTML = stationBackdrop() + screen +
    (app.help ? view.helpOverlay(app) : '') + (app.paused ? view.pauseOverlay(app) : '');
}
function nextSeed() { app.profile.seedCounter += 1; saveProfile(); return app.profile.seedCounter * 2654435761 % 100000; }
function randomPlatforms(seed) {
  return shuffle(PLATFORMS.map(p => p.id), makeRng(streamSeed(seed, 'platforms'))).slice(0, 4);
}
function openPrematch(rival, mode) {
  const seed = nextSeed();
  app.prematch = { rival, platforms: randomPlatforms(seed), mode, seed };
  app.screen = 'prematch';
  render();
}
function beginMatch() {
  const { rival, platforms, mode, seed } = app.prematch;
  app.matchMode = mode;
  app.match = createMatch({ seed, playerDeck: app.profile.deck, rival, platforms,
    charms: app.profile.charms, difficulty: app.profile.difficulty, mode });
  resetBellUi();
  app.screen = 'match';
  app.message = `${rival.name} waits across the platforms. Bell one: commit in secret.`;
  sfx.bell();
  render();
}
function resetBellUi() {
  app.picks = []; app.selectedUid = null; app.uiPhase = 'commit'; app.message = '';
  app.totalsOverride = null; app.stagedUids = new Set(); app.shownUids = new Set();
  app.flippingUid = null; app.transferSel = null; app.showTransferArrow = false;
  app.stampBurst = ''; app.hoverCard = null;
}
function startPuzzle(index) {
  app.puzzleIndex = index;
  app.matchMode = 'puzzle';
  app.match = createPuzzleState(PUZZLES[index]);
  resetBellUi();
  app.screen = 'match';
  app.message = PUZZLES[index].story + ' Hint: ' + PUZZLES[index].hint;
  render();
}
function ringBell() {
  const state = app.match;
  if (app.uiPhase !== 'commit') return;
  if (!legalCommit(state, 0, app.picks)) {
    app.message = 'Those commits break the lantern budget or a platform capacity.';
    render(); return;
  }
  // The rival chooses from the board and its own hand only: your committed
  // couriers are still in your hand, unseen, when the AI decides.
  const rivalPicks = state.mode === 'puzzle' ? [] : aiCommit(state);
  const before = allTotals(state);
  const events = revealCommits(state, app.picks, rivalPicks);
  app.picks = []; app.selectedUid = null;
  app.uiPhase = 'revealing';
  app.stagedUids = new Set(events.map(e => e.uid));
  app.shownUids = new Set();
  app.totalsOverride = before;
  app.message = 'The bell rings — couriers reveal in cost order.';
  sfx.bell();
  render();
  let i = 0;
  const step = () => {
    if (app.paused) { setTimeout(step, 300); return; }
    if (i >= events.length) {
      app.uiPhase = 'transfer';
      app.totalsOverride = null; app.flippingUid = null; app.stagedUids = new Set();
      app.showTransferArrow = true;
      app.message = state.players[0].transfersLeft > 0
        ? 'Transfer one courier to a neighbouring platform, or pass.' : 'No transfers left.';
      render();
      return;
    }
    const event = events[i++];
    app.shownUids.add(event.uid);
    app.flippingUid = event.uid;
    app.totalsOverride = event.totals;
    if (event.notes.length) app.message = event.notes.join(' ');
    else app.message = `${CARD_BY_ID[event.cardId].name} reveals on Platform ${event.platform + 1}.`;
    if (event.removed.length) { sfx.sendHome(); stamp('SENT HOME'); }
    else sfx.flip();
    const flipped = before[event.platform][0] > before[event.platform][1] !==
      event.totals[event.platform][0] > event.totals[event.platform][1];
    if (flipped && !event.removed.length) { sfx.stamp(); stamp('PLATFORM FLIPS'); }
    render();
    setTimeout(step, app.profile.reduceFlash ? 420 : 680);
  };
  setTimeout(step, 520);
}
function stamp(text) {
  if (app.profile.reduceFlash) return;
  app.stampBurst = text;
  setTimeout(() => { app.stampBurst = ''; if (app.screen === 'match') render(); }, 900);
}
function finishTransferPhase() {
  if (app.uiPhase !== 'transfer') return;
  app.uiPhase = 'between';
  const state = app.match;
  app.showTransferArrow = false;
  app.transferSel = null;
  if (state.mode !== 'puzzle') {
    const moved = aiTransfer(state);
    if (moved) { app.message = moved.note; sfx.transfer(); }
  }
  render();
  setTimeout(() => {
    if (state.mode === 'puzzle' || state.bell >= BELLS) finishMatch();
    else {
      startBell(state);
      resetBellUi();
      app.message = `Bell ${state.bell}. Lanterns: ${state.players[0].lanterns}. Commit in secret.`;
      sfx.bell();
      render();
    }
  }, app.match && app.message ? 750 : 250);
}
function finishMatch() {
  const state = app.match;
  app.result = matchResult(state);
  app.uiPhase = 'done';
  app.draft = null;
  if (app.result.winner === 0) {
    sfx.win();
    if (app.matchMode === 'campaign') {
      if (!app.profile.beaten.includes(state.rival.id)) app.profile.beaten.push(state.rival.id);
      const rng = makeRng(streamSeed(state.seed, 'draft'));
      const unowned = CARDS.filter(c => !app.profile.owned.includes(c.id));
      const pool = shuffle((unowned.length >= 3 ? unowned : CARDS).map(c => c.id), rng);
      const charmPool = shuffle(CHARMS.filter(c => !app.profile.charms.includes(c.id)).map(c => c.id), rng);
      app.draft = { step: 'card', cards: pool.slice(0, 3), charms: charmPool.slice(0, 3) };
    }
    if (app.matchMode === 'puzzle' && !app.profile.puzzlesSolved.includes(PUZZLES[app.puzzleIndex].id)) {
      app.profile.puzzlesSolved.push(PUZZLES[app.puzzleIndex].id);
    }
  } else sfx.lose();
  saveProfile();
  app.screen = 'result';
  render();
}
function tryCommit(platform) {
  const state = app.match;
  const pick = { uid: app.selectedUid, platform };
  const trial = [...app.picks.filter(p => p.uid !== app.selectedUid), pick];
  if (legalCommit(state, 0, trial)) {
    app.picks = trial;
    app.selectedUid = null;
    app.message = 'Committed face-down. Commit more, or ring the bell.';
    sfx.place();
  } else {
    app.message = 'That commit breaks your lantern budget or the platform capacity.';
  }
  render();
}
function tryTransfer(platform) {
  const state = app.match;
  const moved = applyTransfer(state, 0, app.transferSel, platform);
  if (!moved) {
    app.message = 'That courier cannot transfer there. Neighbouring platforms only; Swift jumps two.';
    render(); return;
  }
  app.transferSel = null;
  app.message = moved.note;
  sfx.transfer();
  if (state.players[0].transfersLeft > 0) { render(); return; }
  finishTransferPhase();
}
const actions = {
  'goto-title': () => { app.screen = 'title'; app.paused = false; app.help = false; render(); },
  'goto-campaign': () => { app.screen = 'campaign'; render(); },
  'goto-puzzles': () => { app.screen = 'puzzles'; render(); },
  'goto-collection': () => { app.screen = 'collection'; render(); },
  'quick': () => {
    const rng = makeRng(streamSeed(nextSeed(), 'quick'));
    openPrematch(RIVALS[Math.floor(rng() * RIVALS.length)], 'quick');
  },
  'prematch': el => openPrematch(RIVAL_BY_ID[el.dataset.rival], 'campaign'),
  'begin-match': () => beginMatch(),
  'start-puzzle': el => startPuzzle(Number(el.dataset.index)),
  'retry-puzzle': () => startPuzzle(app.puzzleIndex),
  'rematch': () => { if (app.prematch) { app.prematch.seed = nextSeed(); beginMatch(); } },
  'hand-card': el => {
    if (app.uiPhase !== 'commit') return;
    const uid = Number(el.dataset.uid);
    if (app.picks.some(p => p.uid === uid)) {
      app.picks = app.picks.filter(p => p.uid !== uid);
      app.message = 'Commit taken back.';
    } else {
      app.selectedUid = app.selectedUid === uid ? null : uid;
      sfx.pick();
    }
    render();
  },
  'uncommit': el => {
    app.picks = app.picks.filter(p => p.uid !== Number(el.dataset.uid));
    render();
  },
  'platform': el => {
    const platform = Number(el.dataset.platform);
    if (app.uiPhase === 'commit' && app.selectedUid) tryCommit(platform);
    else if (app.uiPhase === 'transfer' && app.transferSel) tryTransfer(platform);
  },
  'transfer-pick': el => {
    app.transferSel = app.transferSel === Number(el.dataset.uid) ? null : Number(el.dataset.uid);
    app.message = app.transferSel ? 'Now choose a neighbouring platform.' : '';
    sfx.pick();
    render();
  },
  'ring': () => ringBell(),
  'undo': () => { app.picks = []; app.selectedUid = null; render(); },
  'skip-transfer': () => finishTransferPhase(),
  'draft-card': el => {
    if (!app.profile.owned.includes(el.dataset.card)) app.profile.owned.push(el.dataset.card);
    app.draft.step = app.draft.charms.length ? 'charm' : 'done';
    if (app.draft.step === 'done') app.draft = null;
    saveProfile(); sfx.stamp(); render();
  },
  'draft-charm': el => {
    if (!app.profile.charms.includes(el.dataset.charm)) app.profile.charms.push(el.dataset.charm);
    app.draft = null;
    saveProfile(); sfx.stamp(); render();
  },
  'draft-skip': () => {
    if (app.draft && app.draft.step === 'card' && app.draft.charms.length) app.draft.step = 'charm';
    else app.draft = null;
    render();
  },
  'deck-add': el => {
    const id = el.dataset.card;
    if (app.profile.deck.length < 15 && app.profile.deck.filter(x => x === id).length < 2) {
      app.profile.deck.push(id); saveProfile(); sfx.place();
    }
    render();
  },
  'deck-remove': el => {
    app.profile.deck.splice(Number(el.dataset.index), 1);
    saveProfile(); render();
  },
  'help': () => { app.help = true; render(); },
  'close-overlay': () => { app.help = false; render(); },
  'pause': () => { app.paused = !app.paused; render(); },
  'mute': () => { app.muted = setMuted(!isMuted()); render(); },
};
root.addEventListener('click', event => {
  ensureAudio();
  if (event.target.closest('[data-stop]') && !event.target.closest('[data-action]')) return;
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = actions[el.dataset.action];
  if (action) action(el, event);
});
root.addEventListener('change', event => {
  const el = event.target.closest('[data-action-change]');
  if (!el) return;
  if (el.dataset.actionChange === 'difficulty') app.profile.difficulty = el.value;
  if (el.dataset.actionChange === 'reduce-flash') app.profile.reduceFlash = el.checked;
  saveProfile();
  render();
});
root.addEventListener('mouseover', event => {
  const el = event.target.closest('[data-action="hand-card"]');
  if (!el || app.screen !== 'match') return;
  const inst = app.match.players[0].hand.find(i => i.uid === Number(el.dataset.uid));
  if (inst && (!app.hoverCard || app.hoverCard.id !== inst.cardId)) {
    app.hoverCard = CARD_BY_ID[inst.cardId];
    render();
  }
});
document.addEventListener('keydown', event => {
  ensureAudio();
  const key = event.key.toLowerCase();
  if (key === 'h') { app.help = !app.help; render(); return; }
  if (key === 'p' && app.screen === 'match') { app.paused = !app.paused; render(); return; }
  if (key === 'm') { app.muted = setMuted(!isMuted()); render(); return; }
  if (app.screen !== 'match' || app.paused || app.help) return;
  if (key >= '1' && key <= '7' && app.uiPhase === 'commit') {
    const inst = app.match.players[0].hand[Number(key) - 1];
    if (inst) { app.selectedUid = inst.uid; render(); }
  } else if ('qwer'.includes(key)) {
    const platform = 'qwer'.indexOf(key);
    if (app.uiPhase === 'commit' && app.selectedUid) tryCommit(platform);
    else if (app.uiPhase === 'transfer' && app.transferSel) tryTransfer(platform);
  } else if (key === 'enter') {
    if (app.uiPhase === 'commit') ringBell();
    else if (app.uiPhase === 'transfer') finishTransferPhase();
  }
});
// ---- staged screenshot states: real state, same render code
function stagedMatch() {
  const rival = RIVAL_BY_ID.vera;
  const state = createMatch({ seed: 1, playerDeck: STARTER_DECK, rival,
    platforms: ['express', 'twinlamps', 'quiet', 'mirror'],
    charms: ['rainticket', 'oil', 'seal'], difficulty: 'normal', mode: 'campaign' });
  state.bell = 4;
  state.board = [[], [], [], []];
  const place = (id, owner, platform, opts = {}) => {
    const inst = makeInst(id, owner);
    inst.playedBell = opts.bell || 3;
    inst.transferred = !!opts.transferred;
    inst.bonus = opts.bonus || 0;
    inst.grown = opts.grown || 0;
    state.board[platform].push(inst);
    return inst;
  };
  place('sluice', 0, 0, { transferred: true });
  place('puddle', 0, 0, { transferred: true });
  place('gear', 1, 0); place('ticket', 1, 0);
  place('pip', 0, 1); place('cinder', 0, 1); place('hearth', 0, 1);
  place('umbrella', 1, 1); place('coal', 1, 1);
  const rose = place('rose', 0, 2, { bell: 4, grown: 1 });
  place('seed', 0, 2, { grown: 2 });
  place('kiln', 1, 2); place('blaze', 1, 2);
  place('conductor', 0, 3); place('archivist', 0, 3, { bonus: 2 });
  place('duchess', 1, 3, { transferred: true }); place('tide', 1, 3);
  state.players[0].hand = ['mother', 'canal', 'petal', 'engineer', 'orchard'].map(id => makeInst(id, 0));
  state.players[1].hand = ['ash', 'storm', 'vault', 'thorn', 'monsoon'].map(id => makeInst(id, 1));
  state.players[0].lanterns = 4;
  state.players[0].deck = STARTER_DECK.slice(0, 6);
  state.players[0].discard = [makeInst('cog', 0), makeInst('drizzle', 0)];
  state.log = ['Bell 4: the Midnight Rose flips on the Quiet Carriage.'];
  return { state, rose };
}
function stageShot(shot) {
  app.shot = shot;
  document.body.classList.add('shot');
  if (shot === 'title') {
    app.profile.beaten = ['mabel', 'otto', 'nils', 'petra', 'wren'];
    app.profile.puzzlesSolved = ['p1', 'p2', 'p3', 'p4'];
    app.profile.charms = ['rainticket', 'oil', 'seal'];
    app.profile.owned = CARDS.slice(0, 24).map(c => c.id);
    app.screen = 'title';
  } else if (shot === 'cover') {
    const { state, rose } = stagedMatch();
    app.match = state; app.matchMode = 'campaign';
    resetBellUi();
    app.uiPhase = 'transfer';
    app.flippingUid = rose.uid;
    app.showTransferArrow = true;
    app.message = 'Bell 4 reveal: the Midnight Rose flips — now transfer one courier and steal a platform.';
    app.screen = 'match';
  } else if (shot === 'victory' || shot === 'defeat') {
    app.profile.beaten = ['mabel', 'otto', 'nils', 'petra', 'wren'];
    app.profile.puzzlesSolved = ['p1', 'p2', 'p3', 'p4'];
    app.profile.charms = ['rainticket', 'oil', 'seal'];
    app.profile.owned = CARDS.slice(0, 24).map(c => c.id);
    const { state } = stagedMatch();
    if (shot === 'defeat') {
      state.rival = RIVAL_BY_ID.ashking;
      state.board[0].push(Object.assign(makeInst('mother', 1), { playedBell: 4 }));
      state.board[1].push(Object.assign(makeInst('furnace', 1), { playedBell: 4 }));
      state.board[3].push(Object.assign(makeInst('kiln', 1), { playedBell: 3 }));
    } else {
      state.board[0].push(Object.assign(makeInst('canal', 0), { playedBell: 4 }));
      state.board[3].push(Object.assign(makeInst('mother', 0), { playedBell: 5 }));
    }
    state.bell = 5;
    app.match = state; app.matchMode = 'campaign';
    app.result = matchResult(state);
    app.draft = shot === 'victory'
      ? { step: 'card', cards: ['mother', 'duchess', 'rose'], charms: ['satchel', 'vial', 'mirrorcharm'] }
      : null;
    app.screen = 'result';
  }
  render();
}
const params = new URLSearchParams(location.search);
if (params.get('shot')) stageShot(params.get('shot'));
else render();
