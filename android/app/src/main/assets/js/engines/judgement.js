/**
 * Judgement (Kachuful) Engine — 3 to 8 players + Easy/Medium/Hard AI
 */
window.JudgementEngine = (() => {
  const { SUITS, makeStandardDeck, shuffle, sortStandardHand, nextSeat, evaluateTrickWinner, legalTrickCards } = window.GameCommon;

  function buildRoundSchedule(playerCount, format, customMax) {
    const absMax = Math.floor(52 / playerCount);
    const maxCards = Math.min(absMax, Number(customMax || absMax));
    const schedule = [];
    if (format === 'countdown') {
      for (let c = maxCards; c >= 1; c--) schedule.push(c);
    } else {
      // up_and_down
      for (let c = 1; c <= maxCards; c++) schedule.push(c);
      for (let c = maxCards - 1; c >= 1; c--) schedule.push(c);
    }
    return schedule;
  }

  function createGame(players, options = {}) {
    const format = options.format || 'up_and_down'; // up_and_down | countdown
    const trumpMode = options.trumpMode || 'kachuful'; // kachuful | highest_bidder
    const dealerRestriction = options.dealerRestriction !== false;
    const schedule = buildRoundSchedule(players.length, format, options.maxCards);

    const state = {
      gameId: 'judgement',
      options: { format, trumpMode, dealerRestriction, maxCards: options.maxCards || Math.floor(52 / players.length) },
      players: players.map((p, idx) => ({ ...p, seatIdx: idx, score: 0, bid: null, tricksWon: 0 })),
      dealerIdx: Number(options.dealerIdx ?? 0) % players.length,
      roundSchedule: schedule,
      roundIndex: 0,
      cardsInRound: schedule[0],
      trumpSuit: null,
      trumpChooserIdx: null,
      hands: [],
      turnIdx: 0,
      phase: 'BIDDING', // BIDDING | CHOOSE_TRUMP | PLAY | TRICK_PAUSE | ROUND_END | MATCH_END
      trick: [],
      ledSuit: null,
      playedHistory: [],
      lastTrickWinner: null,
      lastLog: '',
      roundHistory: [],
      lastEvent: null
    };

    startRound(state);
    return state;
  }

  function startRound(state) {
    const n = state.players.length;
    const cardsCount = state.roundSchedule[state.roundIndex];
    state.cardsInRound = cardsCount;
    const deck = shuffle(makeStandardDeck(1, 0));

    state.hands = Array.from({ length: n }, () => []);
    for (let r = 0; r < cardsCount; r++) {
      for (let i = 0; i < n; i++) {
        state.hands[i].push(deck.pop());
      }
    }
    state.hands = state.hands.map(sortStandardHand);

    state.players.forEach((p) => { p.bid = null; p.tricksWon = 0; });
    state.trick = [];
    state.ledSuit = null;
    state.playedHistory = [];
    state.lastTrickWinner = null;

    if (state.options.trumpMode === 'kachuful') {
      state.trumpSuit = SUITS[state.roundIndex % 4];
      state.trumpChooserIdx = null;
    } else {
      state.trumpSuit = null;
      state.trumpChooserIdx = null;
    }

    state.turnIdx = nextSeat(state.dealerIdx, n, 1);
    state.phase = 'BIDDING';
    state.lastLog = `Round ${state.roundIndex + 1}/${state.roundSchedule.length} (${cardsCount} card${cardsCount > 1 ? 's' : ''}). ${state.players[state.turnIdx].name} bids first.`;
  }

  function forbiddenDealerBid(state, pIdx) {
    if (!state.options.dealerRestriction || pIdx !== state.dealerIdx) return null;
    const sumSoFar = state.players.reduce((s, p, idx) => s + (idx !== pIdx && p.bid !== null ? p.bid : 0), 0);
    const forbidden = state.cardsInRound - sumSoFar;
    return forbidden >= 0 && forbidden <= state.cardsInRound ? forbidden : null;
  }

  let _eventSeq = 0;
  function recordEvent(state, type, playerIdx, extra = {}) {
    state.lastEvent = { seq: ++_eventSeq, type, playerIdx, ...extra };
  }

  function applyAction(state, action) {
    const n = state.players.length;
    const pIdx = action.playerIdx;

    if (action.type === 'PLACE_BID' && state.phase === 'BIDDING' && pIdx === state.turnIdx) {
      const bid = Number(action.bid);
      if (!Number.isInteger(bid) || bid < 0 || bid > state.cardsInRound) return state;
      const forbidden = forbiddenDealerBid(state, pIdx);
      if (forbidden !== null && bid === forbidden) return state;

      state.players[pIdx].bid = bid;
      state.lastLog = `${state.players[pIdx].name} predicted ${bid} Haath.`;

      const allBid = state.players.every((p) => p.bid !== null);
      if (allBid) {
        if (state.options.trumpMode === 'highest_bidder') {
          // Highest bidder (ties broken by first who predicted it starting left of dealer)
          let bestIdx = nextSeat(state.dealerIdx, n, 1);
          let bestBid = -1;
          for (let step = 0; step < n; step++) {
            const idx = nextSeat(state.dealerIdx + 1 + step, n, 0);
            if (state.players[idx].bid > bestBid) {
              bestBid = state.players[idx].bid;
              bestIdx = idx;
            }
          }
          state.trumpChooserIdx = bestIdx;
          state.turnIdx = bestIdx;
          state.phase = 'CHOOSE_TRUMP';
          state.lastLog = `${state.players[bestIdx].name} bid highest (${bestBid}) and picks Hukum (Trump)!`;
        } else {
          state.turnIdx = nextSeat(state.dealerIdx, n, 1);
          state.phase = 'PLAY';
          state.lastLog = `Bidding complete! ${state.players[state.turnIdx].name} leads.`;
        }
      } else {
        state.turnIdx = nextSeat(pIdx, n, 1);
      }
      return state;
    }

    if (action.type === 'CHOOSE_TRUMP' && state.phase === 'CHOOSE_TRUMP' && pIdx === state.trumpChooserIdx) {
      if (!SUITS.includes(action.suit)) return state;
      state.trumpSuit = action.suit;
      state.turnIdx = nextSeat(state.dealerIdx, n, 1);
      state.phase = 'PLAY';
      state.lastLog = `${state.players[pIdx].name} declared ${window.GameCommon.SUIT_NAMES[action.suit]} as Hukum! ${state.players[state.turnIdx].name} leads.`;
      return state;
    }

    if (action.type === 'PLAY_CARD' && state.phase === 'PLAY' && pIdx === state.turnIdx) {
      const hand = state.hands[pIdx];
      const legal = legalTrickCards(hand, state.ledSuit);
      const card = legal.find((c) => c.id === action.cardId);
      if (!card) return state;

      hand.splice(hand.findIndex((c) => c.id === card.id), 1);
      if (state.trick.length === 0) state.ledSuit = card.suit;
      state.trick.push({ playerIdx: pIdx, card });
      state.playedHistory.push(card);
      recordEvent(state, 'PLAY', pIdx, { cardId: card.id });

      if (state.trick.length < n) {
        state.turnIdx = nextSeat(pIdx, n, 1);
        state.lastLog = `${state.players[pIdx].name} played ${window.GameCommon.cardShortName(card)}.`;
        return state;
      }

      // Haath finished!
      const winnerIdx = evaluateTrickWinner(state.trick, state.ledSuit, state.trumpSuit);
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
      if (state.hands.every((h) => h.length === 0)) {
        // Score round
        const roundRows = state.players.map((p) => {
          const hit = p.tricksWon === p.bid;
          const delta = hit ? (10 + p.bid) : 0;
          p.score += delta;
          return { name: p.name, bid: p.bid, won: p.tricksWon, delta, total: p.score };
        });
        state.roundHistory.push({
          round: state.roundIndex + 1,
          cards: state.cardsInRound,
          hukum: state.trumpSuit,
          rows: roundRows
        });
        state.phase = state.roundIndex + 1 >= state.roundSchedule.length ? 'MATCH_END' : 'ROUND_END';
        state.lastLog = `Round ${state.roundIndex + 1} complete!`;
      } else {
        state.turnIdx = winnerIdx;
        state.phase = 'PLAY';
      }
      return state;
    }

    if (action.type === 'NEXT_ROUND' && state.phase === 'ROUND_END') {
      state.roundIndex += 1;
      state.dealerIdx = nextSeat(state.dealerIdx, n, 1);
      startRound(state);
      return state;
    }

    return state;
  }

  // ---------- AI (Easy / Medium / Hard) ----------
  function estimateBid(hand, trumpSuit, totalCards) {
    let est = 0;
    for (const c of hand) {
      if (trumpSuit && c.suit === trumpSuit) {
        if (c.value >= 12) est += 0.95;
        else if (c.value >= 9) est += 0.6;
        else est += 0.25;
      } else {
        if (c.value === 14) est += 0.85;
        else if (c.value === 13) est += 0.55;
        else if (c.value === 12) est += 0.2;
      }
    }
    return Math.min(totalCards, Math.max(0, Math.round(est)));
  }

  function computeAIMove(state, pIdx, difficulty = 'medium') {
    if (state.phase === 'BIDDING' && state.turnIdx === pIdx) {
      const forbidden = forbiddenDealerBid(state, pIdx);
      const validBids = [];
      for (let b = 0; b <= state.cardsInRound; b++) {
        if (b !== forbidden) validBids.push(b);
      }
      let bid;
      if (difficulty === 'easy') {
        bid = validBids[Math.floor(Math.random() * validBids.length)];
      } else {
        const est = estimateBid(state.hands[pIdx], state.trumpSuit, state.cardsInRound);
        validBids.sort((a, b) => Math.abs(a - est) - Math.abs(b - est));
        bid = validBids[0];
      }
      return { type: 'PLACE_BID', playerIdx: pIdx, bid };
    }

    if (state.phase === 'CHOOSE_TRUMP' && state.trumpChooserIdx === pIdx) {
      const counts = { S: 0, D: 0, C: 0, H: 0 };
      state.hands[pIdx].forEach((c) => {
        counts[c.suit] += difficulty === 'hard' ? (c.value / 5 + 1) : 1;
      });
      const bestSuit = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
      return { type: 'CHOOSE_TRUMP', playerIdx: pIdx, suit: bestSuit };
    }

    if (state.phase === 'PLAY' && state.turnIdx === pIdx) {
      const hand = state.hands[pIdx];
      const legal = legalTrickCards(hand, state.ledSuit);
      if (difficulty === 'easy') {
        return { type: 'PLAY_CARD', playerIdx: pIdx, cardId: legal[Math.floor(Math.random() * legal.length)].id };
      }

      const me = state.players[pIdx];
      const needMore = me.tricksWon < (me.bid ?? 0);
      const sorted = legal.slice().sort((a, b) => a.value - b.value);

      if (state.trick.length === 0) {
        // Leading
        if (needMore) {
          // Lead highest non-trump or high trump
          const nonTrumps = sorted.filter((c) => c.suit !== state.trumpSuit);
          const pick = nonTrumps.length ? nonTrumps[nonTrumps.length - 1] : sorted[sorted.length - 1];
          return { type: 'PLAY_CARD', playerIdx: pIdx, cardId: pick.id };
        } else {
          // Already met bid — shed lowest non-trump
          const nonTrumps = sorted.filter((c) => c.suit !== state.trumpSuit);
          const pick = nonTrumps.length ? nonTrumps[0] : sorted[0];
          return { type: 'PLAY_CARD', playerIdx: pIdx, cardId: pick.id };
        }
      }

      // Following
      const winningCards = legal.filter((c) => {
        const hypo = state.trick.concat([{ playerIdx: pIdx, card: c }]);
        return evaluateTrickWinner(hypo, state.ledSuit, state.trumpSuit) === pIdx;
      });
      const losingCards = legal.filter((c) => !winningCards.includes(c));

      if (needMore && winningCards.length > 0) {
        // Win with lowest winning card (Hard saves Aces/high trumps when a mid winner suffices)
        winningCards.sort((a, b) => {
          const at = a.suit === state.trumpSuit ? 100 : 0;
          const bt = b.suit === state.trumpSuit ? 100 : 0;
          return (at + a.value) - (bt + b.value);
        });
        return { type: 'PLAY_CARD', playerIdx: pIdx, cardId: winningCards[0].id };
      }
      if (!needMore && losingCards.length > 0) {
        // Shed highest losing card so we don't accidentally win future tricks!
        losingCards.sort((a, b) => b.value - a.value);
        return { type: 'PLAY_CARD', playerIdx: pIdx, cardId: losingCards[0].id };
      }
      return { type: 'PLAY_CARD', playerIdx: pIdx, cardId: sorted[0].id };
    }

    return null;
  }

  return { createGame, applyAction, legalTrickCards, forbiddenDealerBid, computeAIMove };
})();
