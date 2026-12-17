import * as T from 'three'
import {cars} from '/cars.js'
import {loadCar,useRenderer,setCarQuality} from '/vehicles.js'
import {RoomEnvironment} from '/RoomEnvironment.js'
const R=new T.WebGLRenderer({canvas:document.getElementById('c'),antialias:true,preserveDrawingBuffer:true})
useRenderer(R);R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.1;R.setPixelRatio(1)
const S=new T.Scene();S.background=new T.Color(0x8a93a0)
S.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.03).texture
S.add(new T.HemisphereLight(0xffffff,0x888888,1.6));const L=new T.DirectionalLight(0xffffff,1.5);L.position.set(3,6,-4);S.add(L)
const grid=new T.GridHelper(10,100,0x335577,0x77808c);S.add(grid);grid.visible=false
let rig=null
// metres, car forward is -z, driver's left is -x
window.studio={T,S,R,cars,get rig(){return rig},
 async load(id,{hq=false,driver=null,paint=null}={}){
  if(rig)S.remove(rig.group)
  const i=cars.findIndex(c=>c[0]===id);setCarQuality(hq)
  const car=await loadCar(i,null,hq);if(paint)car.paint(paint)
  const g=new T.Group();g.add(car.obj);S.add(g);g.updateMatrixWorld(true)
  rig={group:g,car,level:[0,0],i}
  window.D??=await import('/drivers.js');window.SEATS??=await import('/seats.js');rig.id=id
  if(driver)await studio.seat(driver)
  return {wheels:car.wheels.length}
 },
 // put the driver in again, with changed seat values if given (m or f), without loading the car again
 async seat(who,change){const t=await D.driversReady();if(rig.driver){rig.group.remove(rig.driver);D.restCar(rig)}
  if(change)Object.assign(SEATS.seats[rig.id]??={},change)
  const s=SEATS.seatOf(rig.id,who)
  if(!rig.car.helm&&s.helm){const g=new T.Group(),[x,y,z,r,w=.175]=s.helm;g.position.set(x,y,z);g.quaternion.setFromAxisAngle(new T.Vector3(1,0,0),-r*Math.PI/180);const m=new T.Mesh(new T.TorusGeometry(w,.014,10,40),new T.MeshBasicMaterial({color:0x00ff66}));g.add(m);g.userData={rest:g.quaternion.clone(),grips:[[-w,.02],[w,.02]]};rig.group.add(g);rig.car.helm=g}
  rig.driver=D.seatDriver(t,rig,{i:0,steer:0},who==='f');rig.group.updateMatrixWorld(true);return rig.body?.stretch},
 steer(s){D.steerCar(rig,s,10);rig.group.updateMatrixWorld(true);return {...rig.body?.stretch}},
 spin(a){for(const w of rig.car.wheels)w.rotateX(a)},
 // view: {pos:[x,y,z],look:[x,y,z],fov,ortho:halfHeight,clip:[[nx,ny,nz,d],...],up}
 draw(view,w=800,h=600){
  R.setSize(w,h);let C
  if(view.ortho){const k=view.ortho,a=w/h;C=new T.OrthographicCamera(-k*a,k*a,k,-k,.01,50)}else C=new T.PerspectiveCamera(view.fov||35,w/h,.02,60)
  if(view.up)C.up.set(...view.up);C.position.set(...view.pos);C.lookAt(...view.look);C.updateMatrixWorld()
  R.clippingPlanes=(view.clip||[]).map(([x,y,z,d])=>new T.Plane(new T.Vector3(x,y,z),d))
  grid.visible=!!view.grid;R.render(S,C)
 }}
window.ready=true
