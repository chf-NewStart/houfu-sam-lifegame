// The same rules and bilingual packs used by the arcade's local game.
// Only the relay constructs game states or applies moves in an online room.
import Engine from '../../game/undercover-online.js';
import Words from '../../game/undercover-words.js';

const EXPIRY = 6 * 60 * 60 * 1000;
const MAX_MESSAGES = 160;
const MAX_HISTORY_BYTES = 48000;
const RECENT_REQUESTS = 24;
const encoder = new TextEncoder();

class RoomError extends Error {}
function reject(code) { throw new RoomError(code); }

function random() {
  return crypto.getRandomValues(new Uint32Array(1))[0] / 0x100000000;
}

async function digestToken(token) {
  if (typeof token !== 'string' || !/^[0-9a-f]{64}$/.test(token)) reject('invalid-session');
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(token)));
  return Array.from(hash, b => b.toString(16).padStart(2, '0')).join('');
}

function requestId(value) {
  if (Number.isSafeInteger(value) && value >= 0 && value <= 2147483647) return value;
  if (typeof value === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(value)) return value;
  return null;
}

function displayName(name) {
  return Engine.cleanName(typeof name === 'string' ? name.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '') : '');
}

function messageText(text, max) {
  if (typeof text !== 'string') reject('empty');
  const cleaned = text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim();
  if (!cleaned) reject('empty');
  if (cleaned.length > max) reject('too-long');
  return cleaned.replace(/\s+/g, ' ');
}

function archive(state, events, players) {
  for (const event of events) {
    const player = players[event.seat];
    const message = { ...event, id: ++state.lastId };
    if (player) Object.assign(message, { pid: player.pid, avatar: player.avatar, name: player.name });
    state.messages.push(message);
  }
  if (state.messages.length > MAX_MESSAGES) state.messages.splice(0, state.messages.length - MAX_MESSAGES);
  // The snapshot, including a large vote transcript, must fit in one storage value.
  let bytes = 0;
  for (let i = state.messages.length - 1; i >= 0; i--) {
    bytes += encoder.encode(JSON.stringify(state.messages[i])).length;
    if (bytes > MAX_HISTORY_BYTES) {
      state.messages.splice(0, i + 1);
      break;
    }
  }
}

function updateGame(state, next) {
  if (state.game?.phase !== 'over' && next.phase === 'over') {
    state.room = Engine.recordScores(state.room, next);
  }
  archive(state, next.chat, next.players);
  next.chat = [];
  state.game = next;
}

function filterLobby(state, keep) {
  const { room } = state;
  const host = Engine.hostPid(room);
  room.seats = room.seats.filter(s => keep(s.pid));
  room.host = Math.max(0, room.seats.findIndex(s => s.pid === host));
  for (const pid of Object.keys(state.members)) {
    if (!keep(pid)) delete state.members[pid];
  }
  const retained = new Set(room.seats.map(s => s.pid));
  for (const pid of Object.keys(room.scores)) {
    if (!retained.has(pid)) delete room.scores[pid];
  }
}

// Project explicitly from public fields so future engine state cannot expose a
// pair ID, another player's word, an individual ballot, or a session credential.
function view(state, pid, online) {
  const { room, game } = state;
  const index = Engine.seatOf(room, pid);
  const result = {
    t: 'state', me: pid,
    room: {
      host: room.host, match: room.match, status: room.status, scores: room.scores,
      settings: { ...room.settings, difficulty: state.difficulty },
      seats: room.seats.map(s => ({ pid: s.pid, name: s.name, avatar: s.avatar, online: online.has(s.pid) })),
    },
    messages: state.messages, game: null,
  };
  if (game) {
    const over = game.phase === 'over';
    result.game = {
      match: game.match, phase: game.phase, round: game.round,
      speaker: Engine.currentSpeaker(game), tiedSeats: game.tiedSeats, tieRound: game.tieRound,
      voted: Object.keys(game.votes).map(Number), myVote: game.votes[index] ?? null,
      word: game.players[index].word, winner: game.winner,
      ...(room.settings.undercoverKnows && game.players[index].role === 'undercover' ? { myRole: 'undercover' } : {}),
      players: game.players.map(p => ({
        seat: p.seat, pid: p.pid, name: p.name, avatar: p.avatar, alive: p.alive,
        ...(over ? { role: p.role, word: p.word } : {}),
      })),
      ...(over ? { civWord: game.civWord, spyWord: game.spyWord } : {}),
    };
  }
  return result;
}

