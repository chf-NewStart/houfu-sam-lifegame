import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const W = require('../game/undercover-words.js');
const O = require('../game/undercover-online.js');

function seeded(seed) {
  let v = seed >>> 0;
  return () => { v = (v * 1664525 + 1013904223) >>> 0; return v / 0x100000000; };
}

const HOST = 'host0000pid0000a';
const pid = n => `friend${n}pid000000`;

/* ── Word bank integrity ──────────────────────────────────────────────── */

test('word bank has 130+ curated bilingual pairs with unique IDs and distinct words', () => {
  assert.ok(W.PAIRS.length >= 130, `expected >= 130 pairs, got ${W.PAIRS.length}`);
  const ids = new Set();
  const validCats = new Set(W.CATEGORIES.map(c => c.id));
  for (const p of W.PAIRS) {
    assert.ok(!ids.has(p.id), `duplicate pair id: ${p.id}`);
    ids.add(p.id);
    assert.ok(validCats.has(p.cat) && p.cat !== 'all', `invalid category: ${p.cat}`);
    assert.ok(p.a.zh && p.b.zh && p.a.en && p.b.en, `missing text on ${p.id}`);
    assert.notEqual(p.a.zh, p.b.zh, `identical zh pair on ${p.id}`);
    assert.notEqual(p.a.en.toLowerCase(), p.b.en.toLowerCase(), `identical en pair on ${p.id}`);
  }
  // Every non-all category has at least 15 pairs
  for (const c of W.CATEGORIES.filter(x => x.id !== 'all')) {
    assert.ok(W.pairsFor(c.id).length >= 15, `category ${c.id} should have >= 15 pairs`);
  }
});

test('pickPair avoids recently used IDs until exhausted and formats all 3 word languages', () => {
  const daily = W.pairsFor('daily');
  const used = daily.slice(0, daily.length - 1).map(p => p.id);
  const picked = W.pickPair('daily', used, seeded(7));
  assert.equal(picked.pair.id, daily[daily.length - 1].id);

  // Exhausted pack wraps cleanly
  const wrap = W.pickPair('daily', daily.map(p => p.id), seeded(9));
  assert.equal(wrap.pair.cat, 'daily');

  const d01 = W.PAIRS.find(p => p.id === 'd01');
  assert.equal(W.formatWord(d01.a, 'zh', 'zh'), '男朋友');
  assert.equal(W.formatWord(d01.a, 'en', 'en'), 'Boyfriend');
  assert.equal(W.formatWord(d01.a, 'both', 'en'), 'Boyfriend · 男朋友');
  assert.equal(W.formatWord(d01.a, 'both', 'zh'), '男朋友 · Boyfriend');
});

test('containsSecret catches accidental word leaks in EN, ZH, and bilingual modes', () => {
  const entry = { zh: '男朋友', en: 'Boyfriend' };
  assert.equal(W.containsSecret('我觉得男朋友很好', entry, 'zh'), true);
  assert.equal(W.containsSecret('这个东西有的人有', entry, 'zh'), false);
  assert.equal(W.containsSecret('My BOYFRIEND is tall', entry, 'en'), true);
  assert.equal(W.containsSecret('Some people have one', entry, 'en'), false);
  assert.equal(W.containsSecret('I have a Boyfriend haha', entry, 'both'), true);
  assert.equal(W.containsSecret('我的男朋友很帅', entry, 'both'), true);
  // Word boundary for short English words (Cat should not block Catch)
  const cat = { zh: '猫', en: 'Cat' };
  assert.equal(W.containsSecret('It can catch mice', cat, 'en'), false);
  assert.equal(W.containsSecret('My cat sleeps all day', cat, 'en'), true);
});

/* ── Room lifecycle ───────────────────────────────────────────────────── */

test('room creation, joining up to 10 players, avatar/name sync, kick, and host handover', () => {
  const code = O.makeRoomCode(seeded(42));
  assert.match(code, O.ROOM_RE);
  assert.equal(O.normalizeRoomCode(`https://lifegameproject.com/game/undercover.html?room=${code.toLowerCase()}`), code);

  let room = O.newRoom(HOST, 2, 'Alice', 1000, 'both');
  assert.equal(O.validRoom(room, 1500), true);
  assert.equal(room.seats.length, 1);
  assert.equal(room.settings.wordLang, 'both');

  const joins = {
    [HOST]: O.joinRecord(2, 'Alice', 1000),
    [pid(1)]: O.joinRecord(5, 'Bob', 1100),
    [pid(2)]: O.joinRecord(7, '小王', 1200),
    [pid(3)]: O.joinRecord(1, 'Mei', 1300),
  };
  room = O.reconcile(room, joins);
  assert.equal(room.seats.length, 4);
  assert.equal(O.seatOf(room, pid(2)), 2);

  // Settings change
  room = O.setSettings(room, { category: 'food', mrWhite: true });
  assert.equal(room.settings.category, 'food');
  assert.equal(room.settings.mrWhite, true);

  // Kick player 3
  room = O.kickSeat(room, 3);
  assert.equal(room.seats.length, 3);

  // Host handover moves clockwise to next live player
  const handed = O.handOver(room, [pid(1), pid(2)]);
  assert.equal(O.hostPid(handed), pid(1));
  assert.equal(handed.epoch, 2);

  // Handover with nobody left closes room
  const closed = O.handOver(room, []);
  assert.equal(closed.status, 'closed');
});

