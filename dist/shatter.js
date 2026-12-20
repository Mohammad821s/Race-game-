import * as T from 'three'
// Screen effects over the finished picture: shockwave ring, zoom punch, shake, and the SSS glass break.
// The canvas is copied after the normal draw and drawn again through one shader, so every quality tier keeps
// its exact look and nothing is spent while no effect runs. All of it is picture only: race time never changes.
// The glass itself (cracks and shards) is drawn on a second, see-through canvas above the HUD.
// Lengths are in screen heights, y down, from the top left corner.
const IMAGE=2000/1125                       // shape of cracks.jpg
const A=[80/1125,52/1125]                   // impact A, from the left and the top
const B=[(2000-1962)/1125,1092/1125]        // impact B, from the right and the top
export const BREAK={
 second:.38,secondPower:.8,                 // impact B: when, and how strong next to A
 flash:.15,zoom:.07,shake:.028,fringe:.013,settle:.4,
 crackA:[[0,.09,.42],[.62,.76,.95]],        // from, to, radius reached
 crackB:[[.38,.47,.36],[.68,.82,.88]],
 mood:[.1,.45,3.6,3.8],grey:.65,push:.03,   // in, full, starts to leave, gone
 shards:90,slow:1.6,slowRate:.045,          // when the shards almost freeze, and how slowly they drift then
 back:[2.7,3.7],                            // shards fly home, cracks retract
 ring:3.72,ringFor:.7,end:4.42
}
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),out=x=>1-(1-clamp(x))**3,smooth=(x,a,b)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)}

const quad='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
// Baked once from the crack image: soft cracks, how the glass bends the view (slope of the cracks plus loose
// cells near the impacts) and the jagged noise of the growing edge.
const bakeShader=`varying vec2 vUv;uniform sampler2D cracks;uniform vec2 a,b;
vec2 hash2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(i).x,hash2(i+vec2(1,0)).x,f.x),mix(hash2(i+vec2(0,1)).x,hash2(i+1.).x,f.x),f.y);}
float soft(vec2 uv,float r){float s=0.,n=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){float w=exp(-float(i*i+j*j)*.35);s+=w*texture2D(cracks,uv+vec2(i,j)*r/vec2(${IMAGE.toFixed(4)},1.)).r;n+=w;}return s/n;}
vec2 cells(vec2 p,vec2 c){
 vec2 v=p-c;float r=length(v);
 vec2 q=v/max(r,1e-4)*log(1.+r*16.)*3.1,i=floor(q);float best=9.;vec2 id=vec2(0.);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=i+vec2(x,y),d=g+hash2(g)-q;float l=dot(d,d);if(l<best){best=l;id=g;}}
 return (hash2(id+7.3)-.5)*2.*.015*(1.-smoothstep(.16,.44,r));
}
void main(){
 vec2 p=vec2(vUv.x*${IMAGE.toFixed(4)},1.-vUv.y);float e=.0022;
 vec2 slope=vec2(soft(vUv+vec2(e/${IMAGE.toFixed(4)},0.),.0011)-soft(vUv-vec2(e/${IMAGE.toFixed(4)},0.),.0011),soft(vUv-vec2(0.,e),.0011)-soft(vUv+vec2(0.,e),.0011));
 vec2 shift=clamp(slope*.05,-.016,.016)+cells(p,a)+cells(p,b);
 float jag=.55*noise(p*26.)+.3*noise(p*70.)+.15*noise(p*170.);
 gl_FragColor=vec4(soft(vUv,.0035),clamp(shift/.07+.5,0.,1.),jag);
}`

