import { chromium } from 'playwright-core';
// Projde stránky webu a hlídá chyby, prázdný obsah a vodorovné přetékání.
import os from 'node:os';
const [,,base,vw,vh]=process.argv, mob=+vw<800, S=os.tmpdir()+'/rodokmen-';
const b=await chromium.launch({channel:'chrome'}), c=await b.newContext({viewport:{width:+vw,height:+vh},isMobile:mob,hasTouch:mob,reducedMotion:'reduce'}), err=[];
const p=await c.newPage(); p.on('pageerror',e=>err.push(e.message)); p.on('console',m=>m.type()==='error'&&err.push(m.text())); p.on('response',r=>r.status()>=400&&err.push(r.status()+' '+r.url()));
for (const h of ['','strom','strom?osoba=c5ann','velky-strom','osoba/a428','osoba/a12','generace','generace/8','cas','statistiky','pribehy','hledat','rodina','o-rodokmenu','neexistuje']) {
 await p.goto(base+'#/'+h); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(h==='velky-strom'?1200:300);
 const o=await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth, document.querySelector('#root').innerText.length]); if(o[0]>0) err.push(`${h}: přetéká ${o[0]}px`); if(o[1]<60) err.push(`${h}: prázdná`);
 await p.screenshot({path:`${S}${vw}-${h.replace(/\W/g,'_')||'domu'}.jpg`,type:'jpeg',quality:80});
}
console.log(vw, err.length?err.join('\n'):'15 stránek bez chyb'); await b.close();
