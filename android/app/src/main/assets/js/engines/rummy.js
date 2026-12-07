/**
 * Indian Rummy Engine (Pure Single Game — No Points) — 2 to 6 Players
 * Supports 1 deck + 1 Printed Joker (2P) or 2 decks + 2 Printed Jokers (3-6P),
 * Wild Joker flip, Pure/Impure Sequences & Sets validation, Auto-Grouper, and Easy/Medium/Hard AI.
 */
window.RummyEngine = (() => {
  const { makeStandardDeck, shuffle, nextSeat } = window.GameCommon;

  function isWildCard(card, wildRank) {
    if (!card) return false;
    return !!card.isPrintedJoker || card.rank === wildRank;
  }

  function rankAsLow(rank) {
    if (rank === 'A') return 1;
    if (rank === 'J') return 11;
    if (rank === 'Q') return 12;
    if (rank === 'K') return 13;
    return Number(rank);
  }

  function rankAsHigh(rank) {
    if (rank === 'A') return 14;
    return rankAsLow(rank);
  }

  function isPureSequence(cards) {
    if (!cards || cards.length < 3) return false;
    if (cards.some((c) => c.isPrintedJoker)) return false;
    const suit = cards[0].suit;
    if (cards.some((c) => c.suit !== suit)) return false;

    const checkConsec = (nums) => {
      const s = nums.slice().sort((a, b) => a - b);
      for (let i = 1; i < s.length; i++) {
        if (s[i] !== s[i - 1] + 1) return false;
      }
      return true;
    };

    return checkConsec(cards.map((c) => rankAsLow(c.rank))) ||
           checkConsec(cards.map((c) => rankAsHigh(c.rank)));
  }

  function isImpureSequence(cards, wildRank) {
    if (!cards || cards.length < 3) return false;
    if (isPureSequence(cards)) return true;

    const naturals = cards.filter((c) => !isWildCard(c, wildRank));
    const jokers = cards.length - naturals.length;
    if (naturals.length === 0) return cards.length >= 3;

    const suit = naturals[0].suit;
    if (naturals.some((c) => c.suit !== suit)) return false;

    const fitsMode = (mapFn) => {
      const vals = naturals.map((c) => mapFn(c.rank)).sort((a, b) => a - b);
      // No duplicate natural ranks
      for (let i = 1; i < vals.length; i++) {
        if (vals[i] === vals[i - 1]) return false;
      }
      const span = vals[vals.length - 1] - vals[0] + 1;
      const needed = span - vals.length;
      if (needed > jokers) return false;
      // Can extend ends within 1..14
      return cards.length <= 13;
    };

    return fitsMode(rankAsLow) || fitsMode(rankAsHigh);
  }

  function isValidSet(cards, wildRank) {
    if (!cards || cards.length < 3 || cards.length > 4) return false;
    const naturals = cards.filter((c) => !isWildCard(c, wildRank));
    if (naturals.length === 0) return false;
    const targetRank = naturals[0].rank;
    if (naturals.some((c) => c.rank !== targetRank)) return false;
    // Distinct suits among naturals
    const suits = new Set(naturals.map((c) => c.suit));
    return suits.size === naturals.length;
  }

  function classifyGroup(cards, wildRank) {
    if (isPureSequence(cards)) return { valid: true, kind: 'PURE_SEQ', label: 'Pure Seq' };
    if (isImpureSequence(cards, wildRank)) return { valid: true, kind: 'IMPURE_SEQ', label: 'Impure Seq' };
    if (isValidSet(cards, wildRank)) return { valid: true, kind: 'SET', label: 'Set' };
    return { valid: false, kind: 'INVALID', label: 'Invalid' };
  }

  function validateDeclaration(groups, wildRank) {
    const flat = groups.flat();
    if (flat.length !== 13) return { valid: false, reason: 'Hand must have exactly 13 cards.' };
    let pureCount = 0;
    let seqCount = 0;
    for (const g of groups) {
      if (g.length === 0) continue;
      const cls = classifyGroup(g, wildRank);
      if (!cls.valid) return { valid: false, reason: 'One or more groups are invalid.' };
      if (cls.kind === 'PURE_SEQ') {
        pureCount++;
        seqCount++;
      } else if (cls.kind === 'IMPURE_SEQ') {
        seqCount++;
      }
    }
    if (pureCount < 1) return { valid: false, reason: 'At least 1 Pure Sequence is mandatory.' };
    if (seqCount < 2) return { valid: false, reason: 'At least 2 Sequences are required.' };
    return { valid: true, reason: 'Valid Indian Rummy Declaration!' };
  }

  /**
   * Smart greedy + search meld organizer used for both "Auto-Group" button and AI Bots.
   */
  function findBestPartition(cards, wildRank) {
    const pool = cards.slice();
    const groups = [];
    const used = new Set();

    const bySuit = { S: [], H: [], D: [], C: [] };
    const wilds = [];
    for (const c of pool) {
      if (c.isPrintedJoker) wilds.push(c);
      else bySuit[c.suit].push(c);
    }

    // 1. Find Pure Sequences first (prioritize natural cards, even if matching wildRank!)
    for (const s of ['S', 'H', 'D', 'C']) {
      const list = bySuit[s].slice().sort((a, b) => rankAsLow(a.rank) - rankAsLow(b.rank));
      // Deduplicate by rank for pure sequence search
      const unique = [];
      const seenR = new Set();
      for (const c of list) {
        if (!seenR.has(c.rank)) {
          seenR.add(c.rank);
          unique.push(c);
        }
      }
      let run = [];
      for (const c of unique) {
        if (run.length === 0 || rankAsLow(c.rank) === rankAsLow(run[run.length - 1].rank) + 1) {
          run.push(c);
        } else {
          if (run.length >= 3) {
            groups.push(run);
            run.forEach((x) => used.add(x.id));
          }
          run = [c];
        }
      }
      if (run.length >= 3) {
        groups.push(run);
        run.forEach((x) => used.add(x.id));
      }
      // Also check Q-K-A if Ace wasn't used
      const qka = ['Q', 'K', 'A'].map((r) => list.find((c) => c.rank === r && !used.has(c.id))).filter(Boolean);
      if (qka.length === 3) {
        groups.push(qka);
        qka.forEach((x) => used.add(x.id));
      }
    }

    // Collect remaining naturals & wilds
    const remWilds = pool.filter((c) => !used.has(c.id) && isWildCard(c, wildRank));
    const remNaturals = pool.filter((c) => !used.has(c.id) && !isWildCard(c, wildRank));

    // 2. Find near-sequences (2 consecutive or gap-1 same suit) + wilds
    const natBySuit = { S: [], H: [], D: [], C: [] };
    remNaturals.forEach((c) => natBySuit[c.suit].push(c));
    for (const s of ['S', 'H', 'D', 'C']) {
      const list = natBySuit[s].sort((a, b) => rankAsLow(a.rank) - rankAsLow(b.rank));
      for (let i = 0; i < list.length - 1; i++) {
        if (used.has(list[i].id) || used.has(list[i + 1].id)) continue;
        const diff = rankAsLow(list[i + 1].rank) - rankAsLow(list[i].rank);
        if ((diff === 1 || diff === 2) && remWilds.length >= 1) {
          const w = remWilds.pop();
          const grp = [list[i], list[i + 1], w];
          groups.push(grp);
          grp.forEach((x) => used.add(x.id));
        }
      }
    }

    // 3. Find 3/4-of-a-kind sets (natural or with 1 wild)
    const stillLeft = pool.filter((c) => !used.has(c.id) && !isWildCard(c, wildRank));
    const byRank = {};
    stillLeft.forEach((c) => {
      if (!byRank[c.rank]) byRank[c.rank] = [];
      if (!byRank[c.rank].some((x) => x.suit === c.suit)) byRank[c.rank].push(c);
    });
    for (const r of Object.keys(byRank)) {
      const arr = byRank[r];
      if (arr.length >= 3) {
        const grp = arr.slice(0, 4);
        groups.push(grp);
        grp.forEach((x) => used.add(x.id));
      } else if (arr.length === 2 && remWilds.length >= 1) {
        const grp = [arr[0], arr[1], remWilds.pop()];
        groups.push(grp);
        grp.forEach((x) => used.add(x.id));
      }
    }

    // Attach leftover wilds to existing valid impure sequences or sets (<4) if helpful, or group leftovers
    const leftovers = pool.filter((c) => !used.has(c.id));
    if (leftovers.length > 0) {
      groups.push(leftovers);
    }

    // Sort groups: Pure Seq first, then Impure Seq, then Sets, then Leftovers
    return groups;
  }

  function createGame(players, options = {}) {
    const n = players.length;
    const deckCount = n <= 2 ? 1 : 2;
    const state = {
      gameId: 'rummy',
      options: {
        openJokerPickup: !!options.openJokerPickup,
        autoAssist: options.autoAssist !== false
      },
      players: players.map((p, idx) => ({ ...p, seatIdx: idx, score: 0 })),
      dealerIdx: Number(options.dealerIdx ?? 0) % n,
      round: 1,
      deckCount,
      closedDeck: [],
      openDeck: [],
      wildIndicator: null,
      wildRank: 'A',
      hands: [],
      // Each player keeps custom card grouping as array of arrays of card IDs
      playerGroups: [],
      turnIdx: 0,
      phase: 'DRAW', // DRAW | DISCARD | ROUND_END
      lastDiscardByIdx: null,
      winnerIdx: null,
      declaredGroups: null,
      finishCard: null,
      lastLog: '',
      roundHistory: [],
      lastEvent: null
    };

    startRound(state);
    return state;
  }

  function startRound(state) {
    const n = state.players.length;
    let deck = shuffle(makeStandardDeck(state.deckCount, state.deckCount));

    state.hands = Array.from({ length: n }, () => []);
    for (let r = 0; r < 13; r++) {
      for (let i = 0; i < n; i++) state.hands[i].push(deck.pop());
    }

    state.wildIndicator = deck.pop();
    state.wildRank = state.wildIndicator.isPrintedJoker ? 'A' : state.wildIndicator.rank;
    state.openDeck = [deck.pop()];
    state.closedDeck = deck;

    state.playerGroups = state.hands.map((h) => {
      const part = findBestPartition(h, state.wildRank);
      return part.map((g) => g.map((c) => c.id));
    });

    state.turnIdx = nextSeat(state.dealerIdx, n, 1);
    state.phase = 'DRAW';
    state.lastDiscardByIdx = null;
    state.winnerIdx = null;
    state.declaredGroups = null;
    state.finishCard = null;
    state.lastLog = `Wild Joker is ${state.wildIndicator.isPrintedJoker ? 'Aces (Printed Joker flipped)' : state.wildRank}! ${state.players[state.turnIdx].name}'s turn to draw.`;
  }

  function syncPlayerGroups(state, pIdx) {
    const handIds = new Set(state.hands[pIdx].map((c) => c.id));
    const current = (state.playerGroups[pIdx] || []).map((g) => g.filter((id) => handIds.has(id))).filter((g) => g.length > 0);
    const present = new Set(current.flat());
    const missing = state.hands[pIdx].filter((c) => !present.has(c.id)).map((c) => c.id);
    if (missing.length > 0) {
      if (current.length === 0) current.push(missing);
      else current[current.length - 1].push(...missing);
    }
    state.playerGroups[pIdx] = current;
  }

  function refillClosedDeck(state) {
    if (state.closedDeck.length > 0) return;
    if (state.openDeck.length <= 1) return;
    const top = state.openDeck.pop();
    state.closedDeck = shuffle(state.openDeck);
    state.openDeck = [top];
  }

  let _eventSeq = 0;
  function recordEvent(state, type, playerIdx, extra = {}) {
    state.lastEvent = { seq: ++_eventSeq, type, playerIdx, ...extra };
  }

  function applyAction(state, action) {
    const n = state.players.length;
    const pIdx = action.playerIdx;

    if (action.type === 'ARRANGE_GROUPS') {
      // Allow UI to save user's custom group ordering at any time
      const handIds = new Set(state.hands[pIdx].map((c) => c.id));
      const sanitized = (action.groups || []).map((g) => g.filter((id) => handIds.has(id))).filter((g) => g.length > 0);
      const seen = new Set(sanitized.flat());
      const missing = state.hands[pIdx].filter((c) => !seen.has(c.id)).map((c) => c.id);
      if (missing.length) sanitized.push(missing);
      state.playerGroups[pIdx] = sanitized;
      return state;
    }

    if (action.type === 'AUTO_GROUP') {
      const part = findBestPartition(state.hands[pIdx], state.wildRank);
      state.playerGroups[pIdx] = part.map((g) => g.map((c) => c.id));
      return state;
    }

    if (action.type === 'DRAW_CLOSED' && state.phase === 'DRAW' && pIdx === state.turnIdx) {
      refillClosedDeck(state);
      if (state.closedDeck.length === 0) return state;
      const card = state.closedDeck.pop();
      state.hands[pIdx].push(card);
      syncPlayerGroups(state, pIdx);
      state.phase = 'DISCARD';
      recordEvent(state, 'DRAW', pIdx, { count: 1, source: 'closed', drawnCards: [card] });
      state.lastLog = `${state.players[pIdx].name} drew from Closed Deck.`;
      return state;
    }

    if (action.type === 'DRAW_OPEN' && state.phase === 'DRAW' && pIdx === state.turnIdx) {
      if (state.openDeck.length === 0) return state;
      const top = state.openDeck[state.openDeck.length - 1];
      if (!state.options.openJokerPickup && isWildCard(top, state.wildRank) && state.lastDiscardByIdx !== null) {
        return state; // Cannot pick discarded Wild/Printed Joker
      }
      const card = state.openDeck.pop();
      state.hands[pIdx].push(card);
      syncPlayerGroups(state, pIdx);
      state.phase = 'DISCARD';
      recordEvent(state, 'DRAW', pIdx, { count: 1, source: 'open', drawnCards: [card] });
      state.lastLog = `${state.players[pIdx].name} picked ${window.GameCommon.cardShortName(card)} from Open Deck.`;
      return state;
    }

    if (action.type === 'DISCARD' && state.phase === 'DISCARD' && pIdx === state.turnIdx) {
      const idx = state.hands[pIdx].findIndex((c) => c.id === action.cardId);
      if (idx < 0) return state;
      const card = state.hands[pIdx].splice(idx, 1)[0];
      state.openDeck.push(card);
      state.lastDiscardByIdx = pIdx;
      syncPlayerGroups(state, pIdx);
      recordEvent(state, 'PLAY', pIdx, { cardId: card.id });
      state.turnIdx = nextSeat(pIdx, n, 1);
      state.phase = 'DRAW';
      state.lastLog = `${state.players[pIdx].name} discarded ${window.GameCommon.cardShortName(card)}.`;
      return state;
    }

    if (action.type === 'DECLARE' && state.phase === 'DISCARD' && pIdx === state.turnIdx) {
      const idx = state.hands[pIdx].findIndex((c) => c.id === action.finishCardId);
      if (idx < 0) return state;
      const finishCard = state.hands[pIdx][idx];
      const remaining13 = state.hands[pIdx].filter((c) => c.id !== finishCard.id);

      // Build groups from playerGroups or auto-partition
      const byId = Object.fromEntries(remaining13.map((c) => [c.id, c]));
      let groups = (state.playerGroups[pIdx] || [])
        .map((g) => g.map((id) => byId[id]).filter(Boolean))
        .filter((g) => g.length > 0);
      let check = validateDeclaration(groups, state.wildRank);
      if (!check.valid) {
        const auto = findBestPartition(remaining13, state.wildRank);
        const autoCheck = validateDeclaration(auto, state.wildRank);
        if (autoCheck.valid) {
          groups = auto;
          check = autoCheck;
        }
      }

      if (!check.valid) {
        state.lastLog = `Invalid declaration by ${state.players[pIdx].name}: ${check.reason}`;
        return state;
      }

      state.hands[pIdx] = remaining13;
      state.finishCard = finishCard;
      state.declaredGroups = groups;
      state.winnerIdx = pIdx;
      state.players[pIdx].score += 1;
      state.roundHistory.push({
        round: state.round,
        note: `${state.players[pIdx].name} declared Rummy`,
        rows: state.players.map((p, i) => ({ name: p.name, delta: i === pIdx ? 1 : 0, total: p.score }))
      });
      state.phase = 'ROUND_END';
      state.lastLog = `${state.players[pIdx].name} declared RUMMY and wins the game!`;
      return state;
    }

    if (action.type === 'NEXT_ROUND' && state.phase === 'ROUND_END') {
      state.round += 1;
      state.dealerIdx = nextSeat(state.dealerIdx, n, 1);
      startRound(state);
      return state;
    }

    return state;
  }

  // ---------- AI (Easy / Medium / Hard) ----------
  function evaluateHandDeadwood(cards, wildRank) {
    const groups = findBestPartition(cards, wildRank);
    let invalidCards = 0;
    let pureCount = 0;
    let seqCount = 0;
    for (const g of groups) {
      const cls = classifyGroup(g, wildRank);
      if (!cls.valid) invalidCards += g.length;
      else {
        if (cls.kind === 'PURE_SEQ') { pureCount++; seqCount++; }
        if (cls.kind === 'IMPURE_SEQ') seqCount++;
      }
    }
    return { groups, invalidCards, validWin: invalidCards === 0 && pureCount >= 1 && seqCount >= 2 };
  }

  function computeAIMove(state, pIdx, difficulty = 'medium') {
    const hand = state.hands[pIdx];
    const wildRank = state.wildRank;

    if (state.phase === 'DRAW' && state.turnIdx === pIdx) {
      const openTop = state.openDeck[state.openDeck.length - 1];
      const canOpen = openTop && (state.options.openJokerPickup || !isWildCard(openTop, wildRank) || state.lastDiscardByIdx === null);
      if (canOpen && difficulty !== 'easy') {
        const before = evaluateHandDeadwood(hand, wildRank);
        const withOpen = evaluateHandDeadwood(hand.concat([openTop]), wildRank);
        if (withOpen.validWin || withOpen.invalidCards < before.invalidCards || isWildCard(openTop, wildRank)) {
          return { type: 'DRAW_OPEN', playerIdx: pIdx };
        }
      }
      return { type: 'DRAW_CLOSED', playerIdx: pIdx };
    }

    if (state.phase === 'DISCARD' && state.turnIdx === pIdx) {
      // Check if any discard yields a winning 13-card declaration!
      for (const c of hand) {
        if (difficulty === 'easy' && Math.random() < 0.3) continue;
        const rem = hand.filter((x) => x.id !== c.id);
        const ev = evaluateHandDeadwood(rem, wildRank);
        if (ev.validWin) {
          state.playerGroups[pIdx] = ev.groups.map((g) => g.map((x) => x.id));
          return { type: 'DECLARE', playerIdx: pIdx, finishCardId: c.id };
        }
      }

      if (difficulty === 'easy') {
        const nonWilds = hand.filter((c) => !isWildCard(c, wildRank));
        const pool = nonWilds.length ? nonWilds : hand;
        return { type: 'DISCARD', playerIdx: pIdx, cardId: pool[Math.floor(Math.random() * pool.length)].id };
      }

      // Pick discard that leaves fewest invalid/deadwood cards
      let bestCard = hand[0];
      let bestScore = Infinity;
      for (const c of hand) {
        if (isWildCard(c, wildRank) && hand.some((x) => !isWildCard(x, wildRank))) continue;
        const rem = hand.filter((x) => x.id !== c.id);
        const ev = evaluateHandDeadwood(rem, wildRank);
        let penalty = ev.invalidCards * 100 - (c.value || 0);
        // Hard AI avoids discarding cards adjacent to what opponents might want (or keeps middle cards less than extremes)
        if (difficulty === 'hard' && c.value >= 5 && c.value <= 9) penalty += 6;
        if (penalty < bestScore) {
          bestScore = penalty;
          bestCard = c;
        }
      }
      return { type: 'DISCARD', playerIdx: pIdx, cardId: bestCard.id };
    }

    return null;
  }

  return {
    createGame,
    applyAction,
    isWildCard,
    classifyGroup,
    validateDeclaration,
    findBestPartition,
    computeAIMove
  };
})();
