/* Original, dependency-free WebGL renderer for Null Cipher's Crypto World. */
(function () {
  'use strict';
  const CC=window.CC, W=CC.CryptoWorld, PI=Math.PI;
  const color=h=>Array.isArray(h)?h:[parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255];
  const VERT=`
    attribute vec3 aPosition; attribute vec3 aNormal; attribute vec2 aUV;
    uniform mat4 uModel, uViewProjection;
    varying vec3 vPos, vNormal; varying vec2 vUV;
    void main(){vec4 p=uModel*vec4(aPosition,1.0);vPos=p.xyz;vNormal=normalize(mat3(uModel)*aNormal);vUV=aUV;gl_Position=uViewProjection*p;}
  `;
  const FRAG=`
    precision mediump float;
    uniform vec3 uColor,uEye; uniform float uGlow,uPattern,uAlpha,uTextured;
    uniform sampler2D uTexture;
    varying vec3 vPos,vNormal; varying vec2 vUV;
    void main(){
      vec3 n=normalize(vNormal),albedo=uColor;
      if(uPattern>4.5){
        vec3 d=normalize(vPos-uEye);
        float h=clamp(d.y,0.0,1.0);
        vec3 sky=mix(vec3(.070,.128,.147),vec3(.008,.019,.043),pow(h,.6));
        vec2 uv=vec2(atan(d.z,d.x)*44.0,d.y*120.0);
        float star=step(.985,fract(sin(dot(floor(uv),vec2(13.31,7.73)))*617.5))*step(.17,h);
        star*=1.0-smoothstep(.08,.19,length(fract(uv)-.5));
        gl_FragColor=vec4(sky+vec3(.45,.52,.62)*star,1.0);return;
      }
      vec4 tx=vec4(1.0);float windows=0.0;float windowHue=0.0;
      if(uTextured>0.5){tx=texture2D(uTexture,vUV);albedo*=tx.rgb;if(tx.a<0.04)discard;}
      if(uPattern>0.5&&uPattern<1.5){
        vec2 uv=vPos.xz/1.85;vec2 tile=abs(fract(uv)-0.5);
        float grout=smoothstep(0.475,0.495,max(tile.x,tile.y));
        float checker=mod(floor(uv.x)+floor(uv.y),2.0);
        albedo*=0.87+checker*0.12;albedo=mix(albedo,albedo*0.46,grout);
      }
      if(uPattern>1.5&&uPattern<2.5&&uGlow<0.1){float grain=sin(vPos.y*90.0+vPos.x*31.0)*0.012;albedo*=0.98+grain;}
      if(uPattern>2.5&&uPattern<3.5&&abs(n.y)<.6){
        vec2 q=vec2(abs(n.x)>.65?vPos.z:vPos.x,vPos.y)/vec2(1.42,1.53);
        vec2 f=fract(q);float pane=step(.12,f.x)*step(f.x,.86)*step(.17,f.y)*step(f.y,.76);
        float code=mod(floor(q.x)*3.0+floor(q.y)*7.0+floor(vPos.x*.31+vPos.z*.19),9.0);
        windows=pane*step(3.0,code);windowHue=step(6.5,code);
        albedo=mix(albedo*.52,albedo*.90,pane);
        albedo*=.82+.18*step(.09,f.x);
      }
      vec3 ld=normalize(vec3(0.26,1.0,0.44));
      float light=max(dot(n,ld),0.0);
      float second=max(dot(n,normalize(vec3(-0.6,0.32,-0.6))),0.0);
      float center=1.0/(1.0+0.05*dot(vPos.xz,vPos.xz));
      vec3 view=normalize(uEye-vPos),halfV=normalize(ld+view);
      float spec=pow(max(dot(n,halfV),0.0),28.0)*0.22;
      float radius=max(length(vPos.xz),0.1); vec2 outward=vPos.xz/radius;
      vec3 lightPos=vec3(outward.x*12.6,4.7,outward.y*12.6); vec3 toLight=lightPos-vPos;
      float station=1.0/(1.0+0.085*dot(toLight,toLight));
      float spot=max(dot(n,normalize(toLight)),0.0);
      vec3 lit=albedo*(0.43+0.70*light+0.20*second+station*(0.38+0.55*spot))+albedo*center*0.23+vec3(spec)*0.4;
      if(uPattern>0.5&&uPattern<1.5){float rad=length(vPos.xz);float ring=exp(-pow((rad-3.15)*1.2,2.0)); float rim=exp(-pow((rad-10.1)*2.3,2.0)); lit+=vec3(0.025,0.10,0.01)*ring+vec3(0.015,0.045,0.036)*rim;lit*=0.68+0.32*smoothstep(2.5,4.4,rad);}
      if(uPattern>2.5&&uPattern<3.5){lit+=windows*mix(vec3(.055,.18,.21),vec3(.34,.24,.11),windowHue);}
      if(uPattern>3.5&&uPattern<4.5){
        float edge=exp(-pow((abs(vPos.x)-4.8)*.72,2.0)),wet=.50+.50*sin(vPos.z*1.9+sin(vPos.x*3.1));
        lit*=.78+.08*wet;
        lit+=edge*vec3(.015,.085,.087)*(.63+.37*wet)+vec3(.08,.12,.13)*pow(max(dot(n,halfV),0.0),8.0);
      }
      vec3 outColor=mix(lit,albedo,uGlow);
      float fog=smoothstep(20.0,68.0,distance(vPos,uEye));
      outColor=mix(outColor,vec3(0.023,0.036,0.027),fog*0.64);
      gl_FragColor=vec4(outColor,uAlpha*tx.a);
    }
  `;
  function ident(){return [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];}
  function mul(a,b){const out=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let v=0;for(let k=0;k<4;k++)v+=a[k*4+r]*b[c*4+k];out[c*4+r]=v;}return out;}
  function model(p,s,ry=0,rx=0,rz=0){
    const cy=Math.cos(ry),sy=Math.sin(ry),cx=Math.cos(rx),sx=Math.sin(rx),cz=Math.cos(rz),sz=Math.sin(rz);
    const y=[cy,0,-sy,0,0,1,0,0,sy,0,cy,0,0,0,0,1];
    const x=[1,0,0,0,0,cx,sx,0,0,-sx,cx,0,0,0,0,1];
    const z=[cz,sz,0,0,-sz,cz,0,0,0,0,1,0,0,0,0,1];
    const t=ident();t[12]=p[0];t[13]=p[1];t[14]=p[2];
    const sc=ident();sc[0]=s[0];sc[5]=s[1];sc[10]=s[2];
    return mul(mul(mul(mul(t,y),x),z),sc);
  }
  function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2),nf=1/(near-far);return [f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0];}
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  function view(player,eyeHeight=1.72) {
    const y=player.yaw,p=player.pitch,eye=[player.x,eyeHeight,player.z];
    const f=[Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p)];
    const r=[Math.cos(y),0,Math.sin(y)],u=[-Math.sin(y)*Math.sin(p),Math.cos(p),Math.cos(y)*Math.sin(p)];
    return {eye, matrix:[r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,eye),-dot(u,eye),dot(f,eye),1]};
  }
  function geometry(){
    const cube=[],plane=[],cyl=[],torus=[],torusThick=[],bevel=[];
    const push=(arr,p,n,uv)=>arr.push(...p,...n,...uv);
    const face=(arr,pts,n)=>{const uv=[[0,0],[1,0],[1,1],[0,1]];for(const i of [0,1,2,0,2,3])push(arr,pts[i],n,uv[i]);};
    face(cube,[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]],[0,0,1]);
    face(cube,[[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]],[0,0,-1]);
    face(cube,[[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5]],[1,0,0]);
    face(cube,[[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5]],[-1,0,0]);
    face(cube,[[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]],[0,1,0]);
    face(cube,[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]],[0,-1,0]);
    face(plane,[[-.5,-.5,0],[.5,-.5,0],[.5,.5,0],[-.5,.5,0]],[0,0,1]);
    const N=48;
    for(let i=0;i<N;i++){
      const a=i*2*PI/N,b=(i+1)*2*PI/N,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
      for(const k of [0,1,2,0,2,3]){
        const pts=[[ca,-.5,sa],[cb,-.5,sb],[cb,.5,sb],[ca,.5,sa]],ns=[[ca,0,sa],[cb,0,sb],[cb,0,sb],[ca,0,sa]];
        push(cyl,pts[k],ns[k],[i/N+(k===1||k===2?1/N:0),k>=2?1:0]);
      }
      for(const yy of [-.5,.5]){const n=[0,yy>0?1:-1,0];for(const p of [[0,yy,0],[ca,yy,sa],[cb,yy,sb]])push(cyl,p,n,[p[0]*.5+.5,p[2]*.5+.5]);}
    }
    const M=8;
    function makeTorus(target,tube){
      function tp(a,b){const c=Math.cos(a),s=Math.sin(a),q=Math.cos(b),r=Math.sin(b);return [[(1+tube*q)*c,tube*r,(1+tube*q)*s],[q*c,r,q*s]];}
      for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*2*PI/N,b=(i+1)*2*PI/N,c=j*2*PI/M,d=(j+1)*2*PI/M;const pts=[tp(a,c),tp(b,c),tp(b,d),tp(a,d)];for(const k of [0,1,2,0,2,3])push(target,pts[k][0],pts[k][1],[0,0]);}
    }
    makeTorus(torus,.013);makeTorus(torusThick,.085);
    // Chamfered box: separate faces, bevel strips and corner triangles.
    const hi=.5,lo=.365,axis=(i,j,k,a,b,c)=>{const v=[0,0,0];v[i]=a;v[j]=b;v[k]=c;return v;};
    for(let i=0;i<3;i++){const j=(i+1)%3,k=(i+2)%3;for(const a of [-1,1]){
      const n=axis(i,j,k,a,0,0),pts=[axis(i,j,k,a*hi,-lo,-lo),axis(i,j,k,a*hi,lo,-lo),axis(i,j,k,a*hi,lo,lo),axis(i,j,k,a*hi,-lo,lo)];
      face(bevel,pts,n);
    }}
    for(let k=0;k<3;k++){const i=(k+1)%3,j=(k+2)%3;for(const a of [-1,1])for(const b of [-1,1]){
      const n=axis(i,j,k,a/Math.sqrt(2),b/Math.sqrt(2),0);
      face(bevel,[axis(i,j,k,a*hi,b*lo,-lo),axis(i,j,k,a*lo,b*hi,-lo),axis(i,j,k,a*lo,b*hi,lo),axis(i,j,k,a*hi,b*lo,lo)],n);
    }}
    for(const a of [-1,1])for(const b of [-1,1])for(const c of [-1,1]){const n=[a/Math.sqrt(3),b/Math.sqrt(3),c/Math.sqrt(3)];for(const v of [[a*hi,b*lo,c*lo],[a*lo,b*hi,c*lo],[a*lo,b*lo,c*hi]])push(bevel,v,n,[.5,.5]);}
    return {cube,plane,cyl,torus,torusThick,bevel};
  }
  function scene() {
    const objects=[];
    const add=(mesh,p,s,c,ry=0,rx=0,rz=0,glow=0,texture=null,pattern=0,alpha=1,animation=null)=>{
      const item={mesh,p,s,color:color(c),ry,rx,rz,glow,texture,pattern,alpha,animation,matrix:model(p,s,ry,rx,rz)};
      objects.push(item);return item;
    };
    const box=(p,s,c,ry=0,glow=0)=>add('cube',p,s,c,ry,0,0,glow,null,2);
    const cyl=(p,s,c,glow=0)=>add('cyl',p,s,c,0,0,0,glow);
    const ring=(p,s,c,glow=0,ry=0,rx=0,animation=null)=>add('torus',p,s,c,ry,rx,0,glow,null,0,1,animation);
    const label=(p,s,tex,ry=0,rx=0)=>add('plane',p,s,'#ffffff',ry,rx,0,1,tex);
    const metal='#687c79', dark='#172725', charcoal='#34463e', lime='#a3ff12', white='#d8e7d4', green='#526b38';
    add('cyl',[0,-.23,0],[18.2,.44,18.2],'#3c4943',0,0,0,0,null,1);
    // Circular atrium and segmented upper wall. Open skylight; radial overhead beams.
    ring([0,.018,0],[3.25,.30,3.25],lime,1);
    ring([0,.022,0],[9.0,.20,9.0],'#72856f',.35);
    ring([0,.024,0],[10.13,.20,10.13],green,.72);
    ring([0,5.82,0],[17.2,3.4,17.2],charcoal,.12);
    ring([0,5.48,0],[16.7,1,16.7],'#70836c',.4);
    ring([0,6.54,0],[10.2,3.0,10.2],charcoal,.12);
    ring([0,6.45,0],[9.7,.70,9.7],lime,.86);
    // Segmented skylight disk and structural ribs give the atrium a finished roof.
    cyl([0,7.05,0],[9.6,.07,9.6],'#738d89',.63);
    ring([0,6.92,0],[5.3,1.1,5.3],metal,.10);
    ring([0,6.95,0],[2.7,1.1,2.7],metal,.10);
    for(let i=0;i<8;i++){const a=i*PI/4;box([Math.sin(a)*4.7,6.91,-Math.cos(a)*4.7],[.18,.19,9.4],metal,-a);}
    for(let i=0;i<8;i++){const a=i*PI/4+PI/8;box([Math.sin(a)*12.9,6.06,-Math.cos(a)*12.9],[4.4,.17,5.7],'#2b3b34',-a);box([Math.sin(a)*13,5.94,-Math.cos(a)*13],[3.0,.045,.30],white,-a,.85);}
    for(let i=0;i<24;i++){
      const t=i*2*PI/24, x=Math.sin(t), z=-Math.cos(t), ry=-t;
      box([x*18.0,2.7,z*18.0],[4.75,5.4,.52],dark,ry);
      box([x*17.7,4.9,z*17.7],[4.65,.45,.23],metal,ry);
      box([x*17.62,1.25,z*17.62],[4.45,.12,.10],green,ry,.32);
      box([x*17.68,2.80,z*17.68],[4.2,2.9,.11],'#303d36',ry);
      box([x*17.57,3.99,z*17.57],[4.03,.055,.025],'#647568',ry,.18);
      if(i%3===0){
        box([x*17.5,3.0,z*17.5],[.46,6.0,.52],metal,ry);
        box([x*17.16,3.3,z*17.16],[.08,2.7,.06],white,ry,.8);
        box([x*13.45,6.43,z*13.45],[.42,.38,7.0],metal,ry);
      }
    }
    // Dividers between the seven exhibits.
    for(let a=-157.5;a<=157.5;a+=45){
      const t=W.angleRad(a),x=Math.sin(t),z=-Math.cos(t),ry=-t;
      box([x*14.45,2.0,z*14.45],[.52,4.0,6.9],charcoal,ry);
      box([x*14.45,4.1,z*14.45],[.72,.17,6.9],metal,ry);
      box([x*14.45,1.06,z*14.45],[.59,.09,6.85],green,ry,.12);
      box([x*11.1,2.25,z*11.1],[.60,4.5,.35],metal,ry);
      box([x*10.85,2.4,z*10.85],[.12,2.7,.08],white,ry,.68);
    }
    // Main pedestal, elevated lock sculpture, rings and vertical light rails.
    cyl([0,.14,0],[2.47,.28,2.47],dark);
    cyl([0,.36,0],[2.22,.22,2.22],metal);
    cyl([0,.51,0],[1.94,.12,1.94],charcoal);
    ring([0,.26,0],[2.29,.34,2.29],lime,.95);
    ring([0,.56,0],[1.86,.31,1.86],lime,.9);
    ring([0,4.63,0],[2.13,.32,2.13],white,.55);
    ring([0,4.88,0],[1.96,.26,1.96],lime,1);
    for(const a of [0,PI/2,PI,3*PI/2]){
      box([Math.sin(a)*2.02,2.64,Math.cos(a)*2.02],[.055,4.3,.055],lime,a,.8);
    }
    ring([0,1.05,0],[1.62,.24,1.62],lime,.85,0,0,{kind:'scan'});
    add('torusThick',[0,3.32,0],[.91,.84,.91],lime,0,PI/2,0,.96,null,0,1,{kind:'lock'});
    add('cube',[0,2.28,0],[1.90,1.48,.66],lime,0,0,0,.87,null,0,1,{kind:'lock'});
    add('cube',[0,2.28,.36],[1.70,1.28,.07],'#263f17',0,0,0,.20,null,0,1,{kind:'lock'});
    add('cube',[0,2.28,-.36],[1.70,1.28,.07],'#263f17',0,0,0,.20,null,0,1,{kind:'lock'});
    add('cyl',[0,2.43,.40],[.17,.04,.17],'#071006',0,PI/2,0,0,null,0,1,{kind:'lock'});
    add('cube',[0,2.16,.40],[.16,.40,.035],'#071006',0,0,0,0,null,0,1,{kind:'lock'});
    add('cyl',[0,2.43,-.40],[.17,.04,.17],'#071006',0,PI/2,0,0,null,0,1,{kind:'lock'});
    add('cube',[0,2.16,-.40],[.16,.40,.035],'#071006',0,0,0,0,null,0,1,{kind:'lock'});
    add('cyl',[0,2.65,0],[2.04,4.06,2.04],'#a4d998',0,0,0,.30,null,0,.065);
    // Origins vault: a physical sliding gate, with separate side walls and a terminal beyond it.
    for(const side of [-1,1]){
      box([side*3.65,2.25,11.25],[2.3,4.5,.56],charcoal);
      box([side*2.68,2.12,11.00],[.16,4.1,.22],'#78f2d2',0,.85);
      add('cube',[side*1.27,2.03,11.30],[2.54,4.06,.36],metal,0,0,0,0,null,2,1,{kind:'vaultDoor',side});
      add('cube',[side*1.10,2.05,11.08],[.08,3.75,.04],'#a3ff12',0,0,0,.9,null,0,1,{kind:'vaultDoor',side});
      box([side*2.3,.04,13.25],[.12,.04,4.8],'#78f2d2',0,.85);
      for(let i=0;i<5;i++)box([side*3.9,.6+i*.55,15.6],[.85,.34,.85],'#364a49',0,.15);
    }
    box([0,4.36,11.25],[9.6,.68,.62],metal);
    label([0,4.37,10.92],[4.3,.64,1],{kind:'caption',text:'ORIGINS  /  VAULT'},PI);
    box([0,3.1,17.05],[5.7,2.7,.25],metal,PI);
    label([0,3.1,16.90],[5.4,2.27,1],{kind:'brand'},PI);
    box([0,.97,15.42],[2.15,1.86,.78],charcoal);
    label([0,1.57,14.99],[1.85,.43,1],{kind:'caption',text:'MASTER SEAL / E'},PI);
    ring([0,.06,14.3],[1.75,.17,1.75],'#78f2d2',.82);
    // AURA: local, floating research assistant with a luminous face and docking pad.
    const robot=[-3.7,0,6.5],bot=(mesh,p,s,c,g=0,rx=0)=>add(mesh,[robot[0]+p[0],p[1],robot[2]+p[2]],s,c,0,rx,0,g,null,0,1,{kind:'hover',phase:0});
    cyl([robot[0],.055,robot[2]],[.92,.11,.92],metal);
    ring([robot[0],.12,robot[2]],[.79,.21,.79],'#78f2d2',1);
    bot('cube',[0,1.35,0],[.92,.85,.66],'#687c79');
    bot('cube',[0,2.05,0],[1.20,.65,.82],'#d0ded6');
    bot('cube',[0,2.05,.429],[.99,.46,.05],'#112b2b');
    bot('cube',[-.24,2.08,.468],[.17,.12,.04],'#78f2d2',1);
    bot('cube',[.24,2.08,.468],[.17,.12,.04],'#78f2d2',1);
    bot('cube',[0,1.35,.35],[.35,.21,.055],'#78f2d2',.8);
    bot('cube',[-.68,1.43,0],[.27,.51,.38],'#738b84');
    bot('cube',[.68,1.43,0],[.27,.51,.38],'#738b84');
    bot('torus',[0,.97,0],[.38,.4,.38],'#78f2d2',1);
    label([robot[0],2.85,robot[2]+.25],[1.65,.35,1],{kind:'caption',text:'AURA / GUIDE'});

    for (const lab of W.LABS){
      const theta=W.angleRad(lab.angle), s=Math.sin(theta),c=Math.cos(theta),ry=-theta,col=lab.color;
      const point=(x,y,z)=>[s*12.8+c*x-s*z,y,-c*12.8+s*x+c*z];
      const B=(x,y,z,sx,sy,sz,h,glow=0,localRY=0,anim=null)=>add('cube',point(x,y,z),[sx,sy,sz],h,ry+localRY,0,0,glow,null,0,1,anim);
      const P=(x,y,z,sx,sy,tex,rx=0)=>label(point(x,y,z),[sx,sy,1],tex,ry,rx);
      const T=(x,y,z,r,h,colr,rx=0,anim=null)=>ring(point(x,y,z),[r,h,r],colr,.95,ry,rx,anim);
      // An open doorway, with a bright lintel sign.
      B(-3.03,2.15,2.33,.60,4.3,.67,metal);
      B(3.03,2.15,2.33,.60,4.3,.67,metal);
      B(0,4.17,2.33,6.6,.70,.67,metal);
      B(0,3.62,2.42,5.1,.10,.39,dark);
      B(-3.04,1.0,2.68,.46,.08,.09,col,.44);
      B(3.04,1.0,2.68,.46,.08,.09,col,.44);
      B(-2.62,2.15,2.69,.085,3.8,.07,col,.92);
      B(2.62,2.15,2.69,.085,3.8,.07,col,.92);
      B(0,3.80,2.69,5.26,.065,.07,col,.92);
      B(0,4.23,2.70,4.8,.80,.09,dark);
      P(0,4.24,2.76,4.52,.70,{kind:'sign',lab:lab.id});
      // A glowing route on the floor and a threshold plate.
      B(0,.035,2.55,5.32,.055,.36,charcoal);
      B(0,.071,2.58,5.10,.025,.058,col,.89);
      B(-.72,.031,6.4,.06,.02,6.2,col,.75);
      B(.72,.031,6.4,.06,.02,6.2,col,.75);
      // Back exhibition panel and console stand within the bay.
      B(0,2.5,-3.72,5.0,4.3,.35,metal);
      B(0,2.5,-3.48,4.66,3.98,.09,dark);
      B(-2.30,2.5,-3.41,.06,3.9,.06,col,.66);
      B(2.30,2.5,-3.41,.06,3.9,.06,col,.66);
      B(0,.48,-1.78,3.9,.72,1.25,charcoal);
      B(0,.89,-1.78,3.65,.12,1.17,metal);
      B(0,.95,-1.17,3.2,.055,.06,col,.86);
      B(0,1.15,-.22,1.65,.43,.42,metal);
      B(-.77,.96,.02,.08,.30,.04,col,.8);B(.77,.96,.02,.08,.30,.04,col,.8);
      B(0,1.50,.04,1.52,.32,.07,dark);
      P(0,1.50,.086,1.40,.24,{kind:'console',lab:lab.id});
      const live=P(0,2.51,1.07,4.65,2.45,{kind:'live',lab:lab.id});
      live.liveLab=lab.id;
      for(let j=0;j<4;j++){const v=B(-1.6+j*1.06,1.10,.93,.72,.10,.28,col,.95,0,{kind:'wave',phase:j});v.liveLab=lab.id;}
      B(0,.54,-.22,.8,1.0,.48,charcoal);
      // Distinct physical or holographic teaching objects, unique to each algorithm.
      if(lab.id==='caesar'){
        T(0,2.65,-2.90,1.48,2.4,col,PI/2,{kind:'pulse',phase:1});
        P(0,2.65,-2.80,2.62,2.62,{kind:'wheel',lab:lab.id});
        P(0,1.17,-2.60,3.0,.35,{kind:'caption',text:'HELLO  +3  →  KHOOR'});
      } else if(lab.id==='playfair'){
        P(0,2.65,-3.31,3.25,3.25,{kind:'matrix',lab:lab.id});
        T(0,1.03,-1.65,1.30,.50,col,0,{kind:'pulse',phase:2});
      } else if(lab.id==='hill'){
        P(0,2.62,-3.31,4.05,2.8,{kind:'matrix',lab:lab.id});
        B(-1.15,1.12,-1.71,.38,.38,.38,col,.78,0,{kind:'hover',phase:1});
        B(0,1.12,-1.71,.38,.38,.38,col,.78,0,{kind:'hover',phase:2});
        B(1.15,1.12,-1.71,.38,.38,.38,col,.78,0,{kind:'hover',phase:3});
      } else if(lab.id==='des'){
        P(0,2.63,-3.3,4.05,2.88,{kind:'des',lab:lab.id});
        for(let i=0;i<8;i++)B(-1.37+i*.39,1.17,-1.45,.27,.38,.32,col,.35,0,{kind:'wave',phase:i*.50});
      } else if(lab.id==='rsa'){
        P(0,2.62,-3.3,4.05,2.94,{kind:'rsa',lab:lab.id});
        T(-1.02,1.65,-1.74,.32,1.8,col,PI/2);
        T(1.02,1.65,-1.74,.32,1.8,col,PI/2);
        B(-1.02,1.18,-1.74,.10,.48,.12,col,.8);
        B(1.02,1.18,-1.74,.10,.48,.12,col,.8);
      } else if(lab.id==='aes'){
        P(-1.06,2.67,-3.31,2.50,2.64,{kind:'matrix',lab:lab.id});
        for(let i=0;i<4;i++)for(let j=0;j<4;j++)B(.66+j*.34,1.72+i*.38,-2.46,.25,.25,.25,col,.42,0,{kind:'wave',phase:i*1.1+j*.23});
        P(1.19,3.53,-3.28,1.70,.28,{kind:'caption',text:'STATE MATRIX'});
      } else {
        P(0,2.65,-3.30,4.08,2.9,{kind:'hash',lab:lab.id});
        for(let i=0;i<8;i++)B(-1.40+i*.40,1.13,-1.71,.28,.30,.33,col,.7,0,{kind:'wave',phase:i*.7});
      }
    }
    // Portal becomes visible only after the real master seal has been verified.
    const portalStart=objects.length;
    box([0,3.15,16.70],[5.7,2.95,.20],'#203e39',PI);
    label([0,3.1,16.57],[5.3,2.63,1],{kind:'portal'},PI);
    for(const x of [-2.63,2.63])box([x,3.1,16.48],[.09,2.74,.08],'#d9f7a3',0,1);
    ring([0,3.28,16.42],[.34,.34,.34],'#d4ef9f',1,0,PI/2,{kind:'pulse',phase:0});
    objects.slice(portalStart).forEach(o=>o.finalOnly=true);
    // The classified reward chamber is a second walkable 3D scene.
    const roomStart=objects.length;
    const brass='#b8d98b',soft='#82ebd0',wall='#263b3b',frame='#435e58',ink='#142322';
    add('cube',[0,-.21,0],[14,.4,18.8],'#3c4d49',0,0,0,0,null,1);
    box([0,5.5,0],[14,.2,18.8],'#192724');
    box([0,2.7,-9.05],[14,5.4,.4],wall);
    box([0,2.7,9.05],[14,5.4,.4],wall);
    for(const side of [-1,1]){
      box([side*6.82,2.7,0],[.35,5.5,18.2],wall);
      box([side*6.49,4.83,0],[.19,.38,18],frame);
      box([side*6.38,4.58,0],[.08,.07,18],soft,0,.92);
      box([side*2.8,.02,0],[.075,.035,15.8],brass,0,.88);
      box([side*5.8,.03,0],[.09,.04,16],soft,0,.75);
      for(let j=0;j<4;j++){
        const z=[-7,-4.18,4.18,7][j];
        box([side*6.4,2.53,z],[.52,5.06,.46],frame);
        box([side*6.06,2.85,z],[.08,3.4,.13],brass,0,1);
        box([side*3.2,5.25,z],[6.6,.18,.26],frame);
      }
      for(let j=0;j<7;j++){
        const z=-6.75+j*2.18,l=W.LABS[j];
        if(side===1&&j===6)continue;
        if(side===-1&&j===0)continue;
        box([side*6.53,1.08,z],[.23,1.33,1.64],ink);
        box([side*6.37,1.60,z],[.055,.055,1.35],l.color,0,1);
      }
    }
    box([0,4.65,-7.7],[11.8,.22,.24],frame);
    box([0,4.45,-7.68],[9.2,.055,.08],brass,0,1);
    box([0,3.15,-7.38],[7.34,4.62,.25],frame);
    box([0,3.15,-7.18],[7.1,4.33,.16],ink);
    label([0,3.15,-7.08],[6.88,4.30,1],{kind:'certificate'});
    for(const x of [-4.64,4.64]){
      box([x,2.72,-7.05],[.14,4.95,.33],brass,0,.8);
      box([x,2.2,-6.68],[.65,4.1,.46],frame);
    }
    // Trophy pedestal, lit orbital emblem and an unobstructed central route.
    cyl([0,.09,-3.85],[1.55,.18,1.55],frame);
    cyl([0,.30,-3.85],[1.28,.39,1.28],ink);
    cyl([0,.51,-3.85],[1.39,.08,1.39],brass,.75);
    ring([0,.12,-3.85],[1.72,.20,1.72],soft,.95);
    ring([0,.09,-3.85],[2.05,.14,2.05],brass,.7);
    add('torusThick',[0,.84,-3.85],[.38,.38,.38],brass,0,PI/2,0,.92,null,0,1,{kind:'hover',phase:0});
    add('cube',[0,.73,-3.85],[.36,.29,.16],brass,0,0,0,.8,null,0,1,{kind:'hover',phase:0});
    label([0,.28,-2.52],[1.8,.20,1],{kind:'caption',text:'CLAIM / E'});
    // Left statistics, right achievements; accessible from the same room.
    for(const side of [-1,1]){
      box([side*6.28,2.65,0],[.30,3.52,6.82],frame);
      label([side*6.10,2.65,0],[6.54,3.30,1],{kind:side<0?'rewardStats':'rewardBadges'},side<0?PI/2:-PI/2);
      box([side*5.75,.55,0],[.82,1.1,6.5],ink);
      box([side*5.25,.87,0],[.08,.10,6.19],soft,0,.92);
    }
    // Seven color-coded beams in the ceiling reinforce the restored core count.
    W.LABS.forEach((l,i)=>{const x=-4.8+i*1.6;box([x,5.18,-3.3],[.10,.045,8.5],l.color,0,.96);});
    box([0,2.6,8.83],[4.9,4.55,.12],ink);
    label([0,3.6,8.72],[4.65,.72,1],{kind:'caption',text:'RETURN TO ATRIUM / E'},PI);
    for(const x of [-2.5,2.5])box([x,2.5,8.7],[.15,4.65,.12],soft,0,1);
    ring([0,.04,6.9],[2.4,.16,2.4],soft,.95);
    objects.slice(roomStart).forEach(o=>o.zone='reward');
    if(CC.CityScene)objects.push(...CC.CityScene.build());
    return objects;
  }
  // Canvas images are used only for legible signs and exhibit boards, not for the 3D geometry.
  function textureCanvas(spec) {
    if(spec.kind.startsWith('city')&&CC.CityScene)return CC.CityScene.textureCanvas(spec);
    const canvas=document.createElement('canvas');
    if(spec.kind==='certificate'&&spec.data)return CC.Finale.drawCertificate(canvas,spec.data);
    let w=512,h=512;
    if(spec.kind==='sign'||spec.kind==='console'||spec.kind==='caption'||spec.kind==='brand'||spec.kind==='live'){w=768;h=spec.kind==='live'?400:spec.kind==='brand'?256:128;}
    if(['portal','certificate','rewardStats','rewardBadges'].includes(spec.kind)){w=1024;h=512;}
    canvas.width=w;canvas.height=h;const c=canvas.getContext('2d');
    const lab=W.byId(spec.lab),col=lab?.color||'#a3ff12';
    c.fillStyle='#0c150e';c.fillRect(0,0,w,h);
    const text=(v,x,y,size=28,fill='#dfead9',align='center',weight='600')=>{c.font=weight+' '+size+'px '+(['portal','rewardStats','rewardBadges'].includes(spec.kind)?'"Space Grotesk",Arial,sans-serif':'Arial,sans-serif');c.textAlign=align;c.textBaseline='middle';c.fillStyle=fill;c.fillText(v,x,y);};
    const border=()=>{c.strokeStyle='#39543b';c.lineWidth=5;c.strokeRect(4,4,w-8,h-8);};
    if(spec.kind==='sign'){c.fillStyle=col;c.fillRect(18,22,13,h-44);text(lab.name.toUpperCase(),w/2,64,64,'#edf4e9');}
    else if(spec.kind==='console'){border();text('INTERACT  /  E',w/2,35,33,col);text('Run live cipher',w/2,88,27,'#dfead9');}
    else if(spec.kind==='caption'){text(spec.text,w/2,h/2,43,col);}
    else if(spec.kind==='brand'){border();text('ORIGINS',w/2,84,92,'#e9f4e5');text('MASTER PROTOCOL CHAMBER',w/2,181,32,col);}
    else if(spec.kind==='portal'){border();text('ORIGINS ARCHIVE',w/2,83,51,'#d4ef9f');text('ACCESS GRANTED',w/2,315,53,'#8cebd5');text('INTERACT TO ENTER',w/2,370,31);}
    else if(spec.kind==='certificate'){border();text('CERTIFICATE OF COMPLETION',w/2,h/2,41,'#d4ef9f');}
    else if(spec.kind==='rewardStats'){border();text('MISSION SUMMARY',w/2,58,45,'#8cebd5');const d=spec.data;const metrics=d?[[d.labs+'/7','LABS RESTORED'],[d.xp+' XP','EXPERIENCE'],['LEVEL '+d.level,'RESEARCH RANK'],[d.missions+'/8','MISSIONS CLEARED']]:[];metrics.forEach(([v,l],i)=>{const x=256+(i%2)*512,y=145+Math.floor(i/2)*174;c.fillStyle='#1a302d';c.fillRect(x-224,y-22,448,147);text(v,x,y+23,51,'#d4ef9f');text(l,x,y+85,26,'#bed0bf');});text('INTERACT TO VIEW RESEARCH RECORD',w/2,474,26,'#8cebd5');}
    else if(spec.kind==='rewardBadges'){border();text('ACHIEVEMENTS',w/2,57,47,'#8cebd5');const list=spec.data?.badges||[];list.forEach((b,i)=>{const y=130+i*69;c.fillStyle='#233c30';c.fillRect(63,y-25,w-126,53);c.strokeStyle='#d4ef9f';c.lineWidth=5;c.beginPath();c.moveTo(100,y);c.lineTo(110,y+10);c.lineTo(128,y-12);c.stroke();text(b,180,y,36,'#e8f6d2','left');});text('5 / 5 UNLOCKED',w/2,480,26,'#d4ef9f');}
    else if(spec.kind==='live'){
      border();const stage=spec.stage||{title:'Live experiment',detail:'Run the lab to begin',value:''};
      text(stage.title,w/2,42,39,col);
      text(stage.detail.slice(0,76),w/2,86,22,'#e9f4e5');
      if(stage.matrix){
        const rows=stage.matrix,cols=rows[0].length,cell=Math.min(51,200/rows.length,610/cols),left=(w-cell*cols)/2;
        rows.forEach((row,i)=>row.forEach((v,j)=>{const x=left+j*cell,y=115+i*cell;c.fillStyle=(i+j)%2?'#224236':'#355143';c.fillRect(x+2,y+2,cell-4,cell-4);text(String(v),x+cell/2,y+cell/2,cell*.46,col);}));
      }
      const value=stage.value||'',lines=value.match(/.{1,47}/gu)||[''];
      lines.slice(0,stage.matrix?2:5).forEach((line,i)=>text(line,w/2,(stage.matrix?343:152)+i*25,23,col));
      if(lines.length>(stage.matrix?2:5))text('…',w/2,380,19,col);
    }
    else if(spec.kind==='wheel'){
      c.clearRect(0,0,w,h);const cx=w/2,cy=h/2;
      for(let i=0;i<26;i++){
        const a=i*2*PI/26-PI/2,b=(i+1)*2*PI/26-PI/2;
        c.beginPath();c.arc(cx,cy,246,a,b);c.arc(cx,cy,169,b,a,true);c.closePath();
        c.fillStyle=i%2?'#20361e':'#384d2c';c.fill();c.strokeStyle='#8aa86f';c.lineWidth=1.4;c.stroke();
        const mid=(a+b)/2;text(String.fromCharCode(65+i),cx+Math.cos(mid)*210,cy+Math.sin(mid)*210,27,'#e8f7d9');
        text(String.fromCharCode(65+(i+3)%26),cx+Math.cos(mid)*143,cy+Math.sin(mid)*143,24,col);
      }
      c.beginPath();c.arc(cx,cy,113,0,2*PI);c.fillStyle='#0b180b';c.fill();c.strokeStyle=col;c.lineWidth=3;c.stroke();text('+3',cx,cy-5,82,col);text('SHIFT',cx,cy+55,23,'#c9dcca');
    } else if(spec.kind==='matrix'){
      border();
      let vals,title,sub;
      if(lab.id==='playfair'){vals=CC.Playfair.buildSquare('MONARCHY','en').square;title='KEY SQUARE';sub='MONARCHY / BA → IB';}
      else if(lab.id==='hill'){vals=[[6,24,1],[13,16,10],[20,17,15]];title='3 × 3 KEY MATRIX';sub='ACT  →  POH · MOD 26';}
      else {vals=[['00','44','88','CC'],['11','55','99','DD'],['22','66','AA','EE'],['33','77','BB','FF']];title='128-BIT STATE';sub='SUB · SHIFT · MIX · ADD KEY';}
      text(title,w/2,43,31,col);let cell=Math.min(86,330/vals.length),n=vals.length,start=(w-cell*n)/2;
      vals.forEach((row,i)=>row.forEach((v,j)=>{let xx=start+j*cell,yy=85+i*cell;c.fillStyle=(i+j)%2?'#182c17':'#20341d';c.fillRect(xx+3,yy+3,cell-6,cell-6);c.strokeStyle='#63854b';c.lineWidth=1.5;c.strokeRect(xx+3,yy+3,cell-6,cell-6);text(String(v),xx+cell/2,yy+cell/2,Math.min(42,cell*.53),col);}));
      text(sub,w/2,465,24,'#c8d9c0');
    } else if(spec.kind==='des'){
      border();text('16 FEISTEL ROUNDS',w/2,48,32,col);
      for(let i=0;i<16;i++){const x=45+(i%8)*54,y=102+Math.floor(i/8)*110;c.fillStyle='#243324';c.fillRect(x,y,42,65);c.strokeStyle=col;c.lineWidth=2;c.strokeRect(x,y,42,65);text(String(i+1),x+21,y+32,22,col);}
      text('L  ↔  R',w/2,371,67,'#dcead4');text('64-BIT BLOCK · LEGACY',w/2,462,23,col);
    } else if(spec.kind==='rsa'){
      border();text('PUBLIC KEY  /  PRIVATE KEY',w/2,44,26,col);
      for(let i=0;i<2;i++){const x=145+i*222,y=165;c.strokeStyle=col;c.lineWidth=10;c.beginPath();c.arc(x,y,45,0,2*PI);c.stroke();c.beginPath();c.moveTo(x,y+45);c.lineTo(x,y+151);c.lineTo(x+35,y+151);c.moveTo(x,y+115);c.lineTo(x+29,y+115);c.stroke();}
      text('PUBLIC',145,355,23,'#d6e2d6');text('PRIVATE',367,355,23,'#d6e2d6');text('65 → 2790',w/2,433,37,col);text('SMALL DEMO NUMBERS',w/2,478,20,'#b6c4b1');
    } else if(spec.kind==='hash'){
      border();text('MESSAGE  →  DIGEST',w/2,47,31,col);
      const v=CC.Hash.sha256('abc').hex;
      for(let i=0;i<64;i++){const n=parseInt(v[i],16),x=44+(i%16)*27,y=103+Math.floor(i/16)*36;c.fillStyle=n%2?col:'#29402a';c.globalAlpha=n%2?.55+n/35:1;c.fillRect(x,y,20,26);c.globalAlpha=1;}
      text('abc',w/2,303,58,'#e3f1e0');text('BA7816BF…',w/2,379,39,col);text('256 BIT · ONE WAY',w/2,461,26,'#c7dbc2');
    }
    return canvas;
  }
  class Renderer {
    constructor(canvas) {
      this.canvas=canvas;const gl=canvas.getContext('webgl',{antialias:true,alpha:false,premultipliedAlpha:false,powerPreference:'high-performance'});
      if(!gl)throw new Error('WebGL is unavailable.');
      this.gl=gl;
      const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s)||'Shader compile failed');return s;};
      const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,VERT));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p)||'Shader link failed');this.program=p;gl.useProgram(p);
      this.a={};for(const k of ['aPosition','aNormal','aUV'])this.a[k]=gl.getAttribLocation(p,k);
      this.u={};for(const k of ['uModel','uViewProjection','uColor','uEye','uGlow','uPattern','uAlpha','uTextured','uTexture'])this.u[k]=gl.getUniformLocation(p,k);
      this.geometry={}; for(const [name,v] of Object.entries(geometry())){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);this.geometry[name]={buffer:b,count:v.length/8};}
      this.items=scene().sort((a,b)=>b.alpha-a.alpha||a.mesh.localeCompare(b.mesh));
      this.items.forEach(o=>{o.matrix=new Float32Array(o.matrix);o.color=new Float32Array(o.color);});
      this.textures=new Map();
      for(const o of this.items)if(o.texture){const key=JSON.stringify(o.texture);if(!this.textures.has(key)){const b=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,b);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,textureCanvas(o.texture));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);this.textures.set(key,b);}o.glTexture=this.textures.get(key);}
      // A complete 1×1 fallback makes untextured draws valid on all WebGL implementations.
      this.white=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.white);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
      gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(.023,.036,.027,1);gl.uniform1i(this.u.uTexture,0);gl.activeTexture(gl.TEXTURE0);
    }
    draw(player,time,reduced=false,state={}) {
      const gl=this.gl, canvas=this.canvas;
      const pixelLimit=state.quality==='high'?2100000:state.quality==='low'?660000:1250000, maxDpr=Math.sqrt(pixelLimit/Math.max(1,canvas.clientWidth*canvas.clientHeight));
      const dpr=Math.min(window.devicePixelRatio||1,state.quality==='high'?1.85:state.quality==='low'?1:1.45,maxDpr), width=Math.max(1,Math.floor(canvas.clientWidth*dpr)),height=Math.max(1,Math.floor(canvas.clientHeight*dpr));
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
      gl.viewport(0,0,width,height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(this.program);
      const zone=state.zone||'world',cityZone=CC.City?.isCityZone(zone),cam=CC.City?CC.City.camera(player,zone,state.thirdPerson,state.vaultOpen):{player,eyeHeight:1.72,avatar:false};
      const v=view(cam.player,cam.eyeHeight), p=perspective((cityZone||cam.avatar?77:73)*PI/180,width/height,.08,cityZone?170:70);
      gl.uniformMatrix4fv(this.u.uViewProjection,false,new Float32Array(mul(p,v.matrix)));gl.uniform3fv(this.u.uEye,new Float32Array(v.eye));
      let current='',activeTexture=null;const t=reduced?0:time;
      let translucent=false;gl.disable(gl.BLEND);gl.depthMask(true);
      for(const item of this.items){
        if(item.zone==='avatar'){if(!cam.avatar||!CC.CityScene)continue;}
        else if((item.zone||'world')!==zone)continue;
        if(item.texture?.kind==='cityGate'){
          const open=!!state.gateOpen;
          if(item.cityGateKey!==open){gl.bindTexture(gl.TEXTURE_2D,item.glTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,textureCanvas({...item.texture,text:open?'ACCESS GRANTED / E':'LOCKED / E',sub:open?'SERVICE TUNNEL':'CAESAR SECURITY'}));activeTexture=item.glTexture;item.cityGateKey=open;}
        }
        if(item.finalOnly&&!state.final)continue;
        if(item.zone==='reward'&&['certificate','rewardStats','rewardBadges'].includes(item.texture?.kind)&&state.certificate){
          const id=JSON.stringify(state.certificate);
          if(item.rewardTextureKey!==id){gl.bindTexture(gl.TEXTURE_2D,item.glTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,textureCanvas({...item.texture,data:state.certificate}));activeTexture=item.glTexture;item.rewardTextureKey=id;}
        }
        if(item.liveLab&&item.liveLab!==state.experiment?.id)continue;
        if(item.texture?.kind==='live'&&state.experiment){
          const ex=state.experiment,idx=Math.min(ex.stages.length-1, Math.max(0,Math.floor((time-ex.start)/1.65)));
          if(item.lastTrace!==ex||item.lastStage!==idx){gl.bindTexture(gl.TEXTURE_2D,item.glTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,textureCanvas({...item.texture,stage:ex.stages[idx]}));activeTexture=item.glTexture;item.lastTrace=ex;item.lastStage=idx;}
        }
        if(item.alpha<1&&!translucent){translucent=true;gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);}
        if(current!==item.mesh){current=item.mesh;gl.bindBuffer(gl.ARRAY_BUFFER,this.geometry[current].buffer);for(const [name,n,offset] of [['aPosition',3,0],['aNormal',3,12],['aUV',2,24]]){gl.enableVertexAttribArray(this.a[name]);gl.vertexAttribPointer(this.a[name],n,gl.FLOAT,false,32,offset);}}
        let matrix=item.matrix,glow=item.glow;
        if(item.animation){
          const a=item.animation;
          if(a.kind==='avatar'){matrix=CC.CityScene.actorMatrix(item,player,t,!reduced&&!!state.moving,cam.player.yaw);}
          else if(a.kind==='npc'){const np=CC.City.npcPose(a.id,t);matrix=CC.CityScene.actorMatrix(item,np,t,!reduced,cam.player.yaw);}
          else if(a.kind==='fly'){matrix=model([item.p[0],item.p[1],((item.p[2]+t*2.5+80)%62)-31],item.s,item.ry,item.rx);}
          else if(a.kind==='cityDoor'){const k=state.gateOpen?(reduced?1:Math.min(1,Math.max(0,(time-(state.gateOpenedAt??-4))/1.25))):0;matrix=model([item.p[0]+a.side*k*2.55,item.p[1],item.p[2]],item.s,0);}
          else if(a.kind==='vaultDoor'){const opening=state.vaultOpen?(reduced?1:Math.min(1,Math.max(0,(time-(state.vaultOpenedAt??-4))/1.1))):0;matrix=model([item.p[0]+a.side*opening*2.70,item.p[1],item.p[2]],item.s,item.ry,item.rx,item.rz);}
          else if(a.kind==='scan'){const y=1.05+(t*.42%3.45);matrix=model([0,y,0],item.s,item.ry,item.rx,item.rz);}
          else if(a.kind==='lock'){
            const yaw=t*.36,c=Math.cos(yaw),s=Math.sin(yaw),pos=[c*item.p[0]+s*item.p[2],item.p[1]+Math.sin(t*1.6)*.06,-s*item.p[0]+c*item.p[2]];
            matrix=model(pos,item.s,item.ry+yaw,item.rx,item.rz);
          }else if(a.kind==='hover'){matrix=model([item.p[0],item.p[1]+.12*Math.sin(t*2+a.phase),item.p[2]],item.s,item.ry,item.rx,item.rz);}
          else if(a.kind==='wave'||a.kind==='pulse')glow=.32+.58*(.5+.5*Math.sin(t*2.5-a.phase));
        }
        gl.uniformMatrix4fv(this.u.uModel,false,matrix instanceof Float32Array?matrix:new Float32Array(matrix));gl.uniform3fv(this.u.uColor,item.color);gl.uniform1f(this.u.uGlow,glow);gl.uniform1f(this.u.uPattern,item.pattern);gl.uniform1f(this.u.uAlpha,item.alpha);gl.uniform1f(this.u.uTextured,item.glTexture?1:0);
        const tex=item.glTexture||this.white;if(tex!==activeTexture){activeTexture=tex;gl.bindTexture(gl.TEXTURE_2D,tex);}
        gl.drawArrays(gl.TRIANGLES,0,this.geometry[current].count);
      }
      if(translucent){gl.depthMask(true);gl.disable(gl.BLEND);}
    }
  }
  CC.WorldRenderer={Renderer,geometry,scene,textureCanvas,model,view,perspective,mul,VERT,FRAG};
})();
