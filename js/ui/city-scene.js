/* Original Cyber City architecture and character meshes for the existing WebGL engine. */
(function(){
 'use strict';
 const CC=window.CC,C=CC.City,PI=Math.PI;
 const rgb=h=>[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
 function build(){
  const R=CC.WorldRenderer,items=[];let zone='city';
  function add(mesh,p,s,c,ry=0,rx=0,glow=0,pattern=0,texture=null,animation=null,alpha=1){const o={mesh,p,s,color:rgb(c),ry,rx,rz:0,glow,pattern,texture,animation,alpha,matrix:R.model(p,s,ry,rx,0),zone};items.push(o);return o;}
  const box=(p,s,c,ry=0,g=0,pat=0,anim=null)=>add('cube',p,s,c,ry,0,g,pat,null,anim);
  const cyl=(p,s,c,g=0,anim=null)=>add('cyl',p,s,c,0,0,g,0,null,anim);
  const ring=(p,s,c,g=1,rx=0,anim=null)=>add('torus',p,s,c,0,rx,g,0,null,anim);
  const sign=(p,s,text,sub='',c='#a3ff12',ry=0,kind='citySign')=>add('plane',p,s,'#ffffff',ry,0,1,0,{kind,text,sub,color:c});
  const steel='#223535',panel='#33484a',dark='#0e1c20',slate='#2b393b',cyan='#80e5da',lime='#b5ff49',amber='#ffce79';
  function shadow(x,z,r,d=r){cyl([x,.004,z],[r,.008,d],'#080e12',.6);}
  function skyline(seed=0,roof=false){
   for(let i=0;i<32;i++){const a=i*PI*2/32,rad=roof?32+(i%3)*7:48+(i%5)*4;const x=Math.sin(a)*rad,z=Math.cos(a)*rad;const h=12+((i*11+seed*5)%26),w=4+(i%4)*1.9,d=4+((i*7)%4)*1.8,y=roof?h/2-16:h/2;const col=['#253843','#293844','#263e3e','#354550'][i%4];box([x,y,z],[w,h,d],col,a*.3,0,3);box([x,y+h/2+.28,z],[w*.96,.42,d*.96],i%4===0?cyan:'#405458',a*.3,i%4===0?.68:0);if(i%5===0){box([x,y+h/2+1.8,z],[.14,3,.14],panel);cyl([x,y+h/2+3.25,z],[.16,.19,.16],amber,1);}}
  }
  function sky(){box([0,32,0],[175,140,175],'#13232b',0,1,5);}
  sky();skyline();
  // City pavement, wet road, illuminated crosswalks and central promenade.
  box([0,-.18,1],[63,.35,71],'#24343a',0,0,1);
  box([0,.006,1],[11.4,.024,69.2],'#19252d',0,0,4);
  for(const s of [-1,1]){
    box([s*5.8,.045,1],[.25,.13,68.8],panel);
    box([s*5.64,.12,1],[.07,.035,68.8],cyan,0,.85);
    box([s*8.4,.02,1],[4.9,.05,68.8],'#2f4445',0,0,1);
    box([s*10.6,.10,1],[.07,.035,68],lime,0,.55);
    for(let j=0;j<10;j++){const z=-29+j*6.6;box([s*.10,.035,z],[.11,.02,2.05],'#76918b',0,.45);}
  }
  for(const z of [-17,7,26.5]){for(let i=0;i<8;i++)box([(-3.85+i*1.1),.037,z],[.63,.021,2.25],'#69878a',0,.24);}
  // Route kiosks and blue-lit pedestrian light towers.
  for(const x of [-7.3,7.3])for(const z of [-24,6,24]){
   shadow(x,z,.8);cyl([x,.12,z],[.53,.22,.53],steel);
   box([x,2.2,z],[.16,4.4,.16],panel);box([x,4.31,z],[1.4,.16,.36],steel);box([x,4.18,z],[1.18,.055,.25],cyan,0,1);
   box([x,1.45,z],[.21,.42,.21],cyan,0,.8);
   ring([x,.046,z],[.56,.15,.56],cyan,.58);add('plane',[x,.057,z],[5.3,5.3,1],'#ffffff',0,-PI/2,1,0,{kind:'cityGlow',color:cyan},null,.58);
  }
  // The seven-core plaza signature monument.
  shadow(0,-4,2.2);cyl([0,.20,-4],[1.93,.40,1.93],steel);
  cyl([0,.52,-4],[1.55,.25,1.55],panel);
  ring([0,.46,-4],[1.95,.2,1.95],lime,.95);
  ring([0,2.75,-4],[1.2,.95,1.2],lime,.88,PI/2,{kind:'hover',phase:.4});
  box([0,2.35,-4],[1.55,1.30,.55],lime,0,.86,0,{kind:'hover',phase:.4});
  box([0,2.35,-3.68],[1.22,1.03,.08],dark,0,.3,0,{kind:'hover',phase:.4});
  for(let j=0;j<7;j++){const a=j*2*PI/7,c=CC.CryptoWorld.LABS[j].color;cyl([Math.sin(a)*1.70,.78,-4+Math.cos(a)*1.70],[.105,.35,.105],c,1);}
  sign([0,1.1,-2.42],[3.1,.42,1],'NULL CIPHER','CYBER CITY',lime);
  // Five distinct functional buildings. Their facades are procedural luminous window materials.
  C.BUILDINGS.forEach((b,i)=>{
   const {x,z,w,d,h,color:c}=b,front=z+d/2,entry=C.entry(b);
   shadow(x,z,w*.53,d*.53);
   box([x,h/2,z],[w,h,d],['#2b4145','#304042','#233d45','#30374a','#354245'][i],0,0,3);
   box([x,.87,z],[w+.42,1.74,d+.4],steel);
   box([x,h+.17,z],[w+.45,.33,d+.45],panel);
   // stepped glass crown and roof fins
   box([x,h+1.25,z],[w*.55,1.80,d*.52],dark,0,0,3);
   box([x,h+2.25,z],[w*.60,.23,d*.58],c,0,.72);
   for(const s of [-1,1]){
     box([x+s*(w/2-.30),h/2,front+.08],[.13,h-.10,.19],c,0,.73);
     box([x+s*(w/2-.31),h/2,z-d/2-.08],[.12,h,.17],c,0,.5);
     box([x+s*2.55,1.90,front+.24],[.36,3.8,.58],panel);
     box([x+s*2.34,1.88,front+.60],[.075,3.40,.07],c,0,1);
   }
   for(let j=1;j<=3;j++){const y=h*(j/4);box([x,y,front+.08],[w,.095,.12],c,0,.32);}
   box([x,3.77,front+.38],[5.7,.48,1.25],steel);
   box([x,3.54,front+.95],[4.9,.07,.06],c,0,1);
   box([x,1.73,front+.14],[4.42,3.42,.20],dark);
   box([x,1.72,front+.26],[.055,3.2,.055],c,0,.85);
   for(const s of [-1,1])box([x+s*1.07,1.73,front+.27],[2.0,3.19,.045],'#253b42',0,.22,2);
   sign([x,2.78,front+.31],[3.65,.48,1],'ENTER  /  E','',c);
   sign([x,4.73,front+.12],[Math.min(w-.6,10.6),1.57,1],b.name.toUpperCase(),b.desc.toUpperCase(),c,0,'cityBillboard');
   if(i>0){const side=b.x<0?1:-1;sign([x+side*(w/2+.13),h*.56,z],[d*.84,1.68,1],i===1?'CLASSICAL / 03':i===2?'MODERN / 03':i===3?'HASH / SHA-256':'TRANSIT / LIFT','',c,side*PI/2,'cityBillboard');
    for(const dz of [-d*.40,d*.40])box([x+side*(w/2+.08),h/2,z+dz],[.08,h*.94,.12],c,0,.56);}
   // Door threshold, route arrows and apron.
   box([x,.018,front+1.75],[5.0,.045,3.4],steel,0,0,1);
   box([x,.048,front+.85],[4.78,.035,.08],c,0,1);
   for(const s of [-1,1])box([x+s*2.3,.053,front+2.0],[.09,.035,2.75],c,0,.88);
   box([x,h+4.0,z],[.16,3.6,.16],panel);cyl([x,h+5.75,z],[.22,.26,.22],c,1);
  });
  // Freestanding holographic city directory, far-side districts and encrypted gate.
  box([-4.45,.58,27.0],[1.25,1.15,.62],steel);
  add('plane',[-4.45,1.53,27.36],[2.65,1.45,1],'#ffffff',0,0,1,0,{kind:'cityBillboard',text:'RESEARCH DISTRICT',sub:'HQ  /  CLASSICAL  /  MODERN',color:cyan},null,.94);
  box([0,1.96,34.4],[6.2,3.9,.35],slate);
  for(const s of [-1,1]){
    box([s*2.86,2.10,34.10],[.55,4.2,.65],panel);
    box([s*2.52,2.0,34.02],[.09,3.68,.07],amber,0,.95);
    box([s*1.25,1.73,34.14],[2.44,3.38,.35],steel,0,0,2,{kind:'cityDoor',side:s});
  }
  box([0,4.42,34.05],[7.4,.65,.56],panel);
  sign([0,4.44,33.72],[6.75,.50,1],'ENCRYPTED SERVICE ACCESS','',amber,PI);
  sign([0,2.06,33.93],[3.85,.82,1],'LOCKED  /  E','CAESAR SECURITY',amber,PI,'cityGate');
  // Animated non-player researchers: shared original articulated meshes.
  function actor(id,col,avatar=false){
    const anim=part=>({kind:avatar?'avatar':'npc',id,part});
    const a=(p,s,c,part='body',g=0)=>add('bevel',p,s,c,0,0,g,0,null,anim(part));
    a([0,1.03,0],[.52,.62,.33],avatar?'#334f45':'#344849');
    a([0,1.18,-.19],[.46,.24,.06],col,'body',.6);
    a([0,1.60,0],[.45,.44,.40],avatar?'#6e837c':'#809996');
    a([0,1.62,-.211],[.35,.16,.055],col,'body',1);
    a([0,1.61,.22],[.25,.15,.05],'#223135');a([0,1.76,.16],[.28,.05,.18],col,'body',.62);
    a([0,1.05,.24],[.38,.51,.21],dark);
    a([0,1.12,.36],[.22,.12,.05],col,'body',1);a([0,.93,.365],[.24,.05,.04],col,'body',.65);
    for(const k of [-1,1]){
      a([k*.38,1.04,0],[.19,.50,.22],'#435c59',k<0?'leftArm':'rightArm');
      a([k*.15,.49,0],[.22,.58,.25],'#283b3e',k<0?'leftLeg':'rightLeg');
      a([k*.15,.13,-.03],[.25,.20,.38],'#1b2c2c',k<0?'leftLeg':'rightLeg');
    }
    if(!avatar){const n=C.NPCS.find(n=>n.id===id);add('plane',[0,2.11,0],[2.30,.45,1],'#ffffff',0,0,1,0,{kind:'citySign',text:n.name.toUpperCase(),sub:n.role.toUpperCase(),color:col},anim('label'));}
  }
  C.NPCS.forEach(n=>actor(n.id,n.color));
  // A few restrained moving luminous data capsules above the roadway.
  for(let j=0;j<6;j++){const x=j%2===0?-3.5:3.5;box([x,5.7+j%3*.50,-27+j*8],[.38,.09,1.25],j%2===0?cyan:lime,0,.95,0,{kind:'fly',phase:j});}
  // Subterranean tunnel: genuine walkable separate scene, paired emergency waypoints.
  zone='tunnel';
  box([0,-.19,0],[9.6,.38,38.5],'#314348',0,0,1);
  box([0,4.8,0],[9.6,.22,38.5],'#213034');
  for(const s of [-1,1]){
   box([s*4.67,2.35,0],[.30,4.7,38.5],slate);
   box([s*4.43,1.05,0],[.16,.26,38.1],panel);
   box([s*4.34,1.32,0],[.07,.075,38.1],amber,0,.70);
   box([s*2.65,.025,0],[.08,.02,37.5],cyan,0,.85);
   box([s*3.80,4.28,0],[.35,.34,38],panel);
   for(let j=0;j<8;j++){const z=-15.4+j*4.45;box([s*4.34,2.37,z],[.38,4.52,.34],steel);box([s*4.09,2.65,z],[.075,2.65,.11],cyan,0,.84);box([s*3.88,4.55,z],[.32,.22,.55],steel);if(j%2===0)box([s*3.84,1.04,z],[.85,2.06,1.38],dark,0,0,3);}
  }
  for(let j=0;j<8;j++){const z=-15.4+j*4.45;box([0,4.56,z],[8.65,.23,.28],panel);box([0,4.41,z],[2.6,.045,.11],cyan,0,.88);}
  box([0,2.35,-18.55],[9.4,4.7,.30],steel);
  box([0,1.89,-18.29],[4.5,3.71,.20],dark);
  for(const s of [-1,1])box([s*2.32,1.94,-18.13],[.08,3.78,.09],lime,0,1);
  sign([0,3.64,-18.12],[6.25,.92,1],'ENCRYPTED ELEVATOR','RSA AUTHORIZATION',lime,0,'cityBillboard');
  sign([0,1.6,-18.08],[3.6,.61,1],'INTERACT / E','',lime);
  box([0,2.35,18.65],[9.4,4.7,.30],steel);
  sign([0,2.95,18.42],[6.0,.90,1],'CITY EXIT','INTERACT / E',cyan,PI,'cityBillboard');
  // Rooftop deck: open sky, lower skyline and animated observation core.
  zone='roof';sky();skyline(3,true);
  box([0,-.27,0],[19.4,.53,19.4],'#364849',0,0,1);
  for(const s of [-1,1]){
   box([s*9.43,.63,0],[.22,1.26,18.8],steel);box([s*9.43,1.27,0],[.12,.10,18.8],cyan,0,.90);
   box([0,.63,s*9.43],[18.8,1.26,.22],steel);box([0,1.27,s*9.43],[18.8,.10,.12],cyan,0,.90);
   box([s*3.1,.025,0],[.11,.035,16.7],lime,0,.8);
   for(let j=0;j<5;j++){const z=-7.7+j*3.8;box([s*9.09,.84,z],[.24,1.67,.24],panel);}
  }
  cyl([0,.20,-4.7],[1.35,.40,1.35],steel);ring([0,.42,-4.7],[1.38,.18,1.38],lime,.9);
  ring([0,2.3,-4.7],[1.17,1.17,1.17],cyan,.95,PI/2,{kind:'hover',phase:.5});
  ring([0,2.3,-4.7],[.86,.86,.86],lime,.85,PI/2,{kind:'hover',phase:1});
  sign([0,1.1,-3.35],[2.6,.42,1],'SKYLINE / E','',lime);
  box([0,2.09,9.0],[4.3,3.8,.52],dark);
  sign([0,3.60,8.69],[4.3,.65,1],'TRANSIT LIFT','CITY EXIT / E',amber,PI,'cityBillboard');
  // Player avatar is dynamically transformed by the renderer and only shown in third-person.
  zone='avatar';actor('player',lime,true);
  return items;
 }
 function textureCanvas(spec){
  const cv=document.createElement('canvas'), c=cv.getContext('2d');
  if(spec.kind==='cityGlow'){cv.width=cv.height=256;const g=c.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,spec.color+'65');g.addColorStop(.35,spec.color+'24');g.addColorStop(1,spec.color+'00');c.fillStyle=g;c.fillRect(0,0,256,256);return cv;}
  cv.width=1024;cv.height=spec.kind==='cityBillboard'?288:180;
  const w=cv.width,h=cv.height,col=spec.color||'#a3ff12';c.fillStyle='#0a171d';c.fillRect(0,0,w,h);c.strokeStyle=col;c.lineWidth=5;c.strokeRect(10,10,w-20,h-20);
  c.fillStyle=col;c.fillRect(22,22,10,h-44);c.fillRect(w-32,22,10,h-44);
  const font='"Space Grotesk",Arial,sans-serif';function text(v,y,size,color){let n=size;c.font='700 '+n+'px '+font;while(c.measureText(v).width>w-110&&n>22){n-=2;c.font='700 '+n+'px '+font;}c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(v,w/2,y);}
  text(spec.text||'',spec.sub?h*.38:h*.5,spec.kind==='cityBillboard'?68:63,col);
  if(spec.sub)text(spec.sub,h*.76,spec.kind==='cityBillboard'?30:31,'#d6eae6');
  return cv;
 }
 // Articulated actor model matrix, continuous movement and billboard names.
 function actorMatrix(item,p,t,moving,viewerYaw){
  const a=item.animation,phase=t*8,part=a.part;
  let rx=0,y=item.p[1],z=item.p[2];
  if(moving&&part!=='body'&&part!=='label'){
   const side=part.startsWith('left')?1:-1,arm=part.endsWith('Arm');rx=Math.sin(phase)*side*(arm?-.40:.48);z+=Math.sin(phase)*side*(arm?-.075:.11);
  }
  y+=moving?.018*Math.sin(phase*2):.008*Math.sin(t*2);
  const rot=-p.yaw,co=Math.cos(rot),si=Math.sin(rot),x=item.p[0];
  if(part==='label')return CC.WorldRenderer.model([p.x,y,p.z],[...item.s],-viewerYaw,0,0);
  return CC.WorldRenderer.model([p.x+co*x+si*z,y,p.z-si*x+co*z],item.s,rot,rx,0);
 }
 CC.CityScene={build,textureCanvas,actorMatrix};
})();
