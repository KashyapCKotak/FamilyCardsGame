/**
 * 7-8 (Saat-Aath, 2P) & 2-3-5 (Do-Teen-Paanch, 3P) Engine
 * Exact 30-card deck, Optional 7♥/7♠ Permanent High-Trump Variant,
 * Patti Kheench (Card Pulling) between rounds, and Easy/Medium/Hard AI.
 */
window.SaatDoEngine = (() => {
  const { SUITS, SUIT_NAMES, shuffle, sortStandardHand, nextSeat } = window.GameCommon;

  const RANK_VAL_30 = { '7': 7, '8': 8, '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14 };

  function make30Deck() {
    const deck = [];
    for (const s of ['S', 'H', 'D', 'C']) {
      const ranks = (s === 'S' || s === 'H')
        ? ['A', 'K', 'Q', 'J', '10', '9', '8', '7']
        : ['A', 'K', 'Q', 'J', '10', '9', '8'];
      for (const r of ranks) {
        deck.push({ id: `sd_${s}_${r}`, suit: s, rank: r, value: RANK_VAL_30[r] });
      }
    }
    return deck;
  }

  function isPermHighTrump(card, highTrump7) {
    return highTrump7 && card.rank === '7' && (card.suit === 'H' || card.suit === 'S');
  }

  function getCardPower(card, ledSuit, trumpSuit, highTrump7) {
    if (highTrump7 && card.rank === '7' && card.suit === 'H') return 3002;
    if (highTrump7 && card.rank === '7' && card.suit === 'S') return 3001;
    if (trumpSuit && card.suit === trumpSuit) return 2000 + card.value;
    if (card.suit === ledSuit) return 1000 + card.value;
    return card.value;
  }

  function evaluateTrick(trick, ledSuit, trumpSuit, highTrump7) {
    let best = trick[0];
    let bestP = getCardPower(best.card, ledSuit, trumpSuit, highTrump7);
    for (let i = 1; i < trick.length; i++) {
      const p = getCardPower(trick[i].card, ledSuit, trumpSuit, highTrump7);
      if (p > bestP) {
        best = trick[i];
        bestP = p;
      }
    }
    return best.playerIdx;
  }

  function getPlayableItems(state, pIdx) {
    const items = [];
    state.hands[pIdx].forEach((c) => items.push({ source: 'hand', slot: -1, card: c }));
    if (state.mode === '7-8') {
      state.tableUp[pIdx].forEach((c, slot) => {
        if (c) items.push({ source: 'table', slot, card: c });
      });
    }
    if (!state.ledSuit) return items;

    const matching = items.filter((it) => {
      if (state.options.highTrump7 && state.ledSuit === state.trumpSuit && isPermHighTrump(it.card, true)) {
        return true;
      }
      return it.card.suit === state.ledSuit;
    });
    return matching.length > 0 ? matching : items;
  }

  function createGame(players, options = {}) {
    const mode = options.mode || (players.length === 2 ? '7-8' : '2-3-5');
    const n = mode === '7-8' ? 2 : 3;
    if (players.length !== n) throw new Error(`${mode} requires ${n} players.`);

    const state = {
      gameId: mode === '7-8' ? 'saat_aath' : 'do_teen_paanch',
      mode,
      options: {
        highTrump7: !!options.highTrump7,
        pattiKheench: options.pattiKheench !== false,
        totalRounds: Number(options.totalRounds ?? (mode === '7-8' ? 4 : 6))
      },
      players: players.map((p, idx) => ({ ...p, seatIdx: idx, score: 0, target: 0, tricksWon: 0, lastDiff: 0 })),
      dealerIdx: Number(options.dealerIdx ?? 0) % n,
      round: 1,
      hands: Array.from({ length: n }, () => []),
      tableDown: Array.from({ length: n }, () => []),
      tableUp: Array.from({ length: n }, () => []),
      remainingDeck: [],
      trumpSuit: null,
      trumpCallerIdx: 0,
      turnIdx: 0,
      phase: 'CHOOSE_TRUMP', // CHOOSE_TRUMP | PULL_INSPECT | PULL_RETURN | PLAY | TRICK_PAUSE | ROUND_END | MATCH_END
      trick: [],
      ledSuit: null,
      lastTrickWinner: null,
      pullQueue: [],
      activePull: null,
      lastLog: '',
      roundHistory: [],
      lastEvent: null
    };

    startRound(state, null);
    return state;
  }

  function assignTargets(state) {
    const n = state.players.length;
    if (state.mode === '7-8') {
      const nonDealer = nextSeat(state.dealerIdx, 2, 1);
      state.players[nonDealer].target = 8;
      state.players[state.dealerIdx].target = 7;
      state.trumpCallerIdx = nonDealer;
    } else {
      // 2-3-5: player to dealer's right = 5 (caller), third = 3, dealer = 2
      const caller = nextSeat(state.dealerIdx, 3, -1);
      const third = nextSeat(state.dealerIdx, 3, 1);
      state.players[caller].target = 5;
      state.players[third].target = 3;
      state.players[state.dealerIdx].target = 2;
      state.trumpCallerIdx = caller;
    }
  }

  function startRound(state, prevDiffs) {
    const n = state.players.length;
    assignTargets(state);
    state.players.forEach((p) => { p.tricksWon = 0; });
    state.trick = [];
    state.ledSuit = null;
    state.lastTrickWinner = null;
    state.trumpSuit = null;

    const deck = shuffle(make30Deck());
    state.hands = Array.from({ length: n }, () => []);
    state.tableDown = Array.from({ length: n }, () => []);
    state.tableUp = Array.from({ length: n }, () => []);

    // Deal first 5 cards to each player for Trump Selection
    for (let r = 0; r < 5; r++) {
      for (let i = 0; i < n; i++) state.hands[i].push(deck.pop());
    }
    state.hands = state.hands.map(sortStandardHand);
    state.remainingDeck = deck;

    // Prepare Patti Kheench queue from prevDiffs if enabled
    state.pullQueue = [];
    state.activePull = null;
    if (prevDiffs && state.options.pattiKheench) {
      const surplus = prevDiffs.map((d, i) => ({ idx: i, amt: d })).filter((x) => x.amt > 0);
      const deficit = prevDiffs.map((d, i) => ({ idx: i, amt: -d })).filter((x) => x.amt > 0);
      let sI = 0, dI = 0;
      while (sI < surplus.length && dI < deficit.length) {
        const take = Math.min(surplus[sI].amt, deficit[dI].amt);
        for (let k = 0; k < take; k++) {
          state.pullQueue.push({ fromIdx: surplus[sI].idx, toIdx: deficit[dI].idx });
        }
        surplus[sI].amt -= take;
        deficit[dI].amt -= take;
        if (surplus[sI].amt === 0) sI++;
        if (deficit[dI].amt === 0) dI++;
      }
    }

    state.turnIdx = state.trumpCallerIdx;
    state.phase = 'CHOOSE_TRUMP';
    state.lastLog = `Round ${state.round}: ${state.players[state.trumpCallerIdx].name} (Target ${state.players[state.trumpCallerIdx].target}) chooses Hukum (Trump).`;
  }

  function finishDealingRest(state) {
    const n = state.players.length;
    if (state.mode === '7-8') {
      for (let slot = 0; slot < 5; slot++) {
        for (let i = 0; i < 2; i++) state.tableDown[i].push(state.remainingDeck.pop());
      }
      for (let slot = 0; slot < 5; slot++) {
        for (let i = 0; i < 2; i++) state.tableUp[i].push(state.remainingDeck.pop());
      }
    } else {
      // 2-3-5: deal 3 + 2 more cards to hand (total 10)
      while (state.remainingDeck.length > 0) {
        for (let i = 0; i < n && state.remainingDeck.length > 0; i++) {
          state.hands[i].push(state.remainingDeck.pop());
        }
      }
      state.hands = state.hands.map(sortStandardHand);
    }

    if (state.pullQueue.length > 0) {
      beginNextPull(state);
    } else {
      state.turnIdx = state.trumpCallerIdx;
      state.phase = 'PLAY';
      state.lastLog = `Hukum is ${SUIT_NAMES[state.trumpSuit]}! ${state.players[state.trumpCallerIdx].name} leads.`;
    }
  }

  function beginNextPull(state) {
    if (state.pullQueue.length === 0) {
      state.activePull = null;
      state.turnIdx = state.trumpCallerIdx;
      state.phase = 'PLAY';
      state.lastLog = `All Patti Kheench pulls complete! ${state.players[state.trumpCallerIdx].name} leads.`;
      return;
    }
    const next = state.pullQueue.shift();
    const targetHand = state.hands[next.toIdx];
    const randIdx = Math.floor(Math.random() * targetHand.length);
    const drawnCard = targetHand.splice(randIdx, 1)[0];
    state.activePull = {
      fromIdx: next.fromIdx,
      toIdx: next.toIdx,
      drawnCard
    };
    state.turnIdx = next.fromIdx;
    state.phase = 'PULL_INSPECT';
    state.lastLog = `Patti Kheench: ${state.players[next.fromIdx].name} pulled a card from ${state.players[next.toIdx].name}!`;
  }

  let _eventSeq = 0;
  function recordEvent(state, type, playerIdx, extra = {}) {
    state.lastEvent = { seq: ++_eventSeq, type, playerIdx, ...extra };
  }

  function applyAction(state, action) {
    const n = state.players.length;
    const pIdx = action.playerIdx;

    if (action.type === 'CHOOSE_TRUMP' && state.phase === 'CHOOSE_TRUMP' && pIdx === state.trumpCallerIdx) {
      if (!SUITS.includes(action.suit)) return state;
      state.trumpSuit = action.suit;
      finishDealingRest(state);
      return state;
    }

    if (action.type === 'PULL_DECISION' && state.phase === 'PULL_INSPECT' && pIdx === state.activePull?.fromIdx) {
      if (action.keep) {
        state.hands[pIdx].push(state.activePull.drawnCard);
        state.hands[pIdx] = sortStandardHand(state.hands[pIdx]);
        state.phase = 'PULL_RETURN';
        state.lastLog = `${state.players[pIdx].name} kept the drawn card! Pick 1 card to give back to ${state.players[state.activePull.toIdx].name}.`;
      } else {
        state.hands[state.activePull.toIdx].push(state.activePull.drawnCard);
        state.hands[state.activePull.toIdx] = sortStandardHand(state.hands[state.activePull.toIdx]);
        state.lastLog = `${state.players[pIdx].name} rejected and returned the card.`;
        beginNextPull(state);
      }
      return state;
    }

    if (action.type === 'PULL_RETURN_CARD' && state.phase === 'PULL_RETURN' && pIdx === state.activePull?.fromIdx) {
      const idx = state.hands[pIdx].findIndex((c) => c.id === action.cardId);
      if (idx < 0) return state;
      const ret = state.hands[pIdx].splice(idx, 1)[0];
      state.hands[state.activePull.toIdx].push(ret);
      state.hands[state.activePull.toIdx] = sortStandardHand(state.hands[state.activePull.toIdx]);
      state.lastLog = `${state.players[pIdx].name} returned a card to ${state.players[state.activePull.toIdx].name}.`;
      beginNextPull(state);
      return state;
    }

    if (action.type === 'PLAY_CARD' && state.phase === 'PLAY' && pIdx === state.turnIdx) {
      const playable = getPlayableItems(state, pIdx);
      const item = playable.find((it) => it.card.id === action.cardId);
      if (!item) return state;

      if (item.source === 'hand') {
        const hi = state.hands[pIdx].findIndex((c) => c.id === item.card.id);
        state.hands[pIdx].splice(hi, 1);
      } else {
        // Table card played: flip underlying face-down card if present!
        state.tableUp[pIdx][item.slot] = state.tableDown[pIdx][item.slot] || null;
        state.tableDown[pIdx][item.slot] = null;
      }

      if (state.trick.length === 0) state.ledSuit = item.card.suit;
      state.trick.push({ playerIdx: pIdx, card: item.card });
      recordEvent(state, 'PLAY', pIdx, { cardId: item.card.id });

      if (state.trick.length < n) {
        // In 2-3-5, play proceeds counter-clockwise (dealer's right -> third -> dealer) or clockwise; -1 matches target sequence 5->3->2
        state.turnIdx = nextSeat(pIdx, n, state.mode === '2-3-5' ? -1 : 1);
        state.lastLog = `${state.players[pIdx].name} played ${window.GameCommon.cardShortName(item.card)}.`;
        return state;
      }

      const winnerIdx = evaluateTrick(state.trick, state.ledSuit, state.trumpSuit, state.options.highTrump7);
      state.players[winnerIdx].tricksWon += 1;
      state.lastTrickWinner = winnerIdx;
      state.phase = 'TRICK_PAUSE';
      state.lastLog = `${state.players[winnerIdx].name} won the Haath!`;
      return state;
    }

    if (action.type === 'COLLECT_TRICK' && state.phase === 'TRICK_PAUSE') {
      const winnerIdx = state.lastTrickWinner;
      state.trick = [];
      state.ledSuit = null;

      const anyCardsLeft = state.players.some((_, i) =>
        state.hands[i].length > 0 || (state.mode === '7-8' && state.tableUp[i].some(Boolean))
      );

      if (!anyCardsLeft) {
        const rows = state.players.map((p) => {
          const diff = p.tricksWon - p.target;
          p.lastDiff = diff;
          p.score += diff;
          return { name: p.name, target: p.target, won: p.tricksWon, delta: diff, total: p.score };
        });
        state.roundHistory.push({
          round: state.round,
          hukum: state.trumpSuit,
          rows
        });
        state.phase = state.round >= state.options.totalRounds ? 'MATCH_END' : 'ROUND_END';
        state.lastLog = `Round ${state.round} complete!`;
      } else {
        state.turnIdx = winnerIdx;
        state.phase = 'PLAY';
      }
      return state;
    }

    if (action.type === 'NEXT_ROUND' && state.phase === 'ROUND_END') {
      const diffs = state.players.map((p) => p.lastDiff);
      state.round += 1;
      state.dealerIdx = nextSeat(state.dealerIdx, n, state.mode === '2-3-5' ? -1 : 1);
      startRound(state, diffs);
      return state;
    }

    return state;
  }

  // ---------- AI (Easy / Medium / Hard) ----------
  function computeAIMove(state, pIdx, difficulty = 'medium') {
    if (state.phase === 'CHOOSE_TRUMP' && pIdx === state.trumpCallerIdx) {
      const counts = { S: 0, H: 0, D: 0, C: 0 };
      state.hands[pIdx].forEach((c) => {
        counts[c.suit] += difficulty === 'hard' ? (c.value + 5) : 1;
      });
      const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
      return { type: 'CHOOSE_TRUMP', playerIdx: pIdx, suit: best };
    }

    if (state.phase === 'PULL_INSPECT' && pIdx === state.activePull?.fromIdx) {
      const drawn = state.activePull.drawnCard;
      const keep = difficulty === 'easy'
        ? Math.random() < 0.5
        : (drawn.suit === state.trumpSuit || isPermHighTrump(drawn, state.options.highTrump7) || drawn.value >= 12);
      return { type: 'PULL_DECISION', playerIdx: pIdx, keep };
    }

    if (state.phase === 'PULL_RETURN' && pIdx === state.activePull?.fromIdx) {
      const hand = state.hands[pIdx].slice().sort((a, b) => {
        const at = (a.suit === state.trumpSuit || isPermHighTrump(a, state.options.highTrump7)) ? 100 : 0;
        const bt = (b.suit === state.trumpSuit || isPermHighTrump(b, state.options.highTrump7)) ? 100 : 0;
        return (at + a.value) - (bt + b.value);
      });
      return { type: 'PULL_RETURN_CARD', playerIdx: pIdx, cardId: hand[0].id };
    }

    if (state.phase === 'PLAY' && state.turnIdx === pIdx) {
      const playable = getPlayableItems(state, pIdx);
      if (difficulty === 'easy') {
        return { type: 'PLAY_CARD', playerIdx: pIdx, cardId: playable[Math.floor(Math.random() * playable.length)].card.id };
      }

      const cards = playable.map((it) => it.card);
      const sorted = cards.slice().sort((a, b) => getCardPower(a, a.suit, state.trumpSuit, state.options.highTrump7) - getCardPower(b, b.suit, state.trumpSuit, state.options.highTrump7));

      if (state.trick.length === 0) {
        // Lead highest Ace/King non-trump first, or high trump if Hard AI has strong trump control
        const nonTrumpHigh = sorted.filter((c) => c.suit !== state.trumpSuit && !isPermHighTrump(c, state.options.highTrump7));
        const pick = nonTrumpHigh.length ? nonTrumpHigh[nonTrumpHigh.length - 1] : sorted[sorted.length - 1];
        return { type: 'PLAY_CARD', playerIdx: pIdx, cardId: pick.id };
      }

      const winning = cards.filter((c) => {
        const hypo = state.trick.concat([{ playerIdx: pIdx, card: c }]);
        return evaluateTrick(hypo, state.ledSuit, state.trumpSuit, state.options.highTrump7) === pIdx;
      });
      if (winning.length) {
        winning.sort((a, b) => getCardPower(a, state.ledSuit, state.trumpSuit, state.options.highTrump7) - getCardPower(b, state.ledSuit, state.trumpSuit, state.options.highTrump7));
        return { type: 'PLAY_CARD', playerIdx: pIdx, cardId: winning[0].id };
      }
      return { type: 'PLAY_CARD', playerIdx: pIdx, cardId: sorted[0].id };
    }

    return null;
  }

  return { createGame, applyAction, getPlayableItems, computeAIMove };
})();
