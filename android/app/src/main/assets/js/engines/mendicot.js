/**
 * Mendikot (Dehla Pakad) Engine — 4 Players in 2 Fixed Teams (0&2 vs 1&3)
 * Supports Band Hukum (Closed Trump) & Cut Hukum (Open Trump) + Easy/Medium/Hard AI
 */
window.MendicotEngine = (() => {
  const { SUITS, makeStandardDeck, shuffle, sortStandardHand, nextSeat, evaluateTrickWinner, legalTrickCards } = window.GameCommon;

  function createGame(players, options = {}) {
    if (players.length !== 4) throw new Error('Mendikot requires 4 players.');
    const state = {
      gameId: 'mendicot',
      options: {
        trumpMode: options.trumpMode || 'band', // 'band' | 'cut'
        direction: Number(options.direction ?? -1), // -1 counter-clockwise (classic), 1 clockwise
        totalRounds: Number(options.totalRounds ?? 1)
      },
      players: players.map((p, idx) => ({
        ...p,
        seatIdx: idx,
        teamIdx: idx % 2, // 0&2 = Team 0, 1&3 = Team 1
        score: 0
      })),
      dealerIdx: Number(options.dealerIdx ?? 0) % 4,
      round: 1,
      hands: [[], [], [], []],
      remainingDeck: [],
      hiddenTrumpCard: null,
      hiddenTrumpOwnerIdx: null,
      trumpRevealed: false,
      trumpSuit: null,
      turnIdx: 0,
      phase: 'BAND_SELECT', // BAND_SELECT | PLAY | TRICK_PAUSE | ROUND_END | MATCH_END
      trick: [],
      ledSuit: null,
      teamTens: [[], []],
      teamTricks: [0, 0],
      teamMatchPoints: [0, 0],
      lastTrickWinner: null,
      roundResultText: '',
      lastLog: '',
      roundHistory: [],
      lastEvent: null
    };

    startRound(state);
    return state;
  }

  function startRound(state) {
    const dir = state.options.direction;
    const deck = shuffle(makeStandardDeck(1, 0));
    state.hands = [[], [], [], []];
    state.hiddenTrumpCard = null;
    state.trumpRevealed = false;
    state.trumpSuit = null;
    state.trick = [];
    state.ledSuit = null;
    state.teamTens = [[], []];
    state.teamTricks = [0, 0];
    state.lastTrickWinner = null;
    state.roundResultText = '';

    // Player to dealer's right (always seatIdx + 1 in counter-clockwise, or dealer's right = (dealer+3)%4?
    // Wait: if seats go 0->1->2->3 clockwise, right of dealer is (dealer-1+4)%4 = nextSeat(dealer,4,-1))
    const rightOfDealer = nextSeat(state.dealerIdx, 4, -1);
    state.hiddenTrumpOwnerIdx = rightOfDealer;

    if (state.options.trumpMode === 'band') {
      // Deal packet of 5 cards to each player first
      for (let r = 0; r < 5; r++) {
        for (let i = 0; i < 4; i++) state.hands[i].push(deck.pop());
      }
      state.hands = state.hands.map(sortStandardHand);
      state.remainingDeck = deck;
      state.turnIdx = rightOfDealer;
      state.phase = 'BAND_SELECT';
      state.lastLog = `${state.players[rightOfDealer].name} places 1 face-down Band Hukum card from their first 5 cards.`;
    } else {
      // Cut Hukum: deal 5, 4, 4 (all 13 cards)
      for (let r = 0; r < 13; r++) {
        for (let i = 0; i < 4; i++) state.hands[i].push(deck.pop());
      }
      state.hands = state.hands.map(sortStandardHand);
      state.remainingDeck = [];
      state.turnIdx = rightOfDealer;
      state.phase = 'PLAY';
      state.lastLog = `Cut Hukum! ${state.players[rightOfDealer].name} leads the first Haath.`;
    }
  }

  function canRevealBandHukum(state, pIdx) {
    if (state.options.trumpMode !== 'band' || state.trumpRevealed) return false;
    if (state.phase !== 'PLAY' || state.turnIdx !== pIdx) return false;
    if (!state.ledSuit) return false;
    // Only when void in ledSuit
    return !state.hands[pIdx].some((c) => c.suit === state.ledSuit);
  }

  let _eventSeq = 0;
  function recordEvent(state, type, playerIdx, extra = {}) {
    state.lastEvent = { seq: ++_eventSeq, type, playerIdx, ...extra };
  }

  function applyAction(state, action) {
    const pIdx = action.playerIdx;
    const dir = state.options.direction;

    if (action.type === 'SELECT_BAND_TRUMP' && state.phase === 'BAND_SELECT' && pIdx === state.hiddenTrumpOwnerIdx) {
      const idx = state.hands[pIdx].findIndex((c) => c.id === action.cardId);
      if (idx < 0) return state;
      const hidden = state.hands[pIdx].splice(idx, 1)[0];
      state.hiddenTrumpCard = hidden;

      // Deal remaining 8 cards (4 + 4) to each player
      while (state.remainingDeck.length > 0) {
        for (let i = 0; i < 4 && state.remainingDeck.length > 0; i++) {
          state.hands[i].push(state.remainingDeck.pop());
        }
      }
      state.hands = state.hands.map(sortStandardHand);
      state.turnIdx = state.hiddenTrumpOwnerIdx;
      state.phase = 'PLAY';
      state.lastLog = `Band Hukum placed face-down! ${state.players[state.turnIdx].name} leads.`;
      return state;
    }

    if (action.type === 'REVEAL_BAND_TRUMP' && canRevealBandHukum(state, pIdx)) {
      const card = state.hiddenTrumpCard;
      state.trumpRevealed = true;
      state.trumpSuit = card.suit;
      state.hands[state.hiddenTrumpOwnerIdx].push(card);
      state.hands[state.hiddenTrumpOwnerIdx] = sortStandardHand(state.hands[state.hiddenTrumpOwnerIdx]);
      state.hiddenTrumpCard = null;
      state.lastLog = `${state.players[pIdx].name} revealed Band Hukum: ${window.GameCommon.SUIT_NAMES[card.suit]} (${window.GameCommon.cardShortName(card)})!`;
      return state;
    }

    if (action.type === 'PLAY_CARD' && state.phase === 'PLAY' && pIdx === state.turnIdx) {
      const hand = state.hands[pIdx];
      const legal = legalTrickCards(hand, state.ledSuit);
      const card = legal.find((c) => c.id === action.cardId);
      if (!card) return state;

      hand.splice(hand.findIndex((c) => c.id === card.id), 1);

      if (state.trick.length === 0) {
        state.ledSuit = card.suit;
      } else if (
        state.options.trumpMode === 'cut' &&
        !state.trumpRevealed &&
        card.suit !== state.ledSuit
      ) {
        // First void card establishes Hukum Suit in Cut Hukum!
        state.trumpRevealed = true;
        state.trumpSuit = card.suit;
        state.lastLog = `Cut Hukum triggered! ${window.GameCommon.SUIT_NAMES[card.suit]} is now Hukum!`;
      }

      state.trick.push({ playerIdx: pIdx, card });
      recordEvent(state, 'PLAY', pIdx, { cardId: card.id });

      if (state.trick.length < 4) {
        state.turnIdx = nextSeat(pIdx, 4, dir);
        if (!state.lastLog.includes('Cut Hukum triggered')) {
          state.lastLog = `${state.players[pIdx].name} played ${window.GameCommon.cardShortName(card)}.`;
        }
        return state;
      }

      // Resolve Haath
      const winnerIdx = evaluateTrickWinner(state.trick, state.ledSuit, state.trumpSuit);
      const winTeam = winnerIdx % 2;
      state.teamTricks[winTeam] += 1;
      state.trick.forEach((tc) => {
        if (tc.card.rank === '10') state.teamTens[winTeam].push(tc.card);
      });
      state.lastTrickWinner = winnerIdx;
      state.phase = 'TRICK_PAUSE';
      state.lastLog = `${state.players[winnerIdx].name} (Team ${winTeam === 0 ? 'A' : 'B'}) won the Haath!`;
      return state;
    }

    if (action.type === 'COLLECT_TRICK' && state.phase === 'TRICK_PAUSE') {
      const winnerIdx = state.lastTrickWinner;
      state.trick = [];
      state.ledSuit = null;

      // Return hidden card if never revealed at end of round
      const cardsLeft = state.hands.reduce((s, h) => s + h.length, 0);
      if (cardsLeft === 0) {
        const t0 = state.teamTens[0].length;
        const t1 = state.teamTens[1].length;
        const tr0 = state.teamTricks[0];
        const tr1 = state.teamTricks[1];

        let winTeam = 0;
        let label = '';
        let pts = 1;
        if (tr0 === 13 || tr1 === 13) {
          winTeam = tr0 === 13 ? 0 : 1;
          label = '52-Card Mendikot (Whitewash)!';
          pts = 4;
        } else if (t0 === 4 || t1 === 4) {
          winTeam = t0 === 4 ? 0 : 1;
          label = 'Mendikot (Coat — All 4 Tens)!';
          pts = 2;
        } else if (t0 !== t1) {
          winTeam = t0 > t1 ? 0 : 1;
          label = `Won with ${Math.max(t0, t1)} Tens!`;
          pts = 1;
        } else {
          winTeam = tr0 >= 7 ? 0 : 1;
          label = `2-2 Tens Tie-Breaker (${Math.max(tr0, tr1)} Haath)!`;
          pts = 1;
        }

        state.teamMatchPoints[winTeam] += pts;
        state.players.forEach((p) => {
          if (p.teamIdx === winTeam) p.score += pts;
        });
        state.roundHistory.push({
          round: state.round,
          note: label,
          rows: state.players.map((p) => ({
            name: p.name,
            team: p.teamIdx === 0 ? 'A' : 'B',
            tens: state.teamTens[p.teamIdx].length,
            won: state.teamTricks[p.teamIdx],
            delta: p.teamIdx === winTeam ? pts : 0,
            total: p.score
          }))
        });
        const teamNames = winTeam === 0
          ? `${state.players[0].name} & ${state.players[2].name}`
          : `${state.players[1].name} & ${state.players[3].name}`;
        state.roundResultText = `${teamNames} win! ${label}`;
        state.lastLog = state.roundResultText;
        state.phase = state.round >= state.options.totalRounds ? 'MATCH_END' : 'ROUND_END';
      } else {
        state.turnIdx = winnerIdx;
        state.phase = 'PLAY';
      }
      return state;
    }

    if (action.type === 'NEXT_ROUND' && state.phase === 'ROUND_END') {
      state.round += 1;
      state.dealerIdx = nextSeat(state.dealerIdx, 4, dir);
      startRound(state);
      return state;
    }

    return state;
  }

  // ---------- AI (Easy / Medium / Hard) ----------
  function computeAIMove(state, pIdx, difficulty = 'medium') {
    if (state.phase === 'BAND_SELECT' && pIdx === state.hiddenTrumpOwnerIdx) {
      const hand = state.hands[pIdx];
      let pick = hand[0];
      if (difficulty !== 'easy') {
        // Pick suit with most cards (or a low card in strongest suit)
        const counts = { S: 0, H: 0, D: 0, C: 0 };
        hand.forEach((c) => counts[c.suit]++);
        const bestSuit = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
        const suitCards = hand.filter((c) => c.suit === bestSuit).sort((a, b) => a.value - b.value);
        pick = suitCards[0] || hand[0];
      } else {
        pick = hand[Math.floor(Math.random() * hand.length)];
      }
      return { type: 'SELECT_BAND_TRUMP', playerIdx: pIdx, cardId: pick.id };
    }

    if (state.phase !== 'PLAY' || state.turnIdx !== pIdx) return null;

    // In Band Hukum, if void and not revealed, Medium/Hard reveals if trick has a 10 or partner isn't winning
    if (canRevealBandHukum(state, pIdx)) {
      const hasTen = state.trick.some((tc) => tc.card.rank === '10');
      const curWinner = evaluateTrickWinner(state.trick, state.ledSuit, null);
      const partnerWinning = curWinner % 2 === pIdx % 2;
      if (difficulty === 'easy' ? Math.random() < 0.5 : (hasTen && !partnerWinning) || !partnerWinning) {
        return { type: 'REVEAL_BAND_TRUMP', playerIdx: pIdx };
      }
    }

    const hand = state.hands[pIdx];
    const legal = legalTrickCards(hand, state.ledSuit);
    if (difficulty === 'easy') {
      return { type: 'PLAY_CARD', playerIdx: pIdx, cardId: legal[Math.floor(Math.random() * legal.length)].id };
    }

    const sorted = legal.slice().sort((a, b) => a.value - b.value);
    if (state.trick.length === 0) {
      // Lead Ace or low non-10 card
      const aces = sorted.filter((c) => c.rank === 'A');
      if (aces.length) return { type: 'PLAY_CARD', playerIdx: pIdx, cardId: aces[0].id };
      const nonTens = sorted.filter((c) => c.rank !== '10');
      return { type: 'PLAY_CARD', playerIdx: pIdx, cardId: (nonTens[0] || sorted[0]).id };
    }

    const curWinner = evaluateTrickWinner(state.trick, state.ledSuit, state.trumpSuit);
    const partnerWinning = curWinner % 2 === pIdx % 2;
    const trickHasTen = state.trick.some((tc) => tc.card.rank === '10');

    if (partnerWinning) {
      // Feed a 10 if last player (trick length === 3) or Hard AI and partner played Ace/Trump!
      const tens = legal.filter((c) => c.rank === '10');
      if (tens.length && (state.trick.length === 3 || difficulty === 'hard')) {
        return { type: 'PLAY_CARD', playerIdx: pIdx, cardId: tens[0].id };
      }
      // Otherwise shed lowest card
      return { type: 'PLAY_CARD', playerIdx: pIdx, cardId: sorted[0].id };
    }

    // Try to win trick, especially if trick has a 10
    const winning = legal.filter((c) => {
      const hypo = state.trick.concat([{ playerIdx: pIdx, card: c }]);
      return evaluateTrickWinner(hypo, state.ledSuit, state.trumpSuit) === pIdx;
    });
    if (winning.length) {
      winning.sort((a, b) => {
        const at = state.trumpSuit && a.suit === state.trumpSuit ? 100 : 0;
        const bt = state.trumpSuit && b.suit === state.trumpSuit ? 100 : 0;
        return (at + a.value) - (bt + b.value);
      });
      if (trickHasTen || state.trick.length === 3 || winning[0].suit !== state.trumpSuit) {
        return { type: 'PLAY_CARD', playerIdx: pIdx, cardId: winning[0].id };
      }
    }

    // Cannot win: avoid throwing a 10!
    const nonTens = sorted.filter((c) => c.rank !== '10');
    return { type: 'PLAY_CARD', playerIdx: pIdx, cardId: (nonTens[0] || sorted[0]).id };
  }

  return { createGame, applyAction, canRevealBandHukum, computeAIMove };
})();
