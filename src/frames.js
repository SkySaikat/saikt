// Pick a pair, remembered on this device. Black is the pair in the portrait.
const KEY='saikat-frame-choice';
export const frames=[{id:'black',name:'Black',tint:'#0c0b10',swatch:'#17151c',solid:true},{id:'crystal',name:'Crystal',tint:'#dff3f4',swatch:'#eef8f8'},{id:'honey',name:'Honey',tint:'#e08a1e',swatch:'#e39a35'},{id:'rose',name:'Rose',tint:'#e8567c',swatch:'#ee7f9c'},{id:'sea',name:'Sea',tint:'#1f9d8a',swatch:'#3fae9d'}];
export function initFrames(onChange){
  const group=document.querySelector('#frames');
  group.innerHTML=frames.map(f=>`<button type="button" data-frame="${f.id}" style="--swatch:${f.swatch}"><i aria-hidden="true"></i>${f.name}</button>`).join('');
  let current;
  const apply=id=>{
    current=frames.find(f=>f.id===id)||frames[0];
    group.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.frame===current.id)));
    onChange(current);
  };
  group.addEventListener('click',event=>{const b=event.target.closest('button');if(!b)return;apply(b.dataset.frame);try{localStorage.setItem(KEY,current.id)}catch{/* Storage can be disabled. */}});
  let saved;try{saved=localStorage.getItem(KEY)}catch{}
  apply(saved);
  return {get current(){return current}};
}
