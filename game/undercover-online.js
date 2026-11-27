/* Shared Undercover (谁是卧底) game rules. The online relay runs the deal,
   validates player actions and sends each browser its own view of the room. */
(function (root, factory) {
  'use strict';
  const words = typeof module === 'object' && module.exports ? require('./undercover-words.js') : root.UndercoverWords;
  const api = factory(words);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.UndercoverOnline = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Words) {
  'use strict';

  const SCHEMA = 1;
  const ROOM_RE = /^[A-HJ-NP-Z2-9]{7}$/;
  const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const PID_RE = /^[A-Za-z0-9_-]{8,64}$/;
  const MIN_PLAYERS = 3;
  const MAX_PLAYERS = 10;
  const DEFAULT_TTL = 12 * 60 * 60 * 1000;
  const HOST_GRACE = 15 * 1000;
  const MAX_CHAT = 160;
  const MAX_CLUE_LEN = 120;
  const MAX_NAME_LEN = 14;

  const AVATARS = [
    '🦊', '🐼', '🐸', '🐯', '🐙', '🦉', '🐢', '🐝',
    '🦁', '🐨', '🐧', '🦜', '🐱', '🐶', '🐰', '🦄',
  ];

  const KEYS = {
    room: 'room',
    game: 'g',
    join: pid => 'j/' + pid,
    intent: pid => 'i/' + pid,
  };

  function clone(v) { return v == null ? v : JSON.parse(JSON.stringify(v)); }
  function isInt(v) { return Number.isInteger(v); }
  function fail(code) { throw new Error('undercover:' + code); }

  function randomBytes(count, rng) {
    if (!rng && typeof crypto !== 'undefined' && crypto && typeof crypto.getRandomValues === 'function') {
      return Array.from(crypto.getRandomValues(new Uint8Array(count)));
    }
    return Array.from({ length: count }, () => Math.floor((typeof rng === 'function' ? rng() : Math.random()) * 256) & 255);
  }

  function makeRoomCode(rng) {
    return randomBytes(7, rng).map(b => ROOM_CHARS[Math.min(ROOM_CHARS.length - 1, Math.floor(b / 256 * ROOM_CHARS.length))]).join('');
  }

  function makePid(rng) {
    return randomBytes(16, rng).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function normalizeRoomCode(raw) {
    const value = String(raw || '').trim();
    let candidate = value;
    try {
      const m = value.match(/[?&]room=([^&#\s]+)/i);
      if (m) candidate = decodeURIComponent(m[1]);
    } catch (e) {}
    return candidate.toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  function roomLink(code, origin) {
    return (origin || 'https://lifegameproject.com') + '/game/undercover.html?room=' + encodeURIComponent(code);
  }

  function cleanAvatar(v) {
    const n = Number(v);
    return isInt(n) && n >= 0 && n < AVATARS.length ? n : 0;
  }

  function cleanName(raw) {
    return String(raw || '').replace(/[\r\n\t<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LEN);
  }

  function cleanText(raw) {
    return String(raw || '').replace(/[\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_CLUE_LEN);
  }

  function recommendedUndercovers(n) {
    if (n >= 9) return 3;
    if (n >= 6) return 2;
    return 1;
  }

  function maxUndercovers(n, mrWhite) {
    const white = mrWhite ? 1 : 0;
    // Keep strictly more civilians than bad roles at start: bad < n / 2
    const maxBad = Math.max(1, Math.floor((n - 1) / 2));
    return Math.max(1, maxBad - white);
  }

  function defaultSettings(wordLang) {
    return {
      category: 'all',
      wordLang: ['zh', 'en', 'both'].includes(wordLang) ? wordLang : 'zh',
      undercovers: 0, // 0 = auto based on player count
      mrWhite: false,
      undercoverKnows: false,
      revealRoleOnElim: false,
    };
  }

  function cleanSettings(s) {
    const base = defaultSettings();
    if (!s || typeof s !== 'object') return base;
    return {
      category: Words ? Words.validCategory(s.category) : 'all',
      wordLang: ['zh', 'en', 'both'].includes(s.wordLang) ? s.wordLang : base.wordLang,
      undercovers: isInt(s.undercovers) && s.undercovers >= 0 && s.undercovers <= 4 ? s.undercovers : 0,
      mrWhite: !!s.mrWhite,
      undercoverKnows: s.undercoverKnows === true,
      revealRoleOnElim: !!s.revealRoleOnElim,
    };
  }

  function resolveRoleCounts(n, settings) {
    const s = cleanSettings(settings);
    const white = s.mrWhite && n >= 5 ? 1 : 0;
    const cap = maxUndercovers(n, white);
    const rawSpy = s.undercovers > 0 ? s.undercovers : recommendedUndercovers(n);
    const undercovers = Math.max(1, Math.min(cap, rawSpy));
    const civilians = n - undercovers - white;
    return { civilians, undercovers, white };
  }

  function validSeat(r) {
    return !!r && typeof r === 'object' && typeof r.pid === 'string' && PID_RE.test(r.pid)
      && isInt(r.avatar) && r.avatar >= 0 && r.avatar < AVATARS.length
      && typeof r.name === 'string';
  }

  function validRoom(room, now) {
    if (!room || room.kind !== 'undercover' || room.schema !== SCHEMA) return false;
    if (!['waiting', 'playing', 'closed'].includes(room.status)) return false;
    if (!isInt(room.createdAt) || !isInt(room.expiresAt) || !isInt(room.epoch) || room.epoch < 1) return false;
    if (!isInt(room.rev) || !isInt(room.match) || room.match < 0) return false;
    if (now != null && room.expiresAt < now) return false;
    if (!Array.isArray(room.seats) || room.seats.length > MAX_PLAYERS || !room.seats.every(validSeat)) return false;
    const pids = room.seats.map(r => r.pid);
    if (new Set(pids).size !== pids.length) return false;
    if (room.status === 'closed') return true;
    if (!room.seats.length || !isInt(room.host) || room.host < 0 || room.host >= room.seats.length) return false;
    return true;
  }

  function newRoom(hostPid, avatar, name, now, wordLang, ttl) {
    if (!PID_RE.test(String(hostPid || ''))) fail('invalid-pid');
    const createdAt = Number(now == null ? Date.now() : now);
    const life = Number(ttl == null ? DEFAULT_TTL : ttl);
    return {
      kind: 'undercover',
      schema: SCHEMA,
      createdAt,
      expiresAt: createdAt + life,
      status: 'waiting',
      host: 0,
      epoch: 1,
      match: 0,
      rev: 1,
      settings: defaultSettings(wordLang),
      usedPairs: [],
      scores: {},
      seats: [{ pid: hostPid, avatar: cleanAvatar(avatar), name: cleanName(name) }],
    };
  }

  function seatOf(room, pid) {
    if (!room || !Array.isArray(room.seats)) return -1;
    return room.seats.findIndex(r => r && r.pid === pid);
  }

  function hostPid(room) {
    if (!room || !Array.isArray(room.seats) || !isInt(room.host)) return null;
    const r = room.seats[room.host];
    return r ? r.pid : null;
  }

  function joinRecord(avatar, name, now) {
    return {
      avatar: cleanAvatar(avatar),
      name: cleanName(name),
      at: Number(now == null ? Date.now() : now),
    };
  }

  function joinsOf(map) {
    const out = {};
    for (const key of Object.keys(map || {})) {
      if (!key.startsWith('j/')) continue;
      const pid = key.slice(2);
      const val = map[key];
      if (!PID_RE.test(pid) || !val || typeof val !== 'object') continue;
      out[pid] = {
        avatar: cleanAvatar(val.avatar),
        name: cleanName(val.name),
        at: isInt(val.at) ? val.at : 0,
      };
    }
    return out;
  }

  function freeAvatar(room, joins, pid, preferred) {
    const pref = cleanAvatar(preferred);
    const taken = new Set();
    if (room && Array.isArray(room.seats)) {
      for (const s of room.seats) if (s && s.pid !== pid) taken.add(cleanAvatar(s.avatar));
    }
    for (const other of Object.keys(joins || {})) {
      if (other !== pid) taken.add(cleanAvatar(joins[other].avatar));
    }
    if (!taken.has(pref)) return pref;
    for (let step = 1; step < AVATARS.length; step++) {
      const cand = (pref + step) % AVATARS.length;
      if (!taken.has(cand)) return cand;
    }
    return pref;
  }

  /* Host reconciles join records (`j/<pid>`) with room.seats.
     - While waiting: new joiners are appended (up to MAX_PLAYERS), departed joiners
       (whose `j/<pid>` was deleted) are removed; avatars/names stay synced.
     - While playing: seated players' avatar/name updates are synced, no seats added/removed. */
  function reconcile(room, joins) {
    if (!validRoom(room) || room.status === 'closed') return room;
    joins = joins || {};
    let changed = false;
    const next = clone(room);

    // Sync avatar/name for already seated players
    for (const seat of next.seats) {
      const j = joins[seat.pid];
      if (!j) continue;
      if (seat.avatar !== j.avatar) { seat.avatar = j.avatar; changed = true; }
      if (seat.name !== j.name) { seat.name = j.name; changed = true; }
    }

    if (next.status === 'waiting') {
      const hostId = hostPid(next);
      // Remove non-host players whose join record was explicitly cleared
      const kept = next.seats.filter(s => s.pid === hostId || joins[s.pid]);
      if (kept.length !== next.seats.length) {
        next.seats = kept;
        next.host = Math.max(0, next.seats.findIndex(s => s.pid === hostId));
        changed = true;
      }

      // Append new joiners in arrival order
      const seated = new Set(next.seats.map(s => s.pid));
      const arrivals = Object.keys(joins)
        .filter(pid => !seated.has(pid))
        .sort((a, b) => (joins[a].at - joins[b].at) || (a < b ? -1 : 1));
      for (const pid of arrivals) {
        if (next.seats.length >= MAX_PLAYERS) break;
        next.seats.push({ pid, avatar: joins[pid].avatar, name: joins[pid].name });
        changed = true;
      }
    }

    if (!changed) return room;
    next.rev = room.rev + 1;
    return next;
  }

  function setSettings(room, patch) {
    if (!validRoom(room) || room.status === 'closed') return room;
    const merged = cleanSettings(Object.assign({}, room.settings, patch));
    if (JSON.stringify(merged) === JSON.stringify(room.settings)) return room;
    const next = clone(room);
    next.settings = merged;
    next.rev = room.rev + 1;
    return next;
  }

  function kickSeat(room, seatIndex) {
    if (!validRoom(room) || room.status !== 'waiting') return room;
    if (!isInt(seatIndex) || seatIndex < 0 || seatIndex >= room.seats.length || seatIndex === room.host) return room;
    const next = clone(room);
    const hostId = hostPid(next);
    next.seats.splice(seatIndex, 1);
    next.host = Math.max(0, next.seats.findIndex(s => s.pid === hostId));
    next.rev = room.rev + 1;
    return next;
  }

  function handOver(room, livePids) {
    if (!validRoom(room) || room.status === 'closed') return room;
    const live = new Set(livePids || []);
    const n = room.seats.length;
    for (let step = 1; step < n; step++) {
      const idx = (room.host + step) % n;
      if (live.has(room.seats[idx].pid)) {
        const next = clone(room);
        next.host = idx;
        next.epoch = room.epoch + 1;
        next.rev = 1;
        return next;
      }
    }
    const closed = clone(room);
    closed.status = 'closed';
    closed.epoch = room.epoch + 1;
    closed.rev = 1;
    return closed;
  }

  function nextHostSeat(room, livePids) {
    if (!validRoom(room) || room.status === 'closed') return -1;
    const live = new Set(livePids || []);
    const n = room.seats.length;
    for (let step = 1; step < n; step++) {
      const idx = (room.host + step) % n;
      if (live.has(room.seats[idx].pid)) return idx;
    }
    return -1;
  }

  function beginMatch(room, pairId) {
    if (!validRoom(room) || room.seats.length < MIN_PLAYERS) fail('need-players');
    const next = clone(room);
    next.status = 'playing';
    next.match = room.match + 1;
    next.rev = room.rev + 1;
    if (pairId && pairId !== 'custom') {
      const used = (next.usedPairs || []).filter(id => id !== pairId);
      used.push(pairId);
      next.usedPairs = used.slice(-Words.PAIRS.length);
    }
    return next;
  }

  function returnToLobby(room) {
    if (!validRoom(room) || room.status !== 'playing') return room;
    const next = clone(room);
    next.status = 'waiting';
    next.rev = room.rev + 1;
    return next;
  }

  function recordScores(room, game) {
    if (!validRoom(room) || !game || game.phase !== 'over' || !game.winner) return room;
    const next = clone(room);
    next.scores = Object.assign({}, next.scores);
    for (const p of game.players) {
      const won = game.winner === 'civilians'
        ? p.role === 'civilian'
        : (p.role === 'undercover' || p.role === 'white');
      if (won) next.scores[p.pid] = (next.scores[p.pid] || 0) + 1;
    }
    next.rev = room.rev + 1;
    return next;
  }

  /* ── Pure Game Engine ─────────────────────────────────────────────────── */

  function shuffle(arr, rng) {
    const rand = typeof rng === 'function' ? rng : Math.random;
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function seatDisplayName(p, lang) {
    const num = p.seat + 1;
    if (p.name) return p.name;
    return lang === 'zh' ? `${num}号` : `P${num}`;
  }

  function addMsg(g, msg) {
    g.nextMsgId = (g.nextMsgId || 0) + 1;
    g.chat.push(Object.assign({ id: g.nextMsgId }, msg));
    if (g.chat.length > MAX_CHAT) g.chat.splice(0, g.chat.length - MAX_CHAT);
  }

  function currentSpeaker(g) {
    if (!g || (g.phase !== 'describing' && g.phase !== 'tiebreak')) return -1;
    if (!Array.isArray(g.turnOrder) || g.turnIdx < 0 || g.turnIdx >= g.turnOrder.length) return -1;
    return g.turnOrder[g.turnIdx];
  }

  function aliveSeats(g) {
    return g.players.filter(p => p.alive).map(p => p.seat);
  }

  function makeRoundOrder(g, rng) {
    const alive = aliveSeats(g);
    if (!alive.length) return [];
    // Rotate starting speaker each round, or shuffle on round 1 while avoiding Mr. White first
    if (g.round === 1) {
      let order = shuffle(alive, rng);
      if (order.length > 1 && g.players[order[0]].role === 'white') {
        const swap = order.findIndex(s => g.players[s].role !== 'white');
        if (swap > 0) { const tmp = order[0]; order[0] = order[swap]; order[swap] = tmp; }
      }
      return order;
    }
    // Keep seat order rotated by (round - 1) so everyone gets to go early
    const start = (g.round - 1) % alive.length;
    return alive.slice(start).concat(alive.slice(0, start));
  }

  /* Starts a new match from room roster & chosen word pair. */
  function startGame(room, picked, now, rng) {
    if (!room || !Array.isArray(room.seats) || room.seats.length < MIN_PLAYERS) fail('need-players');
    const rand = typeof rng === 'function' ? rng : Math.random;
    const settings = cleanSettings(room.settings);
    const n = room.seats.length;
    const counts = resolveRoleCounts(n, settings);
    const pair = picked.pair;
    const flipped = !!picked.flipped;
    const civWord = flipped ? pair.b : pair.a;
    const spyWord = flipped ? pair.a : pair.b;

    const roles = [];
    for (let i = 0; i < counts.civilians; i++) roles.push('civilian');
    for (let i = 0; i < counts.undercovers; i++) roles.push('undercover');
    for (let i = 0; i < counts.white; i++) roles.push('white');
    const shuffledRoles = shuffle(roles, rand);

    const players = room.seats.map((s, idx) => {
      const role = shuffledRoles[idx];
      return {
        seat: idx,
        pid: s.pid,
        avatar: cleanAvatar(s.avatar),
        name: cleanName(s.name),
        role,
        word: role === 'civilian' ? civWord : (role === 'undercover' ? spyWord : null),
        alive: true,
        eliminatedRound: 0,
      };
    });

    const ts = Number(now == null ? Date.now() : now);
    const g = {
      match: room.match,
      epoch: room.epoch,
      seq: 1,
      phase: 'describing',
      round: 1,
      wordLang: settings.wordLang,
      category: settings.category,
      revealRoleOnElim: settings.revealRoleOnElim,
      pairId: pair.id,
      civWord,
      spyWord,
      counts,
      players,
      turnOrder: [],
      turnIdx: 0,
      spoken: [],
      tiedSeats: [],
      tieRound: false,
      votes: {},
      chat: [],
      nextMsgId: 0,
      winner: null,
      acks: Object.fromEntries(players.map(p => [p.pid, 0])),
      updatedAt: ts,
    };

    g.turnOrder = makeRoundOrder(g, rand);
    const first = g.players[g.turnOrder[0]];
    addMsg(g, {
      kind: 'sys',
      ts,
      en: `Round 1 begins · ${seatDisplayName(first, 'en')} speaks first`,
      zh: `第 1 轮开始 · 由 ${seatDisplayName(first, 'zh')} 先发言`,
    });
    return g;
  }

  function checkWinner(g) {
    let civ = 0, bad = 0;
    for (const p of g.players) {
      if (!p.alive) continue;
      if (p.role === 'civilian') civ++;
      else bad++;
    }
    if (bad === 0) return 'civilians';
    if (bad >= civ) return 'undercover';
    return null;
  }

  function advanceSpeaker(g, ts) {
    g.turnIdx++;
    while (g.turnIdx < g.turnOrder.length && !g.players[g.turnOrder[g.turnIdx]].alive) {
      g.turnIdx++;
    }
    if (g.turnIdx >= g.turnOrder.length) {
      g.phase = 'voting';
      g.votes = {};
      if (g.tieRound) {
        const namesEn = g.tiedSeats.map(s => seatDisplayName(g.players[s], 'en')).join(' / ');
        const namesZh = g.tiedSeats.map(s => seatDisplayName(g.players[s], 'zh')).join(' / ');
        addMsg(g, {
          kind: 'sys',
          ts,
          en: `Tie-break voting · vote between ${namesEn}`,
          zh: `PK 复投开始 · 请在 ${namesZh} 之间投票`,
        });
      } else {
        addMsg(g, {
          kind: 'sys',
          ts,
          en: `All clues are in · vote out the suspect!`,
          zh: `全员发言完毕 · 开始投票找出卧底！`,
        });
      }
    }
  }

  function roleLabel(role, lang) {
    if (role === 'undercover') return lang === 'zh' ? '卧底' : 'Undercover';
    if (role === 'white') return lang === 'zh' ? '白板' : 'Mr. White';
    return lang === 'zh' ? '平民' : 'Civilian';
  }

  function resolveVotes(g, ts, rng) {
    const alive = aliveSeats(g);
    const eligibleTargets = g.tieRound && g.tiedSeats.length ? g.tiedSeats : alive;
    const tally = {};
    for (const s of eligibleTargets) tally[s] = [];

    for (const voterSeat of alive) {
      const target = g.votes[voterSeat];
      if (isInt(target) && tally[target]) tally[target].push(voterSeat);
    }

    // Build compact vote summary for chat
    const linesEn = [];
    const linesZh = [];
    const sortedTargets = Object.keys(tally)
      .map(Number)
      .filter(s => tally[s].length > 0)
      .sort((a, b) => tally[b].length - tally[a].length || a - b);

    for (const targetSeat of sortedTargets) {
      const t = g.players[targetSeat];
      const count = tally[targetSeat].length;
      linesEn.push(`${seatDisplayName(t, 'en')} (${count} ${count === 1 ? 'vote' : 'votes'})`);
      linesZh.push(`${seatDisplayName(t, 'zh')}（${count}票）`);
    }
    if (linesEn.length) {
      addMsg(g, {
        kind: 'vote',
        ts,
        en: linesEn.join(' · '),
        zh: linesZh.join(' · '),
      });
    }

    const maxVotes = sortedTargets.length ? tally[sortedTargets[0]].length : 0;
    const top = sortedTargets.filter(s => tally[s].length === maxVotes);

    if (maxVotes === 0 || top.length > 1) {
      // Tie!
      if (!g.tieRound && top.length > 1 && top.length < alive.length) {
        g.tieRound = true;
        g.tiedSeats = top.slice();
        g.phase = 'tiebreak';
        g.turnOrder = top.slice();
        g.turnIdx = 0;
        g.votes = {};
        const namesEn = top.map(s => seatDisplayName(g.players[s], 'en')).join(' & ');
        const namesZh = top.map(s => seatDisplayName(g.players[s], 'zh')).join('、');
        addMsg(g, {
          kind: 'sys',
          ts,
          en: `Tie vote (${namesEn}) · PK defense round!`,
          zh: `平票（${namesZh}）· 进入 PK 辩解环节！`,
        });
        return;
      }
      // Second tie or zero votes → no one eliminated, move to next round
      addMsg(g, {
        kind: 'sys',
        ts,
        en: `Still tied · no one is eliminated this round`,
        zh: `依然平票 · 本轮无人出局`,
      });
      startNextRound(g, ts, rng);
      return;
    }

    // Eliminate top suspect!
    const outSeat = top[0];
    const out = g.players[outSeat];
    out.alive = false;
    out.eliminatedRound = g.round;

    const roleSuffixEn = g.revealRoleOnElim ? ` (${roleLabel(out.role, 'en')})` : '';
    const roleSuffixZh = g.revealRoleOnElim ? `（${roleLabel(out.role, 'zh')}）` : '';
    addMsg(g, {
      kind: 'elim',
      seat: outSeat,
      ts,
      en: `${seatDisplayName(out, 'en')} has been voted out${roleSuffixEn}`,
      zh: `${seatDisplayName(out, 'zh')} 已被投票出局${roleSuffixZh}`,
    });

    const winner = checkWinner(g);
    if (winner) {
      g.phase = 'over';
      g.winner = winner;
      g.turnOrder = [];
      g.turnIdx = 0;
      g.tiedSeats = [];
      g.tieRound = false;
      addMsg(g, {
        kind: 'result',
        winner,
        ts,
        en: winner === 'civilians' ? 'Civilians win! All undercovers caught.' : 'Undercover wins! They blended right in.',
        zh: winner === 'civilians' ? '平民胜利！所有卧底已被找出。' : '卧底胜利！成功潜伏到最后。',
      });
      return;
    }

    startNextRound(g, ts, rng);
  }

  function startNextRound(g, ts, rng) {
    g.round += 1;
    g.phase = 'describing';
    g.tiedSeats = [];
    g.tieRound = false;
    g.spoken = [];
    g.votes = {};
    g.turnOrder = makeRoundOrder(g, rng);
    g.turnIdx = 0;
    const first = g.players[g.turnOrder[0]];
    addMsg(g, {
      kind: 'sys',
      ts,
      en: `Round ${g.round} · ${seatDisplayName(first, 'en')} speaks first`,
      zh: `第 ${g.round} 轮 · 由 ${seatDisplayName(first, 'zh')} 先发言`,
    });
  }

  /* Applies a player intent to game state (returns { game, error } without mutating input). */
  function applyIntent(state, pid, intent, now, rng) {
    if (!state || !intent || typeof intent !== 'object') return { game: state, error: 'bad-intent' };
    const seat = state.players.findIndex(p => p.pid === pid);
    if (seat < 0) return { game: state, error: 'not-seated' };
    const ts = Number(now == null ? Date.now() : now);

    // Check monotonic intent number if provided
    if (isInt(intent.n) && intent.n <= (state.acks[pid] || 0)) {
      return { game: state, error: 'stale' };
    }

    const next = clone(state);
    if (isInt(intent.n)) next.acks[pid] = intent.n;
    const np = next.players[seat];

    if (intent.type === 'clue') {
      if ((next.phase !== 'describing' && next.phase !== 'tiebreak') || !np.alive) {
        return { game: state, error: 'wrong-phase' };
      }
      if (currentSpeaker(next) !== seat) {
        return { game: state, error: 'not-your-turn' };
      }
      const text = cleanText(intent.text);
      if (!text) return { game: state, error: 'empty' };
      if (Words && np.word && Words.containsSecret(text, np.word, 'both')) {
        return { game: state, error: 'contains-word' };
      }
      addMsg(next, {
        kind: 'clue',
        seat,
        round: next.round,
        pk: next.phase === 'tiebreak',
        text,
        ts,
      });
      if (!next.spoken.includes(seat)) next.spoken.push(seat);
      advanceSpeaker(next, ts);
      next.seq += 1;
      next.updatedAt = ts;
      return { game: next, error: null };
    }

    if (intent.type === 'chat') {
      const text = cleanText(intent.text);
      if (!text) return { game: state, error: 'empty' };
      // Reject either translation of a player's word until the reveal.
      if (next.phase !== 'over' && Words && np.word && Words.containsSecret(text, np.word, 'both')) {
        return { game: state, error: 'contains-word' };
      }
      addMsg(next, {
        kind: 'chat',
        seat,
        ghost: !np.alive && next.phase !== 'over',
        text,
        ts,
      });
      next.seq += 1;
      next.updatedAt = ts;
      return { game: next, error: null };
    }

    if (intent.type === 'vote') {
      if (next.phase !== 'voting' || !np.alive) {
        return { game: state, error: 'wrong-phase' };
      }
      const target = Number(intent.target);
      if (!isInt(target) || target < 0 || target >= next.players.length) {
        return { game: state, error: 'bad-target' };
      }
      if (target === seat || !next.players[target].alive) {
        return { game: state, error: 'bad-target' };
      }
      if (next.tieRound && next.tiedSeats.length && !next.tiedSeats.includes(target)) {
        return { game: state, error: 'not-tied-target' };
      }
      next.votes[seat] = target;
      const alive = aliveSeats(next);
      // In a 2-way tiebreak where both tied players are alive, tied players may still vote (for the other tied player)
      const allVoted = alive.every(s => {
        // Check if this player even has a valid target
        const candidates = (next.tieRound && next.tiedSeats.length ? next.tiedSeats : alive).filter(t => t !== s);
        return !candidates.length || isInt(next.votes[s]);
      });
      if (allVoted) {
        resolveVotes(next, ts, rng);
      }
      next.seq += 1;
      next.updatedAt = ts;
      return { game: next, error: null };
    }

    return { game: state, error: 'unknown-intent' };
  }

  /* Host helper: skip an AFK speaker so the table never stalls. */
  function skipCurrentSpeaker(state, now) {
    if (!state || (state.phase !== 'describing' && state.phase !== 'tiebreak')) return state;
    const seat = currentSpeaker(state);
    if (seat < 0) return state;
    const next = clone(state);
    const ts = Number(now == null ? Date.now() : now);
    const p = next.players[seat];
    addMsg(next, {
      kind: 'sys',
      ts,
      en: `${seatDisplayName(p, 'en')} was skipped`,
      zh: `已跳过 ${seatDisplayName(p, 'zh')} 的发言`,
    });
    advanceSpeaker(next, ts);
    next.seq += 1;
    next.updatedAt = ts;
    return next;
  }

  /* Host helper: force tally votes if someone went AFK during voting. */
  function forceTallyVotes(state, now, rng) {
    if (!state || state.phase !== 'voting') return state;
    const next = clone(state);
    const ts = Number(now == null ? Date.now() : now);
    resolveVotes(next, ts, rng);
    next.seq += 1;
    next.updatedAt = ts;
    return next;
  }

  function newerGame(incoming, current) {
    if (!incoming || !isInt(incoming.match) || !isInt(incoming.seq)) return false;
    if (!current) return true;
    if (incoming.match !== current.match) return incoming.match > current.match;
    if ((incoming.epoch || 1) !== (current.epoch || 1)) return (incoming.epoch || 1) > (current.epoch || 1);
    return incoming.seq > current.seq;
  }

  return {
    SCHEMA,
    ROOM_RE,
    PID_RE,
    MIN_PLAYERS,
    MAX_PLAYERS,
    DEFAULT_TTL,
    HOST_GRACE,
    AVATARS,
    KEYS,
    makeRoomCode,
    makePid,
    normalizeRoomCode,
    roomLink,
    cleanAvatar,
    cleanName,
    cleanText,
    recommendedUndercovers,
    maxUndercovers,
    defaultSettings,
    cleanSettings,
    resolveRoleCounts,
    validRoom,
    newRoom,
    seatOf,
    hostPid,
    joinRecord,
    joinsOf,
    freeAvatar,
    reconcile,
    setSettings,
    kickSeat,
    handOver,
    nextHostSeat,
    beginMatch,
    returnToLobby,
    recordScores,
    startGame,
    currentSpeaker,
    aliveSeats,
    seatDisplayName,
    roleLabel,
    applyIntent,
    skipCurrentSpeaker,
    forceTallyVotes,
    newerGame,
  };
});
