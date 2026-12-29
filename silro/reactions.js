// Only friends tables supply a network sender. The bar never writes to move history.
window.SilRoReactions = (room, send) => {
  'use strict';
  const faces = {
    happy:'Happy', laugh:'Laughing', sneaky:'Sneaky', gg:'Well played',
    angry:'Angry', speechless:'Speechless', wow:'Surprised', cry:'Crying'
  };
  const {tr,add} = window.SilRoText;
  add({
    'Send a reaction':['发送表情','ارسال واکنش','إرسال تفاعل','ส่งอีโมจิ','Enviar una reacción','Tepki gönder'],
    'Bot reactions':['电脑对手表情','واکنش ربات‌ها','تعبيرات الروبوتات','สีหน้าบอต','Reacciones de los bots','Bot ifadeleri'],
    'Happy':['开心','شاد','سعيد','ดีใจ','Feliz','Mutlu'],
    'Laughing':['笑哭了','خنده','ضحك','ขำมาก','Risa','Kahkaha'],
    'Sneaky':['偷笑','شیطنت','ابتسامة ماكرة','ยิ้มเจ้าเล่ห์','Sonrisa pícara','Sinsi gülüş'],
    'Well played':['好棋','آفرین','أحسنت','เล่นได้ดี','Bien jugado','İyi oynadın'],
    'Angry':['生气','عصبانی','غاضب','โกรธ','Enfado','Kızgın'],
    'Speechless':['无语','بی‌حرف','بلا كلام','พูดไม่ออก','Sin palabras','Nutkum tutuldu'],
    'Surprised':['惊讶','متعجب','مندهش','ตกใจ','Sorpresa','Şaşkın'],
    'Crying':['大哭','گریه','بكاء','ร้องไห้','Llanto','Ağlama'],
    'Couldn’t send reaction':['表情发送失败','واکنش ارسال نشد','تعذّر إرسال التفاعل','ส่งอีโมจิไม่สำเร็จ','No se pudo enviar la reacción','Tepki gönderilemedi']
  });
  const make = (tag,cls) => {
    const el = document.createElement(tag);
    el.className = cls;
    return el;
  };
  const toggle = make('button','reactionToggle panel');
  toggle.type = 'button';
  toggle.setAttribute('aria-label','Send a reaction');
  toggle.setAttribute('aria-expanded','false');
  toggle.setAttribute('aria-controls','reactionPicker');
  toggle.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7.8 20.2 3 21.5l1.3-4.8a9.5 9.5 0 1 1 3.5 3.5Z"/><path d="M8 13.2a4.7 4.7 0 0 0 8 0M9 9v.5m6-.5v.5"/></svg>';
  const picker = make('div','reactionPicker');
  picker.hidden = true;
  picker.id = 'reactionPicker';
  picker.setAttribute('role','group');
  picker.setAttribute('aria-label','Send a reaction');
  for(const [kind,label] of Object.entries(faces)){
    const button = make('button','reactionChoice');
    button.type = 'button';

    button.dataset.reaction = kind;
    button.setAttribute('aria-label',label);
    button.onclick = () => react(kind);
    picker.append(button);
  }
  const announcement = make('div','reactionAnnouncement');
  announcement.setAttribute('role','status');
  announcement.setAttribute('translate','no');
  document.body.append(picker,announcement);

  const visible = new Map();
  const seen = new Map();
  let generation = 0, cooldown, noticeTimer;
  let botsOn=true, blockRound=null;
  const botKey='silro-bot-reactions';
  try{botsOn=localStorage.getItem(botKey)!=='off';}catch{}
  function botSwitch(){
    return `<button type="button" class="coachSwitch botReactions${botsOn?' on':''}" role="switch"
      aria-label="Bot reactions" aria-checked="${botsOn}"><b>Bot reactions</b>
      <span class="switch">${botsOn?'On':'Off'}</span></button>`;
  }
  function setBots(on){
    botsOn=on;
    for(const button of document.querySelectorAll('.botReactions')){
      button.classList.toggle('on',on);
      button.setAttribute('aria-checked',String(on));
      button.querySelector('.switch').textContent=on?'On':'Off';
    }
    if(!on)for(const [seat,entry] of visible)if(entry.bot)remove(seat);
  }
  document.addEventListener('click',event=>{
    if(!event.target.closest('.botReactions'))return;
    setBots(!botsOn);
    try{localStorage.setItem(botKey,botsOn?'on':'off');}catch{}
  });
  window.addEventListener('storage',e=>{if(e.key===botKey)setBots(e.newValue!=='off');});
  function position(){
    if(picker.hidden)return;
    const r = toggle.getBoundingClientRect();
    const left = Math.max(6,Math.min(r.right,innerWidth-6)-picker.offsetWidth);
    picker.style.left = Math.round(left)+'px';
    picker.style.top = Math.round(Math.max(6,r.top-picker.offsetHeight-9))+'px';
  }
  function expressionPortrait(id,kind){
    const circle = make('span','portrait');
    circle.innerHTML = Art.face(id);
    circle.firstElementChild.innerHTML = SilRoExpression(id,kind);
    return circle;
  }
  function previews(){
    const id = room.portraits[room.seat];
    if(picker.dataset.portrait===String(id))return;
    picker.dataset.portrait = id;
    for(const button of picker.querySelectorAll('.reactionChoice')){
      const kind = button.dataset.reaction;
      const label = make('span','reactionLabel');
      label.textContent = faces[kind];
      button.replaceChildren(expressionPortrait(id,kind),label);
    }
  }
  function close(refocus=false){
    picker.hidden = true;
    toggle.setAttribute('aria-expanded','false');
    if(refocus)toggle.focus({preventScroll:true});
  }
  toggle.onclick = () => {
    if(!picker.hidden)return close();
    previews();
    toggle.setAttribute('aria-expanded','true');
    picker.hidden = false;
    position();
    picker.firstElementChild.focus({preventScroll:true});
  };
  function outside(e){
    if(!picker.hidden && !picker.contains(e.target) && !toggle.contains(e.target))close();
  }
  document.addEventListener('pointerdown',outside,true);
  document.addEventListener('focusin',outside);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && !picker.hidden){e.preventDefault();e.stopImmediatePropagation();close(true)}
  });
  addEventListener('resize',position);
  addEventListener('scroll',position,{passive:true});
  // The latest face gets two seconds in the bar. A new turn can replace the
  // entire log immediately, without an old timer restoring stale move text.
  let line;
  function clearLine(){
    if(!line)return;
    clearTimeout(line.timer);
    line.node.remove();
    line=null;
  }
  function showLine(seat,entry){
    clearLine();
    const slot = toggle.parentElement?.querySelector('.logs:has(.entry),.coachHistory,.priorityQuestion');
    if(!slot || !entry.avatar)return;
    const node = make('span','reactionLine');
    node.setAttribute('aria-hidden','true'); // The status region already speaks this.
    const name = document.createElement('bdi');
    name.translate = !send;
    name.textContent = entry.avatar.closest('.who').querySelector('.identity b').textContent;
    const id = room.portraits[seat];
    node.append(name,expressionPortrait(id,entry.kind));
    slot.append(node);
    line = {entry,node,id,timer:setTimeout(clearLine,2000)};
  }
  // Reattach only the current expression after a move or a portrait change.
  // Keep the original timer, even when the portrait element gets replaced.
  function paint(seat){
    const entry = visible.get(seat);
    const avatar = document.querySelector('.shell .who[data-do="stats '+seat+'"] .portrait .avatar');
    if(!avatar || avatar===entry.avatar)return;
    entry.avatar = avatar;
    const starter = !!avatar.closest('.who').querySelector('.firstPlayer');
    const id = room.portraits[seat];
    avatar.innerHTML = SilRoExpression(id,entry.kind,starter);
    if(line?.entry===entry && id!==line.id){
      line.id=id;
      line.node.lastElementChild.replaceWith(expressionPortrait(id,entry.kind));
    }
  }
  function refresh(){
    for(const seat of visible.keys())paint(seat);
    if(!picker.hidden){previews();position()}
  }
  function remove(seat){
    const entry = visible.get(seat);
    if(!entry)return;
    if(line?.entry===entry)clearLine();
    clearTimeout(entry.timer);
    entry.pulse?.cancel();
    entry.avatar?.querySelector('.reactionFace')?.remove();
    visible.delete(seat);
  }
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function show(seat,kind,bot=false){
    remove(seat);
    const entry = {kind,bot,timer:setTimeout(()=>remove(seat),3000)};
    visible.set(seat,entry);
    paint(seat);
    showLine(seat,entry);
    // Float up once on arrival. Repainting the table only restores the expression.
    if(!reducedMotion.matches){
      entry.pulse = entry.avatar?.closest('.portrait')?.animate?.([
        {transform:'translateY(0) scale(1)',easing:'ease-out'},
        {transform:'translateY(-7%) scale(1.15)',offset:0.28,easing:'ease-in-out'},
        {transform:'translateY(-10%) scale(1.12)',offset:0.52,easing:'ease-in-out'},
        {transform:'translateY(0) scale(1)'}
      ],{duration:900});
    }
    announcement.textContent = room.names[seat]+' · '+tr(faces[kind]);
  }
  async function react(kind){
    if(toggle.disabled || picker.hidden)return;
    close(true);
    toggle.disabled = true;
    const game = generation;
    show(room.seat,kind);
    try{
      await send?.(kind);
    }catch{
      if(game!==generation)return;
      remove(room.seat);
      announcement.textContent = tr('Couldn’t send reaction');
      announcement.classList.add('failed');
      clearTimeout(noticeTimer);
      noticeTimer = setTimeout(()=>announcement.classList.remove('failed'),2000);
    }finally{
      if(game===generation)cooldown = setTimeout(()=>{toggle.disabled=false},1500);
    }
  }
  function clear(){
    close();
    for(const seat of visible.keys())remove(seat);
    clearTimeout(noticeTimer);
    announcement.classList.remove('failed');
    announcement.textContent = '';
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear()});
  return {
    refresh,
    botSwitch,
    get botsEnabled(){return botsOn;},
    showBot(seat,kind,round){
      if(!botsOn || document.hidden || !toggle.isConnected || !Object.hasOwn(faces,kind))return;
      if(kind!=='happy'){
        if(round===blockRound || visible.has(seat))return;
        blockRound=round;
      }
      show(seat,kind,true);
    },
    attach(log,withBots){
      clearLine();
      const setting=picker.querySelector('.botReactions');
      if(withBots && !setting)picker.insertAdjacentHTML('beforeend',botSwitch());
      if(!withBots)setting?.remove();
      log.append(toggle);
      refresh();
    },
    receive(list,initial=false){
      refresh();
      for(const {seat,kind,id,age} of list||[]){
        if(seat===room.seat || !room.names[seat] || !Object.hasOwn(faces,kind) || id<=(seen.get(seat)||0))continue;
        seen.set(seat,id);
        if(!initial && !document.hidden && age<6000)show(seat,kind);
      }
    },
    reset(){
      generation++;
      blockRound=null;
      clearTimeout(cooldown);
      toggle.disabled = false;
      toggle.remove();
      seen.clear();
      clear();
    }
  };
};
