/**
 * Dead Hungry — Client networking.
 * Connects to the Render Web Service, handles rooms, usernames, and input sync.
 */

export class Network {
  constructor(url) {
    this.url = url;
    this.ws = null;
    this.connected = false;
    this.playerId = null;
    this.isHost = false;
    this.roomId = null;
    this.room = null; // { id, isPublic, players: [] }

    this.onState = null;      // (state) => void
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.url);
      this.ws.binaryType = 'arraybuffer';
      this.ws.onopen = () => {
        this.connected = true;
        resolve();
      };
      this.ws.onerror = (err) => reject(err);
      this.ws.onclose = () => {
        this.connected = false;
      };
      this.ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        this.handleMessage(msg);
      };
    });
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
      this.connected = false;
    }
  }

  send(obj) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(obj));
    }
  }

  createRoom(username, isPublic = true, password = null) {
    this.send({ type: 'CREATE_ROOM', username, isPublic, password });
  }

  joinRoom(roomId, username, password = null) {
    this.send({ type: 'JOIN_ROOM', roomId: String(roomId), username, password });
  }

  listRooms() {
    this.send({ type: 'LIST_ROOMS' });
  }

  setReady(ready) {
    this.send({ type: 'SET_READY', ready });
  }

  startGame() {
    this.send({ type: 'START_GAME' });
  }

  input(dx, dy, interact) {
    if (!this.connected) return;
    this.send({ type: 'INPUT', dx, dy, interact });
  }

  handleMessage(msg) {
    switch (msg.type) {
      case 'HELLO':
        break;
      case 'ROOM_CREATED':
        this.playerId = msg.playerId;
        this.roomId = msg.roomId;
        this.isHost = msg.isHost;
        this.room = {
          id: msg.roomId,
          isPublic: msg.isPublic,
          players: msg.players,
        };
        if (this.onRoomCreated) this.onRoomCreated(msg);
        break;
      case 'ROOM_JOINED':
        this.playerId = msg.playerId;
        this.roomId = msg.roomId;
        this.isHost = msg.isHost;
        this.room = {
          id: msg.roomId,
          isPublic: msg.isPublic,
          players: msg.players,
        };
        if (this.onRoomJoined) this.onRoomJoined(msg);
        break;
      case 'ROOM_LIST':
        if (this.onRoomList) this.onRoomList(msg.rooms);
        break;
      case 'PLAYER_JOINED':
      case 'PLAYER_LEFT':
      case 'PLAYER_READY':
        if (this.room) this.room.players = msg.players;
        if (this.onPlayerUpdate) this.onPlayerUpdate(msg);
        break;
      case 'GAME_START':
        if (this.room) this.room.players = msg.state.players.map((p) => ({ playerId: p.id, username: p.username, ready: true }));
        if (this.onGameStart) this.onGameStart(msg.state);
        break;
      case 'STATE':
        if (this.onState) this.onState(msg.state);
        break;
      case 'ERROR':
        if (this.onError) this.onError(msg.message);
        else console.error('Server error:', msg.message);
        break;
      default:
        break;
    }
  }
}
