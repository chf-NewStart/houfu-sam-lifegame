// SilRo • deterministic rules shared by the table, bot and practice hints.
(function (root) {
  'use strict';

  const TARGET = 15;
  const RULES = 6;
  // The deck is part of the deal, never a switch on an in-progress board.
  const CROSSROADS_V1 = 7;
  const CROSSROADS_V2 = 8;
  const CROSSROADS = 9;
  const LIMIT = 10;
  const GOLD = 5;
  const zero = () => [0, 0, 0, 0, 0, 0];
  const sum = values => values.reduce((total, value) => total + value, 0);

  // Each design has one price per port. Rotate all five prices along with
  // the permanent discount so every gem has equal supply and demand.
  // [points, cost in the discount color, then in the other four colors]
  const designs = [
    [
      [0, 1, 1, 0, 1, 0],
      [0, 0, 0, 1, 1, 1],
      [0, 0, 2, 1, 0, 0],
      [0, 0, 0, 0, 2, 2],
      [0, 1, 0, 2, 0, 1],
      [1, 0, 1, 1, 2, 1],
      [1, 1, 0, 3, 1, 0]
    ],
    [
      [1, 1, 2, 0, 1, 2],
      [2, 0, 3, 2, 0, 1],
      [2, 2, 0, 1, 3, 1],
      [3, 0, 2, 0, 4, 1],
      [3, 1, 3, 2, 0, 2]
    ],
    [
      [3, 2, 3, 2, 0, 1],
      [4, 0, 1, 5, 0, 3],
      [4, 1, 4, 3, 2, 0],
      [5, 2, 0, 2, 6, 1]
    ]
  ];

  // New top-tier deals reward building discounts or securing a scarce good.
  // Keep the same four families, art, rotations and shuffle for old records.
  const tierThree = [
    [3, 2, 4, 3, 0, 1],
    [4, 0, 0, 6, 0, 2],
    [4, 1, 4, 4, 1, 0],
    [5, 1, 0, 3, 5, 2]
  ];

  // Version 5 mixes the price examples on the supplied table with SilRo's
  // existing designs. Concentrated prices make bank size, discounts and Silk
  // matter. Keep card identities and the shuffle stable across versions.
  const practicePrices = [
    [
      designs[0][0], designs[0][1],
      [0, 0, 0, 0, 2, 1],
      [0, 0, 2, 0, 2, 0],
      [0, 0, 0, 0, 3, 0],
      designs[0][5], designs[0][6]
    ],
    [
      [1, 2, 3, 0, 3, 0],
      [2, 0, 5, 0, 0, 0],
      [2, 0, 0, 1, 4, 2],
      designs[1][3], designs[1][4]
    ],
    [
      [3, 0, 3, 3, 5, 3],
      [4, 0, 0, 0, 0, 7],
      tierThree[2],
      [5, 3, 0, 0, 0, 7]
    ]
  ];

  // The photographed set. Columns after points are the discount colors
  // white, blue, green, red and black. Each price uses those five positions
  // in the same order (Porcelain, Glass, Tea, Spices, Gem). Explicit prices
  // preserve the uneven color pairings within a family.
  const tablePrices = [
    [
      [0, '00021', '10002', '21000', '02100', '00210'],
      [0, '01111', '10111', '11011', '11101', '11110'],
      [0, '01211', '10121', '11012', '21101', '12110'],
      [0, '02002', '00202', '02020', '20020', '20200'],
      [0, '03000', '00003', '00030', '30000', '00300'],
      [0, '31001', '01310', '13100', '10013', '00131'],
      [1, '00400', '00040', '00004', '40000', '04000'],
      [0, '02201', '10220', '01022', '20102', '22010']
    ],
    [
      [1, '23030', '02303', '30230', '03023', '30302'],
      [2, '00050', '05000', '00500', '00005', '50000'],
      [2, '00142', '20014', '42001', '14200', '01420'],
      [2, '00053', '53000', '05300', '30005', '00530'],
      [3, '60000', '06000', '00600', '00060', '00006'],
      [1, '00322', '02230', '23002', '20023', '32200']
    ],
    [
      [3, '03353', '30335', '53033', '35303', '33530'],
      [4, '00007', '70000', '07000', '00700', '00070'],
      [4, '30036', '63003', '36300', '03630', '00363'],
      [5, '30007', '73000', '07300', '00730', '00073']
    ]
  ];

  // Each row starts with the reward, then a price relative to the discount
  // it gives. Rotate once for each trading good to distribute demand equally.
  // Every purchase needs at least two kinds of goods before discounts.
  // Freeze version 7 for saved games, replays, retries and existing rooms.
  const crossroadsV1 = [
    [
      [0, 1,2,0,0,0], [0, 2,0,0,1,0], [0, 1,1,0,2,0], [0, 0,0,1,1,2],
      [0, 1,0,2,1,0], [0, 0,0,1,0,3], [1, 2,0,0,0,4], [1, 0,1,3,0,3]
    ],
    [
      [1, 0,0,4,3,0], [1, 2,1,2,0,2], [2, 0,4,0,0,4],
      [2, 2,1,3,0,3], [2, 0,3,0,4,2], [3, 2,0,0,2,6]
    ],
    [
      [3, 0,4,2,5,0], [4, 2,0,6,0,4], [4, 0,5,0,3,5], [5, 3,4,4,3,0]
    ]
  ];

  // Version 8 keeps the rewards. The one-point tea family needs one less
  // good, and the largest purchases rely more on concentrated discounts.
  const crossroadsV2 = [
    [
      [0, 1,2,0,0,0], [0, 2,0,0,1,0], [0, 1,1,0,2,0], [0, 0,0,1,1,2],
      [0, 1,0,2,1,0], [0, 0,0,1,0,3], [1, 1,0,0,0,4], [1, 0,4,0,0,3]
    ],
    [
      [1, 0,0,3,0,3], [1, 2,1,2,0,2], [2, 0,2,0,0,5],
      [2, 3,1,0,0,4], [2, 0,1,0,5,2], [3, 2,0,0,2,6]
    ],
    [
      [3, 0,4,2,5,0], [4, 2,0,6,0,3],
      [4, 0,5,0,3,5], [5, 1,0,7,0,3]
    ]
  ];

  // Version 9 reduces the five p07 cards from 4 + 3 to 4 + 2.
  // Keep the previous table intact for existing rooms, retries and replays.
  const crossroads = [
    crossroadsV2[0].map((price, index) => index === 7 ? [1, 0,4,0,0,2] : price),
    ...crossroadsV2.slice(1)
  ];
  const betaDecks = new Map([
    [CROSSROADS_V1, crossroadsV1],
    [CROSSROADS_V2, crossroadsV2],
    [CROSSROADS, crossroads]
  ]);
  const isCrossroads = rules => betaDecks.has(rules);

  // Deal one of each family. Keep the original family indexes and shuffle
  // order so earlier games can be reviewed with their original portraits.
  const routes = [
    [[4, 4, 0, 0, 0], ['Lian', 'Dara', 'Safiya', 'Bo', 'Roya']],
    [[3, 3, 3, 0, 0], ['Arman', 'Jia', 'Wei', 'Zahra', 'Timur']],
    [[3, 0, 3, 0, 3], ['Mei', 'Leila', 'Amir', 'Farid', 'Yue']]
  ];
  const legacyCosts = [[2, 1, 0, 2, 0], [3, 0, 2, 1, 0], [4, 2, 0, 0, 1]];

  function rotate(cost, offset) {
    return cost.slice(5 - offset).concat(cost.slice(0, 5 - offset));
  }

  // Every price + bonus combination owns one illustration. Keep the indexes
  // stable because older games can be reviewed after an app update.
  const artwork = [
    [12,13,14,15,16, 17,18,19,20,21, 22,23,24,25,26, 27,28,29,30,31, 32,33,34,35,36, 37,38,39,40,41, 42,9,11,8,10, 80,81,82,83,84],
    [43,44,45,46,47, 48,49,50,51,52, 53,54,55,56,57, 58,59,60,61,62, 63,4,5,6,7, 85,86,87,88,89],
    [64,65,66,67,68, 69,70,71,72,73, 74,75,76,77,78, 79,0,1,2,3]
  ];

  function create(seed = Math.floor(Math.random() * 2 ** 32), first = 0, rules = RULES, count = 2) {
    if (!Number.isInteger(count) || count < 2 || count > 4) throw new Error('Invalid player count');
    if (!Number.isInteger(first) || first < 0 || first >= count) throw new Error('Invalid starting seat');
    let rng = seed >>> 0;
    function shuffle(items) {
      for (let i = items.length - 1; i > 0; i--) {
        rng = (Math.imul(1664525, rng) + 1013904223) >>> 0;
        const j = Math.floor(rng / 2 ** 32 * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
      }
      return items;
    }

    const beta = betaDecks.get(rules);
    const decks = designs.map((patterns, level) => {
      const cards = [];
      const prices = beta ? beta[level] :
        rules >= 6 ? tablePrices[level] : rules >= 5 ? practicePrices[level] :
        level === 2 && rules >= 4 ? tierThree : patterns;
      prices.forEach(([points, ...price], pattern) => {
        for (let bonus = 0; bonus < 5; bonus++) {
          cards.push({
            id: 'p' + level + pattern + bonus, tier: level + 1,
            bonus, points, cost: prices === tablePrices[level] ? Array.from(price[bonus], Number) : rotate(price, bonus),
            art: artwork[level][5*pattern + bonus]
          });
        }
      });
      shuffle(cards);
      // Consume the three draws used by the original four-picture shuffle.
      // The next tier and patron deal must stay identical for saved replays.
      if (rules < 6) shuffle([0, 1, 2, 3]);
      return cards;
    });
    const rows = decks.map(deck => Array.from({length: 4}, () => deck.pop()));
    const charters = [];
    const charterDeck = [];
    // The ten photographed patrons are the five adjacent pairs and five
    // adjacent triples. Deal from one shuffled pool and set the rest aside.
    const families = rules >= 6 ? routes.slice(0, 2) : routes;
    for (const [family, [cost, names]] of families.entries()) {
      const price = rules === 1 ? legacyCosts[family] : cost;
      const group = names.map((name, index) => ({
        id: 'r' + (family + 2) + index, name, points: rules === 1 ? family + 2 : 3,
        cost: rotate(price, index), art: family * 5 + index
      }));
      if (rules < 6) charters.push(shuffle(group).pop());
      charterDeck.push(...group);
    }
    shuffle(charterDeck);
    while (charters.length < count + 1) charters.push(charterDeck.pop());
    if (rules >= 6) charterDeck.length = 0;

    const supply = [4, 5, 7][count - 2];
    const player = () => ({
      tokens: zero(), bonus: [0, 0, 0, 0, 0], score: 0,
      reserved: [], bought: [], charters: []
    });
    return {
      // Legacy deals can include entire rounds played after someone reached 15.
      seed: seed >>> 0, rules, target: rules < 3 ? 16 : TARGET, first, turn: first, round: 1, ply: 0,
      bank: Array(GOLD).fill(supply).concat(5), players: Array.from({length: count}, player),
      rows, decks, charters, charterDeck, over: false, winner: null, winners: []
    };
  }

  // Pay with discounts first, matching tokens second and wild gold last.
  function payment(player, card) {
    const paid = zero();
    for (let i = 0; i < GOLD; i++) {
      const due = Math.max(0, card.cost[i] - player.bonus[i]);
      paid[i] = Math.min(due, player.tokens[i]);
      paid[GOLD] += due - paid[i];
      if (paid[GOLD] > player.tokens[GOLD]) return null;
    }
    return paid;
  }

  function addTakes(actions, bank) {
    const colors = [];
    for (let i = 0; i < GOLD; i++) {
      if (bank[i] > 0) colors.push(i);
      if (bank[i] >= 4) {
        const take = zero();
        take[i] = 2;
        actions.push({type: 'take', take});
      }
    }
    if (colors.length === 0) return;
    if (colors.length <= 3) {
      const take = zero();
      for (const i of colors) take[i] = 1;
      actions.push({type: 'take', take});
      return;
    }
    for (let a = 0; a < colors.length - 2; a++) {
      for (let b = a + 1; b < colors.length - 1; b++) {
        for (let c = b + 1; c < colors.length; c++) {
          const take = zero();
          take[colors[a]] = take[colors[b]] = take[colors[c]] = 1;
          actions.push({type: 'take', take});
        }
      }
    }
  }

  function moves(state) {
    if (state.over) return [];
    const actions = [];
    const player = state.players[state.turn];
    const space = player.reserved.length < 3;
    addTakes(actions, state.bank);
    for (let row = 0; row < state.rows.length; row++) {
      if (space && state.decks[row].length) actions.push({type: 'blind', tier: row + 1});
      for (const card of state.rows[row]) {
        if (!card) continue;
        if (space) actions.push({type: 'reserve', id: card.id});
        if (payment(player, card)) actions.push({type: 'buy', id: card.id});
      }
    }
    for (const card of player.reserved) {
      if (payment(player, card)) actions.push({type: 'buy', id: card.id});
    }
    return actions.length ? actions : [{type: 'pass'}];
  }

  function validTokens(tokens) {
    if (!Array.isArray(tokens) || tokens.length !== 6) return false;
    for (const n of tokens) if (!Number.isInteger(n) || n < 0) return false;
    return true;
  }

  function validTake(bank, take) {
    if (!validTokens(take) || take[GOLD] !== 0) return false;
    let colors = 0, singles = 0, doubles = 0;
    for (let i = 0; i < GOLD; i++) {
      if (bank[i]) colors++;
      if (take[i] > bank[i] || take[i] > 2) return false;
      if (take[i] === 2) {
        if (bank[i] < 4) return false;
        doubles++;
      } else if (take[i]) singles++;
    }
    return doubles ? doubles === 1 && !singles : singles > 0 && singles === Math.min(colors, 3);
  }

  function gain(state, action) {
    if (action.type === 'take') return action.take;
    const added = zero();
    if (['reserve', 'blind'].includes(action.type) && state.bank[GOLD]) added[GOLD] = 1;
    return added;
  }

  // Enumerate distinct sets to give back, independent of selection order.
  function discards(state, action) {
    const added = gain(state, action);
    const hand = state.players[state.turn].tokens.map((n, i) => n + added[i]);
    const required = sum(hand) - LIMIT;
    if (required <= 0) return [zero()];
    const options = [], give = zero();
    function visit(start, left) {
      if (!left) {
        options.push(give.slice());
        return;
      }
      for (let i = start; i <= GOLD; i++) {
        if (give[i] < hand[i]) {
          give[i]++;
          visit(i, left - 1);
          give[i]--;
        }
      }
    }
    visit(0, required);
    return options;
  }

  function settle(state, player, added, paid, give = zero()) {
    const overflow = Math.max(0, sum(player.tokens) + sum(added) - LIMIT);
    if (!validTokens(give) || sum(give) !== overflow) throw new Error('Wrong number of returns');
    for (let i = 0; i <= GOLD; i++) {
      const delta = added[i] - paid[i] - give[i];
      if (player.tokens[i] + delta < 0) throw new Error('Cannot return unheld tokens');
      player.tokens[i] += delta;
      state.bank[i] -= delta;
    }
  }

  function eligiblePatrons(state, action) {
    if (state.rules < 6 || state.over) return [];
    const player = state.players[state.turn];
    const purchase = action.type === 'buy' &&
      (player.reserved.find(c => c.id === action.id) || state.rows.flat().find(c => c?.id === action.id));
    return state.charters.filter(c => c.cost.every((n,i) =>
      n <= player.bonus[i] + Number(purchase?.bonus === i)));
  }

  function resolveCharter(state, player, choice) {
    let best = -1;
    for (let i = 0; i < state.charters.length; i++) {
      const charter = state.charters[i];
      if (choice !== undefined && charter.id !== choice) continue;
      if (best !== -1 && charter.points <= state.charters[best].points) continue;
      if (charter.cost.every((n, color) => n <= player.bonus[color])) best = i;
    }
    if (choice !== undefined && (state.rules < 6 || best === -1)) throw new Error('Invalid patron');
    if (best === -1) return;
    const award = state.charters[best];
    player.score += award.points;
    player.charters = player.charters.concat(award);
    state.charters = state.charters.slice();
    if (state.rules < 6 && state.charterDeck.length) {
      state.charterDeck = state.charterDeck.slice();
      state.charters[best] = state.charterDeck.pop();
    } else {
      state.charters.splice(best, 1);
    }
  }

  function endGame(state) {
    const seats = state.players.map((_, i) => i);
    const high = Math.max(...state.players.map(p => p.score));
    const leaders = seats.filter(i => state.players[i].score === high);
    const fewest = Math.min(...leaders.map(i => state.players[i].bought.length));
    state.winners = leaders.filter(i => state.players[i].bought.length === fewest);
    state.winner = state.winners.length === 1 ? state.winners[0] : -1;
    state.over = true;
  }

  // A turn shares unchanged branches with the parent snapshot. This makes
  // undo and lookahead inexpensive even when a full deck remains.
  function apply(state, action) {
    if (state.over) throw new Error('Game over');
    const {type, id, tier} = action;
    const seat = state.turn;
    const prev = state.players[seat];
    const player = {...prev, tokens: prev.tokens.slice()};
    const next = {...state, players: state.players.slice(), bank: state.bank.slice()};
    next.players[seat] = player;
    let paid = zero();

    if (type === 'take') {
      if (!validTake(state.bank, action.take)) throw new Error('Invalid token selection');
    } else if (type === 'pass') {
      if (moves(state)[0].type !== 'pass') throw new Error('Moves available');
    } else if (type === 'reserve' || type === 'blind' || type === 'buy') {
      if (type !== 'buy' && player.reserved.length >= 3) throw new Error('Reserve full');
      let card;
      const reserved = type === 'buy' ? player.reserved.findIndex(c => c.id === id) : -1;
      if (reserved !== -1) {
        player.reserved = player.reserved.slice();
        [card] = player.reserved.splice(reserved, 1);
        if (card.blind) {
          card = {...card};
          delete card.blind;
        }
      } else {
        let row, column;
        if (type === 'blind') {
          if (!Number.isInteger(tier) || !state.decks[tier - 1]?.length) throw new Error('No card to draw');
          row = tier - 1;
        } else {
          row = state.rows.findIndex(cards => {
            column = cards.findIndex(c => c && c.id === id);
            return column !== -1;
          });
          if (row === -1) throw new Error('No such market card');
        }
        next.decks = state.decks.slice();
        next.decks[row] = state.decks[row].slice();
        const drawn = next.decks[row].pop();
        if (type === 'blind') {
          card = {...drawn, blind: true};
        } else {
          card = state.rows[row][column];
          next.rows = state.rows.slice();
          next.rows[row] = state.rows[row].slice();
          next.rows[row][column] = drawn || null;
        }
      }
      if (type === 'buy') {
        paid = payment(player, card);
        if (!paid) throw new Error('Insufficient tokens');
        player.bought = player.bought.concat(card);
        player.bonus = player.bonus.slice();
        player.bonus[card.bonus]++;
        player.score += card.points;
      } else {
        player.reserved = player.reserved.concat(card);
      }
    } else {
      throw new Error('Unknown action');
    }

    settle(next, player, gain(state, action), paid, action.give);
    resolveCharter(next, player, action.patron);
    next.ply++;
    next.turn = (seat + 1) % next.players.length;
    if (next.turn === next.first) {
      if (next.players.some(p => p.score >= next.target)) endGame(next);
      else next.round++;
    }
    return next;
  }

  const api = {TARGET, RULES, CROSSROADS_V1, CROSSROADS_V2, CROSSROADS, isCrossroads, create, payment, moves, discards, apply, eligiblePatrons};
  root.SilRo = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
