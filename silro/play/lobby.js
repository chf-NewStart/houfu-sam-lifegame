// The room client owns the roster, invites and polling.
(() => {
  'use strict';
  const {icon, gem, camel, face, place} = window.Art;
  const shareIcon = '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V2m-4 4 4-4 4 4M7 10H4v11h16V10h-3"/></svg>';
  let fanShown=false;
  const brand = () => `<div class="roomBrand">${camel}<span data-brand translate="no">${window.SilRoText.brand}</span></div>`;
  const fan = `<div class="roomFan" dir="ltr" aria-hidden="true">${[[5,2],[0,1],[15,3]].map(([art,suit])=>
    `<span class="roomCard">${place(art)}${gem(suit)}</span>`).join('')}</div>`;
  const feedback = '<div class="roomFeedback" aria-live="polite"></div>';
  const title = text => `<div class="roomTitle" role="heading" aria-level="1">${text}</div>`;
  const button = (action,content,style='roomPrimary',disabled=false) =>
    `<button type="${action==='create'||action==='join'?'submit':'button'}" data-room-action="${action}"
      class="${style}" ${disabled?'disabled':''}>${content}</button>`;

  const portraitButton=id=>`<button type="button" class="roomFace changePortrait" aria-label="Choose a portrait">${face(id)}</button>`;
  function entry(joining) {
    return `${fan}${title(joining?'You’re invited':'Play with friends')}
      <p class="roomMeta">2–4 players <span>·</span> Random first turn</p>
      <form novalidate>
        <label for="guestName">Your nickname</label>
        <div class="nameEntry">${portraitButton(SilRoAvatar.preference??(joining?17:15))}
          <input id="guestName" name="nickname" enterkeyhint="go" type="text" required dir="auto"
            autocomplete="nickname" autocorrect="off" spellcheck="false" placeholder="Up to 12 characters">
        </div>
        ${feedback}
        ${joining?button('join','Join room'):button('create','Create room')}
      </form>
      <p class="roomHint">${joining?'No account needed.':'Send the invite link to up to three friends.'}</p>`;
  }

  const levels={easy:'Easy',standard:'Standard',expert:'Expert',coach:'Jiedushi',shah:'Shah'};
  // Allocate each portrait once, including when both bots have the same level.
  const seatPortraits=SilRoAvatar.seats;
  function botRow(level,index,host,portrait) {
    const id='roomBotName'+index;
    const style=level==='coach'?' envoy':level==='shah'?' shah':'';
    const controls=host?`<span class="roomDifficulty">
        <select data-room-bot="${index}" aria-label="Bot difficulty" aria-describedby="${id}">
          ${Object.keys(levels).map(key=>`<option value="${key}"${key===level?' selected':''}>${window.SilRoText.tr(levels[key])}</option>`).join('')}
        </select>${Art.rank(level,true)}${icon('next')}
      </span>
      <button type="button" class="roomRemove" data-room-action="remove-bot" data-index="${index}"
        aria-label="Remove bot" aria-describedby="${id}" title="Remove bot">${icon('close')}</button>`:
      `<span class="roomLevel">${Art.rank(level)||levels[level]}</span>`;
    return `<li class="roomBot"><span class="roomFace">${face(portrait)}</span>
      <span class="roomBotIdentity"><bdi id="${id}" class="roomName${style}"></bdi><small>Bot</small></span>
      ${controls}</li>`;
  }

  // Native option labels are excluded from the shared translation pass.
  window.addEventListener('change',event=>{
    if(!event.target.matches('#lobby [data-locale]'))return;
    document.querySelectorAll('#lobby [data-room-bot] option').forEach(option=>{
      option.textContent=window.SilRoText.tr(levels[option.value]);
    });
  });

  function waiting({seat,names,bots=[],portraits}) {
    const humans=names.length-bots.length;
    const host=seat===0, full=names.length===4, ready=humans>=2;
    const faces=portraits||seatPortraits(names.length,bots);
    const chairs=Array.from({length:4},(_,index)=>{
      const portrait=faces[index];
      if(index>=names.length) {
        const add=host && index===names.length && bots.length<2
          ?button('add-bot',icon('plus')+'Add bot','roomAdd'):'';
        return `<li class="roomOpen"><span class="roomFace">${icon('person')}</span><span>Open seat</span>${add}</li>`;
      }
      if(index>=humans)return botRow(bots[index-humans],index-humans,host,portrait);
      return `<li>${seat===index?portraitButton(portrait):`<span class="roomFace">${face(portrait)}</span>`}
        <bdi class="roomName"></bdi>${seat===index?'<span class="roomYou">You</span>':''}
        ${index===0?'<span class="roomHost">Host</span>':''}</li>`;
    }).join('');
    const invite = full ? '<p class="roomHint">All four seats are taken.</p>' :
      `<div class="roomActions">${button('share',shareIcon+'Share invite',ready?'roomSecondary':'roomPrimary')}
        ${button('copy',icon('copy')+'Copy link','roomSecondary')}</div>
       <p class="roomHint">${!ready && bots.length?'Invite at least one friend.':'Anyone with the link can join until the game starts.'}</p>`;
    return `${title(ready?'Your table':'Waiting for friends')}
      <p class="roomMeta" role="status">${names.length} of 4 seats filled <span>·</span> Random first turn</p>
      <ul class="roomSeats" aria-label="Players">${chairs}</ul>
      ${invite}${feedback}
      ${host?button('start','Start game','roomPrimary',!ready):'<p class="roomWait">Waiting for the host to start…</p>'}
      ${button('leave',host?'Close room':'Leave room','roomText')}`;
  }

  function content(model) {
    switch(model.stage) {
      case 'home': return fan+title('Play with friends')+button('setup','Create a room')+
        '<p class="roomHint">To join a table, open your friend’s invite link.</p>';
      case 'create': case 'join': return entry(model.stage==='join');
      case 'waiting': return waiting(model);
      case 'closed': return title(model.error?'Can’t join this table':'Room closed')+feedback+button('home','Back to home');
      case 'error': return title('Couldn’t open room')+feedback+button('retry','Try again')+button('home','Back to home','roomText');
      default: return '<p role="status">Opening room…</p>';
    }
  }

  function render(model,dispatch) {
    const root=document.getElementById('lobby');
    const previous=root.querySelector('#guestName');
    const sameForm=previous && root.dataset.stage===model.stage;
    const returnFocus=sameForm && previous===document.activeElement && !model.busy;
    root.dataset.stage=model.stage;
    root.hidden=false;
    const back=['create','join','waiting'].includes(model.stage)
      ?button('back',icon('back')+'Back','roomBack'):'';
    root.innerHTML=`<div class="roomBody"><div class="roomBar">${back}${brand()}${window.SilRoText.select()}</div>${content(model)}</div>`;
    const cards=root.querySelector('.roomFan');
    if(cards)Art.bindFan(cards);
    if(cards && !fanShown){
      cards.classList.add('dealFan');
      fanShown=true;
    }
    const input=root.querySelector('#guestName');
    const edit=root.querySelector('.changePortrait');
    if(edit)edit.onclick=()=>{
      const seat=model.seat, current=input?SilRoAvatar.preference??(model.stage==='join'?17:15):model.portraits[seat];
      const taken=input?[]:model.portraits.filter((_,i)=>i!==seat);
      SilRoAvatar.choose(current,taken,id=>{
        if(input){SilRoAvatar.remember(id);edit.innerHTML=face(id);}
        else dispatch('portrait',id);
      });
    };
    const status=root.querySelector('.roomFeedback');
    function message(text,error=false) {
      if(!status) return;
      status.textContent=text || '';
      status.classList.toggle('roomError',error);
      status.setAttribute('role',error?'alert':'status');
    }
    if(model.busy) root.querySelectorAll('button,input,select[data-room-bot]').forEach(el=>el.disabled=true);
    if(input) {
      input.value=sameForm?previous.value:model.name || '';
      if(returnFocus) {
        input.focus({preventScroll:true});
        input.setSelectionRange(previous.selectionStart,previous.selectionEnd);
      }
      input.oninput=()=>message('');
    }
    root.querySelectorAll('.roomName').forEach((label,i)=>{
      const name=model.names[i];
      label.textContent=label.classList.contains('shah') && Art.persianNames[name] || name;
    });
    SilRoPicker.mount(root);
    message(model.error || model.notice,!!model.error);
    root.onsubmit=event=>{
      event.preventDefault();
      if(!input || model.busy) return;
      const name=input.value.normalize('NFKC').trim().replace(/ +/g,' ');
      if(!/^(?:[\p{L}\p{N}]\p{M}{0,3}|[ _-]){1,12}$/u.test(name)) {
        message(name?'Use 1–12 letters, numbers, spaces, hyphens or underscores.':'Enter a nickname to play.',true);
        input.focus();
        return;
      }
      dispatch(model.stage,name);
    };
    const bots=model.bots||[];
    root.onchange=event=>{
      if(model.busy || !event.target.matches('select[data-room-bot]'))return;
      const next=bots.slice();
      next[Number(event.target.dataset.roomBot)]=event.target.value;
      dispatch('bots',next);
    };
    root.onclick=event=>{
      const target=event.target.closest('button[data-room-action]');
      if(target?.type!=='button' || target.disabled || model.busy)return;
      const action=target.dataset.roomAction;
      if(action==='add-bot')dispatch('bots',[...bots,'standard']);
      else if(action==='remove-bot')dispatch('bots',bots.filter((_,i)=>i!==Number(target.dataset.index)));
      else dispatch(action);
    };
  }
  window.SilRoLobby={render,seatPortraits};
})();
