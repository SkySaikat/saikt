// Day and night. The new colours open from the point you clicked, as a lens with a black rim,
// because on this site every change happens through a lens.
const KEY='saikat-theme',html=document.documentElement;
const POINTS=72;
// The outline of a lens (see glasses.js) around x,y, as polygon points.
function outline(x,y,size){
  const points=[];
  for(let i=0;i<=POINTS;i++){const a=i/POINTS*Math.PI*2,c=Math.cos(a),s=Math.sin(a),e=2/3.4;
    points.push(`${(x+Math.sign(c)*Math.abs(c)**e*size).toFixed(1)}px ${(y-Math.sign(s)*Math.abs(s)**e*size*.8).toFixed(1)}px`)}
  return points.join(',');
}
export function initTheme(button,onChange){
  let name=html.dataset.theme==='dark'?'dark':'light',opening=null;
  const system=matchMedia('(prefers-color-scheme: dark)'),calm=matchMedia('(prefers-reduced-motion: reduce)');
  const label=()=>button.setAttribute('aria-label',`Switch to ${name==='dark'?'light':'dark'} mode`);
  function apply(next){name=next;html.dataset.theme=name;label();onChange()}
  async function set(next,x,y){
    if(next===name)return;
    if(!document.startViewTransition||calm.matches||document.hidden)return apply(next);
    opening?.skipTransition();
    html.classList.add('switching');
    const change=opening=document.startViewTransition(()=>apply(next));
    try{
      await change.ready;
      const W=innerWidth,H=innerHeight,far=1.3*Math.max(Math.max(x,W-x),Math.max(y,H-y)/.8),steps=[0,.5,1];
      const timing={duration:950,easing:'cubic-bezier(.6,0,.2,1)',fill:'both'};
      html.animate({clipPath:steps.map(k=>`polygon(${outline(x,y,far*k)})`)},{...timing,pseudoElement:'::view-transition-new(root)'});
      // The old page is cut a little wider, and the black behind both shows as the rim.
      const page=`-9px -9px,${W+9}px -9px,${W+9}px ${H+9}px,-9px ${H+9}px,-9px -9px`;
      html.animate({clipPath:steps.map(k=>`polygon(evenodd,${page},${outline(x,y,far*k*1.05+16*Math.min(1,k*2))},-9px -9px)`)},{...timing,pseudoElement:'::view-transition-old(root)'});
      await change.finished;
    }catch{/* A skipped transition still changes the colours. */}
    if(opening===change){opening=null;html.classList.remove('switching')}
  }
  function toggle(x=innerWidth/2,y=innerHeight/2){
    const next=name==='dark'?'light':'dark';try{localStorage.setItem(KEY,next)}catch{/* Storage can be disabled. */}
    set(next,x,y);
  }
  button.addEventListener('click',event=>{
    const r=button.getBoundingClientRect(),keyboard=!event.detail;
    toggle(keyboard?r.x+r.width/2:event.clientX,keyboard?r.y+r.height/2:event.clientY);
  });
  // Follow the device until the visitor chooses.
  system.addEventListener('change',event=>{let chosen=null;try{chosen=localStorage.getItem(KEY)}catch{}if(!chosen)set(event.matches?'dark':'light',innerWidth/2,0)});
  label();
  return {get name(){return name},get dark(){return name==='dark'},toggle};
}
