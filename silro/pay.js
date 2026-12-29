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
  let active, discardGesture;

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

  function captureReserve(card,drop,returned) {
    const source=rect(document.querySelector('#bank .token.color5'));
    const snap=source && capture(card,1);
    return snap ? {...snap,reserve:card.id,bank:center(source),drop,returned} : null;
  }

  function clear() {
    discardGesture?.();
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
  function silkCoin(size) {
    const coin = make('silkCoin color5');
    coin.style.width = coin.style.height = size+'px';
    coin.innerHTML = '<span class="chip">'+Art.gem(5)+'</span>';
    return coin;
  }

  // A tap keeps the ordinary button behavior. Only start a drag once the
  // pointer moves far enough, then consume its synthesized click on release.
  function bindBank({start,finish}) {
    let blockClick=false;
    document.addEventListener('click',e=>{
      if(!blockClick || !e.detail)return;
      blockClick=false;
      e.preventDefault();
      e.stopImmediatePropagation();
    },true);
    document.addEventListener('pointerdown',down=>{
      if(!down.isPrimary || down.button!==0)return;
      blockClick=false;
      const button=down.target.closest('#bank .dragSilk');
      if(!button)return;
      const id=down.pointerId;
      let coin,hover;
      function moveCoin(e){
        if(e.pointerId!==id)return;
        if(!coin){
          if(Math.hypot(e.clientX-down.clientX,e.clientY-down.clientY)<7)return;
          if(!start()){discard();return;}
          if(button.hasPointerCapture(id) || e.type==='pointermove'){
            try{button.setPointerCapture(id);}catch{}
          }
          coin=silkCoin(Math.min(50,Math.max(34,button.offsetWidth)));
          coin.classList.add('silkDrag');
          coin.setAttribute('aria-hidden','true');
          document.body.append(coin);
          button.classList.add('liftingSilk');
        }
        const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('#market .reserveTarget');
        if(hit!==hover){
          hover?.classList.remove('silkHover');
          hover=hit;
          hover?.classList.add('silkHover');
        }
        coin.style.transform=move({x:e.clientX,y:e.clientY});
      }
      function discard(){
        document.removeEventListener('pointermove',moveCoin);
        document.removeEventListener('pointerup',up);
        document.removeEventListener('pointercancel',cancel);
        window.removeEventListener('blur',cancel);
        window.removeEventListener('resize',cancel);
        button.classList.remove('liftingSilk');
        hover?.classList.remove('silkHover');
        coin?.remove();
        discardGesture=null;
      }
      function cancel(e){
        if(e.pointerId!=null && e.pointerId!==id)return;
        discard();
        if(coin)finish(null);
      }
      function up(e){
        if(e.pointerId!==id)return;
        moveCoin(e);
        discard();
        if(!coin)return;
        blockClick=true;
        finish(hover?.dataset.do.slice(5),{x:e.clientX,y:e.clientY});
      }
      discardGesture=discard;
      document.addEventListener('pointermove',moveCoin);
      document.addEventListener('pointerup',up);
      document.addEventListener('pointercancel',cancel);
      window.addEventListener('blur',cancel);
      window.addEventListener('resize',cancel);
    });
  }

  function fly(snapshot) {
    clear();
    if (!snapshot || reduced.matches) return 0;
    const {target, anchor, face, count, bonus, reserve, drop, bank, returned} = snapshot;
    const market = document.getElementById('market');
    const wallet = rect(document.querySelector('#home .column.color5 .coin'));
    const to = reserve ? rect(document.querySelector('#home .held[data-do="card '+CSS.escape(reserve)+'"]')) ||
      rect(document.querySelector('#home .reservedBtn')) : rect(document.querySelector('#home .column.color'+bonus+' .discount'));
    if (!wallet || !to || !market) return 0;
    const origin = drop || bank || center(wallet), end = center(to), card = center(target);
    const size = Math.max(31,Math.min(49,target.width*.47));
    const lift = drop ? 165 : 470 + (count-1)*65, duration = lift+430;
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
      const coin = silkCoin(size);
      if (!i && !drop) {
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
        return {transform:move(route(t), .86+crest*.35, -19*crest),opacity:k===0&&!drop?0:1};
      });
      animate(coin,frames,drop?115:365,65*i);
      if(reserve){
        // The card and silk go to separate places. Returning the new silk
        // at the token limit sends it back to the bank instead of the wallet.
        const destination=returned?bank:center(wallet);
        const path=curve(card,destination,-side);
        const split=Array.from({length:17},(_,k)=>{
          const t=k/16;
          return {transform:move(path(t),.86-.24*t),opacity:Math.min(1,(1-t)*5)};
        });
        coin.animate(split,{duration:365,delay:lift,fill:'forwards',easing:'cubic-bezier(.45,0,.32,1)'});
        pulse(overlay,destination,26,duration-210,5);
      }else animate(coin.firstElementChild,[{opacity:1},{opacity:0}],95,lift-95);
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
    pulse(overlay,end,Math.max(30,Math.min(50,to.height)),duration-210,bonus);
    return duration;
  }
  window.SilRoPay = {capture, captureReserve, bindBank, fly, clear};
})();
