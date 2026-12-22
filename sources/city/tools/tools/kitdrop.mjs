// Takes things out of the kit without building it anew; everything else stays bit for bit the same.   node kitdrop.mjs <kit.bin> <id> ...      (take them out of kitlist.mjs as well)
import fs from 'node:fs'
const [,,file,...ids]=process.argv,b=fs.readFileSync(file),n=b.readUInt32LE(4),head=JSON.parse(b.subarray(8,8+n).toString()),parts=[],things={};let at=8+n,gone=0
if(b.readUInt32LE(0)!==0x3154494b)throw Error('not a kit')
for(const id in head.things){const q=head.things[id];let len=0;for(const l of['near','mid','far'])if(q[l])len+=q[l][2]+q[l][3];if(ids.includes(id))gone+=len;else{things[id]=q;parts.push(b.subarray(at,at+len))}at+=len}
if(at!==b.length)throw Error(`the table ends at ${at}, the file at ${b.length}`)
const t=Buffer.from(JSON.stringify({...head,things})),pad=(4-t.length%4)%4,h=Buffer.alloc(8);h.writeUInt32LE(0x3154494b,0);h.writeUInt32LE(t.length+pad,4);fs.writeFileSync(file,Buffer.concat([h,t,Buffer.alloc(pad,32),...parts]))
console.log('out:',ids.filter(i=>head.things[i]).join(' '),`${gone} bytes, ${Object.keys(things).length} things left`)