/* ── Full game simulation (clues, banter, voting, PK tiebreak, wins) ──── */

function makeRoomWith(count, settingsPatch) {
  let room = O.newRoom(HOST, 0, 'Host', 1000, 'zh');
  const joins = { [HOST]: O.joinRecord(0, 'Host', 1000) };
  for (let i = 1; i < count; i++) {
    joins[pid(i)] = O.joinRecord(i % O.AVATARS.length, `P${i + 1}`, 1000 + i * 10);
  }
  room = O.reconcile(room, joins);
  if (settingsPatch) room = O.setSettings(room, settingsPatch);
  return room;
}

test('4-player full round: clues, own-word rejection, banter, vote out undercover → civilians win', () => {
  const rng = seeded(123);
  let room = makeRoomWith(4, { wordLang: 'zh', category: 'daily' });
  const d01 = W.PAIRS.find(p => p.id === 'd01');
  room = O.beginMatch(room, d01.id);
  let g = O.startGame(room, { pair: d01, flipped: false }, 2000, rng);

  assert.equal(g.phase, 'describing');
  assert.equal(g.players.filter(p => p.role === 'civilian').length, 3);
  assert.equal(g.players.filter(p => p.role === 'undercover').length, 1);
  const spy = g.players.find(p => p.role === 'undercover');
  assert.equal(spy.word.zh, '伴侣');

  // Out-of-turn clue is rejected
  const firstSeat = O.currentSpeaker(g);
  const otherSeat = (firstSeat + 1) % 4;
  const badTurn = O.applyIntent(g, g.players[otherSeat].pid, { n: 1, type: 'clue', text: '抢麦' }, 2100, rng);
  assert.equal(badTurn.error, 'not-your-turn');

  // Saying own secret word is rejected
  const firstP = g.players[firstSeat];
  const leak = O.applyIntent(g, firstP.pid, { n: 1, type: 'clue', text: `我的词是${firstP.word.zh}` }, 2150, rng);
  assert.equal(leak.error, 'contains-word');

  // All 4 players submit clues in order; someone drops "?" banter mid-round
  let nSeq = 1;
  for (let step = 0; step < 4; step++) {
    const spk = O.currentSpeaker(g);
    assert.ok(spk >= 0);
    const clueText = spk === spy.seat ? '我爸有' : '这个东西有的人有';
    const res = O.applyIntent(g, g.players[spk].pid, { n: nSeq++, type: 'clue', text: clueText }, 2200 + step * 100, rng);
    assert.equal(res.error, null);
    g = res.game;
    if (step === 1) {
      const react = O.applyIntent(g, g.players[(spk + 1) % 4].pid, { n: nSeq++, type: 'chat', text: '?' }, 2350, rng);
      assert.equal(react.error, null);
      g = react.game;
    }
  }

  assert.equal(g.phase, 'voting');

  // Self-vote is rejected
  const selfVote = O.applyIntent(g, spy.pid, { n: nSeq++, type: 'vote', target: spy.seat }, 3000, rng);
  assert.equal(selfVote.error, 'bad-target');

  // 3 civilians vote for the spy; spy votes for another player
  for (const p of g.players) {
    const target = p.seat === spy.seat ? ((spy.seat + 1) % 4) : spy.seat;
    const res = O.applyIntent(g, p.pid, { n: nSeq++, type: 'vote', target }, 3100 + p.seat * 10, rng);
    assert.equal(res.error, null);
    g = res.game;
  }

  assert.equal(g.phase, 'over');
  assert.equal(g.winner, 'civilians');
  assert.equal(g.players[spy.seat].alive, false);
  assert.ok(g.chat.some(m => m.kind === 'elim' && m.zh.includes('已被投票出局')));

  // Session scores award +1 to civilians
  const scored = O.recordScores(room, g);
  for (const p of g.players) {
    assert.equal(scored.scores[p.pid] || 0, p.role === 'civilian' ? 1 : 0);
  }
});

