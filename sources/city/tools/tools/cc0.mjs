// node cc0.mjs : downloads the chosen ambientCG materials (CC0) into cc0/<id>/, colour, normal, roughness, displacement, metalness, emission, opacity
import fs from 'node:fs'
import {createRequire} from 'node:module'
const need=createRequire('D:/Projects/_lod-tools/x.js')
const O='D:/Projects/_shibuya/cc0/'
const big='Facade018A Facade019A Facade020A Facade021A Facade022A Facade023A Facade024A Facade025A Facade001 Facade005 Facade006 Facade018B Facade019B Facade020B Facade021B Facade022B Facade023B Facade024B Facade025B'.split(' ')
const mid='Tiles133A Tiles136A Tiles107 Tiles138 Tiles141 Tiles139 Tiles040 Tiles036 Bricks104 Bricks101 Bricks058 Bricks103 Bricks093 Bricks060 Concrete008 Concrete034 Concrete046 Concrete048 Concrete031 Concrete042A Concrete023 Plaster001 Plaster004 Plaster007 PaintedPlaster017 WoodSiding009 WoodSiding005 WoodSiding007 CorrugatedSteel005 CorrugatedSteel007A MetalPlates005 MetalPlates017A Granite002A Granite005B Granite002B Road012A Road013A Road014A Road012B Road013C Road015C Road009C Asphalt025C Asphalt031 PavingStones081 PavingStones109 PavingStones037 PavingStones057 PavingStones110 PavingStones111 PavingStones128 PavingStones126A PavingStones135 PavingStones099 PavingStones057 Gravel022 Grass004 Tiles108 Metal027 PaintedMetal012'.split(' ')
const jobs=[...big.map(n=>[n,'4K']),...[...new Set(mid)].map(n=>[n,'2K'])]
// one request for the sizes
const info={};for(let k=0;k<jobs.length;k+=40){const r=await fetch('https://ambientcg.com/api/v2/full_json?limit=100&include=dimensionsData,downloadData&id='+jobs.slice(k,k+40).map(j=>j[0]).join(','));const j=await r.json();for(const a of j.foundAssets||[])info[a.assetId]={x:a.dimensionX,y:a.dimensionY,z:a.dimensionZ}}
fs.writeFileSync(O+'info.json',JSON.stringify(info,null,1))
let i=0,ok=0,bytes=0;const bad=[]
const {execFileSync}=await import('node:child_process')
const work=async()=>{while(i<jobs.length){const [n,res]=jobs[i++],dir=O+n+'/';if(fs.existsSync(dir+'done')){ok++;continue}
 try{const r=await fetch(`https://ambientcg.com/get?file=${n}_${res}-JPG.zip`);if(!r.ok)throw Error(r.status);const b=Buffer.from(await r.arrayBuffer());fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(dir+'a.zip',b);bytes+=b.length
  execFileSync('C:/Windows/System32/tar.exe',['-xf',dir+'a.zip','-C',dir]);fs.unlinkSync(dir+'a.zip');for(const f of fs.readdirSync(dir)){const m=/_(Color|NormalGL|Roughness|Displacement|Metalness|Emission|Opacity|AmbientOcclusion)\.jpg$/.exec(f);if(m)fs.renameSync(dir+f,dir+m[1]+'.jpg');else fs.rmSync(dir+f,{force:true})}
  fs.writeFileSync(dir+'done',res);ok++}catch(e){bad.push(n+' '+e.message.slice(0,60))}}}
await Promise.all([1,2,3,4,5].map(work));console.log(ok,'of',jobs.length,(bytes/1e6|0)+' MB','failed:',bad.join('; ')||'none')
