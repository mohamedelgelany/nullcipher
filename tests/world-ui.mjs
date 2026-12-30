/* Lightweight UI handler regression harness. No real browser required. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {load} from './load.mjs';
const CC=load(['util','caesar','playfair','hill','des','rsa','aes','hash','world','origins','finale','city']);
CC.views={};CC.ui={esc:CC.util.escapeHtml,toast(){}};
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:v=>({width:String(v).length*30})}, {get:(obj,k)=>obj[k]??(()=>{}),set:(obj,k,v)=>(obj[k]=v,true)});
class Classes{
 constructor(initial=[]){this.s=new Set(initial)}
 contains(k){return this.s.has(k)}
 add(...keys){keys.forEach(k=>this.s.add(k))}
 remove(...keys){keys.forEach(k=>this.s.delete(k))}
}
const events={}; let frames=[];let persisted=new Map();let fakeRendererFailed=false;let renderCount=0;
class El{
 constructor(root,id=''){this.root=root;this.id=id;this.events={};this.classList=new Classes();this.style={};this.attrs={};this.hidden=false;this.value='';this.textContent='';this.dataset={};this.width=200;this.height=200;}
 set innerHTML(v){this.markup=v;this.root?.parse(v);}
 get innerHTML(){return this.markup||'';}
 addEventListener(k,h){this.events[k]=h;}
 event(k,e={}){return this.events[k]?.(e);}
 setAttribute(k,v){this.attrs[k]=v;}
 focus(){document.activeElement=this;}
 getContext(){return ctx;}
 toDataURL(){return 'data:image/png;base64,TEST';}
 querySelectorAll(s){if(s==='.cw-choice')return this.root.choices;return [];}
}
class Root extends El {
 constructor(){super(null);this.root=this;this.els=new Map();this.choices=[];this.classList=new Classes(['active']);this.progress=new El(this,'progress');}
 parse(v){for(const match of v.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*\bid="([^"]+)"[^>]*)>/gi)){
   const [,tag,attrs,id]=match,el=new El(this,id);el.tagName=tag.toUpperCase();el.value=attrs.match(/\bvalue="([^"]*)"/)?.[1]||'';el.hidden=/\bhidden\b/.test(attrs);this.els.set(id,el);
  }
  if(v.includes('data-cw-choice=')){this.choices=Array.from(v.matchAll(/data-cw-choice="(\d+)"/g),m=>{const el=new El(this);el.dataset.cwChoice=m[1];return el;});}
 }
 querySelector(s){if(s==='.cw-progress-track')return this.progress;if(!s.startsWith('#'))return null;return this.els.get(s.slice(1))||null;}
 querySelectorAll(){return [];}
}
globalThis.window=globalThis;globalThis.matchMedia=()=>({matches:false});
globalThis.addEventListener=(k,h)=>events[k]=h;globalThis.document={hidden:false,activeElement:null,addEventListener(){}};
globalThis.MutationObserver=class{observe(){}};
globalThis.localStorage={getItem:k=>persisted.get(k)??null,setItem:(k,v)=>{persisted.set(k,v)}};
globalThis.requestAnimationFrame=fn=>{frames.push(fn);return frames.length};globalThis.cancelAnimationFrame=()=>{};
CC.WorldRenderer={Renderer:class{constructor(){if(fakeRendererFailed)throw new Error('fake unavailability');}draw(){renderCount++;}}};
(0,eval)(fs.readFileSync(new URL('../js/ui/world.js',import.meta.url),'utf8'));
const root=new Root(); CC.views.world(root);const $=id=>root.querySelector('#'+id);
const click=(data,el=new El(root))=>{el.dataset=data;root.event('click',{target:{closest:()=>el}});return el;};
assert.equal($('cw-count').textContent,'0 / 7');
assert($('cw-stations').innerHTML.includes('LAB 07'));
frames.shift()(1000);assert.equal(renderCount,1);
click({cwStation:'hill'});assert.equal($('cw-interact').hidden,false);assert.match($('cw-interact').textContent,/Hill/);
$('cw-interact').event('click');assert.equal($('cw-dialog').hidden,false);assert.match($('cw-output').innerHTML,/POH/);
$('cw-input').value='ACT';$('cw-run').event('click');assert.match($('cw-output').innerHTML,/POH/);
click({cwChoice:'0'});assert.match($('cw-feedback').textContent,/Not quite/);
click({cwChoice:'2'});assert.match($('cw-feedback').textContent,/Mission complete/);assert.equal($('cw-count').textContent,'1 / 7');assert.deepEqual(JSON.parse(persisted.get("nullcipher-world-progress-v1")),['hill']);
$('cw-close').event('click');assert.equal($('cw-dialog').hidden,true);
click({cwStation:'aes'});$('cw-interact').event('click');assert.match($('cw-output').innerHTML,/69C4E0D86A7B0430D8CDB78070B4C55A/);
$('cw-input').value='bad';$('cw-run').event('click');assert.match($('cw-output').innerHTML,/hexadecimal/);
$('cw-defaults').event('click');assert.match($('cw-output').innerHTML,/69C4E0D8/);
$('cw-close').event('click');$('cw-reset').event('click');assert.equal($('cw-count').textContent,'0 / 7');
console.log('PASS  3D mission and experiment UI: jump, enter, real output, incorrect/correct answer, persistence, reset and validation');
fakeRendererFailed=true;const root2=new Root();CC.views.world(root2);
assert.equal(root2.querySelector('#cw-fallback').hidden,false);
const el=new El(root2);el.dataset={cwStation:'hash'};root2.event('click',{target:{closest:()=>el}});
assert.equal(root2.querySelector('#cw-dialog').hidden,false);assert.match(root2.querySelector('#cw-output').innerHTML,/BA7816BF/);
console.log('PASS  WebGL-unavailable fallback opens working lab experiments');
fakeRendererFailed=false;
persisted.clear();const root3=new Root();CC.views.world(root3);const q=id=>root3.querySelector('#'+id);
const press=data=>{const b=new El(root3);b.dataset=data;root3.event('click',{target:{closest:()=>b}});};
q('cw-vault').event('click');q('cw-interact').event('click');assert.match(q('cw-dialog-panel').innerHTML,/seal is locked/);q('cw-close').event('click');
q('cw-guide').event('click');assert.match(q('cw-dialog-panel').innerHTML,/LOCAL RESEARCH ASSISTANT/);press({cwGuide:'controls'});assert.match(q('cw-guide-message').textContent,/WASD/);q('cw-close').event('click');
for(const l of CC.CryptoWorld.LABS){press({cwStation:l.id});q('cw-interact').event('click');assert.match(q('cw-output').innerHTML,/real computation stages/);if(l.id==='aes'){press({cwWatch:'true'});assert.equal(q('cw-trace-hud').hidden,false);q('cw-trace-end').event('click');q('cw-interact').event('click');}press({cwChoice:String(l.correct)});q('cw-close').event('click');}
assert.equal(q('cw-xp').textContent,'700 XP');assert.match(q('cw-vault-status').textContent,/Unlocked/);
q('cw-vault').event('click');q('cw-interact').event('click');assert.match(q('cw-interact').textContent,/Activate master seal/);q('cw-interact').event('click');
q('cw-vault-word').value='ORIGINS';q('cw-vault-number').value='2790';q('cw-vault-concept').value='digest';q('cw-vault-verify').event('click');assert.match(q('cw-vault-feedback').innerHTML,/Master seal restored/);assert.equal(q('cw-xp').textContent,'1000 XP');assert.equal(q('cw-rank').textContent,'Level 5');assert.equal(persisted.get('nullcipher-origins-final-v1'),'true');
assert.equal(q('cw-finale').hidden,false);q('cw-finale-skip').event('click');assert.equal(q('cw-finale').hidden,true);assert.match(q('cw-location').textContent,/Hall of completion/);q('cw-interact').event('click');assert.match(q('cw-dialog-panel').innerHTML,/Name on certificate/);assert.equal(q('cw-download-certificate').href,'data:image/png;base64,TEST');q('cw-certificate-name').value='Test Researcher';q('cw-certificate-name').event('input');assert.equal(JSON.parse(persisted.get('nullcipher-origins-reward-v1')).name,'Test Researcher');press({cwRewardTab:'statistics'});assert.match(q('cw-dialog-panel').innerHTML,/1000 XP/);press({cwRewardTab:'achievements'});assert.match(q('cw-dialog-panel').innerHTML,/Origins Restored/);q('cw-close').event('click');q('cw-reset').event('click');assert.equal(q('cw-xp').textContent,'0 XP');assert.equal(q('cw-enter-reward').disabled,true);assert.equal(persisted.get('nullcipher-origins-final-v1'),'false');
console.log('PASS Origins UI: locked vault, guide, live trace, all seven missions, final chamber, XP, reset');

// Already-completed saves can claim a reward without replaying missions.
persisted.set('nullcipher-world-progress-v1',JSON.stringify(CC.CryptoWorld.LABS.map(l=>l.id)));persisted.set('nullcipher-origins-final-v1','true');const old=new Root();CC.views.world(old);assert.equal(old.querySelector('#cw-enter-reward').disabled,false);old.querySelector('#cw-certificate-shortcut').event('click');assert.match(old.querySelector('#cw-dialog-panel').innerHTML,/Name on certificate/);old.querySelector('#cw-close').event('click');old.querySelector('#cw-replay-finale').event('click');assert.equal(old.querySelector('#cw-finale').hidden,false);old.querySelector('#cw-finale-skip').event('click');assert.match(old.querySelector('#cw-location').textContent,/Hall of completion/);console.log('PASS Finale migration, skip, replay and reward room');
// Run the entire cinematic rather than skip it.
frames=[];const movieRoot=new Root();CC.views.world(movieRoot);movieRoot.querySelector('#cw-replay-finale').event('click');
for(let i=0;i<125;i++){const frame=frames.shift();assert(frame);frame(1000+i*80);}
assert.equal(movieRoot.querySelector('#cw-finale').hidden,true);
assert.match(movieRoot.querySelector('#cw-location').textContent,/Hall of completion/);
console.log('PASS Finale completes automatically after camera sequence');
fakeRendererFailed=true;const fallbackReward=new Root();CC.views.world(fallbackReward);fallbackReward.querySelector('#cw-enter-reward').event('click');assert.equal(fallbackReward.querySelector('#cw-dialog').hidden,false);assert.match(fallbackReward.querySelector('#cw-dialog-panel').innerHTML,/Name on certificate/);
console.log('PASS Reward certificate accessible without WebGL');
// City UI: start fresh, district navigation, camera mode, cryptographic gates and relay.
fakeRendererFailed=false;persisted.clear();frames=[];const city=new Root();CC.views.world(city);const c=id=>city.querySelector('#'+id);
const cityClick=data=>{const b=new El(city);b.dataset=data;city.event('click',{target:{closest:()=>b}});};
assert.match(c('cw-zone-name').textContent,/Research district/);
assert.match(c('cw-camera').textContent,/Third person/);c('cw-camera').event('click');assert.match(c('cw-camera').textContent,/First person/);
cityClick({cwCity:'classical'});assert.match(c('cw-interact').textContent,/Classical/);c('cw-interact').event('click');assert.match(c('cw-dialog-panel').innerHTML,/Playfair/);cityClick({cwCityLab:'hill'});c('cw-interact').event('click');assert.match(c('cw-output').innerHTML,/POH/);c('cw-close').event('click');
cityClick({cwCity:'tunnel'});c('cw-interact').event('click');c('cw-gate-answer').value='wrong';c('cw-gate-verify').event('click');assert.match(c('cw-gate-feedback').textContent,/shift/);c('cw-gate-answer').value='SECRET';c('cw-gate-verify').event('click');assert.equal(persisted.get('nullcipher-city-gate-v1'),'true');c('cw-gate-verify').event('click');assert.match(c('cw-zone-name').textContent,/Service tunnel/);
const key=(key)=>({key,target:{tagName:'CANVAS'},preventDefault(){}});
events.keydown(key('Shift'));events.keydown(key('w'));
for(let i=0;i<65;i++){const frame=frames.shift();assert(frame);frame(1000+i*80);}
events.keyup(key('w'));events.keyup(key('Shift'));assert.match(c('cw-interact').textContent,/relay/);c('cw-interact').event('click');c('cw-relay-answer').value='2790';c('cw-relay-verify').event('click');assert.equal(persisted.get('nullcipher-city-relay-v1'),'true');c('cw-relay-verify').event('click');assert.match(c('cw-zone-name').textContent,/Observation deck/);
c('cw-city-home').event('click');assert.match(c('cw-zone-name').textContent,/Research district/);cityClick({cwCity:'transit'});c('cw-interact').event('click');assert.match(c('cw-dialog-panel').innerHTML,/Ride observation lift/);cityClick({cwCityTransit:'roof'});assert.match(c('cw-zone-name').textContent,/Observation deck/);
console.log('PASS Cyber City UI district, camera, cipher door, walking, relay and public elevator');
