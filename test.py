from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME') or None,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 p=b.new_page(viewport={'width':640,'height':420})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script("window.requestAnimationFrame=cb=>{window.testFrame=cb}")
 ev=p.evaluate
 for ending in range(3):
  p.goto(Path('index.html').resolve().as_uri())
  ev('warning();begin();tick(.01)')
  print('started',ev('[mode,x,z,yaw,pitch]'))
  print(ev('''() => {
   function assert(ok,msg){if(!ok)throw Error(msg)}
   function focus(o){
    for(let i=0;i<64;i++){
     let a=i*.09817477,tx=o.x+Math.sin(a)*1.45,tz=o.z+Math.cos(a)*1.45
     if(blocked(tx,tz))continue
     let walk=route(player(),{x:tx,z:tz})
     if(!walk.length||dist(walk.at(-1),{x:tx,z:tz})>.45)continue
     x=tx;z=tz;cam.position.set(x,1.62,z);cam.lookAt(o.x,o.y,o.z)
     if(aim()===o)return true
    }
    throw Error("unreachable "+o.name+" "+o.x+" "+o.z)
   }
   function use(o){focus(o);interact(aim())}
   for(let door of doors){focus(door);if(!door.open)interact(door);door.angle=1}
   for(let o of objects)if(o.type!=='door')focus(o)
   assert(!blocked(-5.3,8),'spawn')
   time=179;enemy=player();hunt(.1);assert(mode==='play','grace')
   time=181;hunt(.1);assert(mode==='caught','catch');tick(2);assert(mode==='death','death menu');retry()
   time+=11;let h=hides[0];use(h);interact(null);use(h);assert(h.uses===2,'memory')
   enemy={x:h.x,z:h.z+.4};attract(x,z,24);hunt(.05);assert(mode==='caught','heard in hiding');tick(2);retry()
   for(let o of cases){
    use(o);assert(mode==='safe','safe');play()
    for(let c of o.parts){use(c);assert(mode==='read','read');play()}
    use(o);for(let digit of o.code)document.querySelectorAll('#pad button')[(Number(digit)+9)%10].click()
    assert(keys===o.id+1,'key '+pin);use(gate);assert(used===keys-1,'timer');time=cycle+interval;haunt();use(gate);assert(used===keys,'lock');cam.rotation.set(0,0,0);haunt()
   }
   assert(second,'message')
   return [used,erased,second,mode]
  }'''))
  if ending==2:
   ev("on=false;x=0;z=3;cam.position.set(x,1.62,z);cam.lookAt(-1.36,1.65,3);interact(aim())")
   assert ev('secret')
  ev('x=0;z=-10.5;cam.position.set(x,1.62,z);cam.lookAt(0,1.3,-11.77);interact(aim())')
  assert ev('mode')=='choice'
  assert ev("document.querySelectorAll('#panel button').length")==3+(ending==2)
  ev("document.querySelectorAll('#panel button')["+str(ending)+"].click()")
  assert ev("mode")=='end'
  print(ev("document.querySelector('#panel h2').textContent"))
  assert not errors,errors
 b.close()