test('tie vote triggers PK defense and revote; undercover wins when surviving to 1v1', () => {
  const rng = seeded(99);
  let room = makeRoomWith(4, { wordLang: 'en', mrWhite: false });
  const pair = W.PAIRS[0];
  room = O.beginMatch(room, pair.id);
  let g = O.startGame(room, { pair, flipped: false }, 1000, rng);

  let n = 1;
  // Everyone gives a clue
  for (let i = 0; i < 4; i++) {
    const spk = O.currentSpeaker(g);
    g = O.applyIntent(g, g.players[spk].pid, { n: n++, type: 'clue', text: 'Something nice' }, 1100 + i, rng).game;
  }
  assert.equal(g.phase, 'voting');

  const civs = g.players.filter(p => p.role === 'civilian');
  const spy = g.players.find(p => p.role === 'undercover');

  // Create a 2-2 tie between civs[0] and civs[1]
  g = O.applyIntent(g, civs[0].pid, { n: n++, type: 'vote', target: civs[1].seat }, 1200, rng).game;
  g = O.applyIntent(g, civs[1].pid, { n: n++, type: 'vote', target: civs[0].seat }, 1201, rng).game;
  g = O.applyIntent(g, civs[2].pid, { n: n++, type: 'vote', target: civs[0].seat }, 1202, rng).game;
  g = O.applyIntent(g, spy.pid,     { n: n++, type: 'vote', target: civs[1].seat }, 1203, rng).game;

  assert.equal(g.phase, 'tiebreak');
  assert.equal(g.tieRound, true);
  assert.deepEqual(g.tiedSeats.slice().sort(), [civs[0].seat, civs[1].seat].sort());

  // Both tied players speak PK defense
  for (let i = 0; i < 2; i++) {
    const spk = O.currentSpeaker(g);
    g = O.applyIntent(g, g.players[spk].pid, { n: n++, type: 'clue', text: 'Trust me!' }, 1300 + i, rng).game;
  }
  assert.equal(g.phase, 'voting');

  // Voting for non-tied player rejected during revote
  const badRevote = O.applyIntent(g, civs[2].pid, { n: n++, type: 'vote', target: spy.seat }, 1350, rng);
  assert.equal(badRevote.error, 'not-tied-target');

  // Eliminate civs[0] on revote → 3 alive (2 civ, 1 spy) → Round 2 begins
  g = O.applyIntent(g, civs[0].pid, { n: n++, type: 'vote', target: civs[1].seat }, 1400, rng).game;
  g = O.applyIntent(g, civs[1].pid, { n: n++, type: 'vote', target: civs[0].seat }, 1401, rng).game;
  g = O.applyIntent(g, civs[2].pid, { n: n++, type: 'vote', target: civs[0].seat }, 1402, rng).game;
  g = O.applyIntent(g, spy.pid,     { n: n++, type: 'vote', target: civs[0].seat }, 1403, rng).game;

  assert.equal(g.phase, 'describing');
  assert.equal(g.round, 2);
  assert.equal(g.players[civs[0].seat].alive, false);

  // Round 2: skip all 3 speakers via host helper, then vote out civs[1] → 1 civ vs 1 spy → undercover wins!
  g = O.skipCurrentSpeaker(g, 2000);
  g = O.skipCurrentSpeaker(g, 2001);
  g = O.skipCurrentSpeaker(g, 2002);
  assert.equal(g.phase, 'voting');

  g = O.applyIntent(g, civs[2].pid, { n: n++, type: 'vote', target: civs[1].seat }, 2100, rng).game;
  g = O.applyIntent(g, spy.pid,     { n: n++, type: 'vote', target: civs[1].seat }, 2101, rng).game;
  g = O.forceTallyVotes(g, 2200, rng);

  assert.equal(g.phase, 'over');
  assert.equal(g.winner, 'undercover');
});

test('Mr. White never speaks first on round 1 and role counts scale safely up to 10 players', () => {
  for (let seed = 1; seed <= 25; seed++) {
    const rng = seeded(seed);
    let room = makeRoomWith(6, { mrWhite: true });
    room = O.beginMatch(room, 'd01');
    const g = O.startGame(room, { pair: W.PAIRS[0], flipped: false }, 1000, rng);
    const first = g.players[O.currentSpeaker(g)];
    assert.notEqual(first.role, 'white', 'Mr. White should not speak first on round 1');
    assert.equal(g.players.filter(p => p.role === 'white').length, 1);
    assert.ok(g.players.filter(p => p.role === 'civilian').length > g.players.filter(p => p.role !== 'civilian').length);
  }
  const ten = O.resolveRoleCounts(10, { undercovers: 0, mrWhite: true });
  assert.equal(ten.civilians + ten.undercovers + ten.white, 10);
  assert.ok(ten.civilians > ten.undercovers + ten.white);
});
