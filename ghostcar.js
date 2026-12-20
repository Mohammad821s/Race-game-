import * as T from 'three'
// The ghost: the player's own car drawn as tinted glass. All of it is one mesh (places and directions only), drawn twice,
// and it sits on its own layer, which the road and sea mirrors do not see.
export const GHOST_LAYER=1
// A race car's list of triangles is followed by a shorter one for the Cockpit (batchCar).
const sides=g=>g.userData.full??g.index?.count??g.attributes.position.count
const vertexShader=`varying vec3 vN,vP;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vP=p.xyz;gl_Position=projectionMatrix*p;}`
const fragmentShader=`uniform float strength;uniform vec3 tint;varying vec3 vN,vP;
 void main(){
  float face=abs(dot(normalize(vN),normalize(vP))),rim=pow(1.-face,2.2);
  gl_FragColor=vec4(tint*(.5+.5*face+1.1*rim),strength*(.2+.7*rim));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
// light: the car's first light model, for phones. Its outside is the same, and the inside never shows.
export function createGhost(car,light=null){
 const group=new T.Group()
 group.visible=false
 // Depth first, so only the outside of the car shows and not every part inside it.
 const depth=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide,transparent:true})
 const glass=new T.ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{strength:{value:1},tint:{value:new T.Color(.42,.82,1)}}})
 car.updateWorldMatrix(true,true)
 const inverse=light?new T.Matrix4():car.matrixWorld.clone().invert()
 const parts=[];let count=0,corners=0
 ;(light||car).traverseVisible(o=>{
  if(!o.isMesh||o.isSkinnedMesh||!o.geometry.attributes.normal)return
  parts.push(o);count+=o.geometry.attributes.position.count;corners+=sides(o.geometry)
 })
 const places=new Float32Array(count*3),directions=new Float32Array(count*3),index=new Uint32Array(corners),matrix=new T.Matrix4(),turn=new T.Matrix3(),v=new T.Vector3()
 let vertex=0,corner=0
 for(const {geometry:g,matrixWorld} of parts){
  const {position,normal}=g.attributes
  turn.getNormalMatrix(matrix.multiplyMatrices(inverse,matrixWorld))
  for(let i=0;i<position.count;i++){
   v.fromBufferAttribute(position,i).applyMatrix4(matrix).toArray(places,(vertex+i)*3)
   v.fromBufferAttribute(normal,i).applyNormalMatrix(turn).toArray(directions,(vertex+i)*3)
  }
  const n=sides(g);for(let i=0;i<n;i++)index[corner++]=vertex+(g.index?g.index.getX(i):i)
  vertex+=position.count
 }
 const shape=new T.BufferGeometry()
 shape.setAttribute('position',new T.BufferAttribute(places,3));shape.setAttribute('normal',new T.BufferAttribute(directions,3));shape.setIndex(new T.BufferAttribute(index,1))
 for(const [material,order] of [[depth,20],[glass,21]]){
  const part=new T.Mesh(shape,material)
  part.matrixAutoUpdate=false;part.renderOrder=order;part.layers.set(GHOST_LAYER)
  group.add(part)
 }
 return {group,light:!!light,
  // Fades when it is inside or right beside the player's car, so it never hides the road.
  place(pose,player){
   group.visible=!!pose
   if(!pose)return
   group.position.set(pose.x,.04,pose.z);group.rotation.y=-pose.a
   glass.uniforms.strength.value=.25+.75*T.MathUtils.smoothstep(Math.hypot(pose.x-player.x,pose.z-player.z),1.5,7)
  },
  dispose(){group.removeFromParent();shape.dispose();depth.dispose();glass.dispose()}
 }
}
