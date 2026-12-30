import assert from 'node:assert/strict';
import fs from 'node:fs';
import {load} from './load.mjs';
const CC=load(['util','caesar','playfair','hill','des','rsa','aes','hash','world','origins','finale','city']),C=CC.City,W=CC.CryptoWorld;
let n=0;function test(name,fn){fn();n++;console.log('PASS '+name);}
test('five destinations route to all seven real cipher labs',()=>{const ids=new Set(C.BUILDINGS.flatMap(b=>b.labs));assert.equal(ids.size,7);for(const id of ids)assert(W.byId(id));});
test('city spawn, gate and district entrances are walkable',()=>{const start=C.spawn();assert(C.walkable('city',start.x,start.z));for(const b of C.BUILDINGS){let e=C.entry(b);assert(C.walkable('city',e.x,e.z),b.id);assert.equal(C.target('city',e,0).id,b.id);assert(!C.walkable('city',b.x,b.z));}assert.equal(C.target('city',C.TUNNEL,0).id,'tunnel');});
test('all districts can be reached on foot from the plaza',()=>{const q=[[0,26]],seen=new Set(['0,26']);for(let i=0;i<q.length;i++){const [x,z]=q[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=z+dz,k=a+','+b;if(seen.has(k)||!C.walkable('city',a,b))continue;seen.add(k);q.push([a,b]);}}for(const b of C.BUILDINGS){const p=C.entry(b);assert(seen.has(Math.round(p.x)+','+Math.round(p.z)),b.id);}assert(seen.has('0,31'));});
test('encrypted gates calculate Caesar and RSA with project implementations',()=>{assert(C.verifyGate('secret'));assert(!C.verifyGate('WRONG'));assert(C.verifyRelay('2790'));assert(!C.verifyRelay('65'));});
test('tunnel can be walked from entrance to RSA terminal with collision',()=>{let p=C.spawn('tunnel');assert.equal(C.target('tunnel',p).id,'cityexit');for(let i=0;i<65;i++)p=C.move('tunnel',p,1,0,.08,true);assert.equal(C.target('tunnel',p).id,'relay');assert(p.z>-17.8);assert(!C.walkable('tunnel',5,0));});
test('roof observation platform protected by boundaries',()=>{const p=C.spawn('roof');assert.equal(C.target('roof',p).id,'cityexit');assert.equal(C.target('roof',{x:0,z:-3}).id,'roofconsole');assert(!C.walkable('roof',10,0));assert(!C.walkable('roof',0,-4.7));});
test('third-person camera follows and retracts before solid obstacles',()=>{const p=C.spawn(),cam=C.camera(p,'city',true,false);assert(cam.avatar);assert(cam.player.z>p.z);assert(cam.eyeHeight>2.5);assert(!C.camera(p,'city',false,false).avatar);const wall={x:0,z:33.5,yaw:0,pitch:0};assert(!C.camera(wall,'city',true,false).avatar);});
test('NPC coordinates animate and are usable',()=>{const a=C.npcPose('aura',0),b=C.npcPose('aura',2);assert.notEqual(a.x,b.x);assert.equal(C.target('city',a,0).id,'aura');assert.match(C.dialogue('engineer',new Set(),false),/AES/);});
(0,eval)(fs.readFileSync(new URL('../js/ui/world-renderer.js',import.meta.url),'utf8'));
(0,eval)(fs.readFileSync(new URL('../js/ui/city-scene.js',import.meta.url),'utf8'));
test('renderable geometry includes city, tunnel, roof and player',()=>{const sc=CC.WorldRenderer.scene(),g=CC.WorldRenderer.geometry();assert(g.bevel.length>100);for(const zone of ['city','tunnel','roof','avatar'])assert(sc.filter(o=>o.zone===zone).length>8);for(const o of sc){assert(g[o.mesh]);assert(o.matrix.every(Number.isFinite));}const a=sc.find(o=>o.zone==='avatar');assert(CC.CityScene.actorMatrix(a,C.spawn(),1,true,0).every(Number.isFinite));});
console.log(n+'/'+n+' Cyber City tests passed');
