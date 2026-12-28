// Compare two plans in the position the player actually saw. Hide refills,
// undealt patrons and the other player's hand before considering either one.
(function (root) {
  'use strict';
  const game = typeof module === 'object' && module.exports ? require('./engine.js') : root.Aurelia;
  const hidden = {blind:true};
  const points = n => n + (n === 1 ? ' point' : ' points');
  const missing = (card, bonus, tokens) => Math.max(0,
    card.cost.reduce((n, cost, i) => n + Math.max(0, cost - bonus[i] - (tokens?.[i] || 0)), 0) - (tokens?.[5] || 0));

  function award(player, patrons, card) {
    const bonus = player.bonus.slice();
    if (card) bonus[card.bonus]++;
    const eligible = patrons.filter(c => !missing(c, bonus));
    return eligible.sort((a,b) => b.points - a.points)[0];
  }

  // Count the best immediately affordable purchase, including any earned patron.
  function purchases(player, cards, patrons) {
    return cards.filter(c => game.payment(player, c)).map(c => {
      const patron = award(player, patrons, c);
      return {card:c, points:c.points + (patron?.points || 0), patron};
    }).sort((a,b) => b.points - a.points);
  }

  function preview(state, action) {
    const side = state.turn;
    const players = state.players.map((p, i) => i === side ? p :
      {...p, reserved:p.reserved.map(c => c.blind ? hidden : c)});
    const decks = [[], [], []];
    if (action.type === 'blind') decks[action.tier-1].push(hidden);
    const after = game.apply({...state, players, decks, charterDeck:[]}, action);
    const me = after.players[side];
    const board = after.rows.flat().filter(Boolean);
    const cards = board.concat(me.reserved.filter(c => c.cost));
    const buy = purchases(me, cards, after.charters);
    const pending = (state.first - side - 1 + players.length) % players.length;
    const finish = after.players.some(p => p.score >= state.target);
    const threats = [];
    for (let step = 1; step < players.length; step++) {
      if (finish && step > pending) break;
      const seat = (side + step) % players.length;
      const rival = after.players[seat];
      const replies = purchases(rival, board.concat(rival.reserved.filter(c => !c.blind)), after.charters);
      const gain = Math.max(replies[0]?.points || 0, award(rival, after.charters)?.points || 0);
      threats.push({seat, gain, score: rival.score + gain, later: step <= pending});
    }
    return {me, cards, buy, threats, pending, finish, over:after.over, winner:after.winner, winners:after.winners};
  }

  // Measure both incremental discounts against the same prices. Spending
  // tokens and permanent reductions are different effects.
  function compareDiscounts(state, leftId, rightId) {
    const me = state.players[state.turn];
    const cards = state.rows.flat().filter(Boolean).concat(me.reserved);
    const left = cards.find(c => c.id === leftId), right = cards.find(c => c.id === rightId);
    if (!left || !right || (left.points && right.points)) return '';
    const colors = ['Porcelain','Glass','Tea','Spices','Gem'];
    const x = left.bonus, y = right.bonus;
    if (x === y) return '';
    const targets = cards.filter(c => c !== left && c !== right && c.points);
    const uses = i => targets.filter(c => c.cost[i] > me.bonus[i]).length;
    const first = uses(x), second = uses(y);
    const counts = first === second
      ? 'Both discounts help ' + first + ' other scoring ' + (first === 1 ? 'card.' : 'cards.')
      : 'The ' + colors[y] + ' discount helps ' + second + ' other scoring ' + (second === 1 ? 'card' : 'cards') +
        ' vs ' + first + ' for ' + colors[x] + '.';
    const patrons = state.charters.filter(p => (p.cost[x] > me.bonus[x]) !== (p.cost[y] > me.bonus[y]))
      .sort((a,b) => missing(a,me.bonus) - missing(b,me.bonus) || b.points - a.points);
    if (patrons.length) {
      const p = patrons[0], n = missing(p,me.bonus) - 1;
      const color = p.cost[x] > me.bonus[x] ? colors[x] : colors[y];
      const step = !n ? 'meets the requirements for ' : 'moves you closer to ';
      return counts + ' Only the ' + color + ' discount ' + step + p.name + ' (' + points(p.points) +
        (n ? ', ' + n + ' more ' + (n === 1 ? 'discount' : 'discounts') : '') + ').';
    }
    return first === second ? counts + ' Neither has an edge on patrons.' : counts;
  }

  function compare(state, chosen, alternative, locations, leftId, rightId) {
    const a = preview(state, chosen), b = preview(state, alternative);
    const multi = state.players.length > 2;
    const name = c => locations[c.art];
    if (a.over || b.over) {
      const result = s => {
        if (!s.over) return 'keeps the game going';
        if (s.winner === state.turn) return 'wins';
        if (!multi && s.winner === -1) return 'draws';
        return s.winners.includes(state.turn) ? 'shares the win' : 'loses';
      };
      return result(a) === result(b) ? '' : 'Your move ' + result(a) + '. The alternative ' + result(b) + '.';
    }
    // Match replies by seat. A large gain from a trailing seat is not the
    // same risk as an imminent winning purchase by another player.
    const changes = a.threats.map(x => ({a: x, b: b.threats.find(y => y.seat === x.seat)}))
      .filter(pair => pair.b);
    const block = changes.filter(pair => pair.a.score >= state.target && pair.a.gain > pair.b.gain)
      .sort((x, y) => y.a.later - x.a.later || y.a.score - x.a.score)[0];
    if (block) {
      const who = multi ? 'Player ' + (block.a.seat + 1) + '’s' : 'the';
      return 'Switching cuts ' + who + ' strongest visible reply from ' + points(block.a.gain) + ' to ' + block.b.gain + '.';
    }
    const exposed = changes.filter(pair => pair.b.gain > pair.a.gain)
      .sort((x,y) => y.b.score - x.b.score)[0];
    const risk = exposed ? 'Switching also lets ' + (multi ? 'Player ' + (exposed.b.seat + 1) : 'your opponent') +
      ' score ' + points(exposed.b.gain - exposed.a.gain) + ' more on their best visible reply.' : '';
    const discounts = compareDiscounts(state, leftId, rightId);
    if (discounts && a.me.score === b.me.score && !a.finish) return discounts;
    if (a.me.score !== b.me.score) {
      const diff = b.me.score - a.me.score;
      if (diff > 0) {
        if (b.me.score >= state.target) {
          const turns = !multi ? 'Your opponent has one last reply.' :
            b.pending === 1 ? 'One player still has a turn.' : b.pending + ' players still have a turn each.';
          return 'Switching gets you to ' + b.me.score + ' now. ' + turns;
        }
        return 'Switching banks ' + points(diff) + ' more this turn.';
      }
      return 'Your move scores ' + points(-diff) + ' more now.' + (discounts && !a.finish ? ' ' + discounts : '');
    }
    if (a.finish) return multi ? risk : '';
    const highA = a.buy[0]?.points || 0, highB = b.buy[0]?.points || 0;
    if (highB > highA) {
      const target = b.buy[0];
      const extra = target.patron ? ' with ' + target.patron.name : '';
      return 'If the table holds, ' + name(target.card) + extra + ' gives you ' + points(highB) +
        ' next turn. Your move leaves at most ' + highA + ' from a visible purchase.';
    }
    // Compare the cost of the same realistic scoring target under both plans.
    // Counts include all held silk and permanent discounts.
    const candidates = b.cards.filter(c => c.points && a.cards.includes(c)).map(card => {
      const gap = p => missing(card, p.bonus, p.tokens);
      return {card, before:gap(a.me), after:gap(b.me)};
    }).filter(t => t.before > t.after && t.after <= 2 && missing(t.card,b.me.bonus) <= 10)
      .sort((x,y) => x.after - y.after || y.card.points - x.card.points);
    if (candidates.length) {
      const {card, before, after} = candidates[0];
      return 'For ' + name(card) + ' (' + points(card.points) + '), switching cuts the shortfall from ' +
        before + ' to ' + after + (after === 1 ? ' token.' : ' tokens.');
    }
    if (b.me.tokens[5] > a.me.tokens[5]) return 'Switching leaves you with ' + b.me.tokens[5] +
      (b.me.tokens[5] === 1 ? ' silk token' : ' silk tokens') + ' instead of ' + a.me.tokens[5] + ' to cover scarce goods.';
    if (a.buy.length !== b.buy.length && b.buy.length > 1 && b.buy.length > a.buy.length) {
      return 'You would have ' + b.buy.length + ' affordable cards instead of ' + a.buy.length +
        ', so losing one to a block matters less.';
    }
    if (highA === 0 && highB === 0 && a.buy.length && b.buy.length) {
      const uses = p => p.buy.map(({card}) => ({
        card, n:p.cards.filter(c => c !== card && c.points && c.cost[card.bonus] > p.me.bonus[card.bonus]).length
      })).sort((x,y) => y.n - x.n)[0];
      const x = uses(a), y = uses(b);
      if (y.n > x.n && x.card !== y.card) {
        return 'Buying ' + name(y.card) + ' would discount ' + y.n +
          ' visible scoring ' + (y.n === 1 ? 'card. ' : 'cards. ') + name(x.card) + ' would discount ' + x.n + '.';
      }
    }
    return risk;
  }

  root.AureliaCompare = compare;
  if (typeof module !== 'undefined' && module.exports) module.exports = compare;
})(globalThis);
