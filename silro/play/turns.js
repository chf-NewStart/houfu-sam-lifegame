// Animate a public play on the old board, before its market slot is refilled.
(() => {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let clear=()=>{};
  function show(seat,kind,source,face,caption){
    clear();
    if(document.hidden || document.querySelector('.shell').hidden)return;
    const player=document.querySelector('.who[data-do="stats '+seat+'"]');
    const target=player?.querySelector('.portrait')||player;
    const overlay=document.createElement('div');
    overlay.className='roomPlay';
    overlay.dataset.kind=kind;
    overlay.dataset.seat=seat;
    // The board announces the same move once when the animation completes.
    overlay.setAttribute('aria-hidden','true');
    overlay.innerHTML='<div class="roomFocus">'+face+'<div class="roomCaption">'+caption+'</div></div>';
    document.body.append(overlay);
    const label=overlay.querySelector('.roomCaption');
    const tile=face && overlay.querySelector('.roomFocus').firstElementChild;
    const moving=!reduced.matches && !!overlay.animate;
    const length=tile ? (kind==='patron'?2500:2150) : 1050;
    const hold=moving?length: length-300;
    const from=source?.getBoundingClientRect(), to=target?.getBoundingClientRect();
    const origin=tile && tile.getBoundingClientRect();
    if(source?.matches('.card,.route'))source.classList.add('roomLifted');
    player?.classList.add('roomRecipient');
    if(moving){
      overlay.animate([{background:'transparent'},{background:'rgba(3,12,23,.55)',offset:.16},
        {background:'rgba(3,12,23,.55)',offset:.8},{background:'transparent'}],{duration:length,fill:'both'});
      label.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none',offset:.18},
        {opacity:1,offset:.8},{opacity:0}],{duration:length,fill:'both'});
      if(tile && origin.width){
        const offset=(r,angle,limit)=>{
          if(!r?.width || !r.height)return 'scale(.75)';
          const x=r.left+r.width/2-origin.left-origin.width/2;
          const y=r.top+r.height/2-origin.top-origin.height/2;
          const scale=Math.min(limit,r.width/origin.width,r.height/origin.height);
          return 'translate3d('+x+'px,'+y+'px,0) rotate('+angle+'deg) scale('+scale+')';
        };
        const ease='cubic-bezier(.18,.75,.27,1)';
        tile.animate([
          {transform:offset(from,0,1),opacity:1,easing:ease},
          {transform:'rotate(-2deg) scale(1.035)',offset:.15,easing:'ease-out'},
          {transform:'none',offset:.22},{transform:'none',opacity:1,offset:.78,easing:'cubic-bezier(.55,.03,.7,.48)'},
          {transform:offset(to,5,.25),opacity:0,offset:1}
        ],{duration:length,fill:'both'});
      }
    }
    return new Promise(resolve=>{
      const finish=()=>{
        clearTimeout(timer);
        document.removeEventListener('visibilitychange',finish);
        reduced.removeEventListener?.('change',finish);
        source?.classList.remove('roomLifted');
        player?.classList.remove('roomRecipient');
        overlay.remove();
        clear=()=>{};
        resolve();
      };
      const timer=setTimeout(finish,hold);
      clear=finish;
      document.addEventListener('visibilitychange',finish);
      reduced.addEventListener?.('change',finish);
    });
  }
  window.SilRoTurns={show,clear:()=>clear()};
})();
