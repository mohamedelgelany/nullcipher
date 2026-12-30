/* ===== Crypto World: walk, experiment, solve missions in the 3D atrium ===== */
(function(){
  'use strict';
  const CC=window.CC, W=CC.CryptoWorld, O=CC.Origins, F=CC.Finale, C=CC.City, ui=CC.ui, esc=ui.esc;
  const STORE='nullcipher-world-progress-v1';
  const FINAL='nullcipher-origins-final-v1', SOUND='nullcipher-origins-sound', REWARD='nullcipher-origins-reward-v1';
  const GATE='nullcipher-city-gate-v1', RELAY='nullcipher-city-relay-v1', CAMERA='nullcipher-city-camera-v1', QUALITY='nullcipher-city-quality-v1';
  function getSetting(k,f){try{return localStorage.getItem(k)||f;}catch{return f;}}
  function saveSetting(k,v){try{localStorage.setItem(k,String(v));}catch{}}
  function readReward(){try{const v=JSON.parse(localStorage.getItem(REWARD)||'{}');return {name:F.cleanName(v.name),issued:typeof v.issued==='string'?v.issued:''};}catch{return {name:F.DEFAULT_NAME,issued:''};}}
  function readFlag(key,fallback=false){try{const v=localStorage.getItem(key);return v===null?fallback:v==='true';}catch{return fallback;}}
  function readProgress(){try{const parsed=JSON.parse(localStorage.getItem(STORE)||'[]');return new Set(Array.isArray(parsed)?parsed.filter(id=>W.byId(id)):[]);}catch{return new Set();}}
  CC.views.world=function(root){
    let player=C.spawn(), completed=readProgress(), activeLab=null, selected=null, lastNear=null, renderer=null, raf=0, last=0, elapsed=0, mapTick=0, frameTick=0, drag=null, failed=false;
    let final=O.unlocked(completed)&&readFlag(FINAL), sound=readFlag(SOUND,true), vaultOpenedAt=-5, experiment=null, lastTrace=null, effect=null;
    let zone='city',cinematic=null,reward=readReward(),rewardData=null;
    let gateOpen=readFlag(GATE),relayOpen=gateOpen&&readFlag(RELAY),gateOpenedAt=-5,thirdPerson=readFlag(CAMERA,true),quality=getSetting(QUALITY,window.matchMedia('(pointer: coarse)').matches?'balanced':'high'),moving=false;
    if(!['high','balanced','low'].includes(quality))quality='balanced';
    const keys=new Set(), touches=new Set(), reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    root.innerHTML=`
      <header class="cw-header">
        <div><span class="eyebrow">Open-world cryptography experience</span><h2 class="sec-title">Null Cipher: Cyber City</h2><p class="sec-sub">Explore the neon research district, visit the seven cipher laboratories, recover the Origins seal, and unlock encrypted transit routes.</p></div>
      </header>
      <div class="cw-profile"><div><span>RESEARCHER</span><b id="cw-rank">Level 1</b></div><div><span>EXPERIENCE</span><b id="cw-xp">0 XP</b></div><div class="cw-profile-badges"><span>ACHIEVEMENTS</span><b id="cw-achievements">Complete your first mission</b></div><button type="button" class="btn ghost small" id="cw-sound">Sound on</button></div>
      <div class="cc-city-toolbar"><div class="cc-city-live"><i></i><span id="cw-zone-name">Cyber City / Research district</span></div><div class="cc-city-tools"><button type="button" id="cw-camera" class="btn ghost small">Third person</button><label class="cc-quality">Graphics <select id="cw-quality" aria-label="Graphics quality"><option value="high">High</option><option value="balanced">Balanced</option><option value="low">Low</option></select></label><button type="button" id="cw-city-home" class="btn small">City plaza</button></div></div>
      <div class="cw-shell">
        <div class="cw-viewport" id="cw-viewport">
          <canvas class="cw-canvas" id="cw-canvas" tabindex="0" aria-label="3D cryptography research facility. Use WASD to move, arrow keys or drag to look, E to interact."></canvas>
          <div class="cw-fallback" id="cw-fallback" hidden><div><b>3D graphics unavailable</b><p>WebGL is unavailable or the graphics context was lost. Select a laboratory below to run the real cipher experiments and missions in accessible mode.</p></div></div>
          <div class="cw-hud">
            <div class="cw-hud-top">
              <div class="cw-brand"><i class="cw-logo"></i><div><b>Cyber City</b><small id="cw-location">Research district</small></div></div>
              <div><canvas id="cw-map" class="cw-map" width="200" height="200" aria-label="Interactive map of the current area; city buildings can be selected using the district map buttons below." title="Click a city building to travel"></canvas><span class="cw-map-label" id="cw-map-label">MINIMAP</span></div>
            </div>
            <div class="cw-hud-bottom">
              <div class="cw-keyhelp"><span><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> Move</span><span>Drag to look</span><span><kbd>E</kbd> Interact</span><span><kbd>Shift</kbd> Sprint</span></div>
              <div class="cw-keyhelp"><span><kbd>V</kbd> Camera</span><span>← → Turn</span></div>
            </div>
          </div>
          <div id="cw-crosshair" class="cw-crosshair" aria-hidden="true"></div>
          <div class="cw-trace-hud" id="cw-trace-hud" hidden><strong id="cw-trace-title"></strong><button type="button" class="btn ghost small" id="cw-replay">Replay</button><button type="button" class="btn ghost small" id="cw-trace-end">Close visualization</button></div>
          <div class="cw-prompt"><span class="cw-prompt-label" id="cw-prompt-label">Walk to a laboratory or select an entrance below.</span><button type="button" class="btn" id="cw-interact" hidden>Interact with lab</button></div>
          <div class="cw-controls" aria-label="Touch movement controls"><div class="cw-arrows"><span></span><button type="button" class="cw-touch-btn" data-cw-key="w" aria-label="Move forward">↑</button><span></span><button type="button" class="cw-touch-btn" data-cw-key="a" aria-label="Strafe left">←</button><button type="button" class="cw-touch-btn" data-cw-key="s" aria-label="Move backward">↓</button><button type="button" class="cw-touch-btn" data-cw-key="d" aria-label="Strafe right">→</button></div></div>
          <div class="cw-touch-turn" aria-label="Touch look controls"><button type="button" class="cw-touch-btn" data-cw-key="arrowleft" aria-label="Turn left">↶</button><button type="button" class="cw-touch-btn" data-cw-key="arrowright" aria-label="Turn right">↷</button></div>
          <div class="cw-finale" id="cw-finale" role="dialog" aria-modal="true" aria-label="Origins victory cinematic" hidden><div class="cw-finale-top"><span>NULL CIPHER / ORIGINS</span><button type="button" id="cw-finale-skip" class="btn ghost small">Skip cinematic</button></div><div class="cw-finale-caption"><div class="cw-finale-rule"></div><span id="cw-finale-tag"></span><h3 id="cw-finale-title"></h3><p id="cw-finale-line"></p><div class="cw-finale-progress"><i id="cw-finale-progress"></i></div></div></div>
          <div class="cw-dialog" id="cw-dialog" role="dialog" aria-modal="true" aria-label="Cryptography experiment and mission" hidden><div class="cw-dialog-panel" id="cw-dialog-panel"></div></div>
        </div>
        <div class="cw-footer">
          <div><div class="cw-progress-label"><strong id="cw-count">0 / 7</strong> labs completed</div><div class="cw-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="7" aria-valuenow="0" aria-label="Missions completed"><span id="cw-progress-fill"></span></div></div>
          <span class="case-note" id="cw-ready-status">Explore the atrium</span>
          <div class="row"><button type="button" class="btn ghost small" id="cw-home">Return to atrium</button><button type="button" class="btn ghost small" id="cw-reset">Reset missions</button></div>
        </div>
      </div>
      <section class="cc-city-directory"><div class="cc-city-dir-head"><div><h3>District map</h3><p>Choose an entrance to travel there, then interact with the building or terminal.</p></div><span id="cw-city-route-status" class="case-note">Service access locked</span></div><div class="cc-city-destinations" id="cw-city-districts"></div></section>
      <div class="cw-story-grid"><div class="cw-story-card"><div class="cw-aura-icon">◉</div><div><h3>AURA // Research guide</h3><p id="cw-objective"></p><button class="btn ghost small" type="button" id="cw-guide">Talk to AURA</button></div></div><div class="cw-story-card cw-vault-card"><div class="cw-aura-icon">◇</div><div><h3>Origins chamber</h3><p id="cw-vault-status">Locked · restore seven cores.</p><button class="btn ghost small" type="button" id="cw-vault">Go to vault entrance</button></div></div></div>
      <div class="cw-reward-card" id="cw-reward-card"><div class="cw-reward-emblem" aria-hidden="true">✦</div><div class="cw-reward-copy"><span class="eyebrow">Origins archive</span><h3>Hall of completion</h3><p id="cw-reward-status">Locked until you restore the master seal.</p></div><div class="cw-reward-actions"><button class="btn small" id="cw-enter-reward" disabled>Enter reward room</button><button class="btn ghost small" id="cw-certificate-shortcut" disabled>Certificate</button><button class="btn ghost small" id="cw-replay-finale" disabled>Replay ending</button></div></div>
      <div class="cw-stations" id="cw-stations" aria-label="Laboratory entrances"></div>
      <p class="cw-muted">The world is a learning layer over the original project. The labs use the existing JavaScript cipher implementations; textbook examples, DES and historical ciphers are for education, not production security.</p>
    `;
    const $=s=>root.querySelector(s);
    const canvas=$('#cw-canvas'),map=$('#cw-map'),prompt=$('#cw-prompt-label'),interact=$('#cw-interact'),dialog=$('#cw-dialog'),panel=$('#cw-dialog-panel');
    const active=()=>root.classList.contains('active');
    const coarse=window.matchMedia('(pointer: coarse)');
    function saveProgress(){try{localStorage.setItem(STORE,JSON.stringify([...completed]));}catch{}}
    function saveFinal(){try{localStorage.setItem(FINAL,String(final));}catch{}}
    function refreshReward(){
      if(!F.canEnter(completed,final)){rewardData=null;return;}
      rewardData=F.certificate(completed,final,reward.name,reward.issued);reward={name:rewardData.name,issued:rewardData.issued};
      try{localStorage.setItem(REWARD,JSON.stringify(reward));}catch{}
    }
    function cancelFinale(){cinematic=null;$('#cw-finale').hidden=true;keys.clear();touches.clear();}
    function enterReward(showCertificate=false){
      if(!F.canEnter(completed,final)){ui.toast('Restore the master seal to unlock the archive.');return;}
      cancelFinale();hideTrace();refreshReward();activeLab=null;dialog.hidden=true;zone='reward';player=failed?F.spawn():{x:0,z:1.5,yaw:0,pitch:.11};lastNear=null;
      updatePrompt(true);drawMap();if(failed||showCertificate)openReward('certificate');else canvas.focus({preventScroll:true});
    }
    function returnToAtrium(){cancelFinale();hideTrace();activeLab=null;dialog.hidden=true;zone='world';player=W.spawn();updatePrompt(true);drawMap();if(!failed)canvas.focus({preventScroll:true});}
    function startFinale(){
      if(!F.canEnter(completed,final))return;
      refreshReward();hideTrace();activeLab=null;dialog.hidden=true;keys.clear();touches.clear();drag=null;
      if(failed||reduced.matches){enterReward(true);return;}
      cinematic={start:elapsed,phase:-1};$('#cw-finale').hidden=false;$('#cw-finale-skip').focus();playFx('vault');tickFinale();
    }
    function tickFinale(){
      if(!cinematic)return;
      const t=elapsed-cinematic.start;
      if(t>=F.DURATION){enterReward();return;}
      const shot=F.camera(t);zone=shot.zone;player=shot.player;
      if(cinematic.phase!==shot.phase){
        cinematic.phase=shot.phase;const phase=F.phases[shot.phase];$('#cw-finale-tag').textContent=phase.tag;$('#cw-finale-title').textContent=phase.title;$('#cw-finale-line').textContent=phase.line;$('#cw-finale').setAttribute('data-phase',String(shot.phase));
      }
      $('#cw-finale-progress').style.width=(100*t/F.DURATION)+'%';
    }
    function drawCertificatePreview(){
      const preview=$('#cw-certificate-preview'),link=$('#cw-download-certificate');if(!preview||!link||!rewardData)return;
      try{F.drawCertificate(preview,rewardData);link.href=preview.toDataURL('image/png');link.hidden=false;$('#cw-cert-feedback').textContent='PNG certificate ready to save.';}
      catch(e){link.hidden=true;$('#cw-cert-feedback').textContent='Certificate image could not be generated in this browser.';}
    }
    function openReward(tab='certificate'){
      if(!F.canEnter(completed,final))return;refreshReward();hideTrace();activeLab={id:'reward'};keys.clear();touches.clear();drag=null;
      const d=rewardData;const tabs='<div class="cw-reward-tabs"><button type="button" class="btn ghost small" data-cw-reward-tab="certificate">Certificate</button><button type="button" class="btn ghost small" data-cw-reward-tab="statistics">Statistics</button><button type="button" class="btn ghost small" data-cw-reward-tab="achievements">Achievements</button></div>';
      const body=tab==='statistics'?'<div class="cw-reward-metrics">'+[[d.labs+'/7','Core laboratories'],[d.missions+'/8','Missions cleared'],[d.xp+' XP','Experience'],['Level '+d.level,'Rank']].map(([v,l])=>'<div><b>'+esc(v)+'</b><small>'+esc(l)+'</small></div>').join('')+'</div><p class="cw-muted">Master seal</p><code class="cw-master-digest">'+esc(d.seal)+'</code>':tab==='achievements'?'<ul class="cw-reward-badges">'+d.badges.map(b=>'<li><span>✓</span>'+esc(b)+'</li>').join('')+'</ul>':'<div class="field"><label for="cw-certificate-name">Name on certificate</label><input type="text" dir="auto" maxlength="80" id="cw-certificate-name" value="'+esc(d.name)+'"></div><canvas id="cw-certificate-preview" class="cw-certificate-preview" aria-label="Personalized certificate of completion"></canvas><div class="cw-reward-download"><a id="cw-download-certificate" class="btn small" download="NullCipher_Origins_Certificate.png" href="#" hidden>Save certificate (PNG)</a><span id="cw-cert-feedback" class="cw-muted" role="status"></span></div><p class="cw-muted">A project achievement certificate, not an accredited qualification.</p>';
      panel.innerHTML='<div class="cw-dialog-header"><div><span>ORIGINS ARCHIVE · ACCESS GRANTED</span><h3>Hall of completion</h3></div><button type="button" class="cw-close" id="cw-close" aria-label="Close archive">×</button></div>'+tabs+body;
      dialog.hidden=false;$('#cw-close').addEventListener('click',closeLab);$('#cw-close').focus();
      const name=$('#cw-certificate-name');if(tab==='certificate'&&name){drawCertificatePreview();name.addEventListener('input',()=>{reward.name=F.cleanName(name.value);refreshReward();drawCertificatePreview();});name.addEventListener('change',()=>{name.value=reward.name;});}
    }
    function playFx(name){if(!sound||typeof Audio==='undefined')return;try{if(effect)effect.pause();effect=new Audio('audio/'+name+'.mp3');effect.volume=.65;effect.play().catch(()=>{});}catch{}}
    function syncSound(){$('#cw-sound').textContent=sound?'Sound on':'Sound off';$('#cw-sound').setAttribute('aria-pressed',String(sound));}
    function hideTrace(){experiment=null;$('#cw-trace-hud').hidden=true;}
    function labContext(){return W.nearest(player)?.id||O.profile(completed,final).next;}
    function syncCamera(){
      $('#cw-camera').textContent=thirdPerson?'Third person · V':'First person · V';
      $('#cw-camera').setAttribute('aria-pressed',String(thirdPerson));$('#cw-quality').value=quality;
    }
    function toggleCamera(){thirdPerson=!thirdPerson;saveSetting(CAMERA,thirdPerson);syncCamera();}
    function cityDirectory(){
      const extra={id:'tunnel',name:'Encrypted service tunnel',desc:gateOpen?(relayOpen?'Relay route unlocked':'Tunnel unlocked · RSA relay ahead'):'Locked · Caesar seal',color:'#ffd18b'};
      $('#cw-city-districts').innerHTML=[...C.BUILDINGS,extra].map((b,i)=>'<button class="cc-city-destination" type="button" data-cw-city="'+esc(b.id)+'" style="--district:'+b.color+'"><span class="cc-district-icon">'+(i===0?'▥':i===5?'◇':'▣')+'</span><span><b>'+esc(b.name)+'</b><small>'+esc(b.desc)+'</small></span><span class="cc-district-arrow">↗</span></button>').join('');
      $('#cw-city-route-status').textContent=relayOpen?'Service relay unlocked ✓':gateOpen?'Tunnel access granted ✓':'Service access locked';
    }
    function travel(zoneName,pos){
      cancelFinale();hideTrace();activeLab=null;dialog.hidden=true;zone=zoneName;player=pos||C.spawn(zoneName);lastNear=null;moving=false;
      updatePrompt(true);drawMap();if(!failed)canvas.focus({preventScroll:true});
    }
    function goCity(id){
      if(id==='tunnel'){travel('city',C.TUNNEL);if(failed)actCity({id:'tunnel'});return;}
      const b=C.BUILDINGS.find(b=>b.id===id);if(!b)return;travel('city',C.entry(b));if(failed)actCity(b);
    }
    function cityModal(title,sub,body){
      cancelFinale();hideTrace();activeLab={id:'city-dialog'};keys.clear();touches.clear();drag=null;
      panel.innerHTML='<div class="cw-dialog-header"><div><span>'+esc(sub)+'</span><h3>'+esc(title)+'</h3></div><button type="button" class="cw-close" id="cw-close" aria-label="Close terminal">×</button></div>'+body;
      dialog.hidden=false;$('#cw-close').addEventListener('click',closeLab);$('#cw-close').focus();playFx('terminal');
    }
    function cityGate(){
      if(gateOpen){travel('tunnel');if(failed)relayDialog();return;}
      cityModal('Encrypted service access','CAESAR AUTHORIZATION','<p>Decrypt <code>VHFUHW</code> with shift 3 to unlock the service tunnel.</p><div class="field"><label for="cw-gate-answer">Access word</label><input id="cw-gate-answer" maxlength="30" placeholder="Enter plaintext" dir="ltr"></div><button type="button" class="btn small" id="cw-gate-verify">Authenticate</button><div class="cw-feedback" id="cw-gate-feedback" role="status"></div>');
      const submit=()=>{if(gateOpen){travel('tunnel');if(failed)relayDialog();return;}const ok=C.verifyGate($('#cw-gate-answer').value);$('#cw-gate-feedback').textContent=ok?'Access granted · service tunnel unlocked.':'Reverse the Caesar shift by three.';$('#cw-gate-feedback').className='cw-feedback '+(ok?'good':'bad');if(ok){gateOpen=true;gateOpenedAt=elapsed;saveSetting(GATE,true);cityDirectory();playFx('vault');$('#cw-gate-verify').textContent='Enter tunnel';}};
      $('#cw-gate-verify').addEventListener('click',submit);
    }
    function relayDialog(){
      if(!gateOpen){cityGate();return;}
      if(relayOpen){travel('roof');if(failed)roofConsole();return;}
      cityModal('Encrypted elevator relay','RSA AUTHORIZATION','<p>Calculate the training ciphertext: <code>65^17 mod (61 × 53)</code>.</p><div class="field"><label for="cw-relay-answer">RSA ciphertext</label><input id="cw-relay-answer" maxlength="12" inputmode="numeric" placeholder="Integer ciphertext"></div><button type="button" id="cw-relay-verify" class="btn small">Authorize elevator</button><div class="cw-feedback" id="cw-relay-feedback" role="status"></div>');
      $('#cw-relay-verify').addEventListener('click',()=>{if(relayOpen){travel('roof');if(failed)roofConsole();return;}const ok=C.verifyRelay($('#cw-relay-answer').value);$('#cw-relay-feedback').textContent=ok?'Relay authorized. Press again to ride the elevator.':'Check the modulus and modular exponentiation.';$('#cw-relay-feedback').className='cw-feedback '+(ok?'good':'bad');if(ok){relayOpen=true;saveSetting(RELAY,true);cityDirectory();playFx('mission');$('#cw-relay-verify').textContent='Ride elevator';}});
    }
    function roofConsole(){cityModal('Skyline observatory','CITY NETWORK STATUS','<div class="cw-reward-metrics"><div><b>'+completed.size+'/7</b><small>Protocol cores restored</small></div><div><b>'+O.profile(completed,final).xp+' XP</b><small>Research experience</small></div><div><b>'+(gateOpen?'Open':'Locked')+'</b><small>Service tunnel</small></div><div><b>'+(relayOpen?'Open':'Locked')+'</b><small>Encrypted relay</small></div></div><p>Every institute connects back to your existing Origins missions.</p><button type="button" class="btn small" data-cw-city-return="true">Return to city</button>');}
    function actCity(target){
      const t=target||C.target(zone,player,reduced.matches?0:elapsed);if(!t){ui.toast('Move closer to a building, researcher or terminal.');return;}
      if(t.id==='cityexit'){travel('city');return;}
      if(t.id==='roofconsole'){roofConsole();return;}
      if(t.id==='relay'){relayDialog();return;}
      if(t.id==='tunnel'){cityGate();return;}
      if(t.id==='research'){returnToAtrium();return;}
      if(t.id==='hash'){jump('hash');return;}
      if(t.id==='transit'){cityModal('Transit & observation','ELEVATOR TERMINAL','<p>Ride the public lift to the observation roof, or explore the encrypted maintenance tunnel.</p><div class="row"><button class="btn small" data-cw-city-transit="roof">Ride observation lift</button><button class="btn ghost small" data-cw-city="tunnel">Service tunnel</button></div>');return;}
      const b=C.BUILDINGS.find(b=>b.id===t.id);
      if(b){cityModal(b.name,'RESEARCH INSTITUTE','<p>'+esc(b.desc)+'</p><div class="cc-city-lab-list">'+b.labs.map(id=>{const l=W.byId(id);return '<button class="cw-choice" type="button" data-cw-city-lab="'+esc(id)+'"><b>'+esc(l.name)+'</b><small>'+esc(l.subtitle)+(completed.has(id)?' · Core restored ✓':'')+'</small></button>';}).join('')+'</div>');return;}
      const npc=C.NPCS.find(n=>n.id===t.id);if(npc)cityModal(npc.name,npc.role.toUpperCase(),'<p class="cw-aura-dialog">'+esc(C.dialogue(npc.id,completed,final))+'</p><div class="row"><button class="btn small" data-cw-city="'+(npc.id==='engineer'?'modern':npc.id==='scientist'?'classical':'research')+'">Go to institute</button><button class="btn ghost small" data-cw-city="tunnel">Service access</button></div><p class="cw-muted">Local scripted research character.</p>');
    }
    function vaultNear(){return player.z>=7.2&&Math.abs(player.x)<2.75;}
    function guideNear(){return Math.hypot(player.x+3.7,player.z-6.5)<2.25;}
    function action(){if(cinematic)return;if(C.isCityZone(zone)){actCity();return;}if(zone==='reward'){const t=F.target(player);if(t==='exit')returnToAtrium();else if(t)openReward(t);else ui.toast('Move closer to an archive display.');return;}if(vaultNear()){if(!O.unlocked(completed)){openVault();return;}if(player.z<12.3&&!failed){player={x:0,z:13.05,yaw:Math.PI,pitch:0};updatePrompt(true);drawMap();return;}if(final){enterReward();return;}openVault();return;}if(guideNear()){openGuide();return;}const n=W.nearest(player);if(n)openLab(n.id);else ui.toast('Move closer to a terminal.');}
    function renderStations(){
      $('#cw-stations').innerHTML=W.LABS.map((lab,i)=>'<button type="button" class="cw-station '+(completed.has(lab.id)?'done ':'')+(selected===lab.id?'active':'')+'" style="--cw-accent:'+lab.color+'" data-cw-station="'+lab.id+'" aria-label="'+esc((failed?'Open ':'Go to ')+lab.name+' lab')+'"><span class="cw-station-code"><span>LAB '+(i+1).toString().padStart(2,'0')+'</span><span>'+ (completed.has(lab.id)?'✓':'↗')+'</span></span><b>'+esc(lab.name)+'</b><small>'+esc(lab.subtitle)+'</small></button>').join('');
    }
    function progress(){
      $('#cw-count').textContent=completed.size+' / '+W.LABS.length;
      $('#cw-progress-fill').style.width=100*completed.size/W.LABS.length+'%';
      root.querySelector('.cw-progress-track').setAttribute('aria-valuenow',String(completed.size));
      const p=O.profile(completed,final);
      $('#cw-ready-status').textContent=p.cleared?'Origins restored ✓':p.unlocked?'Vault unlocked':completed.size===0?'Explore the atrium':'Continue your research';
      $('#cw-rank').textContent='Level '+p.level;$('#cw-xp').textContent=p.xp+' XP';
      $('#cw-achievements').textContent=p.badges.join(' · ')||'Complete your first mission';
      $('#cw-objective').textContent=O.guide(completed,final);
      $('#cw-vault-status').textContent=p.cleared?'Master seal restored ✓':p.unlocked?'Unlocked · final cipher challenge':'Locked · '+completed.size+' / 7 cores restored';
      $('#cw-vault').textContent=failed?'Open final chamber':'Go to vault entrance';
      refreshReward();
      $('#cw-reward-status').textContent=p.cleared?'Archive unlocked · your certificate, mission record and achievements await.':'Locked until you restore the master seal.';
      for(const id of ['#cw-enter-reward','#cw-certificate-shortcut','#cw-replay-finale'])$(id).disabled=!p.cleared;
      $('#cw-reward-card').classList[p.cleared?'add':'remove']('unlocked');
      cityDirectory();renderStations();
    }
    function updatePrompt(force=false){
      if(cinematic)return;
      $('#cw-map-label').textContent=zone==='city'?'CLICK TO TRAVEL':'MINIMAP';map.style.cursor=zone==='city'?'pointer':'default';
      $('#cw-zone-name').textContent=zone==='city'?'Cyber City / Research district':zone==='tunnel'?'Cyber City / Service tunnel':zone==='roof'?'Cyber City / Observation deck':zone==='reward'?'Origins / Hall of completion':'Origins / Research atrium';
      if(C.isCityZone(zone)){
        const t=C.target(zone,player,reduced.matches?0:elapsed),id=t?.id||null;
        if(force||lastNear!=='city-'+id){lastNear='city-'+id;selected=null;$('#cw-location').textContent=t?t.name:zone==='city'?'Research district':zone==='tunnel'?'Encrypted service tunnel':'Observation deck';interact.hidden=!t||failed;interact.textContent=t?'Interact · '+t.name:'Interact';prompt.textContent=failed?'Use the district map below.':t?'Press E to interact.':zone==='city'?'Walk to an institute or a researcher.':'Explore the area and approach a terminal.';}
        return;
      }
      if(zone==='reward'){
        const t=F.target(player);lastNear='archive-'+t;selected=null;
        $('#cw-location').textContent='Origins / Hall of completion';interact.hidden=!t||failed;
        interact.textContent=t==='exit'?'Return to atrium':t==='certificate'?'Claim certificate':t==='statistics'?'View statistics':t==='achievements'?'View achievements':'Interact';
        prompt.textContent=failed?'Use the certificate and archive controls below.':t==='exit'?'Press E to leave the archive.':t?'Press E to open the display.':'Explore the archive or claim your certificate below.';
        return;
      }
      const n=W.nearest(player),id=vaultNear()?'vault':guideNear()?'guide':n?.id||null;
      if(force||id!==lastNear){
        lastNear=id;selected=id;const l=W.byId(id);
        $('#cw-location').textContent=id==='vault'?'Origins chamber':id==='guide'?'AURA docking area':l?l.name+' / '+l.subtitle:'Research atrium';
        interact.hidden=!id||failed;interact.textContent=id==='vault'?(!O.unlocked(completed)?'Inspect locked vault':player.z<12.3?'Enter vault':final?'Enter reward room':'Activate master seal'):id==='guide'?'Talk to AURA':l?'Enter '+l.name+' lab':'Interact';
        prompt.textContent=failed?'Select any lab below.':id==='vault'?(final?'Origins archive unlocked.':O.unlocked(completed)?'Master chamber accessible.':'Restore seven protocol cores to unlock.'):id==='guide'?'AURA is ready to help.':l?'Press E or enter the lab.':'Walk to a laboratory or select an entrance below.';
        renderStations();
      }
    }
    function drawMap(){
      const c=map.getContext('2d');if(!c)return;
      const size=map.width,mid=size/2,scale=zone==='reward'?9:zone==='city'?2.65:zone==='tunnel'?4.9:zone==='roof'?8.8:4.65;
      if(C.isCityZone(zone)){
        c.clearRect(0,0,size,size);c.fillStyle='#0b171d';c.fillRect(0,0,size,size);c.strokeStyle='#50726f';c.lineWidth=1.3;
        if(zone==='city'){
          c.strokeRect(mid-30*scale,mid-33*scale,60*scale,67*scale);c.fillStyle='#233740';c.fillRect(mid-5.5*scale,10,11*scale,180);
          c.font='bold 9px monospace';c.textAlign='center';c.textBaseline='middle';
          const tags={research:'HQ',classical:'CLASS',modern:'MODERN',hash:'HASH',transit:'LIFT'};
          C.BUILDINGS.forEach(b=>{c.fillStyle=b.color;c.globalAlpha=.50;c.fillRect(mid+(b.x-b.w/2)*scale,mid+(b.z-b.d/2)*scale,b.w*scale,b.d*scale);c.globalAlpha=1;c.fillStyle='#e6f6f0';c.fillText(tags[b.id],mid+b.x*scale,mid+b.z*scale);});
          c.fillStyle=gateOpen?'#a3ff12':'#ffd18b';c.fillRect(mid-10,mid+31*scale,20,6);c.fillStyle='#7dded9';C.NPCS.forEach(n=>{const p=C.npcPose(n.id,reduced.matches?0:elapsed);c.beginPath();c.arc(mid+p.x*scale,mid+p.z*scale,3,0,Math.PI*2);c.fill();});
        }else if(zone==='tunnel'){
          c.strokeRect(mid-4.6*scale,mid-18*scale,9.2*scale,36.5*scale);c.fillStyle='#a3ff12';c.fillRect(mid-12,mid-17.6*scale,24,6);c.fillStyle='#78f2d2';c.fillRect(mid-12,mid+17.3*scale,24,6);
        }else{c.strokeRect(mid-9.3*scale,mid-9.3*scale,18.6*scale,18.6*scale);c.fillStyle='#a3ff12';c.beginPath();c.arc(mid,mid-4.7*scale,9,0,Math.PI*2);c.fill();c.fillStyle='#ffd18b';c.fillRect(mid-10,mid+8.7*scale,20,6);}
        c.fillStyle='#fff';c.save();c.translate(mid+player.x*scale,mid+player.z*scale);c.rotate(player.yaw);c.beginPath();c.moveTo(0,-9);c.lineTo(5,6);c.lineTo(0,3);c.lineTo(-5,6);c.closePath();c.fill();c.restore();return;
      }
      if(zone==='reward'){
        c.clearRect(0,0,size,size);c.fillStyle='#0a140c';c.fillRect(0,0,size,size);c.strokeStyle='#8cbba1';c.lineWidth=2;c.strokeRect(mid-6.8*scale,mid-9*scale,13.6*scale,18*scale);
        c.fillStyle='#a3ff12';c.fillRect(mid-22,mid-7.4*scale,44,7);c.fillStyle='#78f2d2';c.fillRect(mid-6.25*scale,mid-25,6,50);c.fillRect(mid+6.25*scale-6,mid-25,6,50);
        c.font='bold 9px monospace';c.textAlign='center';c.fillStyle='#e1efdc';c.fillText('CERT',mid,mid-6.15*scale);c.fillText('STATS',mid-4.5*scale,mid);c.fillText('BADGES',mid+4.5*scale,mid);c.fillText('EXIT',mid,mid+7.6*scale);
        c.fillStyle='#fff';c.save();c.translate(mid+player.x*scale,mid+player.z*scale);c.rotate(player.yaw);c.beginPath();c.moveTo(0,-9);c.lineTo(5,6);c.lineTo(0,3);c.lineTo(-5,6);c.closePath();c.fill();c.restore();return;
      }
      c.clearRect(0,0,size,size);c.fillStyle='#0a140c';c.fillRect(0,0,size,size);
      c.strokeStyle='#314731';c.lineWidth=1.7;
      for(const r of [17.4,10.2,2.6]){c.beginPath();c.arc(mid,mid,r*scale,0,Math.PI*2);c.stroke();}
      for(const l of W.LABS){
        const p=W.stationPoint(l,12.8),x=mid+p.x*scale,y=mid+p.z*scale;
        c.fillStyle=completed.has(l.id)?'#a3ff12':l.color;c.globalAlpha=completed.has(l.id)?1:.72;c.beginPath();c.arc(x,y,5.5,0,Math.PI*2);c.fill();c.globalAlpha=1;
        c.font='bold 10px monospace';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#e1efdc';const p2=W.stationPoint(l,16.0);c.fillText(l.name==='SHA-256'?'SHA':l.name==='Playfair'?'PF':l.name.toUpperCase(),mid+p2.x*scale,mid+p2.z*scale);
      }
      c.fillStyle='#a3ff12';c.beginPath();c.arc(mid,mid,6,0,Math.PI*2);c.fill();
      c.fillStyle=O.unlocked(completed)?'#a3ff12':'#bd8d54';c.fillRect(mid-5,mid+13*scale-4,10,8);c.fillStyle='#e1efdc';c.font='bold 10px monospace';c.fillText('VAULT',mid,mid+16*scale);
      c.fillStyle='#78f2d2';c.beginPath();c.arc(mid-3.7*scale,mid+6.5*scale,4.5,0,Math.PI*2);c.fill();
      const px=mid+player.x*scale,pz=mid+player.z*scale;const a=player.yaw;
      c.fillStyle='#fff';c.save();c.translate(px,pz);c.rotate(a);c.beginPath();c.moveTo(0,-9);c.lineTo(5,6);c.lineTo(0,3);c.lineTo(-5,6);c.closePath();c.fill();c.restore();
    }

    function openLab(id){
      const lab=W.byId(id);if(!lab)return;hideTrace();activeLab=lab;playFx('terminal');selected=id;keys.clear();touches.clear();drag=null;
      panel.innerHTML=`
        <div class="cw-dialog-header"><div><span>${esc(lab.subtitle)}</span><h3>${esc(lab.name)} Laboratory</h3></div><button type="button" class="cw-close" id="cw-close" aria-label="Close lab">×</button></div>
        <div class="cw-exp-grid">
          <div class="field"><label for="cw-input">${esc(lab.inputLabel)}</label><input id="cw-input" type="text" dir="auto" maxlength="512" value="${esc(lab.input)}"></div>
          ${lab.key!==null?'<div class="field"><label for="cw-key">'+esc(lab.keyLabel)+'</label><input id="cw-key" type="text" dir="ltr" maxlength="180" value="'+esc(lab.key)+'"></div>':''}
        </div>
        <div class="row" style="margin-top:12px"><button class="btn small" type="button" id="cw-run">Run experiment</button><button class="btn ghost small" type="button" id="cw-defaults">Reset example</button><a class="btn ghost small" href="#${esc(lab.id)}">Full algorithm ↗</a></div>
        <div class="cw-output" id="cw-output" role="status">Run the experiment to calculate the result with the project core.</div>
        <div class="cw-mission"><span class="eyebrow" style="margin-bottom:0">Research mission ${completed.has(id)?' · Completed ✓':''}</span>
          <p>${esc(lab.question)}</p><div class="cw-choices">${lab.choices.map((ch,i)=>'<button class="cw-choice" type="button" data-cw-choice="'+i+'">'+esc(ch)+'</button>').join('')}</div>
          <div class="cw-feedback" id="cw-feedback" aria-live="polite">${completed.has(id)?'You have already cleared this mission. You can try it again.':''}</div>
        </div>`;
      dialog.hidden=false;$('#cw-close').focus();
      $('#cw-close').addEventListener('click',closeLab);
      $('#cw-run').addEventListener('click',runExperiment);
      $('#cw-defaults').addEventListener('click',()=>{$('#cw-input').value=lab.input;if(lab.key!==null)$('#cw-key').value=lab.key;runExperiment();});
      $('#cw-input').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();runExperiment();}});
      $('#cw-key')?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();runExperiment();}});
      runExperiment();
    }

    function runExperiment(){
      if(!activeLab)return;
      try{
        const trace=O.trace(activeLab.id,$('#cw-input').value,$('#cw-key')?.value),r=trace.result;lastTrace={id:activeLab.id,stages:trace.stages};
        const matrix=r.matrix?'<div class="cw-mini-matrix" style="grid-template-columns:repeat('+r.matrix[0].length+',1fr)">'+r.matrix.flat().map(v=>'<span>'+esc(v)+'</span>').join('')+'</div>':'';
        $('#cw-output').innerHTML='<code>'+esc(r.output)+'</code><small>'+esc(r.detail)+'</small>'+matrix+'<div class="cw-trace-list"><details><summary>View '+trace.stages.length+' real computation stages</summary>'+trace.stages.map(st=>'<div><b>'+esc(st.title)+'</b><small>'+esc(st.detail)+'</small><code>'+esc(st.value)+'</code></div>').join('')+'</details></div>'+(!failed?'<button type="button" class="btn small" data-cw-watch="true">Watch in 3D</button>':'');
      }catch(err){lastTrace=null;$('#cw-output').innerHTML='<small class="cw-output-error">'+esc(err.message)+'</small>';}
    }
    function openGuide(){
      cancelFinale();hideTrace();activeLab={id:'guide'};keys.clear();touches.clear();drag=null;playFx('terminal');
      panel.innerHTML='<div class="cw-dialog-header"><div><span>LOCAL RESEARCH ASSISTANT</span><h3>AURA</h3></div><button type="button" class="cw-close" id="cw-close" aria-label="Close guide">×</button></div><p class="cw-aura-dialog" id="cw-guide-message">'+esc(O.guide(completed,final))+'</p><div class="row"><button class="btn small" data-cw-guide="next">Next objective</button><button class="btn ghost small" data-cw-guide="hint">Cipher hint</button><button class="btn ghost small" data-cw-guide="controls">Controls</button></div><p class="cw-muted">AURA uses local mission-aware dialogue, not a connected AI service.</p>';
      dialog.hidden=false;$('#cw-close').addEventListener('click',closeLab);$('#cw-close').focus();
    }
    function openVault(){
      hideTrace();activeLab={id:'vault'};keys.clear();touches.clear();drag=null;const p=O.profile(completed,final);
      const content=!p.unlocked?'<p>The master seal is locked. Restore all seven laboratories first.</p>':p.cleared?'<p class="cw-seal">ORIGINS RESTORED · 1000 XP</p><p>All seven protocol cores and the master seal are online. Your reward room is unlocked.</p><div class="row"><button class="btn small" data-cw-reward-enter="true">Enter reward room</button><button class="btn ghost small" data-cw-finale-replay="true">Replay ending</button></div>':'<p>Restore the master seal using three cryptographic proofs.</p><div class="field"><label for="cw-vault-word">1. Caesar: decrypt RULJLQV with shift 3</label><input id="cw-vault-word" maxlength="30" dir="ltr" placeholder="Plaintext"></div><div class="field"><label for="cw-vault-number">2. RSA: compute 65^17 mod (61 × 53)</label><input id="cw-vault-number" inputmode="numeric" maxlength="12" placeholder="Ciphertext integer"></div><div class="field"><label for="cw-vault-concept">3. SHA-256 produces a...</label><select id="cw-vault-concept"><option value="">Choose an answer</option><option value="cipher">Reversible ciphertext</option><option value="digest">One-way fixed-length digest</option><option value="key">Secret key</option></select></div><button type="button" class="btn small" id="cw-vault-verify">Restore master seal</button><div id="cw-vault-feedback" class="cw-feedback" aria-live="polite"></div>';
      panel.innerHTML='<div class="cw-dialog-header"><div><span>FINAL CHAMBER</span><h3>Origins / Master seal</h3></div><button type="button" class="cw-close" id="cw-close" aria-label="Close vault">×</button></div>'+content;
      dialog.hidden=false;$('#cw-close').addEventListener('click',closeLab);$('#cw-close').focus();
      $('#cw-vault-verify')?.addEventListener('click',()=>{const r=O.verifyVault(completed,$('#cw-vault-word').value,$('#cw-vault-number').value,$('#cw-vault-concept').value);const feedback=$('#cw-vault-feedback');feedback.textContent=r.message;feedback.className='cw-feedback '+(r.ok?'good':'bad');if(r.ok){final=true;saveFinal();progress();feedback.innerHTML=esc(r.message)+'<code class="cw-master-digest">'+esc(r.seal)+'</code>';$('#cw-vault-verify').disabled=true;startFinale();}});
    }
    function traceCamera(id){const l=W.byId(id);return {...W.stationPoint(l,8.0),yaw:W.angleRad(l.angle),pitch:.12};}
    function watchTrace(){if(!lastTrace||failed)return;const tr=lastTrace;closeLab();player=traceCamera(tr.id);experiment={...tr,start:elapsed};$('#cw-trace-hud').hidden=false;drawTraceHUD();updatePrompt(true);drawMap();}
    function drawTraceHUD(){if(!experiment)return;const i=Math.max(0,Math.min(experiment.stages.length-1,Math.floor((elapsed-experiment.start)/1.65)));$('#cw-trace-title').textContent=(i+1)+' / '+experiment.stages.length+' · '+experiment.stages[i].title;}
    function closeLab(){
      activeLab=null;dialog.hidden=true;keys.clear();touches.clear();
      if(!failed)canvas.focus({preventScroll:true});updatePrompt(true);
    }
    function submitChoice(choice,button){
      if(!activeLab)return;
      const correct=W.answer(activeLab.id,choice);
      panel.querySelectorAll('.cw-choice').forEach(b=>b.classList.remove('correct','incorrect'));
      button.classList.add(correct?'correct':'incorrect');
      const feedback=$('#cw-feedback');
      feedback.textContent=correct?('Mission complete ✓ '+activeLab.explanation):'Not quite. Recheck the example or try another answer.';
      feedback.className='cw-feedback '+(correct?'good':'bad');
      if(correct){const fresh=!completed.has(activeLab.id),wasUnlocked=O.unlocked(completed);completed.add(activeLab.id);saveProgress();if(fresh){if(!wasUnlocked&&O.unlocked(completed)){vaultOpenedAt=elapsed;playFx('vault');}else playFx('mission');}progress();drawMap();}
    }

    function jump(id){
      cancelFinale();zone='world';hideTrace();activeLab=null;dialog.hidden=true;selected=id;player=W.teleport(id);
      updatePrompt(true);drawMap();
      if(failed){openLab(id);}else{canvas.focus({preventScroll:true});}
    }
    map.addEventListener('click',e=>{
      if(zone!=='city'||cinematic||!map.getBoundingClientRect)return;
      const r=map.getBoundingClientRect(),x=((e.clientX-r.left)*map.width/r.width-map.width/2)/2.65,z=((e.clientY-r.top)*map.height/r.height-map.height/2)/2.65;
      const b=C.BUILDINGS.find(b=>Math.abs(b.x-x)<=b.w/2+1&&Math.abs(b.z-z)<=b.d/2+1);
      if(b)goCity(b.id);else if(Math.hypot(x,z-C.TUNNEL.z)<4.5)goCity('tunnel');
    });
    interact.addEventListener('click',action);
    $('#cw-guide').addEventListener('click',openGuide);
    $('#cw-vault').addEventListener('click',()=>{cancelFinale();zone='world';hideTrace();if(failed){openVault();return;}player={x:0,z:7.5,yaw:Math.PI,pitch:.08};updatePrompt(true);drawMap();canvas.focus({preventScroll:true});});
    $('#cw-sound').addEventListener('click',()=>{sound=!sound;try{localStorage.setItem(SOUND,String(sound));}catch{}if(!sound&&effect)effect.pause();syncSound();if(sound)playFx('terminal');});
    $('#cw-replay').addEventListener('click',()=>{if(experiment){experiment.start=elapsed;player=traceCamera(experiment.id);drawTraceHUD();}});
    $('#cw-trace-end').addEventListener('click',()=>{if(experiment){player=W.teleport(experiment.id);hideTrace();updatePrompt(true);drawMap();}});
    $('#cw-home').addEventListener('click',returnToAtrium);
    $('#cw-city-home').addEventListener('click',()=>travel('city'));
    $('#cw-camera').addEventListener('click',toggleCamera);
    $('#cw-quality').addEventListener('change',()=>{quality=$('#cw-quality').value;if(!['high','balanced','low'].includes(quality))quality='balanced';saveSetting(QUALITY,quality);});
    $('#cw-enter-reward').addEventListener('click',()=>enterReward());
    $('#cw-certificate-shortcut').addEventListener('click',()=>{if(F.canEnter(completed,final)){cancelFinale();openReward('certificate');}});
    $('#cw-replay-finale').addEventListener('click',startFinale);
    $('#cw-finale-skip').addEventListener('click',()=>enterReward());
    $('#cw-reset').addEventListener('click',()=>{completed.clear();final=false;gateOpen=false;relayOpen=false;saveSetting(GATE,false);saveSetting(RELAY,false);reward.issued='';rewardData=null;try{localStorage.setItem(REWARD,JSON.stringify(reward));}catch{}saveProgress();saveFinal();returnToAtrium();progress();drawMap();updatePrompt(true);ui.toast('Origins progress reset');});
    root.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(b?.dataset.cwStation){jump(b.dataset.cwStation);}
      if(b?.dataset.cwCity)goCity(b.dataset.cwCity);
      if(b?.dataset.cwCityLab)jump(b.dataset.cwCityLab);
      if(b?.dataset.cwCityReturn)travel('city');
      if(b?.dataset.cwCityTransit==='roof'){travel('roof');if(failed)roofConsole();}
      if(b?.dataset.cwChoice!==undefined){submitChoice(b.dataset.cwChoice,b);}
      if(b?.dataset.cwWatch){watchTrace();}
      if(b?.dataset.cwRewardTab)openReward(b.dataset.cwRewardTab);
      if(b?.dataset.cwRewardEnter)enterReward();
      if(b?.dataset.cwFinaleReplay)startFinale();
      if(b?.dataset.cwGuide){$('#cw-guide-message').textContent=O.guide(completed,final,b.dataset.cwGuide,labContext());}
    });
    dialog.addEventListener('click',e=>{if(e.target===dialog)closeLab();});
    // Mouse and touch drag to look. Movement is handled separately to avoid page-scroll conflicts.
    canvas.addEventListener('pointerdown',e=>{if(activeLab||failed||cinematic)return;canvas.focus({preventScroll:true});drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{canvas.setPointerCapture(e.pointerId);}catch{}});
    canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;player=W.look(player,(e.clientX-drag.x)*.006,-(e.clientY-drag.y)*.005);drag.x=e.clientX;drag.y=e.clientY;});
    const endDrag=e=>{if(drag?.id===e.pointerId)drag=null;};
    canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);canvas.addEventListener('lostpointercapture',endDrag);
    root.querySelectorAll('[data-cw-key]').forEach(b=>{
      b.addEventListener('pointerdown',e=>{e.preventDefault();touches.add(b.dataset.cwKey);try{b.setPointerCapture(e.pointerId);}catch{}});
      const release=()=>touches.delete(b.dataset.cwKey);b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release);b.addEventListener('lostpointercapture',release);
      b.addEventListener('click',e=>{if(e.detail!==0||activeLab||failed||cinematic)return;const k=b.dataset.cwKey;if(k==='arrowleft'||k==='arrowright')player=W.look(player,k==='arrowleft'?-.22:.22,0);else player=movePlayer(k==='w'?1:k==='s'?-1:0,k==='d'?1:k==='a'?-1:0,.08);});
    });
    const keyset=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','e','v','shift'];
    window.addEventListener('keydown',e=>{
      if(!active())return;
      if(cinematic){if(e.key==='Escape'){e.preventDefault();enterReward();}if(e.key==='Tab'){e.preventDefault();$('#cw-finale-skip').focus();}return;}
      if(activeLab){
        if(e.key==='Escape'){e.preventDefault();closeLab();}
        if(e.key==='Tab'){const tabs=Array.from(panel.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),a[href]')),first=tabs[0],last=tabs.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}
        return;
      }
      if(failed||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||'')||e.target?.isContentEditable)return;
      const k=e.key.toLowerCase();if(!keyset.includes(k))return;
      e.preventDefault();
      if(k==='e'){if(!e.repeat){action();}return;}
      if(k==='v'){if(!e.repeat)toggleCamera();return;}
      keys.add(k);
    });
    window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur',()=>{keys.clear();touches.clear();drag=null;});
    function fail(){
      failed=true;hideTrace();renderer=null;if(cinematic)enterReward(true);$('#cw-fallback').hidden=false;$('#cw-crosshair').hidden=true;
      root.classList.add('cw-unavailable');updatePrompt(true);renderStations();
    }
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail();});
    canvas.addEventListener('webglcontextrestored',()=>{try{renderer=new CC.WorldRenderer.Renderer(canvas);failed=false;$('#cw-fallback').hidden=true;$('#cw-crosshair').hidden=false;root.classList.remove('cw-unavailable');updatePrompt(true);start();}catch{fail();}});
    try {renderer=new CC.WorldRenderer.Renderer(canvas);}catch(error){console.warn('Crypto World:',error.message);fail();}
    const pressed=k=>keys.has(k)||touches.has(k);
    function movePlayer(f,side,dt){return C.isCityZone(zone)?C.move(zone,player,f,side,dt,pressed('shift')):zone==='reward'?F.move(player,f,side,dt):W.move(player,f,side,dt,O.unlocked(completed));}
    function animate(now){
      raf=0;if(!active()||document.hidden)return;
      const dt=Math.min(.08,last?(now-last)/1000:0);last=now;
      elapsed+=dt;
      moving=false;
      if(cinematic)tickFinale();
      else if(!activeLab&&!failed){
        const f=(pressed('w')||pressed('arrowup')?1:0)-(pressed('s')||pressed('arrowdown')?1:0),side=(pressed('d')?1:0)-(pressed('a')?1:0);
        const turn=(pressed('arrowright')?1:0)-(pressed('arrowleft')?1:0);
        if(turn)player=W.look(player,turn*1.7*dt,0);
        if(f||side){const old=player;player=movePlayer(f,side,dt);moving=old.x!==player.x||old.z!==player.z;}
      }
      if(renderer&&!failed&&((quality==='high'&&!coarse.matches)||now-frameTick>=(quality==='low'?42:25))){try{renderer.draw(player,elapsed,reduced.matches,{vaultOpen:O.unlocked(completed),vaultOpenedAt,experiment,zone,final:final&&(!cinematic||cinematic.phase>0),certificate:rewardData,gateOpen,gateOpenedAt,quality,thirdPerson:thirdPerson&&!cinematic&&!experiment,moving});frameTick=now;}catch(e){console.warn('Crypto World frame:',e.message);fail();}}
      if(now-mapTick>95){updatePrompt();drawMap();drawTraceHUD();mapTick=now;}
      raf=requestAnimationFrame(animate);
    }
    function start(){if(!raf&&active()&&!document.hidden){last=0;raf=requestAnimationFrame(animate);}}
    function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;keys.clear();touches.clear();drag=null;}
    new MutationObserver(()=>{if(active()){start();updatePrompt(true);}else{stop();if(cinematic){cancelFinale();zone='reward';player=F.spawn();}if(activeLab){activeLab=null;dialog.hidden=true;}if(effect)effect.pause();}}).observe(root,{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else start();});
    syncCamera();syncSound();progress();updatePrompt(true);drawMap();start();
  };
})();
