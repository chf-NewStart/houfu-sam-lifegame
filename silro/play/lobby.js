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
  function deckChoice(rules,editable,explain=false) {
    const on=SilRo.isCrossroads(rules);
    const value=`<span class="switch">${on?'On':'Off'}</span>`;
    if(!editable)return `<div class="roomDeck${on?' on':''}" role="status"><b>New card costs</b>${value}</div>`;
    const help=explain?'<small id="roomDeckHelp">New prices and points. Same rules.</small>':'';
    return `<button type="button" class="roomDeck coachSwitch" data-room-action="deck" role="switch"
      aria-checked="${on}" aria-labelledby="roomDeckLabel"${explain?' aria-describedby="roomDeckHelp"':''}>
      <span><b id="roomDeckLabel">New card costs</b>${help}</span>${value}</button>`;
  }
  function entry({stage,byCode,tabs,rules}) {
    const joining=stage==='join';
    const caption=tabs?'Play with friends':byCode?'Join room':joining?'You’re invited':'Create room';
    const roomTabs=tabs?`<div class="roomTabs">
      <button type="button" data-room-action="setup" aria-pressed="${!joining}">Create room</button>
      <button type="button" data-room-action="code-entry" aria-pressed="${joining}">Join room</button>
    </div>`:'';
    const digits=byCode?`<label for="roomCode" class="codeLabel">Room code</label>
      <div class="digitRow" dir="ltr">
        <span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span>
        <input id="roomCode" type="text" dir="ltr" inputmode="numeric" autocomplete="off"
          enterkeyhint="go" required pattern="[0-9]{4}" aria-describedby="codeHelp">
      </div>`:'';
    return `${fan}${title(caption)}
      <p class="roomMeta">2–4 players <span>·</span> Random first turn</p>
      ${roomTabs}
      <form novalidate>
        <label for="guestName">Your nickname</label>
        <div class="nameEntry">${portraitButton(SilRoAvatar.preference??(joining?17:15))}
          <input id="guestName" name="nickname" enterkeyhint="${byCode?'next':'go'}" type="text" required dir="auto"
            autocomplete="nickname" autocorrect="off" spellcheck="false" placeholder="Up to 12 characters">
        </div>
        ${joining?digits:deckChoice(rules,true,true)}${feedback}
        ${joining?button('join','Join room'):button('create','Create room')}
      </form>
      <p class="roomHint" id="codeHelp">${byCode?'Ask your host for the four-digit code.':joining?'No account needed.':'You’ll get a four-digit code to share.'}</p>`;
  }

  // One real field keeps paste, numeric keyboards, leading zeros and screen
  // readers working together. The four boxes only mirror its current value.
  function bindCode(field,initial,clearError) {
    const boxes=field.parentElement.querySelectorAll('span');
    function show(){
      const at=field.selectionStart;
      boxes.forEach((box,i)=>{
        box.textContent=field.value[i]||'';
        box.classList.toggle('next',i===Math.min(at,3));
      });
    }
    field.value=initial;
    field.onfocus=field.onselect=field.onkeyup=show;
    field.oninput=()=>{
      const digits=field.value.normalize('NFKC')
        .replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632))
        .replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776))
        .replace(/[๐-๙]/g,c=>String(c.charCodeAt(0)-3664))
        .replace(/[^0-9]/g,'').slice(0,4);
      if(digits!==field.value)field.value=digits;
      show();clearError();
    };
    field.onclick=e=>{
      const selected=Array.from(boxes).findIndex(box=>e.clientX<=box.getBoundingClientRect().right);
      const pos=selected<0?field.value.length:Math.min(selected,field.value.length);
      field.setSelectionRange(pos,pos+1);
      show();
    };
    field.onpaste=e=>{
      const value=e.clipboardData?.getData('text');
      if(value && value.length>=4){e.preventDefault();field.value=value;field.oninput()}
    };
    show();
  }

  const levels={easy:'Easy',standard:'Standard',expert:'Expert',coach:'Jiedushi',shah:'Shah'};
  // The shared portrait allocator expects humans first. Restore the actual
  // seat order after allocating unique portraits to the whole table.
  function seatPortraits(count,bots=[],choices=[],bySeat) {
    if(!bySeat)return SilRoAvatar.seats(count,bots,choices);
    const humans=choices.filter((_,i)=>!bySeat[i]);
    const faces=SilRoAvatar.seats(count,bots,humans);
    let human=0,bot=count-bots.length;
    return bySeat.map(level=>faces[level?bot++:human++]);
  }
  function botRow(level,index,host,portrait,seat) {
    const id='roomBotName'+index;
    const style=level==='coach'?' envoy':level==='shah'?' shah':'';
    const controls=host?`<span class="roomDifficulty">
        <select data-room-bot="${index}" aria-label="Bot difficulty" aria-describedby="${id}">
          ${Object.keys(levels).map(key=>`<option value="${key}"${key===level?' selected':''}>${window.SilRoText.tr(levels[key])}</option>`).join('')}
        </select>${Art.rank(level,true)}${icon('next')}
      </span>
      <button type="button" class="roomRemove" data-room-action="remove-bot" data-index="${index}" data-seat="${seat}"
        aria-label="Remove bot" aria-describedby="${id}" title="Remove bot">${icon('close')}</button>`:
      `<span class="roomLevel">${Art.rank(level)||levels[level]}</span>`;
    return `<li class="roomBot"><span class="roomFace">${face(portrait)}</span>
      <span class="roomBotIdentity"><bdi id="${id}" class="roomName${style}" data-seat="${seat}"></bdi><small>Bot</small></span>
      ${controls}</li>`;
  }

  // Native option labels are excluded from the shared translation pass.
  window.addEventListener('change',event=>{
    if(!event.target.matches('#lobby [data-locale]'))return;
    document.querySelectorAll('#lobby [data-room-bot] option').forEach(option=>{
      option.textContent=window.SilRoText.tr(levels[option.value]);
    });
  });

  function waiting({seat,host:owner=0,names,bots=[],levels:bySeat,chairs,portraits,code,rules}) {
    const humans=names.length-bots.length;
    const host=seat===owner, full=names.length===4, ready=humans>=2;
    const faces=portraits||seatPortraits(names.length,bots,[],bySeat);
    const positions=chairs??names.map((_,i)=>i);
    const rows=Array.from({length:4},(_,chair)=>{
      const index=positions.indexOf(chair);
      if(index<0) {
        const add=host && bots.length<2?
          `<button type="button" class="roomAdd" data-room-action="add-bot" data-chair="${chair}"
            aria-describedby="openChair${chair}">${icon('plus')}Add bot</button>`:'';
        return `<li class="roomOpen"><span class="roomFace">${icon('person')}</span>
          <span id="openChair${chair}">Open seat<span class="sr"> ${chair+1}</span></span>
          <button type="button" class="roomSit" data-room-action="sit" data-chair="${chair}"
            aria-describedby="openChair${chair}">Sit here</button>${add}</li>`;
      }
      const portrait=faces[index];
      const level=bySeat?bySeat[index]:bots[index-humans];
      if(level)return botRow(level,bySeat?bySeat.slice(0,index).filter(Boolean).length:index-humans,host,portrait,index);
      return `<li>${seat===index?portraitButton(portrait):`<span class="roomFace">${face(portrait)}</span>`}
        <bdi class="roomName" id="roomPlayer${index}" data-seat="${index}"></bdi>${seat===index?'<span class="roomYou">You</span>':''}
        ${index===owner?'<span class="roomHost">Host</span>':host?
          `<button type="button" class="roomPromote" data-room-action="host" data-seat="${index}"
            aria-describedby="roomPlayer${index}">Make host</button>`:''}</li>`;
    }).join('');
    const codeButton=typeof code==='string' && /^[0-9]{4}$/.test(code)?
      button('copy-code',`<span class="caption">Room code</span><strong translate="no" dir="ltr">${code}</strong>${icon('copy')}<span class="sr">Copy code</span>`,'inviteCode'):'';
    const invite = full ? '<p class="roomHint">All four seats are taken.</p>' :
      `${codeButton}<div class="roomActions">${button('share',shareIcon+'Share invite','roomLink')}
        ${button('copy',icon('copy')+'Copy link','roomLink')}</div>
        ${!ready && bots.length?'<p class="roomHint">Invite at least one friend.</p>':''}`;
    return `${title(ready?'Your table':'Waiting for friends')}
      <p class="roomMeta" role="status">${names.length} of 4 seats filled <span>·</span> Random first turn</p>
      ${invite}${feedback}
      ${deckChoice(rules,host)}
      <ul class="roomSeats" aria-label="Players">${rows}</ul>
      ${host?button('start','Start game','roomPrimary',!ready):'<p class="roomWait">Waiting for the host to start…</p>'}
      <div class="roomExits">${!host||ready?button('depart','Leave room','roomText'):''}
        ${host?button('leave','Close room','roomText'):''}</div>`;
  }

  function content(model) {
    switch(model.stage) {
      case 'home': return fan+title('Play with friends')+button('setup','Create room')+button('code-entry','Join room','roomSecondary');
      case 'create': case 'join': return entry(model);
      case 'waiting': return waiting(model);
      case 'closed': return title(model.error?'Can’t join this table':model.notice==='You left the table.'?model.notice:'Room closed')+feedback+button('home','Back to home');
      case 'error': return title('Couldn’t open room')+feedback+button('retry','Try again')+button('home','Back to home','roomText');
      default: return '<p role="status">Opening room…</p>';
    }
  }

  function render(model,dispatch) {
    const root=document.getElementById('lobby');
    const previous=root.querySelector('#guestName');
    const previousCode=root.querySelector('#roomCode')?.value||'';
    const sameForm=previous && root.dataset.stage===model.stage;
    const returnFocus=sameForm && previous===document.activeElement && !model.busy;
    root.dataset.stage=model.stage;
    root.hidden=false;
    const back=['create','join','waiting'].includes(model.stage)
      ?button('back',icon('back')+'Back','roomBack'):'';
    root.innerHTML=`<div class="roomBody"><div class="roomBar">${back}${brand()}${window.SilRoText.select()}</div>${content(model)}
      <button type="button" class="roomText feedbackLink" data-do="feedback">Feedback</button></div>`;
    const cards=root.querySelector('.roomFan');
    if(cards)Art.bindFan(cards);
    if(cards && !fanShown){
      cards.classList.add('dealFan');
      fanShown=true;
    }
    const input=root.querySelector('#guestName');
    const code=root.querySelector('#roomCode');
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
      if(code){
        bindCode(code,previousCode,()=>message(''));
        input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();code.focus()}};
      }
    }
    root.querySelectorAll('.roomName').forEach(label=>{
      const name=model.names[label.dataset.seat];
      label.textContent=label.classList.contains('shah') && Art.persianNames[name] || name;
    });
    SilRoPicker.mount(root);
    message(model.error || (model.notice==='You left the table.'?'':model.notice),!!model.error);
    root.onsubmit=event=>{
      event.preventDefault();
      if(!input || model.busy) return;
      const name=input.value.normalize('NFKC').trim().replace(/ +/g,' ');
      if(!/^(?:[\p{L}\p{N}]\p{M}{0,3}|[ _-]){1,12}$/u.test(name)) {
        message(name?'Use 1–12 letters, numbers, spaces, hyphens or underscores.':'Enter a nickname to play.',true);
        input.focus();
        return;
      }
      if(code && !/^[0-9]{4}$/.test(code.value)){
        message('Enter all four digits.',true);
        code.focus();
        return;
      }
      dispatch(model.stage,name,code?.value);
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
      if(action==='add-bot')dispatch('bots',[...bots,'standard'],{chair:Number(target.dataset.chair)});
      else if(action==='deck')dispatch('deck',SilRo.isCrossroads(model.rules)?SilRo.RULES:SilRo.CROSSROADS);
      else if(action==='remove-bot')dispatch('bots',bots.filter((_,i)=>i!==Number(target.dataset.index)),{remove:Number(target.dataset.seat)});
      else if(action==='host')dispatch('host',Number(target.dataset.seat));
      else if(action==='sit')dispatch('sit',Number(target.dataset.chair));
      else dispatch(action);
    };
  }
  window.SilRoLobby={render,seatPortraits};
})();
