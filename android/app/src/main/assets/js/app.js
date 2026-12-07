/**
 * Family Card Arcade — Main UI & Application Controller
 */
(() => {
  const { SUITS, SUIT_SYMBOLS, SUIT_NAMES, cardShortName } = window.GameCommon;

  const AVATARS = ['🦁', '🦊', '🐼', '🐯', '🐸', '🦉', '🦄', '🐲', '🐙', '👑'];

  const GAMES = [
    {
      id: 'uno',
      title: 'UNO',
      icon: '🎴',
      iconBg: 'linear-gradient(135deg,#e52521,#f59e0b)',
      playersLabel: '2–10 Players',
      minP: 2, maxP: 10,
      desc: 'Classic color & number matching, Action & Wild cards, +4 Challenges & House Rules.',
      rulesHtml: `
        <p><strong>Objective:</strong> Be the first to empty your hand and reach 500 points (or win a single round).</p>
        <ul>
          <li>Match the top discard card by <strong>color, number, or symbol</strong>, or play any <strong>Wild</strong>.</li>
          <li><strong>Wild +4:</strong> Legal only when holding no cards matching the current color. Next player may <strong>Challenge</strong> (+4 offender draws 4 if guilty; challenger draws 6 if innocent).</li>
          <li><strong>UNO!:</strong> Tap <strong>UNO!</strong> when going down to 1 card. Opponents can tap <strong>Catch UNO!</strong> if you forget (+2 penalty).</li>
          <li><strong>2-Player Rules:</strong> Reverse acts like Skip; Skip/+2/+4 give you another turn immediately.</li>
        </ul>`
    },
    {
      id: 'judgement',
      title: 'Judgement',
      icon: '⚖️',
      iconBg: 'linear-gradient(135deg,#2563eb,#06b6d4)',
      playersLabel: '3–8 Players',
      minP: 3, maxP: 8,
      desc: 'Predict exact Haath each round. Hit your exact judgement for 10 + Prediction points!',
      rulesHtml: `
        <p><strong>Objective:</strong> Predict the exact number of Haath you will win each round.</p>
        <ul>
          <li><strong>Dealer Restriction:</strong> The dealer cannot make the sum of all predictions equal the total Haath in that round.</li>
          <li><strong>Hukum:</strong> Either rotates in Kachuful order (♠ → ♦ → ♣ → ♥) or the highest predictor selects it.</li>
          <li><strong>Scoring:</strong> Exact prediction = <code>10 + Prediction</code> points. Over or under = <code>0</code> points.</li>
        </ul>`
    },
    {
      id: 'mendicot',
      title: 'Mendikot',
      icon: '🔟',
      iconBg: 'linear-gradient(135deg,#059669,#10b981)',
      playersLabel: '4 Players (2v2)',
      minP: 4, maxP: 4,
      desc: 'Partnership Haath-taker! Capture Tens (Mendis) with Band Hukum or Cut Hukum.',
      rulesHtml: `
        <p><strong>Teams:</strong> Seats 1 &amp; 3 vs Seats 2 &amp; 4 (partners sit opposite).</p>
        <ul>
          <li><strong>Band Hukum:</strong> Player to dealer's right hides 1 card from their first 5. Any void player may reveal it during play to set Hukum.</li>
          <li><strong>Cut Hukum:</strong> First card played out of suit automatically sets Hukum for the round.</li>
          <li><strong>Winning:</strong> 3 Tens wins; all 4 Tens = <strong>Mendikot</strong> (double); all 13 Haath = <strong>Whitewash</strong>. Tie at 2-2 Tens goes to 7+ Haath.</li>
        </ul>`
    },
    {
      id: 'rummy',
      title: 'Indian Rummy',
      icon: '🃏',
      iconBg: 'linear-gradient(135deg,#7c3aed,#ec4899)',
      playersLabel: '2–6 Players',
      minP: 2, maxP: 6,
      desc: '13-card pure single game! Build Pure & Impure Sequences + Sets with Wild Jokers.',
      rulesHtml: `
        <p><strong>Winning Hand (13 cards):</strong></p>
        <ul>
          <li>At least <strong>2 Sequences</strong>, of which at least <strong>1 must be a Pure Sequence</strong> (no Joker substitution).</li>
          <li><code>A-2-3</code> and <code>Q-K-A</code> are valid sequences; <code>K-A-2</code> is invalid.</li>
          <li><strong>Sets:</strong> 3 or 4 cards of same rank in distinct suits (no duplicate suits).</li>
          <li>On your turn: Draw from Closed or Open Deck, arrange groups, then Discard or place your 14th card into <strong>Declare</strong>!</li>
        </ul>`
    },
    {
      id: 'saat_aath',
      title: '7-8 (Saat-Aath)',
      icon: '7️⃣',
      iconBg: 'linear-gradient(135deg,#d97706,#f59e0b)',
      playersLabel: '2 Players',
      minP: 2, maxP: 2,
      desc: '30-card duel with 5 hand + 5 hidden + 5 open table cards & Patti Kheench.',
      rulesHtml: `
        <p><strong>30-Card Deck:</strong> A down to 7 in ♠ ♥, and A down to 8 in ♦ ♣.</p>
        <ul>
          <li><strong>Targets:</strong> Non-dealer calls Hukum on 5 cards and targets <strong>8 Haath</strong>; Dealer targets <strong>7 Haath</strong>.</li>
          <li>Play from your hand or any face-up table card (which flips the hidden card underneath).</li>
          <li><strong>Patti Kheench:</strong> Surplus Haath winner pulls random cards from the loser between rounds (Keep &amp; Return or Reject).</li>
        </ul>`
    },
    {
      id: 'do_teen_paanch',
      title: '2-3-5',
      icon: '🎯',
      iconBg: 'linear-gradient(135deg,#db2777,#f43f5e)',
      playersLabel: '3 Players',
      minP: 3, maxP: 3,
      desc: 'Fast 3-player 30-card battle! Rotating 5, 3, and 2 Haath targets + Card Pulling.',
      rulesHtml: `
        <p><strong>30-Card Deck:</strong> 10 cards per player (5 dealt first to choose Hukum, then 3 + 2).</p>
        <ul>
          <li><strong>Rotating Targets:</strong> Hukum Caller (dealer's right) = <strong>5</strong>, Third Player = <strong>3</strong>, Dealer = <strong>2</strong>.</li>
          <li><strong>7-8 High-Hukum Variant (Optional):</strong> 7♥ is highest permanent Hukum, 7♠ is second-highest.</li>
          <li><strong>Patti Kheench:</strong> Players exceeding targets pull cards from players who fell short between rounds.</li>
        </ul>`
    }
  ];

  // Persistent App Settings
  const SETTINGS_KEY = 'fca_settings_v1';
  let settings = loadSettings();

  function loadSettings() {
    const def = {
      theme: 'emerald',
      cardBack: 'crimson',
      fourColor: false,
      muted: false,
      volume: 0.75,
      haptics: true,
      messageDurationSec: 3,
      playerName: 'Player 1',
      playerAvatar: '🦁'
    };
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      return raw ? { ...def, ...JSON.parse(raw) } : def;
    } catch (_) {
      return def;
    }
  }

  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (_) {}
    applySettings();
  }

  function applySettings() {
    document.documentElement.setAttribute('data-theme', settings.theme);
    window.CardRenderer.setOptions({ fourColor: settings.fourColor, backStyle: settings.cardBack });
    window.SFX.configure({ isMuted: settings.muted, vol: settings.volume, useHaptics: settings.haptics });
    document.getElementById('btn-mute').textContent = settings.muted ? '🔇' : '🔊';
  }

  // App UI State
  const ui = {
    screen: 'HOME', // HOME | SETUP | JOIN | LOBBY_CLIENT | TABLE
    playMode: 'pass_play', // pass_play | hotspot_host | hotspot_join
    selectedGameId: 'uno',
    setupPlayers: [],
    setupOptions: {},
    dealerMode: 'first', // first | random | high_card | specific
    dealerSpecificIdx: 0,
    discoveredRooms: [],
    netStatusText: '',
    clientLobby: null,

    // Active Game State
    gameState: null, // Authoritative on Pass&Play & Host; sanitized on Client
    selectedCardId: null,
    pendingJudgementBid: null,
    lastAnimatedSeq: 0,
    revealingDrawIds: new Set(),
    revealTimer: null,
    revealSeatIdx: null,
    bannerMsg: '',
    bannerTimer: null,
    rummyTargetGroupHint: null,
    curtainDismissedForKey: null,
    aiTimer: null,
    trickTimer: null,
    confettiRunning: false
  };

  // ---------- Toast, Persistent Event Banner & Modals ----------
  function showToast(msg) {
    const box = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast-pill';
    el.textContent = msg;
    box.appendChild(el);
    const ms = Math.max(3000, (Number(settings.messageDurationSec) || 3) * 1000);
    setTimeout(() => { el.remove(); }, ms);
  }

  function showPersistentBanner(msg) {
    if (!msg) return;
    ui.bannerMsg = msg;
    if (ui.bannerTimer) clearTimeout(ui.bannerTimer);
    const ms = Math.max(3000, (Number(settings.messageDurationSec) || 3) * 1000);
    ui.bannerTimer = setTimeout(() => {
      ui.bannerMsg = '';
      const el = document.getElementById('arena-event-banner');
      if (el) el.remove();
    }, ms);
  }

  function openDialog(id) {
    const dlg = document.getElementById(id);
    if (dlg && !dlg.open) dlg.showModal();
  }

  function closeDialog(id) {
    const dlg = document.getElementById(id);
    if (dlg && dlg.open) dlg.close();
  }

  function setupDialogDismiss() {
    document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => closeDialog(btn.getAttribute('data-close-dialog')));
    });
    ['modal-settings', 'modal-rules', 'modal-scores'].forEach((id) => {
      const dlg = document.getElementById(id);
      let downOut = false;
      const isOut = (e) => {
        const r = dlg.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      dlg.addEventListener('pointerdown', (e) => { downOut = isOut(e); });
      dlg.addEventListener('pointerup', (e) => { if (downOut && isOut(e)) dlg.close(); });
    });
  }

  // ---------- Confetti Celebration ----------
  function launchConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    canvas.classList.remove('hidden');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const ctx = canvas.getContext('2d');
    const colors = ['#f4c542', '#e52521', '#1b6fe5', '#1ca649', '#ec4899', '#38bdf8'];
    const parts = Array.from({ length: 90 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height * 0.5,
      w: 7 + Math.random() * 6,
      h: 10 + Math.random() * 8,
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.2,
      c: colors[Math.floor(Math.random() * colors.length)]
    }));
    ui.confettiRunning = true;
    const start = performance.now();
    function tick(now) {
      if (!ui.confettiRunning || now - start > 3400) {
        canvas.classList.add('hidden');
        ui.confettiRunning = false;
        return;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of parts) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // ---------- Engine Lookup ----------
  function getEngine(gameId) {
    if (gameId === 'uno') return window.UnoEngine;
    if (gameId === 'judgement') return window.JudgementEngine;
    if (gameId === 'mendicot') return window.MendicotEngine;
    if (gameId === 'rummy') return window.RummyEngine;
    return window.SaatDoEngine;
  }

  function defaultOptionsFor(gameId) {
    if (gameId === 'uno') {
      return {
        edition: 'modern', targetScore: 500, scoringMode: 'winner_gains',
        stacking: false, jumpIn: false, sevenZero: false, drawUntilPlayable: false,
        customRuleEffect: 'ALL_DRAW_1'
      };
    }
    if (gameId === 'judgement') {
      return { format: 'up_and_down', trumpMode: 'kachuful', dealerRestriction: true, maxCards: 7 };
    }
    if (gameId === 'mendicot') {
      return { trumpMode: 'band', direction: -1, totalRounds: 1 };
    }
    if (gameId === 'rummy') {
      return { openJokerPickup: false, autoAssist: true };
    }
    if (gameId === 'saat_aath') {
      return { mode: '7-8', highTrump7: false, pattiKheench: true, totalRounds: 4 };
    }
    return { mode: '2-3-5', highTrump7: false, pattiKheench: true, totalRounds: 6 };
  }

  function initSetupForGame(gameId) {
    ui.selectedGameId = gameId;
    const g = GAMES.find((x) => x.id === gameId);
    ui.setupOptions = defaultOptionsFor(gameId);

    const targetCount = Math.max(g.minP, Math.min(g.maxP, g.id === 'uno' || g.id === 'judgement' ? 4 : g.minP));
    ui.setupPlayers = [];
    for (let i = 0; i < targetCount; i++) {
      const isHost = i === 0;
      ui.setupPlayers.push({
        name: isHost ? (settings.playerName || 'Player 1') : (ui.playMode === 'pass_play' ? (i === 1 ? 'Player 2' : `Bot ${i}`) : `Bot ${i}`),
        avatar: isHost ? (settings.playerAvatar || AVATARS[0]) : AVATARS[i % AVATARS.length],
        isAI: !isHost && !(ui.playMode === 'pass_play' && i === 1),
        aiDifficulty: 'medium',
        clientId: null
      });
    }
    ui.dealerMode = 'first';
    ui.dealerSpecificIdx = 0;

    if (ui.playMode === 'hotspot_host') {
      window.NetManager.startHost(settings.playerName || 'Host', gameId);
    } else {
      window.NetManager.setPassPlay();
    }
    ui.screen = 'SETUP';
    render();
  }

  // ---------- Networking Integration ----------
  window.NetManager.init({
    onState: (ev) => {
      if (ev.kind === 'REMOTE_ACTION') {
        handleHostIncomingRemoteAction(ev.clientId, ev.action);
      } else if (ev.kind === 'CLIENT_STATE') {
        ui.gameState = ev.state;
        ui.screen = 'TABLE';
        ui.selectedCardId = null;
        if (ev.sfx && window.SFX[ev.sfx]) window.SFX[ev.sfx]();
        prepareHumanDrawReveal(ev.state, ev.state._viewerSeatIdx ?? 0);
        render();
        checkPostStateEffects();
      }
    },
    onLobby: (ev) => {
      if (ev.remoteLobby) {
        ui.clientLobby = ev.remoteLobby;
        ui.screen = 'LOBBY_CLIENT';
        render();
      } else if (ev.remoteClients && ui.playMode === 'hotspot_host') {
        syncRemoteClientsIntoRoster(ev.remoteClients);
        if (ui.screen === 'SETUP') render();
      }
    },
    onRooms: (rooms) => {
      ui.discoveredRooms = rooms;
      if (ui.screen === 'HOME' && ui.playMode === 'hotspot_join') render();
    },
    onStatus: (st) => {
      if (st.type === 'host_ready') {
        ui.netStatusText = `Room ${st.roomCode} • IP: ${st.ips[0] || '192.168.43.1'}`;
        if (ui.screen === 'SETUP') render();
      } else if (st.type === 'welcomed') {
        showToast(`Joined Room ${st.roomCode}!`);
        ui.screen = 'LOBBY_CLIENT';
        render();
      } else if (st.type === 'disconnected') {
        showToast('Disconnected from host.');
        if (ui.screen === 'LOBBY_CLIENT' || ui.screen === 'TABLE') {
          stopGameTimers();
          clearDrawReveal();
          ui.gameState = null;
          ui.screen = 'HOME';
          render();
        }
      } else if (st.type === 'error') {
        showToast(st.message);
        window.SFX.penalty();
      }
    }
  });

  function syncRemoteClientsIntoRoster(clients) {
    // Keep assigned clientIds valid, auto-assign new joiners to first AI/empty slot or append if room
    const activeIds = new Set(clients.map((c) => c.clientId));
    ui.setupPlayers.forEach((p) => {
      if (p.clientId && !activeIds.has(p.clientId)) {
        p.clientId = null;
        p.isAI = true;
        p.name = `Bot ${p.seatIdx || ''}`.trim();
      }
    });
    const g = GAMES.find((x) => x.id === ui.selectedGameId);
    for (const c of clients) {
      const already = ui.setupPlayers.some((p) => p.clientId === c.clientId);
      if (!already) {
        const aiSlot = ui.setupPlayers.find((p, idx) => idx > 0 && p.isAI && !p.clientId);
        if (aiSlot) {
          aiSlot.clientId = c.clientId;
          aiSlot.isAI = false;
          aiSlot.name = c.name;
          aiSlot.avatar = c.avatar;
        } else if (ui.setupPlayers.length < g.maxP) {
          ui.setupPlayers.push({
            name: c.name,
            avatar: c.avatar,
            isAI: false,
            aiDifficulty: 'medium',
            clientId: c.clientId
          });
        }
      }
    }
    broadcastHostLobby();
  }

  function broadcastHostLobby() {
    if (window.NetManager.getMode() !== 'hotspot_host') return;
    window.NetManager.syncLobbyToClients({
      gameId: ui.selectedGameId,
      roomCode: window.NetManager.getRoomCode(),
      players: ui.setupPlayers.map((p, idx) => ({
        seatIdx: idx,
        name: p.name,
        avatar: p.avatar,
        isAI: p.isAI,
        aiDifficulty: p.aiDifficulty,
        isRemote: !!p.clientId
      }))
    });
  }

  function handleHostIncomingRemoteAction(clientId, action) {
    if (!ui.gameState || !action) return;
    const seatIdx = ui.gameState.players.findIndex((p) => p.clientId === clientId);
    if (seatIdx < 0) return;
    dispatchAction({ ...action, playerIdx: seatIdx });
  }

  // ---------- Game Loop, Actions & AI ----------
  function clearDrawReveal() {
    if (ui.revealTimer) {
      clearTimeout(ui.revealTimer);
      ui.revealTimer = null;
    }
    ui.revealingDrawIds.clear();
    ui.revealSeatIdx = null;
    document.getElementById('drawn-reveal-overlay')?.remove();
  }

  function stopGameTimers() {
    if (ui.aiTimer) { clearTimeout(ui.aiTimer); ui.aiTimer = null; }
    if (ui.trickTimer) { clearTimeout(ui.trickTimer); ui.trickTimer = null; }
  }

  function prepareHumanDrawReveal(st, knownViewerIdx) {
    const ev = st?.lastEvent;
    if (!ev || ev.type !== 'DRAW' || !ev.drawnCards || ev.drawnCards.length === 0) return;
    if (ev.seq <= ui.lastAnimatedSeq) return;
    const targetViewer = knownViewerIdx != null
      ? knownViewerIdx
      : (window.NetManager.getMode() === 'hotspot_host' ? 0 : ev.playerIdx);
    if (ev.playerIdx !== targetViewer || st.players[ev.playerIdx]?.isAI) return;
    ui.revealingDrawIds = new Set(ev.drawnCards.map((c) => c.id));
    ui.revealSeatIdx = ev.playerIdx;
  }

  function startMatch() {
    const g = GAMES.find((x) => x.id === ui.selectedGameId);
    if (ui.setupPlayers.length < g.minP || ui.setupPlayers.length > g.maxP) {
      showToast(`${g.title} requires ${g.minP}–${g.maxP} players.`);
      return;
    }

    let dealerIdx = 0;
    const n = ui.setupPlayers.length;
    if (ui.dealerMode === 'random') {
      dealerIdx = Math.floor(Math.random() * n);
    } else if (ui.dealerMode === 'specific') {
      dealerIdx = ui.dealerSpecificIdx % n;
    } else if (ui.dealerMode === 'high_card') {
      // Draw-high-card simulation with fun announcement
      const draws = ui.setupPlayers.map((p) => ({ p, val: Math.floor(Math.random() * 13) + 2 }));
      draws.sort((a, b) => b.val - a.val);
      dealerIdx = ui.setupPlayers.indexOf(draws[0].p);
      showToast(`High Card Draw: ${draws[0].p.name} drew highest and deals!`);
    }

    const engine = getEngine(ui.selectedGameId);
    const opts = { ...ui.setupOptions, dealerIdx };
    const state = engine.createGame(ui.setupPlayers, opts);

    window.SFX.shuffle();
    ui.gameState = state;
    ui.selectedCardId = null;
    ui.pendingJudgementBid = null;
    ui.lastAnimatedSeq = 0;
    ui.revealingDrawIds.clear();
    ui.revealSeatIdx = null;
    ui.bannerMsg = '';
    ui.curtainDismissedForKey = null;
    ui.screen = 'TABLE';

    if (window.NetManager.getMode() === 'hotspot_host') {
      window.NetManager.syncGameStateToClients(state, 'shuffle');
    }

    render();
    scheduleAutomation();
  }

  function dispatchAction(action) {
    const netMode = window.NetManager.getMode();
    if (netMode === 'hotspot_client') {
      window.NetManager.sendClientAction(action);
      return;
    }

    const st = ui.gameState;
    if (!st) return;
    // Clear any lingering draw-reveal overlay when a new action happens
    clearDrawReveal();
    const engine = getEngine(st.gameId);
    const prevPhase = st.phase;
    const prevTurn = st.turnIdx;

    engine.applyAction(st, action);

    // Sound effects
    let sfxName = 'cardPlay';
    if (action.type === 'CALL_UNO' || action.type === 'CATCH_UNO') sfxName = 'unoShout';
    else if (action.type === 'DRAW_CARD' || action.type === 'DRAW_CLOSED' || action.type === 'DRAW_OPEN') sfxName = 'cardFlip';
    else if (action.type === 'COLLECT_TRICK') sfxName = 'trickWin';
    else if (st.phase === 'ROUND_END' || st.phase === 'MATCH_END') sfxName = 'winFanfare';
    else if (action.type === 'CHOOSE_COLOR' || action.type === 'CHOOSE_TRUMP' || action.type === 'PLACE_BID') sfxName = 'click';
    else if (action.type === 'REVEAL_BAND_TRUMP') sfxName = 'cardFlip';

    if (window.SFX[sfxName]) window.SFX[sfxName]();

    if (st.turnIdx !== prevTurn || st.phase !== prevPhase) {
      ui.selectedCardId = null;
      ui.pendingJudgementBid = null;
    }

    // Show persistent banner (minimum 3s or user-configured duration) for key game events
    if (st.phase === 'TRICK_PAUSE' || action.type === 'CALL_UNO' || action.type === 'CATCH_UNO' ||
        action.type === 'RESOLVE_WD4' || action.type === 'REVEAL_BAND_TRUMP' ||
        (st.lastLog && (st.lastLog.includes('Cut Hukum') || st.lastLog.includes('drew') || st.lastLog.includes('Patti Kheench')))) {
      showPersistentBanner(st.lastLog);
    }

    if (netMode === 'hotspot_host') {
      window.NetManager.syncGameStateToClients(st, sfxName);
    }

    prepareHumanDrawReveal(st);
    render();
    checkPostStateEffects();
    scheduleAutomation();
  }

  function checkPostStateEffects() {
    const st = ui.gameState;
    if (!st) return;
    if (st.phase === 'ROUND_END' || st.phase === 'MATCH_END') {
      launchConfetti();
    }
  }

  function scheduleAutomation() {
    stopGameTimers();
    if (window.NetManager.getMode() === 'hotspot_client') return;
    const st = ui.gameState;
    if (!st) return;

    if (st.phase === 'TRICK_PAUSE') {
      const durMs = Math.max(3000, (Number(settings.messageDurationSec) || 3) * 1000);
      ui.trickTimer = setTimeout(() => {
        animateSweepToWinner(st.lastTrickWinner);
        setTimeout(() => {
          dispatchAction({ type: 'COLLECT_TRICK' });
        }, 380);
      }, durMs);
      return;
    }

    // Determine which seat currently needs to act
    let actorIdx = st.turnIdx;
    if (st.phase === 'CHOOSE_COLOR' || st.phase === 'SWAP_TARGET' || st.phase === 'CUSTOM_TARGET') {
      actorIdx = st.pendingAction?.playerIdx ?? st.turnIdx;
    } else if (st.phase === 'CHOOSE_TRUMP' && st.gameId === 'judgement') {
      actorIdx = st.trumpChooserIdx;
    } else if (st.phase === 'CHOOSE_TRUMP' && (st.gameId === 'saat_aath' || st.gameId === 'do_teen_paanch')) {
      actorIdx = st.trumpCallerIdx;
    } else if (st.phase === 'BAND_SELECT') {
      actorIdx = st.hiddenTrumpOwnerIdx;
    } else if (st.phase === 'PULL_INSPECT' || st.phase === 'PULL_RETURN') {
      actorIdx = st.activePull?.fromIdx ?? st.turnIdx;
    }

    const actor = st.players[actorIdx];
    if (actor && actor.isAI && st.phase !== 'ROUND_END' && st.phase !== 'MATCH_END') {
      const delayMs = ui.revealingDrawIds.size > 0 ? 2050 : 720;
      ui.aiTimer = setTimeout(() => {
        const engine = getEngine(st.gameId);
        const move = engine.computeAIMove(st, actorIdx, actor.aiDifficulty || 'medium');
        if (move) dispatchAction(move);
      }, delayMs);
    }
  }

  // ---------- Determine Active Viewer Seat & Privacy Curtain ----------
  function getActorSeat(st) {
    if (!st) return 0;
    if (st.phase === 'CHOOSE_COLOR' || st.phase === 'SWAP_TARGET' || st.phase === 'CUSTOM_TARGET') {
      return st.pendingAction?.playerIdx ?? st.turnIdx;
    }
    if (st.phase === 'CHOOSE_TRUMP' && st.gameId === 'judgement') return st.trumpChooserIdx;
    if (st.phase === 'CHOOSE_TRUMP' && (st.gameId === 'saat_aath' || st.gameId === 'do_teen_paanch')) return st.trumpCallerIdx;
    if (st.phase === 'BAND_SELECT') return st.hiddenTrumpOwnerIdx;
    if (st.phase === 'PULL_INSPECT' || st.phase === 'PULL_RETURN') return st.activePull?.fromIdx ?? st.turnIdx;
    return st.turnIdx;
  }

  function getViewerSeat(st) {
    if (ui.revealingDrawIds.size > 0 && ui.revealSeatIdx !== null) return ui.revealSeatIdx;
    const netMode = window.NetManager.getMode();
    if (netMode === 'hotspot_client') return st._viewerSeatIdx ?? 0;
    if (netMode === 'hotspot_host') return 0; // Host phone is always Seat 0!
    // Pass & Play: view belongs to active human actor (or first human if AI is thinking)
    const actorIdx = getActorSeat(st);
    if (!st.players[actorIdx]?.isAI) return actorIdx;
    const firstHuman = st.players.findIndex((p) => !p.isAI);
    return firstHuman >= 0 ? firstHuman : 0;
  }

  function needsPrivacyCurtain(st, viewerIdx) {
    if (ui.revealingDrawIds.size > 0 && ui.revealSeatIdx !== null) return false;
    if (window.NetManager.getMode() !== 'pass_play') return false;
    if (st.phase === 'ROUND_END' || st.phase === 'MATCH_END' || st.phase === 'TRICK_PAUSE') return false;
    const humanCount = st.players.filter((p) => !p.isAI).length;
    if (humanCount <= 1) return false;
    const actorIdx = getActorSeat(st);
    if (st.players[actorIdx]?.isAI) return false;
    const turnKey = `${st.round || st.roundIndex || 1}_${actorIdx}_${st.phase === 'BIDDING' ? 'BID' : 'ACT'}`;
    return ui.curtainDismissedForKey !== turnKey;
  }

  // ---------- Render Dispatcher ----------
  function render() {
    const root = document.getElementById('screen-root');
    const backBtn = document.getElementById('btn-back');
    const rulesBtn = document.getElementById('btn-rules');
    const scoresBtn = document.getElementById('btn-scores');
    const titleEl = document.getElementById('topbar-title');
    const subEl = document.getElementById('topbar-sub');

    // Preserve scroll positions across re-renders so tapping cards never jumps!
    const prevScroll = {
      rootTop: root.scrollTop,
      handLeft: root.querySelector('.hand-scroll')?.scrollLeft || 0,
      rummyLeft: root.querySelector('.rummy-groups-wrap')?.scrollLeft || 0,
      oppLeft: root.querySelector('.opponents-strip')?.scrollLeft || 0
    };

    if (ui.screen === 'HOME') {
      backBtn.classList.add('hidden');
      rulesBtn.classList.add('hidden');
      scoresBtn.classList.add('hidden');
      titleEl.textContent = 'Family Card Arcade';
      subEl.textContent = '6 Classic Games • Offline & Hotspot';
      renderHome(root);
    } else if (ui.screen === 'SETUP') {
      const g = GAMES.find((x) => x.id === ui.selectedGameId);
      backBtn.classList.remove('hidden');
      rulesBtn.classList.remove('hidden');
      scoresBtn.classList.add('hidden');
      titleEl.textContent = `${g.title} Setup`;
      subEl.textContent = window.NetManager.getMode() === 'hotspot_host'
        ? (ui.netStatusText || `Room ${window.NetManager.getRoomCode()}`)
        : 'Pass & Play + AI Bots';
      renderSetup(root, g);
    } else if (ui.screen === 'LOBBY_CLIENT') {
      backBtn.classList.remove('hidden');
      rulesBtn.classList.add('hidden');
      scoresBtn.classList.add('hidden');
      titleEl.textContent = 'Hotspot Lobby';
      subEl.textContent = 'Waiting for Host to start...';
      renderClientLobby(root);
    } else if (ui.screen === 'TABLE') {
      const g = GAMES.find((x) => x.id === ui.gameState?.gameId) || GAMES[0];
      backBtn.classList.remove('hidden');
      rulesBtn.classList.remove('hidden');
      scoresBtn.classList.remove('hidden');
      titleEl.textContent = g.title;
      subEl.textContent = window.NetManager.getMode() === 'pass_play'
        ? 'Pass & Play'
        : `Hotspot Live (${window.NetManager.getMode() === 'hotspot_host' ? 'Host' : 'Joined'})`;
      renderTable(root);
    }

    // Restore scroll positions synchronously
    root.scrollTop = prevScroll.rootTop;
    const hScroll = root.querySelector('.hand-scroll');
    if (hScroll) hScroll.scrollLeft = prevScroll.handLeft;
    const rScroll = root.querySelector('.rummy-groups-wrap');
    if (rScroll) rScroll.scrollLeft = prevScroll.rummyLeft;
    const oScroll = root.querySelector('.opponents-strip');
    if (oScroll) oScroll.scrollLeft = prevScroll.oppLeft;
  }

  // ---------- HOME SCREEN ----------
  function renderHome(root) {
    const isJoin = ui.playMode === 'hotspot_join';
    root.innerHTML = `
      <div class="screen-pad">
        <div class="hero-banner">
          <div>
            <h2>Choose How to Play</h2>
            <p>Play together on one phone, against smart AI, or live over the same Wi-Fi Hotspot.</p>
          </div>
          <button class="pill-btn" id="btn-profile-pill" type="button">${settings.playerAvatar} ${escapeHtml(settings.playerName)}</button>
        </div>

        <div class="mode-tabs">
          <button class="mode-tab ${ui.playMode === 'pass_play' ? 'active' : ''}" data-mode="pass_play" type="button">
            <span class="m-icon">🤝</span>
            <span>Pass &amp; Play</span>
          </button>
          <button class="mode-tab ${ui.playMode === 'hotspot_host' ? 'active' : ''}" data-mode="hotspot_host" type="button">
            <span class="m-icon">📡</span>
            <span>Host Hotspot</span>
          </button>
          <button class="mode-tab ${ui.playMode === 'hotspot_join' ? 'active' : ''}" data-mode="hotspot_join" type="button">
            <span class="m-icon">🔗</span>
            <span>Join Hotspot</span>
          </button>
        </div>

        ${isJoin ? renderJoinPanelHtml() : `
          <div class="game-grid">
            ${GAMES.map((g) => `
              <button class="game-card" data-pick-game="${g.id}" type="button">
                <div class="game-icon-row">
                  <div class="game-emblem" style="background:${g.iconBg}">${g.icon}</div>
                  <span class="game-players-pill">${g.playersLabel}</span>
                </div>
                <div>
                  <h3>${g.title}</h3>
                  <p>${g.desc}</p>
                </div>
              </button>
            `).join('')}
          </div>
        `}
      </div>
    `;

    root.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.SFX.click();
        ui.playMode = btn.getAttribute('data-mode');
        if (ui.playMode === 'hotspot_join') {
          window.NetManager.startDiscovery();
        } else {
          window.NetManager.stopDiscovery();
        }
        render();
      });
    });

    root.querySelectorAll('[data-pick-game]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.SFX.click();
        initSetupForGame(btn.getAttribute('data-pick-game'));
      });
    });

    document.getElementById('btn-profile-pill')?.addEventListener('click', () => openSettingsModal());

    if (isJoin) bindJoinEvents(root);
  }

  function renderJoinPanelHtml() {
    const rooms = ui.discoveredRooms || [];
    return `
      <div class="panel">
        <div class="panel-title">
          <span>Available Hotspot Games</span>
          <button class="mini-btn" id="btn-refresh-rooms" type="button">↻ Scan</button>
        </div>
        ${rooms.length === 0 ? `
          <p class="field-hint" style="padding:10px 0;">
            Connect to the Host phone's Wi-Fi Hotspot, then wait a moment for rooms to appear automatically below (or enter Host IP manually).
          </p>
        ` : `
          <div class="roster-list">
            ${rooms.map((r) => {
              const g = GAMES.find((x) => x.id === r.gameId);
              return `
                <div class="roster-item">
                  <div class="avatar-btn" style="display:grid;place-items:center;">${g?.icon || '🎴'}</div>
                  <div class="roster-main">
                    <div class="field-label">${escapeHtml(r.hostName)}'s ${g?.title || r.gameId}</div>
                    <div class="field-hint">Room ${r.roomCode} • ${r.ip} • ${r.playerCount} online</div>
                  </div>
                  <button class="btn-secondary" data-join-ip="${r.ip}" data-join-port="${r.port || 45455}" type="button">Join</button>
                </div>`;
            }).join('')}
          </div>
        `}
      </div>

      <div class="panel">
        <div class="panel-title"><span>Manual Connect (IP Address)</span></div>
        <div class="field-row">
          <div>
            <div class="field-label">Your Name</div>
          </div>
          <input id="join-name" class="arcade-input" style="width:170px;" value="${escapeHtml(settings.playerName)}" maxlength="18" />
        </div>
        <div class="field-row">
          <div>
            <div class="field-label">Host IP Address</div>
            <div class="field-hint">Shown on the Host's setup screen (often 192.168.43.1)</div>
          </div>
          <input id="join-ip" class="arcade-input" style="width:170px;" placeholder="192.168.43.1" value="192.168.43.1" />
        </div>
        <div style="margin-top:10px;">
          <button id="btn-manual-join" class="btn-primary" type="button">Connect to Host</button>
        </div>
      </div>
    `;
  }

  function bindJoinEvents(root) {
    root.querySelector('#btn-refresh-rooms')?.addEventListener('click', () => {
      window.SFX.click();
      window.NetManager.startDiscovery();
      showToast('Scanning hotspot...');
    });
    root.querySelectorAll('[data-join-ip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.SFX.click();
        window.NetManager.joinHost(
          btn.getAttribute('data-join-ip'),
          Number(btn.getAttribute('data-join-port')),
          settings.playerName,
          settings.playerAvatar
        );
      });
    });
    root.querySelector('#btn-manual-join')?.addEventListener('click', () => {
      window.SFX.click();
      const name = (root.querySelector('#join-name')?.value || settings.playerName).trim() || 'Player';
      const ip = (root.querySelector('#join-ip')?.value || '').trim();
      if (!ip) { showToast('Enter Host IP address'); return; }
      settings.playerName = name;
      saveSettings();
      window.NetManager.joinHost(ip, 45455, name, settings.playerAvatar);
    });
  }

  // ---------- SETUP SCREEN ----------
  function renderSetup(root, game) {
    const isHost = window.NetManager.getMode() === 'hotspot_host';
    const remoteClients = window.NetManager.getRemoteClients();
    const ips = window.NetManager.getHostIps();

    root.innerHTML = `
      <div class="screen-pad">
        ${isHost ? `
          <div class="panel" style="border-color: var(--accent);">
            <div class="panel-title">
              <span>📡 Hotspot Room Ready</span>
              <span>Code: ${window.NetManager.getRoomCode()}</span>
            </div>
            <div class="field-hint" style="font-size:13px; color:var(--text);">
              1. Turn on your phone's <strong>Wi-Fi Hotspot</strong> and have family members connect.<br/>
              2. They tap <strong>Join Hotspot</strong> (or enter IP: <strong>${ips[0] || '192.168.43.1'}</strong>).<br/>
              3. Connected phones: <strong>${remoteClients.length}</strong> ${remoteClients.length ? '(' + remoteClients.map((c) => escapeHtml(c.name)).join(', ') + ')' : ''}
            </div>
          </div>
        ` : ''}

        <!-- Game Rules & Variants -->
        <div class="panel">
          <div class="panel-title"><span>Game Variants &amp; Options</span></div>
          ${renderGameOptionsHtml(game.id)}
        </div>

        <!-- Players & Seating Sequence -->
        <div class="panel">
          <div class="panel-title">
            <span>Players &amp; Seating (${ui.setupPlayers.length}/${game.maxP})</span>
            ${ui.setupPlayers.length < game.maxP ? `<button id="btn-add-player" class="mini-btn active" type="button">+ Add Seat</button>` : ''}
          </div>
          ${game.id === 'mendicot' ? `<div class="field-hint" style="margin-bottom:8px;">Partners sit opposite: <strong>Seat 1 &amp; 3 (Team A)</strong> vs <strong>Seat 2 &amp; 4 (Team B)</strong>. Use ↑ ↓ to adjust seating!</div>` : ''}
          <div class="roster-list">
            ${ui.setupPlayers.map((p, idx) => `
              <div class="roster-item">
                <button class="avatar-btn" data-cycle-avatar="${idx}" type="button" title="Change Avatar">${p.avatar}</button>
                <div class="roster-main">
                  <div class="roster-top">
                    <span class="game-players-pill">#${idx + 1}</span>
                    ${game.id === 'mendicot' ? `<span class="team-tag t${idx % 2}">Team ${idx % 2 === 0 ? 'A' : 'B'}</span>` : ''}
                    <input class="arcade-input roster-name" data-edit-name="${idx}" value="${escapeHtml(p.name)}" maxlength="16" />
                  </div>
                  <div class="roster-controls">
                    ${p.clientId ? `<span class="game-players-pill" style="background:rgba(52,211,153,0.22);color:#6ee7b7;">📡 Connected Phone</span>` : `
                      <button class="mini-btn ${!p.isAI ? 'active' : ''}" data-set-human="${idx}" type="button">👤 Human</button>
                      <button class="mini-btn ${p.isAI ? 'active' : ''}" data-set-ai="${idx}" type="button">🤖 AI</button>
                      ${p.isAI ? `
                        <select class="arcade-select" style="padding:4px 8px;font-size:12px;" data-ai-diff="${idx}">
                          <option value="easy" ${p.aiDifficulty === 'easy' ? 'selected' : ''}>Easy</option>
                          <option value="medium" ${p.aiDifficulty === 'medium' ? 'selected' : ''}>Medium</option>
                          <option value="hard" ${p.aiDifficulty === 'hard' ? 'selected' : ''}>Hard</option>
                        </select>
                      ` : ''}
                    `}
                    ${idx > 0 ? `<button class="mini-btn" data-move-up="${idx}" type="button">↑</button>` : ''}
                    ${idx < ui.setupPlayers.length - 1 ? `<button class="mini-btn" data-move-dn="${idx}" type="button">↓</button>` : ''}
                    ${ui.setupPlayers.length > game.minP && idx > 0 && !p.clientId ? `<button class="mini-btn" data-del-seat="${idx}" type="button">✕</button>` : ''}
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Starting Dealer -->
        <div class="panel">
          <div class="panel-title"><span>Starting Dealer</span></div>
          <div class="field-row">
            <div class="field-label">Dealer Selection</div>
            <select id="sel-dealer-mode" class="arcade-select">
              <option value="first" ${ui.dealerMode === 'first' ? 'selected' : ''}>Seat #1</option>
              <option value="random" ${ui.dealerMode === 'random' ? 'selected' : ''}>Random</option>
              <option value="high_card" ${ui.dealerMode === 'high_card' ? 'selected' : ''}>Draw High Card</option>
              <option value="specific" ${ui.dealerMode === 'specific' ? 'selected' : ''}>Choose Player</option>
            </select>
          </div>
          ${ui.dealerMode === 'specific' ? `
            <div class="field-row">
              <div class="field-label">Starting Dealer</div>
              <select id="sel-dealer-idx" class="arcade-select">
                ${ui.setupPlayers.map((p, i) => `<option value="${i}" ${ui.dealerSpecificIdx === i ? 'selected' : ''}>#${i + 1} ${escapeHtml(p.name)}</option>`).join('')}
              </select>
            </div>
          ` : ''}
        </div>

        <button id="btn-start-game" class="btn-primary" type="button">▶ Start ${game.title}</button>
      </div>
    `;

    bindSetupEvents(root, game);
  }

  function switchRow(key, label, hint, checked) {
    return `
      <div class="field-row">
        <div>
          <div class="field-label">${label}</div>
          ${hint ? `<div class="field-hint">${hint}</div>` : ''}
        </div>
        <label class="toggle-switch">
          <input type="checkbox" data-opt-bool="${key}" ${checked ? 'checked' : ''} />
          <span class="toggle-slider"></span>
        </label>
      </div>`;
  }

  function selectRow(key, label, hint, value, choices) {
    return `
      <div class="field-row">
        <div>
          <div class="field-label">${label}</div>
          ${hint ? `<div class="field-hint">${hint}</div>` : ''}
        </div>
        <select class="arcade-select" data-opt-sel="${key}">
          ${choices.map(([v, txt]) => `<option value="${v}" ${String(value) === String(v) ? 'selected' : ''}>${txt}</option>`).join('')}
        </select>
      </div>`;
  }

  function renderGameOptionsHtml(gameId) {
    const o = ui.setupOptions;
    if (gameId === 'uno') {
      return [
        selectRow('edition', 'Deck Edition', 'Modern includes Swap Hands & 3 Custom cards', o.edition, [['modern', 'Modern (112 Cards)'], ['classic', 'Classic (108 Cards)']]),
        selectRow('targetScore', 'Target Score', 'Points needed to win the match', o.targetScore, [[0, 'Single Round'], [200, '200 Points'], [300, '300 Points'], [500, '500 Points (Official)']]),
        selectRow('scoringMode', 'Scoring Style', 'How points are tallied each round', o.scoringMode, [['winner_gains', 'Winner Gains Points'], ['lowest_wins', 'Lowest Leftover Wins']]),
        selectRow('customRuleEffect', 'Wild Custom Card Rule', 'Preset action when Wild Customizable is played', o.customRuleEffect, [['ALL_DRAW_1', 'Everyone Draws 1'], ['TARGET_DRAW_2', 'Chosen Player Draws 2'], ['SKIP_ALL', 'Skip Everyone (Play Again)']]),
        switchRow('stacking', 'Stacking (+2 on +2, +4 on +4)', 'Pass cumulative draw penalties forward', o.stacking),
        switchRow('jumpIn', 'Jump-In Rule', 'Play exact duplicate card out of turn', o.jumpIn),
        switchRow('sevenZero', '7-0 Rule', '7 swaps hands with chosen player; 0 rotates all hands', o.sevenZero),
        switchRow('drawUntilPlayable', 'Draw Until Playable', 'Keep drawing until you pick a playable card', o.drawUntilPlayable)
      ].join('');
    }
    if (gameId === 'judgement') {
      const absMax = Math.floor(52 / Math.max(3, ui.setupPlayers.length));
      const maxChoices = [];
      for (let m = 3; m <= absMax; m++) maxChoices.push([m, `${m} Cards`]);
      return [
        selectRow('format', 'Round Format', 'Card count progression', o.format, [['up_and_down', 'Up & Down (1 → Max → 1)'], ['countdown', 'Count-Down (Max → 1)']]),
        selectRow('maxCards', 'Peak Cards per Round', `Up to ${absMax} cards for ${ui.setupPlayers.length} players`, Math.min(absMax, o.maxCards), maxChoices),
        selectRow('trumpMode', 'Hukum Mode', 'How Hukum suit is chosen each round', o.trumpMode, [['kachuful', 'Kachuful Sequence (♠ ♦ ♣ ♥)'], ['highest_bidder', 'Highest Predictor Chooses']]),
        switchRow('dealerRestriction', 'Dealer Prediction Restriction', 'Sum of predictions cannot equal total Haath in round', o.dealerRestriction)
      ].join('');
    }
    if (gameId === 'mendicot') {
      return [
        selectRow('trumpMode', 'Hukum Selection', 'Band Hukum (hidden) vs Cut Hukum (first void)', o.trumpMode, [['band', 'Band Hukum (Closed Hukum)'], ['cut', 'Cut Hukum (Open Hukum)']]),
        selectRow('direction', 'Play Direction', 'Traditional is counter-clockwise', o.direction, [[-1, 'Counter-Clockwise'], [1, 'Clockwise']]),
        selectRow('totalRounds', 'Match Length', 'Number of deals', o.totalRounds, [[1, 'Single Deal'], [3, 'Best of 3 Deals'], [5, 'Best of 5 Deals']])
      ].join('');
    }
    if (gameId === 'rummy') {
      return [
        switchRow('openJokerPickup', 'Allow Open-Deck Joker Pickup', 'House rule: allow picking discarded Wild/Printed Joker', o.openJokerPickup),
        switchRow('autoAssist', 'Auto-Group & Sort Helper', 'Show Auto-Group button in hand tray', o.autoAssist)
      ].join('');
    }
    // 7-8 and 2-3-5
    const roundOpts = gameId === 'saat_aath'
      ? [[2, '2 Rounds'], [4, '4 Rounds'], [6, '6 Rounds'], [8, '8 Rounds']]
      : [[3, '3 Rounds'], [6, '6 Rounds'], [9, '9 Rounds']];
    return [
      switchRow('highTrump7', '7-8 High-Hukum Variant', '7♥ is #1 permanent Hukum, 7♠ is #2 permanent Hukum', o.highTrump7),
      switchRow('pattiKheench', 'Patti Kheench (Card Pulling)', 'Surplus winners pull cards from deficit players between rounds', o.pattiKheench),
      selectRow('totalRounds', 'Match Rounds', 'Targets rotate each round', o.totalRounds, roundOpts)
    ].join('');
  }

  function bindSetupEvents(root, game) {
    root.querySelectorAll('[data-opt-bool]').forEach((el) => {
      el.addEventListener('change', () => {
        window.SFX.click();
        ui.setupOptions[el.getAttribute('data-opt-bool')] = el.checked;
      });
    });
    root.querySelectorAll('[data-opt-sel]').forEach((el) => {
      el.addEventListener('change', () => {
        window.SFX.click();
        const k = el.getAttribute('data-opt-sel');
        const v = el.value;
        ui.setupOptions[k] = /^-?\d+$/.test(v) ? Number(v) : v;
      });
    });

    root.querySelector('#btn-add-player')?.addEventListener('click', () => {
      window.SFX.click();
      const idx = ui.setupPlayers.length;
      ui.setupPlayers.push({
        name: `Bot ${idx}`,
        avatar: AVATARS[idx % AVATARS.length],
        isAI: true,
        aiDifficulty: 'medium',
        clientId: null
      });
      broadcastHostLobby();
      render();
    });

    root.querySelectorAll('[data-cycle-avatar]').forEach((el) => {
      el.addEventListener('click', () => {
        window.SFX.click();
        const idx = Number(el.getAttribute('data-cycle-avatar'));
        const cur = AVATARS.indexOf(ui.setupPlayers[idx].avatar);
        ui.setupPlayers[idx].avatar = AVATARS[(cur + 1) % AVATARS.length];
        broadcastHostLobby();
        render();
      });
    });

    root.querySelectorAll('[data-edit-name]').forEach((el) => {
      el.addEventListener('input', () => {
        const idx = Number(el.getAttribute('data-edit-name'));
        ui.setupPlayers[idx].name = el.value;
        broadcastHostLobby();
      });
    });

    root.querySelectorAll('[data-set-human]').forEach((el) => {
      el.addEventListener('click', () => {
        window.SFX.click();
        const idx = Number(el.getAttribute('data-set-human'));
        ui.setupPlayers[idx].isAI = false;
        if (ui.setupPlayers[idx].name.startsWith('Bot ')) ui.setupPlayers[idx].name = `Player ${idx + 1}`;
        broadcastHostLobby();
        render();
      });
    });

    root.querySelectorAll('[data-set-ai]').forEach((el) => {
      el.addEventListener('click', () => {
        window.SFX.click();
        const idx = Number(el.getAttribute('data-set-ai'));
        ui.setupPlayers[idx].isAI = true;
        if (ui.setupPlayers[idx].name.startsWith('Player ')) ui.setupPlayers[idx].name = `Bot ${idx}`;
        broadcastHostLobby();
        render();
      });
    });

    root.querySelectorAll('[data-ai-diff]').forEach((el) => {
      el.addEventListener('change', () => {
        window.SFX.click();
        const idx = Number(el.getAttribute('data-ai-diff'));
        ui.setupPlayers[idx].aiDifficulty = el.value;
      });
    });

    root.querySelectorAll('[data-move-up]').forEach((el) => {
      el.addEventListener('click', () => {
        window.SFX.click();
        const i = Number(el.getAttribute('data-move-up'));
        [ui.setupPlayers[i - 1], ui.setupPlayers[i]] = [ui.setupPlayers[i], ui.setupPlayers[i - 1]];
        broadcastHostLobby();
        render();
      });
    });

    root.querySelectorAll('[data-move-dn]').forEach((el) => {
      el.addEventListener('click', () => {
        window.SFX.click();
        const i = Number(el.getAttribute('data-move-dn'));
        [ui.setupPlayers[i + 1], ui.setupPlayers[i]] = [ui.setupPlayers[i], ui.setupPlayers[i + 1]];
        broadcastHostLobby();
        render();
      });
    });

    root.querySelectorAll('[data-del-seat]').forEach((el) => {
      el.addEventListener('click', () => {
        window.SFX.click();
        const i = Number(el.getAttribute('data-del-seat'));
        ui.setupPlayers.splice(i, 1);
        broadcastHostLobby();
        render();
      });
    });

    root.querySelector('#sel-dealer-mode')?.addEventListener('change', (e) => {
      window.SFX.click();
      ui.dealerMode = e.target.value;
      render();
    });
    root.querySelector('#sel-dealer-idx')?.addEventListener('change', (e) => {
      window.SFX.click();
      ui.dealerSpecificIdx = Number(e.target.value);
    });

    root.querySelector('#btn-start-game')?.addEventListener('click', () => {
      window.SFX.click();
      // Trim names cleanly
      ui.setupPlayers.forEach((p, idx) => { p.name = (p.name || `Player ${idx + 1}`).trim(); });
      startMatch();
    });
  }

  function renderClientLobby(root) {
    const lob = ui.clientLobby;
    const g = GAMES.find((x) => x.id === lob?.gameId);
    root.innerHTML = `
      <div class="screen-pad">
        <div class="panel" style="text-align:center;">
          <div style="font-size:44px;margin-bottom:6px;">${g?.icon || '🎴'}</div>
          <h2 style="margin:0 0 4px;">${g ? g.title : 'Connected to Room'}</h2>
          <p class="field-hint">Room ${lob?.roomCode || '----'} • Waiting for Host to deal the cards...</p>
        </div>
        ${lob?.players ? `
          <div class="panel">
            <div class="panel-title"><span>Seating Order</span></div>
            <div class="roster-list">
              ${lob.players.map((p) => `
                <div class="roster-item">
                  <div class="avatar-btn" style="display:grid;place-items:center;">${p.avatar}</div>
                  <div class="roster-main">
                    <div class="field-label">#${p.seatIdx + 1} ${escapeHtml(p.name)}</div>
                    <div class="field-hint">${p.isAI ? `🤖 AI (${p.aiDifficulty})` : (p.isRemote ? '📡 Connected Player' : '👑 Host')}</div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  // ---------- LIVE TABLE RENDERING ----------
  function renderTable(root) {
    const st = ui.gameState;
    if (!st) return;
    const viewerIdx = getViewerSeat(st);
    const actorIdx = getActorSeat(st);
    const showCurtain = needsPrivacyCurtain(st, viewerIdx);
    const isMyTurn = actorIdx === viewerIdx && !st.players[actorIdx]?.isAI && st.phase !== 'ROUND_END' && st.phase !== 'MATCH_END' && st.phase !== 'TRICK_PAUSE';

    const others = st.players.map((p, idx) => ({ p, idx })).filter((x) => x.idx !== viewerIdx);

    root.innerHTML = `
      <div class="table-wrap">
        <!-- Opponents Strip -->
        <div class="opponents-strip">
          ${others.map(({ p, idx }) => renderSeatChipHtml(st, p, idx, actorIdx)).join('')}
        </div>

        <!-- Center Arena -->
        <div class="table-arena">
          ${ui.bannerMsg && st.phase !== 'TRICK_PAUSE' ? `<div id="arena-event-banner" class="event-banner-overlay">${escapeHtml(ui.bannerMsg)}</div>` : ''}
          ${renderArenaHtml(st, viewerIdx, isMyTurn)}
        </div>

        <!-- Player Hand Zone -->
        <div class="hand-zone" data-seat-idx="${viewerIdx}">
          ${renderHandZoneHtml(st, viewerIdx, isMyTurn)}
        </div>

        <!-- Pass & Play Privacy Curtain -->
        ${showCurtain ? renderPrivacyCurtainHtml(st, actorIdx) : ''}
      </div>
    `;

    bindTableEvents(root, st, viewerIdx, actorIdx, isMyTurn);
    runTableAnimations(st, viewerIdx);
    maybeShowPhaseModal(st, viewerIdx, isMyTurn);
  }

  function renderSeatChipHtml(st, p, idx, actorIdx) {
    const isTurn = idx === actorIdx && st.phase !== 'ROUND_END' && st.phase !== 'MATCH_END';
    const isDealer = idx === st.dealerIdx;
    const count = st.handCounts ? st.handCounts[idx] : (st.hands[idx]?.length || 0);
    let extra = '';
    if (st.gameId === 'uno') {
      extra = `<span>${count} card${count === 1 ? '' : 's'}</span><span>${p.score} pts</span>`;
      if (count === 1) extra += `<span class="uno-warn-badge">${p.unoCalled ? 'UNO!' : 'CATCH!'}</span>`;
    } else if (st.gameId === 'judgement') {
      extra = `<span>Pred: ${p.bid ?? '–'} • Haath: ${p.tricksWon}</span><span>${p.score} pts</span>`;
    } else if (st.gameId === 'mendicot') {
      extra = `<span class="team-tag t${p.teamIdx}">Team ${p.teamIdx === 0 ? 'A' : 'B'}</span><span>${count} cards</span>`;
    } else if (st.gameId === 'rummy') {
      extra = `<span>${count} cards</span><span>Wins: ${p.score}</span>`;
    } else {
      extra = `<span>Target ${p.target} • Haath ${p.tricksWon}</span><span>${p.score >= 0 ? '+' : ''}${p.score}</span>`;
    }

    return `
      <div class="seat-chip ${isTurn ? 'active-turn' : ''}" data-seat-idx="${idx}">
        <div class="seat-chip-top">
          <span>${p.avatar} ${escapeHtml(p.name)} ${p.isAI ? '🤖' : ''}</span>
          ${isDealer ? `<span class="game-players-pill" style="padding:1px 5px;font-size:10px;">D</span>` : ''}
        </div>
        <div class="seat-chip-meta">${extra}</div>
      </div>
    `;
  }

  function renderArenaHtml(st, viewerIdx, isMyTurn) {
    // 1. UNO Arena
    if (st.gameId === 'uno') {
      const recentDiscards = st.discardPile.slice(-3);
      const activeHex = window.CardRenderer.UNO_COLORS[st.activeColor]?.hex || '#fff';
      const activeName = window.CardRenderer.UNO_COLORS[st.activeColor]?.label || '';
      const dirSym = st.direction === 1 ? '↻ Clockwise' : '↺ Counter-CW';
      const catchableIdx = st.players.findIndex((pl, i) => i !== viewerIdx && pl.vulnerableUno && (st.handCounts ? st.handCounts[i] : st.hands[i].length) === 1);
      const myCount = st.hands[viewerIdx]?.length || 0;
      const showUnoBtn = !st.players[viewerIdx]?.unoCalled && myCount <= 2 && myCount >= 1;
      const myHand = st.hands[viewerIdx] || [];
      const hasAnyPlayable = myHand.some((c) => window.UnoEngine.isPlayable(st, viewerIdx, c));
      const mustDrawWarning = isMyTurn && st.phase === 'PLAY' && !st.hasDrawnThisTurn && !hasAnyPlayable;

      return `
        <div class="arena-hud">
          <span class="hud-badge">Round ${st.round} • ${dirSym}</span>
          <span class="hud-badge"><span class="color-dot" style="background:${activeHex}"></span> ${activeName}</span>
          ${st.stackCount > 0 ? `<span class="hud-badge" style="border-color:#ef4444;color:#fecaca;">Stack: +${st.stackCount}</span>` : ''}
        </div>
        ${mustDrawWarning ? `
          <div class="draw-warning-pill">
            ${st.stackCount > 0 ? `⚠️ Draw +${st.stackCount} penalty! Tap Draw Pile` : '⚠️ No playable card — Tap Draw Pile to draw 1 card'}
          </div>
        ` : ''}
        <div class="arena-center">
          <div class="trick-slot" id="uno-draw-pile-wrap">
            <button id="btn-uno-draw" class="playing-card deck-pile ${isMyTurn && st.phase === 'PLAY' && !st.hasDrawnThisTurn ? 'playable' : ''}" type="button">
              ${window.CardRenderer.renderUnoBackSvg()}
            </button>
            <span class="trick-player-lbl">${st.stackCount > 0 ? `Take +${st.stackCount}` : `Draw (${st.drawPile.length})`}</span>
          </div>
          <div class="trick-slot">
            <div class="trick-stack" style="min-height:132px;padding:6px 10px;">
              ${recentDiscards.map((dc, di) => `
                <div class="trick-stack-item" ${di === recentDiscards.length - 1 ? 'id="uno-discard-top"' : ''} style="z-index:${di + 1};" data-stack-hold="1" data-play-card-id="${dc.id}">
                  <div class="playing-card lg">${window.CardRenderer.renderUnoCardSvg(dc)}</div>
                </div>
              `).join('')}
            </div>
            <span class="trick-player-lbl">Discard (Hold to peek)</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${showUnoBtn ? `<button id="btn-call-uno" class="btn-uno-shout" type="button">UNO!</button>` : ''}
            ${catchableIdx >= 0 ? `<button id="btn-catch-uno" data-target="${catchableIdx}" class="btn-danger" type="button">Catch ${escapeHtml(st.players[catchableIdx].name)}!</button>` : ''}
            ${isMyTurn && st.hasDrawnThisTurn ? `<button id="btn-uno-pass" class="btn-secondary" type="button">Pass Turn</button>` : ''}
          </div>
        </div>
        <div class="arena-log">${escapeHtml(st.lastLog || '')}</div>
      `;
    }

    // 2. Rummy Arena
    if (st.gameId === 'rummy') {
      const openTop = st.openDeck[st.openDeck.length - 1];
      const canDraw = isMyTurn && st.phase === 'DRAW';
      const canDeclare = isMyTurn && st.phase === 'DISCARD' && ui.selectedCardId;
      return `
        <div class="arena-hud">
          <span class="hud-badge">Round ${st.round}</span>
          <span class="hud-badge">🃏 Wild Rank: <strong>${st.wildRank}</strong></span>
          <span class="hud-badge">Closed: ${st.closedDeck.length}</span>
        </div>
        ${canDraw ? `<div class="draw-warning-pill">👆 Tap Closed Deck or Open Deck to Draw 1 card</div>` : ''}
        <div class="arena-center">
          <div class="trick-slot" id="rummy-closed-wrap" style="position:relative;">
            <div style="display:flex;align-items:center;gap:4px;">
              <div class="playing-card sm" style="transform:rotate(-8deg);opacity:0.9;" title="Wild Joker Indicator">
                ${window.CardRenderer.renderStandardCardSvg(st.wildIndicator, { isWild: true })}
              </div>
              <button id="btn-rummy-closed" class="playing-card deck-pile ${canDraw ? 'playable' : ''}" type="button">
                ${window.CardRenderer.renderStandardBackSvg()}
              </button>
            </div>
            <span class="trick-player-lbl">Closed + Wild (${st.wildRank})</span>
          </div>
          <div class="trick-slot" id="rummy-open-top">
            <button id="btn-rummy-open" class="playing-card lg ${canDraw ? 'playable' : ''}" type="button">
              ${openTop ? window.CardRenderer.renderStandardCardSvg(openTop, { isWild: window.RummyEngine.isWildCard(openTop, st.wildRank) }) : window.CardRenderer.renderStandardBackSvg()}
            </button>
            <span class="trick-player-lbl">Open Deck</span>
          </div>
          ${isMyTurn && st.phase === 'DISCARD' ? `
            <div class="trick-slot">
              <button id="btn-rummy-declare" class="btn-primary" style="min-height:46px;padding:0 14px;width:auto;" type="button" ${canDeclare ? '' : 'disabled'}>
                🏁 Finish &amp; Declare
              </button>
              <span class="trick-player-lbl">${canDeclare ? 'Use selected card' : 'Select 14th card'}</span>
            </div>
          ` : ''}
        </div>
        <div class="arena-log">${escapeHtml(st.lastLog || '')}</div>
      `;
    }

    // 3. Haath-Taking Arenas (Judgement, Mendikot, 7-8, 2-3-5)
    const trumpBadge = st.trumpSuit
      ? `<span class="hud-badge">Hukum: <strong>${SUIT_SYMBOLS[st.trumpSuit]} ${SUIT_NAMES[st.trumpSuit]}</strong></span>`
      : `<span class="hud-badge">${st.gameId === 'mendicot' && st.options.trumpMode === 'band' ? '🂠 Band Hukum Hidden' : 'No Hukum Yet'}</span>`;

    let extraHud = '';
    if (st.gameId === 'judgement') {
      extraHud = `<span class="hud-badge">Round ${st.roundIndex + 1}/${st.roundSchedule.length} (${st.cardsInRound} cards)</span>`;
    } else if (st.gameId === 'mendicot') {
      extraHud = `
        <span class="hud-badge">Team A: ${st.teamTens[0].length}×10 (${st.teamTricks[0]} Haath)</span>
        <span class="hud-badge">Team B: ${st.teamTens[1].length}×10 (${st.teamTricks[1]} Haath)</span>`;
    } else {
      extraHud = `<span class="hud-badge">Round ${st.round}/${st.options.totalRounds}${st.options.highTrump7 ? ' • 7♥/7♠ High' : ''}</span>`;
    }

    // For 7-8, also show opponent's 5 table cards cleanly
    let oppTableHtml = '';
    if (st.gameId === 'saat_aath') {
      const oppIdx = viewerIdx === 0 ? 1 : 0;
      oppTableHtml = `
        <div class="table-cards-row">
          ${st.tableUp[oppIdx].map((c, slot) => {
            if (!c && !st.tableDown[oppIdx][slot]) return `<div class="playing-card sm" style="opacity:0.15;border:1px dashed var(--border);"></div>`;
            return `<div class="playing-card sm">${c ? window.CardRenderer.renderStandardCardSvg(c) : window.CardRenderer.renderStandardBackSvg()}</div>`;
          }).join('')}
        </div>`;
    }

    const canRevealBand = st.gameId === 'mendicot' && window.MendicotEngine.canRevealBandHukum(st, viewerIdx);
    let winBannerHtml = '';
    if (st.phase === 'TRICK_PAUSE' && st.lastTrickWinner != null) {
      const winP = st.players[st.lastTrickWinner];
      const teamTxt = st.gameId === 'mendicot' ? ` (Team ${winP.teamIdx === 0 ? 'A' : 'B'})` : '';
      winBannerHtml = `<div class="haath-win-banner">🏆 ${winP.avatar} ${escapeHtml(winP.name)}${teamTxt} won the Haath!</div>`;
    }

    return `
      <div class="arena-hud">
        ${extraHud}
        ${trumpBadge}
      </div>
      ${oppTableHtml}
      <div class="arena-center">
        <div class="trick-stack" id="trick-stack-area">
          ${st.trick.length === 0 ? `<div class="field-hint" style="padding:18px 0;">Waiting for lead card...</div>` : st.trick.map((tc, i) => `
            <div class="trick-stack-item" style="z-index:${i + 1};" data-stack-hold="1" data-play-card-id="${tc.card.id}">
              <div class="playing-card">${window.CardRenderer.renderStandardCardSvg(tc.card)}</div>
              <span class="trick-player-lbl">${escapeHtml(st.players[tc.playerIdx].name)}</span>
            </div>
          `).join('')}
        </div>
        ${canRevealBand ? `<button id="btn-reveal-band" class="btn-primary" style="width:auto;padding:0 18px;min-height:42px;" type="button">👁 Reveal Band Hukum</button>` : ''}
      </div>
      ${winBannerHtml}
      <div class="arena-log">${escapeHtml(st.lastLog || '')}${st.trick.length > 1 ? ' • Hold any card to peek' : ''}</div>
    `;
  }

  function renderHandZoneHtml(st, viewerIdx, isMyTurn) {
    const me = st.players[viewerIdx];
    const hand = (st.hands[viewerIdx] || []).filter((c) => !ui.revealingDrawIds.has(c.id));

    // Indian Rummy Grouped Hand
    if (st.gameId === 'rummy') {
      const byId = Object.fromEntries(hand.map((c) => [c.id, c]));
      const groups = (st.playerGroups[viewerIdx] || [hand.map((c) => c.id)])
        .map((g) => g.map((id) => byId[id]).filter(Boolean))
        .filter((g) => g.length > 0);
      const canDiscard = isMyTurn && st.phase === 'DISCARD';

      return `
        <div class="hand-header">
          <div class="hand-title">${me.avatar} ${escapeHtml(me.name)}'s Melds (${hand.length})</div>
          <div class="hand-actions">
            ${st.options.autoAssist ? `<button id="btn-rummy-autogrp" class="mini-btn" type="button">✨ Auto-Group</button>` : ''}
            <button id="btn-rummy-newgrp" class="mini-btn" type="button" ${ui.selectedCardId ? '' : 'disabled'}>+ New Group</button>
            ${canDiscard && ui.selectedCardId ? `<button id="btn-rummy-discard" class="mini-btn active" type="button">Discard Selected</button>` : ''}
          </div>
        </div>
        <div class="rummy-groups-wrap">
          ${groups.map((grp, gIdx) => {
            const cls = window.RummyEngine.classifyGroup(grp, st.wildRank);
            return `
              <div class="rummy-group">
                <div class="rummy-group-cards">
                  ${grp.map((c) => `
                    <button class="playing-card ${ui.selectedCardId === c.id ? 'selected' : ''}" data-card-id="${c.id}" type="button">
                      ${window.CardRenderer.renderStandardCardSvg(c, { isWild: window.RummyEngine.isWildCard(c, st.wildRank) })}
                    </button>
                  `).join('')}
                </div>
                <div style="display:flex;align-items:center;gap:4px;">
                  <span class="meld-badge ${cls.valid ? 'ok' : 'bad'}">${cls.label}</span>
                  ${ui.selectedCardId ? `<button class="mini-btn" data-move-to-grp="${gIdx}" type="button">+ Here</button>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    // Standard Hand + (for 7-8) Player's 5 Table Cards
    let legalIds = new Set();
    if (st.gameId === 'uno') {
      hand.forEach((c) => {
        if ((isMyTurn && st.phase === 'PLAY' && window.UnoEngine.isPlayable(st, viewerIdx, c)) ||
            window.UnoEngine.canJumpIn(st, viewerIdx, c)) {
          legalIds.add(c.id);
        }
      });
    } else if (st.gameId === 'mendicot' && st.phase === 'BAND_SELECT' && isMyTurn) {
      hand.forEach((c) => legalIds.add(c.id));
    } else if (st.gameId === 'saat_aath' || st.gameId === 'do_teen_paanch') {
      if (isMyTurn && st.phase === 'PLAY') {
        window.SaatDoEngine.getPlayableItems(st, viewerIdx).forEach((it) => legalIds.add(it.card.id));
      } else if (isMyTurn && st.phase === 'PULL_RETURN') {
        hand.forEach((c) => legalIds.add(c.id));
      }
    } else if (isMyTurn && st.phase === 'PLAY') {
      window.GameCommon.legalTrickCards(hand, st.ledSuit).forEach((c) => legalIds.add(c.id));
    }

    const myTableRowHtml = st.gameId === 'saat_aath' ? `
      <div class="table-cards-row">
        ${st.tableUp[viewerIdx].map((c, slot) => {
          if (!c && !st.tableDown[viewerIdx][slot]) return `<div class="playing-card sm" style="opacity:0.15;border:1px dashed var(--border);"></div>`;
          const canPlay = c && legalIds.has(c.id);
          const isSel = c && ui.selectedCardId === c.id;
          return `
            <button class="playing-card sm ${canPlay ? 'playable' : (isMyTurn && st.phase === 'PLAY' ? 'dimmed' : '')} ${isSel ? 'selected' : ''}"
              ${c ? `data-card-id="${c.id}"` : 'disabled'} type="button">
              ${c ? window.CardRenderer.renderStandardCardSvg(c) : window.CardRenderer.renderStandardBackSvg()}
            </button>`;
        }).join('')}
      </div>` : '';

    const selectedCard = [...hand, ...(st.tableUp?.[viewerIdx] || [])].find((c) => c && c.id === ui.selectedCardId);
    const confirmLabel = st.phase === 'BAND_SELECT'
      ? 'Hide as Band Hukum'
      : st.phase === 'PULL_RETURN'
        ? `Return ${cardShortName(selectedCard)}`
        : `Play ${cardShortName(selectedCard)}`;

    const showPredictBtn = st.gameId === 'judgement' && st.phase === 'BIDDING' && isMyTurn;
    const canConfirmPlay = selectedCard && legalIds.has(selectedCard.id);

    let footerHtml = `<span class="hand-hint-text">${isMyTurn ? 'Tap a highlighted card to select, tap again to play' : `Waiting for ${escapeHtml(st.players[getActorSeat(st)]?.name || '...')}...`}</span>`;
    if (showPredictBtn) {
      footerHtml = `<button id="btn-open-predict" class="btn-primary" style="width:auto;min-height:42px;padding:0 24px;" type="button">🎯 Predict Haath</button>`;
    } else if (canConfirmPlay) {
      footerHtml = `<button id="btn-confirm-play" class="btn-primary" style="width:auto;min-height:42px;padding:0 24px;" type="button">${confirmLabel}</button>`;
    }

    return `
      <div class="hand-header">
        <div class="hand-title">
          ${me.avatar} ${escapeHtml(me.name)}
          ${st.gameId === 'judgement' ? `<span class="game-players-pill">Pred ${me.bid ?? '–'} • Haath ${me.tricksWon}</span>` : ''}
          ${(st.gameId === 'saat_aath' || st.gameId === 'do_teen_paanch') ? `<span class="game-players-pill">Target ${me.target} • Haath ${me.tricksWon}</span>` : ''}
          ${st.gameId === 'mendicot' ? `<span class="team-tag t${me.teamIdx}">Team ${me.teamIdx === 0 ? 'A' : 'B'}</span>` : ''}
        </div>
        <div class="hand-actions">
          ${isMyTurn ? `<span class="game-players-pill" style="background:var(--accent);color:var(--accent-ink);">YOUR TURN</span>` : `<span class="field-hint">Waiting...</span>`}
        </div>
      </div>
      ${myTableRowHtml}
      <div class="hand-scroll">
        ${hand.map((c) => {
          const ok = legalIds.has(c.id);
          const isSel = ui.selectedCardId === c.id;
          const dim = (isMyTurn && (st.phase === 'PLAY' || st.phase === 'BAND_SELECT' || st.phase === 'PULL_RETURN')) && !ok;
          const svg = st.gameId === 'uno' ? window.CardRenderer.renderUnoCardSvg(c) : window.CardRenderer.renderStandardCardSvg(c);
          return `
            <button class="playing-card ${ok ? 'playable' : ''} ${dim ? 'dimmed' : ''} ${isSel ? 'selected' : ''}" data-card-id="${c.id}" type="button">
              ${svg}
            </button>`;
        }).join('')}
      </div>
      <div class="play-confirm-bar">${footerHtml}</div>
    `;
  }

  function renderPrivacyCurtainHtml(st, actorIdx) {
    const actor = st.players[actorIdx];
    const phaseNote = st.phase === 'BIDDING' ? 'Predict your Haath count'
      : st.phase === 'CHOOSE_TRUMP' ? 'Choose the Hukum suit'
      : st.phase === 'BAND_SELECT' ? 'Select your hidden Band Hukum card'
      : st.phase === 'CHALLENGE_WD4' ? 'Respond to Wild +4'
      : 'Your turn to play';
    return `
      <div class="privacy-curtain">
        <div class="curtain-avatar">${actor.avatar}</div>
        <h2 style="margin:0;font-size:22px;">Pass device to ${escapeHtml(actor.name)}</h2>
        <p class="field-hint" style="font-size:14px;margin:0;">${phaseNote} — make sure others aren't peeking!</p>
        <button id="btn-reveal-curtain" class="btn-primary" style="max-width:260px;margin-top:8px;" type="button">👁 Tap to Reveal My Hand</button>
      </div>
    `;
  }

  function bindTableEvents(root, st, viewerIdx, actorIdx, isMyTurn) {
    root.querySelector('#btn-reveal-curtain')?.addEventListener('click', () => {
      window.SFX.cardFlip();
      const turnKey = `${st.round || st.roundIndex || 1}_${actorIdx}_${st.phase === 'BIDDING' ? 'BID' : 'ACT'}`;
      ui.curtainDismissedForKey = turnKey;
      render();
    });

    root.querySelector('#btn-open-predict')?.addEventListener('click', () => {
      window.SFX.click();
      openJudgementBidModal(st, viewerIdx);
    });

    // Press-and-hold on stacked cards to peek underneath
    root.querySelectorAll('[data-stack-hold]').forEach((item) => {
      const release = () => item.classList.remove('holding');
      item.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        window.SFX.cardSelect();
        item.classList.add('holding');
      });
      item.addEventListener('pointerup', release);
      item.addEventListener('pointerleave', release);
      item.addEventListener('pointercancel', release);
    });

    // Card tap: 1st tap selects, 2nd tap plays immediately!
    root.querySelectorAll('[data-card-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cid = btn.getAttribute('data-card-id');
        if (st.gameId === 'rummy') {
          window.SFX.cardSelect();
          ui.selectedCardId = ui.selectedCardId === cid ? null : cid;
          render();
          return;
        }
        if (ui.selectedCardId === cid && !btn.classList.contains('dimmed')) {
          triggerCardAction(st, viewerIdx, cid);
          return;
        }
        if (!btn.classList.contains('dimmed')) {
          window.SFX.cardSelect();
          ui.selectedCardId = cid;
          render();
        }
      });
    });

    root.querySelector('#btn-confirm-play')?.addEventListener('click', () => {
      if (ui.selectedCardId) triggerCardAction(st, viewerIdx, ui.selectedCardId);
    });

    // UNO Controls
    root.querySelector('#btn-uno-draw')?.addEventListener('click', () => {
      if (isMyTurn && st.phase === 'PLAY' && !st.hasDrawnThisTurn) {
        dispatchAction({ type: 'DRAW_CARD', playerIdx: viewerIdx });
      }
    });
    root.querySelector('#btn-uno-pass')?.addEventListener('click', () => {
      dispatchAction({ type: 'PASS_AFTER_DRAW', playerIdx: viewerIdx });
    });
    root.querySelector('#btn-call-uno')?.addEventListener('click', () => {
      dispatchAction({ type: 'CALL_UNO', playerIdx: viewerIdx });
    });
    root.querySelector('#btn-catch-uno')?.addEventListener('click', (e) => {
      const t = Number(e.currentTarget.getAttribute('data-target'));
      dispatchAction({ type: 'CATCH_UNO', playerIdx: viewerIdx, targetIdx: t });
    });

    // Mendikot Reveal
    root.querySelector('#btn-reveal-band')?.addEventListener('click', () => {
      dispatchAction({ type: 'REVEAL_BAND_TRUMP', playerIdx: viewerIdx });
    });

    // Rummy Controls
    root.querySelector('#btn-rummy-closed')?.addEventListener('click', () => {
      if (isMyTurn && st.phase === 'DRAW') dispatchAction({ type: 'DRAW_CLOSED', playerIdx: viewerIdx });
    });
    root.querySelector('#btn-rummy-open')?.addEventListener('click', () => {
      if (isMyTurn && st.phase === 'DRAW') {
        const top = st.openDeck[st.openDeck.length - 1];
        if (!st.options.openJokerPickup && window.RummyEngine.isWildCard(top, st.wildRank) && st.lastDiscardByIdx !== null) {
          window.SFX.penalty();
          showToast('Cannot pick discarded Wild/Printed Joker from Open Deck!');
          return;
        }
        dispatchAction({ type: 'DRAW_OPEN', playerIdx: viewerIdx });
      }
    });
    root.querySelector('#btn-rummy-discard')?.addEventListener('click', () => {
      if (isMyTurn && st.phase === 'DISCARD' && ui.selectedCardId) {
        const cid = ui.selectedCardId;
        ui.selectedCardId = null;
        dispatchAction({ type: 'DISCARD', playerIdx: viewerIdx, cardId: cid });
      }
    });
    root.querySelector('#btn-rummy-declare')?.addEventListener('click', () => {
      if (isMyTurn && st.phase === 'DISCARD' && ui.selectedCardId) {
        const prevWinner = st.winnerIdx;
        dispatchAction({ type: 'DECLARE', playerIdx: viewerIdx, finishCardId: ui.selectedCardId });
        if (ui.gameState.winnerIdx === null && prevWinner === null && ui.gameState.lastLog) {
          window.SFX.penalty();
          showToast(ui.gameState.lastLog);
        }
      }
    });
    root.querySelector('#btn-rummy-autogrp')?.addEventListener('click', () => {
      window.SFX.cardFlip();
      dispatchAction({ type: 'AUTO_GROUP', playerIdx: viewerIdx });
    });
    root.querySelector('#btn-rummy-newgrp')?.addEventListener('click', () => {
      if (!ui.selectedCardId) return;
      window.SFX.cardSelect();
      const cid = ui.selectedCardId;
      const groups = (st.playerGroups[viewerIdx] || []).map((g) => g.filter((id) => id !== cid)).filter((g) => g.length > 0);
      groups.push([cid]);
      ui.selectedCardId = null;
      dispatchAction({ type: 'ARRANGE_GROUPS', playerIdx: viewerIdx, groups });
    });
    root.querySelectorAll('[data-move-to-grp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!ui.selectedCardId) return;
        window.SFX.cardSelect();
        const targetG = Number(btn.getAttribute('data-move-to-grp'));
        const cid = ui.selectedCardId;
        const origGroups = (st.playerGroups[viewerIdx] || []).slice();
        const newGroups = origGroups.map((g, gi) => {
          const filtered = g.filter((id) => id !== cid);
          if (gi === targetG) filtered.push(cid);
          return filtered;
        }).filter((g) => g.length > 0);
        ui.selectedCardId = null;
        dispatchAction({ type: 'ARRANGE_GROUPS', playerIdx: viewerIdx, groups: newGroups });
      });
    });
  }

  function runTableAnimations(st, viewerIdx) {
    const ev = st.lastEvent;
    if (!ev) return;
    if (ev.seq < ui.lastAnimatedSeq) ui.lastAnimatedSeq = 0;
    if (ev.seq <= ui.lastAnimatedSeq) return;
    ui.lastAnimatedSeq = ev.seq;

    const fromSeat = document.querySelector(`[data-seat-idx="${ev.playerIdx}"]`);
    if (!fromSeat) return;
    const fromRect = fromSeat.getBoundingClientRect();

    if (ev.type === 'PLAY' && ev.cardId) {
      const targetEl = document.querySelector(`[data-play-card-id="${ev.cardId}"]`)
        || document.getElementById('uno-discard-top')
        || document.getElementById('rummy-open-top');
      if (!targetEl) return;
      const toRect = targetEl.getBoundingClientRect();
      const dx = (fromRect.left + fromRect.width / 2) - (toRect.left + toRect.width / 2);
      const dy = (fromRect.top + fromRect.height / 2) - (toRect.top + toRect.height / 2);
      targetEl.animate([
        { transform: `translate(${dx}px, ${dy}px) scale(0.55)`, opacity: 0.7 },
        { transform: 'translate(0, 0) scale(1)', opacity: 1 }
      ], { duration: 320, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' });
    } else if (ev.type === 'DRAW') {
      const deckEl = ev.source === 'open'
        ? document.getElementById('btn-rummy-open')
        : (document.getElementById('btn-uno-draw') || document.getElementById('btn-rummy-closed'));
      if (!deckEl) return;
      const dRect = deckEl.getBoundingClientRect();
      if (!dRect.width || !fromRect.width) return;

      // If the viewer drew card(s), reveal them face-up for 1.5s first, then fly them into the hand!
      if (ev.playerIdx === viewerIdx && ev.drawnCards && ev.drawnCards.length > 0 && !st.players[viewerIdx]?.isAI) {
        const shownCards = ev.drawnCards.slice(-4);
        const overlay = document.createElement('div');
        overlay.id = 'drawn-reveal-overlay';
        overlay.className = 'drawn-reveal-overlay';
        const isPlayableNow = st.gameId === 'uno' && st.hasDrawnThisTurn;
        overlay.innerHTML = `
          <div class="drawn-reveal-label">${isPlayableNow ? '✨ Playable Card Drawn!' : `🃏 Drawn Card${shownCards.length > 1 ? 's' : ''}`}</div>
          <div class="drawn-reveal-cards">
            ${shownCards.map((c) => `
              <div class="playing-card lg">
                ${st.gameId === 'uno'
                  ? window.CardRenderer.renderUnoCardSvg(c)
                  : window.CardRenderer.renderStandardCardSvg(c, { isWild: st.gameId === 'rummy' && window.RummyEngine.isWildCard(c, st.wildRank) })}
              </div>
            `).join('')}
          </div>
          <div class="field-hint" style="margin:0;">Moving to your hand...</div>
        `;
        document.body.appendChild(overlay);

        const finishReveal = () => {
          if (ui.revealTimer) { clearTimeout(ui.revealTimer); ui.revealTimer = null; }
          const oRect = overlay.getBoundingClientRect();
          overlay.remove();
          const handEl = document.querySelector(`[data-seat-idx="${viewerIdx}"] .hand-scroll`)
            || document.querySelector(`[data-seat-idx="${viewerIdx}"]`);
          if (handEl && oRect.width) {
            const hRect = handEl.getBoundingClientRect();
            const ghost = document.createElement('div');
            ghost.className = 'playing-card lg fly-card-ghost';
            ghost.style.left = `${oRect.left + oRect.width / 2 - 51}px`;
            ghost.style.top = `${oRect.top + oRect.height / 2 - 71}px`;
            const lastCard = shownCards[shownCards.length - 1];
            ghost.innerHTML = st.gameId === 'uno'
              ? window.CardRenderer.renderUnoCardSvg(lastCard)
              : window.CardRenderer.renderStandardCardSvg(lastCard);
            document.body.appendChild(ghost);
            void ghost.offsetWidth;
            const dx = (hRect.left + hRect.width * 0.7) - (oRect.left + oRect.width / 2);
            const dy = (hRect.top + hRect.height * 0.5) - (oRect.top + oRect.height / 2);
            const anim = ghost.animate([
              { transform: 'translate(0, 0) scale(1)', opacity: 1 },
              { transform: `translate(${dx}px, ${dy}px) scale(0.75)`, opacity: 0.9 }
            ], { duration: 400, easing: 'cubic-bezier(0.22, 0.85, 0.36, 1)' });
            anim.onfinish = () => {
              ghost.remove();
              ui.revealingDrawIds.clear();
              ui.revealSeatIdx = null;
              if (ui.screen === 'TABLE') render();
            };
          } else {
            ui.revealingDrawIds.clear();
            ui.revealSeatIdx = null;
            if (ui.screen === 'TABLE') render();
          }
        };

        overlay.addEventListener('click', finishReveal, { once: true });
        ui.revealTimer = setTimeout(finishReveal, 1500);
        return;
      }

      // Opponent / AI draw: fly face-down card(s) from deck to opponent's seat chip
      const drawCardsCount = Math.min(ev.count || 1, 4);
      const targetX = fromRect.left + fromRect.width / 2;
      const targetY = fromRect.top + fromRect.height / 2;
      const dx = targetX - (dRect.left + dRect.width / 2);
      const dy = targetY - (dRect.top + dRect.height / 2);

      for (let i = 0; i < drawCardsCount; i++) {
        setTimeout(() => {
          const ghost = document.createElement('div');
          ghost.className = 'playing-card lg fly-card-ghost';
          ghost.style.left = `${dRect.left}px`;
          ghost.style.top = `${dRect.top}px`;
          ghost.innerHTML = st.gameId === 'uno'
            ? window.CardRenderer.renderUnoBackSvg()
            : window.CardRenderer.renderStandardBackSvg();
          document.body.appendChild(ghost);
          void ghost.offsetWidth;
          const anim = ghost.animate([
            { transform: 'translate(0, 0) scale(1)', opacity: 1 },
            { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 22}px) scale(1.08)`, opacity: 1, offset: 0.45 },
            { transform: `translate(${dx}px, ${dy}px) scale(0.65)`, opacity: 0.92, offset: 0.85 },
            { transform: `translate(${dx}px, ${dy}px) scale(0.45)`, opacity: 0 }
          ], { duration: 600, easing: 'cubic-bezier(0.22, 0.85, 0.36, 1)' });
          anim.onfinish = () => ghost.remove();
        }, i * 110);
      }
    }
  }

  function animateSweepToWinner(winnerIdx) {
    if (winnerIdx == null) return;
    const seatEl = document.querySelector(`[data-seat-idx="${winnerIdx}"]`);
    const stackItems = document.querySelectorAll('#trick-stack-area .trick-stack-item');
    if (!seatEl || stackItems.length === 0) return;
    const sRect = seatEl.getBoundingClientRect();
    stackItems.forEach((el, idx) => {
      const r = el.getBoundingClientRect();
      const dx = (sRect.left + sRect.width / 2) - (r.left + r.width / 2);
      const dy = (sRect.top + sRect.height / 2) - (r.top + r.height / 2);
      el.animate([
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.32)`, opacity: 0 }
      ], { duration: 310, delay: idx * 25, easing: 'ease-in', fill: 'forwards' });
    });
  }

  function openJudgementBidModal(st, viewerIdx) {
    const dlg = document.getElementById('modal-picker');
    const title = document.getElementById('picker-title');
    const body = document.getElementById('picker-body');
    const forbidden = window.JudgementEngine.forbiddenDealerBid(st, viewerIdx);
    const bids = [];
    for (let b = 0; b <= st.cardsInRound; b++) bids.push(b);

    const renderBidBody = () => {
      const sel = ui.pendingJudgementBid;
      const canLock = sel !== null && sel !== forbidden;
      title.textContent = `Predict Haath (${st.trumpSuit ? SUIT_SYMBOLS[st.trumpSuit] + ' Hukum' : 'Highest Predicts Hukum'})`;
      body.innerHTML = `
        <p class="field-hint" style="margin:0;">How many Haath will you win out of ${st.cardsInRound}?${forbidden !== null ? ` (Dealer cannot predict <strong>${forbidden}</strong>)` : ''}</p>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;">
          ${bids.map((b) => `
            <button class="mini-btn ${sel === b ? 'active' : ''}" style="min-height:44px;font-size:16px;" data-bid="${b}" ${b === forbidden ? 'disabled style="opacity:0.35;text-decoration:line-through;"' : ''} type="button">${b}</button>
          `).join('')}
        </div>
        <div style="display:flex;gap:8px;margin-top:6px;">
          <button id="btn-bid-back" class="btn-secondary" style="flex:1;" type="button">👁 Back to Cards</button>
          <button id="btn-bid-lock" class="btn-primary" style="flex:1;" type="button" ${canLock ? '' : 'disabled'}>🔒 Lock Prediction${canLock ? ` (${sel})` : ''}</button>
        </div>
      `;
      body.querySelectorAll('[data-bid]').forEach((btn) => {
        btn.addEventListener('click', () => {
          window.SFX.cardSelect();
          ui.pendingJudgementBid = Number(btn.getAttribute('data-bid'));
          renderBidBody();
        });
      });
      body.querySelector('#btn-bid-back')?.addEventListener('click', () => {
        window.SFX.click();
        if (dlg.open) dlg.close();
      });
      body.querySelector('#btn-bid-lock')?.addEventListener('click', () => {
        if (!canLock) return;
        const finalBid = ui.pendingJudgementBid;
        ui.pendingJudgementBid = null;
        if (dlg.open) dlg.close();
        dispatchAction({ type: 'PLACE_BID', playerIdx: viewerIdx, bid: finalBid });
      });
    };

    renderBidBody();
    openDialog('modal-picker');
  }

  function triggerCardAction(st, viewerIdx, cardId) {
    if (st.gameId === 'mendicot' && st.phase === 'BAND_SELECT') {
      dispatchAction({ type: 'SELECT_BAND_TRUMP', playerIdx: viewerIdx, cardId });
    } else if ((st.gameId === 'saat_aath' || st.gameId === 'do_teen_paanch') && st.phase === 'PULL_RETURN') {
      dispatchAction({ type: 'PULL_RETURN_CARD', playerIdx: viewerIdx, cardId });
    } else {
      dispatchAction({ type: 'PLAY_CARD', playerIdx: viewerIdx, cardId });
    }
  }

  // ---------- Phase Modals (Color, Suit, Bid, +4 Challenge, Patti Kheench, Round/Match End) ----------
  function maybeShowPhaseModal(st, viewerIdx, isMyTurn) {
    const dlg = document.getElementById('modal-picker');
    const title = document.getElementById('picker-title');
    const body = document.getElementById('picker-body');

    const closeIt = () => { if (dlg.open) dlg.close(); };

    // Wait if privacy curtain is up
    if (needsPrivacyCurtain(st, viewerIdx)) {
      closeIt();
      return;
    }

    if (st.phase === 'ROUND_END' || st.phase === 'MATCH_END') {
      title.textContent = st.phase === 'MATCH_END' ? '🏆 Match Complete!' : '🎉 Round Complete!';
      const sorted = st.players.slice().sort((a, b) => {
        if (st.gameId === 'uno' && st.options.scoringMode === 'lowest_wins') return a.score - b.score;
        return b.score - a.score;
      });
      const isHostOrLocal = window.NetManager.getMode() !== 'hotspot_client';

      body.innerHTML = `
        <p style="margin:0;font-weight:700;font-size:15px;">${escapeHtml(st.lastLog || '')}</p>
        <table class="score-table">
          <thead><tr><th>Player</th><th>Stats</th><th>Score</th></tr></thead>
          <tbody>
            ${sorted.map((p) => `
              <tr>
                <td>${p.avatar} <strong>${escapeHtml(p.name)}</strong></td>
                <td>${st.gameId === 'judgement' ? `Pred ${p.bid} / Haath ${p.tricksWon}` : (st.gameId === 'saat_aath' || st.gameId === 'do_teen_paanch') ? `Target ${p.target} / Haath ${p.tricksWon}` : (st.gameId === 'mendicot' ? `Team ${p.teamIdx === 0 ? 'A' : 'B'}` : '')}</td>
                <td><strong>${p.score}</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        ${isHostOrLocal ? `
          <div style="display:flex;gap:8px;">
            ${st.phase === 'ROUND_END' ? `<button id="btn-modal-next" class="btn-primary" type="button">Next Round ▶</button>` : ''}
            <button id="btn-modal-home" class="btn-secondary" style="flex:1;" type="button">Back to Hub</button>
          </div>
        ` : `<p class="field-hint">Waiting for Host to continue...</p>`}
      `;
      openDialog('modal-picker');
      body.querySelector('#btn-modal-next')?.addEventListener('click', () => {
        closeIt();
        dispatchAction({ type: 'NEXT_ROUND' });
      });
      body.querySelector('#btn-modal-home')?.addEventListener('click', () => {
        closeIt();
        stopGameTimers();
        ui.gameState = null;
        ui.screen = 'HOME';
        render();
      });
      return;
    }

    if (!isMyTurn) {
      closeIt();
      return;
    }

    // UNO Choose Color
    if (st.gameId === 'uno' && st.phase === 'CHOOSE_COLOR') {
      const customLabels = {
        ALL_DRAW_1: 'Everyone else draws 1 card',
        TARGET_DRAW_2: 'Chosen player draws 2 cards',
        SKIP_ALL: 'Skip everyone & play again'
      };
      const isCustom = st.pendingAction?.card?.value === 'CUSTOM';
      title.textContent = isCustom ? 'Wild Custom Rule — Pick Color' : 'Choose Active Color';
      body.innerHTML = `
        ${isCustom ? `<p class="field-hint" style="margin:0;color:var(--text);">Rule active: <strong>${customLabels[st.options.customRuleEffect] || 'Custom Effect'}</strong></p>` : ''}
        <div class="choice-grid-4">
          <button class="choice-tile" data-pick-color="R" style="background:#E52521;">Red</button>
          <button class="choice-tile" data-pick-color="B" style="background:#1B6FE5;">Blue</button>
          <button class="choice-tile" data-pick-color="G" style="background:#1CA649;">Green</button>
          <button class="choice-tile" data-pick-color="Y" style="background:#EAB308;color:#111;">Yellow</button>
        </div>`;
      openDialog('modal-picker');
      body.querySelectorAll('[data-pick-color]').forEach((b) => {
        b.addEventListener('click', () => {
          closeIt();
          dispatchAction({ type: 'CHOOSE_COLOR', playerIdx: viewerIdx, color: b.getAttribute('data-pick-color') });
        });
      });
      return;
    }

    // UNO Target Player (Swap / 7-Rule / Custom)
    if (st.gameId === 'uno' && (st.phase === 'SWAP_TARGET' || st.phase === 'CUSTOM_TARGET')) {
      title.textContent = st.phase === 'SWAP_TARGET' ? 'Swap Hands With...' : 'Choose Target Player (+2)';
      body.innerHTML = `
        <div class="roster-list">
          ${st.players.map((p, i) => i === viewerIdx ? '' : `
            <button class="roster-item" style="cursor:pointer;color:var(--text);" data-pick-target="${i}" type="button">
              <span class="avatar-btn" style="display:grid;place-items:center;">${p.avatar}</span>
              <span class="field-label" style="flex:1;text-align:left;">${escapeHtml(p.name)}</span>
              <span class="game-players-pill">${st.handCounts ? st.handCounts[i] : st.hands[i].length} cards</span>
            </button>
          `).join('')}
        </div>`;
      openDialog('modal-picker');
      body.querySelectorAll('[data-pick-target]').forEach((b) => {
        b.addEventListener('click', () => {
          closeIt();
          dispatchAction({ type: 'PICK_TARGET', playerIdx: viewerIdx, targetIdx: Number(b.getAttribute('data-pick-target')) });
        });
      });
      return;
    }

    // UNO Wild +4 Challenge
    if (st.gameId === 'uno' && st.phase === 'CHALLENGE_WD4') {
      const offender = st.players[st.pendingAction?.offenderIdx];
      title.textContent = 'Wild Draw Four (+4) Played!';
      body.innerHTML = `
        <p style="margin:0;"><strong>${escapeHtml(offender?.name || 'Opponent')}</strong> played a <strong>Wild +4</strong>. Do you think they held a card matching <strong>${st.pendingAction?.prevColor}</strong>?</p>
        <div style="display:flex;gap:8px;">
          <button id="btn-wd4-accept" class="btn-secondary" style="flex:1;" type="button">Accept (+4)</button>
          <button id="btn-wd4-chal" class="btn-danger" style="flex:1;" type="button">Challenge!</button>
        </div>`;
      openDialog('modal-picker');
      body.querySelector('#btn-wd4-accept')?.addEventListener('click', () => {
        closeIt();
        dispatchAction({ type: 'RESOLVE_WD4', playerIdx: viewerIdx, challenge: false });
      });
      body.querySelector('#btn-wd4-chal')?.addEventListener('click', () => {
        closeIt();
        dispatchAction({ type: 'RESOLVE_WD4', playerIdx: viewerIdx, challenge: true });
      });
      return;
    }

    // Judgement Bidding is non-blocking! Player taps "Predict Haath" after looking at cards.
    if (st.gameId === 'judgement' && st.phase === 'BIDDING') {
      return;
    }

    // Choose Hukum Suit (Judgement / 7-8 / 2-3-5)
    if (st.phase === 'CHOOSE_TRUMP') {
      title.textContent = 'Choose Hukum Suit';
      body.innerHTML = `
        <div class="choice-grid-4">
          <button class="choice-tile" data-suit="S" style="background:#1e293b;">♠ Spades</button>
          <button class="choice-tile" data-suit="H" style="background:#b91c1c;">♥ Hearts</button>
          <button class="choice-tile" data-suit="D" style="background:#1d4ed8;">♦ Diamonds</button>
          <button class="choice-tile" data-suit="C" style="background:#15803d;">♣ Clubs</button>
        </div>`;
      openDialog('modal-picker');
      body.querySelectorAll('[data-suit]').forEach((b) => {
        b.addEventListener('click', () => {
          closeIt();
          dispatchAction({ type: 'CHOOSE_TRUMP', playerIdx: viewerIdx, suit: b.getAttribute('data-suit') });
        });
      });
      return;
    }

    // Patti Kheench Inspect Drawn Card
    if ((st.gameId === 'saat_aath' || st.gameId === 'do_teen_paanch') && st.phase === 'PULL_INSPECT') {
      const drawn = st.activePull?.drawnCard;
      const fromPlayer = st.players[st.activePull?.toIdx];
      title.textContent = 'Patti Kheench — Card Pulled!';
      body.innerHTML = `
        <p style="margin:0;">You pulled this card from <strong>${escapeHtml(fromPlayer?.name || '')}</strong>. Keep it (and return 1 card) or Reject?</p>
        <div style="display:flex;justify-content:center;padding:8px 0;">
          <div class="playing-card lg">${window.CardRenderer.renderStandardCardSvg(drawn)}</div>
        </div>
        <div style="display:flex;gap:8px;">
          <button id="btn-pull-reject" class="btn-secondary" style="flex:1;" type="button">Reject &amp; Return</button>
          <button id="btn-pull-keep" class="btn-primary" style="flex:1;" type="button">Keep Card</button>
        </div>`;
      openDialog('modal-picker');
      body.querySelector('#btn-pull-reject')?.addEventListener('click', () => {
        closeIt();
        dispatchAction({ type: 'PULL_DECISION', playerIdx: viewerIdx, keep: false });
      });
      body.querySelector('#btn-pull-keep')?.addEventListener('click', () => {
        closeIt();
        dispatchAction({ type: 'PULL_DECISION', playerIdx: viewerIdx, keep: true });
      });
      return;
    }

    closeIt();
  }

  // ---------- Settings & Rules Modals ----------
  function openSettingsModal() {
    window.SFX.click();
    const body = document.getElementById('settings-body');
    body.innerHTML = `
      <div class="field-row">
        <div class="field-label">Your Name</div>
        <input id="set-name" class="arcade-input" style="width:170px;" value="${escapeHtml(settings.playerName)}" maxlength="16" />
      </div>
      <div class="field-row">
        <div class="field-label">Table Theme</div>
        <select id="set-theme" class="arcade-select">
          <option value="emerald" ${settings.theme === 'emerald' ? 'selected' : ''}>Velvet Emerald Casino</option>
          <option value="midnight" ${settings.theme === 'midnight' ? 'selected' : ''}>Royal Midnight Arcade</option>
          <option value="walnut" ${settings.theme === 'walnut' ? 'selected' : ''}>Warm Wooden Living Room</option>
          <option value="nordic" ${settings.theme === 'nordic' ? 'selected' : ''}>Minimalist Nordic Slate</option>
        </select>
      </div>
      <div class="field-row">
        <div class="field-label">Playing Card Back</div>
        <select id="set-back" class="arcade-select">
          <option value="crimson" ${settings.cardBack === 'crimson' ? 'selected' : ''}>Classic Crimson Lattice</option>
          <option value="royal" ${settings.cardBack === 'royal' ? 'selected' : ''}>Royal Blue Filigree</option>
          <option value="emerald" ${settings.cardBack === 'emerald' ? 'selected' : ''}>Emerald Gold Crest</option>
          <option value="neon" ${settings.cardBack === 'neon' ? 'selected' : ''}>Arcade Cyber Neon</option>
        </select>
      </div>
      <div class="field-row">
        <div>
          <div class="field-label">4-Color Suit Deck</div>
          <div class="field-hint">♠ Black ♥ Red ♦ Blue ♣ Green for quick reading</div>
        </div>
        <label class="toggle-switch">
          <input id="set-4color" type="checkbox" ${settings.fourColor ? 'checked' : ''} />
          <span class="toggle-slider"></span>
        </label>
      </div>
      <div class="field-row">
        <div>
          <div class="field-label">Message &amp; Celebration Duration</div>
          <div class="field-hint">How long Haath winner &amp; event banners stay visible</div>
        </div>
        <select id="set-msg-dur" class="arcade-select">
          <option value="2" ${Number(settings.messageDurationSec) === 2 ? 'selected' : ''}>2s</option>
          <option value="3" ${Number(settings.messageDurationSec || 3) === 3 ? 'selected' : ''}>3s (Default)</option>
          <option value="4" ${Number(settings.messageDurationSec) === 4 ? 'selected' : ''}>4s</option>
          <option value="5" ${Number(settings.messageDurationSec) === 5 ? 'selected' : ''}>5s</option>
          <option value="6" ${Number(settings.messageDurationSec) === 6 ? 'selected' : ''}>6s</option>
        </select>
      </div>
      <div class="field-row">
        <div class="field-label">Sound Volume</div>
        <input id="set-vol" type="range" min="0" max="100" value="${Math.round(settings.volume * 100)}" />
      </div>
      <div class="field-row">
        <div class="field-label">Haptic Vibration</div>
        <label class="toggle-switch">
          <input id="set-haptics" type="checkbox" ${settings.haptics ? 'checked' : ''} />
          <span class="toggle-slider"></span>
        </label>
      </div>
    `;
    openDialog('modal-settings');

    body.querySelector('#set-name').addEventListener('input', (e) => {
      settings.playerName = e.target.value;
      saveSettings();
    });
    body.querySelector('#set-theme').addEventListener('change', (e) => {
      settings.theme = e.target.value;
      saveSettings();
      window.SFX.click();
    });
    body.querySelector('#set-back').addEventListener('change', (e) => {
      settings.cardBack = e.target.value;
      saveSettings();
      window.SFX.cardFlip();
      if (ui.screen === 'TABLE') render();
    });
    body.querySelector('#set-4color').addEventListener('change', (e) => {
      settings.fourColor = e.target.checked;
      saveSettings();
      if (ui.screen === 'TABLE') render();
    });
    body.querySelector('#set-msg-dur').addEventListener('change', (e) => {
      settings.messageDurationSec = Number(e.target.value);
      saveSettings();
      window.SFX.click();
    });
    body.querySelector('#set-vol').addEventListener('input', (e) => {
      settings.volume = Number(e.target.value) / 100;
      settings.muted = settings.volume === 0;
      saveSettings();
    });
    body.querySelector('#set-haptics').addEventListener('change', (e) => {
      settings.haptics = e.target.checked;
      saveSettings();
    });
  }

  function openScoresModal() {
    window.SFX.click();
    const st = ui.gameState;
    if (!st) return;
    const body = document.getElementById('scores-body');
    const sorted = st.players.slice().sort((a, b) => {
      if (st.gameId === 'uno' && st.options.scoringMode === 'lowest_wins') return a.score - b.score;
      return b.score - a.score;
    });
    const hist = st.roundHistory || [];

    body.innerHTML = `
      <div class="panel-title" style="margin-bottom:4px;"><span>Current Standings</span></div>
      <table class="score-table">
        <thead><tr><th>Player</th><th>Current Round</th><th>Total Score</th></tr></thead>
        <tbody>
          ${sorted.map((p) => `
            <tr>
              <td>${p.avatar} <strong>${escapeHtml(p.name)}</strong></td>
              <td>${st.gameId === 'judgement' ? `Pred ${p.bid ?? '–'} • Haath ${p.tricksWon}` : (st.gameId === 'saat_aath' || st.gameId === 'do_teen_paanch') ? `Target ${p.target} • Haath ${p.tricksWon}` : (st.gameId === 'mendicot' ? `Team ${p.teamIdx === 0 ? 'A' : 'B'}` : `${st.handCounts ? st.handCounts[p.seatIdx] : (st.hands[p.seatIdx]?.length || 0)} cards`)}</td>
              <td><strong>${p.score}</strong></td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="panel-title" style="margin-top:10px;margin-bottom:4px;"><span>Points Per Round (${hist.length})</span></div>
      ${hist.length === 0 ? `<p class="field-hint" style="margin:0;">No completed rounds yet — points will appear here after Round 1!</p>` : `
        <div style="overflow-x:auto;">
          <table class="score-table">
            <thead>
              <tr>
                <th>Rnd</th>
                ${st.players.map((p) => `<th>${escapeHtml(p.name)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${hist.map((r) => `
                <tr>
                  <td><strong>R${r.round}</strong>${r.hukum ? ` ${SUIT_SYMBOLS[r.hukum]}` : ''}</td>
                  ${r.rows.map((row) => `
                    <td>
                      <strong>${row.delta >= 0 ? '+' : ''}${row.delta}</strong>
                      <span class="field-hint">(${row.total})</span>
                      ${row.bid !== undefined ? `<div class="field-hint">${row.won}/${row.bid}</div>` : (row.target !== undefined ? `<div class="field-hint">${row.won}/${row.target}</div>` : '')}
                    </td>
                  `).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `}
    `;
    openDialog('modal-scores');
  }

  function openRulesModal() {
    window.SFX.click();
    const gId = ui.screen === 'TABLE' ? ui.gameState?.gameId : ui.selectedGameId;
    const g = GAMES.find((x) => x.id === gId) || GAMES[0];
    document.getElementById('rules-title').textContent = `${g.title} — Official Rules`;
    document.getElementById('rules-body').innerHTML = g.rulesHtml;
    openDialog('modal-rules');
  }

  function handleBackNavigation() {
    const picker = document.getElementById('modal-picker');
    const setDlg = document.getElementById('modal-settings');
    const rulesDlg = document.getElementById('modal-rules');
    const scoresDlg = document.getElementById('modal-scores');
    if (setDlg.open) { setDlg.close(); return 'HANDLED'; }
    if (rulesDlg.open) { rulesDlg.close(); return 'HANDLED'; }
    if (scoresDlg.open) { scoresDlg.close(); return 'HANDLED'; }

    if (ui.screen === 'TABLE' || ui.screen === 'LOBBY_CLIENT' || ui.screen === 'SETUP') {
      if (picker.open) picker.close();
      stopGameTimers();
      clearDrawReveal();
      window.NetManager.stopAll();
      ui.gameState = null;
      ui.screen = 'HOME';
      if (ui.playMode === 'hotspot_join') window.NetManager.startDiscovery();
      render();
      return 'HANDLED';
    }
    return 'EXIT';
  }

  window.__onAndroidBack = handleBackNavigation;

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ---------- Boot ----------
  document.addEventListener('DOMContentLoaded', () => {
    applySettings();
    setupDialogDismiss();

    document.body.addEventListener('pointerdown', () => window.SFX.unlock(), { once: true });
    document.getElementById('btn-back').addEventListener('click', () => {
      window.SFX.click();
      handleBackNavigation();
    });
    document.getElementById('btn-mute').addEventListener('click', () => {
      settings.muted = !settings.muted;
      saveSettings();
      if (!settings.muted) window.SFX.click();
    });
    document.getElementById('btn-settings').addEventListener('click', openSettingsModal);
    document.getElementById('btn-rules').addEventListener('click', openRulesModal);
    document.getElementById('btn-scores').addEventListener('click', openScoresModal);

    render();
  });
})();
