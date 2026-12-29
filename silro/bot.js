/* Deterministic, public-information opponent and move coach. */
(function (root) {
  'use strict';

  const game = typeof module === 'object' && module.exports ? require('./engine.js') : root.SilRo;
  const colors = ['Porcelain', 'Glass', 'Tea', 'Spices', 'Gem'];
  // Keep a rival's private slot occupied, but never let a simulation buy it.
  const unknown = { blind: true, cost: Array(5).fill(Infinity) };
  const sum = list => list.reduce((a, b) => a + b, 0);
  const count = (n, unit) => n + ' ' + unit + (n === 1 ? '' : 's');
  const printed = card => (card.points ? card.points + '-point ' : '') + colors[card.bonus] + ' card';

  // Evaluate the current deal only. Never run a draw or reveal a rival's blind reserve.
  function options(state) {
    // At most three tokens enter the hand. Below eight none can be returned.
    if (sum(state.players[state.turn].tokens) <= 7) return game.moves(state);
    const result = [];
    const seen = new Set();
    for (const move of game.moves(state)) {
      for (const give of game.discards(state, move)) {
        if (move.type === 'take') {
          // Different takes followed by returns can produce the exact same position.
          const delta = move.take.map((x, i) => x - give[i]);
          const key = delta.join();
          if (seen.has(key)) continue;
          seen.add(key);
        }
        const action = give.some(Boolean) ? { ...move, give } : move;
        result.push(action);
      }
    }
    return result;
  }

  function shortfall(bonus, charter) {
    let n = 0;
    for (let i = 0; i < 5; i++) n += Math.max(0, charter.cost[i] - bonus[i]);
    return n;
  }

  function award(bonus, charters) {
    let best = null;
    for (const charter of charters) {
      if ((!best || charter.points > best.points) && !shortfall(bonus, charter)) best = charter;
    }
    return best;
  }

  // Nearer charters are worth much more than aimless diversification.
  function charterValue(bonus, charters) {
    let best = 0, other = 0;
    for (const charter of charters) {
      const missing = shortfall(bonus, charter);
      const value = charter.points * (1 - missing / sum(charter.cost)) ** 3;
      other += value;
      best = Math.max(best, value);
    }
    return best * 0.55 + other * 0.15;
  }

  function addBonus(bonus, card) {
    const result = bonus.slice();
    result[card.bonus]++;
    return result;
  }

  // Count the fee after discounts and estimate how many collection turns are
  // still needed. A concentrated cost can be slower than a larger mixed one.
  function route(card, bonus, tokens, bank) {
    let price = 0, shortage = 0, bottleneck = 0, unavailable = 0;
    for (let i = 0; i < 5; i++) {
      const fee = Math.max(0, card.cost[i] - bonus[i]);
      const need = Math.max(0, fee - tokens[i]);
      price += fee;
      shortage += need;
      bottleneck = Math.max(bottleneck, need - (need > 1 && bank[i] >= 4 ? 0.65 : 0));
      unavailable += Math.max(0, need - bank[i]);
    }
    const gap = Math.max(0, shortage - tokens[5]);
    const turns = gap ? Math.max(Math.ceil(gap / 3), bottleneck - tokens[5], gap * 0.45) : 0;
    return {
      price, gap,
      turns: turns + Math.max(0, unavailable - tokens[5]) * 1.45 + Math.max(0, price - 10) * 2
    };
  }

  // Coach was tuned on paired four-player deals. Keep the old difficulties
  // and the on-demand human hints on their original evaluation.
  function resourceValue(tokens, coachMode) {
    const n = sum(tokens);
    if (coachMode) return 0.30 * n + 0.30 * tokens[5] - 0.19 * Math.max(0, n - 7);
    return 0.21 * n + 0.16 * tokens[5] - 0.1 * Math.max(0, n - 7);
  }

  // Spending almost a full hand on three points can strand the next buy.
  // Count the actual price after discounts. A patron or finish can outweigh it.
  function handPenalty(card, price) {
    return card.points <= 3 ? 0.34 * Math.max(0, price - 7) : 0;
  }

  // The earlier a discount arrives and the more usable costs it matches,
  // the more productive it will be over the remainder of the race.
  function income(bonus, cards, horizon) {
    return bonus.map((n, i) => {
      let demand = 0;
      for (const card of cards) if (card.cost[i] > n) demand++;
      return horizon * (0.95 + 0.095 * demand - 0.19 * Math.min(n, 4));
    });
  }

  function discountBenefits(bonus, charters, engine) {
    const base = charterValue(bonus, charters);
    return bonus.map((_, i) => {
      const raised = bonus.slice();
      raised[i]++;
      return engine[i] + charterValue(raised, charters) - base;
    });
  }

  function outlook(cards, bonus, tokens, bank, charters, pointsLeft, ctx, rivalReady, reuse = false) {
    // Takes and reservations share the same discounts and patron eligibility
    // within a single decision. Never reuse this after buying or across turns.
    const benefits = reuse ? (ctx.benefits ??= discountBenefits(bonus, charters, ctx.engine))
      : discountBenefits(bonus, charters, ctx.engine);
    let best = 0, next = 0, goal = null;
    for (const card of cards) {
      const path = route(card, bonus, tokens, bank);
      const reward = card.points + benefits[card.bonus] - 0.18 * path.price -
        (ctx.coachMode ? handPenalty(card, path.price) : 0);
      let merit = reward / (1 + path.turns * 0.82 + path.gap * 0.14);
      if (rivalReady.has(card)) merit *= 0.32;
      if (card.points >= pointsLeft && !path.gap) merit += 1.45;
      if (merit > best) {
        next = best;
        best = merit;
        goal = { card, ...path };
      } else next = Math.max(next, merit);
    }
    return { value: 0.55 * best + 0.17 * next, goal };
  }

  // Compare points first and use fewer purchases to break ties.
  function margin(a, b) {
    return a.score - b.score || Math.sign(b.bought - a.bought) * 0.25;
  }

  // All immediately possible scoring replies, including a charter claimed
  // without a purchase. No replacement card is assumed to be known.
  function replies(rival, charters, coachMode) {
    const { player, ready, seat, later } = rival;
    const results = [];
    for (const card of [null, ...ready]) {
      const bonus = card ? addBonus(player.bonus, card) : player.bonus;
      const charter = award(bonus, charters);
      const gain = (card?.points || 0) + (charter?.points || 0);
      const cost = card ? resourceValue(game.payment(player, card), coachMode) : 0;
      results.push({
        seat, later, card, charter, gain, score: player.score + gain, bought: player.bought.length + Number(!!card),
        threat: gain + (card ? 1.15 - cost : 0)
      });
    }
    return results;
  }

  const opponent = (state, seat, lower = false) => state.players.length === 2
    ? (lower ? 'your opponent' : 'Your opponent') : 'Player ' + (seat + 1);
  const finalTurns = n => n === 1 ? 'One player still has a turn.' : n + ' players still have a turn each.';

  function context(state, level) {
    const me = state.players[state.turn];
    const size = state.players.length;
    // Seats after us act in this round. The others cannot act again if it ends here.
    const pending = (state.first - state.turn - 1 + size) % size;
    const board = state.rows.flat().filter(Boolean);
    const available = [...board, ...me.reserved.filter(c => c !== unknown)];
    const rivals = Array.from({length: size - 1}, (_, i) => {
      const seat = (state.turn + i + 1) % size;
      const player = state.players[seat];
      const known = [...board, ...player.reserved.filter(c => !c.blind)];
      return { seat, player, later: i < pending, score: player.score, bought: player.bought.length,
        ready: known.filter(c => game.payment(player, c)) };
    });
    const leader = rivals.reduce((a, b) => margin(b, a) > 0 ? b : a);
    const active = leader.score >= state.target ? rivals.slice(0, pending) : rivals;
    const ready = new Set(active.flatMap(r => r.ready));
    const horizon = Math.max(0.08, 1 - Math.max(me.score, leader.score) / state.target);
    const coachMode = level === 'coach';
    // After three purchases, temper the future value of another discount.
    // Actual savings, patron points and live threats still matter at every stage.
    const engine = income(me.bonus, available, horizon * (coachMode && me.bought.length >= 3 ? 0.87 : 1));
    const reply = active.flatMap(r => replies(r, state.charters, coachMode));
    return { state, me, rivals, leader, pending, active, board, available, ready, engine, reply, level, coachMode };
  }

  // An award removes a patron from every rival's options. A newly drawn
  // patron or market card is deliberately absent from this projection.
  function responses(ctx, remaining) {
    return remaining === ctx.state.charters ? ctx.reply : ctx.active.flatMap(r => replies(r, remaining, ctx.coachMode));
  }

  function buyer(ctx, card) {
    return ctx.reply.filter(r => r.card === card).sort((a, b) => margin(b, a))[0];
  }

  function evaluate(ctx, action) {
    const {state, me, leader, available, ready, engine, level} = ctx;
    const card = action.id ? available.find(c => c.id === action.id) : null;
    const buying = action.type === 'buy';
    const reserve = action.type === 'reserve' || action.type === 'blind';
    const bonus = buying ? addBonus(me.bonus, card) : me.bonus;
    const tokens = me.tokens.slice();
    const bank = state.bank.slice();
    const paid = buying ? game.payment(me, card) : null;
    for (let i = 0; i < 6; i++) {
      const gold = i === 5 && reserve && bank[5] ? 1 : 0;
      const delta = (action.take?.[i] || 0) + gold - (action.give?.[i] || 0) - (paid?.[i] || 0);
      tokens[i] += delta;
      bank[i] -= delta;
    }

    const charter = award(bonus, state.charters);
    const remaining = charter ? state.charters.filter(c => c !== charter) : state.charters;
    const score = me.score + (buying ? card.points : 0) + (charter?.points || 0);
    const mine = { score, bought: me.bought.length + Number(buying) };
    const choices = buying ? available.filter(c => c !== card) : available;
    // Reservation turns a contested card into a guaranteed option for its owner.
    const share = reserve && !action.give && !ready.has(card);
    let plans = share && ctx.uncontestedPlans;
    if (!plans) {
      const contested = reserve && ready.has(card) ? new Set(ready) : ready;
      if (contested !== ready) contested.delete(card);
      plans = outlook(choices, bonus, tokens, bank, remaining, state.target - score, ctx, contested, !buying);
      if (share) ctx.uncontestedPlans = plans;
    }

    let counter = null, thisRound = null;
    let danger = 0;
    for (const response of responses(ctx, remaining)) {
      if (card && response.card === card) continue;
      if (!counter || margin(response, counter) > 0) counter = response;
      if (response.later && (!thisRound || margin(response, thisRound) > 0)) thisRound = response;
      danger = Math.max(danger, response.threat);
    }

    const progress = buying ? charterValue(bonus, remaining) : (ctx.progress ??= charterValue(bonus, remaining));
    let value = score - (ctx.coachMode && buying ? handPenalty(card, sum(paid)) : 0) +
      (buying ? engine[card.bonus] : 0) + progress;
    value += resourceValue(tokens, ctx.coachMode) + plans.value;
    if (reserve) value -= 0.08 * me.reserved.length + (card ? 0 : 0.4);
    if (action.type === 'take' && tokens.every((v, i) => me.tokens[i] === v)) value -= 4;
    if (level === 'expert' || ctx.coachMode) {
      value += buying ? 0.35 : 0;
      // Avoid spending a whole turn denying ordinary points. A visible
      // winning reply still overrides this estimate in the endgame below.
      value -= (ctx.coachMode ? 0.15 : 0.32) * Math.max(0.95, danger);
      if (score >= state.target - 3 && plans.goal && !plans.goal.gap) {
        const closing = plans.goal.card;
        const next = award(addBonus(bonus, closing), remaining);
        if (score + closing.points + (next?.points || 0) >= state.target) value += 0.75;
      }
    } else if (level === 'standard') {
      value += buying ? 0.4 : 0;
      value -= 0.08 * danger;
    } else {
      value += buying ? 0.65 : 0;
      value -= plans.value * 0.65;
    }

    // Compare against both the highest standing score and every seat yet
    // to act. Never grant a second turn to an earlier finisher.
    if (thisRound?.score >= state.target) counter = thisRound;
    if (score >= state.target || leader.score >= state.target) {
      const end = thisRound && margin(thisRound, leader) > 0 ? thisRound : leader;
      const diff = margin(mine, end);
      value = Math.sign(diff) * 500 + 5 * diff + score + (diff ? 0 : 50);
    } else if (level !== 'easy' && counter.score >= state.target) {
      // An earlier seat can only finish in the following round. In that
      // case we would have one more purchase before scoring.
      let best = mine;
      if (!counter.later) {
        const left = remaining.filter(c => c !== counter.charter);
        for (const c of [null, ...choices]) {
          if (c && (c === counter.card || !game.payment({bonus, tokens}, c))) continue;
          const awardNext = award(c ? addBonus(bonus, c) : bonus, left);
          const final = { score: score + (c?.points || 0) + (awardNext?.points || 0),
            bought: mine.bought + Number(!!c) };
          if (margin(final, best) > 0) best = final;
        }
      }
      const diff = margin(best, counter);
      if (diff < 0) value = -500 + 5 * diff + best.score + 0.05 * value;
      else if (diff === 0) value = 50;
    }
    return { action, card, charter, score, bonus, tokens, bank, value };
  }

  function position(state, side, ctx) {
    const player = state.players[side];
    const market = state.rows.flat().filter(Boolean);
    const cards = [...market, ...player.reserved.filter(c => c !== unknown)];
    const danger = new Set(market.filter(c => state.players.some((p, i) => i !== side && game.payment(p, c))));
    const plans = outlook(cards, player.bonus, player.tokens, state.bank, state.charters, state.target - player.score, ctx, danger);
    return player.score + player.bonus.reduce((sum, n, i) => sum + n * ctx.engine[i], 0) +
      resourceValue(player.tokens, ctx.coachMode) + charterValue(player.bonus, state.charters) + plans.value;
  }

  // Play out a short sequence of likely replies on a copy of the visible
  // market. Empty decks prevent hypothetical turns from observing any draw.
  function lookAhead(ctx, ranked) {
    const { state, coachMode } = ctx;
    const side = state.turn;
    const players = state.players.map((p, i) => i === side ? p :
      {...p, reserved: p.reserved.map(c => c.blind ? unknown : c)});
    const visible = {...state, decks: [[], [], []], charterDeck: [], players};
    let best = ranked[0], bestValue = -Infinity;
    for (const candidate of ranked.slice(0, 7)) {
      if (candidate.action.type === 'blind' || candidate.value < ranked[0].value - 1.1) continue;
      let next = game.apply(visible, candidate.action);
      let followUp = null;
      for (let i = 0; i < 2 * players.length - 1 && !next.over; i++) {
        // Predict a straightforward reply from rivals while keeping our own
        // follow-up on the Coach policy. Recalculate on the real next turn.
        const reply = context(next, coachMode && next.turn !== side ? 'standard' : ctx.level);
        let top = null;
        for (const move of options(next)) {
          const result = evaluate(reply, move);
          if (!top || result.value > top.value) top = result;
        }
        if (next.turn === side && top.action.type === 'buy') followUp = top.card;
        next = game.apply(next, top.action);
      }
      const strongest = Math.max(...ctx.rivals.map(r => position(next, r.seat, ctx)));
      let value = position(next, side, ctx) - (coachMode ? 0.43 : 1) * strongest;
      if (next.over) value += next.winner === side ? 6 : next.winners.includes(side) ? 0 : -6;
      value += 0.85 * candidate.value;
      if (value > bestValue) {
        best = { ...candidate, followUp };
        bestValue = value;
      }
    }
    return best;
  }

  function decide(state, level) {
    if (state.over) return null;
    const ctx = context(state, level);
    const ranked = options(state).map(action => evaluate(ctx, action)).sort((a, b) => b.value - a.value);
    if ((level === 'expert' || ctx.coachMode) && ranked.length > 1 && Math.abs(ranked[0].value) < 40) {
      return { ...lookAhead(ctx, ranked), ctx };
    }
    let choice = 0;
    if (level === 'easy' && ranked.length && ranked[0].value < 100) {
      // Relaxed play varies among the top moves. Rewinding a turn stays deterministic.
      const count = Math.min(5, ranked.filter(r => r.value > ranked[0].value - 1.3).length);
      choice = (state.ply * 13 + ctx.board.length + sum(ctx.me.tokens)) % count;
    }
    return ranked[choice] ? { ...ranked[choice], ctx } : null;
  }

  function explainTake({ctx, tokens, bank, followUp}) {
    const { me, state, available } = ctx;
    let goal = null, best = -Infinity;
    for (const card of available) {
      const before = route(card, me.bonus, me.tokens, state.bank);
      const after = route(card, me.bonus, tokens, bank);
      const progress = before.gap - after.gap;
      if (progress <= 0 || after.price > 10) continue;
      const value = (card === followUp ? 10 : 0) + progress + card.points * 0.55 - after.turns - after.gap * 0.35;
      if (value > best) {
        best = value;
        goal = { card, ...after };
      }
    }
    if (!goal) return 'You keep ' + count(sum(tokens), 'token') + ' available for your next purchase.';
    if (!goal.gap) {
      return 'You can afford the ' + printed(goal.card) + ' next turn' +
        (me.reserved.includes(goal.card) ? ' from your reserve.' : ' if it stays in the market.');
    }
    const missing = [];
    goal.card.cost.forEach((n, i) => {
      const need = n - me.bonus[i] - tokens[i];
      if (need > 0) missing.push(need + ' ' + colors[i]);
    });
    if (!tokens[5] && missing.length <= 2) {
      return 'You still need ' + missing.join(' and ') + ' to buy the ' + printed(goal.card) + '.';
    }
    return 'Your tokens now cover ' + (goal.price - goal.gap) + ' of the ' + goal.price +
      ' needed for the ' + printed(goal.card) + '.';
  }

  function explain(result) {
    const { ctx, action, card, charter, score, bonus, tokens, followUp } = result;
    const { me, ready, leader, state, pending } = ctx;
    const gain = score - me.score;
    const buy = action.type === 'buy';
    if (charter) {
      return 'You claim ' + charter.name + ' for ' + count(charter.points, 'point') +
        (buy && card.points ? ' and gain ' + count(gain, 'point') + ' in total.' : '.');
    }
    if (buy && score >= state.target) {
      return 'This takes you to ' + score + ' points. ' +
        (!pending ? 'You close the round immediately.' :
          state.players.length === 2 ? 'Your opponent gets one last reply.' : finalTurns(pending));
    }
    if (leader.score >= state.target) {
      return 'This is your final turn. Your highest available score is ' + count(score, 'point') + '.';
    }
    if (card && ready.has(card)) {
      const threat = buyer(ctx, card);
      if (threat.gain) {
        return opponent(state, threat.seat) + ' can reach ' + threat.score + ' points with this card next turn. ' +
          (buy ? 'Buy it first to keep the discount.' : 'Reserving it blocks that purchase.');
      }
    }
    if (buy) {
      const needs = state.charters.filter(c => shortfall(me.bonus, c) > shortfall(bonus, c));
      needs.sort((a, b) => shortfall(bonus, a) - shortfall(bonus, b));
      if (needs.length && shortfall(bonus, needs[0]) <= 2) {
        const next = needs[0];
        return 'The ' + colors[card.bonus] + ' discount leaves you ' + count(shortfall(bonus, next), 'discount') +
          ' away from ' + next.name + ' (' + count(next.points, 'point') + ').';
      }
      const useful = ctx.available.filter(c => c !== card && c.cost[card.bonus] > me.bonus[card.bonus]);
      if (useful.length) {
        return 'The permanent ' + colors[card.bonus] + ' discount lowers the cost of ' +
          count(useful.length, 'other card') + ' you can see.';
      }
      return 'You keep ' + count(sum(tokens), 'token') + ' and gain a permanent ' + colors[card.bonus] + ' discount.';
    }
    if (action.type === 'reserve' && card) {
      const path = route(card, me.bonus, tokens, result.bank);
      if (!path.gap) return 'The reserved ' + printed(card) + ' is affordable next turn and safe from ' +
        (state.players.length === 2 ? 'your opponent.' : 'the other players.');
      if (followUp && !game.payment(me, followUp)) {
        return 'Silk fills the gap for the ' + printed(followUp) + ' while this reservation protects your target.';
      }
      if (path.price > 10) return 'Protect this card while you build enough discounts to bring its cost down to 10.';
      return 'You lock in the ' + printed(card) + ' and need ' + count(path.gap, 'more token') + ' to buy it.';
    }
    if (action.type === 'blind') return 'A blind reservation gives you a private option for a later turn.';
    if (action.type === 'pass') return 'No other legal move is available.';
    return explainTake(result);
  }

  // Reuse the same price comparison in the hint and its worked example.
  function discountTarget({available,me}, {tokens,bank}, c) {
    const rank = t => (t.points ? 20 : 0) + t.points -
      route(t, me.bonus, tokens, bank).gap + (me.reserved.includes(t) ? 2 : 0);
    return available.filter(other => other !== c && other.cost[c.bonus] > me.bonus[c.bonus])
      .sort((a,b) => rank(b) - rank(a))[0];
  }

  // Review a completed choice before committing it. evaluate() accounts for
  // returns, payment and patrons without drawing a single replacement.
  function review(ctx, move, locations) {
    const name = c => locations?.[c.art] || printed(c);
    const { state, me, leader, pending, ready, available } = ctx;
    const { action, card, charter, score, bonus, tokens, bank } = move;
    const buying = action.type === 'buy';
    const reserving = action.type === 'reserve' || action.type === 'blind';
    const multi = state.players.length > 2;
    const finish = score >= state.target || leader.score >= state.target;
    const mine = { score, bought: me.bought.length + Number(buying) };
    const remaining = state.charters.filter(c => c !== charter);
    const discount = color => 'a ' + color + ' discount';
    const payoff = c => c.points ? count(c.points, 'point') : discount(colors[c.bonus]);
    const gainedGold = tokens[5] > me.tokens[5];
    const slots = me.reserved.length + Number(reserving) - Number(buying && me.reserved.includes(card));

    // Compare the same visible opportunities before and after the choice.
    const targets = available.filter(c => !buying || c !== card).map(c => {
      const before = route(c, me.bonus, me.tokens, state.bank);
      const after = route(c, bonus, tokens, bank);
      const progress = before.gap - after.gap;
      const merit = (c === move.followUp ? 10 : 0) + progress + c.points * 0.6 - after.turns - after.gap * 0.35;
      const patron = before.gap ? null : award(addBonus(me.bonus, c), state.charters);
      return { card: c, ...after, before, progress, merit, patron, points: c.points + (patron?.points || 0) };
    });
    const opened = targets.filter(t => !t.gap && t.progress > 0)
      .sort((a, b) => b.card.points - a.card.points || a.price - b.price);
    const scoring = opened.filter(t => t.card.points > 0);
    const closer = targets.filter(t => t.progress > 0 && t.price <= 10)
      .sort((a, b) => b.merit - a.merit)[0];
    const goal = opened[0] || closer;
    const paid = sum(me.tokens) - sum(tokens);
    const spentGold = Math.max(0, me.tokens[5] - tokens[5]);
    // Tie the explanation to the actual purchase discussed. Taking goods can
    // set up a discount, but the discount only exists once the card is bought.
    const focus = buying ? card : reserving && (ready.has(card) || !gainedGold || !opened.length)
      ? card : goal?.card;
    const focusId = !finish && focus ? focus.id : null;
    function discountBenefit(c) {
      const color = colors[c.bonus];
      const saved = discountTarget(ctx,move,c);
      const aim = state.charters.filter(p => p.cost[c.bonus] > me.bonus[c.bonus])
        .sort((a,b) => shortfall(me.bonus,a) - shortfall(me.bonus,b) || b.points - a.points)[0];
      const subject = buying ? 'This saves' : 'Buying ' + name(c) + ' would save';
      if (saved) return subject + ' 1 ' + color + ' on ' + name(saved) +
        (saved.points ? ' (' + count(saved.points, 'point') + ')' : '') + '.';
      if (aim) return 'The ' + color + ' discount would advance ' + aim.name + ' (' + count(aim.points,'point') + ').';
      return 'An extra ' + color + ' discount helps no current card or patron.';
    }

    function consequence() {
      if (charter) {
        const patron = charter.name + ' adds ' + count(charter.points, 'point');
        return patron + (buying && card.points ? ' for ' + (score - me.score) + ' total this turn.' : ' this turn.');
      }
      if (finish && score === me.score) return 'This is your final action and adds no points.';
      if (buying) {
        if (card.points) {
          const fee = paid ? ' for ' + count(paid, 'token') : ' without spending tokens';
          return name(card) + ' earns ' + count(card.points, 'point') + fee +
            (spentGold ? ', including ' + count(spentGold, 'silk token') + '.' : '.');
        }
        return discountBenefit(card);
      }
      if (reserving) {
        const gold = gainedGold ? ' and gain 1 silk token' : '';
        if (card && ready.has(card)) return 'You block ' + opponent(state, buyer(ctx, card).seat, true) +
          ' from buying ' + name(card) + ' for ' + payoff(card) + gold + '.';
        if (gainedGold && opened.length) return 'The silk token makes ' + name(goal.card) + ' affordable for ' + payoff(goal.card) + '.';
        const subject = card ? name(card) + ' (' + payoff(card) + ')' : 'a blind card';
        return 'You secure ' + subject + ' for later' + gold + '.';
      }
      if (action.type === 'pass') return 'There is no other legal move.';
      if (tokens.every((n, i) => n === me.tokens[i])) return 'Returning the same tokens leaves your hand unchanged.';
      if (scoring.length > 1) {
        return 'You can now afford ' + scoring.length + ' scoring cards, including ' +
          name(goal.card) + ' (' + count(goal.card.points, 'point') + ').';
      }
      if (opened.length && !goal.card.points) return name(goal.card) + ' becomes affordable. ' + discountBenefit(goal.card);
      if (opened.length) return 'You can now afford ' + name(goal.card) + ' for ' + payoff(goal.card) + '.';
      if (closer) return 'Your tokens cover ' + (closer.price - closer.gap) + ' of the ' +
        closer.price + ' needed for ' + name(closer.card) + ' (' + payoff(closer.card) + ').';
      return 'You end with ' + count(sum(tokens), 'token') + ' and no new affordable cards.';
    }

    // What this turn gives up, accounting for the new discount and any silk.
    // A foregone purchase is a real option now, never a predicted future draw.
    function tradeoff() {
      const gain = score - me.score;
      const payable = targets.filter(t => !t.before.gap).sort((a, b) => b.points - a.points);
      const other = payable[0];
      if (other && other.points > gain) {
        const source = name(other.card) + (other.patron ? ' with ' + other.patron.name : '');
        const more = count(other.points - gain, 'more point');
        if (!finish && other.gap) {
          return source + ' would score ' + more + ' now. You end up ' + count(other.gap, 'token') + ' short.';
        }
        return source + ' would score ' + more + ' this turn.';
      }
      if (finish) {
        if (pending) return 'Your score stops at ' + score +
          (multi ? '. ' + finalTurns(pending) : ' before your opponent’s final turn.');
        if (buying) return 'This uses your last turn, so the ' + colors[card.bonus] + ' discount has no future value.';
        return 'The round ends here. Any tokens you keep go unused.';
      }
      const lost = payable.find(t => t.gap);
      if (lost) return name(lost.card) + ' was affordable. This leaves you ' + count(lost.gap, 'token') + ' short.';
      if (spentGold) return 'Replacing ' + count(spentGold, 'silk token') + ' takes ' + count(spentGold, 'reservation turn') + '.';
      const delayed = targets.filter(t => t.progress < 0 && t.price <= 10 && t.card.points)
        .sort((a, b) => a.before.gap - b.before.gap || b.card.points - a.card.points)[0];
      if (delayed) return name(delayed.card) + ' (' + payoff(delayed.card) + ') goes from ' +
        delayed.before.gap + ' to ' + count(delayed.gap, 'token') + ' short.';
      if (reserving) {
        if (slots === 3) return 'This fills your last slot. You must buy a reserved card to free it.';
        if (card && game.payment(me, card)) return 'You spend a turn reserving ' + name(card) + ' when you could buy it now.';
        const room = 10 - sum(me.tokens);
        const take = Math.min(room, 3, state.bank.slice(0, 5).filter(Boolean).length);
        const fewer = take - (sum(tokens) - sum(me.tokens));
        if (fewer > 0) return 'You use slot ' + slots + ' of 3 and collect ' + count(fewer, 'fewer token') + ' than taking goods.';
        return 'This ties up a slot until purchase, leaving ' + count(3 - slots, 'free slot') + '.';
      }
      if (buying) {
        if (!paid) return 'The extra purchase counts against you if the final scores tie.';
        return 'Replacing ' + count(paid, 'token') + ' takes at least ' + count(Math.ceil(paid / 3), 'turn') + '.';
      }
      if (action.type === 'pass') return opponent(state, ctx.rivals[0].seat) + ' gets the next move while your hand stays unchanged.';
      if (tokens.every((n, i) => n === me.tokens[i])) return 'You give ' + (multi ? 'each rival' : 'your opponent') +
        ' a full turn without gaining a token.';
      if (goal?.gap) {
        const turns = 1 + Math.ceil(goal.gap / 3);
        return 'You need at least ' + turns + ' more turns to cover the last ' + count(goal.gap, 'token') +
          ' and buy ' + name(goal.card) + '.';
      }
      if (goal && !me.reserved.includes(goal.card)) {
        const canBuy = buyer(ctx, goal.card);
        const threat = canBuy || ctx.active.find(r => r.player.reserved.length < 3);
        if (threat) return opponent(state, threat.seat) + ' can ' + (canBuy ? 'buy ' : 'reserve ') +
          name(goal.card) + ' before your next turn.';
      }
      if (other) return 'You postpone the ' + colors[other.card.bonus] + ' discount from ' + name(other.card) + ' by a turn.';
      return 'You spend this turn collecting, leaving ' + count(10 - sum(tokens), 'free token space') + '.';
    }

    function watch() {
      if (finish && !pending) {
        if (leader.score !== score) return (score > leader.score ? 'You win ' : 'You lose ') + score + '–' + leader.score + ' on the final turn.';
        const diff = leader.bought - mine.bought;
        if (multi) {
          if (diff < 0) return 'You lose the tie on purchases.';
          if (!diff) return 'You share the win on ' + score + ' points.';
        }
        return diff ? (diff > 0 ? 'You win' : 'Your opponent wins') + ' the tie with fewer purchases.' : 'This ends in a draw.';
      }
      // Exclude the card and patron just removed, and any rival private draws.
      const scoringReplies = responses(ctx, remaining).filter(r =>
        r.gain && (!finish || r.later) && (!card || r.card !== card)).sort((a, b) => margin(b, a));
      const reply = scoringReplies.find(r => r.later && r.score >= state.target) || scoringReplies[0];
      if (reply) {
        const source = reply.card ? name(reply.card) + (reply.charter ? ' and ' + reply.charter.name : '') : reply.charter.name;
        return opponent(state, reply.seat) + ' can reach ' + reply.score + ' points with ' + source +
          (finish ? multi ? ' on their final turn.' : ' on the final reply.' : ' next turn.');
      }
      if (finish) {
        if (multi) return score < leader.score ? 'The lead is ' + leader.score + ' points. ' + finalTurns(pending) : finalTurns(pending);
        return 'You reach ' + score + ' points. Your opponent gets one last turn.';
      }
      if (reserving && action.give?.[5]) return 'Returning the silk token gives up a way to cover a missing good.';
      const near = remaining.filter(p => shortfall(bonus, p) === 1).sort((a, b) => b.points - a.points)[0];
      if (near) {
        const color = colors[near.cost.findIndex((n, i) => n > bonus[i])];
        return 'One more ' + color + ' discount qualifies you for ' + near.name + ' (' + near.points + ' points).';
      }
      const target = reserving && card ? card : goal?.card;
      if (target) {
        const excess = route(target, bonus, tokens, bank).price - 10;
        if (excess > 0) return name(target) + ' needs at least ' + count(excess, 'more discount') + ' to fit the 10-token limit.';
        const need = target.cost.findIndex((n, i) => n > bonus[i] + tokens[i] + bank[i] + tokens[5]);
        if (need !== -1) {
          const remedy = bank[5] && slots < 3 ? 'Reserving for silk could help.' : 'Look for ' + discount(colors[need]) + '.';
          return 'The bank is short on ' + colors[need] + ' for ' + name(target) + '. ' + remedy;
        }
      }
      if (opened.length > 1) return name(opened[1].card) + ' is also affordable as a backup.';
      if (reserving && !state.bank[5]) return 'The bank has no silk for this reservation.';
      if (action.type === 'take' && sum(tokens) === 10) return 'You are at 10 tokens. Another take will require returns.';
      return '';
    }
    let reason = consequence();
    if (focusId && !focus.points && !buying && (reserving || !opened.length || charter)) {
      reason += ' ' + discountBenefit(focus);
    }
    return { reason, cost: tradeoff(), watch: watch(), focusId };
  }

  // Judge an avoidable loss this round before comparing possible outcomes
  // next round. This guard is for teaching only and never affects bot play.
  function guardReply(ctx, action, labels) {
    const s=ctx.state;
    if(s.turn!==0 || !ctx.reply.some(r=>r.later && r.score>=s.target)) return null;
    const warning=lastChance(s,action,labels,[],ctx);
    if (!warning) return null;
    const fix=warning.fix;
    // Playing a hint commits it directly. Include any mandatory return.
    const give=game.discards(s,fix)[0];
    return {...warning,fix:sum(give)?{...fix,give}:fix};
  }

  // A lesson that names a concrete move should offer that same move on tap.
  function teachingMove(state,action) {
    const pick=action?null:decide(state,'expert');
    if(!pick && !action) return null;
    const ctx=pick?.ctx || context(state,'expert');
    const defense=guardReply(ctx,action || pick.action);
    if(!defense && pick) return pick;
    return {...evaluate(ctx,defense?.fix || action),ctx};
  }
  // Work forward from the exact move on screen, including any returns. Only
  // consider our own hand and visible targets. Never draw a replacement.
  function playExample(move, focusId) {
    const {ctx,action,tokens,bank,card,charter,score} = move;
    const {state,me,available} = ctx;
    if (action.type === 'buy') {
      const cheaper = focusId && !charter && !card.points && discountTarget(ctx,move,card);
      return {card, charter, score, cheaper};
    }
    if (!focusId || charter || action.type === 'pass') return null;
    const target = available.find(c => c.id === focusId);
    const after = {...state,bank,turn:0,players:[{...me,tokens}]};
    // If either take covers the same gap, show three different goods first.
    const choices = game.moves(after).filter(a=>a.take).sort((a,b)=>sum(b.take)-sum(a.take));
    const rest = directRoute(after,target,choices,2);
    if (!rest) {
      const missing = target.cost.map((n,i)=>Math.max(0,n-me.bonus[i]-tokens[i]));
      return {card:target,missing,wild:tokens[5],gap:sum(missing)-tokens[5]};
    }
    const hand = tokens.slice();
    for (const a of rest) {
      for (let i=0;i<6;i++) hand[i] += a.take[i] - (a.give?.[i] || 0);
    }
    const paid = game.payment({...me,tokens:hand},target);
    return {card:target,steps:[action,...rest],paid,silk:tokens[5]>me.tokens[5]};
  }

  function plan(state, locations, suggestion, withExample=false) {
    const best = teachingMove(state, suggestion);
    if (!best) return null;
    const result = {action:best.action,...review(best.ctx,best,locations)};
    if (withExample) result.example = playExample(best,result.focusId);
    return result;
  }

  function coach(state, action, locations, suggestion) {
    const best = teachingMove(state, suggestion);
    if (!best) return null;
    const { ctx } = best;
    const chosen = evaluate(ctx, action);
    const same = action.type === best.action.type && chosen.card === best.card &&
      action.tier === best.action.tier && chosen.tokens.every((n, i) => n === best.tokens[i]);
    const feedback = review(ctx, same ? best : chosen, locations);
    let alternative = null;
    const final = !ctx.pending && (chosen.score >= state.target || ctx.leader.score >= state.target);
    const settled = final && (chosen.score > ctx.leader.score ||
      (chosen.score === best.score && (chosen.score !== ctx.leader.score || action.type === best.action.type)));
    if (!same && !settled) {
      const option = review(ctx, best, locations);
      if (option.reason !== feedback.reason || option.cost !== feedback.cost || option.watch !== feedback.watch) {
        alternative = { action: best.action, ...option };
      }
    }
    return { ...feedback, alternative };
  }

  // Interrupt only for an avoidable loss this round, or a certain win on
  // the last seat. Never inspect a replacement or a rival's blind reserve.
  function lastChance(s, action, labels=[], names=[], existingContext) {
    if (s.over || s.turn!==0 || action.type==='pass') return null;
    const ctx=existingContext || context(s,'standard');
    const {me,leader,pending,available,board}=ctx;
    const name=c=>labels[c.art] || printed(c);
    const who=r=>names[r.seat] || opponent(s,r.seat);
    function outlook(move) {
      const c=move.id && available.find(t=>t.id===move.id);
      const buy=move.type==='buy';
      const patron=award(buy?addBonus(me.bonus,c):me.bonus,s.charters);
      const mine={score:me.score+(buy?c.points:0)+(patron?.points||0),bought:me.bought.length+Number(buy)};
      const goals=patron?s.charters.filter(g=>g!==patron):s.charters;
      // Only players still due to act can pass us before the round ends.
      let rival=leader;
      for(const r of responses(ctx,goals)){
        if(r.later && (!c || r.card!==c) && margin(r,rival)>0) rival=r;
      }
      return {move,c,mine,rival,diff:margin(mine,rival)};
    }
    const chosen=outlook(action);
    const losing=t=>t.rival.score>=s.target && t.diff<0;
    // A shared win is fine. Do not interrupt to chase a higher score.
    if(!losing(chosen) && (pending || chosen.mine.score>=s.target)) return null;
    const options=game.moves(s).filter(a=>a.type==='buy' || a.type==='reserve').map(outlook);
    const better=options.filter(t=>!losing(t) && (losing(chosen) ||
      (t.mine.score>=s.target && t.diff>0))).sort((a,b)=>
        b.mine.score-a.mine.score || b.diff-a.diff || Number(b.move.type==='buy')-Number(a.move.type==='buy'))[0];
    if(!better) return null;
    const {mine,rival}=chosen;
    const fix=better.move, ref=name(better.c);
    const label=(fix.type==='buy'?'Buy ':'Reserve ')+ref;
    const target=better.mine.score;
    if(!losing(chosen)){
      return {title:'You can win now', why:ref+' puts you at '+target+'. Nobody gets another turn.',label,fix};
    }
    const source=rival.card?(board.includes(rival.card)?name(rival.card):'a reserved '+colors[rival.card.bonus]+' card'):'';
    const via=[source,rival.charter?.name].filter(Boolean).join(' and ');
    const tie=mine.score===rival.score;
    const risk=via?who(rival)+' can reach '+rival.score+' with '+via+'.':
      who(rival)+' has '+rival.score+'. This move leaves you at '+mine.score+'.';
    const why=risk+(tie?' They win the tie with fewer purchases.':
      target>=s.target?' '+ref+' puts you at '+target+'.':'');
    return {title:via?'One move from losing':'Your last turn',why,label,fix};
  }

  // At a human decision, check the *current* public board once, after all bot
  // replies. A purchase in someone's reserve is never a blockable target.
  function warning(s, labels) {
    if (s.turn!==0 || s.over || s.players.some(p=>p.score>=s.target)) return null;
    const human=s.players[0], market=s.rows.flat().filter(Boolean);
    const options=s.players.map((p,seat)=>market.filter(c=>game.payment(p,c)).map(c=>{
      const patron=award(addBonus(p.bonus,c),s.charters);
      const gain=c.points+(patron?.points||0);
      return {seat,c,patron,gain,total:p.score+gain};
    }));
    const threat=options.slice(1).flat().filter(t=>t.gain && t.total>=s.target)
      .sort((a,b)=>b.total-a.total || a.seat-b.seat)[0];
    if(!threat) return null;
    const {c,seat,gain,total,patron}=threat;
    const ref=labels[c.art], mine=options[0].find(t=>t.c===c);
    const canReserve=human.reserved.length<3;
    const finish=options[0].filter(t=>t.total>=s.target).sort((a,b)=>b.total-a.total)[0];
    const danger=ref+' gives me '+count(gain,'point')+(patron?' with '+patron.name:'')+', taking me to '+total+'.';
    let tip=ref+' puts me at '+total+'!', why=danger;
    const backup=options[seat].find(t=>t.c!==c && t.total>=s.target);
    const spot=t=>labels[t.c.art].split(' ')[0];
    if(finish && s.first===1){
      tip='Last seat! '+labels[finish.c.art]+' wins at '+finish.total+'.';
      why+=' Finish now and I get no reply.';
    }else if(backup && (!mine || mine.total<s.target)){
      tip='Block '+spot(threat)+'? '+spot(backup)+' still gets me '+backup.total+'.';
      why+=' Even if you reserve it, '+labels[backup.c.art]+' scores '+count(backup.gain,'point')+
        (backup.patron?' with '+backup.patron.name:'')+'. Compare your own finish before spending a turn.';
    }else if(finish && finish.c!==c && (!mine || mine.total<s.target)){
      const replies=(s.first-1+s.players.length)%s.players.length;
      const reply=seat<=replies && (!patron || patron!==finish.patron);
      tip=reply?spot(finish)+' gets you '+finish.total+'. '+spot(threat)+' gets me '+total+'.':
        spot(finish)+' gets you '+finish.total+'. '+replies+(replies===1?' reply':' replies')+' left.';
      why+=reply && finish.total===total?' A tie favors fewer purchases. You’d have '+(human.bought.length+1)+' to my '+
        (s.players[seat].bought.length+1)+'.':' Count the players still to act before ending the round.';
    }else if(mine){
      tip='Buy '+ref+' or I can hit '+total+'!';
      why+=' Buy it for '+count(sum(game.payment(human,c)),'token')+' to deny that route and score '+mine.gain+'.';
    }else if(canReserve){
      tip='Reserve '+ref+' or I can hit '+total+'!';
      why+=' Reserving blocks that route, but uses a slot and scores nothing this turn.';
    }else why+=' Your reserve is full. Look for a scoring reply.';
    return {seat,rank:7,line:tip,tip,why};
  }

  // Only the market that was on display, public balances and the completed
  // purchase are fair game. Even a bot's own blind draw stays out of the chat.
  function react(before, action, after, locations) {
    const actor = before.turn, you = actor === 0;
    const prev = before.players[actor], p = after.players[actor];
    const market = before.rows.flat().filter(Boolean);
    const card = market.find(c => c.id === action.id);
    const name = c => locations?.[c.art] || printed(c);
    const who = you ? 'You' : 'I', whose = you ? 'Your' : 'My';
    const speak = (rank, line, tip, why='', seat = actor || 1) => ({seat, rank, line, tip, why});
    const pick = (...lines) => lines[(before.round + actor) % lines.length];
    const points = p.score - prev.score;
    const patron = p.charters.length > prev.charters.length && p.charters.at(-1);
    const publicScore = (player,c,goals=before.charters) => {
      const prize = award(addBonus(player.bonus,c),goals);
      return c.points + (prize?.points || 0);
    };
    const fee = tokens => count(sum(tokens),'token') + (tokens[5] ? ' including ' + tokens[5] + ' silk' : '');
    // A short label fits the table. The explanation retains the full position.
    const spot = c => name(c).split(' ')[0];
    const remaining = market.filter(c=>c!==card);
    const goals = before.charters.filter(g=>g!==patron);
    const readyScores = player => remaining.filter(c=>game.payment(player,c))
      .map(c=>({c,gain:publicScore(player,c,goals)})).filter(t=>t.gain)
      .sort((a,b)=>b.gain-a.gain || sum(game.payment(player,a.c))-sum(game.payment(player,b.c)));
    if (before.players.some(r=>r.score>=before.target) || p.score>=before.target) {
      const left=(after.first-after.turn+after.players.length)%after.players.length;
      const high=Math.max(...after.players.map(r=>r.score));
      const tip=after.over?'That was the last turn of the round.':count(left,'turn')+' left. '+high+' to tie.';
      return speak(after.over?1:6,tip,tip,who+' reached '+p.score+' with '+count(p.bought.length,'purchase')+
        (patron?' and '+patron.name:'')+'. Fewer purchases win a tied score.');
    }
    if (patron) {
      const passed=before.players.findIndex((r,i)=>i!==actor && (you || !i) && prev.score<=r.score &&
        p.score>r.score && p.score-patron.points<=r.score);
      const tip=passed>=0?patron.name+' just put '+(you?'you':'me')+' ahead by '+(p.score-before.players[passed].score)+'.':
        patron.name+' added '+patron.points+' points. '+points+' in all!';
      return speak(passed>=0?5:3,tip,tip,'The move alone scored '+(points-patron.points)+
        '. Count the patron before comparing prices.',actor || Math.max(1,passed));
    }
    // A real block requires a rival who could pay, including silk, before
    // the card left the public market. Never infer a rival's intended move.
    if (card) {
      const blocked = you ? before.players.findIndex((r,i) => i && game.payment(r,card)) : 0;
      if (blocked >= 0 && game.payment(before.players[blocked],card)) {
        const victim = before.players[blocked], denied = publicScore(victim,card);
        const loss = denied ? count(denied,'point') : 'a ' + colors[card.bonus] + ' discount';
        const cost = action.type === 'buy' ? who + ' paid ' + fee(game.payment(prev,card)) + '.' :
          who + ' used a reserve slot and still need a turn to buy it.';
        const alt=readyScores(victim)[0];
        const seat=actor || blocked;
        if(alt && denied && alt.gain>=2){
          const delta=denied-alt.gain;
          const lead=delta>0?'Only '+delta+' lost. ':you?'Plan B! ':'Nice fallback. ';
          const tip=lead+spot(alt.c)+(you?' still gets me ':' still gets you ')+alt.gain+'.';
          return speak(5,tip,tip,name(card)+' was worth '+loss+'. '+name(alt.c)+' pays '+count(alt.gain,'point')+
            ' for '+fee(game.payment(victim,alt.c))+'. '+cost,seat);
        }
        // Keep minor collisions in move history without interrupting play.
        return speak(3,name(card)+' was contested.',name(card)+' was worth '+loss+' to '+(you?'me':'you')+'.',
          cost+' Compare that cost with the actual points at stake.',seat);
      }
    }
    // Compare the marginal benefit of a discount, not the total number of
    // cards of its color. An already-covered cost gains nothing.
    function benefit(c,bonus) {
      const i=c.bonus;
      const targets=market.filter(t=>t!==c && t.points && t.cost[i]>bonus[i])
        .sort((a,b)=>b.points-a.points);
      const goals=before.charters.filter(g=>g.cost[i]>bonus[i])
        .sort((a,b)=>shortfall(bonus,a)-shortfall(bonus,b));
      const best=targets[0], goal=goals[0];
      const value=best ? 'It saves 1 '+colors[i]+' on '+name(best)+' ('+count(best.points,'point')+').' :
        'No other scoring card here gets cheaper.';
      const patronStep=goal ? ' It also counts toward '+goal.name+'.' : ' No current patron needs that extra card.';
      return {uses:targets.length,goal,detail:value+patronStep};
    }
    if (action.type === 'buy') {
      const bought = p.bought.at(-1), i = bought.bonus;
      // Separate the permanent saving from the goods spent to get it.
      const ready=readyScores(p);
      const unlocked=ready.find(t=>!game.payment({...p,bonus:prev.bonus},t.c));
      if(unlocked){
        const {c,gain}=unlocked;
        const tip=colors[i]+' pays off now. '+spot(c)+' for '+gain+' pts!';
        return speak(5,tip,tip,'Without that discount, the remaining goods fall one '+colors[i]+
          ' short. '+name(c)+' now costs '+fee(game.payment(p,c))+'.');
      }
      if(!points && !ready.length){
        const missed=readyScores(prev).find(t=>t.gain>=2 && t.c.cost[i]>prev.bonus[i]);
        if(missed){
          const gap=route(missed.c,p.bonus,p.tokens,after.bank).gap;
          const tip=spot(missed.c)+' got cheaper, but now '+(you?'you’re':'I’m')+' '+gap+' short.';
          return speak(5,tip,tip,name(missed.c)+' was ready for '+count(missed.gain,'point')+
            '. Paying for the discount cost more than the one '+colors[i]+' it saves. That gives rivals time to take it.');
        }
      }
      const near = before.charters.find(c => shortfall(prev.bonus,c) === 2 && shortfall(p.bonus,c) === 1);
      if (near) {
        const color = colors[near.cost.findIndex((v,k) => v > p.bonus[k])];
        const hit=ready.find(t=>award(addBonus(p.bonus,t.c),goals)===near);
        const tip=hit?near.name+' makes '+spot(hit.c)+' worth '+hit.gain+'!':who+' need one more '+color+' card for '+near.name+'.';
        return speak(hit?5:3,tip,tip,hit?name(hit.c)+' costs '+fee(game.payment(p,hit.c))+'. Count both the card and patron.':
          'Only purchased cards help. Collecting '+color+' tokens alone won’t earn this patron.');
      }
      const impact=benefit(bought,prev.bonus);
      const paid=game.payment(prev,bought),free = !sum(paid);
      const line = free ? (you ? 'Free? I want that deal.' : 'Keep the change. All zero of it!') :
        points ? (you ? pick('That one stings!', 'Nice haul!', 'Okay, I felt that.') :
          pick('Pleasure doing business.', 'I’ll take those points!', 'Worth every coin.')) :
          (you ? 'That discount adds up.' : 'A little cheaper every time.');
      const tip=impact.uses ? whose+' '+colors[i]+' cuts '+count(impact.uses,'price')+' by 1.' :
        impact.goal ? colors[i]+' helps with '+impact.goal.name+', no scoring cards.' :
        'No extra savings on scoring cards.';
      const cost=free?'No tokens spent. ':who+' paid '+fee(paid)+'. ';
      return speak(2, line, tip, cost+impact.detail);
    }
    // Forks survive a single block. A silk token can also bypass an empty
    // supply. Only mention public targets newly opened by this move.
    const scoring=readyScores(p);
    const fresh=scoring.filter(t=>!game.payment(prev,t.c));
    if(fresh.length && scoring.length>1 && scoring[1].gain>=2 && fresh.some(t=>t.gain>=2)) {
      const [a,b]=scoring;
      const saved=sum(game.payment(p,b.c))-sum(game.payment(p,a.c));
      const tip=a.gain===b.gain && saved ? spot(a.c)+' or '+spot(b.c)+'? Same points, '+saved+' less on '+spot(a.c)+'.':
        a.gain>b.gain?'Block '+spot(a.c)+'? '+spot(b.c)+' still pays '+b.gain+'.':
        (you?'I can’t block both ':'Try blocking both ')+spot(a.c)+' and '+spot(b.c)+'!';
      return speak(5,tip,tip,name(a.c)+' scores '+a.gain+' for '+fee(game.payment(p,a.c))+
        '. '+name(b.c)+' scores '+b.gain+' for '+fee(game.payment(p,b.c))+'. These are alternatives.');
    }
    if (action.type === 'reserve' || action.type === 'blind') {
      const blind = action.type === 'blind', kept = p.tokens[5] > prev.tokens[5];
      const bridge=kept && fresh.find(t=>t.gain>=2 && game.payment(p,t.c)[5]);
      if(bridge){
        const {c,gain}=bridge;
        const tip='That silk works on '+spot(c)+' too. '+gain+' points!';
        return speak(4,tip,tip,name(c)+' just came within reach for '+fee(game.payment(p,c))+
          '. Silk works on any purchase, even if the reserved card stays in hand.');
      }
      const line = blind ? (you ? 'Going in blind? Bold.' : 'No peeking!') :
        (you ? 'Saving that for later?' : 'Hands off. This one’s mine.');
      const tip = !kept ? (!before.bank[5] ? 'No silk left for that reserve.' : 'That silk went straight back.') :
        p.reserved.length === 3 ? whose + ' reserve is full. Buy to free a slot.' :
        blind ? 'Free silk and the market stays put.' : who + ' got silk and locked in ' + name(card) + '.';
      const needed=card && route(card,p.bonus,p.tokens,after.bank).gap;
      const why=blind?'A blind reserve keeps the same cards on the table. '+whose+' reserve has '+(3-p.reserved.length)+' slots left.' :
        'The card is safe, but buying it takes another turn. '+(needed ?
          who+' still need '+count(needed,'more token')+'.' : who+' already have the payment.');
      return speak(2,line,tip,why);
    }
    if (action.type === 'take') {
      const last = after.bank.findIndex((v,i) => !v && action.take[i]);
      if (last >= 0) {
        const good = colors[last];
        for(const [seat,r] of before.players.entries()){
          if(seat===actor || (!you && seat!==0)) continue;
          const target=market.find(c=>c.points>=2 && c.cost[last]-r.bonus[last]-r.tokens[last]===r.tokens[5]+1 &&
            route(c,r.bonus,r.tokens,after.bank).gap===1 && shortfall(r.bonus,c)<=10);
          if(!target) continue;
          const silk=after.bank[5] && r.reserved.length<3 && sum(r.tokens)<10 && after.decks.some(d=>d.length);
          const tip=silk?good+' gone? Silk still unlocks '+spot(target)+'.':spot(target)+' is stuck one '+good+' short.';
          return speak(5,tip,tip,name(target)+' is worth '+count(target.points,'point')+'. '+
            (silk?'A blind reserve buys the missing silk without a refill, but leaves the card exposed.':
              'A discount or a payment back to the bank can reopen that route.'),actor || seat);
        }
        return speak(1,good+' sold out.',good+' sold out. Silk can cover it.');
      }
      const ready = market.filter(c => game.payment(p,c) && !game.payment(prev,c))
        .sort((a,b) => publicScore(p,b)-publicScore(p,a) ||
          benefit(b,p.bonus).uses-benefit(a,p.bonus).uses);
      if (ready.length) {
        const c=ready[0], ref=name(c), gain=publicScore(p,c);
        const shared=before.players.findIndex((other,i)=>i!==actor && (you || i===0) && game.payment(other,c));
        const race=shared>=0, seat=actor || (race?shared:1);
        const impact=benefit(c,p.bonus);
        const cost='Buying '+ref+' costs '+fee(game.payment(p,c))+'. ';
        if(race){
          const first=you?'I':'You';
          const rivalGain=publicScore(before.players[shared],c);
          return speak(gain>=2 && rivalGain?4:2,'Race you to '+ref+'!',first+' can grab '+spot(c)+' first for '+count(rivalGain,'point')+'.',
            'We both have the price. '+first+' move first between us, so waiting could cost '+(gain?count(gain,'point'):'the discount')+'. '+cost,seat);
        }
        if(gain){
          const total=p.score+gain;
          return speak(2,ref+' is worth '+count(gain,'point')+'. Tempting!',
            ref+' puts '+(you?'you':'me')+' at '+total+'!',
            cost+(gain>c.points?'That includes a patron. ':'')+
            (you?(before.players[1].reserved.length<3?'I could still reserve it before you buy.':'My reserve is full, so I can’t reserve it.'):'Taking it off the table would deny me that score.'));
        }
        const next=ready[1];
        const comparison=next ? 'Compare '+name(next)+'. It helps '+count(benefit(next,p.bonus).uses,'scoring card')+'. ' : '';
        const value=impact.uses ? ref+' cuts '+count(impact.uses,'price')+' by 1.' :
          impact.goal ? ref+' helps with '+impact.goal.name+'.' : ref+' helps no scoring cards.';
        return speak(2,value,value,cost+impact.detail+' '+comparison);
      }
      const pair = action.take.indexOf(2);
      if (pair >= 0) {
        return speak(1, 'Double ' + colors[pair] + '!', after.bank[pair] < 4 ?
          colors[pair] + ' fell below 4. No pairs now.' : 'Still enough ' + colors[pair] + ' for a pair.');
      }
      const target = market.filter(c => c.points).map(c => ({
        c, gap:route(c,p.bonus,p.tokens,after.bank).gap, was:route(c,prev.bonus,prev.tokens,before.bank).gap
      })).filter(t => t.gap && t.gap < t.was).sort((a,b) => a.gap - b.gap)[0];
      const line = you ? pick('Leaving any for me?', 'Packing light, I see.', 'A little of everything, huh?') :
        pick('My camels can carry more.', 'I’m just browsing. For now.', 'I like to keep my options open.');
      return speak(1,line,target ? name(target.c)+' went from '+target.was+' short to '+target.gap+'.' :
        who + ' have room for ' + count(10-sum(p.tokens),'more token') + '.',
        target ? 'That’s a '+target.c.points+'-point card. Collecting moves it closer but leaves it open to a reserve.' :
          'Another take above 10 forces returns. Check what you could buy first.');
    }
    return speak(1,'A quiet market today.',who + ' had no legal move.');
  }

  const goods = t => t.map((v,k) => v && (v>1?v+' ':'')+(colors[k]||'Silk')).filter(Boolean).join(', ');

  // Only printed scores and face-up prices. Do not inspect reserves or simulate a refill.
  function scarcity(s, labels) {
    if (s.over || s.players.some(p => p.score >= s.target)) return null;
    const me = s.players[s.turn], rivals = s.players.filter(p => p !== me);
    const cards = s.rows.flat().filter(c => c?.points).sort((a,b) => b.points-a.points);
    const need = (p,c) => c.cost.map((n,i) => Math.max(0, n-p.bonus[i]-p.tokens[i]));
    const ref = c => (labels[c.art] || colors[c.bonus]).split(' ')[0];
    const score = c => c.points+' pt'+(c.points===1?'':'s');
    const canBuy = c => rivals.some(p => game.payment(p,c));
    if (cards.some(c => game.payment(me,c) && me.score+c.points >= s.target)) return null;

    // One extra silk closes the whole gap, even after returning a spare at ten.
    if (s.bank[5] && me.reserved.length < 3) {
      for (const c of cards) {
        const gap = need(me,c);
        if (sum(gap) !== me.tokens[5]+1 || gap.some((n,i) => n && s.bank[i])) continue;
        const spare = me.tokens.findIndex((n,i) => i<5 && n>Math.max(0,c.cost[i]-me.bonus[i]));
        if (sum(me.tokens) === 10 && spare < 0) continue;
        const contested = canBuy(c), direct = contested || !s.decks.some(d => d.length);
        const give = sum(me.tokens) === 10 ? ' Return 1 '+colors[spare]+'.' : '';
        const choice = direct ? 'Reserve '+ref(c) : 'Reserve blind';
        const trade = contested ? 'A rival can pay, so spend a slot to protect it.' :
          direct ? 'No blind draws left. Securing this card costs a slot.' :
          'A blind draw uses a slot and avoids a refill but leaves the card exposed.';
        const action=direct?{type:'reserve',id:c.id}:{type:'blind',tier:s.decks.findIndex(d=>d.length)+1};
        if(give) action.give=me.tokens.map((_,i)=>Number(i===spare));
        return {kind:'silk',action, scarce:gap.findIndex(Boolean), goal:c.id, short:choice+' for silk · '+(direct?'':ref(c)+' · ')+score(c),
          why:'No '+colors[gap.findIndex(Boolean)]+' left. Silk lets you pay for '+(labels[c.art]||printed(c))+' next turn.'+give+' '+trade};
      }
    }

    // A real bottleneck: one take would fund a specific opposing purchase, and
    // the same take, including required returns, funds one of ours too.
    for (const n of [1,2]) {
      for (let i=0; i<5; i++) {
        if (n===1 ? s.bank[i]!==1 : s.bank[i]<4 || s.bank[i]>=6) continue;
        const threat = cards.find(c => rivals.some(p => {
          const gap = need(p,c);
          return shortfall(p.bonus,c)<=10 && gap[i]===n+p.tokens[5] && sum(gap)===gap[i];
        }));
        if (!threat) continue;
        for (const c of cards) {
          const gap = need(me,c);
          if (canBuy(c) || gap[i]<n || sum(gap)-me.tokens[5]<n || shortfall(me.bonus,c)>10) continue;
          const take = [0,0,0,0,0,0];
          take[i] = n;
          if (n===1) {
            const others = [0,1,2,3,4].filter(k => k!==i && s.bank[k]).sort((a,b) => gap[b]-gap[a]);
            for (const k of others.slice(0,2)) take[k] = 1;
          }
          const give = game.discards(s,{type:'take',take}).find(g => !g[i] && game.payment({
            bonus:me.bonus,tokens:me.tokens.map((v,k) => v+take[k]-g[k])},c));
          if (!give) continue;
          const cost = sum(give) ? ' Return '+goods(give)+'.' : '';
          const block = n===1 ? 'A rival needs that last '+colors[i] : 'A rival can no longer take 2 '+colors[i];
          return {kind:n===1?'last':'pair',scarce:i,goal:c.id,contested:threat.id,short:'Take '+(n===1?'last ':'2 ')+colors[i]+' for '+ref(c)+' · '+score(c),
            action:sum(give)?{type:'take',take,give}:{type:'take',take},
            why:'Take '+goods(take)+'.'+cost+' You can pay for '+(labels[c.art]||printed(c))+' if it stays open. '+block+' for '+(labels[threat.art]||printed(threat))+'.'};
        }
      }
    }
    return null;
  }

  // Find the shortest legal sequence of up to three takes, assuming the
  // current market and supply stay available between our turns.
  function directRoute(s, card, takes, limit=3) {
    const me=s.players[s.turn];
    const price=card.cost.map((n,i)=>Math.max(0,n-me.bonus[i]));
    if(sum(price)>10) return null;
    function search(tokens,bank,left,choices){
      const need=price.map((n,i)=>Math.max(0,n-tokens[i]));
      const gap=sum(need)-tokens[5];
      if(gap<=0) return [];
      if(gap>3*left) return null;
      // A stack of four or five supports just one double before it falls
      // below four. Prune routes that need more doubles than are possible.
      let wild=0;
      for(let i=0;i<5;i++){
        const pairs=Math.min(left,Math.max(0,Math.floor((bank[i]-2)/2)));
        wild+=Math.max(0,need[i]-Math.min(bank[i],left+pairs));
      }
      if(wild>tokens[5]) return null;
      const table={...s,bank,players:[{...me,tokens}],turn:0};
      const moves=choices || game.moves(table).filter(a=>a.type==='take');
      // Recheck doubles on every take. Try concentrated needs first.
      const useful=a=>sum(need.map((n,i)=>Math.min(n,a.take[i])*(10+n)));
      for(const a of moves.slice().sort((u,v)=>useful(v)-useful(u))){
        const hand=tokens.map((n,i)=>n+a.take[i]);
        const missing=sum(price.map((n,i)=>Math.max(0,n-hand[i])))-hand[5];
        if(missing>=gap || missing>3*(left-1)) continue;
        const give=game.discards(table,a).find(g=>g.every((n,i)=>
          !n || (i<5 && hand[i]-n>=price[i]) || (i===5 && missing+n<=0)));
        if(!give) continue;
        const next=hand.map((n,i)=>n-give[i]);
        const rest=search(next,bank.map((n,i)=>n-a.take[i]+give[i]),left-1);
        if(rest) return [sum(give)?{...a,give}:a,...rest];
      }
      return null;
    }
    for(let depth=1;depth<=limit;depth++){
      const route=search(me.tokens,s.bank,depth,takes);
      if(route) return route;
    }
    return null;
  }

  // Rank direct buys by points per turn, breaking ties in favor of a safer supply.
  const byTempo=(a,b)=>b.gain*a.turns-a.gain*b.turns || a.turns-b.turns ||
    a.exposed-b.exposed || Number(b.held)-Number(a.held) || a.gap-b.gap;

  function purchaseRoute(s,t,takes){
    const me=s.players[s.turn];
    // Six of one good can take four collections even at a full table.
    const limit=s.rules>=6 && t.c.cost.filter(Boolean).length===1?4:3;
    const steps=t.paid?[]:directRoute(s,t.c,takes,limit);
    if(!steps) return null;
    const due=t.c.cost.map((v,i)=>Math.max(0,v-me.bonus[i]-me.tokens[i]));
    const exposed=due.filter((v,i)=>v && v>=s.bank[i]).length;
    return {...t,steps,due,exposed,turns:steps.length+1};
  }

  // Work back from the finish line. Look at one or two purchases in the
  // next four personal turns. No future market, patron or rival draws.
  function scoringPlan(ctx,options,takes,spot){
    const {state:s,me,rivals}=ctx;
    const left=s.target-me.score;
    if(award(me.bonus,s.charters)) return null;
    const visible={...s,decks:[[],[],[]],charterDeck:[]};
    const advance=(table,action)=>({...game.apply(table,action),turn:0});
    const buy=t=>({type:'buy',id:t.c.id});
    const net=(c,bonus)=>c.cost.map((n,i)=>Math.max(0,n-bonus[i]));
    const minus=(cost,hand)=>cost.map((n,i)=>Math.max(0,n-hand[i]));
    const usable=options.filter(t=>t.paid || t.held || !ctx.ready.has(t.c));
    const possiblePatron=s.charters.some(p=>shortfall(me.bonus,p)<=2);
    if(!possiblePatron && usable.map(t=>t.gain).sort((a,b)=>b-a).slice(0,2).reduce((a,b)=>a+b,0)<left) return null;
    let best;
    function consider(picks,sequence){
      if(best && sequence.length>best.sequence.length) return;
      // Both purchases use one hand. Replaying them also accounts for Silk,
      // returned goods, the first discount and any visible patron exactly once.
      let table=visible;
      const cards=[];
      for(const a of sequence){
        const before=table.players[0];
        if(a.type==='buy' && !game.payment(before,picks[cards.length].c)) return;
        table=advance(table,a);
        const after=table.players[0];
        if(a.type==='buy'){
          const t=picks[cards.length];
          const patron=after.charters.length>before.charters.length?after.charters.at(-1):null;
          cards.push({id:t.c.id,spot:spot(t),points:after.score-before.score,patron:patron?.name,
            price:net(t.c,before.bonus)});
        }
      }
      const score=table.players[0].score;
      if(score<s.target) return;
      const shared=me.tokens.slice();
      for(const card of cards){
        card.missing=minus(card.price,shared);
        for(let i=0;i<5;i++) shared[i]=Math.max(0,shared[i]-card.price[i]);
      }
      const saved=picks.length===2 && picks[1].c.cost[picks[0].c.bonus]>me.bonus[picks[0].c.bonus];
      const exposed=sum(picks.map(t=>t.held?0:Math.max(0,...rivals.map(r=>
        4-route(t.c,r.player.bonus,r.player.tokens,s.bank).gap))));
      const repeat=sequence[0].take && sequence[1]?.take?.join()===sequence[0].take.join();
      // Prefer shorter routes, then the larger score and a safer market.
      const rank=[sequence.length,-score,cards.length,exposed,sequence.findIndex(a=>a.type==='buy'),
        -Number(!!repeat),-Number(saved)];
      const diff=best && rank.findIndex((n,i)=>n!==best.rank[i]);
      if(!best || (diff>=0 && rank[diff]<best.rank[diff])) best={rank,picks,cards,sequence,score,saved};
    }
    for(const a of usable){
      if(a.gain<left) continue;
      const path=directRoute(s,a.c,takes);
      if(path) consider([a],[...path,buy(a)]);
    }
    for(const a of usable){
      if(a.gain>=left || a.gap>6) continue;
      const bonus=addBonus(me.bonus,a.c);
      const patrons=s.charters.filter(p=>p!==a.prize);
      const first=net(a.c,me.bonus);
      for(const b of usable){
        if(a===b || ctx.ready.has(b.c)) continue;
        const prize=award(addBonus(bonus,b.c),patrons);
        if(a.gain+b.c.points+(prize?.points||0)<left) continue;
        const second=net(b.c,bonus);
        const total=first.map((n,i)=>n+second[i]);
        if(sum(minus(total,me.tokens))-me.tokens[5]>6) continue;
        // Collect before both buys. Add bonuses back once because directRoute
        // expects a printed price and deducts the current discounts itself.
        if(!a.paid && sum(total)<=10){
          const cost=total.map((n,i)=>n+me.bonus[i]);
          const together=directRoute(s,{cost},takes,2);
          if(together){
            const last=together.at(-1);
            if(last?.give){
              // Prefer returning a color neither card needs.
              const prev=together.slice(0,-1).reduce(advance,visible);
              const spare=game.discards(prev,last).find(g=>g.every((n,i)=>!n || (i<5 && !total[i])));
              if(spare) last.give=spare;
            }
            consider([a,b],[...together,buy(a),buy(b)]);
          }
        }
        // Spending between takes may free hand space or put goods back.
        if(!a.paid && !a.oneTake) continue;
        const starts=a.paid?[null]:takes.filter(t=>game.payment({
          ...me,tokens:me.tokens.map((n,i)=>n+t.take[i])},a.c));
        for(const start of starts){
          const returns=start?game.discards(s,start):[null];
          for(const give of returns){
            const move=give && sum(give)?{...start,give}:start;
            const ready=move?advance(visible,move):visible;
            if(!game.payment(ready.players[0],a.c)) continue;
            const next=advance(ready,buy(a));
            const path=directRoute(next,b.c,undefined,move?1:2);
            if(path) consider([a,b],[...(move?[move]:[]),buy(a),...path,buy(b)]);
          }
        }
      }
    }
    if(!best) return null;
    const {picks,cards,sequence,score,saved}=best;
    const refs=cards.map(c=>c.spot);
    const total=refs.join(' + ')+' can get you to '+score+' in '+count(sequence.length,'turn')+'.';
    const saving=saved?refs[0]+' saves 1 '+colors[picks[0].c.bonus]+' on '+refs[1]+'.':'';
    const cheap=options.find(t=>t.paid && !t.gain && !picks.includes(t) &&
      cards.every(c=>!c.price[t.c.bonus]));
    const contrast=cheap?spot(cheap)+' gives '+colors[cheap.c.bonus]+
      (cards.length===2?', which neither card needs.':', which '+refs[0]+' doesn’t need.'):'';
    // Compare against a tempting quick buy. Include any patron it would
    // earn in this order before saying the alternative falls short.
    let comparison='', pair;
    if(cards.length===2){
      const anchor=cards[0].points>cards[1].points?picks[0]:picks[1];
      const easy=options.filter(t=>!picks.includes(t) && t.gain && (t.paid || t.oneTake))
        .sort((a,b)=>b.gain-a.gain || a.gap-b.gap);
      for(const t of easy){
        const bonus=addBonus(addBonus(me.bonus,t.c),anchor.c);
        const patron=award(bonus,s.charters.filter(c=>c!==t.prize));
        const result=me.score+t.gain+anchor.c.points+(patron?.points||0);
        if(result>=s.target) continue;
        comparison=spot(t)+' then '+spot(anchor)+' would leave you at '+result+'.';
        // A printed-points comparison is only fair when no patron or
        // different purchase order changes the arithmetic.
        if(!patron && !t.prize && cards.every(c=>!c.patron) && anchor.c.points<left){
          const partner=picks.find(q=>q!==anchor);
          const full=sum(anchor.c.cost),price=sum(net(anchor.c,me.bonus));
          pair={anchor:spot(anchor),points:anchor.c.points,full,price,
            right:spot(partner),other:spot(t),otherId:t.c.id,
            rightPoints:partner.c.points,otherPoints:t.gain};
        }
        break;
      }
    }
    return {kind:'closing',action:sequence[0],sequence,cards,score,saving,contrast,comparison,pair,
      short:total,why:[saving,contrast,'This assumes the cards and goods stay available.'].filter(Boolean).join(' ')};
  }

  // A color can be impossible to collect even with a nearly empty hand.
  // Count the current hand, bank, bonuses and Silk once, without guessing
  // when a rival might spend tokens. Isolate one bottleneck at a time.
  function supplyGap(s,c){
    const me=s.players[s.turn];
    const due=c.cost.map((n,i)=>Math.max(0,n-me.bonus[i]));
    if(sum(due)>10) return null;
    const available=due.map((_,i)=>me.tokens[i]+s.bank[i]);
    const short=due.map((n,i)=>Math.max(0,n-available[i]));
    if(short.filter(Boolean).length!==1) return null;
    const i=short.findIndex(Boolean), wild=me.tokens[5], gap=short[i]-wild;
    if(gap<=0) return null;
    const label=colors[i];
    const math=due[i]+' '+label+' needed. Hand + bank cover '+available[i]+(wild?' plus '+wild+' Silk':'')+'.';
    return {i,label,gap,math,why:'Still '+gap+' short. Each '+label+' discount or extra Silk covers one.'};
  }

  // A priority is a player's choice of goal, never a game action. Recalculate
  // its route against the current bank. A refill must not inherit the old goal.
  function priority(s,kind,labels=[],focus){
    if(s.over || s.turn!==0 || !['points','discount','patron'].includes(kind)) return null;
    const ctx=context(s,'standard');
    const {me,available}=ctx;
    const spot=c=>me.reserved.includes(c)?'reserve #'+(me.reserved.indexOf(c)+1):
      labels[c.art]?.split(' ')[0] || 'ABCD'[s.rows[c.tier-1].indexOf(c)]+'‑'+'I'.repeat(c.tier);
    const owned=id=>me.bought.some(c=>c.id===id);
    const ask=(short,question)=>({ask:short,question});
    if(focus?.patron && !s.charters.some(p=>p.id===focus.patron)){
      if(me.charters.some(p=>p.id===focus.patron)) return null;
      return ask('Patron gone','Patron claimed. What now?');
    }
    if(focus && owned(focus.id)){
      if(kind!=='patron') return null;
      focus={patron:focus.patron};
    }
    const pinned=focus?.id && available.find(c=>c.id===focus.id);
    if(focus?.id && !pinned) return ask(focus.spot+' gone',focus.spot+' taken. What now?');
    const takes=game.moves(s).filter(a=>a.type==='take');
    const routes=[];
    for(const c of available){
      const paid=game.payment(me,c);
      if(!paid && buyer(ctx,c) && c!==pinned) continue;
      const gain=c.points+(award(addBonus(me.bonus,c),s.charters)?.points||0);
      const plan=purchaseRoute(s,{c,paid,gain,held:me.reserved.includes(c),
        gap:route(c,me.bonus,me.tokens,s.bank).gap},takes);
      if(plan) routes.push(plan);
    }
    const goal=routes.find(t=>t.c===pinned);
    if(pinned && !goal){
      const i=pinned.cost.findIndex((v,k)=>v>me.bonus[k]+me.tokens[k]+s.bank[k]);
      return i<0?ask('Rethink?', 'Route changed. What now?'):
        ask(colors[i]+' short','Short on '+colors[i]+'. What now?');
    }
    if(goal && !goal.paid && buyer(ctx,pinned) && me.reserved.length<3 && sum(me.tokens)<10){
      return {kind:'priority',focus,short:'Protect '+spot(pinned)+'.',benefit:'A rival can buy it now.',
        why:'Reserve it now to keep it safe.'+(s.bank[5]?' You also get Silk.':''),
        action:{type:'reserve',id:pinned.id}};
    }
    const targets=routes.filter(t=>t.gain).sort(byTempo);
    function tip(t,short,benefit,why,patron){
      const action=t.steps[0] || {type:'buy',id:t.c.id};
      return {kind:'priority',focus:{id:t.c.id,spot:spot(t.c),patron:patron?.id},action,short,benefit,why,steps:t.steps};
    }
    const setup=t=>t.paid?'You can buy it now.':count(t.steps.length,'take')+' and a buy.';
    const easy=routes.filter(t=>t.turns<=3 || t===goal);
    // Some deals have no direct scoring buy. Test whether one discount or
    // one reservation would put a specific card within the actual supply.
    if(s.rules>=6 && kind!=='patron' && (!targets.length || kind==='discount')){
      const blocked=available.filter(c=>c.points && !buyer(ctx,c))
        .map(c=>({c,short:supplyGap(s,c)})).filter(x=>x.short?.gap===1)
        .sort((a,b)=>b.c.points-a.c.points);
      for(const {c,short} of blocked){
        const {label,i,math}=short;
        const target=spot(c);
        const lesson={target,points:c.points,math,label};
        const result='One '+label+' discount covers the gap on '+target+'.';
        if(kind==='discount'){
          const pick=easy.filter(t=>t.c.bonus===i && (!goal || goal===t))
            .sort((a,b)=>a.turns-b.turns || b.gain-a.gain)[0];
          const other=easy.find(t=>t.c.bonus!==i && !t.gain);
          if(pick && other){
            const source=spot(pick.c);
            const why=source+' saves 1 '+label+'. '+spot(other.c)+' saves none of that color.';
            return {...tip(pick,source+' helps '+target,result,math+' '+why),
              bridge:{...lesson,right:source,other:spot(other.c),why}};
          }
        }
        if(!targets.length && !goal && !me.reserved.includes(c) && s.bank[5] &&
           me.reserved.length<3 && sum(me.tokens)<10){
          const why='Taking goods just moves them from the bank to your hand. Silk covers the missing '+label+'.';
          return {kind:'priority',focus:{id:c.id,spot:target},action:{type:'reserve',id:c.id},
            short:'Reserve '+target+' for Silk.',benefit:math,why:math+' '+why,
            bridge:{...lesson,right:'Reserve for Silk',other:'Take goods',why}};
        }
      }
    }
    if(kind==='discount'){
      // Value a discount by the scoring cards it still reduces after bonuses.
      const choices=easy.map(t=>{
        const i=t.c.bonus;
        const helps=targets.filter(q=>q!==t && q.c.cost[i]>me.bonus[i]);
        return {t,helps,value:sum(helps.map(q=>q.gain))/t.turns};
      }).filter(x=>x.helps.length).sort((a,b)=>b.value-a.value || byTempo(a.t,b.t));
      const pick=goal?choices.find(x=>x.t===goal):choices[0];
      if(goal && !pick) return ask('New plan?', 'Discount lost value. What now?');
      if(pick){
        const {t,helps}=pick;
        const name=colors[t.c.bonus];
        const effect='Saves 1 '+name+' on '+count(helps.length,'target')+'.';
        // Compare the complete detour, including the setup buy and the goods
        // it spends. Never assume a future refill or an opponent's return.
        let after={...s,decks:[[],[],[]],charterDeck:[]};
        for(const a of [...t.steps,{type:'buy',id:t.c.id}]){
          after={...game.apply(after,a),turn:0};
        }
        const nextTakes=game.moves(after).filter(a=>a.type==='take');
        const follow=helps.map(q=>{
          const path=directRoute(after,q.c,nextTakes);
          return path && {q,via:t.turns+path.length+1};
        }).filter(Boolean).sort((a,b)=>(a.via-a.q.turns)-(b.via-b.q.turns));
        let why=setup(t)+' '+effect;
        if(follow.length){
          const {q,via}=follow[0];
          const timing=via===q.turns?' either way':' directly or '+via+' via '+spot(t.c);
          why=spot(q.c)+' takes '+count(q.turns,'turn')+timing+'. You keep the '+name+' discount.';
        }
        const result=tip(t,spot(t.c)+' · '+name+' discount',effect,why);
        if(follow.length){
          const {q,via}=follow[0];
          result.detour={target:spot(q.c),direct:q.turns,via};
        }
        return result;
      }
    }
    if(kind==='patron'){
      const patrons=s.charters.filter(p=>!focus?.patron || p.id===focus.patron)
        .sort((a,b)=>shortfall(me.bonus,a)-shortfall(me.bonus,b));
      for(const patron of patrons){
        const helps=t=>patron.cost[t.c.bonus]>me.bonus[t.c.bonus];
        const toward=easy.filter(helps).sort((a,b)=>a.turns-b.turns || b.gain-a.gain || a.gap-b.gap);
        const t=goal && helps(goal)?goal:toward[0];
        if(!t) continue;
        const i=t.c.bonus, left=shortfall(me.bonus,patron)-1;
        const progress=left?count(left,'card')+' left after this buy.':'This buy meets every requirement.';
        return tip(t,spot(t.c)+' for '+patron.name,progress,
          'This brings you to '+(me.bonus[i]+1)+' of '+patron.cost[i]+' '+colors[i]+' cards for '+patron.name+'. '+progress,patron);
      }
      if(focus) return ask('New plan?','No quick patron route. What now?');
    }
    const t=kind==='points' && goal?goal:targets[0];
    if(!t) return null;
    const sameTime=targets.filter(q=>q.turns===t.turns && q.gain<t.gain);
    const other=sameTime.find(q=>q.c.bonus===t.c.bonus) || sameTime[0];
    const reason=other?spot(other.c)+' pays '+other.gain+' in the same time.':setup(t);
    const title=(t.paid?'Buy ':'Aim for ')+spot(t.c)+'.';
    const benefit=count(t.gain,'point')+(t.paid?' now.':' in '+count(t.turns,'turn')+'.');
    const result=tip(t,title,benefit,benefit+' '+reason);
    if(other) result.compareScore=spot(t.c)+' earns '+t.gain+' points. '+reason;
    return result;
  }

  // A seat that has already acted cannot end this round. Treat its scoring
  // opportunities as urgent only if there is no finish left this round.
  function finishingReplies(reply,target) {
    const finishes=reply.filter(r=>r.score>=target);
    const immediate=finishes.filter(r=>r.later);
    return (immediate.length?immediate:finishes).sort((a,b)=>margin(b,a));
  }

  // A single teaching point before a decision. All projections use the open
  // table, this player's hand and publicly known opposing reservations.
  function lesson(s,labels=[],changed=false,focus=null) {
    if (s.over || s.turn!==0) return null;
    const ctx=context(s,'standard');
    const {me,board,available,rivals,reply,pending,leader}=ctx;
    const say=(kind,short,why,action)=>({kind,short,why,action});
    const buyCard=c=>({type:'buy',id:c.id});
    const collect=t=>sum(t.give)?{type:'take',take:t.take,give:t.give}:{type:'take',take:t.take};
    const name=c=>labels[c.art] || printed(c);
    const spot=t=>{
      if(t.held) return 'reserve #'+(me.reserved.indexOf(t.c)+1);
      if(labels[t.c.art]) return labels[t.c.art].split(' ')[0];
      const row=s.rows.findIndex(r=>r.includes(t.c));
      return 'ABCD'[s.rows[row].indexOf(t.c)]+'‑'+'I'.repeat(row+1);
    };
    const pts=n=>count(n,'point');
    const high=Math.max(me.score,leader.score), late=high>=10;
    const middle=!late && s.players.every(p=>p.bought.length>=3);
    const takes=game.moves(s).filter(a=>a.type==='take');
    const linedUp=available.map(c=>{
      const prize=award(addBonus(me.bonus,c),s.charters);
      const gain=c.points+(prize?.points || 0);
      const paid=game.payment(me,c);
      const path=route(c,me.bonus,me.tokens,s.bank);
      // Keep the actual take and returns so the lesson can name a legal route.
      const take=!paid && path.price<=10 && path.gap<=3 && takes.find(a=>
        game.payment({...me,tokens:me.tokens.map((n,i)=>n+a.take[i])},c));
      const give=take && game.discards(s,take).find(g=>
        game.payment({...me,tokens:me.tokens.map((n,i)=>n+take.take[i]-g[i])},c));
      return {c,paid,oneTake:!!give,take:take?.take,give,prize,gain,gap:path.gap,held:me.reserved.includes(c)};
    }).sort((a,b)=>Number(!!b.paid)-Number(!!a.paid) || Number(b.oneTake)-Number(a.oneTake) ||
      (a.paid?b.gain-a.gain || Number(b.held)-Number(a.held) || sum(a.paid)-sum(b.paid):
        a.gap-b.gap || b.gain-a.gain));
    const scoring=linedUp.filter(t=>t.gain);
    const best=scoring.find(t=>t.paid);
    const rivalsLeft=pending?finalTurns(pending):'Nobody gets another turn.';
    const replyName=r=>board.includes(r.card)?name(r.card):r.card?'a reserved '+colors[r.card.bonus]+' card':r.charter?.name;
    const afterBuy=(c,prize)=>responses(ctx,prize?s.charters.filter(g=>g!==prize):s.charters)
      .filter(r=>r.later && (!c || r.card!==c)).sort((a,b)=>margin(b,a))[0];
    const banked=award(me.bonus,s.charters);
    const gain=Math.max(best?.gain || 0,banked?.points || 0);
    if (high>=s.target || me.score+gain>=s.target) {
      // Use the engine's existing final-round decision to account for ties,
      // non-purchase patron claims and replies from the remaining seats.
      const pick=decide(s,'standard');
      const final=high>=s.target;
      const buy=pick.action.type==='buy', earned=pick.score-me.score;
      const card=buy?name(pick.card):'';
      const defense=guardReply(ctx,pick.action,labels);
      if(defense) return say('threat',defense.label,
        (buy?card+' would put you at '+pick.score+'. ':'')+defense.why,defense.fix);
      const detail=buy?'That adds '+pts(earned)+
        (pick.charter?' including '+pick.charter.name:'')+'. ':
        pick.charter?pick.charter.name+' scores without adding a purchase. ':'';
      if (!final && pick.score<s.target) {
        const closing=best?.gain===gain?best:null;
        const answer=afterBuy(closing?.c,closing?.prize || banked);
        const move=closing?name(closing.c):banked.name;
        return say('finish','Check the reply before hitting '+s.target,
          move+' gets you to '+(me.score+gain)+'. '+rivalsLeft+' '+(answer?.gain?
            opponent(s,answer.seat)+' can reach '+answer.score+' with '+replyName(answer)+'. '+(answer.score===me.score+gain?'Fewer purchases win a tie.':'Check if you can block that route first.'):
            'Compare the scores before starting the final round.'),pick.action);
      }
      const counter=afterBuy(pick.card,pick.charter);
      const rival=counter && margin(counter,leader)>0?counter:leader;
      const risk=rival===counter && counter.score>=pick.score && counter.gain ?
        ' '+opponent(s,counter.seat)+' could reach '+counter.score+' with '+replyName(counter)+'.' : '';
      const result=pick.score===rival.score?' Fewer purchases win a tie. You’d have '+(me.bought.length+Number(buy))+' to their '+rival.bought+'.':
        pick.score<leader.score?' That still leaves you '+pts(leader.score-pick.score)+' behind.':
        final?' A discount has no future turn to pay off.':'';
      return say('finish',buy?card+' takes you to '+pick.score:final?'Last turn. Count points now.':'A patron can get you to '+pick.score,
        detail+rivalsLeft+risk+result,pick.action);
    }
    const finishes=finishingReplies(reply,s.target);
    const threat=finishes[0];
    if (threat) {
      const c=threat.card, who=opponent(s,threat.seat);
      const block=board.includes(c);
      const ref=replyName(threat);
      const buy=block && game.payment(me,c);
      const why=who+' could reach '+threat.score+' with '+ref+(c && threat.charter?' and '+threat.charter.name:'')+'. ';
      if (buy) {
        const defense=guardReply(ctx,buyCard(c),labels);
        if(defense) return say('threat',defense.label,defense.why,defense.fix);
        return say('threat','Buy '+ref+' to deny '+pts(threat.gain),why+'Buying it takes that finish off the table.',buyCard(c));
      }
      if (block && me.reserved.length<3) {
        const other=finishes.find(r=>r.card!==c);
        if (other) return say('threat','Two routes to '+s.target,why+'Reserving it costs a turn and still leaves '+replyName(other)+' open. Prioritize scoring.');
        const reserve={type:'reserve',id:c.id};
        const give=game.discards(s,reserve)[0];
        if(sum(give)) reserve.give=give;
        return say('threat','Reserve '+ref+' to block '+threat.score,why+'They would have to find a different finish.',reserve);
      }
      return say('threat','A rival can reach '+threat.score,why+(block?'Your reserve is full. ':'That route can’t be reserved away. ')+
        (best?name(best.c)+' scores '+pts(best.gain)+' now.':'Check your fastest scoring reply.'));
    }

    const closing=scoringPlan(ctx,linedUp,takes,spot);
    if(closing) return closing;
    if(focus?.action) return focus;
    const path=t=>name(t.c)+' ('+pts(t.gain)+(t.prize?' with '+t.prize.name:'')+')';
    const timing=t=>t.paid?'ready now':t.oneTake?'one take away':count(t.gap,'token')+' short';
    const setup=t=>'Take '+goods(t.take)+'. '+(sum(t.give)?'Return '+goods(t.give)+'. ':'');
    const race=best && !best.held && buyer(ctx,best.c);
    if (best && (race || best.prize || best.held && late)) {
      const why=race?opponent(s,race.seat)+' could buy it for '+(race.gain?pts(race.gain):'the discount')+' before your next turn.':
        best.held?'Buying from your reserve leaves the market unchanged. Rivals get no new card to buy.':
        best.prize.name+' adds '+pts(best.prize.points)+' to the printed score. Compare that total with other buys.';
      const tip=best.prize?spot(best)+' + '+best.prize.name+' = '+pts(best.gain):
        best.held?spot(best)+' scores '+best.gain+' without a refill':spot(best)+' scores '+best.gain+'. A rival can buy it.';
      return say('score',tip,why,buyCard(best.c));
    }
    const inReach=scoring.filter(t=>t.paid || t.oneTake);
    const big=scoring.filter(t=>t.c.tier===3 && t.c.points>=3);
    const lock=scoring.find(t=>!t.paid && !t.held && t.gap===1 && t.c.points>=2 && buyer(ctx,t.c));
    if (lock && s.bank[5] && me.reserved.length<3 && sum(me.tokens)<10 && (!best || best.gain<lock.gain)) {
      return say('race','Reserve '+spot(lock)+'. Silk covers the gap.',
        opponent(s,buyer(ctx,lock.c).seat)+' can buy it. Silk covers the last token so you can score '+pts(lock.c.points)+' next turn.',{type:'reserve',id:lock.c.id});
    }
    if (changed && middle && big.length) {
      const t=big[0];
      return say('midgame',spot(t)+' · '+pts(t.gain)+' · '+timing(t),
        'Everyone owns at least three cards. '+path(t)+' is '+timing(t)+'. '+(t.paid?'Another setup turn risks losing time.':
        t.oneTake?setup(t)+'Buying takes a second turn.':'Count the buy turn too. A discount needs to save a turn to pay off.'),
        t.paid?buyCard(t.c):t.oneTake?collect(t):undefined);
    }
    const pair=[...inReach.filter(t=>t.gain>=3 || me.score+t.gain>=s.target),
      ...inReach.filter(t=>t.gain<3 && me.score+t.gain<s.target),...scoring.filter(t=>!t.paid && !t.oneTake)].slice(0,2);
    function backup(){
      return say('backup',spot(pair[0])+' for '+pair[0].gain+' or '+spot(pair[1])+' for '+pair[1].gain,
        'At '+high+' points the leader is close. '+pair.map(t=>path(t)+' is '+timing(t)+'.').join(' ')+
        ' If one disappears, check the other before spending.');
    }
    if (late && changed && pair.length===2 && (s.rules<6 || s.players.length!==4 || best)) return backup();
    const pressure=scarcity(s,labels);
    if (pressure && (!best || best.gain<3)) return pressure;
    const loaded=rivals.find(r=>sum(r.player.tokens)>=8);
    if (loaded && best && !best.held) {
      const held=sum(loaded.player.tokens);
      return say('supply',name(best.c)+' scores '+pts(best.gain)+' now',
        opponent(s,loaded.seat)+' holds '+held+' tokens. Taking three would put them over ten, so they may buy and return goods. Check the bank again after their turn.',buyCard(best.c));
    }
    const rivalScore=reply.filter(r=>r.gain>=3 && board.includes(r.card)).sort((a,b)=>b.gain-a.gain)[0];
    if (rivalScore && (!best || rivalScore.gain>best.gain) && me.reserved.length<3) {
      return say('block','A rival can score '+rivalScore.gain+' on '+name(rivalScore.card).split(' ')[0],
        opponent(s,rivalScore.seat)+' could score '+pts(rivalScore.gain)+' there. A reserve blocks it, but costs a turn'+
        (best?' you could use to score '+pts(best.gain)+' on '+name(best.c):' and one of your three slots')+'.');
    }
    const keep=inReach.find(t=>t.paid && !t.paid[5] && (!best || t.gain>=best.gain));
    const spend=inReach.find(t=>t.paid?.[5]);
    if (keep && spend) return say('saveSilk','Keep silk with '+name(keep.c),
      path(keep)+' leaves your silk intact. '+path(spend)+' uses '+spend.paid[5]+' silk. Save it for a scarce good.',buyCard(keep.c));
    if (!inReach.length && s.round%3===0 && s.round<=21 && me.score<s.round/3*2) {
      const pace=s.round/3*2;
      return say('pace','Round '+s.round+' pace check. Aim for '+pace+'.',
        'You have '+me.score+'. Two points every three turns is a practice goal. '+
        (scoring.length?path(scoring[0])+' is '+timing(scoring[0])+'.':'Skip discounts that do not speed up a scoring buy.'));
    }
    // Three rivals act before our next buy. Test both alternatives against
    // the same post-return hand, without drawing cards or guessing replies.
    if (s.rules>=6 && s.players.length===4 && !best) {
      const near=inReach.filter(t=>t.c.points && !t.prize && !ctx.ready.has(t.c))
        .sort((a,b)=>b.gain-a.gain);
      for (const main of near) {
        if (main.held || near.length<2) continue;
        for (const take of takes) for (const give of game.discards(s,take)) {
          if (give[5]) continue;
          const tokens=me.tokens.map((v,i)=>v+take.take[i]-give[i]);
          const payable=t=>game.payment({...me,tokens},t.c);
          if (!payable(main)) continue;
          const spare=near.find(t=>t!==main && payable(t));
          if (!spare) continue;
          const other=scoring.filter(t=>t.c.points && !payable(t)).map(t=>({
            t, gap:route(t.c,me.bonus,tokens,s.bank).gap
          })).sort((a,b)=>a.gap-b.gap)[0];
          if (!other) continue;
          const action=sum(give)?{...take,give}:take;
          const clue='Suppose you take '+goods(take.take)+' for '+spot(main)+' (+'+main.gain+').'+
            (action.give?' Return '+goods(give)+'.':'');
          const why='The same take covers '+spot(spare)+' for '+pts(spare.gain)+'. '+
            spot(other.t)+' is still '+count(other.gap,'token')+' short.';
          const price=t=>t.c.cost.map((v,i)=>Math.max(0,v-me.bonus[i]));
          return {...say('backup',spot(main)+' or '+spot(spare),clue+' '+why,action),
            fallback:{target:spot(main),right:spot(spare),other:spot(other.t),clue,why,
              hand:tokens,prices:[price(spare),price(other.t)]}};
        }
      }
    }
    if (late && pair.length===2 && (!best || s.round%2)) return backup();
    if (best) {
      const free=linedUp.find(t=>t.paid && !t.gain);
      return say('points',name(best.c)+' scores '+pts(best.gain)+' now',
        free?name(free.c)+' scores nothing this turn. Its discount needs to save a future move to justify the delay.':
          best.held?'Buying from reserve leaves no new card for your rivals.':'Waiting gives a rival time to reserve it.',buyCard(best.c));
    }
    // Score per turn includes the buy itself. Do not recommend a race
    // against a player already able to buy the card.
    const routes=[];
    for(const t of scoring){
      if(buyer(ctx,t.c) || t.gap>9) continue;
      const plan=purchaseRoute(s,t,takes);
      if(plan?.steps.length) routes.push(plan);
    }
    routes.sort(byTempo);
    const lead=routes[0];
    if(!lead){
      if(s.rules>=6){
        const alternative=priority(s,'points',labels);
        if(alternative?.bridge) return alternative;
      }
      const aim=scoring[0];
      const need=aim?.c.cost.findIndex((v,i)=>v>me.bonus[i]+me.tokens[i]+s.bank[i]+me.tokens[5]);
      if(need>=0) return say('supply',name(aim.c)+' needs more '+colors[need],
        'Even the whole bank falls short. Look for a '+colors[need]+' discount or switch targets.');
      return null;
    }
    const first=lead.steps[0];
    const start='Take '+goods(first.take)+'. '+(first.give?'Return '+goods(first.give)+'. ':'');
    const other=routes.slice(1);
    const upgrade=t=>{
      const more=lead.due.map((n,i)=>n-t.due[i]);
      return !me.tokens[5] && more.every(n=>n>=0) && more.filter(Boolean).length===1?more:null;
    };
    const sameTime=other.filter(t=>t.turns===lead.turns && t.gain<lead.gain);
    const slower=other.find(t=>t.gain<=lead.gain && t.turns>lead.turns);
    const quicker=other.find(t=>t.turns<lead.turns && lead.gain*t.turns>t.gain*lead.turns);
    const time=t=>count(t.turns,'turn');
    const score=t=>pts(t.gain)+(t.prize?' with '+t.prize.name:'');
    const compare=t=>spot(lead)+' gives you '+score(lead)+' in '+time(lead)+'. '+
      spot(t)+' gives you '+score(t)+' in '+time(t)+'. Both include the buy.';
    function suggest(benefit,why,alt){
      const target=spot(lead);
      const items=goods(first.take).replace(/, ([^,]+)$/,' and $1');
      return {...say('tempo','Take '+items+' for '+target+'.',why,first),benefit,target,steps:lead.steps,goal:lead.c.id,
        compareScore:alt?target+' earns '+score(lead)+'. '+spot(alt)+' earns '+score(alt)+' in the same time.':''};
    }
    if(sameTime.length){
      const alt=sameTime.find(upgrade) || sameTime[0];
      const more=upgrade(alt);
      const i=more?.findIndex(Boolean);
      const why='In '+time(lead)+' you can score '+score(lead)+' on '+spot(lead)+' or '+score(alt)+' on '+spot(alt)+'.'+
        (more?' The difference is '+more[i]+' extra '+colors[i]+'.':'')+
        (lead.c.bonus===alt.c.bonus?' Both give the same discount.':'');
      return suggest('Earn '+count(lead.gain-alt.gain,'more point')+' than '+spot(alt)+' in '+time(lead)+'.',why,alt);
    }
    if(slower){
      const saved=slower.turns-lead.turns;
      const result=lead.gain===slower.gain?'the same points':count(lead.gain-slower.gain,'more point');
      return suggest('Get '+result+' in '+count(saved,'fewer turn')+'.',compare(slower));
    }
    if(quicker){
      return suggest('Spend '+count(lead.turns-quicker.turns,'extra turn')+' to earn '+
        count(lead.gain-quicker.gain,'more point')+'.',compare(quicker));
    }
    if(lead.oneTake && routes.length===1) return say('setup',spot(lead)+' · one take from '+pts(lead.gain),
      start+'Buy '+path(lead)+' next turn if it stays open.',first);
    if(s.rules>=6) return suggest(score(lead)+' in '+time(lead)+'.',
      spot(lead)+' earns '+score(lead)+' with '+count(lead.steps.length,'take')+' and a buy.'+
      (other.length?' '+spot(other[0])+' also earns '+score(other[0])+' in '+time(other[0])+'.':''));
    return null;
  }


  // Ask about the visible position. Keep move instructions in the on-demand
  // hint and keep answers out of the action log, bot search and saved game.
  function question(s,cue) {
    if(s.over || s.turn!==0) return null;
    const {me,board,available,reply,leader}=context(s,'standard');
    const spot=c=>me.reserved.includes(c)?'reserve #'+(me.reserved.indexOf(c)+1):
      'ABCD'[s.rows[c.tier-1].indexOf(c)]+'‑'+'I'.repeat(c.tier);
    function ask(prompt,right,other,why,clue=''){
      // Stable across reloads. A guess must never advance the shuffle.
      const correct=(Math.imul(s.seed ^ (s.round*97 + prompt.length),0x9e3779b1)>>>31);
      const choices=correct?[other,right]:[right,other];
      return {prompt,choices,correct,why,clue};
    }
    if(cue?.kind==='closing'){
      const {cards,sequence,pair}=cue;
      const [a,b]=cards;
      const shared=b && !me.tokens[5] ? a.missing.findIndex((v,i)=>v && b.missing[i]) : -1;
      const other=b?colors.findIndex((_,i)=>!!a.missing[i]!==!!b.missing[i]):-1;
      const n=sequence.length;
      const collects=n-cards.length;
      if(pair){
        const {anchor,points,full,price,right,rightPoints,other,otherPoints}=pair;
        const reason=price<full?'Your discounts cut its price from '+full+' to '+price+'.':'';
        const clue='You have '+me.score+'. '+anchor+' adds '+points+'. '+reason;
        const why=shared>=0?' '+a.spot+' and '+b.spot+' both need '+colors[shared]+'.':'';
        const q=ask('Which card pairs with '+anchor+' to reach '+s.target+'?',
          right+' (+'+rightPoints+')',other+' (+'+otherPoints+')',cue.comparison+why,clue);
        return {...q,comparePair:true};
      }
      if(shared>=0 && other>=0 && collects>1){
        const why=a.missing[shared]===b.missing[shared]
          ? 'Both cards still need '+a.missing[shared]+' '+colors[shared]+' each.'
          : a.spot+' needs '+a.missing[shared]+' '+colors[shared]+' and '+b.spot+' needs '+b.missing[shared]+'.';
        return ask('Which good is missing from both?',colors[shared],colors[other],
          [why,cue.comparison].filter(Boolean).join(' '));
      }
      const math=(collects?count(collects,'take')+' + ':'')+count(cards.length,'buy')+' = '+count(n,'turn')+'.';
      return ask('How many turns would it take?',count(n,'turn'),count(n-1,'turn'),
        [math,cue.comparison].filter(Boolean).join(' '));
    }
    if(cue?.fallback){
      const {target,right,other,clue,why,hand,prices}=cue.fallback;
      const q=ask('If '+target+' goes, what can you buy next turn?',right,other,why,clue);
      return {...q,hand,prices:q.correct?[prices[1],prices[0]]:prices};
    }
    const focus=cue?.focus;
    if(cue?.bridge){
      const {target,points,math,label,right,other,why}=cue.bridge;
      return ask('Which closes the gap on '+target+'?',right,other,why,
        target+' scores '+count(points,'point')+'. '+math);
    }
    const patron=s.charters.find(p=>p.id===focus?.patron);
    const card=available.find(c=>c.id===(focus?.id || cue?.goal || cue?.action?.id));
    if(patron && card){
      const other=board.find(c=>patron.cost[c.bonus]<=me.bonus[c.bonus]);
      const i=card.bonus;
      if(other && patron.cost[i]>me.bonus[i]){
        return ask('Which helps '+patron.name+'?',spot(card),spot(other),
          patron.name+' needs '+count(patron.cost[i]-me.bonus[i],'more '+colors[i]+' card')+
          '. '+spot(card)+' adds one.','Count permanent discounts only.');
      }
    }
    if(cue?.detour){
      const {target,direct,via}=cue.detour;
      const result=via===direct?'Same time':via>direct?'Slower':'Faster';
      return ask('Is '+target+' faster via '+focus.spot+'?',result,via===direct?'Slower':'Same time',
        target+' takes '+count(direct,'turn')+' directly and '+via+' via '+focus.spot+
        '. You keep the '+colors[card.bonus]+' discount.','Count both purchases on the detour.');
    }
    if(cue?.kind==='silk'){
      return ask('What covers the gap on '+spot(card)+'?','Silk','A double',
        'The bank has no '+colors[cue.scarce]+'. One Silk covers the missing token.',
        'Check the bank and your hand.');
    }
    if(cue?.contested){
      const rivalCard=board.find(c=>c.id===cue.contested);
      const i=cue.scarce;
      const other=colors.find((_,k)=>k!==i && s.bank[k] && !rivalCard.cost[k]);
      if(other) return ask('Which good helps both cards?',colors[i],other,
        colors[i]+' helps you pay for '+spot(card)+'. A rival could use it for '+spot(rivalCard)+'.',
        spot(card)+' offers '+count(card.points,'point')+' next turn. A rival is one take from '+spot(rivalCard)+' ('+count(rivalCard.points,'point')+').');
    }
    if(['threat','block','race'].includes(cue?.kind) || cue?.action?.type==='reserve'){
      const market=reply.filter(r=>r.gain && board.includes(r.card));
      const threat=finishingReplies(market,s.target)[0] || market.sort((a,b)=>margin(b,a))[0];
      if(threat){
        const rival=s.players[threat.seat];
        return ask('What score can '+(s.players.length===2?'your rival':'P'+(threat.seat+1))+' reach?',
          String(threat.score),String(threat.score-1),
          spot(threat.card)+(threat.charter?' and '+threat.charter.name:'')+' add'+(threat.charter?'':'s')+
          ' '+count(threat.gain,'point')+'. '+rival.score+' + '+threat.gain+' = '+threat.score+'.',
          'Their best market buy right now, including patrons.');
      }
    }
    const late=Math.max(me.score,leader.score)>=10;
    if(late || cue?.action?.type==='buy'){
      const ready=available.filter(c=>game.payment(me,c));
      const top=replies({player:me,ready},s.charters).sort((a,b)=>b.gain-a.gain)[0];
      if(top.gain){
        const parts=[top.card && spot(top.card),top.charter?.name].filter(Boolean);
        return ask('Most points you can add now?',count(top.gain,'point'),count(top.gain+(s.round%2?1:-1),'point'),
          parts.join(' + ')+' = '+count(top.gain,'point')+'. Your score would be '+top.score+'.',
          'Include any patron you earn.');
      }
    }
    if(!late && !focus && s.rules>=5 && (s.round%3===2 || cue?.kind==='midgame')){
      const single=s.rows[2].find(c=>c && c.cost.filter(Boolean).length===1 && supplyGap(s,c));
      if(single){
        const {label,gap,math,why}=supplyGap(s,single);
        return ask('How short are you on '+spot(single)+'?',gap+' '+label,(gap+1)+' '+label,
          why,spot(single)+' scores '+single.points+'. '+math);
      }
    }
    if(cue?.steps?.length && (focus || late || s.round%3!==2)){
      const n=cue.steps.length;
      const q=ask('How many turns to buy '+spot(card)+'?',count(n+1,'turn'),count(n===1?3:n,'turn'),
        count(n,'take')+' + 1 buy = '+count(n+1,'turn')+'.',
        cue.compareScore || count(card.points,'point')+' on '+spot(card)+'. Assume the card and goods stay available.');
      q.missing=card.cost.map((v,i)=>Math.max(0,v-me.bonus[i]-me.tokens[i]));
      return q;
    }
    if(late){
      const needed=s.target-me.score;
      if(needed>0 && leader.score<s.target){
        const close=available.find(c=>c.points>=needed);
        return ask('Can one card get you to '+s.target+'?',close?'Yes':'No',close?'No':'Yes',
          'You need '+count(needed,'point')+'. '+(close?spot(close)+' is worth '+close.points+'.':'No single card is worth that much.'),
          'Check printed points only, including your reserves.');
      }
      return null;
    }
    // Compare all four top-tier slots after existing permanent discounts.
    // Never make a claim about the value of a discount based on a tie.
    const top=s.rows[2].filter(Boolean);
    const uses=colors.map((name,i)=>({name,cards:top.filter(c=>c.cost[i]>me.bonus[i])}))
      .sort((a,b)=>b.cards.length-a.cards.length);
    const best=uses[0], other=uses.find(u=>u.cards.length<best.cards.length);
    if(other && top.length>=2 && (s.round%3===2 || cue?.kind==='midgame' || s.round===1)){
      const describe=u=>u.name+' helps '+u.cards.length+(u.cards.length?' ('+u.cards.map(spot).join(', ')+')':'')+'.';
      return ask('Which discount helps more Tier III cards?',best.name,other.name,
        describe(best)+' '+describe(other),'Count prices it still reduces.');
    }
    const heavy=top.find(c=>shortfall(me.bonus,c)>10);
    if(heavy){
      const due=shortfall(me.bonus,heavy), n=due-10;
      return ask('How many more discounts for '+spot(heavy)+'?',String(n),String(n+1),
        'It costs '+due+' after discounts. Your hand holds 10, so you need at least '+n+' more.',
        'Count only the 10-token limit.');
    }
    return null;
  }

  // Coach gives the player one decision to investigate. The specific move,
  // prices and locations are available separately on request.
  function strategyQuestion(s,cue,priority,reveal=false) {
    if(s.over || s.turn!==0) return null;
    const {me,leader,reply,pending,available,board,ready}=context(s,'standard');
    const ask=(prompt,clue)=>({prompt,clue});
    if(leader.score>=s.target) return ask('Can you beat the lead now?',
      'The lead is '+leader.score+'. Count patron points and check who wins a tie on purchases.');
    const mine=available.filter(c=>game.payment(me,c));
    const canFinish=[null,...mine].some(c=>me.score+(c?.points||0)+
      (award(c?addBonus(me.bonus,c):me.bonus,s.charters)?.points||0)>=s.target);
    if(canFinish) return ask('Who gets a reply if you finish?',
      (pending?finalTurns(pending):'You act last.')+' Count possible patron points before comparing scores.');
    const danger=reply.filter(r=>r.score>=s.target).sort((a,b)=>Number(b.later)-Number(a.later)||b.score-a.score)[0];
    if(danger){
      const routes=reply.filter(r=>r.seat===danger.seat && r.score>=s.target);
      const who=opponent(s,danger.seat), now=s.players[danger.seat].score;
      const lead=who+' has '+now+'. ';
      if(routes.some(r=>!r.card || !board.includes(r.card)))return ask('Can a market block stop the finish?',
        lead+'Check public reservations and patron points. Taking a market card can’t remove a reservation.');
      if(routes.length>1) return ask('Would one block be enough?',
        lead+'Count every visible buy that reaches '+s.target+', including patron points.');
      return ask('Who can finish next?',
        lead+'Check whether a purchase plus a patron reaches '+s.target+' before your next turn.');
    }
    if(cue?.kind==='closing') return ask('How can you close the gap?',
      'You need '+count(s.target-me.score,'point')+'. Count each purchase as a turn, even when it’s free.');
    // A reserve protects the target AND supplies its last token. Compare
    // only guaranteed printed points against immediate buys including patrons.
    if(s.bank[5]>0 && me.reserved.length<3 && sum(me.tokens)<10 && !award(me.bonus,s.charters)){
      const now=Math.max(0,...mine.map(c=>c.points+(award(addBonus(me.bonus,c),s.charters)?.points||0)));
      const next={...me,tokens:me.tokens.slice()};
      next.tokens[5]++;
      const target=board.filter(c=>c.points>=4 && c.points>2*now && game.payment(next,c))
        .sort((a,b)=>b.points-a.points)[0];
      if(target)return reveal?{silkTarget:target.id}:ask('Which '+target.points+'-point card is one token short?',
        'A reserve protects the card and gives you one wild Silk. Count the buy as a second turn.');
    }
    if(leader.score>=10 && leader.score>me.score) {
      const best=Math.max(...reply.filter(r=>r.seat===leader.seat).map(r=>r.score));
      const who=opponent(s,leader.seat);
      return ask('Is it time to block or score?',
        who+' has '+leader.score+'. Visible buys reach at most '+best+' now. Compare your fastest score before spending a turn blocking.');
    }
    if(cue?.fallback)return ask('Can one take open two buys?',
      'Find two scoring cards you could pay for with the same hand next turn. Either can be your backup.');
    if(cue?.bridge || cue?.kind==='silk' || (cue?.kind==='supply' && !cue.action))
      return ask('Which color runs short?',
        'Check each price after discounts. Add your tokens to the bank and count the wild tokens in your hand once.');
    if(cue?.contested)return ask('Which color do rivals need?',
      'Look for a single token or a stack just big enough for one pair. Which scoring cards need that color?');
    if(['race','block'].includes(cue?.kind) || cue?.action?.type==='reserve')
      return ask('What could a rival score now?',
        'Check market cards they can already afford. Include any patron they earn.');
    if(cue?.kind==='priority' && priority==='patron')return ask('How close is a patron?',
      'Count missing permanent discounts. Check whether those purchases would also score points.');
    if(cue?.detour){
      const {direct,via}=cue.detour;
      return ask('Will a discount save a turn?',
        'Directly, '+count(direct-1,'take')+' + 1 buy. Discount first, '+count(via-2,'take')+' + 2 buys.');
    }
    const discountQuestion=()=>ask('Which discount helps most?',
      'Count how many scoring cards each color still makes cheaper after your discounts.');
    if(cue?.kind==='priority' && priority==='discount')return discountQuestion();
    if(cue?.kind==='saveSilk')return ask('Can you score and keep Silk?',
      'Compare your best buy with Silk and your best buy without it.');
    if(award(me.bonus,s.charters) || mine.some(c=>c.points || award(addBonus(me.bonus,c),s.charters)))
      return ask('Most points you can add now?','Check affordable cards and your reserves. Include any patron you earn.');

    // Ask about two actual direct buys, anchored to the active example when
    // possible. A heuristic token gap is not a legal count of collection turns.
    const takes=game.moves(s).filter(a=>a.type==='take');
    const routes=[];
    for(const c of available){
      if(ready.has(c) || !c.points) continue;
      const path=purchaseRoute(s,{c,gain:c.points,held:me.reserved.includes(c),
        gap:route(c,me.bonus,me.tokens,s.bank).gap},takes);
      if(path) routes.push(path);
    }
    routes.sort(byTempo);
    const target=cue?.focus?.id || cue?.goal;
    const a=routes.find(t=>t.c.id===target) || routes[0];
    if(!a)return discountQuestion();
    const others=routes.filter(t=>t.gain!==a.gain || t.turns!==a.turns);
    const b=others.find(t=>t.turns===a.turns) || others.find(t=>t.gain===a.gain) || others[0];
    if(!b)return ask('How many takes for '+count(a.gain,'point')+'?',
      'Subtract discounts and your tokens. A pair needs at least 4 in stock. Buying takes another turn.');
    if(a.turns===b.turns){
      const pair=[...a.steps,...b.steps].some(step=>step.take.includes(2));
      return ask('Can '+Math.max(a.gain,b.gain)+' points be as fast as '+Math.min(a.gain,b.gain)+'?',
        'Both fit '+count(a.steps.length,'take')+' + 1 buy if supplies last. '+
        (pair?'A pair needs at least 4 in stock.':'Which colors can you collect together?'));
    }
    if(a.gain===b.gain)return ask('How fast can you score '+count(a.gain,'point')+'?',
      'One price needs '+count(a.steps.length,'take')+', another needs '+count(b.steps.length,'take')+'. Add a turn to buy.');
    const [quick,slow]=a.turns<b.turns?[a,b]:[b,a];
    return ask(count(quick.gain,'point')+' in '+count(quick.turns,'turn')+' or '+slow.gain+' in '+slow.turns+'?',
      'Divide printed points by turns. Both counts include the buy. Assume the cards and goods stay available.');
  }

  const bot = {
    strategyQuestion,
    supplyGap,
    question,
    lastChance,
    priority,
    lesson,
    warning,
    react,
    coach,
    plan,
    choose(state, level = 'standard') {
      // Shah and Jiedushi use the same search, evaluation and tie breaking.
      return decide(state, level === 'shah' ? 'coach' : level)?.action || null;
    },
    hint(state) {
      const result = teachingMove(state);
      return result ? { action: result.action, reason: explain(result) } : null;
    }
  };
  root.SilRoBot = bot;
  if (typeof module === 'object' && module.exports) module.exports = bot;
})(globalThis);
