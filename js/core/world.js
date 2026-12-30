/* Null Cipher: original 3D world navigation and missions. */
(function () {
  'use strict';
  const CC = window.CC;
  const TAU = 2*Math.PI;
  const LABS = [
    {id:'caesar',name:'Caesar',subtitle:'Shift chamber',color:'#a3ff12',angle:-135,input:'HELLO',key:'3',inputLabel:'Plaintext',keyLabel:'Shift (0–25)',question:'With the default shift of 3, what ciphertext does HELLO become?',choices:['KHOOR','JGNNC','IFMMP'],correct:0,explanation:'Each letter moves three positions. H→K, E→H, L→O and O→R.'},
    {id:'playfair',name:'Playfair',subtitle:'Digraph grid',color:'#82e7bf',angle:-90,input:'BA',key:'MONARCHY',inputLabel:'Plaintext',keyLabel:'Key word',question:'What is the encrypted pair BA using the MONARCHY key square?',choices:['BI','IB','DB'],correct:1,explanation:'B and A share a column; encryption moves both one row down in the keyed square.'},
    {id:'hill',name:'Hill',subtitle:'Matrix engine',color:'#a3ff12',angle:-45,input:'ACT',key:'6 24 1; 13 16 10; 20 17 15',inputLabel:'Plaintext',keyLabel:'Key matrix (rows separated by semicolons)',question:'Using the default 3×3 key matrix, what does ACT become?',choices:['QOH','CAT','POH'],correct:2,explanation:'K × [0, 2, 19] mod 26 = [15, 14, 7], which gives POH.'},
    {id:'des',name:'DES',subtitle:'Feistel reactor',color:'#f2ce83',angle:0,input:'0123456789ABCDEF',key:'133457799BBCDFF1',inputLabel:'64-bit plaintext block (16 hex digits)',keyLabel:'DES key (16 hex digits)',question:'How many Feistel rounds are in DES?',choices:['10','16','32'],correct:1,explanation:'DES processes 64-bit blocks through 16 Feistel rounds. It is obsolete for new security systems.'},
    {id:'rsa',name:'RSA',subtitle:'Public-key vault',color:'#b5b8ff',angle:45,input:'65',key:'61 53 17',inputLabel:'Message integer m',keyLabel:'Small demo primes p q and exponent e',question:'For the demo p=61, q=53, e=17 and m=65, what is the ciphertext?',choices:['65','3233','2790'],correct:2,explanation:'n=61×53=3233 and c=65^17 mod 3233=2790. These tiny numbers are educational only.'},
    {id:'aes',name:'AES',subtitle:'State matrix reactor',color:'#a3ff12',angle:90,input:'00112233445566778899AABBCCDDEEFF',key:'000102030405060708090A0B0C0D0E0F',inputLabel:'128-bit plaintext block (32 hex digits)',keyLabel:'AES key (32, 48 or 64 hex digits)',question:'Which transformation is omitted in the final AES encryption round?',choices:['MixColumns','SubBytes','AddRoundKey'],correct:0,explanation:'The final AES round has SubBytes, ShiftRows and AddRoundKey, but no MixColumns.'},
    {id:'hash',name:'SHA-256',subtitle:'Fingerprint chamber',color:'#7dded9',angle:135,input:'abc',key:null,inputLabel:'Message',question:'Which statement describes SHA-256?',choices:['It decrypts with the same key.','It produces a 256-bit one-way digest.','It always produces the original text.'],correct:1,explanation:'SHA-256 is keyless and one-way, with a fixed 256-bit digest; it is not encryption.'}
  ];
  const byId = id=>LABS.find(l=>l.id===id);
  const angleRad = deg=>deg*Math.PI/180;
  const R=17.4, CENTER=2.6, STATION_RADIUS=12.8;
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  function stationPoint(lab,r=STATION_RADIUS,x=0) {
    const t=angleRad(lab.angle);
    return {x:Math.sin(t)*r+Math.cos(t)*x,z:-Math.cos(t)*r+Math.sin(t)*x};
  }
  function spawn() {return {x:0,z:6.55,yaw:0,pitch:0};}
  function teleport(id) {const lab=byId(id);if(!lab)return spawn();const p=stationPoint(lab,9.6);return {...p,yaw:angleRad(lab.angle),pitch:0};}
  // Radial bay partitions and the console/exhibit plinths are solid. Entrances remain open.
  const obstacles = [];
  for(let a=-157.5;a<=157.5;a+=45) {
    const t=angleRad(a);
    obstacles.push({a:{x:Math.sin(t)*11.0,z:-Math.cos(t)*11.0},b:{x:Math.sin(t)*17.8,z:-Math.cos(t)*17.8},r:.28});
  }
  LABS.forEach(l=>{
    const exhibit=stationPoint(l,14.65),console=stationPoint(l,13.02);
    obstacles.push({a:exhibit,b:exhibit,r:1.25},{a:console,b:console,r:.65});
    for(const x of [-3.03,3.03]){const pillar=stationPoint(l,10.47,x);obstacles.push({a:pillar,b:pillar,r:.45});}
  });
  function distanceSegment(x,z,a,b) {
    const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz;
    const t=len?clamp(((x-a.x)*dx+(z-a.z)*dz)/len,0,1):0;
    return Math.hypot(x-(a.x+t*dx),z-(a.z+t*dz));
  }
  function isWalkable(x,z,vaultOpen=false) {
    if(!vaultOpen&&z>10.8&&Math.abs(x)<z*Math.tan(Math.PI/8))return false;
    if(z>10.7&&z<11.85&&Math.abs(x)>2.05&&Math.abs(x)<4.9)return false;
    if(vaultOpen&&z>15.0&&Math.abs(x)<1.1)return false;
    if(Math.hypot(x,z)>R-.38||Math.hypot(x,z)<CENTER+.35)return false;
    return !obstacles.some(o=>distanceSegment(x,z,o.a,o.b)<o.r+.32);
  }
  function move(player,forward,side,dt,vaultOpen=false) {
    const c=Math.cos(player.yaw),s=Math.sin(player.yaw);
    const magnitude=Math.hypot(forward,side)||1, speed=4.05*Math.min(.08,Math.max(0,dt));
    const f=forward/Math.max(1,magnitude), a=side/Math.max(1,magnitude);
    const dx=(s*f+c*a)*speed,dz=(-c*f+s*a)*speed;
    let x=player.x,z=player.z;
    if(isWalkable(x+dx,z,vaultOpen))x+=dx;
    if(isWalkable(x,z+dz,vaultOpen))z+=dz;
    return {...player,x,z};
  }
  function look(player,dx,dy) {
    return {...player,yaw:((player.yaw+dx)%TAU+TAU)%TAU,pitch:clamp(player.pitch+dy,-1.05,1.05)};
  }
  function nearest(player) {
    let best=null;
    for(const lab of LABS){
      const p=stationPoint(lab,12.7);
      const dist=Math.hypot(p.x-player.x,p.z-player.z);
      if(!best||dist<best.distance)best={id:lab.id,distance:dist};
    }
    return best&&best.distance<=3.9?best:null;
  }
  function hex(s,len) {
    const str=String(s).replace(/\s+/g,'').toUpperCase();
    if(!/^[0-9A-F]+$/.test(str)||!len.includes(str.length))throw new Error('Enter '+len.join(' or ')+' hexadecimal digits.');
    return str;
  }
  function run(id,input,key) {
    const lab=byId(id);if(!lab)throw new Error('Unknown lab.');
    input=String(input??'');key=String(key??'');
    if(input.length>512||key.length>180)throw new Error('Please use a shorter input in the 3D lab.');
    switch(id){
      case 'caesar': {
        if(!/^\d{1,2}$/.test(key.trim())||Number(key)>25)throw new Error('Enter a shift from 0 to 25.');
        return {output:CC.Caesar.encrypt(input,Number(key),'en').output,detail:'Each Latin letter shifted by '+Number(key)+'.'};
      }
      case 'playfair': {
        const r=CC.Playfair.encrypt(input,key,'en');
        return {output:r.output,detail:'Key square · '+r.steps.length+' letter pairs processed.',matrix:r.square};
      }
      case 'hill': {
        const r=CC.Hill.encrypt(input,key,'en');
        return {output:r.output,detail:'Matrix multiplication modulo 26.'};
      }
      case 'des': {
        const r=CC.DES.encryptBlock(hex(key,[16]),hex(input,[16]),true);
        return {output:r.hex,detail:'16 Feistel rounds · 64-bit block. Educational legacy algorithm.'};
      }
      case 'rsa': {
        const k=key.trim().split(/\s+/);
        if(k.length!==3||k.some(x=>!/^\d{1,5}$/.test(x)))throw new Error('Enter three small integers: p q e.');
        const [p,q,e]=k.map(Number);
        const prime=n=>{if(n<2)return false;for(let i=2;i*i<=n;i++)if(n%i===0)return false;return true;};
        if(p===q||!prime(p)||!prime(q)||p*q>100000000)throw new Error('Use two distinct small prime numbers.');
        if(!/^\d{1,9}$/.test(input.trim()))throw new Error('Enter a nonnegative message integer.');
        const rk=CC.RSA.fromPrimes(p,q,e), m=BigInt(input.trim());
        if(m>=BigInt(rk.n))throw new Error('The message must be smaller than n.');
        return {output:CC.RSA.encryptNumber(m,rk).toString(),detail:'Public key (e='+rk.e+', n='+rk.n+') · small textbook demonstration.'};
      }
      case 'aes': {
        const k=hex(key,[32,48,64]),block=hex(input,[32]);
        const r=CC.AES.encryptBlock(CC.util.hexToBytes(k),CC.util.hexToBytes(block),true);
        return {output:r.hex,detail:r.Nr+' encryption rounds · 128-bit block.',matrix:r.rounds.at(-1).grid.map(row=>row.map(v=>v.toString(16).toUpperCase().padStart(2,'0')))};
      }
      case 'hash': return {output:CC.Hash.sha256(input).hex,detail:'256-bit message digest · no key and no decryption.'};
    }
  }
  function answer(id,choice){const l=byId(id);return !!l&&l.correct===Number(choice);}
  CC.CryptoWorld={LABS,byId,angleRad,stationPoint,spawn,teleport,isWalkable,move,look,nearest,run,answer};
})();
