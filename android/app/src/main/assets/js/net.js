/**
 * Unified Transport Layer:
 * - Pass & Play (local single-device with privacy curtain)
 * - Hotspot LAN Host (authoritative state + sanitized per-client views)
 * - Hotspot LAN Client (live table without pass-and-play curtain)
 */
window.NetManager = (() => {
  let mode = 'pass_play'; // 'pass_play' | 'hotspot_host' | 'hotspot_client'
  let roomCode = '';
  let hostIps = [];
  let myClientId = null;
  let mySeatIdx = 0;
  let myName = 'Player';
  let myAvatar = '🦊';

  // Host lobby roster of connected remote players: [{ clientId, name, avatar, connected }]
  let remoteClients = [];
  let discoveredRooms = [];
  let onStateUpdate = () => {};
  let onLobbyUpdate = () => {};
  let onRoomsFound = () => {};
  let onNetStatus = () => {};

  const hasAndroid = () => typeof window.Android !== 'undefined';

  function sanitizeStateForSeat(fullState, seatIdx) {
    if (!fullState) return null;
    const clone = JSON.parse(JSON.stringify(fullState));
    clone._viewerSeatIdx = seatIdx;
    clone.handCounts = clone.hands.map((h) => h.length);

    const revealAll = clone.phase === 'ROUND_END' || clone.phase === 'MATCH_END';
    if (!revealAll) {
      clone.hands = clone.hands.map((h, i) => (i === seatIdx ? h : h.map(() => ({ faceDown: true }))));
      if (clone.playerGroups) {
        clone.playerGroups = clone.playerGroups.map((g, i) => (i === seatIdx ? g : []));
      }
      if (clone.hiddenTrumpCard && !clone.trumpRevealed && seatIdx !== clone.hiddenTrumpOwnerIdx) {
        clone.hiddenTrumpCard = { faceDown: true };
      }
      if (clone.activePull && clone.activePull.fromIdx !== seatIdx) {
        clone.activePull.drawnCard = { faceDown: true };
      }
      if (clone.lastEvent && clone.lastEvent.type === 'DRAW' && clone.lastEvent.playerIdx !== seatIdx) {
        delete clone.lastEvent.drawnCards;
      }
    }
    return clone;
  }

  function init({ onState, onLobby, onRooms, onStatus }) {
    onStateUpdate = onState || (() => {});
    onLobbyUpdate = onLobby || (() => {});
    onRoomsFound = onRooms || (() => {});
    onNetStatus = onStatus || (() => {});

    window.__onNativeNetEvent = (eventType, payloadJson) => {
      let data = {};
      try { data = JSON.parse(payloadJson || '{}'); } catch (_) {}

      if (eventType === 'host_started') {
        hostIps = data.allIps || [data.ip];
        onNetStatus({ type: 'host_ready', roomCode: data.roomCode, ips: hostIps, port: data.port });
      } else if (eventType === 'rooms_found') {
        discoveredRooms = Array.isArray(data) ? data : [];
        onRoomsFound(discoveredRooms);
      } else if (eventType === 'client_connected') {
        // Wait for HELLO message from client
      } else if (eventType === 'client_disconnected') {
        remoteClients = remoteClients.filter((c) => c.clientId !== data.clientId);
        onLobbyUpdate({ remoteClients: remoteClients.slice(), disconnectedId: data.clientId });
      } else if (eventType === 'host_message') {
        const cid = data.clientId;
        const msg = data.msg || {};
        if (msg.type === 'HELLO') {
          const existing = remoteClients.find((c) => c.clientId === cid);
          if (!existing) {
            remoteClients.push({
              clientId: cid,
              name: String(msg.name || 'Player').slice(0, 18),
              avatar: msg.avatar || '🎴',
              connected: true
            });
          }
          if (hasAndroid()) {
            window.Android.sendToClient(cid, JSON.stringify({
              type: 'WELCOME',
              roomCode,
              clientId: cid
            }));
          }
          onLobbyUpdate({ remoteClients: remoteClients.slice() });
        } else if (msg.type === 'ACTION') {
          onStateUpdate({ kind: 'REMOTE_ACTION', clientId: cid, action: msg.action });
        }
      } else if (eventType === 'client_joined') {
        if (hasAndroid()) {
          window.Android.sendToHost(JSON.stringify({
            type: 'HELLO',
            name: myName,
            avatar: myAvatar
          }));
        }
        onNetStatus({ type: 'connected', ip: data.ip });
      } else if (eventType === 'client_message') {
        if (data.type === 'WELCOME') {
          myClientId = data.clientId;
          onNetStatus({ type: 'welcomed', roomCode: data.roomCode, clientId: myClientId });
        } else if (data.type === 'LOBBY_SYNC') {
          onLobbyUpdate({ remoteLobby: data });
        } else if (data.type === 'STATE_SYNC') {
          mySeatIdx = data.seatIdx;
          onStateUpdate({ kind: 'CLIENT_STATE', state: data.state, sfx: data.sfx });
        }
      } else if (eventType === 'client_left') {
        onNetStatus({ type: 'disconnected' });
      } else if (eventType === 'net_error') {
        onNetStatus({ type: 'error', message: data.message || 'Network error' });
      }
    };
  }

  function startHost(hostName, gameId) {
    mode = 'hotspot_host';
    roomCode = String(Math.floor(1000 + Math.random() * 9000));
    remoteClients = [];
    myName = hostName;
    if (hasAndroid()) {
      window.Android.startHost(roomCode, hostName, gameId);
      try {
        hostIps = JSON.parse(window.Android.getLocalIps() || '[]');
      } catch (_) {}
    } else {
      hostIps = ['192.168.43.1'];
    }
    return { roomCode, hostIps };
  }

  function updateHostMeta(gameId, hostName) {
    if (mode === 'hotspot_host' && hasAndroid()) {
      window.Android.updateHostMeta(gameId, hostName);
    }
  }

  function startDiscovery() {
    if (hasAndroid()) window.Android.startDiscovery();
  }

  function stopDiscovery() {
    if (hasAndroid()) window.Android.stopDiscovery();
  }

  function joinHost(ip, port, name, avatar) {
    mode = 'hotspot_client';
    myName = name || 'Player';
    myAvatar = avatar || '🎴';
    if (hasAndroid()) {
      window.Android.connectToHost(ip, port || 45455);
    }
  }

  function sendClientAction(action) {
    if (mode === 'hotspot_client' && hasAndroid()) {
      window.Android.sendToHost(JSON.stringify({ type: 'ACTION', action }));
    }
  }

  function syncLobbyToClients(lobbySummary) {
    if (mode !== 'hotspot_host' || !hasAndroid()) return;
    window.Android.broadcastFromHost(JSON.stringify({
      type: 'LOBBY_SYNC',
      ...lobbySummary
    }));
  }

  function syncGameStateToClients(fullState, sfxName = null) {
    if (mode !== 'hotspot_host' || !hasAndroid() || !fullState) return;
    fullState.players.forEach((p, seatIdx) => {
      if (p.clientId) {
        const sanitized = sanitizeStateForSeat(fullState, seatIdx);
        window.Android.sendToClient(p.clientId, JSON.stringify({
          type: 'STATE_SYNC',
          seatIdx,
          state: sanitized,
          sfx: sfxName
        }));
      }
    });
  }

  function setPassPlay() {
    if (hasAndroid()) window.Android.stopNetworking();
    mode = 'pass_play';
    remoteClients = [];
    mySeatIdx = 0;
  }

  function stopAll() {
    if (hasAndroid()) window.Android.stopNetworking();
    mode = 'pass_play';
    remoteClients = [];
  }

  return {
    init,
    startHost,
    updateHostMeta,
    startDiscovery,
    stopDiscovery,
    joinHost,
    sendClientAction,
    syncLobbyToClients,
    syncGameStateToClients,
    sanitizeStateForSeat,
    setPassPlay,
    stopAll,
    getMode: () => mode,
    getRoomCode: () => roomCode,
    getHostIps: () => hostIps,
    getRemoteClients: () => remoteClients,
    getMySeatIdx: () => mySeatIdx,
    getMyClientId: () => myClientId
  };
})();
