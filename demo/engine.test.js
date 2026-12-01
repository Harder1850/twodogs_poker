// Tests for the demo engine. Run: node engine.test.js
const assert = require('assert');
const P = require('./engine.js');

// Cards: rank 0..12 (2..A) + 13 * suit (0 s, 1 h, 2 d, 3 c).
const c = (txt) => { const r = '23456789TJQKA'.indexOf(txt[0]); const s = 'shdc'.indexOf(txt[1]); return r + 13 * s; };
const hand = (s) => s.split(' ').map(c);
const cat = (s) => P.CAT[P.categoryOf(P.evaluate(hand(s)))];

// 1. Hand ranking
assert.strictEqual(cat('As Ks Qs Js Ts'), 'Straight flush');
assert.strictEqual(cat('9c 9d 9h 9s 2c'), 'Four of a kind');
assert.strictEqual(cat('3c 3d 3h 7s 7c'), 'Full house');
assert.strictEqual(cat('2h 7h 9h Jh Kh'), 'Flush');
assert.strictEqual(cat('Ac 2d 3h 4s 5c'), 'Straight');
assert.strictEqual(cat('Qc Qd Qh 2s 7c'), 'Three of a kind');
assert.strictEqual(cat('Jc Jd 4h 4s Ac'), 'Two pair');
assert.strictEqual(cat('Tc Td 4h 6s Ac'), 'Pair');
assert.strictEqual(cat('Kc Jd 4h 6s 2c'), 'High card');
assert(P.evaluate(hand('Ac 2d 3h 4s 5c')) < P.evaluate(hand('2c 3d 4h 5s 6c')), 'the wheel is the lowest straight');
assert(P.evaluate(hand('Ac Ad Kh 4s 2c')) > P.evaluate(hand('Ac Ad Qh Js Tc')), 'kicker decides');
assert.strictEqual(P.evaluate(hand('Ac Kd Qh Js 9c 3d 2h')), P.evaluate(hand('Ac Kd Qh Js 9c')), 'best five of seven');

// 2. Side pots and an uncalled all-in: three players all in for different amounts.
{
  let seq = 0;
  const g = new P.Game([{ name: 'A', stack: 1000 }, { name: 'B', stack: 3000 }, { name: 'C', stack: 5000 }], { sb: 50, bb: 100, rand: () => ((seq = (seq * 9301 + 49297) % 233280) / 233280) });
  g.startHand();
  const start = 9000;
  while (g.phase !== 'done') { const L = g.legal(); L.canRaise ? g.act('raise', L.maxTo) : g.act('call'); }
  const total = g.players.reduce((s, p) => s + p.stack, 0);
  assert.strictEqual(total, start, 'chips are kept through side pots');
  assert(g.results.pots.length >= 1);
}

// 3. Folding around: the last player wins without showing.
{
  const g = new P.Game([{ name: 'A', stack: 1000 }, { name: 'B', stack: 1000 }, { name: 'C', stack: 1000 }]);
  g.startHand();
  while (g.phase !== 'done') g.act('fold');
  assert.strictEqual(g.players.reduce((s, p) => s + p.stack, 0), 3000);
  assert.strictEqual(g.results.pots[0].hand, null);
}

// 4. Heads-up: the button posts the small blind and acts first before the flop.
{
  const g = new P.Game([{ name: 'A', stack: 1000 }, { name: 'B', stack: 1000 }]);
  g.startHand();
  assert.strictEqual(g.sbPos, g.button);
  assert.strictEqual(g.toAct, g.button);
}

// 5. A ten-seat table deals clockwise from the button and skips busted seats.
{
  const players = Array.from({ length: 10 }, (_, i) => ({ name: `Seat ${i + 1}`, stack: 10000 }));
  const g = new P.Game(players, { rand: () => 0.5 });
  const deck = P.shuffle(() => 0.5);
  g.startHand();
  assert.strictEqual(g.button, 0);
  assert.strictEqual(g.sbPos, 1);
  assert.strictEqual(g.bbPos, 2);
  const clockwise = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];
  for (let round = 0; round < 2; round++) {
    for (const seat of clockwise) assert.strictEqual(g.players[seat].cards[round], deck.pop());
  }
  assert.strictEqual(new Set(g.players.flatMap((p) => p.cards)).size, 20);
  while (g.phase !== 'done') g.act(g.legal().canCheck ? 'check' : 'call');
  assert.strictEqual(g.board.length, 5);
  assert(g.players.every((p) => p.shown));
  assert.strictEqual(new Set(g.players.flatMap((p) => p.cards).concat(g.board)).size, 25);
  const total = g.players.reduce((sum, p) => sum + p.stack, 0);
  assert.strictEqual(total, 100000);
  g.players[1].stack = 0;
  g.startHand();
  assert.strictEqual(g.button, 2);
  assert.strictEqual(g.players[1].cards.length, 0);
  assert.strictEqual(g.players.filter((p) => p.dealt).length, 9);
}

// 6. Illegal moves are refused.
{
  const g = new P.Game([{ name: 'A', stack: 1000 }, { name: 'B', stack: 1000 }, { name: 'C', stack: 1000 }]);
  g.startHand();
  assert.throws(() => g.act('check'), /bet to call/);
}

// 7. A thousand hands between computer players: no errors, chips always kept, play goes on.
{
  let s = 12345;
  const rand = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const players = ['Maya', 'Dev', 'Kai', 'Rosa', 'Ty', 'Lee'].map((name, i) => ({ name, stack: 10000, bot: true, level: i % 2 ? 'easy' : 'normal' }));
  const g = new P.Game(players, { sb: 50, bb: 100, rand });
  const total = 60000;
  let hands = 0, showdowns = 0;
  for (let h = 0; h < 1000; h++) {
    if (g.players.filter((p) => p.stack > 0).length < 2) for (const p of g.players) p.stack = 10000;
    const before = g.players.reduce((x, p) => x + p.stack, 0);
    g.startHand();
    let guard = 0;
    while (g.phase !== 'done') { const [t, a] = P.botDecide(g, rand); g.act(t, a); if (++guard > 500) throw new Error('A hand did not finish.'); }
    const after = g.players.reduce((x, p) => x + p.stack, 0);
    assert.strictEqual(after, before, `chips kept in hand ${h + 1}`);
    if (g.results.pots.some((pot) => pot.hand)) showdowns++;
    hands++;
  }
  assert.strictEqual(hands, 1000);
  assert(showdowns > 50, 'some hands reach a showdown');
  console.log(`1000 hands played, ${showdowns} showdowns, chips kept every hand.`);
}

console.log('All engine tests pass.');
