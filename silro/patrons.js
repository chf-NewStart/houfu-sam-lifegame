// A patron is already in its final slot. Only its two visible sides turn
// during the opening deal. All seats see the same shuffled row.
(() => {
  'use strict';
  function reveal(){
    const row=document.getElementById('routes');
    const tiles=[...row.querySelectorAll('.route')];
    const backs=tiles.map((tile,i)=>{
      const back=document.createElement('span');
      back.className='nobleBack';
      back.setAttribute('aria-hidden','true');
      back.innerHTML=Art.patronSeal;
      for(const side of [tile,back]){
        side.style.gridArea='1 / '+(i+1);
        side.style.setProperty('--reveal-delay',i*115+'ms');
      }
      tile.classList.add('openingPatron');
      row.append(back);
      return back;
    });
    return ()=>{
      backs.forEach(back=>back.remove());
      tiles.forEach(tile=>{
        tile.classList.remove('openingPatron');
        tile.style.removeProperty('--reveal-delay');
        tile.style.gridArea='';
      });
    };
  }
  window.SilRoPatrons={reveal};
})();
