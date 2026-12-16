// Small building blocks shared by every window. See DESIGN.md.
export const icon=name=>'<svg class="i" aria-hidden="true"><use href="icons/ui.svg#'+name+'"/></svg>'

// Loading ring: a real progress arc where the share is known, a slow sweep where it isn't.
const ringMarkup='<span class="ring" aria-hidden="true"><svg viewBox="0 0 36 36"><circle class="track" cx="18" cy="18" r="15"/><circle class="arc" cx="18" cy="18" r="15" pathLength="100"/></svg></span>'
// number: show the share inside the ring, for the large ones.
export function ring(host,p,number=false){
 let r=host.querySelector('.ring')
 if(!r){host.insertAdjacentHTML('afterbegin',ringMarkup);r=host.querySelector('.ring')}
 r.classList.toggle('spin',p==null)
 if(number)r.dataset.share=p==null?'':Math.round(p*100)+'%'
 r.querySelector('.arc').style.strokeDasharray=p==null?'26 100':Math.max(4,Math.min(100,p*100))+' 100'
}
// Loading that fills the screen: one large ring for the whole job, one small ring per part.
// set(part, share 0 to 1 or null when unknown, optional text such as 3 / 5)
export function loadPanel(title,parts,hint=''){
 const box=document.createElement('div');box.className='load-panel';box.setAttribute('role','status')
 box.innerHTML='<div class="load-main"><h2></h2></div><ul>'+parts.map(p=>'<li><b>'+p+'</b><small></small></li>').join('')+'</ul><p></p>'
 box.querySelector('h2').textContent=title;box.querySelector('p').textContent=hint
 const main=box.firstElementChild,items=[...box.querySelectorAll('li')],shares=parts.map(()=>0)
 const total=()=>ring(main,shares.reduce((a,b)=>a+b,0)/parts.length,true)
 items.forEach(li=>ring(li,0));total()
 document.body.append(box)
 return {
  set(i,p,text){
   shares[i]=Math.max(shares[i],p??0);ring(items[i],p)
   items[i].classList.toggle('done',p===1);items[i].classList.toggle('now',p!==1)
   if(text!=null)items[i].querySelector('small').textContent=text
   total()
  },
  hint(text){box.querySelector('p').textContent=text},
  close(){box.classList.add('gone');setTimeout(()=>box.remove(),300)}
 }
}
// A labelled row: what it is, an optional hint, and the control.
export function field(label,hint,control){
 const row=document.createElement('div');row.className='field'
 const text=document.createElement('div');text.className='field-text'
 const name=document.createElement('b');name.textContent=label;text.append(name)
 if(hint){const small=document.createElement('small');small.textContent=hint;text.append(small)}
 row.append(text,control)
 return row
}
// One of a few. options: [value,label]. get() is read again on every sync.
export function segmented(label,options,get,set){
 const group=document.createElement('div');group.className='seg'
 group.setAttribute('role','group');group.setAttribute('aria-label',label)
 const sync=()=>{for(const b of group.children)b.setAttribute('aria-pressed',String(b.dataset.value===String(get())))}
 for(const [value,text] of options){
  const b=document.createElement('button');b.type='button';b.textContent=text;b.dataset.value=value
  b.onclick=()=>{set(value);sync()}
  group.append(b)
 }
 group.sync=sync;sync()
 return group
}
export function toggle(label,get,set){
 const b=document.createElement('button');b.type='button';b.className='switch'
 b.setAttribute('role','switch');b.setAttribute('aria-label',label)
 const sync=()=>b.setAttribute('aria-checked',String(!!get()))
 b.onclick=()=>{set(!get());sync()}
 b.sync=sync;sync()
 return b
}
