/* تدقيق: هل يغطي الشريط السفلي محتوى عند نهاية كل قسم؟ */
import { spawn } from 'node:child_process';
const PORT = 9700 + Math.floor(Math.random()*90);
const url = 'file:///downloads/crypto-site/index.html#home';
const chrome = spawn('google-chrome',['--headless=new','--disable-gpu','--no-sandbox','--hide-scrollbars','--remote-debugging-port='+PORT,'--window-size=1280,900','about:blank'],{stdio:['ignore','ignore','pipe']});
chrome.stderr.on('data',()=>{});
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
let ws,id=1;const pend=new Map();
const send=(m,p)=>{const i=id++;ws.send(JSON.stringify({id:i,method:m,params:p||{}}));return new Promise((res,rej)=>pend.set(i,{res,rej}));};
const ev=async(e)=>{const r=await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true});return r.exceptionDetails?('ERR '+(r.exceptionDetails.exception&&r.exceptionDetails.exception.description)):r.result.value;};
const VIEWS=['caesar','des','aes','hash','cracking','contact'];
const SIZES=[[1280,900,false]];
(async()=>{
  for(let i=0;i<60;i++){try{const r=await fetch('http://127.0.0.1:'+PORT+'/json/version');if(r.ok)break;}catch(e){}await sleep(200);}
  const t=await (await fetch('http://127.0.0.1:'+PORT+'/json/new?about:blank',{method:'PUT'})).json();
  ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.addEventListener('open',r));
  ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const p=pend.get(m.id);pend.delete(m.id);m.error?p.rej(new Error(JSON.stringify(m.error))):p.res(m.result);}});
  await send('Runtime.enable'); await send('Page.enable');
  const out=[];
  for (const [w,h,mob] of SIZES) {
    await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:mob});
    await send('Page.navigate',{url}); await sleep(1800);
    for (const v of VIEWS) {
      await ev(`document.querySelector('a[href="#${v}"]').click()`);
      await sleep(350);
      const r = await ev(`(async()=>{
        window.scrollTo(0, document.body.scrollHeight);
        await new Promise(r=>setTimeout(r,1100));
        const d=document.getElementById('dock'); const dr=d.getBoundingClientRect();
        const dockVisible = !d.classList.contains('hidden');
        const sel=['p','li','h2','h3','h4','b','span','button','pre','code','table','details','summary','label'].map(t=>'.view.active '+t).join(',');
        const hits=[];
        document.querySelectorAll(sel).forEach(el=>{
          if(!el.textContent.trim()) return;
          const b=el.getBoundingClientRect();
          if(b.width<4||b.height<4) return;
          if(b.bottom>dr.top+2 && b.top<dr.bottom-2 && b.right>dr.left && b.left<dr.right) hits.push((el.className||el.tagName)+':'+Math.round(b.top));
        });
        return {v:'${v}', dockVisible, hits:hits.slice(0,6), hitCount:hits.length, scrollBottom:Math.round(window.scrollY+window.innerHeight), docH:Math.round(document.body.scrollHeight), dockTop:Math.round(dr.top)};
      })()`);
      out.push({w,h,...r});
    }
  }
  console.log(JSON.stringify(out,null,1));
  ws.close(); chrome.kill('SIGKILL'); process.exit(0);
})().catch(e=>{console.error('FAIL',e.message);chrome.kill('SIGKILL');process.exit(1);});
