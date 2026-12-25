// The loading moment is an eye test: the lenses fill, the score sharpens from 20/200 to 20/20,
// and the page opens through one lens. It follows real loading steps and never holds the page back for long.
const html=document.documentElement,root=document.querySelector('#loader');
const SCORES=[200,100,70,50,40,30,25,20];
const page=['.skip-link','.bar','#main'].map(s=>document.querySelector(s));

export function initLoader(){
  if(!root||!html.classList.contains('loading')){root?.remove();return {mark(){},finish:async()=>{}}}
  const pair=root.querySelector('svg'),fill=root.querySelector('.loader-fill'),score=root.querySelector('.loader-score');
  let seen=null;try{seen=sessionStorage.getItem('saikat-seen');sessionStorage.setItem('saikat-seen','1')}catch{}
  const shortest=seen?400:1100,began=performance.now();
  page.forEach(e=>e.inert=true);
  document.fonts.load('800 60px "Anybody Variable"').then(()=>root.classList.add('typed'),()=>{});
  let target=.06,shown=0,last=began,complete=false,ended=false,full;const filled=new Promise(r=>full=r);
  const tilt=e=>{root.style.setProperty('--tx',e.clientX/innerWidth-.5);root.style.setProperty('--ty',e.clientY/innerHeight-.5)};
  addEventListener('pointermove',tilt,{passive:true});
  function frame(now){
    if(ended)return;const dt=Math.min(.05,(now-last)/1000);last=now;
    // Never fuller than what has loaded, or than the time a first look deserves.
    const cap=Math.min(complete?1:target,(now-began)/shortest);
    shown+=(cap-shown)*(1-Math.exp(-dt*7));if(cap===1&&shown>.985)shown=1;
    fill.setAttribute('transform',`translate(${(now-began)*.022%40} ${34-shown*70})`);
    score.textContent=`20/${SCORES[Math.min(SCORES.length-1,Math.floor(shown*SCORES.length))]}`;
    score.style.filter=shown<1?`blur(${((1-shown)*.22).toFixed(3)}em)`:'none';
    if(shown===1)full();else requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  let leaving=null;
  return {
    mark(value){target=Math.max(target,value)},
    finish(){return leaving??=(async()=>{
      complete=true;await Promise.race([filled,new Promise(r=>setTimeout(r,2600))]);ended=true;
      score.textContent='20/20';score.style.filter='none';await new Promise(r=>setTimeout(r,seen?80:220));
      removeEventListener('pointermove',tilt);root.style.setProperty('--tx',0);root.style.setProperty('--ty',0);
      // Fly through the lens in front of his face until it is larger than the window.
      const lens=root.querySelector('.loader-lens').getBoundingClientRect(),size=1.7*Math.max(innerWidth/lens.width,innerHeight/lens.height),box=pair.getBoundingClientRect();
      const x=lens.x+lens.width/2-box.x-box.width/2,y=lens.y+lens.height/2-box.y-box.height/2;
      root.classList.add('open');page.forEach(e=>e.inert=false);
      try{await pair.animate([{transform:'none'},{transform:`translate(${innerWidth/2-box.x-box.width/2-x*size}px,${innerHeight/2-box.y-box.height/2-y*size}px) scale(${size})`}],{duration:1050,easing:'cubic-bezier(.7,0,.25,1)',fill:'forwards'}).finished}catch{}
      html.classList.remove('loading');root.remove();
    })()}
  };
}
