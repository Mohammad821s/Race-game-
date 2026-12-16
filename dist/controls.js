// Small building blocks shared by every window. See DESIGN.md.
export const icon=name=>'<svg class="i" aria-hidden="true"><use href="icons/ui.svg#'+name+'"/></svg>'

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
