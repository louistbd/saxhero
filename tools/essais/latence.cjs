// Un robot tape 60 ms après chaque clic entendu : le réglage doit retrouver environ 60 ms.
const { chromium } = require('playwright');
const url=process.env.SAXHERO_URL||'http://localhost:5173/';
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
 const p=await b.newPage({viewport:{width:1366,height:768}});
 await p.addInitScript(()=>{
  if(!localStorage.getItem('saxhero.reglages'))localStorage.setItem('saxhero.reglages',JSON.stringify({welcomed:true}));
  // On relève l'heure des clics programmés et l'horloge du contexte du jeu.
  const start=AudioScheduledSourceNode.prototype.start;window.__clics=[];
  AudioBufferSourceNode.prototype.start=function(at,...r){if(at)window.__clics.push(at);window.__ctx=this.context;return start.call(this,at,...r)};
 });
 await p.goto(url);await p.waitForSelector('.anche');await p.waitForTimeout(1500);
 await p.getByRole('button',{name:'Réglages'}).click();await p.getByRole('button',{name:'Régler la latence'}).click();
 await p.evaluate(()=>{window.__clics=[]});
 await p.getByRole('button',{name:'Lancer les clics'}).click();await p.waitForTimeout(150);
 await p.evaluate(()=>{const ctx=window.__ctx,clics=[...window.__clics].sort((a,b)=>a-b);let i=4;
  setInterval(()=>{const s=ctx.getOutputTimestamp();const h=s.contextTime+(performance.now()-s.performanceTime)/1000;
   if(i<16&&h>=clics[i]+0.06){i++;for(const t of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(t,{code:'Space',cancelable:true}));}},2)});
 await p.waitForFunction(()=>document.querySelector('.consigne').textContent.startsWith('Réglé'),null,{timeout:20000});
 console.log(await p.locator('.consigne').innerText());
 console.log('enregistré :',await p.evaluate(()=>JSON.parse(localStorage.getItem('saxhero.reglages')).latency.toFixed(3)),'s');
 await b.close();
})().catch(e=>{console.error(e.message);process.exit(1)});
