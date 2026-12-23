// node apprendre.cjs <morceau n°> <auto|souffle> : l'aide au doigté, et chaque partie du parcours jouée par un robot.
// Tout se joue en même temps, une page par partie.
const { chromium } = require('playwright');
const out=require('node:path').join(__dirname,'../../captures/');require('node:fs').mkdirSync(out,{recursive:true});
const [,,song='0',breath='auto']=process.argv;const auto=breath==='auto';
const url=process.env.SAXHERO_URL||'http://localhost:5173/';
let failed=0;const check=(name,ok,detail='')=>{if(!ok)failed++;console.log(ok?'oui':'NON',name,detail)};
const one=s=>s.replace(/\s+/g,' ').trim();
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
 const errs=[];
 /** Ouvre Apprendre ; `chapter` : toutes les autres parties sont déjà sues. */
 const open=async(chapter)=>{
  const p=await (await b.newContext({viewport:{width:1366,height:768}})).newPage();
  p.on('pageerror',e=>errs.push('PAGE '+e.stack.split('\n').slice(0,5).join(' < ')));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
  await p.goto(url);
  await p.evaluate(async([a,song,chapter])=>{localStorage.setItem('saxhero.reglages',JSON.stringify({welcomed:true,autoBreath:a}));
   if(chapter===undefined)return;const [{SONGS},{buildLessons},{compileScore}]=await Promise.all([import('/src/songs/index.ts'),import('/src/core/lesson.ts'),import('/src/core/notation.ts')]);
   const all=buildLessons(compileScore(SONGS[song]));
   localStorage.setItem('saxhero.apprentissage',JSON.stringify({[SONGS[song].id]:all.flatMap((c,i)=>i===chapter?[]:c.steps.map(s=>s.id))}));},[auto,+song,chapter]);
  await p.reload();await p.waitForSelector('.anche');await p.locator('.anche').nth(+song).click();await p.locator('.mode.apprendre').click();await p.waitForSelector('.jeu');
  await p.evaluate(async auto=>{const {primaryFingering}=await import('/src/core/fingerings.ts');const {DEFAULT_BINDINGS:B}=await import('/src/input/bindings.ts');
   let held=new Set();const ev=(t,c)=>window.dispatchEvent(new KeyboardEvent(t,{code:c,bubbles:true,cancelable:true}));
   const robot=window.robot={steps:[],
    keys(list){const want=new Set(list.map(k=>B[k][0]));for(const c of held)if(!want.has(c))ev('keyup',c);for(const c of want)if(!held.has(c))ev('keydown',c);held=want;},
    want(){const r=saxhero.run();return [...primaryFingering(r.timeline.notes[r.next].midi)]},
    /** Joue juste, étape après étape ; `press` clique sur les bilans. */
    play(press){let seen,last;clearInterval(robot.t);robot.t=setInterval(()=>{const r=saxhero.run();
      if(r!==last){last=r;seen=-1;robot.steps.push(document.querySelector('.etape-nom').textContent);}
      const box=document.querySelector('.voile:not([hidden]) button.jouer');if(box&&press&&/Continuer|Refaire/.test(box.textContent)){robot.steps.push('['+document.querySelector('.etiquette p').textContent+']');box.click();return;}
      if(r.phase!=='joue')return;const n=r.timeline.notes[r.next];if(!n||seen===r.next)return;
      if(r.options.mode!=='apprendre'&&r.time<n.start-0.01)return;seen=r.next;robot.keys(robot.want());if(!auto){ev('keyup','Space');ev('keydown','Space');}},10);},
    stop(){clearInterval(robot.t)}};},auto);
  return p;};
 const shot=(p,n)=>p.screenshot({path:out+`apprendre-${song}-${breath}-${n}.png`});

 const help=async()=>{const p=await open();const advice=async()=>one(await p.locator('.conseil').innerText());
  await p.waitForTimeout(700);await shot(p,'depart');check('attend au départ',await p.evaluate(()=>saxhero.run().next===0));
  await p.evaluate(()=>robot.keys(robot.want().slice(0,-1)));await p.waitForTimeout(900);let a=await advice();check('dit le doigt qui manque',/^Il manque/.test(a),a);await shot(p,'manque');
  await p.evaluate(()=>robot.keys(['cleMib','d2','d3',...robot.want()]));await p.waitForTimeout(900);a=await advice();check('dit le doigt en trop',/^En trop/.test(a),a);await shot(p,'en-trop');
  if(!auto){await p.evaluate(()=>robot.keys(robot.want()));await p.waitForTimeout(1700);a=await advice();check('demande le souffle',/Souffle/.test(a),a);}
  await p.evaluate(()=>robot.play());
  await p.waitForFunction(()=>document.querySelector('.doigte')?.textContent.startsWith('De mémoire'),null,{timeout:20000});await p.evaluate(()=>robot.stop());await shot(p,'memoire');
  await p.waitForTimeout(4600);check('montre les doigts après une hésitation',!(await p.locator('.doigte').innerText()).startsWith('De mémoire'));
  await p.evaluate(()=>robot.play(true));
  await p.waitForFunction(()=>/^Phrase/.test(document.querySelector('.etape-nom').textContent),null,{timeout:25000});await p.waitForTimeout(500);await shot(p,'phrase');
  await p.evaluate(()=>robot.stop());
  // Se tromper souvent : l'étape est à refaire.
  await p.locator('.etapes .perle').first().click();
  for(let i=0;i<40&&await p.locator('.etiquette').count()===0;i++){await p.evaluate(()=>robot.keys(['cleMib']));await p.waitForTimeout(800);await p.evaluate(()=>robot.play());await p.waitForTimeout(60);await p.evaluate(()=>robot.stop());}
  await p.waitForSelector('.etiquette',{timeout:5000});check('propose de refaire',(await p.locator('.etiquette h2').innerText())==='Encore une fois ?',one(await p.locator('.etiquette p').innerText()));await shot(p,'refaire');
  await p.close();};

 const chapter=async i=>{const p=await open(i);const t0=Date.now();await p.evaluate(()=>robot.play(true));
  await p.waitForFunction(()=>/Ça s'enchaîne|Tu connais|Fin du|Presque/.test(document.querySelector('.voile:not([hidden]) h2')?.textContent??'')||!!robot.steps.at(-1)?.startsWith('['),null,{timeout:150000,polling:5});
  await p.evaluate(()=>robot.stop());const steps=await p.evaluate(()=>robot.steps);
  const kept=await p.evaluate(()=>Object.values(JSON.parse(localStorage['saxhero.apprentissage']))[0].length);
  const total=await p.evaluate(async song=>{const [{SONGS},{buildLessons},{compileScore}]=await Promise.all([import('/src/songs/index.ts'),import('/src/core/lesson.ts'),import('/src/core/notation.ts')]);return buildLessons(compileScore(SONGS[song])).flatMap(c=>c.steps).length},+song);
  check(`partie ${i+1} : toutes les étapes réussies`,kept===total,`${kept}/${total}, ${Math.round((Date.now()-t0)/1000)} s : ${steps.join(' | ')}`);await shot(p,`partie-${i+1}`);await p.close();};

 const first=await open();const count=await first.evaluate(async song=>{const [{SONGS},{buildLessons},{compileScore}]=await Promise.all([import('/src/songs/index.ts'),import('/src/core/lesson.ts'),import('/src/core/notation.ts')]);return buildLessons(compileScore(SONGS[song])).length},+song);await first.close();
 const jobs=await Promise.allSettled([help(),...Array.from({length:count},(_,i)=>chapter(i))]);
 for(const j of jobs)if(j.status==='rejected')check('essai terminé',false,j.reason.message);
 check('aucune erreur',errs.length===0,errs.join('\n'));await b.close();process.exit(failed?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
