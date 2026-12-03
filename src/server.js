/**
 * Dead Hungry — Multiplayer server.
 * Render Web Service: WebSocket rooms + lobby.
 * Frontend (static site) connects here to play online.
 */

import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { Simulation } from './simulation.js';

const PORT = process.env.PORT || 10000;

const app = express();
// Serve the frontend (static files) so the web service works standalone too
app.use(express.static('.'));
app.get('/health', (_req, res) => res.send('ok'));
// SPA fallback: serve index.html for unknown routes (after /health)
app.get('*', (_req, res) => {
  res.sendFile('index.html', { root: '.' });
});
const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

// ---------- Room system ----------

// roomId -> Room
const rooms = new Map();

class Room {
  constructor(id, { isPublic, password, hostId, hostUsername }) {
    this.id = id;
    this.isPublic = isPublic;
    this.password = password || null;
    this.hostId = hostId;
    this.createdAt = Date.now();
    this.simulation = new Simulation();
    this.clients = new Map(); // ws -> { playerId, username, ready }
    this.started = false;

    // Host joins automatically
    this.clients.set(hostId, { playerId: hostId, username: hostUsername, ready: false });
    this.simulation.addPlayer(hostId, hostUsername);
  }

  get clientList() {
    return [...this.clients.entries()].map(([ws, c]) => ({
      playerId: c.playerId,
      username: c.username,
      ready: c.ready,
      isHost: c.playerId === this.hostId,
    }));
  }

  broadcast(data) {
    const payload = JSON.stringify(data);
    for (const ws of this.clients.keys()) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    }
  }

  broadcastToOthers(excludeWs, data) {
    const payload = JSON.stringify(data);
    for (const ws of this.clients.keys()) {
      if (ws !== excludeWs && ws.readyState === WebSocket.OPEN) {
        ws.send(payload);
      }
    }
  }
}

function generateRoomId() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

// ---------- WebSocket handling ----------

wss.on('connection', (ws) => {
  let currentRoom = null;
  let currentPlayerId = null;

  ws.send(JSON.stringify({ type: 'HELLO', serverTime: Date.now() }));

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch (e) {
      ws.send(JSON.stringify({ type: 'ERROR', message: 'Invalid JSON' }));
      return;
    }

    switch (msg.type) {
      case 'CREATE_ROOM': {
        const { username, isPublic = true, password } = msg;
        const playerId = `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const roomId = generateRoomId();
        const room = new Room(roomId, {
          isPublic,
          password,
          hostId: playerId,
          hostUsername: username,
        });
        rooms.set(roomId, room);
        currentRoom = room;
        currentPlayerId = playerId;

        ws.send(JSON.stringify({
          type: 'ROOM_CREATED',
          roomId,
          playerId,
          isHost: true,
          isPublic: room.isPublic,
          players: room.clientList,
        }));
        break;
      }

      case 'JOIN_ROOM': {
        const { roomId, username, password } = msg;
        const room = rooms.get(roomId);
        if (!room) {
          ws.send(JSON.stringify({ type: 'ERROR', message: 'Room not found' }));
          break;
        }
        if (room.started) {
          ws.send(JSON.stringify({ type: 'ERROR', message: 'Game already in progress' }));
          break;
        }
        if (!room.isPublic && room.password !== password) {
          ws.send(JSON.stringify({ type: 'ERROR', message: 'Incorrect password' }));
          break;
        }
        if (room.clients.size >= 4) {
          ws.send(JSON.stringify({ type: 'ERROR', message: 'Room full' }));
          break;
        }

        const playerId = `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        currentRoom = room;
        currentPlayerId = playerId;
        room.clients.set(ws, { playerId, username, ready: false });
        room.simulation.addPlayer(playerId, username);

        ws.send(JSON.stringify({
          type: 'ROOM_JOINED',
          roomId,
          playerId,
          isHost: playerId === room.hostId,
          isPublic: room.isPublic,
          players: room.clientList,
        }));
        room.broadcastToOthers(ws, {
          type: 'PLAYER_JOINED',
          playerId,
          username,
          players: room.clientList,
        });
        break;
      }

      case 'LIST_ROOMS': {
        const publicRooms = [];
        for (const [id, room] of rooms) {
          if (room.isPublic && !room.started) {
            publicRooms.push({
              id,
              playerCount: room.clients.size,
              maxPlayers: 4,
              host: room.clients.get(room.hostId)?.username || 'Host',
            });
          }
        }
        ws.send(JSON.stringify({ type: 'ROOM_LIST', rooms: publicRooms }));
        break;
      }

      case 'SET_READY': {
        if (!currentRoom || !currentPlayerId) break;
        const { ready } = msg;
        const client = currentRoom.clients.get(ws);
        if (client) {
          client.ready = ready;
          currentRoom.broadcast({ type: 'PLAYER_READY', playerId: currentPlayerId, ready, players: currentRoom.clientList });
        }
        break;
      }

      case 'START_GAME': {
        if (!currentRoom || !currentPlayerId) break;
        const room = currentRoom;
        if (room.hostId !== currentPlayerId) {
          ws.send(JSON.stringify({ type: 'ERROR', message: 'Only host can start' }));
          break;
        }
        if (room.clients.size < 1) break;
        room.started = true;
        room.simulation.startShift();
        room.broadcast({ type: 'GAME_START', state: room.simulation.getState() });
        break;
      }

      case 'INPUT': {
        if (!currentRoom || !currentPlayerId) break;
        const { dx, dy, interact } = msg;
        currentRoom.simulation.applyInput(currentPlayerId, dx, dy, interact);
        break;
      }

      case 'DISCONNECT':
        cleanup(ws);
        break;

      default:
        ws.send(JSON.stringify({ type: 'ERROR', message: `Unknown message: ${msg.type}` }));
    }
  });

  ws.on('close', () => cleanup(ws));
  ws.on('error', () => cleanup(ws));

  function cleanup(ws) {
    if (!currentRoom) return;
    const room = currentRoom;
    if (room.clients.has(ws)) {
      const client = room.clients.get(ws);
      room.clients.delete(ws);
      room.simulation.removePlayer(client.playerId);
      room.broadcastToOthers(ws, {
        type: 'PLAYER_LEFT',
        playerId: client.playerId,
        username: client.username,
        players: room.clientList,
      });
    }
    // Clean up empty rooms after a delay
    if (room.clients.size === 0) {
      setTimeout(() => {
        if (room.clients.size === 0) rooms.delete(room.id);
      }, 30000);
    }
    currentRoom = null;
    currentPlayerId = null;
  }
});

// ---------- Game loop: tick all rooms, broadcast state ----------

setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    if (!room.started) continue;
    const state = room.simulation.tick(1 / 30); // 30 Hz
    room.broadcast({ type: 'STATE', state });
  }
}, 1000 / 30);

httpServer.listen(PORT, () => {
  console.log(`Dead Hungry server listening on port ${PORT}`);
});
