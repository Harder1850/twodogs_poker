// No-Limit Texas Hold'em engine for the Online Poker demo (play money only).
// Rules follow sections/22-game-design-rules-tables-and-tournaments.md.
// Works in the browser (window.Poker) and in Node (module.exports) for the tests.
(function (root) {
  'use strict';
  const RANKS = '23456789TJQKA';
  const SUITS = ['s', 'h', 'd', 'c'];
  const CAT = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];
  const rankOf = (c) => c % 13;
  const suitOf = (c) => Math.floor(c / 13);
  const cardText = (c) => (RANKS[rankOf(c)] === 'T' ? '10' : RANKS[rankOf(c)]) + ['♠', '♥', '♦', '♣'][suitOf(c)];
  const isRed = (c) => suitOf(c) === 1 || suitOf(c) === 2;

  // Score a 5-card hand: higher is better. category * 13^5 + five tie-break ranks in base 13.
  function evaluate5(cs) {
    const r = cs.map(rankOf).sort((a, b) => b - a);
    const flush = cs.every((c) => suitOf(c) === suitOf(cs[0]));
    const uniq = [...new Set(r)];
    let straightTop = -1;
    if (uniq.length === 5) {
      if (r[0] - r[4] === 4) straightTop = r[0];
      else if (r[0] === 12 && r[1] === 3 && r[2] === 2 && r[3] === 1 && r[4] === 0) straightTop = 3;
    }
    const counts = {};
    for (const x of r) counts[x] = (counts[x] || 0) + 1;
    const groups = Object.entries(counts).map(([k, n]) => [Number(k), n]).sort((a, b) => b[1] - a[1] || b[0] - a[0]);
    let cat, tb;
    if (straightTop >= 0 && flush) { cat = 8; tb = [straightTop]; }
    else if (groups[0][1] === 4) { cat = 7; tb = [groups[0][0], groups[1][0]]; }
    else if (groups[0][1] === 3 && groups[1][1] === 2) { cat = 6; tb = [groups[0][0], groups[1][0]]; }
    else if (flush) { cat = 5; tb = r; }
    else if (straightTop >= 0) { cat = 4; tb = [straightTop]; }
    else if (groups[0][1] === 3) { cat = 3; tb = groups.map((g) => g[0]); }
    else if (groups[0][1] === 2 && groups[1][1] === 2) { cat = 2; tb = groups.map((g) => g[0]); }
    else if (groups[0][1] === 2) { cat = 1; tb = groups.map((g) => g[0]); }
    else { cat = 0; tb = r; }
    let score = cat;
    for (let i = 0; i < 5; i++) score = score * 13 + (tb[i] || 0);
    return score;
  }
  const categoryOf = (score) => Math.floor(score / Math.pow(13, 5));

  // Best 5 of 5 to 7 cards.
  function evaluate(cards) {
    let best = -1;
    const n = cards.length;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++)
      for (let d = c + 1; d < n; d++) for (let e = d + 1; e < n; e++) {
        const s = evaluate5([cards[a], cards[b], cards[c], cards[d], cards[e]]);
        if (s > best) best = s;
      }
    return best;
  }

  function shuffle(rand) {
    const deck = Array.from({ length: 52 }, (_, i) => i);
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    return deck;
  }

  class Game {
    constructor(players, opts = {}) {
      this.players = players.map((p) => ({ name: p.name, stack: p.stack, bot: Boolean(p.bot), level: p.level || 'normal' }));
      this.sb = opts.sb || 50; this.bb = opts.bb || 100;
      this.rand = opts.rand || Math.random;
      this.button = -1; this.phase = 'idle'; this.board = []; this.log = []; this.results = null; this.handNo = 0;
    }
    inHand(i) { const p = this.players[i]; return p.dealt && !p.folded; }
    canAct(i) { const p = this.players[i]; return p.dealt && !p.folded && !p.allIn; }
    nextFrom(i, pred) { const n = this.players.length; for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (pred(j)) return j; } return -1; }
    pot() { return this.players.reduce((s, p) => s + (p.total || 0), 0); }
    say(t) {
      // Use "you" grammar for the human player: "You call", not "You calls".
      if (t.startsWith('You ')) t = t.replace(/^You (folds|checks|calls|bets|raises to|raises|wins|shows)/, (m, v) => 'You ' + ({ folds: 'fold', checks: 'check', calls: 'call', bets: 'bet', 'raises to': 'raise to', raises: 'raise', wins: 'win', shows: 'show' })[v]).replace(' and is all-in', ' and are all-in');
      this.log.push(t);
    }
    put(i, amount) { const p = this.players[i]; const a = Math.min(amount, p.stack); p.stack -= a; p.bet += a; p.total += a; if (p.stack === 0) p.allIn = true; return a; }

    startHand() {
      const seated = this.players.map((p, i) => (p.stack > 0 ? i : -1)).filter((i) => i >= 0);
      if (seated.length < 2) throw new Error('At least two players need chips to start a hand.');
      this.handNo++; this.log = []; this.results = null; this.board = [];
      for (const p of this.players) Object.assign(p, { cards: [], folded: false, allIn: false, bet: 0, total: 0, canRaise: true, dealt: p.stack > 0, shown: false });
      this.button = this.button < 0 ? seated[0] : this.nextFrom(this.button, (j) => this.players[j].dealt);
      this.deck = shuffle(this.rand);
      const headsUp = seated.length === 2;
      this.sbPos = headsUp ? this.button : this.nextFrom(this.button, (j) => this.players[j].dealt);
      this.bbPos = this.nextFrom(this.sbPos, (j) => this.players[j].dealt);
      this.put(this.sbPos, this.sb); this.say(`${this.players[this.sbPos].name} posts the small blind (${this.sb}).`);
      this.put(this.bbPos, this.bb); this.say(`${this.players[this.bbPos].name} posts the big blind (${this.bb}).`);
      this.currentBet = Math.max(this.players[this.sbPos].bet, this.players[this.bbPos].bet);
      this.minRaise = this.bb;
      this.dealOrder = seated.filter((i) => i > this.button).concat(seated.filter((i) => i <= this.button));
      for (let r = 0; r < 2; r++) {
        for (const i of this.dealOrder) this.players[i].cards.push(this.deck.pop());
      }
      this.phase = 'preflop';
      this.needs = new Set(seated.filter((i) => this.canAct(i)));
      this.toAct = this.nextFrom(this.bbPos, (j) => this.needs.has(j));
      this.advance(true);
    }

    legal() {
      const i = this.toAct, p = this.players[i];
      const toCall = Math.max(0, this.currentBet - p.bet);
      const maxTo = p.bet + p.stack;
      const minTo = Math.min(maxTo, this.currentBet + this.minRaise);
      const canRaise = p.canRaise && maxTo > this.currentBet && this.players.some((q, j) => j !== i && this.canAct(j));
      return { player: i, toCall: Math.min(toCall, p.stack), canCheck: toCall === 0, canRaise, minTo, maxTo, pot: this.pot() };
    }

    act(type, amount) {
      if (this.phase === 'done' || this.phase === 'idle') throw new Error('No hand is being played.');
      const i = this.toAct, p = this.players[i], L = this.legal();
      if (type === 'fold') { p.folded = true; this.say(`${p.name} folds.`); }
      else if (type === 'check') { if (!L.canCheck) throw new Error('There is a bet to call.'); this.say(`${p.name} checks.`); }
      else if (type === 'call') { const a = this.put(i, L.toCall); this.say(a ? `${p.name} calls ${a}${p.allIn ? ' and is all-in' : ''}.` : `${p.name} checks.`); }
      else if (type === 'raise') {
        if (!L.canRaise) throw new Error('Raising is not allowed now.');
        let to = Math.round(amount);
        if (to > L.maxTo) to = L.maxTo;
        if (to < L.minTo) to = L.minTo;
        if (to <= this.currentBet) throw new Error('A raise must be more than the current bet.');
        const size = to - this.currentBet, full = size >= this.minRaise;
        const before = new Set(this.needs);
        const wasBet = this.currentBet === 0;
        this.put(i, to - p.bet);
        this.say(`${p.name} ${wasBet ? 'bets' : 'raises to'} ${to}${p.allIn ? ' (all-in)' : ''}.`);
        if (full) {
          this.minRaise = size;
          this.needs = new Set(this.players.map((_, j) => j).filter((j) => j !== i && this.canAct(j)));
          for (const q of this.players) q.canRaise = true;
        } else {
          for (let j = 0; j < this.players.length; j++) {
            if (j === i || !this.canAct(j) || this.players[j].bet >= to) continue;
            if (!before.has(j)) this.players[j].canRaise = false;
            this.needs.add(j);
          }
        }
        this.currentBet = to;
      } else throw new Error('Unknown action ' + type + '.');
      this.needs.delete(i);
      this.advance(false);
    }

    advance(fresh) {
      const live = this.players.map((_, j) => j).filter((j) => this.inHand(j));
      if (live.length === 1) return this.finishUncontested(live[0]);
      for (const j of [...this.needs]) if (!this.canAct(j)) this.needs.delete(j);
      if (this.needs.size === 0) return this.endStreet();
      const from = fresh ? this.toAct - 1 + this.players.length : this.toAct;
      this.toAct = this.nextFrom(from % this.players.length, (j) => this.needs.has(j));
    }

    endStreet() {
      for (const p of this.players) p.bet = 0;
      this.currentBet = 0; this.minRaise = this.bb;
      for (const p of this.players) p.canRaise = true;
      const order = ['preflop', 'flop', 'turn', 'river'];
      const next = order[order.indexOf(this.phase) + 1];
      if (!next) return this.showdown();
      this.deal(next);
      const actors = this.players.map((_, j) => j).filter((j) => this.canAct(j));
      if (actors.length <= 1) { while (this.phase !== 'river') this.deal(order[order.indexOf(this.phase) + 1]); return this.showdown(); }
      this.needs = new Set(actors);
      this.toAct = this.nextFrom(this.button, (j) => this.needs.has(j));
    }

    deal(phase) {
      this.deck.pop(); // burn
      const n = phase === 'flop' ? 3 : 1;
      for (let k = 0; k < n; k++) this.board.push(this.deck.pop());
      this.phase = phase;
      this.say(`${phase[0].toUpperCase() + phase.slice(1)}: ${this.board.map(cardText).join(' ')}`);
    }

    finishUncontested(w) {
      const won = this.pot();
      this.players[w].stack += won;
      this.say(`${this.players[w].name} wins ${won}.`);
      this.results = { pots: [{ amount: won, winners: [w], hand: null }] };
      for (const p of this.players) { p.bet = 0; p.total = 0; }
      this.phase = 'done';
    }

    // Side pots from each player's total; the odd chip goes to the first winner left of the button.
    showdown() {
      this.phase = 'showdown';
      const scores = this.players.map((p, j) => (this.inHand(j) ? evaluate(p.cards.concat(this.board)) : -1));
      for (let j = 0; j < this.players.length; j++) if (this.inHand(j)) this.players[j].shown = true;
      const levels = [...new Set(this.players.map((p) => p.total).filter((t) => t > 0))].sort((a, b) => a - b);
      const pots = []; let prev = 0;
      for (const lv of levels) {
        const amount = this.players.reduce((s, p) => s + Math.max(0, Math.min(p.total, lv) - prev), 0);
        const eligible = this.players.map((_, j) => j).filter((j) => this.inHand(j) && this.players[j].total >= lv);
        const last = pots[pots.length - 1];
        if (last && last.eligible.join() === eligible.join()) last.amount += amount; else pots.push({ amount, eligible });
        prev = lv;
      }
      const results = [];
      for (const pot of pots) {
        if (!pot.amount || !pot.eligible.length) continue;
        const best = Math.max(...pot.eligible.map((j) => scores[j]));
        const winners = pot.eligible.filter((j) => scores[j] === best);
        const share = Math.floor(pot.amount / winners.length);
        let odd = pot.amount - share * winners.length;
        for (const w of winners) this.players[w].stack += share;
        if (odd) { const first = this.nextFrom(this.button, (j) => winners.includes(j)); this.players[first].stack += odd; }
        results.push({ amount: pot.amount, winners, hand: CAT[categoryOf(best)] });
        this.say(`${winners.map((w) => this.players[w].name).join(' and ')} ${winners.length > 1 ? 'split' : 'wins'} ${pot.amount} with ${CAT[categoryOf(best)].toLowerCase()}.`);
      }
      this.results = { pots: results };
      for (const p of this.players) { p.bet = 0; p.total = 0; }
      this.phase = 'done';
    }
  }

  // Chance of winning for a player, by playing out random cards (used by the computer players).
  function equity(hole, board, opponents, sims, rand) {
    const known = new Set(hole.concat(board));
    const rest = Array.from({ length: 52 }, (_, i) => i).filter((c) => !known.has(c));
    let won = 0;
    for (let s = 0; s < sims; s++) {
      const d = rest.slice();
      for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
      let k = 0;
      const full = board.concat(d.slice(k, k + 5 - board.length)); k += 5 - board.length;
      const mine = evaluate(hole.concat(full));
      let best = 0, ties = 0, lost = false;
      for (let o = 0; o < opponents; o++) {
        const sc = evaluate([d[k++], d[k++]].concat(full));
        if (sc > mine) { lost = true; break; }
        if (sc === mine) ties++;
      }
      if (!lost) won += ties ? 1 / (ties + 1) : 1;
      best;
    }
    return won / sims;
  }

  // A sensible computer player: easy calls too much and rarely raises; normal weighs pot odds and bets for value.
  function botDecide(game, rand) {
    const L = game.legal(), p = game.players[L.player];
    const opponents = game.players.filter((q, j) => j !== L.player && game.inHand(j)).length;
    const sims = p.level === 'easy' ? 60 : 220;
    const eq = equity(p.cards, game.board, opponents, sims, rand);
    const potOdds = L.toCall / (L.pot + L.toCall || 1);
    const rel = eq * (opponents + 1);
    const sizeTo = (frac) => game.currentBet + Math.max(game.minRaise, Math.round((L.pot * frac) / game.bb) * game.bb);
    if (p.level === 'easy') {
      if (L.canRaise && eq > 0.78) return ['raise', sizeTo(0.5)];
      if (L.toCall === 0) return ['check'];
      if (eq >= potOdds * 0.7 || rand() < 0.2) return ['call'];
      return ['fold'];
    }
    if (L.canRaise && rel > 1.9) return ['raise', sizeTo(rel > 2.6 ? 0.9 : 0.6)];
    if (L.toCall === 0) {
      if (L.canRaise && (rel > 1.4 || rand() < 0.08)) return ['raise', sizeTo(0.5)];
      return ['check'];
    }
    if (eq >= potOdds) return ['call'];
    return ['fold'];
  }

  const api = { Game, evaluate, evaluate5, categoryOf, CAT, cardText, isRed, botDecide, equity, shuffle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Poker = api;
})(typeof window !== 'undefined' ? window : globalThis);
