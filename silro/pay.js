// Capture the old artwork before a purchase replaces its market slot.
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const center = r => ({x:r.left + r.width/2, y:r.top + r.height/2});
  const rect = node => {
    const r = node?.getBoundingClientRect();
    return r?.width && r.height ? r : null;
  };
  const make = cls => {
    const div = document.createElement('div');
    div.className = cls;
    return div;
  };
  let active;

  function capture(card, silkCount) {
    if (!card || !Number.isInteger(silkCount) || silkCount<1 || silkCount>5 ||
        reduced.matches || !Element.prototype.animate) return null;
    const key = '[data-do="card '+CSS.escape(card.id)+'"]';
    const market = document.querySelector('#market '+key);
    // Even on a small screen, only our own reserve slots identify private cards.
    const own = document.querySelector('#home .held'+key);
    if (!market && !own) return null;
    const source = market || document.querySelector('#sheet[open] .collection '+key);
    let target = rect(source), anchor;
    if (!target) {
      if (!own) return null;
      const slot = rect(own) || rect(document.querySelector('#home .reservedBtn'));
      const sample = rect(document.querySelector('#market .deck'));
      if (!slot || !sample) return null;
      // Lift a small reserve slot into view so it doesn't cover the silk supply.
      anchor = center(slot);
      const width = Math.min(sample.width,118), height = width*sample.height/sample.width;
      const above = slot.top > innerHeight/2;
      const left = Math.max(8,Math.min(innerWidth-width-8, anchor.x-width/2));
      const top = above ? slot.top-height-50 : slot.bottom+50;
      target = {left, top:Math.max(8,Math.min(innerHeight-height-8,top)), width, height};
    }
    const face = make('card silkPurchase');
    const detail = document.querySelector('#sheet[open] [data-do="buy '+CSS.escape(card.id)+'"]')
      && document.querySelector('#sheet > .card.still');
    if (source || detail) {
      for (const child of (source || detail).children) face.append(child.cloneNode(true));
      face.querySelector('.ready')?.remove();
    } else {
      face.innerHTML = Art.place(card.art)+'<span class="details">'+
        (card.points?'<span class="flag">'+card.points+'</span>':'')+
        '<span class="bonus">'+Art.gem(card.bonus)+'</span></span>';
    }
    return {target, anchor, face, count:silkCount, bonus:card.bonus};
  }

  function clear() {
    if (!active) return;
    clearTimeout(active.timer);
    active.overlay.remove();
    active = null;
    window.removeEventListener('resize', clear);
    reduced.removeEventListener?.('change', clear);
  }

  // Curve across the board with a gentle lift. Reuse the same path for the
  // silk and its trailing glint, then arc the purchase back the other way.
  function curve(start, end, bend) {
    const dx = end.x-start.x, dy = end.y-start.y;
    const distance = Math.hypot(dx,dy) || 1;
    const arc = Math.min(58,distance*.19)*bend;
    return t => {
      const lift = 4*t*(1-t)*arc/distance;
      return {x:start.x+dx*t-dy*lift, y:start.y+dy*t+dx*lift};
    };
  }
  function move({x,y},scale=1,angle=0) {
    return 'translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) rotate('+angle+'deg) scale('+scale+')';
  }
  function animate(node, frames, duration, delay=0) {
    node.animate(frames,{duration,delay,fill:'both',easing:'cubic-bezier(.34,.06,.29,1)'});
  }
  function pulse(overlay, at, size, delay, color) {
    const ring = make('silkPulse color'+color);
    ring.style.width = ring.style.height = size+'px';
    overlay.append(ring);
    animate(ring,[{transform:move(at,.35),opacity:0},{transform:move(at,.83),opacity:1},
      {transform:move(at,1.46),opacity:0}],210,delay);
  }
  function fly(snapshot) {
    clear();
    if (!snapshot || reduced.matches) return 0;
    const {target, anchor, face, count, bonus} = snapshot;
    const market = document.getElementById('market');
    const from = rect(document.querySelector('#home .column.color5 .coin'));
    const to = rect(document.querySelector('#home .column.color'+bonus+' .discount'));
    if (!from || !to || !market) return 0;
    const origin = center(from), end = center(to), card = center(target);
    const size = Math.max(31,Math.min(49,target.width*.47));
    const lift = 470 + (count-1)*65, duration = lift+430;
    const overlay = make('silkPayment');
    overlay.setAttribute('aria-hidden','true');
    overlay.setAttribute('translate','no');
    face.style.width = target.width+'px';
    face.style.height = target.height+'px';
    overlay.append(face);
    market.append(overlay);
    active = {overlay, timer:setTimeout(clear,duration)};
    window.addEventListener('resize', clear);
    reduced.addEventListener?.('change', clear);

    // One streak follows the first coin. Stagger and fan additional coins.
    const side = origin.x > innerWidth/2 ? -1 : 1;
    for (let i=0; i<count; i++) {
      const spread = (i-(count-1)/2)*Math.min(size*.52,target.width*.64/count);
      const route = curve(origin,{x:card.x+spread,y:card.y},side);
      const coin = make('silkCoin color5');
      coin.style.width = coin.style.height = size+'px';
      coin.innerHTML = '<span class="chip">'+Art.gem(5)+'</span>';
      if (!i) {
        const trail = make('silkTrail');
        const path = Array.from({length:19},(_,k)=>{
          const p=route(k/18);
          return (k?'L':'M')+p.x+' '+p.y;
        }).join(' ');
        trail.innerHTML = '<svg width="100%" height="100%"><path d="'+path+'" pathLength="1"/></svg>';
        overlay.append(trail);
        animate(trail.querySelector('path'),[
          {strokeDashoffset:'.32',opacity:0},{strokeDashoffset:'-.1',opacity:.98,offset:.42},
          {strokeDashoffset:'-1',opacity:0}
        ],440);
      }
      overlay.append(coin);
      const frames = Array.from({length:17},(_,k)=>{
        const t=k/16, crest=Math.sin(Math.PI*t);
        return {transform:move(route(t), .86+crest*.35, -19*crest),opacity:k===0?0:1};
      });
      animate(coin,frames,365,65*i);
      animate(coin.firstElementChild,[{opacity:1},{opacity:0}],95,lift-95);
    }
    pulse(overlay, card, size*1.42, lift-160, 5);
    if (anchor) animate(face,[{transform:move(anchor,.24),opacity:0},{transform:move(card),opacity:1}],165);
    else face.style.transform = move(card);
    const returnPath = curve(card,end,side);
    const returnFrames = Array.from({length:17},(_,k)=>{
      const t=k/16;
      return {transform:move(returnPath(t),1-.82*t*t,7*Math.sin(t*Math.PI)),
        opacity:Math.min(1,(1-t)*3.4)};
    });
    // No backwards fill here: the face stays on the table while silk arrives.
    face.animate(returnFrames,{duration:365,delay:lift,fill:'forwards',easing:'cubic-bezier(.45,0,.32,1)'});
    pulse(overlay,end,Math.max(30,to.height),duration-210,bonus);
    return duration;
  }
  window.SilRoPay = {capture, fly, clear};
})();
