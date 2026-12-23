const { chromium } = require('playwright');
const out=require('node:path').join(__dirname,'../../captures/');require('node:fs').mkdirSync(out,{recursive:true});
const song=+(process.argv[2]||0);
(async()=>{
 const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
 const errs=[];
 const open=async(auto,mode)=>{const p=await b.newPage({viewport:{width:1366,height:768}});p.on('pageerror',e=>errs.push('PAGE '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CONSOLE '+m.text())});
  await p.addInitScript(a=>localStorage.setItem('saxhero.reglages',JSON.stringify({welcomed:true,autoBreath:a})),auto);
  await p.goto('http://localhost:5173/');await p.waitForSelector('.anche');await p.locator('.anche').nth(song).click();await p.locator('.mode',{hasText:mode}).first().click();await p.waitForSelector('.jeu');return p;};
 const loop=async()=>{const p=await open(true,"S'entraîner");await p.locator('select').nth(1).selectOption('2');await p.locator('select').nth(0).selectOption('2');
  await p.waitForTimeout(3500);await p.keyboard.press('Escape');const t1=await p.evaluate(()=>window.saxhero.run().time);await p.waitForTimeout(600);const t2=await p.evaluate(()=>window.saxhero.run().time);
  await p.locator('.etiquette button',{hasText:'Reprendre'}).click();await p.waitForTimeout(9000);
  console.log('boucle: pause fige',t1===t2,'| tours',await p.evaluate(()=>window.saxhero.run().laps),'| phase',await p.evaluate(()=>window.saxhero.run().phase));
  await p.getByRole('button',{name:'Écouter'}).click();await p.waitForTimeout(4500);await p.screenshot({path:out+`ecouter-${song}.png`});await p.close();};
 await loop();
 console.log(errs.length?errs.join('\n'):'aucune erreur');await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