function applyAction(state, pid, cmd, online, now) {
  const { room, game } = state;
  const index = Engine.seatOf(room, pid);
  const player = room.seats[index];

  if (cmd.t === 'chat' || cmd.t === 'clue' || cmd.t === 'vote') {
    if (!game && cmd.t !== 'chat') reject('wrong-phase');
    if (cmd.t !== 'chat' && game && !game.players[index].alive) reject('eliminated');
    if (cmd.t === 'vote') {
      if (game.phase !== 'voting') reject('wrong-phase');
      if (!Number.isInteger(cmd.target)) reject('bad-target');
      if (game.votes[index] != null) reject('already-voted');
    }
    const text = cmd.t === 'vote' ? '' : messageText(cmd.text, cmd.t === 'chat' ? 280 : 120);
    // Check both translations even in single-language rooms, but check only
    // this player's word: the other word must not be discoverable via errors.
    if (game && game.phase !== 'over' && text && Words.containsSecret(text, game.players[index].word, 'both')) reject('contains-word');
    if (cmd.t === 'chat') {
      const ghost = !!game && game.phase !== 'over' && !game.players[index].alive;
      archive(state, [{ kind: 'chat', ts: now, text, seat: index, ghost }], room.seats);
      return;
    }
    const result = Engine.applyIntent(game, player.pid, { type: cmd.t, text, target: cmd.target }, now, random);
    if (result.error) reject(result.error);
    updateGame(state, result.game);
    return;
  }

  if (!['settings', 'start', 'skip', 'tally', 'lobby', 'kick'].includes(cmd.t)) reject('unknown-action');
  if (index !== room.host) reject('host-only');
  switch (cmd.t) {
    case 'settings': {
      if (game) reject('wrong-phase');
      const settings = cmd.settings;
      if (!settings || typeof settings !== 'object' || Array.isArray(settings)) reject('bad-settings');
      const patch = {};
      for (const key of ['category', 'wordLang', 'undercovers', 'mrWhite', 'undercoverKnows']) {
        if (Object.hasOwn(settings, key)) patch[key] = settings[key];
      }
      state.room = Engine.setSettings(room, patch);
      if (['easy', 'standard', 'tricky', 'all'].includes(settings.difficulty)) state.difficulty = settings.difficulty;
      return;
    }
    case 'start': {
      if (game) reject('wrong-phase');
      if (room.seats.filter(s => online.has(s.pid)).length < Engine.MIN_PLAYERS) reject('need-players');
      filterLobby(state, id => online.has(id));
      const picked = Words.pickPair(room.settings.category, room.usedPairs, random, state.difficulty);
      state.room = Engine.beginMatch(room, picked.pair.id);
      updateGame(state, Engine.startGame(state.room, picked, now, random));
      return;
    }
    case 'skip': {
      const speaker = Engine.currentSpeaker(game);
      if (speaker < 0) reject('wrong-phase');
      if (online.has(game.players[speaker].pid)) reject('player-online');
      updateGame(state, Engine.skipCurrentSpeaker(game, now));
      return;
    }
    case 'tally':
      if (game?.phase !== 'voting') reject('wrong-phase');
      if (game.players.some(p => p.alive && online.has(p.pid) && game.votes[p.seat] == null)) reject('votes-pending');
      updateGame(state, Engine.forceTallyVotes(game, now, random));
      return;
    case 'lobby':
      if (!game) reject('wrong-phase');
      state.room = Engine.returnToLobby(room);
      state.game = null;
      filterLobby(state, id => !!state.members[id]);
      archive(state, [{ kind: 'sys', ts: now, en: 'Back in the lobby.', zh: '已返回房间大厅。' }], []);
      return;
    case 'kick': {
      if (game) reject('wrong-phase');
      const target = cmd.target;
      if (!Number.isInteger(target) || !room.seats[target] || target === index) reject('bad-target');
      const kicked = room.seats[target].pid;
      filterLobby(state, id => id !== kicked);
      return;
    }
  }
}

