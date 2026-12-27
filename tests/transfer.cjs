'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const source = name => readFileSync(join(__dirname,'..',name),'utf8');
const script = new vm.Script(source('src/transfer.js'));
const old='https://gully-rush-india.netlify.app', host='https://raj-sense.github.io', base=host+'/gully-rush/';
const garage='gully-rush-60', driver='gully-rush-driver-100', street='gully-streets-200';
const save={
  [garage]:{ride:'bike',variant:'splendor',city:'Bengaluru',route:'sol55',mute:false,
    laps:{sol55:56.14,'cup-sea':53.2},lengths:{sol55:5603,'cup-sea':5428}},
  [driver]:{credits:1234,finishes:12,levels:[1,2,0,2,3],driver:0,tunes:[{paint:4,engine:3,tyres:1,exhaust:2}],
    day:20342,week:2906,minuteBest:51.11,dayBest:121.77,cup:[66,112,0],weather:'Rain'},
  [street]:{arcade:[true,false,true,false,false],preferred:1,level:2,badges:[true,true,false,false]},
  'gully-quick-1000':{day:20342,streak:3,bests:[3411,0,0]},
  'gully-cup-posts-1000':{week:2906,times:{blr:5632}},
  'gully-board-times-v100':{week:2906,times:{'2906/sol55/track':{
    route:'sol55',cs:5614,penalty:0,ride:'bike',variant:'splendor',weather:'Rain',traffic:'Normal',event:0,kind:'track'}}}
};
function page(url,data={},opener=null){
  const storage=new Map(Object.entries(data).map(([key,value])=>[key,JSON.stringify(value)]));
  const handlers={}, elements={}, posted=[], nodes=[];
  const browser={
    location:Object.assign(new URL(url),{replace:u=>browser.redirect=u,reload:()=>browser.reload=true}),
    history:{replaceState:(_,unused,u)=>{browser.location.href=new URL(u,browser.location).href}},
    document:{
      getElementById:id=>elements[id]??={hidden:true},
      createElement:tag=>{
        const node={tag,style:{},setAttribute(){},append(){},showModal(){},close(){},remove(){},click(){}};
        nodes.push(node);return node;
      },
      body:{append(){}}
    },
    localStorage:{
      getItem:k=>storage.get(k)??null,
      setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)
    },
    addEventListener:(name,fn)=>handlers[name]=fn,
    removeEventListener:name=>delete handlers[name],
    postMessage:(data,origin)=>posted.push({data,origin}),
    open:u=>{browser.openURL=u;return browser.popup},
    setTimeout(){},clearTimeout(){},opener,URL,Blob,
    receive:(source,origin,data)=>handlers.message?.({source,origin,data}),
    start(){script.runInNewContext(browser);return browser},
    result:()=>Object.fromEntries([...storage].map(([k,v])=>[k,JSON.parse(v)])),
    elements,posted,nodes
  };
  browser.window=browser;return browser;
}

for(const path of ['', 'race/', 'blr/', 'kol/', 'mum/', 'del/', 'blr/index.html','del']){
  const tags='?src=yokily&v=1000#beat=sol55.5603.6000.bike.splendor';
  const canonical=path.replace('index.html','').replace(/^del$/,'del/');
  const visitor=page(old+'/'+path+tags,{'gully-guest-v100':'private'}).start();
  assert.equal(visitor.redirect,base+canonical+tags);
}
assert.equal(page(old+'//other.example/').start().redirect,base);
const invalid=page(old+'/',{[driver]:{credits:-1}}).start();
assert(!invalid.redirect && invalid.elements.move.hidden);
const blocked=page(old+'/');blocked.localStorage.getItem=()=>{throw Error()};
assert(!blocked.start().redirect);

