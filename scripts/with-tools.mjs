// The model tools (sharp, gltf-transform, meshoptimizer) are not part of the game. Keep them in any folder named by
// CAR_TOOLS and run: node --import ./scripts/with-tools.mjs scripts/car-lods.mjs <car id>
import {registerHooks,createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
const need=createRequire(path.join(process.env.CAR_TOOLS||'D:/Projects/_lod-tools','x.js'))
registerHooks({resolve(name,context,next){try{return next(name,context)}catch(e){if(/^[./]|^\w+:/.test(name))throw e;return next(pathToFileURL(need.resolve(name)).href,context)}}})
