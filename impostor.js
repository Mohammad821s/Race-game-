// Impostors: a model is rendered once from several directions into one texture strip.
// Far away, each instance is a single camera-facing card that shows the view matching
// the angle it is seen from, so it reads as 3D from anywhere for two triangles.
import * as T from 'three'

export function bakeImpostor(renderer,model,frames=8,size=256){
 const box=new T.Box3().setFromObject(model),centre=box.getCenter(new T.Vector3()),dim=box.getSize(new T.Vector3())
 const half=Math.max(dim.x,dim.z)*.5,height=dim.y
 const target=new T.WebGLRenderTarget(size*frames,size*Math.ceil(height/(2*half)),{colorSpace:T.SRGBColorSpace})
 const scene=new T.Scene()
 scene.add(new T.HemisphereLight(0xffffff,0x445533,2.2))
 const sun=new T.DirectionalLight(0xffffff,1.6);sun.position.set(2,4,3);scene.add(sun)
 const holder=model.clone();holder.position.sub(centre).setY(-box.min.y);scene.add(holder)
 const camera=new T.OrthographicCamera(-half,half,height,0,.1,half*8)
 const previous={target:renderer.getRenderTarget(),colour:renderer.getClearColor(new T.Color()),alpha:renderer.getClearAlpha(),scissor:renderer.getScissorTest(),tone:renderer.toneMapping,viewport:renderer.getViewport(new T.Vector4()),box:renderer.getScissor(new T.Vector4())}
 renderer.setRenderTarget(target);renderer.setClearColor(0x000000,0);renderer.toneMapping=T.NoToneMapping;renderer.clear()
 renderer.setScissorTest(true)
 const h=target.height
 for(let i=0;i<frames;i++){
  const a=i/frames*Math.PI*2
  camera.position.set(Math.sin(a)*half*4,0,Math.cos(a)*half*4);camera.lookAt(0,0,0);camera.updateMatrixWorld()
  renderer.setViewport(i*size,0,size,h);renderer.setScissor(i*size,0,size,h)
  renderer.render(scene,camera)
 }
 // Hand the renderer back exactly as found: a leftover viewport squeezes the game into one strip.
 renderer.setRenderTarget(previous.target);renderer.setViewport(previous.viewport);renderer.setScissor(previous.box);renderer.setScissorTest(previous.scissor)
 renderer.setClearColor(previous.colour,previous.alpha);renderer.toneMapping=previous.tone
 return {texture:target.texture,target,frames,width:half*2,height}
}

export function impostorField(baked,matrices,near){
 const g=new T.PlaneGeometry(1,1);g.translate(0,.5,0)
 const uniforms={atlas:{value:baked.texture},frames:{value:baked.frames},near:{value:near},light:{value:new T.Color(1,1,1)},glow:{value:new T.Color(0,0,0)}}
 const m=new T.ShaderMaterial({uniforms,fog:false,
  vertexShader:`uniform float frames,near;varying vec2 vUv;varying float vFade;
   void main(){
    vec3 pos=instanceMatrix[3].xyz;
    float sx=length(instanceMatrix[0].xyz),sy=length(instanceMatrix[1].xyz);
    float yaw=atan(-instanceMatrix[0].z,instanceMatrix[0].x);
    vec3 toCam=cameraPosition-pos;
    float angle=atan(toCam.x,toCam.z)-yaw;
    float frame=mod(floor(angle/6.2831853*frames+.5),frames);
    vec3 right=normalize(vec3(toCam.z,0.,-toCam.x));
    vec3 world=pos+right*position.x*sx*${baked.width.toFixed(3)}+vec3(0.,position.y*sy*${baked.height.toFixed(3)},0.);
    vUv=vec2((frame+uv.x)/frames,uv.y);
    vFade=smoothstep(near-12.,near+12.,length(toCam.xz));
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`uniform sampler2D atlas;uniform vec3 light,glow;varying vec2 vUv;varying float vFade;
   void main(){
    vec4 c=texture2D(atlas,vUv);
    // Dithered crossfade with the full model up close; no sorting needed.
    float d=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    if(c.a<.5||d>vFade)discard;
    gl_FragColor=vec4(c.rgb*light+glow*c.g,1.);
    #include <colorspace_fragment>
   }`})
 const mesh=new T.InstancedMesh(g,m,matrices.length)
 matrices.forEach((x,i)=>mesh.setMatrixAt(i,x))
 mesh.frustumCulled=false
 mesh.userData.impostor=baked
 return mesh
}
