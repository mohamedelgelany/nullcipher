/* Crypto World regression checks: algorithms, movement, mission answers and renderer geometry. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {load} from './load.mjs';
const CC=load(['util','caesar','playfair','hill','des','rsa','aes','hash','world']);
const W=CC.CryptoWorld;
(0,eval)(fs.readFileSync(new URL('../js/ui/world-renderer.js',import.meta.url),'utf8'));
const R=CC.WorldRenderer;
let passed=0;
function test(name,fn){fn();console.log('PASS  '+name);passed++;}
const expected={caesar:'KHOOR',playfair:'IB',hill:'POH',des:'85E813540F0AB405',rsa:'2790',aes:'69C4E0D86A7B0430D8CDB78070B4C55A',hash:'BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD'};
for(const l of W.LABS)test(l.name+' experiment matches reference',()=>assert.equal(W.run(l.id,l.input,l.key).output,expected[l.id]));
test('custom Caesar and hash inputs use actual algorithm',()=>{assert.equal(W.run('caesar','XYZ','1').output,'YZA');assert.equal(W.run('hash','').output,CC.Hash.sha256('').hex);});
test('invalid block and shift rejected',()=>{assert.throws(()=>W.run('aes','bad','invalid'));assert.throws(()=>W.run('des','bad','133457799BBCDFF1'));assert.throws(()=>W.run('caesar','abc','26'));assert.throws(()=>W.run('rsa','65','4 53 17'));});
test('AES-192 and AES-256 sample rounds',()=>{assert.match(W.run('aes','00112233445566778899AABBCCDDEEFF','000102030405060708090A0B0C0D0E0F1011121314151617').detail,/12 encryption/);assert.match(W.run('aes','00112233445566778899AABBCCDDEEFF','000102030405060708090A0B0C0D0E0F101112131415161718191A1B1C1D1E1F').detail,/14 encryption/);});
test('seven unique mission answers validate',()=>{assert.equal(new Set(W.LABS.map(l=>l.id)).size,7);for(const l of W.LABS){assert(W.answer(l.id,l.correct));assert(!W.answer(l.id,(l.correct+1)%3));}});
test('initial position is walkable and central lock is solid',()=>{const p=W.spawn();assert(W.isWalkable(p.x,p.z));assert(!W.isWalkable(0,0));for(let i=0;i<60;i++)Object.assign(p,W.move(p,1,0,.08));assert(Math.hypot(p.x,p.z)>=2.95-1e-8);});
test('outer wall, partitions and consoles prevent crossing',()=>{assert(!W.isWalkable(20,0));const a=W.angleRad(-67.5);assert(!W.isWalkable(Math.sin(a)*14,-Math.cos(a)*14));for(const l of W.LABS){const q=W.stationPoint(l,13.02);assert(!W.isWalkable(q.x,q.z));}});
test('all seven station entrances are walkable and interactive',()=>{for(const l of W.LABS){const p=W.teleport(l.id);assert(W.isWalkable(p.x,p.z),l.id);assert.equal(W.nearest(p).id,l.id);const adv=W.move(p,1,0,.08);assert(W.isWalkable(adv.x,adv.z));assert(Math.hypot(adv.x,adv.z)>Math.hypot(p.x,p.z));}});
test('every station entrance reachable by walking from spawn on interior grid',()=>{
 const step=.25,limit=68,start=W.spawn(),key=(x,z)=>x+','+z,queue=[[Math.round(start.x/step),Math.round(start.z/step)]],seen=new Set([key(...queue[0])]);
 for(let i=0;i<queue.length;i++){const [x,z]=queue[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=z+dz,k=key(a,b);if(Math.abs(a)>limit||Math.abs(b)>limit||seen.has(k)||!W.isWalkable(a*step,b*step))continue;seen.add(k);queue.push([a,b]);}}
 for(const l of W.LABS){const p=W.teleport(l.id);assert(seen.has(key(Math.round(p.x/step),Math.round(p.z/step))),l.id);}
});
test('yaw and pitch bounded; turn and strafe coordinates correct',()=>{const p=W.look(W.spawn(),2*Math.PI+.5,9);assert(p.pitch<=1.05);assert(p.yaw>=0&&p.yaw<2*Math.PI);const s=W.move(W.spawn(),0,1,.08);assert(s.x>0);});
test('renderer has finite triangle geometry and correct scene material references',()=>{const g=R.geometry(),scene=R.scene();assert(scene.length>300);for(const [name,v]of Object.entries(g)){assert(v.length%24===0,name);assert(v.every(Number.isFinite),name);}for(const o of scene){assert(g[o.mesh]);assert(o.matrix.length===16&&o.matrix.every(Number.isFinite));assert(o.color.every(v=>v>=0&&v<=1));}assert.equal(scene.filter(x=>x.texture?.kind==='sign').length,7);});
test('view matrix puts camera eye at the origin',()=>{const eye={...W.teleport('aes'),pitch:.33},v=R.view(eye),p=v.eye;for(let row=0;row<3;row++)assert(Math.abs(v.matrix[row]*p[0]+v.matrix[4+row]*p[1]+v.matrix[8+row]*p[2]+v.matrix[12+row])<1e-7);});
console.log(passed+'/'+passed+' Crypto World tests passed');
