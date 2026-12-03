const puppeteer=require('puppeteer-core');
(async()=>{const b=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:'new'});
const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('file:///D:/Projects/herdrpractice/index.html');await new Promise(r=>setTimeout(r,500));
await p.screenshot({path:'screenshots/final_title.png'});
const r=await p.evaluate(()=>{const g=G.game;g.setManual(true);g.start();g.step(5);const pl=g.player;pl.x=3400;pl.y=150;pl.vx=0;pl.vy=0;G.input.set('right',true);let s;for(let i=0;i<600;i++){g.step(1);s=g.state;if(s==='complete')break;}return {state:s,x:pl.x};});
await new Promise(r=>setTimeout(r,300));await p.evaluate(()=>G.game.step(120));await p.screenshot({path:'screenshots/final_complete.png'});
await p.evaluate(()=>{G.game.restart();G.input.releaseAll();G.game.step(60)});await p.screenshot({path:'screenshots/final_play.png'});
console.log(JSON.stringify(r),'errors:',errs.length?errs:'none');await b.close();})();
