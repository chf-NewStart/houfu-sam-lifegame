// Personal portraits are a browser preference. A table publishes only the
// chosen integer, never a photo, nickname history or local settings.
(() => {
  'use strict';
  const key='silro-portrait', valid=id=>Number.isInteger(id)&&id>=0&&id<29;
  let preference;
  try{
    const id=JSON.parse(localStorage.getItem(key));
    if(valid(id))preference=id;
  }catch{}
  function remember(id){
    if(!valid(id))return;
    preference=id;
    try{localStorage.setItem(key,String(id));}catch{}
  }
  // Reserve bot portraits and explicit human choices before assigning defaults.
  // With two matching preferences the earlier seat keeps its choice.
  function seats(count,bots=[],choices=[]){
    const automated=bots.map((level,i)=>Art.botFace(level,bots.slice(0,i)));
    const used=new Set(automated);
    const humans=Array.from({length:count-bots.length},(_,i)=>{
      const id=choices[i];
      if(!valid(id)||used.has(id))return null;
      used.add(id);
      return id;
    });
    const defaults=[15,17,16,18].filter(id=>!used.has(id));
    return [...humans.map(id=>id??defaults.shift()),...automated];
  }
  SilRoText.add({
    'Choose a portrait':['选择头像','تصویرت را انتخاب کن','اختر صورتك','เลือกรูปประจำตัว','Elige tu retrato','Portre seç'],
    'Portrait':['头像','تصویر','صورة','รูป','Retrato','Portre']
  });
  function choose(current,taken,commit){
    const menu=document.createElement('dialog');
    menu.className='avatarChoice';
    menu.setAttribute('aria-labelledby','avatarTitle');
    menu.innerHTML='<button type="button" aria-label="Close" class="close">'+Art.icon('close')+
      '</button><h2 id="avatarTitle">Choose a portrait</h2><div class="portraitGrid"></div>';
    const grid=menu.querySelector('.portraitGrid');
    for(let id=0;id<29;id++){
      const button=document.createElement('button');
      button.type='button';
      button.dataset.portrait=id;
      button.disabled=taken.includes(id);
      button.setAttribute('aria-label',SilRoText.tr('Portrait')+' '+(id+1));
      button.setAttribute('aria-pressed',current===id);
      button.innerHTML=Art.face(id);
      button.onclick=()=>{
        menu.close();
        commit(id);
      };
      grid.append(button);
    }
    menu.querySelector('.close').onclick=()=>menu.close();
    menu.onclick=e=>{
      if(e.target!==menu)return;
      const box=menu.getBoundingClientRect();
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)menu.close();
    };
    menu.onclose=()=>menu.remove();
    document.body.append(menu);
    SilRoText.paint(menu);
    menu.showModal();
  }
  window.SilRoAvatar={get preference(){return preference;},remember,seats,choose};
})();
