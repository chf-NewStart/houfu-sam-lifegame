// Lift the original face at its slot before dealing the replacement.
(() => {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const center=r=>({x:r.left+r.width/2,y:r.top+r.height/2});
  const pose=(x,y,sx,sy=sx)=>`translate3d(${x}px,${y}px,0) scale(${sx},${sy})`;

  // Pivot on the short edge opposite the player. Pitch keeps that edge
  // on the table. Yaw lifts the right side, leaving the left corner down.
  function rock(rect,side,pitch,yaw,roll=0){
    const depth=Math.max(rect.width,rect.height)*4.5;
    return `perspective(${depth}px) rotateZ(${roll}deg)
      translate(-50%,${-side*50}%) rotateX(${side*pitch}deg) rotateY(${-yaw}deg)
      translate(50%,${side*50}%)`;
  }
  function flight(focus,tile,source,from,to,box,x,y,duration){
    const start=center(from), end=center(to);
    const dx=end.x-x, dy=end.y-y;
    const side=end.y<start.y?-1:1, turn=dx<0?-1:1;
    const lift=source.classList.contains('roomLifted');
    const contact=pose(start.x-x,start.y-y,from.width/box.width,from.height/box.height);
    const land=Math.min(to.width/box.width,to.height/box.height,.32);
    const timing={duration,fill:'both'};
    const shadow='0 0 0 1px #ffdf9c88,2px 6px 8px #030911aa';
    const airborne=getComputedStyle(tile).boxShadow;
    // Rock the actual printed face first, including compact patron layouts.
    // Blend into the enlarged face at the same position and angle.
    const pickup=lift && source.animate([
      {transform:rock(from,side,0,0),boxShadow:getComputedStyle(source).boxShadow,opacity:1},
      {transform:rock(from,side,19,0),boxShadow:shadow,offset:.050/.12},
      {transform:rock(from,side,32,8),boxShadow:shadow,offset:.088/.12,opacity:1},
      {transform:rock(from,side,32,8),boxShadow:shadow,opacity:0}
    ].map(frame=>({...frame,visibility:'visible'})),{duration:duration*.12,fill:'backwards'});
    const flat=rock(box,side,0,0);
    tile.animate([
      {transform:flat,opacity:lift?0:1,boxShadow:'none'},
      {transform:rock(box,side,32,8),opacity:lift?0:1,boxShadow:shadow,offset:.088},
      {transform:rock(box,side,29,9),opacity:1,boxShadow:shadow,offset:.12,easing:'ease-out'},
      {transform:rock(box,side,-4,-3,turn*2),boxShadow:airborne,offset:.235,easing:'ease-in-out'},
      {transform:flat,offset:.31},
      {transform:flat,offset:.63,easing:'ease-in-out'},
      {transform:rock(box,side,18,7,turn*6),offset:.80,easing:'ease-out'},
      {transform:flat,opacity:1,offset:.965},
      {transform:flat,opacity:0}
    ],timing);
    // Bow the path sideways even for a portrait directly above/below.
    const arc=Math.min(40,Math.hypot(dx,dy)*.14);
    const bend=x<innerWidth/2?arc:-arc;
    const path=[
      {transform:contact},
      {transform:contact,offset:.105,easing:'cubic-bezier(.22,.52,.28,1)'},
      {transform:pose(0,-3,1.015),offset:.235,easing:'ease-in-out'},
      {transform:pose(0,0,1),offset:.31}
    ];
    for(let i=0;i<=12;i++){
      const t=i/12, progress=t*t*(3-2*t), bow=4*progress*(1-progress);
      path.push({offset:.63+.335*t,transform:pose(dx*progress+bend*bow,
        dy*progress-arc*bow,1-(1-land)*progress)});
    }
    path.push({transform:pose(dx,dy,land*.75)});
    focus.animate(path,timing);
    return pickup;
  }
  let clear=()=>{};

  function show(seat,kind,source,face){
    clear();
    if(document.hidden || document.querySelector('.shell').hidden)return;
    const player=document.querySelector('.who[data-do="stats '+seat+'"]');
    const target=player?.querySelector('.portrait')||player;
    const from=source?.getBoundingClientRect(), to=target?.getBoundingClientRect();
    if(!from?.width || !to?.width || !face)return;
    const patron=kind==='patron';
    const overlay=document.createElement('div');
    overlay.className='roomPlay';
    overlay.dataset.kind=kind;
    overlay.dataset.seat=seat;
    // The history announces the same move once the piece lands.
    overlay.setAttribute('aria-hidden','true');
    overlay.innerHTML='<div class="roomFocus">'+face+'</div>';
    document.body.append(overlay);
    const focus=overlay.firstElementChild, tile=focus.firstElementChild;
    const moving=!reduced.matches && !!tile.animate;
    const hold=patron?2500:2150;
    const start=center(from);
    // A purchase from a reserve may start at a tiny bookmark. Scale the
    // lifted face from a market card, keeping even the edge slots in view.
    const slot=document.querySelector('#market .deck').getBoundingClientRect();
    const width=patron ? clamp(from.width*1.32,182,300) :
      Math.min(clamp(slot.width*1.42,118,245),innerWidth*.42,innerHeight*.42);
    const height=width*clamp(slot.height/slot.width,.98,1.34);
    focus.style.setProperty('--lift-width',width+'px');
    focus.style.setProperty('--lift-height',height+'px');
    const box=tile.getBoundingClientRect();
    const x=clamp(start.x,box.width/2+10,innerWidth-box.width/2-10);
    const y=clamp(start.y-13,box.height/2+10,innerHeight-box.height/2-10);
    focus.style.left=(x-box.width/2)+'px';
    focus.style.top=(y-box.height/2)+'px';
    if(source.matches('.card,.route,.held'))source.classList.add('roomLifted');
    player.classList.add('roomRecipient');
    let pickup;
    function finish(){
      clearTimeout(timer);
      if(pickup)pickup.cancel();
      window.removeEventListener('resize',finish);
      document.removeEventListener('visibilitychange',finish);
      reduced.removeEventListener?.('change',finish);
      source.classList.remove('roomLifted');
      player.classList.remove('roomRecipient');
      overlay.remove();
      clear=()=>{};
      done();
    }
    let done;
    const settled=new Promise(resolve=>{done=resolve;});
    const timer=setTimeout(finish,hold);
    clear=finish;
    window.addEventListener('resize',finish);
    document.addEventListener('visibilitychange',finish);
    reduced.addEventListener?.('change',finish);
    if(moving)pickup=flight(focus,tile,source,from,to,box,x,y,hold);
    return settled;
  }
  window.SilRoTurns={show,clear:()=>clear()};
})();
