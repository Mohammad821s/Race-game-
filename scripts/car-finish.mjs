// Everything a car's files go through after its build script, the same for every car, in one command:
//   CAR_TOOLS=<folder> node scripts/car-finish.mjs <id> [<id> ...]      or "all"
// 1. its pictures packed for the graphics card, 2. its light models, 3. the check: tables, pictures, budgets.
// Merging parts needs no step here: vehicles.js does it when a race starts, after wheels, steering wheel, seats and lamps are in place.
import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
const {cars,heavyCarId}=await import('../dist/cars.js'),asked=process.argv.slice(2),ids=asked[0]==='all'?cars.map(c=>c[0]):asked
if(!ids.length||ids.some(id=>!cars.some(c=>c[0]===id)))throw Error('Which car? node scripts/car-finish.mjs <id> or all')
const run=(...a)=>{const {status}=spawnSync(process.execPath,a,{stdio:'inherit'});if(status)process.exit(status)}
const own=ids.filter(id=>id!==heavyCarId),files=own.flatMap(id=>['fleet/','fleet-hq/'].map(d=>d+id+'.glb')).filter(f=>fs.existsSync(new URL('../dist/'+f,import.meta.url)))
// The licence of the Mercedes W14 allows no change at all.
if(files.length)run('scripts/pack-textures.mjs',...files)
if(own.length)run('--import','./scripts/with-tools.mjs','scripts/car-lods.mjs',...own)
run('scripts/car-check.mjs')
