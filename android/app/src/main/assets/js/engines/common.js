/**
 * Shared deck, ranking, and utility helpers across all 6 card game engines.
 */
window.GameCommon = (() => {
  const SUITS = ['S', 'D', 'C', 'H']; // Kachuful sequence order: Spades, Diamonds, Clubs, Hearts
  const SUIT_SYMBOLS = { S: '♠', D: '♦', C: '♣', H: '♥', JOKER: '★' };
  const SUIT_NAMES = { S: 'Spades', D: 'Diamonds', C: 'Clubs', H: 'Hearts' };
  const RANKS_STD = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const RANK_VALUE_STD = {
    '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8,
    '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14
  };

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function makeStandardDeck(deckNum = 1, includeJokers = 0) {
    const deck = [];
    for (let d = 0; d < deckNum; d++) {
      for (const s of ['S', 'H', 'D', 'C']) {
        for (const r of RANKS_STD) {
          deck.push({
            id: `std_${d}_${s}_${r}`,
            suit: s,
            rank: r,
            value: RANK_VALUE_STD[r],
            deckIdx: d
          });
        }
      }
      for (let j = 0; j < includeJokers; j++) {
        deck.push({
          id: `std_${d}_JOKER_${j}`,
          suit: 'JOKER',
          rank: 'JOKER',
          value: 0,
          isPrintedJoker: true,
          deckIdx: d
        });
      }
    }
    return deck;
  }

  function sortStandardHand(hand) {
    const suitOrder = { S: 0, H: 1, C: 2, D: 3, JOKER: 4 };
    return hand.slice().sort((a, b) => {
      if (suitOrder[a.suit] !== suitOrder[b.suit]) return suitOrder[a.suit] - suitOrder[b.suit];
      return (a.value || 0) - (b.value || 0);
    });
  }

  function nextSeat(idx, total, dir = 1) {
    return (idx + dir + total * 10) % total;
  }

  function cardShortName(c) {
    if (!c) return '';
    if (c.rank === 'JOKER') return 'Joker';
    if (c.color) return `${c.color === 'W' ? 'Wild' : c.color} ${c.value}`;
    return `${c.rank}${SUIT_SYMBOLS[c.suit] || ''}`;
  }

  /**
   * Determines winner index within trickCards: [{ playerIdx, card }]
   */
  function evaluateTrickWinner(trickCards, ledSuit, trumpSuit, rankFn) {
    let best = trickCards[0];
    const getPower = (c) => {
      const r = rankFn ? rankFn(c, trumpSuit) : (c.value || 0);
      const isTrump = trumpSuit && (c.suit === trumpSuit || (rankFn && c._isPermTrump));
      if (isTrump) return 2000 + r;
      if (c.suit === ledSuit) return 1000 + r;
      return r;
    };
    let bestPower = getPower(best.card);
    for (let i = 1; i < trickCards.length; i++) {
      const p = getPower(trickCards[i].card);
      if (p > bestPower) {
        best = trickCards[i];
        bestPower = p;
      }
    }
    return best.playerIdx;
  }

  function legalTrickCards(hand, ledSuit) {
    if (!ledSuit) return hand.slice();
    const matching = hand.filter((c) => c.suit === ledSuit);
    return matching.length > 0 ? matching : hand.slice();
  }

  return {
    SUITS,
    SUIT_SYMBOLS,
    SUIT_NAMES,
    RANKS_STD,
    RANK_VALUE_STD,
    shuffle,
    makeStandardDeck,
    sortStandardHand,
    nextSeat,
    cardShortName,
    evaluateTrickWinner,
    legalTrickCards
  };
})();
