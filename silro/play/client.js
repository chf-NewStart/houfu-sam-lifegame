// Only the invitation is shared. Each browser keeps a separate seat token.
(() => {
  'use strict';
  const $=s=>document.querySelector(s), lobby=$('#lobby'), table=$('.shell');
  const roomId=/^[a-f0-9]{32}$/;
  const read=k=>{try{return localStorage.getItem('silro-'+k)}catch{return null}};
  const save=(k,v)=>{try{if(v)localStorage.setItem('silro-'+k,v);else localStorage.removeItem('silro-'+k);return true}catch{return false}};
  const arcadePath='/silro/play/';
  const onArcade=location.pathname.startsWith(arcadePath);
  const base=location.origin+(onArcade?arcadePath:'/');
  const service='https://silro.chf702.chatgpt.site';
  const endpoint=(onArcade?service:'')+'/api/rooms';
  // A returning player keeps the original origin and its stored seat token.
  // Share only the public room ID on the arcade, never the local seat token.
  const inviteBase=location.origin===service?'https://lifegameproject.com'+arcadePath:base;
  // A private launch is a same-tab navigation. Remember only that fact on
  // this browser history entry. The practice address never enters an invite.
  const fromPractice=location.hash==='#practice'||history.state?.fromPractice===true;
  const query=new URLSearchParams(location.search);
  const action=query.get('action');
  const proposed=query.get('deck')==='crossroads'?SilRo.CROSSROADS:SilRo.RULES;
  const shortcut=action==='create'||action==='join';
  function replaceAddress(url){history.replaceState({fromPractice},'',url)}
  if(location.hash==='#practice')replaceAddress(base+location.search);
  const roomFromHash=location.hash.slice(1);
  let room=roomId.test(roomFromHash)?roomFromHash:'',token=room&&read(room);
  let rev,stage='loading',name=read('nickname')||'',notice='',error='',timer,delay=1400,epoch=0,failures=0;
  let draw,unlock,showHistory,archiveLast,code='';
  const api=window.SilRoRoom={
    menuUrl:onArcade?'/silro/':'https://lifegameproject.com/silro/',
    rules:proposed,
    names:[],bots:[],levels:[],chairs:[],away:[],ready:[],seat:-1,host:0,busy:false,send,
    mount(update,onGesture,history,archive){
      draw=update;unlock=onGesture;showHistory=history;archiveLast=archive;
      if(roomFromHash && !room){stage='closed';error='This invitation is incomplete.'}
      else stage=token?'loading':room||action==='join'?'join':'create';
      render();
      if(token) poll();
    }
  };
  // Reactions don't take the turn lock or consume the board revision on ACK.
  // The next poll can still pick up a concurrent move.
  const reactions=api.reactions=window.SilRoReactions(api,kind=>request('react',{reaction:kind}));
  function invite(){return inviteBase+'#'+room}
  // Leave the page that opened the lobby immediately behind it in Safari.
  // A seat is kept until the user explicitly leaves or closes the room.
  function switchTable(id=''){
    replaceAddress(base+(id?'#'+id:''));
    location.reload();
  }
  function goBack(){
    if(room||!['create','join'].includes(stage)){switchTable();return}
    if(fromPractice && history.length>1){history.back();return}
    if(shortcut){location.assign(api.menuUrl);return}
    // Standalone invite tabs may have no browser history to go back to.
    stage='home';error='';notice='';render();
  }
  function render(){
    if(stage==='board') return;
    window.SilRoLobby.render({stage,name,error,notice,code,rules:api.rules,byCode:stage==='join'&&!room,
      tabs:!shortcut&&!room,busy:api.busy,seat:api.seat,host:api.host,names:api.names,
      bots:api.bots,levels:api.levels,chairs:api.chairs,portraits:api.portraits,url:invite()},send);
    if(stage==='create'||stage==='home'||stage==='closed'||(stage==='join'&&!room)){
      const recent=read('lastRoom');
      const extra=(label,action)=>{
        const b=document.createElement('button');
        b.type='button';b.className='roomText';b.textContent=label;b.onclick=action;b.disabled=api.busy;
        lobby.querySelector('.roomBody').append(b);
      };
      if(roomId.test(recent)&&read(recent))extra('Return to my table',()=>switchTable(recent));
      // Restore also needs to be reachable on a new device.
      extra('Game history',()=>showHistory(true));
    }
    const menu=document.createElement('a');
    menu.href=api.menuUrl;
    menu.className='practiceLink';
    menu.rel='noreferrer';
    menu.textContent='Menu';
    menu.setAttribute('aria-label','Back to menu');
    (lobby.querySelector('.roomExits')||lobby.querySelector('.roomBody')).append(menu);
  }
  function status(text){
    const el=$('#syncStatus');
    el.hidden=!text;el.textContent=text;
  }
  function schedule(){
    clearTimeout(timer);
    if(!token||api.busy||document.hidden||stage==='closed'||stage==='error')return;
    timer=setTimeout(poll,failures?Math.min(10000,1200*2**failures):delay);
  }
  async function request(op,extra){
    const controller=new AbortController();
    const expiry=setTimeout(()=>controller.abort(),12000);
    try{
      const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
        credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal,
        body:JSON.stringify({op,room:room||undefined,token:token||undefined,rev,...extra})});
      const data=await res.json();
      if(!res.ok)throw Object.assign(new Error(data.error||'Please try again.'),{status:res.status});
      return data;
    }finally{clearTimeout(expiry)}
  }
  function closeRoom(message){
    reactions.reset();
    clearTimeout(timer);token=null;
    save(room,null);if(read('lastRoom')===room)save('lastRoom',null);
    $('#sheet').close();table.hidden=true;window.SilRoTurns.clear();
    stage='closed';error='';notice=message;status('');render();
  }
  function update(data){
    failures=0;status('');
    if(data.unchanged){
      if(data.rev!=null)rev=data.rev;
      reactions.receive(data.reactions);
      if(error){error='';render()}
      return;
    }
    if(data.token){
      room=data.room;token=data.token;
      replaceAddress(base+'#'+room);
      if(!save(room,token))notice='Storage unavailable. Keep this tab open to keep your seat.';
      save('nickname',name);
    }
    if(data.lastFinished)archiveLast({...data.lastFinished,mySeat:data.seat});
    rev=data.rev;api.seat=data.seat;api.names=data.names;api.bots=data.bots||[];
    api.rules=data.state?.rules??data.rules??SilRo.RULES;
    api.status=data.status;api.host=data.host??0;api.away=data.away||[];api.ready=data.ready||[];
    // Earlier rooms listed all bots after the human players.
    api.levels=data.levels??api.names.map((_,i)=>api.bots[i-api.names.length+api.bots.length]??null);
    api.chairs=data.chairs??api.names.map((_,i)=>i);
    api.portraits=window.SilRoLobby.seatPortraits(api.names.length,api.bots,data.portraits,api.levels);
    if(data.status==='closed'){closeRoom(data.seat===-1?'You left the table.':'The host closed this room.');return}
    save('lastRoom',room);
    error='';
    if(data.status==='lobby'){
      code=data.code||'';
      delay=1250;stage='waiting';render();
    }else{
      delay=data.status==='finished'?1000:1200;
      const initial=stage==='loading';
      if(data.status!=='playing')reactions.reset();
      data.opening=stage==='waiting';
      stage='board';lobby.hidden=true;lobby.replaceChildren();table.hidden=false;
      draw(data);
      if(data.status==='playing')reactions.receive(data.reactions,initial);
    }
  }
  function failure(e,op){
    const lost=!e.status || e.status>=500;
    if(token && (e.status===401||e.status===404)){closeRoom(e.message);return}
    if(lost)failures++;
    const message=lost&&e.message!=='No room codes available. Try again later.'?
      (token?'Connection interrupted. Reconnecting…':'Couldn’t connect. Please try again.'):e.message;
    if(stage==='board'){
      status(message);
      // Recheck the authoritative position after a lost acknowledgement.
      if(op!=='poll')rev=undefined;
    }else{
      if(stage==='join' && room && (e.status===404 || e.status===409 && /full|started|closed/.test(e.message)))stage='closed';
      if(stage==='loading' && failures>=2)stage='error';
      error=message;render();
    }
  }
  async function poll(){
    if(!token||api.busy||document.hidden)return;
    clearTimeout(timer);
    const turn=++epoch;
    try{
      const data=await request('poll');
      if(turn===epoch)update(data);
    }catch(e){if(turn===epoch)failure(e,'poll')}
    finally{if(turn===epoch)schedule()}
  }
  async function share(native){
    const url=invite();
    if(native && navigator.share){
      try{await navigator.share({title:'SilRo',text:window.SilRoText.tr('Join my SilRo table'),url});return}
      catch(e){if(e.name==='AbortError')return}
    }
    try{await navigator.clipboard.writeText(url);notice='Invite link copied.'}
    catch{notice=url}
    render();
  }
  async function send(op,value,detail){
    if(api.busy)return;
    if(op==='deck'){
      if(value===api.rules)return;
      if(stage==='create'){api.rules=value;render();return}
    }
    if(op==='back'){goBack();return}
    if(op==='setup'||op==='code-entry'){
      name=$('#guestName')?.value??name;
      stage=op==='setup'?'create':'join';error='';notice='';render();return;
    }
    if(op==='home'){switchTable();return}
    unlock();
    if(op==='retry'){stage='loading';error='';failures=0;render();poll();return}
    if(op==='share'||op==='copy'){share(op==='share');return}
    if(op==='copy-code'){
      try{await navigator.clipboard.writeText(code);notice='Room code copied.'}
      catch{notice=code}
      render();return;
    }
    const tr=window.SilRoText.tr;
    if(op==='host' && !confirm(tr('Make this player the host?')+'\n'+api.names[value]))return;
    if(op==='leave' && (api.seat!==api.host || !confirm(tr('Close this room for everyone?'))))return;
    if(op==='depart' && !confirm(tr(api.status==='playing'?
      'Leave this game? A Standard bot will take your seat.':'Leave this room?')))return;
    if(op==='create'||op==='join')name=value;
    epoch++;clearTimeout(timer);api.busy=true;notice='';error='';
    if(stage==='board'){
      table.inert=true;status(op==='move'?'Sending move…':'Updating room…');
    }else render();
    try{
      const extra=op==='move'?{action:value}:op==='again'?{ready:value!==false}:
        op==='host'?{target:value}:op==='sit'?{chair:value}:
        op==='bots'?{bots:value,...detail}:op==='portrait'?{portrait:value}:
        op==='deck'?{rules:value}:op==='create'?{name,portrait:SilRoAvatar.preference,rules:api.rules}:
        op==='join'?{name,portrait:SilRoAvatar.preference,code:detail}:undefined;
      const data=await request(op,extra);
      if(op==='portrait')SilRoAvatar.remember(value);
      api.busy=false;update(data);
    }catch(e){
      api.busy=false;failure(e,op);
    }finally{
      table.inert=false;
      if(token && rev===undefined)poll();
      else schedule();
    }
  }
  addEventListener('hashchange',()=>location.reload());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else poll()});
  addEventListener('online',poll);
  addEventListener('pageshow',e=>{if(e.persisted)poll()});
})();