function connect(existing={}){
  const data=structuredClone(save);
  data[driver].unknown='private';
  data['gully-board-times-v100'].times['2906/sol55/track'].group='private';
  for(const key of ['gully-guest-v100','gully-crew-200','gully-plate-200','gully-pre-restore-200','metrics','extra'])
    data[key]='private';
  const from=page(old+'/kol/?src=test#quick',data).start();
  assert(!from.redirect);assert(!from.elements.move.hidden);
  const to=page(base+'kol/?src=test#gully-transfer#quick',existing,from);
  from.popup=to;from.elements.move.onclick();
  assert.equal(from.openURL,to.location.href);
  assert.equal(from.elements.play.href,base+'kol/?src=test#quick');
  to.start();assert.equal(to.location.href,base+'kol/?src=test#quick');
  assert.equal(from.posted[0].origin,old);
  const request=from.posted[0].data;
  from.receive({},host,request);from.receive(to,host+'.example',request);
  assert.equal(to.posted.length,0);
  from.receive(to,host,request);from.receive(to,host,request);
  assert.equal(to.posted.length,1);assert.equal(to.posted[0].origin,host);
  const payload=to.posted[0].data;
  assert(!JSON.stringify(payload).includes('private'));
  assert.deepEqual(JSON.parse(payload.text).data,save);
  to.receive({},old,payload);to.receive(from,old+'.example',payload);
  assert.deepEqual(to.result(),existing);
  assert.deepEqual(from.result(),data);
  return {to,from,payload};
}
{
  const {to,from,payload}=connect();
  to.location.hash=''; // Quick Play has already consumed the incoming fragment.
  to.receive(from,old,payload);
  assert.deepEqual(to.result(),save);assert(to.reload);
  assert.equal(to.location.href,base+'kol/?src=test#quick');
  assert.equal(to.opener,null);
}
{
  const existing={[driver]:{credits:999},unrelated:71};
  const {to,from,payload}=connect(existing);
  to.receive(from,old,payload);
  assert.deepEqual(to.result(),existing);
  to.nodes.find(el=>el.textContent==='Cancel').onclick();
  assert.deepEqual(to.result(),existing);
}
{
  const {to,from,payload}=connect({[driver]:{credits:999}});
  to.receive(from,old,payload);
  to.localStorage.setItem(driver,JSON.stringify({credits:321}));
  to.nodes.find(el=>el.textContent==='Replace and reload').onclick();
  assert.deepEqual(to.result(),{[driver]:{credits:321}});
}
{
  const {to,from,payload}=connect();
  const put=to.localStorage.setItem;
  to.localStorage.setItem=(k,v)=>{if(k===street)throw Error('quota');put(k,v)};
  to.receive(from,old,payload);assert.deepEqual(to.result(),{});
}
for(const text of ['{','x'.repeat(70000),JSON.stringify({format:'gully-rush-v1',data:{...save,secret:'abc'}})]){
  const {to,from,payload}=connect();
  to.receive(from,old,{...payload,text});assert.deepEqual(to.result(),{});
}
{
  const {to,from,payload}=connect({[driver]:{credits:999}});
  to.location.hash='';
  to.receive(from,old,payload);
  to.nodes.find(el=>el.textContent==='Download current save first').onclick();
  assert(!to.reload);
  to.nodes.filter(el=>el.textContent==='Replace and reload').at(-1).onclick();
  assert.equal(to.location.href,base+'kol/?src=test#quick');
  assert(to.reload);assert.deepEqual(to.result(),save);
}
async function filesAndWorker(){
  const retiring=page(old+'/kol/?src=test#quick',save);
  const deleted=[];let unregistered=false;
  retiring.caches={keys:async()=>['gully-rush-offline-01','another-app'],delete:async name=>deleted.push(name)};
  retiring.navigator={serviceWorker:{getRegistration:async()=>({scope:old+'/',active:{scriptURL:old+'/sw.js'},unregister:async()=>{unregistered=true}})}};
  retiring.start();await new Promise(done=>setImmediate(done));
  assert.deepEqual(deleted,['gully-rush-offline-01']);assert(unregistered);
  assert.deepEqual(retiring.result(),save);assert(!retiring.redirect);
  assert.equal(retiring.elements.play.href,base+'kol/?src=test#quick');
  const to=page(base).start();
  to.RushTransfer.open();
  const picker=to.nodes.find(el=>el.tag==='input');
  picker.files=[new Blob([JSON.stringify({format:'gully-rush-v1',data:save})])];
  await picker.onchange();
  assert.deepEqual(to.result(),{});
  to.nodes.find(el=>el.textContent==='Import and reload').onclick();
  assert.deepEqual(to.result(),save);
  const events={}, cached=new Response('offline');
  let retired=false, online=true, releases=['another-site','gully-rush-offline-01'];
  const worker={
    location:new URL(old+'/sw.js'),
    registration:{unregister:()=>{retired=true}},
    addEventListener:(name,fn)=>events[name]=fn,
    caches:{keys:()=>releases,open:key=>{
      assert.equal(key,'gully-rush-offline-01');
      return {match:url=>url===old+'/kol/'?cached:null};
    }},
    URL,Response,fetch:()=>{if(!online)throw Error();return new Response('live')}
  };
  worker.self=worker;vm.runInNewContext(source('legacy/sw.js'),worker);
  const fire=(type,path)=>new Promise(resolve=>{
    events[type]({request:{url:old+path,headers:new Headers(),method:'GET',mode:'navigate'},
      waitUntil:resolve,respondWith:resolve});resolve(null);
  });
  await fire('activate');assert(!retired);
  assert.equal(await (await fire('fetch','/kol/?src=s')).text(),'live');
  online=false;
  assert.equal(await fire('fetch','/kol/?src=s'),cached);
  assert.equal(await fire('fetch','/.netlify/functions/boards'),null);
  releases=['another-site'];await fire('activate');assert(retired);
  console.log('PASS: deep links, origin and popup checks, local saves, conflicts, rollback, files and offline retirement');
}
filesAndWorker().catch(error=>{console.error(error);process.exitCode=1});
