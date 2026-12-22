import * as T from 'three'
import {forecast,mobileWeather} from './weather.js'
import {G,cover,coverMap} from './zone/light.js'

// Adapted from Kingsley (2026), procedural-weather-threejs rain shaders (MIT).
// Each group of eight vertices shares one world-space impact point and clock.
// One falling segment followed by three short ballistic jets on the y=0 road.
// town: the ground is hilly and has roofs, decks and bridges over it; a drop ends on what it meets first.
export function precipitation(scene,town=false){
 const geometry=new T.BufferGeometry()
 const maximum=mobileWeather?960:5600
 geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(maximum*8*3),3))
 const uniforms={height:{value:0},radius:{value:1},seconds:{value:0},wind:{value:new T.Vector2()},center:{value:new T.Vector2()},still:{value:0},...town?{footMap:G.footMap,footBox:G.footBox,cover}:{}}
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,defines:town?{TOWN:1}:{},
  vertexShader:`
   uniform float seconds,radius,height,still; uniform vec2 wind;
   uniform vec2 center;
   varying float opacity;
   float random1(float x){return fract(sin(x)*43758.5453);}
   #ifdef TOWN
    uniform sampler2D footMap,cover;uniform vec4 footBox;
    float landing(vec2 at){vec2 q=(at-footBox.xy)*footBox.zw;return textureLod(footMap,q,0.).g*30.-9.+textureLod(cover,q,0.).r*63.75;}
   #endif
   void main(){
    float id=float(gl_VertexID/8);
    int part=(gl_VertexID%8)/2;
    float tail=float(gl_VertexID%2);
    float seed=random1(id+5.);
    float t=fract(seconds*(1.02+.32*seed)+random1(id+32.));
    vec2 anchor=vec2(random1(2.*id+1.),random1(2.*id+2.))*54.;
    vec2 impact=(mod(anchor-center/radius+27.,54.)-27.)*radius;
    float distanceFade=1.-smoothstep(19.,27.,length(impact)/radius);
    vec3 p;float land=0.,base=height,seen=1.;
    #ifdef TOWN
     land=landing(impact+center);base=max(land,height);
    #endif
    if(part==0){
     float h=max(0.,(.83-t)*15.);
     float y=max(0.,h-tail*(.35+.48*seed));
     p=vec3(impact.x-wind.x*y,y+base,impact.y-wind.y*y);
     if(still>.5){
      // Photo Mode: every drop hangs at its own place in the world, whatever height the drone flies at.
      y=mod(h-height,12.45)+height;y=max(0.,y-tail*(.35+.48*seed));
      impact=(mod(anchor-(wind*y+center)/radius+27.,54.)-27.)*radius;
      distanceFade=1.-smoothstep(19.,27.,length(impact)/radius);
      p=vec3(impact.x,y,impact.y);
      #ifdef TOWN
       seen=step(landing(impact+center),y);
      #endif
     }
     opacity=step(t,.83)*(.18+.4*seed)*(1.-tail*.78)*seen;
    }else{
     float age=clamp((t-.83)/.17,0.,1.);
     float a=seed*6.283185+float(part)*2.094395;
     float f=max(0.,age-.24*tail);
     vec2 q=impact+vec2(sin(a),cos(a))*f*(.1+.17*seed);
     p=vec3(q.x,land+.02+f*(1.-f)*(.24+.46*seed),q.y);
     opacity=step(.83,t)*(1.-age)*.86;
    }
    opacity*=distanceFade*${mobileWeather?"1.4":"1."};
    p.xz+=center;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`varying float opacity;
   void main(){gl_FragColor=vec4(.76,.86,1.,opacity);}`
 })
 const lines=new T.LineSegments(geometry,material)
 lines.frustumCulled=false
 lines.visible=false
 lines.renderOrder=5
 scene.add(lines)
 return (camera,time,tier,scale,still=false)=>{
  uniforms.still.value=Number(still)
  uniforms.radius.value=Math.sqrt(scale)
  const amount=forecast.rain
  lines.visible=amount>0
  if(!amount)return
  if(town)coverMap()
  geometry.setDrawRange(0,8*Math.round((mobileWeather?[620,740,850,960]:[1250,2300,3800,5600])[Math.max(0,tier)]*amount))
  uniforms.seconds.value=time
  uniforms.height.value=town?camera.position.y-6:Math.max(0,camera.position.y-6)
  uniforms.center.value.set(camera.position.x,camera.position.z)
  uniforms.wind.value.set(Math.cos(forecast.direction),Math.sin(forecast.direction)).multiplyScalar(forecast.wind*.46)
 }
}
