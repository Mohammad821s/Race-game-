// What moves in the town by itself: trains on the real lines, blossom that falls, the red lamps on the towers.
import * as T from 'three'
import {air} from '../flora.js'
import {U,townLit} from './walls.js'
// ---- trains.  A line is a row of tracks of zone.json, end to end; a minus means that one is run backwards. They come out of the haze and go into the station.
const GREEN=[.72,.93,.42],LINES=[
 {t:[-4,-2,-5,-3],n:8,c:GREEN,every:74,at:20,v:13},{t:[13,16,11,14],n:8,c:GREEN,every:74,at:52,v:13},      // round the city: into the station, out of it
 {t:[-10,-17,-12,-15],n:8,c:[.99,.7,.3],every:118,at:34,v:15.5},{t:[8,7,9,6],n:8,c:[.3,.84,.74],every:137,at:96,v:15.5},
 {t:[18],n:7,c:GREEN,every:74,at:30,v:13},{t:[19],n:7,c:GREEN,every:74,at:66,v:13},
 {t:[-32,-31],n:5,c:[1,.86,.3],every:61,at:12,v:10,s:.82},{t:[36,-35],n:5,c:[1,.86,.3],every:61,at:42,v:10,s:.82}]
export function linePath(Z,list){const p=[];for(const i of list){const c=Z.tracks[Math.abs(i)],q=i<0?[...c].reverse():c;for(const [x,z,y]of q){const l=p[p.length-1],X=x/100,W=z/100;if(l&&Math.hypot(l[0]-X,l[2]-W)<.3)continue;p.push([X,y/100+.2,W,l?l[3]+Math.hypot(X-l[0],W-l[2]):0])}}return p}
export function trains(S,things,material,Z){
 const LONG=20.02,runs=LINES.map(l=>({s:1,...l,p:linePath(Z,l.t),k:0})),o=new T.Object3D(),A=[0,0,0],B=[0,0,0],col=new T.Color();o.rotation.order='YXZ'
 const make=(g,n)=>{const m=new T.InstancedMesh(g,material,n);m.name='zone lit trains';m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);S.add(m);return m}
 const H=make(things.train_h.near,runs.length*2),C=make(things.train_c.near,runs.reduce((s,r)=>s+r.n-2,0));let h=0,c=0
 for(const r of runs){r.len=r.p[r.p.length-1][3];r.h=h;r.c0=c;for(let i=0;i<2;i++)H.setColorAt(h++,col.setRGB(...r.c));for(let i=0;i<r.n-2;i++)C.setColorAt(c++,col.setRGB(...r.c))}
 const at=(r,s,q)=>{const p=r.p;let k=r.k;while(k<p.length-2&&p[k+1][3]<s)k++;while(k>0&&p[k][3]>s)k--;r.k=k;const a=p[k],b=p[k+1],f=(s-a[3])/(b[3]-a[3]);for(let i=0;i<3;i++)q[i]=a[i]+(b[i]-a[i])*f}
 let time=0
 const update=dt=>{if(dt>0)time+=dt;else if(time)return
  for(const r of runs){const L=LONG*r.s,head=((time+r.at)%r.every)*r.v
   for(let i=0;i<r.n;i++){const s=head-(i+.5)*L,last=i===r.n-1,out=s<-9||s>r.len+9
    if(out)o.scale.setScalar(0)
    else{at(r,s-6.9*r.s,A);at(r,s+6.9*r.s,B);const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2],l=Math.hypot(dx,dz);o.position.set((A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2);o.rotation.set(Math.atan2(dy,l)*(last?-1:1),-Math.atan2(dx,-dz)+(last?Math.PI:0),0);o.scale.setScalar(r.s)}
    o.updateMatrix();if(i===0||last)H.setMatrixAt(r.h+(last?1:0),o.matrix);else C.setMatrixAt(r.c0+i-1,o.matrix)}}
  H.instanceMatrix.needsUpdate=C.instanceMatrix.needsUpdate=true}
 update(0);return {update,runs}
}
// The lines a train draws its power from: one to touch, one that carries it. Pairs of points for the town's wires.
const WIRED=[[-4,-2,-5,-3],[8,7,9,6],[-14,-11,-16,-13],[15,12,17,10],[18],[-19],[-22,-21]]
export function trackWires(Z){const out=[]
 for(const t of WIRED){const p=linePath(Z,t),L=p[p.length-1][3];let k=0;const at=s=>{while(k<p.length-2&&p[k+1][3]<s)k++;const a=p[k],b=p[k+1],f=(s-a[3])/(b[3]-a[3]);return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]}
  let last=null,up=0;for(let s=0;s<=L;s+=7.5){const q=at(s),f=(s%45)/45,sag=5.95-3.2*.95*f*(1-f)*1.0;if(last){out.push(last[0],last[1]+5.05,last[2],q[0],q[1]+5.05,q[2],last[0],last[1]+up,last[2],q[0],q[1]+sag,q[2])}last=q;up=sag}}
 return out}