// Where the glass has broken so far. The edge of a growing crack is ragged: some lines run ahead, others lag.
const broken=`uniform sampler2D baked;uniform float aspect;uniform vec2 a,b;uniform vec4 radius; // crack A, crack B, white tips, orange tips
struct Glass{vec2 ua,ub;float da,db,ea,eb,ina,inb,va,vb;vec4 ma,mb;};
Glass look(vec2 p,float v){
 Glass g;
 g.ua=vec2(p.x/${IMAGE.toFixed(4)},v);g.ub=vec2(1.-(aspect-p.x)/${IMAGE.toFixed(4)},v);
 g.da=distance(p,a);g.db=distance(p,b);g.ina=step(g.ua.x,.5);g.inb=step(.6,g.ub.x);
 g.ma=texture2D(baked,g.ua);g.mb=texture2D(baked,g.ub);
 g.ea=radius.x*(1.+(g.ma.a-.5)*.55)-g.da;g.eb=radius.y*(1.+(g.mb.a-.5)*.55)-g.db;
 g.va=smoothstep(0.,.012,g.ea)*g.ina;g.vb=smoothstep(0.,.012,g.eb)*g.inb;
 return g;
}`
// The race view behind the HUD: bending, shake, zoom, colour.
const viewShader=`varying vec2 vUv;uniform sampler2D view;uniform float glass;
${broken}
uniform vec2 shake;uniform float zoom;
uniform vec4 ring,ring2;uniform vec2 ringAt;        // radius, width, bend, light
uniform vec4 pulse;                                 // flash, fringe A, fringe B, corner light
uniform vec3 mood;                                  // grey, vignette, red
vec2 wave(vec2 p,vec2 c,vec4 w,inout float light){
 vec2 d=p-c;float r=length(d),x=(r-w.x)/w.y,k=exp(-x*x);
 light+=k*w.w;
 return d/max(r,1e-4)*k*w.z;
}
void main(){
 vec2 p=vec2(vUv.x*aspect,1.-vUv.y),move=vec2(0.);float light=0.,white=0.,home=0.;vec2 split=vec2(0.);
 if(ring.z>0.)move-=wave(p,ringAt,ring,light);
 if(ring2.z>0.)move-=wave(p,vec2(aspect*.5,.5),ring2,white);
 if(glass>0.){
  Glass g=look(p,vUv.y);
  move+=((g.ma.gb-.5)*g.va+(g.mb.gb-.5)*g.vb)*.07;
  home=exp(-g.da*7.)+exp(-g.db*7.);
  split=(p-a)*pulse.y*smoothstep(1.3,0.,g.da)+(p-b)*pulse.z*smoothstep(1.3,0.,g.db);
 }
 vec2 toUv=vec2(1./aspect,-1.);
 vec2 uv=(vUv-.5)/(1.+zoom)+.5+shake+move*toUv;
 vec3 c;
 if(dot(split,split)>1e-8){split*=toUv;c=vec3(texture2D(view,uv+split).r,texture2D(view,uv).g,texture2D(view,uv-split).b);}
 else c=texture2D(view,uv).rgb;
 vec2 o=vUv-.5;float far=dot(o,o)*2.;
 c=mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),mood.x);
 c*=1.-mood.y*smoothstep(.16,.95,far);
 c+=vec3(.85,.03,.02)*mood.z*smoothstep(.3,1.,far);
 c+=vec3(1.,.46,.1)*home*pulse.w;
 c+=vec3(1.,.97,.9)*light+vec3(.72,.88,1.)*white+vec3(.95,.98,1.)*pulse.x*(.45+.55*min(1.,home*1.6));
 gl_FragColor=vec4(c,1.);
}`
// The cracks above the HUD, see-through: light adds, shadow darkens what is below.
const crackShader=`varying vec2 vUv;uniform sampler2D cracks;
${broken}
void main(){
 vec2 p=vec2(vUv.x*aspect,1.-vUv.y);Glass g=look(p,vUv.y);
 float ca=texture2D(cracks,g.ua).r,cb=texture2D(cracks,g.ub).r;
 float line=smoothstep(.05,.62,ca)*g.va+smoothstep(.05,.62,cb)*g.vb;
 vec2 low=vec2(-.0032/${IMAGE.toFixed(4)},.0038);
 float shade=smoothstep(.05,.5,texture2D(cracks,g.ua+low).r)*g.va+smoothstep(.05,.5,texture2D(cracks,g.ub+low).r)*g.vb;
 float ta=exp(-abs(g.ea-.012)*24.)*step(-.004,g.ea)*g.ina,tb=exp(-abs(g.eb-.012)*24.)*step(-.004,g.eb)*g.inb;
 float tip=ta*(ca+g.ma.r*1.9)+tb*(cb+g.mb.r*1.9);
 float solid=clamp(line*1.25,0.,1.)*.9,dark=.62*clamp(shade-line*.5,0.,1.);
 vec3 c=vec3(.84,.94,1.)*solid+vec3(.86,.95,1.)*tip*radius.z*1.7+vec3(1.,.46,.1)*tip*radius.w*1.9;
 gl_FragColor=vec4(c,max(solid+dark*(1.-solid),min(1.,max(c.r,c.b)*.6)));
}`

