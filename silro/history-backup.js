// Validate an entire file before the caller writes one replacement archive.
(() => {
  'use strict';
  const game = window.SilRo;
  const maxBytes = 8 * 1024 * 1024;
  const bots = ['easy', 'standard', 'expert', 'coach', 'shah'];
  const fields = ['seed','first','rules','count','mode','botLevels','actions',
    'date','scores','over','starred','names','mySeat'];
  const moves = {take:'take', buy:'id', reserve:'id', blind:'tier', pass:null};
  // The same alphabet and length limit as a friends room. Replay labels can
  // contain nicknames, so reject markup even when the rest of the game is valid.
  const nickname = /^(?:[\p{L}\p{N}]\p{M}{0,3}|[ _-]){1,12}$/u;

  function check(ok) {
    if (!ok) throw new Error('Invalid SilRo backup');
  }
  function validate(m) {
    check(m && Object.keys(m).every(key => fields.includes(key)));
    const {count = 2, rules = 1, mode, botLevels, names, mySeat, actions} = m;
    check(Number.isInteger(m.seed) && m.seed >= 0 && m.seed < 2 ** 32);
    check(Number.isInteger(m.first) && Number.isInteger(rules) && rules >= 1 &&
      (rules <= game.RULES || rules === game.CROSSROADS));
    check(Number.isInteger(m.date) && m.date >= 0 && m.date <= 8640000000000000);
    check(m.starred === undefined || typeof m.starred === 'boolean');
    check(mode === 'local' || bots.includes(mode));
    check(botLevels === undefined || (mode !== 'local' && Array.isArray(botLevels) &&
      botLevels.length === count - 1 && botLevels.every(level => bots.includes(level))));
    check(names === undefined || (mode === 'local' && Array.isArray(names) && names.length === count &&
      names.every(name => typeof name === 'string' && nickname.test(name))));
    check(mySeat === undefined || (mode === 'local' && Number.isInteger(mySeat) && mySeat >= 0 && mySeat < count));
    check(Array.isArray(actions) && actions.length > 0 && actions.length <= 2048);

    // Replay using this deal's original rules. The engine checks seats, prices,
    // token counts, returns and patron choices. Never trust an imported score.
    let state = game.create(m.seed, m.first, rules, count);
    for (const a of actions) {
      check(a && typeof a.type === 'string' && Object.hasOwn(moves, a.type));
      check(Object.keys(a).every(k => k === 'type' || k === moves[a.type] || k === 'give' || k === 'patron'));
      state = game.apply(state, a);
    }
    check(m.over === state.over && Array.isArray(m.scores) && m.scores.length === count &&
      m.scores.every((score, i) => score === state.players[i].score));
  }

  // Two attempts at a deal can have different moves. Optional fields follow
  // the same defaults as the original two-seat archives.
  const key = m => JSON.stringify([m.rules ?? 1, m.seed, m.mode, m.botLevels?.join(),
    m.count ?? 2, m.first, m.actions]);
  const sameMatch = (a, b) => a.seed === b.seed && key(a) === key(b);

  function merge(fileText, savedGames) {
    check(typeof fileText === 'string' && fileText.length <= maxBytes &&
      new TextEncoder().encode(fileText).length <= maxBytes);
    const backup = JSON.parse(fileText);
    check(backup?.format === 'silro-history' && backup.version === 1 &&
      Array.isArray(backup.matches) && backup.matches.length <= 10000);
    const merged = new Map();
    function add(m) {
      const id = key(m), prior = merged.get(id);
      if (!prior) merged.set(id, m);
      else if (m.starred && !prior.starred) merged.set(id, {...prior, starred:true});
    }
    savedGames.forEach(add);
    for (const m of backup.matches) {
      validate(m);
      if (m.over) add(m);
    }
    return [...merged.values()].sort((a, b) => b.date - a.date);
  }
  window.SilRoBackup = {sameMatch, merge, maxBytes};
})();
