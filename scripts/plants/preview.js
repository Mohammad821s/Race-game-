// The scan, the near model, the light model and the far picture side by side, in the game's own material.
import * as T from 'three'
import {GLTFLoader} from '/game/GLTFLoader.js'
import {plant,plantMaterial} from '/game/flora.js'
export async function preview(R,name,scan,cfg){
 const old=GLTFLoader.prototype.loadAsync;GLTFLoader.prototype.loadAsync=function(u,...a){return old.call(this,u.startsWith('flora/')?'/game/'+u:u,...a)}
 const p=await plant(name),s=new T.Scene(),W=460,H=520,raw=(await new GLTFLoader().loadAsync(scan)).scene
 s.background=new T.Color(0x9fb4c8);s.add(new T.HemisphereLight(0xdfefff,0x8a7f66,1.5));const l=new T.DirectionalLight(0xfff0dd,3.2);l.position.set(3,5,4);s.add(l)
 R.toneMapping=T.ACESFilmicToneMapping;R.setSize(W*4,H);R.setScissorTest(true)
 const b=new T.Box3().setFromBufferAttribute(p.levels.near.attributes.position),r=b.getSize(new T.Vector3()).length()/2,c=b.getCenter(new T.Vector3()),cam=new T.PerspectiveCamera(30,W/H,r/50,r*30)
 const m=plantMaterial(p.map,p.bark,p.height);let i=0
 raw.traverse(o=>{if(o.isMesh){o.material.side=T.DoubleSide;if(o.material.transparent){o.material.transparent=false;o.material.alphaTest=.4}}})
 const rb=new T.Box3().setFromObject(raw),rc=rb.getCenter(new T.Vector3());if(!cfg.patch)raw.position.set(c.x-rc.x,b.min.y-rb.min.y,c.z-rc.z)
 const draw=(o,a,e)=>{s.add(o);cam.position.set(c.x+Math.sin(a)*Math.cos(e)*r*4,c.y+Math.sin(e)*r*4,c.z+Math.cos(a)*Math.cos(e)*r*4);cam.lookAt(c);R.setViewport(i*W,0,W,H);R.setScissor(i*W,0,W,H);R.render(s,cam);s.remove(o);i++}
 draw(raw,.6,.1);draw(new T.Mesh(p.levels.near,m),.6,.1);draw(p.levels.mid?new T.Mesh(p.levels.mid,m):new T.Mesh(p.levels.near,m),p.levels.mid?.6:2,.1);draw(new T.Mesh(p.levels.near,m),2.4,.5)
 R.setScissorTest(false);GLTFLoader.prototype.loadAsync=old;return R.domElement.toDataURL('image/jpeg',.88)
}
