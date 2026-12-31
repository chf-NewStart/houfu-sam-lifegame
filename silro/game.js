(() => {
  'use strict';
  const A = window.SilRo, bot = window.SilRoBot;
  const online = window.SilRoRoom;
  const {icon, gem, compass} = Art;
  const $ = s => document.querySelector(s);
  const sheet = $('#sheet'), store = 'silro-table-v1';
  let savedTable=null;
  const legacyKey=key=>key.replace(/^silro-/, 'aurelia-');
  // Migrate each local record once. A newer SilRo save always takes precedence.
  function readSave(key) {
    const saved = localStorage.getItem(key);
    if (saved !== null) return saved;
    const legacy = localStorage.getItem(legacyKey(key));
    if (legacy !== null) {
      try { localStorage.setItem(key, legacy); } catch {} // Still readable when storage is full.
    }
    return legacy;
  }
  const lang = window.SilRoText;
  lang.add({
    'Quick game':['快速对局','بازی سریع','لعبة سريعة','เกมด่วน','Partida rápida','Hızlı oyun'],
    '1 bot':['1 个电脑','1 ربات','روبوت واحد','1 บอต','1 bot','1 bot'],
    '2 bots':['2 个电脑','2 ربات','روبوتان','2 บอต','2 bots','2 bot'],
    '3 bots':['3 个电脑','3 ربات','3 روبوتات','3 บอต','3 bots','3 bot']
  });
  lang.start();
  const colors = ['Porcelain', 'Glass', 'Tea', 'Spices', 'Gem', 'Silk'];
  const levels = {easy:'Easy', standard:'Standard', expert:'Expert', coach:'Jiedushi', shah:'Shah', local:'Pass & play'};
  const envoys = [null, '張騫', '班超', '甘英'];
  const envoyNames = [null, 'Zhang Qian', 'Ban Chao', 'Gan Ying'];
  const shahs = [null, ...Object.values(Art.persianNames)];
  const shahNames = [null, ...Object.keys(Art.persianNames)];
  const captains = {easy:'Lin', standard:'Karim', expert:'Soraya', coach:envoys[1], shah:shahs[1], local:'Player 2'};
  const ports = Art.names;
  const roman = ['','I','II','III'];
  // A card's position belongs to a particular deal. Resolve references before
  // a refill so a comment never points to the card drawn in its place.
  function boardLabels(s){
    const labels=[];
    s.rows.forEach((row,t)=>row.forEach((c,i)=>{
      if(c) labels[c.art]='ABCD'[i]+'‑'+roman[t+1]+' '+colors[c.bonus];
    }));
    s.players.forEach(p=>p.reserved.forEach((c,i)=>{
      if(!c.blind || p===s.players[s.turn]) labels[c.art]='reserved '+colors[c.bonus]+' #'+(i+1);
    }));
    return labels;
  }
  const zero = () => [0,0,0,0,0,0];
  const sum = list => list.reduce((a,b)=>a+b,0);
  const count = (n,thing) => n+' '+thing+(n === 1 ? '' : 's');
  const list = amounts => amounts.map((v,i)=>v ? v+' '+colors[i] : '').filter(Boolean).join(', ');
  // Only a mixed table needs extra save data. The first Jiedushi seat is always Zhang Qian. Keep 'coach' as the saved level ID.
  const difficulties=Object.keys(levels).filter(k=>k!=='local');
  const validLineup=(list,n)=>Array.isArray(list) && list.length===n-1 && list.every(v=>difficulties.includes(v));
  const levelAt=seat=>botLevels?.[seat-1]??mode;
  function rivalIndex(level,i,lineup,roster){
    if(i<1 || (lineup?.[i-1]??level)!==roster)return 0;
    return lineup?lineup.slice(0,i).filter(l=>l===roster).length:i;
  }
  const envoyIndex=(level,i,lineup)=>rivalIndex(level,i,lineup,'coach');
  const seats = (level,n=2,lineup=null) => Array.from({length:n},(_,i)=>i===0 && level!=='local'?'You':
    envoys[envoyIndex(level,i,lineup)] || shahs[rivalIndex(level,i,lineup,'shah')] ||
    (i===1 && n===2?captains[level]:'Player '+(i+1)));
  const randomSeat = players => Math.floor(Math.random()*players);
  const practiceSeats = 4;
  const names = seat => online ? (roomLevel(seat)==='shah' && Art.persianNames[online.names[seat]] || online.names[seat])
    : seats(mode,state.players.length,botLevels)[seat];
  const gameNames = game => game.names || seats(game.mode,game.count,game.botLevels);
  const seatOrder = () => state.players.map((_,i)=>(view()+i)%state.players.length);
  const local = () => mode === 'local';
  const view = () => online ? online.seat : local() ? state.turn : 0;
  const me = () => state.players[view()];
  const active = () => !dealing && !state.over && (online ? state.turn===view() && !online.busy : local() || state.turn === 0);
  const canUndo = () => !local() && (active() || state.over) && history.some(h => h.before.turn === 0);
  const buzz = type => window.webkit?.messageHandlers?.haptic?.postMessage(type);
  const portrait = i => `<span class="portrait">${Art.face(i)}</span>`;
  const roomLevel = seat => online?.away?.includes(seat) ? 'standard' : online?.levels?.length ?
    online.levels[seat] : online?.bots?.[seat - (online.names.length - online.bots.length)];
  const hasBots = () => online ? !!(online.bots?.length || online.away?.length) : !local();
  const playerEnvoy = seat => online ? (roomLevel(seat)==='coach'?Math.max(1,envoys.indexOf(names(seat))):0) : envoyIndex(mode,seat,botLevels);
  const playerShah = seat => online ? (roomLevel(seat)==='shah'?shahs.indexOf(names(seat)):0) : rivalIndex(mode,seat,botLevels,'shah');
  function tableFaces(){
    if(online)return online.portraits;
    const count=state.players.length;
    if(local())return [15,17,16,18].slice(0,count);
    return SilRoAvatar.seats(count,botLevels||Array(count-1).fill(mode),[SilRoAvatar.preference]);
  }
  function face(seat){
    const id=tableFaces()[seat];
    return seat===view()&&(online||!local()) ?
      `<span class="portrait editableFace" title="Choose a portrait">${Art.face(id)}</span>` : portrait(id);
  }
  function refreshFaces(){
    const ids=tableFaces();
    for(const node of document.querySelectorAll('.who .portrait,.avatarLink .portrait')){
      const seat=node.closest('.who')?.dataset.do.split(' ')[1]??view();
      node.innerHTML=Art.face(ids[seat]);
    }
    reactions?.refresh();
  }
  function changePortrait(){
    const ids=tableFaces();
    SilRoAvatar.choose(ids[view()],ids.filter((_,i)=>i!==view()),id=>{
      if(online)online.send('portrait',id);
      else{SilRoAvatar.remember(id);refreshFaces();}
    });
  }
  const find = (s,id) => [...s.rows.flat(), ...s.players.flatMap(p => p.reserved)].find(c=>c?.id===id);
  const join = (array,fn) => array.map(fn).join('');
  const button = (action,txt,cls='',disabled=false,label='') =>
    `<button type="button" data-do="${action}" class="${cls}" ${disabled?'disabled':''} ${label?'aria-label="'+label+'"':''}>${txt}</button>`;
  function menuReturn(cls, label='Menu'){
    return online
      ? `<a class="${cls}" href="${online.menuUrl}" rel="noreferrer" aria-label="Back to menu">${label}</a>`
      : button('new',label,cls,false,'Back to menu');
  }
  const line = (a,b) => `<div class="line"><span>${a}</span><strong>${b}</strong></div>`;
  const price = (cost,one=false) => `<span class="cost n${cost.filter(Boolean).length}" aria-label="${list(cost)}">${join(cost,(v,i)=>v?`<span class="color${i}">${gem(i)}${one && v===1?'':v}</span>`:'')}</span>`;
  // Only patron requirements receive a comparison. Collections and gaps use
  // the same card symbols but already show actual or missing counts.
  const discountLabel = (amounts,bonus) => amounts.map((v,i)=>v ?
    count(v,colors[i]+' card')+(bonus?.[i]>=v?' (met)':'') : '').filter(Boolean).join(', ');
  const patronMet = (c,bonus) => c.cost.every((n,i)=>bonus[i]>=n);
  function discountCards(amounts,bonus){
    const cards=join(amounts,(v,i)=>{
      if(!v)return '';
      const met=bonus?.[i]>=v;
      return `<span class="discountCard color${i}${met?' met':''}">${v}${gem(i)}${met?icon('check'):''}</span>`;
    });
    return `<span class="requirements" role="img" aria-label="${discountLabel(amounts,bonus)}">${cards}</span>`;
  }
  const award = n => `<span class="award">${icon('trophy')}${n}</span>`;
  const goals = () => state.players.some(p => p.score>=state.target);
  // Practice cues only. Derive them from the position so undo and replay agree.
  function phase(s){
    const high=Math.max(...s.players.map(p=>p.score));
    if(high>=s.target) return 3;
    if(high>=10) return 2;
    return s.players.every(p=>p.bought.length>=3) ? 1 : 0;
  }
  const phaseNames=['Opening','Midgame','Endgame','Final round'];
  // Keep answers separate from game moves. Reconstruct the original target
  // from the position where it was chosen, even after a reload or an undo.
  let priorities=[];
  const prioritiesList=['points','discount','patron','skip'];
  function practiceFocus(){
    if(!coaching || online || local() || !active() || phase(state)>=2) return null;
    const last=priorities.at(-1);
    if(!last) return state.round===1?{ask:'Priority?',question:'What comes first?'}:null;
    if(last.kind==='skip') return null;
    const start=history[last.ply]?.before || state;
    const initial=bot.priority(start,last.kind,boardLabels(start));
    if(start===state || !initial?.focus) return initial;
    const next=bot.priority(state,last.kind,boardLabels(state),initial.focus);
    return next?.ask ? {ask:'What now?',question:'The table changed. What now?'} : next;
  }
  function currentLesson(s=state,focus=s===state?practiceFocus():null){
    if(online || s.over || s.turn!==0 || (s===state && local())) return null;
    const entries=s===state?history:reviewing.entries;
    const prior=entries[s.ply-s.players.length]?.before;
    return bot.lesson(s,boardLabels(s),!prior || phase(prior)!==phase(s),focus);
  }
  function lessonText(s,lesson=currentLesson(s)){
    if(!lesson) return '';
    return `<div class="coachLesson" data-kind="${lesson.kind}"><small>Coach · ${phaseNames[phase(s)]}</small>
      <strong>${lesson.short}</strong><span>${lesson.why}</span></div>`;
  }
  function phaseFocus(s,cue=currentLesson(s)){
    const lesson=lessonText(s,cue);
    if(lesson) return lesson;
    const stage=phase(s);
    const score=s.players[online?view():s.turn].score;
    const focus=[
      'Which scoring card does this move bring closer?',
      'Can you beat a rival to your target, or is it worth reserving?',
      'You need '+count(s.target-score,'point')+' to reach '+s.target+'. What’s your backup if a rival blocks you?',
      'You need '+count(Math.max(...s.players.map(p=>p.score))-score,'point')+' to tie the current lead. Count patron points too.'
    ];
    return `<div class="phaseFocus"><b>${phaseNames[stage]}</b> · ${focus[stage]}</div>`;
  }
  function phaseGuide(){
    const stage=phase(state);
    const steps=[
      ['First purchases','Count the turns to collect goods and buy a card. If two cards take the same time, aim for more points.'],
      ['Everyone owns 3+ cards','Count the turns to two big buys. Reserve a target if a rival can get there first.'],
      ['Someone has 10+ points',`Find two ways to reach ${state.target} so a single block can’t stop you.`],
      [`Someone reaches ${state.target}`,'Count patron points and check who can still reply. Fewer purchases break a tie.']
    ];
    modal('Game phases',`<div class="subtitle">Round ${state.round} · Leading score ${Math.max(...state.players.map(p=>p.score))} · Goal ${state.target}</div>
      <ol class="phaseList">${join(steps,([when,tip],i)=>`
        <li class="phaseStep${i===stage?' current':''}"${i===stage?' aria-current="step"':''}>
          <strong>${phaseNames[i]}</strong>${i===stage?'<b>'+(state.over?'Finished':'Now')+'</b>':''}
          <small>${when}</small><p>${tip}</p>
        </li>`)}</ol>`,'phaseGuide');
  }
  const smallTitle = text => `<h3>${text}</h3>`;
  let saveWarning=false;
  let mode='standard', botLevels=null, state, history=[], take=zero(), timer, pending, give=zero(), suggestion, settings, cover=false;
  // A quick table is playable and resumable like any other deal, but it
  // shouldn't reset the lineup offered by the regular New game dialog.
  let quickDefaults=null;
  function practiceDefaults(){
    return {level:local()?'standard':mode,botLevels,
      players:!state || (!local() && state.rules<6) ? practiceSeats : state.players.length};
  }
  const practiceMenu=online?null:document.createElement('section');
  // This preference is only for new deals. A saved table or rematch keeps its own prices.
  const costsKey='silro-new-costs';
  let newCosts=false;
  if(practiceMenu){
    const deck=new URLSearchParams(location.search).get('deck');
    if(deck) newCosts=deck==='crossroads';
    else try { newCosts=localStorage.getItem(costsKey)==='on'; } catch {}
  }
  const costBadge=rules=>A.isCrossroads(rules)?'<em class="costBadge">New costs</em>':'';
  const friends=action=>`/silro/play/?action=${action}${newCosts&&action==='create'?'&deck=crossroads':''}${window.webkit?.messageHandlers?.haptic?'':'#practice'}`;
  function toggleCosts(control){
    newCosts=!newCosts;
    control.setAttribute('aria-checked',String(newCosts));
    control.querySelector('.switch').textContent=newCosts?'On':'Off';
    practiceMenu.querySelector('.friendLink[href*="action=create"]').href=friends('create');
    try { localStorage.setItem(costsKey,newCosts?'on':'off'); } catch {}
    const url=new URL(location.href);
    if(url.searchParams.has('deck')){
      url.searchParams.set('deck',newCosts?'crossroads':'classic');
      try { window.history.replaceState(window.history.state,'',url); } catch {}
    }
  }
  const reactions=online ? online.reactions : window.SilRoReactions?.({
    seat:0,
    get portraits(){return tableFaces();},
    get names(){return state.players.map((_,seat)=>names(seat));}
  });
  let dealing=false, queuedRoomMatch=null, playingRoomTurn=false;
  const coachKey='silro-coach';
  const talkKey='silro-bot-comments';
  let talkOn=true;
  try { talkOn=localStorage.getItem(talkKey)!=='off'; } catch {}
  // A personal display preference, independent of practice hints and room state.
  const highlightKey='silro-board-highlights';
  let highlightsOn=true;
  function applyHighlights(on){
    highlightsOn=on;
    document.documentElement.classList.toggle('hideHighlights',!on);
    const control=sheet.querySelector('[data-do="highlights"]');
    if(!control)return;
    control.setAttribute('aria-checked',String(on));
    control.querySelector('.switch').textContent=on?'On':'Off';
  }
  try { applyHighlights(localStorage.getItem(highlightKey)!=='off'); } catch {}
  window.addEventListener('storage',e=>{
    if(e.key===highlightKey)applyHighlights(e.newValue!=='off');
  });
  function highlightSwitch(){
    return `<button type="button" class="coachSwitch" data-do="highlights" role="switch" aria-checked="${highlightsOn}" aria-labelledby="highlightLabel" aria-describedby="highlightHelp">
      <span><b id="highlightLabel">Board highlights</b><small id="highlightHelp">Cards you can buy and patron requirements you’ve met</small></span>
      <span class="switch" aria-hidden="true">${highlightsOn?'On':'Off'}</span></button>`;
  }
  const soundKey='silro-sound';
  // Start with sound enabled. Always honor a player's explicit in-game mute.
  const nativeSound=window.webkit?.messageHandlers?.coinClick;
  const iosAudio=/iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
  let soundOn=true, audioStarted=false;
  try { soundOn=readSave(soundKey)!=='off'; } catch {}
  let priorAudioType;
  function mediaPlayback(enable){
    if(!iosAudio || nativeSound) return;
    try {
      const session=navigator.audioSession;
      if(!session) return;
      if(enable && priorAudioType===undefined){
        const prior=session.type;
        session.type='playback';
        priorAudioType=prior;
      }else if(!enable && priorAudioType!==undefined){
        if(session.type==='playback') session.type=priorAudioType;
        priorAudioType=undefined;
      }
    } catch {} // Some in-app browsers only allow the default audio session.
  }
  // A first touch can land on an inactive card during the deal, outside a
  // button or in the rooms lobby. Unlock silently before action handlers run.
  const clinks=document.querySelectorAll('audio[data-coin]');
  const openingTrack=iosAudio && !nativeSound && $('audio[data-opening]');
  if(openingTrack && soundOn) openingTrack.preload='auto';
  let openingPlayback;
  const effects=new Map(Array.from(document.querySelectorAll('audio[data-effect]'),el=>[el.dataset.effect,el]));
  const playing=new Set(), cues=new Set();
  let silkMode=null, silkDrop=null, sentPayment;
  const botBuffers=new Map(), pendingAudio=new Map(), coinSources=new Set();
  let nextClink=0, audioContext, botGain, pickTimer;
  // Safari may ignore preload="auto". Start the two opening downloads on the
  // menu, but wait for a gesture to create or resume the playback context.
  const openingData=new Map();
  const openingClip=clip=>clip===effects.get('shuffle') || clip===effects.get('deal');
  const clipBytes=clip=>fetch(clip.src).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
  if(soundOn && !nativeSound && (window.AudioContext || window.webkitAudioContext)){
    for(const clip of effects.values()){
      if(openingClip(clip) && /^https?:/.test(clip.src)) openingData.set(clip,clipBytes(clip));
    }
  }
  function prepareBotAudio(){
    if(soundOn && !document.hidden){
      audioStarted=true;
      mediaPlayback(true);
    }
    const Context=window.AudioContext || window.webkitAudioContext;
    if(!soundOn || document.hidden || window.webkit?.messageHandlers?.coinClick || !Context) return;
    try {
      if(!audioContext || audioContext.state==='closed'){
        const context=audioContext=new Context();
        botGain=audioContext.createGain();
        botGain.gain.value=.40;
        botGain.connect(audioContext.destination);
        context.onstatechange=()=>{
          if(context===audioContext && context.state==='running') pendingAudio.forEach(retryAudio);
        };
        for(const clip of [...clinks,...effects.values()]){
          if(!clip || clip.src.startsWith('file:') || botBuffers.has(clip)) continue;
          const early=openingData.get(clip);
          openingData.delete(clip);
          const bytes=early?early.then(data=>data || clipBytes(clip)):clipBytes(clip);
          bytes.then(data=>context.decodeAudioData(data))
            .then(buffer=>{botBuffers.set(clip,buffer);retryAudio(pendingAudio.get(clip),clip);})
            .catch(()=>{}); // Keep the regular audio element as a fallback.
        }
      }
      if(audioContext.state!=='running') audioContext.resume().catch(()=>{});
    } catch {} // Audio may be unavailable in a restricted browser.
  }
  function unlockAudio(e){
    if(!e.target.closest?.('[data-do="sound"]')) prepareBotAudio();
  }
  for(const event of ['pointerdown','touchend','click','keydown']){
    document.addEventListener(event,unlockAudio,{capture:true,passive:true});
  }
  function restoreAudio(){
    if(document.hidden) pauseSound();
    else if(audioStarted && soundOn) prepareBotAudio();
  }
  function pauseSound(){
    silenceAudio();
    mediaPlayback(false);
    if(soundOn) nativeSound?.postMessage('mute');
  }
  document.addEventListener('visibilitychange',restoreAudio);
  window.addEventListener('pageshow',restoreAudio);
  window.addEventListener('pagehide',pauseSound);

  function bufferedAudio(clip,volume,buffer=botBuffers.get(clip)){
    if(audioContext?.state!=='running' || !buffer) return false;
    const source=audioContext.createBufferSource();
    source.buffer=buffer;
    const sources=volume===1?playing:coinSources;
    if(volume===.72){
      const gain=audioContext.createGain();
      gain.gain.value=volume;
      gain.connect(audioContext.destination);
      source.connect(gain);
    }else source.connect(volume===1?audioContext.destination:botGain);
    source.onended=()=>sources.delete(source);
    sources.add(source);
    source.start();
    return true;
  }
  // An immediate Quick Game tap can beat both downloads. If Safari also
  // blocks media playback, use a short paper rustle for this cue only.
  function paperRustle(shuffle){
    const rate=audioContext.sampleRate, strokes=shuffle?3:1;
    const buffer=audioContext.createBuffer(1,Math.ceil(rate*.1*strokes),rate);
    const samples=buffer.getChannelData(0);
    let seed=17, smooth=0;
    for(let i=0;i<samples.length;i++){
      const t=(i/rate*10)%1;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      smooth=.55*smooth+.45*(seed/2147483648-1);
      samples[i]=smooth*Math.min(1,t*12)*(1-t)**2*(shuffle ? .16 : .22);
    }
    return buffer;
  }
  function retryAudio(request,clip){
    // Only a rejected or stalled request can switch to Web Audio. The
    // context can start after the fallback timer on the very first touch.
    if(!request || pendingAudio.get(clip)!==request || !(request.denied || request.stalled)) return;
    if(!soundOn || document.hidden || performance.now()-request.time>250){
      pendingAudio.delete(clip);
      return;
    }
    if(audioContext?.state!=='running') return;
    if(!request.denied && !clip.paused && clip.currentTime>0) return;
    const buffer=botBuffers.get(clip) || (request.stalled && paperRustle(clip===effects.get('shuffle')));
    if(!buffer) return;
    pendingAudio.delete(clip);
    if(!request.denied) clip.pause();
    bufferedAudio(clip,request.volume,buffer);
  }
  function playClip(clip,volume=1){
    pendingAudio.delete(clip);
    // Preserve direct media playback on a human coin pick. Web Audio also
    // covers browsers that reject that element while its clip is decoding.
    const direct=volume===.72 || (iosAudio && clip===effects.get('shuffle'));
    if(!direct && bufferedAudio(clip,volume)) return;
    const request={volume,time:performance.now()};
    pendingAudio.set(clip,request);
    clip.volume=volume;
    clip.currentTime=0;
    clip.play().then(()=>{
      if(pendingAudio.get(clip)===request) pendingAudio.delete(clip);
    },()=>{request.denied=true;retryAudio(request,clip);});
    if(openingClip(clip) && audioContext){
      // Give the actual recording a moment to start before using the backup.
      const id=setTimeout(()=>{
        cues.delete(id);
        request.stalled=true;
        retryAudio(request,clip);
      },75);
      cues.add(id);
    }
  }
  function effect(name,wait=0){
    if(!soundOn || document.hidden) return;
    if(wait>0){
      const id=setTimeout(()=>{cues.delete(id);effect(name);},wait);
      cues.add(id);
      return;
    }
    const clip=effects.get(name);
    if(!clip) return;
    const native=window.webkit?.messageHandlers?.coinClick;
    if(native){native.postMessage(name);return;}
    playClip(clip);
  }
  function stopOpening(){
    if(!openingPlayback)return;
    clearTimeout(openingPlayback.timer);
    openingPlayback=null;
    openingTrack.pause();
  }
  // A Home Screen launch can leave Web Audio silent even while it reports
  // "running". Start a single recording on the tap, like a human coin pick.
  // Keep deal.js's individual cues available if the recording cannot start.
  function openingSound(name){
    if(!soundOn || document.hidden || openingPlayback)return;
    if(name!=='shuffle' || !openingTrack || matchMedia('(prefers-reduced-motion: reduce)').matches){
      effect(name);
      return;
    }
    const request=openingPlayback={};
    const fallback=()=>{
      if(openingPlayback!==request)return;
      stopOpening();
      effect('shuffle');
    };
    try{
      openingTrack.currentTime=0;
      openingTrack.play().catch(fallback);
      // A fulfilled promise alone doesn't mean the media clock advanced.
      request.timer=setTimeout(()=>{
        if(openingTrack.currentTime===0 || openingTrack.paused)fallback();
      },200);
    }catch{fallback();}
  }
  // A confirmed purchase can come from a reserve or an empty tier, with no
  // replacement to make a sound. For instant refills the landing is the cue.
  function purchaseSound(action,dealt,reveal){
    if(action.type==='buy' && (!dealt || reveal || !matchMedia('(prefers-reduced-motion: reduce)').matches))
      effect('card-slide');
  }
  function quietEffects(){
    stopOpening();
    cues.forEach(clearTimeout);cues.clear();
    for(const src of playing) src.stop();
    playing.clear();
    for(const clip of effects.values()){pendingAudio.delete(clip);clip.pause();}
  }
  function silenceAudio(){
    clearTimeout(pickTimer);
    pendingAudio.clear();
    quietEffects();
    for(const source of coinSources) source.stop();
    coinSources.clear();
    clinks.forEach(clip=>clip.pause());
  }
  function tokenSound(opponent=false){
    if(!soundOn || document.hidden) return;
    const native=window.webkit?.messageHandlers?.coinClick;
    if(native){native.postMessage(opponent?'bot-coin':'coin');return;}
    const clip=clinks[nextClink];
    if(!clip) return;
    nextClink=(nextClink+1)%clinks.length;
    playClip(clip,opponent ? .40 : .72);
  }
  // A take that immediately returns only unneeded colors is indistinguishable
  // from just taking the rest. Keep the full action for the engine and exports.
  function displayedMove(action){
    const {take,give}=action;
    if(!take || !give || take.includes(2) || give.some((n,i)=>n>take[i])) return action;
    const kept=take.map((n,i)=>n-give[i]);
    return kept.some(Boolean) ? {...action,take:kept,give:undefined} : action;
  }
  function opponentSounds(action,silkChanged){
    const turn=state;
    let remaining=(action.type==='take' ? sum(displayedMove(action).take) : 0)+(silkChanged?1:0);
    function next(){
      if(!soundOn || document.hidden || state!==turn || !remaining) return;
      tokenSound(true);
      remaining--;
      if(remaining) pickTimer=setTimeout(next,90);
    }
    next();
  }
  const soundLabel=()=>soundOn?'Mute token sounds':'Enable token sounds';
  let coaching=false, caution;
  try { coaching=readSave(coachKey)==='on'; } catch {}

  function setCoach(enabled){
    coaching=enabled;
    try { localStorage.setItem(coachKey, enabled?'on':'off'); } catch {}
  }
  function coachSwitch(on, action, opponent=mode){
    const label=(on?'Turn off ':'Turn on ')+(['coach','shah'].includes(opponent)?'practice hints':'coach');
    return button(action,`<span><b>Practice hints</b><small>Show practice questions and a Hint shortcut.</small></span>
      <span class="switch">${on?'On':'Off'}</span>`,'coachSwitch'+(on?' on':''),false,label);
  }

  function save(){
    try {
      const game=record();
      if(quickDefaults) game.quickDefaults=quickDefaults;
      if(priorities.length && !local()) game.priorities=priorities;
      const raw=JSON.stringify(game);
      localStorage.setItem(store,raw);
      savedTable=raw;
    } catch { saveWarning=true; }
  }
  function loadMoves(game, actions, rules=(game.rules??1)===1 ? 3 : game.rules){
    state=A.create(game.seed, game.first, rules, game.count);
    mode=game.mode;
    botLevels=!local() && validLineup(game.botLevels,state.players.length)?game.botLevels.slice():null;
    history=[];
    for(const action of actions){
      if(state.over) break;
      advance(action);
    }
    priorities=Array.isArray(game.priorities)?game.priorities.filter(p=>prioritiesList.includes(p?.kind) &&
      Number.isInteger(p.ply) && p.ply>=0 && p.ply<=state.ply && (history[p.ply]?.before||state).turn===0):[];
  }
  function restore(){
    try{
      savedTable=readSave(store);
      const game = JSON.parse(savedTable);
      if (!game || !Object.hasOwn(levels,game.mode)) return false;
      if((game.rules??1)===1 && game.actions.length){
        // Recover any completed match under its original patron rules.
        loadMoves(game,game.actions,1);
        archive();
        if(state.over)return true;
      }
      // The original patron migration used v3 prices. Never reprice a
      // replay, a game in progress or an opening restored after an undo.
      loadMoves(game,game.actions);
      const prior=game.quickDefaults;
      if(prior && difficulties.includes(prior.level) && [2,3,4].includes(prior.players) &&
         (prior.botLevels==null || validLineup(prior.botLevels,prior.players))) quickDefaults=prior;
      if(game.rules!==state.rules) save();
      return true;
    }catch{ return false; }
  }
  function advance(action){
    const before=state;
    state=A.apply(before,action);
    const p=state.players[before.turn];
    const charter=p.charters.length>before.players[before.turn].charters.length ? p.charters.at(-1) : null;
    const comment=local()?null:bot.react(before,action,state,boardLabels(before));
    // Keep the actual card taken, including purchases out of a reserve.
    // A blind draw stays face down until that player buys it.
    const card=action.type==='buy'?p.bought.at(-1):action.type==='reserve'?p.reserved.at(-1):null;
    history.push({before,seat:before.turn,action,card,charter,comment,gold:state.bank[5]!==before.bank[5]});
  }
  function moveText(entry,short=false,actor=names(entry.seat??entry.before.turn)){
    const {before,charter}=entry, a=displayedMove(entry.action);
    const card=before ? find(before,a.id) : entry.card;
    const label=card && (before?boardLabels(before)[card.art]:'Lv '+card.tier+' '+colors[card.bonus]);
    const title=card && (short?label:ports[card.art]+' · '+label);
    let t='';
    switch(a.type){
      case 'buy': t='bought '+title+' '+gem(card.bonus)+(card.points?' +'+card.points:'');break;
      case 'take': t='took '+price(a.take,true);break;
      case 'reserve': t='reserved '+title+' '+gem(card.bonus);break;
      case 'blind': t='reserved tier '+roman[a.tier]+' blind';break;
      default:t='passed';
    }
    if(!short && ['reserve','blind'].includes(a.type) && (before?before.bank[5]:entry.gold)) t+=' +'+gem(5);
    if(!short && a.give?.some(Boolean)) t+=', returned '+price(a.give,true);
    if(charter) t+=' · '+charter.name+' +'+charter.points;
    return `<strong>${actor}</strong> ${t}`;
  }
  function announce(){
    const div=document.createElement('div');
    div.innerHTML=history.length ? moveText(history.at(-1)) : '';
    lang.paint(div);
    div.querySelectorAll('.gem').forEach(g=>g.replaceWith(' '+lang.tr(colors[Number(g.classList[1][1])])+' '));
    const remark=$('#log .remark');
    $('#announce').textContent=div.textContent+' · '+lang.tr(turnLabel())+(remark?' · '+lang.tr(remark.getAttribute('aria-label') || remark.textContent):'');
  }
  function close(){pauseWatch();sheet.close();sheet.innerHTML='';}
  function modal(title,body,cls='',dismiss=true){
    pauseWatch();
    sheet.className=cls;
    sheet.innerHTML=`${dismiss?button('close',icon('close'),'close','','Close'):''}<h2 id="dialogTitle">${title}</h2>${body}`;
    if(!sheet.open) sheet.showModal();
    sheet.scrollTop=0;
  }
  function turnLabel(){
    if(dealing) return 'Dealing…';
    if(state.over) return 'Game over';
    if(online){
      if(state.turn!==view()) return names(state.turn)+'’s turn';
      if(online.busy) return 'Sending move…';
      return goals()?'Your last turn':'Your turn';
    }
    if(!active()) return names(state.turn)+' is thinking…';
    return (local()?names(view())+'’s':'Your')+(goals()?' last turn':' turn');
  }
  function start(level='standard',players=practiceSeats,first=randomSeat(players),lineup=null,rules=newCosts?A.CROSSROADS:A.RULES){
    clearTimeout(timer);
    reactions?.reset();
    archive();
    close(); history=[]; priorities=[]; take=zero(); cover=false;
    if(level==='local'||!validLineup(lineup,players))lineup=null;
    botLevels=lineup?.some(v=>v!==lineup[0])?lineup.slice():null;
    mode=botLevels?'standard':(lineup?.[0]??level);
    state=A.create(undefined,first,rules,players);
    save(); refresh(null,true);
  }
  function refresh(dealt,opening=false,payment=null){
    if(practiceMenu && !practiceMenu.hidden){
      practiceMenu.hidden=true;
      practiceMenu.replaceChildren();
      $('.shell').hidden=false;
    }
    const dealTime=render(cover ? null : dealt,cover ? null : payment,opening);
    if(opening){
      $('#announce').textContent=lang.tr(turnLabel());
      SilRoDeal.deal(openingSound,()=>{
        stopOpening();
        dealing=false;
        if(queuedRoomMatch){
          const match=queuedRoomMatch;
          queuedRoomMatch=null;
          showOnlineGame(match);
          return;
        }
        renderTurn();
        beginTurn(0);
      });
      return;
    }
    beginTurn(dealTime);
    return dealTime;
  }
  function beginTurn(dealTime){
    announce();
    if(state.over) {
      if(!dealTime) result();
      else {
        const last=state;
        timer=setTimeout(()=>{if(state===last && !sheet.open) result();},dealTime+40);
      }
      return;
    }
    if(online) return;
    if(cover){
      modal('Pass to '+names(view()),`<p>Round ${state.round} · ${names(view())} goes next. Keep your blind reservations private.</p>${button('ready','Show my hand','mainBtn wide')}`,'handoff',false);
    }else if(!active()){
      clearTimeout(timer);
      timer=setTimeout(function reply(){
        if(sheet.open){timer=setTimeout(reply,300);return;}
        const a=bot.choose(state,levelAt(state.turn));
        play(a);
      },Math.max(450,dealTime+70));
    }
  }
  let patronTurn;
  function purchaseFlight(action){
    if(!active() || !['buy','reserve'].includes(action.type)) return null;
    const c=find(state,action.id);
    if(action.type==='reserve') return state.bank[5] ?
      SilRoPay.captureReserve(c,silkDrop,!!action.give?.[5]) : null;
    const n=A.payment(me(),c)?.[5];
    return n ? SilRoPay.capture(c,n) : null;
  }
  async function play(action){
    if(active() && state.rules>=6 && !action.patron){
      const options=A.eligiblePatrons(state,action);
      if(options.length>1){
        // Each option qualifies after this move, before the purchase is committed.
        patronTurn={state,action,options};
        modal('Choose one patron',`<p>Each gives you 3 points. The others stay on the table.</p>
          <div class="choices">${join(options,c=>button('claim '+c.id,
            '<span class="seal">'+Art.face(c.art)+'</span><b>'+c.name+'</b>'+discountCards(c.cost,c.cost)+icon('next')))}</div>`,'claimPatron');
        return;
      }
    }
    if(online){
      if(active()){
        sentPayment={ply:state.ply,id:action.id,flight:purchaseFlight(action)};
        close();
        online.send('move',action);
      }
      return;
    }
    const payment=purchaseFlight(action);
    close();
    const human=active();
    const autoTake=action.type==='take' && !take.some(Boolean);
    // Playing through a replanning question silently dismisses it.
    if(human && priorities.length && practiceFocus()?.ask) priorities.push({ply:state.ply,kind:'skip'});
    advance(action);
    const last=history.at(-1);
    if(human && ((action.type!=='buy' && last.gold) || autoTake)) tokenSound();
    cover=local() && !state.over;
    take=zero();
    buzz(state.over && (state.winner===0 || local())?'win':'play');
    save();
    if(state.over) archive();
    // Save immediately, but leave the old slots on screen while the play
    // travels to its owner. The next bot is scheduled only by refresh().
    const dealt=replacement(), reveal=!local() && needsReveal(last);
    purchaseSound(action,dealt,reveal);
    if(reveal){
      await presentPlay(last,payment,last.before);
      refresh(dealt);
    }else{
      if(!human) opponentSounds(action,last.gold);
      refresh(dealt,false,payment);
      if(human && action.type==='buy' && last.gold) effect('silk-pay',payment&&!cover?215:0);
    }
    if(!local()) reactToMove(last.before,action);
  }
  // Only live, completed moves can prompt a face. Restores and replays use
  // advance() directly, so they never replay expressions or change a save.
  function reactToMove(before,action){
    if(!reactions?.botsEnabled || !hasBots() || !window.SilRoBotReaction || document.hidden)return;
    const isBot=online ? seat=>!!roomLevel(seat) : seat=>seat!==0;
    const face=window.SilRoBotReaction(before,action,state,isBot);
    if(face)reactions.showBot(face.seat,face.kind,before.round);
  }
  // Coin picks update the table directly. A patron can still be earned
  // on a non-purchase turn when two patrons qualified on the prior turn.
  function needsReveal({seat,action,card,charter}){
    return !!charter || (seat!==view() && (!!card || action.type==='blind'));
  }
  async function presentPlay(last,payment,before){
    const table=$('.shell');
    table.inert=true;
    try{
      await showPlay(last,payment,before);
    }catch(error){
      // A failed browser animation must never strand a committed turn.
      SilRoTurns.clear();
      console.warn('SilRo skipped a turn animation',error);
    }finally{
      table.inert=!!online?.busy;
    }
  }
  async function showPlay(last,payment,before){
    const {seat,action,card:c,charter}=last;
    const kind=action.type;
    if(seat!==view()) opponentSounds(action,last.gold);
    else if(last.gold && kind==='buy')effect('silk-pay',payment?215:0);
    const owner=$('.who[data-do="stats '+seat+'"]').closest('.player');
    const key='[data-do="card '+action.id+'"]';
    const original=c && ($('#market '+key) || owner.querySelector('.held'+key));
    // The board refresh waits for the patron. Keep the slot's dimensions
    // but hide the old face after its lift, including when silk carries it.
    // The pickup keyframes make the original visible only during the lift.
    if(charter && original)original.style.visibility='hidden';
    if(payment){
      // Our silk animation already carries the card. Finish it before
      // awarding a patron so that the two arrivals never overlap.
      const ms=SilRoPay.fly(payment);
      await new Promise(resolve=>setTimeout(resolve,ms));
    }else if(c || kind==='blind'){
      const blind=kind==='blind';
      const source=blind?$('#market [data-do="deck '+action.tier+'"]'):
        (original?.offsetWidth ? original : owner.querySelector('.reservedBtn'));
      const tile=blind?'<div class="cardBack">'+backArt(action.tier)+'</div>':card(c,false);
      if(kind!=='buy') effect('card-slide');
      await SilRoTurns.show(seat,kind,source,tile);
    }
    if(!charter || $('.shell').hidden)return;
    const i=before.charters.findIndex(item=>item.id===charter.id);
    const noble=`<div class="roomNoble"><span class="seal patronFace">${Art.face(charter.art)}</span>
      <b>${charter.name}</b>${award(charter.points)}${discountCards(charter.cost)}</div>`;
    effect('patron');
    await SilRoTurns.show(seat,'patron',$('#routes [data-do="route '+i+'"]'),noble);
  }
  let roomRoster='';
  async function showOnlineGame(match){
    // Preserve the current animation. A newer poll also carries the intervening
    // public boards, so we can resume at exactly the next unseen move.
    if(dealing || playingRoomTurn){queuedRoomMatch=match;return;}
    const before=state;
    const roster=JSON.stringify([online.host,online.names,online.levels,online.away]);
    const rosterChanged=roomRoster!==roster;
    roomRoster=roster;
    if(rosterChanged && sheet.open && sheet.matches('.roomMenu'))roomMenu();
    // Updating a portrait must leave a partially selected move and its dialog intact.
    if(before && before.ply===match.state.ply && before.over===match.state.over){
      if(rosterChanged)renderTurn();
      else refreshFaces();
      if(!before.over)return;
    }
    if(before?.over && match.state.over && before.seed===match.state.seed){
      const panel=sheet.querySelector('.rematch');
      if(panel)panel.innerHTML=rematchControls();
      renderBank();
      return;
    }
    clearTimeout(timer);
    mode='local'; botLevels=null;
    const continuing=before && !before.over;
    const frames=match.frames||match.steps||[];
    const step=continuing?frames.find(s=>s.ply===before.ply+1):
      (match.opening || before?.over ? frames : match.steps)?.find(s=>s.ply===0);
    const next=step || match.state;
    const last=match.events[next.ply-1];
    const opening=next.ply===0 && (!continuing || before.ply>0);
    const justPlayed=continuing && next.ply===before.ply+1;
    const reveal=justPlayed && needsReveal(last);
    if(sheet.open && (!sheet.matches('.roomMenu,.recap,.roomHistory,.boardSettings,.gameRules') || next.over || before?.over)) close();
    queuedRoomMatch=step?match:null;
    let dealt,payment;
    if(justPlayed){
      const old=new Set(before.rows.flat().map(c=>c?.id));
      dealt=next.rows.flat().find(c=>c && !old.has(c.id))?.id;
      purchaseSound(last.action,dealt,reveal);
      if(last.seat===view()){
        if(sentPayment?.id===last.action.id && sentPayment?.ply===before.ply) payment=sentPayment.flight;
        if(last.gold && last.action.type!=='buy') tokenSound();
      }
      if(reveal){
        playingRoomTurn=true;
        try{await presentPlay(last,payment,before);}
        finally{playingRoomTurn=false;}
        if($('.shell').hidden)return;
        payment=null;
      }
    }
    state=next;
    if(justPlayed && !reveal && last.seat!==view()) opponentSounds(last.action,last.gold);
    history=step ? match.events.slice(0,step.ply) : match.events;
    sentPayment=null;
    take=zero();
    if(state.over) archive();
    const travel=refresh(dealt,opening,payment);
    if(justPlayed) reactToMove(before,last.action);
    if(justPlayed && last.seat===view() && !last.charter && last.action.type==='buy' && last.gold) effect('silk-pay',payment?215:0);
    if(opening)return;
    // Keep successive bot picks distinct when they arrive in a single poll.
    // A single pick never delays the local player's turn.
    const betweenPicks=step && justPlayed && !reveal && last.action.type==='take' &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches ? 550 : 0;
    if((travel || betweenPicks) && !state.over && state.turn!==view()){
      playingRoomTurn=true;
      await new Promise(resolve=>setTimeout(resolve,Math.max(travel+60,betweenPicks)));
      playingRoomTurn=false;
    }
    if(queuedRoomMatch && !$('.shell').hidden){
      const queued=queuedRoomMatch;
      queuedRoomMatch=null;
      showOnlineGame(queued);
    }
  }
  // A purchase from a reserve and a blind draw leave every open slot intact.
  function replacement(){
    const before=history.at(-1)?.before;
    if(!before || before.rows===state.rows) return null;
    return state.rows.flat().find(c=>c && !before.rows[c.tier-1].includes(c))?.id;
  }
  function undo(){
    if(!canUndo()) return;
    quietEffects();
    reactions?.reset();
    close(); clearTimeout(timer);
    if(state.over) archive();
    do { state=history.pop().before; } while(state.turn!==0);
    priorities=priorities.filter(p=>p.ply<=state.ply);
    take=zero(); save(); refresh();
  }
  function submit(action){
    if(!active()) return;
    const required=sum(A.discards(state,action)[0]);
    if(!required) return confirmMove(action);
    pending=action; give=zero(); returns();
  }
  function explainMove({reason,watch},includeWatch=true){
    return `<p class="reason">${reason}</p>
      ${watch && watch!==reason && includeWatch?`<p class="watch">${watch}</p>`:''}`;
  }
  function coachOption(s,action,feedback,includeWatch){
    action=displayedMove(action);
    const c=find(s,action.id);
    const label=c && boardLabels(s)[c.art];
    const title={
      buy:'Buy '+label, reserve:'Reserve '+label,
      blind:'Reserve tier '+roman[action.tier]+' blind', take:'Take goods', pass:'Pass'
    }[action.type];
    const gain=action.take || (['reserve','blind'].includes(action.type) && s.bank[5] ? [0,0,0,0,0,1] : null);
    const payment=action.type==='buy'?A.payment(s.players[s.turn],c):null;
    return `<div class="option"><strong>${title}${c?gem(c.bonus):''}</strong>
      ${gain?price(gain):payment&&sum(payment)?price(payment):''}</div>
      ${action.give?.some(Boolean)?line('Return',price(action.give)):''}
      ${explainMove(feedback,includeWatch)}`;
  }
  function confirmMove(action){
    if(!coaching || local() || online || caution?.state===state) return play(action);
    const warning=bot.lastChance(state,action,boardLabels(state),seats(mode,state.players.length,botLevels));
    if(!warning) return play(action);
    caution={state,action,fix:warning.fix,warning};
    const finish=warning.title==='You can win now', last=warning.title==='Your last turn';
    const question=finish?'Can you finish this turn?':last?'Can you catch the leader?':'Could someone finish before you?';
    modal(question,`<p>Count the points from one purchase and any patron it earns. Check who still gets a turn.</p>
      <div class="btns">${button('usemine','Play anyway','quiet')}${button('cautionhint','Hint','mainBtn')}</div>`,'lastChance');
  }
  function cautionHint(){
    if(caution?.state!==state) return;
    const {warning}=caution;
    modal(warning.title,`<p>${warning.why}</p>
      <div class="btns">${button('usemine','Play anyway','quiet')}${button('usecoach',warning.label,'mainBtn')}</div>`,'lastChance');
  }
  function reviewMove(s,action,level){
    const labels=boardLabels(s);
    const cue=currentLesson(s);
    const feedback=bot.coach(s,action,labels,cue?.action);
    const {alternative}=feedback;
    const difference=alternative && window.SilRoCompare(s,action,alternative.action,labels,feedback.focusId,alternative.focusId);
    const reviewControls=`<div class="btns">${button('step '+frame,'Back to review','quiet')}${button('retry','Retry move','mainBtn')}</div>`;
    const scoreline=s.players.length===2?`You ${s.players[0].score} – ${s.players[1].score} ${captains[level]}`:
      s.players.map((p,i)=>gameNames(reviewing.game)[i].replace('Player ','P')+' '+p.score).join(' · ');
    modal('Coach · Move '+frame,`<div class="subtitle">Round ${s.round} · ${scoreline}</div>
      ${phaseFocus(s,cue)}
      <section class="yourPick">${smallTitle('Your move')}${coachOption(s,action,feedback,true)}</section>
      ${alternative?`<section class="otherPick">${smallTitle('Another option')}${coachOption(s,alternative.action,alternative,alternative.watch!==feedback.watch && !difference)}</section>`:''}
      ${difference?`<p class="difference">${difference}</p>`:''}
      ${reviewControls}`,'coach');
  }
  function returns(){
    const gain=pending.take || [0,0,0,0,0,Number(!!state.bank[5])];
    const hand=me().tokens.map((v,i)=>v+gain[i]);
    const extra=sum(hand)-10;
    modal('Return '+count(extra,'token'),`<p>You can hold 10 tokens. Choose what to put back, including anything you just took.</p>
      <div class="returns">${join(hand,(v,i)=>v?button('give '+i,gem(i)+`<span>${colors[i]}</span><b>${give[i]} / ${v}</b>`,give[i]?'picked':'',!give[i] && sum(give)>=extra):'')}</div>
      <div class="btns">${button('resetgive','Reset','quiet')}${button('return','Return & finish','mainBtn',sum(give)!==extra)}</div>`);
  }
  function cardLabel(c){
    return ports[c.art]+', '+colors[c.bonus]+' discount, '+count(c.points,'point')+', costs '+list(c.cost);
  }
  function card(c,interactive=true){
    if(!c) return '<span class="empty slot"></span>';
    const art=Art.place(c.art);
    const ready=interactive && active() && A.payment(me(),c);
    const inner=art+`<span class="details suit${c.bonus}">${c.points?`<span class="flag">${c.points}</span>`:''}<span class="bonus">${gem(c.bonus)}</span>${price(c.cost)}${ready?'<span class="ready">'+icon('check')+'</span>':''}</span>`;
    if(!interactive) return `<div class="card still" aria-label="${cardLabel(c)}">${inner}</div>`;
    return button('card '+c.id,inner,'card'+(ready?' can':'')+(suggestion?.id===c.id?' suggested':''),false,cardLabel(c)+(ready?', affordable':''));
  }
  const backArt=tier=>`<span class="etch">${compass}<b>${roman[tier]}</b></span>`;
  function deck(tier){
    const left=state.decks[tier-1].length;
    return button('deck '+tier,backArt(tier)+`<span class="left">${icon('stack')}${left}</span>`,
      'deck cardBack'+(suggestion?.tier===tier?' suggested':''),!left,'Tier '+roman[tier]+', '+left+' cards remaining. Reserve blind');
  }
  function marketCard(c,dealt){
    if(!c || c.id!==dealt || matchMedia('(prefers-reduced-motion: reduce)').matches) return card(c);
    return `<div class="flip" data-tier="${c.tier}"><span aria-hidden="true" class="cardBack">${backArt(c.tier)}</span>${card(c)}</div>`;
  }
  function dealFromDeck(delay=0){
    const flight=$('#market .flip');
    // With reduced motion the replacement lands immediately, without a flip.
    if(!flight){
      effect('card-land');
      return 0;
    }
    // Measure the final slot before moving it. Each responsive layout has its own gap.
    const deck=$('#market [data-do="deck '+flight.dataset.tier+'"]').getBoundingClientRect();
    const slot=flight.getBoundingClientRect();
    const dx=deck.x-slot.x+(deck.width-slot.width)/2;
    const ms=450+Math.round(38*Math.abs(dx)/slot.width);
    flight.style.setProperty('--origin',dx+'px');
    flight.style.setProperty('--travel',ms+'ms');
    flight.style.setProperty('--deal-wait',delay+'ms');
    const land=event=>{
      if(event.target===flight && event.animationName==='dealFromDeck'){
        flight.replaceWith(flight.querySelector('.card'));
      }
    };
    flight.addEventListener('animationend',land);
    flight.addEventListener('animationcancel',land);
    flight.classList.add('dealing');
    if(history.at(-1)?.action.type!=='buy') effect('card-slide',delay);
    effect('card-land',delay+ms-75);
    return delay+ms;
  }
  function routes(){
    const {bonus}=me();
    $('#routes').innerHTML=join(state.charters,(c,i)=>button('route '+i,
      `<span class="seal">${Art.face(c.art)}</span><span class="routeName"><small>${Art.patronSeal}<span>Patron</span></small>${c.name}</span>${discountCards(c.cost,bonus)}${award(c.points)}`,
      patronMet(c,bonus)?'route met':'route',false,
      'Patron '+c.name+', '+count(c.points,'point')+' for discounts of '+discountLabel(c.cost,bonus))) ||
      '<small class="noPatrons">All patrons claimed</small>';
  }
  const firstFlag='<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V3m0 1h15l-3 5 3 5H5"/></svg>';
  function player(seat){
    const p=state.players[seat], now=!dealing && seat===state.turn && !state.over;
    const viewer=seat===view();
    const coachSeat=playerEnvoy(seat);
    const difficulty=roomLevel(seat) || (seat&&!local()?levelAt(seat):null);
    const reading=envoyNames[coachSeat] || shahNames[playerShah(seat)];
    const sub=now?(reading?'Thinking…':turnLabel()):reading || (difficulty?levels[difficulty]+' bot':count(p.bought.length,'card')+' · '+count(p.charters.length,'patron'));
    const heading=coachSeat?'who coachSeat':difficulty==='shah'?'who shahSeat':'who';
    const first=seat===state.first;
    const badge=first?`<span class="firstPlayer" title="First player">${firstFlag}</span>`:'';
    const header=button('stats '+seat,`<span class="seatPortrait">${face(seat)}${badge}</span><span class="identity"><b>${names(seat)}</b><span>${now?'<i></i>':''}${sub}</span></span><span class="score">${icon('trophy')}<b>${p.score}</b><span> / ${state.target}</span></span>`,heading,false,names(seat)+', '+sub+(first?' · First player':'')+', '+count(p.score,'point')+'. View collection');
    const slots=join([0,1,2],i=>{
      const c=p.reserved[i];
      if(!c) return '<span class="slot">'+icon('reserve')+'</span>';
      if(c.blind && (!viewer || cover)) return button('stats '+seat,roman[c.tier],'slot blind',false,'Private card');
      return button('card '+c.id,`${Art.place(c.art)}<b>${c.points||''}</b>${gem(c.bonus)}`,'slot held'+(viewer && A.payment(p,c)?' can':''),false,'Reserved '+cardLabel(c));
    });
    const total=sum(p.tokens);
    const hand=button('stats '+seat,`
        <span class="labels"><span></span><span>Discounts</span><span>Tokens <small>(${total})</small></span></span>
        ${join(p.tokens,(v,i)=>`<span class="column color${i}${viewer&&i===5&&v?' hasSilk':''}">${gem(i)}<b class="discount ${p.bonus[i]?'':'none'}">${p.bonus[i]|| (i===5?'–':0)}</b><b class="coin ${v?'':'none'}">${v}</b></span>`)}`,
        'inventory',false,'Discounts '+(list(p.bonus)||'none')+'. Tokens ('+total+') '+(list(p.tokens)||'none')+'. View collection');
    return `<div class="player panel ${now?'current':''}">${header}${hand}<div class="reserves">
      ${button('stats '+seat,`<span class="rLabel">Reserved</span><span class="rCount">${icon('reserve')}${p.reserved.length}</span><span class="patronCount">${Art.patronSeal}<b>${p.charters.length}</b></span>`,'reservedBtn',false,'View '+names(seat)+' reserved cards, '+p.reserved.length+' · '+count(p.charters.length,'patron'))}
      <div class="slots">${slots}</div></div></div>`;
  }
  function selectedTake(options=A.moves(state)){
    const count=sum(take);
    if(!count) return;
    const exact=options.find(a=>a.take?.every((n,i)=>n===take[i]));
    if(exact || sum(me().tokens)+count!==10) return exact;
    // Complete a legal multicolor take, then return exactly the colors skipped.
    // This also works when fewer than three colors remain in the bank.
    const full=options.find(a=>a.take?.every((n,i)=>n<=1 && n>=take[i]));
    if(full) return {...full,give:full.take.map((n,i)=>n-take[i])};
  }
  function choose(i){
    if(i===5) return silk('reserve');
    if(!active() || !state.bank[i]) return;
    if(silkMode) clearSilk();
    if(take[i]){
      take[i] = sum(take)===1 && state.bank[i]>=4 ? 2 : 0;
    } else {
      // A shortcut still allows a third pick to exchange an older token.
      if(take.includes(2) || sum(take)===3) take=zero();
      take[i]=1;
    }
    if(take[i]) tokenSound();
    renderBank();
  }
  function coinStack(n,i){
    const left=n-take[i];
    const tiers=Array.from({length:left},(_,j)=>
      `<span class="chip" style="--tier:${j}">${j===left-1?gem(i):''}</span>`).join('');
    const pile=`<span class="pile" aria-hidden="true">${tiers || gem(i)}</span>`;
    if(i===5) return button('chip 5',pile+'<b>'+n+'</b>','token color5'+(canReserveSilk()?' dragSilk':''),dealing,
      'Silk, wild token, '+n+' available'+(canReserveSilk()?' · Tap or drag silk to reserve':''));
    const label='Take '+colors[i]+', '+left+' available'+(take[i]?', '+take[i]+' selected':'');
    return button('chip '+i,pile+`<b>${left}</b>`+(take[i]?`<span class="plus">+${take[i]}</span>`:''),
      'token color'+i+(take[i]?' selected':''),!n || !active(),label);
  }
  function renderBank(){
    const picked=sum(take), choosing=picked>0 || silkMode;
    const options=active()?A.moves(state):[];
    const pass=options[0]?.type==='pass';
    const selection=selectedTake(options);
    const space=10-sum(me().tokens);
    const colorsLeft=state.bank.slice(0,5).filter(Boolean).length;
    const canFill=(space===1 || space===2) && space<=colorsLeft;
    const goal=canFill?(space===1?'Take 1 to reach 10':'Take 2 to reach 10'):'Take 3 different';
    const alternative=canFill && space<colorsLeft?'or take more to swap':'or 2 alike from 4+';
    const takeLabel=selection?'Take goods':picked===2?'Pick 1 more color':
      space===2 || colorsLeft===2?'Pick 1 more token':
      take.some((v,i)=>v && state.bank[i]>=4)?'2 alike or 3 different':'Pick 2 more colors';
    const bank=$('#bank');
    bank.className='panel'+(choosing?' choosing':state.over || pass?' finished':'');
    const base=pass?button('pass','Pass turn','mainBtn'):state.over?button('result',online?'Rematch':'See results','mainBtn'):
      `<div class="bankTitle"><h2>Token bank</h2><span>${active()?goal+'<br>'+alternative:turnLabel()}</span></div>`;
    const control=choosing ? `<div class="takeButtons">${button('cancel',icon('close'),'cancel',false,'Clear selection')}${button('take',takeLabel,'mainBtn',!selection)}</div>` : base;
    bank.innerHTML=`<div class="bankControl">${control}</div><div class="pool">${join(state.bank,coinStack)}</div>`;
    const silkButton=bank.querySelector('[data-do="chip 5"]');
    silkButton.setAttribute('aria-pressed',String(silkMode==='reserve'));
    if(silkMode){
      const reserve=silkMode==='reserve';
      if(reserve) silkButton.classList.add('silkArmed');
      const inReserve=!reserve && me().reserved.some(canSpendSilk);
      const prompt=reserve ? (!state.bank[5]?'No silk left in the bank':me().reserved.length>=3?'Reserve full':'Reserve a card to get silk') :
        !me().tokens[5] ? state.bank[5]?'Tap bank silk to reserve':'No silk left in the bank' :
        state.rows.flat().some(canSpendSilk)?'Tap a gold outline to buy':
        inReserve?'Buy from reserve':'No card needs your silk yet';
      bank.querySelector('.bankControl').innerHTML=`<div class="takeButtons silkAction">
        ${button('cancel',icon('close'),'cancel',false,'Clear selection')}
        ${inReserve && prompt==='Buy from reserve'?button('stats '+view(),gem(5)+prompt,'silkPrompt'):`<span class="silkPrompt" role="status">${gem(5)}${prompt}</span>`}
      </div>`;
    }
  }
  function quote(comment,sameSpeaker=false,explain=false){
    if(!talkOn || !comment || comment.rank<4) return '';
    const speaker=sameSpeaker?'':`<b>${names(comment.seat)}</b> `;
    const text=coaching || explain || comment.rank>=4 ? comment.tip : comment.line;
    const why=explain && comment.why?`<span class="remarkWhy">${comment.why}</span>`:'';
    return `<span class="remark" data-speaker="${names(comment.seat)}">${speaker}“${text}”</span>${why}`;
  }
  const danger=()=>talkOn && !online && !local() && active()?bot.warning(state,boardLabels(state)):null;
  // Bots reply in under a second. Keep one exchange readable until the next
  // decision instead of flashing each line or making the player wait.
  function tableComment(){
    if(online || local() || coaching || !active()) return '';
    if(!talkOn) return '';
    const recent=history.slice(-state.players.length);
    let best=danger();
    for(const {comment,before,action} of recent){
      if(!comment || comment.rank<4) continue;
      // Don't show an earlier offer if the market or bank has since changed.
      // The original reaction stays next to that move in the full history.
      const next=history[before.ply+1]?.before;
      if(next && (goals() || next.rows!==state.rows || next.charters!==state.charters ||
        (before.turn===0 && next.players[comment.seat]!==state.players[comment.seat]))) continue;
      if(next && action.type==='take' && action.take.some((n,i)=>n &&
        ((next.bank[i]===0 && state.bank[i]>0) || (next.bank[i]>=4 && state.bank[i]<4)))) continue;
      if(!best || comment.rank>best.rank || (comment.rank===best.rank && state.round%2===0)) best=comment;
    }
    return best?quote(best,best.seat===history.at(-1)?.before.turn):'';
  }
  function practiceQuestion(focus=practiceFocus(),example=false){
    if(online || local() || !coaching || !active() || focus?.ask) return null;
    const cue=currentLesson(state,focus);
    const strategy=bot.strategyQuestion(state,cue,priorities.at(-1)?.kind,example);
    if(!example || strategy?.silkTarget)return strategy;
    const q=bot.question(state,cue);
    if(cue?.kind==='closing' && q) q.plan=cue;
    return q;
  }
  function coachingBar(question,last){
    const prompt=question.prompt;
    const advice=`<strong class="cueText">${prompt}</strong>`;
    const recent=last?`<span class="entry">${moveText(last,true)}</span>`:'';
    return `<div class="panel coachingBar${last?' hasMove':''}">
      ${button('history',icon('time')+'<span>History</span>'+recent,'coachHistory',false,'Move history')}
      ${button('lesson',icon('hint')+advice+icon('next'),'remark coachCue',false,'Coach. '+prompt)}
    </div>`;
  }
  function scoringGoal(plan){
    const {cards,score,saving,contrast}=plan;
    const progress=[me().score,...cards.map(c=>c.points)].join(' + ')+' = '+score;
    const details=join(cards,c=>line(c.spot+' (+'+c.points+')'+(c.patron?' incl. '+c.patron:''),
      sum(c.missing)?price(c.missing):'Covered'));
    return `<div class="goalPlan">
      <div class="goalHead"><strong>${progress}</strong><span>${me().tokens[5]?'Before Silk':'Still needed'}</span></div>
      ${details}
      ${me().tokens[5]?line('Wild in hand',price([0,0,0,0,0,me().tokens[5]])):''}
      ${saving||contrast?`<p>${[saving,contrast].filter(Boolean).join(' ')}</p>`:''}
    </div>`;
  }
  function strategy(){
    const q=practiceQuestion();
    if(!q) return;
    modal(q.prompt,`<p>${q.clue}</p>
      <div class="btns">${button('close','Back to board','quiet')}${button('example','Hint','mainBtn')}</div>`,'quiz');
  }
  function quiz(answer){
    const q=practiceQuestion(practiceFocus(),true);
    if(q?.silkTarget){
      const c=find(state,q.silkTarget), ref=boardLabels(state)[c.art];
      const tokens=me().tokens.slice();
      tokens[5]++;
      const paid=A.payment({...me(),tokens},c);
      modal('Hint',`<div class="tip"><h3>${ref}</h3>${card(c,false)}
        ${line('Turn 1','<span>Reserve</span> + '+gem(5))}
        ${line('Turn 2','<span>Buy card</span> '+price(paid))}</div>
        ${button('close','Back to board','mainBtn wide')}`,'quiz');
      return;
    }
    if(!q) return hint();
    const guessed=answer===0 || answer===1;
    const silk=me().tokens[5];
    const missing=q.missing?line('Missing',price(q.missing))+(silk?line('Wild',price([0,0,0,0,0,silk])):''):'';
    const showGoal=q.plan && (!q.comparePair || guessed);
    const title=showGoal?count(state.target-me().score,'point')+' to go':q.prompt;
    const ask=showGoal?`<p class="goalAsk">${q.prompt}</p>`:`<p>${q.clue}</p>`;
    // The question covers the table, so show the same hand for both choices.
    const choices=q.hand
      ? line('You’d hold',price(q.hand))+smallTitle('Prices after discounts')+
        `<div class="choices">${join(q.choices,(choice,i)=>button('answer '+i,'<b>'+choice+'</b>'+price(q.prices[i]),'quiet'))}</div>`
      : `<div class="btns">${join(q.choices,(choice,i)=>button('answer '+i,choice,'quiet'))}</div>`;
    const content=guessed
      ? `<p class="quizResult" role="status"><b>${answer===q.correct?'Right.':q.choices[q.correct]+'.'}</b> ${q.why}</p>
        <div class="btns">${button('close','Back to board','mainBtn')}${button('hint','Show move','quiet')}</div>`
      : missing+ask+choices;
    modal(title,(showGoal?scoringGoal(q.plan):'')+content,'quiz');
    if(guessed) sheet.querySelector('.mainBtn').focus({preventScroll:true});
  }
  function priorityBar(focus){
    const names=['Points','Discount','Patron','Skip'];
    return `<div class="panel priorityBar">
      ${button('history',icon('time'),'priorityHistory',false,'Move history')}
      <span class="priorityQuestion remark" aria-label="${focus.question}"><b>${focus.question}</b><span>${focus.ask}</span></span>
      ${join(prioritiesList,(kind,i)=>button('priority '+kind,names[i],kind==='skip'?'prioritySkip':'priorityChoice'))}
    </div>`;
  }
  function renderLog(){
    renderLogContent();
    if(state.over) reactions?.reset();
    else if(online || !local()) reactions?.attach($('#log'),hasBots());
  }
  function renderLogContent(){
    const entries=history.slice(-3).reverse();
    const focus=!saveWarning && practiceFocus();
    if(focus?.ask){
      $('#log').innerHTML=priorityBar(focus);
      return;
    }
    const question=!saveWarning && practiceQuestion(focus);
    if(question){
      $('#log').innerHTML=coachingBar(question,entries[0]);
      return;
    }
    const empty=`<span class="entry"><strong>${!dealing&&local()&&!online?names(view())+' starts':turnLabel()}</strong>${active()?' · Take goods or reserve a card.':''}</span>`;
    const remark=saveWarning?'':tableComment();
    const list=saveWarning?'Storage full · New moves saved in memory only':entries.length?join(entries,(e,i)=>`<span class="entry">${moveText(e,true)}</span>${i?'':remark}`):empty+remark;
    $('#log').innerHTML=button('history',`<span class="logHead">${icon('time')}<span>Move history</span>${icon('next')}</span><span class="logs">${list}</span>`,'panel history'+(remark?' chatting':''),false,'Move history');
  }
  const marketHeaders=join(['A','B','C','D'],letter=>`<span class="marketLetter">${letter}</span>`);
  function render(dealt,payment,opening){
    SilRoDeal.clear(); stopOpening(); SilRoPay.clear();
    // A redraw for the next turn must not cut off the previous card's sound.
    if(opening) quietEffects();
    dealing=!!opening;
    silkMode=null;
    $('.shell').dataset.players=state.players.length;
    routes();
    $('#market').innerHTML=marketHeaders+join([3,2,1],t=>deck(t)+join(state.rows[t-1],c=>marketCard(c,dealt)));
    renderTurn();
    suggestion=null;
    const travel=payment ? SilRoPay.fly(payment) : 0;
    return Math.max(travel,dealt ? dealFromDeck(Math.max(0,travel-300)) : 0);
  }
  function renderTurn(){
    $('.shell main').inert=dealing;
    const stage=phaseNames[phase(state)];
    $('header').innerHTML=`
      <h1 aria-labelledby="boardTitle">${menuReturn('menuBack',
        `${Art.camel}<span id="boardTitle" data-brand translate="no">${lang.brand}</span><span class="menuLabel">Menu</span>`)}</h1>
      <div class="round">${button('phase',`<small>Round ${state.round}</small><b>${stage}${icon('next')}</b>${costBadge(state.rules)}`,'phaseButton',false,'Round '+state.round+', '+stage+'. Show phase tips'+(A.isCrossroads(state.rules)?' · New costs':''))}<span>${icon('trophy')} Goal ${state.target}</span></div>
      <nav>
      ${online?`<span class="onlineTurn ${active()?'mine':''}">${turnLabel()}</span>`:
        button('undo',icon('undo')+'<span>Undo</span>','navBtn',!canUndo(),'Undo')+
        button('hint',icon('hint')+'<span>Hint</span>','navBtn hint'+(coaching&&!local()?' coaching':''),!active(),'Hint')}
      ${online ? button('room',icon('person')+'<span>Room</span>','mainBtn',false,'Room') : ''}
      ${button('matches',icon('time')+'<span>Match history</span>','navBtn',false,'Match history')}
      ${button('sound',icon(soundOn?'sound':'mute'),'navBtn',false,soundLabel())}
      ${button('settings',icon('settings'),'navBtn',false,'Settings')}
      ${button('rules',icon('rules'),'navBtn',false,'Rules')}
      ${lang.select()}</nav>`;
    const order=seatOrder();
    ['#home','#away','#away2','#away3'].forEach((selector,index)=>{
      const section=$(selector);
      section.hidden=index>=order.length;
      section.innerHTML=section.hidden?'':player(order[index]);
    });
    renderBank(); renderLog();
  }

  function reserveLabel(){
    return state.bank[5] ? 'Reserve + '+gem(5) : 'Reserve';
  }
  function cardReason(c){
    if(!coaching || online || local() || !active()) return '';
    const due=sum(c.cost.map((n,i)=>Math.max(0,n-me().bonus[i])));
    if(due>10) return 'Your hand holds 10. You need at least '+count(due-10,'more discount')+' on this price.';
    const shortage=bot.supplyGap(state,c);
    if(shortage) return shortage.math+' '+shortage.why;
    return '';
  }
  function inspect(c){
    const owner=state.players.findIndex(p=>p.reserved.includes(c));
    if(owner!==-1 && owner!==view() && c.blind) return;
    const own=owner===view(), ready=A.payment(me(),c);
    const needed=c.cost.map((v,i)=>Math.max(0,v-me().bonus[i]));
    const gap=needed.map((v,i)=>Math.max(0,v-me().tokens[i]));
    const canReserve=me().reserved.length<3;
    const details=owner===-1 || own;
    const reason=details?cardReason(c):'';
    const table=details ? line('After discounts',sum(needed)?price(needed):'Free')+
      (ready?line('You pay',sum(ready)?price(ready):'Nothing'):line('Missing',price(gap)))+
      (!ready && me().tokens[5]?`<p>Silk covers ${me().tokens[5]} of the missing tokens.</p>`:''):'';
    const actions=active() && details ? `<div class="btns">
      ${own?'':button('reserve '+c.id,canReserve?reserveLabel():'Reserve full','quiet',!canReserve)}
      ${button('buy '+c.id,ready?'Buy card':count(sum(gap)-me().tokens[5],'token')+' short','mainBtn',!ready)}
      </div>`:button('close','Back to table','quiet wide');
    modal(ports[c.art],`<div class="subtitle">${owner===-1?boardLabels(state)[c.art]:'Reserved · Tier '+roman[c.tier]} · ${count(c.points,'point')}</div>
      ${card(c,false)}
      ${line('Permanent discount',gem(c.bonus)+' '+colors[c.bonus])}
      ${line('Card cost',price(c.cost))}
      ${table}${reason?`<p class="cardReason"><b>Coach</b> ${reason}</p>`:''}${actions}`);
  }
  function blind(tier){
    modal('Tier '+roman[tier],`<div class="deckPreview">${deck(tier)}</div><p>Reserve the next face-down card from this deck. Only you can see it in your reserve. ${state.bank[5]?'You also get one silk token.':'The bank has no silk left.'}</p>
      ${button('blind '+tier,me().reserved.length<3?reserveLabel():'Reserve full','mainBtn wide',!active() || me().reserved.length>=3)}`);
  }
  function canSpendSilk(c){
    return !!(c && active() && A.payment(me(),c)?.[5] &&
      (state.rows[c.tier-1].includes(c) || me().reserved.includes(c)));
  }
  function canReserveSilk(){
    return active() && !cover && state.bank[5]>0 && me().reserved.length<3;
  }
  function clearSilk(){
    silkMode=null;
    document.querySelectorAll('.silkTarget,.silkArmed,.reserveTarget').forEach(el=>{
      el.classList.remove('silkTarget','silkArmed','reserveTarget');
      const check=el.querySelector('.ready');
      if(check) check.innerHTML=icon('check');
    });
  }
  function markSilk(root){
    for(const el of root.querySelectorAll('[data-do^="card "]')){
      const c=find(state,el.dataset.do.split(' ')[1]);
      if(!canSpendSilk(c))continue;
      el.classList.add('silkTarget');
      const ready=el.querySelector('.ready');
      if(ready){
        const due=A.payment(me(),c)[5];
        ready.innerHTML=gem(5)+(due>1?'<b>'+due+'</b>':'');
      }
    }
  }
  function markReserve(){
    if(canReserveSilk()) $('#market').querySelectorAll('[data-do^="card "]').forEach(el=>el.classList.add('reserveTarget'));
  }
  function silk(kind){
    if(!active())return;
    take=zero();
    const cancel=silkMode===kind;
    clearSilk();
    if(!cancel) silkMode=kind;
    if(silkMode==='reserve') markReserve();
    if(silkMode==='buy'){
      if(me().tokens[5])$('#home .column.color5').classList.add('silkArmed');
      markSilk($('#market'));markSilk($('#home'));
      if(me().reserved.some(canSpendSilk))$('#home .reservedBtn').classList.add('silkTarget');
    }
    renderBank();
  }
  // Bank silk reserves a card. Owned silk pays for one. Neither shortcut
  // grants an extra action or bypasses the usual token return and patron UI.
  SilRoPay.bindBank({
    start(){
      if(!canReserveSilk() || sheet.open)return false;
      prepareBotAudio();
      clearSilk();
      markReserve();
      return true;
    },
    finish(id,point){
      clearSilk();
      const c=id && find(state,id);
      if(!c || !canReserveSilk() || !state.rows[c.tier-1].includes(c)){
        renderBank();
        return;
      }
      take=zero();
      renderBank();
      // A delayed confirmation will play the complete animation.
      silkDrop=point;
      try{submit({type:'reserve',id});}finally{silkDrop=null;}
    }
  });
  function patronRule(){
    return (state?.rules??A.RULES)>=6 ? 'Claim one eligible patron for free at the end of your turn. If several qualify, choose one. Claimed patrons are not replaced.' :
      'At the end of your turn, claim one eligible patron for free, starting from the left. A fresh patron takes their place while supplies last.';
  }
  function route(i){
    const c=state.charters[i];
    modal(c.name,`<div class="seal patronFace">${Art.face(c.art)}</div><div class="subtitle">Patron · ${count(c.points,'point')}</div>
      <p>Own ${c.cost.filter(Boolean).length===2?'four cards of each color below':'three cards of each color below'}. Only purchased cards count. You keep them.</p>
      ${line('Cards required',discountCards(c.cost,me().bonus))}
      ${join(seatOrder(),s=>{
        const gap=c.cost.map((n,i)=>Math.max(0,n-state.players[s].bonus[i]));
        return line(names(s)+(s===0&&!local()?' need':' needs'),sum(gap)?discountCards(gap):'Ready');
      })}
      <p>${patronRule()}</p>
      ${button('close','Back to table','mainBtn wide')}`);
  }
  function stats(seat){
    const p=state.players[seat];
    const envoy=playerEnvoy(seat);
    const difficulty=roomLevel(seat) || (seat&&!local()?levelAt(seat):null);
    const opponent=envoyNames[envoy] || shahNames[playerShah(seat)] || (difficulty?levels[difficulty]+' bot':'');
    const starter=seat===state.first?`<span class="firstPlayerLabel">${firstFlag}First player</span>`:'';
    modal(names(seat),`<div class="subtitle">${opponent?`<span>${opponent}</span> · `:''}${count(p.score,'point')}${starter}</div>
      ${seat===view()&&(online||!local())?button('portrait',face(seat)+'Choose a portrait','avatarLink'):''}
      ${online && online.host===view() && seat!==view() && !difficulty ?
        button('makehost '+seat,'Make host','quiet wide'):''}
      ${line('Tokens · '+sum(p.tokens)+'/10',sum(p.tokens)?price(p.tokens):'None')}
      ${line('Discounts',sum(p.bonus)?discountCards(p.bonus):'None')}
      ${smallTitle('Reserved · '+p.reserved.length+'/3')}
      ${p.reserved.length?`<div class="collection">${join(p.reserved,c=>c.blind&&seat!==view()?`<div class="blind slot">Tier ${roman[c.tier]}</div>`:card(c))}</div>`:'<p>No cards reserved.</p>'}
      ${smallTitle('Patrons · '+p.charters.length)}
      ${join(p.charters,c=>line(c.name,award(c.points)))||'<p>No patrons won.</p>'}
      ${smallTitle('Purchased · '+p.bought.length)}
      ${p.bought.length?`<div class="collection">${join([...p.bought].reverse(),c=>card(c,false))}</div>`:'<p>No purchases yet.</p>'}`);
    if(silkMode==='buy' && seat===view())markSilk(sheet);
  }
  // The opening deal and ordered actions are sufficient to reconstruct every
  // legal position without storing the entire board hundreds of times.
  const archiveKey='silro-records-v1';
  const record=()=>({rules:state.rules,...(online?{names:online.names}:{}),...(state.players.length>2?{count:state.players.length}:{}),
    seed:state.seed,first:state.first,mode,...(botLevels?{botLevels:botLevels.slice()}:{}),actions:history.map(h=>h.action)});
  let reviewing, frame=0, savedGames=[], watchTimer=null, watchSpeed=1;
  let archiveDirty=false;
  function readArchive(){
    if(archiveDirty)return;
    try{
      const entries=JSON.parse(readSave(archiveKey))||[];
      if(Array.isArray(entries))savedGames=entries;
    }catch{} // Retain any records already loaded if storage becomes unavailable.
  }
  readArchive();
  // Preserve legacy unfinished entries in place, outside History and its backups.
  const finishedGames=()=>savedGames.filter(game=>game?.over===true);
  const archiveRecord=()=>({...record(),date:Date.now(),scores:state.players.map(p=>p.score),over:state.over,
    ...(online?{mySeat:view()}:{})});
  function archive(){
    if(state?.over && history.length)saveArchived(archiveRecord());
  }
  const {sameMatch}=window.SilRoBackup;
  function writeArchive(){
    try{localStorage.setItem(archiveKey, JSON.stringify(savedGames));archiveDirty=false;}
    catch{archiveDirty=true;saveWarning=true;}
  }
  function saveArchived(entry){
    if(entry?.over!==true)return;
    readArchive();
    if(savedGames.some(last=>sameMatch(last,entry)))return;
    savedGames.unshift(entry);
    writeArchive();
  }
  // The file contains only the replay archive, never a room credential, the
  // live table or browser preferences. Filters apply to the view only.
  async function backupHistory(){
    readArchive();
    const status=$('#backupStatus');
    status.textContent='';
    const json=JSON.stringify({format:'silro-history',version:1,matches:finishedGames()});
    const name='SilRo-history-'+new Date().toISOString().slice(0,10)+'.json';
    const native=window.webkit?.messageHandlers?.shareGame;
    if(native)return native.postMessage(json);
    const file=new File([json],name,{type:'application/json'});
    try{
      if(navigator.share && navigator.canShare?.({files:[file]})){
        await navigator.share({files:[file]});
        return;
      }
    }catch(e){
      if(e.name==='AbortError')return;
    }
    downloadFile(file);
  }
  async function restoreHistory(input){
    const file=input.files[0];
    if(!file)return;
    input.value='';
    const status=$('#backupStatus');
    status.textContent='Reading…';
    let merged;
    try{
      if(file.size>window.SilRoBackup.maxBytes)throw Error('File too large');
      const text=await file.text();
      if(!input.isConnected || !sheet.open)return;
      readArchive();
      merged=window.SilRoBackup.merge(text,savedGames);
    }catch{
      status.textContent='Choose a valid SilRo history backup.';
      return;
    }
    // Commit first so the visible list also stays unchanged on quota failure.
    const added=merged.length-savedGames.length;
    try{
      localStorage.setItem(archiveKey,JSON.stringify(merged));
    }catch{
      status.textContent='Could not save. Check device storage.';
      return;
    }
    savedGames=merged;
    archiveDirty=false;
    moves(matchOnly);
    $('#backupStatus').textContent='Matches added · '+added;
    $('#backupStatus').scrollIntoView({block:'nearest'});
  }
  sheet.addEventListener('change',event=>{
    if(event.target.id==='restoreFile')restoreHistory(event.target);
  });
  const copyButton = (source, cls='quiet') => button('copy '+source,icon('copy')+'Copy game',cls);
  // Keep displayed indices stable across filters and concurrent saves.
  let matches=[], matchFilter='all', matchLimit=20, matchOnly=false;
  const starIcon='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 3 6.4 7 .9-5.1 5 1.3 7L12 18l-6.2 3.3 1.3-7-5.1-5 7-.9z"/></svg>';
  function matchResult(m){
    const result=window.SilRoReport.outcome(m);
    const seat=m.mode==='local'?m.mySeat:0;
    if(!result || !(Number.isInteger(seat) && seat>=0 && seat<m.scores.length))return 'Finished';
    if(!result.winners.includes(seat))return 'Finished';
    return result.winners.length>1?'Shared win':'Won';
  }
  function matchRow({game:m,index,result,won}){
    const date=new Date(m.date).toLocaleString(lang.code,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
    const difficulty=m.names?'Friends':m.botLevels?'Mixed bots':levels[m.mode];
    const review=button('review '+index,`<span class="matchResult">${won?icon('trophy'):''}${result}</span>
      <bdi dir="ltr">${m.scores.join(' – ')}</bdi>${costBadge(m.rules)}
      <small><span>${difficulty}</span> · <bdi>${date}</bdi></small>`,'past');
    const copy=button('copyMatch '+index,icon('copy'),'matchTool',false,'Copy game');
    const star=`<button type="button" class="matchTool starMatch" data-do="star ${index}" aria-pressed="${!!m.starred}"
      aria-label="${m.starred?'Unstar match':'Star match'}">${starIcon}</button>`;
    return `<div class="matchRow${won?' won':''}">${review}${copy}${star}</div>`;
  }
  function matchList(){
    const filter=(key,label)=>`<button type="button" data-do="filter ${key}" aria-pressed="${key===matchFilter}">${key==='starred'?starIcon:''}${label}</button>`;
    const selected=matches.filter(row=>matchFilter==='wins'?row.won:matchFilter==='starred'?row.game.starred:true);
    const empty=matchFilter==='wins'?'No wins saved here yet.':matchFilter==='starred'?'Tap the star beside a match to find it here.':'Your previous games will appear here.';
    return `<div class="matchFilters">${filter('all','All')}${filter('wins','Wins')}${filter('starred','Starred')}</div>
      ${archiveDirty?'<p class="note">Storage full · New moves saved in memory only</p>':''}
      <div class="savedList">${join(selected.slice(0,matchLimit),matchRow)||'<p class="note">'+empty+'</p>'}
      ${selected.length>matchLimit?button('moreMatches','Show more','link wide'):''}</div>`;
  }
  function redrawMatches(focus,scroll=0){
    const area=sheet.querySelector('.matchList');
    area.innerHTML=matchList();
    area.querySelector('.savedList').scrollTop=scroll;
    const target=area.querySelector('[data-do="'+focus+'"]') || area.querySelector('[aria-pressed="true"]');
    target?.focus({preventScroll:true});
  }
  function toggleStar(i){
    const m=matches[i].game;
    readArchive();
    const stored=savedGames.find(last=>sameMatch(last,m));
    if(!stored)return;
    stored.starred=m.starred=!m.starred;
    writeArchive();
    redrawMatches('star '+i,sheet.querySelector('.savedList').scrollTop);
  }
  function logEntry(e){
    // Use the public event itself, never the new occupant of its market slot.
    const art=e.card?`<span class="logArt" aria-hidden="true">${Art.place(e.card.art)}</span>`:'';
    const patron=e.charter?`<span class="logSeal" aria-hidden="true">${Art.face(e.charter.art)}</span>`:'';
    const comment=online||coaching?'':quote(e.comment,e.before.turn===e.comment?.seat,true);
    return `<div class="logRow"><small>${online?e.round:e.before.round}</small>${art}<div>${moveText(e)}${comment}</div>${patron}</div>`;
  }
  function talkSwitch(){
    return button('talk',`<span><b>Bot comments</b><small>Show reactions to both sides’ moves</small></span>
      <span class="switch">${talkOn?'On':'Off'}</span>`,'coachSwitch'+(talkOn?' on':''),false,talkOn?'Turn off bot comments':'Turn on bot comments');
  }
  function moves(only=false,back=null){
    readArchive();
    matchFilter=back?.filter??'all';matchLimit=back?.limit??20;matchOnly=only===true;
    matches=finishedGames().map((game,index)=>{
      const result=matchResult(game);
      return {game,index,result,won:result==='Won'||result==='Shared win'};
    });
    const past=`<div class="matchList">${matchList()}</div>
      <div class="backupRow">
        ${button('backup','Back up','link',!matches.length)}${button('restore','Restore','link')}
        <input type="file" accept=".json,application/json" hidden id="restoreFile">
      </div>
      <p id="backupStatus" role="status" class="note"></p>`;
    const recent=state && !matchOnly ? join([...history].reverse(),logEntry) : '';
    const now=!online && !matchOnly?`${smallTitle('Current game')}<div class="btns copyRow">${history.length?button('review -1','Review this game','mainBtn'):''}${copyButton('now')}</div>
      <p class="note">Paste into chat for coaching. Includes the table and moves.</p>`:'';
    const warning=coaching||online||matchOnly?null:danger();
    modal(matchOnly?'Match history':'Game history',`${past}
      ${now}${!local() && !matchOnly?talkSwitch():''}
      ${!matchOnly && hasBots() && reactions ? reactions.botSwitch() : ''}
      ${warning?smallTitle('On the table now')+quote(warning,false,true):''}
      ${recent?smallTitle('Current moves')+recent:''}
      ${matchOnly?'<p class="note"><span>Saved on this device</span>'+(matches.length?' · <span>Tap a score to replay.</span>':'')+'</p>':''}`,
      'roomHistory'+(matchOnly?' matchOnly':''));
    if(back){
      sheet.querySelector('.savedList').scrollTop=back.scroll;
      sheet.scrollTop=back.page;
    }
  }
  function replay(index){
    const game=index<0?record():matches[index].game;
    let s=A.create(game.seed,game.first,game.rules??1,game.count);
    const frames=[s], entries=[];
    for(const action of game.actions){
      const before=s;
      s=A.apply(s,action);
      const p=s.players[before.turn];
      const charter=p.charters.length>before.players[before.turn].charters.length?p.charters.at(-1):null;
      entries.push({action,before,charter});frames.push(s);
    }
    // Only older practice attempts can inform this recap. Never include a
    // later retry when reopening a match from History.
    let attempts;
    if(s.over && !online && game.mode!=='local' && s.players.length===2){
      const at=savedGames.findIndex(m=>m?.over && sameMatch(m,game));
      if(at>=0){
        attempts=[];
        for(let i=at+1;i<savedGames.length && attempts.length<20;i++){
          const m=savedGames[i];
          if(m?.seed===game.seed && m.over && m.date<=savedGames[at].date)attempts.push(m);
        }
      }
    }
    return {game,frames,entries,current:index<0,attempts};
  }
  function review(index){
    reviewing=replay(index);
    if(sheet.classList.contains('roomHistory')){
      reviewing.returnTo={only:matchOnly,filter:matchFilter,limit:matchLimit,
        scroll:sheet.querySelector('.savedList').scrollTop,page:sheet.scrollTop};
    }
    showFrame(index<0?reviewing.entries.length:0);
  }
  const analysisButton=()=>button('analysis',icon('chart')+'Game analysis','quiet wide');
  const rewatchButton=()=>button('rewatch',icon('play')+'Watch replay','quiet');
  function exampleArt(example){
    if(example?.art==null)return '';
    const patron=example.patronArt;
    return `<span class="exampleArt" aria-hidden="true"><span class="logArt">${Art.place(example.art)}</span>
      ${patron==null?'':'<span class="logSeal">'+Art.face(patron)+'</span>'}</span>`;
  }
  function quickRead({brief},h,name){
    return `<div class="quickRead" aria-label="Game summary" data-move="${h?.move??''}"><p>${brief}</p>
      ${h?`<p class="summaryLine">${exampleArt(h.example)}<span>${h.alt?'':'<bdi>'+name+'</bdi> '}<span>${h.example.text}</span></span></p>`:''}</div>`;
  }
  function choiceGoods(amounts){
    return amounts.flatMap((n,i)=>n?[n+' '+(i===3&&n===1?'spice':i===4&&n>1?'gems':colors[i].toLowerCase())]:[]).join(' + ');
  }
  function choiceStock({hand,discounts,focus},who){
    // Keep the same columns as the player panel, including empty goods.
    const counts=(label,amounts,cls)=>`<tr class="${cls}"><th scope="row">${label}</th>
      ${join(colors,(_,i)=>`<td class="${amounts[i]?'':'zero'}">${amounts[i]??'–'}</td>`)}</tr>`;
    return `<table class="choiceStock">
      <colgroup><col>${join(colors,(_,i)=>i===focus?'<col class="focusGood">':'<col>')}</colgroup>
      <thead><tr><th scope="col"><bdi>${who}</bdi></th>
        ${join(colors,(label,i)=>`<th scope="col" aria-label="${label}">${gem(i)}</th>`)}</tr></thead>
      <tbody>${counts('Discounts',discounts,'choiceDiscounts')}${counts('Tokens',hand,'choiceHand')}</tbody>
    </table>`;
  }
  function choiceSide(side,proposed,personal){
    const {action,card:c,cost,paid}=side,kind=action.type;
    const labels=proposed?['Try buying','Try taking','Try reserving']:
      personal?['You bought','You took','You reserved']:['Bought','Took','Reserved'];
    const label=labels[kind==='buy'?0:kind==='take'?1:2];
    const image=c?card(c,false):kind==='take'?
      `<div class="choiceTokens">${price(action.take)}</div>`:
      `<div class="cardBack choiceBlind">${backArt(action.tier)}</div>`;
    const amount=c?choiceGoods(cost)||'No cost':kind==='take'?choiceGoods(action.take):'Private';
    return `<div class="choiceSide" data-action="${kind}">
      <b>${label}</b>${image}
      <span class="choiceCost">${amount}</span>
      <small>${c?'<span>'+(side.reserveOnly?'If you buy it later':'After discounts')+'</span>':''}
        ${paid?.[5]?`<span><span>${proposed?'You pay':'You spent'}</span> ${price(paid)}</span>`:''}
        ${!proposed && action.give?.some(Boolean)?`<span><span>Return</span> ${price(action.give)}</span>`:''}</small>
    </div>`;
  }
  function archivedRetry(match,seat){
    // Keep the shortcut off an archive opened over an unfinished table.
    return !match.current && (!state || state.over) && !online && match.game.mode!=='local' &&
      seat===0 && match.game.rules>1;
  }
  function turnComparison(match,h,stats=false){
    const t=window.SilRoReport.comparison(match,h);
    if(!t)return '';
    const {seat,move,heading,played,suggested}=t;
    const personal=match.game.mode!=='local'||!!online||match.game.mySeat===seat;
    const canRetry=!online && match.game.mode!=='local' && !seat && match.game.rules>1;
    const steps=[];
    if(t.buyNext)steps.push('<span>Reserve</span>');
    if(suggested?.action.give?.some(Boolean))steps.push(`<span><span>Return</span> <span>${choiceGoods(suggested.action.give)}</span></span>`);
    if(t.buyNext)steps.push('<span>Buy next turn</span>');
    const cta=stats&&!archivedRetry(match,seat)?'':canRetry?button(stats?'trymove':'retryturn '+move,icon('undo')+'Try this turn again','choiceRetry quiet wide'):
      button('viewturn '+move,icon('time')+'View position','choiceRetry quiet wide');
    return `<ul class="resultInsights${stats?' quickRead':''}" data-seat="${seat}" data-move="${move}" aria-label="Game summary">
      <li>
        <p class="choiceHeading">${heading}</p>
        ${choiceStock(t,gameNames(match.game)[seat])}
        ${t.context?`<div class="choiceContext"><b>${t.context}</b> ${t.bank||t.history?'<span>'+(t.bank||t.history)+'</span>':''}</div>`:''}
      </li>
      <li class="choiceGrid${suggested?'':' choiceOnly'}">${choiceSide(played,false,personal)}${suggested?choiceSide(suggested,true,personal):''}</li>
      <li>
        ${t.route?`<div class="choiceRoute">${card(t.route[0],false)}${icon('next')}${card(t.route[1],false)}</div>`:''}
        <p class="choiceWhy">${join(t.why,s=>'<span>'+s+'</span> ')}</p>
        ${steps.length?`<div class="choiceSteps">${steps.join(icon('next'))}</div>`:''}
        ${stats?'':`<div class="choiceNext"><b>Next game</b> <span>${t.next}</span></div>`}
        ${cta}
      </li>
    </ul>`;
  }
  function resultInsights(){
    const match=replay(-1),seat=online?view():0;
    const report=window.SilRoReport(match,seat,gameNames(match.game),ports,online?seat:undefined);
    return turnComparison(match,report.highlights[0]) || quickRead(report.summary,null,names(seat));
  }
  const lineColors=['#f2ca83','#75dace','#acb7ff','#ff9891'];
  function scoreGraph(frames,seat,move){
    // Plot each move so a paused replay can mark the exact scores even
    // halfway through a round. The horizontal labels still use rounds.
    const scores=frames.map(s=>s.players.map(p=>p.score));
    const last=scores.length-1, high=Math.max(frames[0].target,...scores[last]);
    const round=frames[Math.max(0,move-1)].round;
    const x=n=>22+298*n/last, y=v=>86-75*v/high;
    const order=scores[0].map((_,i)=>i).filter(i=>i!==seat).concat(seat);
    const ticks=[0,Math.floor(high/2),high];
    return `<svg class="scoreChart" data-move="${move}" viewBox="0 0 334 106" role="img" aria-label="Scores by round. Round ${round} highlighted.">
      ${join(ticks,n=>`<path d="M22 ${y(n)}H320" stroke="#ffffff24"/><text x="16" y="${y(n)+4}" text-anchor="end">${n}</text>`)}
      <path d="M${x(move)} 4V86" stroke="${lineColors[seat]}" stroke-dasharray="3 3" opacity=".7"/>
      ${join(order,i=>`<path d="M22 86${join(scores.slice(1),(v,n)=>v[i]===scores[n][i]?'':'H'+x(n+1)+'V'+y(v[i]))}H320" stroke="${lineColors[i]}" fill="none" opacity="${i===seat?1:.74}" stroke-width="${i===seat?2.7:2}" stroke-linejoin="round"/>
        <circle cx="${x(move)}" cy="${y(scores[move][i])}" r="${i===seat?4:3}" stroke="#102232" stroke-width="1.4" fill="${lineColors[i]}"/>`)}
      <text x="22" y="102">Start</text><text x="320" y="102" text-anchor="end">Round ${frames[last].round}</text>
      ${x(move)>72&&x(move)<240?`<text x="${x(move)}" y="102" text-anchor="middle">R${round}</text>`:''}
      </svg>`;
  }
  function afterGame(seat=reviewing.focusSeat??0,index=reviewing.focusIndex??0){
    const {game,frames}=reviewing,final=frames.at(-1);
    if(!final.over)return;
    const who=gameNames(game);
    const {stats,highlights,summary}=window.SilRoReport(reviewing,seat,who,ports,
      online&&reviewing.current?view():undefined,boardLabels);
    const h=highlights[index];
    const expanded=sheet.matches('.postGame') && sheet.querySelector('.analysisDetails')?.open;
    reviewing.focusSeat=seat;reviewing.focusIndex=index;reviewing.decision=h;
    const names=join(stats,(p,i)=>button('focusseat '+i,
      `<span style="--seat:${lineColors[i]}">${who[i]}</span><b>${p.score}</b>`,'summarySeat'+(seat===i?' chosen':'')));
    const picks=join(highlights,(choice,i)=>button('focusmove '+i,'#'+choice.move,i===index?'chosen':''));
    const notes=h?`
      <details class="analysisDetails"${expanded?' open':''}>
        <summary><span>Show details</span><span>Hide details</span>${icon('next')}</summary>
        <div class="postPicks"><h3>${index===0?'Key move':'Another move'}</h3>${picks}</div>
        <div class="lesson">
          <div class="lessonHead">${card(h.card,false)}<div>
            <small>${who[seat]} · Round ${h.round} · Move #${h.move}</small>
            ${h.alt?`<p>${h.what}</p>`:''}
            <strong>${h.route?h.route:(h.alt?'Try · ':'')+h.title}</strong>
          </div></div>
          ${h.route?line('Take',price(h.alt.take,true)):`<p>${h.gain}</p>`}
          ${h.alt?.give?line('Return',price(h.alt.give)):''}
          <p>${h.watch}</p>
          ${index===0?`<p><b>Next game</b> <span>${summary.next}</span></p>`:''}
          ${h.extra.length?`<details><summary>Where the discount helps</summary>${join(h.extra,t=>'<p>'+t+'</p>')}</details>`:''}
        </div>
        <div class="btns">${button('inspectmove','View position','quiet')}
          ${!online && game.mode!=='local' && seat===0 && !archivedRetry(reviewing,seat)?button('trymove','Retry #'+h.move,'mainBtn'):''}</div>
      </details>`:
        '';
    const back=button('backanalysis',reviewing.fromResult?'Back to results':icon('back')+'Back to replay','link');
    modal('Game analysis',`
      <div class="scoreTabs">${names}</div>
      ${h && seat===(online && reviewing.current?view():game.mySeat??0)?
        turnComparison(reviewing,h,true):quickRead(summary,h,who[seat])}
      ${scoreGraph(frames,seat,reviewing.cursor??h?.move??frames.length-1)}
      ${notes}
      <div class="watchReturn">${reviewing.fromResult?rewatchButton():back}${copyButton('review','link')}</div>
      ${reviewing.fromResult?back:''}`,'postGame');
  }
  async function copyGame(b,source){
    const match=source==='review'?reviewing:replay(typeof source==='number'?source:-1);
    const level=match.game.mode;
    const difficulty=match.game.botLevels?.map((v,i)=>gameNames(match.game)[i+1]+' '+levels[v]).join(', ')??levels[level];
    const text=window.SilRoAnalysis(match,ports,gameNames(match.game),match.game.names?'Friends':difficulty,match.frames[0].target);
    const native=window.webkit?.messageHandlers?.copyGame;
    try{
      if(native){
        if(!await native.postMessage(text)) throw Error('Clipboard unavailable');
      }else await navigator.clipboard.writeText(text);
    }catch{
      // Offline browsers may disable clipboard writes. Leave a selectable copy.
      if(!b.isConnected) return;
      modal('Copy game',`<p>Select and copy this text, then paste it into chat for coaching.</p>
        <textarea class="matchText" aria-label="Game record" readonly></textarea>
        ${button('selecttext','Select all','mainBtn wide')}`);
      const box=$('.matchText');
      box.value=text;
      box.focus(); box.select();
      return;
    }
    if(!b.isConnected) return;
    clearTimeout(b.copyTimer);
    const compact=b.classList.contains('matchTool');
    b.innerHTML=icon('check')+(compact?'':'Copied!');
    if(compact)b.setAttribute('aria-label','Copied!');
    $('#announce').textContent='Game copied. Paste it into chat for coaching.';
    b.copyTimer=setTimeout(()=>{
      b.innerHTML=icon('copy')+(compact?'':'Copy game');
      if(compact)b.setAttribute('aria-label','Copy game');
    },3000);
  }
  // Playback has its own clock. Navigating a saved deal never steps the live
  // table, schedules replies or writes a new result.
  function watchIcon(playing){
    const control=sheet.querySelector('[data-do=playback]');
    if(!control)return;
    const label=playing?'Pause':frame===reviewing.entries.length?'Rewatch':'Play';
    control.setAttribute('aria-label',label);
    control.innerHTML=playing?'<span class="pauseBars"></span>':icon('play');
  }
  function pauseWatch(){
    if(watchTimer===null)return;
    clearTimeout(watchTimer);
    watchTimer=null;
    watchIcon(false);
  }
  function playWatch(){
    clearTimeout(watchTimer);
    if(frame===reviewing.entries.length)paintFrame(0);
    watchIcon(true);
    const tick=()=>{
      if(!sheet.open || !sheet.classList.contains('recap') || document.hidden)return pauseWatch();
      paintFrame(frame+1);
      if(frame===reviewing.entries.length)return pauseWatch();
      watchTimer=setTimeout(tick,1400/watchSpeed);
    };
    watchTimer=setTimeout(tick,1400/watchSpeed);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseWatch();});
  window.addEventListener('pagehide',pauseWatch);
  sheet.addEventListener('close',()=>{if(!sheet.open)pauseWatch();});
  sheet.addEventListener('input',e=>{
    if(e.target.matches('.watchSeek'))showFrame(e.target.valueAsNumber);
  });
  sheet.addEventListener('change',e=>{
    if(!e.target.matches('.watchSpeed'))return;
    watchSpeed=Number(e.target.value);
    if(watchTimer!==null)playWatch();
  });
  function showFrame(n,inspect=false){
    pauseWatch();
    const {frames,entries}=reviewing;
    if(!sheet.matches('[open].recap')){
      modal('<span class="watchRound"></span><span class="steps"><b></b></span>',`
        <div class="watchControls" dir="ltr">
          ${button('step -1',icon('back'),'previous',true,'Previous move')}
          ${button('playback','','mainBtn',!entries.length,'Play')}
          ${button('step 1',icon('next'),'following',false,'Next move')}
          <select class="watchSpeed" aria-label="Playback speed">
            ${join([0.5,1,2,4],v=>`<option value="${v}" ${watchSpeed===v?'selected':''}>${v}×</option>`)}
          </select>
          ${frames.at(-1).over?button('stats',icon('chart')+'Stats','link',false,'Stats'):''}
        </div>
        <input class="watchSeek" type="range" min="0" max="${entries.length}" dir="ltr" aria-label="Jump to move">
        <div class="watchFrame"></div>`,'recap');
    }
    paintFrame(n,inspect);
    watchIcon(false);
  }
  function paintFrame(n,inspect=false){
    const {game,frames,entries,current}=reviewing;
    frame=n;
    const s=frames[n], who=gameNames(game);
    const actor=n?entries[n-1].before.turn:-1;
    sheet.querySelector('.watchRound').textContent=inspect?'Before move #'+(n+1):'Round '+(n?frames[n-1].round:s.round);
    sheet.querySelector('.steps b').textContent='Move '+n+' / '+entries.length;
    sheet.querySelector('.watchSeek').value=n;
    for(const [cls,pos] of [['previous',n-1],['following',n+1]]){
      const el=sheet.querySelector('.watchControls .'+cls);
      el.dataset.do='step '+pos;
      el.disabled=!frames[pos];
    }
    const text=n?moveText(entries[n-1],false,who[entries[n-1].before.turn]):'Opening deal';
    const viewer=online&&current?view():game.mode==='local'?(game.mySeat??s.turn):0;
    const {bonus}=s.players[viewer]??s.players[s.turn];
    const options=join(s.charters,c=>`<div class="${patronMet(c,bonus)?'met':''}">${c.name} · ${c.points}${discountCards(c.cost,bonus)}</div>`);
    const people=join(s.players,(p,i)=>{
      const held=p.reserved.map(c=>c.blind && (i!==(online&&current?view():game.mode==='local'?-1:0))?'Private · '+roman[c.tier]:ports[c.art]+gem(c.bonus)).join(', ');
      return `<div class="recPlayer"><b>${who[i]} · ${p.score}</b><span>Tokens ${sum(p.tokens)?price(p.tokens):'–'}</span><span>Discounts ${sum(p.bonus)?discountCards(p.bonus):'–'}</span>${held?'<small>Reserved · '+held+'</small>':''}</div>`;
    });
    const practice=!online && game.mode!=='local' && s.turn===0 && !s.over && (!current || n<entries.length);
    const analyze=!online && game.mode!=='local' && n>0 && entries[n-1].before.turn===0;
    // Keep the controls mounted so dragging the timeline, keyboard focus and
    // the user's scroll position survive frame changes.
    sheet.querySelector('.watchFrame').innerHTML=`
      <div class="watchScores">${join(s.players,(p,i)=>`<div class="${actor===i?'moving':''}" style="--seat:${lineColors[i]}"><span>${who[i]}</span><b>${p.score}</b></div>`)}</div>
      <div class="recMove">${costBadge(s.rules)}${s.rules===1?'Earlier patron rules · ':''}${s.target!==A.TARGET?'Goal '+s.target+' · ':''}${text}</div>
      <div class="recGoals">${options}</div>
      <div class="recCards">${marketHeaders}${join([2,1,0],t=>join(s.rows[t],c=>card(c,false)))}</div>
      <div class="recBank">Bank ${price(s.bank)}</div>
      ${people}
      <div class="btns">${button('history','History','link')}${copyButton('review')}${!current || frames.at(-1).over ?button('export','Export','quiet'):''}</div>
      ${frames.at(-1).over?analysisButton():''}
      ${practice?button('branch','Play from here','mainBtn wide'):''}
      ${analyze?button('analyze',icon('hint')+'Coach this move','mainBtn wide'):''}`;
  }
  function branch(){
    archive();
    close();
    const {game}=reviewing;
    loadMoves(game,game.actions.slice(0,frame));
    take=zero(); cover=false; clearTimeout(timer);
    save();refresh();
  }
  function exportGame(){
    const {game,frames,entries,current}=reviewing;
    if(current && !frames.at(-1).over) return;
    const report={format:'SilRo 1',rules:game.rules??1,colors,locations:ports,players:gameNames(game),mode:game.mode,botLevels:game.botLevels,
      seed:game.seed,firstPlayer:game.first,target:frames[0].target,turns:frames.map((s,n)=>({
        move:n,playedBy:n?entries[n-1].before.turn:null,action:n?entries[n-1].action:null,
        round:s.round,bank:s.bank,marketByTier:s.rows,patrons:s.charters,players:s.players,
        deckSizes:s.decks.map(d=>d.length),next:s.over?null:s.turn,winner:s.winner,winners:s.winners
      }))};
    const json=JSON.stringify(report);
    const share=window.webkit?.messageHandlers?.shareGame;
    if(share) return share.postMessage(json);
    downloadFile(new File([json],'SilRo-'+game.seed+'.json',{type:'application/json'}));
  }
  function downloadFile(file){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(file);
    a.download=file.name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  function simpleExample(example,refs,opening,cue){
    const wrap=body=>'<details class="simpleExample"><summary>Simple example</summary>'+body+'</details>';
    const turns=(actions,move)=>join(actions,(a,i)=>line('Turn '+(i+1),
      a.take?'<span>Take</span>'+price(a.take,true):move(a))+(a.give?line('Return',price(a.give)):''));
    const condition='<small>Assume the card and goods stay available.</small>';
    // Keep a lesson's own route intact, including any intermediate purchases.
    if(cue?.sequence) return wrap(turns(cue.sequence,a=>'Buy '+cue.cards.find(x=>x.id===a.id).spot)+condition);
    if(cue?.steps?.length>1 && !cue.detour){
      return wrap(turns(cue.steps)+line('Turn '+(cue.steps.length+1),'Buy '+(cue.focus?.spot || cue.target))+condition);
    }
    if(!example) return '';
    const {card:c,steps,paid,silk,gap,cheaper,charter,score}=example;
    const target=refs[c.art];
    let lines='';
    if(steps){
      lines=turns(steps,()=>'<span>'+opening+'</span>'+(silk?' + '+gem(5):''));
      const reserved=steps[0].type==='reserve' && steps[0].id===c.id;
      lines+=line('Turn '+(steps.length+1),'Buy '+(reserved?'reserved '+colors[c.bonus]+' #'+(me().reserved.length+1):target));
      lines+=line('You pay',sum(paid)?price(paid):'Nothing');
      lines+=condition;
    }else if(gap){
      lines=line(target,price(example.missing));
      if(example.wild) lines+=line('Wild in hand',price([0,0,0,0,0,example.wild]));
      lines+=line('Still needed',count(gap,'token'));
    }else if(charter || c.points){
      const earned=[me().score,c.points];
      if(charter) earned.push(charter.points);
      lines=line(target,award(c.points))+(charter?line(charter.name,award(charter.points)):'')+
        line('Points','<bdi dir="ltr">'+earned.join(' + ')+' = '+score+'</bdi>');
    }else{
      const color=c.bonus;
      lines=line('Buy '+target,'+ '+gem(color));
      if(cheaper){
        const due=cheaper.cost[color]-me().bonus[color];
        lines+=line(refs[cheaper.art],'<bdi dir="ltr">'+due+' '+gem(color)+' → '+(due-1)+' '+gem(color)+'</bdi>');
      }else{
        lines+=line('Discount',discountCards(me().bonus.map((n,i)=>i===color?n+1:0)));
      }
    }
    return wrap(lines);
  }
  function hint(){
    if(!active()) return;
    const refs=boardLabels(state);
    // Keep the example a learning exercise. Four-player move advice uses
    // the reply search even when the lesson explored another route.
    const lesson=currentLesson();
    const search=state.rules>=6 && state.players.length===4;
    const plan=bot.plan(state,refs,search?undefined:lesson?.action,true);
    const cue=search || (lesson?.action && JSON.stringify(lesson.action)!==JSON.stringify(plan.action))?null:lesson;
    const {action}=plan;
    suggestion=action;
    const c=find(state,action.id);
    const labels={buy:'Buy '+refs[c?.art],reserve:'Reserve '+refs[c?.art],take:'Take goods',blind:'Reserve tier '+roman[action.tier]+' blind',pass:'Pass this turn'};
    const example=simpleExample(plan.example,refs,labels[action.type],cue);
    modal('Move hint',`${search?'':phaseFocus(state,cue)}<div class="tip"><h3>${labels[action.type]}</h3>${c?card(c,false):''}
      ${action.take?line('Take',price(action.take)):''}${action.give?line('Return',price(action.give)):''}
      ${action.type==='buy'?line('You pay',sum(A.payment(me(),c))?price(A.payment(me(),c)):'Nothing'):''}
      ${cue?.action?'':explainMove(plan)}</div>
      ${example}
      <div class="btns">${button('preview','Show on board','quiet')}${button('playhint','Play move','mainBtn')}</div>
      ${local()?'':coachSwitch(coaching,'togglecoach')}`);
  }
  function discardPractice(){
    if(!practiceMenu || practiceMenu.hidden || !state || state.over) return;
    try {
      // A newer table started in another tab must survive this confirmation.
      const legacy=legacyKey(store), old=localStorage.getItem(legacy);
      if((localStorage.getItem(store)??old)!==savedTable){
        modal('Game changed','<p>Reload to see your latest game.</p>');
        return;
      }
      // Don't let migration restore a discarded table on the next visit.
      if(old!==null && old!==savedTable) localStorage.setItem(store,'null');
      else {
        if(old!==null) localStorage.removeItem(legacy);
        localStorage.removeItem(store);
      }
    } catch {
      if(savedTable!==null){
        modal('Couldn’t discard game','<p>Check your browser storage and try again.</p>');
        return;
      }
    }
    quickDefaults??=practiceDefaults();
    savedTable=state=pending=suggestion=caution=null;
    history=[]; priorities=[]; take=zero(); give=zero();
    mode='standard'; botLevels=null; cover=false;
    showPracticeMenu(true);
  }
  function showPracticeMenu(fromGame=false){
    // Stop the opening deal and any pending bot turn before leaving the board.
    clearTimeout(timer);
    reactions?.reset();
    SilRoDeal.clear(); SilRoPay.clear(); silenceAudio();
    dealing=false;
    close();
    const table=$('.shell');
    table.hidden=true;
    delete table.dataset.players;
    for(const part of table.querySelectorAll('header,main section'))part.replaceChildren();
    $('#announce').textContent='';
    const running=state && !state.over;
    // Browsing the fan never shuffles or reads a live deck.
    const cards=[[3,4],[5,2],[0,1],[15,3],[63,0]];
    practiceMenu.innerHTML=`<div class="menuTools">
        <button type="button" data-do="matches" title="Match history" aria-label="Match history">${icon('time')}</button>
        <button type="button" data-do="rules" title="How to play" aria-label="How to play">${icon('help')}</button>
        <button type="button" class="menuCosts" data-do="newcosts" role="switch" aria-label="New card costs" aria-checked="${newCosts}" title="New prices and points. Same rules.">
          <span>New card costs</span><span class="compactLabel">New costs</span><span class="switch" aria-hidden="true">${newCosts?'On':'Off'}</span>
        </button>
        ${lang.select()}
      </div>
      <div class="menuContent">
        <h1 id="menuTitle">${Art.camel}<span data-brand translate="no">${lang.brand}</span></h1>
        <div class="menuFan" aria-hidden="true" dir="ltr">${join(cards,([art,good])=>
          `<span class="menuCard">${Art.place(art)}<i>${gem(good)}</i></span>`)}</div>
        <div class="menuChoices">
          <div class="menuActions">
            ${running?button('resume',icon('play')+'<span>Continue</span><small>Round '+state.round+costBadge(state.rules)+'</small>','menuPrimary')+
              `<button type="button" data-do="discard-game" class="discardGame" aria-label="Discard game" title="Discard game">${icon('trash')}</button>`:''}
            ${button('new',icon('plus')+'Start new game',running?'menuSecondary':'menuPrimary')}
            <div class="quickGame" role="group" aria-label="Quick game">
              <span class="quickTitle"><span class="botFace" aria-hidden="true">${Art.face(Art.botFace('standard'))}</span>Quick game</span>
              <div class="quickSizes">
                ${join([[2,'1 bot'],[3,'2 bots'],[4,'3 bots']],([players,label])=>button('quick '+players,label,'quickChoice',false,
                  'Quick game · '+label+' · Standard'))}
              </div>
            </div>
            <div class="friendChoices" role="group" aria-label="Play with friends">
              <span class="quickTitle"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="7.5" r="3.7"/><path d="M2 20v-1a7 6 0 0 1 14 0v1H2Zm14-16a3.7 3.7 0 0 1 0 7.2M18 13.5q4 1.4 4 6.5h-3"/></svg>Play with friends</span>
              <div class="quickSizes">
                <a class="quickChoice friendLink" href="${friends('create')}" rel="noreferrer">Create room</a>
                <a class="quickChoice friendLink" href="${friends('join')}" rel="noreferrer">Join room</a>
              </div>
            </div>
          </div>
        </div>
      </div>
      <footer class="menuFoot"><a href="/#arcade">Explore the arcade</a>${button('feedback','Feedback','link feedbackLink')}${window.webkit?.messageHandlers?.haptic ?
        '<a href="https://lifegameproject.com/silro/privacy.html">Privacy</a>' : ''}</footer>`;
    practiceMenu.hidden=false;
    Art.bindFan(practiceMenu.querySelector('.menuFan'));
    lang.paint(practiceMenu);
    if(fromGame)practiceMenu.querySelector('.menuPrimary').focus({preventScroll:true});
  }
  function lineupOptions(lineup){
    return `<div class="lineup">${join(lineup,(level,j)=>{
      const seat=j+1, envoy=envoyIndex(settings.level,seat,lineup);
      const shah=rivalIndex(settings.level,seat,lineup,'shah');
      const label=envoy?`<span class="envoy" lang="zh-Hant">${envoys[envoy]}</span> <span>${envoyNames[envoy]}</span>`:
        shah?`<span class="shahName" lang="fa" dir="rtl" translate="no">${shahs[shah]}</span> <span>${shahNames[shah]}</span>`:'Player '+(seat+1);
      return `<label><b>${label}</b><span class="botLevel"><select data-bot-seat="${seat}" translate="no">
        ${join(difficulties,v=>`<option value="${v}"${level===v?' selected':''}>${lang.tr(levels[v])}</option>`)}
      </select>${Art.rank(level,true)}${icon('next')}</span></label>`;
    })}</div>`;
  }
  document.addEventListener('change',e=>{
    if(!e.target.closest('.gameOptions') || !settings?.botLevels)return;
    if(e.target.matches('select[data-bot-seat]')){
      const seat=Number(e.target.dataset.botSeat);
      settings.botLevels[seat-1]=e.target.value;
      newGame();
      sheet.querySelector(`[data-bot-seat="${seat}"]`)?.focus({preventScroll:true});
    }else if(e.target.matches('[data-locale]'))newGame();
  });
  function newGame(){
    const {level,first,players,botLevels:lineup}=settings;
    const starters=seats(level,players,lineup).map(name=>players>2?name.replace('Player ','P'):name);
    function opponent(v){
      const title=Art.rank(v)||`<b>${levels[v]}</b>`;
      return button('level '+v,portrait(Art.botFace(v))+title+(level===v?icon('check'):''),level===v?'picked':'');
    }
    function starter(name, i){
      const envoy=i<players && envoyIndex(level,i,lineup);
      const shah=i<players && rivalIndex(level,i,lineup,'shah');
      const reading=envoyNames[envoy] || shahNames[shah];
      return button('first '+i,envoy?`<em class="envoy" lang="zh-Hant">${name}</em>`:shah?`<span class="shahName" lang="fa" dir="rtl" translate="no">${name}</span>`:name,
        (first??players)===i?'picked':'',false,reading?name+' · '+lang.tr(reading):undefined);
    }
    const scroll=sheet.querySelector('.gameOptions')?.scrollTop || 0;
    modal('New game',`<div class="gameOptions">
      <div class="setupLink">${smallTitle('Players')}${newCosts?costBadge(A.CROSSROADS):''}${lang.select()}</div>
      <div class="seg">${join([2,3,4],n=>button('players '+n,n+' players',players===n?'picked':''))}</div>
      ${players>2?`<div class="botSwitch" role="group" aria-label="Play against">
        <button type="button" data-do="allbots" aria-pressed="${!lineup}">All bots</button>
        <button type="button" data-do="mix" aria-pressed="${!!lineup}">Each bot</button>
      </div>`:smallTitle('Play against')}
      ${lineup?lineupOptions(lineup):`<div class="choices">${join(difficulties,opponent)}</div>`}
      ${smallTitle('First turn')}<div class="seg starters">${join([...starters,'Random'],starter)}</div>
      ${coachSwitch(settings.coach,'setcoach',level)}</div>
      ${button('start','Start game','mainBtn wide')}`,'setup');
    SilRoPicker.mount(sheet);
    sheet.querySelector('.gameOptions').scrollTop=scroll;
  }
  function rematchControls(){
    const {ready,names:players}=online;
    const mine=ready.includes(view());
    const people=players.map((_,seat)=>seat).filter(i=>!roomLevel(i));
    const list=people.filter(seat=>ready.includes(seat)!==mine)
      .map(i=>'<bdi translate="no">'+players[i]+'</bdi>').join(', ');
    const status=ready.length?`<div class="waitingLine"><b>${ready.length} / ${people.length}</b>
      <span><span>${mine?'Waiting for':'Ready to play'}</span> · ${list}</span></div>`:'';
    return status+(mine?button('cancelAgain','Cancel request','quiet wide'):
      button('again',ready.length?'Accept rematch':'Rematch','mainBtn wide'));
  }
  function result(){
    const winner=state.winner;
    const title=winner===-1?(state.winners.length===state.players.length?'A draw':state.winners.map(names).join(' & ')+' tie'):winner===view()&&(!local()||online)?'You won!':names(winner)+' wins';
    const high=Math.max(...state.players.map(p=>p.score));
    modal(title,`<p>Round ${state.round} · ${state.players.filter(p=>p.score===high).length>1?'Ties favor fewer purchased cards.':'Final scores'}${costBadge(state.rules)}</p>
      ${join(state.players,(p,i)=>line(names(i)+' · '+count(p.bought.length,'card')+' · '+count(p.charters.length,'patron'),award(p.score)))}
      ${resultInsights()}
      ${online?'<section aria-live="polite" class="rematch">'+rematchControls()+'</section>':
        button('again',local()?'Play again':'Rematch','mainBtn wide')}
      <div class="btns resultWatch">${rewatchButton()}${button('analysis',icon('chart')+'Stats','quiet')}</div>
      <div class="postBottom">${button('review -1','Final board','link')}${copyButton('now','link')}</div>
      <div class="postBottom">${button('matches',icon('time')+'Match history','link')}${button('feedback','Feedback','link feedbackLink')}${online?button('room','Room options','link'):menuReturn('link')}</div>
      ${online?menuReturn('link wide menuReturn'):''}`,'gameResult');
  }
  function roomMenu(){
    const host=online.host??0, mine=view()===host;
    const others=online.names.some((_,i)=>i!==view() && !online.levels?.[i]);
    function role(i){
      if(roomLevel(i))return levels[roomLevel(i)]+' bot';
      if(i===host)return 'Host';
      if(mine)return button('makehost '+i,'Make host','link roomPromote');
      return i===view()?'You':'Guest';
    }
    modal('Your room',`<p>Playing as <b>${names(view())}</b>. Reopen this link in the same browser to return to your seat. Rooms expire after 24 hours without a move.</p>
      ${join(online.names,(_,i)=>line('<bdi translate="no">'+names(i)+'</bdi>',role(i)))}
      ${highlightSwitch()}
      ${button('close','Back to table','mainBtn wide')}
      ${button('history','Game history','quiet wide')}
      ${button('roomhome','Back to lobby','link wide')}
      ${!mine||others?button('depart','Leave room','link wide'):''}
      ${mine?button('endroom','Close room for everyone','link wide'):''}`,'roomMenu');
  }
  function boardSettings(){
    modal('Settings',`
      ${!online&&!local()?button('hint',icon('hint')+'<span>Get a hint</span>'+icon('next'),'wide getHint',!active(),'Get a hint'):''}
      ${highlightSwitch()}
      ${!local()?coachSwitch(coaching,'togglecoach')+talkSwitch():''}
      ${hasBots() && reactions?reactions.botSwitch():''}
      ${button('close','Back to game','mainBtn wide')}`,'boardSettings');
  }
  function rules(){
    modal('How to play',`
      <p>When anyone reaches <b>${state?.target??A.TARGET} points</b> or more, finish the round so everyone gets the same number of turns. High score wins. Fewer purchased cards break a tie. Players still tied share the win.</p>
      <div class="flow"><span>Take goods</span> → <span>Buy cards</span> → <span>Win patrons</span></div>
      <div class="goodsKey">${join(colors,(label,i)=>`<span>${gem(i)}${i===5?'Silk · wild':label}</span>`)}</div>
      ${smallTitle('Choose one action per turn')}
      <p><b>Take goods.</b> Take one token of each of three different colors. If fewer colors remain, take one of each. Or tap one stack twice for a pair when it has at least four tokens. Tap a selected pair to clear it. Return any excess above ten tokens. <span>With 8 tokens you can take just 2 different colors. With 9 you can take just 1 token.</span></p>
      <p><b>Buy a card.</b> B‑II means column B, level II. The price is at the bottom. The symbol at the top right gives a permanent discount of one in that color. The top left number is its score. Cards with a green check are affordable.</p>
      <p><b>Reserve.</b> Set aside a face-up card or draw privately from a tier deck. Take one silk token if available. It can pay for any one good. Hold up to three cards. Tap your reserve to buy one later.</p>
      ${smallTitle('Patrons')}
      <p>Every patron is worth <b>3 points</b>. Own 4 cards in each of two shown colors or 3 cards in each of three. Tokens and reservations don’t count.</p>
      <p>${patronRule()} Keep your cards.</p>
      ${online?smallTitle('With friends')+'<p>The first player is chosen at random. Only you can see your blind draws during play.</p>':''}
      ${button('close',practiceMenu&&!practiceMenu.hidden?'Back':'Back to game','mainBtn wide')}`,'gameRules');
  }
  document.addEventListener('click',event=>{
    // Keep the board visible if Safari restores this page from its back cache.
    if(event.target.closest('.friendLink')){sheet.close();return;}
    const b=event.target.closest('button[data-do]');
    if(!b || b.disabled || (dealing && b.closest('main')) || cover && b.dataset.do!=='ready') return;
    if(b.dataset.do==='feedback'){
      if(b.closest('.gameResult') && state?.over) {
        SilRoFeedback.open({rules:state.rules, players:state.players.length, mode:online?'friends':botLevels?'mixed':mode,
          match:{seed:state.seed, first:state.first, actions:history.map(h=>h.action)}});
      } else if(online) {
        SilRoFeedback.open({rules:online.rules, players:online.names.length>=2?online.names.length:null, mode:'friends'});
      } else {
        SilRoFeedback.open({rules:newCosts?A.CROSSROADS:A.RULES, players:null, mode:'menu'});
      }
      return;
    }
    if(b.dataset.do==='portrait'||event.target.closest('#home .editableFace')){changePortrait();return;}
    const wallet=event.target.closest('#home .column.color5');
    const [op,id]=(wallet&&active()?'wallet':b.dataset.do).split(' '), i=Number(id);
    buzz('select');
    if(silkMode && !['cancel','card','chip','wallet','sound','close'].includes(op) && !(op==='stats'&&i===view()&&silkMode==='buy')){
      clearSilk();renderBank();
    }
    switch(op){
      case 'close': close(); break;
      case 'phase': phaseGuide(); break;
      case 'settings': boardSettings();break;
      case 'newcosts': toggleCosts(b);break;
      case 'highlights':
        applyHighlights(!highlightsOn);
        try { localStorage.setItem(highlightKey,highlightsOn?'on':'off'); } catch {}
        break;
      case 'sound':
        soundOn=!soundOn;
        try { localStorage.setItem(soundKey,soundOn?'on':'off'); } catch {}
        b.innerHTML=icon(soundOn?'sound':'mute');
        b.setAttribute('aria-label',soundLabel());
        if(soundOn){ prepareBotAudio(); tokenSound(); }
        else {
          silenceAudio();
          mediaPlayback(false);
          nativeSound?.postMessage('mute');
        }
        break;
      case 'ready': cover=false; close(); render(replacement()); break;
      case 'chip': choose(i);break;
      case 'wallet': silk('buy');break;
      case 'cancel': take=zero(); clearSilk(); renderBank(); break;
      case 'take': {
        if(!active()) break;
        const action=selectedTake();
        if(action?.give) confirmMove(action);
        else if(action) submit(action);
        break;
      }
      case 'give': {
        const total=me().tokens[i]+(pending.take?.[i]||(!pending.take && i===5 && state.bank[5]?1:0));
        const max=sum(A.discards(state,pending)[0]);
        give[i]=give[i]===total || sum(give)===max ? 0 : give[i]+1;
        returns(); break;
      }
      case 'resetgive': give=zero(); returns(); break;
      case 'return': confirmMove({...pending,give});break;
      case 'card': {
        const c=find(state,id);
        if(!c)break;
        const buy=silkMode==='buy' && canSpendSilk(c);
        const reserve=silkMode==='reserve' && canReserveSilk() && state.rows[c.tier-1].includes(c);
        if(silkMode){clearSilk();renderBank();}
        if(buy || reserve)submit({type:buy?'buy':'reserve',id});else inspect(c);
        break;
      }
      case 'buy': case 'reserve': submit({type:op,id});break;
      case 'deck': blind(i); break;
      case 'blind': submit({type:'blind',tier:i});break;
      case 'pass': submit({type:'pass'});break;
      case 'claim':
        if(active() && patronTurn?.state===state && patronTurn.options.some(c=>c.id===id)){
          const {action}=patronTurn;
          patronTurn=null;
          play({...action,patron:id});
        }
        break;
      case 'route': route(i); break;
      case 'stats':
        if(id!==undefined)stats(i);
        else{
          reviewing.fromResult=false;
          reviewing.backFrame=frame;
          reviewing.cursor=frame;
          afterGame();
        }
        break;
      case 'matches':
        // Older versions stored the final board separately until a rematch.
        if(!online && state?.over)archive();
        moves(true);break;
      case 'history': {
        const back=sheet.matches('.recap[open]')?reviewing?.returnTo:null;
        moves(back?.only,back);break;
      }
      case 'filter': matchFilter=id;matchLimit=20;redrawMatches(b.dataset.do);break;
      case 'star': toggleStar(i);break;
      case 'backup': backupHistory();break;
      case 'restore': $('#restoreFile').click();break;
      case 'copyMatch': copyGame(b,i);break;
      case 'moreMatches': {
        const scroll=sheet.querySelector('.savedList').scrollTop;
        matchLimit+=20;
        redrawMatches('moreMatches',scroll);break;
      }
      case 'talk':
        talkOn=!talkOn;
        try { localStorage.setItem(talkKey,talkOn?'on':'off'); } catch {}
        renderLog();
        if(sheet.classList.contains('boardSettings'))boardSettings();else moves();
        sheet.querySelector('[data-do=talk]').focus({preventScroll:true});
        break;
      case 'review': review(i);break;
      case 'rewatch':
        if(!sheet.classList.contains('postGame'))reviewing={...replay(-1),focusSeat:online?view():0};
        showFrame(0);
        playWatch();
        break;
      case 'playback': if(watchTimer===null)playWatch();else pauseWatch();break;
      case 'analysis':
        if(!sheet.classList.contains('recap')){
          if(!state?.over)return;
          reviewing={...replay(-1),fromResult:true,focusSeat:online?view():0};
        }else{
          reviewing.backFrame=frame;
          reviewing.cursor=undefined;
        }
        afterGame();break;
      case 'focusseat': afterGame(i,0);break;
      case 'focusmove': reviewing.cursor=undefined;afterGame(reviewing.focusSeat,i);break;
      case 'retryturn': case 'viewturn': {
        const seat=online?view():0;
        if(!state?.over || !sheet.matches('.gameResult[open]') || !Number.isInteger(i) ||
          history[i-1]?.seat!==seat)break;
        reviewing={...replay(-1),focusSeat:seat};
        if(op==='viewturn')showFrame(i-1,true);
        else if(!online && !local() && state.rules>1){frame=i-1;branch();}
        break;
      }
      case 'inspectmove': showFrame(reviewing.decision.move-1,true);break;
      case 'trymove':
        if(online||reviewing.game.mode==='local'||reviewing.focusSeat!==0)return;
        frame=reviewing.decision.move-1;branch();break;
      case 'backanalysis': if(reviewing.fromResult)result();else showFrame(reviewing.backFrame);break;
      case 'step': showFrame(i);break;
      case 'analyze': {
        const entry=reviewing.entries[frame-1];
        reviewMove(entry.before,entry.action,reviewing.game.mode);
        break;
      }
      case 'retry': frame--; branch(); break;
      case 'copy': copyGame(b,id);break;
      case 'selecttext': $('.matchText').focus(); $('.matchText').select(); break;
      case 'branch': branch();break;
      case 'export': exportGame();break;
      case 'undo': undo();break;
      case 'lesson': strategy();break;
      case 'example': quiz();break;
      case 'cautionhint': cautionHint();break;
      case 'answer': quiz(i);break;
      case 'hint': hint();break;
      case 'priority':
        if(!prioritiesList.includes(id) || !practiceFocus()?.ask) break;
        priorities.push({ply:state.ply,kind:id});
        save(); renderLog(); announce(); break;
      case 'togglecoach':
        setCoach(!coaching); suggestion=null;
        if(sheet.classList.contains('boardSettings')){
          $('header .hint').classList.toggle('coaching',coaching);
          renderLog();
          boardSettings();
          sheet.querySelector('[data-do=togglecoach]').focus({preventScroll:true});
        }else{close();render();}
        $('#announce').textContent=coaching?'Practice hints on. Tap a question to try it.':'Practice hints off.';
        break;
      case 'usemine': if(caution?.state===state) play(caution.action); break;
      case 'usecoach': if(caution?.state===state) submit(caution.fix); break;
      case 'preview': take=suggestion.take?.slice() || zero(); close();render();break;
      case 'playhint': confirmMove(suggestion); suggestion=null;break;
      case 'discard-game':
        if(practiceMenu && !practiceMenu.hidden && state && !state.over){
          modal('Discard game?',`<p>Only this unfinished game will be deleted.</p>
            <div class="btns">${button('cancel-discard','Cancel','quiet')}${button('confirm-discard','Discard','mainBtn')}</div>`,'discardPrompt');
        }
        break;
      case 'cancel-discard': close(); break;
      case 'confirm-discard': discardPractice(); break;
      case 'resume':
        cover=local() && !!history.length && !state.over;
        refresh();break;
      case 'quick':
        if(![2,3,4].includes(i))break;
        quickDefaults??=practiceDefaults();
        start('standard',i);break;
      case 'new': {
        if(practiceMenu.hidden){showPracticeMenu(true);break;}
        const prior=quickDefaults??practiceDefaults();
        settings={level:prior.level,botLevels:prior.botLevels?.slice(),coach:coaching,players:prior.players};
        newGame(); break;
      }
      case 'players':
        if(settings.botLevels){
          settings.custom={...settings.custom,...settings.botLevels};
          if(i===2){
            settings.level=settings.botLevels[0];
            settings.botLevels=null;
          }else settings.botLevels=Array.from({length:i-1},(_,j)=>settings.custom[j]??settings.level);
        }
        settings.players=i; settings.first=undefined;newGame();break;
      case 'allbots':
        if(!settings.botLevels)break;
        settings.custom={...settings.custom,...settings.botLevels};
        settings.botLevels=null;
        newGame();break;
      case 'mix':
        if(settings.botLevels)break;
        settings.botLevels=Array.from({length:settings.players-1},(_,j)=>settings.custom?.[j]??settings.level);
        newGame();break;
      case 'setcoach': settings.coach=!settings.coach; newGame(); break;
      case 'level': settings.custom=null;settings.botLevels=null;settings.level=id;newGame();break;
      case 'first': settings.first=i===settings.players?undefined:i;newGame();break;
      case 'start': quickDefaults=null;
        if(settings.level!=='local') setCoach(settings.coach);
        start(settings.level,settings.players,settings.first,settings.botLevels);break;
      case 'again':
        if(online) online.send('again',true);
        else start(mode,state.players.length,undefined,botLevels,A.isCrossroads(state.rules)?state.rules:A.RULES);
        break;
      case 'cancelAgain': online.send('again',false);break;
      case 'room': roomMenu();break;
      case 'makehost':
        if(!sheet.matches('.roomMenu'))roomMenu();
        online.send('host',i);break;
      case 'depart': online.send('depart');break;
      case 'endroom': online.send('leave');break;
      case 'roomhome': online.send('home');break;
      case 'rules': rules();break;
      case 'result': result();break;
    }
  });
  sheet.addEventListener('cancel',e=>{if(cover) e.preventDefault();});
  sheet.addEventListener('click',e=>{
    if(e.target!==sheet || cover) return;
    const r=sheet.getBoundingClientRect();
    if(e.clientX<r.left || e.clientY<r.top || e.clientX>r.right || e.clientY>r.bottom) close();
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && !sheet.open && state && !$('.shell').hidden){take=zero();clearSilk();renderBank();}
  });
  if(online){
    online.mount(showOnlineGame,prepareBotAudio,moves,saveArchived);
    return;
  }
  practiceMenu.id='practiceMenu';
  practiceMenu.setAttribute('role','main');
  practiceMenu.setAttribute('aria-labelledby','menuTitle');
  $('.shell').before(practiceMenu);
  if(!restore()){
    // A failed replay can leave partial state. Never offer it as a saved match.
    state=null; history=[]; mode='standard'; botLevels=null;
  }
  showPracticeMenu();
})();
