// The engine already shuffled these patrons. Reveal them without changing the
// shuffled order, scoring, turn, undo stack or shared multiplayer state.
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let sequence;
  function clear(){
    if(!sequence) return;
    const {backs,tiles,timers}=sequence;
    sequence=null;
    timers.forEach(clearTimeout);
    backs.forEach(b=>b.remove());
    tiles.forEach(t=>{t.classList.remove('waitingPatron');t.style.gridArea='';});
  }
  function begin(state,view,local,sound,button){
    clear();
    const row=document.getElementById('routes');
    const tiles=Array.from(row.children);
    const count=state.players.length;
    if(tiles.length!==count+1)return;
    const timers=[];
    const order=Array.from({length:count},(_,i)=>(state.first+i)%count);
    const backs=tiles.map((tile,i)=>{
      const area='1 / '+(i+1);
      tile.style.gridArea=area;
      tile.classList.add('waitingPatron');
      row.insertAdjacentHTML('beforeend',button('draw '+i,Art.icon('crown')+'<b>Draw</b>','nobleBack',true,'Draw a patron'));
      const back=row.lastElementChild;
      back.style.gridArea=area;
      return back;
    });
    sequence={backs,tiles,timers,order,sound,index:0,view,local};
    turn();
  }
  function turn(){
    const s=sequence;
    const i=s.index;
    const mine=i<s.order.length && (s.local || s.order[i]===s.view);
    if(mine){
      const b=s.backs[i];
      b.disabled=false;
      b.classList.add('drawHere');
      if(s.local) b.querySelector('b').textContent='P'+(s.order[i]+1)+' ↓';
      document.getElementById('announce').textContent='Draw a patron';
    } else {
      s.timers.push(setTimeout(()=>flip(false),reduced.matches?0:215));
    }
  }
  function flip(mine){
    const s=sequence;
    if(!s)return;
    const i=s.index++,back=s.backs[i],tile=s.tiles[i];
    back.disabled=true;
    tile.classList.remove('waitingPatron');
    if(mine) s.sound('patron');
    if(!reduced.matches && tile.animate){
      const opts={duration:275,easing:'ease-in-out',fill:'both'};
      back.animate([{transform:'rotateY(0)'},{transform:'rotateY(90deg) scale(1.12)',offset:.48},{transform:'rotateY(90deg)'}],opts);
      tile.animate([{transform:'rotateY(-90deg)'},{transform:'rotateY(-90deg) scale(1.12)',offset:.48},{transform:'rotateY(0)'}],{...opts,fill:'backwards'});
      s.timers.push(setTimeout(()=>back.remove(),280));
    }else back.remove();
    if(i+1<s.tiles.length) turn();
    else s.timers.push(setTimeout(clear,reduced.matches?0:290));
  }
  function draw(i){
    if(sequence?.index===i && !sequence.backs[i]?.disabled) flip(true);
  }
  window.SilRoPatrons={begin,draw,clear,get pending(){return !!sequence}};
})();
