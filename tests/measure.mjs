/* قياس سلاسة الحركة: فترات الإطارات أثناء تمرير الصفحة وفتح الأقسام */
import { spawn } from 'node:child_process';
const PORT = 9900 + Math.floor(Math.random()*50);
const url = (process.argv.find(a => a.startsWith('file://')) || 'file:///downloads/crypto-site/index.html#home');
const chrome = spawn('google-chrome',['--headless=new','--disable-gpu','--no-sandbox','--hide-scrollbars','--remote-debugging-port='+PORT,'--window-size=1280,900','about:blank'],{stdio:['ignore','ignore','pipe']});
chrome.stderr.on('data',()=>{});
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
let ws,id=1;const pend=new Map();
const send=(m,p)=>{const i=id++;ws.send(JSON.stringify({id:i,method:m,params:p||{}}));return new Promise((res,rej)=>pend.set(i,{res,rej}));};
const ev=async(e)=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});return r.exceptionDetails?('ERR '+(r.exceptionDetails.exception&&r.exceptionDetails.exception.description)):r.result.value;};
(async()=>{
  for(let i=0;i<60;i++){try{const r=await fetch('http://127.0.0.1:'+PORT+'/json/version');if(r.ok)break;}catch(e){}await sleep(200);}
  const t=await (await fetch('http://127.0.0.1:'+PORT+'/json/new?about:blank',{method:'PUT'})).json();
  ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r));
  ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const p=pend.get(m.id);pend.delete(m.id);m.error?p.rej(new Error(JSON.stringify(m.error))):p.res(m.result);}});
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url}); await sleep(2500);
  if (process.argv.includes('--hidden')) { await ev("document.getElementById('bg').style.display='none', 'hidden'"); await sleep(300); }
  if (process.argv.includes('--nomotion')) { await ev("document.getElementById('motion-toggle').click(), 'paused'"); await sleep(400); }
  const stress = process.argv.includes('--stress');
  if (stress) {
    await ev(`(async()=>{
      const ids=['caesar','playfair','hill','des','rsa','aes','hash'];
      let i=0;
      window.__stress=setInterval(()=>{
        document.querySelector('.nav a[data-id="'+ids[i%ids.length]+'"]').click();
        window.scrollBy(0, 260);
        if (i%3===0) window.scrollTo(0,0);
        i++;
      }, 260);
      return 'started';
    })()`);
  }
  const res = await ev(`new Promise(resolve=>{
    const gaps=[]; let last=performance.now(); const t0=last;
    let i=0;
    function tick(ts){ gaps.push(ts-last); last=ts; i++;
      if (ts-t0 < 3000) requestAnimationFrame(tick);
      else {
        gaps.shift();
        const sorted=[...gaps].sort((a,b)=>a-b);
        const pct=(p)=>sorted[Math.floor(sorted.length*p)]||0;
        const long=gaps.filter(g=>g>24).length;
        resolve({frames:gaps.length, fps:+(1000/(gaps.reduce((a,b)=>a+b,0)/gaps.length)).toFixed(1),
                 p50:+pct(.5).toFixed(1), p95:+pct(.95).toFixed(1), max:+Math.max(...gaps).toFixed(1),
                 longFrames:long, over50:gaps.filter(g=>g>50).length});
      }
    }
    requestAnimationFrame(tick);
  })`);
  if (stress) await ev('clearInterval(window.__stress), "stopped"');
  console.log(JSON.stringify(res));
  ws.close();chrome.kill('SIGKILL');process.exit(0);
})().catch(e=>{console.error('FAIL',e.message);chrome.kill('SIGKILL');process.exit(1);});
