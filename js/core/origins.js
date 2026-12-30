/* Story, mission progression and executable algorithm traces. No external services. */
(function(){
 'use strict';
 const CC=window.CC,W=CC.CryptoWorld;
 const STORY='The seven protocol cores went offline. AURA, the facility guide, needs a researcher to restore them. Complete each cipher mission, then enter the Origins chamber and restore the master seal.';
 const hints={caesar:'Shift letters by the key; wrap around the alphabet.',playfair:'Use the keyed square: same row, same column, or rectangle.',hill:'Multiply the key matrix by each vector, then reduce modulo 26.',des:'Follow the two Feistel halves through 16 rounds.',rsa:'Use the public exponent and modulus: c = m^e mod n.',aes:'Inspect the state matrix; MixColumns is skipped in the final round.',hash:'SHA-256 produces a fixed-length digest without a decryption key.'};
 const unlocked=completed=>W.LABS.every(l=>completed.has(l.id));
 function profile(completed,final){
   const ids=W.LABS.filter(l=>completed.has(l.id)).map(l=>l.id),count=ids.length,cleared=unlocked(completed)&&!!final,xp=count*100+(cleared?300:0);
   const badges=[];
   if(count)badges.push('First Signal');
   if(['caesar','playfair','hill'].every(id=>ids.includes(id)))badges.push('Classical Scholar');
   if(['des','rsa','aes','hash'].every(id=>ids.includes(id)))badges.push('Modern Analyst');
   if(unlocked(completed))badges.push('Vault Access');
   if(cleared)badges.push('Origins Restored');
   return {xp,level:xp>=1000?5:Math.min(4,1+Math.floor(xp/200)),badges,cleared,unlocked:unlocked(completed),next:W.LABS.find(l=>!completed.has(l.id))?.id||null};
 }
 function guide(completed,final,topic='next',labId){
   const p=profile(completed,final);
   if(topic==='controls')return 'Walk with WASD or touch arrows. Drag to look around. Press E near a terminal; select any lab entrance to jump there.';
   if(topic==='hint')return hints[labId]||hints[p.next]||(p.cleared?'The facility is fully restored. You can replay any experiment.':'All protocol cores recovered. Solve the final cryptography challenge.');
   return p.cleared?'The Origins seal is restored. Mission complete!':p.unlocked?'All seven cores are online. The vault doors are unlocked. Go to the Origins chamber.':'Next objective: restore the '+W.byId(p.next).name+' core. '+hints[p.next];
 }
 const h=s=>String(s??'').replace(/\s/g,'').toUpperCase();
 const matrixHex=m=>m?.map(row=>row.map(v=>Number(v).toString(16).toUpperCase().padStart(2,'0')));
 function trace(id,input,key){
   const r=W.run(id,input,key),stages=[];
   function add(title,detail,value,matrix){stages.push({title,detail,value:String(value??''),matrix});}
   add('Input','Original message or block',input);
   if(id==='caesar'){
     const d=CC.Caesar.encrypt(input,Number(key),'en');
     d.steps.slice(0,6).forEach(v=>add('Shift '+v.from,'('+v.idx+' + '+d.shift+') mod 26',v.from+' → '+v.to));
   }else if(id==='playfair'){
     const d=CC.Playfair.encrypt(input,key,'en');
     add('Key square','Build the keyed alphabet',key,d.square);
     d.steps.slice(0,5).forEach(v=>add('Pair '+v.a+v.b,'Rule: '+v.rule,v.a+v.b+' → '+v.oa+v.ob,d.square));
   }else if(id==='hill'){
     const d=CC.Hill.encrypt(input,key,'en');
     d.steps.slice(0,5).forEach(v=>add('Matrix product','Multiply, then reduce modulo 26',v.block+' → '+v.out+' | '+v.product.join(', ')));
   }else if(id==='des'){
     const d=CC.DES.encryptBlock(h(key),h(input),true);
     add('Initial permutation','Rearrange 64 input bits',d.ip);
     d.rounds.forEach(v=>add('Feistel '+v.round,'Left and right half after round '+v.round,v.L+' | '+v.R));
   }else if(id==='rsa'){
     const [p,q,e]=key.trim().split(/\s+/).map(Number),d=CC.RSA.fromPrimes(p,q,e);
     add('Build modulus','n = p × q',p+' × '+q+' = '+d.n);
     add('Public key','Public exponent and modulus','('+d.e+', '+d.n+')');
     add('Modular exponent','c = m^e mod n',input+'^'+e+' mod '+d.n+' = '+r.output);
   }else if(id==='aes'){
     const d=CC.AES.encryptBlock(CC.util.hexToBytes(h(key)),CC.util.hexToBytes(h(input)),true);
     add('Initial AddRoundKey','Round 0 XOR',d.rounds[0].state,matrixHex(d.rounds[0].grid));
     const v=d.rounds[1];
     add('SubBytes','Round 1 substitution',v.afterSub,matrixHex(v.subGrid));
     add('ShiftRows','Round 1 row rotation',v.afterShift,matrixHex(v.shiftGrid));
     add('MixColumns','Round 1 column mixing',v.afterMix,matrixHex(v.mixGrid));
     add('AddRoundKey','Round 1 XOR',v.afterAdd,matrixHex(v.grid));
     d.rounds.slice(2).forEach(v=>add('Round '+v.round,v.round===d.Nr?'Final round · no MixColumns':'State after AddRoundKey',v.afterAdd,matrixHex(v.grid)));
   }else if(id==='hash'){
     const d=CC.Hash.sha256(input);
     add('Padding','Message padded to 512-bit blocks',d.paddedLength+' bytes / '+d.blockCount+' blocks');
     add('Compression','SHA-256 final eight 32-bit state words',d.words.map(w=>(w>>>0).toString(16).padStart(8,'0')).join(' '));
   }
   add('Result',r.detail,r.output,r.matrix);
   return {result:r,stages};
 }
 function verifyVault(completed,word,number,concept){
   if(!unlocked(completed))return {ok:false,message:'Restore all seven protocol cores first.'};
   const plain=CC.Caesar.encrypt('RULJLQV',23,'en').output;
   const rsa=CC.RSA.encryptNumber(65n,CC.RSA.fromPrimes(61,53,17)).toString();
   if(String(word).trim().toUpperCase()!==plain)return {ok:false,message:'Caesar seal: reverse the shift of 3.'};
   if(String(number).trim()!==rsa)return {ok:false,message:'RSA seal: calculate 65^17 mod (61×53).'};
   if(concept!=='digest')return {ok:false,message:'SHA-256 is a digest, not reversible encryption.'};
   return {ok:true,message:'Master seal restored.',seal:CC.Hash.sha256(plain+'|'+rsa).hex};
 }
 CC.Origins={STORY,unlocked,profile,guide,trace,verifyVault};
})();
