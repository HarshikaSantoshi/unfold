import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decode,sample} from '../src/card.js'

// Serve the built page from memory at a test origin. No external requests.
const html=readFileSync(new URL('../dist/index.html',import.meta.url))
const base='https://unfold.test/cards/'
async function open(browser,url){
 const page=await browser.newPage({reducedMotion:'reduce',hasTouch:true,viewport:{width:390,height:844}})
 await page.route('**/*',r=>r.request().url().split('#')[0]===base?r.fulfill({body:html,contentType:'text/html'}):r.abort())
 await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.copied=s}}))
 await page.goto(url)
 assert.equal(await page.evaluate(()=>localStorage.length),0)
 return page
}
const card={...sample,design:7,palette:2,occasion:4,to:'Asha 雪 🌸',from:'Maya · मुंबई',greeting:'Congratulations, Asha!',message:'Here’s to you! 🎉\n<Hello> & love #1 %'}
let link=base
for(const channel of ['chrome','msedge','chrome']){
 const browser=await chromium.launch({channel,args:['--in-process-gpu','--enable-unsafe-swiftshader']})
 try{
   const p=await open(browser,link)
   const click=s=>p.click(s,{timeout:6000})
   if(link!==base){
     assert.deepEqual(decode(new URL(p.url()).hash),card)
     await click('#begin');await click('#read')
     assert.equal(await p.textContent('dialog h2'),card.to)
     assert.equal(await p.textContent('dialog em'),'— '+card.from)
     assert.equal(await p.textContent('dialog .kicker'),card.greeting)
     assert.equal(await p.textContent('dialog p'),card.message)
     console.log('Fresh recipient',channel,browser.version())
     if(channel==='chrome')break
     await click('dialog button');await click('.logo')
   }
   await click('#edit')
   for(const name of ['design','palette','occasion'])await p.selectOption('#'+name,String(card[name]))
   for(const name of ['to','from','greeting','message'])await p.fill('#'+name,card[name])
   await click('#share')
   link=await p.evaluate(()=>window.copied)
   assert.ok(link.startsWith(base+'#card='))
   assert.deepEqual(decode(new URL(link).hash),card)
 }finally{await browser.close()}
}
