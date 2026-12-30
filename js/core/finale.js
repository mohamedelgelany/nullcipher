/* Origins reward chamber: local progression, camera and certificate helpers. */
(function(){
 'use strict';
 const CC=window.CC, W=CC.CryptoWorld, O=CC.Origins;
 const DEFAULT_NAME='Mohamed Gelany', DURATION=8.6;
 const canEnter=(completed,final)=>O.profile(completed,final).cleared;
 function cleanName(v){return String(v??'').replace(/[\u0000-\u001f\u007f-\u009f]/g,'').trim().replace(/\s+/g,' ').slice(0,80)||DEFAULT_NAME;}
 function localDate(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
 function certificate(completed,final,name,date){
   if(!canEnter(completed,final))return null;
   const p=O.profile(completed,final);
   return {name:cleanName(name),issued:/^\d{4}-\d{2}-\d{2}$/.test(String(date))?date:localDate(),labs:W.LABS.length,missions:W.LABS.length+1,xp:p.xp,level:p.level,badges:p.badges.slice(),seal:O.verifyVault(completed,'ORIGINS','2790','digest').seal};
 }
 const spawn=()=>({x:0,z:6.75,yaw:0,pitch:.06});
 function walkable(x,z){return Math.abs(x)<=6.28&&z>=-7.8&&z<=8.25&&!(z< -2.75&&z> -4.95&&Math.abs(x)<1.75)&&!(Math.abs(x)>5.1&&Math.abs(z)<3.9);}
 function move(player,forward,side,dt){
   const speed=3.85*Math.min(.08,Math.max(0,dt)),m=Math.max(1,Math.hypot(forward,side)),c=Math.cos(player.yaw),s=Math.sin(player.yaw);
   const dx=(s*forward+c*side)*speed/m,dz=(-c*forward+s*side)*speed/m;let x=player.x,z=player.z;
   if(walkable(x+dx,z))x+=dx;if(walkable(x,z+dz))z+=dz;
   return {...player,x,z};
 }
 function target(p){if(p.z>6.3&&Math.abs(p.x)<2.6)return 'exit';if(p.z<1.85&&Math.abs(p.x)<3.8)return 'certificate';if(p.x< -3.75&&Math.abs(p.z)<4.15)return 'statistics';if(p.x>3.75&&Math.abs(p.z)<4.15)return 'achievements';return null;}
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 function camera(time){
   const t=Math.max(0,Math.min(DURATION,time));
   if(t<2.5){let k=smooth(t/2.5);return {zone:'world',phase:0,player:{x:-.8+.8*k,z:12.4+1.0*k,yaw:Math.PI-.14+.14*k,pitch:.09+.07*k}};}
   if(t<4.3){let k=smooth((t-2.5)/1.8);return {zone:'world',phase:1,player:{x:0,z:13.4+1.25*k,yaw:Math.PI,pitch:.16+.18*k}};}
   let k=smooth((t-4.3)/(DURATION-4.3));return {zone:'reward',phase:2,player:{x:0,z:7.25-4.6*k,yaw:0,pitch:.06+.05*k}};
 }
 const phases=[{tag:'MASTER SEAL VERIFIED',title:'Seven cores restored.',line:'Every cipher protocol is back online.'},{tag:'CLASSIFIED CHAMBER UNLOCKED',title:'Access granted.',line:'The Origins archive recognizes your achievement.'},{tag:'MISSION COMPLETE',title:'Origins restored.',line:'1000 XP · Level 5 · 5 achievements'}];
 // Certificate rendered in both the 3D gallery and the downloadable PNG.
 function drawCertificate(canvas,data){
   if(!data)throw new Error('Complete Origins before claiming the certificate.');
   const c=canvas.getContext('2d');canvas.width=1600;canvas.height=1000;
   const grad=c.createLinearGradient(0,0,1600,1000);grad.addColorStop(0,'#101f21');grad.addColorStop(.45,'#080e10');grad.addColorStop(1,'#16201c');c.fillStyle=grad;c.fillRect(0,0,1600,1000);
   c.strokeStyle='#304741';c.lineWidth=1;for(let i=0;i<1600;i+=80){c.beginPath();c.moveTo(i,0);c.lineTo(i,1000);c.stroke();}for(let j=0;j<1000;j+=80){c.beginPath();c.moveTo(0,j);c.lineTo(1600,j);c.stroke();}
   c.fillStyle='#0a1415';c.fillRect(52,52,1496,896);
   c.strokeStyle='#8cae71';c.lineWidth=2;c.strokeRect(35,35,1530,930);c.strokeStyle='#354e43';c.strokeRect(53,53,1494,894);
   const gold='#d4ef9f',mint='#8cebd5',white='#f2f6ee',muted='#a6b8ad',sans='"Space Grotesk","Noto Sans Arabic",Arial,sans-serif',mono='"DM Mono",monospace';
   function txt(v,x,y,size,color=white,weight=400,family=sans,align='center'){c.font=weight+' '+size+'px '+family;c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(v,x,y);}
   // Original orbital lock seal.
   c.save();c.translate(800,154);c.strokeStyle=gold;c.lineWidth=4;for(const r of [49,60,72]){c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();}c.lineWidth=7;c.beginPath();c.arc(0,-8,18,Math.PI,0);c.stroke();c.fillStyle=gold;c.fillRect(-26,-8,52,40);c.fillStyle='#0b1814';c.beginPath();c.arc(0,7,5,0,Math.PI*2);c.fill();c.fillRect(-2,9,4,12);c.restore();
   txt('NULL CIPHER  /  ORIGINS',800,252,29,mint,700,mono);
   txt('Certificate of Completion',800,330,68,white,700);
   txt('Presented to',800,407,31,muted);
   let size=75;do{c.font='700 '+size+'px '+sans;if(c.measureText(data.name).width<=1290)break;size-=3;}while(size>25);
   txt(data.name,800,492,size,gold,700);
   c.strokeStyle='#688957';c.lineWidth=2;c.beginPath();c.moveTo(225,552);c.lineTo(1375,552);c.stroke();
   txt('For completing all seven cryptography laboratories',800,593,31,white);
   txt('and restoring the Origins master seal.',800,633,31,white);
   const metrics=[[data.labs+'/7','LABS'],[data.xp+' XP','EXPERIENCE'],['LEVEL '+data.level,'RESEARCH RANK'],[data.badges.length+'/5','ACHIEVEMENTS']];
   metrics.forEach(([v,l],i)=>{const x=290+i*340;txt(v,x,727,39,gold,700);txt(l,x,769,19,muted,400,mono);});
   txt('Issued '+data.issued,800,844,23,mint,400,mono);
   txt('MASTER SEAL  '+data.seal.slice(0,16)+'…',800,881,19,muted,400,mono);
   txt('IN-PROJECT ACHIEVEMENT · NOT AN ACCREDITED QUALIFICATION',800,923,17,muted,400,mono);
   return canvas;
 }
 CC.Finale={DEFAULT_NAME,DURATION,canEnter,cleanName,localDate,certificate,spawn,walkable,move,target,camera,phases,drawCertificate};
})();
