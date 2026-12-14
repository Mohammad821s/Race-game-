import * as T from 'three'
import {VignetteShader} from './VignetteShader.js'
export function lighting(R,S,sun,gpu,road,plane){
 const tex=(url,x,y,srgb=false)=>{
  let m=new T.TextureLoader().load(url)
  m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(x,y);m.anisotropy=8
  if(srgb)m.colorSpace=T.SRGBColorSpace
  return m
 }
 const asphalt=tex('asphalt_02_diff_1k.jpg',3,120,true),normal=tex('asphalt_02_nor_gl_1k.jpg',3,120),rough=tex('asphalt_02_rough_1k.jpg',3,120)
 const cement=tex('concrete.jpg',1,240,true)
 const mat=new T.MeshStandardMaterial({map:asphalt,normalMap:normal,roughnessMap:rough,normalScale:new T.Vector2(.53,.53),roughness:.83,color:0xb9b9bf})
 const surface=plane(12,480,0,-210,mat);surface.receiveShadow=true
 const paint=plane(12,480,.009,-210,new T.MeshStandardMaterial({map:road,transparent:true,alphaTest:.22,roughness:.68}));paint.receiveShadow=true
 const edges=[]
 for(const side of [-1,1]){
  const pavement=plane(1.25,480,.205,-210,new T.MeshStandardMaterial({map:cement,bumpMap:cement,bumpScale:.045,color:0xd0c6bd}))
  pavement.position.x=side*6.53;pavement.receiveShadow=true
  const curb=plane(480,.21,0,-210,new T.MeshStandardMaterial({map:cement,color:0xbcb4ad,side:T.DoubleSide}))
  curb.rotation.set(0,side*Math.PI/2,0)
  curb.material.map=cement.clone();curb.material.map.repeat.set(240,.1)
  edges.push([curb.material.map,side]);curb.position.set(side*5.905,.1,-210);curb.receiveShadow=true
 }
 let overlay,cam
 if(gpu){
  R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap
  R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.04
  sun.castShadow=true;sun.shadow.mapSize.setScalar(innerWidth<800?1024:2048)
  Object.assign(sun.shadow.camera,{left:-30,right:30,top:18,bottom:-18,near:1,far:155})
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00019;sun.shadow.normalBias=.035
  sun.position.set(-17.1,12.616,-90);sun.target.position.set(0,0,-14);S.add(sun.target)
  overlay=new T.Scene();cam=new T.OrthographicCamera(-1,1,1,-1,0,2);cam.position.z=1
  const vignette=new T.ShaderMaterial({...VignetteShader,uniforms:{offset:{value:1.08},darkness:{value:.55}},transparent:true,depthWrite:false,depthTest:false,
   fragmentShader:VignetteShader.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );','').replace(/gl_FragColor = .+;/,'gl_FragColor = vec4(.014,.012,.04,darkness*dot(uv,uv));')})
  overlay.add(new T.Mesh(new T.PlaneGeometry(2,2),vignette))
 }
 return {update(d){for(let t of [asphalt,normal,rough])t.offset.y=(d/4)%1;cement.offset.y=(d/2)%1;for(let [edge,side] of edges)edge.offset.x=side*(d/2)%1},
 draw(){if(!gpu)return;R.autoClear=false;R.render(overlay,cam);R.autoClear=true}}
}
