"""Accelerated browser input and full-duration hunter regression."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 p=b.new_page(viewport={'width':900,'height':600})
 p.add_init_script('window.requestAnimationFrame=()=>0')
 p.goto(Path('index.html').resolve().as_uri())
 ev=p.evaluate
 ev("document.querySelector('#menu button').click()")
 p.locator('#panel button.primary').evaluate('el=>el.click()')
 p.keyboard.down('w')
 ev('for(let i=0;i<70;i++)tick(.05)')
 p.keyboard.up('w')
 print(ev('[mode,x,z]'))
 assert ev('x>-.5&&x<1')
 p.keyboard.press('c')
 p.keyboard.press('f')
 assert ev('crouch&&!on')
 p.keyboard.press('q')
 assert ev('glass===2')
 p.keyboard.press('p')
 assert ev("mode==='pause'")
 ev("settings();document.querySelector('#panel label:last-of-type input').click()")
 p.wait_for_function('()=>!!mic||document.querySelector("#privacy").textContent.includes("unavailable")',polling=100,timeout=8000)
 print("fake mic",ev('!!mic'))
 assert ev('!!mic')
 ev('stopMic();back();play();voice.pause()')
 print(ev('''()=>{
 let deaths=0,rings=0,first=null,hunts=0
 for(let i=0;i<9300;i++){
   let prev=caller
   tick(.1)
   if(!prev&&caller)rings++
   if(path.length)hunts++
   if(mode==='death'){
    if(!first)first=time
    if(time<180)throw Error("early attack")
    retry();deaths++
   }
   if(i%60===0)held={KeyW:1,ShiftLeft:1}
   if(i%60===40){held={};yaw+=1.8}
   if(!Number.isFinite(enemy.x+enemy.z+x+z))throw Error("coordinates")
 }
 if(!hunts||!rings)throw Error("event director")
 return {time,deaths,rings,first,hunts}
}'''))
 b.close()
