/**
 * Official UNO Engine (112 Modern / 108 Classic) + House Rules + Easy/Medium/Hard AI
 */
window.UnoEngine = (() => {
  const { shuffle, nextSeat } = window.GameCommon;
  const COLORS = ['R', 'B', 'G', 'Y'];

  function cardPoints(card) {
    if (!card) return 0;
    if (/^[0-9]$/.test(card.value)) return Number(card.value);
    if (card.value === 'SKIP' || card.value === 'REV' || card.value === '+2') return 20;
    if (card.value === 'WILD' || card.value === '+4') return 50;
    if (card.value === 'SWAP' || card.value === 'CUSTOM') return 40;
    return 0;
  }

  function buildDeck(edition = 'modern') {
    const deck = [];
    let uid = 0;
    for (const color of COLORS) {
      deck.push({ id: `u_${uid++}`, color, value: '0' });
      for (let n = 1; n <= 9; n++) {
        deck.push({ id: `u_${uid++}`, color, value: String(n) });
        deck.push({ id: `u_${uid++}`, color, value: String(n) });
      }
      for (const act of ['SKIP', 'REV', '+2']) {
        deck.push({ id: `u_${uid++}`, color, value: act });
        deck.push({ id: `u_${uid++}`, color, value: act });
      }
    }
    for (let i = 0; i < 4; i++) {
      deck.push({ id: `u_${uid++}`, color: 'W', value: 'WILD' });
      deck.push({ id: `u_${uid++}`, color: 'W', value: '+4' });
    }
    if (edition === 'modern') {
      deck.push({ id: `u_${uid++}`, color: 'W', value: 'SWAP' });
      for (let i = 0; i < 3; i++) {
        deck.push({ id: `u_${uid++}`, color: 'W', value: 'CUSTOM' });
      }
    }
    return shuffle(deck);
  }

  function createGame(players, options = {}) {
    const opts = {
      edition: options.edition || 'modern', // modern (112) | classic (108)
      targetScore: Number(options.targetScore ?? 500),
      scoringMode: options.scoringMode || 'winner_gains', // winner_gains | lowest_wins
      stacking: !!options.stacking,
      jumpIn: !!options.jumpIn,
      sevenZero: !!options.sevenZero,
      drawUntilPlayable: !!options.drawUntilPlayable,
      customRuleEffect: options.customRuleEffect || 'ALL_DRAW_1', // ALL_DRAW_1 | TARGET_DRAW_2 | SKIP_ALL
      dealerIdx: Number(options.dealerIdx ?? 0)
    };

    const state = {
      gameId: 'uno',
      options: opts,
      players: players.map((p, idx) => ({ ...p, seatIdx: idx, score: 0, unoCalled: false, vulnerableUno: false })),
      dealerIdx: opts.dealerIdx % players.length,
      round: 1,
      hands: [],
      drawPile: [],
      discardPile: [],
      activeColor: 'R',
      direction: 1, // 1 clockwise, -1 counter-clockwise
      turnIdx: 0,
      phase: 'PLAY', // PLAY | CHOOSE_COLOR | CHALLENGE_WD4 | SWAP_TARGET | CUSTOM_TARGET | ROUND_END | MATCH_END
      pendingAction: null,
      stackCount: 0,
      stackType: null, // '+2' | '+4'
      hasDrawnThisTurn: false,
      drawnCardId: null,
      lastLog: '',
      winnerIdx: null,
      unoBanner: null,
      roundHistory: [],
      lastEvent: null
    };

    startRound(state);
    return state;
  }

  function startRound(state) {
    const n = state.players.length;
    let deck = buildDeck(state.options.edition);
    state.hands = Array.from({ length: n }, () => []);
    for (let r = 0; r < 7; r++) {
      for (let i = 0; i < n; i++) {
        state.hands[i].push(deck.pop());
      }
    }
    state.players.forEach((p) => { p.unoCalled = false; p.vulnerableUno = false; });
    state.direction = 1;
    state.stackCount = 0;
    state.stackType = null;
    state.hasDrawnThisTurn = false;
    state.drawnCardId = null;
    state.pendingAction = null;
    state.winnerIdx = null;
    state.unoBanner = null;

    // Flip first card per First-Card-Turned-Up rules
    let first = deck.pop();
    while (first.value === '+4' || first.value === 'SWAP' || first.value === 'CUSTOM') {
      deck.unshift(first);
      deck = shuffle(deck);
      first = deck.pop();
    }

    state.drawPile = deck;
    state.discardPile = [first];
    const leftOfDealer = nextSeat(state.dealerIdx, n, 1);

    if (first.color !== 'W') {
      state.activeColor = first.color;
    }

    if (first.value === 'SKIP') {
      state.turnIdx = nextSeat(leftOfDealer, n, 1);
      state.phase = 'PLAY';
      state.lastLog = `First card is Skip! ${state.players[leftOfDealer].name} is skipped.`;
    } else if (first.value === 'REV') {
      if (n === 2) {
        state.turnIdx = state.dealerIdx;
        state.lastLog = `First card is Reverse! ${state.players[state.dealerIdx].name} goes first.`;
      } else {
        state.direction = -1;
        state.turnIdx = state.dealerIdx;
        state.lastLog = `First card is Reverse! Play goes counter-clockwise from ${state.players[state.dealerIdx].name}.`;
      }
      state.phase = 'PLAY';
    } else if (first.value === '+2') {
      drawCards(state, leftOfDealer, 2);
      state.turnIdx = nextSeat(leftOfDealer, n, 1);
      state.phase = 'PLAY';
      state.lastLog = `First card is +2! ${state.players[leftOfDealer].name} draws 2 and is skipped.`;
    } else if (first.value === 'WILD') {
      state.turnIdx = leftOfDealer;
      state.phase = 'CHOOSE_COLOR';
      state.pendingAction = { type: 'FIRST_WILD', playerIdx: leftOfDealer };
      state.lastLog = `First card is Wild! ${state.players[leftOfDealer].name} chooses starting color.`;
    } else {
      state.turnIdx = leftOfDealer;
      state.phase = 'PLAY';
      state.lastLog = `Round ${state.round} started! ${state.players[state.turnIdx].name}'s turn.`;
    }
  }

  function refillDrawPile(state) {
    if (state.drawPile.length > 0) return;
    if (state.discardPile.length <= 1) return;
    const top = state.discardPile.pop();
    const recycled = state.discardPile.map((c) => ({ ...c, chosenColor: undefined }));
    state.discardPile = [top];
    state.drawPile = shuffle(recycled);
  }

  function drawCards(state, pIdx, count) {
    const drawn = [];
    for (let i = 0; i < count; i++) {
      refillDrawPile(state);
      if (state.drawPile.length === 0) break;
      const c = state.drawPile.pop();
      state.hands[pIdx].push(c);
      drawn.push(c);
    }
    if (state.hands[pIdx].length > 1) {
      state.players[pIdx].unoCalled = false;
      state.players[pIdx].vulnerableUno = false;
    }
    return drawn;
  }

  function topCard(state) {
    return state.discardPile[state.discardPile.length - 1];
  }

  function isPlayable(state, pIdx, card) {
    const top = topCard(state);
    if (!top) return true;

    // If stacking is active and stackCount > 0
    if (state.stackCount > 0) {
      if (!state.options.stacking) return false;
      if (state.stackType === '+2') return card.value === '+2';
      if (state.stackType === '+4') return card.value === '+4';
      return false;
    }

    // If player already drew 1 card this turn, only that drawn card may be played
    if (state.hasDrawnThisTurn && state.turnIdx === pIdx) {
      if (card.id !== state.drawnCardId) return false;
    }

    if (card.color === 'W') return true;
    if (card.color === state.activeColor) return true;
    if (card.value === top.value) return true;
    return false;
  }

  function canJumpIn(state, pIdx, card) {
    if (!state.options.jumpIn || state.phase !== 'PLAY' || state.stackCount > 0) return false;
    if (pIdx === state.turnIdx) return false;
    const top = topCard(state);
    if (!top || top.color === 'W' || card.color === 'W') return false;
    return card.color === top.color && card.value === top.value;
  }

  function finishRound(state, winnerIdx) {
    state.winnerIdx = winnerIdx;
    const n = state.players.length;
    const deltas = Array(n).fill(0);
    if (state.options.scoringMode === 'winner_gains') {
      let gained = 0;
      for (let i = 0; i < n; i++) {
        if (i !== winnerIdx) {
          gained += state.hands[i].reduce((sum, c) => sum + cardPoints(c), 0);
        }
      }
      state.players[winnerIdx].score += gained;
      deltas[winnerIdx] = gained;
      state.lastLog = `${state.players[winnerIdx].name} goes out and scores +${gained} pts!`;
    } else {
      for (let i = 0; i < n; i++) {
        if (i !== winnerIdx) {
          const pts = state.hands[i].reduce((sum, c) => sum + cardPoints(c), 0);
          state.players[i].score += pts;
          deltas[i] = pts;
        }
      }
      state.lastLog = `${state.players[winnerIdx].name} goes out! Opponents tally leftover points.`;
    }

    state.roundHistory.push({
      round: state.round,
      note: `${state.players[winnerIdx].name} won`,
      rows: state.players.map((p, i) => ({ name: p.name, delta: deltas[i], total: p.score }))
    });

    const hitTarget = state.options.targetScore > 0 && state.players.some((p) => p.score >= state.options.targetScore);
    state.phase = hitTarget || state.options.targetScore === 0 ? 'MATCH_END' : 'ROUND_END';
  }

  function advanceAfterPlay(state, pIdx, card, chosenColor, extraTargetIdx) {
    const n = state.players.length;
    if (chosenColor) {
      state.activeColor = chosenColor;
      card.chosenColor = chosenColor;
    } else if (card.color !== 'W') {
      state.activeColor = card.color;
    }

    // 7-0 House rule
    if (state.options.sevenZero && card.value === '0' && state.hands[pIdx].length > 0) {
      const oldHands = state.hands.slice();
      for (let i = 0; i < n; i++) {
        const fromIdx = nextSeat(i, n, -state.direction);
        state.hands[i] = oldHands[fromIdx];
      }
      state.lastLog += ' (0-Rule: All hands rotated!)';
    } else if (state.options.sevenZero && card.value === '7' && extraTargetIdx != null && extraTargetIdx !== pIdx && state.hands[pIdx].length > 0) {
      const tmp = state.hands[pIdx];
      state.hands[pIdx] = state.hands[extraTargetIdx];
      state.hands[extraTargetIdx] = tmp;
      state.lastLog += ` (7-Rule: Swapped hands with ${state.players[extraTargetIdx].name}!)`;
    }

    // Swap Hands card
    if (card.value === 'SWAP' && extraTargetIdx != null && extraTargetIdx !== pIdx && state.hands[pIdx].length > 0) {
      const tmp = state.hands[pIdx];
      state.hands[pIdx] = state.hands[extraTargetIdx];
      state.hands[extraTargetIdx] = tmp;
      state.lastLog = `${state.players[pIdx].name} swapped hands with ${state.players[extraTargetIdx].name}!`;
    }

    // Custom card
    if (card.value === 'CUSTOM' && state.hands[pIdx].length > 0) {
      const eff = state.options.customRuleEffect;
      if (eff === 'ALL_DRAW_1') {
        for (let i = 0; i < n; i++) if (i !== pIdx) drawCards(state, i, 1);
        state.lastLog = `${state.players[pIdx].name} played Custom Rule: Everyone draws 1!`;
      } else if (eff === 'TARGET_DRAW_2' && extraTargetIdx != null) {
        drawCards(state, extraTargetIdx, 2);
        state.lastLog = `${state.players[pIdx].name} played Custom Rule: ${state.players[extraTargetIdx].name} draws 2!`;
      } else if (eff === 'SKIP_ALL') {
        state.turnIdx = pIdx;
        state.phase = 'PLAY';
        state.lastLog = `${state.players[pIdx].name} played Custom Rule: Skip Everyone! Play again.`;
        return;
      }
    }

    // Check if player just went out
    if (state.hands[pIdx].length === 0) {
      // Official rule: if final card is +2 or +4, next player still draws before scoring
      const nxt = nextSeat(pIdx, n, state.direction);
      if (card.value === '+2') drawCards(state, nxt, 2);
      if (card.value === '+4') drawCards(state, nxt, 4);
      finishRound(state, pIdx);
      return;
    }

    // Check UNO vulnerability if player now has 1 card and hasn't called UNO
    if (state.hands[pIdx].length === 1 && !state.players[pIdx].unoCalled) {
      state.players[pIdx].vulnerableUno = true;
    } else {
      state.players[pIdx].vulnerableUno = false;
    }

    state.hasDrawnThisTurn = false;
    state.drawnCardId = null;

    // Two-player official adjustments
    if (n === 2) {
      if (card.value === 'SKIP' || card.value === 'REV') {
        state.turnIdx = pIdx;
        state.phase = 'PLAY';
        return;
      }
      if (card.value === '+2') {
        const opp = nextSeat(pIdx, n, 1);
        if (state.options.stacking) {
          state.stackCount += 2;
          state.stackType = '+2';
          state.turnIdx = opp;
        } else {
          drawCards(state, opp, 2);
          state.turnIdx = pIdx;
        }
        state.phase = 'PLAY';
        return;
      }
      if (card.value === '+4') {
        const opp = nextSeat(pIdx, n, 1);
        if (state.options.stacking) {
          state.stackCount += 4;
          state.stackType = '+4';
          state.turnIdx = opp;
          state.phase = 'PLAY';
        } else {
          // Allow challenge of +4
          state.turnIdx = opp;
          state.phase = 'CHALLENGE_WD4';
        }
        return;
      }
      state.turnIdx = nextSeat(pIdx, n, 1);
      state.phase = 'PLAY';
      return;
    }

    // 3+ players
    if (card.value === 'REV') {
      state.direction *= -1;
      state.turnIdx = nextSeat(pIdx, n, state.direction);
      state.phase = 'PLAY';
      return;
    }
    if (card.value === 'SKIP') {
      const skipped = nextSeat(pIdx, n, state.direction);
      state.turnIdx = nextSeat(skipped, n, state.direction);
      state.phase = 'PLAY';
      return;
    }
    if (card.value === '+2') {
      const nxt = nextSeat(pIdx, n, state.direction);
      if (state.options.stacking) {
        state.stackCount += 2;
        state.stackType = '+2';
        state.turnIdx = nxt;
      } else {
        drawCards(state, nxt, 2);
        state.turnIdx = nextSeat(nxt, n, state.direction);
      }
      state.phase = 'PLAY';
      return;
    }
    if (card.value === '+4') {
      const nxt = nextSeat(pIdx, n, state.direction);
      if (state.options.stacking) {
        state.stackCount += 4;
        state.stackType = '+4';
        state.turnIdx = nxt;
        state.phase = 'PLAY';
      } else {
        state.turnIdx = nxt;
        state.phase = 'CHALLENGE_WD4';
      }
      return;
    }

    state.turnIdx = nextSeat(pIdx, n, state.direction);
    state.phase = 'PLAY';
  }

  let _eventSeq = 0;
  function recordEvent(state, type, playerIdx, extra = {}) {
    state.lastEvent = { seq: ++_eventSeq, type, playerIdx, ...extra };
  }

  function applyAction(state, action) {
    const n = state.players.length;
    const pIdx = action.playerIdx;

    if (action.type === 'CALL_UNO') {
      if (state.hands[pIdx].length <= 2) {
        state.players[pIdx].unoCalled = true;
        state.players[pIdx].vulnerableUno = false;
        state.unoBanner = `${state.players[pIdx].name} shouted UNO!`;
        state.lastLog = state.unoBanner;
      } else {
        // False UNO call penalty (+2)
        drawCards(state, pIdx, 2);
        state.lastLog = `${state.players[pIdx].name} made a false UNO call! +2 penalty cards.`;
      }
      return state;
    }

    if (action.type === 'CATCH_UNO') {
      const targetIdx = action.targetIdx;
      const target = state.players[targetIdx];
      if (target && target.vulnerableUno && state.hands[targetIdx].length === 1) {
        target.vulnerableUno = false;
        drawCards(state, targetIdx, 2);
        state.unoBanner = `${state.players[pIdx].name} caught ${target.name} not saying UNO! +2 cards!`;
        state.lastLog = state.unoBanner;
      } else {
        // False catch penalty
        drawCards(state, pIdx, 2);
        state.lastLog = `${state.players[pIdx].name} falsely accused ${target?.name || 'player'}! +2 penalty cards.`;
      }
      return state;
    }

    if (action.type === 'CHOOSE_COLOR' && state.phase === 'CHOOSE_COLOR') {
      const pa = state.pendingAction;
      if (!pa || pa.playerIdx !== pIdx) return state;
      const chosen = COLORS.includes(action.color) ? action.color : 'R';
      if (pa.type === 'FIRST_WILD') {
        state.activeColor = chosen;
        state.pendingAction = null;
        state.phase = 'PLAY';
        state.lastLog = `${state.players[pIdx].name} chose starting color ${chosen}.`;
        return state;
      }
      const card = pa.card;
      const wd4Info = pa.wd4Info || null;
      state.pendingAction = null;
      advanceAfterPlay(state, pIdx, card, chosen, pa.targetIdx);
      if (state.phase === 'CHALLENGE_WD4' && wd4Info) {
        state.pendingAction = wd4Info;
      }
      return state;
    }

    if (action.type === 'PICK_TARGET' && (state.phase === 'SWAP_TARGET' || state.phase === 'CUSTOM_TARGET')) {
      const pa = state.pendingAction;
      if (!pa || pa.playerIdx !== pIdx) return state;
      pa.targetIdx = action.targetIdx;
      if (pa.needsColor) {
        state.phase = 'CHOOSE_COLOR';
        return state;
      }
      const card = pa.card;
      const wd4Info = pa.wd4Info || null;
      state.pendingAction = null;
      advanceAfterPlay(state, pIdx, card, null, pa.targetIdx);
      if (state.phase === 'CHALLENGE_WD4' && wd4Info) {
        state.pendingAction = wd4Info;
      }
      return state;
    }

    if (action.type === 'RESOLVE_WD4' && state.phase === 'CHALLENGE_WD4') {
      const pa = state.pendingAction;
      if (!pa || pIdx !== state.turnIdx) return state;
      const offenderIdx = pa.offenderIdx;
      const prevColor = pa.prevColor;
      const wasGuilty = state.hands[offenderIdx].some((c) => c.color === prevColor);

      state.pendingAction = null;
      if (action.challenge) {
        if (wasGuilty) {
          drawCards(state, offenderIdx, 4);
          state.lastLog = `Challenge WON! ${state.players[offenderIdx].name} held ${prevColor} and draws 4 cards!`;
          state.phase = 'PLAY';
          // Challenger keeps their turn!
        } else {
          drawCards(state, pIdx, 6);
          state.lastLog = `Challenge LOST! ${state.players[offenderIdx].name} was innocent. ${state.players[pIdx].name} draws 6 cards!`;
          state.turnIdx = n === 2 ? offenderIdx : nextSeat(pIdx, n, state.direction);
          state.phase = 'PLAY';
        }
      } else {
        drawCards(state, pIdx, 4);
        state.lastLog = `${state.players[pIdx].name} accepted +4 and drew 4 cards.`;
        state.turnIdx = n === 2 ? offenderIdx : nextSeat(pIdx, n, state.direction);
        state.phase = 'PLAY';
      }
      return state;
    }

    if (action.type === 'NEXT_ROUND' && state.phase === 'ROUND_END') {
      state.round += 1;
      state.dealerIdx = nextSeat(state.dealerIdx, n, 1);
      startRound(state);
      return state;
    }

    if (state.phase !== 'PLAY') return state;

    if (action.type === 'DRAW_CARD' && pIdx === state.turnIdx) {
      if (state.stackCount > 0) {
        const cnt = state.stackCount;
        const drawnList = drawCards(state, pIdx, cnt);
        recordEvent(state, 'DRAW', pIdx, { count: cnt, drawnCards: drawnList });
        state.lastLog = `${state.players[pIdx].name} drew ${cnt} stacked cards!`;
        state.stackCount = 0;
        state.stackType = null;
        state.hasDrawnThisTurn = false;
        state.drawnCardId = null;
        state.turnIdx = nextSeat(pIdx, n, state.direction);
        return state;
      }

      if (state.hasDrawnThisTurn) return state;

      if (state.options.drawUntilPlayable) {
        let safety = 0;
        let lastDrawn = null;
        const drawnList = [];
        while (safety++ < 40) {
          const d = drawCards(state, pIdx, 1)[0];
          if (!d) break;
          drawnList.push(d);
          lastDrawn = d;
          if (isPlayable(state, pIdx, d)) break;
        }
        if (lastDrawn && isPlayable(state, pIdx, lastDrawn)) {
          recordEvent(state, 'DRAW', pIdx, { count: drawnList.length, drawnCards: drawnList });
          state.hasDrawnThisTurn = true;
          state.drawnCardId = lastDrawn.id;
          state.lastLog = `${state.players[pIdx].name} drew until playable (${lastDrawn.value}). Play it or Pass.`;
        } else {
          recordEvent(state, 'DRAW', pIdx, { count: drawnList.length, drawnCards: drawnList });
          state.lastLog = `${state.players[pIdx].name} drew cards and passed.`;
          state.turnIdx = nextSeat(pIdx, n, state.direction);
        }
        return state;
      }

      const drawn = drawCards(state, pIdx, 1)[0];
      if (!drawn) {
        state.turnIdx = nextSeat(pIdx, n, state.direction);
        return state;
      }
      recordEvent(state, 'DRAW', pIdx, { count: 1, drawnCards: [drawn] });
      if (isPlayable(state, pIdx, drawn)) {
        state.hasDrawnThisTurn = true;
        state.drawnCardId = drawn.id;
        state.lastLog = `${state.players[pIdx].name} drew a playable card! Play it or Pass.`;
      } else {
        state.lastLog = `${state.players[pIdx].name} drew 1 card.`;
        state.turnIdx = nextSeat(pIdx, n, state.direction);
      }
      return state;
    }

    if (action.type === 'PASS_AFTER_DRAW' && pIdx === state.turnIdx && state.hasDrawnThisTurn) {
      state.hasDrawnThisTurn = false;
      state.drawnCardId = null;
      state.lastLog = `${state.players[pIdx].name} kept the drawn card and ended turn.`;
      state.turnIdx = nextSeat(pIdx, n, state.direction);
      return state;
    }

    if (action.type === 'PLAY_CARD') {
      const hand = state.hands[pIdx];
      const idx = hand.findIndex((c) => c.id === action.cardId);
      if (idx < 0) return state;
      const card = hand[idx];

      const isNormalTurn = pIdx === state.turnIdx && isPlayable(state, pIdx, card);
      const isJump = canJumpIn(state, pIdx, card);
      if (!isNormalTurn && !isJump) return state;

      // Clear any previous player's un-caught UNO vulnerability when next action starts
      state.players.forEach((pl, i) => { if (i !== pIdx) pl.vulnerableUno = false; });

      const prevColor = state.activeColor;
      hand.splice(idx, 1);
      state.discardPile.push(card);
      recordEvent(state, 'PLAY', pIdx, { cardId: card.id });
      state.lastLog = `${state.players[pIdx].name} played ${card.color === 'W' ? '' : card.color + ' '}${card.value}${isJump ? ' (JUMP-IN!)' : ''}.`;

      if (isJump) state.turnIdx = pIdx;

      // If card is +4 and not stacking, record challenge context BEFORE advance
      const wd4Info = card.value === '+4' && !state.options.stacking ? { offenderIdx: pIdx, prevColor } : null;

      // Check if we need target selection (SWAP, 7-rule with >2 players, CUSTOM TARGET_DRAW_2)
      const needsSwapTarget =
        (card.value === 'SWAP' || (state.options.sevenZero && card.value === '7')) &&
        hand.length > 0 && n > 2;
      const needsCustomTarget =
        card.value === 'CUSTOM' && state.options.customRuleEffect === 'TARGET_DRAW_2' && hand.length > 0 && n > 2;

      const autoTarget = n === 2 ? nextSeat(pIdx, 2, 1) : null;

      if (needsSwapTarget || needsCustomTarget) {
        if (action.targetIdx != null) {
          if (card.color === 'W' && !action.color) {
            state.pendingAction = { type: 'CHOOSE_COLOR', playerIdx: pIdx, card, targetIdx: action.targetIdx, wd4Info };
            state.phase = 'CHOOSE_COLOR';
            return state;
          }
          if (wd4Info) state.pendingAction = wd4Info;
          advanceAfterPlay(state, pIdx, card, action.color, action.targetIdx);
          if (state.phase === 'CHALLENGE_WD4' && wd4Info) {
            state.pendingAction = wd4Info;
          }
          return state;
        }
        state.pendingAction = {
          type: needsSwapTarget ? 'SWAP_TARGET' : 'CUSTOM_TARGET',
          playerIdx: pIdx,
          card,
          needsColor: card.color === 'W',
          wd4Info
        };
        state.phase = needsSwapTarget ? 'SWAP_TARGET' : 'CUSTOM_TARGET';
        return state;
      }

      if (card.color === 'W' && hand.length > 0) {
        if (action.color && COLORS.includes(action.color)) {
          if (wd4Info) state.pendingAction = wd4Info;
          advanceAfterPlay(state, pIdx, card, action.color, autoTarget);
          if (state.phase === 'CHALLENGE_WD4' && wd4Info) {
            state.pendingAction = wd4Info;
          }
          return state;
        }
        state.pendingAction = { type: 'CHOOSE_COLOR', playerIdx: pIdx, card, targetIdx: autoTarget, wd4Info };
        state.phase = 'CHOOSE_COLOR';
        return state;
      }

      if (wd4Info) state.pendingAction = wd4Info;
      advanceAfterPlay(state, pIdx, card, null, autoTarget);
      // Restore wd4Info if CHALLENGE_WD4 was entered
      if (state.phase === 'CHALLENGE_WD4' && wd4Info) {
        state.pendingAction = wd4Info;
      }
      return state;
    }

    return state;
  }

  // ---------- AI (Easy / Medium / Hard) ----------
  function pickBestColor(hand) {
    const counts = { R: 0, B: 0, G: 0, Y: 0 };
    hand.forEach((c) => { if (counts[c.color] !== undefined) counts[c.color] += 1; });
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  }

  function computeAIMove(state, pIdx, difficulty = 'medium') {
    // Catch vulnerable opponents first (Medium/Hard)
    if (difficulty !== 'easy') {
      for (let i = 0; i < state.players.length; i++) {
        if (i !== pIdx && state.players[i].vulnerableUno && state.hands[i].length === 1) {
          if (difficulty === 'hard' || Math.random() < 0.65) {
            return { type: 'CATCH_UNO', playerIdx: pIdx, targetIdx: i };
          }
        }
      }
    }

    if (state.phase === 'CHOOSE_COLOR' && state.pendingAction?.playerIdx === pIdx) {
      const color = difficulty === 'easy'
        ? COLORS[Math.floor(Math.random() * 4)]
        : pickBestColor(state.hands[pIdx]);
      return { type: 'CHOOSE_COLOR', playerIdx: pIdx, color };
    }

    if ((state.phase === 'SWAP_TARGET' || state.phase === 'CUSTOM_TARGET') && state.pendingAction?.playerIdx === pIdx) {
      const others = state.players.map((_, i) => i).filter((i) => i !== pIdx);
      others.sort((a, b) => state.hands[a].length - state.hands[b].length);
      const targetIdx = state.phase === 'SWAP_TARGET' ? others[0] : others[0]; // Target player with fewest cards!
      return { type: 'PICK_TARGET', playerIdx: pIdx, targetIdx };
    }

    if (state.phase === 'CHALLENGE_WD4' && pIdx === state.turnIdx) {
      let challenge = false;
      if (difficulty === 'easy') challenge = Math.random() < 0.25;
      else if (difficulty === 'medium') challenge = Math.random() < 0.35;
      else {
        // Hard: challenge more often if offender has many cards (likely held matching color)
        const offIdx = state.pendingAction?.offenderIdx;
        const offenderLen = (offIdx != null && state.hands[offIdx]) ? state.hands[offIdx].length : 0;
        challenge = offenderLen >= 5 ? Math.random() < 0.55 : Math.random() < 0.2;
      }
      return { type: 'RESOLVE_WD4', playerIdx: pIdx, challenge };
    }

    if (state.phase !== 'PLAY' || state.turnIdx !== pIdx) return null;

    const hand = state.hands[pIdx];
    const playable = hand.filter((c) => isPlayable(state, pIdx, c));

    if (playable.length === 0) {
      if (state.hasDrawnThisTurn) return { type: 'PASS_AFTER_DRAW', playerIdx: pIdx };
      return { type: 'DRAW_CARD', playerIdx: pIdx };
    }

    // Call UNO automatically when playing down to 1 card
    if (hand.length === 2 && !state.players[pIdx].unoCalled && (difficulty !== 'easy' || Math.random() < 0.5)) {
      return { type: 'CALL_UNO', playerIdx: pIdx };
    }

    let chosenCard = playable[0];
    if (difficulty === 'easy') {
      chosenCard = playable[Math.floor(Math.random() * playable.length)];
    } else if (difficulty === 'medium') {
      // Prefer non-wild highest point value first
      const nonWild = playable.filter((c) => c.color !== 'W');
      const pool = nonWild.length > 0 ? nonWild : playable;
      pool.sort((a, b) => cardPoints(b) - cardPoints(a));
      chosenCard = pool[0];
    } else {
      // Hard AI: check next player's hand count! If next player has <= 2 cards, prioritize attack (+4, +2, SKIP, REV)
      const nxt = nextSeat(pIdx, state.players.length, state.direction);
      const nxtDanger = state.hands[nxt].length <= 2;
      const scored = playable.map((c) => {
        let score = cardPoints(c);
        if (c.color !== 'W') score += 15; // Save wilds unless needed
        if (nxtDanger && (c.value === '+4' || c.value === '+2' || c.value === 'SKIP' || c.value === 'REV')) {
          score += 80;
        }
        // Prefer color we have the most of
        const sameColorCount = hand.filter((x) => x.color === c.color).length;
        score += sameColorCount * 4;
        // Avoid illegal WD4 bluff if holding activeColor unless desperate
        if (c.value === '+4' && hand.some((x) => x.color === state.activeColor)) {
          score -= 35;
        }
        return { c, score };
      });
      scored.sort((a, b) => b.score - a.score);
      chosenCard = scored[0].c;
    }

    const action = { type: 'PLAY_CARD', playerIdx: pIdx, cardId: chosenCard.id };
    if (chosenCard.color === 'W') {
      action.color = difficulty === 'easy' ? COLORS[Math.floor(Math.random() * 4)] : pickBestColor(hand.filter((x) => x.id !== chosenCard.id));
    }
    if (chosenCard.value === 'SWAP' || (state.options.sevenZero && chosenCard.value === '7')) {
      const others = state.players.map((_, i) => i).filter((i) => i !== pIdx);
      others.sort((a, b) => state.hands[a].length - state.hands[b].length);
      action.targetIdx = others[0];
    }
    return action;
  }

  return { createGame, applyAction, isPlayable, canJumpIn, computeAIMove, cardPoints, COLORS };
})();
