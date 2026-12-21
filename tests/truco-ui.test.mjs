import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import TrucoEngine from '../game/truco-engine.js';
import TrucoOnline from '../game/truco-online.js';

const html = readFileSync(new URL('../game/truco.html', import.meta.url), 'utf8');
const arcade = readFileSync(new URL('../arcade.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

test('Truco exposes a fixed two-human partnership mode', () => {
  assert.match(html, /2 PLAYERS vs 2 AI · TEAM UP/);
  assert.match(html, /new Set\(\[0, 2\]\)/);
  assert.match(html, /teams: \[0, 1, 0, 1\]/);
  assert.match(html, /isHumanSeat\(g\.turn\)/);
  assert.match(html, /function isLocalSeat\(s\)/);
  assert.match(html, /function humanBid\(seat, b\)/);
  assert.match(html, /async function humanPlay\(seat, idx\)/);
  assert.match(html, /g\.playCard\(seat, card\);[\s\S]{0,120}renderAll\(\);\s*await trickBannerIfNeeded\(\)/);
});

test('online rooms run on the relay with the shared room contract', () => {
  assert.match(html, /2–8 people/);
  assert.match(html, /function createOnlineRoom\(\)/);
  assert.match(html, /function joinOnlineRoom\(rawCode\)/);
  assert.match(html, /function startOnlineRoom\(\)/);
  assert.match(html, /function sitAt\(seat\)/);
  assert.match(html, /wss:\/\/lifegame-relay\./);
  assert.match(html, /'\/room\/' \+ encodeURIComponent\(online\.code\) \+ '\?id=' \+ encodeURIComponent\(online\.pid\)/);
  assert.match(html, /location\.pathname \+ roomQuery\(online\.code\)/);
  assert.match(html, /O\.startMatch\(online\.room/);
  assert.match(html, /O\.reconcile\(online\.room, O\.joinsOf\(online\.map\)\)/);
  assert.doesNotMatch(html, /firebase/i, 'no Google hosts: they are unreachable from mainland China');
});

test('online rooms play in teams of two or every player for themselves, as the host picks', () => {
  assert.match(html, /function setOnlinePartners\(on\)/);
  assert.match(html, /O\.setPartners\(online\.room, on\)/);
  assert.match(html, /O\.newRoom\(online\.pid, online\.avatar, now, undefined, savedPartners\(\)\)/);
  assert.match(html, /TrucoEngine\.newGame\(online\.room\.seats\.length, undefined, \{\s*teams: O\.hasPartners\(online\.room\) \? O\.TEAM_BY_SEAT : null, rules: online\.room\.rules,/);
  assert.match(html, /function setOnlineComputer\(on\)/, 'free-for-all can be people only');
  assert.match(html, /O\.startMatch\(online\.room, \[\.\.\.online\.live, online\.pid\], O\.joinsOf\(online\.map\)\)/);
  assert.match(html, /PEOPLE ONLY/);
  assert.match(html, /seat < online\.room\.seats\.length/, 'intents are read for however many seats the table has');
  assert.match(html, /TEAMS 2V2/);
  assert.match(html, /FREE-FOR-ALL/);
  assert.match(html, /WAITING FOR A FRIEND TO JOIN/);
  assert.doesNotMatch(html, /'PERSON' : 'PEOPLE'/, 'alone, the deal button waits instead of offering 1 person + 3 AI');
  assert.match(html, /\.\/truco-engine\.js\?v=5/);
  assert.match(sw, /'\/game\/truco-engine\.js\?v=5'/);
  assert.match(html, /\.\/truco-online\.js\?v=6/, 'returning browsers fetch the new contract');
  assert.match(sw, /'\/game\/truco-online\.js\?v=6'/);
});

test('cards and guesses are picked, then confirmed; guesses can be locked in early; the hand fits and sorts', () => {
  assert.match(html, /function tapCard\(seat, idx\)/);
  assert.match(html, /function playSelected\(\)/);
  assert.match(html, /function pickGuess\(seat, count\)/);
  assert.match(html, /function confirmGuess\(seat\)/);
  assert.match(html, /function sendLockedGuess\(\)/);
  assert.match(html, /LOCK IN \$\{choice\.count\}/);
  assert.doesNotMatch(html, /b === Math\.floor\(g\.handSize \/ 2\) \? 'primary'/, 'no number is pre-highlighted');
  assert.doesNotMatch(html, /'s guess — how many/, 'no "You\'s guess"');
  assert.match(html, /function fitHand\(\)/);
  assert.match(html, /function handOrder\(hand\)/);
  assert.doesNotMatch(html, /\.card-row\.human-hand \{[^}]*overflow-x: auto/, 'the hand no longer scrolls sideways');
  assert.match(html, /id="indChip"/);
  assert.doesNotMatch(html, /id="indicatorCard"/, 'the indicator is no longer in the middle of the table');
  assert.match(html, /const lastShown = showingTrickResult/);
});

test('players are avatars and seat numbers, never typed names', () => {
  assert.match(html, /function avatarPickerHtml\(\)/);
  assert.match(html, /O\.AVATARS/);
  assert.doesNotMatch(html, /id="onlineName"/);
  assert.doesNotMatch(html, /your name/);
});

test('the host publishes the engine state and checks intents; guests send intents', () => {
  assert.match(html, /function maybePublish\(\)/);
  assert.match(html, /O\.gameRecord\(online\.room, g, online\.record\)/);
  assert.match(html, /O\.checkIntent\(online\.room, online\.record, seat, intent, g\)/);
  assert.match(html, /sendOnlineIntent\(\{ type: 'guess', count: b \}\)/);
  assert.match(html, /sendOnlineIntent\(\{ type: 'play', card: TrucoEngine\.cardId\(card\) \}\)/);
  assert.match(html, /TrucoEngine\.restoreGame\(rec\.state\)/);
});

test('a dropped host is replaced, away players are never moved for automatically, and leaving hands the room on', () => {
  assert.match(html, /O\.successor\(room, \[\.\.\.online\.live, online\.pid\]\) !== seat/);
  assert.match(html, /writeRoom\(O\.takeOver\(room, seat\)\)/);
  assert.match(html, /now - since >= O\.AWAY_GRACE/);
  const checkAway = html.slice(html.indexOf('function checkAway('), html.indexOf('function playForAway('));
  assert.doesNotMatch(checkAway, /setBid|playCard/, 'checkAway only offers the host a button');
  assert.match(html, /LET THE COMPUTER PLAY THIS TURN/);
  assert.match(html, /O\.handOver\(online\.room, others\)/);
  assert.match(html, /writeKey\(O\.KEYS\.join\(online\.pid\), null\)/);
  assert.match(html, /function roomClosed\(\)[\s\S]{0,600}Math\.pow\(2, online\.attempts\)/);
});

test('the game says guess, never bid', () => {
  const visible = html.replace(/<script[\s\S]*?<\/script>/g, s => s.replace(/\.bids?\b|\b(setBid|cpuBid|teamBids|humanBid|bidn)\b/g, ''));
  assert.doesNotMatch(visible, /\bbids?\b/i);
  assert.doesNotMatch(visible, /叫牌|叫 /);
  assert.match(html, /says\(seat, 'guesses', 'guess'\)\} \$\{b\}/);
});

test('card power and chronological play order remain visible at the table', () => {
  assert.match(html, /id="powerStrip"/);
  assert.match(html, /NORMAL_POWER = Object\.keys\(TrucoEngine\.STRENGTH\)/);
  assert.match(html, /\['C', 'H', 'S', 'D'\]/);
  assert.match(html, /class="play-order"/);
  assert.match(html, /PLAY ORDER 1 →/);
  assert.match(html, /trick-banner/);
});

test('round flow has a gated deal and indicator reveal before bidding', () => {
  assert.match(html, /dealState = \{ order: plan\.order, step, total, indicatorRevealed: false \}/);
  assert.match(html, /DEALING \$\{g\.handSize\} EACH/);
  assert.match(html, /dealState\.indicatorRevealed = true/);
  assert.match(html, /await sleep\(\(total - 1\) \* step/);
  assert.match(html, /if \(dealState\) return/);
});

test('cards use semantic controls, rich faces, and accessible labels', () => {
  assert.match(html, /const tag = opts\.clickable \? 'button' : 'div'/);
  assert.match(html, /class="card-corner"/);
  assert.match(html, /class="card-suit"/);
  assert.match(html, /aria-label="\$\{label\}"/);
  assert.match(html, /prefers-reduced-motion:reduce/);
});

test('CPU guess logging keeps the guesser before the engine advances turn', () => {
  assert.match(html, /const seat = g\.turn;\s*await sleep\(950\);[\s\S]{0,220}const b = g\.cpuBid\(seat\);\s*g\.setBid\(seat, b\);[\s\S]{0,140}logLine\(`\$\{says\(seat, 'guesses', 'guess'\)\}/);
});

test('arcade promotes Truco as a one-to-eight-player online hero cabinet', () => {
  assert.match(arcade, /class="card glow-truco star" data-players="12345678"/);
  assert.match(arcade, /card\.star\.glow-truco/);
  assert.match(arcade, /2–8 online players/);
  assert.match(arcade, /1–8P · ONLINE/);
  assert.match(arcade, /up to seven friends online/);
  assert.match(arcade, /\/game\/truco\.html\?v=6/);
});

// Run the real lobby and seat renderers without a browser. Inspect the markup
// itself so a face-down card cannot leak through a label or a hidden button.
function tableUI() {
  const nodes = new Map();
  function getElementById(id) {
    if (!nodes.has(id)) nodes.set(id, {
      innerHTML: '', classList: { toggle() {}, remove() {}, add() {} },
      querySelector: () => null, querySelectorAll: () => [], setAttribute() {},
    });
    return nodes.get(id);
  }
  const context = createContext({
    TrucoEngine, TrucoOnline, URLSearchParams, location: { search: '', hostname: 'localhost' },
    document: { getElementById, addEventListener() {}, querySelectorAll: () => [] },
    window: { innerWidth: 375 }, setTimeout() {},
  });
  const evaluate = js => runInContext(js, context);
  evaluate(html.split('<script>')[1].split('</script>')[0]);
  return { evaluate, markup: id => getElementById(id).innerHTML };
}

test('local counters allow 1 to 8 people, cap the total, and deal the selected rules', () => {
  const { evaluate, markup } = tableUI();
  evaluate('showLobby(); setAI(7); setPeople(3); setLocalClubs(true)');
  assert.match(markup('setup'), /startGame\(8,'solo',3\)/);
  assert.match(markup('setup'), /First ace or joker/);
  evaluate('setPeople(8); setAI(1)');
  assert.equal(evaluate('setup.ai'), 0);
  evaluate('setPeople(1); setAI(0)');
  assert.equal(evaluate('setup.ai'), 1);
  evaluate("setPeople(3); setAI(5); startGame(8,'solo',3)");
  assert.equal(evaluate('g.rules'), 'clubs');
  assert.equal(evaluate('humanSeats.size'), 3);
  assert.equal(evaluate('new Set(seatNames.map(n => n.en)).size'), 8);
  assert.equal(evaluate('g.indicator'), null);
});

test('handoffs conceal every hand, including the next player’s blind card', () => {
  const { evaluate, markup } = tableUI();
  evaluate("setLocalClubs(true); startGame(8,'solo',3); dealState = null; g.turn = 0; renderAll()");
  const faces = () => (markup('seatsLayer').match(/class="card-suit"/g) || []).length;
  assert.match(markup('ctl'), /Pass to Player 1/);
  assert.equal(faces(), 0);
  evaluate('revealSeat(1); humanBid(0, 1)');
  assert.equal(evaluate('g.turn'), 0);
  assert.equal(faces(), 0);
  evaluate('revealSeat(0)');
  assert.equal(faces(), 7);
  assert.ok(!markup('seatsLayer').includes(evaluate('cardLabel(g.players[0].hand[0])')));
  evaluate('humanBid(0, 0)');
  assert.equal(faces(), 0);
  assert.match(markup('ctl'), /Pass to Player 2/);
  evaluate("g.phase = 'playing'; g.handSize = 2; g.players[1].hand = [{rank:'5',suit:'S'},{rank:'K',suit:'H'}]; g.trick = [{player:0,card:{rank:'3',suit:'S'}}]; revealSeat(1)");
  assert.equal(faces(), 2);
  assert.match(markup('seatsLayer'), /class="card red blocked/);
  evaluate('tapCard(1,1)');
  assert.equal(evaluate('selectedCardId'), null);
  evaluate('tapCard(1,0)');
  assert.equal(evaluate('selectedCardId'), '5S');
});

test('the original rules and the shared team shortcut use the same setup', () => {
  const { evaluate, markup } = tableUI();
  evaluate("startGame(4, 'teams'); dealState = null; g.turn = 2; renderAll()");
  assert.equal(evaluate('g.rules'), 'classic');
  assert.ok(evaluate('g.indicator && g.manilha'));
  assert.equal(evaluate('g.teamMode'), true);
  assert.match(markup('ctl'), /Pass to Player 2/);
});

test('Aid toggles live for player five, updates after a play and clears on a new trick', () => {
  const { evaluate, markup } = tableUI();
  evaluate(`
    setLocalClubs(true); startGame(5,'solo',1); dealState=null;
    const makeCard = id => ({ rank:id[0], suit:id[1] });
    g.turn=0; g.phase='playing'; g.handSize=4;
    g.trick=['7H','QH','3C','9D'].map((id,i) => ({ player:i+1, card:makeCard(id) }));
    g.players[0].hand=['8C','QS','2S','KH'].map(makeCard);
    renderAll();
  `);
  const cues = () => markup('seatsLayer').match(/data-aid="\w+"/g) ?? [];
  const crowns = () => (markup('trickPile').match(/leader-crown/g) ?? []).length;
  assert.equal(crowns(), 0);
  assert.equal(cues().length, 0);
  evaluate('toggleAid()');
  assert.equal(crowns(), 1);
  assert.ok(markup('trickPile').includes(evaluate("cardLabel(makeCard('3C'))") + ' · currently winning this trick'));
  assert.deepEqual(cues().sort(), ['data-aid="illegal"', 'data-aid="loses"', 'data-aid="loses"', 'data-aid="wins"']);
  assert.match(markup('ctl'), /↑ takes the lead/);
  evaluate("g.trick[3].card=makeCard('AS');renderAll()");
  assert.equal(crowns(), 1);
  assert.match(markup('ctl'), /No card in your hand/);
  evaluate('g.turn=2;renderAll()');
  assert.equal(crowns(), 1);
  assert.equal(cues().length, 0);
  evaluate("g.phase='reveal';g.handSize=1;g.turn=0;renderAll()");
  assert.equal(cues().length, 0);
  evaluate("g.phase='playing';g.handSize=4;g.trick=[];renderAll()");
  assert.equal(cues().length, 0);
  assert.equal(crowns(), 0);
  assert.doesNotMatch(markup('ctl'), /aid-note/);
});

test('Aid handles Classic ties without revealing private advice on handoff or to a spectator', () => {
  const { evaluate, markup } = tableUI();
  evaluate(`
    startGame(4,'solo',2); dealState=null; g.phase='playing'; g.turn=1;
    g.handSize=2; g.manilha='4'; g.players[1].hand=[{rank:'3',suit:'S'},{rank:'K',suit:'H'}];
    g.trick=[{player:2,card:{rank:'3',suit:'H'}},{player:3,card:{rank:'3',suit:'C'}}];
    toggleAid();
  `);
  assert.doesNotMatch(markup('trickPile'), /leader-crown/);
  assert.doesNotMatch(markup('seatsLayer') + markup('ctl'), /data-aid|aid-note/);
  evaluate('revealSeat(1)');
  assert.match(markup('seatsLayer'), /data-aid="tie"/);
  evaluate('toggleAid()');
  assert.doesNotMatch(markup('seatsLayer') + markup('ctl'), /data-aid|aid-note/);
  evaluate('localSeats.clear();toggleAid()');
  assert.doesNotMatch(markup('seatsLayer') + markup('ctl'), /data-aid|aid-note/);
});
