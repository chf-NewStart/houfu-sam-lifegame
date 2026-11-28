/* Start Wrangler in relay/ and set UNDERCOVER_RELAY_URL to its WebSocket origin. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import rules from '../game/undercover-online.js';

const base = process.env.UNDERCOVER_RELAY_URL;
const skip = !base && 'set UNDERCOVER_RELAY_URL to run against a room service';

async function connect(testContext, code, player, mode) {
  const url = new URL('/undercover/' + code, base);
  const socket = new WebSocket(url, { headers: { Origin: process.env.UNDERCOVER_SITE_ORIGIN || 'http://127.0.0.1:8123' } });
  testContext.after(() => socket.close());
  function send(data) { socket.send(JSON.stringify(data)); }
  const playerClient = {
    socket, send, state: null, error: '', acks: new Map(),
    async action(t, data = {}) {
      const requestId = randomBytes(8).toString('hex');
      send({t, ...data, requestId});
      await this.until(() => this.acks.has(requestId), t);
      return this.acks.get(requestId);
    },
    async until(predicate, label) {
      const deadline = Date.now() + 7500;
      while (Date.now() < deadline) {
        if (this.error) throw new Error(this.error);
        if (this.state && predicate(this.state)) return this.state;
        await new Promise(resolve => setTimeout(resolve, 15));
      }
      throw new Error('Timed out waiting for ' + label);
    }
  };
  socket.onopen = () => send({t: 'hello', mode, ...player});
  socket.onerror = () => { playerClient.error = 'Could not connect to the room service'; };
  socket.onmessage = event => {
    const packet = JSON.parse(event.data);
    if (packet.t === 'state') playerClient.state = packet;
    if (packet.t === 'ack') playerClient.acks.set(packet.requestId, packet);
    if (packet.t === 'error') playerClient.error = 'Room action failed: ' + packet.code;
  };
  await playerClient.until(() => true, 'room entry');
  return playerClient;
}

test('three independent seats share bilingual chat, keep private deals on reconnect, vote and replay', { skip }, async t => {
  const code = rules.makeRoomCode();
  const identities = ['Robin', '小雨', 'Kai'].map((name, avatar) => ({ name, avatar, token: randomBytes(32).toString('hex') }));
  const clients = [];
  for (const player of identities) {
    clients.push(await connect(t, code, player, clients.length ? 'join' : 'create'));
  }
  const host = clients[0];
  await host.until(s => s.room.seats.length === 3, 'the third seat');
  clients[1].send({t: 'chat', text: '大家好！Ready to play?'});
  await Promise.all(clients.map(c => c.until(s => s.messages.some(m => m.text === '大家好！Ready to play?' && m.name === '小雨'), 'lobby chat')));
  host.send({t: 'settings', settings: {category: 'food', wordLang: 'both'}});
  await host.until(s => s.room.settings.category === 'food', 'room settings');
  host.send({t: 'start'});
  const deals = await Promise.all(clients.map(c => c.until(s => s.game?.phase === 'describing', 'private deal')));
  for (const s of deals) {
    assert.equal(s.room.settings.undercoverKnows, false);
    assert.equal(Object.hasOwn(s.game, 'myRole'), false);
    assert.ok(s.game.word.en && s.game.word.zh);
    for (const p of s.game.players) {
      assert.equal(Object.hasOwn(p, 'word'), false);
      assert.equal(Object.hasOwn(p, 'role'), false);
    }
    for (const field of ['pairId', 'spyWord', 'civWord', 'votes']) assert.equal(Object.hasOwn(s.game, field), false, field);
    assert.equal(Object.hasOwn(s.room, 'usedPairs'), false);
    for (const identity of identities) assert.equal(JSON.stringify(s).includes(identity.token), false);
  }
  assert.equal(new Set(deals.map(s => s.game.word.zh)).size, 2);
  const resumePid = deals[1].me;
  clients[1].socket.close();
  await host.until(s => s.room.seats.some(p => p.pid === resumePid && !p.online), 'disconnect');
  clients[1] = await connect(t, code, identities[1], 'resume');
  assert.equal(clients[1].state.me, resumePid);
  assert.deepEqual(clients[1].state.game.word, deals[1].game.word);
  assert.ok(clients[1].state.messages.some(m => m.text === '大家好！Ready to play?'));

  const firstSpeaker = host.state.game.speaker;
  for (const seat of [firstSpeaker, (firstSpeaker + 1) % 3]) {
    const text = 'Just chatting ' + seat;
    clients[seat].send({t: 'chat', text});
    await Promise.all(clients.map(c => c.until(s => s.messages.some(m => m.kind === 'chat' && m.text === text), 'in-game discussion')));
    assert.equal(host.state.game.speaker, firstSpeaker);
  }
  const clues = ['I saw one yesterday', '我见过这个', 'It brings back memories'];
  for (const text of clues) {
    const speaker = host.state.game.speaker;
    clients[speaker].send({t: 'clue', text});
    await host.until(s => s.messages.some(m => m.kind === 'clue' && m.text === text), 'clue');
  }
  await Promise.all(clients.map(c => c.until(s => s.game.phase === 'voting', 'ballot')));
  const spy = deals.findIndex(s => deals.filter(other => other.game.word.en === s.game.word.en).length === 1);
  assert.ok(spy >= 0);
  for (const [seat, c] of clients.entries()) {
    c.send({t: 'vote', target: seat === spy ? (seat + 1) % 3 : spy});
  }
  const results = await Promise.all(clients.map(c => c.until(s => s.game.phase === 'over', 'round result')));
  for (const s of results) {
    assert.equal(s.game.winner, 'civilians');
    assert.equal(s.game.players[spy].role, 'undercover');
    assert.equal(s.game.spyWord.en, deals[spy].game.word.en);
    assert.ok(s.game.civWord.zh);
  }
  host.send({t: 'lobby'});
  await Promise.all(clients.map(c => c.until(s => s.room.status === 'waiting' && !s.game, 'replay lobby')));
  host.send({t: 'settings', settings: {undercoverKnows: true}});
  await host.until(s => s.room.settings.undercoverKnows, 'informed undercover setting');
  host.send({t: 'start'});
  const informed = await Promise.all(clients.map(c => c.until(s => s.game?.phase === 'describing', 'second game')));
  const undercover = informed.find(s => informed.filter(other => other.game.word.en === s.game.word.en).length === 1);
  for (const s of informed) {
    assert.equal(s.game.myRole, s === undercover ? 'undercover' : undefined);
    assert.ok(s.game.players.every(p => !Object.hasOwn(p, 'role') && !Object.hasOwn(p, 'word')));
  }
  for (const c of clients) c.send({t: 'leave'});

});

test('report receipts stay private and player blocks carry between invited rooms', { skip }, async t => {
  const privateToken = () => randomBytes(32).toString('hex');
  const people = ['Reed', 'Finn', '林'].map((name, avatar) => ({ name, avatar, token: privateToken(), safetyToken: privateToken() }));
  async function inviteGroup() {
    const code = rules.makeRoomCode();
    const clients = [];
    for (const identity of people) clients.push(await connect(t, code, { ...identity, token: privateToken() }, clients.length ? 'join' : 'create'));
    await clients[0].until(s => s.room.seats.length === 3, 'third player');
    return clients;
  }
  const [reporter, sender, witness] = await inviteGroup();
  await sender.action('chat', {text: 'Please review this sample message'});
  const state = await reporter.until(s => s.messages.some(m => m.text === 'Please review this sample message'), 'message to report');
  const target = sender.state.me, messageId = state.messages.find(m => m.text === 'Please review this sample message').id;
  const report = await reporter.action('report', {target, messageId, reason: 'other'});
  assert.match(report.reportId, /^[a-f0-9-]{36}$/);
  const duplicate = await reporter.action('report', {target, messageId, reason: 'other'});
  assert.equal(duplicate.reportId, report.reportId);
  assert.equal(JSON.stringify(witness.state).includes(report.reportId), false);
  await reporter.action('block', {target, messageId});
  assert.ok(reporter.state.blocked.includes(target));
  assert.ok(!reporter.state.messages.some(m => m.id === messageId));
  await reporter.action('chat', {text: 'A second sample'});
  await witness.until(s => s.messages.some(m => m.text === 'A second sample'), 'unaffected witness');
  assert.ok(!sender.state.messages.some(m => m.text === 'A second sample'));

  const [r2, s2, w2] = await inviteGroup();
  await s2.action('chat', {text: 'New room sample'});
  await w2.until(s => s.messages.some(m => m.text === 'New room sample'), 'new room post');
  assert.ok(r2.state.blocked.includes(s2.state.me));
  assert.ok(!r2.state.messages.some(m => m.text === 'New room sample'));
  await r2.action('unblock', {target: s2.state.me});
  assert.ok(r2.state.messages.some(m => m.text === 'New room sample'));
  assert.equal(r2.state.blocked.length, 0);
  await assert.rejects(s2.action('chat', {text: ' 去死吧 '}), /content-filtered/);
  assert.ok(!w2.state.messages.some(m => m.text?.includes('去死吧')));
  const badName = { ...people[1], name: 'send nudes', token: privateToken() };
  await assert.rejects(connect(t, rules.makeRoomCode(), badName, 'create'), /content-filtered/);
  for (const c of [reporter,sender,witness,r2,s2,w2]) c.send({t: 'leave'});
});
