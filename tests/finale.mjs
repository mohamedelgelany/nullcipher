import assert from 'node:assert/strict';
import fs from 'node:fs';
import {load} from './load.mjs';
const CC=load(['util','caesar','playfair','hill','des','rsa','aes','hash','world','origins','finale']),F=CC.Finale,W=CC.CryptoWorld;
const all=new Set(W.LABS.map(l=>l.id)),partial=new Set([...all].slice(0,-1));let n=0;
function test(label,fn){fn();n++;console.log('PASS '+label);}
test('reward requires actual completion state',()=>{assert(!F.canEnter(all,false));assert(!F.canEnter(partial,true));assert(F.canEnter(all,true));assert.equal(F.certificate(partial,true,'Student','2026-12-29'),null);});
test('personalized record uses actual progression and digest',()=>{const d=F.certificate(all,true,' Example Researcher ','2026-12-29');assert.equal(d.name,'Example Researcher');assert.equal(d.level,5);assert.equal(d.xp,1000);assert.equal(d.badges.length,5);assert.equal(d.labs,7);assert.equal(d.missions,8);assert.equal(d.issued,'2026-12-29');assert.equal(d.seal,CC.Origins.verifyVault(all,'ORIGINS','2790','digest').seal);});
test('name validation and Arabic support',()=>{assert.equal(F.cleanName('  محمد الجيلاني  '),'محمد الجيلاني');assert.equal(F.cleanName(''),F.DEFAULT_NAME);assert.equal(F.cleanName('a'.repeat(120)).length,80);assert(!F.cleanName('a\u0000b').includes('\u0000'));});
test('cinematic transitions from vault to reward with bounded camera',()=>{assert.equal(F.camera(0).zone,'world');assert.equal(F.camera(2.6).phase,1);assert.equal(F.camera(4.4).zone,'reward');assert.deepEqual(F.camera(F.DURATION),F.camera(100));for(let t=0;t<F.DURATION;t+=.1){const x=F.camera(t);assert(Object.values(x.player).every(Number.isFinite));}});
test('reward room movement stays inside walls and blocks trophy',()=>{let p=F.spawn();for(let i=0;i<100;i++)p=F.move(p,1,0,.08);assert(p.z>=-2.75);for(let i=0;i<100;i++)p=F.move(p,0,1,.08);assert(p.x<=6.28);assert(F.walkable(0,0));assert(!F.walkable(0,-3.85));assert(!F.walkable(7,0));});
test('certificate, statistics, achievements and exit are spatial interactions',()=>{assert.equal(F.target({x:0,z:1.5}),'certificate');assert.equal(F.target({x:-4.5,z:2}),'statistics');assert.equal(F.target({x:4.5,z:2}),'achievements');assert.equal(F.target(F.spawn()),'exit');});
(0,eval)(fs.readFileSync(new URL('../js/ui/world-renderer.js',import.meta.url),'utf8'));
test('actual second scene includes certificate, stats, achievements and gated portal',()=>{const sc=CC.WorldRenderer.scene(),room=sc.filter(o=>o.zone==='reward');assert(room.length>80);assert(room.some(o=>o.texture?.kind==='certificate'));assert(room.some(o=>o.texture?.kind==='rewardStats'));assert(room.some(o=>o.texture?.kind==='rewardBadges'));assert(sc.some(o=>o.finalOnly&&o.texture?.kind==='portal'));});
console.log(n+'/'+n+' Finale tests passed');
