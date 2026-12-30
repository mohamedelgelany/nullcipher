import assert from 'node:assert/strict';
import fs from 'node:fs';
import {load} from './load.mjs';
const C=load(['util','caesar','playfair','hill','des','rsa','aes','hash','world','origins']),W=C.CryptoWorld,O=C.Origins;
const ids=W.LABS.map(l=>l.id),all=new Set(ids),empty=new Set();
let n=0;const test=(name,fn)=>{fn();n++;console.log('PASS '+name)};
for(const l of W.LABS)test('Actual '+l.name+' trace ends with computed output',()=>{
 const tr=O.trace(l.id,l.input,l.key);
 assert(tr.stages.length>=3);assert.equal(tr.stages.at(-1).value,W.run(l.id,l.input,l.key).output);
});
test('AES Round 1 states and final state match FIPS-197 sample',()=>{
 const l=W.byId('aes'),s=O.trace(l.id,l.input,l.key).stages;
 assert.equal(s.find(v=>v.title==='SubBytes').value,'63CAB7040953D051CD60E0E7BA70E18C');
 assert.equal(s.find(v=>v.title==='ShiftRows').value,'6353E08C0960E104CD70B751BACAD0E7');
 assert.equal(s.find(v=>v.title==='MixColumns').value,'5F72641557F5BC92F7BE3B291DB9F91A');
 assert.equal(s.at(-1).matrix.length,4);
});
test('DES shows all sixteen Feistel rounds',()=>assert.equal(O.trace('des',W.byId('des').input,W.byId('des').key).stages.filter(s=>s.title.startsWith('Feistel')).length,16));
test('Locked final chamber rejects all incomplete sets',()=>{assert(!O.unlocked(empty));assert(!O.unlocked(new Set(ids.slice(0,6))));assert(!O.verifyVault(empty,'ORIGINS','2790','digest').ok);assert(!W.isWalkable(0,12));assert(W.isWalkable(0,12,true));});
test('Player cannot walk through locked gate but can walk inside unlocked gate',()=>{let p={x:0,z:9.3,yaw:Math.PI,pitch:0},q={...p};for(let i=0;i<16;i++){p=W.move(p,1,0,.08,false);q=W.move(q,1,0,.08,true);}assert(p.z<=10.8);assert(q.z>13);});
test('Final challenge validates all three answers and calculates SHA-256 seal',()=>{assert(!O.verifyVault(all,'WRONG','2790','digest').ok);assert(!O.verifyVault(all,'ORIGINS','123','digest').ok);assert(!O.verifyVault(all,'ORIGINS','2790','cipher').ok);assert.equal(O.verifyVault(all,'origins','2790','digest').seal,C.Hash.sha256('ORIGINS|2790').hex);});
test('XP and achievement progression only rewards valid cleared stages',()=>{assert.equal(O.profile(empty,true).xp,0);assert.equal(O.profile(new Set(['hill','fake']),false).xp,100);assert.equal(O.profile(all,false).xp,700);const p=O.profile(all,true);assert.equal(p.xp,1000);assert.equal(p.level,5);assert.equal(p.badges.length,5);});
test('AURA changes objective and supplies local hints',()=>{assert.match(O.guide(empty,false),/Caesar/);assert.match(O.guide(all,false),/vault/i);assert.match(O.guide(all,true),/complete/i);assert.match(O.guide(empty,false,'hint','aes'),/MixColumns/);});
(0,eval)(fs.readFileSync(new URL('../js/ui/world-renderer.js',import.meta.url),'utf8'));
test('Scene includes seven live boards and two moving vault doors',()=>{const scene=C.WorldRenderer.scene();assert.equal(scene.filter(o=>o.texture?.kind==='live').length,7);assert.equal(scene.filter(o=>o.animation?.kind==='vaultDoor').length,4);});
console.log(n+'/'+n+' Origins tests passed');
