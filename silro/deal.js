// Opening animation only. The engine has already shuffled and filled the market.
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const shuffle = 350, stagger = 82;
  let active = null;

  function clear() {
    if (!active) return;
    const {market, timers, piles, flights, clearPatrons} = active;
    active = null;
    window.removeEventListener('resize', clear);
    reduced.removeEventListener?.('change', clear);
    timers.forEach(clearTimeout);
    clearPatrons();
    market.classList.remove('openingDeal');
    for (const layer of piles) layer.remove();
    for (const [flight, card] of flights) {
      // A new render may have already replaced this market.
      if (flight.parentNode === market) flight.replaceWith(card);
    }
  }

  function back(deck) {
    const side = document.createElement('span');
    side.className = 'cardBack';
    side.setAttribute('aria-hidden', 'true');
    side.append(deck.querySelector('.etch').cloneNode(true));
    return side;
  }

  function deal(onSound) {
    clear();
    const market = document.getElementById('market');
    if (!market || reduced.matches) return 0;
    const decks = [...market.querySelectorAll(':scope > .deck')];
    const cards = [...market.querySelectorAll(':scope > .card')];
    if (decks.length !== 3 || cards.length !== 12) return 0;

    // Read all positions before inserting any animation layers.
    const origins = decks.map(d => d.getBoundingClientRect());
    const slots = cards.map(c => c.getBoundingClientRect());
    if (slots.some(r => !r.width || !r.height)) return 0;
    const timers = [], piles = [], flights = [];
    active = {market, timers, piles, flights, clearPatrons:SilRoPatrons.reveal()};
    // One soft card sound for the whole row, just as its first face turns up.
    if (onSound) timers.push(setTimeout(() => onSound('patron'), 255));
    window.addEventListener('resize', clear);
    reduced.addEventListener?.('change', clear);
    market.classList.add('openingDeal');
    decks.forEach((deck, row) => {
      for (let n = 0; n < 3; n++) {
        const layer = back(deck);
        layer.classList.add('shuffleLayer');
        layer.style.setProperty('--fan-delay', (row * 16 + n * 19) + 'ms');
        layer.style.setProperty('--fan-offset', [12, 36, 23][n] + '%');
        layer.style.setProperty('--fan-angle', [-5, 9, -7][n] + 'deg');
        piles.push(layer);
        deck.append(layer);
      }
    });

    let duration = 0;
    cards.forEach((card, index) => {
      const row = Math.floor(index / 4), col = index % 4;
      const from = origins[row], to = slots[index];
      // Send the farthest cards first, so each lands on an empty stretch of table.
      const order = (3 - col) * 3 + row;
      const delay = shuffle + order * stagger;
      const travel = 356 + col * 24;
      const flight = document.createElement('div');
      flight.className = 'flip openingFlight';
      flight.style.setProperty('--deal-x', (from.left - to.left + (from.width - to.width) / 2) + 'px');
      flight.style.setProperty('--deal-y', (from.top - to.top + (from.height - to.height) / 2) + 'px');
      flight.style.setProperty('--deal-delay', delay + 'ms');
      flight.style.setProperty('--travel', travel + 'ms');
      flights.push([flight, card]);
      card.replaceWith(flight);
      flight.append(back(decks[row]), card);
      duration = Math.max(duration, delay + travel);
      if (row === 0 && onSound) timers.push(setTimeout(() => onSound('deal'), delay));
    });
    timers.push(setTimeout(clear, duration));
    onSound?.('shuffle');
    return duration;
  }
  window.SilRoDeal = {deal, clear};
})();