// Shards: outlines cut from the glass sheet, given a little thickness, flown entirely by the vertex shader.
const shardVertex=`attribute vec3 face;attribute vec4 home;attribute vec4 spin;attribute vec4 info;attribute float rim;
uniform float aspect,age,later,back;uniform vec2 a,b;
varying vec2 vAtlas;varying vec3 vN;varying float vRim,vFade;
vec3 turn(vec3 v,vec3 k,float t){return v*cos(t)+cross(k,v)*sin(t)+k*dot(k,v)*(1.-cos(t));}
void main(){
 vec2 from=info.x<.5?a:b;float t=info.x<.5?age:later;
 // Thrown out with drag and a light pull down, then drawn back into the impact.
 vec2 fly=home.xy*(1.-exp(-home.z*max(t,0.)))/home.z+vec2(0.,.045)*t*t;
 float r=clamp((back-info.z*.22)/.78,0.,1.);r=r*r*r;
 vec2 p=from+fly*(1.-r);
 float angle=info.w+spin.w*(t+r*1.6),size=home.w*(1.-.6*r);
 vec3 v=turn(position,spin.xyz,angle),n=turn(face,spin.xyz,angle);
 p+=v.xy*size/(1.-v.z*.45);
 vAtlas=uv;vN=n;vRim=rim;vFade=step(0.,t)*smoothstep(0.,.03,t)*(1.-step(.999,r));
 gl_Position=vec4(p.x/aspect*2.-1.,1.-p.y*2.,clamp(-v.z*size*2.+info.y*.8-.4,-.95,.95),1.);
 if(vFade<=0.)gl_Position=vec4(2.,2.,2.,1.);
}`
const shardFragment=`uniform sampler2D photo;uniform float orange;varying vec2 vAtlas;varying vec3 vN;varying float vRim,vFade;
void main(){
 vec3 n=normalize(vN);if(n.z<0.)n=-n;
 vec3 tex=texture2D(photo,vAtlas).rgb;
 float light=max(dot(n,normalize(vec3(-.45,-.6,.66))),0.),glint=pow(light,22.);
 // The polished face lets the race and the HUD show through, the chipped edge is nearly solid.
 float l=dot(tex,vec3(.3,.59,.11)),edge=max(clamp(abs(l-.64)*3.6,0.,1.),vRim);
 vec3 c=tex*(.82+.6*light)+vec3(.9,.98,1.)*glint*.7;
 c=mix(c,c*vec3(1.35,.8,.5)+vec3(.3,.1,0.),orange);
 float alpha=clamp(.46+.5*edge+.5*glint,0.,1.)*vFade;
 gl_FragColor=vec4(c*alpha,alpha);
}`

