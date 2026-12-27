// Runs before the race boots. No saves in URLs, network requests or logs.
// Only these checked game fields can leave the old origin or enter storage.
(() => {
  'use strict';
  if (typeof location === 'undefined' || typeof window === 'undefined') return;
  const old = 'https://gully-rush-india.netlify.app', host = 'https://raj-sense.github.io';
  const base = host + '/gully-rush/', marker = '#gully-transfer', limit = 65536;
  const garage = 'gully-rush-60', driver = 'gully-rush-driver-100', street = 'gully-streets-200';
  const keys = [garage, driver, street, 'gully-quick-1000', 'gully-cup-posts-1000', 'gully-board-times-v100'];
  const routes = 'bridge cooke sol55 bsf double east fly hebbal south north west airport hosur nice full satellite sapa concept square marine sea outer-del gate ring-del kol-north kol-saltlake howrah kol-vip kol-newtown kol-south cup-sea cup-delhi'.split(' ');
  const rides = ['car','bike','scooter','auto','erickshaw','bus'];
  const variants = ['sport','delivery','electric','rapido','splendor'];
  const weather = ['Clear','Dusk','Rain','Fog'];
  const integer = (n, max) => Number.isSafeInteger(n) && n >= 0 && n <= max;
  const time = n => Number.isFinite(n) && n >= 0 && n < 18000;
  const object = v => v && typeof v === 'object' && !Array.isArray(v);
  function clean(k,v) {
    if (!object(v)) return;
    if (k === garage) {
      const laps={}, lengths={}, out={laps,lengths};
      for (const id of routes) {
        const t=v.laps?.[id], d=v.lengths?.[id];
        if (integer(d,999999) && d>=100 && time(t) && t>=d/140) { laps[id]=t; lengths[id]=d }
      }
      if (routes.includes(v.route)) out.route=v.route;
      if (rides.includes(v.ride)) out.ride=v.ride;
      if (variants.includes(v.variant)) out.variant=v.variant;
      if (['Bengaluru','Mumbai','Delhi','Kolkata'].includes(v.city)) out.city=v.city;
      if (typeof v.mute==='boolean') out.mute=v.mute;
      if (out.ride || out.route || Object.keys(laps).length) return out;
    }
    if (k === driver && integer(v.credits,9999999)) {
      const out={credits:v.credits};
      for(const [field,max] of [['finishes',999999],['driver',4],['day',1000000],['week',1000000]])
        if(integer(v[field],max)) out[field]=v[field];
      if(weather.includes(v.weather)) out.weather=v.weather;
      for(const field of ['minuteBest','dayBest']) if(time(v[field])) out[field]=v[field];
      if(Array.isArray(v.levels)) out.levels=v.levels.slice(0,5).map(n=>integer(n,3)?n:0);
      if(Array.isArray(v.cup)) out.cup=v.cup.slice(0,3).map(n=>time(n)?n:0);
      if(Array.isArray(v.tunes)) out.tunes=v.tunes.slice(0,10).map(t=>{
        const tune={paint:integer(t?.paint,9)?t.paint:0};
        for(const id of ['engine','tyres','exhaust']) tune[id]=integer(t?.[id],3)?t[id]:0;
        return tune;
      });
      return out;
    }
    if (k === street && integer(v.level,4)) {
      const flags=(list,n)=>Array.from({length:n},(_,i)=>list?.[i]===true);
      return {level:v.level,preferred:integer(v.preferred,4)?v.preferred:0,
        arcade:flags(v.arcade,5), badges:flags(v.badges,4)};
    }
    if (k==='gully-quick-1000' && integer(v.day,1000000) && integer(v.streak,1000000)
        && Array.isArray(v.bests) && v.bests.length===3 && v.bests.every(n=>integer(n,1800000))) {
      return {day:v.day,streak:v.streak,bests:v.bests};
    }
    if (!integer(v.week,1000000) || !object(v.times)) return;
    const times={}, week=v.week;
    if (k==='gully-cup-posts-1000') {
      for(const city of ['blr','kol','mum','del']){
        const n=v.times[city];
        if(integer(n,5999)&&n>0)times[city]=n;
      }
    } else if (k==='gully-board-times-v100') {
      for(const [index,row] of Object.entries(v.times).slice(-80)){
        if(!object(row))continue;
        const {route,cs,penalty,ride,variant,weather:sky,traffic,event,kind}=row;
        if(!routes.includes(route)||!integer(cs,1800000)||cs===0||!integer(penalty,18000)
          ||!rides.includes(ride)||!variants.includes(variant)||!weather.includes(sky)
          ||!['Light','Normal','Heavy'].includes(traffic)||!integer(event,1000000)
          ||!['track','minute','weekly','daily'].includes(kind))continue;
        const suffix=kind==='daily'||kind==='minute'?event:'';
        if(index===week+'/'+route+'/track'||index===week+'/'+route+'/'+kind+suffix)
          times[index]={route,cs,penalty,ride,variant,weather:sky,traffic,event,kind};
      }
    }
    if (Object.keys(times).length) return {week,times};
  }
  function snapshot(){
    const data={};
    let skipped=false;
    for(const key of keys){
      const raw=localStorage.getItem(key);
      if(raw===null)continue;
      try{if(raw.length<=limit)data[key]=clean(key,JSON.parse(raw))}catch{}
      if(!data[key]){skipped=true;delete data[key]}
    }
    return {data,skipped};
  }
  const encode=data=>JSON.stringify({format:'gully-rush-v1',data});
  function decode(text){
    if(typeof text!=='string'||text.length>limit) throw Error();
    const {format,data}=JSON.parse(text);
    if(format!=='gully-rush-v1'||!object(data)||!Object.keys(data).length)throw Error();
    const out={};
    for(const [key,value] of Object.entries(data)){
      if(!keys.includes(key)||!(out[key]=clean(key,value)))throw Error();
    }
    return out;
  }
  function download(data){
    const a=document.createElement('a');
    a.download='gully-rush-progress.json';
    a.href=URL.createObjectURL(new Blob([encode(data)],{type:'application/json'}));
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  const summary=data=>[
    data[driver]&&data[driver].credits.toLocaleString('en-IN')+' credits',
    data[garage]&&Object.keys(data[garage].laps).length+' track best'+(Object.keys(data[garage].laps).length===1?'':'s'),
    data[street]&&data[street].level+' bosses',
    data[keys[3]]&&'Quick Play',data[keys[4]]&&'City Cup',data[keys[5]]&&'local board times'
  ].filter(Boolean).join(' · ');

  function movePage(){
    const code=/^\/(race|kol|blr|del|mum)(?:\/index\.html|\/)?$/.exec(location.pathname)?.[1];
    const url=base+(code?code+'/':'')+location.search;
    const target=url+location.hash;
    const get=id=>document.getElementById(id);
    get('play').href=target;
    const note=msg=>{get('status').textContent=msg};
    let state;
    try { state=snapshot() }
    catch {return note('Browser storage is blocked. Allow storage here to copy progress, or play without importing.') }
    const {data,skipped}=state;
    if(!Object.keys(data).length){
      if(!skipped) return location.replace(target);
      return note('We couldn’t read this save. The original stays here. You can still play on the new site.');
    }
    note(summary(data)+(skipped?' · Some records could not be copied.':''));
    const move=get('move'),backup=get('backup');
    get('play').textContent='Play without copying';
    move.hidden=backup.hidden=get('details').hidden=false;
    backup.onclick=()=>download(data);
    move.onclick=()=>{
      let popup;
      try {popup=window.open(url+marker+location.hash,'_blank')} catch {}
      const retry=()=>note('Couldn’t connect. Download your progress file, then import it from the new game’s profile.');
      if(!popup)return retry();
      move.disabled=true;
      const timer=setTimeout(()=>{stop();retry()},20000);
      function stop(){
        clearTimeout(timer);window.removeEventListener('message',send);move.disabled=false;
      }
      function send(e){
        if(e.origin!==host || e.source!==popup || e.data!=='gully-ready-v1')return;
        stop();
        popup.postMessage({type:'gully-copy-v1',text:encode(data)},host);
        note('Check the new tab to finish. Your original progress stays here.');
      }
      window.addEventListener('message',send);
    };
  }
  function modal(title, detail){
    const panel=document.createElement('dialog');
    const add=(tag,text)=>{
      const el=document.createElement(tag);el.textContent=text;panel.append(el);return el;
    };
    panel.setAttribute('aria-label',title);
    Object.assign(panel.style,{background:'#132345',color:'white',font:'600 16px/1.4 system-ui',
      width:'min(90vw,400px)',maxHeight:'85vh',padding:'22px',border:'2px solid #49658e',
      borderRadius:'16px',overflow:'auto',textAlign:'left',margin:'auto',pointerEvents:'auto'});
    add('strong',title).style.fontSize='22px';
    add('p',detail).style.margin='12px 0';
    panel.onclose=()=>panel.remove();
    document.body.append(panel);panel.showModal();
    return (label,fn,primary=false)=>{
      const b=add('button',label);
      Object.assign(b.style,{width:'100%',background:primary?'#ffcb36':'#2c4469',padding:'12px',
        marginTop:'8px',color:primary?'#142548':'white',borderRadius:'8px',font:'700 16px system-ui'});
      b.onclick=()=>{panel.close();fn?.()};
    };
  }
  function problem(message){
    modal('Progress not imported',message)('Back to game');
  }
  function review(text,fromPopup,confirmAgain=false){
    let data, original;
    try { data=decode(text) }
    catch {return problem('Choose a valid Gully Rush progress file from the old site.')}
    const fields=Object.keys(data);
    try {original=fields.map(k=>localStorage.getItem(k))}
    catch {return problem('Allow browser storage and try again.')}
    function apply(){
      let written=0;
      try {
        if(fields.some((k,i)=>localStorage.getItem(k)!==original[i]))
          return problem('Progress changed in another tab. Please check your latest save before importing.');
        for(const key of fields){
          localStorage.setItem(key,JSON.stringify(data[key]));written++;
        }
      } catch {
        try{
          while(written){
            const i=--written;
            if(original[i]===null)localStorage.removeItem(fields[i]);
            else localStorage.setItem(fields[i],original[i]);
          }
        }catch{return problem('Couldn’t finish or undo the import. Keep your original file and free some browser space.')}
        return problem('Your previous progress is unchanged. Allow storage or free some browser space.');
      }
      // Quick Play and other invitation handlers consume the fragment on boot.
      // Restore the original challenge for the reload that reads the copied save.
      if(fromPopup)history.replaceState(history.state,'',originalPath);
      location.reload();
    }
    const conflict=original.some(v=>v!==null);
    if(fromPopup&&!conflict&&!confirmAgain)return apply();
    const action=modal(conflict?'Replace existing progress?':'Import progress?',
      summary(data)+(conflict?'. This replaces matching records on this device, including any better scores in them.':'. Your game will reload.'));
    action(conflict?'Replace and reload':'Import and reload',apply,true);
    if(conflict)action('Download current save first',()=>{
      try{const previous=snapshot().data;if(!Object.keys(previous).length)throw Error();
        download(previous);review(text,fromPopup,true)}
      catch{problem('Unable to download this save. No progress was replaced.')}
    });
    action('Cancel');
  }
  function open(){
    const picker=document.createElement('input');
    picker.type='file';picker.accept='.json,application/json';
    picker.onchange=async()=>{
      const file=picker.files[0];if(!file)return;
      try{if(file.size>limit)throw Error();review(await file.text(),false)}
      catch{problem('Choose a Gully Rush progress file smaller than 64 KB.')}
    };
    picker.click();
  }
  if(location.origin===old){
    if(document.getElementById('move')){
      // Retire only the old Gully Rush caches after the move page and script
      // have both loaded. Leave progress, private recordings and other apps alone.
      const leave = async () => {
        try {
          const names = await caches.keys();
          await Promise.all(names.filter(k=>k.startsWith('gully-rush-offline-')).map(k=>caches.delete(k)));
          const reg = await navigator.serviceWorker?.getRegistration('/');
          if (reg && reg.scope===old+'/' &&
              [reg.active,reg.waiting,reg.installing].some(w=>w?.scriptURL===old+'/sw.js'))
            await reg.unregister();
        } catch { /* Retry at the next successful navigation. */ }
      };
      if(typeof caches==='undefined')movePage();
      else {
        // Never hold up an invitation when browser storage is blocked.
        Promise.race([leave(),new Promise(done=>setTimeout(done,1200))]).then(movePage);
      }
    }
    return;
  }
  window.RushTransfer=Object.freeze({open});
  if(location.origin!==host || !location.pathname.startsWith('/gully-rush/') ||
     !(location.hash===marker || location.hash.startsWith(marker+'#')))return;
  const originalPath=location.pathname+location.search+location.hash.slice(marker.length);
  history.replaceState(history.state,'',originalPath);
  const source=window.opener;
  if(!source)return;
  function ready(fn){
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fn,{once:true});
    else fn();
  }
  function receive(e){
    if(e.origin!==old||e.source!==source||e.data?.type!=='gully-copy-v1')return;
    window.removeEventListener('message',receive);
    clearTimeout(timer);
    window.opener=null;
    ready(()=>review(e.data.text,true));
  }
  const timer=setTimeout(()=>window.removeEventListener('message',receive),30000);
  window.addEventListener('message',receive);
  source.postMessage('gully-ready-v1',old);
})();
