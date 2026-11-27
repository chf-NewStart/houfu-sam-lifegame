import assert from 'node:assert/strict';
import test from 'node:test';
import words from '../game/undercover-words.js';
import rules from '../game/undercover-online.js';

test('every secret has multiple distinct plausible opponents in its pack and difficulty', () => {
  for (const category of words.CATEGORIES.filter(category => category.id !== 'all')) {
    const pairs = words.pairsFor(category.id);
    for (const lang of ['en', 'zh']) {
      const edges = new Set();
      const opponents = new Map();
      for (const { a, b, difficulty } of pairs) {
        const edge = [a[lang], b[lang]].sort().join('|');
        assert.ok(!edges.has(edge), category.id + ' repeats ' + edge);
        edges.add(edge);
        for (const [self, other] of [[a, b], [b, a]]) {
          const key = difficulty + '|' + self[lang];
          if (!opponents.has(key)) opponents.set(key, new Set());
          opponents.get(key).add(other[lang]);
        }
      }
      for (const [word, options] of opponents) {
        assert.ok(options.size >= 2, category.id + ' has only one partner for ' + word);
      }
    }
  }
});

test('a replay visits every theme before reusing related words, then every matchup once', () => {
  const pack = 'food';
  const pairs = words.pairsFor(pack);
  const groups = new Set(pairs.map(pair => pair.group));
  const seen = [];
  const seenGroups = new Set();
  for (let i = 0; i < pairs.length; i++) {
    const { pair } = words.pickPair(pack, seen, () => 0.3);
    assert.equal(pair.cat, pack);
    assert.ok(!seen.includes(pair.id));
    if (i < groups.size) assert.ok(!seenGroups.has(pair.group));
    seenGroups.add(pair.group);
    seen.push(pair.id);
  }
  assert.equal(seenGroups.size, groups.size);
});

test('every selectable pack and difficulty produces a word pair that matches both', () => {
  for (const { id } of words.CATEGORIES) {
    for (const difficulty of ['easy', 'standard', 'tricky']) {
      const { pair } = words.pickPair(id, [], () => 0.5, difficulty);
      if (id !== 'all') assert.equal(pair.cat, id);
      assert.equal(pair.difficulty, difficulty, id);
      for (const term of [pair.a, pair.b]) {
        assert.ok(words.formatWord(term, 'both', 'en').includes(term.zh));
        assert.ok(words.formatWord(term, 'both', 'zh').includes(term.en));
      }
    }
  }
});

test('the room rotates all three matchups of a single-theme pack across repeated deals', () => {
  let room = rules.newRoom('host0000', 0, 'Host');
  for (const [avatar, pid] of [[1, 'player01'], [2, 'player02']]) {
    room.seats.push({ pid, avatar, name: pid });
  }
  const packSize = words.pairsFor('food').filter(p => p.difficulty === 'tricky').length;
  assert.equal(packSize, 3);
  const dealt = [];
  for (let i = 0; i < 12; i++) {
    const { pair } = words.pickPair('food', room.usedPairs, () => 0, 'tricky');
    assert.ok(!dealt.slice(-(packSize - 1)).includes(pair.id), 'repeated a recent matchup: ' + pair.id);
    dealt.push(pair.id);
    room = rules.beginMatch(room, pair.id);
    room = rules.returnToLobby(room);
  }
});