function shardGeometry(shapes,count){
 const g=new T.BufferGeometry(),rows={position:[],face:[],uv:[],rim:[],home:[],spin:[],info:[]}
 let s=20261217;const rnd=()=>{s=Math.imul(s^s>>>15,s|1);s^=s+Math.imul(s^s>>>7,s|61);return ((s^s>>>14)>>>0)/4294967296}
 for(let i=0;i<count;i++){
  const cell=i%shapes.length,shape=shapes[cell],n=shape.length/2,side=i%2
  // Most pieces are small. Widths run from .7% to 4.5% of the screen height.
  const size=.007+.038*rnd()**1.3
  // Towards the middle of the screen, spread wide, the heavy ones not as far.
  const aim=(side?Math.PI*1.22:Math.PI*.2)+(rnd()-.5)*1.75,reach=(.1+.95*rnd()**1.35)*(1-.35*size/.045),drag=2.1+rnd()*1.1
  const axis=new T.Vector3(rnd()-.5,rnd()-.5,(rnd()-.5)*.8).normalize()
  const common={home:[Math.cos(aim)*reach*drag,Math.sin(aim)*reach*drag,drag,size],spin:[...axis.toArray(),(2.5+rnd()*8)*(rnd()<.5?-1:1)],info:[side,rnd(),rnd(),rnd()*6.28]}
  const u=k=>(cell%8+shape[k*2])/8,v=k=>1-(Math.floor(cell/8)+shape[k*2+1])/6
  const x=k=>shape[k*2]-.5,y=k=>shape[k*2+1]-.5,thick=.055
  const outline=Array.from({length:n},(_,k)=>new T.Vector2(x(k),y(k))),faces=T.ShapeUtils.triangulateShape(outline,[])
  let mx=0,my=0;for(let k=0;k<n;k++){mx+=x(k)/n;my+=y(k)/n}
  const add=(px,py,pz,nx,ny,nz,tu,tv,rim)=>{rows.position.push(px,py,pz);rows.face.push(nx,ny,nz);rows.uv.push(tu,tv);rows.rim.push(rim);for(const k in common)rows[k].push(...common[k])}
  // Each face leans slightly outwards at its rim, like a chipped piece, so light slides over it.
  const corner=(k,z)=>{const l=Math.hypot(x(k)-mx,y(k)-my)||1,nx=(x(k)-mx)/l*.3,ny=(y(k)-my)/l*.3,w=Math.hypot(nx,ny,1);add(x(k),y(k),z*thick,nx/w,ny/w,z/w,u(k),v(k),0)}
  for(const z of [1,-1])for(const face of faces)for(const k of face)corner(k,z)
  for(let k=0;k<n;k++){
   const q=(k+1)%n
   const ex=y(q)-y(k),ey=x(k)-x(q),l=Math.hypot(ex,ey)||1
   for(const [j,z] of [[k,1],[q,1],[q,-1],[k,1],[q,-1],[k,-1]])add(x(j),y(j),z*thick,ex/l,ey/l,0,u(j),v(j),1)
  }
 }
 for(const [name,size] of [['position',3],['face',3],['uv',2],['rim',1],['home',4],['spin',4],['info',4]])g.setAttribute(name,new T.Float32BufferAttribute(rows[name],size))
 return g
}

