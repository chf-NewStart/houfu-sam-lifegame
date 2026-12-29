// Keep the select as the source of truth and route picks through the same
// change handlers as the native control. A modal picker escapes scrolling
// setup panels and can show the same portraits on touch and desktop.
(() => {
  'use strict';
  const levels={easy:'Easy',standard:'Standard',expert:'Expert',coach:'Jiedushi',shah:'Shah'};
  function item(level,prior){
    return '<span class="botFace">'+Art.face(Art.botFace(level,prior))+'</span>'+
      (Art.rank(level)||'<span>'+levels[level]+'</span>');
  }
  function open(root,select,trigger,name,prior){
    const menu=document.createElement('dialog');
    menu.className='botMenu';
    menu.setAttribute('aria-label',SilRoText.tr('Bot difficulty')+' · '+name.innerText);
    menu.innerHTML='<div class="botMenuTitle"><button type="button" aria-label="Close">'+Art.icon('close')+'</button></div>';
    const title=name.cloneNode(true);
    title.removeAttribute('id');
    menu.firstChild.prepend(title);
    const choices=Array.from(select.options,option=>{
      const button=document.createElement('button');
      button.type='button';
      button.className='botOption';
      button.value=option.value;
      button.disabled=option.disabled;
      button.setAttribute('aria-pressed',option.selected);
      button.autofocus=option.selected;
      button.innerHTML=item(option.value,prior)+(option.selected?Art.icon('check'):'');
      button.onclick=()=>{
        menu.close();
        if(select.value===option.value)return;
        select.value=option.value;
        select.dispatchEvent(new Event('change',{bubbles:true}));
      };
      menu.append(button);
      return button;
    });
    menu.querySelector('.botMenuTitle button').onclick=()=>menu.close();
    menu.onclick=e=>{if(e.target===menu)menu.close();};
    menu.onclose=()=>{
      trigger.setAttribute('aria-expanded','false');
      menu.remove();
      if(trigger.isConnected)trigger.focus({preventScroll:true});
    };
    menu.onkeydown=e=>{
      const i=choices.indexOf(document.activeElement), n=choices.length;
      const index={ArrowDown:(i+1)%n,ArrowUp:i<=0?n-1:i-1,Home:0,End:n-1}[e.key];
      if(index===undefined)return;
      e.preventDefault();
      choices[index].focus();
    };
    trigger.setAttribute('aria-expanded','true');
    root.append(menu);
    SilRoText.paint(menu);
    menu.showModal();
    // Follow the trigger where there is room, clamping to the viewport in CSS.
    const box=trigger.getBoundingClientRect();
    const below=box.bottom+5, above=box.top-menu.offsetHeight-5;
    const top=below+menu.offsetHeight<=innerHeight-8?below:above>=8?above:box.top+(box.height-menu.offsetHeight)/2;
    menu.style.setProperty('--drop-x',(box.left+(box.width-menu.offsetWidth)/2)+'px');
    menu.style.setProperty('--drop-y',top+'px');
    menu.style.setProperty('--drop-height',menu.offsetHeight+'px');
  }
  function mount(root){
    if(!window.HTMLDialogElement?.prototype.showModal)return;
    const seats=[...root.querySelectorAll('select[data-bot-seat],select[data-room-bot]')];
    for(const [index,select] of seats.entries()){
      const prior=seats.slice(0,index).map(s=>s.value);
      const wrap=select.parentElement;
      if(wrap.classList.contains('withFaces'))continue;
      const name=wrap.parentElement.querySelector('.roomName,b');
      name.id ||= 'botSeatName'+select.dataset.botSeat;
      const trigger=document.createElement('button');
      trigger.type='button';
      trigger.className='botPicker';
      trigger.id=name.id+'Level';
      trigger.disabled=select.disabled;
      trigger.setAttribute('aria-labelledby',name.id+' '+trigger.id);
      trigger.setAttribute('aria-haspopup','dialog');
      trigger.setAttribute('aria-expanded','false');
      trigger.innerHTML=item(select.value,prior);
      trigger.onclick=()=>open(root,select,trigger,name,prior);
      trigger.onkeydown=e=>{
        if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();trigger.click();}
      };
      wrap.querySelector('.rankName')?.remove();
      wrap.classList.add('withFaces');
      wrap.prepend(trigger);
      select.setAttribute('aria-hidden','true');
      select.tabIndex=-1;
      select.onfocus=()=>trigger.focus({preventScroll:true});
      SilRoText.paint(trigger);
    }
  }
  window.SilRoPicker={mount};
})();
