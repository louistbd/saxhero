// node robot.cjs <morceau n°> <auto|souffle> <décalage ms> <mode>
const { chromium } = require('playwright');
const out=require('node:path').join(__dirname,'../../captures/');require('node:fs').mkdirSync(out,{recursive:true});
const [,,song='0',breath='souffle',shift='0',maxS='75']=process.argv;
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
 const p=await b.newPage({viewport:{width:1366,height:768}});
 const errs=[];p.on('pageerror',e=>errs.push('PAGE '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
 await p.addInitScript(a=>localStorage.setItem('saxhero.reglages',JSON.stringify({welcomed:true,autoBreath:a})),breath==='auto');
 await p.goto('http://localhost:5173/');await p.waitForSelector('.anche');
 await p.locator('.anche').nth(+song).click();await p.locator('.mode.jouer').click();await p.waitForSelector('.jeu');
 await p.evaluate(async([auto,shift])=>{
  const {primaryFingering}=await import('/src/core/fingerings.ts');const {DEFAULT_BINDINGS:B}=await import('/src/input/bindings.ts');
  const run=window.saxhero.run();const notes=run.timeline.notes;let i=0;let held=new Set();
  const ev=(t,c)=>window.dispatchEvent(new KeyboardEvent(t,{code:c,bubbles:true,cancelable:true}));
  const fingers=m=>{const want=new Set([...primaryFingering(m)].map(k=>B[k][0]));for(const c of held)if(!want.has(c))ev('keyup',c);for(const c of want)if(!held.has(c))ev('keydown',c);held=want;};
  window.__frames=[];let last=performance.now();
  (function f(){const n=performance.now();window.__frames.push(n-last);last=n;requestAnimationFrame(f)})();
  fingers(notes[0].midi);
  window.__timer=setInterval(()=>{const t=run.time;const n=notes[i];if(!n||run.phase!=='joue')return;
   if(t>=n.start+shift/1000-0.004){fingers(n.midi);if(!auto){ev('keyup','Space');ev('keydown','Space');}i++;}
   else if(!auto&&i>0&&t>notes[i-1].end-0.02&&n.start-t>0.1)ev('keyup','Space');
  },4);
 },[breath==='auto',+shift]);
 await p.waitForTimeout(9000);await p.screenshot({path:out+`robot-${song}-${breath}.png`});
 await p.waitForSelector('.etiquette',{timeout:maxS*1000});await p.waitForTimeout(200);
 console.log(`#${song} ${breath} ${shift}ms :`,await p.locator('.etiquette').innerText().then(t=>t.replace(/\n+/g,' | ')));
 console.log(await p.evaluate(()=>{const f=window.__frames.slice(5).sort((a,b)=>a-b);return `images: médiane ${f[f.length>>1].toFixed(1)} ms, 99e ${f[Math.floor(f.length*.99)].toFixed(1)} ms`}));
 await p.screenshot({path:out+`robot-${song}-${breath}-fin.png`});
 console.log(errs.length?errs.join('\n'):'aucune erreur');await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