export function createScreen(R){
 const camera=new T.Camera(),scene=new T.Scene(),pieces=new T.Scene()
 const v2=(x=0,y=0)=>new T.Vector2(x,y),v4=()=>new T.Vector4()
 const shared={view:{value:null},aspect:{value:1},a:{value:v2(...A)},b:{value:v2()}}
 const u={...shared,cracks:{value:null},baked:{value:null},glass:{value:0},shake:{value:v2()},zoom:{value:0},ring:{value:v4()},ring2:{value:v4()},ringAt:{value:v2()},radius:{value:v4()},pulse:{value:v4()},mood:{value:new T.Vector3()}}
 const crack={aspect:shared.aspect,a:shared.a,b:shared.b,cracks:u.cracks,baked:{value:null},radius:u.radius}
 const s={...shared,photo:{value:null},age:{value:0},later:{value:0},back:{value:0},orange:{value:0}}
 const flat={depthTest:false,depthWrite:false,vertexShader:quad}
 const plane=new T.PlaneGeometry(2,2),full=new T.Mesh(plane,new T.ShaderMaterial({...flat,uniforms:u,fragmentShader:viewShader}))
 full.frustumCulled=false;scene.add(full)
 const lines=new T.Mesh(plane,new T.ShaderMaterial({...flat,uniforms:crack,fragmentShader:crackShader,transparent:true,premultipliedAlpha:true}))
 lines.frustumCulled=false;lines.renderOrder=-1;pieces.add(lines)
 let copy=null,ready=false,stale=true
 // The glass canvas lies over the HUD and lets every touch through. It has its own small renderer.
 const sheet=document.createElement('canvas');sheet.id='shatter';sheet.hidden=true;document.body.append(sheet)
 const top=new T.WebGLRenderer({canvas:sheet,alpha:true,antialias:true});top.setClearColor(0,0)
 let topLost=false
 sheet.addEventListener('webglcontextlost',e=>{e.preventDefault();topLost=true})
 sheet.addEventListener('webglcontextrestored',()=>{topLost=false;stale=true})
 const baked=new Map([[R,u.baked],[top,crack.baked]])
 // Cracks and shards load behind the race ring, so the first SSS costs nothing extra.
 const loader=new T.TextureLoader()
 const loaded=Promise.all([loader.loadAsync('drift/cracks.jpg'),loader.loadAsync('drift/glass.jpg'),fetch('drift/shapes.json').then(r=>r.json())]).then(([cracks,photo,shapes])=>{
  cracks.generateMipmaps=false;cracks.minFilter=T.LinearFilter;photo.anisotropy=4
  u.cracks.value=cracks;s.photo.value=photo
  const mesh=new T.Mesh(shardGeometry(shapes,BREAK.shards),new T.ShaderMaterial({uniforms:s,vertexShader:shardVertex,fragmentShader:shardFragment,transparent:true,premultipliedAlpha:true,side:T.DoubleSide}))
  mesh.frustumCulled=false;pieces.add(mesh);ready=true
 })
 function quietly(run){
  const target=R.getRenderTarget(),auto=R.autoClear
  R.autoClear=false
  try{run()}finally{R.autoClear=auto;R.setRenderTarget(target)}
 }
 function bake(){
  stale=false
  const m=new T.ShaderMaterial({...flat,uniforms:{cracks:u.cracks,a:{value:v2(...A)},b:{value:v2(IMAGE-B[0],B[1])}},fragmentShader:bakeShader}),o=new T.Mesh(plane,m),S=new T.Scene()
  o.frustumCulled=false;S.add(o)
  // Once for each of the two canvases, they cannot share it.
  for(const [renderer,slot] of baked){
   const target=new T.WebGLRenderTarget(1024,576,{depthBuffer:false,generateMipmaps:false}),before=renderer.getRenderTarget()
   renderer.setRenderTarget(target);renderer.render(S,camera);renderer.setRenderTarget(before)
   slot.value=target.texture
  }
  m.dispose()
 }
 const warm=()=>loaded.then(()=>{
  if(stale)bake()
  // One hidden draw builds both shaders and sends the photo to the GPU.
  const tiny=new T.WebGLRenderTarget(4,4)
  shared.view.value=s.photo.value
  quietly(()=>{R.setRenderTarget(tiny);R.render(scene,camera);R.setRenderTarget(null);R.compile(scene,camera)})
  top.setSize(4,4,false);top.render(pieces,camera)
  shared.view.value=copy;tiny.dispose()
 })
 let punches=[],wave=null,glass=null
 function reach(steps,t){
  let r=0,hot=0
  for(const [from,to,goal] of steps)if(t>=from){r+=(goal-r)*out((t-from)/(to-from));hot=Math.max(hot,t<to?1:Math.exp(-(t-to)*14))}
  return [r,hot]
 }
 return {warm,restored(){stale=true},
  // A grade lands: x, y are shares of the screen.
  hit({x,y,zoom,shake,shakeFor,ring,bend}){
   punches.push({t:-1,zoom,shake,time:Math.max(.16,shakeFor),turn:Math.random()*6.28})
   wave={t:-1,x,y,ring,bend,time:.42+.22*ring}
  },
  smash(){if(ready)glass={t:-1,second:false}},
  broken:()=>!!glass,
  clear(){punches=[];wave=glass=null;sheet.hidden=true},
  render(dt,w,h){
   if(!punches.length&&!wave&&!glass){sheet.hidden=true;return}
   // An effect shows its first moment on the frame it was asked for.
   const step=o=>o.t=o.t<0?0:o.t+dt
   shared.aspect.value=w/h;shared.b.value.set(w/h-B[0],B[1])
   u.ring.value.set(0,1,0,0);u.ring2.value.set(0,1,0,0);u.pulse.value.set(0,0,0,0);u.mood.value.set(0,0,0);u.radius.value.set(0,0,0,0);u.glass.value=0
   // On an upright phone the picture is narrow, so bending and fringes shrink with it.
   const narrow=Math.min(1,.25+.75*w/h)
   let zoom=0
   if(glass){
    const t=step(glass),K=BREAK,b=t-K.second
    if(t>=K.end)glass=null
    else{
     if(b>=0&&!glass.second){glass.second=true;punches.push({t:b-dt,zoom:K.zoom*K.secondPower,shake:K.shake*K.secondPower,time:K.settle,turn:Math.random()*6.28})}
     const [ra,ha]=reach(K.crackA,t),[rb,hb]=reach(K.crackB,t)
     const q=clamp((t-K.back[0])/(K.back[1]-K.back[0])),left=1-q**2.4,fade=x=>x<0?0:clamp(1-x/K.settle)**2
     u.glass.value=1
     u.radius.value.set(ra*left,rb*left,Math.max(ha,hb),smooth(t,K.back[0],K.back[0]+.25)*(1-smooth(t,3.66,3.76)))
     const flash=x=>x<0?0:clamp(1-x/K.flash)**1.5
     u.pulse.value.set(.75*Math.max(flash(t),flash(b)*K.secondPower,.55*flash(t-K.ring)),K.fringe*narrow*fade(t)*2,K.fringe*narrow*fade(b)*2*K.secondPower,.5*smooth(t,K.back[0]+.1,3.5)*(1-smooth(t,3.68,3.95)))
     const m=smooth(t,K.mood[0],K.mood[1])*(1-smooth(t,K.mood[2],K.mood[3]))
     u.mood.value.set(K.grey*m,.62*m,m*(.15+.07*Math.sin(t*7.5)))
     zoom=K.push*clamp((t-K.mood[0])/(K.mood[2]-K.mood[0]))*(1-smooth(t,K.mood[2],K.mood[3]))
     const r=(t-K.ring)/K.ringFor
     if(r>=0){const e=out(r);u.ring2.value.set(1.25*Math.max(1,w/h*.62)*e,.05+.1*e,.1*narrow*(1-r)**.8,.48*(1-r)**1.1)}
     // Slow motion for the glass alone.
     const late=Math.max(0,t-K.slow),pace=t-late+K.slowRate*late+(1-K.slowRate)*.12*(1-Math.exp(-late/.12))
     s.age.value=pace;s.later.value=pace-K.second;s.back.value=q;s.orange.value=.55*smooth(t,K.back[0]+.3,K.back[1])
    }
   }
   if(wave){
    const r=step(wave)/wave.time
    if(r>=1)wave=null
    else{const e=out(r);u.ring.value.set(wave.ring*e+.02,.028+.05*wave.ring*e,wave.bend*narrow*(1-r)*1.6,(.05+.12*wave.ring)*(1-r)**1.6);u.ringAt.value.set(wave.x*w/h,wave.y)}
   }
   let sx=0,sy=0,punch=0,cover=0
   punches=punches.filter(p=>{
    const x=step(p),k=p.shake*clamp(1-x/p.time)**1.6,z=clamp(1-x/Math.max(.22,p.time))
    sx+=k*Math.cos(p.turn+x*97);sy+=k*Math.sin(p.turn*1.7+.8+x*83)
    punch=Math.max(punch,p.zoom*z*z);cover=Math.max(cover,k)
    return x<Math.max(.22,p.time)
   })
   // Always zoomed in enough that a shake cannot uncover the edge of the picture.
   u.zoom.value=Math.max(zoom+punch,cover*2.6);u.shake.value.set(sx,sy)
   if(stale&&ready)bake()
   if(!copy||copy.image.width!==w||copy.image.height!==h){copy?.dispose();copy=new T.FramebufferTexture(w,h);copy.minFilter=copy.magFilter=T.LinearFilter;copy.generateMipmaps=false}
   shared.view.value=copy
   quietly(()=>{
    R.setRenderTarget(null);R.copyFramebufferToTexture(copy)
    R.render(scene,camera)
   })
   sheet.hidden=!glass||topLost
   if(sheet.hidden)return
   if(sheet.width!==w||sheet.height!==h)top.setSize(w,h,false)
   top.render(pieces,camera)
  }
 }
}
