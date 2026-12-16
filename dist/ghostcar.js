import * as T from 'three'
// The ghost: the player's own car drawn as tinted glass. It shares the car's geometry, so it costs no memory,
// and sits on its own layer, which the road and sea mirrors do not see.
export const GHOST_LAYER=1
const vertexShader=`varying vec3 vN,vP;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vP=p.xyz;gl_Position=projectionMatrix*p;}`
const fragmentShader=`uniform float strength;uniform vec3 tint;varying vec3 vN,vP;
 void main(){
  float face=abs(dot(normalize(vN),normalize(vP))),rim=pow(1.-face,2.2);
  gl_FragColor=vec4(tint*(.5+.5*face+1.1*rim),strength*(.2+.7*rim));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
export function createGhost(car){
 const group=new T.Group()
 group.visible=false
 // Depth first, so only the outside of the car shows and not every part inside it.
 const depth=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide,transparent:true})
 const glass=new T.ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{strength:{value:1},tint:{value:new T.Color(.42,.82,1)}}})
 car.updateWorldMatrix(true,true)
 const inverse=car.matrixWorld.clone().invert()
 car.traverseVisible(o=>{
  if(!o.isMesh||o.isSkinnedMesh||!o.geometry.attributes.normal)return
  for(const [material,order] of [[depth,20],[glass,21]]){
   const part=new T.Mesh(o.geometry,material)
   part.matrixAutoUpdate=false;part.matrix.multiplyMatrices(inverse,o.matrixWorld)
   part.renderOrder=order;part.layers.set(GHOST_LAYER)
   group.add(part)
  }
 })
 return {group,
  // Fades when it is inside or right beside the player's car, so it never hides the road.
  place(pose,player){
   group.visible=!!pose
   if(!pose)return
   group.position.set(pose.x,.04,pose.z);group.rotation.y=-pose.a
   glass.uniforms.strength.value=.25+.75*T.MathUtils.smoothstep(Math.hypot(pose.x-player.x,pose.z-player.z),1.5,7)
  },
  dispose(){group.removeFromParent();depth.dispose();glass.dispose()}
 }
}
