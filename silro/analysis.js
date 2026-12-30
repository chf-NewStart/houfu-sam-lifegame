// A self-contained, plain-text record. Only print cards the player could see.
// The initial deal and slot replacements describe every table without listing
// all twelve cards on every turn. No seed or undealt cards leave the app.
(function (root) {
  'use strict';
  const goods = 'PGTSMW';
  const amounts = ns => ns.map((n, i) => n ? n + goods[i] : '').join('') || '0';
  const slot = (tier, index) => tier + 'ABCD'[index];
  const patron = c => c.name + ' ' + c.points + 'pt needs ' + amounts(c.cost);

  function analysisText({game, frames}, locations, seats, level, target) {
    const start = frames[0], end = frames.at(-1), solo = game.mode !== 'local';
    const names = seats.slice();
    if (solo) names[0] = 'Me';
    const count = start.players.length;
    const order = names.slice(start.first).concat(names.slice(0, start.first));
    const visible = (c, seat) => !c.blind || (solo && seat === 0);
    const card = c => c ? locations[c.art] + ' (+' + goods[c.bonus] + ' ' + c.points + 'pt costs ' + amounts(c.cost) + ')' : 'empty';
    const table = s => [
      ...s.rows.map((row, t) => row.map((c, i) => slot(t + 1, i) + ' ' + card(c)).join(' | ')),
      'Patrons left to right: ' + (s.charters.map(patron).join(' | ') || 'none'),
      'Bank ' + amounts(s.bank) + '. Decks I/II/III: ' + s.decks.map(d => d.length).join('/')
    ];
    const coaching = solo ? 'Coach me' : count === 2 ? 'Coach both players' : 'Coach all ' + count + ' players';
    const opponents = count === 2 ? 'the opponent' : 'each opponent in turn order';
    const request = end.over
      ? 'Explain the main reason for the win, loss or tie with one practical lesson from a key decision. Give one legal alternative and why it helps. When comparing purchases, first state how many of the relevant goods the player held, then each price after discounts and what was still needed. Show what could safely wait and what was at risk before the next turn when relevant. Avoid restating scores or praising routine purchases.'
      : 'Suggest one legal next move for the player whose turn it is and explain why. Describe any suggested card by its points and discount so I can find it.';
    const lines = [
      'SilRo | ' + names.join(' vs ') + ' | ' + level + (solo ? (count === 2 ? ' bot' : ' bots') : '') + ' | ' + names[start.first] + ' first' +
        (start.rules != null && start.rules === root.SilRo?.CROSSROADS ? ' | New card costs' : ''),
      coaching + ' in 1–2 short sentences total. ' + request +
        ' Describe the action and its result in everyday words. Spell out the goods. Leave out move numbers, board coordinates, card and patron names, and token shorthand.' +
        ' Use only information visible at each decision. Ignore future draws.' +
        ' Only if I ask for more, include relevant move numbers and board slots, explain what changes for ' + opponents +
        ' and, for a discount, compare which visible cards and patrons it helps against the alternative.',
      'Turn order ' + order.join(' → ') + '. Every player gets one turn per round. Scores follow the player order in the title.',
      'P porcelain, G glass, T tea, S spices, M gem, W silk (wild). 2P1T means two porcelain tokens and one tea token. +G means a permanent glass discount.',
      'Choose one action. Take 3 different goods (one of each available if fewer) or 2 of one good with at least 4 in bank. Or reserve a market card or a blind draw (max 3 reserved, gain 1W if available). Or buy a market card or your own reserved card. Only reservations give silk. Return excess over 10 tokens.',
      'Pay after permanent discounts with matching tokens then silk. ' +
      (start.rules >= 6 ? 'Each patron is worth 3 points. Count purchased cards only (4+4 or 3+3+3 for the goods shown). At turn end, if eligible, choose one patron for free. Claimed patrons are not replaced.' :
        (start.rules === 1 ? 'End each turn with the highest eligible patron for free, ties leftmost.' :
        'Each patron is worth 3 points. Count purchased cards only (4+4 or 3+3+3 for the goods shown). At turn end claim the leftmost eligible patron for free, at most one per turn.') +
        ' Replace it in place if possible.') +
      ' Finish the round at ' + target + ' points. The highest score wins. Ties go to the fewest purchases. Players still tied share victory.',
      '', 'Opening table (slots by tier, left to right). Everyone starts empty.', ...table(start),
      '', 'Moves with acting player totals and bank AFTER each move. Only changed slots are printed.'
    ];
    game.actions.forEach((a, index) => {
      const before = frames[index], after = frames[index + 1], seat = before.turn;
      const prev = before.players[seat], p = after.players[seat];
      const parts = [];
      if (a.type === 'take') parts.push('take ' + amounts(a.take));
      else if (a.type === 'blind') {
        const drawn = p.reserved.at(-1);
        parts.push('reserve blind tier ' + a.tier + ' ' + (visible(drawn, seat) ? card(drawn) : '(hidden)'));
      } else if (a.type === 'buy' || a.type === 'reserve') {
        const held = prev.reserved.find(c => c.id === a.id);
        const c = held || before.rows.flat().find(item => item?.id === a.id);
        let source;
        if (held) source = 'from reserve';
        else {
          const i = before.rows[c.tier - 1].indexOf(c);
          source = slot(c.tier, i);
          parts.push(source + ' becomes ' + card(after.rows[c.tier - 1][i]));
        }
        const price = a.type === 'buy' ? ' paid ' + amounts(prev.tokens.map((n, i) => n - p.tokens[i])) : '';
        parts.unshift(a.type + ' ' + (visible(c, seat) ? locations[c.art] : card(c)) + ' ' + source + price);
      } else parts.push('pass');
      if ((a.type === 'reserve' || a.type === 'blind') && before.bank[5]) parts[0] += ' gain 1W';
      if (a.give?.some(Boolean)) parts.push('return ' + amounts(a.give));
      if (p.charters.length > prev.charters.length) {
        const award = p.charters.at(-1), i = before.charters.findIndex(c => c.id === award.id);
        const refill = before.charters.length === after.charters.length ? patron(after.charters[i]) : 'empty';
        parts.push('won ' + award.name + ' +' + award.points + 'pt' + (start.rules >= 6 ? '' : ', replaced by ' + refill));
      }
      parts.push(p.score + 'pt tokens ' + amounts(p.tokens) + ' discounts ' + amounts(p.bonus) + ' bank ' + amounts(after.bank));
      lines.push('#' + (index + 1) + ' round ' + before.round + ' ' + names[seat] + ' ' + parts.join(' | '));
    });
    let status = names[end.turn] + ' to play';
    if (end.over) {
      if (end.winner >= 0) status = names[end.winner] + ' won';
      else if (count === 2) status = 'Draw';
      else status = 'Shared victory for ' + end.winners.map(i => names[i]).join(' & ');
    }
    lines.push('', status + ' | ' + end.players.map(p => p.score).join('-') + ' | round ' + end.round);
    end.players.forEach((p, i) => {
      const held = p.reserved.map(c => visible(c, i) ? card(c) : 'hidden tier ' + c.tier);
      lines.push(names[i] + ': ' + p.score + 'pt, ' + p.bought.length + (p.bought.length === 1 ? ' purchase' : ' purchases') + ', tokens ' + amounts(p.tokens) +
        ', discounts ' + amounts(p.bonus) + ', reserved ' + (held.join(', ') || 'none'));
    });
    if (!end.over && game.actions.length) lines.push('', 'Current table', ...table(end));
    return lines.join('\n');
  }

  root.SilRoAnalysis = analysisText;
  if (typeof module !== 'undefined' && module.exports) module.exports = analysisText;
})(globalThis);
