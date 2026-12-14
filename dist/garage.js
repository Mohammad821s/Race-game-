const $=id=>document.getElementById(id)
const catalog=[
 ['ferrari','Ferrari','458 Italia',0],
 ['nissan-gt-r','Nissan','GT-R R34',3],
 ['porsche-911','Porsche','911 Turbo',5],
 ['lamborghini-urus','Lamborghini','Urus',2],
 ['bmw-e36-m3','BMW','M3 E36',1],
 ['bmw-x6','BMW','X6',4],
 ['toyota-corolla','Toyota','Corolla',6]
]
const palette=[['Rosso','#ee2b18'],['Alpine','#e8e9ea'],['Solar','#fbb607'],['Cobalt','#175bea'],['Carbon','#24262d'],['Jade','#00876d'],['Violet','#963de2']]
const cache={}
function picture(url){
 return cache[url]??=(async()=>{const img=new Image();img.src=url;await img.decode();return img})()
}
function tint(pic,color){
 const c=document.createElement('canvas');c.width=pic.width;c.height=pic.height
 const g=c.getContext('2d');g.drawImage(pic,0,0)
 const data=g.getImageData(0,0,c.width,c.height),a=data.data
 const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16))
 for(let i=0;i<a.length;i+=4){
  const r=a[i],b=a[i+2],chroma=b-r
  if(chroma<12||b<a[i+1]+6||!a[i+3])continue
  const k=Math.min(1,(chroma-12)/25),base=Math.max(0,r-.24*chroma)
  for(let j=0;j<3;j++)a[i+j]=a[i+j]*(1-k)+k*(base+rgb[j]*chroma/172)
 }
 g.putImageData(data,0,0);return c
}
export function garage(select,start){
 let index=0,paints=catalog.map(a=>a[3]),serial=0
 try{let saved=JSON.parse(localStorage.rushGarage);if(catalog[saved.index]&&saved.paints?.length===7&&saved.paints.every(i=>palette[i])){index=saved.index;paints=saved.paints}}catch{}
 const cars=catalog.map(([key,make,label,paint],i)=>{
  let b=document.createElement('button');b.title=make+' '+label;b.setAttribute('aria-label',b.title)
  let img=new Image();img.alt='';b.append(img);$('cars').append(b)
  picture('studio/'+key+'front.webp').then(p=>img.src=tint(p,palette[paints[i]][1]).toDataURL('image/webp',.89))
  b.onclick=()=>choose(i);return b
 })
 const chips=palette.map(([label,color],i)=>{
  let b=document.createElement('button');b.style.setProperty('--chip',color);b.title=label;b.setAttribute('aria-label',label)
  $('paints').append(b);b.onclick=()=>{paints[index]=i;choose(index)};return b
 })
 async function choose(i){
  const id=++serial
  index=(i+catalog.length)%catalog.length
  const [key,make,label]=catalog[index],paint=paints[index],[name,color]=palette[paint]
  $('enter').disabled=true;$('action').textContent='Loading'
  $('model').textContent=label;$('make').textContent=make.toUpperCase()
  $('count').textContent='0'+(index+1)+' / 07';$('paintname').textContent=name.toUpperCase()
  cars.forEach((b,j)=>b.setAttribute('aria-pressed',j===index));chips.forEach((b,j)=>b.setAttribute('aria-pressed',j===paint))
  try{localStorage.rushGarage=JSON.stringify({index,paints})}catch{}
  try{
   let [front,rear]=await Promise.all(['front','back'].map(view=>picture('studio/'+key+view+'.webp')))
   if(id!==serial)return
   const url=tint(front,color).toDataURL('image/png')
   $('showcase').style.setProperty('--ratio',front.width/front.height);$('hero').src=url;$('hero').alt=name+' '+make+' '+label;cars[index].firstChild.src=url
   if(!matchMedia('(prefers-reduced-motion:reduce)').matches)$('hero').animate([{opacity:.5,transform:'translateX(-12px)'},{opacity:1,transform:'none'}],{duration:235})
   await select(key,color,tint(rear,color),()=>id===serial)
   if(id!==serial)return
   $('action').textContent='Start race';$('enter').disabled=false
  }catch(e){console.error(e);if(id===serial){$('action').textContent='Retry';$('enter').disabled=false}}
 }
 $('prev').onclick=()=>choose(index-1);$('next').onclick=()=>choose(index+1)
 $('enter').onclick=()=>$('action').textContent==='Retry'?choose(index):start()
 choose(index)
}
