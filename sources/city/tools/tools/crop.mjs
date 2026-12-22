// node crop.mjs in.jpg out.jpg x y w h [scale]
import {createRequire} from 'node:module'
const sharp=createRequire('D:/Projects/_lod-tools/x.js')('sharp'),[,,a,b,x,y,w,h,s='1']=process.argv
await sharp(a).extract({left:+x,top:+y,width:+w,height:+h}).resize(Math.round(+w*+s)).jpeg({quality:92}).toFile(b)
