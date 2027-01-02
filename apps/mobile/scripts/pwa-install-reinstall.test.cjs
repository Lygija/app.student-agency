const test=typeof globalThis.test==='function'?globalThis.test:require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(require('node:path').join(__dirname,'pwa/install.js'),'utf8');
function page({state={},standalone=false,android=true,path='/app.student-agency/'}={}){
 const nodes=[],events={},timers=[];
 class El{constructor(){this.children=[];this.removed=false;this.hidden=false;}append(...xs){this.children.push(...xs);}remove(){this.removed=true;}setAttribute(){}addEventListener(e,fn){this[e]=fn;}}
 let saved=JSON.stringify(state);
 const context={navigator:{userAgent:android?'Mozilla Android Chrome/133':'iPhone Safari',standalone,maxTouchPoints:1},matchMedia:()=>({matches:false}),
 localStorage:{getItem:()=>saved,setItem:(k,v)=>{saved=v;}},location:{pathname:path},document:{visibilityState:'visible',head:new El,body:{append:x=>nodes.push(x)},createElement:()=>new El,addEventListener(){}},
 window:{addEventListener:(e,fn)=>{events[e]=fn;}},setTimeout:f=>timers.push(f),setInterval(){},Date};
 vm.runInNewContext(src,context);
 const event=()=>events.beforeinstallprompt?.({preventDefault(){},prompt:async()=>{},userChoice:Promise.resolve({outcome:'accepted'})});
 return {event,tick:()=>timers.forEach(f=>f()),shown:()=>nodes.some(x=>x.id==='sa-install-offer'&&!x.removed),dismiss:()=>nodes.find(x=>x.id==='sa-install-offer'&&!x.removed)?.children[2].children.find(x=>x.id==='sa-install-dismiss').click(),order:()=>nodes.find(x=>x.id==='sa-install-offer'&&!x.removed)?.children[2].children.map(x=>x.id),events,saved:()=>JSON.parse(saved)};
}
test('Android uninstall retaining old install marker allows fresh eligibility event',()=>{const p=page({state:{installed:true}});p.event();assert.equal(p.shown(),false);p.tick();assert.equal(p.shown(),true);});
test('Android previous install marker without native eligibility event stays quiet',()=>{const p=page({state:{installed:true}});p.tick();assert.equal(p.shown(),false);});
test('Android standalone never prompts even if event is dispatched',()=>{const p=page({standalone:true,state:{installed:true}});p.event();p.tick();assert.equal(p.shown(),false);});
test('old dismissal does not suppress a new open; dismiss still hides current visit',()=>{const p=page({state:{dismissedAt:Date.now()}});p.event();p.tick();assert.equal(p.shown(),true);p.dismiss();assert.equal(p.shown(),false);p.event();p.tick();assert.equal(p.shown(),false);});
test('fresh browser still shows only on home after delay',()=>{const p=page();p.event();assert.equal(p.shown(),false);p.tick();assert.equal(p.shown(),true);const c=page({path:'/app.student-agency/vita/'});c.event();c.tick();assert.equal(c.shown(),false);});
test('iOS instructions and previous marker suppression unchanged',()=>{const p=page({android:false});p.tick();assert.equal(p.shown(),true);const q=page({android:false,state:{installed:true}});q.tick();assert.equal(q.shown(),false);});
test('no clearing preserved local data or marker on initialization',()=>{const state={installed:true,extra:'keep'};const p=page({state});assert.deepEqual(p.saved(),state);});

test('primary install action precedes dismiss cross',()=>{const p=page();p.event();p.tick();assert.deepEqual(p.order(),['sa-install-primary','sa-install-dismiss']);});
