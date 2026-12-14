import * as T from 'three'
export const spans=[['arthur',213],['alex',754],['golden',1390],['arthur',2060],['golden',2695],['alex',3280],['arthur',3850]]
export const sunVector=new T.Vector3(-.225,.166,-1).normalize()
const image=new Image(); image.src='river/sky.jpg'
export const panorama=image
export const city=[],arches=[]
let seed=276
function random(){seed=seed*16807%2147483647;return seed/2147483647}
const pattern=document.createElement('canvas');pattern.width=pattern.height=512
const brush=pattern.getContext('2d')
for(let f=4;f<=128;f*=2){
 const o=document.createElement('canvas');o.width=o.height=f
 const c=o.getContext('2d')
 for(let y=0;y<f;y++)for(let x=0;x<f;x++){let n=Math.round(random()*255);c.fillStyle='rgb('+n+','+n+','+n+')';c.fillRect(x,y,1,1)}
 brush.globalAlpha=f===4?1:Math.pow(4/f,.91);brush.drawImage(o,0,0,512,512)
}
const weather=new T.CanvasTexture(pattern);weather.wrapS=weather.wrapT=T.MirroredRepeatWrapping
const uni={uTime:{value:0},uDist:{value:0},uNoise:{value:weather},uSun:{value:sunVector}}
const shared=`uniform float uTime,uDist; uniform vec3 uSun; uniform sampler2D uNoise;
float cloud(vec2 xz){
 vec2 uv=(xz+vec2(uTime*5.,-uDist+uTime*1.2))*.00185;
 return smoothstep(.46,.69,texture2D(uNoise,uv).r);
}`
export function cloudShadow(mat){
 if(mat.userData.cloud||!mat.isMeshStandardMaterial)return
 mat.userData.cloud=true
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uni)
  s.vertexShader='varying vec3 vCloudPos;\n'+s.vertexShader.replace('#include <project_vertex>',`
 vec4 wp=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 wp=instanceMatrix*wp;
 #endif
 vCloudPos=(modelMatrix*wp).xyz;
 #include <project_vertex>`)
  s.fragmentShader=shared+'\nvarying vec3 vCloudPos;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 float shade=cloud(vCloudPos.xz+uSun.xz*(90.-vCloudPos.y)/uSun.y);
 outgoingLight*=1.-.48*shade;
 #include <opaque_fragment>`)
 }
 mat.needsUpdate=true
}
function landscape(S){
 const map=new T.Texture(image);map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping
 image.decode().then(()=>map.needsUpdate=true)
 const uniforms={...uni,uPhoto:{value:map}}
 const dome=new T.Mesh(new T.SphereGeometry(675,48,28),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms,
 vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:shared+`
 uniform sampler2D uPhoto;varying vec3 ray;
 void main(){
 vec3 dir=normalize(ray);vec2 uv=vec2(.647+atan(dir.x,-dir.z)/6.283185,.065+asin(dir.y)*.566);
 vec3 base=texture2D(uPhoto,vec2(uv.x,max(.065,uv.y))).rgb;
 float q=length(dir-uSun);
 float cover=cloud(dir.xz*90./max(dir.y,.04));
 float veil=cover*smoothstep(.025,.115,dir.y);
 base=mix(base*vec3(1.2,1.04,.94),vec3(.55,.56,.60)+vec3(.36,.20,.08)*exp(-q*5.),veil*.61);
 base=mix(vec3(.97,.72,.52),base,smoothstep(-.015,.09,dir.y));
 base+=vec3(1.,.61,.27)*(1.-veil*.87)*(.58*exp(-q*8.)+1.7*exp(-q*42.)+4.*(1.-smoothstep(.013,.015,q)));
 gl_FragColor=vec4(base,1.);
 #include <colorspace_fragment>
 }`}))
 dome.renderOrder=-30;S.add(dome)
 const water=new T.Mesh(new T.PlaneGeometry(1200,1100),new T.ShaderMaterial({uniforms,vertexShader:`
 varying vec3 point;void main(){point=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}`,
 fragmentShader:shared+`varying vec3 point;void main(){
 vec2 uv=point.xz-vec2(0.,uDist);vec3 viewDir=normalize(cameraPosition-point);
 float ripples=texture2D(uNoise,uv*vec2(.03,.155)+uTime*.033).r-.5;
 vec3 norm=normalize(vec3(ripples*.33,1.,ripples*.56));
 vec3 r=reflect(-viewDir,norm);
 float highlight=pow(max(0.,dot(r,uSun)),65.);
 vec3 col=mix(vec3(.028,.095,.118),vec3(.56,.63,.68),pow(1.-abs(dot(norm,viewDir)),4.));
 col+=vec3(1.,.69,.35)*highlight*1.7;
 gl_FragColor=vec4(col*(1.-.36*cloud(point.xz+uSun.xz*99./uSun.y)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}))
 water.rotation.x=-Math.PI/2;water.position.set(0,-8.8,-200);S.add(water)
}
export async function unpack(name){
 const b=await (await fetch('river/'+name+'.bin')).arrayBuffer(),count=new Uint32Array(b,0,1)[0]
 const kind=new Float32Array(count),packed=new Float32Array(b,4,count*4),bits=new Uint32Array(b,4,count*4),pos=new Float32Array(count*3),rgb=new Float32Array(count*3),col=new T.Color()
 for(let i=0;i<count;i++){
  const j=i*4;pos[i*3]=packed[j];pos[i*3+1]=packed[j+1];pos[i*3+2]=packed[j+2]
  col.setHex(bits[j+3]&0xffffff)
  kind[i]=bits[j+3]>>>24
  if(kind[i]===1)col.multiplyScalar(1.19)
  col.toArray(rgb,i*3)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(rgb,3));g.setAttribute('surfaceKind',new T.BufferAttribute(kind,1))
 g.setIndex(new T.BufferAttribute(new Uint32Array(b,4+count*16),1));g.computeVertexNormals();g.computeBoundingBox()
 return g
}
export function facade(g){
 const canvas=document.createElement('canvas');canvas.width=520;canvas.height=420
 const ctx=canvas.getContext('2d'),p=g.attributes.position.array,c=g.attributes.color.array,idx=g.index.array,faces=[]
 for(let j=0;j<idx.length;j+=3){
  const a=idx[j]*3,b=idx[j+1]*3,e=idx[j+2]*3
  const pts=[a,b,e].map(i=>[260+(p[i]+p[i+2]*.26)*380,416-p[i+1]*406,p[i+2]-.26*p[i]])
  const diff=(pts[1][0]-pts[0][0])*(pts[2][1]-pts[0][1])-(pts[2][0]-pts[0][0])*(pts[1][1]-pts[0][1])
  if(diff>=0)continue
  const k=.74+Math.max(0,-g.attributes.normal.getX(idx[j]))*.68
  faces.push([pts,pts[0][2]+pts[1][2]+pts[2][2],new T.Color().fromArray(c,a).multiplyScalar(k).getStyle()])
 }
 faces.sort((a,b)=>a[1]-b[1])
 ctx.lineWidth=.5
 for(const [points,,color] of faces){ctx.fillStyle=ctx.strokeStyle=color;ctx.beginPath();for(const v of points)ctx.lineTo(v[0],v[1]);ctx.closePath();ctx.fill();ctx.stroke()}
 return canvas
}
// The canvas renderer has no depth buffer. Clip submerged legs against the deck once.
function deckClip(g){
 const pos=g.attributes.position,colors=g.attributes.color
 const points=[],tints=[],indices=[]
 for(let i=0;i<pos.count;i++){
  points.push(new T.Vector3().fromBufferAttribute(pos,i))
  tints.push(new T.Vector3().fromBufferAttribute(colors,i))
 }
 for(let i=0;i<g.index.count;i+=3){
  const tri=g.index.array.subarray(i,i+3),face=[]
  for(let j=0;j<3;j++){
   const a=tri[j],b=tri[(j+1)%3],u=points[a],v=points[b]
   if(u.y>=0)face.push(a)
   if((u.y<0)!=(v.y<0)){
    const f=u.y/(u.y-v.y)
    face.push(points.length);points.push(u.clone().lerp(v,f));tints.push(tints[a].clone().lerp(tints[b],f))
   }
  }
  for(let k=2;k<face.length;k++)indices.push(face[0],face[k-1],face[k])
 }
 g.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(v=>v.toArray()),3))
 g.setAttribute('color',new T.Float32BufferAttribute(tints.flatMap(v=>v.toArray()),3))
 g.setIndex(indices);g.deleteAttribute('normal');g.computeVertexNormals()
}
export function river(S,gpu){
 if(gpu)landscape(S)
 const buildings=new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.28,flatShading:true,side:T.DoubleSide})
 const structure=new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.35,flatShading:true,side:T.DoubleSide})
 cloudShadow(buildings);cloudShadow(structure)
 const root=new T.Group();S.add(root)
 const aims=[]
 for(let side of [-1,1]){
  for(let rank=0;rank<2;rank++){
   let z=0
   while(z<4600){
    const i=Math.floor(random()*14),dense=Math.cos(z*.0045+side*1.4)
    let h=rank?40+random()*74:16+random()*39
    if(i===7||i===5)h*=.67
    let x=side*((rank?150:94)+random()*32+dense*12)
    aims.push({i,x,z,h,angle:random()*1.6});z+=h*.58+12
   }
  }
 }
 const ready=Promise.all([fetch('river/blocks.json').then(r=>r.json()).then(async names=>{
  const geometry=await Promise.all(names.map(unpack))
  for(let i=0;i<names.length;i++){
   const geom=geometry[i],sprite=gpu?null:facade(geom)
   for(const p of aims.filter(o=>o.i===i)){
    const m=new T.Mesh(geom,buildings);m.scale.setScalar(p.h);m.position.set(p.x,-7,-p.z);m.rotation.y=p.angle
    m.receiveShadow=true;root.add(m);city.push({...p,sprite,m})
   }
  }
 }),...['arthur','golden','alex'].map(async name=>{
  const g=await unpack(name)
  if(!gpu)deckClip(g)
  for(let [id,z] of spans)if(id===name){
   let m=new T.Mesh(g,structure);m.position.z=-z;m.castShadow=m.receiveShadow=true;root.add(m);arches.push({name,z,m})
  }
 })])
 function update(d,t){
  root.position.z=d;uni.uDist.value=d;uni.uTime.value=t
  for(const p of city)p.m.visible=p.z>d-60&&p.z<d+565
  for(const b of arches)b.m.visible=b.z>d-360&&b.z<d+840
 }
 return {ready,update}
}
