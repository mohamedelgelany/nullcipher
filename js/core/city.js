/* Cyber City: local map, collision, transit, encrypted access and camera logic. */
(function(){
 'use strict';
 const CC=window.CC,W=CC.CryptoWorld,F=CC.Finale,PI=Math.PI;
 const BUILDINGS=[
  {id:'research',name:'Origins Research HQ',desc:'Seven laboratories, master seal and archive',x:0,z:-25,w:18,d:12,h:21,color:'#a3ff12',labs:W.LABS.map(l=>l.id)},
  {id:'classical',name:'Classical Institute',desc:'Caesar · Playfair · Hill',x:-15,z:-10,w:12,d:13,h:12,color:'#a3ff12',labs:['caesar','playfair','hill']},
  {id:'modern',name:'Modern Cryptography',desc:'DES · RSA · AES',x:15,z:-10,w:12,d:13,h:18,color:'#83dfd8',labs:['des','rsa','aes']},
  {id:'hash',name:'Hash Observatory',desc:'SHA-256 research terminal',x:-15,z:15,w:12,d:12,h:15,color:'#b1b4ff',labs:['hash']},
  {id:'transit',name:'Transit & Observation',desc:'Take the lift to the skyline roof',x:15,z:15,w:12,d:12,h:12,color:'#ffd18b',labs:[]}
 ];
 const entry=b=>({x:b.x,z:b.z+b.d/2+4.35,yaw:0,pitch:.11});
 const ZONES=['city','tunnel','roof'];
 const isCityZone=z=>ZONES.includes(z);
 const NPCS=[{id:'aura',name:'AURA',x:-4.4,z:22,color:'#86f5dd',role:'Research guide'},{id:'engineer',name:'Engineer Voss',x:7.4,z:-2,color:'#ffd18b',role:'Cryptography engineer'},{id:'scientist',name:'Dr. Lin',x:-7.6,z:-18,color:'#b1b4ff',role:'Research scientist'}];
 const TUNNEL={x:0,z:30.7,yaw:PI,pitch:0};
 function npcPose(id,t=0){const n=NPCS.find(n=>n.id===id);if(!n)return null;const phase=id==='aura'?0:id==='engineer'?1.6:3.2;return {...n,x:n.x+Math.sin(t*.55+phase)*.65,z:n.z+Math.cos(t*.55+phase)*.5,yaw:Math.sin(t*.4+phase)*.3+PI};}
 function spawn(zone='city'){return zone==='tunnel'?{x:0,z:16.3,yaw:0,pitch:.04}:zone==='roof'?{x:0,z:6.8,yaw:0,pitch:.05}:{x:0,z:26.2,yaw:0,pitch:.11};}
 const radius=(x,z,px,pz,r)=>Math.hypot(x-px,z-pz)<r;
 function walkable(zone,x,z){
  if(zone==='tunnel')return Math.abs(x)<4.35&&z>-17.8&&z<18.2&&!(Math.abs(x)>3.15&&z>-12&&z<9);
  if(zone==='roof')return Math.abs(x)<9.1&&z>-9.1&&z<9.1&&!radius(x,z,0,-4.7,1.5);
  if(zone!=='city')return false;
  if(Math.abs(x)>29.7||z<-32.5||z>34)return false;
  if(BUILDINGS.some(b=>Math.abs(x-b.x)<b.w/2+.4&&Math.abs(z-b.z)<b.d/2+.4))return false;
  if(radius(x,z,0,-4,2.15))return false;
  // Small public plaza planters, lamp bases and central roadway barrier.
  if([-7.3,7.3].some(a=>[-24,6,24].some(b=>radius(x,z,a,b,.60))))return false;
  return true;
 }
 function move(zone,p,forward,side,dt,sprint=false){
  const speed=(sprint?8:4.8)*Math.min(.08,Math.max(0,dt)),m=Math.max(1,Math.hypot(forward,side)),c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  const dx=(s*forward+c*side)*speed/m,dz=(-c*forward+s*side)*speed/m;let x=p.x,z=p.z;
  if(walkable(zone,x+dx,z))x+=dx;if(walkable(zone,x,z+dz))z+=dz;
  return {...p,x,z};
 }
 function target(zone,p,t=0){
   const around=(x,z,r)=>radius(p.x,p.z,x,z,r);
   if(zone==='tunnel'){if(p.z>14)return {id:'cityexit',name:'Return to city'};if(p.z< -12.5)return {id:'relay',name:'Encrypted elevator relay'};return null;}
   if(zone==='roof'){if(p.z>5.3&&Math.abs(p.x)<3)return {id:'cityexit',name:'Descend to city'};if(p.z< -2.6&&Math.abs(p.x)<3.8)return {id:'roofconsole',name:'Skyline observatory'};return null;}
   if(zone!=='city')return null;
   const list=BUILDINGS.map(b=>({...b,...entry(b),type:'building',name:b.name}));
   list.push({id:'tunnel',name:'Encrypted service tunnel',x:TUNNEL.x,z:TUNNEL.z,type:'gate'});
   for(const n of NPCS){const p=npcPose(n.id,t);list.push({...p,id:n.id,name:n.name,type:'npc'});}
   return list.map(o=>({...o,dist:Math.hypot(p.x-o.x,p.z-o.z)})).filter(o=>o.dist<(o.type==='npc'?2.8:4.0)).sort((a,b)=>a.dist-b.dist)[0]||null;
 }
 function verifyGate(answer){return String(answer??'').trim().toUpperCase()===CC.Caesar.encrypt('VHFUHW',23,'en').output;}
 function verifyRelay(answer){return String(answer??'').trim()===CC.RSA.encryptNumber(65n,CC.RSA.fromPrimes(61,53,17)).toString();}
 function camera(player,zone,thirdPerson,unlocked){
   if(!thirdPerson)return {player,eyeHeight:1.72,avatar:false,distance:0};
   const ok=(x,z)=>isCityZone(zone)?walkable(zone,x,z):zone==='reward'?F.walkable(x,z):W.isWalkable(x,z,unlocked);
   const sx=Math.sin(player.yaw),cz=Math.cos(player.yaw);let back=0;
   for(let d=.45;d<=4.05;d+=.45){if(!ok(player.x-sx*d,player.z+cz*d))break;back=d;}
   if(back<1.35)return {player,eyeHeight:1.72,avatar:false,distance:0};
   return {player:{...player,x:player.x-sx*back,z:player.z+cz*back,pitch:Math.max(-.8,Math.min(.65,player.pitch-.30))},eyeHeight:2.65+back*.13,avatar:true,distance:back};
 }
 function dialogue(id,completed,final){
   const count=completed.size;
   if(id==='aura')return final?'All seven cores and the master seal are restored. The archive awaits you.':'The research HQ holds seven protocol cores. Visit the colored institutes to study individual ciphers. '+count+' of 7 cores restored.';
   if(id==='engineer')return 'DES is a legacy cipher. AES is the modern symmetric block cipher in this facility. The modern institute offers both, plus RSA.';
   return 'Classical ciphers are useful for learning, not for protecting real data. The hidden tunnel uses an intentionally simple training lock; decrypt VHFUHW with a shift of three.';
 }
 CC.City={BUILDINGS,NPCS,TUNNEL,ZONES,isCityZone,entry,spawn,npcPose,walkable,move,target,verifyGate,verifyRelay,camera,dialogue};
})();
