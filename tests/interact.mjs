/* اختبارات تفاعل حقيقية في المتصفح عبر CDP */
import { spawn } from 'node:child_process';
const PORT = 9777;
const chrome = spawn('google-chrome', ['--headless=new','--disable-gpu','--no-sandbox','--hide-scrollbars','--remote-debugging-port='+PORT,'--window-size=1280,900','--allow-file-access-from-files','about:blank'], {stdio:['ignore','ignore','pipe']});
chrome.stderr.on('data',()=>{});
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
let ws, id=1; const pend=new Map(); const errors=[];
const send=(m,p)=>{const i=id++;ws.send(JSON.stringify({id:i,method:m,params:p||{}}));return new Promise((res,rej)=>pend.set(i,{res,rej}));};
const evalJs=async(expr)=>{const r=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true});if(r.exceptionDetails) errors.push('EVAL: '+(r.exceptionDetails.exception&&r.exceptionDetails.exception.description));return r.result.value;};

const TESTS = [
  ['caesar', `(()=>{
    const i=document.querySelector('#cs-in'); i.value='KHOOR'; i.dispatchEvent(new Event('input'));
    document.querySelector('#cs-crack').click();
    const rows=[...document.querySelectorAll('#cs-crack-list .crack-row')];
    const best=document.querySelector('#cs-crack-list .crack-row.best .t').textContent;
    return {rows:rows.length, best, bars:document.querySelectorAll('#cs-freq .bar').length};
  })()`],
  ['caesar', `(()=>{
    document.querySelector('#cs-ar').click();
    const enc=document.querySelector('#cs-out .val').textContent.trim();
    const i=document.querySelector('#cs-in'); i.value=enc; i.dispatchEvent(new Event('input'));
    document.querySelector('#cs-shift').value=3;
    document.querySelector('#cs-dec').click();
    return {enc, dec:document.querySelector('#cs-out .val').textContent.trim()};
  })()`],
  ['playfair', `(()=>{
    document.querySelector('#pf-ar').click();
    return {cells:document.querySelectorAll('#pf-grid .pf-cell').length,
            steps:document.querySelectorAll('#pf-steps .step').length,
            out:document.querySelector('#pf-out .val').textContent.trim().slice(0,40)};
  })()`],
  ['hill', `(()=>{
    const enc=document.querySelector('#hl-out .val').textContent.trim();
    document.querySelector('#hl-in').value=enc;
    document.querySelector('#hl-dec').click();
    return {enc, dec:document.querySelector('#hl-out .val').textContent.trim(), calc:document.querySelectorAll('#hl-calc .viz').length};
  })()`],
  ['des', `(()=>{
    document.querySelector('#ds-ar').click();
    const enc=document.querySelector('#ds-out .val').textContent.replace(/\\s/g,'');
    document.querySelector('#ds-in').value=enc;
    document.querySelector('#ds-dec').click();
    return {encLen:enc.length, dec:document.querySelector('#ds-out .val').textContent.trim(),
            rounds:document.querySelectorAll('#ds-rounds .rnd').length,
            detail:document.querySelector('#ds-detail').textContent.replace(/\\s+/g,' ').slice(0,80)};
  })()`],
  ['rsa', `(()=>{
    document.querySelector('#rs-gen').click();
    document.querySelector('#rs-enc').click();
    const enc=document.querySelector('#rs-out .val').textContent.trim();
    document.querySelector('#rs-in').value=enc;
    document.querySelector('#rs-dec').click();
    return {enc:enc.slice(0,30), dec:document.querySelector('#rs-out .val').textContent.trim(), keys:document.querySelector('#rs-keys').textContent.replace(/\\s+/g,' ').slice(0,90)};
  })()`],
  ['aes', `(()=>{
    const s=document.querySelector('#ae-round'); s.value=5; s.dispatchEvent(new Event('input'));
    [...document.querySelectorAll('#ae-steps-btns button')].find(b=>b.dataset.step==='mix').click();
    const changed=document.querySelectorAll('#ae-states .c.changed').length;
    const out=document.querySelector('#ae-out .val').textContent.replace(/\\s/g,'');
    return {changed, outLen:out.length, label:document.querySelector('#ae-steplabel').textContent};
  })()`],
  ['hash', `(()=>{
    document.querySelector('#hs-av').click();
    return {diff:document.querySelector('#hs-diff').textContent,
            bits:document.querySelectorAll('#hs-bits .bit').length,
            diffBits:document.querySelectorAll('#hs-bits .bit.diff').length,
            hashes:document.querySelectorAll('#hs-hashes .out').length};
  })()`]
];

(async()=>{
  for(let i=0;i<60;i++){try{const r=await fetch('http://127.0.0.1:'+PORT+'/json/version');if(r.ok)break;}catch(e){}await sleep(200);}
  const t=await (await fetch('http://127.0.0.1:'+PORT+'/json/new?about:blank',{method:'PUT'})).json();
  ws=new WebSocket(t.webSocketDebuggerUrl);
  await new Promise(r=>ws.addEventListener('open',r));
  ws.addEventListener('message',ev=>{const m=JSON.parse(ev.data);
    if(m.id&&pend.has(m.id)){const p=pend.get(m.id);pend.delete(m.id);m.error?p.rej(new Error(JSON.stringify(m.error))):p.res(m.result);}
    else if(m.method==='Runtime.exceptionThrown'){const d=m.params.exceptionDetails;errors.push('EXC: '+(d.exception&&d.exception.description||d.text));}
    else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error'){errors.push('CONSOLE: '+m.params.args.map(a=>a.value||a.description||'').join(' '));}
  });
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
  for (const [view, expr] of TESTS) {
    await send('Page.navigate',{url:'file:///downloads/crypto-site/index.html#'+view});
    await sleep(1000);
    const v = await evalJs(expr);
    console.log(view, JSON.stringify(v));
    await sleep(200);
  }
  console.log('ERRORS', JSON.stringify(errors));
  ws.close(); chrome.kill('SIGKILL'); process.exit(0);
})().catch(e=>{console.error('FAIL',e.message);chrome.kill('SIGKILL');process.exit(1);});
