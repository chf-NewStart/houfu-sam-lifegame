/* truco-engine.js — rules engine for the arcade's truco.exe cabinet.
   Brazilian-style bidding trick-taking game:
   · 40-card deck (A,2,3,4,5,6,7,J,Q,K × ♣♥♠♦ — no 8/9/10)
   · normal strength (high→low): 3 2 A K J Q 7 6 5 4
   · each round an indicator card is flipped; manilha = next rank in the cycle
     4→5→6→7→Q→J→K→A→2→3→(4). Any manilha-rank card beats every non-manilha card.
   · manilha vs manilha breaks by suit: ♣ > ♥ > ♠ > ♦
   · non-manilha ties kill the trick: cards are dead, nobody leads a win
     (documented house rule: the player who led the dead trick leads the next one)
   · bidding: each active player declares 0..handSize tricks; penalty = |bid − tricks|
   · score ≤ −5 → eliminated; game over when one active player remains
     (optional partnership mode pools bids, tricks, score, and elimination by team)
   · hand size starts at 1, +1 per round up to floor(39 / activePlayers), then −1 back
     to 1, and up again — forever. Blind rule: hand size 1 → nobody sees their own
     card (everyone sees the others'), and cards auto-play in turn order after bidding.
   UMD: browser → window.TrucoEngine, node → module.exports (for tests). */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.TrucoEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const RANK_CYCLE = ['4', '5', '6', '7', 'Q', 'J', 'K', 'A', '2', '3'];
  const STRENGTH = { '4': 0, '5': 1, '6': 2, '7': 3, 'Q': 4, 'J': 5, 'K': 6, 'A': 7, '2': 8, '3': 9 };
  const SUIT_KEYS = ['C', 'H', 'S', 'D'];
  const SUIT_CHARS = { C: '♣', H: '♥', S: '♠', D: '♦' };
  const SUIT_POWER = { C: 3, H: 2, S: 1, D: 0 };   // manilha tiebreak: ♣ > ♥ > ♠ > ♦
  const DECK_SIZE = 40;
  const CLUBS_ORDER = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const CLUBS_RANKS = [...RANK_CYCLE, '8', '9', '10'];
  const ELIMINATION_SCORE = -5;
  const STATE_VERSION = 1;

  function newDeck(rules = 'classic') {
    const deck = [];
    const ranks = rules === 'clubs' ? CLUBS_RANKS : RANK_CYCLE;
    for (const rank of ranks) for (const suit of SUIT_KEYS) deck.push({ rank, suit });
    // C and H distinguish black and red jokers on the wire. Neither has a suit.
    if (rules === 'clubs') deck.push({rank: 'X', suit: 'C'}, {rank: 'X', suit: 'H'});
    return deck;
  }

  function shuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor((rng ? rng : Math.random)() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function manilhaAfter(rank) {
    const i = RANK_CYCLE.indexOf(rank);
    return RANK_CYCLE[(i + 1) % RANK_CYCLE.length];
  }

  function isManilha(card, manilha) { return card.rank === manilha; }

  /* Sort key: manilha dominates (tier 1), suit breaks manilha ties.
     Non-manilha (tier 0) compares by rank strength only — equal ranks tie. */
  function cardKey(card, manilha) {
    if (card.rank === manilha) return [1, SUIT_POWER[card.suit]];
    return [0, STRENGTH[card.rank]];
  }

  /* -1/0/1 — 0 only for same-rank non-manilha (a dead tie). */
  function compareCards(a, b, manilha) {
    const ka = cardKey(a, manilha), kb = cardKey(b, manilha);
    if (ka[0] !== kb[0]) return ka[0] - kb[0];
    if (ka[1] !== kb[1]) return ka[1] - kb[1];
    return 0;
  }

  /* plays: [{player, card}] → { winner: player|-1, tie: bool }
     -1 means a dead trick (non-manilha tie at the top). */
  function trickWinner(plays, manilha) {
    if (!plays.length) return { winner: -1, tie: true };
    let best = 0, tie = false;
    for (let i = 1; i < plays.length; i++) {
      const c = compareCards(plays[i].card, plays[best].card, manilha);
      if (c > 0) { best = i; tie = false; }
      else if (c === 0) tie = true;
    }
    return { winner: tie ? -1 : plays[best].player, tie };
  }

  // Clubs house rules. Special cards and trump never set the suit to follow.
  function highCard(c) { return c.rank === 'A' || c.rank === 'X'; }
  function ordinarySuit(c) { return c.rank === '2' || highCard(c) || c.suit === 'C' ? null : c.suit; }
  function leadSuit(plays) {
    for (const {card} of plays) {
      const suit = ordinarySuit(card);
      if (suit) return suit;
    }
    return null;
  }
  function clubsPower(c) {
    if (highCard(c)) return 30;
    if (c.rank === '2') return 0;
    return (c.suit === 'C' ? 12 : 1) + CLUBS_ORDER.indexOf(c.rank);
  }
  function clubsWinner(plays) {
    const lead = leadSuit(plays);
    let winner = -1, best = 0;
    for (const {card, player} of plays) {
      const suit = ordinarySuit(card);
      if (suit && suit !== lead) continue;
      const value = clubsPower(card);
      // Strict comparison leaves the first high card in front. All twos score nothing.
      if (value > best) { best = value; winner = player; }
    }
    return { winner, tie: winner === -1 };
  }

  function maxHandSize(activeCount, rules = 'classic') {
    return Math.max(1, Math.floor((rules === 'clubs' ? 54 : DECK_SIZE - 1) / activeCount));
  }

  function cardId(card) { return card.rank + card.suit; }

  function normalizeTeams(numPlayers, teams) {
    if (teams == null) return null;
    if (!Array.isArray(teams) || teams.length !== numPlayers) {
      throw new Error('truco: teams must assign every player');
    }
    const ids = [];
    for (const id of teams) {
      if (!Number.isInteger(id) || id < 0) throw new Error('truco: invalid team id');
      if (!ids.includes(id)) ids.push(id);
    }
    if (ids.length < 2) throw new Error('truco: at least two teams required');
    const compact = teams.map(id => ids.indexOf(id));
    for (let id = 0; id < ids.length; id++) {
      if (compact.filter(t => t === id).length < 2) {
        throw new Error('truco: partnership teams need at least two players');
      }
    }
    return compact;
  }

  /* ── Game state machine ─────────────────────────────────────────────── */

  function newGame(numPlayers, rng, options) {
    if (!Number.isInteger(numPlayers) || numPlayers < 2 || numPlayers > 8) {
      throw new Error('truco: 2–8 players');
    }
    const rand = rng || Math.random;
    const opts = options || {};
    const rules = opts.rules ?? 'classic';
    if (!['classic', 'clubs'].includes(rules)) throw new Error('truco: unknown rules');
    const clubs = rules === 'clubs';
    const teamBySeat = normalizeTeams(numPlayers, opts.teams);
    const teamMode = !!teamBySeat;

    const game = {
      rules,
      numPlayers,
      teamMode,
      teamBySeat,
      teams: [],              // {id, seats:[], score, eliminated}
      players: [],            // {score, eliminated, team, hand:[], bid, tricks}
      dealer: -1,
      round: 0,
      handSize: 1,
      dir: 1,                 // hand-size zigzag direction: +1 rising, -1 falling
      indicator: null,
      manilha: null,
      phase: 'lobby',         // lobby | bidding | reveal | playing | roundEnd | over
      turn: -1,               // seat to bid / play next
      bids: [],
      trick: [],              // [{player, card}] cards on the table this trick
      trickLeader: -1,        // seat leading the current trick
      lastTrick: null,        // {winner, tie, plays:[...]} after each trick resolves
      winner: null,           // seat index, or 'draw' if everyone busts together
      winnerTeam: null,       // team index in partnership mode, or 'draw'
      history: [],
      log: [],
    };
    for (let i = 0; i < numPlayers; i++) {
      game.players.push({ score: 0, eliminated: false, team: teamMode ? teamBySeat[i] : null, hand: [], bid: null, tricks: 0 });
    }
    if (teamMode) {
      const count = Math.max.apply(null, teamBySeat) + 1;
      for (let id = 0; id < count; id++) {
        game.teams.push({ id, seats: [], score: 0, eliminated: false });
      }
      for (let seat = 0; seat < numPlayers; seat++) game.teams[teamBySeat[seat]].seats.push(seat);
    }

    game.activeSeats = function () {
      const seats = [];
      for (let i = 0; i < numPlayers; i++) if (!game.players[i].eliminated) seats.push(i);
      return seats;
    };

    game.nextActive = function (from) {
      for (let step = 1; step <= numPlayers; step++) {
        const s = (from + step) % numPlayers;
        if (!game.players[s].eliminated) return s;
      }
      return -1;
    };

    game.activeTeamIds = function () {
      if (!game.teamMode) return [];
      return game.teams.filter(team => !team.eliminated).map(team => team.id);
    };

    game.sameTeam = function (a, b) {
      return game.teamMode && a >= 0 && b >= 0 && game.teamBySeat[a] === game.teamBySeat[b];
    };

    game.maxHand = function () { return maxHandSize(game.activeSeats().length, rules); };
    game.isBlind = function () { return game.handSize === 1; };
    game.allHandsEmpty = function () {
      return game.activeSeats().every(s => game.players[s].hand.length === 0);
    };

    function say(msg) { game.log.push(msg); if (game.log.length > 200) game.log.shift(); }

    /* Round setup: bump hand size (zigzag), rotate dealer, deal, flip indicator. */
    game.startRound = function () {
      if (game.phase === 'over') return;
      game.round++;
      const max = game.maxHand();
      if (game.round > 1) {
        if (game.dir > 0) { game.handSize++; if (game.handSize >= max) game.dir = -1; }
        else { game.handSize--; if (game.handSize <= 1) game.dir = 1; }
      }
      if (game.handSize > max) { game.handSize = max; game.dir = -1; }
      if (game.handSize < 1) game.handSize = 1;

      if (game.dealer === -1) {
        const act = game.activeSeats();
        game.dealer = act[Math.floor(rand() * act.length)];
      } else {
        game.dealer = game.nextActive(game.dealer);
      }
      game.trickLeader = game.nextActive(game.dealer);   // leader bids first + leads trick 1
      game.turn = game.trickLeader;

      const deck = shuffle(newDeck(rules), rand);
      const act = game.activeSeats();
      let idx = 0;
      for (const s of act) {
        game.players[s].hand = deck.slice(idx, idx + game.handSize);
        idx += game.handSize;
      }
      game.indicator = clubs ? null : deck[idx];
      game.manilha = clubs ? null : manilhaAfter(game.indicator.rank);

      game.bids = new Array(numPlayers).fill(null);
      for (const s of act) { game.players[s].bid = null; game.players[s].tricks = 0; }
      game.trick = [];
      game.lastTrick = null;
      game.phase = 'bidding';
    };

    /* Bidding: seat declares 0..handSize. Advances turn; flips phase when done. */
    game.setBid = function (seat, count) {
      if (game.phase !== 'bidding') throw new Error('truco: not bidding');
      if (seat !== game.turn) throw new Error('truco: not your turn to bid');
      if (game.players[seat].eliminated) throw new Error('truco: eliminated player');
      if (!Number.isInteger(count) || count < 0 || count > game.handSize) {
        throw new Error('truco: bid out of range');
      }
      game.players[seat].bid = count;
      game.bids[seat] = count;
      const done = game.activeSeats().every(s => game.players[s].bid !== null);
      if (done) {
        game.turn = game.trickLeader;
        game.phase = game.isBlind() ? 'reveal' : 'playing';  // blind: auto-play next
      } else {
        game.turn = game.nextActive(game.turn);
      }
    };

    game.handIndexOf = function (seat, card) {
      const hand = game.players[seat].hand;
      for (let i = 0; i < hand.length; i++) {
        if (hand[i].rank === card.rank && hand[i].suit === card.suit) return i;
      }
      return -1;
    };

    /* Network play refers to cards by their stable rank+suit ID instead of a
       hand index, which can become stale after another state snapshot. */
    game.cardById = function (seat, id) {
      if (!Number.isInteger(seat) || seat < 0 || seat >= numPlayers || typeof id !== 'string') return null;
      return game.players[seat].hand.find(card => card && cardId(card) === id) || null;
    };

    game.canPlay = function (seat, card) {
      if (!game.players[seat] || !card || game.handIndexOf(seat, card) < 0) return false;
      if (!clubs || !ordinarySuit(card)) return true;
      const lead = leadSuit(game.trick);
      return !lead || card.suit === lead || !game.players[seat].hand.some(c => ordinarySuit(c) === lead);
    };

    function resultFor(plays) {
      return clubs ? clubsWinner(plays) : trickWinner(plays, game.manilha);
    }

    // Only the cards on the table and the acting player's own hand inform Aid.
    game.aidLeader = function () {
      return resultFor(game.trick).winner;
    };

    game.aidFor = function (seat, card) {
      if (game.phase !== 'playing' || seat !== game.turn || !game.trick.length ||
          !card || !game.cardById(seat, cardId(card))) return null;
      if (!game.canPlay(seat, card)) return 'illegal';
      const result = resultFor([...game.trick, { player: seat, card }]);
      if (result.winner === seat) return 'wins';
      // A low card under an existing tie doesn't itself tie for first.
      if (!clubs && result.tie && game.trick.every(p => compareCards(card, p.card, game.manilha) >= 0)) return 'tie';
      return 'loses';
    };

    /* Play a card into the current trick; auto-resolves when all seats played. */
    game.playCard = function (seat, card) {
      if (game.phase !== 'playing' && game.phase !== 'reveal') {
        throw new Error('truco: not in a play phase');
      }
      if (seat !== game.turn) throw new Error('truco: not your turn to play');
      const hi = game.handIndexOf(seat, card);
      if (hi === -1) throw new Error('truco: card not in hand');
      if (!game.canPlay(seat, card)) throw new Error('truco: follow suit');
      game.players[seat].hand.splice(hi, 1);
      game.trick.push({ player: seat, card });

      if (game.trick.length >= game.activeSeats().length) {
        game.resolveTrick();
      } else {
        game.turn = game.nextActive(game.turn);
      }
    };

    game.resolveTrick = function () {
      const res = resultFor(game.trick);
      if (res.winner >= 0) {
        game.players[res.winner].tricks++;
        game.trickLeader = res.winner;      // winner leads the next trick
      }
      /* dead trick: nobody wins; the leader who led it leads again (house rule) */
      game.lastTrick = { winner: res.winner, tie: res.tie, plays: game.trick.slice() };
      game.trick = [];
      if (game.allHandsEmpty()) {
        game.phase = 'roundEnd';
      } else {
        game.phase = 'playing';
        game.turn = game.trickLeader;
      }
      return game.lastTrick;
    };

    /* Round scoring: free-for-all applies |bid − tricks| per player.
       Partnership mode pools both partners' bids and tricks, applies one shared
       penalty, and eliminates/wins as a team. */
    game.finishRound = function () {
      if (game.phase !== 'roundEnd') throw new Error('truco: round not finished');
      if (game.teamMode) {
        const teamPenalties = {}, teamBids = {}, teamTricks = {}, eliminatedTeams = [];
        const roundTeams = game.activeTeamIds();
        for (const id of roundTeams) {
          const team = game.teams[id];
          const bid = team.seats.reduce((sum, s) => sum + (game.players[s].bid || 0), 0);
          const tricks = team.seats.reduce((sum, s) => sum + game.players[s].tricks, 0);
          const pen = Math.abs(bid - tricks);
          team.score -= pen;
          teamBids[id] = bid;
          teamTricks[id] = tricks;
          teamPenalties[id] = pen;
          for (const s of team.seats) game.players[s].score = team.score;
          if (team.score <= ELIMINATION_SCORE) {
            team.eliminated = true;
            eliminatedTeams.push(id);
            for (const s of team.seats) game.players[s].eliminated = true;
          }
        }
        game.history.push({
          round: game.round,
          handSize: game.handSize,
          indicator: game.indicator,
          manilha: game.manilha,
          bids: game.players.map(p => p.bid),
          tricks: game.players.map(p => p.tricks),
          scores: game.players.map(p => p.score),
          eliminated: eliminatedTeams.flatMap(id => game.teams[id].seats),
          teamBids,
          teamTricks,
          teamPenalties,
          teamScores: game.teams.map(team => team.score),
          eliminatedTeams: eliminatedTeams.slice(),
        });
        const activeTeams = game.activeTeamIds();
        if (activeTeams.length === 1) {
          game.winnerTeam = activeTeams[0];
          game.winner = 'team:' + activeTeams[0];
          game.phase = 'over';
        } else if (activeTeams.length === 0) {
          game.winnerTeam = 'draw';
          game.winner = 'draw';
          game.phase = 'over';
        } else {
          game.phase = 'lobby';
        }
        return {
          penalties: {}, teamPenalties, teamBids, teamTricks,
          eliminated: eliminatedTeams.flatMap(id => game.teams[id].seats),
          eliminatedTeams,
          over: game.phase === 'over', winner: game.winner, winnerTeam: game.winnerTeam,
        };
      }
      const penalties = {}, eliminatedNow = [];
      for (const s of game.activeSeats()) {
        const p = game.players[s];
        const pen = Math.abs((p.bid || 0) - p.tricks);
        p.score -= pen;
        penalties[s] = pen;
        if (p.score <= ELIMINATION_SCORE) { p.eliminated = true; eliminatedNow.push(s); }
      }
      game.history.push({
        round: game.round,
        handSize: game.handSize,
        indicator: game.indicator,
        manilha: game.manilha,
        bids: game.players.map(p => p.bid),
        tricks: game.players.map(p => p.tricks),
        scores: game.players.map(p => p.score),
        eliminated: eliminatedNow.slice(),
      });
      const act = game.activeSeats();
      if (act.length === 1) { game.winner = act[0]; game.phase = 'over'; }
      else if (act.length === 0) { game.winner = 'draw'; game.phase = 'over'; }
      else { game.phase = 'lobby'; }
      return { penalties, eliminated: eliminatedNow, over: game.phase === 'over', winner: game.winner };
    };

    /* ── CPU heuristics (legal always, decent usually) ──────────────────── */

    function clubsBid(seat) {
      const active = game.activeSeats();
      if (game.isBlind()) {
        // Try every unseen card in our seat, in actual play order. Don't read our own.
        const visible = new Set(active.filter(s => s !== seat).map(s => cardId(game.players[s].hand[0])));
        const possible = newDeck(rules).filter(c => !visible.has(cardId(c)));
        const wins = possible.filter(candidate => {
          const plays = [];
          let s = game.trickLeader;
          for (let i = 0; i < active.length; i++, s = game.nextActive(s)) {
            plays.push({player: s, card: s === seat ? candidate : game.players[s].hand[0]});
          }
          return clubsWinner(plays).winner === seat;
        });
        return wins.length > 0.45 * possible.length ? 1 : 0;
      }
      let expected = 0;
      for (const c of game.players[seat].hand) {
        const v = CLUBS_ORDER.indexOf(c.rank) / 10;
        if (highCard(c)) expected += 0.9;
        else if (c.rank !== '2') expected += c.suit === 'C' ? 0.35 + 0.4 * v : (0.05 + 0.4 * v * v) * 2 / active.length;
      }
      return Math.round(expected);
    }

    function clubsChoice(seat, hand) {
      const legal = hand.filter(c => game.canPlay(seat, c)).sort((a, b) => clubsPower(a) - clubsPower(b));
      const ours = s => s === seat || game.sameTeam(seat, s);
      const need = game.players.reduce((sum, p, s) => ours(s) ? sum + p.bid - p.tricks : sum, 0) > 0;
      if (!game.trick.length) return need ? legal[legal.length - 1] : legal[0];
      const current = clubsWinner(game.trick).winner;
      const result = card => clubsWinner([...game.trick, { player: seat, card }]).winner;
      if (!need) return legal.slice().reverse().find(c => !ours(result(c))) || legal[0];
      if (ours(current)) {
        const keep = legal.find(c => result(c) === current);
        if (keep) return keep;
      }
      return legal.find(c => ours(result(c))) || legal[0];
    }

    game.cpuBid = function (seat) {
      if (clubs) return clubsBid(seat);
      const n = game.handSize;
      if (game.isBlind()) {
        /* Own card is hidden. Estimate from the others' visible single cards. */
        const others = game.activeSeats().filter(s => s !== seat);
        const vis = others.map(s => game.players[s].hand[0]).filter(Boolean);
        if (vis.some(c => c.rank === game.manilha)) return 0;   // someone else shows a manilha
        const pM = 4 / (DECK_SIZE - 1 - vis.length);            // own card is a manilha?
        let pBeat = 1;                                          // beat every visible card
        for (const c of vis) pBeat *= (9 - STRENGTH[c.rank]) / 10;
        const pWin = pM + (1 - pM) * pBeat;
        return pWin > 0.45 ? 1 : 0;
      }
      let exp = 0;
      for (const c of game.players[seat].hand) {
        if (c.rank === game.manilha) exp += 0.9;
        else if (STRENGTH[c.rank] >= 6) exp += 0.45;
        else if (STRENGTH[c.rank] >= 3) exp += 0.2;
        else exp += 0.05;
      }
      exp *= 2 / game.numPlayers;                               // more seats → fewer tricks each
      return Math.max(0, Math.min(n, Math.round(exp)));
    };

    game.cpuChooseCard = function (seat) {
      const hand = game.players[seat].hand;
      if (!hand.length) throw new Error('truco: empty hand');
      if (clubs) return clubsChoice(seat, hand);
      if (game.trick.length === 0) {
        /* Lead the strongest card. */
        let bi = 0;
        for (let i = 1; i < hand.length; i++) {
          if (compareCards(hand[i], hand[bi], game.manilha) > 0) bi = i;
        }
        return hand[bi];
      }
      if (game.teamMode) {
        const weakestFirst = hand.map((card, index) => ({ card, index })).sort((a, b) => {
          const cmp = compareCards(a.card, b.card, game.manilha);
          return cmp || a.index - b.index;
        });
        const current = trickWinner(game.trick, game.manilha);
        if (current.winner >= 0 && game.sameTeam(current.winner, seat)) {
          const preservesPartner = weakestFirst.find(({ card }) => {
            const result = trickWinner(game.trick.concat({ player: seat, card }), game.manilha);
            return result.winner === current.winner;
          });
          if (preservesPartner) return preservesPartner.card;
        }
        const winsForTeam = weakestFirst.find(({ card }) => {
          const result = trickWinner(game.trick.concat({ player: seat, card }), game.manilha);
          return result.winner >= 0 && game.sameTeam(result.winner, seat);
        });
        return (winsForTeam || weakestFirst[0]).card;
      }
      /* Follow: beat the current best as cheaply as possible, else dump lowest. */
      let bi = 0;
      for (let i = 1; i < game.trick.length; i++) {
        const c = compareCards(game.trick[i].card, game.trick[bi].card, game.manilha);
        if (c > 0 || (c === 0 && game.trick[i].player < game.trick[bi].player)) bi = i;
      }
      const best = game.trick[bi].card;
      let winner = -1, dump = 0;
      for (let i = 0; i < hand.length; i++) {
        if (compareCards(hand[i], best, game.manilha) > 0) {
          if (winner === -1 || compareCards(hand[i], hand[winner], game.manilha) < 0) winner = i;
        }
        if (compareCards(hand[i], hand[dump], game.manilha) < 0) dump = i;
      }
      return hand[winner === -1 ? dump : winner];
    };

    return game;
  }

  const STATE_KEYS = [
    'numPlayers', 'teamMode', 'teamBySeat', 'teams', 'players', 'dealer', 'round',
    'handSize', 'dir', 'indicator', 'manilha', 'phase', 'turn', 'bids', 'trick',
    'trickLeader', 'lastTrick', 'winner', 'winnerTeam', 'history', 'log',
  ];

  function jsonClone(value) { return value == null ? value : JSON.parse(JSON.stringify(value)); }
  function validCardShape(card, clubs = false) {
    if (!card || !SUIT_KEYS.includes(card.suit)) return false;
    if (clubs && card.rank === 'X') return card.suit === 'C' || card.suit === 'H';
    return (clubs ? CLUBS_RANKS : RANK_CYCLE).includes(card.rank);
  }

  /* Plain-data boundary used by online rooms and host-session recovery. */
  function exportState(game) {
    if (!game || !Number.isInteger(game.numPlayers)) throw new Error('truco: invalid game state');
    const state = { version: STATE_VERSION };
    if (game.rules === 'clubs') state.rules = game.rules;
    for (const key of STATE_KEYS) state[key] = jsonClone(game[key]);
    return state;
  }

  /* Rebuild a closure-backed game from an authoritative snapshot. Projected
     client views intentionally use a lighter hydrate helper because their
     hidden cards are null and must never be allowed to mutate the game. */
  function restoreGame(snapshot, rng) {
    if (!snapshot || Number(snapshot.version) !== STATE_VERSION) throw new Error('truco: unsupported state version');
    const numPlayers = Number(snapshot.numPlayers);
    if (!Number.isInteger(numPlayers) || numPlayers < 2 || numPlayers > 8) throw new Error('truco: invalid state players');
    if (!Array.isArray(snapshot.players) || snapshot.players.length !== numPlayers) throw new Error('truco: invalid state player list');
    const phases = ['lobby', 'bidding', 'reveal', 'playing', 'roundEnd', 'over'];
    if (!phases.includes(snapshot.phase)) throw new Error('truco: invalid state phase');
    if (!Number.isInteger(snapshot.round) || snapshot.round < 0 || !Number.isInteger(snapshot.handSize) || snapshot.handSize < 1) {
      throw new Error('truco: invalid state round');
    }
    const clubs = snapshot.rules === 'clubs';
    for (const player of snapshot.players) {
      if (!player || !Array.isArray(player.hand) || player.hand.some(card => !validCardShape(card, clubs))) {
        throw new Error('truco: invalid state hand');
      }
    }
    if (snapshot.indicator != null && !validCardShape(snapshot.indicator)) throw new Error('truco: invalid state indicator');
    if (clubs && (snapshot.indicator != null || snapshot.manilha != null)) throw new Error('truco: unexpected indicator');
    for (const plays of [snapshot.trick, snapshot.lastTrick?.plays ?? []]) {
      if (!Array.isArray(plays) || plays.some(play => !validCardShape(play?.card, clubs))) throw new Error('truco: invalid trick');
    }
    const options = { rules: snapshot.rules, teams: snapshot.teamMode ? snapshot.teamBySeat : null };
    const game = newGame(numPlayers, rng, options);
    for (const key of STATE_KEYS) game[key] = jsonClone(snapshot[key]);
    return game;
  }

  return {
    RANK_CYCLE, STRENGTH, SUIT_KEYS, SUIT_CHARS, SUIT_POWER,
    DECK_SIZE, ELIMINATION_SCORE, STATE_VERSION,
    newDeck, shuffle, manilhaAfter, isManilha, cardKey, compareCards,
    trickWinner, leadSuit, clubsWinner, clubsPower, maxHandSize, cardId, newGame, exportState, restoreGame,
  };
});
