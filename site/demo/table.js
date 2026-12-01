(() => {
  'use strict';
  const P = window.Poker;
  const Outlaws = window.Outlaws;
  const Portraits = window.Portraits;
  const $ = (id) => document.getElementById(id);
  const rand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
  const myAvatar = Outlaws.getOrCreateAvatar();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const table = $('table');
  const deck = $('deck');
  const animations = new Set();
  const displayed = new Set();
  const phaseName = { preflop: 'Preflop', flop: 'Flop', turn: 'Turn', river: 'River', done: 'Hand complete' };
  const seatsByCount = {
    2: ['south', 'north'],
    3: ['south', 'northwest', 'northeast'],
    4: ['south', 'northwest', 'north', 'northeast'],
    5: ['south', 'southwest', 'northwest', 'northeast', 'southeast'],
    6: ['south', 'southwest', 'northwest', 'north', 'northeast', 'southeast'],
    10: ['south', 'southwest', 'sw-outer', 'nw-outer', 'northwest', 'north',
      'northeast', 'ne-outer', 'se-outer', 'southeast']
  };

  let game, seatAvatars, busy = false, dealing = '', botTimer = null, boardSeen = 0;
  const live = () => game.phase !== 'idle' && game.phase !== 'done';
  const tableEnded = () => game.players[0].stack === 0 || game.players.filter((p) => p.stack > 0).length < 2;

  function node(tag, className, content) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content !== undefined) element.textContent = content;
    return element;
  }

  function newGame() {
    clearTimeout(botTimer);
    botTimer = null;
    animations.forEach((animation) => animation.cancel());
    dealing = '';
    busy = false;
    boardSeen = 0;
    displayed.clear();
    const count = Number($('opp').value) + 1;
    const level = $('lvl').value;
    seatAvatars = [myAvatar, ...Array.from({ length: count - 1 }, () => Outlaws.generateAvatar())];
    const names = new Set(['You']);
    const players = seatAvatars.map((avatar, i) => {
      if (i === 0) return { name: 'You', stack: 10000 };
      const parts = avatar.name.split(' ');
      let name = parts[0];
      if (names.has(name)) name = parts[0] + ' ' + parts.at(-1).charAt(0) + '.';
      if (names.has(name)) name = parts[0] + ' ' + (i + 1);
      names.add(name);
      return { name, bot: true, stack: 10000, level };
    });
    game = new P.Game(players, { sb: 50, bb: 100, rand });
    table.classList.toggle('full', count === 10);
    $('log').textContent = 'Everyone starts with 10,000 play chips.';
    render();
    updateControls();
  }

  function card(value, small = false) {
    const down = value === null;
    const element = node('span', 'card' + (small ? ' small' : '') + (down ? ' down' : P.isRed(value) ? ' red' : ''));
    const inner = node('span', 'card-inner');
    const label = down ? 'Face-down card' : P.cardText(value);
    element.setAttribute('role', 'img');
    element.setAttribute('aria-label', label);
    inner.setAttribute('aria-hidden', 'true');
    inner.append(node('span', 'card-face', down ? '' : label), node('span', 'card-back'));
    element.append(inner);
    return element;
  }

  function render() {
    table.querySelectorAll('.seat').forEach((seat) => seat.remove());
    const seats = game.players.map((player, i) => {
      const seat = node('div', 'seat');
      const avatar = seatAvatars[i];
      const name = node('div', 'seat-name');
      const cards = node('div', 'cards');
      seat.dataset.seat = i;
      seat.style.gridArea = seatsByCount[game.players.length][i];
      seat.classList.toggle('me', i === 0);
      seat.classList.toggle('turn', live() && game.toAct === i);
      seat.classList.toggle('out', !!player.folded || (!player.dealt && game.phase !== 'idle'));
      if (!player.folded) {
        for (const value of player.cards || []) cards.append(card(i === 0 || player.shown ? value : null, i !== 0));
      }
      const image = node('div', 'av');
      image.style.backgroundImage = 'url("' + Portraits.pickPortrait(avatar) + '")';
      image.title = avatar.name + ' · ' + avatar.rarity;
      name.append(node('span', 'nm', player.name));
      if (game.button === i) {
        const button = node('span', 'dbtn', 'D');
        button.title = 'Dealer button · ' + player.name;
        button.setAttribute('role', 'img');
        button.setAttribute('aria-label', button.title);
        name.append(button);
      }
      seat.append(cards, image, name, node('div', 'st', player.stack.toLocaleString()),
        node('div', 'bet', player.bet ? player.bet.toLocaleString() : ''));
      table.append(seat);
      return { seat, cards: Array.from(cards.children) };
    });
    const board = game.board.map((value) => card(value));
    const slots = Array.from({ length: 5 - board.length }, () => {
      const slot = node('span', 'card slot');
      slot.setAttribute('aria-hidden', 'true');
      return slot;
    });
    $('board').replaceChildren(...board, ...slots);
    $('pot').textContent = game.pot().toLocaleString();
    return { board, seats };
  }

  function updateControls() {
    const myTurn = live() && game.toAct === 0 && !busy;
    for (const id of ['fold', 'call', 'raise', 'amt']) $(id).disabled = !myTurn;
    $('next').disabled = busy || live();
    $('next').textContent = dealing || (live() ? 'Hand in progress' : game.phase === 'idle' ? 'Deal first hand' :
      tableEnded() ? 'Start a new table' : 'Shuffle & deal');
    const hand = 'Hand ' + game.handNo + ' · ' + phaseName[game.phase];
    const status = dealing || (game.phase === 'idle' ? 'Blinds 50 / 100' : hand + (myTurn ? ' · Your turn' : ''));
    if ($('hand-info').textContent !== status) $('hand-info').textContent = status;
    if (!myTurn) return;
    const legal = game.legal();
    const amount = $('amt');
    const oldAmount = Number(amount.value);
    $('call').textContent = legal.canCheck ? 'Check' : 'Call ' + legal.toCall.toLocaleString();
    amount.min = legal.minTo;
    amount.max = legal.maxTo;
    amount.value = Math.max(legal.minTo, Math.min(oldAmount, legal.maxTo));
    $('raise').disabled = amount.disabled = !legal.canRaise;
    updateRaise();
  }

  function updateRaise() {
    if (!live() || busy || game.toAct !== 0) return;
    const amount = Number($('amt').value);
    $('raise').textContent = (amount >= game.legal().maxTo ? 'All-in ' : game.currentBet ? 'Raise to ' : 'Bet ') + amount.toLocaleString();
  }

  function showLog() {
    const lines = game.log.slice(-3);
    if (game.phase === 'done' && tableEnded()) {
      lines.push(game.players[0].stack === 0 ? 'You are out of chips. Start a new table to play again.' : 'You won every chip.');
    }
    $('log').replaceChildren(...lines.map((line, i) =>
      node('div', game.phase === 'done' && i === lines.length - 1 ? 'result' : '', line)));
  }

  function toggleSheet() {
    const sheet = $('sheet');
    const open = sheet.hidden;
    sheet.hidden = !open;
    $('sheetbtn').setAttribute('aria-expanded', String(open));
    if (!open) return;
    const photo = node('img');
    photo.src = Portraits.pickPortrait(myAvatar);
    photo.alt = '';
    const traits = Object.entries(myAvatar.traits).map(([name, trait]) => name + ': ' + trait.value).join(' · ');
    sheet.replaceChildren(node('h2', '', myAvatar.name), node('div', 'rarity ' + myAvatar.rarity, myAvatar.rarity),
      photo, node('p', '', myAvatar.story), node('div', 'traits', traits));
  }

  function animate(element, keyframes, options) {
    if (!element || !element.animate || motion.matches) return Promise.resolve();
    const animation = element.animate(keyframes, options);
    animations.add(animation);
    return animation.finished.catch(() => {}).finally(() => animations.delete(animation));
  }

  function fly(cardElement, source, delay) {
    const target = cardElement.getBoundingClientRect();
    const x = source.left + (source.width - target.width) / 2 - target.left;
    const y = source.top + (source.height - target.height) / 2 - target.top;
    return animate(cardElement, [
      { transform: 'translate(' + x + 'px,' + y + 'px) rotate(-18deg) scale(.78)', opacity: 0 },
      { opacity: 1, offset: .16 },
      { transform: 'none', opacity: 1 }
    ], { delay, duration: 230, easing: 'cubic-bezier(.17,.73,.33,1)', fill: 'backwards' });
  }

  function flip(cardElement, delay) {
    return animate(cardElement.firstElementChild, [
      { transform: 'rotateY(180deg)' }, { transform: 'rotateY(0deg)' }
    ], { delay, duration: 230, easing: 'ease-in-out', fill: 'backwards' });
  }

  async function present({ opening = false, oldButton } = {}) {
    const current = game;
    busy = true;
    const { board, seats } = render();
    updateControls();
    const jobs = [];
    const source = deck.getBoundingClientRect();
    let delay = 0;
    if (opening) {
      const newButton = table.querySelector('.dbtn');
      if (oldButton && newButton) {
        const target = newButton.getBoundingClientRect();
        jobs.push(animate(newButton, [
          { transform: 'translate(' + (oldButton.left - target.left) + 'px,' + (oldButton.top - target.top) + 'px)' },
          { transform: 'none' }
        ], { duration: 280, easing: 'ease-out' }));
      }
      for (let round = 0; round < 2; round++) {
        for (const i of game.dealOrder) {
          const element = seats[i].cards[round];
          if (!element) continue;
          jobs.push(fly(element, source, delay));
          if (i === 0) jobs.push(flip(element, delay + 200));
          delay += 48;
        }
      }
      delay += 245;
    }
    for (const element of board.slice(boardSeen)) {
      jobs.push(fly(element, source, delay), flip(element, delay + 200));
      delay += 100;
    }
    const boardChanged = board.length > boardSeen;
    boardSeen = board.length;
    const showdownAt = delay + (boardChanged ? 350 : 0);
    for (let i = 1; i < game.players.length; i++) {
      if (!game.players[i].shown || displayed.has(i)) continue;
      displayed.add(i);
      for (const [j, element] of seats[i].cards.entries()) jobs.push(flip(element, showdownAt + j * 85));
    }
    await Promise.all(jobs);
    if (game !== current) return;
    dealing = '';
    showLog();
    if (game.phase === 'done') {
      const winners = new Set(game.results.pots.flatMap((pot) => pot.winners));
      for (const [i, { seat }] of seats.entries()) {
        seat.classList.toggle('win', winners.has(i));
        seat.classList.toggle('lose', !winners.has(i) && game.players[i].dealt && game.players[i].stack === 0);
      }
    }
    busy = live() && game.toAct !== 0;
    updateControls();
    if (busy) {
      botTimer = setTimeout(() => {
        if (game !== current) return;
        game.act(...P.botDecide(game, rand));
        void present();
      }, 420);
    }
  }

  async function deal() {
    if (busy || live()) return;
    if (tableEnded()) {
      newGame();
      return;
    }
    const current = game;
    busy = true;
    dealing = 'Shuffling…';
    updateControls();
    await animate(deck, [
      { transform: 'rotate(9deg)' }, { transform: 'translateX(-6px) rotate(-16deg)' },
      { transform: 'translateX(7px) rotate(20deg)' }, { transform: 'rotate(9deg)' }
    ], { duration: 310, easing: 'ease-in-out' });
    if (game !== current) return;
    const oldButton = table.querySelector('.dbtn')?.getBoundingClientRect();
    game.startHand();
    boardSeen = 0;
    displayed.clear();
    dealing = 'Dealing…';
    await present({ opening: true, oldButton });
  }

  function human(type, amount) {
    if (!live() || busy || game.toAct !== 0) return;
    game.act(type, amount);
    void present();
  }

  $('next').onclick = () => { void deal(); };
  $('newgame').onclick = newGame;
  $('opp').onchange = $('lvl').onchange = () => {
    if (game.phase === 'idle' && !busy) newGame();
  };
  $('sheetbtn').onclick = toggleSheet;
  $('fold').onclick = () => human('fold');
  $('call').onclick = () => human('call');
  $('raise').onclick = () => human('raise', Number($('amt').value));
  $('amt').oninput = updateRaise;

  const query = new URLSearchParams(location.search);
  if (['1', '2', '3', '4', '5', '9'].includes(query.get('opp'))) $('opp').value = query.get('opp');
  if (['easy', 'normal'].includes(query.get('lvl'))) $('lvl').value = query.get('lvl');
  newGame();
})();
