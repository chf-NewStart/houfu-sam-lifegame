// Lift the original face at its slot before dealing the replacement.
(() => {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const center=r=>({x:r.left+r.width/2,y:r.top+r.height/2});
  const pose=(x,y,tilt,scale)=>'translate3d('+x+'px,'+y+'px,0) rotate('+tilt+'deg) scale('+scale+')';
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
    const start=center(from), end=center(to);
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
    function finish(){
      clearTimeout(timer);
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
    if(moving){
      const dx=end.x-x, dy=end.y-y;
      const tilt=dx<0?-1:1;
      const scale=Math.min(from.width/box.width,from.height/box.height,1);
      const land=Math.min(to.width/box.width,to.height/box.height,.32);
      const arc=Math.min(38,Math.hypot(dx,dy)*.12);
      tile.animate([
        {transform:pose(start.x-x,start.y-y,0,scale),opacity:1,easing:'cubic-bezier(.18,.7,.28,1)'},
        {transform:pose(0,-3,tilt*2,1.02),offset:.16,easing:'ease-out'},
        {transform:pose(0,0,0,1),offset:.26},
        {transform:pose(0,0,0,1),offset:.63,easing:'ease-in'},
        {transform:pose(dx*.46,dy*.46-arc,tilt*5,.8),offset:.81,opacity:1,easing:'ease-out'},
        {transform:pose(dx,dy,0,land),opacity:1,offset:.97},
        {transform:pose(dx,dy,0,land*.75),opacity:0}
      ],{duration:hold,fill:'both'});
    }
    return settled;
  }
  window.SilRoTurns={show,clear:()=>clear()};
})();
