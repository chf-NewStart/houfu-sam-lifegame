// Localize the view only. Deck IDs, moves, replays and the analysis interchange
// format stay identical across languages and across all seats in a room.
(() => {
  'use strict';
  const languages = {en:'English', zh:'简体中文', fa:'فارسی', ar:'العربية', th:'ไทย', es:'Español', tr:'Türkçe'};
  const codes = Object.keys(languages);
  const key = 'silro-language';
  const preferred = navigator.language || 'en';
  let saved;
  try { saved = localStorage.getItem(key); } catch {}
  const incoming = new URLSearchParams(location.search).get('lang');
  const language = [incoming,saved,preferred.split('-')[0],'en'].find(k=>codes.includes(k));
  let index = codes.indexOf(language)-1;
  const messages = new Map(), patterns = [], handlers = [];
  const names = new Map();
  let namePattern, depth = 0;
  function add(entries, rules=[], fallback) {
    for (const [s,values] of Object.entries(entries)) messages.set(s,values);
    patterns.push(...rules);
    if (fallback) handlers.push(fallback);
  }
  function vocabulary(lines) {
    for (const line of lines.trim().split('\n')) {
      const [en,...values] = line.trim().split('|');
      if (values.length !== 6) throw new Error('Check language table for '+en);
      names.set(en,values);
    }
    // Match longer place names before individual goods. Token counts may
    // abut a name, but single names must never match part of another word.
    namePattern = new RegExp('(^|[^A-Za-z])('+Array.from(names.keys()).sort((a,b)=>b.length-a.length).join('|')+')(?![A-Za-z])','g');
  }
  function terms(s) {
    s=s.replace(/\breserved (Porcelain|Tea|Gem|Spices|Glass) #(\d+)/g,(_,good,n)=>tr('Reserved')+' '+tr(good)+' #'+n);
    s=s.replace(/\bLv ([123])\b/g,(_,n)=>tr('Tier '+'I'.repeat(Number(n))));
    return namePattern?s.replace(namePattern,(_,gap,word)=>gap+names.get(word)[index]):s;
  }
  function tr(value) {
    if (index<0 || typeof value!=='string' || !value || depth>5) return value;
    const s=value.trim();
    if (!s || !/[a-zA-Z]/.test(s)) return value;
    const exact = messages.get(s)?.[index] ?? names.get(s)?.[index];
    if (exact!=null) return value.replace(s,()=>exact);
    let result;
    depth++;
    try {
      for (const [match,...variants] of patterns) {
        match.lastIndex=0;
        if (variants[index]!=null && match.test(s)) {
          match.lastIndex=0;
          result=s.replace(match,variants[index]);
          if (result!==s) break;
        }
      }
      if (!result || result===s) for (const resolve of handlers) {
        result=resolve(s,tr,index);
        if (result && result!==s) break;
      }
      if ((!result || result===s) && s.includes(' · ')) result=s.split(' · ').map(tr).join(' · ');
    } finally { depth--; }
    return value.replace(s,()=>terms(result||s));
  }
  const select = () => `<label class="languagePicker" translate="no" dir="ltr">
    <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.3" ry="9.5"/><path d="M2.5 12h19"/></svg>
    <span>${codes[index+1].toUpperCase()}</span>
    <select aria-label="${tr('Language')}" data-locale>${codes.map(c=>`<option lang="${c}" dir="auto" value="${c}"${c===codes[index+1]?' selected':''}>${languages[c]}</option>`).join('')}</select>
  </label>`;

  // Remember originals only on live nodes, so a language change never has
  // to restart a deal, dismiss a dialog or replay a player's move.
  const originals=new WeakMap();
  function localize(node, attr) {
    const value=attr?node.getAttribute(attr):node.data;
    if (!value) return;
    const fields=originals.get(node);
    const prev=fields?.[attr];
    const source=prev?.shown===value?prev.source:value;
    if (!/[a-zA-Z]/.test(source)) return;
    if (!attr && window.SilRoRoom?.names?.includes(source.trim()) &&
        node.parentElement?.closest('.identity,strong,.playerName,.speaker')) return;
    const shown=tr(source);
    if (shown===value) return;
    const record=fields||{};
    record[attr]={source,shown};
    originals.set(node,record);
    if (attr) node.setAttribute(attr,shown);
    else node.data=shown;
  }
  const attrs=['aria-label','title','placeholder'];
  const ignore='script,style,textarea,svg:not(.scoreChart),option,[translate="no"],.roomName,.artwork,.portrait';
  function paint(node) {
    if (node.nodeType===3) { localize(node,''); return; }
    if (node.nodeType!==1 || node.matches(ignore)) return;
    for (const attr of attrs) if (node.hasAttribute(attr)) localize(node,attr);
    for (let child=node.firstChild;child;child=child.nextSibling) paint(child);
  }
  function setLanguage(code,save) {
    if (!codes.includes(code)) return;
    index=codes.indexOf(code)-1;
    if (save) try { localStorage.setItem(key,code); } catch {}
    document.documentElement.style.setProperty('--history-label',JSON.stringify(tr('History')+' ›'));
    document.documentElement.lang=code==='zh'?'zh-Hans':code;
    document.documentElement.dir=code==='fa'||code==='ar'?'rtl':'ltr';
    const brand=code==='zh'?(/^zh-(Hant|TW|HK|MO)\b/i.test(preferred)?'絲路':'丝路'):'SilRo';
    document.title=code==='en'?(document.querySelector('#lobby')?'SilRo · Play with friends':'SilRo · Silk Road Strategy Game'):
      code==='zh'?brand+' · SilRo':'SilRo · '+tr('Silk Road trade');
    document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content',brand);
    document.querySelectorAll('[data-brand]').forEach(el=>{ el.textContent=brand; });
    document.querySelectorAll('[data-locale]').forEach(el=>{
      el.value=code;
      el.previousElementSibling.textContent=code.toUpperCase();
      el.setAttribute('aria-label',tr('Language'));
    });
    paint(document.body);
  }
  const observer=new MutationObserver(changes=>{
    if(index<0)return;
    for(const m of changes){
      if(m.target.nodeType===1 && m.target.closest(ignore))continue;
      if (m.type==='childList') for(const node of m.addedNodes) paint(node);
      else if (m.type==='attributes') localize(m.target,m.attributeName);
      else if (m.type==='characterData') localize(m.target,'');
    }
  });
  function start(){
    setLanguage(language,!!incoming);
    observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:attrs,characterData:true});
    document.addEventListener('change',event=>{
      if (!event.target.matches('select[data-locale]')) return;
      setLanguage(event.target.value,true);
      // A shared link can set the first language. A later choice should win
      // on reload without disturbing the room fragment or the Back button.
      const url=new URL(location.href);
      if (url.searchParams.has('lang') && /^https?:$/.test(url.protocol)) {
        url.searchParams.set('lang',codes[index+1]);
        history.replaceState(history.state,'',url);
      }
    });
    document.addEventListener('click',event=>{
      const link=event.target.closest('.friendLink');
      if (link) {
        const destination=new URL(link.href);
        destination.searchParams.set('lang',codes[index+1]);
        link.href=destination.href;
      }
    },true);
  }
  window.SilRoText={add,vocabulary,select,start,tr,paint,
    get code(){return codes[index+1]},
    get brand(){return document.querySelector('meta[name="apple-mobile-web-app-title"]')?.content||'SilRo'}};
})();
