// The same place in a fresh start, to compare with skytest's pictures.
import fs from 'node:fs'
import {open,race,draw,put,cam,settle} from './game.mjs'
const [out,light,query='']=process.argv.slice(2),port=+process.env.PORT||8301
const g=await open({port,light,width:1280,height:720,...(query==='rain'?{rain:.75}:{})});await race(g.page);await put(g.page,[8,30,0]);await settle(g.page)
await cam(g.page,[0,1.7,38],[0,7,-20],60);await draw(g.page,40);await fs.promises.writeFile(out,await g.page.screenshot({type:'png',timeout:60000}));await g.close()
