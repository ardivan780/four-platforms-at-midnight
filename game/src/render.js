// Every screen of the game as HTML builders: title, campaign map,
// pre-match, the match table, result and draft, collection, puzzles, help.
// main.js owns state and input; this file only turns state into markup.
import { CARDS, CARD_BY_ID, FAMILIES, RARITIES } from './cards.js';
import { PLATFORM_BY_ID } from './platforms.js';
import { LINES, RIVALS } from './rivals.js';
import { CHARM_BY_ID } from './charms.js';
import { PUZZLES } from './puzzles.js';
import { computePlatform, allTotals, platformWinners, cardOf, effectiveCost, commitCost } from './duel.js';
import { courierArt, rivalPortrait, platformScene, cardBackArt, stampIcon, lanternIcon, charmIcon, transferArrowSvg } from './art.js';

export const TITLE = 'FOUR PLATFORMS AT MIDNIGHT';
export const SUBTITLE = '36 couriers · 18 platform rules · 12 rival postmasters · 12 charms · 12 puzzles · 3 modes';
export function esc(text) {
  return String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export function cardHtml(card, opts = {}) {
  const f = FAMILIES[card.family], r = RARITIES[card.rarity];
  const power = opts.power !== undefined ? opts.power : card.power;
  const classes = ['card', 'family-' + card.family, 'rarity-' + card.rarity,
    opts.size ? 'card-' + opts.size : '', opts.selected ? 'selected' : '',
    opts.committed ? 'committed' : '', opts.flipping ? 'flipping' : '',
    opts.unaffordable ? 'unaffordable' : '', opts.silhouette ? 'silhouette' : ''].join(' ');
  const attrs = opts.attrs || '';
  if (opts.size === 'mini') {
    return `<div class="${classes}" ${attrs} title="${esc(card.name)} — ${esc(card.text)}">
      <div class="mini-art shape-${f.shape}">${courierArt(card, true)}</div>
      <div class="mini-cost">${card.cost}</div>
      <div class="mini-power">${power}</div>
      <div class="mini-name">${esc(card.name)}</div>
      <div class="mini-stamp">${stampIcon(card.family, 15)}</div>
    </div>`;
  }
  return `<div class="${classes}" ${attrs} style="--trim:${r.trim}">
    <div class="card-head">
      <div class="cost-badge" title="Lantern cost">${opts.cost !== undefined ? opts.cost : card.cost}</div>
      <div class="card-name">${esc(card.name)}</div>
      <div class="rarity-gem" title="${r.name}" style="background:${r.gem}"></div>
    </div>
    <div class="card-art shape-${f.shape}">${courierArt(card)}
      <div class="family-tag">${stampIcon(card.family, 17)} ${f.name}</div>
    </div>
    <div class="card-text">${esc(card.text)}</div>
    <div class="card-foot">
      <span class="rarity-name">${r.name}</span>
      <div class="power-badge" title="Power">${power}</div>
    </div>
  </div>`;
}
export function cardBackHtml(count) {
  return `<div class="opp-backs" title="Rival hand">
    ${Array.from({ length: Math.min(count, 7) }, (_, i) =>
      `<div class="card-back" style="--i:${i}">${cardBackArt()}</div>`).join('')}
    <div class="opp-count">${count} in hand</div>
  </div>`;
}
function charmRow(charms) {
  if (!charms.length) return '<div class="charm-row empty">No charms yet — win campaign duels to draft them.</div>';
  return `<div class="charm-row">${charms.map(id => {
    const charm = CHARM_BY_ID[id];
    return `<div class="charm-chip" title="${esc(charm.name)}: ${esc(charm.text)}">${charmIcon(charm, 30)}<span>${esc(charm.name)}</span></div>`;
  }).join('')}</div>`;
}
function bellTrack(state) {
  return `<div class="bell-track" title="Bell ${state.bell} of 5">${[1, 2, 3, 4, 5].map(n =>
    `<span class="bell-pip ${n < state.bell ? 'done' : n === state.bell ? 'now' : ''}">${n}</span>`).join('')}
    <span class="bell-label">BELL ${state.bell} / 5</span></div>`;
}
function platformColumn(app, p) {
  const state = app.match;
  const rule = PLATFORM_BY_ID[state.platforms[p]];
  const computed = computePlatform(state, p);
  const totals = app.totalsOverride ? app.totalsOverride[p] : computed.totals;
  const winner = totals[0] > totals[1] ? 0 : totals[1] > totals[0] ? 1 : -1;
  const staged = app.stagedUids || new Set();
  const shown = app.shownUids || new Set();
  const row = side => state.board[p].filter(i => i.owner === side).map(inst => {
    const card = cardOf(inst);
    if (staged.has(inst.uid) && !shown.has(inst.uid)) {
      return `<div class="card card-mini face-down">${cardBackArt()}</div>`;
    }
    const flipping = app.flippingUid === inst.uid;
    const selectable = app.uiPhase === 'transfer' && side === 0;
    return cardHtml(card, {
      size: 'mini', power: computed.powers.get(inst.uid) ?? card.power, flipping,
      selected: app.transferSel === inst.uid,
      attrs: selectable ? `data-action="transfer-pick" data-uid="${inst.uid}" role="button"` : '',
    });
  }).join('') || '<div class="empty-row">empty</div>';
  const committedHere = app.picks.filter(pk => pk.platform === p);
  const committedHtml = committedHere.map(pk => {
    const inst = state.players[0].hand.find(i => i.uid === pk.uid);
    return inst ? `<div class="committed-chip" data-action="uncommit" data-uid="${pk.uid}" title="Click to take back">
      ${stampIcon(cardOf(inst).family, 16)} ${esc(cardOf(inst).name)} <b>${cardOf(inst).cost}</b></div>` : '';
  }).join('');
  const targetable = (app.uiPhase === 'commit' && app.selectedUid) ||
    (app.uiPhase === 'transfer' && app.transferSel);
  return `<section class="platform ${winner === 0 ? 'winning' : winner === 1 ? 'losing' : ''} ${targetable ? 'targetable' : ''}"
      style="--glow:${rule.glow}" data-action="platform" data-platform="${p}">
    <div class="platform-scene">${platformScene(rule, p)}
      <div class="platform-title"><span class="platform-num">${p + 1}</span> ${esc(rule.name)}</div>
    </div>
    <div class="platform-rule">${esc(rule.desc)}</div>
    <div class="board-row rival-row">${row(1)}</div>
    <div class="platform-totals">
      <span class="total mine ${winner === 0 ? 'ahead' : ''}">${totals[0]}</span>
      <span class="total-vs">${winner === 0 ? 'YOURS' : winner === 1 ? 'THEIRS' : 'TIED'}</span>
      <span class="total theirs ${winner === 1 ? 'ahead' : ''}">${totals[1]}</span>
    </div>
    <div class="board-row mine-row">${row(0)}</div>
    <div class="committed-row">${committedHtml}</div>
    <div class="platform-key">${'QWER'[p]}</div>
  </section>`;
}
export function matchScreen(app) {
  const state = app.match;
  const rival = state.rival;
  const totals = app.totalsOverride || allTotals(state);
  const wins = [0, 0];
  totals.forEach(([a, b]) => { if (a > b) wins[0]++; else if (b > a) wins[1]++; });
  const power = [0, 1].map(s => totals.reduce((sum, t) => sum + t[s], 0));
  const spent = app.picks.length ? commitCost(state, 0, app.picks) : 0;
  const lanternsLeft = state.players[0].lanterns - spent;
  const hand = state.players[0].hand.map((inst, i) => {
    const card = cardOf(inst);
    const committed = app.picks.some(pk => pk.uid === inst.uid);
    return cardHtml(card, {
      size: 'hand', cost: effectiveCost(state, 0, card),
      selected: app.selectedUid === inst.uid, committed,
      unaffordable: !committed && effectiveCost(state, 0, card) > lanternsLeft,
      attrs: `data-action="hand-card" data-uid="${inst.uid}" data-index="${i}" role="button" tabindex="0"`,
    });
  }).join('');
  const phaseText = app.uiPhase === 'commit'
    ? (app.selectedUid ? 'Now choose a platform for that courier.' :
      'Commit couriers face-down, then ring the bell. Your rival commits in secret too.')
    : app.uiPhase === 'revealing' ? 'The bell rings — couriers reveal in cost order.'
    : app.uiPhase === 'transfer' ? 'Transfer one courier to a neighbouring platform, or pass.'
    : '';
  return `<div class="screen match-screen">
    <header class="match-top">
      <div class="rival-chip">
        ${rival ? rivalPortrait(rival, 62) : ''}
        <div><div class="rival-name">${rival ? esc(rival.name) : 'Puzzle Platform'}</div>
        <div class="rival-title">${rival ? esc(rival.title) : 'Flip the result in one bell'}</div></div>
      </div>
      ${cardBackHtml(state.players[1].hand.length)}
      <div class="score-chip" title="Platforms currently won, and total power">
        <div class="score-main">${wins[0]} — ${wins[1]}</div>
        <div class="score-sub">PLATFORMS · POWER ${power[0]} : ${power[1]}</div>
      </div>
      ${bellTrack(state)}
      <div class="top-buttons">
        <button data-action="help" title="How to play (H)">?</button>
        <button data-action="pause" title="Pause (P)">II</button>
        <button data-action="mute" title="Mute (M)">${app.muted ? 'Sound off' : 'Sound on'}</button>
      </div>
    </header>
    ${charmRow(state.charms)}
    <main class="platforms">${[0, 1, 2, 3].map(p => platformColumn(app, p)).join('')}
      ${app.showTransferArrow ? transferArrowSvg() : ''}
      ${app.stampBurst ? `<div class="stamp-burst">${esc(app.stampBurst)}</div>` : ''}
    </main>
    <footer class="match-bottom">
      <div class="lantern-box">
        <div class="lantern-row">${Array.from({ length: Math.max(state.players[0].lanterns, 1) }, (_, i) =>
          lanternIcon(i < lanternsLeft, 26)).join('')}</div>
        <div class="lantern-label">${lanternsLeft} lantern${lanternsLeft === 1 ? '' : 's'} to spend</div>
        <div class="pile-label">Deck ${state.players[0].deck.length} · Discard ${state.players[0].discard.length}</div>
      </div>
      <div class="hand-fan" data-count="${state.players[0].hand.length}">${hand || '<div class="empty-hand">Hand empty — ring the bell.</div>'}</div>
      <div class="action-box">
        <div class="phase-text">${esc(app.message || phaseText)}</div>
        ${app.uiPhase === 'commit' ? `
          <button class="big-button bell-button" data-action="ring">RING THE BELL</button>
          <button class="small-button" data-action="undo" ${app.picks.length ? '' : 'disabled'}>Take back commits</button>` : ''}
        ${app.uiPhase === 'transfer' ? `
          <button class="big-button" data-action="skip-transfer">${state.players[0].transfersLeft > 0 ? 'No transfer — next bell' : 'Next bell'}</button>
          <div class="transfer-note">${state.players[0].transfersLeft} transfer${state.players[0].transfersLeft === 1 ? '' : 's'} left</div>` : ''}
        ${app.uiPhase === 'revealing' ? '<div class="revealing-note">Revealing…</div>' : ''}
      </div>
    </footer>
    ${app.hoverCard ? `<div class="hover-preview">${cardHtml(app.hoverCard, { size: 'large' })}</div>` : ''}
    <div class="log-ticker">${esc(state.log[state.log.length - 1] || '')}</div>
  </div>`;
}
export function titleScreen(app) {
  const profile = app.profile;
  const beaten = profile.beaten.length;
  const sample = ['mother', 'duchess', 'abacus', 'rose'].map(id => CARD_BY_ID[id]);
  return `<div class="screen title-screen">
    <div class="title-hero">
      <div class="title-kicker">A NIGHT-MAIL CARD DUEL</div>
      <h1 class="game-title">FOUR PLATFORMS<br>AT MIDNIGHT</h1>
      <div class="title-sub">${SUBTITLE}</div>
      <p class="title-blurb">Two postmasters. Four station platforms. Five bells.
        Commit couriers in secret, reveal them together, then transfer one courier
        to a neighbouring platform and steal the night.</p>
      <div class="mode-buttons">
        <button class="big-button mode" data-action="goto-campaign">CAMPAIGN<span>12 rival postmasters · ${beaten} beaten</span></button>
        <button class="big-button mode" data-action="quick">QUICK DUEL<span>a seeded rival and platforms</span></button>
        <button class="big-button mode" data-action="goto-puzzles">PUZZLE PLATFORMS<span>12 one-bell endgames · ${profile.puzzlesSolved.length} solved</span></button>
      </div>
      <div class="title-row">
        <button class="small-button" data-action="goto-collection">Collection &amp; deck (${profile.owned.length}/36)</button>
        <button class="small-button" data-action="help">How to play</button>
        <label class="difficulty">Rival strength
          <select data-action-change="difficulty">
            ${['easy', 'normal', 'hard'].map(d =>
              `<option value="${d}" ${profile.difficulty === d ? 'selected' : ''}>${d[0].toUpperCase() + d.slice(1)}</option>`).join('')}
          </select></label>
        <label class="difficulty"><input type="checkbox" data-action-change="reduce-flash" ${profile.reduceFlash ? 'checked' : ''}> Reduce flash</label>
      </div>
      ${charmRow(profile.charms)}
    </div>
    <div class="title-side">
      <div class="legendary-fan">${sample.map((card, i) =>
        `<div class="fan-card" style="--r:${(i - 1.5) * 2.6}deg">${cardHtml(card, { size: 'hand' })}</div>`).join('')}</div>
      <div class="lines-preview">${LINES.map(line => `
        <div class="line-preview" style="--line:${line.color}">
          <div class="line-name">${esc(line.name)}</div>
          <div class="line-portraits">${RIVALS.filter(r => r.line === line.id).map(r =>
            `<div class="line-portrait ${profile.beaten.includes(r.id) ? 'beaten' : ''}" title="${esc(r.name)}">${rivalPortrait(r, 54)}</div>`).join('')}</div>
        </div>`).join('')}
      </div>
    </div>
  </div>`;
}
export function campaignScreen(app) {
  const profile = app.profile;
  return `<div class="screen menu-screen">
    <header class="menu-head"><button class="small-button" data-action="goto-title">Back</button>
      <h2>The Campaign</h2><div class="menu-sub">Beat a rival to unlock the next on their line. Wins draft a courier and a charm.</div></header>
    <div class="campaign-lines">${LINES.map(line => `
      <section class="campaign-line" style="--line:${line.color}">
        <h3>${esc(line.name)}</h3>
        ${RIVALS.filter(r => r.line === line.id).map((rival, i, arr) => {
          const unlocked = i === 0 || profile.beaten.includes(arr[i - 1].id) || profile.beaten.includes(rival.id);
          const beaten = profile.beaten.includes(rival.id);
          return `<button class="rival-card ${beaten ? 'beaten' : ''}" data-action="prematch" data-rival="${rival.id}" ${unlocked ? '' : 'disabled'}>
            ${rivalPortrait(rival, 76)}
            <span class="rival-card-text"><b>${esc(rival.name)}${rival.tier === 3 ? ' · BOSS' : ''}</b>
            <i>${esc(rival.title)}</i><span>${unlocked ? esc(rival.tell) : 'Beat the previous postmaster to unlock.'}</span></span>
            <span class="rival-state">${beaten ? 'BEATEN' : unlocked ? 'DUEL' : 'LOCKED'}</span>
          </button>`;
        }).join('')}
      </section>`).join('')}
    </div>
  </div>`;
}
export function prematchScreen(app) {
  const { rival, platforms, mode } = app.prematch;
  return `<div class="screen menu-screen prematch-screen">
    <header class="menu-head"><button class="small-button" data-action="goto-title">Back</button>
      <h2>${mode === 'quick' ? 'Quick Duel' : 'Campaign Duel'}</h2></header>
    <div class="prematch-grid">
      <section class="prematch-rival">
        ${rivalPortrait(rival, 190)}
        <h3>${esc(rival.name)}</h3>
        <div class="rival-title">${esc(rival.title)}</div>
        <p class="tell"><b>The tell:</b> ${esc(rival.tell)}</p>
        ${rival.boss ? `<p class="boss-rule">${esc(rival.boss.text)}</p>` : ''}
        <p class="prematch-note">Your deck: ${app.profile.deck.length} couriers · Charms: ${app.profile.charms.length} · Strength: ${app.profile.difficulty}</p>
        <button class="big-button bell-button" data-action="begin-match">BEGIN — BELL ONE</button>
      </section>
      <section class="prematch-platforms">
        <h3>Tonight's four platforms</h3>
        ${platforms.map((id, p) => {
          const rule = PLATFORM_BY_ID[id];
          return `<div class="prematch-platform"><div class="prematch-scene">${platformScene(rule, p)}</div>
            <div><b>${p + 1}. ${esc(rule.name)}</b><p>${esc(rule.desc)}</p></div></div>`;
        }).join('')}
        <p class="prematch-note">Win more platforms after five bells. Ties break on total power, then Platform Four.</p>
      </section>
    </div>
  </div>`;
}
function marginsHtml(state, result) {
  return `<div class="margins">${result.totals.map((t, p) => {
    const rule = PLATFORM_BY_ID[state.platforms[p]];
    const winner = t[0] > t[1] ? 0 : t[1] > t[0] ? 1 : -1;
    return `<div class="margin-card ${winner === 0 ? 'won' : winner === 1 ? 'lost' : ''}" style="--glow:${rule.glow}">
      <div class="margin-scene">${platformScene(rule, p)}</div>
      <div class="margin-name">${p + 1}. ${esc(rule.name)}</div>
      <div class="margin-score">${t[0]} — ${t[1]}</div>
      <div class="margin-verdict">${winner === 0 ? 'YOURS by ' + (t[0] - t[1]) : winner === 1 ? 'THEIRS by ' + (t[1] - t[0]) : 'TIED'}</div>
    </div>`;
  }).join('')}</div>`;
}
function decidedHtml(app, state, result) {
  const rows = result.totals.map((t, p) => {
    const rule = PLATFORM_BY_ID[state.platforms[p]];
    const mine = state.board[p].filter(i => i.owner === 0).length;
    const theirs = state.board[p].filter(i => i.owner === 1).length;
    const verdict = t[0] > t[1] ? 'YOURS by ' + (t[0] - t[1])
      : t[1] > t[0] ? 'THEIRS by ' + (t[1] - t[0]) : 'TIED';
    return `<div class="decided-row">
      <span class="decided-name">${p + 1}. ${esc(rule.name)}</span>
      <span class="decided-rule">${esc(rule.desc)}</span>
      <span class="decided-count">${mine} v ${theirs} couriers</span>
      <span class="decided-score">${t[0]} — ${t[1]}</span>
      <span class="decided-verdict ${t[0] > t[1] ? 'won' : t[1] > t[0] ? 'lost' : ''}">${verdict}</span>
    </div>`;
  }).join('');
  let swing = null;
  result.totals.forEach((t, p) => {
    if (t[0] <= t[1] && (!swing || t[1] - t[0] < swing.gap)) {
      swing = { p, gap: t[1] - t[0], rule: PLATFORM_BY_ID[state.platforms[p]] };
    }
  });
  const swingText = swing
    ? (swing.gap === 0
      ? `Platform ${swing.p + 1} (${esc(swing.rule.name)}) finished tied — one transferred courier flips it next time.`
      : `Closest swing: Platform ${swing.p + 1} (${esc(swing.rule.name)}) was ${swing.gap} power short — one transfer or one bigger courier flips it.`)
    : 'Every platform finished yours — the margin was built bell by bell.';
  const profile = app.profile;
  const charms = state.charms.length
    ? state.charms.map(id => esc(CHARM_BY_ID[id].name)).join(' · ')
    : 'No charms carried';
  return `<section class="decided-panel">
    <div class="decided-main">
      <h3>What decided it</h3>
      ${rows}
    </div>
    <div class="decided-side">
      <h3>The swing</h3>
      <p>${swingText}</p>
      ${state.rival && state.rival.boss ? `<p class="decided-boss">${esc(state.rival.boss.text)}</p>` : ''}
      <div class="decided-progress">
        <span>Campaign <b>${profile.beaten.length}/12</b> rivals beaten</span>
        <span>Puzzles <b>${profile.puzzlesSolved.length}/12</b> solved</span>
        <span>Collection <b>${profile.owned.length}/36</b> couriers</span>
        <span>Charms carried: <b>${charms}</b></span>
      </div>
    </div>
  </section>`;
}
export function resultScreen(app) {
  const state = app.match;
  const result = app.result;
  const won = result.winner === 0;
  const draft = app.draft;
  let draftHtml = '';
  if (draft && draft.step === 'card') {
    draftHtml = `<div class="draft-box"><h3>Draft a courier for your collection</h3>
      <div class="draft-cards">${draft.cards.map(id =>
        cardHtml(CARD_BY_ID[id], { size: 'draft', attrs: `data-action="draft-card" data-card="${id}" role="button"` })).join('')}</div>
      <button class="small-button" data-action="draft-skip">Skip the draft</button></div>`;
  } else if (draft && draft.step === 'charm') {
    draftHtml = `<div class="draft-box"><h3>Choose a charm to carry</h3>
      <div class="draft-charms">${draft.charms.map(id => {
        const charm = CHARM_BY_ID[id];
        return `<button class="draft-charm" data-action="draft-charm" data-charm="${id}">
          ${charmIcon(charm, 54)}<b>${esc(charm.name)}</b><span>${esc(charm.text)}</span></button>`;
      }).join('')}</div>
      <button class="small-button" data-action="draft-skip">Skip the charm</button></div>`;
  }
  return `<div class="screen result-screen ${won ? 'victory' : 'defeat'}">
    <div class="result-head">
      ${state.rival ? rivalPortrait(state.rival, 120) : ''}
      <div class="result-head-text">
        <h2 class="result-title">${won ? 'VICTORY' : result.winner === 1 ? 'DEFEAT' : 'A TIE AT MIDNIGHT'}</h2>
        <div class="result-sub">${state.rival ? esc(state.rival.name) + ' · ' : ''}Platforms ${result.wins[0]} — ${result.wins[1]} · Power ${result.power[0]} : ${result.power[1]}</div>
        <p class="result-reason">${esc(result.reason)}</p>
      </div>
    </div>
    ${marginsHtml(state, result)}
    ${state.rival && !draft ? `<p class="result-flavour">${won
      ? esc(state.rival.name) + ' stamps your ticket and bows. The night post is yours.'
      : esc(state.rival.name) + ' keeps the platforms tonight. ' + esc(state.rival.tell)}</p>` : ''}
    ${draftHtml}
    ${draft ? '' : decidedHtml(app, state, result)}
    <div class="result-buttons">
      ${app.matchMode === 'campaign' && won && !draft ? '<button class="big-button" data-action="goto-campaign">Campaign map</button>' : ''}
      ${app.matchMode === 'puzzle' ? `<button class="big-button" data-action="retry-puzzle">${won ? 'Play it again' : 'Try again'}</button>
        <button class="small-button" data-action="goto-puzzles">All puzzles</button>` : ''}
      ${app.matchMode !== 'puzzle' ? `<button class="small-button" data-action="rematch">Rematch</button>
        <button class="small-button" data-action="goto-title">Title screen</button>` : ''}
    </div>
  </div>`;
}
export function collectionScreen(app) {
  const profile = app.profile;
  const counts = {};
  profile.deck.forEach(id => { counts[id] = (counts[id] || 0) + 1; });
  const curve = [1, 2, 3, 4, 5].map(cost => profile.deck.filter(id => CARD_BY_ID[id].cost === cost).length);
  return `<div class="screen menu-screen collection-screen">
    <header class="menu-head"><button class="small-button" data-action="goto-title">Back</button>
      <h2>Collection &amp; Deck</h2>
      <div class="menu-sub">Deck ${profile.deck.length}/15 · at most 2 copies · curve ${curve.join(' / ')}.
      ${profile.deck.length === 15 ? 'Remove a courier before adding another.' : 'Add couriers until the deck holds 15.'}</div></header>
    <div class="deck-strip">${profile.deck.map((id, i) =>
      `<button class="deck-chip family-${CARD_BY_ID[id].family}" data-action="deck-remove" data-index="${i}" title="Remove">
        ${stampIcon(CARD_BY_ID[id].family, 15)} ${esc(CARD_BY_ID[id].name)} <b>${CARD_BY_ID[id].cost}</b></button>`).join('')}</div>
    <div class="collection-grid">${CARDS.map(card => {
      const owned = profile.owned.includes(card.id);
      const inDeck = counts[card.id] || 0;
      return `<div class="collection-cell">
        ${cardHtml(card, { size: 'hand', silhouette: !owned })}
        ${owned
          ? `<button class="small-button" data-action="deck-add" data-card="${card.id}"
              ${profile.deck.length >= 15 || inDeck >= 2 ? 'disabled' : ''}>Add to deck (${inDeck}/2)</button>`
          : `<div class="unlock-note">Locked — draft it after a campaign win.</div>`}
      </div>`;
    }).join('')}</div>
  </div>`;
}
export function puzzlesScreen(app) {
  return `<div class="screen menu-screen">
    <header class="menu-head"><button class="small-button" data-action="goto-title">Back</button>
      <h2>Puzzle Platforms</h2><div class="menu-sub">One bell, one transfer, flip the result. The rival plays no new cards.</div></header>
    <div class="puzzle-grid">${PUZZLES.map((puzzle, i) => `
      <button class="puzzle-card ${app.profile.puzzlesSolved.includes(puzzle.id) ? 'solved' : ''}"
        data-action="start-puzzle" data-index="${i}">
        <b>${i + 1}. ${esc(puzzle.name)}</b><span>${esc(puzzle.story)}</span>
        <i>${app.profile.puzzlesSolved.includes(puzzle.id) ? 'SOLVED' : puzzle.lanterns + ' lanterns · ' + puzzle.hand.length + ' couriers in hand'}</i>
      </button>`).join('')}
    </div>
  </div>`;
}
export function helpOverlay(app) {
  const sample = CARD_BY_ID.rose;
  return `<div class="overlay" data-action="close-overlay">
    <div class="help-box" data-stop="1">
      <h2>How to play</h2>
      <div class="help-grid">
        <div>
          <p><b>The duel.</b> You and a rival postmaster contest 4 platforms over 5 bells.
          Win more platforms to win the night; ties break on total power, then Platform Four.</p>
          <p><b>Commit in secret.</b> Each bell you get lanterns equal to the bell number.
          Click couriers in hand, then a platform, to commit them face-down within your lanterns.
          Your rival commits at the same time, blind to your choices. Ring the bell to reveal:
          couriers flip in cost order and their effects resolve as they land.</p>
          <p><b>Transfer.</b> After the reveal, each side may move one courier to a neighbouring
          platform. Swift couriers may jump two. Transfers flip platforms that power alone cannot.</p>
          <p><b>Reading a courier.</b> Top-left is lantern cost, bottom-right is power.
          Family shows by colour, window shape and stamp: Ember triangle, Rain arch,
          Brass hexagon, Bloom circle. Rarity is the trim and gem.</p>
          <p><b>Keys.</b> 1–7 select a courier, Q W E R choose a platform, Enter rings the bell,
          H help, P pause, M mute.</p>
          <button class="big-button" data-action="close-overlay">Back to the station</button>
        </div>
        <div class="help-art">${cardHtml(sample, { size: 'large' })}${transferArrowSvg()}
          <div class="help-caption">Commit, reveal, then transfer — the arrow is where games turn.</div></div>
      </div>
    </div>
  </div>`;
}
export function pauseOverlay(app) {
  return `<div class="overlay"><div class="help-box pause-box">
    <h2>Paused</h2>
    <p>The station clock holds its breath.</p>
    <button class="big-button" data-action="pause">Resume</button>
    <button class="small-button" data-action="help">How to play</button>
    <button class="small-button" data-action="goto-title">Abandon duel — title screen</button>
  </div></div>`;
}