// ---- traffic signals that work.  One round lasts 44 seconds: one street, then the other; at the great crossing both stop at the end of it and people may walk every way.
// The lenses of the model, in its own metres: three round ones that look to -x, a pair for walkers that looks to +x and one that looks to -z.
export function signalLamps(m,time){
 const was=m.onBeforeCompile,key=m.customProgramCacheKey?.()||'';m.customProgramCacheKey=()=>'signal'+key
 m.onBeforeCompile=(sh,r)=>{was?.call(m,sh,r);sh.uniforms.sigTime=time;sh.uniforms.zNight=U.zNight
  sh.vertexShader='uniform float sigTime;varying vec3 vPut;flat varying vec3 vSig;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vPut=position;vSig=vec3(0.);
   #ifdef USE_INSTANCING
   {vec3 o=instanceMatrix[3].xyz;bool grand=dot(o.xz,o.xz)<2300.,turned=abs(instanceMatrix[0].x)<abs(instanceMatrix[0].z);vec2 cell=floor((o.xz+vec2(1034.,1040.))/84.);
    float t=mod(sigTime+(grand?0.:fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453)*44.),44.),A=grand?13.:19.,B=grand?16.5:22.5,E=B+A;
    vec2 street=vec2(t<A?0.:t<A+3.?1.:2.,t>B&&t<E?0.:t>=E&&t<E+3.?1.:2.),walk=vec2(t<A-4.?1.:t<A?step(.5,fract(t*2.))*2.-1.:0.,t>B&&t<E-4.?1.:t>B&&t<E?step(.5,fract(t*2.))*2.-1.:0.);
    if(grand)walk=vec2(t>33.&&t<40.?1.:t>=40.&&t<43.5?step(.5,fract(t*2.))*2.-1.:0.);
    vSig=turned?vec3(street.y,walk.y,walk.x):vec3(street.x,walk.x,walk.y);}
   #endif`)
  sh.fragmentShader='uniform float zNight;varying vec3 vPut;flat varying vec3 vSig;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`
   {vec3 lamp=vec3(0.);vec2 d=vec2(vPut.y-5.52,0.);float car=0.;
    if(vPut.y>5.2&&vPut.z<-1.3&&vPut.x>-.19&&vPut.x<.03)for(int i=0;i<3;i++){float c=i==0?-2.55:i==1?-2.15:-1.71,q=length(vec2(d.x,vPut.z-c)),on=1.-smoothstep(.145,.172,q);if(on>0.){car=on;if(float(i)==vSig.x)lamp=(i==0?vec3(.0,1.,.55):i==1?vec3(1.,.42,.0):vec3(1.,.0,.0))*on*(1.2-.5*q/.17);}}
    bool h1=vPut.x>-.115&&vPut.x<-.012&&vPut.z>.76&&vPut.z<1.06,h2=vPut.z>-.25&&vPut.z<-.165&&vPut.x>-.86&&vPut.x<-.545;
    if((h1||h2)&&vPut.y>3.02&&vPut.y<3.74){float w=h1?vSig.y:vSig.z,mid=h1?3.36:3.41;bool top=vPut.y>mid;float l=dot(diffuseColor.rgb,vec3(.33));vec2 e=vec2(abs(vPut.y-(top?mid+.19:mid-.19)),h1?abs(vPut.z-.91):abs(vPut.x+.70));float in_=(1.-smoothstep(.125,.14,e.x))*(1.-smoothstep(.12,.135,e.y));
     if(in_>0.){vec3 hue=diffuseColor.rgb/max(.02,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));car=in_;if(top?w==0.:w==1.)lamp=mix(top?vec3(.75,.0,.0):vec3(.0,.62,.36),vec3(1.,.9,.8)*.8,top?smoothstep(.35,.7,hue.g):smoothstep(.35,.75,hue.r))*in_;}}
    diffuseColor.rgb*=1.-.45*car;totalEmissiveRadiance=lamp*mix(1.35,1.5,zNight);}`)}
 m.needsUpdate=true;return m}
// ---- blossom: some of it falls all the time, some of it lies on the ground.  spots: x, z, y, size of the crown
export function petals(S,spots,H,{low=false,mood='day'}={}){
 if(!spots.length)return Object.assign(()=>{},{mood(){}})
 let sd=4711;const r=()=>(sd=(sd*16807)%2147483647)/2147483647,each=low?10:26,n=spots.length*each,place=new Float32Array(n*4),dice=new Float32Array(n*4)
 spots.forEach((t,i)=>{for(let j=0;j<each;j++){const k=(i*each+j)*4,a=r()*6.283,d=Math.sqrt(r())*t.wide*1.25;place.set([t.x+Math.cos(a)*d,t.y,t.z+Math.sin(a)*d,t.high*(.55+.4*r())],k);dice.set([r(),r(),r(),r()],k)}})
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-.62,0, 0,-.2,.35, 1,-.62,0, .8,.55,.1, 0,.78,.32, -.8,.55,.1],3));g.setIndex([0,1,5,1,4,5,1,2,3,1,3,4]);g.setAttribute('place',new T.InstancedBufferAttribute(place,4));g.setAttribute('dice',new T.InstancedBufferAttribute(dice,4));g.instanceCount=n
 const TINT={day:[1.05,.74,.83],sunset:[1.05,.56,.55],night:[.3,.24,.36]},m=new T.MeshBasicMaterial({color:new T.Color(...TINT[mood]),side:T.DoubleSide}),time={value:0}
 m.customProgramCacheKey=()=>'town-petal';m.onBeforeCompile=sh=>{sh.uniforms.petalTime=time;sh.uniforms.petalWind=air.wind
  sh.vertexShader='attribute vec4 place,dice;uniform float petalTime;uniform vec3 petalWind;varying float vPink;\n'+sh.vertexShader.replace('#include <begin_vertex>',`
   float fall=fract(dice.x+petalTime*(.055+.045*dice.y)),spin=petalTime*(1.6+2.2*dice.z)+dice.w*40.;vec3 at=place.xyz;at.y+=place.w*(1.-fall)+.02;
   at.xz+=petalWind.xz*place.w*fall*3.2+vec2(sin(spin*.45+dice.y*9.),cos(spin*.38+dice.z*7.))*(.3+.7*fall);
   vec3 p0=position;float cs=cos(spin),sn=sin(spin);p0.yz=mat2(cs,-sn,sn,cs)*p0.yz;float c2=cos(spin*.7),s2=sin(spin*.7);p0.xz=mat2(c2,-s2,s2,c2)*p0.xz;
   float size=.028+.018*dice.w;size*=smoothstep(0.,.06,fall)*(1.-smoothstep(.95,1.,fall))*(1.-smoothstep(60.,85.,distance(at,cameraPosition)));vPink=dice.z;vec3 transformed=at+p0*size;`)
  sh.fragmentShader='varying float vPink;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,1.18,1.12),vPink);')}
 const fly=new T.Mesh(g,m);fly.name='zone shade petals';fly.frustumCulled=false;S.add(fly)
 // those that lie: single petals, thick under the crown, drifted along the way of the wind
 const lie=low?26:110,P=[],N=[],C=[],I=[];for(const t of spots)if(!t.roof)for(let j=0;j<lie;j++){const a=r()*6.283,d=Math.pow(r(),.75)*t.wide*1.55,x=t.x+Math.cos(a)*d,z=t.z+Math.sin(a)*d,y=t.y+(H(x,z)-H(t.x,t.z))+t.lift(x,z)+.012+r()*.006,b=r()*6.283,s=.03+r()*.034,u=Math.cos(b)*s,v=Math.sin(b)*s,k=P.length/3,q=r(),w=.86+r()*.2;P.push(x-u,y,z-v,x-v*.62,y+.006,z+u*.62,x+u,y,z+v,x+v*.62,y+.006,z-u*.62);for(let e=0;e<4;e++){N.push(0,1,0);C.push(w,(.66+.22*q)*w,(.75+.18*q)*w)}I.push(k,k+1,k+2,k,k+2,k+3)}
 if(P.length){const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(P,3));e.setAttribute('normal',new T.Float32BufferAttribute(N,3));e.setAttribute('color',new T.Float32BufferAttribute(C,3));e.setIndex(I);const k=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.8});townLit(k);const f=new T.Mesh(e,k);f.name='zone paint petals';f.receiveShadow=true;f.frustumCulled=false;S.add(f)}
 return Object.assign(dt=>{if(dt>0)time.value=(time.value+dt)%3600},{mood:k=>m.color.setRGB(...TINT[k])})
}
// ---- red lamps on everything high, slowly on and off, as the law asks. Night and dusk.
export function towerLamps(S,Z,more=[]){
 const P=[],R=[];for(const b of Z.buildings){if(b.gone||b.h<6000||b.st==='roof')continue;const y=((b.yt??b.y??0)+b.h)/100+1.3,c=b.rings[0].c,n=c.length,step=Math.max(1,Math.floor(n/4));for(let i=0;i<n;i+=step){P.push(c[i][0]/100,y,c[i][1]/100);R.push(b.seed%1000/1000+(b.seed%7)*.13);if(b.h>12000){P.push(c[i][0]/100,y-b.h/200,c[i][1]/100);R.push(b.seed%1000/1000+.5)}}}
 for(const q of more){P.push(...q);R.push(.3)}
 if(!P.length)return Object.assign(()=>{},{mood(){}});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('beat',new T.Float32BufferAttribute(R,1));const time={value:0}
 const m=new T.PointsMaterial({color:new T.Color(5.5,.32,.16),size:5,sizeAttenuation:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending});m.customProgramCacheKey=()=>'town-red';m.onBeforeCompile=sh=>{sh.uniforms.lampTime=time
  sh.vertexShader='attribute float beat;uniform float lampTime;varying float vOn;\n'+sh.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\n vOn=pow(.5+.5*sin(lampTime*2.1+beat*6.283),2.2);gl_PointSize=clamp(900./max(1.,-mvPosition.z),2.6,9.)*(.7+.5*vOn);')
  sh.fragmentShader='varying float vOn;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n {float d=length(gl_PointCoord-.5)*2.;diffuseColor.a*=(1.-smoothstep(.25,1.,d))*(.12+.88*vOn);}')}
 const l=new T.Points(g,m);l.name='zone lit lamps';l.frustumCulled=false;S.add(l);return Object.assign(dt=>{if(dt>0)time.value=(time.value+dt)%6000},{mood:k=>{l.visible=k!=='day'}})
}
