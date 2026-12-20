// Does the list in sw.js match the files that players get? One wrong sum, and no phone ever finishes the update (v16.39).
//   node scripts/published.mjs [commit]    the committed files, default HEAD:dist. Run after the commit, before the push.
//   node scripts/published.mjs live        the live site, after the push.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
const from=process.argv[2]||'HEAD:dist',live='https://mohammad821s.github.io/Race-game-/',git=(...a)=>execFileSync('git',a,{maxBuffer:1e9})
const tree=from==='live'?null:from.includes(':')||from.startsWith('origin/gh-pages')?from:from+':dist',blob=f=>git('cat-file','blob',tree.includes(':')?tree+'/'+f:tree+':'+f)
const get=async f=>{const r=await fetch(live+(f==='index.html'?'':f.split('/').map(encodeURIComponent).join('/'))+'?x='+Math.random());if(!r.ok)throw Error(r.status);return Buffer.from(await r.arrayBuffer())}
const ASSETS=JSON.parse(/ASSETS = (\{.*\})/.exec((tree?blob('sw.js'):await get('sw.js')).toString())[1]),names=Object.keys(ASSETS).filter(f=>tree||f!=='.nojekyll'),bad=[],n=names.length
await Promise.all(Array.from({length:tree?1:12},async()=>{let f;while(f=names.shift()){let b;try{b=tree?blob(f):await get(f)}catch(e){bad.push(f+' missing');continue}
 if(createHash('sha256').update(b).digest('hex').slice(0,20)!==ASSETS[f])bad.push(f)}}))
console.log(bad.length?`${bad.length} of ${n} files are not the ones in sw.js:\n`+bad.join('\n'):`All ${n} files are the ones in sw.js (${from})`);process.exitCode=bad.length?1:0
