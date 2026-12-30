/* تدقيق التخطيط بعد تكبير الخط: تجاوز أفقي، قصّ، والتفاف صفوف البايتات */
import { spawn } from 'node:child_process';
const PORT = 9500 + Math.floor(Math.random()*90);
const url = 'file:///downloads/crypto-site/index.html#home';
const chrome = spawn('google-chrome',['--headless=new','--disable-gpu','--no-sandbox','--hide-scrollbars','--remote-debugging-port='+PORT,'--window-size=1280,900','about:blank'],{stdio:['ignore','ignore','pipe']});
chrome.stderr.on('data',()=>{});
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
let ws,id=1;const pend=new Map();
const send=(m,p)=>{const i=id++;ws.send(JSON.stringify({id:i,method:m,params:p||{}}));return new Promise((res,rej)=>pend.set(i,{res,rej}));};
const ev=async(e)=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});return r.exceptionDetails?('ERR '+(r.exceptionDetails.exception&&r.exceptionDetails.exception.description)):r.result.value;};
const VIEWS=['caesar','playfair','hill','des','rsa','aes','hash','cracking','all','contact'];
const SIZES=[[1280,900,false],[414,880,true]];
(async()=>{
  for(let i=0;i<60;i++){try{const r=await fetch('http://127.0.0.1:'+PORT+'/json/version');if(r.ok)break;}catch(e){}await sleep(200);}
  const t=await (await fetch('http://127.0.0.1:'+PORT+'/json/new?about:blank',{method:'PUT'})).json();
  ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r));
  ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const p=pend.get(m.id);pend.delete(m.id);m.error?p.rej(new Error(JSON.stringify(m.error))):p.res(m.result);}});
  await send('Runtime.enable'); await send('Page.enable');
  const out=[];
  for (const [w,h,mob] of SIZES) {
    await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:mob});
    await send('Page.navigate',{url}); await sleep(1600);
    for (const v of VIEWS) {
      await ev(`document.querySelector('a[href="#${v}"]').click()`);
      await sleep(450);
      const r = await ev(`(function(){
        const bad=[];
        document.querySelectorAll('.view.active *').forEach(el=>{
          const cs=getComputedStyle(el);
          if(cs.display==='none'||cs.visibility==='hidden') return;
          if(el.scrollWidth > el.clientWidth+2 && cs.overflowX!=='auto' && cs.overflowX!=='scroll' && el.clientWidth>0)
            bad.push({t:'x', cls:(el.className||el.tagName).toString().slice(0,40), sw:el.scrollWidth, cw:el.clientWidth});
          if(el.scrollHeight > el.clientHeight+2 && (cs.overflowY==='hidden'||cs.overflowY==='clip') && el.clientHeight>0)
            bad.push({t:'y', cls:(el.className||el.tagName).toString().slice(0,40), sh:el.scrollHeight, ch:el.clientHeight});
        });
        const rows=[...document.querySelectorAll('.view.active .av-bytes')].map(g=>{
          const tops=new Set([...g.children].map(c=>Math.round(c.getBoundingClientRect().top)));
          return {bytes:g.children.length, lines:tops.size};
        });
        return {v:'${v}', docOverflow: document.documentElement.scrollWidth>window.innerWidth+1, bad:bad.slice(0,8), badCount:bad.length, rows};
      })()`);
      out.push({w,h,...r});
    }
  }
  console.log(JSON.stringify(out,null,1));
  ws.close(); chrome.kill('SIGKILL'); process.exit(0);
})().catch(e=>{console.error('FAIL',e.message);chrome.kill('SIGKILL');process.exit(1);});
