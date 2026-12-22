// ed(file,[[from,to,count?],…]): exact replacements in a repo text file, keeps its line ends; stops when a text is not found exactly as often as expected
import fs from 'node:fs'
const ROOT='D:/Projects/Race-game-/'
export function ed(file,pairs){const p=/^[A-Z]:/i.test(file)?file:ROOT+file,raw=fs.readFileSync(p,'utf8'),crlf=raw.includes('\r\n');let t=raw.replace(/\r\n/g,'\n')
 for(const [a,b,n=1]of pairs){const c=t.split(a).length-1;if(c!==n)throw Error(`${file}: found ${c} times instead of ${n}: ${a.slice(0,90)}`);t=t.split(a).join(b)}
 fs.writeFileSync(p,crlf?t.replace(/\n/g,'\r\n'):t);console.log(file,pairs.length,'changes')}