function send(ws, message) {
  try { ws.send(JSON.stringify(message)); } catch {}
}

function close(ws, code, reason) {
  try { ws.close(code, reason); } catch {}
}

export class UndercoverRoom {
  constructor(ctx) {
    this.ctx = ctx;
    ctx.blockConcurrencyWhile(async () => { this.state = (await ctx.storage.get('room')) || null; });
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}'));
  }

  async fetch() {
    if (this.state && this.state.expireAt <= Date.now()) await this.expire();
    // Drop abandoned handshakes and stale mobile sockets before enforcing the cap.
    const sockets = this.sockets();
    if (sockets.length >= 32) return new Response('room busy', { status: 429 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ at: Date.now() });
    return new Response(null, { status: 101, webSocket: client });
  }

  sockets(except) {
    const now = Date.now();
    return this.ctx.getWebSockets().filter(ws => {
      if (ws === except || ws.readyState !== 1) return false;
      const a = ws.deserializeAttachment();
      if (!a) return false;
      const heartbeat = a.pid ? this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() || 0 : 0;
      const since = Math.max(a.at, heartbeat);
      if (now - since > (a.pid ? 90000 : 15000)) {
        close(ws, 4000, 'reconnect');
        return false;
      }
      return true;
    });
  }

  online(sockets) {
    return new Set(sockets.map(ws => ws.deserializeAttachment().pid).filter(pid => this.state?.members[pid]));
  }

  electHost(online) {
    const room = this.state?.room;
    if (!room || !online.size || online.has(Engine.hostPid(room))) return false;
    room.host = room.seats.findIndex(s => online.has(s.pid));
    return true;
  }

  broadcast(sockets = this.sockets()) {
    if (!this.state) return;
    const online = this.online(sockets);
    for (const ws of sockets) {
      const pid = ws.deserializeAttachment().pid;
      if (pid && this.state.members[pid]) send(ws, view(this.state, pid, online));
    }
  }

  async persist() {
    const state = this.state;
    // The first write schedules cleanup. Later activity shifts the deadline in
    // the same room write. The alarm checks it and reschedules itself if needed.
    const first = !state.expireAt;
    state.expireAt = Date.now() + EXPIRY;
    if (first) {
      await Promise.all([this.ctx.storage.put('room', state), this.ctx.storage.setAlarm(state.expireAt)]);
    } else {
      await this.ctx.storage.put('room', state);
    }
  }

  async hello(ws, cmd) {
    const hash = await digestToken(cmd.token);
    if (ws.readyState !== 1) return;
    const mode = cmd.mode;
    if (!['create', 'join', 'resume'].includes(mode)) reject('invalid-session');
    let state = this.state;
    let pid = state && Object.keys(state.members).find(id => state.members[id].hash === hash);
    if (!pid) {
      if (mode === 'resume') reject(state ? 'invalid-session' : 'not-found');
      if (mode === 'create' && state) reject('code-taken');
      if (mode === 'join' && !state) reject('not-found');
      if (state?.game) reject('in-progress');
      if (state?.room.seats.length >= Engine.MAX_PLAYERS) reject('room-full');
      const name = displayName(cmd.name);
      pid = crypto.randomUUID();
      if (!state) {
        state = {
          room: Engine.newRoom(pid, cmd.avatar, name, Date.now(), 'both'),
          difficulty: 'all', game: null, members: {}, lastId: 0, messages: [],
        };
        this.state = state;
      } else {
        const avatar = Engine.freeAvatar(state.room, {}, pid, cmd.avatar);
        state.room.seats.push({ pid, avatar, name });
      }
      state.members[pid] = { hash, receipts: [] };
    }
    // One live connection per seat. A replaced socket loses its identity
    // immediately, including while its WebSocket close handshake is pending.
    for (const old of this.sockets(ws)) {
      if (old.deserializeAttachment().pid === pid) {
        old.serializeAttachment({ at: 0 });
        close(old, 4001, 'session-replaced');
      }
    }
    ws.serializeAttachment({ pid, at: Date.now() });
    const sockets = this.sockets();
    this.electHost(this.online(sockets));
    await this.persist();
    this.broadcast(sockets);
  }

  async webSocketMessage(ws, frame) {
    let cmd, id = null;
    const a = ws.deserializeAttachment() || {};
    try {
      if (this.state && this.state.expireAt <= Date.now()) {
        await this.expire();
        if (a.pid) return;
      }
      if (typeof frame !== 'string' || frame.length > 2048) reject('bad-message');
      try { cmd = JSON.parse(frame); } catch { reject('bad-message'); }
      if (!cmd || typeof cmd.t !== 'string') reject('bad-message');
      id = requestId(cmd.requestId);
      if (!a.pid) {
        if (a.authenticating) return;
        if (cmd.t !== 'hello' || Date.now() - a.at > 15000) reject('invalid-session');
        ws.serializeAttachment({ at: a.at, authenticating: true });
        await this.hello(ws, cmd);
        return;
      }
      const member = this.state?.members[a.pid];
      if (!member || ws.readyState !== 1) reject('invalid-session');
      const now = Date.now();
      if (cmd.t === 'ping') { send(ws, { t: 'pong' }); return; }
      if (id !== null && member.receipts.includes(id)) {
        send(ws, { t: 'ack', action: cmd.t, requestId: id });
        return;
      }
      const start = a.window || now;
      const withinWindow = now - start < 5000;
      const count = withinWindow ? (a.count || 0) + 1 : 1;
      ws.serializeAttachment({ pid: a.pid, at: now, window: withinWindow ? start : now, count });
      if (count > 18) reject('rate-limit');
      if (cmd.t === 'leave') {
        await this.leave(ws, a.pid);
        return;
      }
      const sockets = this.sockets();
      const online = this.online(sockets);
      this.electHost(online);
      applyAction(this.state, a.pid, cmd, online, now);
      if (id !== null) {
        member.receipts.push(id);
        if (member.receipts.length > RECENT_REQUESTS) member.receipts.shift();
      }
      await this.persist();
      if (cmd.t === 'kick') {
        for (const socket of sockets) {
          const seat = socket.deserializeAttachment().pid;
          if (seat && !this.state.members[seat]) {
            send(socket, { t: 'error', code: 'kicked' });
            close(socket, 4003, 'kicked');
          }
        }
      }
      this.broadcast(sockets);
      if (id !== null) send(ws, { t: 'ack', action: cmd.t, requestId: id });
    } catch (error) {
      if (!(error instanceof RoomError)) throw error;
      send(ws, { t: 'error', code: error.message, ...(id !== null ? { requestId: id } : {}) });
      if (!a.pid) close(ws, 4003, error.message);
    }
  }

  async leave(ws, pid) {
    const state = this.state;
    delete state.members[pid];
    if (!state.game) filterLobby(state, id => id !== pid);
    ws.serializeAttachment({ at: 0 });
    if (!Object.keys(state.members).length) {
      await this.clear();
    } else {
      const sockets = this.sockets(ws);
      this.electHost(this.online(sockets));
      await this.persist();
      this.broadcast(sockets);
    }
    send(ws, { t: 'left' });
    close(ws, 1000, 'left');
  }

  async webSocketClose(ws) {
    close(ws, 1000, 'closed');
    if (!this.state) return;
    const sockets = this.sockets(ws);
    if (this.electHost(this.online(sockets))) await this.persist();
    this.broadcast(sockets);
  }

  async webSocketError(ws) { await this.webSocketClose(ws); }

  async clear() {
    this.state = null;
    await Promise.all([this.ctx.storage.deleteAlarm(), this.ctx.storage.deleteAll()]);
  }

  async expire() {
    for (const ws of this.ctx.getWebSockets()) {
      if (!ws.deserializeAttachment()?.pid) continue;
      send(ws, { t: 'error', code: 'expired' });
      close(ws, 4003, 'expired');
    }
    await this.clear();
  }

  async alarm() {
    if (this.state && Date.now() < this.state.expireAt) {
      await this.ctx.storage.setAlarm(this.state.expireAt);
      return;
    }
    await this.expire();
  }
}
