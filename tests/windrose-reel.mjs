// Capture interface motion with the game clock held between camera changes.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
const server=await createServer({server:{host:'127.0.0.1',port:5299,hmr:false},logLevel:'error'})
await server.listen()
const dir=await mkdtemp(join(tmpdir(),'monsoon-preview-'))
const out='playtests/windrose'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const size={width:1280,height:800}
 const p=await browser.newPage({viewport:size,recordVideo:{dir,size}})
 p.setDefaultTimeout(12000)
 const pause=ms=>p.waitForTimeout(ms)
 await p.addInitScript(()=>{
  const raf=requestAnimationFrame.bind(window)
  window.requestAnimationFrame=f=>f.name==='frame'?((window.draw=f),0):raf(f)
  localStorage.setItem('monsoon.settings',JSON.stringify({sound:0,music:false,quality:'Balanced',tone:'light',layout:'windrose'}))
  window.clock=0
 })
 const paint=()=>p.evaluate(()=>{draw(window.clock+=50)})
 const op=key=>p.locator('[data-p="'+key+'"]:visible').first().click()
 const key=k=>p.keyboard.press(k)
 await p.goto(server.resolvedUrls.local[0]+'?practice=botica')
 await p.waitForFunction(()=>window.preview&&window.draw)
 await p.evaluate(()=>document.fonts.ready)
 await paint()
 await pause(650)
 const start=Date.now()
 await pause(1200)
 await op('inspect')
 await pause(820)
 await op('weight')
 await pause(850)
 await op('leave')
 await key('r')
 await paint()
 await pause(1300)
 await key('Tab')
 await pause(1000)
 for(const i of [0,1,2,3,4,5,6,7]){
   await p.locator('[data-point="'+i+'"]').hover()
   await pause(155)
 }
 await p.locator('#overlay [data-a=flip-tone]').click()
 await pause(800)
 await key('m')
 await pause(1550)
 await key('Escape')
 await paint()
 await pause(950)
 await key('Tab')
 await pause(1070)
 await key('Escape')
 await pause(780)
 const seconds=(Date.now()-start)/1000
 await p.close()
 const path=await p.video().path()
 execFileSync('ffmpeg',['-loglevel','error','-y','-sseof','-'+seconds,'-i',path,'-an','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',out+'/Windrose.mp4'])
 console.log('Recorded',seconds,'seconds of interface transitions.')
}finally{
 await browser.close()
 await server.close()
 await rm(dir,{recursive:true,force:true})
}
